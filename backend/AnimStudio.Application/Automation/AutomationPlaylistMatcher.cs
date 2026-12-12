using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

/// <summary>
/// Picks the channel playlist an automation rule's published videos go into: the rule's chosen
/// playlist when it is still on the channel, otherwise the first playlist whose title names the
/// rule's feed (so a "आज का पंचांग | Daily Panchang" playlist collects every Panchang video).
/// </summary>
public static class AutomationPlaylistMatcher
{
    private static readonly Dictionary<AutomationSourceType, string[]> Keywords = new()
    {
        [AutomationSourceType.HinduPanchang] = ["panchang", "पंचांग", "पञ्चाङ्ग", "choghadiya", "चौघड़िया"],
        [AutomationSourceType.HinduFestival] = ["festival", "tyohar", "त्योहार", "त्यौहार", "vrat", "व्रत"],
        [AutomationSourceType.DailyKatha] = ["katha", "कथा"],
        [AutomationSourceType.AajKaItihaas] = ["itihaas", "itihas", "इतिहास", "history"],
        [AutomationSourceType.Pratiyogita] = ["pratiyogita", "प्रतियोगिता", "quiz", "क्विज़"],
        [AutomationSourceType.FunnyComedy] = ["comedy", "funny", "कॉमेडी", "हास्य"],
        [AutomationSourceType.DailyRashifal] = ["rashifal", "राशिफल", "horoscope"],
        [AutomationSourceType.DevotionalPrarthana] = ["prarthana", "प्रार्थना", "bhakti", "भक्ति", "bhajan", "भजन"],
        [AutomationSourceType.CreatorTips] = ["creator tips", "youtube tips", "creator"],
    };

    /// <returns>The playlist id, or null when none applies.</returns>
    public static string? Pick(AutomationRule? rule, AutomationSourceType sourceType, IReadOnlyList<(string Id, string Title)> playlists)
    {
        if (rule is { AutoAddToPlaylist: false } || playlists.Count == 0) return null;

        if (!string.IsNullOrWhiteSpace(rule?.YouTubePlaylistId))
        {
            var chosen = rule.YouTubePlaylistId.Trim();
            // A chosen playlist that was deleted is not replaced by a guess.
            return playlists.Any(p => string.Equals(p.Id, chosen, StringComparison.Ordinal)) ? chosen : null;
        }

        if (!string.IsNullOrWhiteSpace(rule?.TopicName)
            && playlists.FirstOrDefault(p => string.Equals(p.Title.Trim(), rule.TopicName.Trim(), StringComparison.OrdinalIgnoreCase)) is { Id: { } byTopic })
            return byTopic;

        if (!Keywords.TryGetValue(sourceType, out var words)) return null;
        foreach (var word in words)
        {
            var match = playlists.FirstOrDefault(p => p.Title.Contains(word, StringComparison.OrdinalIgnoreCase));
            if (match.Id is not null) return match.Id;
        }
        return null;
    }
}
