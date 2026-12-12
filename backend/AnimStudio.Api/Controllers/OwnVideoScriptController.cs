using System.ComponentModel.DataAnnotations;
using AnimStudio.Api.Common;
using AnimStudio.Application.Ingest;
using AnimStudio.Application.Security;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Live movie: "Make a script from my YouTube video". The video must be on one of the caller's connected channels;
/// any other video is refused. Gemini watches it and writes it in the page's script format.
/// </summary>
[ApiController]
[Authorize]
[Route("api/movie-scripts/from-my-video")]
public sealed class OwnVideoScriptController(
    OwnVideoScriptService scripts,
    IStudioAccessEvaluator access,
    ICurrentUser currentUser) : ControllerBase
{
    /// <summary>Each call has a video model watch up to ten minutes of video; only a couple run at once.</summary>
    private static readonly SemaphoreSlim Slots = new(2, 2);

    [HttpPost]
    [RequestSizeLimit(OwnVideoScriptRules.MaxGuideChars * 4 + 16 * 1024)]
    public async Task<ActionResult<ApiResponse<OwnVideoScriptResponse>>> Write([FromBody] OwnVideoScriptRequest request, CancellationToken ct)
    {
        if (VideoIdFrom(request.Link) is not { } videoId)
            return Fail(StatusCodes.Status400BadRequest, "video-link-invalid",
                "Paste a link to one of your YouTube videos, such as https://youtu.be/… or https://www.youtube.com/shorts/…");
        if (!OwnVideoScriptRules.IsStyle(request.Style))
            return Fail(StatusCodes.Status400BadRequest, "style-invalid", "Choose 2D or 3D.");

        var (allowed, reason) = access.CheckAiQuota(currentUser);
        if (!allowed) return Fail(StatusCodes.Status403Forbidden, "ai-not-allowed", reason ?? "AI use is not available.");

        if (!await Slots.WaitAsync(TimeSpan.FromSeconds(20), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "video-script-busy", "Other videos are being watched. Try again in a minute.");
        try
        {
            var made = await scripts.WriteAsync(currentUser.UserId, videoId, request.Style!, request.Guide, ct);
            return Ok(ApiResponse<OwnVideoScriptResponse>.Ok(new OwnVideoScriptResponse(
                made.VideoId, made.ChannelTitle, made.VideoTitle, made.Script, made.Model)));
        }
        catch (OwnVideoScriptException ex)
        {
            var status = ex.Code switch
            {
                "video-not-yours" => StatusCodes.Status403Forbidden,
                "no-channel" or "youtube-reconnect" => StatusCodes.Status409Conflict,
                "youtube-not-configured" or "video-reader-not-configured" => StatusCodes.Status503ServiceUnavailable,
                "video-script-failed" => StatusCodes.Status502BadGateway,
                _ => StatusCodes.Status400BadRequest
            };
            return Fail(status, ex.Code, ex.Message);
        }
        finally
        {
            Slots.Release();
        }
    }

    /// <summary>The video id from a link (rebuilt from the id; host allow-listed) or a bare id; null for anything else.</summary>
    public static string? VideoIdFrom(string? link)
    {
        var text = link?.Trim();
        if (OwnVideoScriptRules.IsVideoId(text)) return text;
        if (string.IsNullOrEmpty(text)) return null;
        if (!text.Contains("://", StringComparison.Ordinal)) text = "https://" + text;
        var result = YouTubeUrlValidator.Validate(text, allowHttp: true);
        return result.IsValid ? result.VideoId : null;
    }

    private ObjectResult Fail(int status, string code, string message) =>
        StatusCode(status, ApiResponse<OwnVideoScriptResponse>.Fail(message, new ApiError(code, message)));
}

public sealed record OwnVideoScriptRequest
{
    /// <summary>A link to one of the caller's own videos, or its id.</summary>
    [Required, StringLength(2048, MinimumLength = 11)]
    public string Link { get; init; } = string.Empty;

    [Required, RegularExpression("^(2d|3d)$")]
    public string? Style { get; init; } = "2d";

    /// <summary>The page's script guide for the chosen style (its format and rules).</summary>
    [Required, StringLength(OwnVideoScriptRules.MaxGuideChars, MinimumLength = 200)]
    public string Guide { get; init; } = string.Empty;
}

public sealed record OwnVideoScriptResponse(string VideoId, string ChannelTitle, string VideoTitle, string Script, string? Model);
