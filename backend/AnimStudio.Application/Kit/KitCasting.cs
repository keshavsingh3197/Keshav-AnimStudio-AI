using System.Text.RegularExpressions;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Kit;

namespace AnimStudio.Application.Kit;

/// <summary>A kit character as the renderer needs it: who it replaces, and its model and colours.</summary>
public sealed record KitRenderCharacter(
    string Name,
    string? ModelPath,
    string? HairHex,
    string? LowerHex,
    string? ShoeHex,
    string? SkinHex);

public sealed record KitRenderProp(
    string Id,
    string? BaseProp,
    string? ColorHex,
    double Scale,
    string? ModelPath,
    double SizeMeters,
    string? Grip);

public sealed record KitRenderSet(string Name, IReadOnlyList<string> Settings, string ModelPath, double Scale);

/// <summary>What a render takes from the project's 3D Kit; model paths are local files the renderer can read.</summary>
public sealed record KitLoadout(
    IReadOnlyList<KitRenderCharacter> Characters,
    IReadOnlyList<KitRenderProp> Props,
    IReadOnlyList<KitRenderSet> Sets)
{
    public static readonly KitLoadout Empty = new([], [], []);
    public bool IsEmpty => Characters.Count == 0 && Props.Count == 0 && Sets.Count == 0;

    public KitRenderCharacter? CharacterFor(string name) =>
        Characters.FirstOrDefault(c => string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase));
}

/// <summary>
/// Applies a project's 3D Kit to a parsed script: kit characters take over the speakers they are named after
/// (look, role, colours, model), and kit props are put in the hands of whoever mentions them.
/// Pure, so it is the same in every render chunk and testable without a renderer.
/// </summary>
public static partial class KitCasting
{
    public const string PropPrefix = "kit:";

    public static (ProceduralDialoguePlan Plan, KitLoadout Loadout) Apply(
        ProceduralDialoguePlan plan,
        IReadOnlyList<KitItem> items,
        Func<KitItem, string?> modelPathOf)
    {
        if (items.Count == 0) return (plan, KitLoadout.Empty);

        var characters = items.Where(i => i.Kind == KitItemKind.Character).ToList();
        var props = items.Where(i => i.Kind == KitItemKind.Prop).ToList();
        var renderChars = new List<KitRenderCharacter>();

        ProceduralCharacterProfile? Cast(ProceduralCharacterProfile? p)
        {
            if (p is null) return null;
            var kit = MatchCharacter(characters, p.Name);
            if (kit is null) return p;
            // Colours picked in the kit win; otherwise the kit look's colour words ("grey hoodie, blue jeans") apply.
            var lookColours = SceneDirectives.ReadLookColours(kit.Look);
            renderChars.Add(new KitRenderCharacter(p.Name, modelPathOf(kit),
                Hex(kit.Colors.Hair) ?? lookColours.Hair, Hex(kit.Colors.Lower) ?? lookColours.Lower,
                Hex(kit.Colors.Shoes) ?? lookColours.Shoes, Hex(kit.Colors.Skin)));
            return p with
            {
                Look = string.IsNullOrWhiteSpace(kit.Look) ? p.Look : kit.Look.Trim(),
                RobeHex = Hex(kit.Colors.Top) ?? lookColours.Top ?? p.RobeHex,
                Role = ParseRole(kit.Role) ?? p.Role
            };
        }

        var left = Cast(plan.LeftCharacter);
        var right = Cast(plan.RightCharacter);
        var supporting = plan.Supporting.Select(s => Cast(s)!).ToList();
        var roleByName = new[] { left, right }.Concat(supporting).Where(c => c is not null)
            .GroupBy(c => c!.Name, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First()!.Role, StringComparer.OrdinalIgnoreCase);

        var renderProps = props.Select(p => new KitRenderProp(
            PropPrefix + p.Id,
            string.IsNullOrWhiteSpace(p.BaseProp) ? null : p.BaseProp.Trim(),
            Hex(p.ColorHex),
            Math.Clamp(p.Scale <= 0 ? 1 : p.Scale, 0.1, 5),
            modelPathOf(p),
            Math.Clamp(p.SizeMeters <= 0 ? 0.25 : p.SizeMeters, 0.03, 3),
            string.IsNullOrWhiteSpace(p.Grip) ? null : p.Grip.Trim())).ToList();

        var turns = plan.Turns.Select(t =>
        {
            var role = roleByName.TryGetValue(t.SpeakerName, out var r) ? r : t.SpeakerRole;
            if (t.IsTitleHook) return t with { SpeakerRole = role };
            return t with
            {
                SpeakerRole = role,
                SpeakerProp = PropFor(props, t.SpeakerProp, t.Text) ?? t.SpeakerProp,
                ListenerProp = PropFor(props, t.ListenerProp, null) ?? t.ListenerProp
            };
        }).ToList();

        var sets = items
            .Where(i => i.Kind == KitItemKind.Set)
            .Select(i => (Item: i, Path: modelPathOf(i)))
            .Where(x => !string.IsNullOrWhiteSpace(x.Path))
            .Select(x => new KitRenderSet(x.Item.Name, x.Item.Settings, x.Path!, Math.Clamp(x.Item.Scale <= 0 ? 1 : x.Item.Scale, 0.01, 100)))
            .ToList();

        var newPlan = plan with
        {
            LeftCharacter = left,
            RightCharacter = right,
            SupportingCast = supporting,
            Turns = turns
        };
        return (newPlan, new KitLoadout(renderChars, renderProps, sets));
    }

    /// <summary>A kit character for a speaker: by name first, then by any of its other names.</summary>
    public static KitItem? MatchCharacter(IReadOnlyList<KitItem> characters, string speaker)
    {
        var name = speaker.Trim();
        return characters.FirstOrDefault(c => string.Equals(c.Name.Trim(), name, StringComparison.OrdinalIgnoreCase))
            ?? characters.FirstOrDefault(c => c.Keywords.Any(k => string.Equals(k.Trim(), name, StringComparison.OrdinalIgnoreCase)));
    }

    /// <summary>
    /// The kit prop for a line: one whose keyword the line says (the most specific signal), else one whose name or
    /// keyword equals the prop the script already chose (so a kit "teacup" replaces the built-in one).
    /// </summary>
    public static string? PropFor(IReadOnlyList<KitItem> props, string? current, string? text)
    {
        if (props.Count == 0) return null;
        if (!string.IsNullOrWhiteSpace(text))
        {
            var hit = props.FirstOrDefault(p => Words(p).Any(w => Mentions(text, w)));
            if (hit is not null) return PropPrefix + hit.Id;
        }
        if (string.IsNullOrWhiteSpace(current) || current.StartsWith(PropPrefix, StringComparison.Ordinal)) return null;
        var byTag = props.FirstOrDefault(p => Words(p).Any(w => string.Equals(w, current.Trim(), StringComparison.OrdinalIgnoreCase)));
        return byTag is null ? null : PropPrefix + byTag.Id;
    }

    private static IEnumerable<string> Words(KitItem p) =>
        p.Keywords.Append(p.Name).Select(w => w.Trim()).Where(w => w.Length >= 2);

    /// <summary>Whole-word match for Latin words ("cup" is not in "cupboard"); plain containment for other scripts.</summary>
    private static bool Mentions(string text, string word)
    {
        if (word.All(c => c < 0x80))
            return Regex.IsMatch(text, $@"(?<![A-Za-z0-9]){Regex.Escape(word)}(?![A-Za-z0-9])", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));
        return text.Contains(word, StringComparison.OrdinalIgnoreCase);
    }

    private static CharacterVisualRole? ParseRole(string? role) =>
        Enum.TryParse<CharacterVisualRole>(role?.Trim(), ignoreCase: true, out var r) && r != CharacterVisualRole.Narrator ? r : null;

    /// <summary>#RRGGBB or null.</summary>
    public static string? Hex(string? value) =>
        value is { } v && HexRegex().IsMatch(v.Trim()) ? v.Trim().ToUpperInvariant() : null;

    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex HexRegex();
}
