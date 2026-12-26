using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace PushpaStudio.Editor
{
    /// <summary>
    /// Builds the Pushpa 2 Port Container Poster scene in Unity 6 from PushpaPortPoster.fbx,
    /// applies golden sunrise fog + blazing rim lighting + wet tarmac reflections,
    /// saves Assets/Scenes/PushpaPortPoster.unity, and renders Previews/unity_port_poster.png (900x1350).
    /// </summary>
    public static class PushpaPortPosterBuilder
    {
        private const string ModelPath = "Assets/Models/PushpaPortPoster.fbx";
        private const string ScenePath = "Assets/Scenes/PushpaPortPoster.unity";

        [MenuItem("Pushpa Studio/Build Port Container Poster Scene")]
        public static void BuildOnly()
        {
            BuildInternal(capture: false);
        }

        public static void BuildAndCapture()
        {
            BuildInternal(capture: true);
        }

        private static void BuildInternal(bool capture)
        {
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);

            var importer = AssetImporter.GetAtPath(ModelPath) as ModelImporter;
            if (importer != null)
            {
                importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
                importer.SaveAndReimport();
            }

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
            if (prefab == null)
            {
                Debug.LogError($"Could not load {ModelPath}");
                return;
            }

            var root = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            root.name = "PushpaPortPoster_Root";
            // Blender +Y -> Unity -Z; rotate 180 on Y so Pushpa & containers face the -Z camera!
            root.transform.position = Vector3.zero;
            root.transform.rotation = Quaternion.Euler(0f, 180f, 0f);

            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            foreach (var r in root.GetComponentsInChildren<Renderer>(true))
            {
                if (r.name.Contains("SunriseBackdrop"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(1.0f, 0.78f, 0.30f));
                    m.EnableKeyword("_EMISSION");
                    if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", new Color(1.0f, 0.72f, 0.22f) * 3.5f);
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("PortTarmac"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(0.14f, 0.11f, 0.08f));
                    SetMetallic(m, 0.12f);
                    SetSmoothness(m, 0.76f); // Wet concrete reflection!
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("Pushpa_Safari") || r.name.Contains("Pocket_"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(0.20f, 0.095f, 0.050f));
                    SetMetallic(m, 0.08f);
                    SetSmoothness(m, 0.56f); // Raw silk sheen!
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("Pushpa_Hair") || r.name.Contains("Pushpa_Beard"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(0.03f, 0.024f, 0.020f));
                    SetSmoothness(m, 0.45f);
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("Sunglass_Rim") || r.name.Contains("Pendant"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(0.96f, 0.74f, 0.16f));
                    SetMetallic(m, 0.96f);
                    SetSmoothness(m, 0.88f);
                    r.sharedMaterial = m;
                }
                else if (r.name.Contains("Sunglass_Lens"))
                {
                    var m = new Material(lit);
                    SetColor(m, new Color(0.04f, 0.02f, 0.01f));
                    SetMetallic(m, 0.3f);
                    SetSmoothness(m, 0.95f);
                    r.sharedMaterial = m;
                }
            }

            // Golden Sunrise Atmospheric Fog & Warm Ambient
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.38f, 0.24f, 0.10f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.95f, 0.62f, 0.18f);
            RenderSettings.fogDensity = 0.045f;

            // 1. Blazing Golden Sunrise Backlight (casts dramatic forward shadows toward camera!)
            var backGo = new GameObject("GoldenBacklight");
            var back = backGo.AddComponent<Light>();
            back.type = LightType.Directional;
            back.color = new Color(1.0f, 0.72f, 0.24f);
            back.intensity = 3.2f;
            back.shadows = LightShadows.Soft;
            backGo.transform.rotation = Quaternion.Euler(22f, 180f, 0f);

            // 2. Left & Right Golden Rim Lights sculpting Pushpa's shoulders & safari suit
            foreach (float sx in new[] { -1f, 1f })
            {
                var rimGo = new GameObject(sx < 0 ? "RimLight_L" : "RimLight_R");
                var rim = rimGo.AddComponent<Light>();
                rim.type = LightType.Point;
                rim.color = new Color(1.0f, 0.68f, 0.22f);
                rim.intensity = 14f;
                rim.range = 10f;
                rimGo.transform.position = new Vector3(sx * 1.9f, 2.2f, 1.4f);
            }

            // 3. Soft Warm Front Hero Fill
            var fillGo = new GameObject("HeroFrontFill");
            var fill = fillGo.AddComponent<Light>();
            fill.type = LightType.Directional;
            fill.color = new Color(1.0f, 0.84f, 0.62f);
            fill.intensity = 0.85f;
            fillGo.transform.rotation = Quaternion.Euler(26f, -15f, 0f);

            // Vertical 2:3 Poster Camera (low-angle heroic framing!)
            var camGo = new GameObject("Poster Camera");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.95f, 0.62f, 0.18f);
            cam.fieldOfView = 42f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 100f;
            camGo.transform.position = new Vector3(0.0f, 0.92f, -3.65f);
            camGo.transform.LookAt(new Vector3(0.0f, 1.05f, 0.0f));

            Directory.CreateDirectory(Path.GetDirectoryName(ScenePath));
            EditorSceneManager.SaveScene(scene, ScenePath);
            Debug.Log($"SAVED_UNITY_POSTER_SCENE: {ScenePath}");

            if (capture)
            {
                string previewDir = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "Previews"));
                Directory.CreateDirectory(previewDir);
                string outPath = Path.Combine(previewDir, "unity_port_poster.png");
                var rt = new RenderTexture(900, 1350, 24, RenderTextureFormat.ARGB32);
                cam.targetTexture = rt;
                cam.Render();
                RenderTexture.active = rt;
                var tex = new Texture2D(900, 1350, TextureFormat.RGB24, false);
                tex.ReadPixels(new Rect(0, 0, 900, 1350), 0, 0);
                tex.Apply();
                File.WriteAllBytes(outPath, tex.EncodeToPNG());
                cam.targetTexture = null;
                RenderTexture.active = null;
                Object.DestroyImmediate(rt);
                Object.DestroyImmediate(tex);
                Debug.Log($"CAPTURED_UNITY_POSTER: {outPath}");
            }
        }

        private static void SetColor(Material m, Color c)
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
