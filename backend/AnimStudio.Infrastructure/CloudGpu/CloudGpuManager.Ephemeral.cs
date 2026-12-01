using System.Globalization;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.CloudGpu;
using AnimStudio.Domain.CloudGpu;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.CloudGpu;

/// <summary>Where a VM search stands. <see cref="CloudGpuProvisioningStates"/> lists the states.</summary>
/// <param name="CurrentZone">The zone being tried (searching/creating), or the zone the VM landed in (ready).</param>
/// <param name="ZonesTried">Zones asked so far in this search, over all rounds.</param>
/// <param name="Round">1 for the first pass over the zone list, 2 after the first pause, and so on.</param>
/// <param name="NextRoundAt">While waiting between rounds: when the next pass starts.</param>
/// <param name="GiveUpAt">When the search stops if no zone has a free GPU.</param>
public sealed record CloudGpuProvisioningView(
    string State,
    string? CurrentZone,
    int ZonesTried,
    int ZoneCount,
    int Round,
    string? Message,
    DateTime? StartedAt,
    DateTime? FinishedAt,
    DateTime? NextRoundAt,
    DateTime? GiveUpAt);

public static class CloudGpuProvisioningStates
{
    public const string Idle = "idle";
    /// <summary>Looking for a zone (between zones, or pausing before the next round).</summary>
    public const string Searching = "searching";
    /// <summary>An insert (or a start of an existing VM) is in flight in <see cref="CloudGpuProvisioningView.CurrentZone"/>.</summary>
    public const string Creating = "creating";
    public const string Ready = "ready";
    public const string Failed = "failed";
}

/// <summary>
/// The ephemeral lifecycle: the VM exists only while it is used.
/// <para>
/// Start (or <see cref="AcquireAsync"/>) runs one background provisioning job: reuse a VM
/// that already exists (starting it if it is stopped), otherwise insert one zone by zone
/// through <see cref="CloudGpuOptions.CandidateZones"/> until a zone has a free GPU. A full
/// zone moves on to the next; quota, permission and billing errors stop the search. If every
/// zone is full it pauses and tries the list again until <see cref="CloudGpuOptions.ProvisionWaitMinutes"/>.
/// </para>
/// <para>
/// When the VM has been idle long enough, reached the max session, or is found stopped, it is
/// deleted - its boot disk is auto-deleted with it - so nothing bills while idle. Google also
/// deletes it at the max run duration on its own, even if this server is down. Only an
/// instance named <see cref="CloudGpuOptions.InstanceName"/> carrying the managed-by=animstudio
/// label is ever deleted.
/// </para>
/// </summary>
public sealed partial class CloudGpuManager
{
    /// <summary>How long one zone's insert operation is followed before it counts as stuck.</summary>
    private static readonly TimeSpan ZoneOperationWait = TimeSpan.FromMinutes(2);
    /// <summary>Pause after every candidate zone was full, before the list is tried again.</summary>
    private static readonly TimeSpan RoundPause = TimeSpan.FromMinutes(2);
    private static readonly TimeSpan DeleteFollowLimit = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan CleanupTimeout = TimeSpan.FromSeconds(30);

    private readonly CancellationTokenSource _shutdown = new();
    private Task<CloudGpuException?>? _provisionTask;
    private CancellationTokenSource? _provisionCts;
    private string? _liveZone;
    /// <summary>True while <see cref="CloudGpuManager._lastError"/> is the "not created by AnimStudio" warning, which clears once that VM is gone.</summary>
    private bool _errorIsNotManaged;

    private string _pState = CloudGpuProvisioningStates.Idle;
    private string? _pZone;
    private int _pTried;
    private int _pZoneCount;
    private int _pRound;
    private string? _pMessage;
    private DateTime? _pStartedAt;
    private DateTime? _pFinishedAt;
    private DateTime? _pNextRoundAt;
    private DateTime? _pGiveUpAt;

    /// <summary>Whether the configured lifecycle is Ephemeral (create on use, delete when done).</summary>
    public bool IsEphemeral => options.CurrentValue.IsEphemeral;

    /// <summary>True while a provisioning job runs; nothing is auto-deleted or adopted as "external" meanwhile.</summary>
    public bool IsProvisioning
    {
        get { lock (_sync) return _provisionTask is { IsCompleted: false }; }
    }

    /// <summary>
    /// The safety rule for deleting: only the instance named <paramref name="instanceName"/>
    /// that carries the managed-by=animstudio label. A VM the app didn't create is never deleted.
    /// </summary>
    public static bool CanDelete(ComputeInstanceInfo info, string instanceName) =>
        info.ManagedByApp && info.Status != "NOT_FOUND"
        && string.Equals(info.Name, instanceName, StringComparison.Ordinal);

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        await _shutdown.CancelAsync().ConfigureAwait(false);
        await base.StopAsync(cancellationToken).ConfigureAwait(false);
    }

    // ------------------------------------------------------------------ start / acquire

    /// <summary>The page's Start: checks the setup, then starts the background search and returns at once.</summary>
    private async Task BeginEphemeralStartAsync(string userId, CancellationToken ct)
    {
        _ = ComputeInstanceSpec.From(options.CurrentValue); // config errors answer the click
        await using (var scope = scopes.CreateAsyncScope())
            _ = await scope.ServiceProvider.GetRequiredService<CloudGpuConnectionStore>().GetAccessTokenAsync(ct).ConfigureAwait(false);

        bool started;
        lock (_sync)
        {
            started = _provisionTask is not { IsCompleted: false };
            BeginProvisioningLocked(CloudGpuSessionActors.User, userId, "manual");
        }
        logger.LogInformation("Cloud GPU ephemeral start {Outcome} by user {UserId} at {AtUtc}",
            started ? "begun" : "already in progress", userId, Now());
    }

    /// <summary>
    /// For <see cref="AcquireAsync"/>: makes sure a VM is up, creating one if needed, and
    /// waits (bounded by the provisioning wait plus boot time) until it is RUNNING.
    /// </summary>
    private async Task EnsureEphemeralRunningAsync(string reason, CancellationToken ct)
    {
        var o = options.CurrentValue;
        var deadline = Now() + TimeSpan.FromMinutes(o.EffectiveProvisionWaitMinutes) + StartWaitLimit;
        await using var scope = scopes.CreateAsyncScope();
        var sp = scope.ServiceProvider;

        while (true)
        {
            Task<CloudGpuException?>? job = null;
            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var (info, zone) = await ReadEphemeralVmAsync(sp, ct).ConfigureAwait(false);
                if (info.Status != "NOT_FOUND" && !info.ManagedByApp) throw NotManaged(zone);
                if (info.Status == CloudGpuPolicy.Running)
                {
                    await ReconcileEphemeralAsync(sp, info, zone, ct).ConfigureAwait(false);
                    return;
                }

                lock (_sync)
                {
                    if (_provisionTask is { IsCompleted: false } running) job = running;
                    else if (info.Status == "NOT_FOUND" || CloudGpuPolicy.IsStopped(info.Status))
                        job = BeginProvisioningLocked(CloudGpuSessionActors.App, null, reason);
                }
            }
            finally
            {
                _gate.Release();
            }

            if (job is not null)
            {
                var remaining = deadline - Now();
                if (remaining <= TimeSpan.Zero) throw ProvisionTimeout();
                CloudGpuException? failure;
                try
                {
                    failure = await job.WaitAsync(remaining, clock, ct).ConfigureAwait(false);
                }
                catch (TimeoutException)
                {
                    throw ProvisionTimeout();
                }
                if (failure is not null) throw failure;
            }

            if (Now() >= deadline) throw ProvisionTimeout();
            await Task.Delay(PollInterval, clock, ct).ConfigureAwait(false);
        }
    }

    /// <summary>Under <see cref="_sync"/>: returns the running job, or starts one.</summary>
    private Task<CloudGpuException?> BeginProvisioningLocked(string actor, string? userId, string reason)
    {
        if (_provisionTask is { IsCompleted: false } running) return running;

        var o = options.CurrentValue;
        var now = Now();
        _provisionCts?.Dispose();
        _provisionCts = CancellationTokenSource.CreateLinkedTokenSource(_shutdown.Token);
        _pState = CloudGpuProvisioningStates.Searching;
        _pZone = null;
        _pTried = 0;
        _pZoneCount = o.EffectiveCandidateZones.Count;
        _pRound = 0;
        _pMessage = "Looking for an existing VM…";
        _pStartedAt = now;
        _pFinishedAt = null;
        _pNextRoundAt = null;
        _pGiveUpAt = now.AddMinutes(o.EffectiveProvisionWaitMinutes);
        _lastError = null;

        var token = _provisionCts.Token;
        _provisionTask = Task.Run(() => ProvisionJobAsync(actor, userId, reason, token), CancellationToken.None);
        return _provisionTask;
    }

    /// <summary>
    /// The provisioning job. Never throws: returns null when a VM is up (or coming up), or the
    /// failure to report. Its progress is in the provisioning fields the status shows.
    /// </summary>
    private async Task<CloudGpuException?> ProvisionJobAsync(string actor, string? userId, string reason, CancellationToken ct)
    {
        var tried = 0;
        string? inFlightZone = null;
        string? lastFull = null;
        await using var scope = scopes.CreateAsyncScope();
        var sp = scope.ServiceProvider;

        try
        {
            var o = options.CurrentValue;
            var spec = ComputeInstanceSpec.From(o);
            var zones = o.EffectiveCandidateZones;
            DateTime giveUpAt;
            lock (_sync) giveUpAt = _pGiveUpAt ?? Now().AddMinutes(o.EffectiveProvisionWaitMinutes);

            // 1. A VM that already exists is used, not duplicated.
            var existing = await UseExistingAsync(sp, actor, userId, reason, ct).ConfigureAwait(false);
            if (existing is { } done) return done.Failure;

            // 2. Zone by zone, round after round, until one has a free GPU or time runs out.
            for (var round = 1; ; round++)
            {
                foreach (var zone in zones)
                {
                    ct.ThrowIfCancellationRequested();
                    SetProgress(CloudGpuProvisioningStates.Creating, zone, tried, round,
                        lastFull is null ? $"Trying {zone}…" : $"No free T4 in {lastFull}, trying {zone}…", null);

                    var insertedAt = Now();
                    string? operation;
                    await _gate.WaitAsync(ct).ConfigureAwait(false);
                    try
                    {
                        inFlightZone = zone;
                        operation = await CallAsync(sp, (token, target) => compute.InsertInstanceAsync(token, target, spec, ct), ct, zone)
                            .ConfigureAwait(false);
                    }
                    catch (CloudGpuException ex) when (ex.Code == "cloud-gpu-stockout")
                    {
                        inFlightZone = null;
                        tried++;
                        lastFull = zone;
                        logger.LogInformation("Cloud GPU: no free GPU in {Zone} (round {Round}, {Tried} tried)", zone, round, tried);
                        continue;
                    }
                    catch (CloudGpuException ex) when (ex.Code == "cloud-gpu-exists")
                    {
                        // Left by an earlier timed-out insert, say: adopt it if it is ours.
                        tried++;
                        var adopted = await AdoptAsync(sp, zone, actor, userId, reason, tried, insertedAt, ct).ConfigureAwait(false);
                        return adopted;
                    }
                    finally
                    {
                        _gate.Release();
                    }

                    tried++;
                    var result = await WaitForInsertAsync(sp, zone, operation, ct).ConfigureAwait(false);
                    if (result is null)
                    {
                        // Still not done after the wait, and no VM to show for it: stop rather
                        // than risk a second VM in another zone. If it appears later, the sweep
                        // tracks it and deletes it when idle.
                        inFlightZone = null;
                        return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.Failed,
                            new CloudGpuException("cloud-gpu-start-timeout",
                                $"Google hasn't finished creating the VM in {zone} after {(int)(ZoneOperationWait.TotalMinutes * 2)} minutes. Check the Google Cloud console; if it appears, AnimStudio will track it and delete it when idle."),
                            ct).ConfigureAwait(false);
                    }

                    if (result.ErrorCode is null)
                    {
                        inFlightZone = null;
                        await _gate.WaitAsync(ct).ConfigureAwait(false);
                        try
                        {
                            await OpenEphemeralSessionAsync(sp, zone, actor, userId, reason, CloudGpuSessionOutcomes.Created, tried, insertedAt, ct)
                                .ConfigureAwait(false);
                        }
                        finally
                        {
                            _gate.Release();
                        }
                        SetFinished(CloudGpuProvisioningStates.Ready, zone, tried,
                            $"Created in {zone} after trying {tried} zone{(tried == 1 ? "" : "s")}.");
                        logger.LogInformation("Cloud GPU VM created in {Zone} after {Tried} zones by {Actor} (user {UserId}) at {AtUtc}",
                            zone, tried, actor, userId ?? "-", Now());
                        await AuditSystemAsync(sp, "cloud-gpu.create", null,
                            string.Create(CultureInfo.InvariantCulture, $"created in {zone}; {tried} zone(s) tried"), CancellationToken.None).ConfigureAwait(false);
                        return null;
                    }

                    inFlightZone = null;
                    var kind = ComputeEngineClient.ClassifyInsertError(result.ErrorCode, result.ErrorMessage);
                    if (kind == ComputeInsertErrorKind.Capacity)
                    {
                        lastFull = zone;
                        logger.LogInformation("Cloud GPU: {Zone} is full ({Code}); trying the next zone", zone, result.ErrorCode);
                        continue;
                    }

                    logger.LogWarning("Cloud GPU create stopped in {Zone}: {Code}", zone, result.ErrorCode);
                    return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.Failed,
                        ComputeEngineClient.OperationFailure(result.ErrorCode, result.ErrorMessage), ct).ConfigureAwait(false);
                }

                // Every zone was full this round.
                var next = Now() + RoundPause;
                if (next >= giveUpAt)
                {
                    return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.FailedNoCapacity,
                        new CloudGpuException("cloud-gpu-stockout",
                            $"No free T4 in any of the {zones.Count} candidate zones for {o.EffectiveProvisionWaitMinutes} minutes ({tried} attempts). Try again later, or add zones to CloudGpu:CandidateZones."),
                        ct).ConfigureAwait(false);
                }

                lastFull = null;
                SetProgress(CloudGpuProvisioningStates.Searching, null, tried, round,
                    $"No free T4 in any of the {zones.Count} zones. Trying again at {next:HH:mm} UTC.", next);
                await Task.Delay(RoundPause, clock, ct).ConfigureAwait(false);
            }
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            if (inFlightZone is not null) await CleanupInFlightAsync(sp, inFlightZone).ConfigureAwait(false);
            SetFinished(CloudGpuProvisioningStates.Idle, null, tried, "Search cancelled.");
            logger.LogInformation("Cloud GPU VM search cancelled after {Tried} zones at {AtUtc}", tried, Now());
            return new CloudGpuException("cloud-gpu-cancelled", "The GPU machine search was cancelled.");
        }
        catch (CloudGpuException ex)
        {
            if (inFlightZone is not null) await CleanupInFlightAsync(sp, inFlightZone).ConfigureAwait(false);
            logger.LogWarning("Cloud GPU provisioning failed: {Code}", ex.Code);
            return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.Failed, ex, CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            if (inFlightZone is not null) await CleanupInFlightAsync(sp, inFlightZone).ConfigureAwait(false);
            logger.LogError("Cloud GPU provisioning failed unexpectedly: {ErrorType}", ex.GetType().Name);
            return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.Failed,
                new CloudGpuException("cloud-gpu-failed", "Creating the GPU machine failed. See the server log."), CancellationToken.None).ConfigureAwait(false);
        }
    }

    private sealed record ExistingOutcome(CloudGpuException? Failure);

    /// <summary>
    /// Step 1 of the job: if a VM already exists anywhere, use it - running: done; stopped:
    /// start it in its zone, and if that zone has no GPU free now, delete it and fall through
    /// to a fresh search. Null means "nothing usable, search".
    /// </summary>
    private async Task<ExistingOutcome?> UseExistingAsync(IServiceProvider sp, string actor, string? userId, string reason, CancellationToken ct)
    {
        string? operation = null;
        var zone = string.Empty;
        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            lock (_sync) _liveZone = null; // a full search, not a cached zone
            var (info, found) = await ReadEphemeralVmAsync(sp, ct).ConfigureAwait(false);
            if (info.Status == "NOT_FOUND" || found is null) return null;
            zone = found;
            if (!info.ManagedByApp) return new ExistingOutcome(await FailAsync(sp, actor, userId, reason, 0, CloudGpuSessionOutcomes.Failed, NotManaged(zone), ct).ConfigureAwait(false));

            if (CloudGpuPolicy.IsBillingCompute(info.Status))
            {
                await OpenEphemeralSessionAsync(sp, zone, actor, userId, reason, CloudGpuSessionOutcomes.Discovered, 0,
                    info.LastStartTimestamp ?? Now(), ct).ConfigureAwait(false);
                SetFinished(CloudGpuProvisioningStates.Ready, zone, 0, $"Using the VM that already exists in {zone}.");
                return new ExistingOutcome(null);
            }

            if (!CloudGpuPolicy.IsStopped(info.Status))
                return new ExistingOutcome(await FailAsync(sp, actor, userId, reason, 0, CloudGpuSessionOutcomes.Failed,
                    new CloudGpuException("cloud-gpu-stopping", $"The VM in {zone} is {info.Status.ToLowerInvariant()}. Try again in a minute."), ct).ConfigureAwait(false));

            SetProgress(CloudGpuProvisioningStates.Creating, zone, 0, 0, $"Starting the existing VM in {zone}…", null);
            operation = await CallAsync(sp, (token, target) => compute.StartAsync(token, target, ct), ct, zone).ConfigureAwait(false);
            await OpenEphemeralSessionAsync(sp, zone, actor, userId, reason, CloudGpuSessionOutcomes.Discovered, 0, Now(), ct).ConfigureAwait(false);
        }
        catch (CloudGpuException ex) when (ex.Code == "cloud-gpu-stockout")
        {
            await DeleteStuckAsync(sp, zone, ct).ConfigureAwait(false);
            return null;
        }
        finally
        {
            _gate.Release();
        }

        var result = await WaitForInsertAsync(sp, zone, operation, ct).ConfigureAwait(false);
        if (result is { ErrorCode: null })
        {
            SetFinished(CloudGpuProvisioningStates.Ready, zone, 0, $"Started the existing VM in {zone}.");
            return new ExistingOutcome(null);
        }
        if (result is not null && ComputeEngineClient.ClassifyInsertError(result.ErrorCode, result.ErrorMessage) == ComputeInsertErrorKind.Capacity)
        {
            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                await DeleteStuckAsync(sp, zone, ct).ConfigureAwait(false);
            }
            finally
            {
                _gate.Release();
            }
            return null;
        }
        var failure = result is null
            ? new CloudGpuException("cloud-gpu-start-timeout", $"The VM in {zone} didn't start in time. Check the Google Cloud console.")
            : ComputeEngineClient.OperationFailure(result.ErrorCode, result.ErrorMessage);
        await _gate.WaitAsync(CancellationToken.None).ConfigureAwait(false);
        try
        {
            await CloseOpenSessionAsync(sp, CloudGpuSessionActors.Failed, null, CancellationToken.None, CloudGpuSessionOutcomes.Failed).ConfigureAwait(false);
        }
        finally
        {
            _gate.Release();
        }
        return new ExistingOutcome(await FailAsync(sp, actor, userId, reason, 0, null, failure, CancellationToken.None).ConfigureAwait(false));
    }

    /// <summary>Under the gate: a stopped VM that can't start in its zone is deleted so a fresh one can be made elsewhere.</summary>
    private async Task DeleteStuckAsync(IServiceProvider sp, string zone, CancellationToken ct)
    {
        if (!CloudGpuOptions.IsValidZone(zone)) return;
        var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
        if (!CanDelete(info, options.CurrentValue.InstanceName)) return;
        logger.LogInformation("Cloud GPU: the stopped VM in {Zone} has no GPU free to restart; deleting it to create one elsewhere", zone);
        await DeleteCoreAsync(sp, info, zone, CloudGpuSessionActors.AutoIdle, null, ct).ConfigureAwait(false);
    }

    /// <summary>Under the gate: an insert answered "already exists" - use that VM if it is ours.</summary>
    private async Task<CloudGpuException?> AdoptAsync(IServiceProvider sp, string zone, string actor, string? userId, string reason, int tried,
        DateTime insertedAt, CancellationToken ct)
    {
        var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
        if (!info.ManagedByApp)
            return await FailAsync(sp, actor, userId, reason, tried, CloudGpuSessionOutcomes.Failed, NotManaged(zone), ct).ConfigureAwait(false);
        await OpenEphemeralSessionAsync(sp, zone, actor, userId, reason, CloudGpuSessionOutcomes.Discovered, tried,
            info.LastStartTimestamp ?? insertedAt, ct).ConfigureAwait(false);
        SetFinished(CloudGpuProvisioningStates.Ready, zone, tried, $"Using the VM that already exists in {zone}.");
        return null;
    }

    /// <summary>
    /// Follows an insert (or start) operation for up to twice <see cref="ZoneOperationWait"/>.
    /// Null when it hasn't finished and no VM is there yet; a successful result when it
    /// finished, or when it is slow but the VM already exists.
    /// </summary>
    private async Task<ComputeOperationInfo?> WaitForInsertAsync(IServiceProvider sp, string zone, string? operation, CancellationToken ct)
    {
        var until = Now() + ZoneOperationWait;
        var extended = false;
        while (true)
        {
            if (operation is not null)
            {
                var op = await CallAsync(sp, (token, target) => compute.GetOperationAsync(token, target, operation, ct), ct, zone).ConfigureAwait(false);
                if (op.Done) return op;
            }
            else
            {
                var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
                if (info.Status != "NOT_FOUND") return new ComputeOperationInfo("none", true, null);
            }

            if (Now() >= until)
            {
                var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
                if (info.Status != "NOT_FOUND" && info.ManagedByApp) return new ComputeOperationInfo(operation ?? "none", true, null);
                if (extended) return null;
                extended = true;
                until = Now() + ZoneOperationWait;
            }
            await Task.Delay(PollInterval, clock, ct).ConfigureAwait(false);
        }
    }

    /// <summary>A search was cancelled mid-insert: delete what that insert may have made. Best effort, bounded.</summary>
    private async Task CleanupInFlightAsync(IServiceProvider sp, string zone)
    {
        using var timeout = new CancellationTokenSource(CleanupTimeout);
        try
        {
            var info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, timeout.Token), timeout.Token, zone).ConfigureAwait(false);
            if (!CanDelete(info, options.CurrentValue.InstanceName)) return;
            await CallAsync(sp, (token, target) => compute.DeleteInstanceAsync(token, target, timeout.Token), timeout.Token, zone).ConfigureAwait(false);
            logger.LogInformation("Cloud GPU: deleted the VM a cancelled search had started in {Zone}", zone);
        }
        catch (Exception ex)
        {
            // The sweep finds a labelled VM without a session and deletes it once idle.
            logger.LogWarning("Cloud GPU: could not clean up after a cancelled search in {Zone}: {ErrorType}", zone, ex.GetType().Name);
        }
    }

    /// <summary>Records a search that ended without a VM (zero run time) and marks the job failed.</summary>
    private async Task<CloudGpuException> FailAsync(IServiceProvider sp, string actor, string? userId, string reason, int tried,
        string? outcome, CloudGpuException failure, CancellationToken ct)
    {
        SetFinished(CloudGpuProvisioningStates.Failed, null, tried, failure.Message);
        SetError(failure.Message);
        if (outcome is null) return failure;
        try
        {
            var now = Now();
            await sp.GetRequiredService<ICloudGpuRepository>().UpsertSessionAsync(new CloudGpuSession
            {
                Id = "cgs_" + Guid.NewGuid().ToString("N"),
                // Nothing ran, so nothing is billed: start == stop.
                StartedAt = now,
                StoppedAt = now,
                StartedBy = actor,
                StartedByUserId = userId,
                StoppedBy = CloudGpuSessionActors.Failed,
                Reason = reason,
                Outcome = outcome,
                ZonesTried = tried,
            }, CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning("Cloud GPU failed search could not be recorded: {ErrorType}", ex.GetType().Name);
        }
        await AuditSystemAsync(sp, "cloud-gpu.create-failed", null, failure.Code, CancellationToken.None).ConfigureAwait(false);
        return failure;
    }

    /// <summary>Under the gate: the session for a VM that now exists in <paramref name="zone"/>. Reuses an open one.</summary>
    private async Task OpenEphemeralSessionAsync(IServiceProvider sp, string zone, string actor, string? userId, string reason,
        string outcome, int tried, DateTime startedAt, CancellationToken ct)
    {
        var repo = sp.GetRequiredService<ICloudGpuRepository>();
        var now = Now();
        if (startedAt > now || startedAt < now.AddDays(-31)) startedAt = now;
        var open = await repo.GetOpenSessionAsync(ct).ConfigureAwait(false);
        if (open is not null)
        {
            open.Zone = zone;
            open.ZonesTried = Math.Max(open.ZonesTried, tried);
            open.LastActivityAt = now;
        }
        else
        {
            open = new CloudGpuSession
            {
                Id = "cgs_" + Guid.NewGuid().ToString("N"),
                StartedAt = startedAt,
                StartedBy = actor,
                StartedByUserId = userId,
                Reason = reason,
                LastActivityAt = now,
                Zone = zone,
                Outcome = outcome,
                ZonesTried = tried,
            };
        }
        await repo.UpsertSessionAsync(open, ct).ConfigureAwait(false);
        lock (_sync)
        {
            _liveZone = zone;
            _lastActivity = now;
            _lastError = null;
            _lastSeenAt = null;
        }
    }

    // ------------------------------------------------------------------ delete

    /// <summary>The page's "Delete VM now": cancels a search in progress, and deletes the VM if one exists.</summary>
    private async Task DeleteEphemeralAsync(string userId, CancellationToken ct)
    {
        var cancelled = false;
        lock (_sync)
        {
            if (_provisionTask is { IsCompleted: false } && _provisionCts is { } cts)
            {
                cts.Cancel();
                cancelled = true;
            }
        }
        if (cancelled) logger.LogInformation("Cloud GPU VM search cancelled by user {UserId} at {AtUtc}", userId, Now());

        await using var scope = scopes.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            var (info, zone) = await ReadEphemeralVmAsync(sp, ct).ConfigureAwait(false);
            if (info.Status == "NOT_FOUND" || zone is null)
            {
                await CloseOpenSessionAsync(sp, CloudGpuSessionActors.User, userId, ct, CloudGpuSessionOutcomes.Deleted).ConfigureAwait(false);
                if (!cancelled)
                    throw new CloudGpuException("cloud-gpu-not-found", "There is no GPU VM to delete - nothing is billing.");
                return;
            }
            await DeleteCoreAsync(sp, info, zone, CloudGpuSessionActors.User, userId, ct).ConfigureAwait(false);
        }
        finally
        {
            _gate.Release();
        }
    }

    /// <summary>
    /// Under the gate: deletes the VM (the boot disk goes with it) and closes the session.
    /// Refuses a VM without the managed-by label. The delete is followed in the background.
    /// </summary>
    private async Task DeleteCoreAsync(IServiceProvider sp, ComputeInstanceInfo info, string zone, string actor, string? userId, CancellationToken ct)
    {
        if (!CanDelete(info, options.CurrentValue.InstanceName)) throw NotManaged(zone);

        var operation = await CallAsync(sp, (token, target) => compute.DeleteInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
        await CloseOpenSessionAsync(sp, actor, userId, ct, CloudGpuSessionOutcomes.Deleted).ConfigureAwait(false);
        lock (_sync)
        {
            _lastSeenAt = null;
            if (_pState == CloudGpuProvisioningStates.Ready)
            {
                _pState = CloudGpuProvisioningStates.Idle;
                _pMessage = null;
            }
        }
        logger.LogInformation("Cloud GPU VM delete in {Zone} by {Actor} (user {UserId}) at {AtUtc}", zone, actor, userId ?? "-", Now());
        if (operation is not null) _ = FollowDeleteAsync(zone, operation);
    }

    private async Task FollowDeleteAsync(string zone, string operation)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var sp = scope.ServiceProvider;
            var until = Now() + DeleteFollowLimit;
            while (Now() < until && !_shutdown.IsCancellationRequested)
            {
                await Task.Delay(PollInterval, clock, _shutdown.Token).ConfigureAwait(false);
                var op = await CallAsync(sp, (token, target) => compute.GetOperationAsync(token, target, operation, _shutdown.Token), _shutdown.Token, zone)
                    .ConfigureAwait(false);
                if (!op.Done) continue;
                if (op.ErrorCode is not null)
                {
                    SetError($"Google could not delete the VM in {zone} ({op.ErrorCode}). AnimStudio will try again; check the Google Cloud console.");
                    logger.LogWarning("Cloud GPU delete in {Zone} failed: {Code}", zone, op.ErrorCode);
                }
                else
                {
                    lock (_sync)
                    {
                        if (_liveZone == zone) _liveZone = null;
                        _lastSeenAt = null;
                    }
                }
                return;
            }
        }
        catch (OperationCanceledException) when (_shutdown.IsCancellationRequested)
        {
            // Shutting down; the next start's sweep checks again.
        }
        catch (Exception ex)
        {
            logger.LogWarning("Cloud GPU delete in {Zone} could not be followed: {ErrorType}", zone, ex.GetType().Name);
        }
    }

    // ------------------------------------------------------------------ sweep / reconcile

    /// <summary>One ephemeral pass: find the VM, keep the session log true, delete it when idle, too old, or stopped.</summary>
    private async Task SweepEphemeralAsync(IServiceProvider sp, CloudGpuOptions o, CancellationToken ct)
    {
        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            var (info, zone) = await ReadEphemeralVmAsync(sp, ct).ConfigureAwait(false);
            var open = await ReconcileEphemeralAsync(sp, info, zone, ct).ConfigureAwait(false);
            if (info.Status == "NOT_FOUND" || zone is null || !info.ManagedByApp) return;

            var decision = CloudGpuPolicy.EvaluateEphemeral(Input(info.Status, open, o, Now()), IsProvisioning);
            if (decision.Action == CloudGpuAutoStopAction.None) return;

            var actor = decision.Action == CloudGpuAutoStopAction.StopMaxSession ? CloudGpuSessionActors.AutoMax : CloudGpuSessionActors.AutoIdle;
            logger.LogInformation("Cloud GPU auto-delete ({Actor}, {Action}) in {Zone} after {IdleMinutes:F0} idle minutes at {AtUtc}",
                actor, decision.Action, zone, decision.IdleMinutes, Now());
            await DeleteCoreAsync(sp, info, zone, actor, null, ct).ConfigureAwait(false);
            await AuditSystemAsync(sp, "cloud-gpu.auto-delete", info.Status, actor, ct).ConfigureAwait(false);
        }
        finally
        {
            _gate.Release();
        }
    }

    /// <summary>
    /// Under the gate: the VM and where it is. Uses the known zone (memory, then the open
    /// session); without one, searches the whole project by name. A 404 in the known zone
    /// clears it, so the next read searches again.
    /// </summary>
    private async Task<(ComputeInstanceInfo Info, string? Zone)> ReadEphemeralVmAsync(IServiceProvider sp, CancellationToken ct)
    {
        string? zone;
        lock (_sync) zone = _liveZone;
        if (zone is null)
        {
            var open = await sp.GetRequiredService<ICloudGpuRepository>().GetOpenSessionAsync(ct).ConfigureAwait(false);
            if (CloudGpuOptions.IsValidZone(open?.Zone)) zone = open!.Zone;
        }

        ComputeInstanceInfo info;
        if (zone is not null)
        {
            info = await CallAsync(sp, (token, target) => compute.GetInstanceAsync(token, target, ct), ct, zone).ConfigureAwait(false);
            if (info.Status == "NOT_FOUND")
            {
                lock (_sync) if (_liveZone == zone) _liveZone = null;
            }
            else
            {
                info = info with { Zone = zone };
            }
        }
        else
        {
            var name = options.CurrentValue.InstanceName;
            var found = await CallAsync(sp, (token, target) => compute.FindManagedInstanceAsync(token, target.ProjectId, name, ct), ct)
                .ConfigureAwait(false);
            info = found?.Info ?? ComputeInstanceInfo.NotFound;
            zone = found?.Zone;
        }

        lock (_sync)
        {
            _lastSeen = info;
            _lastSeenAt = Now();
            if (info.Status == "NOT_FOUND" || info.ManagedByApp)
            {
                if (info.ManagedByApp) _liveZone = zone;
                if (_errorIsNotManaged) _lastError = null;
                _errorIsNotManaged = false;
            }
            else
            {
                _lastError = NotManaged(zone).Message;
                _errorIsNotManaged = true;
            }
        }
        return (info, info.Status == "NOT_FOUND" ? null : zone);
    }

    /// <summary>
    /// Under the gate: the session log in line with Google. A labelled VM running with no
    /// session (created elsewhere, or by a search the server forgot in a restart) gets an
    /// "external" session so it is deleted like any other; a session whose VM has vanished is
    /// closed as deleted by Google's time limit or by someone outside the app.
    /// </summary>
    private async Task<CloudGpuSession?> ReconcileEphemeralAsync(IServiceProvider sp, ComputeInstanceInfo info, string? zone, CancellationToken ct)
    {
        var repo = sp.GetRequiredService<ICloudGpuRepository>();
        var open = await repo.GetOpenSessionAsync(ct).ConfigureAwait(false);
        var now = Now();
        if (IsProvisioning) return open;

        if (CloudGpuPolicy.IsBillingCompute(info.Status) && info.ManagedByApp && zone is not null)
        {
            if (open is null)
            {
                var started = info.LastStartTimestamp is { } s && s <= now && s > now.AddDays(-31) ? s : now;
                open = new CloudGpuSession
                {
                    Id = "cgs_" + Guid.NewGuid().ToString("N"),
                    StartedAt = started,
                    StartedBy = CloudGpuSessionActors.External,
                    Reason = "found running",
                    Zone = zone,
                    Outcome = CloudGpuSessionOutcomes.Discovered,
                };
                await repo.UpsertSessionAsync(open, ct).ConfigureAwait(false);
                logger.LogWarning("Cloud GPU found a labelled VM running in {Zone} without a session at {AtUtc}; it will be deleted when idle", zone, now);
                await AuditSystemAsync(sp, "cloud-gpu.external-start", null, info.Status, ct).ConfigureAwait(false);
            }
            else if (open.Zone != zone)
            {
                open.Zone = zone;
                await repo.UpsertSessionAsync(open, ct).ConfigureAwait(false);
            }
            return open;
        }

        if (info.Status == "NOT_FOUND" && open is not null && now - open.StartedAt >= StartGrace)
        {
            var actor = CloudGpuPolicy.VanishedActor(open.StartedAt, now, options.CurrentValue.MaxSessionHours);
            await CloseAsync(repo, open, actor, null, ct, outcome: CloudGpuSessionOutcomes.Deleted).ConfigureAwait(false);
            lock (_sync)
            {
                if (_pState == CloudGpuProvisioningStates.Ready)
                {
                    _pState = CloudGpuProvisioningStates.Idle;
                    _pMessage = null;
                }
            }
            logger.LogInformation("Cloud GPU VM vanished ({Actor}) at {AtUtc}", actor, now);
            await AuditSystemAsync(sp, "cloud-gpu.vanished", "exists", actor, ct).ConfigureAwait(false);
            return null;
        }

        return open;
    }

    // ------------------------------------------------------------------ provisioning state

    private void SetProgress(string state, string? zone, int tried, int round, string message, DateTime? nextRoundAt)
    {
        lock (_sync)
        {
            _pState = state;
            _pZone = zone;
            _pTried = tried;
            if (round > 0) _pRound = round;
            _pMessage = message;
            _pNextRoundAt = nextRoundAt;
        }
    }

    private void SetFinished(string state, string? zone, int tried, string message)
    {
        lock (_sync)
        {
            _pState = state;
            _pZone = zone;
            _pTried = tried;
            _pMessage = message;
            _pNextRoundAt = null;
            _pFinishedAt = Now();
        }
    }

    /// <summary>Under <see cref="_sync"/>.</summary>
    private CloudGpuProvisioningView ProvisioningView() =>
        new(_pState, _pZone, _pTried, _pZoneCount, _pRound, _pMessage, _pStartedAt, _pFinishedAt, _pNextRoundAt, _pGiveUpAt);

    private CloudGpuException NotManaged(string? zone) =>
        new("cloud-gpu-not-managed",
            $"A VM named {options.CurrentValue.InstanceName}{(zone is null ? "" : " in " + zone)} exists but wasn't created by AnimStudio (no managed-by=animstudio label), so AnimStudio won't use or delete it. Delete it in the Google Cloud console, or switch CloudGpu:Lifecycle to Persistent.");

    private CloudGpuException ProvisionTimeout() =>
        new("cloud-gpu-start-timeout",
            $"No GPU machine was ready within {options.CurrentValue.EffectiveProvisionWaitMinutes + (int)StartWaitLimit.TotalMinutes} minutes. Check the Cloud GPU page.");
}
