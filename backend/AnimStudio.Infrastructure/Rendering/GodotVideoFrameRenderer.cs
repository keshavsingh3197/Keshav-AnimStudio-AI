using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using AnimStudio.Application.Rendering;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Launches Godot 4 .NET (Mono) against <c>engines/godot-3d-studio</c> to render stylized PBR 3D movies
/// (Forward+ / Vulkan or Compatibility, Volumetric Fog, Glow, articulated C# characters &amp; synced jaw rigs)
/// off the clock over a loopback RGBA socket into FFmpeg.
/// </summary>
internal static class GodotVideoFrameRenderer
{
    private static readonly SemaphoreSlim BuildGate = new(1, 1);

    public static bool IsAvailable(IConfiguration? configuration = null)
    {
        if (string.Equals(configuration?["Render:EnableGodot3D"], "false", StringComparison.OrdinalIgnoreCase))
            return false;

        var (godotExe, _, projectDir) = External3DEngineLocator.ResolveGodot(configuration);
        return !string.IsNullOrWhiteSpace(godotExe) && !string.IsNullOrWhiteSpace(projectDir);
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
        if (string.Equals(configuration?["Render:EnableGodot3D"], "false", StringComparison.OrdinalIgnoreCase))
            return null;

        var (godotExe, nupkgsDir, projectDir) = External3DEngineLocator.ResolveGodot(configuration);
        if (string.IsNullOrWhiteSpace(godotExe) || string.IsNullOrWhiteSpace(projectDir))
            return null;

        await EnsureProjectBuiltAsync(projectDir, nupkgsDir, logger, ct).ConfigureAwait(false);

        var (jobPath, backdropsDir) = await ProceduralRenderJobWriter.WriteJobAndBackdropsAsync(
            workDir, width, height, fps, durationSeconds, totalFrames, seed,
            resolvedTheme, request, palette, dialoguePlan, speechEnvelope, backdropFrames,
            ct, startFrame, endFrame).ConfigureAwait(false);

        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start(1);
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;

        var driver = string.IsNullOrWhiteSpace(configuration?["Render:GodotDriver"])
            ? "vulkan"
            : configuration!["Render:GodotDriver"]!.Trim();

        var psi = new ProcessStartInfo
        {
            FileName = godotExe,
            WorkingDirectory = projectDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        psi.ArgumentList.Add("--path");
        psi.ArgumentList.Add(projectDir);
        psi.ArgumentList.Add("--windowed");
        psi.ArgumentList.Add("--resolution");
        psi.ArgumentList.Add("64x64");
        psi.ArgumentList.Add("--position");
        psi.ArgumentList.Add("-32000,-32000");
        psi.ArgumentList.Add("--audio-driver");
        psi.ArgumentList.Add("Dummy");
        psi.ArgumentList.Add("--rendering-driver");
        psi.ArgumentList.Add(driver);
        psi.ArgumentList.Add("--");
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
            logger.LogWarning(ex, "Could not launch Godot 4 .NET renderer.");
            listener.Stop();
            proc.Dispose();
            return null;
        }

        _ = DrainStdoutQuietlyAsync(proc.StandardOutput);
        return new TcpPipeFrameSession("godot-3d", "Rendering Godot 4 .NET Cinema", listener, proc, width * height * 4, logger);
    }

    private static async Task EnsureProjectBuiltAsync(string projectDir, string? nupkgsDir, ILogger logger, CancellationToken ct)
    {
        var csprojPath = Path.Combine(projectDir, "AnimStudioGodot3D.csproj");
        var dllPath = Path.Combine(projectDir, ".godot", "mono", "temp", "bin", "Debug", "AnimStudioGodot3D.dll");
        if (File.Exists(dllPath))
        {
            var dllWrite = File.GetLastWriteTimeUtc(dllPath);
            var newestSource = Directory.EnumerateFiles(projectDir, "*.cs", SearchOption.AllDirectories)
                .Concat([csprojPath])
                .Max(File.GetLastWriteTimeUtc);
            if (dllWrite >= newestSource)
                return;
        }

        await BuildGate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            if (File.Exists(dllPath))
            {
                var dllWrite = File.GetLastWriteTimeUtc(dllPath);
                var newestSource = Directory.EnumerateFiles(projectDir, "*.cs", SearchOption.AllDirectories)
                    .Concat([csprojPath])
                    .Max(File.GetLastWriteTimeUtc);
                if (dllWrite >= newestSource)
                    return;
            }

            var psi = new ProcessStartInfo
            {
                FileName = "dotnet",
                WorkingDirectory = projectDir,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            psi.ArgumentList.Add("build");
            psi.ArgumentList.Add(csprojPath);
            if (!string.IsNullOrWhiteSpace(nupkgsDir) && Directory.Exists(nupkgsDir))
                psi.ArgumentList.Add($"-p:RestoreAdditionalProjectSources={nupkgsDir}");

            using var buildProc = Process.Start(psi)
                ?? throw new InvalidOperationException("Failed to start dotnet build for Godot 4 .NET studio.");
            var stdoutTask = buildProc.StandardOutput.ReadToEndAsync(ct);
            var stderrTask = buildProc.StandardError.ReadToEndAsync(ct);
            await buildProc.WaitForExitAsync(ct).ConfigureAwait(false);
            var outText = await stdoutTask.ConfigureAwait(false);
            var errText = await stderrTask.ConfigureAwait(false);
            if (buildProc.ExitCode != 0)
            {
                logger.LogWarning("Godot .NET build failed ({Code}): {Err} {Out}", buildProc.ExitCode, errText, outText);
                throw new InvalidOperationException($"Failed to build engines/godot-3d-studio: {errText}\n{outText}".Trim());
            }
        }
        finally
        {
            BuildGate.Release();
        }
    }

    private static async Task DrainStdoutQuietlyAsync(StreamReader reader)
    {
        try
        {
            var buf = new char[1024];
            while (await reader.ReadAsync(buf.AsMemory()).ConfigureAwait(false) > 0) { }
        }
        catch { /* best effort */ }
    }
}
