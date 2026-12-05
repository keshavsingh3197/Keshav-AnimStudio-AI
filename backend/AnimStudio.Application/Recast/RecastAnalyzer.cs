using System.Text;
using System.Text.RegularExpressions;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Recast;

/// <summary>
/// Re-cuts an imported transcript into a recast draft with text rules only, so the page works with no AI set up:
/// <list type="bullet">
/// <item>speakers come from the transcript's own labels, or from the <c>&gt;&gt;</c> / leading-dash markers
/// captions put at each change of speaker (voices then alternate), or failing both are guessed from the talk's
/// turn-taking: a question is answered by the other voice, and a line that opens with a reply word is a reply;</item>
/// <item>bleeped words in auto-captions ("[ __ ]", "f***") are dropped, not left as stray letters;</item>
/// <item>caption fragments are joined back into whole lines;</item>
/// <item>scenes follow the transcript's segments (pauses and topic breaks), a few lines at least each;</item>
/// <item>each line gets an emotion from its words, and a shot from the conversation's rhythm.</item>
/// </list>
/// Pure: the same script always gives the same draft.
/// </summary>
public static partial class RecastAnalyzer
{
    public const int MaxLines = 400;
    public const int MaxScenes = 20;
    private const int MaxLineChars = 180;
    private const double JoinGapSeconds = 1.0;

    private sealed record Piece(string Text, string? LabelKey, string? Label, bool TurnMark, int Segment, double Start, double End)
    {
        /// <summary>Effects the caption's sound tags called for (rain, lightning...).</summary>
        public IReadOnlyList<string> Effects { get; init; } = [];

        /// <summary>A sound cue from the caption's tags (thunder, explosion...).</summary>
        public string? Sfx { get; init; }
    }

    private sealed class Utterance
    {
        public required string Speaker;
        public required StringBuilder Text;
        public int Segment;
        public double Start;
        public double End;
        public string? Sfx;
        public readonly List<string> Effects = [];

        public void TakeSounds(Piece piece)
        {
            Sfx ??= piece.Sfx;
            foreach (var e in piece.Effects)
                if (!Effects.Contains(e)) Effects.Add(e);
        }
    }

    public static RecastDraft Analyze(Script script, string title)
    {
        ArgumentNullException.ThrowIfNull(script);
        var warnings = new List<string>();

        var pieces = Pieces(script);
        var labelKeys = pieces.Where(p => p.LabelKey is not null).Select(p => p.LabelKey!).Distinct().ToList();
        var markerCount = pieces.Count(p => p.TurnMark);

        RecastSpeakerSource source;
        var labelOf = new Dictionary<string, string>(StringComparer.Ordinal);
        List<(Piece Piece, string Speaker)> spoken;

        if (labelKeys.Count >= 2)
        {
            source = RecastSpeakerSource.Labels;
            var keyOf = new Dictionary<string, string>(StringComparer.Ordinal);
            foreach (var key in labelKeys)
            {
                if (keyOf.Count >= RecastVocabulary.MaxSpeakers) break;
                var speaker = $"S{keyOf.Count + 1}";
                keyOf[key] = speaker;
                labelOf[speaker] = Clean(pieces.First(p => p.LabelKey == key).Label ?? speaker, 30);
            }
            if (labelKeys.Count > RecastVocabulary.MaxSpeakers)
                warnings.Add($"The transcript has {labelKeys.Count} speakers; the quietest ones are folded into S{RecastVocabulary.MaxSpeakers}.");

            var last = "S1";
            spoken = [.. pieces.Select(p =>
            {
                if (p.LabelKey is not null)
                    last = keyOf.TryGetValue(p.LabelKey, out var s) ? s : $"S{RecastVocabulary.MaxSpeakers}";
                return (p, last);
            })];
        }
        else if (markerCount >= 2)
        {
            source = RecastSpeakerSource.Markers;
            var (assigned, names, voices) = AssignTurns(pieces);
            spoken = assigned;
            foreach (var (speaker, name) in names) labelOf[speaker] = name;
            warnings.Add(voices > 2
                ? $"The captions only mark where the speaker changes, so {voices} voices are worked out from the names people call each other. Check who says what, or use AI to sort the speakers."
                : "The captions only mark where the speaker changes, so voices are taken to alternate. Check who says what, or use AI to sort the speakers.");
        }
        else if (labelKeys.Count == 0 && GuessTurns(pieces) is { Count: >= MinGuessedTurns } guessed)
        {
            source = RecastSpeakerSource.Guessed;
            var marked = pieces.Select((p, i) => p with { TurnMark = guessed.Contains(i) }).ToList();
            var (assigned, names, voices) = AssignTurns(marked);
            spoken = assigned;
            foreach (var (speaker, name) in names) labelOf[speaker] = name;
            warnings.Add(voices > 2
                ? $"The captions don't say who is speaking, so {voices} voices are guessed from questions, replies and the names people call each other. Check who says what, or use AI to sort the speakers."
                : "The captions don't say who is speaking, so two voices are guessed from questions and replies. Check who says what, or use AI to sort the speakers.");
        }
        else
        {
            source = RecastSpeakerSource.Single;
            spoken = [.. pieces.Select(p => (p, "S1"))];
            if (labelKeys.Count == 1) labelOf["S1"] = Clean(pieces.First(p => p.LabelKey is not null).Label ?? "S1", 30);
            if (pieces.Count > 0)
                warnings.Add("Only one voice could be found in the captions. Use AI to sort the speakers, or set them line by line.");
        }

        // Auto-captions come without punctuation, so a "line" would run on until the length cap: cut them shorter.
        var punctuated = pieces.Count(p => p.Text.IndexOfAny(['.', '?', '!', '।']) >= 0);
        var unpunctuated = pieces.Count >= 6 && punctuated * 4 < pieces.Count;
        var utterances = Join(spoken, unpunctuated ? 90 : MaxLineChars, unpunctuated ? 0.6 : JoinGapSeconds);
        if (utterances.Count > MaxLines)
        {
            warnings.Add($"The video has {utterances.Count} lines; only the first {MaxLines} are kept.");
            utterances = utterances.Take(MaxLines).ToList();
        }

        var (sceneOfLine, scenes) = CutScenes(utterances);

        var lines = new List<RecastLine>(utterances.Count);
        string? previousSpeaker = null;
        var previousScene = -1;
        for (var i = 0; i < utterances.Count; i++)
        {
            var u = utterances[i];
            var text = u.Text.ToString().Trim();
            var emotion = InferEmotion(text);
            var scene = sceneOfLine[i];
            lines.Add(new RecastLine(i, scene, u.Speaker, text, emotion, null,
                PlanShot(scene != previousScene, u.Speaker != previousSpeaker, emotion, i), Round(u.Start), Round(u.End), u.Sfx,
                u.Effects.Count > 0 ? [.. u.Effects] : null));
            previousSpeaker = u.Speaker;
            previousScene = scene;
        }

        var finalScenes = scenes.Select(s =>
        {
            var sceneLines = lines.Where(l => l.Scene == s.Index).ToList();
            var mood = sceneLines.GroupBy(l => l.Emotion).OrderByDescending(g => g.Count()).Select(g => g.Key).FirstOrDefault();
            // The scene keeps every effect its lines' sound tags called for: a [thunder] anywhere makes it a stormy scene.
            var effects = RecastSounds.Merge(sceneLines.Select(l => l.Effects));
            return s with { Mood = mood, Effects = effects.Count > 0 ? effects : null };
        }).ToList();

        var speakers = lines.GroupBy(l => l.Speaker)
            .OrderBy(g => int.Parse(g.Key.AsSpan(1)))
            .Select(g => new RecastSpeaker(
                g.Key,
                labelOf.TryGetValue(g.Key, out var label) ? label : $"Speaker {g.Key[1..]}",
                g.Count(),
                g.Sum(l => Words(l.Text)),
                Clean(g.OrderByDescending(l => l.Text.Length).First().Text, 90)))
            .ToList();

        if (lines.Count == 0) warnings.Add("The transcript has no spoken lines to recast.");

        return new RecastDraft(script.Id, Clean(title, 120), speakers, finalScenes, lines, source, false, warnings);
    }

    /// <summary>
    /// The emotion a line's words suggest. The script parser's own guess reads every "!" as anger and every "?" as
    /// confusion, which suits written comedy but not real speech, where most exclamations are excitement and most
    /// questions are plain: here an exclamation is angry only with harsh words, happy with warm ones, and otherwise
    /// surprised; a question is confused only when it sounds puzzled.
    /// </summary>
    public static string InferEmotion(string text)
    {
        var guess = RecastVocabulary.Emotion(DialogueScriptParser.InferEmotion(text)) ?? "calm";
        var bare = text.Replace('!', ' ').Replace('?', ' ');
        var fromWords = RecastVocabulary.Emotion(DialogueScriptParser.InferEmotion(bare)) ?? "calm";
        var lower = " " + new string([.. text.ToLowerInvariant().Select(c => char.IsLetter(c) || c == '\'' ? c : ' ')]) + " ";
        static bool Any(string lower, params string[] words) => words.Any(w => lower.Contains(' ' + w + ' ', StringComparison.Ordinal));

        if (guess == "angry" && fromWords == "calm")
        {
            if (Any(lower, "hate", "idiot", "stupid", "jerk", "shut", "get out", "damn", "liar", "how dare", "never", "nalayak", "pagal", "chup"))
                return "angry";
            if (Any(lower, "love", "great", "awesome", "perfect", "nice", "yay", "wow", "yes", "thanks", "thank", "beautiful", "amazing", "wah", "badhiya", "shabash"))
                return "happy";
            return "surprised";
        }
        if (guess == "confused" && fromWords == "calm")
            return Any(lower, "what", "why", "how come", "really", "huh", "kya", "kyun", "kaise", "matlab", "sach") ? "confused" : "calm";
        if (guess == "calm" && Any(lower, "hate", "idiot", "stupid", "jerk", "shut up", "liar"))
            return "angry";
        return guess;
    }

    private const int MinGuessedTurns = 2;

    /// <summary>Words that open a reply rather than carry on a speech.</summary>
    private static readonly string[] ReplyOpeners =
    [
        "yes", "yeah", "yep", "no", "nope", "nah", "okay", "ok", "sure", "right", "exactly", "really", "of course",
        "haan", "han", "ha", "ji", "nahi", "nahin", "accha", "achha", "theek", "thik",
        "हाँ", "हां", "जी", "नहीं", "अच्छा", "ठीक"
    ];

    /// <summary>
    /// Where the speaker probably changes when the captions don't say: after a sentence that ends in a question (the
    /// next sentence answers it), and at a sentence or pause that opens with a reply word. Within one segment only, so a
    /// scene break never flips the voice by itself. Returns the indexes of the pieces that start a new turn.
    /// </summary>
    private static HashSet<int> GuessTurns(List<Piece> pieces)
    {
        var turns = new HashSet<int>();
        for (var i = 1; i < pieces.Count; i++)
        {
            var prev = pieces[i - 1];
            var piece = pieces[i];
            if (prev.Segment != piece.Segment) continue;
            var prevText = prev.Text.TrimEnd('"', '\'', ' ');
            var asked = prevText.EndsWith('?');
            var boundary = asked || prevText.EndsWith('.') || prevText.EndsWith('!') || prevText.EndsWith('।')
                || piece.Start - prev.End >= 0.8;
            if (asked || (boundary && OpensWithReply(piece.Text)))
                turns.Add(i);
        }
        return turns;
    }

    /// <summary>
    /// Who speaks each piece, given where turns change (<see cref="Piece.TurnMark"/>). With nobody named, a new turn
    /// goes back to whoever spoke before, so two people alternate. A turn that calls someone by name ("What do you
    /// think, Priya?", "Ravi, wait") hands the next turn to that person: someone already in the talk if the name is
    /// known, otherwise a new voice, up to <see cref="RecastVocabulary.MaxSpeakers"/>. A name in a plain statement
    /// ("I think so, Ravi.") is taken to be the person being answered, so it names that voice rather than adding one.
    /// </summary>
    private static (List<(Piece Piece, string Speaker)> Spoken, Dictionary<string, string> Names, int Voices) AssignTurns(List<Piece> pieces)
    {
        var nameOf = new Dictionary<string, string>(StringComparer.Ordinal);
        var speakerOf = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var voices = 1;
        var current = "S1";
        string? previous = null;
        (string Name, bool Question)? addressed = null;
        var spoken = new List<(Piece, string)>(pieces.Count);

        for (var i = 0; i < pieces.Count; i++)
        {
            var piece = pieces[i];
            if (i > 0 && piece.TurnMark)
            {
                string next;
                if (addressed is { } known && speakerOf.TryGetValue(known.Name, out var knownSpeaker) && knownSpeaker != current)
                {
                    next = knownSpeaker;
                }
                else if (addressed is { } fresh && !speakerOf.ContainsKey(fresh.Name))
                {
                    if (!fresh.Question && previous is not null && !nameOf.ContainsKey(previous)) next = previous;
                    else if (voices < RecastVocabulary.MaxSpeakers) next = $"S{++voices}";
                    else next = previous ?? "S1";
                    if (!nameOf.ContainsKey(next))
                    {
                        nameOf[next] = fresh.Name;
                        speakerOf[fresh.Name] = next;
                    }
                }
                else
                {
                    next = previous ?? $"S{++voices}";
                }

                if (next != current)
                {
                    previous = current;
                    current = next;
                }
                addressed = null;
            }

            if (Address(piece.Text) is { } a && !(speakerOf.TryGetValue(a.Name, out var self) && self == current))
                addressed = a;
            spoken.Add((piece, current));
        }

        return (spoken, nameOf, voices);
    }

    /// <summary>Words that start a sentence capitalised and are followed by a comma, but are not anyone's name.</summary>
    private static readonly HashSet<string> NotNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "yes", "yeah", "yep", "no", "nope", "nah", "okay", "ok", "sure", "right", "exactly", "really", "well", "so", "oh",
        "ah", "hey", "hi", "hello", "look", "listen", "wait", "please", "sorry", "thanks", "thank", "now", "then", "see",
        "come", "and", "but", "because", "alright", "guys", "everyone", "friends", "sir", "madam", "maam", "bro", "dude",
        "man", "boss", "dear", "hmm", "um", "uh", "what", "why", "how", "who", "where", "when", "you", "we", "they", "he",
        "she", "it", "this", "that", "god", "bhai", "yaar", "arre", "arey", "dekho", "suno", "chalo", "bas", "haan", "han",
        "ji", "nahi", "nahin", "accha", "achha", "theek", "thik", "also", "anyway", "first", "finally", "honestly",
        "seriously", "actually", "basically", "today", "tomorrow", "yesterday", "here", "there", "again", "maybe"
    };

    [GeneratedRegex(@"^\s*(?:(?:hi|hey|hello|oh|arre|oye)\s+)?(?<name>\p{Lu}\p{Ll}{1,15})(?:\s+(?:ji|bhai|didi|sir))?\s*,",
        RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex LeadingAddressRegex();

    [GeneratedRegex(@"^(?<before>.*),\s*(?<name>\p{Lu}\p{Ll}{1,15})(?:\s+(?:ji|bhai|didi|sir))?\s*(?<end>[?.!।]*)\s*[""']?\s*$",
        RegexOptions.CultureInvariant | RegexOptions.Singleline, matchTimeoutMilliseconds: 200)]
    private static partial Regex TrailingAddressRegex();

    [GeneratedRegex(@"(?<=[.?!।])\s+", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex SentenceBreakRegex();

    /// <summary>
    /// The name a line calls someone by, if any. A name at the end counts in a question or exclamation, or after a
    /// short reply ("I think so, Ravi."), but not in a statement like "I live in Delhi, India."
    /// </summary>
    private static (string Name, bool Question)? Address(string text)
    {
        var trimmed = text.Trim();
        var question = trimmed.TrimEnd('"', '\'', ' ').EndsWith('?');
        // A name can open any sentence of the line ("Okay. Priya, can you check?"); the last one counts.
        var sentences = SentenceBreakRegex().Split(trimmed);
        for (var k = sentences.Length - 1; k >= 0; k--)
        {
            var lead = LeadingAddressRegex().Match(sentences[k]);
            if (lead.Success && !NotNames.Contains(lead.Groups["name"].Value))
                return (lead.Groups["name"].Value, question);
        }

        var trail = TrailingAddressRegex().Match(sentences[^1]);
        if (!trail.Success || NotNames.Contains(trail.Groups["name"].Value)) return null;
        var end = trail.Groups["end"].Value;
        var shortReply = trail.Groups["before"].Value.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length <= 3;
        return end.Contains('?') || end.Contains('!') || shortReply ? (trail.Groups["name"].Value, question) : null;
    }

    private static bool OpensWithReply(string text)
    {
        var lower = text.TrimStart().ToLowerInvariant();
        foreach (var word in ReplyOpeners)
        {
            if (!lower.StartsWith(word, StringComparison.Ordinal)) continue;
            if (lower.Length == word.Length) return true;
            var next = lower[word.Length];
            if (!char.IsLetterOrDigit(next)) return true;
        }
        return false;
    }

    /// <summary>The shot a line opens on: wide for a new place, over-the-shoulder and close-ups as the talk goes back and forth, a reaction zoom for a jolt.</summary>
    public static string? PlanShot(bool newScene, bool newSpeaker, string emotion, int index)
    {
        if (newScene) return "wideEstablishing";
        if (emotion is "surprised" or "scared") return "reactionZoom";
        if (emotion is "angry") return "pushIn";
        if (emotion is "laughing") return "twoShot";
        if (newSpeaker) return index % 2 == 0 ? "overShoulder" : "closeUpSpeaker";
        return null;
    }

    private static List<Piece> Pieces(Script script)
    {
        var pieces = new List<Piece>();
        // A cue that is only a sound tag ("[thunder]") has no words to keep: its sound rides on the next spoken piece.
        IReadOnlyList<string> pendingEffects = [];
        string? pendingSfx = null;
        foreach (var segment in script.Segments.OrderBy(s => s.Order))
        {
            foreach (var line in segment.Lines.OrderBy(l => l.SourceStart))
            {
                var raw = System.Net.WebUtility.HtmlDecode(line.Text ?? string.Empty);
                var labelKey = string.IsNullOrWhiteSpace(line.SpeakerKey) ? null : line.SpeakerKey;
                var parts = TurnMarkRegex().Split(raw);
                var start = line.SourceStart.TotalSeconds;
                var end = Math.Max(start, line.SourceEnd.TotalSeconds);
                var span = (end - start) / Math.Max(1, parts.Length);

                for (var p = 0; p < parts.Length; p++)
                {
                    var (effects, sfx) = RecastSounds.Read(parts[p]);
                    pendingEffects = RecastSounds.Merge([pendingEffects, effects]);
                    pendingSfx ??= sfx;
                    var text = StripSounds(parts[p]);
                    // A marker sits before every part but the first, and before the first when the cue opens with one.
                    var mark = p > 0 || LeadingMarkRegex().IsMatch(raw);
                    text = LeadingDashRegex().Replace(text, string.Empty).Trim();
                    if (text.Length == 0) continue;
                    pieces.Add(new Piece(text, labelKey, line.SpeakerLabel, mark, segment.Order,
                        start + span * p, start + span * (p + 1)) { Effects = pendingEffects, Sfx = pendingSfx });
                    pendingEffects = [];
                    pendingSfx = null;
                }
            }
        }
        return pieces;
    }

    /// <summary>Joins caption fragments of one speaker into a line, stopping at a sentence end, a pause or a change of speaker.</summary>
    private static List<Utterance> Join(List<(Piece Piece, string Speaker)> spoken, int maxChars, double joinGap)
    {
        var result = new List<Utterance>();
        Utterance? current = null;
        foreach (var (piece, speaker) in spoken)
        {
            var canJoin = current is not null
                && current.Speaker == speaker
                && !piece.TurnMark
                && current.Segment == piece.Segment
                && piece.Start - current.End <= joinGap
                && current.Text.Length + piece.Text.Length + 1 <= maxChars
                && !EndsSentence(current.Text);

            if (canJoin)
            {
                current!.Text.Append(' ').Append(piece.Text);
                current.End = piece.End;
                current.TakeSounds(piece);
                continue;
            }

            current = new Utterance
            {
                Speaker = speaker,
                Text = new StringBuilder(piece.Text.Length > MaxLineChars ? piece.Text[..MaxLineChars] : piece.Text),
                Segment = piece.Segment,
                Start = piece.Start,
                End = piece.End
            };
            current.TakeSounds(piece);
            result.Add(current);
        }
        return result;
    }

    /// <summary>Scenes follow the transcript's segments, merged so each has a few lines and there are at most <see cref="MaxScenes"/>.</summary>
    private static (int[] SceneOfLine, List<RecastScene> Scenes) CutScenes(List<Utterance> utterances)
    {
        var sceneOfLine = new int[utterances.Count];
        var scenes = new List<RecastScene>();
        if (utterances.Count == 0) return (sceneOfLine, scenes);

        var minLines = Math.Max(5, (int)Math.Ceiling(utterances.Count / (double)MaxScenes));
        var startLine = 0;
        for (var i = 0; i < utterances.Count; i++)
        {
            var isLast = i == utterances.Count - 1;
            var segmentEnds = isLast || utterances[i + 1].Segment != utterances[i].Segment;
            var size = i - startLine + 1;
            var remaining = utterances.Count - i - 1;
            var close = isLast || (segmentEnds && size >= minLines && remaining >= minLines / 2 && scenes.Count < MaxScenes - 1);
            if (!close) continue;

            var index = scenes.Count;
            var text = string.Join(' ', utterances.Skip(startLine).Take(size).Select(u => u.Text.ToString()));
            var setting = SceneDirectives.InferSetting(text);
            if (setting == SceneSetting.Auto && index > 0) setting = Enum.Parse<SceneSetting>(scenes[index - 1].Setting);
            var time = SceneDirectives.InferTime(text);

            for (var j = startLine; j <= i; j++) sceneOfLine[j] = index;
            scenes.Add(new RecastScene(index, Round(utterances[startLine].Start), Round(utterances[i].End),
                setting.ToString(), time.ToString(), null));
            startLine = i + 1;
        }
        return (sceneOfLine, scenes);
    }

    /// <summary>Drops caption sound tags ([Music], (applause), ♪) and anything that could read as a stage direction.</summary>
    public static string StripSounds(string text)
    {
        // Bleeps first, so "[ __ ]" and "f***" go as a whole word rather than leaving a letter behind.
        var stripped = BleepRegex().Replace(text, " ");
        stripped = SoundTagRegex().Replace(stripped, " ");
        stripped = stripped.Replace('♪', ' ').Replace('♫', ' ');
        // A dropped word can leave "oh , the door": pull the punctuation back onto the word before it.
        return SpaceBeforePunctuationRegex().Replace(Clean(stripped, 400), "$1");
    }

    /// <summary>Collapses whitespace, drops control characters and brackets, and clips.</summary>
    public static string Clean(string? text, int max)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;
        var sb = new StringBuilder(text.Length);
        var space = false;
        foreach (var ch in text)
        {
            if (char.IsControl(ch) || char.IsWhiteSpace(ch) || ch is '[' or ']' or '(' or ')' or '{' or '}' or '<' or '>' or '|')
            {
                space = sb.Length > 0;
                continue;
            }
            if (space) sb.Append(' ');
            space = false;
            sb.Append(ch);
        }
        var result = sb.ToString().Trim();
        return result.Length <= max ? result : result[..max].TrimEnd();
    }

    public static int Words(string text) =>
        text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;

    private static bool EndsSentence(StringBuilder text)
    {
        for (var i = text.Length - 1; i >= 0; i--)
        {
            var ch = text[i];
            if (char.IsWhiteSpace(ch) || ch is '"' or '\'') continue;
            return ch is '.' or '?' or '!' or '।' or '…';
        }
        return false;
    }

    private static double Round(double seconds) => Math.Round(seconds, 2);

    [GeneratedRegex(@"\s*>>\s*")]
    private static partial Regex TurnMarkRegex();

    [GeneratedRegex(@"^\s*(>>|[-–—]\s)")]
    private static partial Regex LeadingMarkRegex();

    [GeneratedRegex(@"^[-–—]\s+")]
    private static partial Regex LeadingDashRegex();

    [GeneratedRegex(@"[\[\(][^\]\)]{0,40}[\]\)]")]
    private static partial Regex SoundTagRegex();

    /// <summary>
    /// A bleeped word: YouTube's "[ __ ]" (also with no-break spaces), bare underscores, a word masked with stars or
    /// hashes ("f***", "s**t", "##", "#$%&amp;"), or a written "*bleep*" / "[bleep]" / "[censored]".
    /// </summary>
    [GeneratedRegex(@"[\[\(]\s*(?:_{2,}|bleep(?:ed)?|censored|expletive)\s*[\]\)]|\*\s*bleep\s*\*|\b\p{L}+\*+\p{L}*|\b\w*#{2,}\w*|_{2,}|[#$%&@*]{3,}", RegexOptions.IgnoreCase)]
    private static partial Regex BleepRegex();

    [GeneratedRegex(@"\s+([,.!?;:।])")]
    private static partial Regex SpaceBeforePunctuationRegex();
}
