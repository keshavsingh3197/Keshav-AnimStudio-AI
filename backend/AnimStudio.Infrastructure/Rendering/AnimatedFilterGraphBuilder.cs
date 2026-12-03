using System.Globalization;
using System.Text;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Builds verified FFmpeg filtergraphs for Video-to-Animated and Image-to-Animated conversion models.
/// </summary>
internal static class AnimatedFilterGraphBuilder
{
    public static int ResolveShortSide(string? resolution) => resolution?.Trim().ToLowerInvariant() switch
    {
        "480p" => 480,
        "1080p" => 1080,
        _ => 720,
    };

    public static (int Width, int Height) ResolveCanvas(string? format, string? resolution = "720p")
    {
        var shortSide = ResolveShortSide(resolution);
        return format?.Trim().ToLowerInvariant() switch
        {
            "vertical" => (shortSide, MakeEven((int)Math.Round(shortSide * 16d / 9d))),
            "square" => (shortSide, shortSide),
            _ => (MakeEven((int)Math.Round(shortSide * 16d / 9d)), shortSide),
        };
    }

    public static string BuildVideoFilterGraph(string modelId, string resolution, double intensity)
    {
        var shortSide = ResolveShortSide(resolution);
        var s = Math.Clamp(intensity, 0.1, 1.0);
        var scale = $"scale='if(gte(iw,ih),-2,{shortSide})':'if(gte(iw,ih),{shortSide},-2)',setsar=1,fps=24";

        return modelId.Trim().ToLowerInvariant() switch
        {
            "ffmpeg-3d-cartoon" => Build3DCartoonGraph($"[0:v]{scale}", s),
            "ffmpeg-comic-ink" => BuildComicInkGraph($"[0:v]{scale}", s),
            "ffmpeg-devotional-glow" => BuildDevotionalGlowGraph($"[0:v]{scale}", s),
            _ => BuildCelAnimeGraph($"[0:v]{scale}", s), // ffmpeg-cel-anime, ffmpeg-qsv-anime
        };
    }

    public static string BuildImageFilterGraph(
        string modelId,
        string motion,
        double intensity,
        int width,
        int height,
        int fps,
        int durationSeconds)
    {
        var s = Math.Clamp(intensity, 0.05, 1.0);
        var secs = Math.Clamp(durationSeconds, 2, 20);
        var frames = Math.Max(24, secs * fps);
        var upW = MakeEven(width * 2);
        var upH = MakeEven(height * 2);

        var prepPrefix = $"[0:v]scale={upW}:{upH}:force_original_aspect_ratio=increase,crop={upW}:{upH},setsar=1";
        var styledLabel = "[styled]";
        var styleGraph = modelId.Trim().ToLowerInvariant() switch
        {
            "ffmpeg-comic-motion" => BuildComicInkGraph(prepPrefix, Math.Max(0.45, s), styledLabel),
            "ffmpeg-devotional-motion" => BuildDevotionalGlowGraph(prepPrefix, Math.Max(0.45, s), styledLabel),
            _ => BuildCelAnimeGraph(prepPrefix, Math.Max(0.45, s), styledLabel), // ffmpeg-anime-motion, ffmpeg-qsv-motion
        };

        var zp = BuildZoomPanExpression(motion, s, width, height, fps, frames);
        return $"{styleGraph};{styledLabel}{zp},format=yuv420p[v]";
    }

    public static string BuildKeyframeMorphFilterGraph(
        int inputCount,
        int width,
        int height,
        int fps,
        double totalDurationSeconds,
        double intensity)
    {
        if (inputCount < 2)
            throw new ArgumentOutOfRangeException(nameof(inputCount), "Need at least 2 keyframes to morph.");

        var s = Math.Clamp(intensity, 0.08, 0.45);
        var totalSecs = Math.Clamp(totalDurationSeconds, 3.0, 24.0);
        var fadeSecs = Math.Min(0.65, totalSecs / (inputCount * 3.0));
        var segSecs = (totalSecs + fadeSecs * (inputCount - 1)) / inputCount;
        var segFrames = Math.Max(30, (int)Math.Ceiling(segSecs * fps));
        var upW = MakeEven(width * 2);
        var upH = MakeEven(height * 2);

        string[] motions = ["zoom-in", "pan-right", "zoom-out", "pan-left", "breathe"];
        var sb = new StringBuilder();

        for (var i = 0; i < inputCount; i++)
        {
            var motion = motions[i % motions.Length];
            var zp = BuildZoomPanExpression(motion, s, width, height, fps, segFrames);
            if (i > 0) sb.Append(';');
            sb.Append(FormattableString.Invariant(
                $"[{i}:v]scale={upW}:{upH}:force_original_aspect_ratio=increase,crop={upW}:{upH},setsar=1,{zp},eq=saturation=1.12:contrast=1.05,format=yuv420p[v{i}]"));
        }

        var prev = "[v0]";
        for (var i = 1; i < inputCount; i++)
        {
            var offset = Math.Max(0.5, i * (segSecs - fadeSecs));
            var outLabel = i == inputCount - 1 ? "[v]" : $"[xf{i}]";
            var transition = (i % 2 == 1) ? "smoothleft" : "dissolve";
            sb.Append(FormattableString.Invariant(
                $";{prev}[v{i}]xfade=transition={transition}:duration={fadeSecs:0.00}:offset={offset:0.00}{outLabel}"));
            prev = outLabel;
        }

        return sb.ToString();
    }

    private static string BuildCelAnimeGraph(string inputChain, double intensity, string outLabel = "[v]")
    {
        var luma = Math.Round(3.0 + intensity * 4.5, 1);
        var chroma = Math.Round(2.5 + intensity * 3.5, 1);
        var sat = Math.Round(1.22 + intensity * 0.35, 2);
        var con = Math.Round(1.08 + intensity * 0.14, 2);
        var inkOpacity = Math.Round(0.26 + intensity * 0.38, 2);
        var finalFormat = outLabel == "[v]" ? ",format=yuv420p" : ",format=rgb24";

        return string.Format(
            CultureInfo.InvariantCulture,
            "{0},hqdn3d={1:0.0}:{2:0.0}:{1:0.0}:{2:0.0},eq=saturation={3:0.00}:contrast={4:0.00}:brightness=0.02,format=rgb24,split[b][e];[e]edgedetect=low=0.07:high=0.20,negate,format=rgb24[ink];[b][ink]blend=all_mode=multiply:all_opacity={5:0.00},unsharp=3:3:0.75{6}{7}",
            inputChain, luma, chroma, sat, con, inkOpacity, finalFormat, outLabel);
    }

    private static string Build3DCartoonGraph(string inputChain, double intensity, string outLabel = "[v]")
    {
        var luma = Math.Round(5.0 + intensity * 5.0, 1);
        var chroma = Math.Round(4.0 + intensity * 4.0, 1);
        var sat = Math.Round(1.18 + intensity * 0.30, 2);
        var con = Math.Round(1.10 + intensity * 0.15, 2);
        var glowOpacity = Math.Round(0.14 + intensity * 0.22, 2);
        var finalFormat = outLabel == "[v]" ? ",format=yuv420p" : ",format=rgb24";

        return string.Format(
            CultureInfo.InvariantCulture,
            "{0},hqdn3d={1:0.0}:{2:0.0}:{1:0.0}:{2:0.0},eq=saturation={3:0.00}:contrast={4:0.00}:gamma=1.05,format=rgb24,split[base][glow];[glow]gblur=sigma=8[blur];[base][blur]blend=all_mode=screen:all_opacity={5:0.00},unsharp=5:5:0.85{6}{7}",
            inputChain, luma, chroma, sat, con, glowOpacity, finalFormat, outLabel);
    }

    private static string BuildComicInkGraph(string inputChain, double intensity, string outLabel = "[v]")
    {
        var luma = Math.Round(3.0 + intensity * 3.0, 1);
        var sat = Math.Round(1.30 + intensity * 0.42, 2);
        var con = Math.Round(1.16 + intensity * 0.22, 2);
        var inkOpacity = Math.Round(0.45 + intensity * 0.38, 2);
        var finalFormat = outLabel == "[v]" ? ",format=yuv420p" : ",format=rgb24";

        return string.Format(
            CultureInfo.InvariantCulture,
            "{0},hqdn3d={1:0.0}:{1:0.0}:4:4,eq=saturation={2:0.00}:contrast={3:0.00},format=rgb24,split[b][e];[e]edgedetect=low=0.05:high=0.14,negate,curves=all='0/0 0.45/0.02 0.75/1 1/1',format=rgb24[ink];[b][ink]blend=all_mode=multiply:all_opacity={4:0.00},unsharp=3:3:0.95{5}{6}",
            inputChain, luma, sat, con, inkOpacity, finalFormat, outLabel);
    }

    private static string BuildDevotionalGlowGraph(string inputChain, double intensity, string outLabel = "[v]")
    {
        var sat = Math.Round(1.24 + intensity * 0.28, 2);
        var con = Math.Round(1.08 + intensity * 0.14, 2);
        var glowOpacity = Math.Round(0.20 + intensity * 0.22, 2);
        var inkOpacity = Math.Round(0.22 + intensity * 0.24, 2);
        var finalFormat = outLabel == "[v]" ? ",format=yuv420p" : ",format=rgb24";

        return string.Format(
            CultureInfo.InvariantCulture,
            "{0},hqdn3d=4:3:5:4,colorbalance=rs=0.12:gs=0.05:bs=-0.08,eq=saturation={1:0.00}:contrast={2:0.00}:gamma=1.06,format=rgb24,split[b][e];[e]edgedetect=low=0.08:high=0.22,negate,format=rgb24[ink];[b][ink]blend=all_mode=multiply:all_opacity={3:0.00},split[cel][g];[g]gblur=sigma=12[gb];[cel][gb]blend=all_mode=screen:all_opacity={4:0.00},unsharp=3:3:0.65{5}{6}",
            inputChain, sat, con, inkOpacity, glowOpacity, finalFormat, outLabel);
    }

    private static string BuildZoomPanExpression(string? motion, double intensity, int width, int height, int fps, int frames)
    {
        var maxZoom = Math.Round(1.08 + Math.Clamp(intensity, 0.05, 0.45) * 0.65, 3);
        var step = Math.Round((maxZoom - 1.0) / Math.Max(1, frames - 1), 6);
        var normalizedMotion = motion?.Trim().ToLowerInvariant() ?? "zoom-in";

        string zExpr;
        string xExpr = "iw/2-(iw/zoom/2)";
        string yExpr = "ih/2-(ih/zoom/2)";

        switch (normalizedMotion)
        {
            case "zoom-out":
                zExpr = FormattableString.Invariant($"max(1.0,{maxZoom:0.000}-{step:0.000000}*on)");
                break;
            case "pan-left":
                zExpr = FormattableString.Invariant($"{maxZoom:0.000}");
                xExpr = FormattableString.Invariant($"(iw-iw/zoom)*(1-on/{Math.Max(1, frames - 1)})");
                break;
            case "pan-right":
                zExpr = FormattableString.Invariant($"{maxZoom:0.000}");
                xExpr = FormattableString.Invariant($"(iw-iw/zoom)*(on/{Math.Max(1, frames - 1)})");
                break;
            case "pan-up":
                zExpr = FormattableString.Invariant($"{maxZoom:0.000}");
                yExpr = FormattableString.Invariant($"(ih-ih/zoom)*(1-on/{Math.Max(1, frames - 1)})");
                break;
            case "pan-down":
                zExpr = FormattableString.Invariant($"{maxZoom:0.000}");
                yExpr = FormattableString.Invariant($"(ih-ih/zoom)*(on/{Math.Max(1, frames - 1)})");
                break;
            case "breathe":
                zExpr = FormattableString.Invariant($"1+{(maxZoom - 1.0):0.000}*sin(PI*on/{Math.Max(1, frames - 1)})");
                break;
            default:
                zExpr = FormattableString.Invariant($"min(zoom+{step:0.000000},{maxZoom:0.000})");
                break;
        }

        return FormattableString.Invariant($"zoompan=z='{zExpr}':x='{xExpr}':y='{yExpr}':d={frames}:s={width}x{height}:fps={fps}");
    }

    private static int MakeEven(int v) => Math.Max(2, v % 2 == 0 ? v : v + 1);
}
