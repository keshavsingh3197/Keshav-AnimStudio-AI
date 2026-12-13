using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed record AutomationVideoTemplateUpsertRequest(
    string Name,
    IReadOnlyList<AutomationSourceType>? SourceTypes = null,
    AutomationVideoFormat? Format = null,
    string? PreferredVoiceId = null,
    string? BgmTheme = null,
    string? OpeningSfxFile = null,
    string? Description = null,
    bool? Enabled = null,
    int? SortOrder = null);

public sealed record CreateVideoTemplateFromSourceRequest(
    string? Name = null,
    string? RenderJobId = null,
    string? HandoffId = null,
    IReadOnlyList<AutomationSourceType>? SourceTypes = null,
    AutomationVideoFormat? Format = null,
    string? PreferredVoiceId = null,
    string? BgmTheme = null,
    string? OpeningSfxFile = null,
    string? Description = null);

public sealed record GenerateFromClipTemplatesRequest(
    IReadOnlyList<string>? TemplateIds = null,
    string? SpokenScript = null,
    string? VoiceId = null,
    string? StyleInstruction = null);

public sealed record SwapPostClipTemplateRequest(
    IReadOnlyList<string>? TemplateIds = null,
    bool ReuseExistingAudio = true);

public sealed record SeedVideoTemplatesResult(
    int CreatedCount,
    int SkippedExistingCount,
    IReadOnlyList<AutomationVideoTemplate> Templates,
    IReadOnlyList<string> Notes);

public sealed partial class EcosystemAutomationService
{
    private const long MaxTemplateVideoBytes = 512L * 1024 * 1024;

    private sealed record StarterClipSpec(
        string MatchPrefix,
        string FriendlyName,
        AutomationSourceType[] SourceTypes,
        AutomationVideoFormat Format,
        string PreferredVoiceId,
        string BgmTheme,
        string OpeningSfxFile,
        string Description);

    private static readonly StarterClipSpec[] StarterTemplateCatalog =
    [
        new("Zodiac_wheel_rotating_above_temple", "Sacred Zodiac Wheel & Temple Sky (9:16)",
            [AutomationSourceType.HinduPanchang, AutomationSourceType.DailyRashifal],
            AutomationVideoFormat.Vertical, "Orus", nameof(ProceduralSceneTheme.CosmosSacred3D), "om_chime.wav",
            "Rotating golden celestial zodiac wheel glowing above a sacred temple spire for Panchang & Rashifal."),
        new("Devotees_offering_water_to_sun", "Dawn Surya Arghya Offering (9:16)",
            [AutomationSourceType.HinduPanchang, AutomationSourceType.DailyRashifal, AutomationSourceType.HinduFestival],
            AutomationVideoFormat.Vertical, "Orus", nameof(ProceduralSceneTheme.CosmosSacred3D), "om_chime.wav",
            "Golden sunrise river ghat scene showing sacred Surya Arghya water offering."),
        new("Scroll_unrolls_on_puja_table", "Panchang Scroll & Puja Lamp (9:16)",
            [AutomationSourceType.HinduPanchang, AutomationSourceType.DailyKatha],
            AutomationVideoFormat.Vertical, "Kore", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "om_chime.wav",
            "Carved temple stone puja table with marigolds, lit brass diya, and unrolling Panchang scroll."),
        new("Shiva_temple_courtyard_twilight", "Shiva Temple Courtyard Twilight (9:16)",
            [AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha, AutomationSourceType.DevotionalPrarthana],
            AutomationVideoFormat.Vertical, "Kore", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "temple_bell.wav",
            "Serene twilight courtyard at a Shiv mandir for Pradosh Vrat, Shivratri & Devotional Reels."),
        new("Temple_bells_swaying_at_dawn", "Dawn Brass Temple Bells (9:16)",
            [AutomationSourceType.HinduFestival, AutomationSourceType.HinduPanchang, AutomationSourceType.DevotionalPrarthana],
            AutomationVideoFormat.Vertical, "Kore", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "temple_bell.wav",
            "Sunlight beams illuminating swaying brass temple bells during dawn aarti."),
        new("Devotees_lighting_diyas_on_Ganga", "Floating Ganga Aarti Diyas (9:16)",
            [AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha, AutomationSourceType.DevotionalPrarthana],
            AutomationVideoFormat.Vertical, "Kore", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "aarti_cymbal.wav",
            "Devotees placing lotus flower and earthen diyas onto tranquil river waters."),
        new("Vishnu_temple_at_golden_dawn", "Vishnu Temple Golden Sunrise (9:16)",
            [AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha, AutomationSourceType.DevotionalPrarthana],
            AutomationVideoFormat.Vertical, "Orus", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "shankh_blow.wav",
            "Grand sunlit Vishnu temple complex at golden sunrise for Ekadashi & Bhakti Shorts."),
        new("Glowing_globe_rotating_above_books", "History Globe & Illuminated Annals (9:16)",
            [AutomationSourceType.AajKaItihaas, AutomationSourceType.EcosystemSpotlight],
            AutomationVideoFormat.Vertical, "Charon", nameof(ProceduralSceneTheme.HistoryChronicle3D), "dramatic_thud.wav",
            "Holographic rotating globe and archival chronicle glow for Aaj Ka Itihaas documentary Shorts."),
        new("Coastal_patrol_ships_cruising_sea", "Naval Fleet Ocean Patrol (9:16)",
            [AutomationSourceType.AajKaItihaas],
            AutomationVideoFormat.Vertical, "Fenrir", nameof(ProceduralSceneTheme.HistoryChronicle3D), "dramatic_thud.wav",
            "Naval patrol ships crossing deep ocean waves for Indian historical defense features."),
        new("Creator_workstation_with_floatin", "AI Creator Studio Workstation (9:16)",
            [AutomationSourceType.EcosystemSpotlight, AutomationSourceType.Pratiyogita, AutomationSourceType.CustomPrompt],
            AutomationVideoFormat.Vertical, "Puck", nameof(ProceduralSceneTheme.NeonCyberGrid3D), "break_whoosh.wav",
            "Glowing holographic creator editing studio monitor setup for AnimStudio & ecosystem promos."),
        new("Lord_Vishnu_blessing_meditating", "Vishnu Blessing Meditating Sage (16:9)",
            [AutomationSourceType.DailyKatha, AutomationSourceType.HinduFestival, AutomationSourceType.DevotionalPrarthana],
            AutomationVideoFormat.Wide, "Orus", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "shankh_blow.wav",
            "Widescreen 3D cinematic vision of Lord Vishnu blessing a meditating devotee at dawn."),
        new("Sage_Narada_playing_golden_veena", "Devarchi Narada Playing Veena (16:9)",
            [AutomationSourceType.DailyKatha, AutomationSourceType.HinduPanchang],
            AutomationVideoFormat.Wide, "Orus", nameof(ProceduralSceneTheme.VedicTempleSunrise3D), "om_chime.wav",
            "Widescreen celestial scene featuring Devarshi Narada strumming a golden veena."),
        new("Naval_vessels_cruising_open_sea", "Open Ocean Naval Fleet (16:9)",
            [AutomationSourceType.AajKaItihaas],
            AutomationVideoFormat.Wide, "Fenrir", nameof(ProceduralSceneTheme.HistoryChronicle3D), "dramatic_thud.wav",
            "Widescreen documentary naval fleet shot for full 16:9 History episodes.")
    ];

    public Task<IReadOnlyList<AutomationVideoTemplate>> ListVideoTemplatesAsync(
        string userId,
        CancellationToken ct = default) =>
        repository.ListVideoTemplatesAsync(userId, ct);

    public async Task<AutomationVideoTemplate> CreateVideoTemplateFromUploadAsync(
        string userId,
        Stream content,
        long length,
        string fileName,
        AutomationVideoTemplateUpsertRequest request,
        CancellationToken ct = default)
    {
        if (length <= 0)
            throw EditingException.Invalid("template-empty", "Choose a non-empty MP4/MOV/WebM clip file.");
        if (length > MaxTemplateVideoBytes)
            throw EditingException.Invalid("template-too-large", "Clip template cannot exceed 512 MB.");
        if (string.IsNullOrWhiteSpace(request.Name))
            throw EditingException.Invalid("template-name-required", "Give this video clip template a clear name.");

        var ext = Path.GetExtension(fileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedVideoExtensions.Contains(ext))
            throw EditingException.Invalid("template-format", "Upload an MP4, MOV, WebM, MKV, or M4V video clip.");

        var tempFile = Path.Combine(Path.GetTempPath(), $"animstudio-tpl-up-{Guid.NewGuid():n}{ext}");
        try
        {
            await using (var fs = new FileStream(tempFile, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                await content.CopyToAsync(fs, ct).ConfigureAwait(false);

            return await SaveFileAsVideoTemplateAsync(
                userId,
                tempFile,
                fileName,
                request,
                ct).ConfigureAwait(false);
        }
        finally
        {
            try { if (File.Exists(tempFile)) File.Delete(tempFile); } catch { }
        }
    }

    public async Task<AutomationVideoTemplate> CreateVideoTemplateFromSourceAsync(
        string userId,
        CreateVideoTemplateFromSourceRequest request,
        CancellationToken ct = default)
    {
        var tempFile = Path.Combine(Path.GetTempPath(), $"animstudio-tpl-src-{Guid.NewGuid():n}.mp4");
        try
        {
            string sourceLabel;
            AutomationVideoFormat? inferredFormat = request.Format;

            if (!string.IsNullOrWhiteSpace(request.RenderJobId))
            {
                var job = await renderJobs.GetAsync(request.RenderJobId.Trim(), ct).ConfigureAwait(false)
                    ?? throw new KeyNotFoundException("Render job not found.");
                if (!string.IsNullOrWhiteSpace(job.ProjectId))
                {
                    var proj = await projects.GetAsync(job.ProjectId, ct).ConfigureAwait(false);
                    if (proj is not null && !string.Equals(proj.UserId, userId, StringComparison.Ordinal))
                        throw new UnauthorizedAccessException();
                }
                else if (!string.Equals(job.UserId, userId, StringComparison.Ordinal))
                {
                    throw new UnauthorizedAccessException();
                }

                if (string.IsNullOrWhiteSpace(job.OutputStorageKey))
                    throw EditingException.Invalid("render-missing", "The chosen render has no output video yet.");

                await using var stream = await objectStore.OpenAsync(job.OutputStorageKey, ct).ConfigureAwait(false)
                    ?? throw EditingException.Invalid("render-missing", "Rendered video file was not found in storage.");
                await using (var fs = new FileStream(tempFile, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                    await stream.CopyToAsync(fs, ct).ConfigureAwait(false);

                sourceLabel = string.IsNullOrWhiteSpace(job.Name) ? $"Render {job.Id}" : job.Name;
                inferredFormat ??= job.Height > job.Width ? AutomationVideoFormat.Vertical
                    : job.Width > job.Height ? AutomationVideoFormat.Wide
                    : AutomationVideoFormat.CommunityPost;
            }
            else if (!string.IsNullOrWhiteSpace(request.HandoffId))
            {
                var handoff = await handoffs.GetAsync(request.HandoffId.Trim(), ct).ConfigureAwait(false)
                    ?? throw new KeyNotFoundException("Drive library clip not found.");
                if (!string.Equals(handoff.UserId, userId, StringComparison.Ordinal))
                    throw new UnauthorizedAccessException();
                if (string.IsNullOrWhiteSpace(handoff.DriveFileId) || handoff.DriveMissing)
                    throw EditingException.Invalid("drive-file-missing", "The chosen Drive clip has no downloadable file.");

                var driveTarget = new DriveTarget(userId, handoff.DriveChannelId, handoff.DriveFolderName);
                var driveToken = await driveStore.GetAccessTokenAsync(driveTarget, ct).ConfigureAwait(false);
                await driveClient.DownloadAsync(driveToken, handoff.DriveFileId, _ =>
                    Task.FromResult<Stream>(new FileStream(tempFile, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true)),
                    ct).ConfigureAwait(false);

                sourceLabel = handoff.Title;
            }
            else
            {
                throw EditingException.Invalid("source-required", "Provide either a finished RenderJob ID or a Drive Library clip ID.");
            }

            var templateName = !string.IsNullOrWhiteSpace(request.Name) ? request.Name.Trim() : sourceLabel;
            return await SaveFileAsVideoTemplateAsync(
                userId,
                tempFile,
                sourceLabel,
                new AutomationVideoTemplateUpsertRequest(
                    Name: templateName,
                    SourceTypes: request.SourceTypes,
                    Format: inferredFormat,
                    PreferredVoiceId: request.PreferredVoiceId,
                    BgmTheme: request.BgmTheme,
                    OpeningSfxFile: request.OpeningSfxFile,
                    Description: request.Description),
                ct).ConfigureAwait(false);
        }
        finally
        {
            try { if (File.Exists(tempFile)) File.Delete(tempFile); } catch { }
        }
    }

    public async Task<AutomationVideoTemplate> UpdateVideoTemplateAsync(
        string userId,
        string templateId,
        AutomationVideoTemplateUpsertRequest request,
        CancellationToken ct = default)
    {
        var existing = await LoadOwnedVideoTemplateAsync(userId, templateId, ct).ConfigureAwait(false);

        if (!string.IsNullOrWhiteSpace(request.Name))
            existing.Name = request.Name.Trim();
        if (request.Description is not null)
            existing.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        if (request.SourceTypes is not null)
            existing.SourceTypes = [.. request.SourceTypes.Distinct()];
        if (request.Format.HasValue && Enum.IsDefined(request.Format.Value))
            existing.Format = request.Format.Value;
        if (request.PreferredVoiceId is not null)
            existing.PreferredVoiceId = string.IsNullOrWhiteSpace(request.PreferredVoiceId) ? null : request.PreferredVoiceId.Trim();
        if (!string.IsNullOrWhiteSpace(request.BgmTheme))
            existing.BgmTheme = request.BgmTheme.Trim();
        if (request.OpeningSfxFile is not null)
            existing.OpeningSfxFile = string.IsNullOrWhiteSpace(request.OpeningSfxFile) ? null : request.OpeningSfxFile.Trim();
        if (request.Enabled.HasValue)
            existing.Enabled = request.Enabled.Value;
        if (request.SortOrder.HasValue)
            existing.SortOrder = request.SortOrder.Value;

        existing.UpdatedAtUtc = UtcNow;
        await repository.UpsertVideoTemplateAsync(existing, ct).ConfigureAwait(false);
        return existing;
    }

    public async Task DeleteVideoTemplateAsync(
        string userId,
        string templateId,
        CancellationToken ct = default)
    {
        var existing = await LoadOwnedVideoTemplateAsync(userId, templateId, ct).ConfigureAwait(false);
        await repository.DeleteVideoTemplateAsync(existing.Id, ct).ConfigureAwait(false);
        if (!string.IsNullOrWhiteSpace(existing.StorageKey))
        {
            try { await objectStore.DeleteAsync(existing.StorageKey, ct).ConfigureAwait(false); } catch { }
        }
    }

    public async Task<(Stream Stream, string FileName)?> OpenVideoTemplateStreamAsync(
        string userId,
        string templateId,
        CancellationToken ct = default)
    {
        var template = await LoadOwnedVideoTemplateAsync(userId, templateId, ct).ConfigureAwait(false);
        var stream = await objectStore.OpenAsync(template.StorageKey, ct).ConfigureAwait(false);
        if (stream is null) return null;
        var cleanName = Regex.Replace(template.Name, @"[^a-zA-Z0-9_\-]+", "_").Trim('_');
        return (stream, $"{(string.IsNullOrWhiteSpace(cleanName) ? template.Id : cleanName)}.mp4");
    }

    /// <summary>
    /// Scans local Flow downloads (if running locally) and the user's connected Drive library for curated
    /// Flow clip templates, registers missing ones permanently in Studio storage, and returns the updated library.
    /// </summary>
    public async Task<SeedVideoTemplatesResult> SeedStarterVideoTemplatesAsync(
        string userId,
        CancellationToken ct = default)
    {
        var existing = (await repository.ListVideoTemplatesAsync(userId, ct).ConfigureAwait(false)).ToList();
        var existingNames = existing.Select(t => t.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var existingSources = existing.Select(t => t.SourceClipLabel).ToHashSet(StringComparer.OrdinalIgnoreCase);

        var notes = new List<string>();
        var created = 0;
        var skipped = 0;

        var downloadsDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
        var localMp4s = Directory.Exists(downloadsDir)
            ? Directory.EnumerateFiles(downloadsDir, "*1080p*.mp4", SearchOption.TopDirectoryOnly)
                .OrderBy(f => Path.GetFileName(f).Contains(" (1)", StringComparison.Ordinal) ? 1 : 0)
                .ThenBy(f => f, StringComparer.OrdinalIgnoreCase)
                .ToList()
            : [];

        var driveHandoffs = (await handoffs.ListByUserAsync(userId, null, 200, ct).ConfigureAwait(false))
            .Where(h => h.State != PhoneHandoffState.Cancelled && !h.DriveMissing && h.DriveFileId is not null)
            .ToList();

        foreach (var spec in StarterTemplateCatalog)
        {
            if (existingNames.Contains(spec.FriendlyName))
            {
                skipped++;
                continue;
            }

            var localMatch = localMp4s.FirstOrDefault(path =>
            {
                var fn = Path.GetFileNameWithoutExtension(path);
                return fn.StartsWith(spec.MatchPrefix, StringComparison.OrdinalIgnoreCase)
                    && !fn.Contains(" (1)", StringComparison.Ordinal)
                    && !existingSources.Contains(Path.GetFileName(path));
            });

            if (localMatch is not null && File.Exists(localMatch))
            {
                var saved = await SaveFileAsVideoTemplateAsync(
                    userId,
                    localMatch,
                    Path.GetFileName(localMatch),
                    new AutomationVideoTemplateUpsertRequest(
                        Name: spec.FriendlyName,
                        SourceTypes: spec.SourceTypes,
                        Format: spec.Format,
                        PreferredVoiceId: spec.PreferredVoiceId,
                        BgmTheme: spec.BgmTheme,
                        OpeningSfxFile: spec.OpeningSfxFile,
                        Description: spec.Description),
                    ct).ConfigureAwait(false);
                existing.Add(saved);
                existingNames.Add(saved.Name);
                existingSources.Add(saved.SourceClipLabel);
                created++;
                continue;
            }

            var driveMatch = driveHandoffs.FirstOrDefault(h =>
                h.Title.Contains(spec.MatchPrefix.Replace('_', ' '), StringComparison.OrdinalIgnoreCase)
                || h.Title.Contains(spec.MatchPrefix, StringComparison.OrdinalIgnoreCase));
            if (driveMatch is not null)
            {
                try
                {
                    var saved = await CreateVideoTemplateFromSourceAsync(
                        userId,
                        new CreateVideoTemplateFromSourceRequest(
                            Name: spec.FriendlyName,
                            HandoffId: driveMatch.Id,
                            SourceTypes: spec.SourceTypes,
                            Format: spec.Format,
                            PreferredVoiceId: spec.PreferredVoiceId,
                            BgmTheme: spec.BgmTheme,
                            OpeningSfxFile: spec.OpeningSfxFile,
                            Description: spec.Description),
                        ct).ConfigureAwait(false);
                    existing.Add(saved);
                    existingNames.Add(saved.Name);
                    created++;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    notes.Add($"Could not import '{spec.FriendlyName}' from Drive: {ex.Message}");
                }
            }
        }

        if (created == 0 && skipped == 0)
            notes.Add("No Flow starter MP4 files were found in Downloads or Drive yet. Upload your own MP4/MOV clips directly above to add templates.");

        var finalList = await repository.ListVideoTemplatesAsync(userId, ct).ConfigureAwait(false);
        return new SeedVideoTemplatesResult(created, skipped, finalList, notes);
    }

    public async Task<AutomationPost> GenerateFromClipTemplatesAsync(
        string userId,
        string postId,
        GenerateFromClipTemplatesRequest? request = null,
        CancellationToken ct = default)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");

        var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
        var attached = await TryAttachClipTemplateVoiceoverAsync(
            userId,
            post,
            rule,
            request?.TemplateIds,
            request?.SpokenScript,
            request?.VoiceId,
            request?.StyleInstruction,
            throwIfNoTemplates: true,
            ct).ConfigureAwait(false);

        if (!attached)
            throw EditingException.Invalid("clip-templates-missing", "Add at least one Video Clip Template in the Clip Templates tab first.");

        return post;
    }

    /// <summary>
    /// Swaps ONLY the background Video Clip Template for an existing post and re-renders the MP4 video,
    /// keeping Title, Script, Description, Tags, Schedule, and Thumbnail completely untouched.
    /// Reuses the existing narration + BGM audio stream whenever available (zero extra TTS cost).
    /// </summary>
    public async Task<AutomationPost> SwapPostClipTemplateAsync(
        string userId,
        string postId,
        SwapPostClipTemplateRequest? request = null,
        CancellationToken ct = default)
    {
        request ??= new SwapPostClipTemplateRequest();
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot swap video template once uploading or published.");

        if (shortVoiceoverEnricher is null)
            throw EditingException.Invalid("voiceover-unavailable", "Video template enricher is not configured.");

        var allTemplates = await repository.ListVideoTemplatesAsync(userId, ct).ConfigureAwait(false);
        var requestedIds = (request.TemplateIds ?? [])
            .Where(id => !string.IsNullOrWhiteSpace(id) && !string.Equals(id.Trim(), "auto", StringComparison.OrdinalIgnoreCase))
            .Select(id => id.Trim())
            .Distinct(StringComparer.Ordinal)
            .ToList();

        IReadOnlyList<AutomationVideoTemplate> chosen;
        if (requestedIds.Count > 0)
        {
            chosen = SelectTemplatesForPost(allTemplates, post.SourceType, post.Format, requestedIds, maxClips: 3);
        }
        else
        {
            // Auto switch: prefer an enabled matching template different from the currently used one when available.
            var excludeSet = post.SelectedClipTemplateIds.ToHashSet(StringComparer.Ordinal);
            var alternatePool = excludeSet.Count > 0
                ? allTemplates.Where(t => !excludeSet.Contains(t.Id)).ToList()
                : allTemplates;
            chosen = SelectTemplatesForPost(alternatePool, post.SourceType, post.Format, explicitTemplateIds: null, maxClips: 3);
            if (chosen.Count == 0)
                chosen = SelectTemplatesForPost(allTemplates, post.SourceType, post.Format, explicitTemplateIds: null, maxClips: 3);
        }

        if (chosen.Count == 0)
            throw EditingException.Invalid("clip-templates-missing",
                $"No enabled {post.Format} Clip Templates matched {post.SourceType}. Upload or enable a clip template first.");

        var hasExistingVideo = !string.IsNullOrWhiteSpace(post.AttachedRenderJobId) || !string.IsNullOrWhiteSpace(post.AttachedHandoffId);
        if (request.ReuseExistingAudio && hasExistingVideo)
        {
            var lang = string.Equals(post.Language, "en", StringComparison.OrdinalIgnoreCase) ? "en" : "hi";
            var rawScript = !string.IsNullOrWhiteSpace(post.Script)
                ? post.Script.Trim()
                : (!string.IsNullOrWhiteSpace(post.SourceSummary) ? post.SourceSummary.Trim() : post.Title.Trim());
            if (post.Format != AutomationVideoFormat.Wide)
                rawScript = TrimSpokenScriptForShort(rawScript, lang);

            var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-swapcliptpl-{Guid.NewGuid():n}");
            Directory.CreateDirectory(workDir);
            try
            {
                var existingVideoPath = Path.Combine(workDir, "existing_source.mp4");
                await MaterializePostSourceVideoAsync(userId, post, existingVideoPath, ct).ConfigureAwait(false);

                var localClips = new List<string>(chosen.Count);
                for (var i = 0; i < chosen.Count; i++)
                {
                    var tpl = chosen[i];
                    await using var stream = await objectStore.OpenAsync(tpl.StorageKey, ct).ConfigureAwait(false);
                    if (stream is null) continue;

                    var clipPath = Path.Combine(workDir, $"tpl_{i:D2}.mp4");
                    await using (var fs = new FileStream(clipPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                        await stream.CopyToAsync(fs, ct).ConfigureAwait(false);
                    localClips.Add(clipPath);
                }

                if (localClips.Count > 0)
                {
                    var (outWidth, outHeight) = post.Format switch
                    {
                        AutomationVideoFormat.Wide => (1920, 1080),
                        AutomationVideoFormat.CommunityPost => (1080, 1080),
                        _ => (1080, 1920)
                    };
                    var (bannerTitle, bannerSubtitle) = ResolveClipTemplateBannerCopy(post, lang);
                    var swappedOutPath = Path.Combine(workDir, "swapped_template.mp4");

                    var swapped = await shortVoiceoverEnricher.SwapVisualsKeepingAudioAsync(new SwapVisualsRequest(
                        SourceVideoPaths: localClips,
                        ExistingAudioSourceVideoPath: existingVideoPath,
                        OutputMp4Path: swappedOutPath,
                        SpokenScript: rawScript,
                        Language: lang,
                        TargetWidth: outWidth,
                        TargetHeight: outHeight,
                        TopBannerTitle: bannerTitle,
                        TopBannerSubtitle: bannerSubtitle), ct).ConfigureAwait(false);

                    if (swapped is not null)
                    {
                        var namesSummary = FormatClipTemplateSummary(chosen);
                        post.VisualEngine = AutomationVisualEngine.ClipTemplateVoiceover;
                        post.SelectedClipTemplateIds = [.. chosen.Select(c => c.Id)];
                        post.SelectedClipTemplateName = namesSummary;

                        var jobId = await PersistVoicedRenderAsync(
                            userId,
                            post,
                            swappedOutPath,
                            swapped,
                            outWidth,
                            outHeight,
                            labelPrefix: "Clip Template Swapped",
                            sourceLabel: $"Clip Template ({namesSummary}) • Audio Preserved",
                            ct).ConfigureAwait(false);

                        var now = UtcNow;
                        foreach (var tpl in chosen)
                        {
                            tpl.UseCount++;
                            tpl.LastUsedAtUtc = now;
                            tpl.UpdatedAtUtc = now;
                            await repository.UpsertVideoTemplateAsync(tpl, ct).ConfigureAwait(false);
                        }

                        logger.LogInformation(
                            "Swapped clip template on post {PostId} to {Templates} keeping existing audio ({Duration:0.0}s) as RenderJob {JobId}.",
                            post.Id, namesSummary, swapped.DurationSeconds, jobId);

                        return post;
                    }
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Fast audio-preserving template swap fell back to full clip-template synthesis for post {PostId}.", post.Id);
            }
            finally
            {
                try { Directory.Delete(workDir, recursive: true); } catch { }
            }
        }

        // Seamless fallback when no video/audio exists yet or fresh TTS was explicitly requested (still keeps SEO/tags/schedule/thumbnail untouched).
        var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
        var attached = await TryAttachClipTemplateVoiceoverAsync(
            userId,
            post,
            rule,
            explicitTemplateIds: [.. chosen.Select(c => c.Id)],
            spokenScriptOverride: null,
            voiceIdOverride: null,
            styleInstruction: null,
            throwIfNoTemplates: true,
            ct).ConfigureAwait(false);

        if (!attached)
            throw EditingException.Invalid("clip-templates-missing", "Add at least one Video Clip Template in the Clip Templates tab first.");

        return post;
    }

    private async Task<bool> TryAttachClipTemplateVoiceoverAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        IReadOnlyList<string>? explicitTemplateIds,
        string? spokenScriptOverride,
        string? voiceIdOverride,
        string? styleInstruction,
        bool throwIfNoTemplates,
        CancellationToken ct)
    {
        if (shortVoiceoverEnricher is null)
        {
            if (throwIfNoTemplates)
                throw EditingException.Invalid("voiceover-unavailable", "Gemini voiceover enricher is not configured.");
            return false;
        }

        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var allTemplates = await repository.ListVideoTemplatesAsync(userId, ct).ConfigureAwait(false);

        IReadOnlyList<string>? requestedIds = explicitTemplateIds is { Count: > 0 }
            ? explicitTemplateIds
            : post.SelectedClipTemplateIds is { Count: > 0 }
                ? post.SelectedClipTemplateIds
                : (post.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal
                   && !string.IsNullOrWhiteSpace(settings.PanchangDefaultClipTemplateId))
                    ? [settings.PanchangDefaultClipTemplateId.Trim()]
                    : null;

        var chosen = SelectTemplatesForPost(allTemplates, post.SourceType, post.Format, requestedIds, maxClips: 3);
        if (chosen.Count == 0 && requestedIds is { Count: > 0 } && explicitTemplateIds is not { Count: > 0 })
        {
            // Stored default/pinned template may have been deleted; gracefully fall back to automatic selection.
            chosen = SelectTemplatesForPost(allTemplates, post.SourceType, post.Format, explicitTemplateIds: null, maxClips: 3);
        }

        if (chosen.Count == 0)
        {
            if (throwIfNoTemplates)
                throw EditingException.Invalid("clip-templates-missing",
                    $"No enabled {post.Format} Clip Templates matched {post.SourceType}. Upload a clip template or enable one first.");
            return false;
        }

        var lang = string.Equals(post.Language, "en", StringComparison.OrdinalIgnoreCase) ? "en" : "hi";
        var rawScript = !string.IsNullOrWhiteSpace(spokenScriptOverride)
            ? spokenScriptOverride.Trim()
            : (!string.IsNullOrWhiteSpace(post.Script)
                ? post.Script.Trim()
                : (!string.IsNullOrWhiteSpace(post.SourceSummary) ? post.SourceSummary.Trim() : post.Title.Trim()));
        if (post.Format != AutomationVideoFormat.Wide)
            rawScript = TrimSpokenScriptForShort(rawScript, lang);

        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-cliptpl-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);
        try
        {
            var localClips = new List<string>(chosen.Count);
            for (var i = 0; i < chosen.Count; i++)
            {
                var tpl = chosen[i];
                await using var stream = await objectStore.OpenAsync(tpl.StorageKey, ct).ConfigureAwait(false);
                if (stream is null) continue;

                var clipPath = Path.Combine(workDir, $"tpl_{i:D2}.mp4");
                await using (var fs = new FileStream(clipPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                    await stream.CopyToAsync(fs, ct).ConfigureAwait(false);
                localClips.Add(clipPath);
            }

            if (localClips.Count == 0)
                return false;

            var primary = chosen[0];
            var voiceId = !string.IsNullOrWhiteSpace(voiceIdOverride)
                ? voiceIdOverride.Trim()
                : (!string.IsNullOrWhiteSpace(primary.PreferredVoiceId)
                    ? primary.PreferredVoiceId!.Trim()
                    : ResolveDefaultVoiceForPost(post, lang));

            var bgmTheme = Enum.TryParse<ProceduralSceneTheme>(primary.BgmTheme, ignoreCase: true, out var parsedTheme)
                && parsedTheme != ProceduralSceneTheme.Auto
                ? parsedTheme
                : ResolveVoiceoverTheme(post);

            var sfxPath = ResolveTemplateOpeningSfx(primary.OpeningSfxFile) ?? ResolveOpeningSfxPath(post);
            var (outWidth, outHeight) = post.Format switch
            {
                AutomationVideoFormat.Wide => (1920, 1080),
                AutomationVideoFormat.CommunityPost => (1080, 1080),
                _ => (1080, 1920)
            };

            var (bannerTitle, bannerSubtitle) = ResolveClipTemplateBannerCopy(post, lang);
            var voicedOutPath = Path.Combine(workDir, "voiced_template.mp4");
            var enriched = await shortVoiceoverEnricher.EnrichAsync(new ShortVoiceoverRequest(
                SourceVideoPaths: localClips,
                OutputMp4Path: voicedOutPath,
                SpokenScript: rawScript,
                Language: lang,
                VoiceId: voiceId,
                StyleInstruction: styleInstruction,
                BgmTheme: bgmTheme,
                OpeningSfxPath: sfxPath,
                TargetWidth: outWidth,
                TargetHeight: outHeight,
                UserId: userId,
                TopBannerTitle: bannerTitle,
                TopBannerSubtitle: bannerSubtitle), ct).ConfigureAwait(false);

            post.VisualEngine = AutomationVisualEngine.ClipTemplateVoiceover;
            var namesSummary = FormatClipTemplateSummary(chosen);
            post.SelectedClipTemplateIds = [.. chosen.Select(c => c.Id)];
            post.SelectedClipTemplateName = namesSummary;

            var jobId = await PersistVoicedRenderAsync(
                userId,
                post,
                voicedOutPath,
                enriched,
                outWidth,
                outHeight,
                labelPrefix: "Clip Template + Gemini",
                sourceLabel: $"Clip Templates ({namesSummary}) + {enriched.VoiceId}",
                ct).ConfigureAwait(false);

            var now = UtcNow;
            foreach (var tpl in chosen)
            {
                tpl.UseCount++;
                tpl.LastUsedAtUtc = now;
                tpl.UpdatedAtUtc = now;
                await repository.UpsertVideoTemplateAsync(tpl, ct).ConfigureAwait(false);
            }

            logger.LogInformation(
                "Generated {Format} post {PostId} from {Count} clip template(s) + Gemini {Voice} ({Duration:0.0}s) as RenderJob {JobId}.",
                post.Format, post.Id, chosen.Count, enriched.VoiceId, enriched.DurationSeconds, jobId);

            return true;
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    public static IReadOnlyList<AutomationVideoTemplate> SelectTemplatesForPost(
        IReadOnlyList<AutomationVideoTemplate> allTemplates,
        AutomationSourceType sourceType,
        AutomationVideoFormat format,
        IReadOnlyList<string>? explicitTemplateIds = null,
        int maxClips = 3)
    {
        if (allTemplates.Count == 0 || maxClips <= 0) return [];

        if (explicitTemplateIds is { Count: > 0 })
        {
            var byId = allTemplates.ToDictionary(t => t.Id, StringComparer.Ordinal);
            var manual = new List<AutomationVideoTemplate>();
            foreach (var id in explicitTemplateIds)
            {
                if (!string.IsNullOrWhiteSpace(id) && byId.TryGetValue(id.Trim(), out var tpl))
                    manual.Add(tpl);
            }
            if (manual.Count > 0) return manual.Take(maxClips).ToList();
        }

        var candidates = allTemplates
            .Where(t => t.Enabled && t.Format == format && !string.IsNullOrWhiteSpace(t.StorageKey))
            .ToList();
        if (candidates.Count == 0)
            candidates = [.. allTemplates.Where(t => t.Enabled && !string.IsNullOrWhiteSpace(t.StorageKey))];
        if (candidates.Count == 0) return [];

        var exact = candidates
            .Where(t => t.SourceTypes.Contains(sourceType))
            .OrderBy(t => t.UseCount)
            .ThenBy(t => t.LastUsedAtUtc ?? DateTime.MinValue)
            .ThenBy(t => t.SortOrder)
            .ToList();
        if (exact.Count > 0)
            return exact.Take(maxClips).ToList();

        var related = RelatedSourceTypes(sourceType);
        var close = candidates
            .Where(t => t.SourceTypes.Any(st => related.Contains(st)) || t.SourceTypes.Count == 0)
            .OrderBy(t => t.SourceTypes.Count == 0 ? 1 : 0)
            .ThenBy(t => t.UseCount)
            .ThenBy(t => t.LastUsedAtUtc ?? DateTime.MinValue)
            .ThenBy(t => t.SortOrder)
            .ToList();
        if (close.Count > 0)
            return close.Take(maxClips).ToList();

        return [];
    }

    internal static string FormatClipTemplateSummary(IReadOnlyList<AutomationVideoTemplate> chosen)
    {
        if (chosen.Count == 0) return "Auto Rotate";
        var summary = string.Join(" + ", chosen.Select(c => c.Name.Split('(')[0].Trim()).Take(2));
        if (chosen.Count > 2) summary += $" (+{chosen.Count - 2})";
        return summary;
    }

    internal static (List<string> Ids, string? DisplayName) ResolvePlannedClipTemplatePreview(
        IReadOnlyList<AutomationVideoTemplate> allTemplates,
        AutomationSourceType sourceType,
        AutomationVideoFormat format,
        string? defaultPanchangTemplateId)
    {
        if (allTemplates.Count == 0) return ([], null);

        var isPanchangLike = sourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal;
        if (isPanchangLike && !string.IsNullOrWhiteSpace(defaultPanchangTemplateId))
        {
            var pinned = SelectTemplatesForPost(allTemplates, sourceType, format, [defaultPanchangTemplateId.Trim()], maxClips: 1);
            if (pinned.Count > 0)
                return ([pinned[0].Id], FormatClipTemplateSummary(pinned));
        }

        var autoPick = SelectTemplatesForPost(allTemplates, sourceType, format, explicitTemplateIds: null, maxClips: 3);
        if (autoPick.Count == 0) return ([], null);
        // Leave SelectedClipTemplateIds empty when in Auto mode so runtime rotation still picks least-used,
        // while displaying the exact preview name to the user before generation!
        return ([], $"Auto: {FormatClipTemplateSummary(autoPick)}");
    }

    private static HashSet<AutomationSourceType> RelatedSourceTypes(AutomationSourceType sourceType) => sourceType switch
    {
        AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal =>
            [AutomationSourceType.HinduPanchang, AutomationSourceType.DailyRashifal, AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha],
        AutomationSourceType.HinduFestival or AutomationSourceType.DailyKatha or AutomationSourceType.DevotionalPrarthana =>
            [AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha, AutomationSourceType.DevotionalPrarthana, AutomationSourceType.HinduPanchang],
        AutomationSourceType.Pratiyogita or AutomationSourceType.EcosystemSpotlight =>
            [AutomationSourceType.Pratiyogita, AutomationSourceType.EcosystemSpotlight, AutomationSourceType.CustomPrompt],
        _ => []
    };

    private static (string? Title, string? Subtitle) ResolveClipTemplateBannerCopy(AutomationPost post, string language)
    {
        if (post.SourceType is not (AutomationSourceType.HinduPanchang or AutomationSourceType.HinduFestival or AutomationSourceType.DailyRashifal))
            return (null, null);

        var isHindi = !string.Equals(language, "en", StringComparison.OrdinalIgnoreCase);
        var dateInfo = PanchangSearchFormatter.ParseDateInfo(post.DateKey);

        if (post.SourceType == AutomationSourceType.HinduPanchang)
        {
            var topTitle = !string.IsNullOrWhiteSpace(post.HeaderBannerText)
                && !post.HeaderBannerText.StartsWith("TODAY'S HINDU PANCHANG", StringComparison.OrdinalIgnoreCase)
                ? post.HeaderBannerText.Trim()
                : (isHindi
                    ? $"आज का पंचांग • {dateInfo.HindiDate} ({dateInfo.HindiWeekday})"
                    : $"AAJ KA PANCHANG • {dateInfo.ShortEnglishDate.ToUpperInvariant()}");
            // Keep top banner subtitle concise (no mid-sentence "..." cutoff on mobile 9:16).
            var titleParts = (post.Title ?? string.Empty).Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            var focusFromTitle = titleParts.Length >= 2
                ? titleParts[1].Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)[0].Trim()
                : string.Empty;
            var combinedText = $"{post.SourceSummary}\n{post.Script}\n{post.Description}";
            var hasActivePanchak = !string.IsNullOrWhiteSpace(combinedText)
                && (combinedText.Contains("राज पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("रोग पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("अग्नि पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("चोर पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("मृत्यु पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("सामान्य पंचक", StringComparison.Ordinal)
                    || combinedText.Contains("Raj Panchak", StringComparison.OrdinalIgnoreCase)
                    || combinedText.Contains("Roga Panchak", StringComparison.OrdinalIgnoreCase)
                    || combinedText.Contains("Agni Panchak", StringComparison.OrdinalIgnoreCase)
                    || combinedText.Contains("Chora Panchak", StringComparison.OrdinalIgnoreCase)
                    || combinedText.Contains("Mrityu Panchak", StringComparison.OrdinalIgnoreCase))
                && !combinedText.Contains("आज पंचक नहीं है", StringComparison.Ordinal)
                && !combinedText.Contains("Panchak Free", StringComparison.OrdinalIgnoreCase);

            var panchakBadgeHi = combinedText.Contains("राज पंचक", StringComparison.Ordinal) || combinedText.Contains("Raj Panchak", StringComparison.OrdinalIgnoreCase) ? "राज पंचक"
                : combinedText.Contains("रोग पंचक", StringComparison.Ordinal) || combinedText.Contains("Roga Panchak", StringComparison.OrdinalIgnoreCase) ? "रोग पंचक"
                : combinedText.Contains("अग्नि पंचक", StringComparison.Ordinal) || combinedText.Contains("Agni Panchak", StringComparison.OrdinalIgnoreCase) ? "अग्नि पंचक"
                : combinedText.Contains("चोर पंचक", StringComparison.Ordinal) || combinedText.Contains("Chora Panchak", StringComparison.OrdinalIgnoreCase) ? "चोर पंचक"
                : combinedText.Contains("मृत्यु पंचक", StringComparison.Ordinal) || combinedText.Contains("Mrityu Panchak", StringComparison.OrdinalIgnoreCase) ? "मृत्यु पंचक"
                : "पंचक";
            var panchakBadgeEn = combinedText.Contains("Raj Panchak", StringComparison.OrdinalIgnoreCase) || combinedText.Contains("राज पंचक", StringComparison.Ordinal) ? "Raj Panchak"
                : combinedText.Contains("Roga Panchak", StringComparison.OrdinalIgnoreCase) || combinedText.Contains("रोग पंचक", StringComparison.Ordinal) ? "Roga Panchak"
                : combinedText.Contains("Agni Panchak", StringComparison.OrdinalIgnoreCase) || combinedText.Contains("अग्नि पंचक", StringComparison.Ordinal) ? "Agni Panchak"
                : combinedText.Contains("Chora Panchak", StringComparison.OrdinalIgnoreCase) || combinedText.Contains("चोर पंचक", StringComparison.Ordinal) ? "Chora Panchak"
                : combinedText.Contains("Mrityu Panchak", StringComparison.OrdinalIgnoreCase) || combinedText.Contains("मृत्यु पंचक", StringComparison.Ordinal) ? "Mrityu Panchak"
                : "Panchak";

            // Use crisp Devanagari/ASCII text (no emoji) so FFmpeg/libass renders cleanly on Linux/Render fonts.
            var sub = isHindi
                ? (!string.IsNullOrWhiteSpace(focusFromTitle)
                    ? (hasActivePanchak
                        ? $"{focusFromTitle} • {panchakBadgeHi} • शुभ मुहूर्त • राहुकाल"
                        : $"{focusFromTitle} • शुभ मुहूर्त • चौघड़िया • राहुकाल")
                    : (hasActivePanchak
                        ? $"तिथि • नक्षत्र • {panchakBadgeHi} • शुभ मुहूर्त • राहुकाल"
                        : "तिथि • नक्षत्र • चौघड़िया • शुभ मुहूर्त • राहुकाल"))
                : (!string.IsNullOrWhiteSpace(focusFromTitle)
                    ? (hasActivePanchak
                        ? $"{focusFromTitle} • {panchakBadgeEn} • Shubh Muhurat • Rahu Kaal"
                        : $"{focusFromTitle} • Shubh Muhurat • Choghadiya • Rahu Kaal")
                    : (hasActivePanchak
                        ? $"Tithi • Nakshatra • {panchakBadgeEn} • Rahu Kaal"
                        : "Tithi • Nakshatra • Choghadiya • Rahu Kaal"));
            if (sub.Length > 58) sub = sub[..57].TrimEnd(' ', '•', '|', ',') + "…";
            return (topTitle, sub);
        }

        if (post.SourceType == AutomationSourceType.HinduFestival)
        {
            var topTitle = isHindi
                ? $"पावन व्रत एवं पर्व • {dateInfo.HindiDate}"
                : $"HINDU FESTIVAL • {dateInfo.ShortEnglishDate.ToUpperInvariant()}";
            var sub = post.Title.Split('|', StringSplitOptions.TrimEntries).FirstOrDefault() ?? post.Title;
            if (sub.Length > 54) sub = sub[..53].TrimEnd() + "…";
            return (topTitle, sub);
        }

        return (isHindi ? $"आज का राशिफल • {dateInfo.HindiDate}" : $"DAILY RASHIFAL • {dateInfo.ShortEnglishDate}", null);
    }

    private static string TrimSpokenScriptForShort(string rawScript, string language)
    {
        var normalized = FlowShortVoiceoverEnricher.NormalizeSpokenScript(rawScript, language);
        if (normalized.Length <= 860)
            return normalized;

        var sentences = FlowShortVoiceoverEnricher.SplitIntoSentences(normalized);
        var acc = new StringBuilder();
        var includedPanchak = false;
        string? droppedPanchakSentence = null;

        foreach (var s in sentences)
        {
            var isPanchakSentence = s.Contains("पंचक", StringComparison.Ordinal)
                || s.Contains("Panchak", StringComparison.OrdinalIgnoreCase);

            if (acc.Length > 0 && acc.Length + s.Length + 1 > 820)
            {
                if (isPanchakSentence && !includedPanchak && droppedPanchakSentence is null)
                    droppedPanchakSentence = s;
                continue;
            }

            if (acc.Length > 0) acc.Append(' ');
            acc.Append(s);
            if (isPanchakSentence) includedPanchak = true;
        }

        if (!includedPanchak && !string.IsNullOrWhiteSpace(droppedPanchakSentence))
        {
            if (acc.Length > 0) acc.Append(' ');
            acc.Append(droppedPanchakSentence);
        }

        return acc.Length > 0 ? acc.ToString() : normalized[..820].TrimEnd();
    }

    private async Task<AutomationVideoTemplate> SaveFileAsVideoTemplateAsync(
        string userId,
        string localVideoPath,
        string sourceLabel,
        AutomationVideoTemplateUpsertRequest request,
        CancellationToken ct)
    {
        var (width, height, duration) = await ProbeVideoFileAsync(localVideoPath, ct).ConfigureAwait(false);
        var sizeBytes = new FileInfo(localVideoPath).Length;
        var format = request.Format ?? (height > width
            ? AutomationVideoFormat.Vertical
            : width > height ? AutomationVideoFormat.Wide : AutomationVideoFormat.CommunityPost);

        var id = $"vt_{Guid.NewGuid():n}";
        var storageKey = $"clip-templates/{id}.mp4";
        await using (var fs = new FileStream(localVideoPath, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true))
            await objectStore.SaveAsync(storageKey, fs, "video/mp4", ct).ConfigureAwait(false);

        var now = UtcNow;
        var template = new AutomationVideoTemplate
        {
            Id = id,
            UserId = userId,
            Name = request.Name.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            SourceTypes = request.SourceTypes?.Distinct().ToList() ?? [],
            Format = format,
            StorageKey = storageKey,
            SourceClipLabel = Path.GetFileName(sourceLabel),
            DurationSeconds = Math.Max(1.0, Math.Round(duration, 2)),
            Width = width > 0 ? width : (format == AutomationVideoFormat.Wide ? 1920 : 1080),
            Height = height > 0 ? height : (format == AutomationVideoFormat.Wide ? 1080 : 1920),
            SizeBytes = sizeBytes,
            PreferredVoiceId = string.IsNullOrWhiteSpace(request.PreferredVoiceId) ? null : request.PreferredVoiceId.Trim(),
            BgmTheme = string.IsNullOrWhiteSpace(request.BgmTheme) ? "Auto" : request.BgmTheme.Trim(),
            OpeningSfxFile = string.IsNullOrWhiteSpace(request.OpeningSfxFile) ? null : request.OpeningSfxFile.Trim(),
            Enabled = request.Enabled ?? true,
            SortOrder = request.SortOrder ?? 0,
            UseCount = 0,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

        await repository.UpsertVideoTemplateAsync(template, ct).ConfigureAwait(false);
        return template;
    }

    private async Task<AutomationVideoTemplate> LoadOwnedVideoTemplateAsync(string userId, string templateId, CancellationToken ct)
    {
        var template = await repository.GetVideoTemplateAsync(templateId.Trim(), ct).ConfigureAwait(false)
            ?? throw new KeyNotFoundException("Video clip template not found.");
        if (!string.Equals(template.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return template;
    }

    private static string? ResolveTemplateOpeningSfx(string? fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName)) return null;
        var safeName = Path.GetFileName(fileName.Trim());
        var candidate = Path.Combine(AppContext.BaseDirectory, "wwwroot", "sfx", "memes", safeName);
        return File.Exists(candidate) ? candidate : null;
    }

    private async Task<(int Width, int Height, double Duration)> ProbeVideoFileAsync(string path, CancellationToken ct)
    {
        var ffprobe = string.IsNullOrWhiteSpace(ffmpegOptions?.Value.FfprobePath)
            ? "ffprobe"
            : ffmpegOptions.Value.FfprobePath;

        var psi = new ProcessStartInfo
        {
            FileName = ffprobe,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var arg in new[] { "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "default=noprint_wrappers=1", path })
            psi.ArgumentList.Add(arg);

        try
        {
            using var proc = new Process { StartInfo = psi };
            if (!proc.Start()) return (0, 0, 10.0);
            var stdout = await proc.StandardOutput.ReadToEndAsync(ct).ConfigureAwait(false);
            await proc.WaitForExitAsync(ct).ConfigureAwait(false);

            int w = 0, h = 0;
            double dur = 0;
            foreach (var raw in stdout.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries))
            {
                var line = raw.Trim();
                if (line.StartsWith("width=", StringComparison.OrdinalIgnoreCase))
                    int.TryParse(line["width=".Length..], NumberStyles.Integer, CultureInfo.InvariantCulture, out w);
                else if (line.StartsWith("height=", StringComparison.OrdinalIgnoreCase))
                    int.TryParse(line["height=".Length..], NumberStyles.Integer, CultureInfo.InvariantCulture, out h);
                else if (line.StartsWith("duration=", StringComparison.OrdinalIgnoreCase))
                    double.TryParse(line["duration=".Length..], NumberStyles.Float, CultureInfo.InvariantCulture, out dur);
            }
            return (w, h, dur > 0 ? dur : 10.0);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "ffprobe failed inspecting clip template {Path}; using defaults.", path);
            return (0, 0, 10.0);
        }
    }
}
