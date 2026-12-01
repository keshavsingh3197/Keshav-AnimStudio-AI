using AnimStudio.Application.Automation;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Publishing;
using AnimStudio.Domain.Automation;
using AnimStudio.Infrastructure.Automation;

namespace AnimStudio.Application.Tests.Automation;

public class DailyGranthKathaAndSeoTests
{
    private static StudioEcosystemConfig SampleEcosystem() => new(
        StudioTitle: "AnimStudio AI",
        StudioTagline: "Vedic & Granth Stories",
        CreatorName: "Creator",
        CreatorPortfolioUrl: "https://example.com",
        LegalUpdatedDate: "2026-12-01",
        CopyrightNotice: "Copyright",
        AdminUrl: "https://admin.example.com",
        IdpUrl: "https://id.example.com",
        StudioUrl: "https://studio.example.com",
        DefaultChannelKey: "ch-devo",
        EngineName: "AnimStudio Engine",
        VisualsCredit: null,
        DefaultBranding: new(),
        Websites:
        [
            new EcosystemWebsiteItem("panchang", "Hindu Panchang", "Panchang", "Daily Vedic Calendar", "https://panchang.example.com", null, null, null, null, true, 1),
            new EcosystemWebsiteItem("studio", "AnimStudio AI", "Studio", "AI Video Maker", "https://studio.example.com", null, null, null, null, false, 2)
        ],
        Channels:
        [
            new EcosystemChannelItem(
                Key: "ch-devo",
                Name: "Devotional Channel",
                Handle: "@devotest",
                Platform: "YouTube",
                ChannelId: "UC_DEVO_TEST",
                Url: "https://youtube.com/@devotest",
                Niche: "Hindu Panchang & Bhakti",
                Tagline: "Daily Vedic Wisdom",
                Description: null,
                EngineName: null,
                VisualsCredit: null,
                Hashtags: ["SanatanDharma", "Bhakti"],
                Tags: ["Panchang", "Granth"],
                RetiredHandles: [],
                RetiredUrls: [],
                IsPrimary: true,
                SortOrder: 1)
        ],
        SocialLinks: [],
        RetiredChannelUrls: [],
        RetiredChannelNames: [],
        SyncedFromCentral: true,
        LastSyncedAt: DateTimeOffset.UtcNow);

    [Fact]
    public void Catalog_covers_shiv_hanuman_vishnu_ram_and_geeta_with_short_and_long_scripts()
    {
        var deities = new[] { "shiv", "hanuman", "vishnu", "ram", "geeta" };
        foreach (var deity in deities)
        {
            var shortEntry = DailyGranthKathaCatalog.SelectForRule(deity, "2026-12-02", isShort: true);
            var longEntry = DailyGranthKathaCatalog.SelectForRule(deity, "2026-12-02", isShort: false);

            Assert.Equal(deity, shortEntry.DeityKey);
            Assert.False(string.IsNullOrWhiteSpace(shortEntry.GranthSource));
            Assert.Contains("[SCENE]:", shortEntry.ShortBodyScriptHindi, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("[SCENE]:", longEntry.LongBodyScriptHindi, StringComparison.OrdinalIgnoreCase);
            Assert.True(longEntry.LongBodyScriptHindi.Length > shortEntry.ShortBodyScriptHindi.Length);
        }
    }

    [Fact]
    public void ComposeForRule_falls_back_to_distinct_granth_short_and_long_stories_when_upstream_katha_missing()
    {
        var ecosystem = SampleEcosystem();
        var emptySignals = new EcosystemSignalsSnapshot(
            DateKey: "2026-12-02",
            Location: "New Delhi, India",
            Panchang: null,
            UpcomingFestivals: [],
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);

        var shortRule = new AutomationRule
        {
            Id = "rule_katha_short",
            Name = "Daily Granth Short",
            SourceType = AutomationSourceType.DailyKatha,
            VideoFormat = AutomationVideoFormat.Vertical,
            NarrativeMode = AutomationNarrativeMode.ShortReel,
            TargetSeconds = 58,
            TargetChannelId = "UC_DEVO_TEST",
            Language = "hi"
        };
        var longRule = new AutomationRule
        {
            Id = "rule_katha_long",
            Name = "Daily Granth Long",
            SourceType = AutomationSourceType.DailyKatha,
            VideoFormat = AutomationVideoFormat.Wide,
            NarrativeMode = AutomationNarrativeMode.FullStory,
            TargetSeconds = 220,
            TargetChannelId = "UC_DEVO_TEST",
            Language = "hi"
        };

        var shortComposed = AutomationContentComposer.ComposeForRule(shortRule, emptySignals, ecosystem);
        var longComposed = AutomationContentComposer.ComposeForRule(longRule, emptySignals, ecosystem);

        var shortItem = Assert.Single(shortComposed);
        var longItem = Assert.Single(longComposed);

        Assert.StartsWith("katha-short:2026-12-02:", shortItem.SourceItemKey, StringComparison.Ordinal);
        Assert.StartsWith("katha-long:2026-12-02:", longItem.SourceItemKey, StringComparison.Ordinal);
        Assert.NotEqual(shortItem.Title, longItem.Title);
        Assert.Contains("[CAST]:", shortItem.Script, StringComparison.Ordinal);
        Assert.Contains("[CAST]:", longItem.Script, StringComparison.Ordinal);
    }

    [Fact]
    public void Peak_schedule_separates_daily_short_and_long_katha_without_same_channel_overlap()
    {
        var tz = PublishSlotSuggester.ResolveTimeZone("Asia/Kolkata");
        var nowUtc = new DateTime(2026, 12, 1, 18, 0, 0, DateTimeKind.Utc); // 23:30 IST

        var shortAdvice = AutomationPublishAdvisor.BuildAdvice(
            AutomationSourceType.DailyKatha,
            AutomationVideoFormat.Vertical,
            tz,
            nowUtc,
            [],
            [],
            count: 3);

        var longAdvice = AutomationPublishAdvisor.BuildAdvice(
            AutomationSourceType.DailyKatha,
            AutomationVideoFormat.Wide,
            tz,
            nowUtc,
            [shortAdvice.RecommendedAtUtc],
            [],
            count: 3);

        Assert.True((longAdvice.RecommendedAtUtc - shortAdvice.RecommendedAtUtc).Duration() >= TimeSpan.FromMinutes(90));

        // Direct collision avoidance in PrepareForDate pipeline
        var collidingShortRule = new AutomationRule
        {
            Id = "r_short",
            SourceType = AutomationSourceType.DailyKatha,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = "UC_DEVO_TEST",
            PreferredPublishTime = "07:30",
            TimeZoneId = "Asia/Kolkata"
        };
        var secondShortRule = new AutomationRule
        {
            Id = "r_fest",
            SourceType = AutomationSourceType.HinduFestival,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = "UC_DEVO_TEST",
            PreferredPublishTime = "07:45", // collides within 15 min!
            TimeZoneId = "Asia/Kolkata"
        };

        var slot1 = EcosystemAutomationService.ResolveNonOverlappingPeakScheduleUtc(collidingShortRule, "2026-12-02", [], []);
        var existingPost = new AutomationPost
        {
            Id = "ap_existing",
            RuleId = collidingShortRule.Id,
            TargetChannelId = "UC_DEVO_TEST",
            ScheduledAtUtc = slot1,
            Status = AutomationPostStatus.PreparedPreview
        };

        var slot2 = EcosystemAutomationService.ResolveNonOverlappingPeakScheduleUtc(secondShortRule, "2026-12-02", [existingPost], []);
        Assert.True((slot2 - slot1).Duration() >= TimeSpan.FromMinutes(90));
    }
}
