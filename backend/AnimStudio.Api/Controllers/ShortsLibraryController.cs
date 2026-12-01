using System.ComponentModel.DataAnnotations;
using AnimStudio.Api.Common;
using AnimStudio.Api.Security;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Security;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Storage;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// The shorts already on the user's Drive as a library: searched, filtered and paged on the
/// server, filed under shared topics, downloaded to any device, marked used so one isn't posted
/// twice, and archived once used.
/// <para>
/// Topics are the content calendar's own topics (one list for the whole app). Filing a copy
/// under one moves it into <c>Topics/&lt;name&gt;</c> on Drive; Archive is <c>Archive/&lt;name&gt;</c>.
/// Every handoff id is checked against its owner; a foreign id is reported as not found.
/// </para>
/// </summary>
[ApiController]
[Route("api/shorts/library")]
public sealed class ShortsLibraryController(
    IPhoneHandoffRepository handoffs,
    IGoogleDriveConnectionRepository connections,
    IContentTopicRepository topics,
    IProjectRepository projects,
    IRenderJobRepository jobs,
    IObjectStore store,
    AppDataPaths dataPaths,
    PhoneHandoffManager handoffManager,
    ContentPlanningService planning,
    GoogleDriveConnectionStore drive,
    GoogleDriveClient driveClient,
    ICurrentUser currentUser,
    ILogger<ShortsLibraryController> logger) : ControllerBase
{
    private const int MaxRecords = 2000;
    private const int MaxPageSize = 100;
    private const int MaxBulk = 200;
    internal const string DeletedCode = "library-deleted";

    private static readonly PhoneHandoffState[] OnDriveStates =
        [PhoneHandoffState.Saved, PhoneHandoffState.WaitingForPhone, PhoneHandoffState.Applied, PhoneHandoffState.Expired];

    /// <summary>One page of the library for the filters given, with the counts the filter chips show.</summary>
    [HttpGet("items")]
    public async Task<ActionResult<ApiResponse<LibraryPageResponse>>> Items([FromQuery] LibraryQuery query, CancellationToken ct)
    {
        var (copies, topicMap, jobMap, names) = await LoadAsync(ct);

        var matching = Filter(copies, query, topicMap, jobMap, names).ToList();
        var sorted = (query.Sort switch
        {
            "oldest" => matching.OrderBy(h => h.CreatedAt),
            "name" => matching.OrderBy(h => h.Title, StringComparer.CurrentCultureIgnoreCase),
            "used" => matching.OrderByDescending(h => h.UsedAt ?? DateTime.MinValue),
            _ => matching.OrderByDescending(h => h.CreatedAt),
        }).ToList();

        var pageSize = Math.Clamp(query.PageSize, 1, MaxPageSize);
        var pages = Math.Max(1, (int)Math.Ceiling(sorted.Count / (double)pageSize));
        var page = Math.Clamp(query.Page, 1, pages);
        var items = sorted.Skip((page - 1) * pageSize).Take(pageSize).Select(h => ToItem(h, topicMap, names, jobMap)).ToList();

        var live = copies.Where(h => !h.Archived).ToList();
        var counts = new LibraryCounts(
            live.Count,
            live.Count(h => h.UsedAt is null),
            live.Count(h => h.UsedAt is not null),
            copies.Count(h => h.Archived),
            live.Count(h => TopicOf(h, topicMap) is null));
        var perTopic = topicMap.Values
            .Select(t => new LibraryTopicCount(t.Id, t.Name, t.Color,
                live.Count(h => h.TopicId == t.Id), live.Count(h => h.TopicId == t.Id && h.UsedAt is null)))
            .OrderBy(t => t.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();

        return Ok(ApiResponse<LibraryPageResponse>.Ok(new LibraryPageResponse(items, sorted.Count, page, pageSize, pages, counts, perTopic)));
    }

    /// <summary>Every id the filters match (not just one page), so "select all N" works across pages.</summary>
    [HttpGet("ids")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<string>>>> Ids([FromQuery] LibraryQuery query, CancellationToken ct)
    {
        var (copies, topicMap, jobMap, names) = await LoadAsync(ct);
        IReadOnlyList<string> ids = [.. Filter(copies, query, topicMap, jobMap, names).Select(h => h.Id)];
        return Ok(ApiResponse<IReadOnlyList<string>>.Ok(ids));
    }

    /// <summary>
    /// Builds the library straight from the connected Google Drives, with nothing needed in the
    /// database first: every video under <c>Topics/&lt;name&gt;</c> or <c>Archive[/&lt;name&gt;]</c>
    /// of each Drive's folder gets a library record (and a calendar topic by folder name), unless
    /// one already points at that Drive file.
    /// </summary>
    [HttpPost("import-drive")]
    public async Task<ActionResult<ApiResponse<LibraryImportResponse>>> ImportFromDrive(CancellationToken ct)
    {
        var userId = currentUser.UserId;
        var targets = new Dictionary<string, DriveTarget>(StringComparer.Ordinal);
        var skippedDrives = 0;
        var needsReconnect = false;
        string? firstError = null;
        foreach (var status in await drive.ListAsync(userId, ct))
        {
            if (!status.Connected) continue;
            if (status.NeedsReconnect)
            {
                skippedDrives++;
                needsReconnect = true;
                firstError ??= "Google Drive access has expired or was removed. Connect Drive again.";
                continue;
            }
            if (!GoogleDriveClient.IsValidFolderName(status.FolderName))
            {
                skippedDrives++;
                firstError ??= GoogleDriveClient.FolderNameRule;
                continue;
            }

            var t = new DriveTarget(userId, status.OwnDrive ? status.ChannelId : null, status.FolderName);
            targets.TryAdd($"{t.DriveChannelId}|{t.FolderName}", t);
        }

        if (targets.Count == 0)
        {
            return Ok(ApiResponse<LibraryImportResponse>.Ok(
                new LibraryImportResponse(0, 0, 0, 0, skippedDrives, needsReconnect, firstError)));
        }

        var allTask = handoffs.ListImportLookupAsync(userId, MaxRecords * 2, ct);
        var topicsTask = topics.ListByUserAsync(userId, ct);
        await Task.WhenAll(allTask, topicsTask);

        var all = await allTask;
        var known = all
            .Where(h => h.DriveFileId is not null)
            .GroupBy(h => h.DriveFileId!, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);

        // Copies whose Drive file id never reached this database (e.g. sent from another server,
        // or a send here that failed) are linked to the Drive file by name - only when exactly
        // one copy could be meant, so two shorts with the same title are never mixed up.
        var unlinked = all
            .Where(h => h.DriveFileId is null && h.State != PhoneHandoffState.Cancelled)
            .SelectMany(h => new[] { h.DriveFileName, PhoneHandoffManager.FileNameFor(h.Title) }
                .Where(n => !string.IsNullOrEmpty(n))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Select(n => (Name: n!, Handoff: h)))
            .GroupBy(x => x.Name, StringComparer.OrdinalIgnoreCase)
            .Where(g => g.Select(x => x.Handoff.Id).Distinct(StringComparer.Ordinal).Count() == 1)
            .ToDictionary(g => g.Key, g => g.First().Handoff, StringComparer.OrdinalIgnoreCase);

        var byName = new Dictionary<string, ContentTopic>(StringComparer.OrdinalIgnoreCase);
        foreach (var t in await topicsTask)
        {
            byName.TryAdd(DriveCopies.TopicFolderName(t), t);
            byName.TryAdd(t.Name, t);
        }

        // Cache OAuth access tokens by Drive connection (personal vs per-channel) so multiple folder
        // targets under one Google Drive share a single token lookup & refresh.
        var tokensByChannel = new Dictionary<string, string>(StringComparer.Ordinal);
        var errorsByChannel = new Dictionary<string, YouTubePublishException>(StringComparer.Ordinal);
        var rootIdsByTarget = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var target in targets.Values)
        {
            var channelKey = target.DriveChannelId ?? string.Empty;
            if (errorsByChannel.TryGetValue(channelKey, out var cachedError))
            {
                skippedDrives++;
                if (cachedError.Code is "drive-reconnect" or "youtube-reconnect") needsReconnect = true;
                firstError ??= cachedError.Message;
                continue;
            }

            try
            {
                if (!tokensByChannel.TryGetValue(channelKey, out var token))
                {
                    token = await drive.GetAccessTokenAsync(target, ct);
                    tokensByChannel[channelKey] = token;
                }
                // Resolve root folder ids sequentially per Drive connection so stored.Folders writes never race.
                rootIdsByTarget[$"{target.DriveChannelId}|{target.FolderName}"] = await drive.EnsureFolderAsync(target, token, ct);
            }
            catch (YouTubePublishException ex)
            {
                logger.LogWarning("Could not read a Google Drive for the library: {Code}", ex.Code);
                errorsByChannel[channelKey] = ex;
                skippedDrives++;
                if (ex.Code is "drive-reconnect" or "youtube-reconnect") needsReconnect = true;
                firstError ??= ex.Message;
            }
        }

        // Scan each active Drive target concurrently with a shared HTTP concurrency limit.
        using var gate = new SemaphoreSlim(4, 4);
        var scanTasks = targets.Values
            .Where(t => rootIdsByTarget.ContainsKey($"{t.DriveChannelId}|{t.FolderName}"))
            .Select(async target =>
            {
                var token = tokensByChannel[target.DriveChannelId ?? string.Empty];
                var rootId = rootIdsByTarget[$"{target.DriveChannelId}|{target.FolderName}"];
                try
                {
                    async Task<IReadOnlyList<GoogleDriveChild>> ListBoundedAsync(string folderId)
                    {
                        await gate.WaitAsync(ct);
                        try
                        {
                            return await driveClient.ListChildrenAsync(token, folderId, ct);
                        }
                        finally
                        {
                            gate.Release();
                        }
                    }

                    var root = await ListBoundedAsync(rootId);
                    var sources = new List<(string Id, string? Topic, bool Archived)>();
                    var areaReads = new List<(bool Archived, Task<IReadOnlyList<GoogleDriveChild>> ChildrenTask)>();
                    foreach (var area in root.Where(c => c.IsFolder))
                    {
                        var archived = string.Equals(area.Name, DriveCopies.ArchiveFolder, StringComparison.OrdinalIgnoreCase);
                        if (!archived && !string.Equals(area.Name, DriveCopies.TopicsFolder, StringComparison.OrdinalIgnoreCase)) continue;
                        if (archived) sources.Add((area.Id, null, true));
                        areaReads.Add((archived, ListBoundedAsync(area.Id)));
                    }
                    if (areaReads.Count > 0)
                    {
                        await Task.WhenAll(areaReads.Select(r => r.ChildrenTask));
                        foreach (var (archived, childrenTask) in areaReads)
                        {
                            foreach (var topicFolder in await childrenTask)
                            {
                                if (topicFolder.IsFolder) sources.Add((topicFolder.Id, topicFolder.Name, archived));
                            }
                        }
                    }

                    var folderListings = await Task.WhenAll(sources.Select(async entry =>
                        (entry.Topic, entry.Archived, Children: await ListBoundedAsync(entry.Id))));
                    return (Target: target, Listings: folderListings, Error: (YouTubePublishException?)null);
                }
                catch (YouTubePublishException ex)
                {
                    return (Target: target, Listings: Array.Empty<(string? Topic, bool Archived, IReadOnlyList<GoogleDriveChild> Children)>(), Error: ex);
                }
            })
            .ToList();

        var scanned = await Task.WhenAll(scanTasks);

        int added = 0, topicsAdded = 0, revived = 0;
        var activeDrives = 0;
        var createdOrUpdated = new List<PhoneHandoff>();

        foreach (var entry in scanned)
        {
            if (entry.Error is { } ex)
            {
                logger.LogWarning("Could not read a Google Drive for the library: {Code}", ex.Code);
                skippedDrives++;
                if (ex.Code is "drive-reconnect" or "youtube-reconnect") needsReconnect = true;
                firstError ??= ex.Message;
                continue;
            }

            activeDrives++;
            var target = entry.Target;
            foreach (var (topicName, archived, children) in entry.Listings)
            {
                ContentTopic? topic = null;
                if (topicName is not null && !byName.TryGetValue(topicName, out topic))
                {
                    topic = await planning.CreateTopicAsync(userId,
                        new ContentTopicCommand(topicName, null, null, null, null, null, null, null, 3, 21, true, true, null, null, false), ct);
                    byName[topicName] = topic;
                    topicsAdded++;
                }

                foreach (var file in children)
                {
                    if (file.IsFolder || !file.MimeType.StartsWith("video/", StringComparison.OrdinalIgnoreCase)) continue;
                    if (known.TryGetValue(file.Id, out var existing))
                    {
                        if (existing.DriveMissing)
                        {
                            var full = await handoffs.GetAsync(existing.Id, ct);
                            if (full is not null)
                            {
                                full.DriveMissing = false;
                                createdOrUpdated.Add(full);
                                known[file.Id] = full;
                                revived++;
                            }
                        }
                        continue;
                    }

                    var folderName = topic is null ? null : DriveCopies.TopicFolderName(topic);
                    if (unlinked.Remove(file.Name, out var matchSummary) && matchSummary.DriveFileId is null)
                    {
                        var match = await handoffs.GetAsync(matchSummary.Id, ct);
                        if (match is not null && match.DriveFileId is null)
                        {
                            match.DriveChannelId = target.DriveChannelId;
                            match.DriveFolderName = target.FolderName;
                            match.DriveFileId = file.Id;
                            match.DriveFileName = file.Name;
                            match.DriveMissing = false;
                            match.TopicId ??= topic?.Id;
                            match.Topic ??= folderName;
                            match.Archived = archived;
                            match.DriveSubfolders = [.. archived ? ArchivePath(match.Topic) : match.Topic is null ? [] : DriveCopies.TopicPath(match.Topic)];
                            if (match.TotalBytes <= 0) match.TotalBytes = file.Size;
                            match.BytesSent = match.TotalBytes;
                            // A phone handoff found this late isn't watched for its upload again; its details can still be applied by hand.
                            match.State = match.SaveOnly ? PhoneHandoffState.Saved : PhoneHandoffState.Expired;
                            match.ErrorCode = null;
                            match.Error = null;
                            match.SentAt ??= file.CreatedAt ?? DateTime.UtcNow;
                            createdOrUpdated.Add(match);
                            known[file.Id] = match;
                            revived++;
                            continue;
                        }
                    }

                    var title = Path.GetFileNameWithoutExtension(file.Name);
                    var created = new PhoneHandoff
                    {
                        Id = Guid.NewGuid().ToString("N"),
                        UserId = userId,
                        JobId = "drive-" + file.Id,
                        Title = string.IsNullOrWhiteSpace(title) ? file.Name : title,
                        SaveOnly = true,
                        DriveChannelId = target.DriveChannelId,
                        DriveFolderName = target.FolderName,
                        DriveFileId = file.Id,
                        DriveFileName = file.Name,
                        TopicId = topic?.Id,
                        Topic = folderName,
                        Archived = archived,
                        UsedAt = archived ? file.CreatedAt ?? DateTime.UtcNow : null,
                        DriveSubfolders = [.. archived ? ArchivePath(folderName) : folderName is null ? [] : DriveCopies.TopicPath(folderName)],
                        TotalBytes = file.Size,
                        BytesSent = file.Size,
                        State = PhoneHandoffState.Saved,
                        CreatedAt = file.CreatedAt ?? DateTime.UtcNow,
                        SentAt = file.CreatedAt,
                    };
                    createdOrUpdated.Add(created);
                    known[file.Id] = created;
                    added++;
                }
            }
        }

        if (createdOrUpdated.Count > 0)
        {
            await Task.WhenAll(createdOrUpdated.Select(h => handoffs.UpsertAsync(h, ct)));
        }

        return Ok(ApiResponse<LibraryImportResponse>.Ok(new LibraryImportResponse(
            activeDrives, added, topicsAdded, revived, skippedDrives, needsReconnect, firstError)));
    }

    /// <summary>Files the copies under a topic (moving them on Drive), or out of any topic when none is named.</summary>
    [HttpPost("move")]
    public async Task<ActionResult<ApiResponse<LibraryBulkResponse>>> Move([FromBody] LibraryMoveRequest request, CancellationToken ct)
    {
        ContentTopic? topic;
        try
        {
            topic = await DriveCopies.ResolveTopicAsync(topics, currentUser.UserId, request.TopicId, ct);
        }
        catch (YouTubePublishException ex)
        {
            return BadRequest(ApiResponse<LibraryBulkResponse>.Fail(ex.Message, new ApiError(ex.Code, ex.Message, Field: "topicId")));
        }

        var folder = topic is null ? null : DriveCopies.TopicFolderName(topic);
        var result = await ForEachCopyAsync(request.HandoffIds, async (h, token, file, target) =>
        {
            string[] folders = h.Archived ? ArchivePath(folder) : folder is null ? [] : DriveCopies.TopicPath(folder);
            if (token is not null && file is not null)
            {
                var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
                await driveClient.MoveFileAsync(token, file, folderId, file.Name, ct);
            }
            h.TopicId = topic?.Id;
            h.Topic = folder;
            h.DriveSubfolders = [.. folders];
        }, ct);
        return Ok(ApiResponse<LibraryBulkResponse>.Ok(result));
    }

    /// <summary>Marks copies used (or unused again), so they stay out of the next round of posting.</summary>
    [HttpPost("used")]
    public async Task<ActionResult<ApiResponse<LibraryBulkResponse>>> MarkUsed([FromBody] LibraryUsedRequest request, CancellationToken ct)
    {
        // Used shorts go to Archive/<their topic>; marking one unused brings it back to its topic folder.
        var result = await ForEachCopyAsync(request.HandoffIds, async (h, token, file, target) =>
        {
            if (request.Used)
            {
                h.UsedAt ??= DateTime.UtcNow;
                if (request.Archive)
                {
                    await DeleteCopyAsync(h, token, file, ct);
                }
            }
            else
            {
                h.UsedAt = null;
                if (h.Archived)
                {
                    if (token is not null && file is not null)
                        await UnarchiveOnDriveAsync(h, token, file, target, ct);
                    else
                    {
                        h.Archived = false;
                        h.DriveSubfolders = h.Topic is null ? [] : [.. DriveCopies.TopicPath(h.Topic)];
                    }
                }
            }
        }, ct);
        return Ok(ApiResponse<LibraryBulkResponse>.Ok(result));
    }

    private async Task ArchiveOnDriveAsync(PhoneHandoff h, string token, GoogleDriveFileInfo file, DriveTarget target, CancellationToken ct)
    {
        var folders = ArchivePath(h.Topic);
        var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
        await driveClient.MoveFileAsync(token, file, folderId, file.Name, ct);
        h.Archived = true;
        h.DriveSubfolders = [.. folders];
    }

    private async Task UnarchiveOnDriveAsync(PhoneHandoff h, string token, GoogleDriveFileInfo file, DriveTarget target, CancellationToken ct)
    {
        string[] folders = h.Topic is null ? [] : DriveCopies.TopicPath(h.Topic);
        var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
        await driveClient.MoveFileAsync(token, file, folderId, file.Name, ct);
        h.Archived = false;
        h.DriveSubfolders = [.. folders];
    }

    /// <summary>
    /// Moves used copies to the Archive folder on Drive (keeping their topic). With no ids,
    /// every used copy that isn't archived yet.
    /// </summary>
    [HttpPost("archive")]
    public async Task<ActionResult<ApiResponse<LibraryBulkResponse>>> Archive([FromBody] LibraryArchiveRequest? request, CancellationToken ct)
    {
        IReadOnlyList<string> ids = request?.HandoffIds is { Count: > 0 } given
            ? given
            : [.. (await LoadAsync(ct)).Copies.Where(h => h.UsedAt is not null && !h.Archived).Select(h => h.Id).Take(MaxBulk)];

        var result = await ForEachCopyAsync(ids, async (h, token, file, target) =>
        {
            var folders = ArchivePath(h.Topic);
            if (token is not null && file is not null)
            {
                var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
                await driveClient.MoveFileAsync(token, file, folderId, file.Name, ct);
            }
            h.UsedAt ??= DateTime.UtcNow;
            h.Archived = true;
            h.DriveSubfolders = [.. folders];
        }, ct);
        return Ok(ApiResponse<LibraryBulkResponse>.Ok(result));
    }

    /// <summary>Takes archived copies back out of Archive (they stay marked used).</summary>
    [HttpPost("restore")]
    public async Task<ActionResult<ApiResponse<LibraryBulkResponse>>> Restore([FromBody] LibraryRestoreRequest request, CancellationToken ct)
    {
        var result = await ForEachCopyAsync(request.HandoffIds, async (h, token, file, target) =>
        {
            string[] folders = h.Topic is null ? [] : DriveCopies.TopicPath(h.Topic);
            if (token is not null && file is not null)
            {
                var folderId = await drive.EnsureFolderPathAsync(target, folders, token, ct);
                await driveClient.MoveFileAsync(token, file, folderId, file.Name, ct);
            }
            h.Archived = false;
            h.DriveSubfolders = [.. folders];
        }, ct);
        return Ok(ApiResponse<LibraryBulkResponse>.Ok(result));
    }

    /// <summary>Deletes archived or used copies: the Drive file goes to the Drive trash and the copy leaves the library for good. With no ids, every used copy.</summary>
    [HttpPost("delete")]
    public async Task<ActionResult<ApiResponse<LibraryBulkResponse>>> Delete([FromBody] LibraryArchiveRequest? request, CancellationToken ct)
    {
        IReadOnlyList<string> ids = request?.HandoffIds is { Count: > 0 } given
            ? given
            : [.. (await LoadAsync(ct)).Copies.Where(h => h.UsedAt is not null).Select(h => h.Id).Take(MaxBulk)];

        var result = await ForEachCopyAsync(ids, async (h, token, file, target) =>
        {
            if (!h.Archived && h.UsedAt is null) throw new YouTubePublishException("not-used", "Only used or archived items can be deleted.");
            await DeleteCopyAsync(h, token, file, ct);
        }, ct);
        return Ok(ApiResponse<LibraryBulkResponse>.Ok(result));
    }

    private async Task DeleteCopyAsync(PhoneHandoff h, string? token, GoogleDriveFileInfo? file, CancellationToken ct)
    {
        if (token is not null && file is not null) await driveClient.TrashFileAsync(token, file.Id, ct);
        h.UsedAt ??= DateTime.UtcNow;
        h.State = PhoneHandoffState.Cancelled;
        h.ErrorCode = DeletedCode;
        h.Error = "Deleted from the library.";
    }

    /// <summary>
    /// Streams the copy from Drive (or local render storage) to whatever device is asking (browser or phone app).
    /// With <paramref name="inline"/> it streams inline for video preview/sampling; with <paramref name="markUsed"/>
    /// it is marked used once downloaded.
    /// </summary>
    [AllowMediaTicket]
    [HttpGet("download/{handoffId}")]
    public async Task<IActionResult> Download(
        string handoffId,
        [FromQuery] bool markUsed,
        [FromQuery] bool autoArchive = true,
        [FromQuery] bool inline = false,
        CancellationToken ct = default)
    {
        var h = await OwnedAsync(handoffId, ct);
        if (h is null || h.State == PhoneHandoffState.Cancelled) return NotFound();

        var fileName = h.DriveFileName ?? PhoneHandoffManager.FileNameFor(h.Title);
        var servedLocally = false;

        // When previewing inline or when the copy is not on Drive yet, prefer the local render output if present (supports byte-range seeking).
        if (inline || h.DriveFileId is null || h.DriveMissing || !OnDriveStates.Contains(h.State))
        {
            var job = await jobs.GetAsync(h.JobId, ct);
            if (job is not null && string.Equals(job.UserId, currentUser.UserId, StringComparison.Ordinal) && job.OutputStorageKey is not null)
            {
                try
                {
                    if (inline)
                    {
                        var previewPath = await RenderPreviewFile.EnsureAsync(store, dataPaths, job, ct);
                        return PhysicalFile(previewPath, "video/mp4", enableRangeProcessing: true);
                    }
                    var stream = await store.OpenAsync(job.OutputStorageKey, ct);
                    if (stream is not null)
                    {
                        Response.ContentType = "video/mp4";
                        if (job.OutputSizeBytes is { } size) Response.ContentLength = size;
                        Response.Headers.ContentDisposition = new System.Net.Mime.ContentDisposition
                        {
                            FileName = fileName,
                            DispositionType = "attachment"
                        }.ToString();
                        await using (stream)
                        {
                            await stream.CopyToAsync(Response.Body, ct);
                        }
                        servedLocally = true;
                    }
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogWarning("Serving local render for handoff {HandoffId} failed ({Type}); falling back to Drive.", h.Id, ex.GetType().Name);
                }
            }
        }

        if (!servedLocally)
        {
            if (h.DriveFileId is null || h.DriveMissing || !OnDriveStates.Contains(h.State))
                return NotFound(ApiResponse<bool>.Fail(NotOnDriveMessage, new ApiError("not-on-drive", NotOnDriveMessage)));

            try
            {
                var target = new DriveTarget(currentUser.UserId, h.DriveChannelId, h.DriveFolderName);
                var token = await drive.GetAccessTokenAsync(target, ct);
                await driveClient.DownloadAsync(token, h.DriveFileId, length =>
                {
                    Response.ContentType = "video/mp4";
                    if (length is { } size) Response.ContentLength = size;
                    Response.Headers.ContentDisposition = new System.Net.Mime.ContentDisposition
                    {
                        FileName = fileName,
                        DispositionType = inline ? "inline" : "attachment"
                    }.ToString();
                    return Task.FromResult(Response.Body);
                }, ct);
            }
            catch (YouTubePublishException ex) when (!Response.HasStarted)
            {
                logger.LogWarning("Downloading Drive copy {HandoffId} failed: {Code}", h.Id, ex.Code);
                return ex.Code == "drive-not-found"
                    ? NotFound(ApiResponse<bool>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)))
                    : BadRequest(ApiResponse<bool>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)));
            }
        }

        if (!inline && markUsed && h.UsedAt is null)
        {
            h.UsedAt = DateTime.UtcNow;
            if (autoArchive)
            {
                if (h.DriveFileId is not null && !h.DriveMissing)
                {
                    try
                    {
                        var target = new DriveTarget(currentUser.UserId, h.DriveChannelId, h.DriveFolderName);
                        var token = await drive.GetAccessTokenAsync(target, CancellationToken.None);
                        var file = await driveClient.GetFileAsync(token, h.DriveFileId, CancellationToken.None);
                        await DeleteCopyAsync(h, token, file, CancellationToken.None);
                    }
                    catch (YouTubePublishException ex)
                    {
                        logger.LogWarning("Deleting downloaded copy {HandoffId} failed: {Code}", h.Id, ex.Code);
                    }
                }
                else
                {
                    await DeleteCopyAsync(h, null, null, CancellationToken.None);
                }
            }
            await handoffs.UpsertAsync(h, CancellationToken.None);
        }
        return new EmptyResult();
    }

    private const string NotOnDriveMessage = "This short's video isn't on this server or linked to a Google Drive file. Run Sync Drive, then try again.";

    /// <summary>
    /// A small picture of the copy for the library cards: a frame of the local render when this
    /// server has it, otherwise Drive's own thumbnail of the file (so shorts rendered on another
    /// machine, or imported from Drive, still show one).
    /// </summary>
    [AllowMediaTicket]
    [HttpGet("thumbnail/{handoffId}")]
    public async Task<IActionResult> Thumbnail(
        string handoffId,
        [FromServices] YouTubeThumbnailService thumbnails,
        [FromQuery] int width = 360,
        CancellationToken ct = default)
    {
        var h = await OwnedAsync(handoffId, ct);
        if (h is null || h.State == PhoneHandoffState.Cancelled) return NotFound();
        width = Math.Clamp(width, 120, 720);

        var cachePath = LibraryThumbCachePath(h, width);
        if (System.IO.File.Exists(cachePath))
        {
            Response.Headers.CacheControl = "private, max-age=600";
            return PhysicalFile(cachePath, "image/jpeg");
        }

        var job = await jobs.GetAsync(h.JobId, ct);
        if (job is not null && string.Equals(job.UserId, currentUser.UserId, StringComparison.Ordinal) && job.OutputStorageKey is not null)
        {
            try
            {
                var path = await RenderPreviewFile.EnsureAsync(store, dataPaths, job, ct);
                var jpeg = await thumbnails.FrameAsync(path, 1.2, width, ct);
                await TryWriteThumbCacheAsync(cachePath, jpeg, ct);
                Response.Headers.CacheControl = "private, max-age=600";
                return File(jpeg, "image/jpeg");
            }
            catch (Exception ex) when (ex is KeyNotFoundException or IOException or YouTubePublishException)
            {
                logger.LogInformation("No local frame for handoff {HandoffId} ({Type}); trying Drive.", h.Id, ex.GetType().Name);
            }
        }

        if (h.DriveFileId is null || h.DriveMissing || !OnDriveStates.Contains(h.State)) return NotFound();
        try
        {
            var target = new DriveTarget(currentUser.UserId, h.DriveChannelId, h.DriveFolderName);
            var token = await drive.GetAccessTokenAsync(target, ct);
            if (await driveClient.GetThumbnailAsync(token, h.DriveFileId, width, ct) is not { } image) return NotFound();
            if (string.Equals(image.ContentType, "image/jpeg", StringComparison.OrdinalIgnoreCase))
            {
                await TryWriteThumbCacheAsync(cachePath, image.Bytes, ct);
            }
            Response.Headers.CacheControl = "private, max-age=600";
            return File(image.Bytes, image.ContentType);
        }
        catch (YouTubePublishException ex)
        {
            logger.LogWarning("Drive thumbnail for {HandoffId} failed: {Code}", h.Id, ex.Code);
            return NotFound();
        }
    }

    private string LibraryThumbCachePath(PhoneHandoff h, int width)
    {
        var key = new string((h.DriveFileId ?? h.JobId).Select(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' ? c : '_').ToArray());
        var id = new string(h.Id.Select(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' ? c : '_').ToArray());
        if (key.Length > 48) key = key[..48];
        if (id.Length > 48) id = id[..48];
        return Path.Combine(dataPaths.Thumbnails, $"lib_{id}_{key}_{width}.jpg");
    }

    private static async Task TryWriteThumbCacheAsync(string path, byte[] bytes, CancellationToken ct)
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            var tmp = $"{path}.{Guid.NewGuid():N}.tmp";
            await System.IO.File.WriteAllBytesAsync(tmp, bytes, ct);
            System.IO.File.Move(tmp, path, overwrite: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            // Caching is best-effort; never fail a thumbnail response on disk lock/permission.
        }
    }

    internal static IEnumerable<PhoneHandoff> Filter(
        IEnumerable<PhoneHandoff> copies, LibraryQuery q, IReadOnlyDictionary<string, ContentTopic> topicMap,
        IReadOnlyDictionary<string, RenderJob> jobMap, IReadOnlyDictionary<string, string> names)
    {
        var view = q.View ?? "active";
        var search = q.Search?.Trim();
        return copies.Where(h =>
        {
            if (view == "archived" ? !h.Archived : view != "all" && h.Archived) return false;
            if (view == "unused" && h.UsedAt is not null) return false;
            if (view == "used" && h.UsedAt is null) return false;
            if (q.Format is { } format && FormatOf(jobMap.GetValueOrDefault(h.JobId)) != format) return false;

            if (!string.IsNullOrEmpty(q.TopicId))
            {
                var topic = TopicOf(h, topicMap);
                if (q.TopicId == "none" ? topic is not null : topic?.Id != q.TopicId) return false;
            }

            if (!string.IsNullOrEmpty(search))
            {
                var topicName = TopicOf(h, topicMap)?.Name;
                var hit = h.Title.Contains(search, StringComparison.CurrentCultureIgnoreCase)
                          || (h.DriveFileName?.Contains(search, StringComparison.CurrentCultureIgnoreCase) ?? false)
                          || (names.GetValueOrDefault(h.ProjectId)?.Contains(search, StringComparison.CurrentCultureIgnoreCase) ?? false)
                          || (topicName?.Contains(search, StringComparison.CurrentCultureIgnoreCase) ?? false);
                if (!hit) return false;
            }
            return true;
        });
    }

    /// <summary>The copy's topic as it exists now; a topic deleted from the calendar counts as none.</summary>
    private static ContentTopic? TopicOf(PhoneHandoff h, IReadOnlyDictionary<string, ContentTopic> topicMap) =>
        h.TopicId is { } id && topicMap.TryGetValue(id, out var t) ? t : null;

    private static string FormatOf(RenderJob? job) =>
        job is { Width: > 0, Height: > 0 }
            ? job.Height > job.Width ? "short" : job.Height == job.Width ? "square" : "video"
            : "unknown";

    private static LibraryItemResponse ToItem(
        PhoneHandoff h,
        IReadOnlyDictionary<string, ContentTopic> topicMap,
        IReadOnlyDictionary<string, string> names,
        IReadOnlyDictionary<string, RenderJob> jobMap)
    {
        var topic = TopicOf(h, topicMap);
        var job = jobMap.GetValueOrDefault(h.JobId);
        var width = job?.Width;
        var height = job?.Height;
        var hasLocalPreview = job is { OutputStorageKey: not null, Status: RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings };
        var format = FormatOf(job);
        var duration = h.DurationSeconds ?? job?.Diagnostics?.OutputDurationSeconds;
        var sizeBytes = h.TotalBytes > 0 ? h.TotalBytes : job?.OutputSizeBytes;
        return new LibraryItemResponse(
            h.Id, h.JobId, h.ProjectId, names.GetValueOrDefault(h.ProjectId, string.Empty), h.Title,
            duration, sizeBytes, h.CreatedAt,
            topic?.Id, topic?.Name, topic?.Color, h.UsedAt, h.Archived,
            PhoneHandoffManager.DrivePath(h),
            h.DriveFileId is null ? null : $"https://drive.google.com/file/d/{Uri.EscapeDataString(h.DriveFileId)}/view",
            width, height, hasLocalPreview, format);
    }

    private static string[] ArchivePath(string? topicFolder) =>
        topicFolder is null ? [DriveCopies.ArchiveFolder] : [DriveCopies.ArchiveFolder, topicFolder];

    private async Task<(
        IReadOnlyList<PhoneHandoff> Copies,
        IReadOnlyDictionary<string, ContentTopic> Topics,
        IReadOnlyDictionary<string, RenderJob> Jobs,
        IReadOnlyDictionary<string, string> ProjectNames)> LoadAsync(CancellationToken ct)
    {
        var ownedTask = projects.ListSummariesByUserAsync(currentUser.UserId, ct);
        var handoffsTask = handoffs.ListLibrarySummariesAsync(currentUser.UserId, MaxRecords, ct);
        var topicsTask = topics.ListByUserAsync(currentUser.UserId, ct);
        var drivesTask = connections.ListByUserAsync(currentUser.UserId, ct);

        var ownedProjects = await ownedTask;
        var projectNames = ownedProjects.ToDictionary(p => p.Id, p => p.Name, StringComparer.Ordinal);
        var projectIds = ownedProjects.Select(p => p.Id).ToList();
        var jobLimit = Math.Clamp(ownedProjects.Count * 200, 500, 4000);

        // Start topic-tagged jobs immediately in parallel with handoffs, topics, and drives.
        var topicJobsTask = projectIds.Count == 0
            ? Task.FromResult<IReadOnlyList<RenderJob>>([])
            : jobs.ListTopicJobsForLibraryAsync(currentUser.UserId, projectIds, jobLimit, ct);

        await Task.WhenAll(handoffsTask, topicsTask, drivesTask, topicJobsTask);

        var topicJobs = await topicJobsTask;
        var jobMap = new Dictionary<string, RenderJob>(topicJobs.Count, StringComparer.Ordinal);
        foreach (var j in topicJobs)
        {
            jobMap[j.Id] = j;
        }

        var allHandoffs = (await handoffsTask).ToList();
        var missingJobIds = allHandoffs
            .Where(h => h.State != PhoneHandoffState.Cancelled
                        && !h.JobId.StartsWith("drive-", StringComparison.Ordinal)
                        && !jobMap.ContainsKey(h.JobId))
            .Select(h => h.JobId)
            .Distinct(StringComparer.Ordinal)
            .ToList();

        if (projectIds.Count > 0 && missingJobIds.Count > 0)
        {
            foreach (var j in await jobs.ListByIdsForLibraryAsync(currentUser.UserId, projectIds, missingJobIds, ct))
            {
                jobMap[j.Id] = j;
            }
        }

        var allTopics = await topicsTask;
        var drives = await drivesTask;
        var migrated = await MigrateLegacyTopicsAsync(allHandoffs, allTopics, drives, ct);
        if (migrated)
            allTopics = await topics.ListByUserAsync(currentUser.UserId, ct);
        var topicMap = allTopics.ToDictionary(t => t.Id, StringComparer.Ordinal);

        // Ensure any completed render job that has a TopicId (from Auto Shorts or Video Export)
        // is linked to its topic in the library and queued to Drive if Drive is connected.
        var handoffsByJobId = allHandoffs
            .Where(h => h.State != PhoneHandoffState.Cancelled)
            .GroupBy(h => h.JobId, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(h => h.CreatedAt).First(), StringComparer.Ordinal);

        DriveTarget? defaultDriveTarget = null;
        var resolvedDefaultDrive = false;

        // A copy deleted from the library must not be recreated from its topic-tagged render.
        var deletedJobIds = allHandoffs.Where(h => h.ErrorCode == DeletedCode).Select(h => h.JobId).ToHashSet(StringComparer.Ordinal);
        var pendingLinkUpdates = new List<(string HandoffId, ContentTopic Topic)>();
        var pendingCreates = new List<(PhoneHandoff Handoff, string OutputStorageKey, long OutputSizeBytes)>();

        foreach (var job in jobMap.Values)
        {
            if (job.TopicId is null || !topicMap.TryGetValue(job.TopicId, out var jobTopic)) continue;
            if (deletedJobIds.Contains(job.Id)) continue;
            var ready = job.Status is RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings && job.OutputStorageKey is not null;

            if (handoffsByJobId.TryGetValue(job.Id, out var existingHandoff))
            {
                if (existingHandoff.TopicId is null)
                {
                    existingHandoff.TopicId = jobTopic.Id;
                    existingHandoff.Topic ??= DriveCopies.TopicFolderName(jobTopic);
                    if (existingHandoff.DriveSubfolders.Count == 0 && existingHandoff.Topic is not null)
                    {
                        existingHandoff.DriveSubfolders = [.. DriveCopies.TopicPath(existingHandoff.Topic)];
                    }
                    pendingLinkUpdates.Add((existingHandoff.Id, jobTopic));
                }
                continue;
            }

            if (!ready) continue;

            if (!resolvedDefaultDrive)
            {
                resolvedDefaultDrive = true;
                try
                {
                    defaultDriveTarget = await drive.ResolveAsync(currentUser.UserId, null, null, ct);
                }
                catch (YouTubePublishException)
                {
                    defaultDriveTarget = null;
                }
            }

            var projectName = projectNames.GetValueOrDefault(job.ProjectId);
            var title = DriveLayout.TitleFor(job, projectName);
            var target = defaultDriveTarget ?? new DriveTarget(currentUser.UserId, null, "AnimStudio Shorts");
            var state = defaultDriveTarget is not null ? PhoneHandoffState.Sending : PhoneHandoffState.Saved;
            var created = DriveCopies.SaveOnly(currentUser.UserId, job, projectName, null, title, target, state, jobTopic);
            created.TotalBytes = job.OutputSizeBytes ?? 0;
            pendingCreates.Add((created, job.OutputStorageKey!, job.OutputSizeBytes ?? 0));
            allHandoffs.Add(created);
            handoffsByJobId[job.Id] = created;
        }

        if (pendingCreates.Count > 0)
        {
            await Task.WhenAll(pendingCreates.Select(c => handoffs.UpsertAsync(c.Handoff, ct)));
            if (defaultDriveTarget is not null)
            {
                foreach (var c in pendingCreates)
                {
                    handoffManager.StartSending(c.Handoff, c.OutputStorageKey, c.OutputSizeBytes);
                }
            }
        }

        if (pendingLinkUpdates.Count > 0)
        {
            // Reload full handoff documents before persisting so summary-omitted metadata (Description, Tags, etc.) is preserved.
            var fullDocs = await Task.WhenAll(pendingLinkUpdates.Select(u => handoffs.GetAsync(u.HandoffId, ct)));
            var fullUpdates = new List<Task>(pendingLinkUpdates.Count);
            for (var i = 0; i < pendingLinkUpdates.Count; i++)
            {
                var full = fullDocs[i];
                if (full is null) continue;
                var jobTopic = pendingLinkUpdates[i].Topic;
                full.TopicId = jobTopic.Id;
                full.Topic ??= DriveCopies.TopicFolderName(jobTopic);
                if (full.DriveSubfolders.Count == 0 && full.Topic is not null)
                {
                    full.DriveSubfolders = [.. DriveCopies.TopicPath(full.Topic)];
                }
                fullUpdates.Add(handoffs.UpsertAsync(full, ct));
            }
            if (fullUpdates.Count > 0) await Task.WhenAll(fullUpdates);
        }

        var copies = allHandoffs
            .Where(h =>
                (h.DriveFileId is not null && !h.DriveMissing && OnDriveStates.Contains(h.State))
                || (h.State != PhoneHandoffState.Cancelled
                    && h.TopicId is not null
                    && jobMap.TryGetValue(h.JobId, out var rj)
                    && rj.OutputStorageKey is not null
                    && rj.Status is RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings))
            .ToList();

        return (copies, topicMap, jobMap, projectNames);
    }

    /// <summary>
    /// Topics made on the library before topics were shared with the calendar were plain names.
    /// Each becomes (or is matched to) a calendar topic, once, and its copies are linked to it.
    /// </summary>
    private async Task<bool> MigrateLegacyTopicsAsync(
        IReadOnlyList<PhoneHandoff> copies,
        IReadOnlyList<ContentTopic> existing,
        IReadOnlyList<GoogleDriveConnection> drives,
        CancellationToken ct)
    {
        var hasLegacy = drives.Any(d => d.Topics.Count > 0)
            || copies.Any(h => h.TopicId is null && h.Topic is not null);
        if (!hasLegacy) return false;

        var legacy = drives.SelectMany(d => d.Topics)
            .Concat(copies.Where(h => h.TopicId is null && h.Topic is not null).Select(h => h.Topic!))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
        if (legacy.Count == 0) return false;

        var byName = new Dictionary<string, ContentTopic>(StringComparer.OrdinalIgnoreCase);
        foreach (var t in existing) byName.TryAdd(t.Name, t);
        var created = false;
        foreach (var name in legacy)
        {
            if (byName.ContainsKey(name)) continue;
            try
            {
                byName[name] = await planning.CreateTopicAsync(currentUser.UserId,
                    new ContentTopicCommand(name, null, null, null, null, null, null, null, 3, 21, true, true, null, null, false), ct);
                created = true;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning("Could not turn the library topic into a calendar topic: {Type}", ex.GetType().Name);
            }
        }

        var legacyHandoffs = copies.Where(h => h.TopicId is null && h.Topic is not null).ToList();
        if (legacyHandoffs.Count > 0)
        {
            var fullDocs = await Task.WhenAll(legacyHandoffs.Select(h => handoffs.GetAsync(h.Id, ct)));
            var migrateTasks = new List<Task>(legacyHandoffs.Count);
            for (var i = 0; i < legacyHandoffs.Count; i++)
            {
                var summary = legacyHandoffs[i];
                if (!byName.TryGetValue(summary.Topic!, out var topic)) continue;
                summary.TopicId = topic.Id;
                var full = fullDocs[i];
                if (full is null) continue;
                full.TopicId = topic.Id;
                migrateTasks.Add(handoffs.UpsertAsync(full, ct));
            }
            if (migrateTasks.Count > 0) await Task.WhenAll(migrateTasks);
        }

        foreach (var d in drives.Where(d => d.Topics.Count > 0))
        {
            // Only forget the names once each has a calendar topic.
            if (d.Topics.Any(t => !byName.ContainsKey(t))) continue;
            d.Topics.Clear();
            await connections.UpsertAsync(d, ct);
        }
        return created;
    }

    private async Task<PhoneHandoff?> OwnedAsync(string id, CancellationToken ct)
    {
        var h = await handoffs.GetAsync(id, ct);
        return h is not null && string.Equals(h.UserId, currentUser.UserId, StringComparison.Ordinal) ? h : null;
    }

    /// <summary>
    /// Runs a change on each copy, moving it on Drive when it is on Drive and saving the updated
    /// handoff record; local topic-tagged copies without a Drive file yet are updated in the DB too.
    /// </summary>
    private async Task<LibraryBulkResponse> ForEachCopyAsync(
        IEnumerable<string> ids,
        Func<PhoneHandoff, string?, GoogleDriveFileInfo?, DriveTarget, Task> change,
        CancellationToken ct)
    {
        var tokens = new Dictionary<string, string?>(StringComparer.Ordinal);
        int done = 0, failed = 0;
        string? firstError = null;

        foreach (var id in ids.Distinct(StringComparer.Ordinal).Take(MaxBulk))
        {
            var h = await OwnedAsync(id, ct);
            if (h is null || h.State == PhoneHandoffState.Cancelled) { failed++; continue; }

            var target = new DriveTarget(currentUser.UserId, h.DriveChannelId, h.DriveFolderName);

            // If the copy isn't on Drive yet (e.g. a local topic-tagged export), still apply the metadata/status change locally.
            if (h.DriveFileId is null || !OnDriveStates.Contains(h.State))
            {
                try
                {
                    await change(h, null, null, target);
                    await handoffs.UpsertAsync(h, ct);
                    done++;
                }
                catch (YouTubePublishException ex)
                {
                    failed++;
                    firstError ??= ex.Message;
                }
                continue;
            }

            if (h.DriveMissing) { failed++; continue; }

            try
            {
                var key = h.DriveChannelId ?? string.Empty;
                if (!tokens.TryGetValue(key, out var token))
                {
                    try { token = await drive.GetAccessTokenAsync(target, ct); }
                    finally { tokens[key] = token; }
                }
                if (token is null) { failed++; continue; }

                var file = await driveClient.GetFileAsync(token, h.DriveFileId, ct);
                if (file is null || file.Trashed)
                {
                    h.DriveMissing = true;
                    await handoffs.UpsertAsync(h, ct);
                    failed++;
                    firstError ??= "A short is no longer on Google Drive.";
                    continue;
                }

                await change(h, token, file, target);
                await handoffs.UpsertAsync(h, ct);
                done++;
            }
            catch (YouTubePublishException ex)
            {
                failed++;
                firstError ??= ex.Message;
                logger.LogWarning("Changing Drive copy {HandoffId} failed: {Code}", h.Id, ex.Code);
            }
        }
        return new LibraryBulkResponse(done, failed, firstError);
    }
}

public sealed record LibraryQuery
{
    [StringLength(100)] public string? Search { get; init; }

    /// <summary>A topic id, or <c>none</c> for shorts without a topic; empty for every topic.</summary>
    [RegularExpression("^(none|[A-Za-z0-9_-]{1,64})$")] public string? TopicId { get; init; }

    /// <summary><c>active</c> (default, not archived), <c>unused</c>, <c>used</c>, <c>archived</c> or <c>all</c>.</summary>
    [RegularExpression("^(active|unused|used|archived|all)$")] public string? View { get; init; }

    /// <summary><c>newest</c> (default), <c>oldest</c>, <c>name</c> or <c>used</c>.</summary>
    [RegularExpression("^(newest|oldest|name|used)$")] public string? Sort { get; init; }

    /// <summary>Filter before pagination and bulk selection; missing dimensions are <c>unknown</c>.</summary>
    [RegularExpression("^(short|video|square|unknown)$")] public string? Format { get; init; }

    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 25;
}

public sealed record LibraryItemResponse(
    string HandoffId, string JobId, string ProjectId, string ProjectName, string Title,
    double? DurationSeconds, long? SizeBytes, DateTime CreatedAt,
    string? TopicId, string? TopicName, string? TopicColor, DateTime? UsedAt, bool Archived,
    string DrivePath, string? DriveUrl,
    int? Width = null, int? Height = null, bool HasLocalPreview = false, string? Format = null);

public sealed record LibraryCounts(int Active, int Unused, int Used, int Archived, int NoTopic);

public sealed record LibraryTopicCount(string TopicId, string Name, string Color, int Shorts, int Unused);

public sealed record LibraryPageResponse(
    IReadOnlyList<LibraryItemResponse> Items, int Total, int Page, int PageSize, int Pages,
    LibraryCounts Counts, IReadOnlyList<LibraryTopicCount> Topics);

public sealed record LibraryMoveRequest
{
    [Required, MinLength(1), MaxLength(200)]
    public List<string> HandoffIds { get; init; } = [];

    /// <summary>The topic to file under; empty takes them out of any topic.</summary>
    [RegularExpression("^[A-Za-z0-9_-]{1,64}$")] public string? TopicId { get; init; }
}

public sealed record LibraryUsedRequest
{
    [Required, MinLength(1), MaxLength(200)]
    public List<string> HandoffIds { get; init; } = [];

    public bool Used { get; init; } = true;

    /// <summary>Also move newly used copies to the Archive folder (default).</summary>
    public bool Archive { get; init; } = true;
}

public sealed record LibraryArchiveRequest
{
    [MaxLength(200)]
    public List<string>? HandoffIds { get; init; }
}

public sealed record LibraryRestoreRequest
{
    [Required, MinLength(1), MaxLength(200)]
    public List<string> HandoffIds { get; init; } = [];
}

public sealed record LibraryBulkResponse(int Done, int Failed, string? Error);

public sealed record LibraryImportResponse(
    int Drives, int Added, int TopicsAdded, int Revived, int SkippedDrives,
    bool NeedsReconnect = false, string? Error = null);
