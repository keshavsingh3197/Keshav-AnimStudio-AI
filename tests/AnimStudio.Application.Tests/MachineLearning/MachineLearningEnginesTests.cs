using AnimStudio.Application.MachineLearning;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.MachineLearning;

namespace AnimStudio.Application.Tests.MachineLearning;

public sealed class MachineLearningEnginesTests
{
    [Fact]
    public void RidgeRegression_fits_synthetic_linear_signal_with_high_r2()
    {
        // y = 4.0 + 2.5*x0 - 1.2*x1 + 0.8*x2
        var x = new double[40][];
        var y = new double[40];
        for (var i = 0; i < 40; i++)
        {
            var x0 = (i % 8) - 3.5;
            var x1 = (i / 8) - 2.0;
            var x2 = Math.Sin(i * 0.7);
            x[i] = [x0, x1, x2];
            y[i] = 4.0 + 2.5 * x0 - 1.2 * x1 + 0.8 * x2;
        }

        var fit = MlMath.FitRidgeRegression(x, y, lambda: 0.05);

        Assert.True(fit.R2 > 0.99, $"Expected R2 > 0.99, got {fit.R2}");
        Assert.True(fit.Rmse < 0.05, $"Expected RMSE < 0.05, got {fit.Rmse}");

        var pred = MlMath.PredictLinear([2.0, -1.0, 0.5], fit.Bias, fit.Weights, fit.Means, fit.Stds);
        var expected = 4.0 + 2.5 * 2.0 - 1.2 * (-1.0) + 0.8 * 0.5;
        Assert.InRange(pred, expected - 0.15, expected + 0.15);
    }

    [Fact]
    public void YouTubePerformanceEngine_learns_channel_patterns_ranks_candidates_and_builds_heatmap()
    {
        var engine = new YouTubePerformanceMlEngine();
        var now = new DateTime(2026, 12, 6, 14, 0, 0, DateTimeKind.Utc);
        var observations = new List<YouTubePerformanceMlEngine.VideoObservation>();

        // 16 historical videos where Shorts with curiosity hooks outperform plain long videos.
        for (var i = 0; i < 16; i++)
        {
            var strong = i % 2 == 0;
            observations.Add(new YouTubePerformanceMlEngine.VideoObservation(
                Title: strong
                    ? $"Why This Exam Jugaad Shocked Everyone #{i + 1}?! 😂 | Hostel Comedy"
                    : $"Vlog update number {i + 1}",
                Tags: strong ? ["comedy", "shorts", "exam", "funny", "hindi", "viral", "jugaad", "hostel"] : ["vlog"],
                DurationSeconds: strong ? 42 : 420,
                PublishedAtUtc: now.AddDays(-i).Date.AddHours(strong ? 14 : 3),
                Views: strong ? 18_500 + i * 250 : 420 + i * 10,
                Likes: strong ? 1_400 : 18,
                Comments: strong ? 110 : 2,
                AverageViewPercent: strong ? 88.0 : 34.0));
        }

        var model = engine.Train("ch-comedy", "Desi Comedy Hub", observations, now);

        Assert.Equal(16, model.SampleCount);
        Assert.True(model.BlendWeightChannel > 0.5);
        Assert.True(model.R2 > 0.5, $"Expected R2 > 0.5, got {model.R2}");
        Assert.Equal(42, model.ScheduleHeatmap.Count);

        var report = engine.PredictAndRank(
            model,
            [
                "Plain video upload",
                "Why 99% Exam Jugaad Fails?! 😂 | Crazy Hostel Twist"
            ],
            ["comedy", "shorts", "exam", "funny", "hindi", "jugaad"],
            durationSeconds: 45,
            scheduledUtc: now);

        Assert.Equal(2, report.RankedCandidates.Count);
        Assert.Contains("Exam Jugaad", report.RankedCandidates[0].Title);
        Assert.True(report.RankedCandidates[0].Score > report.RankedCandidates[1].Score);
        Assert.NotEmpty(report.RankedCandidates[0].TopFactors);
    }

    [Fact]
    public void EmotionClassifier_achieves_strong_cv_accuracy_handles_bilingual_text_and_learns_from_feedback()
    {
        var engine = new EmotionClassifierMlEngine();
        var now = new DateTime(2026, 12, 6, 14, 0, 0, DateTimeKind.Utc);
        var model = engine.Train([], now);

        Assert.True(model.CrossValAccuracy >= 0.72, $"Expected CV accuracy >= 0.72, got {model.CrossValAccuracy}");
        Assert.True(model.CrossValMacroF1 >= 0.70, $"Expected CV macro-F1 >= 0.70, got {model.CrossValMacroF1}");

        Assert.Equal("funny", engine.Predict(model, "Bhai exam me chappal aur jugaad comedy haha lol").Emotion);
        Assert.Equal("devotional", engine.Predict(model, "ॐ नमः शिवाय। मंदिर में सुबह की पावन आरती और भजन").Emotion);
        Assert.Equal("shocked", engine.Predict(model, "OMG wait what?! Unbelievable secret plot twist exposed?!").Emotion);
        Assert.Equal("angry", engine.Predict(model, "Enough! Stop shouting and lying to my face right now, I am furious!").Emotion);

        // Active learning: teach an ambiguous custom catchphrase as "shocked"
        var customPhrase = "Zorblatt quantum pineapple protocol activated";
        var feedback = Enumerable.Range(0, 3).Select(i => new MlFeedbackSample
        {
            Id = $"mlf_{i}",
            UserId = "u1",
            ModelKey = EmotionClassifierMlEngine.ModelKey,
            Text = customPhrase,
            CorrectedLabel = "shocked",
            CreatedAtUtc = now
        }).ToList();

        var retrained = engine.Train(feedback, now);
        Assert.Equal(3, retrained.UserFeedbackCount);
        Assert.Equal("shocked", engine.Predict(retrained, customPhrase).Emotion);
    }

    [Fact]
    public void SemanticRecommender_bridges_hindi_and_english_studio_concepts()
    {
        var engine = new SemanticRecommenderMlEngine();
        var corpus = new List<SemanticCorpusItem>
        {
            new("Effect", "fx1", "Vine Boom Shock Reaction", "Dramatic twist cutaway sting", "Reaction", "/effects",
                "shocked omg plot twist jaw drop meme", ["shock", "twist", "meme"]),
            new("Effect", "fx2", "Classroom Laugh Track", "Funny desi exam comedy sting", "Reaction", "/effects",
                "comedy laugh funny exam jugaad prank", ["comedy", "laugh", "exam"]),
            new("Song", "s1", "Morning Shiva Temple Aarti", "Sacred devotional bhajan with flute", "hi", "/songs",
                "shiva bhakti temple mantra peaceful devotion", ["devotional", "bhajan"]),
            new("VaultBackground", "bg1", "Corporate Office Conference Room", "Boss meeting desk laptop", "Office", "/studio-vault",
                "office boss meeting salary deadline", ["office"])
        };

        var index = engine.BuildIndex(corpus, DateTime.UtcNow);

        // Hindi query should surface the English comedy/exam effect via bilingual concept bridge.
        var comedyMatches = engine.Recommend(index, "हंसी मजाक एग्जाम कॉमेडी", itemTypes: null, topK: 4);
        Assert.NotEmpty(comedyMatches);
        Assert.Equal("fx2", comedyMatches[0].Id);
        Assert.Contains("comedy", comedyMatches[0].SharedConcepts);

        // Devotional query should surface the Shiva Aarti song first.
        var bhaktiMatches = engine.Recommend(index, "भगवान शिव मंदिर भक्ति आरती", itemTypes: null, topK: 4);
        Assert.NotEmpty(bhaktiMatches);
        Assert.Equal("s1", bhaktiMatches[0].Id);
    }

    [Fact]
    public void HighlightScorer_ranks_hook_and_high_energy_window_above_flat_filler()
    {
        var emotionEngine = new EmotionClassifierMlEngine();
        var emotionModel = emotionEngine.Train([], DateTime.UtcNow);
        var scorer = new HighlightScorerMlEngine(emotionEngine);

        var segments = new List<HighlightSegmentInput>
        {
            new(1, "Intro setup", "Hello everyone let us slowly check the settings one by one in calm silence.", 40, 1),
            new(2, "Big Twist", "Wait! Stop everything! OMG did you see what crazy exam jugaad he pulled?! Everyone laughed so hard!", 28, 4),
            new(3, "Outro", "Thanks for watching today.", 12, 1)
        };

        var ranked = scorer.ScoreHighlights(emotionModel, segments, topK: 3);

        Assert.NotEmpty(ranked);
        Assert.Contains(ranked, c => c.StartIndex <= 2 && c.EndIndex >= 2);
        Assert.True(ranked[0].ViralScore >= 60, $"Expected top viral score >= 60, got {ranked[0].ViralScore}");
    }

    [Fact]
    public void AiRoutingBandit_recommends_faster_healthier_provider_ahead_of_failing_one()
    {
        var bandit = new AiRoutingBanditMlEngine();
        var now = new DateTime(2026, 12, 6, 14, 0, 0, DateTimeKind.Utc);
        var records = new List<AiUsageRecord>();

        for (var i = 0; i < 20; i++)
        {
            // "groq" succeeds fast (450 ms)
            records.Add(new AiUsageRecord
            {
                ProviderId = "groq",
                Capability = AiCapability.Text,
                Model = "llama-3.3-70b-versatile",
                Outcome = AiCallOutcome.Succeeded,
                DurationMs = 450,
                CreatedAt = now.AddHours(-i)
            });

            // "openrouter" fails 65% of the time and is slow (9000 ms)
            records.Add(new AiUsageRecord
            {
                ProviderId = "openrouter",
                Capability = AiCapability.Text,
                Model = "free-model",
                Outcome = i % 3 == 0 ? AiCallOutcome.Succeeded : AiCallOutcome.Failed,
                DurationMs = 9000,
                CreatedAt = now.AddHours(-i)
            });
        }

        var chains = new Dictionary<AiCapability, IReadOnlyList<string>>
        {
            [AiCapability.Text] = ["openrouter", "groq"]
        };

        var report = bandit.Analyze(records, chains, now);
        var textAdvice = report.Capabilities.Single(c => c.Capability == nameof(AiCapability.Text));

        Assert.True(textAdvice.DiffersFromCurrent);
        Assert.Equal("groq", textAdvice.RecommendedChain[0]);
        var groqScore = textAdvice.Providers.Single(p => p.ProviderId == "groq");
        var orScore = textAdvice.Providers.Single(p => p.ProviderId == "openrouter");
        Assert.True(groqScore.ReliabilityScore > orScore.ReliabilityScore);
    }
}
