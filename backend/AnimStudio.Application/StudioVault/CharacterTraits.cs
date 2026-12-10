namespace AnimStudio.Application.StudioVault;

/// <summary>One mood or personality dial on a character's design sheet, from its low end (0) to its high end (100).</summary>
public sealed record CharacterTrait(string Id, string Low, string High, string LowManner, string HighManner, string LowActing, string HighActing);

/// <summary>
/// The dials a character's design sheet has (50 is neither end), and what they mean for how the character speaks: a
/// short delivery phrase the speech engine is given with every line of theirs. Pure.
/// </summary>
public static class CharacterTraits
{
    public const int Min = 0;
    public const int Max = 100;
    public const int Neutral = 50;

    /// <summary>At or past this distance from the middle a dial shows in the voice and the acting.</summary>
    private const int Marked = 20;

    public static readonly IReadOnlyList<CharacterTrait> All =
    [
        new("cheerful", "Sad", "Cheerful", "a little sad and soft", "cheerful, with a smile in the voice", "droops", "bounces"),
        new("temper", "Calm", "Angry", "calm and patient", "sharp and quick to anger", "still", "jabs"),
        new("energy", "Slow", "Lively", "slow and unhurried", "lively and quick", "slow", "fast"),
        new("warmth", "Stubborn", "Agreeable", "curt and stubborn", "warm, kind and agreeable", "turns away", "nods"),
        new("confidence", "Shy", "Confident", "shy and hesitant", "confident, clear and strong", "small", "tall"),
    ];

    public static CharacterTrait? Get(string? id) =>
        id is null ? null : All.FirstOrDefault(t => string.Equals(t.Id, id.Trim(), StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// How the character speaks, for the speech engine: each dial set well away from the middle, then their own words
    /// for it; null when nothing is set.
    /// </summary>
    public static string? Manner(IReadOnlyDictionary<string, int>? traits, string? speakingStyle)
    {
        var parts = new List<string>();
        foreach (var trait in All)
        {
            if (traits is null || !traits.TryGetValue(trait.Id, out var value)) continue;
            if (value >= Neutral + Marked) parts.Add(trait.HighManner);
            else if (value <= Neutral - Marked) parts.Add(trait.LowManner);
        }
        if (!string.IsNullOrWhiteSpace(speakingStyle)) parts.Add(speakingStyle.Trim());
        return parts.Count == 0 ? null : "speaks " + string.Join("; ", parts);
    }
}
