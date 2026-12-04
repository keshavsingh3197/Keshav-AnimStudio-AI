using System.Text.Json;
using System.Text.Json.Serialization;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Kit;
using AnimStudio.Domain.Projects;

namespace AnimStudio.Application.Kit;

public sealed record KitColorsInput(string? Hair, string? Skin, string? Top, string? Lower, string? Shoes);

/// <summary>Everything a kit item can be edited to; also the shape of an exported character card.</summary>
public sealed record KitItemInput
{
    public KitItemKind Kind { get; init; }
    public string Name { get; init; } = string.Empty;
    public IReadOnlyList<string>? Keywords { get; init; }
    public string? Look { get; init; }
    public string? Role { get; init; }
    public KitColorsInput? Colors { get; init; }
    public string? BaseProp { get; init; }
    public string? ColorHex { get; init; }
    public string? Grip { get; init; }
    public double? SizeMeters { get; init; }
    public double? Scale { get; init; }
    public IReadOnlyList<string>? Settings { get; init; }
    public IReadOnlyDictionary<string, string>? ReferenceAssetIds { get; init; }
}

/// <summary>A portable kit card: the item's settings without project ids or files, for sharing between projects.</summary>
public sealed record KitCard(string Format, int Version, KitItemInput Item)
{
    public const string FormatName = "animstudio.kit-card";
}

/// <summary>
/// The 3D Kit of one project: create and edit characters, props and sets, import/export them as cards, generate
/// them from a script's cast, store imported .glb models and read colours from reference pictures.
/// Every call checks the project belongs to the user.
/// </summary>
public sealed class KitService(
    IKitItemRepository items,
    IProjectRepository projects,
    IAssetRepository assets,
    IObjectStore store,
    IImageSampler sampler,
    TimeProvider clock,
    IPictureLookDescriber? describer = null)
{
    public const int MaxItemsPerProject = 300;
    private const int MaxNameLength = 80;
    private const int MaxLookLength = 600;
    private const int MaxKeywords = 20;

    public static readonly JsonSerializerOptions CardJson = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
        WriteIndented = true,
        MaxDepth = 16
    };

    public async Task<IReadOnlyList<KitItem>> ListAsync(string projectId, string userId, CancellationToken ct)
    {
        await LoadProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        return await items.ListByProjectAsync(projectId, ct).ConfigureAwait(false);
    }

    public async Task<KitItem> GetAsync(string id, string userId, CancellationToken ct)
    {
        var item = await items.GetAsync(id, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        await LoadProjectAsync(item.ProjectId, userId, ct).ConfigureAwait(false);
        return item;
    }

    public async Task<KitItem> CreateAsync(string projectId, string userId, KitItemInput input, CancellationToken ct)
    {
        await LoadProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        var existing = await items.ListByProjectAsync(projectId, ct).ConfigureAwait(false);
        if (existing.Count >= MaxItemsPerProject)
            throw EditingException.Conflict("kit-full", $"A project's kit holds at most {MaxItemsPerProject} items.");

        var now = clock.GetUtcNow().UtcDateTime;
        var item = new KitItem { ProjectId = projectId, CreatedAt = now };
        await ApplyAsync(item, input, ct).ConfigureAwait(false);
        item.UpdatedAt = now;
        await items.InsertAsync(item, ct).ConfigureAwait(false);
        return item;
    }

    public async Task<KitItem> UpdateAsync(string id, string userId, KitItemInput input, CancellationToken ct)
    {
        var item = await GetAsync(id, userId, ct).ConfigureAwait(false);
        await ApplyAsync(item, input with { Kind = item.Kind }, ct).ConfigureAwait(false);
        item.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await items.ReplaceAsync(item, ct).ConfigureAwait(false);
        return item;
    }

    public async Task DeleteAsync(string id, string userId, CancellationToken ct)
    {
        var item = await GetAsync(id, userId, ct).ConfigureAwait(false);
        await items.DeleteAsync(item.Id, ct).ConfigureAwait(false);
        if (item.ModelStorageKey is { } key)
            await store.DeleteAsync(key, ct).ConfigureAwait(false);
    }

    /// <summary>Stores a validated .glb as the item's model, replacing any earlier one.</summary>
    public async Task<KitItem> SetModelAsync(string id, string userId, Stream content, long length, string? fileName, CancellationToken ct)
    {
        var item = await GetAsync(id, userId, ct).ConfigureAwait(false);
        if (!string.Equals(Path.GetExtension(fileName ?? string.Empty), ".glb", StringComparison.OrdinalIgnoreCase))
            throw EditingException.Invalid("model-not-glb", "Upload a .glb file (binary glTF).");

        // Validated from a seekable copy, so the bytes checked are the bytes stored.
        await using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, ct).ConfigureAwait(false);
        if (buffer.Length != length) length = buffer.Length;
        buffer.Position = 0;
        var check = await GlbValidator.ValidateAsync(buffer, length, ct).ConfigureAwait(false);
        if (!check.IsValid)
            throw EditingException.Invalid(check.Code!, check.Message!);

        var oldKey = item.ModelStorageKey;
        var key = $"projects/{item.ProjectId}/kit/{Guid.NewGuid():n}.glb";
        buffer.Position = 0;
        await store.SaveAsync(key, buffer, "model/gltf-binary", ct).ConfigureAwait(false);

        item.ModelStorageKey = key;
        item.ModelFileName = Uploads.UploadValidator.SanitizeDisplayName(fileName);
        item.ModelSizeBytes = length;
        item.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await items.ReplaceAsync(item, ct).ConfigureAwait(false);
        if (oldKey is not null && oldKey != key)
            await store.DeleteAsync(oldKey, ct).ConfigureAwait(false);
        return item;
    }

    public async Task<KitItem> RemoveModelAsync(string id, string userId, CancellationToken ct)
    {
        var item = await GetAsync(id, userId, ct).ConfigureAwait(false);
        if (item.ModelStorageKey is { } key)
        {
            item.ModelStorageKey = null;
            item.ModelFileName = null;
            item.ModelSizeBytes = 0;
            item.UpdatedAt = clock.GetUtcNow().UtcDateTime;
            await items.ReplaceAsync(item, ct).ConfigureAwait(false);
            await store.DeleteAsync(key, ct).ConfigureAwait(false);
        }
        return item;
    }

    public async Task<(Stream Stream, string FileName)> OpenModelAsync(string id, string userId, CancellationToken ct)
    {
        var item = await GetAsync(id, userId, ct).ConfigureAwait(false);
        if (item.ModelStorageKey is null) throw new KeyNotFoundException();
        var stream = await store.OpenAsync(item.ModelStorageKey, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        return (stream, item.ModelFileName ?? "model.glb");
    }

    public static KitCard ToCard(KitItem item) => new(KitCard.FormatName, 1, new KitItemInput
    {
        Kind = item.Kind,
        Name = item.Name,
        Keywords = item.Keywords,
        Look = item.Look,
        Role = item.Role,
        Colors = new KitColorsInput(item.Colors.Hair, item.Colors.Skin, item.Colors.Top, item.Colors.Lower, item.Colors.Shoes),
        BaseProp = item.BaseProp,
        ColorHex = item.ColorHex,
        Grip = item.Grip,
        SizeMeters = item.SizeMeters,
        Scale = item.Scale,
        Settings = item.Settings
    });

    /// <summary>Creates an item from an exported card (reference pictures and models are not part of a card).</summary>
    public async Task<KitItem> ImportCardAsync(string projectId, string userId, string json, CancellationToken ct)
    {
        if (json.Length > 64 * 1024)
            throw EditingException.Invalid("card-too-large", "That card is too large.");
        KitCard? card;
        try
        {
            card = JsonSerializer.Deserialize<KitCard>(json, CardJson);
        }
        catch (JsonException)
        {
            throw EditingException.Invalid("card-invalid", "That is not a 3D Kit card.");
        }
        if (card is null || card.Format != KitCard.FormatName || card.Version != 1 || card.Item is null)
            throw EditingException.Invalid("card-invalid", "That is not a 3D Kit card.");
        return await CreateAsync(projectId, userId, card.Item with { ReferenceAssetIds = null }, ct).ConfigureAwait(false);
    }

    /// <summary>
    /// Adds a kit character for everyone in a script's cast that has none yet, with the script's look and role, and
    /// (when asked) a kit prop for each built-in prop the script uses, so they can be recoloured or swapped.
    /// </summary>
    public async Task<IReadOnlyList<KitItem>> GenerateFromScriptAsync(string projectId, string userId, string script, bool includeProps, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(script))
            throw EditingException.Invalid("script-required", "Paste a script with speaker lines first.");
        if (script.Length > 200_000)
            throw EditingException.Invalid("script-too-long", "That script is too long.");
        await LoadProjectAsync(projectId, userId, ct).ConfigureAwait(false);

        var plan = DialogueScriptParser.ParsePlan("Kit", script, null, 600, enableDialogue: true);
        var existing = await items.ListByProjectAsync(projectId, ct).ConfigureAwait(false);
        var characters = existing.Where(i => i.Kind == KitItemKind.Character).ToList();
        var created = new List<KitItem>();

        var cast = new[] { plan.LeftCharacter, plan.RightCharacter }.Concat(plan.Supporting)
            .Where(c => c is not null && c.Role != CharacterVisualRole.Narrator)
            .DistinctBy(c => c!.Name, StringComparer.OrdinalIgnoreCase);
        foreach (var c in cast)
        {
            if (KitCasting.MatchCharacter(characters, c!.Name) is not null) continue;
            var item = await CreateAsync(projectId, userId, new KitItemInput
            {
                Kind = KitItemKind.Character,
                Name = c.Name,
                Look = c.Look,
                Role = c.Role.ToString(),
                Colors = new KitColorsInput(KitCasting.Hex(c.HairHex), null, KitCasting.Hex(c.RobeHex), KitCasting.Hex(c.LowerHex), KitCasting.Hex(c.ShoeHex))
            }, ct).ConfigureAwait(false);
            created.Add(item);
        }

        if (includeProps)
        {
            var propIds = plan.Turns.SelectMany(t => new[] { t.SpeakerProp, t.ListenerProp })
                .Select(KitCatalog.CanonicalPropId).Where(id => id is not null).Distinct().ToList();
            foreach (var id in propIds)
            {
                if (existing.Any(i => i.Kind == KitItemKind.Prop && string.Equals(i.BaseProp, id, StringComparison.OrdinalIgnoreCase)))
                    continue;
                var info = KitCatalog.Props.First(p => p.Id == id);
                created.Add(await CreateAsync(projectId, userId, new KitItemInput
                {
                    Kind = KitItemKind.Prop,
                    Name = info.Label,
                    Keywords = [info.Id, info.Hindi],
                    BaseProp = info.Id,
                    Grip = info.Grip
                }, ct).ConfigureAwait(false));
            }
        }

        return created;
    }

    /// <summary>Reads suggested colours from one of the project's pictures; null when it cannot be read.</summary>
    public async Task<KitColors?> ReadColorsAsync(string projectId, string userId, string assetId, CancellationToken ct)
    {
        await LoadProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        var asset = await assets.GetAsync(assetId, ct).ConfigureAwait(false);
        if (asset is null || asset.ProjectId != projectId) throw new KeyNotFoundException();
        if (asset.Kind != AssetKind.Image)
            throw EditingException.Invalid("reference-not-image", "Reference pictures must be images.");
        var rgba = await sampler.SampleRgbaAsync(asset.StorageKey, ReferenceColorReader.SampleWidth, ReferenceColorReader.SampleHeight, ct)
            .ConfigureAwait(false);
        return rgba is null ? null : ReferenceColorReader.Read(rgba, ReferenceColorReader.SampleWidth, ReferenceColorReader.SampleHeight);
    }

    /// <summary>Largest picture sent to be described; a phone photo fits, a raw camera file does not.</summary>
    public const long MaxDescribedPictureBytes = 8 * 1024 * 1024;

    /// <summary>
    /// Suggests a look, role and colours for a character from one of the project's pictures.
    /// The picture is sent to the vision engine, so this runs only when the user asks for it.
    /// Nothing is saved: the suggestion is for the user to review and apply.
    /// </summary>
    public async Task<KitLookSuggestion?> DescribePictureAsync(string projectId, string userId, string assetId, CancellationToken ct)
    {
        await LoadProjectAsync(projectId, userId, ct).ConfigureAwait(false);
        var asset = await assets.GetAsync(assetId, ct).ConfigureAwait(false);
        if (asset is null || asset.ProjectId != projectId) throw new KeyNotFoundException();
        if (asset.Kind != AssetKind.Image)
            throw EditingException.Invalid("reference-not-image", "Reference pictures must be images.");
        if (asset.FileSizeBytes > MaxDescribedPictureBytes)
            throw EditingException.Invalid("picture-too-large", "Pictures up to 8 MB can be described.");
        if (describer is null)
            throw EditingException.Invalid("picture-describer-unavailable", "Describing pictures needs a Gemini key in Settings.");

        var draft = await describer.DescribeAsync(asset.StorageKey, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("picture-not-described",
                "The picture could not be described. Check the Gemini key in Settings and try again.");

        var rgba = await sampler.SampleRgbaAsync(asset.StorageKey, ReferenceColorReader.SampleWidth, ReferenceColorReader.SampleHeight, ct)
            .ConfigureAwait(false);
        var colors = rgba is null ? null : ReferenceColorReader.Read(rgba, ReferenceColorReader.SampleWidth, ReferenceColorReader.SampleHeight);
        return PictureLookSanitizer.Clean(draft, colors);
    }

    private async Task ApplyAsync(KitItem item, KitItemInput input, CancellationToken ct)
    {
        if (!Enum.IsDefined(input.Kind))
            throw EditingException.Invalid("kind-invalid", "Choose character, prop or set.");
        var name = input.Name?.Trim() ?? string.Empty;
        if (name.Length == 0)
            throw EditingException.Invalid("name-required", "Give it a name.");
        if (name.Length > MaxNameLength)
            throw EditingException.Invalid("name-too-long", $"Names are at most {MaxNameLength} characters.");
        var look = string.IsNullOrWhiteSpace(input.Look) ? null : input.Look.Trim();
        if (look is { Length: > MaxLookLength })
            throw EditingException.Invalid("look-too-long", $"The look is at most {MaxLookLength} characters.");

        var keywords = (input.Keywords ?? []).Select(k => k?.Trim() ?? string.Empty).Where(k => k.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (keywords.Count > MaxKeywords || keywords.Any(k => k.Length > MaxNameLength))
            throw EditingException.Invalid("keywords-invalid", $"Up to {MaxKeywords} keywords, each at most {MaxNameLength} characters.");

        var role = string.IsNullOrWhiteSpace(input.Role) ? null : input.Role.Trim();
        if (role is not null && !KitCatalog.Roles.Contains(role, StringComparer.OrdinalIgnoreCase))
            throw EditingException.Invalid("role-invalid", "That role is not one of the 3D roles.");

        var c = input.Colors;
        string? Colour(string? v, string what) =>
            string.IsNullOrWhiteSpace(v) ? null : KitCasting.Hex(v) ?? throw EditingException.Invalid("colour-invalid", $"The {what} colour must look like #RRGGBB.");

        var baseProp = string.IsNullOrWhiteSpace(input.BaseProp) ? null : KitCatalog.CanonicalPropId(input.BaseProp)
            ?? throw EditingException.Invalid("base-prop-invalid", "That is not one of the built-in props.");
        var grip = string.IsNullOrWhiteSpace(input.Grip) ? null : KitCatalog.Grips.FirstOrDefault(g => string.Equals(g, input.Grip.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? throw EditingException.Invalid("grip-invalid", "Grip must be Hand, Level, Plate, Hang or Upright.");

        var size = input.SizeMeters ?? item.SizeMeters;
        var scale = input.Scale ?? item.Scale;
        if (!double.IsFinite(size) || size is < 0.03 or > 3)
            throw EditingException.Invalid("size-invalid", "Size must be between 0.03 and 3 metres.");
        if (!double.IsFinite(scale) || scale is < 0.01 or > 100)
            throw EditingException.Invalid("scale-invalid", "Scale must be between 0.01 and 100.");

        var settings = (input.Settings ?? []).Select(s => s?.Trim() ?? string.Empty).Where(s => s.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (settings.Count > 40 || settings.Any(s => s.Length > 60 || !s.All(char.IsLetterOrDigit)))
            throw EditingException.Invalid("settings-invalid", "Scene settings are names like Kitchen or NeighborhoodGate.");

        var refs = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var (view, assetId) in input.ReferenceAssetIds ?? new Dictionary<string, string>())
        {
            if (string.IsNullOrWhiteSpace(assetId)) continue;
            var v = view?.Trim().ToLowerInvariant() ?? string.Empty;
            if (!KitCatalog.ReferenceViews.Contains(v))
                throw EditingException.Invalid("reference-view-invalid", "Reference views are front, side, back, 360 or other.");
            var asset = await assets.GetAsync(assetId.Trim(), ct).ConfigureAwait(false);
            if (asset is null || asset.ProjectId != item.ProjectId || asset.Kind != AssetKind.Image)
                throw EditingException.Invalid("reference-invalid", "Reference pictures must be images in this project.");
            refs[v] = asset.Id;
        }

        item.Kind = input.Kind;
        item.Name = name;
        item.Keywords = keywords;
        item.Look = look;
        item.Role = role is null ? null : KitCatalog.Roles.First(r => string.Equals(r, role, StringComparison.OrdinalIgnoreCase));
        item.Colors = new KitColors
        {
            Hair = Colour(c?.Hair, "hair"),
            Skin = Colour(c?.Skin, "skin"),
            Top = Colour(c?.Top, "top"),
            Lower = Colour(c?.Lower, "lower"),
            Shoes = Colour(c?.Shoes, "shoe")
        };
        item.BaseProp = baseProp;
        item.ColorHex = Colour(input.ColorHex, "prop");
        item.Grip = grip;
        item.SizeMeters = size;
        item.Scale = scale;
        item.Settings = settings;
        item.ReferenceAssetIds = refs;
    }

    private async Task<Project> LoadProjectAsync(string projectId, string userId, CancellationToken ct)
    {
        var project = await projects.GetAsync(projectId, ct).ConfigureAwait(false) ?? throw new KeyNotFoundException();
        if (!string.Equals(project.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return project;
    }
}
