using System.Diagnostics;
using AnimStudio.Application.Rendering;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Renders full hardware/WebGL2 3D scenes via headless Edge/Chromium + Three.js and streams
/// top-down RGBA frames over stdout directly into FFmpeg at zero recurring GPU cost.
/// Gracefully reports unavailability in headless test or browserless containers so callers
/// fall back automatically to <see cref="ProceduralSceneRasterizer"/>.
/// </summary>
internal static class WebGlVideoFrameRenderer
{
    private static readonly Lazy<(string? NodeExe, string? BrowserExe)> DiscoveredTools = new(DiscoverTools);

    public static bool IsAvailable(IConfiguration? configuration = null)
    {
        if (string.Equals(configuration?["Render:EnableWebGl3D"], "false", StringComparison.OrdinalIgnoreCase))
            return false;

        var (nodeExe, browserExe) = ResolveTools(configuration);
        return !string.IsNullOrWhiteSpace(nodeExe) && !string.IsNullOrWhiteSpace(browserExe);
    }

    public static string SerializeJobJson(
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
        int backdropCount,
        int startFrame = 0,
        int? endFrame = null) =>
        ProceduralRenderJobWriter.SerializeJobJson(
            width, height, fps, durationSeconds, totalFrames, seed,
            resolvedTheme, request, palette, dialoguePlan, speechEnvelope, backdropCount, startFrame, endFrame);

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
        if (request.RenderEngine == ProceduralRenderEngine.CpuFast)
            return null;
        if (string.Equals(configuration?["Render:EnableWebGl3D"], "false", StringComparison.OrdinalIgnoreCase))
            return null;

        var (nodeExe, browserExe) = ResolveTools(configuration);
        if (string.IsNullOrWhiteSpace(nodeExe) || string.IsNullOrWhiteSpace(browserExe))
            return null;

        Directory.CreateDirectory(workDir);
        var indexPath = Path.Combine(workDir, "index.html");
        var runnerPath = Path.Combine(workDir, "render-3d-frames.mjs");
        var bundlePath = Path.Combine(workDir, "scene-3d.bundle.js");

        await ExtractResourceAsync("AnimStudio.WebGl3D.index.html", indexPath, ct).ConfigureAwait(false);
        await ExtractResourceAsync("AnimStudio.WebGl3D.render-3d-frames.mjs", runnerPath, ct).ConfigureAwait(false);
        await ExtractResourceAsync("AnimStudio.WebGl3D.scene-3d.bundle.js", bundlePath, ct).ConfigureAwait(false);

        var (jobPath, backdropsDir) = await ProceduralRenderJobWriter.WriteJobAndBackdropsAsync(
            workDir, width, height, fps, durationSeconds, totalFrames, seed,
            resolvedTheme, request, palette, dialoguePlan, speechEnvelope, backdropFrames,
            ct, startFrame, endFrame).ConfigureAwait(false);

        var psi = new ProcessStartInfo
        {
            FileName = nodeExe,
            WorkingDirectory = workDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        psi.ArgumentList.Add(runnerPath);
        psi.ArgumentList.Add("--job");
        psi.ArgumentList.Add(jobPath);
        psi.ArgumentList.Add("--browser");
        psi.ArgumentList.Add(browserExe);
        psi.ArgumentList.Add("--html");
        psi.ArgumentList.Add(indexPath);
        psi.ArgumentList.Add("--bundle");
        psi.ArgumentList.Add(bundlePath);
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
                proc.Dispose();
                return null;
            }
        }
        catch (Exception ex) when (ex is System.ComponentModel.Win32Exception or FileNotFoundException)
        {
            logger.LogWarning(ex, "Could not launch Node WebGL 3D renderer.");
            proc.Dispose();
            return null;
        }

        return new WebGlFrameSession(proc, width * height * 4, logger);
    }

    internal static async Task ExtractResourceAsync(string logicalName, string targetPath, CancellationToken ct)
    {
        var asm = typeof(WebGlVideoFrameRenderer).Assembly;
        await using var src = asm.GetManifestResourceStream(logicalName)
            ?? throw new InvalidOperationException($"Missing embedded WebGL 3D resource '{logicalName}'.");
        await using var dst = new FileStream(targetPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true);
        await src.CopyToAsync(dst, ct).ConfigureAwait(false);
    }

    internal static (string? NodeExe, string? BrowserExe) ResolveTools(IConfiguration? config)
    {
        var (defNode, defBrowser) = DiscoveredTools.Value;
        var node = External3DEngineLocator.FirstExecutable(config?["Render:NodePath"]) ?? defNode;
        var browser = External3DEngineLocator.FirstExecutable(config?["Render:BrowserPath"]) ?? defBrowser;
        return (node, browser);
    }

    private static (string? NodeExe, string? BrowserExe) DiscoverTools()
    {
        var node = External3DEngineLocator.FindOnPath("node.exe", "node");
        string[] candidates = OperatingSystem.IsWindows()
            ?
            [
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            ]
            :
            [
                "/usr/bin/google-chrome",
                "/usr/bin/chromium",
                "/usr/bin/chromium-browser",
                "/usr/bin/microsoft-edge",
            ];

        var browser = candidates.FirstOrDefault(File.Exists)
            ?? External3DEngineLocator.FindOnPath("msedge", "google-chrome", "chromium", "chromium-browser");
        return (node, browser);
    }
}

internal sealed class WebGlFrameSession : IFrameRendererSession
{
    public string EngineLabel => "webgl-3d";
    public string StageTitle => "Rendering Real 3D WebGL";
    private readonly Process _proc;
    private readonly int _frameBytes;
    private readonly ILogger _logger;
    private readonly Task<string> _stderrTask;
    private bool _disposed;

    public WebGlFrameSession(Process proc, int frameBytes, ILogger logger)
    {
        _proc = proc;
        _frameBytes = frameBytes;
        _logger = logger;
        _stderrTask = ReadTailAsync(proc.StandardError);
    }

    public async Task<bool> ReadNextFrameAsync(byte[] destination, CancellationToken ct)
    {
        if (destination.Length < _frameBytes)
            throw new ArgumentException("Destination buffer smaller than expected RGBA frame.", nameof(destination));

        var stream = _proc.StandardOutput.BaseStream;
        var total = 0;
        while (total < _frameBytes)
        {
            var n = await stream.ReadAsync(destination.AsMemory(total, _frameBytes - total), ct).ConfigureAwait(false);
            if (n == 0)
            {
                if (total == 0) return false;
                var err = await _stderrTask.ConfigureAwait(false);
                _logger.LogWarning("WebGL 3D renderer ended mid-frame ({Read}/{Expected} bytes): {Err}", total, _frameBytes, err);
                return false;
            }
            total += n;
        }
        return true;
    }

    public async Task<string> GetStderrAsync() => await _stderrTask.ConfigureAwait(false);

    public async ValueTask DisposeAsync()
    {
        if (_disposed) return;
        _disposed = true;
        try
        {
            if (!_proc.HasExited)
            {
                _proc.Kill(entireProcessTree: true);
            }
            await _proc.WaitForExitAsync(CancellationToken.None).ConfigureAwait(false);
        }
        catch { /* best effort */ }
        finally
        {
            _proc.Dispose();
        }
    }

    private static async Task<string> ReadTailAsync(StreamReader reader)
    {
        try
        {
            var text = await reader.ReadToEndAsync().ConfigureAwait(false);
            return text.Length > 1500 ? text[^1500..] : text;
        }
        catch
        {
            return string.Empty;
        }
    }
}
