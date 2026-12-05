using Godot;
using Environment = Godot.Environment;

namespace AnimStudio.Godot3D;

internal sealed class StageEnvironmentBuilder
{
    private readonly Node3D _root;
    private readonly List<Node3D> _spinners = [];
    private readonly List<(Node3D Node, Vector3 BasePos, float Speed, float Amp)> _floaters = [];
    private readonly List<OmniLight3D> _flickerLights = [];
    private readonly List<ImageTexture> _backdropTextures = [];
    private MeshInstance3D? _backdropPlane;
    private StandardMaterial3D? _backdropMat;
    private DirectionalLight3D? _sunLight;
    private WorldEnvironment? _worldEnv;
    private string _activeSetting = string.Empty;
    private string _activeTimeOfDay = "day";
    private Node3D? _settingGroup;
    private Node3D? _heroGroup;
    private MeshInstance3D? _stageGlowRim;
    private MeshInstance3D? _stageDais;
    private Color _skyTop;
    private Color _skyHorizon;
    private Color _groundHorizon;
    private Color _fogLight;
    private float _volumetricFog;
    private float _glowIntensity;
    private float _ambientEnergy;
    private float _fogDensity;
    private DirectionalLight3D? _rimLight;
    private Color _rimColor;

    public StageEnvironmentBuilder(Node3D root)
    {
        _root = root;
    }

    public void Initialize(AnimStudioRenderJob job, string? backdropsDir)
    {
        LoadBackdrops(job, backdropsDir);
        BuildLightingAndWorld(job);
        BuildBaseStageFloor(job);
        BuildHeroScenicCenterpiece(job);
        if (_backdropTextures.Count > 0)
            BuildBackdropCyclorama(job);
    }

    /// <summary>
    /// Screen-space reflections cost a full-screen ray march, and only mirror-smooth water needs them, so they are on
    /// only while a puddle is on screen.
    /// </summary>
    public void SetWaterReflections(bool on)
    {
        if (_worldEnv?.Environment is not { } env || env.SsrEnabled == on)
            return;
        env.SsrEnabled = on;
        env.SsrMaxSteps = 64;
        env.SsrFadeIn = 0.15f;
        env.SsrFadeOut = 2.0f;
        env.SsrDepthTolerance = 0.2f;
    }

    public void Update(double timeSeconds, JobTurn? activeTurn, JobSceneRun? activeScene, AnimStudioRenderJob job)
    {
        var t = (float)timeSeconds;

        var wantedSetting = !string.IsNullOrWhiteSpace(activeScene?.Setting)
            ? activeScene!.Setting!
            : job.Theme;
        var wantedTime = !string.IsNullOrWhiteSpace(activeScene?.TimeOfDay)
            ? activeScene!.TimeOfDay!
            : "day";

        if (!string.Equals(wantedSetting, _activeSetting, StringComparison.OrdinalIgnoreCase)
            || !string.Equals(wantedTime, _activeTimeOfDay, StringComparison.OrdinalIgnoreCase))
        {
            ApplySceneMood(wantedSetting, wantedTime, job);
        }

        if (_backdropPlane is not null && _backdropMat is not null && _backdropTextures.Count > 0)
        {
            var idx = activeScene is not null
                ? Math.Clamp(activeScene.SceneIndex, 0, _backdropTextures.Count - 1)
                : 0;
            _backdropMat.AlbedoTexture = _backdropTextures[idx];
            // A user's template picture keeps the motion they chose (still by default, so placed actors stay on their spot);
            // generated backdrops without a layout drift gently.
            var motion = job.StageLayout is { } layout ? layout.TemplateMotion ?? "Still" : "AutoSmooth";
            if (!string.Equals(motion, "Still", StringComparison.OrdinalIgnoreCase))
            {
                _backdropPlane.Position = new Vector3(
                    MathF.Sin(t * 0.25f) * 0.35f,
                    2.6f + MathF.Cos(t * 0.2f) * 0.14f,
                    -6.2f);
                var zScale = 1.04f + MathF.Sin(t * 0.18f) * 0.03f;
                _backdropPlane.Scale = new Vector3(zScale, zScale, 1f);
            }
        }

        foreach (var spinner in _spinners)
            spinner.Rotation = new Vector3(spinner.Rotation.X, t * 0.42f, spinner.Rotation.Z);

        foreach (var (node, basePos, speed, amp) in _floaters)
            node.Position = basePos + new Vector3(MathF.Cos(t * speed * 0.7f) * amp * 0.5f, MathF.Sin(t * speed) * amp, 0f);

        for (var i = 0; i < _flickerLights.Count; i++)
            _flickerLights[i].LightEnergy = 1.8f + MathF.Sin(t * (7.2f + i * 1.3f)) * 0.35f;
    }

    private void LoadBackdrops(AnimStudioRenderJob job, string? backdropsDir)
    {
        if (string.IsNullOrWhiteSpace(backdropsDir) || !Directory.Exists(backdropsDir) || job.BackdropCount <= 0)
            return;

        for (var i = 0; i < job.BackdropCount; i++)
        {
            var file = Path.Combine(backdropsDir, $"{i}.rgba");
            if (!File.Exists(file))
                continue;
            var raw = File.ReadAllBytes(file);
            if (raw.Length != job.Width * job.Height * 4)
                continue;
            var img = Image.CreateFromData(job.Width, job.Height, false, Image.Format.Rgba8, raw);
            _backdropTextures.Add(ImageTexture.CreateFromImage(img));
        }
    }

    private void BuildLightingAndWorld(AnimStudioRenderJob job)
    {
        var primary = SceneColorUtility.ParseHex(job.Palette.PrimaryHex, new Color(0.92f, 0.35f, 0.05f));
        var secondary = SceneColorUtility.ParseHex(job.Palette.SecondaryHex, new Color(0.96f, 0.62f, 0.04f));
        var topSky = SceneColorUtility.ParseHex(job.Palette.TopBackdropHex, new Color(0.10f, 0.07f, 0.20f));
        var botSky = SceneColorUtility.ParseHex(job.Palette.BotBackdropHex, new Color(0.05f, 0.04f, 0.10f));

        var skyMat = new ProceduralSkyMaterial
        {
            SkyTopColor = topSky,
            SkyHorizonColor = topSky.Lerp(primary, 0.38f),
            GroundBottomColor = botSky,
            GroundHorizonColor = botSky.Lerp(primary, 0.22f),
            SunAngleMax = 24f
        };

        var env = new Environment
        {
            BackgroundMode = Environment.BGMode.Sky,
            Sky = new Sky { SkyMaterial = skyMat },
            AmbientLightSource = Environment.AmbientSource.Sky,
            AmbientLightEnergy = 0.72f,
            TonemapMode = Environment.ToneMapper.Aces,
            GlowEnabled = true,
            GlowIntensity = 0.72f,
            GlowBloom = 0.22f,
            FogEnabled = true,
            FogLightColor = topSky.Lerp(secondary, 0.35f),
            FogDensity = 0.012f,
            VolumetricFogEnabled = true,
            VolumetricFogDensity = 0.008f,
            VolumetricFogAlbedo = secondary.Lerp(Colors.White, 0.45f),

            // Cinematic lighting: ambient occlusion (contact shadows in corners, under props and where feet meet
            // the floor) and screen-space indirect light (coloured bounce from nearby walls). Forward+ only; the
            // Compatibility renderer ignores these. SDFGI was tried and rejected: the primitive-built characters
            // leak light and glow from inside, and it overexposes bright plaster sets.
            SsaoEnabled = true,
            SsaoRadius = 0.9f,
            SsaoIntensity = 1.8f,
            SsaoPower = 1.4f,
            SsaoDetail = 0.6f,
            SsilEnabled = true,
            SsilRadius = 3.0f,
            SsilIntensity = 0.8f
        };

        _skyTop = skyMat.SkyTopColor;
        _skyHorizon = skyMat.SkyHorizonColor;
        _groundHorizon = skyMat.GroundHorizonColor;
        _fogLight = env.FogLightColor;
        _volumetricFog = env.VolumetricFogDensity;
        _glowIntensity = env.GlowIntensity;
        _ambientEnergy = env.AmbientLightEnergy;
        _fogDensity = env.FogDensity;

        _worldEnv = new WorldEnvironment { Name = "WorldEnvironment", Environment = env };
        _root.AddChild(_worldEnv);

        _sunLight = new DirectionalLight3D
        {
            Name = "KeySunLight",
            LightColor = new Color(1.0f, 0.94f, 0.84f),
            LightEnergy = 1.65f,
            ShadowEnabled = true,
            ShadowBias = 0.03f,
            // A non-zero sun size gives soft penumbras (sharp near contact, blurry further away) like real sunlight.
            LightAngularDistance = 0.6f,
            DirectionalShadowMaxDistance = 40f,
            ShadowBlur = 1.0f,
            RotationDegrees = new Vector3(-42f, 28f, 0f)
        };
        _root.AddChild(_sunLight);

        _rimLight = new DirectionalLight3D
        {
            Name = "RimBackLight",
            LightColor = secondary.Lerp(Colors.White, 0.35f),
            LightEnergy = 0.85f,
            ShadowEnabled = false,
            RotationDegrees = new Vector3(-25f, -148f, 0f)
        };
        _root.AddChild(_rimLight);
        _rimColor = _rimLight.LightColor;
    }

    private void BuildBaseStageFloor(AnimStudioRenderJob job)
    {
        var primary = SceneColorUtility.ParseHex(job.Palette.PrimaryHex, new Color(0.9f, 0.45f, 0.1f));
        var floorColor = SceneColorUtility.ParseHex(job.Palette.BotBackdropHex, new Color(0.08f, 0.07f, 0.14f)).Lightened(0.12f);

        SceneColorUtility.AddMesh(
            _root,
            "StageGround",
            new CylinderMesh { TopRadius = 18f, BottomRadius = 18f, Height = 0.35f, RadialSegments = 48 },
            SceneColorUtility.CreatePbrMaterial(floorColor, roughness: 0.28f, metallic: 0.22f),
            new Vector3(0f, -0.18f, 0f));

        // Glowing ceremonial/stage ring platform under characters
        _stageDais = SceneColorUtility.AddMesh(
            _root,
            "StageDais",
            new CylinderMesh { TopRadius = 3.25f, BottomRadius = 3.55f, Height = 0.18f, RadialSegments = 48 },
            SceneColorUtility.CreatePbrMaterial(floorColor.Lightened(0.15f), roughness: 0.35f, metallic: 0.3f),
            new Vector3(0f, 0.04f, 0f));

        _stageGlowRim = SceneColorUtility.AddMesh(
            _root,
            "StageGlowRim",
            new TorusMesh { InnerRadius = 3.16f, OuterRadius = 3.28f, Rings = 48, RingSegments = 16 },
            SceneColorUtility.CreatePbrMaterial(primary, roughness: 0.2f, emission: primary, emissionEnergy: 2.2f),
            new Vector3(0f, 0.12f, 0f));
    }

    private void BuildHeroScenicCenterpiece(AnimStudioRenderJob job)
    {
        var primary = SceneColorUtility.ParseHex(job.Palette.PrimaryHex, new Color(0.92f, 0.35f, 0.05f));
        var secondary = SceneColorUtility.ParseHex(job.Palette.SecondaryHex, new Color(0.96f, 0.62f, 0.04f));

        // Everything here belongs to the show stage and is hidden while a dedicated set is up.
        _heroGroup = new Node3D { Name = "HeroCenterpiece" };
        _root.AddChild(_heroGroup);

        // Subtle atmospheric particle stars/embers behind actors
        var rng = new Random(job.Seed ^ 7919);
        var particleMat = SceneColorUtility.CreatePbrMaterial(
            secondary.Lerp(Colors.White, 0.5f),
            roughness: 0.1f,
            emission: secondary,
            emissionEnergy: 2.6f,
            unshaded: true);
        var emberMesh = new SphereMesh { Radius = 0.035f, Height = 0.07f, RadialSegments = 8, Rings = 4 };
        for (var i = 0; i < 24; i++)
        {
            var pos = new Vector3(
                (float)(rng.NextDouble() * 8.4 - 4.2),
                (float)(0.6 + rng.NextDouble() * 3.8),
                (float)(-0.8 - rng.NextDouble() * 4.5));
            var orb = SceneColorUtility.AddMesh(_heroGroup, $"AmbientOrb_{i}", emberMesh, particleMat, pos, castShadow: false);
            _floaters.Add((orb, pos, 0.8f + (float)rng.NextDouble() * 1.4f, 0.18f + (float)rng.NextDouble() * 0.22f));
        }

        // Background architectural arch + rotating emblem
        var pillarMat = SceneColorUtility.CreatePbrMaterial(primary.Darkened(0.55f), roughness: 0.52f, metallic: 0.35f);
        var pillarMesh = new CylinderMesh { TopRadius = 0.18f, BottomRadius = 0.22f, Height = 4.6f, RadialSegments = 16 };
        SceneColorUtility.AddMesh(_heroGroup, "LeftPillar", pillarMesh, pillarMat, new Vector3(-2.65f, 2.3f, -2.5f));
        SceneColorUtility.AddMesh(_heroGroup, "RightPillar", pillarMesh, pillarMat, new Vector3(2.65f, 2.3f, -2.5f));

        var spinnerRoot = new Node3D { Name = "HeroMandalaPivot", Position = new Vector3(0f, 2.55f, -3.1f) };
        _heroGroup.AddChild(spinnerRoot);
        var goldRing = SceneColorUtility.CreatePbrMaterial(secondary, roughness: 0.22f, metallic: 0.85f, emission: secondary, emissionEnergy: 1.5f);
        SceneColorUtility.AddMesh(spinnerRoot, "OuterHalo",
            new TorusMesh { InnerRadius = 1.45f, OuterRadius = 1.56f, Rings = 40, RingSegments = 14 },
            goldRing, Vector3.Zero, rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(spinnerRoot, "InnerHalo",
            new TorusMesh { InnerRadius = 0.92f, OuterRadius = 1.00f, Rings = 32, RingSegments = 12 },
            SceneColorUtility.CreatePbrMaterial(primary, roughness: 0.22f, metallic: 0.7f, emission: primary, emissionEnergy: 1.8f),
            new Vector3(0f, 0f, 0.12f), rotationDeg: new Vector3(90f, 0f, 0f), castShadow: false);
        _spinners.Add(spinnerRoot);
    }

    private void BuildBackdropCyclorama(AnimStudioRenderJob job)
    {
        var aspect = (float)job.Width / Math.Max(1, job.Height);
        var h = 7.4f;
        var w = h * aspect;
        _backdropMat = new StandardMaterial3D
        {
            ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded,
            AlbedoTexture = _backdropTextures[0],
            Roughness = 1.0f
        };
        _backdropPlane = SceneColorUtility.AddMesh(
            _root,
            "BackdropPlane",
            new QuadMesh { Size = new Vector2(w, h) },
            _backdropMat,
            new Vector3(0f, 2.6f, -6.2f),
            castShadow: false);
    }

    private void ApplySceneMood(string setting, string timeOfDay, AnimStudioRenderJob job)
    {
        _activeSetting = setting;
        _activeTimeOfDay = timeOfDay;
        _settingGroup?.QueueFree();
        _settingGroup = new Node3D { Name = "DynamicSettingProps" };
        _root.AddChild(_settingGroup);
        _flickerLights.Clear();

        var isNight = timeOfDay.Contains("night", StringComparison.OrdinalIgnoreCase);
        var isSunset = timeOfDay.Contains("sunset", StringComparison.OrdinalIgnoreCase)
            || timeOfDay.Contains("dawn", StringComparison.OrdinalIgnoreCase)
            || timeOfDay.Contains("sunrise", StringComparison.OrdinalIgnoreCase);

        // An imported set from the 3D Kit for this scene replaces the built-in one.
        var kitSet = job.KitSets?.FirstOrDefault(k =>
            k.Settings is not { Count: > 0 } || k.Settings.Any(s => string.Equals(s, setting, StringComparison.OrdinalIgnoreCase)));
        var kitModel = KitModels.LoadGlb(kitSet?.ModelPath);
        if (kitModel is not null)
        {
            kitModel.Scale = Vector3.One * (float)Math.Clamp(kitSet!.Scale, 0.01, 100.0);
            _settingGroup.AddChild(kitModel);
        }
        var hasSet = kitModel is not null || StageSetDressing.TryBuild(_settingGroup, setting, isNight, isSunset, _flickerLights)
            || StageOutdoorSets.TryBuild(_settingGroup, setting, isNight, isSunset, _flickerLights);
        // A real place (gate, bedroom, palace) in daytime gets a natural sky and sun instead of the show-stage palette.
        var isDaylightSet = hasSet && !isNight && !isSunset;

        if (_sunLight is not null)
        {
            _sunLight.LightEnergy = isNight ? 0.45f : isSunset ? 1.25f : isDaylightSet ? 1.9f : 1.70f;
            _sunLight.LightColor = isNight
                ? new Color(0.60f, 0.72f, 1.0f)
                : isSunset
                    ? new Color(1.0f, 0.72f, 0.45f)
                    : isDaylightSet
                        ? new Color(1.0f, 0.90f, 0.76f)
                        : new Color(1.0f, 0.95f, 0.88f);
            _sunLight.RotationDegrees = isDaylightSet ? new Vector3(-52f, 34f, 0f) : new Vector3(-42f, 28f, 0f);
        }

        if (_rimLight is not null)
        {
            // Outdoors the "rim" is just sky bounce: neutral and weak, not a coloured stage light.
            _rimLight.LightColor = isDaylightSet ? new Color(0.78f, 0.86f, 1.0f) : _rimColor;
            _rimLight.LightEnergy = isDaylightSet ? 0.35f : 0.85f;
        }

        if (_worldEnv?.Environment is { } env && env.Sky?.SkyMaterial is ProceduralSkyMaterial psm)
        {
            // Start every scene from the stage's own sky so a night scene does not leak into the next day scene.
            psm.SkyTopColor = _skyTop;
            psm.SkyHorizonColor = _skyHorizon;
            psm.GroundHorizonColor = _groundHorizon;
            env.FogLightColor = _fogLight;
            env.VolumetricFogDensity = _volumetricFog;
            env.GlowIntensity = _glowIntensity;
            env.AmbientLightEnergy = _ambientEnergy;
            env.FogDensity = _fogDensity;

            if (isDaylightSet)
            {
                // Hard midday sun with deep shadows: low sky fill and almost no haze, otherwise the pale
                // plaster walls wash out to white.
                psm.SkyTopColor = new Color(0.22f, 0.45f, 0.85f);
                psm.SkyHorizonColor = new Color(0.66f, 0.78f, 0.93f);
                psm.GroundHorizonColor = new Color(0.50f, 0.44f, 0.36f);
                env.FogLightColor = new Color(0.80f, 0.86f, 0.95f);
                env.FogDensity = 0.002f;
                env.VolumetricFogDensity = 0.0f;
                env.AmbientLightEnergy = 0.32f;
                env.GlowIntensity = 0.3f;
            }
            else if (isNight)
            {
                psm.SkyTopColor = new Color(0.03f, 0.04f, 0.12f);
                psm.SkyHorizonColor = new Color(0.09f, 0.12f, 0.26f);
                psm.GroundHorizonColor = new Color(0.06f, 0.07f, 0.14f);
                env.FogLightColor = new Color(0.20f, 0.24f, 0.45f);
                env.VolumetricFogDensity = 0.016f;
            }
            else if (isSunset || setting.Contains("Temple", StringComparison.OrdinalIgnoreCase) || setting.Contains("Vedic", StringComparison.OrdinalIgnoreCase))
            {
                psm.SkyTopColor = new Color(0.20f, 0.11f, 0.30f);
                psm.SkyHorizonColor = new Color(0.95f, 0.46f, 0.16f);
                env.VolumetricFogDensity = 0.014f;
            }
        }

        // A user's template picture is the place, so the theme's abstract geometry stays hidden over it, as on the CPU renderer.
        if (_heroGroup is not null) _heroGroup.Visible = !hasSet && job.StageLayout?.TemplateBackdrop != true;
        if (_stageGlowRim is not null) _stageGlowRim.Visible = !hasSet;
        if (_stageDais is not null) _stageDais.Visible = !hasSet;
        if (hasSet) return;

        var lower = setting.ToLowerInvariant();
        if (lower.Contains("chai") || lower.Contains("comedy") || lower.Contains("sweet"))
        {
            // Comedy spotlight beams & wooden table / chai tapri prop center
            var woodMat = SceneColorUtility.CreatePbrMaterial(new Color(0.42f, 0.25f, 0.13f), roughness: 0.72f);
            SceneColorUtility.AddMesh(_settingGroup, "ComedyPropTable",
                new BoxMesh { Size = new Vector3(1.1f, 0.68f, 0.62f) }, woodMat, new Vector3(0f, 0.42f, -0.55f));
            SceneColorUtility.AddMesh(_settingGroup, "ChaiKettle",
                new CylinderMesh { TopRadius = 0.11f, BottomRadius = 0.14f, Height = 0.22f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.75f, 0.77f, 0.82f), roughness: 0.25f, metallic: 0.85f),
                new Vector3(0f, 0.88f, -0.52f));
        }
        else if (lower.Contains("temple") || lower.Contains("vedic") || lower.Contains("ashram"))
        {
            // Warm glowing stone diyas on front stage corners
            var diyaStone = SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.32f, 0.18f), roughness: 0.65f);
            var flameMat = SceneColorUtility.CreatePbrMaterial(
                new Color(1.0f, 0.78f, 0.25f), roughness: 0.1f,
                emission: new Color(1.0f, 0.60f, 0.12f), emissionEnergy: 3.4f, unshaded: true);
            foreach (var sx in new[] { -2.2f, 2.2f })
            {
                SceneColorUtility.AddMesh(_settingGroup, $"DiyaStand_{sx}",
                    new CylinderMesh { TopRadius = 0.16f, BottomRadius = 0.22f, Height = 0.55f }, diyaStone, new Vector3(sx, 0.36f, -0.4f));
                SceneColorUtility.AddMesh(_settingGroup, $"DiyaFlame_{sx}",
                    new SphereMesh { Radius = 0.08f, Height = 0.18f }, flameMat, new Vector3(sx, 0.74f, -0.4f), castShadow: false);
                var light = new OmniLight3D
                {
                    Position = new Vector3(sx, 0.84f, -0.35f),
                    LightColor = new Color(1.0f, 0.65f, 0.24f),
                    LightEnergy = 1.9f,
                    OmniRange = 5.5f
                };
                _settingGroup.AddChild(light);
                _flickerLights.Add(light);
            }
        }
        else if (lower.Contains("cyber") || lower.Contains("neon") || lower.Contains("quiz"))
        {
            var cyan = SceneColorUtility.CreatePbrMaterial(new Color(0.05f, 0.88f, 1.0f), roughness: 0.1f,
                emission: new Color(0.05f, 0.88f, 1.0f), emissionEnergy: 2.5f);
            for (var x = -3; x <= 3; x++)
            {
                SceneColorUtility.AddMesh(_settingGroup, $"CyberStrip_{x}",
                    new BoxMesh { Size = new Vector3(0.04f, 0.02f, 8.0f) }, cyan, new Vector3(x * 0.9f, 0.14f, -1.5f), castShadow: false);
            }
        }
    }
}
