namespace AnimStudio.Application.Rendering;

/// <summary>
/// Draws scene effects (rain, snow, dust, smoke, embers, fog, flood, lightning, impact shake) over a finished RGBA
/// frame. It runs on the frame after the engine made it and before it goes to FFmpeg, so the CPU rasterizer, WebGL,
/// Godot and Unity all get the same effects with no engine changes. Everything is a function of the frame time, so a
/// frame always looks the same however the render is chunked. Not thread-safe: one instance per render.
/// </summary>
public sealed class SceneEffectCompositor
{
    private readonly SceneEffectTimeline _timeline;
    private readonly int _width;
    private readonly int _height;
    private readonly double _scale;
    private readonly double[] _columnWave;
    private readonly double[] _waterTop;
    private byte[]? _scratch;

    private SceneEffectCompositor(SceneEffectTimeline timeline, int width, int height)
    {
        _timeline = timeline;
        _width = width;
        _height = height;
        _scale = Math.Max(0.25, width / 1080.0);
        _columnWave = new double[width];
        _waterTop = new double[width];
    }

    /// <summary>A compositor for the timeline, or null when it has nothing to draw.</summary>
    public static SceneEffectCompositor? For(SceneEffectTimeline timeline, int width, int height)
    {
        ArgumentNullException.ThrowIfNull(timeline);
        if (timeline.IsEmpty || width < 2 || height < 2) return null;
        return new SceneEffectCompositor(timeline, width, height);
    }

    /// <summary>Draws the effects active at <paramref name="t"/> into <paramref name="rgba"/>. True when the frame changed.</summary>
    public bool Apply(Span<byte> rgba, double t)
    {
        if (rgba.Length < _width * _height * 4) throw new ArgumentException("The frame is smaller than width × height × 4.", nameof(rgba));

        var rain = _timeline.Strength(SceneEffect.Rain, t);
        var snow = _timeline.Strength(SceneEffect.Snow, t);
        var dust = _timeline.Strength(SceneEffect.Dust, t);
        var smoke = _timeline.Strength(SceneEffect.Smoke, t);
        var embers = _timeline.Strength(SceneEffect.Embers, t);
        var flood = _timeline.Strength(SceneEffect.Flood, t);
        var fog = _timeline.Strength(SceneEffect.Fog, t);
        var flash = _timeline.FlashAt(t);
        var (shakeX, shakeY) = _timeline.ShakeAt(t);

        var changed = false;
        var dx = (int)Math.Round(shakeX * _width);
        var dy = (int)Math.Round(shakeY * _width);
        if (dx != 0 || dy != 0)
        {
            Shift(rgba, dx, dy);
            changed = true;
        }

        if (rain > 0 || dust > 0 || smoke > 0 || fog > 0 || flood > 0 || flash > 0)
        {
            Grade(rgba, t, rain, dust, smoke, fog, flood, flash);
            changed = true;
        }

        if (rain > 0) { DrawRain(rgba, t, rain); changed = true; }
        if (snow > 0) { DrawSnow(rgba, t, snow); changed = true; }
        if (dust > 0) { DrawMotes(rgba, t, dust); changed = true; }
        if (embers > 0) { DrawEmbers(rgba, t, embers); changed = true; }
        return changed;
    }

    private void Shift(Span<byte> rgba, int dx, int dy)
    {
        var frameBytes = _width * _height * 4;
        _scratch ??= new byte[frameBytes];
        rgba[..frameBytes].CopyTo(_scratch);
        var stride = _width * 4;
        for (var y = 0; y < _height; y++)
        {
            var srcY = Math.Clamp(y - dy, 0, _height - 1);
            var src = _scratch.AsSpan(srcY * stride, stride);
            var dst = rgba.Slice(y * stride, stride);
            if (dx >= 0)
            {
                src[..((_width - dx) * 4)].CopyTo(dst[(dx * 4)..]);
                for (var x = 0; x < dx; x++) src[..4].CopyTo(dst.Slice(x * 4, 4));
            }
            else
            {
                var n = -dx;
                src[(n * 4)..].CopyTo(dst);
                for (var x = _width - n; x < _width; x++) src.Slice((_width - 1) * 4, 4).CopyTo(dst.Slice(x * 4, 4));
            }
        }
    }

    /// <summary>The per-pixel pass: rain darkening, fog, dust tint, smoke haze, flood water and the lightning flash.</summary>
    private void Grade(Span<byte> rgba, double t, double rain, double dust, double smoke, double fog, double flood, double flash)
    {
        for (var x = 0; x < _width; x++)
        {
            _columnWave[x] = 0.65 + 0.35 * Math.Sin(x * 0.011 / _scale + t * 0.7) * Math.Sin(x * 0.0043 / _scale - t * 0.33);
            _waterTop[x] = _height * (1.0 - 0.17 * flood)
                + Math.Sin(x * 0.020 / _scale + t * 2.4) * _height * 0.006
                + Math.Sin(x * 0.057 / _scale - t * 1.7) * _height * 0.003;
        }

        var darken = 1.0 - 0.18 * rain;
        var edge = 3.0 * _scale;
        for (var y = 0; y < _height; y++)
        {
            var yn = y / (double)(_height - 1);
            var fogMix = 0.30 * fog * (0.55 + 0.45 * yn);
            var dustMix = dust * (0.10 + 0.22 * yn);
            var smokeRow = smoke * 0.45 * Math.Pow(yn, 1.6);
            var row = rgba.Slice(y * _width * 4, _width * 4);
            for (var x = 0; x < _width; x++)
            {
                var o = x * 4;
                double r = row[o], g = row[o + 1], b = row[o + 2];

                if (rain > 0)
                {
                    r = r * darken + 150 * 0.07 * rain;
                    g = g * darken + 168 * 0.07 * rain;
                    b = b * darken + 200 * 0.07 * rain;
                }
                if (fogMix > 0) Mix(ref r, ref g, ref b, 202, 208, 214, fogMix);
                if (dustMix > 0) Mix(ref r, ref g, ref b, 196, 160, 112, dustMix);
                if (smokeRow > 0) Mix(ref r, ref g, ref b, 92, 89, 86, smokeRow * _columnWave[x]);
                if (flood > 0 && y >= _waterTop[x])
                {
                    var depth = y - _waterTop[x];
                    if (depth < edge) Mix(ref r, ref g, ref b, 196, 228, 236, 0.55 * flood);
                    else Mix(ref r, ref g, ref b, 38, 92, 118, Math.Min(0.72, 0.5 + depth / _height) * flood);
                }
                if (flash > 0)
                {
                    var k = 0.72 * flash;
                    r += (235 - r) * k;
                    g += (242 - g) * k;
                    b += (255 - b) * k;
                }

                row[o] = ToByte(r);
                row[o + 1] = ToByte(g);
                row[o + 2] = ToByte(b);
            }
        }
    }

    private void DrawRain(Span<byte> rgba, double t, double strength)
    {
        var count = (int)(_width * (double)_height / 9000.0 * strength);
        var thickness = Math.Max(1, (int)Math.Round(1.2 * _scale));
        for (var i = 0; i < count; i++)
        {
            var len = _height * (0.028 + 0.022 * Hash(i, 4));
            var speed = _height * (1.5 + 0.8 * Hash(i, 2));
            var travel = _height + len;
            var y = (Hash(i, 3) * travel + t * speed) % travel - len;
            var x = Hash(i, 1) * _width * 1.2 - _width * 0.1 + y * 0.16;
            DrawLine(rgba, x, y, x + len * 0.16, y + len, thickness, 214, 224, 238, 0.30 + 0.15 * Hash(i, 5));
        }
    }

    private void DrawSnow(Span<byte> rgba, double t, double strength)
    {
        var count = (int)(_width * (double)_height / 14000.0 * strength);
        for (var i = 0; i < count; i++)
        {
            var speed = _height * (0.08 + 0.07 * Hash(i, 2));
            var y = (Hash(i, 3) * _height + t * speed) % _height;
            var x = Hash(i, 1) * _width + Math.Sin(t * 0.9 + i) * 14 * _scale;
            DrawDisc(rgba, x, y, (1.4 + 2.2 * Hash(i, 4)) * _scale, 248, 250, 255, 0.75);
        }
    }

    private void DrawMotes(Span<byte> rgba, double t, double strength)
    {
        var count = (int)(_width * (double)_height / 30000.0 * strength);
        for (var i = 0; i < count; i++)
        {
            var speed = _width * (0.04 + 0.05 * Hash(i, 2));
            var x = (Hash(i, 1) * _width + t * speed) % _width;
            var y = _height * (0.25 + 0.75 * Hash(i, 3)) + Math.Sin(t * 0.8 + i * 1.7) * 10 * _scale;
            DrawDisc(rgba, x, y, (0.9 + 1.6 * Hash(i, 4)) * _scale, 232, 204, 156, 0.35);
        }
    }

    private void DrawEmbers(Span<byte> rgba, double t, double strength)
    {
        var count = (int)(_width * (double)_height / 26000.0 * strength);
        for (var i = 0; i < count; i++)
        {
            var speed = _height * (0.12 + 0.12 * Hash(i, 2));
            var y = _height - (Hash(i, 3) * _height + t * speed) % _height;
            var x = Hash(i, 1) * _width + Math.Sin(t * 1.6 + i * 2.3) * 18 * _scale;
            var flicker = 0.6 + 0.4 * Math.Sin(t * 9.0 + i * 3.1);
            var radius = (1.3 + 1.8 * Hash(i, 4)) * _scale;
            DrawDisc(rgba, x, y, radius * 2.6, 255, 120, 30, 0.18 * flicker);
            DrawDisc(rgba, x, y, radius, 255, 196, 92, 0.85 * flicker);
        }
    }

    private void DrawDisc(Span<byte> rgba, double cx, double cy, double radius, byte r, byte g, byte b, double alpha)
    {
        var x0 = Math.Max(0, (int)Math.Floor(cx - radius));
        var x1 = Math.Min(_width - 1, (int)Math.Ceiling(cx + radius));
        var y0 = Math.Max(0, (int)Math.Floor(cy - radius));
        var y1 = Math.Min(_height - 1, (int)Math.Ceiling(cy + radius));
        for (var y = y0; y <= y1; y++)
        {
            for (var x = x0; x <= x1; x++)
            {
                var d = Math.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                var cover = Math.Clamp(radius - d + 0.5, 0.0, 1.0);
                if (cover > 0) Blend(rgba, x, y, r, g, b, alpha * cover);
            }
        }
    }

    private void DrawLine(Span<byte> rgba, double xa, double ya, double xb, double yb, int thickness, byte r, byte g, byte b, double alpha)
    {
        var steps = (int)Math.Ceiling(Math.Max(Math.Abs(xb - xa), Math.Abs(yb - ya)));
        if (steps <= 0) return;
        for (var s = 0; s <= steps; s++)
        {
            var u = s / (double)steps;
            var x = (int)Math.Round(xa + (xb - xa) * u);
            var y = (int)Math.Round(ya + (yb - ya) * u);
            var fade = alpha * Math.Sin(Math.PI * u); // soft ends, like a real streak
            for (var k = 0; k < thickness; k++) Blend(rgba, x + k, y, r, g, b, fade);
        }
    }

    private void Blend(Span<byte> rgba, int x, int y, byte r, byte g, byte b, double alpha)
    {
        if ((uint)x >= (uint)_width || (uint)y >= (uint)_height || alpha <= 0) return;
        var o = (y * _width + x) * 4;
        rgba[o] = ToByte(rgba[o] + (r - rgba[o]) * alpha);
        rgba[o + 1] = ToByte(rgba[o + 1] + (g - rgba[o + 1]) * alpha);
        rgba[o + 2] = ToByte(rgba[o + 2] + (b - rgba[o + 2]) * alpha);
    }

    private static void Mix(ref double r, ref double g, ref double b, double tr, double tg, double tb, double k)
    {
        r += (tr - r) * k;
        g += (tg - g) * k;
        b += (tb - b) * k;
    }

    private static byte ToByte(double v) => (byte)Math.Clamp((int)Math.Round(v), 0, 255);

    /// <summary>A stable 0..1 value per particle and channel, so a particle keeps its path from frame to frame.</summary>
    private static double Hash(int i, int channel)
    {
        var h = unchecked((uint)(i * 0x27d4eb2d) ^ (uint)(channel * 0x165667b1) ^ 0x9E3779B9u);
        h ^= h >> 15;
        h = unchecked(h * 0x85ebca6bu);
        h ^= h >> 13;
        h = unchecked(h * 0xc2b2ae35u);
        h ^= h >> 16;
        return (h & 0xFFFFFF) / (double)0xFFFFFF;
    }
}
