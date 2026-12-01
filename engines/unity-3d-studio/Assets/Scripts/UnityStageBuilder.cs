using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;

namespace AnimStudio.UnityStudio
{
    internal enum ProceduralSurfaceKind
    {
        None = 0,
        AsphaltWet = 1,
        CorrugatedMetal = 2,
        FabricWeave = 3,
        StoneDust = 4,
        BrickWall = 5,
        CobbleTile = 6,
        Foliage = 7
    }

    internal sealed class UnityStageBuilder
    {
        private readonly GameObject _root;
        private readonly List<Transform> _spinners = new List<Transform>();
        private readonly List<(Transform Tr, Vector3 BasePos, float Speed, float Amp)> _floaters = new List<(Transform, Vector3, float, float)>();
        private readonly List<(Transform Tr, Vector3 Dir, float Speed)> _sparks = new List<(Transform, Vector3, float)>();
        private readonly List<Texture2D> _backdrops = new List<Texture2D>();
        private MeshRenderer _backdropRenderer;
        private Light _sunLight;
        private GameObject _heroEmblemGo;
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

        public static Texture2D CreateSurfaceTexture(ProceduralSurfaceKind kind, Color baseColor, int seed = 101)
        {
            const int size = 128;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, true)
            {
                wrapMode = TextureWrapMode.Repeat,
                filterMode = FilterMode.Bilinear
            };
            var pixels = new Color[size * size];
            var offX = (seed & 255) * 0.13f;
            var offY = ((seed >> 8) & 255) * 0.17f;

            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var u = x / (float)size;
                    var v = y / (float)size;
                    float mod = 1f;

                    if (kind == ProceduralSurfaceKind.CorrugatedMetal)
                    {
                        var rib = Mathf.Sin(u * Mathf.PI * 24f) * 0.18f;
                        var grit = (Mathf.PerlinNoise(u * 14f + offX, v * 14f + offY) - 0.5f) * 0.24f;
                        var rustStreak = Mathf.PerlinNoise(u * 6f + offX, v * 2.2f + offY) > 0.68f ? -0.14f : 0f;
                        mod = 0.94f + rib + grit + rustStreak;
                    }
                    else if (kind == ProceduralSurfaceKind.AsphaltWet)
                    {
                        var n1 = Mathf.PerlinNoise(u * 10f + offX, v * 10f + offY);
                        var n2 = Mathf.PerlinNoise(u * 28f + offX, v * 28f + offY);
                        mod = 0.78f + n1 * 0.28f + n2 * 0.12f;
                    }
                    else if (kind == ProceduralSurfaceKind.FabricWeave)
                    {
                        var weave = (((x + y) & 1) == 0 ? 0.03f : -0.03f);
                        var grain = (Mathf.PerlinNoise(u * 20f + offX, v * 20f + offY) - 0.5f) * 0.14f;
                        mod = 0.96f + weave + grain;
                    }
                    else if (kind == ProceduralSurfaceKind.StoneDust)
                    {
                        var stone = Mathf.PerlinNoise(u * 16f + offX, v * 16f + offY);
                        var strata = Mathf.Sin(v * Mathf.PI * 10f + stone * 2.5f) * 0.08f;
                        mod = 0.82f + stone * 0.28f + strata;
                    }
                    else if (kind == ProceduralSurfaceKind.BrickWall)
                    {
                        var row = (int)(v * 12f);
                        var staggeredU = u * 6f + (row % 2 == 1 ? 0.5f : 0f);
                        var isMortar = (v * 12f - row) < 0.10f || (staggeredU - Mathf.Floor(staggeredU)) < 0.07f;
                        var tone = (Mathf.PerlinNoise(Mathf.Floor(staggeredU) + offX, row + offY) - 0.5f) * 0.16f;
                        mod = isMortar ? 1.16f : (0.94f + tone);
                    }
                    else if (kind == ProceduralSurfaceKind.CobbleTile)
                    {
                        var gx = Mathf.Floor(u * 8f);
                        var gy = Mathf.Floor(v * 8f);
                        var zig = ((int)(gx + gy) % 2 == 0) ? 0.08f : -0.05f;
                        var seam = ((u * 8f - gx) < 0.07f || (v * 8f - gy) < 0.07f) ? -0.18f : 0f;
                        var grain = (Mathf.PerlinNoise(u * 18f + offX, v * 18f + offY) - 0.5f) * 0.12f;
                        mod = 0.96f + zig + seam + grain;
                    }
                    else if (kind == ProceduralSurfaceKind.Foliage)
                    {
                        var leaf = Mathf.PerlinNoise(u * 22f + offX, v * 22f + offY);
                        mod = 0.65f + leaf * 0.55f;
                    }

                    var c = new Color(
                        Mathf.Clamp01(baseColor.r * mod),
                        Mathf.Clamp01(baseColor.g * mod),
                        Mathf.Clamp01(baseColor.b * mod),
                        1f);
                    pixels[y * size + x] = c;
                }
            }

            tex.SetPixels(pixels);
            tex.Apply();
            return tex;
        }

        public static Material CreateMaterial(
            Color albedo,
            float metallic = 0.08f,
            float smoothness = 0.45f,
            Color? emission = null,
            ProceduralSurfaceKind surface = ProceduralSurfaceKind.None,
            Vector2? tiling = null,
            int seed = 101)
        {
            var isUrp = GraphicsSettings.currentRenderPipeline != null;
            var shader = (isUrp ? Shader.Find("Universal Render Pipeline/Lit") : null)
                ?? Shader.Find("Standard")
                ?? Shader.Find("Legacy Shaders/Diffuse");
            var effectiveAlbedo = surface != ProceduralSurfaceKind.None ? Color.white : albedo;
            var mat = new Material(shader) { color = effectiveAlbedo };

            if (surface != ProceduralSurfaceKind.None)
            {
                var tex = CreateSurfaceTexture(surface, albedo, seed);
                mat.mainTexture = tex;
                var tile = tiling ?? new Vector2(2f, 2f);
                mat.mainTextureScale = tile;
                if (mat.HasProperty("_BaseMap"))
                {
                    mat.SetTexture("_BaseMap", tex);
                    mat.SetTextureScale("_BaseMap", tile);
                }
            }

            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", effectiveAlbedo);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", effectiveAlbedo);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", smoothness);
            if (emission.HasValue && mat.HasProperty("_EmissionColor"))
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
            return go;
        }

        public static bool IsIndustrialFightHint(string settingOrTheme, UnityRenderJob job)
        {
            var combined = $"{settingOrTheme} {job?.theme} {job?.title} {job?.vfxStyle}".ToLowerInvariant();
            return combined.Contains("battle") || combined.Contains("tank") || combined.Contains("fight")
                || combined.Contains("coal") || combined.Contains("yard") || combined.Contains("war")
                || combined.Contains("action") || combined.Contains("cinematicdrama");
        }

        public void Initialize(UnityRenderJob job, string backdropsDir)
        {
            var isActionDrama = IsIndustrialFightHint(job.theme, job);
            var primary = ParseHex(job.palette.primaryHex, new Color(0.92f, 0.35f, 0.05f));
            var secondary = ParseHex(job.palette.secondaryHex, new Color(0.96f, 0.62f, 0.04f));
            var bgTop = ParseHex(job.palette.topBackdropHex, isActionDrama ? new Color(0.08f, 0.10f, 0.11f) : new Color(0.10f, 0.07f, 0.20f));
            var bgBot = ParseHex(job.palette.botBackdropHex, isActionDrama ? new Color(0.05f, 0.05f, 0.05f) : new Color(0.06f, 0.05f, 0.12f));

            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = isActionDrama
                ? new Color(0.24f, 0.23f, 0.22f)
                : (bgTop * 0.65f + new Color(0.28f, 0.26f, 0.30f));
            RenderSettings.fog = true;
            RenderSettings.fogColor = isActionDrama
                ? new Color(0.16f, 0.15f, 0.14f)
                : Color.Lerp(bgTop, primary, 0.25f);
            RenderSettings.fogDensity = isActionDrama ? 0.032f : 0.018f;

            var sunGo = new GameObject("KeySunLight");
            sunGo.transform.SetParent(_root.transform, false);
            sunGo.transform.localEulerAngles = isActionDrama ? new Vector3(38f, -38f, 0f) : new Vector3(45f, -30f, 0f);
            _sunLight = sunGo.AddComponent<Light>();
            _sunLight.type = LightType.Directional;
            _sunLight.color = isActionDrama ? new Color(1.0f, 0.85f, 0.68f) : new Color(1.0f, 0.94f, 0.86f);
            _sunLight.intensity = isActionDrama ? 1.65f : 1.45f;
            _sunLight.shadows = LightShadows.Soft;

            var rimGo = new GameObject("RimBackLight");
            rimGo.transform.SetParent(_root.transform, false);
            rimGo.transform.localEulerAngles = new Vector3(22f, 150f, 0f);
            var rim = rimGo.AddComponent<Light>();
            rim.type = LightType.Directional;
            rim.color = isActionDrama ? new Color(0.45f, 0.68f, 0.78f) : Color.Lerp(secondary, Color.white, 0.35f);
            rim.intensity = isActionDrama ? 1.15f : 0.75f;

            var groundColor = isActionDrama ? new Color(0.14f, 0.12f, 0.11f) : (bgBot * 1.35f);
            var floorMat = CreateMaterial(groundColor, 0.18f, isActionDrama ? 0.62f : 0.68f, null, ProceduralSurfaceKind.AsphaltWet, new Vector2(8f, 8f), job.seed);
            CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageGround", floorMat, new Vector3(0f, -0.18f, 0f), null, new Vector3(28f, 0.18f, 28f));

            if (!isActionDrama)
            {
                var daisMat = CreateMaterial(bgBot * 1.75f, 0.3f, 0.65f, null, ProceduralSurfaceKind.StoneDust, new Vector2(3f, 3f), job.seed + 1);
                CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageDais", daisMat, new Vector3(0f, 0.04f, 0f), null, new Vector3(6.5f, 0.09f, 6.5f));
                CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "StageGlowRim", CreateMaterial(primary, 0.4f, 0.8f, primary * 1.4f), new Vector3(0f, 0.01f, 0f), null, new Vector3(6.8f, 0.03f, 6.8f));

                var pillarMat = CreateMaterial(primary * 0.45f, 0.35f, 0.5f, null, ProceduralSurfaceKind.StoneDust, new Vector2(1.5f, 3f), job.seed + 2);
                CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "LeftPillar", pillarMat, new Vector3(-2.65f, 2.3f, -2.5f), null, new Vector3(0.4f, 2.3f, 0.4f));
                CreatePrimitive(_root.transform, PrimitiveType.Cylinder, "RightPillar", pillarMat, new Vector3(2.65f, 2.3f, -2.5f), null, new Vector3(0.4f, 2.3f, 0.4f));

                _heroEmblemGo = new GameObject("HeroEmblemPivot");
                _heroEmblemGo.transform.SetParent(_root.transform, false);
                _heroEmblemGo.transform.localPosition = new Vector3(0f, 2.65f, -3.2f);
                var goldMat = CreateMaterial(secondary, 0.75f, 0.75f, secondary * 0.45f);
                CreatePrimitive(_heroEmblemGo.transform, PrimitiveType.Cube, "MandalaRingA", goldMat, Vector3.zero, new Vector3(0f, 0f, 45f), new Vector3(1.25f, 1.25f, 0.08f));
                CreatePrimitive(_heroEmblemGo.transform, PrimitiveType.Cube, "MandalaRingB", CreateMaterial(primary, 0.65f, 0.75f, primary * 0.35f), Vector3.zero, Vector3.zero, new Vector3(0.92f, 0.92f, 0.12f));
                _spinners.Add(_heroEmblemGo.transform);
            }

            var rng = new System.Random(job.seed ^ 7919);
            var emberColor = isActionDrama ? new Color(1.0f, 0.60f, 0.22f) : secondary;
            var emberMat = CreateMaterial(emberColor, 0f, 0.2f, emberColor * (isActionDrama ? 1.8f : 2.2f));
            for (var i = 0; i < 18; i++)
            {
                var p = new Vector3((float)(rng.NextDouble() * 8.0 - 4.0), (float)(0.5 + rng.NextDouble() * 3.4), (float)(-0.8 - rng.NextDouble() * 4.0));
                var orb = CreatePrimitive(_root.transform, PrimitiveType.Sphere, $"Orb_{i}", emberMat, p, null, Vector3.one * (isActionDrama ? 0.055f : 0.08f));
                _floaters.Add((orb.transform, p, 0.8f + (float)rng.NextDouble() * 1.2f, 0.18f + (float)rng.NextDouble() * 0.20f));
            }

            var sparkMat = CreateMaterial(new Color(1.0f, 0.86f, 0.38f), 0f, 0.2f, new Color(1.0f, 0.72f, 0.18f) * 3.5f);
            for (var i = 0; i < 14; i++)
            {
                var dir = new Vector3(
                    (float)(rng.NextDouble() * 2.0 - 1.0),
                    (float)(rng.NextDouble() * 1.3 - 0.15),
                    (float)(rng.NextDouble() * 1.4 - 0.7)).normalized;
                var sp = CreatePrimitive(_root.transform, PrimitiveType.Sphere, $"ImpactSpark_{i}", sparkMat, new Vector3(0f, 1.25f, 0.15f), null, Vector3.one * 0.045f);
                sp.SetActive(false);
                _sparks.Add((sp.transform, dir, 0.55f + (float)rng.NextDouble() * 0.9f));
            }

            LoadBackdrops(job, backdropsDir);
            if (_backdrops.Count > 0)
            {
                var isUrp = GraphicsSettings.currentRenderPipeline != null;
                var backdropShader = (isUrp ? Shader.Find("Universal Render Pipeline/Unlit") : null)
                    ?? Shader.Find("Unlit/Texture")
                    ?? Shader.Find("Standard");
                var backdropMat = new Material(backdropShader) { color = Color.white };
                var quad = CreatePrimitive(_root.transform, PrimitiveType.Quad, "BackdropQuad", backdropMat, new Vector3(0f, 2.3f, -6.5f), null, new Vector3(12.2f * ((float)job.width / Mathf.Max(1, job.height)), 12.2f, 1f));
                _backdropRenderer = quad.GetComponent<MeshRenderer>();
                _backdropRenderer.sharedMaterial.mainTexture = _backdrops[0];
            }
        }

        public void Update(double timeSeconds, UnitySceneRun activeScene, UnityRenderJob job, float impactIntensity = 0f, Vector3? impactCenter = null)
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

            var showSparks = impactIntensity > 0.15f;
            var burstOrigin = impactCenter ?? new Vector3(0f, 1.25f, 0.25f);
            for (var i = 0; i < _sparks.Count; i++)
            {
                var sp = _sparks[i];
                sp.Tr.gameObject.SetActive(showSparks);
                if (!showSparks) continue;
                var phase = ((t * 5.2f + i * 0.11f) % 1f);
                var radius = phase * 0.95f * sp.Speed * impactIntensity;
                sp.Tr.localPosition = burstOrigin + sp.Dir * radius + new Vector3(0f, -phase * phase * 0.35f, 0f);
                var s = Mathf.Lerp(0.065f, 0.015f, phase) * Mathf.Clamp(impactIntensity, 0.4f, 1.4f);
                sp.Tr.localScale = new Vector3(s * 1.4f, s, s);
            }
        }

        private void ApplySettingProps(string setting, UnityRenderJob job)
        {
            _activeSetting = setting ?? string.Empty;
            if (_settingGroup != null) UnityEngine.Object.DestroyImmediate(_settingGroup);
            _settingGroup = new GameObject("SettingProps");
            _settingGroup.transform.SetParent(_root.transform, false);

            var low = _activeSetting.ToLowerInvariant();
            if (IsIndustrialFightHint(low, job))
            {
                if (_heroEmblemGo != null) _heroEmblemGo.SetActive(false);

                var tinMat = CreateMaterial(new Color(0.24f, 0.25f, 0.26f), 0.58f, 0.42f, null, ProceduralSurfaceKind.CorrugatedMetal, new Vector2(4f, 2f), job.seed + 11);
                var darkSteel = CreateMaterial(new Color(0.14f, 0.15f, 0.16f), 0.72f, 0.38f, null, ProceduralSurfaceKind.AsphaltWet, new Vector2(2f, 2f), job.seed + 13);
                var basaltMat = CreateMaterial(new Color(0.17f, 0.16f, 0.16f), 0.10f, 0.35f, null, ProceduralSurfaceKind.StoneDust, new Vector2(3f, 1f), job.seed + 17);
                var drumRust = CreateMaterial(new Color(0.32f, 0.19f, 0.13f), 0.42f, 0.32f, null, ProceduralSurfaceKind.CorrugatedMetal, new Vector2(2f, 2f), job.seed + 19);
                var lampGlow = CreateMaterial(new Color(1.0f, 0.74f, 0.36f), 0f, 0.2f, new Color(1.0f, 0.66f, 0.24f) * 2.4f);

                // Weathered corrugated coal-yard compound sheds & skyline silhouette below overcast night sky
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "CorrugatedWallCenter", tinMat, new Vector3(0f, 1.15f, -3.75f), null, new Vector3(4.8f, 2.3f, 0.16f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ShedRoofCenter", darkSteel, new Vector3(0f, 2.34f, -3.55f), new Vector3(10f, 0f, 0f), new Vector3(5.2f, 0.12f, 1.25f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "CorrugatedWallLeft", tinMat, new Vector3(-3.35f, 1.05f, -2.85f), new Vector3(0f, 26f, 0f), new Vector3(2.9f, 2.1f, 0.16f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ShedRoofLeft", darkSteel, new Vector3(-3.35f, 2.14f, -2.75f), new Vector3(8f, 26f, 0f), new Vector3(3.2f, 0.10f, 1.10f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "CorrugatedWallRight", tinMat, new Vector3(3.35f, 1.05f, -2.85f), new Vector3(0f, -26f, 0f), new Vector3(2.9f, 2.1f, 0.16f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ShedRoofRight", darkSteel, new Vector3(3.35f, 2.14f, -2.75f), new Vector3(8f, -26f, 0f), new Vector3(3.2f, 0.10f, 1.10f));

                // Basalt / rough concrete steps below the compound doorway
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "StoneStep_0", basaltMat, new Vector3(0f, 0.10f, -2.25f), null, new Vector3(2.9f, 0.20f, 1.0f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "StoneStep_1", basaltMat, new Vector3(0f, 0.28f, -2.55f), null, new Vector3(2.4f, 0.20f, 0.85f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "StoneStep_2", basaltMat, new Vector3(0f, 0.46f, -2.85f), null, new Vector3(2.0f, 0.20f, 0.70f));

                // Overhead steel yard crane truss & industrial floodlight against moody sky
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "OverheadGirder", darkSteel, new Vector3(0f, 3.35f, -2.2f), null, new Vector3(8.5f, 0.16f, 0.22f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "PillarBeamL", darkSteel, new Vector3(-2.65f, 1.70f, -2.2f), null, new Vector3(0.16f, 1.70f, 0.16f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "PillarBeamR", darkSteel, new Vector3(2.65f, 1.70f, -2.2f), null, new Vector3(0.16f, 1.70f, 0.16f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "YardFloodLamp", lampGlow, new Vector3(-1.35f, 3.22f, -2.15f), new Vector3(25f, 0f, 0f), new Vector3(0.42f, 0.14f, 0.20f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "YardFloodLampR", lampGlow, new Vector3(1.35f, 3.22f, -2.15f), new Vector3(25f, 0f, 0f), new Vector3(0.42f, 0.14f, 0.20f));

                // Flanking rusted oil drums
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "OilDrumL", drumRust, new Vector3(-2.05f, 0.48f, -1.25f), null, new Vector3(0.54f, 0.48f, 0.54f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "OilDrumR", drumRust, new Vector3(2.15f, 0.48f, -1.15f), null, new Vector3(0.54f, 0.48f, 0.54f));
            }
            else if (low.Contains("door") || low.Contains("gate") || low.Contains("neighbor") || low.Contains("village") || low.Contains("modern"))
            {
                BuildSunlitMohallaGateSet(job);
            }
            else if (low.Contains("chai") || low.Contains("comedy"))
            {
                var promptHay = $"{job?.title} {job?.theme}".ToLowerInvariant();
                if (promptHay.Contains("gate") || promptHay.Contains("door") || promptHay.Contains("kumbh") || promptHay.Contains("mohalla"))
                {
                    BuildSunlitMohallaGateSet(job);
                }
                else
                {
                    var wood = CreateMaterial(new Color(0.42f, 0.25f, 0.13f), 0f, 0.35f, null, ProceduralSurfaceKind.StoneDust, new Vector2(2f, 2f), job.seed + 5);
                    var woodTop = CreateMaterial(new Color(0.54f, 0.33f, 0.18f), 0.05f, 0.45f, null, ProceduralSurfaceKind.FabricWeave, new Vector2(2f, 2f), job.seed + 6);
                    var cupMat = CreateMaterial(new Color(0.84f, 0.45f, 0.20f), 0f, 0.4f);
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ChaiTable", wood, new Vector3(0f, 0.40f, -0.45f), null, new Vector3(1.05f, 0.62f, 0.56f));
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "ChaiTableTop", woodTop, new Vector3(0f, 0.73f, -0.45f), null, new Vector3(1.16f, 0.06f, 0.64f));
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "ChaiCupA", cupMat, new Vector3(-0.22f, 0.82f, -0.42f), null, new Vector3(0.09f, 0.06f, 0.09f));
                    CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "ChaiCupB", cupMat, new Vector3(0.22f, 0.82f, -0.42f), null, new Vector3(0.09f, 0.06f, 0.09f));
                }
            }
            else if (low.Contains("temple") || low.Contains("vedic") || low.Contains("ashram") || low.Contains("river") || low.Contains("himalaya") || low.Contains("palace"))
            {
                BuildSacredTempleCourtyardSet(low, job);
            }
        }

        private void BuildSunlitMohallaGateSet(UnityRenderJob job)
        {
            if (_heroEmblemGo != null) _heroEmblemGo.SetActive(false);

            // Switch lighting & camera sky to bright golden-hour neighborhood sunlight (MJO street vibe)
            if (_sunLight != null)
            {
                _sunLight.color = new Color(1.0f, 0.93f, 0.78f);
                _sunLight.intensity = 1.85f;
                _sunLight.transform.localEulerAngles = new Vector3(36f, -42f, 0f);
            }
            RenderSettings.ambientLight = new Color(0.45f, 0.48f, 0.54f);
            RenderSettings.fogColor = new Color(0.72f, 0.82f, 0.94f);
            RenderSettings.fogDensity = 0.008f;
            if (Camera.main != null) Camera.main.backgroundColor = new Color(0.38f, 0.62f, 0.88f);

            var cobbleMat = CreateMaterial(new Color(0.68f, 0.65f, 0.62f), 0.05f, 0.35f, null, ProceduralSurfaceKind.CobbleTile, new Vector2(10f, 10f), job.seed + 21);
            var brickMat = CreateMaterial(new Color(0.84f, 0.62f, 0.48f), 0.02f, 0.28f, null, ProceduralSurfaceKind.BrickWall, new Vector2(4f, 5f), job.seed + 22);
            var plasterMat = CreateMaterial(new Color(0.88f, 0.79f, 0.66f), 0.02f, 0.30f, null, ProceduralSurfaceKind.StoneDust, new Vector2(2f, 2f), job.seed + 23);
            var ironMat = CreateMaterial(new Color(0.11f, 0.11f, 0.13f), 0.72f, 0.55f);
            var goldTrim = CreateMaterial(new Color(0.95f, 0.78f, 0.32f), 0.85f, 0.78f, new Color(0.8f, 0.6f, 0.2f) * 0.25f);
            var treeMat = CreateMaterial(new Color(0.18f, 0.44f, 0.18f), 0f, 0.25f, null, ProceduralSurfaceKind.Foliage, new Vector2(3f, 3f), job.seed + 24);
            var trunkMat = CreateMaterial(new Color(0.32f, 0.22f, 0.14f), 0f, 0.25f);

            // Interlocking cobble street pavement over dais height
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "MohallaStreetTile", cobbleMat, new Vector3(0f, 0.11f, 0f), null, new Vector3(14f, 0.05f, 14f));

            // Multi-story brick neighborhood houses left, center-left & right
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "HouseLeftWall", brickMat, new Vector3(-3.3f, 2.3f, -2.5f), new Vector3(0f, 18f, 0f), new Vector3(2.8f, 4.6f, 2.4f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "HouseLeftTrim", plasterMat, new Vector3(-3.3f, 3.0f, -2.5f), new Vector3(0f, 18f, 0f), new Vector3(2.9f, 0.24f, 2.5f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "HouseLeftWindow", ironMat, new Vector3(-2.8f, 2.2f, -1.35f), new Vector3(0f, 18f, 0f), new Vector3(0.95f, 0.90f, 0.10f));

            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "HouseRightWall", plasterMat, new Vector3(3.3f, 2.1f, -2.4f), new Vector3(0f, -18f, 0f), new Vector3(2.9f, 4.2f, 2.3f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "HouseRightWindow", ironMat, new Vector3(2.75f, 2.1f, -1.25f), new Vector3(0f, -18f, 0f), new Vector3(0.95f, 0.85f, 0.10f));

            // Stone front steps leading up to ornate black & gold wrought-iron gate
            for (var s = 0; s < 4; s++)
            {
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, $"GateStep_{s}", plasterMat, new Vector3(0f, 0.18f + s * 0.10f, -1.85f - s * 0.22f), null, new Vector3(3.1f, 0.10f, 0.26f));
            }
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "GateArchPillarL", plasterMat, new Vector3(-1.45f, 1.85f, -2.75f), null, new Vector3(0.45f, 3.4f, 0.45f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "GateArchPillarR", plasterMat, new Vector3(1.45f, 1.85f, -2.75f), null, new Vector3(0.45f, 3.4f, 0.45f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "GateLintelRoof", brickMat, new Vector3(0f, 3.45f, -2.70f), null, new Vector3(3.55f, 0.42f, 0.75f));

            // Ornate double iron compound gate + vertical bars + gold crest rings + handles
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "IronGateBack", ironMat, new Vector3(0f, 1.85f, -2.78f), null, new Vector3(2.55f, 2.75f, 0.10f));
            for (var bx = -1.0f; bx <= 1.0f; bx += 0.33f)
            {
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, $"GateBar_{bx:0.0}", goldTrim, new Vector3(bx, 1.85f, -2.71f), null, new Vector3(0.035f, 1.32f, 0.035f));
            }
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "GateEmblemL", goldTrim, new Vector3(-0.55f, 2.05f, -2.69f), new Vector3(90f, 0f, 0f), new Vector3(0.46f, 0.04f, 0.46f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "GateEmblemR", goldTrim, new Vector3(0.55f, 2.05f, -2.69f), new Vector3(90f, 0f, 0f), new Vector3(0.46f, 0.04f, 0.46f));

            // Leafy neighborhood trees & electric pole in alley depth
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "TreeTrunkL", trunkMat, new Vector3(-2.3f, 1.5f, -4.4f), null, new Vector3(0.18f, 1.5f, 0.18f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Sphere, "TreeCanopyL", treeMat, new Vector3(-2.3f, 3.2f, -4.4f), null, new Vector3(1.8f, 1.5f, 1.7f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "ElectricPole", ironMat, new Vector3(2.5f, 2.6f, -4.8f), null, new Vector3(0.10f, 2.6f, 0.10f));
        }

        private void BuildSacredTempleCourtyardSet(string low, UnityRenderJob job)
        {
            var stone = CreateMaterial(new Color(0.56f, 0.36f, 0.22f), 0.05f, 0.42f, null, ProceduralSurfaceKind.StoneDust, new Vector2(3f, 3f), job.seed + 7);
            var darkGranite = CreateMaterial(new Color(0.18f, 0.17f, 0.19f), 0.25f, 0.58f, null, ProceduralSurfaceKind.StoneDust, new Vector2(2f, 2f), job.seed + 8);
            var goldTrim = CreateMaterial(new Color(0.94f, 0.72f, 0.24f), 0.82f, 0.76f, new Color(0.95f, 0.65f, 0.15f) * 0.35f);
            var flame = CreateMaterial(new Color(1f, 0.82f, 0.24f), 0f, 0.2f, new Color(1f, 0.62f, 0.14f) * 3.2f);

            // Carved Sanctum Mandap arch & outer carved pillars
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "MandapStep", stone, new Vector3(0f, 0.18f, -1.9f), null, new Vector3(3.4f, 0.20f, 1.2f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "MandapLintel", stone, new Vector3(0f, 3.15f, -2.5f), null, new Vector3(4.8f, 0.38f, 0.65f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cube, "MandapSpire", goldTrim, new Vector3(0f, 3.65f, -2.5f), null, new Vector3(2.2f, 0.55f, 0.55f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "MandapKalash", goldTrim, new Vector3(0f, 4.15f, -2.5f), null, new Vector3(0.24f, 0.28f, 0.24f));

            // Glowing Sanctum Altar / Sacred Shivling centerpiece
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "SanctumPeeth", darkGranite, new Vector3(0f, 0.46f, -1.95f), null, new Vector3(0.75f, 0.28f, 0.75f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Capsule, "SacredLingam", darkGranite, new Vector3(0f, 0.92f, -1.95f), null, new Vector3(0.36f, 0.38f, 0.36f));
            CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "AltarGlowRing", flame, new Vector3(0f, 0.62f, -1.95f), null, new Vector3(0.84f, 0.03f, 0.84f));

            // Brass floor diyas flanking the sanctum
            foreach (var sx in new[] { -2.15f, -0.95f, 0.95f, 2.15f })
            {
                var zPos = Math.Abs(sx) > 1.5f ? -0.45f : -1.55f;
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, $"DiyaBase_{sx}", stone, new Vector3(sx, 0.34f, zPos), null, new Vector3(0.28f, 0.24f, 0.28f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Sphere, $"DiyaFlame_{sx}", flame, new Vector3(sx, 0.68f, zPos), null, new Vector3(0.14f, 0.18f, 0.14f));
            }

            if (low.Contains("ashram") || low.Contains("forest") || low.Contains("river"))
            {
                var treeMat = CreateMaterial(new Color(0.16f, 0.42f, 0.18f), 0f, 0.25f, null, ProceduralSurfaceKind.Foliage, new Vector2(3f, 3f), job.seed + 29);
                var trunkMat = CreateMaterial(new Color(0.30f, 0.20f, 0.12f), 0f, 0.25f);
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Cylinder, "AshramTreeL", trunkMat, new Vector3(-2.9f, 1.3f, -2.8f), null, new Vector3(0.22f, 1.3f, 0.22f));
                CreatePrimitive(_settingGroup.transform, PrimitiveType.Sphere, "AshramCanopyL", treeMat, new Vector3(-2.9f, 2.75f, -2.8f), null, new Vector3(1.8f, 1.3f, 1.7f));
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
