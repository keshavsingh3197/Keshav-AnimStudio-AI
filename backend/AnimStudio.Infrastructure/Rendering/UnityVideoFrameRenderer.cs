using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using AnimStudio.Application.Rendering;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Drives Unity Editor in <c>-batchmode</c> against <c>engines/experimental/unity-3d-studio</c> to render URP 3D scenes
/// with Timeline/character rigs &amp; synced voice lips over a loopback RGBA socket into FFmpeg.
/// </summary>
internal static class UnityVideoFrameRenderer
{
    public static bool IsAvailable(IConfiguration? configuration = null)
    {
        if (string.Equals(configuration?["Render:EnableUnity3D"], "false", StringComparison.OrdinalIgnoreCase))
            return false;

        var (unityExe, projectDir) = External3DEngineLocator.ResolveUnity(configuration);
        return !string.IsNullOrWhiteSpace(unityExe) && !string.IsNullOrWhiteSpace(projectDir);
    }

    public static async Task<IFrameRendererSession?> TryStartSessionAsync(
        string workDir,
        int width,
        int height,
        int fps,
        int durationSeconds,
        int totalFrames,
        int seed,
        ProceduralSceneTheme resolvedTheme,
        ProceduralVideoRequest request,
        ProceduralEventPalette palette,
        ProceduralDialoguePlan dialoguePlan,
        float[]? speechEnvelope,
        IReadOnlyList<byte[]>? backdropFrames,
        IConfiguration? configuration,
        ILogger logger,
        CancellationToken ct,
        int startFrame = 0,
        int? endFrame = null)
    {
        if (string.Equals(configuration?["Render:EnableUnity3D"], "false", StringComparison.OrdinalIgnoreCase))
            return null;

        var (unityExe, projectDir) = External3DEngineLocator.ResolveUnity(configuration);
        if (string.IsNullOrWhiteSpace(unityExe) || string.IsNullOrWhiteSpace(projectDir))
            return null;

        var (jobPath, backdropsDir) = await ProceduralRenderJobWriter.WriteJobAndBackdropsAsync(
            workDir, width, height, fps, durationSeconds, totalFrames, seed,
            resolvedTheme, request, palette, dialoguePlan, speechEnvelope, backdropFrames,
            ct, startFrame, endFrame).ConfigureAwait(false);

        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start(1);
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        var unityLog = Path.Combine(workDir, "unity-batch.log");

        var psi = new ProcessStartInfo
        {
            FileName = unityExe,
            WorkingDirectory = projectDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        psi.ArgumentList.Add("-batchmode");
        psi.ArgumentList.Add("-quit");
        psi.ArgumentList.Add("-projectPath");
        psi.ArgumentList.Add(projectDir);
        psi.ArgumentList.Add("-executeMethod");
        psi.ArgumentList.Add("AnimStudio.UnityStudio.BatchRenderer.Run");
        psi.ArgumentList.Add("-logFile");
        psi.ArgumentList.Add(unityLog);
        psi.ArgumentList.Add("--animstudio-job");
        psi.ArgumentList.Add(jobPath);
        psi.ArgumentList.Add("--pipe-port");
        psi.ArgumentList.Add(port.ToString(System.Globalization.CultureInfo.InvariantCulture));
        if (!string.IsNullOrEmpty(backdropsDir))
        {
            psi.ArgumentList.Add("--backdrops");
            psi.ArgumentList.Add(backdropsDir);
        }

        var proc = new Process { StartInfo = psi };
        try
        {
            if (!proc.Start())
            {
                listener.Stop();
                proc.Dispose();
                return null;
            }
        }
        catch (Exception ex) when (ex is System.ComponentModel.Win32Exception or FileNotFoundException)
        {
            logger.LogWarning(ex, "Could not launch Unity Batchmode renderer.");
            listener.Stop();
            proc.Dispose();
            return null;
        }

        _ = DrainStdoutAsync(proc.StandardOutput);
        return new TcpPipeFrameSession("unity-3d", "Rendering Unity 3D Batchmode", listener, proc, width * height * 4, logger, unityLog);
    }

    private static async Task DrainStdoutAsync(StreamReader reader)
    {
        try
        {
            var buf = new char[1024];
            while (await reader.ReadAsync(buf.AsMemory()).ConfigureAwait(false) > 0) { }
        }
        catch { /* best effort */ }
    }
}
