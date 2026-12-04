using System.Diagnostics;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Infrastructure.Ffmpeg;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>Decodes a stored image with ffmpeg into a tiny RGBA grid (for reading colours from reference pictures).</summary>
public sealed class FfmpegImageSampler(
    IRenderWorkspaceFactory workspaces,
    IOptions<FfmpegOptions> ffmpegOptions,
    ILogger<FfmpegImageSampler> logger) : IImageSampler
{
    public async Task<byte[]?> SampleRgbaAsync(string storageKey, int width, int height, CancellationToken ct)
    {
        if (width is < 1 or > 512 || height is < 1 or > 512) throw new ArgumentOutOfRangeException(nameof(width));
        try
        {
            await using var workspace = await workspaces.CreateAsync($"kitref-{Guid.NewGuid():n}", ct).ConfigureAwait(false);
            var input = await workspace.MaterializeAsync(storageKey, "in/ref.img", ct).ConfigureAwait(false);
            var psi = new ProcessStartInfo
            {
                FileName = string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfmpegPath) ? "ffmpeg" : ffmpegOptions.Value.FfmpegPath,
                WorkingDirectory = workspace.RootPath,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            foreach (var arg in new[]
            {
                "-hide_banner", "-nostdin", "-y", "-i", input,
                "-vf", $"scale={width}:{height}:flags=area,format=rgba",
                "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"
            })
                psi.ArgumentList.Add(arg);

            using var proc = new Process { StartInfo = psi };
            if (!proc.Start()) return null;
            using var ms = new MemoryStream(width * height * 4);
            var stdout = proc.StandardOutput.BaseStream.CopyToAsync(ms, ct);
            var stderr = proc.StandardError.ReadToEndAsync(ct);
            await Task.WhenAll(stdout, stderr).ConfigureAwait(false);
            await proc.WaitForExitAsync(ct).ConfigureAwait(false);
            var raw = ms.ToArray();
            return proc.ExitCode == 0 && raw.Length == width * height * 4 ? raw : null;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not decode a reference picture for colour reading.");
            return null;
        }
    }
}
