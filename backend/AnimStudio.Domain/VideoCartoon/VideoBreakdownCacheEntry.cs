namespace AnimStudio.Domain.VideoCartoon;

/// <summary>
/// One user's AI reading of one video, kept so the same video is never sent to the AI twice. Keyed by the video's
/// content hash (or its YouTube id's hash), and only ever returned to the user who asked for it.
/// </summary>
public sealed class VideoBreakdownCacheEntry
{
    /// <summary>Literal key <c>{userId}:{videoHash}</c>, so each user keeps one reading per video.</summary>
    public string Id { get; set; } = string.Empty;

    public string UserId { get; set; } = string.Empty;

    /// <summary>Lower-case hex SHA-256 of the file, or of <c>youtube:{id}</c> for a link.</summary>
    public string VideoHash { get; set; } = string.Empty;

    /// <summary><c>file</c> or <c>youtube</c>.</summary>
    public string SourceKind { get; set; } = string.Empty;

    /// <summary>The cleaned breakdown, as JSON. Written only after it passed the server's checks.</summary>
    public string BreakdownJson { get; set; } = string.Empty;

    public string? Model { get; set; }

    /// <summary>
    /// Which version of the reading's shape this is; an older one is read again (VideoBreakdownRules.ShapeVersion).
    /// 0 for readings kept before the script's words were asked for.
    /// </summary>
    public int Shape { get; set; }

    public DateTime CreatedAtUtc { get; set; }
}
