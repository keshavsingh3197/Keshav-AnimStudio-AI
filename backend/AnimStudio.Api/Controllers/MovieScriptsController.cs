using AnimStudio.Api.Common;
using AnimStudio.Application.Security;
using AnimStudio.Application.StoryAgent;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Drafts and saved versions of the Live 2D movie's script, kept for the signed-in person so nothing typed is lost and
/// work can carry on later from any browser. Every read and write is scoped to the caller's own versions.
/// </summary>
[ApiController]
[Authorize]
[Route("api/movie-scripts")]
public sealed class MovieScriptsController(MovieScriptVersionService versions, ICurrentUser currentUser) : ControllerBase
{
    /// <summary>The person's movies, most recently changed first.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MovieScriptMovieSummary>>>> Movies(CancellationToken ct) =>
        Ok(ApiResponse<IReadOnlyList<MovieScriptMovieSummary>>.Ok(await versions.MoviesAsync(currentUser.UserId, ct)));

    /// <summary>One movie's versions, newest first, without their scripts.</summary>
    [HttpGet("{movieId}/versions")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MovieScriptVersionSummary>>>> List(string movieId, CancellationToken ct)
    {
        var list = await versions.ListAsync(currentUser.UserId, movieId, ct);
        return list is null
            ? BadRequest(Failure<IReadOnlyList<MovieScriptVersionSummary>>("The movie id must be 1-64 lower-case letters, digits or dashes.", "invalid-movie"))
            : Ok(ApiResponse<IReadOnlyList<MovieScriptVersionSummary>>.Ok(list));
    }

    /// <summary>Keeps a draft (written by itself while typing) or a saved version (one the person chose to keep).</summary>
    [HttpPost("{movieId}/versions")]
    [RequestSizeLimit(2 * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<MovieScriptVersionSummary>>> Keep(string movieId, [FromBody] MovieScriptVersionRequest? request, CancellationToken ct)
    {
        var (version, problem) = await versions.KeepAsync(currentUser.UserId, movieId, request, ct);
        return version is null
            ? BadRequest(Failure<MovieScriptVersionSummary>(problem?.Message ?? "The version was not kept.", problem?.Code ?? "invalid-request"))
            : Ok(ApiResponse<MovieScriptVersionSummary>.Ok(version));
    }

    /// <summary>One version with its script, to open it.</summary>
    [HttpGet("versions/{id}")]
    public async Task<ActionResult<ApiResponse<MovieScriptVersionDto>>> Get(string id, CancellationToken ct)
    {
        var version = await versions.GetAsync(currentUser.UserId, id, ct);
        return version is null
            ? NotFound(Failure<MovieScriptVersionDto>("That version was not found.", "not-found"))
            : Ok(ApiResponse<MovieScriptVersionDto>.Ok(version));
    }

    /// <summary>Renames a version, or keeps a draft as a saved version.</summary>
    [HttpPatch("versions/{id}")]
    public async Task<ActionResult<ApiResponse<MovieScriptVersionSummary>>> Update(string id, [FromBody] MovieScriptVersionUpdate? request, CancellationToken ct)
    {
        var (version, problem) = await versions.UpdateAsync(currentUser.UserId, id, request, ct);
        if (problem is not null) return BadRequest(Failure<MovieScriptVersionSummary>(problem.Message, problem.Code));
        return version is null
            ? NotFound(Failure<MovieScriptVersionSummary>("That version was not found.", "not-found"))
            : Ok(ApiResponse<MovieScriptVersionSummary>.Ok(version));
    }

    /// <summary>Removes one version.</summary>
    [HttpDelete("versions/{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(string id, CancellationToken ct) =>
        await versions.DeleteAsync(currentUser.UserId, id, ct)
            ? Ok(ApiResponse<bool>.Ok(true))
            : NotFound(Failure<bool>("That version was not found.", "not-found"));

    /// <summary>Renames a movie (every one of its versions).</summary>
    [HttpPatch("{movieId}")]
    public async Task<ActionResult<ApiResponse<long>>> RenameMovie(string movieId, [FromBody] MovieScriptMovieUpdate? request, CancellationToken ct)
    {
        var (changed, problem) = await versions.RenameMovieAsync(currentUser.UserId, movieId, request, ct);
        if (problem is not null) return BadRequest(Failure<long>(problem.Message, problem.Code));
        return changed == 0 ? NotFound(Failure<long>("That movie was not found.", "not-found")) : Ok(ApiResponse<long>.Ok(changed));
    }

    /// <summary>Removes a movie and every one of its versions.</summary>
    [HttpDelete("{movieId}")]
    public async Task<ActionResult<ApiResponse<long>>> DeleteMovie(string movieId, CancellationToken ct)
    {
        var removed = await versions.DeleteMovieAsync(currentUser.UserId, movieId, ct);
        if (removed < 0) return BadRequest(Failure<long>("The movie id must be 1-64 lower-case letters, digits or dashes.", "invalid-movie"));
        return removed == 0 ? NotFound(Failure<long>("That movie was not found.", "not-found")) : Ok(ApiResponse<long>.Ok(removed));
    }

    private static ApiResponse<T> Failure<T>(string message, string code) => ApiResponse<T>.Fail(message, new ApiError(code, message));
}
