using AnimStudio.Api.Common;
using AnimStudio.Application.MachineLearning;
using AnimStudio.Application.Security;
using AnimStudio.Domain.MachineLearning;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Local-first Machine Learning Studio API: trains and serves 5 on-machine ML models
/// (YouTube Performance Ridge Regression, Bilingual Emotion Naive Bayes + Active Learning,
/// 384-dim Semantic Studio Recommender, Viral Shorts Highlight Scorer, and AI Provider UCB1 Bandit)
/// directly on the user's MongoDB studio data with zero paid API dependency.
/// </summary>
[ApiController]
[Route("api/ml")]
public sealed class MachineLearningController(
    IStudioMlService ml,
    ICurrentUser currentUser) : ControllerBase
{
    public sealed record TrainRequest(string? ModelKey);

    [HttpGet("overview")]
    public async Task<ActionResult<ApiResponse<MlOverviewDto>>> Overview(CancellationToken ct) =>
        Ok(ApiResponse<MlOverviewDto>.Ok(await ml.GetOverviewAsync(currentUser.UserId, ct)));

    [HttpPost("train")]
    public async Task<ActionResult<ApiResponse<MlOverviewDto>>> Train(
        [FromBody] TrainRequest? body, CancellationToken ct) =>
        Ok(ApiResponse<MlOverviewDto>.Ok(await ml.TrainAllAsync(currentUser.UserId, body?.ModelKey, ct)));

    [HttpPost("predict/youtube")]
    public async Task<ActionResult<ApiResponse<YouTubeMlPredictionReport>>> PredictYouTube(
        [FromBody] MlYouTubePredictRequest? request, CancellationToken ct)
    {
        if (request?.CandidateTitles is not { Count: > 0 } || request.CandidateTitles.All(string.IsNullOrWhiteSpace))
        {
            return BadRequest(ApiResponse<YouTubeMlPredictionReport>.Fail(
                "Enter at least one candidate title to score.",
                new ApiError("titles-required", "Enter at least one candidate title to score.", "candidateTitles")));
        }

        var report = await ml.PredictYouTubeAsync(currentUser.UserId, request, ct);
        return Ok(ApiResponse<YouTubeMlPredictionReport>.Ok(report));
    }

    [HttpPost("predict/emotion")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MlEmotionLineResult>>>> PredictEmotion(
        [FromBody] MlEmotionPredictRequest? request, CancellationToken ct)
    {
        if (request is null || (string.IsNullOrWhiteSpace(request.ProjectId) && (request.Lines is not { Count: > 0 })))
        {
            return BadRequest(ApiResponse<IReadOnlyList<MlEmotionLineResult>>.Fail(
                "Provide dialogue lines or pick a project to classify.",
                new ApiError("input-required", "Provide dialogue lines or pick a project to classify.")));
        }

        var results = await ml.PredictEmotionsAsync(currentUser.UserId, request, ct);
        return Ok(ApiResponse<IReadOnlyList<MlEmotionLineResult>>.Ok(results));
    }

    [HttpPost("feedback/emotion")]
    public async Task<ActionResult<ApiResponse<MlFeedbackSample>>> RecordEmotionFeedback(
        [FromBody] MlEmotionFeedbackRequest? request, CancellationToken ct)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Text) || string.IsNullOrWhiteSpace(request.CorrectedLabel))
        {
            return BadRequest(ApiResponse<MlFeedbackSample>.Fail(
                "Text and corrected emotion label are required.",
                new ApiError("feedback-invalid", "Text and corrected emotion label are required.")));
        }

        try
        {
            var saved = await ml.RecordEmotionFeedbackAsync(currentUser.UserId, request, ct);
            return Ok(ApiResponse<MlFeedbackSample>.Ok(saved));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<MlFeedbackSample>.Fail(
                ex.Message, new ApiError("feedback-invalid", ex.Message)));
        }
    }

    [HttpGet("feedback")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MlFeedbackSample>>>> ListFeedback(
        [FromQuery] string? modelKey, [FromQuery] int limit = 100, CancellationToken ct = default) =>
        Ok(ApiResponse<IReadOnlyList<MlFeedbackSample>>.Ok(
            await ml.ListFeedbackAsync(currentUser.UserId, modelKey, limit, ct)));

    [HttpDelete("feedback/{id}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteFeedback(string id, CancellationToken ct)
    {
        var deleted = await ml.DeleteFeedbackAsync(currentUser.UserId, id, ct);
        if (!deleted)
            return NotFound(ApiResponse<object>.Fail("Feedback sample not found.", new ApiError("not-found", "Feedback sample not found.")));
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }

    [HttpPost("recommend/semantic")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SemanticRecommendation>>>> RecommendSemantic(
        [FromBody] MlSemanticRecommendRequest? request, CancellationToken ct)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Query))
        {
            return BadRequest(ApiResponse<IReadOnlyList<SemanticRecommendation>>.Fail(
                "Enter a scene idea, mood, or search phrase.",
                new ApiError("query-required", "Enter a scene idea, mood, or search phrase.", "query")));
        }

        var results = await ml.RecommendSemanticAsync(currentUser.UserId, request, ct);
        return Ok(ApiResponse<IReadOnlyList<SemanticRecommendation>>.Ok(results));
    }

    [HttpPost("predict/highlights")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<HighlightCandidate>>>> PredictHighlights(
        [FromBody] MlHighlightPredictRequest? request, CancellationToken ct)
    {
        if (request is null || (string.IsNullOrWhiteSpace(request.ProjectId) && string.IsNullOrWhiteSpace(request.RawScript)))
        {
            return BadRequest(ApiResponse<IReadOnlyList<HighlightCandidate>>.Fail(
                "Pick a project or paste a script to score viral Shorts highlights.",
                new ApiError("input-required", "Pick a project or paste a script to score viral Shorts highlights.")));
        }

        var candidates = await ml.ScoreHighlightsAsync(currentUser.UserId, request, ct);
        return Ok(ApiResponse<IReadOnlyList<HighlightCandidate>>.Ok(candidates));
    }

    [HttpGet("ai-routing")]
    public async Task<ActionResult<ApiResponse<AiRoutingBanditReport>>> AiRouting(CancellationToken ct) =>
        Ok(ApiResponse<AiRoutingBanditReport>.Ok(await ml.AnalyzeAiRoutingAsync(ct)));
}
