namespace AnimStudio.Application.Abstractions.Rendering;

/// <summary>Decodes a stored picture into a small RGBA grid for colour analysis.</summary>
public interface IImageSampler
{
    /// <summary>The image at <paramref name="storageKey"/> stretched to exactly width x height RGBA bytes; null if it cannot be decoded.</summary>
    Task<byte[]?> SampleRgbaAsync(string storageKey, int width, int height, CancellationToken ct);
}
