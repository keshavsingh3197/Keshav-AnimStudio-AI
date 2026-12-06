namespace AnimStudio.Api.Contracts;

public sealed record WatermarkResponse(
    string Kind,
    string? Text,
    string? LogoAssetId,
    string Position,
    double Opacity,
    double HeightFraction,
    double MarginFraction,
    string ColorHex,
    double BackplateOpacity);

public sealed record OutroResponse(
    string Kind,
    string? AssetId,
    double DurationSeconds,
    string Transition,
    int TransitionDurationFrames,
    string? QrAssetId = null,
    string? Headline = null,
    string? Subtext = null,
    string BackgroundHex = "#101828",
    string TextHex = "#FFFFFF",
    string? HeadlineSecondary = null,
    string? SubtextSecondary = null,
    string Animation = "Rise");

public sealed record ProjectResponse(
    string Id, string Name, string? Description, string Status,
    int Width, int Height, int Fps, string DistributionIntent,
    bool AcceptShareAlikeObligation,
    string? BackgroundMusicAssetId, double BackgroundMusicVolume,
    DateTime CreatedAt, DateTime UpdatedAt,
    bool IsPinned = false,
    string? CustomThumbnail = null,
    WatermarkResponse? DefaultWatermark = null,
    OutroResponse? DefaultOutro = null,
    string? BrandChannelId = null,
    bool FollowChannelWatermark = true,
    /// <summary>"video" or "music"; a music project publishes to YouTube Music by default.</summary>
    string ContentType = ProjectContentTypes.Video,
    /// <summary>Seconds an image plays when added to the timeline; null = the studio-wide default.</summary>
    double? DefaultImageDurationSeconds = null,
    string? ParentProjectId = null,
    bool UseSharedAssets = true,
    int SubProjectCount = 0);

/// <summary>A brand channel and its look. The built-in default comes first, with IsDefault set.</summary>
public sealed record BrandChannelResponse(
    string Id, string Name, bool IsDefault, WatermarkResponse? Watermark, OutroResponse? Outro,
    // The YouTube channel this brand publishes to (Settings → YouTube publishing): an id, not a secret.
    string? YouTubeChannelId = null, string? YouTubeChannelTitle = null,
    // As YouTube last reported them. When the brand publishes to a YouTube channel, its Name follows that channel's title.
    string? YouTubeChannelHandle = null, string? YouTubeThumbnailUrl = null,
    bool IsComedyChannel = false,
    AnimStudio.Domain.Stories.ComedyToneStyle ComedyStyle = AnimStudio.Domain.Stories.ComedyToneStyle.Auto,
    bool AutoInsertMidMemes = true,
    // The channel's fixed cast: Creative Vault character ids, the main character marked.
    IReadOnlyList<ChannelCastMemberResponse>? Cast = null);

public sealed record ChannelCastMemberResponse(string VaultCharacterId, bool IsMain);

/// <summary>What "Sync from YouTube" did, and the channel list after it.</summary>
public sealed record BrandChannelSyncResponse(
    IReadOnlyList<BrandChannelResponse> Channels,
    int YouTubeChannels,
    IReadOnlyList<string> Created,
    IReadOnlyList<BrandChannelRenameResponse> Renamed,
    IReadOnlyList<YouTubeSyncFailureResponse> Failed);

public sealed record BrandChannelRenameResponse(string BrandChannelId, string Before, string After);

public sealed record YouTubeSyncFailureResponse(string ChannelId, string ChannelTitle, string Reason);

public sealed record CharacterResponse(
    string Id, string Name, string? Description, IReadOnlyList<string> Aliases,
    string? ClosedMouthAssetId, string? OpenMouthAssetId, bool IsNarrator, string? SubtitleColorHex,
    CharacterAppearanceResponse Appearance, CharacterVoiceResponse? Voice = null);

public sealed record CharacterAppearanceResponse(
    int? Age, string? Gender, string? Hair, string? Clothes, string? AdditionalDetails);

public sealed record CharacterVoiceResponse(
    string? Preset, double PitchSemitones, double BassDecibels, double TrebleDecibels,
    double Drive, double Robot, double RobotHertz, bool Radio, double Echo, double Reverb,
    double SizeSemitones = 0, string? AiSampleAssetId = null, bool AiSampleConsent = false);

public sealed record AssetResponse(
    string Id, string Name, string Kind, string MimeType, long FileSizeBytes,
    int? Width, int? Height, bool HasAlpha, double? DurationSeconds, string ReviewStatus, string? FolderId = null,
    string? ProjectId = null);

/// <summary>A file in another of the user's projects, found by the reuse search.</summary>
/// <param name="IsExport">A cut exported from Clip Studio rather than an upload.</param>
/// <param name="AlreadyAdded">The searching project already has a copy of it.</param>
public sealed record AssetSearchHitResponse(
    AssetResponse Asset, string ProjectId, string ProjectName, string ChannelId,
    bool SameChannel, bool IsExport, bool AlreadyAdded, DateTime CreatedAt);

/// <summary>A project the reuse search looked in that has matching files.</summary>
public sealed record AssetSearchProjectResponse(
    string Id, string Name, string ChannelId, bool SameChannel, int Matches);

/// <param name="Total">Matches across every page.</param>
/// <param name="Truncated">More matches follow this page.</param>
/// <param name="KindCounts">Matches per file type (lower-case kind), ignoring the type filter.</param>
public sealed record AssetSearchResponse(
    IReadOnlyList<AssetSearchHitResponse> Items, int Total, int ProjectsSearched, bool Truncated,
    IReadOnlyDictionary<string, int> KindCounts, IReadOnlyList<AssetSearchProjectResponse> Projects);

public sealed record IngestResponse(
    string IngestId, string? ScriptId, int CueCount, int SegmentCount,
    string TimingSource, bool HasSourceTimings, IReadOnlyList<string> Warnings);

public sealed record SceneGenerationResponse(
    int ScenesCreated, int ScenesPreserved,
    IReadOnlyList<string> UnresolvedSpeakers, IReadOnlyList<string> Warnings);

public sealed record SceneResponse(
    string Id, int SceneNumber, string? Title, int DurationFrames, double DurationSeconds,
    string? BackgroundAssetId, int DialogueLines, string Transition, string BackgroundEffect,
    double TransitionDurationSeconds, string? AudioAssetId, bool HasAudioSlice,
    int CharacterCount, string Origin, bool IsUserEdited);

/// <summary>
/// A scene-based project laid end to end as the render plays it, with its music, for the Video editor to build its lanes
/// from. See <see cref="AnimStudio.Application.Scenes.SceneTimelineLayout"/>.
/// </summary>
public sealed record SceneTimelineResponse(
    IReadOnlyList<AnimStudio.Application.Scenes.SceneTimelineScene> Scenes,
    double TotalSeconds,
    string? MusicAssetId,
    double MusicVolume);

/// <summary>One scene with everything the scene editor needs to draw its form.</summary>
public sealed record SceneDetailResponse(
    string Id, string ProjectId, int SceneNumber, string? Title, string? Description,
    int DurationFrames, double DurationSeconds,
    string? BackgroundAssetId,
    string BackgroundEffect, double Intensity, string Easing,
    double FadeInSeconds, double FadeOutSeconds,
    string Transition, double TransitionDurationSeconds,
    string? AudioAssetId, double? AudioSliceStartSeconds, double? AudioSliceEndSeconds,
    IReadOnlyList<DialogueLineResponse> Dialogue,
    IReadOnlyList<CharacterPlacementResponse> Characters,
    string Origin, bool IsUserEdited, DateTime UpdatedAt);

public sealed record DialogueLineResponse(
    int Index, string? SpeakerCharacterId, string? SpeakerLabel, string Text,
    double StartSeconds, double EndSeconds);

public sealed record CharacterPlacementResponse(
    string CharacterId, string Anchor, double HeightFraction,
    double OffsetXFraction, double OffsetYFraction, bool FlipHorizontal, int ZOrder,
    string Entrance, double EntranceDurationSeconds,
    double PresenceStartSeconds, double PresenceEndSeconds);

/// <summary>
/// Shaped so a future push-based transport can deliver exactly this payload without the
/// client changing.
/// </summary>
public sealed record RenderDiagnosticsResponse(
    double TotalSeconds,
    double PreparingSeconds,
    double EncodingSeconds,
    double MergingSeconds,
    double PublishingSeconds,
    int ItemsCount,
    double? OutputDurationSeconds,
    string? SpeedFactor,
    DateTime? CompletedAt,
    string? HardwareEncoder = null);


public sealed record RenderJobResponse(
    string JobId, string ProjectId, string Kind, string Status, int Progress, string? Message,
    string CurrentStage, int ScenesTotal, int ScenesDone,
    string? ErrorCode, string? ErrorMessage, IReadOnlyList<string> Warnings,
    bool HasOutput, double? OutputDurationSeconds,
    DateTime CreatedAt, DateTime? CompletedAt,
    int? Width = null, int? Height = null, string? TargetFormat = null,
    RenderDiagnosticsResponse? Diagnostics = null,
    bool HasTimeline = false,
    string? Name = null,
    string? BatchId = null,
    string? BatchName = null,
    int? BatchIndex = null,
    string? BatchStyle = null);

/// <summary>A queued Auto Shorts batch: one render per short, and the picks none of them used.</summary>
public sealed record AutoShortsResponse(
    string BatchId, string BatchName, IReadOnlyList<RenderJobResponse> Jobs, IReadOnlyList<string> UnusedAssetIds);

/// <summary>One planned short: its length, what it is made of (files in running order), its style, and how many shots repeat a file used earlier in the batch.</summary>
public sealed record AutoShortPreviewItem(
    string Name, double Seconds, int Videos, int Images, IReadOnlyList<string> AssetIds, string? Style, int Repeats);

public sealed record AutoShortsPreviewResponse(IReadOnlyList<AutoShortPreviewItem> Shorts, IReadOnlyList<string> UnusedAssetIds);

public sealed record RendererStatusResponse(
    bool Available, string? Version, string? UnavailableReason,
    bool BurnedSubtitles, bool KenBurns, bool Transitions);

public sealed record TranscriptSourceStatus(
    string Kind, bool Available, string? UnavailableReason, string? ToolVersion,
    bool RequiresAttestation);

public sealed record IngestCapabilitiesResponse(
    string DefaultSource, bool MediaDownloadAllowed,
    IReadOnlyList<TranscriptSourceStatus> Sources);

public sealed record ScriptSummaryResponse(
    string Id, string IngestId, int Version, string Status,
    string TimingSource, bool HasSourceTimings,
    int SegmentCount, int LineCount, double TotalSeconds,
    IReadOnlyList<string> Warnings, DateTime CreatedAt);

/// <summary>
/// A script with its segments, so the import can be reviewed before it becomes scenes -
/// and so a bad cut is visible as a segment rather than as a puzzling scene list.
/// </summary>
public sealed record ScriptDetailResponse(
    string Id, string ProjectId, string IngestId, int Version, string Status,
    string TimingSource, bool HasSourceTimings,
    int SegmentCount, int LineCount, double TotalSeconds,
    IReadOnlyList<ScriptSegmentResponse> Segments, bool SegmentsTruncated,
    IReadOnlyList<string> Warnings, DateTime CreatedAt);

public sealed record ScriptSegmentResponse(
    int Order, string SegmentKey, string? Title, string? DominantSpeakerLabel,
    double SourceStartSeconds, double SourceEndSeconds,
    double TimelineStartSeconds, double TimelineEndSeconds,
    string BreakReason, IReadOnlyList<ScriptLineResponse> Lines);

public sealed record ScriptLineResponse(
    string? SpeakerLabel, string Text, double StartSeconds, double EndSeconds);

/// <summary>
/// One import, for the history list. The attester's name and their free-text notes are
/// deliberately absent: they are personal data, and nothing on this screen needs them.
/// </summary>
public sealed record IngestSummaryResponse(
    string Id, string Source, string Status, string? ScriptId,
    int CueCount, string TimingSource,
    string? SourceTitle, string? CaptionLanguage, bool CaptionIsAutoGenerated,
    bool CaptionsOnly, string? RightsBasisCode,
    string? ToolName, string? ToolVersion,
    IReadOnlyList<string> Warnings, string? ErrorCode,
    DateTime CreatedAt, DateTime? CompletedAt);

/// <summary>
/// What one AI capability can do right now. Deliberately says WHY it is unavailable, so
/// the UI can grey a button out with an explanation instead of letting a user click
/// something that will fail. Carries no key material, and no base URL - a base URL is
/// operator configuration, not something a project screen needs.
/// </summary>
public sealed record AiCapabilityResponse(
    string Capability,
    string? ProviderId,
    string? Model,
    bool Available,
    string Reason,
    // Null when the provider has no configured ceiling, which is not the same as zero.
    long? DailyRemaining,
    IReadOnlyList<string> Chain);

public sealed record AiCapabilitiesResponse(IReadOnlyList<AiCapabilityResponse> Capabilities)
{
    /// <summary>True when nothing at all is configured - the app's supported default state.</summary>
    public bool AnyAvailable => Capabilities.Any(c => c.Available);
}

/// <summary>
/// One video clip in the library, with just enough measured detail to lay out a running
/// order without playing every file: how long it is, what shape it is, and whether it has
/// any sound.
/// </summary>
public sealed record ClipResponse(
    string Id, string Name, long FileSizeBytes,
    double? DurationSeconds, int? Width, int? Height, bool HasAudio, bool IsExport,
    DateTime CreatedAt, string? ProjectId = null);

public sealed record ClipOrderLineResponse(int Number, string Text, string? AssetId, string Match);

/// <summary>
/// A resolved running order. <c>AssetIds</c> is always a COMPLETE ordering of everything
/// that was sent, so it can be applied straight to the list; the diagnostics are there to
/// explain what was guessed, not to gate applying it.
/// </summary>
public sealed record ClipOrderResponse(
    IReadOnlyList<string> AssetIds,
    IReadOnlyList<ClipOrderLineResponse> Lines,
    IReadOnlyList<string> AppendedAssetIds,
    bool IsExact);

/// <summary>
/// Everything the clip screen needs in one request: the clips, the server's defaults, and
/// what this machine's renderer can actually do.
/// <para>
/// The capability flags exist so an option that would fail is greyed out with a reason
/// rather than offered and then quietly ignored - the same contract
/// <see cref="RendererStatusResponse"/> has for the project renderer.
/// </para>
/// </summary>
public sealed record ClipStudioResponse(
    IReadOnlyList<ClipResponse> Clips,
    IReadOnlyList<AssetResponse> LogoCandidates,
    IReadOnlyList<AssetResponse> MusicCandidates,
    string? DefaultWatermarkText,
    int MaxClips,
    int MaxMusicTracks,
    long MaxClipUploadBytes,
    long MaxImageOrAudioUploadBytes,
    bool RendererAvailable,
    string? UnavailableReason,
    bool TextWatermarkAvailable,
    bool LogoWatermarkAvailable,
    bool TransitionsAvailable,
    bool BlurredBackdropAvailable,
    int MaxAutoShortsCount,
    string? StudioDraftJson = null);

/// <summary>
/// What the storage bar fills against. <c>CapacitySource</c> is "quota" when an
/// administrator set one, "disk" when the bar falls back to the drive's size, and "none"
/// when neither is known. No paths: this one is shown to every user.
/// </summary>
public sealed record StorageSummaryResponse(
    string Provider,
    bool IsMeasurable,
    long UsedBytes,
    long? CapacityBytes,
    string CapacitySource,
    DateTimeOffset MeasuredAt);

public sealed record StorageFolderResponse(string Name, long Bytes, long Files);

/// <summary>The settings page's view: the summary plus where the space went.</summary>
public sealed record StorageDetailResponse(
    StorageSummaryResponse Summary,
    double? QuotaGb,
    long FileCount,
    long? DiskTotalBytes,
    long? DiskFreeBytes,
    IReadOnlyList<StorageFolderResponse> Folders);

/// <summary>Whether studio voices can be made, and whether AI voices (a person's sample) can too.</summary>
public sealed record StudioVoiceStatusResponse(bool Available, bool AiAvailable = false);

/// <summary>What GET /api/voiceover/voices reports: whether speech can be made, and in which voices.</summary>
public sealed record VoiceoverVoicesResponse(
    bool Available, string? ProviderId, string Reason, IReadOnlyList<VoiceoverVoiceResponse> Voices,
    IReadOnlyList<MyVoiceResponse> MyVoices, bool MyVoicesAvailable,
    IReadOnlyList<VoiceoverEngineResponse>? Engines = null,
    string? ReplicationEngine = null);

/// <summary>
/// A speech engine that is on and answering, in the configured order. <see cref="Models"/> is
/// empty for an engine with nothing to choose; <see cref="Model"/> is the one used by default.
/// <see cref="SupportsStyle"/>: it takes a delivery instruction ("warm and unhurried") with a line.
/// </summary>
public sealed record VoiceoverEngineResponse(
    string Id, string Name, bool RunsLocally, string? Model, IReadOnlyList<VoiceoverModelResponse> Models,
    bool SupportsStyle = false);

public sealed record VoiceoverModelResponse(string Id, string Label, string? Detail = null, bool Recommended = false);

/// <summary>What was heard in a dictated script, one line per spoken phrase.</summary>
public sealed record VoiceScriptDictationResponse(IReadOnlyList<string> Lines);

/// <summary>The script, rewritten to read aloud well. Shown to the user to keep or discard; never spoken unseen.</summary>
public sealed record VoiceScriptPolishResponse(string Script, string? ProviderId);

/// <summary>
/// A voice the user added from their own sample. The sample itself is never sent back.
/// <paramref name="Tuned"/>: the speech engine has a voice tuned from it, which speaks English lines directly.
/// <paramref name="GoogleEngine"/>: the hosted engine that has a copy replicated from it (sent with their
/// spoken consent), whose lines it can then speak; null when the voice is on this machine only.
/// </summary>
public sealed record MyVoiceResponse(
    string Id, string Name, string BaseVoiceId, double? DurationSeconds, DateTime CreatedAtUtc, bool Tuned,
    string? GoogleEngine = null, DateTime? GoogleConsentAtUtc = null);

public sealed record VoiceoverVoiceResponse(
    string Id, string Name, string? LanguageCode, string? Gender, string? Group = null);

/// <summary>
/// What is said in an audio or video asset. <paramref name="Language"/> is what the recognizer
/// detected, or the one asked for; null when neither is known. <paramref name="Truncated"/>: only
/// the first two hours were transcribed. <paramref name="SavedAsset"/> is the .srt kept, when asked.
/// </summary>
public sealed record MediaTranscriptResponse(
    IReadOnlyList<MediaTranscriptLineResponse> Lines,
    string Text,
    string SubRip,
    string? Language,
    string Provider,
    bool Truncated,
    AssetResponse? SavedAsset);

public sealed record MediaTranscriptLineResponse(double StartSeconds, double EndSeconds, string Text);
