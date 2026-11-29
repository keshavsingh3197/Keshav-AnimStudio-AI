using System.Text.RegularExpressions;

namespace AnimStudio.Application.CloudGpu;

/// <summary>
/// The Cloud GPU render machine: one Google Compute Engine VM the admin console can start and
/// stop, and the rates its cost is estimated with. Nothing here is a secret - the Google
/// sign-in is the existing OAuth client, and its token is stored encrypted in the database.
/// <para>
/// Every money figure is an estimate from these rates, not a bill: Google's own billing
/// page is the truth.
/// </para>
/// </summary>
public sealed partial class CloudGpuOptions
{
    public const string Section = "CloudGpu";

    public const int MinIdleStopMinutes = 5;
    public const int MaxIdleStopMinutes = 240;

    /// <summary>Off until an admin turns it on; nothing calls Google while it is off.</summary>
    public bool Enabled { get; set; }

    public string ProjectId { get; set; } = "keshav-ecosystem-cloud";
    /// <summary>
    /// Singapore: where the VM was created on 2026-11-29, after Mumbai, the US and Europe had
    /// no free T4. A zone is permanent for a VM; scripts/create-gpu-vm.ps1 finds one with capacity.
    /// </summary>
    public string Zone { get; set; } = "asia-southeast1-c";
    public string InstanceName { get; set; } = "animstudio-gpu";

    /// <summary>Stop the machine when nothing has used it for <see cref="IdleStopMinutes"/>.</summary>
    public bool AutoStopEnabled { get; set; } = true;

    public int IdleStopMinutes { get; set; } = 15;

    /// <summary>Safety net: a session with no work holding it is stopped after this long, whatever else is set. 0 turns it off.</summary>
    public double MaxSessionHours { get; set; } = 4;

    /// <summary>NVIDIA T4 on-demand per hour in Singapore (Cloud Billing catalog, 2026-11-29). Differs by region.</summary>
    public double GpuHourlyUsd { get; set; } = 0.37;

    /// <summary>n1-standard-4 on-demand per hour in Singapore: 4 × $0.039 core + 15 GB × $0.0052 RAM.</summary>
    public double VmHourlyUsd { get; set; } = 0.234;

    public double DiskGb { get; set; } = 50;

    /// <summary>Balanced persistent disk per GB-month in Singapore. Billed while the VM is stopped too.</summary>
    public double DiskMonthlyUsdPerGb { get; set; } = 0.11;

    public double UsdToInr { get; set; } = 85;

    /// <summary>The idle minutes actually used: out-of-range values are pulled into range.</summary>
    public int EffectiveIdleStopMinutes => Math.Clamp(IdleStopMinutes, MinIdleStopMinutes, MaxIdleStopMinutes);

    public static bool IsValidIdleStopMinutes(int minutes) => minutes is >= MinIdleStopMinutes and <= MaxIdleStopMinutes;

    /// <summary>
    /// Project, zone and instance go into a Compute Engine URL, so each must match Google's
    /// own naming rules exactly - anything else (a slash, a dot, a query) is refused before a
    /// request is built.
    /// </summary>
    public bool TryValidateTarget(out string? problem)
    {
        if (!IsValidProjectId(ProjectId)) { problem = "CloudGpu:ProjectId is not a valid Google Cloud project id."; return false; }
        if (!IsValidZone(Zone)) { problem = "CloudGpu:Zone is not a valid Compute Engine zone (like asia-southeast1-c)."; return false; }
        if (!IsValidInstanceName(InstanceName)) { problem = "CloudGpu:InstanceName is not a valid Compute Engine instance name."; return false; }
        problem = null;
        return true;
    }

    /// <summary>6-30 chars: lowercase letter first, then lowercase letters, digits or hyphens, not ending in a hyphen.</summary>
    public static bool IsValidProjectId(string? value) => value is not null && ProjectIdPattern().IsMatch(value);

    /// <summary>region-zone like <c>asia-south1-b</c> or <c>us-central1-a</c>.</summary>
    public static bool IsValidZone(string? value) => value is not null && ZonePattern().IsMatch(value);

    /// <summary>RFC 1035: 1-63 chars, lowercase letter first, no trailing hyphen.</summary>
    public static bool IsValidInstanceName(string? value) => value is not null && InstanceNamePattern().IsMatch(value);

    [GeneratedRegex(@"^[a-z][a-z0-9-]{4,28}[a-z0-9]\z", RegexOptions.CultureInvariant)]
    private static partial Regex ProjectIdPattern();

    [GeneratedRegex(@"^[a-z]{2,20}-[a-z]{2,20}[0-9]{1,2}-[a-z]\z", RegexOptions.CultureInvariant)]
    private static partial Regex ZonePattern();

    [GeneratedRegex(@"^[a-z](?:[-a-z0-9]{0,61}[a-z0-9])?\z", RegexOptions.CultureInvariant)]
    private static partial Regex InstanceNamePattern();
}
