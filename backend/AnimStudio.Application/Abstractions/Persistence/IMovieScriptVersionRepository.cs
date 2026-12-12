using AnimStudio.Domain.Stories;

namespace AnimStudio.Application.Abstractions.Persistence;

/// <summary>Kept copies of a person's Live 2D movie scripts. Every query is scoped to one user.</summary>
public interface IMovieScriptVersionRepository
{
    Task InsertAsync(MovieScriptVersion version, CancellationToken ct);

    /// <summary>A person's versions of one movie, newest first.</summary>
    Task<IReadOnlyList<MovieScriptVersion>> ListAsync(string userId, string movieId, int limit, CancellationToken ct);

    /// <summary>A person's newest versions across all their movies, newest first (for the list of movies).</summary>
    Task<IReadOnlyList<MovieScriptVersion>> ListRecentAsync(string userId, int limit, CancellationToken ct);

    /// <summary>One version, only when it is the person's own.</summary>
    Task<MovieScriptVersion?> GetAsync(string userId, string id, CancellationToken ct);

    /// <summary>Removes the person's drafts of a movie other than the given ones. Saved versions are never removed.</summary>
    Task DeleteDraftsExceptAsync(string userId, string movieId, IReadOnlyCollection<string> keepIds, CancellationToken ct);

    /// <summary>Sets a version's kind and label, only when it is the person's own. False when there was no such version.</summary>
    Task<bool> UpdateAsync(string userId, string id, string kind, string label, CancellationToken ct);

    /// <summary>Removes one of the person's versions. False when there was no such version.</summary>
    Task<bool> DeleteAsync(string userId, string id, CancellationToken ct);

    /// <summary>Renames every version of one of the person's movies; returns how many were changed.</summary>
    Task<long> RenameMovieAsync(string userId, string movieId, string title, CancellationToken ct);

    /// <summary>Removes every version of one of the person's movies; returns how many were removed.</summary>
    Task<long> DeleteMovieAsync(string userId, string movieId, CancellationToken ct);
}
