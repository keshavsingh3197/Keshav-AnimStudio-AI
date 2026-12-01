namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Streaming RGBA frame session backed by an external 3D renderer process (Three.js WebGL2, Godot 4 .NET, or Unity Batchmode).
/// </summary>
internal interface IFrameRendererSession : IAsyncDisposable
{
    string EngineLabel { get; }
    string StageTitle { get; }
    Task<bool> ReadNextFrameAsync(byte[] destination, CancellationToken ct);
    Task<string> GetStderrAsync();
}
