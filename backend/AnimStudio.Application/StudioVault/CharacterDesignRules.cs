using System.Text.RegularExpressions;
using AnimStudio.Application.Common;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Characters;

namespace AnimStudio.Application.StudioVault;

/// <summary>
/// What a character's design sheet may hold. Text is short and plain (control characters removed); the movement
/// style, the speech voice and the deity are each one of a fixed list, so nothing free-form reaches a prompt as an
/// instruction or an engine as a voice name.
/// </summary>
public static partial class CharacterDesignRules
{
    public const int MaxPersonality = 400;
    public const int MaxSpeakingStyle = 200;
    public const int MaxColours = 6;
    public const int MaxProps = 8;
    public const int MaxProp = 40;
    public const int MaxCatchphrases = 5;
    public const int MaxCatchphrase = 80;

    /// <summary>How a character moves on stage; the animation reads it for pace and bearing.</summary>
    public static readonly IReadOnlyList<string> MovementStyles =
        ["serene", "regal", "graceful", "warrior", "playful", "energetic", "elderly", "timid", "heavy"];

    public static CharacterDesign? Validate(VaultCharacterDesignDto? dto)
    {
        if (dto is null) return null;

        var movement = Clean(dto.MovementStyle, 20)?.ToLowerInvariant();
        if (movement is not null && !MovementStyles.Contains(movement))
            throw Invalid("Pick a way of moving from the list.");

        var palette = (dto.Palette ?? []).Where(c => !string.IsNullOrWhiteSpace(c)).Select(c => c.Trim().ToLowerInvariant()).Distinct().ToList();
        if (palette.Count > MaxColours) throw Invalid($"At most {MaxColours} colours.");
        if (palette.Any(c => !Colour().IsMatch(c))) throw Invalid("Colours are #rrggbb.");

        var props = List(dto.Props, MaxProps, MaxProp, "things they carry");
        var catchphrases = List(dto.Catchphrases, MaxCatchphrases, MaxCatchphrase, "lines they are known for");

        CharacterSpeechVoice? speech = null;
        var family = Clean(dto.SpeechVoiceFamily, 20)?.ToLowerInvariant();
        var voiceId = Clean(dto.SpeechVoiceId, 40);
        if (family is not null || voiceId is not null)
        {
            var known = StoryVoiceCasting.Catalogue.FirstOrDefault(v =>
                v.Family == family && string.Equals(v.VoiceId, voiceId, StringComparison.OrdinalIgnoreCase));
            if (known is null) throw Invalid("Pick a voice from the list.");
            speech = new CharacterSpeechVoice { Family = known.Family, VoiceId = known.VoiceId };
        }

        var canon = Clean(dto.CanonId, 40);
        if (canon is not null && DeityCanon.Get(canon) is null) throw Invalid("Pick a deity from the list, or none.");

        var traits = new Dictionary<string, int>(StringComparer.Ordinal);
        foreach (var (key, value) in dto.Traits ?? new Dictionary<string, int>())
        {
            var trait = CharacterTraits.Get(key) ?? throw Invalid("Pick a mood or personality from the list.");
            if (value is < CharacterTraits.Min or > CharacterTraits.Max) throw Invalid($"Each dial goes from {CharacterTraits.Min} to {CharacterTraits.Max}.");
            // The middle is no setting at all.
            if (value != CharacterTraits.Neutral) traits[trait.Id] = value;
        }

        var design = new CharacterDesign
        {
            Personality = Clean(dto.Personality, MaxPersonality, "The personality"),
            MovementStyle = movement,
            SpeakingStyle = Clean(dto.SpeakingStyle, MaxSpeakingStyle, "How they speak"),
            Palette = palette,
            Props = props,
            Catchphrases = catchphrases,
            SpeechVoice = speech,
            CanonId = canon is null ? null : DeityCanon.Get(canon)!.Id,
            Traits = traits,
        };
        return IsEmpty(design) ? null : design;
    }

    public static VaultCharacterDesignDto? ToDto(CharacterDesign? d) => d is null ? null : new(
        d.Personality, d.MovementStyle, d.SpeakingStyle, d.Palette, d.Props, d.Catchphrases,
        d.SpeechVoice?.Family, d.SpeechVoice?.VoiceId, d.CanonId, d.Traits.Count == 0 ? null : new Dictionary<string, int>(d.Traits));

    private static bool IsEmpty(CharacterDesign d) =>
        d.Personality is null && d.MovementStyle is null && d.SpeakingStyle is null && d.Palette.Count == 0
        && d.Props.Count == 0 && d.Catchphrases.Count == 0 && d.SpeechVoice is null && d.CanonId is null && d.Traits.Count == 0;

    private static List<string> List(IReadOnlyList<string>? items, int maxItems, int maxLength, string what)
    {
        var list = (items ?? []).Select(i => Clean(i, maxLength, null)).OfType<string>().Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (list.Count > maxItems) throw Invalid($"At most {maxItems} {what}.");
        if ((items ?? []).Any(i => i is not null && i.Trim().Length > maxLength))
            throw Invalid($"Keep each of the {what} under {maxLength} characters.");
        return list;
    }

    /// <summary>Trimmed, control characters and runs of spaces removed; null when empty. Too long is refused, not cut.</summary>
    private static string? Clean(string? s, int max, string? what = null)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        var text = Spaces().Replace(new string(s.Where(c => !char.IsControl(c) || c == ' ').ToArray()), " ").Trim();
        if (text.Length == 0) return null;
        if (text.Length > max && what is not null) throw Invalid($"{what} is too long: at most {max} characters.");
        return text.Length > max ? text[..max] : text;
    }

    private static EditingException Invalid(string message) => EditingException.Invalid("design-invalid", message);

    [GeneratedRegex("^#[0-9a-f]{6}$", RegexOptions.CultureInvariant)]
    private static partial Regex Colour();

    [GeneratedRegex(@"\s+", RegexOptions.CultureInvariant)]
    private static partial Regex Spaces();
}

/// <summary>A character's design sheet as the Creative Vault edits it (see <see cref="CharacterDesignRules"/>).</summary>
public sealed record VaultCharacterDesignDto(
    string? Personality = null,
    string? MovementStyle = null,
    string? SpeakingStyle = null,
    IReadOnlyList<string>? Palette = null,
    IReadOnlyList<string>? Props = null,
    IReadOnlyList<string>? Catchphrases = null,
    string? SpeechVoiceFamily = null,
    string? SpeechVoiceId = null,
    string? CanonId = null,
    IReadOnlyDictionary<string, int>? Traits = null);

/// <summary>What the design sheet can be filled with: the ways of moving, the voices, and the deities.</summary>
public sealed record VaultDesignOptions(
    IReadOnlyList<string> MovementStyles,
    IReadOnlyList<SpeechVoiceOption> SpeechVoices,
    IReadOnlyList<DeityEntry> Canon,
    IReadOnlyDictionary<string, string>? TextTitles = null,
    IReadOnlyList<CharacterTrait>? Traits = null);
