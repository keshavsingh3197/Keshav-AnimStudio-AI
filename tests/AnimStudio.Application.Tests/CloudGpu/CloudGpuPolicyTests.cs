using AnimStudio.Application.CloudGpu;
using AnimStudio.Domain.CloudGpu;
using AnimStudio.Infrastructure.Publishing;

namespace AnimStudio.Application.Tests.CloudGpu;

public sealed class CloudGpuPolicyTests
{
    private static readonly DateTime Now = new(2026, 11, 16, 12, 0, 0, DateTimeKind.Utc);

    private static CloudGpuAutoStopInput Running(
        DateTime? started = null, DateTime? activity = null, int leases = 0, bool autoStop = true,
        int idleMinutes = 15, double maxHours = 4, string status = "RUNNING") =>
        new(status, started ?? Now.AddMinutes(-30), activity, leases, autoStop, idleMinutes, maxHours, Now);

    // ---------------------------------------------------------------- costs

    [Fact]
    public void Default_rates_add_up()
    {
        var o = new CloudGpuOptions();
        // Singapore: T4 $0.37 + n1-standard-4 $0.234; 50 GB balanced disk at $0.11.
        Assert.Equal(0.604, CloudGpuPolicy.HourlyRunningUsd(o), 3);
        Assert.Equal(5.50, CloudGpuPolicy.MonthlyDiskUsd(o), 2);
    }

    [Fact]
    public void Compute_cost_is_run_hours_times_gpu_plus_vm_rate()
    {
        var o = new CloudGpuOptions { GpuHourlyUsd = 0.35, VmHourlyUsd = 0.23 };
        Assert.Equal(0.58, CloudGpuPolicy.ComputeUsd(3600, o), 6);
        Assert.Equal(0.29, CloudGpuPolicy.ComputeUsd(1800, o), 6);
        Assert.Equal(0, CloudGpuPolicy.ComputeUsd(-10, o));
    }

    [Fact]
    public void Month_to_date_counts_only_this_months_part_of_sessions_and_open_sessions_up_to_now()
    {
        var o = new CloudGpuOptions { GpuHourlyUsd = 0.4, VmHourlyUsd = 0.2, DiskGb = 50, DiskMonthlyUsdPerGb = 0.12 };
        var sessions = new[]
        {
            // Started last month, ran 2h into this one.
            new CloudGpuSession { StartedAt = new DateTime(2026, 10, 31, 23, 0, 0, DateTimeKind.Utc), StoppedAt = new DateTime(2026, 11, 1, 2, 0, 0, DateTimeKind.Utc) },
            // 1h this month.
            new CloudGpuSession { StartedAt = Now.AddHours(-5), StoppedAt = Now.AddHours(-4) },
            // Open: 30 min so far.
            new CloudGpuSession { StartedAt = Now.AddMinutes(-30) },
        };

        var month = CloudGpuPolicy.MonthToDate(sessions, o, Now);

        Assert.Equal(3.5, month.RunHours, 4);
        Assert.Equal(3.5 * 0.6, month.ComputeUsd, 4);
        // 15.5 days of a 30-day November.
        Assert.Equal(6.0 * (15.5 / 30), month.DiskUsd, 4);
        Assert.Equal(month.ComputeUsd + month.DiskUsd, month.TotalUsd, 6);
    }

    [Fact]
    public void Disk_bills_even_with_no_sessions()
    {
        var month = CloudGpuPolicy.MonthToDate([], new CloudGpuOptions(), Now);
        Assert.Equal(0, month.ComputeUsd);
        Assert.True(month.DiskUsd > 0);
    }

    [Fact]
    public void A_disk_made_this_month_bills_only_from_then()
    {
        var o = new CloudGpuOptions();
        var monthLength = (CloudGpuPolicy.MonthStart(Now).AddMonths(1) - CloudGpuPolicy.MonthStart(Now)).TotalDays;

        var made = Now.AddDays(-1);
        var month = CloudGpuPolicy.MonthToDate([], o, Now, made);
        Assert.Equal(CloudGpuPolicy.MonthlyDiskUsd(o) / monthLength, month.DiskUsd, 3);

        // Made before this month: the whole month so far, as without a date.
        var old = CloudGpuPolicy.MonthToDate([], o, Now, CloudGpuPolicy.MonthStart(Now).AddDays(-20));
        Assert.Equal(CloudGpuPolicy.MonthToDate([], o, Now).DiskUsd, old.DiskUsd, 6);
    }

    // ---------------------------------------------------------------- auto-stop

    [Fact]
    public void Idle_past_the_limit_stops()
    {
        var d = CloudGpuPolicy.Evaluate(Running(activity: Now.AddMinutes(-16)));
        Assert.Equal(CloudGpuAutoStopAction.StopIdle, d.Action);
        Assert.Equal(16, d.IdleMinutes, 3);
    }

    [Fact]
    public void Idle_under_the_limit_keeps_running_and_says_when_it_will_stop()
    {
        var d = CloudGpuPolicy.Evaluate(Running(activity: Now.AddMinutes(-10)));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Equal(Now.AddMinutes(5), d.AutoStopAt);
    }

    [Fact]
    public void Never_used_machine_is_idle_from_session_start()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddMinutes(-20), activity: null));
        Assert.Equal(CloudGpuAutoStopAction.StopIdle, d.Action);
    }

    [Fact]
    public void Activity_before_the_session_started_does_not_count()
    {
        // Last activity was in a previous session; idle runs from this session's start (5 min ago).
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddMinutes(-5), activity: Now.AddHours(-3)));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Equal(5, d.IdleMinutes, 3);
    }

    [Fact]
    public void A_held_lease_always_prevents_stopping()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-10), activity: Now.AddHours(-9), leases: 1));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Null(d.AutoStopAt);
    }

    [Fact]
    public void Max_session_stops_even_with_auto_stop_off()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-4).AddMinutes(-1), activity: Now.AddMinutes(-1), autoStop: false));
        Assert.Equal(CloudGpuAutoStopAction.StopMaxSession, d.Action);
    }

    [Fact]
    public void Auto_stop_off_and_under_max_session_keeps_running()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-1), activity: null, autoStop: false));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Equal(Now.AddHours(3), d.AutoStopAt);
    }

    [Fact]
    public void Max_session_zero_disables_the_safety_net()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-30), activity: null, autoStop: false, maxHours: 0));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Null(d.AutoStopAt);
    }

    [Fact]
    public void Max_session_wins_over_idle_when_both_are_due()
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-5), activity: Now.AddHours(-2)));
        Assert.Equal(CloudGpuAutoStopAction.StopMaxSession, d.Action);
    }

    [Theory]
    [InlineData("TERMINATED")]
    [InlineData("STOPPING")]
    [InlineData("PROVISIONING")]
    [InlineData("NOT_FOUND")]
    public void Only_a_running_vm_is_stopped(string status)
    {
        var d = CloudGpuPolicy.Evaluate(Running(started: Now.AddHours(-10), status: status));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
    }

    [Fact]
    public void No_session_means_nothing_to_decide()
    {
        var d = CloudGpuPolicy.Evaluate(new CloudGpuAutoStopInput("RUNNING", null, null, 0, true, 15, 4, Now));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
    }

    [Fact]
    public void Out_of_range_idle_minutes_are_clamped()
    {
        // 1 minute is below the 5-minute floor: 3 idle minutes must not stop it.
        var d = CloudGpuPolicy.Evaluate(Running(activity: Now.AddMinutes(-3), idleMinutes: 1));
        Assert.Equal(CloudGpuAutoStopAction.None, d.Action);
        Assert.Equal(Now.AddMinutes(2), d.AutoStopAt);
    }

    // ---------------------------------------------------------------- config allowlist

    [Theory]
    [InlineData("keshav-ecosystem-cloud", true)]
    [InlineData("abc123", true)]
    [InlineData("Keshav-Cloud", false)]
    [InlineData("1project", false)]
    [InlineData("short", false)]
    [InlineData("ends-with-", false)]
    [InlineData("a/../../evil", false)]
    [InlineData("proj?x=1aa", false)]
    [InlineData("keshav-ecosystem-cloud\n", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Project_ids_follow_google_rules(string? value, bool valid) =>
        Assert.Equal(valid, CloudGpuOptions.IsValidProjectId(value));

    [Theory]
    [InlineData("asia-south1-b", true)]
    [InlineData("us-central1-a", true)]
    [InlineData("europe-west10-c", true)]
    [InlineData("europe-west4-a", true)]
    [InlineData("asia-south1", false)]
    [InlineData("asia-south1-b/x", false)]
    [InlineData("ASIA-south1-b", false)]
    [InlineData("asia-south1-b\n", false)]
    public void Zones_follow_google_rules(string value, bool valid) =>
        Assert.Equal(valid, CloudGpuOptions.IsValidZone(value));

    [Theory]
    [InlineData("animstudio-gpu", true)]
    [InlineData("a", true)]
    [InlineData("gpu-", false)]
    [InlineData("-gpu", false)]
    [InlineData("GPU", false)]
    [InlineData("gpu.vm", false)]
    [InlineData("gpu/start", false)]
    public void Instance_names_follow_google_rules(string value, bool valid) =>
        Assert.Equal(valid, CloudGpuOptions.IsValidInstanceName(value));

    [Fact]
    public void Default_target_is_valid()
    {
        var options = new CloudGpuOptions();
        Assert.Equal("asia-southeast1-c", options.Zone);
        Assert.True(options.TryValidateTarget(out var problem));
        Assert.Null(problem);
    }

    [Theory]
    [InlineData(4, false)]
    [InlineData(5, true)]
    [InlineData(240, true)]
    [InlineData(241, false)]
    public void Idle_minutes_range(int minutes, bool valid) =>
        Assert.Equal(valid, CloudGpuOptions.IsValidIdleStopMinutes(minutes));

    // ---------------------------------------------------------------- OAuth state routing

    [Fact]
    public void Cloud_sign_in_state_carries_the_cloud_prefix_and_only_completes_as_cloud()
    {
        var cache = new YouTubeOAuthStateCache(TimeProvider.System);

        var (state, _) = cache.Create("admin-1", "/admin/cloud-gpu", YouTubeOAuthStateCache.CloudKind);
        Assert.StartsWith(YouTubeOAuthStateCache.CloudStatePrefix, state);
        Assert.Equal("cloud.", YouTubeOAuthStateCache.CloudStatePrefix);

        // Handed to the Drive completion (wrong kind): refused, and spent.
        Assert.Null(cache.Take(state, "admin-1", YouTubeOAuthStateCache.DriveKind));
        Assert.Null(cache.Take(state, "admin-1", YouTubeOAuthStateCache.CloudKind));

        var (second, _) = cache.Create("admin-1", "/admin/cloud-gpu", YouTubeOAuthStateCache.CloudKind);
        Assert.Null(cache.Take(second, "someone-else", YouTubeOAuthStateCache.CloudKind));

        var (third, _) = cache.Create("admin-1", "/admin/cloud-gpu", YouTubeOAuthStateCache.CloudKind);
        var taken = cache.Take(third, "admin-1", YouTubeOAuthStateCache.CloudKind);
        Assert.NotNull(taken);
        Assert.Equal("/admin/cloud-gpu", taken!.ReturnPath);
    }

    [Fact]
    public void Other_sign_ins_keep_their_prefixes()
    {
        var cache = new YouTubeOAuthStateCache(TimeProvider.System);
        var (drive, _) = cache.Create("u", "/", YouTubeOAuthStateCache.DriveKind);
        var (channel, _) = cache.Create("u", "/");
        Assert.StartsWith("drive.", drive);
        Assert.False(channel.StartsWith("cloud.", StringComparison.Ordinal) || channel.StartsWith("drive.", StringComparison.Ordinal));
    }
}
