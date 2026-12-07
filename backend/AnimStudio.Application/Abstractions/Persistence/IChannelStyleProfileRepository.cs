using AnimStudio.Domain.MachineLearning;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>Channel style profiles, one per person and studied channel. Every read is scoped to the owner.</summary>
public interface IChannelStyleProfileRepository
{
    Task<ChannelStyleProfile?> GetAsync(string userId, string id, CancellationToken ct);

    Task<ChannelStyleProfile?> GetByChannelAsync(string userId, string channelId, CancellationToken ct);

    /// <summary>The person's profiles, most recently updated first.</summary>
    Task<IReadOnlyList<ChannelStyleProfile>> ListByUserAsync(string userId, CancellationToken ct);

    /// <summary>Insert or replace by <see cref="ChannelStyleProfile.Id"/>.</summary>
    Task UpsertAsync(ChannelStyleProfile profile, CancellationToken ct);

    Task<bool> DeleteAsync(string userId, string id, CancellationToken ct);
}
