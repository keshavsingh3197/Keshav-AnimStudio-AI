using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Domain.Ai;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Ai.Providers;

/// <summary>
/// Gemini video understanding: the whole video, sound included, read by a multimodal model that answers in JSON.
/// </summary>
/// <remarks>
/// <para>
/// A small file goes inline in the request. A larger one is put in Google's Files API first (resumable upload,
/// then waiting for Google to finish processing it), read, and deleted again straight away, so the video is
/// kept at Google no longer than the read takes. A YouTube link is passed as the file URI, which Gemini reads
/// itself; nothing is downloaded here.
/// </para>
/// <para>
/// Uploaded files belong to the Google project of the key that uploaded them, so the upload, the read and the
/// delete all use one key; a key-level failure (quota, rate, rejected key) moves the whole sequence to the next.
/// </para>
/// </remarks>
public sealed partial class GeminiSpeechProvider
{
    private const string DefaultVideoModel = "gemini-3.8-flash";

    /// <summary>Above this the video goes through the Files API; Google takes at most 20 MB of request inline.</summary>
    internal const int MaxInlineVideoBytes = 18 * 1024 * 1024;

    /// <summary>The largest video this provider will send anywhere.</summary>
    internal const long MaxVideoBytes = 200L * 1024 * 1024;

    private const int MaxVideoPromptLength = 16_000;
    private const int MaxVideoAnswerLength = 400_000;

    /// <summary>How long Google may take to process an uploaded video before the read gives up.</summary>
    private static readonly TimeSpan FileProcessingLimit = TimeSpan.FromMinutes(3);

    private static readonly TimeSpan FilePollInterval = TimeSpan.FromSeconds(2);

    private static readonly string[] VideoMimeTypes =
        ["video/mp4", "video/webm", "video/quicktime", "video/3gpp", "video/mpeg"];

    /// <summary>A Files API name, as Google returns it: <c>files/abc123</c>.</summary>
    private static readonly System.Text.RegularExpressions.Regex FileNamePattern =
        new(@"^files/[a-z0-9\-]{1,64}$", System.Text.RegularExpressions.RegexOptions.CultureInvariant);

    /// <summary>The key-level failures after which the next key in the pool is worth trying.</summary>
    private static readonly HashSet<string> KeyLevelFailures =
        new(StringComparer.Ordinal) { "quota-exhausted", "rate-limited", "credential-rejected", "billing-required" };

    public async Task<string> ReadVideoAsync(
        AiVideoInput video, string prompt, object? responseSchema, string? model, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(video);
        if (string.IsNullOrWhiteSpace(prompt) || prompt.Length > MaxVideoPromptLength)
            throw new AiProviderException("bad-request", "The question about the video is empty or too long.");

        var isFile = video.Content is not null;
        if (isFile == (video.YouTubeUrl is not null))
            throw new AiProviderException("bad-request", "Send either a video file or a YouTube link.");

        if (isFile)
        {
            if (video.Content!.Length == 0 || video.Content.Length > MaxVideoBytes)
                throw new AiProviderException("bad-request", "The video is empty or too large to read.");
            if (video.MimeType is null || !VideoMimeTypes.Contains(video.MimeType, StringComparer.Ordinal))
                throw new AiProviderException("bad-request", "Only MP4, WebM, MOV, 3GP and MPEG videos can be read.");
        }
        else if (!IsYouTubeWatchUrl(video.YouTubeUrl!))
        {
            throw new AiProviderException("bad-request", "Only a YouTube watch link can be read.");
        }

        var requested = IGoogleModelCatalog.IsAutoModel(model) ? null : model!.Trim();
        if (requested is not null && !IsSafePathValue(requested, allowSlashes: false, maxLength: 64))
            throw new AiProviderException("bad-request", "That model name can't be used.");

        var effectiveModel = GoogleCatalog is not null
            ? await GoogleCatalog.ResolveModelAsync(GoogleModelCapability.Text, requested, ct: ct).ConfigureAwait(false)
            : (requested ?? DefaultVideoModel);
        if (!IsSafePathValue(effectiveModel, allowSlashes: false, maxLength: 64))
            throw new AiProviderException("bad-request", "That model name can't be used.");

        if (isFile && video.Content!.Length > MaxInlineVideoBytes)
            return await ReadUploadedVideoAsync(video.Content, video.MimeType!, prompt, responseSchema, effectiveModel, ct).ConfigureAwait(false);

        object videoPart = isFile
            ? new { inline_data = new { mime_type = video.MimeType, data = Convert.ToBase64String(video.Content!) } }
            : new { file_data = new { file_uri = video.YouTubeUrl } };
        return await WithoutSchemaIfRefusedAsync(
            responseSchema, schema => ReadInlineAsync(videoPart, prompt, schema, effectiveModel, ct)).ConfigureAwait(false);
    }

    private async Task<string> ReadInlineAsync(object videoPart, string prompt, object? responseSchema, string model, CancellationToken ct)
    {
        var body = VideoRequestBody(videoPart, prompt, responseSchema);
        JsonDocument response;
        try
        {
            response = await PostJsonAsync($"models/{model}:generateContent", body, ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "endpoint-or-model-not-found")
        {
            var fallback = await VideoFallbackModelAsync(model, ct).ConfigureAwait(false);
            if (fallback is null) throw;
            Logger.LogWarning(
                "AI provider {ProviderId} reported unavailable video model {OldModel} (404); retrying with {FallbackModel}.",
                Id.Value, model, fallback);
            response = await PostJsonAsync($"models/{fallback}:generateContent", body, ct).ConfigureAwait(false);
        }

        using (response) return VideoAnswer(response);
    }

    /// <summary>
    /// A model that refuses the reply schema (400) is asked once more without it: the caller reads the answer just
    /// as strictly either way, so the schema only makes a good answer likelier.
    /// </summary>
    private async Task<string> WithoutSchemaIfRefusedAsync(object? responseSchema, Func<object?, Task<string>> read)
    {
        try
        {
            return await read(responseSchema).ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "bad-request" && responseSchema is not null)
        {
            Logger.LogWarning("AI provider {ProviderId} refused the video request with its reply schema; asking again without it.", Id.Value);
            return await read(null).ConfigureAwait(false);
        }
    }

    /// <summary>True for <c>https://www.youtube.com/watch?v=</c> and an 11-character video id, nothing else.</summary>
    internal static bool IsYouTubeWatchUrl(string url) =>
        url.Length == 43
        && url.StartsWith("https://www.youtube.com/watch?v=", StringComparison.Ordinal)
        && url[32..].All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_');

    private static object VideoRequestBody(object videoPart, string prompt, object? responseSchema) => new
    {
        contents = new[] { new { parts = new[] { videoPart, new { text = prompt } } } },
        generationConfig = responseSchema is null
            ? (object)new { responseMimeType = "application/json", temperature = 0 }
            : new { responseMimeType = "application/json", responseSchema, temperature = 0 }
    };

    private async Task<string?> VideoFallbackModelAsync(string failedModel, CancellationToken ct)
    {
        var fallback = await ResolveFallbackModelAsync(
            GoogleModelCapability.Text, failedModel, null, preserveProTier: false, DefaultVideoModel, ct).ConfigureAwait(false);
        return fallback is not null && IsSafePathValue(fallback, allowSlashes: false, maxLength: 64) ? fallback : null;
    }

    /// <summary>The answer's text parts joined; nothing here trusts them.</summary>
    private string VideoAnswer(JsonDocument response)
    {
        var answer = new StringBuilder();
        if (response.RootElement.TryGetProperty("candidates", out var candidates) && candidates.ValueKind == JsonValueKind.Array
            && candidates.GetArrayLength() > 0
            && candidates[0].TryGetProperty("content", out var content)
            && content.TryGetProperty("parts", out var parts) && parts.ValueKind == JsonValueKind.Array)
        {
            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var text) && text.ValueKind == JsonValueKind.String)
                    answer.Append(text.GetString());
                if (answer.Length > MaxVideoAnswerLength)
                    throw new AiProviderException("response-too-large", $"'{Id.Value}' said more about the video than is allowed.");
            }
        }

        if (answer.Length == 0)
            throw new AiProviderException("empty-response", $"'{Id.Value}' said nothing about the video.");
        return answer.ToString();
    }

    /// <summary>Upload, wait, read and delete with one key; on a key-level failure the next key starts over.</summary>
    private async Task<string> ReadUploadedVideoAsync(
        byte[] content, string mimeType, string prompt, object? responseSchema, string model, CancellationToken ct)
    {
        var candidates = await GetSecretCandidatesAsync(ct).ConfigureAwait(false);
        if (candidates.Count == 0)
            throw new AiProviderException("credential-missing", $"No API key is installed for '{Id.Value}'.");

        AiProviderException? last = null;
        foreach (var candidate in candidates)
        {
            try
            {
                return await ReadUploadedVideoWithKeyAsync(content, mimeType, prompt, responseSchema, model, candidate.Secret, ct)
                    .ConfigureAwait(false);
            }
            catch (AiProviderException ex) when (KeyLevelFailures.Contains(ex.Code))
            {
                last = ex;
            }
        }
        throw last!;
    }

    private async Task<string> ReadUploadedVideoWithKeyAsync(
        byte[] content, string mimeType, string prompt, object? responseSchema, string model, string key, CancellationToken ct)
    {
        var file = await UploadVideoAsync(content, mimeType, key, ct).ConfigureAwait(false);
        try
        {
            var uri = await WaitForActiveFileAsync(file, key, ct).ConfigureAwait(false);
            return await WithoutSchemaIfRefusedAsync(responseSchema, async schema =>
            {
                var body = VideoRequestBody(new { file_data = new { mime_type = mimeType, file_uri = uri } }, prompt, schema);
                try
                {
                    return await GenerateWithKeyAsync(model, body, key, ct).ConfigureAwait(false);
                }
                catch (AiProviderException ex) when (ex.Code == "endpoint-or-model-not-found")
                {
                    var fallback = await VideoFallbackModelAsync(model, ct).ConfigureAwait(false);
                    if (fallback is null) throw;
                    Logger.LogWarning(
                        "AI provider {ProviderId} reported unavailable video model {OldModel} (404); retrying with {FallbackModel}.",
                        Id.Value, model, fallback);
                    return await GenerateWithKeyAsync(fallback, body, key, ct).ConfigureAwait(false);
                }
            }).ConfigureAwait(false);
        }
        finally
        {
            await DeleteFileAsync(file.Name, key).ConfigureAwait(false);
        }
    }

    private sealed record UploadedFile(string Name, string Uri, string State);

    /// <summary>The resumable upload: a start request that returns where to send the bytes, then the bytes.</summary>
    private async Task<UploadedFile> UploadVideoAsync(byte[] content, string mimeType, string key, CancellationToken ct)
    {
        var client = Client();
        var basePath = client.BaseAddress!.AbsolutePath.TrimEnd('/');

        var start = JsonRequest(HttpMethod.Post, $"/upload{basePath}/files", new { file = new { display_name = "video-cartoon" } });
        start.Headers.Add("X-Goog-Upload-Protocol", "resumable");
        start.Headers.Add("X-Goog-Upload-Command", "start");
        start.Headers.Add("X-Goog-Upload-Header-Content-Length", content.Length.ToString(System.Globalization.CultureInfo.InvariantCulture));
        start.Headers.Add("X-Goog-Upload-Header-Content-Type", mimeType);

        Uri uploadUrl;
        using (var started = await SendWithKeyAsync(start, key, ct).ConfigureAwait(false))
        {
            var location = started.Headers.TryGetValues("X-Goog-Upload-URL", out var values) ? values.FirstOrDefault() : null;
            // The bytes go only to the host this provider is configured for, never wherever a response points.
            if (location is null || !Uri.TryCreate(location, UriKind.Absolute, out uploadUrl!)
                || uploadUrl.Scheme != Uri.UriSchemeHttps
                || !string.Equals(uploadUrl.Host, client.BaseAddress.Host, StringComparison.OrdinalIgnoreCase))
            {
                throw new AiProviderException("malformed-response", $"'{Id.Value}' did not say where to upload the video.");
            }
        }

        var upload = new HttpRequestMessage(HttpMethod.Post, uploadUrl) { Content = new ByteArrayContent(content) };
        upload.Content.Headers.ContentType = new MediaTypeHeaderValue(mimeType);
        upload.Headers.Add("X-Goog-Upload-Offset", "0");
        upload.Headers.Add("X-Goog-Upload-Command", "upload, finalize");

        using var uploaded = await SendWithKeyAsync(upload, key, ct).ConfigureAwait(false);
        using var doc = await ReadJsonAsync(uploaded, ct).ConfigureAwait(false);
        var root = doc.RootElement.TryGetProperty("file", out var f) ? f : doc.RootElement;
        return ParseFile(root) ?? throw new AiProviderException("malformed-response", $"'{Id.Value}' did not describe the uploaded video.");
    }

    /// <summary>Google processes a video before it can be read; this waits for it, within a limit.</summary>
    private async Task<string> WaitForActiveFileAsync(UploadedFile file, string key, CancellationToken ct)
    {
        var deadline = _clock.GetUtcNow() + FileProcessingLimit;
        var current = file;
        while (true)
        {
            switch (current.State)
            {
                case "ACTIVE":
                    return current.Uri;
                case "FAILED":
                    throw new AiProviderException("video-unreadable", $"'{Id.Value}' could not process the video.");
            }

            if (_clock.GetUtcNow() >= deadline)
                throw new AiProviderException("timeout", $"'{Id.Value}' took too long to process the video.");

            await Task.Delay(FilePollInterval, _clock, ct).ConfigureAwait(false);
            using var response = await SendWithKeyAsync(new HttpRequestMessage(HttpMethod.Get, current.Name), key, ct).ConfigureAwait(false);
            using var doc = await ReadJsonAsync(response, ct).ConfigureAwait(false);
            current = ParseFile(doc.RootElement)
                ?? throw new AiProviderException("malformed-response", $"'{Id.Value}' did not describe the uploaded video.");
        }
    }

    private async Task<string> GenerateWithKeyAsync(string model, object body, string key, CancellationToken ct)
    {
        using var response = await SendWithKeyAsync(JsonRequest(HttpMethod.Post, $"models/{model}:generateContent", body), key, ct)
            .ConfigureAwait(false);
        using var doc = await ReadJsonAsync(response, ct).ConfigureAwait(false);
        return VideoAnswer(doc);
    }

    /// <summary>Best effort, never cancelled with the read: a video left behind expires at Google after 48 hours.</summary>
    private async Task DeleteFileAsync(string name, string key)
    {
        try
        {
            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(20));
            using var _ = await SendWithKeyAsync(new HttpRequestMessage(HttpMethod.Delete, name), key, cts.Token).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is AiProviderException or OperationCanceledException)
        {
            Logger.LogWarning("AI provider {ProviderId} could not delete an uploaded video ({Error}); Google expires it in 48 hours.",
                Id.Value, ex is AiProviderException p ? p.Code : "timeout");
        }
    }

    /// <summary>A file's name, URI and state, each checked to look like what Google sends.</summary>
    private UploadedFile? ParseFile(JsonElement file)
    {
        if (file.ValueKind != JsonValueKind.Object) return null;
        var name = file.TryGetProperty("name", out var n) && n.ValueKind == JsonValueKind.String ? n.GetString() : null;
        var uri = file.TryGetProperty("uri", out var u) && u.ValueKind == JsonValueKind.String ? u.GetString() : null;
        var state = file.TryGetProperty("state", out var s) && s.ValueKind == JsonValueKind.String ? s.GetString() : "PROCESSING";
        if (name is null || !FileNamePattern.IsMatch(name)) return null;
        if (uri is null || !Uri.TryCreate(uri, UriKind.Absolute, out var parsed) || parsed.Scheme != Uri.UriSchemeHttps) return null;
        return new UploadedFile(name, uri, state ?? "PROCESSING");
    }

    private async Task<JsonDocument> ReadJsonAsync(HttpResponseMessage response, CancellationToken ct)
    {
        var payload = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
        try
        {
            return JsonDocument.Parse(payload);
        }
        catch (JsonException ex)
        {
            throw new AiProviderException("malformed-response", $"'{Id.Value}' returned a body that is not JSON.", ex);
        }
    }

    /// <summary>
    /// One request with one given key, failures mapped as <see cref="HttpAiProviderBase.SendAsync"/> maps them.
    /// The caller owns the response.
    /// </summary>
    private async Task<HttpResponseMessage> SendWithKeyAsync(HttpRequestMessage request, string key, CancellationToken ct)
    {
        var client = Client();
        ApplyAuthentication(request, key);

        HttpResponseMessage response;
        try
        {
            response = await client.SendAsync(request, ct).ConfigureAwait(false);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            request.Dispose();
            throw;
        }
        catch (TaskCanceledException ex)
        {
            request.Dispose();
            throw new AiProviderException("timeout", $"'{Id.Value}' did not respond in time.", ex);
        }
        catch (HttpRequestException ex)
        {
            request.Dispose();
            throw new AiProviderException("transport-failed", $"Could not reach '{Id.Value}'.", ex);
        }

        if (response.IsSuccessStatusCode) return response;

        using (response)
        {
            string? payload = null;
            try
            {
                payload = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // The status is what matters; an unreadable failure body is not a second failure.
            }
            request.Dispose();
            throw Failure(response.StatusCode, payload);
        }
    }
}
