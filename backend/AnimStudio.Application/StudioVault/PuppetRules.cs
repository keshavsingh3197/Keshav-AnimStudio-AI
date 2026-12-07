using AnimStudio.Application.Common;

namespace AnimStudio.Application.StudioVault;

/// <summary>
/// What a layered-puppet upload may contain. Everything is an allowlist: the view names, the part
/// ids (the sprite rig's bones), the joint names, sizes and coordinates. Part pictures must be PNGs
/// (they need transparency) of exactly the size the layout says.
/// </summary>
public static class PuppetRules
{
    public static readonly IReadOnlyList<string> Views = ["front", "left", "right"];

    /// <summary>The parts, named after the bones they move with (motion-copy/sprite-rig.ts BoneId).</summary>
    public static readonly IReadOnlyList<string> Parts = ["torso", "head", "lUA", "lFA", "rUA", "rFA", "lTh", "lSh", "rTh", "rSh"];

    /// <summary>The joints (sprite-rig.ts JointName); every one is needed to pose the parts.</summary>
    public static readonly IReadOnlyList<string> Joints = ["lS", "rS", "lE", "rE", "lW", "rW", "lH", "rH", "lK", "rK", "lA", "rA", "head"];

    public const int MaxSide = 4096;
    public const int MaxPartBytes = 4 * 1024 * 1024;
    public const int MaxLayoutChars = 16 * 1024;
    /// <summary>All part pictures of one view together (11 parts, a few MB at most each).</summary>
    public const long MaxUploadBytes = 40L * 1024 * 1024;

    public static string NormalizeView(string? view)
    {
        var clean = view?.Trim().ToLowerInvariant();
        return clean is not null && Views.Contains(clean)
            ? clean
            : throw EditingException.Invalid("puppet-view-invalid", "The view must be front, left or right.");
    }

    /// <summary>Throws when the layout or the pictures break a rule; otherwise returns nothing.</summary>
    public static void Validate(VaultPuppetLayout layout, IReadOnlyList<VaultPuppetPartUpload> uploads)
    {
        if (layout.Width is < 16 or > MaxSide || layout.Height is < 16 or > MaxSide)
            throw Invalid("The puppet picture size is out of range.");

        var joints = layout.Joints ?? [];
        if (joints.Count != Joints.Count || joints.Select(j => j.Name).Distinct(StringComparer.Ordinal).Count() != Joints.Count
            || joints.Any(j => !Joints.Contains(j.Name) || !Inside(j.X, layout.Width) || !Inside(j.Y, layout.Height)))
            throw Invalid("Every joint is needed once, inside the picture.");

        var parts = layout.Parts ?? [];
        if (parts.Count == 0 || parts.Count > Parts.Count || parts.Select(p => p.Id).Distinct(StringComparer.Ordinal).Count() != parts.Count)
            throw Invalid("Each part may appear only once.");
        foreach (var p in parts)
        {
            if (!Parts.Contains(p.Id))
                throw Invalid("Unknown part.");
            if (p.Width is < 1 or > MaxSide || p.Height is < 1 or > MaxSide || !Inside(p.X, layout.Width) || !Inside(p.Y, layout.Height))
                throw Invalid("A part is placed outside the picture.");
            if (p.HasOpenMouth && p.Id != "head")
                throw Invalid("Only the head has an open-mouth picture.");
        }

        if (uploads.Count != parts.Count + parts.Count(p => p.HasOpenMouth))
            throw Invalid("Send one picture per part.");
        foreach (var u in uploads)
        {
            var part = parts.FirstOrDefault(p => p.Id == u.PartId)
                ?? throw Invalid("A picture has no part in the layout.");
            if (u.IsOpenMouth && !part.HasOpenMouth)
                throw Invalid("A picture has no part in the layout.");
            if (u.Content.Length == 0 || u.Content.Length > MaxPartBytes)
                throw Invalid("Each part picture must be a PNG of at most 4 MB.");
            var size = PngSize(u.Content)
                ?? throw Invalid("Each part picture must be a PNG of at most 4 MB.");
            if (size.Width != part.Width || size.Height != part.Height)
                throw Invalid("A part picture is not the size its layout says.");
        }
        if (uploads.Select(u => (u.PartId, u.IsOpenMouth)).Distinct().Count() != uploads.Count)
            throw Invalid("Send one picture per part.");
    }

    /// <summary>A PNG's width and height from its header, or null when the bytes are not a PNG.</summary>
    public static (int Width, int Height)? PngSize(byte[] bytes)
    {
        ReadOnlySpan<byte> signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        if (bytes.Length < 24 || !bytes.AsSpan(0, 8).SequenceEqual(signature)
            || bytes[12] != (byte)'I' || bytes[13] != (byte)'H' || bytes[14] != (byte)'D' || bytes[15] != (byte)'R')
            return null;
        var w = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
        var h = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
        return w > 0 && h > 0 ? (w, h) : null;
    }

    /// <summary>A coordinate may sit a little outside the picture (a joint at the very edge), never far.</summary>
    private static bool Inside(double v, int size) => double.IsFinite(v) && v >= -size * 0.25 && v <= size * 1.25;

    private static EditingException Invalid(string message) => EditingException.Invalid("puppet-invalid", message);
}
