using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Abstractions.Rendering;

/// <summary>
/// Generates free, CPU-friendly 2D/3D procedural animated videos locally using pure C# frame
/// synthesis and FFmpeg encoding, requiring neither a GPU nor external paid video APIs.
/// </summary>
public interface IProceduralVideoGenerator
{
    Task<ProceduralVideoResult> GenerateAsync(
        string userId,
        ProceduralVideoRequest request,
        CancellationToken ct);
}

/// <summary>Reports which local 3D / 2D rendering engines are ready on this host (Auto, Godot3D, WebGl3D, Unity3D, CpuFast).</summary>
public interface I3DEngineCapabilitiesProvider
{
    IReadOnlyList<EngineCapabilityInfo> DescribeEngines();
}
