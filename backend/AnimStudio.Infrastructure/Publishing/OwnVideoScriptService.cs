using AnimStudio.Application.StoryAgent;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Publishing;

/// <summary>Why a script could not be made from a video. The message is safe to show.</summary>
public sealed class OwnVideoScriptException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}

/// <summary>A script written from one of the person's own videos, and the video it came from.</summary>
public sealed record OwnVideoScript(string VideoId, string ChannelId, string ChannelTitle, string VideoTitle, string Script, string? Model);

/// <summary>
/// "Make a script from my YouTube video": checks the video is on one of the caller's connected channels (anything else is
/// refused - default deny), then has the video model watch it and write it in the Live movie's script format.
/// </summary>
/// <remarks>
/// The video's channel is read from YouTube with the caller's own channel access, never taken from the request. A video no
/// connected channel can see, or one on any other channel, gets the same refusal, so the endpoint can't be used to copy
/// someone else's video or to probe which videos exist.
/// </remarks>
public sealed class OwnVideoScriptService(
    YouTubeConnectionStore connections,
    YouTubeOAuthClient oauth,
    YouTubeChannelVideosClient videos,
    IOwnVideoScriptWriter writer,
    ILogger<OwnVideoScriptService> logger)
{
    public const string NotYoursMessage = "That video isn't on one of your connected YouTube channels. Only your own videos can be made into a script.";

    public async Task<OwnVideoScript> WriteAsync(string userId, string videoId, string style, string guide, CancellationToken ct)
    {
        if (!OwnVideoScriptRules.IsVideoId(videoId))
            throw new OwnVideoScriptException("video-link-invalid", "That isn't a YouTube video link.");
        if (!OwnVideoScriptRules.IsStyle(style))
            throw new OwnVideoScriptException("style-invalid", "Choose 2D or 3D.");
        if (string.IsNullOrWhiteSpace(guide) || guide.Length > OwnVideoScriptRules.MaxGuideChars)
            throw new OwnVideoScriptException("guide-invalid", "The script guide is missing or too long.");

        var channels = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        if (channels.Count == 0)
            throw new OwnVideoScriptException("no-channel", "Connect your YouTube channel first (YouTube → Connect a channel). Only your own videos can be made into a script.");
        if (!oauth.IsConfigured)
            throw new OwnVideoScriptException("youtube-not-configured", "YouTube isn't set up on this server.");
        if (!await writer.IsConfiguredAsync(ct).ConfigureAwait(false))
            throw new OwnVideoScriptException("video-reader-not-configured", "No Gemini key is set up, so videos can't be watched.");

        var connectedIds = channels.Select(c => c.ChannelId).ToList();
        YouTubeVideoFullDetails? found = null;
        var reachedAny = false;
        foreach (var channel in channels.Where(c => !c.NeedsReconnect))
        {
            try
            {
                var token = await connections.GetAccessTokenAsync(userId, channel.ChannelId, ct).ConfigureAwait(false);
                reachedAny = true;
                found = await videos.GetVideoAsync(token, videoId, ct).ConfigureAwait(false);
                if (found is not null) break;
            }
            catch (YouTubePublishException ex)
            {
                // Our own code only, never Google's answer; the next connected channel is tried.
                logger.LogInformation("Couldn't look up a video with connected channel {ChannelId}: {Code}", channel.ChannelId, ex.Code);
            }
        }

        if (!reachedAny)
            throw new OwnVideoScriptException("youtube-reconnect", "YouTube access to your channels has expired. Connect your channel again.");
        if (found is null || !OwnVideoScriptRules.IsOwnVideo(found.ChannelId, connectedIds))
        {
            logger.LogInformation("Refused a script from video {VideoId}: not on one of the caller's connected channels.", videoId);
            throw new OwnVideoScriptException("video-not-yours", NotYoursMessage);
        }

        var result = await writer.WriteAsync(videoId, style, guide, found.DurationSeconds, ct).ConfigureAwait(false);
        if (result.Script is null)
            throw new OwnVideoScriptException("video-script-failed", result.Error ?? "Gemini couldn't write a script from this video.");

        var owner = channels.First(c => string.Equals(c.ChannelId, found.ChannelId, StringComparison.Ordinal));
        return new OwnVideoScript(videoId, owner.ChannelId, owner.ChannelTitle, found.Title, result.Script, result.Model);
    }
}
