using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Automation;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoRemakeDeliveryRepository(MongoDbService mongo) : IRemakeDeliveryRepository
{
    private IMongoCollection<RemakeDeliveryJob> Jobs =>
        mongo.GetCollection<RemakeDeliveryJob>(MongoCollections.RemakeDeliveryJobs);

    public async Task<RemakeDeliveryJob?> GetAsync(string id, CancellationToken ct = default) =>
        await Jobs.Find(j => j.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<RemakeDeliveryJob>> ListByUserAsync(string userId, int limit = 50, CancellationToken ct = default) =>
        await Jobs.Find(j => j.UserId == userId)
            .SortByDescending(j => j.CreatedAtUtc)
            .Limit(Math.Clamp(limit, 1, 200))
            .ToListAsync(ct)
            .ConfigureAwait(false);

    public async Task<IReadOnlyList<RemakeDeliveryJob>> ListPendingWorkerJobsAsync(int limit = 10, CancellationToken ct = default)
    {
        var activeStatuses = new[] { RemakeDeliveryStatus.Queued };
        return await Jobs.Find(Builders<RemakeDeliveryJob>.Filter.In(j => j.Status, activeStatuses))
            .SortBy(j => j.CreatedAtUtc)
            .Limit(Math.Clamp(limit, 1, 50))
            .ToListAsync(ct)
            .ConfigureAwait(false);
    }

    public Task UpsertAsync(RemakeDeliveryJob job, CancellationToken ct = default) =>
        Jobs.ReplaceOneAsync(j => j.Id == job.Id, job, new ReplaceOptions { IsUpsert = true }, ct);

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default) =>
        (await Jobs.DeleteOneAsync(j => j.Id == id, ct).ConfigureAwait(false)).DeletedCount > 0;
}
