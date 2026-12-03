using System.Diagnostics;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Infrastructure.Ffmpeg;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Streams a photo or reconstructed 3D CGI keyframe through our WebGL2 200x200 displaced 3D mesh shader
/// in headless Edge/Chrome and pipes top-down RGBA frames directly into FFmpeg to produce a real
/// 3D parallax &amp; lighting MP4.
/// </summary>
internal sealed class WebGl3DDepthRenderer(
    IConfiguration configuration,
    IOptions<FfmpegOptions> ffmpegOptions,
    IRenderWorkspaceFactory workspaces,
    ILogger<WebGl3DDepthRenderer> logger) : IWebGl3DDepthRenderer
{
    public bool IsAvailable => WebGlVideoFrameRenderer.IsAvailable(configuration);

    public async Task<byte[]> RenderImageDepthMp4Async(
        byte[] imageBytes,
        string mimeType,
        int width,
        int height,
        int fps,
        int durationSeconds,
        string cameraMode,
        double depthScale,
        CancellationToken ct)
    {
        var (nodeExe, browserExe) = WebGlVideoFrameRenderer.ResolveTools(configuration);
        if (string.IsNullOrWhiteSpace(nodeExe) || string.IsNullOrWhiteSpace(browserExe))
            throw new InvalidOperationException("Headless WebGL2 (Node + Edge/Chrome) is unavailable on this host.");

        var clampedFps = Math.Clamp(fps, 12, 30);
        var clampedSecs = Math.Clamp(durationSeconds, 2, 24);
        var totalFrames = Math.Max(12, clampedFps * clampedSecs);
        var normalizedScale = Math.Clamp(depthScale, 0.15, 1.0);
        var safeW = width % 2 == 0 ? width : width + 1;
        var safeH = height % 2 == 0 ? height : height + 1;

        await using var ws = await workspaces.CreateAsync($"webgl3d-depth-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var htmlPath = ws.Resolve("graph/depth-3d.html");
        var runnerPath = ws.Resolve("graph/render-3d-frames.mjs");
        var bundlePath = ws.Resolve("graph/depth-3d.js");
        var jobPath = ws.Resolve("graph/depth-job.json");
        var outPath = ws.Resolve("out/depth3d.mp4");

        await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.WebGl3D.depth-3d.html", htmlPath, ct).ConfigureAwait(false);
        await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.WebGl3D.render-3d-frames.mjs", runnerPath, ct).ConfigureAwait(false);
        await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.WebGl3D.depth-3d.js", bundlePath, ct).ConfigureAwait(false);

        var dataUrl = $"data:{(string.IsNullOrWhiteSpace(mimeType) ? "image/png" : mimeType)};base64,{Convert.ToBase64String(imageBytes)}";
        var jobJson = JsonSerializer.Serialize(new
        {
            width = safeW,
            height = safeH,
            fps = clampedFps,
            totalFrames,
            depthScale = normalizedScale,
            cameraMode = string.IsNullOrWhiteSpace(cameraMode) ? "3d-orbit-lr" : cameraMode.Trim(),
            imageDataUrl = dataUrl,
        });
        await File.WriteAllTextAsync(jobPath, jobJson, ct).ConfigureAwait(false);

        var glPsi = new ProcessStartInfo
        {
            FileName = nodeExe,
            WorkingDirectory = ws.RootPath,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        glPsi.ArgumentList.Add(runnerPath);
        glPsi.ArgumentList.Add("--job");
        glPsi.ArgumentList.Add(jobPath);
        glPsi.ArgumentList.Add("--browser");
        glPsi.ArgumentList.Add(browserExe);
        glPsi.ArgumentList.Add("--html");
        glPsi.ArgumentList.Add(htmlPath);
        glPsi.ArgumentList.Add("--bundle");
        glPsi.ArgumentList.Add(bundlePath);

        using var glProc = new Process { StartInfo = glPsi };
        if (!glProc.Start())
            throw new InvalidOperationException("Failed to start WebGL2 3D depth mesh worker.");

        await using var session = new WebGlFrameSession(glProc, safeW * safeH * 4, logger);

        var ffmpegExe = string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfmpegPath)
            ? "ffmpeg"
            : ffmpegOptions.Value.FfmpegPath;

        var ffPsi = new ProcessStartInfo
        {
            FileName = ffmpegExe,
            WorkingDirectory = ws.RootPath,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        foreach (var arg in (string[])
        [
            "-y",
            "-f", "rawvideo",
            "-pixel_format", "rgba",
            "-video_size", $"{safeW}x{safeH}",
            "-framerate", clampedFps.ToString(),
            "-i", "-",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "19",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            outPath
        ])
        {
            ffPsi.ArgumentList.Add(arg);
        }

        using var ffProc = new Process { StartInfo = ffPsi };
        if (!ffProc.Start())
            throw new InvalidOperationException("Failed to start FFmpeg pipe encoder for WebGL2 3D depth output.");

        var ffOutTask = DrainAsync(ffProc.StandardOutput);
        var ffErrTask = DrainAsync(ffProc.StandardError);

        var frameBuf = new byte[safeW * safeH * 4];
        try
        {
            await using (var stdin = ffProc.StandardInput.BaseStream)
            {
                for (var f = 0; f < totalFrames; f++)
                {
                    ct.ThrowIfCancellationRequested();
                    var ok = await session.ReadNextFrameAsync(frameBuf, ct).ConfigureAwait(false);
                    if (!ok)
                    {
                        var glErr = await session.GetStderrAsync().ConfigureAwait(false);
                        throw new InvalidOperationException($"WebGL2 depth renderer ended early at frame {f}/{totalFrames}: {glErr}");
                    }
                    await stdin.WriteAsync(frameBuf, ct).ConfigureAwait(false);
                }
            }

            await ffProc.WaitForExitAsync(ct).ConfigureAwait(false);
            _ = await ffOutTask.ConfigureAwait(false);
            var ffErr = await ffErrTask.ConfigureAwait(false);

            if (ffProc.ExitCode != 0 || !File.Exists(outPath))
                throw new InvalidOperationException($"FFmpeg encoding WebGL2 depth stream failed (exit {ffProc.ExitCode}): {ffErr}");

            return await File.ReadAllBytesAsync(outPath, ct).ConfigureAwait(false);
        }
        catch
        {
            try
            {
                if (!ffProc.HasExited) ffProc.Kill(entireProcessTree: true);
            }
            catch { }
            ws.MarkFailed("WebGL2 depth pipeline interrupted");
            throw;
        }
    }

    private static async Task<string> DrainAsync(StreamReader reader)
    {
        try
        {
            var s = await reader.ReadToEndAsync().ConfigureAwait(false);
            return s.Length > 1500 ? s[^1500..] : s;
        }
        catch
        {
            return string.Empty;
        }
    }
}
