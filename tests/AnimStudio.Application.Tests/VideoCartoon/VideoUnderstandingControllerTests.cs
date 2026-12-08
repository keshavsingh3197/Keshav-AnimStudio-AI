using AnimStudio.Api.Common;
using AnimStudio.Api.Controllers;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Application.Security;
using AnimStudio.Application.Tests.Ai;
using AnimStudio.Application.VideoCartoon;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.VideoCartoon;
using AnimStudio.Infrastructure.Ai.Providers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace AnimStudio.Application.Tests.VideoCartoon;

/// <summary>
/// The whole server path with a synthetic clip: the endpoint's checks, the service's cache, the Gemini provider's
/// request and the strict parse of its answer. Only Google itself is stubbed (a canned generateContent reply).
/// </summary>
public sealed class VideoUnderstandingControllerTests
{
    private const string BaseUrl = "https://generativelanguage.googleapis.com/v1beta/";

    /// <summary>What Gemini says about the synthetic clip, with one hostile field to show it is cleaned.</summary>
    private const string GeminiReply = """
        { "candidates": [ { "content": { "parts": [ { "text":
          "{\"people\":[{\"id\":1,\"label\":\"<b>man in blue</b>\",\"description\":\"blue shirt\",\"ageGroup\":\"adult\",\"role\":\"shopkeeper\"},{\"id\":2,\"label\":\"woman\",\"description\":\"green saree\",\"ageGroup\":\"adult\",\"role\":\"customer\"}],\"moments\":[{\"start\":0,\"end\":4,\"personId\":1,\"position\":\"left\",\"depth\":\"near\",\"posture\":\"standing\",\"movement\":\"none\",\"action\":\"weighs sweets\",\"gaze\":\"person\",\"looksAtPersonId\":2,\"emotion\":\"happy\"}],\"speech\":[{\"start\":0.4,\"end\":2.1,\"personId\":1,\"text\":\"Kitne ke laddoo?\"},{\"start\":2.3,\"end\":3.9,\"personId\":2}],\"scenes\":[{\"start\":0,\"end\":4,\"setting\":\"SweetShop\",\"place\":\"a sweet shop counter\",\"isCutaway\":false}],\"onScreenText\":[]}"
        } ] } } ] }
        """;

    private static (VideoUnderstandingController Controller, StubHandler Google, Cache Cache) Build(string user = "u1", Cache? cache = null)
    {
        var options = new AiOptions
        {
            Providers = { ["gemini-tts"] = new AiProviderOptions { Enabled = true, BaseUrl = BaseUrl, Model = "gemini-3.8-flash-tts" } }
        };
        var google = new StubHandler();
        var provider = new GeminiSpeechProvider(
            AiProviderId.Parse("gemini-tts"), new StubHttpClientFactory(google, BaseUrl), new StubSecretResolver(),
            new StaticOptionsMonitor<AiOptions>(options), NullLogger<GeminiSpeechProvider>.Instance);
        cache ??= new Cache();
        var service = new VideoUnderstandingService(
            new Registry(provider), cache, NullLogger<VideoUnderstandingService>.Instance, new InMemoryAiUsageRepository());
        return (new VideoUnderstandingController(service, new User(user)), google, cache);
    }

    /// <summary>A synthetic MP4: the ftyp box a real one starts with, then filler.</summary>
    private static IFormFile Clip(byte[]? bytes = null)
    {
        bytes ??= [.. "\0\0\0\u0018ftypisom\0\0\u0002\0isomiso2mp41"u8.ToArray(), .. new byte[4096]];
        return new FormFile(new MemoryStream(bytes), 0, bytes.Length, "video", "clip.mp4");
    }

    private static T Data<T>(ActionResult<ApiResponse<T>> result) =>
        Assert.IsType<ApiResponse<T>>(Assert.IsType<OkObjectResult>(result.Result).Value).Data!;

    private static string Code<T>(ActionResult<ApiResponse<T>> result) =>
        Assert.IsType<ApiResponse<T>>(Assert.IsAssignableFrom<ObjectResult>(result.Result).Value).Errors.Single().Code;

    [Fact]
    public async Task A_synthetic_clip_is_read_cleaned_kept_and_found_again_by_its_hash()
    {
        var (controller, google, cache) = Build();
        google.RespondJson(GeminiReply);

        var read = Data(await controller.ReadFile(Clip(), 4, rightsConfirmed: true, CancellationToken.None));

        Assert.True(read.Available);
        var b = read.Breakdown!;
        Assert.Equal(4, b.DurationSec);
        Assert.Equal("b man in blue /b", b.People[0].Label);
        Assert.Equal([1, 2], b.Speech.Select(s => s.PersonId));
        Assert.Equal(2, b.Moments.Single().LooksAtPersonId);
        Assert.Equal("SweetShop", b.Scenes.Single().Setting);

        // Gemini got the video inline, the strict schema and the question; nothing else.
        var sent = google.Sent();
        Assert.Equal("video/mp4", sent.GetProperty("contents")[0].GetProperty("parts")[0].GetProperty("inline_data").GetProperty("mime_type").GetString());
        Assert.Equal("OBJECT", sent.GetProperty("generationConfig").GetProperty("responseSchema").GetProperty("type").GetString());

        var again = Data(await controller.Cached(read.VideoHash, CancellationToken.None));
        Assert.True(again.FromCache);
        Assert.Equal(b.Speech, again.Breakdown!.Speech);
        Assert.Single(google.Requests);

        // Another user asking for the same hash is told it has not been read.
        var (other, _, _) = Build("u2", cache);
        Assert.IsType<NotFoundObjectResult>((await other.Cached(read.VideoHash, CancellationToken.None)).Result);
    }

    [Fact]
    public async Task Nothing_is_sent_without_the_rights_confirmed()
    {
        var (controller, google, _) = Build();

        var result = await controller.ReadFile(Clip(), 4, rightsConfirmed: false, CancellationToken.None);

        Assert.Equal("rights-required", Code(result));
        Assert.Empty(google.Requests);
    }

    [Fact]
    public async Task A_file_that_is_not_a_video_is_refused_whatever_it_is_called()
    {
        var (controller, google, _) = Build();

        var result = await controller.ReadFile(Clip("<html><script>x</script></html>"u8.ToArray()), 4, true, CancellationToken.None);

        Assert.Equal("video-type", Code(result));
        Assert.Empty(google.Requests);
    }

    [Theory]
    [InlineData(601)]
    [InlineData(-1)]
    [InlineData(double.NaN)]
    public async Task A_video_too_long_is_refused(double seconds)
    {
        var (controller, google, _) = Build();

        Assert.Equal("video-too-long", Code(await controller.ReadFile(Clip(), seconds, true, CancellationToken.None)));
        Assert.Empty(google.Requests);
    }

    [Fact]
    public async Task A_youtube_link_must_be_one_video_and_rights_confirmed()
    {
        var (controller, google, _) = Build();
        google.RespondJson(GeminiReply);

        Assert.Equal("url-invalid", Code(await controller.ReadYouTube(
            new("https://evil.example/watch?v=dQw4w9WgXcQ", null, true), CancellationToken.None)));
        Assert.Equal("rights-required", Code(await controller.ReadYouTube(
            new("https://youtu.be/dQw4w9WgXcQ", null, false), CancellationToken.None)));
        Assert.Empty(google.Requests);

        var read = Data(await controller.ReadYouTube(new("https://youtu.be/dQw4w9WgXcQ?si=x", 4, true), CancellationToken.None));
        Assert.True(read.Available);
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            google.Sent().GetProperty("contents")[0].GetProperty("parts")[0].GetProperty("file_data").GetProperty("file_uri").GetString());
    }

    [Fact]
    public async Task A_hash_that_is_not_a_sha256_is_refused() =>
        Assert.Equal("hash-invalid", Code(await Build().Controller.Cached("../../etc", CancellationToken.None)));

    [Fact]
    public async Task A_google_failure_is_an_answer_not_an_error_and_says_nothing_of_google()
    {
        var (controller, google, cache) = Build();
        google.Respond(System.Net.HttpStatusCode.InternalServerError, """{ "error": { "message": "internal detail /srv/x.py line 3" } }""");

        var read = Data(await controller.ReadFile(Clip(), 4, true, CancellationToken.None));

        Assert.False(read.Available);
        Assert.Equal("failed", read.Problem);
        Assert.Null(read.Breakdown);
        Assert.Empty(cache.Entries);
    }

    private sealed class User(string id) : ICurrentUser
    {
        public string UserId => id;
        public string? DisplayName => null;
        public string? Email => null;
        public bool IsAuthenticated => true;
        public bool IsAdmin => false;
        public IReadOnlyList<string> Roles => [];
    }

    private sealed class Registry(ISpeechAiProvider speech) : IAiProviderRegistry
    {
        public IReadOnlyList<ITextAiProvider> TextChain() => [];
        public IReadOnlyList<ITextAiProvider> UsableTextProviders() => [];
        public IReadOnlyList<IImageAiProvider> ImageChain() => [];
        public IReadOnlyList<ISpeechAiProvider> SpeechChain() => [speech];
        public IReadOnlyList<ITranscriptionProvider> TranscriptionChain() => [];
        public AiCapabilityStatus Describe(AiCapability capability) =>
            new(capability, null, null, false, AiUnavailableReason.NotConfigured, []);
        public IReadOnlyList<AiCapabilityStatus> DescribeAll() => [];
        public void ReportOutcome(AiProviderId providerId, bool success) { }
    }

    private sealed class Cache : IVideoBreakdownCacheRepository
    {
        public Dictionary<string, VideoBreakdownCacheEntry> Entries { get; } = [];

        public Task<VideoBreakdownCacheEntry?> FindAsync(string userId, string videoHash, CancellationToken ct) =>
            Task.FromResult(Entries.Values.FirstOrDefault(e => e.UserId == userId && e.VideoHash == videoHash));

        public Task UpsertAsync(VideoBreakdownCacheEntry entry, CancellationToken ct)
        {
            Entries[entry.Id] = entry;
            return Task.CompletedTask;
        }
    }
}
