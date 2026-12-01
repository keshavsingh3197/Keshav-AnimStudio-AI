using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Rendering;
using Microsoft.Extensions.Configuration;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Auto-discovers installed external 3D engines on Windows/Linux (Godot 4 .NET, Unity Editor, Node + Edge/Chrome WebGL)
/// and reports accurate local availability + setup guidance across the API and Studio UI.
/// </summary>
internal static class External3DEngineLocator
{
    private static (string? GodotExe, string? GodotNupkgs)? _cachedGodot;
    private static string? _cachedUnity;

    public static string? FirstExecutable(string? path) =>
        !string.IsNullOrWhiteSpace(path) && File.Exists(path) ? path : null;

    public static string? FindOnPath(params string[] names)
    {
        var raw = Environment.GetEnvironmentVariable("PATH") ?? string.Empty;
        var dirs = raw.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        foreach (var name in names)
        {
            foreach (var dir in dirs)
            {
                var full = Path.Combine(dir, name);
                if (File.Exists(full)) return full;
            }
        }
        return null;
    }

    public static (string? GodotExe, string? GodotNupkgs, string? ProjectDir) ResolveGodot(IConfiguration? config)
    {
        var cached = _cachedGodot;
        if (cached is null || string.IsNullOrWhiteSpace(cached.Value.GodotExe) || !File.Exists(cached.Value.GodotExe))
        {
            var fresh = DiscoverGodot();
            if (!string.IsNullOrWhiteSpace(fresh.GodotExe))
                _cachedGodot = fresh;
            cached = fresh;
        }
        var (defExe, defNupkgs) = cached.Value;
        var exe = FirstExecutable(config?["Render:GodotPath"]) ?? defExe;
        var nupkgs = defNupkgs;
        if (nupkgs is null && exe is not null)
        {
            var siblingNupkgs = Path.Combine(Path.GetDirectoryName(exe) ?? string.Empty, "GodotSharp", "Tools", "nupkgs");
            if (Directory.Exists(siblingNupkgs)) nupkgs = siblingNupkgs;
        }
        var projectDir = ResolveEngineDirectory("godot-3d-studio", "AnimStudioGodot3D.csproj", config?["Render:GodotProjectPath"]);
        return (exe, nupkgs, projectDir);
    }

    public static (string? UnityExe, string? ProjectDir) ResolveUnity(IConfiguration? config)
    {
        var defUnity = _cachedUnity;
        if (string.IsNullOrWhiteSpace(defUnity) || !File.Exists(defUnity))
        {
            defUnity = DiscoverUnity();
            if (!string.IsNullOrWhiteSpace(defUnity))
                _cachedUnity = defUnity;
        }
        var exe = FirstExecutable(config?["Render:UnityPath"]) ?? defUnity;
        var projectDir = ResolveEngineDirectory("unity-3d-studio", Path.Combine("Assets", "Scripts", "BatchRenderer.cs"), config?["Render:UnityProjectPath"]);
        return (exe, projectDir);
    }

    public static string? ResolveEngineDirectory(string engineFolder, string sentinelRelativePath, string? configOverride)
    {
        if (!string.IsNullOrWhiteSpace(configOverride)
            && File.Exists(Path.Combine(configOverride, sentinelRelativePath)))
        {
            return configOverride;
        }

        foreach (var start in new[] { AppContext.BaseDirectory, Directory.GetCurrentDirectory() })
        {
            var dir = new DirectoryInfo(start);
            for (var depth = 0; depth < 8 && dir is not null; depth++, dir = dir.Parent)
            {
                var candidate = Path.Combine(dir.FullName, "engines", engineFolder);
                if (File.Exists(Path.Combine(candidate, sentinelRelativePath)))
                    return candidate;
            }
        }

        return null;
    }

    private static (string? GodotExe, string? NupkgsDir) DiscoverGodot()
    {
        var exe = FindOnPath("godot_console.exe", "godot_console", "godot-mono.exe", "godot.exe", "godot");

        if (exe is null && OperatingSystem.IsWindows())
        {
            var localPkg = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "WinGet", "Packages");
            if (Directory.Exists(localPkg))
            {
                exe = Directory.EnumerateDirectories(localPkg, "GodotEngine.GodotEngine.Mono*")
                    .SelectMany(pkg => Directory.EnumerateFiles(pkg, "*console*.exe", SearchOption.AllDirectories)
                        .Concat(Directory.EnumerateFiles(pkg, "Godot*win64*.exe", SearchOption.AllDirectories)))
                    .OrderByDescending(p => p.Contains("console", StringComparison.OrdinalIgnoreCase))
                    .FirstOrDefault(File.Exists);
            }

            if (exe is null)
            {
                foreach (var root in new[]
                {
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86)
                })
                {
                    if (string.IsNullOrWhiteSpace(root) || !Directory.Exists(root)) continue;
                    exe = Directory.EnumerateDirectories(root, "Godot*")
                        .SelectMany(d => Directory.EnumerateFiles(d, "*console*.exe", SearchOption.AllDirectories)
                            .Concat(Directory.EnumerateFiles(d, "Godot*.exe", SearchOption.TopDirectoryOnly)))
                        .OrderByDescending(p => p.Contains("console", StringComparison.OrdinalIgnoreCase))
                        .FirstOrDefault(File.Exists);
                    if (exe is not null) break;
                }
            }
        }

        var nupkgs = exe is not null
            ? Path.Combine(Path.GetDirectoryName(exe) ?? string.Empty, "GodotSharp", "Tools", "nupkgs")
            : null;
        return (exe, Directory.Exists(nupkgs) ? nupkgs : null);
    }

    private static string? DiscoverUnity()
    {
        var pathExe = FindOnPath("Unity.exe", "unity-editor", "unity");
        if (pathExe is not null) return pathExe;
        if (!OperatingSystem.IsWindows()) return null;

        var searchRoots = new[]
        {
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Unity", "Hub", "Editor"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Unity", "Hub", "Editor"),
            @"D:\Unity\Hub\Editor",
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Unity", "Editor")
        };

        foreach (var root in searchRoots)
        {
            if (!Directory.Exists(root)) continue;
            var direct = Path.Combine(root, "Unity.exe");
            if (File.Exists(direct)) return direct;

            var hubMatch = Directory.EnumerateDirectories(root)
                .OrderByDescending(Path.GetFileName, StringComparer.OrdinalIgnoreCase)
                .Select(verDir => Path.Combine(verDir, "Editor", "Unity.exe"))
                .FirstOrDefault(File.Exists);
            if (hubMatch is not null) return hubMatch;
        }

        return null;
    }

    public static IReadOnlyList<EngineCapabilityInfo> BuildCatalog(IConfiguration? config)
    {
        var webGlOk = WebGlVideoFrameRenderer.IsAvailable(config);
        var (godotExe, _, godotProject) = ResolveGodot(config);
        var godotOk = !string.IsNullOrWhiteSpace(godotExe) && !string.IsNullOrWhiteSpace(godotProject);
        var (unityExe, unityProject) = ResolveUnity(config);
        var unityOk = !string.IsNullOrWhiteSpace(unityExe) && !string.IsNullOrWhiteSpace(unityProject);

        return
        [
            new EngineCapabilityInfo(
                ProceduralRenderEngine.Auto,
                "Auto",
                "Smart Auto (Real 3D + CPU Fallback)",
                webGlOk ? "Ready • WebGL2" : "Ready • CPU",
                "Uses hardware/WebGL2 Three.js 3D automatically and falls back cleanly to pure-C# rendering if a browser renderer is unavailable.",
                true,
                null,
                null,
                null),
            new EngineCapabilityInfo(
                ProceduralRenderEngine.Godot3D,
                "Godot3D",
                "Godot 4 .NET Cinema (Forward+ / Movie Maker)",
                godotOk ? "Ready • Godot 4 .NET" : "Needs Setup",
                "Renders stylized PBR 3D movies off the clock with Forward+ lighting, glow/bloom, volumetric fog, articulated C# rigs & synced jaw animation.",
                godotOk,
                godotExe,
                godotOk ? null : string.IsNullOrWhiteSpace(godotExe)
                    ? "Godot 4 .NET (Mono) executable was not found on Windows."
                    : "engines/godot-3d-studio project folder was not found.",
                godotOk ? null : "winget install --exact --id GodotEngine.GodotEngine.Mono"),
            new EngineCapabilityInfo(
                ProceduralRenderEngine.WebGl3D,
                "WebGl3D",
                "Three.js Real 3D WebGL (Shadows + VFX)",
                webGlOk ? "Ready • Edge/Chrome" : "Needs Node/Browser",
                "Built-in Three.js 3D stages, dynamic speaker camera cuts, anime/comedy gags, props & particle VFX via headless Chromium.",
                webGlOk,
                null,
                webGlOk ? null : "Requires Node.js plus Microsoft Edge or Google Chrome.",
                null),
            new EngineCapabilityInfo(
                ProceduralRenderEngine.Unity3D,
                "Unity3D",
                "Unity .NET Batchmode Studio (URP)",
                unityOk ? "Ready • Unity" : "Needs Unity + License",
                "Drives Unity Editor (-batchmode) against engines/unity-3d-studio C# URP scenes for custom Unity assets, characters & Timeline lighting.",
                unityOk,
                unityExe,
                unityOk ? null : string.IsNullOrWhiteSpace(unityExe)
                    ? "Unity Editor is not installed yet (or set Render:UnityPath in appsettings)."
                    : "engines/unity-3d-studio project folder was not found.",
                unityOk ? null : "winget install --exact --id Unity.UnityHub (sign in & install Unity Editor, then run scripts/setup-3d-engines.ps1)"),
            new EngineCapabilityInfo(
                ProceduralRenderEngine.CpuFast,
                "CpuFast",
                "Fast CPU 2D/3D Motion",
                "Ready • Pure C#",
                "Ultra-fast deterministic C# rasterizer with zero external process startup; ideal for rapid daily Panchang & Rashifal batches.",
                true,
                null,
                null,
                null)
        ];
    }
}

public sealed class ProceduralEngineCapabilitiesService(IConfiguration configuration) : I3DEngineCapabilitiesProvider
{
    public IReadOnlyList<EngineCapabilityInfo> DescribeEngines() => External3DEngineLocator.BuildCatalog(configuration);
}
