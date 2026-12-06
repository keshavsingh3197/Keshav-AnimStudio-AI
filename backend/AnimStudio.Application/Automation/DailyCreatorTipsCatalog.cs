using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

/// <summary>An animated statistic metric card rendered inside Creator Tutorial videos.</summary>
public sealed record CreatorStatItem(
    string Label,
    double Value,
    string Suffix,
    string Subtext,
    double BarRatio,
    string AccentHex);

/// <summary>
/// A guided UI walkthrough step referencing a privacy-masked live YouTube Studio screenshot
/// with spotlight focus coordinates (0..1 fractions of the screenshot), cursor callout, and SFX cue.
/// </summary>
public sealed record CreatorUiStep(
    string Badge,
    string Headline,
    string Subline,
    string ScreenshotFileName,
    double FocusX,
    double FocusY,
    double FocusW,
    double FocusH,
    string CursorLabel,
    string SfxFile);

/// <summary>One daily YouTuber/creator tip episode in the rotating creator growth catalog.</summary>
public sealed record DailyCreatorTipEntry(
    string Slug,
    string HookBadge,
    string Title,
    string Summary,
    string SpokenScript,
    string AiVideoPrompt,
    string AiThumbnailPrompt,
    IReadOnlyList<string> Tags,
    IReadOnlyList<CreatorStatItem> Stats,
    IReadOnlyList<CreatorUiStep> UiSteps,
    string BeforeLabel,
    string BeforeMetric,
    double BeforeRatio,
    string AfterLabel,
    string AfterMetric,
    double AfterRatio,
    string CtaHeadline,
    string CtaSubline);

/// <summary>
/// Curated rotating library of practical YouTuber growth &amp; studio automation episodes targeting KeshavSinghWorld.
/// Starts with Episode 1 ("upload-defaults"): setting YouTube Upload Defaults once so desktop &amp; mobile uploads
/// auto-fill description, tags, visibility, and links while keeping personal email details masked.
/// </summary>
public static class DailyCreatorTipsCatalog
{
    public static readonly IReadOnlyList<DailyCreatorTipEntry> Entries =
    [
        new(
            Slug: "upload-defaults",
            HookBadge: "CREATOR HACK #1 • SAVE 30+ HRS/YR",
            Title: "Stop Retyping YouTube Descriptions! Set Upload Defaults in 45 Seconds",
            Summary: "Configure YouTube Studio Upload Defaults once so every desktop and mobile upload automatically fills your description template, SEO tags, and safe visibility while protecting private account info.",
            SpokenScript: """
                Still typing your YouTube description, hashtags, and video tags from scratch on every single upload?
                Here is how top creators cut upload setup time by eighty-five percent and save over thirty hours a year.
                In fact, one setup works automatically whether you upload from desktop or straight from your mobile phone!
                Open YouTube Studio — with your private email kept hidden — and click Settings in the bottom left menu.
                Next, open Upload Defaults under Basic Info.
                Paste your reusable description template once, including your channel links and niche hashtags, and set Visibility to Unlisted so you can review before going live.
                Then add your core channel tags like YouTube Tips and Shorts, switch to Advanced Settings for Category and Language, and hit Save.
                Want my exact Upload Defaults checklist? Check the link in description and follow KeshavSinghWorld for daily creator tips!
                """,
            AiVideoPrompt: "Sleek modern YouTube creator dashboard dark studio reel (9:16), animated glowing bar statistics (85% less typing, 30+ hrs saved), privacy-masked live YouTube Studio Upload Defaults walkthrough with glowing cursor click highlights, talking founder PIP in bottom-right corner, sharp neon cyan & crimson accents.",
            AiThumbnailPrompt: "High-CTR YouTube creator tutorial poster, bold 'AUTO-FILL YOUTUBE UPLOADS' headline, clean dark studio gradient with YouTube Settings Upload Defaults UI card and cyan glow, 'KeshavSinghWorld' badge, crisp 4K.",
            Tags:
            [
                "YouTube Tips", "YouTube Upload Defaults", "YouTube Studio Tutorial", "Creator Workflow",
                "YouTube Growth", "YouTube Shorts Tips", "Auto Fill Description", "YouTube SEO Tags",
                "Mobile Upload Tips", "KeshavSinghWorld"
            ],
            Stats:
            [
                new("Less Upload Typing", 85, "%", "Auto-filled links, description & tags", 0.85, "#38BDF8"),
                new("Saved Every Year", 30, "+ hrs", "For daily Shorts & long videos", 0.78, "#F43F5E"),
                new("Desktop + Mobile", 100, "%", "Synced automatically across devices", 1.00, "#22C55E")
            ],
            UiSteps:
            [
                new("STEP 1 • STUDIO SETTINGS", "Open YouTube Studio → Settings", "Always keep personal email masked on screen", "step1_studio_settings.png", 0.004, 0.870, 0.146, 0.062, "Click Settings", "break_whoosh.wav"),
                new("STEP 2 • BASIC INFO", "Select Upload Defaults → Basic Info", "Configure your reusable video template once", "step2_upload_defaults_basic.png", 0.175, 0.245, 0.640, 0.640, "Open Upload Defaults", "punch_pop.wav"),
                new("STEP 3 • TEMPLATE & TAGS", "Auto-Fill Description, Unlisted & Tags", "Syncs automatically to mobile & desktop uploads", "step3_upload_defaults_filled.png", 0.365, 0.395, 0.445, 0.460, "Paste Template", "punch_pop.wav"),
                new("STEP 4 • CATEGORY & SAVE", "Set Category & Language → Hit Save", "Category, language & comments lock in permanently", "step4_upload_defaults_advanced.png", 0.365, 0.245, 0.475, 0.695, "Click Save", "bell_sting.wav")
            ],
            BeforeLabel: "Manual Upload",
            BeforeMetric: "5m 00s / video",
            BeforeRatio: 0.92,
            AfterLabel: "With Upload Defaults",
            AfterMetric: "0m 30s / video",
            AfterRatio: 0.18,
            CtaHeadline: "Set Upload Defaults Once — Create Faster Daily!",
            CtaSubline: "Full checklist linked below • Subscribe @KeshavSinghWorld"),
        new(
            Slug: "channel-keywords-seo",
            HookBadge: "CREATOR HACK #2 • CHANNEL DISCOVERY",
            Title: "Boost Suggested Traffic With Hidden YouTube Channel Keywords in 40 Seconds",
            Summary: "Help YouTube classify your niche faster by adding 10 targeted Channel Keywords under Settings -> Channel -> Basic info.",
            SpokenScript: """
                Does YouTube still push your new videos to the wrong audience?
                Creators who dial in exact Channel Keywords see up to forty percent cleaner suggested video matching within thirty days!
                Open YouTube Studio Settings, choose Channel, and scroll to Keywords under Basic Info.
                Skip vague single words and enter eight to twelve specific phrases mixing your topic, format, and niche.
                Save it once so every Short and full video carries clear topical context from hour one.
                Save this tip and follow KeshavSinghWorld for daily creator growth workflows!
                """,
            AiVideoPrompt: "Dark neon creator analytics 9:16 short with animated discovery growth bar chart, YouTube Channel Keywords walkthrough, crisp UI callouts and presenter PIP.",
            AiThumbnailPrompt: "Bold creator SEO poster with 'FIX WRONG AUDIENCE' headline, neon cyan chart arrow and clean YouTube Channel Keywords UI motif.",
            Tags: ["YouTube SEO", "Channel Keywords", "YouTube Algorithm", "YouTube Growth Tips", "Creator Tips", "KeshavSinghWorld"],
            Stats:
            [
                new("Cleaner Topic Match", 40, "%+", "Better suggested & browse feed signals", 0.72, "#38BDF8"),
                new("Setup Effort", 45, " sec", "One-time Studio setting change", 0.45, "#22C55E"),
                new("Recommended Keywords", 12, " tags", "Balanced phrase cluster per channel", 0.85, "#F59E0B")
            ],
            UiSteps:
            [
                new("STEP 1 • SETTINGS", "YouTube Studio → Settings", "Keep account details private on screen", "step1_studio_settings.png", 0.02, 0.72, 0.24, 0.24, "Open Settings", "break_whoosh.wav"),
                new("STEP 2 • BASIC INFO", "Channel → Keywords Phrase Cluster", "Mix format, topic & creator brand terms", "step2_upload_defaults_basic.png", 0.30, 0.25, 0.56, 0.52, "Enter Keywords", "punch_pop.wav")
            ],
            BeforeLabel: "Random Keywords",
            BeforeMetric: "Mixed Feed",
            BeforeRatio: 0.35,
            AfterLabel: "Clustered Phrases",
            AfterMetric: "+40% Relevance",
            AfterRatio: 0.88,
            CtaHeadline: "Help YouTube Find Your Exact Viewers!",
            CtaSubline: "Follow @KeshavSinghWorld for tomorrow's creator workflow"),
        new(
            Slug: "shorts-safe-zone-captions",
            HookBadge: "CREATOR HACK #3 • +32% COMPLETION",
            Title: "Stop Getting Your Shorts Captions Covered by YouTube UI Buttons!",
            Summary: "Place bold readable captions inside the YouTube Shorts safe zone so the Subscribe, Like, and Description overlay never hides your hook.",
            SpokenScript: """
                Is the YouTube Shorts Like and Subscribe overlay covering your subtitles?
                Moving captions above the bottom twenty-five percent safe zone lifts swipe-away retention by up to thirty-two percent!
                Leave the right edge clear for engagement buttons and keep top hooks below the status bar.
                Inside AnimStudio AI, safe-zone ASS subtitles lock every phrase cleanly above the overlay automatically.
                Check the link in description and subscribe to KeshavSinghWorld for daily creator tutorials!
                """,
            AiVideoPrompt: "9:16 vertical Shorts safe-zone wireframe overlay tutorial with animated retention uplift bar, bold dark aesthetic, and talking presenter PIP.",
            AiThumbnailPrompt: "YouTube Shorts safe-zone diagram thumbnail, bold 'STOP HIDING CAPTIONS!' text, crisp glowing cyan safe-zone box, high contrast.",
            Tags: ["YouTube Shorts Tips", "Shorts Captions", "Retention Hack", "Creator Workflow", "Video Editing Tips", "KeshavSinghWorld"],
            Stats:
            [
                new("Completion Lift", 32, "%+", "Readers stay when captions stay legible", 0.76, "#22C55E"),
                new("Bottom Clearance", 25, "%", "Reserved below subtitle baseline", 0.65, "#38BDF8"),
                new("Right Margin", 14, "%", "Clears Like, Comment & Share icons", 0.55, "#F43F5E")
            ],
            UiSteps:
            [
                new("STEP 1 • SAFE ZONE", "Protect Bottom 25% & Right 14%", "Prevent UI icons blocking your text", "step2_upload_defaults_basic.png", 0.28, 0.24, 0.56, 0.54, "Set Safe Margin", "break_whoosh.wav")
            ],
            BeforeLabel: "Blocked Bottom Text",
            BeforeMetric: "Viewers Swipe",
            BeforeRatio: 0.42,
            AfterLabel: "Safe-Zone Captions",
            AfterMetric: "+32% Watched",
            AfterRatio: 0.90,
            CtaHeadline: "Keep Every Subtitle Crystal Clear!",
            CtaSubline: "Daily YouTuber Workflows on @KeshavSinghWorld"),
        new(
            Slug: "unlisted-peak-time-workflow",
            HookBadge: "CREATOR HACK #4 • ZERO MISTAKES",
            Title: "Never Publish Raw! Use Unlisted Defaults + Peak-Time Scheduling",
            Summary: "Why setting Default Visibility to Unlisted protects thumbnails, HD processing, ad-suitability checks, and peak audience timing.",
            SpokenScript: """
                Hitting Public immediately after exporting can hurt early click-through rate before HD finishes processing!
                Smart creators default every upload to Unlisted or Private, verify thumbnail contrast and audio first, then schedule for peak audience hours.
                Channels using Unlisted pre-checks catch metadata errors before subscribers get notified.
                Set it once in Upload Defaults today, and follow KeshavSinghWorld for more creator systems!
                """,
            AiVideoPrompt: "Creator scheduling workflow graphic 9:16 with animated HD checkmarks, peak hour clock dial, masked YouTube Studio Visibility selector, and presenter PIP.",
            AiThumbnailPrompt: "Creator growth thumbnail 'NEVER PUBLISH IMMEDIATELY' with Unlisted vs Public badge comparison and glowing peak-hour chart.",
            Tags: ["YouTube Scheduling", "Upload Defaults", "Peak Upload Time", "Creator Strategy", "YouTube Studio", "KeshavSinghWorld"],
            Stats:
            [
                new("HD Ready Before Live", 100, "%", "Full 1080p/4K ready at minute one", 1.00, "#22C55E"),
                new("Metadata Errors Caught", 95, "%", "Review title, thumb & audio first", 0.95, "#38BDF8"),
                new("First-Hour CTR Lift", 24, "%", "Polished packaging hits initial feed", 0.68, "#F59E0B")
            ],
            UiSteps:
            [
                new("STEP 1 • VISIBILITY", "Set Default Visibility → Unlisted", "Verify HD, captions & thumbnail before Public", "step3_upload_defaults_filled.png", 0.31, 0.52, 0.48, 0.32, "Pick Unlisted", "punch_pop.wav")
            ],
            BeforeLabel: "Instant Public",
            BeforeMetric: "SD + Unchecked",
            BeforeRatio: 0.40,
            AfterLabel: "Unlisted -> Peak",
            AfterMetric: "100% Polished",
            AfterRatio: 0.95,
            CtaHeadline: "Polish First, Release at Peak Hours!",
            CtaSubline: "Follow @KeshavSinghWorld for daily creator tutorials"),
        new(
            Slug: "pinned-comment-funnel",
            HookBadge: "CREATOR HACK #5 • 3X CLICKS",
            Title: "Turn Comments Into Traffic With a Default Pinned Comment System",
            Summary: "Pair Upload Defaults with an immediate Pinned Comment call-to-action so engaged readers convert into website visits and binge sessions.",
            SpokenScript: """
                Description links get fewer taps on Shorts than readers scrolling straight into comments!
                Adding a pre-written question plus tool link in your Pinned Comment can multiply click-throughs by up to three times.
                Draft a reusable Pinned Comment template alongside your Upload Defaults so every post takes ten seconds after publish.
                Subscribe to KeshavSinghWorld for daily YouTube growth automation!
                """,
            AiVideoPrompt: "Animated creator engagement funnel visual (9:16) highlighting pinned comment CTR boost vs hidden description links with talking presenter PIP.",
            AiThumbnailPrompt: "High contrast creator thumbnail 'PINNED COMMENT = 3X CLICKS' with glowing comment card icon and cyan-pink studio background.",
            Tags: ["YouTube Shorts Growth", "Pinned Comment Hack", "Creator Funnel", "YouTube Traffic", "YouTube Tips", "KeshavSinghWorld"],
            Stats:
            [
                new("Higher Link Engagement", 3, "x", "Comments capture active Shorts viewers", 0.88, "#F43F5E"),
                new("Setup Per Upload", 10, " sec", "Copied from your default kit", 0.35, "#22C55E"),
                new("Reply Boost", 48, "%+", "Open question sparks early comments", 0.74, "#38BDF8")
            ],
            UiSteps:
            [
                new("STEP 1 • FUNNEL SYNC", "Combine Upload Defaults + Pinned CTA", "Ask one clear question & link one resource", "step3_upload_defaults_filled.png", 0.31, 0.24, 0.56, 0.50, "Copy Template", "bell_sting.wav")
            ],
            BeforeLabel: "No Pinned CTA",
            BeforeMetric: "Missed Clicks",
            BeforeRatio: 0.30,
            AfterLabel: "Question + Link",
            AfterMetric: "3x Interaction",
            AfterRatio: 0.90,
            CtaHeadline: "Every Comment Section Is Prime Real Estate!",
            CtaSubline: "Follow @KeshavSinghWorld for daily creator systems")
    ];

    public static DailyCreatorTipEntry ResolveForDate(string? dateKey, string? slugOrPrompt = null)
    {
        if (!string.IsNullOrWhiteSpace(slugOrPrompt))
        {
            var query = slugOrPrompt.Trim();
            var matched = Entries.FirstOrDefault(e =>
                string.Equals(e.Slug, query, StringComparison.OrdinalIgnoreCase)
                || query.Contains(e.Slug, StringComparison.OrdinalIgnoreCase)
                || e.Title.Contains(query, StringComparison.OrdinalIgnoreCase));
            if (matched is not null)
                return matched;
        }

        if (DateOnly.TryParse(dateKey, out var parsed))
        {
            var idx = Math.Abs(parsed.DayNumber - new DateOnly(2026, 12, 5).DayNumber) % Entries.Count;
            return Entries[idx];
        }

        return Entries[0];
    }
}
