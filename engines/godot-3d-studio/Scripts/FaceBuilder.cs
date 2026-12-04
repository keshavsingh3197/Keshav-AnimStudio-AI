using Godot;

namespace AnimStudio.Godot3D;

/// <summary>Hair cut for the procedural heads, read from the role and the [CAST] look text.</summary>
internal enum HairStyle { Short, Curly, Bald, Spiky, Bun, Braid, Jata, Covered }

/// <summary>
/// What the face is doing this frame. Lids: 0 is relaxed-open, 1 shut, negative is wide-eyed. Brows: positive raises.
/// Smile runs from -1 (frown) to 1 (grin). Jaw is the opening in radians. Wide is the mouth shape for the current
/// syllable, from round ("oo") at 0 to wide ("ee") at 1. Eye angles are in radians relative to the head.
/// </summary>
internal struct FaceExpression
{
    public float LidClose, Squint, BrowRaise, BrowInner, BrowAsym, Smile, SmileAsym, Jaw, Wide, EyeYaw, EyePitch;

    public static FaceExpression Neutral => new() { LidClose = 0.05f, Smile = 0.12f, Wide = 0.5f };

    public static FaceExpression Lerp(in FaceExpression a, in FaceExpression b, float w) => new()
    {
        LidClose = Mathf.Lerp(a.LidClose, b.LidClose, w), Squint = Mathf.Lerp(a.Squint, b.Squint, w),
        BrowRaise = Mathf.Lerp(a.BrowRaise, b.BrowRaise, w), BrowInner = Mathf.Lerp(a.BrowInner, b.BrowInner, w),
        BrowAsym = Mathf.Lerp(a.BrowAsym, b.BrowAsym, w), Smile = Mathf.Lerp(a.Smile, b.Smile, w),
        SmileAsym = Mathf.Lerp(a.SmileAsym, b.SmileAsym, w), Jaw = Mathf.Lerp(a.Jaw, b.Jaw, w),
        Wide = Mathf.Lerp(a.Wide, b.Wide, w), EyeYaw = Mathf.Lerp(a.EyeYaw, b.EyeYaw, w),
        EyePitch = Mathf.Lerp(a.EyePitch, b.EyePitch, w)
    };
}

/// <summary>The moving parts of a face: eyes that look around, real eyelids, brows, cheeks, lips and jaw.</summary>
internal sealed class FaceRig
{
    private const float BrowBaseY = 0.118f;
    private const float CheekBaseY = -0.025f;

    public required Node3D Jaw { get; init; }
    public required Node3D EyeL { get; init; }
    public required Node3D EyeR { get; init; }
    public required Node3D UpperLidL { get; init; }
    public required Node3D UpperLidR { get; init; }
    public required Node3D LowerLidL { get; init; }
    public required Node3D LowerLidR { get; init; }
    public required Node3D BrowL { get; init; }
    public required Node3D BrowR { get; init; }
    public required Node3D CheekL { get; init; }
    public required Node3D CheekR { get; init; }
    public required Node3D UpperLip { get; init; }
    public required Node3D LowerLip { get; init; }
    public required Node3D UpperLipL { get; init; }
    public required Node3D UpperLipR { get; init; }
    public required Node3D LowerLipL { get; init; }
    public required Node3D LowerLipR { get; init; }

    public void Apply(in FaceExpression e)
    {
        var yaw = Math.Clamp(e.EyeYaw, -0.45f, 0.45f);
        var pitch = Math.Clamp(e.EyePitch, -0.3f, 0.3f);
        EyeL.Rotation = new Vector3(pitch, yaw, 0f);
        EyeR.Rotation = new Vector3(pitch, yaw, 0f);

        // Upper lids ride down a little when looking down, like real lids do.
        var close = e.LidClose + MathF.Max(0f, pitch) * 0.8f;
        var upper = close >= 0f
            ? Mathf.Lerp(-30f, 88f, MathF.Min(close, 1f))
            : -30f + MathF.Max(close, -1f) * 24f;
        UpperLidL.RotationDegrees = new Vector3(upper, 0f, 0f);
        UpperLidR.RotationDegrees = new Vector3(upper, 0f, 0f);
        var lower = Mathf.Lerp(38f, 14f, Math.Clamp(e.Squint, 0f, 1f));
        LowerLidL.RotationDegrees = new Vector3(lower, 0f, 180f);
        LowerLidR.RotationDegrees = new Vector3(lower, 0f, 180f);

        BrowL.Position = new Vector3(BrowL.Position.X, BrowBaseY + 0.022f * (e.BrowRaise + e.BrowAsym), BrowL.Position.Z);
        BrowR.Position = new Vector3(BrowR.Position.X, BrowBaseY + 0.022f * (e.BrowRaise - e.BrowAsym), BrowR.Position.Z);
        BrowL.Rotation = new Vector3(0f, 0f, e.BrowInner * 0.32f);
        BrowR.Rotation = new Vector3(0f, 0f, -e.BrowInner * 0.32f);

        var lift = MathF.Max(0f, e.Smile);
        CheekL.Position = new Vector3(CheekL.Position.X, CheekBaseY + 0.012f * lift, 0.158f + 0.006f * lift);
        CheekR.Position = new Vector3(CheekR.Position.X, CheekBaseY + 0.012f * lift, 0.158f + 0.006f * lift);

        // Smile turns the outer half of each lip up, a frown turns it down; a smirk favours the right side.
        var curveR = (e.Smile + e.SmileAsym * 0.6f) * 0.34f;
        var curveL = (e.Smile - e.SmileAsym * 0.6f) * 0.34f;
        UpperLipR.Rotation = new Vector3(0f, 0f, curveR);
        UpperLipL.Rotation = new Vector3(0f, 0f, -curveL);
        LowerLipR.Rotation = new Vector3(0f, 0f, curveR * 0.8f);
        LowerLipL.Rotation = new Vector3(0f, 0f, -curveL * 0.8f);

        var wide = Mathf.Lerp(0.8f, 1.1f, Math.Clamp(e.Wide, 0f, 1f)) + lift * 0.08f;
        var pucker = (1f - Math.Clamp(e.Wide, 0f, 1f)) * 0.008f;
        UpperLip.Scale = new Vector3(wide, 1f, 1f);
        LowerLip.Scale = new Vector3(wide, 1f, 1f);
        UpperLip.Position = new Vector3(0f, -0.058f, 0.226f + pucker);
        LowerLip.Position = new Vector3(0f, -0.016f, 0.061f + pucker);

        Jaw.Rotation = new Vector3(Math.Clamp(e.Jaw, 0f, 0.55f), 0f, 0f);
    }
}

/// <summary>
/// Builds the procedural head's face: eyeballs with iris, pupil and a catchlight; hemisphere eyelids that blink and
/// show mood; brows, cheeks, nose with nostril wings, shaped ears, two-part lips with teeth; then hair (short side
/// parting, curly, bald with a fringe, spiky, bun, plait, sage's jata) and moustache or beard from the look text.
/// </summary>
internal static class FaceBuilder
{
    public static HairStyle ResolveHair(string look, string role, bool isWoman, bool turban)
    {
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));
        if (role.Equals("SageRishi", StringComparison.OrdinalIgnoreCase)) return HairStyle.Jata;
        if (turban) return HairStyle.Covered;
        if (Has("bald", "ganja", "takla", "गंजा", "टकला")) return HairStyle.Bald;
        if (Has("curly", "ghungrale", "घुंघराले", "afro")) return HairStyle.Curly;
        if (Has("spiky", "spikes", "punk", "khade baal")) return HairStyle.Spiky;
        if (isWoman) return Has("bun", "juda", "जूड़ा") ? HairStyle.Bun : HairStyle.Braid;
        return HairStyle.Short;
    }

    public static Color ResolveHairColor(string look, string role)
    {
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));
        if (role.Equals("SageRishi", StringComparison.OrdinalIgnoreCase)
            || Has("old", "grey", "gray", "white hair", "buddha", "budha", "dada", "dadi", "nana", "nani", "बूढ़ा", "दादा", "दादी", "बुज़ुर्ग"))
            return new Color(0.66f, 0.64f, 0.62f);
        if (Has("brown hair", "bhure")) return new Color(0.26f, 0.15f, 0.08f);
        if (Has("red hair", "ginger")) return new Color(0.5f, 0.18f, 0.08f);
        return new Color(0.075f, 0.058f, 0.052f);
    }

    public static FaceRig Build(Node3D head, Material skin, Color skinTone, CostumeSpec costume, string look, string role, bool isWoman,
        Color? hairOverride = null)
    {
        var lipColor = skinTone.Lerp(new Color(0.6f, 0.3f, 0.3f), 0.32f);
        var lipMat = SceneColorUtility.CreatePbrMaterial(lipColor, 0.42f, 0f);
        var lidMat = SceneColorUtility.CreatePbrMaterial(skinTone.Darkened(0.1f), 0.5f, 0f);
        var innerEarMat = SceneColorUtility.CreatePbrMaterial(skinTone.Darkened(0.28f), 0.55f, 0f);
        var hairColor = hairOverride ?? ResolveHairColor(look, role);
        var hairStyle = ResolveHair(look, role, isWoman, costume.Turban);
        var hairMat = HairMaterial(hairColor, HairStyle.Covered);
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));

        // Skull: slightly taller than wide, with a chin on the jaw and soft cheeks, so it isn't a ball.
        SceneColorUtility.AddMesh(head, "HeadSphere",
            new SphereMesh { Radius = 0.25f, Height = 0.5f, RadialSegments = 32, Rings = 18 },
            skin, new Vector3(0f, 0.04f, 0f), scale: new Vector3(0.96f, 1.06f, 0.98f));

        var cheekMesh = new SphereMesh { Radius = 0.058f, Height = 0.116f, RadialSegments = 16, Rings = 8 };
        var cheekL = SceneColorUtility.AddMesh(head, "CheekL", cheekMesh, skin, new Vector3(-0.115f, -0.025f, 0.165f), castShadow: false);
        var cheekR = SceneColorUtility.AddMesh(head, "CheekR", cheekMesh, skin, new Vector3(0.115f, -0.025f, 0.165f), castShadow: false);

        // Eyes: a socket node holds the lids; the eyeball pivot inside it turns to look.
        var whiteMat = SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.93f, 0.9f), 0.12f, 0f);
        var irisColor = Has("blue eyes") ? new Color(0.22f, 0.42f, 0.62f)
            : Has("green eyes") ? new Color(0.25f, 0.45f, 0.25f)
            : new Color(0.27f, 0.15f, 0.07f);
        var irisMat = SceneColorUtility.CreatePbrMaterial(irisColor, 0.2f, 0f);
        var pupilMat = SceneColorUtility.CreatePbrMaterial(new Color(0.02f, 0.02f, 0.025f), 0.1f, 0f);
        var glintMat = SceneColorUtility.CreatePbrMaterial(Colors.White, 0.1f, 0f, Colors.White, 1.4f, unshaded: true);
        var lidMesh = new SphereMesh { Radius = 0.0455f, Height = 0.091f, IsHemisphere = true, RadialSegments = 20, Rings = 8 };

        (Node3D Eye, Node3D Upper, Node3D Lower) BuildEye(string side, float x)
        {
            var socket = new Node3D { Name = $"{side}EyeSocket", Position = new Vector3(x, 0.055f, 0.2f) };
            head.AddChild(socket);
            var eye = new Node3D { Name = $"{side}Eye" };
            socket.AddChild(eye);
            SceneColorUtility.AddMesh(eye, "White", new SphereMesh { Radius = 0.042f, Height = 0.084f, RadialSegments = 20, Rings = 10 },
                whiteMat, Vector3.Zero, castShadow: false);
            SceneColorUtility.AddMesh(eye, "Iris", new SphereMesh { Radius = 0.021f, Height = 0.042f }, irisMat,
                new Vector3(0f, 0f, 0.036f), scale: new Vector3(1f, 1f, 0.35f), castShadow: false);
            SceneColorUtility.AddMesh(eye, "Pupil", new SphereMesh { Radius = 0.0095f, Height = 0.019f }, pupilMat,
                new Vector3(0f, 0f, 0.0405f), scale: new Vector3(1f, 1f, 0.3f), castShadow: false);
            SceneColorUtility.AddMesh(eye, "Catchlight", new SphereMesh { Radius = 0.004f, Height = 0.008f }, glintMat,
                new Vector3(0.007f, 0.008f, 0.0425f), castShadow: false);
            var upper = SceneColorUtility.AddMesh(socket, "UpperLid", lidMesh, lidMat, Vector3.Zero, new Vector3(-30f, 0f, 0f), castShadow: false);
            var lower = SceneColorUtility.AddMesh(socket, "LowerLid", lidMesh, skin, Vector3.Zero, new Vector3(38f, 0f, 180f), castShadow: false);
            return (eye, upper, lower);
        }

        var (eyeL, upL, loL) = BuildEye("Left", -0.085f);
        var (eyeR, upR, loR) = BuildEye("Right", 0.085f);

        // Brows: a pivot each, so they can lift and tilt at the inner end.
        var browMat = SurfaceTextures.Create(Surface.Hair, hairColor.Lightened(0.03f), 0.6f, 0f, worldSpace: false);
        var browMesh = new CapsuleMesh { Radius = 0.0115f, Height = 0.088f, RadialSegments = 10, Rings = 3 };
        Node3D Brow(string side, float x)
        {
            var pivot = new Node3D { Name = $"{side}Brow", Position = new Vector3(x, 0.118f, 0.226f) };
            head.AddChild(pivot);
            SceneColorUtility.AddMesh(pivot, "Mesh", browMesh, browMat, Vector3.Zero, new Vector3(0f, 0f, 90f),
                scale: new Vector3(1f, 1f, 0.7f), castShadow: false);
            return pivot;
        }
        var browL = Brow("Left", -0.087f);
        var browR = Brow("Right", 0.087f);

        // Nose: bridge, rounded tip and nostril wings.
        SceneColorUtility.AddMesh(head, "NoseBridge", new CapsuleMesh { Radius = 0.02f, Height = 0.085f }, skin,
            new Vector3(0f, 0.035f, 0.232f), new Vector3(-18f, 0f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(head, "NoseTip", new SphereMesh { Radius = 0.03f, Height = 0.06f }, skin,
            new Vector3(0f, -0.008f, 0.258f), scale: new Vector3(1f, 0.85f, 0.95f), castShadow: false);
        foreach (var sx in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(head, $"NostrilWing_{sx}", new SphereMesh { Radius = 0.019f, Height = 0.038f }, skin,
                new Vector3(sx * 0.026f, -0.018f, 0.243f), castShadow: false);

        // Ears: a flat oval rim with a darker hollow and a lobe, flaring back from the head.
        foreach (var sx in new[] { -1f, 1f })
        {
            var ear = new Node3D { Name = $"Ear_{sx}", Position = new Vector3(sx * 0.243f, 0.035f, -0.005f), RotationDegrees = new Vector3(0f, -sx * 18f, 0f) };
            head.AddChild(ear);
            SceneColorUtility.AddMesh(ear, "Rim", new SphereMesh { Radius = 0.062f, Height = 0.124f }, skin,
                Vector3.Zero, scale: new Vector3(0.3f, 1f, 0.68f));
            SceneColorUtility.AddMesh(ear, "Hollow", new SphereMesh { Radius = 0.036f, Height = 0.072f }, innerEarMat,
                new Vector3(sx * 0.011f, -0.004f, 0.004f), scale: new Vector3(0.22f, 0.75f, 0.55f), castShadow: false);
            SceneColorUtility.AddMesh(ear, "Lobe", new SphereMesh { Radius = 0.02f, Height = 0.04f }, skin,
                new Vector3(0f, -0.05f, 0.008f), scale: new Vector3(0.7f, 1f, 1f), castShadow: false);
        }

        // Mouth: upper lip and teeth on the skull, lower lip, teeth, mouth and chin on the hinged jaw.
        var teethMat = SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.93f, 0.86f), 0.3f, 0f);
        var lipHalf = new CapsuleMesh { Radius = 0.0095f, Height = 0.054f, RadialSegments = 10, Rings = 3 };
        (Node3D Lip, Node3D L, Node3D R) Lip(Node3D parent, string name, Vector3 pos, float thickness)
        {
            var lip = new Node3D { Name = name, Position = pos };
            parent.AddChild(lip);
            var l = new Node3D { Name = "L" };
            var r = new Node3D { Name = "R" };
            lip.AddChild(l);
            lip.AddChild(r);
            SceneColorUtility.AddMesh(l, "Mesh", lipHalf, lipMat, new Vector3(-0.023f, 0f, 0f), new Vector3(0f, 0f, 90f),
                scale: new Vector3(thickness, 1f, 1f), castShadow: false);
            SceneColorUtility.AddMesh(r, "Mesh", lipHalf, lipMat, new Vector3(0.023f, 0f, 0f), new Vector3(0f, 0f, 90f),
                scale: new Vector3(thickness, 1f, 1f), castShadow: false);
            return (lip, l, r);
        }

        var (upperLip, upperL, upperR) = Lip(head, "UpperLip", new Vector3(0f, -0.058f, 0.226f), 0.9f);
        SceneColorUtility.AddMesh(head, "UpperTeeth", new BoxMesh { Size = new Vector3(0.056f, 0.016f, 0.012f) }, teethMat,
            new Vector3(0f, -0.07f, 0.221f), castShadow: false);

        var jaw = new Node3D { Name = "JawPivot", Position = new Vector3(0f, -0.068f, 0.165f) };
        head.AddChild(jaw);
        SceneColorUtility.AddMesh(jaw, "MouthCavity", new SphereMesh { Radius = 0.045f, Height = 0.09f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.22f, 0.05f, 0.06f), 0.5f, 0f),
            new Vector3(0f, -0.004f, 0.045f), scale: new Vector3(1.1f, 0.7f, 0.6f), castShadow: false);
        SceneColorUtility.AddMesh(jaw, "LowerTeeth", new BoxMesh { Size = new Vector3(0.05f, 0.012f, 0.01f) }, teethMat,
            new Vector3(0f, -0.006f, 0.056f), castShadow: false);
        var (lowerLip, lowerL, lowerR) = Lip(jaw, "LowerLip", new Vector3(0f, -0.016f, 0.061f), 1.1f);
        SceneColorUtility.AddMesh(jaw, "Chin", new SphereMesh { Radius = 0.065f, Height = 0.13f }, skin,
            new Vector3(0f, -0.065f, 0f), scale: new Vector3(1.25f, 0.85f, 0.85f));

        BuildHair(head, hairMat, HairMaterial(hairColor, hairStyle), hairStyle, hairColor);
        BuildFacialHair(head, jaw, upperL, upperR, hairMat, costume, look, role);

        return new FaceRig
        {
            Jaw = jaw, EyeL = eyeL, EyeR = eyeR, UpperLidL = upL, UpperLidR = upR, LowerLidL = loL, LowerLidR = loR,
            BrowL = browL, BrowR = browR, CheekL = cheekL, CheekR = cheekR, UpperLip = upperLip, LowerLip = lowerLip,
            UpperLipL = upperL, UpperLipR = upperR, LowerLipL = lowerL, LowerLipR = lowerR
        };
    }

    /// <summary>
    /// Hair shader: strands that radiate from the crown, a darker underside, and for the scalp cap a hairline cut by
    /// height round the head (forehead, above the ears, nape), so hair meets skin cleanly instead of wherever two
    /// near-identical spheres happen to intersect. A pure function of the mesh, so identical in every render chunk.
    /// </summary>
    private const string HairShaderCode = """
        shader_type spatial;
        render_mode cull_disabled;
        uniform vec3 hair_color : source_color;
        uniform float cut = 0.0;
        uniform float front_line = 0.5;
        uniform float side_line = 0.2;
        uniform float back_line = -0.45;
        uniform float top_line = 2.0;
        uniform float shine = 0.45;
        varying vec3 dir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void vertex() { dir = VERTEX; }
        void fragment() {
            vec3 d = normalize(dir);
            float az = atan(d.x, d.z);
            float front = smoothstep(-0.1, 0.85, d.z);
            float line = mix(mix(back_line, side_line, smoothstep(-0.9, 0.1, d.z)), front_line, front);
            float edge = (vnoise(vec2(az * 18.0, d.y * 6.0)) - 0.5) * 0.07;
            if (cut > 0.5 && (d.y < line + edge || d.y > top_line + edge)) discard;
            float strands = vnoise(vec2(az * 95.0, d.y * 2.5)) * 0.6 + vnoise(vec2(az * 24.0, d.y * 1.2)) * 0.4;
            vec3 col = hair_color * (0.65 + 0.6 * strands);
            if (!FRONT_FACING) col *= 0.3;
            ALBEDO = col;
            ROUGHNESS = 0.4 + 0.15 * strands;
            SPECULAR = shine;
        }
        """;

    private static Shader? _hairShader;

    /// <summary>Hair material; <paramref name="scalpCut"/> picks the scalp cap's hairline (Covered = no cut, for curls, buns and beards).</summary>
    private static ShaderMaterial HairMaterial(Color color, HairStyle scalpCut, float shine = 0.45f)
    {
        _hairShader ??= new Shader { Code = HairShaderCode };
        var mat = new ShaderMaterial { Shader = _hairShader };
        mat.SetShaderParameter("hair_color", color);
        var (cut, front, side, back, top) = scalpCut switch
        {
            HairStyle.Bald => (1f, 2f, 0.0f, -0.45f, 0.28f),
            HairStyle.Bun or HairStyle.Braid => (1f, 0.52f, -0.35f, -0.62f, 2f),
            HairStyle.Curly => (1f, 0.46f, 0.18f, -0.5f, 2f),
            HairStyle.Covered => (0f, 0f, 0f, 0f, 2f),
            _ => (1f, 0.5f, 0.2f, -0.45f, 2f)
        };
        mat.SetShaderParameter("cut", cut);
        mat.SetShaderParameter("front_line", front);
        mat.SetShaderParameter("side_line", side);
        mat.SetShaderParameter("back_line", back);
        mat.SetShaderParameter("top_line", top);
        mat.SetShaderParameter("shine", shine);
        return mat;
    }

    private static void BuildHair(Node3D head, Material tufts, Material scalp, HairStyle style, Color color)
    {
        // The scalp cap follows the skull a little proud of it; the shader cuts the hairline.
        void Cap(float grow = 1.065f) => SceneColorUtility.AddMesh(head, "HairCap",
            new SphereMesh { Radius = 0.25f, Height = 0.5f, RadialSegments = 32, Rings = 18 }, scalp,
            new Vector3(0f, 0.04f, -0.004f), scale: new Vector3(0.96f, 1.06f, 0.98f) * grow);
        void Sideburns()
        {
            foreach (var sx in new[] { -1f, 1f })
                SceneColorUtility.AddMesh(head, $"Sideburn_{sx}", new SphereMesh { Radius = 0.03f, Height = 0.06f, RadialSegments = 10, Rings = 6 }, tufts,
                    new Vector3(sx * 0.226f, 0.045f, 0.045f), scale: new Vector3(0.4f, 1.05f, 0.65f), castShadow: false);
        }

        switch (style)
        {
            case HairStyle.Short or HairStyle.Jata:
                Cap();
                Sideburns();
                if (style == HairStyle.Jata)
                    SceneColorUtility.AddMesh(head, "JataBun", new SphereMesh { Radius = 0.11f, Height = 0.2f }, tufts, new Vector3(0f, 0.3f, -0.02f));
                break;

            case HairStyle.Curly:
                Cap(1.08f);
                Sideburns();
                // Small tight curls sunk into the cap so they read as texture, not as separate balls.
                // Same hairline rule as the cap's shader (curly: forehead 0.46, ears 0.18, nape -0.5).
                var curlMat = HairMaterial(color, HairStyle.Covered, shine: 0.15f);
                var curlMesh = new SphereMesh { Radius = 0.027f, Height = 0.054f, RadialSegments = 8, Rings = 5 };
                foreach (var dir in DomePoints(150, 1f))
                {
                    var front = Mathf.SmoothStep(-0.1f, 0.85f, dir.Z);
                    var line = Mathf.Lerp(Mathf.Lerp(-0.5f, 0.18f, Mathf.SmoothStep(-0.9f, 0.1f, dir.Z)), 0.46f, front);
                    if (dir.Y < line + 0.06f) continue;
                    SceneColorUtility.AddMesh(head, "Curl", curlMesh, curlMat,
                        new Vector3(0f, 0.04f, -0.004f) + dir * new Vector3(0.252f, 0.278f, 0.252f), castShadow: false);
                }
                break;

            case HairStyle.Spiky:
                Cap();
                Sideburns();
                foreach (var dir in DomePoints(14))
                {
                    if (dir.Y < 0.45f) continue;
                    var spike = SceneColorUtility.AddMesh(head, "Spike",
                        new CylinderMesh { TopRadius = 0f, BottomRadius = 0.04f, Height = 0.11f, RadialSegments = 8 }, tufts,
                        new Vector3(0f, 0.04f, -0.004f) + dir * new Vector3(0.25f, 0.28f, 0.25f));
                    spike.Basis = new Basis(new Quaternion(Vector3.Up, (dir + new Vector3(0f, 0.3f, -0.3f)).Normalized()));
                }
                break;

            case HairStyle.Bald:
                Cap(1.05f);
                break;

            case HairStyle.Bun or HairStyle.Braid:
                Cap(1.075f);
                if (style == HairStyle.Bun)
                {
                    SceneColorUtility.AddMesh(head, "HairBun", new SphereMesh { Radius = 0.11f, Height = 0.2f }, tufts, new Vector3(0f, 0.06f, -0.27f));
                }
                else
                {
                    for (var i = 0; i < 7; i++)
                    {
                        var r = Mathf.Lerp(0.058f, 0.034f, i / 6f);
                        SceneColorUtility.AddMesh(head, "Plait", new SphereMesh { Radius = r, Height = r * 2f, RadialSegments = 12, Rings = 6 }, tufts,
                            new Vector3(0f, -0.06f - i * 0.075f, -0.25f - MathF.Min(i, 2) * 0.022f), scale: new Vector3(1f, 1.25f, 0.9f));
                    }
                    SceneColorUtility.AddMesh(head, "PlaitTie", new SphereMesh { Radius = 0.026f, Height = 0.052f },
                        SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.15f, 0.2f), 0.5f, 0f), new Vector3(0f, -0.6f, -0.3f));
                }
                break;

            case HairStyle.Covered:
                Sideburns();
                break;
        }
    }

    private static void BuildFacialHair(Node3D head, Node3D jaw, Node3D upperLipL, Node3D upperLipR, Material hair,
        CostumeSpec costume, string look, string role)
    {
        bool Has(params string[] words) => words.Any(w => look.Contains(w, StringComparison.OrdinalIgnoreCase));
        var sage = role.Equals("SageRishi", StringComparison.OrdinalIgnoreCase);

        if (costume.Moustache || sage)
        {
            // Rides on the upper lip, so it follows the smile.
            var handlebar = Has("handlebar", "rajput", "taav", "ताव", "curled", "twirl");
            foreach (var (half, sx) in new[] { (upperLipL, -1f), (upperLipR, 1f) })
            {
                SceneColorUtility.AddMesh(half, "Moustache", new CapsuleMesh { Radius = 0.017f, Height = 0.08f }, hair,
                    new Vector3(sx * 0.028f, 0.016f, 0.008f), new Vector3(0f, 0f, sx * -76f), castShadow: false);
                if (handlebar)
                    SceneColorUtility.AddMesh(half, "MoustacheCurl", new CapsuleMesh { Radius = 0.011f, Height = 0.045f }, hair,
                        new Vector3(sx * 0.068f, 0.022f, 0.0f), new Vector3(0f, 0f, sx * 20f), castShadow: false);
            }
        }

        if (sage)
        {
            SceneColorUtility.AddMesh(jaw, "RishiBeard", new CylinderMesh { TopRadius = 0.12f, BottomRadius = 0.01f, Height = 0.28f }, hair,
                new Vector3(0f, -0.13f, -0.02f));
        }
        else if (Has("beard", "daadhi", "dadhi", "दाढ़ी", "bearded"))
        {
            SceneColorUtility.AddMesh(jaw, "ChinBeard", new SphereMesh { Radius = 0.075f, Height = 0.15f }, hair,
                new Vector3(0f, -0.085f, 0f), scale: new Vector3(1.35f, 0.9f, 0.95f));
            foreach (var sx in new[] { -1f, 1f })
                SceneColorUtility.AddMesh(head, $"JawBeard_{sx}", new SphereMesh { Radius = 0.085f, Height = 0.17f }, hair,
                    new Vector3(sx * 0.155f, -0.085f, 0.1f), scale: new Vector3(0.7f, 1f, 1f));
        }
    }

    /// <summary>Evenly spread directions over the upper dome of the head (deterministic).</summary>
    private static IEnumerable<Vector3> DomePoints(int count, float span = 0.95f)
    {
        var golden = MathF.PI * (3f - MathF.Sqrt(5f));
        for (var i = 0; i < count; i++)
        {
            var y = 1f - (i + 0.5f) / count * span;
            var r = MathF.Sqrt(1f - y * y);
            var a = golden * i;
            yield return new Vector3(MathF.Cos(a) * r, y, MathF.Sin(a) * r);
        }
    }

    // ---- Expressions ----

    private static float Hash(int i, float seed)
    {
        var x = MathF.Sin(i * 12.9898f + seed * 78.233f) * 43758.547f;
        return x - MathF.Floor(x);
    }

    /// <summary>
    /// The face for this frame: mood from the emotion, comic beats from the action, syllable-by-syllable mouth shapes
    /// while speaking, natural blinks and small eye darts. <paramref name="weight"/> eases the line's expression in
    /// and out like the body does.
    /// </summary>
    public static FaceExpression ExpressionFor(string emo, string act, float t, float seed, bool speaking, float mouthOpen01,
        float weight, float eyeYaw, float eyePitch)
    {
        var mood = FaceExpression.Neutral;
        if (emo.Contains("ang") || emo.Contains("fury") || emo.Contains("stern"))
            mood = mood with { BrowInner = -1f, LidClose = 0.2f, Smile = -0.45f, Wide = 0.9f };
        else if (emo.Contains("sad") || emo.Contains("cry"))
            mood = mood with { BrowInner = 1f, LidClose = 0.35f, Smile = -0.75f, EyePitch = 0.15f };
        else if (emo.Contains("scared"))
            mood = mood with { LidClose = -0.9f, BrowRaise = 0.8f, BrowInner = 0.6f, Smile = -0.3f, Jaw = 0.12f };
        else if (emo.Contains("surpris") || emo.Contains("shock"))
            mood = mood with { LidClose = -0.9f, BrowRaise = 1f, Smile = -0.1f, Jaw = 0.15f };
        else if (emo.Contains("happy") || emo.Contains("laugh") || emo.Contains("excit"))
            mood = mood with { Smile = 0.85f, Squint = 0.35f, BrowRaise = 0.2f };
        else if (emo.Contains("confus"))
            mood = mood with { BrowAsym = 0.8f, Smile = -0.15f };
        else if (emo.Contains("smug") || emo.Contains("proud"))
            mood = mood with { Smile = 0.45f, SmileAsym = 0.5f, LidClose = 0.3f };

        // Comic beats override the mood for the length of the line.
        if (act.Contains("laugh"))
            mood = mood with { Smile = 1f, Squint = 0.75f, LidClose = 0.35f, BrowRaise = 0.3f, BrowInner = 0.2f, Jaw = 0.32f + 0.1f * MathF.Abs(MathF.Sin(t * 10f)) };
        else if (act.Contains("doubletake") || act.Contains("shock") || act.Contains("hit"))
            mood = mood with { LidClose = -1f, BrowRaise = 1f, Jaw = 0.28f, Smile = -0.05f };
        else if (act.Contains("deadpan") || act.Contains("stare"))
            mood = mood with { LidClose = 0.38f, Smile = -0.08f, BrowRaise = -0.1f, BrowInner = 0f, Squint = 0f };
        else if (act.Contains("slapforehead") || act.Contains("facepalm"))
            mood = mood with { LidClose = 0.85f, Smile = -0.5f, BrowInner = 0.8f };
        else if (act.Contains("think"))
            mood = mood with { BrowAsym = 0.6f, Smile = -0.1f, SmileAsym = -0.3f, EyePitch = -0.2f };
        else if (act.Contains("shrug"))
            mood = mood with { BrowRaise = 0.75f, Smile = -0.3f };
        else if (act.Contains("headshake"))
            mood = mood with { Smile = -0.4f, BrowInner = 0.3f };
        else if (act.Contains("celebrat"))
            mood = mood with { Smile = 1f, Squint = 0.4f, Jaw = 0.3f };

        var face = FaceExpression.Lerp(FaceExpression.Neutral, mood, weight);

        // Speech: jaw follows the voice, and each syllable gets its own mouth shape.
        if (speaking)
        {
            var syllable = (int)MathF.Floor(t * 7.5f);
            face.Jaw = MathF.Max(face.Jaw, Math.Clamp(mouthOpen01 * 0.5f + 0.04f, 0.03f, 0.48f));
            face.Wide = Mathf.Lerp(0.2f, 1f, Hash(syllable, seed));
        }

        // Eyes look where the head is pointed at, with a small dart every second or so.
        var dart = (int)MathF.Floor((t + seed * 3.1f) / 1.35f);
        face.EyeYaw = eyeYaw + (Hash(dart, seed + 1f) - 0.5f) * 0.12f;
        face.EyePitch += eyePitch + (Hash(dart, seed + 2f) - 0.5f) * 0.06f;

        // Blink roughly every 3–4 s, quick close and open; now and then a double blink.
        var cycle = 3.4f + Hash((int)MathF.Floor((t + seed) / 3.4f), seed) * 0.8f;
        var phase = ((t + seed * 1.7f) % cycle) / cycle;
        var blink = phase < 0.045f ? MathF.Sin(phase / 0.045f * MathF.PI)
            : phase is > 0.09f and < 0.135f && Hash((int)MathF.Floor((t + seed) / 3.4f), seed + 5f) > 0.75f
                ? MathF.Sin((phase - 0.09f) / 0.045f * MathF.PI)
                : 0f;
        face.LidClose = Mathf.Lerp(face.LidClose, 1f, blink);
        return face;
    }
}
