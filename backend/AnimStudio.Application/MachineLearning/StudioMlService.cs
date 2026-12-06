using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Options;
using AnimStudio.Application.Songs;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.MachineLearning;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Application.MachineLearning;

public sealed record MlModelCardDto(
    string ModelKey,
    string DisplayName,
    string Algorithm,
    string Status,
    int SampleCount,
    int UserFeedbackCount,
    string PrimaryMetricName,
    double PrimaryMetricValue,
    string? SecondaryMetricName,
    double? SecondaryMetricValue,
    DateTime TrainedAtUtc,
    string Description);

public sealed record MlOverviewDto(
    bool RunsLocally,
    int TotalModels,
    int TotalFeedbackSamples,
    DateTime RefreshedAtUtc,
    IReadOnlyList<MlModelCardDto> Models,
    IReadOnlyList<MlChannelOptionDto> Channels,
    IReadOnlyList<MlProjectOptionDto> Projects);

public sealed record MlChannelOptionDto(string ChannelId, string ChannelTitle, int VideoCount);
public sealed record MlProjectOptionDto(string Id, string Name);

public sealed record MlYouTubePredictRequest(
    string? ChannelId,
    IReadOnlyList<string> CandidateTitles,
    IReadOnlyList<string>? Tags,
    double DurationSeconds,
    DateTime? ScheduledAtUtc);

public sealed record MlEmotionPredictRequest(
    IReadOnlyList<string>? Lines,
    string? ProjectId);

public sealed record MlEmotionLineResult(
    int Index,
    string? ContextLabel,
    EmotionPrediction Prediction);

public sealed record MlEmotionFeedbackRequest(
    string Text,
    string? PredictedLabel,
    string CorrectedLabel,
    double? OriginalConfidence);

public sealed record MlSemanticRecommendRequest(
    string Query,
    IReadOnlyList<string>? ItemTypes,
    int TopK = 18);

public sealed record MlHighlightPredictRequest(
    string? ProjectId,
    string? RawScript,
    int TopK = 6);

public interface IStudioMlService
{
    Task<MlOverviewDto> GetOverviewAsync(string userId, CancellationToken ct);
    Task<MlOverviewDto> TrainAllAsync(string userId, string? modelKey, CancellationToken ct);
    Task<YouTubeMlPredictionReport> PredictYouTubeAsync(string userId, MlYouTubePredictRequest request, CancellationToken ct);
    Task<IReadOnlyList<MlEmotionLineResult>> PredictEmotionsAsync(string userId, MlEmotionPredictRequest request, CancellationToken ct);
    Task<MlFeedbackSample> RecordEmotionFeedbackAsync(string userId, MlEmotionFeedbackRequest request, CancellationToken ct);
    Task<IReadOnlyList<MlFeedbackSample>> ListFeedbackAsync(string userId, string? modelKey, int limit, CancellationToken ct);
    Task<bool> DeleteFeedbackAsync(string userId, string feedbackId, CancellationToken ct);
    Task<IReadOnlyList<SemanticRecommendation>> RecommendSemanticAsync(string userId, MlSemanticRecommendRequest request, CancellationToken ct);
    Task<IReadOnlyList<HighlightCandidate>> ScoreHighlightsAsync(string userId, MlHighlightPredictRequest request, CancellationToken ct);
    Task<AiRoutingBanditReport> AnalyzeAiRoutingAsync(CancellationToken ct);
}

/// <summary>Singleton in-memory cache of trained local ML models per user (invalidated on retrain or feedback).</summary>
public sealed class MlModelCache
{
    internal sealed record CachedEmotionModel(EmotionClassifierMlEngine.TrainedModel Model, DateTime ExpiresAtUtc);
    internal sealed record CachedYouTubeModel(YouTubePerformanceMlEngine.TrainedModel Model, DateTime ExpiresAtUtc);
    internal sealed record CachedSemanticIndex(SemanticRecommenderMlEngine.SemanticIndex Index, DateTime ExpiresAtUtc);

    internal ConcurrentDictionary<string, CachedEmotionModel> Emotions { get; } = new(StringComparer.Ordinal);
    internal ConcurrentDictionary<string, CachedYouTubeModel> YouTube { get; } = new(StringComparer.Ordinal);
    internal ConcurrentDictionary<string, CachedSemanticIndex> Semantic { get; } = new(StringComparer.Ordinal);
}

/// <summary>
/// Orchestrates AnimStudio's 5 local machine learning engines, handles MongoDB data ingestion,
/// active-learning feedback persistence, in-memory model caching, and versioned snapshot saving
/// to <see cref="IObjectStore"/> under <c>ml/models/</c>.
/// </summary>
public sealed class StudioMlService(
    YouTubePerformanceMlEngine youtubeEngine,
    EmotionClassifierMlEngine emotionEngine,
    SemanticRecommenderMlEngine semanticEngine,
    HighlightScorerMlEngine highlightEngine,
    AiRoutingBanditMlEngine banditEngine,
    IMlRepository mlRepo,
    IYouTubeChannelAnalysisRepository ytAnalyses,
    IEffectClipRepository effects,
    IProjectRepository projects,
    ISceneRepository scenes,
    IAiUsageRepository aiUsage,
    IStudioReferenceVaultService vault,
    SongLibrary songs,
    IObjectStore objectStore,
    IOptionsMonitor<AiOptions> aiOptions,
    TimeProvider clock,
    ILogger<StudioMlService> logger,
    MlModelCache? cache = null) : IStudioMlService
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { WriteIndented = false };
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(30);

    private readonly MlModelCache _cache = cache ?? new MlModelCache();

    public Task<MlOverviewDto> GetOverviewAsync(string userId, CancellationToken ct) =>
        BuildOverviewAsync(userId, forceRetrain: false, modelKeyFilter: null, ct);

    public Task<MlOverviewDto> TrainAllAsync(string userId, string? modelKey, CancellationToken ct) =>
        BuildOverviewAsync(userId, forceRetrain: true, modelKeyFilter: modelKey, ct);

    public async Task<YouTubeMlPredictionReport> PredictYouTubeAsync(
        string userId, MlYouTubePredictRequest request, CancellationToken ct)
    {
        var channelId = string.IsNullOrWhiteSpace(request.ChannelId) ? null : request.ChannelId.Trim();
        var model = await GetOrTrainYouTubeModelAsync(userId, channelId, force: false, ct).ConfigureAwait(false);
        var scheduled = request.ScheduledAtUtc ?? clock.GetUtcNow().UtcDateTime;
        var tags = request.Tags ?? [];
        var candidates = request.CandidateTitles ?? [];
        return youtubeEngine.PredictAndRank(model, candidates, tags, request.DurationSeconds, scheduled);
    }

    public async Task<IReadOnlyList<MlEmotionLineResult>> PredictEmotionsAsync(
        string userId, MlEmotionPredictRequest request, CancellationToken ct)
    {
        var model = await GetOrTrainEmotionModelAsync(userId, force: false, ct).ConfigureAwait(false);
        var results = new List<MlEmotionLineResult>();

        if (!string.IsNullOrWhiteSpace(request.ProjectId))
        {
            var project = await projects.GetAsync(request.ProjectId.Trim(), ct).ConfigureAwait(false);
            if (project is not null && string.Equals(project.UserId, userId, StringComparison.Ordinal))
            {
                var projectScenes = await scenes.ListByProjectAsync(project.Id, ct).ConfigureAwait(false);
                var idx = 0;
                foreach (var scene in projectScenes.OrderBy(s => s.SceneNumber))
                {
                    var text = BuildSceneText(scene);
                    if (string.IsNullOrWhiteSpace(text)) continue;
                    results.Add(new MlEmotionLineResult(
                        ++idx,
                        $"Scene {scene.SceneNumber}: {scene.Title ?? "Untitled"}",
                        emotionEngine.Predict(model, text)));
                }
                return results;
            }
        }

        var lines = (request.Lines ?? [])
            .Select(l => l?.Trim() ?? string.Empty)
            .Where(l => l.Length > 0)
            .Take(80)
            .ToList();

        for (var i = 0; i < lines.Count; i++)
        {
            results.Add(new MlEmotionLineResult(
                i + 1,
                $"Line {i + 1}",
                emotionEngine.Predict(model, lines[i])));
        }
        return results;
    }

    public async Task<MlFeedbackSample> RecordEmotionFeedbackAsync(
        string userId, MlEmotionFeedbackRequest request, CancellationToken ct)
    {
        var label = EmotionClassifierMlEngine.NormalizeLabel(request.CorrectedLabel)
            ?? throw new ArgumentException($"Unknown emotion label '{request.CorrectedLabel}'. Allowed: {string.Join(", ", EmotionClassifierMlEngine.Labels)}");

        var text = request.Text?.Trim() ?? string.Empty;
        if (text.Length < 2 || text.Length > 1200)
            throw new ArgumentException("Feedback text must be between 2 and 1200 characters.");

        var sample = new MlFeedbackSample
        {
            Id = $"mlf_{Guid.NewGuid():N}",
            UserId = userId,
            ModelKey = EmotionClassifierMlEngine.ModelKey,
            Text = text,
            PredictedLabel = EmotionClassifierMlEngine.NormalizeLabel(request.PredictedLabel),
            CorrectedLabel = label,
            OriginalConfidence = request.OriginalConfidence,
            CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };

        await mlRepo.AddFeedbackAsync(sample, ct).ConfigureAwait(false);
        // Immediate active-learning retrain so the next prediction reflects the correction right away.
        await GetOrTrainEmotionModelAsync(userId, force: true, ct).ConfigureAwait(false);
        return sample;
    }

    public Task<IReadOnlyList<MlFeedbackSample>> ListFeedbackAsync(
        string userId, string? modelKey, int limit, CancellationToken ct) =>
        mlRepo.ListFeedbackAsync(userId, modelKey, Math.Clamp(limit, 1, 200), ct);

    public async Task<bool> DeleteFeedbackAsync(string userId, string feedbackId, CancellationToken ct)
    {
        var deleted = await mlRepo.DeleteFeedbackAsync(userId, feedbackId, ct).ConfigureAwait(false);
        if (deleted) _cache.Emotions.TryRemove(userId, out _);
        return deleted;
    }

    public async Task<IReadOnlyList<SemanticRecommendation>> RecommendSemanticAsync(
        string userId, MlSemanticRecommendRequest request, CancellationToken ct)
    {
        var index = await GetOrBuildSemanticIndexAsync(userId, force: false, ct).ConfigureAwait(false);
        return semanticEngine.Recommend(index, request.Query, request.ItemTypes, request.TopK);
    }

    public async Task<IReadOnlyList<HighlightCandidate>> ScoreHighlightsAsync(
        string userId, MlHighlightPredictRequest request, CancellationToken ct)
    {
        var emotionModel = await GetOrTrainEmotionModelAsync(userId, force: false, ct).ConfigureAwait(false);
        var inputs = new List<HighlightSegmentInput>();

        if (!string.IsNullOrWhiteSpace(request.ProjectId))
        {
            var project = await projects.GetAsync(request.ProjectId.Trim(), ct).ConfigureAwait(false);
            if (project is not null && string.Equals(project.UserId, userId, StringComparison.Ordinal))
            {
                var num = project.Settings?.FrameRateNum ?? 30;
                var den = project.Settings?.FrameRateDen ?? 1;
                var fps = num > 0 && den > 0 ? (double)num / den : 30.0;
                var projectScenes = await scenes.ListByProjectAsync(project.Id, ct).ConfigureAwait(false);
                foreach (var scene in projectScenes.OrderBy(s => s.SceneNumber))
                {
                    var text = BuildSceneText(scene);
                    if (string.IsNullOrWhiteSpace(text)) continue;
                    var sec = scene.DurationFrames > 0 ? (double)scene.DurationFrames / fps : 0;
                    inputs.Add(new HighlightSegmentInput(
                        scene.SceneNumber,
                        scene.Title ?? $"Scene {scene.SceneNumber}",
                        text,
                        sec,
                        Math.Max(1, scene.Dialogue.Count)));
                }
            }
        }
        else if (!string.IsNullOrWhiteSpace(request.RawScript))
        {
            var blocks = request.RawScript
                .Split(["\r\n\r\n", "\n\n"], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (blocks.Length <= 1)
            {
                blocks = request.RawScript
                    .Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            }

            for (var i = 0; i < Math.Min(blocks.Length, 120); i++)
            {
                var lines = blocks[i].Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
                inputs.Add(new HighlightSegmentInput(
                    i + 1,
                    $"Segment {i + 1}",
                    blocks[i],
                    0,
                    lines.Length));
            }
        }

        return highlightEngine.ScoreHighlights(emotionModel, inputs, request.TopK);
    }

    public async Task<AiRoutingBanditReport> AnalyzeAiRoutingAsync(CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var since = now.AddDays(-30);
        var recent = await aiUsage.ListRecentAsync(since, maxCount: 2500, ct).ConfigureAwait(false);
        var opts = aiOptions.CurrentValue;
        var chains = Enum.GetValues<AiCapability>()
            .ToDictionary(c => c, c => opts.ChainFor(c));
        return banditEngine.Analyze(recent, chains, now, windowDays: 30);
    }

    // --- internal training & persistence -------------------------------------------------

    private async Task<MlOverviewDto> BuildOverviewAsync(
        string userId, bool forceRetrain, string? modelKeyFilter, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        bool ShouldForce(string key) =>
            forceRetrain && (string.IsNullOrWhiteSpace(modelKeyFilter) || string.Equals(modelKeyFilter, key, StringComparison.OrdinalIgnoreCase));

        var ytTask = GetOrTrainYouTubeModelAsync(userId, channelId: null, force: ShouldForce(YouTubePerformanceMlEngine.ModelKey), ct);
        var emoTask = GetOrTrainEmotionModelAsync(userId, force: ShouldForce(EmotionClassifierMlEngine.ModelKey), ct);
        var semTask = GetOrBuildSemanticIndexAsync(userId, force: ShouldForce(SemanticRecommenderMlEngine.ModelKey), ct);
        var banditTask = AnalyzeAiRoutingAsync(ct);
        var analysesTask = ytAnalyses.ListByUserAsync(userId, ct);
        var projectsTask = projects.ListSummariesByUserAsync(userId, ct);

        await Task.WhenAll(ytTask, emoTask, semTask, banditTask, analysesTask, projectsTask).ConfigureAwait(false);

        var yt = ytTask.Result;
        var emo = emoTask.Result;
        var sem = semTask.Result;
        var bandit = banditTask.Result;
        var analyses = analysesTask.Result;
        var projList = projectsTask.Result;

        var cards = new List<MlModelCardDto>
        {
            new(
                YouTubePerformanceMlEngine.ModelKey,
                "YouTube Performance & Schedule Predictor",
                YouTubePerformanceMlEngine.AlgorithmName,
                yt.SampleCount >= 6 ? "Channel-Trained" : "Warm-Start Priors",
                yt.SampleCount,
                0,
                yt.SampleCount >= 6 ? "R²" : "Prior Features",
                yt.SampleCount >= 6 ? yt.R2 : 18,
                yt.SampleCount >= 6 ? "MAE (log-views)" : "Channel Blend",
                yt.SampleCount >= 6 ? yt.Mae : 0,
                yt.TrainedAtUtc,
                "Predicts title/format performance, ranks A/B title variants with feature impact explanations, and learns optimal publish windows."),
            new(
                EmotionClassifierMlEngine.ModelKey,
                "Bilingual Emotion & Expression Classifier",
                EmotionClassifierMlEngine.AlgorithmName,
                "Trained + Active Learning",
                emo.SeedSampleCount + emo.UserFeedbackCount,
                emo.UserFeedbackCount,
                "5-Fold Accuracy",
                Math.Round(emo.CrossValAccuracy * 100.0, 1),
                "Macro-F1",
                Math.Round(emo.CrossValMacroF1 * 100.0, 1),
                emo.TrainedAtUtc,
                "Classifies English, Hindi, and Hinglish lines into 7 emotions to drive cartoon expressions, camera punch, SFX mood, and TTS style."),
            new(
                SemanticRecommenderMlEngine.ModelKey,
                "Semantic Studio Recommender",
                SemanticRecommenderMlEngine.AlgorithmName,
                sem.Entries.Count > 0 ? "Indexed" : "Awaiting Studio Assets",
                sem.Entries.Count,
                0,
                "Vector Dims",
                SemanticRecommenderMlEngine.EmbeddingDimensions,
                "Vocab Features",
                sem.IdfWeights.Count,
                sem.BuiltAtUtc,
                "384-dim bilingual dense embeddings across Effects/Memes/SFX, Vault Cast & Backgrounds, Songs, and Projects for meaning-based search."),
            new(
                HighlightScorerMlEngine.ModelKey,
                "Viral Shorts Hook & Highlight Scorer",
                HighlightScorerMlEngine.AlgorithmName,
                "Ready",
                emo.SeedSampleCount + emo.UserFeedbackCount,
                emo.UserFeedbackCount,
                "Target Window",
                32.0,
                "Features",
                6.0,
                emo.TrainedAtUtc,
                "Scores project scenes or scripts into ranked 15–58s viral Shorts candidates based on opening hook, emotional peaks, and cadence."),
            new(
                AiRoutingBanditMlEngine.ModelKey,
                "AI Provider Routing Bandit",
                AiRoutingBanditMlEngine.AlgorithmName,
                bandit.ObservedCalls > 0 ? "Learning Live" : "Exploration Prior",
                bandit.ObservedCalls,
                0,
                "Window (days)",
                bandit.WindowDays,
                "Capabilities",
                bandit.Capabilities.Count,
                bandit.ComputedAtUtc,
                "Tracks decayed success rate, P50/P95 latency, and cache efficiency across AI usage logs to recommend optimal provider chains.")
        };

        if (forceRetrain)
        {
            foreach (var card in cards)
            {
                if (!string.IsNullOrWhiteSpace(modelKeyFilter) && !string.Equals(card.ModelKey, modelKeyFilter, StringComparison.OrdinalIgnoreCase))
                    continue;
                await PersistSnapshotAsync(userId, card, ct).ConfigureAwait(false);
            }
        }

        var channelOptions = analyses
            .Select(a => new MlChannelOptionDto(a.ChannelId, string.IsNullOrWhiteSpace(a.ChannelTitle) ? a.ChannelId : a.ChannelTitle, a.Videos.Count))
            .OrderByDescending(c => c.VideoCount)
            .ToList();

        var projectOptions = projList
            .Take(60)
            .Select(p => new MlProjectOptionDto(p.Id, p.Name))
            .ToList();

        return new MlOverviewDto(
            RunsLocally: true,
            TotalModels: cards.Count,
            TotalFeedbackSamples: emo.UserFeedbackCount,
            RefreshedAtUtc: now,
            Models: cards,
            Channels: channelOptions,
            Projects: projectOptions);
    }

    private async Task<YouTubePerformanceMlEngine.TrainedModel> GetOrTrainYouTubeModelAsync(
        string userId, string? channelId, bool force, CancellationToken ct)
    {
        var key = $"{userId}:{channelId ?? "*"}";
        var now = clock.GetUtcNow().UtcDateTime;
        if (!force && _cache.YouTube.TryGetValue(key, out var cached) && cached.ExpiresAtUtc > now)
            return cached.Model;

        var analyses = await ytAnalyses.ListByUserAsync(userId, ct).ConfigureAwait(false);
        var obs = YouTubePerformanceMlEngine.FromAnalyses(analyses, channelId);
        var title = channelId is not null
            ? analyses.FirstOrDefault(a => string.Equals(a.ChannelId, channelId, StringComparison.OrdinalIgnoreCase))?.ChannelTitle
            : (analyses.Count == 1 ? analyses[0].ChannelTitle : "All Connected Channels");

        var trained = youtubeEngine.Train(channelId, title, obs, now);
        _cache.YouTube[key] = new MlModelCache.CachedYouTubeModel(trained, now.Add(CacheTtl));
        return trained;
    }

    private async Task<EmotionClassifierMlEngine.TrainedModel> GetOrTrainEmotionModelAsync(
        string userId, bool force, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        if (!force && _cache.Emotions.TryGetValue(userId, out var cached) && cached.ExpiresAtUtc > now)
            return cached.Model;

        var feedback = await mlRepo.ListFeedbackAsync(userId, EmotionClassifierMlEngine.ModelKey, 500, ct).ConfigureAwait(false);
        var trained = emotionEngine.Train(feedback, now);
        _cache.Emotions[userId] = new MlModelCache.CachedEmotionModel(trained, now.Add(CacheTtl));
        return trained;
    }

    private async Task<SemanticRecommenderMlEngine.SemanticIndex> GetOrBuildSemanticIndexAsync(
        string userId, bool force, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        if (!force && _cache.Semantic.TryGetValue(userId, out var cached) && cached.ExpiresAtUtc > now)
            return cached.Index;

        var corpus = new List<SemanticCorpusItem>();

        try
        {
            var effectList = await effects.ListByUserAsync(userId, limit: 300, ct).ConfigureAwait(false);
            foreach (var fx in effectList)
            {
                corpus.Add(new SemanticCorpusItem(
                    "Effect",
                    fx.Id,
                    fx.Name,
                    fx.Description,
                    fx.Category.ToString(),
                    "/effects",
                    $"{fx.Description} {string.Join(' ', fx.Scopes)}",
                    fx.Tags));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "ML semantic indexer could not read effects for {UserId}.", userId);
        }

        try
        {
            var chars = await vault.ListUserCharactersAsync(userId, ct).ConfigureAwait(false);
            foreach (var c in chars.Take(200))
            {
                corpus.Add(new SemanticCorpusItem(
                    "VaultCharacter",
                    c.Id,
                    c.Name,
                    c.Description ?? c.Clothes,
                    c.Gender ?? "Character",
                    "/studio-vault",
                    $"{c.Description} {c.Hair} {c.Clothes} {c.AdditionalDetails} {c.VoicePreset} {string.Join(' ', c.Aliases)}",
                    c.Aliases));
            }

            var bgs = await vault.ListUserBackgroundsAsync(userId, ct).ConfigureAwait(false);
            foreach (var bg in bgs.Take(200))
            {
                corpus.Add(new SemanticCorpusItem(
                    "VaultBackground",
                    bg.AssetId,
                    bg.Name,
                    bg.SettingTag ?? bg.ProjectName,
                    bg.SettingTag ?? "Background",
                    "/studio-vault",
                    $"{bg.Name} {bg.SettingTag} {bg.ProjectName}",
                    bg.SettingTag is null ? [] : [bg.SettingTag]));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "ML semantic indexer could not read Creative Vault for {UserId}.", userId);
        }

        try
        {
            var songList = await songs.ListAsync(userId, ct).ConfigureAwait(false);
            foreach (var song in songList.Take(100))
            {
                corpus.Add(new SemanticCorpusItem(
                    "Song",
                    song.Id,
                    song.Title,
                    $"{song.Style} · {song.Mood}",
                    song.Language,
                    "/songs",
                    $"{song.Theme} {song.Style} {song.Mood} {song.Lyrics}",
                    [song.Language, song.Style]));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "ML semantic indexer could not read songs for {UserId}.", userId);
        }

        try
        {
            var projectList = await projects.ListAsync(userId, ct).ConfigureAwait(false);
            foreach (var proj in projectList.Take(150))
            {
                corpus.Add(new SemanticCorpusItem(
                    "Project",
                    proj.Id,
                    proj.Name,
                    proj.Description,
                    proj.Status.ToString(),
                    $"/projects/{proj.Id}/scenes",
                    $"{proj.Name} {proj.Description}",
                    []));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "ML semantic indexer could not read projects for {UserId}.", userId);
        }

        var index = semanticEngine.BuildIndex(corpus, now);
        _cache.Semantic[userId] = new MlModelCache.CachedSemanticIndex(index, now.Add(CacheTtl));
        return index;
    }

    private async Task PersistSnapshotAsync(string userId, MlModelCardDto card, CancellationToken ct)
    {
        var storageKey = $"ml/models/{SanitizePathSegment(userId)}/{card.ModelKey}.json";
        try
        {
            var bytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(card, Json));
            await using var ms = new MemoryStream(bytes, writable: false);
            await objectStore.SaveAsync(storageKey, ms, "application/json", ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not save ML model artifact {StorageKey}.", storageKey);
            storageKey = string.Empty;
        }

        try
        {
            await mlRepo.UpsertSnapshotAsync(new MlTrainingSnapshot
            {
                Id = $"{userId}:{card.ModelKey}",
                UserId = userId,
                ModelKey = card.ModelKey,
                DisplayName = card.DisplayName,
                Algorithm = card.Algorithm,
                SampleCount = card.SampleCount,
                UserFeedbackCount = card.UserFeedbackCount,
                PrimaryMetricName = card.PrimaryMetricName,
                PrimaryMetricValue = card.PrimaryMetricValue,
                SecondaryMetricName = card.SecondaryMetricName,
                SecondaryMetricValue = card.SecondaryMetricValue,
                StorageKey = string.IsNullOrEmpty(storageKey) ? null : storageKey,
                TrainedAtUtc = card.TrainedAtUtc
            }, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not save ML training snapshot for {ModelKey}.", card.ModelKey);
        }
    }

    private static string BuildSceneText(Domain.Scenes.Scene scene)
    {
        var sb = new StringBuilder();
        if (!string.IsNullOrWhiteSpace(scene.Title)) sb.Append(scene.Title).Append(". ");
        if (!string.IsNullOrWhiteSpace(scene.Description)) sb.Append(scene.Description).Append(' ');
        foreach (var line in scene.Dialogue)
        {
            if (!string.IsNullOrWhiteSpace(line.Text))
                sb.Append(line.Text).Append(' ');
        }
        return sb.ToString().Trim();
    }

    private static string SanitizePathSegment(string value)
    {
        var sb = new StringBuilder(value.Length);
        foreach (var ch in value)
            sb.Append(char.IsLetterOrDigit(ch) || ch is '-' or '_' ? ch : '_');
        return sb.Length == 0 ? "local" : sb.ToString();
    }
}
