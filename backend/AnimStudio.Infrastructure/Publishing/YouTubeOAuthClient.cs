using System.Net;
using System.Net.Http.Headers;
using System.Security.Authentication;
using System.Text.Json;
using AnimStudio.Infrastructure.Settings;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Publishing;

public sealed class YouTubePublishException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}

public sealed record GoogleTokens(string AccessToken, string? RefreshToken, int ExpiresInSeconds, string Scope);

public sealed record YouTubeChannelInfo(string Id, string Title, string? Handle, string? ThumbnailUrl);

/// <summary>
/// The OAuth 2.0 authorization-code flow against Google, with PKCE, plus the one read
/// needed to learn which channel was chosen on the consent screen.
/// <para>
/// Hosts are fixed. Tokens travel only in request bodies and the <c>Authorization</c>
/// header, never in a URL, and nothing here logs a request - only Google's status and
/// reason code.
/// </para>
/// </summary>
public sealed class YouTubeOAuthClient : IDisposable
{
    private const string AuthorizeUrl = "https://accounts.google.com/o/oauth2/v2/auth";
    private const string TokenUrl = "https://oauth2.googleapis.com/token";
    private const string RevokeUrl = "https://oauth2.googleapis.com/revoke";
    private const string ChannelsUrl = "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true";

    /// <summary>
    /// Upload is the scope that matters; readonly is only so <c>channels.list?mine=true</c>
    /// can say which channel the user picked; force-ssl is what <c>commentThreads.insert</c>
    /// needs to post the first comment, and what the Live Streaming API needs to create a
    /// broadcast and its stream key (<see cref="YouTubeLiveClient"/>). The app never deletes
    /// videos with it; it only edits the snippet of a broadcast it just created. A channel
    /// connected without it still uploads - only comments and live setup are unavailable.
    /// Analytics is read-only: subscribers gained, watch time and retention per video for the
    /// channel analysis (<see cref="YouTubeAnalyticsClient"/>). A channel connected before it
    /// was asked for keeps working without those numbers until it is connected again.
    /// </summary>
    public const string Scopes = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly " + CommentScope + " " + AnalyticsScope;

    public const string CommentScope = "https://www.googleapis.com/auth/youtube.force-ssl";

    public const string AnalyticsScope = "https://www.googleapis.com/auth/yt-analytics.readonly";

    /// <summary>Whether a connection's granted scopes let it read YouTube Analytics.</summary>
    public static bool AllowsAnalytics(string? grantedScopes) =>
        (grantedScopes ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries).Contains(AnalyticsScope, StringComparer.Ordinal);

    /// <summary>
    /// Send to phone (<see cref="GoogleDriveConnectionStore"/>): only files and folders the app
    /// creates itself - never the rest of the Drive. Asked for on its own sign-in, separate
    /// from the channel's, since a brand-account channel has no Drive.
    /// </summary>
    public const string DriveScopes = "https://www.googleapis.com/auth/drive.file";

    /// <summary>
    /// Cloud GPU (<see cref="CloudGpu.CloudGpuConnectionStore"/>): start, stop and read the one
    /// render VM. Asked for on its own admin-only sign-in, never with a channel's.
    /// </summary>
    public const string CloudScopes = "https://www.googleapis.com/auth/compute";

    /// <summary>Whether a connection's granted scopes let it post comments.</summary>
    public static bool AllowsComments(string? grantedScopes) =>
        (grantedScopes ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries).Contains(CommentScope, StringComparer.Ordinal);

    private readonly IOptionsMonitor<YouTubePublishOptions> _options;
    private readonly ILogger<YouTubeOAuthClient> _logger;
    private readonly CentralAdminSecretsProvider? _centralSecrets;
    private readonly HttpClient _http;

    public YouTubeOAuthClient(IOptionsMonitor<YouTubePublishOptions> options, ILogger<YouTubeOAuthClient> logger)
        : this(options, logger, null, null)
    {
    }

    /// <summary>Tests pass a handler; production builds one with TLS 1.2+ and no redirects.</summary>
    public YouTubeOAuthClient(
        IOptionsMonitor<YouTubePublishOptions> options, ILogger<YouTubeOAuthClient> logger,
        HttpMessageHandler? handler, CentralAdminSecretsProvider? centralSecrets = null)
    {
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
            Timeout = TimeSpan.FromSeconds(20)
        };
    }

    public bool IsConfigured
    {
        get
        {
            var (clientId, clientSecret, redirectUri) = ResolveCredentials();
            return !string.IsNullOrWhiteSpace(clientId)
                && !string.IsNullOrWhiteSpace(clientSecret)
                && !string.IsNullOrWhiteSpace(redirectUri);
        }
    }

    /// <param name="scopes"><see cref="Scopes"/> for a channel, <see cref="DriveScopes"/> for a Drive.</param>
    public string BuildAuthorizationUrl(string state, string codeChallenge, string scopes = Scopes, string? redirectUriOverride = null)
    {
        var (clientId, _, configuredRedirectUri) = RequireConfigured();
        var redirectUri = ResolveEffectiveRedirectUri(configuredRedirectUri, redirectUriOverride);
        var query = new Dictionary<string, string>
        {
            ["client_id"] = clientId,
            ["redirect_uri"] = redirectUri,
            ["response_type"] = "code",
            ["scope"] = scopes,
            // offline + consent: a refresh token every time, even for a channel connected before.
            ["access_type"] = "offline",
            ["prompt"] = "consent select_account",
            ["include_granted_scopes"] = "false",
            ["state"] = state,
            ["code_challenge"] = codeChallenge,
            ["code_challenge_method"] = "S256"
        };
        return AuthorizeUrl + "?" + string.Join("&", query.Select(p => $"{p.Key}={Uri.EscapeDataString(p.Value)}"));
    }

    public async Task<GoogleTokens> ExchangeCodeAsync(string code, string codeVerifier, CancellationToken ct, string? redirectUriOverride = null)
    {
        var (clientId, clientSecret, configuredRedirectUri) = await RequireConfiguredAsync(ct).ConfigureAwait(false);
        var redirectUri = ResolveEffectiveRedirectUri(configuredRedirectUri, redirectUriOverride);
        return await TokenRequestAsync(new Dictionary<string, string>
        {
            ["grant_type"] = "authorization_code",
            ["code"] = code,
            ["code_verifier"] = codeVerifier,
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret,
            ["redirect_uri"] = redirectUri
        }, ct).ConfigureAwait(false);
    }

    /// <exception cref="YouTubePublishException">
    /// <c>youtube-reconnect</c> when Google no longer honours the refresh token.
    /// </exception>
    public async Task<GoogleTokens> RefreshAsync(string refreshToken, CancellationToken ct)
    {
        var (clientId, clientSecret, _) = await RequireConfiguredAsync(ct).ConfigureAwait(false);
        return await TokenRequestAsync(new Dictionary<string, string>
        {
            ["grant_type"] = "refresh_token",
            ["refresh_token"] = refreshToken,
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret
        }, ct).ConfigureAwait(false);
    }

    /// <summary>Best effort: a disconnect still removes the saved token if Google can't be reached.</summary>
    public async Task RevokeAsync(string token, CancellationToken ct)
    {
        try
        {
            using var content = new FormUrlEncodedContent(new Dictionary<string, string> { ["token"] = token });
            using var response = await _http.PostAsync(RevokeUrl, content, ct).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode)
                _logger.LogInformation("Google answered {Status} to a token revocation", (int)response.StatusCode);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            _logger.LogWarning("Google could not be reached to revoke a token: {ErrorType}", ex.GetType().Name);
        }
    }

    public async Task<YouTubeChannelInfo> GetMyChannelAsync(string accessToken, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, ChannelsUrl);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await SendAsync(request, ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode)
        {
            var reason = await GoogleErrors.ReadReasonAsync(response, ct).ConfigureAwait(false);
            _logger.LogWarning("YouTube channels.list answered {Status} ({Reason})", (int)response.StatusCode, reason ?? "unknown");
            throw new YouTubePublishException("youtube-channel-failed", "YouTube didn't say which channel was chosen. Try connecting again.");
        }

        await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
        using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
        return ParseChannel(document.RootElement)
            ?? throw new YouTubePublishException("youtube-no-channel",
                "That Google account has no YouTube channel yet. Create one on youtube.com, then connect again.");
    }

    public static YouTubeChannelInfo? ParseChannel(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("items", out var items)
            || items.ValueKind != JsonValueKind.Array || items.GetArrayLength() == 0) return null;

        var item = items[0];
        var id = item.TryGetProperty("id", out var idElement) ? idElement.GetString() : null;
        if (string.IsNullOrWhiteSpace(id)) return null;

        item.TryGetProperty("snippet", out var snippet);
        string? Text(string name) =>
            snippet.ValueKind == JsonValueKind.Object && snippet.TryGetProperty(name, out var v) ? v.GetString() : null;

        string? thumbnail = null;
        if (snippet.ValueKind == JsonValueKind.Object && snippet.TryGetProperty("thumbnails", out var thumbs)
            && thumbs.ValueKind == JsonValueKind.Object)
        {
            // Largest first: the picture can also become a watermark logo, where 88px would be blurry.
            foreach (var size in new[] { "high", "medium", "default" })
            {
                if (thumbs.TryGetProperty(size, out var t) && t.TryGetProperty("url", out var url)
                    && Uri.TryCreate(url.GetString(), UriKind.Absolute, out var parsed) && parsed.Scheme == Uri.UriSchemeHttps)
                {
                    thumbnail = parsed.ToString();
                    break;
                }
            }
        }

        return new YouTubeChannelInfo(id, Text("title") ?? id, Text("customUrl"), thumbnail);
    }

    private async Task<GoogleTokens> TokenRequestAsync(Dictionary<string, string> form, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, TokenUrl) { Content = new FormUrlEncodedContent(form) };
        using var response = await SendAsync(request, ct).ConfigureAwait(false);

        await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
        JsonDocument document;
        try
        {
            document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
        }
        catch (JsonException)
        {
            _logger.LogWarning("Google's token endpoint answered {Status} with a body that isn't JSON", (int)response.StatusCode);
            throw new YouTubePublishException("youtube-token-failed", "Google didn't complete the sign-in. Try connecting again.");
        }

        using (document)
        {
            var root = document.RootElement;
            if (!response.IsSuccessStatusCode)
            {
                var error = root.TryGetProperty("error", out var e) && e.ValueKind == JsonValueKind.String ? e.GetString() : null;
                var safe = error is { Length: <= 64 } && error.All(c => char.IsAsciiLetterOrDigit(c) || c == '_') ? error : "unknown";
                _logger.LogWarning("Google's token endpoint answered {Status} ({Error})", (int)response.StatusCode, safe);

                throw safe switch
                {
                    "invalid_grant" => new YouTubePublishException("youtube-reconnect",
                        "YouTube access for this channel has expired or was removed. Connect the channel again."),
                    "invalid_client" or "unauthorized_client" => new YouTubePublishException("youtube-not-configured",
                        "The server's Google OAuth client is not set up correctly. Ask an admin to check YouTube:Publish."),
                    _ => new YouTubePublishException("youtube-token-failed", "Google didn't complete the sign-in. Try connecting again.")
                };
            }

            var accessToken = root.TryGetProperty("access_token", out var at) ? at.GetString() : null;
            if (string.IsNullOrEmpty(accessToken))
                throw new YouTubePublishException("youtube-token-failed", "Google didn't complete the sign-in. Try connecting again.");

            return new GoogleTokens(
                accessToken,
                root.TryGetProperty("refresh_token", out var rt) ? rt.GetString() : null,
                root.TryGetProperty("expires_in", out var exp) && exp.TryGetInt32(out var seconds) ? seconds : 3600,
                root.TryGetProperty("scope", out var scope) ? scope.GetString() ?? string.Empty : string.Empty);
        }
    }

    private async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        try
        {
            return await _http.SendAsync(request, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            _logger.LogWarning("Google could not be reached: {ErrorType}", ex.GetType().Name);
            throw new YouTubePublishException("youtube-unreachable", "Google couldn't be reached. Check the server's internet connection and try again.");
        }
    }

    private (string? ClientId, string? ClientSecret, string RedirectUri) ResolveCredentials()
    {
        var options = _options.CurrentValue;
        var localId = Normalize(options.ClientId);
        var localSecret = Normalize(options.ClientSecret);
        var central = (localId is null || localSecret is null) && _centralSecrets is not null
            ? _centralSecrets.GetGoogleOAuthCredentials()
            : (ClientId: null, ClientSecret: null);

        return (localId ?? central.ClientId, localSecret ?? central.ClientSecret, options.RedirectUri);
    }

    private async Task<(string? ClientId, string? ClientSecret, string RedirectUri)> ResolveCredentialsAsync(CancellationToken ct)
    {
        var options = _options.CurrentValue;
        var localId = Normalize(options.ClientId);
        var localSecret = Normalize(options.ClientSecret);
        var central = (localId is null || localSecret is null) && _centralSecrets is not null
            ? await _centralSecrets.GetGoogleOAuthCredentialsAsync(ct).ConfigureAwait(false)
            : (ClientId: null, ClientSecret: null);

        return (localId ?? central.ClientId, localSecret ?? central.ClientSecret, options.RedirectUri);
    }

    private (string ClientId, string ClientSecret, string RedirectUri) RequireConfigured()
    {
        var (clientId, clientSecret, redirectUri) = ResolveCredentials();
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret) || string.IsNullOrWhiteSpace(redirectUri))
            throw new YouTubePublishException("youtube-not-configured",
                "Publishing to YouTube isn't set up on this server. Configure Google OAuth credentials in Central Admin or set YouTube:Publish:ClientId, ClientSecret and RedirectUri.");
        return (clientId, clientSecret, redirectUri);
    }

    private async Task<(string ClientId, string ClientSecret, string RedirectUri)> RequireConfiguredAsync(CancellationToken ct)
    {
        var (clientId, clientSecret, redirectUri) = await ResolveCredentialsAsync(ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret) || string.IsNullOrWhiteSpace(redirectUri))
            throw new YouTubePublishException("youtube-not-configured",
                "Publishing to YouTube isn't set up on this server. Configure Google OAuth credentials in Central Admin or set YouTube:Publish:ClientId, ClientSecret and RedirectUri.");
        return (clientId, clientSecret, redirectUri);
    }

    private static string ResolveEffectiveRedirectUri(string configuredRedirectUri, string? redirectUriOverride) =>
        !string.IsNullOrWhiteSpace(redirectUriOverride) && YouTubePublishOptions.IsAllowedRedirect(redirectUriOverride)
            ? redirectUriOverride.Trim()
            : configuredRedirectUri;

    private static string? Normalize(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }

    public void Dispose() => _http.Dispose();
}

internal static class GoogleErrors
{
    /// <summary>Google's first <c>error.errors[].reason</c>, if it is a plain identifier safe to log.</summary>
    public static async Task<string?> ReadReasonAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            await using var body = await response.Content.ReadAsStreamAsync(ct).ConfigureAwait(false);
            using var document = await JsonDocument.ParseAsync(body, cancellationToken: ct).ConfigureAwait(false);
            if (document.RootElement.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.Object
                && error.TryGetProperty("errors", out var errors) && errors.ValueKind == JsonValueKind.Array
                && errors.GetArrayLength() > 0 && errors[0].TryGetProperty("reason", out var reason))
            {
                var text = reason.GetString();
                return text is { Length: <= 64 } && text.All(char.IsAsciiLetterOrDigit) ? text : null;
            }
        }
        catch (JsonException)
        {
            // Not JSON; the status says enough.
        }
        return null;
    }
}
