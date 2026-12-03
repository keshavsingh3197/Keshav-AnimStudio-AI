using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Abstractions.Rendering;

/// <summary>
/// Converts uploaded images, videos, or YouTube links into original, realistic 3D CGI scenes and
/// 3D depth-parallax animated MP4s with fine-grained character, prop, and background replacement.
/// </summary>
public interface IScene3DStudioService
{
    Task<Extract3DScenesResponse> ExtractScenesAsync(
        byte[]? uploadBytes,
        string? uploadFileName,
        string? sourceUrl,
        double startSeconds,
        int maxSeconds,
        int frameCount,
        CancellationToken ct);

    Task<Scene3DBlueprint> AnalyzeSceneAsync(
        byte[]? imageBytes,
        string? ticketId,
        int frameIndex,
        CancellationToken ct);

    Task<ConvertTo3DResult> ConvertTo3DAsync(
        ConvertTo3DRequest request,
        string userId,
        CancellationToken ct);

    byte[]? GetPreviewImage(string token, out string mimeType);
}
