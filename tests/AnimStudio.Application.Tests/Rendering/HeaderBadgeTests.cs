using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class HeaderBadgeTests
{
    private const string Palette = "AAJ KA ITIHAAS • ON THIS DAY";

    [Fact]
    public void A_story_with_no_genre_wears_no_genre_badge()
    {
        Assert.Equal("", HeaderBadge.Choose("[A]: hi", null, null, Palette, "pill", false, false));
        Assert.Equal("", HeaderBadge.Choose("[A]: hi", " ", "  ", Palette, "pill", false, true));
    }

    [Fact]
    public void The_script_header_wins_and_can_hide_the_badge()
    {
        const string script = "[HEADER]:   एक्शन   कथा • MASS ENTRY \n[A]: hi";
        Assert.Equal("एक्शन कथा • MASS ENTRY", HeaderBadge.Choose(script, "AajKaItihaas", "label", Palette, "pill", false, true));
        Assert.Equal("", HeaderBadge.Choose("[badge]: none\n[A]: hi", "AajKaItihaas", "label", Palette, "pill", false, false));
        Assert.Equal("", HeaderBadge.Choose("[Header]:\n[A]: hi", "AajKaItihaas", null, Palette, null, false, false));
    }

    [Fact]
    public void With_a_genre_the_old_order_stays()
    {
        Assert.Equal(Palette, HeaderBadge.Choose("[A]: hi", "AajKaItihaas", null, Palette, "pill", false, false));
        Assert.Equal("pill", HeaderBadge.Choose("[A]: hi", "AajKaItihaas", null, Palette, "pill", false, true));
        Assert.Equal("label", HeaderBadge.Choose("[A]: hi", "AajKaItihaas", " label ", Palette, null, false, true));
        Assert.Equal("label", HeaderBadge.Choose("[A]: hi", "FunnyComedy", "label", Palette, "pill", true, true));
    }

    [Fact]
    public void A_label_alone_is_shown_without_a_genre()
    {
        Assert.Equal("My Channel", HeaderBadge.Choose(null, null, "My Channel", Palette, "pill", false, true));
    }

    [Fact]
    public void A_long_header_is_cut_and_the_line_is_never_spoken()
    {
        var header = SceneDirectives.ReadHeader("[HEADER]: " + new string('x', 200));
        Assert.Equal(SceneDirectives.MaxHeaderLength, header!.Length);
        Assert.Null(SceneDirectives.ReadHeader("[A]: no header here"));

        var plan = DialogueScriptParser.ParsePlan("Gaon", "[HEADER]: MASS ENTRY\n[Rudra]: (angry) Peeche raho.\n[Kalsen]: (proud) Kabhi nahi.", null, 12, true);
        Assert.DoesNotContain(plan.Turns, t => t.SpeakerName.Contains("HEADER", StringComparison.OrdinalIgnoreCase) || t.Text.Contains("MASS ENTRY"));
    }
}
