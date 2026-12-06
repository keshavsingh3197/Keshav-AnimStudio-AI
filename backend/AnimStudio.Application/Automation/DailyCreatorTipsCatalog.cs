using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

/// <summary>Normalized 0..1 privacy redaction rectangle applied inside a tutorial UI capture or video clip.</summary>
public sealed record CreatorMaskRect(double X, double Y, double W, double H);

/// <summary>An animated statistic metric card rendered inside Creator Tutorial videos.</summary>
public sealed record CreatorStatItem(
    string Label,
    double Value,
    string Suffix,
    string Subtext,
    double BarRatio,
    string AccentHex);

/// <summary>
/// A guided UI walkthrough step referencing a privacy-masked live YouTube Studio screenshot,
/// multi-frame capture sequence, or recorded video clip with spotlight focus coordinates (0..1),
/// cursor callout, device frame ("browser" or "mobile"), optional extra privacy masks, and SFX cue.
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
    string SfxFile,
    string? VideoClipFileName = null,
    string FrameDevice = "browser",
    IReadOnlyList<CreatorMaskRect>? MaskRects = null,
    IReadOnlyList<string>? SubFrameFileNames = null);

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
            Title: "Stop Retyping YouTube Descriptions! Set Upload Defaults Once",
            Summary: "Configure YouTube Studio Upload Defaults once so browser uploads (desktop & mobile Chrome Desktop Site) automatically fill your description template, SEO tags, category, language, and safe Unlisted visibility — plus 1-tap Gboard pinning for the native YouTube app.",
            SpokenScript: """
                Still typing your YouTube description, tags, and settings from scratch on every single upload?
                Top creators cut upload setup time by eighty-five percent and save over thirty hours a year!
                Open YouTube Studio with your private email kept hidden, click Settings, and open Upload Defaults.
                Leave Title blank for each hook, paste your reusable description with channel links, set Visibility to Unlisted, and add your core tags.
                Switch to Advanced Settings to lock your Category and Language, and click Save until All changes saved appears.
                Now every browser upload auto-fills description, tags, and Unlisted visibility automatically!
                Important mobile tip: the native YouTube app ignores Upload Defaults, so open studio.youtube.com in Chrome Desktop Site for auto-fill, or pin your template in Gboard Clipboard for one-tap paste.
                Follow KeshavSinghWorld for daily creator tutorials!
                """,
            AiVideoPrompt: "Sleek modern YouTube creator dashboard dark studio reel (9:16 & 16:9), animated glowing bar statistics (85% less typing, 30+ hrs saved), privacy-masked live YouTube Studio Upload Defaults walkthrough, live upload auto-fill proof, Smartphone frame showing Chrome Desktop Site vs YouTube app workflow, and talking founder PIP in bottom-right corner.",
            AiThumbnailPrompt: "High-CTR YouTube creator tutorial poster, bold 'AUTO-FILL YOUTUBE UPLOADS' headline, clean dark studio gradient with YouTube Settings Upload Defaults & Mobile phone UI cards with cyan glow, 'KeshavSinghWorld' badge, crisp 4K.",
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
                new("Browser Auto-Fill", 100, "%", "Desktop + mobile Chrome Desktop Site", 1.00, "#22C55E")
            ],
            UiSteps:
            [
                new("STEP 1 • STUDIO SETTINGS", "Open YouTube Studio → Settings", "Email & analytics masked • Tap Upload Defaults", "01_dashboard.png", 0.008, 0.855, 0.145, 0.072, "Click Settings", "break_whoosh.wav",
                    SubFrameFileNames: ["01_dashboard.png", "02_settings_general.png", "03_upload_defaults_empty.png"]),
                new("STEP 2 • BASIC INFO TEMPLATE", "Paste Description, Unlisted & Tags", "Leave Title blank • Add links, hashtags & core tags", "07_tags_filled.png", 0.370, 0.310, 0.420, 0.480, "Fill Template", "punch_pop.wav",
                    SubFrameFileNames: ["04_description_filled.png", "07_tags_filled.png"]),
                new("STEP 3 • ADVANCED & SAVE", "Lock Category & Language → Hit Save", "Saved defaults persist across future sessions", "11_persistence_verified.png", 0.375, 0.270, 0.430, 0.630, "Settings Saved!", "bell_sting.wav",
                    SubFrameFileNames: ["08_advanced_initial.png", "09_advanced_saved_ready.png", "10_post_save_studio.png", "11_persistence_verified.png"]),
                new("STEP 4 • LIVE AUTO-FILL PROOF", "New Upload Auto-Fills Automatically!", "Description, 6 tags, English & Unlisted pre-loaded", "13_autofilled_details.png", 0.200, 0.220, 0.590, 0.660, "Zero Retyping!", "punch_pop.wav",
                    SubFrameFileNames: ["12_upload_dropzone.png", "13_autofilled_details.png", "14_autofilled_tags.png", "14b_autofilled_category.png", "15_autofilled_visibility_unlisted.png", "16_draft_saved.png"]),
                new("STEP 5 • MOBILE WORKFLOW", "Mobile Chrome vs Native YouTube App", "Chrome Desktop Site auto-fills • App = Gboard Pin", "17_mobile_dashboard.png", 0.05, 0.14, 0.90, 0.72, "Mobile Auto-Fill", "punch_pop.wav",
                    VideoClipFileName: "mobile_upload.mp4",
                    FrameDevice: "mobile",
                    SubFrameFileNames: ["17_mobile_dashboard.png", "18_mobile_settings.png"])
            ],
            BeforeLabel: "Manual Upload",
            BeforeMetric: "5m 00s / video",
            BeforeRatio: 0.92,
            AfterLabel: "With Upload Defaults",
            AfterMetric: "0m 30s / video",
            AfterRatio: 0.18,
            CtaHeadline: "Set Upload Defaults Once — Create Faster Daily!",
            CtaSubline: "Desktop + Mobile guide below • Subscribe @KeshavSinghWorld"),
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
