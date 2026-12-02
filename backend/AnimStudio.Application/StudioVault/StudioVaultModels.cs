namespace AnimStudio.Application.StudioVault;

/// <summary>
/// Unified Studio Reference Vault models shared between the Creative Vault UI/API,
/// Story Agent reference conditioning, Automation Daily/Comedy pipelines, and procedural rasterizers.
/// </summary>
public static class StudioVaultConstants
{
    public const string CharacterLibraryProjectName = "Automation Characters Library";
    public const string BackgroundTemplatesProjectName = "Automation Background Templates";
}

public sealed record VaultCharacterPreset(
    string Id,
    string Label,
    string Category,
    string DefaultName,
    string AliasesCsv,
    string Description,
    string Hair,
    string Clothes,
    string AdditionalDetails,
    string VoicePreset,
    string SubtitleColorHex);

public sealed record VaultBackgroundPreset(
    string SettingKey,
    string Label,
    string Category,
    string Subject,
    string DefaultTimeOfDay);

public sealed record VaultCharacterDto(
    string Id,
    string ProjectId,
    string ProjectName,
    bool IsSharedVault,
    string Name,
    string? Description,
    IReadOnlyList<string> Aliases,
    string? ClosedMouthAssetId,
    string? ClosedMouthUrl,
    string? OpenMouthAssetId,
    string? OpenMouthUrl,
    string? SubtitleColorHex,
    int? Age,
    string? Gender,
    string? Hair,
    string? Clothes,
    string? AdditionalDetails,
    string? VoicePreset,
    bool IsNarrator,
    DateTime UpdatedAt);

public sealed record VaultBackgroundDto(
    string AssetId,
    string ProjectId,
    string ProjectName,
    bool IsSharedVault,
    string Name,
    string Url,
    int? Width,
    int? Height,
    string? SourceProvider,
    string? SettingTag,
    DateTime CreatedAt);

public sealed record VaultOverview(
    string CharacterProjectId,
    string BackgroundProjectId,
    bool ImageAiAvailable,
    bool ImageEditAvailable,
    string? ImageProviderLabel,
    IReadOnlyList<VaultCharacterDto> Characters,
    IReadOnlyList<VaultBackgroundDto> Backgrounds,
    IReadOnlyList<VaultCharacterPreset> CharacterPresets,
    IReadOnlyList<VaultBackgroundPreset> BackgroundPresets);

public sealed record VaultCharacterPromptRequest(
    string Name,
    string? PresetId = null,
    string? Style = "photorealistic-sacred",
    string? AspectRatio = "1:1",
    string? Gender = null,
    int? Age = null,
    string? Hair = null,
    string? Clothes = null,
    string? AdditionalDetails = null,
    bool TransparentBackdrop = true);

public sealed record VaultPromptPackage(
    string Prompt,
    string NegativePrompt,
    string OpenMouthPrompt,
    string AspectRatio,
    int Width,
    int Height,
    string WorkflowGuide);

public sealed record VaultCharacterUpsertRequest(
    string Name,
    string? Description = null,
    IReadOnlyList<string>? Aliases = null,
    string? ClosedMouthAssetId = null,
    string? OpenMouthAssetId = null,
    string? SubtitleColorHex = null,
    int? Age = null,
    string? Gender = null,
    string? Hair = null,
    string? Clothes = null,
    string? AdditionalDetails = null,
    string? VoicePreset = null);

public sealed record VaultCharacterGenerateRequest(
    string Name,
    string? PresetId = null,
    string? Style = "photorealistic-sacred",
    string? AspectRatio = "1:1",
    string? Prompt = null,
    string? NegativePrompt = null,
    bool GenerateOpenMouthToo = true,
    IReadOnlyList<string>? Aliases = null,
    string? Description = null,
    string? SubtitleColorHex = null,
    int? Age = null,
    string? Gender = null,
    string? Hair = null,
    string? Clothes = null,
    string? AdditionalDetails = null,
    string? VoicePreset = null,
    string? ExistingCharacterId = null);

public sealed record VaultBackgroundPromptRequest(
    string? Setting = "Temple",
    string? Subject = null,
    string? TimeOfDay = "Dawn",
    string? Format = "Vertical",
    string? MoodTone = "Sacred");

public sealed record VaultBackgroundPromptResult(
    string Prompt,
    string NegativePrompt,
    string AspectRatio,
    int Width,
    int Height,
    string WorkflowGuide);

public sealed record VaultBackgroundGenerateRequest(
    string Name,
    string? Setting = "Temple",
    string? Subject = null,
    string? TimeOfDay = "Dawn",
    string? Format = "Vertical",
    string? MoodTone = "Sacred",
    string? Prompt = null,
    string? NegativePrompt = null);

public sealed record VaultReferenceImage(
    string CharacterId,
    string Name,
    string Label,
    byte[] Content,
    string MimeType,
    string? LookSummary);

public sealed record VaultCharacterSpritePair(
    string CharacterId,
    string Name,
    string? Description,
    string? ClosedMouthAssetId,
    string? OpenMouthAssetId,
    string? ClosedMouthStorageKey,
    string? OpenMouthStorageKey,
    string? SubtitleColorHex,
    string? VoicePreset);
