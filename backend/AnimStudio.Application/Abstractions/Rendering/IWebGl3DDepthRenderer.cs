namespace AnimStudio.Application.Abstractions.Rendering;

/// <summary>
/// Projects a still 2D image or reconstructed 3D CGI render onto a real WebGL2 3D depth-displaced mesh
/// with perspective camera orbit/dolly/pan and atmospheric volumetric lighting, encoded to MP4.
/// </summary>
public interface IWebGl3DDepthRenderer
{
    bool IsAvailable { get; }

    Task<byte[]> RenderImageDepthMp4Async(
        byte[] imageBytes,
        string mimeType,
        int width,
        int height,
        int fps,
        int durationSeconds,
        string cameraMode,
        double depthScale,
        CancellationToken ct);
}
