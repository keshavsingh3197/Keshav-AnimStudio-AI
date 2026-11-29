namespace AnimStudio.Domain.CloudGpu;

/// <summary>
/// The one Google sign-in that lets the server start and stop the Cloud GPU render machine.
/// There is exactly one of it (<see cref="SingletonId"/>): the VM belongs to the app, not to a
/// user, so whichever admin connected it last is recorded but every admin shares it.
/// <para>
/// Like <see cref="Publishing.GoogleDriveConnection"/>, the refresh token exists here only as
/// AES-256-GCM ciphertext and never leaves the server.
/// </para>
/// </summary>
public sealed class CloudGpuConnection
{
    public const string SingletonId = "cloud-gpu";

    public string Id { get; set; } = SingletonId;

    /// <summary>The admin who connected it - a user id, nothing more.</summary>
    public string ConnectedByUserId { get; set; } = string.Empty;

    /// <summary>The Google account, when Google said which one; may be null.</summary>
    public string? AccountEmail { get; set; }

    /// <summary>AES-256-GCM ciphertext of the refresh token, base64.</summary>
    public string RefreshTokenCipher { get; set; } = string.Empty;

    /// <summary>The scopes Google actually granted, space-separated.</summary>
    public string Scopes { get; set; } = string.Empty;

    public DateTime ConnectedAt { get; set; }

    /// <summary>When Google last refused the refresh token. Cleared by reconnecting.</summary>
    public DateTime? RevokedAt { get; set; }
}
