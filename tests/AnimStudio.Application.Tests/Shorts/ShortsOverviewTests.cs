using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Shorts;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Rendering;

namespace AnimStudio.Application.Tests.Shorts;

/// <summary>
/// The Shorts page's bookkeeping: which files the shorts have used, how much unused stock a
/// project has left, and what the page warns about.
/// </summary>
public class ShortsOverviewTests
{
    private static readonly DateTime Now = new(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

    private static RenderJob Short(string id, RenderJobStatus status, string[] assetIds, string? batch = "b1", DateTime? created = null) => new()
    {
        Id = id,
        Status = status,
        Kind = RenderJobKind.ClipMerge,
        CreatedAt = created ?? Now.AddHours(-1),
        CompletedAt = created ?? Now.AddHours(-1),
        OutputStorageKey = status is RenderJobStatus.Completed ? $"renders/{id}.mp4" : null,
        Batch = batch is null ? null : new RenderJobBatch { Id = batch, Name = "Batch" },
        ClipMerge = new ClipMergeSpec
        {
            AssetIds = [.. assetIds],
            TimelineItems = [.. assetIds.Select(a => new TimelineItemSpec { Type = "image", TrackId = "V1", Src = a }),
                new TimelineItemSpec { Type = "text", TrackId = "TXT1", Src = "Wait for it" }],
        },
    };

    private static Asset File(string id, AssetKind kind, string key = "assets/x") => new() { Id = id, Kind = kind, StorageKey = key };

    [Fact]
    public void Uses_count_every_render_except_failed_and_cancelled_ones()
    {
        var uses = ShortsOverview.CountUses(
        [
            Short("j1", RenderJobStatus.Completed, ["a", "b"]),
            Short("j2", RenderJobStatus.Processing, ["b", "c"]),
            Short("j3", RenderJobStatus.Failed, ["d"]),
            Short("j4", RenderJobStatus.Cancelled, ["e"]),
        ]);

        Assert.Equal(1, uses["a"]);
        Assert.Equal(2, uses["b"]);
        Assert.Equal(1, uses["c"]);
        Assert.False(uses.ContainsKey("d"));
        Assert.False(uses.ContainsKey("e"));
        // Words on a text track are not file ids.
        Assert.False(uses.ContainsKey("Wait for it"));
    }

    [Fact]
    public void Pool_counts_unused_footage_and_pictures_and_ignores_exports_and_audio()
    {
        var pool = ShortsOverview.Pool("p1", "Katyayani",
        [
            File("v1", AssetKind.Video), File("v2", AssetKind.Video),
            File("i1", AssetKind.Image), File("i2", AssetKind.Image), File("i3", AssetKind.Image),
            File("song", AssetKind.Audio),
            File("export", AssetKind.Video, "renders/old.mp4"),
        ],
        [Short("j1", RenderJobStatus.Completed, ["v1", "i1"])]);

        Assert.Equal(2, pool.Videos);
        Assert.Equal(3, pool.Images);
        Assert.Equal(1, pool.UnusedVideos);
        Assert.Equal(2, pool.UnusedImages);
        Assert.Equal(1, pool.Batches);
    }

    [Fact]
    public void An_exhausted_pool_warns_and_a_low_one_informs()
    {
        var empty = new ShortsPool("p1", "Empty", 2, 2, 0, 0, Batches: 1, Shorts: 4);
        var low = new ShortsPool("p2", "Low", 5, 5, 1, 1, Batches: 1, Shorts: 4);
        var neverUsed = new ShortsPool("p3", "Never", 5, 5, 0, 0, Batches: 0, Shorts: 0);

        var alerts = ShortsOverview.Alerts([], [empty, low, neverUsed], new ShortsOptions { LowStockThreshold = 5 }, Now);

        Assert.Contains(alerts, a => a.Code == "pool-empty" && a.ProjectId == "p1");
        Assert.Contains(alerts, a => a.Code == "pool-low" && a.ProjectId == "p2" && a.Count == 2);
        Assert.DoesNotContain(alerts, a => a.ProjectId == "p3");
    }

    [Fact]
    public void Weekly_goal_counts_only_shorts_made_this_week_that_did_not_fail()
    {
        ShortState[] shorts =
        [
            new(Short("j1", RenderJobStatus.Completed, ["a"]), false, false, false),
            new(Short("j2", RenderJobStatus.Failed, ["a"]), false, false, false),
            new(Short("j3", RenderJobStatus.Completed, ["a"], created: Now.AddDays(-9)), false, false, false),
        ];

        var behind = ShortsOverview.Alerts(shorts, [], new ShortsOptions { WeeklyGoal = 3 }, Now);
        Assert.Contains(behind, a => a.Code == "weekly-goal" && a.Count == 2);

        var off = ShortsOverview.Alerts(shorts, [], new ShortsOptions { WeeklyGoal = 0 }, Now);
        Assert.DoesNotContain(off, a => a.Code == "weekly-goal");
    }

    [Fact]
    public void Finished_shorts_left_off_youtube_are_reminded_after_the_grace_period()
    {
        ShortState[] shorts =
        [
            new(Short("old", RenderJobStatus.Completed, ["a"], created: Now.AddDays(-5)), false, false, false),
            new(Short("new", RenderJobStatus.Completed, ["a"]), false, false, false),
            new(Short("live", RenderJobStatus.Completed, ["a"], created: Now.AddDays(-5)), true, false, false),
        ];

        var alerts = ShortsOverview.Alerts(shorts, [], new ShortsOptions { UnpublishedReminderDays = 2 }, Now);

        Assert.Contains(alerts, a => a.Code == "not-on-youtube" && a.Count == 1);
    }

    [Fact]
    public void Failures_are_reported_first()
    {
        ShortState[] shorts =
        [
            new(Short("bad", RenderJobStatus.Failed, ["a"]), false, false, false),
            new(Short("copy", RenderJobStatus.Completed, ["a"]), false, false, true),
        ];

        var alerts = ShortsOverview.Alerts(shorts, [], new ShortsOptions { WeeklyGoal = 10 }, Now);

        Assert.Equal(["render-failed", "drive-failed"], alerts.Take(2).Select(a => a.Code));
        Assert.All(alerts.Take(2), a => Assert.Equal("error", a.Severity));
    }

    [Fact]
    public async Task Batch_render_job_interface_defaults_return_recent_and_active_subsets()
    {
        IRenderJobRepository repo = new StubJobRepo(
        [
            new RenderJob { Id = "p1-done", ProjectId = "p1", Status = RenderJobStatus.Completed, CreatedAt = Now.AddMinutes(-30) },
            new RenderJob { Id = "p1-run", ProjectId = "p1", Status = RenderJobStatus.Processing, CreatedAt = Now.AddMinutes(-10) },
            new RenderJob { Id = "p2-wait", ProjectId = "p2", Status = RenderJobStatus.Pending, CreatedAt = Now.AddMinutes(-5) },
            new RenderJob { Id = "p3-other", ProjectId = "p3", Status = RenderJobStatus.Pending, CreatedAt = Now },
        ]);

        var recent = await repo.ListByProjectsAsync(["p1", "p2", "p1"], 10, CancellationToken.None);
        var active = await repo.ListActiveByProjectsAsync(["p1", "p2"], CancellationToken.None);
        var libraryMeta = await repo.ListLibraryMetadataByProjectsAsync(["p1"], 10, CancellationToken.None);
        var overview = await repo.ListRecentForOverviewAsync("u1", ["p1", "p2"], 10, CancellationToken.None);
        var library = await repo.ListForLibraryAsync("u1", ["p1"], ["p1-done"], 10, CancellationToken.None);
        var attention = await repo.ListAttentionJobsAsync("u1", ["p1", "p2"], null, 10, CancellationToken.None, includeBatches: false);
        var topicJobs = await repo.ListTopicJobsForLibraryAsync("u1", ["p1"], 10, CancellationToken.None);
        var byIds = await repo.ListByIdsForLibraryAsync("u1", ["p1"], ["p1-done"], CancellationToken.None);
        var batchProjects = await repo.ListBatchProjectIdsAsync("u1", ["p1", "p2"], CancellationToken.None);

        Assert.Equal(["p2-wait", "p1-run", "p1-done"], recent.Select(j => j.Id));
        Assert.Equal(["p1-run", "p2-wait"], active.Select(j => j.Id));
        Assert.Equal(["p1-run", "p1-done"], libraryMeta.Select(j => j.Id));
        Assert.Equal(["p2-wait", "p1-run", "p1-done"], overview.Select(j => j.Id));
        Assert.Equal(["p1-run", "p1-done"], library.Select(j => j.Id));
        Assert.Equal(["p2-wait", "p1-run", "p1-done"], attention.Select(j => j.Id));
        Assert.Equal(["p1-run", "p1-done"], topicJobs.Select(j => j.Id));
        Assert.Equal(["p1-done"], byIds.Select(j => j.Id));
        Assert.Equal(["p1", "p2"], batchProjects);
    }

    [Fact]
    public async Task Project_and_asset_repository_defaults_return_summaries_and_short_sources()
    {
        IProjectRepository projectRepo = new StubProjectRepo(
        [
            new AnimStudio.Domain.Projects.Project { Id = "p1", UserId = "u1", Name = "Alpha" },
            new AnimStudio.Domain.Projects.Project { Id = "p2", UserId = "u1", Name = "Beta" },
        ]);
        IAssetRepository assetRepo = new StubAssetRepo(
        [
            new Asset { Id = "a1", ProjectId = "p1", Kind = AssetKind.Image, StorageKey = "assets/1.png" },
            new Asset { Id = "a2", ProjectId = "p2", Kind = AssetKind.Video, StorageKey = "assets/2.mp4" },
        ]);

        var summaries = await projectRepo.ListSummariesByUserAsync("u1", CancellationToken.None);
        var sources = await assetRepo.ListShortSourcesByProjectsAsync(["p1"], CancellationToken.None);

        Assert.Equal([new ProjectSummary("p1", "Alpha"), new ProjectSummary("p2", "Beta")], summaries);
        Assert.Equal(["a1"], sources.Select(a => a.Id));
    }

    [Fact]
    public void Shorts_attention_response_holds_actionable_count()
    {
        var response = new AnimStudio.Api.Controllers.ShortsAttentionResponse(4);
        Assert.Equal(4, response.Count);
    }

    [Fact]
    public void Library_import_response_preserves_defaults_and_surfaces_reconnect_flag()
    {
        var ok = new AnimStudio.Api.Controllers.LibraryImportResponse(1, 2, 1, 0, 0);
        Assert.False(ok.NeedsReconnect);
        Assert.Null(ok.Error);

        var expired = new AnimStudio.Api.Controllers.LibraryImportResponse(0, 0, 0, 0, 1, NeedsReconnect: true, Error: "Connect Drive again.");
        Assert.True(expired.NeedsReconnect);
        Assert.Equal("Connect Drive again.", expired.Error);
    }

    private sealed class StubJobRepo(IReadOnlyList<RenderJob> items) : IRenderJobRepository
    {
        public Task<RenderJob?> GetAsync(string id, CancellationToken ct) => Task.FromResult(items.FirstOrDefault(j => j.Id == id));
        public Task<IReadOnlyList<RenderJob>> ListByProjectAsync(string projectId, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<RenderJob>>([.. items.Where(j => j.ProjectId == projectId)]);
        public Task InsertAsync(RenderJob job, CancellationToken ct) => Task.CompletedTask;
        public Task<RenderJob?> ClaimNextAsync(string leaseOwner, TimeSpan leaseDuration, int maxAttempts, CancellationToken ct) => Task.FromResult<RenderJob?>(null);
        public Task<JobHeartbeatResult> ReportProgressAsync(string jobId, string leaseOwner, int progress, string? message, RenderStage stage, int scenesDone, TimeSpan leaseDuration, CancellationToken ct) => Task.FromResult(new JobHeartbeatResult(false, false));
        public Task CompleteAsync(RenderJob job, CancellationToken ct) => Task.CompletedTask;
        public Task RequestCancelAsync(string jobId, CancellationToken ct) => Task.CompletedTask;
        public Task DeleteAsync(string jobId, CancellationToken ct) => Task.CompletedTask;
        public Task<IReadOnlyList<string>> ListActiveJobIdsAsync(CancellationToken ct) => Task.FromResult<IReadOnlyList<string>>([]);
        public Task<IReadOnlyList<RenderJob>> ListRecentAsync(int limit, CancellationToken ct) => Task.FromResult<IReadOnlyList<RenderJob>>([]);
        public Task<bool> RequeueAsync(string jobId, CancellationToken ct) => Task.FromResult(false);
        public Task<bool> RenameAsync(string jobId, string name, CancellationToken ct) => Task.FromResult(false);
    }

    private sealed class StubProjectRepo(IReadOnlyList<AnimStudio.Domain.Projects.Project> items) : IProjectRepository
    {
        public Task<AnimStudio.Domain.Projects.Project?> GetAsync(string id, CancellationToken ct) => Task.FromResult(items.FirstOrDefault(p => p.Id == id));
        public Task<IReadOnlyList<AnimStudio.Domain.Projects.Project>> ListAsync(string userId, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AnimStudio.Domain.Projects.Project>>([.. items.Where(p => p.UserId == userId)]);
        public Task<IReadOnlyList<AnimStudio.Domain.Projects.Project>> ListAllAsync(CancellationToken ct) => Task.FromResult(items);
        public Task<IReadOnlyList<AnimStudio.Domain.Projects.Project>> ListSubProjectsAsync(string parentProjectId, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AnimStudio.Domain.Projects.Project>>([]);
        public Task InsertAsync(AnimStudio.Domain.Projects.Project project, CancellationToken ct) => Task.CompletedTask;
        public Task ReplaceAsync(AnimStudio.Domain.Projects.Project project, CancellationToken ct) => Task.CompletedTask;
        public Task DeleteAsync(string id, CancellationToken ct) => Task.CompletedTask;
    }

    private sealed class StubAssetRepo(IReadOnlyList<Asset> items) : IAssetRepository
    {
        public Task<Asset?> GetAsync(string id, CancellationToken ct) => Task.FromResult(items.FirstOrDefault(a => a.Id == id));
        public Task<IReadOnlyList<Asset>> ListByProjectAsync(string projectId, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<Asset>>([.. items.Where(a => a.ProjectId == projectId)]);
        public Task<IReadOnlyList<Asset>> ListByProjectsAsync(IEnumerable<string> projectIds, CancellationToken ct)
        {
            var set = projectIds.ToHashSet(StringComparer.Ordinal);
            return Task.FromResult<IReadOnlyList<Asset>>([.. items.Where(a => set.Contains(a.ProjectId))]);
        }
        public Task<IReadOnlyList<Asset>> GetManyAsync(IEnumerable<string> ids, CancellationToken ct) => Task.FromResult<IReadOnlyList<Asset>>([]);
        public Task InsertAsync(Asset asset, CancellationToken ct) => Task.CompletedTask;
        public Task ReplaceAsync(Asset asset, CancellationToken ct) => Task.CompletedTask;
        public Task DeleteAsync(string id, CancellationToken ct) => Task.CompletedTask;
    }
}
