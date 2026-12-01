using System.Net;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.CloudGpu;
using AnimStudio.Domain.CloudGpu;
using AnimStudio.Infrastructure.CloudGpu;
using Microsoft.Extensions.Logging.Abstractions;

namespace AnimStudio.Application.Tests.CloudGpu;

/// <summary>The ephemeral lifecycle: zone list, the insert request, error classification, safe delete, costs, auto-delete.</summary>
public sealed class CloudGpuEphemeralTests
{
    private static readonly DateTime Now = new(2026, 11, 16, 12, 0, 0, DateTimeKind.Utc);
    private static readonly ComputeTarget Target = new("keshav-ecosystem-cloud", "asia-southeast1-c", "animstudio-gpu");
    private const string ProjectUrl = "https://compute.googleapis.com/compute/v1/projects/keshav-ecosystem-cloud";

    private sealed class RecordingHandler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public List<(HttpMethod Method, string Url, string? Body)> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var content = request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken);
            Requests.Add((request.Method, request.RequestUri!.AbsoluteUri, content));
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        }
    }

    private static (ComputeEngineClient Client, RecordingHandler Handler) Client(HttpStatusCode status, string body)
    {
        var handler = new RecordingHandler(status, body);
        return (new ComputeEngineClient(NullLogger<ComputeEngineClient>.Instance, handler), handler);
    }

    private static readonly ComputeInstanceSpec Spec = ComputeInstanceSpec.From(new CloudGpuOptions());

    // ---------------------------------------------------------------- options

    [Fact]
    public void Default_candidate_zones_are_the_24_listed_in_order()
    {
        var zones = new CloudGpuOptions().EffectiveCandidateZones;
        Assert.Equal(24, zones.Count);
        Assert.Equal("asia-southeast1-c", zones[0]);
        Assert.Equal("asia-southeast1-b", zones[1]);
        Assert.Equal("europe-west2-b", zones[^1]);
        Assert.All(zones, z => Assert.True(CloudGpuOptions.IsValidZone(z)));
    }

    [Fact]
    public void Zone_list_drops_invalid_entries_and_repeats()
    {
        var zones = CloudGpuOptions.ParseZones(" us-central1-a, ,evil.com/x,US-EAST1-C,us-central1-a,asia-south1-b/../x;europe-west4-b ");
        Assert.Equal(["us-central1-a", "europe-west4-b"], zones);
    }

    [Fact]
    public void Empty_zone_setting_falls_back_to_the_defaults()
    {
        Assert.Equal(24, new CloudGpuOptions { CandidateZones = "  " }.EffectiveCandidateZones.Count);
        Assert.Empty(CloudGpuOptions.ParseZones(null));
    }

    [Theory]
    [InlineData("Ephemeral", true)]
    [InlineData("ephemeral", true)]
    [InlineData("Persistent", false)]
    [InlineData(" persistent ", false)]
    [InlineData("typo", true)]
    public void Anything_but_persistent_is_ephemeral(string lifecycle, bool ephemeral) =>
        Assert.Equal(ephemeral, new CloudGpuOptions { Lifecycle = lifecycle }.IsEphemeral);

    [Fact]
    public void Default_provisioning_settings_are_valid()
    {
        Assert.True(new CloudGpuOptions().TryValidateProvisioning(out var problem), problem);
        Assert.Equal(CloudGpuOptions.EphemeralLifecycle, new CloudGpuOptions().Lifecycle);
    }

    [Theory]
    [InlineData("MachineType", "n1-standard-4/../x")]
    [InlineData("MachineType", "N1-STANDARD-4")]
    [InlineData("GpuType", "nvidia tesla t4")]
    [InlineData("ImageFamily", "family?x=1")]
    [InlineData("CandidateZones", "not-a-zone,also/bad")]
    public void Unsafe_provisioning_values_are_refused(string field, string value)
    {
        var o = new CloudGpuOptions();
        typeof(CloudGpuOptions).GetProperty(field)!.SetValue(o, value);
        Assert.False(o.TryValidateProvisioning(out var problem));
        Assert.Contains("CloudGpu:", problem);
        Assert.Throws<CloudGpuException>(() => ComputeInstanceSpec.From(o));
    }

    [Theory]
    [InlineData(49, false)]
    [InlineData(50, true)]
    [InlineData(500, true)]
    [InlineData(501, false)]
    public void Boot_disk_must_be_50_to_500_gb(int gb, bool valid) =>
        Assert.Equal(valid, new CloudGpuOptions { BootDiskGb = gb }.TryValidateProvisioning(out _));

    // ---------------------------------------------------------------- insert

    [Fact]
    public async Task Insert_posts_a_labelled_self_deleting_vm_with_no_service_account()
    {
        var (client, handler) = Client(HttpStatusCode.OK, """{"name":"operation-111-insert","status":"RUNNING"}""");

        var op = await client.InsertInstanceAsync("tok", Target, Spec, CancellationToken.None);

        Assert.Equal("operation-111-insert", op);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Post, request.Method);
        Assert.Equal(ProjectUrl + "/zones/asia-southeast1-c/instances", request.Url);

        using var json = JsonDocument.Parse(request.Body!);
        var root = json.RootElement;
        Assert.Equal("animstudio-gpu", root.GetProperty("name").GetString());
        Assert.Equal("zones/asia-southeast1-c/machineTypes/n1-standard-4", root.GetProperty("machineType").GetString());
        Assert.Equal("animstudio", root.GetProperty("labels").GetProperty("managed-by").GetString());

        var gpu = Assert.Single(root.GetProperty("guestAccelerators").EnumerateArray());
        Assert.Equal("zones/asia-southeast1-c/acceleratorTypes/nvidia-tesla-t4", gpu.GetProperty("acceleratorType").GetString());
        Assert.Equal(1, gpu.GetProperty("acceleratorCount").GetInt32());

        var scheduling = root.GetProperty("scheduling");
        Assert.Equal("TERMINATE", scheduling.GetProperty("onHostMaintenance").GetString());
        Assert.False(scheduling.GetProperty("automaticRestart").GetBoolean());
        Assert.Equal("STANDARD", scheduling.GetProperty("provisioningModel").GetString());
        Assert.Equal("DELETE", scheduling.GetProperty("instanceTerminationAction").GetString());
        Assert.Equal("14400", scheduling.GetProperty("maxRunDuration").GetProperty("seconds").GetString()); // 4 h default

        var disk = Assert.Single(root.GetProperty("disks").EnumerateArray());
        Assert.True(disk.GetProperty("boot").GetBoolean());
        Assert.True(disk.GetProperty("autoDelete").GetBoolean());
        var init = disk.GetProperty("initializeParams");
        Assert.Equal("projects/deeplearning-platform-release/global/images/family/common-cu129-ubuntu-2204-nvidia-580",
            init.GetProperty("sourceImage").GetString());
        Assert.Equal("50", init.GetProperty("diskSizeGb").GetString());
        Assert.Equal("zones/asia-southeast1-c/diskTypes/pd-balanced", init.GetProperty("diskType").GetString());

        var nic = Assert.Single(root.GetProperty("networkInterfaces").EnumerateArray());
        Assert.Equal("global/networks/default", nic.GetProperty("network").GetString());
        Assert.Equal("ONE_TO_ONE_NAT", Assert.Single(nic.GetProperty("accessConfigs").EnumerateArray()).GetProperty("type").GetString());

        Assert.False(root.TryGetProperty("serviceAccounts", out _));
        Assert.False(root.TryGetProperty("tags", out _));
        Assert.DoesNotContain("tok", request.Url);
    }

    [Fact]
    public void Without_a_max_session_google_is_not_asked_to_delete()
    {
        var spec = ComputeInstanceSpec.From(new CloudGpuOptions { MaxSessionHours = 0 });
        Assert.Equal(0, spec.MaxRunSeconds);
        using var json = JsonDocument.Parse(ComputeEngineClient.BuildInsertBody(Target, spec));
        var scheduling = json.RootElement.GetProperty("scheduling");
        Assert.False(scheduling.TryGetProperty("maxRunDuration", out _));
        Assert.False(scheduling.TryGetProperty("instanceTerminationAction", out _));
    }

    [Fact]
    public async Task Insert_with_an_unsafe_zone_never_reaches_the_network()
    {
        var (client, handler) = Client(HttpStatusCode.OK, "{}");
        await Assert.ThrowsAsync<CloudGpuException>(() =>
            client.InsertInstanceAsync("t", Target with { Zone = "asia-south1-b/../../x" }, Spec, CancellationToken.None));
        Assert.Empty(handler.Requests);
    }

    [Theory]
    [InlineData(HttpStatusCode.Conflict, """{"error":{"errors":[{"reason":"alreadyExists"}]}}""", "cloud-gpu-exists")]
    [InlineData(HttpStatusCode.NotFound, """{"error":{"errors":[{"reason":"notFound"}]}}""", "cloud-gpu-stockout")]
    [InlineData(HttpStatusCode.Forbidden, """{"error":{"errors":[{"reason":"quotaExceeded","message":"Quota 'NVIDIA_T4_GPUS' exceeded."}]}}""", "cloud-gpu-quota")]
    [InlineData(HttpStatusCode.Forbidden, """{"error":{"errors":[{"reason":"forbidden"}]}}""", "cloud-gpu-forbidden")]
    [InlineData(HttpStatusCode.BadRequest, """{"error":{"message":"Invalid value for field 'resource.guestAccelerators[0].acceleratorType': 'zones/x/acceleratorTypes/nvidia-tesla-t4'. Accelerator type 'nvidia-tesla-t4' does not exist in zone x.","errors":[{"reason":"invalid"}]}}""", "cloud-gpu-stockout")]
    [InlineData(HttpStatusCode.BadRequest, """{"error":{"errors":[{"reason":"ZONE_RESOURCE_POOL_EXHAUSTED"}]}}""", "cloud-gpu-stockout")]
    public async Task Insert_http_errors_map_to_next_zone_or_stop(HttpStatusCode status, string body, string code)
    {
        var (client, _) = Client(status, body);
        var ex = await Assert.ThrowsAsync<CloudGpuException>(() => client.InsertInstanceAsync("t", Target, Spec, CancellationToken.None));
        Assert.Equal(code, ex.Code);
    }

    [Theory]
    [InlineData("ZONE_RESOURCE_POOL_EXHAUSTED", null, ComputeInsertErrorKind.Capacity)]
    [InlineData("ZONE_RESOURCE_POOL_EXHAUSTED_WITH_DETAILS", "x", ComputeInsertErrorKind.Capacity)]
    [InlineData("resourcePoolExhausted", null, ComputeInsertErrorKind.Capacity)]
    [InlineData("RESOURCE_NOT_FOUND", "The zone 'projects/p/zones/x' does not have enough resources available to fulfill the request.", ComputeInsertErrorKind.Capacity)]
    [InlineData("UNSUPPORTED_OPERATION", "The resource is currently unavailable in this zone.", ComputeInsertErrorKind.Capacity)]
    [InlineData("RESOURCE_NOT_FOUND", "The resource 'projects/p/zones/x/acceleratorTypes/nvidia-tesla-t4' was not found", ComputeInsertErrorKind.Capacity)]
    [InlineData("QUOTA_EXCEEDED", "Quota 'GPUS_ALL_REGIONS' exceeded. Limit: 0.0 globally.", ComputeInsertErrorKind.Quota)]
    [InlineData("quotaExceeded", null, ComputeInsertErrorKind.Quota)]
    [InlineData("PERMISSION_DENIED", "Required 'compute.instances.create' permission", ComputeInsertErrorKind.Fatal)]
    [InlineData("BILLING_DISABLED", "Billing is disabled", ComputeInsertErrorKind.Fatal)]
    [InlineData(null, null, ComputeInsertErrorKind.Fatal)]
    public void Capacity_errors_try_the_next_zone_others_stop(string? code, string? message, ComputeInsertErrorKind kind) =>
        Assert.Equal(kind, ComputeEngineClient.ClassifyInsertError(code, message));

    [Fact]
    public async Task Failed_insert_operation_keeps_the_message_for_classification()
    {
        var (client, _) = Client(HttpStatusCode.OK,
            """{"name":"operation-9","status":"DONE","error":{"errors":[{"code":"RESOURCE_NOT_FOUND","message":"The zone does not have enough resources available."}]}}""");
        var op = await client.GetOperationAsync("t", Target, "operation-9", CancellationToken.None);
        Assert.Equal("RESOURCE_NOT_FOUND", op.ErrorCode);
        Assert.Equal(ComputeInsertErrorKind.Capacity, ComputeEngineClient.ClassifyInsertError(op.ErrorCode, op.ErrorMessage));
        Assert.Equal("cloud-gpu-stockout", ComputeEngineClient.OperationFailure(op.ErrorCode, op.ErrorMessage).Code);
        Assert.Equal("cloud-gpu-quota", ComputeEngineClient.OperationFailure("QUOTA_EXCEEDED").Code);
    }

    // ---------------------------------------------------------------- delete & find

    [Fact]
    public async Task Delete_sends_delete_to_the_instance_and_a_missing_vm_is_fine()
    {
        var (client, handler) = Client(HttpStatusCode.OK, """{"name":"operation-del-1","status":"RUNNING"}""");
        Assert.Equal("operation-del-1", await client.DeleteInstanceAsync("t", Target, CancellationToken.None));
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Delete, request.Method);
        Assert.Equal(ProjectUrl + "/zones/asia-southeast1-c/instances/animstudio-gpu", request.Url);

        var (gone, _) = Client(HttpStatusCode.NotFound, """{"error":{"errors":[{"reason":"notFound"}]}}""");
        Assert.Null(await gone.DeleteInstanceAsync("t", Target, CancellationToken.None));
    }

    private static ComputeInstanceInfo Instance(bool label, string name = "animstudio-gpu", string status = "RUNNING") =>
        new(status, "n1-standard-4", "1 × nvidia-tesla-t4", null, null, null, name, "asia-southeast1-c", label);

    [Fact]
    public void Only_the_named_vm_with_the_managed_label_may_be_deleted()
    {
        Assert.True(CloudGpuManager.CanDelete(Instance(label: true), "animstudio-gpu"));
        Assert.False(CloudGpuManager.CanDelete(Instance(label: false), "animstudio-gpu"));
        Assert.False(CloudGpuManager.CanDelete(Instance(label: true, name: "someone-elses-vm"), "animstudio-gpu"));
        Assert.False(CloudGpuManager.CanDelete(ComputeInstanceInfo.NotFound, "animstudio-gpu"));
    }

    [Fact]
    public void Labels_are_read_from_the_instance()
    {
        using var labelled = JsonDocument.Parse("""{"name":"animstudio-gpu","status":"RUNNING","zone":"https://x/zones/us-central1-a","labels":{"managed-by":"animstudio"}}""");
        var info = ComputeEngineClient.ParseInstance(labelled.RootElement);
        Assert.True(info.ManagedByApp);
        Assert.Equal("us-central1-a", info.Zone);
        Assert.Equal("animstudio-gpu", info.Name);

        using var other = JsonDocument.Parse("""{"name":"animstudio-gpu","status":"RUNNING","labels":{"managed-by":"someone"}}""");
        Assert.False(ComputeEngineClient.ParseInstance(other.RootElement).ManagedByApp);
        using var none = JsonDocument.Parse("""{"name":"animstudio-gpu","status":"RUNNING"}""");
        Assert.False(ComputeEngineClient.ParseInstance(none.RootElement).ManagedByApp);
    }

    [Fact]
    public void Aggregated_url_encodes_the_name_filter()
    {
        Assert.Equal(ProjectUrl + "/aggregated/instances?filter=name%3Danimstudio-gpu&maxResults=50",
            ComputeEngineClient.AggregatedUrl("keshav-ecosystem-cloud", "animstudio-gpu"));
        Assert.EndsWith("&pageToken=a%2Bb%2F%3D",
            ComputeEngineClient.AggregatedUrl("keshav-ecosystem-cloud", "animstudio-gpu", "a+b/="));
        Assert.Throws<CloudGpuException>(() => ComputeEngineClient.AggregatedUrl("keshav-ecosystem-cloud", "x&filter=y"));
    }

    [Fact]
    public async Task Find_returns_the_zone_of_the_managed_vm_from_the_aggregated_list()
    {
        const string json = """
        {
          "items": {
            "zones/asia-southeast1-c": { "warning": { "code": "NO_RESULTS_ON_PAGE" } },
            "zones/us-east1-c": { "instances": [
              { "name": "animstudio-gpu-old", "status": "RUNNING", "zone": "https://www.googleapis.com/compute/v1/projects/p/zones/us-east1-c" }
            ] },
            "zones/us-central1-b": { "instances": [
              { "name": "animstudio-gpu", "status": "STAGING", "zone": "https://www.googleapis.com/compute/v1/projects/p/zones/us-central1-b",
                "labels": { "managed-by": "animstudio" }, "creationTimestamp": "2026-11-30T01:02:03.000-08:00" }
            ] },
            "regions/x": { "instances": [ { "name": "animstudio-gpu", "status": "RUNNING" } ] }
          }
        }
        """;
        var (client, handler) = Client(HttpStatusCode.OK, json);

        var found = await client.FindManagedInstanceAsync("t", "keshav-ecosystem-cloud", "animstudio-gpu", CancellationToken.None);

        Assert.NotNull(found);
        Assert.Equal("us-central1-b", found.Zone);
        Assert.Equal("STAGING", found.Info.Status);
        Assert.True(found.Info.ManagedByApp);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Get, request.Method);
        Assert.Contains("/aggregated/instances?filter=name%3Danimstudio-gpu", request.Url);
    }

    [Fact]
    public async Task Find_with_no_match_is_null()
    {
        var (client, _) = Client(HttpStatusCode.OK, """{"items":{"zones/us-central1-a":{"warning":{"code":"NO_RESULTS_ON_PAGE"}}}}""");
        Assert.Null(await client.FindManagedInstanceAsync("t", "keshav-ecosystem-cloud", "animstudio-gpu", CancellationToken.None));
    }

    [Fact]
    public void Find_prefers_the_labelled_vm_when_a_name_is_in_two_zones()
    {
        using var json = JsonDocument.Parse("""
        {"items":{
          "zones/asia-south1-a":{"instances":[{"name":"animstudio-gpu","status":"TERMINATED"}]},
          "zones/europe-west4-b":{"instances":[{"name":"animstudio-gpu","status":"RUNNING","labels":{"managed-by":"animstudio"}}]}
        }}
        """);
        var all = ComputeEngineClient.ParseAggregated(json.RootElement, "animstudio-gpu");
        Assert.Equal(2, all.Count);
        Assert.Equal("europe-west4-b", all.Single(f => f.Info.ManagedByApp).Zone);
    }

    // ---------------------------------------------------------------- costs

    [Fact]
    public void Ephemeral_idle_costs_nothing_persistent_idle_is_the_disk()
    {
        Assert.Equal(0, CloudGpuPolicy.IdleMonthlyUsd(new CloudGpuOptions()));
        Assert.Equal(5.50, CloudGpuPolicy.IdleMonthlyUsd(new CloudGpuOptions { Lifecycle = "Persistent" }), 2);
    }

    [Fact]
    public void Ephemeral_disk_bills_only_for_session_hours()
    {
        var o = new CloudGpuOptions { DiskGb = 50, DiskMonthlyUsdPerGb = 0.11 };
        // 50 GB × $0.11 × 2 h / 730 h.
        Assert.Equal(5.5 * 2 / 730, CloudGpuPolicy.EphemeralDiskUsd(7200, o), 8);
        Assert.Equal(0, CloudGpuPolicy.EphemeralDiskUsd(-5, o));
        Assert.Equal(CloudGpuPolicy.ComputeUsd(7200, o) + 5.5 * 2 / 730, CloudGpuPolicy.SessionUsd(7200, o), 8);
        Assert.Equal(CloudGpuPolicy.ComputeUsd(7200, o), CloudGpuPolicy.SessionUsd(7200, new CloudGpuOptions { Lifecycle = "Persistent" }), 8);
    }

    [Fact]
    public void Ephemeral_month_to_date_is_compute_plus_disk_per_session_and_nothing_between()
    {
        var o = new CloudGpuOptions { GpuHourlyUsd = 0.4, VmHourlyUsd = 0.2, DiskGb = 50, DiskMonthlyUsdPerGb = 0.12 };
        var sessions = new[]
        {
            // Started last month: only the 2 h in November count.
            new CloudGpuSession { StartedAt = new DateTime(2026, 10, 31, 23, 0, 0, DateTimeKind.Utc), StoppedAt = new DateTime(2026, 11, 1, 2, 0, 0, DateTimeKind.Utc) },
            new CloudGpuSession { StartedAt = Now.AddHours(-5), StoppedAt = Now.AddHours(-4) },
            // A failed search: start == stop, costs nothing.
            new CloudGpuSession { StartedAt = Now.AddHours(-3), StoppedAt = Now.AddHours(-3), Outcome = CloudGpuSessionOutcomes.FailedNoCapacity },
            // Open: 30 min so far.
            new CloudGpuSession { StartedAt = Now.AddMinutes(-30) },
        };

        var month = CloudGpuPolicy.MonthToDateFor(sessions, o, Now);

        Assert.Equal(3.5, month.RunHours, 4);
        Assert.Equal(3.5 * 0.6, month.ComputeUsd, 4);
        Assert.Equal(50 * 0.12 * 3.5 / 730, month.DiskUsd, 4);

        var idle = CloudGpuPolicy.MonthToDateFor([], o, Now);
        Assert.Equal(0, idle.TotalUsd);
    }

    [Fact]
    public void Persistent_month_to_date_keeps_billing_the_disk_all_month()
    {
        var o = new CloudGpuOptions { Lifecycle = "Persistent" };
        Assert.Equal(CloudGpuPolicy.MonthToDate([], o, Now).DiskUsd, CloudGpuPolicy.MonthToDateFor([], o, Now).DiskUsd, 8);
        Assert.True(CloudGpuPolicy.MonthToDateFor([], o, Now).DiskUsd > 0);
    }

    [Fact]
    public void Max_run_seconds_follows_max_session_hours()
    {
        Assert.Equal(14400, CloudGpuPolicy.MaxRunSeconds(new CloudGpuOptions()));
        Assert.Equal(5400, CloudGpuPolicy.MaxRunSeconds(new CloudGpuOptions { MaxSessionHours = 1.5 }));
        Assert.Equal(0, CloudGpuPolicy.MaxRunSeconds(new CloudGpuOptions { MaxSessionHours = 0 }));
    }

    // ---------------------------------------------------------------- auto-delete

    private static CloudGpuAutoStopInput Input(string status = "RUNNING", DateTime? started = null, DateTime? activity = null, int leases = 0) =>
        new(status, started ?? Now.AddMinutes(-30), activity, leases, true, 15, 4, Now);

    [Fact]
    public void Idle_vm_is_deleted()
    {
        var d = CloudGpuPolicy.EvaluateEphemeral(Input(activity: Now.AddMinutes(-20)), provisioning: false);
        Assert.Equal(CloudGpuAutoStopAction.StopIdle, d.Action);
    }

    [Fact]
    public void Vm_past_max_session_is_deleted()
    {
        var d = CloudGpuPolicy.EvaluateEphemeral(Input(started: Now.AddHours(-4).AddMinutes(-1), activity: Now.AddMinutes(-1)), provisioning: false);
        Assert.Equal(CloudGpuAutoStopAction.StopMaxSession, d.Action);
    }

    [Fact]
    public void Busy_or_fresh_vm_is_kept()
    {
        Assert.Equal(CloudGpuAutoStopAction.None, CloudGpuPolicy.EvaluateEphemeral(Input(activity: Now.AddMinutes(-5)), false).Action);
        Assert.Equal(CloudGpuAutoStopAction.None, CloudGpuPolicy.EvaluateEphemeral(Input(activity: Now.AddMinutes(-60), leases: 1), false).Action);
    }

    [Theory]
    [InlineData("TERMINATED")]
    [InlineData("STOPPED")]
    [InlineData("SUSPENDED")]
    public void Stopped_vm_with_nothing_holding_it_is_deleted_at_once(string status)
    {
        Assert.Equal(CloudGpuAutoStopAction.DeleteStopped, CloudGpuPolicy.EvaluateEphemeral(Input(status), false).Action);
        // ...but not while GPU work holds it (it is about to be started) or a search is running.
        Assert.Equal(CloudGpuAutoStopAction.None, CloudGpuPolicy.EvaluateEphemeral(Input(status, leases: 1), false).Action);
        Assert.Equal(CloudGpuAutoStopAction.None, CloudGpuPolicy.EvaluateEphemeral(Input(status), true).Action);
    }

    [Fact]
    public void Nothing_is_deleted_while_a_vm_is_being_created()
    {
        var d = CloudGpuPolicy.EvaluateEphemeral(Input(started: Now.AddHours(-10)), provisioning: true);
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
    }

    [Theory]
    [InlineData(239, 4, CloudGpuSessionActors.GoogleLimit)] // within the slack: Google's max run duration
    [InlineData(241, 4, CloudGpuSessionActors.GoogleLimit)]
    [InlineData(60, 4, CloudGpuSessionActors.External)]
    [InlineData(600, 0, CloudGpuSessionActors.External)] // no limit set: someone else deleted it
    public void A_vanished_vm_is_blamed_on_google_only_at_the_limit(int minutesRun, double maxHours, string actor) =>
        Assert.Equal(actor, CloudGpuPolicy.VanishedActor(Now.AddMinutes(-minutesRun), Now, maxHours));
}
