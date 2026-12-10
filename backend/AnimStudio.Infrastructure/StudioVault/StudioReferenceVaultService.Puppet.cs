using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Common;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Characters;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.StudioVault;

/// <summary>
/// Layered puppet parts: the browser cuts a character picture into parts (head, torso, arms, legs)
/// and sends them here to keep as Vault images tied to the character; the image AI draws the
/// character turned three-quarters (or in a parts-friendly front pose) to cut more views from.
/// </summary>
public sealed partial class StudioReferenceVaultService
{
    public async Task<VaultPuppetSourceDto> GeneratePuppetViewSourceAsync(
        string userId, string characterId, string view, CancellationToken ct)
    {
        var cleanView = PuppetRules.NormalizeView(view);
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        if (string.IsNullOrWhiteSpace(entity.Sprites.ClosedMouthAssetId))
            throw EditingException.Conflict("closed-mouth-required", "Add the character's picture first.");

        var source = await ReadOwnedAssetBytesAsync(userId, entity.Sprites.ClosedMouthAssetId, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("asset-not-found", "The character's picture could not be read from storage.");

        var editor = registry.SpeechChain().OfType<IImageEditingProvider>().FirstOrDefault(p => p.IsConfigured)
            ?? throw EditingException.Conflict("puppet-view-unavailable",
                "Image editing is not active on this server. Upload a picture of the character in this view instead.");

        try
        {
            var edited = await editor.EditImageAsync(source.Content, source.MimeType, PuppetViewPrompt(cleanView), null, ct).ConfigureAwait(false);
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, edited.Model, AiCallOutcome.Succeeded, null, ct).ConfigureAwait(false);
            var asset = await StoreBytesAsImageAssetAsync(
                userId, entity.ProjectId, edited.Content, edited.MimeType,
                $"{entity.Name} - puppet {cleanView} view", editor.Id.Value, "AI puppet view", ct).ConfigureAwait(false);
            return new VaultPuppetSourceDto(cleanView, asset.Id, ContentUrl(asset.Id));
        }
        catch (AiProviderException ex)
        {
            await RecordGeminiUsageAsync(userId, editor.Id.Value, AiCapability.Image, null, AiCallOutcome.Failed, ex.Code, ct).ConfigureAwait(false);
            throw EditingException.Conflict("puppet-view-failed", "The image AI could not draw this view right now. Try again, or upload one.");
        }
    }

    public async Task<VaultCharacterDto> SavePuppetViewAsync(
        string userId, string characterId, string view, VaultPuppetLayout layout,
        IReadOnlyList<VaultPuppetPartUpload> uploads, CancellationToken ct)
    {
        var cleanView = PuppetRules.NormalizeView(view);
        PuppetRules.Validate(layout, uploads);
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        if (layout.SourceAssetId is { Length: > 0 } sourceId)
            await EnsureUserImageAsync(userId, sourceId, ct).ConfigureAwait(false);

        var stored = new List<string>();
        var parts = new List<PuppetPart>();
        try
        {
            foreach (var p in layout.Parts)
            {
                var closed = uploads.First(u => u.PartId == p.Id && !u.IsOpenMouth);
                var asset = await StoreBytesAsImageAssetAsync(
                    userId, entity.ProjectId, closed.Content, AiImageValidator.Png,
                    $"{entity.Name} - puppet {cleanView} {p.Id}", "puppet-parts", "Creative Vault puppet part", ct).ConfigureAwait(false);
                stored.Add(asset.Id);

                string? openId = null;
                if (uploads.FirstOrDefault(u => u.PartId == p.Id && u.IsOpenMouth) is { } open)
                {
                    var openAsset = await StoreBytesAsImageAssetAsync(
                        userId, entity.ProjectId, open.Content, AiImageValidator.Png,
                        $"{entity.Name} - puppet {cleanView} {p.Id} (open mouth)", "puppet-parts", "Creative Vault puppet part", ct).ConfigureAwait(false);
                    stored.Add(openAsset.Id);
                    openId = openAsset.Id;
                }
                parts.Add(new PuppetPart { Id = p.Id, AssetId = asset.Id, OpenAssetId = openId, X = p.X, Y = p.Y, Width = p.Width, Height = p.Height });
            }
        }
        catch
        {
            await DeleteAssetsQuietlyAsync(stored).ConfigureAwait(false);
            throw;
        }

        entity.Puppet ??= new CharacterPuppet();
        var replaced = entity.Puppet.Views.FirstOrDefault(v => v.View == cleanView);
        entity.Puppet.Views.RemoveAll(v => v.View == cleanView);
        entity.Puppet.Views.Add(new PuppetView
        {
            View = cleanView,
            SourceAssetId = CleanNull(layout.SourceAssetId),
            Width = layout.Width,
            Height = layout.Height,
            Joints = [.. layout.Joints.Select(j => new PuppetJoint { Name = j.Name, X = j.X, Y = j.Y })],
            Parts = parts,
            UpdatedAt = UtcNow,
        });
        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);
        if (replaced is not null) await DeleteAssetsQuietlyAsync(PartAssetIds(replaced)).ConfigureAwait(false);

        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    /// <summary>Replaces what the character wears from the wardrobe.</summary>
    public async Task<VaultCharacterDto> SaveOutfitAsync(
        string userId, string characterId, IReadOnlyList<VaultOutfitPieceDto>? pieces, CancellationToken ct, bool? plainBody = null)
    {
        var clean = WardrobeRules.Validate(pieces);
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        entity.Outfit = [.. clean.Select(p => new OutfitPiece { ItemId = p.ItemId, Colour = p.Colour, Scale = p.Scale, Dx = p.Dx, Dy = p.Dy })];
        if (plainBody is { } plain) entity.PlainBody = plain;
        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);
        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    public async Task<VaultCharacterDto> SaveDesignAsync(
        string userId, string characterId, VaultCharacterDesignDto? design, CancellationToken ct)
    {
        var clean = CharacterDesignRules.Validate(design);
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        entity.Design = clean;
        // A deity sounds like one from the first story: their voice effect, unless one was already chosen.
        if (DeityCanon.Get(clean?.CanonId) is { } deity && (entity.Voice is null || IsPlainVoice(entity.Voice)))
            ApplyVoicePreset(entity, deity.VoicePreset);
        entity.UpdatedAt = UtcNow;
        await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);
        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    /// <summary>A voice with no effect at all: what a character has before anyone picks one.</summary>
    private static bool IsPlainVoice(CharacterVoice v) =>
        v.PitchSemitones == 0 && v.SizeSemitones == 0 && v.BassDecibels == 0 && v.TrebleDecibels == 0 && v.Drive == 0
        && v.Robot == 0 && !v.Radio && v.Echo == 0 && v.Reverb == 0 && v.AiSampleAssetId is null;

    public async Task<VaultCharacterDto> DeletePuppetViewAsync(string userId, string characterId, string view, CancellationToken ct)
    {
        var cleanView = PuppetRules.NormalizeView(view);
        var entity = await LoadOwnedCharacterAsync(userId, characterId, ct).ConfigureAwait(false);
        var removed = entity.Puppet?.Views.FirstOrDefault(v => v.View == cleanView);
        if (removed is not null)
        {
            entity.Puppet!.Views.Remove(removed);
            if (entity.Puppet.Views.Count == 0) entity.Puppet = null;
            entity.UpdatedAt = UtcNow;
            await characters.ReplaceAsync(entity, ct).ConfigureAwait(false);
            await DeleteAssetsQuietlyAsync(PartAssetIds(removed)).ConfigureAwait(false);
        }
        var proj = await projects.GetAsync(entity.ProjectId, ct).ConfigureAwait(false);
        return ToDto(entity, proj?.Name ?? StudioVaultConstants.CharacterLibraryProjectName);
    }

    /// <summary>
    /// The edit prompt for a view. Arms held a little away from the body and legs apart, so the
    /// parts separate cleanly when cut out; the same character, style and white backdrop as before.
    /// </summary>
    internal static string PuppetViewPrompt(string view)
    {
        var turn = view switch
        {
            "left" => "turned to a three-quarter view, body and face turned towards the LEFT edge of the picture, as if looking at someone standing to the left",
            "right" => "turned to a three-quarter view, body and face turned towards the RIGHT edge of the picture, as if looking at someone standing to the right",
            _ => "facing the viewer straight on",
        };
        return $"Redraw this exact same character {turn}. Full body from the top of the head to the shoes, standing upright, " +
               "arms relaxed and held slightly away from the body so both hands and the gap under each arm are clearly visible, " +
               "legs slightly apart. Keep the same face, hair, outfit, colours, proportions, line weight and art style. " +
               "Mouth closed. Plain pure white background, no shadow, no floor, nothing else in the picture.";
    }

    private static IEnumerable<string> PartAssetIds(PuppetView view) =>
        view.Parts.SelectMany(p => new[] { p.AssetId, p.OpenAssetId }).Where(id => !string.IsNullOrWhiteSpace(id)).Cast<string>();

    private async Task DeleteAssetsQuietlyAsync(IEnumerable<string> assetIds)
    {
        foreach (var id in assetIds)
        {
            try
            {
                var asset = await assets.GetAsync(id, CancellationToken.None).ConfigureAwait(false);
                if (asset is null) continue;
                await assets.DeleteAsync(asset.Id, CancellationToken.None).ConfigureAwait(false);
                if (!string.IsNullOrWhiteSpace(asset.StorageKey))
                    await objectStore.DeleteAsync(asset.StorageKey, CancellationToken.None).ConfigureAwait(false);
            }
            catch (Exception ex)
            {
                logger?.LogWarning(ex, "Could not delete an old puppet part asset.");
            }
        }
    }

    private static string ContentUrl(string assetId) => $"/api/assets/{assetId}/content";

    private static IReadOnlyList<VaultPuppetViewDto>? ToPuppetDtos(CharacterPuppet? puppet) =>
        puppet is null || puppet.Views.Count == 0
            ? null
            : [.. puppet.Views.Select(v => new VaultPuppetViewDto(
                v.View,
                v.SourceAssetId,
                string.IsNullOrWhiteSpace(v.SourceAssetId) ? null : ContentUrl(v.SourceAssetId),
                v.Width,
                v.Height,
                [.. v.Joints.Select(j => new VaultPuppetJointDto(j.Name, j.X, j.Y))],
                [.. v.Parts.Select(p => new VaultPuppetPartDto(
                    p.Id, p.AssetId, ContentUrl(p.AssetId), p.OpenAssetId,
                    string.IsNullOrWhiteSpace(p.OpenAssetId) ? null : ContentUrl(p.OpenAssetId),
                    p.X, p.Y, p.Width, p.Height))],
                v.UpdatedAt))];
}
