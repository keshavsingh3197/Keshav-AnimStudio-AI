using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Effects;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.LiveStreams;
using AnimStudio.Domain.MachineLearning;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Scenes;
using AnimStudio.Domain.System;
using AnimStudio.Domain.Stories;
using AnimStudio.Domain.Voices;
using KeshavSingh.Mongo.NoSql;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using MongoDB.Bson;
using MongoDB.Driver;

namespace AnimStudio.Infrastructure.Persistence;

/// <summary>
/// Creates the indexes the query patterns depend on. Index creation is idempotent, so
/// this runs safely on every start.
/// </summary>
public sealed class MongoIndexInitializer(
    MongoDbService mongo,
    ILogger<MongoIndexInitializer> logger) : IHostedService
{
    public async Task StartAsync(CancellationToken ct)
    {
        try
        {
            // Projects are always queried per owner newest first; index prevents full-collection scans & sorts.
            var projectsCol = mongo.GetCollection<AnimStudio.Domain.Projects.Project>(MongoCollections.Projects);
            await projectsCol.Indexes.CreateOneAsync(
                new CreateIndexModel<AnimStudio.Domain.Projects.Project>(Builders<AnimStudio.Domain.Projects.Project>.IndexKeys
                    .Ascending(p => p.UserId)
                    .Descending(p => p.UpdatedAt)), cancellationToken: ct).ConfigureAwait(false);

            // The claim query filters on status + lease and sorts by age; Shorts/library list across
            // a user's projects newest first or filter active renders.
            var jobs = mongo.GetCollection<RenderJob>(MongoCollections.RenderJobs);
            await jobs.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.Status)
                    .Ascending(j => j.LeaseExpiresAt)
                    .Ascending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.ProjectId)
                    .Descending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.ProjectId)
                    .Ascending(j => j.Status)
                    .Descending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.UserId)
                    .Descending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.UserId)
                    .Ascending(j => j.Status)
                    .Descending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(Builders<RenderJob>.IndexKeys
                    .Ascending(j => j.UserId)
                    .Ascending(j => j.TopicId)
                    .Descending(j => j.CreatedAt)),
                new CreateIndexModel<RenderJob>(
                    Builders<RenderJob>.IndexKeys
                        .Ascending(j => j.UserId)
                        .Descending(j => j.CreatedAt),
                    new CreateIndexOptions<RenderJob>
                    {
                        Name = "userId_topic_createdAt_partial",
                        PartialFilterExpression = Builders<RenderJob>.Filter.Gt(j => j.TopicId, string.Empty),
                    }),
                new CreateIndexModel<RenderJob>(
                    Builders<RenderJob>.IndexKeys
                        .Ascending(j => j.UserId)
                        .Descending(j => j.CreatedAt),
                    new CreateIndexOptions<RenderJob>
                    {
                        Name = "userId_batch_createdAt_partial",
                        PartialFilterExpression = Builders<RenderJob>.Filter.Type(j => j.Batch!, BsonType.Document),
                    })
            ], ct).ConfigureAwait(false);

            var kit = mongo.GetCollection<AnimStudio.Domain.Kit.KitItem>(MongoCollections.KitItems);
            await kit.Indexes.CreateOneAsync(new CreateIndexModel<AnimStudio.Domain.Kit.KitItem>(
                Builders<AnimStudio.Domain.Kit.KitItem>.IndexKeys.Ascending(i => i.ProjectId)), cancellationToken: ct).ConfigureAwait(false);

            // Assets are listed per project newest first (stock pools & media library) and
            // filtered by usability/kind when counting Shorts stock pools across projects.
            var assets = mongo.GetCollection<AnimStudio.Domain.Assets.Asset>(MongoCollections.Assets);
            await assets.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AnimStudio.Domain.Assets.Asset>(Builders<AnimStudio.Domain.Assets.Asset>.IndexKeys
                    .Ascending(a => a.ProjectId)
                    .Descending(a => a.CreatedAt)),
                new CreateIndexModel<AnimStudio.Domain.Assets.Asset>(Builders<AnimStudio.Domain.Assets.Asset>.IndexKeys
                    .Ascending(a => a.ProjectId)
                    .Ascending(a => a.UsageScope)
                    .Ascending(a => a.ReviewStatus)
                    .Ascending(a => a.Kind))
            ], ct).ConfigureAwait(false);

            // Scenes are always listed by project in order.
            var scenes = mongo.GetCollection<Scene>(MongoCollections.Scenes);
            await scenes.Indexes.CreateOneAsync(
                new CreateIndexModel<Scene>(Builders<Scene>.IndexKeys
                    .Ascending(s => s.ProjectId)
                    .Ascending(s => s.OrderKey)), cancellationToken: ct).ConfigureAwait(false);

            // Every AI call checks the quota, which counts by provider within a day range,
            // and the admin dashboard reads the same rows by day.
            var aiUsage = mongo.GetCollection<AiUsageRecord>(MongoCollections.AiUsage);
            await aiUsage.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AiUsageRecord>(Builders<AiUsageRecord>.IndexKeys
                    .Ascending(r => r.ProviderId)
                    .Ascending(r => r.DayBucket)
                    .Ascending(r => r.Outcome)),
                new CreateIndexModel<AiUsageRecord>(Builders<AiUsageRecord>.IndexKeys
                    .Ascending(r => r.DayBucket))
            ], ct).ConfigureAwait(false);

            // Key pool entries are listed by vendor priority and checked by SHA-256 fingerprint.
            var aiApiKeys = mongo.GetCollection<AiApiKeyEntry>(MongoCollections.AiApiKeys);
            await aiApiKeys.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AiApiKeyEntry>(Builders<AiApiKeyEntry>.IndexKeys
                    .Ascending(k => k.Vendor)
                    .Ascending(k => k.Priority)
                    .Ascending(k => k.CreatedAtUtc)),
                new CreateIndexModel<AiApiKeyEntry>(Builders<AiApiKeyEntry>.IndexKeys
                    .Ascending(k => k.Vendor)
                    .Ascending(k => k.Fingerprint))
            ], ct).ConfigureAwait(false);

            // Templates are append-only, so every read is "the highest version of this key".
            var prompts = mongo.GetCollection<PromptTemplate>(MongoCollections.PromptTemplates);
            await prompts.Indexes.CreateOneAsync(
                new CreateIndexModel<PromptTemplate>(Builders<PromptTemplate>.IndexKeys
                    .Ascending(t => t.TemplateKey)
                    .Descending(t => t.Version)), cancellationToken: ct).ConfigureAwait(false);

            // The audit trail is only ever read newest-first.
            var auditEntries = mongo.GetCollection<AdminAuditEntry>(MongoCollections.AdminAudit);
            await auditEntries.Indexes.CreateOneAsync(
                new CreateIndexModel<AdminAuditEntry>(Builders<AdminAuditEntry>.IndexKeys
                    .Descending(e => e.AtUtc)), cancellationToken: ct).ConfigureAwait(false);

            // Connected channels are only ever listed for one user.
            var youTube = mongo.GetCollection<YouTubeChannelConnection>(MongoCollections.YouTubeConnections);
            await youTube.Indexes.CreateOneAsync(
                new CreateIndexModel<YouTubeChannelConnection>(Builders<YouTubeChannelConnection>.IndexKeys
                    .Ascending(c => c.UserId)), cancellationToken: ct).ConfigureAwait(false);

            // Published videos are listed per owner (and project) newest first; the health
            // sweep looks for the least recently checked.
            var publications = mongo.GetCollection<YouTubePublication>(MongoCollections.YouTubePublications);
            await publications.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<YouTubePublication>(Builders<YouTubePublication>.IndexKeys
                    .Ascending(p => p.UserId).Descending(p => p.PublishedAt)),
                new CreateIndexModel<YouTubePublication>(Builders<YouTubePublication>.IndexKeys
                    .Ascending(p => p.UserId).Ascending(p => p.ProjectId).Descending(p => p.PublishedAt)),
                new CreateIndexModel<YouTubePublication>(Builders<YouTubePublication>.IndexKeys
                    .Ascending(p => p.UserId).Ascending(p => p.VideoId)),
                new CreateIndexModel<YouTubePublication>(Builders<YouTubePublication>.IndexKeys
                    .Ascending(p => p.LastCheckedAt).Descending(p => p.PublishedAt)),
            ], ct).ConfigureAwait(false);

            // Phone handoffs are listed per owner (and optionally render) newest first; the matcher looks
            // for every one still waiting, oldest first.
            var handoffs = mongo.GetCollection<PhoneHandoff>(MongoCollections.PhoneHandoffs);
            await handoffs.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<PhoneHandoff>(Builders<PhoneHandoff>.IndexKeys
                    .Ascending(h => h.UserId).Descending(h => h.CreatedAt)),
                new CreateIndexModel<PhoneHandoff>(Builders<PhoneHandoff>.IndexKeys
                    .Ascending(h => h.UserId).Ascending(h => h.State).Descending(h => h.CreatedAt)),
                new CreateIndexModel<PhoneHandoff>(Builders<PhoneHandoff>.IndexKeys
                    .Ascending(h => h.UserId).Ascending(h => h.JobId).Descending(h => h.CreatedAt)),
                new CreateIndexModel<PhoneHandoff>(Builders<PhoneHandoff>.IndexKeys
                    .Ascending(h => h.State).Ascending(h => h.CreatedAt)),
            ], ct).ConfigureAwait(false);

            // The publishing board lists an owner's items newest first; the scheduler looks for
            // waiting items by due time.
            var queue = mongo.GetCollection<PublishQueueItem>(MongoCollections.PublishQueue);
            await queue.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<PublishQueueItem>(Builders<PublishQueueItem>.IndexKeys
                    .Ascending(i => i.UserId).Descending(i => i.CreatedAt)),
                new CreateIndexModel<PublishQueueItem>(Builders<PublishQueueItem>.IndexKeys
                    .Ascending(i => i.State).Ascending(i => i.DueAt)),
            ], ct).ConfigureAwait(false);

            // A user's Drives (personal and per channel) are listed together.
            var drives = mongo.GetCollection<GoogleDriveConnection>(MongoCollections.GoogleDriveConnections);
            await drives.Indexes.CreateOneAsync(
                new CreateIndexModel<GoogleDriveConnection>(Builders<GoogleDriveConnection>.IndexKeys
                    .Ascending(d => d.UserId)), cancellationToken: ct).ConfigureAwait(false);

            // Cloud GPU sessions: the newest first, and the open one.
            var gpuSessions = mongo.GetCollection<AnimStudio.Domain.CloudGpu.CloudGpuSession>(MongoCollections.CloudGpuSessions);
            await gpuSessions.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AnimStudio.Domain.CloudGpu.CloudGpuSession>(Builders<AnimStudio.Domain.CloudGpu.CloudGpuSession>.IndexKeys
                    .Descending(s => s.StartedAt)),
                new CreateIndexModel<AnimStudio.Domain.CloudGpu.CloudGpuSession>(Builders<AnimStudio.Domain.CloudGpu.CloudGpuSession>.IndexKeys
                    .Ascending(s => s.StoppedAt)),
            ], ct).ConfigureAwait(false);

            var voiceProfiles = mongo.GetCollection<VoiceProfile>(MongoCollections.VoiceProfiles);
            await voiceProfiles.Indexes.CreateOneAsync(
                new CreateIndexModel<VoiceProfile>(Builders<VoiceProfile>.IndexKeys
                    .Ascending(v => v.UserId)), cancellationToken: ct).ConfigureAwait(false);

            // A person's recent runs, and the working runs a restarted worker resumes.
            var storyRuns = mongo.GetCollection<StoryRun>(MongoCollections.StoryRuns);
            await storyRuns.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<StoryRun>(Builders<StoryRun>.IndexKeys
                    .Ascending(r => r.UserId).Descending(r => r.UpdatedAtUtc)),
                new CreateIndexModel<StoryRun>(Builders<StoryRun>.IndexKeys
                    .Ascending(r => r.Status).Ascending(r => r.UpdatedAtUtc))
            ], ct).ConfigureAwait(false);

            // A person's analysis of one channel.
            var analyses = mongo.GetCollection<YouTubeChannelAnalysis>(MongoCollections.YouTubeChannelAnalyses);
            await analyses.Indexes.CreateOneAsync(
                new CreateIndexModel<YouTubeChannelAnalysis>(Builders<YouTubeChannelAnalysis>.IndexKeys
                    .Ascending(a => a.UserId).Ascending(a => a.ChannelId)), cancellationToken: ct).ConfigureAwait(false);

            // Saved YouTube details: the same input exactly, and a person's recent ones in a language to compare.
            var savedSuggestions = mongo.GetCollection<YouTubeSavedSuggestion>(MongoCollections.YouTubeSavedSuggestions);
            await savedSuggestions.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<YouTubeSavedSuggestion>(Builders<YouTubeSavedSuggestion>.IndexKeys
                    .Ascending(s => s.UserId).Ascending(s => s.Fingerprint)),
                new CreateIndexModel<YouTubeSavedSuggestion>(Builders<YouTubeSavedSuggestion>.IndexKeys
                    .Ascending(s => s.UserId).Ascending(s => s.Language).Descending(s => s.CreatedAtUtc))
            ], ct).ConfigureAwait(false);

            // Live 2D movie script versions: one movie's versions newest first, and a person's newest across movies.
            var movieScripts = mongo.GetCollection<MovieScriptVersion>(MongoCollections.MovieScriptVersions);
            await movieScripts.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<MovieScriptVersion>(Builders<MovieScriptVersion>.IndexKeys
                    .Ascending(v => v.UserId).Ascending(v => v.MovieId).Descending(v => v.CreatedAtUtc)),
                new CreateIndexModel<MovieScriptVersion>(Builders<MovieScriptVersion>.IndexKeys
                    .Ascending(v => v.UserId).Descending(v => v.CreatedAtUtc))
            ], ct).ConfigureAwait(false);

            // A person's saved Go Live setups.
            var liveStreamPresets = mongo.GetCollection<LiveStreamPreset>(MongoCollections.LiveStreamPresets);
            await liveStreamPresets.Indexes.CreateOneAsync(
                new CreateIndexModel<LiveStreamPreset>(Builders<LiveStreamPreset>.IndexKeys
                    .Ascending(p => p.UserId)), cancellationToken: ct).ConfigureAwait(false);

            var liveStreamHistory = mongo.GetCollection<LiveStreamHistoryEntry>(MongoCollections.LiveStreamHistory);
            await liveStreamHistory.Indexes.CreateOneAsync(
                new CreateIndexModel<LiveStreamHistoryEntry>(Builders<LiveStreamHistoryEntry>.IndexKeys
                    .Ascending(e => e.UserId).Descending(e => e.CreatedAtUtc)), cancellationToken: ct).ConfigureAwait(false);

            // The calendar lists one owner's posts by date and one topic's posts for planning;
            // the sync walks a date window across everyone.
            var contentTopics = mongo.GetCollection<ContentTopic>(MongoCollections.ContentTopics);
            await contentTopics.Indexes.CreateOneAsync(
                new CreateIndexModel<ContentTopic>(Builders<ContentTopic>.IndexKeys
                    .Ascending(t => t.UserId).Ascending(t => t.Name)), cancellationToken: ct).ConfigureAwait(false);

            var contentItems = mongo.GetCollection<ContentPlanItem>(MongoCollections.ContentPlanItems);
            await contentItems.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<ContentPlanItem>(Builders<ContentPlanItem>.IndexKeys
                    .Ascending(i => i.UserId).Ascending(i => i.PublishAt)),
                new CreateIndexModel<ContentPlanItem>(Builders<ContentPlanItem>.IndexKeys
                    .Ascending(i => i.TopicId).Descending(i => i.PublishAt)),
                new CreateIndexModel<ContentPlanItem>(Builders<ContentPlanItem>.IndexKeys
                    .Ascending(i => i.PublishAt)),
                new CreateIndexModel<ContentPlanItem>(Builders<ContentPlanItem>.IndexKeys
                    .Ascending(i => i.UserId).Ascending(i => i.VideoId)),
            ], ct).ConfigureAwait(false);

            var contentLinks = mongo.GetCollection<ContentSourceLink>(MongoCollections.ContentSourceLinks);
            await contentLinks.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<ContentSourceLink>(Builders<ContentSourceLink>.IndexKeys
                    .Ascending(l => l.UserId).Ascending(l => l.UrlHash)),
                new CreateIndexModel<ContentSourceLink>(Builders<ContentSourceLink>.IndexKeys
                    .Ascending(l => l.UserId).Ascending(l => l.TopicId).Descending(l => l.LastCapturedAt)),
            ], ct).ConfigureAwait(false);

            // The effects library lists one owner's files newest first, and finds a project
            // file already saved to it.
            var effectClips = mongo.GetCollection<EffectClip>(MongoCollections.EffectClips);
            await effectClips.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<EffectClip>(Builders<EffectClip>.IndexKeys
                    .Ascending(e => e.UserId).Descending(e => e.CreatedAt)),
                new CreateIndexModel<EffectClip>(Builders<EffectClip>.IndexKeys
                    .Ascending(e => e.UserId).Ascending(e => e.SourceAssetId)),
            ], ct).ConfigureAwait(false);

                        // Migration / Seeder for Static Hub Data
            var hubConfig = mongo.GetCollection<HubConfig>(MongoCollections.HubConfig);
            var existingConfig = await hubConfig.Find(x => x.Id == "default").FirstOrDefaultAsync(ct).ConfigureAwait(false);
            if (existingConfig == null)
            {
                await hubConfig.InsertOneAsync(new HubConfig
                {
                    Id = "default",
                    StorageUsedGb = 14.2,
                    StorageTotalGb = 50.0,
                    Presets = [
                        new() { Label = "9:16 Shorts / Reels", Width = 1080, Height = 1920 },
                        new() { Label = "16:9 Landscape", Width = 1920, Height = 1080 },
                        new() { Label = "1:1 Square", Width = 1080, Height = 1080 },
                        new() { Label = "4:5 Social Portrait", Width = 1080, Height = 1350 }
                    ],
                    Templates = [
                        new() { Id = "Talking Head", Name = "Subtitled Talking Head", WireframeClass = "talking-head", Tags = ["Viral", "Caption-Ready"] },
                        new() { Id = "Cinematic Intro", Name = "Cinematic Intro", WireframeClass = "cinematic", Tags = ["Motion", "Epic"] },
                        new() { Id = "Split Screen", Name = "Split Screen (Duo)", WireframeClass = "split-screen", Tags = ["Reaction", "Podcast"] }
                    ],
                    QuickStarts = [
                        new() { Id = "captions", Icon = "💬", Label = "Auto-Captions", Tooltip = "Start with Auto-Captions" },
                        new() { Id = "text2video", Icon = "✨", Label = "Text-to-Video", Tooltip = "Start with AI Video Prompt" },
                        new() { Id = "screenrec", Icon = "⏺️", Label = "Screen Record", Tooltip = "Start Screen Recording" }
                    ]
                }, cancellationToken: ct).ConfigureAwait(false);
                logger.LogInformation("Seeded static HubConfig to database.");
            }

            var autoRules = mongo.GetCollection<AutomationRule>(MongoCollections.AutomationRules);
            await autoRules.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AutomationRule>(Builders<AutomationRule>.IndexKeys
                    .Ascending(r => r.UserId).Ascending(r => r.SortOrder)),
                new CreateIndexModel<AutomationRule>(Builders<AutomationRule>.IndexKeys
                    .Ascending(r => r.Enabled).Ascending(r => r.SortOrder)),
            ], ct).ConfigureAwait(false);

            var autoPosts = mongo.GetCollection<AutomationPost>(MongoCollections.AutomationPosts);
            await autoPosts.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<AutomationPost>(Builders<AutomationPost>.IndexKeys
                    .Ascending(p => p.UserId).Descending(p => p.DateKey).Descending(p => p.CreatedAtUtc)),
                new CreateIndexModel<AutomationPost>(Builders<AutomationPost>.IndexKeys
                    .Ascending(p => p.UserId).Ascending(p => p.Fingerprint)),
                new CreateIndexModel<AutomationPost>(Builders<AutomationPost>.IndexKeys
                    .Ascending(p => p.Status).Ascending(p => p.UpdatedAtUtc)),
            ], ct).ConfigureAwait(false);

            var mlFeedback = mongo.GetCollection<MlFeedbackSample>(MongoCollections.MlFeedback);
            await mlFeedback.Indexes.CreateOneAsync(
                new CreateIndexModel<MlFeedbackSample>(Builders<MlFeedbackSample>.IndexKeys
                    .Ascending(f => f.UserId).Ascending(f => f.ModelKey).Descending(f => f.CreatedAtUtc)),
                cancellationToken: ct).ConfigureAwait(false);

            var mlSnapshots = mongo.GetCollection<MlTrainingSnapshot>(MongoCollections.MlSnapshots);
            await mlSnapshots.Indexes.CreateOneAsync(
                new CreateIndexModel<MlTrainingSnapshot>(Builders<MlTrainingSnapshot>.IndexKeys
                    .Ascending(s => s.UserId).Descending(s => s.TrainedAtUtc)),
                cancellationToken: ct).ConfigureAwait(false);

            // A person's style profile of one studied channel, and their list by recency.
            var channelStyles = mongo.GetCollection<ChannelStyleProfile>(MongoCollections.ChannelStyleProfiles);
            await channelStyles.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<ChannelStyleProfile>(Builders<ChannelStyleProfile>.IndexKeys
                    .Ascending(p => p.UserId).Ascending(p => p.ChannelId)),
                new CreateIndexModel<ChannelStyleProfile>(Builders<ChannelStyleProfile>.IndexKeys
                    .Ascending(p => p.UserId).Descending(p => p.UpdatedAtUtc))
            ], ct).ConfigureAwait(false);

            var videoBreakdowns = mongo.GetCollection<AnimStudio.Domain.VideoCartoon.VideoBreakdownCacheEntry>(MongoCollections.VideoBreakdowns);
            await videoBreakdowns.Indexes.CreateOneAsync(
                new CreateIndexModel<AnimStudio.Domain.VideoCartoon.VideoBreakdownCacheEntry>(
                    Builders<AnimStudio.Domain.VideoCartoon.VideoBreakdownCacheEntry>.IndexKeys
                        .Ascending(e => e.UserId).Ascending(e => e.VideoHash),
                    new CreateIndexOptions { Unique = true }),
                cancellationToken: ct).ConfigureAwait(false);

            var remakeJobs = mongo.GetCollection<RemakeDeliveryJob>(MongoCollections.RemakeDeliveryJobs);
            await remakeJobs.Indexes.CreateManyAsync(
            [
                new CreateIndexModel<RemakeDeliveryJob>(Builders<RemakeDeliveryJob>.IndexKeys
                    .Ascending(j => j.UserId).Descending(j => j.CreatedAtUtc)),
                new CreateIndexModel<RemakeDeliveryJob>(Builders<RemakeDeliveryJob>.IndexKeys
                    .Ascending(j => j.Status).Ascending(j => j.CreatedAtUtc))
            ], ct).ConfigureAwait(false);

            logger.LogInformation("Mongo indexes verified.");
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            // A database that is unreachable at startup must not stop the app from booting;
            // the failure will surface on the first request instead, with a clearer message.
            logger.LogWarning(ex, "Could not verify Mongo indexes at startup.");
        }
    }

    public Task StopAsync(CancellationToken ct) => Task.CompletedTask;
}
