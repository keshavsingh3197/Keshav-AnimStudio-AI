using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Ingest;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Kit;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Scenes;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>Minimal project header (id + display name), omitting bulky thumbnails, settings, and draft blobs.</summary>
public sealed record ProjectSummary(string Id, string Name);

public interface IProjectRepository
{
    Task<Project?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<Project>> ListAsync(string userId, CancellationToken ct);

    /// <summary>Lists project IDs ordered newest-first without downloading large draft blobs.</summary>
    async Task<IReadOnlyList<string>> ListIdsByUserAsync(string userId, int limit, CancellationToken ct) =>
        (await ListAsync(userId, ct).ConfigureAwait(false)).Take(limit).Select(p => p.Id).ToList();

    /// <summary>Lists project IDs and display names newest-first without downloading thumbnails, settings, or drafts.</summary>
    async Task<IReadOnlyList<ProjectSummary>> ListSummariesByUserAsync(string userId, CancellationToken ct) =>
        [.. (await ListAsync(userId, ct).ConfigureAwait(false)).Select(p => new ProjectSummary(p.Id, p.Name))];

    /// <summary>Every user's projects. Administration only - e.g. counting what uses a brand channel.</summary>
    Task<IReadOnlyList<Project>> ListAllAsync(CancellationToken ct);
    Task<IReadOnlyList<Project>> ListSubProjectsAsync(string parentProjectId, CancellationToken ct);
    Task InsertAsync(Project project, CancellationToken ct);
    Task ReplaceAsync(Project project, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

/// <summary>
/// A project's cuts (videos, Shorts...). Listing leaves <see cref="ProjectEdit.DraftJson"/>
/// out: a timeline can run to megabytes, and the list page never needs one.
/// </summary>
public interface IProjectEditRepository
{
    Task<ProjectEdit?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<ProjectEdit>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task InsertAsync(ProjectEdit edit, CancellationToken ct);
    Task ReplaceAsync(ProjectEdit edit, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

public interface ICharacterRepository
{
    Task<Character?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<Character>> ListByProjectAsync(string projectId, CancellationToken ct);

    async Task<IReadOnlyList<Character>> ListByProjectsAsync(IEnumerable<string> projectIds, CancellationToken ct)
    {
        var all = new List<Character>();
        foreach (var pid in projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal))
            all.AddRange(await ListByProjectAsync(pid, ct).ConfigureAwait(false));
        return all;
    }

    Task InsertAsync(Character character, CancellationToken ct);
    Task ReplaceAsync(Character character, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

public interface ISceneRepository
{
    Task<Scene?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<Scene>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task InsertAsync(Scene scene, CancellationToken ct);
    Task InsertManyAsync(IEnumerable<Scene> scenes, CancellationToken ct);
    Task ReplaceAsync(Scene scene, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
    Task DeleteByProjectAsync(string projectId, CancellationToken ct);
}

public interface IAssetFolderRepository
{
    Task<AssetFolder?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<AssetFolder>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task InsertAsync(AssetFolder folder, CancellationToken ct);
    Task ReplaceAsync(AssetFolder folder, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

/// <summary>A project's 3D Kit: characters, props and sets for the 3D renderer.</summary>
public interface IKitItemRepository
{
    Task<KitItem?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<KitItem>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task InsertAsync(KitItem item, CancellationToken ct);
    Task ReplaceAsync(KitItem item, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

public interface IAssetRepository
{
    Task<Asset?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<Asset>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task<IReadOnlyList<Asset>> ListByProjectsAsync(IEnumerable<string> projectIds, CancellationToken ct);

    /// <summary>Loads usable image/video source headers for Shorts pool counting.</summary>
    Task<IReadOnlyList<Asset>> ListShortSourcesByProjectsAsync(IEnumerable<string> projectIds, CancellationToken ct) =>
        ListByProjectsAsync(projectIds, ct);

    async Task<IReadOnlyList<Asset>> ListRecentImagesByProjectsAsync(IEnumerable<string> projectIds, int limit, CancellationToken ct) =>
        [.. (await ListByProjectsAsync(projectIds, ct).ConfigureAwait(false))
            .Where(a => a.Kind == AssetKind.Image && !string.IsNullOrWhiteSpace(a.StorageKey))
            .OrderByDescending(a => a.CreatedAt)
            .Take(Math.Clamp(limit, 1, 500))];

    Task<IReadOnlyList<Asset>> GetManyAsync(IEnumerable<string> ids, CancellationToken ct);
    Task InsertAsync(Asset asset, CancellationToken ct);
    Task ReplaceAsync(Asset asset, CancellationToken ct);
    Task DeleteAsync(string id, CancellationToken ct);
}

public interface IScriptRepository
{
    Task<Script?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<Script>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task InsertAsync(Script script, CancellationToken ct);
    Task ReplaceAsync(Script script, CancellationToken ct);
}

public interface IIngestRepository
{
    Task<TranscriptIngest?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<TranscriptIngest>> ListByProjectAsync(string projectId, CancellationToken ct);
    Task<TranscriptIngest?> FindByIdempotencyKeyAsync(string projectId, string key, CancellationToken ct);
    Task<TranscriptIngest?> FindBySourceUrlHashAsync(string projectId, string hash, CancellationToken ct);
    Task InsertAsync(TranscriptIngest ingest, CancellationToken ct);
    Task ReplaceAsync(TranscriptIngest ingest, CancellationToken ct);
}

/// <summary>Progress/lease update result, so a worker learns it was cancelled or lost its lease.</summary>
public sealed record JobHeartbeatResult(bool LeaseHeld, bool CancelRequested);

public interface IRenderJobRepository
{
    Task<RenderJob?> GetAsync(string id, CancellationToken ct);
    Task<IReadOnlyList<RenderJob>> ListByProjectAsync(string projectId, CancellationToken ct);

    /// <summary>Loads recent render jobs across multiple projects in a single batched read.</summary>
    async Task<IReadOnlyList<RenderJob>> ListByProjectsAsync(
        IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var list = new List<RenderJob>();
        foreach (var projectId in projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal))
        {
            list.AddRange(await ListByProjectAsync(projectId, ct).ConfigureAwait(false));
        }
        return [.. list.OrderByDescending(j => j.CreatedAt).Take(Math.Clamp(limit, 1, 5000))];
    }

    /// <summary>Loads recent render job metadata for library views, omitting bulky clip/timeline blobs when supported.</summary>
    Task<IReadOnlyList<RenderJob>> ListLibraryMetadataByProjectsAsync(
        IEnumerable<string> projectIds, int limit, CancellationToken ct) =>
        ListByProjectsAsync(projectIds, limit, ct);

    /// <summary>
    /// Loads recent render jobs for the Shorts overview. MongoDB queries by user/project index
    /// directly and omits bulky timelines; default falls back to <see cref="ListByProjectsAsync"/>.
    /// </summary>
    Task<IReadOnlyList<RenderJob>> ListRecentForOverviewAsync(
        string userId, IEnumerable<string> projectIds, int limit, CancellationToken ct) =>
        ListByProjectsAsync(projectIds, limit, ct);

    /// <summary>
    /// Lists distinct project IDs that have at least one batch Short render, so asset pool
    /// reads can start in parallel with full job loading.
    /// </summary>
    Task<IReadOnlyList<string>> ListBatchProjectIdsAsync(
        string userId, IEnumerable<string> fallbackProjectIds, CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<string>>([.. fallbackProjectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal)]);

    /// <summary>
    /// Loads only the subset of render jobs relevant for actionable Shorts attention alerts
    /// (failed jobs and optional weekly window; batch stock is excluded on lightweight badge polls).
    /// </summary>
    Task<IReadOnlyList<RenderJob>> ListAttentionJobsAsync(
        string userId, IEnumerable<string> projectIds, DateTime? weeklyCutoffUtc, int limit, CancellationToken ct, bool includeBatches = false) =>
        ListRecentForOverviewAsync(userId, projectIds, limit, ct);

    /// <summary>Loads topic-tagged render jobs for the Shorts library so they can overlap with handoff loading.</summary>
    Task<IReadOnlyList<RenderJob>> ListTopicJobsForLibraryAsync(
        string userId, IEnumerable<string> projectIds, int limit, CancellationToken ct) =>
        ListLibraryMetadataByProjectsAsync(projectIds, limit, ct);

    /// <summary>Loads specific render jobs by ID for Drive library items not already covered by topic jobs.</summary>
    async Task<IReadOnlyList<RenderJob>> ListByIdsForLibraryAsync(
        string userId, IEnumerable<string> projectIds, IEnumerable<string> jobIds, CancellationToken ct)
    {
        var idSet = jobIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToHashSet(StringComparer.Ordinal);
        if (idSet.Count == 0) return [];
        var all = await ListLibraryMetadataByProjectsAsync(projectIds, 4000, ct).ConfigureAwait(false);
        return [.. all.Where(j => idSet.Contains(j.Id))];
    }

    /// <summary>
    /// Loads only the render job metadata needed by the Shorts library: jobs already linked
    /// from Drive handoffs plus topic-tagged jobs, omitting bulky clip/timeline blobs.
    /// </summary>
    Task<IReadOnlyList<RenderJob>> ListForLibraryAsync(
        string userId, IEnumerable<string> projectIds, IEnumerable<string> handoffJobIds, int limit, CancellationToken ct) =>
        ListLibraryMetadataByProjectsAsync(projectIds, limit, ct);

    /// <summary>Loads only active (non-terminal) render jobs across the given projects.</summary>
    async Task<IReadOnlyList<RenderJob>> ListActiveByProjectsAsync(
        IEnumerable<string> projectIds, CancellationToken ct)
    {
        var list = new List<RenderJob>();
        foreach (var projectId in projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal))
        {
            list.AddRange((await ListByProjectAsync(projectId, ct).ConfigureAwait(false)).Where(j => !j.IsTerminal));
        }
        return [.. list.OrderBy(j => j.CreatedAt)];
    }

    Task InsertAsync(RenderJob job, CancellationToken ct);

    /// <summary>
    /// Atomically claims one runnable job: either Pending, or Processing with an expired
    /// lease (a crashed worker). Returns null when there is nothing to do.
    /// </summary>
    Task<RenderJob?> ClaimNextAsync(string leaseOwner, TimeSpan leaseDuration, int maxAttempts,
        CancellationToken ct);

    /// <summary>
    /// One write that reports progress, renews the lease and reads back cancellation.
    /// Doing all three in a single round trip is what keeps a 10-minute render from
    /// hammering the database.
    /// </summary>
    Task<JobHeartbeatResult> ReportProgressAsync(string jobId, string leaseOwner, int progress,
        string? message, Domain.Rendering.RenderStage stage, int scenesDone, TimeSpan leaseDuration,
        CancellationToken ct);

    Task CompleteAsync(RenderJob job, CancellationToken ct);
    Task RequestCancelAsync(string jobId, CancellationToken ct);

    /// <summary>Removes a job record. Callers only delete finished jobs.</summary>
    Task DeleteAsync(string jobId, CancellationToken ct);
    Task<IReadOnlyList<string>> ListActiveJobIdsAsync(CancellationToken ct);

    /// <summary>
    /// The most recent jobs across every project, for the admin job console. Not scoped to
    /// an owner, which is precisely why it is only reachable behind the admin policy.
    /// </summary>
    Task<IReadOnlyList<RenderJob>> ListRecentAsync(int limit, CancellationToken ct);

    /// <summary>
    /// Puts a finished-but-unsuccessful job back in the queue: attempts reset, lease and
    /// error cleared. Returns false when the job is missing or did not end in a state worth
    /// retrying - a completed render is not requeued, because that would silently discard
    /// its output.
    /// </summary>
    Task<bool> RequeueAsync(string jobId, CancellationToken ct);

    /// <summary>
    /// Sets <see cref="RenderJob.Name"/> on a finished job only. A running job is skipped
    /// (false) because the worker's final write replaces the whole record and would undo it.
    /// </summary>
    Task<bool> RenameAsync(string jobId, string name, CancellationToken ct);

    /// <summary>Counts completed render jobs that produced a non-empty output asset across the given projects.</summary>
    async Task<int> CountCompletedWithOutputAsync(IReadOnlyList<string> projectIds, CancellationToken ct)
    {
        if (projectIds.Count == 0) return 0;
        var count = 0;
        foreach (var projectId in projectIds.Take(40))
        {
            var list = await ListByProjectAsync(projectId, ct).ConfigureAwait(false);
            count += list.Count(j =>
                j.Status is Domain.Jobs.RenderJobStatus.Completed or Domain.Jobs.RenderJobStatus.CompletedWithWarnings
                && !string.IsNullOrWhiteSpace(j.OutputStorageKey));
        }
        return count;
    }
}
