using System.ComponentModel.DataAnnotations;
using AnimStudio.Api.Common;
using AnimStudio.Api.Contracts;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Security;
using AnimStudio.Application.Shorts;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// The Shorts page: every short the user has made, across all projects, with where each one
/// has gone (Google Drive, YouTube) - so a batch can be found, finished and sent on after
/// the dialog that started it is long closed, and many can be sent in one go.
/// <para>
/// Everything is read and written for the signed-in user only: shorts are gathered from
/// the user's own projects, and every id a bulk action names is checked against its owner
/// one by one, so a foreign id is simply reported as not found.
/// </para>
/// </summary>
[ApiController]
[Route("api/shorts")]
public sealed class ShortsController(
    IProjectRepository projects,
    IRenderJobRepository jobs,
    IAssetRepository assets,
    IPhoneHandoffRepository handoffs,
    IYouTubePublicationRepository publications,
    YouTubeUploadManager uploads,
    PhoneHandoffManager handoffManager,
    GoogleDriveConnectionStore drive,
    IContentTopicRepository topics,
    IOptionsMonitor<ShortsOptions> options,
    ICurrentUser currentUser,
    TimeProvider clock,
    ILogger<ShortsController> logger) : ControllerBase
{
    /// <summary>Publish records and Drive copies read per overview; far more than one person makes.</summary>
    private const int MaxRecords = 2000;

    /// <summary>
    /// Every short (or, with <paramref name="scope"/> <c>all</c>, every render) with its Drive
    /// and YouTube state, the counts the page's tiles show, each auto-shorts project's stock
    /// of unused clips, and what needs attention.
    /// </summary>
    [HttpGet("overview")]
    public async Task<ActionResult<ApiResponse<ShortsOverviewResponse>>> Overview(
        [FromQuery] string? projectId, [FromQuery] string? scope, CancellationToken ct)
    {
        if (projectId is not null && !ShortsIds.IsEntityId(projectId))
            return BadRequest(ApiResponse<ShortsOverviewResponse>.Fail("Unknown project.", new ApiError("project-invalid", "Unknown project.", Field: "projectId")));

        var userId = currentUser.UserId;
        var everything = string.Equals(scope, "all", StringComparison.OrdinalIgnoreCase);
        var state = await LoadOverviewStateAsync(userId, projectId, includeYouTube: true, includeAllRenders: everything, ct);

        var settings = options.CurrentValue;
        var now = clock.GetUtcNow().UtcDateTime;
        var counts = new ShortsCountsResponse(
            state.States.Count,
            state.States.Count(s => !s.Job.IsTerminal),
            state.States.Count(s => ShortsOverview.IsReady(s.Job)),
            state.States.Count(s => s.Job.Status == RenderJobStatus.Failed),
            state.States.Count(s => s.OnYouTube),
            state.States.Count(s => ShortsOverview.IsReady(s.Job) && !s.OnYouTube),
            state.States.Count(s => s.OnDrive),
            state.States.Count(s => ShortsOverview.IsReady(s.Job) && !s.OnDrive),
            state.States.Count(s => s.Job.CreatedAt >= now.AddDays(-7) && s.Job.Status is not (RenderJobStatus.Failed or RenderJobStatus.Cancelled)),
            Math.Max(0, settings.WeeklyGoal));

        return Ok(ApiResponse<ShortsOverviewResponse>.Ok(new ShortsOverviewResponse(
            [.. state.Rows.OrderByDescending(r => r.Job.CreatedAt)],
            counts,
            [.. state.Pools.Select(p => new ShortsPoolResponse(p.ProjectId, p.ProjectName, p.Videos, p.Images, p.UnusedVideos, p.UnusedImages, p.Batches, p.Shorts))],
            ShortsOverview.Alerts(state.States, state.Pools, settings, now))));
    }

    /// <summary>
    /// Fast count of actionable warnings/errors on Shorts (used by the shell badge without loading
    /// publication history, UI rows, or full project entities).
    /// </summary>
    [HttpGet("attention")]
    public async Task<ActionResult<ApiResponse<ShortsAttentionResponse>>> Attention(CancellationToken ct)
    {
        var state = await LoadOverviewStateAsync(currentUser.UserId, projectId: null, includeYouTube: false, includeAllRenders: false, ct);
        var alerts = ShortsOverview.Alerts(state.States, state.Pools, options.CurrentValue, clock.GetUtcNow().UtcDateTime);
        var count = alerts.Count(a => !string.Equals(a.Severity, "info", StringComparison.OrdinalIgnoreCase));
        return Ok(ApiResponse<ShortsAttentionResponse>.Ok(new ShortsAttentionResponse(count)));
    }

    private async Task<(List<ShortRowResponse> Rows, List<ShortState> States, List<ShortsPool> Pools)> LoadOverviewStateAsync(
        string userId, string? projectId, bool includeYouTube, bool includeAllRenders, CancellationToken ct)
    {
        var ownedTask = projects.ListSummariesByUserAsync(userId, ct);
        var handoffsTask = includeYouTube
            ? handoffs.ListOverviewSummariesAsync(userId, MaxRecords, ct)
            : handoffs.ListAttentionSummariesAsync(userId, MaxRecords, ct);
        var publishedTask = includeYouTube
            ? publications.ListByUserAsync(userId, projectId, MaxRecords, ct)
            : Task.FromResult<IReadOnlyList<YouTubePublication>>([]);
        var batchProjectIdsTask = includeYouTube && projectId is null
            ? jobs.ListBatchProjectIdsAsync(userId, [], ct)
            : Task.FromResult<IReadOnlyList<string>>(projectId is not null ? [projectId] : []);

        await Task.WhenAll(ownedTask, batchProjectIdsTask);

        var owned = await ownedTask;
        var inScope = projectId is null ? owned : [.. owned.Where(p => p.Id == projectId)];
        if (projectId is not null && inScope.Count == 0) throw new KeyNotFoundException();

        var inScopeIds = inScope.Select(p => p.Id).ToList();
        var inScopeSet = inScopeIds.ToHashSet(StringComparer.Ordinal);
        var jobLimit = projectId is not null ? 200 : Math.Clamp(inScopeIds.Count * 100, 300, 1500);
        DateTime? weeklyCutoff = options.CurrentValue.WeeklyGoal > 0 ? clock.GetUtcNow().UtcDateTime.AddDays(-7) : null;

        // Launch jobs and pool assets immediately in parallel while handoffs & publications remain in flight.
        var jobsTask = inScopeIds.Count == 0
            ? Task.FromResult<IReadOnlyList<RenderJob>>([])
            : includeYouTube
                ? jobs.ListRecentForOverviewAsync(userId, inScopeIds, jobLimit, ct)
                : jobs.ListAttentionJobsAsync(userId, inScopeIds, weeklyCutoff, jobLimit, ct, includeBatches: false);

        var poolProjectIds = includeYouTube
            ? (projectId is not null ? inScopeIds : [.. (await batchProjectIdsTask).Where(inScopeSet.Contains)])
            : [];
        var assetsTask = poolProjectIds.Count == 0
            ? Task.FromResult<IReadOnlyList<Domain.Assets.Asset>>([])
            : assets.ListShortSourcesByProjectsAsync(poolProjectIds, ct);

        await Task.WhenAll(handoffsTask, publishedTask, jobsTask, assetsTask);

        var published = (await publishedTask)
            .Where(p => !string.IsNullOrEmpty(p.JobId))
            .GroupBy(p => p.JobId, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(p => p.PublishedAt).First(), StringComparer.Ordinal);
        var uploading = includeYouTube
            ? uploads.List(userId, null)
                .GroupBy(u => u.JobId, StringComparer.Ordinal)
                .ToDictionary(g => g.Key, g => g.OrderByDescending(u => u.StartedAt).First(), StringComparer.Ordinal)
            : new Dictionary<string, YouTubeUploadStatus>(StringComparer.Ordinal);
        var copies = (await handoffsTask)
            .Where(h => h.State != PhoneHandoffState.Cancelled)
            .GroupBy(h => h.JobId, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(h => h.CreatedAt).First(), StringComparer.Ordinal);

        var allJobs = await jobsTask;
        var jobsByProject = allJobs
            .GroupBy(j => j.ProjectId, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<RenderJob>)[.. g], StringComparer.Ordinal);

        var allAssets = await assetsTask;
        var assetsByProject = allAssets
            .GroupBy(a => a.ProjectId, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<Domain.Assets.Asset>)[.. g], StringComparer.Ordinal);

        var rows = new List<ShortRowResponse>();
        var states = new List<ShortState>();
        var pools = new List<ShortsPool>();

        foreach (var project in inScope)
        {
            var projectJobs = jobsByProject.GetValueOrDefault(project.Id) ?? [];

            foreach (var job in projectJobs.Where(j => includeAllRenders || IsShort(j)))
            {
                var copy = copies.GetValueOrDefault(job.Id);
                var youtube = includeYouTube ? YouTubeState(job.Id, published, uploading, copies) : null;
                if (includeYouTube)
                {
                    var driveState = copy is null ? null : DriveState(copy);
                    rows.Add(new ShortRowResponse(job.ToResponse(), project.Name, driveState, youtube));
                }
                states.Add(new ShortState(job,
                    youtube?.State == "Published",
                    copy is { DriveMissing: false, State: PhoneHandoffState.Saved or PhoneHandoffState.WaitingForPhone or PhoneHandoffState.Applied or PhoneHandoffState.Expired },
                    copy?.State == PhoneHandoffState.Failed || copy?.DriveMissing == true));
            }

            // Stock is only worth reading for a project that makes auto shorts (or the one asked about).
            if (includeYouTube && (projectId is not null || projectJobs.Any(j => j.Batch is not null)))
            {
                pools.Add(ShortsOverview.Pool(project.Id, project.Name, assetsByProject.GetValueOrDefault(project.Id) ?? [], projectJobs));
            }
        }

        return (rows, states, pools);
    }

    /// <summary>How many renders each of a project's files has been used in, for the Auto Shorts picker's "used" marks.</summary>
    [HttpGet("usage")]
    public async Task<ActionResult<ApiResponse<Dictionary<string, int>>>> Usage([FromQuery] string projectId, CancellationToken ct)
    {
        if (!ShortsIds.IsEntityId(projectId))
            return BadRequest(ApiResponse<Dictionary<string, int>>.Fail("Unknown project.", new ApiError("project-invalid", "Unknown project.", Field: "projectId")));

        await EnsureOwnedAsync(projectId, ct);
        return Ok(ApiResponse<Dictionary<string, int>>.Ok(ShortsOverview.CountUses(await jobs.ListByProjectAsync(projectId, ct))));
    }

    /// <summary>
    /// Renders still running and Drive copies still on their way, across every project, so
    /// the activity panel can pick them back up after a page refresh.
    /// </summary>
    [HttpGet("active")]
    public async Task<ActionResult<ApiResponse<ShortsActiveResponse>>> Active(CancellationToken ct)
    {
        var userId = currentUser.UserId;
        var projectIdsTask = projects.ListIdsByUserAsync(userId, 200, ct);
        var handoffsTask = handoffs.ListActiveByUserAsync(userId, ct);
        await Task.WhenAll(projectIdsTask, handoffsTask);

        var projectIds = await projectIdsTask;
        var runningJobs = projectIds.Count == 0
            ? []
            : await jobs.ListActiveByProjectsAsync(projectIds, ct);
        var running = runningJobs
            .Select(j => j.ToResponse())
            .OrderBy(j => j.CreatedAt)
            .ToList();

        var sending = (await handoffsTask)
            .Select(handoffManager.Describe)
            .ToList();

        return Ok(ApiResponse<ShortsActiveResponse>.Ok(new ShortsActiveResponse(running, sending)));
    }

    /// <summary>
    /// Copies many renders to Google Drive in one go. A finished render starts copying now;
    /// one still rendering is copied the moment it finishes. Renders already on Drive (or on
    /// their way) are skipped unless <see cref="ShortsDriveRequest.Again"/> is set.
    /// </summary>
    [HttpPost("drive")]
    public async Task<ActionResult<ApiResponse<ShortsBulkResponse>>> SaveToDrive([FromBody] ShortsDriveRequest request, CancellationToken ct)
    {
        if (!request.JobIds.All(ShortsIds.IsEntityId)) return BadJobIds();

        DriveTarget target;
        ContentTopic? requestedTopic;
        try
        {
            target = await drive.ResolveAsync(currentUser.UserId, request.ChannelId, request.FolderName, ct);
            requestedTopic = await DriveCopies.ResolveTopicAsync(topics, currentUser.UserId, request.TopicId, ct);
        }
        catch (YouTubePublishException ex)
        {
            return BadRequest(ApiResponse<ShortsBulkResponse>.Fail(ex.Message,
                new ApiError(ex.Code, ex.Message, Field: ex.Code switch { "drive-folder-invalid" => "folderName", "topic-invalid" => "topicId", _ => "drive" })));
        }
        var topicCache = new Dictionary<string, ContentTopic?>(StringComparer.Ordinal);

        var results = new List<ShortsBulkResult>();
        foreach (var jobId in request.JobIds.Distinct(StringComparer.Ordinal))
        {
            var job = await LoadOwnedJobOrNullAsync(jobId, ct);
            if (job is null) { results.Add(ShortsBulkResult.Refuse(jobId, "not-found", "This render is no longer there.")); continue; }

            if (job.Status is RenderJobStatus.Failed or RenderJobStatus.Cancelled)
            {
                results.Add(ShortsBulkResult.Refuse(jobId, "render-not-ready", "This render didn't finish, so there is nothing to copy."));
                continue;
            }

            if (!request.Again)
            {
                var existing = (await handoffs.ListByUserAsync(currentUser.UserId, job.Id, 10, ct))
                    .FirstOrDefault(h => !h.DriveMissing && h.State is not (PhoneHandoffState.Failed or PhoneHandoffState.Cancelled));
                if (existing is not null)
                {
                    results.Add(ShortsBulkResult.Skip(jobId, "already-on-drive", "Already on Google Drive, or on its way."));
                    continue;
                }
            }

            var ready = ShortsOverview.IsReady(job);
            var projectName = await ProjectNameAsync(job.ProjectId, ct);
            var title = DriveLayout.TitleFor(job, projectName);
            // The topic asked for now, else the one the short was made for.
            var topic = requestedTopic;
            if (topic is null && job.TopicId is { } madeFor)
            {
                if (!topicCache.TryGetValue(madeFor, out topic)) topicCache[madeFor] = topic = await topics.GetAsync(madeFor, ct);
                if (topic is not null && !string.Equals(topic.UserId, currentUser.UserId, StringComparison.Ordinal)) topic = null;
            }
            var handoff = DriveCopies.SaveOnly(currentUser.UserId, job, projectName, request.ChannelId, title, target,
                ready ? PhoneHandoffState.Sending : PhoneHandoffState.WaitingForRender, topic);
            handoff.TotalBytes = job.OutputSizeBytes ?? 0;
            await handoffs.UpsertAsync(handoff, ct);
            if (ready) handoffManager.StartSending(handoff, job.OutputStorageKey!, job.OutputSizeBytes ?? 0);
            results.Add(ShortsBulkResult.Start(jobId, ready ? "Copying to Google Drive." : "Will copy as soon as it finishes rendering."));
        }

        logger.LogInformation("User {UserId} sent {Count} renders to Google Drive", currentUser.UserId, results.Count(r => r.Ok && !r.Skipped));
        return Accepted(ApiResponse<ShortsBulkResponse>.Ok(ShortsBulkResponse.From(results)));
    }

    /// <summary>Most copies one check looks at; each costs a Drive call or four.</summary>
    private const int MaxDriveChecked = 300;

    /// <summary>A check walks Drive file by file, so only a couple run at once.</summary>
    private static readonly SemaphoreSlim DriveCheckSlots = new(2, 2);

    /// <summary>
    /// Asks Drive about every copy the page counts as "On Drive": one deleted or trashed there
    /// is marked missing (so it counts as not on Drive and can be saved again). With
    /// <see cref="ShortsDriveCheckRequest.Organize"/>, copies made before the project / day /
    /// batch folders existed are moved into them and renamed with their number. With
    /// <see cref="ShortsDriveCheckRequest.RemoveMissing"/>, a copy gone from Drive leaves the
    /// library instead (its render stays in the studio, so it can be saved again).
    /// </summary>
    [HttpPost("drive/check")]
    public async Task<ActionResult<ApiResponse<ShortsDriveCheckResponse>>> CheckDrive(
        [FromBody] ShortsDriveCheckRequest? request, [FromServices] GoogleDriveClient driveClient, CancellationToken ct)
    {
        if (!await DriveCheckSlots.WaitAsync(TimeSpan.FromSeconds(5), ct))
            return StatusCode(StatusCodes.Status429TooManyRequests, ApiResponse<ShortsDriveCheckResponse>.Fail(
                "A Drive check is already running. Try again in a minute.", new ApiError("drive-busy", "A Drive check is already running. Try again in a minute.")));
        try
        {
            var userId = currentUser.UserId;
            var organize = request?.Organize == true;
            var removeMissing = request?.RemoveMissing == true;
            var copies = (await handoffs.ListByUserAsync(userId, null, MaxRecords, ct))
                .Where(h => h.DriveFileId is not null
                            && h.State is PhoneHandoffState.Saved or PhoneHandoffState.WaitingForPhone or PhoneHandoffState.Applied or PhoneHandoffState.Expired)
                .Take(MaxDriveChecked)
                .ToList();

            // One token per Drive; null once that Drive has refused, so the rest of its copies are skipped.
            var tokens = new Dictionary<string, string?>(StringComparer.Ordinal);
            int present = 0, missing = 0, moved = 0, failed = 0, removed = 0;
            string? firstError = null;

            foreach (var h in copies)
            {
                var target = new DriveTarget(userId, h.DriveChannelId, h.DriveFolderName);
                var key = h.DriveChannelId ?? string.Empty;
                try
                {
                    if (!tokens.TryGetValue(key, out var token))
                    {
                        try
                        {
                            token = await drive.GetAccessTokenAsync(target, ct);
                        }
                        finally
                        {
                            tokens[key] = token;
                        }
                    }
                    if (token is null) { failed++; continue; }

                    var file = await driveClient.GetFileAsync(token, h.DriveFileId!, ct);
                    var gone = file is null || file.Trashed;
                    var changed = gone != h.DriveMissing;
                    h.DriveMissing = gone;

                    if (gone && removeMissing)
                    {
                        // Same as a library delete, so the topic-tagged render isn't filed again on the next load.
                        h.State = PhoneHandoffState.Cancelled;
                        h.ErrorCode = ShortsLibraryController.DeletedCode;
                        h.Error = "Deleted on Google Drive.";
                        removed++;
                        changed = true;
                    }
                    else if (gone)
                    {
                        missing++;
                    }
                    else
                    {
                        present++;
                        // Copies filed before the folders existed, still under the old shared placeholder name, or whose job has a topic not yet reflected on Drive.
                        var placeholder = string.Equals(h.DriveFileName, DriveLayout.PlaceholderFileName, StringComparison.OrdinalIgnoreCase);
                        var job = organize ? await LoadOwnedJobOrNullAsync(h.JobId, ct) : null;
                        var effectiveTopicId = h.TopicId ?? job?.TopicId;
                        var needsTopicFiling = effectiveTopicId is not null && (h.TopicId != effectiveTopicId || h.Topic is null);
                        if (organize && (h.DriveSubfolders.Count == 0 || placeholder || needsTopicFiling) && job is not null)
                        {
                            var projectName = await ProjectNameAsync(job.ProjectId, ct);
                            ContentTopic? topic = null;
                            if (effectiveTopicId is not null)
                            {
                                var loadedTopic = await topics.GetAsync(effectiveTopicId, ct);
                                if (loadedTopic is not null && string.Equals(loadedTopic.UserId, userId, StringComparison.Ordinal))
                                    topic = loadedTopic;
                            }
                            var topicFolder = topic is null ? null : DriveCopies.TopicFolderName(topic);
                            var folders = topicFolder is not null
                                ? (h.Archived ? [DriveCopies.ArchiveFolder, topicFolder] : DriveCopies.TopicPath(topicFolder))
                                : DriveLayout.FoldersFor(projectName, job);
                            var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
                            if (placeholder) h.Title = DriveLayout.TitleFor(job, projectName);
                            var name = PhoneHandoffManager.FileNameFor(DriveLayout.FileTitleFor(h.Title, job));
                            await driveClient.MoveFileAsync(token, file!, folderId, name, ct);
                            if (topic is not null)
                            {
                                h.TopicId = topic.Id;
                                h.Topic = topicFolder;
                            }
                            h.DriveSubfolders = [.. folders];
                            h.DriveFileName = name;
                            moved++;
                            changed = true;
                        }
                    }

                    if (changed) await handoffs.UpsertAsync(h, ct);
                }
                catch (YouTubePublishException ex)
                {
                    failed++;
                    firstError ??= ex.Message;
                    logger.LogWarning("Checking Drive copy {HandoffId} failed: {Code}", h.Id, ex.Code);
                }
            }

            logger.LogInformation("User {UserId} checked {Count} Drive copies: {Missing} missing, {Removed} removed, {Moved} moved, {Failed} failed",
                userId, copies.Count, missing, removed, moved, failed);
            return Ok(ApiResponse<ShortsDriveCheckResponse>.Ok(new ShortsDriveCheckResponse(copies.Count, present, missing, moved, failed, firstError, removed)));
        }
        finally
        {
            DriveCheckSlots.Release();
        }
    }

    private readonly Dictionary<string, string?> _projectNames = new(StringComparer.Ordinal);

    /// <summary>The project's name for Drive folders; read once per request.</summary>
    private async Task<string?> ProjectNameAsync(string projectId, CancellationToken ct)
    {
        if (!_projectNames.TryGetValue(projectId, out var name))
        {
            var project = await projects.GetAsync(projectId, ct);
            // Only the caller's own project names a folder on the caller's Drive.
            name = project is not null && string.Equals(project.UserId, currentUser.UserId, StringComparison.Ordinal) ? project.Name : null;
            _projectNames[projectId] = name;
        }
        return name;
    }

    /// <summary>Puts failed or cancelled renders back in the queue.</summary>
    [HttpPost("retry")]
    public async Task<ActionResult<ApiResponse<ShortsBulkResponse>>> Retry([FromBody] ShortsJobIdsRequest request, CancellationToken ct)
    {
        if (!request.JobIds.All(ShortsIds.IsEntityId)) return BadJobIds();

        var results = new List<ShortsBulkResult>();
        foreach (var jobId in request.JobIds.Distinct(StringComparer.Ordinal))
        {
            var job = await LoadOwnedJobOrNullAsync(jobId, ct);
            if (job is null) { results.Add(ShortsBulkResult.Refuse(jobId, "not-found", "This render is no longer there.")); continue; }

            results.Add(await jobs.RequeueAsync(job.Id, ct)
                ? ShortsBulkResult.Start(jobId, "Back in the queue.")
                : ShortsBulkResult.Skip(jobId, "not-retryable", "Only a failed or cancelled render can be tried again."));
        }

        logger.LogInformation("User {UserId} requeued {Count} renders", currentUser.UserId, results.Count(r => r.Ok && !r.Skipped));
        return Ok(ApiResponse<ShortsBulkResponse>.Ok(ShortsBulkResponse.From(results)));
    }

    private BadRequestObjectResult BadJobIds() =>
        BadRequest(ApiResponse<ShortsBulkResponse>.Fail("Unknown render.", new ApiError("job-invalid", "Unknown render.", Field: "jobIds")));

    /// <summary>An auto short, or any render made upright for Shorts and Reels.</summary>
    private static bool IsShort(RenderJob job) =>
        job.Batch is not null || (job.Width is { } w && job.Height is { } h && w < h);

    private static ShortDriveResponse DriveState(PhoneHandoff h) => new(
        h.Id,
        h.DriveMissing ? "Missing" : h.State.ToString(),
        PhoneHandoffManager.DrivePath(h),
        h.DriveFileId is null ? null : $"https://drive.google.com/file/d/{Uri.EscapeDataString(h.DriveFileId)}/view",
        h.DriveMissing ? "Not on Google Drive any more (deleted or in the trash). Save it again." : h.State == PhoneHandoffState.Failed ? h.Error : null,
        h.Topic, h.UsedAt, h.Archived, h.TopicId);

    private static ShortYouTubeResponse? YouTubeState(
        string jobId,
        IReadOnlyDictionary<string, YouTubePublication> published,
        IReadOnlyDictionary<string, YouTubeUploadStatus> uploading,
        IReadOnlyDictionary<string, PhoneHandoff> copies)
    {
        if (published.TryGetValue(jobId, out var p))
            return new ShortYouTubeResponse("Published", p.VideoId, $"https://youtube.com/shorts/{p.VideoId}", p.ChannelTitle, p.Privacy, 100, null);

        // A phone upload the prepared details were applied to is on YouTube too.
        if (copies.TryGetValue(jobId, out var h) && h.State == PhoneHandoffState.Applied && h.VideoId is { } phoneVideo)
            return new ShortYouTubeResponse("Published", phoneVideo, $"https://youtube.com/shorts/{phoneVideo}", h.ChannelTitle, h.Privacy, 100, null);

        if (uploading.TryGetValue(jobId, out var u))
        {
            return u.State switch
            {
                YouTubeUploadState.Completed when u.VideoId is not null =>
                    new ShortYouTubeResponse("Published", u.VideoId, u.VideoUrl, u.ChannelTitle, u.Privacy, 100, null),
                YouTubeUploadState.Queued or YouTubeUploadState.Uploading =>
                    new ShortYouTubeResponse(u.State.ToString(), null, null, u.ChannelTitle, u.Privacy, u.Percent, null),
                YouTubeUploadState.Failed => new ShortYouTubeResponse("Failed", null, null, u.ChannelTitle, u.Privacy, 0, u.Error),
                _ => null,
            };
        }
        return null;
    }

    private async Task<RenderJob?> LoadOwnedJobOrNullAsync(string jobId, CancellationToken ct)
    {
        var job = await jobs.GetAsync(jobId, ct);
        // Someone else's render is reported exactly like a missing one.
        return job is not null && string.Equals(job.UserId, currentUser.UserId, StringComparison.Ordinal) ? job : null;
    }

    private async Task EnsureOwnedAsync(string projectId, CancellationToken ct)
    {
        var project = await projects.GetAsync(projectId, ct) ?? throw new KeyNotFoundException();
        if (!string.Equals(project.UserId, currentUser.UserId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
    }
}

internal static class ShortsIds
{
    public const string Pattern = "^[A-Za-z0-9_-]{1,64}$";

    public static bool IsEntityId(string? value) =>
        value is not null && System.Text.RegularExpressions.Regex.IsMatch(value, Pattern);
}

public sealed record ShortsJobIdsRequest
{
    [Required, MinLength(1), MaxLength(100)]
    public List<string> JobIds { get; init; } = [];
}

public sealed record ShortsDriveRequest
{
    [Required, MinLength(1), MaxLength(100)]
    public List<string> JobIds { get; init; } = [];

    /// <summary>Whose Drive: a channel's own (or its folder on the personal one). Null is the personal Drive.</summary>
    [RegularExpression("^UC[A-Za-z0-9_-]{22}$")] public string? ChannelId { get; init; }

    /// <summary>A folder for these copies; empty uses the channel's (or the Drive's) default.</summary>
    [StringLength(100)] public string? FolderName { get; init; }

    /// <summary>File the copies under this shared topic; empty uses each short's own topic, if it has one.</summary>
    [RegularExpression("^[A-Za-z0-9_-]{1,64}$")] public string? TopicId { get; init; }

    /// <summary>Copy even renders already on Drive.</summary>
    public bool Again { get; init; }
}

public sealed record ShortsDriveCheckRequest
{
    /// <summary>Also move copies made before project / day / batch folders into them.</summary>
    public bool Organize { get; init; }

    /// <summary>Take copies deleted or trashed on Drive out of the library, rather than only flagging them missing.</summary>
    public bool RemoveMissing { get; init; }
}

public sealed record ShortsDriveCheckResponse(int Checked, int Present, int Missing, int Moved, int Failed, string? Error, int Removed = 0);

public sealed record ShortDriveResponse(
    string HandoffId, string State, string FolderName, string? DriveUrl, string? Error,
    string? Topic = null, DateTime? UsedAt = null, bool Archived = false, string? TopicId = null);

/// <summary>State: Published, Queued, Uploading or Failed.</summary>
public sealed record ShortYouTubeResponse(
    string State, string? VideoId, string? VideoUrl, string? ChannelTitle, string? Privacy, int Percent, string? Error);

public sealed record ShortRowResponse(RenderJobResponse Job, string ProjectName, ShortDriveResponse? Drive, ShortYouTubeResponse? YouTube);

public sealed record ShortsCountsResponse(
    int Total, int Rendering, int Ready, int Failed,
    int OnYouTube, int NotOnYouTube, int OnDrive, int NotOnDrive,
    int MadeThisWeek, int WeeklyGoal);

public sealed record ShortsPoolResponse(
    string ProjectId, string ProjectName, int Videos, int Images, int UnusedVideos, int UnusedImages, int Batches, int Shorts);

public sealed record ShortsOverviewResponse(
    IReadOnlyList<ShortRowResponse> Shorts, ShortsCountsResponse Counts,
    IReadOnlyList<ShortsPoolResponse> Pools, IReadOnlyList<ShortsAlert> Alerts);

public sealed record ShortsAttentionResponse(int Count);

public sealed record ShortsActiveResponse(IReadOnlyList<RenderJobResponse> Jobs, IReadOnlyList<PhoneHandoffStatus> DriveCopies);

/// <summary>What happened to one render of a bulk action.</summary>
public sealed record ShortsBulkResult(string JobId, bool Ok, bool Skipped, string? Code, string Message)
{
    public static ShortsBulkResult Start(string jobId, string message) => new(jobId, true, false, null, message);
    public static ShortsBulkResult Skip(string jobId, string code, string message) => new(jobId, true, true, code, message);
    public static ShortsBulkResult Refuse(string jobId, string code, string message) => new(jobId, false, false, code, message);
}

public sealed record ShortsBulkResponse(int Started, int Skipped, int Failed, IReadOnlyList<ShortsBulkResult> Results)
{
    public static ShortsBulkResponse From(IReadOnlyList<ShortsBulkResult> results) => new(
        results.Count(r => r.Ok && !r.Skipped), results.Count(r => r.Skipped), results.Count(r => !r.Ok), results);
}
