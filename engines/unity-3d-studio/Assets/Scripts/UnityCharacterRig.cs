using System;
using UnityEngine;

namespace AnimStudio.UnityStudio
{
    internal sealed class UnityCharacterRig
    {
        public string Name { get; }
        public Vector3 HomePos { get; set; }
        public float FacingYawDeg { get; set; }

        private readonly GameObject _root;
        private readonly Transform _bodyPivot;
        private readonly Transform _headPivot;
        private readonly Transform _jawPivot;
        private readonly Transform _leftArm;
        private readonly Transform _rightArm;
        private readonly Transform _leftLeg;
        private readonly Transform _rightLeg;
        private readonly Transform _leftLid;
        private readonly Transform _rightLid;
        private readonly Transform _leftBrow;
        private readonly Transform _rightBrow;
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
            Transform leftLeg,
            Transform rightLeg,
            Transform leftLid,
            Transform rightLid,
            Transform leftBrow,
            Transform rightBrow,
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
            _leftLeg = leftLeg;
            _rightLeg = rightLeg;
            _leftLid = leftLid;
            _rightLid = rightLid;
            _leftBrow = leftBrow;
            _rightBrow = rightBrow;
            _rightPropSocket = rightPropSocket;
            _spotLight = spotLight;
        }

        public static UnityCharacterRig Build(Transform parent, UnityCharacterSpec spec, Color fallbackColor, Vector3 homePos, float facingYawDeg)
        {
            var robeColor = UnityStageBuilder.ParseHex(spec.robeHex, fallbackColor);
            var role = (spec.role ?? "ComicBobble").Trim();
            var skinTone = role.Equals("Divine", StringComparison.OrdinalIgnoreCase)
                ? new Color(0.45f, 0.68f, 0.95f)
                : new Color(0.89f, 0.69f, 0.54f);

            var goldMat = UnityStageBuilder.CreateMaterial(new Color(0.96f, 0.76f, 0.24f), 0.85f, 0.78f, new Color(0.96f, 0.72f, 0.16f) * 0.45f);
            var robeMat = UnityStageBuilder.CreateMaterial(robeColor, 0.08f, 0.45f);
            var skinMat = UnityStageBuilder.CreateMaterial(skinTone, 0.02f, 0.52f);
            var darkMat = UnityStageBuilder.CreateMaterial(robeColor * 0.52f, 0.1f, 0.48f);

            var root = new GameObject($"Char_{spec.name}");
            root.transform.SetParent(parent, false);
            root.transform.localPosition = homePos;
            root.transform.localEulerAngles = new Vector3(0f, facingYawDeg, 0f);

            var bodyPivot = new GameObject("BodyPivot").transform;
            bodyPivot.SetParent(root.transform, false);
            bodyPivot.localPosition = new Vector3(0f, 0.68f, 0f);

            var leftLeg = new GameObject("LeftLeg").transform;
            var rightLeg = new GameObject("RightLeg").transform;
            leftLeg.SetParent(bodyPivot, false);
            rightLeg.SetParent(bodyPivot, false);
            leftLeg.localPosition = new Vector3(-0.15f, 0.02f, 0f);
            rightLeg.localPosition = new Vector3(0.15f, 0.02f, 0f);
            UnityStageBuilder.CreatePrimitive(leftLeg, PrimitiveType.Capsule, "Mesh", darkMat, new Vector3(0f, -0.34f, 0f), null, new Vector3(0.18f, 0.34f, 0.18f));
            UnityStageBuilder.CreatePrimitive(rightLeg, PrimitiveType.Capsule, "Mesh", darkMat, new Vector3(0f, -0.34f, 0f), null, new Vector3(0.18f, 0.34f, 0.18f));

            var torsoScale = role.Equals("ChildDevotee", StringComparison.OrdinalIgnoreCase) ? 0.82f : 1.0f;
            UnityStageBuilder.CreatePrimitive(bodyPivot, PrimitiveType.Capsule, "Torso", robeMat, new Vector3(0f, 0.37f, 0f), null, new Vector3(0.56f * torsoScale, 0.45f * torsoScale, 0.48f * torsoScale));

            var leftArm = new GameObject("LeftArm").transform;
            var rightArm = new GameObject("RightArm").transform;
            leftArm.SetParent(bodyPivot, false);
            rightArm.SetParent(bodyPivot, false);
            leftArm.localPosition = new Vector3(-0.31f, 0.70f, 0f);
            rightArm.localPosition = new Vector3(0.31f, 0.70f, 0f);
            UnityStageBuilder.CreatePrimitive(leftArm, PrimitiveType.Capsule, "Sleeve", robeMat, new Vector3(0f, -0.24f, 0f), null, new Vector3(0.15f, 0.28f, 0.15f));
            UnityStageBuilder.CreatePrimitive(rightArm, PrimitiveType.Capsule, "Sleeve", robeMat, new Vector3(0f, -0.24f, 0f), null, new Vector3(0.15f, 0.28f, 0.15f));
            UnityStageBuilder.CreatePrimitive(leftArm, PrimitiveType.Sphere, "Hand", skinMat, new Vector3(0f, -0.52f, 0f), null, Vector3.one * 0.14f);
            UnityStageBuilder.CreatePrimitive(rightArm, PrimitiveType.Sphere, "Hand", skinMat, new Vector3(0f, -0.52f, 0f), null, Vector3.one * 0.14f);

            var rightPropSocket = new GameObject("RightPropSocket").transform;
            rightPropSocket.SetParent(rightArm, false);
            rightPropSocket.localPosition = new Vector3(0f, -0.52f, 0.03f);

            var headPivot = new GameObject("HeadPivot").transform;
            headPivot.SetParent(bodyPivot, false);
            headPivot.localPosition = new Vector3(0f, 0.96f, 0f);
            UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "HeadSphere", skinMat, new Vector3(0f, 0.04f, 0f), null, new Vector3(0.49f, 0.52f, 0.49f));

            var whiteEye = UnityStageBuilder.CreateMaterial(Color.white, 0f, 0.85f);
            var pupil = UnityStageBuilder.CreateMaterial(new Color(0.08f, 0.08f, 0.12f), 0f, 0.9f);
            var browMat = UnityStageBuilder.CreateMaterial(new Color(0.14f, 0.10f, 0.08f), 0f, 0.35f);

            foreach (var sx in new[] { -0.09f, 0.09f })
            {
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "EyeWhite", whiteEye, new Vector3(sx, 0.06f, 0.21f), null, Vector3.one * 0.09f);
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "Pupil", pupil, new Vector3(sx, 0.06f, 0.245f), null, Vector3.one * 0.046f);
            }

            var leftLid = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "LeftLid", skinMat, new Vector3(-0.09f, 0.095f, 0.23f), null, new Vector3(0.095f, 0.08f, 0.03f)).transform;
            var rightLid = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "RightLid", skinMat, new Vector3(0.09f, 0.095f, 0.23f), null, new Vector3(0.095f, 0.08f, 0.03f)).transform;
            var leftBrow = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "LeftBrow", browMat, new Vector3(-0.095f, 0.125f, 0.225f), null, new Vector3(0.095f, 0.024f, 0.03f)).transform;
            var rightBrow = UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cube, "RightBrow", browMat, new Vector3(0.095f, 0.125f, 0.225f), null, new Vector3(0.095f, 0.024f, 0.03f)).transform;

            var jawPivot = new GameObject("JawPivot").transform;
            jawPivot.SetParent(headPivot, false);
            jawPivot.localPosition = new Vector3(0f, -0.06f, 0.17f);
            UnityStageBuilder.CreatePrimitive(jawPivot, PrimitiveType.Cube, "MouthCavity", UnityStageBuilder.CreateMaterial(new Color(0.55f, 0.12f, 0.16f)), new Vector3(0f, -0.015f, 0.055f), null, new Vector3(0.11f, 0.045f, 0.06f));

            if (role.Equals("KingCrown", StringComparison.OrdinalIgnoreCase) || role.Equals("Divine", StringComparison.OrdinalIgnoreCase))
            {
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Cylinder, "Crown", goldMat, new Vector3(0f, 0.29f, 0f), null, new Vector3(0.28f, 0.12f, 0.28f));
            }
            else
            {
                var hairMat = UnityStageBuilder.CreateMaterial(new Color(0.11f, 0.09f, 0.10f), 0f, 0.35f);
                UnityStageBuilder.CreatePrimitive(headPivot, PrimitiveType.Sphere, "HairCap", hairMat, new Vector3(0f, 0.14f, -0.02f), null, new Vector3(0.50f, 0.36f, 0.50f));
            }

            var spotGo = new GameObject($"Spot_{spec.name}");
            spotGo.transform.SetParent(root.transform, false);
            spotGo.transform.localPosition = new Vector3(0f, 2.9f, 1.8f);
            spotGo.transform.localEulerAngles = new Vector3(54f, 180f, 0f);
            var spot = spotGo.AddComponent<Light>();
            spot.type = LightType.Spot;
            spot.color = Color.Lerp(robeColor, Color.white, 0.65f);
            spot.intensity = 2.0f;
            spot.spotAngle = 45f;
            spot.range = 7f;

            return new UnityCharacterRig(
                spec.name,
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
                FacingYawDeg = facingYawDeg
            };
        }

        public void UpdatePose(double timeSeconds, bool visible, bool isSpeaking, float mouthOpen01, string action, string emotion, string propKind, float seedOffset)
        {
            _root.SetActive(visible);
            if (!visible) return;

            EnsureProp(propKind);
            var t = (float)timeSeconds + seedOffset;
            var act = (action ?? string.Empty).Trim().ToLowerInvariant();
            var emo = (emotion ?? string.Empty).Trim().ToLowerInvariant();

            var bodyBob = Mathf.Sin(t * 2.4f) * 0.022f + (isSpeaking ? Mathf.Abs(Mathf.Sin(t * 8.5f)) * (0.03f + mouthOpen01 * 0.04f) : 0f);
            var headNod = isSpeaking ? Mathf.Sin(t * 7.2f) * (4f + mouthOpen01 * 6f) : Mathf.Sin(t * 1.4f) * 1.8f;

            var leftArmX = -8f + Mathf.Sin(t * 1.8f) * 3.5f;
            var rightArmX = isSpeaking ? (-38f - Mathf.Sin(t * 5.8f) * 18f * (0.35f + mouthOpen01 * 0.65f)) : (-8f - Mathf.Sin(t * 1.8f) * 3.5f);
            if (act.Contains("pray")) { leftArmX = -72f; rightArmX = -72f; }
            else if (act.Contains("laugh")) { headNod = -12f + Mathf.Sin(t * 14f) * 7f; bodyBob += Mathf.Abs(Mathf.Sin(t * 13f)) * 0.08f; }
            else if (act.Contains("point") || act.Contains("punch")) { rightArmX = -82f; }

            _root.transform.localPosition = HomePos + new Vector3(0f, bodyBob, isSpeaking ? 0.22f : 0f);
            _root.transform.localEulerAngles = new Vector3(0f, FacingYawDeg, 0f);
            _headPivot.localEulerAngles = new Vector3(headNod, isSpeaking ? Mathf.Sin(t * 2.1f) * 4.5f : 0f, 0f);
            _leftArm.localEulerAngles = new Vector3(leftArmX, 0f, -12f);
            _rightArm.localEulerAngles = new Vector3(rightArmX, 0f, 12f);

            var openDeg = isSpeaking ? Mathf.Clamp(mouthOpen01 * 52f + 5f, 4f, 36f) : 1.5f;
            _jawPivot.localEulerAngles = new Vector3(openDeg, 0f, 0f);

            var blinkScale = ((t * 0.42f + seedOffset * 0.37f) % 1f) > 0.94f ? 1.0f : 0.14f;
            _leftLid.localScale = new Vector3(0.095f, 0.08f * blinkScale, 0.03f);
            _rightLid.localScale = new Vector3(0.095f, 0.08f * blinkScale, 0.03f);

            var browZ = emo.Contains("ang") ? 18f : emo.Contains("sad") || emo.Contains("shock") ? -15f : 2f;
            _leftBrow.localEulerAngles = new Vector3(0f, 0f, browZ);
            _rightBrow.localEulerAngles = new Vector3(0f, 0f, -browZ);
            _spotLight.intensity = isSpeaking ? 3.2f : 0.9f;
        }

        private void EnsureProp(string propKind)
        {
            var norm = string.IsNullOrWhiteSpace(propKind) ? "none" : propKind.Trim();
            if (string.Equals(norm, _activeProp, StringComparison.OrdinalIgnoreCase)) return;
            _activeProp = norm;
            for (var i = _rightPropSocket.childCount - 1; i >= 0; i--)
                UnityEngine.Object.DestroyImmediate(_rightPropSocket.GetChild(i).gameObject);
            if (string.Equals(norm, "none", StringComparison.OrdinalIgnoreCase)) return;

            var color = norm.ToLowerInvariant().Contains("money") ? new Color(0.24f, 0.68f, 0.34f) : new Color(0.86f, 0.80f, 0.68f);
            UnityStageBuilder.CreatePrimitive(_rightPropSocket, PrimitiveType.Cube, "HandheldProp", UnityStageBuilder.CreateMaterial(color), new Vector3(0f, -0.02f, 0.12f), null, Vector3.one * 0.12f);
        }
    }
}
