using System.Net;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai;

/// <summary>
/// Watches one of the person's own YouTube videos with Gemini (its URL passed as file data, so the app never downloads
/// it) and writes it as a Live movie script in the page's format. Ownership is checked before this is called.
/// </summary>
/// <remarks>
/// The reply is untrusted: only <see cref="MaxEnvelopeChars"/> of Gemini's answer are read, and
/// <see cref="OwnVideoScriptRules.CleanReply"/> keeps script lines only. Neither the reply nor the key is logged.
/// </remarks>
internal sealed class GeminiOwnVideoScriptWriter(
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> aiOptions,
    ILogger<GeminiOwnVideoScriptWriter> logger,
    IGoogleModelCatalog? googleCatalog = null) : IOwnVideoScriptWriter
{
    private static readonly string[] FallbackModels = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-2.5-flash"];
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(420) };

    /// <summary>The most of Gemini's whole answer (the JSON envelope) that is read.</summary>
    private const int MaxEnvelopeChars = 512 * 1024;

    public async Task<bool> IsConfiguredAsync(CancellationToken ct) => (await FindKeysAsync(ct).ConfigureAwait(false)).Count > 0;

    public async Task<OwnVideoScriptResult> WriteAsync(string videoId, string style, string guide, double? durationSeconds, CancellationToken ct)
    {
        if (!OwnVideoScriptRules.IsVideoId(videoId)) return new(null, null, "That isn't a YouTube video link.");
        if (!OwnVideoScriptRules.IsStyle(style)) return new(null, null, "Choose 2D or 3D.");
        var keys = await FindKeysAsync(ct).ConfigureAwait(false);
        if (keys.Count == 0) return new(null, null, "No Gemini key is set up.");

        var configured = aiOptions.CurrentValue.Providers.TryGetValue(KnownAiProviders.Gemini, out var opts)
                         && !string.IsNullOrWhiteSpace(opts.Model) ? opts.Model.Trim() : null;
        var candidates = googleCatalog is not null
            ? await googleCatalog.GetCandidateModelsAsync(GoogleModelCapability.Text, configured, ct: ct).ConfigureAwait(false)
            : Offline(configured);

        string? lastError = null;
        foreach (var model in candidates.Take(3))
        {
            foreach (var apiKey in keys)
            {
                try
                {
                    var (text, status) = await AskAsync(model, apiKey, videoId, style, guide, durationSeconds, ct).ConfigureAwait(false);
                    if (text is not null)
                    {
                        var script = OwnVideoScriptRules.CleanReply(text);
                        if (script is not null)
                        {
                            script = await ExtendAsync(script, model, apiKey, videoId, style, guide, durationSeconds, ct).ConfigureAwait(false);
                            return new(script, model, null);
                        }
                        lastError = "The video model's answer wasn't a script. Try again.";
                        break;
                    }
                    if (status == HttpStatusCode.NotFound)
                    {
                        googleCatalog?.MarkUnavailable(model);
                        lastError = "That model isn't available.";
                        break;
                    }
                    if (status is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or HttpStatusCode.TooManyRequests)
                    {
                        lastError = status == HttpStatusCode.TooManyRequests
                            ? "The Gemini quota is used up for now. Try again later."
                            : "The Gemini key was refused.";
                        continue;
                    }
                    lastError = "Gemini couldn't watch this video (it must be public, not age-restricted, and not too long).";
                    break;
                }
                catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException
                                               or KeyNotFoundException or IndexOutOfRangeException
                                               or TaskCanceledException && !ct.IsCancellationRequested)
                {
                    // The kind of failure only: the exception text can quote the reply.
                    logger.LogWarning("Writing a script from an own video with Gemini model {Model} failed ({Error}).", model, ex.GetType().Name);
                    lastError = "Gemini didn't answer in time.";
                    break;
                }
            }
        }
        return new(null, null, lastError ?? "Gemini couldn't watch this video.");
    }

    private static IReadOnlyList<string> Offline(string? configured)
    {
        var list = new List<string>();
        if (!IGoogleModelCatalog.IsAutoModel(configured) && !GoogleModelCatalog.IsKnownDeprecatedId(configured!, GoogleModelCapability.Text))
            list.Add(configured!.Trim());
        foreach (var fallback in FallbackModels)
            if (!list.Contains(fallback, StringComparer.OrdinalIgnoreCase)) list.Add(fallback);
        return list;
    }

    /// <summary>
    /// "Nothing skipped": while the scenes cover less of the video than <see cref="OwnVideoScriptRules.CoverageTarget"/> (a
    /// model that stopped early, a video longer than one pass), watches the uncovered part and appends its scenes. A pass
    /// that adds nothing ends the loop, and what is still missing is stated in a <c>#</c> note, never dropped silently.
    /// </summary>
    private async Task<string> ExtendAsync(
        string script, string model, string apiKey, string videoId, string style, string guide, double? durationSeconds, CancellationToken ct)
    {
        var target = OwnVideoScriptRules.TargetSeconds(durationSeconds);
        using var budget = CancellationTokenSource.CreateLinkedTokenSource(ct);
        budget.CancelAfter(OwnVideoScriptRules.MaxExtendTime);
        for (var round = 0;
             round < OwnVideoScriptRules.MaxContinuations && !budget.IsCancellationRequested && !OwnVideoScriptRules.IsCovered(script, target);
             round++)
        {
            var covered = OwnVideoScriptRules.SceneSeconds(script);
            var from = (int)Math.Floor(covered);
            var to = Math.Min(from + OwnVideoScriptRules.MaxWatchSeconds, target);
            if (to - from < 3) break;

            try
            {
                var prompt = OwnVideoScriptRules.ContinuationPrompt(style, guide, script, from, to);
                var (text, _) = await AskAsync(model, apiKey, videoId, style, guide, durationSeconds, budget.Token, from, to, prompt).ConfigureAwait(false);
                var more = text is null ? null : OwnVideoScriptRules.CleanReply(text);
                if (more is null) break;

                var merged = OwnVideoScriptRules.MergeContinuation(script, more);
                if (OwnVideoScriptRules.SceneSeconds(merged) < covered + 1.0) break;
                script = merged;
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                // The time budget ran out (or one pass timed out): keep what is written; the coverage note says what is missing.
                logger.LogInformation("Extending an own-video script with Gemini model {Model} stopped at its time limit.", model);
                break;
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException
                                           or KeyNotFoundException or IndexOutOfRangeException)
            {
                logger.LogWarning("Extending an own-video script with Gemini model {Model} failed ({Error}).", model, ex.GetType().Name);
                break;
            }
        }

        return OwnVideoScriptRules.IsCovered(script, target)
            ? script
            : script + "\n\n" + OwnVideoScriptRules.CoverageNote(script, target);
    }

    private async Task<(string? Text, HttpStatusCode Status)> AskAsync(
        string model, string apiKey, string videoId, string style, string guide, double? durationSeconds, CancellationToken ct,
        int startSeconds = 0, int? endSeconds = null, string? promptOverride = null)
    {
        var end = endSeconds ?? (int)Math.Clamp(durationSeconds ?? OwnVideoScriptRules.MaxWatchSeconds, 5, OwnVideoScriptRules.MaxWatchSeconds);
        var promptSeconds = durationSeconds is null && endSeconds is null ? (double?)null : end - startSeconds;
        var payload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new
                        {
                            fileData = new { fileUri = $"https://www.youtube.com/watch?v={videoId}" },
                            // Short videos are sampled twice a second so quick cuts, hits and gestures are not missed;
                            // long ones stay at one frame a second to fit the model's input budget.
                            videoMetadata = new { startOffset = $"{startSeconds}s", endOffset = $"{end}s", fps = end - startSeconds <= 180 ? 2.0 : 1.0 }
                        },
                        new { text = promptOverride ?? OwnVideoScriptRules.Prompt(style, guide, promptSeconds) }
                    }
                }
            },
            generationConfig = new
            {
                // Low temperature: the script must follow what is on screen, not invent.
                temperature = 0.2,
                maxOutputTokens = 32768,
                // Medium resolution lets the model read faces, props, clothes and on-screen text for the [CAST] looks.
                mediaResolution = "MEDIA_RESOLUTION_MEDIUM"
            }
        };

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:generateContent";
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        request.Headers.Add("x-goog-api-key", apiKey);

        using var response = await Http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Gemini model {Model} refused an own-video script with status {Status}.", model, (int)response.StatusCode);
            return (null, response.StatusCode);
        }

        var raw = await ReadCappedAsync(response, ct).ConfigureAwait(false);
        if (raw is null)
        {
            logger.LogWarning("Gemini model {Model} answered an own-video script with an oversized body.", model);
            return (null, HttpStatusCode.UnprocessableEntity);
        }
        using var envelope = JsonDocument.Parse(raw);
        var parts = envelope.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts");
        var sb = new StringBuilder();
        foreach (var part in parts.EnumerateArray())
        {
            if (part.TryGetProperty("thought", out var thought) && thought.ValueKind == JsonValueKind.True) continue;
            if (part.TryGetProperty("text", out var t) && t.ValueKind == JsonValueKind.String) sb.Append(t.GetString());
            if (sb.Length > OwnVideoScriptRules.MaxReplyChars) break;
        }
        return (sb.Length == 0 ? null : sb.ToString(), response.StatusCode);
    }

    /// <summary>The body as text, or null when it is longer than <see cref="MaxEnvelopeChars"/>.</summary>
    private static async Task<string?> ReadCappedAsync(HttpResponseMessage response, CancellationToken ct)
    {
        await using var stream = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
        using var reader = new StreamReader(stream, Encoding.UTF8);
        var buffer = new char[16 * 1024];
        var sb = new StringBuilder();
        int read;
        while ((read = await reader.ReadAsync(buffer.AsMemory(), ct).ConfigureAwait(false)) > 0)
        {
            sb.Append(buffer, 0, read);
            if (sb.Length > MaxEnvelopeChars) return null;
        }
        return sb.ToString();
    }

    private async Task<List<string>> FindKeysAsync(CancellationToken ct)
    {
        var keys = new List<string>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var name in new[] { KnownAiProviders.Gemini, KnownAiProviders.GeminiImage, KnownAiProviders.GeminiTts })
        {
            if (!AiProviderId.TryParse(name, out var id)) continue;
            foreach (var candidate in await secrets.GetSecretCandidatesAsync(id, ct).ConfigureAwait(false))
            {
                if (!string.IsNullOrWhiteSpace(candidate.Secret) && seen.Add(candidate.Secret))
                    keys.Add(candidate.Secret);
            }
        }
        return keys;
    }
}
