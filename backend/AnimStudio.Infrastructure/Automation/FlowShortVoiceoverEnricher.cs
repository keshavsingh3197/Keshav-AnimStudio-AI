using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Rendering;
using AnimStudio.Domain.Scenes;
using AnimStudio.Infrastructure.Ai;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Subtitles;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

public sealed record ShortVoiceoverRequest(
    IReadOnlyList<string> SourceVideoPaths,
    string OutputMp4Path,
    string SpokenScript,
    string Language = "hi",
    string VoiceId = "Orus",
    string? StyleInstruction = null,
    ProceduralSceneTheme BgmTheme = ProceduralSceneTheme.VedicTempleSunrise3D,
    string? OpeningSfxPath = null,
    int TargetWidth = 1080,
    int TargetHeight = 1920,
    string UserId = "system-voiceover",
    string? TopBannerTitle = null,
    string? TopBannerSubtitle = null);

public sealed record SwapVisualsRequest(
    IReadOnlyList<string> SourceVideoPaths,
    string ExistingAudioSourceVideoPath,
    string OutputMp4Path,
    string SpokenScript,
    string Language = "hi",
    int TargetWidth = 1080,
    int TargetHeight = 1920,
    string? TopBannerTitle = null,
    string? TopBannerSubtitle = null);

public sealed record ShortVoiceoverResult(
    string OutputMp4Path,
    double DurationSeconds,
    double SpeechDurationSeconds,
    string ProviderId,
    string VoiceId,
    string BgmSource,
    long OutputSizeBytes);

public sealed record TimedCaptionSegment(
    string Text,
    double StartSeconds,
    double EndSeconds);

/// <summary>
/// Enriches silent or visual-only Short/Video clips (e.g. Google Flow renders) with studio-grade
/// Gemini TTS human narration, ducked theme-matched BGM via <see cref="ProceduralBgmCacheService"/>,
/// opening studio SFX, seamless visual looping/stitching, and synchronized ASS captions.
/// </summary>
public sealed class FlowShortVoiceoverEnricher(
    IAiExecutor ai,
    IAiProviderRegistry aiRegistry,
    ISubtitleWriter subtitleWriter,
    ProceduralBgmCacheService bgmCache,
    IOptions<FfmpegOptions> ffmpegOptions,
    ILogger<FlowShortVoiceoverEnricher> logger,
    IGoogleModelCatalog? googleCatalog = null)
{
    private const int OutputFps = 30;
    private const double LeadInSeconds = 0.45;
    private const double OutroBreathSeconds = 0.90;

    public async Task<ShortVoiceoverResult> EnrichAsync(
        ShortVoiceoverRequest request,
        CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (request.SourceVideoPaths.Count == 0)
            throw new ArgumentException("At least one source video path is required.", nameof(request));

        foreach (var path in request.SourceVideoPaths)
        {
            if (!File.Exists(path))
                throw new FileNotFoundException($"Source clip not found: {path}", path);
        }

        var spokenText = NormalizeSpokenScript(request.SpokenScript, request.Language);
        if (string.IsNullOrWhiteSpace(spokenText))
            throw new ArgumentException("Spoken script cannot be empty.", nameof(request));

        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-voiceover-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);

        try
        {
            var (speechPath, speechSeconds, actualProviderId, voiceId) = await SynthesizeSpeechToFileAsync(
                workDir, spokenText, request.Language, request.VoiceId, request.StyleInstruction, request.UserId, ct)
                .ConfigureAwait(false);

            var totalClipDur = 0.0;
            foreach (var clip in request.SourceVideoPaths)
            {
                totalClipDur += Math.Max(1.0, await ProbeDurationSecondsAsync(clip, ct).ConfigureAwait(false));
            }

            var targetDuration = Math.Max(totalClipDur, LeadInSeconds + speechSeconds + OutroBreathSeconds);

            var captions = BuildTimedCaptions(
                spokenText,
                request.Language,
                LeadInSeconds,
                LeadInSeconds + speechSeconds);
            var assPath = Path.Combine(workDir, "captions.ass");
            var assContent = WriteAssFile(
                captions,
                request.TargetWidth,
                request.TargetHeight,
                targetDuration,
                request.TopBannerTitle,
                request.TopBannerSubtitle);
            await File.WriteAllTextAsync(assPath, assContent, new UTF8Encoding(false), ct).ConfigureAwait(false);

            var (bgmWavPath, bgmSource) = await bgmCache.EnsurePresetWavAsync(request.BgmTheme, ct: ct).ConfigureAwait(false);
            var sfxPath = !string.IsNullOrWhiteSpace(request.OpeningSfxPath) && File.Exists(request.OpeningSfxPath)
                ? request.OpeningSfxPath
                : null;

            var mergedVideoPath = Path.Combine(workDir, "visual_track.mp4");
            await PrepareLoopedVisualTrackAsync(
                request.SourceVideoPaths,
                mergedVideoPath,
                request.TargetWidth,
                request.TargetHeight,
                targetDuration,
                ct).ConfigureAwait(false);

            var finalOutDir = Path.GetDirectoryName(Path.GetFullPath(request.OutputMp4Path));
            if (!string.IsNullOrWhiteSpace(finalOutDir))
                Directory.CreateDirectory(finalOutDir);

            await RenderVoicedCompositeAsync(
                mergedVideoPath,
                speechPath,
                bgmWavPath,
                sfxPath,
                assPath,
                request.OutputMp4Path,
                targetDuration,
                workDir,
                ct).ConfigureAwait(false);

            var finalDuration = await ProbeDurationSecondsAsync(request.OutputMp4Path, ct).ConfigureAwait(false);
            var finalBytes = new FileInfo(request.OutputMp4Path).Length;

            logger.LogInformation(
                "Enriched {OutPath} with Gemini speech ({Provider}/{Voice}, {SpeechSec:0.0}s) + BGM ({Bgm}) + subtitles ({Duration:0.0}s, {Bytes} bytes).",
                request.OutputMp4Path, actualProviderId, voiceId, speechSeconds, bgmSource, finalDuration, finalBytes);

            return new ShortVoiceoverResult(
                OutputMp4Path: request.OutputMp4Path,
                DurationSeconds: finalDuration > 0 ? finalDuration : targetDuration,
                SpeechDurationSeconds: speechSeconds,
                ProviderId: actualProviderId,
                VoiceId: voiceId,
                BgmSource: bgmSource,
                OutputSizeBytes: finalBytes);
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    /// <summary>
    /// Swaps ONLY the background clip template visuals while preserving the exact narration + BGM audio stream
    /// from an already rendered post video — zero extra TTS synthesis calls, fast re-render with synced ASS captions.
    /// Returns <c>null</c> if the existing video has no usable audio stream so callers can fall back to full TTS.
    /// </summary>
    public async Task<ShortVoiceoverResult?> SwapVisualsKeepingAudioAsync(
        SwapVisualsRequest request,
        CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (request.SourceVideoPaths.Count == 0 || !File.Exists(request.ExistingAudioSourceVideoPath))
            return null;

        foreach (var path in request.SourceVideoPaths)
        {
            if (!File.Exists(path))
                throw new FileNotFoundException($"Source clip not found: {path}", path);
        }

        if (!await HasAudioStreamAsync(request.ExistingAudioSourceVideoPath, ct).ConfigureAwait(false))
            return null;

        var existingDuration = await ProbeDurationSecondsAsync(request.ExistingAudioSourceVideoPath, ct).ConfigureAwait(false);
        if (existingDuration < 1.0)
            return null;

        var spokenText = NormalizeSpokenScript(request.SpokenScript, request.Language);
        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-swapvis-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);

        try
        {
            var mergedVideoPath = Path.Combine(workDir, "visual_track.mp4");
            await PrepareLoopedVisualTrackAsync(
                request.SourceVideoPaths,
                mergedVideoPath,
                request.TargetWidth,
                request.TargetHeight,
                existingDuration,
                ct).ConfigureAwait(false);

            var speechEnd = Math.Max(LeadInSeconds + 1.0, existingDuration - OutroBreathSeconds);
            var captions = string.IsNullOrWhiteSpace(spokenText)
                ? []
                : BuildTimedCaptions(spokenText, request.Language, LeadInSeconds, speechEnd);
            var assPath = Path.Combine(workDir, "captions.ass");
            var assContent = WriteAssFile(
                captions,
                request.TargetWidth,
                request.TargetHeight,
                existingDuration,
                request.TopBannerTitle,
                request.TopBannerSubtitle);
            await File.WriteAllTextAsync(assPath, assContent, new UTF8Encoding(false), ct).ConfigureAwait(false);

            var finalOutDir = Path.GetDirectoryName(Path.GetFullPath(request.OutputMp4Path));
            if (!string.IsNullOrWhiteSpace(finalOutDir))
                Directory.CreateDirectory(finalOutDir);

            var ffmpegExe = ResolveFfmpegExe();
            var durStr = existingDuration.ToString("0.###", CultureInfo.InvariantCulture);
            var assFileName = Path.GetFileName(assPath);
            await RunProcessAsync(
                ffmpegExe,
                [
                    "-hide_banner", "-nostdin", "-y",
                    "-i", mergedVideoPath,
                    "-i", request.ExistingAudioSourceVideoPath,
                    "-filter_complex", $"[0:v]ass={assFileName}[vout]",
                    "-map", "[vout]",
                    "-map", "1:a:0",
                    "-t", durStr,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-movflags", "+faststart",
                    request.OutputMp4Path
                ],
                workDir,
                ct).ConfigureAwait(false);

            var finalDuration = await ProbeDurationSecondsAsync(request.OutputMp4Path, ct).ConfigureAwait(false);
            var finalBytes = new FileInfo(request.OutputMp4Path).Length;

            logger.LogInformation(
                "Swapped clip template visuals into {OutPath} preserving existing audio ({Duration:0.0}s, {Bytes} bytes).",
                request.OutputMp4Path, finalDuration, finalBytes);

            return new ShortVoiceoverResult(
                OutputMp4Path: request.OutputMp4Path,
                DurationSeconds: finalDuration > 0 ? finalDuration : existingDuration,
                SpeechDurationSeconds: Math.Max(0.5, speechEnd - LeadInSeconds),
                ProviderId: "reused-audio",
                VoiceId: "Audio Preserved",
                BgmSource: "preserved",
                OutputSizeBytes: finalBytes);
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    private async Task<bool> HasAudioStreamAsync(string filePath, CancellationToken ct)
    {
        var ffprobe = ResolveFfprobeExe();
        var psi = new ProcessStartInfo
        {
            FileName = ffprobe,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var arg in new[] { "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_type", "-of", "default=noprint_wrappers=1:nokey=1", filePath })
            psi.ArgumentList.Add(arg);

        try
        {
            using var proc = new Process { StartInfo = psi };
            if (!proc.Start()) return false;
            var stdout = await proc.StandardOutput.ReadToEndAsync(ct).ConfigureAwait(false);
            await proc.WaitForExitAsync(ct).ConfigureAwait(false);
            return stdout.Trim().Equals("audio", StringComparison.OrdinalIgnoreCase);
        }
        catch
        {
            return false;
        }
    }

    internal async Task<(string SpeechPath, double SpeechSeconds, string ProviderId, string VoiceId)> SynthesizeSpeechToFileAsync(
        string workDir,
        string spokenText,
        string language,
        string voiceId,
        string? styleInstruction,
        string userId,
        CancellationToken ct)
    {
        var providerId = ResolveGeminiSpeechProviderId();
        var modelOverride = ResolvePreferredGeminiTtsModel(providerId);
        var resolvedVoice = string.IsNullOrWhiteSpace(voiceId)
            ? (string.Equals(language, "en", StringComparison.OrdinalIgnoreCase) ? "Charon" : "Orus")
            : voiceId.Trim();

        var speechOutcome = await SynthesizeGeminiSpeechAsync(
            spokenText, resolvedVoice, modelOverride, providerId, language, styleInstruction, userId, ct)
            .ConfigureAwait(false);

        if (!speechOutcome.IsSuccess || speechOutcome.Value is not { Content.Length: > 0 } speech)
        {
            throw new InvalidOperationException(
                $"Gemini speech synthesis failed ({speechOutcome.ErrorCode ?? "unknown"}): {speechOutcome.Message ?? "no audio returned"}");
        }

        var speechExt = speech.MimeType.Contains("wav", StringComparison.OrdinalIgnoreCase) ? ".wav"
            : speech.MimeType.Contains("mpeg", StringComparison.OrdinalIgnoreCase) || speech.MimeType.Contains("mp3", StringComparison.OrdinalIgnoreCase) ? ".mp3"
            : ".wav";
        var speechPath = Path.Combine(workDir, $"speech{speechExt}");
        await File.WriteAllBytesAsync(speechPath, speech.Content, ct).ConfigureAwait(false);

        var probedSpeechDur = await ProbeDurationSecondsAsync(speechPath, ct).ConfigureAwait(false);
        var speechSeconds = speech.DurationSeconds > 0.4
            ? speech.DurationSeconds.Value
            : (probedSpeechDur > 0.4 ? probedSpeechDur : Math.Max(6.0, spokenText.Length / 13.0));

        return (speechPath, speechSeconds, speech.Provenance.ProviderId, resolvedVoice);
    }

    internal Task<double> ProbeMediaDurationAsync(string filePath, CancellationToken ct) =>
        ProbeDurationSecondsAsync(filePath, ct);

    internal string GetFfmpegExe() => ResolveFfmpegExe();

    internal Task RunFfmpegAsync(IReadOnlyList<string> arguments, string workingDir, CancellationToken ct) =>
        RunProcessAsync(ResolveFfmpegExe(), arguments, workingDir, ct);

    private string? ResolveGeminiSpeechProviderId()
    {
        var chain = aiRegistry.SpeechChain();
        var gemini = chain.FirstOrDefault(p => p.Id.Value.Contains("gemini", StringComparison.OrdinalIgnoreCase));
        return gemini?.Id.Value ?? chain.FirstOrDefault()?.Id.Value;
    }

    private static string? ResolvePreferredGeminiTtsModel(string? providerId) =>
        string.IsNullOrWhiteSpace(providerId) || !providerId.Contains("gemini", StringComparison.OrdinalIgnoreCase)
            ? null
            : null;

    private async Task<AiOutcome<AiSpeechResult>> SynthesizeGeminiSpeechAsync(
        string text,
        string voiceId,
        string? model,
        string? providerId,
        string language,
        string? style,
        string userId,
        CancellationToken ct)
    {
        var request = new AiSpeechRequest
        {
            Text = text,
            VoiceId = voiceId,
            Rate = 1.0,
            LanguageCode = string.Equals(language, "en", StringComparison.OrdinalIgnoreCase) ? "en" : "hi",
            Style = style ?? (string.Equals(language, "en", StringComparison.OrdinalIgnoreCase)
                ? "Crisp, engaging, natural YouTube Shorts documentary narrator"
                : "Warm, devotional, crystal-clear Hindi storytelling narration with calm confidence"),
            ProviderId = providerId,
            Model = model,
            BypassCache = false
        };

        var outcome = await ai.SpeechAsync(request, new AiCallContext(null, userId), ct).ConfigureAwait(false);
        if (!outcome.IsSuccess
            && providerId is not null && providerId.Contains("gemini", StringComparison.OrdinalIgnoreCase))
        {
            string? alternateModel = null;
            if (googleCatalog is not null)
            {
                var candidates = await googleCatalog
                    .GetCandidateModelsAsync(GoogleModelCapability.Speech, preferredModel: null, ct: ct)
                    .ConfigureAwait(false);
                alternateModel = candidates.FirstOrDefault(c =>
                    !string.Equals(c, model, StringComparison.OrdinalIgnoreCase));
            }
            else if (!string.Equals(model, "gemini-3.8-flash-tts", StringComparison.OrdinalIgnoreCase))
            {
                alternateModel = "gemini-3.8-flash-tts";
            }

            if (!string.IsNullOrWhiteSpace(alternateModel))
            {
                outcome = await ai.SpeechAsync(
                    request with { Model = alternateModel },
                    new AiCallContext(null, userId),
                    ct).ConfigureAwait(false);
            }
        }

        if (!outcome.IsSuccess && providerId is not null)
        {
            // Retry walking default SpeechChain if pinned provider transiently failed.
            outcome = await ai.SpeechAsync(
                request with { ProviderId = null, Model = null },
                new AiCallContext(null, userId),
                ct).ConfigureAwait(false);
        }

        return outcome;
    }

    public static string NormalizeSpokenScript(string rawScript, string language)
    {
        var clean = Regex.Replace(rawScript ?? string.Empty, @"https?://\S+", " ", RegexOptions.IgnoreCase);
        // Strip [SCENE]: ... / [CAST]: ... / [MEME]: ... directive lines completely before narration.
        clean = Regex.Replace(clean, @"(?m)^\s*\[(?:SCENE|CAST|MEME)\]:[^\r\n]*$", " ", RegexOptions.IgnoreCase);
        // Strip speaker brackets and immediately following ASCII stage directions like "(waving, diya)"
        clean = Regex.Replace(clean, @"\[[^\]]+\]:?\s*(?:\([a-zA-Z0-9_,\s:\-]+\))?", " ");
        clean = Regex.Replace(clean, @"\s+", " ").Trim();
        if (clean.Length > 0 && clean[^1] is not ('.' or '।' or '?' or '!'))
            clean += string.Equals(language, "hi", StringComparison.OrdinalIgnoreCase) ? "।" : ".";
        return clean;
    }

    public static IReadOnlyList<TimedCaptionSegment> BuildTimedCaptions(
        string spokenText,
        string language,
        double startSeconds,
        double endSeconds)
    {
        var sentences = SplitIntoSentences(spokenText);
        if (sentences.Count == 0) return [];

        var totalSpan = Math.Max(1.0, endSeconds - startSeconds);
        var weights = sentences.Select(s => Math.Max(4, s.Count(char.IsLetterOrDigit))).ToArray();
        var weightSum = Math.Max(1, weights.Sum());

        var segments = new List<TimedCaptionSegment>(sentences.Count);
        var cursor = startSeconds;
        for (var i = 0; i < sentences.Count; i++)
        {
            var slice = i == sentences.Count - 1
                ? Math.Max(0.4, endSeconds - cursor)
                : Math.Max(0.8, totalSpan * (weights[i] / (double)weightSum));
            var segEnd = Math.Min(endSeconds, cursor + slice);
            segments.Add(new TimedCaptionSegment(sentences[i], cursor, segEnd));
            cursor = segEnd;
        }
        return segments;
    }

    public static IReadOnlyList<string> SplitIntoSentences(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        var rawParts = Regex.Split(text.Trim(), @"(?<=[।.!?])\s+")
            .Select(s => s.Trim())
            .Where(s => s.Length > 0)
            .ToList();

        var balanced = new List<string>();
        foreach (var part in rawParts)
        {
            if (part.Length <= 78)
            {
                balanced.Add(part);
                continue;
            }
            var commaParts = part.Split([',', '—', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (commaParts.Length > 1)
            {
                var acc = new StringBuilder();
                foreach (var cp in commaParts)
                {
                    if (acc.Length > 0 && acc.Length + cp.Length + 2 > 76)
                    {
                        balanced.Add(acc.ToString().Trim());
                        acc.Clear();
                    }
                    if (acc.Length > 0) acc.Append(", ");
                    acc.Append(cp);
                }
                if (acc.Length > 0) balanced.Add(acc.ToString().Trim());
            }
            else
            {
                balanced.Add(part);
            }
        }
        return balanced;
    }

    public string WriteAssFile(
        IReadOnlyList<TimedCaptionSegment> segments,
        int width,
        int height,
        double totalDurationSeconds,
        string? topBannerTitle = null,
        string? topBannerSubtitle = null)
    {
        var canvas = new Canvas(width, height, new FrameRate(OutputFps, 1));
        var lines = segments.Select((seg, idx) => new DialogueLine
        {
            Index = idx,
            SpeakerLabel = "Narrator",
            SpeakerCharacterId = "narrator",
            Text = seg.Text,
            RelativeStartFrame = Math.Max(0, (int)Math.Round(seg.StartSeconds * OutputFps)),
            RelativeEndFrame = Math.Max(
                Math.Max(1, (int)Math.Round(seg.StartSeconds * OutputFps) + 6),
                (int)Math.Round(Math.Min(totalDurationSeconds, seg.EndSeconds) * OutputFps))
        }).ToList();

        var totalFrames = Math.Max(1, (int)Math.Round(totalDurationSeconds * OutputFps));
        var isPortrait = height > width;
        var styles = new Dictionary<string, SubtitleStyle>(StringComparer.Ordinal)
        {
            ["narrator"] = new(
                Name: "ShortNarrator",
                ColorHex: "#FFFFFF",
                Bold: true,
                Alignment: 2,
                MarginV: isPortrait ? Math.Max(360, (int)Math.Round(height * 0.23)) : 64,
                FontScalePercent: 100,
                OutlineColorHex: "#090D16",
                BackColorHex: "#B80F172A",
                MarginL: isPortrait ? 60 : 80,
                MarginR: isPortrait ? 150 : 80,
                OpaqueBox: true,
                OutlineWidth: 3.4,
                ShadowDepth: 1.5)
        };

        if (!string.IsNullOrWhiteSpace(topBannerTitle))
        {
            styles["banner-title"] = new(
                Name: "ShortBannerTitle",
                ColorHex: "#FEF08A",
                Bold: true,
                Alignment: 8,
                MarginV: isPortrait ? Math.Max(130, (int)Math.Round(height * 0.072)) : 34,
                FontScalePercent: isPortrait ? 92 : 84,
                OutlineColorHex: "#450A0A",
                BackColorHex: "#D87C2D12",
                MarginL: isPortrait ? 44 : 80,
                MarginR: isPortrait ? 44 : 80,
                OpaqueBox: true,
                OutlineWidth: 3.0,
                ShadowDepth: 1.5);
            lines.Add(new DialogueLine
            {
                Index = lines.Count,
                SpeakerLabel = "BannerTitle",
                SpeakerCharacterId = "banner-title",
                Text = topBannerTitle.Trim(),
                RelativeStartFrame = 0,
                RelativeEndFrame = totalFrames
            });
        }

        if (!string.IsNullOrWhiteSpace(topBannerSubtitle))
        {
            styles["banner-sub"] = new(
                Name: "ShortBannerSub",
                ColorHex: "#FFFFFF",
                Bold: true,
                Alignment: 8,
                MarginV: isPortrait ? Math.Max(218, (int)Math.Round(height * 0.118)) : 96,
                FontScalePercent: isPortrait ? 72 : 68,
                OutlineColorHex: "#090D16",
                BackColorHex: "#C0111827",
                MarginL: isPortrait ? 50 : 90,
                MarginR: isPortrait ? 50 : 90,
                OpaqueBox: true,
                OutlineWidth: 2.2,
                ShadowDepth: 1.0);
            lines.Add(new DialogueLine
            {
                Index = lines.Count,
                SpeakerLabel = "BannerSub",
                SpeakerCharacterId = "banner-sub",
                Text = topBannerSubtitle.Trim(),
                RelativeStartFrame = 0,
                RelativeEndFrame = totalFrames
            });
        }

        return subtitleWriter.Write(new SubtitleRequest(
            canvas,
            lines,
            styles,
            AssSubtitleWriter.StockFontName,
            isPortrait ? 56 : 48));
    }

    public static string BuildAudioMixFilterGraph(bool hasSfx, double targetDurationSeconds, double fadeOutSeconds = 0.6)
    {
        var fadeStart = Math.Max(0.2, targetDurationSeconds - fadeOutSeconds).ToString("0.###", CultureInfo.InvariantCulture);
        var durStr = targetDurationSeconds.ToString("0.###", CultureInfo.InvariantCulture);
        var fadeStr = fadeOutSeconds.ToString("0.###", CultureInfo.InvariantCulture);

        // Input 0: visual video (muted/replaced cleanly by studio audio bed); Input 1: Gemini Speech WAV; Input 2: BGM WAV; Input 3 (opt): SFX WAV
        var sb = new StringBuilder();
        sb.Append($"[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=450|450,highpass=f=85,compand=attacks=0.02:decays=0.25:points=-80/-80|-30/-22|-10/-6|0/-2,loudnorm=I=-15:TP=-1.5:LRA=7,apad=whole_dur={durStr},asplit=2[voice_sc][voice_mix];");
        sb.Append($"[2:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.24,atrim=0:{durStr},asetpts=PTS-STARTPTS[bgm_trim];");
        if (hasSfx)
        {
            sb.Append($"[3:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.38,afade=t=out:st=1.4:d=0.6,apad=whole_dur={durStr}[sfx_pad];");
            sb.Append("[bgm_trim][sfx_pad]amix=inputs=2:duration=first:normalize=0[bed_raw];");
        }
        else
        {
            sb.Append("[bgm_trim]acopy[bed_raw];");
        }
        sb.Append("[bed_raw][voice_sc]sidechaincompress=threshold=0.03:ratio=4.5:attack=40:release=360:makeup=1[bed_ducked];");
        sb.Append($"[voice_mix][bed_ducked]amix=inputs=2:duration=first:normalize=0,afade=t=out:st={fadeStart}:d={fadeStr}[aout]");
        return sb.ToString();
    }

    private async Task PrepareLoopedVisualTrackAsync(
        IReadOnlyList<string> sourcePaths,
        string outputVisualPath,
        int width,
        int height,
        double targetDurationSeconds,
        CancellationToken ct)
    {
        var ffmpegExe = ResolveFfmpegExe();
        var args = new List<string> { "-hide_banner", "-nostdin", "-y" };
        foreach (var path in sourcePaths)
        {
            args.Add("-i");
            args.Add(path);
        }

        var workDir = Path.GetDirectoryName(outputVisualPath)!;
        var rawConcatPath = Path.Combine(workDir, "raw_concat.mp4");

        var filterSb = new StringBuilder();
        for (var i = 0; i < sourcePaths.Count; i++)
        {
            filterSb.Append($"[{i}:v]scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height},setsar=1,fps={OutputFps},format=yuv420p[v{i}];");
        }
        for (var i = 0; i < sourcePaths.Count; i++)
            filterSb.Append($"[v{i}]");
        filterSb.Append($"concat=n={sourcePaths.Count}:v=1:a=0[vconcat]");

        args.AddRange(["-filter_complex", filterSb.ToString(), "-map", "[vconcat]", "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", rawConcatPath]);
        await RunProcessAsync(ffmpegExe, args, workDir, ct).ConfigureAwait(false);

        var durStr = targetDurationSeconds.ToString("0.###", CultureInfo.InvariantCulture);
        await RunProcessAsync(
            ffmpegExe,
            [
                "-hide_banner", "-nostdin", "-y",
                "-stream_loop", "-1",
                "-i", rawConcatPath,
                "-t", durStr,
                "-an", "-c:v", "copy",
                outputVisualPath
            ],
            workDir,
            ct).ConfigureAwait(false);
    }

    private async Task RenderVoicedCompositeAsync(
        string visualPath,
        string speechPath,
        string bgmWavPath,
        string? sfxPath,
        string assPath,
        string outputPath,
        double targetDurationSeconds,
        string workDir,
        CancellationToken ct)
    {
        var ffmpegExe = ResolveFfmpegExe();
        var durStr = targetDurationSeconds.ToString("0.###", CultureInfo.InvariantCulture);
        var hasSfx = !string.IsNullOrWhiteSpace(sfxPath) && File.Exists(sfxPath);

        var args = new List<string>
        {
            "-hide_banner", "-nostdin", "-y",
            "-i", visualPath,
            "-i", speechPath,
            "-stream_loop", "-1", "-i", bgmWavPath
        };
        if (hasSfx)
        {
            args.Add("-i");
            args.Add(sfxPath!);
        }

        var assFileName = Path.GetFileName(assPath);
        var audioFilter = BuildAudioMixFilterGraph(hasSfx, targetDurationSeconds);
        var fullFilter = $"[0:v]ass={assFileName}[vout];{audioFilter}";

        args.AddRange([
            "-filter_complex", fullFilter,
            "-map", "[vout]",
            "-map", "[aout]",
            "-t", durStr,
            "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart",
            outputPath
        ]);

        await RunProcessAsync(ffmpegExe, args, workDir, ct).ConfigureAwait(false);
    }

    private async Task<double> ProbeDurationSecondsAsync(string filePath, CancellationToken ct)
    {
        var ffprobe = ResolveFfprobeExe();
        var psi = new ProcessStartInfo
        {
            FileName = ffprobe,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var arg in new[] { "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath })
            psi.ArgumentList.Add(arg);

        using var proc = new Process { StartInfo = psi };
        if (!proc.Start()) return 0;
        var stdout = await proc.StandardOutput.ReadToEndAsync(ct).ConfigureAwait(false);
        await proc.WaitForExitAsync(ct).ConfigureAwait(false);
        return double.TryParse(stdout.Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var dur) ? dur : 0;
    }

    private static async Task RunProcessAsync(string exe, IReadOnlyList<string> arguments, string workingDir, CancellationToken ct)
    {
        var psi = new ProcessStartInfo
        {
            FileName = exe,
            WorkingDirectory = workingDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var a in arguments) psi.ArgumentList.Add(a);

        using var proc = new Process { StartInfo = psi };
        if (!proc.Start())
            throw new InvalidOperationException($"Failed to start process: {exe}");

        var stdoutTask = proc.StandardOutput.ReadToEndAsync(ct);
        var stderrTask = proc.StandardError.ReadToEndAsync(ct);
        await Task.WhenAll(stdoutTask, stderrTask).ConfigureAwait(false);
        await proc.WaitForExitAsync(ct).ConfigureAwait(false);
        if (proc.ExitCode != 0)
            throw new InvalidOperationException($"FFmpeg failed (exit {proc.ExitCode}): {stderrTask.Result}");
    }

    private string ResolveFfmpegExe() =>
        string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfmpegPath) ? "ffmpeg" : ffmpegOptions.Value.FfmpegPath;

    private string ResolveFfprobeExe() =>
        string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfprobePath) ? "ffprobe" : ffmpegOptions.Value.FfprobePath;
}
