using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class DefaultRenderEngineTests
{
    private static EngineCapabilityInfo Engine(ProceduralRenderEngine e) =>
        new(e, e.ToString(), e.ToString(), "Ready", "", true, null, null, null);

    private static readonly IReadOnlyList<EngineCapabilityInfo> All =
        [Engine(ProceduralRenderEngine.Auto), Engine(ProceduralRenderEngine.Godot3D), Engine(ProceduralRenderEngine.CpuFast)];

    [Theory]
    [InlineData("Godot3D", ProceduralRenderEngine.Godot3D)]
    [InlineData(" cpufast ", ProceduralRenderEngine.CpuFast)]
    [InlineData("Auto", ProceduralRenderEngine.Auto)]
    public void An_engine_name_is_accepted_in_any_case(string value, ProceduralRenderEngine expected)
    {
        Assert.True(DefaultRenderEngine.TryParse(value, out var engine));
        Assert.Equal(expected, engine);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("3")]          // an enum number is not a name
    [InlineData("99")]
    [InlineData("Blender")]
    [InlineData("Godot3D,CpuFast")]
    public void Anything_else_is_refused(string? value) =>
        Assert.False(DefaultRenderEngine.TryParse(value, out _));

    [Fact]
    public void Nothing_stored_or_an_unknown_name_reads_as_Auto()
    {
        Assert.Equal(ProceduralRenderEngine.Auto, DefaultRenderEngine.Parse(null));
        Assert.Equal(ProceduralRenderEngine.Auto, DefaultRenderEngine.Parse("RetiredEngine"));
    }

    [Fact]
    public void Exactly_the_chosen_engine_is_marked_default()
    {
        var marked = DefaultRenderEngine.Mark(All, "Godot3D");
        Assert.Equal([ProceduralRenderEngine.Godot3D], marked.Where(e => e.IsDefault).Select(e => e.Engine));
        Assert.Equal(All.Select(e => e.Engine), marked.Select(e => e.Engine));
    }

    [Fact]
    public void With_nothing_chosen_Auto_is_the_default() =>
        Assert.True(DefaultRenderEngine.Mark(All, null).Single(e => e.IsDefault).Engine == ProceduralRenderEngine.Auto);
}
