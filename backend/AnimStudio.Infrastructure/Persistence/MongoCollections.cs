namespace AnimStudio.Infrastructure.Persistence;

/// <summary>Collection names in one place, so a typo cannot silently create a second store.</summary>
public static class MongoCollections
{
    public const string Projects = "projects";
    public const string Characters = "characters";
    public const string KitItems = "kitItems";
    public const string Scenes = "scenes";
    public const string Assets = "assets";
    public const string AssetFolders = "assetFolders";
    public const string ProjectEdits = "projectEdits";
    public const string Scripts = "scripts";
    public const string Ingests = "transcriptIngests";
    public const string RenderJobs = "renderJobs";
    public const string AiUsage = "aiUsage";
    public const string AiCredentials = "aiCredentials";
    public const string AiApiKeys = "aiApiKeys";
    public const string PromptTemplates = "promptTemplates";
    public const string AiSettings = "aiSettings";
    public const string LiveStreamKeys = "liveStreamKeys";
    public const string LiveStreamPresets = "liveStreamPresets";
    public const string LiveStreamHistory = "liveStreamHistory";
    public const string YouTubeConnections = "youTubeConnections";
    public const string YouTubePublications = "youTubePublications";
    public const string GoogleDriveConnections = "googleDriveConnections";
    public const string CloudGpuConnections = "cloudGpuConnections";
    public const string CloudGpuSessions = "cloudGpuSessions";
    public const string PhoneHandoffs = "phoneHandoffs";
    public const string PublishQueue = "publishQueue";
    public const string WebSettings = "webSettings";
    public const string AdminAudit = "adminAudit";
    public const string HubConfig = "hubConfig";
    public const string VoiceProfiles = "voiceProfiles";
    public const string StoryRuns = "storyRuns";
    public const string StoryGenres = "storyGenres";
    public const string YouTubeChannelAnalyses = "youTubeChannelAnalyses";
    public const string YouTubeSavedSuggestions = "youTubeSavedSuggestions";
    public const string MovieScriptVersions = "movieScriptVersions";
    public const string ContentTopics = "contentTopics";
    public const string ContentPlanItems = "contentPlanItems";
    public const string ContentSourceLinks = "contentSourceLinks";
    public const string EffectClips = "effectClips";
    public const string AutomationRules = "automationRules";
    public const string AutomationPosts = "automationPosts";
    public const string AutomationVideoTemplates = "automationVideoTemplates";
    public const string MlFeedback = "mlFeedback";
    public const string MlSnapshots = "mlSnapshots";
    public const string ChannelStyleProfiles = "channelStyleProfiles";
    public const string VideoBreakdowns = "videoBreakdowns";
    public const string RemakeDeliveryJobs = "remakeDeliveryJobs";
}
