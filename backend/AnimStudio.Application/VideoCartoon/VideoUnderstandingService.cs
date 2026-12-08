using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Ai;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.VideoCartoon;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Application.VideoCartoon;

/// <summary>
/// Video -> Cartoon's "Read the video with AI": sends the user's video, or a YouTube link they pasted, to the video
/// reader on the operator's Gemini key, checks the answer strictly, and keeps the cleaned reading per user and video
/// so the same clip is never sent twice.
/// </summary>
/// <remarks>
/// Never throws for an AI failure: the page carries on with its own trackers, so a failure is an answer with
/// <see cref="VideoUnderstanding.Available"/> false. Neither the video nor the reply is logged.
/// </remarks>
public sealed partial class VideoUnderstandingService(
    IAiProviderRegistry registry,
    IVideoBreakdownCacheRepository cache,
    ILogger<VideoUnderstandingService> logger,
    IAiUsageRepository? usage = null,
    TimeProvider? clock = null)
{
    /// <summary>The largest upload read. Comedy clips are short; a longer file is refused before it is read.</summary>
    public const long MaxVideoBytes = 150L * 1024 * 1024;

    /// <summary>The longest video read, by the length the browser reports.</summary>
    public const double MaxDurationSec = 10 * 60;

    public const int MaxYouTubeUrlLength = 300;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    [GeneratedRegex("^[a-f0-9]{64}$", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 100)]
    private static partial Regex HashPattern();

    [GeneratedRegex("^[A-Za-z0-9_-]{11}$", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 100)]
    private static partial Regex YouTubeIdPattern();

    /// <summary>True when a video reader is set up.</summary>
    public bool IsAvailable => Reader() is not null;

    public static bool IsHash(string? value) => value is not null && HashPattern().IsMatch(value);

    /// <summary>The user's earlier reading of a video, by hash; null when there is none.</summary>
    public async Task<VideoUnderstanding?> FindCachedAsync(string userId, string videoHash, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(userId) || !IsHash(videoHash)) return null;
        var entry = await cache.FindAsync(userId, videoHash, ct).ConfigureAwait(false);
        return entry is null ? null : FromEntry(entry);
    }

    /// <summary>
    /// Reads an uploaded video. <paramref name="mimeType"/> must be what <see cref="SniffVideo"/> found in the bytes.
    /// </summary>
    public async Task<VideoUnderstanding> ReadFileAsync(
        string userId, byte[] content, string mimeType, double? durationSec, CancellationToken ct)
    {
        var hash = Convert.ToHexStringLower(SHA256.HashData(content));
        return await ReadAsync(userId, hash, "file", AiVideoInput.FromFile(content, mimeType), durationSec, ct).ConfigureAwait(false);
    }

    /// <summary>Reads a YouTube video by its link, already normalised by <see cref="NormaliseYouTubeUrl"/>.</summary>
    public async Task<VideoUnderstanding> ReadYouTubeAsync(string userId, string watchUrl, double? durationSec, CancellationToken ct)
    {
        var hash = YouTubeHash(watchUrl[^11..]);
        return await ReadAsync(userId, hash, "youtube", AiVideoInput.FromYouTube(watchUrl), durationSec, ct).ConfigureAwait(false);
    }

    /// <summary>The cache key of a YouTube video: its id, hashed, so it has the same shape as a file's.</summary>
    public static string YouTubeHash(string videoId) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes("youtube:" + videoId)));

    private async Task<VideoUnderstanding> ReadAsync(
        string userId, string hash, string kind, AiVideoInput input, double? durationSec, CancellationToken ct)
    {
        var cached = await cache.FindAsync(userId, hash, ct).ConfigureAwait(false);
        // A kept reading that can no longer be read back is read again.
        if (cached is not null && FromEntry(cached) is { } kept) return kept;

        if (Reader() is not { } reader) return Unavailable(hash, "not-configured");

        var known = durationSec is { } d && double.IsFinite(d) && d > 0 ? Math.Min(d, MaxDurationSec) : (double?)null;
        string answer;
        var started = (clock ?? TimeProvider.System).GetTimestamp();
        try
        {
            answer = await reader.ReadVideoAsync(input, VideoBreakdownRules.Prompt(known), VideoBreakdownRules.ResponseSchema(), null, ct)
                .ConfigureAwait(false);
            await RecordAsync(userId, reader, AiCallOutcome.Succeeded, null, started, ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex)
        {
            await RecordAsync(userId, reader, AiCallOutcome.Failed, ex.Code, started, ct).ConfigureAwait(false);
            logger.LogWarning("Reading a {Kind} video with AI failed: {Code}", kind, ex.Code);
            return Unavailable(hash, ex.Code is "rate-limited" or "quota-exhausted" ? "busy" : "failed");
        }

        var breakdown = VideoBreakdownRules.Parse(answer, known);
        if (breakdown is null)
        {
            logger.LogWarning("The AI's reading of a {Kind} video could not be parsed.", kind);
            return Unavailable(hash, "unreadable");
        }

        var now = (clock ?? TimeProvider.System).GetUtcNow().UtcDateTime;
        var entry = new VideoBreakdownCacheEntry
        {
            Id = $"{userId}:{hash}",
            UserId = userId,
            VideoHash = hash,
            SourceKind = kind,
            BreakdownJson = JsonSerializer.Serialize(breakdown, Json),
            Model = reader.Id.Value,
            CreatedAtUtc = now,
            Shape = VideoBreakdownRules.ShapeVersion,
        };
        try
        {
            await cache.UpsertAsync(entry, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // The reading is still returned; it is only asked for again next time.
            logger.LogWarning("An AI video reading could not be kept: {ErrorType}", ex.GetType().Name);
        }
        return new VideoUnderstanding(true, null, hash, false, entry.Model, now, breakdown);
    }

    private VideoUnderstanding? FromEntry(VideoBreakdownCacheEntry entry)
    {
        // A reading of an older shape lacks what the page now needs (the script's words), so it is read again.
        if (entry.Shape < VideoBreakdownRules.ShapeVersion) return null;
        try
        {
            var breakdown = JsonSerializer.Deserialize<VideoBreakdown>(entry.BreakdownJson, Json);
            // A reading that heard people speak but none of their words gives the script nothing to say, so it is
            // read again (Gemini sometimes leaves the words out).
            return breakdown is null || VideoBreakdownRules.HasNoWords(breakdown)
                ? null
                : new VideoUnderstanding(true, null, entry.VideoHash, true, entry.Model, entry.CreatedAtUtc, breakdown);
        }
        catch (JsonException)
        {
            logger.LogWarning("A kept AI video reading could not be read back; it will be read again.");
            return null;
        }
    }

    private static VideoUnderstanding Unavailable(string hash, string problem) =>
        new(false, problem, hash, false, null, null, null);

    private IVideoReadingProvider? Reader() =>
        registry.SpeechChain().OfType<IVideoReadingProvider>().FirstOrDefault(p => p.IsConfigured);

    /// <summary>
    /// The YouTube video's watch link, rebuilt from its id, when <paramref name="url"/> is a youtube.com or youtu.be
    /// link to one video (watch, shorts, live, embed); null for anything else.
    /// </summary>
    public static string? NormaliseYouTubeUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url) || url.Length > MaxYouTubeUrlLength) return null;
        if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)) return null;
        if (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp) return null;
        if (!uri.IsDefaultPort || !string.IsNullOrEmpty(uri.UserInfo)) return null;

        var host = uri.Host.ToLowerInvariant();
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        string? id = null;
        if (host == "youtu.be")
        {
            id = segments.Length == 1 ? segments[0] : null;
        }
        else if (host is "youtube.com" or "www.youtube.com" or "m.youtube.com")
        {
            if (segments is ["watch"])
                id = QueryValue(uri.Query, "v");
            else if (segments is ["shorts" or "live" or "embed", var single])
                id = single;
        }

        return id is not null && YouTubeIdPattern().IsMatch(id) ? $"https://www.youtube.com/watch?v={id}" : null;
    }

    private static string? QueryValue(string query, string name)
    {
        foreach (var pair in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var eq = pair.IndexOf('=');
            if (eq > 0 && pair[..eq] == name) return Uri.UnescapeDataString(pair[(eq + 1)..]);
        }
        return null;
    }

    /// <summary>
    /// The video's type from its first bytes (MP4/MOV/3GP's <c>ftyp</c> box, WebM's EBML header, MPEG's pack header);
    /// null for anything else. The type the browser claims is never used.
    /// </summary>
    public static string? SniffVideo(ReadOnlySpan<byte> head)
    {
        if (head.Length >= 12 && head[4] == (byte)'f' && head[5] == (byte)'t' && head[6] == (byte)'y' && head[7] == (byte)'p')
        {
            var brand = Encoding.ASCII.GetString(head.Slice(8, 4));
            if (brand == "qt  ") return "video/quicktime";
            if (brand.StartsWith("3g", StringComparison.Ordinal)) return "video/3gpp";
            return "video/mp4";
        }
        if (head.Length >= 4 && head[0] == 0x1A && head[1] == 0x45 && head[2] == 0xDF && head[3] == 0xA3) return "video/webm";
        if (head.Length >= 4 && head[0] == 0 && head[1] == 0 && head[2] == 1 && head[3] is 0xBA or 0xB3) return "video/mpeg";
        return null;
    }

    /// <summary>Kept with the other AI calls so the day's requests are counted. Never fails the read.</summary>
    private async Task RecordAsync(
        string userId, IVideoReadingProvider reader, AiCallOutcome outcome, string? code, long started, CancellationToken ct)
    {
        if (usage is null) return;
        try
        {
            var time = clock ?? TimeProvider.System;
            var now = time.GetUtcNow().UtcDateTime;
            await usage.RecordAsync(new AiUsageRecord
            {
                ProviderId = reader.Id.Value,
                Capability = AiCapability.Speech,
                Model = "video-understanding",
                UserId = userId,
                DayBucket = AiUsageRecord.BucketFor(now),
                Units = 1,
                Outcome = outcome,
                ErrorCode = code,
                DurationMs = (int)Math.Min(int.MaxValue, time.GetElapsedTime(started).TotalMilliseconds),
                CreatedAt = now
            }, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning("An AI video reading could not be recorded: {ErrorType}", ex.GetType().Name);
        }
    }
}
