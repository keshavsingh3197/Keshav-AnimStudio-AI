using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.CloudGpu;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoCloudGpuRepository(MongoDbService mongo) : ICloudGpuRepository
{
    private IMongoCollection<CloudGpuConnection> Connections =>
        mongo.GetCollection<CloudGpuConnection>(MongoCollections.CloudGpuConnections);

    private IMongoCollection<CloudGpuSession> Sessions =>
        mongo.GetCollection<CloudGpuSession>(MongoCollections.CloudGpuSessions);

    public async Task<CloudGpuConnection?> GetConnectionAsync(CancellationToken ct) =>
        await Connections.Find(c => c.Id == CloudGpuConnection.SingletonId).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public Task UpsertConnectionAsync(CloudGpuConnection connection, CancellationToken ct)
    {
        connection.Id = CloudGpuConnection.SingletonId;
        return Connections.ReplaceOneAsync(c => c.Id == CloudGpuConnection.SingletonId, connection, new ReplaceOptions { IsUpsert = true }, ct);
    }

    public async Task<bool> DeleteConnectionAsync(CancellationToken ct)
    {
        var result = await Connections.DeleteOneAsync(c => c.Id == CloudGpuConnection.SingletonId, ct).ConfigureAwait(false);
        return result.DeletedCount > 0;
    }

    public async Task<CloudGpuSession?> GetOpenSessionAsync(CancellationToken ct) =>
        await Sessions.Find(s => s.StoppedAt == null)
            .SortByDescending(s => s.StartedAt)
            .FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public Task UpsertSessionAsync(CloudGpuSession session, CancellationToken ct) =>
        Sessions.ReplaceOneAsync(s => s.Id == session.Id, session, new ReplaceOptions { IsUpsert = true }, ct);

    public async Task<IReadOnlyList<CloudGpuSession>> ListRecentSessionsAsync(int limit, CancellationToken ct) =>
        await Sessions.Find(FilterDefinition<CloudGpuSession>.Empty)
            .SortByDescending(s => s.StartedAt)
            .Limit(Math.Clamp(limit, 1, 200))
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<CloudGpuSession>> ListSessionsSinceAsync(DateTime sinceUtc, CancellationToken ct) =>
        await Sessions.Find(s => s.StoppedAt == null || s.StoppedAt >= sinceUtc)
            .Limit(5000)
            .ToListAsync(ct).ConfigureAwait(false);
}
