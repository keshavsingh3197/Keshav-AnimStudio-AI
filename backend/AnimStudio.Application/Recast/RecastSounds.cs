using System.Text.RegularExpressions;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Recast;

/// <summary>
/// Reads the sound tags captions carry, like <c>[thunder]</c>, <c>(explosion)</c> or <c>[बारिश]</c>, and turns them into
/// scene effects and a sound cue for the line, so a recast keeps the storm, the blast and the crash of the source.
/// Only the words inside the brackets are read, against a closed list; the tags are still stripped from the spoken
/// text afterwards. Pure.
/// </summary>
public static partial class RecastSounds
{
    /// <summary>Effects and the sound cue one caption fragment's tags call for; empty when it has none we know.</summary>
    public static (IReadOnlyList<string> Effects, string? Sfx) Read(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return ([], null);
        var effects = new List<string>();
        string? sfx = null;
        foreach (Match tag in SoundTagRegex().Matches(raw))
        {
            var words = tag.Groups[1].Value.ToLowerInvariant();
            foreach (var (tokens, tagEffects, tagSfx) in Rules)
            {
                if (!tokens.Any(t => ContainsWord(words, t))) continue;
                foreach (var e in tagEffects)
                    if (!effects.Contains(e)) effects.Add(e);
                sfx ??= tagSfx;
            }
        }
        return (effects, sfx);
    }

    /// <summary>Joins effect lists in order, keeping each once and at most the per-scene limit.</summary>
    public static IReadOnlyList<string> Merge(IEnumerable<IEnumerable<string>?> lists)
    {
        var merged = new List<string>();
        foreach (var list in lists)
        {
            foreach (var e in list ?? [])
            {
                var name = RecastVocabulary.Effect(e);
                if (name is not null && !merged.Contains(name) && merged.Count < SceneEffectTimeline.MaxPerScene) merged.Add(name);
            }
        }
        return merged;
    }

    // Order matters only for which sound cue wins when one tag names two: the first rule that matches.
    private static readonly (string[] Tokens, string[] Effects, string? Sfx)[] Rules =
    [
        (["thunderstorm", "storm", "तूफ़ान", "तूफान"], ["rain", "lightning"], "thunder"),
        (["thunder", "thunderclap", "lightning", "बिजली", "गड़गड़ाहट"], ["lightning"], "thunder"),
        (["rain", "raining", "rainfall", "downpour", "बारिश"], ["rain"], null),
        (["explosion", "explosions", "explodes", "blast", "boom", "धमाका"], ["smoke"], "explosion"),
        (["fire", "flames", "crackling", "burning", "आग"], ["embers", "smoke"], null),
        (["crash", "crashing", "thud", "punch", "punches", "slam", "slams", "smash", "shatters", "glass breaking", "impact"], [], "impact"),
        (["flood", "flooding", "बाढ़"], ["flood"], "water"),
        (["splash", "splashing", "water", "waves", "पानी"], [], "water"),
        (["gasp", "gasps", "gasping"], [], "gasp"),
        (["horn", "honk", "honking", "car horn"], [], "horn"),
        (["tires screech", "screech", "screeching", "brakes"], [], "brake"),
        (["engine", "revving", "engine revs"], [], "engine"),
        (["wind", "howling wind", "wind howling"], ["dust"], null),
        (["snow", "blizzard"], ["snow"], null)
    ];

    private static bool ContainsWord(string text, string token)
    {
        var at = 0;
        while ((at = text.IndexOf(token, at, StringComparison.Ordinal)) >= 0)
        {
            var before = at == 0 || !char.IsLetter(text[at - 1]);
            var end = at + token.Length;
            var after = end >= text.Length || !char.IsLetter(text[end]);
            if (before && after) return true;
            at = end;
        }
        return false;
    }

    // Same shape the analyzer strips: a short bracketed or parenthesised caption tag.
    [GeneratedRegex(@"[\[\(]([^\]\)]{1,40})[\]\)]")]
    private static partial Regex SoundTagRegex();
}
