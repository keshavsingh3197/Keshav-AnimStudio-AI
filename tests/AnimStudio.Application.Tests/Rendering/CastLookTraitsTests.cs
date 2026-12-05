using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class CastLookTraitsTests
{
    [Fact]
    public void A_blacksmith_warrior_in_a_kurta_has_no_helmet_and_carries_his_hammer()
    {
        var t = SceneDirectives.ReadLookTraits("soot-dark kurta, iron kada on wrist, long hammer, scar on cheek, saffron gamchha");
        Assert.Equal(CastHeadwear.None, t.Headwear);
        Assert.Equal("hammer", t.Carry);
        Assert.True(t.Scar);
        Assert.NotNull(t.SashHex);
        Assert.Null(t.CapeHex);
    }

    [Fact]
    public void A_king_in_armour_keeps_his_crown_and_gets_a_crimson_cape()
    {
        var t = SceneDirectives.ReadLookTraits("black armour with gold crown, crimson cape, cruel smile");
        Assert.Equal(CastHeadwear.Crown, t.Headwear);
        Assert.Equal("#A3243A", t.CapeHex);
        Assert.Null(t.Carry);
        Assert.False(t.Scar);
    }

    [Theory]
    [InlineData("steel helmet, chainmail", CastHeadwear.Helmet)]
    [InlineData("white turban, kurta", CastHeadwear.Turban)]
    [InlineData("bare head, armour", CastHeadwear.None)]
    [InlineData("black armour", CastHeadwear.Auto)]
    [InlineData("ash-grey beard, rudraksha mala, wooden staff", CastHeadwear.Auto)]
    [InlineData("गहरा कुर्ता, हथौड़ा", CastHeadwear.None)]
    public void Headwear_comes_from_the_look(string look, CastHeadwear expected) =>
        Assert.Equal(expected, SceneDirectives.ReadLookTraits(look).Headwear);

    [Theory]
    [InlineData("ash-grey beard, rudraksha mala, wooden staff", "staff")]
    [InlineData("torn blue vest, bare feet, holding a small diya", "diya")]
    [InlineData("red sari, तलवार", "sword")]
    [InlineData("rainbow scarf", null)]
    [InlineData("hammer and a sword", "hammer")]
    [InlineData("lipstick, pink top", null)]
    public void The_first_carried_prop_named_wins(string look, string? expected) =>
        Assert.Equal(expected, SceneDirectives.ReadLookTraits(look).Carry);

    [Fact]
    public void A_cape_or_sash_with_no_colour_gets_a_default_and_an_empty_look_reads_nothing()
    {
        var t = SceneDirectives.ReadLookTraits("cape, dupatta");
        Assert.Equal("#A3243A", t.CapeHex);
        Assert.Equal("#E8DCC0", t.SashHex);
        Assert.Same(CastLookTraits.None, SceneDirectives.ReadLookTraits("  "));
        Assert.Same(CastLookTraits.None, SceneDirectives.ReadLookTraits(null));
    }

    [Fact]
    public void Armour_is_read_from_the_look()
    {
        Assert.True(SceneDirectives.ReadLookTraits("black armour with gold crown").Armour);
        Assert.True(SceneDirectives.ReadLookTraits("कवच, तलवार").Armour);
        Assert.False(SceneDirectives.ReadLookTraits("soot-dark kurta").Armour);
    }

    [Fact]
    public void Two_leads_in_the_same_colour_are_pulled_apart_and_different_colours_are_left_alone()
    {
        var lighter = SceneDirectives.SeparateColour("#3A3A44", "#3A3A44");
        Assert.NotEqual("#3A3A44", lighter);
        Assert.True(Distance("#3A3A44", lighter!) >= SceneDirectives.SameColourDistance);
        var deeper = SceneDirectives.SeparateColour("#F2F2F2", "#EEEEEE");
        Assert.True(Distance("#F2F2F2", deeper!) >= SceneDirectives.SameColourDistance);
        Assert.Equal("#2F5FC9", SceneDirectives.SeparateColour("#A3243A", "#2F5FC9"));
        Assert.Equal("#2F5FC9", SceneDirectives.SeparateColour(null, "#2F5FC9"));
        Assert.Null(SceneDirectives.SeparateColour("#2F5FC9", null));
    }

    [Fact]
    public void The_parser_keeps_a_hero_and_a_king_both_in_black_apart()
    {
        const string script = "[CAST]: Kalsen | king | black armour, gold crown\n[CAST]: Rudra | warrior | dark kurta, hammer\n"
            + "[Kalsen]: (angry) Sab mera hai.\n[Rudra]: (calm) Kabhi nahi.";
        var plan = DialogueScriptParser.ParsePlan("Gaon", script, null, 12, true);
        var left = plan.LeftCharacter!.RobeHex!;
        var right = plan.RightCharacter!.RobeHex!;
        Assert.True(Distance(left, right) >= SceneDirectives.SameColourDistance, $"{left} vs {right}");
    }

    private static double Distance(string a, string b)
    {
        int C(string h, int i) => Convert.ToInt32(h.Substring(i, 2), 16);
        double dr = C(a, 1) - C(b, 1), dg = C(a, 3) - C(b, 3), db = C(a, 5) - C(b, 5);
        return Math.Sqrt(dr * dr + dg * dg + db * db);
    }
}
