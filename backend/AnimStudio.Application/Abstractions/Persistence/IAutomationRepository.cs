using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Abstractions.Persistence;

public interface IAutomationRepository
{
    Task<IReadOnlyList<AutomationRule>> ListRulesAsync(string userId, CancellationToken ct);
    Task<IReadOnlyList<AutomationRule>> ListAllEnabledRulesAsync(int limit, CancellationToken ct);
    Task<AutomationRule?> GetRuleAsync(string id, CancellationToken ct);
    Task UpsertRuleAsync(AutomationRule rule, CancellationToken ct);
    Task<bool> DeleteRuleAsync(string id, CancellationToken ct);

    Task<IReadOnlyList<AutomationPost>> ListPostsAsync(
        string userId,
        string? fromDateKey,
        string? toDateKey,
        AutomationPostStatus? status,
        int limit,
        CancellationToken ct);

    /// <summary>Lists lightweight post metadata (no heavy scripts/descriptions) for 14-day buffer &amp; target counting.</summary>
    Task<IReadOnlyList<AutomationPost>> ListBufferSlotsAsync(
        string userId,
        string? fromDateKey,
        string? toDateKey,
        int limit,
        CancellationToken ct) =>
        ListPostsAsync(userId, fromDateKey, toDateKey, null, limit, ct);

    Task<IReadOnlyList<AutomationPost>> ListPostsByStatusesAsync(
        IReadOnlyList<AutomationPostStatus> statuses,
        int limit,
        CancellationToken ct);

    Task<AutomationPost?> GetPostAsync(string id, CancellationToken ct);
    Task<AutomationPost?> FindPostByFingerprintAsync(string userId, string fingerprint, CancellationToken ct);
    Task UpsertPostAsync(AutomationPost post, CancellationToken ct);

    /// <summary>
    /// Saves <paramref name="post"/> only while the stored copy still has <paramref name="expectedStatus"/>.
    /// Atomic, so of two requests (or two server processes) racing to publish the same card only one wins.
    /// </summary>
    Task<bool> TryReplacePostIfStatusAsync(AutomationPost post, AutomationPostStatus expectedStatus, CancellationToken ct);
    Task<bool> DeletePostAsync(string id, CancellationToken ct);

    Task<IReadOnlyList<AutomationVideoTemplate>> ListVideoTemplatesAsync(string userId, CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<AutomationVideoTemplate>>([]);

    Task<AutomationVideoTemplate?> GetVideoTemplateAsync(string id, CancellationToken ct) =>
        Task.FromResult<AutomationVideoTemplate?>(null);

    Task UpsertVideoTemplateAsync(AutomationVideoTemplate template, CancellationToken ct) =>
        Task.CompletedTask;

    Task<bool> DeleteVideoTemplateAsync(string id, CancellationToken ct) =>
        Task.FromResult(false);
}
