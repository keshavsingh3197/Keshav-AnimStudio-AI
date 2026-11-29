using AnimStudio.Domain.CloudGpu;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>
/// The single Cloud GPU connection (refresh token only ever as ciphertext) and the log of
/// sessions the machine ran, which the cost estimates are computed from.
/// </summary>
public interface ICloudGpuRepository
{
    Task<CloudGpuConnection?> GetConnectionAsync(CancellationToken ct);

    Task UpsertConnectionAsync(CloudGpuConnection connection, CancellationToken ct);

    Task<bool> DeleteConnectionAsync(CancellationToken ct);

    /// <summary>The newest session that has not been stopped, if any.</summary>
    Task<CloudGpuSession?> GetOpenSessionAsync(CancellationToken ct);

    Task UpsertSessionAsync(CloudGpuSession session, CancellationToken ct);

    /// <summary>Newest first.</summary>
    Task<IReadOnlyList<CloudGpuSession>> ListRecentSessionsAsync(int limit, CancellationToken ct);

    /// <summary>Sessions still open, or stopped at or after <paramref name="sinceUtc"/>.</summary>
    Task<IReadOnlyList<CloudGpuSession>> ListSessionsSinceAsync(DateTime sinceUtc, CancellationToken ct);
}
