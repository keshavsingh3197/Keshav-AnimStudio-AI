using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Rendering;
using Microsoft.Extensions.Configuration;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class MultiEngine3DTests
{
    [Fact]
    public void BuildCatalog_reports_all_five_engines_and_honors_disable_flags()
    {
        var cfg = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Render:EnableGodot3D"] = "false",
                ["Render:EnableUnity3D"] = "false",
                ["Render:EnableWebGl3D"] = "false"
            })
            .Build();

        var catalog = new ProceduralEngineCapabilitiesService(cfg).DescribeEngines();
        Assert.Equal(5, catalog.Count);
        Assert.Contains(catalog, e => e.Engine == ProceduralRenderEngine.Auto && e.IsAvailable);
        Assert.Contains(catalog, e => e.Engine == ProceduralRenderEngine.CpuFast && e.IsAvailable);
        Assert.Contains(catalog, e => e.Engine == ProceduralRenderEngine.WebGl3D && !e.IsAvailable);
        Assert.Contains(catalog, e => e.Engine == ProceduralRenderEngine.Godot3D);
        Assert.Contains(catalog, e => e.Engine == ProceduralRenderEngine.Unity3D);

        Assert.False(GodotVideoFrameRenderer.IsAvailable(cfg));
        Assert.False(UnityVideoFrameRenderer.IsAvailable(cfg));
        Assert.False(WebGlVideoFrameRenderer.IsAvailable(cfg));
    }

    [Fact]
    public void Auto_uses_Godot_when_it_is_set_up_and_the_cpu_renderer_otherwise()
    {
        var noGodot = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Render:EnableGodot3D"] = "false" })
            .Build();
        Assert.Equal(ProceduralRenderEngine.CpuFast, External3DEngineLocator.ResolveAuto(noGodot));

        var expected = GodotVideoFrameRenderer.IsAvailable() ? ProceduralRenderEngine.Godot3D : ProceduralRenderEngine.CpuFast;
        Assert.Equal(expected, External3DEngineLocator.ResolveAuto(null));
        Assert.NotEqual(ProceduralRenderEngine.WebGl3D, External3DEngineLocator.ResolveAuto(null));
    }

    [Fact]
    public void Engine_directories_for_Godot3D_and_Unity3D_are_discoverable_in_workspace()
    {
        // Discovery walks up from the test binaries, which only works when they are built inside the repo (a normal
        // dotnet test, CI). Built elsewhere (--artifacts-path), there is nothing to discover from, so the engines are
        // found through the config override instead, from this file's own place in the repo.
        var repoRoot = RepoRoot();
        var builtInsideRepo = Path.GetFullPath(AppContext.BaseDirectory)
            .StartsWith(repoRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
        var godotOverride = builtInsideRepo ? null : Path.Combine(repoRoot, "engines", "godot-3d-studio");
        var unityOverride = builtInsideRepo ? null : Path.Combine(repoRoot, "engines", External3DEngineLocator.UnityEngineFolder);

        var godotDir = External3DEngineLocator.ResolveEngineDirectory("godot-3d-studio", "AnimStudioGodot3D.csproj", godotOverride);
        var unityDir = External3DEngineLocator.ResolveEngineDirectory(External3DEngineLocator.UnityEngineFolder, Path.Combine("Assets", "Scripts", "BatchRenderer.cs"), unityOverride);

        Assert.NotNull(godotDir);
        Assert.NotNull(unityDir);
        Assert.True(File.Exists(Path.Combine(godotDir!, "Main.tscn")));
        Assert.True(File.Exists(Path.Combine(unityDir!, "Packages", "manifest.json")));
    }

    /// <summary>tests/AnimStudio.Application.Tests/Rendering/this file, three folders up.</summary>
    private static string RepoRoot([System.Runtime.CompilerServices.CallerFilePath] string thisFile = "") =>
        Path.GetFullPath(Path.Combine(Path.GetDirectoryName(thisFile)!, "..", "..", ".."));
}
