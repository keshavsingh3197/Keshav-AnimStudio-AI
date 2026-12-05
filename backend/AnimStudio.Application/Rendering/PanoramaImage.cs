using System.Buffers.Binary;

namespace AnimStudio.Application.Rendering;

/// <summary>
/// Tells a 360° picture of a place from an ordinary photo. 360° cameras and apps save the whole sphere as one
/// equirectangular picture exactly twice as wide as it is tall, so that shape is the sign; the 3D engines wrap such a
/// picture round the scene as its sky instead of cropping it to a flat frame.
/// </summary>
public static class PanoramaImage
{
    /// <summary>Narrower pictures are banners or thumbnails, too small to wrap round a whole scene.</summary>
    public const int MinWidth = 2048;

    /// <summary>How far from exactly 2:1 a picture may be (an app may round the height by a few pixels).</summary>
    public const double AspectTolerance = 0.02;

    public static bool IsEquirectangular(int width, int height) =>
        width >= MinWidth && height > 0 && Math.Abs(width / (double)height - 2.0) <= AspectTolerance;

    /// <summary>True when the file is a PNG, JPEG or WebP picture of 360° shape.</summary>
    public static bool IsEquirectangularFile(string path)
    {
        try
        {
            using var stream = File.OpenRead(path);
            return TryReadSize(stream, out var w, out var h) && IsEquirectangular(w, h);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return false;
        }
    }

    /// <summary>Reads a PNG, JPEG or WebP picture's size from its header without decoding it.</summary>
    public static bool TryReadSize(Stream stream, out int width, out int height)
    {
        width = height = 0;
        Span<byte> head = stackalloc byte[30];
        if (ReadFully(stream, head) < 30) return false;

        if (head[..8].SequenceEqual(stackalloc byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
        {
            width = BinaryPrimitives.ReadInt32BigEndian(head[16..]);
            height = BinaryPrimitives.ReadInt32BigEndian(head[20..]);
            return width > 0 && height > 0;
        }

        if (head[0] == 0xFF && head[1] == 0xD8)
            return TryReadJpegSize(stream, head, out width, out height);

        if (head[..4].SequenceEqual("RIFF"u8) && head[8..12].SequenceEqual("WEBP"u8))
            return TryReadWebpSize(head, out width, out height);

        return false;
    }

    private static bool TryReadJpegSize(Stream stream, ReadOnlySpan<byte> head, out int width, out int height)
    {
        width = height = 0;
        // Walk the segments after SOI until a start-of-frame, which holds the size; only the headers are read.
        var pending = new Queue<byte>(head[2..].ToArray());
        int Next() => pending.Count > 0 ? pending.Dequeue() : stream.ReadByte();

        Span<byte> frame = stackalloc byte[5];
        for (var guard = 0; guard < 4096; guard++)
        {
            if (Next() != 0xFF) return false;
            var marker = Next();
            while (marker == 0xFF) marker = Next();
            if (marker < 0) return false;
            if (marker is 0x01 || marker is >= 0xD0 and <= 0xD8) continue;
            var hi = Next();
            var lo = Next();
            if (hi < 0 || lo < 0) return false;
            var length = hi << 8 | lo;
            if (length < 2) return false;
            var isStartOfFrame = marker is >= 0xC0 and <= 0xCF and not 0xC4 and not 0xC8 and not 0xCC;
            if (isStartOfFrame)
            {
                // Precision, then height and width.
                for (var k = 0; k < frame.Length; k++)
                {
                    var v = Next();
                    if (v < 0) return false;
                    frame[k] = (byte)v;
                }
                height = frame[1] << 8 | frame[2];
                width = frame[3] << 8 | frame[4];
                return width > 0 && height > 0;
            }
            for (var k = 0; k < length - 2; k++)
                if (Next() < 0) return false;
        }
        return false;
    }

    private static bool TryReadWebpSize(ReadOnlySpan<byte> head, out int width, out int height)
    {
        width = height = 0;
        var chunk = head[12..16];
        if (chunk.SequenceEqual("VP8X"u8))
        {
            width = 1 + (head[24] | head[25] << 8 | head[26] << 16);
            height = 1 + (head[27] | head[28] << 8 | head[29] << 16);
        }
        else if (chunk.SequenceEqual("VP8L"u8))
        {
            var bits = BinaryPrimitives.ReadUInt32LittleEndian(head[21..]);
            width = 1 + (int)(bits & 0x3FFF);
            height = 1 + (int)((bits >> 14) & 0x3FFF);
        }
        else if (chunk.SequenceEqual("VP8 "u8))
        {
            width = BinaryPrimitives.ReadUInt16LittleEndian(head[26..]) & 0x3FFF;
            height = BinaryPrimitives.ReadUInt16LittleEndian(head[28..]) & 0x3FFF;
        }
        return width > 0 && height > 0;
    }

    private static int ReadFully(Stream stream, Span<byte> into)
    {
        var total = 0;
        while (total < into.Length)
        {
            var n = stream.Read(into[total..]);
            if (n == 0) break;
            total += n;
        }
        return total;
    }
}
