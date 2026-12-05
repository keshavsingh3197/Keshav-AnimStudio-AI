namespace AnimStudio.Application.Rendering;

/// <summary>
/// The small badge at the top of a rendered video ("PAURANIK KATHA & DIALOGUE", a date pill...). Each palette's badge
/// names a channel genre, so it is only shown when the video says which genre it is; otherwise a story would wear a
/// badge like "AAJ KA ITIHAAS • ON THIS DAY" just because its theme came from the history palette. Pure.
/// </summary>
public static class HeaderBadge
{
    /// <summary>
    /// The badge text, or "" for no badge. Order: the script's <c>[HEADER]</c> line (which may say <c>none</c>), then the
    /// request's label, then (only when the request names an event type) the portrait poster pill or the palette badge.
    /// </summary>
    public static string Choose(
        string? script,
        string? eventType,
        string? topCategoryLabel,
        string paletteBadge,
        string? posterPill,
        bool isComedyEvent,
        bool isPortrait)
    {
        if (SceneDirectives.ReadHeader(script) is { } fromScript) return fromScript;
        var label = topCategoryLabel?.Trim();
        var hasGenre = !string.IsNullOrWhiteSpace(eventType);
        if (!hasGenre && string.IsNullOrEmpty(label)) return string.Empty;
        if (hasGenre && !isComedyEvent && isPortrait && !string.IsNullOrWhiteSpace(posterPill)) return posterPill;
        return string.IsNullOrEmpty(label) ? paletteBadge : label;
    }
}
