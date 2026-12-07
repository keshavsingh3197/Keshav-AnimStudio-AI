using AnimStudio.Api.Common;
using AnimStudio.Application.Security;
using AnimStudio.Application.VideoCartoon;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Video -> Cartoon's "Read the video with AI". Signed-in users only, because it spends the operator's Gemini key
/// and sends the user's video to Google; the page asks the user to confirm they have the rights to the video first.
/// Readings are kept per user and video, and only ever returned to the user who asked for them.
/// </summary>
[ApiController]
[Authorize]
[Route("api/video-cartoon/understanding")]
public sealed class VideoUnderstandingController(
    VideoUnderstandingService understanding,
    ICurrentUser currentUser) : ControllerBase
{
    /// <summary>Room for the multipart framing and the two small form fields around the video.</summary>
    private const long FormOverheadBytes = 64 * 1024;

    public sealed record UnderstandingStatus(bool Available, long MaxVideoBytes, double MaxDurationSec);

    public sealed record YouTubeReadRequest(string? Url, double? DurationSec, bool RightsConfirmed);

    [HttpGet("status")]
    public ActionResult<ApiResponse<UnderstandingStatus>> Status() =>
        Ok(ApiResponse<UnderstandingStatus>.Ok(new UnderstandingStatus(
            understanding.IsAvailable, VideoUnderstandingService.MaxVideoBytes, VideoUnderstandingService.MaxDurationSec)));

    /// <summary>The user's earlier reading of a video, by the SHA-256 of its bytes, so the browser need not upload it again.</summary>
    [HttpGet("{videoHash}")]
    public async Task<ActionResult<ApiResponse<VideoUnderstanding>>> Cached(string videoHash, CancellationToken ct)
    {
        if (!VideoUnderstandingService.IsHash(videoHash))
            return BadRequest(Fail("Send the video's SHA-256 as 64 lower-case hex characters.", "hash-invalid"));

        var found = await understanding.FindCachedAsync(currentUser.UserId, videoHash, ct);
        return found is null
            ? NotFound(Fail("This video has not been read yet.", "not-read"))
            : Ok(ApiResponse<VideoUnderstanding>.Ok(found));
    }

    [HttpPost("file")]
    [EnableRateLimiting(VideoUnderstandingLimits.PolicyName)]
    [RequestSizeLimit(VideoUnderstandingService.MaxVideoBytes + FormOverheadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = VideoUnderstandingService.MaxVideoBytes + FormOverheadBytes)]
    public async Task<ActionResult<ApiResponse<VideoUnderstanding>>> ReadFile(
        IFormFile? video,
        [FromForm] double? durationSec,
        [FromForm] bool rightsConfirmed,
        CancellationToken ct)
    {
        if (!rightsConfirmed)
            return BadRequest(Fail("Confirm you own this video or have the rights to have it analysed.", "rights-required"));
        if (video is null || video.Length == 0 || video.Length > VideoUnderstandingService.MaxVideoBytes)
            return BadRequest(Fail($"Send one video of at most {VideoUnderstandingService.MaxVideoBytes / (1024 * 1024)} MB.", "video-invalid"));
        if (DurationProblem(durationSec) is { } durationError) return BadRequest(durationError);

        var bytes = new byte[video.Length];
        await using (var stream = video.OpenReadStream())
        {
            await stream.ReadExactlyAsync(bytes, ct);
        }

        var mimeType = VideoUnderstandingService.SniffVideo(bytes.AsSpan(0, Math.Min(bytes.Length, 16)));
        if (mimeType is null)
            return BadRequest(Fail("Only MP4, WebM, MOV, 3GP and MPEG videos can be read.", "video-type"));

        return Ok(ApiResponse<VideoUnderstanding>.Ok(
            await understanding.ReadFileAsync(currentUser.UserId, bytes, mimeType, durationSec, ct)));
    }

    /// <summary>A YouTube video, read by Gemini from its link; nothing is downloaded here.</summary>
    [HttpPost("youtube")]
    [EnableRateLimiting(VideoUnderstandingLimits.PolicyName)]
    [RequestSizeLimit(16 * 1024)]
    public async Task<ActionResult<ApiResponse<VideoUnderstanding>>> ReadYouTube(
        [FromBody] YouTubeReadRequest? request, CancellationToken ct)
    {
        if (request is null || !request.RightsConfirmed)
            return BadRequest(Fail("Confirm you own this video or have the rights to have it analysed.", "rights-required"));
        if (VideoUnderstandingService.NormaliseYouTubeUrl(request.Url) is not { } watchUrl)
            return BadRequest(Fail("Paste a link to one YouTube video (youtube.com/watch, youtu.be or /shorts).", "url-invalid"));
        if (DurationProblem(request.DurationSec) is { } durationError) return BadRequest(durationError);

        return Ok(ApiResponse<VideoUnderstanding>.Ok(
            await understanding.ReadYouTubeAsync(currentUser.UserId, watchUrl, request.DurationSec, ct)));
    }

    private static ApiResponse<VideoUnderstanding>? DurationProblem(double? durationSec) =>
        durationSec is { } d && (!double.IsFinite(d) || d <= 0 || d > VideoUnderstandingService.MaxDurationSec)
            ? Fail($"Videos of up to {VideoUnderstandingService.MaxDurationSec / 60:0} minutes can be read.", "video-too-long")
            : null;

    private static ApiResponse<VideoUnderstanding> Fail(string message, string code) =>
        ApiResponse<VideoUnderstanding>.Fail(message, new ApiError(code, message));
}

public static class VideoUnderstandingLimits
{
    public const string PolicyName = "video-understanding";

    /// <summary>Per user: each read sends a whole video to the AI. Cached readings do not count.</summary>
    public const int PermitsPerWindow = 12;

    public static readonly TimeSpan Window = TimeSpan.FromHours(1);
}
