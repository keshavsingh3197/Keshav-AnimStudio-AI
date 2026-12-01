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

    /// <summary>
    /// The Compute Engine zone the VM ran in. For an ephemeral VM this is where it was
    /// created - persisted so a restart can find it again. Null for older sessions.
    /// </summary>
    public string? Zone { get; set; }

    /// <summary>One of <see cref="CloudGpuSessionOutcomes"/>; null for persistent-mode and older sessions.</summary>
    public string? Outcome { get; set; }

    /// <summary>How many zones were tried before the VM was created (or before giving up).</summary>
    public int ZonesTried { get; set; }
}

public static class CloudGpuSessionOutcomes
{
    /// <summary>An ephemeral VM was created and is alive.</summary>
    public const string Created = "created";
    /// <summary>A labelled VM was found running without a session and is being tracked.</summary>
    public const string Discovered = "discovered";
    /// <summary>The VM (and its disk) is gone.</summary>
    public const string Deleted = "deleted";
    /// <summary>Every candidate zone was full until the wait ran out; nothing was created.</summary>
    public const string FailedNoCapacity = "failed-no-capacity";
    /// <summary>Creation stopped on an error that another zone would not fix (quota, permission, billing).</summary>
    public const string Failed = "failed";
}

public static class CloudGpuSessionActors
{
    public const string User = "user";
    public const string App = "app";
    public const string External = "external";
    public const string AutoIdle = "auto-idle";
    public const string AutoMax = "auto-max";
    public const string Failed = "failed";
    /// <summary>Google deleted the VM itself when its max run duration ran out.</summary>
    public const string GoogleLimit = "google-limit";
    /// <summary>The admin cancelled a VM search before it found a zone.</summary>
    public const string Cancelled = "cancelled";
}
