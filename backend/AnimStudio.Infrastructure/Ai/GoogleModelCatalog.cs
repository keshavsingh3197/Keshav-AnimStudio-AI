using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Ai.Providers;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai;

/// <summary>
/// Live, cached, self-healing catalog of Google AI Studio models discovered from
/// <c>GET https://generativelanguage.googleapis.com/v1beta/models</c>.
/// </summary>
public sealed partial class GoogleModelCatalog(
    IAiHttpClientFactory httpClientFactory,
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> aiOptions,
    ILogger<GoogleModelCatalog> logger,
    TimeProvider? clock = null) : IGoogleModelCatalog
{
    private const int PageSize = 1000;
    private const int MaxPages = 8;

    private static readonly TimeSpan CatalogLifetime = TimeSpan.FromHours(6);
    private static readonly TimeSpan RetryAfterFailure = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan MinForceRefreshInterval = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan UnavailableTtl = TimeSpan.FromMinutes(30);

    private static readonly string[] GoogleProviderIds =
        [KnownAiProviders.GeminiTts, KnownAiProviders.Gemini, KnownAiProviders.GeminiImage];

    private static readonly string[] NativeEndpointPreference =
        [KnownAiProviders.GeminiTts, KnownAiProviders.GeminiImage, KnownAiProviders.Gemini];

    private static readonly string[] DeprecationKeywords =
        ["deprecated", "legacy", "discontinued", "shut down", "shutdown", "retired"];

    private static readonly string[] ExcludedTextTokens =
        ["tts", "image", "embedding", "aqa", "robotics", "live", "omni", "decision", "imagen", "lyria", "veo", "learnlm"];

    private static readonly string[] ExcludedTextSubstrings =
        ["nano-banana", "computer-use", "native-audio", "deep-research", "embedding"];

    private readonly TimeProvider _clock = clock ?? TimeProvider.System;
    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly ConcurrentDictionary<string, DateTimeOffset> _unavailable = new(StringComparer.OrdinalIgnoreCase);

    private volatile LiveState? _liveState;
    private DateTimeOffset? _failedAt;
    private DateTimeOffset? _lastForceRefreshAt;

    private sealed record LiveState(IReadOnlyList<DiscoveredGoogleModel> Models, DateTimeOffset UpdatedAt);

    [GeneratedRegex(@"^[A-Za-z0-9._\-]{1,120}$", RegexOptions.CultureInvariant)]
    private static partial Regex SafeModelIdPattern();

    [GeneratedRegex(@"(?<=[-_])(?<major>\d{1,2})(?:\.(?<minor>\d{1,2}))?(?=$|[-_])", RegexOptions.CultureInvariant)]
    private static partial Regex VersionTokenPattern();

    public async Task<GoogleModelCatalogSnapshot> GetSnapshotAsync(bool allowNetwork = true, CancellationToken ct = default)
    {
        var now = _clock.GetUtcNow();
        if (_liveState is { } fresh && now - fresh.UpdatedAt < CatalogLifetime)
            return BuildLiveSnapshot(fresh);

        if (!allowNetwork)
            return _liveState is { } cached ? BuildLiveSnapshot(cached) : BuildSeedSnapshot();

        await _lock.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            now = _clock.GetUtcNow();
            if (_liveState is { } updated && now - updated.UpdatedAt < CatalogLifetime)
                return BuildLiveSnapshot(updated);

            if (_failedAt is { } failed && now - failed < RetryAfterFailure)
                return _liveState is { } stale ? BuildLiveSnapshot(stale) : BuildSeedSnapshot();

            var (fetched, attemptedNetwork) = await FetchLiveModelsAsync(ct).ConfigureAwait(false);
            if (fetched is { Count: > 0 })
            {
                var ranked = RankAll(fetched);
                _failedAt = null;
                _liveState = new LiveState(ranked, _clock.GetUtcNow());
                return BuildLiveSnapshot(_liveState);
            }

            if (attemptedNetwork)
                _failedAt = _clock.GetUtcNow();

            return _liveState is { } existing ? BuildLiveSnapshot(existing) : BuildSeedSnapshot();
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<GoogleModelCatalogSnapshot> RefreshAsync(bool bypassThrottle, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            var now = _clock.GetUtcNow();
            if (!bypassThrottle)
            {
                if (_lastForceRefreshAt is { } lastForce && now - lastForce < MinForceRefreshInterval)
                    return _liveState is { } recent ? BuildLiveSnapshot(recent) : BuildSeedSnapshot();

                if (_failedAt is { } failed && now - failed < RetryAfterFailure)
                    return _liveState is { } stale ? BuildLiveSnapshot(stale) : BuildSeedSnapshot();
            }
            else
            {
                _failedAt = null;
            }

            _lastForceRefreshAt = now;

            var (fetched, attemptedNetwork) = await FetchLiveModelsAsync(ct).ConfigureAwait(false);
            if (fetched is { Count: > 0 })
            {
                if (bypassThrottle)
                    _unavailable.Clear();

                var ranked = RankAll(fetched);
                _failedAt = null;
                _liveState = new LiveState(ranked, _clock.GetUtcNow());
                return BuildLiveSnapshot(_liveState);
            }

            if (attemptedNetwork)
                _failedAt = _clock.GetUtcNow();

            return _liveState is { } existing ? BuildLiveSnapshot(existing) : BuildSeedSnapshot();
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<string> ResolveModelAsync(
        GoogleModelCapability capability,
        string? requestedOrConfiguredModel,
        bool strictTierMatch = false,
        CancellationToken ct = default)
    {
        var requested = requestedOrConfiguredModel?.Trim();
        var snapshot = await GetSnapshotAsync(allowNetwork: true, ct).ConfigureAwait(false);
        var capModels = RankedForCapability(snapshot, capability);

        if (IGoogleModelCatalog.IsAutoModel(requested))
        {
            var auto = capModels.FirstOrDefault(m => !m.Deprecated && !IsMarkedUnavailable(m.Id))
                ?? capModels.FirstOrDefault(m => !IsMarkedUnavailable(m.Id))
                ?? capModels.FirstOrDefault();
            return auto?.Id ?? OfflineDefaultFor(capability);
        }

        var concrete = requested!;
        var isPro = IsProModel(concrete);
        var markedDead = IsMarkedUnavailable(concrete);
        var isLiveSnapshot = string.Equals(snapshot.Source, "live", StringComparison.OrdinalIgnoreCase);

        if (!markedDead)
        {
            // When offline (no live catalog yet), preserve explicit concrete model unless it was negatively cached.
            if (!isLiveSnapshot || capModels.Count == 0)
                return concrete;

            // Present anywhere in the live catalog -> honor operator/caller selection directly.
            if (snapshot.Models.Any(m => string.Equals(m.Id, concrete, StringComparison.OrdinalIgnoreCase)))
                return concrete;
        }

        // Model is negatively cached (404'd) OR missing from the live catalog.
        var replacement = FindReplacement(capModels, concrete, strictTierMatch && isPro, excludeModel: concrete);
        if (replacement is not null)
            return replacement;

        // Strict tier match found no active replacement of the required tier (e.g. Pro TTS with no other Pro TTS):
        // never silently downgrade Pro to Flash.
        if (strictTierMatch && isPro)
            return concrete;

        return capModels.FirstOrDefault(m => !m.Deprecated && !IsMarkedUnavailable(m.Id) && !string.Equals(m.Id, concrete, StringComparison.OrdinalIgnoreCase))?.Id
            ?? OfflineFallbackExcluding(capability, concrete, preserveProTier: strictTierMatch && isPro)
            ?? concrete;
    }

    public async Task<IReadOnlyList<string>> GetCandidateModelsAsync(
        GoogleModelCapability capability,
        string? preferredModel,
        bool preserveProTier = false,
        CancellationToken ct = default)
    {
        var snapshot = await GetSnapshotAsync(allowNetwork: true, ct).ConfigureAwait(false);
        var capModels = RankedForCapability(snapshot, capability);
        var isLiveSnapshot = string.Equals(snapshot.Source, "live", StringComparison.OrdinalIgnoreCase);

        var preferred = IGoogleModelCatalog.IsAutoModel(preferredModel) ? null : preferredModel!.Trim();
        var enforcePro = preserveProTier && preferred is not null && IsProModel(preferred);

        var result = new List<string>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void TryAdd(string? id)
        {
            if (string.IsNullOrWhiteSpace(id)) return;
            var clean = id.Trim();
            if (!SafeModelIdPattern().IsMatch(clean)) return;
            if (IsMarkedUnavailable(clean)) return;
            if (enforcePro && !IsProModel(clean)) return;
            if (seen.Add(clean)) result.Add(clean);
        }

        // Prioritize preferred model when available and either present in live or non-deprecated offline.
        if (preferred is not null && !IsMarkedUnavailable(preferred))
        {
            var presentInLive = isLiveSnapshot && snapshot.Models.Any(m => string.Equals(m.Id, preferred, StringComparison.OrdinalIgnoreCase));
            var retired = IsKnownDeprecatedId(preferred, capability);
            if ((isLiveSnapshot && presentInLive && !retired) || (!isLiveSnapshot && !retired))
            {
                TryAdd(preferred);
            }
            else if (isLiveSnapshot && presentInLive && enforcePro)
            {
                TryAdd(preferred);
            }
        }

        // Ranked live/snapshot active non-deprecated models
        foreach (var model in capModels.Where(m => !m.Deprecated))
            TryAdd(model.Id);

        // Active curated seed fallbacks (never retired models like gemini-2.5-flash)
        foreach (var seed in ActiveCuratedFallbackIds(capability))
            TryAdd(seed);

        // Last resort: non-deprecated preferred or offline default (still respecting enforcePro)
        if (result.Count == 0 && preferred is not null && !IsMarkedUnavailable(preferred))
            TryAdd(preferred);

        if (result.Count == 0 && !enforcePro)
            result.Add(OfflineDefaultFor(capability));

        return result;
    }

    public async Task<IReadOnlyList<AiModelChoice>> GetModelChoicesAsync(
        string providerId,
        bool allowNetwork = true,
        CancellationToken ct = default)
    {
        var descriptor = KnownAiProviders.Find(providerId);
        var curated = descriptor?.Models ?? [];

        if (!IGoogleModelCatalog.TryMapCapability(providerId, out var capability))
            return curated;

        var snapshot = await GetSnapshotAsync(allowNetwork, ct).ConfigureAwait(false);
        var curatedById = curated.ToDictionary(m => m.Id, StringComparer.OrdinalIgnoreCase);

        if (!string.Equals(snapshot.Source, "live", StringComparison.OrdinalIgnoreCase))
        {
            return
            [
                .. curated.Select(c =>
                {
                    var deprecated = c.Deprecated || IsKnownDeprecatedId(c.Id, capability);
                    var available = !IsMarkedUnavailable(c.Id);
                    return c with
                    {
                        Source = "catalog",
                        Deprecated = deprecated,
                        Available = available,
                        Tier = deprecated ? "legacy" : c.Tier
                    };
                })
            ];
        }

        var liveModels = RankedForCapability(snapshot, capability);
        var choices = new List<AiModelChoice>(liveModels.Count + curated.Count);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var assignedRecommended = false;

        foreach (var live in liveModels)
        {
            if (!seen.Add(live.Id)) continue;
            curatedById.TryGetValue(live.Id, out var matched);

            var available = !IsMarkedUnavailable(live.Id);
            var recommended = !assignedRecommended && !live.Deprecated && available;
            if (recommended) assignedRecommended = true;

            var label = BuildLabel(live, matched, recommended);
            var detail = matched?.Detail ?? Clip(live.Description, 220);
            var tier = live.Deprecated ? "legacy" : (matched?.Tier ?? live.Tier);

            choices.Add(new AiModelChoice(
                live.Id,
                label,
                detail,
                tier,
                Recommended: recommended,
                Source: "live",
                Deprecated: live.Deprecated,
                Available: available));
        }

        // Preserve curated entries missing from live (marked Available = false) so operators can see why an old pin is missing.
        foreach (var entry in curated)
        {
            if (!seen.Add(entry.Id)) continue;
            var deprecated = entry.Deprecated || IsKnownDeprecatedId(entry.Id, capability);
            choices.Add(entry with
            {
                Recommended = false,
                Source = "catalog",
                Deprecated = deprecated,
                Available = false,
                Tier = deprecated ? "legacy" : entry.Tier
            });
        }

        return choices;
    }

    public bool IsAllowedModel(string providerId, string modelId, string? configuredModel)
    {
        var trimmed = modelId?.Trim();
        if (string.IsNullOrEmpty(trimmed)) return false;
        if (IGoogleModelCatalog.IsAutoModel(trimmed)) return true;
        if (!SafeModelIdPattern().IsMatch(trimmed)) return false;

        if (!string.IsNullOrWhiteSpace(configuredModel)
            && string.Equals(trimmed, configuredModel.Trim(), StringComparison.Ordinal))
        {
            return true;
        }

        var descriptor = KnownAiProviders.Find(providerId);
        if (descriptor is not null && descriptor.Allows(trimmed, configuredModel))
            return true;

        if (IGoogleModelCatalog.TryMapCapability(providerId, out var capability) && _liveState is { } live)
        {
            return live.Models.Any(m =>
                m.Capability == capability && string.Equals(m.Id, trimmed, StringComparison.Ordinal));
        }

        return false;
    }

    public bool IsDeprecatedModel(string? modelId, GoogleModelCapability? capability = null)
    {
        if (IGoogleModelCatalog.IsAutoModel(modelId)) return false;
        var trimmed = modelId!.Trim();

        if (_liveState is { } live)
        {
            var match = live.Models.FirstOrDefault(m =>
                string.Equals(m.Id, trimmed, StringComparison.OrdinalIgnoreCase)
                && (capability is null || m.Capability == capability.Value));
            if (match is not null)
                return match.Deprecated;
        }

        return IsKnownDeprecatedId(trimmed, capability);
    }

    public void IngestRawModelsJson(string json)
    {
        if (string.IsNullOrWhiteSpace(json)) return;

        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object) return;

            var parsed = ParseModelsFromPage(root, out var nextPageToken);
            if (parsed.Count == 0) return;

            var now = _clock.GetUtcNow();
            List<DiscoveredGoogleModel> merged;

            // If this came from a paginated single-page probe (e.g. GET /models without pageSize) and we already
            // hold a fresh full snapshot, merge rather than discarding page 2+ models.
            if (!string.IsNullOrEmpty(nextPageToken)
                && _liveState is { } existing
                && now - existing.UpdatedAt < CatalogLifetime)
            {
                var byId = existing.Models.ToDictionary(m => m.Id, StringComparer.OrdinalIgnoreCase);
                foreach (var model in parsed)
                    byId[model.Id] = model;
                merged = [.. byId.Values];
            }
            else
            {
                merged = parsed;
            }

            _liveState = new LiveState(RankAll(merged), now);
            _failedAt = null;
        }
        catch (JsonException)
        {
            // Ignore malformed JSON during best-effort warming.
        }
    }

    public void MarkUnavailable(string modelId)
    {
        var trimmed = modelId?.Trim();
        if (string.IsNullOrWhiteSpace(trimmed)) return;
        _unavailable[trimmed] = _clock.GetUtcNow() + UnavailableTtl;
    }

    public bool IsMarkedUnavailable(string modelId)
    {
        var trimmed = modelId?.Trim();
        if (string.IsNullOrWhiteSpace(trimmed)) return false;

        if (!_unavailable.TryGetValue(trimmed, out var until))
            return false;

        if (until > _clock.GetUtcNow())
            return true;

        _unavailable.TryRemove(trimmed, out _);
        return false;
    }

    public void Invalidate()
    {
        _liveState = null;
        _failedAt = null;
        _lastForceRefreshAt = null;
        _unavailable.Clear();
    }

    // ------------------------------------------------------------------------- live discovery

    private async Task<(List<DiscoveredGoogleModel>? Models, bool AttemptedNetwork)> FetchLiveModelsAsync(CancellationToken ct)
    {
        var keyCandidates = await CollectGoogleSecretCandidatesAsync(ct).ConfigureAwait(false);
        if (keyCandidates.Count == 0)
            return (null, false);

        var target = TryCreateNativeClient();
        if (target is null)
            return (null, false);

        var (client, endpointPrefix, clientProviderId) = target.Value;

        for (var i = 0; i < keyCandidates.Count; i++)
        {
            var candidate = keyCandidates[i];
            var discovered = new Dictionary<string, DiscoveredGoogleModel>(StringComparer.OrdinalIgnoreCase);
            string? pageToken = null;
            var keyFailed = false;
            var tryNextKey = false;

            try
            {
                for (var page = 0; page < MaxPages; page++)
                {
                    var relativeUrl = $"{endpointPrefix}models?pageSize={PageSize}" +
                                      (string.IsNullOrEmpty(pageToken) ? string.Empty : $"&pageToken={Uri.EscapeDataString(pageToken)}");

                    using var request = new HttpRequestMessage(HttpMethod.Get, relativeUrl);
                    request.Headers.Add("x-goog-api-key", candidate.Secret);

                    using var response = await client.SendAsync(request, ct).ConfigureAwait(false);

                    if (response.IsSuccessStatusCode)
                    {
                        var body = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                        using var doc = JsonDocument.Parse(body);
                        foreach (var model in ParseModelsFromPage(doc.RootElement, out pageToken))
                            discovered[model.Id] = model;

                        if (string.IsNullOrEmpty(pageToken))
                            break;
                        continue;
                    }

                    keyFailed = true;
                    var status = (int)response.StatusCode;
                    string? payload = null;
                    try { payload = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false); }
                    catch (Exception ex) when (ex is not OperationCanceledException) { }

                    var identifier = HttpAiProviderBase.ShortErrorIdentifier(payload);
                    var outcome = MapHttpFailureToSecretOutcome(status, identifier);
                    if (outcome is { } secretOutcome)
                    {
                        await secrets.RecordSecretOutcomeAsync(
                            clientProviderId, candidate.KeyId, candidate.Fingerprint, secretOutcome,
                            identifier ?? $"http-{status}", null, CancellationToken.None).ConfigureAwait(false);
                        tryNextKey = true;
                    }
                    else
                    {
                        logger.LogInformation(
                            "Google model catalog refresh returned HTTP {Status} ({Identifier}).",
                            status, identifier ?? "none");
                    }

                    break;
                }

                if (!keyFailed)
                {
                    await secrets.RecordSecretOutcomeAsync(
                        clientProviderId, candidate.KeyId, candidate.Fingerprint,
                        AiSecretOutcomeKind.Succeeded, null, null, CancellationToken.None).ConfigureAwait(false);

                    if (discovered.Count > 0)
                    {
                        logger.LogInformation(
                            "Google model catalog discovered {Count} live models.",
                            discovered.Count);
                        return ([.. discovered.Values], true);
                    }
                }
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested)
            {
                throw;
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                logger.LogInformation(
                    "Google model catalog refresh failed ({ErrorType}); keeping cached/seed models.",
                    ex.GetType().Name);
                return (null, true);
            }

            if (!tryNextKey) break;
        }

        return (null, true);
    }

    private (HttpClient Client, string EndpointPrefix, AiProviderId ProviderId)? TryCreateNativeClient()
    {
        var opts = aiOptions.CurrentValue;

        // Pass 1: Native v1beta endpoints (gemini-tts / gemini-image, never /openai).
        foreach (var rawId in NativeEndpointPreference)
        {
            if (!AiProviderId.TryParse(rawId, out var pid)) continue;
            var configured = opts.ProviderFor(pid);
            if (configured is null || string.IsNullOrWhiteSpace(configured.BaseUrl)) continue;
            var normalized = configured.BaseUrl.Trim().TrimEnd('/');
            if (normalized.EndsWith("/openai", StringComparison.OrdinalIgnoreCase)) continue;

            if (TryCreateClient(pid) is { } client)
                return (client, string.Empty, pid);
        }

        // Pass 2: Fallback to gemini provider's OpenAI-compat URL by stepping up one segment ("../models")
        // so we still call https://generativelanguage.googleapis.com/v1beta/models through the guarded client.
        foreach (var rawId in NativeEndpointPreference)
        {
            if (!AiProviderId.TryParse(rawId, out var pid)) continue;
            var configured = opts.ProviderFor(pid);
            if (configured is null || string.IsNullOrWhiteSpace(configured.BaseUrl)) continue;

            if (TryCreateClient(pid) is { } client)
            {
                var path = client.BaseAddress?.AbsolutePath.TrimEnd('/') ?? string.Empty;
                var prefix = path.EndsWith("/openai", StringComparison.OrdinalIgnoreCase) ? "../" : string.Empty;
                return (client, prefix, pid);
            }
        }

        // Pass 3: Allow stubbed test factories where AiOptions has no provider entry.
        var fallbackPid = AiProviderId.Parse(KnownAiProviders.GeminiTts);
        if (TryCreateClient(fallbackPid) is { } fallbackClient)
        {
            var path = fallbackClient.BaseAddress?.AbsolutePath.TrimEnd('/') ?? string.Empty;
            var prefix = path.EndsWith("/openai", StringComparison.OrdinalIgnoreCase) ? "../" : string.Empty;
            return (fallbackClient, prefix, fallbackPid);
        }

        return null;
    }

    private HttpClient? TryCreateClient(AiProviderId providerId)
    {
        try
        {
            return httpClientFactory.Create(providerId);
        }
        catch (AiEndpointException)
        {
            return null;
        }
    }

    private async Task<List<AiSecretCandidate>> CollectGoogleSecretCandidatesAsync(CancellationToken ct)
    {
        var combined = new List<AiSecretCandidate>();
        var seenKeys = new HashSet<string>(StringComparer.Ordinal);

        foreach (var rawId in GoogleProviderIds)
        {
            if (!AiProviderId.TryParse(rawId, out var pid)) continue;
            var candidates = await secrets.GetSecretCandidatesAsync(pid, ct).ConfigureAwait(false);
            foreach (var item in candidates)
            {
                if (string.IsNullOrWhiteSpace(item.Secret)) continue;
                var dedupeKey = string.IsNullOrWhiteSpace(item.Fingerprint) || item.Fingerprint == "single"
                    ? item.Secret
                    : item.Fingerprint;
                if (seenKeys.Add(dedupeKey))
                    combined.Add(item);
            }
        }

        return combined;
    }

    private static AiSecretOutcomeKind? MapHttpFailureToSecretOutcome(int status, string? identifier)
    {
        if (status is 401 or 403 ||
            (status == 400 && identifier is not null && identifier.StartsWith("API_KEY_", StringComparison.OrdinalIgnoreCase)))
        {
            return AiSecretOutcomeKind.CredentialRejected;
        }

        if (status == 429)
        {
            var isDaily = identifier is not null &&
                (identifier.Contains("PerDay", StringComparison.OrdinalIgnoreCase) ||
                 identifier.Contains("Daily", StringComparison.OrdinalIgnoreCase));
            return isDaily ? AiSecretOutcomeKind.QuotaExhausted : AiSecretOutcomeKind.RateLimited;
        }

        return null;
    }

    // ------------------------------------------------------------------------- parsing & classification

    internal static List<DiscoveredGoogleModel> ParseModelsFromPage(JsonElement root, out string? nextPageToken)
    {
        nextPageToken = ReadString(root, "nextPageToken", "next_page_token");
        var list = new List<DiscoveredGoogleModel>();

        var modelsProp = ReadProperty(root, "models", "models");
        if (modelsProp is not { ValueKind: JsonValueKind.Array } array)
            return list;

        foreach (var item in array.EnumerateArray())
        {
            if (ParseModelEntry(item) is { } model)
                list.Add(model);
        }

        return list;
    }

    private static DiscoveredGoogleModel? ParseModelEntry(JsonElement entry)
    {
        if (entry.ValueKind != JsonValueKind.Object) return null;

        var rawName = ReadString(entry, "name", "name");
        if (string.IsNullOrWhiteSpace(rawName)) return null;

        var id = rawName.Trim();
        if (id.StartsWith("models/", StringComparison.OrdinalIgnoreCase))
            id = id["models/".Length..];

        if (!SafeModelIdPattern().IsMatch(id)) return null;

        var methods = ReadStringList(entry, "supportedGenerationMethods", "supported_generation_methods");
        var capability = ClassifyCapability(id, methods);
        if (capability is null) return null;

        var displayName = Clip(ReadString(entry, "displayName", "display_name"), 100) ?? id;
        var description = Clip(ReadString(entry, "description", "description"), 400);
        var (major, minor) = ParseVersion(id);
        var deprecated = IsDeprecated(id, displayName, description, capability.Value);
        var tier = InferTier(id, capability.Value, deprecated);
        var inputLimit = ReadInt(entry, "inputTokenLimit", "input_token_limit");
        var outputLimit = ReadInt(entry, "outputTokenLimit", "output_token_limit");

        return new DiscoveredGoogleModel(
            Id: id,
            DisplayName: displayName,
            Description: description,
            Capability: capability.Value,
            SupportedMethods: methods,
            VersionMajor: major,
            VersionMinor: minor,
            Tier: tier,
            Recommended: false,
            Deprecated: deprecated,
            Source: "live",
            InputTokenLimit: inputLimit,
            OutputTokenLimit: outputLimit);
    }

    internal static GoogleModelCapability? ClassifyCapability(string id, IReadOnlyList<string> methods)
    {
        var lower = id.ToLowerInvariant();
        var hasMethods = methods.Count > 0;
        var supportsGenerateContent = !hasMethods
            || methods.Any(m => string.Equals(m, "generateContent", StringComparison.OrdinalIgnoreCase));

        // Music: lyria-*
        if (lower.StartsWith("lyria-", StringComparison.Ordinal))
            return GoogleModelCapability.Music;

        // Video: veo-* or gemini-omni-*
        if (lower.StartsWith("veo-", StringComparison.Ordinal)
            || lower.StartsWith("gemini-omni-", StringComparison.Ordinal))
        {
            return GoogleModelCapability.Video;
        }

        // Speech: gemini-*tts* supporting generateContent
        if (lower.StartsWith("gemini-", StringComparison.Ordinal)
            && HasTokenOrSuffix(lower, "tts"))
        {
            return supportsGenerateContent ? GoogleModelCapability.Speech : null;
        }

        // Image: (gemini-*image* OR nano-banana*) supporting generateContent
        // Excludes Imagen predict-only models because GeminiImageProvider calls :generateContent.
        if (lower.StartsWith("nano-banana", StringComparison.Ordinal)
            || (lower.StartsWith("gemini-", StringComparison.Ordinal) && HasTokenOrSuffix(lower, "image")))
        {
            return supportsGenerateContent ? GoogleModelCapability.Image : null;
        }

        // Text (includes multimodal vision): gemini-* supporting generateContent minus specialized exclusions
        if (lower.StartsWith("gemini-", StringComparison.Ordinal))
        {
            if (!supportsGenerateContent) return null;

            foreach (var excluded in ExcludedTextSubstrings)
            {
                if (lower.Contains(excluded, StringComparison.Ordinal))
                    return null;
            }

            var tokens = lower.Split(['-', '_'], StringSplitOptions.RemoveEmptyEntries);
            foreach (var token in tokens)
            {
                if (ExcludedTextTokens.Contains(token, StringComparer.Ordinal))
                    return null;
            }

            return GoogleModelCapability.Text;
        }

        return null;
    }

    internal static (int Major, int Minor) ParseVersion(string id)
    {
        var match = VersionTokenPattern().Match(id);
        if (!match.Success) return (0, 0);

        var major = int.TryParse(match.Groups["major"].Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var maj)
            ? maj : 0;
        var minor = match.Groups["minor"].Success
            && int.TryParse(match.Groups["minor"].Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var min)
            ? min : 0;
        return (major, minor);
    }

    internal static bool IsDeprecated(string id, string? displayName, string? description, GoogleModelCapability capability)
    {
        if (IsKnownDeprecatedId(id, capability))
            return true;

        return ContainsDeprecationKeyword(displayName) || ContainsDeprecationKeyword(description);
    }

    internal static bool IsKnownDeprecatedId(string id, GoogleModelCapability? capability = null)
    {
        var lower = id.Trim().ToLowerInvariant();
        if (lower.StartsWith("gemini-1.0", StringComparison.Ordinal)
            || lower.StartsWith("gemini-1.5", StringComparison.Ordinal)
            || lower.StartsWith("gemini-2.0", StringComparison.Ordinal)
            || lower.StartsWith("gemini-4-argon", StringComparison.Ordinal)
            || string.Equals(lower, "veo-3.1-generate-preview", StringComparison.Ordinal))
        {
            return true;
        }

        // gemini-2.5-flash-image (Image) and gemini-2.5-pro-preview-tts (Pro Speech) remain active fallbacks
        // unless Google's live metadata marks them deprecated.
        if (lower.StartsWith("gemini-2.5-flash", StringComparison.Ordinal))
        {
            if (capability == GoogleModelCapability.Image || HasTokenOrSuffix(lower, "image"))
                return false;
            return true;
        }

        if (lower.StartsWith("gemini-2.5-pro", StringComparison.Ordinal))
        {
            if (capability == GoogleModelCapability.Speech || HasTokenOrSuffix(lower, "tts"))
                return false;
            return true;
        }

        return false;
    }

    private static bool ContainsDeprecationKeyword(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return false;
        foreach (var keyword in DeprecationKeywords)
        {
            if (text.Contains(keyword, StringComparison.OrdinalIgnoreCase))
                return true;
        }
        return false;
    }

    internal static string InferTier(string id, GoogleModelCapability capability, bool deprecated)
    {
        if (deprecated) return "legacy";
        var lower = id.ToLowerInvariant();

        return capability switch
        {
            GoogleModelCapability.Text => lower.Contains("lite", StringComparison.Ordinal)
                ? "cheaper"
                : (lower.Contains("carbon", StringComparison.Ordinal)
                    || lower.Contains("hydrogen", StringComparison.Ordinal)
                    || lower.Contains("ultra", StringComparison.Ordinal)
                    || HasTokenOrSuffix(lower, "pro"))
                    ? "best"
                    : "balanced",

            GoogleModelCapability.Speech => lower.Contains("lite", StringComparison.Ordinal)
                ? "cheaper"
                : (HasTokenOrSuffix(lower, "pro") || HasTokenOrSuffix(lower, "flash"))
                    ? "best"
                    : "balanced",

            GoogleModelCapability.Image => lower.StartsWith("nano-banana", StringComparison.Ordinal)
                || HasTokenOrSuffix(lower, "pro")
                ? "best"
                : "balanced",

            GoogleModelCapability.Music => lower.Contains("clip", StringComparison.Ordinal)
                ? "cheaper"
                : "best",

            GoogleModelCapability.Video => lower.Contains("fast", StringComparison.Ordinal)
                ? "balanced"
                : "best",

            _ => "balanced"
        };
    }

    internal static bool IsProModel(string modelId)
    {
        var lower = modelId.ToLowerInvariant();
        var tokens = lower.Split(['-', '_'], StringSplitOptions.RemoveEmptyEntries);
        return tokens.Contains("pro", StringComparer.Ordinal);
    }

    private static bool IsPreviewOrExp(string modelId)
    {
        var lower = modelId.ToLowerInvariant();
        var tokens = lower.Split(['-', '_'], StringSplitOptions.RemoveEmptyEntries);
        return tokens.Contains("preview", StringComparer.Ordinal)
            || tokens.Contains("exp", StringComparer.Ordinal)
            || tokens.Contains("experimental", StringComparer.Ordinal);
    }

    private static bool IsLatestAlias(string modelId) =>
        modelId.EndsWith("-latest", StringComparison.OrdinalIgnoreCase);

    private static bool HasTokenOrSuffix(string lower, string token)
    {
        var tokens = lower.Split(['-', '_'], StringSplitOptions.RemoveEmptyEntries);
        return tokens.Contains(token, StringComparer.Ordinal);
    }

    // ------------------------------------------------------------------------- ranking

    private List<DiscoveredGoogleModel> RankAll(IEnumerable<DiscoveredGoogleModel> models)
    {
        var result = new List<DiscoveredGoogleModel>();

        foreach (var group in models.GroupBy(m => m.Capability).OrderBy(g => g.Key))
        {
            var ordered = group
                .OrderBy(m => SortKey(m, unavailable: false))
                .ToList();

            var assignedRecommended = false;
            for (var i = 0; i < ordered.Count; i++)
            {
                var item = ordered[i];
                var recommended = !assignedRecommended && !item.Deprecated;
                if (recommended) assignedRecommended = true;
                result.Add(item with { Recommended = recommended });
            }
        }

        return result;
    }

    private List<DiscoveredGoogleModel> RankedForCapability(
        GoogleModelCatalogSnapshot snapshot, GoogleModelCapability capability)
    {
        var items = snapshot.Models.Where(m => m.Capability == capability);
        return string.Equals(snapshot.Source, "live", StringComparison.OrdinalIgnoreCase)
            ? [.. items.OrderBy(m => SortKey(m, unavailable: IsMarkedUnavailable(m.Id)))]
            : [.. items];
    }

    private (int Unavailable, int Deprecated, int StabilityAndVariant, int NegMajor, int NegMinor, int TieBreaker, string Id)
        SortKey(DiscoveredGoogleModel model, bool unavailable)
    {
        var lower = model.Id.ToLowerInvariant();
        var preview = IsPreviewOrExp(lower);
        var alias = IsLatestAlias(lower);
        var isLite = HasTokenOrSuffix(lower, "lite");
        var isPro = IsProModel(lower);
        var isFlash = HasTokenOrSuffix(lower, "flash");

        var effMajor = model.VersionMajor;
        var effMinor = model.VersionMinor;

        int bucket;
        int tieBreaker = 0;

        switch (model.Capability)
        {
            case GoogleModelCapability.Text:
                // Newest balanced/flash/carbon/neon > flash-lite > pro > alias > preview
                if (preview)
                {
                    bucket = 4;
                    tieBreaker = isLite ? 1 : isPro ? 2 : 0;
                }
                else if (alias)
                {
                    bucket = 3;
                }
                else if (isLite)
                {
                    bucket = 1;
                }
                else if (isPro)
                {
                    bucket = 2;
                }
                else
                {
                    bucket = 0;
                    // Within same major.minor (e.g. 4.0): carbon/flash/neon all top tier; prefer carbon/flash/neon cleanly
                    tieBreaker = lower.Contains("carbon", StringComparison.Ordinal) ? 0
                        : isFlash ? 1
                        : lower.Contains("neon", StringComparison.Ordinal) ? 2
                        : 3;
                }
                break;

            case GoogleModelCapability.Speech:
                // Newest flash-tts > pro-tts > flash-lite-tts > preview
                if (preview)
                {
                    bucket = 3;
                    tieBreaker = isFlash && !isLite ? 0 : isPro ? 1 : isLite ? 2 : 3;
                }
                else if (isFlash && !isLite)
                {
                    bucket = 0;
                }
                else if (isPro)
                {
                    bucket = 1;
                }
                else if (isLite)
                {
                    bucket = 2;
                }
                else
                {
                    bucket = 0;
                    tieBreaker = 1;
                }
                break;

            case GoogleModelCapability.Image:
                // Newest non-deprecated image / nano-banana model; Nano Banana 2.x maps above Gemini 2.5 Flash Image
                bucket = preview ? 1 : 0;
                if (lower.StartsWith("nano-banana", StringComparison.Ordinal))
                {
                    effMajor = model.VersionMajor > 0 ? model.VersionMajor + 1 : 3;
                    tieBreaker = 0;
                }
                else
                {
                    tieBreaker = 1;
                }
                break;

            case GoogleModelCapability.Music:
                // Newest full Lyria > clip > preview
                bucket = preview ? 2 : lower.Contains("clip", StringComparison.Ordinal) ? 1 : 0;
                break;

            case GoogleModelCapability.Video:
                bucket = preview ? 1 : 0;
                break;

            default:
                bucket = preview ? 1 : 0;
                break;
        }

        return (
            Unavailable: unavailable ? 1 : 0,
            Deprecated: model.Deprecated ? 1 : 0,
            StabilityAndVariant: bucket,
            NegMajor: -effMajor,
            NegMinor: -effMinor,
            TieBreaker: tieBreaker,
            Id: lower);
    }

    // ------------------------------------------------------------------------- seed / snapshot helpers

    private GoogleModelCatalogSnapshot BuildLiveSnapshot(LiveState live)
    {
        // Re-order dynamically against the current negative cache while keeping Recommended accurate.
        var reordered = new List<DiscoveredGoogleModel>(live.Models.Count);
        foreach (var group in live.Models.GroupBy(m => m.Capability).OrderBy(g => g.Key))
        {
            var ordered = group
                .OrderBy(m => SortKey(m, unavailable: IsMarkedUnavailable(m.Id)))
                .ToList();

            var assigned = false;
            foreach (var item in ordered)
            {
                var available = !IsMarkedUnavailable(item.Id);
                var rec = !assigned && !item.Deprecated && available;
                if (rec) assigned = true;
                reordered.Add(item with { Recommended = rec });
            }
        }

        return new GoogleModelCatalogSnapshot("live", live.UpdatedAt.UtcDateTime, reordered);
    }

    private GoogleModelCatalogSnapshot BuildSeedSnapshot()
    {
        var seeds = new List<DiscoveredGoogleModel>();

        AddFromKnown(KnownAiProviders.Gemini, GoogleModelCapability.Text, seeds);
        AddFromKnown(KnownAiProviders.GeminiTts, GoogleModelCapability.Speech, seeds);
        AddFromKnown(KnownAiProviders.GeminiImage, GoogleModelCapability.Image, seeds);

        foreach (var musicId in new[] { "lyria-3.5", "lyria-3-pro-preview", "lyria-3-clip-preview" })
        {
            var (maj, min) = ParseVersion(musicId);
            seeds.Add(new DiscoveredGoogleModel(
                musicId, musicId, null, GoogleModelCapability.Music, ["createInteraction"],
                maj, min, InferTier(musicId, GoogleModelCapability.Music, false),
                Recommended: musicId == "lyria-3.5", Deprecated: false, Source: "catalog"));
        }

        var ranked = new List<DiscoveredGoogleModel>(seeds.Count);
        foreach (var group in seeds.GroupBy(m => m.Capability).OrderBy(g => g.Key))
        {
            var ordered = group
                .OrderBy(m => IsMarkedUnavailable(m.Id) ? 1 : 0)
                .ThenBy(m => m.Deprecated ? 1 : 0)
                .ThenBy(m => m.Recommended ? 0 : 1)
                .ThenBy(m => SortKey(m, unavailable: IsMarkedUnavailable(m.Id)))
                .ToList();
            var assigned = false;
            foreach (var item in ordered)
            {
                var rec = !assigned && !item.Deprecated && !IsMarkedUnavailable(item.Id);
                if (rec) assigned = true;
                ranked.Add(item with { Recommended = rec });
            }
        }

        return new GoogleModelCatalogSnapshot("catalog", null, ranked);
    }

    private static void AddFromKnown(
        string providerId, GoogleModelCapability capability, List<DiscoveredGoogleModel> target)
    {
        var descriptor = KnownAiProviders.Find(providerId);
        if (descriptor?.Models is null) return;

        foreach (var choice in descriptor.Models)
        {
            var (maj, min) = ParseVersion(choice.Id);
            var deprecated = choice.Deprecated || IsKnownDeprecatedId(choice.Id, capability);
            target.Add(new DiscoveredGoogleModel(
                Id: choice.Id,
                DisplayName: choice.Label,
                Description: choice.Detail,
                Capability: capability,
                SupportedMethods: ["generateContent"],
                VersionMajor: maj,
                VersionMinor: min,
                Tier: deprecated ? "legacy" : (choice.Tier ?? InferTier(choice.Id, capability, deprecated)),
                Recommended: choice.Recommended && !deprecated,
                Deprecated: deprecated,
                Source: "catalog"));
        }
    }

    private string? FindReplacement(
        IReadOnlyList<DiscoveredGoogleModel> rankedCapabilityModels,
        string requestedModel,
        bool requireProTier,
        string excludeModel)
    {
        foreach (var candidate in rankedCapabilityModels)
        {
            if (string.Equals(candidate.Id, excludeModel, StringComparison.OrdinalIgnoreCase)) continue;
            if (candidate.Deprecated || IsMarkedUnavailable(candidate.Id)) continue;
            if (requireProTier && !IsProModel(candidate.Id)) continue;
            return candidate.Id;
        }

        if (!requireProTier)
        {
            foreach (var candidate in rankedCapabilityModels)
            {
                if (string.Equals(candidate.Id, excludeModel, StringComparison.OrdinalIgnoreCase)) continue;
                if (IsMarkedUnavailable(candidate.Id)) continue;
                return candidate.Id;
            }
        }

        return null;
    }

    private string? OfflineFallbackExcluding(
        GoogleModelCapability capability, string excludeModel, bool preserveProTier)
    {
        foreach (var candidate in ActiveCuratedFallbackIds(capability))
        {
            if (string.Equals(candidate, excludeModel, StringComparison.OrdinalIgnoreCase)) continue;
            if (IsMarkedUnavailable(candidate)) continue;
            if (preserveProTier && !IsProModel(candidate)) continue;
            return candidate;
        }

        return null;
    }

    private static IReadOnlyList<string> ActiveCuratedFallbackIds(GoogleModelCapability capability) => capability switch
    {
        GoogleModelCapability.Text => ["gemini-3.8-flash", "gemini-4-carbon", "gemini-4-neon", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"],
        GoogleModelCapability.Speech => ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-2.5-pro-preview-tts"],
        GoogleModelCapability.Image => ["nano-banana-2.1", "gemini-2.5-flash-image"],
        GoogleModelCapability.Music => ["lyria-3.5", "lyria-3-pro-preview", "lyria-3-clip-preview"],
        GoogleModelCapability.Video => ["veo-3.2"],
        _ => ["gemini-3.8-flash"]
    };

    internal static string OfflineDefaultFor(GoogleModelCapability capability) => capability switch
    {
        GoogleModelCapability.Text => "gemini-3.8-flash",
        GoogleModelCapability.Speech => "gemini-3.8-flash-tts",
        GoogleModelCapability.Image => "gemini-2.5-flash-image",
        GoogleModelCapability.Music => "lyria-3.5",
        GoogleModelCapability.Video => "veo-3.2",
        _ => "gemini-3.8-flash"
    };

    private static string BuildLabel(DiscoveredGoogleModel live, AiModelChoice? curated, bool recommended)
    {
        if (curated is not null)
        {
            var baseLabel = curated.Label;
            if (live.Deprecated && !baseLabel.Contains("deprecated", StringComparison.OrdinalIgnoreCase)
                && !baseLabel.Contains("legacy", StringComparison.OrdinalIgnoreCase))
            {
                return $"{baseLabel} (deprecated)";
            }

            return baseLabel;
        }

        var name = string.IsNullOrWhiteSpace(live.DisplayName) ? live.Id : live.DisplayName.Trim();
        if (live.Deprecated && !name.Contains("deprecated", StringComparison.OrdinalIgnoreCase))
            return $"{name} (deprecated)";
        if (recommended && !name.Contains("recommended", StringComparison.OrdinalIgnoreCase))
            return $"{name} (recommended)";
        return name;
    }

    private static JsonElement? ReadProperty(JsonElement obj, string camel, string snake) =>
        obj.ValueKind == JsonValueKind.Object &&
        (obj.TryGetProperty(camel, out var value) || obj.TryGetProperty(snake, out value))
            ? value
            : null;

    private static string? ReadString(JsonElement obj, string camel, string snake) =>
        ReadProperty(obj, camel, snake) is { ValueKind: JsonValueKind.String } prop
            ? prop.GetString()
            : null;

    private static int? ReadInt(JsonElement obj, string camel, string snake) =>
        ReadProperty(obj, camel, snake) is { ValueKind: JsonValueKind.Number } prop && prop.TryGetInt32(out var n)
            ? n
            : null;

    private static IReadOnlyList<string> ReadStringList(JsonElement obj, string camel, string snake)
    {
        if (ReadProperty(obj, camel, snake) is not { ValueKind: JsonValueKind.Array } arr)
            return [];

        var list = new List<string>();
        foreach (var item in arr.EnumerateArray())
        {
            if (item.ValueKind == JsonValueKind.String && item.GetString() is { Length: > 0 } s)
                list.Add(s);
        }

        return list;
    }

    private static string? Clip(string? text, int max)
    {
        var trimmed = text?.Trim();
        if (string.IsNullOrEmpty(trimmed)) return null;
        return trimmed.Length <= max ? trimmed : trimmed[..max].TrimEnd();
    }
}
