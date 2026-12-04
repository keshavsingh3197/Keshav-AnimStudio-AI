using AnimStudio.Application.Recast;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class CastColourTests
{
    [Theory]
    [InlineData("grey hoodie", "#8A8D93")]
    [InlineData("gray shirt", "#8A8D93")]
    [InlineData("navy blue blazer", "#22305E")]
    [InlineData("beige kurta", "#D9C7A3")]
    [InlineData("off-white kurta", "#D9C7A3")]
    [InlineData("khaki uniform", "#A8955E")]
    [InlineData("olive jacket", "#6B6B2F")]
    [InlineData("स्लेटी कुर्ता", "#8A8D93")]
    [InlineData("dark coat", "#3A3A44")]
    public void New_colour_words_colour_the_top(string look, string hex) =>
        Assert.Equal(hex, SceneDirectives.ReadLookColours(look).Top);

    [Fact]
    public void Dark_and_light_shade_the_colour_instead_of_meaning_black()
    {
        var dark = SceneDirectives.ReadLookColours("dark blue kurta").Top;
        var light = SceneDirectives.ReadLookColours("light blue kurta").Top;
        Assert.NotEqual("#3A3A44", dark);
        Assert.Equal("#1C3979", dark);   // #2F5FC9 at 60%
        Assert.Equal("#8DA7E1", light);  // #2F5FC9 45% of the way to white
    }

    [Fact]
    public void Each_colour_goes_to_the_garment_it_names()
    {
        var c = SceneDirectives.ReadLookColours("black hair, grey hoodie and blue jeans with white sneakers");
        Assert.Equal("#3A3A44", c.Hair);
        Assert.Equal("#8A8D93", c.Top);
        Assert.Equal("#2F5FC9", c.Lower);
        Assert.Equal("#E8E4DA", c.Shoes);
    }

    [Fact]
    public void Accessories_colour_nothing_and_a_dhoti_alone_dresses_the_whole_outfit()
    {
        var dhruv = SceneDirectives.ReadLookColours("saffron dhoti, small gold crown");
        Assert.Equal("#D9661A", dhruv.Top);
        Assert.Equal("#D9661A", dhruv.Lower);

        var rani = SceneDirectives.ReadLookColours("maroon saree, gold border");
        Assert.Equal("#A3243A", rani.Top);
        Assert.Null(rani.Lower);
    }

    [Fact]
    public void Hair_first_no_longer_dresses_the_top_in_the_hair_colour()
    {
        var cast = SceneDirectives.ParseCast("Celia | woman | black hair, red top")!;
        Assert.Equal("#A3243A", cast.RobeHex);
        Assert.Equal("#3A3A44", cast.HairHex);
    }

    [Fact]
    public void Look_colours_reach_the_parsed_cast()
    {
        var plan = DialogueScriptParser.ParsePlan("t",
            "[CAST]: Thom | scholar | grey hoodie, khaki pants, brown sandals, white hair\n[CAST]: Celia | woman | dark blue kurta, black hair\n[Thom]: Hello.\n[Celia]: Hi.", null, 10, true);
        var thom = new[] { plan.LeftCharacter, plan.RightCharacter }.Concat(plan.Supporting).First(c => c?.Name == "Thom")!;
        Assert.Equal("#8A8D93", thom.RobeHex);
        Assert.Equal("#A8955E", thom.LowerHex);
        Assert.Equal("#7A5230", thom.ShoeHex);
        Assert.Equal("#E8E4DA", thom.HairHex);
        var celia = new[] { plan.LeftCharacter, plan.RightCharacter }.Concat(plan.Supporting).First(c => c?.Name == "Celia")!;
        Assert.Equal("#1C3979", celia.RobeHex);
        Assert.Equal("#3A3A44", celia.HairHex);
    }

    [Fact]
    public void A_look_with_no_known_colour_is_flagged_when_recast()
    {
        var result = RecastComposer.Compose(new RecastComposeInput("t",
            [new RecastScene(0, 0, 1, "Auto", "Auto", null)],
            [new RecastLine(0, 0, "S1", "Hi", "calm", null, null, 0, 1)],
            [new RecastCastChoice("S1", "Thom", null, "chartreuse cape")], null));
        Assert.Contains(result.Warnings, w => w.StartsWith("Thom's look names no colour", StringComparison.Ordinal));

        var known = RecastComposer.Compose(new RecastComposeInput("t",
            [new RecastScene(0, 0, 1, "Auto", "Auto", null)],
            [new RecastLine(0, 0, "S1", "Hi", "calm", null, null, 0, 1)],
            [new RecastCastChoice("S1", "Thom", null, "grey hoodie")], null));
        Assert.DoesNotContain(known.Warnings, w => w.Contains("names no colour", StringComparison.Ordinal));
    }
}
