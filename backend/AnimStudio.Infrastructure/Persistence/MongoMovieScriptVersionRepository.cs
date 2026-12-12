using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Stories;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoMovieScriptVersionRepository(MongoDbService mongo) : IMovieScriptVersionRepository
{
    private IMongoCollection<MovieScriptVersion> Collection =>
        mongo.GetCollection<MovieScriptVersion>(MongoCollections.MovieScriptVersions);

    public Task InsertAsync(MovieScriptVersion version, CancellationToken ct) =>
        Collection.InsertOneAsync(version, cancellationToken: ct);

    public async Task<IReadOnlyList<MovieScriptVersion>> ListAsync(string userId, string movieId, int limit, CancellationToken ct) =>
        await Collection.Find(v => v.UserId == userId && v.MovieId == movieId)
            .SortByDescending(v => v.CreatedAtUtc)
            .Limit(limit)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<MovieScriptVersion>> ListRecentAsync(string userId, int limit, CancellationToken ct) =>
        // The list of movies needs no script text: leave it out, the link to Mongo is slow for big reads.
        await Collection.Find(v => v.UserId == userId)
            .Project<MovieScriptVersion>(Builders<MovieScriptVersion>.Projection.Exclude(v => v.Script))
            .SortByDescending(v => v.CreatedAtUtc)
            .Limit(limit)
            .ToListAsync(ct).ConfigureAwait(false);

    public async Task<MovieScriptVersion?> GetAsync(string userId, string id, CancellationToken ct) =>
        await Collection.Find(v => v.Id == id && v.UserId == userId).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public Task DeleteDraftsExceptAsync(string userId, string movieId, IReadOnlyCollection<string> keepIds, CancellationToken ct) =>
        Collection.DeleteManyAsync(
            v => v.UserId == userId && v.MovieId == movieId && v.Kind == MovieScriptKinds.Draft && !keepIds.Contains(v.Id), ct);

    public async Task<bool> UpdateAsync(string userId, string id, string kind, string label, CancellationToken ct)
    {
        var update = Builders<MovieScriptVersion>.Update.Set(v => v.Kind, kind).Set(v => v.Label, label);
        var result = await Collection.UpdateOneAsync(v => v.Id == id && v.UserId == userId, update, cancellationToken: ct).ConfigureAwait(false);
        return result.MatchedCount > 0;
    }

    public async Task<bool> DeleteAsync(string userId, string id, CancellationToken ct) =>
        (await Collection.DeleteOneAsync(v => v.Id == id && v.UserId == userId, ct).ConfigureAwait(false)).DeletedCount > 0;

    public async Task<long> RenameMovieAsync(string userId, string movieId, string title, CancellationToken ct) =>
        (await Collection.UpdateManyAsync(v => v.UserId == userId && v.MovieId == movieId,
            Builders<MovieScriptVersion>.Update.Set(v => v.MovieTitle, title), cancellationToken: ct).ConfigureAwait(false)).MatchedCount;

    public async Task<long> DeleteMovieAsync(string userId, string movieId, CancellationToken ct) =>
        (await Collection.DeleteManyAsync(v => v.UserId == userId && v.MovieId == movieId, ct).ConfigureAwait(false)).DeletedCount;
}
