using Godot;

namespace AnimStudio.Godot3D;

/// <summary>Footwear for the procedural rigs, read from the look text with a sensible default for the role.</summary>
internal enum Footwear { Barefoot, Chappal, Jutti, Sneaker }

/// <summary>
/// An arm in three joints: shoulder, elbow and wrist, with four fingers and a thumb that curl. All angles are in plain
/// terms (see <see cref="Apply"/>), and mirrored for the left arm here, so poses never deal with sides.
/// </summary>
internal sealed class ArmRig
{
    public required Node3D Shoulder { get; init; }
    public required Node3D Elbow { get; init; }
    public required Node3D Wrist { get; init; }
    public required Node3D[] Fingers { get; init; }
    public required Node3D Thumb { get; init; }
    public required Node3D PropSocket { get; init; }

    /// <summary>-1 for the left arm (at -X), +1 for the right.</summary>
    public required float Side { get; init; }

    /// <param name="fwd">Raise the whole arm forward/up (1.57 straight ahead, 3.1 overhead).</param>
    /// <param name="outward">Swing it away from the body (negative brings it across the chest).</param>
    /// <param name="elbow">Bend at the elbow, folding the forearm forward/up (0 straight, 2.4 fully bent).</param>
    /// <param name="palmUp">Turn the palm from facing the body (0) to facing up/forward (1).</param>
    /// <param name="curl">Finger curl: 0 flat open hand, 0.5 relaxed, 1.6 fist.</param>
    /// <param name="indexCurl">The index finger's own curl, so it can point out of a fist.</param>
    /// <param name="swing">Turns the raised arm about the vertical; negative swings the elbow in front of the chest so the hand can reach the face.</param>
    public void Apply(float fwd, float outward, float elbow, float palmUp, float curl, float indexCurl, float swing = 0f)
    {
        Shoulder.Rotation = new Vector3(-fwd, Side * swing, Side * outward);
        Elbow.Rotation = new Vector3(-Math.Clamp(elbow, 0f, 2.5f), 0f, 0f);
        Wrist.Rotation = new Vector3(0f, Side * Math.Clamp(palmUp, -0.3f, 1.2f) * 1.45f, 0f);

        // Fingers curl toward the palm, which faces the body: +Z rotation for the left hand, -Z for the right.
        var toPalm = -Side;
        for (var i = 0; i < Fingers.Length; i++)
        {
            var c = i == 0 ? indexCurl : curl * (1f + i * 0.06f);
            Fingers[i].Rotation = new Vector3(0f, 0f, toPalm * Math.Clamp(c, 0f, 1.7f));
        }
        Thumb.Rotation = new Vector3(Mathf.DegToRad(-28f), 0f, toPalm * Math.Clamp(curl, 0f, 1.6f) * 0.55f);
    }
}

/// <summary>A leg in three joints: hip, knee and ankle. The ankle keeps the foot level with the ground.</summary>
internal sealed class LegRig
{
    public required Node3D Hip { get; init; }
    public required Node3D Knee { get; init; }
    public required Node3D Ankle { get; init; }

    /// <param name="swing">Hip swing (positive takes the leg backward).</param>
    /// <param name="knee">Knee bend (positive folds the shin backward).</param>
    /// <param name="sideways">Hip rotation sideways, for lying down.</param>
    public void Apply(float swing, float knee, float sideways = 0f)
    {
        knee = Math.Clamp(knee, 0f, 2.2f);
        Hip.Rotation = new Vector3(swing, 0f, sideways);
        Knee.Rotation = new Vector3(knee, 0f, 0f);
        Ankle.Rotation = new Vector3(-(swing + knee) * 0.85f, 0f, 0f);
    }
}

/// <summary>Builds jointed arms with fingered hands, jointed legs, and the feet or shoes at their ends.</summary>
internal static class BodyBuilder
{
    public static Footwear ResolveFootwear(string look, string role, CostumeSpec c)
    {
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));
        bool IsRole(params string[] roles) => roles.Any(r => role.Equals(r, StringComparison.OrdinalIgnoreCase));
        if (Has("barefoot", "bare feet", "nange pair", "नंगे पैर")) return Footwear.Barefoot;
        if (Has("sneaker", "sports shoe", "shoes", "joote", "boots", "जूते")) return Footwear.Sneaker;
        if (Has("jutti", "juti", "mojari", "जूती")) return Footwear.Jutti;
        if (Has("chappal", "slipper", "sandal", "चप्पल")) return Footwear.Chappal;
        if (IsRole("Warrior", "SageRishi", "Divine") || c.BareChest) return Footwear.Barefoot;
        if (IsRole("KingCrown", "NobleWoman") || c.Jewellery) return Footwear.Jutti;
        if (c.Western) return Footwear.Sneaker;
        return Footwear.Chappal;
    }

    /// <summary>Upper arm, elbow, forearm (sleeve or skin), wrist and hand. The sleeve ends at the elbow for short sleeves.</summary>
    public static ArmRig BuildArm(Node3D bodyPivot, float side, Material sleeve, Material forearm, Material skin, float torsoScale)
    {
        var name = side < 0f ? "Left" : "Right";
        var shoulder = new Node3D { Name = $"{name}Arm", Position = new Vector3(side * (0.08f + 0.23f * torsoScale), 0.70f, 0f) };
        bodyPivot.AddChild(shoulder);
        SceneColorUtility.AddMesh(shoulder, "UpperArm", new CapsuleMesh { Radius = 0.07f, Height = 0.38f, RadialSegments = 12, Rings = 4 },
            sleeve, new Vector3(0f, -0.155f, 0f));

        var elbow = new Node3D { Name = "Elbow", Position = new Vector3(0f, -0.33f, 0f) };
        shoulder.AddChild(elbow);
        SceneColorUtility.AddMesh(elbow, "ElbowJoint", new SphereMesh { Radius = 0.062f, Height = 0.124f, RadialSegments = 12, Rings = 6 },
            sleeve, Vector3.Zero);
        SceneColorUtility.AddMesh(elbow, "Forearm", new CapsuleMesh { Radius = 0.058f, Height = 0.33f, RadialSegments = 12, Rings = 4 },
            forearm, new Vector3(0f, -0.135f, 0f));

        var wrist = new Node3D { Name = "Wrist", Position = new Vector3(0f, -0.27f, 0f) };
        elbow.AddChild(wrist);
        // The hand is modelled small and scaled up to adult size; props stay on the wrist at their own size.
        var hand = new Node3D { Name = "Hand", Scale = Vector3.One * 1.2f };
        wrist.AddChild(hand);
        var (fingers, thumb) = BuildHand(hand, side, skin);

        var socket = new Node3D { Name = "PropSocket", Position = new Vector3(0f, -0.07f, 0.024f) };
        wrist.AddChild(socket);
        return new ArmRig { Shoulder = shoulder, Elbow = elbow, Wrist = wrist, Fingers = fingers, Thumb = thumb, PropSocket = socket, Side = side };
    }

    /// <summary>
    /// A hand: palm (thin across, facing the body), four two-knuckle-length fingers in a row from index (front) to
    /// little finger (back), and a thumb on the front edge. Fingers pivot at the knuckles so they curl into a fist.
    /// </summary>
    private static (Node3D[] Fingers, Node3D Thumb) BuildHand(Node3D wrist, float side, Material skin)
    {
        SceneColorUtility.AddMesh(wrist, "Palm", new SphereMesh { Radius = 0.046f, Height = 0.092f, RadialSegments = 14, Rings = 8 },
            skin, new Vector3(0f, -0.04f, 0f), scale: new Vector3(0.48f, 1.0f, 0.95f));

        var fingers = new Node3D[4];
        float[] z = [0.028f, 0.009f, -0.009f, -0.027f];
        float[] len = [0.056f, 0.062f, 0.058f, 0.046f];
        for (var i = 0; i < 4; i++)
        {
            var knuckle = new Node3D { Name = $"Finger{i}", Position = new Vector3(0f, -0.078f, z[i]) };
            wrist.AddChild(knuckle);
            SceneColorUtility.AddMesh(knuckle, "Mesh", new CapsuleMesh { Radius = 0.0105f, Height = len[i], RadialSegments = 8, Rings = 2 },
                skin, new Vector3(0f, -len[i] / 2f + 0.006f, 0f), castShadow: false);
            fingers[i] = knuckle;
        }

        var thumb = new Node3D { Name = "Thumb", Position = new Vector3(-side * 0.01f, -0.028f, 0.038f) };
        wrist.AddChild(thumb);
        SceneColorUtility.AddMesh(thumb, "Mesh", new CapsuleMesh { Radius = 0.012f, Height = 0.052f, RadialSegments = 8, Rings = 2 },
            skin, new Vector3(0f, -0.02f, 0f), castShadow: false);
        return (fingers, thumb);
    }

    /// <summary>Thigh, knee, shin and ankle, ending in a foot or shoe whose sole meets the ground.</summary>
    /// <summary>Height of the body pivot (just above the hip joints) for legs of the given length; 1 is an adult.</summary>
    public static float HipHeight(float legLength) => 0.055f + 0.825f * legLength;

    public static LegRig BuildLeg(Node3D bodyPivot, float side, Material thigh, Material shin, Material skin, Footwear footwear, Color shoeColor,
        float legLength = 1f)
    {
        var name = side < 0f ? "Left" : "Right";
        var k = legLength;
        var hip = new Node3D { Name = $"{name}Leg", Position = new Vector3(side * 0.135f, 0.02f, 0f) };
        bodyPivot.AddChild(hip);
        SceneColorUtility.AddMesh(hip, "Thigh", new CapsuleMesh { Radius = 0.095f, Height = 0.5f * k + 0.02f, RadialSegments = 12, Rings = 4 },
            thigh, new Vector3(0f, -0.21f * k, 0f));

        var knee = new Node3D { Name = "Knee", Position = new Vector3(0f, -0.43f * k, 0f) };
        hip.AddChild(knee);
        SceneColorUtility.AddMesh(knee, "KneeJoint", new SphereMesh { Radius = 0.08f, Height = 0.16f, RadialSegments = 12, Rings = 6 },
            shin, Vector3.Zero);
        SceneColorUtility.AddMesh(knee, "Shin", new CapsuleMesh { Radius = 0.072f, Height = 0.44f * k + 0.02f, RadialSegments = 12, Rings = 4 },
            shin, new Vector3(0f, -0.19f * k, 0f));

        var ankle = new Node3D { Name = "Ankle", Position = new Vector3(0f, -0.395f * k, 0f) };
        knee.AddChild(ankle);
        BuildFoot(ankle, footwear, skin, shoeColor);
        return new LegRig { Hip = hip, Knee = knee, Ankle = ankle };
    }

    private static void BuildFoot(Node3D ankle, Footwear footwear, Material skin, Color shoeColor)
    {
        void BareFoot() => SceneColorUtility.AddMesh(ankle, "Foot", new SphereMesh { Radius = 0.05f, Height = 0.1f, RadialSegments = 14, Rings = 8 },
            skin, new Vector3(0f, -0.032f, 0.05f), scale: new Vector3(0.95f, 0.55f, 2.1f));

        switch (footwear)
        {
            case Footwear.Barefoot:
                BareFoot();
                break;

            case Footwear.Chappal:
            {
                BareFoot();
                var sole = SceneColorUtility.CreatePbrMaterial(shoeColor, 0.75f, 0f);
                SceneColorUtility.AddMesh(ankle, "ChappalSole", new BoxMesh { Size = new Vector3(0.1f, 0.016f, 0.235f) }, sole,
                    new Vector3(0f, -0.057f, 0.048f));
                // V-strap from between the toes to both sides of the foot.
                foreach (var sx in new[] { -1f, 1f })
                    SceneColorUtility.AddMesh(ankle, $"ChappalStrap_{sx}", new BoxMesh { Size = new Vector3(0.012f, 0.012f, 0.09f) }, sole,
                        new Vector3(sx * 0.022f, -0.02f, 0.085f), new Vector3(0f, sx * 28f, 0f), castShadow: false);
                break;
            }

            case Footwear.Jutti:
            {
                // Embroidered slip-on with a turned-up pointed toe.
                var jutti = SceneColorUtility.CreatePbrMaterial(shoeColor, 0.35f, 0.5f, shoeColor, 0.15f);
                SceneColorUtility.AddMesh(ankle, "Jutti", new SphereMesh { Radius = 0.055f, Height = 0.11f, RadialSegments = 14, Rings = 8 },
                    jutti, new Vector3(0f, -0.03f, 0.05f), scale: new Vector3(0.95f, 0.58f, 2.05f));
                SceneColorUtility.AddMesh(ankle, "JuttiToe", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.022f, Height = 0.06f, RadialSegments = 8 },
                    jutti, new Vector3(0f, -0.022f, 0.17f), new Vector3(68f, 0f, 0f), castShadow: false);
                SceneColorUtility.AddMesh(ankle, "JuttiSole", new BoxMesh { Size = new Vector3(0.1f, 0.012f, 0.22f) },
                    SceneColorUtility.CreatePbrMaterial(new Color(0.25f, 0.15f, 0.08f), 0.8f, 0f), new Vector3(0f, -0.059f, 0.05f));
                break;
            }

            case Footwear.Sneaker:
            {
                var upper = SceneColorUtility.CreatePbrMaterial(shoeColor, 0.55f, 0f);
                SceneColorUtility.AddMesh(ankle, "Sneaker", new SphereMesh { Radius = 0.06f, Height = 0.12f, RadialSegments = 14, Rings = 8 },
                    upper, new Vector3(0f, -0.022f, 0.045f), scale: new Vector3(0.95f, 0.75f, 1.95f));
                SceneColorUtility.AddMesh(ankle, "SneakerSole", new BoxMesh { Size = new Vector3(0.112f, 0.026f, 0.245f) },
                    SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.95f, 0.93f), 0.7f, 0f), new Vector3(0f, -0.054f, 0.045f));
                SceneColorUtility.AddMesh(ankle, "SneakerStripe", new BoxMesh { Size = new Vector3(0.116f, 0.012f, 0.08f) },
                    SceneColorUtility.CreatePbrMaterial(shoeColor.Darkened(0.4f), 0.5f, 0f), new Vector3(0f, -0.018f, 0.03f), new Vector3(-25f, 0f, 0f), castShadow: false);
                break;
            }
        }
    }
}
