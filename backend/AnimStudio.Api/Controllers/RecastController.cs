using AnimStudio.Api.Common;
using AnimStudio.Application.Recast;
using AnimStudio.Application.Security;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

public sealed record RecastAnalyzeRequest(string ScriptId, bool UseAi = true, string? TextEngine = null);

public sealed record RecastVocabularyResponse(
    IReadOnlyList<string> Emotions,
    IReadOnlyList<string> Actions,
    IReadOnlyList<string> Shots,
    IReadOnlyList<string> Settings,
    IReadOnlyList<string> Times,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Effects,
    IReadOnlyList<string> Sounds);

/// <summary>
/// "Video → our cast": recasts a transcript imported into the project (from a YouTube link, a subtitle file or
/// pasted text) with the user's own characters. The page renders the composed script through the normal 3D render.
/// </summary>
[ApiController]
public sealed class RecastController(RecastService recast, ICurrentUser currentUser) : ControllerBase
{
    /// <summary>The lists every emotion, action, shot, setting, time and role is chosen from.</summary>
    [HttpGet("api/recast/vocabulary")]
    public ActionResult<ApiResponse<RecastVocabularyResponse>> Vocabulary() =>
        Ok(ApiResponse<RecastVocabularyResponse>.Ok(new RecastVocabularyResponse(
            RecastVocabulary.Emotions,
            RecastVocabulary.Actions,
            [.. RecastVocabulary.Shots.Keys],
            RecastVocabulary.Settings,
            RecastVocabulary.Times,
            RecastVocabulary.Roles,
            RecastVocabulary.Effects,
            RecastVocabulary.Sounds)));

    [HttpGet("api/projects/{projectId}/recast/sources")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<RecastSource>>>> Sources(string projectId, CancellationToken ct)
    {
        var list = await recast.ListSourcesAsync(projectId, currentUser.UserId, ct);
        return Ok(ApiResponse<IReadOnlyList<RecastSource>>.Ok(list));
    }

    /// <summary>Finds the speakers, scenes, shots, emotions and actions in a transcript, with AI when it is set up.</summary>
    [HttpPost("api/projects/{projectId}/recast/analyze")]
    public async Task<ActionResult<ApiResponse<RecastDraft>>> Analyze(string projectId, [FromBody] RecastAnalyzeRequest request, CancellationToken ct)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.ScriptId) || request.ScriptId.Length > 64)
            return BadRequest(ApiResponse<RecastDraft>.Fail("Choose a transcript to recast.",
                new ApiError("script-required", "Choose a transcript to recast.")));
        if (request.TextEngine is { Length: > 64 })
            return BadRequest(ApiResponse<RecastDraft>.Fail("Unknown text engine.", new ApiError("engine-invalid", "Unknown text engine.")));

        var draft = await recast.AnalyzeAsync(projectId, currentUser.UserId, request.ScriptId, request.UseAi, request.TextEngine, ct);
        return Ok(ApiResponse<RecastDraft>.Ok(draft));
    }

    /// <summary>Writes the (edited) draft as a 3D script with the chosen characters.</summary>
    [HttpPost("api/projects/{projectId}/recast/compose")]
    [RequestSizeLimit(2 * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<RecastComposeResult>>> Compose(string projectId, [FromBody] RecastComposeInput input, CancellationToken ct)
    {
        if (input is null)
            return BadRequest(ApiResponse<RecastComposeResult>.Fail("Nothing to recast.", new ApiError("lines-required", "Nothing to recast.")));
        var result = await recast.ComposeAsync(projectId, currentUser.UserId, input, ct);
        return Ok(ApiResponse<RecastComposeResult>.Ok(result));
    }
}
