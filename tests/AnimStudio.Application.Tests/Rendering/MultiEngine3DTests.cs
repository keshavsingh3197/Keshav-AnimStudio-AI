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
    public void Engine_directories_for_Godot3D_and_Unity3D_are_discoverable_in_workspace()
    {
        var godotDir = External3DEngineLocator.ResolveEngineDirectory("godot-3d-studio", "AnimStudioGodot3D.csproj", null);
        var unityDir = External3DEngineLocator.ResolveEngineDirectory("unity-3d-studio", Path.Combine("Assets", "Scripts", "BatchRenderer.cs"), null);

        Assert.NotNull(godotDir);
        Assert.NotNull(unityDir);
        Assert.True(File.Exists(Path.Combine(godotDir!, "Main.tscn")));
        Assert.True(File.Exists(Path.Combine(unityDir!, "Packages", "manifest.json")));
    }
}
