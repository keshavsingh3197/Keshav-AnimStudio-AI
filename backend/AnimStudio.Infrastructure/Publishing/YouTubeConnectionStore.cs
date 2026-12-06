using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Publishing;
using AnimStudio.Domain.Publishing;
using KeshavSingh.Security;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Publishing;

/// <summary>What the UI may know about a connected channel: never the token.</summary>
public sealed record YouTubeConnectionStatus(
    string ChannelId,
    string ChannelTitle,
    string? ChannelHandle,
    string? ThumbnailUrl,
    DateTime ConnectedAt,
    DateTime? LastUploadAt,
    bool NeedsReconnect,
    /// <summary>False for a channel connected before comment permission was asked for; reconnecting fixes it.</summary>
    bool CanComment = false,
    /// <summary>False for a channel connected before analytics permission was asked for; reconnecting fixes it.</summary>
    bool CanReadAnalytics = false);

/// <summary>A connected channel whose details couldn't be re-read from YouTube, and why (safe to show).</summary>
public sealed record YouTubeRefreshFailure(string ChannelId, string ChannelTitle, string Reason);

/// <summary>Every connected channel after a refresh, and the ones YouTube couldn't answer for.</summary>
public sealed record YouTubeRefreshResult(IReadOnlyList<YouTubeConnectionStatus> Channels, IReadOnlyList<YouTubeRefreshFailure> Failed);

/// <summary>
/// Sign-ins that have been started but not finished: the random <c>state</c> sent to Google,
/// the PKCE verifier that goes with it, and whose sign-in it is. Single-use and short-lived,
/// so a <c>state</c> seen in a browser history or a referrer is worthless.
/// </summary>
public sealed class YouTubeOAuthStateCache(TimeProvider clock)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(10);
    private const int MaxPending = 1000;

    private readonly ConcurrentDictionary<string, Pending> _pending = new(StringComparer.Ordinal);

    /// <param name="Target">What the sign-in is for beyond its kind - for a Drive, the channel it belongs to. Set
    /// on the server when the sign-in starts, never read back from the browser.</param>
    public sealed record Pending(string UserId, string CodeVerifier, string ReturnPath, DateTime ExpiresAt, string Kind = ChannelKind, string? Target = null, string? RedirectUri = null);

    /// <summary>A sign-in that connects a YouTube channel.</summary>
    public const string ChannelKind = "youtube";

    /// <summary>
    /// A sign-in that connects a Google Drive. Its state starts with <see cref="DriveStatePrefix"/>,
    /// so the one callback page Google returns to knows which API to hand the code to.
    /// </summary>
    public const string DriveKind = "drive";

    public const string DriveStatePrefix = "drive.";

    /// <summary>
    /// A sign-in that lets the server start and stop the Cloud GPU machine (Compute Engine).
    /// Its state starts with <see cref="CloudStatePrefix"/> so the callback page routes it.
    /// </summary>
    public const string CloudKind = "cloud";

    public const string CloudStatePrefix = "cloud.";

    /// <summary>What a state for this kind of sign-in starts with, so the callback page knows where to send it.</summary>
    public static string PrefixFor(string kind) => kind switch
    {
        DriveKind => DriveStatePrefix,
        CloudKind => CloudStatePrefix,
        _ => string.Empty,
    };

    public (string State, string CodeChallenge) Create(string userId, string returnPath, string kind = ChannelKind, string? target = null, string? redirectUri = null)
    {
        Prune();
        if (_pending.Count >= MaxPending)
            throw new YouTubePublishException("youtube-busy", "Too many sign-ins are in progress. Try again in a few minutes.");

        var state = PrefixFor(kind) + Base64Url(RandomNumberGenerator.GetBytes(32));
        var verifier = Base64Url(RandomNumberGenerator.GetBytes(48));
        _pending[state] = new Pending(userId, verifier, returnPath, clock.GetUtcNow().UtcDateTime + Lifetime, kind, target, redirectUri);

        return (state, Base64Url(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))));
    }

    /// <summary>
    /// The pending sign-in for this state, removed so it can't be used twice - or null if
    /// unknown, expired, someone else's, or started for the other kind of connection.
    /// </summary>
    public Pending? Take(string state, string userId, string kind = ChannelKind)
    {
        if (!_pending.TryRemove(state, out var pending)) return null;
        if (pending.ExpiresAt < clock.GetUtcNow().UtcDateTime || pending.Kind != kind) return null;
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(pending.UserId), Encoding.UTF8.GetBytes(userId))
            ? pending
            : null;
    }

    private void Prune()
    {
        var now = clock.GetUtcNow().UtcDateTime;
        foreach (var (key, value) in _pending)
        {
            if (value.ExpiresAt < now) _pending.TryRemove(key, out _);
        }
    }

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}

/// <summary>
/// Connected YouTube channels per user. Refresh tokens are encrypted at rest with the same
/// AES-256-GCM data protector as AI provider keys and stream keys, and leave this class
/// only as a short-lived access token for an upload that is about to start.
/// </summary>
public sealed partial class YouTubeConnectionStore(
    IYouTubeConnectionRepository repository,
    YouTubeOAuthClient oauth,
    YouTubeOAuthStateCache pending,
    Lazy<DataProtector> protector,
    TimeProvider clock,
    ILogger<YouTubeConnectionStore> logger)
{
    public async Task<IReadOnlyList<YouTubeConnectionStatus>> ListAsync(string userId, CancellationToken ct)
    {
        var stored = await repository.ListByUserAsync(userId, ct).ConfigureAwait(false);
        return [.. stored.Select(Describe)];
    }

    /// <summary>Master oversight: list every connected YouTube channel across all users for administrative monitoring.</summary>
    public async Task<IReadOnlyList<YouTubeConnectionStatus>> ListAllAsync(CancellationToken ct)
    {
        var stored = await repository.ListAllAsync(ct).ConfigureAwait(false);
        return [.. stored.Select(Describe)];
    }

    /// <summary>Where to send the browser to pick and approve a channel.</summary>
    /// <param name="returnPath">An in-app path to come back to; anything else is replaced with <c>/</c>.</param>
    public string BeginConnect(string userId, string? returnPath, string? callbackRedirectUri = null)
    {
        if (!oauth.IsConfigured)
            throw new YouTubePublishException("youtube-not-configured",
                "Publishing to YouTube isn't set up on this server. Ask an admin to set YouTube:Publish:ClientId, ClientSecret and RedirectUri.");

        // Checked before the round trip to Google, not after the user has approved access.
        try
        {
            _ = protector.Value;
        }
        catch (InvalidOperationException)
        {
            throw new YouTubePublishException("encryption-not-configured",
                "Connected channels are stored encrypted, and Encryption:DataKey isn't set on this server. Ask an admin to set it.");
        }

        var (state, challenge) = pending.Create(userId, SafeReturnPath(returnPath), redirectUri: callbackRedirectUri);
        return oauth.BuildAuthorizationUrl(state, challenge, redirectUriOverride: callbackRedirectUri);
    }

    public async Task<(YouTubeConnectionStatus Connection, string ReturnPath)> CompleteConnectAsync(
        string userId, string? code, string? state, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(state) || state.Length > 128
            || pending.Take(state, userId, YouTubeOAuthStateCache.ChannelKind) is not { } started)
        {
            throw new YouTubePublishException("youtube-state-invalid",
                "This sign-in link has expired or was already used. Start connecting the channel again.");
        }

        if (string.IsNullOrWhiteSpace(code) || code.Length > 2048)
            throw new YouTubePublishException("youtube-code-missing", "Google didn't send back a sign-in code. Start connecting the channel again.");

        var tokens = await oauth.ExchangeCodeAsync(code, started.CodeVerifier, ct, started.RedirectUri).ConfigureAwait(false);

        if (!tokens.Scope.Contains("youtube.upload", StringComparison.Ordinal))
        {
            await oauth.RevokeAsync(tokens.RefreshToken ?? tokens.AccessToken, ct).ConfigureAwait(false);
            throw new YouTubePublishException("youtube-scope-missing",
                "Permission to upload videos wasn't granted. Connect again and leave \"Manage your YouTube videos\" ticked.");
        }

        if (string.IsNullOrEmpty(tokens.RefreshToken))
            throw new YouTubePublishException("youtube-no-refresh-token",
                "Google didn't grant lasting access. Remove AnimStudio under myaccount.google.com/permissions, then connect again.");

        var channel = await oauth.GetMyChannelAsync(tokens.AccessToken, ct).ConfigureAwait(false);
        var now = clock.GetUtcNow().UtcDateTime;
        var id = YouTubeChannelConnection.IdFor(userId, channel.Id);
        var existing = await repository.GetAsync(id, ct).ConfigureAwait(false);

        var saved = new YouTubeChannelConnection
        {
            Id = id,
            UserId = userId,
            ChannelId = channel.Id,
            ChannelTitle = Truncate(channel.Title, 200),
            ChannelHandle = channel.Handle is null ? null : Truncate(channel.Handle, 100),
            ThumbnailUrl = channel.ThumbnailUrl,
            RefreshTokenCipher = protector.Value.Encrypt(tokens.RefreshToken),
            Scopes = tokens.Scope,
            ConnectedAt = existing?.ConnectedAt ?? now,
            LastUploadAt = existing?.LastUploadAt,
            RevokedAt = null
        };
        await repository.UpsertAsync(saved, ct).ConfigureAwait(false);
        AccessTokenCache.TryRemove(id, out _);
        VerifiedOwnershipCache.TryRemove(id, out _);

        logger.LogInformation("YouTube channel {ChannelId} {Action} for user {UserId}",
            channel.Id, existing is null ? "connected" : "reconnected", userId);

        return (Describe(saved), started.ReturnPath);
    }

    public async Task<bool> DisconnectAsync(string userId, string channelId, CancellationToken ct)
    {
        var id = YouTubeChannelConnection.IdFor(userId, channelId);
        AccessTokenCache.TryRemove(id, out _);
        VerifiedOwnershipCache.TryRemove(id, out _);
        var stored = await repository.GetAsync(id, ct).ConfigureAwait(false);
        if (stored is null) return false;

        if (TryDecrypt(stored) is { } refreshToken)
            await oauth.RevokeAsync(refreshToken, ct).ConfigureAwait(false);

        var removed = await repository.DeleteAsync(id, ct).ConfigureAwait(false);
        if (removed) logger.LogInformation("YouTube channel {ChannelId} disconnected for user {UserId}", channelId, userId);
        return removed;
    }

    public async Task<YouTubeChannelConnection?> GetAsync(string userId, string channelId, CancellationToken ct) =>
        await repository.GetAsync(YouTubeChannelConnection.IdFor(userId, channelId), ct).ConfigureAwait(false);

    private static readonly ConcurrentDictionary<string, (string AccessToken, DateTimeOffset ExpiresAt)> AccessTokenCache =
        new(StringComparer.Ordinal);

    private static readonly ConcurrentDictionary<string, DateTimeOffset> VerifiedOwnershipCache =
        new(StringComparer.Ordinal);

    /// <summary>
    /// Verifies that the OAuth credentials saved under <paramref name="channelId"/> genuinely answer for
    /// that exact YouTube channel before any bytes are uploaded. Prevents cross-channel uploads when a
    /// Brand Account token was bound to a sibling channel under the same Google account.
    /// </summary>
    public async Task VerifyChannelOwnershipAsync(string userId, string channelId, CancellationToken ct)
    {
        var id = YouTubeChannelConnection.IdFor(userId, channelId);
        var now = clock.GetUtcNow();
        if (VerifiedOwnershipCache.TryGetValue(id, out var verifiedUntil) && verifiedUntil > now)
            return;

        var accessToken = await GetAccessTokenAsync(userId, channelId, ct).ConfigureAwait(false);
        var actual = await oauth.GetMyChannelAsync(accessToken, ct).ConfigureAwait(false);
        if (!string.Equals(actual.Id, channelId, StringComparison.Ordinal))
        {
            AccessTokenCache.TryRemove(id, out _);
            VerifiedOwnershipCache.TryRemove(id, out _);
            var stored = await GetAsync(userId, channelId, ct).ConfigureAwait(false);
            if (stored is not null)
            {
                stored.RevokedAt = now.UtcDateTime;
                await repository.UpsertAsync(stored, CancellationToken.None).ConfigureAwait(false);
            }
            logger.LogError(
                "Refused YouTube upload: saved credentials for '{ChannelTitle}' ({ExpectedId}) actually authorize '{ActualTitle}' ({ActualId}).",
                stored?.ChannelTitle ?? channelId, channelId, actual.Title, actual.Id);
            throw new YouTubePublishException(
                "youtube-channel-mismatch",
                $"Saved YouTube credentials for '{stored?.ChannelTitle ?? channelId}' ({channelId}) actually authorize '{actual.Title}' ({actual.Id}). Reconnect and choose the exact target channel.");
        }

        VerifiedOwnershipCache[id] = now.AddMinutes(10);
    }

    /// <summary>A fresh access token for an upload. Marks the connection for reconnecting if Google refuses it.</summary>
    public async Task<string> GetAccessTokenAsync(string userId, string channelId, CancellationToken ct)
    {
        var stored = await GetAsync(userId, channelId, ct).ConfigureAwait(false)
            ?? throw new YouTubePublishException("youtube-channel-not-connected", "That channel isn't connected any more. Connect it again.");

        if (stored.RevokedAt is not null)
        {
            AccessTokenCache.TryRemove(stored.Id, out _);
            throw new YouTubePublishException("youtube-reconnect",
                "YouTube access for this channel has expired or was removed. Connect the channel again.");
        }

        var now = clock.GetUtcNow();
        if (AccessTokenCache.TryGetValue(stored.Id, out var cached) && cached.ExpiresAt > now)
            return cached.AccessToken;

        var refreshToken = TryDecrypt(stored)
            ?? throw new YouTubePublishException("youtube-reconnect",
                "The saved YouTube access for this channel can't be read on this server. Connect the channel again.");

        try
        {
            var refreshed = await oauth.RefreshAsync(refreshToken, ct).ConfigureAwait(false);
            var ttlSeconds = Math.Max(60, refreshed.ExpiresInSeconds - 120);
            AccessTokenCache[stored.Id] = (refreshed.AccessToken, now.AddSeconds(ttlSeconds));
            return refreshed.AccessToken;
        }
        catch (YouTubePublishException ex) when (ex.Code == "youtube-reconnect")
        {
            AccessTokenCache.TryRemove(stored.Id, out _);
            VerifiedOwnershipCache.TryRemove(stored.Id, out _);
            stored.RevokedAt = now.UtcDateTime;
            await repository.UpsertAsync(stored, CancellationToken.None).ConfigureAwait(false);
            throw;
        }
    }

    /// <summary>
    /// Re-reads every connected channel's name, handle and picture from YouTube, so a channel
    /// renamed (or re-pictured) on YouTube shows up here without reconnecting. A channel
    /// that can't be read is reported, not dropped: its last known identity stays.
    /// </summary>
    public async Task<YouTubeRefreshResult> RefreshAsync(string userId, CancellationToken ct)
    {
        var failed = new List<YouTubeRefreshFailure>();
        foreach (var stored in await repository.ListByUserAsync(userId, ct).ConfigureAwait(false))
        {
            if (stored.RevokedAt is not null)
            {
                failed.Add(new(stored.ChannelId, stored.ChannelTitle, "YouTube access has expired or was removed. Connect the channel again."));
                continue;
            }

            try
            {
                var accessToken = await GetAccessTokenAsync(userId, stored.ChannelId, ct).ConfigureAwait(false);
                var channel = await oauth.GetMyChannelAsync(accessToken, ct).ConfigureAwait(false);
                if (!string.Equals(channel.Id, stored.ChannelId, StringComparison.Ordinal))
                {
                    // The token answers for a different channel than it was saved for; trust neither.
                    logger.LogWarning("YouTube connection {ChannelId} for user {UserId} now reports channel {OtherChannelId}",
                        stored.ChannelId, userId, channel.Id);
                    failed.Add(new(stored.ChannelId, stored.ChannelTitle, "YouTube answered for a different channel. Connect the channel again."));
                    continue;
                }

                var title = Truncate(channel.Title, 200);
                var handle = channel.Handle is null ? null : Truncate(channel.Handle, 100);
                if (stored.ChannelTitle == title && stored.ChannelHandle == handle && stored.ThumbnailUrl == channel.ThumbnailUrl) continue;

                stored.ChannelTitle = title;
                stored.ChannelHandle = handle;
                stored.ThumbnailUrl = channel.ThumbnailUrl;
                await repository.UpsertAsync(stored, ct).ConfigureAwait(false);
                logger.LogInformation("YouTube channel {ChannelId} details refreshed for user {UserId}", stored.ChannelId, userId);
            }
            catch (YouTubePublishException ex)
            {
                failed.Add(new(stored.ChannelId, stored.ChannelTitle, ex.Message));
            }
        }

        return new YouTubeRefreshResult(await ListAsync(userId, ct).ConfigureAwait(false), failed);
    }

    public static YouTubeChannelIdentity ToIdentity(YouTubeConnectionStatus c) =>
        new(c.ChannelId, c.ChannelTitle, c.ChannelHandle, c.ThumbnailUrl);

    public async Task MarkUploadedAsync(string userId, string channelId, CancellationToken ct)
    {
        var stored = await GetAsync(userId, channelId, ct).ConfigureAwait(false);
        if (stored is null) return;
        stored.LastUploadAt = clock.GetUtcNow().UtcDateTime;
        await repository.UpsertAsync(stored, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// Only an in-app path survives: a leading single slash and URL-safe characters. Anything
    /// else - another host, <c>//evil</c>, a <c>javascript:</c> URL - becomes <c>/</c>, so the
    /// callback can never be turned into an open redirect.
    /// </summary>
    public static string SafeReturnPath(string? path) =>
        path is { Length: > 0 and <= 300 } && ReturnPathPattern().IsMatch(path) ? path : "/";

    private string? TryDecrypt(YouTubeChannelConnection stored)
    {
        try
        {
            return protector.Value.Decrypt(stored.RefreshTokenCipher);
        }
        catch (CryptographicException ex)
        {
            logger.LogError(ex,
                "The saved YouTube token for channel {ChannelId} could not be decrypted. " +
                "If Encryption:DataKey was rotated, add the previous key to Encryption:PreviousDataKeys, or reconnect the channel.",
                stored.ChannelId);
            return null;
        }
    }

    private static YouTubeConnectionStatus Describe(YouTubeChannelConnection c) =>
        new(c.ChannelId, c.ChannelTitle, c.ChannelHandle, c.ThumbnailUrl, c.ConnectedAt, c.LastUploadAt, c.RevokedAt is not null,
        YouTubeOAuthClient.AllowsComments(c.Scopes), YouTubeOAuthClient.AllowsAnalytics(c.Scopes));

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max];

    [GeneratedRegex(@"^/(?![/\\])[A-Za-z0-9\-._~/?=&%]*$")]
    private static partial Regex ReturnPathPattern();
}
