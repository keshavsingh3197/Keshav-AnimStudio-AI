using System.Text.RegularExpressions;
using AnimStudio.Application.Automation;
using AnimStudio.Domain.Automation;
using Xunit;

namespace AnimStudio.Application.Tests.Automation;

public sealed class RemakeScriptPlannerTests
{
    [Fact]
    public void ComputeNextPeakSeoSlots_BeforeCutoff_PicksSameDayEveningIst()
    {
        // 2026-12-08 08:00 UTC = 1:30 PM IST -> today 6:00 PM IST (12:30 UTC) + Short 7:30 PM IST (14:00 UTC)
        var nowUtc = new DateTime(2026, 12, 8, 8, 0, 0, DateTimeKind.Utc);

        var (fullUtc, shortUtc) = RemakeScriptPlanner.ComputeNextPeakSeoSlots(nowUtc);

        Assert.Equal(new DateTime(2026, 12, 8, 12, 30, 0, DateTimeKind.Utc), fullUtc);
        Assert.Equal(new DateTime(2026, 12, 8, 14, 0, 0, DateTimeKind.Utc), shortUtc);
    }

    [Fact]
    public void ComputeNextPeakSeoSlots_WithinCutoffOrAfter6PmIst_RollsToNextDay()
    {
        // 2026-12-08 12:15 UTC = 5:45 PM IST (within 30-min guard before 6:00 PM IST) -> tomorrow 6:00 PM IST
        var nowUtc = new DateTime(2026, 12, 8, 12, 15, 0, DateTimeKind.Utc);

        var (fullUtc, shortUtc) = RemakeScriptPlanner.ComputeNextPeakSeoSlots(nowUtc);

        Assert.Equal(new DateTime(2026, 12, 9, 12, 30, 0, DateTimeKind.Utc), fullUtc);
        Assert.Equal(new DateTime(2026, 12, 9, 14, 0, 0, DateTimeKind.Utc), shortUtc);
    }

    [Fact]
    public void ApplyPlan_WithValidAiJson_PopulatesFullBlueprintAndEnforcesYouTubePolicyLimits()
    {
        var job = new RemakeDeliveryJob
        {
            TargetChannelId = "UCVP_DbP7xIOc_LFQTqaLbyg",
            TargetChannelTitle = "KeshavSinghWorld",
            TargetChannelHandle = "@keshavsinghworld",
            BrandLabel = "KESHAVSINGHWORLD",
            Language = "hi"
        };

        var input = new RemakePlanInput(
            SourceTitle: "15 YouTube Settings You Must Change",
            SourceAuthor: "Reference Creator",
            SourceTranscript: "Change channel keywords, enable two step verification, set not made for kids.",
            CustomContentPrompt: null,
            StyleNotes: "Fast Hinglish creator guide",
            Language: "hi",
            TargetChannelTitle: "KeshavSinghWorld",
            TargetChannelHandle: "@keshavsinghworld",
            BrandLabel: "KESHAVSINGHWORLD");

        const string aiJson = """
        ```json
        {
          "title": "15 YouTube Settings Jo Aapka Channel Grow Karengi (2026 Guide)",
          "shortTitle": "Ye 3 YouTube Settings Abhi Fix Karo!",
          "tags": ["youtube settings 2026", "youtube growth hindi", "youtube studio tips", "channel settings"],
          "hashtags": ["#YouTubeTips", "#YouTubeGrowth", "#CreatorTips"],
          "pinnedComment": "Aapne kitni settings fix ki? Score comment karo!",
          "thumbnail": {
            "topHeadline": "FIX THESE SETTINGS!",
            "highlightBadge": "15 SETTINGS",
            "leftMetric": "56 VIEWS",
            "leftSubline": "Wrong Defaults",
            "rightMetric": "100K+",
            "rightSubline": "Growth Mode",
            "footerTag": "STEP-BY-STEP 2026"
          },
          "fullScenes": [
            {
              "number": 0,
              "actLabel": "THE HOOK",
              "breadcrumb": "Intro › Overview",
              "chapterTitle": "Intro & Hidden View Killers",
              "title": "Hidden Settings Killing Reach",
              "subtitle": "Fix these defaults today",
              "theme": "hero_hook",
              "visualKind": "hook_chart",
              "panelTitle": "Channel Audit",
              "points": ["Fix country & keywords", "Check audience toggle"],
              "narration": "Aaj hum un critical YouTube Studio settings ko dekhenge jo har naye creator ko fix karni chahiye."
            },
            {
              "number": 1,
              "actLabel": "STEP #1",
              "breadcrumb": "Settings › Channel",
              "chapterTitle": "Country & Channel Keywords",
              "title": "Set Country & Real Keywords",
              "subtitle": "Guide the algorithm cleanly",
              "theme": "light_studio",
              "visualKind": "checklist_card",
              "panelTitle": "Basic Info",
              "points": ["Select India", "Add 8-12 niche keywords"],
              "narration": "Sabse pehle YouTube Studio me Basic Info kholo, country select karo aur 8 se 12 clean niche keywords add karo."
            },
            {
              "number": 2,
              "actLabel": "FINALE",
              "breadcrumb": "Audit › Growth",
              "chapterTitle": "Run Free Audit & Next Steps",
              "title": "Audit Your Channel Now",
              "subtitle": "Check every setting in 60 seconds",
              "theme": "hero_growth",
              "visualKind": "outro_cta",
              "panelTitle": "Growth Ready",
              "points": ["Save all changes", "Check Social Advisor"],
              "narration": "Saari settings save karo aur niche description me diye link se apna free channel audit zaroor check karo."
            }
          ],
          "fakeMyths": [
            { "number": 1, "claim": "Special tags double views", "verdict": "Title + retention drive discovery." }
          ],
          "shortBeats": [
            {
              "badge": "STOP SCROLLING",
              "headline": "3 YouTube Mistakes",
              "subline": "Fix in 45 seconds",
              "accentHex": "#EF4444",
              "pathLabel": "YouTube Studio",
              "wrongLabel": "Wrong",
              "wrongValue": "Made for Kids ON",
              "rightLabel": "Right",
              "rightValue": "Not Made for Kids",
              "narration": "Agar aapke views 50 pe ruk jaate hain toh ye teen YouTube settings abhi check karo."
            },
            {
              "badge": "FIX #1",
              "headline": "Audience Setting",
              "subline": "Unlock comments & notifications",
              "accentHex": "#22C55E",
              "pathLabel": "Settings › Advanced",
              "wrongLabel": "Default",
              "wrongValue": "Kids Flag ON",
              "rightLabel": "Fix",
              "rightValue": "No, Not for Kids",
              "narration": "Pehla fix hai Audience tab me No, Not Made for Kids select karna."
            },
            {
              "badge": "WATCH FULL",
              "headline": "Full 15-Step Guide",
              "subline": "Link in description",
              "accentHex": "#3B82F6",
              "pathLabel": "@keshavsinghworld",
              "wrongLabel": "Guessing",
              "wrongValue": "Wasted uploads",
              "rightLabel": "Action",
              "rightValue": "Watch full video",
              "narration": "Poora 15 settings checklist dekhne ke liye channel par full video zaroor dekho."
            }
          ],
          "communityPack": {
            "postText": "Aapke channel par kaunsi setting galat thi?",
            "pollOptions": ["Keywords empty", "Audience toggle", "2-Step off", "All clean!"],
            "cardHeadline": "15 STUDIO SETTINGS",
            "cardSubheadline": "Creator Checklist",
            "cardScorePrompt": "Score: ___ / 15",
            "cardHighlights": ["Keywords", "Audience", "Security", "Myths"]
          }
        }
        ```
        """;

        RemakeScriptPlanner.ApplyPlan(job, aiJson, input);

        Assert.True(job.Title.Length is > 10 and <= 100);
        Assert.EndsWith("#Shorts", job.ShortTitle, StringComparison.OrdinalIgnoreCase);
        Assert.True(string.Join(",", job.Tags).Length <= 500);
        Assert.Equal(3, job.FullScenes.Count);
        Assert.Single(job.FakeMyths);
        Assert.Equal(3, job.ShortBeats.Count);
        Assert.Equal("15 SETTINGS", job.ThumbnailCopy.HighlightBadge);
        Assert.Equal(4, job.CommunityPack.PollOptions.Count);
        Assert.Contains("00:00", job.Description);

        // Policy cap: strictly <= 4 URLs in description
        var urlCount = Regex.Matches(job.Description, @"https?://\S+", RegexOptions.IgnoreCase).Count;
        Assert.InRange(urlCount, 1, 4);
    }

    [Fact]
    public void ApplyPlan_WithMalformedOrNullJson_FallsBackCleanlyFromCustomContent()
    {
        var job = new RemakeDeliveryJob
        {
            TargetChannelId = "UC12345",
            TargetChannelTitle = "KeshavSinghWorld",
            TargetChannelHandle = "@keshavsinghworld",
            BrandLabel = "KESHAVSINGHWORLD",
            Language = "en"
        };

        var input = new RemakePlanInput(
            SourceTitle: null,
            SourceAuthor: null,
            SourceTranscript: null,
            CustomContentPrompt: """
            5 AI Productivity Workflows for Solo Developers
            - Automate daily standup notes with local scripts
            - Batch-generate test data before coding UI
            - Use keyboard-first terminal templates for releases
            - Audit performance budgets on every PR
            """,
            StyleNotes: "Crisp developer tutorial",
            Language: "en",
            TargetChannelTitle: "KeshavSinghWorld",
            TargetChannelHandle: "@keshavsinghworld",
            BrandLabel: "KESHAVSINGHWORLD");

        RemakeScriptPlanner.ApplyPlan(job, "{ not valid json", input);

        Assert.NotEmpty(job.Title);
        Assert.EndsWith("#Shorts", job.ShortTitle, StringComparison.OrdinalIgnoreCase);
        Assert.True(job.FullScenes.Count >= 5);
        Assert.True(job.ShortBeats.Count >= 3);
        Assert.True(job.CommunityPack.PollOptions.Count >= 3);
        Assert.NotEmpty(job.ThumbnailCopy.TopHeadline);
        Assert.Contains("00:00", job.Description);
    }

    [Fact]
    public void RefreshDescriptions_UpdatesTimestampsAndInjectsLiveFullVideoUrlIntoShort()
    {
        var job = new RemakeDeliveryJob
        {
            Title = "Complete Channel Growth Blueprint",
            ShortTitle = "3 Channel Fixes #Shorts",
            TargetChannelTitle = "KeshavSinghWorld",
            TargetChannelHandle = "@keshavsinghworld",
            Language = "hi",
            Hashtags = ["#YouTubeTips", "#CreatorGrowth"],
            FullScenes =
            [
                new RemakeDeliveryScene { Id = "s00", Number = 0, ChapterTitle = "Hook", Title = "Hook", SceneStartSeconds = 0 },
                new RemakeDeliveryScene { Id = "s01", Number = 1, ChapterTitle = "Channel Keywords", Title = "Keywords", SceneStartSeconds = 42 },
                new RemakeDeliveryScene { Id = "s02", Number = 2, ChapterTitle = "Final Audit", Title = "Audit", SceneStartSeconds = 135 }
            ],
            FullYouTubeUrl = "https://youtu.be/MiEWGCNZe-0"
        };

        RemakeScriptPlanner.RefreshDescriptions(job);

        Assert.Contains("00:00 Hook", job.Description);
        Assert.Contains("00:42 Channel Keywords", job.Description);
        Assert.Contains("02:15 Final Audit", job.Description);
        Assert.Contains("https://youtu.be/MiEWGCNZe-0", job.ShortDescription);
    }
}
