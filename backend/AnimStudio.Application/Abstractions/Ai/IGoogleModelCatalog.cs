using AnimStudio.Application.Ai;

namespace AnimStudio.Application.Abstractions.Ai;

/// <summary>Functional modality bucket for a discovered Google Gemini / AI Studio model.</summary>
public enum GoogleModelCapability
{
    Text = 0,
    Speech = 1,
    Image = 2,
    Music = 3,
    Video = 4
}

/// <summary>A Google AI Studio model discovered live from <c>GET /v1beta/models</c> or seeded from the curated catalog.</summary>
public sealed record DiscoveredGoogleModel(
    string Id,
    string DisplayName,
    string? Description,
    GoogleModelCapability Capability,
    IReadOnlyList<string> SupportedMethods,
    int VersionMajor,
    int VersionMinor,
    string Tier,
    bool Recommended,
    bool Deprecated,
    string Source,
    int? InputTokenLimit = null,
    int? OutputTokenLimit = null);

/// <summary>Point-in-time snapshot of discovered Google models and where they came from.</summary>
public sealed record GoogleModelCatalogSnapshot(
    string Source,
    DateTime? UpdatedAtUtc,
    IReadOnlyList<DiscoveredGoogleModel> Models);

/// <summary>
/// Live, cached, self-healing Google AI Studio model catalog. Discovers active models from
/// <c>GET /v1beta/models</c>, ranks newer stable releases ahead of deprecated or 404'd ones,
/// and provides runtime fallback candidates so model deprecations never break studio pipelines.
/// </summary>
public interface IGoogleModelCatalog
{
    /// <summary>Sentinel value meaning "pick the highest-ranked active model automatically".</summary>
    const string AutoModelToken = "auto";

    /// <summary>True when <paramref name="model"/> requests automatic selection (<c>null</c>, blank, or <c>"auto"</c>).</summary>
    static bool IsAutoModel(string? model) =>
        string.IsNullOrWhiteSpace(model)
        || string.Equals(model.Trim(), AutoModelToken, StringComparison.OrdinalIgnoreCase);

    /// <summary>True when <paramref name="providerId"/> is one of the Google AI Studio providers backed by this catalog.</summary>
    static bool IsGoogleProvider(string? providerId) =>
        TryMapCapability(providerId, out _);

    /// <summary>Maps a Google provider id (<c>gemini</c>, <c>gemini-tts</c>, <c>gemini-image</c>) to its model capability.</summary>
    static bool TryMapCapability(string? providerId, out GoogleModelCapability capability)
    {
        if (string.Equals(providerId, KnownAiProviders.Gemini, StringComparison.OrdinalIgnoreCase))
        {
            capability = GoogleModelCapability.Text;
            return true;
        }

        if (string.Equals(providerId, KnownAiProviders.GeminiTts, StringComparison.OrdinalIgnoreCase))
        {
            capability = GoogleModelCapability.Speech;
            return true;
        }

        if (string.Equals(providerId, KnownAiProviders.GeminiImage, StringComparison.OrdinalIgnoreCase))
        {
            capability = GoogleModelCapability.Image;
            return true;
        }

        capability = default;
        return false;
    }

    /// <summary>Returns the current catalog snapshot, refreshing lazily when expired and <paramref name="allowNetwork"/> is true.</summary>
    Task<GoogleModelCatalogSnapshot> GetSnapshotAsync(bool allowNetwork = true, CancellationToken ct = default);

    /// <summary>Forces a live refresh (bypassing the 30-second auto-heal throttle, intended for explicit admin refresh).</summary>
    Task<GoogleModelCatalogSnapshot> RefreshAsync(CancellationToken ct = default) =>
        RefreshAsync(bypassThrottle: true, ct);

    /// <summary>Forces a live refresh; set <paramref name="bypassThrottle"/> to <c>false</c> for automatic 404 self-healing.</summary>
    Task<GoogleModelCatalogSnapshot> RefreshAsync(bool bypassThrottle, CancellationToken ct = default);

    /// <summary>
    /// Resolves the model id to call for <paramref name="capability"/>.
    /// Treats <c>null</c>, blank, and <c>"auto"</c> as automatic selection of the top-ranked live model,
    /// and heals unavailable or retired models while honoring <paramref name="strictTierMatch"/> (e.g. never downgrading Pro TTS to Flash).
    /// </summary>
    Task<string> ResolveModelAsync(
        GoogleModelCapability capability,
        string? requestedOrConfiguredModel,
        bool strictTierMatch = false,
        CancellationToken ct = default);

    /// <summary>
    /// Ordered candidate models to try for <paramref name="capability"/>, starting with <paramref name="preferredModel"/>
    /// when valid/live, followed by top-ranked live models and active curated fallbacks (excluding negatively cached dead models).
    /// When <paramref name="preserveProTier"/> is true and <paramref name="preferredModel"/> is a Pro model, non-Pro models are excluded.
    /// </summary>
    Task<IReadOnlyList<string>> GetCandidateModelsAsync(
        GoogleModelCapability capability,
        string? preferredModel,
        bool preserveProTier = false,
        CancellationToken ct = default);

    /// <summary>
    /// Builds the merged UI dropdown model list for <paramref name="providerId"/>, combining live discovered models
    /// with curated labels/details/tiers from <see cref="KnownAiProviders"/> and setting <c>Source</c>, <c>Deprecated</c>, and <c>Available</c>.
    /// </summary>
    Task<IReadOnlyList<AiModelChoice>> GetModelChoicesAsync(
        string providerId,
        bool allowNetwork = true,
        CancellationToken ct = default);

    /// <summary>
    /// Returns true if <paramref name="modelId"/> is permitted for per-request use on <paramref name="providerId"/>:
    /// <c>"auto"</c>, a live discovered model for that capability, a curated catalog model, or the operator-configured model
    /// (always enforcing safe path/model characters).
    /// </summary>
    bool IsAllowedModel(string providerId, string modelId, string? configuredModel);

    /// <summary>True when <paramref name="modelId"/> is known deprecated/retired either from live metadata or retired model rules.</summary>
    bool IsDeprecatedModel(string? modelId, GoogleModelCapability? capability = null);

    /// <summary>Zero-quota warming hook: ingests raw JSON returned by <c>GET /v1beta/models</c> (e.g. during API key verification).</summary>
    void IngestRawModelsJson(string json);

    /// <summary>Marks a model id as temporarily unavailable (e.g. after HTTP 404) so all callers skip it immediately.</summary>
    void MarkUnavailable(string modelId);

    /// <summary>True when <paramref name="modelId"/> is currently inside its negative dead-model cache window.</summary>
    bool IsMarkedUnavailable(string modelId);

    /// <summary>Clears cached live models, failure cooldown, and negative model cache (e.g. after Google keys change).</summary>
    void Invalidate();
}
