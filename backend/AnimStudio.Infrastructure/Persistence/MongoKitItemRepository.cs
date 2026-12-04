using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Kit;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoKitItemRepository(MongoDbService mongo) : IKitItemRepository
{
    private IMongoCollection<KitItem> Collection =>
        mongo.GetCollection<KitItem>(MongoCollections.KitItems);

    public async Task<KitItem?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(i => i.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<KitItem>> ListByProjectAsync(string projectId, CancellationToken ct) =>
        await Collection.Find(i => i.ProjectId == projectId)
            .SortBy(i => i.Kind).ThenBy(i => i.Name)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task InsertAsync(KitItem item, CancellationToken ct) =>
        Collection.InsertOneAsync(item, cancellationToken: ct);

    public Task ReplaceAsync(KitItem item, CancellationToken ct) =>
        Collection.ReplaceOneAsync(i => i.Id == item.Id, item, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct) =>
        Collection.DeleteOneAsync(i => i.Id == id, ct);
}
