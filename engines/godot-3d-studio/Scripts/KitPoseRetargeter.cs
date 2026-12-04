using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Plays the built-in gestures on an imported humanoid (<c>.glb</c>) that has no clip for what the line asks for.
/// The procedural body is still posed every frame, hidden, so this copies it onto the model's skeleton:
/// <list type="bullet">
/// <item>the upper body takes the body pivot's lean and the head takes the head's turn and tilt;</item>
/// <item>each limb bone (upper arm, forearm, hand, thigh, shin) is turned so it points the way the matching
/// procedural limb points. Each turn starts from what the bone inherits from the bone above, so a bent elbow
/// doesn't twist the forearm.</item>
/// </list>
/// Works from the skeleton's rest pose, so a T-pose, an A-pose or arms-down rest all come out the same. Bones are
/// found by the names Mixamo, Ready Player Me, VRoid/VRM, Unreal and Blender rigs use; a skeleton without both arms
/// is left to its own clips.
/// </summary>
internal sealed class KitPoseRetargeter
{
    private sealed class Segment
    {
        public required int Bone;
        public Segment? Parent;
        /// <summary>For the spine and head: the procedural node whose turn the bone copies.</summary>
        public Node3D? TurnOf;
        /// <summary>For a limb: the procedural joints the bone should point from and to.</summary>
        public Node3D? From, To;
        /// <summary>The bone's own direction at rest, in skeleton space.</summary>
        public Vector3 RestDir;
        /// <summary>This frame's rotation of the bone away from its rest, in skeleton space.</summary>
        public Basis Turn = Basis.Identity;
    }

    /// <summary>One finger joint: bent toward the palm about a fixed axis, by a share of the finger's curl.</summary>
    private sealed class FingerJoint
    {
        public required int Bone;
        /// <summary>The curl axis in the bone's parent space at rest; a positive turn moves the tip toward the palm.</summary>
        public required Vector3 Axis;
        public required Quaternion RestRotation;
        /// <summary>How much of the finger's curl this joint takes; the three joints add up to a closed fist.</summary>
        public required float Share;
        /// <summary>The procedural knuckle (or thumb) whose curl this finger copies.</summary>
        public required Node3D Source;
        public required float SourceScale;
    }

    private readonly Skeleton3D _skeleton;
    private readonly Node3D _root;
    private readonly List<Segment> _segments;
    private readonly List<FingerJoint> _fingers;

    private KitPoseRetargeter(Skeleton3D skeleton, Node3D root, List<Segment> segments, List<FingerJoint> fingers)
    {
        _skeleton = skeleton;
        _root = root;
        _segments = segments;
        _fingers = fingers;
    }

    /// <summary>Finger bones found on the model, for the log.</summary>
    public int FingerBoneCount => _fingers.Count;

    public static KitPoseRetargeter? TryCreate(Skeleton3D skeleton, Node3D root, Node3D bodyPivot, Node3D headPivot,
        ArmRig leftArm, ArmRig rightArm, LegRig leftLeg, LegRig rightLeg)
    {
        var names = new string[skeleton.GetBoneCount()];
        for (var i = 0; i < names.Length; i++) names[i] = Normalize(skeleton.GetBoneName(i).ToString());

        int Find(params string[] candidates)
        {
            foreach (var c in candidates)
                for (var i = 0; i < names.Length; i++)
                    if (names[i] == c) return i;
            return -1;
        }

        var spine = Find("spine", "spine1", "spine01", "cspine", "upperbody", "torso");
        var head = Find("head", "chead");
        int[] Arm(string s, string side) =>
        [
            Find($"{side}arm", $"{side}upperarm", $"{s}upperarm", $"upperarm{s}", $"arm{s}", $"{s}arm"),
            Find($"{side}forearm", $"{side}lowerarm", $"{s}lowerarm", $"lowerarm{s}", $"forearm{s}", $"{s}forearm"),
            Find($"{side}hand", $"{s}hand", $"hand{s}")
        ];
        int[] Leg(string s, string side) =>
        [
            Find($"{side}upleg", $"{side}upperleg", $"{s}upperleg", $"upperleg{s}", $"thigh{s}", $"{s}thigh"),
            Find($"{side}leg", $"{side}lowerleg", $"{s}lowerleg", $"lowerleg{s}", $"calf{s}", $"shin{s}", $"{s}calf", $"{s}shin"),
            Find($"{side}foot", $"{s}foot", $"foot{s}")
        ];
        var la = Arm("l", "left");
        var ra = Arm("r", "right");
        if (la[0] < 0 || la[1] < 0 || ra[0] < 0 || ra[1] < 0) return null;
        var ll = Leg("l", "left");
        var rl = Leg("r", "right");

        Vector3 Origin(int bone) => skeleton.GetBoneGlobalRest(bone).Origin;
        Vector3 RestDir(int bone, int next)
        {
            if (next >= 0) return (Origin(next) - Origin(bone)).Normalized();
            // A hand with no mapped child: use its first child bone, if any.
            var children = skeleton.GetBoneChildren(bone);
            return children.Length > 0 ? (Origin(children[0]) - Origin(bone)).Normalized() : Vector3.Zero;
        }

        var segments = new List<Segment>();
        Segment? body = null;
        if (spine >= 0)
        {
            body = new Segment { Bone = spine, TurnOf = bodyPivot };
            segments.Add(body);
        }
        if (head >= 0) segments.Add(new Segment { Bone = head, TurnOf = headPivot });

        void Limb(int[] bones, Node3D[] joints, Segment? parent)
        {
            var above = parent;
            for (var k = 0; k < bones.Length && k + 1 < joints.Length; k++)
            {
                if (bones[k] < 0) break;
                var dir = RestDir(bones[k], k + 1 < bones.Length ? bones[k + 1] : -1);
                if (dir == Vector3.Zero) break;
                var seg = new Segment { Bone = bones[k], Parent = above, From = joints[k], To = joints[k + 1], RestDir = dir };
                segments.Add(seg);
                above = seg;
            }
        }

        Limb(la, [leftArm.Shoulder, leftArm.Elbow, leftArm.Wrist, leftArm.Fingers[1]], body);
        Limb(ra, [rightArm.Shoulder, rightArm.Elbow, rightArm.Wrist, rightArm.Fingers[1]], body);
        Limb(ll, [leftLeg.Hip, leftLeg.Knee, leftLeg.Ankle], null);
        Limb(rl, [rightLeg.Hip, rightLeg.Knee, rightLeg.Ankle], null);

        var fingers = new List<FingerJoint>();
        Hand(skeleton, Find, "l", "left", la[2], leftArm, fingers);
        Hand(skeleton, Find, "r", "right", ra[2], rightArm, fingers);
        return new KitPoseRetargeter(skeleton, root, segments, fingers);
    }

    /// <summary>
    /// Finds a hand's finger chains and works out, from the rig alone, which way each finger curls: the palm faces
    /// along <c>side × (across × along)</c>, where "across" runs from the index knuckle to the little finger's and
    /// "along" runs down the hand. Left and right hands are mirror images, so the side's sign picks the palm side
    /// whatever the rest pose.
    /// </summary>
    private static void Hand(Skeleton3D skeleton, Func<string[], int> find, string s, string side, int hand, ArmRig arm,
        List<FingerJoint> into)
    {
        if (hand < 0) return;
        int[] Chain(params string[] names)
        {
            var chain = new List<int>();
            for (var j = 1; j <= 3; j++)
            {
                var candidates = names.SelectMany(f => new[]
                {
                    $"{side}hand{f}{j}", $"{s}hand{f}{j}", $"{s}{f}{j}", $"{f}{j}{s}", $"{f}0{j}{s}", $"f{f}0{j}{s}",
                    $"finger{f}0{j}{s}", $"{side}{f}{j}"
                }).ToArray();
                var bone = find(candidates);
                if (bone < 0) break;
                chain.Add(bone);
            }
            return [.. chain];
        }

        var index = Chain("index");
        var middle = Chain("middle");
        var ring = Chain("ring");
        var little = Chain("pinky", "little");
        var thumb = Chain("thumb");

        var first = index.Length > 0 ? index : middle;
        var last = little.Length > 0 ? little : ring;
        if (first.Length == 0 || last.Length == 0 || first[0] == last[0]) return;

        Vector3 Origin(int bone) => skeleton.GetBoneGlobalRest(bone).Origin;
        var knuckles = (middle.Length > 0 ? Origin(middle[0]) : (Origin(first[0]) + Origin(last[0])) * 0.5f);
        var along = (knuckles - Origin(hand)).Normalized();
        var across = (Origin(last[0]) - Origin(first[0])).Normalized();
        var palm = (arm.Side * across.Cross(along)).Normalized();
        if (palm.LengthSquared() < 0.5f) return;

        // Index copies the procedural index (so it can point), the others the middle-to-little knuckles.
        (int[] Chain, Node3D Source, float Scale, float[] Shares)[] plan =
        [
            (index, arm.Fingers[0], 1f, [0.55f, 0.65f, 0.45f]),
            (middle, arm.Fingers[1], 1f, [0.55f, 0.65f, 0.45f]),
            (ring, arm.Fingers[2], 1f, [0.55f, 0.65f, 0.45f]),
            (little, arm.Fingers[3], 1f, [0.55f, 0.65f, 0.45f]),
            // The procedural thumb turns by 0.55 of the hand's curl; scaled back to the curl itself.
            (thumb, arm.Thumb, 1f / 0.55f, [0.2f, 0.35f, 0.3f]),
        ];

        foreach (var (chain, source, scale, shares) in plan)
        {
            for (var k = 0; k < chain.Length; k++)
            {
                var bone = chain[k];
                var next = k + 1 < chain.Length ? Origin(chain[k + 1]) : (Vector3?)null;
                var children = skeleton.GetBoneChildren(bone);
                var tip = next ?? (children.Length > 0 ? Origin(children[0]) : (Vector3?)null);
                var dir = tip is { } t ? (t - Origin(bone)).Normalized() : along;
                var axis = dir.Cross(palm);
                if (axis.LengthSquared() < 1e-4f) continue;

                var parent = skeleton.GetBoneParent(bone);
                var parentRest = parent >= 0 ? skeleton.GetBoneGlobalRest(parent).Basis.Orthonormalized() : Basis.Identity;
                into.Add(new FingerJoint
                {
                    Bone = bone,
                    Axis = (parentRest.Inverse() * axis).Normalized(),
                    RestRotation = skeleton.GetBoneRest(bone).Basis.Orthonormalized().GetRotationQuaternion(),
                    Share = shares[Math.Min(k, shares.Length - 1)],
                    Source = source,
                    SourceScale = scale
                });
            }
        }
    }

    /// <summary>Copies this frame's procedural pose onto the skeleton.</summary>
    public void Apply()
    {
        var toSkeleton = _skeleton.GlobalBasis.Orthonormalized().Inverse();
        var rootBasis = _root.GlobalBasis.Orthonormalized();

        foreach (var seg in _segments)
        {
            var rest = _skeleton.GetBoneGlobalRest(seg.Bone).Basis.Orthonormalized();
            var inherited = seg.Parent?.Turn ?? Basis.Identity;
            if (seg.TurnOf is not null)
            {
                // The node's turn away from the character's own facing, moved into skeleton space.
                var world = seg.TurnOf.GlobalBasis.Orthonormalized() * rootBasis.Inverse();
                seg.Turn = toSkeleton * world * toSkeleton.Inverse();
            }
            else
            {
                var target = (toSkeleton * (seg.To!.GlobalPosition - seg.From!.GlobalPosition)).Normalized();
                var current = (inherited * seg.RestDir).Normalized();
                seg.Turn = target.LengthSquared() > 0.5f && current.Dot(target) < 0.99999f
                    ? new Basis(new Quaternion(current, target)) * inherited
                    : inherited;
            }

            var desired = seg.Turn * rest;
            var parent = _skeleton.GetBoneParent(seg.Bone);
            var parentPose = parent >= 0 ? _skeleton.GetBoneGlobalPose(parent).Basis.Orthonormalized() : Basis.Identity;
            _skeleton.SetBonePoseRotation(seg.Bone, (parentPose.Inverse() * desired).Orthonormalized().GetRotationQuaternion());
        }

        // Fingers ride on the hand, so each only needs its own bend from rest, in its parent's frame.
        foreach (var f in _fingers)
        {
            var curl = Math.Clamp(Mathf.Abs(f.Source.Rotation.Z) * f.SourceScale, 0f, 1.7f);
            _skeleton.SetBonePoseRotation(f.Bone, new Quaternion(f.Axis, curl * f.Share) * f.RestRotation);
        }
    }

    /// <summary>"mixamorig:LeftForeArm" → "leftforearm", "J_Bip_L_UpperArm" → "lupperarm", "upper_arm.L" → "upperarml".</summary>
    internal static string Normalize(string bone)
    {
        var n = bone.ToLowerInvariant();
        var colon = n.LastIndexOf(':');
        if (colon >= 0) n = n[(colon + 1)..];
        foreach (var prefix in new[] { "mixamorig", "j_bip_", "bip01_", "bip01 ", "def-", "def_" })
            if (n.StartsWith(prefix, StringComparison.Ordinal)) n = n[prefix.Length..];
        var chars = n.Where(char.IsLetterOrDigit).ToArray();
        return new string(chars);
    }
}
