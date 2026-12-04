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

    private readonly Skeleton3D _skeleton;
    private readonly Node3D _root;
    private readonly List<Segment> _segments;

    private KitPoseRetargeter(Skeleton3D skeleton, Node3D root, List<Segment> segments)
    {
        _skeleton = skeleton;
        _root = root;
        _segments = segments;
    }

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
        return new KitPoseRetargeter(skeleton, root, segments);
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
