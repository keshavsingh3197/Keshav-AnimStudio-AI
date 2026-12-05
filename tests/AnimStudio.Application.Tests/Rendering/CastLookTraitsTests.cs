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
}
