using System.Text;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Domain.Kit;

namespace AnimStudio.Application.Kit;

/// <summary>A suggested look for a kit character, read from a picture. Shown for review, never saved on its own.</summary>
public sealed record KitLookSuggestion(string Look, string? Role, KitColors? Colors);

/// <summary>
/// Turns a vision model's untrusted description into a look the kit can store: plain words only,
/// a bounded length, and a role from the kit's own list or none.
/// </summary>
public static partial class PictureLookSanitizer
{
    public const int MaxLookLength = 300;

    private static readonly string[] Genders = ["man", "woman", "boy", "girl"];
    private static readonly string[] Ages = ["child", "young", "adult", "old"];

    // Letters (any script, with their combining marks), digits and the punctuation a look uses.
    [GeneratedRegex(@"[^\p{L}\p{M}\p{N} ,.'\-/]", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Disallowed();

    [GeneratedRegex(@"\s+", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Spaces();

    /// <summary>The cleaned suggestion, or null when nothing usable is left.</summary>
    public static KitLookSuggestion? Clean(PictureLookDraft? draft, KitColors? colors = null)
    {
        if (draft is null) return null;

        var look = CleanText(draft.Look);
        var gender = Pick(Genders, draft.Gender);
        var age = Pick(Ages, draft.Age);

        // Gender and age lead the look, because the renderer and the voice picker read them from it.
        var lead = new List<string>();
        if (age is "child" or "old" && !HasWord(look, age)) lead.Add(age);
        if (gender is not null && !HasWord(look, gender)) lead.Add(gender);
        if (lead.Count > 0) look = Truncate(string.Join(' ', lead) + (look.Length > 0 ? ", " + look : string.Empty));

        if (look.Length == 0) return null;

        var role = Pick(KitCatalog.Roles, draft.Role);
        role ??= gender is "woman" ? "NobleWoman" : null;

        return new KitLookSuggestion(look, role, colors);
    }

    private static string CleanText(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;
        var text = value.Length > 4 * MaxLookLength ? value[..(4 * MaxLookLength)] : value;
        text = text.Normalize(NormalizationForm.FormC);
        text = Disallowed().Replace(text, " ");
        text = Spaces().Replace(text, " ").Trim(' ', ',', '.', '-', '/');
        return Truncate(text);
    }

    /// <summary>Cuts at the last word that fits, so a look never ends mid-word.</summary>
    private static string Truncate(string text)
    {
        if (text.Length <= MaxLookLength) return text;
        var cut = text.LastIndexOf(' ', MaxLookLength);
        return text[..(cut > 0 ? cut : MaxLookLength)].TrimEnd(' ', ',');
    }

    private static bool HasWord(string text, string word) =>
        text.Split([' ', ',', '.', '/', '-'], StringSplitOptions.RemoveEmptyEntries)
            .Any(w => string.Equals(w, word, StringComparison.OrdinalIgnoreCase));

    private static string? Pick(IReadOnlyList<string> allowed, string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var trimmed = value.Trim();
        return allowed.FirstOrDefault(a => string.Equals(a, trimmed, StringComparison.OrdinalIgnoreCase));
    }
}
