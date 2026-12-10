using AnimStudio.Application.Automation;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Automation;

namespace AnimStudio.Application.Tests.Automation;

public class AutomationContentComposerTests
{
    private static StudioEcosystemConfig SampleEcosystem() => new(
        StudioTitle: "AnimStudio AI",
        StudioTagline: "AI Shorts & Stories",
        CreatorName: "Creator",
        CreatorPortfolioUrl: "https://example.com",
        LegalUpdatedDate: "2026-11-14",
        CopyrightNotice: "Copyright",
        AdminUrl: "https://admin.example.com",
        IdpUrl: "https://id.example.com",
        StudioUrl: "https://studio.example.com",
        DefaultChannelKey: "ch-devo",
        EngineName: "AnimStudio Engine",
        VisualsCredit: null,
        DefaultBranding: new ChannelBranding(),
        Websites:
        [
            new EcosystemWebsiteItem("panchang", "Hindu Panchang", "Panchang", "Daily Vedic Calendar", "https://panchang.example.com", null, null, null, null, true, 1),
            new EcosystemWebsiteItem("studio", "AnimStudio AI", "Studio", "AI Video Maker", "https://studio.example.com", null, null, null, null, false, 2),
            new EcosystemWebsiteItem("pratiyogita", "Pratiyogita Hub", "Pratiyogita", "Competitions", "https://pratiyogita.example.com", null, null, null, null, false, 3),
            new EcosystemWebsiteItem("blog", "Content Blog", "Blog", "Articles", "https://blog.example.com", null, null, null, null, false, 4),
            new EcosystemWebsiteItem("social", "SocialPulse", "SocialPulse", "Analytics", "https://social.example.com", null, null, null, null, false, 5)
        ],
        Channels:
        [
            new EcosystemChannelItem(
                Key: "ch-devo",
                Name: "Devotional Channel",
                Handle: "@devotionaltest",
                Platform: "YouTube",
                ChannelId: "UC_DEVO_TEST",
                Url: "https://youtube.com/@devotionaltest",
                Niche: "Hindu Panchang & Bhakti",
                Tagline: "Daily Vedic Wisdom",
                Description: null,
                EngineName: null,
                VisualsCredit: null,
                Hashtags: ["SanatanDharma", "Bhakti"],
                Tags: ["Panchang", "Vedic"],
                RetiredHandles: [],
                RetiredUrls: [],
                IsPrimary: true,
                SortOrder: 1),
            new EcosystemChannelItem(
                Key: "ch-world",
                Name: "World & History Channel",
                Handle: "@worldhistorytest",
                Platform: "YouTube",
                ChannelId: "UC_WORLD_TEST",
                Url: "https://youtube.com/@worldhistorytest",
                Niche: "World History & Learning",
                Tagline: "On This Day",
                Description: null,
                EngineName: null,
                VisualsCredit: null,
                Hashtags: ["WorldHistory"],
                Tags: ["Itihaas", "GK"],
                RetiredHandles: [],
                RetiredUrls: [],
                IsPrimary: false,
                SortOrder: 2)
        ],
        SocialLinks: [],
        RetiredChannelUrls: [],
        RetiredChannelNames: [],
        SyncedFromCentral: true,
        LastSyncedAt: DateTimeOffset.UtcNow);

    private static EcosystemSignalsSnapshot SampleSignals(string dateKey = "2026-11-14") => new(
        DateKey: dateKey,
        Location: "New Delhi, India",
        Panchang: new EcosystemPanchangSignal(
            DateKey: dateKey,
            Location: "New Delhi, India",
            Tithi: "Shukla Panchami",
            TithiEndTime: "04:15 PM",
            Nakshatra: "Rohini",
            NakshatraEndTime: "07:45 PM",
            Yoga: "Siddha",
            Karana: "Bava",
            Vaara: "Shanivara",
            Paksha: "Shukla Paksha",
            MonthPurnimanta: "Margashirsha",
            VikramSamvat: "2083",
            Sunrise: "06:42 AM",
            Sunset: "05:29 PM",
            AbhijitMuhurat: "11:44 AM - 12:28 PM",
            BrahmaMuhurat: "05:06 AM - 05:54 AM",
            AmritKaal: "08:10 AM - 09:42 AM",
            RahuKaal: "09:20 AM - 10:42 AM",
            DailySanskritSutra: "सत्यमेव जयते",
            DailySutraMeaning: "Truth alone triumphs."),
        UpcomingFestivals:
        [
            new EcosystemFestivalSignal("f1", "छठ पूजा", "Chhath Puja", dateKey, "Shukla Shashthi", "Kartika", "Sun worship festival.", "Arghya at sunset", "Nirjala", true, "Vrat"),
            new EcosystemFestivalSignal("f2", "देव दीपावली", "Dev Deepawali", "2026-11-20", "Purnima", "Kartika", "Festival of lights in Kashi.", null, null, true, "Festival")
        ],
        DailyKatha: new EcosystemDailyKathaSignal(
            Id: "k1",
            Title: "Savitr & Surya Upasana",
            DeityOrSage: "Bhagwan Surya",
            StorySummary: "Offering morning Arghya builds steadiness and discipline.",
            MoralTeaching: "Consistency illuminates even the hardest path.",
            SanskritMantra: "ॐ घृणि सूर्याय नमः"),
        HistoricalIncidents:
        [
            new EcosystemHistoricalSignal("h1", dateKey, 1922, "BBC Begins Daily Radio Broadcast", "Media & World", "The British Broadcasting Company begins regular daily transmissions.", "Marked a turning point in global mass communication."),
            new EcosystemHistoricalSignal("h2", dateKey, 1889, "Historic Birth Anniversary", "India History", "Key milestone in modern Indian history.", null)
        ],
        Competitions:
        [
            new EcosystemCompetitionSignal("c1", "Sanskriti Quiz 2026", "Culture & GK", "Active", "Certificates & Featured Hall of Fame", "2026-11-30", null)
        ],
        FunnelCampaigns:
        [
            new EcosystemFunnelCampaignSignal("fc1", "panchang-daily", "Daily Panchang Web", "youtube", "https://panchang.example.com/daily", "Check Panchang")
        ],
        Warnings: [],
        FetchedAtUtc: DateTimeOffset.UtcNow);

    [Fact]
    public void ComposeForRule_PanchangHindi_EmbedsMuhuratAndTrackedWebsiteLinks()
    {
        var rule = new AutomationRule
        {
            Id = "ar_panchang",
            Name = "Daily Morning Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = "UC_DEVO_TEST",
            TargetChannelHandle = "@devotionaltest",
            Language = "hi",
            IncludePinnedComment = true
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, SampleSignals(), SampleEcosystem());

        var item = Assert.Single(composed);
        Assert.Equal("panchang:2026-11-14", item.SourceItemKey);
        Assert.True(item.Title.Length <= 95);
        Assert.Contains("छठ पूजा", item.Title);
        Assert.Contains("14 November 2026", item.Title);
        Assert.Contains("Aaj Ka Panchang", item.Title);
        Assert.Contains("शुक्ल पंचमी", item.Script);
        Assert.Contains("11:44 AM - 12:28 PM", item.Script);
        Assert.Contains("09:20 AM - 10:42 AM", item.Script);
        Assert.Contains("9:16 vertical short reel", item.AiVideoPrompt);
        Assert.Contains("utm_source=youtube&utm_medium=automation&utm_campaign=auto_hindupanchang_20261114&utm_content=devotionaltest", item.PrimaryDestinationUrl);
        Assert.NotNull(item.PinnedComment);
        Assert.Contains("https://panchang.example.com", item.Description);
        Assert.Contains("https://social.example.com", item.Description);
        Assert.Contains("@devotionaltest", item.Description);
        Assert.Contains("14 november 2026 ka panchang", item.Tags);
        Assert.Contains("aaj ka choghadiya", item.Tags);
        Assert.InRange(item.Tags.Count, 5, 26);
    }

    [Fact]
    public void ComposeForRule_PanchangHindi_IncludesBhaumvatiAmavasyaChoghadiyaDishaShoolSocialLinksAndCleanWednesdayHandling()
    {
        var eco = SampleEcosystem() with
        {
            Channels =
            [
                SampleEcosystem().Channels[0] with
                {
                    Tags = ["Omkar Shiv Bhakti", "ai", "dotnet", "tech", "keshavsinghworld"]
                }
            ]
        };

        var dec8Signals = new EcosystemSignalsSnapshot(
            DateKey: "2026-12-08",
            Location: "India (IST)",
            Panchang: new EcosystemPanchangSignal(
                DateKey: "2026-12-08",
                Location: "India (IST)",
                Tithi: "Krishna Amavasya",
                TithiEndTime: "Until 06:22 AM (+1d)",
                Nakshatra: "Anuradha",
                NakshatraEndTime: "Until 06:16 PM",
                Yoga: "Sukarma",
                Karana: "Chatushpada",
                Vaara: "Mangalavara (Tuesday)",
                Paksha: "Krishna Paksha",
                MonthPurnimanta: "Margashirsha",
                VikramSamvat: "2083 (Raudra)",
                Sunrise: "07:01 AM",
                Sunset: "05:24 PM",
                AbhijitMuhurat: "11:52 AM - 12:34 PM",
                BrahmaMuhurat: "05:12 AM - 06:07 AM",
                AmritKaal: "06:48 AM - 08:34 AM",
                RahuKaal: "02:49 PM - 04:07 PM",
                DailySanskritSutra: "सत्यमेव जयते",
                DailySutraMeaning: "Truth alone triumphs.",
                NextTithi: "Shukla Pratipada",
                NextNakshatra: "Jyeshtha",
                MoonSign: "Vrischika (Scorpio)",
                Yamaganda: "09:37 AM - 10:55 AM",
                GulikaKaal: "12:13 PM - 01:31 PM",
                DishaShool: "North (Avoid northward journey)",
                VijayaMuhurat: "01:57 PM - 02:38 PM",
                DayChoghadiya:
                [
                    new EcosystemChoghadiyaPeriod("Labh (Profit / Start)", "Shubh", "10:55 AM - 12:13 PM"),
                    new EcosystemChoghadiyaPeriod("Amrit (Nectar / Best)", "Shubh", "12:13 PM - 01:31 PM"),
                    new EcosystemChoghadiyaPeriod("Shubh (Auspicious)", "Shubh", "02:49 PM - 04:07 PM")
                ]),
            UpcomingFestivals: [],
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);

        var rule = new AutomationRule
        {
            Id = "ar_panchang_dec8",
            Name = "Daily Morning Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = "UC_DEVO_TEST",
            TargetChannelHandle = "@devotionaltest",
            Language = "hi",
            IncludePinnedComment = true,
            FunnelWebsiteKeys = ["panchang", "studio"]
        };

        var dec8 = Assert.Single(AutomationContentComposer.ComposeForRule(rule, dec8Signals, eco));
        Assert.Contains("8 December 2026", dec8.Title);
        Assert.Contains("मंगलवार", dec8.Title);
        Assert.Contains("भौमवती अमावस्या", dec8.Title);
        Assert.Contains("चौघड़िया", dec8.Title);
        Assert.Contains("अमृत चौघड़िया 12:13 PM - 01:31 PM", dec8.Script);
        Assert.Contains("उत्तर दिशा में दिशा शूल", dec8.Script);
        Assert.Contains("https://social.example.com", dec8.Description);
        Assert.Contains("https://panchang.example.com", dec8.Description);
        Assert.Contains("8 december 2026 ka panchang", dec8.Tags);
        Assert.Contains("8 december ko kya tithi hai", dec8.Tags);
        Assert.Contains("Bhaumvati Amavasya", dec8.Tags);
        Assert.DoesNotContain("dotnet", dec8.Tags);
        Assert.DoesNotContain("ai", dec8.Tags);
        Assert.DoesNotContain("tech", dec8.Tags);
        Assert.DoesNotContain("keshavsinghworld", dec8.Tags);
        Assert.Contains("#8December2026", dec8.Description);
        Assert.Contains("#AajKaChoghadiya", dec8.Description);

        // Wednesday with AbhijitMuhurat = "None (Avoided on Wednesday)" must NEVER leak English "None" into Hindi speech
        var dec9Signals = dec8Signals with
        {
            DateKey = "2026-12-09",
            Panchang = dec8Signals.Panchang! with
            {
                DateKey = "2026-12-09",
                Vaara = "Budhavara (Wednesday)",
                Tithi = "Shukla Pratipada",
                AbhijitMuhurat = "None (Avoided on Wednesday)",
                AmritKaal = "11:13 AM - 01:00 PM",
                VijayaMuhurat = "01:57 PM - 02:39 PM"
            }
        };

        var dec9 = Assert.Single(AutomationContentComposer.ComposeForRule(rule, dec9Signals, eco));
        Assert.Contains("9 December 2026", dec9.Title);
        Assert.Contains("बुधवार", dec9.Title);
        Assert.DoesNotContain("None", dec9.Script, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Avoided", dec9.Script, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("अभिजीत मुहूर्त नहीं है", dec9.Script);
        Assert.Contains("11:13 AM - 01:00 PM", dec9.Script);
    }

    [Fact]
    public void ComposeForRule_PanchangHindi_MergesPredefinedTagsEnforces500CharCapAndIncludesBilingualSearchTopics()
    {
        var rule = new AutomationRule
        {
            Id = "ar_panchang_predef",
            Name = "Daily Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = "UC_DEVO_TEST",
            TargetChannelHandle = "@devotionaltest",
            Language = "hi",
            IncludePinnedComment = true,
            FunnelWebsiteKeys = ["panchang", "social", "hub", "studio"]
        };

        var customPredefined = new[]
        {
            "Omkar Shiv Bhakti Panchang",
            "Kal Ka Panchang 2026",
            "Aaj Ka Shubh Muhurat",
            "dotnet",           // polluted -> must be stripped
            "KeshavSinghWorld", // polluted -> must be stripped
            "Aaj Ka Panchang"   // duplicate -> must be deduped
        };

        var item = Assert.Single(AutomationContentComposer.ComposeForRule(
            rule, SampleSignals("2026-12-11"), SampleEcosystem(), predefinedPanchangTags: customPredefined));

        // Predefined tags merged cleanly, polluted ones stripped, total length strictly <= 500 chars
        Assert.Contains("Omkar Shiv Bhakti Panchang", item.Tags);
        Assert.Contains("Kal Ka Panchang 2026", item.Tags);
        Assert.DoesNotContain("dotnet", item.Tags);
        Assert.DoesNotContain("KeshavSinghWorld", item.Tags);
        Assert.True(AnimStudio.Application.Publishing.YouTubePublishValidator.TagsLength(item.Tags)
            <= AnimStudio.Application.Publishing.YouTubePublishValidator.MaxTagsLength);

        // Enriched YouTube description includes evening-before + morning search terms & <= 4 URLs
        Assert.Contains("आज का पंचांग / कल का पंचांग", item.Description);
        Assert.Contains("Aaj Ka Panchang & Kal Ka Panchang", item.Description);
        Assert.Contains("Shubh Muhurat & Choghadiya", item.Description);
        Assert.Contains("Rahu Kaal & Disha Shool", item.Description);
        var urlMatches = System.Text.RegularExpressions.Regex.Matches(item.Description, @"https?://\S+");
        Assert.True(urlMatches.Count <= 4, $"Expected <= 4 URLs in YouTube description, found {urlMatches.Count}");
    }

    [Fact]
    public void ComposeForRule_AajKaItihaasEnglish_RoutesMultiSiteFunnelLinksAndWideFormat()
    {
        var rule = new AutomationRule
        {
            Id = "ar_history",
            Name = "On This Day Documentary",
            SourceType = AutomationSourceType.AajKaItihaas,
            VideoFormat = AutomationVideoFormat.Wide,
            TargetChannelId = "UC_WORLD_TEST",
            TargetChannelHandle = "@worldhistorytest",
            Language = "en",
            IncludePinnedComment = true
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, SampleSignals(), SampleEcosystem());

        var item = Assert.Single(composed);
        Assert.Contains("1922", item.Title);
        Assert.Contains("BBC Begins Daily Radio Broadcast", item.Title);
        Assert.Contains("16:9 widescreen cinematic", item.AiVideoPrompt);
        Assert.Contains("Why it shaped today", item.Script);
        Assert.Contains(item.TrackedLinks, l => l.Key == "panchang");
        Assert.Contains(item.TrackedLinks, l => l.Key == "pratiyogita");
        Assert.Contains(item.TrackedLinks, l => l.Key == "blog");
    }

    [Fact]
    public void ComposeForRule_Festivals_HonorsFestivalLeadDaysWindow()
    {
        var rule = new AutomationRule
        {
            Id = "ar_fest",
            Name = "Upcoming Hindu Festivals",
            SourceType = AutomationSourceType.HinduFestival,
            FestivalLeadDays = 1,
            Language = "hi"
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, SampleSignals("2026-11-14"), SampleEcosystem());

        var item = Assert.Single(composed);
        Assert.Contains("Chhath Puja", item.SourceTitle);
        Assert.DoesNotContain(composed, c => c.SourceTitle.Contains("Dev Deepawali"));
    }

    [Fact]
    public void ComposeForRule_DailyKatha_IncludesDeityMantraAndFunnel()
    {
        var rule = new AutomationRule
        {
            Id = "ar_katha",
            Name = "Evening Katha",
            SourceType = AutomationSourceType.DailyKatha,
            Language = "en",
            FunnelWebsiteKeys = ["panchang", "social"]
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, SampleSignals(), SampleEcosystem());

        var item = Assert.Single(composed);
        Assert.Contains("Bhagwan Surya", item.Title);
        Assert.Contains("ॐ घृणि सूर्याय नमः", item.Script);
        Assert.Contains(item.TrackedLinks, l => l.Key == "social");
    }

    [Theory]
    [InlineData("https://keshav-hindu-panchang.onrender.com/api/", true, "https://keshav-hindu-panchang.onrender.com")]
    [InlineData("http://localhost:5050/api", true, "http://localhost:5050")]
    [InlineData("http://127.0.0.1:8080", true, "http://127.0.0.1:8080")]
    [InlineData("http://insecure-remote.example.com", false, null)]
    [InlineData("javascript:alert(1)", false, null)]
    public void IsSafeEndpoint_AcceptsHttpsAndLoopbackRejectsInsecureRemote(string input, bool expectedOk, string? expectedNorm)
    {
        var ok = EcosystemSignalsClient.IsSafeEndpoint(input, out var normalized);
        Assert.Equal(expectedOk, ok);
        Assert.Equal(expectedNorm, normalized);
    }

    [Fact]
    public void ComposeForRule_DailyKathaHindi_TranslatesEnglishFeedToFullHindiCharacterDialogueWithoutFocusLeak()
    {
        var signals = new EcosystemSignalsSnapshot(
            DateKey: "2026-11-15",
            Location: "New Delhi, India",
            Panchang: null,
            UpcomingFestivals: [],
            DailyKatha: new EcosystemDailyKathaSignal(
                "dhruva-1",
                "Faith and Focus: Dhruva's Tapasya",
                "Bhakta Dhruva & Narada Muni",
                "Focus: Young Dhruva performed unwavering meditation guided by Guru Narada Muni's 'Om Namo Bhagavate Vasudevaya' mantra, earning eternal radiance as the Pole Star.",
                "Moral: Pure devotion and resolute focus overcome every obstacle.",
                "ॐ नमो भगवते वासुदेवाय"),
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTime.UtcNow);

        var rule = new AutomationRule
        {
            Id = "ar_katha_hi",
            Name = "Evening Katha",
            SourceType = AutomationSourceType.DailyKatha,
            Language = "hi",
            EnableCharacterDialogue = true,
            FunnelWebsiteKeys = ["panchang", "studio"]
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, signals, SampleEcosystem());
        var item = Assert.Single(composed);

        Assert.DoesNotContain("Faith and Focus", item.Title);
        Assert.DoesNotContain("Focus:", item.Script);
        Assert.Contains("[भक्त ध्रुव]:", item.Script);
        Assert.Contains("[देवर्षि नारद मुनि]:", item.Script);
        Assert.False(AutomationContentComposer.IsMostlyLatin(item.Script));

        var upgraded = AutomationContentComposer.TryUpgradeLegacyPostToHindiDialogue(
            AutomationSourceType.DailyKatha,
            "hi",
            "Faith and Focus: Dhruva's Tapasya | Bhakta Dhruva & Narada Muni की कथा",
            "Focus: Young Dhruva performed unwavering meditation.",
            "2026-11-15",
            "https://panchang.example.com",
            null,
            null);
        Assert.NotNull(upgraded);
        Assert.Contains("[भक्त ध्रुव]:", upgraded!.Value.Script);
        Assert.DoesNotContain("Focus:", upgraded.Value.Script);
    }

    [Fact]
    public void ComposeForRule_FunnyComedyHindi_IncludesRichBilingualMjoSeoTags()
    {
        var signals = new EcosystemSignalsSnapshot(
            DateKey: "2026-11-21",
            Location: "Kanpur, India",
            Panchang: null,
            UpcomingFestivals: [],
            DailyKatha: null,
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTime.UtcNow);

        var rule = new AutomationRule
        {
            Id = "ar_comedy_hi",
            Name = "MJO Comedy",
            SourceType = AutomationSourceType.FunnyComedy,
            ComedyStyle = AnimStudio.Domain.Stories.ComedyToneStyle.DesiKhadiSitcom,
            Language = "hi",
            EnableCharacterDialogue = true
        };

        var composed = AutomationContentComposer.ComposeForRule(rule, signals, SampleEcosystem());
        var item = Assert.Single(composed);
        Assert.True(item.Tags.Count >= 18, $"Expected >=18 MJO SEO tags, got {item.Tags.Count}");
        Assert.Contains("Make Joke Of Style", item.Tags);
        Assert.Contains("Hindi Comedy Video", item.Tags);
        Assert.DoesNotContain("utm_source", item.Description, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("utm_source", item.PinnedComment ?? string.Empty, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("https://studio.example.com", item.Description, StringComparison.Ordinal);
        Assert.Contains("https://pratiyogita.example.com", item.Description, StringComparison.Ordinal);
        Assert.Contains("https://social.example.com", item.Description, StringComparison.Ordinal);
    }

    [Fact]
    public void ComposeForRule_PanchangAndMarkandeya_PanIndiaNoDelhiAndMultiSceneTransitions()
    {
        var rule = new AutomationRule
        {
            Id = "ar_panchang_panindia",
            Name = "Pan-India Daily Panchang",
            SourceType = AutomationSourceType.HinduPanchang,
            VideoFormat = AutomationVideoFormat.Vertical,
            Language = "hi",
            EnableCharacterDialogue = true,
            FunnelWebsiteKeys = ["panchang"]
        };

        var panchang = Assert.Single(AutomationContentComposer.ComposeForRule(rule, SampleSignals("2026-11-22"), SampleEcosystem()));
        Assert.DoesNotContain("New Delhi", panchang.Script, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("नई दिल्ली", panchang.Script, StringComparison.Ordinal);
        Assert.DoesNotContain("दिल्ली", panchang.Script, StringComparison.Ordinal);
        Assert.DoesNotContain("New Delhi", panchang.Description, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("भारतीय मानक समय", panchang.Script, StringComparison.Ordinal);
        Assert.Contains("मुंबई", panchang.Script, StringComparison.Ordinal);
        Assert.Contains("[SCENE]:", panchang.Script, StringComparison.Ordinal);

        var kathaSignals = new EcosystemSignalsSnapshot(
            DateKey: "2026-11-22",
            Location: "India (IST)",
            Panchang: null,
            UpcomingFestivals: [],
            DailyKatha: new EcosystemDailyKathaSignal(
                "mk1",
                "Faith and Mortality: Markandeya's Prayer",
                "Markandeya Rishi and Bhagwan Shiv",
                "Young Markandeya worshipped the Shivlinga with unwavering faith and overcame destiny when Mahadev appeared.",
                "True devotion transcends fear.",
                "ॐ नमः शिवाय"),
            HistoricalIncidents: [],
            Competitions: [],
            FunnelCampaigns: [],
            Warnings: [],
            FetchedAtUtc: DateTimeOffset.UtcNow);
        var kathaRule = new AutomationRule
        {
            Id = "ar_katha_mk",
            Name = "Markandeya Full Story",
            SourceType = AutomationSourceType.DailyKatha,
            VideoFormat = AutomationVideoFormat.Wide,
            Language = "hi",
            EnableCharacterDialogue = true
        };
        var katha = Assert.Single(AutomationContentComposer.ComposeForRule(kathaRule, kathaSignals, SampleEcosystem()));
        Assert.Contains("[SCENE]:", katha.Script, StringComparison.Ordinal);
        Assert.Contains("[भगवान शिव]:", katha.Script, StringComparison.Ordinal);
        Assert.Contains("[बालक मार्कण्डेय]:", katha.Script, StringComparison.Ordinal);
    }
}
