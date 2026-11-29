using AnimStudio.Domain.CloudGpu;

namespace AnimStudio.Application.CloudGpu;

public enum CloudGpuAutoStopAction
{
    None,
    /// <summary>Nothing has used the machine for the idle limit.</summary>
    StopIdle,
    /// <summary>The session has run for the safety limit with no work holding it.</summary>
    StopMaxSession,
}

/// <param name="VmStatus">Compute Engine's status word, e.g. RUNNING or TERMINATED.</param>
/// <param name="SessionStartedAt">When the current session began; null when there is none.</param>
/// <param name="LastActivityAt">When work last let go of the machine; null if none has yet.</param>
public sealed record CloudGpuAutoStopInput(
    string VmStatus,
    DateTime? SessionStartedAt,
    DateTime? LastActivityAt,
    int ActiveLeases,
    bool AutoStopEnabled,
    int IdleStopMinutes,
    double MaxSessionHours,
    DateTime NowUtc);

/// <param name="IdleMinutes">Minutes since max(last activity, session start); 0 when not running or in use.</param>
/// <param name="AutoStopAt">When the machine will be stopped if nothing changes; null when it won't be.</param>
public sealed record CloudGpuAutoStopDecision(CloudGpuAutoStopAction Action, double IdleMinutes, DateTime? AutoStopAt);

/// <summary>Month-to-date cost estimate, in USD.</summary>
public sealed record CloudGpuMonthEstimate(double ComputeUsd, double DiskUsd, double RunHours)
{
    public double TotalUsd => ComputeUsd + DiskUsd;
}

/// <summary>
/// The decisions and arithmetic behind the Cloud GPU page, with no I/O, so they can be
/// checked on their own: when the machine must be stopped, and what it has cost.
/// </summary>
public static class CloudGpuPolicy
{
    public const string Running = "RUNNING";

    /// <summary>States in which Google bills for the GPU and the machine (it is starting or up).</summary>
    public static bool IsBillingCompute(string? vmStatus) =>
        vmStatus is "RUNNING" or "PROVISIONING" or "STAGING" or "REPAIRING";

    /// <summary>States in which a start makes sense.</summary>
    public static bool IsStopped(string? vmStatus) => vmStatus is "TERMINATED" or "STOPPED" or "SUSPENDED";

    /// <summary>
    /// Whether to stop the machine now. Work holding a lease always wins: the machine is never
    /// stopped under a running job. Otherwise the max-session limit is a safety net that
    /// applies even with auto-stop turned off, and the idle limit applies when auto-stop is on.
    /// Idle time counts from the later of the last activity and the session start, so a
    /// machine started and never used is still stopped.
    /// </summary>
    public static CloudGpuAutoStopDecision Evaluate(CloudGpuAutoStopInput input)
    {
        if (!string.Equals(input.VmStatus, Running, StringComparison.Ordinal) || input.SessionStartedAt is not { } started)
            return new(CloudGpuAutoStopAction.None, 0, null);

        if (input.ActiveLeases > 0)
            return new(CloudGpuAutoStopAction.None, 0, null);

        var idleFrom = input.LastActivityAt is { } activity && activity > started ? activity : started;
        var idleMinutes = Math.Max(0, (input.NowUtc - idleFrom).TotalMinutes);

        DateTime? maxAt = input.MaxSessionHours > 0 ? started.AddHours(input.MaxSessionHours) : null;
        var idleLimit = Math.Clamp(input.IdleStopMinutes, CloudGpuOptions.MinIdleStopMinutes, CloudGpuOptions.MaxIdleStopMinutes);
        DateTime? idleAt = input.AutoStopEnabled ? idleFrom.AddMinutes(idleLimit) : null;

        DateTime? autoStopAt = (maxAt, idleAt) switch
        {
            ({ } m, { } i) => m < i ? m : i,
            ({ } m, null) => m,
            (null, { } i) => i,
            _ => null,
        };

        if (maxAt is { } max && input.NowUtc >= max)
            return new(CloudGpuAutoStopAction.StopMaxSession, idleMinutes, autoStopAt);
        if (idleAt is { } idle && input.NowUtc >= idle)
            return new(CloudGpuAutoStopAction.StopIdle, idleMinutes, autoStopAt);

        return new(CloudGpuAutoStopAction.None, idleMinutes, autoStopAt);
    }

    /// <summary>GPU plus machine, per running hour.</summary>
    public static double HourlyRunningUsd(CloudGpuOptions o) => Math.Max(0, o.GpuHourlyUsd) + Math.Max(0, o.VmHourlyUsd);

    /// <summary>What the disk costs for a whole month - billed whether the machine runs or not.</summary>
    public static double MonthlyDiskUsd(CloudGpuOptions o) => Math.Max(0, o.DiskGb) * Math.Max(0, o.DiskMonthlyUsdPerGb);

    public static double ComputeUsd(double runSeconds, CloudGpuOptions o) => Math.Max(0, runSeconds) / 3600d * HourlyRunningUsd(o);

    public static DateTime MonthStart(DateTime nowUtc) => new(nowUtc.Year, nowUtc.Month, 1, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>
    /// Month to date: compute for the part of each session inside this month (an open session
    /// counts up to now), and the disk for the part of the month it has existed.
    /// </summary>
    /// <param name="diskCreatedAt">
    /// When the VM (and its boot disk) was made, from Compute Engine. A disk made mid-month only
    /// bills from then; null (not known yet, or no VM) counts from the start of the month.
    /// </param>
    public static CloudGpuMonthEstimate MonthToDate(
        IEnumerable<CloudGpuSession> sessions, CloudGpuOptions o, DateTime nowUtc, DateTime? diskCreatedAt = null)
    {
        var monthStart = MonthStart(nowUtc);
        double seconds = 0;
        foreach (var s in sessions)
        {
            var from = s.StartedAt < monthStart ? monthStart : s.StartedAt;
            var to = s.StoppedAt ?? nowUtc;
            if (to > nowUtc) to = nowUtc;
            if (to > from) seconds += (to - from).TotalSeconds;
        }

        var monthLength = monthStart.AddMonths(1) - monthStart;
        var diskFrom = diskCreatedAt is { } created && created.ToUniversalTime() > monthStart ? created.ToUniversalTime() : monthStart;
        var fraction = Math.Clamp((nowUtc - diskFrom).TotalSeconds / monthLength.TotalSeconds, 0, 1);

        return new CloudGpuMonthEstimate(
            Math.Round(ComputeUsd(seconds, o), 4),
            Math.Round(MonthlyDiskUsd(o) * fraction, 4),
            Math.Round(seconds / 3600d, 4));
    }
}
