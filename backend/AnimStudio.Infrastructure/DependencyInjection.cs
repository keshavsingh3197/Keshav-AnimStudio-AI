using AnimStudio.Infrastructure.Voices;
using AnimStudio.Application.Voices;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Abstractions.Diagnostics;
using AnimStudio.Application.Abstractions.Transcripts;
using AnimStudio.Application.Abstractions.Workbooks;
using AnimStudio.Application.Abstractions.Music;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.Admin;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Assets;
using AnimStudio.Application.Characters;
using AnimStudio.Application.Clips;
using AnimStudio.Application.Effects;
using AnimStudio.Application.Ingest;
using AnimStudio.Application.Options;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Projects;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.Scenes;
using AnimStudio.Application.Scripts;
using AnimStudio.Application.Security;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Application.StoryAgent.Stages;
using AnimStudio.Application.Transcripts;
using AnimStudio.Application.Transcripts.Parsing;
using AnimStudio.Application.Workbooks;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Transcripts;
using AnimStudio.Infrastructure.Ai;
using AnimStudio.Infrastructure.Ai.Providers;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Ffmpeg.Graph;
using AnimStudio.Infrastructure.Ingest;
using AnimStudio.Infrastructure.Jobs;
using AnimStudio.Infrastructure.LiveStreams;
using AnimStudio.Infrastructure.Persistence;
using AnimStudio.Infrastructure.Planning;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Releases;
using AnimStudio.Infrastructure.Settings;
using Microsoft.Extensions.DependencyInjection.Extensions;
using AnimStudio.Infrastructure.Storage;
using AnimStudio.Infrastructure.StoryAgent;
using AnimStudio.Infrastructure.Subtitles;
using AnimStudio.Infrastructure.Diagnostics;
using AnimStudio.Infrastructure.Media;
using AnimStudio.Infrastructure.Music;
using AnimStudio.Infrastructure.Workbooks;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using KeshavSingh.Mongo.NoSql;
using KeshavSingh.Security;
using KeshavSingh.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

// Both the Application port and KeshavSingh.Storage declare an IObjectStore.
using AppObjectStore = AnimStudio.Application.Abstractions.Storage.IObjectStore;

namespace AnimStudio.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddAnimStudioInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment = false)
    {
        // --- options
        services.Configure<FfmpegOptions>(configuration.GetSection(FfmpegOptions.Section));
        services.Configure<RenderOptions>(configuration.GetSection(RenderOptions.Section));
        services.Configure<IngestOptions>(configuration.GetSection(IngestOptions.Section));
        services.Configure<AnimStudio.Application.Shorts.ShortsOptions>(configuration.GetSection(AnimStudio.Application.Shorts.ShortsOptions.Section));
        services.Configure<LiveStreamOptions>(configuration.GetSection(LiveStreamOptions.Section));
        services.Configure<SegmentationOptions>(configuration.GetSection("Segmentation"));
        services.Configure<ParsingOptions>(configuration.GetSection("Parsing"));
        services.Configure<AiOptions>(configuration.GetSection(AiOptions.Section));
        services.Configure<VoiceConversionOptions>(configuration.GetSection(VoiceConversionOptions.Section));

        // Settings changed from the admin console (the WebSettings table) reach these options
        // without a restart: IOptions<T> answers with the monitor's current value. Program.cs
        // attaches the source to configuration; the fallback here only keeps DI resolvable.
        services.TryAddSingleton(new WebSettingsConfigurationSource());
        services.AddSingleton<WebSettingsRuntime>();
        services.AddScoped<WebSettingsService>();
        services.AddSingleton<IOptions<FfmpegOptions>, LiveOptions<FfmpegOptions>>();
        services.AddSingleton<IOptions<RenderOptions>, LiveOptions<RenderOptions>>();
        services.AddSingleton<IOptions<IngestOptions>, LiveOptions<IngestOptions>>();
        services.AddSingleton<IOptions<LiveStreamOptions>, LiveOptions<LiveStreamOptions>>();
        services.AddSingleton<IOptions<SegmentationOptions>, LiveOptions<SegmentationOptions>>();

        // The administrator-editable half of the AI configuration, laid over the values
        // bound above. Registered as a post-configure plus a change-token source so that
        // every existing consumer keeps reading IOptionsMonitor<AiOptions> and none of them
        // has to know an admin console exists - see AiRuntimeSettings.
        services.AddSingleton<AiRuntimeSettings>();
        services.AddSingleton<IPostConfigureOptions<AiOptions>, AiSettingsPostConfigure>();
        services.AddSingleton<IOptionsChangeTokenSource<AiOptions>, AiSettingsChangeTokenSource>();

        services.AddSingleton(TimeProvider.System);

        // --- shared packages: blob storage comes from KeshavSingh.*
        services.AddKeshavStorage(configuration);

        // Adapts the package's IObjectStore to the Application layer's own port.
        services.AddSingleton<AppObjectStore, KeshavObjectStoreAdapter>();
        services.AddSingleton<IStorageUsageService, LocalStorageUsageService>();
        // --- persistence: MongoDB is the only database. The connection string is a secret
        // (user-secrets locally, Mongo__ConnectionString on Render) - fail fast without it.
        RequireMongoConnectionString(configuration);
        services.AddKeshavMongo(configuration);
        ConfigureMongoWireCompression(services, configuration);
        MongoMappingRegistrar.Register();

        services.AddScoped<IProjectRepository, MongoProjectRepository>();
        services.AddScoped<ICharacterRepository, MongoCharacterRepository>();
        services.AddScoped<IKitItemRepository, MongoKitItemRepository>();
        services.AddScoped<ISceneRepository, MongoSceneRepository>();
        services.AddScoped<IAssetRepository, MongoAssetRepository>();
        services.AddScoped<IAssetFolderRepository, MongoAssetFolderRepository>();
        services.AddScoped<IProjectEditRepository, MongoProjectEditRepository>();
        services.AddScoped<IScriptRepository, MongoScriptRepository>();
        services.AddScoped<IIngestRepository, MongoIngestRepository>();
        services.AddScoped<IRenderJobRepository, MongoRenderJobRepository>();
        services.AddScoped<IAiUsageRepository, MongoAiUsageRepository>();
        services.AddScoped<IAiCredentialRepository, MongoAiCredentialRepository>();
        services.AddScoped<IAiApiKeyRepository, MongoAiApiKeyRepository>();
        services.AddScoped<ILiveStreamKeyRepository, MongoLiveStreamKeyRepository>();
        services.AddScoped<IYouTubeConnectionRepository, MongoYouTubeConnectionRepository>();
        services.AddScoped<IYouTubePublicationRepository, MongoYouTubePublicationRepository>();
        services.AddScoped<IGoogleDriveConnectionRepository, MongoGoogleDriveConnectionRepository>();
        services.AddScoped<ICloudGpuRepository, MongoCloudGpuRepository>();
        services.AddScoped<IPhoneHandoffRepository, MongoPhoneHandoffRepository>();
        services.AddScoped<IPublishQueueRepository, MongoPublishQueueRepository>();
        services.AddScoped<IVoiceProfileRepository, MongoVoiceProfileRepository>();
        services.AddScoped<IStoryRunRepository, MongoStoryRunRepository>();
        services.AddScoped<IStoryGenreRepository, MongoStoryGenreRepository>();
        services.AddScoped<IYouTubeChannelAnalysisRepository, MongoYouTubeChannelAnalysisRepository>();
        services.AddScoped<IChannelStyleProfileRepository, MongoChannelStyleProfileRepository>();
        services.AddScoped<IYouTubeSavedSuggestionRepository, MongoYouTubeSavedSuggestionRepository>();
        services.AddScoped<IMovieScriptVersionRepository, MongoMovieScriptVersionRepository>();
        services.AddScoped<ILiveStreamPresetRepository, MongoLiveStreamPresetRepository>();
        services.AddScoped<ILiveStreamHistoryRepository, MongoLiveStreamHistoryRepository>();
        services.AddScoped<IWebSettingRepository, MongoWebSettingRepository>();
        services.AddScoped<IPromptTemplateRepository, MongoPromptTemplateRepository>();
        services.AddScoped<IAiSettingsRepository, MongoAiSettingsRepository>();
        services.AddScoped<IAdminAuditRepository, MongoAdminAuditRepository>();
        services.AddScoped<IContentTopicRepository, MongoContentTopicRepository>();
        services.AddScoped<IContentPlanItemRepository, MongoContentPlanItemRepository>();
        services.AddScoped<IContentSourceLinkRepository, MongoContentSourceLinkRepository>();
        services.AddScoped<IEffectClipRepository, MongoEffectClipRepository>();
        services.AddScoped<IAutomationRepository, MongoAutomationRepository>();
        services.AddScoped<IRemakeDeliveryRepository, MongoRemakeDeliveryRepository>();
        services.AddScoped<IMlRepository, MongoMlRepository>();
        services.AddScoped<IVideoBreakdownCacheRepository, MongoVideoBreakdownCacheRepository>();
        services.AddHostedService<MongoIndexInitializer>();

        // --- identity (local for now; see ICurrentUser)
        services.AddScoped<ICurrentUser, LocalSingleUserProvider>();

        // --- transcripts
        services.AddSingleton<ISubtitleParser>(sp => new SubtitleParser(
            sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<ParsingOptions>>().Value));
        services.AddSingleton<ISegmentationEngine, SegmentationEngine>();
        services.AddSingleton<YtDlpCaptionDownloader>();

        services.AddScoped<ITranscriptSource, PastedTextTranscriptSource>();
        services.AddScoped<ITranscriptSource, UploadedSubtitleTranscriptSource>();
        services.AddScoped<ITranscriptSource, YouTubeCaptionsTranscriptSource>();
        services.AddScoped<TranscriptSourceSelector>();

        services.AddScoped<Func<TranscriptSourceKind, ITranscriptSource>>(sp =>
            kind => sp.GetRequiredService<TranscriptSourceSelector>().Resolve(kind));

        services.AddScoped<TranscriptIngestService>();
        services.AddScoped<SceneGenerationService>();

        // --- editing
        services.AddScoped<ProjectStatusService>();
        services.AddScoped<ProjectEditingService>();
        services.AddScoped<ProjectHierarchyService>();
        services.AddScoped<CharacterEditingService>();
        services.AddScoped<AnimStudio.Application.Kit.KitService>();
        services.AddScoped<IPictureLookDescriber, AnimStudio.Infrastructure.Ai.GeminiPictureLookDescriber>();
        services.AddScoped<AnimStudio.Application.StudioVault.IVideoSceneReader, AnimStudio.Infrastructure.Ai.GeminiVideoSceneReader>();
        services.AddScoped<AnimStudio.Application.Recast.RecastAiDirector>();
        services.AddScoped<AnimStudio.Application.Recast.RecastService>();
        services.AddScoped<IImageSampler, AnimStudio.Infrastructure.Rendering.FfmpegImageSampler>();
        services.AddScoped<SceneEditingService>();
        services.AddScoped<AssetLibraryService>();
        services.AddScoped<AssetSearchService>();
        services.AddScoped<AssetScopeService>();

        // --- ai
        // Singleton because the registry owns the per-provider circuit state, which has to
        // outlive a request to be worth anything.
        services.AddSingleton<IAiProviderRegistry, AiProviderRegistry>();

        // The cache is a singleton over the object store; the quota guard and the executor
        // are scoped because they read the usage collection through a scoped repository.
        services.AddSingleton<IAiResultCache, AiResultCache>();
        services.AddScoped<IAiQuotaGuard, AiQuotaGuard>();
        services.AddScoped<IAiExecutor, AiExecutor>();
        services.AddScoped<IPromptLibrary, PromptLibrary>();

        // Provider keys are encrypted at rest with the family's AES-256-GCM data protector,
        // which already handles key rotation. Registered lazily: an app with no AI provider
        // has no reason to require an Encryption:DataKey, and demanding one would make the
        // no-AI default harder to run than the AI one.
        services.Configure<EncryptionOptions>(configuration.GetSection(EncryptionOptions.Section));
        services.AddSingleton<DataProtector>();
        services.AddSingleton(sp => new Lazy<DataProtector>(sp.GetRequiredService<DataProtector>));
        services.AddSingleton<CentralAdminSecretsProvider>();
        services.AddScoped<IAiCredentialStore, AiCredentialStore>();
        services.AddScoped<IAiApiKeyPoolStore, AiApiKeyPoolStore>();
        services.AddScoped<IAiSettingsStore, AiSettingsStore>();

        // One pooled client per provider endpoint, with the SSRF checks applied at connect
        // time. Singleton so connections are actually reused.
        services.AddSingleton<IAiHttpClientFactory, AiHttpClientFactory>();

        // Bridges the singleton providers to the scoped credential store, and is what makes
        // IAiProvider.IsConfigured answerable without an await. Warmed at startup so a
        // database-held key is not reported missing for the first request after a restart.
        services.AddSingleton<IAiSecretResolver, AiSecretResolver>();
        services.AddSingleton<IGoogleModelCatalog, GoogleModelCatalog>();
        services.AddHostedService<AiSecretWarmup>();
        services.AddHostedService<AiSettingsWarmup>();

        services.AddAiProviders(configuration);

        // --- local machine learning (zero external API required)
        services.AddSingleton<AnimStudio.Application.MachineLearning.MlModelCache>();
        services.AddSingleton<AnimStudio.Application.MachineLearning.YouTubePerformanceMlEngine>();
        services.AddSingleton<AnimStudio.Application.MachineLearning.EmotionClassifierMlEngine>();
        services.AddSingleton<AnimStudio.Application.MachineLearning.SemanticRecommenderMlEngine>();
        services.AddSingleton<AnimStudio.Application.MachineLearning.HighlightScorerMlEngine>();
        services.AddSingleton<AnimStudio.Application.MachineLearning.AiRoutingBanditMlEngine>();
        services.AddScoped<AnimStudio.Application.MachineLearning.IStudioMlService, AnimStudio.Application.MachineLearning.StudioMlService>();
        // Channel style: any public channel's metadata with the server's YouTube Data API key, videos watched by Gemini.
        services.AddSingleton<AnimStudio.Application.MachineLearning.IChannelStyleSource>(sp => new AnimStudio.Infrastructure.MachineLearning.YouTubeChannelStyleSource(
            sp.GetRequiredService<IOptionsMonitor<YouTubeDataOptions>>(),
            sp.GetRequiredService<ILogger<AnimStudio.Infrastructure.MachineLearning.YouTubeChannelStyleSource>>(),
            handler: null,
            sp.GetRequiredService<CentralAdminSecretsProvider>(),
            connectedToken: async (userId, ct) =>
            {
                // The caller's own connected channels only; the first whose access still works is used.
                await using var scope = sp.GetRequiredService<IServiceScopeFactory>().CreateAsyncScope();
                var connections = scope.ServiceProvider.GetRequiredService<YouTubeConnectionStore>();
                foreach (var c in (await connections.ListAsync(userId, ct).ConfigureAwait(false)).Where(c => !c.NeedsReconnect))
                {
                    try { return await connections.GetAccessTokenAsync(userId, c.ChannelId, ct).ConfigureAwait(false); }
                    catch (YouTubePublishException) { /* try the next connected channel */ }
                }
                return null;
            }));
        services.AddScoped<AnimStudio.Application.MachineLearning.IChannelVideoStyleReader, AnimStudio.Infrastructure.Ai.GeminiChannelVideoStyleReader>();
        services.AddScoped<AnimStudio.Application.MachineLearning.ChannelStyleService>();

        // --- rendering
        services.AddSingleton<IFfmpegRunner, FfmpegRunner>();
        services.AddSingleton<FfmpegCapabilityProbe>();

        // Probed once at startup so the graph builder can stay a pure function and the API
        // can refuse a render up front instead of failing deep inside a job.
        services.AddSingleton<IRenderCapabilities>(sp =>
            sp.GetRequiredService<FfmpegCapabilityProbe>()
              .ProbeAsync(CancellationToken.None)
              .GetAwaiter().GetResult());

        // Singleton because the answer is a property of the machine, not of the job: a
        // per-clip scan of the system font directories would repeat work with a fixed
        // result.
        services.AddSingleton<WatermarkFontResolver>();

        services.AddSingleton<IFilterGraphBuilder, FfmpegFilterGraphBuilder>();
        services.AddSingleton<ISubtitleWriter, AssSubtitleWriter>();
        services.AddSingleton<IRenderWorkspaceFactory, RenderWorkspaceFactory>();
        // Singleton: it owns the trim schedule, and the cache outlives every job.
        services.AddSingleton<ClipConformCache>();
        services.AddScoped<IVideoRenderingService, FfmpegVideoRenderingService>();
        services.AddScoped<IOutroPreviewRenderer, OutroPreviewRenderer>();
        services.AddScoped<IImageAnimationRenderer, ImageAnimationRenderer>();
        services.AddSingleton<AnimStudio.Infrastructure.Rendering.ProceduralBgmCacheService>();
        services.AddSingleton<IProceduralSceneIllustrationRenderer, AnimStudio.Infrastructure.Rendering.ProceduralSceneIllustrationRenderer>();
        services.AddSingleton<I3DEngineCapabilitiesProvider, AnimStudio.Infrastructure.Rendering.ProceduralEngineCapabilitiesService>();
        services.AddScoped<IProceduralVideoGenerator, AnimStudio.Infrastructure.Rendering.ProceduralVideoGeneratorService>();
        services.AddScoped<AnimStudio.Infrastructure.Rendering.ProceduralCommunityCardGenerator>();
        services.AddScoped<AnimStudio.Infrastructure.Rendering.ProceduralFixedThumbnailGenerator>();
        services.AddScoped<AnimStudio.Infrastructure.Rendering.ProceduralComedyThumbnailService>();
        services.AddScoped<IMediaProbeService, FfprobeMediaProbeService>();
        services.AddSingleton<AnimStudio.Infrastructure.Rendering.LiveHardwareProbe>();
        services.AddSingleton<IWebGl3DDepthRenderer, AnimStudio.Infrastructure.Rendering.WebGl3DDepthRenderer>();
        services.AddScoped<IAnimatedMediaLabService, AnimStudio.Infrastructure.Rendering.AnimatedMediaLabService>();
        services.AddScoped<IScene3DStudioService, AnimStudio.Infrastructure.Rendering.Scene3DStudioService>();
        services.AddScoped<AnimStudio.Infrastructure.Automation.FlowShortVoiceoverEnricher>();
        services.AddScoped<AnimStudio.Infrastructure.Automation.CreatorTutorialVideoRenderer>();
        services.AddScoped<AnimStudio.Infrastructure.Automation.RemakeMediaRenderer>();
        services.AddScoped<AnimStudio.Infrastructure.Automation.RemakeAgentService>();
        services.AddHostedService<AnimStudio.Infrastructure.Automation.RemakeAgentBackgroundWorker>();

        // The user's effects library: clips, stills and sounds reused across every project.
        services.AddScoped<IEffectThumbnailer, AnimStudio.Infrastructure.Effects.FfmpegEffectThumbnailer>();
        services.AddScoped<AnimStudio.Application.Effects.EffectLibraryService>();
        services.AddSingleton<SunoSongResolver>();
        services.AddSingleton<YtDlpMediaDownloader>();
        services.AddSingleton<FfmpegVideoChunker>();
        services.AddSingleton<IStudioVoiceRenderer, FfmpegStudioVoiceRenderer>();
        services.AddSingleton<INarrationCleaner, FfmpegNarrationCleaner>();
        services.AddSingleton<AnimStudio.Application.Recordings.ISystemAudioEncoder, FfmpegSystemAudioEncoder>();
        services.AddSingleton<ISpeechAudioExtractor, FfmpegSpeechAudioExtractor>();
        services.AddScoped<MediaTranscriptionService>();
        services.AddSingleton<IVoiceConverter, SeedVcVoiceConverter>();
        services.AddScoped<MyVoiceTuning>();
        services.AddScoped<MyVoiceReplication>();
        // The Songs page: AI-drafted lyrics and Google Lyria songs, kept in object storage per user.
        services.AddScoped<AnimStudio.Application.Songs.SongLibrary>();
        services.AddSingleton<FfmpegReleaseKitBuilder>();
        services.AddSingleton<ReleaseKitStore>();

        // One instance is both the stream table the controller reads and the hosted service
        // that stops every stream on shutdown.
        services.AddSingleton<LiveStreamManager>();
        services.AddHostedService(sp => sp.GetRequiredService<LiveStreamManager>());
        services.AddSingleton<LiveQuizService>();

        // Saved per-channel stream keys, encrypted with the same data protector as provider keys.
        services.AddScoped<LiveStreamKeyStore>();

        // Camera / screen streams: the browser draws and records, the server encodes as it arrives.
        services.Configure<YouTubeDataOptions>(configuration.GetSection(YouTubeDataOptions.Section));
        services.AddSingleton<IFfmpegPipeFactory, FfmpegPipeFactory>();
        services.AddSingleton<ILiveStreamKeyLookup, ScopedLiveStreamKeyLookup>();
        services.AddSingleton<CameraStreamManager>();
        services.AddHostedService(sp => sp.GetRequiredService<CameraStreamManager>());
        services.AddSingleton(sp => new YouTubeAudienceService(
            sp.GetRequiredService<IOptionsMonitor<YouTubeDataOptions>>(),
            sp.GetRequiredService<TimeProvider>(),
            sp.GetRequiredService<ILogger<YouTubeAudienceService>>(),
            handler: null,
            sp.GetRequiredService<CentralAdminSecretsProvider>()));

        // Publish to YouTube: per-user connected channels (encrypted refresh tokens) and
        // resumable uploads that run in the background.
        services.Configure<YouTubePublishOptions>(configuration.GetSection(YouTubePublishOptions.Section));
        services.AddSingleton(sp => new YouTubeOAuthClient(
            sp.GetRequiredService<IOptionsMonitor<YouTubePublishOptions>>(),
            sp.GetRequiredService<ILogger<YouTubeOAuthClient>>(),
            handler: null,
            sp.GetRequiredService<CentralAdminSecretsProvider>()));
        services.AddSingleton(sp => new YouTubeVideoUploader(
            sp.GetRequiredService<IOptionsMonitor<YouTubePublishOptions>>(),
            sp.GetRequiredService<ILogger<YouTubeVideoUploader>>()));
        services.AddSingleton(sp => new YouTubeCommentClient(
            sp.GetRequiredService<ILogger<YouTubeCommentClient>>()));
        // Subtitle tracks for videos the Story Agent made.
        services.AddSingleton(sp => new YouTubeCaptionClient(
            sp.GetRequiredService<ILogger<YouTubeCaptionClient>>()));
        // Go Live can create the YouTube broadcast and its stream key itself.
        services.AddSingleton(sp => new YouTubeLiveClient(
            sp.GetRequiredService<ILogger<YouTubeLiveClient>>()));
        services.AddSingleton<YouTubeOAuthStateCache>();
        services.AddScoped<YouTubeConnectionStore>();
        // Brand channels take their name and picture from the YouTube channel they publish to.
        services.AddScoped<BrandChannelSyncService>();
        services.AddSingleton(sp => new YouTubeAvatarDownloader(
            sp.GetRequiredService<ILogger<YouTubeAvatarDownloader>>()));
        services.AddSingleton<YouTubeUploadManager>();
        // Custom thumbnails: frames grabbed from the video or uploaded pictures, re-encoded by ffmpeg.
        services.AddSingleton<YouTubeThumbnailService>();
        services.AddHostedService(sp => sp.GetRequiredService<YouTubeUploadManager>());

        // Finished uploads are recorded durably and re-checked on YouTube for problems.
        services.AddSingleton(sp => new YouTubeVideoStatusClient(
            sp.GetRequiredService<ILogger<YouTubeVideoStatusClient>>()));
        services.AddScoped<YouTubePublicationService>();
        services.AddHostedService<YouTubeHealthMonitor>();

        // Publishing board: renders queued with their details and a time, pushed to YouTube when due.
        services.AddScoped<PublishQueueService>();
        services.AddHostedService<PublishQueueScheduler>();

        // Content calendar: topics plan their posts ahead, uploads (from the phone too) are
        // linked to them, and the planned publish time is checked - and set - on YouTube.
        services.Configure<ContentCalendarOptions>(configuration.GetSection(ContentCalendarOptions.Section));
        services.AddScoped<ContentPlanningService>();
        services.AddScoped<ContentCalendarYouTubeService>();
        services.AddHostedService<ContentCalendarMonitor>();

        // Send to phone: the render goes to the user's Google Drive, they upload it from the
        // YouTube app (adding a licensed Shorts sound), and the prepared details are put on it.
        services.AddSingleton(sp => new GoogleDriveClient(
            sp.GetRequiredService<ILogger<GoogleDriveClient>>()));
        services.AddSingleton(sp => new YouTubeChannelVideosClient(
            sp.GetRequiredService<ILogger<YouTubeChannelVideosClient>>()));
        services.AddSingleton(sp => new YouTubeTranscriptFetcher(
            sp.GetRequiredService<ILogger<YouTubeTranscriptFetcher>>(),
            sp.GetService<AnimStudio.Infrastructure.Ingest.YtDlpCaptionDownloader>()));
        services.AddScoped<GoogleDriveConnectionStore>();
        services.AddSingleton<PhoneHandoffManager>();
        services.AddHostedService(sp => sp.GetRequiredService<PhoneHandoffManager>());

        // Cloud GPU: one Compute Engine VM the admin can start and stop, signed in with the same
        // Google OAuth client, auto-stopped when idle so it never bills silently.
        services.Configure<AnimStudio.Application.CloudGpu.CloudGpuOptions>(configuration.GetSection(AnimStudio.Application.CloudGpu.CloudGpuOptions.Section));
        services.AddSingleton(sp => new AnimStudio.Infrastructure.CloudGpu.ComputeEngineClient(
            sp.GetRequiredService<ILogger<AnimStudio.Infrastructure.CloudGpu.ComputeEngineClient>>()));
        services.AddScoped<AnimStudio.Infrastructure.CloudGpu.CloudGpuConnectionStore>();
        services.AddSingleton<AnimStudio.Infrastructure.CloudGpu.CloudGpuManager>();
        services.AddHostedService(sp => sp.GetRequiredService<AnimStudio.Infrastructure.CloudGpu.CloudGpuManager>());

        // The YouTube page: subscriber/view counts per channel and per video, cached briefly.
        services.AddSingleton(sp => new YouTubeStatsClient(
            sp.GetRequiredService<ILogger<YouTubeStatsClient>>()));
        services.AddSingleton<YouTubeDashboardCache>();
        services.AddScoped<YouTubeDashboardService>();
        // Channel analysis: subscribers gained, watch time and retention per video, when the channel allows Analytics.
        services.AddSingleton(sp => new YouTubeAnalyticsClient(
            sp.GetRequiredService<ILogger<YouTubeAnalyticsClient>>()));
        services.AddScoped<YouTubeChannelAnalysisService>();
        // Live movie: a script from one of the caller's own videos (ownership checked, then watched by Gemini).
        services.AddScoped<AnimStudio.Application.StoryAgent.IOwnVideoScriptWriter, AnimStudio.Infrastructure.Ai.GeminiOwnVideoScriptWriter>();
        services.AddScoped<OwnVideoScriptService>();
        services.AddScoped<AnimStudio.Application.Publishing.YouTubeSuggestionLibrary>();

        // The music picker: royalty-free, licence-checked tracks imported as audio assets.
        services.Configure<MusicLibraryOptions>(configuration.GetSection(MusicLibraryOptions.Section));
        services.AddSingleton<IMusicCatalog>(sp => new JamendoMusicCatalog(
            sp.GetRequiredService<IOptionsMonitor<MusicLibraryOptions>>(),
            sp.GetRequiredService<TimeProvider>(),
            sp.GetRequiredService<ILogger<JamendoMusicCatalog>>(),
            handler: null,
            sp.GetRequiredService<CentralAdminSecretsProvider>()));

        services.AddScoped<ProjectRenderOrchestrator>();

        // The Story Agent: reads the Granths (Wikisource, one polite request at a time) so a story
        // is written from the texts. The source is a singleton because its pacing and cache are shared.
        services.Configure<StoryAgentOptions>(configuration.GetSection(StoryAgentOptions.Section));
        services.AddSingleton<IScriptureSource>(sp => new WikisourceScriptureSource(
            sp.GetRequiredService<IOptionsMonitor<StoryAgentOptions>>(),
            sp.GetRequiredService<TimeProvider>(),
            sp.GetRequiredService<ILogger<WikisourceScriptureSource>>()));
        services.AddScoped<ScriptureResearcher>();

        // ...then writes it, makes the pictures, narration and music, builds an ordinary project and renders it.
        // Each stage is a scoped service the executor walks in order; the worker owns the queue the API talks to.
        services.AddSingleton<IStoryAudioFinisher, FfmpegStoryAudioFinisher>();
        services.AddScoped<StoryNarrator>();
        services.AddScoped<StoryDubTranslator>();
        services.AddScoped<StoryBudgetService>();
        services.AddScoped<IStoryStage, ResearchStage>();
        services.AddScoped<IStoryStage, ScriptStage>();
        services.AddScoped<IStoryStage, VisualsStage>();
        services.AddScoped<IStoryStage, NarrationStage>();
        services.AddScoped<IStoryStage, MusicStage>();
        services.AddScoped<StoryFaceLocator>();
        services.AddScoped<AnimStudio.Application.VideoCartoon.VideoUnderstandingService>();
        services.AddScoped<AnimStudio.Application.VideoCartoon.CartoonScriptService>();
        services.AddScoped<AnimStudio.Application.StoryAgent.MovieScriptVersionService>();
        services.AddScoped<StoryMouthPainter>();
        services.AddScoped<IStoryStage, AssembleStage>();
        services.AddScoped<IStoryStage, RenderStage>();
        services.AddScoped<IStoryStage, KitStage>();
        services.AddScoped<StoryRunExecutor>();
        services.AddScoped<StoryGenreService>();
        services.AddScoped<IStoryGenreCatalog>(sp => sp.GetRequiredService<StoryGenreService>());
        services.AddScoped<StoryRunService>();
        services.AddScoped<StorySeriesService>();
        services.AddScoped<IStoryPublishing, YouTubeStoryPublishing>();
        services.AddScoped<StoryCaptionPublisher>();
        services.AddSingleton<StoryRunWorker>();
        services.AddSingleton<IStoryRunQueue>(sp => sp.GetRequiredService<StoryRunWorker>());
        services.AddHostedService(sp => sp.GetRequiredService<StoryRunWorker>());

        // The clip stitch. Shares the queue, the workspace and the merge with the project
        // render above; only the per-clip conform pass is its own.
        services.AddScoped<ClipMergeService>();
        services.AddScoped<ClipMergeOrchestrator>();

        services.AddScoped<Application.Subtitles.SceneSubtitleExportService>();

        // The bundle path: no AI provider, no quota, no network. Staging is a singleton
        // because its token index is process-wide state; the importer is scoped like every
        // other service that writes through the repositories.
        services.AddSingleton<IWorkbookImportStaging, WorkbookImportStaging>();
        services.AddScoped<WorkbookImportService>();
        services.AddScoped<BundleExportService>();

        // --- running the server
        services.AddSingleton<AnimStudio.Application.Ecosystem.UiNavigationState>();
        services.AddSingleton<AnimStudio.Infrastructure.Ecosystem.CentralLocalizationService>();
        services.AddSingleton<AnimStudio.Infrastructure.Ecosystem.CentralChannelVideoWriter>();
        services.AddSingleton<AnimStudio.Application.Ecosystem.IEcosystemConfigProvider, AnimStudio.Infrastructure.Ecosystem.EcosystemConfigService>();
        services.Configure<AnimStudio.Application.Automation.EcosystemServiceOptions>(configuration.GetSection(AnimStudio.Application.Automation.EcosystemServiceOptions.Section));
        services.AddSingleton<AnimStudio.Application.Automation.IEcosystemSignalsClient, AnimStudio.Infrastructure.Automation.EcosystemSignalsClient>();
        services.AddScoped<AnimStudio.Infrastructure.StudioVault.StudioReferenceVaultService>();
        services.AddScoped<AnimStudio.Application.StudioVault.IStudioReferenceVaultService>(
            sp => sp.GetRequiredService<AnimStudio.Infrastructure.StudioVault.StudioReferenceVaultService>());
        services.AddScoped<AnimStudio.Application.StoryAgent.IStoryCastVoiceSource>(
            sp => sp.GetRequiredService<AnimStudio.Infrastructure.StudioVault.StudioReferenceVaultService>());
        services.AddScoped<AnimStudio.Infrastructure.Automation.EcosystemAutomationService>();
        services.AddScoped<AdminAuditService>();
        services.AddScoped<ISystemHealthService, SystemHealthService>();

        services.AddHostedService<RenderJobWorker>();
        services.AddHostedService<RenderWorkspaceJanitor>();
        services.AddHostedService<AnimStudio.Infrastructure.Ecosystem.EcosystemWarmup>();
        services.AddHostedService<AnimStudio.Infrastructure.Automation.DailyEcosystemPostWorker>();

        return services;
    }

    /// <summary>
    /// Registers one provider instance per known or configured provider id.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Every catalogue entry is registered whether or not it is configured. A registered
    /// provider that has no key reports <c>NotConfigured</c>, which is what lets
    /// <c>GET /api/ai/capabilities</c> tell a user "Groq is supported, add a key" rather
    /// than staying silent about a provider this build can actually talk to. Enablement and
    /// configuration are read from IOptionsMonitor at call time, so turning a provider on
    /// does not need a restart.
    /// </para>
    /// <para>
    /// A configured id that is NOT in the catalogue is registered too, as long as it names
    /// a <c>Family</c>. That is what lets an operator point at any OpenAI-compatible service
    /// this build has never heard of without anyone writing a class - and it is safe to
    /// allow because the endpoint still has to pass the host allowlist and the connect-time
    /// address check before a single byte leaves the machine.
    /// </para>
    /// </remarks>
    private static IServiceCollection AddAiProviders(
        this IServiceCollection services, IConfiguration configuration)
    {
        var families = new Dictionary<AiProviderId, AiProviderFamily>();

        foreach (var descriptor in KnownAiProviders.All)
            families[descriptor.ProviderId] = descriptor.Family;

        var options = configuration.GetSection(AiOptions.Section).Get<AiOptions>() ?? new AiOptions();

        foreach (var (name, providerOptions) in options.Providers)
        {
            if (!AiProviderId.TryParse(name, out var id) || families.ContainsKey(id)) continue;

            if (Enum.TryParse<AiProviderFamily>(providerOptions.Family, ignoreCase: true, out var family))
                families[id] = family;
        }

        foreach (var (id, family) in families)
        {
            // Captured per iteration on purpose: each registration builds a provider bound
            // to one id, which is how a single class serves five services.
            var providerId = id;

            switch (family)
            {
                case AiProviderFamily.OpenAiCompatibleText:
                    services.AddSingleton<IAiProvider>(sp => new OpenAiCompatibleTextProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<OpenAiCompatibleTextProvider>>(),
                        sp.GetRequiredService<IGoogleModelCatalog>()));
                    break;

                case AiProviderFamily.PollinationsImage:
                    services.AddSingleton<IAiProvider>(sp => new PollinationsImageProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<PollinationsImageProvider>>()));
                    break;

                case AiProviderFamily.GeminiImage:
                    services.AddSingleton<IAiProvider>(sp => new GeminiImageProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<GeminiImageProvider>>(),
                        sp.GetRequiredService<IGoogleModelCatalog>()));
                    break;

                case AiProviderFamily.CloudflareWorkersAiImage:
                    services.AddSingleton<IAiProvider>(sp => new CloudflareWorkersAiImageProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<CloudflareWorkersAiImageProvider>>()));
                    break;

                case AiProviderFamily.HuggingFaceImage:
                    services.AddSingleton<IAiProvider>(sp => new HuggingFaceImageProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<HuggingFaceImageProvider>>()));
                    break;

                case AiProviderFamily.LocalCliText:
                    services.AddSingleton<IAiProvider>(sp => new LocalCliTextProvider(
                        providerId,
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<LocalCliTextProvider>>()));
                    break;

                case AiProviderFamily.PiperSpeech:
                    services.AddSingleton<IAiProvider>(sp => new PiperLocalSpeechProvider(
                        providerId,
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<PiperLocalSpeechProvider>>()));
                    break;

                case AiProviderFamily.OpenAiCompatibleTts:
                    services.AddSingleton<IAiProvider>(sp => new OpenAiCompatibleTtsProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<OpenAiCompatibleTtsProvider>>()));
                    break;

                case AiProviderFamily.GeminiSpeech:
                    services.AddSingleton<IAiProvider>(sp => new GeminiSpeechProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<GeminiSpeechProvider>>(),
                        sp.GetRequiredService<TimeProvider>(),
                        sp.GetRequiredService<IGoogleModelCatalog>()));
                    break;

                case AiProviderFamily.GoogleTranslateTts:
                    services.AddSingleton<IAiProvider>(sp => new GoogleTranslateTtsProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<IOptions<FfmpegOptions>>(),
                        sp.GetRequiredService<ILogger<GoogleTranslateTtsProvider>>()));
                    break;

                case AiProviderFamily.ComfyUiImage:
                    services.AddSingleton<IAiProvider>(sp => new ComfyUiLocalImageProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<ComfyUiLocalImageProvider>>()));
                    break;

                case AiProviderFamily.WhisperCppTranscription:
                    services.AddSingleton<IAiProvider>(sp => new WhisperCppLocalTranscriptionProvider(
                        providerId,
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<WhisperCppLocalTranscriptionProvider>>()));
                    break;

                case AiProviderFamily.OpenAiCompatibleAsr:
                    services.AddSingleton<IAiProvider>(sp => new OpenAiCompatibleAsrProvider(
                        providerId,
                        sp.GetRequiredService<IAiHttpClientFactory>(),
                        sp.GetRequiredService<IAiSecretResolver>(),
                        sp.GetRequiredService<IOptionsMonitor<AiOptions>>(),
                        sp.GetRequiredService<ILogger<OpenAiCompatibleAsrProvider>>()));
                    break;
            }
        }

        return services;
    }

    /// <summary>
    /// Refuses to start without a connection string, and says where to put one.
    /// <para>
    /// The alternative is a driver exception several seconds later that reads like a
    /// network fault, which is how a placeholder ends up being "fixed" by pasting a real
    /// credential into appsettings.json - the mistake this guard exists to prevent. The
    /// message deliberately names both supported sources and never echoes the value.
    /// </para>
    /// </summary>
    private static void ConfigureMongoWireCompression(IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetMongoOptions();
        if (string.IsNullOrWhiteSpace(options.ConnectionString)) return;
        try
        {
            var urlBuilder = new MongoDB.Driver.MongoUrlBuilder(options.ConnectionString);
            if (urlBuilder.Compressors.Count > 0) return;
            urlBuilder.Compressors =
            [
                new MongoDB.Driver.Core.Configuration.CompressorConfiguration(
                    MongoDB.Driver.Core.Compression.CompressorType.Zlib)
            ];
            options.ConnectionString = urlBuilder.ToString();
            services.AddSingleton(Options.Create(options));
        }
        catch (MongoDB.Driver.MongoConfigurationException)
        {
            // Preserve invalid test connection strings untouched so existing error checks behave identically.
        }
    }

    private static void RequireMongoConnectionString(IConfiguration configuration)
    {
        var options = configuration.GetMongoOptions();

        if (!string.IsNullOrWhiteSpace(options.ConnectionString)) return;

        throw new InvalidOperationException(
            "MongoDB is not configured. The connection string is a secret and must never be " +
            "committed to appsettings.json. Supply it with either:\n" +
            "  dotnet user-secrets set \"Mongo:ConnectionString\" \"mongodb://localhost:27017\"\n" +
            "  (run from backend/AnimStudio.Api)\n" +
            "or the environment variable Mongo__ConnectionString.\n" +
            "See SECURITY.md.");
    }
}
