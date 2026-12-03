using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Abstractions.Rendering;

/// <summary>
/// Probes live workstation hardware/AI capabilities and converts uploaded videos or images into
/// animated MP4 outputs across multiple selectable models for side-by-side comparison.
/// </summary>
public interface IAnimatedMediaLabService
{
    Task<DeviceAndModelsSnapshot> ProbeDeviceAndModelsAsync(bool forceRefresh, CancellationToken ct);

    Task<AnimatedConversionResult> ConvertVideoToAnimatedAsync(
        VideoToAnimatedRequest request,
        AiCallContext aiContext,
        CancellationToken ct);

    Task<AnimatedConversionResult> ConvertImageToAnimatedAsync(
        ImageToAnimatedRequest request,
        AiCallContext aiContext,
        CancellationToken ct);
}
