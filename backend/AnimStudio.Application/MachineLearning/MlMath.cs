using System.Globalization;
using System.Text;

namespace AnimStudio.Application.MachineLearning;

/// <summary>
/// Pure-managed numerical machine learning kernels and bilingual (English + Hindi/Hinglish) text
/// featurization utilities shared by AnimStudio's local ML models.
/// </summary>
public static class MlMath
{
    public sealed record RidgeFit(
        double Bias,
        double[] Weights,
        double[] Means,
        double[] Stds,
        double R2,
        double Rmse,
        double Mae,
        int SampleCount);

    /// <summary>
    /// Fits a standardized L2-regularized Ridge Regression model by solving
    /// <c>(Z^T Z + lambda * I) w = Z^T (y - yMean)</c> via Gaussian elimination with partial pivoting.
    /// </summary>
    public static RidgeFit FitRidgeRegression(double[][] x, double[] y, double lambda = 1.5)
    {
        var n = x.Length;
        if (n == 0 || x[0].Length == 0)
            return new RidgeFit(0, [], [], [], 0, 0, 0, 0);

        var p = x[0].Length;
        var means = new double[p];
        var stds = new double[p];

        for (var j = 0; j < p; j++)
        {
            double sum = 0;
            for (var i = 0; i < n; i++) sum += x[i][j];
            means[j] = sum / n;

            double varSum = 0;
            for (var i = 0; i < n; i++)
            {
                var d = x[i][j] - means[j];
                varSum += d * d;
            }
            var std = Math.Sqrt(varSum / Math.Max(1, n));
            stds[j] = std > 1e-8 ? std : 1.0;
        }

        double yMean = 0;
        for (var i = 0; i < n; i++) yMean += y[i];
        yMean /= n;

        // Build normal equations A = Z^T Z + lambda * I, b = Z^T (y - yMean).
        var a = new double[p, p];
        var b = new double[p];
        var zRow = new double[p];

        for (var i = 0; i < n; i++)
        {
            var yi = y[i] - yMean;
            for (var j = 0; j < p; j++)
                zRow[j] = (x[i][j] - means[j]) / stds[j];

            for (var j = 0; j < p; j++)
            {
                b[j] += zRow[j] * yi;
                for (var k = j; k < p; k++)
                    a[j, k] += zRow[j] * zRow[k];
            }
        }

        for (var j = 0; j < p; j++)
        {
            a[j, j] += Math.Max(1e-4, lambda);
            for (var k = 0; k < j; k++)
                a[j, k] = a[k, j];
        }

        var weights = SolveLinearSystem(a, b);

        // Evaluate training residuals + R^2.
        double ssRes = 0, ssTot = 0, absErr = 0;
        for (var i = 0; i < n; i++)
        {
            var pred = PredictLinear(x[i], yMean, weights, means, stds);
            var err = y[i] - pred;
            ssRes += err * err;
            absErr += Math.Abs(err);
            var dy = y[i] - yMean;
            ssTot += dy * dy;
        }

        var rmse = Math.Sqrt(ssRes / n);
        var mae = absErr / n;
        var r2 = ssTot > 1e-10 ? Math.Clamp(1.0 - (ssRes / ssTot), -1.0, 1.0) : 0.0;
        return new RidgeFit(yMean, weights, means, stds, r2, rmse, mae, n);
    }

    public static double PredictLinear(double[] features, double bias, double[] weights, double[] means, double[] stds)
    {
        var sum = bias;
        var len = Math.Min(features.Length, weights.Length);
        for (var j = 0; j < len; j++)
        {
            var z = (features[j] - means[j]) / (stds[j] > 1e-8 ? stds[j] : 1.0);
            sum += weights[j] * z;
        }
        return sum;
    }

    public static double[] SolveLinearSystem(double[,] matrix, double[] rhs)
    {
        var n = rhs.Length;
        var aug = new double[n, n + 1];
        for (var i = 0; i < n; i++)
        {
            for (var j = 0; j < n; j++) aug[i, j] = matrix[i, j];
            aug[i, n] = rhs[i];
        }

        for (var col = 0; col < n; col++)
        {
            var pivotRow = col;
            var maxVal = Math.Abs(aug[col, col]);
            for (var row = col + 1; row < n; row++)
            {
                var abs = Math.Abs(aug[row, col]);
                if (abs > maxVal)
                {
                    maxVal = abs;
                    pivotRow = row;
                }
            }

            if (maxVal < 1e-12) continue;

            if (pivotRow != col)
            {
                for (var j = col; j <= n; j++)
                    (aug[col, j], aug[pivotRow, j]) = (aug[pivotRow, j], aug[col, j]);
            }

            var pivot = aug[col, col];
            for (var row = col + 1; row < n; row++)
            {
                var factor = aug[row, col] / pivot;
                if (Math.Abs(factor) < 1e-15) continue;
                for (var j = col; j <= n; j++)
                    aug[row, j] -= factor * aug[col, j];
            }
        }

        var x = new double[n];
        for (var i = n - 1; i >= 0; i--)
        {
            var diag = aug[i, i];
            if (Math.Abs(diag) < 1e-12)
            {
                x[i] = 0;
                continue;
            }
            var sum = aug[i, n];
            for (var j = i + 1; j < n; j++) sum -= aug[i, j] * x[j];
            x[i] = sum / diag;
        }
        return x;
    }

    public static double Sigmoid(double x)
    {
        if (x >= 0)
        {
            var z = Math.Exp(-x);
            return 1.0 / (1.0 + z);
        }
        var ez = Math.Exp(x);
        return ez / (1.0 + ez);
    }

    public static double[] Softmax(ReadOnlySpan<double> logits)
    {
        if (logits.Length == 0) return [];
        var max = double.NegativeInfinity;
        for (var i = 0; i < logits.Length; i++)
            if (logits[i] > max) max = logits[i];

        var exp = new double[logits.Length];
        double sum = 0;
        for (var i = 0; i < logits.Length; i++)
        {
            exp[i] = Math.Exp(Math.Clamp(logits[i] - max, -50, 50));
            sum += exp[i];
        }

        if (sum <= 0)
        {
            var uniform = 1.0 / logits.Length;
            Array.Fill(exp, uniform);
            return exp;
        }

        for (var i = 0; i < exp.Length; i++) exp[i] /= sum;
        return exp;
    }

    public static void L2Normalize(float[] vector)
    {
        double normSq = 0;
        for (var i = 0; i < vector.Length; i++) normSq += (double)vector[i] * vector[i];
        var norm = Math.Sqrt(normSq);
        if (norm <= 1e-9) return;
        var inv = (float)(1.0 / norm);
        for (var i = 0; i < vector.Length; i++) vector[i] *= inv;
    }

    public static double CosineSimilarity(ReadOnlySpan<float> a, ReadOnlySpan<float> b)
    {
        var len = Math.Min(a.Length, b.Length);
        double dot = 0;
        for (var i = 0; i < len; i++) dot += (double)a[i] * b[i];
        return Math.Clamp(dot, -1.0, 1.0);
    }

    public static uint Fnv1a32(string text)
    {
        const uint offsetBasis = 2166136261u;
        const uint prime = 16777619u;
        var hash = offsetBasis;
        foreach (var ch in text)
        {
            hash ^= ch;
            hash *= prime;
        }
        return hash;
    }

    public static double Percentile(IReadOnlyList<double> sortedAscending, double p)
    {
        if (sortedAscending.Count == 0) return 0;
        if (sortedAscending.Count == 1) return sortedAscending[0];
        var idx = Math.Clamp(p, 0, 1) * (sortedAscending.Count - 1);
        var lo = (int)Math.Floor(idx);
        var hi = (int)Math.Ceiling(idx);
        var frac = idx - lo;
        return sortedAscending[lo] + (sortedAscending[hi] - sortedAscending[lo]) * frac;
    }
}

/// <summary>
/// Bilingual (English + Devanagari Hindi + Romanized Hinglish) text normalization, tokenization,
/// character n-gram extraction, and shared creator concept mapping.
/// </summary>
public static class BilingualStudioText
{
    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "the", "a", "an", "is", "are", "was", "were", "to", "of", "in", "on", "at", "for", "with",
        "and", "or", "but", "this", "that", "it", "be", "by", "from", "as", "into", "about",
        "ka", "ki", "ke", "ko", "se", "me", "mein", "par", "hai", "hain", "tha", "thee", "ho",
        "का", "की", "के", "को", "से", "में", "पर", "है", "हैं", "था", "थी", "और", "या"
    };

    /// <summary>
    /// Bilingual studio concept dictionary mapping English, Hindi, and Hinglish terms to shared
    /// semantic concept IDs so local vector search and classifiers bridge languages effortlessly.
    /// </summary>
    private static readonly (string Concept, string[] Triggers)[] ConceptGroups =
    [
        ("concept:comedy", ["funny", "comedy", "laugh", "haha", "lol", "meme", "roast", "joke", "prank", "jugaad", "bakwas", "mast", "mazaak", "hasna", "hasi", "हंसी", "कॉमेडी", "मजाक", "जुगाड़", "चुटकुला", "लोटपोट"]),
        ("concept:shock", ["shock", "shocked", "omg", "wtf", "twist", "plot", "unbelievable", "secret", "exposed", "caught", "pakda", "hairan", "chaunk", "dhamaka", "अरे", "चौंक", "हैरान", "धमाका", "राज़", "पकड़ा"]),
        ("concept:anger", ["angry", "rage", "fury", "fight", "slap", "shout", "yell", "scold", "daant", "gussa", "thappad", "ladai", "pitai", "गुस्सा", "डांट", "थप्पड़", "लड़ाई", "पिटाई", "चिल्ला"]),
        ("concept:devotional", ["devotional", "bhakti", "bhajan", "aarti", "mantra", "temple", "mandir", "shiva", "shiv", "hanuman", "krishna", "ram", "ganesh", "durga", "god", "divine", "sacred", "rashifal", "horoscope", "astrology", "भक्ति", "भजन", "आरती", "मंदिर", "शिव", "हनुमान", "कृष्ण", "राम", "गणेश", "राशिफल", "मंत्र"]),
        ("concept:sad", ["sad", "cry", "tears", "heartbreak", "alone", "pain", "emotional", "miss", "sorry", "dukhi", "rona", "aansu", "dard", "udaas", "दुखी", "रोना", "आंसू", "दर्द", "उदास", "इमोशनल"]),
        ("concept:excitement", ["excited", "epic", "victory", "win", "wow", "amazing", "awesome", "celebrate", "party", "fire", "lit", "boom", "jeeta", "dhamal", "josh", "shabash", "जीत", "जोश", "धमाल", "कमाल", "वाह", "शाबाश"]),
        ("concept:calm", ["calm", "peace", "relax", "lofi", "ambient", "soft", "gentle", "meditation", "sleep", "morning", "sunrise", "nature", "shanti", "sukoon", "शांति", "सुकून", "सुबह", "ध्यान"]),
        ("concept:school_exam", ["exam", "school", "college", "teacher", "sir", "maam", "student", "homework", "marks", "result", "class", "classroom", "bench", "viva", "परीक्षा", "एग्जाम", "स्कूल", "कॉलेज", "टीचर", "सर", "क्लास"]),
        ("concept:office_work", ["office", "boss", "meeting", "salary", "monday", "deadline", "laptop", "coding", "developer", "interview", "hr", "ऑफिस", "बॉस", "मीटिंग", "सैलरी"]),
        ("concept:family_home", ["mom", "mummy", "papa", "dad", "brother", "sister", "bhai", "behen", "family", "home", "kitchen", "shaadi", "wedding", "chappal", "मम्मी", "पापा", "भाई", "बहन", "घर", "परिवार", "शादी", "चप्पल"]),
        ("concept:animal_nature", ["dog", "cat", "buffalo", "cow", "lion", "tiger", "monkey", "bird", "animal", "jungle", "forest", "village", "farm", "भैंस", "गाय", "शेर", "बंदर", "जंगल", "गाँव", "जानवर"]),
        ("concept:music_audio", ["song", "music", "bgm", "beat", "sfx", "sound", "whoosh", "ding", "pop", "drum", "flute", "guitar", "piano", "vocals", "rap", "गाना", "संगीत", "धुन", "बांसुरी"]),
        ("concept:tutorial_tech", ["tutorial", "guide", "tips", "how", "learn", "trick", "ai", "tech", "code", "studio", "edit", "animation", "3d", "cartoon", "सीखें", "टिप्स", "एनिमेशन"]),
        ("concept:action_punch", ["punch", "kick", "run", "chase", "jump", "boom", "crash", "explosion", "lightning", "storm", "fast", "speed", "भाग", "तेज", "तूफान", "बिजली"])
    ];

    private static readonly Dictionary<string, List<string>> TriggerToConcepts = BuildTriggerMap();

    private static Dictionary<string, List<string>> BuildTriggerMap()
    {
        var map = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
        foreach (var (concept, triggers) in ConceptGroups)
        {
            foreach (var trigger in triggers)
            {
                if (!map.TryGetValue(trigger, out var list))
                {
                    list = [];
                    map[trigger] = list;
                }
                if (!list.Contains(concept, StringComparer.Ordinal))
                    list.Add(concept);
            }
        }
        return map;
    }

    public static List<string> TokenizeWords(string? text, bool dropStopWords = true)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];

        var tokens = new List<string>();
        var sb = new StringBuilder();
        foreach (var ch in text)
        {
            if (char.IsLetterOrDigit(ch) || IsDevanagariMark(ch))
            {
                sb.Append(char.ToLowerInvariant(ch));
            }
            else if (sb.Length > 0)
            {
                Flush(sb, tokens, dropStopWords);
            }
        }
        if (sb.Length > 0) Flush(sb, tokens, dropStopWords);
        return tokens;
    }

    /// <summary>
    /// Extracts word unigrams, word bigrams, character 3-grams, and bilingual studio concept tags
    /// for high-recall English/Hindi/Hinglish ML classification and vectorization.
    /// </summary>
    public static List<(string Feature, double Weight)> ExtractFeatures(string? text, bool includeConcepts = true)
    {
        var features = new List<(string Feature, double Weight)>();
        if (string.IsNullOrWhiteSpace(text)) return features;

        var words = TokenizeWords(text, dropStopWords: true);
        var seenConcepts = new HashSet<string>(StringComparer.Ordinal);

        for (var i = 0; i < words.Count; i++)
        {
            var w = words[i];
            features.Add(("w:" + w, 1.0));

            if (i + 1 < words.Count)
                features.Add(($"b:{w}_{words[i + 1]}", 0.85));

            // Character 3-grams handle inflections, typos, and Devanagari/Hinglish suffixes cleanly.
            if (w.Length >= 4 && w.Length <= 24)
            {
                var padded = $"^{w}$";
                for (var c = 0; c <= padded.Length - 3; c++)
                    features.Add(("c:" + padded.Substring(c, 3), 0.35));
            }

            if (includeConcepts)
            {
                foreach (var concept in MatchConceptsForWord(w))
                {
                    if (seenConcepts.Add(concept))
                        features.Add((concept, 1.8));
                }
            }
        }

        // Punctuation/expression signals matter strongly for hooks and emotion.
        var exclamations = text.Count(c => c == '!');
        var questions = text.Count(c => c == '?');
        if (exclamations > 0) features.Add(("p:excl", Math.Min(2.0, 0.7 + exclamations * 0.4)));
        if (questions > 0) features.Add(("p:quest", Math.Min(2.0, 0.7 + questions * 0.4)));
        if (text.Contains("...", StringComparison.Ordinal) || text.Contains('…'))
            features.Add(("p:ellipsis", 0.8));

        return features;
    }

    public static IReadOnlyList<string> ExtractConcepts(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        var concepts = new HashSet<string>(StringComparer.Ordinal);
        foreach (var word in TokenizeWords(text, dropStopWords: true))
        {
            foreach (var c in MatchConceptsForWord(word))
                concepts.Add(c.Replace("concept:", string.Empty, StringComparison.Ordinal));
        }
        return [.. concepts.OrderBy(c => c, StringComparer.Ordinal)];
    }

    public static double DevanagariRatio(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return 0;
        int letters = 0, devanagari = 0;
        foreach (var ch in text)
        {
            if (char.IsLetter(ch))
            {
                letters++;
                if (ch is >= '\u0900' and <= '\u097F') devanagari++;
            }
        }
        return letters == 0 ? 0 : (double)devanagari / letters;
    }

    public static bool HasEmojiOrSymbol(string? text)
    {
        if (string.IsNullOrEmpty(text)) return false;
        foreach (var rune in text.EnumerateRunes())
        {
            var v = rune.Value;
            if ((v >= 0x1F300 && v <= 0x1FAFF) || (v >= 0x2600 && v <= 0x27BF))
                return true;
        }
        return false;
    }

    private static IEnumerable<string> MatchConceptsForWord(string word)
    {
        if (TriggerToConcepts.TryGetValue(word, out var exact))
        {
            foreach (var c in exact) yield return c;
            yield break;
        }

        if (word.Length >= 5)
        {
            foreach (var kv in TriggerToConcepts)
            {
                if (kv.Key.Length >= 4 && word.StartsWith(kv.Key, StringComparison.OrdinalIgnoreCase))
                {
                    foreach (var c in kv.Value) yield return c;
                }
            }
        }
    }

    private static bool IsDevanagariMark(char ch) =>
        ch is >= '\u0900' and <= '\u097F' && CharUnicodeInfo.GetUnicodeCategory(ch) is UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark;

    private static void Flush(StringBuilder sb, List<string> tokens, bool dropStopWords)
    {
        var token = sb.ToString();
        sb.Clear();
        if (token.Length < 2 && !char.IsDigit(token[0])) return;
        if (dropStopWords && StopWords.Contains(token)) return;
        tokens.Add(token);
    }
}
