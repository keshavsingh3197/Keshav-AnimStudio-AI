using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Full sets for scene settings that need a real place instead of the glowing show stage: a bedroom, a palace court
/// and a gate. Each set brings its own floor, back wall and lights, so the stage centrepiece is hidden while it shows.
/// Characters stand at y = 0.13 (the dais top), so every set floor sits at that height.
/// </summary>
internal static class StageSetDressing
{
    private const float FloorTop = 0.132f;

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
        if (s.Contains("gate") || s.Contains("doorway"))
        {
            BuildGate(group, isNight, isDawn, flickerLights);
            return true;
        }
        return false;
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
