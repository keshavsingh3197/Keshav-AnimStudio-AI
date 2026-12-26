using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace PushpaStudio.Editor
{
    /// <summary>
    /// Builds the complete Pushpa 2 Tirupati Cricket Stage Unity 6 scene from the exported MPFB2 FBX
    /// + textures, sets up cinematic Indian daylight lighting, saves PushpaCricketStage.unity,
    /// and renders a 1280x540 preview PNG.
    /// </summary>
    public static class PushpaSceneBuilder
    {
        private const string ModelPath = "Assets/Models/PushpaCricketCast.fbx";
        private const string BannerTexPath = "Assets/Textures/BannerTex.png";
        private const string SilkTexPath = "Assets/Textures/PushpaFloralSilkTex.png";
        private const string ScenePath = "Assets/Scenes/PushpaCricketStage.unity";

        [MenuItem("Pushpa Studio/Build Cricket Stage Scene")]
        public static void BuildAndSaveScene()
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

            // Configure FBX import so textures/materials extract cleanly
            var importer = AssetImporter.GetAtPath(ModelPath) as ModelImporter;
            if (importer != null)
            {
                importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
                importer.SaveAndReimport();
            }

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // 1. Instantiate the exported 12-human MPFB2 FBX cast + banner + drapes + trophy
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
            if (prefab == null)
            {
                Debug.LogError($"Could not load FBX at {ModelPath}");
                return;
            }

            var castObj = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            castObj.name = "PushpaCricketCast_Root";
            // Blender +Y maps to Unity -Z, so rotate 180 on Y so the entire stage & cast face the -Z Hero Camera!
            castObj.transform.position = Vector3.zero;
            castObj.transform.rotation = Quaternion.Euler(0f, 180f, 0f);

            // 2. Wire Banner & Pushpa Floral Silk textures onto their renderers
            var bannerTex = AssetDatabase.LoadAssetAtPath<Texture2D>(BannerTexPath);
            var silkTex = AssetDatabase.LoadAssetAtPath<Texture2D>(SilkTexPath);
            Shader litShader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");

            foreach (var r in castObj.GetComponentsInChildren<Renderer>(true))
            {
                if (r.name.Contains("CricketTournamentBanner") && bannerTex != null)
                {
                    var m = new Material(litShader);
                    AssignMainTex(m, bannerTex);
                    SetSmoothness(m, 0.15f);
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("Pushpa_ShirtMesh") && silkTex != null)
                {
                    var m = new Material(litShader);
                    AssignMainTex(m, silkTex);
                    SetSmoothness(m, 0.55f);
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("GoldenCricketTrophy") || r.name.Contains("Chain") || r.name.Contains("Buckle"))
                {
                    var m = new Material(litShader);
                    SetBaseColor(m, new Color(0.96f, 0.74f, 0.16f));
                    SetMetallic(m, 0.95f);
                    SetSmoothness(m, 0.85f);
                    r.sharedMaterial = m;
                }
            }

            // 3. Cinematic Three-Point Indian Daylight Lighting
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.32f, 0.34f, 0.38f);

            var keyGo = new GameObject("SunKeyLight");
            var key = keyGo.AddComponent<Light>();
            key.type = LightType.Directional;
            key.color = new Color(1.0f, 0.93f, 0.82f);
            key.intensity = 1.85f;
            key.shadows = LightShadows.Soft;
            keyGo.transform.rotation = Quaternion.Euler(36f, -32f, 0f);

            var fillGo = new GameObject("SkyFillLight");
            var fill = fillGo.AddComponent<Light>();
            fill.type = LightType.Directional;
            fill.color = new Color(0.78f, 0.88f, 1.0f);
            fill.intensity = 0.65f;
            fillGo.transform.rotation = Quaternion.Euler(22f, 135f, 0f);

            var rimGo = new GameObject("WarmHairRimLight");
            var rim = rimGo.AddComponent<Light>();
            rim.type = LightType.Directional;
            rim.color = new Color(1.0f, 0.86f, 0.68f);
            rim.intensity = 0.95f;
            rimGo.transform.rotation = Quaternion.Euler(40f, 180f, 0f);

            // 4. Hero Cinema Camera + PushpaSceneDirector
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.16f, 0.14f, 0.12f);
            cam.fieldOfView = 34f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 100f;
            camGo.transform.position = new Vector3(0.02f, 1.44f, -3.55f);
            camGo.transform.LookAt(new Vector3(0.02f, 1.38f, 0.10f));

            var director = camGo.AddComponent<PushpaSceneDirector>();
            director.castRoot = castObj.transform;
            director.heroCamera = cam;

            // 5. Save Unity Scene
            Directory.CreateDirectory(Path.GetDirectoryName(ScenePath));
            EditorSceneManager.SaveScene(scene, ScenePath);
            Debug.Log($"SAVED_UNITY_SCENE: {ScenePath}");

            // 6. Optional Offline Screenshot Capture
            if (capturePreview)
            {
                string previewDir = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "Previews"));
                Directory.CreateDirectory(previewDir);
                CaptureCamera(cam, Path.Combine(previewDir, "unity_hero_shot.png"), 1280, 540);

                // Close-up portrait on Pushpa
                camGo.transform.position = new Vector3(-0.05f, 1.54f, -1.35f);
                camGo.transform.LookAt(new Vector3(-0.05f, 1.48f, 0.0f));
                CaptureCamera(cam, Path.Combine(previewDir, "unity_pushpa_portrait.png"), 1280, 540);
            }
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

        private static void AssignMainTex(Material m, Texture2D t)
        {
            if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", t);
            if (m.HasProperty("_MainTex")) m.SetTexture("_MainTex", t);
        }

        private static void SetBaseColor(Material m, Color c)
        {
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c);
            if (m.HasProperty("_Color")) m.SetColor("_Color", c);
        }

        private static void SetMetallic(Material m, float v)
        {
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", v);
        }

        private static void SetSmoothness(Material m, float v)
        {
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", v);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", v);
        }
    }
}
