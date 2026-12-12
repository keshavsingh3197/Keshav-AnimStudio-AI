namespace AnimStudio.Domain.Stories;

/// <summary>
/// One kept copy of a Live 2D movie's script. A <see cref="MovieScriptKinds.Draft"/> is written by itself while someone
/// types; a <see cref="MovieScriptKinds.Saved"/> version is one they chose to keep, with a label. Versions are only ever
/// added, so any earlier script can be opened again; only older drafts beyond the newest few are pruned.
/// </summary>
public sealed class MovieScriptVersion
{
    /// <summary><c>msv_{guid}</c>.</summary>
    public string Id { get; set; } = string.Empty;

    public string UserId { get; set; } = string.Empty;

    /// <summary>The movie the version belongs to: lower-case letters, digits and dashes, chosen by the page.</summary>
    public string MovieId { get; set; } = string.Empty;

    /// <summary>The movie's title when this version was kept (the script's [TITLE], or a name typed on the page).</summary>
    public string MovieTitle { get; set; } = string.Empty;

    /// <summary><see cref="MovieScriptKinds.Draft"/> or <see cref="MovieScriptKinds.Saved"/>.</summary>
    public string Kind { get; set; } = MovieScriptKinds.Draft;

    /// <summary>What the person called a saved version ("before the showroom scene"); empty for drafts.</summary>
    public string Label { get; set; } = string.Empty;

    /// <summary>The whole script text, as typed.</summary>
    public string Script { get; set; } = string.Empty;

    public DateTimeOffset CreatedAtUtc { get; set; }
}

public static class MovieScriptKinds
{
    public const string Draft = "draft";
    public const string Saved = "saved";
}
