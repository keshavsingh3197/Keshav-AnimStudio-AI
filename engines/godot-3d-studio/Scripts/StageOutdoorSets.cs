using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Open-air places for story scenes: a village, a battlefield, a river ghat, a temple court, a forest ashram and the
/// Himalaya. Before these, Godot drew the glowing show stage for all of them, so a village fight looked like a TV set.
/// Each place has wide ground running to a horizon of hills or mountains (no back wall, the procedural sky shows),
/// buildings and props kept clear of the actors' strip (|x| under 2.4 in front of z -2.6), and its own night lights.
/// Characters stand at y = <see cref="FloorTop"/>, like on the indoor sets.
/// </summary>
internal static class StageOutdoorSets
{
    private const float FloorTop = 0.132f;

    /// <summary>True when the setting is one of these places and it was built into <paramref name="group"/>.</summary>
    public static bool TryBuild(Node3D group, string setting, bool isNight, bool isDawn, List<OmniLight3D> flicker)
    {
        var s = setting.ToLowerInvariant();
        if (s.Contains("village") || s.Contains("gaon") || s.Contains("farm"))
            BuildVillage(group, isNight, isDawn, flicker);
        else if (s.Contains("battle") || s.Contains("yuddh"))
            BuildBattlefield(group, isNight, flicker);
        else if (s.Contains("ghat") || s.Contains("river"))
            BuildRiverGhat(group, isNight, flicker);
        else if (s.Contains("temple") || s.Contains("mandir"))
            BuildTempleCourt(group, isNight, flicker);
        else if (s.Contains("ashram") || s.Contains("forest") || s.Contains("jungle"))
            BuildForestAshram(group, isNight, flicker);
        else if (s.Contains("himalaya") || s.Contains("mountain"))
            BuildHimalaya(group, isNight, flicker);
        else
            return false;
        return true;
    }

    /// <summary>
    /// A village square: packed-earth ground, round mud huts with thatched cone roofs, a big shade tree on a raised
    /// platform (chabutra), a stone well, haystacks, a bullock-cart wheel and a bamboo fence, with green hills behind.
    /// </summary>
    private static void BuildVillage(Node3D g, bool isNight, bool isDawn, List<OmniLight3D> flicker)
    {
        Ground(g, Surface.Plaster, new Color(0.56f, 0.42f, 0.28f));
        Hills(g, new Color(0.30f, 0.44f, 0.22f), isNight);

        var mud = SurfaceTextures.Create(Surface.Plaster, isDawn ? new Color(0.80f, 0.56f, 0.38f) : new Color(0.72f, 0.52f, 0.36f), 0.95f);
        var thatch = SurfaceTextures.Create(Surface.Fabric, new Color(0.66f, 0.52f, 0.26f), 0.95f);
        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.40f, 0.26f, 0.14f), 0.8f);
        foreach (var (x, z, r) in new[] { (-4.6f, -4.4f, 1.3f), (6.4f, -6.0f, 1.5f), (-1.2f, -7.4f, 1.2f), (8.0f, -2.6f, 1.2f) })
            Hut(g, new Vector3(x, FloorTop, z), r, mud, thatch, wood, isNight);

        // Shade tree on a round plastered platform, just behind the right actor.
        var platform = SurfaceTextures.Create(Surface.Plaster, new Color(0.86f, 0.80f, 0.70f), 0.9f);
        SceneColorUtility.AddMesh(g, "Chabutra", new CylinderMesh { TopRadius = 1.4f, BottomRadius = 1.5f, Height = 0.45f }, platform,
            new Vector3(3.8f, FloorTop + 0.22f, -4.6f));
        Tree(g, new Vector3(3.8f, FloorTop + 0.45f, -4.6f), 3.4f, 1.5f, new Color(0.22f, 0.40f, 0.16f));

        // Stone well with a wooden frame and a rope bucket.
        var stone = SurfaceTextures.Create(Surface.StoneBlock, new Color(0.62f, 0.60f, 0.56f), 0.9f);
        var well = new Vector3(-3.4f, FloorTop, -1.6f);
        SceneColorUtility.AddMesh(g, "Well", new CylinderMesh { TopRadius = 0.62f, BottomRadius = 0.66f, Height = 0.8f }, stone, well + new Vector3(0f, 0.4f, 0f));
        SceneColorUtility.AddMesh(g, "WellWater", new CylinderMesh { TopRadius = 0.5f, BottomRadius = 0.5f, Height = 0.02f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.08f, 0.14f, 0.18f), 0.05f, 0.3f), well + new Vector3(0f, 0.7f, 0f), castShadow: false);
        foreach (var side in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(g, $"WellPost_{side}", new BoxMesh { Size = new Vector3(0.1f, 1.4f, 0.1f) }, wood, well + new Vector3(side * 0.6f, 1.1f, 0f));
        SceneColorUtility.AddMesh(g, "WellBeam", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.05f, Height = 1.4f }, wood,
            well + new Vector3(0f, 1.75f, 0f), new Vector3(0f, 0f, 90f));
        SceneColorUtility.AddMesh(g, "WellBucket", new CylinderMesh { TopRadius = 0.13f, BottomRadius = 0.1f, Height = 0.2f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.50f, 0.42f), 0.4f, 0.7f), well + new Vector3(0.66f, 0.92f, 0.1f));

        // Haystacks, a cart wheel leaning on a hut and a bamboo fence along the back.
        var hay = SurfaceTextures.Create(Surface.Fabric, new Color(0.82f, 0.68f, 0.34f), 0.95f);
        foreach (var (x, z) in new[] { (-6.6f, -2.0f), (6.2f, -1.2f), (-2.6f, -5.6f) })
        {
            SceneColorUtility.AddMesh(g, $"Hay_{x}", new SphereMesh { Radius = 0.9f, Height = 1.4f }, hay, new Vector3(x, FloorTop + 0.55f, z));
            SceneColorUtility.AddMesh(g, $"HayTop_{x}", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.7f, Height = 0.7f }, hay, new Vector3(x, FloorTop + 1.35f, z));
        }
        CartWheel(g, new Vector3(-3.3f, FloorTop + 0.6f, -3.4f), 0.6f, wood);
        for (var i = 0; i < 18; i++)
        {
            var x = -9f + i * 1.05f;
            SceneColorUtility.AddMesh(g, $"FencePost_{i}", new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.05f, Height = 1.0f },
                wood, new Vector3(x, FloorTop + 0.5f, -9.2f));
        }
        foreach (var y in new[] { 0.45f, 0.85f })
            SceneColorUtility.AddMesh(g, $"FenceRail_{y}", new BoxMesh { Size = new Vector3(18.4f, 0.05f, 0.05f) }, wood, new Vector3(0f, FloorTop + y, -9.2f));

        if (isNight)
        {
            AddTorch(g, "VillageLantern_L", new Vector3(-2.7f, FloorTop, -2.4f), flicker, wood);
            AddTorch(g, "VillageLantern_R", new Vector3(4.2f, FloorTop, -2.0f), flicker, wood);
        }
    }

    /// <summary>
    /// An open battlefield: trampled dust, broken spears and dropped shields, war banners on tall poles, smoke rising
    /// from fires, boulders, and a fort wall with towers on the far ridge.
    /// </summary>
    private static void BuildBattlefield(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        Ground(g, Surface.Plaster, new Color(0.50f, 0.40f, 0.30f));
        Hills(g, new Color(0.42f, 0.36f, 0.28f), isNight);

        // Fort wall with towers along the ridge behind.
        var fortStone = SurfaceTextures.Create(Surface.StoneBlock, new Color(0.58f, 0.48f, 0.38f), 0.9f);
        SceneColorUtility.AddMesh(g, "FortWall", new BoxMesh { Size = new Vector3(22f, 3.2f, 1.0f) }, fortStone, new Vector3(0f, FloorTop + 1.6f, -15f), castShadow: false);
        for (var i = -2; i <= 2; i++)
        {
            SceneColorUtility.AddMesh(g, $"FortTower_{i}", new CylinderMesh { TopRadius = 1.0f, BottomRadius = 1.2f, Height = 4.6f }, fortStone,
                new Vector3(i * 5.2f, FloorTop + 2.3f, -14.8f), castShadow: false);
            for (var m = 0; m < 6; m++)
            {
                var a = m * MathF.Tau / 6f;
                SceneColorUtility.AddMesh(g, $"Merlon_{i}_{m}", new BoxMesh { Size = new Vector3(0.36f, 0.4f, 0.36f) }, fortStone,
                    new Vector3(i * 5.2f + MathF.Cos(a) * 0.9f, FloorTop + 4.8f, -14.8f + MathF.Sin(a) * 0.9f), castShadow: false);
            }
        }

        // Banners: saffron and deep red cloth on tall poles, leaning a little.
        var pole = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.30f, 0.20f, 0.12f), 0.8f);
        var banners = new (float X, float Z, float Lean, Color Cloth)[]
        {
            (-4.2f, -3.6f, -6f, new Color(0.95f, 0.50f, 0.10f)),
            (4.6f, -4.2f, 5f, new Color(0.62f, 0.08f, 0.08f)),
            (-7.4f, -6.8f, 3f, new Color(0.62f, 0.08f, 0.08f)),
            (8.0f, -7.6f, -4f, new Color(0.95f, 0.50f, 0.10f))
        };
        foreach (var (x, z, lean, cloth) in banners)
        {
            var b = new Node3D { Name = $"Banner_{x}", Position = new Vector3(x, FloorTop, z), RotationDegrees = new Vector3(0f, 0f, lean) };
            g.AddChild(b);
            SceneColorUtility.AddMesh(b, "Pole", new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.06f, Height = 4.4f }, pole, new Vector3(0f, 2.2f, 0f));
            SceneColorUtility.AddMesh(b, "Cloth", new BoxMesh { Size = new Vector3(1.1f, 0.8f, 0.02f) },
                SurfaceTextures.Create(Surface.Fabric, cloth, 0.85f), new Vector3(0.58f, 3.9f, 0f));
            SceneColorUtility.AddMesh(b, "Tip", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.06f, Height = 0.25f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.75f, 0.70f, 0.60f), 0.3f, 0.9f), new Vector3(0f, 4.5f, 0f));
        }

        // Debris on the ground: broken spears, round shields, boulders; kept out of the actors' strip.
        var steel = SceneColorUtility.CreatePbrMaterial(new Color(0.55f, 0.55f, 0.56f), 0.35f, 0.85f);
        var shieldWood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.45f, 0.28f, 0.14f), 0.8f);
        var spears = new (float X, float Z, float Yaw)[] { (-3.2f, -1.4f, 30f), (3.4f, -0.8f, -50f), (-5.6f, 0.6f, 80f), (5.8f, -2.6f, 15f), (-1.4f, -4.0f, -20f) };
        foreach (var (x, z, yaw) in spears)
            SceneColorUtility.AddMesh(g, $"BrokenSpear_{x}", new CylinderMesh { TopRadius = 0.025f, BottomRadius = 0.03f, Height = 1.5f }, pole,
                new Vector3(x, FloorTop + 0.04f, z), new Vector3(90f, yaw, 0f));
        foreach (var (x, z, tilt) in new[] { (-2.8f, -2.6f, 70f), (3.0f, -3.0f, 85f), (6.4f, 0.4f, 20f) })
        {
            SceneColorUtility.AddMesh(g, $"Shield_{x}", new CylinderMesh { TopRadius = 0.42f, BottomRadius = 0.42f, Height = 0.06f }, shieldWood,
                new Vector3(x, FloorTop + 0.3f, z), new Vector3(tilt, 20f, 0f));
            SceneColorUtility.AddMesh(g, $"ShieldBoss_{x}", new SphereMesh { Radius = 0.1f, Height = 0.1f }, steel,
                new Vector3(x, FloorTop + 0.34f, z + 0.03f), new Vector3(tilt, 20f, 0f));
        }
        Boulders(g, new[] { (-6.2f, -3.8f, 0.9f), (6.8f, -5.2f, 1.2f), (-9.0f, -8.0f, 1.6f), (2.0f, -9.5f, 1.1f) });

        // Smoke columns from fires on the field: a thin, leaning trail of soft grey puffs, fading as they rise.
        foreach (var (x, z) in new[] { (-6.0f, -9.0f), (5.4f, -11.0f) })
        {
            for (var p = 0; p < 6; p++)
            {
                var smoke = SceneColorUtility.CreatePbrMaterial(new Color(0.30f, 0.28f, 0.27f, 0.42f - p * 0.06f), 1f);
                smoke.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;
                SceneColorUtility.AddMesh(g, $"Smoke_{x}_{p}", new SphereMesh { Radius = 0.35f + p * 0.12f, Height = 0.6f + p * 0.2f }, smoke,
                    new Vector3(x + p * p * 0.08f, FloorTop + 0.7f + p * 0.75f, z), castShadow: false);
            }
            AddFire(g, $"FieldFire_{x}", new Vector3(x, FloorTop, z), flicker, isNight ? 3.2f : 1.4f);
        }

        if (isNight)
        {
            AddTorch(g, "CampTorch_L", new Vector3(-3.0f, FloorTop, -2.2f), flicker, pole);
            AddTorch(g, "CampTorch_R", new Vector3(3.2f, FloorTop, -2.4f), flicker, pole);
        }
    }

    /// <summary>
    /// A river ghat: broad stone steps going down behind the actors into the river, chhatri pavilions on the steps,
    /// temple spires along the far bank, moored wooden boats, and floating diyas after dark.
    /// </summary>
    private static void BuildRiverGhat(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        var sandstone = SurfaceTextures.Create(Surface.StoneBlock, new Color(0.78f, 0.62f, 0.46f), 0.9f);
        // The landing the actors stand on.
        SceneColorUtility.AddMesh(g, "GhatLanding", new BoxMesh { Size = new Vector3(30f, 0.04f, 10f) }, sandstone,
            new Vector3(0f, FloorTop - 0.02f, 2.0f), castShadow: false);
        // Steps going down from the landing's back edge to the water.
        for (var i = 0; i < 7; i++)
            SceneColorUtility.AddMesh(g, $"GhatStep_{i}", new BoxMesh { Size = new Vector3(30f, 0.22f, 0.5f) }, sandstone,
                new Vector3(0f, FloorTop - 0.11f - i * 0.22f, -3.25f - i * 0.5f), castShadow: false);

        var water = SceneColorUtility.CreatePbrMaterial(isNight ? new Color(0.05f, 0.08f, 0.16f) : new Color(0.24f, 0.40f, 0.48f), 0.08f, 0.35f);
        SceneColorUtility.AddMesh(g, "River", new BoxMesh { Size = new Vector3(80f, 0.02f, 40f) }, water,
            new Vector3(0f, FloorTop - 1.4f, -26f), castShadow: false);

        // Chhatris: domed pavilions on four pillars at the top of the steps, either side of the actors.
        foreach (var x in new[] { -5.2f, 5.4f })
        {
            for (var px = 0; px < 2; px++)
                for (var pz = 0; pz < 2; pz++)
                    SceneColorUtility.AddMesh(g, $"ChhatriPillar_{x}_{px}{pz}", new BoxMesh { Size = new Vector3(0.16f, 2.2f, 0.16f) }, sandstone,
                        new Vector3(x - 0.7f + px * 1.4f, FloorTop + 1.1f, -2.0f - pz * 1.4f));
            SceneColorUtility.AddMesh(g, $"ChhatriSlab_{x}", new BoxMesh { Size = new Vector3(1.9f, 0.16f, 1.9f) }, sandstone, new Vector3(x, FloorTop + 2.28f, -2.7f));
            SceneColorUtility.AddMesh(g, $"ChhatriDome_{x}", new SphereMesh { Radius = 0.85f, Height = 0.9f, IsHemisphere = true }, sandstone, new Vector3(x, FloorTop + 2.36f, -2.7f));
            SceneColorUtility.AddMesh(g, $"ChhatriFinial_{x}", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.08f, Height = 0.4f },
                SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.65f, 0.25f), 0.3f, 0.9f), new Vector3(x, FloorTop + 3.4f, -2.7f));
        }

        // The far bank: a line of temple spires and houses.
        var farStone = SurfaceTextures.Create(Surface.Plaster, new Color(0.86f, 0.74f, 0.58f), 0.9f);
        for (var i = -4; i <= 4; i++)
        {
            var x = i * 3.4f;
            var h = 3.0f + (i * 37 % 5 + 5) % 5 * 0.7f;
            SceneColorUtility.AddMesh(g, $"FarHouse_{i}", new BoxMesh { Size = new Vector3(2.8f, h, 2f) }, farStone, new Vector3(x, FloorTop - 1.4f + h / 2f, -40f), castShadow: false);
            if (i % 2 == 0)
                Shikhara(g, new Vector3(x, FloorTop - 1.4f + h, -40f), 1.1f, 3.2f, farStone);
            AddWindowGlow(g, new Vector3(x, FloorTop - 1.4f + h * 0.55f, -38.98f), isNight);
        }

        // Two wooden boats moored at the bottom step.
        var boatWood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.42f, 0.24f, 0.12f), 0.8f);
        foreach (var (x, yaw) in new[] { (-3.4f, 8f), (3.8f, -12f) })
        {
            SceneColorUtility.AddMesh(g, $"Boat_{x}", new CapsuleMesh { Radius = 0.45f, Height = 3.4f }, boatWood,
                new Vector3(x, FloorTop - 1.45f, -7.6f), new Vector3(0f, yaw, 90f), new Vector3(0.45f, 1f, 1f));
        }

        if (isNight)
        {
            var diya = SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.75f, 0.3f), 0.2f, emission: new Color(1f, 0.6f, 0.15f), emissionEnergy: 4f, unshaded: true);
            for (var i = 0; i < 14; i++)
                SceneColorUtility.AddMesh(g, $"FloatingDiya_{i}", new SphereMesh { Radius = 0.06f, Height = 0.08f }, diya,
                    new Vector3(-7f + i * 1.1f + (i % 3) * 0.3f, FloorTop - 1.36f, -8.5f - (i % 4) * 1.4f), castShadow: false);
            AddTorch(g, "GhatLamp_L", new Vector3(-3.0f, FloorTop, -2.3f), flicker, boatWood);
            AddTorch(g, "GhatLamp_R", new Vector3(3.2f, FloorTop, -2.3f), flicker, boatWood);
        }
    }

    /// <summary>
    /// A temple court: a paved stone courtyard, the shrine with its tall shikhara and saffron flag behind the actors,
    /// a pillared hall to each side, a hanging bell, a tulsi planter and lamp stands.
    /// </summary>
    private static void BuildTempleCourt(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        Ground(g, Surface.PavingTile, new Color(0.74f, 0.66f, 0.56f));
        Hills(g, new Color(0.34f, 0.42f, 0.26f), isNight);

        var stone = SurfaceTextures.Create(Surface.StoneBlock, new Color(0.80f, 0.66f, 0.50f), 0.9f);
        var plinthZ = -6.2f;
        // Plinth with steps, the sanctum, and its spire.
        SceneColorUtility.AddMesh(g, "TemplePlinth", new BoxMesh { Size = new Vector3(6.4f, 1.0f, 5f) }, stone, new Vector3(0f, FloorTop + 0.5f, plinthZ - 1.2f));
        for (var i = 0; i < 4; i++)
            SceneColorUtility.AddMesh(g, $"TempleStep_{i}", new BoxMesh { Size = new Vector3(2.4f, 0.25f, 0.4f) }, stone,
                new Vector3(0f, FloorTop + 0.125f + i * 0.25f, plinthZ + 1.6f - i * 0.3f));
        SceneColorUtility.AddMesh(g, "Sanctum", new BoxMesh { Size = new Vector3(4.2f, 3.2f, 3.6f) }, stone, new Vector3(0f, FloorTop + 2.6f, plinthZ - 1.4f));
        SceneColorUtility.AddMesh(g, "SanctumDoor", new BoxMesh { Size = new Vector3(1.1f, 2.0f, 0.06f) },
            SceneColorUtility.CreatePbrMaterial(isNight ? new Color(1f, 0.7f, 0.35f) : new Color(0.10f, 0.06f, 0.04f), 0.6f,
                emission: isNight ? new Color(1f, 0.55f, 0.2f) : null, emissionEnergy: isNight ? 2.2f : 0f),
            new Vector3(0f, FloorTop + 2.0f, plinthZ + 0.42f), castShadow: false);
        Shikhara(g, new Vector3(0f, FloorTop + 4.2f, plinthZ - 1.4f), 1.9f, 5.2f, stone);
        // Saffron flag on the spire's tip.
        var flagPole = new Vector3(0f, FloorTop + 9.4f, plinthZ - 1.4f);
        SceneColorUtility.AddMesh(g, "FlagPole", new CylinderMesh { TopRadius = 0.025f, BottomRadius = 0.03f, Height = 1.6f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.65f, 0.25f), 0.3f, 0.9f), flagPole + new Vector3(0f, 0.8f, 0f));
        SceneColorUtility.AddMesh(g, "Flag", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.35f, Height = 0.9f, RadialSegments = 3 },
            SurfaceTextures.Create(Surface.Fabric, new Color(0.98f, 0.52f, 0.08f), 0.85f), flagPole + new Vector3(0.45f, 1.35f, 0f), new Vector3(0f, 0f, -90f), new Vector3(1f, 1f, 0.1f));

        // Pillared halls to each side.
        foreach (var side in new[] { -1f, 1f })
        {
            var cx = side * 5.6f;
            for (var i = 0; i < 3; i++)
            {
                var pz = -1.6f - i * 1.6f;
                SceneColorUtility.AddMesh(g, $"HallPillar_{side}_{i}", new CylinderMesh { TopRadius = 0.2f, BottomRadius = 0.24f, Height = 2.8f }, stone,
                    new Vector3(cx - side * 0.9f, FloorTop + 1.4f, pz));
                SceneColorUtility.AddMesh(g, $"HallPillarCap_{side}_{i}", new BoxMesh { Size = new Vector3(0.6f, 0.2f, 0.6f) }, stone,
                    new Vector3(cx - side * 0.9f, FloorTop + 2.9f, pz));
            }
            SceneColorUtility.AddMesh(g, $"HallRoof_{side}", new BoxMesh { Size = new Vector3(3.0f, 0.3f, 5.6f) }, stone, new Vector3(cx, FloorTop + 3.15f, -3.2f));
            SceneColorUtility.AddMesh(g, $"HallBack_{side}", new BoxMesh { Size = new Vector3(0.3f, 3.0f, 5.6f) }, stone, new Vector3(cx + side * 1.3f, FloorTop + 1.5f, -3.2f));
        }

        // Bell hanging at the shrine steps, a tulsi planter, and lamp stands lit at night (dim by day).
        var brass = SceneColorUtility.CreatePbrMaterial(new Color(0.85f, 0.65f, 0.28f), 0.28f, 0.9f);
        SceneColorUtility.AddMesh(g, "BellBeam", new BoxMesh { Size = new Vector3(1.6f, 0.1f, 0.1f) }, stone, new Vector3(0f, FloorTop + 2.9f, plinthZ + 2.4f));
        foreach (var side in new[] { -1f, 1f })
            SceneColorUtility.AddMesh(g, $"BellPost_{side}", new BoxMesh { Size = new Vector3(0.12f, 2.9f, 0.12f) }, stone, new Vector3(side * 0.8f, FloorTop + 1.45f, plinthZ + 2.4f));
        SceneColorUtility.AddMesh(g, "Bell", new CylinderMesh { TopRadius = 0.09f, BottomRadius = 0.2f, Height = 0.3f }, brass, new Vector3(0f, FloorTop + 2.6f, plinthZ + 2.4f));
        SceneColorUtility.AddMesh(g, "TulsiPlanter", new BoxMesh { Size = new Vector3(0.7f, 0.8f, 0.7f) },
            SurfaceTextures.Create(Surface.Plaster, new Color(0.86f, 0.42f, 0.24f), 0.9f), new Vector3(-3.0f, FloorTop + 0.4f, -2.4f));
        SceneColorUtility.AddMesh(g, "Tulsi", new SphereMesh { Radius = 0.35f, Height = 0.5f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.18f, 0.40f, 0.14f), 0.85f), new Vector3(-3.0f, FloorTop + 1.0f, -2.4f));
        foreach (var x in new[] { -1.9f, 1.9f })
        {
            SceneColorUtility.AddMesh(g, $"LampStand_{x}", new CylinderMesh { TopRadius = 0.06f, BottomRadius = 0.18f, Height = 1.2f }, brass, new Vector3(x, FloorTop + 0.6f, plinthZ + 1.8f));
            AddFlame(g, $"LampStand_{x}", new Vector3(x, FloorTop + 1.28f, plinthZ + 1.8f), flicker, isNight ? 2.2f : 0.5f);
        }
    }

    /// <summary>
    /// A forest ashram: grass, a ring of tall trees, the sage's thatched hut, a fire pit with a low flame, a wooden
    /// bench and a line of stepping stones, with misty hills between the trunks.
    /// </summary>
    private static void BuildForestAshram(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        Ground(g, Surface.Fabric, new Color(0.30f, 0.44f, 0.20f));
        Hills(g, new Color(0.22f, 0.34f, 0.20f), isNight);

        var trunks = new (float X, float Z, float H)[]
        {
            (-4.0f, -3.4f, 5.4f), (4.6f, -3.0f, 6.0f), (-6.8f, -0.6f, 6.4f), (7.2f, -0.2f, 5.8f),
            (-2.2f, -7.6f, 6.8f), (2.8f, -8.4f, 7.2f), (-7.6f, -6.4f, 7.0f), (8.2f, -6.8f, 6.6f), (0.2f, -11.5f, 7.6f)
        };
        for (var i = 0; i < trunks.Length; i++)
        {
            var (x, z, h) = trunks[i];
            Tree(g, new Vector3(x, FloorTop, z), h, 1.4f + (i % 3) * 0.3f, new Color(0.16f + (i % 2) * 0.05f, 0.34f + (i % 3) * 0.04f, 0.14f));
        }

        var mud = SurfaceTextures.Create(Surface.Plaster, new Color(0.66f, 0.50f, 0.34f), 0.95f);
        var thatch = SurfaceTextures.Create(Surface.Fabric, new Color(0.62f, 0.50f, 0.26f), 0.95f);
        var wood = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.38f, 0.24f, 0.12f), 0.8f);
        Hut(g, new Vector3(-1.2f, FloorTop, -5.2f), 1.5f, mud, thatch, wood, isNight);

        // Fire pit: a ring of stones with a low flame, the ashram's light at night.
        var pit = new Vector3(3.0f, FloorTop, -1.8f);
        var stone = SurfaceTextures.Create(Surface.StoneBlock, new Color(0.50f, 0.48f, 0.44f), 0.9f);
        for (var i = 0; i < 9; i++)
        {
            var a = i * MathF.Tau / 9f;
            SceneColorUtility.AddMesh(g, $"PitStone_{i}", new SphereMesh { Radius = 0.14f, Height = 0.2f }, stone, pit + new Vector3(MathF.Cos(a) * 0.5f, 0.08f, MathF.Sin(a) * 0.5f));
        }
        AddFire(g, "Havan", pit, flicker, isNight ? 2.8f : 1.0f);

        SceneColorUtility.AddMesh(g, "Bench", new BoxMesh { Size = new Vector3(1.6f, 0.1f, 0.45f) }, wood, new Vector3(-3.4f, FloorTop + 0.45f, -2.0f), new Vector3(0f, 20f, 0f));
        foreach (var dx in new[] { -0.65f, 0.65f })
            SceneColorUtility.AddMesh(g, $"BenchLeg_{dx}", new BoxMesh { Size = new Vector3(0.1f, 0.45f, 0.4f) }, wood,
                new Vector3(-3.4f + dx * 0.94f, FloorTop + 0.22f, -2.0f - dx * 0.34f), new Vector3(0f, 20f, 0f));
        for (var i = 0; i < 5; i++)
            SceneColorUtility.AddMesh(g, $"SteppingStone_{i}", new CylinderMesh { TopRadius = 0.28f, BottomRadius = 0.3f, Height = 0.05f }, stone,
                new Vector3(-1.2f + (i % 2) * 0.25f, FloorTop + 0.02f, -2.8f - i * 0.5f), castShadow: false);
    }

    /// <summary>Snow-covered ground before white-capped peaks, with rocks, a stone cairn and strings of prayer flags.</summary>
    private static void BuildHimalaya(Node3D g, bool isNight, List<OmniLight3D> flicker)
    {
        Ground(g, Surface.Plaster, new Color(0.88f, 0.90f, 0.94f));
        var rock = SceneColorUtility.CreatePbrMaterial(new Color(0.40f, 0.40f, 0.44f), 0.95f);
        var snow = SceneColorUtility.CreatePbrMaterial(new Color(0.95f, 0.96f, 1.0f), 0.7f);
        var peaks = new (float X, float Z, float R, float H)[] { (-14f, -34f, 10f, 18f), (2f, -42f, 13f, 24f), (18f, -36f, 10f, 16f), (-28f, -40f, 12f, 14f), (32f, -44f, 12f, 15f) };
        foreach (var (x, z, r, h) in peaks)
        {
            SceneColorUtility.AddMesh(g, $"Peak_{x}", new CylinderMesh { TopRadius = 0f, BottomRadius = r, Height = h, RadialSegments = 7 }, rock,
                new Vector3(x, FloorTop + h / 2f - 0.5f, z), castShadow: false);
            SceneColorUtility.AddMesh(g, $"PeakSnow_{x}", new CylinderMesh { TopRadius = 0f, BottomRadius = r * 0.42f, Height = h * 0.42f, RadialSegments = 7 }, snow,
                new Vector3(x, FloorTop + h - 0.5f - h * 0.21f + 0.05f, z), castShadow: false);
        }
        Boulders(g, new[] { (-4.6f, -3.2f, 0.8f), (5.2f, -4.4f, 1.1f), (-7.4f, -7.8f, 1.5f), (3.0f, -9.0f, 0.9f) });

        // Stone cairn and prayer flags strung between two poles behind the actors.
        for (var i = 0; i < 4; i++)
            SceneColorUtility.AddMesh(g, $"Cairn_{i}", new SphereMesh { Radius = 0.32f - i * 0.06f, Height = 0.32f - i * 0.05f }, rock, new Vector3(3.6f, FloorTop + 0.14f + i * 0.24f, -2.6f));
        var flagColors = new[] { new Color(0.15f, 0.35f, 0.85f), new Color(0.95f, 0.95f, 0.95f), new Color(0.85f, 0.15f, 0.12f), new Color(0.15f, 0.6f, 0.25f), new Color(0.98f, 0.82f, 0.12f) };
        var poleMat = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.36f, 0.24f, 0.14f), 0.8f);
        var a = new Vector3(-4.8f, FloorTop + 3.2f, -4.0f);
        var b = new Vector3(4.8f, FloorTop + 2.8f, -4.6f);
        foreach (var p in new[] { a, b })
            SceneColorUtility.AddMesh(g, $"FlagPole_{p.X}", new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.05f, Height = p.Y - FloorTop }, poleMat,
                new Vector3(p.X, FloorTop + (p.Y - FloorTop) / 2f, p.Z));
        const int flags = 22;
        for (var i = 1; i < flags; i++)
        {
            var t = i / (float)flags;
            var pos = a.Lerp(b, t) - new Vector3(0f, MathF.Sin(t * MathF.PI) * 0.8f, 0f);
            SceneColorUtility.AddMesh(g, $"PrayerFlag_{i}", new BoxMesh { Size = new Vector3(0.28f, 0.34f, 0.01f) },
                SurfaceTextures.Create(Surface.Fabric, flagColors[i % flagColors.Length], 0.85f), pos - new Vector3(0f, 0.18f, 0f), castShadow: false);
        }
        if (isNight)
            AddFire(g, "CampFire", new Vector3(-3.4f, FloorTop, -1.6f), flicker, 2.8f);
    }

    // ---- shared pieces ----

    /// <summary>Wide ground plane running back to the horizon.</summary>
    private static void Ground(Node3D g, Surface surface, Color color) =>
        SceneColorUtility.AddMesh(g, "OutdoorGround", new BoxMesh { Size = new Vector3(120f, 0.04f, 90f) },
            SurfaceTextures.Create(surface, color, 0.95f), new Vector3(0f, FloorTop - 0.02f, -30f), castShadow: false);

    /// <summary>A ring of low, overlapping hills on the horizon so the ground never ends in a hard edge.</summary>
    private static void Hills(Node3D g, Color color, bool isNight)
    {
        var mat = SceneColorUtility.CreatePbrMaterial(isNight ? color.Darkened(0.6f) : color, 0.95f);
        for (var i = -5; i <= 5; i++)
        {
            var w = 9f + (i * 53 % 7 + 7) % 7;
            var h = 3.5f + (i * 31 % 5 + 5) % 5 * 0.9f;
            SceneColorUtility.AddMesh(g, $"Hill_{i}", new SphereMesh { Radius = w, Height = h * 2f }, mat,
                new Vector3(i * 9.5f, FloorTop - 0.3f, -46f - (i % 2) * 6f), scale: new Vector3(1f, 1f, 0.5f), castShadow: false);
        }
    }

    /// <summary>A round mud hut with a thatched cone roof, a dark doorway facing the camera and a lit doorway at night.</summary>
    private static void Hut(Node3D g, Vector3 bottom, float radius, Material mud, Material thatch, Material wood, bool isNight)
    {
        var name = $"Hut_{bottom.X}_{bottom.Z}";
        const float wallH = 1.9f;
        SceneColorUtility.AddMesh(g, name, new CylinderMesh { TopRadius = radius, BottomRadius = radius * 1.04f, Height = wallH }, mud, bottom + new Vector3(0f, wallH / 2f, 0f));
        SceneColorUtility.AddMesh(g, name + "Roof", new CylinderMesh { TopRadius = 0.05f, BottomRadius = radius * 1.35f, Height = radius * 1.3f }, thatch,
            bottom + new Vector3(0f, wallH + radius * 0.6f, 0f));
        SceneColorUtility.AddMesh(g, name + "Door", new BoxMesh { Size = new Vector3(0.7f, 1.3f, 0.1f) },
            SceneColorUtility.CreatePbrMaterial(isNight ? new Color(1f, 0.66f, 0.3f) : new Color(0.08f, 0.05f, 0.03f), 0.8f,
                emission: isNight ? new Color(1f, 0.55f, 0.2f) : null, emissionEnergy: isNight ? 1.8f : 0f),
            bottom + new Vector3(0f, 0.65f, radius * 1.0f), castShadow: false);
        SceneColorUtility.AddMesh(g, name + "Lintel", new BoxMesh { Size = new Vector3(0.9f, 0.08f, 0.14f) }, wood, bottom + new Vector3(0f, 1.34f, radius * 1.0f));
    }

    /// <summary>A tree: a slightly tapering trunk and a clump of three leafy spheres.</summary>
    private static void Tree(Node3D g, Vector3 bottom, float height, float canopy, Color leaf)
    {
        var name = $"Tree_{bottom.X}_{bottom.Z}";
        var bark = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.34f, 0.24f, 0.16f), 0.95f);
        var leaves = SceneColorUtility.CreatePbrMaterial(leaf, 0.85f);
        SceneColorUtility.AddMesh(g, name, new CylinderMesh { TopRadius = 0.14f, BottomRadius = 0.26f, Height = height }, bark, bottom + new Vector3(0f, height / 2f, 0f));
        SceneColorUtility.AddMesh(g, name + "Crown", new SphereMesh { Radius = canopy, Height = canopy * 1.6f }, leaves, bottom + new Vector3(0f, height + canopy * 0.2f, 0f));
        SceneColorUtility.AddMesh(g, name + "CrownL", new SphereMesh { Radius = canopy * 0.75f, Height = canopy * 1.2f }, leaves, bottom + new Vector3(-canopy * 0.8f, height - canopy * 0.2f, 0.2f));
        SceneColorUtility.AddMesh(g, name + "CrownR", new SphereMesh { Radius = canopy * 0.7f, Height = canopy * 1.1f }, leaves, bottom + new Vector3(canopy * 0.8f, height - canopy * 0.1f, -0.2f));
    }

    /// <summary>A temple spire: stacked, narrowing tiers topped with a ribbed amalaka disc and a golden finial.</summary>
    private static void Shikhara(Node3D g, Vector3 bottom, float baseHalf, float height, Material stone)
    {
        var name = $"Shikhara_{bottom.X}_{bottom.Z}";
        const int tiers = 6;
        var tierH = height / tiers;
        for (var i = 0; i < tiers; i++)
        {
            var w = baseHalf * 2f * (1f - i * 0.13f);
            SceneColorUtility.AddMesh(g, $"{name}_{i}", new BoxMesh { Size = new Vector3(w, tierH * 0.92f, w) }, stone,
                bottom + new Vector3(0f, tierH * (i + 0.5f), 0f), castShadow: false);
        }
        var top = bottom + new Vector3(0f, height, 0f);
        SceneColorUtility.AddMesh(g, name + "Amalaka", new CylinderMesh { TopRadius = baseHalf * 0.45f, BottomRadius = baseHalf * 0.45f, Height = 0.25f, RadialSegments = 16 }, stone,
            top + new Vector3(0f, 0.12f, 0f), castShadow: false);
        SceneColorUtility.AddMesh(g, name + "Kalash", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.16f, Height = 0.6f },
            SceneColorUtility.CreatePbrMaterial(new Color(0.88f, 0.68f, 0.26f), 0.3f, 0.9f), top + new Vector3(0f, 0.55f, 0f), castShadow: false);
    }

    private static void CartWheel(Node3D g, Vector3 center, float radius, Material wood)
    {
        var w = new Node3D { Name = "CartWheel", Position = center, RotationDegrees = new Vector3(0f, 25f, 8f) };
        g.AddChild(w);
        SceneColorUtility.AddMesh(w, "Rim", new TorusMesh { InnerRadius = radius - 0.07f, OuterRadius = radius }, wood, Vector3.Zero, new Vector3(90f, 0f, 0f));
        SceneColorUtility.AddMesh(w, "Hub", new CylinderMesh { TopRadius = 0.1f, BottomRadius = 0.1f, Height = 0.16f }, wood, Vector3.Zero, new Vector3(90f, 0f, 0f));
        for (var i = 0; i < 6; i++)
            SceneColorUtility.AddMesh(w, $"Spoke_{i}", new BoxMesh { Size = new Vector3(0.04f, radius * 2f - 0.1f, 0.04f) }, wood, Vector3.Zero, new Vector3(0f, 0f, i * 30f));
    }

    private static void Boulders(Node3D g, (float X, float Z, float R)[] rocks)
    {
        var rock = SceneColorUtility.CreatePbrMaterial(new Color(0.46f, 0.43f, 0.40f), 0.95f);
        foreach (var (x, z, r) in rocks)
            SceneColorUtility.AddMesh(g, $"Boulder_{x}_{z}", new SphereMesh { Radius = r, Height = r * 1.3f, RadialSegments = 9, Rings = 5 }, rock,
                new Vector3(x, FloorTop + r * 0.35f, z), new Vector3(0f, x * 17f, 0f), new Vector3(1.2f, 1f, 1f));
    }

    private static void AddWindowGlow(Node3D g, Vector3 pos, bool isNight)
    {
        if (!isNight)
            return;
        SceneColorUtility.AddMesh(g, $"FarWindow_{pos.X}", new BoxMesh { Size = new Vector3(0.5f, 0.6f, 0.02f) },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.8f, 0.45f), 0.5f, emission: new Color(1f, 0.7f, 0.35f), emissionEnergy: 2.5f, unshaded: true),
            pos, castShadow: false);
    }

    /// <summary>A standing torch: a pole with a flame and a flickering warm light.</summary>
    private static void AddTorch(Node3D g, string name, Vector3 bottom, List<OmniLight3D> flicker, Material pole)
    {
        SceneColorUtility.AddMesh(g, name + "Pole", new CylinderMesh { TopRadius = 0.04f, BottomRadius = 0.05f, Height = 1.9f }, pole, bottom + new Vector3(0f, 0.95f, 0f));
        AddFlame(g, name, bottom + new Vector3(0f, 2.0f, 0f), flicker, 2.4f);
    }

    /// <summary>A ground fire: crossed logs and a tall flame.</summary>
    private static void AddFire(Node3D g, string name, Vector3 bottom, List<OmniLight3D> flicker, float energy)
    {
        var log = SurfaceTextures.Create(Surface.WoodPlank, new Color(0.22f, 0.14f, 0.08f), 0.95f);
        foreach (var yaw in new[] { 0f, 60f, 120f })
            SceneColorUtility.AddMesh(g, $"{name}Log_{yaw}", new CylinderMesh { TopRadius = 0.05f, BottomRadius = 0.05f, Height = 0.7f }, log,
                bottom + new Vector3(0f, 0.06f, 0f), new Vector3(90f, yaw, 0f));
        SceneColorUtility.AddMesh(g, name + "Flame", new CylinderMesh { TopRadius = 0f, BottomRadius = 0.2f, Height = 0.6f },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.7f, 0.2f), 0.1f, emission: new Color(1f, 0.5f, 0.1f), emissionEnergy: 3.6f, unshaded: true),
            bottom + new Vector3(0f, 0.36f, 0f), castShadow: false);
        var light = new OmniLight3D { Name = name + "Light", Position = bottom + new Vector3(0f, 0.7f, 0.2f), LightColor = new Color(1f, 0.6f, 0.25f), LightEnergy = energy, OmniRange = 6f };
        g.AddChild(light);
        flicker.Add(light);
    }

    private static void AddFlame(Node3D g, string name, Vector3 pos, List<OmniLight3D> flicker, float energy)
    {
        SceneColorUtility.AddMesh(g, $"{name}Flame", new SphereMesh { Radius = 0.09f, Height = 0.22f },
            SceneColorUtility.CreatePbrMaterial(new Color(1f, 0.78f, 0.25f), 0.1f, emission: new Color(1f, 0.6f, 0.12f), emissionEnergy: 3.4f, unshaded: true),
            pos, castShadow: false);
        var light = new OmniLight3D { Name = $"{name}Light", Position = pos + new Vector3(0f, 0.1f, 0.15f), LightColor = new Color(1f, 0.66f, 0.28f), LightEnergy = energy, OmniRange = 5.0f };
        g.AddChild(light);
        flicker.Add(light);
    }
}
