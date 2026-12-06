using AnimStudio.Application.Recast;

namespace AnimStudio.Application.Tests.Recast;

/// <summary>The title a recast is rendered under, which shows on screen at the top of every frame.</summary>
public sealed class RecastDraftTitleTests
{
    [Fact]
    public void A_source_with_its_own_title_keeps_it()
    {
        Assert.Equal("Sasural ki pehli Holi", RecastService.DraftTitle("Sasural ki pehli Holi", "My project"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void A_pasted_or_untitled_source_uses_the_project_name_not_an_import_label(string? sourceTitle)
    {
        Assert.Equal("Sir Hag Dega - Classroom Recast", RecastService.DraftTitle(sourceTitle, "Sir Hag Dega - Classroom Recast"));
    }

    [Fact]
    public void With_no_title_anywhere_it_is_called_Recast()
    {
        Assert.Equal("Recast", RecastService.DraftTitle(null, " "));
    }
}
