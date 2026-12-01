using System.Globalization;
using AnimStudio.Api.Common;
using AnimStudio.Api.Security;
using AnimStudio.Application.Admin;
using AnimStudio.Application.CloudGpu;
using AnimStudio.Application.Security;
using AnimStudio.Infrastructure.CloudGpu;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Cloud GPU: start and stop the one Google Compute Engine render machine, see what it is
/// costing, and connect the Google sign-in that controls it. Admin only; every change is in
/// the audit trail and logged as a security event (time, user id, action, source address).
/// <para>
/// Google returns to the app's existing <c>/youtube/callback</c> page, which recognises the
/// <c>cloud.</c> state prefix and posts the code to <c>oauth/complete</c> here.
/// </para>
/// </summary>
[ApiController]
[Route("api/admin/cloud-gpu")]
[Authorize(Policy = AdminAccess.Policy)]
public sealed class AdminCloudGpuController(
    CloudGpuManager manager,
    CloudGpuConnectionStore connection,
    WebSettingsService settings,
    AdminAuditService audit,
    ICurrentUser currentUser,
    TimeProvider clock,
    ILogger<AdminCloudGpuController> logger) : ControllerBase
{
    [HttpGet("status")]
    public async Task<ActionResult<ApiResponse<CloudGpuStatus>>> Status(CancellationToken ct) =>
        Ok(ApiResponse<CloudGpuStatus>.Ok(await manager.GetStatusAsync(ct)));

    [HttpPost("start")]
    public async Task<ActionResult<ApiResponse<CloudGpuStatus>>> Start(CancellationToken ct)
    {
        try
        {
            await manager.StartAsync(currentUser.UserId, ct);
            await Record("cloud-gpu.start", null, manager.IsEphemeral ? "create requested" : "start requested", ct);
            return Ok(ApiResponse<CloudGpuStatus>.Ok(await manager.GetStatusAsync(ct)));
        }
        catch (CloudGpuException ex)
        {
            return Failure<CloudGpuStatus>("cloud-gpu.start", ex);
        }
    }

    [HttpPost("stop")]
    public async Task<ActionResult<ApiResponse<CloudGpuStatus>>> Stop([FromBody] CloudGpuStopRequest? request, CancellationToken ct)
    {
        var force = request?.Force == true;
        try
        {
            await manager.StopAsync(currentUser.UserId, force, ct);
            var what = manager.IsEphemeral ? "delete" : "stop";
            await Record("cloud-gpu.stop", null, force ? $"{what} requested (forced)" : $"{what} requested", ct);
            return Ok(ApiResponse<CloudGpuStatus>.Ok(await manager.GetStatusAsync(ct)));
        }
        catch (CloudGpuException ex)
        {
            return Failure<CloudGpuStatus>("cloud-gpu.stop", ex);
        }
    }

    /// <summary>
    /// Ephemeral lifecycle: delete the VM now (its disk goes with it), or cancel a search for
    /// a zone that is still running. Refused while GPU work holds the machine unless forced,
    /// and for any VM without the managed-by=animstudio label.
    /// </summary>
    [HttpPost("delete")]
    public async Task<ActionResult<ApiResponse<CloudGpuStatus>>> Delete([FromBody] CloudGpuStopRequest? request, CancellationToken ct)
    {
        var force = request?.Force == true;
        if (!manager.IsEphemeral)
        {
            const string msg = "Deleting the VM from here is only for the Ephemeral lifecycle. Use Stop, or delete it in the Google Cloud console.";
            LogSecurityEvent("cloud-gpu.delete", "refused:persistent");
            return Conflict(ApiResponse<CloudGpuStatus>.Fail(msg, new ApiError("cloud-gpu-persistent", msg)));
        }
        try
        {
            await manager.StopAsync(currentUser.UserId, force, ct);
            await Record("cloud-gpu.delete", null, force ? "delete requested (forced)" : "delete requested", ct);
            return Ok(ApiResponse<CloudGpuStatus>.Ok(await manager.GetStatusAsync(ct)));
        }
        catch (CloudGpuException ex)
        {
            return Failure<CloudGpuStatus>("cloud-gpu.delete", ex);
        }
    }

    [HttpPost("oauth/start")]
    public ActionResult<ApiResponse<CloudGpuConnectStartResponse>> StartConnect()
    {
        try
        {
            var url = connection.BeginConnect(currentUser.UserId, ResolveLoopbackCallbackUri());
            return Ok(ApiResponse<CloudGpuConnectStartResponse>.Ok(new CloudGpuConnectStartResponse(url)));
        }
        catch (YouTubePublishException ex)
        {
            return OAuthFailure<CloudGpuConnectStartResponse>("cloud-gpu.connect", ex);
        }
    }

    [HttpPost("oauth/complete")]
    public async Task<ActionResult<ApiResponse<CloudGpuConnectCompleteResponse>>> CompleteConnect(
        [FromBody] YouTubeConnectCompleteRequest? request, CancellationToken ct)
    {
        try
        {
            var (status, returnPath) = await connection.CompleteConnectAsync(currentUser.UserId, request?.Code, request?.State, ct);
            await Record("cloud-gpu.connect", null, "connected", ct);
            return Ok(ApiResponse<CloudGpuConnectCompleteResponse>.Ok(new CloudGpuConnectCompleteResponse(status, returnPath)));
        }
        catch (YouTubePublishException ex)
        {
            return OAuthFailure<CloudGpuConnectCompleteResponse>("cloud-gpu.connect", ex);
        }
    }

    [HttpDelete("connection")]
    public async Task<ActionResult<ApiResponse<CloudGpuConnectionStatus>>> Disconnect(CancellationToken ct)
    {
        var removed = await connection.DisconnectAsync(ct);
        if (removed) await Record("cloud-gpu.disconnect", "connected", "none", ct);
        return Ok(ApiResponse<CloudGpuConnectionStatus>.Ok(await connection.GetStatusAsync(ct)));
    }

    /// <summary>Auto-stop on/off and the idle minutes, saved through the WebSettings mechanism (applied live).</summary>
    [HttpPut("settings")]
    public async Task<ActionResult<ApiResponse<CloudGpuStatus>>> UpdateSettings([FromBody] CloudGpuSettingsRequest? request, CancellationToken ct)
    {
        if (request is null || (request.AutoStopEnabled is null && request.IdleStopMinutes is null))
            return BadRequest(ApiResponse<CloudGpuStatus>.Fail("Nothing to change.", new ApiError("settings-empty", "Nothing to change.")));

        if (request.IdleStopMinutes is { } minutes && !CloudGpuOptions.IsValidIdleStopMinutes(minutes))
        {
            var msg = $"Idle minutes must be between {CloudGpuOptions.MinIdleStopMinutes} and {CloudGpuOptions.MaxIdleStopMinutes}.";
            return BadRequest(ApiResponse<CloudGpuStatus>.Fail(msg, new ApiError("idle-minutes-invalid", msg, Field: "idleStopMinutes")));
        }

        try
        {
            if (request.AutoStopEnabled is { } enabled)
            {
                var (before, after) = await settings.SetAsync("CloudGpu:AutoStopEnabled", enabled ? "true" : "false", currentUser.UserId, ct);
                await audit.RecordAsync("settings.update", "CloudGpu:AutoStopEnabled", before, after, RemoteAddress(), ct);
            }
            if (request.IdleStopMinutes is { } idle)
            {
                var (before, after) = await settings.SetAsync("CloudGpu:IdleStopMinutes", idle.ToString(CultureInfo.InvariantCulture), currentUser.UserId, ct);
                await audit.RecordAsync("settings.update", "CloudGpu:IdleStopMinutes", before, after, RemoteAddress(), ct);
            }
        }
        catch (WebSettingException ex)
        {
            return BadRequest(ApiResponse<CloudGpuStatus>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)));
        }

        LogSecurityEvent("cloud-gpu.settings", "ok");
        return Ok(ApiResponse<CloudGpuStatus>.Ok(await manager.GetStatusAsync(ct)));
    }

    private async Task Record(string action, string? before, string? after, CancellationToken ct)
    {
        await audit.RecordAsync(action, "cloud-gpu", before, after, RemoteAddress(), ct);
        LogSecurityEvent(action, "ok");
    }

    private void LogSecurityEvent(string action, string outcome) =>
        logger.LogInformation("Security event {Action} {Outcome} by user {UserId} from {RemoteAddress} at {AtUtc}",
            action, outcome, currentUser.UserId, RemoteAddress(), clock.GetUtcNow().UtcDateTime);

    private ActionResult<ApiResponse<T>> Failure<T>(string action, CloudGpuException ex)
    {
        LogSecurityEvent(action, "failed:" + ex.Code);
        var body = ApiResponse<T>.Fail(ex.Message, new ApiError(ex.Code, ex.Message));
        return ex.Code switch
        {
            "cloud-gpu-disabled" or "cloud-gpu-config-invalid" => StatusCode(StatusCodes.Status503ServiceUnavailable, body),
            "cloud-gpu-not-connected" or "cloud-gpu-reconnect" => StatusCode(StatusCodes.Status409Conflict, body),
            "cloud-gpu-in-use" or "cloud-gpu-stopping" or "cloud-gpu-conflict" or "cloud-gpu-stockout" or "cloud-gpu-not-managed"
                or "cloud-gpu-quota" or "cloud-gpu-exists" or "cloud-gpu-cancelled" => StatusCode(StatusCodes.Status409Conflict, body),
            "cloud-gpu-not-found" => NotFound(body),
            "cloud-gpu-forbidden" => StatusCode(StatusCodes.Status403Forbidden, body),
            "cloud-gpu-rate-limited" => StatusCode(StatusCodes.Status429TooManyRequests, body),
            "cloud-gpu-unreachable" or "cloud-gpu-google-error" or "cloud-gpu-start-timeout" or "cloud-gpu-unauthorized" or "cloud-gpu-token-failed"
                => StatusCode(StatusCodes.Status502BadGateway, body),
            _ => BadRequest(body),
        };
    }

    private ActionResult<ApiResponse<T>> OAuthFailure<T>(string action, YouTubePublishException ex)
    {
        LogSecurityEvent(action, "failed:" + ex.Code);
        var body = ApiResponse<T>.Fail(ex.Message, new ApiError(ex.Code, ex.Message));
        return ex.Code switch
        {
            "youtube-not-configured" or "encryption-not-configured" => StatusCode(StatusCodes.Status503ServiceUnavailable, body),
            "youtube-unreachable" => StatusCode(StatusCodes.Status502BadGateway, body),
            "youtube-busy" => StatusCode(StatusCodes.Status429TooManyRequests, body),
            _ => BadRequest(body),
        };
    }

    /// <summary>Same as the YouTube/Drive sign-ins: a loopback dev origin gets Google to return to it.</summary>
    private string? ResolveLoopbackCallbackUri()
    {
        var raw = Request.Headers.Origin.FirstOrDefault() ?? Request.Headers.Referer.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(raw) || !Uri.TryCreate(raw, UriKind.Absolute, out var uri)) return null;
        if (!uri.IsLoopback || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)) return null;
        return $"{uri.Scheme}://{uri.Authority}/youtube/callback";
    }

    private string? RemoteAddress() => HttpContext.Connection.RemoteIpAddress?.ToString();
}

public sealed record CloudGpuStopRequest(bool? Force);
public sealed record CloudGpuSettingsRequest(bool? AutoStopEnabled, int? IdleStopMinutes);
public sealed record CloudGpuConnectStartResponse(string AuthorizationUrl);
public sealed record CloudGpuConnectCompleteResponse(CloudGpuConnectionStatus Connection, string ReturnPath);
