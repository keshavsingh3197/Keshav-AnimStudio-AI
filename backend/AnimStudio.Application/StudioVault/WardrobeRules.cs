using System.Text.RegularExpressions;
using AnimStudio.Application.Common;

namespace AnimStudio.Application.StudioVault;

/// <summary>
/// What a character's wardrobe outfit may contain. An allowlist: the item ids are the ones the
/// browser can draw (frontend cartoon-wardrobe.ts WARDROBE; keep the two lists the same), colours
/// are #rrggbb, sizes and nudges stay in range, and one item per slot.
/// </summary>
public static partial class WardrobeRules
{
    /// <summary>Every item id, with the slot it fills (one item per slot).</summary>
    public static readonly IReadOnlyDictionary<string, string> Items = new Dictionary<string, string>(StringComparer.Ordinal)
    {
        ["top-waistcoat"] = "top", ["top-jacket"] = "top", ["top-nehru"] = "top",
        ["legs-trousers"] = "legs", ["legs-jeans"] = "legs", ["legs-shorts"] = "legs",
        ["glasses-round"] = "eyes", ["glasses-square"] = "eyes", ["glasses-half"] = "eyes", ["sunglasses"] = "eyes",
        ["hat-cap"] = "hat", ["hat-topi"] = "hat", ["hat-beanie"] = "hat", ["hat-top"] = "hat", ["hat-crown"] = "hat", ["hat-party"] = "hat",
        ["shoes-sneakers"] = "feet", ["shoes-school"] = "feet", ["shoes-sandals"] = "feet", ["shoes-boots"] = "feet",
        ["neck-tie"] = "neck", ["neck-bow"] = "neck", ["neck-scarf"] = "neck",
        ["hold-book"] = "hand", ["hold-ruler"] = "hand", ["hold-pencil"] = "hand", ["hold-phone"] = "hand",
        ["hold-cup"] = "hand", ["hold-plate"] = "hand", ["hold-cane"] = "hand",
    };

    public const int MaxPieces = 12;
    public const double MinScale = 0.5, MaxScale = 2, MaxNudge = 1;

    [GeneratedRegex("^#[0-9a-fA-F]{6}$")]
    private static partial Regex ColourPattern();

    /// <summary>The outfit cleaned for keeping (colours lower-case); throws when it breaks a rule.</summary>
    public static IReadOnlyList<VaultOutfitPieceDto> Validate(IReadOnlyList<VaultOutfitPieceDto>? pieces)
    {
        var list = pieces ?? [];
        if (list.Count > MaxPieces)
            throw Invalid($"At most {MaxPieces} pieces.");
        var slots = new HashSet<string>(StringComparer.Ordinal);
        var out_ = new List<VaultOutfitPieceDto>(list.Count);
        foreach (var p in list)
        {
            if (p is null || p.ItemId is null || !Items.TryGetValue(p.ItemId, out var slot))
                throw Invalid("Unknown wardrobe item.");
            if (!slots.Add(slot))
                throw Invalid("One item per place: a character wears one hat, one pair of glasses, and so on.");
            if (p.Colour is null || !ColourPattern().IsMatch(p.Colour))
                throw Invalid("Colours are #rrggbb.");
            if (!InRange(p.Scale, MinScale, MaxScale) || !InRange(p.Dx, -MaxNudge, MaxNudge) || !InRange(p.Dy, -MaxNudge, MaxNudge))
                throw Invalid("Size or position out of range.");
            out_.Add(p with { Colour = p.Colour.ToLowerInvariant() });
        }
        return out_;
    }

    private static bool InRange(double v, double lo, double hi) => double.IsFinite(v) && v >= lo && v <= hi;

    private static EditingException Invalid(string message) => EditingException.Invalid("outfit-invalid", message);
}
