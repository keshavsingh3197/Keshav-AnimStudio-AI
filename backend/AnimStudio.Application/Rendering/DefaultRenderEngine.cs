namespace AnimStudio.Application.Rendering;

/// <summary>
/// The engine every new "make a video" box opens on, chosen once in the admin settings and stored by name in
/// <c>AiSettings.DefaultRenderEngine</c>. A box can still pick another engine for its own video.
/// </summary>
public static class DefaultRenderEngine
{
    /// <summary>A stored name read back as an engine; nothing stored, or a name no longer known, is Auto.</summary>
    public static ProceduralRenderEngine Parse(string? stored) =>
        TryParse(stored, out var engine) ? engine : ProceduralRenderEngine.Auto;

    /// <summary>True for an engine's exact name (any case); numbers and unknown names are refused.</summary>
    public static bool TryParse(string? value, out ProceduralRenderEngine engine)
    {
        engine = ProceduralRenderEngine.Auto;
        var name = value?.Trim();
        // A plain name only: Enum.TryParse would also take numbers and comma-joined combinations.
        if (string.IsNullOrEmpty(name) || !char.IsLetter(name[0]) || !name.All(char.IsLetterOrDigit)) return false;
        return Enum.TryParse(name, ignoreCase: true, out engine) && Enum.IsDefined(engine);
    }

    /// <summary>The engine list with the default marked, so every screen knows which one new boxes open on.</summary>
    public static IReadOnlyList<EngineCapabilityInfo> Mark(IReadOnlyList<EngineCapabilityInfo> engines, string? stored)
    {
        var chosen = Parse(stored);
        return [.. engines.Select(e => e with { IsDefault = e.Engine == chosen })];
    }
}
