using Godot;

namespace AnimStudio.Godot3D;

/// <summary>How a character is dressed and built, read from their role and the [CAST] look text.</summary>
internal sealed record CostumeSpec(
    float Scale,
    float TorsoWidth,
    bool BigBelly,
    bool BareChest,
    bool Dhoti,
    bool Kurta,
    bool Saree,
    bool Turban,
    bool Moustache,
    bool Tilak,
    bool Jewellery,
    Color Garment,
    Color TurbanColor,
    Color LowerColor);

/// <summary>
/// Traditional Indian dress for the procedural rigs: dhoti and angavastram for epic heroes and giants, a royal robe
/// with jewellery for kings, kurta-pyjama with a pagdi for townsfolk and servants, and a saree for women.
/// Explicit words in the look ("kurta", "saree", "orange turban", "giant") override the role's default.
/// </summary>
internal static class CostumeBuilder
{
    private static readonly (string Word, Color Color)[] Colours =
    [
        ("saffron", new Color(0.96f, 0.55f, 0.12f)), ("orange", new Color(0.95f, 0.50f, 0.12f)),
        ("red", new Color(0.78f, 0.12f, 0.12f)), ("maroon", new Color(0.48f, 0.08f, 0.12f)),
        ("green", new Color(0.18f, 0.55f, 0.24f)), ("blue", new Color(0.18f, 0.38f, 0.80f)),
        ("yellow", new Color(0.95f, 0.80f, 0.20f)), ("gold", new Color(0.92f, 0.72f, 0.22f)),
        ("white", new Color(0.94f, 0.93f, 0.88f)), ("cream", new Color(0.93f, 0.88f, 0.74f)),
        ("black", new Color(0.10f, 0.10f, 0.12f)), ("purple", new Color(0.45f, 0.20f, 0.60f)),
        ("pink", new Color(0.92f, 0.45f, 0.62f)), ("brown", new Color(0.45f, 0.28f, 0.15f)),
        ("भगवा", new Color(0.96f, 0.55f, 0.12f)), ("लाल", new Color(0.78f, 0.12f, 0.12f)),
        ("हरा", new Color(0.18f, 0.55f, 0.24f)), ("नीला", new Color(0.18f, 0.38f, 0.80f)),
        ("पीला", new Color(0.95f, 0.80f, 0.20f)), ("सफेद", new Color(0.94f, 0.93f, 0.88f))
    ];

    public static CostumeSpec Resolve(JobCharacter spec, Color robe)
    {
        var role = (spec.Role ?? string.Empty).Trim();
        var look = (spec.Look ?? string.Empty).ToLowerInvariant();
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));
        bool IsRole(params string[] roles) => roles.Any(r => role.Equals(r, StringComparison.OrdinalIgnoreCase));

        var isWoman = IsRole("NobleWoman") || Has("saree", "sari", "woman", "queen", "rani", "साड़ी", "रानी");
        var isEpicMan = IsRole("Warrior", "KingCrown", "SageRishi", "Divine");

        var scale = Has("giant", "huge", "विशाल", "राक्षस", "demon") ? 1.38f
            : Has("tall", "लंबा") ? 1.15f
            : IsRole("ChildDevotee") || Has("child", "boy", "girl", "बच्चा") ? 0.8f
            : 1f;
        var bigBelly = Has("belly", "fat", "round", "chubby", "मोटा", "तोंद");
        var torsoWidth = bigBelly ? 1.22f : Has("skinny", "thin", "dubla", "पतला") ? 0.84f : Has("muscular", "strong") ? 1.12f : 1f;

        var saree = isWoman && !Has("kurta", "salwar");
        var kurta = !saree && (Has("kurta", "servant", "villager", "shopkeeper", "कुर्ता") || (!isEpicMan && !isWoman));
        var dhoti = !saree && (Has("dhoti", "धोती") || (isEpicMan && !Has("kurta")) || (kurta && Has("dhoti")));
        var bareChest = !saree && !kurta && (Has("bare", "giant", "warrior") || IsRole("Warrior", "SageRishi"));
        var turban = Has("turban", "pagdi", "pagri", "safa", "पगड़ी", "साफा") || (kurta && Has("servant"));

        var garment = ColourBefore(look, "dhoti", "kurta", "saree", "sari", "robe", "dress") ?? robe;
        var turbanColour = ColourBefore(look, "turban", "pagdi", "pagri", "safa") ?? new Color(0.95f, 0.50f, 0.12f);
        var lower = dhoti ? (ColourBefore(look, "dhoti") ?? (bareChest ? garment : new Color(0.93f, 0.88f, 0.74f)))
            : kurta ? new Color(0.94f, 0.93f, 0.88f)
            : garment;

        return new CostumeSpec(
            Scale: scale,
            TorsoWidth: torsoWidth,
            BigBelly: bigBelly,
            BareChest: bareChest,
            Dhoti: dhoti,
            Kurta: kurta,
            Saree: saree,
            Turban: turban,
            Moustache: !isWoman && (IsRole("Warrior", "KingCrown") || Has("moustache", "mustache", "मूंछ")),
            Tilak: IsRole("KingCrown", "SageRishi", "Divine", "Warrior") || Has("tilak", "तिलक") || isWoman,
            Jewellery: IsRole("KingCrown", "Divine", "Warrior", "NobleWoman") || Has("gold", "jewel", "crown", "queen"),
            Garment: garment,
            TurbanColor: turbanColour,
            LowerColor: lower);
    }

    /// <summary>The colour word just before (up to two words before) any of the given garment words.</summary>
    private static Color? ColourBefore(string look, params string[] items)
    {
        var words = look.Split([' ', ',', ';', '|', '-', '/'], StringSplitOptions.RemoveEmptyEntries);
        for (var i = 0; i < words.Length; i++)
        {
            if (!items.Any(it => words[i].StartsWith(it, StringComparison.OrdinalIgnoreCase))) continue;
            for (var back = 1; back <= 2 && i - back >= 0; back++)
            {
                var match = Colours.FirstOrDefault(c => string.Equals(c.Word, words[i - back], StringComparison.OrdinalIgnoreCase));
                if (match.Word is not null) return match.Color;
            }
        }
        return null;
    }

    /// <summary>Lower-body garment around the hips and legs (dhoti, pyjama-length kurta hem, or saree).</summary>
    public static void DressLowerBody(Node3D bodyPivot, CostumeSpec c, float torsoScale)
    {
        if (c.Saree)
        {
            SceneColorUtility.AddMesh(bodyPivot, "SareeSkirt",
                new CylinderMesh { TopRadius = 0.25f * torsoScale, BottomRadius = 0.34f, Height = 0.72f, RadialSegments = 20 },
                SceneColorUtility.CreatePbrMaterial(c.Garment, 0.6f), new Vector3(0f, -0.28f, 0f));
            SceneColorUtility.AddMesh(bodyPivot, "SareeBorder",
                new TorusMesh { InnerRadius = 0.31f, OuterRadius = 0.35f, Rings = 24, RingSegments = 8 },
                SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.3f, 0.8f), new Vector3(0f, -0.62f, 0f));
            return;
        }

        if (c.Dhoti)
        {
            // Draped dhoti: a short flared wrap round the hips with a front pleat.
            var mat = SceneColorUtility.CreatePbrMaterial(c.LowerColor, 0.7f);
            SceneColorUtility.AddMesh(bodyPivot, "DhotiWrap",
                new CylinderMesh { TopRadius = 0.25f * torsoScale, BottomRadius = 0.31f * MathF.Max(1f, torsoScale * 0.95f), Height = 0.42f, RadialSegments = 18 },
                mat, new Vector3(0f, -0.1f, 0f));
            SceneColorUtility.AddMesh(bodyPivot, "DhotiPleat",
                new BoxMesh { Size = new Vector3(0.1f, 0.42f, 0.03f) }, mat, new Vector3(0f, -0.2f, 0.26f * torsoScale), new Vector3(-8f, 0f, 0f));
            SceneColorUtility.AddMesh(bodyPivot, "DhotiBorder",
                new TorusMesh { InnerRadius = 0.27f * MathF.Max(1f, torsoScale * 0.95f), OuterRadius = 0.31f * MathF.Max(1f, torsoScale * 0.95f), Rings = 24, RingSegments = 8 },
                SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.3f, 0.8f), new Vector3(0f, -0.31f, 0f));
        }

        if (c.Kurta)
        {
            // Knee-length kurta hem over the pyjama.
            SceneColorUtility.AddMesh(bodyPivot, "KurtaHem",
                new CylinderMesh { TopRadius = 0.26f * torsoScale, BottomRadius = 0.29f * torsoScale, Height = 0.36f, RadialSegments = 18 },
                SceneColorUtility.CreatePbrMaterial(c.Garment, 0.6f), new Vector3(0f, -0.08f, 0f));
        }
    }

    /// <summary>Chest, shoulder and neck dressing: angavastram sash, necklaces and armbands.</summary>
    public static void DressUpperBody(Node3D bodyPivot, Node3D leftArm, Node3D rightArm, CostumeSpec c, float torsoScale)
    {
        var gold = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f,
            emission: new Color(0.96f, 0.72f, 0.16f), emissionEnergy: 0.35f);

        if (c.BareChest || (c.Dhoti && !c.Kurta))
        {
            // Angavastram: a cloth over one shoulder, across the chest.
            SceneColorUtility.AddMesh(bodyPivot, "Angavastram",
                new BoxMesh { Size = new Vector3(0.12f, 0.95f, 0.04f) },
                SceneColorUtility.CreatePbrMaterial(c.Garment.Lightened(0.15f), 0.7f),
                new Vector3(0f, 0.46f, 0.24f * torsoScale + 0.02f), new Vector3(0f, 0f, 38f));
        }

        if (c.Saree)
        {
            SceneColorUtility.AddMesh(bodyPivot, "SareePallu",
                new BoxMesh { Size = new Vector3(0.16f, 0.9f, 0.04f) },
                SceneColorUtility.CreatePbrMaterial(c.Garment.Darkened(0.1f), 0.6f),
                new Vector3(0.02f, 0.45f, 0.26f * torsoScale), new Vector3(0f, 0f, -34f));
        }

        if (c.Jewellery)
        {
            SceneColorUtility.AddMesh(bodyPivot, "Haar",
                new TorusMesh { InnerRadius = 0.13f, OuterRadius = 0.16f, Rings = 24, RingSegments = 8 },
                gold, new Vector3(0f, 0.68f, 0.07f), new Vector3(62f, 0f, 0f), castShadow: false);
            foreach (var arm in new[] { leftArm, rightArm })
                SceneColorUtility.AddMesh(arm, "Bajuband",
                    new TorusMesh { InnerRadius = 0.07f, OuterRadius = 0.095f, Rings = 18, RingSegments = 6 },
                    gold, new Vector3(0f, -0.12f, 0f), castShadow: false);
        }

        if (c.Kurta)
        {
            // Kurta button placket.
            SceneColorUtility.AddMesh(bodyPivot, "KurtaPlacket",
                new BoxMesh { Size = new Vector3(0.05f, 0.34f, 0.02f) },
                SceneColorUtility.CreatePbrMaterial(c.Garment.Darkened(0.25f), 0.6f),
                new Vector3(0f, 0.6f, 0.265f * torsoScale), castShadow: false);
        }
    }

    /// <summary>Pagdi, moustache, tilak, bindi and a hair bun, attached to the head pivot.</summary>
    public static void DressHead(Node3D headPivot, CostumeSpec c, bool isWoman, bool hasCrown)
    {
        if (c.Turban && !hasCrown)
        {
            var mat = SceneColorUtility.CreatePbrMaterial(c.TurbanColor, 0.65f);
            SceneColorUtility.AddMesh(headPivot, "PagdiWrap",
                new TorusMesh { InnerRadius = 0.13f, OuterRadius = 0.29f, Rings = 28, RingSegments = 12 },
                mat, new Vector3(0f, 0.2f, -0.01f));
            SceneColorUtility.AddMesh(headPivot, "PagdiCrown",
                new SphereMesh { Radius = 0.22f, Height = 0.3f }, mat, new Vector3(0f, 0.27f, -0.02f));
            SceneColorUtility.AddMesh(headPivot, "PagdiTail",
                new BoxMesh { Size = new Vector3(0.1f, 0.24f, 0.03f) }, mat, new Vector3(0.17f, 0.12f, -0.2f), new Vector3(0f, 0f, -18f));
        }

        if (c.Moustache)
        {
            var hair = SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.06f, 0.06f), 0.7f);
            foreach (var sx in new[] { -1f, 1f })
                SceneColorUtility.AddMesh(headPivot, $"Moustache_{sx}",
                    new CapsuleMesh { Radius = 0.022f, Height = 0.13f }, hair,
                    new Vector3(sx * 0.045f, -0.035f, 0.245f), new Vector3(0f, 0f, sx * -70f), castShadow: false);
        }

        if (c.Tilak)
        {
            var vermilion = SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.10f, 0.08f), 0.4f,
                emission: new Color(0.85f, 0.10f, 0.08f), emissionEnergy: 0.3f);
            if (isWoman)
                SceneColorUtility.AddMesh(headPivot, "Bindi", new SphereMesh { Radius = 0.016f, Height = 0.032f }, vermilion,
                    new Vector3(0f, 0.12f, 0.248f), castShadow: false);
            else
                SceneColorUtility.AddMesh(headPivot, "Tilak", new BoxMesh { Size = new Vector3(0.022f, 0.07f, 0.01f) }, vermilion,
                    new Vector3(0f, 0.15f, 0.245f), castShadow: false);
        }

        if (isWoman)
        {
            SceneColorUtility.AddMesh(headPivot, "HairBun", new SphereMesh { Radius = 0.11f, Height = 0.2f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.06f, 0.07f), 0.6f), new Vector3(0f, 0.08f, -0.26f));
        }
    }
}
