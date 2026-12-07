using AnimStudio.Domain.VideoCartoon;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>Video -> Cartoon's AI readings, one per user and video.</summary>
public interface IVideoBreakdownCacheRepository
{
    /// <summary>The user's reading of the video, or null. Never another user's.</summary>
    Task<VideoBreakdownCacheEntry?> FindAsync(string userId, string videoHash, CancellationToken ct);

    Task UpsertAsync(VideoBreakdownCacheEntry entry, CancellationToken ct);
}
