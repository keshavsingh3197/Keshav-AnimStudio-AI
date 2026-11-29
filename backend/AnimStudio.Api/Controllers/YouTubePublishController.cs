using System.Text.RegularExpressions;
using AnimStudio.Api.Common;
using AnimStudio.Api.Security;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Infrastructure.Storage;
using AnimStudio.Application.Admin;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Clips;
using AnimStudio.Application.Music;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Security;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Releases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Publish to YouTube: connect one or more channels once with Google sign-in, then send a
/// finished render to the chosen channel in one click - title, description, tags, category,
/// visibility and audience checked against YouTube's limits first, the file uploaded in
/// the background with resumable chunks.
/// <para>
/// Google's redirect lands on the app's own <c>/youtube/callback</c> page, which posts the
/// code here as an ordinary authenticated call. So there is no anonymous endpoint: the
/// <c>state</c> must also belong to the user completing the sign-in.
/// </para>
/// </summary>
[ApiController]
[Route("api/youtube")]
public sealed partial class YouTubePublishController(
    YouTubeConnectionStore connections,
    YouTubeUploadManager uploads,
    YouTubePublicationService publications,
    YouTubeOAuthClient oauth,
    IRenderJobRepository jobs,
    IProjectRepository projects,
    IAssetRepository assets,
    IAiSettingsRepository settingsRepo,
    ISceneRepository scenes,
    IAiExecutor ai,
    IAiProviderRegistry aiProviders,
    IPromptLibrary prompts,
    ICurrentUser currentUser,
    AdminAuditService audit,
    BrandChannelSyncService brandSync,
    ReleaseKitStore releaseKits,
    IAuthorizationService authorization,
    IObjectStore store,
    AppDataPaths dataPaths,
    YouTubeThumbnailService thumbnails,
    YouTubeTranscriptFetcher transcriptFetcher,
    ContentPlanningService planning,
    YouTubeSuggestionLibrary suggestionLibrary,
    ILogger<YouTubePublishController> logger) : ControllerBase
{
    /// <summary>Brand channels are studio-wide settings, so only an admin's connections change them.</summary>
    private async Task<bool> IsAdminAsync() =>
        (await authorization.AuthorizeAsync(User, AdminAccess.Policy)).Succeeded;

    /// <summary>
    /// When the web UI runs locally (localhost / 127.0.0.1), return Google to the local
    /// callback page instead of a production WebSettings RedirectUri override stored in the shared DB.
    /// </summary>
    private string? ResolveLoopbackCallbackUri()
    {
        var raw = Request.Headers.Origin.FirstOrDefault() ?? Request.Headers.Referer.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(raw) || !Uri.TryCreate(raw, UriKind.Absolute, out var uri)) return null;
        if (!uri.IsLoopback || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)) return null;
        return $"{uri.Scheme}://{uri.Authority}/youtube/callback";
    }

    /// <summary>Writing suggestions keeps a model (or a metered quota) busy, so only a couple run at once.</summary>
    private static readonly SemaphoreSlim SuggestSlots = new(2, 2);

    /// <summary>Health checks call YouTube once per channel; a few at a time is plenty.</summary>
    private static readonly SemaphoreSlim RefreshSlots = new(3, 3);

    [HttpGet("status")]
    public async Task<ActionResult<ApiResponse<YouTubePublishStatusResponse>>> Status(CancellationToken ct)
    {
        var connected = await connections.ListAsync(currentUser.UserId, ct);
        return Ok(ApiResponse<YouTubePublishStatusResponse>.Ok(new YouTubePublishStatusResponse(
            oauth.IsConfigured,
            connected,
            [.. YouTubePublishValidator.Categories.Select(c => new YouTubeCategoryResponse(c.Key, c.Value))],
            new YouTubeLimitsResponse(
                YouTubePublishValidator.MaxTitleLength,
                YouTubePublishValidator.MaxDescriptionBytes,
                YouTubePublishValidator.MaxTagsLength))));
    }

    [HttpPost("oauth/start")]
    public ActionResult<ApiResponse<YouTubeConnectStartResponse>> StartConnect([FromBody] YouTubeConnectStartRequest? request)
    {
        if (!currentUser.IsAuthenticated)
        {
            const string msg = "Connecting a YouTube channel is sensitive and requires an authenticated member account. Anonymous visitors cannot connect external accounts.";
            return StatusCode(403, ApiResponse<YouTubeConnectStartResponse>.Fail(msg, new ApiError("auth-required", msg)));
        }

        try
        {
            var url = connections.BeginConnect(currentUser.UserId, request?.ReturnPath, ResolveLoopbackCallbackUri());
            return Ok(ApiResponse<YouTubeConnectStartResponse>.Ok(new YouTubeConnectStartResponse(url)));
        }
        catch (YouTubePublishException ex)
        {
            return Failure<YouTubeConnectStartResponse>(ex);
        }
    }

    [HttpPost("oauth/complete")]
    public async Task<ActionResult<ApiResponse<YouTubeConnectCompleteResponse>>> CompleteConnect(
        [FromBody] YouTubeConnectCompleteRequest? request, CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
        {
            const string msg = "Connecting a YouTube channel is sensitive and requires an authenticated member account.";
            return StatusCode(403, ApiResponse<YouTubeConnectCompleteResponse>.Fail(msg, new ApiError("auth-required", msg)));
        }

        try
        {
            var (connection, returnPath) = await connections.CompleteConnectAsync(
                currentUser.UserId, request?.Code, request?.State, ct);

            await audit.RecordAsync("youtube.channel.connect", connection.ChannelId, null, connection.ChannelTitle, RemoteAddress(), ct);

            // An admin connecting a channel gets its brand channel without typing a name:
            // created if none publishes there yet, renamed if the channel was renamed on YouTube.
            if (await IsAdminAsync())
                await brandSync.SyncAsync([connection], createMissing: true, RemoteAddress(), ct);

            return Ok(ApiResponse<YouTubeConnectCompleteResponse>.Ok(new YouTubeConnectCompleteResponse(connection, returnPath)));
        }
        catch (YouTubePublishException ex)
        {
            logger.LogWarning("YouTube connect failed for user {UserId} from {RemoteAddress}: {Code}",
                currentUser.UserId, RemoteAddress(), ex.Code);
            return Failure<YouTubeConnectCompleteResponse>(ex);
        }
    }

    /// <summary>
    /// Re-reads the caller's connected channels from YouTube (name, handle, picture). For an
    /// admin, brand channels publishing to them follow; nothing new is created here.
    /// </summary>
    [HttpPost("channels/refresh")]
    public async Task<ActionResult<ApiResponse<YouTubeRefreshResult>>> RefreshChannels(CancellationToken ct)
    {
        if (!oauth.IsConfigured)
            return Ok(ApiResponse<YouTubeRefreshResult>.Ok(new YouTubeRefreshResult(await connections.ListAsync(currentUser.UserId, ct), [])));

        if (!await RefreshSlots.WaitAsync(TimeSpan.FromSeconds(20), ct))
            return StatusCode(StatusCodes.Status429TooManyRequests, ApiResponse<YouTubeRefreshResult>.Fail(
                "Other checks are running. Try again in a minute.", new ApiError("youtube-busy", "Other checks are running. Try again in a minute.")));
        try
        {
            var result = await connections.RefreshAsync(currentUser.UserId, ct);
            if (await IsAdminAsync())
                await brandSync.SyncAsync(result.Channels, createMissing: false, RemoteAddress(), ct);
            return Ok(ApiResponse<YouTubeRefreshResult>.Ok(result));
        }
        finally
        {
            RefreshSlots.Release();
        }
    }

    [HttpDelete("channels/{channelId}")]
    public async Task<IActionResult> Disconnect(string channelId, CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
        {
            const string msg = "Managing YouTube channel connections requires an authenticated member account.";
            return StatusCode(403, ApiResponse<string>.Fail(msg, new ApiError("auth-required", msg)));
        }

        if (!IsChannelId(channelId) || !await connections.DisconnectAsync(currentUser.UserId, channelId, ct))
            return NotFound(ApiResponse<string>.Fail("That channel isn't connected.", new ApiError("not-found", "That channel isn't connected.")));

        await audit.RecordAsync("youtube.channel.disconnect", channelId, "connected", "none", RemoteAddress(), ct);
        return NoContent();
    }

    /// <summary>
    /// The text engines that could write suggestions right now - hosted ones with a key and
    /// local signed-in CLIs alike - and the tones on offer, for the dialog's pickers.
    /// </summary>
    [HttpGet("suggest-options")]
    public ActionResult<ApiResponse<YouTubeSuggestOptionsResponse>> SuggestOptions()
    {
        var engines = new List<YouTubeSuggestEngine>
        {
            new(YouTubeFreeSeoEngine.FreeLocalProviderId, "Free Built-in SEO Engine (Instant · No API Key)", true),
            new(YouTubeFreeSeoEngine.FreePollinationsProviderId, "Pollinations Free AI (Cloud LLM · No API Key)", false),
        };
        foreach (var p in aiProviders.UsableTextProviders())
        {
            var descriptor = KnownAiProviders.Find(p.Id.Value);
            engines.Add(new YouTubeSuggestEngine(p.Id.Value, descriptor?.DisplayName ?? p.Id.Value, descriptor?.RunsLocally ?? false));
        }
        var tones = YouTubeMetadataSuggester.Tones.Keys.ToList();
        return Ok(ApiResponse<YouTubeSuggestOptionsResponse>.Ok(new YouTubeSuggestOptionsResponse(engines, tones)));
    }

    /// <summary>Pre-filled details and the file's own checks, for the dialog to open with.</summary>
    [HttpGet("render-jobs/{jobId}/draft")]
    public async Task<ActionResult<ApiResponse<YouTubeDraftResponse>>> Draft(string jobId, CancellationToken ct)
    {
        var job = await LoadOwnedJobAsync(jobId, ct);
        var project = await projects.GetAsync(job.ProjectId, ct);

        var title = (project?.Name ?? string.Empty).Trim();
        if (title.Length > YouTubePublishValidator.MaxTitleLength) title = title[..YouTubePublishValidator.MaxTitleLength].TrimEnd();

        var description = await DefaultDescriptionAsync(job, project, ct);

        var facts = Facts(job);
        var errors = YouTubePublishValidator.CheckVideo(facts, out var warnings);

        // The project's brand channel decides where it goes and what every upload starts with.
        var brandChannelId = project?.Settings.BrandChannelId;
        var brandSettings = await settingsRepo.GetAsync(ct);
        var defaults = currentUser.IsAdmin ? brandSettings?.PublishingFor(brandChannelId) : null;
        var brandName = currentUser.IsAdmin
            ? (brandSettings?.FindChannel(brandChannelId)?.Name ?? brandSettings?.DefaultChannelName ?? "Default")
            : "Default";
        // A music project goes to YouTube Music: the Music category, whatever the channel's default.
        var isMusic = project?.Settings.ContentType == ProjectContentType.Music;

        return Ok(ApiResponse<YouTubeDraftResponse>.Ok(new YouTubeDraftResponse(
            title,
            YouTubePublishValidator.WithFooter(description.Trim(), YouTubeBrandKit.CurrentFooter(defaults, null)),
            // The video's own tags start empty; the channel's defaults are added on top of them.
            [],
            defaults?.Tags ?? [],
            isMusic ? YouTubeMusicMetadata.MusicCategoryId : defaults?.CategoryId ?? "1",
            defaults?.Privacy ?? "public",
            defaults?.MadeForKids ?? false,
            defaults?.NotifySubscribers ?? true,
            defaults?.YouTubeChannelId,
            brandName,
            new YouTubeVideoFactsResponse(facts.DurationSeconds, facts.SizeBytes, facts.Width, facts.Height, facts.IsVertical),
            errors,
            warnings,
            defaults?.FirstComment,
            isMusic)));
    }

    /// <summary>
    /// Suggests a title, description and tags from the project's name, description and
    /// script, with the render's chapters/credits and the brand channel's footer kept below.
    /// Saves nothing: the dialog fills its fields, and the user reviews them before publishing.
    /// </summary>
    [HttpPost("render-jobs/{jobId}/suggest")]
    public async Task<ActionResult<ApiResponse<YouTubeSuggestResponse>>> Suggest(
        string jobId, [FromBody] YouTubeSuggestRequest? request, CancellationToken ct)
    {
        if (request?.Brief is { Length: > YouTubeMetadataSuggester.MaxBriefChars * 4 }
            || request?.Tone is { } tone && !YouTubeMetadataSuggester.Tones.ContainsKey(tone))
            return SuggestFailure(StatusCodes.Status400BadRequest, "suggest-input-invalid",
                $"Keep the notes under {YouTubeMetadataSuggester.MaxBriefChars} characters and pick a tone from the list.");

        var job = await LoadOwnedJobAsync(jobId, ct);
        var project = await projects.GetAsync(job.ProjectId, ct);
        var projectScenes = project is null ? [] : await scenes.ListByProjectAsync(project.Id, ct);

        var chapters = job.Timeline is { } timeline ? ExportTimelineFormatter.Chapters(timeline).Select(c => c.Label) : null;
        var captions = job.ClipMerge?.TimelineItems.Where(i => i.Type == "text").Select(i => i.Src);
        var clipLabels = job.Timeline is { } clipTimeline ? ExportTimelineFormatter.ClipLabels(clipTimeline) : null;
        var summary = YouTubeMetadataSuggester.BuildSummary(project?.Name, project?.Description, projectScenes, chapters, captions, clipLabels);
        var brief = YouTubeMetadataSuggester.CleanBrief(request?.Brief);
        if (summary.Length == 0 && brief.Length > 0) summary = "(Only the creator's notes describe this video.)";
        if (summary.Length == 0)
            return SuggestFailure(StatusCodes.Status400BadRequest, "suggest-nothing-to-go-on",
                "This render has no project name, description or script to write from. Describe the video in the notes box, or fill in the details by hand.");

        var style = job.ClipMerge is not null ? "an edited short video made from clips" : "animated";
        var brandSettings = await settingsRepo.GetAsync(ct);
        var footerPublishing = brandSettings?.PublishingFor(project?.Settings.BrandChannelId);
        var footer = YouTubeBrandKit.CurrentFooter(footerPublishing, YouTubeBrandKit.Effective(brandSettings, footerPublishing));
        var renderDetails = job.Timeline is { } t ? ExportTimelineFormatter.ToPublishingDetails(t) : null;

        return await WriteSuggestionAsync(summary, style, request, job.ProjectId,
            d => YouTubePublishValidator.WithFooter(d, footer), "render " + job.Id, ct,
            branding: YouTubeBrandKit.Effective(brandSettings, brandSettings?.PublishingFor(project?.Settings.BrandChannelId)), footer: footer,
            // Each description carries the render's chapters, credits and the footer, so picking one is complete.
            addDetails: d => YouTubeMetadataSuggester.ComposeDescription(d, renderDetails, null));
    }

    /// <summary>
    /// Runs the <c>video-metadata</c> prompt over <paramref name="summary"/> with the request's
    /// engine, tone, language and notes. Shared by renders and videos already on the channel.
    /// The answer is untrusted: it only fills fields the user reviews, and saving validates again.
    /// </summary>
    /// <param name="composeDescription">Adds what the caller knows below each suggested description.</param>
    /// <param name="subject">What was described, for the log only.</param>
    private async Task<ActionResult<ApiResponse<YouTubeSuggestResponse>>> WriteSuggestionAsync(
        string summary, string style, YouTubeSuggestRequest? request, string? projectId,
        Func<string, string> composeDescription, string subject, CancellationToken ct,
        string? transcriptText = null, YouTubeSeoExtras? extras = null,
        ChannelBranding? branding = null, string? footer = null, Func<string, string>? addDetails = null)
    {
        var language = YouTubeMetadataSuggester.NormalizeLanguage(request?.Language);
        var brand = YouTubeBrandKit.Resolve(branding, request?.Tone);
        // The chapters, credits, links and hashtags go in code - the same for every engine's answer.
        var composer = BrandComposer(brand, language, footer, extras, composeDescription, addDetails);
        composeDescription = composer.Description;
        var brief = YouTubeMetadataSuggester.CleanBrief(request?.Brief);
        var toneText = YouTubeMetadataSuggester.ToneText(request?.Tone);
        var requestedProvider = request?.ProviderId?.Trim();

        // Without this a new take is the same prompt again, and a model answers it with near-identical
        // titles. The offered titles ride in the summary, which the prompt fences as data.
        var avoid = YouTubeMetadataSuggester.CleanAvoidTitles(request?.AvoidTitles);

        // Details already written for this video, or one of the same kind, come from the database instead of a model
        // call. A new take always asks the model, and its answer replaces what was saved.
        var source = new YouTubeSuggestionSource(summary, style, language, request?.Tone, brief, transcriptText);
        var library = await suggestionLibrary.LookAsync(currentUser.UserId, source, request?.Fresh != true && avoid.Count == 0, ct);
        if (library.Reused is { } saved)
        {
            logger.LogInformation("Suggested YouTube details for {Subject} from the saved library.", subject);
            return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                YouTubeSuggestionLibrary.ToSuggestion(saved), YouTubeSuggestionLibrary.ProviderId, composer, library)));
        }
        if (avoid.Count > 0)
            summary += "\nTitles already offered for this video (write new ones with different opening words and angles; " +
                       "do not repeat or lightly reword any of these):\n- " + string.Join("\n- ", avoid);

        // 1. Direct 100% Free Built-in Local SEO Engine (zero API key, instant, offline-ready)
        if (string.Equals(requestedProvider, YouTubeFreeSeoEngine.FreeLocalProviderId, StringComparison.OrdinalIgnoreCase))
        {
            var localSuggestion = YouTubeFreeSeoEngine.Generate(summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
            return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                localSuggestion, YouTubeFreeSeoEngine.FreeLocalProviderId, composer, library)));
        }

        var isPollinationsFree = string.Equals(requestedProvider, YouTubeFreeSeoEngine.FreePollinationsProviderId, StringComparison.OrdinalIgnoreCase);

        string? engine = null;
        if (!string.IsNullOrWhiteSpace(requestedProvider) && !isPollinationsFree)
        {
            engine = aiProviders.UsableTextProviders()
                .Select(p => p.Id.Value)
                .FirstOrDefault(id => string.Equals(id, requestedProvider, StringComparison.OrdinalIgnoreCase));
            if (engine is null)
                return SuggestFailure(StatusCodes.Status400BadRequest, "suggest-engine-unavailable",
                    "That AI engine isn't turned on or isn't ready. Pick another, or choose Free Built-in / Auto.");
        }

        RenderedPrompt? rendered = null;
        try
        {
            // An admin-edited (v1) template may not declare tone and brief; they then ride along in
            // "style", which is fenced prose too, so nothing reaches the prompt unfenced.
            var template = await prompts.FindAsync(YouTubeMetadataSuggester.TemplateKey, ct);
            var declared = template?.Variables.ToHashSet(StringComparer.Ordinal) ?? [];
            var briefText = brief.Length > 0 ? brief : "(none)";
            var variables = new Dictionary<string, string?>
            {
                ["summary"] = summary,
                ["language"] = YouTubeMetadataSuggester.LanguageName(language),
                ["style"] = declared.Contains("tone")
                    ? style
                    : $"{style}. Tone: {toneText}. Creator's notes: {briefText}",
            };
            if (declared.Contains("tone")) variables["tone"] = toneText;
            if (declared.Contains("brief")) variables["brief"] = briefText;
            if (declared.Contains("brand")) variables["brand"] = YouTubeBrandKit.PromptText(brand);

            rendered = await prompts.RenderAsync(YouTubeMetadataSuggester.TemplateKey, variables, ct);
        }
        catch (PromptTemplateException ex)
        {
            logger.LogWarning("YouTube metadata prompt could not be rendered ({Code}); using free local SEO engine.", ex.Code);
        }

        // 2. Pollinations 100% Free Cloud AI (when explicitly chosen, or when Auto has no configured key-based provider)
        if (rendered is not null && (isPollinationsFree || (engine is null && aiProviders.UsableTextProviders().Count == 0)))
        {
            var freeText = await transcriptFetcher.CallFreePollinationsAiAsync(rendered.SystemPrompt ?? string.Empty, rendered.Body, ct);
            var freeParsed = YouTubeMetadataSuggester.Parse(freeText);
            if (freeParsed is not null)
            {
                var completed = YouTubeFreeSeoEngine.EnsureComplete(freeParsed, summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
                await suggestionLibrary.SaveAsync(currentUser.UserId, source, completed, YouTubeFreeSeoEngine.FreePollinationsProviderId, ct);
                logger.LogInformation("Suggested YouTube details for {Subject} with {Provider}.", subject, YouTubeFreeSeoEngine.FreePollinationsProviderId);
                return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                    completed, YouTubeFreeSeoEngine.FreePollinationsProviderId, composer, library)));
            }

            var fallbackLocal = YouTubeFreeSeoEngine.Generate(summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
            logger.LogInformation("Suggested YouTube details for {Subject} with {Provider} (fallback).", subject, YouTubeFreeSeoEngine.FreeLocalProviderId);
            return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                fallbackLocal, YouTubeFreeSeoEngine.FreeLocalProviderId, composer, library)));
        }

        if (rendered is null)
        {
            var fallbackLocal = YouTubeFreeSeoEngine.Generate(summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
            return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                fallbackLocal, YouTubeFreeSeoEngine.FreeLocalProviderId, composer, library)));
        }

        if (!await SuggestSlots.WaitAsync(TimeSpan.FromSeconds(30), ct))
            return SuggestFailure(StatusCodes.Status429TooManyRequests, "youtube-busy",
                "Other suggestions are being written right now. Try again in a minute.");
        AiOutcome<AiTextResult> outcome;
        try
        {
            outcome = await ai.TextAsync(new AiTextRequest
            {
                SystemPrompt = rendered.SystemPrompt,
                Prompt = rendered.Body,
                JsonSchema = rendered.OutputJsonSchema,
                PromptTemplateKey = rendered.TemplateKey,
                PromptTemplateVersion = rendered.Version,
                MaxOutputTokens = 4000,
                // A new take asks for range more than for the safest wording.
                Temperature = request?.Fresh == true ? 0.95 : 0.6,
                BypassCache = request?.Fresh == true,
                ProviderId = engine
            }, new AiCallContext(projectId, currentUser.UserId), ct);
        }
        finally
        {
            SuggestSlots.Release();
        }

        if (outcome.Kind == AiOutcomeKind.Unavailable && engine is not null)
            return SuggestFailure(StatusCodes.Status503ServiceUnavailable, "suggest-unavailable",
                "That AI engine isn't available just now (off, out of quota, or paused after errors). Try Free Built-in or Auto.");

        if (!outcome.IsSuccess || YouTubeMetadataSuggester.Parse(outcome.Value?.Text) is not { } suggestion)
        {
            if (engine is not null)
            {
                return SuggestFailure(StatusCodes.Status502BadGateway, outcome.ErrorCode ?? "suggest-failed",
                    "The selected AI model couldn't write suggestions just now. Try Free Built-in or Auto.");
            }

            // Auto mode: gracefully fall back to Free Built-in SEO Engine so the user is never blocked
            var autoFallback = YouTubeFreeSeoEngine.Generate(summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
            logger.LogInformation("Suggested YouTube details for {Subject} with {Provider} (auto fallback).",
                subject, YouTubeFreeSeoEngine.FreeLocalProviderId);
            return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
                autoFallback, YouTubeFreeSeoEngine.FreeLocalProviderId, composer, library)));
        }

        var fullSuggestion = YouTubeFreeSeoEngine.EnsureComplete(suggestion, summary, style, request?.Tone, language, brief, transcriptText, extras, brand);
        await suggestionLibrary.SaveAsync(currentUser.UserId, source, fullSuggestion, outcome.Value!.Provenance.ProviderId, ct);
        logger.LogInformation("Suggested YouTube details for {Subject} with {Provider}.",
            subject, outcome.Value!.Provenance.ProviderId);
        return Ok(ApiResponse<YouTubeSuggestResponse>.Ok(ToSuggestResponse(
            fullSuggestion, outcome.Value.Provenance.ProviderId, composer, library)));
    }

    /// <summary>What a suggestion's description and comment go through before the user sees them.</summary>
    private sealed record SuggestComposer(Func<string, string> Description, Func<string?, string?> Comment, ChannelBranding Branding);

    /// <summary>
    /// The finishing for every description: <paramref name="addDetails"/> and the video's chapters and
    /// music credits, then the channel's credits, links and hashtags, then <paramref name="finish"/>.
    /// </summary>
    private static SuggestComposer BrandComposer(
        ChannelBranding brand, string language, string? footer, YouTubeSeoExtras? extras,
        Func<string, string> finish, Func<string, string>? addDetails) =>
        new(d => finish(YouTubeBrandKit.Compose(d, brand, language, footer, body =>
            {
                if (addDetails is not null) body = addDetails(body);
                return extras is { IsEmpty: false } ? YouTubeVideoInsights.AddChaptersAndCredits(body, extras) : body;
            })),
            c => YouTubeBrandKit.WithLinks(c, brand, language),
            brand);

    private static YouTubeSuggestResponse ToSuggestResponse(
        YouTubeMetadataSuggestion suggestion, string providerId, SuggestComposer composer, YouTubeLibraryLookup? library = null)
    {
        var have = new HashSet<string>(suggestion.Tags.Concat(suggestion.TagIdeas), StringComparer.OrdinalIgnoreCase);
        var ideas = suggestion.TagIdeas.Concat(composer.Branding.Tags.Where(t => have.Add(t))).ToList();
        return new(
            suggestion.Title,
            composer.Description(suggestion.Description),
            suggestion.Tags,
            providerId,
            suggestion.TitleOptions,
            [.. suggestion.DescriptionOptions.Select(composer.Description)],
            ideas,
            composer.Comment(suggestion.PinnedComment),
            suggestion.EngagementComment,
            suggestion.TranscriptText)
        {
            SavedAtUtc = library?.Reused?.CreatedAtUtc,
            SavedSimilarity = library?.Reused is null ? null : library.Similarity,
            // Titles from earlier videos of the same kind, without the ones this answer already offers.
            SavedTitles = library is null ? null :
                [.. library.Titles.Where(t => !string.Equals(t, suggestion.Title, StringComparison.OrdinalIgnoreCase)
                                              && !suggestion.TitleOptions.Contains(t, StringComparer.OrdinalIgnoreCase))]
        };
    }

    /// <summary>Checks everything, then queues the upload. Returns at once with an upload to poll.</summary>
    [HttpPost("render-jobs/{jobId}/publish")]
    public async Task<ActionResult<ApiResponse<YouTubeUploadStatus>>> Publish(
        string jobId, [FromBody] YouTubePublishRequest? request, CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
        {
            const string msg = "Publishing to YouTube is a sensitive action that requires an authenticated member account. Anonymous visitors cannot publish videos.";
            return StatusCode(403, ApiResponse<YouTubeUploadStatus>.Fail(msg, new ApiError("auth-required", msg)));
        }

        var job = await LoadOwnedJobAsync(jobId, ct);

        return await QueueUploadAsync(request, Facts(job), token => RenderPreviewFile.EnsureAsync(store, dataPaths, job, token), "render", (connection, metadata, related, firstComment) => new YouTubeUploadRequest(
            currentUser.UserId,
            job.Id,
            job.OutputStorageKey!,
            job.OutputSizeBytes ?? 0,
            connection.ChannelId,
            connection.ChannelTitle,
            metadata,
            job.ProjectId,
            related,
            firstComment), ct);
    }

    /// <summary>
    /// The checks every publish shares - channel, related videos, details against YouTube's
    /// limits and the file's facts, first comment - then the upload, queued through
    /// <see cref="YouTubeUploadManager"/>, the one path any video takes to YouTube.
    /// </summary>
    private async Task<ActionResult<ApiResponse<YouTubeUploadStatus>>> QueueUploadAsync(
        YouTubePublishRequest? request,
        YouTubeVideoFacts facts,
        Func<CancellationToken, Task<string>> videoPath,
        string sourceKind,
        Func<YouTubeChannelConnection, NormalizedYouTubeMetadata, IReadOnlyList<string>, string?, YouTubeUploadRequest> buildUpload,
        CancellationToken ct)
    {
        if (request is null || !IsChannelId(request.ChannelId))
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Choose a channel to publish to.",
                new ApiError("channel-missing", "Choose a channel to publish to.", Field: "channelId")));

        var connection = await connections.GetAsync(currentUser.UserId, request.ChannelId!, ct);
        if (connection is null)
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("That channel isn't connected.",
                new ApiError("youtube-channel-not-connected", "That channel isn't connected. Connect it first.", Field: "channelId")));
        if (connection.RevokedAt is not null)
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Reconnect this channel.",
                new ApiError("youtube-reconnect", "YouTube access for this channel has expired or was removed. Connect the channel again.", Field: "channelId")));

        // Related videos must be the user's own app-published videos; the links are built here
        // from stored ids, then the whole description is validated against YouTube's limits.
        var relatedIds = (request.RelatedVideoIds ?? []).Distinct(StringComparer.Ordinal).ToList();
        if (relatedIds.Count > YouTubeRelatedVideos.MaxRelated || relatedIds.Any(id => !YouTubeRelatedVideos.IsVideoId(id)))
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Choose up to 10 related videos from the list.",
                new ApiError("related-invalid", $"Choose up to {YouTubeRelatedVideos.MaxRelated} related videos from the list.", Field: "relatedVideoIds")));

        var related = await publications.ResolveRelatedAsync(currentUser.UserId, relatedIds, ct);
        if (related.Count != relatedIds.Count)
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("A related video is no longer in your list.",
                new ApiError("related-not-found", "A related video is no longer in your list. Pick again.", Field: "relatedVideoIds")));

        // A calendar post to link the finished video to: the caller's own, and still waiting for a video.
        var planItemId = string.IsNullOrWhiteSpace(request.PlanItemId) ? null : request.PlanItemId.Trim();
        if (planItemId is not null)
        {
            if (!IsEntityId(planItemId))
                return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Choose a calendar post from the list.",
                    new ApiError("plan-item-invalid", "Choose a calendar post from the list.", Field: "planItemId")));

            // Throws not-found / forbidden for a post that isn't the caller's; the middleware maps both.
            var post = await planning.GetItemAsync(planItemId, currentUser.UserId, ct);
            if (post.VideoId is not null
                || post.Status is not (ContentPlanStatus.Idea or ContentPlanStatus.InProgress or ContentPlanStatus.Ready))
                return Conflict(ApiResponse<YouTubeUploadStatus>.Fail("That calendar post already has a video.",
                    new ApiError("plan-item-taken", "That calendar post already has a video or is finished. Pick another.", Field: "planItemId")));
            var postChannel = post.ChannelId ?? (await planning.GetTopicAsync(post.TopicId, currentUser.UserId, ct)).ChannelId;
            if (postChannel is not null && !string.Equals(postChannel, connection.ChannelId, StringComparison.Ordinal))
                return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("That calendar post is for another channel.",
                    new ApiError("plan-item-other-channel", "That calendar post is for another channel. Pick another, or change the channel.", Field: "planItemId")));
        }

        var metadata = request.Metadata is null || related.Count == 0
            ? request.Metadata
            : request.Metadata with { Description = YouTubeRelatedVideos.AppendToDescription(request.Metadata.Description ?? string.Empty, related) };

        var validation = YouTubePublishValidator.Validate(metadata, facts);
        if (!validation.IsValid)
        {
            var first = validation.Errors[0];
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail(first.Message,
                [.. validation.Errors.Select(e => new ApiError(e.Code, e.Message, Field: e.Field))]));
        }

        var (firstComment, commentError) = YouTubeCommentRules.Normalize(request.FirstComment);
        if (commentError is not null)
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail(commentError.Message,
                new ApiError(commentError.Code, commentError.Message, Field: commentError.Field)));
        // Caught here rather than after the upload, where it could only be a warning.
        if (firstComment is not null && !YouTubeOAuthClient.AllowsComments(connection.Scopes))
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Reconnect this channel to post comments.",
                new ApiError("youtube-comment-scope",
                    "This channel was connected before AnimStudio could post comments. Reconnect it, or leave the first comment empty.",
                    Field: "firstComment")));

        // The thumbnail is made now, so a picture that can't be used is reported before the upload, not after.
        var (thumbSource, frameAt, thumbImage, thumbError) = YouTubeThumbnailRules.Check(request.Thumbnail, facts.DurationSeconds);
        if (thumbError is not null)
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail(thumbError.Message,
                new ApiError(thumbError.Code, thumbError.Message, Field: thumbError.Field)));

        byte[]? thumbnail = null;
        try
        {
            thumbnail = thumbSource switch
            {
                YouTubeThumbnailSource.Frame => await thumbnails.FrameAsync(await videoPath(ct), frameAt, YouTubeThumbnailRules.TargetWidth, ct),
                YouTubeThumbnailSource.Image => await thumbnails.NormalizeAsync(thumbImage!, ct),
                _ => null
            };
        }
        catch (YouTubePublishException ex)
        {
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail(ex.Message,
                new ApiError(ex.Code, ex.Message, Field: YouTubeThumbnailRules.Field)));
        }

        try
        {
            var upload = buildUpload(connection, validation.Normalized!, [.. related.Select(r => r.VideoId)], firstComment)
                with { ThumbnailJpeg = thumbnail, PlanItemId = planItemId };
            var status = uploads.Start(upload);

            logger.LogInformation("User {UserId} queued {Source} {JobId} for YouTube channel {ChannelId} ({Privacy}, category {CategoryId}, scheduled {Scheduled}, post {PlanItemId})",
                currentUser.UserId, sourceKind, upload.JobId, connection.ChannelId, upload.Metadata.Privacy, upload.Metadata.CategoryId,
                upload.Metadata.PublishAt is not null, planItemId ?? "none");
            return Accepted(ApiResponse<YouTubeUploadStatus>.Ok(status));
        }
        catch (YouTubePublishException ex)
        {
            return Failure<YouTubeUploadStatus>(ex);
        }
    }

    /// <summary>
    /// One frame of the render as a JPEG, for the publish dialog's thumbnail picker. The frame
    /// picked is grabbed again at full size when publishing, so this one can be small.
    /// </summary>
    [AllowMediaTicket]
    [HttpGet("render-jobs/{jobId}/frame")]
    public async Task<IActionResult> Frame(string jobId, [FromQuery] double at, [FromQuery] int? width, CancellationToken ct)
    {
        var job = await LoadOwnedJobAsync(jobId, ct);
        if (job.OutputStorageKey is null) throw new KeyNotFoundException();
        return await FrameResultAsync(await RenderPreviewFile.EnsureAsync(store, dataPaths, job, ct), at, Facts(job).DurationSeconds, width, ct);
    }

    private async Task<IActionResult> FrameResultAsync(string videoPath, double at, double? duration, int? width, CancellationToken ct)
    {
        if (!double.IsFinite(at) || at < 0)
            return BadRequest(ApiResponse<string>.Fail("Pick a time inside the video.", new ApiError("thumbnail-frame-invalid", "Pick a time inside the video.", Field: "at")));
        try
        {
            var jpeg = await thumbnails.FrameAsync(videoPath, YouTubeThumbnailRules.ClampFrame(at, duration),
                Math.Clamp(width ?? 480, 160, YouTubeThumbnailRules.TargetWidth), ct);
            Response.Headers.CacheControl = "private, max-age=600";
            return File(jpeg, "image/jpeg");
        }
        catch (YouTubePublishException ex)
        {
            return Failure<string>(ex).Result!;
        }
    }

    [HttpGet("uploads")]
    public ActionResult<ApiResponse<IReadOnlyList<YouTubeUploadStatus>>> ListUploads([FromQuery] string? jobId) =>
        Ok(ApiResponse<IReadOnlyList<YouTubeUploadStatus>>.Ok(
            uploads.List(currentUser.UserId, string.IsNullOrWhiteSpace(jobId) ? null : jobId)));

    [HttpGet("uploads/{uploadId}")]
    public ActionResult<ApiResponse<YouTubeUploadStatus>> GetUpload(string uploadId) =>
        IsUploadId(uploadId) && uploads.Get(currentUser.UserId, uploadId) is { } status
            ? Ok(ApiResponse<YouTubeUploadStatus>.Ok(status))
            : throw new KeyNotFoundException();

    [HttpPost("uploads/{uploadId}/cancel")]
    public IActionResult CancelUpload(string uploadId) =>
        IsUploadId(uploadId) && uploads.Cancel(currentUser.UserId, uploadId)
            ? NoContent()
            : throw new KeyNotFoundException();

    /// <summary>
    /// Videos uploaded from the app, newest first: the render page's YouTube links and the
    /// related-videos picker. Always the caller's own; <paramref name="projectId"/> only narrows.
    /// </summary>
    [HttpGet("videos")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<YouTubePublicationStatus>>>> ListVideos(
        [FromQuery] string? projectId, CancellationToken ct)
    {
        if (projectId is not null && !IsEntityId(projectId))
            return BadRequest(ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Fail("Unknown project.",
                new ApiError("project-invalid", "Unknown project.", Field: "projectId")));

        return Ok(ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Ok(
            await publications.ListAsync(currentUser.UserId, projectId, ct)));
    }

    /// <summary>
    /// Asks YouTube how the caller's videos are doing (rejected, failed, deleted…) and returns
    /// the updated list. Videos checked in the last few minutes are not asked about again, so
    /// reopening the page doesn't spend quota.
    /// </summary>
    [HttpPost("videos/refresh")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<YouTubePublicationStatus>>>> RefreshVideos(
        [FromBody] YouTubeVideosRefreshRequest? request, CancellationToken ct)
    {
        var projectId = request?.ProjectId;
        if (projectId is not null && !IsEntityId(projectId))
            return BadRequest(ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Fail("Unknown project.",
                new ApiError("project-invalid", "Unknown project.", Field: "projectId")));

        if (!oauth.IsConfigured)
            return Ok(ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Ok(
                await publications.ListAsync(currentUser.UserId, projectId, ct)));

        if (!await RefreshSlots.WaitAsync(TimeSpan.FromSeconds(20), ct))
            return StatusCode(StatusCodes.Status429TooManyRequests, ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Fail(
                "Other checks are running. Try again in a minute.", new ApiError("youtube-busy", "Other checks are running. Try again in a minute.")));
        try
        {
            var minAge = request?.Force == true ? TimeSpan.FromSeconds(30) : TimeSpan.FromMinutes(5);
            return Ok(ApiResponse<IReadOnlyList<YouTubePublicationStatus>>.Ok(
                await publications.RefreshAsync(currentUser.UserId, projectId, minAge, ct)));
        }
        finally
        {
            RefreshSlots.Release();
        }
    }

    /// <summary>
    /// The YouTube page: connected channels with subscriber and view counts, and every video
    /// uploaded from the app with its views, likes and comments. Counters are cached for a few
    /// minutes; <paramref name="force"/> re-reads them if the last read is over a minute old.
    /// </summary>
    [HttpGet("dashboard")]
    public async Task<ActionResult<ApiResponse<YouTubeDashboard>>> Dashboard(
        [FromServices] YouTubeDashboardService dashboard, [FromQuery] bool force, CancellationToken ct)
    {
        if (!await RefreshSlots.WaitAsync(TimeSpan.FromSeconds(20), ct))
            return StatusCode(StatusCodes.Status429TooManyRequests, ApiResponse<YouTubeDashboard>.Fail(
                "Other checks are running. Try again in a minute.", new ApiError("youtube-busy", "Other checks are running. Try again in a minute.")));
        try
        {
            return Ok(ApiResponse<YouTubeDashboard>.Ok(await dashboard.GetAsync(currentUser.UserId, force, ct)));
        }
        finally
        {
            RefreshSlots.Release();
        }
    }

    /// <summary>Forgets the app's link to a video. The video on YouTube is not touched.</summary>
    [HttpDelete("videos/{id}")]
    public async Task<IActionResult> ForgetVideo(string id, CancellationToken ct)
    {
        if (!IsUploadId(id) || !await publications.ForgetAsync(currentUser.UserId, id, ct))
            return NotFound(ApiResponse<string>.Fail("That video isn't in your list.", new ApiError("not-found", "That video isn't in your list.")));

        await audit.RecordAsync("youtube.video.forget", id, "linked", "none", RemoteAddress(), ct);
        return NoContent();
    }

    private async Task<RenderJob> LoadOwnedJobAsync(string jobId, CancellationToken ct)
    {
        var job = await jobs.GetAsync(jobId, ct) ?? throw new KeyNotFoundException();

        // Ownership is re-verified on the job itself, not inferred from possessing its id.
        if (!string.Equals(job.UserId, currentUser.UserId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();

        return job;
    }

    /// <summary>
    /// What a render's description starts as, before the channel footer: the project's own
    /// description, then what a clip export knows - chapters and music credits.
    /// </summary>
    private async Task<string> DefaultDescriptionAsync(RenderJob job, Project? project, CancellationToken ct)
    {
        var details = job.Timeline is { } timeline ? ExportTimelineFormatter.ToPublishingDetails(timeline) : string.Empty;
        // Licensed music asks for credit; a CC BY track without it would breach its licence.
        var musicIds = MusicCredits.AssetIdsUsedBy(job, project);
        var musicCredits = musicIds.Count == 0
            ? string.Empty
            : MusicCredits.Compose((await assets.GetManyAsync(musicIds, ct)).Where(a => a.ProjectId == job.ProjectId));
        return string.Join("\n\n",
            new[] { project?.Description?.Trim(), details.Trim(), musicCredits }.Where(p => !string.IsNullOrEmpty(p)));
    }

    private static YouTubeVideoFacts Facts(RenderJob job) => new(
        job.Status is RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings,
        job.OutputStorageKey is not null,
        job.OutputSizeBytes,
        job.Diagnostics?.OutputDurationSeconds,
        job.Width,
        job.Height);

    private ActionResult<ApiResponse<T>> Failure<T>(YouTubePublishException ex)
    {
        var body = ApiResponse<T>.Fail(ex.Message, new ApiError(ex.Code, ex.Message));
        return ex.Code switch
        {
            "youtube-not-configured" or "encryption-not-configured" => StatusCode(StatusCodes.Status503ServiceUnavailable, body),
            "youtube-unreachable" => StatusCode(StatusCodes.Status502BadGateway, body),
            "youtube-busy" or "youtube-too-many-uploads" => StatusCode(StatusCodes.Status429TooManyRequests, body),
            _ => BadRequest(body)
        };
    }

    private ObjectResult SuggestFailure(int status, string code, string message) =>
        StatusCode(status, ApiResponse<YouTubeSuggestResponse>.Fail(message, new ApiError(code, message)));

    private string? RemoteAddress() => HttpContext.Connection.RemoteIpAddress?.ToString();

    private static bool IsChannelId(string? value) => value is not null && ChannelIdPattern().IsMatch(value);
    private static bool IsUploadId(string value) => UploadIdPattern().IsMatch(value);
    private static bool IsEntityId(string value) => EntityIdPattern().IsMatch(value);

    [GeneratedRegex("^UC[A-Za-z0-9_-]{22}$")]
    private static partial Regex ChannelIdPattern();

    [GeneratedRegex("^[0-9a-f]{32}$")]
    private static partial Regex UploadIdPattern();

    [GeneratedRegex("^[A-Za-z0-9_-]{1,64}$")]
    private static partial Regex EntityIdPattern();
}

public sealed record YouTubeConnectStartRequest(string? ReturnPath);
public sealed record YouTubeConnectStartResponse(string AuthorizationUrl);
public sealed record YouTubeConnectCompleteRequest(string? Code, string? State);
public sealed record YouTubeConnectCompleteResponse(YouTubeConnectionStatus Connection, string ReturnPath);

public sealed record YouTubePublishRequest(string? ChannelId, YouTubeVideoMetadata? Metadata, IReadOnlyList<string>? RelatedVideoIds = null,
    /// <summary>Posted as a comment once the video is on YouTube; empty posts nothing.</summary>
    string? FirstComment = null,
    /// <summary>A frame or an uploaded picture for the custom thumbnail; null leaves YouTube's own.</summary>
    YouTubeThumbnailChoice? Thumbnail = null,
    /// <summary>A calendar post of the caller's to link the finished video to; null links nothing.</summary>
    [System.ComponentModel.DataAnnotations.MaxLength(64)] string? PlanItemId = null);
public sealed record YouTubeVideosRefreshRequest(string? ProjectId, bool Force);

/// <param name="AvoidTitles">Titles already offered for this video; a new take writes different ones.</param>
/// <param name="TopicId">The caller's content topic the video belongs to; null looks for its planned post's topic.</param>
public sealed record YouTubeSuggestRequest(string? Language, bool Fresh, string? Tone = null, string? Brief = null, string? ProviderId = null,
    IReadOnlyList<string>? AvoidTitles = null, string? TopicId = null);
/// <param name="TranscriptSource">"youtube-captions", "render-audio", or null when nothing sung or said was available.</param>
/// <param name="Notes">Plain lines for the dialog about what the details could and couldn't be written from.</param>
public sealed record YouTubeSuggestResponse(
    string Title,
    string Description,
    IReadOnlyList<string> Tags,
    string ProviderId,
    IReadOnlyList<string> TitleOptions,
    IReadOnlyList<string> DescriptionOptions,
    IReadOnlyList<string> TagIdeas,
    string? PinnedComment = null,
    string? EngagementComment = null,
    string? TranscriptText = null,
    string? TranscriptSource = null,
    string? TopicId = null,
    IReadOnlyList<string>? Notes = null)
{
    /// <summary>When the details were first written, if they came from the saved library instead of a model call.</summary>
    public DateTime? SavedAtUtc { get; init; }

    /// <summary>How alike the saved details' video is to this one, 0-1 (1: the same video); null when written afresh.</summary>
    public double? SavedSimilarity { get; init; }

    /// <summary>Titles written for earlier videos of the same kind, to pick from.</summary>
    public IReadOnlyList<string>? SavedTitles { get; init; }
}
public sealed record YouTubeSuggestEngine(string Id, string Name, bool RunsLocally);
public sealed record YouTubeSuggestOptionsResponse(IReadOnlyList<YouTubeSuggestEngine> Engines, IReadOnlyList<string> Tones);

public sealed record YouTubeCategoryResponse(string Id, string Name);
public sealed record YouTubeLimitsResponse(int MaxTitleLength, int MaxDescriptionBytes, int MaxTagsLength);

public sealed record YouTubePublishStatusResponse(
    bool Configured,
    IReadOnlyList<YouTubeConnectionStatus> Channels,
    IReadOnlyList<YouTubeCategoryResponse> Categories,
    YouTubeLimitsResponse Limits);

public sealed record YouTubeVideoFactsResponse(double? DurationSeconds, long? SizeBytes, int? Width, int? Height, bool IsVertical);

public sealed record YouTubeDraftResponse(
    string Title,
    string Description,
    IReadOnlyList<string> Tags,
    /// <summary>The brand channel's default tags (Admin > Publishing), added to every upload's own.</summary>
    IReadOnlyList<string> ChannelTags,
    string CategoryId,
    string Privacy,
    bool MadeForKids,
    bool NotifySubscribers,
    /// <summary>The YouTube channel the project's brand channel publishes to, if one is set up.</summary>
    string? ChannelId,
    string BrandChannelName,
    YouTubeVideoFactsResponse Video,
    IReadOnlyList<YouTubeCheck> Errors,
    IReadOnlyList<YouTubeCheck> Warnings,
    /// <summary>The brand channel's default first comment, if one is set.</summary>
    string? FirstComment = null,
    /// <summary>A song or music project: the dialog opens set to YouTube Music.</summary>
    bool IsMusic = false);
