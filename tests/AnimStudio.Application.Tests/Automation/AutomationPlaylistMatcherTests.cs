using AnimStudio.Application.Automation;
using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Tests.Automation;

public class AutomationPlaylistMatcherTests
{
    private static readonly (string Id, string Title)[] Playlists =
    [
        ("PLrashifal0001", "आज का राशिफल | Daily Rashifal"),
        ("PLpanchang0001", "आज का पंचांग | Daily Panchang"),
        ("PLcomedy00001", "Funny Cartoon Comedy"),
    ];

    [Theory]
    [InlineData(AutomationSourceType.HinduPanchang, "PLpanchang0001")]
    [InlineData(AutomationSourceType.DailyRashifal, "PLrashifal0001")]
    [InlineData(AutomationSourceType.FunnyComedy, "PLcomedy00001")]
    [InlineData(AutomationSourceType.DailyKatha, null)]
    public void Picks_the_playlist_whose_title_names_the_feed(AutomationSourceType source, string? expected) =>
        Assert.Equal(expected, AutomationPlaylistMatcher.Pick(new AutomationRule(), source, Playlists));

    [Fact]
    public void Matches_a_hindi_only_title()
    {
        (string, string)[] hindi = [("PLhindi000001", "दैनिक पंचांग")];
        Assert.Equal("PLhindi000001", AutomationPlaylistMatcher.Pick(null, AutomationSourceType.HinduPanchang, hindi));
    }

    [Fact]
    public void The_rules_chosen_playlist_wins_and_is_not_replaced_by_a_guess_when_deleted()
    {
        var rule = new AutomationRule { YouTubePlaylistId = "PLcomedy00001" };
        Assert.Equal("PLcomedy00001", AutomationPlaylistMatcher.Pick(rule, AutomationSourceType.HinduPanchang, Playlists));

        rule.YouTubePlaylistId = "PLdeleted0001";
        Assert.Null(AutomationPlaylistMatcher.Pick(rule, AutomationSourceType.HinduPanchang, Playlists));
    }

    [Fact]
    public void Turned_off_rules_never_pick_a_playlist() =>
        Assert.Null(AutomationPlaylistMatcher.Pick(new AutomationRule { AutoAddToPlaylist = false }, AutomationSourceType.HinduPanchang, Playlists));
}
