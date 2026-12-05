using Godot;

namespace AnimStudio.Godot3D;

/// <summary>How a held prop sits in the hand.</summary>
internal enum PropGrip
{
    /// <summary>Follows the hand exactly (phone, mic, scissors, ladle, book).</summary>
    Hand,

    /// <summary>A vessel kept level whatever the wrist does (glass, cup, lota, cooker), the way people carry drinks.</summary>
    Level,

    /// <summary>Carried flat on an upturned palm (thali, sweet plate).</summary>
    Plate,

    /// <summary>Hangs from the hand by a handle, arm down at the side (bucket).</summary>
    Hang,

    /// <summary>A long pole held upright in the fist (stick, broom, umbrella, trishul).</summary>
    Upright
}

/// <summary>A built prop: its root (child of the hand socket) and how it is held.</summary>
internal sealed record HeldProp(Node3D Root, PropGrip Grip, string Id);

/// <summary>
/// Built-in household utensils and hand props, modelled at real size (metres) from primitives with the shared
/// surface textures. Every prop is built around its grip point at the origin, so the hand socket holds it where
/// a hand would.
/// </summary>
internal static class PropLibrary
{
    /// <summary>The built-in prop ids, for the 3D Kit page and the script tags.</summary>
    public static readonly string[] Ids =
    [
        "lota", "thali", "steelGlass", "teacup", "kulhad", "pressureCooker", "broom", "bucket", "phone", "stick",
        "ladle", "sweetplate", "mic", "diya", "book", "money", "scissors", "comb", "key", "gavel", "syringe",
        "stethoscope", "chalk", "flute", "umbrella", "trishul", "gada", "sword", "axe", "bow", "lotus", "chakra",
        "sprayBottle", "towel", "newspaper", "kettle", "hammer", "spear", "staff"
    ];

    private static StandardMaterial3D Steel() =>
        SceneColorUtility.CreatePbrMaterial(new Color(0.78f, 0.79f, 0.8f), 0.18f, 0.95f);

    private static StandardMaterial3D Brass() =>
        SceneColorUtility.CreatePbrMaterial(new Color(0.86f, 0.62f, 0.24f), 0.24f, 0.92f);

    private static StandardMaterial3D Plain(Color c, float rough = 0.55f, float metal = 0f) =>
        SceneColorUtility.CreatePbrMaterial(c, rough, metal);

    private static StandardMaterial3D Wood(Color c) => SurfaceTextures.Create(Surface.WoodPlank, c, 0.7f, 0f, worldSpace: false);

    /// <summary>Maps a script prop name (any case, Hindi or English) to a built-in id; null when unknown.</summary>
    public static string? Normalize(string? kind)
    {
        if (string.IsNullOrWhiteSpace(kind)) return null;
        var k = kind.Trim().ToLowerInvariant().Replace(" ", string.Empty).Replace("_", string.Empty).Replace("-", string.Empty);
        foreach (var id in Ids)
            if (k == id.ToLowerInvariant()) return id;
        return k switch
        {
            "glass" or "gilas" or "tumbler" or "गिलास" => "steelGlass",
            "cup" or "chai" or "tea" or "chaicup" or "coffee" or "चाय" => "teacup",
            "cooker" or "कुकर" => "pressureCooker",
            "jhadu" or "jhaadu" or "झाड़ू" => "broom",
            "balti" or "बाल्टी" => "bucket",
            "mobile" or "cell" or "फोन" or "फ़ोन" => "phone",
            "lathi" or "danda" or "baton" or "डंडा" or "लाठी" => "stick",
            "plate" or "थाली" => "thali",
            "लोटा" => "lota",
            "spoon" or "karchhi" or "करछी" => "ladle",
            "laddoo" or "sweet" or "mithai" => "sweetplate",
            "microphone" => "mic",
            "lamp" or "दीया" => "diya",
            "scroll" or "file" => "book",
            "cash" or "note" or "notes" => "money",
            "mace" => "gada",
            "blade" or "machete" or "talwar" or "तलवार" => "sword",
            "hathoda" or "hathauda" or "sledgehammer" or "हथौड़ा" or "हथोड़ा" => "hammer",
            "bhala" or "lance" or "भाला" => "spear",
            "walkingstick" or "lakdi" => "staff",
            "kulhadi" or "kulhari" or "कुल्हाड़ी" => "axe",
            "rod" or "pipe" => "axe",
            "spray" => "sprayBottle",
            "akhbar" or "paper" or "अखबार" => "newspaper",
            "ketli" or "केतली" => "kettle",
            _ => null
        };
    }

    /// <summary>Builds a built-in prop under <paramref name="socket"/>; null when the id is unknown.</summary>
    public static HeldProp? Build(Node3D socket, string id, Color? tint = null, float scale = 1f)
    {
        var root = new Node3D { Name = "Prop_" + id, Scale = Vector3.One * scale };
        socket.AddChild(root);
        var grip = id switch
        {
            "lota" => Lota(root, tint),
            "thali" => Thali(root, tint, sweets: false),
            "sweetplate" => Thali(root, tint, sweets: true),
            "steelGlass" => SteelGlass(root, tint),
            "teacup" => Teacup(root, tint),
            "kulhad" => Kulhad(root),
            "pressureCooker" => PressureCooker(root, tint),
            "kettle" => Kettle(root, tint),
            "broom" => Broom(root),
            "bucket" => Bucket(root, tint),
            "phone" => Phone(root, tint),
            "stick" => Stick(root, tint),
            "ladle" => Ladle(root),
            "mic" => Mic(root),
            "diya" => Diya(root),
            "book" => Book(root, tint),
            "newspaper" => Newspaper(root),
            "money" => Money(root),
            "scissors" => Scissors(root),
            "comb" => Comb(root, tint),
            "key" => Key(root),
            "gavel" => Gavel(root),
            "syringe" => Syringe(root),
            "stethoscope" => Stethoscope(root),
            "chalk" => Chalk(root),
            "flute" => Flute(root),
            "umbrella" => Umbrella(root, tint),
            "trishul" => Trishul(root),
            "gada" => Gada(root),
            "sword" => Sword(root),
            "axe" => Axe(root),
            "hammer" => Hammer(root),
            "spear" => Spear(root),
            "staff" => Staff(root),
            "bow" => Bow(root),
            "lotus" => Lotus(root),
            "chakra" => Chakra(root),
            "sprayBottle" => SprayBottle(root, tint),
            "towel" => Towel(root, tint),
            _ => (PropGrip?)null
        };
        if (grip is null)
        {
            root.QueueFree();
            return null;
        }
        return new HeldProp(root, grip.Value, id);
    }

    // ---- Vessels (kept level; origin is where the fingers close around it) ----

    private static PropGrip Lota(Node3D r, Color? tint)
    {
        // Round-bellied water pot held by the neck: belly below the hand, flared lip above.
        var m = tint is { } c ? Plain(c, 0.25f, 0.9f) : Brass();
        SceneColorUtility.AddMesh(r, "Belly", new SphereMesh { Radius = 0.085f, Height = 0.15f, RadialSegments = 24, Rings = 12 }, m, new Vector3(0f, -0.1f, 0.05f));
        SceneColorUtility.AddMesh(r, "Neck", new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.05f, Height = 0.06f, RadialSegments = 20 }, m, new Vector3(0f, -0.005f, 0.05f));
        SceneColorUtility.AddMesh(r, "Lip", new TorusMesh { InnerRadius = 0.04f, OuterRadius = 0.055f, Rings = 24, RingSegments = 8 }, m, new Vector3(0f, 0.03f, 0.05f));
        SceneColorUtility.AddMesh(r, "Base", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.055f, Height = 0.015f, RadialSegments = 20 }, m, new Vector3(0f, -0.18f, 0.05f));
        return PropGrip.Level;
    }

    private static PropGrip Thali(Node3D r, Color? tint, bool sweets)
    {
        // Steel plate on the palm with two small katoris (bowls), or a heap of laddoos.
        var steel = tint is { } c ? Plain(c, 0.2f, 0.9f) : Steel();
        SceneColorUtility.AddMesh(r, "Plate", new CylinderMesh { TopRadius = 0.15f, BottomRadius = 0.14f, Height = 0.012f, RadialSegments = 32 }, steel, new Vector3(0f, 0.03f, 0.06f));
        SceneColorUtility.AddMesh(r, "Rim", new TorusMesh { InnerRadius = 0.14f, OuterRadius = 0.155f, Rings = 32, RingSegments = 6 }, steel, new Vector3(0f, 0.04f, 0.06f));
        if (sweets)
        {
            var laddoo = Plain(new Color(0.95f, 0.62f, 0.16f), 0.8f);
            var spots = new[] { new Vector2(0f, 0f), new Vector2(0.05f, 0.02f), new Vector2(-0.045f, 0.03f), new Vector2(0.01f, -0.05f), new Vector2(0.02f, 0.03f) };
            for (var i = 0; i < spots.Length; i++)
                SceneColorUtility.AddMesh(r, "Laddoo" + i, new SphereMesh { Radius = 0.028f, Height = 0.056f, RadialSegments = 12, Rings = 6 }, laddoo,
                    new Vector3(spots[i].X, 0.062f + (i == 4 ? 0.035f : 0f), 0.06f + spots[i].Y));
        }
        else
        {
            var dal = Plain(new Color(0.9f, 0.68f, 0.18f), 0.4f);
            var sabzi = Plain(new Color(0.42f, 0.5f, 0.16f), 0.6f);
            var roti = Plain(new Color(0.86f, 0.7f, 0.45f), 0.85f);
            foreach (var (x, food, name) in new[] { (-0.06f, dal, "Dal"), (0.05f, sabzi, "Sabzi") })
            {
                SceneColorUtility.AddMesh(r, "Katori" + name, new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.03f, Height = 0.03f, RadialSegments = 20 }, steel, new Vector3(x, 0.05f, 0.03f));
                SceneColorUtility.AddMesh(r, name, new CylinderMesh { TopRadius = 0.035f, BottomRadius = 0.035f, Height = 0.004f, RadialSegments = 20 }, food, new Vector3(x, 0.064f, 0.03f));
            }
            SceneColorUtility.AddMesh(r, "Roti", new CylinderMesh { TopRadius = 0.06f, BottomRadius = 0.06f, Height = 0.006f, RadialSegments = 24 }, roti, new Vector3(0f, 0.04f, 0.12f), new Vector3(4f, 0f, 0f));
        }
        return PropGrip.Plate;
    }

    private static PropGrip SteelGlass(Node3D r, Color? tint)
    {
        var steel = tint is { } c ? Plain(c, 0.2f, 0.9f) : Steel();
        SceneColorUtility.AddMesh(r, "Glass", new CylinderMesh { TopRadius = 0.036f, BottomRadius = 0.028f, Height = 0.11f, RadialSegments = 22 }, steel, new Vector3(0f, 0.01f, 0.05f));
        SceneColorUtility.AddMesh(r, "Rim", new TorusMesh { InnerRadius = 0.033f, OuterRadius = 0.038f, Rings = 22, RingSegments = 6 }, steel, new Vector3(0f, 0.065f, 0.05f));
        SceneColorUtility.AddMesh(r, "Water", new CylinderMesh { TopRadius = 0.033f, BottomRadius = 0.033f, Height = 0.002f, RadialSegments = 22 },
            Plain(new Color(0.75f, 0.85f, 0.9f), 0.05f, 0.1f), new Vector3(0f, 0.05f, 0.05f), castShadow: false);
        return PropGrip.Level;
    }

    private static PropGrip Teacup(Node3D r, Color? tint)
    {
        // A small cutting-chai glass: clear-ish glass, milky tea inside.
        var glass = SceneColorUtility.CreatePbrMaterial(tint ?? new Color(0.85f, 0.9f, 0.92f, 0.45f), 0.05f, 0f,
            transparency: BaseMaterial3D.TransparencyEnum.Alpha);
        SceneColorUtility.AddMesh(r, "Tea", new CylinderMesh { TopRadius = 0.027f, BottomRadius = 0.021f, Height = 0.06f, RadialSegments = 18 },
            Plain(new Color(0.66f, 0.44f, 0.26f), 0.3f), new Vector3(0f, -0.005f, 0.045f));
        SceneColorUtility.AddMesh(r, "Glass", new CylinderMesh { TopRadius = 0.031f, BottomRadius = 0.024f, Height = 0.075f, RadialSegments = 18 }, glass, new Vector3(0f, 0f, 0.045f), castShadow: false);
        return PropGrip.Level;
    }

    private static PropGrip Kulhad(Node3D r)
    {
        var clay = SurfaceTextures.Create(Surface.Plaster, new Color(0.66f, 0.33f, 0.2f), 0.9f, 0f, worldSpace: false);
        SceneColorUtility.AddMesh(r, "Kulhad", new CylinderMesh { TopRadius = 0.036f, BottomRadius = 0.025f, Height = 0.07f, RadialSegments = 18 }, clay, new Vector3(0f, 0f, 0.045f));
        SceneColorUtility.AddMesh(r, "Tea", new CylinderMesh { TopRadius = 0.032f, BottomRadius = 0.032f, Height = 0.002f, RadialSegments = 18 }, Plain(new Color(0.62f, 0.4f, 0.24f), 0.3f), new Vector3(0f, 0.03f, 0.045f), castShadow: false);
        return PropGrip.Level;
    }

    private static PropGrip PressureCooker(Node3D r, Color? tint)
    {
        // Held by its long black handle: the body sits out in front of the hand.
        var alu = tint is { } c ? Plain(c, 0.3f, 0.85f) : Plain(new Color(0.72f, 0.73f, 0.74f), 0.32f, 0.85f);
        var black = Plain(new Color(0.07f, 0.07f, 0.08f), 0.5f);
        SceneColorUtility.AddMesh(r, "Handle", new BoxMesh { Size = new Vector3(0.03f, 0.03f, 0.14f) }, black, new Vector3(0f, 0f, 0.05f));
        SceneColorUtility.AddMesh(r, "Body", new CylinderMesh { TopRadius = 0.11f, BottomRadius = 0.1f, Height = 0.15f, RadialSegments = 28 }, alu, new Vector3(0f, -0.02f, 0.23f));
        SceneColorUtility.AddMesh(r, "Lid", new CylinderMesh { TopRadius = 0.085f, BottomRadius = 0.11f, Height = 0.03f, RadialSegments = 28 }, alu, new Vector3(0f, 0.07f, 0.23f));
        SceneColorUtility.AddMesh(r, "LidHandle", new BoxMesh { Size = new Vector3(0.025f, 0.025f, 0.12f) }, black, new Vector3(0f, 0.09f, 0.18f));
        SceneColorUtility.AddMesh(r, "Whistle", new CylinderMesh { TopRadius = 0.012f, BottomRadius = 0.016f, Height = 0.04f, RadialSegments = 12 }, black, new Vector3(0f, 0.105f, 0.23f));
        return PropGrip.Level;
    }

    private static PropGrip Kettle(Node3D r, Color? tint)
    {
        var m = tint is { } c ? Plain(c, 0.3f, 0.85f) : Steel();
        SceneColorUtility.AddMesh(r, "Body", new SphereMesh { Radius = 0.08f, Height = 0.13f, RadialSegments = 22, Rings = 10 }, m, new Vector3(0f, -0.1f, 0.05f));
        SceneColorUtility.AddMesh(r, "Handle", new TorusMesh { InnerRadius = 0.055f, OuterRadius = 0.065f, Rings = 20, RingSegments = 6 }, m, new Vector3(0f, -0.03f, 0.05f), new Vector3(0f, 0f, 90f));
        SceneColorUtility.AddMesh(r, "Spout", new CylinderMesh { TopRadius = 0.008f, BottomRadius = 0.016f, Height = 0.09f, RadialSegments = 10 }, m, new Vector3(0f, -0.08f, 0.15f), new Vector3(55f, 0f, 0f));
        return PropGrip.Level;
    }

    private static PropGrip Bucket(Node3D r, Color? tint)
    {
        // A plastic balti hanging from its wire handle, with water in it.
        var plastic = Plain(tint ?? new Color(0.16f, 0.42f, 0.78f), 0.45f);
        var wire = Plain(new Color(0.6f, 0.6f, 0.62f), 0.3f, 0.8f);
        SceneColorUtility.AddMesh(r, "Handle", new TorusMesh { InnerRadius = 0.13f, OuterRadius = 0.138f, Rings = 24, RingSegments = 5 }, wire, new Vector3(0f, -0.14f, 0.02f), new Vector3(0f, 90f, 90f));
        SceneColorUtility.AddMesh(r, "Body", new CylinderMesh { TopRadius = 0.14f, BottomRadius = 0.11f, Height = 0.26f, RadialSegments = 26 }, plastic, new Vector3(0f, -0.3f, 0.02f));
        SceneColorUtility.AddMesh(r, "Rim", new TorusMesh { InnerRadius = 0.135f, OuterRadius = 0.15f, Rings = 26, RingSegments = 6 }, plastic, new Vector3(0f, -0.17f, 0.02f));
        SceneColorUtility.AddMesh(r, "Water", new CylinderMesh { TopRadius = 0.13f, BottomRadius = 0.13f, Height = 0.002f, RadialSegments = 26 },
            Plain(new Color(0.45f, 0.62f, 0.7f), 0.05f, 0.1f), new Vector3(0f, -0.2f, 0.02f), castShadow: false);
        return PropGrip.Hang;
    }

    // ---- Long poles (held upright; origin at the fist) ----

    private static PropGrip Broom(Node3D r)
    {
        // A jhadu: a bundle of dry grass bound at the top, held near the binding, bristles toward the floor.
        var grass = Plain(new Color(0.76f, 0.62f, 0.36f), 0.9f);
        var band = Plain(new Color(0.7f, 0.12f, 0.12f), 0.6f);
        SceneColorUtility.AddMesh(r, "Grip", new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.026f, Height = 0.32f, RadialSegments = 12 }, grass, new Vector3(0f, 0.05f, 0.03f));
        SceneColorUtility.AddMesh(r, "Band", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.03f, Height = 0.04f, RadialSegments = 12 }, band, new Vector3(0f, -0.12f, 0.03f));
        SceneColorUtility.AddMesh(r, "Bristles", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.11f, Height = 0.42f, RadialSegments = 14 }, grass, new Vector3(0f, -0.35f, 0.03f), scale: new Vector3(1f, 1f, 0.45f));
        return PropGrip.Upright;
    }

    private static PropGrip Stick(Node3D r, Color? tint)
    {
        // A bamboo lathi, taller than the hand above and reaching the floor below.
        var m = Wood(tint ?? new Color(0.62f, 0.48f, 0.26f));
        SceneColorUtility.AddMesh(r, "Lathi", new CylinderMesh { TopRadius = 0.017f, BottomRadius = 0.02f, Height = 1.5f, RadialSegments = 12 }, m, new Vector3(0f, -0.05f, 0.03f));
        for (var i = 0; i < 4; i++)
            SceneColorUtility.AddMesh(r, "Node" + i, new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.022f, Height = 0.012f, RadialSegments = 12 }, m, new Vector3(0f, -0.6f + i * 0.38f, 0.03f));
        return PropGrip.Upright;
    }

    private static PropGrip Umbrella(Node3D r, Color? tint)
    {
        var cloth = Plain(tint ?? new Color(0.1f, 0.1f, 0.12f), 0.7f);
        var metal = Plain(new Color(0.3f, 0.3f, 0.32f), 0.3f, 0.8f);
        SceneColorUtility.AddMesh(r, "Shaft", new CylinderMesh { TopRadius = 0.008f, BottomRadius = 0.008f, Height = 0.8f, RadialSegments = 8 }, metal, new Vector3(0f, 0.35f, 0.03f));
        SceneColorUtility.AddMesh(r, "Canopy", new CylinderMesh { TopRadius = 0.02f, BottomRadius = 0.5f, Height = 0.2f, RadialSegments = 8 }, cloth, new Vector3(0f, 0.72f, 0.03f));
        SceneColorUtility.AddMesh(r, "Hook", new TorusMesh { InnerRadius = 0.03f, OuterRadius = 0.045f, Rings = 12, RingSegments = 6 }, Wood(new Color(0.4f, 0.24f, 0.12f)), new Vector3(0f, -0.06f, 0.06f), new Vector3(0f, 90f, 0f));
        return PropGrip.Upright;
    }

    private static PropGrip Trishul(Node3D r)
    {
        var m = Plain(new Color(0.84f, 0.72f, 0.34f), 0.25f, 0.9f);
        SceneColorUtility.AddMesh(r, "Shaft", new CylinderMesh { TopRadius = 0.016f, BottomRadius = 0.016f, Height = 1.6f, RadialSegments = 10 }, m, new Vector3(0f, 0.15f, 0.03f));
        SceneColorUtility.AddMesh(r, "Mid", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.025f, Height = 0.2f, RadialSegments = 8 }, m, new Vector3(0f, 1.05f, 0.03f));
        foreach (var s in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(r, "Prong" + s, new CylinderMesh { TopRadius = 0f, BottomRadius = 0.02f, Height = 0.18f, RadialSegments = 8 }, m, new Vector3(s * 0.07f, 1.0f, 0.03f), new Vector3(0f, 0f, -s * 12f));
        SceneColorUtility.AddMesh(r, "Bar", new BoxMesh { Size = new Vector3(0.16f, 0.025f, 0.025f) }, m, new Vector3(0f, 0.92f, 0.03f));
        return PropGrip.Upright;
    }

    private static PropGrip Gada(Node3D r)
    {
        var m = Plain(new Color(0.95f, 0.75f, 0.2f), 0.22f, 0.92f);
        SceneColorUtility.AddMesh(r, "Shaft", new CylinderMesh { TopRadius = 0.025f, BottomRadius = 0.025f, Height = 0.75f, RadialSegments = 12 }, m, new Vector3(0f, 0.25f, 0.03f));
        SceneColorUtility.AddMesh(r, "Head", new SphereMesh { Radius = 0.14f, Height = 0.3f, RadialSegments = 18, Rings = 10 }, m, new Vector3(0f, 0.7f, 0.03f));
        SceneColorUtility.AddMesh(r, "Tip", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.04f, Height = 0.1f, RadialSegments = 10 }, m, new Vector3(0f, 0.88f, 0.03f));
        return PropGrip.Upright;
    }

    // ---- Hand props (follow the hand; the hand's +Z is the knuckle-forward direction, -Y runs down the fingers) ----

    private static PropGrip Phone(Node3D r, Color? tint)
    {
        var body = Plain(tint ?? new Color(0.08f, 0.08f, 0.1f), 0.25f, 0.4f);
        var screen = SceneColorUtility.CreatePbrMaterial(new Color(0.15f, 0.25f, 0.4f), 0.05f, 0f, emission: new Color(0.3f, 0.5f, 0.8f), emissionEnergy: 0.6f);
        SceneColorUtility.AddMesh(r, "Body", new BoxMesh { Size = new Vector3(0.012f, 0.15f, 0.072f) }, body, new Vector3(0.02f, -0.02f, 0.02f));
        SceneColorUtility.AddMesh(r, "Screen", new BoxMesh { Size = new Vector3(0.002f, 0.135f, 0.064f) }, screen, new Vector3(0.027f, -0.02f, 0.02f), castShadow: false);
        return PropGrip.Hand;
    }

    private static PropGrip Ladle(Node3D r)
    {
        var steel = Steel();
        SceneColorUtility.AddMesh(r, "Handle", new CylinderMesh { TopRadius = 0.008f, BottomRadius = 0.008f, Height = 0.32f, RadialSegments = 8 }, steel, new Vector3(0f, -0.01f, -0.08f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Bowl", new SphereMesh { Radius = 0.04f, Height = 0.04f, IsHemisphere = true, RadialSegments = 16, Rings = 6 }, steel, new Vector3(0f, -0.01f, -0.25f), new Vector3(180f, 0f, 0f));
        return PropGrip.Hand;
    }

    private static PropGrip Mic(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Handle", new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.016f, Height = 0.2f, RadialSegments = 14 }, Plain(new Color(0.12f, 0.12f, 0.14f), 0.35f, 0.6f), new Vector3(0f, 0f, 0.06f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Head", new SphereMesh { Radius = 0.038f, Height = 0.076f, RadialSegments = 16, Rings = 8 }, Plain(new Color(0.7f, 0.72f, 0.76f), 0.45f, 0.85f), new Vector3(0f, 0f, 0.18f));
        return PropGrip.Hand;
    }

    private static PropGrip Diya(Node3D r)
    {
        var clay = Plain(new Color(0.72f, 0.36f, 0.18f), 0.8f);
        SceneColorUtility.AddMesh(r, "Bowl", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.03f, Height = 0.03f, RadialSegments = 16 }, clay, new Vector3(0f, 0.02f, 0.05f));
        SceneColorUtility.AddMesh(r, "Flame", new SphereMesh { Radius = 0.014f, Height = 0.045f, RadialSegments = 10, Rings = 6 },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.8f, 0.3f), 0.1f, emission: new Color(1f, 0.65f, 0.15f), emissionEnergy: 4f, unshaded: true),
            new Vector3(0.025f, 0.06f, 0.05f), castShadow: false);
        r.AddChild(new OmniLight3D { Position = new Vector3(0.025f, 0.1f, 0.05f), LightColor = new Color(1f, 0.7f, 0.35f), LightEnergy = 0.6f, OmniRange = 1.2f });
        return PropGrip.Plate;
    }

    private static PropGrip Book(Node3D r, Color? tint)
    {
        var cover = Plain(tint ?? new Color(0.6f, 0.18f, 0.16f), 0.7f);
        SceneColorUtility.AddMesh(r, "Cover", new BoxMesh { Size = new Vector3(0.035f, 0.22f, 0.16f) }, cover, new Vector3(0.025f, -0.05f, 0.03f));
        SceneColorUtility.AddMesh(r, "Pages", new BoxMesh { Size = new Vector3(0.03f, 0.21f, 0.15f) }, Plain(new Color(0.95f, 0.93f, 0.86f), 0.9f), new Vector3(0.025f, -0.05f, 0.036f));
        return PropGrip.Hand;
    }

    private static PropGrip Newspaper(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Paper", new BoxMesh { Size = new Vector3(0.006f, 0.32f, 0.22f) }, Plain(new Color(0.88f, 0.86f, 0.8f), 0.95f), new Vector3(0.02f, -0.06f, 0.06f));
        return PropGrip.Hand;
    }

    private static PropGrip Money(Node3D r)
    {
        var note = Plain(new Color(0.5f, 0.66f, 0.4f), 0.85f);
        for (var i = 0; i < 4; i++)
            SceneColorUtility.AddMesh(r, "Note" + i, new BoxMesh { Size = new Vector3(0.003f, 0.065f, 0.14f) }, note,
                new Vector3(0.02f + i * 0.003f, -0.03f, 0.05f + i * 0.012f), new Vector3(0f, 0f, i * 6f));
        return PropGrip.Hand;
    }

    private static PropGrip Scissors(Node3D r)
    {
        var steel = Steel();
        var handle = Plain(new Color(0.1f, 0.1f, 0.12f), 0.4f);
        foreach (var s in new[] { -1f, 1f })
        {
            SceneColorUtility.AddMesh(r, "Blade" + s, new BoxMesh { Size = new Vector3(0.006f, 0.012f, 0.12f) }, steel, new Vector3(0f, s * 0.005f, 0.11f), new Vector3(s * 5f, 0f, 0f));
            SceneColorUtility.AddMesh(r, "Ring" + s, new TorusMesh { InnerRadius = 0.012f, OuterRadius = 0.02f, Rings = 12, RingSegments = 6 }, handle, new Vector3(0f, s * 0.02f, 0.03f), new Vector3(0f, 0f, 90f));
        }
        return PropGrip.Hand;
    }

    private static PropGrip Comb(Node3D r, Color? tint)
    {
        SceneColorUtility.AddMesh(r, "Comb", new BoxMesh { Size = new Vector3(0.005f, 0.03f, 0.16f) }, Plain(tint ?? new Color(0.12f, 0.12f, 0.14f), 0.4f), new Vector3(0f, 0f, 0.08f));
        return PropGrip.Hand;
    }

    private static PropGrip Key(Node3D r)
    {
        var brass = Brass();
        SceneColorUtility.AddMesh(r, "Bow", new TorusMesh { InnerRadius = 0.01f, OuterRadius = 0.02f, Rings = 12, RingSegments = 6 }, brass, new Vector3(0f, 0f, 0.03f), new Vector3(0f, 0f, 90f));
        SceneColorUtility.AddMesh(r, "Shank", new BoxMesh { Size = new Vector3(0.004f, 0.008f, 0.05f) }, brass, new Vector3(0f, 0f, 0.07f));
        return PropGrip.Hand;
    }

    private static PropGrip Gavel(Node3D r)
    {
        var wood = Wood(new Color(0.42f, 0.24f, 0.12f));
        SceneColorUtility.AddMesh(r, "Handle", new CylinderMesh { TopRadius = 0.01f, BottomRadius = 0.012f, Height = 0.22f, RadialSegments = 10 }, wood, new Vector3(0f, 0f, 0.07f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Head", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.03f, Height = 0.11f, RadialSegments = 14 }, wood, new Vector3(0f, 0f, 0.18f), new Vector3(0f, 0f, 90f));
        return PropGrip.Hand;
    }

    private static PropGrip Syringe(Node3D r)
    {
        var glass = SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.92f, 0.95f, 0.55f), 0.05f, transparency: BaseMaterial3D.TransparencyEnum.Alpha);
        SceneColorUtility.AddMesh(r, "Barrel", new CylinderMesh { TopRadius = 0.012f, BottomRadius = 0.012f, Height = 0.1f, RadialSegments = 10 }, glass, new Vector3(0f, 0f, 0.08f), new Vector3(90f, 0f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(r, "Needle", new CylinderMesh { TopRadius = 0.001f, BottomRadius = 0.002f, Height = 0.05f, RadialSegments = 6 }, Steel(), new Vector3(0f, 0f, 0.155f), new Vector3(90f, 0f, 0f));
        return PropGrip.Hand;
    }

    private static PropGrip Stethoscope(Node3D r)
    {
        var tube = Plain(new Color(0.1f, 0.1f, 0.12f), 0.5f);
        SceneColorUtility.AddMesh(r, "Chest", new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.022f, Height = 0.012f, RadialSegments = 14 }, Steel(), new Vector3(0f, 0f, 0.05f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Tube", new TorusMesh { InnerRadius = 0.08f, OuterRadius = 0.09f, Rings = 18, RingSegments = 5 }, tube, new Vector3(0f, -0.09f, 0.05f), new Vector3(0f, 0f, 90f));
        return PropGrip.Hand;
    }

    private static PropGrip Chalk(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Chalk", new CylinderMesh { TopRadius = 0.006f, BottomRadius = 0.006f, Height = 0.06f, RadialSegments = 8 }, Plain(Colors.White, 0.95f), new Vector3(0f, 0f, 0.05f), new Vector3(90f, 0f, 0f));
        return PropGrip.Hand;
    }

    private static PropGrip Flute(Node3D r)
    {
        var bamboo = Wood(new Color(0.78f, 0.62f, 0.34f));
        SceneColorUtility.AddMesh(r, "Flute", new CylinderMesh { TopRadius = 0.012f, BottomRadius = 0.012f, Height = 0.5f, RadialSegments = 10 }, bamboo, new Vector3(0.02f, 0f, 0.05f), new Vector3(0f, 0f, 90f));
        return PropGrip.Hand;
    }

    private static PropGrip Sword(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Hilt", new CylinderMesh { TopRadius = 0.014f, BottomRadius = 0.014f, Height = 0.12f, RadialSegments = 10 }, Brass(), new Vector3(0f, 0f, 0.01f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Guard", new BoxMesh { Size = new Vector3(0.02f, 0.14f, 0.02f) }, Brass(), new Vector3(0f, 0f, 0.075f));
        SceneColorUtility.AddMesh(r, "Blade", new BoxMesh { Size = new Vector3(0.006f, 0.04f, 0.7f) }, Steel(), new Vector3(0f, 0f, 0.43f));
        return PropGrip.Hand;
    }

    private static PropGrip Axe(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Handle", new CylinderMesh { TopRadius = 0.016f, BottomRadius = 0.018f, Height = 0.6f, RadialSegments = 10 }, Wood(new Color(0.5f, 0.32f, 0.16f)), new Vector3(0f, 0f, 0.2f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Head", new BoxMesh { Size = new Vector3(0.02f, 0.16f, 0.1f) }, Steel(), new Vector3(0f, -0.06f, 0.46f));
        return PropGrip.Hand;
    }

    private static PropGrip Hammer(Node3D r)
    {
        // A blacksmith's long hammer: ash handle, heavy iron head across the far end.
        var iron = SceneColorUtility.CreatePbrMaterial(new Color(0.3f, 0.31f, 0.33f), 0.45f, 0.85f);
        SceneColorUtility.AddMesh(r, "Handle", new CylinderMesh { TopRadius = 0.016f, BottomRadius = 0.019f, Height = 0.62f, RadialSegments = 10 }, Wood(new Color(0.55f, 0.38f, 0.2f)), new Vector3(0f, 0f, 0.2f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Head", new BoxMesh { Size = new Vector3(0.07f, 0.2f, 0.08f) }, iron, new Vector3(0f, 0f, 0.5f));
        SceneColorUtility.AddMesh(r, "Band", new CylinderMesh { TopRadius = 0.021f, BottomRadius = 0.021f, Height = 0.04f, RadialSegments = 10 }, iron, new Vector3(0f, 0f, 0.44f), new Vector3(90f, 0f, 0f));
        return PropGrip.Hand;
    }

    private static PropGrip Spear(Node3D r)
    {
        // Held a third of the way up: a long shaft mostly above the hand, a leaf blade at the top.
        SceneColorUtility.AddMesh(r, "Shaft", new CylinderMesh { TopRadius = 0.014f, BottomRadius = 0.016f, Height = 1.7f, RadialSegments = 10 }, Wood(new Color(0.48f, 0.32f, 0.17f)), new Vector3(0f, 0f, 0.35f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Blade", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.035f, Height = 0.22f, RadialSegments = 4 }, Steel(), new Vector3(0f, 0f, 1.31f), new Vector3(90f, 0f, 0f), new Vector3(1f, 1f, 0.35f));
        SceneColorUtility.AddMesh(r, "Collar", new CylinderMesh { TopRadius = 0.02f, BottomRadius = 0.02f, Height = 0.05f, RadialSegments = 10 }, Brass(), new Vector3(0f, 0f, 1.19f), new Vector3(90f, 0f, 0f));
        return PropGrip.Hand;
    }

    private static PropGrip Staff(Node3D r)
    {
        // A sage's wooden staff, knotted, taller than the hand by a good arm's length.
        var wood = Wood(new Color(0.42f, 0.28f, 0.15f));
        SceneColorUtility.AddMesh(r, "Staff", new CylinderMesh { TopRadius = 0.02f, BottomRadius = 0.024f, Height = 1.6f, RadialSegments = 10 }, wood, new Vector3(0f, 0f, 0.3f), new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(r, "Knot", new SphereMesh { Radius = 0.04f, Height = 0.08f }, wood, new Vector3(0f, 0f, 1.1f));
        return PropGrip.Hand;
    }

    private static PropGrip Bow(Node3D r)
    {
        SceneColorUtility.AddMesh(r, "Bow", new TorusMesh { InnerRadius = 0.5f, OuterRadius = 0.52f, Rings = 32, RingSegments = 6 }, Wood(new Color(0.5f, 0.3f, 0.14f)),
            new Vector3(0f, 0f, -0.2f), new Vector3(0f, 0f, 90f), new Vector3(1f, 1f, 0.45f));
        return PropGrip.Hand;
    }

    private static PropGrip Lotus(Node3D r)
    {
        var petal = Plain(new Color(0.95f, 0.55f, 0.7f), 0.6f);
        for (var i = 0; i < 8; i++)
        {
            var a = i * MathF.Tau / 8f;
            SceneColorUtility.AddMesh(r, "Petal" + i, new SphereMesh { Radius = 0.035f, Height = 0.07f, RadialSegments = 8, Rings = 4 }, petal,
                new Vector3(MathF.Cos(a) * 0.035f, 0.05f, 0.05f + MathF.Sin(a) * 0.035f), new Vector3(0f, -Mathf.RadToDeg(a), 35f), new Vector3(0.6f, 1f, 1f));
        }
        SceneColorUtility.AddMesh(r, "Centre", new SphereMesh { Radius = 0.02f, Height = 0.03f }, Plain(new Color(0.95f, 0.8f, 0.2f), 0.6f), new Vector3(0f, 0.06f, 0.05f));
        return PropGrip.Plate;
    }

    private static PropGrip Chakra(Node3D r)
    {
        var glow = SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.8f, 0.3f), 0.2f, 0.9f, emission: new Color(1f, 0.7f, 0.2f), emissionEnergy: 2.5f);
        SceneColorUtility.AddMesh(r, "Ring", new TorusMesh { InnerRadius = 0.1f, OuterRadius = 0.13f, Rings = 28, RingSegments = 6 }, glow, new Vector3(0f, 0.2f, 0.05f), new Vector3(90f, 0f, 0f), castShadow: false);
        return PropGrip.Upright;
    }

    private static PropGrip SprayBottle(Node3D r, Color? tint)
    {
        SceneColorUtility.AddMesh(r, "Bottle", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.035f, Height = 0.16f, RadialSegments = 14 }, Plain(tint ?? new Color(0.2f, 0.55f, 0.85f), 0.3f), new Vector3(0f, -0.05f, 0.04f));
        SceneColorUtility.AddMesh(r, "Head", new BoxMesh { Size = new Vector3(0.03f, 0.04f, 0.06f) }, Plain(Colors.White, 0.4f), new Vector3(0f, 0.05f, 0.05f));
        return PropGrip.Level;
    }

    private static PropGrip Towel(Node3D r, Color? tint)
    {
        SceneColorUtility.AddMesh(r, "Towel", new BoxMesh { Size = new Vector3(0.02f, 0.45f, 0.22f) }, CostumeBuilder.Cloth(tint ?? new Color(0.92f, 0.92f, 0.88f), 0.95f), new Vector3(0.02f, -0.22f, 0.03f));
        return PropGrip.Hand;
    }
}
