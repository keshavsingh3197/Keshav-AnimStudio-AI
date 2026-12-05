namespace AnimStudio.Application.Rendering;

/// <summary>Weather and atmosphere a <c>[SCENE]</c> can ask for with <c>FX: rain, lightning</c>.</summary>
public enum SceneEffect
{
    Rain = 1,
    Lightning = 2,
    Dust = 3,
    Smoke = 4,
    Embers = 5,
    Flood = 6,
    Snow = 7,
    Fog = 8
}

/// <summary>The span of a video one scene's effects cover, with the scene's 1-based number.</summary>
public sealed record SceneEffectWindow(double StartSeconds, double EndSeconds, IReadOnlyList<SceneEffect> Effects, int SceneNumber);

/// <summary>A hit that shakes the frame: a strike on a crash-zoom shot, or an explicit impact or explosion cue.</summary>
public sealed record SceneImpact(double TimeSeconds, double Strength);

/// <summary>
/// When each scene effect is on screen, when lightning flashes and when the frame shakes. Built once per render
/// from the parsed plan, so the picture (every engine) and the sound effects agree to the frame. Pure.
/// </summary>
public sealed record SceneEffectTimeline(
    IReadOnlyList<SceneEffectWindow> Windows,
    IReadOnlyList<double> LightningFlashes,
    IReadOnlyList<SceneImpact> Impacts)
{
    public static readonly SceneEffectTimeline Empty = new([], [], []);

    /// <summary>Most effects one scene keeps; more makes the frame unreadable.</summary>
    public const int MaxPerScene = 4;

    /// <summary>Seconds an effect takes to fade in at a scene's start and out at its end.</summary>
    public const double FadeSeconds = 0.6;

    private const int MaxFlashes = 400;
    private const int MaxImpacts = 400;

    public bool IsEmpty => Windows.Count == 0 && LightningFlashes.Count == 0 && Impacts.Count == 0;

    /// <summary>Every effect name a script may use, with what it maps to; "storm" and "fire" bring two.</summary>
    public static IReadOnlyList<SceneEffect> Parse(string? text)
    {
        var found = new List<SceneEffect>();
        foreach (var raw in (text ?? string.Empty).Split([',', '+', '/', '&'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            foreach (var effect in Match(raw))
            {
                if (!found.Contains(effect) && found.Count < MaxPerScene) found.Add(effect);
            }
        }
        return found;
    }

    private static SceneEffect[] Match(string raw) =>
        raw.ToLowerInvariant().Replace(" ", string.Empty).Replace("-", string.Empty).Replace("_", string.Empty) switch
        {
            "rain" or "rainy" or "monsoon" or "drizzle" or "barish" or "baarish" or "बारिश" or "वर्षा" => [SceneEffect.Rain],
            "storm" or "thunderstorm" or "toofan" or "तूफ़ान" or "तूफान" => [SceneEffect.Rain, SceneEffect.Lightning],
            "lightning" or "thunder" or "bijli" or "बिजली" => [SceneEffect.Lightning],
            "dust" or "dusty" or "sand" or "sandstorm" or "dhool" or "धूल" => [SceneEffect.Dust],
            "smoke" or "smoky" or "dhuan" or "dhuaan" or "धुआँ" or "धुआं" => [SceneEffect.Smoke],
            "embers" or "ember" or "sparks" or "spark" or "chingari" or "चिंगारी" => [SceneEffect.Embers],
            "fire" or "flames" or "burning" or "aag" or "आग" => [SceneEffect.Embers, SceneEffect.Smoke],
            "flood" or "flooding" or "water" or "baadh" or "badh" or "बाढ़" => [SceneEffect.Flood],
            "snow" or "snowfall" or "barf" or "बर्फ" or "बर्फ़" => [SceneEffect.Snow],
            "fog" or "mist" or "misty" or "haze" or "kohra" or "कोहरा" => [SceneEffect.Fog],
            _ => []
        };

    /// <summary>The script word for an effect, as written back into a script.</summary>
    public static string Word(SceneEffect effect) => effect.ToString().ToLowerInvariant();

    /// <summary>Builds the timeline: scene windows from the turns' scene cues, plus flashes and shakes.</summary>
    public static SceneEffectTimeline Build(ProceduralDialoguePlan plan, double durationSeconds)
    {
        ArgumentNullException.ThrowIfNull(plan);
        var total = Math.Max(0.0, durationSeconds);
        var scenes = plan.Scenes ?? [];
        var turns = plan.Turns;

        var windows = new List<SceneEffectWindow>();
        if (scenes.Any(s => s.Effects is { Count: > 0 }))
        {
            for (var i = 0; i < turns.Count; i++)
            {
                var number = SceneDirectives.SceneNumber(turns[i].SceneBackdropCue);
                var effects = number is { } n && n <= scenes.Count ? scenes[n - 1].Effects : null;
                var start = i == 0 ? 0.0 : turns[i].StartSeconds;
                var end = i + 1 < turns.Count ? turns[i + 1].StartSeconds : total;
                if (effects is not { Count: > 0 } || end <= start) continue;
                if (windows.Count > 0 && windows[^1].SceneNumber == number && windows[^1].EndSeconds >= start - 1e-6)
                    windows[^1] = windows[^1] with { EndSeconds = end };
                else
                    windows.Add(new SceneEffectWindow(start, Math.Min(end, total), effects, number!.Value));
            }
        }

        var flashes = new List<double>();
        foreach (var w in windows.Where(w => w.Effects.Contains(SceneEffect.Lightning)))
        {
            // A first strike soon after the scene opens, then irregular strikes every few seconds.
            var at = w.StartSeconds + 0.9;
            var k = 0;
            while (at < w.EndSeconds - 0.4 && flashes.Count < MaxFlashes)
            {
                flashes.Add(Math.Round(at, 3));
                at += 3.1 + 2.6 * Jitter(w.SceneNumber, k++);
            }
        }

        var impacts = new List<SceneImpact>();
        foreach (var t in turns)
        {
            if (t.IsTitleHook || impacts.Count >= MaxImpacts) continue;
            switch (t.SfxCue?.Trim().ToLowerInvariant())
            {
                case "thunder":
                    flashes.Add(Math.Round(t.StartSeconds + 0.05, 3));
                    break;
                case "explosion":
                    impacts.Add(new SceneImpact(t.StartSeconds + 0.05, 1.0));
                    break;
                case "impact":
                    impacts.Add(new SceneImpact(t.StartSeconds + 0.08, 0.75));
                    break;
            }
            if (t.CameraShot == "crashPunch")
            {
                foreach (var hit in ProceduralStrikeTiming.ImpactTimes(t.Action, t.StartSeconds, t.EndSeconds, max: 3))
                    impacts.Add(new SceneImpact(hit, 0.55));
            }
        }

        if (windows.Count == 0 && flashes.Count == 0 && impacts.Count == 0) return Empty;
        return new SceneEffectTimeline(
            windows,
            [.. flashes.Where(f => f >= 0 && f < total).Distinct().Order().Take(MaxFlashes)],
            [.. impacts.Where(i => i.TimeSeconds >= 0 && i.TimeSeconds < total).OrderBy(i => i.TimeSeconds).Take(MaxImpacts)]);
    }

    /// <summary>How strongly <paramref name="effect"/> shows at <paramref name="t"/>: 0 off, 1 full, fading at scene edges.</summary>
    public double Strength(SceneEffect effect, double t)
    {
        foreach (var w in Windows)
        {
            if (t < w.StartSeconds || t >= w.EndSeconds || !w.Effects.Contains(effect)) continue;
            var fadeIn = w.StartSeconds <= 0 ? 1.0 : (t - w.StartSeconds) / FadeSeconds;
            var fadeOut = (w.EndSeconds - t) / FadeSeconds;
            return Math.Clamp(Math.Min(fadeIn, fadeOut), 0.0, 1.0);
        }
        return 0.0;
    }

    /// <summary>Lightning brightness at <paramref name="t"/>: a hard flash and a weaker after-flicker, 0 between strikes.</summary>
    public double FlashAt(double t)
    {
        var best = 0.0;
        foreach (var f in LightningFlashes)
        {
            var dt = t - f;
            if (dt < 0) break;
            if (dt > 0.4) continue;
            var v = dt < 0.07 ? 1.0 - dt / 0.07 * 0.35
                : dt is >= 0.14 and < 0.24 ? 0.45 * (1.0 - (dt - 0.14) / 0.10)
                : 0.0;
            best = Math.Max(best, v);
        }
        return best;
    }

    /// <summary>Frame offset at <paramref name="t"/> as a fraction of the frame width: a decaying shudder after each hit.</summary>
    public (double X, double Y) ShakeAt(double t)
    {
        double x = 0, y = 0;
        foreach (var hit in Impacts)
        {
            var dt = t - hit.TimeSeconds;
            if (dt < 0) break;
            if (dt > 0.32) continue;
            var decay = Math.Exp(-dt * 11.0) * hit.Strength;
            x += 0.012 * decay * Math.Sin(dt * 2 * Math.PI * 17.0);
            y += 0.008 * decay * Math.Cos(dt * 2 * Math.PI * 13.0);
        }
        return (x, y);
    }

    private static double Jitter(int seed, int k)
    {
        var h = unchecked((uint)(seed * 73856093) ^ (uint)(k * 19349663) ^ 0x9E3779B9u);
        h ^= h >> 13;
        h = unchecked(h * 0x5bd1e995u);
        h ^= h >> 15;
        return (h & 0xFFFF) / 65535.0;
    }
}
