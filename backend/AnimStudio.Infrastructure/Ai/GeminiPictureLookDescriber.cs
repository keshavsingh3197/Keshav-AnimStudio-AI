using System.Diagnostics;
using System.Net;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Kit;
using AnimStudio.Application.Options;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Ffmpeg;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai;

/// <summary>
/// Asks Gemini to describe the person in a picture as a cartoon cast look. Uses the operator's
/// Gemini key; without one it returns null and the kit says so.
/// </summary>
/// <remarks>
/// The reply is untrusted: only string fields are read, each is bounded, and
/// <see cref="PictureLookSanitizer"/> cleans it before it is shown. Nothing about the picture or
/// the reply is logged - a photo of a person is personal data.
/// </remarks>
internal sealed class GeminiPictureLookDescriber(
    IRenderWorkspaceFactory workspaces,
    IOptions<FfmpegOptions> ffmpegOptions,
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> aiOptions,
    ILogger<GeminiPictureLookDescriber> logger,
    IGoogleModelCatalog? googleCatalog = null) : IPictureLookDescriber
{
    private static readonly string[] ActiveFallbackModels = ["gemini-3.8-flash", "gemini-4-carbon", "gemini-3.5-flash-lite"];
    private const int MaxFieldLength = 1200;

    /// <summary>Longest side sent: enough to read hair and clothes, and far less of the person than the original.</summary>
    private const int MaxSide = 768;
    private const int MaxJpegBytes = 2 * 1024 * 1024;
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(45) };

    private const string Prompt =
        "Describe the main person in this picture as a simple cartoon character, so a 3D cartoon renderer can dress " +
        "and style a look-alike. Do not name or identify the person. Use plain words such as: man, woman, boy, girl, " +
        "child, old, tall, chubby, slim, muscular; hair like bald, short hair, long hair, bun, ponytail, braid, curly, " +
        "spiky, white hair, grey hair, red hair, brown hair, black hair; beard, moustache, glasses, turban, cap, tilak, " +
        "bindi; clothes like kurta, saree, salwar, lehenga, dhoti, shirt, t-shirt, hoodie, blazer, suit, coat, jacket, " +
        "uniform, dress, skirt, jeans, shorts, with their colours. Return ONLY JSON with these string keys: " +
        "{\"look\":\"comma-separated look words, at most 40 words\",\"gender\":\"man|woman|boy|girl|unknown\"," +
        "\"age\":\"child|young|adult|old\",\"role\":\"one of " + "ComicBobble, KingCrown, SageRishi, Divine, Scholar, " +
        "ChildDevotee, NobleWoman, Warrior, or empty\"}.";

    public async Task<PictureLookDraft?> DescribeAsync(string storageKey, CancellationToken ct)
    {
        var keys = await FindKeysAsync(ct).ConfigureAwait(false);
        if (keys.Count == 0) return null;

        byte[]? image;
        try
        {
            image = await ShrinkToJpegAsync(storageKey, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning("A kit picture could not be prepared for describing ({Error}).", ex.GetType().Name);
            return null;
        }
        if (image is null) return null;
        const string mime = "image/jpeg";

        var configured = aiOptions.CurrentValue.Providers.TryGetValue(KnownAiProviders.Gemini, out var opts)
                         && !string.IsNullOrWhiteSpace(opts.Model) ? opts.Model.Trim() : null;

        var candidates = googleCatalog is not null
            ? await googleCatalog.GetCandidateModelsAsync(GoogleModelCapability.Text, configured, ct: ct).ConfigureAwait(false)
            : BuildOfflineCandidates(configured);

        foreach (var model in candidates.Take(4))
        {
            foreach (var apiKey in keys)
            {
                try
                {
                    var (draft, statusCode) = await AskAsync(model, apiKey, image, mime, ct).ConfigureAwait(false);
                    if (draft is not null) return draft;

                    if (statusCode == HttpStatusCode.NotFound)
                    {
                        googleCatalog?.MarkUnavailable(model);
                        break; // Move straight to next model; another key won't resurrect a 404 model.
                    }

                    if (statusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or HttpStatusCode.TooManyRequests)
                        continue; // Rotate to next Google key candidate.

                    break;
                }
                catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException
                                               or KeyNotFoundException or IndexOutOfRangeException
                                               or TaskCanceledException && !ct.IsCancellationRequested)
                {
                    // The kind of failure only: the exception text can quote the reply.
                    logger.LogWarning("Describing a kit picture with Gemini model {Model} failed ({Error}).", model, ex.GetType().Name);
                    break;
                }
            }
        }

        return null;
    }

    private static IReadOnlyList<string> BuildOfflineCandidates(string? configured)
    {
        var list = new List<string>();
        if (!IGoogleModelCatalog.IsAutoModel(configured) && !GoogleModelCatalog.IsKnownDeprecatedId(configured!, GoogleModelCapability.Text))
            list.Add(configured!.Trim());
        foreach (var fallback in ActiveFallbackModels)
        {
            if (!list.Contains(fallback, StringComparer.OrdinalIgnoreCase))
                list.Add(fallback);
        }
        return list;
    }

    private async Task<(PictureLookDraft? Draft, HttpStatusCode StatusCode)> AskAsync(
        string model, string apiKey, byte[] image, string mime, CancellationToken ct)
    {
        var payload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new { inline_data = new { mime_type = mime, data = Convert.ToBase64String(image) } },
                        new { text = Prompt }
                    }
                }
            },
            generationConfig = new { temperature = 0.2, responseMimeType = "application/json", maxOutputTokens = 512 }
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
            logger.LogWarning("Gemini model {Model} refused a kit picture description with status {Status}.",
                model, (int)response.StatusCode);
            return (null, response.StatusCode);
        }

        var raw = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
        using var envelope = JsonDocument.Parse(raw);
        var text = envelope.RootElement.GetProperty("candidates")[0]
            .GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
        if (string.IsNullOrWhiteSpace(text)) return (null, response.StatusCode);

        var json = text.Trim().Trim('`').Trim();
        if (json.StartsWith("json", StringComparison.OrdinalIgnoreCase)) json = json[4..].Trim();

        using var reply = JsonDocument.Parse(json);
        if (reply.RootElement.ValueKind != JsonValueKind.Object) return (null, response.StatusCode);
        return (new PictureLookDraft(
            Field(reply.RootElement, "look"), Field(reply.RootElement, "role"),
            Field(reply.RootElement, "gender"), Field(reply.RootElement, "age")), response.StatusCode);
    }

    /// <summary>A string field, bounded; anything else (numbers, objects, arrays) is ignored.</summary>
    private static string? Field(JsonElement root, string name) =>
        root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString() is { } s && s.Length > MaxFieldLength ? s[..MaxFieldLength] : value.GetString()
            : null;

    private async Task<List<string>> FindKeysAsync(CancellationToken ct)
    {
        var keys = new List<string>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var name in new[] { KnownAiProviders.Gemini, KnownAiProviders.GeminiImage, KnownAiProviders.GeminiTts })
        {
            if (!AiProviderId.TryParse(name, out var id)) continue;
            var candidates = await secrets.GetSecretCandidatesAsync(id, ct).ConfigureAwait(false);
            foreach (var candidate in candidates)
            {
                if (!string.IsNullOrWhiteSpace(candidate.Secret) && seen.Add(candidate.Secret))
                    keys.Add(candidate.Secret);
            }
        }
        return keys;
    }

    /// <summary>
    /// The picture, scaled down to <see cref="MaxSide"/> and re-encoded as JPEG. Re-encoding also drops whatever
    /// metadata the original carried (camera, place), which has no business leaving the machine.
    /// </summary>
    private async Task<byte[]?> ShrinkToJpegAsync(string storageKey, CancellationToken ct)
    {
        await using var workspace = await workspaces.CreateAsync($"kitdesc-{Guid.NewGuid():n}", ct).ConfigureAwait(false);
        var input = await workspace.MaterializeAsync(storageKey, "in/ref.img", ct).ConfigureAwait(false);
        var psi = new ProcessStartInfo
        {
            FileName = string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfmpegPath) ? "ffmpeg" : ffmpegOptions.Value.FfmpegPath,
            WorkingDirectory = workspace.RootPath,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var arg in new[]
        {
            "-hide_banner", "-nostdin", "-y", "-i", input,
            "-vf", $"scale='min({MaxSide},iw)':'min({MaxSide},ih)':force_original_aspect_ratio=decrease:flags=area",
            "-map_metadata", "-1", "-frames:v", "1", "-q:v", "4", "-f", "image2", "-c:v", "mjpeg", "pipe:1"
        })
            psi.ArgumentList.Add(arg);

        using var proc = new Process { StartInfo = psi };
        if (!proc.Start()) return null;
        using var jpeg = new MemoryStream();
        var stdout = proc.StandardOutput.BaseStream.CopyToAsync(jpeg, ct);
        var stderr = proc.StandardError.ReadToEndAsync(ct);
        await Task.WhenAll(stdout, stderr).ConfigureAwait(false);
        await proc.WaitForExitAsync(ct).ConfigureAwait(false);

        if (proc.ExitCode != 0 || jpeg.Length == 0 || jpeg.Length > MaxJpegBytes)
        {
            logger.LogWarning("A kit picture could not be prepared for describing (ffmpeg exit {Exit}).", proc.ExitCode);
            return null;
        }
        var bytes = jpeg.ToArray();
        return SniffImageMime(bytes) == "image/jpeg" ? bytes : null;
    }

    /// <summary>The image type from its first bytes; only the formats Gemini accepts.</summary>
    internal static string? SniffImageMime(ReadOnlySpan<byte> b)
    {
        if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "image/jpeg";
        if (b.Length >= 8 && b[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return "image/png";
        if (b.Length >= 12 && b[..4].SequenceEqual("RIFF"u8) && b[8..12].SequenceEqual("WEBP"u8)) return "image/webp";
        return null;
    }
}
