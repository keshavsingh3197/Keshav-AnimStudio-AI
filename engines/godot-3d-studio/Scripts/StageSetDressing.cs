using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Full sets for scene settings that need a real place instead of the glowing show stage: a bedroom, a palace court,
/// a gate, a research lab, an office and a school classroom. Each set brings its own floor, back wall and lights, so the stage centrepiece is hidden while it shows.
/// Characters stand at y = 0.13 (the dais top), so every set floor sits at that height.
/// </summary>
internal static class StageSetDressing
{
    private const float FloorTop = 0.132f;

    /// <summary>
    /// Where the water gag's pipe pokes out of this set: through the boundary wall on the lane, through the back wall
    /// indoors, or free-standing behind the actors on the show stage. It sits outside the left actor as seen from the
    /// camera so the stream is never hidden behind a body; portrait frames are narrower, so it comes further in there.
    /// </summary>
    public static Vector3 WaterSpoutFor(string setting, bool isVertical)
    {
        var s = setting.ToLowerInvariant();
        var x = isVertical ? -2.3f : -3.7f;
        if (s.Contains("neighborhood") || s.Contains("mohalla") || s.Contains("colony") || s.Contains("gali"))
            return new Vector3(x, FloorTop + 1.15f, -2.6f);
        if (s.Contains("bedroom") || s.Contains("livingroom") || s.Contains("palace") || s.Contains("courtroom")
            || s == "lab" || s.Contains("office") || s.Contains("classroom"))
            return new Vector3(x, FloorTop + 1.3f, -3.52f);
        if (s.Contains("gate") || s.Contains("doorway"))
            return new Vector3(x, FloorTop + 1.3f, -3.18f);
        return new Vector3(x, FloorTop + 1.4f, -2.4f);
    }

    /// <summary>True when the setting has a dedicated set and it was built into <paramref name="group"/>.</summary>
    public static bool TryBuild(Node3D group, string setting, bool isNight, bool isDawn, List<OmniLight3D> flickerLights)
    {
        var s = setting.ToLowerInvariant();
        if (s.Contains("bedroom") || s.Contains("livingroom"))
        {
            BuildBedroom(group, isNight, flickerLights);
            return true;
        }
        if (s.Contains("palace") || s.Contains("courtroom"))
        {
            BuildPalaceCourt(group, isNight, flickerLights);
            return true;
        }
        // A colony / mohalla gate is a house gate on a residential lane, not a fortress gate, so match it first.
        if (s.Contains("neighborhood") || s.Contains("mohalla") || s.Contains("colony") || s.Contains("gali"))
        {
            BuildMohallaStreet(group, isNight, isDawn);
            return true;
        }
        if (s.Contains("gate") || s.Contains("doorway"))
        {
            BuildGate(group, isNight, isDawn, flickerLights);
            return true;
        }
        if (s == "lab")
        {
            BuildLab(group, isNight);
            return true;
        }
        if (s.Contains("office"))
        {
            BuildOffice(group, isNight);
            return true;
        }
        if (s.Contains("classroom"))
        {
            BuildClassroom(group, isNight);
            return true;
        }
        return false;
    }

    /// <summary>
    /// A research lab: pale tiled floor and walls, a wall of glowing monitors behind the actors, steel benches with
    /// screens and flasks of coloured liquid to either side, shelves of glassware, and cool strip lights overhead.
    /// </summary>
    private static void BuildLab(Node3D g, bool isNight)
    {
        Floor(g, Surface.FloorTile, new Color(0.78f, 0.80f, 0.82f), roughness: 0.35f, metallic: 0.05f);
        Walls(g, Surface.Plaster, isNight ? new Color(0.30f, 0.34f, 0.40f) : new Color(0.82f, 0.86f, 0.88f),
            trim: new Color(0.15f, 0.55f, 0.75f));

        var steel = SceneColorUtility.CreatePbrMaterial(new Color(0.72f, 0.74f, 0.77f), 0.28f, 0.85f);
        var dark = SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.09f, 0.11f), 0.4f, 0.3f);
        var white = SceneColorUtility.CreatePbrMaterial(new Color(0.92f, 0.93f, 0.94f), 0.45f, 0.05f);

        // Monitor wall on the back wall: a 3 x 2 grid of screens showing data in blue and green.
        Color[] screen = [new(0.15f, 0.55f, 0.95f), new(0.2f, 0.85f, 0.55f), new(0.25f, 0.7f, 1.0f)];
        for (var col = 0; col < 3; col++)
            for (var row = 0; row < 2; row++)
            {
                var x = -1.25f + col * 1.25f;
                var y = 2.3f + row * 0.78f;
                SceneColorUtility.AddMesh(g, $"MonitorBezel_{col}_{row}", new BoxMesh { Size = new Vector3(1.15f, 0.7f, 0.06f) }, dark,
                    new Vector3(x, y, -3.52f), castShadow: false);
                var c = screen[(col + row) % screen.Length];
                SceneColorUtility.AddMesh(g, $"MonitorScreen_{col}_{row}", new BoxMesh { Size = new Vector3(1.05f, 0.6f, 0.01f) },
                    SceneColorUtility.CreatePbrMaterial(c.Darkened(0.35f), 0.2f, emission: c, emissionEnergy: 1.1f),
                    new Vector3(x, y, -3.485f), castShadow: false);
                // A few bright bars so each screen reads as a chart rather than a flat panel.
                for (var b = 0; b < 4; b++)
                {
                    var h = 0.12f + 0.08f * ((col * 3 + row * 5 + b * 7) % 4);
                    SceneColorUtility.AddMesh(g, $"MonitorBar_{col}_{row}_{b}", new BoxMesh { Size = new Vector3(0.12f, h, 0.005f) },
                        SceneColorUtility.CreatePbrMaterial(Colors.White, 0.2f, emission: c.Lightened(0.5f), emissionEnergy: 1.6f, unshaded: true),
                        new Vector3(x - 0.33f + b * 0.22f, y - 0.25f + h / 2f, -3.478f), castShadow: false);
                }
            }

        // Lab benches either side of the actors, each with a screen and flasks.
        Color[] liquid = [new(0.2f, 0.9f, 0.4f), new(0.95f, 0.35f, 0.75f), new(0.3f, 0.6f, 1f), new(1f, 0.75f, 0.2f)];
        foreach (var sx in new[] { -1f, 1f })
        {
            var bx = sx * 3.6f;
            SceneColorUtility.AddMesh(g, $"BenchTop_{sx}", new BoxMesh { Size = new Vector3(1.8f, 0.06f, 0.85f) }, white,
                new Vector3(bx, FloorTop + 0.92f, -1.4f));
            SceneColorUtility.AddMesh(g, $"BenchBody_{sx}", new BoxMesh { Size = new Vector3(1.7f, 0.86f, 0.75f) }, steel,
                new Vector3(bx, FloorTop + 0.45f, -1.4f));
            SceneColorUtility.AddMesh(g, $"BenchScreen_{sx}", new BoxMesh { Size = new Vector3(0.62f, 0.4f, 0.04f) }, dark,
                new Vector3(bx - sx * 0.35f, FloorTop + 1.22f, -1.6f), new Vector3(0f, -sx * 20f, 0f));
            SceneColorUtility.AddMesh(g, $"BenchScreenGlow_{sx}", new BoxMesh { Size = new Vector3(0.56f, 0.34f, 0.01f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.1f, 0.3f, 0.5f), 0.2f, emission: new Color(0.3f, 0.75f, 1f), emissionEnergy: 1.3f),
                new Vector3(bx - sx * 0.35f + sx * 0.008f, FloorTop + 1.22f, -1.575f), new Vector3(0f, -sx * 20f, 0f), castShadow: false);
            for (var f = 0; f < 3; f++)
            {
                var c = liquid[(f + (sx > 0 ? 1 : 0)) % liquid.Length];
                var fx = bx + sx * (0.15f + f * 0.22f);
                SceneColorUtility.AddMesh(g, $"Flask_{sx}_{f}", new CylinderMesh { TopRadius = 0.035f, BottomRadius = 0.075f, Height = 0.22f, RadialSegments = 14 },
                    SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.95f, 1f, 0.35f), 0.05f, 0.1f),
                    new Vector3(fx, FloorTop + 1.06f, -1.25f), castShadow: false);
                SceneColorUtility.AddMesh(g, $"FlaskLiquid_{sx}_{f}", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.068f, Height = 0.1f, RadialSegments = 14 },
                    SceneColorUtility.CreatePbrMaterial(c, 0.1f, emission: c, emissionEnergy: 1.2f),
                    new Vector3(fx, FloorTop + 1.01f, -1.25f), castShadow: false);
            }
        }

        // Shelves of glassware on the back wall at the sides.
        foreach (var sx in new[] { -1f, 1f })
        {
            var x = sx * 3.9f;
            for (var level = 0; level < 3; level++)
            {
                var y = 1.4f + level * 0.55f;
                SceneColorUtility.AddMesh(g, $"Shelf_{sx}_{level}", new BoxMesh { Size = new Vector3(1.6f, 0.04f, 0.35f) }, steel,
                    new Vector3(x, y, -3.38f), castShadow: false);
                for (var j = 0; j < 4; j++)
                {
                    var c = liquid[(j + level) % liquid.Length];
                    SceneColorUtility.AddMesh(g, $"Jar_{sx}_{level}_{j}", new CylinderMesh { TopRadius = 0.06f, BottomRadius = 0.06f, Height = 0.2f, RadialSegments = 12 },
                        SceneColorUtility.CreatePbrMaterial(c.Lerp(Colors.White, 0.35f), 0.15f, emission: c, emissionEnergy: 0.45f),
                        new Vector3(x - 0.55f + j * 0.36f, y + 0.12f, -3.36f), castShadow: false);
                }
            }
        }

        // Cool strip lights overhead.
        foreach (var x in new[] { -2.4f, 0f, 2.4f })
        {
            SceneColorUtility.AddMesh(g, $"StripLight_{x}", new BoxMesh { Size = new Vector3(1.6f, 0.04f, 0.18f) },
                SceneColorUtility.CreatePbrMaterial(Colors.White, 0.1f, emission: new Color(0.85f, 0.93f, 1f), emissionEnergy: 2.5f, unshaded: true),
                new Vector3(x, 4.2f, -1.2f), castShadow: false);
            g.AddChild(new OmniLight3D
            {
                Name = $"StripGlow_{x}",
                Position = new Vector3(x, 3.9f, -1.0f),
                LightColor = new Color(0.82f, 0.9f, 1f),
                LightEnergy = isNight ? 1.4f : 0.9f,
                OmniRange = 6f
            });
        }
    }

    /// <summary>
    /// An office: carpet tiles, pale walls, a window with blinds over the city, desks with monitors and chairs to either
    /// side, a whiteboard with a chart, a potted plant and a water cooler.
    /// </summary>
    private static void BuildOffice(Node3D g, bool isNight)
    {
        Floor(g, Surface.Fabric, new Color(0.36f, 0.40f, 0.46f), roughness: 0.95f);
        Walls(g, Surface.Plaster, isNight ? new Color(0.36f, 0.34f, 0.40f) : new Color(0.86f, 0.84f, 0.78f),
            trim: new Color(0.45f, 0.42f, 0.38f));

        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.62f, 0.45f, 0.30f), 0.55f);
        var dark = SceneColorUtility.CreatePbrMaterial(new Color(0.1f, 0.1f, 0.12f), 0.45f, 0.2f);
        var metal = SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.57f, 0.6f), 0.35f, 0.7f);

        // Wide window with blinds: the city by day, lit windows by night.
        var sky = isNight ? new Color(0.06f, 0.08f, 0.2f) : new Color(0.62f, 0.8f, 0.98f);
        SceneColorUtility.AddMesh(g, "WindowFrame", new BoxMesh { Size = new Vector3(3.4f, 1.9f, 0.08f) }, metal,
            new Vector3(0f, 2.75f, -3.53f), castShadow: false);
        SceneColorUtility.AddMesh(g, "WindowSky", new BoxMesh { Size = new Vector3(3.2f, 1.7f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(sky, 0.2f, emission: sky, emissionEnergy: isNight ? 0.6f : 1.2f),
            new Vector3(0f, 2.75f, -3.49f), castShadow: false);
        for (var i = 0; i < 7; i++)
        {
            var h = 0.45f + 0.22f * ((i * 5) % 4);
            var tower = isNight ? new Color(0.12f, 0.13f, 0.2f) : new Color(0.55f, 0.62f, 0.7f);
            SceneColorUtility.AddMesh(g, $"CityTower_{i}", new BoxMesh { Size = new Vector3(0.36f, h, 0.01f) },
                SceneColorUtility.CreatePbrMaterial(tower, 0.6f, emission: isNight ? new Color(1f, 0.85f, 0.45f) : tower, emissionEnergy: isNight ? 0.35f : 0.6f),
                new Vector3(-1.4f + i * 0.47f, 1.9f + h / 2f, -3.475f), castShadow: false);
        }
        for (var i = 0; i < 9; i++)
            SceneColorUtility.AddMesh(g, $"Blind_{i}", new BoxMesh { Size = new Vector3(3.2f, 0.035f, 0.03f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.92f, 0.92f, 0.9f), 0.5f), new Vector3(0f, 3.5f - i * 0.09f, -3.45f), castShadow: false);

        // Desks with a monitor, keyboard and chair either side of the actors.
        foreach (var sx in new[] { -1f, 1f })
        {
            var x = sx * 3.5f;
            SceneColorUtility.AddMesh(g, $"DeskTop_{sx}", new BoxMesh { Size = new Vector3(1.6f, 0.05f, 0.8f) }, wood,
                new Vector3(x, FloorTop + 0.75f, -1.5f));
            foreach (var lx in new[] { -0.72f, 0.72f })
                SceneColorUtility.AddMesh(g, $"DeskLeg_{sx}_{lx}", new BoxMesh { Size = new Vector3(0.05f, 0.73f, 0.7f) }, metal,
                    new Vector3(x + lx, FloorTop + 0.37f, -1.5f));
            SceneColorUtility.AddMesh(g, $"Monitor_{sx}", new BoxMesh { Size = new Vector3(0.6f, 0.38f, 0.03f) }, dark,
                new Vector3(x, FloorTop + 1.08f, -1.72f), new Vector3(0f, -sx * 15f, 0f));
            SceneColorUtility.AddMesh(g, $"MonitorGlow_{sx}", new BoxMesh { Size = new Vector3(0.55f, 0.33f, 0.005f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.75f, 0.85f, 0.95f), 0.2f, emission: new Color(0.7f, 0.82f, 1f), emissionEnergy: 0.9f),
                new Vector3(x + sx * 0.005f, FloorTop + 1.08f, -1.70f), new Vector3(0f, -sx * 15f, 0f), castShadow: false);
            SceneColorUtility.AddMesh(g, $"MonitorStand_{sx}", new BoxMesh { Size = new Vector3(0.05f, 0.18f, 0.05f) }, dark,
                new Vector3(x, FloorTop + 0.86f, -1.74f));
            SceneColorUtility.AddMesh(g, $"Keyboard_{sx}", new BoxMesh { Size = new Vector3(0.45f, 0.02f, 0.15f) }, dark,
                new Vector3(x, FloorTop + 0.785f, -1.35f));
            // Swivel chair.
            SceneColorUtility.AddMesh(g, $"ChairSeat_{sx}", new BoxMesh { Size = new Vector3(0.5f, 0.08f, 0.5f) }, dark,
                new Vector3(x, FloorTop + 0.48f, -0.75f));
            SceneColorUtility.AddMesh(g, $"ChairBack_{sx}", new BoxMesh { Size = new Vector3(0.48f, 0.6f, 0.07f) }, dark,
                new Vector3(x, FloorTop + 0.82f, -0.5f), new Vector3(-8f, 0f, 0f));
            SceneColorUtility.AddMesh(g, $"ChairPost_{sx}", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.03f, Height = 0.4f }, metal,
                new Vector3(x, FloorTop + 0.24f, -0.75f));
            SceneColorUtility.AddMesh(g, $"ChairBase_{sx}", new CylinderMesh { TopRadius = 0.25f, BottomRadius = 0.27f, Height = 0.04f, RadialSegments = 5 }, metal,
                new Vector3(x, FloorTop + 0.03f, -0.75f));
        }

        // Whiteboard with a rising bar chart, left of the window.
        SceneColorUtility.AddMesh(g, "Whiteboard", new BoxMesh { Size = new Vector3(1.5f, 1.0f, 0.04f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.96f, 0.96f, 0.95f), 0.25f), new Vector3(-3.0f, 2.2f, -3.52f), castShadow: false);
        Color[] marker = [new(0.85f, 0.2f, 0.2f), new(0.2f, 0.4f, 0.85f), new(0.15f, 0.6f, 0.3f), new(0.85f, 0.2f, 0.2f)];
        for (var b = 0; b < 4; b++)
        {
            var h = 0.18f + b * 0.14f;
            SceneColorUtility.AddMesh(g, $"ChartBar_{b}", new BoxMesh { Size = new Vector3(0.16f, h, 0.01f) },
                SceneColorUtility.CreatePbrMaterial(marker[b], 0.4f), new Vector3(-3.45f + b * 0.3f, 1.85f + h / 2f, -3.495f), castShadow: false);
        }

        // A potted plant in the far left corner and a water cooler on the right, both clear of the actors.
        SceneColorUtility.AddMesh(g, "PlantPot", new CylinderMesh { TopRadius = 0.22f, BottomRadius = 0.17f, Height = 0.45f, RadialSegments = 16 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.85f, 0.82f), 0.5f), new Vector3(-5.2f, FloorTop + 0.22f, -3.1f));
        SceneColorUtility.AddMesh(g, "PlantLeaves", new SphereMesh { Radius = 0.42f, Height = 0.9f, RadialSegments = 14, Rings = 8 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.2f, 0.5f, 0.22f), 0.8f), new Vector3(-5.2f, FloorTop + 0.85f, -3.1f));
        SceneColorUtility.AddMesh(g, "CoolerBase", new BoxMesh { Size = new Vector3(0.36f, 0.95f, 0.36f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.9f, 0.9f, 0.88f), 0.4f), new Vector3(4.6f, FloorTop + 0.48f, -3.1f));
        SceneColorUtility.AddMesh(g, "CoolerBottle", new CylinderMesh { TopRadius = 0.14f, BottomRadius = 0.16f, Height = 0.42f, RadialSegments = 16 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.75f, 0.95f, 0.55f), 0.05f, 0.1f), new Vector3(4.6f, FloorTop + 1.17f, -3.1f), castShadow: false);

        g.AddChild(new OmniLight3D
        {
            Name = "OfficeCeiling",
            Position = new Vector3(0f, 3.9f, -0.6f),
            LightColor = new Color(1f, 0.97f, 0.9f),
            LightEnergy = isNight ? 1.6f : 0.8f,
            OmniRange = 8f
        });
    }

    /// <summary>
    /// An Indian school classroom: a stone-tile floor, cream walls with a green dado, a wide green chalkboard with a
    /// sum chalked on it behind the actors, the teacher's table to one side, benches and desks to either side of the
    /// actors, a wall clock, a barred window, and a ceiling fan with tube lights overhead.
    /// </summary>
    private static void BuildClassroom(Node3D g, bool isNight)
    {
        Floor(g, Surface.FloorTile, new Color(0.62f, 0.58f, 0.52f), roughness: 0.55f);
        Walls(g, Surface.Plaster, isNight ? new Color(0.40f, 0.40f, 0.34f) : new Color(0.90f, 0.86f, 0.70f),
            trim: new Color(0.30f, 0.45f, 0.32f));
        // Green oil-paint dado up to the trim line, as most government-school walls have.
        SceneColorUtility.AddMesh(g, "Dado", new BoxMesh { Size = new Vector3(16f, 1.1f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.38f, 0.56f, 0.42f), 0.45f), new Vector3(0f, FloorTop + 0.5f, -3.54f), castShadow: false);

        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.50f, 0.32f, 0.18f), 0.6f);
        var frame = SceneColorUtility.CreatePbrMaterial(new Color(0.36f, 0.22f, 0.12f), 0.55f);
        var iron = SceneColorUtility.CreatePbrMaterial(new Color(0.18f, 0.2f, 0.2f), 0.45f, 0.6f);
        var chalk = SceneColorUtility.CreatePbrMaterial(new Color(0.94f, 0.94f, 0.9f), 0.9f,
            emission: new Color(0.9f, 0.9f, 0.86f), emissionEnergy: 0.15f);

        // The chalkboard: a wooden frame, a green board, a chalk ledge and a sum written across it.
        SceneColorUtility.AddMesh(g, "BoardFrame", new BoxMesh { Size = new Vector3(4.4f, 1.75f, 0.06f) }, frame,
            new Vector3(0f, 2.45f, -3.53f), castShadow: false);
        SceneColorUtility.AddMesh(g, "Chalkboard", new BoxMesh { Size = new Vector3(4.2f, 1.55f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.12f, 0.28f, 0.2f), 0.95f), new Vector3(0f, 2.45f, -3.49f), castShadow: false);
        SceneColorUtility.AddMesh(g, "ChalkLedge", new BoxMesh { Size = new Vector3(4.2f, 0.04f, 0.1f) }, frame,
            new Vector3(0f, 1.66f, -3.45f));
        // Lines of "writing": short chalk strokes of varied length, like a worked sum.
        float[][] rows = [[0.5f, 0.2f, 0.7f], [0.9f, 0.35f], [0.4f, 0.6f, 0.3f], [1.1f]];
        for (var r = 0; r < rows.Length; r++)
        {
            var x = -1.75f;
            for (var w = 0; w < rows[r].Length; w++)
            {
                var len = rows[r][w];
                SceneColorUtility.AddMesh(g, $"Chalk_{r}_{w}", new BoxMesh { Size = new Vector3(len, 0.035f, 0.005f) }, chalk,
                    new Vector3(x + len / 2f, 3.0f - r * 0.3f, -3.475f), castShadow: false);
                x += len + 0.18f;
            }
        }

        // Teacher's table on the left, with a register and a duster on it.
        SceneColorUtility.AddMesh(g, "TeacherTable", new BoxMesh { Size = new Vector3(1.5f, 0.06f, 0.75f) }, wood,
            new Vector3(-3.6f, FloorTop + 0.78f, -2.3f));
        foreach (var lx in new[] { -0.68f, 0.68f })
            foreach (var lz in new[] { -0.3f, 0.3f })
                SceneColorUtility.AddMesh(g, $"TableLeg_{lx}_{lz}", new BoxMesh { Size = new Vector3(0.06f, 0.76f, 0.06f) }, frame,
                    new Vector3(-3.6f + lx, FloorTop + 0.38f, -2.3f + lz));
        SceneColorUtility.AddMesh(g, "Register", new BoxMesh { Size = new Vector3(0.32f, 0.04f, 0.24f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.2f, 0.3f, 0.6f), 0.6f), new Vector3(-3.8f, FloorTop + 0.83f, -2.3f));
        SceneColorUtility.AddMesh(g, "Duster", new BoxMesh { Size = new Vector3(0.16f, 0.05f, 0.07f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.4f, 0.25f), 0.8f), new Vector3(-3.3f, FloorTop + 0.84f, -2.2f));

        // Benches with attached desks, two on each side, all clear of the actors in the middle.
        foreach (var sx in new[] { -1f, 1f })
            for (var row = 0; row < 2; row++)
            {
                // The back row sits between the actors and the board, low enough to keep the board clear, so even a
                // narrow 9:16 frame shows the class; the front row is further out for wide 16:9 shots.
                var x = row == 0 ? sx * 2.3f : sx * (sx < 0 ? 4.1f : 3.6f);
                var z = row == 0 ? -2.55f : -0.4f;
                SceneColorUtility.AddMesh(g, $"DeskTop_{sx}_{row}", new BoxMesh { Size = new Vector3(1.7f, 0.05f, 0.45f) }, wood,
                    new Vector3(x, FloorTop + 0.72f, z), new Vector3(-6f, 0f, 0f));
                SceneColorUtility.AddMesh(g, $"DeskFront_{sx}_{row}", new BoxMesh { Size = new Vector3(1.7f, 0.5f, 0.04f) }, wood,
                    new Vector3(x, FloorTop + 0.46f, z - 0.21f));
                SceneColorUtility.AddMesh(g, $"BenchSeat_{sx}_{row}", new BoxMesh { Size = new Vector3(1.7f, 0.05f, 0.32f) }, wood,
                    new Vector3(x, FloorTop + 0.44f, z + 0.42f));
                foreach (var lx in new[] { -0.78f, 0.78f })
                {
                    SceneColorUtility.AddMesh(g, $"DeskLeg_{sx}_{row}_{lx}", new BoxMesh { Size = new Vector3(0.05f, 0.7f, 0.05f) }, iron,
                        new Vector3(x + lx, FloorTop + 0.35f, z));
                    SceneColorUtility.AddMesh(g, $"BenchLeg_{sx}_{row}_{lx}", new BoxMesh { Size = new Vector3(0.05f, 0.42f, 0.05f) }, iron,
                        new Vector3(x + lx, FloorTop + 0.21f, z + 0.42f));
                }
                // A school bag on each desk.
                SceneColorUtility.AddMesh(g, $"Bag_{sx}_{row}", new BoxMesh { Size = new Vector3(0.32f, 0.36f, 0.14f) },
                    SceneColorUtility.CreatePbrMaterial(row == 0 ? new Color(0.75f, 0.2f, 0.18f) : new Color(0.2f, 0.4f, 0.7f), 0.7f),
                    new Vector3(x - sx * 0.45f, FloorTop + 0.93f, z));
            }

        // A wall clock right of the board, and a barred window further right.
        SceneColorUtility.AddMesh(g, "ClockFace", new CylinderMesh { TopRadius = 0.24f, BottomRadius = 0.24f, Height = 0.04f, RadialSegments = 24 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.97f, 0.96f, 0.92f), 0.4f), new Vector3(2.9f, 2.95f, -3.52f), new Vector3(90f, 0f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(g, "ClockHandH", new BoxMesh { Size = new Vector3(0.02f, 0.13f, 0.01f) }, iron,
            new Vector3(2.9f, 3.0f, -3.49f), castShadow: false);
        SceneColorUtility.AddMesh(g, "ClockHandM", new BoxMesh { Size = new Vector3(0.17f, 0.015f, 0.01f) }, iron,
            new Vector3(2.98f, 2.95f, -3.49f), castShadow: false);
        var sky = isNight ? new Color(0.06f, 0.08f, 0.2f) : new Color(0.66f, 0.84f, 0.98f);
        SceneColorUtility.AddMesh(g, "WindowSky", new BoxMesh { Size = new Vector3(1.4f, 1.2f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(sky, 0.2f, emission: sky, emissionEnergy: isNight ? 0.5f : 1.1f),
            new Vector3(4.4f, 2.5f, -3.5f), castShadow: false);
        for (var i = 0; i < 6; i++)
            SceneColorUtility.AddMesh(g, $"WindowBar_{i}", new BoxMesh { Size = new Vector3(0.025f, 1.2f, 0.025f) }, iron,
                new Vector3(3.8f + i * 0.24f, 2.5f, -3.47f), castShadow: false);

        // Ceiling fan and two tube lights.
        SceneColorUtility.AddMesh(g, "FanRod", new CylinderMesh { TopRadius = 0.02f, BottomRadius = 0.02f, Height = 0.6f }, iron,
            new Vector3(0f, 4.3f, -0.8f));
        SceneColorUtility.AddMesh(g, "FanHub", new CylinderMesh { TopRadius = 0.12f, BottomRadius = 0.14f, Height = 0.1f, RadialSegments = 16 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.85f, 0.82f), 0.4f), new Vector3(0f, 4.0f, -0.8f));
        for (var b = 0; b < 3; b++)
            SceneColorUtility.AddMesh(g, $"FanBlade_{b}", new BoxMesh { Size = new Vector3(0.9f, 0.015f, 0.12f) },
                SceneColorUtility.CreatePbrMaterial(new Color(0.82f, 0.82f, 0.8f), 0.4f),
                new Vector3(0f, 4.0f, -0.8f) + new Vector3(0.5f, 0f, 0f).Rotated(Vector3.Up, Mathf.DegToRad(b * 120f)),
                new Vector3(0f, -b * 120f, 0f), castShadow: false);
        foreach (var tx in new[] { -2.2f, 2.2f })
            SceneColorUtility.AddMesh(g, $"TubeLight_{tx}", new CylinderMesh { TopRadius = 0.03f, BottomRadius = 0.03f, Height = 1.2f },
                SceneColorUtility.CreatePbrMaterial(new Color(1f, 1f, 0.97f), 0.2f, emission: new Color(1f, 1f, 0.95f), emissionEnergy: isNight ? 2.2f : 1.0f),
                new Vector3(tx, 3.9f, -3.4f), new Vector3(0f, 0f, 90f), castShadow: false);

        g.AddChild(new OmniLight3D
        {
            Name = "ClassroomCeiling",
            Position = new Vector3(0f, 3.8f, -0.4f),
            LightColor = new Color(1f, 0.98f, 0.92f),
            LightEnergy = isNight ? 1.6f : 0.85f,
            OmniRange = 8f
        });
    }

    private static void BuildBedroom(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        var wall = isNight ? new Color(0.17f, 0.15f, 0.30f) : new Color(0.62f, 0.50f, 0.40f);
        Floor(g, Surface.WoodPlank, new Color(0.40f, 0.25f, 0.15f), roughness: 0.6f);
        Walls(g, Surface.Plaster, wall, trim: new Color(0.42f, 0.24f, 0.14f));

        // Woven rug under the actors.
        SceneColorUtility.AddMesh(g, "Rug",
            new CylinderMesh { TopRadius = 2.3f, BottomRadius = 2.3f, Height = 0.01f, RadialSegments = 40 },
            SurfaceTextures.Create(Surface.Fabric, new Color(0.55f, 0.12f, 0.14f), 0.9f),
            new Vector3(0f, FloorTop + 0.005f, 0.2f), castShadow: false);

        // Arched window with moonlight (night) or daylight.
        var frameMat = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.36f, 0.20f, 0.11f), 0.6f);
        SceneColorUtility.AddMesh(g, "WindowFrame", new BoxMesh { Size = new Vector3(1.9f, 1.7f, 0.08f) }, frameMat,
            new Vector3(0.4f, 2.7f, -3.52f));
        var paneColor = isNight ? new Color(0.10f, 0.16f, 0.42f) : new Color(0.62f, 0.82f, 1.0f);
        SceneColorUtility.AddMesh(g, "WindowPane", new BoxMesh { Size = new Vector3(1.6f, 1.4f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(paneColor, 0.2f, emission: paneColor, emissionEnergy: isNight ? 0.8f : 1.4f),
            new Vector3(0.4f, 2.7f, -3.46f), castShadow: false);
        SceneColorUtility.AddMesh(g, "WindowBarV", new BoxMesh { Size = new Vector3(0.06f, 1.4f, 0.04f) }, frameMat,
            new Vector3(0.4f, 2.7f, -3.44f), castShadow: false);
        SceneColorUtility.AddMesh(g, "WindowBarH", new BoxMesh { Size = new Vector3(1.6f, 0.06f, 0.04f) }, frameMat,
            new Vector3(0.4f, 2.7f, -3.44f), castShadow: false);
        if (isNight)
        {
            SceneColorUtility.AddMesh(g, "Moon", new SphereMesh { Radius = 0.22f, Height = 0.44f },
                SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.97f, 0.85f), 0.1f, emission: new Color(1f, 0.96f, 0.8f), emissionEnergy: 2.2f, unshaded: true),
                new Vector3(0.85f, 3.05f, -3.42f), castShadow: false);
            g.AddChild(new OmniLight3D
            {
                Name = "MoonSpill",
                Position = new Vector3(0.4f, 2.6f, -2.6f),
                LightColor = new Color(0.55f, 0.66f, 1.0f),
                LightEnergy = 1.6f,
                OmniRange = 6.5f
            });
        }

        // Bedside table with an oil lamp.
        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.45f, 0.27f, 0.14f), 0.65f);
        SceneColorUtility.AddMesh(g, "SideTable", new BoxMesh { Size = new Vector3(0.6f, 0.62f, 0.5f) }, wood,
            new Vector3(3.3f, FloorTop + 0.31f, -1.6f));
        AddFlame(g, "Lamp", new Vector3(3.3f, FloorTop + 0.78f, -1.6f), flicker, energy: isNight ? 2.4f : 1.2f);

        // Wardrobe on the far side and a wall hanging.
        SceneColorUtility.AddMesh(g, "Wardrobe", new BoxMesh { Size = new Vector3(1.3f, 2.6f, 0.6f) }, wood,
            new Vector3(-3.7f, FloorTop + 1.3f, -2.9f));
        SceneColorUtility.AddMesh(g, "Hanging", new BoxMesh { Size = new Vector3(1.1f, 0.8f, 0.03f) },
            SurfaceTextures.Create(Surface.Fabric, new Color(0.85f, 0.55f, 0.15f), 0.7f),
            new Vector3(-1.8f, 2.8f, -3.5f), castShadow: false);
    }

    private static void BuildPalaceCourt(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        Floor(g, Surface.Marble, new Color(0.76f, 0.71f, 0.63f), roughness: 0.22f, metallic: 0.05f);
        Walls(g, Surface.Plaster, isNight ? new Color(0.36f, 0.07f, 0.08f) : new Color(0.62f, 0.14f, 0.12f), trim: new Color(0.95f, 0.72f, 0.22f));

        var gold = SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.25f, 0.85f,
            emission: new Color(0.9f, 0.6f, 0.15f), emissionEnergy: 0.25f);
        var columnMesh = new CylinderMesh { TopRadius = 0.26f, BottomRadius = 0.3f, Height = 5.2f, RadialSegments = 18 };
        foreach (var x in new[] { -4.2f, -2.6f, 2.6f, 4.2f })
        {
            SceneColorUtility.AddMesh(g, $"Column_{x}", columnMesh, gold, new Vector3(x, FloorTop + 2.6f, -2.7f));
            SceneColorUtility.AddMesh(g, $"ColumnCap_{x}", new BoxMesh { Size = new Vector3(0.8f, 0.25f, 0.8f) }, gold,
                new Vector3(x, FloorTop + 5.2f, -2.7f));
        }

        // Red carpet runner and the empty throne at the back.
        SceneColorUtility.AddMesh(g, "Carpet", new BoxMesh { Size = new Vector3(1.6f, 0.012f, 6.5f) },
            SurfaceTextures.Create(Surface.Fabric, new Color(0.65f, 0.06f, 0.08f), 0.85f),
            new Vector3(0f, FloorTop + 0.006f, -0.2f), castShadow: false);
        SceneColorUtility.AddMesh(g, "ThroneDais", new BoxMesh { Size = new Vector3(2.2f, 0.35f, 1.2f) }, gold,
            new Vector3(0f, FloorTop + 0.17f, -3.0f));
        SceneColorUtility.AddMesh(g, "ThroneSeat", new BoxMesh { Size = new Vector3(1.1f, 0.6f, 0.8f) },
            SurfaceTextures.Create(Surface.Fabric, new Color(0.55f, 0.05f, 0.10f), 0.6f),
            new Vector3(0f, FloorTop + 0.65f, -3.0f));
        SceneColorUtility.AddMesh(g, "ThroneBack", new BoxMesh { Size = new Vector3(1.3f, 2.0f, 0.18f) }, gold,
            new Vector3(0f, FloorTop + 1.3f, -3.38f));

        foreach (var x in new[] { -3.4f, 3.4f })
        {
            SceneColorUtility.AddMesh(g, $"TorchPole_{x}", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.07f, Height = 1.6f }, gold,
                new Vector3(x, FloorTop + 0.8f, -2.2f));
            AddFlame(g, $"Torch_{x}", new Vector3(x, FloorTop + 1.72f, -2.2f), flicker, energy: isNight ? 3.0f : 1.6f);
        }
    }

    private static void BuildGate(Node3D g, bool isNight, bool isDawn, List<OmniLight3D> flicker)
    {
        Floor(g, Surface.PavingTile, new Color(0.62f, 0.56f, 0.48f), roughness: 0.85f);

        var stone = SurfaceTextures.Create(Surface.StoneBlock,
            isDawn ? new Color(0.90f, 0.70f, 0.48f) : new Color(0.78f, 0.68f, 0.55f), 0.8f);
        var gold = SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.74f, 0.25f), 0.25f, 0.85f);
        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.46f, 0.25f, 0.12f), 0.7f);

        // Fortress wall with two towers, a lintel and closed double doors.
        foreach (var x in new[] { -5.2f, 5.2f })
            SceneColorUtility.AddMesh(g, $"FortWall_{x}", new BoxMesh { Size = new Vector3(5.0f, 3.6f, 0.8f) }, stone,
                new Vector3(x, FloorTop + 1.8f, -3.6f));
        foreach (var x in new[] { -2.25f, 2.25f })
        {
            SceneColorUtility.AddMesh(g, $"Tower_{x}", new BoxMesh { Size = new Vector3(1.2f, 5.6f, 1.2f) }, stone,
                new Vector3(x, FloorTop + 2.8f, -3.4f));
            SceneColorUtility.AddMesh(g, $"TowerDome_{x}", new SphereMesh { Radius = 0.7f, Height = 0.9f }, gold,
                new Vector3(x, FloorTop + 5.75f, -3.4f));
            AddFlame(g, $"GateTorch_{x}", new Vector3(x + (x < 0 ? 0.75f : -0.75f), FloorTop + 2.4f, -2.7f), flicker,
                energy: isNight ? 2.8f : 0.9f);
        }
        SceneColorUtility.AddMesh(g, "Lintel", new BoxMesh { Size = new Vector3(3.4f, 0.7f, 1.0f) }, stone,
            new Vector3(0f, FloorTop + 4.3f, -3.4f));
        foreach (var x in new[] { -0.82f, 0.82f })
        {
            SceneColorUtility.AddMesh(g, $"Door_{x}", new BoxMesh { Size = new Vector3(1.6f, 3.9f, 0.18f) }, wood,
                new Vector3(x, FloorTop + 1.95f, -3.15f));
            for (var row = 0; row < 4; row++)
                for (var col = 0; col < 3; col++)
                    SceneColorUtility.AddMesh(g, $"Stud_{x}_{row}_{col}", new SphereMesh { Radius = 0.06f, Height = 0.12f }, gold,
                        new Vector3(x - 0.5f + col * 0.5f, FloorTop + 0.7f + row * 0.85f, -3.05f), castShadow: false);
        }
    }

    /// <summary>
    /// A sunny Indian colony lane: the family's two-storey house behind a brick boundary wall with a wrought-iron gate,
    /// pastel neighbour houses, an electric pole with sagging overhead wires, a rooftop water tank, potted plants and a
    /// shade tree. The gate sits right behind the actors, who stand on the lane outside it.
    /// </summary>
    private static void BuildMohallaStreet(Node3D g, bool isNight, bool isDawn)
    {
        // Lane: plain poured concrete, with a strip of kerb along the boundary wall.
        Floor(g, Surface.Plaster, new Color(0.42f, 0.41f, 0.39f), roughness: 0.95f);
        var concrete = SurfaceTextures.Create(Surface.Plaster, new Color(0.66f, 0.64f, 0.60f), 0.9f);
        SceneColorUtility.AddMesh(g, "Kerb", new BoxMesh { Size = new Vector3(16f, 0.12f, 0.5f) }, concrete,
            new Vector3(0f, FloorTop + 0.06f, -2.35f));

        // Boundary wall of exposed brick with a plastered coping, broken by the gate opening (x -1.1 .. 1.1).
        var brick = SurfaceTextures.Create(Surface.Brick, new Color(0.74f, 0.40f, 0.28f), 0.85f);
        var coping = SurfaceTextures.Create(Surface.Plaster, new Color(0.90f, 0.86f, 0.78f), 0.8f);
        const float wallZ = -2.75f;
        const float wallH = 1.7f;
        foreach (var side in new[] { -1f, 1f })
        {
            var cx = side * 4.05f;
            SceneColorUtility.AddMesh(g, $"BoundaryWall_{side}", new BoxMesh { Size = new Vector3(5.9f, wallH, 0.24f) }, brick,
                new Vector3(cx, FloorTop + wallH / 2f, wallZ));
            SceneColorUtility.AddMesh(g, $"Coping_{side}", new BoxMesh { Size = new Vector3(5.9f, 0.08f, 0.32f) }, coping,
                new Vector3(cx, FloorTop + wallH + 0.04f, wallZ));
            // Gate pillars with caps.
            SceneColorUtility.AddMesh(g, $"GatePillar_{side}", new BoxMesh { Size = new Vector3(0.42f, 2.2f, 0.42f) }, coping,
                new Vector3(side * 1.2f, FloorTop + 1.1f, wallZ));
            SceneColorUtility.AddMesh(g, $"PillarCap_{side}", new BoxMesh { Size = new Vector3(0.54f, 0.1f, 0.54f) }, coping,
                new Vector3(side * 1.2f, FloorTop + 2.25f, wallZ));
            SceneColorUtility.AddMesh(g, $"PillarLamp_{side}", new SphereMesh { Radius = 0.11f, Height = 0.22f },
                SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.95f, 0.8f), 0.2f,
                    emission: new Color(1f, 0.85f, 0.55f), emissionEnergy: isNight ? 3.0f : 0.15f),
                new Vector3(side * 1.2f, FloorTop + 2.42f, wallZ), castShadow: false);
        }
        SceneColorUtility.AddMesh(g, "NamePlate", new BoxMesh { Size = new Vector3(0.34f, 0.2f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.75f, 0.45f), 0.3f, 0.8f),
            new Vector3(1.2f, FloorTop + 1.55f, wallZ + 0.22f), castShadow: false);

        BuildIronGate(g, new Vector3(0f, FloorTop, wallZ), width: 1.98f, height: 1.75f);

        // The family house behind the wall: two storeys of warm yellow plaster with a balcony and a roof tank.
        var houseZ = -5.4f;
        var housePlaster = SurfaceTextures.Create(Surface.Plaster,
            isDawn ? new Color(0.98f, 0.78f, 0.52f) : new Color(0.94f, 0.80f, 0.46f), 0.85f);
        SceneColorUtility.AddMesh(g, "House", new BoxMesh { Size = new Vector3(7.2f, 6.4f, 3.0f) }, housePlaster,
            new Vector3(0f, FloorTop + 3.2f, houseZ - 1.5f));
        // Front courtyard floor between the wall and the house.
        SceneColorUtility.AddMesh(g, "Courtyard", new BoxMesh { Size = new Vector3(7.2f, 0.03f, 2.6f) },
            SurfaceTextures.Create(Surface.FloorTile, new Color(0.78f, 0.74f, 0.68f), 0.5f),
            new Vector3(0f, FloorTop + 0.015f, -4.1f), castShadow: false);
        // Ground floor: front door with steps; first floor: balcony with railings.
        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.45f, 0.26f, 0.14f), 0.7f);
        SceneColorUtility.AddMesh(g, "HouseDoor", new BoxMesh { Size = new Vector3(1.1f, 2.2f, 0.08f) }, wood,
            new Vector3(0f, FloorTop + 1.1f + 0.3f, houseZ + 0.02f));
        for (var step = 0; step < 2; step++)
            SceneColorUtility.AddMesh(g, $"Step_{step}", new BoxMesh { Size = new Vector3(1.6f, 0.15f, 0.35f - step * 0.15f) }, concrete,
                new Vector3(0f, FloorTop + 0.075f + step * 0.15f, houseZ + 0.2f - step * 0.08f));
        AddWindow(g, new Vector3(-2.3f, FloorTop + 1.6f, houseZ), new Vector2(1.2f, 1.1f), isNight);
        AddWindow(g, new Vector3(2.3f, FloorTop + 1.6f, houseZ), new Vector2(1.2f, 1.1f), isNight);
        AddWindow(g, new Vector3(-2.3f, FloorTop + 4.6f, houseZ), new Vector2(1.2f, 1.1f), isNight);
        AddWindow(g, new Vector3(2.3f, FloorTop + 4.6f, houseZ), new Vector2(1.2f, 1.1f), isNight);
        AddWindow(g, new Vector3(0f, FloorTop + 4.5f, houseZ), new Vector2(1.0f, 1.9f), isNight); // balcony door
        SceneColorUtility.AddMesh(g, "BalconySlab", new BoxMesh { Size = new Vector3(3.0f, 0.14f, 1.0f) }, coping,
            new Vector3(0f, FloorTop + 3.3f, houseZ + 0.5f));
        AddRailing(g, new Vector3(0f, FloorTop + 3.37f, houseZ + 0.97f), 3.0f, 0.9f);
        SceneColorUtility.AddMesh(g, "Parapet", new BoxMesh { Size = new Vector3(7.2f, 0.5f, 0.15f) }, coping,
            new Vector3(0f, FloorTop + 6.65f, houseZ + 0.05f));
        var tankMat = SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.08f, 0.09f), 0.5f);
        SceneColorUtility.AddMesh(g, "WaterTank", new CylinderMesh { TopRadius = 0.55f, BottomRadius = 0.6f, Height = 1.1f }, tankMat,
            new Vector3(2.2f, FloorTop + 7.0f, houseZ - 1.2f));
        SceneColorUtility.AddMesh(g, "AcUnit", new BoxMesh { Size = new Vector3(0.8f, 0.55f, 0.3f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.88f, 0.88f, 0.86f), 0.4f, 0.2f),
            new Vector3(-3.2f, FloorTop + 3.0f, houseZ + 0.16f));

        // Neighbour houses in pastel plaster, different heights, closing the lane on both sides.
        var neighbours = new (float X, float Width, float Height, Color Color)[]
        {
            (-7.6f, 4.6f, 5.0f, new Color(0.90f, 0.62f, 0.64f)),
            (7.8f, 5.0f, 7.4f, new Color(0.64f, 0.80f, 0.66f))
        };
        foreach (var (nx, nw, nh, nc) in neighbours)
        {
            SceneColorUtility.AddMesh(g, $"Neighbour_{nx}", new BoxMesh { Size = new Vector3(nw, nh, 4f) },
                SurfaceTextures.Create(Surface.Plaster, nc, 0.85f), new Vector3(nx, FloorTop + nh / 2f, -4.6f));
            var wx = nx - Math.Sign(nx) * (nw / 2f - 1.0f);
            AddWindow(g, new Vector3(wx, FloorTop + 1.7f, -2.58f), new Vector2(1.0f, 1.0f), isNight);
            AddWindow(g, new Vector3(wx, FloorTop + 4.2f, -2.58f), new Vector2(1.0f, 1.0f), isNight);
        }

        // Electric pole on the lane with wires sagging across to the houses.
        var poleMat = SurfaceTextures.Create(Surface.Plaster, new Color(0.62f, 0.62f, 0.60f), 0.9f);
        var poleBase = new Vector3(-4.4f, FloorTop, -1.9f);
        SceneColorUtility.AddMesh(g, "Pole", new CylinderMesh { TopRadius = 0.09f, BottomRadius = 0.13f, Height = 6.2f }, poleMat,
            poleBase + new Vector3(0f, 3.1f, 0f));
        SceneColorUtility.AddMesh(g, "PoleCrossbar", new BoxMesh { Size = new Vector3(1.2f, 0.08f, 0.08f) }, poleMat,
            poleBase + new Vector3(0f, 5.8f, 0f));
        var poleTop = poleBase + new Vector3(0f, 5.8f, 0f);
        AddCable(g, poleTop + new Vector3(-0.55f, 0f, 0f), new Vector3(-6.0f, FloorTop + 4.0f, -2.55f), 0.3f);
        AddCable(g, poleTop + new Vector3(0.55f, 0f, 0f), new Vector3(9.0f, FloorTop + 5.0f, -2.55f), 1.0f);
        AddCable(g, poleTop + new Vector3(0.3f, 0f, 0f), new Vector3(3.4f, FloorTop + 5.2f, houseZ + 0.02f), 0.7f);
        AddCable(g, poleTop + new Vector3(-0.3f, 0f, 0f), new Vector3(9.0f, FloorTop + 5.6f, -2.55f), 1.3f);
        AddCable(g, poleTop + new Vector3(0.1f, 0f, 0f), new Vector3(-9.5f, FloorTop + 5.0f, 2.5f), 0.8f);

        // Street lamp on the pole: barely on by day, the main light at night.
        SceneColorUtility.AddMesh(g, "StreetLampArm", new BoxMesh { Size = new Vector3(0.9f, 0.06f, 0.06f) }, poleMat,
            poleBase + new Vector3(0.45f, 4.9f, 0.0f));
        SceneColorUtility.AddMesh(g, "StreetLampHead", new BoxMesh { Size = new Vector3(0.36f, 0.1f, 0.2f) },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.92f, 0.75f), 0.3f,
                emission: new Color(1f, 0.82f, 0.5f), emissionEnergy: isNight ? 4f : 0.1f),
            poleBase + new Vector3(0.9f, 4.84f, 0f), castShadow: false);
        if (isNight)
            g.AddChild(new OmniLight3D
            {
                Name = "StreetLampLight",
                Position = poleBase + new Vector3(0.9f, 4.6f, 0.2f),
                LightColor = new Color(1f, 0.78f, 0.46f),
                LightEnergy = 3.2f,
                OmniRange = 11f,
                ShadowEnabled = true
            });

        // Potted plants by the gate and a shade tree behind the wall on the right.
        var terracotta = SceneColorUtility.CreatePbrMaterial(new Color(0.70f, 0.36f, 0.22f), 0.85f);
        var leaves = SurfaceTextures.Create(Surface.Plaster, new Color(0.26f, 0.50f, 0.22f), 0.9f);
        foreach (var px in new[] { -1.75f, 1.75f, -3.1f })
        {
            SceneColorUtility.AddMesh(g, $"Pot_{px}", new CylinderMesh { TopRadius = 0.2f, BottomRadius = 0.14f, Height = 0.34f }, terracotta,
                new Vector3(px, FloorTop + 0.17f, -2.35f));
            SceneColorUtility.AddMesh(g, $"Plant_{px}", new SphereMesh { Radius = 0.3f, Height = 0.5f }, leaves,
                new Vector3(px, FloorTop + 0.55f, -2.35f));
        }
        var bark = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.36f, 0.26f, 0.18f), 0.95f);
        var treeBase = new Vector3(4.6f, FloorTop, -3.9f);
        SceneColorUtility.AddMesh(g, "TreeTrunk", new CylinderMesh { TopRadius = 0.18f, BottomRadius = 0.28f, Height = 4.2f }, bark,
            treeBase + new Vector3(0f, 2.1f, 0f));
        var canopy = new[] { (0f, 4.6f, 0f, 1.5f), (-1.1f, 4.1f, 0.4f, 1.1f), (1.0f, 4.3f, 0.2f, 1.2f), (0.2f, 5.4f, -0.3f, 1.1f), (-0.5f, 3.7f, 0.9f, 0.8f) };
        foreach (var (cx, cy, cz, r) in canopy)
            SceneColorUtility.AddMesh(g, $"Canopy_{cx}_{cy}", new SphereMesh { Radius = r, Height = r * 1.7f }, leaves,
                treeBase + new Vector3(cx, cy, cz));

        // Lit windows and the pillar lamps make the lane read as lived-in after dark. Electric lamps hold steady,
        // so they stay out of the flicker list that the oil flames use.
        if (isNight)
            foreach (var side in new[] { -1f, 1f })
                g.AddChild(new OmniLight3D
                {
                    Name = $"PillarLampLight_{side}",
                    Position = new Vector3(side * 1.2f, FloorTop + 2.42f, wallZ + 0.35f),
                    LightColor = new Color(1f, 0.82f, 0.55f),
                    LightEnergy = 1.4f,
                    OmniRange = 4.5f
                });
    }

    /// <summary>Two-leaf wrought-iron gate: frame, vertical bars with spear tips and two cross rails, closed.</summary>
    private static void BuildIronGate(Node3D g, Vector3 bottomCenter, float width, float height)
    {
        var iron = SceneColorUtility.CreatePbrMaterial(new Color(0.10f, 0.20f, 0.16f), 0.45f, 0.6f);
        var leafW = width / 2f;
        foreach (var side in new[] { -1f, 1f })
        {
            var cx = bottomCenter.X + side * leafW / 2f;
            var bottom = bottomCenter.Y + 0.06f;
            foreach (var y in new[] { bottom + 0.04f, bottom + height * 0.45f, bottom + height - 0.04f })
                SceneColorUtility.AddMesh(g, $"GateRail_{side}_{y}", new BoxMesh { Size = new Vector3(leafW - 0.02f, 0.06f, 0.05f) }, iron,
                    new Vector3(cx, y, bottomCenter.Z));
            foreach (var ex in new[] { -1f, 1f })
                SceneColorUtility.AddMesh(g, $"GateStile_{side}_{ex}", new BoxMesh { Size = new Vector3(0.06f, height, 0.06f) }, iron,
                    new Vector3(cx + ex * (leafW / 2f - 0.04f), bottom + height / 2f, bottomCenter.Z));
            const int bars = 7;
            for (var i = 1; i <= bars; i++)
            {
                var bx = cx - leafW / 2f + i * leafW / (bars + 1);
                SceneColorUtility.AddMesh(g, $"GateBar_{side}_{i}", new CylinderMesh { TopRadius = 0.014f, BottomRadius = 0.014f, Height = height + 0.12f }, iron,
                    new Vector3(bx, bottom + (height + 0.12f) / 2f, bottomCenter.Z));
                SceneColorUtility.AddMesh(g, $"GateTip_{side}_{i}", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.04f, Height = 0.12f }, iron,
                    new Vector3(bx, bottom + height + 0.18f, bottomCenter.Z), castShadow: false);
            }
            // Lower half is sheet metal so the gate hides feet, like most colony gates.
            SceneColorUtility.AddMesh(g, $"GateSheet_{side}", new BoxMesh { Size = new Vector3(leafW - 0.1f, height * 0.4f, 0.02f) }, iron,
                new Vector3(cx, bottom + height * 0.22f, bottomCenter.Z));
        }
        // Padlocked latch where the leaves meet.
        SceneColorUtility.AddMesh(g, "GateLock", new BoxMesh { Size = new Vector3(0.1f, 0.12f, 0.06f) },
            SceneColorUtility.CreatePbrMaterial(new Color(0.75f, 0.62f, 0.25f), 0.3f, 0.9f),
            new Vector3(bottomCenter.X, bottomCenter.Y + height * 0.55f, bottomCenter.Z + 0.06f), castShadow: false);
    }

    /// <summary>A grilled window with a concrete sunshade (chajja) above; panes glow warm at night.</summary>
    private static void AddWindow(Node3D g, Vector3 center, Vector2 size, bool isNight)
    {
        var frame = SceneColorUtility.CreatePbrMaterial(new Color(0.30f, 0.20f, 0.14f), 0.6f);
        var glass = isNight
            ? SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.82f, 0.52f), 0.2f, emission: new Color(1f, 0.75f, 0.42f), emissionEnergy: 1.6f)
            : SceneColorUtility.CreatePbrMaterial(new Color(0.18f, 0.24f, 0.28f), 0.08f, 0.3f);
        var grill = SceneColorUtility.CreatePbrMaterial(new Color(0.12f, 0.14f, 0.14f), 0.45f, 0.6f);
        SceneColorUtility.AddMesh(g, "WindowFrame", new BoxMesh { Size = new Vector3(size.X + 0.14f, size.Y + 0.14f, 0.08f) }, frame,
            center + new Vector3(0f, 0f, 0.02f), castShadow: false);
        SceneColorUtility.AddMesh(g, "WindowGlass", new BoxMesh { Size = new Vector3(size.X, size.Y, 0.02f) }, glass,
            center + new Vector3(0f, 0f, 0.07f), castShadow: false);
        for (var i = 1; i <= 4; i++)
            SceneColorUtility.AddMesh(g, "WindowGrill", new BoxMesh { Size = new Vector3(0.025f, size.Y, 0.025f) }, grill,
                center + new Vector3(-size.X / 2f + i * size.X / 5f, 0f, 0.12f));
        SceneColorUtility.AddMesh(g, "WindowGrillH", new BoxMesh { Size = new Vector3(size.X, 0.025f, 0.025f) }, grill,
            center + new Vector3(0f, 0f, 0.12f));
        SceneColorUtility.AddMesh(g, "Chajja", new BoxMesh { Size = new Vector3(size.X + 0.5f, 0.07f, 0.45f) },
            SurfaceTextures.Create(Surface.Plaster, new Color(0.82f, 0.80f, 0.76f), 0.85f),
            center + new Vector3(0f, size.Y / 2f + 0.2f, 0.24f));
    }

    /// <summary>A balcony railing: top rail plus evenly spaced balusters along X.</summary>
    private static void AddRailing(Node3D g, Vector3 bottomCenter, float length, float height)
    {
        var iron = SceneColorUtility.CreatePbrMaterial(new Color(0.12f, 0.14f, 0.14f), 0.45f, 0.6f);
        SceneColorUtility.AddMesh(g, "RailTop", new BoxMesh { Size = new Vector3(length, 0.05f, 0.05f) }, iron,
            bottomCenter + new Vector3(0f, height, 0f));
        var count = (int)(length / 0.14f);
        for (var i = 0; i <= count; i++)
            SceneColorUtility.AddMesh(g, "Baluster", new BoxMesh { Size = new Vector3(0.02f, height, 0.02f) }, iron,
                bottomCenter + new Vector3(-length / 2f + i * length / count, height / 2f, 0f), castShadow: false);
    }

    /// <summary>An overhead wire from <paramref name="a"/> to <paramref name="b"/>, sagging by <paramref name="sag"/> metres.</summary>
    private static void AddCable(Node3D g, Vector3 a, Vector3 b, float sag)
    {
        var wire = SceneColorUtility.CreatePbrMaterial(new Color(0.05f, 0.05f, 0.05f), 0.6f);
        const int segments = 12;
        Vector3 Point(float t) => a.Lerp(b, t) - new Vector3(0f, sag * 4f * t * (1f - t), 0f);
        for (var i = 0; i < segments; i++)
        {
            var p0 = Point(i / (float)segments);
            var p1 = Point((i + 1) / (float)segments);
            var dir = p1 - p0;
            var node = SceneColorUtility.AddMesh(g, "Cable",
                new CylinderMesh { TopRadius = 0.016f, BottomRadius = 0.016f, Height = dir.Length() + 0.01f, RadialSegments = 6, Rings = 1 },
                wire, (p0 + p1) / 2f, castShadow: true);
            // Cylinders stand along +Y: build a basis whose Y axis follows the wire.
            var y = dir.Normalized();
            var x = y.Cross(MathF.Abs(y.Y) < 0.99f ? Vector3.Up : Vector3.Right).Normalized();
            node.Basis = new Basis(x, y, x.Cross(y));
        }
    }

    private static void Floor(Node3D g, Surface surface, Color color, float roughness, float metallic = 0.02f) =>
        SceneColorUtility.AddMesh(g, "SetFloor", new BoxMesh { Size = new Vector3(16f, 0.04f, 12f) },
            SurfaceTextures.Create(surface, color, roughness, metallic),
            new Vector3(0f, FloorTop - 0.02f, 0f), castShadow: false);

    /// <summary>Back wall plus two side walls, wide and tall enough to fill a wide shot from the default camera.</summary>
    private static void Walls(Node3D g, Surface surface, Color color, Color trim)
    {
        var wallMat = SurfaceTextures.Create(surface, color, 0.85f);
        SceneColorUtility.AddMesh(g, "BackWall", new BoxMesh { Size = new Vector3(16f, 8f, 0.1f) }, wallMat,
            new Vector3(0f, 4f, -3.6f), castShadow: false);
        foreach (var x in new[] { -6.5f, 6.5f })
            SceneColorUtility.AddMesh(g, $"SideWall_{x}", new BoxMesh { Size = new Vector3(0.1f, 8f, 12f) }, wallMat,
                new Vector3(x, 4f, 1.5f), castShadow: false);
        SceneColorUtility.AddMesh(g, "WallTrim", new BoxMesh { Size = new Vector3(16f, 0.25f, 0.06f) },
            SceneColorUtility.CreatePbrMaterial(trim, 0.4f, 0.4f),
            new Vector3(0f, 1.2f, -3.54f), castShadow: false);
    }

    private static void AddFlame(Node3D g, string name, Vector3 pos, List<OmniLight3D> flicker, float energy)
    {
        SceneColorUtility.AddMesh(g, $"{name}Flame", new SphereMesh { Radius = 0.09f, Height = 0.22f },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.78f, 0.25f), 0.1f,
                emission: new Color(1f, 0.6f, 0.12f), emissionEnergy: 3.4f, unshaded: true),
            pos, castShadow: false);
        var light = new OmniLight3D
        {
            Name = $"{name}Light",
            Position = pos + new Vector3(0f, 0.1f, 0.15f),
            LightColor = new Color(1f, 0.66f, 0.28f),
            LightEnergy = energy,
            OmniRange = 5.0f
        };
        g.AddChild(light);
        flicker.Add(light);
    }
}
