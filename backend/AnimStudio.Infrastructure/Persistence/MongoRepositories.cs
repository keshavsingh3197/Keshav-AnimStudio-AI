using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Ingest;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Scenes;
using AnimStudio.Domain.Scripts;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoProjectRepository(MongoDbService mongo) : IProjectRepository
{
    private IMongoCollection<Project> Collection =>
        mongo.GetCollection<Project>(MongoCollections.Projects);

    public async Task<Project?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(p => p.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Project>> ListAllAsync(CancellationToken ct) =>
        await Collection.Find(FilterDefinition<Project>.Empty)
            .Project<Project>(Builders<Project>.Projection.Exclude(p => p.StudioDraftJson))
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Project>> ListAsync(string userId, CancellationToken ct) =>
        await Collection.Find(p => p.UserId == userId)
            .Project<Project>(Builders<Project>.Projection.Exclude(p => p.StudioDraftJson))
            .SortByDescending(p => p.UpdatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<string>> ListIdsByUserAsync(string userId, int limit, CancellationToken ct) =>
        await Collection.Find(p => p.UserId == userId)
            .SortByDescending(p => p.UpdatedAt)
            .Limit(Math.Clamp(limit, 1, 200))
            .Project(p => p.Id)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<ProjectSummary>> ListSummariesByUserAsync(string userId, CancellationToken ct) =>
        await Collection.Find(p => p.UserId == userId, new FindOptions { BatchSize = 500 })
            .SortByDescending(p => p.UpdatedAt)
            .Project(p => new ProjectSummary(p.Id, p.Name))
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Project>> ListSubProjectsAsync(string parentProjectId, CancellationToken ct) =>
        await Collection.Find(p => p.ParentProjectId == parentProjectId)
            .Project<Project>(Builders<Project>.Projection.Exclude(p => p.StudioDraftJson))
            .SortByDescending(p => p.UpdatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(Project project, CancellationToken ct) =>
        Collection.InsertOneAsync(project, cancellationToken: ct);

    public Task ReplaceAsync(Project project, CancellationToken ct) =>
        Collection.ReplaceOneAsync(p => p.Id == project.Id, project, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(p => p.Id == id, ct);
}

public sealed class MongoCharacterRepository(MongoDbService mongo) : ICharacterRepository
{
    private IMongoCollection<Character> Collection =>
        mongo.GetCollection<Character>(MongoCollections.Characters);

    public async Task<Character?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(c => c.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Character>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(c => c.ProjectId == projectId)
            .SortBy(c => c.Name)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Character>> ListByProjectsAsync(IEnumerable<string> projectIds, CancellationToken ct)
    {
        var list = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (list.Count == 0) return [];

        return await Collection.Find(Builders<Character>.Filter.In(c => c.ProjectId, list), new FindOptions { BatchSize = 500 })
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public Task InsertAsync(Character character, CancellationToken ct) =>
        Collection.InsertOneAsync(character, cancellationToken: ct);

    public Task ReplaceAsync(Character character, CancellationToken ct) =>
        Collection.ReplaceOneAsync(c => c.Id == character.Id, character, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(c => c.Id == id, ct);
}

public sealed class MongoSceneRepository(MongoDbService mongo) : ISceneRepository
{
    private IMongoCollection<Scene> Collection =>
        mongo.GetCollection<Scene>(MongoCollections.Scenes);

    public async Task<Scene?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(s => s.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Scene>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection
            // Only active scenes render; orphaned ones are retained for review.
            .Find(s => s.ProjectId == projectId && s.Status == SceneStatus.Active)
            .SortBy(s => s.OrderKey)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(Scene scene, CancellationToken ct) =>
        Collection.InsertOneAsync(scene, cancellationToken: ct);

    public Task InsertManyAsync(IEnumerable<Scene> scenes, CancellationToken ct)
    {
        var list = scenes.ToList();
        return list.Count == 0
            ? Task.CompletedTask
            : Collection.InsertManyAsync(list, cancellationToken: ct);
    }

    public Task ReplaceAsync(Scene scene, CancellationToken ct) =>
        Collection.ReplaceOneAsync(s => s.Id == scene.Id, scene, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(s => s.Id == id, ct);

    public Task DeleteByProjectAsync(string projectId, CancellationToken ct) =>
        Collection.DeleteManyAsync(s => s.ProjectId == projectId, ct);
}

public sealed class MongoProjectEditRepository(MongoDbService mongo) : IProjectEditRepository
{
    private IMongoCollection<ProjectEdit> Collection =>
        mongo.GetCollection<ProjectEdit>(MongoCollections.ProjectEdits);

    public async Task<ProjectEdit?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(e => e.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<ProjectEdit>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(e => e.ProjectId == projectId)
            .Project<ProjectEdit>(Builders<ProjectEdit>.Projection.Exclude(e => e.DraftJson))
            .SortByDescending(e => e.UpdatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(ProjectEdit edit, CancellationToken ct) =>
        Collection.InsertOneAsync(edit, cancellationToken: ct);

    public Task ReplaceAsync(ProjectEdit edit, CancellationToken ct) =>
        Collection.ReplaceOneAsync(e => e.Id == edit.Id, edit, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(e => e.Id == id, ct);
}

public sealed class MongoAssetFolderRepository(MongoDbService mongo) : IAssetFolderRepository
{
    private IMongoCollection<AssetFolder> Collection =>
        mongo.GetCollection<AssetFolder>(MongoCollections.AssetFolders);

    public async Task<AssetFolder?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(f => f.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<AssetFolder>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(f => f.ProjectId == projectId)
            .SortByDescending(f => f.CreatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(AssetFolder folder, CancellationToken ct) =>
        Collection.InsertOneAsync(folder, cancellationToken: ct);

    public Task ReplaceAsync(AssetFolder folder, CancellationToken ct) =>
        Collection.ReplaceOneAsync(f => f.Id == folder.Id, folder, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(f => f.Id == id, ct);
}

public sealed class MongoAssetRepository(MongoDbService mongo) : IAssetRepository
{
    private IMongoCollection<Asset> Collection =>
        mongo.GetCollection<Asset>(MongoCollections.Assets);

    public async Task<Asset?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(a => a.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Asset>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(a => a.ProjectId == projectId)
            .SortByDescending(a => a.CreatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Asset>> ListByProjectsAsync(
        IEnumerable<string> projectIds, CancellationToken ct)
    {
        var list = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct().ToList();
        if (list.Count == 0) return [];

        return await Collection.Find(Builders<Asset>.Filter.In(a => a.ProjectId, list))
            .SortByDescending(a => a.CreatedAt)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<Asset>> ListShortSourcesByProjectsAsync(
        IEnumerable<string> projectIds, CancellationToken ct)
    {
        var list = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (list.Count == 0) return [];

        var b = Builders<Asset>.Filter;
        var filter = b.And(
            b.In(a => a.ProjectId, list),
            b.In(a => a.Kind, [AssetKind.Video, AssetKind.Image]),
            b.Eq(a => a.UsageScope, AssetUsageScope.SceneUse),
            b.In(a => a.ReviewStatus, [AssetReviewStatus.NotRequired, AssetReviewStatus.Approved]));

        return await Collection.Find(filter, new FindOptions { BatchSize = 1000 })
            .Project<Asset>(Builders<Asset>.Projection
                .Include(a => a.Id)
                .Include(a => a.ProjectId)
                .Include(a => a.Kind)
                .Include(a => a.StorageKey)
                .Include(a => a.UsageScope)
                .Include(a => a.ReviewStatus))
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<Asset>> ListRecentImagesByProjectsAsync(
        IEnumerable<string> projectIds, int limit, CancellationToken ct)
    {
        var list = projectIds.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct(StringComparer.Ordinal).ToList();
        if (list.Count == 0) return [];

        var b = Builders<Asset>.Filter;
        var filter = b.And(
            b.In(a => a.ProjectId, list),
            b.Eq(a => a.Kind, AssetKind.Image),
            b.Ne(a => a.StorageKey, null),
            b.Ne(a => a.StorageKey, ""));

        return await Collection.Find(filter, new FindOptions { BatchSize = 250 })
            .SortByDescending(a => a.CreatedAt)
            .Limit(Math.Clamp(limit, 1, 500))
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<Asset>> GetManyAsync(
        IEnumerable<string> ids, CancellationToken ct)
    {
        var list = ids.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct().ToList();
        if (list.Count == 0) return [];

        return await Collection.Find(Builders<Asset>.Filter.In(a => a.Id, list))
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public Task InsertAsync(Asset asset, CancellationToken ct) =>
        Collection.InsertOneAsync(asset, cancellationToken: ct);

    public Task ReplaceAsync(Asset asset, CancellationToken ct) =>
        Collection.ReplaceOneAsync(a => a.Id == asset.Id, asset, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(a => a.Id == id, ct);
}

public sealed class MongoScriptRepository(MongoDbService mongo) : IScriptRepository
{
    private IMongoCollection<Script> Collection =>
        mongo.GetCollection<Script>(MongoCollections.Scripts);

    public async Task<Script?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(s => s.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<Script>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(s => s.ProjectId == projectId)
            .SortByDescending(s => s.CreatedAt)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(Script script, CancellationToken ct) =>
        Collection.InsertOneAsync(script, cancellationToken: ct);

    public Task ReplaceAsync(Script script, CancellationToken ct) =>
        Collection.ReplaceOneAsync(s => s.Id == script.Id, script, cancellationToken: ct);
}

public sealed class MongoIngestRepository(MongoDbService mongo) : IIngestRepository
{
    private IMongoCollection<TranscriptIngest> Collection =>
        mongo.GetCollection<TranscriptIngest>(MongoCollections.Ingests);

    public async Task<TranscriptIngest?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(i => i.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<TranscriptIngest>> ListByProjectAsync(
        string projectId, CancellationToken ct) =>
        await Collection.Find(i => i.ProjectId == projectId)
            .SortByDescending(i => i.CreatedAt)
            .Limit(50)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<TranscriptIngest?> FindByIdempotencyKeyAsync(
        string projectId, string key, CancellationToken ct) =>
        await Collection.Find(i => i.ProjectId == projectId && i.IdempotencyKey == key)
            .FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<TranscriptIngest?> FindBySourceUrlHashAsync(
        string projectId, string hash, CancellationToken ct) =>
        await Collection.Find(i => i.ProjectId == projectId && i.SourceUrlHash == hash)
            .SortByDescending(i => i.CreatedAt)
            .FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(TranscriptIngest ingest, CancellationToken ct) =>
        Collection.InsertOneAsync(ingest, cancellationToken: ct);

    public Task ReplaceAsync(TranscriptIngest ingest, CancellationToken ct) =>
        Collection.ReplaceOneAsync(i => i.Id == ingest.Id, ingest, cancellationToken: ct);
}
