using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace AnimStudio.UnityStudio
{
    internal sealed class UnityStageBuilder
    {
        private readonly GameObject _root;
        private readonly List<Transform> _spinners = new List<Transform>();
        private readonly List<(Transform Tr, Vector3 BasePos, float Speed, float Amp)> _floaters = new List<(Transform, Vector3, float, float)>();
        private readonly List<Texture2D> _backdrops = new List<Texture2D>();
        private MeshRenderer _backdropRenderer;
        private Light _sunLight;
        private GameObject _settingGroup;
        private string _activeSetting = string.Empty;

        public UnityStageBuilder(GameObject root)
        {
            _root = root;
        }

        public static Color ParseHex(string hex, Color fallback)
        {
            if (string.IsNullOrWhiteSpace(hex))
                return fallback;
            var candidate = hex.Trim().StartsWith("#") ? hex.Trim() : "#" + hex.Trim();
            return ColorUtility.TryParseHtmlString(candidate, out var c) ? c : fallback;
        }

        public static Material CreateMaterial(Color albedo, float metallic = 0.08f, float smoothness = 0.45f, Color? emission = null)
        {
            var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            var mat = new Material(shader) { color = albedo };
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", albedo);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (emission.HasValue)
            {
                mat.EnableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", emission.Value);
            }
            return mat;
        }

        public static GameObject CreatePrimitive(Transform parent, PrimitiveType type, string name, Material mat, Vector3 pos, Vector3? rotDeg = null, Vector3? scale = null)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            if (rotDeg.HasValue) go.transform.localEulerAngles = rotDeg.Value;
            if (scale.HasValue) go.transform.localScale = scale.Value;
            var mr = go.GetComponent<MeshRenderer>();
            if (mr != null) mr.sharedMaterial = mat;
            var col = go.GetComponent<Collider>();
            if (col != null) UnityEngine.Object.DestroyImmediate(col);
            return go;
        }

        public void Initialize(UnityRenderJob job, string backdropsDir)
        {
            var primary = ParseHex(job.palette.primaryHex, new Color(0.92f, 0.35f, 0.05f));
            var secondary = ParseHex(job.palette.secondaryHex, new Color(0.96f, 0.62f, 0.04f));
            var bgTop = ParseHex(job.palette.topBackdropHex, new Color(0.10f, 0.07f, 0.20f));
            var bgBot = ParseHex(job.palette.botBackdropHex, new Color(0.06f, 0.05f, 0.12f));

            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = bgTop * 0.65f + new Color(0.28f, 0.26f, 0.30f);
            RenderSettings.fog = true;
            RenderSettings.fogColor = Color.Lerp(bgTop, primary, 0.25f);
            RenderSettings.fogDensity = 0.018f;

            var sunGo = new GameObject("KeySunLight");
            sunGo.transform.SetParent(_root.transform, false);
            sunGo.transform.localEulerAngles = new Vector3(45f, -30f, 0f);
            _sunLight = sunGo.AddComponent<Light>();
            _sunLight.type = LightType.Directional;
            _sunLight.color = new Color(1.0f, 0.94f, 0.86f);
            _sunLight.intensity = 1.45f;
            _sunLight.shadows = LightShadows.Soft;

            var rimGo = new GameObject("RimBackLight");
            rimGo.transform.SetParent(_root.transform, false);
            rimGo.transform.localEulerAngles = new Vector3(24f, 152f, 0f);
            var rim = rimGo.AddComponent<Light>();
            rim.type = LightType.Directional;
            rim.color = Color.Lerp(secondary, Color.white, 0.35f);
            rim.intensity = 0.75f;

            var floorMat = CreateMaterial(bgBot * 1.35f, 0.2f, 0.68f);
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageGround", floorMat, new Vector3(0f, -0.18f, 0f), null, new Vector3(28f, 0.18f, 28f));
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageDais", CreateMaterial(bgBot * 1.75f, 0.3f, 0.65f), new Vector3(0f, 0.04f, 0f), null, new Vector3(6.5f, 0.09f, 6.5f));
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageGlowRim", CreateMaterial(primary, 0.4f, 0.8f, primary * 1.8f), new Vector3(0f, 0.01f, 0f), null, new Vector3(6.8f, 0.03f, 6.8f));

            var pillarMat = CreateMaterial(primary * 0.45f, 0.35f, 0.5f);
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "LeftPillar", pillarMat, new Vector3(-2.65f, 2.3f, -2.5f), null, new Vector3(0.4f, 2.3f, 0.4f));
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "RightPillar", pillarMat, new Vector3(2.65f, 2.3f, -2.5f), null, new Vector3(0.4f, 2.3f, 0.4f));

            var spinnerGo = new GameObject("HeroEmblemPivot");
            spinnerGo.transform.SetParent(_root.transform, false);
            spinnerGo.transform.localPosition = new Vector3(0f, 2.55f, -3.1f);
            var goldMat = CreateMaterial(secondary, 0.85f, 0.75f, secondary * 1.6f);
            CreatePrimitive(spinnerGo.transform, PrimitiveType.Cube, "MandalaRingA", goldMat, Vector3.zero, new Vector3(0f, 0f, 45f), new Vector3(1.9f, 1.9f, 0.08f));
            CreatePrimitive(spinnerGo.transform, PrimitiveType.Cube, "MandalaRingB", CreateMaterial(primary, 0.75f, 0.75f, primary * 1.4f), Vector3.zero, Vector3.zero, new Vector3(1.45f, 1.45f, 0.12f));
            _spinners.Add(spinnerGo.transform);

            var rng = new System.Random(job.seed ^ 7919);
            var emberMat = CreateMaterial(secondary, 0f, 0.2f, secondary * 2.4f);
            for (var i = 0; i < 18; i++)
            {
                var p = new Vector3((float)(rng.NextDouble() * 8.0 - 4.0), (float)(0.6 + rng.NextDouble() * 3.5), (float)(-0.9 - rng.NextDouble() * 4.0));
                var orb = CreatePrimitive(_root.transform, PrimitiveType.Sphere, $"Orb_{i}", emberMat, p, null, Vector3.one * 0.08f);
                _floaters.Add((orb.transform, p, 0.8f + (float)rng.NextDouble() * 1.2f, 0.18f + (float)rng.NextDouble() * 0.20f));
            }

            LoadBackdrops(job, backdropsDir);
            if (_backdrops.Count > 0)
            {
                var quad = CreatePrimitive(_root.transform, PrimitiveType.Quad, "BackdropQuad", CreateMaterial(Color.white, 0f, 0.1f, Color.white * 0.2f), new Vector3(0f, 2.6f, -6.0f), null, new Vector3(7.4f * ((float)job.width / Mathf.Max(1, job.height)), 7.4f, 1f));
                _backdropRenderer = quad.GetComponent<MeshRenderer>();
                _backdropRenderer.sharedMaterial.mainTexture = _backdrops[0];
            }
        }

        public void Update(double timeSeconds, UnitySceneRun activeScene, UnityRenderJob job)
        {
            var t = (float)timeSeconds;
            var setting = !string.IsNullOrWhiteSpace(activeScene?.setting) ? activeScene.setting : job.theme;
            if (!string.Equals(setting, _activeSetting, StringComparison.OrdinalIgnoreCase))
            {
                ApplySettingProps(setting, job);
            }

            if (_backdropRenderer != null && _backdrops.Count > 0)
            {
                var idx = activeScene != null ? Mathf.Clamp(activeScene.sceneIndex, 0, _backdrops.Count - 1) : 0;
                _backdropRenderer.sharedMaterial.mainTexture = _backdrops[idx];
            }

            foreach (var sp in _spinners)
                sp.localEulerAngles = new Vector3(0f, t * 24f, t * 14f);

            foreach (var f in _floaters)
                f.Tr.localPosition = f.BasePos + new Vector3(Mathf.Cos(t * f.Speed * 0.7f) * f.Amp * 0.5f, Mathf.Sin(t * f.Speed) * f.Amp, 0f);
        }

        private void ApplySettingProps(string setting, UnityRenderJob job)
        {
            _activeSetting = setting ?? string.Empty;
            if (_settingGroup != null) UnityEngine.Object.DestroyImmediate(_settingGroup);
            _settingGroup = new GameObject("SettingProps");
            _settingGroup.transform.SetParent(_root.transform, false);

            var low = _activeSetting.ToLowerInvariant();
            if (low.Contains("chai") || low.Contains("comedy"))
            {
                var wood = CreateMaterial(new Color(0.42f, 0.25f, 0.13f), 0f, 0.35f);
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ChaiTable", wood, new Vector3(0f, 0.42f, -0.55f), null, new Vector3(1.1f, 0.68f, 0.62f));
            }
            else if (low.Contains("temple") || low.Contains("vedic") || low.Contains("ashram"))
            {
                var stone = CreateMaterial(new Color(0.55f, 0.32f, 0.18f), 0f, 0.4f);
                var flame = CreateMaterial(new Color(1f, 0.8f, 0.2f), 0f, 0.2f, new Color(1f, 0.62f, 0.14f) * 3f);
                foreach (var sx in new[] { -2.2f, 2.2f })
                {
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, $"DiyaBase_{sx}", stone, new Vector3(sx, 0.36f, -0.4f), null, new Vector3(0.32f, 0.28f, 0.32f));
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Sphere, $"DiyaFlame_{sx}", flame, new Vector3(sx, 0.74f, -0.4f), null, new Vector3(0.15f, 0.18f, 0.15f));
                }
            }
        }

        private void LoadBackdrops(UnityRenderJob job, string backdropsDir)
        {
            if (string.IsNullOrWhiteSpace(backdropsDir) || !Directory.Exists(backdropsDir) || job.backdropCount <= 0)
                return;
            for (var i = 0; i < job.backdropCount; i++)
            {
                var file = Path.Combine(backdropsDir, $"{i}.rgba");
                if (!File.Exists(file)) continue;
                var raw = File.ReadAllBytes(file);
                if (raw.Length != job.width * job.height * 4) continue;
                var tex = new Texture2D(job.width, job.height, TextureFormat.RGBA32, false);
                tex.LoadRawTextureData(raw);
                tex.Apply();
                _backdrops.Add(tex);
            }
        }
    }
}
