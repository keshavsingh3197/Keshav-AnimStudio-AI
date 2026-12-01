using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Publishing;
using KeshavSingh.Mongo.NoSql;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

public sealed class MongoGoogleDriveConnectionRepository(MongoDbService mongo) : IGoogleDriveConnectionRepository
{
    private IMongoCollection<GoogleDriveConnection> Collection =>
        mongo.GetCollection<GoogleDriveConnection>(MongoCollections.GoogleDriveConnections);

    public async Task<GoogleDriveConnection?> GetAsync(string userId, string? channelId, CancellationToken ct)
    {
        var key = GoogleDriveConnection.KeyFor(userId, channelId);
        return await Collection.Find(c => c.Id == key && c.UserId == userId).FirstOrDefaultAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<GoogleDriveConnection>> ListByUserAsync(string userId, CancellationToken ct) =>
        await Collection.Find(c => c.UserId == userId).ToListAsync(ct).ConfigureAwait(false);

    public Task UpsertAsync(GoogleDriveConnection connection, CancellationToken ct) =>
        Collection.ReplaceOneAsync(c => c.Id == connection.Id, connection, new ReplaceOptions { IsUpsert = true }, ct);

    public async Task<bool> DeleteAsync(string userId, string? channelId, CancellationToken ct)
    {
        var key = GoogleDriveConnection.KeyFor(userId, channelId);
        var result = await Collection.DeleteOneAsync(c => c.Id == key && c.UserId == userId, ct).ConfigureAwait(false);
        return result.DeletedCount > 0;
    }
}

public sealed class MongoPhoneHandoffRepository(MongoDbService mongo) : IPhoneHandoffRepository
{
    private IMongoCollection<PhoneHandoff> Collection =>
        mongo.GetCollection<PhoneHandoff>(MongoCollections.PhoneHandoffs);

    public async Task<PhoneHandoff?> GetAsync(string id, CancellationToken ct) =>
        await Collection.Find(h => h.Id == id).FirstOrDefaultAsync(ct).ConfigureAwait(false);

    public async Task<IReadOnlyList<PhoneHandoff>> ListByUserAsync(string userId, string? jobId, int limit, CancellationToken ct)
    {
        var filter = Builders<PhoneHandoff>.Filter.Eq(h => h.UserId, userId);
        if (jobId is not null)
            filter &= Builders<PhoneHandoff>.Filter.Eq(h => h.JobId, jobId);

        return await Collection.Find(filter)
            .SortByDescending(h => h.CreatedAt)
            .Limit(limit)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListActiveByUserAsync(string userId, CancellationToken ct)
    {
        var b = Builders<PhoneHandoff>.Filter;
        var filter = b.And(
            b.Eq(h => h.UserId, userId),
            b.In(h => h.State, [PhoneHandoffState.Sending, PhoneHandoffState.WaitingForRender]));
        return await Collection.Find(filter)
            .SortByDescending(h => h.CreatedAt)
            .Limit(200)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListSummariesByUserAsync(
        string userId, int limit, bool excludeCancelled, CancellationToken ct)
    {
        var b = Builders<PhoneHandoff>.Filter;
        var filter = b.Eq(h => h.UserId, userId);
        if (excludeCancelled)
            filter &= b.Ne(h => h.State, PhoneHandoffState.Cancelled);

        var clamped = Math.Clamp(limit, 1, 5000);
        // Explicit whitelist avoids transferring unmodeled legacy BSON fields under IgnoreExtraElements.
        var projection = Builders<PhoneHandoff>.Projection
            .Include(h => h.Id)
            .Include(h => h.UserId)
            .Include(h => h.ProjectId)
            .Include(h => h.JobId)
            .Include(h => h.ChannelId)
            .Include(h => h.ChannelTitle)
            .Include(h => h.Title)
            .Include(h => h.Privacy)
            .Include(h => h.SaveOnly)
            .Include(h => h.DriveChannelId)
            .Include(h => h.DriveFolderName)
            .Include(h => h.DriveSubfolders)
            .Include(h => h.DriveFileId)
            .Include(h => h.DriveMissing)
            .Include(h => h.DriveFileName)
            .Include(h => h.TopicId)
            .Include(h => h.Topic)
            .Include(h => h.UsedAt)
            .Include(h => h.Archived)
            .Include(h => h.BytesSent)
            .Include(h => h.TotalBytes)
            .Include(h => h.State)
            .Include(h => h.ErrorCode)
            .Include(h => h.Error)
            .Include(h => h.Warning)
            .Include(h => h.CreatedAt)
            .Include(h => h.SentAt)
            .Include(h => h.LastCheckedAt)
            .Include(h => h.VideoId)
            .Include(h => h.AppliedAt)
            .Include(h => h.CommentId)
            .Include(h => h.DurationSeconds)
            .Include(h => h.Muted);

        return await Collection.Find(filter, new FindOptions { BatchSize = clamped })
            .Project<PhoneHandoff>(projection)
            .SortByDescending(h => h.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListAttentionSummariesAsync(string userId, int limit, CancellationToken ct)
    {
        var b = Builders<PhoneHandoff>.Filter;
        var filter = b.And(
            b.Eq(h => h.UserId, userId),
            b.Ne(h => h.State, PhoneHandoffState.Cancelled));
        var clamped = Math.Clamp(limit, 1, 5000);
        return await Collection.Find(filter, new FindOptions { BatchSize = clamped })
            .Project<PhoneHandoff>(Builders<PhoneHandoff>.Projection
                .Include(h => h.Id)
                .Include(h => h.JobId)
                .Include(h => h.CreatedAt)
                .Include(h => h.DriveMissing)
                .Include(h => h.State))
            .SortByDescending(h => h.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListOverviewSummariesAsync(string userId, int limit, CancellationToken ct)
    {
        var b = Builders<PhoneHandoff>.Filter;
        var filter = b.And(
            b.Eq(h => h.UserId, userId),
            b.Ne(h => h.State, PhoneHandoffState.Cancelled));
        var clamped = Math.Clamp(limit, 1, 5000);
        return await Collection.Find(filter, new FindOptions { BatchSize = clamped })
            .Project<PhoneHandoff>(Builders<PhoneHandoff>.Projection
                .Include(h => h.Id)
                .Include(h => h.JobId)
                .Include(h => h.CreatedAt)
                .Include(h => h.State)
                .Include(h => h.DriveMissing)
                .Include(h => h.DriveFolderName)
                .Include(h => h.DriveSubfolders)
                .Include(h => h.DriveFileId)
                .Include(h => h.Error)
                .Include(h => h.Topic)
                .Include(h => h.UsedAt)
                .Include(h => h.Archived)
                .Include(h => h.TopicId)
                .Include(h => h.VideoId)
                .Include(h => h.ChannelTitle)
                .Include(h => h.Privacy))
            .SortByDescending(h => h.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListLibrarySummariesAsync(string userId, int limit, CancellationToken ct)
    {
        var clamped = Math.Clamp(limit, 1, 5000);
        return await Collection.Find(Builders<PhoneHandoff>.Filter.Eq(h => h.UserId, userId), new FindOptions { BatchSize = clamped })
            .Project<PhoneHandoff>(Builders<PhoneHandoff>.Projection
                .Include(h => h.Id)
                .Include(h => h.ProjectId)
                .Include(h => h.JobId)
                .Include(h => h.Title)
                .Include(h => h.DriveFolderName)
                .Include(h => h.DriveSubfolders)
                .Include(h => h.DriveFileId)
                .Include(h => h.DriveMissing)
                .Include(h => h.DriveFileName)
                .Include(h => h.TopicId)
                .Include(h => h.Topic)
                .Include(h => h.UsedAt)
                .Include(h => h.Archived)
                .Include(h => h.TotalBytes)
                .Include(h => h.State)
                .Include(h => h.ErrorCode)
                .Include(h => h.CreatedAt)
                .Include(h => h.DurationSeconds))
            .SortByDescending(h => h.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListImportLookupAsync(string userId, int limit, CancellationToken ct)
    {
        var clamped = Math.Clamp(limit, 1, 5000);
        return await Collection.Find(Builders<PhoneHandoff>.Filter.Eq(h => h.UserId, userId), new FindOptions { BatchSize = clamped })
            .Project<PhoneHandoff>(Builders<PhoneHandoff>.Projection
                .Include(h => h.Id)
                .Include(h => h.JobId)
                .Include(h => h.Title)
                .Include(h => h.State)
                .Include(h => h.DriveFileId)
                .Include(h => h.DriveFileName)
                .Include(h => h.DriveMissing))
            .SortByDescending(h => h.CreatedAt)
            .Limit(clamped)
            .ToListAsync(ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<PhoneHandoff>> ListByStateAsync(PhoneHandoffState state, int limit, CancellationToken ct) =>
        await Collection.Find(h => h.State == state)
            .SortBy(h => h.CreatedAt)
            .Limit(limit)
            .ToListAsync(ct).ConfigureAwait(false);

    public Task UpsertAsync(PhoneHandoff handoff, CancellationToken ct) =>
        Collection.ReplaceOneAsync(h => h.Id == handoff.Id, handoff, new ReplaceOptions { IsUpsert = true }, ct);

    public async Task<int> CountUnusedDriveAsync(string userId, CancellationToken ct)
    {
        var b = Builders<PhoneHandoff>.Filter;
        var filter = b.And(
            b.Eq(h => h.UserId, userId),
            b.Ne(h => h.State, PhoneHandoffState.Cancelled),
            b.Ne(h => h.DriveMissing, true),
            b.Ne(h => h.Archived, true),
            b.Eq(h => h.UsedAt, null));
        return (int)await Collection.CountDocumentsAsync(filter, cancellationToken: ct).ConfigureAwait(false);
    }
}
