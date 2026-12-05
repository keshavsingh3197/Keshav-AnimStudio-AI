using System.Buffers.Binary;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class PanoramaImageTests
{
    [Theory]
    [InlineData(4096, 2048, true)]
    [InlineData(8192, 4096, true)]
    [InlineData(4000, 2000, true)]
    [InlineData(4096, 2050, true)]   // an app rounded the height
    [InlineData(1920, 960, false)]   // 2:1 but a small banner
    [InlineData(3840, 2160, false)]  // an ordinary 16:9 photo
    [InlineData(4096, 1800, false)]
    [InlineData(4096, 0, false)]
    public void A_360_picture_is_twice_as_wide_as_tall_and_large(int width, int height, bool expected) =>
        Assert.Equal(expected, PanoramaImage.IsEquirectangular(width, height));

    private static byte[] Png(int width, int height)
    {
        var b = new byte[33];
        new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }.CopyTo(b, 0);
        BinaryPrimitives.WriteInt32BigEndian(b.AsSpan(8), 13);
        "IHDR"u8.CopyTo(b.AsSpan(12));
        BinaryPrimitives.WriteInt32BigEndian(b.AsSpan(16), width);
        BinaryPrimitives.WriteInt32BigEndian(b.AsSpan(20), height);
        return b;
    }

    private static byte[] Jpeg(int width, int height, byte startOfFrame = 0xC0)
    {
        var s = new List<byte> { 0xFF, 0xD8 };
        // APP0 (JFIF), then an APP1 whose payload holds 0xFF bytes that must be skipped by length, then a table.
        s.AddRange([0xFF, 0xE0, 0x00, 0x10, .. "JFIF\0"u8.ToArray(), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
        s.AddRange([0xFF, 0xE1, 0x00, 0x08, 0xFF, 0xC0, 0xFF, 0xD9, 0x00, 0x00]);
        s.AddRange([0xFF, 0xC4, 0x00, 0x04, 0x00, 0x00]);
        s.AddRange([0xFF, startOfFrame, 0x00, 0x11, 0x08, (byte)(height >> 8), (byte)height, (byte)(width >> 8), (byte)width, 0x03]);
        s.AddRange(new byte[15]);
        s.AddRange([0xFF, 0xD9]);
        return [.. s];
    }

    private static byte[] Webp(string chunk, Action<byte[]> fill)
    {
        var b = new byte[40];
        "RIFF"u8.CopyTo(b);
        "WEBP"u8.CopyTo(b.AsSpan(8));
        Encoding.ASCII.GetBytes(chunk).CopyTo(b, 12);
        fill(b);
        return b;
    }

    private static (bool Ok, int W, int H) Read(byte[] bytes)
    {
        using var ms = new MemoryStream(bytes);
        var ok = PanoramaImage.TryReadSize(ms, out var w, out var h);
        return (ok, w, h);
    }

    [Fact]
    public void Png_size_comes_from_the_header() => Assert.Equal((true, 4096, 2048), Read(Png(4096, 2048)));

    [Theory]
    [InlineData(0xC0)] // baseline
    [InlineData(0xC2)] // progressive
    public void Jpeg_size_comes_from_the_start_of_frame_after_skipping_other_segments(byte sof) =>
        Assert.Equal((true, 6000, 3000), Read(Jpeg(6000, 3000, sof)));

    [Fact]
    public void Webp_size_is_read_from_each_kind_of_header()
    {
        var vp8x = Webp("VP8X", b =>
        {
            var w = 8192 - 1; var h = 4096 - 1;
            b[24] = (byte)w; b[25] = (byte)(w >> 8); b[26] = (byte)(w >> 16);
            b[27] = (byte)h; b[28] = (byte)(h >> 8); b[29] = (byte)(h >> 16);
        });
        var vp8l = Webp("VP8L", b =>
            BinaryPrimitives.WriteUInt32LittleEndian(b.AsSpan(21), (uint)(4096 - 1) | (uint)(2048 - 1) << 14));
        var vp8 = Webp("VP8 ", b =>
        {
            BinaryPrimitives.WriteUInt16LittleEndian(b.AsSpan(26), 4096);
            BinaryPrimitives.WriteUInt16LittleEndian(b.AsSpan(28), 2048);
        });

        Assert.Equal((true, 8192, 4096), Read(vp8x));
        Assert.Equal((true, 4096, 2048), Read(vp8l));
        Assert.Equal((true, 4096, 2048), Read(vp8));
    }

    [Fact]
    public void Something_that_is_not_a_picture_is_not_read()
    {
        Assert.False(Read(Encoding.ASCII.GetBytes("this is not a picture, just some text here")).Ok);
        Assert.False(Read([0xFF, 0xD8, 0xFF]).Ok);
    }

    [Fact]
    public void A_file_is_judged_by_its_header()
    {
        var pano = Path.GetTempFileName();
        var flat = Path.GetTempFileName();
        try
        {
            File.WriteAllBytes(pano, Jpeg(4096, 2048));
            File.WriteAllBytes(flat, Png(1920, 1080));
            Assert.True(PanoramaImage.IsEquirectangularFile(pano));
            Assert.False(PanoramaImage.IsEquirectangularFile(flat));
            Assert.False(PanoramaImage.IsEquirectangularFile(Path.Combine(Path.GetTempPath(), "no-such-picture.jpg")));
        }
        finally
        {
            File.Delete(pano);
            File.Delete(flat);
        }
    }

    [Fact]
    public void The_3D_job_lists_which_backdrops_are_360_pictures()
    {
        var plan = new ProceduralDialoguePlan(false, null, null, [], Panoramas: [null, "C:/work/in/panorama-1.jpg"]);
        var palette = ProceduralEventPalette.Resolve("FunnyComedy", ProceduralSceneTheme.ComedyStage3D);
        var req = new ProceduralVideoRequest { Title = "Place", Theme = ProceduralSceneTheme.ComedyStage3D };

        var json = ProceduralRenderJobWriter.SerializeJobJson(720, 1280, 24, 10, 240, 1, ProceduralSceneTheme.ComedyStage3D, req, palette, plan, null, 2);
        using var doc = JsonDocument.Parse(json);
        var panoramas = doc.RootElement.GetProperty("panoramaPaths");

        Assert.Equal(JsonValueKind.Null, panoramas[0].ValueKind);
        Assert.Equal("C:/work/in/panorama-1.jpg", panoramas[1].GetString());
    }
}
