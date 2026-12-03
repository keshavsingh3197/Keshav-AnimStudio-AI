using Godot;

namespace AnimStudio.Godot3D;

/// <summary>Where a character is in a sleep gag: lying asleep (also while sleep-talking), twitching at a wake-up attempt, or bolting upright.</summary>
internal enum SleepState
{
    None = 0,
    Asleep = 1,
    Stirring = 2,
    WakingUp = 3
}

internal sealed class ArticulatedCharacterRig
{
    public string Name { get; }
    public string Slot { get; }
    public Node3D Root { get; }
    public Vector3 HomePos { get; set; }
    public float FacingYawRad { get; set; }

    /// <summary>Whole-body size from the costume (a giant is about 1.4x), applied to the root node.</summary>
    public float BodyScale { get; init; } = 1f;

    /// <summary>Blocking set by the director each frame: offset from the home mark, walking/running, and where to face.</summary>
    public Vector3 MarkOffset { get; set; }
    public bool IsWalking { get; set; }
    public bool IsRunning { get; set; }
    public float? LookYawRad { get; set; }

    /// <summary>World height of the head this frame, for the camera to aim at (lower while lying in bed).</summary>
    public float FocusY { get; private set; } = 1.42f;

    /// <summary>World position of the head this frame (bed position while lying), for close-ups.</summary>
    public Vector3 FocusPos { get; private set; }

    private Node3D? _bed;
    private Label3D? _snoreLabel;

    private readonly Node3D _bodyPivot;
    private readonly Node3D _headPivot;
    private readonly Node3D _jawPivot;
    private readonly Node3D _leftArm;
    private readonly Node3D _rightArm;
    private readonly Node3D _leftLeg;
    private readonly Node3D _rightLeg;
    private readonly Node3D _leftLid;
    private readonly Node3D _rightLid;
    private readonly Node3D _leftBrow;
    private readonly Node3D _rightBrow;
    private readonly Node3D _rightPropSocket;
    private readonly SpotLight3D? _speakerSpot;
    private string _activeProp = "none";

    public ArticulatedCharacterRig(
        string name,
        string slot,
        Node3D root,
        Node3D bodyPivot,
        Node3D headPivot,
        Node3D jawPivot,
        Node3D leftArm,
        Node3D rightArm,
        Node3D leftLeg,
        Node3D rightLeg,
        Node3D leftLid,
        Node3D rightLid,
        Node3D leftBrow,
        Node3D rightBrow,
        Node3D rightPropSocket,
        SpotLight3D? speakerSpot)
    {
        Name = name;
        Slot = slot;
        Root = root;
        _bodyPivot = bodyPivot;
        _headPivot = headPivot;
        _jawPivot = jawPivot;
        _leftArm = leftArm;
        _rightArm = rightArm;
        _leftLeg = leftLeg;
        _rightLeg = rightLeg;
        _leftLid = leftLid;
        _rightLid = rightLid;
        _leftBrow = leftBrow;
        _rightBrow = rightBrow;
        _rightPropSocket = rightPropSocket;
        _speakerSpot = speakerSpot;
    }

    public void UpdatePose(
        double timeSeconds,
        bool visible,
        bool isSpeaking,
        float mouthOpen01,
        string? action,
        string? emotion,
        string? propKind,
        float seedOffset,
        SleepState sleep = SleepState.None,
        bool showBed = false)
    {
        Root.Visible = visible;
        if (showBed) EnsureBed();
        if (_bed is not null) _bed.Visible = visible && showBed;
        if (_snoreLabel is not null) _snoreLabel.Visible = false;
        if (!visible)
        {
            FocusPos = HomePos;
            FocusY = 1.42f;
            return;
        }

        var t = (float)timeSeconds + seedOffset;
        if (sleep != SleepState.None)
        {
            EnsureHeldProp(null);
            ApplySleepPose(t, sleep, isSpeaking, mouthOpen01);
            return;
        }

        EnsureHeldProp(propKind);

        var act = IsWalking
            ? (IsRunning ? "running" : "walking")
            : (action ?? string.Empty).Trim().ToLowerInvariant();
        var emo = (emotion ?? string.Empty).Trim().ToLowerInvariant();

        // Natural breath & talking bounce
        var breath = MathF.Sin(t * 2.4f) * 0.022f;
        var speakBounce = isSpeaking ? MathF.Abs(MathF.Sin(t * 8.5f)) * (0.03f + mouthOpen01 * 0.045f) : 0f;
        var bodyBob = breath + speakBounce;

        var hipTiltX = 0f;
        var hipTiltZ = 0f;
        var yawTurn = 0f;
        var headNodX = isSpeaking ? MathF.Sin(t * 7.2f) * (0.07f + mouthOpen01 * 0.10f) : MathF.Sin(t * 1.4f) * 0.03f;
        var headTiltZ = isSpeaking ? MathF.Cos(t * 3.1f) * 0.06f : 0f;
        var headYawY = isSpeaking ? MathF.Sin(t * 2.1f) * 0.08f : -MathF.Sign(HomePos.X) * 0.12f;

        var leftArmX = -0.15f + MathF.Sin(t * 1.8f) * 0.06f;
        var leftArmZ = 0.22f;
        var rightArmX = -0.15f - MathF.Sin(t * 1.8f) * 0.06f;
        var rightArmZ = -0.22f;
        var leftLegX = 0f;
        var rightLegX = 0f;

        if (act.Contains("pray"))
        {
            leftArmX = -1.25f;
            rightArmX = -1.25f;
            leftArmZ = -0.32f;
            rightArmZ = 0.32f;
            headNodX = 0.16f + MathF.Sin(t * 2f) * 0.03f;
        }
        else if (act.Contains("walk") || act.Contains("run"))
        {
            var spd = act.Contains("run") ? 11f : 6.2f;
            var stride = act.Contains("run") ? 0.62f : 0.38f;
            leftLegX = MathF.Sin(t * spd) * stride;
            rightLegX = -leftLegX;
            rightArmX = leftLegX * 0.75f;
            leftArmX = -leftLegX * 0.75f;
            bodyBob += MathF.Abs(MathF.Cos(t * spd)) * 0.06f;
        }
        else if (act.Contains("danc") || act.Contains("jump"))
        {
            bodyBob += MathF.Abs(MathF.Sin(t * 6.5f)) * 0.18f;
            hipTiltZ = MathF.Sin(t * 3.25f) * 0.12f;
            leftArmX = -1.9f + MathF.Sin(t * 6.5f) * 0.35f;
            rightArmX = -1.9f - MathF.Sin(t * 6.5f) * 0.35f;
        }
        else if (act.Contains("laugh"))
        {
            bodyBob += MathF.Abs(MathF.Sin(t * 13f)) * 0.09f;
            headNodX = -0.22f + MathF.Sin(t * 14f) * 0.12f;
            leftArmX = -0.75f;
            rightArmX = -0.75f;
        }
        else if (act.Contains("point") || act.Contains("punch") || act.Contains("banging"))
        {
            rightArmX = -1.42f + (act.Contains("banging") || act.Contains("punch") ? MathF.Sin(t * 14f) * 0.38f : 0f);
            rightArmZ = -0.05f;
            hipTiltX = 0.10f;
        }
        else if (act.Contains("slap"))
        {
            rightArmX = -2.35f;
            rightArmZ = 0.25f;
            headNodX = 0.26f;
        }
        else if (act.Contains("shock") || act.Contains("hit"))
        {
            hipTiltX = -0.24f;
            leftArmX = -2.1f;
            rightArmX = -2.1f;
            leftArmZ = 0.55f;
            rightArmZ = -0.55f;
            headNodX = -0.18f;
        }
        else if (act.Contains("wav"))
        {
            rightArmX = -2.35f;
            rightArmZ = -0.35f + MathF.Sin(t * 8f) * 0.30f;
        }
        else if (isSpeaking)
        {
            var g = 0.35f + mouthOpen01 * 0.65f;
            rightArmX = -0.68f - MathF.Sin(t * 5.8f) * 0.32f * g;
            leftArmX = -0.45f - MathF.Cos(t * 4.4f) * 0.22f * g;
        }

        // Apply root emphasis when speaking (subtle step forward + spotlight intensity).
        // Awake in a scene with their bed: stand in front of it rather than inside it.
        var stepForward = (isSpeaking ? 0.22f : 0f) + (showBed ? 0.95f * BodyScale : 0f);
        Root.Position = HomePos + MarkOffset + new Vector3(0f, bodyBob, IsWalking ? 0f : stepForward);
        Root.Rotation = new Vector3(0f, (LookYawRad ?? FacingYawRad) + yawTurn, 0f);
        FocusY = HomePos.Y + 1.29f * BodyScale;
        FocusPos = Root.Position;

        _bodyPivot.Rotation = new Vector3(hipTiltX, 0f, hipTiltZ);
        _headPivot.Rotation = new Vector3(headNodX, headYawY, headTiltZ);
        _leftArm.Rotation = new Vector3(leftArmX, 0f, leftArmZ);
        _rightArm.Rotation = new Vector3(rightArmX, 0f, rightArmZ);
        _leftLeg.Rotation = new Vector3(leftLegX, 0f, 0f);
        _rightLeg.Rotation = new Vector3(rightLegX, 0f, 0f);

        // Hinged jaw lip-sync + natural periodic eye blinks
        var openAmount = isSpeaking ? Math.Clamp(mouthOpen01 * 0.95f + 0.08f, 0.05f, 0.62f) : 0.02f;
        _jawPivot.Rotation = new Vector3(openAmount, 0f, 0f);

        var blinkCycle = (t * 0.42f + seedOffset * 0.37f) % 1f;
        var blinkScale = blinkCycle > 0.94f ? 1.0f : 0.14f;
        _leftLid.Scale = new Vector3(1f, blinkScale, 1f);
        _rightLid.Scale = new Vector3(1f, blinkScale, 1f);

        // Expressive eyebrow tilt from emotion
        var browZ = emo.Contains("ang") || emo.Contains("fury") || emo.Contains("stern")
            ? 0.32f
            : emo.Contains("sad") || emo.Contains("cry") || emo.Contains("shock")
                ? -0.26f
                : 0.04f;
        var browY = emo.Contains("shock") || emo.Contains("happy") || emo.Contains("laugh") ? 0.032f : 0f;
        _leftBrow.Rotation = new Vector3(0f, 0f, -browZ);
        _rightBrow.Rotation = new Vector3(0f, 0f, browZ);
        _leftBrow.Position = new Vector3(-0.095f, 0.115f + browY, 0.225f);
        _rightBrow.Position = new Vector3(0.095f, 0.115f + browY, 0.225f);

        if (_speakerSpot is not null)
            _speakerSpot.LightEnergy = isSpeaking ? 3.2f : 0.8f;
    }

    /// <summary>
    /// Lying on the bed on one side, face to camera, head toward the outer edge of the stage (asleep / stirring), or
    /// sitting bolt upright on it with arms flung up (waking up). The bed itself sits at <see cref="HomePos"/>.
    /// </summary>
    private void ApplySleepPose(float t, SleepState sleep, bool isSpeaking, float mouthOpen01)
    {
        var headSide = HomePos.X < 0f ? -1f : 1f;
        var breath = MathF.Sin(t * 1.5f) * 0.018f;

        float bodyZ, legZ, lift, hipX;
        var bodyX = 0f;
        var leftArmX = -0.35f;
        var rightArmX = -0.95f;
        var leftArmZ = 0.12f;
        var rightArmZ = -0.12f;
        var headX = MathF.Sin(t * 0.8f) * 0.04f;
        var lids = 1.0f;
        var browY = 0f;

        if (sleep == SleepState.WakingUp)
        {
            bodyZ = -headSide * 0.2f;
            legZ = -headSide * (MathF.PI / 2f - 0.2f);
            lift = -0.13f + MathF.Abs(MathF.Sin(t * 9f)) * 0.03f;
            hipX = headSide * 0.35f;
            leftArmX = -2.7f + MathF.Sin(t * 13f) * 0.18f;
            rightArmX = -2.7f - MathF.Sin(t * 13f) * 0.18f;
            leftArmZ = 0.45f;
            rightArmZ = -0.45f;
            headX = -0.12f;
            lids = 0.05f;
            browY = 0.04f;
            FocusY = HomePos.Y + 1.55f * BodyScale;
            FocusPos = HomePos + new Vector3(headSide * 0.55f, 1.55f, 0f) * BodyScale;
        }
        else
        {
            bodyZ = -headSide * MathF.PI / 2f;
            legZ = 0f;
            lift = 0.04f + breath;
            hipX = -headSide * 0.285f;
            if (sleep == SleepState.Stirring)
            {
                bodyX = MathF.Sin(t * 19f) * 0.07f;
                rightArmX = -1.7f + MathF.Sin(t * 12f) * 0.55f;
                headX += MathF.Sin(t * 15f) * 0.12f;
            }
            FocusY = HomePos.Y + 0.75f * BodyScale;
            FocusPos = HomePos + new Vector3(headSide * 0.72f, 0.75f, 0f) * BodyScale;

            if (sleep == SleepState.Asleep)
            {
                EnsureBed();
                _snoreLabel!.Visible = true;
                var rise = (t * 0.45f) % 1f;
                _snoreLabel.Position = new Vector3(headSide * (0.75f + rise * 0.25f), 1.15f + rise * 0.55f, 0.15f);
                _snoreLabel.Modulate = new Color(0.85f, 0.92f, 1f, 1f - rise * 0.8f);
            }
        }

        Root.Position = HomePos + new Vector3(hipX, lift, 0f) * BodyScale;
        Root.Rotation = Vector3.Zero;
        _bodyPivot.Rotation = new Vector3(bodyX, 0f, bodyZ);
        _headPivot.Rotation = new Vector3(headX, 0f, 0f);
        _leftArm.Rotation = new Vector3(leftArmX, 0f, leftArmZ);
        _rightArm.Rotation = new Vector3(rightArmX, 0f, rightArmZ);
        _leftLeg.Rotation = new Vector3(0f, 0f, legZ);
        _rightLeg.Rotation = new Vector3(0f, 0f, legZ);

        // Sleep-talking moves the jaw with the voice; otherwise a slow snore.
        var jaw = isSpeaking
            ? Math.Clamp(mouthOpen01 * 0.9f + 0.06f, 0.05f, 0.6f)
            : 0.06f + MathF.Max(0f, MathF.Sin(t * 1.5f)) * 0.12f;
        _jawPivot.Rotation = new Vector3(jaw, 0f, 0f);
        _leftLid.Scale = new Vector3(1f, lids, 1f);
        _rightLid.Scale = new Vector3(1f, lids, 1f);
        _leftBrow.Rotation = Vector3.Zero;
        _rightBrow.Rotation = Vector3.Zero;
        _leftBrow.Position = new Vector3(-0.095f, 0.115f + browY, 0.225f);
        _rightBrow.Position = new Vector3(0.095f, 0.115f + browY, 0.225f);

        if (_speakerSpot is not null)
            _speakerSpot.LightEnergy = isSpeaking ? 3.2f : 1.4f;
    }

    /// <summary>A wooden cot with mattress, pillow, blanket and headboard, built once beside the rig (not inside it, so it never moves with the body).</summary>
    private void EnsureBed()
    {
        if (_bed is not null) return;
        var parent = Root.GetParent<Node3D>();
        var headSide = HomePos.X < 0f ? -1f : 1f;
        _bed = new Node3D { Name = $"Bed_{Name}", Position = HomePos, Scale = Vector3.One * BodyScale };
        parent.AddChild(_bed);

        var wood = SceneColorUtility.CreatePbrMaterial(new Color(0.46f, 0.27f, 0.13f), 0.6f);
        foreach (var lx in new[] { -1.1f, 1.1f })
            foreach (var lz in new[] { -0.42f, 0.42f })
                SceneColorUtility.AddMesh(_bed, $"Leg_{lx}_{lz}", new BoxMesh { Size = new Vector3(0.1f, 0.3f, 0.1f) }, wood,
                    new Vector3(lx, 0.15f, lz));
        SceneColorUtility.AddMesh(_bed, "Frame", new BoxMesh { Size = new Vector3(2.4f, 0.12f, 1.0f) }, wood,
            new Vector3(0f, 0.33f, 0f));
        SceneColorUtility.AddMesh(_bed, "Mattress", new BoxMesh { Size = new Vector3(2.3f, 0.1f, 0.92f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.93f, 0.90f, 0.82f), 0.9f),
            new Vector3(0f, 0.40f, 0f));
        SceneColorUtility.AddMesh(_bed, "Headboard", new BoxMesh { Size = new Vector3(0.12f, 0.95f, 1.0f) }, wood,
            new Vector3(headSide * 1.22f, 0.62f, 0f));
        SceneColorUtility.AddMesh(_bed, "Pillow", new CapsuleMesh { Radius = 0.11f, Height = 0.7f },
            SceneColorUtility.CreatePbrMaterial(Colors.White, 0.85f),
            new Vector3(headSide * 0.82f, 0.5f, 0f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(_bed, "Blanket", new BoxMesh { Size = new Vector3(1.35f, 0.42f, 0.98f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.20f, 0.40f, 0.72f), 0.9f),
            new Vector3(-headSide * 0.45f, 0.62f, 0f));

        _snoreLabel = new Label3D
        {
            Name = "Snore",
            Text = "Z z z",
            FontSize = 72,
            PixelSize = 0.006f,
            OutlineSize = 14,
            Billboard = BaseMaterial3D.BillboardModeEnum.Enabled,
            Visible = false
        };
        _bed.AddChild(_snoreLabel);
    }

    private void EnsureHeldProp(string? propKind)
    {
        var normalized = string.IsNullOrWhiteSpace(propKind) ? "none" : propKind.Trim();
        if (string.Equals(normalized, _activeProp, StringComparison.OrdinalIgnoreCase))
            return;

        _activeProp = normalized;
        foreach (var child in _rightPropSocket.GetChildren())
            child.QueueFree();

        if (string.Equals(normalized, "none", StringComparison.OrdinalIgnoreCase))
            return;

        var low = normalized.ToLowerInvariant();
        if (low.Contains("mic"))
        {
            SceneColorUtility.AddMesh(_rightPropSocket, "MicHandle",
                new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.018f, Height = 0.24f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.14f, 0.15f, 0.18f), 0.3f, 0.7f),
                new Vector3(0f, -0.06f, 0.08f), new Vector3(70f, 0f, 0f));
            SceneColorUtility.AddMesh(_rightPropSocket, "MicHead",
                new SphereMesh { Radius = 0.052f, Height = 0.104f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.75f, 0.78f, 0.84f), 0.2f, 0.9f),
                new Vector3(0f, -0.02f, 0.20f));
        }
        else if (low.Contains("diya"))
        {
            SceneColorUtility.AddMesh(_rightPropSocket, "DiyaBowl",
                new CylinderMesh { TopRadius = 0.075f, BottomRadius = 0.045f, Height = 0.055f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.76f, 0.42f, 0.18f), 0.5f, 0.3f),
                new Vector3(0f, -0.04f, 0.16f));
            SceneColorUtility.AddMesh(_rightPropSocket, "DiyaGlow",
                new SphereMesh { Radius = 0.036f, Height = 0.085f },
                SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.82f, 0.2f), 0.1f, emission: new Color(1f, 0.65f, 0.15f), emissionEnergy: 3.5f, unshaded: true),
                new Vector3(0f, 0.02f, 0.16f), castShadow: false);
        }
        else if (low.Contains("trishul") || low.Contains("gada") || low.Contains("baton") || low.Contains("umbrella"))
        {
            var staffColor = low.Contains("gada") ? new Color(0.95f, 0.75f, 0.2f) : new Color(0.84f, 0.72f, 0.34f);
            SceneColorUtility.AddMesh(_rightPropSocket, "StaffShaft",
                new CylinderMesh { TopRadius = 0.022f, BottomRadius = 0.022f, Height = 1.05f },
                SceneColorUtility.CreatePbrMaterial(staffColor, 0.28f, 0.85f),
                new Vector3(0f, 0.15f, 0.10f));
            SceneColorUtility.AddMesh(_rightPropSocket, "StaffHead",
                new SphereMesh { Radius = low.Contains("gada") ? 0.12f : 0.06f, Height = low.Contains("gada") ? 0.24f : 0.12f },
                SceneColorUtility.CreatePbrMaterial(staffColor, 0.2f, 0.9f),
                new Vector3(0f, 0.72f, 0.10f));
        }
        else if (low.Contains("tea") || low.Contains("cup") || low.Contains("spray") || low.Contains("phone") || low.Contains("book") || low.Contains("money"))
        {
            var boxSize = low.Contains("book")
                ? new Vector3(0.20f, 0.04f, 0.26f)
                : low.Contains("phone")
                    ? new Vector3(0.08f, 0.14f, 0.015f)
                    : new Vector3(0.09f, 0.11f, 0.09f);
            var propColor = low.Contains("money")
                ? new Color(0.24f, 0.68f, 0.34f)
                : low.Contains("book")
                    ? new Color(0.65f, 0.20f, 0.18f)
                    : new Color(0.92f, 0.88f, 0.76f);
            SceneColorUtility.AddMesh(_rightPropSocket, "HandheldProp",
                new BoxMesh { Size = boxSize },
                SceneColorUtility.CreatePbrMaterial(propColor, 0.35f, 0.15f),
                new Vector3(0f, -0.02f, 0.14f));
        }
    }
}

internal static class CharacterRigBuilder
{
    public static ArticulatedCharacterRig Build(
        Node3D parent,
        JobCharacter spec,
        Color fallbackColor,
        Vector3 homePos,
        float facingYawDeg)
    {
        var robeColor = SceneColorUtility.ParseHex(spec.RobeHex, fallbackColor);
        var role = (spec.Role ?? "ComicBobble").Trim();
        var skinTone = role.Equals("Divine", StringComparison.OrdinalIgnoreCase)
            ? new Color(0.45f, 0.68f, 0.95f)
            : new Color(0.89f, 0.69f, 0.54f);
        var darkTone = robeColor.Darkened(0.48f);
        var goldMat = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f,
            emission: new Color(0.96f, 0.72f, 0.16f), emissionEnergy: 0.45f);
        var costume = CostumeBuilder.Resolve(spec, robeColor);
        // Giants (rakshasas) get a deeper skin tone so they read as a different, larger being.
        if (costume.Scale > 1.3f && !role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
            skinTone = new Color(0.62f, 0.42f, 0.30f);
        var isWoman = costume.Saree || role.Equals("NobleWoman", StringComparison.OrdinalIgnoreCase);
        var hasCrown = role.Equals("KingCrown", StringComparison.OrdinalIgnoreCase) || role.Equals("Divine", StringComparison.OrdinalIgnoreCase);
        var skinMat = SceneColorUtility.CreatePbrMaterial(skinTone, 0.46f, 0.02f);
        var darkMat = SceneColorUtility.CreatePbrMaterial(darkTone, 0.52f, 0.1f);
        var garmentMat = SceneColorUtility.CreatePbrMaterial(costume.Garment, 0.56f, 0.08f);
        // Bare-chested epic heroes and giants show skin above the dhoti; everyone else wears the garment.
        var robeMat = costume.BareChest ? skinMat : garmentMat;
        var legMat = costume.Dhoti ? skinMat
            : costume.Kurta ? SceneColorUtility.CreatePbrMaterial(costume.LowerColor, 0.6f)
            : costume.Saree ? garmentMat
            : darkMat;
        var pelvisMat = costume.Dhoti ? SceneColorUtility.CreatePbrMaterial(costume.LowerColor, 0.7f)
            : costume.Kurta || costume.Saree ? garmentMat
            : darkMat;

        var root = new Node3D { Name = $"Char_{spec.Name}", Position = homePos, Scale = Vector3.One * costume.Scale };
        parent.AddChild(root);

        var bodyPivot = new Node3D { Name = "BodyPivot", Position = new Vector3(0f, 0.68f, 0f) };
        root.AddChild(bodyPivot);

        // Legs
        var leftLeg = new Node3D { Name = "LeftLeg", Position = new Vector3(-0.15f, 0.02f, 0f) };
        var rightLeg = new Node3D { Name = "RightLeg", Position = new Vector3(0.15f, 0.02f, 0f) };
        bodyPivot.AddChild(leftLeg);
        bodyPivot.AddChild(rightLeg);

        var legMesh = new CapsuleMesh { Radius = 0.095f, Height = 0.68f, RadialSegments = 12, Rings = 4 };
        SceneColorUtility.AddMesh(leftLeg, "Mesh", legMesh, legMat, new Vector3(0f, -0.34f, 0f));
        SceneColorUtility.AddMesh(rightLeg, "Mesh", legMesh, legMat, new Vector3(0f, -0.34f, 0f));

        // Stylized rounded torso, tapered waist & neck (smooth cartoon silhouette)
        var heightScale = role.Equals("ChildDevotee", StringComparison.OrdinalIgnoreCase) ? 0.82f : 1.0f;
        var torsoScale = heightScale * costume.TorsoWidth;
        SceneColorUtility.AddMesh(bodyPivot, "Pelvis",
            new SphereMesh { Radius = 0.24f * torsoScale, Height = 0.28f, RadialSegments = 18, Rings = 8 },
            pelvisMat, new Vector3(0f, 0.08f, 0f));
        SceneColorUtility.AddMesh(bodyPivot, "Torso",
            new CapsuleMesh { Radius = 0.27f * torsoScale, Height = MathF.Max(0.78f * heightScale, 0.54f * torsoScale + 0.01f), RadialSegments = 18, Rings = 6 },
            robeMat, new Vector3(0f, 0.44f, 0f));
        if (costume.BigBelly)
            SceneColorUtility.AddMesh(bodyPivot, "Belly",
                new SphereMesh { Radius = 0.3f, Height = 0.56f, RadialSegments = 18, Rings = 10 },
                robeMat, new Vector3(0f, 0.3f, 0.1f));
        CostumeBuilder.DressLowerBody(bodyPivot, costume, torsoScale);
        SceneColorUtility.AddMesh(bodyPivot, "Neck",
            new CylinderMesh { TopRadius = 0.095f, BottomRadius = 0.11f, Height = 0.20f, RadialSegments = 14 },
            skinMat, new Vector3(0f, 0.84f, 0f));
        SceneColorUtility.AddMesh(bodyPivot, "CollarSash",
            new TorusMesh { InnerRadius = 0.17f * torsoScale, OuterRadius = 0.23f * torsoScale, Rings = 24, RingSegments = 10 },
            costume.Jewellery || costume.BareChest ? goldMat : SceneColorUtility.CreatePbrMaterial(costume.Garment.Darkened(0.3f), 0.6f),
            new Vector3(0f, 0.75f, 0f), new Vector3(12f, 0f, 0f));

        // Arms
        var leftArm = new Node3D { Name = "LeftArm", Position = new Vector3(-0.34f, 0.70f, 0f) };
        var rightArm = new Node3D { Name = "RightArm", Position = new Vector3(0.34f, 0.70f, 0f) };
        bodyPivot.AddChild(leftArm);
        bodyPivot.AddChild(rightArm);

        var armMesh = new CapsuleMesh { Radius = 0.075f, Height = 0.56f, RadialSegments = 10, Rings = 4 };
        SceneColorUtility.AddMesh(leftArm, "Sleeve", armMesh, robeMat, new Vector3(0f, -0.24f, 0f));
        SceneColorUtility.AddMesh(rightArm, "Sleeve", armMesh, robeMat, new Vector3(0f, -0.24f, 0f));
        var handMesh = new SphereMesh { Radius = 0.072f, Height = 0.14f };
        SceneColorUtility.AddMesh(leftArm, "Hand", handMesh, skinMat, new Vector3(0f, -0.52f, 0f));
        SceneColorUtility.AddMesh(rightArm, "Hand", handMesh, skinMat, new Vector3(0f, -0.52f, 0f));

        CostumeBuilder.DressUpperBody(bodyPivot, leftArm, rightArm, costume, torsoScale);

        var rightPropSocket = new Node3D { Name = "RightPropSocket", Position = new Vector3(0f, -0.52f, 0.02f) };
        rightArm.AddChild(rightPropSocket);

        // Expressive Stylized Head (slightly enlarged animated-film proportions)
        var headPivot = new Node3D { Name = "HeadPivot", Position = new Vector3(0f, 0.96f, 0f) };
        bodyPivot.AddChild(headPivot);

        SceneColorUtility.AddMesh(headPivot, "HeadSphere",
            new SphereMesh { Radius = 0.25f, Height = 0.52f, RadialSegments = 20, Rings = 12 },
            skinMat, new Vector3(0f, 0.04f, 0f));

        // Eyes, Blinks & Brows
        var whiteEyeMat = SceneColorUtility.CreatePbrMaterial(Colors.White, 0.15f);
        var pupilMat = SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.08f, 0.12f), 0.1f);
        var browMat = SceneColorUtility.CreatePbrMaterial(new Color(0.14f, 0.10f, 0.08f), 0.6f);

        foreach (var (side, sx) in new[] { ("Left", -0.092f), ("Right", 0.092f) })
        {
            SceneColorUtility.AddMesh(headPivot, $"{side}EyeWhite",
                new SphereMesh { Radius = 0.048f, Height = 0.09f }, whiteEyeMat, new Vector3(sx, 0.06f, 0.21f), castShadow: false);
            SceneColorUtility.AddMesh(headPivot, $"{side}Pupil",
                new SphereMesh { Radius = 0.025f, Height = 0.05f }, pupilMat, new Vector3(sx, 0.06f, 0.246f), castShadow: false);
        }

        var leftLid = SceneColorUtility.AddMesh(headPivot, "LeftLid",
            new BoxMesh { Size = new Vector3(0.095f, 0.085f, 0.03f) }, skinMat, new Vector3(-0.092f, 0.095f, 0.232f), castShadow: false);
        var rightLid = SceneColorUtility.AddMesh(headPivot, "RightLid",
            new BoxMesh { Size = new Vector3(0.095f, 0.085f, 0.03f) }, skinMat, new Vector3(0.092f, 0.095f, 0.232f), castShadow: false);

        var leftBrow = SceneColorUtility.AddMesh(headPivot, "LeftBrow",
            new BoxMesh { Size = new Vector3(0.095f, 0.024f, 0.03f) }, browMat, new Vector3(-0.095f, 0.125f, 0.225f), castShadow: false);
        var rightBrow = SceneColorUtility.AddMesh(headPivot, "RightBrow",
            new BoxMesh { Size = new Vector3(0.095f, 0.024f, 0.03f) }, browMat, new Vector3(0.095f, 0.125f, 0.225f), castShadow: false);

        // Ears & stylized rounded nose
        SceneColorUtility.AddMesh(headPivot, "Nose",
            new SphereMesh { Radius = 0.038f, Height = 0.085f }, skinMat, new Vector3(0f, 0.015f, 0.255f), castShadow: false);
        foreach (var ex in new[] { -0.25f, 0.25f })
        {
            SceneColorUtility.AddMesh(headPivot, $"Ear_{ex}",
                new SphereMesh { Radius = 0.052f, Height = 0.11f }, skinMat, new Vector3(ex, 0.02f, 0.0f));
        }

        // Hinged Talking Jaw & Smooth Interior Mouth
        var jawPivot = new Node3D { Name = "JawPivot", Position = new Vector3(0f, -0.068f, 0.165f) };
        headPivot.AddChild(jawPivot);
        SceneColorUtility.AddMesh(jawPivot, "MouthCavity",
            new SphereMesh { Radius = 0.055f, Height = 0.055f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.45f, 0.08f, 0.12f), 0.35f),
            new Vector3(0f, -0.010f, 0.045f), scale: new Vector3(1.15f, 0.75f, 0.65f), castShadow: false);
        SceneColorUtility.AddMesh(jawPivot, "LowerLip",
            new SphereMesh { Radius = 0.052f, Height = 0.040f }, skinMat,
            new Vector3(0f, -0.036f, 0.052f), scale: new Vector3(1.2f, 0.7f, 0.7f), castShadow: false);

        // Glasses if requested
        if (spec.HasGlasses == true)
        {
            var frameMat = SceneColorUtility.CreatePbrMaterial(new Color(0.12f, 0.12f, 0.16f), 0.2f, 0.8f);
            SceneColorUtility.AddMesh(headPivot, "GlassL",
                new TorusMesh { InnerRadius = 0.045f, OuterRadius = 0.058f, Rings = 18, RingSegments = 8 },
                frameMat, new Vector3(-0.092f, 0.06f, 0.252f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
            SceneColorUtility.AddMesh(headPivot, "GlassR",
                new TorusMesh { InnerRadius = 0.045f, OuterRadius = 0.058f, Rings = 18, RingSegments = 8 },
                frameMat, new Vector3(0.092f, 0.06f, 0.252f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
        }

        // Role-specific Headgear / Halo
        if (role.Equals("KingCrown", StringComparison.OrdinalIgnoreCase) || role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
        {
            SceneColorUtility.AddMesh(headPivot, "MukutCrown",
                new CylinderMesh { TopRadius = 0.09f, BottomRadius = 0.20f, Height = 0.24f },
                goldMat, new Vector3(0f, 0.29f, 0f));
            if (role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
            {
                var haloMat = SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.82f, 0.30f), 0.1f, 0.9f,
                    emission: new Color(1f, 0.72f, 0.18f), emissionEnergy: 2.8f, unshaded: true);
                SceneColorUtility.AddMesh(headPivot, "DivineHalo",
                    new TorusMesh { InnerRadius = 0.36f, OuterRadius = 0.42f, Rings = 32, RingSegments = 10 },
                    haloMat, new Vector3(0f, 0.08f, -0.14f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
            }
        }
        else if (role.Equals("SageRishi", StringComparison.OrdinalIgnoreCase))
        {
            var hairMat = SceneColorUtility.CreatePbrMaterial(new Color(0.22f, 0.15f, 0.11f), 0.75f);
            SceneColorUtility.AddMesh(headPivot, "JataBun",
                new SphereMesh { Radius = 0.11f, Height = 0.20f }, hairMat, new Vector3(0f, 0.28f, -0.02f));
            SceneColorUtility.AddMesh(headPivot, "RishiBeard",
                new CylinderMesh { TopRadius = 0.12f, BottomRadius = 0.01f, Height = 0.26f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.86f, 0.86f, 0.88f), 0.65f),
                new Vector3(0f, -0.14f, 0.14f));
        }
        else
        {
            // Smooth stylized hair crown covering the upper scalp cleanly
            var hairMat = SceneColorUtility.CreatePbrMaterial(new Color(0.10f, 0.08f, 0.10f), 0.62f);
            SceneColorUtility.AddMesh(headPivot, "HairCap",
                new SphereMesh { Radius = 0.265f, Height = 0.46f, RadialSegments = 22, Rings = 12 },
                hairMat, new Vector3(0f, 0.135f, -0.015f));
        }

        CostumeBuilder.DressHead(headPivot, costume, isWoman, hasCrown);

        var spot = new SpotLight3D
        {
            Name = $"Spot_{spec.Name}",
            Position = new Vector3(0f, 2.9f, 1.8f),
            RotationDegrees = new Vector3(-54f, 0f, 0f),
            LightColor = robeColor.Lerp(Colors.White, 0.65f),
            LightEnergy = 1.6f,
            SpotAngle = 28f,
            SpotRange = 7f
        };
        root.AddChild(spot);

        return new ArticulatedCharacterRig(
            spec.Name,
            spec.Slot,
            root,
            bodyPivot,
            headPivot,
            jawPivot,
            leftArm,
            rightArm,
            leftLeg,
            rightLeg,
            leftLid,
            rightLid,
            leftBrow,
            rightBrow,
            rightPropSocket,
            spot)
        {
            HomePos = homePos,
            FacingYawRad = Mathf.DegToRad(facingYawDeg),
            BodyScale = costume.Scale
        };
    }
}
