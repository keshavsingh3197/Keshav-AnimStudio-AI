using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Abstractions.Persistence;

public interface IRemakeDeliveryRepository
{
    Task<RemakeDeliveryJob?> GetAsync(string id, CancellationToken ct = default);
    Task<IReadOnlyList<RemakeDeliveryJob>> ListByUserAsync(string userId, int limit = 50, CancellationToken ct = default);
    Task<IReadOnlyList<RemakeDeliveryJob>> ListPendingWorkerJobsAsync(int limit = 10, CancellationToken ct = default);
    Task UpsertAsync(RemakeDeliveryJob job, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
}
