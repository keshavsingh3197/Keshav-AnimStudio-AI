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

/// <summary>
/// The background tick and the publish pipeline: claims, resuming queue items, publishing, and polling story-run and render progress.
/// </summary>
public sealed partial class EcosystemAutomationService
{
    /// <summary>Called periodically by <see cref="DailyEcosystemPostWorker"/>.</summary>
    internal async Task<int> ProcessBackgroundTickAsync(CancellationToken ct)
    {
        var changed = 0;
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);

        // 1. Advance GeneratingVideo / Approved / Publishing posts
        var activePosts = await repository.ListPostsByStatusesAsync(
            [AutomationPostStatus.GeneratingVideo, AutomationPostStatus.Approved, AutomationPostStatus.Publishing],
            200,
            ct).ConfigureAwait(false);

        foreach (var post in activePosts)
        {
            try
            {
                if (post.Status == AutomationPostStatus.GeneratingVideo)
                {
                    changed += await PollStoryRunProgressAsync(post, settings, ct).ConfigureAwait(false);
                }
                else if (post.Status == AutomationPostStatus.Approved && (!post.ScheduledAtUtc.HasValue || post.ScheduledAtUtc.Value <= UtcNow))
                {
                    // A due post that keeps failing is retried after 3, 6, 12 ... 60 minutes, not every tick
                    // (each attempt re-verifies facts against the live feeds).
                    var publishKey = $"publish|{post.Id}";
                    if (!PublishRetryBackoff.IsDue(publishKey, clock.GetUtcNow()))
                        continue;
                    try
                    {
                        if (!post.ScheduledAtUtc.HasValue && await IsFullAutopilotPostAsync(post, settings, ct).ConfigureAwait(false))
                            await PublishAutopilotPostAsync(post, settings, ct).ConfigureAwait(false);
                        else
                            await ExecutePublishAsync(post.UserId, post, publishNow: true, scheduledAtUtc: null, ct).ConfigureAwait(false);
                        PublishRetryBackoff.RecordSuccess(publishKey);
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        var wait = PublishRetryBackoff.RecordFailure(publishKey, clock.GetUtcNow());
                        logger.LogInformation("Publishing post {PostId} failed; next attempt in {Minutes:0} min", post.Id, wait.TotalMinutes);
                        throw;
                    }
                    changed++;
                }
                else if (post.Status == AutomationPostStatus.Publishing)
                {
                    changed += await PollPublishProgressAsync(post, ct).ConfigureAwait(false);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Automation worker step failed for post {PostId}", post.Id);
                post.LastError = ex.Message;
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            }
        }

        // 2. Daily + 14-day Advance Buffer auto-prepare sweep when enabled. Preparing a date fetches the live
        // Panchang / Pratiyogita / SocialPulse feeds, so each step runs only when that date still has work to do,
        // and dates that keep coming up short are retried on a back-off instead of every tick.
        if (settings.AutoPrepareDaily)
        {
            var enabledRules = await repository.ListAllEnabledRulesAsync(300, ct).ConfigureAwait(false);
            var maxRuleLeadDays = enabledRules.Count > 0
                ? enabledRules.Max(r => Math.Clamp(r.PublishDaysBefore, 0, 3))
                : 0;
            var bufferDays = settings.AutoFillBufferInBackground
                ? Math.Clamp(settings.AdvanceBufferDays <= 0 ? 14 : settings.AdvanceBufferDays, 7, 14)
                : Math.Max(1, maxRuleLeadDays + 1);
            var dateKey = ResolveDateKey(null, settings.DefaultTimeZone);
            var anchorDate = DateOnly.Parse(dateKey);
            PruneDailyPrepareMarkers(dateKey);
            foreach (var group in enabledRules.GroupBy(r => r.UserId, StringComparer.Ordinal))
            {
                var userRules = group.ToList();
                var todaysRules = RulesForDate(userRules, anchorDate);
                var dailyMarker = DailyPrepareMarker(group.Key, dateKey, todaysRules);
                var dailyBackoffKey = $"daily|{dailyMarker}";
                if (todaysRules.Count > 0
                    && !RulesPreparedFor(todaysRules, dateKey)
                    && !DailyPrepareDone.ContainsKey(dailyMarker)
                    && PrepareRetryBackoff.IsDue(dailyBackoffKey, clock.GetUtcNow()))
                {
                    try
                    {
                        await PrepareForDateAsync(group.Key, dateKey, ruleId: null, forceRegenerate: false, ct).ConfigureAwait(false);
                        // The buffer fill below moves LastPreparedDateKey to a future date, so remember today here.
                        DailyPrepareDone[dailyMarker] = 0;
                        PrepareRetryBackoff.RecordSuccess(dailyBackoffKey);
                        changed++;
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        var wait = PrepareRetryBackoff.RecordFailure(dailyBackoffKey, clock.GetUtcNow());
                        logger.LogWarning(ex, "Auto-prepare daily sweep failed for user {UserId}; next attempt in {Minutes:0} min",
                            group.Key, wait.TotalMinutes);
                    }
                }

                // Gently pre-fill up to 2 missing days ahead (Current Week + Next Week = 14 days total) per worker pass
                // so creators always stay 1 week ahead without cold spikes or duplicate drafts.
                if (bufferDays > 1)
                {
                    try
                    {
                        var horizonEnd = anchorDate.AddDays(bufferDays - 1).ToString("yyyy-MM-dd");
                        var existing = (await repository.ListPostsAsync(group.Key, dateKey, horizonEnd, null, 500, ct).ConfigureAwait(false))
                            .Where(p => p.Status != AutomationPostStatus.Skipped)
                            .Select(p => SlotOf(p.DateKey, p.RuleId))
                            .ToHashSet(StringComparer.Ordinal);
                        var dueDates = SelectBufferDatesToPrepare(
                            userRules,
                            anchorDate,
                            bufferDays,
                            existing,
                            fKey => PrepareRetryBackoff.IsDue(BufferBackoffKey(group.Key, fKey, userRules), clock.GetUtcNow()),
                            maxDates: 2);
                        foreach (var fKey in dueDates)
                        {
                            var backoffKey = BufferBackoffKey(group.Key, fKey, userRules);
                            try
                            {
                                var result = await PrepareForDateAsync(group.Key, fKey, ruleId: null, forceRegenerate: false, ct).ConfigureAwait(false);
                                changed++;
                                foreach (var post in result.Posts.Where(p => p.Status != AutomationPostStatus.Skipped))
                                    existing.Add(SlotOf(post.DateKey, post.RuleId));
                                // Some rules yield no card on most days (festivals, rules with no verified data that day);
                                // a date still short after preparing is left alone for a while instead of re-fetched every tick.
                                if (HasMissingSlots(RulesForDate(userRules, DateOnly.Parse(fKey)), fKey, existing))
                                    PrepareRetryBackoff.RecordFailure(backoffKey, clock.GetUtcNow());
                                else
                                    PrepareRetryBackoff.RecordSuccess(backoffKey);
                            }
                            catch (Exception ex) when (ex is not OperationCanceledException)
                            {
                                var wait = PrepareRetryBackoff.RecordFailure(backoffKey, clock.GetUtcNow());
                                logger.LogDebug(ex, "Background advance buffer fill for {DateKey} failed for user {UserId}; next attempt in {Minutes:0} min",
                                    fKey, group.Key, wait.TotalMinutes);
                            }
                        }
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        logger.LogDebug(ex, "Background advance buffer fill skipped for user {UserId}", group.Key);
                    }
                }
            }
        }

        // 3. Published videos deleted in YouTube Studio (or removed by YouTube) go back to "video ready".
        try
        {
            changed += await DetectRemovedYouTubeVideosAsync(ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Removed-video sweep failed");
        }

        PruneOldStagingFiles();
        return changed;
    }

    /// <summary>Background buffer days that came up short, and today's sweep when it throws: 30 min, doubling to 12 h.</summary>
    internal static readonly AutomationRetryBackoff PrepareRetryBackoff = new(TimeSpan.FromMinutes(30), TimeSpan.FromHours(12));

    /// <summary>Due posts whose publish attempt failed: 3 min (the next tick), doubling to 1 h.</summary>
    internal static readonly AutomationRetryBackoff PublishRetryBackoff = new(TimeSpan.FromMinutes(3), TimeSpan.FromHours(1));

    /// <summary>(user, today, rule set) combinations the daily sweep has already prepared in this process.</summary>
    private static readonly ConcurrentDictionary<string, byte> DailyPrepareDone = new(StringComparer.Ordinal);

    private static void PruneDailyPrepareMarkers(string todayKey)
    {
        foreach (var key in DailyPrepareDone.Keys)
        {
            if (!key.Contains($"|{todayKey}|", StringComparison.Ordinal))
                DailyPrepareDone.TryRemove(key, out _);
        }
    }

    internal static string SlotOf(string? dateKey, string? ruleId) => $"{dateKey}|{ruleId}";

    /// <summary>The rules that run on <paramref name="date"/> (no weekdays set = every day).</summary>
    internal static List<AutomationRule> RulesForDate(IEnumerable<AutomationRule> rules, DateOnly date)
    {
        var dow = (int)date.DayOfWeek;
        return rules.Where(r => r.DaysOfWeek.Count == 0 || r.DaysOfWeek.Contains(dow)).ToList();
    }

    /// <summary>True when every rule for the day already records <paramref name="dateKey"/> as its last prepared date.</summary>
    internal static bool RulesPreparedFor(IReadOnlyCollection<AutomationRule> rulesForDay, string dateKey) =>
        rulesForDay.All(r => string.Equals(r.LastPreparedDateKey, dateKey, StringComparison.Ordinal));

    /// <summary>True when some rule for the day has no (non-skipped) card on that date yet.</summary>
    internal static bool HasMissingSlots(IEnumerable<AutomationRule> rulesForDay, string dateKey, IReadOnlySet<string> existingSlots) =>
        rulesForDay.Any(r => !existingSlots.Contains(SlotOf(dateKey, r.Id)));

    internal static string RuleSetSignature(IEnumerable<AutomationRule> rules) =>
        string.Join(',', rules.Select(r => r.Id).Order(StringComparer.Ordinal));

    internal static string DailyPrepareMarker(string userId, string dateKey, IEnumerable<AutomationRule> rulesForDay) =>
        $"{userId}|{dateKey}|{RuleSetSignature(rulesForDay)}";

    /// <summary>Back-off key for a buffer day; adding or removing a rule makes the day due again.</summary>
    internal static string BufferBackoffKey(string userId, string dateKey, IEnumerable<AutomationRule> rules) =>
        $"buffer|{userId}|{dateKey}|{RuleSetSignature(rules)}";

    /// <summary>
    /// The next (at most <paramref name="maxDates"/>) future days inside the buffer that still miss a card for one of
    /// their rules and are not on a retry back-off. Today is the daily sweep's job, so the search starts tomorrow.
    /// </summary>
    internal static IReadOnlyList<string> SelectBufferDatesToPrepare(
        IReadOnlyCollection<AutomationRule> rules,
        DateOnly today,
        int bufferDays,
        IReadOnlySet<string> existingSlots,
        Func<string, bool> isDue,
        int maxDates)
    {
        var dates = new List<string>();
        for (var offset = 1; offset < bufferDays && dates.Count < maxDates; offset++)
        {
            var date = today.AddDays(offset);
            var key = date.ToString("yyyy-MM-dd");
            if (!HasMissingSlots(RulesForDate(rules, date), key, existingSlots)) continue;
            if (!isDue(key)) continue;
            dates.Add(key);
        }
        return dates;
    }

    private async Task<AutomationPost> ExecutePublishAsync(
        string userId,
        AutomationPost post,
        bool publishNow,
        DateTime? scheduledAtUtc,
        CancellationToken ct,
        bool scheduleOnYouTube = false)
    {
        if (string.IsNullOrWhiteSpace(post.TargetChannelId))
            throw EditingException.Invalid("channel-missing", "Select a target YouTube channel before publishing.");
        if (!string.IsNullOrWhiteSpace(post.PublishedVideoId))
            throw EditingException.Conflict("already-published",
                "This card is already on YouTube. Use 'Remove / Move' first to delete it there or publish it to another channel.");

        var connection = await connections.GetAsync(userId, post.TargetChannelId, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("channel-not-connected", "Connect that YouTube channel first in YouTube settings.");
        if (connection.RevokedAt is not null)
            throw EditingException.Invalid("channel-reconnect", "That YouTube connection expired. Reconnect it before posting.");

        await EnsurePostFactVerifiedForPublishAsync(post, ct).ConfigureAwait(false);

        if (!publishNow && !scheduleOnYouTube && scheduledAtUtc is { } future && future > UtcNow.AddMinutes(1))
        {
            post.ScheduledAtUtc = future;
            post.Status = AutomationPostStatus.Approved;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return post;
        }

        // Work on the stored copy from here on: the caller's object may be stale (the worker loaded it before a
        // click published it), and the claim below has to compare against what is really saved.
        var stored = await repository.GetPostAsync(post.Id, ct).ConfigureAwait(false) ?? post;
        if (stored.Status == AutomationPostStatus.Publishing)
            throw EditingException.Conflict("publish-in-progress", "This card is already uploading to YouTube. Wait for it to finish.");
        if (stored.Status == AutomationPostStatus.Published || !string.IsNullOrWhiteSpace(stored.PublishedVideoId))
            throw EditingException.Conflict("already-published",
                "This card is already on YouTube. Use 'Remove / Move' first to delete it there or publish it to another channel.");
        post = stored;
        var previousStatus = post.Status;

        DateTime? youtubeReleaseAt = null;
        if (scheduleOnYouTube)
        {
            if (scheduledAtUtc is not { } targetRelease)
                throw EditingException.Invalid("schedule-time-required", "Pick a future peak schedule slot before scheduling on YouTube.");
            if (targetRelease < UtcNow + PublishQueueRules.MinYouTubeReleaseLead)
                throw EditingException.Invalid("schedule-too-soon", "Pick a YouTube release time at least 15 minutes from now (or publish immediately).");
            post.ScheduledAtUtc = targetRelease;
            post.Privacy = "public";
            youtubeReleaseAt = targetRelease;
        }
        else if (publishNow)
        {
            post.ScheduledAtUtc = null;
        }

        // Auto-ensure custom thumbnail & clean policy packaging right before queue upload
        if (string.IsNullOrWhiteSpace(post.ThumbnailStorageKey))
        {
            await TryGenerateAndSaveSceneThumbnailAsync(post, ct).ConfigureAwait(false);
        }

        // Route 1: Completed RenderJob (direct or from attached StoryRun / Handoff) -> PublishQueueService!
        var renderJob = await ResolveUsableRenderJobAsync(userId, post, ct).ConfigureAwait(false);
        if (renderJob is not null)
        {
            // An earlier attempt may already have put this render on the channel (a lost status, a restart, a
            // second click). Adopt that video instead of uploading the same thing again.
            if (await FindLivePublicationAsync(post, renderJob.Id, connection.ChannelId, ct).ConfigureAwait(false) is { } live)
            {
                post.PublishedChannelId = connection.ChannelId;
                post.PublishedChannelTitle = connection.ChannelTitle;
                await MarkPublishedAsync(post, live.VideoId, $"https://www.youtube.com/watch?v={live.VideoId}", live.PublishedAt, ct).ConfigureAwait(false);
                logger.LogInformation("Automation post {PostId}: render {JobId} is already on channel {ChannelId} as {VideoId}; not uploading again",
                    post.Id, renderJob.Id, connection.ChannelId, live.VideoId);
                return post;
            }

            // A queue item from an earlier attempt is reused rather than adding another one next to it.
            if (await TryResumeQueueItemAsync(userId, post, previousStatus, connection, youtubeReleaseAt.HasValue, ct).ConfigureAwait(false) is { } resumed)
                return resumed;

            await ClaimForPublishAsync(post, previousStatus, connection, ct).ConfigureAwait(false);
            try
            {
                var metadata = new YouTubeVideoMetadata
            {
                Title = post.Title,
                Description = post.Description,
                Tags = post.Tags,
                CategoryId = post.CategoryId,
                Privacy = post.Privacy,
                MadeForKids = post.MadeForKids,
                NotifySubscribers = true,
                Language = post.Language
            };
                // Added held, so the board's scheduler can't start it on its own while we start it here: that race
                // made PublishNow fail, left the card "Approved", and the next worker tick queued yet another copy.
                var thumbnailChoice = await BuildPostThumbnailChoiceAsync(post, ct).ConfigureAwait(false);
                var calendarItemId = await EnsureCalendarPlanItemIdAsync(userId, post, ct).ConfigureAwait(false);
                var queueMode = youtubeReleaseAt.HasValue ? PublishQueueMode.ReleaseOnYouTube : PublishQueueMode.UploadAtTime;
                var queued = await publishQueue.AddAsync(userId, new PublishQueueDraft(
                    renderJob.Id,
                    connection.ChannelId,
                    metadata,
                    null,
                    post.PinnedComment,
                    thumbnailChoice,
                    calendarItemId,
                    youtubeReleaseAt,
                    queueMode,
                    Hold: true,
                    Notes: $"Automation: {post.RuleName}"), ct).ConfigureAwait(false);

                // Saved before the upload starts, so any later attempt finds and reuses this item.
                post.QueueItemId = queued.Id;
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);

                await publishQueue.PublishNowAsync(
                    userId,
                    queued.Id,
                    ct,
                    preserveYouTubeReleaseSchedule: youtubeReleaseAt.HasValue).ConfigureAwait(false);
                return post;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                await ReleasePublishClaimAsync(post, previousStatus, ex, ct).ConfigureAwait(false);
                throw;
            }
        }

        // Route 2: Google Drive clip (`PhoneHandoff` without a RenderJob in IObjectStore)
        if (!string.IsNullOrWhiteSpace(post.AttachedHandoffId))
        {
            await ClaimForPublishAsync(post, previousStatus, connection, ct).ConfigureAwait(false);
            try
            {
                return await PublishDriveClipAsync(userId, post, connection, youtubeReleaseAt, ct).ConfigureAwait(false);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                await ReleasePublishClaimAsync(post, previousStatus, ex, ct).ConfigureAwait(false);
                throw;
            }
        }

        throw EditingException.Invalid("video-not-attached", "Attach a Drive clip / finished Render or click 'Generate AI Video' before publishing.");
    }

    /// <summary>
    /// Marks the card Publishing with an atomic compare-and-set on its status. Of two requests (a click and the
    /// worker, or two server processes on one database) only the first gets through; the other is told it is
    /// already uploading instead of starting a second upload.
    /// </summary>
    private async Task ClaimForPublishAsync(AutomationPost post, AutomationPostStatus previousStatus, YouTubeChannelConnection connection, CancellationToken ct)
    {
        post.Status = AutomationPostStatus.Publishing;
        post.PublishedChannelId = connection.ChannelId;
        post.PublishedChannelTitle = connection.ChannelTitle;
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        if (!await repository.TryReplacePostIfStatusAsync(post, previousStatus, ct).ConfigureAwait(false))
        {
            post.Status = previousStatus;
            throw EditingException.Conflict("publish-in-progress", "This card is already being published. Refresh to see its progress.");
        }
    }

    /// <summary>Starting the upload failed before anything was sent: put the card back so it can be tried again.</summary>
    private async Task ReleasePublishClaimAsync(AutomationPost post, AutomationPostStatus previousStatus, Exception ex, CancellationToken ct)
    {
        post.Status = previousStatus;
        post.LastError = ex is EditingException or YouTubePublishException ? ex.Message : "The upload couldn't be started. Try again.";
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        if (ex is not (EditingException or YouTubePublishException))
            logger.LogError(ex, "Starting the YouTube upload of automation post {PostId} failed", post.Id);
    }

    /// <summary>
    /// Continues with the card's queue item from an earlier attempt instead of adding a second one. Null when
    /// there is none worth reusing (never created, removed from the board, failed or cancelled).
    /// </summary>
    private async Task<AutomationPost?> TryResumeQueueItemAsync(
        string userId,
        AutomationPost post,
        AutomationPostStatus previousStatus,
        YouTubeChannelConnection connection,
        bool preserveYouTubeSchedule,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(post.QueueItemId)) return null;

        PublishQueueItemView view;
        try
        {
            view = await publishQueue.GetAsync(userId, post.QueueItemId, ct).ConfigureAwait(false);
        }
        catch (KeyNotFoundException)
        {
            post.QueueItemId = null;
            return null;
        }

        // Only an item for the same channel is the same upload.
        if (!string.Equals(view.ChannelId, connection.ChannelId, StringComparison.Ordinal)) return null;

        switch (view.State)
        {
            case PublishQueueState.Published when !string.IsNullOrWhiteSpace(view.VideoId):
                post.PublishedChannelId = connection.ChannelId;
                post.PublishedChannelTitle = connection.ChannelTitle;
                if (view.YouTubePublishAt is { } liveReleaseAt)
                {
                    post.ScheduledAtUtc = liveReleaseAt;
                    post.Privacy = liveReleaseAt > UtcNow ? "private" : "public";
                }
                await MarkPublishedAsync(post, view.VideoId!, view.VideoUrl ?? $"https://www.youtube.com/watch?v={view.VideoId}",
                    view.FinishedAt, ct).ConfigureAwait(false);
                return post;

            case PublishQueueState.Uploading:
                await ClaimForPublishAsync(post, previousStatus, connection, ct).ConfigureAwait(false);
                return post;

            case PublishQueueState.Waiting or PublishQueueState.Held:
                await ClaimForPublishAsync(post, previousStatus, connection, ct).ConfigureAwait(false);
                try
                {
                    await SyncQueuedItemAsync(userId, post, includeSchedule: preserveYouTubeSchedule, ct).ConfigureAwait(false);
                    await publishQueue.PublishNowAsync(userId, view.Id, ct, preserveYouTubeReleaseSchedule: preserveYouTubeSchedule).ConfigureAwait(false);
                }
                catch (EditingException ex) when (ex.Code == "queue-item-locked")
                {
                    // The board's scheduler started it a moment ago: that is the upload we wanted.
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    await ReleasePublishClaimAsync(post, previousStatus, ex, ct).ConfigureAwait(false);
                    throw;
                }
                return post;

            default:
                // Failed or cancelled: a new item is added (the video isn't on YouTube - that was checked first).
                return null;
        }
    }

    /// <summary>
    /// The app's own record of this render on this channel since the card was made, unless that video was
    /// removed (by "Remove / Move" or in YouTube Studio).
    /// </summary>
    private async Task<YouTubePublication?> FindLivePublicationAsync(AutomationPost post, string jobId, string channelId, CancellationToken ct)
    {
        var removed = post.RemovedVideos.Select(r => r.VideoId).ToHashSet(StringComparer.Ordinal);
        var records = await publications.ListByUserAsync(post.UserId, null, 200, ct).ConfigureAwait(false);
        return records
            .Where(p => string.Equals(p.JobId, jobId, StringComparison.Ordinal)
                && string.Equals(p.ChannelId, channelId, StringComparison.Ordinal)
                && p.PublishedAt >= post.CreatedAtUtc
                && p.Health != YouTubeVideoHealth.Removed
                && !removed.Contains(p.VideoId))
            .OrderByDescending(p => p.PublishedAt)
            .FirstOrDefault();
    }

    private async Task MarkPublishedAsync(AutomationPost post, string videoId, string videoUrl, DateTime? publishedAt, CancellationToken ct)
    {
        post.PublishedVideoId = videoId;
        post.PublishedVideoUrl = videoUrl;
        post.Status = AutomationPostStatus.Published;
        post.PublishedAtUtc = publishedAt ?? UtcNow;
        post.LastError = null;
        post.UpdatedAtUtc = UtcNow;
        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        await TrySyncPublishedPostToEcosystemAsync(post, bearerToken: null, ct).ConfigureAwait(false);
        if (catalogWriter is not null) await catalogWriter.UpsertPublishedPostAsync(post, ct).ConfigureAwait(false);
        await TryAddPublishedVideoToPlaylistAsync(post, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// Adds a just-published video to its rule's playlist (see <see cref="AutomationPlaylistMatcher"/>).
    /// Best effort: a missing playlist, quota or permission problem is logged and never undoes the publish.
    /// </summary>
    private async Task TryAddPublishedVideoToPlaylistAsync(AutomationPost post, CancellationToken ct)
    {
        var videoId = post.PublishedVideoId;
        var channelId = post.PublishedChannelId ?? post.TargetChannelId;
        if (channelVideos is null || string.IsNullOrWhiteSpace(videoId) || string.IsNullOrWhiteSpace(channelId)
            || string.Equals(post.PlaylistVideoId, videoId, StringComparison.Ordinal))
            return;
        try
        {
            var rule = string.IsNullOrWhiteSpace(post.RuleId) ? null : await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
            if (rule is { AutoAddToPlaylist: false }) return;
            var token = await connections.GetAccessTokenAsync(post.UserId, channelId, ct).ConfigureAwait(false);
            var playlists = await channelVideos.ListPlaylistsAsync(token, ct).ConfigureAwait(false);
            var playlistId = AutomationPlaylistMatcher.Pick(rule, post.SourceType, [.. playlists.Select(p => (p.Id, p.Title))]);
            if (playlistId is null) return;

            await channelVideos.AddToPlaylistAsync(token, playlistId, videoId, ct).ConfigureAwait(false);
            post.PlaylistId = playlistId;
            post.PlaylistVideoId = videoId;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            logger.LogInformation("Automation post {PostId}: added video {VideoId} to playlist {PlaylistId}", post.Id, videoId, playlistId);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Automation post {PostId}: adding video {VideoId} to a playlist failed", post.Id, videoId);
        }
    }

    private async Task<AutomationPost> PublishDriveClipAsync(
        string userId, AutomationPost post, YouTubeChannelConnection connection, DateTime? youtubeReleaseAt, CancellationToken ct)
    {
        {
            var handoff = await handoffs.GetAsync(post.AttachedHandoffId!, ct).ConfigureAwait(false)
                ?? throw EditingException.Invalid("video-missing", "Attached Drive clip was not found.");

            if (handoff.DriveFileId is null || handoff.DriveMissing)
                throw EditingException.Invalid("drive-file-missing", "Attached Drive file is missing. Pick another video or generate an AI video.");

            var stagingDir = Path.Combine(dataPaths.Root, StagingFolderName);
            Directory.CreateDirectory(stagingDir);
            var localFile = Path.Combine(stagingDir, $"{post.Id}.mp4");

            var driveTarget = new DriveTarget(userId, handoff.DriveChannelId, handoff.DriveFolderName);
            var driveToken = await driveStore.GetAccessTokenAsync(driveTarget, ct).ConfigureAwait(false);
            await driveClient.DownloadAsync(driveToken, handoff.DriveFileId, _ =>
                Task.FromResult<Stream>(new FileStream(localFile, FileMode.Create, FileAccess.Write, FileShare.None, 81920, FileOptions.Asynchronous)), ct).ConfigureAwait(false);

            var fileSize = new FileInfo(localFile).Length;
            var isYouTubeScheduled = youtubeReleaseAt is { } releaseAt && releaseAt - UtcNow >= PublishQueueRules.MinYouTubeReleaseLead;
            var metaInput = new YouTubeVideoMetadata
            {
                Title = post.Title,
                Description = post.Description,
                Tags = post.Tags,
                CategoryId = post.CategoryId,
                Privacy = isYouTubeScheduled ? "private" : post.Privacy,
                PublishAt = isYouTubeScheduled ? youtubeReleaseAt : null,
                MadeForKids = post.MadeForKids,
                NotifySubscribers = true,
                Language = post.Language
            };
            var validation = YouTubePublishValidator.Validate(
                metaInput,
                new YouTubeVideoFacts(true, true, fileSize, handoff.DurationSeconds ?? 45, null, null),
                UtcNow);
            if (!validation.IsValid || validation.Normalized is null)
                throw EditingException.Invalid(validation.Errors[0].Code, validation.Errors[0].Message);

            var comment = post.PinnedComment;
            if (comment is not null && !YouTubeOAuthClient.AllowsComments(connection.Scopes))
                comment = null;

            var thumbnailJpeg = await BuildThumbnailJpegForLocalVideoAsync(post, localFile, ct).ConfigureAwait(false);
            var uploadStatus = uploadManager.Start(new YouTubeUploadRequest(
                userId,
                handoff.JobId,
                StorageKey: string.Empty,
                SizeBytes: fileSize,
                connection.ChannelId,
                connection.ChannelTitle,
                validation.Normalized,
                ProjectId: handoff.ProjectId,
                FirstComment: comment,
                LocalFilePath: localFile,
                ThumbnailJpeg: thumbnailJpeg));

            // The upload is under way: record it first, so nothing after this can put the card back to be uploaded again.
            post.UploadId = uploadStatus.UploadId;
            post.Status = AutomationPostStatus.Publishing;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, CancellationToken.None).ConfigureAwait(false);

            // Mark the Drive clip Used & archive on Drive best-effort so it's never reused in duplicate!
            try
            {
                await MarkDriveClipUsedAsync(handoff, driveToken, driveTarget, ct).ConfigureAwait(false);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Automation post {PostId}: marking the Drive clip used failed; the upload continues", post.Id);
            }
            return post;
        }
    }

    private async Task<int> PollStoryRunProgressAsync(
        AutomationPost post,
        AutomationWorkspaceConfig settings,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(post.AttachedStoryRunId)) return 0;
        // An Enhanced 3D / Devotional Reel post renders in its own request and saves its own progress; a story run left linked from an
        // earlier attempt must not overwrite that (it would mark the post Failed mid-render).
        if (IsProceduralVisualEngine(post.VisualEngine)) return 0;
        StoryRun run;
        try
        {
            run = await storyRuns.GetAsync(post.UserId, post.AttachedStoryRunId, ct).ConfigureAwait(false);
        }
        catch (KeyNotFoundException)
        {
            post.Status = AutomationPostStatus.Failed;
            post.LastError = "Linked Story Agent run was deleted.";
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return 1;
        }

        if (run.Script is { Cast.Count: > 0 } && post.ProvisionedCharacterNames.Count == 0)
        {
            await EnsureAutomationCastCharactersAsync(post.UserId, post, run.Script, ct).ConfigureAwait(false);
        }

        if (!string.IsNullOrWhiteSpace(run.ProjectId))
            post.AttachedProjectId = run.ProjectId;

        if (run.Status == StoryRunStatus.Completed && string.IsNullOrWhiteSpace(run.RenderJobId) && !string.IsNullOrWhiteSpace(run.ProjectId))
        {
            post.AttachedProjectId = run.ProjectId;
            post.StoryStageSummary = "Editable Project Created";
            post.StoryProgressPercent = 100;
            post.AttachedVideoSourceLabel = "Story Project Ready (Open in Editor)";
            post.Status = AutomationPostStatus.PreparedPreview;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return 1;
        }

        if (run.Status == StoryRunStatus.Completed && !string.IsNullOrWhiteSpace(run.RenderJobId))
        {
            post.AttachedRenderJobId = run.RenderJobId;
            var durationNote = run.Script is { Scenes.Count: > 0 } ? $", {run.Script.Scenes.Count} scenes" : string.Empty;
            post.AttachedVideoSourceLabel = $"AI Story Studio (Ready{durationNote})";
            post.StoryStageSummary = "Completed & Ready for Preview";
            post.StoryProgressPercent = 100;
            post.Status = AutomationPostStatus.VideoReadyForReview;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;

            var rule = await repository.GetRuleAsync(post.RuleId, ct).ConfigureAwait(false);
            EcosystemSignalsSnapshot? verifySignals = null;
            if (post.SourceType is AutomationSourceType.AajKaItihaas
                or AutomationSourceType.HinduPanchang
                or AutomationSourceType.HinduFestival)
            {
                try { verifySignals = await FetchSignalsForPostAsync(post, rule, settings, ct).ConfigureAwait(false); }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogDebug(ex, "Live verification skipped after StoryRun completed for post {PostId}", post.Id);
                }
            }
            ApplyPostVerification(post, verifySignals);
            if (rule?.Mode == AutomationPostMode.FullAutopilot
                && !string.Equals(post.VerificationStatus, AutomationFactVerifier.StatusMismatch, StringComparison.OrdinalIgnoreCase)
                && settings.GlobalAutopilotEnabled
                && !string.IsNullOrWhiteSpace(post.TargetChannelId))
            {
                post.Status = AutomationPostStatus.Approved;
            }
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return 1;
        }

        if (run.Status is StoryRunStatus.Failed or StoryRunStatus.Cancelled)
        {
            post.StoryStageSummary = run.Status == StoryRunStatus.Cancelled ? "Cancelled" : "Failed";
            post.Status = AutomationPostStatus.Failed;
            post.LastError = run.ErrorMessage ?? "AI video generation did not complete.";
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return 1;
        }

        if (run.Status == StoryRunStatus.ScriptReady)
        {
            var scenesCount = run.Script?.Scenes.Count ?? 0;
            var clipsCount = run.Script?.Scenes.Count(s => s.HasAttachedClip) ?? 0;
            var nextSummary = $"Draft ({scenesCount} scenes, {clipsCount} clips)";
            var nextLabel = $"Story Draft ({clipsCount}/{scenesCount} clips)";
            if (!string.Equals(post.StoryStageSummary, nextSummary, StringComparison.Ordinal)
                || !string.Equals(post.AttachedVideoSourceLabel, nextLabel, StringComparison.Ordinal)
                || post.Status == AutomationPostStatus.GeneratingVideo)
            {
                post.Status = AutomationPostStatus.PreparedPreview;
                post.StoryProgressPercent = 25;
                post.StoryStageSummary = nextSummary;
                post.AttachedVideoSourceLabel = nextLabel;
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return 1;
            }
            return 0;
        }

        var (summary, percent) = SummarizeStoryRunProgress(run);
        if (run.Status == StoryRunStatus.AwaitingScript)
        {
            // A template run, or an AI run whose text model was unreachable: the Story Agent has the full script prompt
            // ready and is waiting for a pasted reply. Say so rather than showing a stalled percentage.
            summary = run.Research is null ? "Preparing script template" : "Waiting for your pasted script";
        }
        else if (run.Status == StoryRunStatus.AwaitingReview)
        {
            // The card shows a "Review" button for this summary; the check itself happens in the Story Studio.
            summary = run.Review switch
            {
                StoryStageIds.Narration => $"{ReviewSummaryPrefix}the voices",
                StoryStageIds.Music => $"{ReviewSummaryPrefix}the music",
                StoryStageIds.Render => $"{ReviewSummaryPrefix}the finished video",
                _ => $"{ReviewSummaryPrefix}this step"
            };
        }
        if (!string.Equals(post.StoryStageSummary, summary, StringComparison.Ordinal)
            || post.StoryProgressPercent != percent)
        {
            post.StoryStageSummary = summary;
            post.StoryProgressPercent = percent;
            post.AttachedVideoSourceLabel = $"AI Story Studio ({percent}% • {summary})";
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            return 1;
        }

        return 0;
    }

    private async Task<int> PollPublishProgressAsync(AutomationPost post, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(post.QueueItemId) && string.IsNullOrWhiteSpace(post.UploadId))
        {
            // Claimed, but the server stopped before the upload was handed over: nothing is tracking it.
            if (post.UpdatedAtUtc < UtcNow - TimeSpan.FromMinutes(15))
            {
                post.Status = AutomationPostStatus.Failed;
                post.LastError = "Publishing was interrupted before the upload started. Check YouTube Studio, then publish again.";
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return 1;
            }
            return 0;
        }

        if (!string.IsNullOrWhiteSpace(post.QueueItemId))
        {
            PublishQueueItemView view;
            try
            {
                view = await publishQueue.GetAsync(post.UserId, post.QueueItemId, ct).ConfigureAwait(false);
            }
            catch (KeyNotFoundException)
            {
                post.Status = AutomationPostStatus.Failed;
                post.QueueItemId = null;
                post.LastError = "The upload was removed from the publishing board. Check YouTube Studio, then publish again.";
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return 1;
            }
            if (view.State == PublishQueueState.Published)
            {
                post.PublishedVideoId = view.VideoId;
                post.PublishedVideoUrl = view.VideoUrl;
                post.Status = AutomationPostStatus.Published;
                post.PublishedAtUtc = view.FinishedAt ?? UtcNow;
                if (view.YouTubePublishAt is { } releaseAt)
                {
                    post.ScheduledAtUtc = releaseAt;
                    post.Privacy = releaseAt > UtcNow ? "private" : "public";
                }
                else
                {
                    post.Privacy = view.Privacy;
                }
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                await TrySyncPublishedPostToEcosystemAsync(post, bearerToken: null, ct).ConfigureAwait(false);
                if (catalogWriter is not null) await catalogWriter.UpsertPublishedPostAsync(post, ct).ConfigureAwait(false);
                await TryAddPublishedVideoToPlaylistAsync(post, ct).ConfigureAwait(false);
                return 1;
            }
            if (view.State is PublishQueueState.Failed or PublishQueueState.Cancelled)
            {
                post.Status = AutomationPostStatus.Failed;
                post.LastError = view.Error ?? "Publish queue upload failed.";
                post.UpdatedAtUtc = UtcNow;
                await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                return 1;
            }
            return 0;
        }

        if (!string.IsNullOrWhiteSpace(post.UploadId))
        {
            var status = uploadManager.Get(post.UserId, post.UploadId);
            if (status is not null)
            {
                if (status.State == YouTubeUploadState.Completed)
                {
                    post.PublishedVideoId = status.VideoId;
                    post.PublishedVideoUrl = status.VideoUrl;
                    post.Status = AutomationPostStatus.Published;
                    post.PublishedAtUtc = status.CompletedAt ?? UtcNow;
                    post.UpdatedAtUtc = UtcNow;
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    await TrySyncPublishedPostToEcosystemAsync(post, bearerToken: null, ct).ConfigureAwait(false);
                    if (catalogWriter is not null) await catalogWriter.UpsertPublishedPostAsync(post, ct).ConfigureAwait(false);
                    await TryAddPublishedVideoToPlaylistAsync(post, ct).ConfigureAwait(false);
                    return 1;
                }
                if (status.State is YouTubeUploadState.Failed or YouTubeUploadState.Cancelled)
                {
                    post.Status = AutomationPostStatus.Failed;
                    post.LastError = status.Error ?? "YouTube upload failed.";
                    post.UpdatedAtUtc = UtcNow;
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    return 1;
                }
                return 0;
            }

            // UploadManager drops aged completed entries after a few hours; check persisted publications.
            if (!string.IsNullOrWhiteSpace(post.AttachedHandoffId)
                && await handoffs.GetAsync(post.AttachedHandoffId, ct).ConfigureAwait(false) is { } h)
            {
                var recs = await publications.ListByUserAsync(post.UserId, null, 200, ct).ConfigureAwait(false);
                var found = recs.FirstOrDefault(p => string.Equals(p.JobId, h.JobId, StringComparison.Ordinal) && p.PublishedAt >= post.CreatedAtUtc);
                if (found is not null)
                {
                    post.PublishedVideoId = found.VideoId;
                    post.PublishedVideoUrl = $"https://www.youtube.com/watch?v={found.VideoId}";
                    post.Status = AutomationPostStatus.Published;
                    post.PublishedAtUtc = found.PublishedAt;
                    post.UpdatedAtUtc = UtcNow;
                    await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
                    await TrySyncPublishedPostToEcosystemAsync(post, bearerToken: null, ct).ConfigureAwait(false);
                    if (catalogWriter is not null) await catalogWriter.UpsertPublishedPostAsync(post, ct).ConfigureAwait(false);
                    await TryAddPublishedVideoToPlaylistAsync(post, ct).ConfigureAwait(false);
                    return 1;
                }
            }
        }

        return 0;
    }

    private async Task<bool> ObjectExistsAsync(string key, CancellationToken ct)
    {
        await using var stream = await objectStore.OpenAsync(key, ct).ConfigureAwait(false);
        return stream is not null;
    }

    private static (string Summary, int Percent) SummarizeStoryRunProgress(StoryRun run)
    {
        if (run.Stages.Count == 0)
            return ("Queued", 4);

        var active = run.Stages.FirstOrDefault(s => s.Status == StoryStageStatus.Running);
        var doneCount = run.Stages.Count(s => s.Status is StoryStageStatus.Completed or StoryStageStatus.Skipped);
        var stageFrac = active is not null ? active.Progress / 100.0 : 0.0;
        var percent = Math.Clamp((int)Math.Round(((doneCount + stageFrac) / run.Stages.Count) * 100.0), 4, 98);

        if (active is not null)
        {
            var stageLabel = active.Id switch
            {
                StoryStageIds.Research => "Research",
                StoryStageIds.Script => "Writing Script & Cast",
                StoryStageIds.Visuals => "Generating Scene Pictures",
                StoryStageIds.Narration => "Synthesizing Character Voices",
                StoryStageIds.Music => "Composing Background Score",
                StoryStageIds.Assemble => "Building Studio Project",
                StoryStageIds.Render => "Rendering Final MP4",
                StoryStageIds.Kit => "Finalizing YouTube Kit",
                _ => active.Id
            };
            var detail = string.IsNullOrWhiteSpace(active.Message) ? stageLabel : $"{stageLabel}: {active.Message}";
            return (detail, percent);
        }

        var next = run.Stages.FirstOrDefault(s => s.Status == StoryStageStatus.Pending);
        return next is not null ? ($"Preparing {next.Id}", percent) : ("In Progress", percent);
    }
}
