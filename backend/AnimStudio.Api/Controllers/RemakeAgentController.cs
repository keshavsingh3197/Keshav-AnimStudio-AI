using AnimStudio.Api.Common;
using AnimStudio.Api.Security;
using AnimStudio.Application.Security;
using AnimStudio.Domain.Automation;
using AnimStudio.Infrastructure.Automation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Local YouTube Remake &amp; Delivery Agent API: create, monitor, customize, preview, and publish
/// full 16:9 videos, high-CTR thumbnails, companion 9:16 Shorts, and 1:1 community post packs
/// from any YouTube URL or custom content prompt directly to a selected connected channel.
/// </summary>
[ApiController]
[Authorize]
[Route("api/remake-agent")]
public sealed class RemakeAgentController(
    RemakeAgentService agent,
    ICurrentUser currentUser) : ControllerBase
{
    private ActionResult<ApiResponse<T>>? RequireMember<T>()
    {
        if (currentUser.IsAuthenticated) return null;
        const string msg = "Sign in to manage and launch Remake & Delivery Agent jobs.";
        return StatusCode(403, ApiResponse<T>.Fail(msg, new ApiError("auth-required", msg)));
    }

    [HttpGet("config")]
    public async Task<ActionResult<ApiResponse<RemakeAgentConfigResponse>>> GetConfig(CancellationToken ct)
    {
        if (RequireMember<RemakeAgentConfigResponse>() is { } denied) return denied;
        return Ok(ApiResponse<RemakeAgentConfigResponse>.Ok(await agent.GetConfigAsync(currentUser.UserId, ct)));
    }

    [HttpGet("jobs")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<RemakeDeliveryJob>>>> ListJobs([FromQuery] int limit = 50, CancellationToken ct = default)
    {
        if (RequireMember<IReadOnlyList<RemakeDeliveryJob>>() is { } denied) return denied;
        return Ok(ApiResponse<IReadOnlyList<RemakeDeliveryJob>>.Ok(await agent.ListJobsAsync(currentUser.UserId, limit, ct)));
    }

    [HttpGet("jobs/{id}")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> GetJob(string id, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        return Ok(ApiResponse<RemakeDeliveryJob>.Ok(await agent.GetOwnedJobAsync(currentUser.UserId, id, ct)));
    }

    [HttpPost("jobs")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> CreateJob([FromBody] CreateRemakeJobRequest request, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        try
        {
            var created = await agent.CreateJobAsync(currentUser.UserId, request, ct);
            return Ok(ApiResponse<RemakeDeliveryJob>.Ok(created));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<RemakeDeliveryJob>.Fail(ex.Message, new ApiError("remake-invalid-input", ex.Message)));
        }
    }

    [HttpPut("jobs/{id}")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> UpdateDraft(string id, [FromBody] UpdateRemakeDraftRequest request, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        try
        {
            return Ok(ApiResponse<RemakeDeliveryJob>.Ok(await agent.UpdateDraftAsync(currentUser.UserId, id, request, ct)));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<RemakeDeliveryJob>.Fail(ex.Message, new ApiError("remake-invalid-input", ex.Message)));
        }
    }

    [HttpPost("jobs/{id}/backdrop")]
    [RequestSizeLimit(25 * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> UploadBackdrop(string id, IFormFile? file, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        if (file is null || file.Length == 0)
            return BadRequest(ApiResponse<RemakeDeliveryJob>.Fail("Choose a PNG, JPG, or WebP backdrop image.", new ApiError("file-required", "Choose an image file.")));

        try
        {
            await using var stream = file.OpenReadStream();
            var updated = await agent.SaveCustomBackdropAsync(currentUser.UserId, id, stream, file.FileName, ct);
            return Ok(ApiResponse<RemakeDeliveryJob>.Ok(updated));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<RemakeDeliveryJob>.Fail(ex.Message, new ApiError("file-invalid", ex.Message)));
        }
    }

    [HttpPost("jobs/{id}/publish")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> Publish(string id, [FromBody] PublishRemakeJobRequest? request, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        try
        {
            return Ok(ApiResponse<RemakeDeliveryJob>.Ok(await agent.PublishToYouTubeAsync(currentUser.UserId, id, request ?? new PublishRemakeJobRequest(), ct)));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RemakeDeliveryJob>.Fail(ex.Message, new ApiError("remake-publish-failed", ex.Message)));
        }
    }

    [HttpPost("jobs/{id}/retry")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> Retry(string id, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        return Ok(ApiResponse<RemakeDeliveryJob>.Ok(await agent.RetryAsync(currentUser.UserId, id, ct)));
    }

    [HttpPost("jobs/{id}/cancel")]
    public async Task<ActionResult<ApiResponse<RemakeDeliveryJob>>> Cancel(string id, CancellationToken ct)
    {
        if (RequireMember<RemakeDeliveryJob>() is { } denied) return denied;
        return Ok(ApiResponse<RemakeDeliveryJob>.Ok(await agent.CancelAsync(currentUser.UserId, id, ct)));
    }

    [HttpDelete("jobs/{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(string id, CancellationToken ct)
    {
        if (RequireMember<bool>() is { } denied) return denied;
        return Ok(ApiResponse<bool>.Ok(await agent.DeleteAsync(currentUser.UserId, id, ct)));
    }

    [AllowMediaTicket]
    [HttpGet("jobs/{id}/media/{kind}")]
    public async Task<IActionResult> Media(string id, string kind, CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated) return Forbid();
        var job = await agent.GetOwnedJobAsync(currentUser.UserId, id, ct);

        var (path, mime) = (kind ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "thumbnail" => (job.ThumbnailPath, "image/jpeg"),
            "community" => (job.CommunityCardPath, "image/png"),
            "backdrop" => (job.HeroBackdropPath ?? job.CustomBackdropPath, "image/png"),
            "full" => (job.FullVideoPath, "video/mp4"),
            "short" => (job.ShortVideoPath, "video/mp4"),
            _ => (null, "application/octet-stream")
        };

        if (string.IsNullOrWhiteSpace(path) || !System.IO.File.Exists(path))
            return NotFound();

        return PhysicalFile(path, mime, enableRangeProcessing: true);
    }
}
