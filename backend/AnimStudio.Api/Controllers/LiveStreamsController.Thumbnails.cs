using AnimStudio.Api.Common;
using AnimStudio.Api.Security;
using AnimStudio.Application.LiveStreams;
using AnimStudio.Application.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Thumbnails for a live stream: frames grabbed from the prepared items, which the page lays
/// out and decorates, and the finished picture set as the custom thumbnail of a broadcast on
/// one of the caller's connected YouTube channels.
/// </summary>
public sealed partial class LiveStreamsController
{
    /// <summary>Picker frames are small; the composer asks for full width.</summary>
    private const int MinFrameWidth = 160;

    /// <summary>
    /// One frame of a prepared item as a JPEG, for the thumbnail picker. Only the owner's own
    /// prepared segments are read; the time is clamped into the item.
    /// </summary>
    [AllowMediaTicket]
    [HttpGet("{id}/items/{index:int}/frame")]
    public async Task<IActionResult> Frame(
        string id, int index, [FromQuery] double at, [FromQuery] int width,
        [FromServices] YouTubeThumbnailService thumbnails, CancellationToken ct)
    {
        if (streams.PreviewPath(id, currentUser.UserId, index) is not { } path) return StreamNotFound();
        var item = streams.Get(id, currentUser.UserId)?.Items.ElementAtOrDefault(index);
        if (item is null) return StreamNotFound();

        if (!double.IsFinite(at) || at < 0) at = 0;
        var frameAt = YouTubeThumbnailRules.ClampFrame(at, item.DurationSeconds > 0 ? item.DurationSeconds : null);
        var frameWidth = Math.Clamp(width <= 0 ? 480 : width, MinFrameWidth, YouTubeThumbnailRules.TargetWidth);

        try
        {
            var jpeg = await thumbnails.FrameAsync(path, frameAt, frameWidth, ct);
            Response.Headers.CacheControl = "private, max-age=600";
            return File(jpeg, "image/jpeg");
        }
        catch (YouTubePublishException ex)
        {
            logger.LogInformation("Live stream {StreamId} frame {Index}@{At:F1}s couldn't be taken: {Code}", id, index, frameAt, ex.Code);
            return UnprocessableEntity(ApiResponse<object>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)));
        }
    }

    /// <summary>
    /// Sets the custom thumbnail of a broadcast on one of the caller's connected channels. The
    /// picture is the one the page composed (a JPEG or PNG), re-encoded here before it reaches
    /// YouTube.
    /// </summary>
    [HttpPost("youtube-thumbnail")]
    [RequestSizeLimit(12 * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<LiveStreamThumbnailSaved>>> SetYouTubeThumbnail(
        [FromBody] LiveStreamThumbnailRequest? request,
        [FromServices] YouTubeThumbnailService thumbnails, [FromServices] YouTubeVideoUploader uploader, CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse<LiveStreamThumbnailSaved>.Fail(
                "Sign in to set a broadcast's thumbnail.", new ApiError("auth-required", "Sign in to set a broadcast's thumbnail.")));

        var channelId = request?.ChannelId?.Trim();
        var broadcastId = request?.BroadcastId?.Trim();
        if (!YouTubePublishValidator.IsYouTubeChannelId(channelId) || !YouTubeLiveClient.IsBroadcastId(broadcastId))
            return ThumbnailInvalid("broadcast-invalid", "Create or choose a YouTube broadcast first.", "youTube");
        if (string.IsNullOrWhiteSpace(request!.ImageBase64))
            return ThumbnailInvalid("thumbnail-missing", "Compose a thumbnail first.", YouTubeThumbnailRules.Field);

        var (image, error) = YouTubeThumbnailRules.DecodeImage(request.ImageBase64);
        if (error is not null) return ThumbnailInvalid(error.Code, error.Message, YouTubeThumbnailRules.Field);

        // Looked up under the caller's own id: someone else's channel simply isn't found.
        var connection = await youTubeConnections.GetAsync(currentUser.UserId, channelId!, ct);
        if (connection is null || connection.RevokedAt is not null)
            return NotFound(ApiResponse<LiveStreamThumbnailSaved>.Fail("That YouTube channel isn't connected. Connect it under YouTube first.",
                new ApiError("youtube-channel-not-connected", "That YouTube channel isn't connected.", Field: "youTube")));

        try
        {
            var jpeg = await thumbnails.NormalizeAsync(image!, ct);
            var refused = await uploader.SetThumbnailAsync(broadcastId!, jpeg,
                (_, token) => youTubeConnections.GetAccessTokenAsync(currentUser.UserId, channelId!, token), ct);
            if (refused is not null)
            {
                var message = YouTubeThumbnailRules.ChangeRefusedMessage(refused);
                return ThumbnailInvalid("thumbnail-refused", message, YouTubeThumbnailRules.Field);
            }

            await audit.RecordAsync("youtube.live.thumbnail", broadcastId!, null, channelId, RemoteAddress(), ct);
            logger.LogInformation("User {UserId} set the thumbnail of YouTube broadcast {BroadcastId} on channel {ChannelId}",
                currentUser.UserId, broadcastId, channelId);
            return Ok(ApiResponse<LiveStreamThumbnailSaved>.Ok(new LiveStreamThumbnailSaved(broadcastId!, DateTime.UtcNow)));
        }
        catch (YouTubePublishException ex)
        {
            logger.LogWarning("Setting the thumbnail of YouTube broadcast {BroadcastId} failed for user {UserId}: {Code}",
                broadcastId, currentUser.UserId, ex.Code);
            var body = ApiResponse<LiveStreamThumbnailSaved>.Fail(ex.Message, new ApiError(ex.Code, ex.Message, Field: YouTubeThumbnailRules.Field));
            return ex.Code switch
            {
                "youtube-unreachable" => StatusCode(StatusCodes.Status502BadGateway, body),
                "youtube-not-configured" or "encryption-not-configured" or "thumbnail-unavailable" => StatusCode(StatusCodes.Status503ServiceUnavailable, body),
                _ => BadRequest(body)
            };
        }
    }

    private BadRequestObjectResult ThumbnailInvalid(string code, string message, string field) =>
        BadRequest(ApiResponse<LiveStreamThumbnailSaved>.Fail(message, new ApiError(code, message, Field: field)));
}

/// <param name="ImageBase64">The composed picture: plain base64 or a <c>data:image/...;base64,</c> URL, JPEG or PNG.</param>
public sealed record LiveStreamThumbnailRequest(string? ChannelId, string? BroadcastId, string? ImageBase64);

public sealed record LiveStreamThumbnailSaved(string BroadcastId, DateTime SetAt);
