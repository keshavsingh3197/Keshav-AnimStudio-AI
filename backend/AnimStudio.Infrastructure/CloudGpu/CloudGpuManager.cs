using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.CloudGpu;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.CloudGpu;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.CloudGpu;

/// <summary>One finished or running session, for the page.</summary>
public sealed record CloudGpuSessionView(
    string Id, DateTime StartedAt, DateTime? StoppedAt, string StartedBy, string? StoppedBy,
    string? Reason, long RunSeconds, double EstimatedUsd,
    string? Zone = null, string? Outcome = null, int ZonesTried = 0);

/// <summary>Everything the Cloud GPU page shows. All money is an estimate from the configured rates.</summary>
public sealed record CloudGpuStatus(
    bool Enabled,
    bool Connected,
    bool NeedsReconnect,
    string? AccountEmail,
    DateTime? ConnectedAt,
    string VmStatus,
    string? MachineType,
    string? Gpu,
    DateTime? CurrentSessionStartedAt,
    double CurrentSessionMinutes,
    double CurrentSessionUsd,
    double IdleMinutes,
    DateTime? AutoStopAt,
    int ActiveLeases,
    double MonthComputeUsd,
    double MonthDiskUsd,
    double MonthTotalUsd,
    double MonthTotalInr,
    double HourlyRunningUsd,
    double MonthlyStoppedUsd,
    double GpuHourlyUsd,
    double VmHourlyUsd,
    double DiskGb,
    double UsdToInr,
    bool AutoStopEnabled,
    int IdleStopMinutes,
    double MaxSessionHours,
    string ProjectId,
    string Zone,
    string InstanceName,
    string? LastError,
    DateTime? CheckedAt,
    IReadOnlyList<CloudGpuSessionView> RecentSessions,
    string ConsoleUrl,
    string BillingUrl,
    string Lifecycle,
    string? VmZone,
    double IdleMonthlyUsd,
    CloudGpuProvisioningView Provisioning,
    int CandidateZoneCount,
    int ProvisionWaitMinutes);

/// <summary>
/// Held by work that needs the GPU machine. While any lease is held the machine is never
/// stopped automatically; disposing it counts as activity, which restarts the idle clock.
/// </summary>
public sealed class CloudGpuLease : IAsyncDisposable
{
    private readonly CloudGpuManager _manager;
    private int _disposed;

    internal CloudGpuLease(CloudGpuManager manager, long id, string reason, DateTime acquiredAt)
    {
        _manager = manager;
        Id = id;
        Reason = reason;
        AcquiredAt = acquiredAt;
    }

    public long Id { get; }
    public string Reason { get; }
    public DateTime AcquiredAt { get; }

    public ValueTask DisposeAsync() =>
        Interlocked.Exchange(ref _disposed, 1) == 0 ? _manager.ReleaseAsync(Id) : ValueTask.CompletedTask;
}

/// <summary>
/// Controls the one Cloud GPU VM and makes sure it never bills silently.
/// <para>
/// Every minute (when enabled and connected) it reads the VM: a VM found running with no
/// session on record - started from the Google console, say - becomes an "external"
/// session, so it is auto-stopped like any other. A running VM with no lease held is stopped
/// once it has been idle for the configured minutes, or once the session reaches the
/// max-session safety limit. Each start-to-stop is logged in Mongo for the cost estimate.
/// </para>
/// <para>
/// <see cref="AcquireAsync"/> is the hook future GPU work calls: it starts the machine if
/// needed, waits until it is running, and holds it up until the lease is disposed.
/// </para>
/// </summary>
public sealed partial class CloudGpuManager(
    IServiceScopeFactory scopes,
    ComputeEngineClient compute,
    IOptionsMonitor<CloudGpuOptions> options,
    TimeProvider clock,
    ILogger<CloudGpuManager> logger) : BackgroundService
{
    public const string SystemActor = "system:cloud-gpu";

    private static readonly TimeSpan SweepInterval = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan StatusMaxAge = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan StartWaitLimit = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan ManualStartFollow = TimeSpan.FromSeconds(20);
    /// <summary>A session this young is not closed just because the VM still reads TERMINATED - the start may not have registered yet.</summary>
    private static readonly TimeSpan StartGrace = TimeSpan.FromMinutes(3);
    private const int RecentSessions = 20;

    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly ConcurrentDictionary<long, CloudGpuLease> _leases = new();
    private readonly object _sync = new();
    private long _leaseSeq;
    private DateTime? _lastActivity;
    private ComputeInstanceInfo? _lastSeen;
    private DateTime? _lastSeenAt;
    private string? _lastError;

    public int ActiveLeases => _leases.Count;

    // ------------------------------------------------------------------ public API

    /// <summary>
    /// Starts the machine if it isn't running, waits (up to five minutes) until it is, and
    /// keeps it from being stopped automatically until the lease is disposed.
    /// </summary>
    /// <param name="reason">A short label for the session log, e.g. "blender-render".</param>
    public async Task<CloudGpuLease> AcquireAsync(string reason, CancellationToken ct)
    {
        EnsureEnabled();
        var label = SafeReason(reason) ?? "gpu-work";
        var lease = new CloudGpuLease(this, Interlocked.Increment(ref _leaseSeq), label, Now());
        _leases[lease.Id] = lease;
        try
        {
            if (options.CurrentValue.IsEphemeral)
                await EnsureEphemeralRunningAsync(label, ct).ConfigureAwait(false);
            else
                await EnsureRunningAsync(label, ct).ConfigureAwait(false);
            return lease;
        }
        catch
        {
            _leases.TryRemove(lease.Id, out _);
            throw;
        }
    }

    /// <summary>Manual start from the page. Returns once Google has accepted the start (the page polls for RUNNING).</summary>
    public async Task<ComputeInstanceInfo> StartAsync(string userId, CancellationToken ct)
    {
        EnsureEnabled();
        if (options.CurrentValue.IsEphemeral)
        {
            await BeginEphemeralStartAsync(userId, ct).ConfigureAwait(false);
            lock (_sync) return _lastSeen ?? ComputeInstanceInfo.NotFound;
        }

        string? operation;
        await using (var scope = scopes.CreateAsyncScope())
        {
            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var info = await ReadVmAsync(scope.ServiceProvider, ct).ConfigureAwait(false);
                if (info.Status == "NOT_FOUND") throw ComputeEngineClient.MapFailure(System.Net.HttpStatusCode.NotFound, null);
                if (info.Status == "STOPPING")
                    throw new CloudGpuException("cloud-gpu-stopping", "The VM is still stopping. Try again in a minute.");
                if (!CloudGpuPolicy.IsStopped(info.Status))
                {
                    await ReconcileAsync(scope.ServiceProvider, info, ct).ConfigureAwait(false);
                    return info;
                }
                operation = await StartCoreAsync(scope.ServiceProvider, CloudGpuSessionActors.User, userId, "manual", ct).ConfigureAwait(false);
            }
            finally
            {
                _gate.Release();
            }

            if (operation is not null)
                await FollowStartAsync(scope.ServiceProvider, operation, ManualStartFollow, ct).ConfigureAwait(false);
        }
        return _lastSeen ?? ComputeInstanceInfo.NotFound;
    }

    /// <summary>Manual stop. Refuses while work holds the machine unless <paramref name="force"/>.</summary>
    public async Task StopAsync(string userId, bool force, CancellationToken ct)
    {
        if (!force && ActiveLeases > 0)
            throw new CloudGpuException("cloud-gpu-in-use",
                $"GPU work is using the machine right now ({ActiveLeases} running). Stop anyway only if you're sure.");

        if (options.CurrentValue.IsEphemeral)
        {
            await DeleteEphemeralAsync(userId, ct).ConfigureAwait(false);
            return;
        }

        await using var scope = scopes.CreateAsyncScope();
        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            await StopCoreAsync(scope.ServiceProvider, CloudGpuSessionActors.User, userId, ct).ConfigureAwait(false);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<CloudGpuStatus> GetStatusAsync(CancellationToken ct)
    {
        var o = options.CurrentValue;
        await using var scope = scopes.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var connection = await sp.GetRequiredService<CloudGpuConnectionStore>().GetStatusAsync(ct).ConfigureAwait(false);
        var repo = sp.GetRequiredService<ICloudGpuRepository>();

        if (o.Enabled && connection is { Connected: true, NeedsReconnect: false } && IsStale())
        {
            try
            {
                await _gate.WaitAsync(ct).ConfigureAwait(false);
                try
                {
                    if (o.IsEphemeral)
                    {
                        var (info, zone) = await ReadEphemeralVmAsync(sp, ct).ConfigureAwait(false);
                        await ReconcileEphemeralAsync(sp, info, zone, ct).ConfigureAwait(false);
                    }
                    else
                    {
                        var info = await ReadVmAsync(sp, ct).ConfigureAwait(false);
                        await ReconcileAsync(sp, info, ct).ConfigureAwait(false);
                    }
                }
                finally
                {
                    _gate.Release();
                }
            }
            catch (CloudGpuException ex)
            {
                // Shown on the page; the status itself still answers.
                SetError(ex.Message);
            }
        }

        var now = Now();
        var open = await repo.GetOpenSessionAsync(ct).ConfigureAwait(false);
        var recent = await repo.ListRecentSessionsAsync(RecentSessions, ct).ConfigureAwait(false);
        DateTime? diskCreatedAt;
        lock (_sync) diskCreatedAt = _lastSeen?.CreationTimestamp;
        var month = CloudGpuPolicy.MonthToDateFor(
            await repo.ListSessionsSinceAsync(CloudGpuPolicy.MonthStart(now), ct).ConfigureAwait(false), o, now, diskCreatedAt);

        ComputeInstanceInfo? seen;
        DateTime? seenAt;
        string? lastError;
        string? liveZone;
        CloudGpuProvisioningView provisioning;
        lock (_sync)
        {
            seen = _lastSeen;
            seenAt = _lastSeenAt;
            lastError = _lastError;
            liveZone = _liveZone;
            provisioning = ProvisioningView();
        }
        var vmZone = o.IsEphemeral
            ? liveZone ?? seen?.Zone ?? (CloudGpuOptions.IsValidZone(open?.Zone) ? open!.Zone : null)
            : o.Zone;

        var vmStatus = o.Enabled && connection.Connected ? seen?.Status ?? "UNKNOWN" : "UNKNOWN";
        var decision = CloudGpuPolicy.Evaluate(Input(vmStatus, open, o, now));
        var sessionSeconds = open is null ? 0 : Math.Max(0, (now - open.StartedAt).TotalSeconds);
        var hourly = CloudGpuPolicy.HourlyRunningUsd(o);
        var monthlyDisk = CloudGpuPolicy.MonthlyDiskUsd(o);
        var project = CloudGpuOptions.IsValidProjectId(o.ProjectId) ? o.ProjectId : string.Empty;

        return new CloudGpuStatus(
            o.Enabled,
            connection.Connected,
            connection.NeedsReconnect,
            connection.AccountEmail,
            connection.ConnectedAt,
            vmStatus,
            seen?.MachineType,
            seen?.Gpu,
            open?.StartedAt,
            Math.Round(sessionSeconds / 60d, 1),
            Math.Round(CloudGpuPolicy.ComputeUsd(sessionSeconds, o), 4),
            Math.Round(decision.IdleMinutes, 1),
            decision.AutoStopAt,
            ActiveLeases,
            month.ComputeUsd,
            month.DiskUsd,
            Math.Round(month.TotalUsd, 4),
            Math.Round(month.TotalUsd * Math.Max(0, o.UsdToInr), 2),
            Math.Round(hourly, 4),
            Math.Round(monthlyDisk, 4),
            o.GpuHourlyUsd,
            o.VmHourlyUsd,
            o.DiskGb,
            o.UsdToInr,
            o.AutoStopEnabled,
            o.EffectiveIdleStopMinutes,
            o.MaxSessionHours,
            o.ProjectId,
            o.Zone,
            o.InstanceName,
            lastError,
            seenAt,
            [.. recent.Select(View)],
            "https://console.cloud.google.com/compute/instances?project=" + Uri.EscapeDataString(project),
            "https://console.cloud.google.com/billing?project=" + Uri.EscapeDataString(project),
            o.IsEphemeral ? CloudGpuOptions.EphemeralLifecycle : CloudGpuOptions.PersistentLifecycle,
            vmZone,
            Math.Round(CloudGpuPolicy.IdleMonthlyUsd(o), 4),
            provisioning,
            o.EffectiveCandidateZones.Count,
            o.EffectiveProvisionWaitMinutes);
    }

    // ------------------------------------------------------------------ background loop

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(20), clock, stoppingToken).ConfigureAwait(false);
            while (!stoppingToken.IsCancellationRequested)
            {
                await SweepAsync(stoppingToken).ConfigureAwait(false);
                await Task.Delay(SweepInterval, clock, stoppingToken).ConfigureAwait(false);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Shutting down.
        }
    }

    /// <summary>One pass: read the VM, record sessions started or stopped outside the app, stop it if idle. Never throws.</summary>
    private async Task SweepAsync(CancellationToken ct)
    {
        var o = options.CurrentValue;
        if (!o.Enabled) return;

        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var sp = scope.ServiceProvider;
            var connection = await sp.GetRequiredService<CloudGpuConnectionStore>().GetStatusAsync(ct).ConfigureAwait(false);
            if (!connection.Connected || connection.NeedsReconnect) return;

            if (o.IsEphemeral)
            {
                await SweepEphemeralAsync(sp, o, ct).ConfigureAwait(false);
                return;
            }

            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var info = await ReadVmAsync(sp, ct).ConfigureAwait(false);
                var open = await ReconcileAsync(sp, info, ct).ConfigureAwait(false);
                var decision = CloudGpuPolicy.Evaluate(Input(info.Status, open, o, Now()));
                if (decision.Action == CloudGpuAutoStopAction.None) return;

                var actor = decision.Action == CloudGpuAutoStopAction.StopIdle ? CloudGpuSessionActors.AutoIdle : CloudGpuSessionActors.AutoMax;
                logger.LogInformation("Cloud GPU auto-stop ({Actor}) after {IdleMinutes:F0} idle minutes at {AtUtc}", actor, decision.IdleMinutes, Now());
                await StopCoreAsync(sp, actor, null, ct).ConfigureAwait(false);
                await AuditSystemAsync(sp, "cloud-gpu.auto-stop", "RUNNING", actor, ct).ConfigureAwait(false);
            }
            finally
            {
                _gate.Release();
            }
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (CloudGpuException ex)
        {
            SetError(ex.Message);
            logger.LogWarning("Cloud GPU check failed: {Code}", ex.Code);
        }
        catch (Exception ex)
        {
            SetError("The Cloud GPU check failed. See the server log.");
            logger.LogError("Cloud GPU check failed unexpectedly: {ErrorType}", ex.GetType().Name);
        }
    }

    // ------------------------------------------------------------------ internals

    internal async ValueTask ReleaseAsync(long id)
    {
        if (!_leases.TryRemove(id, out _)) return;
        var now = Now();
        lock (_sync) _lastActivity = now;

        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var repo = scope.ServiceProvider.GetRequiredService<ICloudGpuRepository>();
            if (await repo.GetOpenSessionAsync(CancellationToken.None).ConfigureAwait(false) is { } open)
            {
                open.LastActivityAt = now;
                await repo.UpsertSessionAsync(open, CancellationToken.None).ConfigureAwait(false);
            }
        }
        catch (Exception ex)
        {
            // Activity is also kept in memory; losing the stored copy only matters across a restart.
            logger.LogWarning("Cloud GPU activity could not be saved: {ErrorType}", ex.GetType().Name);
        }
    }

    private async Task EnsureRunningAsync(string reason, CancellationToken ct)
    {
        var deadline = Now() + StartWaitLimit;
        string? operation = null;
        var operationDone = false;
        await using var scope = scopes.CreateAsyncScope();
        var sp = scope.ServiceProvider;

        while (true)
        {
            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var info = await ReadVmAsync(sp, ct).ConfigureAwait(false);
                if (info.Status == "NOT_FOUND") throw ComputeEngineClient.MapFailure(System.Net.HttpStatusCode.NotFound, null);
                if (info.Status == CloudGpuPolicy.Running)
                {
                    await ReconcileAsync(sp, info, ct).ConfigureAwait(false);
                    return;
                }
                if (CloudGpuPolicy.IsStopped(info.Status) && operation is null)
                    operation = await StartCoreAsync(sp, CloudGpuSessionActors.App, null, reason, ct).ConfigureAwait(false);
            }
            finally
            {
                _gate.Release();
            }

            if (operation is not null && !operationDone)
                operationDone = await CheckOperationAsync(sp, operation, ct).ConfigureAwait(false);

            if (Now() >= deadline)
                throw new CloudGpuException("cloud-gpu-start-timeout",
                    "The GPU machine didn't reach RUNNING within 5 minutes. Check it in the Google Cloud console.");

            await Task.Delay(PollInterval, clock, ct).ConfigureAwait(false);
        }
    }

    /// <summary>Follows a manual start for a short while so an immediate failure (no T4 free) is reported to the click.</summary>
    private async Task FollowStartAsync(IServiceProvider sp, string operation, TimeSpan limit, CancellationToken ct)
    {
        var until = Now() + limit;
        while (Now() < until)
        {
            if (await CheckOperationAsync(sp, operation, ct).ConfigureAwait(false)) return;
            await Task.Delay(PollInterval, clock, ct).ConfigureAwait(false);
        }
    }

    /// <returns>True when the operation is done (and succeeded).</returns>
    private async Task<bool> CheckOperationAsync(IServiceProvider sp, string operation, CancellationToken ct)
    {
        var op = await CallAsync(sp, (token, target) => compute.GetOperationAsync(token, target, operation, ct), ct).ConfigureAwait(false);
        if (!op.Done) return false;
        if (op.ErrorCode is null) return true;

        var failure = ComputeEngineClient.OperationFailure(op.ErrorCode);
        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            await CloseOpenSessionAsync(sp, CloudGpuSessionActors.Failed, null, ct).ConfigureAwait(false);
        }
        finally
        {
            _gate.Release();
        }
        SetError(failure.Message);
        logger.LogWarning("Cloud GPU start failed: {Code}", op.ErrorCode);
        throw failure;
    }

    /// <summary>Under the gate: issue the start and open a session for it.</summary>
    private async Task<string?> StartCoreAsync(IServiceProvider sp, string actor, string? userId, string reason, CancellationToken ct)
    {
        var operation = await CallAsync(sp, (token, target) => compute.StartAsync(token, target, ct), ct).ConfigureAwait(false);

        var repo = sp.GetRequiredService<ICloudGpuRepository>();
        var now = Now();
        if (await repo.GetOpenSessionAsync(ct).ConfigureAwait(false) is { } stale)
            await CloseAsync(repo, stale, CloudGpuSessionActors.External, null, ct).ConfigureAwait(false);

        await repo.UpsertSessionAsync(new CloudGpuSession
        {
            Id = "cgs_" + Guid.NewGuid().ToString("N"),
            StartedAt = now,
            StartedBy = actor,
            StartedByUserId = userId,
            Reason = reason,
            LastActivityAt = now,
        }, ct).ConfigureAwait(false);

        lock (_sync)
        {
            _lastActivity = now;
            _lastError = null;
            _lastSeenAt = null; // re-read on the next status call
        }
        logger.LogInformation("Cloud GPU start requested by {Actor} (user {UserId}) at {AtUtc}", actor, userId ?? "-", now);
        return operation;
    }

    /// <summary>Under the gate: stop the VM if it is up, and close the open session.</summary>
    private async Task StopCoreAsync(IServiceProvider sp, string actor, string? userId, CancellationToken ct)
    {
        var info = await ReadVmAsync(sp, ct).ConfigureAwait(false);
        if (CloudGpuPolicy.IsBillingCompute(info.Status) || info.Status == "SUSPENDING")
            await CallAsync(sp, (token, target) => compute.StopAsync(token, target, ct), ct).ConfigureAwait(false);

        await CloseOpenSessionAsync(sp, actor, userId, ct).ConfigureAwait(false);
        lock (_sync) _lastSeenAt = null;
        logger.LogInformation("Cloud GPU stop by {Actor} (user {UserId}) at {AtUtc}", actor, userId ?? "-", Now());
    }

    /// <summary>
    /// Under the gate: brings the session log in line with what Google reports. A running VM
    /// with no open session was started elsewhere; a stopped VM with an open session was
    /// stopped elsewhere.
    /// </summary>
    private async Task<CloudGpuSession?> ReconcileAsync(IServiceProvider sp, ComputeInstanceInfo info, CancellationToken ct)
    {
        var repo = sp.GetRequiredService<ICloudGpuRepository>();
        var open = await repo.GetOpenSessionAsync(ct).ConfigureAwait(false);
        var now = Now();

        if (CloudGpuPolicy.IsBillingCompute(info.Status) && open is null)
        {
            var started = info.LastStartTimestamp is { } s && s <= now && s > now.AddDays(-31) ? s : now;
            open = new CloudGpuSession
            {
                Id = "cgs_" + Guid.NewGuid().ToString("N"),
                StartedAt = started,
                StartedBy = CloudGpuSessionActors.External,
                Reason = "started outside AnimStudio",
            };
            await repo.UpsertSessionAsync(open, ct).ConfigureAwait(false);
            logger.LogWarning("Cloud GPU found running without a session (started outside the app) at {AtUtc}; it will be auto-stopped when idle", now);
            await AuditSystemAsync(sp, "cloud-gpu.external-start", null, info.Status, ct).ConfigureAwait(false);
            return open;
        }

        var gone = info.Status == "NOT_FOUND" || CloudGpuPolicy.IsStopped(info.Status);
        if (gone && open is not null && now - open.StartedAt >= StartGrace)
        {
            var stoppedAt = info.LastStopTimestamp is { } t && t > open.StartedAt && t <= now ? t : now;
            await CloseAsync(repo, open, CloudGpuSessionActors.External, null, ct, stoppedAt).ConfigureAwait(false);
            logger.LogInformation("Cloud GPU found stopped outside the app at {AtUtc}", now);
            return null;
        }

        return open;
    }

    private async Task CloseOpenSessionAsync(IServiceProvider sp, string actor, string? userId, CancellationToken ct, string? outcome = null)
    {
        var repo = sp.GetRequiredService<ICloudGpuRepository>();
        if (await repo.GetOpenSessionAsync(ct).ConfigureAwait(false) is { } open)
            await CloseAsync(repo, open, actor, userId, ct, outcome: outcome).ConfigureAwait(false);
    }

    private async Task CloseAsync(ICloudGpuRepository repo, CloudGpuSession session, string actor, string? userId, CancellationToken ct,
        DateTime? at = null, string? outcome = null)
    {
        var stoppedAt = at ?? Now();
        if (stoppedAt < session.StartedAt) stoppedAt = session.StartedAt;
        session.StoppedAt = stoppedAt;
        session.StoppedBy = actor;
        session.StoppedByUserId = userId;
        session.RunSeconds = (long)(stoppedAt - session.StartedAt).TotalSeconds;
        session.EstimatedUsd = Math.Round(CloudGpuPolicy.SessionUsd(session.RunSeconds, options.CurrentValue), 4);
        if (outcome is not null) session.Outcome = outcome;
        await repo.UpsertSessionAsync(session, ct).ConfigureAwait(false);
    }

    private async Task<ComputeInstanceInfo> ReadVmAsync(IServiceProvider sp, CancellationToken ct)
    {
        var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct).ConfigureAwait(false);
        lock (_sync)
        {
            _lastSeen = info;
            _lastSeenAt = Now();
            if (info.Status != "NOT_FOUND") _lastError = null;
            else _lastError = "VM not found — create it first in the Google Cloud console (check the project, zone and instance name).";
        }
        return info;
    }

    /// <summary>One Compute call with a fresh token; a 401 drops the cached token and retries once.</summary>
    private async Task<T> CallAsync<T>(IServiceProvider sp, Func<string, ComputeTarget, Task<T>> call, CancellationToken ct, string? zone = null)
    {
        var target = ComputeTarget.From(options.CurrentValue);
        if (zone is not null)
        {
            if (!CloudGpuOptions.IsValidZone(zone))
                throw new CloudGpuException("cloud-gpu-config-invalid", "The Cloud GPU zone is not valid.");
            target = target with { Zone = zone };
        }
        var store = sp.GetRequiredService<CloudGpuConnectionStore>();
        var token = await store.GetAccessTokenAsync(ct).ConfigureAwait(false);
        try
        {
            return await call(token, target).ConfigureAwait(false);
        }
        catch (CloudGpuException ex) when (ex.Code == "cloud-gpu-unauthorized")
        {
            CloudGpuConnectionStore.ForgetAccessToken();
            token = await store.GetAccessTokenAsync(ct).ConfigureAwait(false);
            return await call(token, target).ConfigureAwait(false);
        }
    }

    private CloudGpuAutoStopInput Input(string vmStatus, CloudGpuSession? open, CloudGpuOptions o, DateTime now)
    {
        DateTime? activity;
        lock (_sync) activity = _lastActivity;
        if (open?.LastActivityAt is { } stored && (activity is null || stored > activity)) activity = stored;

        return new CloudGpuAutoStopInput(vmStatus, open?.StartedAt, activity, ActiveLeases,
            o.AutoStopEnabled, o.EffectiveIdleStopMinutes, o.MaxSessionHours, now);
    }

    private async Task AuditSystemAsync(IServiceProvider sp, string action, string? before, string? after, CancellationToken ct)
    {
        try
        {
            await sp.GetRequiredService<IAdminAuditRepository>().AppendAsync(new AdminAuditEntry
            {
                Action = action,
                Target = options.CurrentValue.InstanceName,
                ActorUserId = SystemActor,
                Before = before,
                After = after,
                AtUtc = Now(),
            }, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError("A Cloud GPU {Action} happened but could not be recorded in the audit trail: {ErrorType}", action, ex.GetType().Name);
        }
    }

    private void EnsureEnabled()
    {
        if (!options.CurrentValue.Enabled)
            throw new CloudGpuException("cloud-gpu-disabled", "Cloud GPU is turned off on this server (CloudGpu:Enabled).");
    }

    private bool IsStale()
    {
        lock (_sync) return _lastSeenAt is not { } at || Now() - at > StatusMaxAge;
    }

    private void SetError(string message)
    {
        lock (_sync) _lastError = message;
    }

    private DateTime Now() => clock.GetUtcNow().UtcDateTime;

    private static CloudGpuSessionView View(CloudGpuSession s) =>
        new(s.Id, s.StartedAt, s.StoppedAt, s.StartedBy, s.StoppedBy, s.Reason, s.RunSeconds, s.EstimatedUsd,
            CloudGpuOptions.IsValidZone(s.Zone) ? s.Zone : null, s.Outcome, s.ZonesTried);

    private static string? SafeReason(string? reason)
    {
        var trimmed = reason?.Trim();
        return trimmed is not null && ReasonPattern().IsMatch(trimmed) ? trimmed : null;
    }

    [GeneratedRegex(@"^[A-Za-z0-9 ._:-]{1,80}\z", RegexOptions.CultureInvariant)]
    private static partial Regex ReasonPattern();
}
