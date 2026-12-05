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

    /// <summary>How much higher the hips sit than the 0.68 m the bed poses were first made for.</summary>
    public float LegExtra { get; init; }

    /// <summary>World position of the head this frame (bed position while lying), for close-ups.</summary>
    public Vector3 FocusPos { get; private set; }

    private Node3D? _bed;
    private Label3D? _snoreLabel;

    private readonly Node3D _bodyPivot;
    private readonly Node3D _headPivot;
    private readonly ArmRig _leftArm;
    private readonly ArmRig _rightArm;
    private readonly LegRig _leftLeg;
    private readonly LegRig _rightLeg;
    private readonly FaceRig _face;
    private readonly Node3D _rightPropSocket;
    private readonly Node3D? _hem;
    private readonly Node3D? _palluTail;
    private readonly SpotLight3D? _speakerSpot;
    private string _activeProp = "none";
    private HeldProp? _held;
    private float _propTilt;
    private Node3D _handSocket;
    private KitCharacterAnimator? _kitAnim;
    private KitPoseRetargeter? _kitPose;

    /// <summary>The project's 3D Kit props by id ("kit:..."), set by the director.</summary>
    public IReadOnlyDictionary<string, JobKitProp>? KitProps { get; set; }

    /// <summary>The prop the look gives this character, held whenever a line names none; null for empty hands.</summary>
    public string? CarryProp { get; init; }

    public ArticulatedCharacterRig(
        string name,
        string slot,
        Node3D root,
        Node3D bodyPivot,
        Node3D headPivot,
        FaceRig face,
        ArmRig leftArm,
        ArmRig rightArm,
        LegRig leftLeg,
        LegRig rightLeg,
        Node3D? hem,
        Node3D? palluTail,
        SpotLight3D? speakerSpot)
    {
        Name = name;
        Slot = slot;
        Root = root;
        _bodyPivot = bodyPivot;
        _headPivot = headPivot;
        _face = face;
        _leftArm = leftArm;
        _rightArm = rightArm;
        _leftLeg = leftLeg;
        _rightLeg = rightLeg;
        _rightPropSocket = rightArm.PropSocket;
        _handSocket = _rightPropSocket;
        _hem = hem;
        _palluTail = palluTail;
        _speakerSpot = speakerSpot;
    }

    /// <summary>
    /// One frame of the standing body. Arm angles are in plain terms: <c>Fwd</c> raises the arm forward and up
    /// (1.57 is straight ahead, 3.1 is overhead) and <c>Out</c> swings the hand away from the body (negative brings
    /// it across the chest or up to the face). <c>Swing</c> turns the raised arm about the vertical, bringing the elbow
    /// round in front of the chest so the hand reaches the face without the elbow passing through the body.
    /// </summary>
    private struct Pose
    {
        public float BodyX, BodyZ, Yaw, HeadX, HeadY, HeadZ, LFwd, LOut, RFwd, ROut, LLegX, RLegX, Lift, Lateral, Lean;

        /// <summary>A step toward the person they are facing (positive) or knocked away from them (negative), in metres.</summary>
        public float Advance;

        /// <summary>Elbow bend, palm turn (0 facing the body, 1 up/out), finger curl and index-finger curl per hand; knee bend per leg.</summary>
        public float LElbow, RElbow, LPalm, RPalm, LCurl, RCurl, LIndex, RIndex, LKnee, RKnee;

        /// <summary>Arm swing about the vertical per arm (see the summary).</summary>
        public float LSwing, RSwing;

        public static Pose Lerp(in Pose a, in Pose b, float w) => new()
        {
            BodyX = Mathf.Lerp(a.BodyX, b.BodyX, w), BodyZ = Mathf.Lerp(a.BodyZ, b.BodyZ, w), Yaw = Mathf.Lerp(a.Yaw, b.Yaw, w),
            HeadX = Mathf.Lerp(a.HeadX, b.HeadX, w), HeadY = Mathf.Lerp(a.HeadY, b.HeadY, w), HeadZ = Mathf.Lerp(a.HeadZ, b.HeadZ, w),
            LFwd = Mathf.Lerp(a.LFwd, b.LFwd, w), LOut = Mathf.Lerp(a.LOut, b.LOut, w),
            RFwd = Mathf.Lerp(a.RFwd, b.RFwd, w), ROut = Mathf.Lerp(a.ROut, b.ROut, w),
            LLegX = Mathf.Lerp(a.LLegX, b.LLegX, w), RLegX = Mathf.Lerp(a.RLegX, b.RLegX, w),
            Lift = Mathf.Lerp(a.Lift, b.Lift, w), Lateral = Mathf.Lerp(a.Lateral, b.Lateral, w), Lean = Mathf.Lerp(a.Lean, b.Lean, w),
            Advance = Mathf.Lerp(a.Advance, b.Advance, w),
            LElbow = Mathf.Lerp(a.LElbow, b.LElbow, w), RElbow = Mathf.Lerp(a.RElbow, b.RElbow, w),
            LPalm = Mathf.Lerp(a.LPalm, b.LPalm, w), RPalm = Mathf.Lerp(a.RPalm, b.RPalm, w),
            LCurl = Mathf.Lerp(a.LCurl, b.LCurl, w), RCurl = Mathf.Lerp(a.RCurl, b.RCurl, w),
            LIndex = Mathf.Lerp(a.LIndex, b.LIndex, w), RIndex = Mathf.Lerp(a.RIndex, b.RIndex, w),
            LKnee = Mathf.Lerp(a.LKnee, b.LKnee, w), RKnee = Mathf.Lerp(a.RKnee, b.RKnee, w),
            LSwing = Mathf.Lerp(a.LSwing, b.LSwing, w), RSwing = Mathf.Lerp(a.RSwing, b.RSwing, w)
        };
    }

    /// <summary>How a line is spoken with the hands when no particular action is asked for.</summary>
    private enum TalkStyle { Explain, RightHand, LeftHand, OpenPalms, Insist }

    private static float Smooth01(float x) => Mathf.SmoothStep(0f, 1f, Math.Clamp(x, 0f, 1f));

    /// <summary>A soft rise-and-fall beat (0..1) with the given period, for speech emphasis rather than looping sways.</summary>
    private static float Beat(float t, float period, float phase)
    {
        var p = 0.5f - 0.5f * MathF.Cos((t / period + phase) * MathF.Tau);
        return p * p;
    }

    /// <summary>Angle (radians, wrapped to ±π) from the way the body faces to a point, positive toward the right-arm side.</summary>
    private float AngleTo(Vector3 target, float bodyYaw)
    {
        var d = target - (HomePos + MarkOffset);
        var a = MathF.Atan2(d.X, d.Z) - bodyYaw;
        while (a > MathF.PI) a -= MathF.Tau;
        while (a < -MathF.PI) a += MathF.Tau;
        return a;
    }

    /// <param name="turnElapsed">Seconds since the current line began; moves ease in from the relaxed stance.</param>
    /// <param name="turnRemaining">Seconds until the current line ends; moves ease back out before the next one.</param>
    /// <param name="lookTarget">Who to look at (the speaker, or for the speaker the person they talk to).</param>
    /// <param name="line">The spoken text, used only to pick a gesture style ("?" opens the palms, "!" insists).</param>
    /// <param name="turnSeed">Stable per line, so the same line always gets the same gestures in every render chunk.</param>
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
        bool showBed = false,
        float turnElapsed = 999f,
        float turnRemaining = 999f,
        Vector3? lookTarget = null,
        string? line = null,
        int turnSeed = 0)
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
        var baseYaw = LookYawRad ?? FacingYawRad;
        var lookAngle = lookTarget is { } lt ? AngleTo(lt, baseYaw) : -MathF.Sign(HomePos.X) * 0.25f;
        // The camera sits toward +Z, so this is how far to turn the head to look straight down the lens.
        var cameraAngle = -baseYaw;
        while (cameraAngle > MathF.PI) cameraAngle -= MathF.Tau;
        while (cameraAngle < -MathF.PI) cameraAngle += MathF.Tau;

        // Listeners react a beat after the line starts, the way people do; speakers start moving with their words.
        var elapsed = isSpeaking ? turnElapsed : turnElapsed - 0.25f;
        var weight = Smooth01(elapsed / 0.35f) * Smooth01(turnRemaining / 0.3f);

        var idle = IdlePose(t, emo, lookAngle, seedOffset);
        Pose pose;
        if (act.Contains("walk") || act.Contains("run"))
        {
            pose = idle;
            var spd = act.Contains("run") ? 11f : 6.2f;
            var stride = act.Contains("run") ? 0.62f : 0.38f;
            var running = act.Contains("run");
            pose.LLegX = MathF.Sin(t * spd) * stride;
            pose.RLegX = -pose.LLegX;
            // The knee folds while that leg swings forward (hip angle falling), and stays soft on the planted leg.
            var swingL = -MathF.Cos(t * spd);
            pose.LKnee = 0.08f + MathF.Max(0f, swingL) * (running ? 1.2f : 0.65f);
            pose.RKnee = 0.08f + MathF.Max(0f, -swingL) * (running ? 1.2f : 0.65f);
            pose.RFwd = -pose.LLegX * 0.75f;
            pose.LFwd = pose.LLegX * 0.75f;
            pose.LOut = pose.ROut = 0.08f;
            pose.LElbow = pose.RElbow = running ? 1.5f : 0.35f;
            pose.LCurl = pose.RCurl = pose.LIndex = pose.RIndex = running ? 1.3f : 0.6f;
            pose.Lift += MathF.Abs(MathF.Cos(t * spd)) * 0.05f;
            pose.HeadY = Math.Clamp(lookAngle, -0.4f, 0.4f) * 0.5f;
        }
        else
        {
            var acting = ActionPose(idle, act, t, MathF.Max(0f, elapsed), isSpeaking, mouthOpen01, lookAngle, cameraAngle, line, turnSeed, emo);
            pose = Pose.Lerp(idle, acting, weight);
        }

        // Whatever is in the right hand is held the way it would be (a glass level at the chest, a bucket at the
        // side), unless the line is about using it (sipping, sweeping, a phone call), which has its own pose.
        _propTilt = act.Contains("sweep") ? -0.55f + MathF.Sin(t * 2.6f) * 0.3f : 0f;
        if (_held is not null && !IsPropUse(act))
            ApplyHold(ref pose, _held.Grip, t);

        // Awake in a scene with their bed: stand in front of it rather than inside it.
        var bedStep = showBed ? 0.95f * BodyScale : 0f;
        Root.Position = HomePos + MarkOffset + new Vector3(IsWalking ? 0f : pose.Lateral, pose.Lift, IsWalking ? 0f : bedStep + pose.Lean);
        // A striker first closes in to arm's (or leg's) reach of the person they hit, then steps into each blow.
        var striking = isSpeaking && (StrikeTiming.IsPunch(act) || StrikeTiming.IsKick(act));
        if (!IsWalking && (pose.Advance != 0f || striking))
        {
            var toward = lookTarget is { } aim ? new Vector3(aim.X - Root.Position.X, 0f, aim.Z - Root.Position.Z) : Vector3.Zero;
            var gap = toward.Length();
            if (gap < 0.01f) toward = new Vector3(MathF.Sin(baseYaw), 0f, MathF.Cos(baseYaw));
            var reach = (StrikeTiming.IsKick(act) ? 1.3f : 1.15f) * BodyScale;
            var close = striking && gap > reach ? (gap - reach) * weight : 0f;
            Root.Position += toward.Normalized() * (close + pose.Advance * BodyScale);
        }
        Root.Rotation = new Vector3(0f, baseYaw + pose.Yaw, 0f);
        FocusY = HomePos.Y + 1.45f * BodyScale;
        FocusPos = Root.Position;

        _bodyPivot.Rotation = new Vector3(pose.BodyX, 0f, pose.BodyZ);
        _headPivot.Rotation = new Vector3(pose.HeadX, pose.HeadY, pose.HeadZ);
        _leftArm.Apply(pose.LFwd, pose.LOut, pose.LElbow, pose.LPalm, pose.LCurl, pose.LIndex, pose.LSwing);
        _rightArm.Apply(pose.RFwd, pose.ROut, pose.RElbow, pose.RPalm, pose.RCurl, pose.RIndex, pose.RSwing);
        _leftLeg.Apply(pose.LLegX, pose.LKnee);
        _rightLeg.Apply(pose.RLegX, pose.RKnee);
        UpdateImpactFlash(act, isSpeaking ? turnElapsed : -1f);
        SwayCloth(t, pose);
        // An imported model plays its own clip when it has one for this; otherwise it copies the built-in gesture.
        if (_kitAnim is not null && !_kitAnim.Update(t, act, isSpeaking, mouthOpen01, emo))
            _kitPose?.Apply();
        LevelHeldProp(baseYaw + pose.Yaw);

        // Face: mood and comic beats ease in with the line; eyes go to whoever matters, past where the head points.
        var headTurn = pose.Yaw + pose.HeadY;
        var gaze = (act.Contains("deadpan") || act.Contains("stare") ? cameraAngle : lookAngle) - headTurn;
        _face.Apply(FaceBuilder.ExpressionFor(emo, act, t, seedOffset, isSpeaking, mouthOpen01, weight, gaze, 0f));

        if (_speakerSpot is not null)
            _speakerSpot.LightEnergy = isSpeaking ? 3.2f : 0.8f;
    }

    private static (float Z, float Y) BrowsFor(string emo) =>
        emo.Contains("ang") || emo.Contains("fury") || emo.Contains("stern") ? (0.32f, 0f)
        : emo.Contains("sad") || emo.Contains("cry") ? (-0.26f, 0f)
        : emo.Contains("shock") || emo.Contains("surpris") || emo.Contains("scared") ? (-0.26f, 0.032f)
        : emo.Contains("happy") || emo.Contains("laugh") ? (0.04f, 0.032f)
        : emo.Contains("confus") ? (-0.14f, 0.015f)
        : (0.04f, 0f);

    /// <summary>
    /// Standing still the way people do: slow breathing, weight drifting from foot to foot, the head settling on
    /// whoever matters, arms hanging loose with soft elbows and relaxed fingers. Emotion shows in posture (angry
    /// leans in with fists, sad droops, proud lifts the chin).
    /// </summary>
    private static Pose IdlePose(float t, string emo, float lookAngle, float seed)
    {
        var shift = MathF.Sin(t * 0.42f + seed * 2.1f);
        var breath = MathF.Sin(t * 1.55f);
        var pose = new Pose
        {
            Lift = breath * 0.005f,
            BodyZ = shift * 0.022f,
            Lateral = shift * 0.018f,
            BodyX = breath * 0.006f,
            HeadX = MathF.Sin(t * 0.63f + seed) * 0.022f + MathF.Sin(t * 1.7f) * 0.006f,
            HeadY = Math.Clamp(lookAngle, -0.75f, 0.75f) * 0.85f + MathF.Sin(t * 0.37f + seed) * 0.035f,
            HeadZ = shift * -0.03f,
            LFwd = 0.05f + breath * 0.01f,
            RFwd = 0.05f + breath * 0.01f,
            LOut = 0.08f + shift * 0.015f,
            ROut = 0.08f - shift * 0.015f,
            LElbow = 0.2f,
            RElbow = 0.2f,
            LCurl = 0.55f, RCurl = 0.55f, LIndex = 0.45f, RIndex = 0.45f,
            LLegX = shift * 0.02f,
            RLegX = -shift * 0.02f,
            // The leg taking the weight straightens; the other softens at the knee.
            LKnee = 0.04f + MathF.Max(0f, shift) * 0.08f,
            RKnee = 0.04f + MathF.Max(0f, -shift) * 0.08f
        };

        if (emo.Contains("ang") || emo.Contains("fury"))
        {
            pose.BodyX += 0.09f;
            pose.HeadX += 0.07f;
            pose.LOut += 0.14f;
            pose.ROut += 0.14f;
            pose.LElbow = pose.RElbow = 0.35f;
            pose.LCurl = pose.RCurl = pose.LIndex = pose.RIndex = 1.55f;
        }
        else if (emo.Contains("sad") || emo.Contains("cry"))
        {
            pose.BodyX += 0.07f;
            pose.HeadX += 0.24f;
            pose.LOut -= 0.05f;
            pose.ROut -= 0.05f;
            pose.LElbow = pose.RElbow = 0.1f;
        }
        else if (emo.Contains("scared"))
        {
            // Hands drawn up together at the chest, shoulders a little hunched.
            pose.BodyX += 0.04f;
            pose.HeadX += 0.05f;
            pose.LFwd = pose.RFwd = 0.03f;
            pose.LOut = pose.ROut = 0.71f;
            pose.LSwing = pose.RSwing = -1.15f;
            pose.LElbow = pose.RElbow = 1.74f;
            pose.LCurl = pose.RCurl = pose.LIndex = pose.RIndex = 1.0f;
        }
        else if (emo.Contains("proud") || emo.Contains("smug"))
        {
            pose.BodyX -= 0.05f;
            pose.HeadX -= 0.09f;
            pose.HeadZ += 0.05f;
        }
        else if (emo.Contains("happy"))
        {
            pose.HeadX -= 0.04f;
        }

        return pose;
    }

    /// <summary>The pose an action or ordinary talking reaches once it has eased in; blended from the idle pose.</summary>
    private static Pose ActionPose(Pose idle, string act, float t, float e, bool isSpeaking, float mouthOpen01,
        float lookAngle, float cameraAngle, string? line, int turnSeed, string emo = "")
    {
        var p = idle;
        var targetSide = Math.Clamp(lookAngle, -0.9f, 0.9f);

        if (IsPropUse(act))
            return PropUsePose(p, act, t, e, targetSide);

        if (act.Contains("pray") || act.Contains("namaste"))
        {
            // Palms pressed together in front of the chest, fingers up.
            p.LFwd = p.RFwd = 0.45f;
            p.LOut = p.ROut = -0.68f;
            p.LElbow = p.RElbow = 1.8f;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.05f;
            p.HeadX = 0.16f + MathF.Sin(t * 2f) * 0.03f;
        }
        else if (act.Contains("danc") || act.Contains("jump"))
        {
            // Only for an explicit "(dancing)" / "(jumping)" tag in the script.
            var s = MathF.Sin(t * 6.5f);
            p.Lift += MathF.Abs(s) * 0.14f;
            p.BodyZ = MathF.Sin(t * 3.25f) * 0.12f;
            p.LFwd = 1.9f - s * 0.35f;
            p.RFwd = 1.9f + s * 0.35f;
            p.LOut = p.ROut = 0.3f;
            p.LElbow = p.RElbow = 0.9f;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.3f;
            p.LKnee = 0.25f + MathF.Max(0f, s) * 0.35f;
            p.RKnee = 0.25f + MathF.Max(0f, -s) * 0.35f;
        }
        else if (act.Contains("laugh"))
        {
            // Hands on the belly, head thrown back, shoulders shaking — then folding forward with it.
            var fold = Smooth01((e - 0.9f) / 0.5f) * (0.5f + 0.5f * MathF.Sin(e * 1.3f));
            p.Lift += MathF.Abs(MathF.Sin(t * 10f)) * 0.016f;
            p.HeadX = Mathf.Lerp(-0.2f, 0.12f, fold) + MathF.Sin(t * 10f) * 0.035f;
            p.BodyX = Mathf.Lerp(-0.06f, 0.2f, fold);
            p.LFwd = p.RFwd = 0.22f;
            p.LOut = p.ROut = -0.18f;
            p.LElbow = p.RElbow = 1.35f;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.25f;
            p.LKnee = p.RKnee = 0.12f * fold;
        }
        else if (act.Contains("slapforehead") || act.Contains("facepalm"))
        {
            // Palm to forehead, head drops into it, then a slow disbelieving shake.
            var shake = Smooth01((e - 0.45f) / 0.3f);
            p.RFwd = 1.3f;
            p.ROut = 0.28f;
            p.RSwing = -0.99f;
            p.RElbow = 1.76f;
            p.RPalm = 0.2f;
            p.RCurl = p.RIndex = 0.12f;
            p.HeadX = 0.26f;
            p.HeadY = MathF.Sin(e * 3.2f) * 0.12f * shake;
            p.BodyX = 0.1f;
            p.LOut = 0.04f;
        }
        else if (StrikeTiming.IsPunch(act))
        {
            p = PunchPose(p, e, targetSide);
        }
        else if (StrikeTiming.IsKick(act))
        {
            p = KickPose(p, e, targetSide);
        }
        else if (act.Contains("shockedfall") && !isSpeaking)
        {
            p = KnockedDownPose(p, e + 0.25f, targetSide);
        }
        else if (act.Contains("point") || act.Contains("banging"))
        {
            // Turn a little toward the person and jab at them on the stressed words.
            var strike = act.Contains("banging");
            var jab = strike ? MathF.Sin(t * 14f) : Beat(t, 0.85f, turnSeed * 0.31f);
            p.Yaw = targetSide * 0.45f;
            p.HeadY = targetSide * 0.45f;
            p.RFwd = 1.42f + (strike ? jab * 0.2f : jab * 0.1f);
            p.ROut = 0.05f + targetSide * 0.35f;
            p.RElbow = strike ? 0.7f - jab * 0.6f : 0.12f + (1f - jab) * 0.15f;
            p.RCurl = 1.6f;
            p.RIndex = strike ? 1.6f : 0f;
            p.BodyX = 0.1f;
            p.LOut = 0.12f;
        }
        else if (act.Contains("slap"))
        {
            p.RFwd = 2.35f;
            p.ROut = 0.25f;
            p.RElbow = 0.35f;
            p.RCurl = p.RIndex = 0.05f;
            p.HeadX = 0.26f;
        }
        else if (act.Contains("shock") || act.Contains("startle"))
        {
            // A real startle, not a pratfall: a fast flinch half a step back with both palms coming up in front of the
            // chest, then within a second a breath out. Surprise settles with a hand on the heart; fear keeps both
            // hands at the chest, hunched, with a slight tremble.
            var scared = emo.Contains("scared") || emo.Contains("fear");
            var flinch = Smooth01(e / 0.12f);
            var settle = Smooth01((e - 0.7f) / 0.8f);
            var jolt = flinch * (1f - settle);
            p.BodyX = -0.12f * jolt + (scared ? 0.05f : -0.02f) * settle;
            p.Lean = -0.07f * flinch;
            p.Lift -= 0.02f * jolt;
            p.LKnee = p.RKnee = 0.06f + 0.1f * jolt;
            p.HeadX = -0.15f * jolt + (scared ? 0.06f : -0.03f) * settle;

            // Flinch: palms out in front of the chest, fingers spread (solved for the adult arm).
            static float To(float from, float flinchTo, float settleTo, float f, float s) => Mathf.Lerp(Mathf.Lerp(from, flinchTo, f), settleTo, s);
            p.RFwd = To(p.RFwd, 0.43f, scared ? 0.03f : 0.15f, flinch, settle);
            p.ROut = To(p.ROut, 0.39f, scared ? 0.71f : 0.31f, flinch, settle);
            p.RSwing = To(p.RSwing, -0.5f, scared ? -1.15f : -0.85f, flinch, settle);
            p.RElbow = To(p.RElbow, 1.65f, scared ? 1.74f : 1.94f, flinch, settle);
            p.RPalm = To(p.RPalm, 0.9f, 0.05f, flinch, settle);
            p.RCurl = p.RIndex = To(p.RCurl, 0.1f, scared ? 1.0f : 0.45f, flinch, settle);
            p.LFwd = To(p.LFwd, 0.43f, scared ? 0.03f : 0.05f, flinch, settle);
            p.LOut = To(p.LOut, 0.39f, scared ? 0.71f : 0.08f, flinch, settle);
            p.LSwing = To(p.LSwing, -0.5f, scared ? -1.15f : 0f, flinch, settle);
            p.LElbow = To(p.LElbow, 1.65f, scared ? 1.74f : 0.25f, flinch, settle);
            p.LPalm = To(p.LPalm, 0.9f, 0f, flinch, settle);
            p.LCurl = p.LIndex = To(p.LCurl, 0.1f, scared ? 1.0f : 0.55f, flinch, settle);
            if (scared)
            {
                var tremble = MathF.Sin(t * 23f) * 0.012f * settle;
                p.LElbow += tremble;
                p.RElbow -= tremble;
                p.HeadZ += MathF.Sin(t * 19f) * 0.01f * settle;
            }
        }
        else if (act.Contains("hit") && !isSpeaking)
        {
            // Hit by the speaker's punches: the listener's clock runs 0.25 s behind the line, so add it back to land
            // each recoil on the frame the fist arrives.
            p = HitByPunchesPose(p, e + 0.25f, targetSide);
        }
        else if (act.Contains("hit"))
        {
            // Recoil from a blow, hands flung up, fingers spread.
            var recoil = Smooth01(e / 0.18f);
            p.BodyX = -0.24f * recoil;
            p.Lean = -0.08f * recoil;
            p.LFwd = p.RFwd = 1.6f;
            p.LOut = p.ROut = 0.35f;
            p.LElbow = p.RElbow = 1.1f;
            p.LPalm = p.RPalm = 1f;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0f;
            p.HeadX = -0.18f;
        }
        else if (act.Contains("doubletake"))
        {
            // Glance at them, look away as if nothing happened, then snap back with the whole body.
            var glance = Smooth01(e / 0.2f) * (1f - Smooth01((e - 0.35f) / 0.15f));
            var snap = Smooth01((e - 0.7f) / 0.1f);
            p.HeadY = targetSide * (0.55f * glance + 0.95f * snap) + (1f - snap) * (1f - glance) * -targetSide * 0.25f;
            p.Yaw = targetSide * 0.3f * snap;
            p.BodyX = -0.14f * snap;
            p.Lean = -0.06f * snap;
            p.HeadX = -0.1f * snap;
            p.LFwd = p.RFwd = 0.05f + 0.3f * snap;
            p.LOut = p.ROut = 0.08f + 0.25f * snap;
            p.LElbow = p.RElbow = 0.2f + 1.1f * snap;
            p.LPalm = p.RPalm = snap;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.55f - 0.5f * snap;
        }
        else if (act.Contains("shrug"))
        {
            // Forearms out, palms up, head tilted: "what can I do?"
            var up = Smooth01(e / 0.3f);
            p.LFwd = p.RFwd = 0.12f;
            p.LOut = p.ROut = 0.08f + 0.35f * up;
            p.LElbow = p.RElbow = 0.2f + 1.25f * up;
            p.LPalm = p.RPalm = up;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.55f - 0.4f * up;
            p.HeadZ = 0.18f * up;
            p.HeadX = -0.05f * up;
            p.Lift += 0.025f * up;
        }
        else if (act.Contains("headshake"))
        {
            // "No no no": head shakes, one palm out toward them.
            p.HeadY = idle.HeadY + MathF.Sin(e * 7.5f) * 0.24f;
            p.HeadX = 0.06f;
            p.RFwd = 0.55f;
            p.ROut = 0.1f;
            p.RElbow = 1.1f;
            p.RPalm = 0.75f;
            p.RCurl = p.RIndex = 0.05f;
        }
        else if (act.Contains("nod"))
        {
            p.HeadX = 0.13f * (0.5f - 0.5f * MathF.Cos(e * 7f));
        }
        else if (act.Contains("deadpan") || act.Contains("stare"))
        {
            // Dead still, looking straight down the lens.
            p.HeadY = Math.Clamp(cameraAngle, -1.1f, 1.1f);
            p.HeadX = 0f;
            p.HeadZ = 0f;
            p.BodyZ = 0f;
            p.Lateral = 0f;
            p.LFwd = p.RFwd = 0.03f;
            p.LOut = p.ROut = 0.06f;
            p.LElbow = p.RElbow = 0.1f;
        }
        else if (act.Contains("think"))
        {
            // Finger and thumb on the chin, the other arm folded under it.
            p.RFwd = 0.67f;
            p.ROut = 0.5f;
            p.RSwing = -1.2f;
            p.RElbow = 2.17f;
            p.RCurl = 1.2f;
            p.RIndex = 0.5f;
            p.LFwd = 0.2f;
            p.LOut = -0.3f;
            p.LElbow = 1.55f;
            p.LCurl = p.LIndex = 0.6f;
            p.HeadZ = 0.12f;
            p.HeadX = -0.08f;
            p.HeadY = idle.HeadY * 0.3f + MathF.Sin(t * 0.5f) * 0.1f;
        }
        else if (act.Contains("celebrat"))
        {
            // Fists up with a few pumps, then held high — no hopping.
            var pump = MathF.Sin(e * 9f) * (1f - Smooth01((e - 1.2f) / 0.4f));
            p.LFwd = p.RFwd = 2.65f;
            p.LOut = p.ROut = 0.25f;
            p.LElbow = p.RElbow = 0.45f + pump * 0.35f;
            p.LCurl = p.RCurl = p.LIndex = p.RIndex = 1.6f;
            p.HeadX = -0.12f;
            p.Lift += 0.015f;
        }
        else if (act.Contains("wav"))
        {
            // Hand up beside the head, palm out, forearm rocking side to side.
            p.RFwd = 1.3f;
            p.ROut = 0.55f + MathF.Sin(t * 7f) * 0.18f;
            p.RElbow = 1.45f;
            p.RPalm = 0.9f;
            p.RCurl = p.RIndex = 0.05f;
            p.HeadY = targetSide * 0.6f;
        }
        else if (isSpeaking)
        {
            p = TalkingPose(p, t, mouthOpen01, targetSide, line, turnSeed);
        }

        return p;
    }

    /// <summary>
    /// Ordinary talking: forearms come up in front of the body and the hands rise on the stressed words and settle
    /// between them, with a small nod on each beat. The style comes from the line itself (a question opens the palms,
    /// an exclamation points) or the line's seed.
    /// </summary>
    private static Pose TalkingPose(Pose p, float t, float mouthOpen01, float targetSide, string? line, int turnSeed)
    {
        var text = line ?? string.Empty;
        var style = text.Contains('?') ? TalkStyle.OpenPalms
            : text.Contains('!') && turnSeed % 2 == 0 ? TalkStyle.Insist
            : (TalkStyle)(Math.Abs(turnSeed * 7 + 3) % 3);
        var period = 0.95f + (Math.Abs(turnSeed) % 5) * 0.09f;
        var phase = (Math.Abs(turnSeed) % 7) * 0.13f;
        var beat = Beat(t, period, phase) * (0.65f + 0.35f * Math.Clamp(mouthOpen01 * 1.6f, 0f, 1f));
        var offBeat = Beat(t, period, phase + 0.5f);

        p.HeadX += 0.045f * beat;
        p.HeadZ += MathF.Sin(t * 0.8f + phase) * 0.035f;
        p.BodyX += 0.03f;
        p.Lean = 0.05f;

        switch (style)
        {
            case TalkStyle.Explain:
                p.LFwd = 0.2f;
                p.RFwd = 0.22f;
                p.LOut = p.ROut = 0.16f;
                p.LElbow = 1.0f + 0.25f * offBeat;
                p.RElbow = 1.05f + 0.35f * beat;
                p.LPalm = p.RPalm = 0.55f;
                p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.3f;
                break;
            case TalkStyle.RightHand:
                p.RFwd = 0.28f;
                p.ROut = 0.12f;
                p.RElbow = 1.15f + 0.4f * beat;
                p.RPalm = 0.45f;
                p.RCurl = p.RIndex = 0.35f;
                break;
            case TalkStyle.LeftHand:
                p.LFwd = 0.28f;
                p.LOut = 0.12f;
                p.LElbow = 1.15f + 0.4f * beat;
                p.LPalm = 0.45f;
                p.LCurl = p.LIndex = 0.35f;
                break;
            case TalkStyle.OpenPalms:
                p.LFwd = p.RFwd = 0.15f;
                p.LOut = p.ROut = 0.3f + 0.08f * beat;
                p.LElbow = p.RElbow = 1.3f + 0.15f * beat;
                p.LPalm = p.RPalm = 1f;
                p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.12f;
                p.HeadZ += 0.08f;
                break;
            case TalkStyle.Insist:
                // Index finger wagging at them on the beats.
                p.Yaw = targetSide * 0.25f;
                p.RFwd = 0.75f;
                p.ROut = 0.05f + targetSide * 0.25f;
                p.RElbow = 0.75f + 0.35f * beat;
                p.RCurl = 1.6f;
                p.RIndex = 0f;
                p.BodyX += 0.05f;
                break;
        }

        return p;
    }

    /// <summary>Actions that are about using the thing in the hand; they set the right arm themselves.</summary>
    private static bool IsPropUse(string act) =>
        act.Contains("sip") || act.Contains("drink") || act.Contains("eating") || act.Contains("callingphone")
        || act.Contains("sweep") || act.Contains("stir") || act.Contains("holdingmic") || act.Contains("aarti")
        || act.Contains("cutting") || act.Contains("combing") || act.Contains("spraying") || act.Contains("showingkey")
        || act.Contains("writingboard") || act.Contains("playingflute") || act.Contains("examining") || act.Contains("carry");

    /// <summary>Using a prop: a sip every few seconds, a phone at the ear, sweeping low with the broom, stirring a pot.</summary>
    /// <summary>Fists up at the chin, elbows in: the stance between strikes.</summary>
    private static void Guard(ref Pose p)
    {
        p.LFwd = p.RFwd = 0.55f;
        p.LOut = p.ROut = 0.42f;
        p.LSwing = p.RSwing = -0.7f;
        p.LElbow = p.RElbow = 2.0f;
        p.LPalm = p.RPalm = 0.2f;
        p.LCurl = p.RCurl = p.LIndex = p.RIndex = 1.6f;
    }

    /// <summary>
    /// A straight right punch on the strike clock: draw the fist back with the shoulder, then step in and drive it
    /// out toward the other person in a tenth of a second, and come back to guard. Up to three, then hold the guard.
    /// </summary>
    private static Pose PunchPose(Pose p, float e, float targetSide)
    {
        var u = StrikeTiming.Phase(e, StrikeTiming.PunchPeriod, StrikeTiming.MaxPunches);
        var draw = Smooth01(u / 0.26f);
        var drive = Smooth01((u - 0.28f) / 0.12f);
        var back = Smooth01((u - 0.52f) / 0.34f);
        var extend = drive * (1f - back);
        var cock = draw * (1f - drive);

        Guard(ref p);
        p.RFwd = Mathf.Lerp(0.55f - 0.35f * cock, 1.5f, extend);
        p.ROut = Mathf.Lerp(0.42f, 0.05f + targetSide * 0.3f, extend);
        p.RSwing = Mathf.Lerp(-0.7f, 0f, extend);
        p.RElbow = Mathf.Lerp(2.0f + 0.15f * cock, 0.08f, extend);
        p.Yaw = targetSide * (0.5f - 0.18f * cock + 0.22f * extend);
        p.HeadY = targetSide * 0.4f;
        p.HeadX = 0.06f;
        p.BodyX = 0.08f + 0.12f * extend;
        p.Advance = 0.24f * extend;
        p.LLegX = -0.22f * extend;
        p.RLegX = 0.2f * extend;
        p.LKnee = 0.12f + 0.25f * extend;
        p.RKnee = 0.12f;
        return p;
    }

    /// <summary>A front kick: knee up to the chest, snap the foot out at them leaning back for balance, set it down.</summary>
    private static Pose KickPose(Pose p, float e, float targetSide)
    {
        var u = StrikeTiming.Phase(e, StrikeTiming.KickPeriod, 1);
        var chamber = Smooth01(u / 0.3f);
        var snap = Smooth01((u - 0.32f) / 0.13f);
        var down = Smooth01((u - 0.62f) / 0.4f);
        var lift = chamber * (1f - down);
        var extend = snap * (1f - down);

        Guard(ref p);
        p.Yaw = targetSide * 0.75f;
        p.HeadY = targetSide * 0.2f;
        p.RLegX = -1.0f * lift - 0.4f * extend;
        p.RKnee = Mathf.Lerp(1.5f * lift, 0.08f, extend);
        p.LKnee = 0.18f * lift;
        p.BodyX = 0.05f * lift - 0.24f * extend;
        p.HeadX = 0.12f * extend;
        p.Advance = 0.1f * extend;
        p.Lift -= 0.02f * lift;
        return p;
    }

    /// <summary>
    /// Taking the speaker's punches: on each impact the head snaps back and away, the body rocks back and they are
    /// knocked a little further back each time, hands half up in a broken guard.
    /// </summary>
    private static Pose HitByPunchesPose(Pose p, float lineElapsed, float targetSide)
    {
        var since = StrikeTiming.SinceImpact(lineElapsed, StrikeTiming.PunchPeriod, StrikeTiming.PunchImpact, StrikeTiming.MaxPunches);
        var landed = StrikeTiming.Landed(lineElapsed, StrikeTiming.PunchPeriod, StrikeTiming.PunchImpact, StrikeTiming.MaxPunches);
        var recoil = since < 0f ? 0f : Smooth01(since / 0.05f) * MathF.Exp(-since * 4.5f);
        var pushed = since < 0f ? 0f : (landed - 1) + Smooth01(since / 0.15f);

        Guard(ref p);
        p.LFwd = p.RFwd = Mathf.Lerp(0.55f, 1.1f, recoil);
        p.LElbow = p.RElbow = Mathf.Lerp(2.0f, 1.0f, recoil);
        p.LPalm = p.RPalm = recoil;
        p.LCurl = p.RCurl = p.LIndex = p.RIndex = Mathf.Lerp(1.6f, 0.1f, recoil);
        p.Yaw = targetSide * 0.35f;
        p.HeadX = -0.32f * recoil;
        p.HeadY = targetSide * (0.35f - 0.75f * recoil);
        p.HeadZ = 0.12f * recoil * MathF.Sign(targetSide == 0f ? 1f : targetSide);
        p.BodyX = -0.26f * recoil + 0.04f;
        p.Advance = -0.07f * pushed - 0.1f * recoil;
        p.LKnee = p.RKnee = 0.12f + 0.22f * recoil;
        p.Lift -= 0.03f * recoil;
        return p;
    }

    /// <summary>Kicked (or thrown by a fright): knocked back hard on the impact, then dropping into a crouch, one hand down.</summary>
    private static Pose KnockedDownPose(Pose p, float lineElapsed, float targetSide)
    {
        var since = lineElapsed - StrikeTiming.KickImpact;
        if (since < 0f) return p;
        var knock = Smooth01(since / 0.12f);
        var fall = Smooth01((since - 0.1f) / 0.45f);
        p.Yaw = targetSide * 0.3f;
        p.Advance = -0.5f * knock;
        p.BodyX = Mathf.Lerp(-0.35f * knock, 0.35f, fall);
        p.HeadX = Mathf.Lerp(-0.3f * knock, 0.2f, fall);
        p.LLegX = p.RLegX = -0.95f * fall;
        p.LKnee = p.RKnee = 0.2f * knock + 1.7f * fall;
        p.Lift -= 0.3f * fall;
        p.LFwd = p.RFwd = Mathf.Lerp(1.4f, 0.7f, fall);
        p.LOut = p.ROut = 0.35f;
        p.LElbow = p.RElbow = Mathf.Lerp(1.0f, 0.15f, fall);
        p.LPalm = p.RPalm = 1f;
        p.LCurl = p.RCurl = p.LIndex = p.RIndex = 0.1f;
        return p;
    }

    private MeshInstance3D? _punchFlash;
    private MeshInstance3D? _kickFlash;

    /// <summary>A burst of light at the fist or foot for a tenth of a second as each strike lands.</summary>
    private void UpdateImpactFlash(string act, float lineElapsed)
    {
        var since = lineElapsed < 0f ? -1f : StrikeTiming.SinceImpactFor(StrikeTiming.IsKick(act) ? "kicking" : act, lineElapsed);
        var punch = StrikeTiming.IsPunch(act) && since is >= 0f and < 0.14f;
        var kick = StrikeTiming.IsKick(act) && since is >= 0f and < 0.14f;
        if (punch) _punchFlash ??= MakeFlash(_rightArm.Wrist, new Vector3(0f, -0.1f, 0f));
        if (kick) _kickFlash ??= MakeFlash(_rightLeg.Ankle, new Vector3(0f, -0.06f, 0.12f));
        ShowFlash(_punchFlash, punch, since);
        ShowFlash(_kickFlash, kick, since);
    }

    private static MeshInstance3D MakeFlash(Node3D parent, Vector3 offset)
    {
        var mat = SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.95f, 0.75f, 0.85f), 0.1f,
            emission: new Color(1f, 0.85f, 0.45f), emissionEnergy: 4f, unshaded: true);
        mat.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;
        var flash = new MeshInstance3D
        {
            Name = "ImpactFlash",
            Mesh = new SphereMesh { Radius = 0.09f, Height = 0.18f, RadialSegments = 8, Rings = 4 },
            MaterialOverride = mat,
            Position = offset,
            CastShadow = GeometryInstance3D.ShadowCastingSetting.Off,
            Visible = false
        };
        parent.AddChild(flash);
        return flash;
    }

    private static void ShowFlash(MeshInstance3D? flash, bool on, float since)
    {
        if (flash is null) return;
        flash.Visible = on;
        if (!on) return;
        var grow = 0.6f + since * 9f;
        flash.Scale = new Vector3(grow * 1.4f, grow, grow);
        if (flash.MaterialOverride is StandardMaterial3D m)
            m.AlbedoColor = new Color(1f, 0.95f, 0.75f, 0.9f * (1f - since / 0.14f));
    }

    private static Pose PropUsePose(Pose p, string act, float t, float e, float targetSide)
    {
        if (act.Contains("sip") || act.Contains("drink") || act.Contains("eating"))
        {
            // Glass up to the lips for a moment, then back down to the chest; the head tips back as they drink.
            var cyc = (e + 0.6f) % 3.4f;
            var up = Smooth01((cyc - 0.4f) / 0.35f) * (1f - Smooth01((cyc - 1.7f) / 0.4f));
            p.RFwd = Mathf.Lerp(0.3f, 1.08f, up);
            p.ROut = Mathf.Lerp(-0.05f, 0.47f, up);
            p.RSwing = Mathf.Lerp(0f, -1.15f, up);
            p.RElbow = Mathf.Lerp(1.35f, 1.78f, up);
            p.RPalm = 0.3f;
            p.RCurl = p.RIndex = 1.1f;
            p.HeadX = Mathf.Lerp(p.HeadX, -0.14f, up);
        }
        else if (act.Contains("callingphone"))
        {
            // Phone at the right ear, head tipped toward it, the other hand loose or gesturing on the beats.
            p.RFwd = 2.0f;
            p.ROut = -0.75f;
            p.RSwing = 0.82f;
            p.RElbow = 2.38f;
            p.RPalm = 0.15f;
            p.RCurl = p.RIndex = 1.05f;
            p.HeadZ = -0.18f;
            p.LElbow = 0.6f + 0.4f * Beat(t, 1.1f, 0.2f);
            p.LFwd = 0.15f;
            p.LPalm = 0.6f;
        }
        else if (act.Contains("sweep"))
        {
            // Bent over, both hands low on the broom, swishing side to side.
            var sw = MathF.Sin(t * 2.6f);
            p.BodyX = 0.32f;
            p.HeadX = 0.18f;
            p.Yaw = sw * 0.18f;
            p.RFwd = 0.55f;
            p.ROut = 0.05f + sw * 0.15f;
            p.RElbow = 0.5f;
            p.RCurl = p.RIndex = 1.45f;
            p.LFwd = 0.75f;
            p.LOut = -0.25f + sw * 0.1f;
            p.LElbow = 0.75f;
            p.LCurl = p.LIndex = 1.45f;
            p.LKnee = p.RKnee = 0.22f;
        }
        else if (act.Contains("stir"))
        {
            p.BodyX = 0.12f;
            p.HeadX = 0.2f;
            p.RFwd = 0.55f + MathF.Cos(t * 4f) * 0.08f;
            p.ROut = -0.05f + MathF.Sin(t * 4f) * 0.1f;
            p.RElbow = 1.25f;
            p.RCurl = p.RIndex = 1.4f;
        }
        else if (act.Contains("holdingmic"))
        {
            p.RFwd = 0.89f;
            p.ROut = 0.36f;
            p.RSwing = -1.0f;
            p.RElbow = 1.78f;
            p.RCurl = p.RIndex = 1.4f;
            p.LElbow = 0.9f + 0.35f * Beat(t, 1f, 0.3f);
            p.LFwd = 0.2f;
            p.LOut = 0.2f;
            p.LPalm = 0.8f;
        }
        else if (act.Contains("aarti"))
        {
            // The plate goes round in slow circles in front of the face; the other hand rings a bell.
            p.RFwd = 0.75f + MathF.Sin(t * 2.6f) * 0.2f;
            p.ROut = 0.05f + MathF.Cos(t * 2.6f) * 0.22f;
            p.RElbow = 1.4f;
            p.RPalm = 1f;
            p.RCurl = p.RIndex = 0.3f;
            p.LFwd = 0.55f;
            p.LOut = 0.15f;
            p.LElbow = 1.5f + MathF.Sin(t * 12f) * 0.08f;
            p.LCurl = p.LIndex = 1.2f;
            p.HeadX = 0.06f;
        }
        else if (act.Contains("cutting") || act.Contains("combing") || act.Contains("spraying") || act.Contains("examining"))
        {
            // Working on the person in front: hand out at their head height with small quick movements.
            var snip = act.Contains("examining") ? 0f : MathF.Sin(t * 9f);
            p.Yaw = targetSide * 0.4f;
            p.HeadY = targetSide * 0.35f;
            p.HeadX = 0.08f;
            p.RFwd = 1.2f + snip * 0.05f;
            p.ROut = -0.05f + targetSide * 0.2f;
            p.RElbow = 0.85f;
            p.RCurl = p.RIndex = 1.3f;
            p.LFwd = 1.0f;
            p.LOut = -0.05f;
            p.LElbow = 1.0f;
            p.LCurl = p.LIndex = 0.4f;
            p.BodyX = 0.08f;
        }
        else if (act.Contains("showingkey"))
        {
            p.Yaw = targetSide * 0.3f;
            p.RFwd = 1.15f;
            p.ROut = 0.1f + MathF.Sin(t * 7f) * 0.05f;
            p.RElbow = 1.0f;
            p.RCurl = p.RIndex = 1.2f;
        }
        else if (act.Contains("writingboard"))
        {
            p.RFwd = 1.9f;
            p.ROut = 0.2f + MathF.Sin(t * 5f) * 0.15f;
            p.RElbow = 0.4f;
            p.RCurl = p.RIndex = 1.3f;
            p.HeadX = -0.1f;
        }
        else if (act.Contains("playingflute"))
        {
            p.RFwd = 1.04f;
            p.LFwd = 1.05f;
            p.ROut = -0.08f;
            p.RSwing = -0.44f;
            p.LOut = -0.75f;
            p.RElbow = 2.03f;
            p.LElbow = 1.7f;
            p.RCurl = p.LCurl = 0.9f;
            p.RIndex = p.LIndex = 0.5f + MathF.Sin(t * 8f) * 0.3f;
            p.HeadZ = 0.12f;
        }
        else
        {
            // "carrying": held out a little in front, ready to hand over.
            p.RFwd = 0.45f;
            p.ROut = 0.05f;
            p.RElbow = 1.25f;
            p.RPalm = 0.6f;
            p.RCurl = p.RIndex = 1.1f;
        }
        return p;
    }

    /// <summary>The right arm while simply holding something.</summary>
    private static void ApplyHold(ref Pose p, PropGrip grip, float t)
    {
        switch (grip)
        {
            case PropGrip.Level:
                p.RFwd = 0.3f; p.ROut = -0.05f; p.RElbow = 1.35f; p.RPalm = 0.3f; p.RCurl = p.RIndex = 1.1f;
                break;
            case PropGrip.Plate:
                p.RFwd = 0.35f; p.ROut = 0.05f; p.RElbow = 1.5f; p.RPalm = 1f; p.RCurl = p.RIndex = 0.2f;
                break;
            case PropGrip.Hang:
                // Arm straight down, held a little away from the leg by the weight.
                p.RFwd = 0.02f; p.ROut = 0.2f; p.RElbow = 0.05f; p.RPalm = 0f; p.RCurl = p.RIndex = 1.45f;
                p.BodyZ += 0.04f;
                break;
            case PropGrip.Upright:
                p.RFwd = 0.2f; p.ROut = 0.14f; p.RElbow = 1.05f; p.RPalm = 0f; p.RCurl = p.RIndex = 1.5f;
                break;
            default:
                p.RFwd = 0.25f; p.ROut = 0f; p.RElbow = 1.2f; p.RPalm = 0.2f; p.RCurl = p.RIndex = 1.3f;
                break;
        }
    }

    /// <summary>Keeps vessels, plates, hanging buckets and poles upright in the world however the wrist turns.</summary>
    private void LevelHeldProp(float yaw)
    {
        if (_held is null || _held.Grip == PropGrip.Hand) return;
        var scale = _held.Root.GlobalBasis.Scale;
        var tilt = _held.Grip == PropGrip.Upright ? _propTilt : 0f;
        _held.Root.GlobalBasis = Basis.FromEuler(new Vector3(tilt, yaw, 0f)).Scaled(scale);
    }

    /// <summary>
    /// Swaps the procedural body for an imported model: the procedural body is hidden but still posed (so the
    /// director's blocking and the camera work the same), and held props move to the model's right-hand bone.
    /// </summary>
    public void AttachKitModel(Node3D model)
    {
        _bodyPivot.Visible = false;
        var fitted = KitModels.Fit(model, 1.72f, byLongestSide: false, centreVertically: false);
        Root.AddChild(fitted);
        _kitAnim = new KitCharacterAnimator(model);

        var skeleton = FindSkeleton(model);
        if (skeleton is null) return;
        _kitPose = KitPoseRetargeter.TryCreate(skeleton, Root, _bodyPivot, _headPivot, _leftArm, _rightArm, _leftLeg, _rightLeg);
        GD.Print(_kitPose is null
            ? $"[AnimStudio] Kit model '{Name}': no arm bones recognised; it plays its own clips only."
            : $"[AnimStudio] Kit model '{Name}': built-in gestures on, {_kitPose.FingerBoneCount} finger bones.");
        for (var i = 0; i < skeleton.GetBoneCount(); i++)
        {
            var n = skeleton.GetBoneName(i).ToString().ToLowerInvariant().Replace("_", string.Empty).Replace(".", string.Empty);
            if (n.EndsWith("righthand") || n == "handr" || n.EndsWith("handright") || n == "rhand")
            {
                var attach = new BoneAttachment3D { Name = "KitHandSocket", BoneName = skeleton.GetBoneName(i) };
                skeleton.AddChild(attach);
                _handSocket = attach;
                break;
            }
        }
    }

    private static Skeleton3D? FindSkeleton(Node n)
    {
        foreach (var c in n.GetChildren())
        {
            if (c is Skeleton3D s) return s;
            if (FindSkeleton(c) is { } found) return found;
        }
        return null;
    }

    /// <summary>
    /// Hanging cloth follows the legs: the hem tips with the average leg swing, flares as the legs part, and the
    /// saree's loose end sways behind with a slight delay.
    /// </summary>
    private void SwayCloth(float t, in Pose pose)
    {
        if (_hem is not null)
        {
            var spread = MathF.Abs(pose.LLegX - pose.RLegX);
            _hem.Rotation = new Vector3((pose.LLegX + pose.RLegX) * 0.3f - pose.BodyX * 0.5f + MathF.Sin(t * 1.1f) * 0.012f, 0f, -pose.BodyZ * 0.6f);
            _hem.Scale = new Vector3(1f + spread * 0.25f, 1f, 1f + spread * 0.45f);
        }

        if (_palluTail is not null)
        {
            var walk = MathF.Abs(pose.LLegX - pose.RLegX);
            _palluTail.Rotation = new Vector3(0.1f + walk * 0.35f + MathF.Sin(t * 1.3f - 0.6f) * 0.05f - pose.BodyX * 0.8f, 0f,
                MathF.Sin(t * 0.9f) * 0.04f - pose.BodyZ * 0.8f);
        }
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
            lift = -0.13f - LegExtra + MathF.Abs(MathF.Sin(t * 9f)) * 0.03f;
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
            lift = 0.04f - LegExtra + breath;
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
        _leftArm.Apply(-leftArmX, -leftArmZ, 0.3f, 0f, 0.6f, 0.5f);
        _rightArm.Apply(-rightArmX, rightArmZ, 0.3f, 0f, 0.6f, 0.5f);
        _leftLeg.Apply(0f, 0.12f, legZ);
        _rightLeg.Apply(0f, 0.18f, legZ);
        if (_hem is not null)
        {
            _hem.Rotation = Vector3.Zero;
            _hem.Scale = Vector3.One;
        }

        // Sleep-talking moves the jaw with the voice; otherwise a slow snore.
        var jaw = isSpeaking
            ? Math.Clamp(mouthOpen01 * 0.9f + 0.06f, 0.05f, 0.6f)
            : 0.06f + MathF.Max(0f, MathF.Sin(t * 1.5f)) * 0.12f;
        _face.Apply(FaceExpression.Neutral with
        {
            Jaw = jaw,
            LidClose = lids > 0.5f ? 1f : -0.9f,
            BrowRaise = browY > 0f ? 1f : 0f,
            Smile = 0f
        });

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
        // A line that names no prop keeps the one the look gives the character (Rudra and his hammer).
        if (string.IsNullOrWhiteSpace(propKind) && !string.IsNullOrWhiteSpace(CarryProp)) propKind = CarryProp;
        var normalized = string.IsNullOrWhiteSpace(propKind) ? "none" : propKind.Trim();
        if (string.Equals(normalized, _activeProp, StringComparison.OrdinalIgnoreCase))
            return;

        _activeProp = normalized;
        _held = null;
        foreach (var child in _handSocket.GetChildren())
            child.QueueFree();

        if (string.Equals(normalized, "none", StringComparison.OrdinalIgnoreCase) || normalized.Equals("cape", StringComparison.OrdinalIgnoreCase))
            return;

        // A prop from the project's 3D Kit: its imported model, or a built-in prop in its colour.
        if (KitProps is not null && KitProps.TryGetValue(normalized, out var kit))
        {
            _held = BuildKitProp(kit);
            if (_held is not null) return;
        }

        var id = PropLibrary.Normalize(normalized);
        if (id is not null)
            _held = PropLibrary.Build(_handSocket, id);
    }

    private HeldProp? BuildKitProp(JobKitProp kit)
    {
        var baseId = PropLibrary.Normalize(kit.BaseProp);
        var tint = string.IsNullOrWhiteSpace(kit.ColorHex) ? (Color?)null : SceneColorUtility.ParseHex(kit.ColorHex, Colors.White);
        var model = KitModels.LoadGlb(kit.ModelPath);
        if (model is not null)
        {
            var grip = Enum.TryParse<PropGrip>(kit.Grip, true, out var g) ? g : PropGrip.Hand;
            var fitted = KitModels.Fit(model, (float)Math.Clamp(kit.SizeMeters, 0.03, 3.0), byLongestSide: true,
                centreVertically: grip is PropGrip.Hand or PropGrip.Level or PropGrip.Upright);
            var root = new Node3D { Name = "Prop_" + kit.Id, Scale = Vector3.One * (float)Math.Clamp(kit.Scale, 0.1, 5.0) };
            root.AddChild(fitted);
            fitted.Position = grip switch
            {
                PropGrip.Hang => new Vector3(0f, -(float)kit.SizeMeters, 0.02f),
                PropGrip.Plate => new Vector3(0f, 0.02f, 0.06f),
                _ => new Vector3(0f, 0f, 0.05f)
            };
            _handSocket.AddChild(root);
            return new HeldProp(root, grip, kit.Id);
        }
        return baseId is null ? null : PropLibrary.Build(_handSocket, baseId, tint, (float)Math.Clamp(kit.Scale, 0.1, 5.0));
    }
}

internal static class CharacterRigBuilder
{
    public static ArticulatedCharacterRig Build(
        Node3D parent,
        JobCharacter spec,
        Color fallbackColor,
        Vector3 homePos,
        float facingYawDeg,
        float size = 1f)
    {
        var robeColor = SceneColorUtility.ParseHex(spec.RobeHex, fallbackColor);
        var role = (spec.Role ?? "ComicBobble").Trim();
        var skinTone = role.Equals("Divine", StringComparison.OrdinalIgnoreCase)
            ? new Color(0.45f, 0.68f, 0.95f)
            : new Color(0.89f, 0.69f, 0.54f);
        if (!string.IsNullOrWhiteSpace(spec.SkinHex)) skinTone = SceneColorUtility.ParseHex(spec.SkinHex, skinTone);
        var darkTone = robeColor.Darkened(0.48f);
        var goldMat = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f,
            emission: new Color(0.96f, 0.72f, 0.16f), emissionEnergy: 0.45f);
        var costume = CostumeBuilder.Resolve(spec, robeColor);
        // Giants (rakshasas) get a deeper skin tone so they read as a different, larger being.
        if (costume.Scale > 1.3f && !role.Equals("Divine", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(spec.SkinHex))
            skinTone = new Color(0.62f, 0.42f, 0.30f);
        // A size chosen in the placement editor scales the whole figure, and with it reach, walks and framing.
        if (size is > 0f and not 1f) costume = costume with { Scale = costume.Scale * size };
        var isWoman = costume.Saree || role.Equals("NobleWoman", StringComparison.OrdinalIgnoreCase);
        var headwear = LookDressing.ReadHeadwear(spec.Headwear);
        var roleCrown = role.Equals("KingCrown", StringComparison.OrdinalIgnoreCase) || role.Equals("Divine", StringComparison.OrdinalIgnoreCase);
        var hasCrown = LookDressing.WearsCrown(roleCrown, headwear);
        // The look's headwear wins: a turban when it names one, none under a helmet or a bare head.
        if (headwear == LookDressing.Headwear.Turban && !costume.Turban) costume = costume with { Turban = true };
        if (headwear is LookDressing.Headwear.Helmet or LookDressing.Headwear.None && costume.Turban) costume = costume with { Turban = false };
        // Skin: fine pore texture that travels with the body, plus a little subsurface scattering so it glows like skin.
        var skinMat = SurfaceTextures.Create(Surface.Skin, skinTone, 0.5f, 0f, worldSpace: false);
        skinMat.SubsurfScatterEnabled = true;
        skinMat.SubsurfScatterStrength = 0.35f;
        skinMat.SubsurfScatterSkinMode = true;
        var darkMat = SceneColorUtility.CreatePbrMaterial(darkTone, 0.52f, 0.1f);
        var garmentMat = CostumeBuilder.Cloth(costume.Garment, 0.6f);
        // Bare-chested epic heroes and giants show skin above the dhoti; everyone else wears the garment.
        var robeMat = costume.BareChest ? skinMat : garmentMat;
        var legMat = costume.Dhoti ? skinMat
            : costume.Kurta || costume.Western ? CostumeBuilder.Cloth(costume.LowerColor, 0.65f)
            : costume.Saree ? garmentMat
            : darkMat;
        var pelvisMat = costume.Dhoti ? CostumeBuilder.Cloth(costume.LowerColor, 0.7f)
            : costume.Western ? legMat
            : costume.Kurta || costume.Saree ? garmentMat
            : darkMat;
        var look = spec.Look ?? string.Empty;
        var footwear = BodyBuilder.ResolveFootwear(look, role, costume);
        var shoeColor = costume.ShoeColor ?? footwear switch
        {
            Footwear.Jutti => new Color(0.62f, 0.12f, 0.16f),
            Footwear.Sneaker => new Color(0.92f, 0.92f, 0.9f),
            _ => new Color(0.32f, 0.2f, 0.12f)
        };

        var root = new Node3D { Name = $"Char_{spec.Name}", Position = homePos, Scale = Vector3.One * costume.Scale };
        parent.AddChild(root);

        // Adult proportions: about six and a half heads tall, legs about half the height, fingertips at mid-thigh.
        // A child keeps a bigger head and shorter legs.
        var isChild = role.Equals("ChildDevotee", StringComparison.OrdinalIgnoreCase);
        var heightScale = isChild ? 0.82f : 1.0f;
        var legLength = isChild ? 0.8f : 1f;
        var hipHeight = BodyBuilder.HipHeight(legLength);
        var bodyPivot = new Node3D { Name = "BodyPivot", Position = new Vector3(0f, hipHeight, 0f) };
        root.AddChild(bodyPivot);

        // Legs: hip, knee and ankle, with feet or shoes. Dhoti legs show skin below the knee-length wrap.
        var leftLeg = BodyBuilder.BuildLeg(bodyPivot, -1f, legMat, legMat, skinMat, footwear, shoeColor, legLength);
        var rightLeg = BodyBuilder.BuildLeg(bodyPivot, 1f, legMat, legMat, skinMat, footwear, shoeColor, legLength);

        // Rounded torso with a tapered waist and neck, slimmer than the old toy build.
        var torsoScale = heightScale * costume.TorsoWidth * 0.86f;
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
        var hem = CostumeBuilder.DressLowerBody(bodyPivot, costume, torsoScale, hipHeight - BodyBuilder.HipHeight(0.758f));
        SceneColorUtility.AddMesh(bodyPivot, "Neck",
            new CylinderMesh { TopRadius = 0.07f, BottomRadius = 0.088f, Height = 0.17f, RadialSegments = 14 },
            skinMat, new Vector3(0f, 0.84f, 0f));
        SceneColorUtility.AddMesh(bodyPivot, "CollarSash",
            new TorusMesh { InnerRadius = 0.17f * torsoScale, OuterRadius = 0.23f * torsoScale, Rings = 24, RingSegments = 10 },
            costume.Jewellery || costume.BareChest ? goldMat : SceneColorUtility.CreatePbrMaterial(costume.Garment.Darkened(0.3f), 0.6f),
            new Vector3(0f, 0.75f, 0f), new Vector3(12f, 0f, 0f));

        // Arms: shoulder, elbow and wrist with fingered hands; short sleeves leave the forearm bare.
        var forearmMat = costume.ShortSleeves ? skinMat : robeMat;
        var leftArm = BodyBuilder.BuildArm(bodyPivot, -1f, robeMat, forearmMat, skinMat, torsoScale);
        var rightArm = BodyBuilder.BuildArm(bodyPivot, 1f, robeMat, forearmMat, skinMat, torsoScale);
        if (costume.Saree)
        {
            // Bangles at the wrists.
            var bangle = SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.76f, 0.24f), 0.24f, 0.88f);
            foreach (var arm in new[] { leftArm, rightArm })
                SceneColorUtility.AddMesh(arm.Elbow, "Bangles", new TorusMesh { InnerRadius = 0.058f, OuterRadius = 0.072f, Rings = 16, RingSegments = 6 },
                    bangle, new Vector3(0f, -0.235f, 0f), castShadow: false);
        }

        var palluTail = CostumeBuilder.DressUpperBody(bodyPivot, leftArm.Shoulder, rightArm.Shoulder, costume, torsoScale);
        if (spec.Armour == true)
        {
            // The shoulder cloth would cut across the breastplate.
            bodyPivot.GetNodeOrNull<Node3D>("Angavastram")?.QueueFree();
            LookDressing.AttachArmour(bodyPivot, leftArm.Shoulder, rightArm.Shoulder, roleCrown, torsoScale);
        }
        if (LookDressing.HexOrNull(spec.CapeHex) is { } capeColour) LookDressing.AttachCape(bodyPivot, capeColour, torsoScale);
        if (LookDressing.HexOrNull(spec.SashHex) is { } scarfColour) LookDressing.AttachScarf(bodyPivot, scarfColour, torsoScale);

        // Head at real size: the face is modelled at 0.5 m and scaled to about 0.3 m (a child's a little bigger),
        // a touch narrower than tall. The chin rests just above the collar.
        var headSize = isChild ? 0.7f : 0.6f;
        var headPivot = new Node3D
        {
            Name = "HeadPivot",
            Position = new Vector3(0f, 0.795f + 0.225f * headSize, 0f),
            Scale = new Vector3(0.93f * headSize, headSize, headSize)
        };
        bodyPivot.AddChild(headPivot);

        var hairOverride = string.IsNullOrWhiteSpace(spec.HairHex) ? (Color?)null : SceneColorUtility.ParseHex(spec.HairHex, Colors.Black);
        var face = FaceBuilder.Build(headPivot, skinMat, skinTone, costume, spec.Look ?? string.Empty, role, isWoman, hairOverride);

        // Glasses if requested
        if (spec.HasGlasses == true)
        {
            var frameMat = SceneColorUtility.CreatePbrMaterial(new Color(0.12f, 0.12f, 0.16f), 0.2f, 0.8f);
            SceneColorUtility.AddMesh(headPivot, "GlassL",
                new TorusMesh { InnerRadius = 0.045f, OuterRadius = 0.058f, Rings = 18, RingSegments = 8 },
                frameMat, new Vector3(-0.085f, 0.055f, 0.256f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
            SceneColorUtility.AddMesh(headPivot, "GlassR",
                new TorusMesh { InnerRadius = 0.045f, OuterRadius = 0.058f, Rings = 18, RingSegments = 8 },
                frameMat, new Vector3(0.085f, 0.055f, 0.256f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
        }

        // Headgear: the crown (the role's, unless the look says otherwise), a helmet, and a deity's halo.
        if (hasCrown) LookDressing.AttachCrown(headPivot, goldMat);
        if (headwear == LookDressing.Headwear.Helmet) LookDressing.AttachHelmet(headPivot);
        if (spec.Scar == true) LookDressing.AttachScar(headPivot);
        {
            if (role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
            {
                var haloMat = SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.82f, 0.30f), 0.1f, 0.9f,
                    emission: new Color(1f, 0.72f, 0.18f), emissionEnergy: 2.8f, unshaded: true);
                SceneColorUtility.AddMesh(headPivot, "DivineHalo",
                    new TorusMesh { InnerRadius = 0.36f, OuterRadius = 0.42f, Rings = 32, RingSegments = 10 },
                    haloMat, new Vector3(0f, 0.08f, -0.14f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
            }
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
            SpotRange = 7f,
            LightCullMask = ~StageEnvironmentBuilder.ShadowCatcherLayer
        };
        root.AddChild(spot);

        return new ArticulatedCharacterRig(
            spec.Name,
            spec.Slot,
            root,
            bodyPivot,
            headPivot,
            face,
            leftArm,
            rightArm,
            leftLeg,
            rightLeg,
            hem,
            palluTail,
            spot)
        {
            HomePos = homePos,
            FacingYawRad = Mathf.DegToRad(facingYawDeg),
            BodyScale = costume.Scale,
            LegExtra = hipHeight - BodyBuilder.HipHeight(0.758f),
            CarryProp = string.IsNullOrWhiteSpace(spec.Carry) ? null : spec.Carry.Trim()
        };
    }
}
