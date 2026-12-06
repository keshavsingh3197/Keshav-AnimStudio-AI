namespace AnimStudio.Domain.Rendering;

/// <summary>
/// One character of a channel's fixed cast: a character from the owner's Creative Vault, reused in every video the
/// channel makes. Order matters: the first members are cast first when a video has more people than roles.
/// </summary>
public sealed class ChannelCastMember
{
    /// <summary>The Creative Vault character (its pictures, name and voice live there, not here).</summary>
    public string VaultCharacterId { get; set; } = string.Empty;

    /// <summary>The channel's main character: the face of the channel, cast as the lead in every video.</summary>
    public bool IsMain { get; set; }
}

public static class ChannelCast
{
    /// <summary>Ceiling for one channel's cast; a cartoon channel's regulars are a handful, not dozens.</summary>
    public const int MaxMembers = 12;

    /// <summary>
    /// The cast as it is stored: blank and repeated characters dropped, at most <see cref="MaxMembers"/>, and exactly
    /// one main character whenever there is anyone at all (the first one marked main, else the first in the list).
    /// </summary>
    public static List<ChannelCastMember> Normalize(IEnumerable<(string? CharacterId, bool IsMain)> members)
    {
        var cast = new List<ChannelCastMember>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var (raw, isMain) in members)
        {
            var id = raw?.Trim();
            if (string.IsNullOrEmpty(id) || !seen.Add(id)) continue;
            cast.Add(new ChannelCastMember { VaultCharacterId = id, IsMain = isMain });
            if (cast.Count == MaxMembers) break;
        }

        var main = cast.FindIndex(m => m.IsMain);
        for (var i = 0; i < cast.Count; i++) cast[i].IsMain = i == (main < 0 ? 0 : main);
        return cast;
    }
}
