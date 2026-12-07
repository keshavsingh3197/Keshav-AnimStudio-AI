using System.Globalization;
using System.Net;
using System.Security.Authentication;
using System.Text.Json;
using System.Xml;
using AnimStudio.Application.MachineLearning;
using AnimStudio.Domain.MachineLearning;
using AnimStudio.Infrastructure.LiveStreams;
using AnimStudio.Infrastructure.Settings;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.MachineLearning;

/// <summary>
/// Reads a public channel and its newest uploads from the YouTube Data API. With the server's API key when one is set
/// (the same <c>YouTube:ApiKey</c> the live overlays use, or the central admin secret), sent in the
/// <c>X-Goog-Api-Key</c> header; otherwise with the access token of one of the caller's own connected channels (its
/// <c>youtube.readonly</c> permission reads any channel's public data), sent as a bearer token. Neither goes in a URL. Quota per study: one channel lookup, plus three playlist pages and three
/// video pages for 150 uploads - about 7 units; a lookup by plain name adds a 100-unit search.
/// </summary>
public sealed class YouTubeChannelStyleSource : IChannelStyleSource, IDisposable
{
    private const string BaseUrl = "https://www.googleapis.com/youtube/v3/";
    private static readonly string[] ThumbnailHosts = ["i.ytimg.com", "yt3.ggpht.com", "yt3.googleusercontent.com"];

    private readonly IOptionsMonitor<YouTubeDataOptions> _options;
    private readonly CentralAdminSecretsProvider? _centralSecrets;
    private readonly ILogger<YouTubeChannelStyleSource> _logger;
    private readonly HttpClient _http;

    private readonly Func<string, CancellationToken, Task<string?>>? _connectedToken;

    /// <param name="connectedToken">An access token of one of the person's connected channels, or null when none works.</param>
    public YouTubeChannelStyleSource(
        IOptionsMonitor<YouTubeDataOptions> options, ILogger<YouTubeChannelStyleSource> logger,
        HttpMessageHandler? handler = null, CentralAdminSecretsProvider? centralSecrets = null,
        Func<string, CancellationToken, Task<string?>>? connectedToken = null)
    {
        _connectedToken = connectedToken;
        _options = options;
        _logger = logger;
        _centralSecrets = centralSecrets;
        _http = new HttpClient(handler ?? new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),
            AutomaticDecompression = DecompressionMethods.All,
            SslOptions = { EnabledSslProtocols = SslProtocols.Tls12 | SslProtocols.Tls13 },
            AllowAutoRedirect = false
        })
        {
            BaseAddress = new Uri(BaseUrl),
            Timeout = TimeSpan.FromSeconds(15)
        };
    }

    public async Task<bool> IsConfiguredAsync(string userId, CancellationToken ct) =>
        await CredentialAsync(userId, ct).ConfigureAwait(false) is not null;

    /// <summary>The API key when set, else a connected channel's access token.</summary>
    private async Task<(string Header, string Value)?> CredentialAsync(string userId, CancellationToken ct)
    {
        if (await ApiKeyAsync(ct).ConfigureAwait(false) is { Length: > 0 } key) return ("X-Goog-Api-Key", key);
        if (_connectedToken is not null && await _connectedToken(userId, ct).ConfigureAwait(false) is { Length: > 0 } token)
            return ("Authorization", "Bearer " + token);
        return null;
    }

    private async Task<string?> ApiKeyAsync(CancellationToken ct)
    {
        var local = _options.CurrentValue.ApiKey?.Trim();
        if (!string.IsNullOrEmpty(local)) return local;
        return _centralSecrets is null ? null : await _centralSecrets.GetYouTubeApiKeyAsync(ct).ConfigureAwait(false);
    }

    public async Task<ChannelStyleChannel?> ResolveAsync(string userId, ChannelReference reference, CancellationToken ct)
    {
        const string parts = "part=snippet,statistics,contentDetails";
        string query;
        switch (reference.Kind)
        {
            case ChannelReferenceKind.Id:
                query = $"channels?{parts}&id={Uri.EscapeDataString(reference.Value)}";
                break;
            case ChannelReferenceKind.Handle:
                query = $"channels?{parts}&forHandle={Uri.EscapeDataString("@" + reference.Value)}";
                break;
            default:
                using (var search = await SendAsync(userId, 
                    $"search?part=snippet&type=channel&maxResults=1&q={Uri.EscapeDataString(reference.Value)}", ct).ConfigureAwait(false))
                {
                    if (!TryFirst(search.RootElement, out var hit)
                        || !hit.TryGetProperty("snippet", out var snip)
                        || Str(snip, "channelId") is not { } found
                        || !ChannelStyleRules.IsChannelId(found))
                        return null;
                    query = $"channels?{parts}&id={Uri.EscapeDataString(found)}";
                }
                break;
        }

        using var doc = await SendAsync(userId, query, ct).ConfigureAwait(false);
        return ParseChannel(doc.RootElement);
    }

    public async Task<IReadOnlyList<ChannelStyleVideo>> ListVideosAsync(string userId, string uploadsPlaylistId, int max, CancellationToken ct)
    {
        if (!System.Text.RegularExpressions.Regex.IsMatch(uploadsPlaylistId, "^[A-Za-z0-9_-]{10,64}$"))
            return [];
        max = Math.Clamp(max, 1, 200);

        var ids = new List<string>();
        string? page = null;
        do
        {
            var url = $"playlistItems?part=contentDetails&maxResults=50&playlistId={Uri.EscapeDataString(uploadsPlaylistId)}"
                      + (page is null ? "" : $"&pageToken={Uri.EscapeDataString(page)}");
            using var doc = await SendAsync(userId, url, ct).ConfigureAwait(false);
            if (doc.RootElement.TryGetProperty("items", out var items) && items.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in items.EnumerateArray())
                {
                    if (item.TryGetProperty("contentDetails", out var cd) && Str(cd, "videoId") is { } id
                        && ChannelStyleRules.IsVideoId(id) && !ids.Contains(id))
                        ids.Add(id);
                }
            }
            page = Str(doc.RootElement, "nextPageToken");
            if (page is { Length: > 200 }) page = null;
        } while (page is not null && ids.Count < max);

        var videos = new List<ChannelStyleVideo>();
        foreach (var chunk in ids.Take(max).Chunk(50))
        {
            using var doc = await SendAsync(userId, 
                $"videos?part=snippet,contentDetails,statistics&maxResults=50&id={Uri.EscapeDataString(string.Join(',', chunk))}", ct).ConfigureAwait(false);
            videos.AddRange(ParseVideos(doc.RootElement));
        }
        return [.. videos.OrderByDescending(v => v.PublishedAtUtc ?? DateTime.MinValue)];
    }

    public static ChannelStyleChannel? ParseChannel(JsonElement root)
    {
        if (!TryFirst(root, out var item)) return null;
        var id = Str(item, "id");
        if (!ChannelStyleRules.IsChannelId(id)) return null;

        item.TryGetProperty("snippet", out var snippet);
        item.TryGetProperty("statistics", out var stats);
        string? uploads = null;
        if (item.TryGetProperty("contentDetails", out var cd) && cd.TryGetProperty("relatedPlaylists", out var related))
            uploads = Str(related, "uploads");

        var hidden = stats.ValueKind == JsonValueKind.Object
                     && stats.TryGetProperty("hiddenSubscriberCount", out var h) && h.ValueKind == JsonValueKind.True;
        var handle = Str(snippet, "customUrl")?.TrimStart('@');
        return new ChannelStyleChannel(
            id!,
            Str(snippet, "title") ?? id!,
            handle is { Length: <= 40 } ? handle : null,
            Thumbnail(snippet),
            hidden ? null : Count(stats, "subscriberCount"),
            Count(stats, "viewCount"),
            Count(stats, "videoCount"),
            uploads);
    }

    public static IEnumerable<ChannelStyleVideo> ParseVideos(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
            yield break;
        foreach (var item in items.EnumerateArray())
        {
            var id = Str(item, "id");
            if (!ChannelStyleRules.IsVideoId(id)) continue;
            item.TryGetProperty("snippet", out var snippet);
            // Upcoming and live broadcasts have no finished video to learn from.
            if (Str(snippet, "liveBroadcastContent") is { } live && live != "none") continue;
            item.TryGetProperty("statistics", out var stats);

            double? duration = null;
            if (item.TryGetProperty("contentDetails", out var cd) && Str(cd, "duration") is { } iso)
            {
                try { duration = XmlConvert.ToTimeSpan(iso).TotalSeconds; }
                catch (FormatException) { duration = null; }
            }

            DateTime? published = null;
            if (Str(snippet, "publishedAt") is { } p
                && DateTime.TryParse(p, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var at))
                published = at;

            var tags = new List<string>();
            if (snippet.ValueKind == JsonValueKind.Object && snippet.TryGetProperty("tags", out var t) && t.ValueKind == JsonValueKind.Array)
            {
                tags.AddRange(t.EnumerateArray().Where(e => e.ValueKind == JsonValueKind.String)
                    .Select(e => ChannelStyleRules.CleanText(e.GetString(), 40)).OfType<string>().Take(8));
            }

            yield return new ChannelStyleVideo
            {
                VideoId = id!,
                Title = ChannelStyleRules.CleanText(Str(snippet, "title"), 160) ?? id!,
                PublishedAtUtc = published,
                DurationSeconds = duration,
                Views = Count(stats, "viewCount"),
                Likes = Count(stats, "likeCount"),
                Comments = Count(stats, "commentCount"),
                ThumbnailUrl = Thumbnail(snippet),
                Tags = tags
            };
        }
    }

    private async Task<JsonDocument> SendAsync(string userId, string relativeUrl, CancellationToken ct)
    {
        var credential = await CredentialAsync(userId, ct).ConfigureAwait(false)
            ?? throw new ChannelStyleException("youtube-not-configured", "Studying channels needs a connected YouTube channel (Settings → YouTube publishing) or the server's YouTube Data API key.");

        using var request = new HttpRequestMessage(HttpMethod.Get, relativeUrl);
        request.Headers.TryAddWithoutValidation(credential.Header, credential.Value);

        HttpResponseMessage response;
        try
        {
            response = await _http.SendAsync(request, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            _logger.LogWarning("YouTube Data API could not be reached for a channel study: {ErrorType}", ex.GetType().Name);
            throw new ChannelStyleException("youtube-unreachable", "YouTube couldn't be reached. Try again in a minute.");
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
            {
                var reason = await ReadReasonAsync(response, ct).ConfigureAwait(false);
                _logger.LogWarning("YouTube Data API answered {Status} ({Reason}) for a channel study", (int)response.StatusCode, reason ?? "unknown");
                throw reason is "quotaExceeded" or "rateLimitExceeded" or "dailyLimitExceeded"
                    ? new ChannelStyleException("youtube-quota", "The server's YouTube quota for today is used up. Try again after it resets (midnight Pacific time).")
                    : new ChannelStyleException("youtube-failed", "YouTube didn't answer the channel lookup. Reconnect your YouTube channel, or ask an admin to check the YouTube API key.");
            }
            await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            return await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
        }
    }

    private static async Task<string?> ReadReasonAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            using var doc = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
            if (doc.RootElement.TryGetProperty("error", out var error) && error.TryGetProperty("errors", out var errors)
                && errors.ValueKind == JsonValueKind.Array && errors.GetArrayLength() > 0 && Str(errors[0], "reason") is { } reason)
                return reason is { Length: <= 64 } && reason.All(char.IsAsciiLetterOrDigit) ? reason : null;
        }
        catch (JsonException)
        {
            // Not JSON; the status says enough.
        }
        return null;
    }

    private static bool TryFirst(JsonElement root, out JsonElement item)
    {
        item = default;
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("items", out var items)
            || items.ValueKind != JsonValueKind.Array || items.GetArrayLength() == 0) return false;
        item = items[0];
        return item.ValueKind == JsonValueKind.Object;
    }

    private static string? Str(JsonElement parent, string name) =>
        parent.ValueKind == JsonValueKind.Object && parent.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString() : null;

    /// <summary>A YouTube image URL over https on one of YouTube's image hosts; anything else is dropped.</summary>
    private static string? Thumbnail(JsonElement snippet)
    {
        if (snippet.ValueKind != JsonValueKind.Object || !snippet.TryGetProperty("thumbnails", out var thumbs)
            || thumbs.ValueKind != JsonValueKind.Object) return null;
        foreach (var size in new[] { "medium", "high", "default" })
        {
            if (thumbs.TryGetProperty(size, out var t) && Str(t, "url") is { } url
                && Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps
                && ThumbnailHosts.Contains(uri.Host, StringComparer.OrdinalIgnoreCase))
                return uri.AbsoluteUri;
        }
        return null;
    }

    private static long? Count(JsonElement parent, string name)
    {
        if (parent.ValueKind != JsonValueKind.Object || !parent.TryGetProperty(name, out var value)) return null;
        return value.ValueKind switch
        {
            JsonValueKind.String when long.TryParse(value.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out var n) => n,
            JsonValueKind.Number when value.TryGetInt64(out var n) => n,
            _ => null
        };
    }

    public void Dispose() => _http.Dispose();
}
