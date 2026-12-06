using AnimStudio.Domain.MachineLearning;

namespace AnimStudio.Application.Abstractions.Persistence;

public interface IMlRepository
{
    Task AddFeedbackAsync(MlFeedbackSample sample, CancellationToken ct);
    Task<IReadOnlyList<MlFeedbackSample>> ListFeedbackAsync(string userId, string? modelKey, int limit, CancellationToken ct);
    Task<bool> DeleteFeedbackAsync(string userId, string id, CancellationToken ct);

    Task UpsertSnapshotAsync(MlTrainingSnapshot snapshot, CancellationToken ct);
    Task<IReadOnlyList<MlTrainingSnapshot>> ListSnapshotsAsync(string userId, CancellationToken ct);
}
