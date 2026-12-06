using System.Buffers.Binary;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Automation;

namespace AnimStudio.Application.Tests.Automation;

public class CreatorTutorialTests
{
    [Fact]
    public void Catalog_resolves_upload_defaults_with_stats_steps_and_script()
    {
        var ep1 = DailyCreatorTipsCatalog.ResolveForDate("2026-12-05", "upload-defaults");

        Assert.Equal("upload-defaults", ep1.Slug);
        Assert.Equal(3, ep1.Stats.Count);
        Assert.Equal(5, ep1.UiSteps.Count);
        Assert.Contains("Upload Defaults", ep1.Title, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("YouTube Studio", ep1.SpokenScript, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("email", ep1.SpokenScript, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Desktop Site", ep1.SpokenScript, StringComparison.OrdinalIgnoreCase);
        Assert.Contains(ep1.UiSteps, s => s.FrameDevice == "mobile" && s.VideoClipFileName == "mobile_upload.mp4");
        Assert.All(ep1.UiSteps, s => Assert.NotNull(s.SubFrameFileNames));

        var day2 = DailyCreatorTipsCatalog.ResolveForDate("2026-12-06");
        Assert.NotEqual(ep1.Slug, day2.Slug);
    }

    [Fact]
    public void Composer_generates_english_seo_package_for_creator_tips_rule()
    {
        var rule = new AutomationRule
        {
            Id = "rule-creator-tips",
            UserId = "u1",
            Name = "Daily YouTuber & Creator Tips",
            SourceType = AutomationSourceType.CreatorTips,
            VideoFormat = AutomationVideoFormat.Vertical,
            VisualEngine = AutomationVisualEngine.CreatorTutorialStudio,
            Language = "en",
            TargetChannelId = "UCVP_DbP7xIOc_LFQTqaLbyg",
            TargetChannelHandle = "@KeshavSinghWorld",
            TargetChannelTitle = "KeshavSinghWorld",
            IncludePinnedComment = true,
            CustomTopicPrompt = "upload-defaults"
        };

        var signals = new EcosystemSignalsSnapshot(
            DateKey: "2026-12-05",
            Location: "Global (English)",
            Panchang: null,
            UpcomingFestivals: [],
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);

        var ecosystem = new StudioEcosystemConfig(
            StudioTitle: "AnimStudio AI",
            StudioTagline: "3D Creator Studio",
            CreatorName: "Keshav Singh",
            CreatorPortfolioUrl: "https://keshavsingh.in",
            LegalUpdatedDate: "2026-11-14",
            CopyrightNotice: "Copyright Keshav",
            AdminUrl: "https://admin.keshavsingh.in",
            IdpUrl: "https://admin.keshavsingh.in",
            StudioUrl: "https://studio.keshavsingh.in",
            DefaultChannelKey: "world",
            EngineName: "AnimStudio",
            VisualsCredit: "AnimStudio",
            DefaultBranding: new ChannelBranding(),
            Websites:
            [
                new EcosystemWebsiteItem("studio", "AnimStudio AI", "Studio", "Creator Studio",
                    "https://studio.keshavsingh.in", "AI Creator Tools", "🎬", "LIVE", "#38BDF8", true, 1)
            ],
            Channels: [],
            SocialLinks: [],
            RetiredChannelUrls: [],
            RetiredChannelNames: [],
            SyncedFromCentral: true,
            LastSyncedAt: DateTimeOffset.UtcNow);
        var items = AutomationContentComposer.ComposeForRule(rule, signals, ecosystem);

        var item = Assert.Single(items);
        Assert.Equal("creator-tips:upload-defaults", item.SourceItemKey);
        Assert.Contains("Upload Defaults", item.Title, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("YouTube Tips", item.Tags, StringComparer.OrdinalIgnoreCase);
        Assert.Contains("Privacy Note", item.Description, StringComparison.OrdinalIgnoreCase);
        Assert.False(string.IsNullOrWhiteSpace(item.PinnedComment));
    }

    [Fact]
    public void ExtractSpeechEnvelope_detects_silence_vs_active_pcm_frames_for_mouth_sync()
    {
        // Build 2.0s mono 16-bit 16kHz PCM WAV:
        //   0.0s .. 1.0s = active 440Hz speech tone
        //   1.0s .. 2.0s = silence (pause)
        const int sampleRate = 16000;
        const int totalSamples = sampleRate * 2;
        var wav = new byte[44 + totalSamples * 2];

        "RIFF"u8.CopyTo(wav.AsSpan(0, 4));
        BinaryPrimitives.WriteInt32LittleEndian(wav.AsSpan(4, 4), wav.Length - 8);
        "WAVE"u8.CopyTo(wav.AsSpan(8, 4));
        "fmt "u8.CopyTo(wav.AsSpan(12, 4));
        BinaryPrimitives.WriteInt32LittleEndian(wav.AsSpan(16, 4), 16);
        BinaryPrimitives.WriteInt16LittleEndian(wav.AsSpan(20, 2), 1); // PCM
        BinaryPrimitives.WriteInt16LittleEndian(wav.AsSpan(22, 2), 1); // mono
        BinaryPrimitives.WriteInt32LittleEndian(wav.AsSpan(24, 4), sampleRate);
        BinaryPrimitives.WriteInt32LittleEndian(wav.AsSpan(28, 4), sampleRate * 2);
        BinaryPrimitives.WriteInt16LittleEndian(wav.AsSpan(32, 2), 2);
        BinaryPrimitives.WriteInt16LittleEndian(wav.AsSpan(34, 2), 16);
        "data"u8.CopyTo(wav.AsSpan(36, 4));
        BinaryPrimitives.WriteInt32LittleEndian(wav.AsSpan(40, 4), totalSamples * 2);

        for (var i = 0; i < sampleRate; i++)
        {
            var sample = (short)(Math.Sin(2.0 * Math.PI * 440.0 * i / sampleRate) * 20000);
            BinaryPrimitives.WriteInt16LittleEndian(wav.AsSpan(44 + i * 2, 2), sample);
        }

        const double leadIn = 0.45;
        var env = CreatorTutorialVideoRenderer.ExtractSpeechEnvelope(wav, leadInSeconds: leadIn, totalDurationSeconds: 2.5, fps: 30);

        Assert.True(env.Length >= 75);
        // Lead-in (frames 0..10, t < 0.35s) must stay closed-mouth (< 0.14)
        Assert.All(env[..10], v => Assert.True(v < 0.14f, $"Expected closed mouth during lead-in, got {v}"));
        // Active tone frames (e.g. frames 18..40, t=0.6s..1.33s) must trigger mouth-open (>= 0.5)
        Assert.All(env[18..40], v => Assert.True(v >= 0.5f, $"Expected open mouth during speech, got {v}"));
        // Trailing silence (frames 60.., t >= 2.0s) settles back below mouth-open threshold
        Assert.All(env[60..], v => Assert.True(v < 0.14f, $"Expected closed mouth during trailing silence, got {v}"));
    }

    [Fact]
    public void SlotKeyOf_keeps_creator_tips_vertical_and_wide_formats_distinct()
    {
        var verticalPost = new AutomationPost
        {
            Id = "ap_v",
            RuleId = "rule-creator-tips",
            SourceType = AutomationSourceType.CreatorTips,
            DateKey = "2026-12-06",
            SourceItemKey = "creator-tips:upload-defaults",
            Format = AutomationVideoFormat.Vertical,
            Fingerprint = "2026-12-06:rule-creator-tips:creator-tips:upload-defaults"
        };
        var widePost = new AutomationPost
        {
            Id = "ap_w",
            RuleId = "rule-creator-tips",
            SourceType = AutomationSourceType.CreatorTips,
            DateKey = "2026-12-06",
            SourceItemKey = "creator-tips:upload-defaults",
            Format = AutomationVideoFormat.Wide,
            Fingerprint = "2026-12-06:rule-creator-tips:creator-tips:upload-defaults:wide"
        };

        Assert.False(EcosystemAutomationService.IsSingleSlotSource(AutomationSourceType.CreatorTips));
        Assert.NotEqual(
            EcosystemAutomationService.SlotKeyOf(verticalPost),
            EcosystemAutomationService.SlotKeyOf(widePost));
    }

    [Fact]
    public void ThumbnailPosterCopy_uses_english_date_for_creator_tips_titles()
    {
        var copy = AnimStudio.Application.Rendering.ThumbnailPosterCopy.Build(
            "CreatorTips",
            "SET UPLOAD DEFAULTS ONCE!",
            "LIVE STUDIO + MOBILE GUIDE",
            "2026-12-06",
            isPortrait: false);

        Assert.Contains("06 Dec 2026", copy.CategoryPill, StringComparison.Ordinal);
        Assert.DoesNotContain("दिसंबर", copy.CategoryPill, StringComparison.Ordinal);
        Assert.DoesNotContain("दिसम्बर", copy.CategoryPill, StringComparison.Ordinal);
    }
}
