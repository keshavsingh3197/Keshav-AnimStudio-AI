using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Stories;
using AnimStudio.Domain.System;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

public sealed record AutomationVideoCandidate(
    string Kind,
    string Id,
    string Title,
    string? TopicId,
    string? TopicName,
    double? DurationSeconds,
    long? SizeBytes,
    bool IsVertical,
    bool IsUsed,
    DateTime CreatedAtUtc);

public sealed record AutomationPrepareResult(
    string DateKey,
    int RulesEvaluated,
    int PostsCreated,
    int PostsUpdated,
    int AutoVideosStarted,
    int AutoQueuedOrPublished,
    IReadOnlyList<string> Warnings,
    IReadOnlyList<AutomationPost> Posts);

public sealed record AutomationOverview(
    string DateKey,
    AutomationWorkspaceConfig Settings,
    EcosystemSignalsSnapshot Signals,
    IReadOnlyList<EcosystemWebsiteItem> Websites,
    IReadOnlyList<YouTubeConnectionStatus> ConnectedChannels,
    IReadOnlyList<ContentTopic> Topics,
    IReadOnlyList<AutomationRule> Rules,
    IReadOnlyList<AutomationPost> Posts,
    int UnusedDriveClipsCount,
    int FinishedRendersCount,
    WeeklyBufferSummary? WeeklyBuffer = null,
    int VideoTemplatesCount = 0);

public sealed record AutomationStorageImageItem(
    string Id,
    string ProjectId,
    string ProjectName,
    string Name,
    int? Width,
    int? Height,
    DateTime UpdatedAtUtc);

public sealed record AutomationCharacterProfileItem(
    string Id,
    string ProjectId,
    string ProjectName,
    string Name,
    string? Description,
    bool IsNarrator,
    string? SubtitleColorHex);

public sealed record AutomationStorageCatalog(
    IReadOnlyList<AutomationStorageImageItem> Images,
    IReadOnlyList<AutomationCharacterProfileItem> Characters);

/// <summary>
/// Central orchestration engine connecting live Hindu Panchang, Festivals, Daily Katha,
/// Aaj Ka Itihaas, Pratiyogita, and Central Admin ecosystem links with AnimStudio's Drive
/// Library, AI Story Agent renderer, Publishing Board, and YouTube uploaders.
/// </summary>
/// <summary>
/// A copy-and-paste script template for a post. <c>Kind</c> is <c>story</c> (Story Agent JSON) or <c>dialogue</c>
/// (Enhanced 3D lines); <c>Ready</c> is false while the story run is still researching, with <c>Message</c> saying why.
/// </summary>
public sealed record AutomationScriptTemplate(string Kind, bool Ready, string? Prompt, string? Message);

public sealed partial class EcosystemAutomationService(
    IAutomationRepository repository,
    IWebSettingRepository webSettings,
    IEcosystemSignalsClient signalsClient,
    IEcosystemConfigProvider ecosystemProvider,
    YouTubeConnectionStore connections,
    IYouTubePublicationRepository publications,
    GoogleDriveConnectionStore driveStore,
    GoogleDriveClient driveClient,
    IPhoneHandoffRepository handoffs,
    IRenderJobRepository renderJobs,
    IProjectRepository projects,
    IContentTopicRepository topicsRepo,
    ContentPlanningService planning,
    PublishQueueService publishQueue,
    YouTubeUploadManager uploadManager,
    StoryRunService storyRuns,
    IProceduralVideoGenerator proceduralVideoGenerator,
    ProceduralCommunityCardGenerator communityCardGenerator,
    IHttpClientFactory httpClientFactory,
    IOptionsMonitor<EcosystemServiceOptions> ecosystemServiceOptions,
    IAiExecutor ai,
    YouTubeVideoStatusClient videoClient,
    IObjectStore objectStore,
    AppDataPaths dataPaths,
    TimeProvider clock,
    ILogger<EcosystemAutomationService> logger,
    IAssetRepository? assets = null,
    ICharacterRepository? characters = null,
    AnimStudio.Application.Songs.SongLibrary? songLibrary = null,
    Microsoft.Extensions.Options.IOptions<AnimStudio.Infrastructure.Ffmpeg.FfmpegOptions>? ffmpegOptions = null,
    AnimStudio.Infrastructure.Ecosystem.CentralChannelVideoWriter? catalogWriter = null,
    IAiProviderRegistry? aiRegistry = null,
    IAiUsageRepository? aiUsage = null,
    IEffectClipRepository? effects = null,
    IAiSettingsRepository? aiSettingsRepo = null,
    YouTubeThumbnailService? thumbnailService = null,
    ProceduralFixedThumbnailGenerator? fixedThumbnailGenerator = null,
    ProceduralComedyThumbnailService? comedyThumbnailService = null,
    IYouTubeChannelAnalysisRepository? channelAnalyses = null,
    IVoiceProfileRepository? voiceProfiles = null,
    AnimStudio.Application.StudioVault.IStudioReferenceVaultService? referenceVault = null,
    FlowShortVoiceoverEnricher? shortVoiceoverEnricher = null,
    AnimStudio.Application.Clips.ClipMergeService? clipMerge = null,
    IMediaProbeService? mediaProbe = null,
    CreatorTutorialVideoRenderer? creatorTutorialRenderer = null,
    YouTubeChannelVideosClient? channelVideos = null)
{
    private const string WorkspaceConfigKey = "Automation:Workspace:Config";
    private const string StagingFolderName = "automation-staging";
    private const string CharacterLibraryProjectName = "Automation Characters Library";
    private const string BackgroundTemplatesProjectName = "Automation Background Templates";
    private const int ShortMaxSeconds = 180;

    /// <summary>Start of the post's stage summary while its story waits for a review; the web app matches on it.</summary>
    private const string ReviewSummaryPrefix = "Waiting for your review: ";
    private static readonly ConcurrentDictionary<string, SemaphoreSlim> PrepareLocks = new(StringComparer.OrdinalIgnoreCase);
    private static readonly string[] CharacterPalette =
    [
        "#93C5FD", "#FCA5A5", "#6EE7B7", "#DDD6FE", "#FDBA74", "#F9A8D4", "#A5F3FC"
    ];
    private static readonly JsonSerializerOptions JsonOpts = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    private DateTime UtcNow => clock.GetUtcNow().UtcDateTime;

    public async Task<AutomationWorkspaceConfig> GetWorkspaceConfigAsync(CancellationToken ct)
    {
        var all = await webSettings.ListAsync(ct).ConfigureAwait(false);
        var row = all.FirstOrDefault(s => string.Equals(s.Id, WorkspaceConfigKey, StringComparison.OrdinalIgnoreCase));
        if (!string.IsNullOrWhiteSpace(row?.Value))
        {
            try
            {
                var parsed = JsonSerializer.Deserialize<AutomationWorkspaceConfig>(row.Value, JsonOpts);
                if (parsed is not null) return parsed;
            }
            catch (JsonException ex)
            {
                logger.LogWarning(ex, "Stored automation workspace config could not be parsed; using defaults.");
            }
        }
        return new AutomationWorkspaceConfig { UpdatedAtUtc = UtcNow };
    }

    public async Task<AutomationWorkspaceConfig> SaveWorkspaceConfigAsync(
        AutomationWorkspaceConfig config,
        string? actorUserId,
        CancellationToken ct)
    {
        config.DefaultLocation = string.IsNullOrWhiteSpace(config.DefaultLocation)
            || config.DefaultLocation.Contains("New Delhi", StringComparison.OrdinalIgnoreCase)
            ? "India (IST)"
            : config.DefaultLocation.Trim();
        config.DefaultTimeZone = string.IsNullOrWhiteSpace(config.DefaultTimeZone) ? "Asia/Kolkata" : config.DefaultTimeZone.Trim();
        config.PanchangApiBaseUrl = NormalizeOptionalUrl(config.PanchangApiBaseUrl, "Panchang API URL");
        config.SocialApiBaseUrl = NormalizeOptionalUrl(config.SocialApiBaseUrl, "Social Analytics API URL");
        config.PratiyogitaApiBaseUrl = NormalizeOptionalUrl(config.PratiyogitaApiBaseUrl, "Pratiyogita API URL");
        config.PanchangDefaultThumbnailAssetId = string.IsNullOrWhiteSpace(config.PanchangDefaultThumbnailAssetId) ? null : config.PanchangDefaultThumbnailAssetId.Trim();
        config.PanchangDefaultBackgroundAssetId = string.IsNullOrWhiteSpace(config.PanchangDefaultBackgroundAssetId) ? null : config.PanchangDefaultBackgroundAssetId.Trim();
        config.PanchangThumbnailTitleTemplate = string.IsNullOrWhiteSpace(config.PanchangThumbnailTitleTemplate) ? null : config.PanchangThumbnailTitleTemplate.Trim();
        config.PanchangThumbnailSubtitleTemplate = string.IsNullOrWhiteSpace(config.PanchangThumbnailSubtitleTemplate) ? null : config.PanchangThumbnailSubtitleTemplate.Trim();
        config.PanchangPublishDaysBefore = Math.Clamp(config.PanchangPublishDaysBefore, 0, 3);
        config.PanchangPreferredPublishTime = NormalizeTimeHhMm(
            string.IsNullOrWhiteSpace(config.PanchangPreferredPublishTime) ? "19:30" : config.PanchangPreferredPublishTime);
        config.PanchangPredefinedTags = (config.PanchangPredefinedTags ?? [])
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim().TrimStart('#'))
            .Where(t => t.Length is >= 2 and <= 45 && !PanchangSearchFormatter.IsPollutedDevotionalTag(t))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(24)
            .ToList();
        config.PanchangThumbnailTemplateStyle = ProceduralThumbnailStyler.NormalizeTemplateStyle(config.PanchangThumbnailTemplateStyle);
        config.PanchangDefaultClipTemplateId = string.IsNullOrWhiteSpace(config.PanchangDefaultClipTemplateId)
            ? null
            : config.PanchangDefaultClipTemplateId.Trim();
        config.AdvanceBufferDays = Math.Clamp(config.AdvanceBufferDays <= 0 ? 14 : config.AdvanceBufferDays, 7, 14);
        config.UpdatedAtUtc = UtcNow;

        await webSettings.UpsertAsync(new WebSetting
        {
            Id = WorkspaceConfigKey,
            Value = JsonSerializer.Serialize(config, JsonOpts),
            UpdatedAt = config.UpdatedAtUtc,
            UpdatedByUserId = actorUserId
        }, ct).ConfigureAwait(false);

        // Keep existing Daily Panchang rule(s) aligned with the saved 1-day-before / peak time schedule default.
        if (!string.IsNullOrWhiteSpace(actorUserId))
        {
            try
            {
                var rules = await repository.ListRulesAsync(actorUserId, ct).ConfigureAwait(false);
                foreach (var r in rules.Where(r => r.SourceType == AutomationSourceType.HinduPanchang))
                {
                    if (r.PublishDaysBefore != config.PanchangPublishDaysBefore
                        || !string.Equals(r.PreferredPublishTime, config.PanchangPreferredPublishTime, StringComparison.Ordinal))
                    {
                        r.PublishDaysBefore = config.PanchangPublishDaysBefore;
                        r.PreferredPublishTime = config.PanchangPreferredPublishTime;
                        r.UpdatedAtUtc = config.UpdatedAtUtc;
                        await repository.UpsertRuleAsync(r, ct).ConfigureAwait(false);
                    }
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogDebug(ex, "Could not sync Panchang rule schedule after saving workspace settings.");
            }
        }

        return config;
    }

    public async Task<AutomationOverview> GetOverviewAsync(string userId, string? dateKey, CancellationToken ct)
    {
        var swTotal = System.Diagnostics.Stopwatch.StartNew();
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var effectiveDate = ResolveDateKey(dateKey, settings.DefaultTimeZone);

        static async Task<(T Value, long ElapsedMs)> MeasureAsync<T>(Task<T> task)
        {
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var value = await task.ConfigureAwait(false);
            return (value, sw.ElapsedMilliseconds);
        }

        var ecosystemTask = MeasureAsync(ecosystemProvider.GetAsync(forceRefresh: false, ct));
        var signalsTask = MeasureAsync(signalsClient.FetchAsync(
            effectiveDate,
            settings.DefaultLocation,
            settings.PanchangApiBaseUrl,
            settings.SocialApiBaseUrl,
            settings.PratiyogitaApiBaseUrl,
            ct));
        var channelsTask = MeasureAsync(connections.ListAsync(userId, ct));
        var topicsTask = MeasureAsync(topicsRepo.ListByUserAsync(userId, ct));
        var rulesTask = MeasureAsync(repository.ListRulesAsync(userId, ct));
        var postsTask = MeasureAsync(repository.ListPostsAsync(
            userId,
            effectiveDate,
            effectiveDate,
            null,
            100,
            ct));
        var bufferSlotsTask = MeasureAsync(repository.ListBufferSlotsAsync(
            userId,
            effectiveDate,
            DateOnly.Parse(effectiveDate).AddDays(13).ToString("yyyy-MM-dd"),
            500,
            ct));
        var unusedDriveTask = MeasureAsync(handoffs.CountUnusedDriveAsync(userId, ct));
        var projectsTask = MeasureAsync(projects.ListIdsByUserAsync(userId, 40, ct));
        var videoTemplatesTask = MeasureAsync(repository.ListVideoTemplatesAsync(userId, ct));

        await Task.WhenAll(ecosystemTask, signalsTask, channelsTask, topicsTask, rulesTask, postsTask, bufferSlotsTask, unusedDriveTask, projectsTask, videoTemplatesTask)
            .ConfigureAwait(false);
        var afterFetchMs = swTotal.ElapsedMilliseconds;

        logger.LogInformation(
            "Overview Breakdown({DateKey}): eco={EcoMs}ms, sig={SigMs}ms, chan={ChanMs}ms, topics={TopMs}ms, rules={RuleMs}ms, posts={PostMs}ms, buf={BufMs}ms, drive={DriveMs}ms, proj={ProjMs}ms",
            effectiveDate,
            ecosystemTask.Result.ElapsedMs,
            signalsTask.Result.ElapsedMs,
            channelsTask.Result.ElapsedMs,
            topicsTask.Result.ElapsedMs,
            rulesTask.Result.ElapsedMs,
            postsTask.Result.ElapsedMs,
            bufferSlotsTask.Result.ElapsedMs,
            unusedDriveTask.Result.ElapsedMs,
            projectsTask.Result.ElapsedMs);

        var rules = rulesTask.Result.Value.ToList();
        var rulesToUpgrade = rules.Where(r =>
            IsWorldHistorySource(r.SourceType)
            && IsGlobalEnglishChannelHint(r.TargetChannelHandle, r.TargetChannelTitle)
            && (!string.Equals(r.Language, "en", StringComparison.OrdinalIgnoreCase)
                || string.IsNullOrWhiteSpace(r.Location)
                || r.Location.Contains("India", StringComparison.OrdinalIgnoreCase))).ToList();
        if (rulesToUpgrade.Count > 0)
        {
            foreach (var r in rulesToUpgrade)
            {
                r.Language = "en";
                if (string.IsNullOrWhiteSpace(r.Location) || r.Location.Contains("India", StringComparison.OrdinalIgnoreCase))
                    r.Location = "Global (English)";
                r.UpdatedAtUtc = UtcNow;
            }
            await Task.WhenAll(rulesToUpgrade.Select(r => repository.UpsertRuleAsync(r, ct))).ConfigureAwait(false);
        }

        var posts = postsTask.Result.Value.ToList();
        foreach (var post in posts.Where(p => p.Status == AutomationPostStatus.GeneratingVideo))
        {
            await PollStoryRunProgressAsync(post, settings, ct).ConfigureAwait(false);
        }
        // Cards prepared twice for one pipeline + day (older unstable keys, or two API instances racing) collapse here.
        await RemoveDuplicateDraftsAsync(posts, ct).ConfigureAwait(false);

        var unusedDriveCount = unusedDriveTask.Result.Value;
        var projectIds = projectsTask.Result.Value.ToList();
        var finishedRenders = await renderJobs.CountCompletedWithOutputAsync(projectIds, ct).ConfigureAwait(false);

        await RefreshOverviewVerificationAsync(posts, signalsTask.Result.Value, ct).ConfigureAwait(false);

        var weeklyBuffer = ComputeWeeklyBufferSummary(
            effectiveDate,
            rules,
            bufferSlotsTask.Result.Value,
            channelsTask.Result.Value,
            ecosystemTask.Result.Value,
            settings.AdvanceBufferDays);

        logger.LogInformation(
            "Automation GetOverview({DateKey}) completed in {TotalMs}ms (parallelFetch={FetchMs}ms, posts={PostsCount}, rules={RulesCount})",
            effectiveDate, swTotal.ElapsedMilliseconds, afterFetchMs, posts.Count, rules.Count);

        return new AutomationOverview(
            effectiveDate,
            settings,
            signalsTask.Result.Value,
            ecosystemTask.Result.Value.Websites,
            channelsTask.Result.Value,
            topicsTask.Result.Value,
            rules,
            posts,
            unusedDriveCount,
            finishedRenders,
            weeklyBuffer,
            videoTemplatesTask.Result.Value.Count);
    }

    public Task<IReadOnlyList<AutomationRule>> ListRulesAsync(string userId, CancellationToken ct) =>
        repository.ListRulesAsync(userId, ct);

    public async Task<AutomationRule> SaveRuleAsync(string userId, string? id, AutomationRule draft, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(draft.Name))
            throw EditingException.Invalid("rule-name-required", "Give this automation pipeline a clear name.");

        AutomationRule rule;
        if (!string.IsNullOrWhiteSpace(id))
        {
            rule = await repository.GetRuleAsync(id.Trim(), ct).ConfigureAwait(false)
                ?? throw new KeyNotFoundException();
            if (!string.Equals(rule.UserId, userId, StringComparison.Ordinal))
                throw new UnauthorizedAccessException();
        }
        else
        {
            rule = new AutomationRule
            {
                Id = $"ar_{Guid.NewGuid():n}",
                UserId = userId,
                CreatedAtUtc = UtcNow
            };
        }

        rule.Name = draft.Name.Trim();
        rule.Description = string.IsNullOrWhiteSpace(draft.Description) ? null : draft.Description.Trim();
        rule.Enabled = draft.Enabled;
        rule.SourceType = draft.SourceType;
        rule.Mode = draft.Mode;
        rule.VideoStrategy = draft.VideoStrategy;
        rule.VideoFormat = draft.VideoFormat;
        rule.TargetChannelId = string.IsNullOrWhiteSpace(draft.TargetChannelId) ? null : draft.TargetChannelId.Trim();
        rule.TargetChannelHandle = string.IsNullOrWhiteSpace(draft.TargetChannelHandle) ? null : draft.TargetChannelHandle.Trim();
        rule.TargetChannelTitle = string.IsNullOrWhiteSpace(draft.TargetChannelTitle) ? null : draft.TargetChannelTitle.Trim();
        rule.BrandChannelId = string.IsNullOrWhiteSpace(draft.BrandChannelId) ? null : draft.BrandChannelId.Trim();
        rule.TopicId = string.IsNullOrWhiteSpace(draft.TopicId) ? null : draft.TopicId.Trim();
        rule.TopicName = string.IsNullOrWhiteSpace(draft.TopicName) ? null : draft.TopicName.Trim();
        rule.Language = string.IsNullOrWhiteSpace(draft.Language) ? "hi" : draft.Language.Trim().ToLowerInvariant();
        rule.TargetSeconds = Math.Clamp(draft.TargetSeconds, MinVideoSeconds, MaxSecondsFor(rule.VideoFormat));
        rule.Location = string.IsNullOrWhiteSpace(draft.Location)
            || draft.Location.Contains("New Delhi", StringComparison.OrdinalIgnoreCase)
            ? "India (IST)"
            : draft.Location.Trim();
        rule.PreferredPublishTime = NormalizeTimeHhMm(draft.PreferredPublishTime);
        rule.TimeZoneId = string.IsNullOrWhiteSpace(draft.TimeZoneId) ? "Asia/Kolkata" : draft.TimeZoneId.Trim();
        rule.PublishDaysBefore = Math.Clamp(draft.PublishDaysBefore, 0, 3);
        rule.DaysOfWeek = draft.DaysOfWeek.Where(d => d is >= 0 and <= 6).Distinct().OrderBy(d => d).ToList();
        rule.FestivalLeadDays = Math.Clamp(draft.FestivalLeadDays, 0, 7);
        rule.FunnelWebsiteKeys = draft.FunnelWebsiteKeys.Where(k => !string.IsNullOrWhiteSpace(k)).Select(k => k.Trim().ToLowerInvariant()).Distinct().ToList();
        rule.SocialFunnelSlug = string.IsNullOrWhiteSpace(draft.SocialFunnelSlug) ? null : draft.SocialFunnelSlug.Trim();
        rule.Privacy = YouTubePublishValidator.Privacies.Contains(draft.Privacy, StringComparer.OrdinalIgnoreCase) ? draft.Privacy.ToLowerInvariant() : "public";
        rule.CategoryId = YouTubePublishValidator.Categories.ContainsKey(draft.CategoryId ?? string.Empty) ? draft.CategoryId! : "22";
        rule.MadeForKids = draft.MadeForKids;
        rule.IncludePinnedComment = draft.IncludePinnedComment;
        rule.PromptTemplateOverride = string.IsNullOrWhiteSpace(draft.PromptTemplateOverride) ? null : draft.PromptTemplateOverride.Trim();
        rule.DescriptionFooterOverride = string.IsNullOrWhiteSpace(draft.DescriptionFooterOverride) ? null : draft.DescriptionFooterOverride.Trim();
        rule.CustomTopicPrompt = string.IsNullOrWhiteSpace(draft.CustomTopicPrompt) ? null : draft.CustomTopicPrompt.Trim();
        rule.SubtitlePreset = NormalizeSubtitlePreset(draft.SubtitlePreset);
        rule.VisualEngine = draft.VisualEngine;
        rule.NarrativeMode = draft.NarrativeMode;
        rule.ComedyStyle = draft.ComedyStyle;
        rule.AutoInsertMemes = draft.AutoInsertMemes;
        rule.ShowWatermark = draft.ShowWatermark;
        rule.PreferFast2DAnimation = draft.PreferFast2DAnimation;
        rule.PreferredRenderEngine = NormalizePreferredRenderEngine(draft.PreferredRenderEngine);
        rule.SpeechProviderId = string.IsNullOrWhiteSpace(draft.SpeechProviderId) ? null : draft.SpeechProviderId.Trim();
        rule.DeityFocus = draft.SourceType == AutomationSourceType.DevotionalPrarthana || !string.IsNullOrWhiteSpace(draft.DeityFocus)
            ? DevotionalPrarthanaCatalog.NormalizeDeityFocus(draft.DeityFocus)
            : null;
        rule.YouTubePlaylistId = YouTubeChannelVideosClient.IsPlaylistId(draft.YouTubePlaylistId?.Trim()) ? draft.YouTubePlaylistId!.Trim() : null;
        rule.AutoAddToPlaylist = draft.AutoAddToPlaylist;
        if (draft.SourceType == AutomationSourceType.DevotionalPrarthana && rule.VisualEngine == AutomationVisualEngine.Auto)
            rule.VisualEngine = AutomationVisualEngine.DevotionalImageReel;
        var (ownedVoiceId, ownedVoiceName) = await ResolveOwnedVoiceProfileAsync(userId, draft.VoiceProfileId, ct).ConfigureAwait(false);
        rule.VoiceProfileId = ownedVoiceId;
        rule.VoiceProfileName = ownedVoiceName;
        if (rule.SourceType == AutomationSourceType.FunnyComedy && string.Equals(rule.CategoryId, "22", StringComparison.Ordinal))
            rule.CategoryId = "23";
        if (rule.TargetSeconds > ShortMaxSeconds)
        {
            rule.VideoFormat = AutomationVideoFormat.Wide;
            rule.NarrativeMode = AutomationNarrativeMode.FullStory;
        }
        else if (rule.NarrativeMode == AutomationNarrativeMode.FullStory && rule.TargetSeconds < 95)
        {
            rule.TargetSeconds = rule.SourceType == AutomationSourceType.DailyKatha ? 220 : 165;
            if (rule.TargetSeconds > ShortMaxSeconds)
                rule.VideoFormat = AutomationVideoFormat.Wide;
        }
        else if (rule.NarrativeMode == AutomationNarrativeMode.ShortReel && rule.TargetSeconds > 60)
        {
            rule.TargetSeconds = 55;
        }
        rule.AttachedAssetIds = [.. draft.AttachedAssetIds
            .Where(a => !string.IsNullOrWhiteSpace(a))
            .Select(a => a.Trim())
            .Distinct(StringComparer.Ordinal)
            .Take(40)];
        rule.EnableCharacterDialogue = draft.EnableCharacterDialogue;
        rule.SpeakerAName = string.IsNullOrWhiteSpace(draft.SpeakerAName) ? null : draft.SpeakerAName.Trim();
        rule.SpeakerBName = string.IsNullOrWhiteSpace(draft.SpeakerBName) ? null : draft.SpeakerBName.Trim();
        rule.SortOrder = draft.SortOrder;
        rule.Language = string.IsNullOrWhiteSpace(rule.Language) ? "hi" : rule.Language.Trim().ToLowerInvariant();
        rule.UpdatedAtUtc = UtcNow;

        if (!string.IsNullOrWhiteSpace(rule.TargetChannelId))
        {
            var conn = await connections.GetAsync(userId, rule.TargetChannelId, ct).ConfigureAwait(false);
            if (conn is not null)
            {
                rule.TargetChannelTitle = conn.ChannelTitle;
                rule.TargetChannelHandle = conn.ChannelHandle;
            }
        }

        // Personal/global English outlets (@keshavsinghworld) target international viewers cleanly in English.
        if (IsGlobalEnglishChannelHint(rule.TargetChannelHandle, rule.TargetChannelTitle) && IsWorldHistorySource(rule.SourceType))
        {
            rule.Language = "en";
            if (string.IsNullOrWhiteSpace(rule.Location) || rule.Location.Contains("India", StringComparison.OrdinalIgnoreCase))
                rule.Location = "Global (English)";
        }

        await repository.UpsertRuleAsync(rule, ct).ConfigureAwait(false);
        return rule;
    }

    public async Task DeleteRuleAsync(string userId, string id, CancellationToken ct)
    {
        var existing = await repository.GetRuleAsync(id, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        if (!string.Equals(existing.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        await repository.DeleteRuleAsync(id, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// Dynamically creates sensible starter rules matched to the user's actually connected YouTube channels
    /// and Central Admin channel metadata — zero channel handles or IDs are hardcoded in source.
    /// </summary>
    public async Task<IReadOnlyList<AutomationRule>> BootstrapDefaultRulesAsync(string userId, CancellationToken ct)
    {
        var existing = await repository.ListRulesAsync(userId, ct).ConfigureAwait(false);
        if (existing.Count > 0)
        {
            var rebalanced = await RebalanceStarterChannelsAsync(userId, ct).ConfigureAwait(false);
            return rebalanced.Rules;
        }

        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var ecosystem = await ecosystemProvider.GetAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var connected = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var topics = (await topicsRepo.ListByUserAsync(userId, ct).ConfigureAwait(false)).ToList();

        var channelMap = ResolveStarterChannels(connected, ecosystem);
        var devotionalChannel = channelMap.Devotional ?? channelMap.AnyFallback;
        var worldChannel = channelMap.WorldHistory ?? channelMap.AnyFallback;

        var panchangTopic = await EnsureTopicAsync(userId, topics, "Hindu Panchang & Muhurat", devotionalChannel?.ChannelId, devotionalChannel?.Title, ct).ConfigureAwait(false);
        var festivalTopic = await EnsureTopicAsync(userId, topics, "Hindu Festivals & Vrat", devotionalChannel?.ChannelId, devotionalChannel?.Title, ct).ConfigureAwait(false);
        var kathaTopic = await EnsureTopicAsync(userId, topics, "Daily Vedic Katha", devotionalChannel?.ChannelId, devotionalChannel?.Title, ct).ConfigureAwait(false);
        var rashifalTopic = await EnsureTopicAsync(userId, topics, "Daily Rashifal (12 Rashis)", devotionalChannel?.ChannelId, devotionalChannel?.Title, ct).ConfigureAwait(false);
        var historyTopic = await EnsureTopicAsync(userId, topics, "Aaj Ka Itihaas", worldChannel?.ChannelId, worldChannel?.Title, ct).ConfigureAwait(false);
        var spotlightTopic = await EnsureTopicAsync(userId, topics, "Pratiyogita & Creator Ecosystem", worldChannel?.ChannelId, worldChannel?.Title, ct).ConfigureAwait(false);

        var now = UtcNow;
        var panchangPublishTime = string.IsNullOrWhiteSpace(settings.PanchangPreferredPublishTime) ? "19:30" : settings.PanchangPreferredPublishTime;
        var panchangRule = BuildStarterRule(userId, 1, "Daily Hindu Panchang & Muhurat", "Daily Tithi, Nakshatra, Choghadiya, Shubh Muhurat, Rahu Kaal & Disha Shool routed to devotional channel.",
            AutomationSourceType.HinduPanchang, devotionalChannel, panchangTopic, panchangPublishTime, settings, ["panchang", "social", "hub", "studio"], "22", now);
        panchangRule.ShowWatermark = false;
        panchangRule.PreferFast2DAnimation = true;
        panchangRule.PublishDaysBefore = Math.Clamp(settings.PanchangPublishDaysBefore, 0, 3);
        panchangRule.VideoStrategy = AutomationVideoStrategy.PreferClipTemplatesWithGeminiVoice;

        var rashifalRule = BuildStarterRule(userId, 7, "Daily Rashifal Teaser -> Website Redirect", "Optional daily Rashifal teaser directing viewers to panchang.keshavsingh.in/rashifal for personalized name lookup (disabled by default so Panchang handles daily website redirects cleanly).",
            AutomationSourceType.DailyRashifal, devotionalChannel, rashifalTopic, "06:00", settings, ["panchang", "studio"], "22", now);
        rashifalRule.ShowWatermark = false;
        rashifalRule.PreferFast2DAnimation = true;
        rashifalRule.TargetSeconds = 30;
        rashifalRule.Enabled = false;

        var kathaShortRule = BuildStarterRule(userId, 2, "Daily Granth Katha Short (Shiv, Vishnu, Ram, Hanuman, Gita)", "Yugantara-style daily scripture mystery & character-dialogue Short (9:16) rotating across Shiv, Hanuman, Vishnu, Gita & Ram.",
            AutomationSourceType.DailyKatha, devotionalChannel, kathaTopic, "07:30", settings, ["panchang", "studio"], "22", now);
        kathaShortRule.VideoFormat = AutomationVideoFormat.Vertical;
        kathaShortRule.NarrativeMode = AutomationNarrativeMode.ShortReel;
        kathaShortRule.TargetSeconds = 58;
        kathaShortRule.DeityFocus = "auto";
        kathaShortRule.EnableCharacterDialogue = true;

        var festivalRule = BuildStarterRule(userId, 3, "Upcoming Festivals, Ekadashi & Vrat Alert", "Automatic Puja Vidhi & significance alerts from the Panchang festival engine.",
            AutomationSourceType.HinduFestival, devotionalChannel, festivalTopic, "10:30", settings, ["panchang", "studio"], "22", now);

        var kathaRule = BuildStarterRule(userId, 4, "Evening Daily Vedic Katha & Mantra", "Sacred spiritual full-story video (>3 min 16:9) + mantra from Granth & Hindu Panchang cultural feed.",
            AutomationSourceType.DailyKatha, devotionalChannel, kathaTopic, "19:30", settings, ["panchang", "studio"], "22", now);
        kathaRule.VideoFormat = AutomationVideoFormat.Wide;
        kathaRule.NarrativeMode = AutomationNarrativeMode.FullStory;
        kathaRule.TargetSeconds = 220;
        kathaRule.EnableCharacterDialogue = true;

        var isWorldGlobalEnglish = IsGlobalEnglishChannelHint(worldChannel?.Handle, worldChannel?.Title);
        var historyRule = BuildStarterRule(userId, 5, "World Milestones & On This Day History", "Global English documentary stories & verified On-This-Day milestones for international viewers.",
            AutomationSourceType.AajKaItihaas, worldChannel, historyTopic, "18:00", settings, ["panchang", "pratiyogita", "blog", "studio"], "27", now);
        var spotlightRule = BuildStarterRule(userId, 6, "Global AI Creator Tools & Ecosystem Spotlight", "Showcases AI storytelling, YouTube growth analytics & creator workflows in clean international English.",
            AutomationSourceType.EcosystemSpotlight, worldChannel, spotlightTopic, "20:30", settings, ["pratiyogita", "social", "studio", "blog"], "28", now);
        if (isWorldGlobalEnglish)
        {
            historyRule.Language = "en";
            historyRule.Location = "Global (English)";
            spotlightRule.Language = "en";
            spotlightRule.Location = "Global (English)";
        }

        var creatorTipsTopic = await EnsureTopicAsync(userId, topics, "YouTuber & Creator Tips", worldChannel?.ChannelId, worldChannel?.Title, ct).ConfigureAwait(false);
        var creatorTipsRule = BuildStarterRule(userId, 9, "Daily YouTuber & Creator Tips", "Daily masked live YouTube Studio tutorials, animated creator growth stats & talking-head presenter PIP routed to global English channel.",
            AutomationSourceType.CreatorTips, worldChannel, creatorTipsTopic, "19:00", settings, ["studio", "hub", "social"], "28", now);
        creatorTipsRule.Mode = AutomationPostMode.PreviewOnly;
        creatorTipsRule.VideoFormat = AutomationVideoFormat.Vertical;
        creatorTipsRule.VisualEngine = AutomationVisualEngine.CreatorTutorialStudio;
        creatorTipsRule.Language = "en";
        creatorTipsRule.Location = "Global (English)";

        var defaults = new[]
        {
            panchangRule,
            kathaShortRule,
            festivalRule,
            kathaRule,
            historyRule,
            spotlightRule,
            creatorTipsRule,
            await BuildFunnyComedyStarterRuleAsync(userId, 8, worldChannel, settings, now, ct).ConfigureAwait(false),
            rashifalRule
        };

        foreach (var r in defaults)
        {
            await repository.UpsertRuleAsync(r, ct).ConfigureAwait(false);
        }
        return defaults;
    }

    public async Task<AutomationPrepareResult> PrepareForDateAsync(
        string userId,
        string? dateKey,
        string? ruleId,
        bool forceRegenerate,
        CancellationToken ct)
    {
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var effectiveDate = ResolveDateKey(dateKey, settings.DefaultTimeZone);
        // Serialize preparation per (userId, effectiveDate) so overlapping worker/UI calls
        // cannot race past the fingerprint check and insert duplicate cards.
        var gate = PrepareLocks.GetOrAdd($"{userId}:{effectiveDate}", static _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            return await PrepareForDateCoreAsync(userId, effectiveDate, ruleId, forceRegenerate, settings, ct).ConfigureAwait(false);
        }
        finally
        {
            gate.Release();
        }
    }

    private async Task<AutomationPrepareResult> PrepareForDateCoreAsync(
        string userId,
        string effectiveDate,
        string? ruleId,
        bool forceRegenerate,
        AutomationWorkspaceConfig settings,
        CancellationToken ct)
    {
        var rules = await repository.ListRulesAsync(userId, ct).ConfigureAwait(false);
        var selectedRules = string.IsNullOrWhiteSpace(ruleId)
            ? rules.Where(r => r.Enabled).ToList()
            : rules.Where(r => string.Equals(r.Id, ruleId.Trim(), StringComparison.Ordinal)).ToList();

        if (selectedRules.Count == 0)
        {
            return new AutomationPrepareResult(effectiveDate, 0, 0, 0, 0, 0, ["No enabled automation rules found. Create or bootstrap rules first."], []);
        }

        var ecosystem = await ecosystemProvider.GetAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var leadLocation = selectedRules.FirstOrDefault()?.Location ?? settings.DefaultLocation;
        var signals = await signalsClient.FetchAsync(
            effectiveDate,
            leadLocation,
            settings.PanchangApiBaseUrl,
            settings.SocialApiBaseUrl,
            settings.PratiyogitaApiBaseUrl,
            ct).ConfigureAwait(false);

        var targetDay = DateOnly.Parse(effectiveDate).DayOfWeek;
        var userHandoffs = await handoffs.ListByUserAsync(userId, null, 500, ct).ConfigureAwait(false);
        var usedHandoffIds = (await repository.ListPostsAsync(userId, null, null, null, 400, ct).ConfigureAwait(false))
            .Where(p => p.AttachedHandoffId is not null && p.Status != AutomationPostStatus.Skipped)
            .Select(p => p.AttachedHandoffId!)
            .ToHashSet(StringComparer.Ordinal);
        var maxFestivalLead = selectedRules
            .Where(r => r.SourceType == AutomationSourceType.HinduFestival)
            .Select(r => Math.Clamp(r.FestivalLeadDays, 0, 7))
            .DefaultIfEmpty(0)
            .Max();
        var lookupEnd = maxFestivalLead > 0
            ? DateOnly.Parse(effectiveDate).AddDays(maxFestivalLead).ToString("yyyy-MM-dd")
            : effectiveDate;
        var postsOnDate = (await repository.ListPostsAsync(userId, effectiveDate, lookupEnd, null, 400, ct).ConfigureAwait(false)).ToList();
        var duplicatesRemoved = await RemoveDuplicateDraftsAsync(postsOnDate, ct).ConfigureAwait(false);

        var userRenders = await LoadFinishedRendersAsync(userId, ct).ConfigureAwait(false);
        var userClipTemplates = settings.UseClipTemplatesForAutomation
            ? await repository.ListVideoTemplatesAsync(userId, ct).ConfigureAwait(false)
            : [];
        var created = 0;
        var updated = 0;
        var autoVideosStarted = 0;
        var autoQueued = 0;
        var touchedPosts = new List<AutomationPost>();

        foreach (var rule in selectedRules)
        {
            if (string.IsNullOrWhiteSpace(ruleId) && rule.DaysOfWeek.Count > 0 && !rule.DaysOfWeek.Contains((int)targetDay))
                continue;

            var ruleSignals = string.Equals(rule.Location, leadLocation, StringComparison.OrdinalIgnoreCase)
                ? signals
                : await signalsClient.FetchAsync(effectiveDate, rule.Location, settings.PanchangApiBaseUrl, settings.SocialApiBaseUrl, settings.PratiyogitaApiBaseUrl, ct).ConfigureAwait(false);

            var dedupedSignals = await DeduplicateSignalsForRuleAsync(userId, rule, effectiveDate, ruleSignals, ct).ConfigureAwait(false);
            var composedItems = AutomationContentComposer.ComposeForRule(rule, dedupedSignals, ecosystem, settings.PanchangPredefinedTags);
            foreach (var composed in composedItems)
            {
                var postDateKey = AutomationFactVerifier.ExtractIsoDateKey(composed.EventDateKey) ?? effectiveDate;
                var fingerprint = $"{postDateKey}:{rule.Id}:{composed.SourceItemKey}".ToLowerInvariant();
                var existing = AutomationPost.SelectPreferred(
                    postsOnDate.Where(p => string.Equals(p.Fingerprint, fingerprint, StringComparison.OrdinalIgnoreCase)));
                existing ??= await repository.FindPostByFingerprintAsync(userId, fingerprint, ct).ConfigureAwait(false);
                // One card per rule per day (festivals excepted): a slot prepared earlier under an older or
                // upstream-dependent key (e.g. Panchang API down, a different lead history event) is the same card.
                if (existing is null && IsSingleSlotSource(rule.SourceType))
                {
                    existing = AutomationPost.SelectPreferred(postsOnDate.Where(p =>
                        string.Equals(p.RuleId, rule.Id, StringComparison.Ordinal)
                        && string.Equals(p.DateKey, postDateKey, StringComparison.Ordinal)));
                }

                var isFestivalOverride = existing is not null
                    && rule.SourceType == AutomationSourceType.DailyKatha
                    && !string.Equals(existing.Fingerprint, fingerprint, StringComparison.OrdinalIgnoreCase)
                    && ChannelContentDeduplicator.HasFestivalMatchingKatha(dedupedSignals.DailyKatha, dedupedSignals.UpcomingFestivals, postDateKey);
                if (isFestivalOverride && existing is { Status: AutomationPostStatus.Publishing or AutomationPostStatus.Published })
                {
                    existing = null;
                }

                if (existing is not null && !forceRegenerate && !isFestivalOverride)
                {
                    touchedPosts.Add(existing);
                    continue;
                }
                if (existing is { Status: AutomationPostStatus.Publishing or AutomationPostStatus.Published })
                {
                    touchedPosts.Add(existing);
                    continue;
                }

                // HinduPanchang uses deterministic search-engineered bilingual titles, exact verified timings,
                // and calibrated 35-48s Short narration — skip AI script rewriting so titles & timings stay exact.
                var shouldUseAiRefinement = settings.UseAiScriptRefinement
                    && rule.SourceType != AutomationSourceType.HinduPanchang;
                var refined = shouldUseAiRefinement
                    ? await TryRefineWithAiAsync(userId, rule, composed, ct).ConfigureAwait(false)
                    : (Content: composed, UsedAi: false);

                var scheduledUtc = ResolveNonOverlappingPeakScheduleUtc(
                    rule,
                    postDateKey,
                    postsOnDate,
                    touchedPosts,
                    existing?.Id);
                var post = existing ?? new AutomationPost
                {
                    Id = $"ap_{Guid.NewGuid():n}",
                    UserId = userId,
                    RuleId = rule.Id,
                    CreatedAtUtc = UtcNow
                };

                post.RuleName = rule.Name;
                post.SourceType = rule.SourceType;
                post.DateKey = postDateKey;
                post.Fingerprint = fingerprint;
                post.SourceItemKey = composed.SourceItemKey;
                post.SourceTitle = composed.SourceTitle;
                post.SourceSummary = composed.SourceSummary;
                post.TargetChannelId = rule.TargetChannelId;
                post.TargetChannelHandle = rule.TargetChannelHandle;
                post.TargetChannelTitle = rule.TargetChannelTitle;
                post.TopicId = rule.TopicId;
                post.TopicName = rule.TopicName;
                post.Title = refined.Content.Title;
                post.Script = refined.Content.Script;
                post.AiVideoPrompt = refined.Content.AiVideoPrompt;
                post.AiThumbnailPrompt = refined.Content.AiThumbnailPrompt;
                post.Description = refined.Content.Description;
                post.PinnedComment = refined.Content.PinnedComment;
                post.Tags = [.. refined.Content.Tags];
                post.CategoryId = rule.CategoryId;
                post.Privacy = rule.Privacy;
                post.MadeForKids = rule.MadeForKids;
                post.Format = rule.VideoFormat;
                post.Language = rule.Language;
                post.PrimaryDestinationUrl = refined.Content.PrimaryDestinationUrl;
                post.TrackedFunnelUrls = [.. refined.Content.TrackedLinks];
                post.ScheduledAtUtc = forceRegenerate ? scheduledUtc : (post.ScheduledAtUtc ?? scheduledUtc);
                post.GeneratedByAi = refined.UsedAi;
                post.CommunityPostText = refined.Content.CommunityPostText;
                post.CommunityPollOptions = [.. (refined.Content.CommunityPollOptions ?? [])];
                post.HeaderBannerText = refined.Content.HeaderBannerText;
                post.EventColorHex = refined.Content.EventColorHex;
                post.EnableCharacterDialogue = rule.EnableCharacterDialogue;
                post.SpeakerAName = rule.SpeakerAName;
                post.SpeakerBName = rule.SpeakerBName;
                post.SubtitlePreset = NormalizeSubtitlePreset(rule.SubtitlePreset);
                post.VisualEngine = rule.VisualEngine;
                post.NarrativeMode = rule.NarrativeMode;
                post.ComedyStyle = rule.ComedyStyle;
                post.AutoInsertMemes = rule.AutoInsertMemes;
                post.VoiceProfileId = rule.VoiceProfileId;
                post.VoiceProfileName = rule.VoiceProfileName;
                if (rule.SourceType == AutomationSourceType.DevotionalPrarthana || rule.VisualEngine == AutomationVisualEngine.DevotionalImageReel)
                {
                    post.Stage ??= new AutomationStageSettings();
                    if (post.Stage.PresentationMode == AutomationStagePresentation.Default)
                        post.Stage.PresentationMode = AutomationStagePresentation.DevotionalImageReel;
                    if (post.Stage.BackgroundMotion == AutomationBackdropMotion.Still)
                        post.Stage.BackgroundMotion = AutomationBackdropMotion.AutoSmooth;
                    post.Stage.BgmVolumePercent ??= 28;
                    post.Stage.VoiceProfileId ??= rule.VoiceProfileId;
                }
                post.ShowWatermark = rule.ShowWatermark
                    ?? (rule.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal
                        ? settings.PanchangShowWatermark
                        : null);
                var postHasMultiScene = !string.IsNullOrWhiteSpace(post.Script)
                    && post.Script.Contains("[SCENE]:", StringComparison.OrdinalIgnoreCase);
                post.PreferFast2DAnimation = !postHasMultiScene
                    && (rule.PreferFast2DAnimation
                        || (rule.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal
                            && settings.PanchangUseFast2DAnimation));
                post.PreferredRenderEngine = NormalizePreferredRenderEngine(rule.PreferredRenderEngine);
                post.SpeechProviderId = rule.SpeechProviderId;

                if (existing is not null && (forceRegenerate || isFestivalOverride))
                {
                    post.AttachedHandoffId = null;
                    post.AttachedHandoffTitle = null;
                    post.AttachedRenderJobId = null;
                    post.AttachedProjectId = null;
                    post.AttachedVideoSourceLabel = null;
                    post.Status = AutomationPostStatus.PreparedPreview;
                    if (post.Stage is not null)
                        post.Stage.BackgroundTemplateAssetId = null;
                    await DeleteThumbnailObjectAsync(post, ct).ConfigureAwait(false);
                }

                if (rule.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.DailyRashifal)
                {
                    if (!postHasMultiScene && !string.IsNullOrWhiteSpace(settings.PanchangDefaultBackgroundAssetId))
                    {
                        post.Stage ??= new AutomationStageSettings();
                        if (string.IsNullOrWhiteSpace(post.Stage.BackgroundTemplateAssetId))
                            post.Stage.BackgroundTemplateAssetId = settings.PanchangDefaultBackgroundAssetId;
                    }
                    if (!string.IsNullOrWhiteSpace(settings.PanchangDefaultThumbnailAssetId)
                        && string.IsNullOrWhiteSpace(post.ThumbnailStorageKey))
                    {
                        await ApplyDefaultAssetThumbnailBestEffortAsync(userId, post, settings.PanchangDefaultThumbnailAssetId, ct).ConfigureAwait(false);
                    }
                }
                if (settings.UseClipTemplatesForAutomation
                    && userClipTemplates.Count > 0
                    && post.SelectedClipTemplateIds.Count == 0
                    && string.IsNullOrWhiteSpace(post.AttachedRenderJobId))
                {
                    var (plannedIds, plannedLabel) = ResolvePlannedClipTemplatePreview(
                        userClipTemplates,
                        post.SourceType,
                        post.Format,
                        settings.PanchangDefaultClipTemplateId);
                    if (plannedIds.Count > 0)
                        post.SelectedClipTemplateIds = plannedIds;
                    if (!string.IsNullOrWhiteSpace(plannedLabel))
                        post.SelectedClipTemplateName = plannedLabel;
                }
                if (rule.TargetSeconds > ShortMaxSeconds)
                {
                    post.TargetSeconds = Math.Clamp(rule.TargetSeconds, 185, MaxSecondsFor(AutomationVideoFormat.Wide));
                    post.Format = AutomationVideoFormat.Wide;
                    post.NarrativeMode = AutomationNarrativeMode.FullStory;
                }
                else if (post.NarrativeMode == AutomationNarrativeMode.FullStory && post.TargetSeconds is null or < 95)
                    post.TargetSeconds = Math.Clamp(rule.TargetSeconds >= 95 ? rule.TargetSeconds : 165, 95, MaxSecondsFor(post.Format));
                else if (post.NarrativeMode == AutomationNarrativeMode.ShortReel)
                    post.TargetSeconds = Math.Clamp(rule.TargetSeconds <= 60 ? rule.TargetSeconds : 55, 25, 60);
                if (post.AttachedAssetIds.Count == 0 && rule.AttachedAssetIds.Count > 0)
                    post.AttachedAssetIds = [.. rule.AttachedAssetIds];
                post.UpdatedAtUtc = UtcNow;

                if (existing is null)
                {
                    // Another API instance (local dev + hosted server share one database) may prepare the same
                    // slot at the same moment; the in-process lock cannot see it. Save, re-read, and let one card
                    // win the same way on every instance so both converge on a single card.
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    var winner = await ResolveSlotWinnerAsync(userId, post, ct).ConfigureAwait(false);
                    if (!string.Equals(winner.Id, post.Id, StringComparison.Ordinal))
                    {
                        await repository.DeletePostAsync(post.Id, ct).ConfigureAwait(false);
                        if (!postsOnDate.Any(p => string.Equals(p.Id, winner.Id, StringComparison.Ordinal)))
                            postsOnDate.Add(winner);
                        touchedPosts.Add(winner);
                        continue;
                    }
                }

                if (post.Format == AutomationVideoFormat.CommunityPost)
                {
                    if (string.IsNullOrWhiteSpace(post.CommunityCardStorageKey) && rule.Mode != AutomationPostMode.PreviewOnly)
                    {
                        await AttachCommunityPromoCardAsync(post, ct).ConfigureAwait(false);
                    }
                    post.Status = AutomationPostStatus.VideoReadyForReview;
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    if (!postsOnDate.Any(p => string.Equals(p.Id, post.Id, StringComparison.Ordinal)))
                        postsOnDate.Add(post);
                    if (existing is null) created++;
                    else updated++;
                    touchedPosts.Add(post);
                    continue;
                }

                var hasVideo = !string.IsNullOrWhiteSpace(post.AttachedHandoffId) || !string.IsNullOrWhiteSpace(post.AttachedRenderJobId);
                if (!hasVideo)
                {
                    var (attached, startedAi) = await TryResolveVideoAsync(
                        userId, rule, post, userHandoffs, usedHandoffIds, userRenders, settings.UseClipTemplatesForAutomation, ct).ConfigureAwait(false);
                    if (startedAi) autoVideosStarted++;
                    if (attached && post.AttachedHandoffId is not null) usedHandoffIds.Add(post.AttachedHandoffId);
                }

                ApplyPostVerification(post, ruleSignals);
                var mismatchBlocked = string.Equals(post.VerificationStatus, AutomationFactVerifier.StatusMismatch, StringComparison.OrdinalIgnoreCase);

                if (rule.Mode == AutomationPostMode.FullAutopilot
                    && !mismatchBlocked
                    && settings.GlobalAutopilotEnabled
                    && !string.IsNullOrWhiteSpace(post.TargetChannelId)
                    && (!string.IsNullOrWhiteSpace(post.AttachedHandoffId) || !string.IsNullOrWhiteSpace(post.AttachedRenderJobId)))
                {
                    post.Status = AutomationPostStatus.Approved;
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    if (settings.AutopilotReleaseAtPeakTime || !post.ScheduledAtUtc.HasValue || post.ScheduledAtUtc.Value <= UtcNow)
                    {
                        await PublishAutopilotPostAsync(post, settings, ct).ConfigureAwait(false);
                    }
                    autoQueued++;
                }
                else
                {
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                }

                await EnsureCalendarPlanItemIdAsync(userId, post, ct).ConfigureAwait(false);

                if (!postsOnDate.Any(p => string.Equals(p.Id, post.Id, StringComparison.Ordinal)))
                    postsOnDate.Add(post);

                if (existing is null) created++;
                else updated++;

                touchedPosts.Add(post);
            }

            rule.LastPreparedDateKey = effectiveDate;
            rule.Language = string.IsNullOrWhiteSpace(rule.Language) ? "hi" : rule.Language.Trim().ToLowerInvariant();
        rule.UpdatedAtUtc = UtcNow;
            await repository.UpsertRuleAsync(rule, ct).ConfigureAwait(false);
        }

        var touchedIds = touchedPosts.Select(p => p.Id).ToHashSet(StringComparer.Ordinal);
        var untouchedPosts = postsOnDate.Where(p => !touchedIds.Contains(p.Id)).ToList();
        await RefreshOverviewVerificationAsync(untouchedPosts, signals, ct).ConfigureAwait(false);

        var prepareWarnings = new List<string>(signals.Warnings);
        if (duplicatesRemoved > 0)
            prepareWarnings.Add($"Removed {duplicatesRemoved} duplicate draft card(s) for the same pipeline and day.");
        foreach (var flagged in postsOnDate.Where(p => string.Equals(p.VerificationStatus, AutomationFactVerifier.StatusMismatch, StringComparison.OrdinalIgnoreCase)))
        {
            prepareWarnings.Add($"Fact/date alert on '{flagged.Title}': {flagged.VerificationSummary}");
        }
        IReadOnlyList<string> warnings = prepareWarnings;
        return new AutomationPrepareResult(
            effectiveDate,
            selectedRules.Count,
            created,
            updated,
            autoVideosStarted,
            autoQueued,
            warnings,
            touchedPosts
                .GroupBy(p => p.Id, StringComparer.Ordinal)
                .Select(g => g.Last())
                .ToList());
    }

    /// <summary>Every source except festivals, multi-sign rashifal, and dual-format creator tips yields one card per rule per day.</summary>
    internal static bool IsSingleSlotSource(AutomationSourceType sourceType) =>
        sourceType is not (AutomationSourceType.HinduFestival or AutomationSourceType.DailyRashifal or AutomationSourceType.CreatorTips);

    /// <summary>The identity of a card's daily slot: rule + day, or the full fingerprint for multi-item festival rules and festival-specific kathas.</summary>
    internal static string SlotKeyOf(AutomationPost post) =>
        IsSingleSlotSource(post.SourceType) && !IsFestivalSpecificKatha(post)
            ? $"{post.DateKey}:{post.RuleId}"
            : post.Fingerprint.ToLowerInvariant();

    private static bool IsFestivalSpecificKatha(AutomationPost post) =>
        post.SourceType == AutomationSourceType.DailyKatha
        && !string.IsNullOrWhiteSpace(post.DateKey)
        && !string.IsNullOrWhiteSpace(post.SourceItemKey)
        && post.SourceItemKey.StartsWith($"katha:{post.DateKey}:", StringComparison.OrdinalIgnoreCase);

    /// <summary>A duplicate that can be dropped without losing anything on YouTube or an in-flight job.</summary>
    private static bool IsDisposableDuplicate(AutomationPost post) =>
        string.IsNullOrWhiteSpace(post.PublishedVideoId)
        // A card whose upload was removed from YouTube is kept on purpose (e.g. to publish to another channel).
        && post.RemovedVideos.Count == 0
        && post.Status is AutomationPostStatus.PreparedPreview
            or AutomationPostStatus.VideoReadyForReview
            or AutomationPostStatus.Failed
            or AutomationPostStatus.Skipped;

    private static bool HasVideo(AutomationPost post) =>
        !string.IsNullOrWhiteSpace(post.AttachedRenderJobId) || !string.IsNullOrWhiteSpace(post.AttachedHandoffId);

    /// <summary>
    /// Collapses cards that share a daily slot: keeps the most advanced one (published / uploading / with a video) and
    /// deletes the redundant drafts. Published, uploading or rendering duplicates are never touched, nor is a draft
    /// holding the only finished video. Returns how many were removed and drops them from <paramref name="posts"/>.
    /// </summary>
    internal async Task<int> RemoveDuplicateDraftsAsync(List<AutomationPost> posts, CancellationToken ct)
    {
        var removed = 0;
        var groups = posts
            .Where(p => !string.IsNullOrWhiteSpace(p.RuleId) && !string.IsNullOrWhiteSpace(p.DateKey))
            .GroupBy(SlotKeyOf, StringComparer.OrdinalIgnoreCase)
            .Where(g => g.Count() > 1)
            .ToList();

        foreach (var group in groups)
        {
            var keep = AutomationPost.SelectPreferred(group)!;
            foreach (var dup in group.Where(p => !ReferenceEquals(p, keep) && IsDisposableDuplicate(p)).ToList())
            {
                // A draft that holds a finished video the kept card lacks is not redundant.
                if (HasVideo(dup) && !HasVideo(keep)) continue;

                if (await repository.DeletePostAsync(dup.Id, ct).ConfigureAwait(false))
                {
                    logger.LogInformation("Removed duplicate automation draft {PostId} (kept {KeptId}) for slot {Slot}", dup.Id, keep.Id, group.Key);
                    removed++;
                }
                posts.Remove(dup);
            }
        }
        return removed;
    }

    /// <summary>
    /// The card that owns this new post's slot, as the database stands now: an advanced rival (published, uploading,
    /// with a video) first, else the earliest created (ties broken by id) so every instance picks the same one.
    /// </summary>
    private async Task<AutomationPost> ResolveSlotWinnerAsync(string userId, AutomationPost post, CancellationToken ct)
    {
        var slot = SlotKeyOf(post);
        var rivals = (await repository.ListPostsAsync(userId, post.DateKey, post.DateKey, null, 400, ct).ConfigureAwait(false))
            .Where(p => string.Equals(SlotKeyOf(p), slot, StringComparison.OrdinalIgnoreCase))
            .ToList();
        if (rivals.Count <= 1) return post;

        var advanced = rivals
            .Where(p => !string.Equals(p.Id, post.Id, StringComparison.Ordinal) && (!IsDisposableDuplicate(p) || HasVideo(p)))
            .ToList();
        if (advanced.Count > 0) return AutomationPost.SelectPreferred(advanced)!;

        return rivals
            .OrderBy(p => p.CreatedAtUtc)
            .ThenBy(p => p.Id, StringComparer.Ordinal)
            .First();
    }

    public Task<IReadOnlyList<AutomationPost>> ListPostsAsync(
        string userId,
        string? fromDateKey,
        string? toDateKey,
        AutomationPostStatus? status,
        int limit,
        CancellationToken ct) =>
        repository.ListPostsAsync(userId, fromDateKey, toDateKey, status, limit, ct);

    public async Task<AutomationPost> UpdatePostAsync(
        string userId,
        string postId,
        AutomationPost update,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot edit a post while uploading or after it is published.");

        if (!string.IsNullOrWhiteSpace(update.Title))
        {
            var nextTitle = update.Title.Trim();
            if (!string.Equals(nextTitle, post.Title, StringComparison.Ordinal) && nextTitle.Length > YouTubePublishValidator.MaxTitleLength)
                throw EditingException.Invalid("youtube-title-too-long", $"Title must be {YouTubePublishValidator.MaxTitleLength} characters or fewer.");
            post.Title = nextTitle;
        }
        if (update.Script is not null) post.Script = update.Script.Trim();
        if (update.AiVideoPrompt is not null) post.AiVideoPrompt = update.AiVideoPrompt.Trim();
        if (update.AiThumbnailPrompt is not null) post.AiThumbnailPrompt = update.AiThumbnailPrompt.Trim();
        if (update.Description is not null) post.Description = update.Description.Trim();
        post.PinnedComment = string.IsNullOrWhiteSpace(update.PinnedComment) ? null : update.PinnedComment.Trim();
        if (update.Tags is not null)
        {
            var cleanTags = update.Tags
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Select(t => t.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            if (cleanTags.Count > YouTubePublishValidator.MaxTagCount)
                throw EditingException.Invalid("tags-too-many", $"Use at most {YouTubePublishValidator.MaxTagCount} tags.");
            if (cleanTags.Count > 0
                && !cleanTags.SequenceEqual(post.Tags, StringComparer.Ordinal)
                && YouTubePublishValidator.TagsLength(cleanTags) > YouTubePublishValidator.MaxTagsLength)
                throw EditingException.Invalid("tags-too-long", $"Tags combined must be {YouTubePublishValidator.MaxTagsLength} characters or fewer.");
            post.Tags = cleanTags;
        }
        if (!string.IsNullOrWhiteSpace(update.Privacy) && YouTubePublishValidator.Privacies.Contains(update.Privacy, StringComparer.OrdinalIgnoreCase))
            post.Privacy = update.Privacy.ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(update.CategoryId) && YouTubePublishValidator.Categories.ContainsKey(update.CategoryId))
            post.CategoryId = update.CategoryId;
        post.MadeForKids = update.MadeForKids;
        if (update.TargetChannelId is not null)
        {
            post.TargetChannelId = string.IsNullOrWhiteSpace(update.TargetChannelId) ? null : update.TargetChannelId.Trim();
            if (post.TargetChannelId is not null && await connections.GetAsync(userId, post.TargetChannelId, ct).ConfigureAwait(false) is { } conn)
            {
                post.TargetChannelTitle = conn.ChannelTitle;
                post.TargetChannelHandle = conn.ChannelHandle;
            }
        }
        post.ScheduledAtUtc = update.ScheduledAtUtc ?? post.ScheduledAtUtc;
        if (Enum.IsDefined(update.Format))
            post.Format = update.Format;
        if (update.CommunityPostText is not null)
            post.CommunityPostText = update.CommunityPostText.Trim();
        if (update.CommunityPollOptions is { Count: > 0 })
            post.CommunityPollOptions = [.. update.CommunityPollOptions.Where(o => !string.IsNullOrWhiteSpace(o)).Select(o => o.Trim()).Take(5)];
        post.EnableCharacterDialogue = update.EnableCharacterDialogue;
        post.ShowWatermark = update.ShowWatermark;
        post.PreferFast2DAnimation = update.PreferFast2DAnimation;
        if (update.PreferredRenderEngine is not null)
            post.PreferredRenderEngine = NormalizePreferredRenderEngine(update.PreferredRenderEngine);
        if (update.SpeechProviderId is not null)
            post.SpeechProviderId = string.IsNullOrWhiteSpace(update.SpeechProviderId) ? null : update.SpeechProviderId.Trim();
        post.SpeakerAName = string.IsNullOrWhiteSpace(update.SpeakerAName) ? null : update.SpeakerAName.Trim();
        post.SpeakerBName = string.IsNullOrWhiteSpace(update.SpeakerBName) ? null : update.SpeakerBName.Trim();
        if (!string.IsNullOrWhiteSpace(update.SubtitlePreset))
            post.SubtitlePreset = NormalizeSubtitlePreset(update.SubtitlePreset);
        if (Enum.IsDefined(update.VisualEngine))
            post.VisualEngine = update.VisualEngine;
        if (Enum.IsDefined(update.NarrativeMode))
            post.NarrativeMode = update.NarrativeMode;
        if (update.VoiceProfileId is not null)
        {
            var (ownedId, ownedName) = await ResolveOwnedVoiceProfileAsync(userId, update.VoiceProfileId, ct).ConfigureAwait(false);
            post.VoiceProfileId = ownedId;
            post.VoiceProfileName = ownedName;
        }
        if (update.TargetSeconds.HasValue)
            post.TargetSeconds = ClampStoredSeconds(update.TargetSeconds.Value);
        if (update.SelectedClipTemplateIds is not null)
        {
            post.SelectedClipTemplateIds = [.. update.SelectedClipTemplateIds
                .Where(id => !string.IsNullOrWhiteSpace(id))
                .Select(id => id.Trim())
                .Distinct(StringComparer.Ordinal)
                .Take(3)];
            if (post.SelectedClipTemplateIds.Count == 0)
                post.SelectedClipTemplateName = string.IsNullOrWhiteSpace(update.SelectedClipTemplateName) ? null : update.SelectedClipTemplateName.Trim();
            else if (!string.IsNullOrWhiteSpace(update.SelectedClipTemplateName))
                post.SelectedClipTemplateName = update.SelectedClipTemplateName.Trim();
        }
        if (update.AttachedAssetIds is { Count: > 0 })
        {
            post.AttachedAssetIds = [.. update.AttachedAssetIds
                .Where(a => !string.IsNullOrWhiteSpace(a))
                .Select(a => a.Trim())
                .Distinct(StringComparer.Ordinal)
                .Take(40)];
        }
        if (update.Status == AutomationPostStatus.Skipped)
            post.Status = AutomationPostStatus.Skipped;
        post.Notes = string.IsNullOrWhiteSpace(update.Notes) ? null : update.Notes.Trim();
        if (post.ScheduledAtUtc is { } scheduledAt)
        {
            post.ScheduledAtUtc = scheduledAt.Kind switch
            {
                DateTimeKind.Utc => scheduledAt,
                DateTimeKind.Local => scheduledAt.ToUniversalTime(),
                _ => DateTime.SpecifyKind(scheduledAt, DateTimeKind.Utc)
            };
        }
        post.UpdatedAtUtc = UtcNow;

        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        await SyncQueuedItemAsync(userId, post, includeSchedule: true, ct).ConfigureAwait(false);
        return post;
    }

    public async Task<IReadOnlyList<AutomationVideoCandidate>> ListVideoCandidatesAsync(
        string userId,
        string postId,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        var topicsMap = (await topicsRepo.ListByUserAsync(userId, ct).ConfigureAwait(false))
            .ToDictionary(t => t.Id, t => t.Name, StringComparer.Ordinal);
        var allHandoffs = await handoffs.ListByUserAsync(userId, null, 200, ct).ConfigureAwait(false);
        var renders = await LoadFinishedRendersAsync(userId, ct).ConfigureAwait(false);

        var candidates = new List<AutomationVideoCandidate>();
        foreach (var h in allHandoffs.Where(h =>
                     h.State != PhoneHandoffState.Cancelled && !h.DriveMissing &&
                     (h.DriveFileId is not null || !string.IsNullOrWhiteSpace(h.JobId))))
        {
            var isUsed = h.UsedAt.HasValue || h.Archived;
            candidates.Add(new AutomationVideoCandidate(
                "drive",
                h.Id,
                h.Title,
                h.TopicId,
                h.TopicId is not null && topicsMap.TryGetValue(h.TopicId, out var tn) ? tn : h.Topic,
                h.DurationSeconds,
                h.TotalBytes > 0 ? h.TotalBytes : null,
                true,
                isUsed,
                h.CreatedAt));
        }

        foreach (var r in renders.Take(50))
        {
            var resolvedTopicName = r.TopicId is not null && topicsMap.TryGetValue(r.TopicId, out var rtn) ? rtn : null;
            candidates.Add(new AutomationVideoCandidate(
                "render",
                r.Id,
                r.Name ?? resolvedTopicName ?? r.OutputStorageKey ?? r.Id,
                r.TopicId,
                resolvedTopicName,
                r.Diagnostics?.OutputDurationSeconds,
                r.OutputSizeBytes,
                r.Height > r.Width,
                false,
                r.CreatedAt));
        }

        return [.. candidates
            .OrderByDescending(c => !c.IsUsed)
            .ThenByDescending(c => !string.IsNullOrWhiteSpace(post.TopicId) && string.Equals(c.TopicId, post.TopicId, StringComparison.Ordinal))
            .ThenByDescending(c => c.CreatedAtUtc)];
    }

    public async Task<AutomationPost> AttachVideoAsync(
        string userId,
        string postId,
        string? handoffId,
        string? renderJobId,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "This post is already uploading or published.");

        if (!string.IsNullOrWhiteSpace(renderJobId))
        {
            var job = await renderJobs.GetAsync(renderJobId.Trim(), ct).ConfigureAwait(false)
                ?? throw new KeyNotFoundException();
            var project = await projects.GetAsync(job.ProjectId, ct).ConfigureAwait(false);
            if (project is null || !string.Equals(project.UserId, userId, StringComparison.Ordinal))
                throw new UnauthorizedAccessException();
            if (job.Status is not (RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings) || string.IsNullOrWhiteSpace(job.OutputStorageKey))
                throw EditingException.Invalid("render-not-ready", "Choose a finished render with an output video.");

            post.AttachedRenderJobId = job.Id;
            post.AttachedHandoffId = null;
            post.AttachedHandoffTitle = project.Name;
            post.AttachedVideoSourceLabel = $"Studio Render ({project.Name})";
            post.Status = AutomationPostStatus.VideoReadyForReview;
            post.LastError = null;
        }
        else if (!string.IsNullOrWhiteSpace(handoffId))
        {
            var h = await handoffs.GetAsync(handoffId.Trim(), ct).ConfigureAwait(false)
                ?? throw new KeyNotFoundException();
            if (!string.Equals(h.UserId, userId, StringComparison.Ordinal))
                throw new UnauthorizedAccessException();

            post.AttachedHandoffId = h.Id;
            post.AttachedHandoffTitle = h.Title;
            post.AttachedRenderJobId = !string.IsNullOrWhiteSpace(h.JobId) && !h.JobId.StartsWith("drive-", StringComparison.Ordinal)
                ? h.JobId
                : null;
            post.AttachedVideoSourceLabel = string.IsNullOrWhiteSpace(h.Topic)
                ? $"Drive Library: {h.Title}"
                : $"Drive [{h.Topic}]: {h.Title}";
            post.Status = AutomationPostStatus.VideoReadyForReview;
            post.LastError = null;
        }
        else
        {
            post.AttachedHandoffId = null;
            post.AttachedHandoffTitle = null;
            post.AttachedRenderJobId = null;
            post.AttachedProjectId = null;
            post.AttachedVideoSourceLabel = null;
            post.Status = AutomationPostStatus.PreparedPreview;
        }

        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    public async Task<AutomationStorageCatalog> GetStorageMediaCatalogAsync(string userId, CancellationToken ct)
    {
        var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
        if (userProjects.Count == 0)
            return new AutomationStorageCatalog([], []);

        var projectNames = userProjects.ToDictionary(p => p.Id, p => p.Name, StringComparer.Ordinal);
        var projectIds = userProjects.Select(p => p.Id).ToList();

        var imageItems = new List<AutomationStorageImageItem>();
        if (assets is not null)
        {
            var allAssets = await assets.ListByProjectsAsync(projectIds, ct).ConfigureAwait(false);
            foreach (var asset in allAssets
                .Where(a => a.Kind == AssetKind.Image && !string.IsNullOrWhiteSpace(a.StorageKey))
                .OrderByDescending(a => a.CreatedAt)
                .Take(80))
            {
                projectNames.TryGetValue(asset.ProjectId, out var pName);
                imageItems.Add(new AutomationStorageImageItem(
                    asset.Id,
                    asset.ProjectId,
                    pName ?? "Project",
                    string.IsNullOrWhiteSpace(asset.Name) ? (asset.DisplayFileName ?? "Image") : asset.Name,
                    asset.Probe?.Width,
                    asset.Probe?.Height,
                    asset.CreatedAt));
            }
        }

        var characterItems = new List<AutomationCharacterProfileItem>();
        if (characters is not null)
        {
            var seenNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var orderedProjects = userProjects
                .OrderByDescending(p => string.Equals(p.Name, CharacterLibraryProjectName, StringComparison.OrdinalIgnoreCase))
                .ThenByDescending(p => p.UpdatedAt);

            foreach (var proj in orderedProjects)
            {
                var list = await characters.ListByProjectAsync(proj.Id, ct).ConfigureAwait(false);
                foreach (var c in list)
                {
                    if (string.IsNullOrWhiteSpace(c.Name) || !seenNames.Add(c.Name.Trim()))
                        continue;
                    characterItems.Add(new AutomationCharacterProfileItem(
                        c.Id,
                        proj.Id,
                        proj.Name,
                        c.Name.Trim(),
                        c.Description,
                        c.IsNarrator,
                        c.SubtitleColorHex));
                    if (characterItems.Count >= 60) break;
                }
                if (characterItems.Count >= 60) break;
            }
        }

        return new AutomationStorageCatalog(imageItems, characterItems);
    }

    public async Task<AutomationPost> GenerateAiVideoAsync(
        string userId,
        string postId,
        CancellationToken ct,
        AutomationVisualEngine? visualEngine = null,
        AutomationNarrativeMode? narrativeMode = null,
        int? targetSeconds = null,
        IReadOnlyList<string>? attachedAssetIds = null,
        bool useTemplateScript = false,
        string? voiceProfileId = null)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");

        if (visualEngine.HasValue)
            post.VisualEngine = visualEngine.Value;
        if (narrativeMode.HasValue)
            post.NarrativeMode = narrativeMode.Value;
        if (targetSeconds.HasValue && targetSeconds.Value > 0)
            post.TargetSeconds = ClampStoredSeconds(targetSeconds.Value);
        if (voiceProfileId is not null)
        {
            var (ownedId, ownedName) = await ResolveOwnedVoiceProfileAsync(userId, voiceProfileId, ct).ConfigureAwait(false);
            post.VoiceProfileId = ownedId;
            post.VoiceProfileName = ownedName;
            if (post.Stage is not null)
                post.Stage.VoiceProfileId = ownedId;
        }
        if (attachedAssetIds is not null)
        {
            post.AttachedAssetIds = [.. attachedAssetIds
                .Where(a => !string.IsNullOrWhiteSpace(a))
                .Select(a => a.Trim())
                .Distinct(StringComparer.Ordinal)
                .Take(40)];
        }

        var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
        var effectiveEngine = post.VisualEngine != AutomationVisualEngine.Auto
            ? post.VisualEngine
            : rule?.VisualEngine ?? AutomationVisualEngine.Auto;

        if (effectiveEngine == AutomationVisualEngine.ClipTemplateVoiceover)
        {
            var ok = await TryAttachClipTemplateVoiceoverAsync(
                userId,
                post,
                rule,
                explicitTemplateIds: null,
                spokenScriptOverride: null,
                voiceIdOverride: null,
                styleInstruction: null,
                throwIfNoTemplates: true,
                ct).ConfigureAwait(false);
            if (!ok)
                throw EditingException.Invalid("clip-templates-missing", "Add at least one Video Clip Template in the Clip Templates tab first.");
            return post;
        }

        if (effectiveEngine == AutomationVisualEngine.CreatorTutorialStudio
            || (post.SourceType == AutomationSourceType.CreatorTips && effectiveEngine == AutomationVisualEngine.Auto))
        {
            return await RenderCreatorTutorialForPostAsync(userId, post.Id, null, ct).ConfigureAwait(false);
        }

        if (IsProceduralVisualEngine(effectiveEngine))
        {
            if (effectiveEngine == AutomationVisualEngine.DevotionalImageReel)
            {
                post.Stage ??= new AutomationStageSettings();
                post.Stage.PresentationMode = AutomationStagePresentation.DevotionalImageReel;
                if (post.Stage.BackgroundMotion == AutomationBackdropMotion.Still)
                    post.Stage.BackgroundMotion = AutomationBackdropMotion.AutoSmooth;
                post.Stage.BgmVolumePercent ??= 28;
            }
            var effectiveMode = post.NarrativeMode != AutomationNarrativeMode.Auto
                ? post.NarrativeMode
                : rule?.NarrativeMode ?? AutomationNarrativeMode.Auto;
            var seconds = ResolvePostTargetSeconds(post, rule, effectiveMode, targetSeconds ?? 0);
            await AttachProceduralAnimatedVideoAsync(userId, post, rule, ProceduralSceneTheme.Auto, seconds, "720p", ct,
                trackProgress: true).ConfigureAwait(false);
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return post;
        }

        var run = await StartStoryRunForPostAsync(userId, post, rule, ct, manualScript: useTemplateScript)
            .ConfigureAwait(false);

        post.AttachedStoryRunId = run.Id;
        post.AttachedProjectId = null;
        post.AttachedVideoSourceLabel = useTemplateScript
            ? "AI Story Studio (Waiting for your template script...)"
            : "AI Story Studio (Preparing Story & Characters...)";
        post.StoryStageSummary = useTemplateScript ? "Preparing script template" : "Research & Story Script";
        post.StoryProgressPercent = 6;
        post.Status = AutomationPostStatus.GeneratingVideo;
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;

        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    /// <summary>
    /// Starts the post's failed or stopped story run again from the step it stopped at (e.g. the voices, once the
    /// speech engine is running). The script, pictures and voices already made are kept, so nothing is paid for twice.
    /// </summary>
    public async Task<AutomationPost> RetryAiVideoAsync(string userId, string postId, CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");
        if (string.IsNullOrWhiteSpace(post.AttachedStoryRunId) || IsProceduralVisualEngine(post.VisualEngine))
            throw EditingException.Invalid("no-story-run", "This post has no story run to retry. Use Generate Video instead.");

        // Ownership of the run is checked again inside the story service.
        await storyRuns.RetryAsync(userId, post.AttachedStoryRunId, ct).ConfigureAwait(false);

        post.Status = AutomationPostStatus.GeneratingVideo;
        post.StoryStageSummary = "Retrying from the failed step";
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    /// <summary>
    /// Generates an instant CPU-friendly 2D/3D procedural animated MP4 for a prepared post right on this
    /// server (zero GPU or external video AI keys required), saves it as a Studio RenderJob, and attaches it.
    /// Keeps all AI Video Prompts intact on the post.
    /// </summary>
    public async Task<AutomationPost> GenerateAnimatedVideoAsync(
        string userId,
        string postId,
        Application.Rendering.ProceduralSceneTheme theme,
        int durationSeconds,
        string? resolution,
        CancellationToken ct,
        string? format = null,
        bool? enableCharacterDialogue = null,
        string? subtitlePreset = null,
        string? speakerAName = null,
        string? speakerBName = null,
        AutomationNarrativeMode? narrativeMode = null,
        IReadOnlyList<string>? attachedAssetIds = null,
        AutomationVisualEngine? visualEngine = null,
        string? voiceProfileId = null,
        ProceduralRenderEngine? renderEngine = null,
        string? speechProviderId = null)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate video once uploading or published.");

        if (!string.IsNullOrWhiteSpace(format))
        {
            post.Format = format.Trim().ToLowerInvariant() switch
            {
                "wide" or "landscape" or "16:9" or "video" => AutomationVideoFormat.Wide,
                "community" or "communitypost" or "square" => AutomationVideoFormat.CommunityPost,
                _ => AutomationVideoFormat.Vertical
            };
        }
        if (enableCharacterDialogue.HasValue)
            post.EnableCharacterDialogue = enableCharacterDialogue.Value;
        if (!string.IsNullOrWhiteSpace(subtitlePreset))
            post.SubtitlePreset = NormalizeSubtitlePreset(subtitlePreset);
        if (speakerAName is not null)
            post.SpeakerAName = string.IsNullOrWhiteSpace(speakerAName) ? null : speakerAName.Trim();
        if (speakerBName is not null)
            post.SpeakerBName = string.IsNullOrWhiteSpace(speakerBName) ? null : speakerBName.Trim();
        if (narrativeMode.HasValue)
            post.NarrativeMode = narrativeMode.Value;
        if (voiceProfileId is not null)
        {
            var (ownedId, ownedName) = await ResolveOwnedVoiceProfileAsync(userId, voiceProfileId, ct).ConfigureAwait(false);
            post.VoiceProfileId = ownedId;
            post.VoiceProfileName = ownedName;
            if (post.Stage is not null)
                post.Stage.VoiceProfileId = ownedId;
        }
        if (attachedAssetIds is not null)
        {
            post.AttachedAssetIds = [.. attachedAssetIds
                .Where(a => !string.IsNullOrWhiteSpace(a))
                .Select(a => a.Trim())
                .Distinct(StringComparer.Ordinal)
                .Take(40)];
        }
        var targetEngine = visualEngine is { } ve && IsProceduralVisualEngine(ve)
            ? ve
            : (post.VisualEngine == AutomationVisualEngine.DevotionalImageReel || post.Stage?.PresentationMode == AutomationStagePresentation.DevotionalImageReel
                ? AutomationVisualEngine.DevotionalImageReel
                : AutomationVisualEngine.Procedural3D);
        post.VisualEngine = targetEngine;
        if (targetEngine == AutomationVisualEngine.DevotionalImageReel)
        {
            post.Stage ??= new AutomationStageSettings();
            post.Stage.PresentationMode = AutomationStagePresentation.DevotionalImageReel;
        }

        if (renderEngine.HasValue)
            post.PreferredRenderEngine = renderEngine.Value.ToString();
        if (speechProviderId is not null)
            post.SpeechProviderId = string.IsNullOrWhiteSpace(speechProviderId) ? null : speechProviderId.Trim();
        var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
        await AttachProceduralAnimatedVideoAsync(userId, post, rule, theme, durationSeconds, resolution, ct,
            trackProgress: true).ConfigureAwait(false);

        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    /// <summary>
    /// Saves the Enhanced 3D stage choices for a post (background template, character spots, location, music, voice
    /// pacing). A background template must be an image in one of the user's own projects.
    /// </summary>
    public async Task<AutomationPost> SaveStageSettingsAsync(
        string userId,
        string postId,
        AutomationStageSettings? input,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing)
            throw EditingException.Conflict("post-locked", "This post is uploading right now. Try again when it finishes.");

        AutomationStageSettings stage;
        try
        {
            stage = AutomationStageScript.Normalize(input);
        }
        catch (ArgumentException)
        {
            throw EditingException.Invalid("stage-invalid", "That background image is not valid. Pick or upload it again.");
        }

        if (stage.BackgroundTemplateAssetId is { } templateId && !await IsOwnedImageAsync(userId, templateId, ct).ConfigureAwait(false))
            throw EditingException.Invalid("template-not-found", "That background image was not found in your Studio Storage.");

        // Default deny: every scene picture must be one of the user's own images.
        if (stage.SceneBackgroundAssetIds.Count > 0)
        {
            var owned = await OwnedImageIdsAsync(userId, stage.SceneBackgroundAssetIds, ct).ConfigureAwait(false);
            if (stage.SceneBackgroundAssetIds.Any(id => !owned.Contains(id)))
                throw EditingException.Invalid("scene-picture-not-found", "A scene picture was not found in your Studio Storage. Upload it again.");
        }

        if (stage.VoiceProfileId is not null)
        {
            var (ownedVoiceId, ownedVoiceName) = await ResolveOwnedVoiceProfileAsync(userId, stage.VoiceProfileId, ct).ConfigureAwait(false);
            if (ownedVoiceId is null)
                throw EditingException.Invalid("voice-profile-not-found", "That custom voice was not found in your Voices library.");
            stage.VoiceProfileId = ownedVoiceId;
            post.VoiceProfileId = ownedVoiceId;
            post.VoiceProfileName = ownedVoiceName;
        }
        else if (input?.VoiceProfileId is not null)
        {
            // Explicit clear from client
            post.VoiceProfileId = null;
            post.VoiceProfileName = null;
        }

        if (stage.PresentationMode == AutomationStagePresentation.DevotionalImageReel)
            post.VisualEngine = AutomationVisualEngine.DevotionalImageReel;
        else if (post.VisualEngine == AutomationVisualEngine.DevotionalImageReel && stage.PresentationMode == AutomationStagePresentation.Default)
            post.VisualEngine = AutomationVisualEngine.Procedural3D;

        post.Stage = stage;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    /// <summary>The user's project that holds uploaded background templates, created on first use.</summary>
    public async Task<string> EnsureBackgroundTemplateProjectAsync(string userId, CancellationToken ct)
    {
        if (referenceVault is not null)
            return await referenceVault.EnsureBackgroundTemplateProjectIdAsync(userId, ct).ConfigureAwait(false);

        var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
        var existing = userProjects.FirstOrDefault(p =>
            string.Equals(p.Name, BackgroundTemplatesProjectName, StringComparison.OrdinalIgnoreCase));
        if (existing is not null) return existing.Id;

        var created = new Project
        {
            Id = $"proj_autobg_{Guid.NewGuid():n}",
            UserId = userId,
            Name = BackgroundTemplatesProjectName,
            Description = "Background pictures uploaded for Enhanced 3D auto-post videos. Reusable from Studio Storage.",
            Status = ProjectStatus.Draft,
            Settings = new ProjectSettings(),
            CreatedAt = UtcNow,
            UpdatedAt = UtcNow
        };
        await projects.InsertAsync(created, ct).ConfigureAwait(false);
        return created.Id;
    }

    private async Task<bool> IsOwnedImageAsync(string userId, string assetId, CancellationToken ct)
    {
        if (assets is null) return false;
        var found = await assets.GetManyAsync([assetId], ct).ConfigureAwait(false);
        var asset = found.FirstOrDefault(a => string.Equals(a.Id, assetId, StringComparison.Ordinal));
        if (asset is null || asset.Kind != AssetKind.Image || string.IsNullOrWhiteSpace(asset.StorageKey)) return false;
        var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
        return userProjects.Any(p => string.Equals(p.Id, asset.ProjectId, StringComparison.Ordinal));
    }

    /// <summary>The ids among <paramref name="assetIds"/> that are images in the user's own projects.</summary>
    private async Task<HashSet<string>> OwnedImageIdsAsync(string userId, IReadOnlyCollection<string> assetIds, CancellationToken ct)
    {
        var owned = new HashSet<string>(StringComparer.Ordinal);
        if (assets is null || assetIds.Count == 0) return owned;
        var found = await assets.GetManyAsync([.. assetIds.Distinct(StringComparer.Ordinal)], ct).ConfigureAwait(false);
        var projectIds = (await projects.ListAsync(userId, ct).ConfigureAwait(false)).Select(p => p.Id).ToHashSet(StringComparer.Ordinal);
        foreach (var asset in found)
        {
            if (asset.Kind == AssetKind.Image && !string.IsNullOrWhiteSpace(asset.StorageKey) && projectIds.Contains(asset.ProjectId))
                owned.Add(asset.Id);
        }
        return owned;
    }

    public async Task<AutomationPost> GenerateCommunityCardAsync(
        string userId,
        string postId,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        await AttachCommunityPromoCardAsync(post, ct).ConfigureAwait(false);
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    public async Task<byte[]?> GetCommunityCardBytesAsync(string userId, string postId, CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(post.CommunityCardStorageKey))
            await AttachCommunityPromoCardAsync(post, ct).ConfigureAwait(false);

        if (string.IsNullOrWhiteSpace(post.CommunityCardStorageKey))
            return null;

        await using var stream = await objectStore.OpenAsync(post.CommunityCardStorageKey, ct).ConfigureAwait(false);
        if (stream is null) return null;
        using var ms = new MemoryStream();
        await stream.CopyToAsync(ms, ct).ConfigureAwait(false);
        return ms.ToArray();
    }

    public async Task<AutomationPost> MarkCommunityPostPublishedAsync(string userId, string postId, CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        post.Status = AutomationPostStatus.Published;
        post.PublishedAtUtc ??= UtcNow;
        post.Notes = "Marked as published manually in YouTube Studio Community Posts.";
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    public async Task<AutomationPost> SyncPostToEcosystemAsync(
        string userId,
        string postId,
        string? bearerToken,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(post.PublishedVideoId) && string.IsNullOrWhiteSpace(post.PublishedVideoUrl))
            throw EditingException.Invalid("video-not-published", "Publish the YouTube video first before syncing it to Panchang Video Hub.");

        // The user asked for it: publish to Panchang whatever the source type or YouTube channel.
        var ok = await TrySyncPublishedPostToEcosystemAsync(post, bearerToken, ct, explicitRequest: true).ConfigureAwait(false);
        if (!ok)
            throw EditingException.Invalid("panchang-sync-failed", post.LastError ?? "Could not sync to HinduPanchang Video Hub (check Admin login or Ecosystem:SyncKey).");

        return post;
    }

    /// <summary>Takes this post's video off the Panchang Video Hub (it stays on YouTube).</summary>
    public async Task<AutomationPost> RemovePostFromEcosystemAsync(
        string userId,
        string postId,
        string? bearerToken,
        CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (!await TryRemovePostFromEcosystemAsync(post, bearerToken, ct).ConfigureAwait(false))
            throw EditingException.Invalid("panchang-remove-failed", post.LastError ?? "Could not remove the video from HinduPanchang Video Hub.");
        return post;
    }

    private async Task<bool> TryRemovePostFromEcosystemAsync(AutomationPost post, string? bearerToken, CancellationToken ct)
    {
        var target = await ResolvePanchangTargetAsync(post, bearerToken, ct).ConfigureAwait(false);
        if (target is null)
            return false;
        var (normalizedBase, syncKey) = target.Value;

        try
        {
            var client = httpClientFactory.CreateClient();
            using var req = new HttpRequestMessage(
                HttpMethod.Delete,
                $"{normalizedBase}/api/videohub/automation-sync/{Uri.EscapeDataString(post.Id)}");
            ApplyPanchangAuth(req, syncKey, bearerToken);

            using var res = await client.SendAsync(req, ct).ConfigureAwait(false);
            // 404: already gone from the hub, which is what was asked for.
            if (!res.IsSuccessStatusCode && res.StatusCode != HttpStatusCode.NotFound)
            {
                var body = await res.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                var upstreamError = TryExtractEcosystemError(body);
                logger.LogWarning("Panchang Video Hub removal returned HTTP {Status} for post {PostId}", (int)res.StatusCode, post.Id);
                post.LastError = res.StatusCode == HttpStatusCode.Unauthorized
                    ? BuildPanchangUnauthorizedMessage(upstreamError, hasSyncKey: !string.IsNullOrWhiteSpace(syncKey))
                    : $"Panchang removal HTTP {(int)res.StatusCode}{(string.IsNullOrWhiteSpace(upstreamError) ? string.Empty : ": " + upstreamError)}";
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return false;
            }

            post.SyncedToEcosystemAtUtc = null;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return true;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Panchang Video Hub removal failed for post {PostId}", post.Id);
            post.LastError = "Could not reach HinduPanchang to remove the video.";
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return false;
        }
    }

    public async Task<AutomationPost> ApproveAndPublishAsync(
        string userId,
        string postId,
        bool publishNow,
        DateTime? scheduledAtUtc,
        CancellationToken ct,
        bool scheduleOnYouTube = false)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        return await ExecutePublishAsync(userId, post, publishNow, scheduledAtUtc, ct, scheduleOnYouTube).ConfigureAwait(false);
    }

    public async Task DeletePostAsync(string userId, string postId, CancellationToken ct)
    {
        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status == AutomationPostStatus.Publishing)
            throw EditingException.Conflict("post-uploading", "Wait for the upload to finish before deleting.");
        await repository.DeletePostAsync(postId, ct).ConfigureAwait(false);
    }

    private static bool IsProceduralVisualEngine(AutomationVisualEngine engine) =>
        engine is AutomationVisualEngine.Procedural3D or AutomationVisualEngine.DevotionalImageReel;

    private static bool IsDevotionalReelPost(AutomationPost post, AutomationRule? rule)
    {
        var effectiveEngine = post.VisualEngine != AutomationVisualEngine.Auto
            ? post.VisualEngine
            : rule?.VisualEngine ?? AutomationVisualEngine.Auto;
        return effectiveEngine == AutomationVisualEngine.DevotionalImageReel
            || (post.Stage?.PresentationMode ?? AutomationStagePresentation.Default) == AutomationStagePresentation.DevotionalImageReel;
    }

    private async Task<(string? Id, string? Name)> ResolveOwnedVoiceProfileAsync(
        string userId,
        string? candidateId,
        CancellationToken ct)
    {
        var trimmed = candidateId?.Trim();
        if (string.IsNullOrEmpty(trimmed) || voiceProfiles is null || string.IsNullOrWhiteSpace(userId))
            return (null, null);

        var profile = await voiceProfiles.GetAsync(trimmed, ct).ConfigureAwait(false);
        if (profile is null || !string.Equals(profile.UserId, userId, StringComparison.Ordinal))
            return (null, null);

        return (profile.Id, profile.Name);
    }

    private static string NormalizeSubtitlePreset(string? raw) => (raw ?? string.Empty).Trim().ToLowerInvariant() switch
    {
        "karaoke-pulse" or "karaoke" => "karaoke-pulse",
        "classic-clean" or "clean" => "classic-clean",
        _ => "event-glow"
    };

    private async Task<StoryRun> StartStoryRunForPostAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        CancellationToken ct,
        bool manualScript = false)
    {
        var effectiveVisualEngine = post.VisualEngine != AutomationVisualEngine.Auto
            ? post.VisualEngine
            : rule?.VisualEngine ?? AutomationVisualEngine.Auto;
        var effectiveNarrativeMode = post.NarrativeMode != AutomationNarrativeMode.Auto
            ? post.NarrativeMode
            : rule?.NarrativeMode ?? AutomationNarrativeMode.Auto;
        var targetSeconds = ResolvePostTargetSeconds(post, rule, effectiveNarrativeMode, 0);

        var attachedAssetIds = post.AttachedAssetIds.Count > 0
            ? [.. post.AttachedAssetIds]
            : (rule?.AttachedAssetIds ?? []).ToList();

        if (effectiveVisualEngine == AutomationVisualEngine.StorageImagesStory
            && attachedAssetIds.Count == 0
            && assets is not null)
        {
            var catalog = await GetStorageMediaCatalogAsync(userId, ct).ConfigureAwait(false);
            attachedAssetIds = [.. catalog.Images.Take(16).Select(i => i.Id)];
        }

        var brandChannel = aiSettingsRepo is not null && !string.IsNullOrWhiteSpace(rule?.BrandChannelId)
            ? (await aiSettingsRepo.GetAsync(ct).ConfigureAwait(false))?.FindChannel(rule.BrandChannelId)
            : null;
        var isComedy = IsComedyAutomationPost(post, rule) || brandChannel?.IsComedyChannel == true;
        var isFullStory = targetSeconds >= 95 || effectiveNarrativeMode == AutomationNarrativeMode.FullStory;
        var effectiveComedyStyle = post.ComedyStyle != ComedyToneStyle.Auto
            ? post.ComedyStyle
            : (rule?.ComedyStyle != ComedyToneStyle.Auto ? rule!.ComedyStyle : brandChannel?.ComedyStyle ?? ComedyToneStyle.Auto);
        var includeMemes = post.AutoInsertMemes && (rule?.AutoInsertMemes ?? true) && (brandChannel?.AutoInsertMidMemes ?? true);
        // The brief's notes are capped at StoryRunService.MaxNotesChars, so the rules stay short and the rest of the budget
        // goes to the source facts and draft script (trimmed from their end, never the rules).
        var structureRules = isComedy
            ? $"COMEDY PLAYBOOK ({effectiveComedyStyle}): 1) Instant cold-open conflict hook on line 1 (zero formal intro). 2) Fast back-and-forth {ComedyCraftGuide.DescribeTone(effectiveComedyStyle, post.Language)} 3) Rule-of-three escalation + mid-video meme reaction beat + unexpected twist payoff (NO moral sermon)."
            : (isFullStory
                ? "STORY (<3 min): 1) [सूत्रधार]/Narrator context hook: who, where, why. 2) Enact EVERY major obstacle/miracle as its own dedicated visual scene using `[SCENE]: <setting> | <dawn/day/sunset/night> | <mood>` (never summarize major trials in passing — e.g. for Prahlad show mountain cliff rescue, venomous serpents/सर्प, royal elephant/हाथी charge & rescue, Holika Agnikunda pyre/अग्नि परीक्षा where she burns and boy survives, Gada pillar strike, Narasimha bursting at dusk गोधूलि चौखट with जंघा subdue, AND final serene blessing with Narasimha & Prahlad together). 3) Every speaking character in `[CAST]: Name | role | attire with patta/mukut details`. 4) Narrator states the moral + CTA while heroes stand visible."
                : "STORY (<=60s): 1) Narrator hook: who and why. 2) Chronological dialogue scenes with changing locations and consistent `cast` looks. 3) Moral, then CTA.");
        // Retention on YouTube is decided by the pictures as much as the words: a scene that sits on one image too long,
        // or a character whose face changes between scenes, is where viewers leave.
        var visualRules = isComedy
            ? $"VISUALS: fast cut every 3-6s, exaggerated expressive cartoon faces, reaction close-ups, no text in generated pictures. Consistent character faces/clothes across scenes."
            : $"VISUALS: new picture every {(isFullStory ? "8-12" : "5-8")}s, each scene its own location, time of day and framing (wide -> medium -> close-up). " +
              "imagePrompt in English as a film still: subject, action, setting, era-accurate costume/props, lighting, lens. No text in pictures. " +
              "Same face/age/clothes for a character in every scene. Striking hook frame in the first 3s.";
        var rulesBlock = $"{structureRules}\n{visualRules}\n";
        var sourceBlock = $"Source: {post.SourceTitle}\n\n{post.Script}\n\nVisual style guide: {post.AiVideoPrompt}";
        var sourceBudget = Math.Max(0, StoryRunService.MaxNotesChars - rulesBlock.Length);
        if (sourceBlock.Length > sourceBudget) sourceBlock = sourceBlock[..sourceBudget];

        var brief = new StoryBrief
        {
            Title = post.Title,
            Notes = rulesBlock + sourceBlock,
            Language = string.Equals(post.Language, "en", StringComparison.OrdinalIgnoreCase) ? "en" : "hi",
            TargetSeconds = targetSeconds,
            Format = post.Format == AutomationVideoFormat.Vertical ? StoryFormat.Vertical : StoryFormat.Wide,
            // Manual: the run stops after research with the Story Agent's full script prompt (scenes, cast looks,
            // seconds, camera, image prompts) ready to copy into any outside AI; the pasted reply is parsed and checked
            // by the same StoryScriptParser as a model's own reply, then AutoApprove carries it straight to the render.
            Writer = manualScript ? StoryWriterMode.Manual : StoryWriterMode.Auto,
            GenreId = isComedy ? StoryGenres.FunnyId : null,
            Mode = post.SourceType is AutomationSourceType.HinduPanchang or AutomationSourceType.HinduFestival or AutomationSourceType.DailyKatha
                ? StoryGenreMode.Scripture
                : StoryGenreMode.Creative,
            Voicing = isComedy ? StoryVoicing.CharactersOnly : StoryVoicing.Narrated,
            BrandChannelId = rule?.BrandChannelId,
            ComedyStyle = effectiveComedyStyle,
            AutoInsertMemes = includeMemes
        };

        var requestedVoiceId = post.Stage?.VoiceProfileId ?? post.VoiceProfileId ?? rule?.VoiceProfileId;
        var (ownedVoiceId, _) = await ResolveOwnedVoiceProfileAsync(userId, requestedVoiceId, ct).ConfigureAwait(false);
        var musicVol = post.Stage?.BgmVolumePercent is { } bvp ? Math.Clamp(bvp, 0, 100) / 100.0 : 0.2;

        var build = new StoryBuildOptions
        {
            Narration = ownedVoiceId is not null ? StoryNarrationMode.MyVoice : StoryNarrationMode.Stock,
            VoiceProfileId = ownedVoiceId,
            SpeechEngine = string.IsNullOrWhiteSpace(post.SpeechProviderId) ? rule?.SpeechProviderId : post.SpeechProviderId,
            Visuals = effectiveVisualEngine == AutomationVisualEngine.StorageImagesStory
                ? StoryVisualMode.UploadsOnly
                : StoryVisualMode.Auto,
            StorageAssetIds = attachedAssetIds,
            // The Generate Video wizard's music step saves this on the post; "Voice only" leaves the track free for a
            // song or score added later in YouTube or an editor. A post never opened in the wizard keeps music.
            Music = post.Stage?.IncludeBackgroundMusic ?? true,
            MusicVolume = musicVol,
            RenderWhenReady = true,
            AutoApprove = true,
            // The script still flows straight on (it was written by AI or pasted by the person); only the voices, music
            // and finished video pause for a listen when the wizard's review choice is on.
            ReviewSteps = post.Stage?.ReviewSteps ?? false,
            // Quality defaults for the realistic engine: film-like pictures, cinematic cuts and camera moves, one voice
            // per character, mouths that move on stills, and a voice brought to a comfortable pace. The storage-images
            // engine keeps the genre's own look, since its pictures are the person's own.
            ArtStyle = effectiveVisualEngine == AutomationVisualEngine.AiRealisticStory ? StoryArtStyle.Realistic : StoryArtStyle.Auto,
            LookStyle = StoryLookStyle.Cinematic,
            CastVoices = true,
            TalkingFaces = true,
            AutoPace = true
        };

        return await storyRuns.CreateAsync(userId, brief, build, ct).ConfigureAwait(false);
    }

    private async Task<(ComposedAutomationContent Content, bool UsedAi)> TryRefineWithAiAsync(
        string userId,
        AutomationRule rule,
        ComposedAutomationContent draft,
        CancellationToken ct)
    {
        var isComedy = rule.SourceType == AutomationSourceType.FunnyComedy
            || ComedyChannelMatcher.IsComedyChannelHint(rule.TargetChannelHandle, rule.TargetChannelTitle);
        var isEnglish = string.Equals(rule.Language, "en", StringComparison.OrdinalIgnoreCase);
        var isFullStory = rule.NarrativeMode == AutomationNarrativeMode.FullStory
            || (rule.NarrativeMode != AutomationNarrativeMode.ShortReel
                && (rule.VideoFormat == AutomationVideoFormat.Wide || rule.TargetSeconds >= 95));
        // A full story fills the rule's length: up to 3 minutes for a Short, up to 10 for a full 16:9 video.
        var storySeconds = Math.Clamp(rule.TargetSeconds >= 95 ? rule.TargetSeconds : (isComedy ? Math.Max(15, rule.TargetSeconds) : 165), isComedy ? 15 : 95, MaxSecondsFor(rule.VideoFormat));
        var storyBudget = DialogueBudget(storySeconds);
        var isDevotionalReelRule = rule.SourceType == AutomationSourceType.DevotionalPrarthana
            || rule.VisualEngine == AutomationVisualEngine.DevotionalImageReel;
        var dialogueEnabled = !isDevotionalReelRule && (rule.EnableCharacterDialogue || isComedy
            || rule.SourceType is AutomationSourceType.DailyKatha or AutomationSourceType.HinduFestival or AutomationSourceType.HinduPanchang or AutomationSourceType.AajKaItihaas);
        IReadOnlyList<AnimStudio.Domain.Effects.EffectClip> userMemes = isComedy && effects is not null && rule.AutoInsertMemes
            ? await effects.ListByUserAsync(userId, 200, ct).ConfigureAwait(false)
            : [];

        string prompt;
        if (isDevotionalReelRule)
        {
            prompt = $"""
                You refine short, deeply soulful YouTube Shorts devotional prayer (Prarthana / Bhakti) narrations for a single creator voice.
                Target Language: {(isEnglish ? "Heartfelt reverent English" : "Pure soulful Hindi in Devanagari (NO English words, NO speaker bracket labels like [Narrator]:)")}
                Rules:
                - Write 4 to 6 short emotional spoken lines (~55 to 90 words total for a ~30-38s Short) meant to be read in one steady heartfelt voice with crisp top captions.
                - Preserve the chosen Deity and devotion tone from the draft (Shiv / Mahadev, Shri Krishna, Shri Ram, Hanuman, or Maa Durga).
                - Do NOT add `[Name]:` character tags, `[HOOK]` headers, or website URLs in the spoken script (URLs stay in description/comment only).
                Return ONLY raw JSON (no markdown code fences) with exact keys: "title", "script", "aiVideoPrompt", "pinnedComment".
                Draft Title: {draft.Title}
                Draft Script:
                {draft.Script}
                Draft AI Prompt:
                {draft.AiVideoPrompt}
                Draft Pinned Comment:
                {draft.PinnedComment}
                Keep title max 95 chars cleanly.
                """;
        }
        else if (isComedy)
        {
            var comedyGuidance = ComedyCraftGuide.BuildPromptGuidance(
                rule.ComedyStyle, rule.Language, storySeconds, userMemes, rule.AutoInsertMemes, isProceduralFormat: true);
            prompt = $"""
                You write viral, genuinely funny YouTube {(isFullStory ? "full-length" : "Shorts")} animated 3D comedy scripts.
                Target Language: {(isEnglish ? "Casual spoken English" : "Authentic colloquial Hindi in Devanagari (NO stiff formal 'आप/महोदय')")}
                {comedyGuidance}
                Characters: [{(string.IsNullOrWhiteSpace(rule.SpeakerAName) ? "पप्पू भैया" : rule.SpeakerAName.Trim())}] and [{(string.IsNullOrWhiteSpace(rule.SpeakerBName) ? "बबलू यार" : rule.SpeakerBName.Trim())}] (keep `[Character Name]: line` format, optionally add `[MEME]: <name> | <caption>` mid-video and climax).
                Return ONLY raw JSON (no markdown code fences) with exact keys: "title", "script", "aiVideoPrompt", "pinnedComment".
                Draft Title: {draft.Title}
                Draft Script:
                {draft.Script}
                Draft AI Prompt:
                {draft.AiVideoPrompt}
                Draft Pinned Comment:
                {draft.PinnedComment}
                Keep all website URLs verbatim. Title max 95 chars (complete readable title, never cut mid-word with '...').
                """;
        }
        else
        {
        var speakerHint = !string.IsNullOrWhiteSpace(rule.SpeakerAName) && !string.IsNullOrWhiteSpace(rule.SpeakerBName)
            ? $"Include primary characters [{rule.SpeakerAName.Trim()}] and [{rule.SpeakerBName.Trim()}], alongside [सूत्रधार] (or [Narrator]) and supporting characters where appropriate."
            : "Use [सूत्रधार] (or [Narrator] in English) for the brief opening context & ending moral, plus authentic characters suited to the story (e.g. [रानी सुनीति], [बालक ध्रुव], [देवर्षि नारद मुनि], [भगवान श्रीहरि विष्णु] for Dhruva; [राजा हरिश्चंद्र] & [महर्षि विश्वामित्र]; [आचार्य] & [जिज्ञासु]; [इतिहासकार] & [विद्यार्थी]).";
        var dialogueGuidance = dialogueEnabled
            ? $"""
               - Structured Story Dialogue Format (MANDATORY):
                 1) Opening line: Begin with `[सूत्रधार]: ...` (or `[Narrator]: ...`) giving a crisp 1-2 sentence CONTEXT HOOK introducing who, where, and why so new viewers immediately relate.
                 2) Chronological Multi-Scene & Multi-Character Progression: Enact EVERY key miracle, danger, or turning point step-by-step in its own `[SCENE]: <setting> | <dawn/day/sunset/night> | <mood>` block with dialogue + visible survival/rescue outcomes (e.g., mountain cliff, venomous snakes/सर्प, elephant/हाथी charge, Holika fire/होलिका अग्नि, pillar shatter, climax, AND final serene joint blessing), NOT passive static narration on one background. Always use concrete setting names (`palace court`, `river ghat`, `temple`, `forest ashram`, `himalaya`) and NEVER replace concrete temple/court settings with `cosmos`.
                 3) Closing Moral + CTA: Close with `[सूत्रधार]: ...` narrating the explicit MORAL OF THE STORY (कथा की सीख / Moral) followed cleanly by the website URL.
               - {speakerHint}
               - Do NOT invent parenthetical acting notes like `(smiling, serene)` inside dialogue sentences (use at most simple `[Speaker]: line` dialogue without parentheticals so captions stay completely clean).
               - Never write raw mechanical labels like "Focus:" or "Moral:" inside spoken dialogue lines; state the moral naturally as `[सूत्रधार]`.
               - Turn count: {(isFullStory ? $"{Math.Min(storyBudget.MinLines, 16)} to {Math.Min(storyBudget.MaxLines, 32)} complete, gripping story-arc turns (each 18-28 words, keeping total runtime around {Math.Min(storySeconds, 210)}s) covering the FULL beginning-to-end story concisely without dragging or getting cut off." : "5 to 7 crisp chronological turns (each 12-20 words, ~55s short) covering Context Hook + Core Action + Ending Moral + CTA.")}
               """
            : "- Keep narration structured with brief opening context hook, chronological progression, clear ending moral, and website CTA without removing facts or times.";

        var languageGuidance = isEnglish
            ? "English (clear natural spoken English)"
            : "Pure Hindi in Devanagari script ONLY (translate ALL English story summaries, titles, headings, and labels like 'Focus:' / 'Moral:' completely into natural spoken Hindi; preserve ONLY website URLs and exact Panchang clock times/Tithi terms where needed).";

        prompt = $"""
            You refine YouTube {(isFullStory ? "full-length" : "Shorts")} animated video scripts without removing ANY facts, numbers, Tithi/Muhurat times, Panchak start/end timings, Special Day / Vrat-Festival name, or website links.
            Target Language: {languageGuidance}
            {dialogueGuidance}
            Return ONLY raw JSON (no markdown code fences) with exact keys: "title", "script", "aiVideoPrompt", "pinnedComment".
            Draft Title: {draft.Title}
            Draft Script:
            {draft.Script}
            Draft AI Prompt:
            {draft.AiVideoPrompt}
            Draft Pinned Comment:
            {draft.PinnedComment}
            Keep all website URLs verbatim. Title max 95 chars (complete readable title, never cut mid-word with '...').
            """;
        }

        var outcome = await ai.TextAsync(
            new AiTextRequest { Prompt = prompt, MaxOutputTokens = 3200, Temperature = 0.4 },
            new AiCallContext(UserId: userId),
            ct).ConfigureAwait(false);

        if (!outcome.IsSuccess || string.IsNullOrWhiteSpace(outcome.Value?.Text))
            return (draft, false);

        try
        {
            var raw = ExtractJsonObject(outcome.Value.Text);
            using var doc = JsonDocument.Parse(raw);
            var root = doc.RootElement;
            string Read(string name, string fallback) =>
                root.TryGetProperty(name, out var el) && el.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(el.GetString())
                    ? el.GetString()!.Trim()
                    : fallback;

            var refinedTitle = Read("title", draft.Title);
            if (refinedTitle.Length > 95) refinedTitle = refinedTitle[..94].TrimEnd() + "…";

            var refinedScript = Read("script", draft.Script);
            if (!string.IsNullOrWhiteSpace(draft.PrimaryDestinationUrl)
                && !refinedScript.Contains(draft.PrimaryDestinationUrl, StringComparison.OrdinalIgnoreCase)
                && draft.Script.Contains(draft.PrimaryDestinationUrl, StringComparison.OrdinalIgnoreCase))
            {
                refinedScript = $"{refinedScript}\n{draft.PrimaryDestinationUrl}";
            }

            var refinedComment = draft.PinnedComment is null ? null : Read("pinnedComment", draft.PinnedComment);
            if (refinedComment is not null
                && !string.IsNullOrWhiteSpace(draft.PrimaryDestinationUrl)
                && !refinedComment.Contains(draft.PrimaryDestinationUrl, StringComparison.OrdinalIgnoreCase))
            {
                refinedComment = $"{refinedComment}\n{draft.PrimaryDestinationUrl}";
            }

            var sanitized = YouTubePolicyComplianceSanitizer.Sanitize(
                rawTitle: refinedTitle,
                rawDescription: draft.Description,
                rawTags: draft.Tags,
                rawPinnedComment: refinedComment,
                fallbackTopicTitle: draft.SourceTitle,
                primaryDestinationUrl: draft.PrimaryDestinationUrl,
                requestedMadeForKids: false,
                isShort: rule.VideoFormat == AutomationVideoFormat.Vertical,
                language: rule.Language);

            return (draft with
            {
                Title = sanitized.Title,
                Script = refinedScript,
                AiVideoPrompt = Read("aiVideoPrompt", draft.AiVideoPrompt),
                Description = sanitized.Description,
                Tags = sanitized.Tags,
                PinnedComment = sanitized.PinnedComment
            }, true);
        }
        catch (JsonException)
        {
            return (draft, false);
        }
    }

    private async Task MarkDriveClipUsedAsync(PhoneHandoff handoff, string driveToken, DriveTarget target, CancellationToken ct)
    {
        try
        {
            handoff.UsedAt ??= UtcNow;
            handoff.Archived = true;
            const string ArchiveFolder = "Archive";
            string[] archiveFolders = handoff.Topic is null ? [ArchiveFolder] : [ArchiveFolder, handoff.Topic];
            handoff.DriveSubfolders = [.. archiveFolders];

            if (handoff.DriveFileId is not null)
            {
                var fileInfo = await driveClient.GetFileAsync(driveToken, handoff.DriveFileId, ct).ConfigureAwait(false);
                if (fileInfo is not null && !fileInfo.Trashed)
                {
                    var folderId = await driveStore.EnsureFolderPathAsync(target, archiveFolders, driveToken, ct).ConfigureAwait(false);
                    await driveClient.MoveFileAsync(driveToken, fileInfo, folderId, fileInfo.Name, ct).ConfigureAwait(false);
                }
            }
            await handoffs.UpsertAsync(handoff, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not move Drive clip {HandoffId} to Archive after automation upload.", handoff.Id);
            handoff.UsedAt ??= UtcNow;
            await handoffs.UpsertAsync(handoff, ct).ConfigureAwait(false);
        }
    }

    private async Task<List<RenderJob>> LoadFinishedRendersAsync(string userId, CancellationToken ct)
    {
        var list = new List<RenderJob>();
        foreach (var project in (await projects.ListAsync(userId, ct).ConfigureAwait(false)).Take(40))
        {
            var jobs = await renderJobs.ListByProjectAsync(project.Id, ct).ConfigureAwait(false);
            list.AddRange(jobs.Where(j =>
                j.Status is RenderJobStatus.Completed or RenderJobStatus.CompletedWithWarnings
                && !string.IsNullOrWhiteSpace(j.OutputStorageKey)));
        }
        return [.. list.OrderByDescending(j => j.CreatedAt)];
    }

    private async Task<AutomationPost> LoadOwnedPostAsync(string userId, string postId, CancellationToken ct)
    {
        var post = await repository.GetPostAsync(postId, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        if (!string.Equals(post.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return post;
    }

    private static (string ChannelId, string Title, string? Handle)? MatchConnectedChannel(
        IReadOnlyList<YouTubeConnectionStatus> connected,
        StudioEcosystemConfig ecosystem,
        string[] keywords,
        bool excludeDevotional = false,
        bool excludeComedy = false,
        string? excludeChannelId = null)
    {
        var best = connected
            .Where(c => string.IsNullOrWhiteSpace(excludeChannelId)
                || !string.Equals(c.ChannelId, excludeChannelId, StringComparison.OrdinalIgnoreCase))
            .Where(c => !excludeDevotional || !ComedyChannelMatcher.IsDevotionalOrSeriousChannelHint(c.ChannelHandle, c.ChannelTitle))
            .Where(c => !excludeComedy || !ComedyChannelMatcher.IsComedyChannelHint(c.ChannelHandle, c.ChannelTitle))
            .Select(c =>
            {
                var central = ecosystem.Channels.FirstOrDefault(ec =>
                    string.Equals(ec.ChannelId, c.ChannelId, StringComparison.OrdinalIgnoreCase)
                    || (!string.IsNullOrWhiteSpace(c.ChannelHandle) && string.Equals(ec.Handle, c.ChannelHandle, StringComparison.OrdinalIgnoreCase)));
                var haystack = $"{c.ChannelTitle} {c.ChannelHandle} {central?.Niche} {string.Join(' ', central?.Tags ?? [])}".ToLowerInvariant();
                var score = keywords.Count(k => haystack.Contains(k, StringComparison.OrdinalIgnoreCase));
                return (Channel: c, Score: score);
            })
            .OrderByDescending(x => x.Score)
            .FirstOrDefault();

        return best.Score > 0
            ? (best.Channel.ChannelId, best.Channel.ChannelTitle, best.Channel.ChannelHandle)
            : null;
    }

    private static (string ChannelId, string Title, string? Handle)? MatchCentralChannel(
        StudioEcosystemConfig ecosystem,
        string[] keywords)
    {
        var best = ecosystem.Channels
            .Where(c => !string.IsNullOrWhiteSpace(c.ChannelId) || !string.IsNullOrWhiteSpace(c.Handle))
            .Select(c =>
            {
                var haystack = $"{c.Name} {c.Handle} {c.Niche} {string.Join(' ', c.Tags)}".ToLowerInvariant();
                var score = keywords.Count(k => haystack.Contains(k, StringComparison.OrdinalIgnoreCase));
                return (Channel: c, Score: score);
            })
            .OrderByDescending(x => x.Score)
            .FirstOrDefault();

        if (best.Channel is null || best.Score <= 0) return null;
        return (best.Channel.ChannelId ?? string.Empty, best.Channel.Name, best.Channel.Handle);
    }

    private async Task<ContentTopic?> EnsureTopicAsync(
        string userId,
        List<ContentTopic> topics,
        string name,
        string? channelId,
        string? channelTitle,
        CancellationToken ct)
    {
        var match = topics.FirstOrDefault(t => string.Equals(t.Name, name, StringComparison.OrdinalIgnoreCase));
        if (match is not null) return match;
        try
        {
            var created = await planning.CreateTopicAsync(
                userId,
                new ContentTopicCommand(name, "Ecosystem auto-posting topic", null, channelId, channelTitle, null, null, null, 2, 14, false, true, null, null, false),
                ct).ConfigureAwait(false);
            topics.Add(created);
            return created;
        }
        catch (EditingException)
        {
            return null;
        }
    }

    private static AutomationRule BuildStarterRule(
        string userId,
        int order,
        string name,
        string desc,
        AutomationSourceType sourceType,
        (string ChannelId, string Title, string? Handle)? channel,
        ContentTopic? topic,
        string publishTime,
        AutomationWorkspaceConfig settings,
        IReadOnlyList<string> websiteKeys,
        string categoryId,
        DateTime now) => new()
        {
            Id = $"ar_{Guid.NewGuid():n}",
            UserId = userId,
            Name = name,
            Description = desc,
            Enabled = true,
            SourceType = sourceType,
            Mode = AutomationPostMode.PreviewOnly,
            VideoStrategy = AutomationVideoStrategy.PreferUnusedDriveClipThenAiRender,
            VideoFormat = AutomationVideoFormat.Vertical,
            TargetChannelId = string.IsNullOrWhiteSpace(channel?.ChannelId) ? null : channel!.Value.ChannelId,
            TargetChannelTitle = channel?.Title,
            TargetChannelHandle = channel?.Handle,
            TopicId = topic?.Id,
            TopicName = topic?.Name,
            Language = "hi",
            TargetSeconds = 55,
            Location = settings.DefaultLocation,
            PreferredPublishTime = publishTime,
            TimeZoneId = settings.DefaultTimeZone,
            FestivalLeadDays = 1,
            FunnelWebsiteKeys = [.. websiteKeys],
            Privacy = "public",
            CategoryId = categoryId,
            MadeForKids = false,
            IncludePinnedComment = true,
            SortOrder = order,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

    private string ResolveDateKey(string? rawDateKey, string tzId)
    {
        if (!string.IsNullOrWhiteSpace(rawDateKey) && DateOnly.TryParse(rawDateKey.Trim(), out var parsed))
            return parsed.ToString("yyyy-MM-dd");

        var tz = PublishSlotSuggester.ResolveTimeZone(tzId);
        return TimeZoneInfo.ConvertTimeFromUtc(UtcNow, tz).ToString("yyyy-MM-dd");
    }

    private static DateTime ComputeScheduledUtc(string dateKey, string hhMm, string tzId, int publishDaysBefore = 0)
    {
        var date = DateOnly.Parse(dateKey).AddDays(-Math.Clamp(publishDaysBefore, 0, 3));
        var parts = hhMm.Split(':');
        var hour = parts.Length > 0 && int.TryParse(parts[0], out var h) ? Math.Clamp(h, 0, 23) : 7;
        var min = parts.Length > 1 && int.TryParse(parts[1], out var m) ? Math.Clamp(m, 0, 59) : 0;
        var localDt = date.ToDateTime(new TimeOnly(hour, min));
        var tz = PublishSlotSuggester.ResolveTimeZone(tzId);
        return TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(localDt, DateTimeKind.Unspecified), tz);
    }

    internal static DateTime ResolveNonOverlappingPeakScheduleUtc(
        AutomationRule rule,
        string postDateKey,
        IEnumerable<AutomationPost> postsOnDate,
        IEnumerable<AutomationPost> touchedPosts,
        string? excludePostId = null)
    {
        var preferredUtc = ComputeScheduledUtc(postDateKey, rule.PreferredPublishTime, rule.TimeZoneId, rule.PublishDaysBefore);
        var channelId = rule.TargetChannelId?.Trim();
        var takenUtc = postsOnDate
            .Concat(touchedPosts)
            .Where(p => p.Status != AutomationPostStatus.Skipped
                && !string.Equals(p.Id, excludePostId, StringComparison.Ordinal)
                && !string.Equals(p.RuleId, rule.Id, StringComparison.Ordinal)
                && (string.IsNullOrWhiteSpace(channelId)
                    || string.Equals(p.TargetChannelId, channelId, StringComparison.OrdinalIgnoreCase))
                && (p.PublishedAtUtc ?? p.ScheduledAtUtc) is not null)
            .Select(p => DateTime.SpecifyKind((p.PublishedAtUtc ?? p.ScheduledAtUtc)!.Value, DateTimeKind.Utc))
            .Distinct()
            .ToList();

        if (takenUtc.All(t => (t - preferredUtc).Duration() >= TimeSpan.FromMinutes(90)))
            return preferredUtc;

        var tz = PublishSlotSuggester.ResolveTimeZone(rule.TimeZoneId);
        var dayStartLocal = DateOnly.Parse(postDateKey).AddDays(-Math.Clamp(rule.PublishDaysBefore, 0, 3)).ToDateTime(TimeOnly.MinValue);
        var dayStartUtc = TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(dayStartLocal, DateTimeKind.Unspecified), tz);
        var advice = AutomationPublishAdvisor.BuildAdvice(
            rule.SourceType,
            rule.VideoFormat,
            tz,
            dayStartUtc.AddMinutes(-20),
            takenUtc,
            [],
            count: 6);

        var sameDaySlot = advice.Slots
            .Where(s => TimeZoneInfo.ConvertTimeFromUtc(s.AtUtc, tz).Date == dayStartLocal.Date)
            .Where(s => takenUtc.All(t => (t - s.AtUtc).Duration() >= TimeSpan.FromMinutes(90)))
            .Select(s => (DateTime?)s.AtUtc)
            .FirstOrDefault();
        if (sameDaySlot.HasValue)
            return sameDaySlot.Value;

        // Fallback: step forward in 90-minute increments on the same local day until clear of existing uploads.
        var candidate = preferredUtc;
        var dayEndUtc = dayStartUtc.AddHours(23).AddMinutes(45);
        while (takenUtc.Any(t => (t - candidate).Duration() < TimeSpan.FromMinutes(90)) && candidate.AddMinutes(90) <= dayEndUtc)
            candidate = candidate.AddMinutes(90);
        return candidate;
    }

    private static string NormalizeTimeHhMm(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return "07:00";
        if (TimeOnly.TryParse(value.Trim(), out var parsed))
            return parsed.ToString("HH:mm");
        return "07:00";
    }

    private static string? NormalizeOptionalUrl(string? url, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        if (!EcosystemSignalsClient.IsSafeEndpoint(url, out var normalized))
            throw EditingException.Invalid("invalid-url", $"{fieldName} must be an HTTPS URL (or localhost HTTP for development).");
        return normalized;
    }

    private static string ExtractJsonObject(string text)
    {
        var start = text.IndexOf('{');
        var end = text.LastIndexOf('}');
        return start >= 0 && end > start ? text[start..(end + 1)] : text;
    }

    private void PruneOldStagingFiles()
    {
        try
        {
            var dir = Path.Combine(dataPaths.Root, StagingFolderName);
            if (!Directory.Exists(dir)) return;
            var cutoff = DateTime.UtcNow.AddHours(-24);
            foreach (var file in Directory.EnumerateFiles(dir, "*.mp4"))
            {
                if (File.GetLastWriteTimeUtc(file) < cutoff)
                    File.Delete(file);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Staging file cleanup skipped.");
        }
    }

    /// <summary>YouTube's own limit for a Short; vertical and community videos stay within it.</summary>
    internal const int ShortVideoMaxSeconds = 180;

    /// <summary>A full 16:9 video may tell the whole story: up to 60 minutes (15m/20m/30m/60m episodes supported).</summary>
    internal const int FullVideoMaxSeconds = 3600;

    internal const int MinVideoSeconds = 10;

    /// <summary>The longest video a format may be: Shorts are capped by YouTube, full videos are not.</summary>
    internal static int MaxSecondsFor(AutomationVideoFormat format) =>
        format == AutomationVideoFormat.Wide ? FullVideoMaxSeconds : ShortVideoMaxSeconds;

    /// <summary>A stored length: the widest any format allows. The format's own cap applies when it is resolved.</summary>
    private static int ClampStoredSeconds(int seconds) => Math.Clamp(seconds, MinVideoSeconds, FullVideoMaxSeconds);

    internal static int ResolvePostTargetSeconds(
        AutomationPost post,
        AutomationRule? rule,
        AutomationNarrativeMode mode,
        int explicitSeconds)
    {
        var max = MaxSecondsFor(post.Format);
        if (explicitSeconds > 0)
            return Math.Clamp(explicitSeconds, MinVideoSeconds, max);
        if (post.TargetSeconds is > 0)
            return Math.Clamp(post.TargetSeconds.Value, MinVideoSeconds, max);

        return mode switch
        {
            AutomationNarrativeMode.FullStory => Math.Clamp(rule?.TargetSeconds is >= 95 ? rule.TargetSeconds : 165, 95, max),
            AutomationNarrativeMode.ShortReel => Math.Clamp(rule?.TargetSeconds is > 0 and <= 60 ? rule.TargetSeconds : 55, MinVideoSeconds, 60),
            _ => post.Format == AutomationVideoFormat.Wide
                ? Math.Clamp(rule?.TargetSeconds is >= 95 ? rule.TargetSeconds : 165, 95, max)
                : Math.Clamp(rule?.TargetSeconds is > 0 ? rule.TargetSeconds : 55, MinVideoSeconds, max)
        };
    }

    private static string? NormalizePreferredRenderEngine(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        return Enum.TryParse<ProceduralRenderEngine>(raw.Trim(), ignoreCase: true, out var parsed)
            && Enum.IsDefined(parsed)
            ? parsed.ToString()
            : null;
    }

    private static ProceduralRenderEngine ResolveEffectiveRenderEngine(
        AutomationPost post,
        AutomationRule? rule,
        bool preferFast2D)
    {
        var raw = !string.IsNullOrWhiteSpace(post.PreferredRenderEngine)
            ? post.PreferredRenderEngine
            : rule?.PreferredRenderEngine;
        if (!string.IsNullOrWhiteSpace(raw)
            && Enum.TryParse<ProceduralRenderEngine>(raw.Trim(), ignoreCase: true, out var explicitEngine)
            && Enum.IsDefined(explicitEngine)
            && explicitEngine != ProceduralRenderEngine.Auto)
        {
            return explicitEngine;
        }
        return preferFast2D ? ProceduralRenderEngine.CpuFast : ProceduralRenderEngine.Auto;
    }
}
