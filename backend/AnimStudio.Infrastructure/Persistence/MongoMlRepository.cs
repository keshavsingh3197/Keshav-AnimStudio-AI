using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.MachineLearning;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoMlRepository(MongoDbService mongo) : IMlRepository
{
    private IMongoCollection<MlFeedbackSample> Feedback =>
        mongo.GetCollection<MlFeedbackSample>(MongoCollections.MlFeedback);

    private IMongoCollection<MlTrainingSnapshot> Snapshots =>
        mongo.GetCollection<MlTrainingSnapshot>(MongoCollections.MlSnapshots);

    public Task AddFeedbackAsync(MlFeedbackSample sample, CancellationToken ct) =>
        Feedback.InsertOneAsync(sample, cancellationToken: ct);

    public async Task<IReadOnlyList<MlFeedbackSample>> ListFeedbackAsync(
        string userId, string? modelKey, int limit, CancellationToken ct)
    {
        var filter = Builders<MlFeedbackSample>.Filter.Eq(f => f.UserId, userId);
        if (!string.IsNullOrWhiteSpace(modelKey))
            filter &= Builders<MlFeedbackSample>.Filter.Eq(f => f.ModelKey, modelKey);

        return await Feedback.Find(filter)
            .SortByDescending(f => f.CreatedAtUtc)
            .Limit(Math.Clamp(limit, 1, 500))
            .ToListAsync(ct)
            .ConfigureAwait(false);
    }

    public async Task<bool> DeleteFeedbackAsync(string userId, string id, CancellationToken ct)
    {
        var result = await Feedback.DeleteOneAsync(
            f => f.UserId == userId && f.Id == id,
            cancellationToken: ct).ConfigureAwait(false);
        return result.DeletedCount > 0;
    }

    public Task UpsertSnapshotAsync(MlTrainingSnapshot snapshot, CancellationToken ct) =>
        Snapshots.ReplaceOneAsync(
            s => s.Id == snapshot.Id,
            snapshot,
            new ReplaceOptions { IsUpsert = true },
            ct);

    public async Task<IReadOnlyList<MlTrainingSnapshot>> ListSnapshotsAsync(string userId, CancellationToken ct) =>
        await Snapshots.Find(s => s.UserId == userId)
            .SortByDescending(s => s.TrainedAtUtc)
            .ToListAsync(ct)
            .ConfigureAwait(false);
}
