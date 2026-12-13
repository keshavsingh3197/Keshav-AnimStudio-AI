using AnimStudio.Application.Automation;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;

namespace AnimStudio.Application.Tests.Automation;

public class PanchangPanchakAndSpecialDayTests
{
    private static StudioEcosystemConfig SampleEcosystem() => new(
        StudioTitle: "AnimStudio AI",
        StudioTagline: "AI Shorts & Stories",
        CreatorName: "Creator",
        CreatorPortfolioUrl: "https://keshavsingh.in",
        LegalUpdatedDate: "2026-12-13",
        CopyrightNotice: "Copyright",
        AdminUrl: "https://admin.keshavsingh.in",
        IdpUrl: "https://id.keshavsingh.in",
        StudioUrl: "https://studio.keshavsingh.in",
        DefaultChannelKey: "ch-devo",
        EngineName: "AnimStudio Engine",
        VisualsCredit: null,
        DefaultBranding: new ChannelBranding(),
        Websites:
        [
            new EcosystemWebsiteItem("panchang", "Hindu Panchang", "Panchang", "Daily Vedic Calendar", "https://panchang.keshavsingh.in", null, null, null, null, true, 1),
            new EcosystemWebsiteItem("studio", "AnimStudio AI", "Studio", "AI Video Maker", "https://studio.keshavsingh.in", null, null, null, null, false, 2)
        ],
        Channels: [],
        SocialLinks: [],
        RetiredChannelUrls: [],
        RetiredChannelNames: [],
        SyncedFromCentral: true,
        LastSyncedAt: DateTimeOffset.UtcNow);
    [Fact]
    public void ComputePanchakForDate_Dec14_2026_Detects_RajPanchak_Start()
    {
        var pk = VedicFestivalResolver.ComputePanchakForDate("2026-12-14");

        Assert.True(pk.IsActive);
        Assert.True(pk.StartsToday);
        Assert.False(pk.EndsToday);
        Assert.Equal("Raj Panchak", pk.TypeName);
        Assert.Equal("राज पंचक", pk.TypeNameHindi);
        Assert.Equal("2026-12-14", pk.StartDateKey);
        Assert.Equal("2026-12-19", pk.EndDateKey);
        Assert.Contains("PM", pk.StartTimeDisplay);
        Assert.Contains("राज पंचक", pk.SummaryHindi);
    }

    [Fact]
    public void ComputePanchakForDate_Dec13_2026_Is_PanchakFree_With_Upcoming()
    {
        var pk = VedicFestivalResolver.ComputePanchakForDate("2026-12-13");

        Assert.False(pk.IsActive);
        Assert.Equal("Panchak Free", pk.StatusBadge);
        Assert.Equal("2026-12-14", pk.StartDateKey);
        Assert.Equal("Raj Panchak", pk.TypeName);
    }

    [Fact]
    public void ComposePanchang_Dec14_2026_Includes_VivahPanchami_And_RajPanchak_In_Script_Desc_Tags_And_Visuals()
    {
        var panchang = new EcosystemPanchangSignal(
            DateKey: "2026-12-14",
            Location: "Pan-India (IST Reference)",
            Tithi: "Shukla Panchami",
            TithiEndTime: "Until 05:10 PM",
            Nakshatra: "Shravana",
            NakshatraEndTime: "Until 11:20 AM",
            Yoga: "Harshana",
            Karana: "Bava",
            Vaara: "Somavara (Monday)",
            Paksha: "Shukla Paksha",
            MonthPurnimanta: "Margashirsha",
            VikramSamvat: "2083 (Kalayukta)",
            Sunrise: "07:05 AM",
            Sunset: "05:26 PM",
            AbhijitMuhurat: "11:55 AM - 12:36 PM",
            BrahmaMuhurat: "05:16 AM - 06:10 AM",
            AmritKaal: "01:45 PM - 03:20 PM",
            RahuKaal: "08:23 AM - 09:40 AM",
            DailySanskritSutra: null,
            DailySutraMeaning: null);

        var festivals = new List<EcosystemFestivalSignal>
        {
            new(
                Id: "dyn-vivah-panchami-2026",
                NameHindi: "विवाह पंचमी",
                NameEnglish: "Vivah Panchami",
                DateKey: "2026-12-14",
                Tithi: "Margashirsha Shukla Panchami",
                MonthVedic: "Margashirsha",
                Description: "Celestial wedding of Shri Rama and Mata Sita.",
                RitualsAndPujaVidhi: "Ramcharitmanas Balakanda paath.",
                FastingRules: "Devotional sattvic observance.",
                IsMajorFestival: true,
                Category: "Major")
        };

        var snapshot = new EcosystemSignalsSnapshot(
            DateKey: "2026-12-14",
            Location: "Pan-India (IST Reference)",
            Panchang: panchang,
            UpcomingFestivals: festivals,
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);

        var rule = new AutomationRule
        {
            UserId = "test-user",
            Name = "Daily Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            Language = "hi",
            VideoFormat = AutomationVideoFormat.Vertical,
            EnableCharacterDialogue = false
        };

        var results = AutomationContentComposer.ComposeForRule(
            rule,
            snapshot,
            SampleEcosystem());

        var item = Assert.Single(results);
        Assert.Contains("विवाह पंचमी", item.Title);
        Assert.Contains("विवाह पंचमी", item.Script);
        Assert.Contains("राज पंचक", item.Script);
        Assert.Contains("🪔 विशेष व्रत / पर्व: विवाह पंचमी", item.Description);
        Assert.Contains("महत्व:", item.Description);
        Assert.Contains("⚠️ पंचक स्थिति: राज पंचक", item.Description);
        Assert.Contains("प्रारंभ (Begins):", item.Description);
        Assert.Contains("समाप्ति (Ends):", item.Description);
        Assert.Contains("मार्गदर्शन:", item.Description);
        Assert.Contains("Panchak Dates & Timings", item.Description);
        Assert.Contains("#Panchak", item.Description);
        Assert.Contains(item.Tags, t => t.Equals("Panchak", StringComparison.OrdinalIgnoreCase));
        Assert.Contains(item.Tags, t => t.Equals("Raj Panchak", StringComparison.OrdinalIgnoreCase));
        Assert.Contains("विवाह पंचमी", item.AiVideoPrompt);
        Assert.Contains("राज पंचक", item.AiVideoPrompt);
        Assert.Contains("विवाह पंचमी", item.SourceSummary);
        Assert.Contains("राज पंचक", item.SourceSummary);
    }

    [Fact]
    public void ComposePanchang_Dec13_2026_Explicitly_Reports_PanchakFree()
    {
        var panchang = new EcosystemPanchangSignal(
            DateKey: "2026-12-13",
            Location: "Pan-India (IST Reference)",
            Tithi: "Shukla Chaturthi",
            TithiEndTime: "Until 06:00 PM",
            Nakshatra: "Uttara Ashadha",
            NakshatraEndTime: "Until 12:15 PM",
            Yoga: "Vriddhi",
            Karana: "Vanija",
            Vaara: "Ravivara (Sunday)",
            Paksha: "Shukla Paksha",
            MonthPurnimanta: "Margashirsha",
            VikramSamvat: "2083 (Kalayukta)",
            Sunrise: "07:05 AM",
            Sunset: "05:26 PM",
            AbhijitMuhurat: "11:54 AM - 12:35 PM",
            BrahmaMuhurat: "05:16 AM - 06:10 AM",
            AmritKaal: "01:40 PM - 03:15 PM",
            RahuKaal: "04:08 PM - 05:26 PM",
            DailySanskritSutra: null,
            DailySutraMeaning: null);

        var snapshot = new EcosystemSignalsSnapshot(
            DateKey: "2026-12-13",
            Location: "Pan-India (IST Reference)",
            Panchang: panchang,
            UpcomingFestivals: [],
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);

        var rule = new AutomationRule
        {
            UserId = "test-user",
            Name = "Daily Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            Language = "hi",
            VideoFormat = AutomationVideoFormat.Vertical,
            EnableCharacterDialogue = false
        };

        var results = AutomationContentComposer.ComposeForRule(
            rule,
            snapshot,
            SampleEcosystem());

        var item = Assert.Single(results);
        Assert.Contains("आज पंचक नहीं है", item.Script);
        Assert.Contains("✅ पंचक स्थिति:", item.Description);
        Assert.Contains("आगामी पंचक (राज पंचक):", item.Description);
    }
}
