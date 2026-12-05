using AnimStudio.Application.Automation;
using AnimStudio.Application.Clips;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.Songs;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Errors;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Rendering;
using AnimStudio.Domain.Stories;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed record CreateComedyStudioPostDto(
    string Title,
    string? ScriptOrIdeas = null,
    string AudienceTrack = "local",
    string Language = "hi",
    AnimStudio.Domain.Stories.ComedyToneStyle ComedyStyle = AnimStudio.Domain.Stories.ComedyToneStyle.Auto,
    AutomationVideoFormat Format = AutomationVideoFormat.Vertical,
    AutomationNarrativeMode NarrativeMode = AutomationNarrativeMode.ShortReel,
    AutomationVisualEngine VisualEngine = AutomationVisualEngine.Procedural3D,
    int TargetSeconds = 30,
    string? SpeakerAName = null,
    string? SpeakerBName = null,
    string? SubtitlePreset = null,
    bool EnableCharacterDialogue = true,
    bool IncludeMidMemes = true,
    bool IncludeBackgroundMusic = true,
    string? BackgroundTemplateAssetId = null,
    AutomationBackdropMotion BackgroundMotion = AutomationBackdropMotion.Still,
    string? LocationPrompt = null,
    string? AttachedSongId = null,
    string? TargetChannelId = null,
    IReadOnlyList<string>? AttachedAssetIds = null,
    string RenderAction = "draft",
    ProceduralRenderEngine? RenderEngine = null);

public sealed record DualComedyBootstrapResult(
    IReadOnlyList<AutomationRule> Rules,
    int CreatedCount);

public sealed record CompileComedyRequestDto(
    IReadOnlyList<string> PostIds,
    string? Title = null,
    int MaxSeconds = 180,
    string? TargetChannelId = null);

public sealed record ComedyCompilationResult(
    AutomationPost Post,
    string RenderJobId,
    double DurationSeconds,
    int ClipCount,
    IReadOnlyList<string> Chapters);

public sealed partial class EcosystemAutomationService
{
    internal sealed class TempFileLease(string? path) : IDisposable
    {
        public string? Path { get; } = path;

        public void Dispose()
        {
            if (string.IsNullOrWhiteSpace(Path)) return;
            try
            {
                if (File.Exists(Path)) File.Delete(Path);
            }
            catch
            {
                // best effort
            }
        }
    }

    private async Task<AnimStudio.Infrastructure.Publishing.YouTubeConnectionStatus?> ResolveBestComedyConnectionAsync(
        string userId,
        IReadOnlyList<AnimStudio.Infrastructure.Publishing.YouTubeConnectionStatus> connected,
        bool isInternational,
        CancellationToken ct)
    {
        if (connected.Count == 0) return null;
        var explicitComedyIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (aiSettingsRepo is not null)
        {
            var settings = await aiSettingsRepo.GetAsync(ct).ConfigureAwait(false);
            foreach (var bc in settings?.Channels ?? [])
            {
                var ytId = bc.Publishing?.YouTubeChannelId;
                var ytHandle = bc.Publishing?.YouTubeChannelHandle;
                if (!bc.IsComedyChannel && !ComedyChannelMatcher.IsComedyChannelHint(bc.Name, ytHandle))
                    continue;
                if (!string.IsNullOrWhiteSpace(ytId)) explicitComedyIds.Add(ytId.Trim());
                if (!string.IsNullOrWhiteSpace(ytHandle)) explicitComedyIds.Add(ytHandle.Trim().TrimStart('@'));
            }
        }

        return ComedyChannelMatcher.PickBestComedyChannel(
            connected,
            c =>
            {
                var handleNorm = c.ChannelHandle?.Trim().TrimStart('@') ?? string.Empty;
                var isExplicit = explicitComedyIds.Contains(c.ChannelId)
                    || (!string.IsNullOrEmpty(handleNorm) && explicitComedyIds.Contains(handleNorm));
                return (c.ChannelHandle, c.ChannelTitle, isExplicit);
            },
            isInternational);
    }

    private async Task<AutomationRule> BuildFunnyComedyStarterRuleAsync(
        string userId,
        int sortOrder,
        (string ChannelId, string Title, string? Handle)? fallbackChannel,
        AutomationWorkspaceConfig settings,
        DateTime now,
        CancellationToken ct)
    {
        var connected = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var matched = await ResolveBestComedyConnectionAsync(userId, connected, isInternational: false, ct).ConfigureAwait(false);
        var comedyChannel = matched is not null
            ? (matched.ChannelId, matched.ChannelTitle, matched.ChannelHandle)
            : fallbackChannel;

        var rule = BuildStarterRule(
            userId,
            sortOrder,
            "Funny 3D Comedy Shorts (@KESHAV-ANIM-FF)",
            "Fast YouTube-tuned Khadi Bhasha & Tu-Tadak Indian comedy skits with mid-video reaction memes and twist punchlines.",
            AutomationSourceType.FunnyComedy,
            comedyChannel,
            null,
            "21:00",
            settings,
            ["studio", "pratiyogita", "social"],
            "23",
            now);

        rule.TargetSeconds = 25;
        rule.Language = "hi";
        rule.EnableCharacterDialogue = true;
        rule.SpeakerAName = "पप्पू भैया";
        rule.SpeakerBName = "बबलू यार";
        rule.NarrativeMode = AutomationNarrativeMode.ShortReel;
        rule.SubtitlePreset = "karaoke-pulse";
        rule.ComedyStyle = AnimStudio.Domain.Stories.ComedyToneStyle.Auto;
        rule.AutoInsertMemes = true;
        return rule;
    }

    public async Task<DualComedyBootstrapResult> BootstrapDualComedyPipelinesAsync(
        string userId,
        CancellationToken ct)
    {
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var existingRules = await repository.ListRulesAsync(userId, ct).ConfigureAwait(false);
        var connected = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var now = UtcNow;
        var nextOrder = existingRules.Count > 0 ? existingRules.Max(r => r.SortOrder) + 1 : 6;
        var resultRules = existingRules.Where(r => r.SourceType == AutomationSourceType.FunnyComedy).ToList();
        var created = 0;

        var hasLocal = resultRules.Any(r =>
            !string.Equals(r.Language, "en", StringComparison.OrdinalIgnoreCase)
            || ComedyChannelMatcher.IsComedyChannelHint(r.TargetChannelHandle, r.Name)
               && !ComedyChannelMatcher.IsInternationalComedyHint(r.Name));
        if (!hasLocal)
        {
            var localMatch = await ResolveBestComedyConnectionAsync(userId, connected, isInternational: false, ct).ConfigureAwait(false);
            var localTuple = localMatch is null ? ((string, string, string?)?)null : (localMatch.ChannelId, localMatch.ChannelTitle, localMatch.ChannelHandle);
            var localRule = await BuildFunnyComedyStarterRuleAsync(userId, nextOrder++, localTuple, settings, now, ct).ConfigureAwait(false);
            localRule.FunnelWebsiteKeys = ["hub", "studio", "pratiyogita"];
            localRule.VisualEngine = AutomationVisualEngine.Procedural3D;
            await repository.UpsertRuleAsync(localRule, ct).ConfigureAwait(false);
            resultRules.Add(localRule);
            created++;
        }

        var hasInternational = resultRules.Any(r =>
            string.Equals(r.Language, "en", StringComparison.OrdinalIgnoreCase)
            || r.ComedyStyle is AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick or AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries);
        if (!hasInternational)
        {
            var intlMatch = await ResolveBestComedyConnectionAsync(userId, connected, isInternational: true, ct).ConfigureAwait(false);
            var intlTuple = intlMatch is null ? ((string, string, string?)?)null : (intlMatch.ChannelId, intlMatch.ChannelTitle, intlMatch.ChannelHandle);
            var intlRule = BuildStarterRule(
                userId,
                nextOrder,
                "International 3D Comedy Loop (Global English)",
                "Worldwide visual 3D slapstick loops, doorway gags & Cartoon Tank episodes crafted for global audiences.",
                AutomationSourceType.FunnyComedy,
                intlTuple,
                null,
                "22:00",
                settings,
                ["hub", "studio", "social"],
                "23",
                now);
            intlRule.Language = "en";
            intlRule.TargetSeconds = 30;
            intlRule.EnableCharacterDialogue = true;
            intlRule.SpeakerAName = "Woody Buddy";
            intlRule.SpeakerBName = "Cuppy Mug";
            intlRule.NarrativeMode = AutomationNarrativeMode.ShortReel;
            intlRule.SubtitlePreset = "karaoke-pulse";
            intlRule.ComedyStyle = AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick;
            intlRule.VisualEngine = AutomationVisualEngine.Procedural3D;
            intlRule.AutoInsertMemes = true;
            await repository.UpsertRuleAsync(intlRule, ct).ConfigureAwait(false);
            resultRules.Add(intlRule);
            created++;
        }

        return new DualComedyBootstrapResult(resultRules, created);
    }

    public async Task<AutomationPost> CreateComedyStudioPostAsync(
        string userId,
        CreateComedyStudioPostDto request,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length < 3)
            throw EditingException.Invalid("title", "Provide a comedy title of at least 3 characters.");

        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var ecosystem = await ecosystemProvider.GetAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var connected = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var now = UtcNow;
        var dateKey = ResolveDateKey(null, settings.DefaultTimeZone);

        var isIntl = string.Equals(request.AudienceTrack, "international", StringComparison.OrdinalIgnoreCase)
            || string.Equals(request.Language, "en", StringComparison.OrdinalIgnoreCase)
            || request.ComedyStyle is AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick
                or AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries;
        var effectiveLang = isIntl ? "en" : "hi";
        var effectiveTone = request.ComedyStyle == AnimStudio.Domain.Stories.ComedyToneStyle.Auto && isIntl
            ? AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick
            : request.ComedyStyle;

        var chosenChannel = !string.IsNullOrWhiteSpace(request.TargetChannelId)
            ? connected.FirstOrDefault(c => string.Equals(c.ChannelId, request.TargetChannelId.Trim(), StringComparison.Ordinal))
            : await ResolveBestComedyConnectionAsync(userId, connected, isIntl, ct).ConfigureAwait(false);
        chosenChannel ??= await ResolveBestComedyConnectionAsync(userId, connected, isIntl, ct).ConfigureAwait(false);

        var existingComedyRules = (await repository.ListRulesAsync(userId, ct).ConfigureAwait(false))
            .Where(r => r.SourceType == AutomationSourceType.FunnyComedy)
            .ToList();
        var matchingRule = existingComedyRules.FirstOrDefault(r =>
            string.Equals(r.Language, effectiveLang, StringComparison.OrdinalIgnoreCase))
            ?? existingComedyRules.FirstOrDefault();

        var channelTuple = chosenChannel is null
            ? ((string, string, string?)?)null
            : (chosenChannel.ChannelId, chosenChannel.ChannelTitle, chosenChannel.ChannelHandle);

        var tempRule = BuildStarterRule(
            userId,
            99,
            isIntl ? "International 3D Comedy Studio" : "Local Desi 3D Comedy Studio",
            "Created directly from Comedy Studio workspace.",
            AutomationSourceType.FunnyComedy,
            channelTuple,
            null,
            isIntl ? "22:00" : "21:00",
            settings,
            ["hub", "studio", "pratiyogita", "social"],
            "23",
            now);
        tempRule.Id = matchingRule?.Id ?? tempRule.Id;
        tempRule.Language = effectiveLang;
        tempRule.ComedyStyle = effectiveTone;
        tempRule.VideoFormat = request.Format;
        tempRule.NarrativeMode = request.NarrativeMode;
        tempRule.VisualEngine = request.VisualEngine;
        tempRule.TargetSeconds = Math.Clamp(request.TargetSeconds > 0 ? request.TargetSeconds : 30, 10, MaxSecondsFor(request.Format));
        tempRule.EnableCharacterDialogue = request.EnableCharacterDialogue;
        tempRule.SpeakerAName = string.IsNullOrWhiteSpace(request.SpeakerAName) ? (isIntl ? "Woody Buddy" : "पप्पू भैया") : request.SpeakerAName.Trim();
        tempRule.SpeakerBName = string.IsNullOrWhiteSpace(request.SpeakerBName) ? (isIntl ? "Cuppy Mug" : "बबलू यार") : request.SpeakerBName.Trim();
        tempRule.SubtitlePreset = NormalizeSubtitlePreset(request.SubtitlePreset);
        tempRule.AutoInsertMemes = request.IncludeMidMemes;
        tempRule.CustomTopicPrompt = request.Title.Trim();

        var signals = await signalsClient.FetchAsync(dateKey, settings.DefaultLocation,
            settings.PanchangApiBaseUrl, settings.SocialApiBaseUrl, settings.PratiyogitaApiBaseUrl, ct).ConfigureAwait(false);
        var composed = AutomationContentComposer.ComposeForRule(tempRule, signals, ecosystem).First();

        var customTitle = request.Title.Trim();
        var sanitizedPkg = AnimStudio.Application.Publishing.YouTubePolicyComplianceSanitizer.Sanitize(
            rawTitle: customTitle,
            rawDescription: composed.Description,
            rawTags: composed.Tags,
            rawPinnedComment: composed.PinnedComment,
            fallbackTopicTitle: composed.SourceTitle,
            primaryDestinationUrl: composed.PrimaryDestinationUrl,
            requestedMadeForKids: false,
            isShort: request.Format == AutomationVideoFormat.Vertical,
            language: effectiveLang);
        var safeTitle = sanitizedPkg.Title;
        var customScript = string.IsNullOrWhiteSpace(request.ScriptOrIdeas)
            ? composed.Script
            : request.ScriptOrIdeas.Trim();

        var stage = AutomationStageScript.Normalize(new AutomationStageSettings
        {
            BackgroundTemplateAssetId = request.BackgroundTemplateAssetId,
            BackgroundMotion = request.BackgroundMotion,
            LocationPrompt = request.LocationPrompt,
            IncludeBackgroundMusic = request.IncludeBackgroundMusic,
            AttachedSongId = request.AttachedSongId,
            FollowScriptExactly = true,
        });
        if (stage.BackgroundTemplateAssetId is { } bgId && !await IsOwnedImageAsync(userId, bgId, ct).ConfigureAwait(false))
            throw EditingException.Invalid("template-not-found", "Selected background picture was not found in your Studio Storage.");

        var post = new AutomationPost
        {
            Id = $"ap_cmd_{Guid.NewGuid():n}"[..24],
            UserId = userId,
            RuleId = tempRule.Id,
            RuleName = tempRule.Name,
            SourceType = AutomationSourceType.FunnyComedy,
            DateKey = dateKey,
            Fingerprint = $"comedy-studio:{now.Ticks}:{Guid.NewGuid():n}"[..36],
            SourceItemKey = composed.SourceItemKey,
            SourceTitle = safeTitle,
            SourceSummary = composed.SourceSummary,
            TargetChannelId = chosenChannel?.ChannelId,
            TargetChannelHandle = chosenChannel?.ChannelHandle,
            TargetChannelTitle = chosenChannel?.ChannelTitle,
            Title = safeTitle,
            Script = customScript,
            AiVideoPrompt = composed.AiVideoPrompt,
            AiThumbnailPrompt = composed.AiThumbnailPrompt,
            Description = sanitizedPkg.Description,
            PinnedComment = sanitizedPkg.PinnedComment,
            Tags = [.. sanitizedPkg.Tags],
            CategoryId = "23",
            Privacy = "public",
            MadeForKids = false,
            Format = request.Format,
            Language = effectiveLang,
            PrimaryDestinationUrl = composed.PrimaryDestinationUrl,
            TrackedFunnelUrls = [.. composed.TrackedLinks],
            HeaderBannerText = composed.HeaderBannerText,
            EventColorHex = composed.EventColorHex,
            EnableCharacterDialogue = request.EnableCharacterDialogue,
            SpeakerAName = tempRule.SpeakerAName,
            SpeakerBName = tempRule.SpeakerBName,
            SubtitlePreset = tempRule.SubtitlePreset,
            VisualEngine = request.VisualEngine,
            NarrativeMode = request.NarrativeMode,
            ComedyStyle = effectiveTone,
            AutoInsertMemes = request.IncludeMidMemes,
            TargetSeconds = tempRule.TargetSeconds,
            AttachedAssetIds = request.AttachedAssetIds is { Count: > 0 } ? [.. request.AttachedAssetIds.Take(40)] : [],
            Stage = stage,
            Status = AutomationPostStatus.PreparedPreview,
            ScheduledAtUtc = ComputeScheduledUtc(dateKey, tempRule.PreferredPublishTime, settings.DefaultTimeZone),
            CreatedAtUtc = now,
            UpdatedAtUtc = now,
        };

        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        post = await AutoFillMissingDetailsAsync(userId, post.Id, ct).ConfigureAwait(false);

        if (string.Equals(request.RenderAction, "render3d", StringComparison.OrdinalIgnoreCase))
        {
            return await GenerateAnimatedVideoAsync(
                userId,
                post.Id,
                ProceduralSceneTheme.ComedyStage3D,
                tempRule.TargetSeconds,
                "720p",
                ct,
                format: request.Format.ToString(),
                enableCharacterDialogue: request.EnableCharacterDialogue,
                subtitlePreset: tempRule.SubtitlePreset,
                speakerAName: tempRule.SpeakerAName,
                speakerBName: tempRule.SpeakerBName,
                narrativeMode: request.NarrativeMode,
                attachedAssetIds: post.AttachedAssetIds,
                renderEngine: request.RenderEngine).ConfigureAwait(false);
        }

        if (string.Equals(request.RenderAction, "renderAi", StringComparison.OrdinalIgnoreCase))
        {
            return await GenerateAiVideoAsync(
                userId,
                post.Id,
                ct,
                visualEngine: request.VisualEngine == AutomationVisualEngine.Auto ? AutomationVisualEngine.AiRealisticStory : request.VisualEngine,
                narrativeMode: request.NarrativeMode,
                targetSeconds: tempRule.TargetSeconds,
                attachedAssetIds: post.AttachedAssetIds,
                useTemplateScript: false).ConfigureAwait(false);
        }

        return post;
    }

    private async Task<TempFileLease> MaterializeStageSongLeaseAsync(
        string userId,
        string? attachedSongId,
        CancellationToken ct)
    {
        if (songLibrary is null || string.IsNullOrWhiteSpace(attachedSongId) || !SongLibrary.IsSongId(attachedSongId))
            return new TempFileLease(null);

        try
        {
            var opened = await songLibrary.OpenAudioAsync(userId, attachedSongId.Trim(), ct).ConfigureAwait(false);
            if (opened is null) return new TempFileLease(null);

            await using var content = opened.Value.Content;
            var ext = string.IsNullOrWhiteSpace(opened.Value.Song.MimeType) ? ".wav" :
                opened.Value.Song.MimeType.Contains("mpeg", StringComparison.OrdinalIgnoreCase) ? ".mp3" : ".wav";
            var tempPath = Path.Combine(Path.GetTempPath(), $"animstudio-stage-song-{Guid.NewGuid():n}{ext}");
            await using (var fs = File.Create(tempPath))
            {
                await content.CopyToAsync(fs, ct).ConfigureAwait(false);
            }
            return new TempFileLease(tempPath);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not load attached song {SongId} for 3D automation audio mix; using preset BGM.", attachedSongId);
            return new TempFileLease(null);
        }
    }

    /// <summary>Longest a compilation may take to render before the request gives up on it.</summary>
    private static readonly TimeSpan CompilationRenderTimeout = TimeSpan.FromMinutes(10);

    private const string ComedyCompilationsProjectName = "Comedy Compilations";

    /// <summary>
    /// Joins already-rendered comedy posts into one "best of" video and saves it as a new post ready for review. The
    /// video is an ordinary clip-merge export (the same job and renderer as the Video editor's Export): each post's
    /// render is copied into the user's "Comedy Compilations" project as a clip, then merged whole, letterboxed to Full
    /// HD in the first clip's orientation and levelled for YouTube.
    /// </summary>
    public async Task<ComedyCompilationResult> BuildComedyCompilationAsync(
        string userId,
        CompileComedyRequestDto request,
        CancellationToken ct)
    {
        if (request?.PostIds is not { Count: >= 2 })
            throw EditingException.Invalid("postIds", "Select at least 2 rendered comedy posts to compile.");
        if (clipMerge is null || mediaProbe is null || assets is null)
            throw new RenderException(RenderErrorCode.RendererUnavailable, "Video rendering is not configured on this server.");

        var maxTotalSeconds = ComedyCompilationPlan.ClampLength(request.MaxSeconds);
        var dedupIds = request.PostIds
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Select(id => id.Trim())
            .Distinct(StringComparer.Ordinal)
            .Take(ComedyCompilationPlan.MaxClips)
            .ToList();

        var selectedPosts = new List<(AutomationPost Post, RenderJob Job)>();
        foreach (var postId in dedupIds)
        {
            var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
            var job = await ResolveUsableRenderJobAsync(userId, post, ct).ConfigureAwait(false);
            if (job is null || string.IsNullOrWhiteSpace(job.OutputStorageKey))
                continue;
            selectedPosts.Add((post, job));
        }

        if (selectedPosts.Count < 2)
            throw EditingException.Invalid("postIds", "At least 2 selected posts must already have a rendered MP4 video attached.");

        var projectId = await EnsureComedyCompilationsProjectAsync(userId, ct).ConfigureAwait(false);
        var included = new List<(AutomationPost Post, Asset Clip, double Seconds)>();
        double totalDuration = 0;
        var copied = (await assets.ListByProjectAsync(projectId, ct).ConfigureAwait(false))
            .ToDictionary(a => a.StorageKey, StringComparer.Ordinal);
        foreach (var (post, job) in selectedPosts)
        {
            // Measured before copying, so a render that will not fit is never copied in.
            var key = CompilationClipKey(projectId, job.Id);
            var probe = copied.TryGetValue(key, out var known)
                ? known.Probe
                : await mediaProbe.ProbeAsync(job.OutputStorageKey!, ct).ConfigureAwait(false);
            var seconds = probe.DurationSeconds is > 0.5 and var d ? d : Math.Max(5.0, (job.OutputDurationFrames ?? 300) / 30.0);
            if (!ComedyCompilationPlan.Fits(included.Count, totalDuration, seconds, maxTotalSeconds)) break;

            var clip = known ?? await CopyRenderAsClipAsync(projectId, job, post.Title, probe, ct).ConfigureAwait(false);
            if (clip is null) continue;
            included.Add((post, clip, seconds));
            totalDuration += seconds;
            if (totalDuration >= maxTotalSeconds) break;
        }

        if (included.Count < 2)
            throw EditingException.Invalid("postIds", "Could not read at least 2 rendered MP4 clips for compilation.");

        var first = included[0].Clip.Probe;
        var (outW, outH) = ComedyCompilationPlan.OutputSize(first.Width ?? 1080, first.Height ?? 1920);
        var customTitle = string.IsNullOrWhiteSpace(request.Title)
            ? $"Best of Comedy Shorts 😂 ({included.Count} Clips • {(int)Math.Ceiling(totalDuration)}s)"
            : request.Title.Trim();

        var queued = await clipMerge.QueueAsync(projectId, new ClipMergeCommand
        {
            ExportName = customTitle.Length > 90 ? customTitle[..90].TrimEnd() : customTitle,
            AssetIds = [.. included.Select(c => c.Clip.Id)],
            Fit = ClipFit.Contain,
            OutputWidth = outW,
            OutputHeight = outH,
            Quality = ExportQuality.High,
            Transition = SceneTransition.None,
            YouTubeLoudness = true,
        }, ct).ConfigureAwait(false);

        var rendered = await WaitForRenderAsync(queued.Id, CompilationRenderTimeout, ct).ConfigureAwait(false);
        // Whole clips joined by cuts: the video is exactly as long as its clips.
        var finalDuration = totalDuration;
        var jobId = rendered.Id;
        var chapters = ComedyCompilationPlan.Chapters(included.Select(c => (c.Post.Title, c.Seconds)));
        var now = UtcNow;

        var targetChannel = string.IsNullOrWhiteSpace(request.TargetChannelId)
            ? null
            : await connections.GetAsync(userId, request.TargetChannelId.Trim(), ct).ConfigureAwait(false);

        var anchor = included[0].Post;
        var chapterBlock = string.Join('\n', chapters);
        var sanitizedComp = AnimStudio.Application.Publishing.YouTubePolicyComplianceSanitizer.Sanitize(
            rawTitle: customTitle,
            rawDescription: $"😂 Non-stop 3D comedy punchlines compilation ({included.Count} skits under 3 minutes)!\n\nChapters:\n{chapterBlock}\n\n#ComedyShorts #KeshavAnimFF #Funny3D",
            rawTags: anchor.Tags.Count > 0 ? anchor.Tags : ["Comedy Shorts", "KESHAV-ANIM-FF", "Compilation"],
            rawPinnedComment: anchor.PinnedComment,
            fallbackTopicTitle: customTitle,
            primaryDestinationUrl: anchor.PrimaryDestinationUrl,
            requestedMadeForKids: false,
            isShort: anchor.Format == AutomationVideoFormat.Vertical,
            language: anchor.Language);

        var compiledPost = new AutomationPost
        {
            Id = $"ap_comp_{Guid.NewGuid():n}"[..24],
            UserId = userId,
            RuleId = anchor.RuleId,
            RuleName = "Comedy Best-Of Compilation (<3m)",
            DateKey = anchor.DateKey,
            SourceType = AutomationSourceType.FunnyComedy,
            Language = anchor.Language,
            Format = anchor.Format,
            NarrativeMode = AutomationNarrativeMode.FullStory,
            TargetChannelId = targetChannel?.ChannelId ?? anchor.TargetChannelId,
            TargetChannelTitle = targetChannel?.ChannelTitle ?? anchor.TargetChannelTitle,
            TargetChannelHandle = targetChannel?.ChannelHandle ?? anchor.TargetChannelHandle,
            Privacy = anchor.Privacy,
            CategoryId = "23",
            MadeForKids = false,
            Title = sanitizedComp.Title,
            Description = sanitizedComp.Description,
            PinnedComment = sanitizedComp.PinnedComment,
            Script = string.Join("\n\n", included.Select((c, idx) => $"[Clip {idx + 1}: {c.Post.Title}]\n{c.Post.Script}")),
            AiVideoPrompt = anchor.AiVideoPrompt,
            AiThumbnailPrompt = anchor.AiThumbnailPrompt,
            Tags = [.. sanitizedComp.Tags],
            PrimaryDestinationUrl = anchor.PrimaryDestinationUrl,
            TrackedFunnelUrls = anchor.TrackedFunnelUrls,
            AttachedRenderJobId = jobId,
            Status = AutomationPostStatus.VideoReadyForReview,
            StoryStageSummary = $"Compiled {included.Count} comedy clips ({finalDuration:0.#}s) ready to preview & publish.",
            Fingerprint = $"comedy-comp:{string.Join(':', included.Select(c => c.Post.Id))}:{now.Ticks}",
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

        await repository.UpsertPostAsync(compiledPost, ct).ConfigureAwait(false);
        return new ComedyCompilationResult(compiledPost, jobId, Math.Round(finalDuration, 1), included.Count, chapters);
    }

    /// <summary>The user's project that holds the clips of their comedy compilations, created on first use.</summary>
    private async Task<string> EnsureComedyCompilationsProjectAsync(string userId, CancellationToken ct)
    {
        var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
        var existing = userProjects.FirstOrDefault(p =>
            string.Equals(p.Name, ComedyCompilationsProjectName, StringComparison.OrdinalIgnoreCase));
        if (existing is not null) return existing.Id;

        var created = new Project
        {
            Id = $"proj_comedycomp_{Guid.NewGuid():n}",
            UserId = userId,
            Name = ComedyCompilationsProjectName,
            Description = "Rendered comedy posts copied in as clips for best-of compilations, and the compilations themselves.",
            Status = ProjectStatus.Draft,
            Settings = new ProjectSettings(),
            CreatedAt = UtcNow,
            UpdatedAt = UtcNow
        };
        await projects.InsertAsync(created, ct).ConfigureAwait(false);
        return created.Id;
    }

    /// <summary>Server-composed from ids only, so the same render always lands on the same key and is copied in once.</summary>
    private static string CompilationClipKey(string projectId, string renderJobId) =>
        $"projects/{projectId}/assets/render-{renderJobId}.mp4";

    /// <summary>
    /// A post's finished render as a video clip of the compilations project. The file is copied rather than shared, so
    /// deleting the clip never deletes the post's own video.
    /// </summary>
    private async Task<Asset?> CopyRenderAsClipAsync(
        string projectId, RenderJob job, string title, MediaProbe probe, CancellationToken ct)
    {
        var storageKey = CompilationClipKey(projectId, job.Id);
        long size;
        await using (var content = await objectStore.OpenAsync(job.OutputStorageKey!, ct).ConfigureAwait(false))
        {
            if (content is null) return null;
            await objectStore.SaveAsync(storageKey, content, "video/mp4", ct).ConfigureAwait(false);
            size = job.OutputSizeBytes ?? 0;
        }

        var clip = new Asset
        {
            ProjectId = projectId,
            Name = title.Length > 120 ? title[..120].TrimEnd() : title,
            DisplayFileName = "render.mp4",
            StorageKey = storageKey,
            Kind = AssetKind.Video,
            MimeType = "video/mp4",
            FileSizeBytes = size,
            Probe = probe,
            CreatedAt = UtcNow
        };
        await assets!.InsertAsync(clip, ct).ConfigureAwait(false);
        return clip;
    }

    /// <summary>Waits for a queued render to finish; throws with its own message if it fails or takes too long.</summary>
    private async Task<RenderJob> WaitForRenderAsync(string jobId, TimeSpan timeout, CancellationToken ct)
    {
        var deadline = clock.GetUtcNow() + timeout;
        while (true)
        {
            var job = await renderJobs.GetAsync(jobId, ct).ConfigureAwait(false)
                ?? throw new InvalidOperationException("The compilation render disappeared before it finished.");
            switch (job.Status)
            {
                case RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings when !string.IsNullOrWhiteSpace(job.OutputStorageKey):
                    return job;
                case RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings:
                case RenderJobStatus.Failed:
                case RenderJobStatus.Cancelled:
                    // The job's own error can name files and paths: it goes to the log, the person gets a plain message.
                    logger.LogWarning("Comedy compilation render {JobId} ended {Status}: {Error}", job.Id, job.Status, job.ErrorMessage);
                    throw new RenderException(RenderErrorCode.FfmpegError,
                        "The compilation could not be rendered. Check the clips play, then try again.");
            }
            if (clock.GetUtcNow() >= deadline)
                throw new RenderException(RenderErrorCode.Timeout,
                    "The compilation is still rendering. It will appear in the Video library when it finishes.");
            await Task.Delay(TimeSpan.FromSeconds(2), clock, ct).ConfigureAwait(false);
        }
    }
}
