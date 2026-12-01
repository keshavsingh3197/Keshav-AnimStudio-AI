using AnimStudio.Domain.Publishing;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>Videos sent to Drive for a phone upload, and the details waiting to be applied to it.</summary>
public interface IPhoneHandoffRepository
{
    Task<PhoneHandoff?> GetAsync(string id, CancellationToken ct);

    /// <summary>The user's handoffs, newest first; <paramref name="jobId"/> only narrows.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListByUserAsync(string userId, string? jobId, int limit, CancellationToken ct);

    /// <summary>In-flight Drive handoffs (Sending or WaitingForRender) for this user.</summary>
    async Task<IReadOnlyList<PhoneHandoff>> ListActiveByUserAsync(string userId, CancellationToken ct) =>
        [.. (await ListByUserAsync(userId, null, 200, ct).ConfigureAwait(false))
            .Where(h => h.State is PhoneHandoffState.Sending or PhoneHandoffState.WaitingForRender)];

    /// <summary>Lightweight projection omitting large YouTube description/tags metadata for overview &amp; library listings.</summary>
    async Task<IReadOnlyList<PhoneHandoff>> ListSummariesByUserAsync(
        string userId, int limit, bool excludeCancelled, CancellationToken ct)
    {
        var list = await ListByUserAsync(userId, null, limit, ct).ConfigureAwait(false);
        return excludeCancelled ? [.. list.Where(h => h.State != PhoneHandoffState.Cancelled)] : list;
    }

    /// <summary>Minimal projection (JobId, CreatedAt, DriveMissing, State) for the Shorts shell attention badge.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListAttentionSummariesAsync(string userId, int limit, CancellationToken ct) =>
        ListSummariesByUserAsync(userId, limit, excludeCancelled: true, ct);

    /// <summary>Overview-scoped projection omitting fields unused by the Shorts Studio board.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListOverviewSummariesAsync(string userId, int limit, CancellationToken ct) =>
        ListSummariesByUserAsync(userId, limit, excludeCancelled: true, ct);

    /// <summary>Library-scoped projection containing only fields read by filtering, counts, and row mapping.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListLibrarySummariesAsync(string userId, int limit, CancellationToken ct) =>
        ListSummariesByUserAsync(userId, limit, excludeCancelled: false, ct);

    /// <summary>Minimal projection for Drive library deduplication and import-drive linking.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListImportLookupAsync(string userId, int limit, CancellationToken ct) =>
        ListSummariesByUserAsync(userId, limit, excludeCancelled: false, ct);

    /// <summary>Every user's handoffs in one state, oldest first - for the background matcher.</summary>
    Task<IReadOnlyList<PhoneHandoff>> ListByStateAsync(PhoneHandoffState state, int limit, CancellationToken ct);

    /// <summary>Insert or replace by <see cref="PhoneHandoff.Id"/>.</summary>
    Task UpsertAsync(PhoneHandoff handoff, CancellationToken ct);

    /// <summary>Counts unused, active, non-archived Drive handoffs for overview badges without loading all documents.</summary>
    async Task<int> CountUnusedDriveAsync(string userId, CancellationToken ct)
    {
        var list = await ListByUserAsync(userId, null, 500, ct).ConfigureAwait(false);
        return list.Count(h =>
            h.State != PhoneHandoffState.Cancelled && !h.DriveMissing && !h.Archived && h.UsedAt is null);
    }
}
