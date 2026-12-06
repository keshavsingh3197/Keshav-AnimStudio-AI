namespace AnimStudio.Application.MachineLearning;

public sealed record SemanticCorpusItem(
    string ItemType,
    string Id,
    string Title,
    string? Subtitle,
    string? Category,
    string? Route,
    string SearchableText,
    IReadOnlyList<string> Tags);

public sealed record SemanticRecommendation(
    string ItemType,
    string Id,
    string Title,
    string? Subtitle,
    string? Category,
    string? Route,
    double SimilarityScore,
    IReadOnlyList<string> MatchedTerms,
    IReadOnlyList<string> SharedConcepts);

/// <summary>
/// Local 384-dimensional Bilingual Hashing + Subword + Studio Concept dense vector embedding
/// engine. Indexes Effects/Memes/SFX, Creative Vault Characters &amp; Backgrounds, Songs, and
/// Projects locally in memory with zero external API calls, ranking cross-library matches by
/// L2-normalized cosine similarity.
/// </summary>
public sealed class SemanticRecommenderMlEngine
{
    public const string ModelKey = "semantic-vector-recommender";
    public const string AlgorithmName = "384-dim Bilingual Subword + Concept Cosine Vector Index";
    public const int EmbeddingDimensions = 384;

    public sealed record IndexedEntry(
        SemanticCorpusItem Item,
        float[] Vector,
        HashSet<string> Words,
        HashSet<string> Concepts);

    public sealed record SemanticIndex(
        IReadOnlyList<IndexedEntry> Entries,
        Dictionary<string, double> IdfWeights,
        DateTime BuiltAtUtc);

    public SemanticIndex BuildIndex(IReadOnlyList<SemanticCorpusItem> corpus, DateTime builtAtUtc)
    {
        var docFreq = new Dictionary<string, int>(StringComparer.Ordinal);
        var docFeatures = new List<List<(string Feature, double Weight)>>(corpus.Count);

        foreach (var item in corpus)
        {
            var feats = BilingualStudioText.ExtractFeatures(
                $"{item.Title} {item.Title} {item.Subtitle} {item.Category} {string.Join(' ', item.Tags)} {item.SearchableText}",
                includeConcepts: true);
            docFeatures.Add(feats);

            var unique = new HashSet<string>(StringComparer.Ordinal);
            foreach (var (f, _) in feats)
                if (unique.Add(f))
                    docFreq[f] = docFreq.TryGetValue(f, out var prev) ? prev + 1 : 1;
        }

        var n = Math.Max(1, corpus.Count);
        var idf = new Dictionary<string, double>(docFreq.Count, StringComparer.Ordinal);
        foreach (var (feat, df) in docFreq)
            idf[feat] = Math.Log((n + 1.0) / (df + 1.0)) + 1.0;

        var entries = new List<IndexedEntry>(corpus.Count);
        for (var i = 0; i < corpus.Count; i++)
        {
            var item = corpus[i];
            var vec = EmbedFeatures(docFeatures[i], idf);
            var words = new HashSet<string>(
                BilingualStudioText.TokenizeWords($"{item.Title} {item.Subtitle} {item.Category} {string.Join(' ', item.Tags)} {item.SearchableText}"),
                StringComparer.OrdinalIgnoreCase);
            var concepts = new HashSet<string>(
                BilingualStudioText.ExtractConcepts($"{item.Title} {item.Subtitle} {item.Category} {string.Join(' ', item.Tags)} {item.SearchableText}"),
                StringComparer.OrdinalIgnoreCase);
            entries.Add(new IndexedEntry(item, vec, words, concepts));
        }

        return new SemanticIndex(entries, idf, builtAtUtc);
    }

    public IReadOnlyList<SemanticRecommendation> Recommend(
        SemanticIndex index,
        string query,
        IReadOnlyCollection<string>? itemTypes,
        int topK = 18)
    {
        if (string.IsNullOrWhiteSpace(query) || index.Entries.Count == 0)
            return [];

        var queryFeats = BilingualStudioText.ExtractFeatures(query, includeConcepts: true);
        if (queryFeats.Count == 0) return [];

        var queryVec = EmbedFeatures(queryFeats, index.IdfWeights);
        var queryWords = new HashSet<string>(BilingualStudioText.TokenizeWords(query), StringComparer.OrdinalIgnoreCase);
        var queryConcepts = new HashSet<string>(BilingualStudioText.ExtractConcepts(query), StringComparer.OrdinalIgnoreCase);
        var allowedTypes = itemTypes is { Count: > 0 }
            ? new HashSet<string>(itemTypes, StringComparer.OrdinalIgnoreCase)
            : null;

        var results = new List<SemanticRecommendation>();
        foreach (var entry in index.Entries)
        {
            if (allowedTypes is not null && !allowedTypes.Contains(entry.Item.ItemType))
                continue;

            var cosine = MlMath.CosineSimilarity(queryVec, entry.Vector);
            if (cosine <= 0.04) continue;

            var matchedTerms = queryWords
                .Where(w => entry.Words.Contains(w) || entry.Item.Title.Contains(w, StringComparison.OrdinalIgnoreCase))
                .Take(5)
                .ToList();

            var sharedConcepts = queryConcepts
                .Where(c => entry.Concepts.Contains(c))
                .Take(4)
                .ToList();

            // Exact title substring match gets a clean relevance boost while preserving semantic discovery.
            var titleBoost = entry.Item.Title.Contains(query.Trim(), StringComparison.OrdinalIgnoreCase) ? 0.14 : 0.0;
            var score = Math.Round(Math.Clamp((cosine + titleBoost) * 100.0, 1.0, 99.5), 1);

            results.Add(new SemanticRecommendation(
                entry.Item.ItemType,
                entry.Item.Id,
                entry.Item.Title,
                entry.Item.Subtitle,
                entry.Item.Category,
                entry.Item.Route,
                score,
                matchedTerms,
                sharedConcepts));
        }

        return [.. results
            .OrderByDescending(r => r.SimilarityScore)
            .ThenByDescending(r => r.SharedConcepts.Count)
            .Take(Math.Clamp(topK, 1, 50))];
    }

    /// <summary>
    /// Signed random-projection feature hashing into a fixed 384-dim L2-normalized vector.
    /// Produces collision-resistant embeddings across English, Devanagari Hindi, and concept tokens.
    /// </summary>
    public static float[] EmbedFeatures(
        IReadOnlyList<(string Feature, double Weight)> features,
        IReadOnlyDictionary<string, double> idf)
    {
        var vec = new float[EmbeddingDimensions];
        foreach (var (feat, baseWeight) in features)
        {
            var w = baseWeight * (idf.TryGetValue(feat, out var idfVal) ? idfVal : 1.35);
            // Double-hash projection reduces collision noise cleanly.
            var h1 = MlMath.Fnv1a32(feat);
            var h2 = MlMath.Fnv1a32(feat + "#2");
            var idx1 = (int)(h1 % (uint)EmbeddingDimensions);
            var idx2 = (int)(h2 % (uint)EmbeddingDimensions);
            var sign1 = (h1 & 0x8000_0000u) == 0 ? 1.0f : -1.0f;
            var sign2 = (h2 & 0x8000_0000u) == 0 ? 1.0f : -1.0f;
            vec[idx1] += sign1 * (float)w;
            vec[idx2] += sign2 * (float)(w * 0.5);
        }

        MlMath.L2Normalize(vec);
        return vec;
    }
}
