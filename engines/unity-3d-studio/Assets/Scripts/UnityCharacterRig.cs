using System;
using UnityEngine;

namespace AnimStudio.UnityStudio
{
    internal sealed class UnityCharacterRig
    {
        public string Name { get; }
        public Vector3 HomePos { get; set; }
        public float FacingYawDeg { get; set; }
        public Vector3 WorldPosition => _root != null ? _root.transform.localPosition : HomePos;

        private readonly GameObject _root;
        private readonly Transform _bodyPivot;
        private readonly Transform _headPivot;
        private readonly Transform _jawPivot;
        private readonly Transform _leftArm;
        private readonly Transform _rightArm;
        private readonly Transform _leftElbow;
        private readonly Transform _rightElbow;
        private readonly Transform _leftLeg;
        private readonly Transform _rightLeg;
        private readonly Transform _leftKnee;
        private readonly Transform _rightKnee;
        private readonly Transform _leftLid;
        private readonly Transform _rightLid;
        private readonly Transform _leftBrow;
        private readonly Transform _rightBrow;
        private readonly Transform _mouthTr;
        private readonly Transform _rightPropSocket;
        private readonly Light _spotLight;
        private string _activeProp = "none";

        private UnityCharacterRig(
            string name,
            GameObject root,
            Transform bodyPivot,
            Transform headPivot,
            Transform jawPivot,
            Transform leftArm,
            Transform rightArm,
            Transform leftElbow,
            Transform rightElbow,
            Transform leftLeg,
            Transform rightLeg,
            Transform leftKnee,
            Transform rightKnee,
            Transform leftLid,
            Transform rightLid,
            Transform leftBrow,
            Transform rightBrow,
            Transform mouthTr,
            Transform rightPropSocket,
            Light spotLight)
        {
            Name = name;
            _root = root;
            _bodyPivot = bodyPivot;
            _headPivot = headPivot;
            _jawPivot = jawPivot;
            _leftArm = leftArm;
            _rightArm = rightArm;
            _leftElbow = leftElbow;
            _rightElbow = rightElbow;
            _leftLeg = leftLeg;
            _rightLeg = rightLeg;
            _leftKnee = leftKnee;
            _rightKnee = rightKnee;
            _leftLid = leftLid;
            _rightLid = rightLid;
            _leftBrow = leftBrow;
            _rightBrow = rightBrow;
            _mouthTr = mouthTr;
            _rightPropSocket = rightPropSocket;
            _spotLight = spotLight;
        }

        public static UnityCharacterRig Build(Transform parent, UnityCharacterSpec spec, Color fallbackColor, Vector3 homePos, float facingYawDeg, bool darkActionLook = false)
        {
            var robeColor = UnityStageBuilder.ParseHex(spec.robeHex, fallbackColor);
            var role = (spec.role ?? "ComicBobble").Trim();
            var skinTone = role.Equals("Divine", StringComparison.OrdinalIgnoreCase)
                ? new Color(0.45f, 0.68f, 0.95f)
                : (darkActionLook ? new Color(0.74f, 0.53f, 0.40f) : new Color(0.89f, 0.69f, 0.54f));

            var seed = Math.Abs((spec.name ?? "char").GetHashCode());
            var goldMat = UnityStageBuilder.CreateMaterial(new Color(0.96f, 0.76f, 0.24f), 0.85f, 0.78f, new Color(0.96f, 0.72f, 0.16f) * 0.35f);
            var robeMat = UnityStageBuilder.CreateMaterial(robeColor, 0.06f, 0.38f, null, ProceduralSurfaceKind.FabricWeave, new Vector2(3f, 3f), seed);
            var skinMat = UnityStageBuilder.CreateMaterial(skinTone, 0.02f, darkActionLook ? 0.64f : 0.48f);
            var darkMat = UnityStageBuilder.CreateMaterial(robeColor * 0.42f, 0.08f, 0.40f, null, ProceduralSurfaceKind.FabricWeave, new Vector2(2f, 2f), seed + 3);
            var bootMat = UnityStageBuilder.CreateMaterial(new Color(0.10f, 0.09f, 0.09f), 0.18f, 0.52f, null, ProceduralSurfaceKind.AsphaltWet, new Vector2(2f, 2f), seed + 7);
            var beltMat = UnityStageBuilder.CreateMaterial(new Color(0.16f, 0.12f, 0.10f), 0.22f, 0.48f);

            var root = new GameObject($"Char_{spec.name}");
            root.transform.SetParent(parent, false);
            root.transform.localPosition = homePos;
            root.transform.localEulerAngles = new Vector3(0f, facingYawDeg, 0f);

            var bodyPivot = new GameObject("BodyPivot").transform;
            bodyPivot.SetParent(root.transform, false);
            bodyPivot.localPosition = new Vector3(0f, 0.76f, 0f);

            // 2-segment articulated legs (Thigh -> KneePivot -> Shin + Boot)
            var leftLeg = BuildLeg(bodyPivot, "LeftLeg", -0.15f, darkMat, bootMat, out var leftKnee);
            var rightLeg = BuildLeg(bodyPivot, "RightLeg", 0.15f, darkMat, bootMat, out var rightKnee);

            var torsoScale = role.Equals("ChildDevotee", StringComparison.OrdinalIgnoreCase) ? 0.82f : 1.0f;
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Capsule, "Torso", robeMat, new Vector3(0f, 0.42f * torsoScale, 0f), null, new Vector3(0.58f * torsoScale, 0.46f * torsoScale, 0.42f * torsoScale));
            // Sculpted shoulder caps + slim tactical strap + belt (no blocky cube sticking out)
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Sphere, "ShoulderCapL", robeMat, new Vector3(-0.29f * torsoScale, 0.69f * torsoScale, 0f), null, new Vector3(0.24f * torsoScale, 0.20f * torsoScale, 0.24f * torsoScale));
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Sphere, "ShoulderCapR", robeMat, new Vector3(0.29f * torsoScale, 0.69f * torsoScale, 0f), null, new Vector3(0.24f * torsoScale, 0.20f * torsoScale, 0.24f * torsoScale));
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Cylinder, "Belt", beltMat, new Vector3(0f, 0.13f * torsoScale, 0f), null, new Vector3(0.53f * torsoScale, 0.055f, 0.40f * torsoScale));
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Cube, "BeltBuckle", goldMat, new Vector3(0f, 0.13f * torsoScale, 0.20f * torsoScale), null, new Vector3(0.10f, 0.075f, 0.03f));

            // 2-segment articulated arms (Shoulder -> Elbow -> Forearm -> Fist)
            var leftArm = BuildArm(bodyPivot, "LeftArm", -0.36f * torsoScale, 0.70f * torsoScale, robeMat, skinMat, out var leftElbow, out _);
            var rightArm = BuildArm(bodyPivot, "RightArm", 0.36f * torsoScale, 0.70f * torsoScale, robeMat, skinMat, out var rightElbow, out var rightPropSocket);

            var headPivot = new GameObject("HeadPivot").transform;
            headPivot.SetParent(bodyPivot, false);
            headPivot.localPosition = new Vector3(0f, 0.96f * torsoScale, 0f);
            UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "HeadSphere", skinMat, new Vector3(0f, 0.04f, 0f), null, new Vector3(0.47f, 0.51f, 0.47f));
            UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "NoseBridge", skinMat, new Vector3(0f, 0.02f, 0.24f), null, new Vector3(0.055f, 0.095f, 0.06f));

            var whiteEye = UnityStageBuilder.CreateMaterial(Color.white, 0f, 0.85f);
            var pupil = UnityStageBuilder.CreateMaterial(new Color(0.08f, 0.08f, 0.12f), 0f, 0.9f);
            var browMat = UnityStageBuilder.CreateMaterial(new Color(0.11f, 0.08f, 0.07f), 0f, 0.35f);

            foreach (var sx in new[] { -0.09f, 0.09f })
            {
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "EyeWhite", whiteEye, new Vector3(sx, 0.07f, 0.205f), null, Vector3.one * 0.085f);
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "Pupil", pupil, new Vector3(sx, 0.07f, 0.238f), null, Vector3.one * 0.044f);
            }

            var leftLid = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "LeftLid", skinMat, new Vector3(-0.09f, 0.102f, 0.225f), null, new Vector3(0.09f, 0.075f, 0.03f)).transform;
            var rightLid = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "RightLid", skinMat, new Vector3(0.09f, 0.102f, 0.225f), null, new Vector3(0.09f, 0.075f, 0.03f)).transform;
            var leftBrow = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "LeftBrow", browMat, new Vector3(-0.095f, 0.132f, 0.222f), null, new Vector3(0.095f, 0.024f, 0.03f)).transform;
            var rightBrow = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "RightBrow", browMat, new Vector3(0.095f, 0.132f, 0.222f), null, new Vector3(0.095f, 0.024f, 0.03f)).transform;

            var jawPivot = new GameObject("JawPivot").transform;
            jawPivot.SetParent(headPivot, false);
            jawPivot.localPosition = new Vector3(0f, -0.055f, 0.17f);
            var mouthTr = UnityStageBuilder.CreatePrimitive(jawPivot, PrimitiveType.Cube, "MouthCavity", UnityStageBuilder.CreateMaterial(new Color(0.14f, 0.04f, 0.06f)), new Vector3(0f, -0.015f, 0.056f), null, new Vector3(0.125f, 0.036f, 0.058f)).transform;

            if (darkActionLook && !role.Equals("ChildDevotee", StringComparison.OrdinalIgnoreCase))
            {
                var beardMat = UnityStageBuilder.CreateMaterial(new Color(0.11f, 0.09f, 0.09f), 0f, 0.28f, null, ProceduralSurfaceKind.FabricWeave, new Vector2(2f, 2f), seed + 9);
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "JawBeard", beardMat, new Vector3(0f, -0.09f, 0.015f), null, new Vector3(0.455f, 0.26f, 0.435f));
            }

            if (role.Equals("KingCrown", StringComparison.OrdinalIgnoreCase) || role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
            {
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cylinder, "Crown", goldMat, new Vector3(0f, 0.29f, 0f), null, new Vector3(0.28f, 0.12f, 0.28f));
            }
            else
            {
                var hairMat = UnityStageBuilder.CreateMaterial(new Color(0.10f, 0.08f, 0.09f), 0f, 0.35f, null, ProceduralSurfaceKind.FabricWeave, new Vector2(2f, 2f), seed + 5);
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "HairCap", hairMat, new Vector3(0f, 0.145f, -0.02f), null, new Vector3(0.49f, 0.36f, 0.49f));
            }

            var spotGo = new GameObject($"Spot_{spec.name}");
            spotGo.transform.SetParent(root.transform, false);
            spotGo.transform.localPosition = new Vector3(0f, 2.9f, 1.9f);
            spotGo.transform.localEulerAngles = new Vector3(54f, 180f, 0f);
            var spot = spotGo.AddComponent<Light>();
            spot.type = LightType.Spot;
            spot.color = darkActionLook
                ? new Color(1.0f, 0.84f, 0.66f)
                : Color.Lerp(robeColor, Color.white, 0.65f);
            spot.intensity = 2.0f;
            spot.spotAngle = 48f;
            spot.range = 8f;

            return new UnityCharacterRig(
                spec.name,
                root,
                bodyPivot,
                headPivot,
                jawPivot,
                leftArm,
                rightArm,
                leftElbow,
                rightElbow,
                leftLeg,
                rightLeg,
                leftKnee,
                rightKnee,
                leftLid,
                rightLid,
                leftBrow,
                rightBrow,
                mouthTr,
                rightPropSocket,
                spot)
            {
                HomePos = homePos,
                FacingYawDeg = facingYawDeg
            };
        }

        private static Transform BuildLeg(Transform bodyPivot, string name, float x, Material pantMat, Material bootMat, out Transform kneePivot)
        {
            var leg = new GameObject(name).transform;
            leg.SetParent(bodyPivot, false);
            leg.localPosition = new Vector3(x, 0.02f, 0f);
            UnityStageBuilder.CreatePrimitive(leg, PrimitiveType.Capsule, "Thigh", pantMat, new Vector3(0f, -0.19f, 0f), null, new Vector3(0.19f, 0.21f, 0.19f));

            kneePivot = new GameObject("KneePivot").transform;
            kneePivot.SetParent(leg, false);
            kneePivot.localPosition = new Vector3(0f, -0.37f, 0f);
            UnityStageBuilder.CreatePrimitive(kneePivot, PrimitiveType.Capsule, "Shin", pantMat, new Vector3(0f, -0.16f, 0f), null, new Vector3(0.16f, 0.18f, 0.16f));
            UnityStageBuilder.CreatePrimitive(kneePivot, PrimitiveType.Cube, "Boot", bootMat, new Vector3(0f, -0.35f, 0.04f), null, new Vector3(0.15f, 0.10f, 0.24f));
            return leg;
        }

        private static Transform BuildArm(Transform bodyPivot, string name, float x, float y, Material sleeveMat, Material skinMat, out Transform elbowPivot, out Transform propSocket)
        {
            var arm = new GameObject(name).transform;
            arm.SetParent(bodyPivot, false);
            arm.localPosition = new Vector3(x, y, 0f);
            UnityStageBuilder.CreatePrimitive(arm, PrimitiveType.Capsule, "UpperArm", sleeveMat, new Vector3(0f, -0.15f, 0f), null, new Vector3(0.15f, 0.18f, 0.15f));

            elbowPivot = new GameObject("ElbowPivot").transform;
            elbowPivot.SetParent(arm, false);
            elbowPivot.localPosition = new Vector3(0f, -0.30f, 0f);
            UnityStageBuilder.CreatePrimitive(elbowPivot, PrimitiveType.Capsule, "Forearm", skinMat, new Vector3(0f, -0.14f, 0f), null, new Vector3(0.13f, 0.16f, 0.13f));
            UnityStageBuilder.CreatePrimitive(elbowPivot, PrimitiveType.Sphere, "Hand", skinMat, new Vector3(0f, -0.29f, 0f), null, Vector3.one * 0.13f);

            propSocket = new GameObject("PropSocket").transform;
            propSocket.SetParent(elbowPivot, false);
            propSocket.localPosition = new Vector3(0f, -0.29f, 0.03f);
            return arm;
        }

        public static float ComputeCombatImpact(double timeSeconds, string action)
        {
            var act = (action ?? string.Empty).Trim().ToLowerInvariant();
            if (act == "punching" || act == "clubstrike")
            {
                var phase = (float)((timeSeconds * 2.2) % 1.0);
                var dist = Mathf.Abs(phase - 0.35f);
                return dist < 0.14f ? (1f - dist / 0.14f) : 0f;
            }
            if (act == "kicking")
            {
                var phase = (float)((timeSeconds * 1.6) % 1.0);
                var dist = Mathf.Abs(phase - 0.40f);
                return dist < 0.16f ? (1f - dist / 0.16f) : 0f;
            }
            if (act == "hitreact" || act == "shockedfall")
            {
                var phase = (float)((timeSeconds * 2.2) % 1.0);
                var dist = Mathf.Abs(phase - 0.38f);
                return dist < 0.18f ? 0.85f * (1f - dist / 0.18f) : 0.25f;
            }
            return 0f;
        }

        public void UpdatePose(double timeSeconds, bool visible, bool isSpeaking, float mouthOpen01, string action, string emotion, string propKind, float seedOffset)
        {
            _root.SetActive(visible);
            if (!visible) return;

            EnsureProp(propKind);
            var t = (float)timeSeconds + seedOffset;
            var act = (action ?? string.Empty).Trim().ToLowerInvariant();
            var emo = (emotion ?? string.Empty).Trim().ToLowerInvariant();

            var bodyBob = Mathf.Sin(t * 2.4f) * 0.02f + (isSpeaking ? Mathf.Abs(Mathf.Sin(t * 8.5f)) * (0.025f + mouthOpen01 * 0.03f) : 0f);
            var bodyPitch = 0f;
            var bodyYaw = 0f;
            var headNod = isSpeaking ? Mathf.Sin(t * 7.2f) * (4f + mouthOpen01 * 5.5f) : Mathf.Sin(t * 1.4f) * 1.8f;

            var leftArmX = -8f + Mathf.Sin(t * 1.8f) * 3.5f;
            var rightArmX = isSpeaking ? (-36f - Mathf.Sin(t * 5.8f) * 16f * (0.35f + mouthOpen01 * 0.65f)) : (-8f - Mathf.Sin(t * 1.8f) * 3.5f);
            var leftElbowX = -18f;
            var rightElbowX = isSpeaking ? -42f : -18f;
            var leftLegX = 0f;
            var rightLegX = 0f;
            var leftKneeX = 0f;
            var rightKneeX = 0f;

            var lungeX = 0f;
            var lungeZ = isSpeaking ? 0.20f : 0f;
            var combatYaw = FacingYawDeg;
            var inwardSign = FacingYawDeg < 0f ? -1f : 1f;

            if (act == "punching")
            {
                var p = Mathf.Clamp01(Mathf.Sin((float)(timeSeconds * 2.2 * Math.PI * 2.0) * 0.5f));
                var strike = Mathf.Pow(Mathf.Max(0f, Mathf.Sin((float)(timeSeconds * 2.2 * Math.PI * 2.0))), 2f);
                combatYaw = inwardSign * 54f;
                lungeX = inwardSign * (0.32f + strike * 0.28f);
                lungeZ = 0.24f;
                bodyPitch = 10f + strike * 12f;
                bodyYaw = -strike * 28f * inwardSign;
                leftArmX = -68f;
                leftElbowX = -96f;
                rightArmX = Mathf.Lerp(-35f, -92f, strike);
                rightElbowX = Mathf.Lerp(-110f, -8f, strike);
                leftLegX = -18f;
                leftKneeX = 24f;
                rightLegX = 16f;
                headNod = -6f + p * 4f;
            }
            else if (act == "clubstrike")
            {
                var swing = Mathf.Sin((float)(timeSeconds * 2.0 * Math.PI * 2.0));
                combatYaw = inwardSign * 52f;
                lungeX = inwardSign * (0.28f + Mathf.Max(0f, swing) * 0.25f);
                lungeZ = 0.26f;
                bodyPitch = swing * 18f;
                leftArmX = -62f;
                leftElbowX = -88f;
                rightArmX = swing > 0 ? Mathf.Lerp(-138f, -35f, swing) : Mathf.Lerp(-35f, -138f, -swing);
                rightElbowX = swing > 0 ? -18f : -68f;
                leftLegX = -14f;
                leftKneeX = 22f;
                rightLegX = 14f;
            }
            else if (act == "kicking")
            {
                var kickPhase = Mathf.Max(0f, Mathf.Sin((float)(timeSeconds * 1.6 * Math.PI * 2.0)));
                combatYaw = inwardSign * 64f;
                lungeX = inwardSign * (0.22f + kickPhase * 0.22f);
                lungeZ = 0.22f;
                bodyPitch = -14f * kickPhase;
                leftArmX = -72f;
                leftElbowX = -95f;
                rightArmX = -56f;
                rightElbowX = -90f;
                rightLegX = Mathf.Lerp(-8f, -96f, kickPhase);
                rightKneeX = Mathf.Lerp(10f, 8f, kickPhase);
                leftLegX = 8f;
                leftKneeX = 12f;
            }
            else if (act == "blocking")
            {
                combatYaw = inwardSign * 46f;
                lungeX = -inwardSign * 0.12f;
                bodyPitch = 8f;
                bodyBob -= 0.06f;
                leftArmX = -88f;
                leftElbowX = -105f;
                rightArmX = -86f;
                rightElbowX = -102f;
                leftLegX = -18f;
                leftKneeX = 28f;
                rightLegX = 14f;
                rightKneeX = 18f;
            }
            else if (act == "hitreact" || act == "shockedfall")
            {
                var recoil = 0.45f + 0.55f * Mathf.Abs(Mathf.Sin((float)(timeSeconds * 2.2 * Math.PI)));
                combatYaw = inwardSign * 42f;
                lungeX = -inwardSign * (0.24f * recoil);
                lungeZ = -0.18f * recoil;
                bodyPitch = -22f * recoil;
                headNod = -24f * recoil;
                leftArmX = -46f - recoil * 34f;
                rightArmX = -42f - recoil * 30f;
                leftElbowX = -28f;
                rightElbowX = -25f;
                leftLegX = -16f * recoil;
                leftKneeX = 32f * recoil;
                rightLegX = 10f;
                rightKneeX = 22f * recoil;
            }
            else if (act == "slapforehead")
            {
                rightArmX = -112f;
                rightElbowX = -118f;
                headNod = -12f;
            }
            else if (act == "blessing" || act == "aarti")
            {
                rightArmX = -68f;
                rightElbowX = -22f;
            }
            else if (act == "wakingup")
            {
                headNod = -14f + Mathf.Sin(t * 9f) * 6f;
                leftArmX = -42f;
                rightArmX = -46f;
            }
            else if (act == "sleeping")
            {
                headNod = 22f;
                bodyPitch = 10f;
            }
            else if (act.Contains("pray"))
            {
                leftArmX = -72f; leftElbowX = -85f;
                rightArmX = -72f; rightElbowX = -85f;
            }
            else if (act.Contains("laugh"))
            {
                headNod = -12f + Mathf.Sin(t * 14f) * 7f;
                bodyBob += Mathf.Abs(Mathf.Sin(t * 13f)) * 0.08f;
            }
            else if (act.Contains("point"))
            {
                rightArmX = -82f;
                rightElbowX = -10f;
            }

            _root.transform.localPosition = HomePos + new Vector3(lungeX, Mathf.Max(0f, bodyBob), lungeZ);
            _root.transform.localEulerAngles = new Vector3(0f, combatYaw, 0f);
            _bodyPivot.localEulerAngles = new Vector3(bodyPitch, bodyYaw, 0f);
            _headPivot.localEulerAngles = new Vector3(headNod, isSpeaking ? Mathf.Sin(t * 2.1f) * 4.5f : 0f, 0f);

            _leftArm.localEulerAngles = new Vector3(leftArmX, 0f, -12f);
            _rightArm.localEulerAngles = new Vector3(rightArmX, 0f, 12f);
            _leftElbow.localEulerAngles = new Vector3(leftElbowX, 0f, 0f);
            _rightElbow.localEulerAngles = new Vector3(rightElbowX, 0f, 0f);

            _leftLeg.localEulerAngles = new Vector3(leftLegX, 0f, 0f);
            _rightLeg.localEulerAngles = new Vector3(rightLegX, 0f, 0f);
            _leftKnee.localEulerAngles = new Vector3(leftKneeX, 0f, 0f);
            _rightKnee.localEulerAngles = new Vector3(rightKneeX, 0f, 0f);

            var mouthRatio = isSpeaking ? Mathf.Clamp01(mouthOpen01 * 1.25f + 0.08f) : 0f;
            var openDeg = isSpeaking ? Mathf.Clamp(mouthRatio * 42f + 4f, 4f, 40f) : 1.5f;
            _jawPivot.localEulerAngles = new Vector3(openDeg, 0f, 0f);
            if (_mouthTr != null)
            {
                _mouthTr.localScale = new Vector3(
                    Mathf.Lerp(0.105f, 0.145f, mouthRatio),
                    Mathf.Lerp(0.020f, 0.112f, mouthRatio),
                    0.058f);
            }

            var blink = ((t * 0.42f + seedOffset * 0.37f) % 1f) > 0.94f || act == "sleeping";
            var blinkScale = blink ? 1.0f : (emo.Contains("ang") || emo.Contains("fierce") ? 0.34f : 0.14f);
            _leftLid.localScale = new Vector3(0.09f, 0.075f * blinkScale, 0.03f);
            _rightLid.localScale = new Vector3(0.09f, 0.075f * blinkScale, 0.03f);

            var browZ = emo.Contains("ang") || emo.Contains("fierce") || act == "punching" || act == "clubstrike"
                ? 22f
                : emo.Contains("sad") || emo.Contains("shock") ? -16f : 2f;
            _leftBrow.localEulerAngles = new Vector3(0f, 0f, browZ);
            _rightBrow.localEulerAngles = new Vector3(0f, 0f, -browZ);
            _spotLight.intensity = (isSpeaking || act == "punching" || act == "kicking" || act == "clubstrike") ? 3.2f : 0.95f;
        }

        private void EnsureProp(string propKind)
        {
            var norm = string.IsNullOrWhiteSpace(propKind) ? "none" : propKind.Trim();
            if (string.Equals(norm, _activeProp, StringComparison.OrdinalIgnoreCase)) return;
            _activeProp = norm;
            for (var i = _rightPropSocket.childCount - 1; i >= 0; i--)
                UnityEngine.Object.DestroyImmediate(_rightPropSocket.GetChild(i).gameObject);
            if (string.Equals(norm, "none", StringComparison.OrdinalIgnoreCase)) return;

            var low = norm.ToLowerInvariant();
            var ironMat = UnityStageBuilder.CreateMaterial(new Color(0.55f, 0.58f, 0.62f), 0.88f, 0.68f);
            var shaftMat = UnityStageBuilder.CreateMaterial(new Color(0.24f, 0.15f, 0.10f), 0.05f, 0.35f);
            var goldMat = UnityStageBuilder.CreateMaterial(new Color(0.92f, 0.72f, 0.22f), 0.85f, 0.78f);

            var gripPivot = new GameObject("WeaponGripPivot").transform;
            gripPivot.SetParent(_rightPropSocket, false);
            gripPivot.localEulerAngles = new Vector3(68f, 0f, 0f);

            if (low == "axe" || low == "gavel")
            {
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cylinder, "AxeShaft", shaftMat, new Vector3(0f, 0f, 0.34f), new Vector3(90f, 0f, 0f), new Vector3(0.045f, 0.36f, 0.045f));
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cube, "AxeBlade", ironMat, new Vector3(0f, 0.08f, 0.62f), null, new Vector3(0.05f, 0.24f, 0.18f));
            }
            else if (low == "sword" || low == "trishul")
            {
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cube, "SwordGrip", shaftMat, new Vector3(0f, 0f, 0.06f), null, new Vector3(0.045f, 0.045f, 0.16f));
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cube, "SwordGuard", goldMat, new Vector3(0f, 0f, 0.15f), null, new Vector3(0.18f, 0.045f, 0.03f));
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cube, "SwordBlade", ironMat, new Vector3(0f, 0f, 0.46f), null, new Vector3(0.055f, 0.025f, 0.62f));
            }
            else if (low == "gada")
            {
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cylinder, "GadaShaft", goldMat, new Vector3(0f, 0f, 0.28f), new Vector3(90f, 0f, 0f), new Vector3(0.04f, 0.30f, 0.04f));
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Sphere, "GadaHead", goldMat, new Vector3(0f, 0f, 0.56f), null, Vector3.one * 0.24f);
            }
            else if (low == "baton")
            {
                UnityStageBuilder.CreatePrimitive(gripPivot, PrimitiveType.Cylinder, "SteelRod", ironMat, new Vector3(0f, 0f, 0.30f), new Vector3(90f, 0f, 0f), new Vector3(0.042f, 0.34f, 0.042f));
            }
            else if (low == "teacup")
            {
                var cupMat = UnityStageBuilder.CreateMaterial(new Color(0.84f, 0.45f, 0.20f), 0f, 0.45f);
                UnityStageBuilder.CreatePrimitive(_rightPropSocket, PrimitiveType.Cylinder, "Cup", cupMat, new Vector3(0f, 0.02f, 0.10f), null, new Vector3(0.09f, 0.06f, 0.09f));
            }
            else
            {
                var color = low.Contains("money") ? new Color(0.24f, 0.68f, 0.34f) : new Color(0.86f, 0.80f, 0.68f);
                UnityStageBuilder.CreatePrimitive(_rightPropSocket, PrimitiveType.Cube, "HandheldProp", UnityStageBuilder.CreateMaterial(color), new Vector3(0f, -0.02f, 0.12f), null, Vector3.one * 0.12f);
            }
        }
    }
}
