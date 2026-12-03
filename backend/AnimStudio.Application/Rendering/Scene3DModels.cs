namespace AnimStudio.Application.Rendering;

public sealed record ExtractedSceneFrameDto(
    int Index,
    double TimestampSeconds,
    string DataUrl);

public sealed record Extract3DScenesResponse(
    string TicketId,
    string SourceType,
    string? Title,
    double DurationSeconds,
    bool HasAudio,
    IReadOnlyList<ExtractedSceneFrameDto> Frames);

public sealed record Scene3DBlueprint(
    string Characters,
    string ObjectsAndProps,
    string Background,
    string CameraAndLighting,
    string PromptSummary,
    string? AnalyzedBy);

public sealed record ConvertTo3DRequest(
    byte[]? SourceImageBytes,
    string? SourceImageExtension,
    string? TicketId = null,
    IReadOnlyList<int>? FrameIndices = null,
    string ModelId = "3d-cgi-webgl-recreate",
    string RealismStyle = "pixar-3d",
    string CharacterMode = "keep-convert-3d",
    string? VaultCharacterId = null,
    byte[]? ReplacementCharacterBytes = null,
    string? ReplacementCharacterExt = null,
    string? CharacterInstruction = null,
    string PropRule = "keep-exact-3d",
    string? PropInstruction = null,
    string BackgroundMode = "keep-exact-3d",
    byte[]? ReplacementBackgroundBytes = null,
    string? ReplacementBackgroundExt = null,
    string? BackgroundInstruction = null,
    string? ExtraChanges = null,
    string Camera3DMotion = "3d-orbit-lr",
    double DepthStrength = 0.65,
    int DurationSeconds = 6,
    string Format = "landscape",
    bool KeepOriginalAudio = false,
    string? AnalyzedCharacters = null,
    string? AnalyzedObjects = null,
    string? AnalyzedBackground = null);

public sealed record ConvertTo3DResult(
    AnimatedConversionResult VideoResult,
    string? PreviewImageToken,
    string PromptUsed);
