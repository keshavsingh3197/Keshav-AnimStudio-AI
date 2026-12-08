using AnimStudio.Api.Common;
using AnimStudio.Application.Security;
using AnimStudio.Application.VideoCartoon;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Video -> Cartoon's script tools: speak the script in Gemini voices, or say it again in new words. Signed-in users
/// only, because both spend the operator's AI keys; limited per user.
/// </summary>
[ApiController]
[Authorize]
[Route("api/video-cartoon/script")]
public sealed class CartoonScriptController(CartoonScriptService script, ICurrentUser currentUser) : ControllerBase
{
    /// <summary>The lines spoken, as one WAV or MP3 file.</summary>
    [HttpPost("speak")]
    [EnableRateLimiting(CartoonScriptLimits.PolicyName)]
    [RequestSizeLimit(64 * 1024)]
    public async Task<IActionResult> Speak([FromBody] CartoonSpeakRequest? request, CancellationToken ct)
    {
        var (speech, problem) = await script.SpeakAsync(currentUser.UserId, request, ct);
        if (speech is null)
            return StatusCode(StatusCodes.Status502BadGateway, Failure<object>(problem ?? "Speaking failed.", "speak-failed"));
        return File(speech.Content, speech.MimeType);
    }

    /// <summary>The script in new words, line for line.</summary>
    [HttpPost("rewrite")]
    [EnableRateLimiting(CartoonScriptLimits.PolicyName)]
    [RequestSizeLimit(128 * 1024)]
    public async Task<ActionResult<ApiResponse<CartoonRewriteResult>>> Rewrite([FromBody] CartoonRewriteRequest? request, CancellationToken ct)
    {
        var (result, problem) = await script.RewriteAsync(currentUser.UserId, request, ct);
        if (result is null)
            return StatusCode(StatusCodes.Status502BadGateway, Failure<CartoonRewriteResult>(problem ?? "Rewriting failed.", "rewrite-failed"));
        return Ok(ApiResponse<CartoonRewriteResult>.Ok(result));
    }

    private static ApiResponse<T> Failure<T>(string message, string code) => ApiResponse<T>.Fail(message, new ApiError(code, message));
}

public static class CartoonScriptLimits
{
    public const string PolicyName = "video-cartoon-script";

    /// <summary>Per user: a Short's script is a handful of calls, so this allows several makes an hour.</summary>
    public const int PermitsPerWindow = 120;

    public static readonly TimeSpan Window = TimeSpan.FromHours(1);
}
