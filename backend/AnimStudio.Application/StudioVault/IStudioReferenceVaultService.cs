namespace AnimStudio.Application.StudioVault;

/// <summary>
/// Cross-workspace Studio Reference Vault governing reusable Characters, Background Plates,
/// AI generation, prompt-template builders, open-mouth painting, and reference resolution
/// across Story Agent, Automation, and Procedural renders.
/// </summary>
public interface IStudioReferenceVaultService
{
    Task<VaultOverview> GetOverviewAsync(string userId, CancellationToken ct);
    Task<string> EnsureCharacterLibraryProjectIdAsync(string userId, CancellationToken ct);
    Task<string> EnsureBackgroundTemplateProjectIdAsync(string userId, CancellationToken ct);

    Task<VaultCharacterDto> UpsertCharacterAsync(string userId, string? characterId, VaultCharacterUpsertRequest request, CancellationToken ct);
    Task<VaultCharacterDto> UploadCharacterSpriteAsync(string userId, string characterId, bool isOpenMouth, Stream fileStream, string fileName, string contentType, CancellationToken ct);
    Task<VaultCharacterDto> GenerateCharacterAsync(string userId, VaultCharacterGenerateRequest request, CancellationToken ct);
    Task<VaultCharacterDto> GenerateOpenMouthSpriteAsync(string userId, string characterId, CancellationToken ct);
    Task DeleteCharacterAsync(string userId, string characterId, CancellationToken ct);

    // --- Layered puppet parts (Video -> Cartoon animates these instead of warping one picture) ---

    /// <summary>Has the image AI draw the character in a puppet view (three-quarter left/right, or a parts-friendly front).</summary>
    Task<VaultPuppetSourceDto> GeneratePuppetViewSourceAsync(string userId, string characterId, string view, CancellationToken ct);

    /// <summary>Keeps one view's part pictures as Vault images on the character, replacing that view's old parts.</summary>
    Task<VaultCharacterDto> SavePuppetViewAsync(
        string userId, string characterId, string view, VaultPuppetLayout layout,
        IReadOnlyList<VaultPuppetPartUpload> uploads, CancellationToken ct);

    Task<VaultCharacterDto> DeletePuppetViewAsync(string userId, string characterId, string view, CancellationToken ct);

    /// <summary>Replaces what the character wears from the 2D wardrobe (<see cref="WardrobeRules"/>).</summary>
    Task<VaultCharacterDto> SaveOutfitAsync(
        string userId, string characterId, IReadOnlyList<VaultOutfitPieceDto>? pieces, CancellationToken ct, bool? plainBody = null);

    /// <summary>
    /// Replaces the character's design sheet. Naming a deity also gives a character with no voice effect yet the
    /// deity's (divine, goddess…), so they sound like who they are from the first story.
    /// </summary>
    /// <summary>
    /// Makes a bare copy of the character's pictures with the image editor (no glasses, hat, jewellery, tie or clothes;
    /// same face, hair and size) and switches them to the plain body, for the wardrobe to dress. The originals stay.
    /// </summary>
    Task<VaultCharacterDto> MakeBareAsync(string userId, string characterId, CancellationToken ct);

    Task<VaultCharacterDto> SaveDesignAsync(string userId, string characterId, VaultCharacterDesignDto? design, CancellationToken ct);

    /// <summary>
    /// The speech voice chosen for each name's character in the person's Vault (by name or alias, as speakers are
    /// matched to sprites), as engine voice names; names with no such character or no chosen voice are left out.
    /// </summary>
    Task<IReadOnlyDictionary<string, string>> ResolveSpeechVoicesAsync(string userId, IEnumerable<string> names, CancellationToken ct);

    Task<VaultBackgroundDto> GenerateBackgroundAsync(string userId, VaultBackgroundGenerateRequest request, CancellationToken ct);
    Task<VaultBackgroundDto> UploadBackgroundAsync(string userId, Stream fileStream, string fileName, string contentType, string? title, string? settingTag, CancellationToken ct);
    Task<VaultBackgroundDto> RenameBackgroundAsync(string userId, string assetId, string name, CancellationToken ct);
    Task DeleteBackgroundAsync(string userId, string assetId, CancellationToken ct);

    // --- Cross-Pipeline Resolvers ("use those as reference across Story Agent & Videos") ---

    Task<IReadOnlyList<VaultCharacterDto>> ListUserCharactersAsync(string userId, CancellationToken ct);
    Task<IReadOnlyList<VaultBackgroundDto>> ListUserBackgroundsAsync(string userId, CancellationToken ct);

    /// <summary>
    /// Resolves up to <paramref name="maxCount"/> character reference portraits (bytes + mime + look note)
    /// whose character name or aliases appear in <paramref name="characterNamesOrText"/>.
    /// </summary>
    Task<IReadOnlyList<VaultReferenceImage>> LoadMatchedCharacterReferencesAsync(
        string userId,
        IEnumerable<string> characterNamesOrText,
        int maxCount,
        CancellationToken ct);

    /// <summary>
    /// Resolves closed/open mouth asset keys for speakers/cast names appearing in a video dialogue or script,
    /// returning matched sprite records keyed by lowercased speaker query string.
    /// </summary>
    Task<IReadOnlyDictionary<string, VaultCharacterSpritePair>> ResolveSpritesForSpeakersAsync(
        string userId,
        IEnumerable<string> speakerNames,
        CancellationToken ct);

    /// <summary>
    /// Resolves matching background asset ids from the shared Background Templates vault for a scene topic or setting.
    /// </summary>
    Task<IReadOnlyList<string>> MatchBackgroundAssetIdsAsync(
        string userId,
        string topicOrSettingText,
        int maxCount,
        CancellationToken ct);
}
