using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Application.Publishing;
using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

public sealed record RemakePlanInput(
    string? SourceTitle,
    string? SourceAuthor,
    string? SourceTranscript,
    string? CustomContentPrompt,
    string? StyleNotes,
    string Language,
    string TargetChannelTitle,
    string TargetChannelHandle,
    string BrandLabel);

/// <summary>
/// Builds 100% original structured video/Short/Thumbnail/Community blueprints from either a
/// reference YouTube video transcript or user-supplied content notes, applies YouTube policy
/// hygiene (&lt;= 100-char titles, &lt;= 4 root links, &lt;= 500-char tags, clean hashtags), and
/// calculates peak India IST SEO schedule slots.
/// </summary>
public static partial class RemakeScriptPlanner
{
    private const string StudioUrl = "https://studio.keshavsingh.in/";
    private const string SocialAdvisorUrl = "https://social.keshavsingh.in/advisor";
    private const string EcosystemHubUrl = "https://keshavsingh.in/";
    private static readonly TimeSpan IstOffset = TimeSpan.FromHours(5.5);

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true
    };

    /// <summary>
    /// Computes the next optimal India evening SEO publish slot: 6:00 PM IST for the full video
    /// and 7:30 PM IST (+90 min) for the companion Short. If within 30 minutes of 6:00 PM IST or
    /// past it today, rolls forward cleanly to tomorrow 6:00 PM IST so YouTube never rejects it.
    /// </summary>
    public static (DateTime FullUtc, DateTime ShortUtc) ComputeNextPeakSeoSlots(DateTime nowUtc)
    {
        var utc = nowUtc.Kind == DateTimeKind.Utc ? nowUtc : DateTime.SpecifyKind(nowUtc, DateTimeKind.Utc);
        var istNow = utc + IstOffset;
        var candidateIst = new DateTime(istNow.Year, istNow.Month, istNow.Day, 18, 0, 0, DateTimeKind.Unspecified);
        if (istNow >= candidateIst.AddMinutes(-30))
            candidateIst = candidateIst.AddDays(1);

        var fullUtc = DateTime.SpecifyKind(candidateIst - IstOffset, DateTimeKind.Utc);
        return (fullUtc, fullUtc.AddMinutes(90));
    }

    public static string BuildAiPrompt(RemakePlanInput input)
    {
        var isHindi = IsHindi(input.Language);
        var langLabel = isHindi ? "natural conversational Hindi + Hinglish (Devanagari script with clean English tech terms)" : "crisp engaging English";
        var transcriptSlice = TrimTo(input.SourceTranscript, 6500);
        var customSlice = TrimTo(input.CustomContentPrompt, 3500);

        var sb = new StringBuilder();
        sb.AppendLine("You are an elite YouTube producer & motion-graphics scriptwriter for the channel:");
        sb.AppendLine($"- Channel: {input.TargetChannelTitle} ({input.TargetChannelHandle})");
        sb.AppendLine($"- Narration Language: {langLabel}");
        if (!string.IsNullOrWhiteSpace(input.StyleNotes))
            sb.AppendLine($"- Creator Style Notes: {input.StyleNotes.Trim()}");
        sb.AppendLine();
        sb.AppendLine("CRITICAL ORIGINALITY RULE:");
        sb.AppendLine("Create a 100% ORIGINAL remake in OUR OWN voice, structure, examples, and pacing. NEVER copy sentences verbatim from any reference transcript or claim another creator's biography.");
        sb.AppendLine();

        if (!string.IsNullOrWhiteSpace(input.SourceTitle))
            sb.AppendLine($"Reference Topic/Title: {input.SourceTitle.Trim()}");
        if (!string.IsNullOrWhiteSpace(transcriptSlice))
        {
            sb.AppendLine("Reference Transcript Context (extract ideas only, rewrite 100% originally):");
            sb.AppendLine(transcriptSlice);
            sb.AppendLine();
        }
        if (!string.IsNullOrWhiteSpace(customSlice))
        {
            sb.AppendLine("Creator's Own Content / Key Points:");
            sb.AppendLine(customSlice);
            sb.AppendLine();
        }

        sb.AppendLine("Return STRICT JSON only (no markdown fences) matching this exact schema:");
        sb.AppendLine("""
        {
          "title": "High-CTR title under 90 chars",
          "shortTitle": "Punchy Short title under 85 chars ending with #Shorts",
          "tags": ["tag1", "tag2", "... 10-14 bilingual search tags, no competitor channel names"],
          "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5"],
          "pinnedComment": "Engaging question comment inviting viewers to share their score or opinion",
          "thumbnail": {
            "topHeadline": "Short bold headline (3-5 words max)",
            "highlightBadge": "2 words",
            "leftMetric": "BEFORE stat e.g. 56 VIEWS",
            "leftSubline": "Short problem label",
            "rightMetric": "AFTER stat e.g. 100K+",
            "rightSubline": "Short win label",
            "footerTag": "STEP-BY-STEP GUIDE"
          },
          "fullScenes": [
            {
              "number": 0,
              "actLabel": "THE HOOK",
              "breadcrumb": "Intro › Overview",
              "chapterTitle": "Clickable chapter name",
              "title": "Clean slide heading (<= 38 chars)",
              "subtitle": "Punchy subline (<= 65 chars)",
              "theme": "hero_hook | light_studio | dark_security | dark_myths | hero_growth",
              "visualKind": "hook_chart | checklist_card | split_compare | steps_cards | myths_grid | outro_cta",
              "panelTitle": "UI window panel heading",
              "points": ["Short crisp point 1", "Point 2", "Point 3"],
              "leftItems": ["Wrong / Before 1", "Wrong / Before 2"],
              "rightItems": ["Right / After 1", "Right / After 2"],
              "callouts": [
                { "badge": "1", "text": "Key takeaway card", "tone": "ok | warn | danger | gold" }
              ],
              "narration": "45-85 words of clear, energetic spoken narration"
            }
          ],
          "fakeMyths": [
            { "number": 1, "claim": "Common myth", "verdict": "Short clear truth" }
          ],
          "shortBeats": [
            {
              "badge": "HOOK / STEP #1",
              "headline": "Short mobile headline",
              "subline": "Crisp subtitle",
              "accentHex": "#EF4444",
              "pathLabel": "Step Context",
              "wrongLabel": "Common Mistake",
              "wrongValue": "Problem ❌",
              "rightLabel": "Smart Fix",
              "rightValue": "Solution ✅",
              "narration": "18-28 words punchy spoken line"
            }
          ],
          "communityPack": {
            "postText": "Engaging 2-3 line community post question",
            "pollOptions": ["Option 1", "Option 2", "Option 3", "Option 4"],
            "cardHeadline": "4-word uppercase card headline",
            "cardSubheadline": "Crisp subheadline",
            "cardScorePrompt": "Interactive score / check prompt",
            "cardHighlights": ["Highlight 1", "Highlight 2", "Highlight 3", "Highlight 4"]
          }
        }
        """);
        sb.AppendLine("Provide 7 to 12 fullScenes (Hook + 5-9 main actionable steps + Optional Myths scene + Outro CTA) and 4 to 5 shortBeats totaling ~50 seconds.");
        return sb.ToString();
    }

    public static void ApplyPlan(RemakeDeliveryJob job, string? rawAiJson, RemakePlanInput input)
    {
        var parsed = TryParsePlanJson(rawAiJson);
        if (parsed is null || parsed.FullScenes is not { Count: >= 3 })
        {
            ApplyDeterministicFallback(job, input);
            return;
        }

        var isHindi = IsHindi(input.Language);
        var defaultTopic = DeriveCoreTopic(input);

        job.Title = SanitizeTitle(parsed.Title, $"{defaultTopic} — Complete Step-by-Step Guide");
        job.ShortTitle = EnsureShortTitle(parsed.ShortTitle, defaultTopic, isHindi);
        job.Tags = SanitizeTags(parsed.Tags, defaultTopic, job.TargetChannelHandle);
        job.Hashtags = SanitizeHashtags(parsed.Hashtags, defaultTopic);
        job.PinnedComment = !string.IsNullOrWhiteSpace(parsed.PinnedComment)
            ? parsed.PinnedComment.Trim()
            : (isHindi
                ? $"इस {defaultTopic} गाइड में सबसे काम का पॉइंट कौन सा लगा? 👇 नीचे Comment में लिखो!"
                : $"Which tip from this {defaultTopic} guide helped you most? Comment below! 👇");

        job.ThumbnailCopy = new RemakeThumbnailCopy
        {
            TopHeadline = Fallback(parsed.Thumbnail?.TopHeadline, isHindi ? "ये गलतियाँ अभी बदलें!" : "FIX THESE NOW!"),
            HighlightBadge = Fallback(parsed.Thumbnail?.HighlightBadge, "PRO GUIDE"),
            LeftMetric = Fallback(parsed.Thumbnail?.LeftMetric, "BEFORE ❌"),
            LeftSubline = Fallback(parsed.Thumbnail?.LeftSubline, "Low Results"),
            RightMetric = Fallback(parsed.Thumbnail?.RightMetric, "AFTER 🚀"),
            RightSubline = Fallback(parsed.Thumbnail?.RightSubline, "Proven Fix"),
            FooterTag = Fallback(parsed.Thumbnail?.FooterTag, "COMPLETE 2026 GUIDE")
        };

        job.FullScenes = [];
        for (var i = 0; i < parsed.FullScenes.Count && i < 18; i++)
        {
            var s = parsed.FullScenes[i];
            if (string.IsNullOrWhiteSpace(s.Narration)) continue;
            var num = s.Number ?? i;
            job.FullScenes.Add(new RemakeDeliveryScene
            {
                Id = $"s{i:00}",
                Number = num,
                ActLabel = Fallback(s.ActLabel, i == 0 ? "THE HOOK" : $"STEP #{num}"),
                Breadcrumb = Fallback(s.Breadcrumb, $"{job.BrandLabel} › Step {num}"),
                ChapterTitle = Fallback(s.ChapterTitle, Fallback(s.Title, $"Part {i + 1}")),
                Title = Fallback(s.Title, $"Part {i + 1}"),
                Subtitle = Fallback(s.Subtitle, string.Empty),
                Theme = NormalizeTheme(s.Theme, i, parsed.FullScenes.Count),
                VisualKind = NormalizeVisualKind(s.VisualKind, i, parsed.FullScenes.Count),
                PanelTitle = Fallback(s.PanelTitle, Fallback(s.Title, "Key Breakdown")),
                Points = (s.Points ?? []).Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()).Take(5).ToList(),
                LeftItems = (s.LeftItems ?? []).Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()).Take(4).ToList(),
                RightItems = (s.RightItems ?? []).Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()).Take(4).ToList(),
                Callouts = (s.Callouts ?? [])
                    .Where(c => !string.IsNullOrWhiteSpace(c.Text))
                    .Take(3)
                    .Select((c, idx) => new RemakeCalloutItem
                    {
                        Badge = Fallback(c.Badge, (idx + 1).ToString()),
                        Text = c.Text!.Trim(),
                        Tone = NormalizeTone(c.Tone)
                    }).ToList(),
                Narration = CleanSpokenNarration(s.Narration)
            });
        }

        if (job.FullScenes.Count < 3)
        {
            ApplyDeterministicFallback(job, input);
            return;
        }

        job.FakeMyths = (parsed.FakeMyths ?? [])
            .Where(m => !string.IsNullOrWhiteSpace(m.Claim))
            .Take(5)
            .Select((m, idx) => new RemakeMythItem
            {
                Number = m.Number ?? (idx + 1),
                Claim = m.Claim!.Trim(),
                Verdict = Fallback(m.Verdict, "Myth busted — focus on fundamentals.")
            }).ToList();

        job.ShortBeats = (parsed.ShortBeats ?? [])
            .Where(b => !string.IsNullOrWhiteSpace(b.Narration))
            .Take(6)
            .Select((b, idx) => new RemakeShortBeat
            {
                Id = $"sh{idx + 1:00}",
                Badge = Fallback(b.Badge, idx == 0 ? "STOP SCROLLING" : $"TIP #{idx}"),
                Headline = Fallback(b.Headline, $"Tip #{idx + 1}"),
                Subline = Fallback(b.Subline, string.Empty),
                AccentHex = IsHexColor(b.AccentHex) ? b.AccentHex! : PaletteForBeat(idx),
                PathLabel = Fallback(b.PathLabel, job.TargetChannelHandle.Length > 0 ? job.TargetChannelHandle : job.BrandLabel),
                WrongLabel = Fallback(b.WrongLabel, "Common Mistake"),
                WrongValue = Fallback(b.WrongValue, "Blocks Growth ❌"),
                RightLabel = Fallback(b.RightLabel, "Smart Fix"),
                RightValue = Fallback(b.RightValue, "Instant Upgrade ✅"),
                Narration = CleanSpokenNarration(b.Narration)
            }).ToList();

        if (job.ShortBeats.Count < 3)
            job.ShortBeats = BuildShortBeatsFromFullScenes(job.FullScenes, defaultTopic, isHindi, job.TargetChannelHandle);

        job.ShortTags = SanitizeTags(
            new[] { "youtube shorts", "shorts" }.Concat(job.Tags),
            defaultTopic,
            job.TargetChannelHandle);

        job.CommunityPack = new RemakeCommunityPack
        {
            PostText = Fallback(parsed.CommunityPack?.PostText,
                isHindi
                    ? $"🚨 नया Step-by-Step Guide Live हो रहा है: \"{job.Title}\"\n👇 बताओ, इनमें से सबसे बड़ा चैलेंज आपके लिए कौन सा है?"
                    : $"🚨 New Step-by-Step Guide coming live: \"{job.Title}\"\n👇 Vote below and tell us your biggest takeaway!"),
            PollOptions = (parsed.CommunityPack?.PollOptions ?? [])
                .Where(o => !string.IsNullOrWhiteSpace(o))
                .Select(o => o.Trim())
                .Take(4)
                .ToList(),
            CardHeadline = Fallback(parsed.CommunityPack?.CardHeadline, TruncateUpper(defaultTopic, 28)),
            CardSubheadline = Fallback(parsed.CommunityPack?.CardSubheadline, isHindi ? "Complete Step-by-Step Checklist" : "Actionable Creator Breakdown"),
            CardScorePrompt = Fallback(parsed.CommunityPack?.CardScorePrompt, isHindi ? $"अपना Score चेक करो: ___ / {Math.Max(5, job.FullScenes.Count - 2)}" : "Check Your Progress Score"),
            CardHighlights = (parsed.CommunityPack?.CardHighlights ?? [])
                .Where(h => !string.IsNullOrWhiteSpace(h))
                .Select(h => h.Trim())
                .Take(4)
                .ToList()
        };
        EnsureCommunityDefaults(job, isHindi);
        RefreshDescriptions(job);
    }

    /// <summary>
    /// Deterministic offline / quota-safe blueprint builder so the local agent ALWAYS produces a
    /// rich, structured, multi-chapter 16:9 video + Short + Thumbnail + Community Poll even when
    /// no external LLM key is active or rate-limited.
    /// </summary>
    public static void ApplyDeterministicFallback(RemakeDeliveryJob job, RemakePlanInput input)
    {
        var isHindi = IsHindi(input.Language);
        var topic = DeriveCoreTopic(input);
        var extractedPoints = ExtractKeyBullets(input.CustomContentPrompt, input.SourceTranscript, topic, isHindi);

        job.Title = SanitizeTitle(
            isHindi ? $"{topic} — Complete Step-by-Step Guide (Fix Now!)" : $"{topic} — Complete Step-by-Step Guide (2026)",
            topic);
        job.ShortTitle = EnsureShortTitle(
            isHindi ? $"{Truncate(topic, 46)}: ये 3 ज़रूरी Tips जानो! 😱 #Shorts" : $"{Truncate(topic, 50)} — 3 Must-Know Fixes! #Shorts",
            topic,
            isHindi);

        job.Tags = SanitizeTags(
            isHindi
                ? [topic, $"{topic} hindi", "youtube growth hindi", "creator tips india", "step by step guide", "2026 tips"]
                : [topic, $"{topic} guide", "creator tips", "youtube growth", "step by step tutorial", "2026"],
            topic,
            job.TargetChannelHandle);
        job.ShortTags = SanitizeTags(new[] { "youtube shorts", "shorts" }.Concat(job.Tags), topic, job.TargetChannelHandle);
        job.Hashtags = SanitizeHashtags(
            isHindi
                ? ["#CreatorTips", "#YouTubeGrowth", "#HindiGuide", "#StepByStep", "#SmartWorkflow"]
                : ["#CreatorTips", "#YouTubeGrowth", "#Tutorial", "#StepByStep", "#ProGuide"],
            topic);

        job.PinnedComment = isHindi
            ? $"इनमें से कौन सा स्टेप आपके लिए सबसे ज़्यादा काम का रहा? 👇 नीचे Comment में लिखो — मैं हर Reply पढ़ूँगा! 🚀"
            : $"Which step in this guide helped you the most? 👇 Drop it in the comments below! 🚀";

        job.ThumbnailCopy = new RemakeThumbnailCopy
        {
            TopHeadline = isHindi ? $"{Truncate(topic, 22)} बदलो!" : TruncateUpper(topic, 24),
            HighlightBadge = $"{extractedPoints.Count} STEPS",
            LeftMetric = "STUCK ❌",
            LeftSubline = isHindi ? "पुरानी गलती" : "Common Mistake",
            RightMetric = "10X 🚀",
            RightSubline = isHindi ? "सही तरीका ✅" : "Proven Fix ✅",
            FooterTag = "STEP-BY-STEP 2026 GUIDE"
        };

        var scenes = new List<RemakeDeliveryScene>
        {
            new()
            {
                Id = "s00",
                Number = 0,
                ActLabel = "THE HOOK",
                Breadcrumb = $"{job.BrandLabel} › Overview",
                ChapterTitle = $"Intro: Why {Truncate(topic, 42)} Matters",
                Title = Truncate(topic, 38),
                Subtitle = isHindi ? "सिर्फ मेहनत नहीं — सही Strategy से फर्क पड़ता है!" : "Stop guessing — apply these proven steps right now!",
                Theme = "hero_hook",
                VisualKind = "hook_chart",
                PanelTitle = "BEFORE vs AFTER AUDIT",
                Points = extractedPoints.Take(3).ToList(),
                Callouts =
                [
                    new() { Badge = "1", Text = isHindi ? "Step-by-Step Practical Breakdown" : "Step-by-Step Practical Breakdown", Tone = "gold" },
                    new() { Badge = "2", Text = isHindi ? "आम गलतियाँ जिनसे बचना है" : "Common mistakes to eliminate today", Tone = "danger" },
                    new() { Badge = "3", Text = isHindi ? "आखिर में Action Plan + Myths Busted" : "Action plan + Myths busted at the end", Tone = "ok" }
                ],
                Narration = isHindi
                    ? $"नमस्ते दोस्तों! अगर आप {topic} में बेहतर रिज़ल्ट पाना चाहते हैं और बार-बार मेहनत के बाद भी अटक जाते हैं, तो आज का यह स्टेप-बाय-स्टेप गाइड आपके लिए है। इस वीडियो में हम {extractedPoints.Count} सबसे असरदार तरीके बिल्कुल आसान भाषा में समझेंगे — चलिए शुरू करते हैं!"
                    : $"Welcome! If you want dramatically better results with {topic} without wasting weeks on trial and error, this step-by-step guide breaks down the {extractedPoints.Count} highest-impact actions you can apply today. Let's jump straight in!"
            }
        };

        for (var i = 0; i < extractedPoints.Count; i++)
        {
            var pt = extractedPoints[i];
            var stepNo = i + 1;
            var isLastStep = i == extractedPoints.Count - 1;
            scenes.Add(new RemakeDeliveryScene
            {
                Id = $"s{stepNo:00}",
                Number = stepNo,
                ActLabel = isLastStep ? "CRITICAL STEP" : $"STEP #{stepNo} OF {extractedPoints.Count}",
                Breadcrumb = $"{job.BrandLabel} › Step #{stepNo}",
                ChapterTitle = $"Step #{stepNo}: {Truncate(pt, 54)}",
                Title = $"Step #{stepNo}: {Truncate(pt, 28)}",
                Subtitle = Truncate(pt, 66),
                Theme = isLastStep ? "dark_security" : "light_studio",
                VisualKind = i % 2 == 0 ? "checklist_card" : "split_compare",
                PanelTitle = $"Action Focus #{stepNo}",
                Points =
                [
                    pt,
                    isHindi ? "इसे आज ही अपने Workflow में लागू करें" : "Apply this directly in your next workflow",
                    isHindi ? "Result को 7 दिन तक Track करें" : "Measure the lift over your next 7 days"
                ],
                LeftItems = [isHindi ? "अंदाज़े से काम करना ❌" : "Skipping this foundation ❌"],
                RightItems = [isHindi ? $"{Truncate(pt, 46)} ✅" : $"{Truncate(pt, 46)} ✅"],
                Callouts =
                [
                    new() { Badge = "1", Text = Truncate(pt, 72), Tone = isLastStep ? "gold" : "ok" },
                    new() { Badge = "2", Text = isHindi ? "इसे नज़रअंदाज़ करने से ग्रोथ रुकती है" : "Skipping this silently slows your momentum", Tone = "warn" }
                ],
                Narration = isHindi
                    ? $"स्टेप नंबर {stepNo} — {pt}। ज़्यादातर लोग इस बेसिक लेकिन सबसे ज़रूरी पॉइंट को नज़रअंदाज़ कर देते हैं। जब आप इसे सही तरीके से सेट करते हैं, तो क्वालिटी और रिज़ल्ट दोनों में तुरंत फर्क दिखने लगता है। इसलिए इसे अभी नोट करके आज ही लागू कीजिए।"
                    : $"Step number {stepNo}: {pt}. Most people overlook this foundational detail and wonder why results stall. Implementing this cleanly creates an immediate lift in consistency and output quality—make sure it's locked in today."
            });
        }

        job.FakeMyths =
        [
            new() { Number = 1, Claim = isHindi ? "सिर्फ Shortcut Hacks से रातोंरात Growth मिलती है" : "Secret shortcuts replace real fundamentals", Verdict = isHindi ? "झूठ — Consistency और Clarity ही काम आती है" : "FALSE — Clarity and consistency always win" },
            new() { Number = 2, Claim = isHindi ? "पहली ही कोशिश Perfect होनी ज़रूरी है" : "Everything must be perfect before publishing", Verdict = isHindi ? "मिथ — Publish करके Data से सुधारें" : "MYTH — Ship fast, iterate from real data" },
            new() { Number = 3, Claim = isHindi ? "सिर्फ Length या Quantity से फर्क पड़ता है" : "Volume alone beats quality & retention", Verdict = isHindi ? "मिथ — Strong Hook और Value ही असली इंजन हैं" : "MYTH — Strong hooks and real value drive growth" }
        ];

        scenes.Add(new RemakeDeliveryScene
        {
            Id = $"s{scenes.Count:00}",
            Number = scenes.Count,
            ActLabel = "BONUS • MYTHS BUSTED",
            Breadcrumb = "Fact Check › Myths vs Truth",
            ChapterTitle = "Bonus: 3 Common Myths Exposed",
            Title = isHindi ? "3 Common Myths से बचें!" : "3 Viral Myths Exposed!",
            Subtitle = isHindi ? "इन बातों में समय बर्बाद मत करो — सच जानो!" : "Stop wasting time on bad advice!",
            Theme = "dark_myths",
            VisualKind = "myths_grid",
            PanelTitle = "MYTHS VS REALITY",
            Callouts = [new() { Badge = "⚡", Text = isHindi ? "Focus on Clarity, Value & Consistency!" : "Focus on Clarity, Value & Consistency!", Tone = "gold" }],
            Narration = isHindi
                ? "आखिर में तीन आम मिथ जिनसे आपको बचना चाहिए। पहला: किसी शॉर्टकट हैक से रातोंरात ग्रोथ नहीं मिलती। दूसरा: परफेक्शन के इंतज़ार में रुकना नहीं चाहिए, बल्कि पब्लिश करके डेटा से सीखना चाहिए। और तीसरा: सिर्फ क्वांटिटी नहीं, बल्कि दमदार हुक और साफ वैल्यू ही असली फर्क लाती है।"
                : "Before we wrap up, avoid these three common myths: first, shortcut hacks never replace strong fundamentals; second, waiting for perfection only slows you down—ship and learn from real feedback; and third, clear value and retention always beat empty volume."
        });

        scenes.Add(new RemakeDeliveryScene
        {
            Id = $"s{scenes.Count:00}",
            Number = scenes.Count,
            ActLabel = "ACTION PLAN",
            Breadcrumb = $"{job.BrandLabel} › Next Steps",
            ChapterTitle = "Summary & Next Steps",
            Title = isHindi ? "अब Apply करने की बारी!" : "Ready to Put This Into Action!",
            Subtitle = isHindi ? "Comment में बताओ आपका सबसे बड़ा Takeaway!" : "Drop your #1 takeaway in the comments below!",
            Theme = "hero_growth",
            VisualKind = "outro_cta",
            PanelTitle = "CREATOR TOOLS & HUB",
            Points =
            [
                "🎬 AI Creator Studio: studio.keshavsingh.in",
                "💬 Free Channel Audit: social.keshavsingh.in/advisor",
                "🌐 Ecosystem & Free Tools: keshavsingh.in"
            ],
            Callouts =
            [
                new() { Badge = "1", Text = isHindi ? "Comment में अपना सवाल या Takeaway लिखें!" : "Comment your #1 takeaway below!", Tone = "gold" },
                new() { Badge = "2", Text = isHindi ? $"Subscribe करें {job.TargetChannelTitle} को!" : $"Subscribe to {job.TargetChannelTitle}!", Tone = "ok" }
            ],
            Narration = isHindi
                ? $"तो ये था {topic} का पूरा प्रैक्टिकल गाइड। नीचे कमेंट में ज़रूर बताइए कि कौन सा स्टेप आप आज सबसे पहले लागू करेंगे। डिस्क्रिप्शन में सभी चैप्टर्स और हमारे फ्री क्रिएटर टूल्स का लिंक मौजूद है। वीडियो पसंद आई हो तो लाइक और सब्सक्राइब कीजिए — मिलते हैं अगली वीडियो में!"
                : $"That wraps up our complete practical breakdown of {topic}. Tell us in the comments which step you are implementing first today, check the clickable chapters and free tools in the description, and subscribe for more practical guides!"
        });

        job.FullScenes = scenes;
        job.ShortBeats = BuildShortBeatsFromFullScenes(scenes, topic, isHindi, job.TargetChannelHandle);
        job.CommunityPack = new RemakeCommunityPack
        {
            PostText = isHindi
                ? $"🚨 नया Step-by-Step Guide Live हो रहा है: \"{job.Title}\"\n👇 बताओ, इनमें से किस पॉइंट पर आप सबसे पहले काम करोगे?"
                : $"🚨 New Step-by-Step Guide going live: \"{job.Title}\"\n👇 Vote below on what you're fixing first!",
            CardHeadline = TruncateUpper(topic, 26),
            CardSubheadline = isHindi ? "Complete Action Checklist" : "Step-by-Step Action Checklist",
            CardScorePrompt = isHindi ? $"अपना Score चेक करो: ___ / {extractedPoints.Count}" : $"Check Your Score: ___ / {extractedPoints.Count}",
            CardHighlights = extractedPoints.Take(4).Select(p => Truncate(p, 48)).ToList()
        };
        EnsureCommunityDefaults(job, isHindi);
        RefreshDescriptions(job);
    }

    public static void RefreshDescriptions(RemakeDeliveryJob job)
    {
        var isHindi = IsHindi(job.Language);
        var chapters = new List<string>();
        foreach (var sc in job.FullScenes)
        {
            var ts = FormatMmSs(sc.SceneStartSeconds);
            chapters.Add($"{ts} {sc.ChapterTitle}");
        }
        job.Chapters = chapters;

        var desc = new StringBuilder();
        desc.AppendLine(isHindi
            ? $"{job.Title} — पूरा Step-by-Step Practical Guide आसान हिंदी में।"
            : $"{job.Title} — complete practical step-by-step walkthrough.");
        desc.AppendLine();
        if (chapters.Count > 0)
        {
            desc.AppendLine("⏱️ CHAPTERS:");
            foreach (var ch in chapters) desc.AppendLine(ch);
            desc.AppendLine();
        }
        desc.AppendLine("🚀 FREE CREATOR AUDIT & TOOLS:");
        desc.AppendLine($"🎬 AnimStudio AI: {StudioUrl}");
        desc.AppendLine($"💬 Free Channel Audit: {SocialAdvisorUrl}");
        desc.AppendLine($"🌐 Ecosystem Hub: {EcosystemHubUrl}");
        desc.AppendLine();
        if (!string.IsNullOrWhiteSpace(job.TargetChannelHandle))
            desc.AppendLine($"Subscribe to {job.TargetChannelHandle} for practical guides & creator workflows!");
        if (job.Hashtags.Count > 0)
            desc.AppendLine(string.Join(' ', job.Hashtags.Take(6)));

        job.Description = YouTubePolicyComplianceSanitizer.CleanDescription(
            desc.ToString().Trim(), job.Title, job.Tags, StudioUrl, job.Language);

        var shortDesc = new StringBuilder();
        shortDesc.AppendLine(job.ShortTitle.Replace("#Shorts", "", StringComparison.OrdinalIgnoreCase).Trim());
        shortDesc.AppendLine();
        if (!string.IsNullOrWhiteSpace(job.FullYouTubeUrl))
        {
            shortDesc.AppendLine(isHindi ? "▶ पूरा Step-by-Step Video यहाँ देखो:" : "▶ Watch the Full Step-by-Step Guide:");
            shortDesc.AppendLine(job.FullYouTubeUrl.Trim());
            shortDesc.AppendLine();
        }
        shortDesc.AppendLine($"💬 Free Channel Audit: {SocialAdvisorUrl}");
        shortDesc.AppendLine($"🎬 AnimStudio AI: {StudioUrl}");
        shortDesc.AppendLine();
        var shortTags = new[] { "#Shorts" }.Concat(job.Hashtags.Where(h => !h.Equals("#Shorts", StringComparison.OrdinalIgnoreCase))).Take(6);
        shortDesc.AppendLine(string.Join(' ', shortTags));

        job.ShortDescription = YouTubePolicyComplianceSanitizer.CleanDescription(
            shortDesc.ToString().Trim(), job.ShortTitle, job.ShortTags, StudioUrl, job.Language);
    }

    public static string FormatMmSs(double seconds)
    {
        var total = Math.Max(0, (int)Math.Floor(seconds));
        return $"{total / 60:00}:{total % 60:00}";
    }

    private static List<RemakeShortBeat> BuildShortBeatsFromFullScenes(
        List<RemakeDeliveryScene> scenes, string topic, bool isHindi, string handle)
    {
        var steps = scenes.Where(s => s.Number > 0 && s.VisualKind != "outro_cta" && s.VisualKind != "myths_grid").Take(3).ToList();
        var beats = new List<RemakeShortBeat>
        {
            new()
            {
                Id = "sh01",
                Badge = "STOP & CHECK",
                Headline = Truncate(topic, 26),
                Subline = isHindi ? "ये 3 ज़रूरी Tips आज ही Apply करो!" : "Fix these 3 things today!",
                AccentHex = "#EF4444",
                PathLabel = string.IsNullOrWhiteSpace(handle) ? "Creator Audit" : handle,
                WrongLabel = "Before Fix",
                WrongValue = "Stuck Results ❌",
                RightLabel = "After Fix",
                RightValue = "Fast Breakout ✅",
                Narration = isHindi
                    ? $"{topic} में बेहतर रिज़ल्ट चाहिए? ये तीन सबसे ज़रूरी स्टेप्स आज ही ठीक कर लो!"
                    : $"Want better results with {topic}? Fix these three critical steps today!"
            }
        };

        for (var i = 0; i < steps.Count; i++)
        {
            var st = steps[i];
            var pt = st.Points.FirstOrDefault() ?? st.Title;
            beats.Add(new RemakeShortBeat
            {
                Id = $"sh{i + 2:00}",
                Badge = $"STEP #{i + 1}",
                Headline = Truncate(st.Title.Replace($"Step #{st.Number}:", "").Trim(), 26),
                Subline = Truncate(pt, 46),
                AccentHex = PaletteForBeat(i + 1),
                PathLabel = Truncate(st.Breadcrumb, 34),
                WrongLabel = "Common Trap",
                WrongValue = Truncate(st.LeftItems.FirstOrDefault() ?? "Ignoring basics ❌", 32),
                RightLabel = "Winning Setup",
                RightValue = Truncate(st.RightItems.FirstOrDefault() ?? $"{pt} ✅", 32),
                Narration = isHindi
                    ? $"पॉइंट नंबर {i + 1} — {Truncate(pt, 110)}। इसे आज ही सही कर लो!"
                    : $"Point {i + 1}: {Truncate(pt, 110)}. Lock this in right away!"
            });
        }

        beats.Add(new RemakeShortBeat
        {
            Id = $"sh{beats.Count + 1:00}",
            Badge = "FULL GUIDE LIVE",
            Headline = isHindi ? "पूरा Step-by-Step Video!" : "Watch Full Breakdown!",
            Subline = isHindi ? "👇 Description & Related Video पर Click करो!" : "👇 Tap Related Video or Description link!",
            AccentHex = "#FACC15",
            PathLabel = string.IsNullOrWhiteSpace(handle) ? "@keshavsinghworld" : handle,
            WrongLabel = "Full Guide",
            WrongValue = "All Steps + Myths ✅",
            RightLabel = "Next Action",
            RightValue = "Subscribe & Comment 🔔",
            Narration = isHindi
                ? "पूरा स्टेप-बाय-स्टेप गाइड और मिथ-बस्टिंग वीडियो हमारे चैनल पर लाइव है — नीचे रिलेटेड वीडियो पर क्लिक करो और सब्सक्राइब ज़रूर करना!"
                : "The full step-by-step guide is live on our channel right now—tap the related video below and subscribe for more!"
        });

        return beats;
    }

    private static List<string> ExtractKeyBullets(string? customPrompt, string? transcript, string topic, bool isHindi)
    {
        var source = string.Join("\n", new[] { customPrompt, transcript }.Where(s => !string.IsNullOrWhiteSpace(s)));
        var rawLines = source.Split(['\r', '\n', '•', ';'], StringSplitOptions.RemoveEmptyEntries)
            .Select(l => Regex.Replace(l, @"^\s*(?:\[\d{1,2}:\d{2}\]|\d{1,2}:\d{2}\s*\||\d+[.)\-]\s*)", "").Trim())
            .Where(l => l.Length >= 16 && l.Length <= 140)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(6)
            .ToList();

        if (rawLines.Count >= 4) return rawLines;

        return isHindi
            ? [
                $"{topic} के लिए सही Foundation और Settings तय करें",
                "Audience और Search Intent के हिसाब से Clear Packaging बनाएं",
                "High-CTR Thumbnail और पहले 15 सेकंड का Hook मज़बूत रखें",
                "Consistent Workflow और Playlist Strategy से Watch Time बढ़ाएं",
                "Analytics और Viewer Comments से हर हफ्ते सुधार करें"
            ]
            : [
                $"Lock in the core foundation & settings for {topic}",
                "Align titles, metadata, and packaging with real viewer search intent",
                "Upgrade your opening 15-second hook and high-contrast thumbnail",
                "Build repeatable workflows and playlists to multiply session time",
                "Audit analytics and pinned comment feedback weekly"
            ];
    }

    private static void EnsureCommunityDefaults(RemakeDeliveryJob job, bool isHindi)
    {
        if (job.CommunityPack.PollOptions.Count < 2)
        {
            job.CommunityPack.PollOptions = isHindi
                ? [
                    "सब कुछ पहले से ठीक है (Pro Setup! 🔥)",
                    "2–3 सुधार आज ही करूँगा ⚡",
                    "पूरा नया Setup करना है 🚀",
                    "पहले पूरा Video देखूँगा 👀"
                ]
                : [
                    "Already dialed in (Pro Setup! 🔥)",
                    "Fixing 2–3 key gaps today ⚡",
                    "Overhauling my full setup 🚀",
                    "Watching the full guide first 👀"
                ];
        }
        if (job.CommunityPack.CardHighlights.Count == 0)
        {
            job.CommunityPack.CardHighlights = job.FullScenes
                .Where(s => s.Number > 0)
                .Take(4)
                .Select(s => Truncate(s.Title, 44))
                .ToList();
        }
    }

    private static AiPlanDto? TryParsePlanJson(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var text = raw.Trim();
        var fence = Regex.Match(text, @"```(?:json)?\s*([\s\S]*?)```", RegexOptions.IgnoreCase);
        if (fence.Success) text = fence.Groups[1].Value.Trim();
        var start = text.IndexOf('{');
        var end = text.LastIndexOf('}');
        if (start < 0 || end <= start) return null;
        try
        {
            return JsonSerializer.Deserialize<AiPlanDto>(text[start..(end + 1)], JsonOptions);
        }
        catch
        {
            return null;
        }
    }

    private static string DeriveCoreTopic(RemakePlanInput input)
    {
        if (!string.IsNullOrWhiteSpace(input.SourceTitle))
            return Truncate(input.SourceTitle.Trim(), 64);
        if (!string.IsNullOrWhiteSpace(input.CustomContentPrompt))
        {
            var firstLine = input.CustomContentPrompt.Split(['\r', '\n', '.'], StringSplitOptions.RemoveEmptyEntries).FirstOrDefault()?.Trim();
            if (!string.IsNullOrWhiteSpace(firstLine))
                return Truncate(firstLine, 64);
        }
        return "YouTube Creator Growth Strategy";
    }

    private static string SanitizeTitle(string? candidate, string fallback)
    {
        var clean = string.IsNullOrWhiteSpace(candidate) ? fallback : candidate.Trim();
        clean = Regex.Replace(clean, @"\s+", " ");
        return clean.Length <= YouTubePublishValidator.MaxTitleLength
            ? clean
            : clean[..(YouTubePublishValidator.MaxTitleLength - 1)].TrimEnd() + "!";
    }

    private static string EnsureShortTitle(string? candidate, string topic, bool isHindi)
    {
        var t = string.IsNullOrWhiteSpace(candidate)
            ? (isHindi ? $"{Truncate(topic, 48)} 😱 #Shorts" : $"{Truncate(topic, 52)} #Shorts")
            : candidate.Trim();
        if (!t.Contains("#Shorts", StringComparison.OrdinalIgnoreCase))
            t = $"{Truncate(t, 88)} #Shorts";
        return SanitizeTitle(t, $"{Truncate(topic, 50)} #Shorts");
    }

    private static List<string> SanitizeTags(IEnumerable<string>? rawTags, string topic, string handle)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var result = new List<string>();
        var totalChars = 0;

        var candidates = (rawTags ?? []).Append(topic);
        if (!string.IsNullOrWhiteSpace(handle))
            candidates = candidates.Append(handle.TrimStart('@'));

        foreach (var raw in candidates)
        {
            var t = Regex.Replace(raw ?? string.Empty, @"[#<>""]+", "").Trim();
            if (t.Length < 2 || t.Length > 48 || !seen.Add(t)) continue;
            var added = t.Length + (result.Count > 0 ? 1 : 0);
            if (totalChars + added > 460) break;
            result.Add(t);
            totalChars += added;
            if (result.Count >= 18) break;
        }
        return result;
    }

    private static List<string> SanitizeHashtags(IEnumerable<string>? rawTags, string topic)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var list = new List<string>();
        foreach (var raw in rawTags ?? [])
        {
            var token = Regex.Replace((raw ?? string.Empty).Trim(), @"[^A-Za-z0-9_\u0900-\u097F]", "");
            if (token.Length < 2) continue;
            var tag = "#" + token;
            if (seen.Add(tag)) list.Add(tag);
            if (list.Count >= 6) break;
        }
        if (list.Count == 0)
        {
            var fallback = Regex.Replace(topic, @"[^A-Za-z0-9]", "");
            if (fallback.Length >= 3) list.Add("#" + fallback[..Math.Min(20, fallback.Length)]);
            list.Add("#YouTubeTips");
            list.Add("#CreatorGrowth");
        }
        return list;
    }

    private static string CleanSpokenNarration(string? text)
    {
        var clean = Regex.Replace(text ?? string.Empty, @"\[[^\]]+\]", " ");
        clean = Regex.Replace(clean, @"\s+", " ").Trim();
        return clean;
    }

    private static bool IsHindi(string? lang) =>
        string.IsNullOrWhiteSpace(lang) || lang.StartsWith("hi", StringComparison.OrdinalIgnoreCase);

    private static string NormalizeTheme(string? raw, int idx, int total) => (raw ?? "").Trim().ToLowerInvariant() switch
    {
        "hero_hook" or "light_studio" or "dark_security" or "dark_myths" or "hero_growth" => raw!.Trim().ToLowerInvariant(),
        _ => idx == 0 ? "hero_hook" : idx == total - 1 ? "hero_growth" : "light_studio"
    };

    private static string NormalizeVisualKind(string? raw, int idx, int total) => (raw ?? "").Trim().ToLowerInvariant() switch
    {
        "hook_chart" or "checklist_card" or "split_compare" or "steps_cards" or "myths_grid" or "outro_cta" => raw!.Trim().ToLowerInvariant(),
        _ => idx == 0 ? "hook_chart" : idx == total - 1 ? "outro_cta" : "checklist_card"
    };

    private static string NormalizeTone(string? raw) => (raw ?? "").Trim().ToLowerInvariant() switch
    {
        "ok" or "warn" or "danger" or "gold" => raw!.Trim().ToLowerInvariant(),
        _ => "ok"
    };

    private static bool IsHexColor(string? s) => !string.IsNullOrWhiteSpace(s) && HexColorRegex().IsMatch(s.Trim());

    private static string PaletteForBeat(int idx) => (idx % 5) switch
    {
        0 => "#EF4444",
        1 => "#F59E0B",
        2 => "#3B82F6",
        3 => "#10B981",
        _ => "#FACC15"
    };

    private static string Fallback(string? value, string fallback) => string.IsNullOrWhiteSpace(value) ? fallback : value.Trim();
    private static string Truncate(string s, int max) => s.Length <= max ? s : s[..(max - 1)].TrimEnd() + "…";
    private static string TruncateUpper(string s, int max) => Truncate(s, max).ToUpperInvariant();
    private static string TrimTo(string? s, int max) => string.IsNullOrWhiteSpace(s) ? string.Empty : (s.Length <= max ? s.Trim() : s[..max].Trim());

    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex HexColorRegex();

    private sealed class AiPlanDto
    {
        public string? Title { get; set; }
        public string? ShortTitle { get; set; }
        public List<string>? Tags { get; set; }
        public List<string>? Hashtags { get; set; }
        public string? PinnedComment { get; set; }
        public ThumbnailDto? Thumbnail { get; set; }
        public List<SceneDto>? FullScenes { get; set; }
        public List<MythDto>? FakeMyths { get; set; }
        public List<ShortBeatDto>? ShortBeats { get; set; }
        public CommunityDto? CommunityPack { get; set; }
    }

    private sealed class ThumbnailDto
    {
        public string? TopHeadline { get; set; }
        public string? HighlightBadge { get; set; }
        public string? LeftMetric { get; set; }
        public string? LeftSubline { get; set; }
        public string? RightMetric { get; set; }
        public string? RightSubline { get; set; }
        public string? FooterTag { get; set; }
    }

    private sealed class CalloutDto
    {
        public string? Badge { get; set; }
        public string? Text { get; set; }
        public string? Tone { get; set; }
    }

    private sealed class SceneDto
    {
        public int? Number { get; set; }
        public string? ActLabel { get; set; }
        public string? Breadcrumb { get; set; }
        public string? ChapterTitle { get; set; }
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string? Theme { get; set; }
        public string? VisualKind { get; set; }
        public string? PanelTitle { get; set; }
        public List<string>? Points { get; set; }
        public List<string>? LeftItems { get; set; }
        public List<string>? RightItems { get; set; }
        public List<CalloutDto>? Callouts { get; set; }
        public string? Narration { get; set; }
    }

    private sealed class MythDto
    {
        public int? Number { get; set; }
        public string? Claim { get; set; }
        public string? Verdict { get; set; }
    }

    private sealed class ShortBeatDto
    {
        public string? Badge { get; set; }
        public string? Headline { get; set; }
        public string? Subline { get; set; }
        public string? AccentHex { get; set; }
        public string? PathLabel { get; set; }
        public string? WrongLabel { get; set; }
        public string? WrongValue { get; set; }
        public string? RightLabel { get; set; }
        public string? RightValue { get; set; }
        public string? Narration { get; set; }
    }

    private sealed class CommunityDto
    {
        public string? PostText { get; set; }
        public List<string>? PollOptions { get; set; }
        public string? CardHeadline { get; set; }
        public string? CardSubheadline { get; set; }
        public string? CardScorePrompt { get; set; }
        public List<string>? CardHighlights { get; set; }
    }
}
