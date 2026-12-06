namespace AnimStudio.Application.MachineLearning;

public sealed record HighlightSegmentInput(
    int Index,
    string Title,
    string Text,
    double DurationSeconds,
    int DialogueLineCount);

public sealed record HighlightCandidate(
    int StartIndex,
    int EndIndex,
    string Title,
    string HookLine,
    double EstimatedSeconds,
    double ViralScore,
    string DominantEmotion,
    double Energy,
    IReadOnlyList<string> Reasons,
    IReadOnlyList<string> Tips);

/// <summary>
/// Scores scenes or script segments into ranked Viral Shorts highlight windows (15–58s) using
/// ML emotion/energy signals from <see cref="EmotionClassifierMlEngine"/>, opening-hook strength,
/// dialogue cadence, twist/question density, and Shorts duration optimality.
/// </summary>
public sealed class HighlightScorerMlEngine(EmotionClassifierMlEngine emotionEngine)
{
    public const string ModelKey = "shorts-highlight-scorer";
    public const string AlgorithmName = "Multi-Feature Logistic Hook & Pacing Scorer";

    private static readonly HashSet<string> HookOpeners = new(StringComparer.OrdinalIgnoreCase)
    {
        "wait", "stop", "listen", "never", "secret", "truth", "why", "how", "what", "imagine",
        "did", "ever", "shocking", "nobody", "watch", "look", "exposed", "twist", "warning",
        "ruko", "suno", "kya", "kaise", "kyun", "arre", "dekho", "sach", "raaz",
        "रुको", "सुनो", "क्या", "कैसे", "क्यों", "अरे", "देखो", "सच", "राज़"
    };

    public IReadOnlyList<HighlightCandidate> ScoreHighlights(
        EmotionClassifierMlEngine.TrainedModel emotionModel,
        IReadOnlyList<HighlightSegmentInput> segments,
        int topK = 6)
    {
        if (segments.Count == 0) return [];

        var scoredSegments = segments.Select(seg =>
        {
            var pred = emotionEngine.Predict(emotionModel, $"{seg.Title} {seg.Text}");
            var words = BilingualStudioText.TokenizeWords(seg.Text, dropStopWords: false);
            var dur = seg.DurationSeconds > 0
                ? seg.DurationSeconds
                : Math.Clamp(words.Count / 2.4, 4.0, 25.0);
            return (Segment: seg, Emotion: pred, WordCount: words.Count, Duration: dur);
        }).ToList();

        // Build sliding candidate windows of 1..4 contiguous segments targeting 15–58s Shorts sweet spot.
        var candidates = new List<HighlightCandidate>();
        for (var start = 0; start < scoredSegments.Count; start++)
        {
            double cumDur = 0;
            var maxWindowEnd = Math.Min(scoredSegments.Count, start + 4);
            for (var end = start; end < maxWindowEnd; end++)
            {
                cumDur += scoredSegments[end].Duration;
                if (end > start && cumDur > 68.0) break;

                var slice = scoredSegments.GetRange(start, end - start + 1);
                candidates.Add(EvaluateWindow(slice, cumDur));
            }
        }

        // Deduplicate heavily overlapping windows by keeping highest-scoring non-dominated spans.
        var ordered = candidates.OrderByDescending(c => c.ViralScore).ToList();
        var picked = new List<HighlightCandidate>(topK);
        foreach (var cand in ordered)
        {
            if (picked.Any(p => OverlapsMostly(p, cand))) continue;
            picked.Add(cand);
            if (picked.Count >= Math.Clamp(topK, 1, 20)) break;
        }
        return picked;
    }

    private static HighlightCandidate EvaluateWindow(
        List<(HighlightSegmentInput Segment, EmotionPrediction Emotion, int WordCount, double Duration)> slice,
        double totalSeconds)
    {
        var first = slice[0];
        var combinedText = string.Join(' ', slice.Select(s => s.Segment.Text));
        var firstLine = ExtractHookLine(first.Segment.Text, first.Segment.Title);

        // 1. Opening hook strength (first 8 words)
        var openerWords = BilingualStudioText.TokenizeWords(firstLine, dropStopWords: false).Take(8).ToList();
        var openerHits = openerWords.Count(w => HookOpeners.Contains(w));
        var openerPunct = (firstLine.Contains('?') ? 0.5 : 0.0) + (firstLine.Contains('!') ? 0.35 : 0.0);
        var hookStrength = Math.Min(1.0, openerHits * 0.42 + openerPunct);

        // 2. Emotional energy & peak contrast across window
        var avgEnergy = slice.Average(s => s.Emotion.Energy);
        var maxEnergy = slice.Max(s => s.Emotion.Energy);
        var energyContrast = maxEnergy - slice.Min(s => s.Emotion.Energy);

        // 3. Speaking cadence (optimal Shorts tempo ~2.2–3.4 words/sec)
        var totalWords = slice.Sum(s => s.WordCount);
        var wps = totalWords / Math.Max(3.0, totalSeconds);
        var cadenceScore = Math.Exp(-Math.Pow((wps - 2.7) / 1.4, 2.0));

        // 4. Shorts duration optimality (peaks at 32s, great across 16–58s)
        var durScore = Math.Exp(-Math.Pow((totalSeconds - 32.0) / 22.0, 2.0));

        // 5. Dialogue/curiosity engagement density
        var dialogueLines = slice.Sum(s => Math.Max(1, s.Segment.DialogueLineCount));
        var questions = combinedText.Count(c => c == '?');
        var engagementDensity = Math.Min(1.0, (dialogueLines / (double)Math.Max(1, slice.Count)) * 0.25 + questions * 0.22);

        // Logistic combination -> intuitive 0–100 viral score
        var linear = -1.15
            + 1.45 * hookStrength
            + 1.35 * maxEnergy
            + 0.70 * avgEnergy
            + 0.65 * energyContrast
            + 0.85 * cadenceScore
            + 0.90 * durScore
            + 0.55 * engagementDensity;

        var viralScore = Math.Round(Math.Clamp(100.0 * MlMath.Sigmoid(linear), 18.0, 98.5), 1);

        var peak = slice.OrderByDescending(s => s.Emotion.Energy * s.Emotion.Confidence).First();

        var reasons = new List<string>();
        if (hookStrength >= 0.45) reasons.Add("Strong opening curiosity / attention hook");
        if (maxEnergy >= 0.75) reasons.Add($"High emotional peak ({peak.Emotion.Emotion}, energy {(int)(maxEnergy * 100)}%)");
        if (totalSeconds is >= 15 and <= 58) reasons.Add($"Ideal Shorts length (~{Math.Round(totalSeconds)}s)");
        if (cadenceScore >= 0.75) reasons.Add($"Punchy speaking pace ({wps:0.0} words/s)");
        if (reasons.Count == 0) reasons.Add("Cohesive story beat with clear dialogue flow");

        var tips = new List<string>();
        if (hookStrength < 0.35)
            tips.Add("Tighten the opening 2 seconds with a bold question or visual reveal.");
        if (totalSeconds < 14)
            tips.Add("Pair with the adjacent scene to reach the 20–45s Shorts retention sweet spot.");
        else if (totalSeconds > 58)
            tips.Add("Trim 5–10s of pauses so it qualifies cleanly for the under-60s Shorts shelf.");
        if (peak.Emotion.Emotion is "funny" or "shocked")
            tips.Add($"Add a {peak.Emotion.RecommendedSfxMood} cutaway right on the punchline.");

        var title = slice.Count == 1
            ? first.Segment.Title
            : $"{first.Segment.Title} → {slice[^1].Segment.Title}";

        return new HighlightCandidate(
            first.Segment.Index,
            slice[^1].Segment.Index,
            title,
            firstLine,
            Math.Round(totalSeconds, 1),
            viralScore,
            peak.Emotion.Emotion,
            Math.Round(maxEnergy, 2),
            reasons,
            tips);
    }

    private static string ExtractHookLine(string text, string fallbackTitle)
    {
        if (string.IsNullOrWhiteSpace(text)) return fallbackTitle;
        var firstSentence = text.Split(['\n', '.', '!', '?'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .FirstOrDefault();
        if (string.IsNullOrWhiteSpace(firstSentence)) return fallbackTitle;
        return firstSentence.Length > 120 ? firstSentence[..120].TrimEnd() + "…" : firstSentence;
    }

    private static bool OverlapsMostly(HighlightCandidate a, HighlightCandidate b)
    {
        var overlapStart = Math.Max(a.StartIndex, b.StartIndex);
        var overlapEnd = Math.Min(a.EndIndex, b.EndIndex);
        if (overlapStart > overlapEnd) return false;
        var overlapLen = overlapEnd - overlapStart + 1;
        var minLen = Math.Min(a.EndIndex - a.StartIndex + 1, b.EndIndex - b.StartIndex + 1);
        return overlapLen >= Math.Max(1, minLen * 0.7);
    }
}
