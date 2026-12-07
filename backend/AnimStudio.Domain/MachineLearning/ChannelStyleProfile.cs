namespace AnimStudio.Domain.MachineLearning;

/// <summary>
/// How one YouTube channel's videos work - learned from its public metadata and, with the person's say-so, from a few of
/// its videos watched by a video model - so new, original videos can be planned in the same style. It holds patterns
/// only: no footage, no transcripts, no character names or lines are kept.
/// </summary>
public sealed class ChannelStyleProfile
{
    /// <summary><c>csp_{guid}</c>. A person has at most one per channel, found by <see cref="UserId"/> and <see cref="ChannelId"/>.</summary>
    public string Id { get; set; } = string.Empty;

    public string UserId { get; set; } = string.Empty;

    /// <summary>The YouTube channel id (<c>UC…</c>).</summary>
    public string ChannelId { get; set; } = string.Empty;

    public string ChannelTitle { get; set; } = string.Empty;

    /// <summary>The channel's <c>@handle</c>, when it has one.</summary>
    public string? Handle { get; set; }

    public string? ChannelThumbnailUrl { get; set; }
    public long? Subscribers { get; set; }
    public long? TotalViews { get; set; }
    public long? TotalVideos { get; set; }

    /// <summary>The newest public uploads read from the YouTube Data API, newest first.</summary>
    public List<ChannelStyleVideo> Videos { get; set; } = [];

    /// <summary>What the metadata alone says: lengths, rhythm of uploads, title and tag habits.</summary>
    public ChannelMetadataPatterns Metadata { get; set; } = new();

    /// <summary>
    /// The person confirmed the channel is theirs or that they may analyse its videos. Without it only public metadata
    /// is studied and no video is sent to a video model.
    /// </summary>
    public DateTime? VideoAnalysisPermittedAtUtc { get; set; }

    /// <summary>The videos picked to be watched (top and recent), in the order they are read.</summary>
    public List<string> SampleVideoIds { get; set; } = [];

    /// <summary>One read per watched video.</summary>
    public List<ChannelVideoStyleRead> VideoReads { get; set; } = [];

    /// <summary>The style, merged from the metadata and every video read.</summary>
    public ChannelStyleSummary Style { get; set; } = new();

    /// <summary>Ideas made from this profile, newest first, kept so new ones never repeat old ones.</summary>
    public List<ChannelStyleIdea> Ideas { get; set; } = [];

    public DateTime FetchedAtUtc { get; set; }
    public DateTime? AnalysedAtUtc { get; set; }

    /// <summary>Why the last step failed, in words safe to show; null when it worked.</summary>
    public string? LastError { get; set; }

    public DateTime UpdatedAtUtc { get; set; }
}

/// <summary>One public upload as the profile sees it.</summary>
public sealed class ChannelStyleVideo
{
    public string VideoId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public DateTime? PublishedAtUtc { get; set; }
    public double? DurationSeconds { get; set; }
    public long? Views { get; set; }
    public long? Likes { get; set; }
    public long? Comments { get; set; }
    public string? ThumbnailUrl { get; set; }

    /// <summary>The first few tags.</summary>
    public List<string> Tags { get; set; } = [];
}

/// <summary>Patterns found in the public metadata by plain counting - no model involved.</summary>
public sealed class ChannelMetadataPatterns
{
    public int VideosRead { get; set; }

    /// <summary>Share of uploads that are Shorts (three minutes or less), 0-1.</summary>
    public double ShortsShare { get; set; }

    public double MedianLengthSeconds { get; set; }
    public double MedianShortSeconds { get; set; }
    public double MedianLongSeconds { get; set; }
    public double UploadsPerWeek { get; set; }
    public long MedianViews { get; set; }

    /// <summary>Most common upload day (0 = Sunday) and hour, in UTC.</summary>
    public int? BestDayOfWeek { get; set; }
    public int? BestHourUtc { get; set; }

    public double AverageTitleLength { get; set; }

    /// <summary>Shares of titles, 0-1.</summary>
    public double TitlesWithEmoji { get; set; }
    public double TitlesWithQuestion { get; set; }
    public double TitlesWithExclamation { get; set; }
    public double TitlesWithSeparator { get; set; }
    public double TitlesInDevanagari { get; set; }
    public double TitlesAllCapsWord { get; set; }

    public List<string> TopTitleWords { get; set; } = [];
    public List<string> TopTags { get; set; } = [];

    /// <summary>Title shapes the best videos share, such as "question + emoji".</summary>
    public List<string> TitlePatterns { get; set; } = [];
}

/// <summary>What a video model saw in one video, reduced to reusable patterns. Every field is cleaned and bounded.</summary>
public sealed class ChannelVideoStyleRead
{
    public string VideoId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;

    /// <summary><c>read</c> or <c>failed</c>.</summary>
    public string Status { get; set; } = "read";

    /// <summary>Why it could not be read, in words safe to show.</summary>
    public string? Error { get; set; }

    /// <summary>For example "vertical 2D cartoon sketch".</summary>
    public string? Format { get; set; }

    public double? LengthSeconds { get; set; }

    /// <summary>What happens in the first three seconds, as a pattern.</summary>
    public string? Hook { get; set; }

    public double? CutsPerMinute { get; set; }
    public string? Pacing { get; set; }

    /// <summary>Roles, never names: "strict father", "lazy son".</summary>
    public List<string> CastTypes { get; set; } = [];

    public string? JokeStructure { get; set; }

    /// <summary>Where the twist lands, as a share of the running time, 0-100.</summary>
    public double? TwistPositionPercent { get; set; }

    public List<string> Settings { get; set; } = [];
    public string? OnScreenText { get; set; }
    public string? BannerStyle { get; set; }
    public string? Music { get; set; }
    public string? SoundEffects { get; set; }
    public string? ThumbnailPattern { get; set; }
    public string? TitlePattern { get; set; }

    /// <summary>The model that read it.</summary>
    public string? Model { get; set; }

    public DateTime ReadAtUtc { get; set; }
}

/// <summary>The channel's style, merged across the metadata and the video reads.</summary>
public sealed class ChannelStyleSummary
{
    /// <summary><c>shorts</c>, <c>long</c> or <c>mixed</c>.</summary>
    public string Format { get; set; } = "mixed";

    public string? FormatDetail { get; set; }
    public int TypicalLengthSeconds { get; set; }
    public List<string> Hooks { get; set; } = [];
    public double? CutsPerMinute { get; set; }
    public string? Pacing { get; set; }
    public List<string> CastTypes { get; set; } = [];
    public List<string> JokeStructures { get; set; } = [];
    public double? TwistPositionPercent { get; set; }
    public List<string> Settings { get; set; } = [];
    public List<string> OnScreenText { get; set; } = [];
    public List<string> BannerStyles { get; set; } = [];
    public List<string> Music { get; set; } = [];
    public List<string> SoundEffects { get; set; } = [];
    public List<string> ThumbnailPatterns { get; set; } = [];
    public List<string> TitlePatterns { get; set; } = [];

    /// <summary>How many videos were watched to make it.</summary>
    public int VideosWatched { get; set; }
}

/// <summary>A new video idea made in the channel's style, and how the ranking model scored it.</summary>
public sealed class ChannelStyleIdea
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Premise { get; set; } = string.Empty;
    public string? Hook { get; set; }
    public List<string> Beats { get; set; } = [];
    public string? Twist { get; set; }
    public List<string> Cast { get; set; } = [];
    public string? Setting { get; set; }
    public string? OnScreenText { get; set; }
    public string? ThumbnailIdea { get; set; }

    /// <summary><c>2d</c> or <c>3d</c>.</summary>
    public string Look { get; set; } = "2d";

    /// <summary><c>Vertical</c> or <c>Wide</c>.</summary>
    public string Format { get; set; } = "Vertical";

    public int TargetSeconds { get; set; }

    /// <summary>The ranking model's 0-100 score and its estimate of views.</summary>
    public double Score { get; set; }
    public long EstimatedViews { get; set; }
    public string? Tier { get; set; }

    /// <summary>How close it is to the nearest earlier idea or the studied channel's own titles, 0-1.</summary>
    public double Closeness { get; set; }

    /// <summary>The notes handed to the story agent: the idea plus the style rules to keep.</summary>
    public string StoryNotes { get; set; } = string.Empty;

    /// <summary>The story run made from it, once one was.</summary>
    public string? StoryRunId { get; set; }

    public string? By { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}
