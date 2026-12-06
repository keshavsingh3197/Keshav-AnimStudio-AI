using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai;

/// <summary>
/// Asks Gemini which of the vault's background settings a video frame shows. Uses the operator's
/// Gemini key; without one it returns null and the page says the scene could not be read.
/// </summary>
/// <remarks>
/// The browser blanks out the people before sending the frame. The reply is untrusted: only string
/// fields are read, each bounded, and <see cref="VideoSceneRules.Clean"/> allow-lists them. Neither
/// the frame nor the reply is logged.
/// </remarks>
internal sealed class GeminiVideoSceneReader(
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> aiOptions,
    ILogger<GeminiVideoSceneReader> logger) : IVideoSceneReader
{
    private const string DefaultModel = "gemini-2.5-flash";
    private const int MaxFieldLength = 400;
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(40) };

    private static string Prompt =>
        "This is one frame of a short video; the people in it are blanked out in grey. Say where it takes place, " +
        "so a matching flat 2D cartoon background can be drawn. Do not describe or identify any person. " +
        "Return ONLY JSON with these string keys: {\"setting\":\"the closest of " +
        string.Join(", ", VideoSceneRules.SettingKeys) + "\",\"timeOfDay\":\"Dawn|Day|Sunset|Night\"," +
        "\"place\":\"the place and its main objects and colours, at most 20 words, no people\"}.";

    public async Task<VideoSceneDraft?> ReadAsync(byte[] jpeg, CancellationToken ct)
    {
        if (!VideoSceneRules.IsAcceptableFrame(jpeg)) return null;
        var apiKey = await FindKeyAsync(ct).ConfigureAwait(false);
        if (apiKey is null) return null;

        var configured = aiOptions.CurrentValue.Providers.TryGetValue(KnownAiProviders.Gemini, out var opts)
                         && !string.IsNullOrWhiteSpace(opts.Model) ? opts.Model.Trim() : DefaultModel;

        foreach (var model in new[] { configured, DefaultModel }.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            try
            {
                var draft = await AskAsync(model, apiKey, jpeg, ct).ConfigureAwait(false);
                if (draft is not null) return draft;
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException
                                           or KeyNotFoundException or IndexOutOfRangeException
                                           or TaskCanceledException && !ct.IsCancellationRequested)
            {
                // The kind of failure only: the exception text can quote the reply.
                logger.LogWarning("Reading a video scene with Gemini model {Model} failed ({Error}).", model, ex.GetType().Name);
            }
        }
        return null;
    }

    private async Task<VideoSceneDraft?> AskAsync(string model, string apiKey, byte[] jpeg, CancellationToken ct)
    {
        var payload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new { inline_data = new { mime_type = "image/jpeg", data = Convert.ToBase64String(jpeg) } },
                        new { text = Prompt }
                    }
                }
            },
            generationConfig = new { temperature = 0.1, responseMimeType = "application/json", maxOutputTokens = 256 }
        };

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:generateContent";
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        request.Headers.Add("x-goog-api-key", apiKey);

        using var response = await Http.SendAsync(request, ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Gemini model {Model} refused a video scene with status {Status}.", model, (int)response.StatusCode);
            return null;
        }

        var raw = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
        using var envelope = JsonDocument.Parse(raw);
        var text = envelope.RootElement.GetProperty("candidates")[0]
            .GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
        if (string.IsNullOrWhiteSpace(text)) return null;

        var json = text.Trim().Trim('`').Trim();
        if (json.StartsWith("json", StringComparison.OrdinalIgnoreCase)) json = json[4..].Trim();

        using var reply = JsonDocument.Parse(json);
        if (reply.RootElement.ValueKind != JsonValueKind.Object) return null;
        return new VideoSceneDraft(
            Field(reply.RootElement, "setting"), Field(reply.RootElement, "timeOfDay"), Field(reply.RootElement, "place"));
    }

    private static string? Field(JsonElement root, string name) =>
        root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString() is { } s && s.Length > MaxFieldLength ? s[..MaxFieldLength] : value.GetString()
            : null;

    private async Task<string?> FindKeyAsync(CancellationToken ct)
    {
        foreach (var name in new[] { KnownAiProviders.Gemini, KnownAiProviders.GeminiImage })
        {
            if (!AiProviderId.TryParse(name, out var id)) continue;
            if (await secrets.GetSecretAsync(id, ct).ConfigureAwait(false) is { Length: > 0 } key) return key;
        }
        return null;
    }
}
