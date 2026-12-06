using AnimStudio.Domain.Ai;

namespace AnimStudio.Application.MachineLearning;

public sealed record AiProviderBanditScore(
    string ProviderId,
    string Capability,
    string? TopModel,
    int TotalCalls,
    double DecayedSuccessRate,
    double CacheHitRate,
    double P50LatencyMs,
    double P95LatencyMs,
    double UcbExplorationBonus,
    double ReliabilityScore,
    string HealthGrade,
    string Insight);

public sealed record AiCapabilityRoutingAdvice(
    string Capability,
    IReadOnlyList<string> CurrentChain,
    IReadOnlyList<string> RecommendedChain,
    bool DiffersFromCurrent,
    IReadOnlyList<AiProviderBanditScore> Providers);

public sealed record AiRoutingBanditReport(
    int WindowDays,
    int ObservedCalls,
    IReadOnlyList<AiCapabilityRoutingAdvice> Capabilities,
    DateTime ComputedAtUtc);

/// <summary>
/// Exponentially-decayed Contextual UCB1 Multi-Armed Bandit trained over recent
/// <see cref="AiUsageRecord"/> telemetry. Scores every AI provider's live reliability,
/// latency percentiles, and cache efficiency, and recommends optimal fallback chain orderings.
/// </summary>
public sealed class AiRoutingBanditMlEngine
{
    public const string ModelKey = "ai-routing-ucb1-bandit";
    public const string AlgorithmName = "Exponentially-Decayed UCB1 Multi-Armed Bandit";

    /// <summary>Half-life of 5 days so recent outages/recoveries adapt rapidly without forgetting history.</summary>
    private const double HalfLifeDays = 5.0;

    public AiRoutingBanditReport Analyze(
        IReadOnlyList<AiUsageRecord> records,
        IReadOnlyDictionary<AiCapability, IReadOnlyList<string>> currentChains,
        DateTime nowUtc,
        int windowDays = 30)
    {
        var decayLambda = Math.Log(2.0) / HalfLifeDays;
        var advice = new List<AiCapabilityRoutingAdvice>();

        foreach (var cap in Enum.GetValues<AiCapability>())
        {
            var capRecords = records.Where(r => r.Capability == cap).ToList();
            var currentChain = currentChains.TryGetValue(cap, out var ch) ? ch : [];

            var providerIds = capRecords
                .Select(r => r.ProviderId)
                .Concat(currentChain)
                .Where(id => !string.IsNullOrWhiteSpace(id))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var totalPulls = Math.Max(1, capRecords.Count(r => r.Outcome is AiCallOutcome.Succeeded or AiCallOutcome.Failed));
            var scores = new List<AiProviderBanditScore>(providerIds.Count);

            foreach (var pid in providerIds)
            {
                var pRows = capRecords
                    .Where(r => string.Equals(r.ProviderId, pid, StringComparison.OrdinalIgnoreCase))
                    .ToList();

                double weightedSuccess = 0, weightedTotal = 0;
                var cacheHits = 0;
                var durations = new List<double>();
                var modelCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

                foreach (var row in pRows)
                {
                    if (!string.IsNullOrWhiteSpace(row.Model))
                        modelCounts[row.Model] = modelCounts.TryGetValue(row.Model, out var mc) ? mc + 1 : 1;

                    if (row.Outcome == AiCallOutcome.CacheHit)
                    {
                        cacheHits++;
                        continue;
                    }

                    if (row.Outcome is not (AiCallOutcome.Succeeded or AiCallOutcome.Failed))
                        continue;

                    var ageDays = Math.Max(0.0, (nowUtc - row.CreatedAt).TotalDays);
                    var weight = Math.Exp(-decayLambda * ageDays);
                    weightedTotal += weight;
                    if (row.Outcome == AiCallOutcome.Succeeded)
                    {
                        weightedSuccess += weight;
                        if (row.DurationMs > 0) durations.Add(row.DurationMs);
                    }
                }

                durations.Sort();
                var p50 = durations.Count > 0 ? MlMath.Percentile(durations, 0.50) : 0;
                var p95 = durations.Count > 0 ? MlMath.Percentile(durations, 0.95) : 0;

                // Beta(2, 0.5) optimistic prior so newly configured providers are explored fairly.
                var successRate = (weightedSuccess + 2.0) / (weightedTotal + 2.5);
                var cacheRate = pRows.Count > 0 ? (double)cacheHits / pRows.Count : 0;

                // Latency penalty: smooth sigmoid-like discount above 2.5s P50 latency.
                var latencyScore = p50 <= 0 ? 0.85 : Math.Exp(-p50 / 12_000.0);

                // UCB1 exploration bonus encourages testing under-sampled providers safely.
                var effectivePulls = Math.Max(1.0, weightedTotal);
                var ucbBonus = Math.Min(0.18, 0.22 * Math.Sqrt(Math.Log(totalPulls + 2.0) / effectivePulls));

                var rawReward = 0.68 * successRate + 0.20 * latencyScore + 0.12 * Math.Min(1.0, cacheRate * 2.0);
                var reliabilityScore = Math.Round(Math.Clamp((rawReward + ucbBonus * 0.35) * 100.0, 5.0, 99.5), 1);

                var grade = pRows.Count == 0 ? "Untested"
                    : reliabilityScore >= 85 ? "Excellent"
                    : reliabilityScore >= 70 ? "Healthy"
                    : reliabilityScore >= 52 ? "Degraded"
                    : "Unstable";

                var topModel = modelCounts.Count > 0
                    ? modelCounts.OrderByDescending(kv => kv.Value).First().Key
                    : null;

                var insight = BuildInsight(pRows.Count, successRate, p50, cacheRate);

                scores.Add(new AiProviderBanditScore(
                    pid,
                    cap.ToString(),
                    topModel,
                    pRows.Count,
                    Math.Round(successRate, 3),
                    Math.Round(cacheRate, 3),
                    Math.Round(p50, 0),
                    Math.Round(p95, 0),
                    Math.Round(ucbBonus, 3),
                    reliabilityScore,
                    grade,
                    insight));
            }

            var ranked = scores
                .OrderByDescending(s => s.ReliabilityScore)
                .ThenBy(s => s.P50LatencyMs)
                .ToList();

            var recommendedChain = ranked.Select(s => s.ProviderId).ToList();
            var differs = currentChain.Count > 1
                && !currentChain.SequenceEqual(recommendedChain.Where(id => currentChain.Contains(id, StringComparer.OrdinalIgnoreCase)), StringComparer.OrdinalIgnoreCase);

            advice.Add(new AiCapabilityRoutingAdvice(
                cap.ToString(),
                currentChain,
                recommendedChain,
                differs,
                ranked));
        }

        return new AiRoutingBanditReport(windowDays, records.Count, advice, nowUtc);
    }

    private static string BuildInsight(int calls, double successRate, double p50Ms, double cacheRate)
    {
        if (calls == 0) return "No recent calls yet — UCB exploration bonus keeps it ready for sampling.";
        if (successRate < 0.72) return $"Elevated failure rate ({(int)((1 - successRate) * 100)}% errors) — demote behind healthier fallback.";
        if (p50Ms > 6000) return $"High success ({(int)(successRate * 100)}%) but slower latency (P50 {p50Ms:0} ms).";
        if (cacheRate >= 0.30) return $"Strong reliability ({(int)(successRate * 100)}%) with {(int)(cacheRate * 100)}% zero-cost cache hits.";
        return $"Fast and reliable ({(int)(successRate * 100)}% success, P50 {p50Ms:0} ms).";
    }
}
