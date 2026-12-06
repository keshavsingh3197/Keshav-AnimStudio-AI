using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.Json.Serialization;
using AnimStudio.Application.Clips;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Rendering;

namespace AnimStudio.Api.Contracts;

public sealed class TolerantDistributionIntentConverter : JsonConverter<DistributionIntent>
{
    public override DistributionIntent Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.String)
        {
            var str = reader.GetString();
            if (string.IsNullOrWhiteSpace(str)) return DistributionIntent.Personal;
            if (Enum.TryParse<DistributionIntent>(str, ignoreCase: true, out var result))
                return result;
            if (str.Contains("Social", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("Public", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("Web", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("YouTube", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("TikTok", StringComparison.OrdinalIgnoreCase))
                return DistributionIntent.Public;
            if (str.Contains("Monetiz", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("Commercial", StringComparison.OrdinalIgnoreCase) ||
                str.Contains("Business", StringComparison.OrdinalIgnoreCase))
                return DistributionIntent.Monetized;
            return DistributionIntent.Personal;
        }
        if (reader.TokenType == JsonTokenType.Number && reader.TryGetInt32(out var num))
        {
            return Enum.IsDefined(typeof(DistributionIntent), num) ? (DistributionIntent)num : DistributionIntent.Personal;
        }
        return DistributionIntent.Personal;
    }

    public override void Write(Utf8JsonWriter writer, DistributionIntent value, JsonSerializerOptions options)
    {
        writer.WriteStringValue(value.ToString());
    }
}

public sealed record CreateProjectRequest
{
    [Required, StringLength(120, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; init; }

    [Range(320, 3840)] public int Width { get; init; } = 1920;
    [Range(240, 2160)] public int Height { get; init; } = 1080;
    [Range(1, 60)] public int Fps { get; init; } = 30;

    [JsonConverter(typeof(TolerantDistributionIntentConverter))]
    public DistributionIntent DistributionIntent { get; init; } = DistributionIntent.Personal;

    /// <summary>The channel to publish under; its watermark is copied in. Null means the default.</summary>
    [StringLength(64)] public string? BrandChannelId { get; init; }

    /// <summary>"video" or "music"; null is a video.</summary>
    [AllowedValues(ProjectContentTypes.Video, ProjectContentTypes.Music, null)]
    public string? ContentType { get; init; }
}

/// <summary>A project's content type on the wire, and back.</summary>
public static class ProjectContentTypes
{
    public const string Video = "video";
    public const string Music = "music";

    public static ProjectContentType Parse(string? value) =>
        value == Music ? ProjectContentType.Music : ProjectContentType.Video;

    public static string Format(ProjectContentType type) => type == ProjectContentType.Music ? Music : Video;
}

/// <summary>A new brand channel, optionally starting as a copy of an existing one's look.</summary>
public sealed record CreateBrandChannelRequest
{
    [Required, StringLength(BrandChannel.MaxNameLength, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(64)] public string? CopyFromChannelId { get; init; }
    public bool IsComedyChannel { get; init; }
    public AnimStudio.Domain.Stories.ComedyToneStyle ComedyStyle { get; init; } = AnimStudio.Domain.Stories.ComedyToneStyle.Auto;
    public bool AutoInsertMidMemes { get; init; } = true;
}

public sealed record UpdateBrandChannelComedyRequest
{
    public bool IsComedyChannel { get; init; }
    public AnimStudio.Domain.Stories.ComedyToneStyle ComedyStyle { get; init; } = AnimStudio.Domain.Stories.ComedyToneStyle.Auto;
    public bool AutoInsertMidMemes { get; init; } = true;
}

/// <summary>A channel's whole cast, in order. Replaces what was there; an empty list clears it.</summary>
public sealed record UpdateBrandChannelCastRequest
{
    [System.ComponentModel.DataAnnotations.MaxLength(AnimStudio.Domain.Rendering.ChannelCast.MaxMembers * 2)]
    public List<ChannelCastMemberRequest> Members { get; init; } = [];
}

public sealed record ChannelCastMemberRequest
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.MaxLength(64)]
    public string VaultCharacterId { get; init; } = string.Empty;
    public bool IsMain { get; init; }
}

public sealed record RenameBrandChannelRequest
{
    [Required, StringLength(BrandChannel.MaxNameLength, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;
}

public sealed record RightsAttestationRequest
{
    public bool IsOwnerOrLicensed { get; init; }

    /// <summary>One of RightsBasis's values; validated server-side against that closed set.</summary>
    [Required, StringLength(40)]
    public string BasisCode { get; init; } = string.Empty;

    [StringLength(1000)] public string? BasisNotes { get; init; }
    [StringLength(200)] public string? AttestedByName { get; init; }
    [StringLength(40)] public string? AcceptedTermsVersion { get; init; }
}

public sealed record CreateIngestRequest
{
    /// <summary>PastedText, SubtitleFile or YouTubeCaptions.</summary>
    [Required, StringLength(30)]
    public string Source { get; init; } = "PastedText";

    [StringLength(2048)] public string? Url { get; init; }
    [StringLength(400_000)] public string? Text { get; init; }
    /// <summary>An uploaded subtitle asset in this project, for the SubtitleFile source.</summary>
    [StringLength(64)] public string? SubtitleAssetId { get; init; }
    [StringLength(64)] public string? MediaAssetId { get; init; }

    /// <summary>Honoured only if the server also allows media download.</summary>
    public bool IncludeMedia { get; init; }

    [StringLength(80)] public string? IdempotencyKey { get; init; }

    public RightsAttestationRequest? RightsAttestation { get; init; }
}

/// <summary>
/// What the character looks like. Not used by the renderer - the sprites are - but it is
/// the description an image generator would be given later, and it is where a user records
/// the design they drew the sprites from.
/// </summary>
public sealed record CharacterAppearanceRequest
{
    [Range(0, 200)] public int? Age { get; init; }
    [StringLength(60)] public string? Gender { get; init; }
    [StringLength(120)] public string? Hair { get; init; }
    [StringLength(200)] public string? Clothes { get; init; }
    [StringLength(1000)] public string? AdditionalDetails { get; init; }
}

public sealed record CreateCharacterRequest
{
    [Required, StringLength(80, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(1000)] public string? Description { get; init; }
    public List<string> Aliases { get; init; } = [];

    [StringLength(64)] public string? ClosedMouthAssetId { get; init; }
    [StringLength(64)] public string? OpenMouthAssetId { get; init; }

    /// <summary>Hex colour used for this character's subtitles, e.g. "#FFE164".</summary>
    [StringLength(9)] public string? SubtitleColorHex { get; init; }

    public CharacterAppearanceRequest? Appearance { get; init; }

    /// <summary>Null leaves the voice as it is; <c>Enabled = false</c> clears it.</summary>
    public CharacterVoiceRequest? Voice { get; init; }
}

/// <summary>The ranges are checked again by the editing service, which owns the rules.</summary>
public sealed record CharacterVoiceRequest
{
    public bool Enabled { get; init; }
    [StringLength(40)] public string? Preset { get; init; }
    [Range(-12, 12)] public double PitchSemitones { get; init; }
    [Range(-6, 6)] public double SizeSemitones { get; init; }
    [Range(-12, 12)] public double BassDecibels { get; init; }
    [Range(-12, 12)] public double TrebleDecibels { get; init; }
    [Range(0, 1)] public double Drive { get; init; }
    [Range(0, 1)] public double Robot { get; init; }
    [Range(20, 400)] public double RobotHertz { get; init; } = 60;
    public bool Radio { get; init; }
    [Range(0, 1)] public double Echo { get; init; }
    [Range(0, 1)] public double Reverb { get; init; }
    [StringLength(64)] public string? AiSampleAssetId { get; init; }
    public bool AiSampleConsent { get; init; }
}

public sealed record AssignSceneBackgroundRequest
{
    [Required, StringLength(64)] public string AssetId { get; init; } = string.Empty;
}

public sealed record UpdateProjectRequest
{
    public bool? IsPinned { get; init; }
    [StringLength(3_000_000)] public string? CustomThumbnail { get; init; }
    [Required, StringLength(120, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; init; }

    [Range(320, 3840)] public int Width { get; init; } = 1920;
    [Range(240, 2160)] public int Height { get; init; } = 1080;
    [Range(1, 60)] public int Fps { get; init; } = 30;

    [JsonConverter(typeof(TolerantDistributionIntentConverter))]
    public DistributionIntent DistributionIntent { get; init; } = DistributionIntent.Personal;
    public bool AcceptShareAlikeObligation { get; init; }

    /// <summary>Null clears the music bed.</summary>
    [StringLength(64)] public string? BackgroundMusicAssetId { get; init; }

    [Range(0, 2)] public double BackgroundMusicVolume { get; init; } = 0.18;

    public WatermarkRequest? DefaultWatermark { get; init; }
    public OutroRequest? DefaultOutro { get; init; }

    /// <summary>Null leaves the channel unchanged; "default" (or blank) picks the default channel.</summary>
    [StringLength(64)] public string? BrandChannelId { get; init; }

    /// <summary>"video" or "music". Null leaves it unchanged.</summary>
    [AllowedValues(ProjectContentTypes.Video, ProjectContentTypes.Music, null)]
    public string? ContentType { get; init; }

    /// <summary>True: use the channel's watermark live; false: DefaultWatermark is custom. Null: unchanged.</summary>
    public bool? FollowChannelWatermark { get; init; }

    /// <summary>Seconds an image plays when added to the timeline. Null: unchanged; 0: use the studio-wide default.</summary>
    [Range(0, ImageDurationLimits.Max)] public double? DefaultImageDurationSeconds { get; init; }

    /// <summary>Sub-projects only. Null leaves unchanged.</summary>
    public bool? UseSharedAssets { get; init; }
}

public sealed record CreateSubProjectRequest
{
    [Required, StringLength(120, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; init; }

    public bool UseSharedAssets { get; init; } = true;

    /// <summary>Also copy the parent's own files into the new sub-project (independent of the parent afterwards).</summary>
    public bool CopyAssets { get; init; }
}

public sealed record SetParentProjectRequest
{
    /// <summary>The project to go under; null or empty makes this one top-level again.</summary>
    [StringLength(64)] public string? ParentProjectId { get; init; }

    /// <summary>"share" (live link, the default), "copy" (independent copies of the parent's files) or "none".</summary>
    [RegularExpression("^(share|copy|none)$")] public string AssetMode { get; init; } = "share";
}

public sealed record CreateSceneRequest
{
    [StringLength(200)] public string? Title { get; init; }
    [StringLength(2000)] public string? Description { get; init; }

    [Range(0.04, 3600)] public double DurationSeconds { get; init; } = 5;

    [StringLength(64)] public string? BackgroundAssetId { get; init; }

    /// <summary>Insert directly after this scene. Null appends to the end.</summary>
    [StringLength(64)] public string? AfterSceneId { get; init; }
}

/// <summary>
/// A full replacement of the scene's own shape. Dialogue, staging, background and audio
/// are edited through their own endpoints, so a save from the scene form cannot wipe them.
/// </summary>
public sealed record UpdateSceneRequest
{
    [StringLength(200)] public string? Title { get; init; }
    [StringLength(2000)] public string? Description { get; init; }

    [Range(0.04, 3600)] public double DurationSeconds { get; init; } = 5;

    public BackgroundEffect BackgroundEffect { get; init; } = BackgroundEffect.None;
    [Range(0, 1)] public double Intensity { get; init; } = 0.12;
    public Easing Easing { get; init; } = Easing.Linear;

    [Range(0, 60)] public double FadeInSeconds { get; init; }
    [Range(0, 60)] public double FadeOutSeconds { get; init; }

    public SceneTransition Transition { get; init; } = SceneTransition.None;
    [Range(0, 60)] public double TransitionDurationSeconds { get; init; }
}

public sealed record ReorderScenesRequest
{
    /// <summary>Every scene in the project, in the order they should play.</summary>
    [Required, MinLength(1)]
    public List<string> SceneIds { get; init; } = [];
}

public sealed record UpsertDialogueRequest
{
    [StringLength(64)] public string? SpeakerCharacterId { get; init; }

    [Required, StringLength(1000, MinimumLength = 1)]
    public string Text { get; init; } = string.Empty;

    [Range(0, 3600)] public double StartSeconds { get; init; }
    [Range(0, 3600)] public double EndSeconds { get; init; }
}

public sealed record UpsertPlacementRequest
{
    [Required, StringLength(64)]
    public string CharacterId { get; init; } = string.Empty;

    public Anchor Anchor { get; init; } = Anchor.BottomCenter;

    [Range(0.05, 2)] public double HeightFraction { get; init; } = 0.70;
    [Range(-1, 1)] public double OffsetXFraction { get; init; }
    [Range(-1, 1)] public double OffsetYFraction { get; init; }

    public bool FlipHorizontal { get; init; }
    [Range(-100, 100)] public int ZOrder { get; init; }

    public SpriteEntrance Entrance { get; init; } = SpriteEntrance.None;
    [Range(0, 60)] public double EntranceDurationSeconds { get; init; }

    /// <summary>Null for both means "on screen for the whole scene".</summary>
    [Range(0, 3600)] public double? PresenceStartSeconds { get; init; }
    [Range(0, 3600)] public double? PresenceEndSeconds { get; init; }
}

public sealed record SetSceneAudioRequest
{
    /// <summary>Null clears this scene's audio.</summary>
    [StringLength(64)] public string? AssetId { get; init; }

    /// <summary>Window on the SOURCE media clock. Null keeps what the import recorded.</summary>
    [Range(0, 86400)] public double? SliceStartSeconds { get; init; }
    [Range(0, 86400)] public double? SliceEndSeconds { get; init; }
}

public sealed record AssignAssetRequest
{
    [Required, StringLength(64)] public string AssetId { get; init; } = string.Empty;
}

public sealed record DuplicateProjectRequest
{
    [StringLength(120)] public string? Name { get; init; }
}

public sealed record BatchSceneStyleRequest
{
    public BackgroundEffect? BackgroundEffect { get; init; }
    public bool RandomizeMotion { get; init; }
    [Range(0, 1)] public double? Intensity { get; init; }
    public Easing? Easing { get; init; }
    public SceneTransition? Transition { get; init; }
    [Range(0, 60)] public double? TransitionDurationSeconds { get; init; }
    [Range(0.5, 3600)] public double? DurationSeconds { get; init; }
}

/// <summary>
/// A watermark, as the client describes it.
/// <para>
/// Deliberately carries no <c>[Range]</c> attributes. The domain clamps every one of these
/// numbers into a range that still produces a legible mark, and clamping is the kinder
/// answer: a slider that stops at its limit is better than a submit that is refused with a
/// message about a fraction the user never typed.
/// </para>
/// </summary>
public sealed record WatermarkRequest
{
    public WatermarkKind Kind { get; init; } = WatermarkKind.None;

    /// <summary>Reduced to a single printable line server-side before it is stored.</summary>
    [StringLength(200)] public string? Text { get; init; }

    [StringLength(64)] public string? LogoAssetId { get; init; }

    public WatermarkPosition Position { get; init; } = WatermarkPosition.TopRight;

    public double Opacity { get; init; } = 0.8;
    public double HeightFraction { get; init; } = WatermarkSettings.DefaultHeightFraction;
    public double MarginFraction { get; init; } = WatermarkSettings.DefaultMarginFraction;

    [StringLength(7)] public string? ColorHex { get; init; }

    public double BackplateOpacity { get; init; } = 0.3;

    public WatermarkSettings ToSettings() => new()
    {
        Kind = Kind,
        Text = Text,
        LogoAssetId = LogoAssetId,
        Position = Position,
        Opacity = Opacity,
        HeightFraction = HeightFraction,
        MarginFraction = MarginFraction,
        ColorHex = ColorHex ?? "#FFFFFF",
        BackplateOpacity = BackplateOpacity
    };
}

public sealed record OutroRequest
{
    public OutroKind Kind { get; init; } = OutroKind.None;

    [StringLength(64)]
    public string? AssetId { get; init; }

    [Range(1.0, 30.0)]
    public double DurationSeconds { get; init; } = 4.0;

    public SceneTransition Transition { get; init; } = SceneTransition.Fade;

    [Range(0, 120)]
    public int TransitionDurationFrames { get; init; } = 15;

    [StringLength(64)]
    public string? QrAssetId { get; init; }

    [StringLength(OutroSettings.MaxHeadlineLength)]
    public string? Headline { get; init; }

    [StringLength(OutroSettings.MaxSubtextLength)]
    public string? Subtext { get; init; }

    /// <summary>Optional second-language lines, drawn under the headline and the subtext.</summary>
    [StringLength(OutroSettings.MaxHeadlineLength)]
    public string? HeadlineSecondary { get; init; }

    [StringLength(OutroSettings.MaxSubtextLength)]
    public string? SubtextSecondary { get; init; }

    [RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string? BackgroundHex { get; init; }

    [RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string? TextHex { get; init; }

    public EndCardAnimation Animation { get; init; } = EndCardAnimation.Rise;

    public OutroSettings ToSettings() => new()
    {
        Kind = Kind,
        AssetId = AssetId,
        DurationSeconds = DurationSeconds,
        Transition = Transition,
        TransitionDurationFrames = TransitionDurationFrames,
        QrAssetId = QrAssetId,
        Headline = Headline,
        Subtext = Subtext,
        HeadlineSecondary = HeadlineSecondary,
        SubtextSecondary = SubtextSecondary,
        BackgroundHex = BackgroundHex ?? "#101828",
        TextHex = TextHex ?? "#FFFFFF",
        Animation = Animation
    };
}

/// <summary>
/// A running order to check. <c>AssetIds</c> is the current selection, in its current
/// order; <c>Text</c> is what the user pasted. Sending the selection matters: the point is
/// to order the clips that were CHOSEN, not to search the whole library.
/// </summary>
public sealed record ClipOrderRequest
{
    [MaxLength(ClipMergeSpec.MaxClips)]
    public List<string> AssetIds { get; init; } = [];

    [StringLength(ClipOrderLimits.MaxTextLength)]
    public string? Text { get; init; }
}

/// <summary>Every video clip in its saved Video editor order.</summary>
public sealed record SaveClipOrderRequest
{
    [Required, MaxLength(ClipMergeSpec.MaxClips)]
    public List<string> AssetIds { get; init; } = [];
}

/// <summary>Full timeline, overlays, audio cues and state from Clip Studio.</summary>
public sealed record SaveStudioDraftRequest
{
    [Required]
    public string DraftJson { get; init; } = string.Empty;
}

/// <summary>Just a set of clips, for an action that needs no other parameters.</summary>
public sealed record ClipIdsRequest
{
    [Required, MinLength(1), MaxLength(ClipMergeSpec.MaxClips)]
    public List<string> AssetIds { get; init; } = [];
}

/// <summary>One junction's transition, in seconds. Position in the list IS the gap it names.</summary>
public sealed record ClipJunctionRequest
{
    public SceneTransition Transition { get; init; } = SceneTransition.None;

    [Range(0, 3)] public double TransitionSeconds { get; init; }

    [Range(0, 3)] public double LeadInSeconds { get; init; }
    [Range(0, 3)] public double TailOutSeconds { get; init; }
    public bool FreezeHead { get; init; }
    public bool FreezeTail { get; init; }
}


/// <summary>One music (or other audio) clip placed at its own point on the timeline.</summary>
public sealed record TimedMusicClipRequest
{
    [Required, StringLength(64)] public string AssetId { get; init; } = string.Empty;

    [Range(0, 86400)] public double StartSeconds { get; init; }
    [Range(0, ClipAudioSpec.MaxGain)] public double Volume { get; init; } = 0.5;
    [Range(0, 86400)] public double? TrimStartSeconds { get; init; }
    [Range(0, 86400)] public double? TrimEndSeconds { get; init; }

    /// <summary>A voiceover line (A1): it leads the mix, so music ducks under it and it never ducks itself.</summary>
    public bool IsVoiceover { get; init; }
}

/// <summary>
/// One clip's sound. Position in the list IS the clip it names, so a list either covers
/// every clip in the running order or is left out entirely.
/// </summary>
public sealed record ClipAudioRequest
{
    /// <summary>The clip's OWN audio. 1 as recorded, 0 silent, above 1 a boost.</summary>
    [Range(0, ClipAudioSpec.MaxGain)] public double Volume { get; init; } = 1.0;

    /// <summary>A sound for this clip alone - a voice-over, a sting, a music change.</summary>
    [StringLength(64)] public string? AudioAssetId { get; init; }

    [Range(0, ClipAudioSpec.MaxGain)] public double AudioVolume { get; init; } = 1.0;

    /// <summary>Optional window on the SOURCE file. Null on either end plays from/to the end.</summary>
    [Range(0, 86400)] public double? TrimStartSeconds { get; init; }
    [Range(0, 86400)] public double? TrimEndSeconds { get; init; }

    /// <summary>Plays that sound OVER the clip's own audio rather than instead of it.</summary>
    public bool KeepOriginalAudio { get; init; }

    /// <summary>Uses the clip for its sound only: the picture is blanked to the backdrop colour.</summary>
    public bool HideVideo { get; init; }
}

/// <summary>
/// One stretch of the finished timeline over which the music plays at a reduced level.
/// <para>
/// Ducking the MUSIC cannot be folded into a clip's own volume the way ducking the clip can,
/// so the client sends the windows its overlap rules resolved to and the graph builds a gain
/// envelope from them. Windows arrive already merged and in timeline order.
/// </para>
/// </summary>
public sealed record MusicDuckWindowRequest
{
    [Range(0, 86400)] public double StartSeconds { get; init; }
    [Range(0, 86400)] public double EndSeconds { get; init; }

    /// <summary>Multiplier applied to the music across the window. 1 is no duck, 0 silence.</summary>
    [Range(0, 1)] public double Level { get; init; } = 1.0;
}

/// <summary>A blank stretch in the running order, where a slotted image, overlay video or title plays.</summary>
public sealed record ClipSlotRequest
{
    /// <summary>How many clips play before it: 0 is before the first, the clip count after the last.</summary>
    [Range(0, ClipMergeSpec.MaxClips)] public int BeforeClipIndex { get; init; }

    [Range(0, ClipMergeSpec.MaxSlotSeconds)] public double Seconds { get; init; }
}

/// <summary>
/// One video built from several clips. The order of <c>AssetIds</c> IS the running order -
/// there is no separate sequence field that could disagree with it.
/// </summary>
public sealed record ClipMergeRequest
{
    [MaxLength(200)]
    public string? ExportName { get; init; }

    /// <summary>The shared topic (content calendar topic) this export is for.</summary>
    [RegularExpression("^[A-Za-z0-9_-]{1,64}$")] public string? TopicId { get; init; }
    /// <summary>
    /// Empty for a cut of pictures, titles or music alone, whose <c>Slots</c> are the
    /// picture; the service refuses a request with neither.
    /// </summary>
    [Required, MaxLength(ClipMergeSpec.MaxClips)]
    public List<string> AssetIds { get; init; } = [];

    public ClipFit Fit { get; init; } = ClipFit.Contain;

    /// <summary>Colour of the Contain bars, <c>#rrggbb</c>. Null is black.</summary>
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? BackgroundColor { get; init; }

    [Range(360, 3840)] public int? OutputWidth { get; init; }
    [Range(360, 3840)] public int? OutputHeight { get; init; }

    /// <summary>Fast, High (the default) or Best - see <see cref="ExportQuality"/>.</summary>
    [EnumDataType(typeof(ExportQuality))]
    public ExportQuality Quality { get; init; } = ExportQuality.High;

    public SceneTransition Transition { get; init; } = SceneTransition.None;

    [Range(0, 3)] public double TransitionSeconds { get; init; }

    /// <summary>
    /// One entry per gap between consecutive clips, overriding the transition above for
    /// that gap only. Null means every gap uses the uniform pair above.
    /// </summary>
    public List<ClipJunctionRequest>? Junctions { get; init; }

    /// <summary>Drops the clips' own sound. Only sensible with a music bed underneath.</summary>
    public bool MuteClipAudio { get; init; }

    [StringLength(64)] public string? BackgroundMusicAssetId { get; init; }

    [Range(0, ClipAudioSpec.MaxGain)] public double BackgroundMusicVolume { get; init; } = 0.18;

    /// <summary>Extra music clips, each starting at its own point on the finished timeline.</summary>
    [MaxLength(ClipMergeSpec.MaxMusicTracks)]
    public List<TimedMusicClipRequest> MusicTracks { get; init; } = [];

    /// <summary>
    /// Where the music steps back under the clips above it. Empty means the music holds one
    /// level throughout.
    /// </summary>
    [MaxLength(ClipMergeSpec.MaxDuckWindows)]
    public List<MusicDuckWindowRequest> MusicDuckWindows { get; init; } = [];

    /// <summary>
    /// One entry per clip, setting how loud each clip's own sound is and giving any of
    /// them a sound of its own. Null means every clip plays as recorded.
    /// </summary>
    [MaxLength(ClipMergeSpec.MaxClips)]
    public List<ClipAudioRequest>? ClipAudio { get; init; }

    public WatermarkRequest Watermark { get; init; } = new();
    /// <summary>
    /// End the video with the saved outro or QR end card. Only the switch is accepted: the
    /// card itself always comes from the project or studio settings.
    /// </summary>
    public bool IncludeOutro { get; init; }

    /// <summary>
    /// Seconds to hold the last clip's final frame before the end card, so the card starts
    /// after music or text that runs on past the clips instead of over it.
    /// </summary>
    [Range(0, 600)] public double OutroHoldSeconds { get; init; }

    /// <summary>Level the finished mix to YouTube's loudness target (-14 LUFS), so it plays as loud as other videos.</summary>
    public bool YouTubeLoudness { get; init; }

    public List<TimelineItemRequest>? TimelineItems { get; init; }

    /// <summary>
    /// Blank stretches the cut opens for images, overlay videos and text that take their own
    /// slot. Null means the clips play back to back.
    /// </summary>
    [MaxLength(ClipMergeSpec.MaxClips + 1)]
    public List<ClipSlotRequest>? Slots { get; init; }

    /// <summary>Copy the finished export to Google Drive as soon as it has rendered.</summary>
    public bool SaveToDrive { get; init; }

    /// <summary>Whose Drive and folder: the channel's own Drive, or its folder on the personal one. Null is the personal Drive.</summary>
    [RegularExpression("^UC[A-Za-z0-9_-]{22}$")] public string? DriveChannelId { get; init; }

    /// <summary>A folder for this export; empty uses the channel's (or the Drive's) default.</summary>
    [StringLength(100)] public string? DriveFolderName { get; init; }
}

/// <summary>
/// A batch of different shorts cut automatically from chosen clips, pictures and lines.
/// Ids are checked against the project server-side; the bounds here only stop an
/// oversized request before it is read any further.
/// </summary>
public sealed record AutoShortsRequest
{
    [Required, MinLength(1), MaxLength(AutoShortPlanner.MaxSources)]
    public List<string> SourceAssetIds { get; init; } = [];

    /// <summary>Hooks and captions, one per entry; dealt out at random across the batch.</summary>
    [MaxLength(AutoShortPlanner.MaxLines)]
    public List<string> Lines { get; init; } = [];

    /// <summary>Music beds; each short takes one, rotating through them.</summary>
    [MaxLength(AutoShortPlanner.MaxMusic)]
    public List<string> MusicAssetIds { get; init; } = [];

    /// <summary>How many shorts; 0 with the Spread layout makes as many as it takes to use every pick once.</summary>
    [Range(0, AutoShortPlanner.MaxCount)] public int Count { get; init; } = 3;

    /// <summary>The exact length with FitLength; the most any short may run with the other layouts.</summary>
    [Range(AutoShortPlanner.MinTargetSeconds, AutoShortPlanner.MaxTargetSeconds)]
    public double TargetSeconds { get; init; } = 30;

    /// <summary>How the picks are shared out between the shorts.</summary>
    [EnumDataType(typeof(AutoShortLayout))] public AutoShortLayout Layout { get; init; } = AutoShortLayout.FitLength;

    /// <summary>How long each picture stays on screen when AutoImageDuration is off.</summary>
    [Range(AutoShortPlanner.MinImageSeconds, AutoShortPlanner.MaxImageSeconds)]
    public double ImageSeconds { get; init; } = AutoShortPlanner.DefaultImageSeconds;

    /// <summary>When true, picks picture hold automatically from target length, asset mix, and style pace.</summary>
    public bool? AutoImageDuration { get; init; }

    /// <summary>Longest stretch of one video (Spread and AllInEach); null plays each in full.</summary>
    [Range(AutoShortPlanner.MinShotSeconds, AutoShortPlanner.MaxTargetSeconds)]
    public double? MaxClipSeconds { get; init; }

    /// <summary>Every short runs exactly TargetSeconds with Spread and AllInEach too; FitLength always does.</summary>
    public bool ExactLength { get; init; }

    /// <summary>Play every video start to finish: never trimmed, split or reused for another stretch.</summary>
    public bool KeepClipsWhole { get; init; }

    /// <summary>Bands above and below the footage, title, numbered parts, quiz or poll, call to action and memes.</summary>
    public AutoShortPackagingRequest Packaging { get; init; } = new();

    /// <summary>Project pictures and clips (usually from the effects library's memes) to pop over the footage.</summary>
    [MaxLength(AutoShortPackager.MaxMemes)]
    public List<string> MemeAssetIds { get; init; } = [];

    /// <summary>Where each short's videos go: anywhere, one to open on, or all of them first.</summary>
    [EnumDataType(typeof(AutoShortOrder))] public AutoShortOrder Order { get; init; } = AutoShortOrder.Shuffle;

    [EnumDataType(typeof(AutoShortStyle))] public AutoShortStyle Style { get; init; } = AutoShortStyle.Mixed;
    [EnumDataType(typeof(AutoShortTextMode))] public AutoShortTextMode TextMode { get; init; } = AutoShortTextMode.Hook;

    public bool Transitions { get; init; } = true;
    [EnumDataType(typeof(SceneTransition))] public SceneTransition? TransitionOverride { get; init; }
    [Range(0.2, 2.0)] public double? TransitionSeconds { get; init; }
    public bool Motion { get; init; } = true;
    [EnumDataType(typeof(AutoShortAtmosphere))] public AutoShortAtmosphere Atmosphere { get; init; } = AutoShortAtmosphere.Auto;
    public bool KeepClipAudio { get; init; } = true;

    [StringLength(180)] public string? ExportName { get; init; }

    [Range(360, 3840)] public int Width { get; init; } = 1080;
    [Range(360, 3840)] public int Height { get; init; } = 1920;

    [EnumDataType(typeof(ClipFit))] public ClipFit Fit { get; init; } = ClipFit.BlurredBackdrop;
    [EnumDataType(typeof(ExportQuality))] public ExportQuality Quality { get; init; } = ExportQuality.High;

    public WatermarkRequest Watermark { get; init; } = new();
    public bool IncludeOutro { get; init; }

    /// <summary>Same seed, same batch. Null draws a fresh one.</summary>
    public int? Seed { get; init; }

    /// <summary>Copy each short to Google Drive as soon as it has rendered.</summary>
    public bool SaveToDrive { get; init; }

    /// <summary>Whose Drive and folder: the channel's own Drive, or its folder on the personal one. Null is the personal Drive.</summary>
    [RegularExpression("^UC[A-Za-z0-9_-]{22}$")] public string? DriveChannelId { get; init; }

    /// <summary>A folder for this batch; empty uses the channel's (or the Drive's) default.</summary>
    [StringLength(100)] public string? DriveFolderName { get; init; }

    /// <summary>The shared topic every short of the batch is for; its Drive copies are filed under it.</summary>
    [RegularExpression("^[A-Za-z0-9_-]{1,64}$")] public string? TopicId { get; init; }
}

/// <summary>The dressing Auto Shorts puts around the footage; see <see cref="AutoShortPackaging"/>.</summary>
public sealed record AutoShortPackagingRequest
{
    /// <summary>"none", "auto" (a different design per short) or a design id.</summary>
    [RegularExpression("^[a-z0-9-]{1,32}$")] public string Design { get; init; } = "none";

    [EnumDataType(typeof(AutoShortTopMode))] public AutoShortTopMode Top { get; init; }
    [EnumDataType(typeof(AutoShortLanguage))] public AutoShortLanguage Language { get; init; }

    [StringLength(AutoShortPackager.MaxTitleLength)] public string? Title { get; init; }

    public bool NumberParts { get; init; }
    [EnumDataType(typeof(AutoShortPartLabel))] public AutoShortPartLabel PartLabel { get; init; }
    public bool CountDown { get; init; }

    public bool CallToAction { get; init; }
    [StringLength(AutoShortPackager.MaxCallToActionLength)] public string? CallToActionText { get; init; }

    [RegularExpression("^@?[A-Za-z0-9._-]{1,40}$")] public string? ChannelHandle { get; init; }

    /// <summary>"question | answer", one per entry.</summary>
    [MaxLength(AutoShortPackager.MaxQuizLines)]
    public List<string> QuizLines { get; init; } = [];

    [Range(0, AutoShortPackager.MaxMemesPerShort)] public int MemesPerShort { get; init; }

    public AutoShortPackaging ToPackaging() => new()
    {
        Design = AutoShortPackager.CleanDesignId(Design),
        Top = Top,
        Language = Language,
        Title = Title,
        NumberParts = NumberParts,
        PartLabel = PartLabel,
        CountDown = CountDown,
        CallToAction = CallToAction,
        CallToActionText = CallToActionText,
        ChannelHandle = ChannelHandle,
        QuizLines = [.. QuizLines.Where(l => !string.IsNullOrWhiteSpace(l)).Select(l => l.Length > 200 ? l[..200] : l)],
        MemesPerShort = MemesPerShort,
    };
}

public sealed record TimelineItemTextStyleRequest
{
    /// <summary>Pixels on a frame whose short side is 360; scaled to the real canvas.</summary>
    [Range(TextOverlayLayout.MinFontSize, TextOverlayLayout.MaxFontSize)]
    public double FontSize { get; init; } = 36;
    [StringLength(32)] public string Color { get; init; } = "#ffffff";
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? AccentColor { get; init; }
    [StringLength(32)] public string BackgroundColor { get; init; } = "rgba(0,0,0,0.6)";
    [RegularExpression("^(top|center|bottom|custom)$")]
    [StringLength(16)] public string Position { get; init; } = "bottom";

    /// <summary>Centre of the text, in percent of the frame. Used with Position custom.</summary>
    [Range(0, 100)] public double? X { get; init; }
    [Range(0, 100)] public double? Y { get; init; }

    [RegularExpression("^(none|box|band)$")] public string? BoxStyle { get; init; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? BoxColor { get; init; }
    [Range(0, 1)] public double? BoxOpacity { get; init; }
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? OutlineColor { get; init; }
    [Range(0, TextOverlayLayout.MaxOutlineWidth)] public double OutlineWidth { get; init; }
    public bool Shadow { get; init; }
    public bool Uppercase { get; init; }

    /// <summary>A full-frame card behind the text; null draws none.</summary>
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? CardColor { get; init; }
    [Range(0, 1)] public double? CardOpacity { get; init; }
    [RegularExpression("^(none|fade|vignette)$")] public string? CardEffect { get; init; }

    [StringLength(32)] public string? TransitionIn { get; init; } = "fade";
    public double TransitionInDuration { get; init; } = 0.5;
    [StringLength(32)] public string? TransitionOut { get; init; } = "fade";
    public double TransitionOutDuration { get; init; } = 0.5;
}

public sealed record TimelineItemTransformRequest
{
    public double Scale { get; init; } = 1.0;

    /// <summary>Overlay width in percent of the canvas width; replaces Scale when set.</summary>
    [Range(1, 100)] public double? WidthPercent { get; init; }

    /// <summary>Normalized percentage offset [-50, 50] from canvas centre on X axis.</summary>
    public double X { get; init; }

    /// <summary>Normalized percentage offset [-50, 50] from canvas centre on Y axis.</summary>
    public double Y { get; init; }

    public double Opacity { get; init; } = 1.0;

    /// <summary>Clockwise rotation in degrees.</summary>
    public double Rotation { get; init; }

    /// <summary>Crop percentages [0–99] from each edge.</summary>
    public double CropLeft { get; init; }
    public double CropRight { get; init; }
    public double CropTop { get; init; }
    public double CropBottom { get; init; }

    /// <summary>Request video stabilization for this clip.</summary>
    public bool Stabilization { get; init; }

    /// <summary>Image and video overlays: rect, rounded or circle.</summary>
    [RegularExpression("^(rect|rounded|circle)$")] public string? Shape { get; init; }

    /// <summary>Ring drawn inside the overlay's edge, in 360-reference pixels like text sizes.</summary>
    [Range(0, MediaOverlayShape.MaxBorderWidth)] public double BorderWidth { get; init; }

    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? BorderColor { get; init; }

    /// <summary>Width / height of the overlay after its crop, so a shaped overlay is scaled to a known size.</summary>
    [Range(MediaOverlayShape.MinAspectRatio, MediaOverlayShape.MaxAspectRatio)] public double? AspectRatio { get; init; }

    /// <summary>Image clips: camera move over the still.</summary>
    [RegularExpression("^(none|zoom-in|zoom-out|pan-left|pan-right|pan-up|pan-down|drift|handheld|breathe)$")]
    public string? Motion { get; init; }

    [Range(CinematicImageSettings.MinIntensity, CinematicImageSettings.MaxIntensity)]
    public double MotionIntensity { get; init; } = CinematicImageSettings.DefaultIntensity;

    [RegularExpression("^(ease|linear)$")] public string? MotionEasing { get; init; }

    /// <summary>Where a zoom heads, in percent of the image.</summary>
    [Range(0, 100)] public double FocusX { get; init; } = 50;
    [Range(0, 100)] public double FocusY { get; init; } = 50;

    /// <summary>Image clips: colour grade.</summary>
    [RegularExpression("^(none|cinematic|warm|cool|vintage|noir|vivid|matte)$")]
    public string? Look { get; init; }

    public bool Vignette { get; init; }
    public bool Grain { get; init; }
    public bool CinemaBars { get; init; }

    /// <summary>Existing marks to wipe from the source frame before our own is drawn.</summary>
    [MaxLength(EraseRegionSpec.MaxPerClip)]
    public List<EraseRegionRequest>? EraseRegions { get; init; }

    [StringLength(32)] public string? TransitionIn { get; init; } = "fade";
    public double TransitionInDuration { get; init; } = 0.5;
    [StringLength(32)] public string? TransitionOut { get; init; } = "fade";
    public double TransitionOutDuration { get; init; } = 0.5;
}

/// <summary>One rectangle to erase, in percent of the clip's source frame.</summary>
public sealed record EraseRegionRequest
{
    [Range(0, 100)] public double X { get; init; }
    [Range(0, 100)] public double Y { get; init; }
    [Range(EraseRegionSpec.MinSizePercent, 100)] public double Width { get; init; } = 20;
    [Range(EraseRegionSpec.MinSizePercent, 100)] public double Height { get; init; } = 10;
    [EnumDataType(typeof(EraseStyle))] public EraseStyle Style { get; init; } = EraseStyle.Blur;
    [RegularExpression("^#[0-9a-fA-F]{6}$")] public string? FillColor { get; init; }
    [Range(0, 100)] public double Strength { get; init; } = EraseRegionSpec.DefaultStrength;
    [Range(0, 100)] public double Feather { get; init; } = EraseRegionSpec.DefaultFeather;
    [Range(0, 100)] public double Opacity { get; init; } = 100;
    [EnumDataType(typeof(EraseSource))] public EraseSource Source { get; init; } = EraseSource.Auto;
    public bool KeepCornerMark { get; init; }
}

public sealed record TimelineItemRequest
{
    public string Id { get; init; } = string.Empty;
    public string Type { get; init; } = "video";
    public string TrackId { get; init; } = "V1";
    public double StartTime { get; init; }
    public double Duration { get; init; }
    public string Src { get; init; } = string.Empty;
    public string? Name { get; init; }
    public TimelineItemTransformRequest? Transform { get; init; }
    public TimelineItemTextStyleRequest? TextStyle { get; init; }
    public double? Volume { get; init; }
    public double? TrimStartSeconds { get; init; }
    public double? TrimEndSeconds { get; init; }
    public CelebrationRequest? Celebration { get; init; }
}

/// <summary>Type "celebration" on the FX1 lane; the kind travels as the item's Src.</summary>
public sealed record CelebrationRequest
{
    [StringLength(16)] public string? Mode { get; init; }
    [Range(1, 100)] public int? Density { get; init; }
    [Range(0.5, 2.0)] public double? Size { get; init; }
    [Range(0.5, 2.0)] public double? Speed { get; init; }
}

/// <summary>Null clears the quota; the bar then shows the drive's capacity.</summary>
public sealed record UpdateStorageQuotaRequest
{
    [Range(1, 1_000_000)] public double? QuotaGb { get; init; }
}

/// <summary>One voice switch in a studio-voice timeline; a null voice is the performer's own.</summary>
public sealed record StudioVoiceSegmentRequest
{
    public double StartSeconds { get; init; }
    public CharacterVoiceRequest? Voice { get; init; }
}

/// <summary>One script line to speak. Limits are enforced (and reported per field) by the controller.</summary>
public sealed record VoiceoverRequest
{
    [StringLength(4000)] public string? Text { get; init; }
    [StringLength(64)] public string? VoiceId { get; init; }
    public double? Rate { get; init; }
    [StringLength(120)] public string? Name { get; init; }

    /// <summary>One of the caller's own voices: the line is spoken by <see cref="VoiceId"/>, then re-voiced into it.</summary>
    [StringLength(64)] public string? MyVoiceId { get; init; }

    /// <summary>The speech engine to use instead of the configured order; ignored for <see cref="MyVoiceId"/>.</summary>
    [StringLength(64)] public string? Engine { get; init; }

    /// <summary>One of <see cref="Engine"/>'s offered models; null for its configured one.</summary>
    [StringLength(80)] public string? Model { get; init; }

    /// <summary>How the line is delivered ("calm and warm"), for an engine that takes one; ignored for <see cref="MyVoiceId"/>.</summary>
    [StringLength(300)] public string? Style { get; init; }
}

/// <summary>A voiceover script to rewrite so it reads aloud well. <see cref="Fresh"/> asks for a new take, not the cached one.</summary>
public sealed record VoiceScriptPolishRequest
{
    [StringLength(12_000)] public string? Script { get; init; }
    public bool Fresh { get; init; }
}

/// <summary>
/// Transcribe an audio or video asset. <see cref="Language"/> is a code such as "hi" or "en";
/// null lets the recognizer detect it. <see cref="Save"/> also keeps the transcript as a .srt asset.
/// </summary>
public sealed record MediaTranscriptRequest
{
    [StringLength(8)] public string? Language { get; init; }
    public bool Save { get; init; }
}
