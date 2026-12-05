using AnimStudio.Application.Automation;

namespace AnimStudio.Application.Tests.Automation;

public sealed class ComedyCompilationPlanTests
{
    [Theory]
    [InlineData(5, 30)]
    [InlineData(90, 90)]
    [InlineData(600, 180)]
    public void Length_is_kept_between_30_seconds_and_3_minutes(int asked, int expected) =>
        Assert.Equal(expected, ComedyCompilationPlan.ClampLength(asked));

    [Fact]
    public void The_first_two_clips_always_go_in_and_later_ones_only_while_the_total_fits()
    {
        Assert.True(ComedyCompilationPlan.Fits(0, 0, 200, 60));
        Assert.True(ComedyCompilationPlan.Fits(1, 200, 200, 60));
        Assert.True(ComedyCompilationPlan.Fits(2, 40, 20, 60));
        Assert.False(ComedyCompilationPlan.Fits(2, 40, 21, 60));
    }

    [Theory]
    [InlineData(1080, 1920, 1080, 1920)]
    [InlineData(1920, 1080, 1920, 1080)]
    [InlineData(720, 720, 1920, 1080)]
    public void Output_is_full_hd_in_the_first_clips_orientation(int w, int h, int outW, int outH) =>
        Assert.Equal((outW, outH), ComedyCompilationPlan.OutputSize(w, h));

    [Fact]
    public void Chapters_start_where_each_clip_starts_and_shorten_long_titles()
    {
        var longTitle = new string('x', 70);
        var chapters = ComedyCompilationPlan.Chapters([("Barber roast", 42.5), ("Gate prank", 61), (longTitle, 10)]);

        Assert.Equal("00:00 Barber roast", chapters[0]);
        Assert.Equal("00:42 Gate prank", chapters[1]);
        Assert.Equal($"01:43 {new string('x', 55)}...", chapters[2]);
    }
}
