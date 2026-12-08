namespace AnimStudio.Domain.Automation;

public enum RemakeDeliverySourceMode
{
    YouTubeUrl = 0,
    CustomContent = 1,
    UrlAndNotes = 2
}

public enum RemakeDeliveryPublishMode
{
    ReviewFirst = 0,
    SchedulePeakSeo = 1,
    PublishNow = 2
}

public enum RemakeDeliveryStatus
{
    Queued = 0,
    ExtractingSource = 1,
    PlanningScript = 2,
    GeneratingVisuals = 3,
    SynthesizingAudio = 4,
    RenderingFullVideo = 5,
    RenderingShort = 6,
    ReadyForReview = 7,
    UploadingToYouTube = 8,
    Scheduled = 9,
    Published = 10,
    Failed = 11,
    Cancelled = 12
}

public sealed class RemakeCalloutItem
{
    public string Badge { get; set; } = "1";
    public string Text { get; set; } = string.Empty;
    /// <summary>ok | warn | danger | gold</summary>
    public string Tone { get; set; } = "ok";
}

public sealed class RemakeDeliveryScene
{
    public string Id { get; set; } = string.Empty;
    public int Number { get; set; }
    public string ActLabel { get; set; } = string.Empty;
    public string Breadcrumb { get; set; } = string.Empty;
    public string ChapterTitle { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    /// <summary>hero_hook | light_studio | dark_security | dark_myths | hero_growth</summary>
    public string Theme { get; set; } = "light_studio";
    /// <summary>hook_chart | checklist_card | split_compare | steps_cards | myths_grid | outro_cta</summary>
    public string VisualKind { get; set; } = "checklist_card";
    public string PanelTitle { get; set; } = string.Empty;
    public List<string> Points { get; set; } = [];
    public List<string> LeftItems { get; set; } = [];
    public List<string> RightItems { get; set; } = [];
    public List<RemakeCalloutItem> Callouts { get; set; } = [];
    public string Narration { get; set; } = string.Empty;
    public double SpeechStartSeconds { get; set; }
    public double SpeechDurationSeconds { get; set; }
    public double SceneStartSeconds { get; set; }
    public double SceneEndSeconds { get; set; }
}

public sealed class RemakeShortBeat
{
    public string Id { get; set; } = string.Empty;
    public string Badge { get; set; } = string.Empty;
    public string Headline { get; set; } = string.Empty;
    public string Subline { get; set; } = string.Empty;
    public string AccentHex { get; set; } = "#EF4444";
    public string PathLabel { get; set; } = "YouTube Studio";
    public string WrongLabel { get; set; } = string.Empty;
    public string WrongValue { get; set; } = string.Empty;
    public string RightLabel { get; set; } = string.Empty;
    public string RightValue { get; set; } = string.Empty;
    public string Narration { get; set; } = string.Empty;
    public double SpeechStartSeconds { get; set; }
    public double SpeechDurationSeconds { get; set; }
    public double SceneStartSeconds { get; set; }
    public double SceneEndSeconds { get; set; }
}

public sealed class RemakeMythItem
{
    public int Number { get; set; }
    public string Claim { get; set; } = string.Empty;
    public string Verdict { get; set; } = string.Empty;
}

public sealed class RemakeThumbnailCopy
{
    public string TopHeadline { get; set; } = string.Empty;
    public string HighlightBadge { get; set; } = string.Empty;
    public string LeftMetric { get; set; } = "56 VIEWS";
    public string LeftSubline { get; set; } = "Before Fix";
    public string RightMetric { get; set; } = "100K+";
    public string RightSubline { get; set; } = "Fix Now";
    public string FooterTag { get; set; } = "STEP-BY-STEP GUIDE";
}

public sealed class RemakeCommunityPack
{
    public string PostText { get; set; } = string.Empty;
    public List<string> PollOptions { get; set; } = [];
    public string CardHeadline { get; set; } = string.Empty;
    public string CardSubheadline { get; set; } = string.Empty;
    public string CardScorePrompt { get; set; } = string.Empty;
    public List<string> CardHighlights { get; set; } = [];
}

/// <summary>
/// Persisted end-to-end delivery job executed by AnimStudio's local Remake &amp; Delivery Agent:
/// ingests a reference YouTube URL and/or custom content prompt, creates an original recreation
/// (full 16:9 animated video + high-CTR thumbnail + companion 9:16 Short + 1:1 community card
/// &amp; poll), and publishes or schedules directly to the user's chosen YouTube channel.
/// </summary>
public sealed class RemakeDeliveryJob
{
    public string Id { get; set; } = $"rk_{Guid.NewGuid():N}";
    public string UserId { get; set; } = string.Empty;

    // Target YouTube channel (explicitly chosen by user; never cross-posted)
    public string TargetChannelId { get; set; } = string.Empty;
    public string TargetChannelTitle { get; set; } = string.Empty;
    public string TargetChannelHandle { get; set; } = string.Empty;

    // Source input
    public RemakeDeliverySourceMode SourceMode { get; set; } = RemakeDeliverySourceMode.YouTubeUrl;
    public string SourceYouTubeUrl { get; set; } = string.Empty;
    public string SourceVideoId { get; set; } = string.Empty;
    public string SourceTitle { get; set; } = string.Empty;
    public string SourceAuthor { get; set; } = string.Empty;
    public string SourceTranscriptExcerpt { get; set; } = string.Empty;
    public string CustomContentPrompt { get; set; } = string.Empty;
    public string StyleNotes { get; set; } = string.Empty;
    public string BrandLabel { get; set; } = "KESHAV STUDIO";

    // Generation & Delivery preferences
    public string Language { get; set; } = "hi";
    public string VoiceId { get; set; } = "Orus";
    public string CategoryId { get; set; } = "27"; // Education
    public string BgmPresetId { get; set; } = "neon-cyber";
    public bool GenerateFullVideo { get; set; } = true;
    public bool GenerateShort { get; set; } = true;
    public bool GenerateThumbnail { get; set; } = true;
    public bool GenerateCommunityPack { get; set; } = true;
    public RemakeDeliveryPublishMode PublishMode { get; set; } = RemakeDeliveryPublishMode.ReviewFirst;
    public DateTime? FullScheduledAtUtc { get; set; }
    public DateTime? ShortScheduledAtUtc { get; set; }
    public string? CustomBackdropPath { get; set; }

    // Generated Original Blueprint & Editable SEO Pack
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = [];
    public List<string> Hashtags { get; set; } = [];
    public List<string> Chapters { get; set; } = [];
    public string PinnedComment { get; set; } = string.Empty;

    public string ShortTitle { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public List<string> ShortTags { get; set; } = [];

    public RemakeThumbnailCopy ThumbnailCopy { get; set; } = new();
    public List<RemakeDeliveryScene> FullScenes { get; set; } = [];
    public List<RemakeShortBeat> ShortBeats { get; set; } = [];
    public List<RemakeMythItem> FakeMyths { get; set; } = [];
    public RemakeCommunityPack CommunityPack { get; set; } = new();

    // Rendered local artifact paths under {DataRoot}/remake-agent/{id}/
    public string? HeroBackdropPath { get; set; }
    public string? ThumbnailPath { get; set; }
    public string? CommunityCardPath { get; set; }
    public string? FullVideoPath { get; set; }
    public double? FullDurationSeconds { get; set; }
    public long? FullSizeBytes { get; set; }
    public string? ShortVideoPath { get; set; }
    public double? ShortDurationSeconds { get; set; }
    public long? ShortSizeBytes { get; set; }

    // YouTube upload & schedule tracking
    public string? FullUploadId { get; set; }
    public string? FullYouTubeVideoId { get; set; }
    public string? FullYouTubeUrl { get; set; }
    public string? FullYouTubeStudioUrl { get; set; }

    public string? ShortUploadId { get; set; }
    public string? ShortYouTubeVideoId { get; set; }
    public string? ShortYouTubeUrl { get; set; }
    public string? ShortYouTubeStudioUrl { get; set; }

    // Execution status & logs
    public RemakeDeliveryStatus Status { get; set; } = RemakeDeliveryStatus.Queued;
    public string CurrentStepLabel { get; set; } = "Queued for local delivery agent";
    public int ProgressPercent { get; set; }
    public string? ErrorMessage { get; set; }
    public List<string> Logs { get; set; } = [];
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAtUtc { get; set; }

    public bool IsTerminal => Status is RemakeDeliveryStatus.ReadyForReview
        or RemakeDeliveryStatus.Scheduled
        or RemakeDeliveryStatus.Published
        or RemakeDeliveryStatus.Failed
        or RemakeDeliveryStatus.Cancelled;

    public void AddLog(string message)
    {
        if (string.IsNullOrWhiteSpace(message)) return;
        Logs.Add($"[{DateTime.UtcNow:HH:mm:ss}] {message.Trim()}");
        if (Logs.Count > 120)
            Logs.RemoveRange(0, Logs.Count - 120);
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
