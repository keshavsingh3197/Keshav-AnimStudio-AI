using System.Net;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Ai.Providers;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace AnimStudio.Application.Tests.Ai;

public sealed class GeminiVideoReadingTests
{
    private const string BaseUrl = "https://generativelanguage.googleapis.com/v1beta/";
    private const string Answer = """{ "candidates": [ { "content": { "parts": [ { "text": "{\"people\":[]}" } ] } } ] }""";
    private const string UploadUrl = "https://generativelanguage.googleapis.com/upload/v1beta/files?upload_id=abc";
    private const string ActiveFile = """
        { "file": { "name": "files/vid-1", "uri": "https://generativelanguage.googleapis.com/v1beta/files/vid-1",
                    "mimeType": "video/mp4", "state": "ACTIVE" } }
        """;

    private static (GeminiSpeechProvider Provider, StubHandler Handler) Build()
    {
        var options = new AiOptions
        {
            Providers = { ["gemini-tts"] = new AiProviderOptions { Enabled = true, BaseUrl = BaseUrl, Model = "gemini-3.8-flash-tts" } }
        };
        var handler = new StubHandler();
        var provider = new GeminiSpeechProvider(
            AiProviderId.Parse("gemini-tts"),
            new StubHttpClientFactory(handler, BaseUrl),
            new StubSecretResolver(),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiSpeechProvider>.Instance);
        return (provider, handler);
    }

    private static byte[] Mp4(int length)
    {
        var bytes = new byte[length];
        "\0\0\0\u0018ftypisom"u8.CopyTo(bytes);
        return bytes;
    }

    [Fact]
    public async Task A_small_video_goes_inline_with_the_schema_and_the_answer_text_comes_back()
    {
        var (provider, handler) = Build();
        handler.RespondJson(Answer);

        var answer = await provider.ReadVideoAsync(
            AiVideoInput.FromFile(Mp4(1024), "video/mp4"), "Who is in it?", new { type = "OBJECT" }, null, CancellationToken.None);

        Assert.Equal("""{"people":[]}""", answer);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(BaseUrl + "models/gemini-3.8-flash:generateContent", request.RequestUri!.ToString());
        Assert.Equal("test-key-value", request.Headers.GetValues("x-goog-api-key").Single());

        var sent = handler.Sent();
        var parts = sent.GetProperty("contents")[0].GetProperty("parts");
        Assert.Equal("video/mp4", parts[0].GetProperty("inline_data").GetProperty("mime_type").GetString());
        Assert.Equal("Who is in it?", parts[1].GetProperty("text").GetString());
        var config = sent.GetProperty("generationConfig");
        Assert.Equal("application/json", config.GetProperty("responseMimeType").GetString());
        Assert.Equal("OBJECT", config.GetProperty("responseSchema").GetProperty("type").GetString());
    }

    [Fact]
    public async Task A_model_that_refuses_the_schema_is_asked_again_without_it()
    {
        var (provider, handler) = Build();
        handler.Respond(HttpStatusCode.BadRequest, """{ "error": { "status": "INVALID_ARGUMENT" } }""");
        handler.RespondJson(Answer);

        var answer = await provider.ReadVideoAsync(
            AiVideoInput.FromFile(Mp4(1024), "video/mp4"), "Who?", new { type = "OBJECT" }, null, CancellationToken.None);

        Assert.Equal("""{"people":[]}""", answer);
        Assert.Equal(2, handler.Requests.Count);
        Assert.True(handler.Sent(0).GetProperty("generationConfig").TryGetProperty("responseSchema", out _));
        Assert.False(handler.Sent(1).GetProperty("generationConfig").TryGetProperty("responseSchema", out _));
    }

    [Fact]
    public async Task A_youtube_link_is_sent_as_the_file_uri()
    {
        var (provider, handler) = Build();
        handler.RespondJson(Answer);

        await provider.ReadVideoAsync(
            AiVideoInput.FromYouTube("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "Who?", null, null, CancellationToken.None);

        var part = handler.Sent().GetProperty("contents")[0].GetProperty("parts")[0];
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", part.GetProperty("file_data").GetProperty("file_uri").GetString());
    }

    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x")]
    [InlineData("https://evil.example/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgX\"Q")]
    public async Task Only_a_normalised_youtube_link_is_sent(string url)
    {
        var (provider, handler) = Build();

        var ex = await Assert.ThrowsAsync<AiProviderException>(() =>
            provider.ReadVideoAsync(AiVideoInput.FromYouTube(url), "Who?", null, null, CancellationToken.None));

        Assert.Equal("bad-request", ex.Code);
        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task A_type_that_is_not_a_video_is_refused_without_sending_anything()
    {
        var (provider, handler) = Build();

        await Assert.ThrowsAsync<AiProviderException>(() => provider.ReadVideoAsync(
            AiVideoInput.FromFile(Mp4(64), "text/html"), "Who?", null, null, CancellationToken.None));

        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task A_large_video_is_uploaded_read_and_deleted_with_one_key()
    {
        var (provider, handler) = Build();
        handler.RespondJsonWithHeaders("{}", ("X-Goog-Upload-URL", UploadUrl));
        handler.RespondJson(ActiveFile);
        handler.RespondJson(Answer);
        handler.RespondJson("{}");

        var video = Mp4(GeminiSpeechProvider.MaxInlineVideoBytes + 1);
        var answer = await provider.ReadVideoAsync(AiVideoInput.FromFile(video, "video/mp4"), "Who?", null, null, CancellationToken.None);

        Assert.Equal("""{"people":[]}""", answer);
        Assert.Equal(4, handler.Requests.Count);

        var start = handler.Requests[0];
        Assert.Equal("https://generativelanguage.googleapis.com/upload/v1beta/files", start.RequestUri!.ToString());
        Assert.Equal("start", start.Headers.GetValues("X-Goog-Upload-Command").Single());
        Assert.Equal(video.Length.ToString(), start.Headers.GetValues("X-Goog-Upload-Header-Content-Length").Single());

        var upload = handler.Requests[1];
        Assert.Equal(UploadUrl, upload.RequestUri!.ToString());
        Assert.Equal("upload, finalize", upload.Headers.GetValues("X-Goog-Upload-Command").Single());

        var file = handler.Sent(2).GetProperty("contents")[0].GetProperty("parts")[0].GetProperty("file_data");
        Assert.Equal("https://generativelanguage.googleapis.com/v1beta/files/vid-1", file.GetProperty("file_uri").GetString());

        var delete = handler.Requests[3];
        Assert.Equal(HttpMethod.Delete, delete.Method);
        Assert.Equal(BaseUrl + "files/vid-1", delete.RequestUri!.ToString());
        Assert.All(handler.Requests, r => Assert.Equal("test-key-value", r.Headers.GetValues("x-goog-api-key").Single()));
    }

    [Fact]
    public async Task The_bytes_never_go_to_an_upload_url_on_another_host()
    {
        var (provider, handler) = Build();
        handler.RespondJsonWithHeaders("{}", ("X-Goog-Upload-URL", "https://attacker.example/upload?id=1"));

        var ex = await Assert.ThrowsAsync<AiProviderException>(() => provider.ReadVideoAsync(
            AiVideoInput.FromFile(Mp4(GeminiSpeechProvider.MaxInlineVideoBytes + 1), "video/mp4"), "Who?", null, null, CancellationToken.None));

        Assert.Equal("malformed-response", ex.Code);
        Assert.Single(handler.Requests);
    }

    [Fact]
    public async Task The_uploaded_video_is_deleted_even_when_the_read_fails()
    {
        var (provider, handler) = Build();
        handler.RespondJsonWithHeaders("{}", ("X-Goog-Upload-URL", UploadUrl));
        handler.RespondJson(ActiveFile);
        handler.Respond(HttpStatusCode.BadRequest, """{ "error": { "status": "INVALID_ARGUMENT" } }""");
        handler.RespondJson("{}");

        await Assert.ThrowsAsync<AiProviderException>(() => provider.ReadVideoAsync(
            AiVideoInput.FromFile(Mp4(GeminiSpeechProvider.MaxInlineVideoBytes + 1), "video/mp4"), "Who?", null, null, CancellationToken.None));

        Assert.Equal(HttpMethod.Delete, handler.Requests[^1].Method);
    }
}
