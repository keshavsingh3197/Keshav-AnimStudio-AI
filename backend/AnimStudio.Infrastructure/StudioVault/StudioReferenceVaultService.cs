using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Characters;
using AnimStudio.Application.Common;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Application.StudioVault;
using AnimStudio.Application.Uploads;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Projects;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.StudioVault;

/// <summary>
/// Unified cross-project Studio Reference Vault for Characters, Background Plates,
/// in-app AI generation, open-mouth frame synthesis, and downstream reference matching.
/// </summary>
public sealed partial class StudioReferenceVaultService(
    IProjectRepository projects,
    ICharacterRepository characters,
    IAssetRepository assets,
    IObjectStore objectStore,
    IAiExecutor ai,
    IAiProviderRegistry registry,
    IMediaProbeService? probe = null,
    IAiUsageRepository? aiUsage = null,
    TimeProvider? clock = null,
    ILogger<StudioReferenceVaultService>? logger = null,
    IGoogleModelCatalog? googleCatalog = null) : IStudioReferenceVaultService, AnimStudio.Application.StoryAgent.IStoryCastVoiceSource
{
    private const int MaxImageBytes = 25 * 1024 * 1024;
    private static readonly TimeSpan ImageGenerationBudget = TimeSpan.FromSeconds(150);

    private static readonly string[] SubtitlePalette =
        ["#7DD3FC", "#FDE047", "#FDBA74", "#A7F3D0", "#F472B6", "#C4B5FD", "#FCA5A5", "#6EE7B7"];

    private DateTime UtcNow => (clock ?? TimeProvider.System).GetUtcNow().UtcDateTime;

    public async Task<VaultOverview> GetOverviewAsync(string userId, CancellationToken ct)
    {
        var summaries = (await projects.ListSummariesByUserAsync(userId, ct).ConfigureAwait(false)).ToList();
        var charProjId = await EnsureSharedProjectFromSummariesAsync(
            summaries, userId, StudioVaultConstants.CharacterLibraryProjectName, "proj_autolib",
            "Shared studio cast & talking-character references used automatically across stories, shorts, and automation.", ct).ConfigureAwait(false);
        var bgProjId = await EnsureSharedProjectFromSummariesAsync(
            summaries, userId, StudioVaultConstants.BackgroundTemplatesProjectName, "proj_autobg",
            "Shared studio background plates & scene sets used automatically across stories, shorts, and automation.", ct).ConfigureAwait(false);

        var charsTask = ListCharactersFromSummariesAsync(summaries, ct);
        var bgsTask = ListBackgroundsFromSummariesAsync(summaries, ct);
        await Task.WhenAll(charsTask, bgsTask).ConfigureAwait(false);

        var (imgAvail, editAvail, providerLabel) = DescribeCapabilities();
        return new VaultOverview(
            charProjId,
            bgProjId,
            imgAvail,
            editAvail,
            providerLabel,
            await charsTask.ConfigureAwait(false),
            await bgsTask.ConfigureAwait(false),
            StudioReferencePromptBuilder.CharacterPresets,
            StudioReferencePromptBuilder.BackgroundPresets);
    }

    public Task<string> EnsureCharacterLibraryProjectIdAsync(string userId, CancellationToken ct) =>
        EnsureSharedProjectAsync(
            userId,
            StudioVaultConstants.CharacterLibraryProjectName,
            "proj_autolib",
            "Shared studio cast & talking-character references used automatically across stories, shorts, and automation.",
            ct);

    public Task<string> EnsureBackgroundTemplateProjectIdAsync(string userId, CancellationToken ct) =>
        EnsureSharedProjectAsync(
            userId,
            StudioVaultConstants.BackgroundTemplatesProjectName,
            "proj_autobg",
            "Shared studio background plates & scene sets used automatically across stories, shorts, and automation.",
            ct);

    public async Task<VaultCharacterDto> UpsertCharacterAsync(
        string userId,
        string? characterId,
        VaultCharacterUpsertRequest request,
        CancellationToken ct)
    {
        var name = request.Name?.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw EditingException.Invalid("name-required", "A character needs a name.");

        var charProjId = await EnsureCharacterLibraryProjectIdAsync(userId, ct).ConfigureAwait(false);
        var colorHex = NormalizeColor(request.SubtitleColorHex);
        var now = UtcNow;

        Character entity;
        if (!string.IsNullOrWhiteSpace(characterId))
        {
            entity = await LoadOwnedCharacterAsync(userId, characterId.Trim(), ct).ConfigureAwait(false);
        }
        else
        {
            var existingInVault = await characters.ListByProjectAsync(charProjId, ct).ConfigureAwait(false);
            entity = new Character
            {
                Id = $"chr_{Guid.NewGuid():n}",
                ProjectId = charProjId,
                SubtitleColorHex = colorHex ?? SubtitlePalette[existingInVault.Count % SubtitlePalette.Length],
                CreatedAt = now
            };
        }

        if (request.ClosedMouthAssetId is { Length: > 0 } closedId)
            await EnsureUserImageAsync(userId, closedId, ct).ConfigureAwait(false);
        if (request.OpenMouthAssetId is { Length: > 0 } openId)
            await EnsureUserImageAsync(userId, openId, ct).ConfigureAwait(false);

        entity.Name = name;
        entity.Description = CleanNull(request.Description);
        entity.Aliases = NormalizeAliases(request.Aliases, name);
        if (request.ClosedMouthAssetId is not null)
            entity.Sprites.ClosedMouthAssetId = CleanNull(request.ClosedMouthAssetId);
        if (request.OpenMouthAssetId is not null)
            entity.Sprites.OpenMouthAssetId = CleanNull(request.OpenMouthAssetId);
        if (colorHex is not null)
            entity.SubtitleColorHex = colorHex;

        entity.Appearance.Age = request.Age is >= 1 and <= 200 ? request.Age : entity.Appearance.Age;
        entity.Appearance.Gender = request.Gender is not null ? CleanNull(request.Gender) : entity.Appearance.Gender;
        entity.Appearance.Hair = request.Hair is not null ? CleanNull(request.Hair) : entity.Appearance.Hair;
        entity.Appearance.Clothes = request.Clothes is not null ? CleanNull(request.Clothes) : entity.Appearance.Clothes;
        entity.Appearance.AdditionalDetails = request.AdditionalDetails is not null
            ? CleanNull(request.AdditionalDetails)
            : entity.Appearance.AdditionalDetails;

        if (!string.IsNullOrWhiteSpace(request.VoicePreset))
            ApplyVoicePreset(entity, request.VoicePreset);
        entity.UpdatedAt = now;

        if (string.IsNullOrWhiteSpace(characterId))
            await characters.InsertAsync(entity, ct).ConfigureAwait(false);
        else
            await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);

        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    public async Task<VaultCharacterDto> UploadCharacterSpriteAsync(
        string userId,
        string characterId,
        bool isOpenMouth,
        Stream fileStream,
        string fileName,
        string contentType,
        CancellationToken ct)
    {
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        var asset = await SaveUploadedImageAsync(
            userId,
            entity.ProjectId,
            fileStream,
            fileName,
            contentType,
            $"{entity.Name} ({(isOpenMouth ? "open-mouth" : "closed-mouth")})",
            ct).ConfigureAwait(false);

        if (isOpenMouth)
            entity.Sprites.OpenMouthAssetId = asset.Id;
        else
            entity.Sprites.ClosedMouthAssetId = asset.Id;

        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);

        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    public async Task<VaultCharacterDto> GenerateCharacterAsync(
        string userId,
        VaultCharacterGenerateRequest request,
        CancellationToken ct)
    {
        var name = request.Name?.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw EditingException.Invalid("name-required", "Enter a character name before generating.");

        var charProjId = await EnsureCharacterLibraryProjectIdAsync(userId, ct).ConfigureAwait(false);
        var built = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(
            name,
            request.PresetId,
            request.Style,
            request.AspectRatio,
            request.Gender,
            request.Age,
            request.Hair,
            request.Clothes,
            request.AdditionalDetails ?? request.Description,
            CanonId: request.CanonId,
            Bare: request.Bare));

        var prompt = string.IsNullOrWhiteSpace(request.Prompt) ? built.Prompt : request.Prompt.Trim();
        var negative = string.IsNullOrWhiteSpace(request.NegativePrompt) ? built.NegativePrompt : request.NegativePrompt.Trim();

        var aiRequest = new AiImageRequest
        {
            Prompt = prompt,
            NegativePrompt = negative,
            Width = built.Width,
            Height = built.Height,
            Seed = Random.Shared.NextInt64(1, int.MaxValue),
            BypassCache = true
        };

        var image = await GenerateImageOrThrowAsync(userId, aiRequest, ct).ConfigureAwait(false);
        var closedAsset = await StoreBytesAsImageAssetAsync(
            userId,
            charProjId,
            image.Content,
            image.MimeType,
            $"{name} - Closed Mouth",
            image.Provenance.ProviderId,
            "AI Character Vault generation",
            ct).ConfigureAwait(false);

        Asset? openAsset = null;
        if (request.GenerateOpenMouthToo)
        {
            var edited = await TryGenerateOpenMouthBytesAsync(userId, image.Content, image.MimeType, ct).ConfigureAwait(false);
            if (edited is not null)
            {
                openAsset = await StoreBytesAsImageAssetAsync(
                    userId,
                    charProjId,
                    edited.Value.Bytes,
                    edited.Value.MimeType,
                    $"{name} - Open Mouth",
                    edited.Value.ProviderId,
                    "AI Open-Mouth Talking Frame",
                    ct).ConfigureAwait(false);
            }
        }

        var preset = !string.IsNullOrWhiteSpace(request.PresetId)
            ? StudioReferencePromptBuilder.CharacterPresets.FirstOrDefault(p =>
                string.Equals(p.Id, request.PresetId, StringComparison.OrdinalIgnoreCase))
            : null;

        var now = UtcNow;
        Character entity;
        if (!string.IsNullOrWhiteSpace(request.ExistingCharacterId))
        {
            entity = await LoadOwnedCharacterAsync(userId, request.ExistingCharacterId, ct).ConfigureAwait(false);
        }
        else
        {
            var existingInVault = await characters.ListByProjectAsync(charProjId, ct).ConfigureAwait(false);
            entity = existingInVault.FirstOrDefault(c =>
                string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase)) ?? new Character
            {
                Id = $"chr_{Guid.NewGuid():n}",
                ProjectId = charProjId,
                Name = name,
                SubtitleColorHex = NormalizeColor(request.SubtitleColorHex)
                    ?? preset?.SubtitleColorHex
                    ?? SubtitlePalette[existingInVault.Count % SubtitlePalette.Length],
                CreatedAt = now
            };
        }

        entity.Name = name;
        entity.Description = CleanNull(request.Description) ?? preset?.Description ?? entity.Description;
        var presetAliases = preset?.AliasesCsv.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries) ?? [];
        entity.Aliases = NormalizeAliases(request.Aliases ?? presetAliases, name);
        entity.Sprites.ClosedMouthAssetId = closedAsset.Id;
        if (openAsset is not null)
            entity.Sprites.OpenMouthAssetId = openAsset.Id;

        entity.Appearance.Gender = CleanNull(request.Gender) ?? entity.Appearance.Gender;
        entity.Appearance.Age = request.Age is >= 1 and <= 200 ? request.Age : entity.Appearance.Age;
        entity.Appearance.Hair = CleanNull(request.Hair) ?? preset?.Hair ?? entity.Appearance.Hair;
        entity.Appearance.Clothes = CleanNull(request.Clothes) ?? preset?.Clothes ?? entity.Appearance.Clothes;
        entity.Appearance.AdditionalDetails = CleanNull(request.AdditionalDetails)
            ?? preset?.AdditionalDetails
            ?? entity.Appearance.AdditionalDetails;

        var voicePreset = CleanNull(request.VoicePreset) ?? preset?.VoicePreset;
        if (!string.IsNullOrWhiteSpace(voicePreset))
            ApplyVoicePreset(entity, voicePreset);
        // Made bare to be dressed: the picture itself is the bare one, drawn on the plain body.
        if (request.Bare)
        {
            entity.PlainBody = true;
            entity.Sprites.BareClosedMouthAssetId = entity.Sprites.ClosedMouthAssetId;
            entity.Sprites.BareOpenMouthAssetId = entity.Sprites.OpenMouthAssetId;
        }
        entity.UpdatedAt = now;

        var existingRecord = await characters.GetAsync(entity.Id, ct).ConfigureAwait(false);
        if (existingRecord is null)
            await characters.InsertAsync(entity, ct).ConfigureAwait(false);
        else
            await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);

        return ToDto(entity, StudioVaultConstants.CharacterLibraryProjectName);
    }

    public async Task<VaultCharacterDto> GenerateOpenMouthSpriteAsync(
        string userId,
        string characterId,
        CancellationToken ct)
    {
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(entity.Sprites.ClosedMouthAssetId))
        {
            throw EditingException.Conflict("closed-mouth-required",
                "Upload or generate the Closed Mouth main portrait first before creating an Open Mouth frame.");
        }

        var closedBytes = await ReadOwnedAssetBytesAsync(userId, entity.Sprites.ClosedMouthAssetId, ct).ConfigureAwait(false);
        if (closedBytes is null)
            throw EditingException.Invalid("asset-not-found", "Closed-mouth portrait file could not be read from storage.");

        var (bytes, mime, providerId) = await GenerateOpenMouthBytesOrThrowAsync(userId, closedBytes.Value.Content, closedBytes.Value.MimeType, ct)
            .ConfigureAwait(false);
        var openAsset = await StoreBytesAsImageAssetAsync(
            userId,
            entity.ProjectId,
            bytes,
            mime,
            $"{entity.Name} - Open Mouth",
            providerId,
            "AI Open-Mouth Talking Frame",
            ct).ConfigureAwait(false);

        entity.Sprites.OpenMouthAssetId = openAsset.Id;
        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);

        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    /// <summary>What the bare edit asks for: the same character with nothing worn, so the wardrobe can dress them.</summary>
    internal const string BarePrompt =
        "Keep exactly the same character: the same face, eyes, eyebrows, nose, mouth, skin tone, hairstyle and hair colour, " +
        "the same head size and position, the same pose, framing and plain white studio background. " +
        "Remove everything the character wears or carries: glasses or spectacles, hats, caps, crowns, headbands, earrings, " +
        "nose rings, necklaces, ties, scarves, collars, badges, bags and straps, watches, bangles, shoes and socks. " +
        "Dress the character only in a plain light-grey sleeveless vest and plain light-grey knee-length shorts, " +
        "bare arms and bare feet. Do not add anything new, no text, no shadows on the wall.";

    public async Task<VaultCharacterDto> MakeBareAsync(string userId, string characterId, CancellationToken ct)
    {
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(entity.Sprites.ClosedMouthAssetId))
            throw EditingException.Conflict("closed-mouth-required", "Add the character's picture first, then make them bare.");
        var closed = await ReadOwnedAssetBytesAsync(userId, entity.Sprites.ClosedMouthAssetId, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("asset-not-found", "The character's picture could not be read from storage.");
        var editor = registry.SpeechChain().OfType<IImageEditingProvider>().FirstOrDefault(p => p.IsConfigured)
            ?? throw EditingException.Conflict("bare-unavailable",
                "Gemini image editing is not active on this server, so the picture can't be made bare here.");

        AiEditedImage bare;
        try
        {
            bare = await editor.EditImageAsync(closed.Content, closed.MimeType, BarePrompt, null, ct).ConfigureAwait(false);
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, bare.Model, AiCallOutcome.Succeeded, null, ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex)
        {
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, null, AiCallOutcome.Failed, ex.Code, ct).ConfigureAwait(false);
            throw EditingException.Conflict("bare-failed", "Gemini could not make the picture bare right now. Try again in a minute.");
        }

        var bareAsset = await StoreBytesAsImageAssetAsync(
            userId, entity.ProjectId, bare.Content, bare.MimeType, $"{entity.Name} - Bare", editor.Id.Value, "AI bare body to dress", ct).ConfigureAwait(false);
        entity.Sprites.BareClosedMouthAssetId = bareAsset.Id;
        entity.Sprites.BareOpenMouthAssetId = null;
        // The talking frame of the bare picture, when the character talks; without one they still act, mouth shut.
        if (!string.IsNullOrWhiteSpace(entity.Sprites.OpenMouthAssetId))
        {
            try
            {
                var (bytes, mime, providerId) = await GenerateOpenMouthBytesOrThrowAsync(userId, bare.Content, bare.MimeType, ct).ConfigureAwait(false);
                var openAsset = await StoreBytesAsImageAssetAsync(
                    userId, entity.ProjectId, bytes, mime, $"{entity.Name} - Bare Open Mouth", providerId, "AI bare open-mouth frame", ct).ConfigureAwait(false);
                entity.Sprites.BareOpenMouthAssetId = openAsset.Id;
            }
            catch (EditingException ex)
            {
                logger?.LogInformation("Bare open-mouth frame skipped for a character: {Code}", ex.Code);
            }
        }
        entity.PlainBody = true;
        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);
        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    public async Task DeleteCharacterAsync(string userId, string characterId, CancellationToken ct)
    {
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        await characters.DeleteAsync(entity.Id, ct).ConfigureAwait(false);
    }

    public async Task<VaultBackgroundDto> GenerateBackgroundAsync(
        string userId,
        VaultBackgroundGenerateRequest request,
        CancellationToken ct)
    {
        var bgProjId = await EnsureBackgroundTemplateProjectIdAsync(userId, ct).ConfigureAwait(false);
        var built = StudioReferencePromptBuilder.BuildBackgroundPrompt(new VaultBackgroundPromptRequest(
            request.Setting, request.Subject, request.TimeOfDay, request.Format, request.MoodTone));

        var prompt = string.IsNullOrWhiteSpace(request.Prompt) ? built.Prompt : request.Prompt.Trim();
        var negative = string.IsNullOrWhiteSpace(request.NegativePrompt) ? built.NegativePrompt : request.NegativePrompt.Trim();

        var aiRequest = new AiImageRequest
        {
            Prompt = prompt,
            NegativePrompt = negative,
            Width = built.Width,
            Height = built.Height,
            Seed = Random.Shared.NextInt64(1, int.MaxValue),
            BypassCache = true
        };

        var image = await GenerateImageOrThrowAsync(userId, aiRequest, ct).ConfigureAwait(false);
        var settingLabel = CleanNull(request.Setting) ?? "Scene";
        var displayName = CleanNull(request.Name) ?? $"{settingLabel} Backdrop ({built.AspectRatio})";
        if (!displayName.Contains(settingLabel, StringComparison.OrdinalIgnoreCase))
            displayName = $"{displayName} [{settingLabel}]";

        var asset = await StoreBytesAsImageAssetAsync(
            userId,
            bgProjId,
            image.Content,
            image.MimeType,
            displayName,
            image.Provenance.ProviderId,
            $"AI Background Vault ({settingLabel})",
            ct).ConfigureAwait(false);

        return ToBackgroundDto(asset, StudioVaultConstants.BackgroundTemplatesProjectName, isShared: true);
    }

    public async Task<VaultBackgroundDto> UploadBackgroundAsync(
        string userId,
        Stream fileStream,
        string fileName,
        string contentType,
        string? title,
        string? settingTag,
        CancellationToken ct)
    {
        var bgProjId = await EnsureBackgroundTemplateProjectIdAsync(userId, ct).ConfigureAwait(false);
        var baseName = CleanNull(title) ?? UploadValidator.SanitizeDisplayName(fileName);
        var cleanTag = CleanNull(settingTag);
        var finalName = cleanTag is not null && !baseName.Contains(cleanTag, StringComparison.OrdinalIgnoreCase)
            ? $"{baseName} [{cleanTag}]"
            : baseName;

        var asset = await SaveUploadedImageAsync(
            userId,
            bgProjId,
            fileStream,
            fileName,
            contentType,
            finalName,
            ct).ConfigureAwait(false);

        return ToBackgroundDto(asset, StudioVaultConstants.BackgroundTemplatesProjectName, isShared: true);
    }

    public async Task<VaultBackgroundDto> RenameBackgroundAsync(
        string userId,
        string assetId,
        string name,
        CancellationToken ct)
    {
        var clean = CleanNull(name) ?? throw EditingException.Invalid("name-required", "Background name is required.");
        var asset = await LoadOwnedImageAssetAsync(userId, assetId, ct).ConfigureAwait(false);
        asset.Name = clean;
        await assets.ReplaceAsync(asset, ct).ConfigureAwait(false);
        var proj = await projects.GetAsync(asset.ProjectId, ct).ConfigureAwait(false);
        return ToBackgroundDto(
            asset,
            proj?.Name ?? StudioVaultConstants.BackgroundTemplatesProjectName,
            string.Equals(proj?.Name, StudioVaultConstants.BackgroundTemplatesProjectName, StringComparison.OrdinalIgnoreCase));
    }

    public async Task DeleteBackgroundAsync(string userId, string assetId, CancellationToken ct)
    {
        var asset = await LoadOwnedImageAssetAsync(userId, assetId, ct).ConfigureAwait(false);
        await assets.DeleteAsync(asset.Id, ct).ConfigureAwait(false);
        if (!string.IsNullOrWhiteSpace(asset.StorageKey))
        {
            try { await objectStore.DeleteAsync(asset.StorageKey, CancellationToken.None).ConfigureAwait(false); }
            catch (Exception ex) { logger?.LogWarning(ex, "Could not delete background object {Key}.", asset.StorageKey); }
        }
    }

    public async Task<IReadOnlyList<VaultCharacterDto>> ListUserCharactersAsync(string userId, CancellationToken ct)
    {
        var summaries = await projects.ListSummariesByUserAsync(userId, ct).ConfigureAwait(false);
        return await ListCharactersFromSummariesAsync(summaries, ct).ConfigureAwait(false);
    }

    public async Task<IReadOnlyList<VaultBackgroundDto>> ListUserBackgroundsAsync(string userId, CancellationToken ct)
    {
        var summaries = await projects.ListSummariesByUserAsync(userId, ct).ConfigureAwait(false);
        return await ListBackgroundsFromSummariesAsync(summaries, ct).ConfigureAwait(false);
    }

    private async Task<IReadOnlyList<VaultCharacterDto>> ListCharactersFromSummariesAsync(
        IReadOnlyList<ProjectSummary> summaries,
        CancellationToken ct)
    {
        if (summaries.Count == 0) return [];

        var projById = new Dictionary<string, (string Name, bool IsShared, int Order)>(summaries.Count, StringComparer.Ordinal);
        for (var i = 0; i < summaries.Count; i++)
        {
            var s = summaries[i];
            var isShared = string.Equals(s.Name, StudioVaultConstants.CharacterLibraryProjectName, StringComparison.OrdinalIgnoreCase);
            projById[s.Id] = (s.Name, isShared, i);
        }

        var allChars = await characters.ListByProjectsAsync(projById.Keys, ct).ConfigureAwait(false);
        return [.. allChars
            .Where(c => !c.IsNarrator)
            .Select(c =>
            {
                var (pName, isShared, order) = projById.TryGetValue(c.ProjectId, out var info)
                    ? info
                    : ("Project", false, int.MaxValue);
                return (Dto: ToDto(c, pName, isShared), HasSprite: !string.IsNullOrWhiteSpace(c.Sprites.ClosedMouthAssetId), IsShared: isShared, Order: order);
            })
            .OrderByDescending(x => x.IsShared)
            .ThenByDescending(x => x.HasSprite)
            .ThenByDescending(x => x.Dto.UpdatedAt)
            .ThenBy(x => x.Order)
            .Select(x => x.Dto)];
    }

    private async Task<IReadOnlyList<VaultBackgroundDto>> ListBackgroundsFromSummariesAsync(
        IReadOnlyList<ProjectSummary> summaries,
        CancellationToken ct)
    {
        if (summaries.Count == 0) return [];

        var projById = summaries.ToDictionary(p => p.Id, p => p.Name, StringComparer.Ordinal);
        var sharedBgProjectIds = summaries
            .Where(p => string.Equals(p.Name, StudioVaultConstants.BackgroundTemplatesProjectName, StringComparison.OrdinalIgnoreCase))
            .Select(p => p.Id)
            .ToHashSet(StringComparer.Ordinal);
        var charProjectIds = summaries
            .Where(p => string.Equals(p.Name, StudioVaultConstants.CharacterLibraryProjectName, StringComparison.OrdinalIgnoreCase))
            .Select(p => p.Id)
            .ToHashSet(StringComparer.Ordinal);

        var otherBgProjectIds = projById.Keys
            .Where(id => !sharedBgProjectIds.Contains(id) && !charProjectIds.Contains(id))
            .ToList();

        var sharedTask = sharedBgProjectIds.Count > 0
            ? assets.ListRecentImagesByProjectsAsync(sharedBgProjectIds, 120, ct)
            : Task.FromResult<IReadOnlyList<Asset>>([]);
        var otherTask = otherBgProjectIds.Count > 0
            ? assets.ListRecentImagesByProjectsAsync(otherBgProjectIds, 120, ct)
            : Task.FromResult<IReadOnlyList<Asset>>([]);
        await Task.WhenAll(sharedTask, otherTask).ConfigureAwait(false);

        var sharedList = await sharedTask.ConfigureAwait(false);
        var remaining = Math.Max(0, 120 - sharedList.Count);
        var otherList = remaining > 0 ? (await otherTask.ConfigureAwait(false)).Take(remaining) : [];

        return [.. sharedList.Concat(otherList)
            .Select(a => ToBackgroundDto(
                a,
                projById.GetValueOrDefault(a.ProjectId) ?? "Project",
                sharedBgProjectIds.Contains(a.ProjectId)))];
    }

    public async Task<IReadOnlyList<VaultReferenceImage>> LoadMatchedCharacterReferencesAsync(
        string userId,
        IEnumerable<string> characterNamesOrText,
        int maxCount,
        CancellationToken ct)
    {
        if (maxCount <= 0) return [];
        var queries = characterNamesOrText
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .ToList();
        if (queries.Count == 0) return [];

        var allChars = await ListUserCharactersAsync(userId, ct).ConfigureAwait(false);
        var matched = new List<(VaultCharacterDto Char, int Score)>();
        var combinedSearchText = string.Join(" ", queries);

        foreach (var ch in allChars)
        {
            if (string.IsNullOrWhiteSpace(ch.ClosedMouthAssetId)) continue;
            var score = ScoreCharacterMatch(ch, queries, combinedSearchText);
            if (score > 0)
                matched.Add((ch, score + (ch.IsSharedVault ? 10 : 0)));
        }

        if (matched.Count == 0) return [];

        var results = new List<VaultReferenceImage>(Math.Min(maxCount, matched.Count));
        foreach (var (ch, _) in matched.OrderByDescending(m => m.Score).Take(maxCount))
        {
            var bytes = await ReadOwnedAssetBytesAsync(userId, ch.ClosedMouthAssetId!, ct).ConfigureAwait(false);
            if (bytes is null) continue;
            var look = string.Join(", ",
                new[] { ch.Description, ch.Hair, ch.Clothes, ch.AdditionalDetails }
                    .Where(s => !string.IsNullOrWhiteSpace(s)));
            results.Add(new VaultReferenceImage(
                ch.Id,
                ch.Name,
                $"Character portrait of {ch.Name}",
                bytes.Value.Content,
                bytes.Value.MimeType,
                string.IsNullOrWhiteSpace(look) ? null : look));
        }

        return results;
    }

    /// <summary>
    /// Sets the character's voice from a preset id or a Vault voice name, with the preset's
    /// effect amounts (CharacterVoicePresets). A name that is no voice effect (a TTS voice such
    /// as "Charon") leaves the voice as it was, rather than storing a preset that does nothing.
    /// </summary>
    private static void ApplyVoicePreset(Character entity, string name)
    {
        var voice = CharacterVoicePresets.Resolve(name);
        if (voice is null) return;
        // A voice sample the user set up keeps working: only the effect amounts change.
        voice.AiSampleAssetId = entity.Voice?.AiSampleAssetId;
        voice.AiSampleConsent = entity.Voice?.AiSampleConsent ?? false;
        entity.Voice = voice;
    }

    Task<IReadOnlyDictionary<string, string>> IStoryCastVoiceSource.ChosenVoicesAsync(
        string userId, IEnumerable<string> names, CancellationToken ct) => ResolveSpeechVoicesAsync(userId, names, ct);

    public Task<IReadOnlyDictionary<string, string>> ResolveSpeechVoicesAsync(
        string userId, IEnumerable<string> names, CancellationToken ct) =>
        FromDesignsAsync(userId, names, d => d.SpeechVoiceId, ct);

    Task<IReadOnlyDictionary<string, string>> IStoryCastVoiceSource.MannersAsync(
        string userId, IEnumerable<string> names, CancellationToken ct) =>
        FromDesignsAsync(userId, names, d => CharacterTraits.Manner(d.Traits, d.SpeakingStyle), ct);

    /// <summary>For each name, what <paramref name="pick"/> reads off the design sheet of the person's best-matching character.</summary>
    private async Task<IReadOnlyDictionary<string, string>> FromDesignsAsync(
        string userId, IEnumerable<string> names, Func<VaultCharacterDesignDto, string?> pick, CancellationToken ct)
    {
        var wanted = names.Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        var map = new Dictionary<string, string>(StringComparer.Ordinal);
        if (wanted.Count == 0) return map;
        var designed = (await ListUserCharactersAsync(userId, ct).ConfigureAwait(false))
            .Where(c => c.Design is not null && !string.IsNullOrWhiteSpace(pick(c.Design))).ToList();
        if (designed.Count == 0) return map;
        foreach (var name in wanted)
        {
            var best = designed
                .Select(c => (Char: c, Score: ScoreCharacterMatch(c, [name], name)))
                .Where(x => x.Score > 10)
                .OrderByDescending(x => x.Score)
                .Select(x => x.Char)
                .FirstOrDefault();
            if (best?.Design is { } design && pick(design) is { } value) map[name] = value;
        }
        return map;
    }

    public async Task<IReadOnlyDictionary<string, VaultCharacterSpritePair>> ResolveSpritesForSpeakersAsync(
        string userId,
        IEnumerable<string> speakerNames,
        CancellationToken ct)
    {
        var speakers = speakerNames
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
        var map = new Dictionary<string, VaultCharacterSpritePair>(StringComparer.OrdinalIgnoreCase);
        if (speakers.Count == 0) return map;

        var allChars = await ListUserCharactersAsync(userId, ct).ConfigureAwait(false);
        var withSprites = allChars.Where(c => !string.IsNullOrWhiteSpace(c.ClosedMouthAssetId)).ToList();
        if (withSprites.Count == 0) return map;

        var assetIds = withSprites
            .SelectMany(c => new[] { c.ClosedMouthAssetId, c.OpenMouthAssetId })
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Cast<string>()
            .Distinct(StringComparer.Ordinal)
            .ToList();
        var assetById = (await assets.GetManyAsync(assetIds, ct).ConfigureAwait(false))
            .ToDictionary(a => a.Id, StringComparer.Ordinal);

        foreach (var speaker in speakers)
        {
            var best = withSprites
                .Select(c => (Char: c, Score: ScoreCharacterMatch(c, [speaker], speaker) + (c.IsSharedVault ? 10 : 0)))
                .Where(x => x.Score > 10)
                .OrderByDescending(x => x.Score)
                .Select(x => x.Char)
                .FirstOrDefault();
            if (best is null || best.ClosedMouthAssetId is null) continue;
            if (!assetById.TryGetValue(best.ClosedMouthAssetId, out var closedAsset)
                || string.IsNullOrWhiteSpace(closedAsset.StorageKey))
                continue;

            string? openKey = null;
            if (!string.IsNullOrWhiteSpace(best.OpenMouthAssetId)
                && assetById.TryGetValue(best.OpenMouthAssetId, out var openAsset)
                && !string.IsNullOrWhiteSpace(openAsset.StorageKey))
            {
                openKey = openAsset.StorageKey;
            }

            map[speaker] = new VaultCharacterSpritePair(
                best.Id,
                best.Name,
                best.Description,
                best.ClosedMouthAssetId,
                best.OpenMouthAssetId,
                closedAsset.StorageKey,
                openKey,
                best.SubtitleColorHex,
                best.VoicePreset);
        }

        return map;
    }

    public async Task<IReadOnlyList<string>> MatchBackgroundAssetIdsAsync(
        string userId,
        string topicOrSettingText,
        int maxCount,
        CancellationToken ct)
    {
        if (maxCount <= 0 || string.IsNullOrWhiteSpace(topicOrSettingText)) return [];
        var all = await ListUserBackgroundsAsync(userId, ct).ConfigureAwait(false);
        var sharedOnly = all.Where(b => b.IsSharedVault).ToList();
        if (sharedOnly.Count == 0) return [];

        var inferredSetting = SceneDirectives.InferSetting(topicOrSettingText).ToString();
        var tokens = TokenRegex().Matches(topicOrSettingText.ToLowerInvariant())
            .Select(m => m.Value)
            .Where(t => t.Length >= 3)
            .Distinct()
            .ToList();

        var scored = new List<(VaultBackgroundDto Bg, int Score)>();
        foreach (var bg in sharedOnly)
        {
            var hay = $"{bg.Name} {bg.SettingTag}".ToLowerInvariant();
            var score = 0;
            if (!string.Equals(inferredSetting, "Auto", StringComparison.OrdinalIgnoreCase)
                && hay.Contains(inferredSetting, StringComparison.OrdinalIgnoreCase))
            {
                score += 12;
            }
            foreach (var tok in tokens)
            {
                if (hay.Contains(tok, StringComparison.Ordinal))
                    score += 3;
            }
            if (score > 0) scored.Add((bg, score));
        }

        return [.. scored.OrderByDescending(s => s.Score).ThenByDescending(s => s.Bg.CreatedAt)
            .Take(maxCount)
            .Select(s => s.Bg.AssetId)];
    }

    private async Task<string> EnsureSharedProjectAsync(
        string userId,
        string projectName,
        string idPrefix,
        string description,
        CancellationToken ct)
    {
        var summaries = (await projects.ListSummariesByUserAsync(userId, ct).ConfigureAwait(false)).ToList();
        return await EnsureSharedProjectFromSummariesAsync(summaries, userId, projectName, idPrefix, description, ct)
            .ConfigureAwait(false);
    }

    private async Task<string> EnsureSharedProjectFromSummariesAsync(
        List<ProjectSummary> summaries,
        string userId,
        string projectName,
        string idPrefix,
        string description,
        CancellationToken ct)
    {
        var existing = summaries.FirstOrDefault(p =>
            string.Equals(p.Name, projectName, StringComparison.OrdinalIgnoreCase));
        if (existing is not null) return existing.Id;

        var created = new Project
        {
            Id = $"{idPrefix}_{Guid.NewGuid():n}",
            UserId = userId,
            Name = projectName,
            Description = description,
            Status = ProjectStatus.Draft,
            Settings = new ProjectSettings(),
            CreatedAt = UtcNow,
            UpdatedAt = UtcNow
        };
        await projects.InsertAsync(created, ct).ConfigureAwait(false);
        summaries.Add(new ProjectSummary(created.Id, created.Name));
        return created.Id;
    }

    private async Task<Character> LoadOwnedCharacterAsync(string userId, string characterId, CancellationToken ct)
    {
        var entity = await characters.GetAsync(characterId, ct).ConfigureAwait(false)
            ?? throw new KeyNotFoundException("Character was not found.");
        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false)
            ?? throw new KeyNotFoundException("Project was not found.");
        if (!string.Equals(proj.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return entity;
    }

    private async Task<Asset> LoadOwnedImageAssetAsync(string userId, string assetId, CancellationToken ct)
    {
        var asset = await assets.GetAsync(assetId, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("asset-not-found", "Image was not found in Studio Storage.");
        if (asset.Kind != AssetKind.Image || string.IsNullOrWhiteSpace(asset.StorageKey))
            throw EditingException.Invalid("asset-wrong-kind", $"'{asset.Name}' is not an image.");
        var proj = await projects.GetAsync(asset.ProjectId, ct).ConfigureAwait(false);
        if (proj is null || !string.Equals(proj.UserId, userId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException();
        return asset;
    }

    private async Task EnsureUserImageAsync(string userId, string assetId, CancellationToken ct) =>
        _ = await LoadOwnedImageAssetAsync(userId, assetId, ct).ConfigureAwait(false);

    private async Task<(byte[] Content, string MimeType)?> ReadOwnedAssetBytesAsync(string userId, string assetId, CancellationToken ct)
    {
        var asset = await assets.GetAsync(assetId, ct).ConfigureAwait(false);
        if (asset is null || asset.Kind != AssetKind.Image || string.IsNullOrWhiteSpace(asset.StorageKey))
            return null;
        var proj = await projects.GetAsync(asset.ProjectId, ct).ConfigureAwait(false);
        if (proj is null || !string.Equals(proj.UserId, userId, StringComparison.Ordinal))
            return null;

        await using var stream = await objectStore.OpenAsync(asset.StorageKey, ct).ConfigureAwait(false);
        if (stream is null) return null;
        using var ms = new MemoryStream();
        await stream.CopyToAsync(ms, ct).ConfigureAwait(false);
        var bytes = ms.ToArray();
        var mime = AiImageValidator.Sniff(bytes);
        return mime is null ? null : (bytes, mime);
    }

    private async Task<Asset> SaveUploadedImageAsync(
        string userId,
        string projectId,
        Stream fileStream,
        string fileName,
        string contentType,
        string displayName,
        CancellationToken ct)
    {
        using var buffer = new MemoryStream();
        await fileStream.CopyToAsync(buffer, ct).ConfigureAwait(false);
        if (buffer.Length == 0)
            throw EditingException.Invalid("file-required", "Choose a PNG, JPEG or WebP image to upload.");
        if (buffer.Length > MaxImageBytes)
            throw EditingException.Invalid("file-too-large", "Images must be 25MB or smaller.");

        buffer.Position = 0;
        var validation = await UploadValidator.ValidateAsync(fileName, contentType, buffer, ct).ConfigureAwait(false);
        if (!validation.IsValid || validation.Kind != AssetKind.Image || string.IsNullOrWhiteSpace(validation.MimeType))
        {
            throw EditingException.Invalid(validation.Code ?? "invalid-image",
                validation.Message ?? "Only PNG, JPEG or WebP images are supported.");
        }

        var bytes = buffer.ToArray();
        return await StoreBytesAsImageAssetAsync(
            userId, projectId, bytes, validation.MimeType, displayName, "user-upload", "Uploaded to Studio Creative Vault", ct)
            .ConfigureAwait(false);
    }

    private async Task<Asset> StoreBytesAsImageAssetAsync(
        string userId,
        string projectId,
        byte[] bytes,
        string mimeType,
        string displayName,
        string sourceProvider,
        string attribution,
        CancellationToken ct)
    {
        var ext = mimeType switch
        {
            AiImageValidator.Png => ".png",
            AiImageValidator.Jpeg => ".jpg",
            _ => ".webp"
        };
        var storageKey = $"projects/{projectId}/assets/{Guid.NewGuid():n}{ext}";
        await using (var content = new MemoryStream(bytes, writable: false))
            await objectStore.SaveAsync(storageKey, content, mimeType, ct).ConfigureAwait(false);

        MediaProbe? probed = null;
        if (probe is not null)
        {
            try { probed = await probe.ProbeAsync(storageKey, ct).ConfigureAwait(false); }
            catch (Exception ex) { logger?.LogDebug(ex, "Probe skipped for vault asset {Key}.", storageKey); }
        }

        var asset = new Asset
        {
            ProjectId = projectId,
            Name = displayName,
            DisplayFileName = displayName,
            StorageKey = storageKey,
            Kind = AssetKind.Image,
            MimeType = mimeType,
            FileSizeBytes = bytes.Length,
            ReviewStatus = AssetReviewStatus.NotRequired,
            UsageScope = AssetUsageScope.SceneUse,
            Provenance = new AssetProvenance
            {
                SourceProvider = sourceProvider,
                AttributionText = attribution,
                FetchedAtUtc = UtcNow,
                FetchedByUserId = userId
            },
            CreatedAt = UtcNow
        };
        try
        {
            if (probed is not null)
                asset.Probe = probed;
            await assets.InsertAsync(asset, ct).ConfigureAwait(false);
        }
        catch
        {
            try { await objectStore.DeleteAsync(storageKey, CancellationToken.None).ConfigureAwait(false); }
            catch { }
            throw;
        }
        return asset;
    }

    private async Task<AiImageResult> GenerateImageOrThrowAsync(string userId, AiImageRequest request, CancellationToken ct)
    {
        using var budget = CancellationTokenSource.CreateLinkedTokenSource(ct);
        budget.CancelAfter(ImageGenerationBudget);

        var outcome = await ai.ImageAsync(request, new AiCallContext(null, userId), budget.Token).ConfigureAwait(false);
        if (outcome.IsSuccess && outcome.Value is { Content.Length: > 0 } direct && AiImageValidator.Sniff(direct.Content) is not null)
            return direct;

        if (outcome.Kind == AiOutcomeKind.Unavailable)
        {
            var gemini = registry.SpeechChain().OfType<IGeminiImageGeneratingProvider>().FirstOrDefault(p => p.IsConfigured);
            if (gemini is not null)
            {
                try
                {
                    var img = await gemini.GenerateSceneImageAsync(request, null, budget.Token).ConfigureAwait(false);
                    await RecordGeminiUsageAsync(userId, gemini.Id.Value, AiCapability.Image, img.Provenance.Model, AiCallOutcome.Succeeded, null, ct).ConfigureAwait(false);
                    if (AiImageValidator.Sniff(img.Content) is not null) return img;
                }
                catch (AiProviderException ex)
                {
                    await RecordGeminiUsageAsync(userId, gemini.Id.Value, AiCapability.Image, null, AiCallOutcome.Failed, ex.Code, ct).ConfigureAwait(false);
                    throw EditingException.Conflict("image-generation-failed",
                        "Gemini image generation failed right now. Copy the prompt into Gemini/ChatGPT/Flow and paste the output image here.");
                }
            }

            throw EditingException.Conflict("image-engine-unavailable",
                "No image engine is configured (or quota is exhausted). Copy the prompt into Gemini, ChatGPT, or Google Flow and upload or paste the result here.");
        }

        throw EditingException.Conflict("image-generation-failed",
            "The image engine could not generate this image right now. Copy the prompt for external AI and upload/paste the image here.");
    }

    private async Task<(byte[] Bytes, string MimeType, string ProviderId)?> TryGenerateOpenMouthBytesAsync(
        string userId, byte[] closedBytes, string closedMime, CancellationToken ct)
    {
        try
        {
            return await GenerateOpenMouthBytesOrThrowAsync(userId, closedBytes, closedMime, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger?.LogDebug(ex, "Optional open-mouth auto-generation skipped.");
            return null;
        }
    }

    private async Task<(byte[] Bytes, string MimeType, string ProviderId)> GenerateOpenMouthBytesOrThrowAsync(
        string userId, byte[] closedBytes, string closedMime, CancellationToken ct)
    {
        var editor = registry.SpeechChain().OfType<IImageEditingProvider>().FirstOrDefault(p => p.IsConfigured)
            ?? throw EditingException.Conflict("open-mouth-unavailable",
                "Gemini image editing is not active on this server. Copy the Open-Mouth Prompt to your external AI chat and upload or paste the open-mouth picture here.");

        const string prompt =
            "Keep the exact same framing, head position, eyes, hair, crown, clothes and studio background as this character portrait, " +
            "and only open the character's mouth naturally as if speaking mid-sentence, showing upper teeth and tongue inside the lips. " +
            "Do not alter anything else.";

        try
        {
            var edited = await editor.EditImageAsync(closedBytes, closedMime, prompt, null, ct).ConfigureAwait(false);
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, edited.Model, AiCallOutcome.Succeeded, null, ct).ConfigureAwait(false);
            return (edited.Content, edited.MimeType, editor.Id.Value);
        }
        catch (AiProviderException ex)
        {
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, null, AiCallOutcome.Failed, ex.Code, ct).ConfigureAwait(false);
            throw EditingException.Conflict("open-mouth-failed",
                "Gemini could not generate the open-mouth frame right now. You can copy the Open-Mouth Prompt into ChatGPT/Gemini and paste it here.");
        }
    }

    private async Task RecordGeminiUsageAsync(
        string userId, string providerId, AiCapability capability, string? model, AiCallOutcome outcome, string? code, CancellationToken ct)
    {
        if (aiUsage is null) return;
        try
        {
            var resolvedModel = !string.IsNullOrWhiteSpace(model)
                ? model.Trim()
                : (googleCatalog is not null
                    ? await googleCatalog.ResolveModelAsync(GoogleModelCapability.Image, null, ct: ct).ConfigureAwait(false)
                    : (KnownAiProviders.Find(KnownAiProviders.GeminiImage)?.DefaultModel ?? "gemini-2.5-flash-image"));
            var now = UtcNow;
            await aiUsage.RecordAsync(new AiUsageRecord
            {
                ProviderId = providerId,
                Capability = capability,
                Model = resolvedModel,
                UserId = userId,
                DayBucket = AiUsageRecord.BucketFor(now),
                Units = 1,
                Outcome = outcome,
                ErrorCode = code,
                CreatedAt = now
            }, ct).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger?.LogDebug(ex, "Could not record vault usage.");
        }
    }

    private (bool ImageAiAvailable, bool ImageEditAvailable, string? ProviderLabel) DescribeCapabilities()
    {
        var imageProvider = registry.ImageChain().FirstOrDefault(p => p.IsConfigured);
        var geminiFallback = registry.SpeechChain().OfType<IGeminiImageGeneratingProvider>().FirstOrDefault(p => p.IsConfigured);
        var editor = registry.SpeechChain().OfType<IImageEditingProvider>().FirstOrDefault(p => p.IsConfigured);

        var imgAvail = imageProvider is not null || geminiFallback is not null;
        var providerId = imageProvider?.Id.Value ?? geminiFallback?.Id.Value;
        var label = providerId is null ? null : (KnownAiProviders.Find(providerId)?.DisplayName ?? providerId);
        return (imgAvail, editor is not null, label);
    }

    private static int ScoreCharacterMatch(VaultCharacterDto c, IReadOnlyList<string> queries, string combinedSearchText)
    {
        var candidates = new List<string> { c.Name };
        candidates.AddRange(c.Aliases);
        var best = 0;

        foreach (var cand in candidates.Where(x => !string.IsNullOrWhiteSpace(x)))
        {
            var trimmed = cand.Trim();
            foreach (var q in queries)
            {
                if (string.Equals(trimmed, q, StringComparison.OrdinalIgnoreCase))
                    best = Math.Max(best, 100);
                else if (trimmed.Length >= 3 && q.Contains(trimmed, StringComparison.OrdinalIgnoreCase))
                    best = Math.Max(best, 40 + trimmed.Length);
                else if (q.Length >= 3 && trimmed.Contains(q, StringComparison.OrdinalIgnoreCase))
                    best = Math.Max(best, 25 + q.Length);
            }
            if (trimmed.Length >= 3 && combinedSearchText.Contains(trimmed, StringComparison.OrdinalIgnoreCase))
                best = Math.Max(best, 30 + trimmed.Length);
        }

        return best;
    }

    private static VaultCharacterDto ToDto(Character c, string projectName, bool? isSharedOverride = null) => new(
        c.Id,
        c.ProjectId,
        projectName,
        isSharedOverride ?? string.Equals(projectName, StudioVaultConstants.CharacterLibraryProjectName, StringComparison.OrdinalIgnoreCase),
        c.Name,
        c.Description,
        c.Aliases,
        c.Sprites.ClosedMouthAssetId,
        string.IsNullOrWhiteSpace(c.Sprites.ClosedMouthAssetId) ? null : $"/api/assets/{c.Sprites.ClosedMouthAssetId}/content",
        c.Sprites.OpenMouthAssetId,
        string.IsNullOrWhiteSpace(c.Sprites.OpenMouthAssetId) ? null : $"/api/assets/{c.Sprites.OpenMouthAssetId}/content",
        c.SubtitleColorHex,
        c.Appearance.Age,
        c.Appearance.Gender,
        c.Appearance.Hair,
        c.Appearance.Clothes,
        c.Appearance.AdditionalDetails,
        c.Voice?.Preset,
        c.IsNarrator,
        c.UpdatedAt,
        ToPuppetDtos(c.Puppet),
        [.. (c.Outfit ?? []).Select(p => new VaultOutfitPieceDto(p.ItemId, p.Colour, p.Scale, p.Dx, p.Dy))],
        CharacterDesignRules.ToDto(c.Design),
        c.PlainBody,
        string.IsNullOrWhiteSpace(c.Sprites.BareClosedMouthAssetId) ? null : $"/api/assets/{c.Sprites.BareClosedMouthAssetId}/content",
        string.IsNullOrWhiteSpace(c.Sprites.BareOpenMouthAssetId) ? null : $"/api/assets/{c.Sprites.BareOpenMouthAssetId}/content");

    private static VaultBackgroundDto ToBackgroundDto(Asset a, string projectName, bool isShared)
    {
        string? settingTag = null;
        var match = BracketTagRegex().Match(a.Name ?? "");
        if (match.Success) settingTag = match.Groups[1].Value.Trim();

        return new VaultBackgroundDto(
            a.Id,
            a.ProjectId,
            projectName,
            isShared,
            string.IsNullOrWhiteSpace(a.Name) ? (a.DisplayFileName ?? "Backdrop") : a.Name,
            $"/api/assets/{a.Id}/content",
            a.Probe?.Width,
            a.Probe?.Height,
            a.Provenance?.SourceProvider,
            settingTag,
            a.CreatedAt);
    }

    private static List<string> NormalizeAliases(IEnumerable<string>? aliases, string primaryName)
    {
        if (aliases is null) return [];
        return [.. aliases
            .Select(a => a?.Trim())
            .Where(a => !string.IsNullOrWhiteSpace(a) && !string.Equals(a, primaryName, StringComparison.OrdinalIgnoreCase))
            .Cast<string>()
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(16)];
    }

    private static string? CleanNull(string? v) => string.IsNullOrWhiteSpace(v) ? null : v.Trim();

    private static string? NormalizeColor(string? hex)
    {
        if (string.IsNullOrWhiteSpace(hex)) return null;
        var clean = hex.Trim();
        return clean.Length is 7 or 9 && clean[0] == '#' && clean.Skip(1).All(Uri.IsHexDigit) ? clean : null;
    }

    [GeneratedRegex(@"\[([^\]]{2,32})\]")]
    private static partial Regex BracketTagRegex();

    [GeneratedRegex(@"[a-z0-9\u0900-\u097F]+")]
    private static partial Regex TokenRegex();
}
