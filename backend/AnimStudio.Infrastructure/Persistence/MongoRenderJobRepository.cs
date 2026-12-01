using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Rendering;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoRenderJobRepository(MongoDbService mongo, TimeProvider clock)
    : IRenderJobRepository
{
    private IMongoCollection<RenderJob> Collection =>
        mongo.GetCollection<RenderJob>(MongoCollections.RenderJobs);

    public async Task<RenderJob?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(j => j.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<RenderJob>> ListByProjectAsync(
        string projectId, CancellationToken ct) =>
        await Collection.Find(j => j.ProjectId == projectId)
            .SortByDescending(j => j.CreatedAt)
            .Limit(200)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<RenderJob>> ListByProjectsAsync(
        IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var ids = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (ids.Count == 0) return [];
        return await Collection.Find(Builders<RenderJob>.Filter.In(j => j.ProjectId, ids))
            .SortByDescending(j => j.CreatedAt)
            .Limit(Math.Clamp(limit, 1, 5000))
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<RenderJob>> ListLibraryMetadataByProjectsAsync(
        IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var ids = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (ids.Count == 0) return [];
        return await Collection.Find(Builders<RenderJob>.Filter.In(j => j.ProjectId, ids))
            .Project<RenderJob>(Builders<RenderJob>.Projection
                .Exclude(j => j.ClipMerge)
                .Exclude(j => j.Timeline))
            .SortByDescending(j => j.CreatedAt)
            .Limit(Math.Clamp(limit, 1, 5000))
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<RenderJob>> ListRecentForOverviewAsync(
        string userId, IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var ids = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (ids.Count == 0) return [];

        var clamped = Math.Clamp(limit, 1, 2000);
        // Single-project overview uses the per-project index; multi-project uses the contiguous
        // per-user index instead of a 100-branch $in sort across all projects.
        var filter = ids.Count == 1
            ? Builders<RenderJob>.Filter.Eq(j => j.ProjectId, ids[0])
            : Builders<RenderJob>.Filter.Eq(j => j.UserId, userId);

        var projection = Builders<RenderJob>.Projection
            .Include(j => j.Id)
            .Include(j => j.ProjectId)
            .Include(j => j.UserId)
            .Include(j => j.Name)
            .Include(j => j.Kind)
            .Include(j => j.Status)
            .Include(j => j.Progress)
            .Include(j => j.Message)
            .Include(j => j.CurrentStage)
            .Include(j => j.ScenesTotal)
            .Include(j => j.ScenesDone)
            .Include(j => j.ErrorCode)
            .Include(j => j.ErrorMessage)
            .Include(j => j.Warnings)
            .Include(j => j.OutputStorageKey)
            .Include(j => j.OutputDurationFrames)
            .Include(j => j.CreatedAt)
            .Include(j => j.CompletedAt)
            .Include(j => j.Width)
            .Include(j => j.Height)
            .Include(j => j.TargetFormat)
            .Include(j => j.TopicId)
            .Include(j => j.Batch!.Id)
            .Include(j => j.Batch!.Name)
            .Include(j => j.Batch!.Index)
            .Include(j => j.Batch!.Count)
            .Include(j => j.Batch!.CreatedAt)
            .Include(j => j.Batch!.Layout)
            .Include(j => j.Batch!.Style)
            .Include(j => j.Diagnostics)
            .Include(j => j.ClipMerge!.ExportName)
            .Include(j => j.ClipMerge!.AssetIds)
            .Include("clipMerge.timelineItems.type")
            .Include("clipMerge.timelineItems.src");

        return await Collection.Find(filter, new FindOptions { BatchSize = Math.Min(clamped, 1000) })
            .Project<RenderJob>(projection)
            .SortByDescending(j => j.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<string>> ListBatchProjectIdsAsync(
        string userId, IEnumerable<string> fallbackProjectIds, CancellationToken ct)
    {
        var filter = Builders<RenderJob>.Filter.And(
            Builders<RenderJob>.Filter.Eq(j => j.UserId, userId),
            Builders<RenderJob>.Filter.Type(j => j.Batch!, MongoDB.Bson.BsonType.Document));
        return await Collection.Distinct(j => j.ProjectId, filter)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<RenderJob>> ListAttentionJobsAsync(
        string userId, IEnumerable<string> projectIds, DateTime? weeklyCutoffUtc, int limit, CancellationToken ct, bool includeBatches = false)
    {
        var ids = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToHashSet(StringComparer.Ordinal);
        if (ids.Count == 0) return [];

        var clamped = Math.Clamp(limit, 1, 2000);
        var b = Builders<RenderJob>.Filter;
        var projection = Builders<RenderJob>.Projection
            .Include(j => j.Id)
            .Include(j => j.ProjectId)
            .Include(j => j.UserId)
            .Include(j => j.Kind)
            .Include(j => j.Status)
            .Include(j => j.CreatedAt)
            .Include(j => j.Width)
            .Include(j => j.Height)
            .Include(j => j.TargetFormat)
            .Include(j => j.Batch!.Id)
            .Include(j => j.Batch!.Name)
            .Include(j => j.Batch!.Index)
            .Include(j => j.Batch!.Count)
            .Include(j => j.Batch!.CreatedAt)
            .Include(j => j.Batch!.Layout)
            .Include(j => j.Batch!.Style)
            .Include(j => j.ClipMerge!.AssetIds)
            .Include("clipMerge.timelineItems.type")
            .Include("clipMerge.timelineItems.src");

        var failedTask = Collection.Find(
                b.And(b.Eq(j => j.UserId, userId), b.Eq(j => j.Status, RenderJobStatus.Failed)),
                new FindOptions { BatchSize = 200 })
            .Project<RenderJob>(projection)
            .SortByDescending(j => j.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct);

        var batchTask = includeBatches
            ? Collection.Find(
                    b.And(b.Eq(j => j.UserId, userId), b.Type(j => j.Batch!, MongoDB.Bson.BsonType.Document)),
                    new FindOptions { BatchSize = 500 })
                .Project<RenderJob>(projection)
                .SortByDescending(j => j.CreatedAt)
                .Limit(clamped)
                .ToListAsync(ct)
            : Task.FromResult(new List<RenderJob>());

        var recentTask = weeklyCutoffUtc is { } cutoff
            ? Collection.Find(
                    b.And(b.Eq(j => j.UserId, userId), b.Gte(j => j.CreatedAt, cutoff)),
                    new FindOptions { BatchSize = 500 })
                .Project<RenderJob>(projection)
                .SortByDescending(j => j.CreatedAt)
                .Limit(clamped)
                .ToListAsync(ct)
            : Task.FromResult(new List<RenderJob>());

        await Task.WhenAll(failedTask, batchTask, recentTask).ConfigureAwait(false);

        var map = new Dictionary<string, RenderJob>(StringComparer.Ordinal);
        foreach (var j in (await failedTask.ConfigureAwait(false))
            .Concat(await batchTask.ConfigureAwait(false))
            .Concat(await recentTask.ConfigureAwait(false)))
        {
            if (ids.Contains(j.ProjectId)) map[j.Id] = j;
        }
        return [.. map.Values.OrderByDescending(j => j.CreatedAt)];
    }

    private static ProjectionDefinition<RenderJob> LibraryProjection =>
        Builders<RenderJob>.Projection
            .Include(j => j.Id)
            .Include(j => j.ProjectId)
            .Include(j => j.UserId)
            .Include(j => j.Name)
            .Include(j => j.TargetFormat)
            .Include(j => j.Status)
            .Include(j => j.TopicId)
            .Include(j => j.OutputStorageKey)
            .Include(j => j.OutputSizeBytes)
            .Include(j => j.Width)
            .Include(j => j.Height)
            .Include(j => j.CreatedAt)
            .Include(j => j.Batch!.Id)
            .Include(j => j.Batch!.Name)
            .Include(j => j.Batch!.Index)
            .Include(j => j.Batch!.Count)
            .Include(j => j.Batch!.CreatedAt)
            .Include(j => j.Batch!.Layout)
            .Include(j => j.Batch!.Style)
            .Include(j => j.Diagnostics)
            .Include(j => j.ClipMerge!.ExportName);

    public async Task<IReadOnlyList<RenderJob>> ListTopicJobsForLibraryAsync(
        string userId, IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var allowedProjects = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToHashSet(StringComparer.Ordinal);
        if (allowedProjects.Count == 0) return [];

        var topicFilter = Builders<RenderJob>.Filter.And(
            Builders<RenderJob>.Filter.Eq(j => j.UserId, userId),
            Builders<RenderJob>.Filter.Gt(j => j.TopicId, string.Empty));
        var clamped = Math.Clamp(limit, 1, 4000);
        var list = await Collection.Find(topicFilter, new FindOptions { BatchSize = Math.Min(clamped, 500) })
            .Project<RenderJob>(LibraryProjection)
            .SortByDescending(j => j.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
        return [.. list.Where(j => allowedProjects.Contains(j.ProjectId) || string.Equals(j.UserId, userId, StringComparison.Ordinal))];
    }

    public async Task<IReadOnlyList<RenderJob>> ListByIdsForLibraryAsync(
        string userId, IEnumerable<string> projectIds, IEnumerable<string> jobIds, CancellationToken ct)
    {
        var allowedProjects = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToHashSet(StringComparer.Ordinal);
        var distinctJobIds = jobIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (allowedProjects.Count == 0 || distinctJobIds.Count == 0) return [];

        var list = await Collection.Find(
                Builders<RenderJob>.Filter.In(j => j.Id, distinctJobIds),
                new FindOptions { BatchSize = Math.Clamp(distinctJobIds.Count, 100, 5000) })
            .Project<RenderJob>(LibraryProjection)
            .ToListAsync(ct).ConfigureAwait(false);
        return [.. list.Where(j => allowedProjects.Contains(j.ProjectId) || string.Equals(j.UserId, userId, StringComparison.Ordinal))];
    }

    public async Task<IReadOnlyList<RenderJob>> ListForLibraryAsync(
        string userId, IEnumerable<string> projectIds, IEnumerable<string> handoffJobIds, int limit, CancellationToken ct)
    {
        var idsList = projectIds as IReadOnlyCollection<string> ?? [.. projectIds];
        var byIdsTask = ListByIdsForLibraryAsync(userId, idsList, handoffJobIds, ct);
        var byTopicTask = ListTopicJobsForLibraryAsync(userId, idsList, limit, ct);
        await Task.WhenAll(byIdsTask, byTopicTask).ConfigureAwait(false);

        var map = new Dictionary<string, RenderJob>(StringComparer.Ordinal);
        foreach (var j in await byIdsTask.ConfigureAwait(false)) map[j.Id] = j;
        foreach (var j in await byTopicTask.ConfigureAwait(false)) map[j.Id] = j;
        return [.. map.Values.OrderByDescending(j => j.CreatedAt)];
    }

    public async Task<IReadOnlyList<RenderJob>> ListActiveByProjectsAsync(
        IEnumerable<string> projectIds, CancellationToken ct)
    {
        var ids = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (ids.Count == 0) return [];
        var b = Builders<RenderJob>.Filter;
        var filter = b.And(
            b.In(j => j.ProjectId, ids),
            b.In(j => j.Status, [RenderJobStatus.Pending, RenderJobStatus.Processing]));
        return await Collection.Find(filter)
            .SortBy(j => j.CreatedAt)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<int> CountCompletedWithOutputAsync(
        IReadOnlyList<string> projectIds, CancellationToken ct)
    {
        if (projectIds.Count == 0) return 0;
        var b = Builders<RenderJob>.Filter;
        var filter = b.And(
            b.In(j => j.ProjectId, projectIds),
            b.In(j => j.Status, new[] { RenderJobStatus.Completed, RenderJobStatus.CompletedWithWarnings }),
            b.Ne(j => j.OutputStorageKey, null),
            b.Ne(j => j.OutputStorageKey, string.Empty));
        return (int)await Collection.CountDocumentsAsync(filter, cancellationToken: ct).ConfigureAwait(false);
    }

    public Task InsertAsync(RenderJob job, CancellationToken ct) =>
        Collection.InsertOneAsync(job, cancellationToken: ct);

    /// <summary>
    /// Claims one runnable job in a single atomic operation.
    /// <para>
    /// The filter matches either a Pending job or a Processing one whose lease has expired.
    /// That second case is what makes the queue self-healing: if a worker is killed
    /// mid-render it cannot release its own lease, so without expiry the job would sit in
    /// Processing forever. Because the claim is one FindOneAndUpdate, two workers racing
    /// for the same job cannot both win.
    /// </para>
    /// </summary>
    public async Task<RenderJob?> ClaimNextAsync(
        string leaseOwner, TimeSpan leaseDuration, int maxAttempts, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var builder = Builders<RenderJob>.Filter;

        var runnable = builder.And(
            builder.Lt(j => j.Attempts, maxAttempts),
            builder.Or(
                builder.Eq(j => j.Status, RenderJobStatus.Pending),
                builder.And(
                    builder.Eq(j => j.Status, RenderJobStatus.Processing),
                    builder.Lt(j => j.LeaseExpiresAt, now))));

        var update = Builders<RenderJob>.Update
            .Set(j => j.Status, RenderJobStatus.Processing)
            .Set(j => j.LeaseOwner, leaseOwner)
            .Set(j => j.LeaseExpiresAt, now + leaseDuration)
            .Set(j => j.HeartbeatAt, now)
            .Set(j => j.StartedAt, now)
            .Set(j => j.CurrentStage, RenderStage.Preparing)
            // Incremented on every claim, so a job that crashes the worker repeatedly is
            // eventually failed instead of looping forever.
            .Inc(j => j.Attempts, 1);

        return await Collection.FindOneAndUpdateAsync(
            runnable, update,
            new FindOneAndUpdateOptions<RenderJob>
            {
                // Oldest first, so the queue is fair.
                Sort = Builders<RenderJob>.Sort.Ascending(j => j.CreatedAt),
                ReturnDocument = ReturnDocument.After
            }, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// One write that reports progress, renews the lease and reads back cancellation.
    /// <para>
    /// Folding all three into a single round trip is what keeps a ten-minute render from
    /// hammering the database, and it means a worker discovers both "the user cancelled"
    /// and "someone stole my lease" without any extra polling query. The
    /// <c>LeaseOwner</c> term in the filter is the lost-lease guard: if it no longer
    /// matches, nothing is updated and the worker learns to abort.
    /// </para>
    /// </summary>
    public async Task<JobHeartbeatResult> ReportProgressAsync(
        string jobId, string leaseOwner, int progress, string? message, RenderStage stage,
        int scenesDone, TimeSpan leaseDuration, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var builder = Builders<RenderJob>.Filter;

        var mine = builder.And(
            builder.Eq(j => j.Id, jobId),
            builder.Eq(j => j.LeaseOwner, leaseOwner));

        var update = Builders<RenderJob>.Update
            .Set(j => j.Progress, progress)
            .Set(j => j.Message, message)
            .Set(j => j.CurrentStage, stage)
            .Set(j => j.ScenesDone, scenesDone)
            .Set(j => j.HeartbeatAt, now)
            .Set(j => j.LeaseExpiresAt, now + leaseDuration);

        var updated = await Collection.FindOneAndUpdateAsync(
            mine, update,
            new FindOneAndUpdateOptions<RenderJob> { ReturnDocument = ReturnDocument.After },
            ct).ConfigureAwait(false);

        return updated is null
            ? new JobHeartbeatResult(LeaseHeld: false, CancelRequested: false)
            : new JobHeartbeatResult(LeaseHeld: true, updated.CancelRequested);
    }

    public Task CompleteAsync(RenderJob job, CancellationToken ct)
    {
        job.CompletedAt = clock.GetUtcNow().UtcDateTime;

        // The lease is cleared so a terminal job is never re-claimed.
        job.LeaseOwner = null;
        job.LeaseExpiresAt = null;

        return Collection.ReplaceOneAsync(j => j.Id == job.Id, job, cancellationToken: ct);
    }

    public Task RequestCancelAsync(string jobId, CancellationToken ct) =>
        Collection.UpdateOneAsync(
            j => j.Id == jobId,
            Builders<RenderJob>.Update.Set(j => j.CancelRequested, true),
            cancellationToken: ct);

    public Task DeleteAsync(string jobId, CancellationToken ct) =>
        Collection.DeleteOneAsync(j => j.Id == jobId, ct);

    /// <summary>Ids of jobs that are not finished, used by the workspace janitor.</summary>
    public async Task<IReadOnlyList<string>> ListActiveJobIdsAsync(CancellationToken ct)
    {
        var builder = Builders<RenderJob>.Filter;
        var active = builder.In(j => j.Status,
            new[] { RenderJobStatus.Pending, RenderJobStatus.Processing });

        var jobs = await Collection.Find(active)
            .Project(j => j.Id)
            .ToListAsync(ct).ConfigureAwait(false);

        return jobs;
    }

    public async Task<IReadOnlyList<RenderJob>> ListRecentAsync(int limit, CancellationToken ct) =>
        await Collection.Find(FilterDefinition<RenderJob>.Empty)
            .SortByDescending(j => j.CreatedAt)
            .Limit(Math.Clamp(limit, 1, 200))
            .ToListAsync(ct).ConfigureAwait(false);

    /// <summary>
    /// Requeues in one conditional update rather than read-then-write. The filter is the
    /// guard: it matches only a job that actually ended in Failed or Cancelled, so a job
    /// that a worker claimed in the meantime cannot be yanked out from under it, and a
    /// completed render can never be requeued into overwriting its own output.
    /// </summary>
    public async Task<bool> RequeueAsync(string jobId, CancellationToken ct)
    {
        var builder = Builders<RenderJob>.Filter;

        var retryable = builder.And(
            builder.Eq(j => j.Id, jobId),
            builder.In(j => j.Status, new[] { RenderJobStatus.Failed, RenderJobStatus.Cancelled }));

        var update = Builders<RenderJob>.Update
            .Set(j => j.Status, RenderJobStatus.Pending)
            .Set(j => j.Progress, 0)
            .Set(j => j.ScenesDone, 0)
            .Set(j => j.Attempts, 0)
            .Set(j => j.CurrentStage, RenderStage.None)
            .Set(j => j.Message, "Queued again")
            .Set(j => j.CancelRequested, false)
            .Set(j => j.LeaseOwner, null)
            .Set(j => j.LeaseExpiresAt, null)
            .Set(j => j.StartedAt, null)
            .Set(j => j.CompletedAt, null)
            .Set(j => j.ErrorCode, null)
            .Set(j => j.ErrorMessage, null)
            .Set(j => j.Warnings, new List<string>());

        var result = await Collection.UpdateOneAsync(retryable, update, cancellationToken: ct)
            .ConfigureAwait(false);

        return result.ModifiedCount > 0;
    }

    public async Task<bool> RenameAsync(string jobId, string name, CancellationToken ct)
    {
        var builder = Builders<RenderJob>.Filter;
        var finished = builder.And(
            builder.Eq(j => j.Id, jobId),
            builder.In(j => j.Status, new[]
            {
                RenderJobStatus.Completed, RenderJobStatus.CompletedWithWarnings,
                RenderJobStatus.Failed, RenderJobStatus.Cancelled
            }));

        var result = await Collection.UpdateOneAsync(finished, Builders<RenderJob>.Update.Set(j => j.Name, name),
            cancellationToken: ct).ConfigureAwait(false);

        return result.MatchedCount > 0;
    }
}
