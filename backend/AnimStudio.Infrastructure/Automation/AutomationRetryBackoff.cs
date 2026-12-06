using System.Collections.Concurrent;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// Remembers background work that keeps failing (a buffer day that never fills, a publish that keeps erroring) and
/// spaces out the retries exponentially, so the 3-minute worker tick doesn't call the upstream feeds every pass for
/// the same unfinished item. The first attempt is always due; a success forgets the key.
/// </summary>
internal sealed class AutomationRetryBackoff(TimeSpan initialDelay, TimeSpan maxDelay)
{
    private sealed record Entry(int Failures, DateTimeOffset NextAttemptUtc);

    private const int MaxEntries = 5000;
    private readonly ConcurrentDictionary<string, Entry> _entries = new(StringComparer.Ordinal);

    public TimeSpan InitialDelay { get; } = initialDelay;
    public TimeSpan MaxDelay { get; } = maxDelay;

    /// <summary>True when the key has no recorded failure or its back-off window has passed.</summary>
    public bool IsDue(string key, DateTimeOffset nowUtc) =>
        !_entries.TryGetValue(key, out var entry) || entry.NextAttemptUtc <= nowUtc;

    /// <summary>Records one more failed attempt and returns the delay until the next attempt is due.</summary>
    public TimeSpan RecordFailure(string key, DateTimeOffset nowUtc)
    {
        if (_entries.Count >= MaxEntries) Prune(nowUtc);
        var updated = _entries.AddOrUpdate(
            key,
            _ => new Entry(1, nowUtc + DelayFor(1)),
            (_, previous) => new Entry(previous.Failures + 1, nowUtc + DelayFor(previous.Failures + 1)));
        return updated.NextAttemptUtc - nowUtc;
    }

    public void RecordSuccess(string key) => _entries.TryRemove(key, out _);

    /// <summary>initial × 2^(failures − 1), capped at <see cref="MaxDelay"/>.</summary>
    internal TimeSpan DelayFor(int failures)
    {
        var exponent = Math.Clamp(failures - 1, 0, 20);
        var ticks = InitialDelay.Ticks * (1L << exponent);
        return ticks <= 0 || ticks >= MaxDelay.Ticks ? MaxDelay : TimeSpan.FromTicks(ticks);
    }

    private void Prune(DateTimeOffset nowUtc)
    {
        foreach (var pair in _entries)
        {
            if (pair.Value.NextAttemptUtc + MaxDelay < nowUtc)
                _entries.TryRemove(pair.Key, out _);
        }
    }
}
