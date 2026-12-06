using AnimStudio.Domain.Publishing;

namespace AnimStudio.Application.MachineLearning;

public sealed record YouTubeMlFeatureImpact(
    string Feature,
    string Label,
    double Impact,
    string Direction);

public sealed record YouTubeTitleScoreResult(
    string Title,
    double Score,
    string Tier,
    long EstimatedViews,
    double ChannelBaselineViews,
    string Confidence,
    IReadOnlyList<YouTubeMlFeatureImpact> TopFactors,
    IReadOnlyList<string> Suggestions);

public sealed record YouTubeScheduleSlot(
    int DayOfWeek,
    string DayName,
    int HourBucketStart,
    string WindowLabel,
    double Score,
    int SampleCount);

public sealed record YouTubeMlPredictionReport(
    string? ChannelId,
    string? ChannelTitle,
    int TrainingSampleCount,
    double ModelR2,
    double ModelMae,
    double BlendWeightChannel,
    IReadOnlyList<YouTubeTitleScoreResult> RankedCandidates,
    IReadOnlyList<YouTubeScheduleSlot> BestScheduleSlots,
    DateTime TrainedAtUtc);

/// <summary>
/// Trains an L2-regularized Ridge Regression model directly on a creator's YouTube channel history
/// (blended via Empirical Bayes shrinkage with creator priors on cold start) to score candidate
/// titles/formats/schedules, rank A/B title variants, explain feature contributions, and learn
/// optimal publish time slots per channel.
/// </summary>
public sealed class YouTubePerformanceMlEngine
{
    public const string ModelKey = "youtube-performance-ridge";
    public const string AlgorithmName = "L2 Ridge Regression + Empirical Bayes Shrinkage";

    private static readonly string[] FeatureNames =
    [
        "title_len_sweetspot",
        "word_count_opt",
        "has_question",
        "has_exclamation",
        "has_separator",
        "has_number",
        "devanagari_ratio",
        "has_emoji",
        "caps_emphasis",
        "power_hook_density",
        "tag_richness",
        "log_duration",
        "is_short_format",
        "is_long_format",
        "hour_sin",
        "hour_cos",
        "dow_sin",
        "dow_cos"
    ];

    private static readonly string[] FeatureLabels =
    [
        "Title length sweet spot (35–68 chars)",
        "Punchy word count (6–13 words)",
        "Curiosity question hook (?)",
        "High-energy exclamation (!)",
        "Structured separator (| / : / —)",
        "Specific number / listicle hook",
        "Hindi / Devanagari audience match",
        "Visual emoji accent",
        "Selective CAPS emphasis",
        "Power hook & emotion keywords",
        "Tag metadata coverage",
        "Video duration pacing",
        "YouTube Shorts format (≤60s)",
        "Long-form depth (≥8m)",
        "Publish hour cycle (sin)",
        "Publish hour cycle (cos)",
        "Publish day cycle (sin)",
        "Publish day cycle (cos)"
    ];

    // Evidence-based creator prior weights (standardized scale, log-views units) used when a channel
    // has few or zero historical videos, smoothly yielded to channel-trained Ridge weights as N grows.
    private static readonly double[] PriorWeights =
    [
        0.26,  // title_len_sweetspot
        0.18,  // word_count_opt
        0.16,  // has_question
        0.10,  // has_exclamation
        0.12,  // has_separator
        0.20,  // has_number
        0.08,  // devanagari_ratio
        0.07,  // has_emoji
        0.05,  // caps_emphasis
        0.34,  // power_hook_density
        0.14,  // tag_richness
        0.02,  // log_duration
        0.15,  // is_short_format
        0.06,  // is_long_format
        0.04,  // hour_sin
        -0.06, // hour_cos (evenings slightly favored)
        0.03,  // dow_sin
        0.05   // dow_cos (weekend slightly favored)
    ];

    private static readonly double[] PriorMeans =
    [
        0.68, 0.72, 0.22, 0.24, 0.35, 0.25, 0.20, 0.30, 0.08, 0.22, 0.45, 4.2, 0.45, 0.15, 0.0, 0.0, 0.0, 0.0
    ];

    private static readonly double[] PriorStds =
    [
        0.28, 0.28, 0.42, 0.43, 0.48, 0.43, 0.35, 0.46, 0.15, 0.26, 0.32, 1.3, 0.50, 0.36, 0.70, 0.70, 0.70, 0.70
    ];

    private static readonly HashSet<string> PowerHooks = new(StringComparer.OrdinalIgnoreCase)
    {
        "secret", "truth", "exposed", "twist", "mistake", "never", "stop", "why", "how", "top", "best",
        "worst", "viral", "shocking", "funny", "comedy", "roast", "jugaad", "story", "real", "live",
        "challenge", "vs", "explained", "hack", "tips", "guide", "official", "full", "episode", "part",
        "kya", "kaise", "kyun", "sach", "raaz", "asli", "sabse", "dhamaka", "mazaak", "bhajan", "aarti",
        "क्या", "कैसे", "क्यों", "सच", "राज़", "असली", "सबसे", "धमाका", "कहानी", "कॉमेडी", "भजन", "राशिफल"
    };

    private static readonly string[] DayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    public sealed record TrainedModel(
        string? ChannelId,
        string? ChannelTitle,
        int SampleCount,
        double BaselineLogViews,
        double LogViewsStd,
        double Bias,
        double[] EffectiveWeights,
        double[] Means,
        double[] Stds,
        double R2,
        double Rmse,
        double Mae,
        double BlendWeightChannel,
        IReadOnlyList<YouTubeScheduleSlot> ScheduleHeatmap,
        DateTime TrainedAtUtc);

    public sealed record VideoObservation(
        string Title,
        IReadOnlyList<string> Tags,
        double DurationSeconds,
        DateTime PublishedAtUtc,
        long Views,
        long Likes,
        long Comments,
        double? AverageViewPercent);

    public TrainedModel Train(
        string? channelId,
        string? channelTitle,
        IReadOnlyList<VideoObservation> observations,
        DateTime trainedAtUtc)
    {
        var usable = observations
            .Where(v => !string.IsNullOrWhiteSpace(v.Title) && v.Views >= 0)
            .ToList();

        var n = usable.Count;
        // Smooth Empirical Bayes shrinkage: at N=0 uses 100% priors; at N=12 blends 50/50; at N=60 uses 83% channel weights.
        var alpha = n >= 6 ? (double)n / (n + 12.0) : 0.0;

        if (n < 6)
        {
            var baseline = n > 0
                ? usable.Average(v => Math.Log(1.0 + v.Views))
                : Math.Log(1.0 + 1500.0);

            return new TrainedModel(
                channelId,
                channelTitle,
                n,
                baseline,
                1.15,
                baseline,
                [.. PriorWeights],
                [.. PriorMeans],
                [.. PriorStds],
                0,
                0,
                0,
                0,
                BuildScheduleHeatmap(usable, baseline),
                trainedAtUtc);
        }

        var x = new double[n][];
        var y = new double[n];
        for (var i = 0; i < n; i++)
        {
            var v = usable[i];
            x[i] = ExtractFeatures(v.Title, v.Tags, v.DurationSeconds, v.PublishedAtUtc);
            // Composite target: log1p(views) + modest engagement & retention bonus so quality videos win.
            var engagementRate = (v.Likes + 4.0 * v.Comments) / Math.Max(20.0, v.Views);
            var retentionBoost = v.AverageViewPercent.HasValue
                ? Math.Clamp((v.AverageViewPercent.Value - 45.0) / 100.0, -0.35, 0.55)
                : 0.0;
            y[i] = Math.Log(1.0 + v.Views) + Math.Clamp(engagementRate * 2.5, 0, 0.5) + retentionBoost;
        }

        var ridge = MlMath.FitRidgeRegression(x, y, lambda: Math.Max(2.0, n * 0.12));

        var effective = new double[FeatureNames.Length];
        for (var j = 0; j < effective.Length; j++)
            effective[j] = alpha * ridge.Weights[j] + (1.0 - alpha) * PriorWeights[j];

        var yMean = y.Average();
        var yStd = Math.Sqrt(y.Average(val => (val - yMean) * (val - yMean)));
        if (yStd < 0.35) yStd = 0.85;

        return new TrainedModel(
            channelId,
            channelTitle,
            n,
            yMean,
            yStd,
            ridge.Bias,
            effective,
            ridge.Means,
            ridge.Stds,
            Math.Round(ridge.R2, 3),
            Math.Round(ridge.Rmse, 3),
            Math.Round(ridge.Mae, 3),
            Math.Round(alpha, 3),
            BuildScheduleHeatmap(usable, yMean),
            trainedAtUtc);
    }

    public YouTubeMlPredictionReport PredictAndRank(
        TrainedModel model,
        IReadOnlyList<string> candidateTitles,
        IReadOnlyList<string> tags,
        double durationSeconds,
        DateTime scheduledUtc)
    {
        var titles = candidateTitles
            .Select(t => t?.Trim() ?? string.Empty)
            .Where(t => t.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(8)
            .ToList();

        var baselineViews = Math.Max(1, Math.Round(Math.Exp(model.BaselineLogViews) - 1.0));
        var confidence = model.SampleCount >= 25 ? "High (channel-trained)"
            : model.SampleCount >= 6 ? "Medium (hybrid channel + creator priors)"
            : "Warm-start (creator priors; sync YouTube Analytics to personalize)";

        var scored = new List<YouTubeTitleScoreResult>(titles.Count);
        foreach (var title in titles)
        {
            var vec = ExtractFeatures(title, tags, durationSeconds, scheduledUtc);
            var delta = 0.0;
            var impacts = new List<YouTubeMlFeatureImpact>(vec.Length);

            for (var j = 0; j < vec.Length; j++)
            {
                var z = Math.Clamp((vec[j] - model.Means[j]) / (model.Stds[j] > 1e-8 ? model.Stds[j] : 1.0), -3.0, 3.0);
                var contribution = model.EffectiveWeights[j] * z;
                delta += contribution;

                // Omit raw sin/cos trig features from individual text explanation; schedule heatmap covers timing.
                if (j < 14 && Math.Abs(contribution) >= 0.02)
                {
                    impacts.Add(new YouTubeMlFeatureImpact(
                        FeatureNames[j],
                        FeatureLabels[j],
                        Math.Round(contribution * 18.0, 1),
                        contribution >= 0 ? "positive" : "negative"));
                }
            }

            // Convert z-normalized uplift into an intuitive 0–100 studio score anchored at 62 for channel average.
            var normalized = delta / Math.Max(0.45, model.LogViewsStd * 0.75);
            var score = Math.Round(Math.Clamp(100.0 * MlMath.Sigmoid(normalized * 1.15 + 0.45), 12.0, 99.0), 1);

            var predictedLogViews = Math.Clamp(model.BaselineLogViews + Math.Clamp(delta, -1.6, 1.8), 0, 18);
            var estimatedViews = Math.Max(10L, (long)Math.Round(Math.Exp(predictedLogViews) - 1.0));

            var tier = score >= 82 ? "Viral Potential"
                : score >= 68 ? "Strong"
                : score >= 52 ? "Solid"
                : "Needs Hook";

            var topFactors = impacts
                .OrderByDescending(i => Math.Abs(i.Impact))
                .Take(5)
                .ToList();

            scored.Add(new YouTubeTitleScoreResult(
                title,
                score,
                tier,
                estimatedViews,
                baselineViews,
                confidence,
                topFactors,
                BuildSuggestions(title, tags, durationSeconds, vec)));
        }

        return new YouTubeMlPredictionReport(
            model.ChannelId,
            model.ChannelTitle,
            model.SampleCount,
            model.R2,
            model.Mae,
            model.BlendWeightChannel,
            [.. scored.OrderByDescending(s => s.Score)],
            model.ScheduleHeatmap,
            model.TrainedAtUtc);
    }

    public static double[] ExtractFeatures(
        string title,
        IReadOnlyList<string> tags,
        double durationSeconds,
        DateTime publishedAtUtc)
    {
        var trimmed = title.Trim();
        var len = trimmed.Length;
        // Gaussian bell peaking at 52 chars (optimal YouTube mobile + desktop display length).
        var lenSweetSpot = Math.Exp(-Math.Pow((len - 52.0) / 28.0, 2.0));

        var words = BilingualStudioText.TokenizeWords(trimmed, dropStopWords: false);
        var wordCountOpt = Math.Exp(-Math.Pow((words.Count - 9.0) / 5.5, 2.0));

        var hasQuestion = trimmed.Contains('?') || trimmed.Contains("kyun", StringComparison.OrdinalIgnoreCase)
            || trimmed.Contains("kaise", StringComparison.OrdinalIgnoreCase) || trimmed.Contains("क्यों") || trimmed.Contains("कैसे")
            ? 1.0 : 0.0;
        var hasExclamation = trimmed.Contains('!') ? 1.0 : 0.0;
        var hasSeparator = trimmed.Contains('|') || trimmed.Contains(':') || trimmed.Contains('—') || trimmed.Contains(" - ", StringComparison.Ordinal)
            ? 1.0 : 0.0;
        var hasNumber = trimmed.Any(char.IsDigit) ? 1.0 : 0.0;
        var devanagari = BilingualStudioText.DevanagariRatio(trimmed);
        var hasEmoji = BilingualStudioText.HasEmojiOrSymbol(trimmed) ? 1.0 : 0.0;

        int asciiLetters = 0, asciiUpper = 0;
        foreach (var ch in trimmed)
        {
            if (ch is >= 'A' and <= 'Z') { asciiLetters++; asciiUpper++; }
            else if (ch is >= 'a' and <= 'z') { asciiLetters++; }
        }
        var rawUpperRatio = asciiLetters > 0 ? (double)asciiUpper / asciiLetters : 0.0;
        // Selective emphasis (10–35% caps) scores positively; ALL CAPS (>75%) gets penalized.
        var capsEmphasis = rawUpperRatio is >= 0.08 and <= 0.40 ? 1.0
            : rawUpperRatio > 0.70 ? -0.6 : 0.0;

        var hookHits = words.Count(w => PowerHooks.Contains(w));
        var powerHookDensity = Math.Min(1.0, hookHits / 2.5);

        var tagRichness = Math.Min(1.0, (tags?.Count ?? 0) / 10.0);

        var safeDur = Math.Clamp(durationSeconds <= 0 ? 45.0 : durationSeconds, 5.0, 7200.0);
        var logDuration = Math.Log(safeDur);
        var isShort = safeDur <= 62.0 ? 1.0 : 0.0;
        var isLong = safeDur >= 480.0 ? 1.0 : 0.0;

        var hourAngle = 2.0 * Math.PI * (publishedAtUtc.Hour + publishedAtUtc.Minute / 60.0) / 24.0;
        var dowAngle = 2.0 * Math.PI * (int)publishedAtUtc.DayOfWeek / 7.0;

        return
        [
            lenSweetSpot,
            wordCountOpt,
            hasQuestion,
            hasExclamation,
            hasSeparator,
            hasNumber,
            devanagari,
            hasEmoji,
            capsEmphasis,
            powerHookDensity,
            tagRichness,
            logDuration,
            isShort,
            isLong,
            Math.Sin(hourAngle),
            Math.Cos(hourAngle),
            Math.Sin(dowAngle),
            Math.Cos(dowAngle)
        ];
    }

    public static IReadOnlyList<VideoObservation> FromAnalyses(IReadOnlyList<YouTubeChannelAnalysis> analyses, string? channelId)
    {
        var list = new List<VideoObservation>();
        var selected = string.IsNullOrWhiteSpace(channelId)
            ? analyses
            : [.. analyses.Where(a => string.Equals(a.ChannelId, channelId, StringComparison.OrdinalIgnoreCase))];

        foreach (var analysis in selected)
        {
            foreach (var v in analysis.Videos)
            {
                if (string.Equals(v.Privacy, "private", StringComparison.OrdinalIgnoreCase)) continue;
                if (string.IsNullOrWhiteSpace(v.Title) || v.Views is null) continue;
                list.Add(new VideoObservation(
                    v.Title,
                    v.Tags ?? [],
                    v.DurationSeconds ?? 45.0,
                    v.PublishedAtUtc ?? analysis.FetchedAtUtc,
                    v.Views.Value,
                    v.Likes ?? 0,
                    v.Comments ?? 0,
                    v.Analytics?.AverageViewPercent));
            }
        }
        return list;
    }

    private static IReadOnlyList<YouTubeScheduleSlot> BuildScheduleHeatmap(
        IReadOnlyList<VideoObservation> usable,
        double baselineLogViews)
    {
        // 7 days x 6 four-hour windows (UTC): 00-04, 04-08, 08-12, 12-16, 16-20, 20-24.
        // Convert display labels to IST (+05:30) friendly UTC note so creators can schedule cleanly.
        var buckets = new Dictionary<(int Dow, int Block), List<double>>();
        foreach (var v in usable)
        {
            var key = ((int)v.PublishedAtUtc.DayOfWeek, v.PublishedAtUtc.Hour / 4);
            if (!buckets.TryGetValue(key, out var list))
            {
                list = [];
                buckets[key] = list;
            }
            list.Add(Math.Log(1.0 + v.Views));
        }

        var slots = new List<YouTubeScheduleSlot>(42);
        for (var dow = 0; dow < 7; dow++)
        {
            for (var block = 0; block < 6; block++)
            {
                var startHour = block * 4;
                var window = $"{startHour:00}:00–{(startHour + 4):00}:00 UTC";
                // Creator baseline favors 12:00–16:00 UTC (17:30–21:30 IST prime time) and Sat/Sun.
                var priorBoost = (block is 3 or 2 ? 0.28 : block == 1 ? 0.14 : -0.06)
                                 + (dow is 0 or 6 ? 0.14 : dow == 5 ? 0.08 : 0.0);

                var count = 0;
                double meanLog;
                if (buckets.TryGetValue((dow, block), out var vals) && vals.Count > 0)
                {
                    count = vals.Count;
                    var shrinkage = count / (count + 3.0);
                    meanLog = shrinkage * vals.Average() + (1.0 - shrinkage) * (baselineLogViews + priorBoost);
                }
                else
                {
                    meanLog = baselineLogViews + priorBoost;
                }

                var score = Math.Round(Math.Clamp(50.0 + (meanLog - baselineLogViews) * 32.0, 20.0, 98.0), 1);
                slots.Add(new YouTubeScheduleSlot(dow, DayNames[dow], startHour, window, score, count));
            }
        }

        return [.. slots.OrderByDescending(s => s.Score)];
    }

    private static IReadOnlyList<string> BuildSuggestions(
        string title,
        IReadOnlyList<string> tags,
        double durationSeconds,
        double[] features)
    {
        var tips = new List<string>();
        if (title.Length < 28)
            tips.Add("Title is quite short — add a concrete twist, payoff, or target audience phrase (aim for 40–65 characters).");
        else if (title.Length > 78)
            tips.Add("Title may truncate on mobile — front-load the strongest hook in the first 55 characters.");

        if (features[9] < 0.25 && features[2] < 0.5)
            tips.Add("Add a curiosity or power-hook keyword (e.g. 'Why', 'Twist', 'Secret', 'Exposed', 'कैसे', 'राज़') to boost click-through.");

        if ((tags?.Count ?? 0) < 4)
            tips.Add("Add 5–10 focused topic & bilingual tags so discovery models classify the video faster.");

        if (durationSeconds is > 60 and < 95)
            tips.Add("Duration sits just over 60s — trim under 58s to qualify for the YouTube Shorts feed, or expand past 3 minutes for mid-form watch time.");

        if (tips.Count == 0)
            tips.Add("Strong structure! Pair with a high-contrast thumbnail that visually completes the title's curiosity gap.");

        return tips;
    }
}
