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

    // ------------------------------------------------------------------ lifecycle

    public const string EphemeralLifecycle = "Ephemeral";
    public const string PersistentLifecycle = "Persistent";

    public const int MinBootDiskGb = 50;
    public const int MaxBootDiskGb = 500;
    public const int MinProvisionWaitMinutes = 1;
    public const int MaxProvisionWaitMinutes = 120;

    /// <summary>
    /// The candidate zones used when <see cref="CandidateZones"/> is empty: Singapore and Mumbai
    /// first (closest), then the US and Europe, where T4s are most often free.
    /// </summary>
    public const string DefaultCandidateZones =
        "asia-southeast1-c,asia-southeast1-b,asia-southeast1-a,asia-south1-a,asia-south1-b," +
        "us-central1-a,us-central1-b,us-central1-c,us-central1-f,us-east1-c,us-east1-d," +
        "us-east4-a,us-east4-b,us-east4-c,us-west1-a,us-west1-b," +
        "europe-west1-b,europe-west1-c,europe-west1-d,europe-west4-a,europe-west4-b,europe-west4-c," +
        "europe-west2-a,europe-west2-b";

    /// <summary>
    /// "Ephemeral" (default): the VM exists only while it is used - Start creates it in the
    /// first candidate zone with a free GPU and it is deleted, disk included, when done, so
    /// nothing bills while idle. "Persistent": the old behaviour, one pre-made VM in
    /// <see cref="Zone"/> that is started and stopped (its disk bills while stopped).
    /// </summary>
    public string Lifecycle { get; set; } = EphemeralLifecycle;

    /// <summary>Anything other than "Persistent" is ephemeral, so a typo never leaves a disk billing.</summary>
    public bool IsEphemeral => !string.Equals(Lifecycle?.Trim(), PersistentLifecycle, StringComparison.OrdinalIgnoreCase);

    /// <summary>Comma-separated zones tried in order when creating the ephemeral VM.</summary>
    public string CandidateZones { get; set; } = DefaultCandidateZones;

    public string MachineType { get; set; } = "n1-standard-4";
    public string GpuType { get; set; } = "nvidia-tesla-t4";

    /// <summary>An image family in the fixed <see cref="ImageProject"/> (Deep Learning VM images with the NVIDIA driver).</summary>
    public string ImageFamily { get; set; } = "common-cu129-ubuntu-2204-nvidia-580";

    public const string ImageProject = "deeplearning-platform-release";

    /// <summary>Boot disk of the ephemeral VM; the Deep Learning image needs at least 50 GB.</summary>
    public int BootDiskGb { get; set; } = 50;

    /// <summary>How long GPU work waits for a VM (all zone rounds plus pauses) before giving up.</summary>
    public int ProvisionWaitMinutes { get; set; } = 20;

    public int EffectiveBootDiskGb => Math.Clamp(BootDiskGb, MinBootDiskGb, MaxBootDiskGb);

    public int EffectiveProvisionWaitMinutes => Math.Clamp(ProvisionWaitMinutes, MinProvisionWaitMinutes, MaxProvisionWaitMinutes);

    /// <summary>The candidate zones that pass the zone allowlist, in order, without duplicates.</summary>
    public IReadOnlyList<string> EffectiveCandidateZones =>
        ParseZones(string.IsNullOrWhiteSpace(CandidateZones) ? DefaultCandidateZones : CandidateZones);

    /// <summary>
    /// Splits a comma-separated zone list; entries that are not a valid zone are dropped
    /// (never sent to Google), and repeats are removed.
    /// </summary>
    public static IReadOnlyList<string> ParseZones(string? value)
    {
        var zones = new List<string>();
        if (string.IsNullOrWhiteSpace(value)) return zones;
        foreach (var part in value.Split([',', ';', ' ', '\n', '\r', '\t'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (IsValidZone(part) && !zones.Contains(part, StringComparer.Ordinal)) zones.Add(part);
            if (zones.Count >= 64) break;
        }
        return zones;
    }

    /// <summary>
    /// Every value the ephemeral VM's insert request is built from. Each one goes into a
    /// resource path, so each must match Google's lowercase naming exactly.
    /// </summary>
    public bool TryValidateProvisioning(out string? problem)
    {
        if (!TryValidateTarget(out problem)) return false;
        if (EffectiveCandidateZones.Count == 0) { problem = "CloudGpu:CandidateZones has no valid zone (like asia-southeast1-c)."; return false; }
        if (!IsValidResourceName(MachineType)) { problem = "CloudGpu:MachineType is not a valid machine type (like n1-standard-4)."; return false; }
        if (!IsValidResourceName(GpuType)) { problem = "CloudGpu:GpuType is not a valid accelerator type (like nvidia-tesla-t4)."; return false; }
        if (!IsValidResourceName(ImageFamily)) { problem = "CloudGpu:ImageFamily is not a valid image family name."; return false; }
        if (BootDiskGb is < MinBootDiskGb or > MaxBootDiskGb) { problem = $"CloudGpu:BootDiskGb must be between {MinBootDiskGb} and {MaxBootDiskGb}."; return false; }
        problem = null;
        return true;
    }

    /// <summary>Machine types, accelerator types and image families: RFC 1035 names, lowercase, 1-63 chars.</summary>
    public static bool IsValidResourceName(string? value) => value is not null && InstanceNamePattern().IsMatch(value);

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
