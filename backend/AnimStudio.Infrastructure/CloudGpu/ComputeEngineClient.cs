using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Authentication;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using AnimStudio.Application.CloudGpu;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.CloudGpu;

/// <summary>A Cloud GPU failure whose message is safe to show an admin.</summary>
public sealed class CloudGpuException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}

/// <summary>The one VM, as Compute Engine describes it. Only the fields the page shows.</summary>
public sealed record ComputeInstanceInfo(
    string Status,
    string? MachineType,
    string? Gpu,
    DateTime? LastStartTimestamp,
    DateTime? LastStopTimestamp,
    DateTime? CreationTimestamp = null,
    string? Name = null,
    string? Zone = null,
    bool ManagedByApp = false)
{
    public static ComputeInstanceInfo NotFound { get; } = new("NOT_FOUND", null, null, null, null);
}

/// <summary>
/// A zone operation (from an insert, start, stop or delete): finished or not, and its error
/// code if it failed. <see cref="ErrorMessage"/> is Google's text, kept only to tell a full
/// zone from a fatal error - it is never logged or shown.
/// </summary>
public sealed record ComputeOperationInfo(string Name, bool Done, string? ErrorCode, string? ErrorMessage = null);

/// <summary>An instance found by name somewhere in the project, and the zone it is in.</summary>
public sealed record ComputeFoundInstance(string Zone, ComputeInstanceInfo Info);

/// <summary>How an insert failure should be handled.</summary>
public enum ComputeInsertErrorKind
{
    /// <summary>This zone has no free GPU (or doesn't offer it) - try the next zone.</summary>
    Capacity,
    /// <summary>The project's quota is used up - no zone will help.</summary>
    Quota,
    /// <summary>Permission, billing, a bad request or anything unknown - stop searching.</summary>
    Fatal,
}

/// <summary>What an ephemeral VM is created from. Every field has passed an allowlist.</summary>
public sealed record ComputeInstanceSpec(
    string MachineType,
    string GpuType,
    string ImageFamily,
    int BootDiskGb,
    long MaxRunSeconds)
{
    public const string ManagedLabelKey = "managed-by";
    public const string ManagedLabelValue = "animstudio";

    public static ComputeInstanceSpec From(CloudGpuOptions options)
    {
        if (!options.TryValidateProvisioning(out var problem))
            throw new CloudGpuException("cloud-gpu-config-invalid", problem!);
        return new ComputeInstanceSpec(options.MachineType, options.GpuType, options.ImageFamily,
            options.EffectiveBootDiskGb, CloudGpuPolicy.MaxRunSeconds(options));
    }
}

/// <summary>Which VM: validated against Google's naming rules before it can become part of a URL.</summary>
public sealed record ComputeTarget(string ProjectId, string Zone, string InstanceName)
{
    public static ComputeTarget From(CloudGpuOptions options)
    {
        if (!options.TryValidateTarget(out var problem))
            throw new CloudGpuException("cloud-gpu-config-invalid", problem!);
        return new ComputeTarget(options.ProjectId, options.Zone, options.InstanceName);
    }
}

/// <summary>
/// The three Compute Engine calls the Cloud GPU page needs - read one instance, start it,
/// stop it - plus reading the operation a start or stop returns.
/// <para>
/// The host is fixed and every path segment has passed an allowlist, so nothing from
/// configuration or Google can redirect a request elsewhere. The access token travels only in
/// the <c>Authorization</c> header. Logs carry Google's status code and a sanitised reason,
/// never a body or a token.
/// </para>
/// </summary>
public sealed partial class ComputeEngineClient : IDisposable
{
    private const string BaseUrl = "https://compute.googleapis.com/compute/v1/projects/";
    private const int MaxErrorBodyChars = 64 * 1024;

    private readonly HttpClient _http;
    private readonly ILogger<ComputeEngineClient> _logger;

    public ComputeEngineClient(ILogger<ComputeEngineClient> logger) : this(logger, null) { }

    /// <summary>Tests pass a handler; production builds one with TLS 1.2+ and no redirects.</summary>
    public ComputeEngineClient(ILogger<ComputeEngineClient> logger, HttpMessageHandler? handler)
    {
        _logger = logger;
        _http = new HttpClient(handler ?? new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),
            AutomaticDecompression = DecompressionMethods.All,
            SslOptions = { EnabledSslProtocols = SslProtocols.Tls12 | SslProtocols.Tls13 },
            AllowAutoRedirect = false,
        })
        {
            Timeout = TimeSpan.FromSeconds(30),
        };
    }

    /// <summary>The instance URL. Throws if any part fails its allowlist.</summary>
    public static string InstanceUrl(ComputeTarget target)
    {
        if (!CloudGpuOptions.IsValidProjectId(target.ProjectId) || !CloudGpuOptions.IsValidZone(target.Zone)
            || !CloudGpuOptions.IsValidInstanceName(target.InstanceName))
            throw new CloudGpuException("cloud-gpu-config-invalid", "The Cloud GPU project, zone or instance name is not valid.");
        return $"{BaseUrl}{target.ProjectId}/zones/{target.Zone}/instances/{target.InstanceName}";
    }

    /// <summary>The VM's state, or <see cref="ComputeInstanceInfo.NotFound"/> when it doesn't exist.</summary>
    public async Task<ComputeInstanceInfo> GetInstanceAsync(string accessToken, ComputeTarget target, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, InstanceUrl(target));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await SendAsync(request, ct).ConfigureAwait(false);

        if (response.StatusCode == HttpStatusCode.NotFound) return ComputeInstanceInfo.NotFound;
        if (!response.IsSuccessStatusCode) throw await FailureAsync("get", response, ct).ConfigureAwait(false);

        await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
        using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
        return ParseInstance(document.RootElement);
    }

    /// <returns>The operation name, to follow with <see cref="GetOperationAsync"/>; null if Google sent none.</returns>
    public Task<string?> StartAsync(string accessToken, ComputeTarget target, CancellationToken ct) =>
        PostActionAsync(accessToken, target, "start", ct);

    public Task<string?> StopAsync(string accessToken, ComputeTarget target, CancellationToken ct) =>
        PostActionAsync(accessToken, target, "stop", ct);

    public async Task<ComputeOperationInfo> GetOperationAsync(string accessToken, ComputeTarget target, string operationName, CancellationToken ct)
    {
        if (!OperationNamePattern().IsMatch(operationName))
            throw new CloudGpuException("cloud-gpu-failed", "Google returned an operation that can't be followed.");

        _ = InstanceUrl(target); // validates the parts below
        var url = $"{BaseUrl}{target.ProjectId}/zones/{target.Zone}/operations/{operationName}";
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await SendAsync(request, ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode) throw await FailureAsync("operation", response, ct).ConfigureAwait(false);

        await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
        using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
        return ParseOperation(document.RootElement, operationName);
    }

    /// <summary>Maps a failed operation's error code to the message an admin sees.</summary>
    public static CloudGpuException OperationFailure(string? errorCode, string? errorMessage = null) =>
        ClassifyInsertError(errorCode, errorMessage) switch
        {
            ComputeInsertErrorKind.Capacity => Stockout(),
            ComputeInsertErrorKind.Quota => Quota(),
            _ => new CloudGpuException("cloud-gpu-failed",
                $"Google could not complete the request ({SafeToken(errorCode) ?? "unknown error"}). Check the VM in the Google Cloud console."),
        };

    // ------------------------------------------------------------------ ephemeral VM

    /// <summary>
    /// The JSON body of an instance insert. Public so tests can check exactly what is asked
    /// for: the managed-by label, a boot disk deleted with the VM, Google's own delete at the
    /// max run duration, an ephemeral public IP and no service account (the VM gets no
    /// Google Cloud credentials at all).
    /// </summary>
    public static string BuildInsertBody(ComputeTarget target, ComputeInstanceSpec spec)
    {
        _ = InstanceUrl(target);
        if (!CloudGpuOptions.IsValidResourceName(spec.MachineType) || !CloudGpuOptions.IsValidResourceName(spec.GpuType)
            || !CloudGpuOptions.IsValidResourceName(spec.ImageFamily)
            || spec.BootDiskGb is < CloudGpuOptions.MinBootDiskGb or > CloudGpuOptions.MaxBootDiskGb)
            throw new CloudGpuException("cloud-gpu-config-invalid", "The Cloud GPU machine type, GPU type, image family or disk size is not valid.");

        var zone = target.Zone;
        var scheduling = new JsonObject
        {
            ["onHostMaintenance"] = "TERMINATE",
            ["automaticRestart"] = false,
            ["provisioningModel"] = "STANDARD",
        };
        if (spec.MaxRunSeconds > 0)
        {
            scheduling["maxRunDuration"] = new JsonObject { ["seconds"] = spec.MaxRunSeconds.ToString(CultureInfo.InvariantCulture) };
            scheduling["instanceTerminationAction"] = "DELETE";
        }

        var body = new JsonObject
        {
            ["name"] = target.InstanceName,
            ["machineType"] = $"zones/{zone}/machineTypes/{spec.MachineType}",
            ["labels"] = new JsonObject { [ComputeInstanceSpec.ManagedLabelKey] = ComputeInstanceSpec.ManagedLabelValue },
            ["guestAccelerators"] = new JsonArray(new JsonObject
            {
                ["acceleratorType"] = $"zones/{zone}/acceleratorTypes/{spec.GpuType}",
                ["acceleratorCount"] = 1,
            }),
            ["scheduling"] = scheduling,
            ["disks"] = new JsonArray(new JsonObject
            {
                ["boot"] = true,
                ["autoDelete"] = true,
                ["initializeParams"] = new JsonObject
                {
                    ["sourceImage"] = $"projects/{CloudGpuOptions.ImageProject}/global/images/family/{spec.ImageFamily}",
                    ["diskSizeGb"] = spec.BootDiskGb.ToString(CultureInfo.InvariantCulture),
                    ["diskType"] = $"zones/{zone}/diskTypes/pd-balanced",
                },
            }),
            ["networkInterfaces"] = new JsonArray(new JsonObject
            {
                ["network"] = "global/networks/default",
                ["accessConfigs"] = new JsonArray(new JsonObject { ["type"] = "ONE_TO_ONE_NAT", ["name"] = "External NAT" }),
            }),
        };
        return body.ToJsonString();
    }

    /// <summary>Creates the VM in <paramref name="target"/>'s zone.</summary>
    /// <returns>The operation name to follow; null if Google sent none.</returns>
    public async Task<string?> InsertInstanceAsync(string accessToken, ComputeTarget target, ComputeInstanceSpec spec, CancellationToken ct)
    {
        var json = BuildInsertBody(target, spec);
        var url = $"{BaseUrl}{target.ProjectId}/zones/{target.Zone}/instances";
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(json, Encoding.UTF8, "application/json"),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await SendAsync(request, ct).ConfigureAwait(false);
        if (response.StatusCode == HttpStatusCode.Conflict)
        {
            await ReadBoundedAsync(response, ct).ConfigureAwait(false);
            throw new CloudGpuException("cloud-gpu-exists", "A VM with this name already exists in that zone.");
        }
        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            // The zone (or its GPU / machine type) doesn't exist: the next zone may be fine.
            var text = await ReadBoundedAsync(response, ct).ConfigureAwait(false);
            _logger.LogWarning("Compute Engine insert answered 404 ({Reason})", ReadReason(text) ?? "unknown");
            throw new CloudGpuException("cloud-gpu-stockout", "This zone doesn't offer the GPU or machine type.");
        }
        if (!response.IsSuccessStatusCode) throw await FailureAsync("insert", response, ct).ConfigureAwait(false);
        return await ReadOperationNameAsync(response, ct).ConfigureAwait(false);
    }

    /// <summary>Deletes the VM (its boot disk goes with it: autoDelete). A VM that is already gone returns null.</summary>
    public async Task<string?> DeleteInstanceAsync(string accessToken, ComputeTarget target, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Delete, InstanceUrl(target));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await SendAsync(request, ct).ConfigureAwait(false);
        if (response.StatusCode == HttpStatusCode.NotFound) return null;
        if (!response.IsSuccessStatusCode) throw await FailureAsync("delete", response, ct).ConfigureAwait(false);
        return await ReadOperationNameAsync(response, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// Looks for an instance named <paramref name="instanceName"/> in every zone of the
    /// project - how the VM is found again after a restart, or when the stored zone is lost.
    /// Prefers one carrying the managed-by=animstudio label. Null when there is none.
    /// </summary>
    public async Task<ComputeFoundInstance?> FindManagedInstanceAsync(string accessToken, string projectId, string instanceName, CancellationToken ct)
    {
        if (!CloudGpuOptions.IsValidProjectId(projectId) || !CloudGpuOptions.IsValidInstanceName(instanceName))
            throw new CloudGpuException("cloud-gpu-config-invalid", "The Cloud GPU project or instance name is not valid.");

        var found = new List<ComputeFoundInstance>();
        string? pageToken = null;
        for (var page = 0; page < 5; page++)
        {
            var url = AggregatedUrl(projectId, instanceName, pageToken);
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
            using var response = await SendAsync(request, ct).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode) throw await FailureAsync("aggregated-list", response, ct).ConfigureAwait(false);

            await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
            found.AddRange(ParseAggregated(document.RootElement, instanceName));
            pageToken = document.RootElement.TryGetProperty("nextPageToken", out var next) && next.ValueKind == JsonValueKind.String
                ? next.GetString()
                : null;
            if (string.IsNullOrEmpty(pageToken) || pageToken.Length > 2048) break;
        }

        return found.FirstOrDefault(f => f.Info.ManagedByApp) ?? found.FirstOrDefault();
    }

    /// <summary>The aggregated-list URL; the name filter is URL-encoded, the page token too.</summary>
    public static string AggregatedUrl(string projectId, string instanceName, string? pageToken = null)
    {
        if (!CloudGpuOptions.IsValidProjectId(projectId) || !CloudGpuOptions.IsValidInstanceName(instanceName))
            throw new CloudGpuException("cloud-gpu-config-invalid", "The Cloud GPU project or instance name is not valid.");
        var url = $"{BaseUrl}{projectId}/aggregated/instances?filter={Uri.EscapeDataString("name=" + instanceName)}&maxResults=50";
        if (!string.IsNullOrEmpty(pageToken)) url += "&pageToken=" + Uri.EscapeDataString(pageToken);
        return url;
    }

    /// <summary>
    /// Instances named exactly <paramref name="instanceName"/> in an aggregated-list answer
    /// (<c>items</c> keyed <c>zones/{zone}</c>). Zones that fail the allowlist are skipped.
    /// </summary>
    public static IReadOnlyList<ComputeFoundInstance> ParseAggregated(JsonElement root, string instanceName)
    {
        var result = new List<ComputeFoundInstance>();
        if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Object) return result;

        foreach (var scope in items.EnumerateObject())
        {
            if (!scope.Name.StartsWith("zones/", StringComparison.Ordinal)) continue;
            if (!scope.Value.TryGetProperty("instances", out var instances) || instances.ValueKind != JsonValueKind.Array) continue;

            foreach (var instance in instances.EnumerateArray())
            {
                var info = ParseInstance(instance);
                if (!string.Equals(info.Name, instanceName, StringComparison.Ordinal)) continue;
                var zone = info.Zone ?? scope.Name["zones/".Length..];
                if (!CloudGpuOptions.IsValidZone(zone)) continue;
                result.Add(new ComputeFoundInstance(zone, info with { Zone = zone }));
            }
        }
        return result;
    }

    /// <summary>
    /// Whether an insert failure means "try the next zone". Capacity: the zone has no free
    /// GPU, is out of resources, or doesn't offer the accelerator or machine type. Quota:
    /// the project limit, which no zone fixes. Anything else is fatal - the search stops
    /// rather than spraying requests.
    /// </summary>
    public static ComputeInsertErrorKind ClassifyInsertError(string? code, string? message)
    {
        var text = (code ?? string.Empty) + " " + (message ?? string.Empty);
        if (Contains(text, "QUOTA_EXCEEDED") || Contains(text, "quotaExceeded") || Contains(text, "Quota '"))
            return ComputeInsertErrorKind.Quota;
        if (IsStockout(text)
            || Contains(text, "ZONE_RESOURCE_POOL_EXHAUSTED_WITH_DETAILS")
            || Contains(text, "does not have enough resources")
            || Contains(text, "currently unavailable")
            || Contains(text, "RESOURCE_NOT_AVAILABLE")
            || ((Contains(text, "acceleratorType") || Contains(text, "acceleratorTypes/") || Contains(text, "machineType"))
                && (Contains(text, "not found") || Contains(text, "does not exist") || Contains(text, "not available"))))
            return ComputeInsertErrorKind.Capacity;
        return ComputeInsertErrorKind.Fatal;

        static bool Contains(string haystack, string needle) => haystack.Contains(needle, StringComparison.OrdinalIgnoreCase);
    }

    public static ComputeInstanceInfo ParseInstance(JsonElement root)
    {
        string? Text(string name) => root.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

        var status = SafeToken(Text("status")) ?? "UNKNOWN";
        var machineType = LastSegment(Text("machineType"));

        string? gpu = null;
        if (root.TryGetProperty("guestAccelerators", out var accelerators) && accelerators.ValueKind == JsonValueKind.Array)
        {
            var parts = new List<string>();
            foreach (var a in accelerators.EnumerateArray())
            {
                var type = a.TryGetProperty("acceleratorType", out var t) ? LastSegment(t.GetString()) : null;
                var count = a.TryGetProperty("acceleratorCount", out var c) && c.TryGetInt32(out var n) ? n : 1;
                if (type is not null) parts.Add($"{count} × {type}");
            }
            if (parts.Count > 0) gpu = string.Join(", ", parts);
        }

        var managed = root.TryGetProperty("labels", out var labels) && labels.ValueKind == JsonValueKind.Object
            && labels.TryGetProperty(ComputeInstanceSpec.ManagedLabelKey, out var by) && by.ValueKind == JsonValueKind.String
            && string.Equals(by.GetString(), ComputeInstanceSpec.ManagedLabelValue, StringComparison.Ordinal);
        var name = Text("name");
        var zone = LastSegment(Text("zone"));

        return new ComputeInstanceInfo(status, machineType, gpu, Timestamp(Text("lastStartTimestamp")), Timestamp(Text("lastStopTimestamp")),
            Timestamp(Text("creationTimestamp")),
            CloudGpuOptions.IsValidInstanceName(name) ? name : null,
            CloudGpuOptions.IsValidZone(zone) ? zone : null,
            managed);
    }

    public static ComputeOperationInfo ParseOperation(JsonElement root, string fallbackName)
    {
        var name = root.TryGetProperty("name", out var n) && n.ValueKind == JsonValueKind.String ? n.GetString() : null;
        var done = root.TryGetProperty("status", out var s) && s.GetString() == "DONE";
        string? code = null;
        string? message = null;
        if (root.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.Object && error.TryGetProperty("errors", out var errors)
            && errors.ValueKind == JsonValueKind.Array && errors.GetArrayLength() > 0)
        {
            code = errors[0].TryGetProperty("code", out var c) && c.ValueKind == JsonValueKind.String ? SafeToken(c.GetString()) ?? "unknown" : "unknown";
            if (errors[0].TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String)
            {
                var text = m.GetString();
                message = text is { Length: > 1024 } ? text[..1024] : text;
            }
        }
        return new ComputeOperationInfo(name is not null && OperationNamePattern().IsMatch(name) ? name : fallbackName, done, code, message);
    }

    private async Task<string?> PostActionAsync(string accessToken, ComputeTarget target, string action, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"{InstanceUrl(target)}/{action}")
        {
            Content = new StringContent(string.Empty, Encoding.UTF8, "application/json"),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await SendAsync(request, ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode) throw await FailureAsync(action, response, ct).ConfigureAwait(false);
        return await ReadOperationNameAsync(response, ct).ConfigureAwait(false);
    }

    private static async Task<string?> ReadOperationNameAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
            var name = document.RootElement.TryGetProperty("name", out var n) ? n.GetString() : null;
            return name is not null && OperationNamePattern().IsMatch(name) ? name : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private async Task<CloudGpuException> FailureAsync(string call, HttpResponseMessage response, CancellationToken ct)
    {
        var text = await ReadBoundedAsync(response, ct).ConfigureAwait(false);
        var reason = ReadReason(text);
        var status = (int)response.StatusCode;
        _logger.LogWarning("Compute Engine {Call} answered {Status} ({Reason})", call, status, reason ?? "unknown");
        return MapFailure(response.StatusCode, text, reason);
    }

    /// <summary>Status plus Google's error body to the message an admin sees. Public for tests.</summary>
    public static CloudGpuException MapFailure(HttpStatusCode status, string? body, string? reason = null)
    {
        var bodyText = body ?? string.Empty;
        switch (ClassifyInsertError(reason, bodyText))
        {
            case ComputeInsertErrorKind.Capacity: return Stockout();
            case ComputeInsertErrorKind.Quota: return Quota();
        }

        return (int)status switch
        {
            401 => new CloudGpuException("cloud-gpu-unauthorized", "Google didn't accept the Cloud GPU access token. Try again; if it keeps happening, connect Google Cloud again."),
            403 => new CloudGpuException("cloud-gpu-forbidden",
                "Google refused: the connected account has no permission on this project, the Compute Engine API isn't enabled, or billing isn't active. Check IAM and Billing in the Google Cloud console."),
            404 => new CloudGpuException("cloud-gpu-not-found", "VM not found — create it first in the Google Cloud console (check the project, zone and instance name)."),
            409 => new CloudGpuException("cloud-gpu-conflict", "The VM is busy with another change. Wait a moment and try again."),
            429 => new CloudGpuException("cloud-gpu-rate-limited", "Google is limiting requests right now. Try again in a minute."),
            >= 500 => new CloudGpuException("cloud-gpu-google-error", "Google Compute Engine had a problem. Try again in a minute."),
            _ => new CloudGpuException("cloud-gpu-failed", "Google refused the request. Check the VM in the Google Cloud console."),
        };
    }

    private static CloudGpuException Stockout() =>
        new("cloud-gpu-stockout", "Google has no free T4 in this zone right now, try later or another zone.");

    private static CloudGpuException Quota() =>
        new("cloud-gpu-quota",
            "Google says the project's GPU quota is used up (QUOTA_EXCEEDED). Another zone won't help: ask for more T4 quota (NVIDIA_T4_GPUS and GPUS_ALL_REGIONS) under IAM & Admin > Quotas.");

    private static bool IsStockout(string? text) =>
        text is not null
        && (text.Contains("ZONE_RESOURCE_POOL_EXHAUSTED", StringComparison.OrdinalIgnoreCase)
            || text.Contains("resourcePoolExhausted", StringComparison.OrdinalIgnoreCase)
            || text.Contains("STOCKOUT", StringComparison.OrdinalIgnoreCase));

    private static async Task<string> ReadBoundedAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            await using var stream = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            using var reader = new StreamReader(stream, Encoding.UTF8);
            var buffer = new char[MaxErrorBodyChars];
            var read = await reader.ReadBlockAsync(buffer.AsMemory(), ct).ConfigureAwait(false);
            return new string(buffer, 0, read);
        }
        catch (Exception ex) when (ex is IOException or HttpRequestException)
        {
            return string.Empty;
        }
    }

    /// <summary>Google's first <c>error.errors[].reason</c>, if it is a plain identifier safe to log.</summary>
    private static string? ReadReason(string body)
    {
        if (string.IsNullOrWhiteSpace(body)) return null;
        try
        {
            using var document = JsonDocument.Parse(body);
            if (document.RootElement.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.Object
                && error.TryGetProperty("errors", out var errors) && errors.ValueKind == JsonValueKind.Array
                && errors.GetArrayLength() > 0 && errors[0].TryGetProperty("reason", out var reason))
            {
                return SafeToken(reason.GetString());
            }
        }
        catch (JsonException)
        {
            // Not JSON; the status says enough.
        }
        return null;
    }

    private async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        try
        {
            return await _http.SendAsync(request, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            _logger.LogWarning("Compute Engine could not be reached: {ErrorType}", ex.GetType().Name);
            throw new CloudGpuException("cloud-gpu-unreachable", "Google Cloud couldn't be reached. Check the server's internet connection and try again.");
        }
    }

    private static string? SafeToken(string? value) =>
        value is { Length: > 0 and <= 64 } && value.All(c => char.IsAsciiLetterOrDigit(c) || c is '_' or '-') ? value : null;

    private static string? LastSegment(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        var last = url[(url.LastIndexOf('/') + 1)..];
        return SafeToken(last);
    }

    private static DateTime? Timestamp(string? value) =>
        DateTimeOffset.TryParse(value, System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.AssumeUniversal, out var parsed)
            ? parsed.UtcDateTime
            : null;

    [GeneratedRegex(@"^[a-z0-9][a-z0-9-]{0,100}\z", RegexOptions.CultureInvariant)]
    private static partial Regex OperationNamePattern();

    public void Dispose() => _http.Dispose();
}
