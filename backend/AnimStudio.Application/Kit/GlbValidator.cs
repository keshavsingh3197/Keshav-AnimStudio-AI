using System.Buffers.Binary;
using System.Text;
using System.Text.Json;

namespace AnimStudio.Application.Kit;

public sealed record GlbValidationResult(bool IsValid, string? Code = null, string? Message = null)
{
    public static readonly GlbValidationResult Ok = new(true);
    public static GlbValidationResult Fail(string code, string message) => new(false, code, message);
}

/// <summary>
/// Checks an uploaded binary glTF (.glb) before it is stored or handed to the renderer.
/// <para>
/// The file must be glTF 2.0 with a well-formed header and chunk table, its JSON must parse, and every buffer
/// and image must be embedded (the BIN chunk or a data: URI). An external URI is refused: the renderer would
/// otherwise try to read a file path or URL chosen by whoever made the model.
/// </para>
/// </summary>
public static class GlbValidator
{
    public const long MaxBytes = 60L * 1024 * 1024;
    private const uint Magic = 0x46546C67;     // "glTF"
    private const uint JsonChunk = 0x4E4F534A; // "JSON"
    private const uint BinChunk = 0x004E4942;  // "BIN\0"
    private const int MaxJsonBytes = 8 * 1024 * 1024;

    public static async Task<GlbValidationResult> ValidateAsync(Stream content, long length, CancellationToken ct)
    {
        if (length < 20)
            return GlbValidationResult.Fail("model-unreadable", "That model file is empty or cut short.");
        if (length > MaxBytes)
            return GlbValidationResult.Fail("model-too-large", "Models must be 60MB or smaller.");

        var header = new byte[20];
        if (await content.ReadAtLeastAsync(header, 20, throwOnEndOfStream: false, ct).ConfigureAwait(false) < 20)
            return GlbValidationResult.Fail("model-unreadable", "That model file is cut short.");

        var magic = BinaryPrimitives.ReadUInt32LittleEndian(header.AsSpan(0));
        var version = BinaryPrimitives.ReadUInt32LittleEndian(header.AsSpan(4));
        var declared = BinaryPrimitives.ReadUInt32LittleEndian(header.AsSpan(8));
        var jsonLength = BinaryPrimitives.ReadUInt32LittleEndian(header.AsSpan(12));
        var jsonType = BinaryPrimitives.ReadUInt32LittleEndian(header.AsSpan(16));

        if (magic != Magic)
            return GlbValidationResult.Fail("model-not-glb", "That is not a .glb (binary glTF) file.");
        if (version != 2)
            return GlbValidationResult.Fail("model-version", "Only glTF 2.0 models are supported.");
        if (declared != length)
            return GlbValidationResult.Fail("model-length", "That model file's length does not match its header.");
        if (jsonType != JsonChunk || jsonLength == 0 || jsonLength > MaxJsonBytes || 20 + (long)jsonLength > length)
            return GlbValidationResult.Fail("model-json", "That model's description chunk is missing or too large.");

        var json = new byte[jsonLength];
        if (await content.ReadAtLeastAsync(json, (int)jsonLength, throwOnEndOfStream: false, ct).ConfigureAwait(false) < jsonLength)
            return GlbValidationResult.Fail("model-unreadable", "That model file is cut short.");

        // An optional BIN chunk may follow; nothing else is allowed to claim more bytes than the file has.
        var rest = length - 20 - jsonLength;
        if (rest != 0)
        {
            if (rest < 8)
                return GlbValidationResult.Fail("model-length", "That model file has trailing bytes.");
            var chunk = new byte[8];
            if (await content.ReadAtLeastAsync(chunk, 8, throwOnEndOfStream: false, ct).ConfigureAwait(false) < 8)
                return GlbValidationResult.Fail("model-unreadable", "That model file is cut short.");
            var binLength = BinaryPrimitives.ReadUInt32LittleEndian(chunk.AsSpan(0));
            var binType = BinaryPrimitives.ReadUInt32LittleEndian(chunk.AsSpan(4));
            if (binType != BinChunk || 8 + (long)binLength > rest)
                return GlbValidationResult.Fail("model-length", "That model's data chunk is malformed.");
        }

        return CheckJson(json);
    }

    private static GlbValidationResult CheckJson(byte[] json)
    {
        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = 64 });
        }
        catch (JsonException)
        {
            return GlbValidationResult.Fail("model-json", "That model's description is not valid JSON.");
        }

        using (doc)
        {
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object
                || !root.TryGetProperty("asset", out var asset)
                || !asset.TryGetProperty("version", out var v)
                || v.ValueKind != JsonValueKind.String
                || !v.GetString()!.StartsWith("2.", StringComparison.Ordinal))
            {
                return GlbValidationResult.Fail("model-version", "Only glTF 2.0 models are supported.");
            }

            foreach (var list in new[] { "buffers", "images" })
            {
                if (!root.TryGetProperty(list, out var items) || items.ValueKind != JsonValueKind.Array) continue;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object || !item.TryGetProperty("uri", out var uri)) continue;
                    var s = uri.ValueKind == JsonValueKind.String ? uri.GetString() ?? string.Empty : string.Empty;
                    if (!s.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
                        return GlbValidationResult.Fail("model-external-file",
                            "That model points to outside files. Export it as a single .glb with textures embedded.");
                }
            }
        }

        return GlbValidationResult.Ok;
    }

    /// <summary>Whether bytes start like a glb, for a quick sniff before full validation.</summary>
    public static bool LooksLikeGlb(ReadOnlySpan<byte> head) =>
        head.Length >= 4 && Encoding.ASCII.GetString(head[..4]) == "glTF";
}
