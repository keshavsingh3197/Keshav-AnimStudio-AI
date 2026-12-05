namespace AnimStudio.Application.Rendering;

/// <summary>What a character wears on the head, read from its <c>[CAST]</c> look.</summary>
public enum CastHeadwear
{
    /// <summary>The look says nothing: the role decides (a warrior's helmet, a king's crown).</summary>
    Auto = 0,
    /// <summary>Plain clothes or a bare head: no helmet or crown, even for a warrior or king.</summary>
    None,
    Crown,
    Helmet,
    Turban,
}

/// <summary>
/// The parts of a <c>[CAST]</c> look beyond colours that the 3D engines dress: headwear, a cape, a sash or gamchha over
/// the shoulder, the prop the character always carries, and a scar.
/// </summary>
/// <param name="Carry">Prop held whenever a line names none (hammer, sword, spear, staff...), or null.</param>
/// <param name="Armour">The look names armour: the engines put a breastplate and shoulder guards over the robe.</param>
public sealed record CastLookTraits(CastHeadwear Headwear, string? CapeHex, string? SashHex, string? Carry, bool Scar, bool Armour = false)
{
    public static readonly CastLookTraits None = new(CastHeadwear.Auto, null, null, null, false);
}

public static partial class SceneDirectives
{
    private static readonly string[] CrownWords = ["crown", "mukut", "tiara", "diadem", "मुकुट", "ताज"];
    private static readonly string[] HelmetWords = ["helmet", "हेलमेट", "शिरस्त्राण"];
    private static readonly string[] TurbanWords = ["turban", "pagdi", "pagri", "safa", "पगड़ी", "पगडी", "साफा", "साफ़ा"];
    private static readonly string[] BareHeadWords = ["bare head", "bareheaded", "no helmet", "no crown", "नंगे सिर"];
    private static readonly string[] ArmourWords = ["armour", "armor", "chainmail", "breastplate", "कवच"];
    /// <summary>Everyday clothes: a warrior dressed in these isn't wearing a helmet unless the look says so.</summary>
    private static readonly string[] PlainClothesWords =
        ["kurta", "kurti", "vest", "shirt", "t-shirt", "tshirt", "dhoti", "lungi", "gamchha", "banyan", "baniyan",
         "hoodie", "jacket", "कुर्ता", "कुर्ती", "बनियान", "कमीज़", "कमीज", "धोती", "लुंगी", "गमछा"];
    private static readonly string[] CapeWords = ["cape", "cloak", "चोगा", "लबादा"];
    private static readonly string[] SashWords =
        ["gamchha", "gamcha", "sash", "dupatta", "stole", "angavastram", "patka", "scarf", "गमछा", "दुपट्टा", "पटका", "अंगवस्त्र"];
    private static readonly string[] ScarWords = ["scar", "scarred", "घाव"];

    /// <summary>Look words for each prop the 3D engines can put in a hand, first match in the look wins.</summary>
    private static readonly (string Prop, string[] Words)[] CarryWords =
    [
        ("hammer", ["hammer", "sledgehammer", "हथौड़ा", "हथौड़ी"]),
        ("sword", ["sword", "talwar", "blade", "तलवार"]),
        ("spear", ["spear", "bhala", "javelin", "भाला"]),
        ("axe", ["axe", "kulhadi", "कुल्हाड़ी"]),
        ("gada", ["mace", "gada", "गदा"]),
        ("trishul", ["trishul", "trident", "त्रिशूल"]),
        ("bow", ["bow", "dhanush", "धनुष"]),
        ("staff", ["staff", "lathi", "walking stick", "stick", "danda", "लाठी", "डंडा", "छड़ी"]),
        ("diya", ["diya", "lamp", "दीया"]),
        ("flute", ["flute", "bansuri", "बांसुरी", "बाँसुरी"]),
        ("book", ["book", "scroll", "पोथी", "किताब"]),
        ("umbrella", ["umbrella", "छाता"]),
        ("broom", ["broom", "झाड़ू"]),
    ];

    /// <summary>Colour a cape is when the look names none.</summary>
    private const string DefaultCapeHex = "#A3243A";
    /// <summary>Colour a sash or gamchha is when the look names none (a cotton cream).</summary>
    private const string DefaultSashHex = "#E8DCC0";

    /// <summary>Reads headwear, cape, sash, carried prop and scar from a <c>[CAST]</c> look. Pure.</summary>
    public static CastLookTraits ReadLookTraits(string? look)
    {
        if (string.IsNullOrWhiteSpace(look)) return CastLookTraits.None;
        var text = look.ToLowerInvariant();
        var parts = text
            .Replace(" and ", ",", StringComparison.Ordinal)
            .Replace(" with ", ",", StringComparison.Ordinal)
            .Replace(" & ", ",", StringComparison.Ordinal)
            .Replace(" और ", ",", StringComparison.Ordinal)
            .Split([',', ';', '/', '+'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        string? cape = null, sash = null;
        foreach (var part in parts)
        {
            if (cape is null && HasAnyWord(part, CapeWords)) cape = ShadedColour(part) ?? DefaultCapeHex;
            else if (sash is null && HasAnyWord(part, SashWords)) sash = ShadedColour(part) ?? DefaultSashHex;
        }

        var headwear = HasAnyWord(text, BareHeadWords) ? CastHeadwear.None
            : HasAnyWord(text, CrownWords) ? CastHeadwear.Crown
            : HasAnyWord(text, HelmetWords) ? CastHeadwear.Helmet
            : HasAnyWord(text, TurbanWords) ? CastHeadwear.Turban
            : HasAnyWord(text, PlainClothesWords) && !HasAnyWord(text, ArmourWords) ? CastHeadwear.None
            : CastHeadwear.Auto;

        string? carry = null;
        var carryAt = int.MaxValue;
        foreach (var (prop, words) in CarryWords)
        {
            foreach (var word in words)
            {
                var at = IndexOfWord(text, word);
                if (at >= 0 && at < carryAt) (carry, carryAt) = (prop, at);
            }
        }

        return new CastLookTraits(headwear, cape, sash, carry, HasAnyWord(text, ScarWords), HasAnyWord(text, ArmourWords));
    }

    /// <summary>Colours closer than this (straight RGB distance) read as the same outfit on screen.</summary>
    public const double SameColourDistance = 70;

    /// <summary>
    /// Keeps the main pair apart: when <paramref name="second"/> is about the same colour as <paramref name="first"/>,
    /// it comes back lighter (a dark colour) or deeper (a light one), so two characters in "black" still read as two
    /// people. Otherwise <paramref name="second"/> is returned unchanged. Pure.
    /// </summary>
    public static string? SeparateColour(string? first, string? second)
    {
        if (!TryRgb(first, out var a) || !TryRgb(second, out var b)) return second;
        var dr = a.R - b.R;
        var dg = a.G - b.G;
        var db = a.B - b.B;
        if (Math.Sqrt(dr * dr + dg * dg + db * db) >= SameColourDistance) return second;
        var luma = 0.299 * b.R + 0.587 * b.G + 0.114 * b.B;
        return luma < 128 ? Tint(second!, 0.38) : Shade(second!, 0.58);
    }

    private static bool TryRgb(string? hex, out (int R, int G, int B) rgb)
    {
        rgb = default;
        if (hex is null || hex.Length != 7 || hex[0] != '#') return false;
        try
        {
            rgb = (Convert.ToInt32(hex.Substring(1, 2), 16), Convert.ToInt32(hex.Substring(3, 2), 16), Convert.ToInt32(hex.Substring(5, 2), 16));
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
