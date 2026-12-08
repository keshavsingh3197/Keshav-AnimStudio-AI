using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Application.StudioVault;

namespace AnimStudio.Application.VideoCartoon;

/// <summary>
/// The question an AI video reader is asked, the JSON shape its answer must have, and the strict reading of that
/// answer. The answer is untrusted: anything not in the shape is ignored, anything out of range is dropped, and
/// every word is cut down to plain text of a bounded length.
/// </summary>
public static partial class VideoBreakdownRules
{
    public const int MaxPeople = 8;
    public const int MaxScenes = 80;
    public const int MaxMoments = 800;
    public const int MaxSpeechTurns = 800;
    public const int MaxOnScreenTexts = 40;

    public const int MaxLabelLength = 40;
    public const int MaxDescriptionLength = 160;
    public const int MaxRoleLength = 60;
    public const int MaxPlaceLength = 120;
    public const int MaxActionLength = 80;
    public const int MaxOnScreenTextLength = 120;
    public const int MaxLineLength = 300;

    /// <summary>The version of the reading's shape; kept readings of an older one are read again.</summary>
    public const int ShapeVersion = 2;

    /// <summary>The longest video whose times are believed; a reply claiming more is cut to this.</summary>
    public const double MaxDurationSec = 3 * 60 * 60;

    /// <summary>The shortest stretch kept: anything shorter is a rounding artefact.</summary>
    private const double MinSpanSec = 0.05;

    /// <summary>The longest reply read at all.</summary>
    public const int MaxAnswerLength = 400_000;

    public static IReadOnlyList<string> Positions { get; } = ["left", "centre", "right"];
    public static IReadOnlyList<string> Depths { get; } = ["near", "far"];
    public static IReadOnlyList<string> Postures { get; } = ["standing", "sitting", "lying", "walking", "unknown"];
    public static IReadOnlyList<string> Movements { get; } = ["none", "enters", "exits", "walks"];
    public static IReadOnlyList<string> Gazes { get; } = ["person", "camera", "away", "down", "unknown"];
    public static IReadOnlyList<string> AgeGroups { get; } = ["child", "teen", "adult", "older", "unknown"];

    public static IReadOnlyList<string> Emotions { get; } =
        ["neutral", "happy", "laughing", "angry", "sad", "surprised", "scared", "confused", "annoyed", "unknown"];

    /// <summary>What a speaker's hands do on a line; the cartoon acts it out.</summary>
    public static IReadOnlyList<string> Gestures { get; } =
        ["none", "explain", "point", "shrug", "hands-on-hips", "wave", "think", "laugh", "angry", "facepalm", "clap", "nod", "shake-head"];

    [GeneratedRegex(@"[^\p{L}\p{M}\p{N} ,.'!?:;()&/\-]", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Disallowed();

    [GeneratedRegex(@"\s+", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Spaces();

    /// <summary>
    /// The question. It asks for people described by what can be seen and never named, positions as the viewer sees
    /// them, and times in seconds from the start.
    /// </summary>
    public static string Prompt(double? durationSec)
    {
        var length = durationSec is > 0
            ? $" The video is {durationSec.Value.ToString("0.#", CultureInfo.InvariantCulture)} seconds long."
            : string.Empty;
        return
            "You are watching a short comedy video, with its sound, so it can be re-made as a flat 2D cartoon with other " +
            "characters acting it out over the original audio." + length + " Describe it for the animator. Rules:\n" +
            "- Do not name, identify or guess the identity of any real person. Describe people only by what can be seen.\n" +
            "- people: everyone who appears, each with one id (1, 2, 3...) kept for the WHOLE video, also after cuts and when " +
            "they leave and come back. Number them in the order they first appear. label is 2-3 words (\"man in blue\"), " +
            "description is their clothes, hair and anything that tells them apart, role is their part in the scene.\n" +
            "- moments: for each person, consecutive stretches (start/end in seconds) in which their place and action stay " +
            "the same. position is left, centre or right AS THE VIEWER SEES THE FRAME; depth is near or far. gaze is person " +
            "(then looksAtPersonId is whom they look at), camera, away, down or unknown. movement is enters or exits when they " +
            "walk in or out of the frame, walks when they walk within it. Cover each person's whole time on screen.\n" +
            "- speech: the script. Every turn of speaking, with who speaks (personId) and when; two people never speak in " +
            "one turn, so split a turn where the speaker changes. Use the sound and the mouths. text is the exact words as " +
            "spoken, in the language spoken (write Hindi in Devanagari, English in Latin letters). emotion is how it is said. " +
            "gesture is what their hands do, or what would suit the line: " + string.Join(", ", Gestures) + ". toPersonId " +
            "is whom it is said to. Never leave text empty: write the words you hear, your best guess when they are " +
            "unclear. Leave out laughter and music.\n" +
            "- scenes: each shot or place, in order. setting is the closest of " + string.Join(", ", SettingKeys) +
            ", place is a few words about the place, no people. isCutaway is true for a shot with none of the people in it.\n" +
            "- onScreenText: words drawn on the video (captions, signs), as written, with when they show.\n" +
            "- Times are seconds from the start of the video, with one decimal. Use the JSON shape given; leave a list empty " +
            "rather than guess.";
    }

    /// <summary>The setting keys the reader may answer with: the vault's background presets.</summary>
    public static IReadOnlyList<string> SettingKeys => VideoSceneRules.SettingKeys;

    /// <summary>
    /// The answer's shape, as Gemini's <c>responseSchema</c> (an OpenAPI subset). The parser does not rely on it:
    /// a reader that ignores it is read the same strict way.
    /// </summary>
    public static object ResponseSchema() => new Dictionary<string, object>
    {
        ["type"] = "OBJECT",
        ["properties"] = new Dictionary<string, object>
        {
            ["durationSec"] = Number(),
            ["people"] = ArrayOf(ObjectOf(new()
            {
                ["id"] = Integer(),
                ["label"] = Text(),
                ["description"] = Text(),
                ["ageGroup"] = OneOf(AgeGroups),
                ["role"] = Text(),
            })),
            ["moments"] = ArrayOf(ObjectOf(new()
            {
                ["start"] = Number(),
                ["end"] = Number(),
                ["personId"] = Integer(),
                ["position"] = OneOf(Positions),
                ["depth"] = OneOf(Depths),
                ["posture"] = OneOf(Postures),
                ["movement"] = OneOf(Movements),
                ["action"] = Text(),
                ["gaze"] = OneOf(Gazes),
                ["looksAtPersonId"] = Integer(nullable: true),
                ["emotion"] = OneOf(Emotions),
            }, optional: ["looksAtPersonId"])),
            ["speech"] = ArrayOf(ObjectOf(new()
            {
                ["start"] = Number(),
                ["end"] = Number(),
                ["personId"] = Integer(),
                ["text"] = Text(),
                ["emotion"] = OneOf(Emotions),
                ["gesture"] = OneOf(Gestures),
                ["toPersonId"] = Integer(nullable: true),
            }, optional: ["toPersonId", "gesture", "emotion"])),
            ["scenes"] = ArrayOf(ObjectOf(new()
            {
                ["start"] = Number(),
                ["end"] = Number(),
                ["setting"] = Text(),
                ["place"] = Text(),
                ["isCutaway"] = new Dictionary<string, object> { ["type"] = "BOOLEAN" },
            })),
            ["onScreenText"] = ArrayOf(ObjectOf(new()
            {
                ["start"] = Number(),
                ["end"] = Number(),
                ["text"] = Text(),
            })),
        },
        ["required"] = new[] { "people", "moments", "speech", "scenes", "onScreenText" },
    };

    private static Dictionary<string, object> Number() => new() { ["type"] = "NUMBER" };

    private static Dictionary<string, object> Integer(bool nullable = false) =>
        nullable ? new() { ["type"] = "INTEGER", ["nullable"] = true } : new() { ["type"] = "INTEGER" };

    private static Dictionary<string, object> Text() => new() { ["type"] = "STRING" };

    private static Dictionary<string, object> OneOf(IReadOnlyList<string> values) =>
        new() { ["type"] = "STRING", ["enum"] = values.ToArray() };

    private static Dictionary<string, object> ArrayOf(object items) => new() { ["type"] = "ARRAY", ["items"] = items };

    private static Dictionary<string, object> ObjectOf(Dictionary<string, object> properties, string[]? optional = null) => new()
    {
        ["type"] = "OBJECT",
        ["properties"] = properties,
        ["required"] = properties.Keys.Where(k => optional is null || !optional.Contains(k)).ToArray(),
    };

    /// <summary>
    /// Reads the reader's answer strictly. Returns null when it is not a JSON object at all; otherwise a breakdown
    /// holding only the entries that passed every check (which may be empty).
    /// </summary>
    /// <param name="knownDurationSec">The video's real length when the caller knows it; times are kept inside it.</param>
    public static VideoBreakdown? Parse(string? answer, double? knownDurationSec)
    {
        if (string.IsNullOrWhiteSpace(answer) || answer.Length > MaxAnswerLength) return null;

        var json = answer.Trim();
        if (json.StartsWith("```", StringComparison.Ordinal))
        {
            json = json.Trim('`').Trim();
            if (json.StartsWith("json", StringComparison.OrdinalIgnoreCase)) json = json[4..].Trim();
        }

        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = 16 });
        }
        catch (JsonException)
        {
            return null;
        }

        using (doc)
        {
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object) return null;

            var duration = knownDurationSec is { } known && double.IsFinite(known) && known > 0
                ? Math.Min(known, MaxDurationSec)
                : Num(root, "durationSec") is { } said && said > 0 ? Math.Min(said, MaxDurationSec) : MaxDurationSec;

            var people = new List<VideoPerson>();
            foreach (var p in Items(root, "people", MaxPeople * 4))
            {
                if (people.Count >= MaxPeople) break;
                if (Int(p, "id") is not { } id || id is < 1 or > 99 || people.Any(x => x.Id == id)) continue;
                var label = Clean(Str(p, "label"), MaxLabelLength);
                people.Add(new VideoPerson(
                    id,
                    label.Length > 0 ? label : $"person {id}",
                    Clean(Str(p, "description"), MaxDescriptionLength),
                    Allowed(Str(p, "ageGroup"), AgeGroups) ?? "unknown",
                    Clean(Str(p, "role"), MaxRoleLength)));
            }
            var ids = people.Select(p => p.Id).ToHashSet();

            var moments = new List<VideoPersonMoment>();
            foreach (var m in Items(root, "moments", MaxMoments * 2))
            {
                if (moments.Count >= MaxMoments) break;
                if (Span(m, duration) is not (double start, double end)) continue;
                if (Int(m, "personId") is not { } who || !ids.Contains(who)) continue;
                if (Allowed(Str(m, "position"), Positions) is not { } position) continue;

                var gaze = Allowed(Str(m, "gaze"), Gazes) ?? "unknown";
                var target = Int(m, "looksAtPersonId");
                if (gaze == "person" && (target is null || target == who || !ids.Contains(target.Value)))
                    gaze = "unknown";
                moments.Add(new VideoPersonMoment(
                    start, end, who, position,
                    Allowed(Str(m, "depth"), Depths) ?? "near",
                    Allowed(Str(m, "posture"), Postures) ?? "unknown",
                    Allowed(Str(m, "movement"), Movements) ?? "none",
                    Clean(Str(m, "action"), MaxActionLength),
                    gaze,
                    gaze == "person" ? target : null,
                    Allowed(Str(m, "emotion"), Emotions) ?? "unknown"));
            }

            var speech = new List<VideoSpeechTurn>();
            foreach (var s in Items(root, "speech", MaxSpeechTurns * 2))
            {
                if (speech.Count >= MaxSpeechTurns) break;
                if (Span(s, duration) is not (double start, double end)) continue;
                if (Int(s, "personId") is not { } who || !ids.Contains(who)) continue;
                var to = Int(s, "toPersonId") is { } toId && toId != who && ids.Contains(toId) ? toId : (int?)null;
                speech.Add(new VideoSpeechTurn(
                    start, end, who,
                    Clean(Str(s, "text"), MaxLineLength),
                    Allowed(Str(s, "emotion"), Emotions) ?? "unknown",
                    Allowed(Str(s, "gesture"), Gestures) ?? "none",
                    to));
            }

            var scenes = new List<VideoScenePart>();
            foreach (var s in Items(root, "scenes", MaxScenes * 2))
            {
                if (scenes.Count >= MaxScenes) break;
                if (Span(s, duration) is not (double start, double end)) continue;
                var setting = Str(s, "setting")?.Trim();
                var key = SettingKeys.FirstOrDefault(k => string.Equals(k, setting, StringComparison.OrdinalIgnoreCase));
                scenes.Add(new VideoScenePart(
                    start, end, key, Clean(Str(s, "place"), MaxPlaceLength),
                    s.TryGetProperty("isCutaway", out var c) && c.ValueKind == JsonValueKind.True));
            }

            var texts = new List<VideoOnScreenText>();
            foreach (var t in Items(root, "onScreenText", MaxOnScreenTexts * 2))
            {
                if (texts.Count >= MaxOnScreenTexts) break;
                if (Span(t, duration) is not (double start, double end)) continue;
                var text = Clean(Str(t, "text"), MaxOnScreenTextLength);
                if (text.Length > 0) texts.Add(new VideoOnScreenText(start, end, text));
            }

            return new VideoBreakdown(
                duration >= MaxDurationSec ? Math.Round(LastEnd(moments, speech, scenes, texts), 2) : Math.Round(duration, 2),
                people,
                [.. scenes.OrderBy(s => s.Start)],
                [.. moments.OrderBy(m => m.Start).ThenBy(m => m.PersonId)],
                [.. speech.OrderBy(s => s.Start)],
                [.. texts.OrderBy(t => t.Start)]);
        }
    }

    /// <summary>True when the reading has speech turns and not one of them has its words.</summary>
    public static bool HasNoWords(VideoBreakdown breakdown) =>
        breakdown.Speech.Count > 0 && breakdown.Speech.All(s => string.IsNullOrWhiteSpace(s.Text));

    /// <summary>
    /// Letters, digits and plain punctuation only (no markup, no control characters, no emoji), single-spaced and
    /// cut to <paramref name="max"/> characters.
    /// </summary>
    public static string Clean(string? text, int max)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        if (text.Length > max * 4) text = text[..(max * 4)];
        var cleaned = Spaces().Replace(Disallowed().Replace(text, " "), " ").Trim();
        return cleaned.Length > max ? cleaned[..max].TrimEnd() : cleaned;
    }

    private static double LastEnd(
        List<VideoPersonMoment> moments, List<VideoSpeechTurn> speech, List<VideoScenePart> scenes, List<VideoOnScreenText> texts) =>
        new[]
        {
            moments.Select(m => m.End).DefaultIfEmpty(0).Max(),
            speech.Select(s => s.End).DefaultIfEmpty(0).Max(),
            scenes.Select(s => s.End).DefaultIfEmpty(0).Max(),
            texts.Select(t => t.End).DefaultIfEmpty(0).Max(),
        }.Max();

    private static IEnumerable<JsonElement> Items(JsonElement root, string name, int max)
    {
        if (!root.TryGetProperty(name, out var list) || list.ValueKind != JsonValueKind.Array) yield break;
        var seen = 0;
        foreach (var item in list.EnumerateArray())
        {
            if (++seen > max) yield break;
            if (item.ValueKind == JsonValueKind.Object) yield return item;
        }
    }

    /// <summary>start and end, inside the video and in order; null when they are missing or make no sense.</summary>
    private static (double Start, double End)? Span(JsonElement item, double duration)
    {
        if (Num(item, "start") is not { } start || Num(item, "end") is not { } end) return null;
        start = Math.Max(0, start);
        end = Math.Min(duration, end);
        if (start >= duration || end - start < MinSpanSec) return null;
        return (Math.Round(start, 2), Math.Round(end, 2));
    }

    private static double? Num(JsonElement item, string name)
    {
        if (!item.TryGetProperty(name, out var v)) return null;
        double value;
        if (v.ValueKind == JsonValueKind.Number) value = v.GetDouble();
        else if (v.ValueKind == JsonValueKind.String
                 && double.TryParse(v.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed)) value = parsed;
        else return null;
        return double.IsFinite(value) ? value : null;
    }

    /// <summary>A whole number, or a number string such as "2" (some readers quote ids).</summary>
    private static int? Int(JsonElement item, string name) =>
        Num(item, name) is { } value && value == Math.Floor(value) && Math.Abs(value) < 1_000_000 ? (int)value : null;

    private static string? Str(JsonElement item, string name) =>
        item.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    private static string? Allowed(string? value, IReadOnlyList<string> allowed)
    {
        var v = value?.Trim();
        if (string.Equals(v, "center", StringComparison.OrdinalIgnoreCase)) v = "centre";
        return allowed.FirstOrDefault(a => string.Equals(a, v, StringComparison.OrdinalIgnoreCase));
    }
}
