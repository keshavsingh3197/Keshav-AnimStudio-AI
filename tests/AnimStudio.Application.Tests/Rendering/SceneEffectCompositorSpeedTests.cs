using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

/// <summary>
/// The compositor's fast grade (row tables, row bands on all cores) must draw exactly what the plain per-pixel grade
/// drew: the same frame on one thread and on many, and the same colours as the original formula.
/// </summary>
public sealed class SceneEffectCompositorSpeedTests
{
    private const int W = 360;
    private const int H = 640;

    private static byte[] Noise(int seed)
    {
        var f = new byte[W * H * 4];
        new Random(seed).NextBytes(f);
        return f;
    }

    public static TheoryData<SceneEffect[]> Mixes => new()
    {
        new[] { SceneEffect.Rain, SceneEffect.Lightning },
        new[] { SceneEffect.Fog, SceneEffect.Smoke, SceneEffect.Flood },
        new[] { SceneEffect.Dust, SceneEffect.Embers, SceneEffect.Snow },
        new[] { SceneEffect.Rain, SceneEffect.Fog, SceneEffect.Smoke, SceneEffect.Flood, SceneEffect.Snow, SceneEffect.Dust, SceneEffect.Embers },
    };

    [Theory]
    [MemberData(nameof(Mixes))]
    public void Parallel_bands_draw_the_same_frame_as_one_thread(SceneEffect[] effects)
    {
        // Flashes and an impact too, so the flash and shake paths run.
        var timeline = new SceneEffectTimeline([new SceneEffectWindow(0, 10, effects, 1)], [1.0], [new SceneImpact(1.0, 1.0)]);
        foreach (var t in new[] { 0.5, 1.02, 1.2, 3.7 })
        {
            var array = Noise(7);
            var span = (byte[])array.Clone();
            SceneEffectCompositor.For(timeline, W, H)!.Apply(array, t);
            SceneEffectCompositor.For(timeline, W, H)!.Apply(span.AsSpan(), t);
            Assert.True(array.AsSpan().SequenceEqual(span), $"frames differ at t={t}");
        }
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public void Grade_matches_the_original_per_pixel_formula(bool flash, bool smokeAndWater)
    {
        // Fog, smoke and flood draw no particles, so the whole frame is the grade. Fog alone takes the row-table path
        // on every row; smoke and water take the per-pixel path.
        SceneEffect[] effects = smokeAndWater ? [SceneEffect.Fog, SceneEffect.Smoke, SceneEffect.Flood] : [SceneEffect.Fog];
        var timeline = new SceneEffectTimeline([new SceneEffectWindow(0, 10, effects, 1)], flash ? [2.0] : [], []);
        const double t = 2.01;
        var frame = Noise(11);
        var expected = (byte[])frame.Clone();
        OriginalGrade(expected, t, timeline);
        SceneEffectCompositor.For(timeline, W, H)!.Apply(frame, t);

        var worst = 0;
        for (var i = 0; i < frame.Length; i++) worst = Math.Max(worst, Math.Abs(frame[i] - expected[i]));
        Assert.True(worst <= 1, $"a channel moved by {worst}");
    }

    /// <summary>The grade as it was first written, one pixel at a time (rain, fog, dust, smoke, flood, flash).</summary>
    private static void OriginalGrade(byte[] rgba, double t, SceneEffectTimeline tl)
    {
        var rain = tl.Strength(SceneEffect.Rain, t);
        var dust = tl.Strength(SceneEffect.Dust, t);
        var smoke = tl.Strength(SceneEffect.Smoke, t);
        var fog = tl.Strength(SceneEffect.Fog, t);
        var flood = tl.Strength(SceneEffect.Flood, t);
        var flashK = 0.72 * tl.FlashAt(t);
        var scale = Math.Max(0.25, W / 1080.0);
        var darken = 1.0 - 0.18 * rain;
        var edge = 3.0 * scale;
        for (var y = 0; y < H; y++)
        {
            var yn = y / (double)(H - 1);
            var fogMix = 0.30 * fog * (0.55 + 0.45 * yn);
            var dustMix = dust * (0.10 + 0.22 * yn);
            var smokeRow = smoke * 0.45 * Math.Pow(yn, 1.6);
            for (var x = 0; x < W; x++)
            {
                var wave = 0.65 + 0.35 * Math.Sin(x * 0.011 / scale + t * 0.7) * Math.Sin(x * 0.0043 / scale - t * 0.33);
                var top = H * (1.0 - 0.17 * flood) + Math.Sin(x * 0.020 / scale + t * 2.4) * H * 0.006 + Math.Sin(x * 0.057 / scale - t * 1.7) * H * 0.003;
                var o = (y * W + x) * 4;
                double r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
                if (rain > 0)
                {
                    r = r * darken + 150 * 0.07 * rain;
                    g = g * darken + 168 * 0.07 * rain;
                    b = b * darken + 200 * 0.07 * rain;
                }
                if (fogMix > 0) Mix(ref r, ref g, ref b, 202, 208, 214, fogMix);
                if (dustMix > 0) Mix(ref r, ref g, ref b, 196, 160, 112, dustMix);
                if (smokeRow > 0) Mix(ref r, ref g, ref b, 92, 89, 86, smokeRow * wave);
                if (flood > 0 && y >= top)
                {
                    var depth = y - top;
                    if (depth < edge) Mix(ref r, ref g, ref b, 196, 228, 236, 0.55 * flood);
                    else Mix(ref r, ref g, ref b, 38, 92, 118, Math.Min(0.72, 0.5 + depth / H) * flood);
                }
                if (flashK > 0) Mix(ref r, ref g, ref b, 235, 242, 255, flashK);
                rgba[o] = (byte)Math.Clamp((int)Math.Round(r), 0, 255);
                rgba[o + 1] = (byte)Math.Clamp((int)Math.Round(g), 0, 255);
                rgba[o + 2] = (byte)Math.Clamp((int)Math.Round(b), 0, 255);
            }
        }
    }

    private static void Mix(ref double r, ref double g, ref double b, double tr, double tg, double tb, double k)
    {
        r += (tr - r) * k;
        g += (tg - g) * k;
        b += (tb - b) * k;
    }
}
