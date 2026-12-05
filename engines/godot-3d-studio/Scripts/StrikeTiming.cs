namespace AnimStudio.Godot3D;

/// <summary>
/// One clock for a fight line, shared by the striker's pose, the person hit, the camera shake and the impact flash,
/// so the fist lands, the head snaps back and the frame jolts on the same frame. Times are seconds since the line
/// started. A punching line throws up to <see cref="MaxPunches"/> punches and then holds a guard; a kick lands once.
/// </summary>
internal static class StrikeTiming
{
    public const float PunchPeriod = 0.9f;
    public const float PunchImpact = 0.4f;
    public const int MaxPunches = 3;
    public const float KickPeriod = 1.1f;
    public const float KickImpact = 0.45f;

    public static bool IsPunch(string act) => act.Contains("punch");

    public static bool IsKick(string act) => act.Contains("kick");

    /// <summary>Where the striker is inside the current strike (0..period); the period itself once the last strike is over.</summary>
    public static float Phase(float lineElapsed, float period, int maxStrikes)
    {
        if (lineElapsed < 0f) return 0f;
        var index = (int)(lineElapsed / period);
        return index >= maxStrikes ? period : lineElapsed - index * period;
    }

    /// <summary>Seconds since the latest impact, or -1 before the first one lands.</summary>
    public static float SinceImpact(float lineElapsed, float period, float impact, int maxStrikes)
    {
        if (lineElapsed < impact) return -1f;
        var index = Math.Min((int)((lineElapsed - impact) / period), maxStrikes - 1);
        return lineElapsed - (impact + index * period);
    }

    /// <summary>How many strikes have landed so far.</summary>
    public static int Landed(float lineElapsed, float period, float impact, int maxStrikes) =>
        lineElapsed < impact ? 0 : Math.Min((int)((lineElapsed - impact) / period) + 1, maxStrikes);

    /// <summary>Seconds since the latest impact for a turn with this speaker action, or -1 when it has none (yet).</summary>
    public static float SinceImpactFor(string? action, float lineElapsed)
    {
        var act = (action ?? string.Empty).ToLowerInvariant();
        if (IsPunch(act)) return SinceImpact(lineElapsed, PunchPeriod, PunchImpact, MaxPunches);
        if (IsKick(act)) return SinceImpact(lineElapsed, KickPeriod, KickImpact, 1);
        if (act.Contains("hitreact")) return lineElapsed >= 0f ? lineElapsed : -1f;
        return -1f;
    }
}
