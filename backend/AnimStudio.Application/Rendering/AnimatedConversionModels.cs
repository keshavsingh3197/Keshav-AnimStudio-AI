namespace AnimStudio.Application.Rendering;

/// <summary>
/// Live snapshot of the host compute hardware, local renderers, and connected AI accelerators.
/// Probed dynamically without stubbing unavailable GPUs.
/// </summary>
public sealed record HardwareDeviceInfo(
    string HostName,
    string OsDescription,
    string Architecture,
    string CpuName,
    int LogicalCores,
    double RamTotalGb,
    string GpuName,
    double? GpuVramGb,
    string? GpuDriver,
    bool HasNvidiaCuda,
    bool HasIntelQuickSync,
    bool FfmpegAvailable,
    string? FfmpegVersion,
    string? HardwareEncoder,
    bool ComfyUiReachable,
    string? ComfyUiSummary,
    bool CloudGpuConnected,
    string? CloudGpuStatus,
    IReadOnlyList<string> InstalledTools,
    DateTimeOffset ProbedAt);

/// <summary>
/// Describes one selectable animation conversion model and whether the current machine/account can run it right now.
/// </summary>
public sealed record AnimationModelInfo(
    string Id,
    string Name,
    string Mode,
    string EngineFamily,
    string DeviceTarget,
    bool Available,
    string Status,
    string? UnavailableReason,
    string? SetupHint,
    string SpeedTier,
    string Description,
    IReadOnlyList<string> Tags);

public sealed record DeviceAndModelsSnapshot(
    HardwareDeviceInfo Device,
    IReadOnlyList<AnimationModelInfo> Models);

public sealed record VideoToAnimatedRequest(
    byte[] VideoBytes,
    string Extension,
    string ModelId,
    int MaxSeconds = 15,
    string Resolution = "720p",
    double Intensity = 0.7,
    bool IncludeAudio = true,
    string? Prompt = null,
    bool PreferHardwareEncoder = false);

public sealed record ImageToAnimatedRequest(
    byte[] ImageBytes,
    string Extension,
    string ModelId,
    string? Prompt = null,
    string Motion = "zoom-in",
    double Intensity = 0.2,
    int DurationSeconds = 6,
    string Format = "landscape",
    int KeyframeCount = 2,
    bool PreferHardwareEncoder = false);

public sealed record AnimatedConversionResult(
    byte[] Mp4Bytes,
    string ModelId,
    string ModelName,
    string DeviceUsed,
    string EncoderUsed,
    long ElapsedMs,
    int FramesGenerated,
    double DurationSeconds,
    IReadOnlyList<string> Notes);
