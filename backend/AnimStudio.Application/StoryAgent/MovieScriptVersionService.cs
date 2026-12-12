using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Stories;

namespace AnimStudio.Application.StoryAgent;

/// <summary>What the page sends to keep a version of a movie's script.</summary>
public sealed record MovieScriptVersionRequest(string? Kind, string? Label, string? Title, string? Script);

/// <summary>What the page sends to rename a version, or to keep a draft as a saved version.</summary>
public sealed record MovieScriptVersionUpdate(string? Kind, string? Label);

/// <summary>What the page sends to rename a movie.</summary>
public sealed record MovieScriptMovieUpdate(string? Title);

/// <summary>A version without its script, for lists.</summary>
public sealed record MovieScriptVersionSummary(
    string Id, string MovieId, string MovieTitle, string Kind, string Label, int Characters, DateTimeOffset CreatedAtUtc);

/// <summary>A version with its script, to open it.</summary>
public sealed record MovieScriptVersionDto(
    string Id, string MovieId, string MovieTitle, string Kind, string Label, string Script, DateTimeOffset CreatedAtUtc);

/// <summary>One of a person's movies: its newest title, when it last changed and how many versions are listed.</summary>
public sealed record MovieScriptMovieSummary(string MovieId, string Title, DateTimeOffset UpdatedAtUtc, int Versions, int Saved);

/// <summary>Why a request was refused, for a 400 with a stable code.</summary>
public sealed record MovieScriptProblem(string Code, string Message);

/// <summary>
/// Drafts and saved versions of Live 2D movie scripts, so nothing typed is lost and anyone with the account can carry
/// on later. Versions are only added: a draft identical to the newest version is not stored twice, and only drafts
/// beyond the newest <see cref="DraftsKept"/> of a movie are pruned. Saved versions are never removed.
/// </summary>
public sealed partial class MovieScriptVersionService(IMovieScriptVersionRepository repository, TimeProvider clock)
{
    /// <summary>The longest script kept, characters (a full-length spoof is far shorter; [MEDIA] lines stay in the browser).</summary>
    public const int MaxScriptChars = 400_000;

    public const int MaxLabelChars = 120;
    public const int MaxTitleChars = 200;

    /// <summary>How many drafts of one movie are kept; older drafts are pruned, saved versions are not.</summary>
    public const int DraftsKept = 30;

    /// <summary>The most versions one list returns.</summary>
    public const int ListLimit = 200;

    [GeneratedRegex("^[a-z0-9][a-z0-9-]{0,63}$")]
    private static partial Regex MovieIdPattern();

    public static bool IsMovieId(string? movieId) => movieId is not null && MovieIdPattern().IsMatch(movieId);

    public async Task<(MovieScriptVersionSummary? Version, MovieScriptProblem? Problem)> KeepAsync(
        string userId, string movieId, MovieScriptVersionRequest? request, CancellationToken ct)
    {
        if (!IsMovieId(movieId))
            return (null, new("invalid-movie", "The movie id must be 1-64 lower-case letters, digits or dashes."));
        if (request is null)
            return (null, new("invalid-request", "Send the script to keep."));
        var kind = (request.Kind ?? MovieScriptKinds.Draft).Trim().ToLowerInvariant();
        if (kind is not (MovieScriptKinds.Draft or MovieScriptKinds.Saved))
            return (null, new("invalid-kind", "A version is either a draft or saved."));
        var script = request.Script ?? string.Empty;
        if (string.IsNullOrWhiteSpace(script))
            return (null, new("empty-script", "There is no script to keep."));
        if (script.Length > MaxScriptChars)
            return (null, new("script-too-long", $"The script is longer than {MaxScriptChars:N0} characters."));
        var label = Clean(request.Label, MaxLabelChars);
        var title = Clean(request.Title, MaxTitleChars);
        if (string.IsNullOrEmpty(title)) title = TitleFromScript(script) ?? "Untitled movie";

        // A draft that changes nothing since the newest version is not stored again.
        if (kind == MovieScriptKinds.Draft)
        {
            var newest = (await repository.ListAsync(userId, movieId, 1, ct).ConfigureAwait(false)).FirstOrDefault();
            if (newest is not null && newest.Script == script) return (Summary(newest), null);
        }

        var version = new MovieScriptVersion
        {
            Id = $"msv_{Guid.NewGuid():N}",
            UserId = userId,
            MovieId = movieId,
            MovieTitle = title,
            Kind = kind,
            Label = kind == MovieScriptKinds.Saved ? (string.IsNullOrEmpty(label) ? "Saved version" : label) : string.Empty,
            Script = script,
            CreatedAtUtc = clock.GetUtcNow(),
        };
        await repository.InsertAsync(version, ct).ConfigureAwait(false);

        if (kind == MovieScriptKinds.Draft)
        {
            var drafts = (await repository.ListAsync(userId, movieId, ListLimit, ct).ConfigureAwait(false))
                .Where(v => v.Kind == MovieScriptKinds.Draft).ToList();
            if (drafts.Count > DraftsKept)
                await repository.DeleteDraftsExceptAsync(userId, movieId, drafts.Take(DraftsKept).Select(v => v.Id).ToList(), ct).ConfigureAwait(false);
        }
        return (Summary(version), null);
    }

    public async Task<IReadOnlyList<MovieScriptVersionSummary>?> ListAsync(string userId, string movieId, CancellationToken ct)
    {
        if (!IsMovieId(movieId)) return null;
        var versions = await repository.ListAsync(userId, movieId, ListLimit, ct).ConfigureAwait(false);
        return versions.Select(Summary).ToList();
    }

    public async Task<IReadOnlyList<MovieScriptMovieSummary>> MoviesAsync(string userId, CancellationToken ct)
    {
        var recent = await repository.ListRecentAsync(userId, 1000, ct).ConfigureAwait(false);
        return recent
            .GroupBy(v => v.MovieId)
            .Select(g =>
            {
                var newest = g.MaxBy(v => v.CreatedAtUtc)!;
                return new MovieScriptMovieSummary(g.Key, newest.MovieTitle, newest.CreatedAtUtc, g.Count(), g.Count(v => v.Kind == MovieScriptKinds.Saved));
            })
            .OrderByDescending(m => m.UpdatedAtUtc)
            .ToList();
    }

    public async Task<MovieScriptVersionDto?> GetAsync(string userId, string id, CancellationToken ct)
    {
        if (!IsVersionId(id)) return null;
        var v = await repository.GetAsync(userId, id, ct).ConfigureAwait(false);
        return v is null ? null : new(v.Id, v.MovieId, v.MovieTitle, v.Kind, v.Label, v.Script, v.CreatedAtUtc);
    }

    /// <summary>
    /// Renames a version, or keeps a draft as a saved version (a saved version with no label is called "Saved version").
    /// A problem when the request is not valid; neither version nor problem when the person has no such version.
    /// </summary>
    public async Task<(MovieScriptVersionSummary? Version, MovieScriptProblem? Problem)> UpdateAsync(
        string userId, string id, MovieScriptVersionUpdate? request, CancellationToken ct)
    {
        if (!IsVersionId(id)) return (null, null);
        if (request is null) return (null, new("invalid-request", "Send the new name or kind."));
        var kind = string.IsNullOrWhiteSpace(request.Kind) ? null : request.Kind.Trim().ToLowerInvariant();
        if (kind is not (null or MovieScriptKinds.Draft or MovieScriptKinds.Saved))
            return (null, new("invalid-kind", "A version is either a draft or saved."));
        var current = await repository.GetAsync(userId, id, ct).ConfigureAwait(false);
        if (current is null) return (null, null);
        kind ??= current.Kind;
        var label = request.Label is null ? current.Label : Clean(request.Label, MaxLabelChars);
        label = kind == MovieScriptKinds.Saved ? (string.IsNullOrEmpty(label) ? "Saved version" : label) : string.Empty;
        if (!await repository.UpdateAsync(userId, id, kind, label, ct).ConfigureAwait(false)) return (null, null);
        current.Kind = kind;
        current.Label = label;
        return (Summary(current), null);
    }

    /// <summary>Removes one of the person's versions; false when there was no such version.</summary>
    public async Task<bool> DeleteAsync(string userId, string id, CancellationToken ct) =>
        IsVersionId(id) && await repository.DeleteAsync(userId, id, ct).ConfigureAwait(false);

    /// <summary>Renames one of the person's movies; returns how many versions changed (0: no such movie).</summary>
    public async Task<(long Changed, MovieScriptProblem? Problem)> RenameMovieAsync(
        string userId, string movieId, MovieScriptMovieUpdate? request, CancellationToken ct)
    {
        if (!IsMovieId(movieId)) return (0, new("invalid-movie", "The movie id must be 1-64 lower-case letters, digits or dashes."));
        var title = Clean(request?.Title, MaxTitleChars);
        if (string.IsNullOrEmpty(title)) return (0, new("empty-title", "Type a name for the movie."));
        return (await repository.RenameMovieAsync(userId, movieId, title, ct).ConfigureAwait(false), null);
    }

    /// <summary>Removes every version of one of the person's movies; -1 when the movie id is not valid.</summary>
    public async Task<long> DeleteMovieAsync(string userId, string movieId, CancellationToken ct) =>
        IsMovieId(movieId) ? await repository.DeleteMovieAsync(userId, movieId, ct).ConfigureAwait(false) : -1;

    [GeneratedRegex("^msv_[a-f0-9]{32}$")]
    private static partial Regex VersionIdPattern();

    public static bool IsVersionId(string? id) => id is not null && VersionIdPattern().IsMatch(id);

    /// <summary>The script's [TITLE]: line, when it has one.</summary>
    public static string? TitleFromScript(string script)
    {
        foreach (var raw in script.Split('\n'))
        {
            var line = raw.Trim();
            if (!line.StartsWith("[TITLE]:", StringComparison.OrdinalIgnoreCase)) continue;
            var title = Clean(line["[TITLE]:".Length..], MaxTitleChars);
            return string.IsNullOrEmpty(title) ? null : title;
        }
        return null;
    }

    private static MovieScriptVersionSummary Summary(MovieScriptVersion v) =>
        new(v.Id, v.MovieId, v.MovieTitle, v.Kind, v.Label, v.Script.Length, v.CreatedAtUtc);

    /// <summary>Trimmed, control characters removed, cut to <paramref name="max"/>.</summary>
    private static string Clean(string? text, int max)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;
        var kept = new string(text.Where(c => !char.IsControl(c)).ToArray()).Trim();
        return kept.Length > max ? kept[..max].Trim() : kept;
    }
}
