namespace AnimStudio.Domain.CloudGpu;

/// <summary>
/// One stretch of time the Cloud GPU machine was running, from start to stop - the unit the
/// running cost is estimated from. A session is open while <see cref="StoppedAt"/> is null.
/// </summary>
public sealed class CloudGpuSession
{
    /// <summary>"cgs_{guid}".</summary>
    public string Id { get; set; } = string.Empty;

    public DateTime StartedAt { get; set; }

    public DateTime? StoppedAt { get; set; }

    /// <summary>One of <see cref="CloudGpuSessionActors"/>: user, app or external.</summary>
    public string StartedBy { get; set; } = CloudGpuSessionActors.User;

    /// <summary>The admin who pressed Start, when it was one; null for app or external starts.</summary>
    public string? StartedByUserId { get; set; }

    /// <summary>One of <see cref="CloudGpuSessionActors"/>: user, auto-idle, auto-max, external or failed.</summary>
    public string? StoppedBy { get; set; }

    public string? StoppedByUserId { get; set; }

    /// <summary>Why it was started - a short label, never user content.</summary>
    public string? Reason { get; set; }

    /// <summary>When a lease was last released during this session; idle time is measured from here.</summary>
    public DateTime? LastActivityAt { get; set; }

    public long RunSeconds { get; set; }

    /// <summary>Compute estimate for this session at the rates configured when it closed.</summary>
    public double EstimatedUsd { get; set; }
}

public static class CloudGpuSessionActors
{
    public const string User = "user";
    public const string App = "app";
    public const string External = "external";
    public const string AutoIdle = "auto-idle";
    public const string AutoMax = "auto-max";
    public const string Failed = "failed";
}
