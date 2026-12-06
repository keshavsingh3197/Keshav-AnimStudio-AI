using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Rendering;

namespace AnimStudio.Domain.Ai;

/// <summary>
/// What an administrator has changed about one provider, held in the database and applied
/// over the values bound from configuration.
/// </summary>
/// <remarks>
/// <para>
/// The fields here are exactly the ones it is safe to change from a web request. Notably
/// absent: <c>ExecutablePath</c>, <c>VoicesPath</c>, <c>ModelsPath</c> and
/// <c>WorkflowPath</c>. Those name a program to run and directories to read, so an admin
/// endpoint that wrote them would turn "may configure a provider" into "may run any
/// program on the server as the server". They stay in configuration, where changing them
/// needs access to the machine - which is the level of access the capability actually
/// implies.
/// </para>
/// <para>
/// A null field means "keep what configuration says", with two deliberate exceptions:
/// <see cref="DailyRequestLimit"/> and <see cref="MonthlyRequestLimit"/> are cleared to
/// null by an administrator who wants no ceiling, and "no ceiling" is a real choice that
/// has to be expressible. Once a row exists for a provider, its limits are the ones shown
/// in the admin console, so what the operator sees is what applies.
/// </para>
/// </remarks>
public sealed class AiProviderSettings
{
    public string ProviderId { get; set; } = string.Empty;

    public bool Enabled { get; set; }

    /// <summary>Null or empty keeps the configured model.</summary>
    public string? Model { get; set; }

    /// <summary>
    /// Null or empty keeps the configured base URL. A supplied value has already passed the
    /// endpoint guard - it is operator input pointed at by the server, so it is checked
    /// before it is stored and again before every call.
    /// </summary>
    public string? BaseUrl { get; set; }

    public int? DailyRequestLimit { get; set; }
    public int? MonthlyRequestLimit { get; set; }

    /// <summary>Null keeps the configured timeout.</summary>
    public int? TimeoutSeconds { get; set; }

    /// <summary>Null keeps the configured answer.</summary>
    public bool? SupportsJsonMode { get; set; }

    public string? UpdatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// The whole administrator-editable AI configuration: one document, because it is read on
/// every options recomputation and is only ever written by one person at a time.
/// </summary>
public sealed class AiSettings
{
    /// <summary>A fixed id, so the collection holds exactly one of these forever.</summary>
    public const string SingletonId = "ai-settings";

    public string Id { get; set; } = SingletonId;

    /// <summary>
    /// Capability name to an ordered list of provider ids. Empty means "use the chains from
    /// configuration", which is what a server nobody has administered yet looks like.
    /// </summary>
    public Dictionary<string, List<string>> Chains { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    public List<AiProviderSettings> Providers { get; set; } = [];

    /// <summary>
    /// Global default studio watermark / hallmark applied to newly created projects and
    /// available as the server-wide default watermark.
    /// </summary>
    public WatermarkSettings? DefaultWatermark { get; set; }

    /// <summary>
    /// Global default studio outro video or end-card bumper attached at the end of finished videos.
    /// </summary>
    public OutroSettings? DefaultOutro { get; set; }

    /// <summary>
    /// Display name of the built-in channel that <see cref="DefaultWatermark"/> and
    /// <see cref="DefaultOutro"/> belong to.
    /// </summary>
    public string DefaultChannelName { get; set; } = "Default";

    /// <summary>
    /// Further channels (one per YouTube channel or brand), each with its own watermark and
    /// end card. The built-in default is not in this list.
    /// </summary>
    public List<BrandChannel> Channels { get; set; } = [];

    /// <summary>The named channel; null for the default, and for an id that no longer exists.</summary>
    public BrandChannel? FindChannel(string? channelId) =>
        BrandChannel.IsDefault(channelId)
            ? null
            : Channels.FirstOrDefault(c => string.Equals(c.Id, channelId, StringComparison.Ordinal));

    /// <summary>
    /// A channel's watermark. A deleted channel falls back to the default rather than
    /// leaving its projects unbranded.
    /// </summary>
    public WatermarkSettings? WatermarkFor(string? channelId) =>
        FindChannel(channelId)?.Watermark ?? DefaultWatermark;

    /// <summary>A channel's end card, with the same fallback as <see cref="WatermarkFor"/>.</summary>
    public OutroSettings? OutroFor(string? channelId) =>
        FindChannel(channelId)?.Outro ?? DefaultOutro;

    /// <summary>The default channel's YouTube publishing setup.</summary>
    public ChannelPublishSettings? DefaultPublishing { get; set; }

    /// <summary>The default channel's fixed cast; the other channels keep theirs on <see cref="BrandChannel.Cast"/>.</summary>
    public List<ChannelCastMember> DefaultCast { get; set; } = [];

    /// <summary>A channel's cast. A deleted channel falls back to the default's, like its look.</summary>
    public IReadOnlyList<ChannelCastMember> CastFor(string? channelId) =>
        FindChannel(channelId)?.Cast ?? DefaultCast;

    /// <summary>
    /// Studio-wide AI branding: the credits, links and hashtags that are the same for every brand
    /// channel (studio and creator links, the tool and visuals credits, tagline, hashtags, tags),
    /// typed once instead of per channel. A channel's own <see cref="ChannelPublishSettings.Branding"/>
    /// overrides it field by field; a blank field there inherits from here. The channel name and
    /// YouTube link are never stored here - they belong to each channel and come from its YouTube
    /// link. Null: no studio defaults. Merged by <c>YouTubeBrandKit.Effective</c>.
    /// </summary>
    public ChannelBranding? StudioBranding { get; set; }

    /// <summary>
    /// A channel's publishing setup. Unlike the look, a channel without its own does NOT
    /// fall back to the default's YouTube channel - that would upload one brand's video to
    /// another brand's channel. Only the default channel itself uses <see cref="DefaultPublishing"/>.
    /// </summary>
    public ChannelPublishSettings? PublishingFor(string? channelId) =>
        BrandChannel.IsDefault(channelId) ? DefaultPublishing : FindChannel(channelId)?.Publishing;

    /// <summary>
    /// Makes <paramref name="channel"/> the default by swapping places: its name, look and
    /// publishing move into the default slots, and the old default's move into its entry,
    /// which keeps its id. Whatever is keyed by those ids (projects, stream keys) has to be
    /// swapped the same way by the caller, or it would follow the wrong channel.
    /// </summary>
    public void SwapWithDefault(BrandChannel channel)
    {
        (DefaultChannelName, channel.Name) = (channel.Name, DefaultChannelName);
        (DefaultWatermark, channel.Watermark) = (channel.Watermark, DefaultWatermark ?? new WatermarkSettings());
        (DefaultOutro, channel.Outro) = (channel.Outro, DefaultOutro ?? new OutroSettings());
        (DefaultPublishing, channel.Publishing) = (channel.Publishing, DefaultPublishing);
        (DefaultCast, channel.Cast) = (channel.Cast, DefaultCast);
    }

    /// <summary>
    /// Global default duration in seconds when chunking or splitting videos (default: 10.0s).
    /// </summary>
    public double DefaultChunkDurationSeconds { get; set; } = 10.0;

    /// <summary>
    /// The engine every new "make a video" box opens on, by its name (Auto, Godot3D, CpuFast, ...). Auto means
    /// Godot when it is set up, otherwise the CPU renderer.
    /// </summary>
    public string DefaultRenderEngine { get; set; } = "Auto";

    /// <summary>
    /// How long an image plays when it is added to the timeline, unless the project sets its own.
    /// </summary>
    public double DefaultImageDurationSeconds { get; set; } = Projects.ImageDurationLimits.Default;

    /// <summary>
    /// The space set aside for durable media, in GB - what the storage bar fills against.
    /// Null: no quota, and the bar shows the drive's own capacity instead.
    /// </summary>
    public double? StorageQuotaGb { get; set; }

    /// <summary>
    /// Whether downloading media from external URLs is enabled.
    /// </summary>
    public bool AllowMediaDownload { get; set; } = true;

    /// <summary>
    /// Admin-managed retired channel URLs (merged with Central Admin channels) that Video Checkup flags and rewrites.
    /// </summary>
    public List<string> RetiredChannelUrls { get; set; } = [];

    /// <summary>
    /// Admin-managed retired channel names/aliases that Video Checkup and SEO generators rewrite.
    /// </summary>
    public List<string> RetiredChannelNames { get; set; } = [];

    public string? UpdatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; }

    public AiProviderSettings? For(string providerId) =>
        Providers.FirstOrDefault(p =>
            string.Equals(p.ProviderId, providerId, StringComparison.OrdinalIgnoreCase));
}
