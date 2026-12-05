using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Stories;
using AnimStudio.Domain.System;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// Panchang and ecosystem sync: authenticating to the ecosystem API and mirroring published posts there.
/// </summary>
public sealed partial class EcosystemAutomationService
{
    /// <summary>
    /// Source types that go to the Panchang Video Hub on their own after publishing. Any other post
    /// (e.g. an AI-trends video on Keshav Singh World) goes there only when the user asks for it.
    /// </summary>
    internal static bool IsAutoPanchangSource(AutomationSourceType sourceType) =>
        sourceType is AutomationSourceType.HinduPanchang
            or AutomationSourceType.HinduFestival
            or AutomationSourceType.DailyKatha
            or AutomationSourceType.AajKaItihaas;

    /// <summary>The Panchang API base and the auth it accepts; null (with <c>LastError</c> set) when unusable.</summary>
    private async Task<(string BaseUrl, string? SyncKey)?> ResolvePanchangTargetAsync(
        AutomationPost post,
        string? bearerToken,
        CancellationToken ct)
    {
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var rawBase = !string.IsNullOrWhiteSpace(settings.PanchangApiBaseUrl)
            ? settings.PanchangApiBaseUrl
            : ecosystemServiceOptions.CurrentValue.PanchangApiBaseUrl;

        if (!EcosystemSignalsClient.IsSafeEndpoint(rawBase, out var normalizedBase) || normalizedBase is null)
        {
            post.LastError = "Panchang API base URL is not configured (Global Autopilot & API Settings → Panchang API).";
            return null;
        }

        var syncKey = !string.IsNullOrWhiteSpace(ecosystemServiceOptions.CurrentValue.SyncKey)
            ? ecosystemServiceOptions.CurrentValue.SyncKey!.Trim()
            : Environment.GetEnvironmentVariable("ECOSYSTEM_SYNC_KEY")?.Trim();

        if (string.IsNullOrWhiteSpace(syncKey) && string.IsNullOrWhiteSpace(bearerToken))
        {
            post.LastError = "No SSO Bearer/ks_sso token or Ecosystem:SyncKey configured for Panchang Video Hub sync.";
            return null;
        }

        return (normalizedBase, syncKey);
    }

    private static void ApplyPanchangAuth(HttpRequestMessage req, string? syncKey, string? bearerToken)
    {
        if (!string.IsNullOrWhiteSpace(syncKey))
            req.Headers.TryAddWithoutValidation("X-Ecosystem-Key", syncKey);
        if (!string.IsNullOrWhiteSpace(bearerToken))
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken.Trim());
    }

    /// <summary>The public YouTube channel link for the channel this post went out on.</summary>
    private static string? BuildChannelUrl(AutomationPost post)
    {
        var handle = post.TargetChannelHandle?.Trim();
        if (!string.IsNullOrWhiteSpace(handle))
            return $"https://www.youtube.com/{(handle.StartsWith('@') ? handle : "@" + handle)}";
        var channelId = (post.PublishedChannelId ?? post.TargetChannelId)?.Trim();
        return !string.IsNullOrWhiteSpace(channelId) && channelId.StartsWith("UC", StringComparison.Ordinal)
            ? $"https://www.youtube.com/channel/{channelId}"
            : null;
    }

    private async Task<bool> TrySyncPublishedPostToEcosystemAsync(
        AutomationPost post,
        string? bearerToken,
        CancellationToken ct,
        bool explicitRequest = false)
    {
        if (string.IsNullOrWhiteSpace(post.PublishedVideoId) && string.IsNullOrWhiteSpace(post.PublishedVideoUrl))
            return false;

        if (!explicitRequest && !IsAutoPanchangSource(post.SourceType))
            return false;

        var target = await ResolvePanchangTargetAsync(post, bearerToken, ct).ConfigureAwait(false);
        if (target is null)
            return false;
        var (normalizedBase, syncKey) = target.Value;

        try
        {
            var client = httpClientFactory.CreateClient();
            using var req = new HttpRequestMessage(HttpMethod.Post, $"{normalizedBase}/api/videohub/automation-sync");
            ApplyPanchangAuth(req, syncKey, bearerToken);

            req.Content = JsonContent.Create(new
            {
                AutomationPostId = post.Id,
                Title = post.Title,
                Description = post.Description,
                YouTubeVideoId = post.PublishedVideoId,
                YouTubeUrl = post.PublishedVideoUrl,
                SourceType = post.SourceType.ToString(),
                DateKey = post.DateKey,
                PublishedDate = post.PublishedAtUtc ?? post.UpdatedAtUtc,
                ChannelName = !string.IsNullOrWhiteSpace(post.PublishedChannelTitle)
                    ? post.PublishedChannelTitle
                    : post.TargetChannelTitle,
                ChannelUrl = BuildChannelUrl(post),
                SourceChannelHandle = post.TargetChannelHandle,
                Format = post.Format == AutomationVideoFormat.Vertical ? "Short" : "Video",
                IsFeaturedDailyVideo = post.SourceType == AutomationSourceType.HinduPanchang
            }, options: JsonOpts);

            using var res = await client.SendAsync(req, ct).ConfigureAwait(false);
            if (!res.IsSuccessStatusCode)
            {
                var body = await res.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                var upstreamError = TryExtractEcosystemError(body);
                logger.LogWarning("Panchang Video Hub sync returned HTTP {Status} for post {PostId}: {Body}",
                    (int)res.StatusCode, post.Id, body);
                post.LastError = res.StatusCode == HttpStatusCode.Unauthorized
                    ? BuildPanchangUnauthorizedMessage(upstreamError, hasSyncKey: !string.IsNullOrWhiteSpace(syncKey))
                    : string.IsNullOrWhiteSpace(upstreamError)
                        ? $"Panchang sync HTTP {(int)res.StatusCode}"
                        : $"Panchang sync HTTP {(int)res.StatusCode}: {upstreamError}";
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return false;
            }

            post.SyncedToEcosystemAtUtc = UtcNow;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return true;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Panchang Video Hub sync failed for post {PostId}", post.Id);
            post.LastError = ex.Message;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return false;
        }
    }

    private static string BuildPanchangUnauthorizedMessage(string? upstreamError, bool hasSyncKey)
    {
        var detail = string.IsNullOrWhiteSpace(upstreamError)
            ? "Admin role or valid X-Ecosystem-Key required."
            : upstreamError;
        var hint = hasSyncKey
            ? "Verify Ecosystem:SyncKey / ECOSYSTEM_SYNC_KEY matches HinduPanchang and that HinduPanchang's Jwt__SigningKey matches id.keshavsingh.in."
            : "HinduPanchang rejected the SSO token (verify Jwt__SigningKey is configured on HinduPanchang to match id.keshavsingh.in) and AnimStudio has no Ecosystem:SyncKey / ECOSYSTEM_SYNC_KEY configured.";
        return $"Panchang sync HTTP 401: {detail} {hint}";
    }

    private static string? TryExtractEcosystemError(string? body)
    {
        if (string.IsNullOrWhiteSpace(body)) return null;
        try
        {
            using var doc = System.Text.Json.JsonDocument.Parse(body);
            if (doc.RootElement.ValueKind == System.Text.Json.JsonValueKind.Object)
            {
                if (doc.RootElement.TryGetProperty("message", out var msg) && msg.ValueKind == System.Text.Json.JsonValueKind.String)
                    return msg.GetString();
                if (doc.RootElement.TryGetProperty("error", out var err) && err.ValueKind == System.Text.Json.JsonValueKind.String)
                    return err.GetString();
            }
        }
        catch (System.Text.Json.JsonException)
        {
            // Non-JSON upstream responses fall back to bounded plain text below.
        }

        var trimmed = body.Trim();
        return trimmed.Length <= 200 ? trimmed : trimmed[..200];
    }
}
