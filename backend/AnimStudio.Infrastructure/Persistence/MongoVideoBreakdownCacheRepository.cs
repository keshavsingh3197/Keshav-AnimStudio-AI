using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.VideoCartoon;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoVideoBreakdownCacheRepository(MongoDbService mongo) : IVideoBreakdownCacheRepository
{
    private IMongoCollection<VideoBreakdownCacheEntry> Collection =>
        mongo.GetCollection<VideoBreakdownCacheEntry>(MongoCollections.VideoBreakdowns);

    public async Task<VideoBreakdownCacheEntry?> FindAsync(string userId, string videoHash, CancellationToken ct) =>
        await Collection.Find(e => e.UserId == userId && e.VideoHash == videoHash)
            .FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public Task UpsertAsync(VideoBreakdownCacheEntry entry, CancellationToken ct) =>
        Collection.ReplaceOneAsync(e => e.Id == entry.Id, entry, new ReplaceOptions { IsUpsert = true }, ct);
}
