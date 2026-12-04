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
    Color LowerColor,
    bool Western = false,
    bool ShortSleeves = false,
    Color? ShoeColor = null);

/// <summary>
/// Traditional Indian dress for the procedural rigs: dhoti and angavastram for epic heroes and giants, a royal robe
/// with jewellery for kings, kurta-pyjama with a pagdi for townsfolk and servants, a saree for women, and shirt or
/// t-shirt with trousers or jeans when the look says so.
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

        var western = Has("shirt", "jeans", "pant", "trouser", "jacket", "hoodie", "blazer", "coat", "suit", "sweater", "uniform", "कमीज", "पैंट", "कोट") && !Has("kurta", "dhoti", "saree", "sari", "salwar", "lehenga");
        var saree = isWoman && !western && !Has("kurta", "salwar");
        var kurta = !saree && !western && (Has("kurta", "servant", "villager", "shopkeeper", "कुर्ता") || (!isEpicMan && !isWoman));
        var dhoti = !saree && !western && (Has("dhoti", "धोती") || (isEpicMan && !Has("kurta")) || (kurta && Has("dhoti")));
        var bareChest = !saree && !kurta && !western && (Has("bare", "giant", "warrior") || IsRole("Warrior", "SageRishi"));
        var turban = Has("turban", "pagdi", "pagri", "safa", "पगड़ी", "साफा") || (kurta && Has("servant"));

        // The studio reads the look's colours first (it knows more words - grey, navy, beige - and shades like
        // "dark blue"), so a colour it sends wins; the look's own words only fill in when none was sent.
        var garment = !string.IsNullOrWhiteSpace(spec.RobeHex)
            ? robe
            : ColourBefore(look, "dhoti", "kurta", "saree", "sari", "robe", "dress", "shirt", "t-shirt", "tshirt", "jacket", "hoodie") ?? robe;
        var turbanColour = ColourBefore(look, "turban", "pagdi", "pagri", "safa") ?? new Color(0.95f, 0.50f, 0.12f);
        var lower = western ? (ColourBefore(look, "jeans", "pant", "trouser") ?? (Has("jeans") ? new Color(0.17f, 0.25f, 0.42f) : new Color(0.22f, 0.22f, 0.25f)))
            : dhoti ? (ColourBefore(look, "dhoti") ?? (bareChest ? garment : new Color(0.93f, 0.88f, 0.74f)))
            : kurta ? new Color(0.94f, 0.93f, 0.88f)
            : garment;
        var shoeColour = ColourBefore(look, "shoes", "sneakers", "sneaker", "jutti", "chappal", "slippers", "boots");
        // Colours picked in the 3D Kit (by hand or from reference pictures) win over words in the look.
        if (!string.IsNullOrWhiteSpace(spec.LowerHex)) lower = SceneColorUtility.ParseHex(spec.LowerHex, lower);
        if (!string.IsNullOrWhiteSpace(spec.ShoeHex)) shoeColour = SceneColorUtility.ParseHex(spec.ShoeHex, Colors.Black);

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
            LowerColor: lower,
            Western: western,
            ShortSleeves: western && Has("t-shirt", "tshirt", "half sleeve", "half-sleeve", "polo"),
            ShoeColor: shoeColour);
    }

    /// <summary>Woven cloth that moves with the body (object-space texture, so it doesn't swim as they move).</summary>
    public static StandardMaterial3D Cloth(Color colour, float roughness = 0.65f) =>
        SurfaceTextures.Create(Surface.Fabric, colour, roughness, 0f, worldSpace: false);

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

    /// <summary>
    /// Lower-body garment around the hips and legs (dhoti, pyjama-length kurta hem, saree, or a belt over trousers).
    /// Hanging cloth goes on a hem pivot at the hips, returned so the rig can swing and flare it as the legs move.
    /// </summary>
    /// <param name="extraLeg">How much longer the legs are than the 0.68 m the cloth was first cut for, so skirts still reach the feet.</param>
    public static Node3D? DressLowerBody(Node3D bodyPivot, CostumeSpec c, float torsoScale, float extraLeg = 0f)
    {
        var x = MathF.Max(0f, extraLeg);
        var hem = new Node3D { Name = "HemPivot", Position = new Vector3(0f, 0.12f, 0f) };
        bodyPivot.AddChild(hem);
        var y0 = -hem.Position.Y;

        if (c.Saree)
        {
            SceneColorUtility.AddMesh(hem, "SareeSkirt",
                new CylinderMesh { TopRadius = 0.25f * torsoScale, BottomRadius = 0.34f, Height = 0.72f + x, RadialSegments = 24 },
                Cloth(c.Garment, 0.6f), new Vector3(0f, y0 - 0.28f - x / 2f, 0f));
            SceneColorUtility.AddMesh(hem, "SareeBorder",
                new TorusMesh { InnerRadius = 0.31f, OuterRadius = 0.35f, Rings = 24, RingSegments = 8 },
                SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.3f, 0.8f), new Vector3(0f, y0 - 0.62f - x, 0f));
            return hem;
        }

        if (c.Western)
        {
            // Belt with a buckle at the waist; trousers are the legs themselves.
            SceneColorUtility.AddMesh(bodyPivot, "Belt",
                new TorusMesh { InnerRadius = 0.235f * torsoScale, OuterRadius = 0.27f * torsoScale, Rings = 28, RingSegments = 8 },
                SceneColorUtility.CreatePbrMaterial(new Color(0.18f, 0.11f, 0.07f), 0.5f, 0.1f), new Vector3(0f, 0.17f, 0f), scale: new Vector3(1f, 0.6f, 1f));
            SceneColorUtility.AddMesh(bodyPivot, "Buckle", new BoxMesh { Size = new Vector3(0.06f, 0.04f, 0.015f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.8f, 0.7f, 0.4f), 0.25f, 0.9f), new Vector3(0f, 0.17f, 0.262f * torsoScale), castShadow: false);
            return null;
        }

        if (c.Dhoti)
        {
            // Draped dhoti: a short flared wrap round the hips with a front pleat.
            var mat = Cloth(c.LowerColor, 0.7f);
            SceneColorUtility.AddMesh(hem, "DhotiWrap",
                new CylinderMesh { TopRadius = 0.25f * torsoScale, BottomRadius = 0.31f * MathF.Max(1f, torsoScale * 0.95f), Height = 0.42f + x * 0.5f, RadialSegments = 20 },
                mat, new Vector3(0f, y0 - 0.1f - x * 0.25f, 0f));
            SceneColorUtility.AddMesh(hem, "DhotiPleat",
                new BoxMesh { Size = new Vector3(0.1f, 0.42f + x * 0.5f, 0.03f) }, mat, new Vector3(0f, y0 - 0.2f - x * 0.25f, 0.26f * torsoScale), new Vector3(-8f, 0f, 0f));
            SceneColorUtility.AddMesh(hem, "DhotiBorder",
                new TorusMesh { InnerRadius = 0.27f * MathF.Max(1f, torsoScale * 0.95f), OuterRadius = 0.31f * MathF.Max(1f, torsoScale * 0.95f), Rings = 24, RingSegments = 8 },
                SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.3f, 0.8f), new Vector3(0f, y0 - 0.31f - x * 0.5f, 0f));
        }

        if (c.Kurta)
        {
            // Knee-length kurta hem over the pyjama.
            SceneColorUtility.AddMesh(hem, "KurtaHem",
                new CylinderMesh { TopRadius = 0.26f * torsoScale, BottomRadius = 0.3f * torsoScale, Height = 0.36f + x * 0.5f, RadialSegments = 24 },
                Cloth(c.Garment, 0.6f), new Vector3(0f, y0 - 0.08f - x * 0.25f, 0f));
            // Side slits: darker strips where the front and back panels part.
            foreach (var sx in new[] { -1f, 1f })
                SceneColorUtility.AddMesh(hem, $"KurtaSlit_{sx}", new BoxMesh { Size = new Vector3(0.012f, 0.2f, 0.05f) },
                    SceneColorUtility.CreatePbrMaterial(c.Garment.Darkened(0.35f), 0.7f), new Vector3(sx * 0.287f * torsoScale, y0 - 0.16f - x * 0.5f, 0f), castShadow: false);
        }

        return hem;
    }

    /// <summary>Chest, shoulder and neck dressing: angavastram sash, necklaces and armbands.</summary>
    /// <summary>Upper-body dressing; returns the saree pallu's hanging end (if any) so the rig can sway it.</summary>
    public static Node3D? DressUpperBody(Node3D bodyPivot, Node3D leftArm, Node3D rightArm, CostumeSpec c, float torsoScale)
    {
        Node3D? palluTail = null;
        var gold = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f,
            emission: new Color(0.96f, 0.72f, 0.16f), emissionEnergy: 0.35f);

        if (c.BareChest || (c.Dhoti && !c.Kurta))
        {
            // Angavastram: a cloth over one shoulder, across the chest.
            SceneColorUtility.AddMesh(bodyPivot, "Angavastram",
                new BoxMesh { Size = new Vector3(0.12f, 0.95f, 0.04f) },
                Cloth(c.Garment.Lightened(0.15f), 0.7f),
                new Vector3(0f, 0.46f, 0.24f * torsoScale + 0.02f), new Vector3(0f, 0f, 38f));
        }

        if (c.Saree)
        {
            var palluMat = Cloth(c.Garment.Darkened(0.1f), 0.6f);
            SceneColorUtility.AddMesh(bodyPivot, "SareePallu",
                new BoxMesh { Size = new Vector3(0.16f, 0.9f, 0.04f) }, palluMat,
                new Vector3(0.02f, 0.45f, 0.26f * torsoScale), new Vector3(0f, 0f, -34f));
            // The loose end falls from the left shoulder down the back and sways.
            palluTail = new Node3D { Name = "PalluTail", Position = new Vector3(-0.2f * torsoScale, 0.76f, -0.16f * torsoScale) };
            bodyPivot.AddChild(palluTail);
            SceneColorUtility.AddMesh(palluTail, "Mesh", new BoxMesh { Size = new Vector3(0.2f, 0.78f, 0.018f) }, palluMat,
                new Vector3(0f, -0.39f, -0.08f));
            SceneColorUtility.AddMesh(palluTail, "Border", new BoxMesh { Size = new Vector3(0.21f, 0.05f, 0.022f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.3f, 0.8f), new Vector3(0f, -0.77f, -0.08f), castShadow: false);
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

        if (c.Western)
        {
            // Shirt collar points and a button line (t-shirts get a plain round neck instead).
            var trim = SceneColorUtility.CreatePbrMaterial(c.Garment.Darkened(0.2f), 0.6f);
            if (!c.ShortSleeves)
            {
                foreach (var sx in new[] { -1f, 1f })
                    SceneColorUtility.AddMesh(bodyPivot, $"Collar_{sx}", new BoxMesh { Size = new Vector3(0.09f, 0.06f, 0.012f) }, Cloth(c.Garment, 0.6f),
                        new Vector3(sx * 0.055f, 0.76f, 0.2f * torsoScale), new Vector3(-30f, sx * 20f, sx * 35f), castShadow: false);
                var buttonMat = SceneColorUtility.CreatePbrMaterial(new Color(0.92f, 0.9f, 0.86f), 0.3f, 0.1f);
                for (var i = 0; i < 4; i++)
                    SceneColorUtility.AddMesh(bodyPivot, "Button", new SphereMesh { Radius = 0.011f, Height = 0.022f }, buttonMat,
                        new Vector3(0f, 0.66f - i * 0.11f, 0.268f * torsoScale), scale: new Vector3(1f, 1f, 0.5f), castShadow: false);
            }
            else
            {
                SceneColorUtility.AddMesh(bodyPivot, "Neckband", new TorusMesh { InnerRadius = 0.1f, OuterRadius = 0.125f, Rings = 20, RingSegments = 6 },
                    trim, new Vector3(0f, 0.78f, 0.02f), new Vector3(14f, 0f, 0f), castShadow: false);
            }
        }

        return palluTail;
    }

    /// <summary>Pagdi, moustache, tilak, bindi and a hair bun, attached to the head pivot.</summary>
    public static void DressHead(Node3D headPivot, CostumeSpec c, bool isWoman, bool hasCrown)
    {
        if (c.Turban && !hasCrown)
        {
            var mat = Cloth(c.TurbanColor, 0.65f);
            SceneColorUtility.AddMesh(headPivot, "PagdiWrap",
                new TorusMesh { InnerRadius = 0.13f, OuterRadius = 0.29f, Rings = 28, RingSegments = 12 },
                mat, new Vector3(0f, 0.2f, -0.01f));
            SceneColorUtility.AddMesh(headPivot, "PagdiCrown",
                new SphereMesh { Radius = 0.22f, Height = 0.3f }, mat, new Vector3(0f, 0.27f, -0.02f));
            SceneColorUtility.AddMesh(headPivot, "PagdiTail",
                new BoxMesh { Size = new Vector3(0.1f, 0.24f, 0.03f) }, mat, new Vector3(0.17f, 0.12f, -0.2f), new Vector3(0f, 0f, -18f));
        }

        if (c.Tilak)
        {
            var vermilion = SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.10f, 0.08f), 0.4f,
                emission: new Color(0.85f, 0.10f, 0.08f), emissionEnergy: 0.3f);
            if (isWoman)
                SceneColorUtility.AddMesh(headPivot, "Bindi", new SphereMesh { Radius = 0.016f, Height = 0.032f }, vermilion,
                    new Vector3(0f, 0.12f, 0.236f), castShadow: false);
            else
                SceneColorUtility.AddMesh(headPivot, "Tilak", new BoxMesh { Size = new Vector3(0.022f, 0.07f, 0.01f) }, vermilion,
                    new Vector3(0f, 0.15f, 0.226f), castShadow: false);
        }
    }
}
