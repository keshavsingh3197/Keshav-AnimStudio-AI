using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Tests.Ai;
using AnimStudio.Application.VideoCartoon;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.VideoCartoon;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace AnimStudio.Application.Tests.VideoCartoon;

public sealed class VideoUnderstandingServiceTests
{
    private const string Answer = """
        { "people": [ { "id": 1, "label": "man in blue" }, { "id": 2, "label": "woman" } ],
          "moments": [ { "start": 0, "end": 5, "personId": 1, "position": "right", "gaze": "person", "looksAtPersonId": 2 } ],
          "speech": [ { "start": 0.5, "end": 2, "personId": 1, "text": "नमस्ते" } ],
          "scenes": [], "onScreenText": [] }
        """;

    private static readonly byte[] Mp4 = [0, 0, 0, 0x18, (byte)'f', (byte)'t', (byte)'y', (byte)'p', (byte)'i', (byte)'s', (byte)'o', (byte)'m', 1, 2, 3];

    private static (VideoUnderstandingService Service, FakeVideoReader Reader, InMemoryBreakdownCache Cache) Build(
        string answer = Answer, bool configured = true)
    {
        var reader = new FakeVideoReader(answer) { IsConfigured = configured };
        var cache = new InMemoryBreakdownCache();
        var service = new VideoUnderstandingService(
            new ReaderRegistry(reader), cache, NullLogger<VideoUnderstandingService>.Instance, new InMemoryAiUsageRepository());
        return (service, reader, cache);
    }

    [Fact]
    public async Task A_video_is_read_once_then_served_from_the_cache()
    {
        var (service, reader, cache) = Build();

        var first = await service.ReadFileAsync("u1", Mp4, "video/mp4", 5, CancellationToken.None);
        var again = await service.ReadFileAsync("u1", Mp4, "video/mp4", 5, CancellationToken.None);
        var byHash = await service.FindCachedAsync("u1", first.VideoHash, CancellationToken.None);

        Assert.True(first.Available);
        Assert.False(first.FromCache);
        Assert.Equal(2, first.Breakdown!.People.Count);
        Assert.True(again.FromCache);
        Assert.Equal(first.Breakdown.Moments, again.Breakdown!.Moments);
        Assert.NotNull(byHash);
        Assert.Equal(1, reader.Calls);
        Assert.Single(cache.Entries);
        Assert.Equal("video/mp4", reader.LastInput!.MimeType);
        Assert.Contains("5 seconds", reader.LastPrompt);
    }

    [Fact]
    public async Task One_users_reading_is_never_shown_to_another()
    {
        var (service, reader, _) = Build();
        var mine = await service.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);

        Assert.Null(await service.FindCachedAsync("u2", mine.VideoHash, CancellationToken.None));
        var theirs = await service.ReadFileAsync("u2", Mp4, "video/mp4", null, CancellationToken.None);
        Assert.False(theirs.FromCache);
        Assert.Equal(2, reader.Calls);
    }

    [Fact]
    public async Task A_failed_or_unreadable_reading_is_not_kept()
    {
        var (failing, failingReader, failingCache) = Build();
        failingReader.Throws = new AiProviderException("rate-limited", "busy");
        var busy = await failing.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);

        var (garbled, _, garbledCache) = Build("I could not watch that, sorry.");
        var unreadable = await garbled.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);

        Assert.Equal((false, "busy"), (busy.Available, busy.Problem));
        Assert.Equal((false, "unreadable"), (unreadable.Available, unreadable.Problem));
        Assert.Empty(failingCache.Entries);
        Assert.Empty(garbledCache.Entries);
    }

    [Fact]
    public async Task A_kept_reading_without_any_words_is_read_again()
    {
        var (service, reader, _) = Build(Answer.Replace(", \"text\": \"नमस्ते\"", ""));

        var first = await service.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);
        Assert.True(first.Available);
        Assert.True(VideoBreakdownRules.HasNoWords(first.Breakdown!));
        Assert.Null(await service.FindCachedAsync("u1", first.VideoHash, CancellationToken.None));

        var again = await service.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);
        Assert.False(again.FromCache);
        Assert.Equal(2, reader.Calls);
        Assert.Contains("Never leave text empty", reader.LastPrompt);
    }

    [Fact]
    public async Task Without_a_video_reader_nothing_is_sent()
    {
        var (service, reader, _) = Build(configured: false);

        var result = await service.ReadFileAsync("u1", Mp4, "video/mp4", null, CancellationToken.None);

        Assert.False(service.IsAvailable);
        Assert.Equal("not-configured", result.Problem);
        Assert.Equal(0, reader.Calls);
    }

    [Fact]
    public async Task A_youtube_link_is_cached_by_its_video_id()
    {
        var (service, reader, _) = Build();

        var first = await service.ReadYouTubeAsync("u1", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", null, CancellationToken.None);
        var second = await service.ReadYouTubeAsync("u1", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", null, CancellationToken.None);

        Assert.Equal(VideoUnderstandingService.YouTubeHash("dQw4w9WgXcQ"), first.VideoHash);
        Assert.True(second.FromCache);
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", reader.LastInput!.YouTubeUrl);
        Assert.Equal(1, reader.Calls);
    }

    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ")]
    [InlineData("http://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/shorts/aBcD-_12345", "aBcD-_12345")]
    [InlineData("  https://www.youtube.com/live/aBcD-_12345  ", "aBcD-_12345")]
    public void Youtube_links_to_one_video_are_normalised(string url, string id) =>
        Assert.Equal($"https://www.youtube.com/watch?v={id}", VideoUnderstandingService.NormaliseYouTubeUrl(url));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("dQw4w9WgXcQ")]
    [InlineData("https://evil.example/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com.evil.example/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://user@www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com:8443/watch?v=dQw4w9WgXcQ")]
    [InlineData("ftp://www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch?v=short")]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ%22%3E")]
    [InlineData("https://www.youtube.com/playlist?list=PL123")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ/extra")]
    public void Anything_else_is_refused(string? url) =>
        Assert.Null(VideoUnderstandingService.NormaliseYouTubeUrl(url));

    [Fact]
    public void A_video_type_comes_from_its_bytes()
    {
        Assert.Equal("video/mp4", VideoUnderstandingService.SniffVideo(Mp4));
        Assert.Equal("video/quicktime", VideoUnderstandingService.SniffVideo("\0\0\0\u0014ftypqt  "u8.ToArray()));
        Assert.Equal("video/webm", VideoUnderstandingService.SniffVideo([0x1A, 0x45, 0xDF, 0xA3, 0x9F]));
        Assert.Null(VideoUnderstandingService.SniffVideo("<html><body>"u8.ToArray()));
        Assert.Null(VideoUnderstandingService.SniffVideo([0x89, (byte)'P', (byte)'N', (byte)'G']));
    }

    [Theory]
    [InlineData("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", true)]
    [InlineData("0123456789ABCDEF0123456789abcdef0123456789abcdef0123456789abcdef", false)]
    [InlineData("../../etc/passwd", false)]
    [InlineData("", false)]
    public void Only_a_sha256_is_a_cache_key(string hash, bool ok) =>
        Assert.Equal(ok, VideoUnderstandingService.IsHash(hash));

    private sealed class FakeVideoReader(string answer) : IVideoReadingProvider
    {
        public AiProviderId Id { get; } = AiProviderId.Parse("gemini-tts");
        public AiCapability Capability => AiCapability.Speech;
        public bool IsConfigured { get; init; } = true;
        public int Calls { get; private set; }
        public AiVideoInput? LastInput { get; private set; }
        public string LastPrompt { get; private set; } = string.Empty;
        public Exception? Throws { get; set; }

        public Task<AiProviderHealth> CheckHealthAsync(CancellationToken ct) => Task.FromResult(AiProviderHealth.Healthy);

        public Task<string> ReadVideoAsync(AiVideoInput video, string prompt, object? responseSchema, string? model, CancellationToken ct)
        {
            Calls++;
            LastInput = video;
            LastPrompt = prompt;
            if (Throws is not null) throw Throws;
            return Task.FromResult(answer);
        }
    }

    /// <summary>The video reader is a speech provider (it shares Gemini's key), so the registry lists it as one.</summary>
    private sealed class ReaderRegistry(FakeVideoReader reader) : IAiProviderRegistry
    {
        private readonly ISpeechAiProvider _speech = new SpeechReader(reader);
        public IReadOnlyList<ITextAiProvider> TextChain() => [];
        public IReadOnlyList<ITextAiProvider> UsableTextProviders() => [];
        public IReadOnlyList<IImageAiProvider> ImageChain() => [];
        public IReadOnlyList<ISpeechAiProvider> SpeechChain() => [_speech];
        public IReadOnlyList<ITranscriptionProvider> TranscriptionChain() => [];
        public AiCapabilityStatus Describe(AiCapability capability) =>
            new(capability, null, null, false, AiUnavailableReason.NotConfigured, []);
        public IReadOnlyList<AiCapabilityStatus> DescribeAll() => [];
        public void ReportOutcome(AiProviderId providerId, bool success) { }
    }

    private sealed class SpeechReader(FakeVideoReader reader) : ISpeechAiProvider, IVideoReadingProvider
    {
        public AiProviderId Id => reader.Id;
        public AiCapability Capability => AiCapability.Speech;
        public bool IsConfigured => reader.IsConfigured;
        public Task<AiProviderHealth> CheckHealthAsync(CancellationToken ct) => reader.CheckHealthAsync(ct);
        public Task<IReadOnlyList<AiVoice>> ListVoicesAsync(CancellationToken ct) => Task.FromResult<IReadOnlyList<AiVoice>>([]);
        public Task<AiSpeechResult> SynthesizeAsync(AiSpeechRequest request, CancellationToken ct) => throw new NotSupportedException();
        public Task<string> ReadVideoAsync(AiVideoInput video, string prompt, object? responseSchema, string? model, CancellationToken ct) =>
            reader.ReadVideoAsync(video, prompt, responseSchema, model, ct);
    }

    private sealed class InMemoryBreakdownCache : IVideoBreakdownCacheRepository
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
