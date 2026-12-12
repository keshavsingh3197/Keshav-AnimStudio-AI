using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Stories;

namespace AnimStudio.Application.Tests.Scripts;

public sealed class MovieScriptVersionServiceTests
{
    private sealed class FakeRepository : IMovieScriptVersionRepository
    {
        public readonly List<MovieScriptVersion> Items = [];

        public Task InsertAsync(MovieScriptVersion version, CancellationToken ct)
        {
            Items.Add(version);
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<MovieScriptVersion>> ListAsync(string userId, string movieId, int limit, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<MovieScriptVersion>>(Items.Where(v => v.UserId == userId && v.MovieId == movieId)
                .OrderByDescending(v => v.CreatedAtUtc).Take(limit).ToList());

        public Task<IReadOnlyList<MovieScriptVersion>> ListRecentAsync(string userId, int limit, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<MovieScriptVersion>>(Items.Where(v => v.UserId == userId)
                .OrderByDescending(v => v.CreatedAtUtc).Take(limit).ToList());

        public Task<MovieScriptVersion?> GetAsync(string userId, string id, CancellationToken ct) =>
            Task.FromResult(Items.FirstOrDefault(v => v.UserId == userId && v.Id == id));

        public Task DeleteDraftsExceptAsync(string userId, string movieId, IReadOnlyCollection<string> keepIds, CancellationToken ct)
        {
            Items.RemoveAll(v => v.UserId == userId && v.MovieId == movieId && v.Kind == MovieScriptKinds.Draft && !keepIds.Contains(v.Id));
            return Task.CompletedTask;
        }

        public Task<bool> UpdateAsync(string userId, string id, string kind, string label, CancellationToken ct)
        {
            var v = Items.FirstOrDefault(x => x.UserId == userId && x.Id == id);
            if (v is null) return Task.FromResult(false);
            v.Kind = kind;
            v.Label = label;
            return Task.FromResult(true);
        }

        public Task<bool> DeleteAsync(string userId, string id, CancellationToken ct) =>
            Task.FromResult(Items.RemoveAll(x => x.UserId == userId && x.Id == id) > 0);

        public Task<long> RenameMovieAsync(string userId, string movieId, string title, CancellationToken ct)
        {
            var list = Items.Where(x => x.UserId == userId && x.MovieId == movieId).ToList();
            foreach (var v in list) v.MovieTitle = title;
            return Task.FromResult((long)list.Count);
        }

        public Task<long> DeleteMovieAsync(string userId, string movieId, CancellationToken ct) =>
            Task.FromResult((long)Items.RemoveAll(x => x.UserId == userId && x.MovieId == movieId));
    }

    /// <summary>A clock that moves on a second every time it is read, so versions have distinct times.</summary>
    private sealed class TickingClock : TimeProvider
    {
        private DateTimeOffset now = new(2026, 12, 12, 10, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => now = now.AddSeconds(1);
    }

    private static (MovieScriptVersionService Service, FakeRepository Repo) Make()
    {
        var repo = new FakeRepository();
        return (new MovieScriptVersionService(repo, new TickingClock()), repo);
    }

    private const string Script = "[TITLE]: Laddu Bhai\n[CAST]: Laddu | youth\n[SCENE]: campfire | night\n[Laddu]: (proud) Hello!";

    [Fact]
    public async Task Keeps_a_draft_and_a_saved_version_with_the_title_from_the_script()
    {
        var (service, repo) = Make();
        var (draft, p1) = await service.KeepAsync("u1", "laddu-bhai", new(null, null, null, Script), default);
        var (saved, p2) = await service.KeepAsync("u1", "laddu-bhai", new("saved", "first cut", null, Script + "\n[SFX]: laugh"), default);

        Assert.Null(p1);
        Assert.Null(p2);
        Assert.Equal("draft", draft!.Kind);
        Assert.Equal("", draft.Label);
        Assert.Equal("Laddu Bhai", draft.MovieTitle);
        Assert.Equal("saved", saved!.Kind);
        Assert.Equal("first cut", saved.Label);
        Assert.Equal(2, repo.Items.Count);
    }

    [Fact]
    public async Task Does_not_store_a_draft_that_changes_nothing()
    {
        var (service, repo) = Make();
        var (first, _) = await service.KeepAsync("u1", "m1", new("draft", null, null, Script), default);
        var (again, _) = await service.KeepAsync("u1", "m1", new("draft", null, null, Script), default);

        Assert.Single(repo.Items);
        Assert.Equal(first!.Id, again!.Id);
    }

    [Fact]
    public async Task Prunes_only_old_drafts_never_saved_versions()
    {
        var (service, repo) = Make();
        await service.KeepAsync("u1", "m1", new("saved", "keep me", null, Script), default);
        for (var i = 0; i < MovieScriptVersionService.DraftsKept + 5; i++)
            await service.KeepAsync("u1", "m1", new("draft", null, null, $"{Script}\n# edit {i}"), default);

        Assert.Equal(MovieScriptVersionService.DraftsKept, repo.Items.Count(v => v.Kind == "draft"));
        Assert.Single(repo.Items, v => v.Kind == "saved");
        // The newest drafts are the ones kept.
        Assert.Contains(repo.Items, v => v.Script.EndsWith($"# edit {MovieScriptVersionService.DraftsKept + 4}"));
        Assert.DoesNotContain(repo.Items, v => v.Script.EndsWith("# edit 0"));
    }

    [Theory]
    [InlineData("Bad Id", "draft", Script, "invalid-movie")]
    [InlineData("../etc", "draft", Script, "invalid-movie")]
    [InlineData("m1", "published", Script, "invalid-kind")]
    [InlineData("m1", "draft", "   ", "empty-script")]
    public async Task Refuses_bad_input(string movieId, string kind, string script, string code)
    {
        var (service, repo) = Make();
        var (version, problem) = await service.KeepAsync("u1", movieId, new(kind, null, null, script), default);

        Assert.Null(version);
        Assert.Equal(code, problem!.Code);
        Assert.Empty(repo.Items);
    }

    [Fact]
    public async Task Refuses_a_script_that_is_too_long()
    {
        var (service, _) = Make();
        var (_, problem) = await service.KeepAsync("u1", "m1", new("draft", null, null, new string('a', MovieScriptVersionService.MaxScriptChars + 1)), default);
        Assert.Equal("script-too-long", problem!.Code);
    }

    [Fact]
    public async Task Only_the_owner_can_open_a_version()
    {
        var (service, _) = Make();
        var (kept, _) = await service.KeepAsync("u1", "m1", new("saved", "mine", null, Script), default);

        Assert.NotNull(await service.GetAsync("u1", kept!.Id, default));
        Assert.Null(await service.GetAsync("u2", kept.Id, default));
        Assert.Empty((await service.ListAsync("u2", "m1", default))!);
    }

    [Fact]
    public async Task Lists_movies_newest_first_with_their_counts()
    {
        var (service, _) = Make();
        await service.KeepAsync("u1", "old", new("saved", "a", "Old one", Script), default);
        await service.KeepAsync("u1", "new", new("draft", null, "New one", Script), default);
        await service.KeepAsync("u1", "new", new("saved", "b", "New one", Script + "!"), default);

        var movies = await service.MoviesAsync("u1", default);

        Assert.Equal(["new", "old"], movies.Select(m => m.MovieId));
        Assert.Equal(2, movies[0].Versions);
        Assert.Equal(1, movies[0].Saved);
        Assert.Equal("New one", movies[0].Title);
    }

    [Fact]
    public void Reads_the_title_line_and_cleans_it()
    {
        Assert.Equal("Laddu Bhai", MovieScriptVersionService.TitleFromScript(Script));
        Assert.Null(MovieScriptVersionService.TitleFromScript("[CAST]: A | youth"));
    }

    [Fact]
    public async Task Renames_a_version_and_keeps_a_draft_as_saved_only_for_its_owner()
    {
        var (service, repo) = Make();
        var (draft, _) = await service.KeepAsync("u1", "m1", new("draft", null, null, Script), default);

        var (other, otherProblem) = await service.UpdateAsync("u2", draft!.Id, new("saved", "mine now"), default);
        Assert.Null(other);
        Assert.Null(otherProblem);
        Assert.Equal("draft", repo.Items[0].Kind);

        var (saved, problem) = await service.UpdateAsync("u1", draft.Id, new("saved", "  final cut  "), default);
        Assert.Null(problem);
        Assert.Equal("saved", saved!.Kind);
        Assert.Equal("final cut", saved.Label);

        var (_, bad) = await service.UpdateAsync("u1", draft.Id, new("deleted", null), default);
        Assert.Equal("invalid-kind", bad!.Code);
    }

    [Fact]
    public async Task Deletes_a_version_or_a_whole_movie_only_for_its_owner()
    {
        var (service, repo) = Make();
        var (a, _) = await service.KeepAsync("u1", "m1", new("saved", "one", null, Script), default);
        await service.KeepAsync("u1", "m1", new("saved", "two", null, Script + "!"), default);
        await service.KeepAsync("u1", "m2", new("saved", "other", null, Script), default);

        Assert.False(await service.DeleteAsync("u2", a!.Id, default));
        Assert.False(await service.DeleteAsync("u1", "not-an-id", default));
        Assert.True(await service.DeleteAsync("u1", a.Id, default));
        Assert.Equal(2, repo.Items.Count);

        Assert.Equal(0, await service.DeleteMovieAsync("u2", "m1", default));
        Assert.Equal(-1, await service.DeleteMovieAsync("u1", "Bad Id", default));
        Assert.Equal(1, await service.DeleteMovieAsync("u1", "m1", default));
        Assert.Equal("m2", Assert.Single(repo.Items).MovieId);
    }

    [Fact]
    public async Task Renames_a_movie_and_refuses_an_empty_name()
    {
        var (service, repo) = Make();
        await service.KeepAsync("u1", "m1", new("draft", null, null, Script), default);

        var (_, empty) = await service.RenameMovieAsync("u1", "m1", new("   "), default);
        Assert.Equal("empty-title", empty!.Code);
        var (changed, problem) = await service.RenameMovieAsync("u1", "m1", new("Pushpa 3D"), default);
        Assert.Null(problem);
        Assert.Equal(1, changed);
        Assert.Equal("Pushpa 3D", repo.Items[0].MovieTitle);
        Assert.Equal(0, (await service.RenameMovieAsync("u2", "m1", new("x"), default)).Changed);
    }
}
