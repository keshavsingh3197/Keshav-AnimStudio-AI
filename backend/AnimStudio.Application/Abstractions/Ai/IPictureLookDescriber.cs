namespace AnimStudio.Application.Abstractions.Ai;

/// <summary>
/// What a vision model said about the person in a picture. Every field is untrusted model
/// output: <see cref="Kit.PictureLookSanitizer"/> cleans it before anything is shown or saved.
/// </summary>
public sealed record PictureLookDraft(string? Look, string? Role, string? Gender, string? Age);

/// <summary>
/// Describes the person in a stored picture as a cartoon cast look. The picture leaves this
/// machine, so callers only use it when the user asks for it on that picture.
/// </summary>
public interface IPictureLookDescriber
{
    /// <summary>The model's description, or null when no vision engine is set up or it failed.</summary>
    Task<PictureLookDraft?> DescribeAsync(string storageKey, CancellationToken ct);
}
