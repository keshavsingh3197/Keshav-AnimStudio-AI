using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.MachineLearning;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoChannelStyleProfileRepository(MongoDbService mongo) : IChannelStyleProfileRepository
{
    private IMongoCollection<ChannelStyleProfile> Collection =>
        mongo.GetCollection<ChannelStyleProfile>(MongoCollections.ChannelStyleProfiles);

    public async Task<ChannelStyleProfile?> GetAsync(string userId, string id, CancellationToken ct) =>
        await Collection.Find(p => p.Id == id && p.UserId == userId).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<ChannelStyleProfile?> GetByChannelAsync(string userId, string channelId, CancellationToken ct) =>
        await Collection.Find(p => p.UserId == userId && p.ChannelId == channelId)
            .SortByDescending(p => p.UpdatedAtUtc)
            .FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<ChannelStyleProfile>> ListByUserAsync(string userId, CancellationToken ct) =>
        await Collection.Find(p => p.UserId == userId)
            .SortByDescending(p => p.UpdatedAtUtc)
            .Limit(50)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task UpsertAsync(ChannelStyleProfile profile, CancellationToken ct) =>
        Collection.ReplaceOneAsync(p => p.Id == profile.Id && p.UserId == profile.UserId, profile, new ReplaceOptions { IsUpsert = true }, ct);

    public async Task<bool> DeleteAsync(string userId, string id, CancellationToken ct) =>
        (await Collection.DeleteOneAsync(p => p.Id == id && p.UserId == userId, ct).ConfigureAwait(false)).DeletedCount > 0;
}
