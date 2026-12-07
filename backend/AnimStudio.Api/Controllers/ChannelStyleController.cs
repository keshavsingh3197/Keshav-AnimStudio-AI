using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using AnimStudio.Api.Common;
using AnimStudio.Application.MachineLearning;
using AnimStudio.Application.Security;
using AnimStudio.Domain.MachineLearning;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Channel style (ML Studio): study how a YouTube channel's videos work and make original, ranked ideas in that style.
/// Every profile is the caller's own; ids are checked against their shapes before anything is looked up.
/// </summary>
[ApiController]
[Route("api/ml/channel-style")]
public sealed partial class ChannelStyleController(
    ChannelStyleService styles,
    IStudioAccessEvaluator access,
    ICurrentUser currentUser) : ControllerBase
{
    /// <summary>Studies spend YouTube quota and video reads spend Gemini; only a few run at once.</summary>
    private static readonly SemaphoreSlim Slots = new(3, 3);

    [GeneratedRegex("^csp_[0-9a-f]{32}$")]
    private static partial Regex ProfileIdPattern();

    [GeneratedRegex("^csi_[0-9a-f]{32}$")]
    private static partial Regex IdeaIdPattern();

    [GeneratedRegex("^[A-Za-z0-9_-]{3,64}$")]
    private static partial Regex StoryRunIdPattern();

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ChannelStyleListItem>>>> List(CancellationToken ct)
    {
        var list = await styles.ListAsync(currentUser.UserId, ct);
        return Ok(ApiResponse<IReadOnlyList<ChannelStyleListItem>>.Ok([.. list.Select(ChannelStyleListItem.From)]));
    }

    [HttpGet("{id}")]
    public Task<ActionResult<ApiResponse<ChannelStyleResponse>>> Get(string id, CancellationToken ct) =>
        RunAsync(id, () => styles.GetAsync(currentUser.UserId, id, ct), limited: false, ai: false, ct);

    /// <summary>Reads the channel's public metadata (reused for six hours unless <c>fresh</c>) and picks videos to watch.</summary>
    [HttpPost("study")]
    [RequestSizeLimit(8 * 1024)]
    public Task<ActionResult<ApiResponse<ChannelStyleResponse>>> Study([FromBody] ChannelStyleStudyRequest request, CancellationToken ct) =>
        RunAsync(null, () => styles.StudyAsync(currentUser.UserId, request.Channel, request.VideoAnalysisPermitted, request.Fresh, ct),
            limited: true, ai: false, ct);

    /// <summary>Watches the next sampled video with the video model. Call again until every sampled video is read.</summary>
    [HttpPost("{id}/analyse-next")]
    public Task<ActionResult<ApiResponse<ChannelStyleResponse>>> AnalyseNext(string id, CancellationToken ct) =>
        RunAsync(id, () => styles.AnalyseNextAsync(currentUser.UserId, id, ct), limited: true, ai: true, ct);

    [HttpPost("{id}/reset-reads")]
    public Task<ActionResult<ApiResponse<ChannelStyleResponse>>> ResetReads(string id, CancellationToken ct) =>
        RunAsync(id, () => styles.ResetReadsAsync(currentUser.UserId, id, ct), limited: false, ai: false, ct);

    /// <summary>New ideas in the channel's style, ranked, none repeating an earlier one or the studied channel.</summary>
    [HttpPost("{id}/ideas")]
    [RequestSizeLimit(8 * 1024)]
    public async Task<ActionResult<ApiResponse<ChannelStyleResponse>>> Ideas(
        string id, [FromBody] ChannelStyleIdeasBody request, CancellationToken ct) =>
        await RunAsync(id, async () =>
        {
            await styles.GenerateIdeasAsync(currentUser.UserId, id,
                new ChannelStyleIdeasRequest(request.Count, request.Look, request.Format, request.CastNote, request.Notes), ct);
            return await styles.GetAsync(currentUser.UserId, id, ct);
        }, limited: true, ai: true, ct);

    /// <summary>Records the story run made from an idea, so the page can link to it.</summary>
    [HttpPost("{id}/ideas/{ideaId}/story")]
    [RequestSizeLimit(2 * 1024)]
    public Task<ActionResult<ApiResponse<ChannelStyleResponse>>> LinkStory(
        string id, string ideaId, [FromBody] ChannelStyleLinkStoryBody request, CancellationToken ct)
    {
        if (!IdeaIdPattern().IsMatch(ideaId) || !StoryRunIdPattern().IsMatch(request.StoryRunId ?? ""))
            return Task.FromResult(NotFoundResult());
        return RunAsync(id, async () =>
        {
            await styles.LinkStoryAsync(currentUser.UserId, id, ideaId, request.StoryRunId!, ct);
            return await styles.GetAsync(currentUser.UserId, id, ct);
        }, limited: false, ai: false, ct);
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(string id, CancellationToken ct)
    {
        if (!ProfileIdPattern().IsMatch(id) || !await styles.DeleteAsync(currentUser.UserId, id, ct))
        {
            const string missing = "That channel style isn't in your studio.";
            return NotFound(ApiResponse<object>.Fail(missing, new ApiError("style-not-found", missing)));
        }
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }

    private async Task<ActionResult<ApiResponse<ChannelStyleResponse>>> RunAsync(
        string? id, Func<Task<ChannelStyleProfile>> work, bool limited, bool ai, CancellationToken ct)
    {
        if (id is not null && !ProfileIdPattern().IsMatch(id)) return NotFoundResult();
        if (ai)
        {
            var (allowed, reason) = access.CheckAiQuota(currentUser);
            if (!allowed) return Fail(StatusCodes.Status403Forbidden, "ai-not-allowed", reason ?? "AI use is not available.");
        }
        if (limited && !await Slots.WaitAsync(TimeSpan.FromSeconds(20), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "channel-style-busy", "Other channel studies are running. Try again in a minute.");
        try
        {
            var profile = await work();
            return Ok(ApiResponse<ChannelStyleResponse>.Ok(ChannelStyleResponse.From(profile)));
        }
        catch (ChannelStyleException ex) when (ex.NotFound)
        {
            return StatusCode(StatusCodes.Status404NotFound,
                ApiResponse<ChannelStyleResponse>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)));
        }
        catch (ChannelStyleException ex)
        {
            var status = ex.Code switch
            {
                "youtube-quota" => StatusCodes.Status429TooManyRequests,
                "youtube-not-configured" or "video-reader-not-configured" or "ideas-ai-unavailable" => StatusCodes.Status503ServiceUnavailable,
                "youtube-unreachable" or "youtube-failed" or "ideas-ai-failed" => StatusCodes.Status502BadGateway,
                _ => StatusCodes.Status400BadRequest
            };
            return StatusCode(status, ApiResponse<ChannelStyleResponse>.Fail(ex.Message, new ApiError(ex.Code, ex.Message)));
        }
        finally
        {
            if (limited) Slots.Release();
        }
    }

    private ObjectResult Fail(int status, string code, string message) =>
        StatusCode(status, ApiResponse<ChannelStyleResponse>.Fail(message, new ApiError(code, message)));

    private ActionResult<ApiResponse<ChannelStyleResponse>> NotFoundResult()
    {
        const string missing = "That channel style isn't in your studio.";
        return NotFound(ApiResponse<ChannelStyleResponse>.Fail(missing, new ApiError("style-not-found", missing)));
    }
}

public sealed record ChannelStyleStudyRequest
{
    /// <summary>A channel link, @handle, UC… id or name.</summary>
    [Required, StringLength(ChannelStyleRules.MaxInputChars, MinimumLength = 2)]
    public string Channel { get; init; } = string.Empty;

    /// <summary>The person confirms the channel is theirs or that they have its owner's permission to analyse its videos.</summary>
    public bool VideoAnalysisPermitted { get; init; }

    public bool Fresh { get; init; }
}

public sealed record ChannelStyleIdeasBody
{
    [Range(1, 10)]
    public int Count { get; init; } = 6;

    [RegularExpression("^(2d|3d)$")]
    public string? Look { get; init; } = "2d";

    [RegularExpression("^(Vertical|Wide)$")]
    public string? Format { get; init; }

    [StringLength(600)]
    public string? CastNote { get; init; }

    [StringLength(600)]
    public string? Notes { get; init; }
}

public sealed record ChannelStyleLinkStoryBody
{
    [Required, StringLength(64)]
    public string? StoryRunId { get; init; }
}

public sealed record ChannelStyleListItem(
    string Id, string ChannelId, string ChannelTitle, string? Handle, string? ChannelThumbnailUrl, long? Subscribers,
    string Format, int VideosRead, int VideosWatched, int IdeaCount, DateTime UpdatedAtUtc)
{
    public static ChannelStyleListItem From(ChannelStyleProfile p) => new(
        p.Id, p.ChannelId, p.ChannelTitle, p.Handle, p.ChannelThumbnailUrl, p.Subscribers, p.Style.Format,
        p.Metadata.VideosRead, p.Style.VideosWatched, p.Ideas.Count, p.UpdatedAtUtc);
}

/// <summary>A profile as the page shows it. The owner's user id is left out.</summary>
public sealed record ChannelStyleResponse(
    string Id,
    string ChannelId,
    string ChannelTitle,
    string? Handle,
    string? ChannelThumbnailUrl,
    long? Subscribers,
    long? TotalViews,
    long? TotalVideos,
    IReadOnlyList<ChannelStyleVideo> Videos,
    ChannelMetadataPatterns Metadata,
    bool VideoAnalysisPermitted,
    IReadOnlyList<string> SampleVideoIds,
    IReadOnlyList<ChannelVideoStyleRead> VideoReads,
    ChannelStyleSummary Style,
    IReadOnlyList<ChannelStyleIdea> Ideas,
    DateTime FetchedAtUtc,
    DateTime? AnalysedAtUtc,
    string? LastError,
    DateTime UpdatedAtUtc)
{
    public static ChannelStyleResponse From(ChannelStyleProfile p) => new(
        p.Id, p.ChannelId, p.ChannelTitle, p.Handle, p.ChannelThumbnailUrl, p.Subscribers, p.TotalViews, p.TotalVideos,
        p.Videos, p.Metadata, p.VideoAnalysisPermittedAtUtc.HasValue, p.SampleVideoIds, p.VideoReads, p.Style,
        p.Ideas, p.FetchedAtUtc, p.AnalysedAtUtc, p.LastError, p.UpdatedAtUtc);
}
