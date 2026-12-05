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
/// Rendering a post's video: reusing a finished render, enriching thin dialogue, and the procedural animated render itself.
/// </summary>
public sealed partial class EcosystemAutomationService
{
    private async Task<RenderJob?> ResolveUsableRenderJobAsync(string userId, AutomationPost post, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(post.AttachedRenderJobId))
        {
            var job = await renderJobs.GetAsync(post.AttachedRenderJobId, ct).ConfigureAwait(false);
            if (job is { OutputStorageKey: { Length: > 0 } key, Status: RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings }
                && await ObjectExistsAsync(key, ct).ConfigureAwait(false))
            {
                var proj = await projects.GetAsync(job.ProjectId, ct).ConfigureAwait(false);
                if (proj is not null && string.Equals(proj.UserId, userId, StringComparison.Ordinal))
                    return job;
            }
        }

        if (!string.IsNullOrWhiteSpace(post.AttachedHandoffId))
        {
            var h = await handoffs.GetAsync(post.AttachedHandoffId, ct).ConfigureAwait(false);
            if (h is not null && !h.JobId.StartsWith("drive-", StringComparison.Ordinal))
            {
                var job = await renderJobs.GetAsync(h.JobId, ct).ConfigureAwait(false);
                if (job is { OutputStorageKey: { Length: > 0 } key, Status: RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings }
                    && await ObjectExistsAsync(key, ct).ConfigureAwait(false))
                {
                    return job;
                }
            }
        }

        return null;
    }

    private async Task<(bool Attached, bool StartedAi)> TryResolveVideoAsync(
        string userId,
        AutomationRule rule,
        AutomationPost post,
        IReadOnlyList<PhoneHandoff> userHandoffs,
        HashSet<string> alreadyReservedHandoffs,
        IReadOnlyList<RenderJob> userRenders,
        bool useClipTemplates = true,
        CancellationToken ct = default)
    {
        if (rule.VideoStrategy == AutomationVideoStrategy.ManualAttachOnly)
            return (false, false);

        var effectiveStrategyEngine = post.VisualEngine != AutomationVisualEngine.Auto
            ? post.VisualEngine
            : rule.VisualEngine;

        if ((rule.VideoStrategy == AutomationVideoStrategy.PreferClipTemplatesWithGeminiVoice
                || effectiveStrategyEngine == AutomationVisualEngine.ClipTemplateVoiceover)
            && rule.Mode != AutomationPostMode.PreviewOnly)
        {
            try
            {
                if (await TryAttachClipTemplateVoiceoverAsync(
                        userId, post, rule, null, null, null, null, throwIfNoTemplates: false, ct).ConfigureAwait(false))
                {
                    return (true, false);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                post.Notes = $"Clip template voiceover deferred: {ex.Message}";
            }
        }

        if (rule.VideoStrategy is AutomationVideoStrategy.PreferUnusedDriveClipThenAiRender or AutomationVideoStrategy.PreferUnusedDriveClipOnly)
        {
            var clip = userHandoffs
                .Where(h => h.State != PhoneHandoffState.Cancelled
                            && !h.DriveMissing
                            && !h.Archived
                            && h.UsedAt is null
                            && !alreadyReservedHandoffs.Contains(h.Id)
                            && (h.DriveFileId is not null || !string.IsNullOrWhiteSpace(h.JobId))
                            && IsDriveClipValidForPost(h, post))
                .OrderByDescending(h => !string.IsNullOrWhiteSpace(rule.TopicId) && string.Equals(h.TopicId, rule.TopicId, StringComparison.Ordinal))
                .ThenByDescending(h => !string.IsNullOrWhiteSpace(rule.TopicName) && string.Equals(h.Topic, rule.TopicName, StringComparison.OrdinalIgnoreCase))
                .ThenBy(h => h.CreatedAt)
                .FirstOrDefault(h =>
                    string.IsNullOrWhiteSpace(rule.TopicId)
                    || string.Equals(h.TopicId, rule.TopicId, StringComparison.Ordinal)
                    || (!string.IsNullOrWhiteSpace(rule.TopicName) && string.Equals(h.Topic, rule.TopicName, StringComparison.OrdinalIgnoreCase)));

            if (clip is not null)
            {
                post.AttachedHandoffId = clip.Id;
                post.AttachedHandoffTitle = clip.Title;
                post.AttachedRenderJobId = !clip.JobId.StartsWith("drive-", StringComparison.Ordinal) ? clip.JobId : null;
                post.AttachedVideoSourceLabel = string.IsNullOrWhiteSpace(clip.Topic)
                    ? $"Drive Library: {clip.Title}"
                    : $"Drive [{clip.Topic}]: {clip.Title}";
                post.Status = AutomationPostStatus.VideoReadyForReview;
                return (true, false);
            }
        }

        if (useClipTemplates
            && rule.Mode != AutomationPostMode.PreviewOnly
            && effectiveStrategyEngine == AutomationVisualEngine.Auto
            && rule.VideoStrategy is AutomationVideoStrategy.PreferUnusedDriveClipThenAiRender or AutomationVideoStrategy.AutoGenerateAnimated3DVideo)
        {
            try
            {
                if (await TryAttachClipTemplateVoiceoverAsync(
                        userId, post, rule, null, null, null, null, throwIfNoTemplates: false, ct).ConfigureAwait(false))
                {
                    return (true, false);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                post.Notes = $"Auto clip template voiceover deferred: {ex.Message}";
            }
        }

        if (rule.VideoStrategy == AutomationVideoStrategy.PreferFinishedRenderJob)
        {
            var render = userRenders
                .FirstOrDefault(r => !string.IsNullOrWhiteSpace(rule.TopicId) && string.Equals(r.TopicId, rule.TopicId, StringComparison.Ordinal));
            if (render is not null)
            {
                post.AttachedRenderJobId = render.Id;
                post.AttachedHandoffTitle = render.Name ?? render.Id;
                post.AttachedVideoSourceLabel = $"Studio Render: {render.Name ?? render.Id}";
                post.Status = AutomationPostStatus.VideoReadyForReview;
                return (true, false);
            }
        }

        if ((rule.VideoStrategy == AutomationVideoStrategy.AutoGenerateAnimated3DVideo
                || (IsProceduralVisualEngine(effectiveStrategyEngine)
                    && rule.VideoStrategy is AutomationVideoStrategy.PreferUnusedDriveClipThenAiRender or AutomationVideoStrategy.AutoGenerateStoryVideo))
            && rule.Mode != AutomationPostMode.PreviewOnly)
        {
            try
            {
                await AttachProceduralAnimatedVideoAsync(userId, post, rule, ProceduralSceneTheme.Auto, 0, null, ct).ConfigureAwait(false);
                return (true, false);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                post.Notes = $"Auto procedural video deferred: {ex.Message}";
            }
        }

        if ((rule.VideoStrategy is AutomationVideoStrategy.PreferUnusedDriveClipThenAiRender or AutomationVideoStrategy.AutoGenerateStoryVideo)
            && rule.Mode != AutomationPostMode.PreviewOnly)
        {
            try
            {
                var run = await StartStoryRunForPostAsync(userId, post, rule, ct).ConfigureAwait(false);
                post.AttachedStoryRunId = run.Id;
                post.AttachedVideoSourceLabel = $"AI Story Agent ({run.Status})";
                post.Status = AutomationPostStatus.GeneratingVideo;
                return (false, true);
            }
            catch (StoryRunException ex)
            {
                try
                {
                    await AttachProceduralAnimatedVideoAsync(userId, post, rule, ProceduralSceneTheme.Auto, 0, null, ct).ConfigureAwait(false);
                    post.Notes = $"Generated built-in 3D animation (Story Agent deferred: {ex.Message})";
                    return (true, false);
                }
                catch (Exception procEx) when (procEx is not OperationCanceledException)
                {
                    post.Notes = $"Auto-video deferred: {ex.Message}";
                }
            }
        }

        return (false, false);
    }

    private async Task EnsureRichPostDialogueBeforeRenderAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        int durationSeconds,
        CancellationToken ct)
    {
        var effectiveLang = string.IsNullOrWhiteSpace(post.Language)
            ? (string.IsNullOrWhiteSpace(rule?.Language) ? "hi" : rule!.Language.Trim().ToLowerInvariant())
            : post.Language.Trim().ToLowerInvariant();
        post.Language = effectiveLang;

        if (post.SourceType == AutomationSourceType.DevotionalPrarthana || IsDevotionalReelPost(post, rule))
            return;

        var dialogueEnabled = post.EnableCharacterDialogue || (rule?.EnableCharacterDialogue ?? true);
        if (!dialogueEnabled) return;

        var isWide = post.Format == AutomationVideoFormat.Wide;
        if (!AutomationContentComposer.NeedsHindiDialogueUpgrade(post.SourceType, effectiveLang, post.Title, post.Script, isWide))
            return;

        var effectiveRule = rule ?? new AutomationRule
        {
            UserId = userId,
            Name = post.RuleName,
            SourceType = post.SourceType,
            VideoFormat = post.Format,
            Language = effectiveLang,
            TargetSeconds = durationSeconds > 0 ? durationSeconds : (isWide ? 140 : 62),
            EnableCharacterDialogue = true,
            SpeakerAName = post.SpeakerAName,
            SpeakerBName = post.SpeakerBName,
            SubtitlePreset = post.SubtitlePreset ?? "event-glow"
        };

        var draft = new ComposedAutomationContent(
            post.SourceItemKey,
            post.SourceTitle,
            post.SourceSummary,
            post.Title,
            post.Script,
            post.AiVideoPrompt,
            post.AiThumbnailPrompt,
            post.Description,
            post.PinnedComment,
            post.Tags,
            post.PrimaryDestinationUrl,
            post.TrackedFunnelUrls,
            post.CommunityPostText,
            post.CommunityPollOptions?.ToArray(),
            post.HeaderBannerText,
            post.EventColorHex);

        var (refined, usedAi) = await TryRefineWithAiAsync(userId, effectiveRule, draft, ct).ConfigureAwait(false);
        if (usedAi && !AutomationContentComposer.NeedsHindiDialogueUpgrade(post.SourceType, effectiveLang, refined.Title, refined.Script, isWideFormat: false))
        {
            post.Title = refined.Title;
            post.Script = refined.Script;
            post.AiVideoPrompt = refined.AiVideoPrompt;
            post.PinnedComment = refined.PinnedComment;
            post.GeneratedByAi = true;
            return;
        }

        var fallback = AutomationContentComposer.TryUpgradeLegacyPostToHindiDialogue(
            post.SourceType,
            effectiveLang,
            post.Title,
            post.Script,
            post.DateKey,
            post.PrimaryDestinationUrl,
            post.SpeakerAName,
            post.SpeakerBName);
        if (fallback is { } upgraded)
        {
            post.Title = upgraded.Title;
            post.Script = upgraded.Script;
            post.SpeakerAName = string.IsNullOrWhiteSpace(post.SpeakerAName) ? upgraded.SpeakerA : post.SpeakerAName;
            post.SpeakerBName = string.IsNullOrWhiteSpace(post.SpeakerBName) ? upgraded.SpeakerB : post.SpeakerBName;
        }
    }

    /// <summary>
    /// Renders and attaches an Enhanced 3D video. With <paramref name="trackProgress"/> (user-triggered renders on a post
    /// that already exists), the post is saved as <see cref="AutomationPostStatus.GeneratingVideo"/> with a live stage and
    /// percent while the render runs, so the hub can show progress. On failure those fields are put back and the post
    /// gets a readable <see cref="AutomationPost.LastError"/> before the error is rethrown.
    /// </summary>
    private async Task AttachProceduralAnimatedVideoAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        ProceduralSceneTheme theme,
        int durationSeconds,
        string? resolution,
        CancellationToken ct,
        bool keepScriptAsWritten = false,
        bool trackProgress = false)
    {
        if (!trackProgress)
        {
            await AttachProceduralAnimatedVideoCoreAsync(userId, post, rule, theme, durationSeconds, resolution, ct,
                keepScriptAsWritten, tracker: null).ConfigureAwait(false);
            return;
        }

        var previousStatus = post.Status;
        var previousStage = post.StoryStageSummary;
        var previousPercent = post.StoryProgressPercent;
        var previousStoryRunId = post.AttachedStoryRunId;
        var previousProjectId = post.AttachedProjectId;
        var tracker = new PostRenderProgressWriter(post, repository.UpsertPostAsync, clock, logger, ct);
        post.Status = AutomationPostStatus.GeneratingVideo;
        post.LastError = null;
        // This render replaces any earlier AI story run. While the old run stays linked, the overview poll and the
        // background worker read its (failed / finished) state and overwrite this post mid-render, so the hub never
        // sees the render's progress. Unlink it now; it is put back only if this render fails.
        post.AttachedStoryRunId = null;
        post.AttachedProjectId = null;
        await tracker.SaveNowAsync(ProceduralRenderStages.Dialogue,
            keepScriptAsWritten ? "Reading your pasted script" : "Writing character dialogue").ConfigureAwait(false);

        try
        {
            await AttachProceduralAnimatedVideoCoreAsync(userId, post, rule, theme, durationSeconds, resolution, ct,
                keepScriptAsWritten, tracker).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            await tracker.StopAsync().ConfigureAwait(false);
            post.Status = previousStatus;
            post.StoryStageSummary = previousStage;
            post.StoryProgressPercent = previousPercent;
            post.AttachedStoryRunId = previousStoryRunId;
            post.AttachedProjectId = previousProjectId;
            if (ex is not OperationCanceledException)
            {
                // RenderException messages are written for users; anything else stays generic (details are in the log).
                post.LastError = ex is AnimStudio.Domain.Errors.RenderException rex
                    ? $"Enhanced 3D render failed: {rex.Message}"
                    : "Enhanced 3D render failed. Please try again.";
            }
            post.UpdatedAtUtc = UtcNow;
            try
            {
                // The request may already be cancelled; the post must still leave the GeneratingVideo state.
                await repository.UpsertPostAsync(post, CancellationToken.None).ConfigureAwait(false);
            }
            catch (Exception saveEx)
            {
                logger.LogWarning(saveEx, "Could not reset automation post {PostId} after a failed 3D render.", post.Id);
            }
            throw;
        }
    }

    private async Task AttachProceduralAnimatedVideoCoreAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        ProceduralSceneTheme theme,
        int durationSeconds,
        string? resolution,
        CancellationToken ct,
        bool keepScriptAsWritten,
        PostRenderProgressWriter? tracker)
    {
        if (!keepScriptAsWritten)
            await EnsureRichPostDialogueBeforeRenderAsync(userId, post, rule, durationSeconds, ct).ConfigureAwait(false);

        var isDevotionalReel = IsDevotionalReelPost(post, rule);
        var effectiveMode = post.NarrativeMode != AutomationNarrativeMode.Auto
            ? post.NarrativeMode
            : rule?.NarrativeMode ?? AutomationNarrativeMode.Auto;
        var targetSeconds = ResolvePostTargetSeconds(post, rule, effectiveMode, durationSeconds);
        var duration = Math.Clamp(targetSeconds, 10, ProceduralVideoRequest.MaxSeconds);
        var footer = isDevotionalReel && !string.IsNullOrWhiteSpace(post.TargetChannelHandle)
            ? post.TargetChannelHandle.Trim()
            : !string.IsNullOrWhiteSpace(post.TargetChannelTitle)
                ? post.TargetChannelTitle
                : post.TrackedFunnelUrls.FirstOrDefault()?.Label;
        var palette = ProceduralEventPalette.Resolve(post.SourceType.ToString(), theme);
        var formatArg = post.Format switch
        {
            AutomationVideoFormat.Wide => "landscape",
            AutomationVideoFormat.CommunityPost => "square",
            _ => "vertical"
        };

        var stage = post.Stage ?? new AutomationStageSettings();
        var workspaceCfg = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var effectiveShowWatermark = post.ShowWatermark
            ?? rule?.ShowWatermark
            ?? (post.SourceType == AutomationSourceType.FunnyComedy || isDevotionalReel);
        var hasMultiSceneDirectives = !string.IsNullOrWhiteSpace(post.Script)
            && post.Script.Contains("[SCENE]:", StringComparison.OrdinalIgnoreCase);
        var preferFast2D = !hasMultiSceneDirectives
            && (isDevotionalReel
                || post.PreferFast2DAnimation
                || (rule?.PreferFast2DAnimation ?? false)
                || (post.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal
                    && workspaceCfg.PanchangUseFast2DAnimation));
        if (!hasMultiSceneDirectives
            && string.IsNullOrWhiteSpace(stage.BackgroundTemplateAssetId)
            && post.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal
            && !string.IsNullOrWhiteSpace(workspaceCfg.PanchangDefaultBackgroundAssetId))
        {
            stage = new AutomationStageSettings
            {
                BackgroundTemplateAssetId = workspaceCfg.PanchangDefaultBackgroundAssetId,
                SceneBackgroundAssetIds = stage.SceneBackgroundAssetIds,
                LocationPrompt = stage.LocationPrompt,
                LeftCharacter = stage.LeftCharacter,
                RightCharacter = stage.RightCharacter,
                IncludeBackgroundMusic = stage.IncludeBackgroundMusic,
                FollowScriptExactly = stage.FollowScriptExactly,
                ReviewSteps = stage.ReviewSteps,
                AttachedSongId = stage.AttachedSongId,
                BackgroundMotion = stage.BackgroundMotion,
                VoiceProfileId = stage.VoiceProfileId,
                PresentationMode = stage.PresentationMode,
                BgmVolumePercent = stage.BgmVolumePercent
            };
        }
        using var songLease = await MaterializeStageSongLeaseAsync(userId, stage.AttachedSongId, ct).ConfigureAwait(false);
        string? tempDir = null;
        string? spriteTempDir = null;
        List<string> bgPaths = [];
        var usingTemplate = false;
        if (!hasMultiSceneDirectives && !string.IsNullOrWhiteSpace(stage.BackgroundTemplateAssetId))
        {
            tracker?.Report(new ProceduralRenderProgress(ProceduralRenderStages.Dialogue + 4, "Fetching your background template"));
            (tempDir, bgPaths) = await MaterializeStorageImagesAsync(userId, [stage.BackgroundTemplateAssetId], ct).ConfigureAwait(false);
            usingTemplate = bgPaths.Count > 0;
            if (!usingTemplate)
                logger.LogWarning("Background template for automation post {PostId} is no longer available; using the default stage.", post.Id);
        }

        var usingScenePictures = false;
        if (!usingTemplate && stage.SceneBackgroundAssetIds.Count > 0)
        {
            tracker?.Report(new ProceduralRenderProgress(ProceduralRenderStages.Dialogue + 4,
                $"Fetching your {stage.SceneBackgroundAssetIds.Count} scene pictures"));
            (tempDir, bgPaths) = await MaterializeStorageImagesAsync(userId, stage.SceneBackgroundAssetIds, ct).ConfigureAwait(false);
            usingScenePictures = bgPaths.Count == stage.SceneBackgroundAssetIds.Count;
            if (!usingScenePictures)
            {
                // A missing picture would move every later scene onto the wrong one: use none rather than a shifted set.
                logger.LogWarning("Scene pictures for automation post {PostId}: {Found} of {Wanted} available; using the default stage.",
                    post.Id, bgPaths.Count, stage.SceneBackgroundAssetIds.Count);
                if (tempDir is not null)
                {
                    try { Directory.Delete(tempDir, recursive: true); } catch { /* best-effort scratch cleanup */ }
                }
                (tempDir, bgPaths) = (null, []);
            }
        }

        if (!usingTemplate && !usingScenePictures)
        {
            var assetIds = post.AttachedAssetIds.Count > 0 ? post.AttachedAssetIds : (rule?.AttachedAssetIds ?? []);
            if (assetIds.Count > 0)
                tracker?.Report(new ProceduralRenderProgress(ProceduralRenderStages.Dialogue + 4, "Fetching your storage images"));
            (tempDir, bgPaths) = await MaterializeStorageImagesAsync(userId, assetIds, ct).ConfigureAwait(false);
        }

        // If no scene photo/template was supplied on non-comedy content WITHOUT multi-scene [SCENE]: stages,
        // attach event poster artwork cleanly; multi-scene stories use rich WebGL 3D scene transitions instead.
        if (!hasMultiSceneDirectives
            && string.IsNullOrWhiteSpace(stage.BackgroundTemplateAssetId)
            && bgPaths.Count == 0
            && post.SourceType != AutomationSourceType.FunnyComedy)
        {
            await TryGenerateAndAttachEventBackgroundAsync(post, ct).ConfigureAwait(false);
            if (!string.IsNullOrWhiteSpace(post.Stage?.BackgroundTemplateAssetId))
            {
                stage = post.Stage;
                (tempDir, bgPaths) = await MaterializeStorageImagesAsync(userId, [stage.BackgroundTemplateAssetId], ct).ConfigureAwait(false);
                usingTemplate = bgPaths.Count > 0;
            }
        }

        // Multi-scene 3D WebGL stories natively build dedicated 3D environments (Temple + Shivling, ForestAshram,
        // RiverGhat, Cosmos, PalaceCourt, Archive Meridian Globe, ModernCity) without external AI hallucinations.
        var renderScript = AutomationStageScript.WithLocation(post.Script, stage.LocationPrompt);
        if (preferFast2D
            && bgPaths.Count == 0
            && post.EnableCharacterDialogue
            && post.SourceType != AutomationSourceType.FunnyComedy)
        {
            (tempDir, bgPaths) = await GenerateSceneBackdropsAsync(userId, post, rule, formatArg, tracker, ct, renderScript).ConfigureAwait(false);
        }
        try
        {
            var requestedVoiceId = stage.VoiceProfileId ?? post.VoiceProfileId ?? rule?.VoiceProfileId;
            var (verifiedVoiceId, _) = await ResolveOwnedVoiceProfileAsync(userId, requestedVoiceId, ct).ConfigureAwait(false);
            if (!usingTemplate && !usingScenePictures && bgPaths.Count == 0 && referenceVault is not null)
            {
                var bgCue = $"{post.Title} {post.SourceTitle} {stage.LocationPrompt}";
                var vaultBgIds = await referenceVault.MatchBackgroundAssetIdsAsync(userId, bgCue, 2, ct).ConfigureAwait(false);
                if (vaultBgIds.Count > 0)
                {
                    var (matchedBgDir, matchedBgPaths) = await MaterializeStorageImagesAsync(userId, vaultBgIds, ct).ConfigureAwait(false);
                    if (matchedBgPaths.Count > 0)
                    {
                        tempDir ??= matchedBgDir;
                        bgPaths.AddRange(matchedBgPaths);
                    }
                    else if (matchedBgDir is not null)
                    {
                        try { Directory.Delete(matchedBgDir, recursive: true); } catch { }
                    }
                }
            }

            IReadOnlyDictionary<string, ProceduralCharacterSpriteFiles>? charSprites = null;
            if (referenceVault is not null)
            {
                (spriteTempDir, charSprites) = await MaterializeMatchedCharacterSpritesAsync(
                    userId, post, rule, renderScript, ct).ConfigureAwait(false);
            }

            var stageEngine = isDevotionalReel ? AutomationVisualEngine.DevotionalImageReel : post.VisualEngine;
            var rendered = await proceduralVideoGenerator.GenerateAsync(userId, new ProceduralVideoRequest
            {
                Progress = tracker,
                Title = post.Title,
                Prompt = post.AiVideoPrompt,
                Script = renderScript,
                Theme = theme,
                VfxStyle = post.SourceType switch
                {
                    AutomationSourceType.FunnyComedy => ProceduralVfxStyle.ComedyBurst,
                    AutomationSourceType.DailyKatha or AutomationSourceType.HinduFestival or AutomationSourceType.DevotionalPrarthana => ProceduralVfxStyle.DivineAura,
                    AutomationSourceType.Pratiyogita => ProceduralVfxStyle.CyberNeon,
                    AutomationSourceType.AajKaItihaas => ProceduralVfxStyle.CinematicDrama,
                    _ => ProceduralVfxStyle.Auto
                },
                Format = formatArg,
                Resolution = string.IsNullOrWhiteSpace(resolution) ? "720p" : resolution.Trim(),
                DurationSeconds = duration,
                MaxDurationSeconds = stage.FollowScriptExactly ? null : MaxSecondsFor(post.Format),
                FollowScriptExactly = stage.FollowScriptExactly,
                StageLayout = AutomationStageScript.ToLayout(stage, usingTemplate || (isDevotionalReel && bgPaths.Count > 0), stageEngine),
                IncludeCaptions = true,
                IncludeAmbientAudio = stage.IncludeBackgroundMusic || songLease.Path is not null,
                CustomBgmPath = songLease.Path,
                BgmVolumePercent = stage.BgmVolumePercent ?? (isDevotionalReel ? 28 : post.SourceType is AutomationSourceType.DailyKatha or AutomationSourceType.HinduFestival or AutomationSourceType.DevotionalPrarthana ? 30 : null),
                IsSeamlessLoop = post.SourceType == AutomationSourceType.FunnyComedy || duration <= 30,
                IncludeSpeech = true,
                SpeechProviderId = string.IsNullOrWhiteSpace(post.SpeechProviderId) ? rule?.SpeechProviderId : post.SpeechProviderId,
                VoiceProfileId = verifiedVoiceId,
                Language = post.Language,
                FooterLabel = effectiveShowWatermark ? footer : null,
                ShowWatermark = effectiveShowWatermark,
                RenderEngine = ResolveEffectiveRenderEngine(post, rule, preferFast2D),
                EventType = post.SourceType.ToString(),
                TopCategoryLabel = post.HeaderBannerText ?? $"{palette.HeaderBadgeText} • {post.DateKey}",
                SubtitlePreset = NormalizeSubtitlePreset(post.SubtitlePreset),
                EnableCharacterDialogue = isDevotionalReel ? false : post.EnableCharacterDialogue,
                SpeakerAName = post.SpeakerAName ?? rule?.SpeakerAName,
                SpeakerBName = post.SpeakerBName ?? rule?.SpeakerBName,
                TopicId = post.TopicId ?? rule?.TopicId,
                BackgroundImagePaths = bgPaths,
                CharacterSprites = charSprites,
                SaveAsRenderJob = true,
                ReturnInlineBytes = false
            }, ct).ConfigureAwait(false);

            // The progress pump must be idle before this method changes the post again.
            if (tracker is not null)
                await tracker.StopAsync().ConfigureAwait(false);

            post.AttachedRenderJobId = rendered.RenderJobId;
            post.AttachedHandoffId = null;
            post.AttachedHandoffTitle = rendered.ThemeDisplayName;
            post.EventColorHex ??= palette.PrimaryHex;
            post.HeaderBannerText ??= $"{palette.HeaderBadgeText} • {post.DateKey}";
            var hasVoice = rendered.Summary?.Contains(", voice=", StringComparison.OrdinalIgnoreCase) == true;
            var hasVoiceWarning = !hasVoice && !string.IsNullOrWhiteSpace(rendered.SpeechWarning);
            var extras = (hasVoice ? " • Voice" : hasVoiceWarning ? " • Silent (voice failed)" : string.Empty)
                + (verifiedVoiceId is not null ? " • Custom Voice" : string.Empty)
                + (usingTemplate ? " • Your background" : string.Empty)
                + (usingScenePictures ? $" • {bgPaths.Count} scene pictures" : string.Empty)
                + (stage.IncludeBackgroundMusic ? string.Empty : " • No music");
            var engineBadge = isDevotionalReel
                ? "Devotional Image Reel"
                : rendered.EngineUsed switch
                {
                    "godot-3d" => "Godot 4 .NET Cinema",
                    "unity-3d" => "Unity 3D Batchmode",
                    "webgl-3d" => "3D Animated",
                    "cpu-fast" => "2D Fast Animated",
                    _ => preferFast2D ? "2D Fast Animated" : "3D Animated"
                };
            post.AttachedVideoSourceLabel = $"{engineBadge} ({rendered.ThemeDisplayName}, {rendered.DurationSeconds:0}s{extras})";
            if (hasVoiceWarning)
            {
                var voiceAlert = $"Voice unavailable: {rendered.SpeechWarning} Check your configured Speech provider / API key / quota in Admin -> AI Providers, then regenerate.";
                if (string.IsNullOrWhiteSpace(post.Notes))
                    post.Notes = voiceAlert;
                else if (!post.Notes.Contains("Voice unavailable:", StringComparison.OrdinalIgnoreCase))
                    post.Notes = $"{voiceAlert} | {post.Notes}";
            }
            else if (hasVoice && !string.IsNullOrWhiteSpace(post.Notes)
                && post.Notes.Contains("Voice unavailable:", StringComparison.OrdinalIgnoreCase))
            {
                const string marker = "then regenerate.";
                var markerIdx = post.Notes.IndexOf(marker, StringComparison.OrdinalIgnoreCase);
                if (markerIdx >= 0)
                {
                    var remaining = post.Notes[(markerIdx + marker.Length)..].TrimStart(' ', '|');
                    post.Notes = string.IsNullOrWhiteSpace(remaining) ? null : remaining;
                }
            }
            post.StoryStageSummary = hasVoiceWarning
                ? "Animated MP4 Ready (No Voice)"
                : isDevotionalReel ? "Devotional Reel MP4 Ready" : (preferFast2D ? "Fast 2D Animated MP4 Ready" : "3D Animated MP4 Ready");
            post.StoryProgressPercent = 100;
            post.Status = AutomationPostStatus.VideoReadyForReview;

            // Automatically compose & attach a 1280x720 3D scene thumbnail from the peak animated frame
            if (string.IsNullOrWhiteSpace(post.ThumbnailStorageKey))
            {
                await TryGenerateAndSaveSceneThumbnailAsync(post, ct).ConfigureAwait(false);
            }

            var castPlan = DialogueScriptParser.ParsePlan(
                post.Title,
                post.Script,
                post.AiVideoPrompt,
                duration,
                post.EnableCharacterDialogue,
                post.SpeakerAName ?? rule?.SpeakerAName,
                post.SpeakerBName ?? rule?.SpeakerBName,
                post.SourceType.ToString());
            await EnsureProceduralCharactersAsync(userId, post, castPlan, ct).ConfigureAwait(false);
        }
        finally
        {
            if (spriteTempDir is not null)
            {
                try { Directory.Delete(spriteTempDir, recursive: true); } catch { /* best-effort scratch cleanup */ }
            }
            if (tempDir is not null)
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* best-effort scratch cleanup */ }
            }
        }
    }

    private async Task AttachCommunityPromoCardAsync(AutomationPost post, CancellationToken ct)
    {
        var (storageKey, sizeBytes) = await communityCardGenerator.GenerateAndStoreAsync(
            post.Id,
            post.Title,
            post.SourceSummary ?? post.CommunityPostText ?? post.Script,
            post.SourceType.ToString(),
            post.PrimaryDestinationUrl,
            post.EnableCharacterDialogue,
            post.SpeakerAName,
            post.SpeakerBName,
            ct).ConfigureAwait(false);

        var palette = ProceduralEventPalette.Resolve(post.SourceType.ToString(), ProceduralSceneTheme.Auto);
        post.CommunityCardStorageKey = storageKey;
        post.EventColorHex ??= palette.PrimaryHex;
        post.HeaderBannerText ??= $"{palette.HeaderBadgeText} • {post.DateKey}";
        post.AttachedVideoSourceLabel = $"1:1 Promo Card PNG ({sizeBytes / 1024} KB)";
    }
}
