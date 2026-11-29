using System.Collections.Concurrent;
using System.Security.Cryptography;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Domain.CloudGpu;
using AnimStudio.Infrastructure.Publishing;
using KeshavSingh.Security;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.CloudGpu;

/// <summary>What the page may know about the Google Cloud sign-in: never the token.</summary>
public sealed record CloudGpuConnectionStatus(bool Connected, bool NeedsReconnect, string? AccountEmail, DateTime? ConnectedAt);

/// <summary>
/// The single Google sign-in the Cloud GPU machine is controlled with. It reuses the app's
/// existing Google OAuth client and PKCE state cache - no new secret - with its own scope
/// (<see cref="YouTubeOAuthClient.CloudScopes"/>) and a <c>cloud.</c> state prefix, and keeps the
/// refresh token encrypted with the same data protector as YouTube and Drive tokens.
/// </summary>
public sealed class CloudGpuConnectionStore(
    ICloudGpuRepository repository,
    YouTubeOAuthClient oauth,
    YouTubeOAuthStateCache pending,
    Lazy<DataProtector> protector,
    TimeProvider clock,
    ILogger<CloudGpuConnectionStore> logger)
{
    public const string ReturnPath = "/admin/cloud-gpu";

    /// <summary>One connection, so one cached access token; shared across requests and the background loop.</summary>
    private static readonly ConcurrentDictionary<string, (string AccessToken, DateTimeOffset ExpiresAt)> AccessTokenCache =
        new(StringComparer.Ordinal);

    public async Task<CloudGpuConnectionStatus> GetStatusAsync(CancellationToken ct)
    {
        var stored = await repository.GetConnectionAsync(ct).ConfigureAwait(false);
        return Describe(stored);
    }

    /// <summary>Where to send the browser to approve Compute Engine access.</summary>
    public string BeginConnect(string userId, string? callbackRedirectUri = null)
    {
        if (!oauth.IsConfigured)
            throw new YouTubePublishException("youtube-not-configured",
                "Google sign-in isn't set up on this server. Configure the Google OAuth client first.");
        try
        {
            _ = protector.Value;
        }
        catch (InvalidOperationException)
        {
            throw new YouTubePublishException("encryption-not-configured",
                "Connections are stored encrypted, and Encryption:DataKey isn't set on this server. Ask an admin to set it.");
        }

        var (state, challenge) = pending.Create(userId, ReturnPath, YouTubeOAuthStateCache.CloudKind, redirectUri: callbackRedirectUri);
        return oauth.BuildAuthorizationUrl(state, challenge, YouTubeOAuthClient.CloudScopes, callbackRedirectUri);
    }

    public async Task<(CloudGpuConnectionStatus Status, string ReturnPath)> CompleteConnectAsync(
        string userId, string? code, string? state, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(state) || state.Length > 128
            || !state.StartsWith(YouTubeOAuthStateCache.CloudStatePrefix, StringComparison.Ordinal)
            || pending.Take(state, userId, YouTubeOAuthStateCache.CloudKind) is not { } started)
            throw new YouTubePublishException("youtube-state-invalid",
                "This sign-in link has expired or was already used. Start connecting Google Cloud again.");

        if (string.IsNullOrWhiteSpace(code) || code.Length > 2048)
            throw new YouTubePublishException("youtube-code-missing", "Google didn't send back a sign-in code. Start connecting Google Cloud again.");

        var tokens = await oauth.ExchangeCodeAsync(code, started.CodeVerifier, ct, started.RedirectUri).ConfigureAwait(false);
        if (!tokens.Scope.Split(' ', StringSplitOptions.RemoveEmptyEntries).Contains(YouTubeOAuthClient.CloudScopes, StringComparer.Ordinal))
        {
            await oauth.RevokeAsync(tokens.RefreshToken ?? tokens.AccessToken, ct).ConfigureAwait(false);
            throw new YouTubePublishException("cloud-scope-missing",
                "Permission to manage Compute Engine wasn't granted. Connect again and leave it ticked.");
        }
        if (string.IsNullOrEmpty(tokens.RefreshToken))
            throw new YouTubePublishException("youtube-no-refresh-token",
                "Google didn't grant lasting access. Remove AnimStudio under myaccount.google.com/permissions, then connect again.");

        var existing = await repository.GetConnectionAsync(ct).ConfigureAwait(false);
        var saved = new CloudGpuConnection
        {
            Id = CloudGpuConnection.SingletonId,
            ConnectedByUserId = userId,
            // The compute scope alone doesn't reveal the account; asking for an email scope just to show it isn't worth it.
            AccountEmail = null,
            RefreshTokenCipher = protector.Value.Encrypt(tokens.RefreshToken),
            Scopes = tokens.Scope,
            ConnectedAt = clock.GetUtcNow().UtcDateTime,
            RevokedAt = null,
        };
        await repository.UpsertConnectionAsync(saved, ct).ConfigureAwait(false);
        AccessTokenCache.TryRemove(CloudGpuConnection.SingletonId, out _);

        logger.LogInformation("Cloud GPU Google access {Action} by user {UserId}", existing is null ? "connected" : "reconnected", userId);
        return (Describe(saved), started.ReturnPath);
    }

    public async Task<bool> DisconnectAsync(CancellationToken ct)
    {
        AccessTokenCache.TryRemove(CloudGpuConnection.SingletonId, out _);
        var stored = await repository.GetConnectionAsync(ct).ConfigureAwait(false);
        if (stored is null) return false;

        if (TryDecrypt(stored) is { } refreshToken)
            await oauth.RevokeAsync(refreshToken, ct).ConfigureAwait(false);

        return await repository.DeleteConnectionAsync(ct).ConfigureAwait(false);
    }

    /// <summary>A fresh access token. Marks the connection for reconnecting if Google refuses the refresh token.</summary>
    public async Task<string> GetAccessTokenAsync(CancellationToken ct)
    {
        var stored = await repository.GetConnectionAsync(ct).ConfigureAwait(false)
            ?? throw new CloudGpuException("cloud-gpu-not-connected", "Connect Google Cloud first.");

        if (stored.RevokedAt is not null)
        {
            AccessTokenCache.TryRemove(stored.Id, out _);
            throw new CloudGpuException("cloud-gpu-reconnect", "Google Cloud access has expired or was removed. Connect again.");
        }

        var now = clock.GetUtcNow();
        if (AccessTokenCache.TryGetValue(stored.Id, out var cached) && cached.ExpiresAt > now)
            return cached.AccessToken;

        var refreshToken = TryDecrypt(stored)
            ?? throw new CloudGpuException("cloud-gpu-reconnect", "The saved Google Cloud access can't be read on this server. Connect again.");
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
            stored.RevokedAt = now.UtcDateTime;
            await repository.UpsertConnectionAsync(stored, CancellationToken.None).ConfigureAwait(false);
            throw new CloudGpuException("cloud-gpu-reconnect", "Google Cloud access has expired or was removed. Connect again.");
        }
        catch (YouTubePublishException ex)
        {
            throw new CloudGpuException(ex.Code == "youtube-unreachable" ? "cloud-gpu-unreachable" : "cloud-gpu-token-failed", ex.Message);
        }
    }

    /// <summary>Drops the cached access token, e.g. after Google answered 401 to it.</summary>
    public static void ForgetAccessToken() => AccessTokenCache.TryRemove(CloudGpuConnection.SingletonId, out _);

    private string? TryDecrypt(CloudGpuConnection stored)
    {
        try
        {
            return protector.Value.Decrypt(stored.RefreshTokenCipher);
        }
        catch (CryptographicException ex)
        {
            logger.LogError(ex,
                "The saved Cloud GPU token could not be decrypted. If Encryption:DataKey was rotated, add the previous key to Encryption:PreviousDataKeys, or reconnect.");
            return null;
        }
    }

    private static CloudGpuConnectionStatus Describe(CloudGpuConnection? c) =>
        c is null
            ? new CloudGpuConnectionStatus(false, false, null, null)
            : new CloudGpuConnectionStatus(true, c.RevokedAt is not null, c.AccountEmail, c.ConnectedAt);
}
