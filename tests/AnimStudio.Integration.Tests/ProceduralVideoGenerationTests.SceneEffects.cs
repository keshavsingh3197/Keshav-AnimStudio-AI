using System.Diagnostics;
using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Subtitles;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace AnimStudio.Integration.Tests;

/// <summary>
/// Real renders with scene effects and a full twelve-person cast together: the unit tests cover each part, these make
/// sure the finished video actually carries them (the storm in the picture and the thunder in the sound, and every
/// character of the back rows on screen).
/// </summary>
public sealed partial class ProceduralVideoGenerationTests
{
    private const int ProbeWidth = 160;
    private const int ProbeHeight = 90;
    private const int ProbeFps = 12;

    private static readonly string[] Extras =
        ["Guddu", "Baba", "Meera", "Arjun", "Kavya", "Bhola", "Chhotu", "Radha", "Shera", "Munni"];

    private static string BigCastScript(bool storm, int extras)
    {
        var lines = new List<string>
        {
            "[SCENE]: village square | night | tense" + (storm ? " | FX: storm" : string.Empty),
            "[CAST]: Rudra | warrior | dark kurta",
            "[CAST]: Kalsen | king | red robe",
        };
        lines.AddRange(Extras.Take(extras).Select(n => $"[CAST]: {n} | villager | plain clothes"));
        lines.Add("[Rudra]: (angry) Sab log peeche raho.");
        lines.Add("[Kalsen]: (proud) Yeh gaon ab mera hai.");
        lines.Add("[Rudra]: (determined) Kabhi nahi.");
        lines.Add("[Kalsen]: (smug) Dekhte hain.");
        return string.Join('\n', lines);
    }

    private ProceduralVideoGeneratorService CpuService(InMemoryObjectStore store) => new(
        Options.Create(new FfmpegOptions { FfmpegPath = FfmpegLocator.FfmpegPath, FfprobePath = FfmpegLocator.FfprobePath }),
        new FfmpegCapabilities { IsAvailable = true, HasLibass = true, HasLibx264 = true, HasAac = true, Major = FfmpegLocator.MajorVersion },
        new Workspaces(_root, store),
        new AssSubtitleWriter(),
        store,
        new InMemoryRenderJobRepo(),
        new InMemoryProjectRepo(),
        TimeProvider.System,
        NullLogger<ProceduralVideoGeneratorService>.Instance);

    private async Task<string> RenderBigCastAsync(string name, bool storm, int extras)
    {
        var store = new InMemoryObjectStore();
        var result = await CpuService(store).GenerateAsync(string.Empty, new ProceduralVideoRequest
        {
            Title = "Gaon Ki Raat",
            Script = BigCastScript(storm, extras),
            Theme = ProceduralSceneTheme.ComedyStage3D,
            RenderEngine = ProceduralRenderEngine.CpuFast,
            EnableCharacterDialogue = true,
            Format = "landscape",
            Resolution = "720p",
            DurationSeconds = 8,
            Fps = 24,
            SaveAsRenderJob = false,
            ReturnInlineBytes = true
        }, CancellationToken.None);

        Assert.NotNull(result.InlineMp4Bytes);
        var path = Path.Combine(_root, name + ".mp4");
        await File.WriteAllBytesAsync(path, result.InlineMp4Bytes!);
        return path;
    }

    [FfmpegFact]
    public async Task Storm_and_twelve_person_cast_render_together_in_picture_and_sound()
    {
        var stormy = await RenderBigCastAsync("storm-12", storm: true, extras: 10);
        var calm = await RenderBigCastAsync("calm-12", storm: false, extras: 10);
        var calmSeven = await RenderBigCastAsync("calm-7", storm: false, extras: 5);

        Assert.Equal("h264,1280,720", FfmpegLocator.Probe(
            $"-v error -select_streams v:0 -show_entries stream=codec_name,width,height -of csv=p=0 \"{stormy}\""));

        var stormFrames = GrayFrames(stormy);
        var calmFrames = GrayFrames(calm);
        var sevenFrames = GrayFrames(calmSeven);
        Assert.True(stormFrames.Count >= ProbeFps * 7, $"only {stormFrames.Count} frames decoded");

        // The storm's first lightning strikes 0.9 s into its scene: the picture flashes far brighter than just before.
        var beforeFlash = Mean(stormFrames, 0.40, 0.75);
        var flash = Enumerable.Range(Frame(0.85), Frame(1.10) - Frame(0.85) + 1).Max(i => MeanLuma(stormFrames[i]));
        Assert.True(flash > beforeFlash + 25, $"no lightning flash: {flash:F1} vs {beforeFlash:F1} before it");

        // Between flashes the rain's grade and streaks change the picture against the calm render of the same script.
        var rainChange = Difference(stormFrames, calmFrames, 3.4, 3.8);
        Assert.True(rainChange > 3, $"the storm frames look the same as the calm ones: {rainChange:F2}");

        // Thunder follows the flash in the sound: louder than the calm render over the same seconds.
        var stormSound = Rms(Pcm(stormy), 1.2, 3.0);
        var calmSound = Rms(Pcm(calm), 1.2, 3.0);
        Assert.True(stormSound > calmSound * 1.3 + 50, $"no thunder: rms {stormSound:F0} vs calm {calmSound:F0}");

        // Twelve people: the five extras past the first seven stand in the far row, so the pictures differ there.
        var farRow = Difference(calmFrames, sevenFrames, 4.0, 6.0);
        Assert.True(farRow > 0.5, $"the far back row did not appear with twelve people: {farRow:F2}");
    }

    private static int Frame(double seconds) => (int)Math.Round(seconds * ProbeFps);

    private static double MeanLuma(byte[] frame)
    {
        long sum = 0;
        foreach (var b in frame) sum += b;
        return sum / (double)frame.Length;
    }

    private static double Mean(IReadOnlyList<byte[]> frames, double from, double to) =>
        Enumerable.Range(Frame(from), Frame(to) - Frame(from) + 1).Average(i => MeanLuma(frames[i]));

    /// <summary>Mean absolute grey-level difference between two renders over a stretch of time.</summary>
    private static double Difference(IReadOnlyList<byte[]> a, IReadOnlyList<byte[]> b, double from, double to) =>
        Enumerable.Range(Frame(from), Frame(to) - Frame(from) + 1).Average(i =>
        {
            long sum = 0;
            for (var p = 0; p < a[i].Length; p++) sum += Math.Abs(a[i][p] - b[i][p]);
            return sum / (double)a[i].Length;
        });

    /// <summary>Decodes the video as small grey frames at a fixed rate.</summary>
    private static List<byte[]> GrayFrames(string path)
    {
        var bytes = RunFfmpeg($"-v error -i \"{path}\" -vf fps={ProbeFps},scale={ProbeWidth}:{ProbeHeight},format=gray -f rawvideo -");
        var size = ProbeWidth * ProbeHeight;
        var frames = new List<byte[]>(bytes.Length / size);
        for (var at = 0; at + size <= bytes.Length; at += size) frames.Add(bytes.AsSpan(at, size).ToArray());
        return frames;
    }

    /// <summary>The soundtrack as mono 16-bit samples at 8 kHz.</summary>
    private static short[] Pcm(string path)
    {
        var bytes = RunFfmpeg($"-v error -i \"{path}\" -vn -ac 1 -ar 8000 -f s16le -");
        var samples = new short[bytes.Length / 2];
        Buffer.BlockCopy(bytes, 0, samples, 0, samples.Length * 2);
        return samples;
    }

    private static double Rms(short[] samples, double from, double to)
    {
        var start = Math.Min(samples.Length, (int)(from * 8000));
        var end = Math.Min(samples.Length, (int)(to * 8000));
        if (end <= start) return 0;
        double sum = 0;
        for (var i = start; i < end; i++) sum += samples[i] * (double)samples[i];
        return Math.Sqrt(sum / (end - start));
    }

    private static byte[] RunFfmpeg(string arguments)
    {
        using var process = Process.Start(new ProcessStartInfo(FfmpegLocator.FfmpegPath)
        {
            Arguments = arguments,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false
        })!;
        using var output = new MemoryStream();
        var errors = process.StandardError.ReadToEndAsync();
        process.StandardOutput.BaseStream.CopyTo(output);
        process.WaitForExit(60_000);
        Assert.True(process.ExitCode == 0, "ffmpeg failed: " + errors.Result);
        return output.ToArray();
    }
}
