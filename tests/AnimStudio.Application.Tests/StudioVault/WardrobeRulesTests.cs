using AnimStudio.Application.Common;
using AnimStudio.Application.StudioVault;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class WardrobeRulesTests
{
    private static VaultOutfitPieceDto Piece(string id, string colour = "#AABBCC", double scale = 1, double dx = 0, double dy = 0) =>
        new(id, colour, scale, dx, dy);

    [Fact]
    public void Keeps_a_valid_outfit_with_colours_lower_case()
    {
        var clean = WardrobeRules.Validate([Piece("glasses-round"), Piece("hat-topi", "#F8FAFC", 1.4, -0.2, 0.3), Piece("hold-ruler")]);
        Assert.Equal(3, clean.Count);
        Assert.Equal("#f8fafc", clean[1].Colour);
        Assert.Equal(1.4, clean[1].Scale);
    }

    [Fact]
    public void An_empty_or_missing_outfit_takes_everything_off()
    {
        Assert.Empty(WardrobeRules.Validate(null));
        Assert.Empty(WardrobeRules.Validate([]));
    }

    [Theory]
    [InlineData("unknown-item", "#000000", 1, 0, 0)]
    [InlineData("hat-cap", "red", 1, 0, 0)]
    [InlineData("hat-cap", "#00000", 1, 0, 0)]
    [InlineData("hat-cap", "#000000", 0.2, 0, 0)]
    [InlineData("hat-cap", "#000000", 3, 0, 0)]
    [InlineData("hat-cap", "#000000", 1, 1.5, 0)]
    [InlineData("hat-cap", "#000000", double.NaN, 0, 0)]
    [InlineData("hat-cap", "#000000", 1, 0, double.PositiveInfinity)]
    public void Rejects_unknown_items_and_out_of_range_values(string id, string colour, double scale, double dx, double dy)
    {
        var ex = Assert.Throws<EditingException>(() => WardrobeRules.Validate([Piece(id, colour, scale, dx, dy)]));
        Assert.Equal("outfit-invalid", ex.Code);
    }

    [Fact]
    public void Wears_one_item_per_place()
    {
        Assert.Throws<EditingException>(() => WardrobeRules.Validate([Piece("hat-cap"), Piece("hat-crown")]));
    }

    [Fact]
    public void Caps_the_number_of_pieces()
    {
        var many = Enumerable.Range(0, WardrobeRules.MaxPieces + 1).Select(_ => Piece("hat-cap")).ToList();
        Assert.Throws<EditingException>(() => WardrobeRules.Validate(many));
    }
}
