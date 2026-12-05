using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Stories;
using AnimStudio.Domain.System;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// The dialogue template: the prompt handed to an outside AI, and cleaning what is pasted back into a post's dialogue.
/// </summary>
public sealed partial class EcosystemAutomationService
{
    /// <summary>
    /// The script template for a post, to copy into any outside AI (ChatGPT, Gemini, Claude...) and paste the reply back.
    /// For the story engines it is the Story Agent's own manual prompt for the post's linked run (full JSON shape: scenes,
    /// seconds, cast looks, camera, image prompts), available once that run's research is in. For Enhanced 3D it is a
    /// dialogue template in the <c>[Speaker]: line</c> form the procedural stage parses.
    /// </summary>
    public async Task<AutomationScriptTemplate> GetScriptTemplateAsync(
        string userId,
        string postId,
        AutomationVisualEngine engine,
        int? targetSeconds,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (IsProceduralVisualEngine(engine))
        {
            var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
            var userMemes = effects is not null && IsComedyAutomationPost(post, rule)
                ? await effects.ListByUserAsync(userId, 200, ct).ConfigureAwait(false)
                : [];
            return new AutomationScriptTemplate("dialogue", true,
                BuildDialogueTemplatePrompt(post, rule, targetSeconds ?? 0, userMemes), null);
        }

        if (string.IsNullOrWhiteSpace(post.AttachedStoryRunId))
            return new AutomationScriptTemplate("story", false, null, "Start a template story for this post first.");

        var run = await storyRuns.GetAsync(userId, post.AttachedStoryRunId, ct).ConfigureAwait(false);
        if (run.Status is not (StoryRunStatus.AwaitingScript or StoryRunStatus.ScriptReady))
        {
            var why = run.Status switch
            {
                StoryRunStatus.Failed or StoryRunStatus.Cancelled => "This story run stopped. Start a new template story.",
                StoryRunStatus.Completed => "This story is already finished.",
                _ when run.Research is null => "Researching the topic. The template is ready in a few seconds.",
                _ => "This story already has its script and is being made."
            };
            return new AutomationScriptTemplate("story", false, null, why);
        }
        if (run.Research is null)
            return new AutomationScriptTemplate("story", false, null, "Researching the topic. The template is ready in a few seconds.");

        var prompt = await storyRuns.ManualPromptAsync(userId, run.Id, ct).ConfigureAwait(false);
        return new AutomationScriptTemplate("story", true, prompt, null);
    }

    /// <summary>
    /// Takes the reply an outside AI wrote from the template. A story reply goes to the linked run, where the Story
    /// Agent's parser checks it like a model's own; the run then builds and renders on its own. A 3D reply is cleaned to
    /// its dialogue lines, kept as the post's script, and rendered straight away.
    /// </summary>
    public async Task<AutomationPost> SubmitScriptTemplateAsync(
        string userId,
        string postId,
        AutomationVisualEngine engine,
        string? reply,
        CancellationToken ct,
        int? targetSeconds = null,
        string? subtitlePreset = null,
        bool saveAsDraft = false,
        bool createProjectOnly = false)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");
        if (string.IsNullOrWhiteSpace(reply))
            throw EditingException.Invalid("reply-empty", "Paste the AI's reply first.");
        if (reply.Length > MaxTemplateReplyChars)
            throw EditingException.Invalid("reply-too-long", "That reply is far longer than any script. Paste only the answer.");

        if (IsProceduralVisualEngine(engine))
        {
            var script = CleanPastedDialogue(reply)
                ?? throw EditingException.Invalid("reply-no-dialogue",
                    "No dialogue lines found. Every line must look like [Character Name]: what they say.");

            var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
            post.Script = script;
            post.EnableCharacterDialogue = engine != AutomationVisualEngine.DevotionalImageReel;
            post.VisualEngine = engine;
            // The length picked in the wizard is the one the template was written for; keep it so re-renders match.
            if (targetSeconds is > 0)
                post.TargetSeconds = ClampStoredSeconds(targetSeconds.Value);
            if (!string.IsNullOrWhiteSpace(subtitlePreset))
                post.SubtitlePreset = NormalizeSubtitlePreset(subtitlePreset);
            if (saveAsDraft)
            {
                post.Status = AutomationPostStatus.PreparedPreview;
                post.StoryStageSummary = "Dialogue script draft saved";
                post.AttachedVideoSourceLabel = "3D Script Draft (Ready to render)";
                post.LastError = null;
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return post;
            }
            var effectiveMode = post.NarrativeMode != AutomationNarrativeMode.Auto
                ? post.NarrativeMode
                : rule?.NarrativeMode ?? AutomationNarrativeMode.Auto;
            var seconds = ResolvePostTargetSeconds(post, rule, effectiveMode, targetSeconds ?? 0);
            await AttachProceduralAnimatedVideoAsync(userId, post, rule, ProceduralSceneTheme.Auto, seconds, "720p", ct,
                keepScriptAsWritten: true, trackProgress: true).ConfigureAwait(false);
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return post;
        }

        if (string.IsNullOrWhiteSpace(post.AttachedStoryRunId))
            throw EditingException.Conflict("no-story-run", "Start a template story for this post first.");

        // Ownership of the run is checked again inside the Story Agent; its parser treats the reply as untrusted.
        var run = await storyRuns.SubmitScriptAsync(
            userId,
            post.AttachedStoryRunId,
            reply,
            ct,
            autoApprove: !saveAsDraft,
            renderWhenReady: createProjectOnly ? false : null).ConfigureAwait(false);
        if (!string.IsNullOrWhiteSpace(run.ProjectId))
            post.AttachedProjectId = run.ProjectId;

        var sceneCount = run.Script?.Scenes.Count ?? 0;
        var clipCount = run.Script?.Scenes.Count(s => s.HasAttachedClip) ?? 0;

        if (saveAsDraft || run.Status == StoryRunStatus.ScriptReady)
        {
            post.Status = AutomationPostStatus.PreparedPreview;
            post.StoryStageSummary = $"Draft ({sceneCount} scenes, {clipCount} clips)";
            post.StoryProgressPercent = 25;
            post.AttachedVideoSourceLabel = $"Story Draft ({clipCount}/{sceneCount} clips)";
        }
        else if (createProjectOnly)
        {
            post.Status = AutomationPostStatus.GeneratingVideo;
            post.StoryStageSummary = "Creating editable studio project";
            post.StoryProgressPercent = 18;
            post.AttachedVideoSourceLabel = "AI Story Studio (Building Editable Project...)";
        }
        else
        {
            post.Status = AutomationPostStatus.GeneratingVideo;
            post.StoryStageSummary = "Script received - building scenes";
            post.AttachedVideoSourceLabel = sceneCount > 0
                ? $"AI Story Studio (Template script, {sceneCount} scenes)"
                : "AI Story Studio (Template script)";
        }
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    /// <summary>
    /// Starts building (or creating an editable project for) a drafted Story Agent run attached to an automation post,
    /// carrying over clip-timing preferences after the creator uploads per-scene clips.
    /// </summary>
    public async Task<AutomationPost> BuildAttachedStoryDraftAsync(
        string userId,
        string postId,
        bool? matchClipDuration,
        bool? keepClipAudio,
        bool createProjectOnly,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");
        if (string.IsNullOrWhiteSpace(post.AttachedStoryRunId))
            throw EditingException.Conflict("no-story-run", "Save or start a template script draft for this post first.");

        var existingRun = await storyRuns.GetAsync(userId, post.AttachedStoryRunId, ct).ConfigureAwait(false);
        var prev = existingRun.Options;
        var nextOptions = new StoryBuildOptions
        {
            Narration = prev.Narration,
            MatchClipDuration = matchClipDuration ?? prev.MatchClipDuration,
            KeepClipAudio = keepClipAudio ?? prev.KeepClipAudio,
            VoiceProfileId = prev.VoiceProfileId,
            VoiceId = prev.VoiceId,
            SpeechEngine = prev.SpeechEngine,
            SpeechModel = prev.SpeechModel,
            SpeechStyle = prev.SpeechStyle,
            SpeechRate = prev.SpeechRate,
            CastVoices = prev.CastVoices,
            ClosestToMyVoice = prev.ClosestToMyVoice,
            Visuals = prev.Visuals,
            ImageStyle = prev.ImageStyle,
            Music = prev.Music,
            MusicSource = prev.MusicSource,
            UploadsAreAiMade = prev.UploadsAreAiMade,
            MusicQuery = prev.MusicQuery,
            MusicVolume = prev.MusicVolume,
            MusicPrompt = prev.MusicPrompt,
            LookStyle = prev.LookStyle,
            RenderWhenReady = !createProjectOnly,
            AutoApprove = true,
            ReviewSteps = prev.ReviewSteps,
            VideoSpeed = prev.VideoSpeed,
            AutoPace = prev.AutoPace,
            Pace = prev.Pace,
            ArtStyle = prev.ArtStyle,
            Dub = prev.Dub,
            StorageAssetIds = [.. prev.StorageAssetIds]
        };

        var updated = await storyRuns.BuildAsync(userId, post.AttachedStoryRunId, nextOptions, ct).ConfigureAwait(false);
        var clipCount = updated.Script?.Scenes.Count(s => s.HasAttachedClip) ?? 0;
        post.Status = AutomationPostStatus.GeneratingVideo;
        post.StoryProgressPercent = 18;
        post.StoryStageSummary = createProjectOnly
            ? "Creating editable studio project"
            : clipCount > 0 ? $"Building video with {clipCount} attached clip{(clipCount == 1 ? "" : "s")}" : "Building video from draft";
        post.AttachedVideoSourceLabel = createProjectOnly
            ? "AI Story Studio (Building Editable Project...)"
            : $"AI Story Studio ({clipCount} clips • Building...)";
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    private const int MaxTemplateReplyChars = 240_000;
    /// <summary>Enough for a 10-minute full video (about 72 lines) with room to spare.</summary>
    internal const int MaxPastedDialogueTurns = 450;

    /// <summary>Spoken words per second the voice engine averages (Hindi and English are close enough to share it).</summary>
    private const double SpokenWordsPerSecond = 2.4;
    private const int WordsPerDialogueLine = 20;

    /// <summary>
    /// The scene count, dialogue-line range and spoken-word budget that fill <paramref name="seconds"/> of video, so the
    /// template asks for a 3-minute story when 3 minutes was picked, not a fixed short-or-long bucket.
    /// </summary>
    internal static (int MinScenes, int MaxScenes, int MinLines, int MaxLines, int Words) DialogueBudget(int seconds)
    {
        var s = Math.Clamp(seconds, MinVideoSeconds, FullVideoMaxSeconds);
        var words = (int)(Math.Round(s * SpokenWordsPerSecond / 10.0) * 10);
        var lines = Math.Max(5, (int)Math.Round(words / (double)WordsPerDialogueLine));
        var minLines = Math.Max(5, lines - 1);
        var maxLines = Math.Min(MaxPastedDialogueTurns, lines + 2);
        // About one setting change every 36 seconds, up to what the 3D stage keeps.
        var minScenes = Math.Clamp((int)Math.Round(s / 36.0), 2, DialogueScriptParser.MaxScenes - 1);
        var maxScenes = Math.Min(DialogueScriptParser.MaxScenes, minScenes + 1);
        return (minScenes, maxScenes, minLines, maxLines, words);
    }

    private static bool IsComedyAutomationPost(AutomationPost post, AutomationRule? rule = null) =>
        post.SourceType == AutomationSourceType.FunnyComedy
        || rule?.SourceType == AutomationSourceType.FunnyComedy
        || ComedyChannelMatcher.IsComedyChannelHint(
            post.TargetChannelHandle, post.TargetChannelTitle,
            rule?.TargetChannelHandle, rule?.TargetChannelTitle);

    internal static string BuildDialogueTemplatePrompt(
        AutomationPost post,
        AutomationRule? rule,
        int explicitSeconds = 0,
        IReadOnlyList<AnimStudio.Domain.Effects.EffectClip>? userMemes = null)
    {
        var isEnglish = string.Equals(post.Language, "en", StringComparison.OrdinalIgnoreCase);
        var isComedy = IsComedyAutomationPost(post, rule);
        var effectiveMode = post.NarrativeMode != AutomationNarrativeMode.Auto
            ? post.NarrativeMode
            : rule?.NarrativeMode ?? AutomationNarrativeMode.Auto;
        var seconds = ResolvePostTargetSeconds(post, rule, effectiveMode, explicitSeconds);
        var budget = DialogueBudget(seconds);
        var isLong = seconds >= 95;
        var runtime = $"{seconds / 60}:{seconds % 60:00}";
        var turns = $"{budget.MinLines} to {budget.MaxLines}";
        var scenes = $"{budget.MinScenes} to {budget.MaxScenes}";
        var kind = isComedy ? (isLong ? "comedy skit compilation" : "viral comedy skit") : (isLong ? "complete story" : "short story");
        var narrator = isEnglish ? "Narrator" : "सूत्रधार";
        var comedyTone = post.ComedyStyle != ComedyToneStyle.Auto ? post.ComedyStyle : (rule?.ComedyStyle ?? ComedyToneStyle.Auto);
        var includeMemes = post.AutoInsertMemes && (rule?.AutoInsertMemes ?? true);
        var speakers = isComedy
            ? (!string.IsNullOrWhiteSpace(post.SpeakerAName) && !string.IsNullOrWhiteSpace(post.SpeakerBName)
                ? $"Main comedy duo: [{post.SpeakerAName!.Trim()}] and [{post.SpeakerBName!.Trim()}]. Optionally add 1 funny supporting character (e.g. [चायवाला] or [पड़ोसी])."
                : "Choose 2 sharp-tongued main buddies plus 1 funny bystander ([चायवाला], [पड़ोसी], or [दुकानदार]).")
            : (!string.IsNullOrWhiteSpace(post.SpeakerAName) && !string.IsNullOrWhiteSpace(post.SpeakerBName)
                ? $"Main characters: [{post.SpeakerAName!.Trim()}] and [{post.SpeakerBName!.Trim()}]. Add 1 to 3 supporting characters (sub-characters) if the story has them - a mother, a king, a guard, a villager, a god appearing."
                : "Choose 2 main characters who carry the story, plus 1 to 3 supporting characters (sub-characters) who really belong in it - family, king, sage, guard, villager, a deity appearing.");
        var language = isEnglish
            ? "Natural spoken English."
            : (isComedy
                ? "Colloquial spicy Hindi in Devanagari script matching the comedy tone below (NEVER stiff textbook Hindi or 'आप/महोदय'). Keep only URLs in Latin; scene and cast tags stay English."
                : "Pure spoken Hindi in Devanagari script. Keep only website URLs and exact times in their original form. Scene and cast lines may be in English.");
        var settings = isComedy
            ? "chai stall, comedy stage, village, modern city"
            : "temple, forest ashram, river ghat, himalaya, palace court, cosmos, village, battlefield, archive/library, modern city";
        var roles = isComedy
            ? "scholar, child, warrior, queen/mother, villager"
            : "king, queen/mother, sage, divine/god, child, warrior, scholar, villager";
        var stage = post.Stage;
        var location = AutomationStageScript.CleanLocation(stage?.LocationPrompt);
        var hasTemplate = !string.IsNullOrWhiteSpace(stage?.BackgroundTemplateAssetId);
        var placeRule = (hasTemplate, location) switch
        {
            (true, { } loc) => $"{Environment.NewLine}- PLACE: the whole story happens at: {loc}. A fixed background picture of this place is already used, so keep every scene there; use [SCENE] lines only to change time of day and mood.",
            (true, null) => $"{Environment.NewLine}- PLACE: a fixed background picture is already used for the whole video, so keep every scene in one place; use [SCENE] lines only to change time of day and mood.",
            (false, { } loc) => $"{Environment.NewLine}- PLACE: the story happens at: {loc}. The first [SCENE] line must describe this place.",
            _ => string.Empty
        };

        if (isComedy)
        {
            var craftBlock = ComedyCraftGuide.BuildPromptGuidance(
                comedyTone, post.Language, seconds, userMemes, includeMemes, isProceduralFormat: true);
            return $"""
                Write the complete script for a {seconds}-second ({runtime} min) {kind} as an animated 3D YouTube {(post.Format == AutomationVideoFormat.Wide ? "video (16:9)" : "Short (9:16)")}: a cast list, scene directions, spoken comedy banter, and mid-video reaction [MEME] beats.
                TARGET LENGTH: {seconds} seconds of rapid comic dialogue, about {budget.Words} spoken words total.

                TOPIC: {post.Title}
                SOURCE / CONTEXT: {post.SourceTitle}
                {(string.IsNullOrWhiteSpace(post.SourceSummary) ? string.Empty : $"FACTS: {post.SourceSummary}")}

                CURRENT DRAFT:
                {post.Script}

                {craftBlock}

                SCRIPT RULES
                - Language: {language}
                - {speakers}{placeRule}
                - CAST block first: one [CAST] line per character. Role is one of: {roles}. Look = comic outfit colours/props, e.g. "bright orange hoodie, messy hair, funky glasses".
                - Split into {scenes} brisk scenes using [SCENE]: setting | time of day | mood | IMAGE: background picture prompt (setting: {settings}; time: dawn, day, sunset, night). No people, no faces, no text in IMAGE prompt.
                - Write {turns} snappy dialogue lines (about 6-15 words each, ~{budget.Words} words altogether) with inline emotion tags like `(sarcastic)` or `(surprised)` at the start of lines when helpful.
                - Do NOT start with "नमस्कार" and do NOT end with a moral lecture!

                OUTPUT FORMAT - plain text lines ONLY. Do NOT answer in JSON, do NOT use a code block, and ignore any JSON shape from earlier in this chat.
                Every line starts with a [TAG]: exactly like these (no markdown fences, no commentary):
                [CAST]: {(string.IsNullOrWhiteSpace(post.SpeakerAName) ? "पप्पू भैया" : post.SpeakerAName)} | scholar | orange jacket, messy hair, oversized shades
                [CAST]: {(string.IsNullOrWhiteSpace(post.SpeakerBName) ? "बबलू यार" : post.SpeakerBName)} | child | yellow kurta, muffler, mischievous grin
                [SCENE]: chai stall | day | playful | IMAGE: lively Indian roadside chai tapri with steaming brass kettle, plastic stools, bright morning light, photorealistic 3D cartoon background, no people
                [पप्पू भैया]: (proud) ...
                [बबलू यार]: (sarcastic) ...
                [MEME]: {(userMemes is { Count: > 0 } ? userMemes[0].Name : "shocked_face")} | अरे बावले, यो के बोल दिया!
                [SCENE]: comedy stage | sunset | excited | IMAGE: colorful Indian comedy spot stage with warm tangerine spotlights, microphone stand, vertical 9:16, no people
                [बबलू यार]: (laughing) ...
                [पप्पू भैया]: (surprised) ...
                [MEME]: {(userMemes is { Count: > 1 } ? userMemes[1].Name : "khatam_tata_bye")} | ख़त्म... टाटा... बाय-बाय!
                """;
        }

        return $"""
            Write the complete script for a {seconds}-second ({runtime} min) {kind} as an animated 3D YouTube {(post.Format == AutomationVideoFormat.Wide ? "video (16:9)" : "Short (9:16)")}: a cast list, scene directions with realistic background images, and spoken dialogue.
            TARGET LENGTH: {seconds} seconds of speech, about {budget.Words} spoken words in total. Do not write a shorter version.

            TOPIC: {post.Title}
            SOURCE: {post.SourceTitle}
            {(string.IsNullOrWhiteSpace(post.SourceSummary) ? string.Empty : $"FACTS: {post.SourceSummary}")}

            CURRENT DRAFT (keep every fact, date, number and time from it):
            {post.Script}

            RULES
            - Language of the dialogue: {language}
            - {speakers}{placeRule}
            - CAST block first: one [CAST] line per character (main and supporting). Role is one of: {roles}. Look = outfit colours and ornaments, e.g. "saffron dhoti, gold crown, rudraksha mala".
            - Split the story into {scenes} scenes, one per moment of the story (each new event, place or turn of the plot is a new scene). Start each scene with one [SCENE] line BEFORE its dialogue: setting | time of day | mood | IMAGE: background picture prompt.
              Setting is one of: {settings}. Time is one of: dawn, day, sunset, night.
              When the moment has weather or action in the air, add "| FX: ..." before IMAGE with up to 3 of: rain, storm, lightning, dust, smoke, fire, embers, flood, snow, fog. Leave FX out of calm scenes.
            - Each IMAGE prompt is used on its own to make that scene's picture in an image tool, so make it complete and specific (25-45 words): the exact place, architecture and props from this moment of the story, light and weather, colour mood, camera angle, photorealistic cinematic style, {(post.Format == AutomationVideoFormat.Wide ? "16:9 wide frame" : "9:16 tall vertical frame")}. No people, no faces, no text: the characters are animated on top of the picture. Keep one consistent look across all scenes.
            - Write {turns} dialogue lines in total, each 15-28 words (about {budget.Words} words altogether), so everything is spoken in about {seconds} seconds.
            - Line 1 of scene 1: [{narrator}] gives a gripping hook: who, where, and why it matters.{(budget.MinScenes >= 3 ? $"{Environment.NewLine}- [{narrator}] may bridge two scenes with one short line; most lines still belong to the characters." : string.Empty)}
            - The characters act the story out (conflict -> turning point -> resolution), speaking to each other, not lecturing. Supporting characters speak at least once each.
            - Last line: [{narrator}] states the moral or takeaway in one sentence.
            - Character names stay identical on every line and match the CAST block exactly.

            OUTPUT FORMAT - plain text lines ONLY. Do NOT answer in JSON, do NOT use a code block, and ignore any JSON shape from earlier in this chat.
            Every line starts with a [TAG]: exactly like these, nothing else (no headings, no markdown, no notes):
            [CAST]: Character Name | role | look
            [CAST]: Character Name | role | look
            [CAST]: Supporting Name | role | look
            [SCENE]: forest ashram | dawn | serene | IMAGE: misty forest hermitage with a thatched hut under banyan trees, golden rays through the leaves
            [{narrator}]: ...
            [Character Name]: ...
            [Character Name]: ...
            [SCENE]: palace court | day | tense | IMAGE: grand carved marble royal court with silk drapes and a golden throne
            [Supporting Name]: ...
            [Character Name]: ...
            [{narrator}]: ...
            """;
    }

    /// <summary>
    /// Keeps only the <c>[Speaker]: line</c> lines of a pasted reply (code fences, headings and notes dropped), each made a
    /// safe single line. Null when fewer than three dialogue lines are found.
    /// </summary>
    internal static string? CleanPastedDialogue(string reply)
    {
        // Outside AIs sometimes answer the dialogue template in the Story Agent's JSON shape (a chat that saw a story
        // template earlier). Turn that JSON into the same [Speaker]: line form so it is checked by the one line parser.
        return CleanPastedDialogueLines(reply)
            ?? (StoryJsonToDialogueLines(reply) is { } converted ? CleanPastedDialogueLines(converted) : null);
    }

    private static string? CleanPastedDialogueLines(string reply)
    {
        var kept = new List<string>();
        var spoken = 0;
        var directives = 0;
        foreach (var raw in reply.Replace("\r", string.Empty).Split('\n'))
        {
            var line = raw.Trim().TrimStart('-', '*', '•', ' ').Replace("**", string.Empty).Trim();
            var match = PastedDialogueLine().Match(line);
            if (!match.Success) continue;

            var speaker = AiOutputSanitizer.ToSafeLine(match.Groups[1].Value, 34);
            if (string.IsNullOrWhiteSpace(speaker)) continue;
            // Scene lines carry a full picture prompt after the setting, time and mood.
            var text = AiOutputSanitizer.ToSafeLine(match.Groups[2].Value, SceneDirectives.IsDirectiveTag(speaker) ? 600 : 400);
            if (string.IsNullOrWhiteSpace(text)) continue;

            // [CAST], [SCENE], and [MEME] stage directions are kept (never spoken); they don't count as dialogue.
            if (SceneDirectives.IsDirectiveTag(speaker!))
            {
                if (directives >= MaxPastedDirectives) continue;
                directives++;
                kept.Add($"[{(SceneDirectives.IsSceneTag(speaker!) ? "SCENE" : "CAST")}]: {text}");
                continue;
            }
            if (SceneDirectives.IsMemeTag(speaker))
            {
                if (directives >= MaxPastedDirectives + DialogueScriptParser.MaxMemeCues) continue;
                directives++;
                kept.Add($"[MEME]: {text}");
                continue;
            }
            if (speaker.Equals("ACTION", StringComparison.OrdinalIgnoreCase)
                || speaker.Equals("SHOT", StringComparison.OrdinalIgnoreCase)
                || speaker.Equals("STAGE", StringComparison.OrdinalIgnoreCase)
                || speaker.Equals("CAMERA", StringComparison.OrdinalIgnoreCase))
            {
                kept.Add($"[{speaker.ToUpperInvariant()}]: {text}");
                continue;
            }

            if (spoken >= MaxPastedDialogueTurns) continue;
            spoken++;
            kept.Add($"[{speaker}]: {text}");
        }
        return spoken >= 3 ? string.Join('\n', kept) : null;
    }

    /// <summary>
    /// Reads a Story-Agent-style JSON reply (<c>cast[]</c>, <c>scenes[].lines[]</c>) and writes it as
    /// <c>[CAST]</c> / <c>[SCENE]</c> / <c>[Speaker]: text</c> lines. Null when the reply is not such JSON.
    /// Every value is untrusted: it is flattened to one line here and sanitised again by the line parser.
    /// </summary>
    private static string? StoryJsonToDialogueLines(string reply)
    {
        var start = reply.IndexOf('{');
        var end = reply.LastIndexOf('}');
        if (start < 0 || end <= start) return null;

        System.Text.Json.JsonDocument doc;
        try
        {
            doc = System.Text.Json.JsonDocument.Parse(reply.AsMemory(start, end - start + 1), new System.Text.Json.JsonDocumentOptions
            {
                AllowTrailingCommas = true,
                CommentHandling = System.Text.Json.JsonCommentHandling.Skip,
                MaxDepth = 16
            });
        }
        catch (System.Text.Json.JsonException)
        {
            return null; // Not JSON: the caller reports "no dialogue lines found".
        }

        using (doc)
        {
            var root = doc.RootElement;
            if (root.ValueKind != System.Text.Json.JsonValueKind.Object) return null;
            if (JsonProp(root, "script") is { ValueKind: System.Text.Json.JsonValueKind.Object } wrapped) root = wrapped;
            if (JsonProp(root, "scenes") is not { ValueKind: System.Text.Json.JsonValueKind.Array } scenes) return null;

            var isHindi = reply.Any(c => c is >= 'ऀ' and <= 'ॿ');
            var narrator = isHindi ? "सूत्रधार" : "Narrator";
            var output = new List<string>();

            if (JsonProp(root, "cast") is { ValueKind: System.Text.Json.JsonValueKind.Array } cast)
            {
                foreach (var member in cast.EnumerateArray().Take(8))
                {
                    var name = SpeakerName(JsonText(member, "name"));
                    if (name is null) continue;
                    var role = Flat(JsonText(member, "role")) ?? string.Join(' ',
                        new[] { Flat(JsonText(member, "age")), Flat(JsonText(member, "gender")) }.Where(v => v is not null));
                    var look = Flat(JsonText(member, "look")) ?? Flat(JsonText(member, "outfit")) ?? Flat(JsonText(member, "description"));
                    output.Add($"[CAST]: {name} | {role} | {look}".TrimEnd(' ', '|'));
                }
            }

            foreach (var scene in scenes.EnumerateArray().Take(DialogueScriptParser.MaxScenes))
            {
                if (scene.ValueKind != System.Text.Json.JsonValueKind.Object) continue;
                var setting = Flat(JsonText(scene, "setting")) ?? Flat(JsonText(scene, "headline")) ?? "scene";
                var time = Flat(JsonText(scene, "time")) ?? Flat(JsonText(scene, "timeOfDay"));
                var mood = Flat(JsonText(scene, "mood"));
                var image = Flat(JsonText(scene, "imagePrompt"));
                var head = string.Join(" | ", new[] { setting, time, mood }.Where(v => v is not null));
                output.Add(image is null ? $"[SCENE]: {head}" : $"[SCENE]: {head} | IMAGE: {image}");

                var wroteLine = false;
                if (JsonProp(scene, "lines") is { ValueKind: System.Text.Json.JsonValueKind.Array } lines)
                {
                    foreach (var line in lines.EnumerateArray())
                    {
                        var text = Flat(JsonText(line, "text"));
                        if (text is null) continue;
                        var speaker = SpeakerName(JsonText(line, "speaker")) ?? narrator;
                        if (speaker.Equals("narrator", StringComparison.OrdinalIgnoreCase)) speaker = narrator;
                        var emotion = Flat(JsonText(line, "emotion"));
                        output.Add(emotion is null ? $"[{speaker}]: {text}" : $"[{speaker}]: ({emotion}) {text}");
                        wroteLine = true;
                    }
                }
                if (!wroteLine && Flat(JsonText(scene, "narration")) is { } narration)
                    output.Add($"[{narrator}]: {narration}");
            }

            return output.Count > 0 ? string.Join('\n', output) : null;
        }

        static System.Text.Json.JsonElement? JsonProp(System.Text.Json.JsonElement element, string name)
        {
            if (element.ValueKind != System.Text.Json.JsonValueKind.Object) return null;
            foreach (var p in element.EnumerateObject())
                if (string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase)) return p.Value;
            return null;
        }

        static string? JsonText(System.Text.Json.JsonElement element, string name) =>
            JsonProp(element, name) is { ValueKind: System.Text.Json.JsonValueKind.String } v ? v.GetString() : null;

        // One line, no characters that would break the [Tag]: a | b | c structure of the generated line.
        static string? Flat(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var flat = string.Join(' ', value.Split(['\r', '\n', '\t', '|'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
            return flat.Length == 0 ? null : flat;
        }

        static string? SpeakerName(string? value)
        {
            var flat = Flat(value?.Replace('[', ' ').Replace(']', ' ').Replace(':', ' '));
            return flat is { Length: >= 2 and <= 34 } ? flat : null;
        }
    }

    /// <summary>Cast lines (up to 8) plus one [SCENE] line per scene (up to 12).</summary>
    private const int MaxPastedDirectives = 8 + DialogueScriptParser.MaxScenes;

    [System.Text.RegularExpressions.GeneratedRegex(@"^\[([^\[\]]{2,34})\]\s*:\s*(.+)$")]
    private static partial System.Text.RegularExpressions.Regex PastedDialogueLine();
}
