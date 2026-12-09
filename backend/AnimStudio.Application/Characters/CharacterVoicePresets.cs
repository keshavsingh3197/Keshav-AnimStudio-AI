using AnimStudio.Domain.Characters;

namespace AnimStudio.Application.Characters;

/// <summary>
/// The character voice presets, as effect amounts. The same list (ids and amounts) as the
/// editor's <c>VOICE_PRESETS</c> in <c>frontend/src/app/shared/voice/character-voice.ts</c>, so
/// a voice the server sets sounds the same as one picked in the editor.
///
/// The Vault's character presets were written with descriptive names ("NarratorCalmMale",
/// "DevotionalWarmFemale"…) that matched no preset: the voice was stored with that name and
/// every effect at zero, so a deity spoke in a plain voice. <see cref="Resolve"/> turns those
/// names (and the real ids) into a full voice.
/// </summary>
public static class CharacterVoicePresets
{
    private static CharacterVoice V(
        string id, double pitch = 0, double size = 0, double bass = 0, double treble = 0, double drive = 0,
        double robot = 0, double robotHz = 60, bool radio = false, double echo = 0, double reverb = 0) => new()
    {
        Preset = id, PitchSemitones = pitch, SizeSemitones = size, BassDecibels = bass, TrebleDecibels = treble,
        Drive = drive, Robot = robot, RobotHertz = robotHz, Radio = radio, Echo = echo, Reverb = reverb,
    };

    private static readonly IReadOnlyDictionary<string, CharacterVoice> ById =
        new Dictionary<string, CharacterVoice>(StringComparer.Ordinal)
        {
            ["divine"] = V("divine", pitch: -2, size: -1, bass: 4, treble: 2, reverb: 0.5),
            ["goddess"] = V("goddess", pitch: 5, size: 2.5, treble: 3, reverb: 0.4),
            ["demon"] = V("demon", pitch: -7, size: -3, bass: 6, drive: 0.55, robot: 0.15, robotHz: 40, reverb: 0.2),
            ["villain"] = V("villain", pitch: -4, size: -1.5, bass: 3, drive: 0.3, echo: 0.1),
            ["sage"] = V("sage", pitch: -1, size: -0.5, bass: 2, treble: -2, echo: 0.15, reverb: 0.25),
            ["elder"] = V("elder", pitch: -2, size: -0.5, treble: -4, drive: 0.1),
            ["narrator"] = V("narrator", pitch: -1, size: -1, bass: 3, treble: 1),
            ["man"] = V("man", pitch: -5, size: -2.5, bass: 2),
            ["woman"] = V("woman", pitch: 5, size: 2.5, treble: 2),
            ["child"] = V("child", pitch: 6, size: 4, bass: -4, treble: 2),
            ["giant"] = V("giant", pitch: -9, size: -5, bass: 8, reverb: 0.3),
            ["spirit"] = V("spirit", pitch: 2, size: 1, treble: 4, echo: 0.5, reverb: 0.7),
            ["robot"] = V("robot", pitch: -2, robot: 0.85, robotHz: 45),
            ["radio"] = V("radio", radio: true, drive: 0.22),
        };

    /// <summary>The Vault's descriptive voice names, each to the preset it was meant to be.</summary>
    private static readonly IReadOnlyDictionary<string, string> Legacy =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["NarratorCalmMale"] = "divine",     // Shiva
            ["StorytellerWarm"] = "divine",      // Krishna
            ["EpicDeepMale"] = "divine",         // Ram
            ["HeavyBassMale"] = "giant",         // Hanuman: enormous and booming
            ["DevotionalWarmFemale"] = "goddess", // Durga
            ["WiseElderMale"] = "sage",          // Narad, the pandit / judge
            ["BrightYoungMale"] = "narrator",    // Bablu: a performer's own voice, a little fuller
            ["FunnyHyperMale"] = "narrator",     // Pappu
        };

    public static IReadOnlyCollection<string> Ids => (IReadOnlyCollection<string>)ById.Keys;

    /// <summary>
    /// A fresh copy of the preset that a preset id or a Vault voice name stands for, or null
    /// when it is neither (a TTS voice name like "Charon" is not a voice effect).
    /// </summary>
    public static CharacterVoice? Resolve(string? name)
    {
        var key = name?.Trim();
        if (string.IsNullOrEmpty(key)) return null;
        if (Legacy.TryGetValue(key, out var mapped)) key = mapped;
        return ById.TryGetValue(key.ToLowerInvariant(), out var preset) ? Copy(preset) : null;
    }

    /// <summary>
    /// A stored voice whose preset is a Vault name and whose amounts were never set (all zero)
    /// is read as the preset it was meant to be; any other voice is returned as stored.
    /// </summary>
    public static CharacterVoice? Repair(CharacterVoice? stored)
    {
        if (stored is null || !IsUntouched(stored)) return stored;
        if (stored.Preset is null || !Legacy.ContainsKey(stored.Preset.Trim())) return stored;
        return Resolve(stored.Preset);
    }

    private static bool IsUntouched(CharacterVoice v) =>
        v.PitchSemitones == 0 && v.SizeSemitones == 0 && v.BassDecibels == 0 && v.TrebleDecibels == 0 &&
        v.Drive == 0 && v.Robot == 0 && !v.Radio && v.Echo == 0 && v.Reverb == 0 && v.AiSampleAssetId is null;

    private static CharacterVoice Copy(CharacterVoice p) => new()
    {
        Preset = p.Preset, PitchSemitones = p.PitchSemitones, SizeSemitones = p.SizeSemitones,
        BassDecibels = p.BassDecibels, TrebleDecibels = p.TrebleDecibels, Drive = p.Drive, Robot = p.Robot,
        RobotHertz = p.RobotHertz, Radio = p.Radio, Echo = p.Echo, Reverb = p.Reverb,
    };
}
