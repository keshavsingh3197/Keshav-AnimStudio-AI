using System.Globalization;
using System.Text;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Recast;

/// <summary>
/// Writes a recast draft as a 3D script, with the user's characters in place of the source speakers:
/// <code>
/// [CAST]: Bunty | ComicBobble | yellow kurta
/// [SCENE]: Kitchen | Day | happy | FX: rain
/// [Bunty]: Chai ready hai? (happy, pointing, shot: closeup, sfx: thunder)
/// </code>
/// Every value is checked against the same allowlists the script parser uses, and spoken text loses brackets and
/// parentheses, so nothing typed on the page (or said in the video) can smuggle in a direction. Pure.
/// </summary>
public static class RecastComposer
{
    public const int MaxLines = 600;
    public const int MaxTextChars = 400;
    private const int MaxNameChars = 34;
    private const int MaxLookChars = 160;

    public static RecastComposeResult Compose(RecastComposeInput input)
    {
        ArgumentNullException.ThrowIfNull(input);
        var warnings = new List<string>();

        var lines = input.Lines ?? [];
        if (lines.Count == 0)
            throw EditingException.Invalid("lines-required", "There are no lines to recast.");
        if (lines.Count > MaxLines)
            throw EditingException.Invalid("too-many-lines", $"A recast holds at most {MaxLines} lines.");

        var scenes = (input.Scenes ?? []).Where(s => s.Index >= 0).GroupBy(s => s.Index).ToDictionary(g => g.Key, g => g.First());
        var include = input.IncludeScenes is { Count: > 0 } ? input.IncludeScenes.ToHashSet() : null;

        // Cast: one name per source speaker; anyone unmapped keeps a plain "Speaker N" name.
        var castOf = new Dictionary<string, (string Name, string? Role, string? Look)>(StringComparer.Ordinal);
        foreach (var choice in input.Cast ?? [])
        {
            if (!RecastVocabulary.IsSpeakerKey(choice.SpeakerKey))
                throw EditingException.Invalid("speaker-invalid", $"Each cast choice must name a source speaker (S1 to S{RecastVocabulary.MaxSpeakers}).");
            var name = Name(choice.Name);
            if (name.Length == 0)
                throw EditingException.Invalid("cast-name-invalid", "Give every character a name (letters, numbers and spaces).");
            if (!string.IsNullOrWhiteSpace(choice.Role) && RecastVocabulary.Role(choice.Role) is null)
                throw EditingException.Invalid("role-invalid", "Choose one of the listed roles.");
            var look = Look(choice.Look);
            castOf[choice.SpeakerKey] = (name, RecastVocabulary.Role(choice.Role), look);
            if (look is not null && !SceneDirectives.ReadLookColours(look).Any)
                warnings.Add($"{name}'s look names no colour the renderer knows, so the outfit keeps its default colours. Try words like grey, navy, beige, red or dark blue.");
        }

        var kept = lines
            .Where(l => include is null || include.Contains(l.Scene))
            .OrderBy(l => l.Index)
            .ToList();
        if (kept.Count == 0)
            throw EditingException.Invalid("no-scenes-selected", "Choose at least one scene to recast.");

        var body = new StringBuilder();
        var usedNames = new List<string>();
        var sceneCount = 0;
        var previousScene = int.MinValue;
        double seconds = 0;
        var lineCount = 0;

        foreach (var line in kept)
        {
            if (!RecastVocabulary.IsSpeakerKey(line.Speaker))
                throw EditingException.Invalid("speaker-invalid", $"Every line must be spoken by S1 to S{RecastVocabulary.MaxSpeakers}.");

            var text = Spoken(line.Text);
            if (text.Length == 0) continue;

            if (line.Scene != previousScene)
            {
                previousScene = line.Scene;
                sceneCount++;
                seconds += 1.5;
                if (scenes.TryGetValue(line.Scene, out var scene))
                    body.Append("[SCENE]: ").Append(SceneLine(scene)).Append('\n');
            }

            var name = castOf.TryGetValue(line.Speaker, out var cast) ? cast.Name : $"Speaker {line.Speaker[1..]}";
            if (!usedNames.Contains(name, StringComparer.OrdinalIgnoreCase)) usedNames.Add(name);

            var cues = new List<string>(3);
            var emotion = RecastVocabulary.Emotion(line.Emotion);
            if (emotion is not null) cues.Add(emotion);
            else if (!string.IsNullOrWhiteSpace(line.Emotion)) throw EditingException.Invalid("emotion-invalid", "Choose one of the listed emotions.");

            var action = RecastVocabulary.Action(line.Action);
            if (action is not null) cues.Add(ActionWords(action));
            else if (!string.IsNullOrWhiteSpace(line.Action)) throw EditingException.Invalid("action-invalid", "Choose one of the listed actions.");

            var shot = RecastVocabulary.Shot(line.Shot);
            if (shot is not null) cues.Add("shot: " + RecastVocabulary.Shots[shot]);
            else if (!string.IsNullOrWhiteSpace(line.Shot)) throw EditingException.Invalid("shot-invalid", "Choose one of the listed shots.");

            var sfx = RecastVocabulary.Sound(line.Sfx);
            if (sfx is not null) cues.Add("sfx: " + sfx);
            else if (!string.IsNullOrWhiteSpace(line.Sfx)) throw EditingException.Invalid("sfx-invalid", "Choose one of the listed sounds.");

            body.Append('[').Append(name).Append("]: ").Append(text);
            if (cues.Count > 0) body.Append(" (").Append(string.Join(", ", cues)).Append(')');
            body.Append('\n');

            seconds += 0.5 + RecastAnalyzer.Words(text) / 2.4;
            lineCount++;
        }

        if (lineCount == 0)
            throw EditingException.Invalid("lines-required", "There are no lines to recast.");

        var header = new StringBuilder();
        foreach (var name in usedNames)
        {
            var cast = castOf.Values.FirstOrDefault(c => string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase));
            header.Append("[CAST]: ").Append(name);
            if (cast.Role is not null || cast.Look is not null) header.Append(" | ").Append(cast.Role is null ? string.Empty : RoleWords(cast.Role));
            if (cast.Look is not null) header.Append(" | ").Append(cast.Look);
            header.Append('\n');
        }

        var estimated = (int)Math.Ceiling(seconds);
        if (estimated > ProceduralVideoRequest.MaxSeconds)
            warnings.Add($"This runs about {estimated / 60} minutes, longer than one render allows. Choose fewer scenes.");
        if (usedNames.Count > DialogueScriptParser.MaxCast)
            warnings.Add($"The 3D stage shows up to {DialogueScriptParser.MaxCast} characters; the rest will share bodies.");

        var title = Name(input.Title, 120);
        return new RecastComposeResult(
            title.Length == 0 ? "Recast" : title,
            header.Append(body).ToString().TrimEnd('\n'),
            lineCount,
            sceneCount,
            Math.Max(ProceduralVideoRequest.MinSeconds, Math.Min(estimated, ProceduralVideoRequest.MaxSeconds)),
            usedNames,
            warnings);
    }

    private static string SceneLine(RecastScene scene)
    {
        var setting = RecastVocabulary.Setting(scene.Setting)
            ?? throw EditingException.Invalid("setting-invalid", "Choose one of the listed scene settings.");
        var time = RecastVocabulary.Time(scene.Time)
            ?? throw EditingException.Invalid("time-invalid", "Choose one of the listed times of day.");

        var parts = new List<string>(3);
        // "Auto" is left out so the renderer picks a place from what is said.
        if (setting != nameof(SceneSetting.Auto)) parts.Add(SettingWords(setting));
        if (time != nameof(SceneTimeOfDay.Auto)) parts.Add(time.ToLowerInvariant());
        var mood = Mood(scene.Mood);
        if (mood.Length > 0) parts.Add(mood);

        var effects = new List<string>();
        foreach (var e in scene.Effects ?? [])
        {
            var effect = RecastVocabulary.Effect(e)
                ?? throw EditingException.Invalid("effect-invalid", "Choose one of the listed scene effects.");
            if (!effects.Contains(effect)) effects.Add(effect);
        }
        if (effects.Count > SceneEffectTimeline.MaxPerScene)
            throw EditingException.Invalid("too-many-effects", $"A scene holds at most {SceneEffectTimeline.MaxPerScene} effects.");
        if (effects.Count > 0) parts.Add("FX: " + string.Join(", ", effects));
        return parts.Count == 0 ? "auto" : string.Join(" | ", parts);
    }

    /// <summary>The word the cast parser reads as that role: it knows roles by plain words ("woman", "king"), not by their names.</summary>
    public static string RoleWords(string role) => role switch
    {
        "ComicBobble" => "comedian",
        "KingCrown" => "king",
        "SageRishi" => "sage",
        "Divine" => "divine",
        "Scholar" => "scholar",
        "ChildDevotee" => "child",
        "NobleWoman" => "woman",
        "Warrior" => "warrior",
        _ => string.Empty
    };

    /// <summary>The word the script parser reads as that action: it knows a deadpan stare as "stare", and reads "sipping" as eating.</summary>
    public static string ActionWords(string action) => action switch
    {
        "deadpanStare" => "stare",
        "sipping" => "sip",
        _ => action
    };

    /// <summary>The words the scene parser reads as that setting ("LivingRoom" → "living room").</summary>
    public static string SettingWords(string setting)
    {
        // "classroom" is also an archive word, and the archive is matched first.
        if (setting == nameof(SceneSetting.Classroom)) return "blackboard";
        var sb = new StringBuilder();
        foreach (var ch in setting)
        {
            if (char.IsUpper(ch) && sb.Length > 0) sb.Append(' ');
            sb.Append(char.ToLowerInvariant(ch));
        }
        return sb.ToString();
    }

    /// <summary>A spoken line without brackets, parentheses or line breaks.</summary>
    public static string Spoken(string? text) => RecastAnalyzer.Clean(text, MaxTextChars);

    /// <summary>Letters, digits, spaces and . ' - only, so a name can't open a direction or end a speaker tag.</summary>
    public static string Name(string? value, int max = MaxNameChars)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;
        var sb = new StringBuilder();
        foreach (var ch in value.Trim())
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            var ok = char.IsLetterOrDigit(ch) || ch is ' ' or '.' or '\'' or '-'
                     || category is UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark;
            if (ok) sb.Append(ch);
        }
        var name = string.Join(' ', sb.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries));
        return name.Length <= max ? name : name[..max].TrimEnd();
    }

    private static string? Look(string? value)
    {
        var look = RecastAnalyzer.Clean(value?.Replace(':', ' '), MaxLookChars);
        return look.Length == 0 ? null : look;
    }

    private static string Mood(string? value) => Name(value?.Replace('-', ' '), 40);
}
