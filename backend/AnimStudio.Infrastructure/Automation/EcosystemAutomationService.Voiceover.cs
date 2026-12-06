using System.IO;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Rendering;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed partial class EcosystemAutomationService
{
    private const string VoiceoverProjectName = "Automation Voiced Shorts & Videos";

    /// <summary>
    /// Synthesizes real Gemini human narration, mixes theme-matched BGM + opening SFX,
    /// loops visual clips seamlessly to fit the voice track, burns ASS captions, and attaches
    /// the voiced MP4 as a completed Studio RenderJob on the automation post.
    /// </summary>
    public async Task<AutomationPost> AddGeminiVoiceoverToPostAsync(
        string userId,
        string postId,
        string? spokenScript = null,
        string? voiceId = null,
        string? styleInstruction = null,
        CancellationToken ct = default)
    {
        if (shortVoiceoverEnricher is null)
            throw EditingException.Invalid("voiceover-unavailable", "Gemini voiceover enricher is not configured.");

        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot re-voice a post that is already uploading or published.");

        var scriptText = !string.IsNullOrWhiteSpace(spokenScript)
            ? spokenScript.Trim()
            : (!string.IsNullOrWhiteSpace(post.Script)
                ? post.Script.Trim()
                : (!string.IsNullOrWhiteSpace(post.SourceSummary) ? post.SourceSummary.Trim() : post.Title.Trim()));
        if (string.IsNullOrWhiteSpace(scriptText))
            throw EditingException.Invalid("script-empty", "Provide a spoken script before adding Gemini human voiceover.");

        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-post-voiceover-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);

        try
        {
            var sourceMp4Path = Path.Combine(workDir, "source.mp4");
            await MaterializePostSourceVideoAsync(userId, post, sourceMp4Path, ct).ConfigureAwait(false);

            var lang = string.Equals(post.Language, "en", StringComparison.OrdinalIgnoreCase) ? "en" : "hi";
            var chosenVoice = !string.IsNullOrWhiteSpace(voiceId) ? voiceId.Trim() : ResolveDefaultVoiceForPost(post, lang);
            var (outWidth, outHeight) = post.Format switch
            {
                AutomationVideoFormat.Wide => (1920, 1080),
                AutomationVideoFormat.CommunityPost => (1080, 1080),
                _ => (1080, 1920)
            };

            var voicedOutPath = Path.Combine(workDir, "voiced.mp4");
            var enriched = await shortVoiceoverEnricher.EnrichAsync(new ShortVoiceoverRequest(
                SourceVideoPaths: [sourceMp4Path],
                OutputMp4Path: voicedOutPath,
                SpokenScript: scriptText,
                Language: lang,
                VoiceId: chosenVoice,
                StyleInstruction: styleInstruction,
                BgmTheme: ResolveVoiceoverTheme(post),
                OpeningSfxPath: ResolveOpeningSfxPath(post),
                TargetWidth: outWidth,
                TargetHeight: outHeight,
                UserId: userId), ct).ConfigureAwait(false);

            var jobId = await PersistVoicedRenderAsync(
                userId,
                post,
                voicedOutPath,
                enriched,
                outWidth,
                outHeight,
                labelPrefix: "Gemini Voice",
                sourceLabel: $"Gemini Voiceover ({enriched.ProviderId}/{enriched.VoiceId})",
                ct).ConfigureAwait(false);

            logger.LogInformation(
                "Attached Gemini voiceover ({Provider}/{Voice}, {Duration:0.0}s) to automation post {PostId} as RenderJob {JobId}.",
                enriched.ProviderId, enriched.VoiceId, enriched.DurationSeconds, post.Id, jobId);

            return post;
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    private async Task<string> PersistVoicedRenderAsync(
        string userId,
        AutomationPost post,
        string voicedOutPath,
        ShortVoiceoverResult enriched,
        int outWidth,
        int outHeight,
        string labelPrefix,
        string sourceLabel,
        CancellationToken ct)
    {
        var projectId = await EnsureVoiceoverProjectAsync(userId, post.AttachedProjectId, outWidth, outHeight, ct).ConfigureAwait(false);
        var jobId = Guid.NewGuid().ToString("N");
        var storageKey = $"renders/{jobId}.mp4";

        await using (var fs = new FileStream(voicedOutPath, FileMode.Open, FileAccess.Read, FileShare.Read, 65536, useAsync: true))
            await objectStore.SaveAsync(storageKey, fs, "video/mp4", ct).ConfigureAwait(false);

        var now = UtcNow;
        var jobTitle = string.IsNullOrWhiteSpace(post.Title) ? "Voiced Short" : post.Title.Trim();
        if (jobTitle.Length > 90)
            jobTitle = jobTitle[..90].TrimEnd();

        await renderJobs.InsertAsync(new RenderJob
        {
            Id = jobId,
            ProjectId = projectId,
            UserId = userId,
            Name = jobTitle,
            Kind = RenderJobKind.ProceduralAnimated,
            TopicId = string.IsNullOrWhiteSpace(post.TopicId) ? null : post.TopicId.Trim(),
            Status = RenderJobStatus.Completed,
            Progress = 100,
            Message = $"{labelPrefix} ({enriched.ProviderId}/{enriched.VoiceId}) • {enriched.DurationSeconds:0.0}s",
            CurrentStage = RenderStage.Completed,
            ScenesTotal = 1,
            ScenesDone = 1,
            OutputStorageKey = storageKey,
            OutputSizeBytes = enriched.OutputSizeBytes,
            OutputDurationFrames = Math.Max(1, (int)Math.Round(enriched.DurationSeconds * 30.0)),
            Width = outWidth,
            Height = outHeight,
            TargetFormat = outHeight > outWidth ? "Short" : outHeight == outWidth ? "Square" : "Video",
            CreatedAt = now,
            StartedAt = now,
            CompletedAt = now
        }, ct).ConfigureAwait(false);

        post.AttachedProjectId = projectId;
        post.AttachedRenderJobId = jobId;
        post.AttachedHandoffId = null;
        post.AttachedHandoffTitle = $"{labelPrefix} ({enriched.VoiceId}) • {enriched.DurationSeconds:0.0}s";
        post.AttachedVideoSourceLabel = sourceLabel;
        post.Status = AutomationPostStatus.VideoReadyForReview;
        post.LastError = null;
        post.UpdatedAtUtc = now;

        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        await SyncQueuedItemAsync(userId, post, includeSchedule: false, ct).ConfigureAwait(false);
        return jobId;
    }

    private async Task MaterializePostSourceVideoAsync(
        string userId,
        AutomationPost post,
        string destinationPath,
        CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(post.AttachedRenderJobId))
        {
            var job = await renderJobs.GetAsync(post.AttachedRenderJobId.Trim(), ct).ConfigureAwait(false);
            if (job is not null && !string.IsNullOrWhiteSpace(job.OutputStorageKey))
            {
                if (!string.IsNullOrWhiteSpace(job.ProjectId))
                {
                    var proj = await projects.GetAsync(job.ProjectId, ct).ConfigureAwait(false);
                    if (proj is not null && !string.Equals(proj.UserId, userId, StringComparison.Ordinal))
                        throw new UnauthorizedAccessException();
                }

                await using var src = await objectStore.OpenAsync(job.OutputStorageKey, ct).ConfigureAwait(false);
                if (src is not null)
                {
                    await using var dest = new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true);
                    await src.CopyToAsync(dest, ct).ConfigureAwait(false);
                    return;
                }
            }
        }

        if (!string.IsNullOrWhiteSpace(post.AttachedHandoffId))
        {
            var handoff = await handoffs.GetAsync(post.AttachedHandoffId.Trim(), ct).ConfigureAwait(false)
                ?? throw EditingException.Invalid("video-missing", "Attached Drive clip was not found.");
            if (!string.Equals(handoff.UserId, userId, StringComparison.Ordinal))
                throw new UnauthorizedAccessException();
            if (string.IsNullOrWhiteSpace(handoff.DriveFileId) || handoff.DriveMissing)
                throw EditingException.Invalid("drive-file-missing", "Attached Drive file is missing.");

            var driveTarget = new DriveTarget(userId, handoff.DriveChannelId, handoff.DriveFolderName);
            var driveToken = await driveStore.GetAccessTokenAsync(driveTarget, ct).ConfigureAwait(false);
            await driveClient.DownloadAsync(driveToken, handoff.DriveFileId, _ =>
                Task.FromResult<Stream>(new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true)),
                ct).ConfigureAwait(false);
            return;
        }

        throw EditingException.Invalid("video-missing", "Attach or render a video before adding Gemini human voiceover.");
    }

    private async Task<string> EnsureVoiceoverProjectAsync(
        string userId,
        string? preferredProjectId,
        int width,
        int height,
        CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(preferredProjectId))
        {
            var existing = await projects.GetAsync(preferredProjectId.Trim(), ct).ConfigureAwait(false);
            if (existing is not null && string.Equals(existing.UserId, userId, StringComparison.Ordinal))
                return existing.Id;
        }

        var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
        var container = userProjects.FirstOrDefault(p =>
            string.Equals(p.Name, VoiceoverProjectName, StringComparison.OrdinalIgnoreCase));
        if (container is not null)
            return container.Id;

        var now = UtcNow;
        var created = new Project
        {
            Id = Guid.NewGuid().ToString("N"),
            UserId = userId,
            Name = VoiceoverProjectName,
            Description = "Voiced Shorts and reels enriched with Gemini human speech, BGM, and synced captions.",
            Status = ProjectStatus.Rendered,
            Settings = new ProjectSettings
            {
                Width = width,
                Height = height,
                FrameRateNum = 30,
                FrameRateDen = 1
            },
            CreatedAt = now,
            UpdatedAt = now
        };
        await projects.InsertAsync(created, ct).ConfigureAwait(false);
        return created.Id;
    }

    private static string ResolveDefaultVoiceForPost(AutomationPost post, string language)
    {
        if (string.Equals(language, "en", StringComparison.OrdinalIgnoreCase))
        {
            return post.SourceType switch
            {
                AutomationSourceType.EcosystemSpotlight or AutomationSourceType.Pratiyogita => "Puck",
                _ => "Charon"
            };
        }

        return post.SourceType is AutomationSourceType.HinduFestival or AutomationSourceType.DevotionalPrarthana
            ? "Kore"
            : "Orus";
    }

    private static ProceduralSceneTheme ResolveVoiceoverTheme(AutomationPost post) =>
        post.SourceType switch
        {
            AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal => ProceduralSceneTheme.CosmosSacred3D,
            AutomationSourceType.HinduFestival or AutomationSourceType.DailyKatha or AutomationSourceType.DevotionalPrarthana => ProceduralSceneTheme.VedicTempleSunrise3D,
            AutomationSourceType.AajKaItihaas => ProceduralSceneTheme.HistoryChronicle3D,
            AutomationSourceType.Pratiyogita or AutomationSourceType.EcosystemSpotlight or AutomationSourceType.CreatorTips => ProceduralSceneTheme.NeonCyberGrid3D,
            AutomationSourceType.FunnyComedy => ProceduralSceneTheme.ComedyStage3D,
            _ => ProceduralSceneTheme.VedicTempleSunrise3D
        };

    private static string? ResolveOpeningSfxPath(AutomationPost post)
    {
        var fileName = post.SourceType switch
        {
            AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal => "om_chime.wav",
            AutomationSourceType.HinduFestival or AutomationSourceType.DevotionalPrarthana => "temple_bell.wav",
            AutomationSourceType.DailyKatha => "shankh_blow.wav",
            AutomationSourceType.AajKaItihaas => "dramatic_thud.wav",
            AutomationSourceType.Pratiyogita or AutomationSourceType.EcosystemSpotlight or AutomationSourceType.CreatorTips => "break_whoosh.wav",
            AutomationSourceType.FunnyComedy => "boing_spring.wav",
            _ => null
        };
        if (fileName is null) return null;

        var candidate = Path.Combine(AppContext.BaseDirectory, "wwwroot", "sfx", "memes", fileName);
        return File.Exists(candidate) ? candidate : null;
    }
}
