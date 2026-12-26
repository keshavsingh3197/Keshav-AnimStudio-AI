using System.Collections.Generic;
using System.IO;
using AnimStudio.HanumanMakardhwaj;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace AnimStudio.HanumanMakardhwaj.Editor
{
    /// <summary>
    /// Builds the complete Hanuman Ji vs Makardhwaj (Gates of Patal Lok) Unity 6 scene:
    /// - Imports Assets/Models/HanumanVsMakardhwaj.fbx (sculpted MPFB2 rigs + baked 5.5s clash)
    /// - Applies PBR + Emissive materials differentiating Father (solar gold/saffron) vs Son (teal/cyan/silver)
    /// - Constructs the Gates of Patal Lok basalt temple arena, glowing portal, twin teal waterfalls,
    ///   4 flickering flame braziers, wet reflective stone floor, shattered pillars, and exponential fog
    /// - Captures 4 verification PNGs (1280x720) in Previews/
    /// </summary>
    public static class HanumanMakardhwajSceneBuilder
    {
        private const string ModelPath = "Assets/Models/HanumanVsMakardhwaj.fbx";
        private const string ScenePath = "Assets/Scenes/HanumanVsMakardhwaj.unity";

        [MenuItem("AnimStudio/Build Hanuman vs Makardhwaj Scene")]
        public static void BuildOnly()
        {
            BuildInternal(capturePreview: false);
        }

        public static void BuildAndCapture()
        {
            BuildInternal(capturePreview: true);
        }

        private static void BuildInternal(bool capturePreview)
        {
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);

            var importer = AssetImporter.GetAtPath(ModelPath) as ModelImporter;
            if (importer != null)
            {
                importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
                importer.animationType = ModelImporterAnimationType.Legacy;
                importer.importAnimation = true;
                importer.SaveAndReimport();
            }

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Shader particleShader = Shader.Find("Particles/Standard Unlit") ?? Shader.Find("Legacy Shaders/Particles/Additive");

            // ------------------------------------------------------------------
            // 1. Instantiate Fighters FBX
            // ------------------------------------------------------------------
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
            if (prefab == null)
            {
                Debug.LogError($"Could not load FBX at {ModelPath}");
                return;
            }

            var fighters = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            fighters.name = "HanumanVsMakardhwaj_Fighters";
            fighters.transform.position = Vector3.zero;
            fighters.transform.rotation = Quaternion.Euler(0f, 180f, 0f);

            // Configure Legacy Animation clip looping cleanly
            var legacyAnim = fighters.GetComponent<Animation>();
            if (legacyAnim != null && legacyAnim.clip != null)
            {
                legacyAnim.wrapMode = WrapMode.Loop;
                legacyAnim.playAutomatically = true;
            }

            ApplyFighterMaterials(fighters, lit);

            Transform hanAnchor = FindDeepChild(fighters.transform, "HanumanJi_Group");
            Transform makAnchor = FindDeepChild(fighters.transform, "Makardhwaj_Group");

            // ------------------------------------------------------------------
            // 2. Build Gates of Patal Lok Arena
            // ------------------------------------------------------------------
            var envRoot = new GameObject("GatesOfPatalLok_Arena");
            var brazierLights = new List<Light>();
            BuildArena(envRoot.transform, lit, particleShader, brazierLights);

            // ------------------------------------------------------------------
            // 3. Dramatic Atmosphere, Fog & Warm-vs-Cool Lighting (BALANCED — NO BLOWOUT!)
            // ------------------------------------------------------------------
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.06f, 0.10f, 0.15f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.04f, 0.09f, 0.14f);
            RenderSettings.fogDensity = 0.028f;

            // Main dramatic cool-moon/temple key light
            var keyGo = new GameObject("PatalKeyLight");
            var key = keyGo.AddComponent<Light>();
            key.type = LightType.Directional;
            key.color = new Color(0.76f, 0.86f, 1.0f);
            key.intensity = 0.72f;
            key.shadows = LightShadows.Soft;
            key.shadowStrength = 0.85f;
            keyGo.transform.rotation = Quaternion.Euler(34f, -24f, 0f);

            // Hanuman solar-saffron rim light (right side in camera space)
            var hanRimGo = new GameObject("HanumanSolarRimLight");
            var hanRim = hanRimGo.AddComponent<Light>();
            hanRim.type = LightType.Point;
            hanRim.color = new Color(1.0f, 0.56f, 0.14f);
            hanRim.intensity = 3.2f;
            hanRim.range = 8.5f;
            hanRim.shadows = LightShadows.Soft;
            hanRimGo.transform.position = new Vector3(2.8f, 2.5f, 1.2f);

            // Hanuman warm front fill so face & tilak read crisply
            var hanFillGo = new GameObject("HanumanFaceFill");
            var hanFill = hanFillGo.AddComponent<Light>();
            hanFill.type = LightType.Point;
            hanFill.color = new Color(1.0f, 0.80f, 0.55f);
            hanFill.intensity = 1.65f;
            hanFill.range = 6.0f;
            hanFillGo.transform.position = new Vector3(0.55f, 1.75f, -2.0f);

            // Makardhwaj electric-cyan rim light (left side in camera space)
            var makRimGo = new GameObject("MakardhwajCyanRimLight");
            var makRim = makRimGo.AddComponent<Light>();
            makRim.type = LightType.Point;
            makRim.color = new Color(0.14f, 0.88f, 1.0f);
            makRim.intensity = 3.2f;
            makRim.range = 8.5f;
            makRim.shadows = LightShadows.Soft;
            makRimGo.transform.position = new Vector3(-2.8f, 2.5f, 1.2f);

            // Makardhwaj cool front fill so glowing eyes & makara crown pop
            var makFillGo = new GameObject("MakardhwajFaceFill");
            var makFill = makFillGo.AddComponent<Light>();
            makFill.type = LightType.Point;
            makFill.color = new Color(0.55f, 0.90f, 1.0f);
            makFill.intensity = 1.6f;
            makFill.range = 6.0f;
            makFillGo.transform.position = new Vector3(-0.55f, 1.75f, -2.0f);

            // ------------------------------------------------------------------
            // 4. Clash VFX (Sleek Thin Energy Halo + Gold/Cyan Sparks + Water Skid Spray)
            // ------------------------------------------------------------------
            var vfxRoot = new GameObject("CombatVFX");
            var ringGo = CreateThinEnergyRing(vfxRoot.transform, "ClashShockwaveRing",
                new Vector3(0.0f, 1.28f, -0.05f), 0.72f, 0.045f,
                MakeEmissiveMat(lit, new Color(1.0f, 0.76f, 0.22f, 0.92f), new Color(1.0f, 0.62f, 0.12f) * 2.1f));

            var clashLightGo = new GameObject("ClashFlashLight");
            clashLightGo.transform.SetParent(vfxRoot.transform);
            clashLightGo.transform.position = new Vector3(0.0f, 1.32f, -0.35f);
            var clashLight = clashLightGo.AddComponent<Light>();
            clashLight.type = LightType.Point;
            clashLight.color = new Color(1.0f, 0.88f, 0.56f);
            clashLight.intensity = 2.6f;
            clashLight.range = 6.5f;

            var sparksGold = CreateSparkBurst(vfxRoot.transform, "ClashSparks_Gold", new Vector3(0.0f, 1.32f, -0.05f),
                new Color(1.0f, 0.68f, 0.14f), particleShader, 85);
            var sparksCyan = CreateSparkBurst(vfxRoot.transform, "ClashSparks_Cyan", new Vector3(0.0f, 1.32f, -0.05f),
                new Color(0.18f, 0.94f, 1.0f), particleShader, 85);
            var skidSpray = CreateWaterSpray(vfxRoot.transform, "Makardhwaj_SkidSpray", new Vector3(-1.5f, 0.06f, 0.0f),
                new Color(0.46f, 0.92f, 1.0f, 0.75f), particleShader);

            // ------------------------------------------------------------------
            // 5. Hero Camera + HanumanMakardhwajDirector
            // ------------------------------------------------------------------
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.03f, 0.07f, 0.12f);
            cam.fieldOfView = 38f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 120f;
            camGo.transform.position = new Vector3(0.0f, 1.85f, -6.4f);
            camGo.transform.LookAt(new Vector3(0.0f, 1.15f, 0.0f));

            var director = camGo.AddComponent<HanumanMakardhwajDirector>();
            director.fightersRoot = fighters.transform;
            director.hanumanAnchor = hanAnchor;
            director.makardhwajAnchor = makAnchor;
            director.heroCamera = cam;
            director.clashSparksGold = sparksGold;
            director.clashSparksCyan = sparksCyan;
            director.skidWaterSpray = skidSpray;
            director.shockwaveRing = ringGo.transform;
            director.clashFlashLight = clashLight;
            director.brazierLights = brazierLights.ToArray();

            // ------------------------------------------------------------------
            // 6. Save Scene
            // ------------------------------------------------------------------
            Directory.CreateDirectory(Path.GetDirectoryName(ScenePath));
            EditorSceneManager.SaveScene(scene, ScenePath);
            Debug.Log($"SAVED_UNITY_SCENE: {ScenePath}");

            // ------------------------------------------------------------------
            // 7. Capture 4 Verification Preview PNGs (1280x720)
            // ------------------------------------------------------------------
            if (capturePreview)
            {
                string previewDir = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "Previews"));
                Directory.CreateDirectory(previewDir);

                // Shot 1: Wide Establishing — Gates of Patal Lok + Waterfalls + Braziers + Clash
                ringGo.SetActive(false);
                clashLight.intensity = 2.0f;
                camGo.transform.position = new Vector3(0.0f, 1.92f, -6.5f);
                camGo.transform.LookAt(new Vector3(0.0f, 1.25f, 0.0f));
                cam.fieldOfView = 42f;
                CaptureCamera(cam, Path.Combine(previewDir, "hm_unity_01_establishing.png"), 1280, 720);

                // Shot 2: Dynamic Low-Angle Clash with sleek glowing energy halo & balanced flash
                ringGo.SetActive(true);
                ringGo.transform.localScale = Vector3.one * 1.15f;
                clashLight.intensity = 2.8f;
                camGo.transform.position = new Vector3(0.45f, 1.05f, -3.55f);
                camGo.transform.LookAt(new Vector3(0.0f, 1.24f, 0.0f));
                cam.fieldOfView = 36f;
                CaptureCamera(cam, Path.Combine(previewDir, "hm_unity_02_clash.png"), 1280, 720);

                // Shot 3: Hanuman Ji Close-Up Hero Portrait
                ringGo.SetActive(false);
                clashLight.intensity = 0.6f;
                Vector3 hCenter = hanAnchor != null ? hanAnchor.position + Vector3.up * 1.44f : new Vector3(1.18f, 1.44f, 0.0f);
                camGo.transform.position = hCenter + new Vector3(-0.95f, 0.14f, -1.75f);
                camGo.transform.LookAt(hCenter);
                cam.fieldOfView = 34f;
                CaptureCamera(cam, Path.Combine(previewDir, "hm_unity_03_hanuman_closeup.png"), 1280, 720);

                // Shot 4: Makardhwaj Close-Up Hero Portrait
                Vector3 mCenter = makAnchor != null ? makAnchor.position + Vector3.up * 1.42f : new Vector3(-1.18f, 1.42f, 0.0f);
                camGo.transform.position = mCenter + new Vector3(0.95f, 0.14f, -1.75f);
                camGo.transform.LookAt(mCenter);
                cam.fieldOfView = 34f;
                CaptureCamera(cam, Path.Combine(previewDir, "hm_unity_04_makardhwaj_closeup.png"), 1280, 720);

                // Restore default camera framing on saved scene
                camGo.transform.position = new Vector3(0.0f, 1.85f, -6.4f);
                camGo.transform.LookAt(new Vector3(0.0f, 1.15f, 0.0f));
                cam.fieldOfView = 38f;
                ringGo.SetActive(false);
                EditorSceneManager.SaveScene(scene, ScenePath);
            }
        }

        private static void ApplyFighterMaterials(GameObject root, Shader lit)
        {
            // Shared Palette — Lord Hanuman Ji (Father: Solar Gold & Saffron)
            var hanSkin = MakeMat(lit, new Color(0.68f, 0.44f, 0.28f), 0.05f, 0.34f);
            var hanGold = MakeMat(lit, new Color(0.96f, 0.72f, 0.18f), 0.92f, 0.80f);
            var hanGoldEmit = MakeEmissiveMat(lit, new Color(1.0f, 0.78f, 0.22f), new Color(1.0f, 0.64f, 0.12f) * 1.65f);
            var hanSaffron = MakeMat(lit, new Color(0.94f, 0.36f, 0.05f), 0.04f, 0.44f);
            var hanHair = MakeMat(lit, new Color(0.11f, 0.07f, 0.05f), 0.05f, 0.38f);
            var hanRuby = MakeEmissiveMat(lit, new Color(0.88f, 0.08f, 0.12f), new Color(0.85f, 0.10f, 0.08f) * 0.9f);
            var hanEmerald = MakeEmissiveMat(lit, new Color(0.08f, 0.72f, 0.34f), new Color(0.08f, 0.62f, 0.28f) * 0.6f);
            var hanWhite = MakeMat(lit, new Color(0.97f, 0.95f, 0.90f), 0.02f, 0.40f);
            var hanIris = MakeMat(lit, new Color(0.28f, 0.14f, 0.05f), 0.05f, 0.85f);
            var hanPupil = MakeMat(lit, new Color(0.02f, 0.01f, 0.01f), 0.0f, 0.95f);

            // Shared Palette — Makardhwaj (Son: Aquatic Teal, Silver-Obsidian & Electric Cyan)
            var makSkin = MakeMat(lit, new Color(0.38f, 0.46f, 0.50f), 0.08f, 0.40f);
            var makArmor = MakeMat(lit, new Color(0.07f, 0.26f, 0.32f), 0.78f, 0.74f);
            var makSilver = MakeMat(lit, new Color(0.76f, 0.84f, 0.90f), 0.94f, 0.84f);
            var makCyanGlow = MakeEmissiveMat(lit, new Color(0.18f, 0.94f, 1.0f), new Color(0.12f, 0.88f, 1.0f) * 2.6f);
            var makDhoti = MakeMat(lit, new Color(0.05f, 0.38f, 0.36f), 0.06f, 0.48f);
            var makHair = MakeMat(lit, new Color(0.04f, 0.08f, 0.16f), 0.08f, 0.46f);
            var makObsidian = MakeMat(lit, new Color(0.09f, 0.12f, 0.16f), 0.82f, 0.78f);

            foreach (var r in root.GetComponentsInChildren<Renderer>(true))
            {
                string n = r.name;
                if (n.StartsWith("Hanuman_Base"))
                {
                    if (n.Contains("Body") || n.Contains("Tail")) r.sharedMaterial = hanSkin;
                    else if (n.Contains("DhotiGoldHem")) r.sharedMaterial = hanGold;
                    else if (n.Contains("Dhoti") || n.Contains("Sash")) r.sharedMaterial = hanSaffron;
                    else if (n.Contains("CrownHalo") || n.Contains("HaloPetal") || n.Contains("GadaHead") || n.Contains("GadaSpike"))
                        r.sharedMaterial = hanGoldEmit;
                    else if (n.Contains("Crown") || n.Contains("Gada") || n.Contains("NeckHaar") || n.Contains("NeckKanthi") ||
                             n.Contains("Armlet") || n.Contains("Wrist") || n.Contains("Anklet") || n.Contains("Belt") || n.Contains("Kundal"))
                        r.sharedMaterial = hanGold;
                    else if (n.Contains("Ruby") || n.Contains("TilakRed")) r.sharedMaterial = hanRuby;
                    else if (n.Contains("Emerald")) r.sharedMaterial = hanEmerald;
                    else if (n.Contains("Janeu") || n.Contains("TilakW") || n.Contains("EyeW")) r.sharedMaterial = hanWhite;
                    else if (n.Contains("EyeI")) r.sharedMaterial = hanIris;
                    else if (n.Contains("EyeP")) r.sharedMaterial = hanPupil;
                    else if (n.Contains("Hair") || n.Contains("Brow") || n.Contains("TailTuft")) r.sharedMaterial = hanHair;
                    else r.sharedMaterial = hanSkin;
                }
                else if (n.StartsWith("Makardhwaj"))
                {
                    if (n.Contains("Body")) r.sharedMaterial = makSkin;
                    else if (n.Contains("Eye")) r.sharedMaterial = makCyanGlow;
                    else if (n.Contains("MakaraGadaRing") || n.Contains("MakaraGadaSpike") || n.Contains("MakaraGadaBelt") || n.Contains("ChestCrest"))
                        r.sharedMaterial = makCyanGlow;
                    else if (n.Contains("MakaraGadaHead") || n.Contains("MakaraGadaFlute"))
                        r.sharedMaterial = makObsidian;
                    else if (n.Contains("MakaraGada")) r.sharedMaterial = makSilver;
                    else if (n.Contains("Circlet") || n.Contains("BeltBuckle") || n.Contains("PauldronTrim"))
                        r.sharedMaterial = makSilver;
                    else if (n.Contains("ChestArmor") || n.Contains("Pauldron") || n.Contains("Bracer") || n.Contains("BootCuff"))
                        r.sharedMaterial = makArmor;
                    else if (n.Contains("Pants") || n.Contains("RaggedCloth") || n.Contains("Tail"))
                        r.sharedMaterial = makDhoti;
                    else if (n.Contains("Mane") || n.Contains("Brow") || n.Contains("TailTuft"))
                        r.sharedMaterial = makHair;
                    else r.sharedMaterial = makArmor;
                }
            }
        }

        private static void BuildArena(Transform parent, Shader lit, Shader particleShader, List<Light> brazierLights)
        {
            var wetBasalt = MakeMat(lit, new Color(0.09f, 0.11f, 0.14f), 0.18f, 0.78f);
            var darkStone = MakeMat(lit, new Color(0.11f, 0.12f, 0.15f), 0.10f, 0.34f);
            var carvedTrim = MakeMat(lit, new Color(0.22f, 0.24f, 0.28f), 0.30f, 0.48f);
            var portalGlow = MakeEmissiveMat(lit, new Color(0.05f, 0.42f, 0.50f), new Color(0.04f, 0.34f, 0.44f) * 0.9f);
            var bronzeMat = MakeMat(lit, new Color(0.32f, 0.22f, 0.12f), 0.82f, 0.56f);

            // Wet reflective stone courtyard floor
            var floor = MakeBox(parent, "PatalCourtyardFloor", new Vector3(0f, -0.15f, 0f), new Vector3(28f, 0.3f, 24f), wetBasalt);
            floor.isStatic = true;

            // Raised circular battle dais rim
            var dais = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            dais.name = "BattleDaisTrim";
            dais.transform.SetParent(parent);
            dais.transform.position = new Vector3(0f, -0.02f, 0f);
            dais.transform.localScale = new Vector3(7.4f, 0.04f, 7.4f);
            dais.GetComponent<Renderer>().sharedMaterial = wetBasalt;

            // Colossal Gates of Patal Lok arch
            MakeBox(parent, "GatePillar_L", new Vector3(-3.8f, 4.2f, 5.8f), new Vector3(2.2f, 8.6f, 2.2f), darkStone);
            MakeBox(parent, "GatePillar_R", new Vector3(3.8f, 4.2f, 5.8f), new Vector3(2.2f, 8.6f, 2.2f), darkStone);
            MakeBox(parent, "GateLintel_Main", new Vector3(0f, 8.2f, 5.8f), new Vector3(11.6f, 1.8f, 2.6f), darkStone);
            MakeBox(parent, "GateLintel_Cap", new Vector3(0f, 9.6f, 5.8f), new Vector3(13.2f, 0.9f, 3.0f), carvedTrim);
            MakeBox(parent, "GateTrim_L", new Vector3(-2.65f, 4.2f, 5.5f), new Vector3(0.32f, 8.2f, 0.45f), carvedTrim);
            MakeBox(parent, "GateTrim_R", new Vector3(2.65f, 4.2f, 5.5f), new Vector3(0.32f, 8.2f, 0.45f), carvedTrim);

            // Glowing subterranean teal portal energy behind the arch
            var portal = MakeBox(parent, "PatalPortalEnergy", new Vector3(0f, 3.8f, 6.2f), new Vector3(5.3f, 7.4f, 0.2f), portalGlow);
            Object.DestroyImmediate(portal.GetComponent<Collider>());
            var portalLightGo = new GameObject("PatalPortalLight");
            portalLightGo.transform.SetParent(parent);
            portalLightGo.transform.position = new Vector3(0f, 3.5f, 4.6f);
            var portalLight = portalLightGo.AddComponent<Light>();
            portalLight.type = LightType.Point;
            portalLight.color = new Color(0.10f, 0.84f, 0.92f);
            portalLight.intensity = 2.6f;
            portalLight.range = 14f;

            // Flanking basalt cliff walls
            MakeBox(parent, "CliffWall_L", new Vector3(-10.5f, 5.5f, 6.2f), new Vector3(9.5f, 12.0f, 4.5f), darkStone);
            MakeBox(parent, "CliffWall_R", new Vector3(10.5f, 5.5f, 6.2f), new Vector3(9.5f, 12.0f, 4.5f), darkStone);
            MakeBox(parent, "CliffBack_Wall", new Vector3(0f, 6.0f, 8.8f), new Vector3(30f, 14.0f, 2.0f), darkStone);

            // Perimeter temple pillars (kept clear of center sightline!)
            Vector3[] pillarPos =
            {
                new Vector3(-5.8f, 1.8f, 2.6f),
                new Vector3(5.8f, 2.3f, 2.6f),
                new Vector3(-6.4f, 1.2f, -1.6f),
                new Vector3(6.4f, 1.5f, -1.6f),
            };
            float[] pillarH = { 3.6f, 4.6f, 2.4f, 3.0f };
            for (int i = 0; i < pillarPos.Length; i++)
            {
                MakeBox(parent, $"ShatteredPillar_{i}", pillarPos[i], new Vector3(0.85f, pillarH[i], 0.85f), darkStone);
                MakeBox(parent, $"ShatteredPillarCap_{i}", pillarPos[i] + Vector3.up * (pillarH[i] * 0.5f),
                    new Vector3(1.05f, 0.25f, 1.05f), carvedTrim);
            }

            // 4 blazing stone braziers flanking the courtyard
            Vector3[] brazierPos =
            {
                new Vector3(-4.2f, 0f, 3.2f),
                new Vector3(4.2f, 0f, 3.2f),
                new Vector3(-4.6f, 0f, -1.4f),
                new Vector3(4.6f, 0f, -1.4f),
            };
            for (int i = 0; i < brazierPos.Length; i++)
            {
                var b = new GameObject($"Brazier_{i}");
                b.transform.SetParent(parent);
                b.transform.position = brazierPos[i];
                var stand = MakeBox(b.transform, "Stand", Vector3.zero, new Vector3(0.45f, 1.1f, 0.45f), bronzeMat);
                stand.transform.localPosition = new Vector3(0f, 0.55f, 0f);
                var bowl = MakeBox(b.transform, "Bowl", Vector3.zero, new Vector3(0.85f, 0.25f, 0.85f), bronzeMat);
                bowl.transform.localPosition = new Vector3(0f, 1.15f, 0f);

                var flame = CreateFlame(b.transform, new Vector3(0f, 1.28f, 0f), particleShader);
                flame.Play();

                var blGo = new GameObject($"BrazierLight_{i}");
                blGo.transform.SetParent(b.transform);
                blGo.transform.localPosition = new Vector3(0f, 1.75f, 0f);
                var bl = blGo.AddComponent<Light>();
                bl.type = LightType.Point;
                bl.color = new Color(1.0f, 0.54f, 0.14f);
                bl.intensity = 2.4f;
                bl.range = 8.5f;
                brazierLights.Add(bl);
            }

            // Twin glowing teal waterfalls cascading down flanking cliffs
            CreateWaterfall(parent, "Waterfall_L", new Vector3(-7.4f, 7.6f, 3.9f), particleShader, lit);
            CreateWaterfall(parent, "Waterfall_R", new Vector3(7.4f, 7.6f, 3.9f), particleShader, lit);
        }

        private static GameObject CreateThinEnergyRing(Transform parent, string name, Vector3 pos, float radius, float thickness, Material mat)
        {
            var root = new GameObject(name);
            root.transform.SetParent(parent);
            root.transform.position = pos;
            int segs = 32;
            for (int i = 0; i < segs; i++)
            {
                float a = (i / (float)segs) * Mathf.PI * 2f;
                var seg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                seg.name = $"RingSeg_{i}";
                seg.transform.SetParent(root.transform);
                seg.transform.localPosition = new Vector3(Mathf.Cos(a) * radius, Mathf.Sin(a) * radius, 0f);
                seg.transform.localRotation = Quaternion.Euler(0f, 0f, a * Mathf.Rad2Deg);
                float segLen = 2f * Mathf.PI * radius / segs * 1.15f;
                seg.transform.localScale = new Vector3(thickness, segLen, thickness);
                Object.DestroyImmediate(seg.GetComponent<Collider>());
                seg.GetComponent<Renderer>().sharedMaterial = mat;
            }
            return root;
        }

        private static GameObject MakeBox(Transform parent, string name, Vector3 pos, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent);
            go.transform.position = pos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        private static ParticleSystem CreateFlame(Transform parent, Vector3 localPos, Shader shader)
        {
            var go = new GameObject("FlameParticles");
            go.transform.SetParent(parent);
            go.transform.localPosition = localPos;
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.startLifetime = 0.65f;
            main.startSpeed = 1.6f;
            main.startSize = 0.42f;
            main.startColor = new Color(1.0f, 0.56f, 0.12f, 0.9f);
            main.gravityModifier = -0.35f;
            main.loop = true;
            var emission = ps.emission;
            emission.rateOverTime = 26f;
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Cone;
            shape.angle = 14f;
            shape.radius = 0.24f;
            var r = ps.GetComponent<ParticleSystemRenderer>();
            r.material = new Material(shader);
            r.material.color = new Color(1.0f, 0.62f, 0.16f, 0.95f);
            return ps;
        }

        private static void CreateWaterfall(Transform parent, string name, Vector3 pos, Shader particleShader, Shader lit)
        {
            var wf = new GameObject(name);
            wf.transform.SetParent(parent);
            wf.transform.position = pos;

            // Core glowing sheet (localPosition!)
            var sheet = MakeBox(wf.transform, "WaterSheet", Vector3.zero, new Vector3(1.55f, 7.6f, 0.16f),
                MakeEmissiveMat(lit, new Color(0.10f, 0.72f, 0.84f, 0.8f), new Color(0.08f, 0.56f, 0.72f) * 0.85f));
            sheet.transform.localPosition = new Vector3(0f, -3.7f, 0f);
            Object.DestroyImmediate(sheet.GetComponent<Collider>());

            // Cascading mist particles
            var psGo = new GameObject("WaterfallMist");
            psGo.transform.SetParent(wf.transform);
            psGo.transform.position = pos;
            var ps = psGo.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.startLifetime = 1.6f;
            main.startSpeed = 4.6f;
            main.startSize = 0.65f;
            main.startColor = new Color(0.32f, 0.92f, 1.0f, 0.45f);
            main.gravityModifier = 0.25f;
            psGo.transform.rotation = Quaternion.Euler(90f, 0f, 0f);
            var emission = ps.emission;
            emission.rateOverTime = 38f;
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(1.5f, 0.2f, 0.2f);
            var r = ps.GetComponent<ParticleSystemRenderer>();
            r.material = new Material(particleShader);
            r.material.color = new Color(0.36f, 0.92f, 1.0f, 0.55f);
            ps.Play();
        }

        private static ParticleSystem CreateSparkBurst(Transform parent, string name, Vector3 pos, Color color, Shader shader, int count)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent);
            go.transform.position = pos;
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.duration = 0.5f;
            main.loop = false;
            main.playOnAwake = false;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.28f, 0.62f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(4.2f, 9.5f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.06f, 0.16f);
            main.startColor = color;
            main.gravityModifier = 0.45f;
            var emission = ps.emission;
            emission.rateOverTime = 0f;
            emission.SetBursts(new[] { new ParticleSystem.Burst(0.0f, (short)count) });
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.14f;
            var r = ps.GetComponent<ParticleSystemRenderer>();
            r.material = new Material(shader);
            r.material.color = color;
            return ps;
        }

        private static ParticleSystem CreateWaterSpray(Transform parent, string name, Vector3 pos, Color color, Shader shader)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent);
            go.transform.position = pos;
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.duration = 1.4f;
            main.loop = false;
            main.playOnAwake = false;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.35f, 0.85f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(1.8f, 4.4f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.08f, 0.24f);
            main.startColor = color;
            main.gravityModifier = 0.7f;
            var emission = ps.emission;
            emission.rateOverTime = 45f;
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Cone;
            shape.angle = 32f;
            shape.radius = 0.35f;
            go.transform.rotation = Quaternion.Euler(-35f, -90f, 0f);
            var r = ps.GetComponent<ParticleSystemRenderer>();
            r.material = new Material(shader);
            r.material.color = color;
            return ps;
        }

        private static Material MakeMat(Shader s, Color col, float metallic, float smoothness)
        {
            var m = new Material(s);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", col);
            if (m.HasProperty("_Color")) m.SetColor("_Color", col);
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metallic);
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", smoothness);
            return m;
        }

        private static Material MakeEmissiveMat(Shader s, Color baseCol, Color emitCol)
        {
            var m = MakeMat(s, baseCol, 0.2f, 0.7f);
            m.EnableKeyword("_EMISSION");
            if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", emitCol);
            return m;
        }

        private static void MakeTransparent(Material m)
        {
            if (m.HasProperty("_Mode"))
            {
                m.SetFloat("_Mode", 3f);
                m.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
                m.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
                m.SetInt("_ZWrite", 0);
                m.DisableKeyword("_ALPHATEST_ON");
                m.EnableKeyword("_ALPHABLEND_ON");
                m.DisableKeyword("_ALPHAPREMULTIPLY_ON");
                m.renderQueue = 3000;
            }
        }

        private static Transform FindDeepChild(Transform root, string targetName)
        {
            if (root.name == targetName) return root;
            for (int i = 0; i < root.childCount; i++)
            {
                var found = FindDeepChild(root.GetChild(i), targetName);
                if (found != null) return found;
            }
            return null;
        }

        private static void CaptureCamera(Camera cam, string outPath, int w, int h)
        {
            var rt = new RenderTexture(w, h, 24, RenderTextureFormat.ARGB32);
            cam.targetTexture = rt;
            cam.Render();
            RenderTexture.active = rt;
            var tex = new Texture2D(w, h, TextureFormat.RGB24, false);
            tex.ReadPixels(new Rect(0, 0, w, h), 0, 0);
            tex.Apply();
            File.WriteAllBytes(outPath, tex.EncodeToPNG());
            cam.targetTexture = null;
            RenderTexture.active = null;
            Object.DestroyImmediate(rt);
            Object.DestroyImmediate(tex);
            Debug.Log($"CAPTURED_UNITY_PREVIEW: {outPath}");
        }
    }
}
