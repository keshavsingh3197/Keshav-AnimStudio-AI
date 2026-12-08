using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Music;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Automation;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Subtitles;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace AnimStudio.Application.Tests.Automation;

public class FlowShortVoiceoverEnricherTests
{
    [Fact]
    public void NormalizeAndBuildTimedCaptions_preserves_hindi_devanagari_and_aligns_sequential_times()
    {
        var raw = "[SCENE]: cosmos | dawn | serene\nहर हर महादेव! https://panchang.keshavsingh.in/ [Narrator]: (waving, diya) आज 6 दिसंबर 2026 को मार्गशीर्ष कृष्ण त्रयोदशी व स्वाति नक्षत्र है। संपूर्ण मुहूर्त के लिए सब्सक्राइब करें।";
        var normalized = FlowShortVoiceoverEnricher.NormalizeSpokenScript(raw, "hi");

        Assert.DoesNotContain("https://", normalized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("[Narrator]", normalized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("waving", normalized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("cosmos", normalized, StringComparison.OrdinalIgnoreCase);

        var segments = FlowShortVoiceoverEnricher.BuildTimedCaptions(normalized, "hi", startSeconds: 0.45, endSeconds: 20.45);
        Assert.True(segments.Count >= 2);
        Assert.Equal(0.45, segments[0].StartSeconds, precision: 2);
        Assert.Equal(20.45, segments[^1].EndSeconds, precision: 2);
        for (var i = 1; i < segments.Count; i++)
        {
            Assert.True(segments[i].StartSeconds >= segments[i - 1].EndSeconds - 0.001);
            Assert.True(segments[i].EndSeconds > segments[i].StartSeconds);
        }
    }

    [Fact]
    public void WriteAssFile_and_BuildAudioMixFilterGraph_include_shorts_safe_zone_and_sidechain_ducking()
    {
        var enricher = new FlowShortVoiceoverEnricher(
            ai: new NoopAi(),
            aiRegistry: new NoopRegistry(),
            subtitleWriter: new AssSubtitleWriter(),
            bgmCache: new ProceduralBgmCacheService(Microsoft.Extensions.Options.Options.Create(new FfmpegOptions())),
            ffmpegOptions: Microsoft.Extensions.Options.Options.Create(new FfmpegOptions()),
            logger: NullLogger<FlowShortVoiceoverEnricher>.Instance);

        var segments = new[]
        {
            new TimedCaptionSegment("6 दिसंबर 2026 आज का पंचांग व शुभ मुहूर्त।", 0.45, 7.20),
            new TimedCaptionSegment("पंचांग डॉट केशवसिंह डॉट इन देखें।", 7.20, 14.00)
        };
        var ass = enricher.WriteAssFile(
            segments,
            width: 1080,
            height: 1920,
            totalDurationSeconds: 15.0,
            topBannerTitle: "आज का पंचांग • 8 दिसंबर 2026 (मंगलवार)",
            topBannerSubtitle: "भौमवती अमावस्या • शुभ मुहूर्त • चौघड़िया • राहुकाल");

        Assert.Contains("PlayResX: 1080", ass, StringComparison.Ordinal);
        Assert.Contains("PlayResY: 1920", ass, StringComparison.Ordinal);
        Assert.Contains("Style: ShortNarrator,", ass, StringComparison.Ordinal);
        Assert.Contains("Style: ShortBannerTitle,", ass, StringComparison.Ordinal);
        Assert.Contains("Style: ShortBannerSub,", ass, StringComparison.Ordinal);
        Assert.Contains("8 दिसंबर 2026", ass, StringComparison.Ordinal);
        Assert.Contains(",60,150,442,", ass, StringComparison.Ordinal);
        Assert.True(
            ass.Contains("Nirmala UI", StringComparison.Ordinal)
            || ass.Contains("Noto Sans Devanagari", StringComparison.Ordinal)
            || ass.Contains(AssSubtitleWriter.StockFontName, StringComparison.Ordinal),
            "Expected Windows, Linux Indic, or stock ASS fallback font.");
        Assert.Contains("आज का पंचांग", ass, StringComparison.Ordinal);

        var audioGraphWithSfx = FlowShortVoiceoverEnricher.BuildAudioMixFilterGraph(hasSfx: true, targetDurationSeconds: 22.5);
        Assert.Contains("sidechaincompress", audioGraphWithSfx, StringComparison.Ordinal);
        Assert.Contains("loudnorm=I=-15", audioGraphWithSfx, StringComparison.Ordinal);
        Assert.Contains("[3:a]", audioGraphWithSfx, StringComparison.Ordinal);

        var audioGraphNoSfx = FlowShortVoiceoverEnricher.BuildAudioMixFilterGraph(hasSfx: false, targetDurationSeconds: 18.0);
        Assert.DoesNotContain("[3:a]", audioGraphNoSfx, StringComparison.Ordinal);
        Assert.Contains("sidechaincompress", audioGraphNoSfx, StringComparison.Ordinal);
    }

    [Fact]
    public void SplitIntoSentences_wraps_long_clauses_along_punctuation_boundaries()
    {
        var longSentence = "On this day in nineteen fifty-five, the Montgomery Bus Boycott began after Rosa Parks courageously refused to give up her seat, sparking a peaceful movement worldwide.";
        var parts = FlowShortVoiceoverEnricher.SplitIntoSentences(longSentence);

        Assert.True(parts.Count >= 2);
        Assert.All(parts, part => Assert.True(part.Length <= 105, $"Segment unexpectedly long: {part}"));
        Assert.Contains(parts, p => p.Contains("Montgomery Bus Boycott", StringComparison.Ordinal));
        Assert.Contains(parts, p => p.Contains("peaceful movement", StringComparison.Ordinal));
    }

    private sealed class NoopAi : IAiExecutor
    {
        public Task<AiOutcome<AiTextResult>> TextAsync(AiTextRequest request, AiCallContext context, CancellationToken ct) =>
            Task.FromResult(AiOutcome<AiTextResult>.Failed("off", "off"));
        public Task<AiOutcome<AiImageResult>> ImageAsync(AiImageRequest request, AiCallContext context, CancellationToken ct) =>
            Task.FromResult(AiOutcome<AiImageResult>.Failed("off", "off"));
        public Task<AiOutcome<AiSpeechResult>> SpeechAsync(AiSpeechRequest request, AiCallContext context, CancellationToken ct) =>
            Task.FromResult(AiOutcome<AiSpeechResult>.Failed("off", "off"));
        public Task<AiOutcome<AiTranscriptionResult>> TranscribeAsync(AiTranscriptionRequest request, AiCallContext context, CancellationToken ct) =>
            Task.FromResult(AiOutcome<AiTranscriptionResult>.Failed("off", "off"));
    }

    private sealed class NoopRegistry : IAiProviderRegistry
    {
        public IReadOnlyList<ITextAiProvider> TextChain() => [];
        public IReadOnlyList<ITextAiProvider> UsableTextProviders() => [];
        public IReadOnlyList<IImageAiProvider> ImageChain() => [];
        public IReadOnlyList<ISpeechAiProvider> SpeechChain() => [];
        public IReadOnlyList<ITranscriptionProvider> TranscriptionChain() => [];
        public AiCapabilityStatus Describe(AiCapability capability) =>
            new(capability, null, null, false, AiUnavailableReason.NotConfigured, []);
        public IReadOnlyList<AiCapabilityStatus> DescribeAll() => [];
        public void ReportOutcome(AiProviderId providerId, bool success) { }
    }
}
