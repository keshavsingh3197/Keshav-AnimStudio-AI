using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Domain.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai.Providers;

/// <summary>
/// Google Gemini image generation (<c>gemini-2.5-flash-image</c> / Nano Banana) over the
/// native <c>generateContent</c> endpoint. Reuses the configured Google AI Studio key from
/// <c>gemini-image</c>, or falls back to <c>gemini-tts</c> / <c>gemini</c> when enabled.
/// </summary>
public sealed class GeminiImageProvider(
    AiProviderId id,
    IAiHttpClientFactory clients,
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> options,
    ILogger<GeminiImageProvider> logger,
    IGoogleModelCatalog? googleCatalog = null)
    : HttpAiProviderBase(id, AiCapability.Image, clients, secrets, options, logger), IImageAiProvider
{
    internal const string DefaultModel = "gemini-2.5-flash-image";
    private const string SecondaryFallbackModel = "nano-banana-2.1";
    private const int MaxPromptLength = 4000;
    private const int MaxImageBytes = 15 * 1024 * 1024;

    private readonly IAiSecretResolver _secrets = secrets;

    public override bool IsConfigured
    {
        get
        {
            var opts = ProviderOptions;
            if (opts is null || !opts.Enabled || string.IsNullOrWhiteSpace(opts.BaseUrl))
                return false;

            return _secrets.IsInstalled(Id)
                || IsInstalled(KnownAiProviders.GeminiTts)
                || IsInstalled(KnownAiProviders.Gemini);
        }
    }

    protected override void ApplyAuthentication(HttpRequestMessage request, string secret) =>
        request.Headers.Add("x-goog-api-key", secret);

    protected override async Task<string?> GetSecretAsync(CancellationToken ct)
    {
        var candidates = await GetSecretCandidatesAsync(ct).ConfigureAwait(false);
        return candidates.Count > 0 ? candidates[0].Secret : null;
    }

    protected override async Task<IReadOnlyList<AiSecretCandidate>> GetSecretCandidatesAsync(CancellationToken ct)
    {
        var combined = new List<AiSecretCandidate>();
        var seen = new HashSet<string>(StringComparer.Ordinal);

        foreach (var rawId in new[] { Id.Value, KnownAiProviders.GeminiTts, KnownAiProviders.Gemini })
        {
            if (!AiProviderId.TryParse(rawId, out var pid)) continue;

            var list = await _secrets.GetSecretCandidatesAsync(pid, ct).ConfigureAwait(false);
            foreach (var item in list)
            {
                if (seen.Add(item.Fingerprint))
                    combined.Add(item);
            }
        }

        return combined;
    }

    public async Task<AiImageResult> GenerateAsync(AiImageRequest request, CancellationToken ct)
    {
        var model = googleCatalog is not null
            ? await googleCatalog.ResolveModelAsync(GoogleModelCapability.Image, Model, ct: ct).ConfigureAwait(false)
            : (IGoogleModelCatalog.IsAutoModel(Model) ? DefaultModel : Model!.Trim());

        try
        {
            return await GenerateWithGeminiAsync(
                Id,
                request,
                model,
                (route, body, token) => PostJsonAsync(route, body, token),
                ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "endpoint-or-model-not-found")
        {
            var fallback = await ResolveFallbackAfterNotFoundAsync(model, ct).ConfigureAwait(false);
            if (string.IsNullOrWhiteSpace(fallback)
                || string.Equals(fallback, model, StringComparison.OrdinalIgnoreCase))
            {
                throw;
            }

            Logger.LogWarning(
                "AI provider {ProviderId} reported unavailable image model {OldModel} (404); retrying with {FallbackModel}.",
                Id.Value, model, fallback);

            return await GenerateWithGeminiAsync(
                Id,
                request,
                fallback,
                (route, body, token) => PostJsonAsync(route, body, token),
                ct).ConfigureAwait(false);
        }
    }

    private async Task<string?> ResolveFallbackAfterNotFoundAsync(string failedModel, CancellationToken ct)
    {
        googleCatalog?.MarkUnavailable(failedModel);

        if (googleCatalog is not null)
        {
            await googleCatalog.RefreshAsync(bypassThrottle: false, ct).ConfigureAwait(false);
            var candidates = await googleCatalog
                .GetCandidateModelsAsync(GoogleModelCapability.Image, preferredModel: null, ct: ct)
                .ConfigureAwait(false);

            var next = candidates.FirstOrDefault(c =>
                !string.Equals(c, failedModel, StringComparison.OrdinalIgnoreCase));
            if (!string.IsNullOrWhiteSpace(next))
                return next;
        }

        if (!string.Equals(failedModel, SecondaryFallbackModel, StringComparison.OrdinalIgnoreCase))
            return SecondaryFallbackModel;

        if (!string.Equals(failedModel, DefaultModel, StringComparison.OrdinalIgnoreCase))
            return DefaultModel;

        return null;
    }

    internal static async Task<AiImageResult> GenerateWithGeminiAsync(
        AiProviderId providerId,
        AiImageRequest request,
        string model,
        Func<string, object, CancellationToken, Task<JsonDocument>> postJson,
        CancellationToken ct)
    {
        var prompt = request.Prompt?.Trim() ?? string.Empty;
        if (prompt.Length == 0)
            throw new AiProviderException("prompt-required", "An image prompt is required.");
        if (prompt.Length > MaxPromptLength)
            prompt = prompt[..MaxPromptLength].TrimEnd();

        if (!IsSafePathValue(model, allowSlashes: false, maxLength: 64))
            throw new AiProviderException("bad-request", "That model name can't be used.");

        var aspectRatio = ResolveAspectRatio(request.Width, request.Height);
        var aspectHint = aspectRatio switch
        {
            "9:16" => "Vertical 9:16 portrait composition.",
            "16:9" => "Widescreen 16:9 horizontal cinematic composition.",
            _ => "Square 1:1 composition."
        };
        var fullPrompt = $"{aspectHint} {prompt}";
        var parts = BuildGeminiImageParts(fullPrompt, request.ReferenceImages);

        JsonDocument response;
        try
        {
            var bodyWithConfig = new
            {
                contents = new[] { new { parts } },
                generationConfig = new
                {
                    responseModalities = new[] { "IMAGE" },
                    imageConfig = new { aspectRatio }
                }
            };
            response = await postJson($"models/{model}:generateContent", bodyWithConfig, ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "bad-request")
        {
            // Older/variant Gemini image deployments accept responseModalities without nested imageConfig.
            var fallbackBody = new
            {
                contents = new[] { new { parts } },
                generationConfig = new { responseModalities = new[] { "IMAGE" } }
            };
            response = await postJson($"models/{model}:generateContent", fallbackBody, ct).ConfigureAwait(false);
        }

        using var _ = response;
        var inline = GeminiSpeechProvider.ReadInlineImageData(response.RootElement)
            ?? throw new AiProviderException("empty-response", $"'{providerId.Value}' did not send a picture back.");

        if (inline.Data.Length / 4L * 3 > MaxImageBytes)
            throw new AiProviderException("response-too-large", $"'{providerId.Value}' sent back a picture larger than allowed.");

        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(inline.Data);
        }
        catch (FormatException)
        {
            throw new AiProviderException("invalid-response", $"'{providerId.Value}' sent back a picture that could not be read.");
        }

        var mimeType = AiImageValidator.Sniff(bytes)
            ?? throw new AiProviderException("invalid-response", $"'{providerId.Value}' sent back something that is not a PNG, JPEG or WebP.");

        return new AiImageResult(bytes, mimeType, new AiProvenance
        {
            ProviderId = providerId.Value,
            Capability = AiCapability.Image,
            Model = model,
            PromptTemplateKey = request.PromptTemplateKey,
            PromptTemplateVersion = request.PromptTemplateVersion,
            Seed = request.Seed,
            GeneratedAtUtc = DateTime.UtcNow
        });
    }

    private bool IsInstalled(string rawId) =>
        AiProviderId.TryParse(rawId, out var parsed) && _secrets.IsInstalled(parsed);

    private static object[] BuildGeminiImageParts(string fullPrompt, IReadOnlyList<AiReferenceImage>? references)
    {
        if (references is not { Count: > 0 })
            return [new { text = fullPrompt }];

        var parts = new List<object>(references.Count * 2 + 1);
        var labels = new List<string>(references.Count);
        foreach (var r in references.Take(4))
        {
            if (r.Content is not { Length: > 0 } || string.IsNullOrWhiteSpace(r.MimeType))
                continue;
            parts.Add(new { text = $"Reference image [{r.Label}]:" });
            parts.Add(new
            {
                inline_data = new
                {
                    mime_type = r.MimeType,
                    data = Convert.ToBase64String(r.Content)
                }
            });
            labels.Add(r.Label);
        }

        if (parts.Count == 0)
            return [new { text = fullPrompt }];

        var guidance =
            "Use the attached studio reference image(s) faithfully: preserve each named character's exact face, skin tone, hair/crown/tilak, attire, and distinctive ornaments/props when placing them into the scene below (" +
            string.Join("; ", labels) + "). ";
        parts.Add(new { text = guidance + fullPrompt });
        return [.. parts];
    }

    private static string ResolveAspectRatio(int width, int height)
    {
        if (width <= 0 || height <= 0) return "16:9";
        if (height > width * 1.15) return "9:16";
        if (width > height * 1.15) return "16:9";
        return "1:1";
    }
}
