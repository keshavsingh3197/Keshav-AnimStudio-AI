namespace AnimStudio.Application.Automation;

/// <summary>
/// The choices behind a "best of" comedy compilation, kept apart from the rendering so they can be tested: which clips
/// fit the length, the output size, and the chapter list. The compilation itself is an ordinary clip-merge export.
/// </summary>
public static class ComedyCompilationPlan
{
    public const int MinSeconds = 30;
    public const int MaxSeconds = 180;
    public const int MaxClips = 12;

    /// <summary>The asked-for length, kept within what a compilation allows.</summary>
    public static int ClampLength(int requestedSeconds) => Math.Clamp(requestedSeconds, MinSeconds, MaxSeconds);

    /// <summary>
    /// Whether the next clip goes in. The first two always do (a compilation needs two); after that a clip goes in only
    /// while the total stays within the length. Clips are kept whole, never cut.
    /// </summary>
    public static bool Fits(int includedCount, double totalSeconds, double clipSeconds, int maxSeconds) =>
        includedCount < 2 || totalSeconds + clipSeconds <= maxSeconds;

    /// <summary>Full HD in the first clip's orientation: landscape (or square) 1920×1080, portrait 1080×1920.</summary>
    public static (int Width, int Height) OutputSize(int firstWidth, int firstHeight) =>
        firstWidth >= firstHeight ? (1920, 1080) : (1080, 1920);

    /// <summary>YouTube chapter lines ("mm:ss Title"), one per clip, the titles shortened to 55 characters.</summary>
    public static IReadOnlyList<string> Chapters(IEnumerable<(string Title, double Seconds)> clips)
    {
        var lines = new List<string>();
        double cursor = 0;
        foreach (var (title, seconds) in clips)
        {
            var at = TimeSpan.FromSeconds(cursor);
            var label = title.Length > 55 ? title[..55].TrimEnd() + "..." : title;
            lines.Add($"{(int)at.TotalMinutes:D2}:{at.Seconds:D2} {label}");
            cursor += seconds;
        }
        return lines;
    }
}
