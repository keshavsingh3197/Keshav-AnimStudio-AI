namespace AnimStudio.Application.StoryAgent;

/// <summary>
/// The speech voice a person fixed for their own characters (on the character's design sheet), so a character sounds
/// the same in every story they appear in.
/// </summary>
public interface IStoryCastVoiceSource
{
    /// <summary>
    /// The chosen engine voice for each of <paramref name="names"/> that matches one of <paramref name="userId"/>'s
    /// characters; names with no match or no chosen voice are left out. Only that person's characters are looked at.
    /// </summary>
    Task<IReadOnlyDictionary<string, string>> ChosenVoicesAsync(string userId, IEnumerable<string> names, CancellationToken ct);
}
