using System;
using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// What a [CAST] look asks for beyond the costume: a helmet or crown (or no headwear at all), a cape, armour, a
/// scarf or gamchha in its own colour, a scar, and the prop the character carries when a line names none. The
/// backend reads these from the look (SceneDirectives.ReadLookTraits) and sends them as plain fields, so every
/// engine dresses the same character the same way.
/// </summary>
internal static class LookDressing
{
    /// <summary>The headwear the look settles on. Auto keeps the role's own (a king's crown, a townsman's pagdi).</summary>
    public enum Headwear { Auto, None, Crown, Helmet, Turban }

    public static Headwear ReadHeadwear(string? value) => (value ?? string.Empty).Trim().ToLowerInvariant() switch
    {
        "none" => Headwear.None,
        "crown" => Headwear.Crown,
        "helmet" => Headwear.Helmet,
        "turban" => Headwear.Turban,
        _ => Headwear.Auto
    };

    /// <summary>
    /// Whether the character wears a crown: the role's crown unless the look says otherwise (a king in a helmet or
    /// bare-headed has none; anyone the look crowns gets one).
    /// </summary>
    public static bool WearsCrown(bool roleCrown, Headwear headwear) => headwear switch
    {
        Headwear.Crown => true,
        Headwear.None or Headwear.Helmet or Headwear.Turban => false,
        _ => roleCrown
    };

    /// <summary>A steel war helmet with a nose guard and a crest, on the head pivot (head-local units).</summary>
    public static void AttachHelmet(Node3D headPivot)
    {
        var steel = SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.57f, 0.6f), 0.3f, 0.85f);
        var trim = SceneColorUtility.CreatePbrMaterial(new Color(0.72f, 0.56f, 0.24f), 0.3f, 0.85f);
        SceneColorUtility.AddMesh(headPivot, "Helmet",
            new SphereMesh { Radius = 0.28f, Height = 0.28f, IsHemisphere = true, RadialSegments = 24, Rings = 10 },
            steel, new Vector3(0f, 0.05f, -0.01f), scale: new Vector3(1.04f, 1.05f, 1.08f));
        SceneColorUtility.AddMesh(headPivot, "HelmetRim",
            new TorusMesh { InnerRadius = 0.27f, OuterRadius = 0.305f, Rings = 28, RingSegments = 8 },
            trim, new Vector3(0f, 0.05f, -0.01f), castShadow: false);
        SceneColorUtility.AddMesh(headPivot, "HelmetNoseGuard",
            new BoxMesh { Size = new Vector3(0.035f, 0.17f, 0.025f) },
            steel, new Vector3(0f, 0.0f, 0.29f), castShadow: false);
        SceneColorUtility.AddMesh(headPivot, "HelmetCrest",
            new BoxMesh { Size = new Vector3(0.03f, 0.07f, 0.42f) },
            trim, new Vector3(0f, 0.34f, -0.02f));
    }

    /// <summary>A crown for someone the look crowns (the same shape the kings wear).</summary>
    public static void AttachCrown(Node3D headPivot, Material gold) =>
        SceneColorUtility.AddMesh(headPivot, "MukutCrown",
            new CylinderMesh { TopRadius = 0.09f, BottomRadius = 0.20f, Height = 0.24f },
            gold, new Vector3(0f, 0.29f, 0f));

    /// <summary>A cape from the shoulders to the calves, behind the body, with a gold clasp at each shoulder.</summary>
    public static void AttachCape(Node3D bodyPivot, Color colour, float torsoScale)
    {
        var cloth = CostumeBuilder.Cloth(colour, 0.7f);
        cloth.CullMode = BaseMaterial3D.CullModeEnum.Disabled;
        var back = -(0.27f * torsoScale + 0.05f);
        SceneColorUtility.AddMesh(bodyPivot, "Cape",
            new BoxMesh { Size = new Vector3(0.62f * torsoScale + 0.08f, 1.25f, 0.02f) },
            cloth, new Vector3(0f, 0.2f, back - 0.06f), new Vector3(-6f, 0f, 0f));
        SceneColorUtility.AddMesh(bodyPivot, "CapeCollar",
            new BoxMesh { Size = new Vector3(0.62f * torsoScale + 0.08f, 0.1f, 0.06f) },
            cloth, new Vector3(0f, 0.8f, back + 0.01f));
        var gold = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f);
        foreach (var side in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(bodyPivot, "CapeClasp",
                new SphereMesh { Radius = 0.035f, Height = 0.07f }, gold,
                new Vector3(side * 0.2f * torsoScale, 0.78f, 0.16f * torsoScale), castShadow: false);
    }

    /// <summary>A breastplate over the chest and a guard on each shoulder; dark with gold trim for a king.</summary>
    public static void AttachArmour(Node3D bodyPivot, Node3D leftShoulder, Node3D rightShoulder, bool royal, float torsoScale)
    {
        var plate = SceneColorUtility.CreatePbrMaterial(royal ? new Color(0.3f, 0.3f, 0.34f) : new Color(0.62f, 0.64f, 0.67f), 0.42f, 0.7f);
        var trim = SceneColorUtility.CreatePbrMaterial(royal ? new Color(0.96f, 0.72f, 0.18f) : new Color(0.42f, 0.44f, 0.48f), 0.25f, 0.85f);
        // A cuirass: a shell just outside the torso, so it follows the body's shape instead of sitting on it.
        SceneColorUtility.AddMesh(bodyPivot, "Breastplate",
            new CapsuleMesh { Radius = 0.29f * torsoScale, Height = 0.66f, RadialSegments = 20, Rings = 6 },
            plate, new Vector3(0f, 0.5f, 0.01f), scale: new Vector3(1.0f, 1.0f, 0.92f));
        SceneColorUtility.AddMesh(bodyPivot, "BreastplateRim",
            new TorusMesh { InnerRadius = 0.25f * torsoScale, OuterRadius = 0.28f * torsoScale, Rings = 28, RingSegments = 8 },
            trim, new Vector3(0f, 0.3f, 0.02f), castShadow: false);
        foreach (var shoulder in new[] { leftShoulder, rightShoulder })
        {
            SceneColorUtility.AddMesh(shoulder, "Pauldron",
                new SphereMesh { Radius = 0.11f, Height = 0.11f, IsHemisphere = true, RadialSegments = 16, Rings = 6 },
                plate, new Vector3(0f, 0.02f, 0f), scale: new Vector3(1.15f, 0.85f, 1.1f));
            SceneColorUtility.AddMesh(shoulder, "PauldronBand",
                new TorusMesh { InnerRadius = 0.1f, OuterRadius = 0.12f, Rings = 18, RingSegments = 6 },
                trim, new Vector3(0f, 0.02f, 0f), castShadow: false);
        }
    }

    /// <summary>A scarf or gamchha round the neck with both ends hanging down the front, in its own colour.</summary>
    public static void AttachScarf(Node3D bodyPivot, Color colour, float torsoScale)
    {
        var cloth = CostumeBuilder.Cloth(colour, 0.75f);
        SceneColorUtility.AddMesh(bodyPivot, "Scarf",
            new TorusMesh { InnerRadius = 0.1f, OuterRadius = 0.16f, Rings = 24, RingSegments = 10 },
            cloth, new Vector3(0f, 0.77f, 0.01f), new Vector3(14f, 0f, 0f));
        foreach (var side in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(bodyPivot, "ScarfEnd",
                new BoxMesh { Size = new Vector3(0.06f, 0.32f, 0.02f) },
                cloth, new Vector3(side * 0.075f, 0.6f, 0.27f * torsoScale + 0.02f), new Vector3(0f, 0f, side * -6f));
    }

    /// <summary>A healed scar across the right cheek (head-local units).</summary>
    public static void AttachScar(Node3D headPivot)
    {
        var scar = SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.26f, 0.24f), 0.7f, 0f);
        SceneColorUtility.AddMesh(headPivot, "Scar",
            new BoxMesh { Size = new Vector3(0.012f, 0.14f, 0.01f) },
            scar, new Vector3(0.13f, -0.01f, 0.235f), new Vector3(0f, 25f, 38f), castShadow: false);
    }

    /// <summary>Parses "#RRGGBB"; null when missing or malformed.</summary>
    public static Color? HexOrNull(string? hex) =>
        string.IsNullOrWhiteSpace(hex) || !hex.StartsWith('#') || hex.Length != 7 ? null : SceneColorUtility.ParseHex(hex, Colors.White);
}
