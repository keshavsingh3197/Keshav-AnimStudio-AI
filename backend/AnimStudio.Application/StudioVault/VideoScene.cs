using System.Text.RegularExpressions;

namespace AnimStudio.Application.StudioVault;

/// <summary>
/// Reads where a video takes place from one of its frames, so Video → Cartoon can put the cast in a
/// matching cartoon background. The browser blanks out the people before the frame is sent.
/// </summary>
public interface IVideoSceneReader
{
    /// <summary>The model's raw answer, or null when no vision engine is set up or it failed.</summary>
    Task<VideoSceneDraft?> ReadAsync(byte[] jpeg, CancellationToken ct);
}

/// <summary>What the model said, untrusted and uncleaned.</summary>
public sealed record VideoSceneDraft(string? Setting, string? TimeOfDay, string? Place);

/// <summary>
/// The cleaned answer. <paramref name="Setting"/> is one of the vault's background setting keys
/// (<see cref="StudioReferencePromptBuilder.BackgroundPresets"/>); <paramref name="Place"/> is a short
/// description of the place for the background prompt.
/// </summary>
public sealed record VideoSceneSuggestion(bool Available, string? Setting, string? SettingLabel, string? TimeOfDay, string? Place);

public static partial class VideoSceneRules
{
    public const int MaxPlaceLength = 160;
    public const int MaxFrameBytes = 1024 * 1024;

    private static readonly string[] Times = ["Dawn", "Day", "Sunset", "Night"];

    [GeneratedRegex(@"[^\p{L}\p{M}\p{N} ,.'\-]", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Disallowed();

    [GeneratedRegex(@"\s+", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
    private static partial Regex Spaces();

    public static VideoSceneSuggestion Unavailable { get; } = new(false, null, null, null, null);

    /// <summary>The setting keys the model may answer with, for its prompt.</summary>
    public static IReadOnlyList<string> SettingKeys { get; } =
        StudioReferencePromptBuilder.BackgroundPresets.Select(p => p.SettingKey).ToArray();

    /// <summary>
    /// Keeps only what is allowed: a known setting key and time of day (anything else is dropped), and a
    /// place description of letters, digits and plain punctuation, bounded in length.
    /// </summary>
    public static VideoSceneSuggestion Clean(VideoSceneDraft? draft)
    {
        if (draft is null) return Unavailable;
        var preset = StudioReferencePromptBuilder.BackgroundPresets
            .FirstOrDefault(p => string.Equals(p.SettingKey, draft.Setting?.Trim(), StringComparison.OrdinalIgnoreCase));
        var time = Times.FirstOrDefault(t => string.Equals(t, draft.TimeOfDay?.Trim(), StringComparison.OrdinalIgnoreCase));

        var place = Spaces().Replace(Disallowed().Replace(draft.Place ?? string.Empty, " "), " ").Trim();
        if (place.Length > MaxPlaceLength) place = place[..MaxPlaceLength].TrimEnd();

        return new VideoSceneSuggestion(
            true,
            preset?.SettingKey,
            preset?.Label,
            time ?? preset?.DefaultTimeOfDay,
            place.Length > 0 ? place : null);
    }

    /// <summary>True for a JPEG of an allowed size: the only thing the endpoint passes to the model.</summary>
    public static bool IsAcceptableFrame(ReadOnlySpan<byte> bytes) =>
        bytes.Length is > 3 and <= MaxFrameBytes && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF;
}
