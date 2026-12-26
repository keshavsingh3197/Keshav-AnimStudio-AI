using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace PushpaStudio.Editor
{
    /// <summary>
    /// Universal Unity 6 Preset Runner: reads any shared presets/worlds/<id>.json, loads its
    /// exported FBX, wires clickable WorldEntity components onto every character, villager & structure,
    /// applies lighting/fog from the preset, saves Assets/Scenes/World_<id>.unity, and renders a preview!
    /// </summary>
    public static class UnityWorldPresetRunner
    {
        [MenuItem("Pushpa Studio/Build Lake & Village Home World")]
        public static void BuildLakeVillage()
        {
            BuildFromPresetFile("lake-village-home", capture: true);
        }

        /// <summary>
        /// Batchmode entry point: Unity.exe -batchmode -quit -executeMethod PushpaStudio.Editor.UnityWorldPresetRunner.BuildFromArgs -presetId <id>
        /// </summary>
        public static void BuildFromArgs()
        {
            string presetId = "lake-village-home";
            string[] args = System.Environment.GetCommandLineArgs();
            for (int i = 0; i < args.Length - 1; i++)
            {
                if (args[i] == "-presetId" && !string.IsNullOrWhiteSpace(args[i + 1]))
                {
                    presetId = args[i + 1].Trim();
                    break;
                }
            }
            BuildFromPresetFile(presetId, capture: true);
        }

        public static void BuildFromPresetFile(string presetId, bool capture = true)
        {
            string repoRoot = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "..", ".."));
            string jsonPath = Path.Combine(repoRoot, "presets", "worlds", $"{presetId}.json");
            if (!File.Exists(jsonPath))
            {
                Debug.LogError($"WorldPreset JSON not found: {jsonPath}");
                return;
            }

            var preset = JsonUtility.FromJson<WorldPreset>(File.ReadAllText(jsonPath));
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);

            string modelPath = $"Assets/Models/World_{preset.id}.fbx";
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(modelPath);
            if (prefab == null)
            {
                Debug.LogError($"World FBX not found at {modelPath}. Run Blender build_from_preset.py first.");
                return;
            }

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var root = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            root.name = $"World_{preset.id}_Root";
            root.transform.rotation = Quaternion.Euler(0f, 180f, 0f);

            // Attach clickable WorldEntity + collider to every character, villager, home & lake!
            foreach (var r in root.GetComponentsInChildren<Renderer>(true))
            {
                if (r.GetComponent<Collider>() == null) r.gameObject.AddComponent<BoxCollider>();
                var ent = r.gameObject.AddComponent<WorldEntity>();
                ent.entityId = r.name;
                if (r.name.StartsWith("Char_Pop_"))
                {
                    ent.displayName = r.name.Replace("Char_", "");
                    ent.category = "Population";
                    ent.statusText = preset.population?.activity ?? "Living in world";
                }
                else if (r.name.StartsWith("Char_"))
                {
                    ent.displayName = r.name.Replace("Char_", "");
                    ent.category = "Hero Cast";
                    ent.statusText = "Active scene character";
                }
                else if (r.name.Contains("Lake"))
                {
                    ent.displayName = "Shimmering Lake";
                    ent.category = "Water";
                    ent.statusText = "Reflective lake water";
                }
                else if (r.name.Contains("home") || r.name.Contains("Structure"))
                {
                    ent.displayName = "Village Home";
                    ent.category = "Structure";
                    ent.statusText = "Interactive building";
                }
                else
                {
                    ent.displayName = r.name;
                    ent.category = "Environment";
                    ent.statusText = preset.world?.biome ?? "World prop";
                }
            }

            // Apply preset sky, fog & sun lighting
            Color sky = ToColor(preset.world?.skyColor, new Color(0.42f, 0.28f, 0.18f));
            Color sun = ToColor(preset.world?.sunColor, new Color(1.0f, 0.72f, 0.34f));
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = sky * 0.85f;
            RenderSettings.fog = preset.world != null && preset.world.fogDensity > 0.001f;
            RenderSettings.fogColor = sky;
            RenderSettings.fogDensity = preset.world != null ? preset.world.fogDensity : 0.01f;

            var sunGo = new GameObject("PresetSunLight");
            var sl = sunGo.AddComponent<Light>();
            sl.type = LightType.Directional;
            sl.color = sun;
            sl.intensity = 2.1f;
            sl.shadows = LightShadows.Soft;
            sunGo.transform.rotation = Quaternion.Euler(32f, -35f, 0f);

            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = sky;
            cam.fieldOfView = 38f;
            var cp = preset.camera?.position ?? new[] { 0.4f, -5.2f, 1.85f };
            var cl = preset.camera?.lookAt ?? new[] { 0.0f, 1.8f, 1.25f };
            // Convert Blender (x, y, z) -> Unity (-x, z, -y) after 180Y flip -> (x, z, y)
            camGo.transform.position = new Vector3(cp[0], cp[2], cp[1]);
            camGo.transform.LookAt(new Vector3(cl[0], cl[2], cl[1]));

            string scenePath = $"Assets/Scenes/World_{preset.id}.unity";
            Directory.CreateDirectory(Path.GetDirectoryName(scenePath));
            EditorSceneManager.SaveScene(scene, scenePath);
            Debug.Log($"SAVED_UNITY_WORLD_SCENE: {scenePath}");

            if (capture)
            {
                string previewDir = Path.Combine(repoRoot, "renders", "worlds");
                Directory.CreateDirectory(previewDir);
                string outPath = Path.Combine(previewDir, $"{preset.id}_unity.png");
                int w = preset.engine?.resolution?.width ?? 1280;
                int h = preset.engine?.resolution?.height ?? 720;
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
                Debug.Log($"CAPTURED_UNITY_WORLD_PNG: {outPath}");
            }
        }

        private static Color ToColor(float[] rgb, Color fallback)
        {
            if (rgb == null || rgb.Length < 3) return fallback;
            return new Color(rgb[0], rgb[1], rgb[2]);
        }
    }
}
