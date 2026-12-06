using AnimStudio.Domain.Publishing;

namespace AnimStudio.Domain.Rendering;

/// <summary>
/// One channel's look - a YouTube channel, or any brand the studio publishes under: the
/// watermark stamped on its videos and the end card they finish with. A project picks one.
/// <para>
/// The studio's original single watermark and outro are the built-in "Default" channel
/// (<see cref="DefaultId"/>), kept where they always were on the settings document, so
/// nothing stored before channels existed needs migrating.
/// </para>
/// </summary>
public sealed class BrandChannel
{
    /// <summary>The built-in channel; also what a project with no channel chosen uses.</summary>
    public const string DefaultId = "default";

    public const int MaxNameLength = 60;
    /// <summary>
    /// Ceiling, not a target. Channels live in one settings document; a thousand with a
    /// watermark and end card each is well under a megabyte of it.
    /// </summary>
    public const int MaxChannels = 1000;

    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public WatermarkSettings Watermark { get; set; } = new();
    public OutroSettings Outro { get; set; } = new();

    /// <summary>Where and how this channel's videos are published to YouTube. Null until set up.</summary>
    public ChannelPublishSettings? Publishing { get; set; }

    /// <summary>True when this channel runs as a separate funnier/comedy channel (auto-enables comedy tones &amp; memes).</summary>
    public bool IsComedyChannel { get; set; }

    /// <summary>Default spoken comedy dialect/tone when generating scripts for this comedy channel.</summary>
    public AnimStudio.Domain.Stories.ComedyToneStyle ComedyStyle { get; set; } = AnimStudio.Domain.Stories.ComedyToneStyle.Auto;

    /// <summary>Automatically insert matching in-app Reaction Memes into the middle buildup and payoff of comedy videos.</summary>
    public bool AutoInsertMidMemes { get; set; } = true;

    /// <summary>The channel's fixed cast of Creative Vault characters, main character included. Empty until chosen.</summary>
    public List<ChannelCastMember> Cast { get; set; } = [];

    /// <summary>Null, blank and "default" all mean the built-in channel.</summary>
    public static bool IsDefault(string? id) =>
        string.IsNullOrWhiteSpace(id) || string.Equals(id, DefaultId, StringComparison.OrdinalIgnoreCase);
}
