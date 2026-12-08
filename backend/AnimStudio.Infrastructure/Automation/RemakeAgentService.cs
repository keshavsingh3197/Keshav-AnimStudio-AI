using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Publishing;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed record CreateRemakeJobRequest(
    string? SourceYouTubeUrl,
    string? CustomContentPrompt,
    string? StyleNotes,
    string TargetChannelId,
    string? Language = "hi",
    string? VoiceId = "Orus",
    string? CategoryId = "27",
    string? BgmPresetId = "neon-cyber",
    string? BrandLabel = null,
    bool GenerateFullVideo = true,
    bool GenerateShort = true,
    bool GenerateThumbnail = true,
    bool GenerateCommunityPack = true,
    RemakeDeliveryPublishMode PublishMode = RemakeDeliveryPublishMode.ReviewFirst,
    DateTime? FullScheduledAtUtc = null,
    DateTime? ShortScheduledAtUtc = null);

public sealed record UpdateRemakeDraftRequest(
    string? Title,
    string? Description,
    List<string>? Tags,
    string? PinnedComment,
    string? ShortTitle,
    string? ShortDescription,
    List<string>? ShortTags,
    string? CommunityPostText,
    List<string>? CommunityPollOptions,
    string? TargetChannelId,
    RemakeDeliveryPublishMode? PublishMode,
    DateTime? FullScheduledAtUtc,
    DateTime? ShortScheduledAtUtc);

public sealed record PublishRemakeJobRequest(
    RemakeDeliveryPublishMode? PublishMode = null,
    DateTime? FullScheduledAtUtc = null,
    DateTime? ShortScheduledAtUtc = null,
    bool PublishFull = true,
    bool PublishShort = true);

public sealed record RemakeAgentConfigResponse(
    IReadOnlyList<YouTubeConnectionStatus> Channels,
    DateTime SuggestedFullScheduleUtc,
    DateTime SuggestedShortScheduleUtc,
    bool NodeAvailable,
    bool BrowserAvailable,
    IReadOnlyList<string> Voices,
    IReadOnlyList<string> BgmPresets);

/// <summary>
/// Manages local end-to-end YouTube Remake &amp; Delivery Agent jobs:
/// extracts reference transcripts, plans 100% original video/Short/thumbnail/community blueprints,
/// renders 1080p MP4s + thumbnails locally, and uploads/schedules directly to the user's chosen
/// connected YouTube channel via <see cref="YouTubeUploadManager"/>.
/// </summary>
public sealed class RemakeAgentService(
    IRemakeDeliveryRepository repository,
    YouTubeConnectionStore connections,
    YouTubeTranscriptFetcher transcriptFetcher,
    YouTubeUploadManager uploadManager,
    YouTubeThumbnailService thumbnailService,
    IAiExecutor ai,
    RemakeMediaRenderer mediaRenderer,
    TimeProvider clock,
    ILogger<RemakeAgentService> logger)
{
    private static readonly string[] DefaultVoices = ["Orus", "Charon", "Kore", "Puck", "Fenrir", "Aoede"];
    private static readonly string[] DefaultBgms = ["neon-cyber", "history-chronicle", "vedic-sunrise", "serene-nature", "comedy-stage"];

    public async Task<RemakeAgentConfigResponse> GetConfigAsync(string userId, CancellationToken ct)
    {
        var channels = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var (fullSlot, shortSlot) = RemakeScriptPlanner.ComputeNextPeakSeoSlots(clock.GetUtcNow().UtcDateTime);
        var (nodeExe, browserExe, _) = mediaRenderer.ResolveLocalTools();
        return new RemakeAgentConfigResponse(
            channels,
            fullSlot,
            shortSlot,
            !string.IsNullOrWhiteSpace(nodeExe),
            !string.IsNullOrWhiteSpace(browserExe),
            DefaultVoices,
            DefaultBgms);
    }

    public Task<IReadOnlyList<RemakeDeliveryJob>> ListJobsAsync(string userId, int limit, CancellationToken ct) =>
        repository.ListByUserAsync(userId, limit, ct);

    public async Task<RemakeDeliveryJob> GetOwnedJobAsync(string userId, string jobId, CancellationToken ct)
    {
        var job = await repository.GetAsync(jobId, ct).ConfigureAwait(false)
            ?? throw new KeyNotFoundException("Remake delivery job not found.");
        if (!string.Equals(job.UserId, userId, StringComparison.Ordinal))
            throw new KeyNotFoundException("Remake delivery job not found.");
        return job;
    }

    public async Task<RemakeDeliveryJob> CreateJobAsync(string userId, CreateRemakeJobRequest req, CancellationToken ct)
    {
        var hasUrl = !string.IsNullOrWhiteSpace(req.SourceYouTubeUrl);
        var hasCustom = !string.IsNullOrWhiteSpace(req.CustomContentPrompt);
        if (!hasUrl && !hasCustom)
            throw new ArgumentException("Provide either a YouTube reference URL or your own content/topic prompt.");

        var channel = await connections.GetAsync(userId, req.TargetChannelId, ct).ConfigureAwait(false);
        if (channel is null)
            throw new ArgumentException("Select one of your connected YouTube channels as the upload target.");

        string? videoId = null;
        string canonicalUrl = string.Empty;
        if (hasUrl)
        {
            var parsed = YouTubeTranscriptFetcher.ParseUrlOrVideoId(req.SourceYouTubeUrl);
            if (!parsed.IsValid || string.IsNullOrWhiteSpace(parsed.CanonicalUrl))
                throw new ArgumentException(parsed.ErrorMessage ?? "Enter a valid YouTube video or Short URL.");
            videoId = parsed.VideoId;
            canonicalUrl = parsed.CanonicalUrl;
        }

        var (defaultFullSlot, defaultShortSlot) = RemakeScriptPlanner.ComputeNextPeakSeoSlots(clock.GetUtcNow().UtcDateTime);
        var now = clock.GetUtcNow().UtcDateTime;

        var job = new RemakeDeliveryJob
        {
            UserId = userId,
            TargetChannelId = channel.ChannelId,
            TargetChannelTitle = channel.ChannelTitle,
            TargetChannelHandle = string.IsNullOrWhiteSpace(channel.ChannelHandle) ? "" : (channel.ChannelHandle.StartsWith('@') ? channel.ChannelHandle : "@" + channel.ChannelHandle),
            SourceMode = hasUrl && hasCustom
                ? RemakeDeliverySourceMode.UrlAndNotes
                : hasUrl ? RemakeDeliverySourceMode.YouTubeUrl : RemakeDeliverySourceMode.CustomContent,
            SourceYouTubeUrl = canonicalUrl,
            SourceVideoId = videoId ?? string.Empty,
            CustomContentPrompt = (req.CustomContentPrompt ?? string.Empty).Trim(),
            StyleNotes = (req.StyleNotes ?? string.Empty).Trim(),
            BrandLabel = string.IsNullOrWhiteSpace(req.BrandLabel) ? channel.ChannelTitle.ToUpperInvariant() : req.BrandLabel.Trim().ToUpperInvariant(),
            Language = string.IsNullOrWhiteSpace(req.Language) ? "hi" : req.Language.Trim().ToLowerInvariant(),
            VoiceId = string.IsNullOrWhiteSpace(req.VoiceId) ? "Orus" : req.VoiceId.Trim(),
            CategoryId = string.IsNullOrWhiteSpace(req.CategoryId) ? "27" : req.CategoryId.Trim(),
            BgmPresetId = string.IsNullOrWhiteSpace(req.BgmPresetId) ? "neon-cyber" : req.BgmPresetId.Trim(),
            GenerateFullVideo = req.GenerateFullVideo,
            GenerateShort = req.GenerateShort,
            GenerateThumbnail = req.GenerateThumbnail,
            GenerateCommunityPack = req.GenerateCommunityPack,
            PublishMode = req.PublishMode,
            FullScheduledAtUtc = req.FullScheduledAtUtc ?? defaultFullSlot,
            ShortScheduledAtUtc = req.ShortScheduledAtUtc ?? defaultShortSlot,
            Status = RemakeDeliveryStatus.Queued,
            CurrentStepLabel = "Queued — local delivery worker will pick this up automatically",
            ProgressPercent = 2,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        job.AddLog($"Job created for target channel {channel.ChannelTitle} ({job.TargetChannelHandle}).");
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
        return job;
    }

    public async Task<RemakeDeliveryJob> SaveCustomBackdropAsync(string userId, string jobId, Stream fileStream, string fileName, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (ext is not (".png" or ".jpg" or ".jpeg" or ".webp"))
            throw new ArgumentException("Upload a PNG, JPG, or WebP backdrop image (e.g. from Google Flow).");

        var dir = Path.Combine(mediaRenderer.GetJobDirectory(job.Id), "uploads");
        Directory.CreateDirectory(dir);
        var dest = Path.Combine(dir, $"flow_backdrop{ext}");
        await using (var fs = File.Create(dest))
            await fileStream.CopyToAsync(fs, ct).ConfigureAwait(false);

        job.CustomBackdropPath = dest;
        job.AddLog($"Uploaded custom Google Flow backdrop ({Path.GetFileName(fileName)}).");
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
        return job;
    }

    public async Task<RemakeDeliveryJob> UpdateDraftAsync(string userId, string jobId, UpdateRemakeDraftRequest req, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        if (!string.IsNullOrWhiteSpace(req.Title)) job.Title = req.Title.Trim();
        if (req.Description is not null) job.Description = req.Description.Trim();
        if (req.Tags is not null) job.Tags = req.Tags.Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).ToList();
        if (req.PinnedComment is not null) job.PinnedComment = req.PinnedComment.Trim();
        if (!string.IsNullOrWhiteSpace(req.ShortTitle)) job.ShortTitle = req.ShortTitle.Trim();
        if (req.ShortDescription is not null) job.ShortDescription = req.ShortDescription.Trim();
        if (req.ShortTags is not null) job.ShortTags = req.ShortTags.Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).ToList();
        if (req.CommunityPostText is not null) job.CommunityPack.PostText = req.CommunityPostText.Trim();
        if (req.CommunityPollOptions is not null) job.CommunityPack.PollOptions = req.CommunityPollOptions.Where(o => !string.IsNullOrWhiteSpace(o)).Select(o => o.Trim()).Take(4).ToList();
        if (req.PublishMode.HasValue) job.PublishMode = req.PublishMode.Value;
        if (req.FullScheduledAtUtc.HasValue) job.FullScheduledAtUtc = req.FullScheduledAtUtc.Value;
        if (req.ShortScheduledAtUtc.HasValue) job.ShortScheduledAtUtc = req.ShortScheduledAtUtc.Value;

        if (!string.IsNullOrWhiteSpace(req.TargetChannelId) && !string.Equals(req.TargetChannelId, job.TargetChannelId, StringComparison.Ordinal))
        {
            var ch = await connections.GetAsync(userId, req.TargetChannelId, ct).ConfigureAwait(false)
                ?? throw new ArgumentException("Selected target YouTube channel is not connected.");
            job.TargetChannelId = ch.ChannelId;
            job.TargetChannelTitle = ch.ChannelTitle;
            job.TargetChannelHandle = string.IsNullOrWhiteSpace(ch.ChannelHandle) ? "" : (ch.ChannelHandle.StartsWith('@') ? ch.ChannelHandle : "@" + ch.ChannelHandle);
        }

        job.AddLog("Updated SEO metadata & delivery settings.");
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
        return job;
    }

    public async Task<RemakeDeliveryJob> RetryAsync(string userId, string jobId, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        job.Status = RemakeDeliveryStatus.Queued;
        job.ErrorMessage = null;
        job.ProgressPercent = 2;
        job.CurrentStepLabel = "Re-queued for local delivery agent";
        job.AddLog("Job manually re-queued for retry.");
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
        return job;
    }

    public async Task<RemakeDeliveryJob> CancelAsync(string userId, string jobId, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        job.Status = RemakeDeliveryStatus.Cancelled;
        job.CurrentStepLabel = "Cancelled by user";
        job.AddLog("Job cancelled by user.");
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
        return job;
    }

    public async Task<bool> DeleteAsync(string userId, string jobId, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        var deleted = await repository.DeleteAsync(job.Id, ct).ConfigureAwait(false);
        try
        {
            var dir = mediaRenderer.GetJobDirectory(job.Id);
            if (Directory.Exists(dir)) Directory.Delete(dir, recursive: true);
        }
        catch { /* best effort local cleanup */ }
        return deleted;
    }

    /// <summary>
    /// Uploads rendered Full 16:9 Video (with custom thumbnail, chapters, tags, peak schedule, and
    /// pinned/first comment) and Companion 9:16 Short (automatically injecting the Full Video's
    /// live YouTube URL into the Short's description!) to the user's chosen connected YouTube channel.
    /// </summary>
    public async Task<RemakeDeliveryJob> PublishToYouTubeAsync(string userId, string jobId, PublishRemakeJobRequest req, CancellationToken ct)
    {
        var job = await GetOwnedJobAsync(userId, jobId, ct).ConfigureAwait(false);
        var mode = req.PublishMode ?? (job.PublishMode == RemakeDeliveryPublishMode.ReviewFirst ? RemakeDeliveryPublishMode.SchedulePeakSeo : job.PublishMode);
        var (defaultFullSlot, defaultShortSlot) = RemakeScriptPlanner.ComputeNextPeakSeoSlots(clock.GetUtcNow().UtcDateTime);
        var fullScheduleUtc = mode == RemakeDeliveryPublishMode.SchedulePeakSeo
            ? EnsureFutureUtc(req.FullScheduledAtUtc ?? job.FullScheduledAtUtc ?? defaultFullSlot)
            : (DateTime?)null;
        var shortScheduleUtc = mode == RemakeDeliveryPublishMode.SchedulePeakSeo
            ? EnsureFutureUtc(req.ShortScheduledAtUtc ?? job.ShortScheduledAtUtc ?? (fullScheduleUtc ?? defaultFullSlot).AddMinutes(90))
            : (DateTime?)null;

        var conn = await connections.GetAsync(userId, job.TargetChannelId, ct).ConfigureAwait(false);
        if (conn is null || conn.RevokedAt is not null)
            throw new InvalidOperationException($"Target channel '{job.TargetChannelTitle}' is not connected or needs YouTube reconnect.");

        job.Status = RemakeDeliveryStatus.UploadingToYouTube;
        job.CurrentStepLabel = $"Uploading to {conn.ChannelTitle} via YouTube Data API v3…";
        job.ProgressPercent = 88;
        job.ErrorMessage = null;
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);

        try
        {
            // 1. Upload Full 16:9 Video + Custom Thumbnail first so we obtain its exact live YouTube URL!
            if (req.PublishFull && !string.IsNullOrWhiteSpace(job.FullVideoPath) && File.Exists(job.FullVideoPath) && string.IsNullOrWhiteSpace(job.FullYouTubeVideoId))
            {
                byte[]? thumbJpeg = null;
                if (!string.IsNullOrWhiteSpace(job.ThumbnailPath) && File.Exists(job.ThumbnailPath))
                {
                    var rawThumb = await File.ReadAllBytesAsync(job.ThumbnailPath, ct).ConfigureAwait(false);
                    thumbJpeg = await thumbnailService.NormalizeAsync(rawThumb, ct).ConfigureAwait(false);
                }

                var fullMeta = new NormalizedYouTubeMetadata(
                    Title: job.Title,
                    Description: job.Description,
                    Tags: job.Tags,
                    CategoryId: job.CategoryId,
                    Privacy: fullScheduleUtc.HasValue ? "private" : "public",
                    MadeForKids: false,
                    NotifySubscribers: true,
                    PublishAt: fullScheduleUtc,
                    Language: job.Language);

                var canComment = YouTubeOAuthClient.AllowsComments(conn.Scopes) && !fullScheduleUtc.HasValue;
                var fullUpload = uploadManager.Start(new YouTubeUploadRequest(
                    UserId: userId,
                    JobId: $"{job.Id}_full",
                    StorageKey: string.Empty,
                    SizeBytes: new FileInfo(job.FullVideoPath).Length,
                    ChannelId: conn.ChannelId,
                    ChannelTitle: conn.ChannelTitle,
                    Metadata: fullMeta,
                    FirstComment: canComment ? job.PinnedComment : null,
                    LocalFilePath: job.FullVideoPath,
                    ThumbnailJpeg: thumbJpeg));

                job.FullUploadId = fullUpload.UploadId;
                job.AddLog($"Started YouTube upload for Full 16:9 Video ({(fullScheduleUtc.HasValue ? $"Scheduled {fullScheduleUtc:u}" : "Public now")}).");
                await repository.UpsertAsync(job, ct).ConfigureAwait(false);

                var finishedFull = await WaitForUploadAsync(userId, fullUpload.UploadId, ct).ConfigureAwait(false);
                if (finishedFull.State != YouTubeUploadState.Completed)
                    throw new InvalidOperationException($"Full video YouTube upload failed: {finishedFull.Error ?? finishedFull.ErrorCode}");

                job.FullYouTubeVideoId = finishedFull.VideoId;
                job.FullYouTubeUrl = finishedFull.VideoUrl ?? (finishedFull.VideoId is not null ? $"https://youtu.be/{finishedFull.VideoId}" : null);
                job.FullYouTubeStudioUrl = finishedFull.StudioUrl;
                RemakeScriptPlanner.RefreshDescriptions(job); // Injects exact FullYouTubeUrl into ShortDescription!
                job.AddLog($"Full 16:9 Video uploaded cleanly: {job.FullYouTubeUrl} (Thumbnail set={finishedFull.ThumbnailSet}).");
                await repository.UpsertAsync(job, ct).ConfigureAwait(false);
            }

            // 2. Upload Companion 9:16 Short (+90m later when scheduled, already referencing FullYouTubeUrl!)
            if (req.PublishShort && !string.IsNullOrWhiteSpace(job.ShortVideoPath) && File.Exists(job.ShortVideoPath) && string.IsNullOrWhiteSpace(job.ShortYouTubeVideoId))
            {
                var shortMeta = new NormalizedYouTubeMetadata(
                    Title: job.ShortTitle,
                    Description: job.ShortDescription,
                    Tags: job.ShortTags,
                    CategoryId: job.CategoryId,
                    Privacy: shortScheduleUtc.HasValue ? "private" : "public",
                    MadeForKids: false,
                    NotifySubscribers: true,
                    PublishAt: shortScheduleUtc,
                    Language: job.Language);

                var shortUpload = uploadManager.Start(new YouTubeUploadRequest(
                    UserId: userId,
                    JobId: $"{job.Id}_short",
                    StorageKey: string.Empty,
                    SizeBytes: new FileInfo(job.ShortVideoPath).Length,
                    ChannelId: conn.ChannelId,
                    ChannelTitle: conn.ChannelTitle,
                    Metadata: shortMeta,
                    LocalFilePath: job.ShortVideoPath));

                job.ShortUploadId = shortUpload.UploadId;
                job.AddLog($"Started YouTube upload for Companion 9:16 Short ({(shortScheduleUtc.HasValue ? $"Scheduled {shortScheduleUtc:u}" : "Public now")}).");
                await repository.UpsertAsync(job, ct).ConfigureAwait(false);

                var finishedShort = await WaitForUploadAsync(userId, shortUpload.UploadId, ct).ConfigureAwait(false);
                if (finishedShort.State != YouTubeUploadState.Completed)
                    throw new InvalidOperationException($"Companion Short YouTube upload failed: {finishedShort.Error ?? finishedShort.ErrorCode}");

                job.ShortYouTubeVideoId = finishedShort.VideoId;
                job.ShortYouTubeUrl = finishedShort.VideoId is not null ? $"https://youtube.com/shorts/{finishedShort.VideoId}" : finishedShort.VideoUrl;
                job.ShortYouTubeStudioUrl = finishedShort.StudioUrl;
                job.AddLog($"Companion 9:16 Short uploaded cleanly: {job.ShortYouTubeUrl}.");
            }

            job.FullScheduledAtUtc = fullScheduleUtc ?? job.FullScheduledAtUtc;
            job.ShortScheduledAtUtc = shortScheduleUtc ?? job.ShortScheduledAtUtc;
            job.Status = fullScheduleUtc.HasValue || shortScheduleUtc.HasValue ? RemakeDeliveryStatus.Scheduled : RemakeDeliveryStatus.Published;
            job.CurrentStepLabel = job.Status == RemakeDeliveryStatus.Scheduled
                ? $"Scheduled on {conn.ChannelTitle}!"
                : $"Published live on {conn.ChannelTitle}!";
            job.ProgressPercent = 100;
            job.CompletedAtUtc = clock.GetUtcNow().UtcDateTime;
            await repository.UpsertAsync(job, ct).ConfigureAwait(false);
            return job;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            job.Status = RemakeDeliveryStatus.Failed;
            job.ErrorMessage = ex.Message;
            job.CurrentStepLabel = "YouTube upload failed — click Retry or Publish again";
            job.AddLog($"ERROR during YouTube upload: {ex.Message}");
            await repository.UpsertAsync(job, ct).ConfigureAwait(false);
            throw;
        }
    }

    /// <summary>
    /// Full autonomous local pipeline called by <see cref="RemakeAgentBackgroundWorker"/>.
    /// </summary>
    public async Task ExecuteJobAsync(RemakeDeliveryJob job, CancellationToken ct)
    {
        try
        {
            // Step 1: Extract reference YouTube video transcript & metadata if URL given
            if (!string.IsNullOrWhiteSpace(job.SourceYouTubeUrl))
            {
                await SetStageAsync(job, RemakeDeliveryStatus.ExtractingSource, "Extracting YouTube metadata & spoken transcript…", 8, ct).ConfigureAwait(false);
                try
                {
                    var fetched = await transcriptFetcher.FetchAsync(job.SourceYouTubeUrl, ct).ConfigureAwait(false);
                    job.SourceVideoId = fetched.VideoId;
                    job.SourceTitle = fetched.Title;
                    job.SourceAuthor = fetched.Author ?? string.Empty;
                    job.SourceTranscriptExcerpt = fetched.TranscriptText.Length > 7000
                        ? fetched.TranscriptText[..7000]
                        : fetched.TranscriptText;
                    job.AddLog($"Fetched reference video \"{fetched.Title}\" ({(fetched.HasTranscript ? $"{fetched.TranscriptText.Length} chars transcript" : "title & description only")}).");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    job.AddLog($"Reference transcript fetch partial ({ex.Message}); proceeding with available title/notes.");
                }
            }

            // Step 2: Plan 100% original recreation blueprint (Full Video + Short + Thumbnail + Community Poll + SEO)
            await SetStageAsync(job, RemakeDeliveryStatus.PlanningScript, "Writing 100% original script, chapters, Short & SEO pack…", 18, ct).ConfigureAwait(false);
            var planInput = new RemakePlanInput(
                job.SourceTitle,
                job.SourceAuthor,
                job.SourceTranscriptExcerpt,
                job.CustomContentPrompt,
                job.StyleNotes,
                job.Language,
                job.TargetChannelTitle,
                job.TargetChannelHandle,
                job.BrandLabel);

            string? aiRawJson = null;
            try
            {
                var outcome = await ai.TextAsync(
                    new AiTextRequest
                    {
                        Prompt = RemakeScriptPlanner.BuildAiPrompt(planInput),
                        SystemPrompt = "You are a senior YouTube strategist. Return strict valid JSON only, with 100% original non-copied content."
                    },
                    new AiCallContext(UserId: job.UserId),
                    ct).ConfigureAwait(false);

                if (outcome.IsSuccess && outcome.Value is { Text.Length: > 0 } textVal)
                {
                    aiRawJson = textVal.Text;
                    job.AddLog($"Original script blueprint written via {textVal.Provenance.ProviderId}.");
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogInformation(ex, "AI text planner unavailable for job {JobId}; using deterministic local blueprint planner.", job.Id);
            }

            RemakeScriptPlanner.ApplyPlan(job, aiRawJson, planInput);
            if (aiRawJson is null) job.AddLog("Built structured original blueprint with built-in local planner.");
            await repository.UpsertAsync(job, ct).ConfigureAwait(false);

            // Step 3: Generate Hero Backdrop + 16:9 Thumbnail + 1:1 Community Card
            await SetStageAsync(job, RemakeDeliveryStatus.GeneratingVisuals, "Generating hero art, 1280×720 thumbnail & 1:1 community card…", 30, ct).ConfigureAwait(false);
            await mediaRenderer.GenerateHeroBackdropAsync(job, ct).ConfigureAwait(false);
            await mediaRenderer.RenderStillsAsync(job, ct).ConfigureAwait(false);
            await repository.UpsertAsync(job, ct).ConfigureAwait(false);

            // Step 4: Synthesize Audio + Lyria BGM
            await SetStageAsync(job, RemakeDeliveryStatus.SynthesizingAudio, "Synthesizing voiceovers & mastering Lyria BGM audio…", 44, ct).ConfigureAwait(false);
            (string FullWav, double FullSec)? fullAudio = null;
            (string ShortWav, double ShortSec)? shortAudio = null;

            if (job.GenerateFullVideo && job.FullScenes.Count > 0)
                fullAudio = await mediaRenderer.SynthesizeAndMasterFullAudioAsync(job, ct).ConfigureAwait(false);
            if (job.GenerateShort && job.ShortBeats.Count > 0)
                shortAudio = await mediaRenderer.SynthesizeAndMasterShortAudioAsync(job, ct).ConfigureAwait(false);

            await repository.UpsertAsync(job, ct).ConfigureAwait(false);

            // Step 5: Render Full 16:9 1080p MP4
            if (fullAudio.HasValue)
            {
                await SetStageAsync(job, RemakeDeliveryStatus.RenderingFullVideo, "Rendering full 1080p animated motion-graphics video…", 55, ct).ConfigureAwait(false);
                await mediaRenderer.RenderFullVideoAsync(job, fullAudio.Value.FullWav, fullAudio.Value.FullSec, async pct =>
                {
                    job.ProgressPercent = 55 + (int)Math.Round(pct * 0.22);
                    job.CurrentStepLabel = $"Rendering full 1080p video ({pct}%)…";
                    await repository.UpsertAsync(job, ct).ConfigureAwait(false);
                }, ct).ConfigureAwait(false);
            }

            // Step 6: Render Companion 9:16 Short MP4
            if (shortAudio.HasValue)
            {
                await SetStageAsync(job, RemakeDeliveryStatus.RenderingShort, "Rendering companion 9:16 vertical Short…", 80, ct).ConfigureAwait(false);
                await mediaRenderer.RenderShortVideoAsync(job, shortAudio.Value.ShortWav, shortAudio.Value.ShortSec, ct).ConfigureAwait(false);
            }

            // Step 7: ReviewFirst vs Automatic YouTube Delivery!
            if (job.PublishMode == RemakeDeliveryPublishMode.ReviewFirst)
            {
                job.Status = RemakeDeliveryStatus.ReadyForReview;
                job.CurrentStepLabel = "All assets rendered — review previews & click Publish/Schedule!";
                job.ProgressPercent = 100;
                job.CompletedAtUtc = clock.GetUtcNow().UtcDateTime;
                job.AddLog("Delivery pack ready for review in AnimStudio UI.");
                await repository.UpsertAsync(job, ct).ConfigureAwait(false);
            }
            else
            {
                await PublishToYouTubeAsync(job.UserId, job.Id, new PublishRemakeJobRequest(job.PublishMode, job.FullScheduledAtUtc, job.ShortScheduledAtUtc), ct).ConfigureAwait(false);
            }
        }
        catch (OperationCanceledException)
        {
            job.Status = RemakeDeliveryStatus.Cancelled;
            job.CurrentStepLabel = "Cancelled";
            await repository.UpsertAsync(job, CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Remake delivery job {JobId} failed.", job.Id);
            job.Status = RemakeDeliveryStatus.Failed;
            job.ErrorMessage = ex.Message;
            job.CurrentStepLabel = "Failed — inspect log & click Retry";
            job.AddLog($"FAILED: {ex.Message}");
            await repository.UpsertAsync(job, CancellationToken.None).ConfigureAwait(false);
        }
    }

    private async Task SetStageAsync(RemakeDeliveryJob job, RemakeDeliveryStatus status, string label, int pct, CancellationToken ct)
    {
        job.Status = status;
        job.CurrentStepLabel = label;
        job.ProgressPercent = pct;
        job.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
        await repository.UpsertAsync(job, ct).ConfigureAwait(false);
    }

    private async Task<YouTubeUploadStatus> WaitForUploadAsync(string userId, string uploadId, CancellationToken ct)
    {
        var deadline = DateTime.UtcNow.AddMinutes(30);
        while (DateTime.UtcNow < deadline)
        {
            ct.ThrowIfCancellationRequested();
            var snap = uploadManager.Get(userId, uploadId)
                ?? throw new InvalidOperationException("YouTube upload session disappeared.");
            if (snap.State is YouTubeUploadState.Completed or YouTubeUploadState.Failed or YouTubeUploadState.Cancelled)
                return snap;
            await Task.Delay(TimeSpan.FromSeconds(2), ct).ConfigureAwait(false);
        }
        throw new TimeoutException("Timed out waiting for YouTube upload to finish.");
    }

    private DateTime EnsureFutureUtc(DateTime dt)
    {
        var utc = dt.Kind == DateTimeKind.Utc ? dt : dt.ToUniversalTime();
        var minFuture = clock.GetUtcNow().UtcDateTime.AddMinutes(10);
        return utc < minFuture ? RemakeScriptPlanner.ComputeNextPeakSeoSlots(clock.GetUtcNow().UtcDateTime).FullUtc : utc;
    }
}
