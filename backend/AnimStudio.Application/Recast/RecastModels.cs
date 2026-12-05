using AnimStudio.Application.Kit;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Recast;

/// <summary>One voice found in the source video. <see cref="Key"/> is always <c>S1</c>..<c>S12</c> (<see cref="RecastVocabulary.MaxSpeakers"/>).</summary>
public sealed record RecastSpeaker(string Key, string Label, int LineCount, int WordCount, string? Sample);

/// <summary>
/// A stretch of the video that plays in one place. Setting and time are <see cref="SceneSetting"/> / <see cref="SceneTimeOfDay"/>
/// names; <see cref="Effects"/> are <see cref="RecastVocabulary.Effects"/> words (rain, lightning...), null for none.
/// </summary>
public sealed record RecastScene(
    int Index,
    double StartSeconds,
    double EndSeconds,
    string Setting,
    string Time,
    string? Mood,
    IReadOnlyList<string>? Effects = null);

/// <summary>
/// One spoken line, re-cut from caption fragments. <see cref="Action"/> and <see cref="Shot"/> are null for "let the
/// renderer choose"; when set they are names from <see cref="RecastVocabulary"/>. <see cref="Sfx"/> is a sound cue
/// from <see cref="RecastVocabulary.Sounds"/> (thunder, explosion...) played on the line, or null. <see cref="Effects"/>
/// are the scene effects the line's caption sound tags called for; its scene shows them.
/// </summary>
public sealed record RecastLine(
    int Index,
    int Scene,
    string Speaker,
    string Text,
    string Emotion,
    string? Action,
    string? Shot,
    double StartSeconds,
    double EndSeconds,
    string? Sfx = null,
    IReadOnlyList<string>? Effects = null);

/// <summary>How the speakers were told apart, so the page can say how far to trust it.</summary>
public enum RecastSpeakerSource
{
    // Sent to the page by name; add new values at the end.

    /// <summary>Only one voice could be found.</summary>
    Single = 0,

    /// <summary>The transcript named its speakers ("Rahul: ...").</summary>
    Labels = 1,

    /// <summary>The captions marked each change of speaker with <c>&gt;&gt;</c> or a leading dash; voices alternate.</summary>
    Markers = 2,

    /// <summary>A text model read the conversation and said who speaks each line.</summary>
    Ai = 3,

    /// <summary>No labels or markers: voices are guessed to change after a question and before a reply word ("yes", "no", "haan"), and alternate.</summary>
    Guessed = 4
}

/// <summary>What the page edits: the source re-cut into speakers, scenes, shots, emotions and actions.</summary>
public sealed record RecastDraft(
    string ScriptId,
    string Title,
    IReadOnlyList<RecastSpeaker> Speakers,
    IReadOnlyList<RecastScene> Scenes,
    IReadOnlyList<RecastLine> Lines,
    RecastSpeakerSource SpeakerSource,
    bool UsedAi,
    IReadOnlyList<string> Warnings);

/// <summary>Who plays a source speaker: a 3D Kit character's name, or any name with an optional role and look.</summary>
public sealed record RecastCastChoice(string SpeakerKey, string Name, string? Role = null, string? Look = null);

public sealed record RecastComposeInput(
    string? Title,
    IReadOnlyList<RecastScene>? Scenes,
    IReadOnlyList<RecastLine>? Lines,
    IReadOnlyList<RecastCastChoice>? Cast,
    IReadOnlyList<int>? IncludeScenes);

public sealed record RecastComposeResult(
    string Title,
    string Script,
    int LineCount,
    int SceneCount,
    int EstimatedSeconds,
    IReadOnlyList<string> CastNames,
    IReadOnlyList<string> Warnings);

/// <summary>A transcript in the project that can be recast.</summary>
public sealed record RecastSource(
    string ScriptId,
    string IngestId,
    string Title,
    string SourceKind,
    int LineCount,
    double TotalSeconds,
    DateTime CreatedAt);

/// <summary>
/// The closed sets every emotion, action and shot is checked against - from a person or a model alike.
/// Grounded acting only: no dancing, jumping or stunt actions, which read as cartoonish on realistic characters.
/// </summary>
public static class RecastVocabulary
{
    public static readonly IReadOnlyList<string> Emotions =
        ["calm", "happy", "laughing", "sad", "angry", "scared", "surprised", "confused", "proud", "smug"];

    public static readonly IReadOnlyList<string> Actions =
    [
        "pointing", "waving", "nodding", "headShake", "shrug", "thinking", "slapForehead", "doubleTake", "deadpanStare",
        "praying", "blessing", "sitting", "walking", "examining", "sipping", "eating", "callingPhone", "sweeping",
        "stirring", "holdingMic", "showingKey"
    ];

    /// <summary>Shot name → the words the script parser reads as that shot.</summary>
    public static readonly IReadOnlyDictionary<string, string> Shots = new Dictionary<string, string>(StringComparer.Ordinal)
    {
        ["wideEstablishing"] = "wide",
        ["closeUpSpeaker"] = "closeup",
        ["overShoulder"] = "overshoulder",
        ["twoShot"] = "twoshot",
        ["reactionZoom"] = "reaction",
        ["pushIn"] = "pushin",
        ["lowDramatic"] = "lowdramatic"
    };

    /// <summary>Scene effects, as the words a <c>[SCENE]</c> line's <c>FX:</c> reads.</summary>
    public static readonly IReadOnlyList<string> Effects = [.. Enum.GetValues<SceneEffect>().Select(SceneEffectTimeline.Word)];

    /// <summary>Sound cues a line can carry, as the words the script parser reads after <c>sfx:</c>.</summary>
    public static readonly IReadOnlyList<string> Sounds = ["thunder", "explosion", "impact", "water", "gasp", "horn", "brake", "engine"];

    public static readonly IReadOnlyList<string> Settings = Enum.GetNames<SceneSetting>();
    public static readonly IReadOnlyList<string> Times = Enum.GetNames<SceneTimeOfDay>();
    public static IReadOnlyList<string> Roles => KitCatalog.Roles;

    /// <summary>Voices a recast keeps apart: one per character the 3D stage can show.</summary>
    public const int MaxSpeakers = DialogueScriptParser.MaxCast;

    public static string? Emotion(string? value) => Pick(Emotions, value);
    public static string? Action(string? value) => Pick(Actions, value);
    public static string? Shot(string? value) => Pick([.. Shots.Keys], value);
    public static string? Setting(string? value) => Pick(Settings, value);
    public static string? Time(string? value) => Pick(Times, value);
    public static string? Role(string? value) => Pick(Roles, value);
    public static string? Effect(string? value) => Pick(Effects, value);
    public static string? Sound(string? value) => Pick(Sounds, value);

    public static bool IsSpeakerKey(string? value) =>
        value is { Length: 2 or 3 } && value[0] == 'S'
        && int.TryParse(value.AsSpan(1), out var n) && n >= 1 && n <= MaxSpeakers && value == $"S{n}";

    private static string? Pick(IReadOnlyList<string> allowed, string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var trimmed = value.Trim();
        foreach (var candidate in allowed)
            if (string.Equals(candidate, trimmed, StringComparison.OrdinalIgnoreCase))
                return candidate;
        return null;
    }
}
