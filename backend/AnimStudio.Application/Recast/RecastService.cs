using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.Ingest;

namespace AnimStudio.Application.Recast;

/// <summary>
/// "Video → our cast": turns a transcript imported into a project (a YouTube link, a subtitle file or pasted text)
/// into a draft of speakers, scenes, shots, emotions and actions, then writes it as a 3D script with the user's
/// characters. Rendering goes through the normal 3D render with the project id, so the project's 3D Kit applies.
/// Every call checks the project belongs to the caller and the transcript belongs to the project.
/// </summary>
public sealed class RecastService(
    IProjectRepository projects,
    IScriptRepository scripts,
    IIngestRepository ingests,
    RecastAiDirector director)
{
    public async Task<IReadOnlyList<RecastSource>> ListSourcesAsync(string projectId, string userId, CancellationToken ct)
    {
        await RequireProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        var all = await ingests.ListByProjectAsync(projectId, ct).ConfigureAwait(false);
        var list = await scripts.ListByProjectAsync(projectId, ct).ConfigureAwait(false);
        var byIngest = all.ToDictionary(i => i.Id, StringComparer.Ordinal);

        return [.. list
            .Where(s => s.ProjectId == projectId && byIngest.ContainsKey(s.IngestId))
            .OrderByDescending(s => s.CreatedAt)
            .Select(s =>
            {
                var ingest = byIngest[s.IngestId];
                var lines = s.Segments.Sum(g => g.Lines.Count);
                var total = s.Segments.Count == 0 ? 0 : s.Segments.Max(g => g.SourceEnd.TotalSeconds);
                return new RecastSource(s.Id, ingest.Id, TitleOf(ingest, s.CreatedAt), ingest.SourceKind.ToString(),
                    lines, Math.Round(total, 1), s.CreatedAt);
            })];
    }

    public async Task<RecastDraft> AnalyzeAsync(
        string projectId, string userId, string scriptId, bool useAi, string? providerId, CancellationToken ct)
    {
        var project = await RequireProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(scriptId)) throw new KeyNotFoundException();

        var script = await scripts.GetAsync(scriptId, ct).ConfigureAwait(false);
        if (script is null || script.ProjectId != projectId) throw new KeyNotFoundException();

        var ingest = string.IsNullOrEmpty(script.IngestId) ? null : await ingests.GetAsync(script.IngestId, ct).ConfigureAwait(false);
        var title = DraftTitle(ingest is not null && ingest.ProjectId == projectId ? ingest.SourceTitle : null, project.Name);

        var draft = RecastAnalyzer.Analyze(script, title);
        return useAi ? await director.DirectAsync(draft, projectId, userId, providerId, ct).ConfigureAwait(false) : draft;
    }

    public async Task<RecastComposeResult> ComposeAsync(string projectId, string userId, RecastComposeInput input, CancellationToken ct)
    {
        await RequireProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        return RecastComposer.Compose(input);
    }

    private static string TitleOf(TranscriptIngest ingest, DateTime createdAt) =>
        !string.IsNullOrWhiteSpace(ingest.SourceTitle) ? RecastAnalyzer.Clean(ingest.SourceTitle, 120)
        : $"{ingest.SourceKind} import {createdAt:yyyy-MM-dd HH:mm}";

    /// <summary>
    /// The title the video is rendered under: the source's own title (a YouTube video's name, say), else the project's
    /// name. The "PastedText import 2026-12-06 05:44" label only tells sources apart in the picker; it never goes on screen.
    /// </summary>
    public static string DraftTitle(string? sourceTitle, string? projectName) =>
        !string.IsNullOrWhiteSpace(sourceTitle) ? RecastAnalyzer.Clean(sourceTitle, 120)
        : !string.IsNullOrWhiteSpace(projectName) ? RecastAnalyzer.Clean(projectName, 120)
        : "Recast";

    private async Task<AnimStudio.Domain.Projects.Project> RequireProjectAsync(string projectId, string userId, CancellationToken ct)
    {
        var project = await projects.GetAsync(projectId, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        if (!string.Equals(project.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return project;
    }
}
