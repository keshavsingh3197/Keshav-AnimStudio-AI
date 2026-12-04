namespace AnimStudio.Domain.Kit;

public enum KitItemKind { Character = 0, Prop = 1, Set = 2 }

/// <summary>Colours for a kit character, picked by hand or read from reference pictures. Each is #RRGGBB or null.</summary>
public sealed class KitColors
{
    public string? Hair { get; set; }
    public string? Skin { get; set; }
    public string? Top { get; set; }
    public string? Lower { get; set; }
    public string? Shoes { get; set; }
}

/// <summary>
/// One entry in a project's 3D Kit: a character, a hand prop or a set for the 3D renderer.
/// <para>
/// A character is matched to the script's speakers by <see cref="Name"/> or <see cref="Keywords"/> and changes
/// how they look (look text, role, colours) or, with an imported model, replaces the built-in body. A prop is
/// handed to whoever says one of its keywords. A set replaces the built-in set for the scene settings it lists.
/// </para>
/// </summary>
public sealed class KitItem
{
    public string Id { get; set; } = string.Empty;
    public string ProjectId { get; set; } = string.Empty;
    public KitItemKind Kind { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>Other names (characters) or trigger words (props: "lota", "लोटा").</summary>
    public List<string> Keywords { get; set; } = [];

    /// <summary>Characters: free look text, e.g. "old man, grey hair, white kurta, chappal".</summary>
    public string? Look { get; set; }

    /// <summary>Characters: a visual role such as ComicBobble, KingCrown, NobleWoman.</summary>
    public string? Role { get; set; }

    public KitColors Colors { get; set; } = new();

    /// <summary>Props: the built-in prop this is based on (lota, thali, steelGlass...).</summary>
    public string? BaseProp { get; set; }

    /// <summary>Props: tint for the built-in prop.</summary>
    public string? ColorHex { get; set; }

    /// <summary>Props: Hand, Level, Plate, Hang or Upright.</summary>
    public string? Grip { get; set; }

    /// <summary>Props: size of an imported model along its longest side, metres.</summary>
    public double SizeMeters { get; set; } = 0.25;

    public double Scale { get; set; } = 1.0;

    /// <summary>Sets: the scene settings this set is used for (e.g. Kitchen); empty means every scene.</summary>
    public List<string> Settings { get; set; } = [];

    /// <summary>Server-composed object-store key of an imported .glb, or null.</summary>
    public string? ModelStorageKey { get; set; }
    public string? ModelFileName { get; set; }
    public long ModelSizeBytes { get; set; }

    /// <summary>Reference pictures (project image asset ids) by view: front, side, back, 360, other.</summary>
    public Dictionary<string, string> ReferenceAssetIds { get; set; } = [];

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
