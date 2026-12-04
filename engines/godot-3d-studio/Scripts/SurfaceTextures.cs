using Godot;

namespace AnimStudio.Godot3D;

/// <summary>Real-world surface types for set materials.</summary>
internal enum Surface
{
    Plaster,
    Brick,
    StoneBlock,
    PavingTile,
    FloorTile,
    WoodPlank,
    Fabric,
    Marble,
    Hair,
    Skin
}

/// <summary>
/// Procedural PBR surfaces (plaster, brick, stone, tiles, wood, fabric, marble) so sets read as real places instead of
/// flat-coloured boxes. Each texture is generated once per process from a fixed seed, so every render chunk produces
/// identical pixels; nothing is downloaded or shipped as an asset. The albedo is a near-white detail map multiplied by
/// the material's tint, and materials use world-space triplanar mapping, so a box of any size gets the same real-world
/// texel density without UVs.
/// </summary>
internal static class SurfaceTextures
{
    private const int Size = 512;

    private sealed record Generated(ImageTexture Albedo, ImageTexture Normal, float MetersPerTile, float NormalScale);

    private static readonly Dictionary<Surface, Generated> Cache = [];

    /// <param name="worldSpace">
    /// True for the fixed set (texture stays put in the world); false for anything that moves, such as a character's
    /// skin or hair, so the texture travels with the mesh instead of swimming across it.
    /// </param>
    public static StandardMaterial3D Create(Surface surface, Color tint, float roughness, float metallic = 0.02f, bool worldSpace = true)
    {
        var tex = Get(surface);
        var mat = SceneColorUtility.CreatePbrMaterial(tint, roughness, metallic);
        mat.AlbedoTexture = tex.Albedo;
        mat.NormalEnabled = true;
        mat.NormalTexture = tex.Normal;
        mat.NormalScale = tex.NormalScale;
        mat.Uv1Triplanar = true;
        mat.Uv1WorldTriplanar = worldSpace;
        mat.Uv1TriplanarSharpness = 6f;
        var repeat = 1f / tex.MetersPerTile;
        mat.Uv1Scale = new Vector3(repeat, repeat, repeat);
        mat.TextureFilter = BaseMaterial3D.TextureFilterEnum.LinearWithMipmapsAnisotropic;
        return mat;
    }

    private static Generated Get(Surface surface)
    {
        if (Cache.TryGetValue(surface, out var cached))
            return cached;

        // Real-world size of one texture tile, and how strongly its relief shows.
        (Func<float, float, (float, float)> Pattern, float MetersPerTile, float NormalScale) spec = surface switch
        {
            Surface.Brick => (Brick, 1.0f, 1.0f),
            Surface.StoneBlock => (StoneBlock, 2.4f, 1.0f),
            Surface.PavingTile => (PavingTile, 2.0f, 0.9f),
            Surface.FloorTile => (FloorTile, 2.4f, 0.5f),
            Surface.WoodPlank => (WoodPlank, 1.8f, 0.7f),
            Surface.Fabric => (Fabric, 0.25f, 0.6f),
            Surface.Marble => (Marble, 2.4f, 0.4f),
            Surface.Hair => (Hair, 0.16f, 0.9f),
            Surface.Skin => (Skin, 0.3f, 0.22f),
            _ => (Plaster, 2.0f, 0.6f)
        };

        var albedo = new float[Size * Size];
        var height = new float[Size * Size];
        Fill(albedo, height, spec.Pattern);
        var result = new Generated(
            ToAlbedoTexture(albedo), ToNormalTexture(height, HeightToSlope), spec.MetersPerTile, spec.NormalScale);
        Cache[surface] = result;
        return result;
    }

    // ---- Patterns. Each takes tile coordinates u, v in [0, 1) and returns (albedo luminance, height), both 0..1.
    // Every pattern tiles seamlessly because the cell counts and noise periods divide the tile evenly.

    private static (float, float) Plaster(float u, float v)
    {
        var fine = Fbm(u, v, 32, 3, 11);
        var blotch = Fbm(u, v, 4, 3, 12);
        var albedo = 0.86f + 0.08f * blotch + 0.05f * fine;
        return (albedo, 0.55f * fine + 0.45f * Fbm(u, v, 64, 2, 13));
    }

    private static (float, float) Brick(float u, float v) =>
        Masonry(u, v, rows: 16, cols: 4, stagger: true, mortar: 0.012f, bevel: 0.01f,
            brickTone: 0.70f, toneSpread: 0.22f, mortarTone: 0.98f, grit: 0.12f, seed: 21);

    private static (float, float) StoneBlock(float u, float v) =>
        Masonry(u, v, rows: 4, cols: 2, stagger: true, mortar: 0.008f, bevel: 0.02f,
            brickTone: 0.82f, toneSpread: 0.14f, mortarTone: 0.62f, grit: 0.22f, seed: 31);

    private static (float, float) PavingTile(float u, float v) =>
        Masonry(u, v, rows: 4, cols: 4, stagger: false, mortar: 0.006f, bevel: 0.012f,
            brickTone: 0.84f, toneSpread: 0.14f, mortarTone: 0.55f, grit: 0.18f, seed: 41);

    private static (float, float) FloorTile(float u, float v) =>
        Masonry(u, v, rows: 4, cols: 4, stagger: false, mortar: 0.003f, bevel: 0.004f,
            brickTone: 0.93f, toneSpread: 0.05f, mortarTone: 0.70f, grit: 0.04f, seed: 51);

    private static (float, float) WoodPlank(float u, float v)
    {
        // Planks run along v; each has its own tone, grain phase and a butt joint at a random height.
        const int planks = 6;
        var p = (int)(u * planks);
        var fu = u * planks - p;
        var joint = Hash(p, 0, 61);
        var segment = v + joint >= 1f ? 1 : 0;
        var fv = Frac(v + joint);
        var tone = 0.72f + 0.2f * Hash(p, segment, 62);
        // A few long, gently wavy grain lines per plank; busier grain shimmers at a distance.
        var warp = Fbm(u, v, 4, 2, 63) * 1.4f;
        var grain = 0.5f + 0.5f * MathF.Sin((fu * 4f + warp + Hash(p, segment, 64) * 20f) * MathF.Tau);
        var albedo = tone * (0.90f + 0.10f * grain) * (0.94f + 0.06f * Fbm(u, v, 32, 2, 65));
        var gap = MathF.Min(Edge(fu, 0.02f, 0.02f), Edge(fv, 0.004f, 0.006f));
        return (Mix(0.35f, albedo, gap), (0.25f * grain + 0.75f) * gap);
    }

    /// <summary>Combed strands: fine streaks along one direction with slow clumping across them.</summary>
    private static (float, float) Hair(float u, float v)
    {
        var strands = Fbm(u, 0.37f, 128, 2, 91);
        var clumps = Fbm(u, 0.71f, 16, 2, 92);
        var along = Fbm(u, v, 8, 2, 93);
        var h = 0.6f * strands + 0.4f * clumps;
        return (0.62f + 0.3f * h + 0.08f * along, h);
    }

    /// <summary>Skin: fine pores and faint blotches; subtle, so faces read as skin rather than plastic.</summary>
    private static (float, float) Skin(float u, float v)
    {
        var pores = Fbm(u, v, 128, 2, 101);
        var blotch = Fbm(u, v, 8, 3, 102);
        return (0.92f + 0.08f * blotch, pores);
    }

    private static (float, float) Fabric(float u, float v)
    {
        const int threads = 48;
        var warpThread = 0.5f + 0.5f * MathF.Sin(u * threads * MathF.Tau);
        var weftThread = 0.5f + 0.5f * MathF.Sin(v * threads * MathF.Tau);
        var over = ((int)(u * threads * 2) + (int)(v * threads * 2)) % 2 == 0;
        var weave = over ? warpThread : weftThread;
        var albedo = 0.80f + 0.16f * weave + 0.04f * Fbm(u, v, 16, 2, 71);
        return (albedo, weave);
    }

    private static (float, float) Marble(float u, float v)
    {
        const int slabs = 2;
        var su = (int)(u * slabs);
        var sv = (int)(v * slabs);
        var fu = u * slabs - su;
        var fv = v * slabs - sv;
        var turb = Fbm(u, v, 4, 3, 81 + su + sv * 2);
        var vein = MathF.Abs(MathF.Sin((fu * 1.3f + fv * 0.7f + turb * 1.6f) * MathF.PI * 2f));
        var cloud = Fbm(u, v, 8, 3, 83);
        var albedo = 0.90f - 0.22f * MathF.Pow(1f - vein, 14f) - 0.08f * cloud - 0.05f * Hash(su, sv, 82);
        var grout = MathF.Min(Edge(fu, 0.003f, 0.004f), Edge(fv, 0.003f, 0.004f));
        return (Mix(0.65f, albedo, grout), grout);
    }

    /// <summary>Bricks, blocks or tiles in a grid with mortar joints, per-unit tone and surface grit.</summary>
    private static (float, float) Masonry(
        float u, float v, int rows, int cols, bool stagger, float mortar, float bevel,
        float brickTone, float toneSpread, float mortarTone, float grit, int seed)
    {
        var row = (int)(v * rows);
        var shifted = u + (stagger && row % 2 == 1 ? 0.5f / cols : 0f);
        var col = (int)(Frac(shifted) * cols);
        var fu = Frac(shifted) * cols - col;
        var fv = v * rows - row;

        // Joint distance in tile units, roughened with noise so edges look chipped rather than ruled.
        var chip = (Fbm(u, v, 32, 2, seed) - 0.5f) * mortar * 1.2f;
        var du = MathF.Min(fu, 1f - fu) / cols;
        var dv = MathF.Min(fv, 1f - fv) / rows;
        var face = Smooth(mortar, mortar + bevel, MathF.Min(du, dv) + chip);

        var unit = Hash(col, row, seed + 1);
        var noise = Fbm(u, v, 64, 3, seed + 2);
        var tone = brickTone + toneSpread * (unit - 0.5f) + grit * (noise - 0.5f);
        var albedo = Mix(mortarTone + 0.08f * (noise - 0.5f), tone, face);
        var surface = 0.8f + 0.2f * Fbm(u, v, 16, 3, seed + 3);
        return (Math.Clamp(albedo, 0f, 1f), face * surface);
    }

    // ---- Texture assembly.

    /// <summary>Height-to-normal slope in pixel units; per-surface strength is the material's NormalScale.</summary>
    private const float HeightToSlope = 3.0f;

    private static void Fill(float[] albedo, float[] height, Func<float, float, (float, float)> pattern)
    {
        // Patterns are pure functions of (u, v), so rows can be filled in parallel without changing the output.
        Parallel.For(0, Size, y =>
        {
            var v = (y + 0.5f) / Size;
            for (var x = 0; x < Size; x++)
            {
                var (a, h) = pattern((x + 0.5f) / Size, v);
                albedo[y * Size + x] = a;
                height[y * Size + x] = h;
            }
        });
    }

    private static ImageTexture ToAlbedoTexture(float[] albedo)
    {
        var bytes = new byte[Size * Size * 3];
        for (var i = 0; i < albedo.Length; i++)
        {
            var b = (byte)Math.Clamp((int)(albedo[i] * 255f + 0.5f), 0, 255);
            bytes[i * 3] = b;
            bytes[i * 3 + 1] = b;
            bytes[i * 3 + 2] = b;
        }
        return ToTexture(bytes);
    }

    /// <summary>Tangent-space normal map (OpenGL convention, green = up) from a height field, wrapping at the edges.</summary>
    private static ImageTexture ToNormalTexture(float[] height, float strength)
    {
        var bytes = new byte[Size * Size * 3];
        for (var y = 0; y < Size; y++)
        {
            var up = (y + Size - 1) % Size;
            var down = (y + 1) % Size;
            for (var x = 0; x < Size; x++)
            {
                var left = (x + Size - 1) % Size;
                var right = (x + 1) % Size;
                var dx = (height[y * Size + right] - height[y * Size + left]) * strength;
                var dy = (height[down * Size + x] - height[up * Size + x]) * strength;
                var n = new Vector3(-dx, dy, 1f).Normalized();
                var i = (y * Size + x) * 3;
                bytes[i] = (byte)((n.X * 0.5f + 0.5f) * 255f);
                bytes[i + 1] = (byte)((n.Y * 0.5f + 0.5f) * 255f);
                bytes[i + 2] = (byte)((n.Z * 0.5f + 0.5f) * 255f);
            }
        }
        return ToTexture(bytes);
    }

    private static ImageTexture ToTexture(byte[] rgb)
    {
        var image = Image.CreateFromData(Size, Size, false, Image.Format.Rgb8, rgb);
        image.GenerateMipmaps();
        return ImageTexture.CreateFromImage(image);
    }

    // ---- Tileable noise.

    /// <summary>Fractal value noise that tiles over [0, 1): the base period and each octave's period divide the tile.</summary>
    private static float Fbm(float u, float v, int period, int octaves, int seed)
    {
        var sum = 0f;
        var amp = 0.5f;
        var norm = 0f;
        for (var o = 0; o < octaves; o++)
        {
            sum += amp * ValueNoise(u * period, v * period, period, seed + o * 97);
            norm += amp;
            amp *= 0.5f;
            period *= 2;
        }
        return sum / norm;
    }

    private static float ValueNoise(float x, float y, int period, int seed)
    {
        var x0 = (int)MathF.Floor(x);
        var y0 = (int)MathF.Floor(y);
        var tx = Fade(x - x0);
        var ty = Fade(y - y0);
        int Wrap(int i) => ((i % period) + period) % period;
        var a = Hash(Wrap(x0), Wrap(y0), seed);
        var b = Hash(Wrap(x0 + 1), Wrap(y0), seed);
        var c = Hash(Wrap(x0), Wrap(y0 + 1), seed);
        var d = Hash(Wrap(x0 + 1), Wrap(y0 + 1), seed);
        return Mix(Mix(a, b, tx), Mix(c, d, tx), ty);
    }

    private static float Hash(int x, int y, int seed)
    {
        unchecked
        {
            var h = (uint)(x * 374761393 + y * 668265263 + seed * 1442695041);
            h = (h ^ (h >> 13)) * 1274126177u;
            h ^= h >> 16;
            return (h & 0xFFFFFF) / (float)0x1000000;
        }
    }

    private static float Edge(float f, float width, float soft) =>
        Smooth(width, width + soft, MathF.Min(f, 1f - f));

    private static float Smooth(float edge0, float edge1, float x)
    {
        var t = Math.Clamp((x - edge0) / (edge1 - edge0), 0f, 1f);
        return t * t * (3f - 2f * t);
    }

    private static float Fade(float t) => t * t * (3f - 2f * t);
    private static float Mix(float a, float b, float t) => a + (b - a) * t;
    private static float Frac(float x) => x - MathF.Floor(x);
}
