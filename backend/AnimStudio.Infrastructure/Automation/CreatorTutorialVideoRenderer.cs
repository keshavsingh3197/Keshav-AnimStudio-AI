using System.Buffers.Binary;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Rendering;
using AnimStudio.Infrastructure.Rendering;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed record CreatorTutorialRenderRequest(
    DailyCreatorTipEntry Entry,
    string SpokenScript,
    string PresenterClosedPath,
    string? PresenterOpenPath,
    IReadOnlyDictionary<string, string> ScreenshotPathsByFileName,
    string OutputMp4Path,
    string PresenterBadge = "@KeshavSinghWorld",
    string Language = "en",
    string VoiceId = "Charon",
    string? StyleInstruction = null,
    int TargetWidth = 1080,
    int TargetHeight = 1920,
    string UserId = "system-creator-tutorial",
    IReadOnlyDictionary<string, string>? VideoClipPathsByFileName = null);

public sealed record CreatorTutorialRenderResult(
    string OutputMp4Path,
    double DurationSeconds,
    double SpeechDurationSeconds,
    string ProviderId,
    string VoiceId,
    string BgmSource,
    long OutputSizeBytes,
    int FrameCount,
    int ActiveMouthOpenFrames);

/// <summary>
/// Renders high-retention YouTuber tutorial videos combining animated metrics/bar charts,
/// privacy-masked live YouTube Studio UI screenshots with spotlight zoom &amp; cursor ripples,
/// audio-RMS synchronized talking-head presenter PIP (closed/open mouth swap), Gemini TTS,
/// ducked BGM, beat-synced UI SFX, and safe-zone captions.
/// </summary>
public sealed class CreatorTutorialVideoRenderer(
    FlowShortVoiceoverEnricher voiceoverEnricher,
    ProceduralBgmCacheService bgmCache,
    IConfiguration configuration,
    ILogger<CreatorTutorialVideoRenderer> logger)
{
    private const int OutputFps = 30;
    private const double LeadInSeconds = 0.45;
    private const double OutroBreathSeconds = 1.00;
    private static readonly JsonSerializerOptions JobJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<CreatorTutorialRenderResult> RenderAsync(
        CreatorTutorialRenderRequest request,
        CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (!File.Exists(request.PresenterClosedPath))
            throw new FileNotFoundException("Presenter closed-mouth portrait not found.", request.PresenterClosedPath);

        var (nodeExe, browserExe) = WebGlVideoFrameRenderer.ResolveTools(configuration);
        if (string.IsNullOrWhiteSpace(nodeExe) || string.IsNullOrWhiteSpace(browserExe))
            throw new InvalidOperationException("Node.js and Chromium/Edge are required for Creator Tutorial Studio rendering.");

        var spokenText = FlowShortVoiceoverEnricher.NormalizeSpokenScript(request.SpokenScript, request.Language);
        if (string.IsNullOrWhiteSpace(spokenText))
            throw new ArgumentException("Spoken script cannot be empty.", nameof(request));

        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-creator-tut-{Guid.NewGuid():n}");
        var assetsDir = Path.Combine(workDir, "assets");
        Directory.CreateDirectory(assetsDir);

        try
        {
            var style = request.StyleInstruction ??
                "Energetic, friendly, clear tech creator & YouTube growth coach teaching practical workflow tips at crisp pacing";
            var (speechPath, speechSeconds, providerId, voiceId) = await voiceoverEnricher.SynthesizeSpeechToFileAsync(
                workDir, spokenText, request.Language, request.VoiceId, style, request.UserId, ct)
                .ConfigureAwait(false);

            var wavForEnvelopePath = speechPath;
            if (!speechPath.EndsWith(".wav", StringComparison.OrdinalIgnoreCase))
            {
                wavForEnvelopePath = Path.Combine(workDir, "speech_16k.wav");
                await voiceoverEnricher.RunFfmpegAsync(
                    ["-hide_banner", "-nostdin", "-y", "-i", speechPath, "-ac", "1", "-ar", "16000", "-f", "wav", wavForEnvelopePath],
                    workDir,
                    ct).ConfigureAwait(false);
            }

            var speechEnd = LeadInSeconds + speechSeconds;
            var totalDuration = Math.Max(14.0, speechEnd + OutroBreathSeconds);
            var totalFrames = Math.Max(1, (int)Math.Ceiling(totalDuration * OutputFps));

            var wavBytes = await File.ReadAllBytesAsync(wavForEnvelopePath, ct).ConfigureAwait(false);
            var envelope = ExtractSpeechEnvelope(wavBytes, LeadInSeconds, totalDuration, OutputFps);
            var openFrames = envelope.Count(v => v >= 0.14f);

            // Stage presenter sprites and masked UI screenshots into clean asset directory served by render-3d-frames.mjs
            const string closedAssetName = "presenter_closed.png";
            const string openAssetName = "presenter_open.png";
            File.Copy(request.PresenterClosedPath, Path.Combine(assetsDir, closedAssetName), overwrite: true);
            if (!string.IsNullOrWhiteSpace(request.PresenterOpenPath) && File.Exists(request.PresenterOpenPath))
                File.Copy(request.PresenterOpenPath, Path.Combine(assetsDir, openAssetName), overwrite: true);
            else
                File.Copy(request.PresenterClosedPath, Path.Combine(assetsDir, openAssetName), overwrite: true);

            foreach (var (fileName, fullPath) in request.ScreenshotPathsByFileName)
            {
                if (File.Exists(fullPath))
                {
                    var safe = Path.GetFileName(fileName);
                    File.Copy(fullPath, Path.Combine(assetsDir, safe), overwrite: true);
                }
            }

            var uiStepsPayload = new List<object>(request.Entry.UiSteps.Count);
            for (var stepIdx = 0; stepIdx < request.Entry.UiSteps.Count; stepIdx++)
            {
                var step = request.Entry.UiSteps[stepIdx];
                string? clipPrefix = null;
                var clipFrameCount = 0;
                const int clipFps = 12;

                if (!string.IsNullOrWhiteSpace(step.VideoClipFileName)
                    && request.VideoClipPathsByFileName is not null
                    && request.VideoClipPathsByFileName.TryGetValue(step.VideoClipFileName, out var clipPath)
                    && File.Exists(clipPath))
                {
                    clipPrefix = $"clip_{stepIdx}_";
                    var pattern = Path.Combine(assetsDir, $"{clipPrefix}%04d.jpg");
                    await voiceoverEnricher.RunFfmpegAsync(
                        [
                            "-hide_banner", "-nostdin", "-y",
                            "-i", clipPath,
                            "-vf", $"fps={clipFps},scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease",
                            "-frames:v", "300",
                            "-q:v", "4",
                            pattern
                        ],
                        workDir,
                        ct).ConfigureAwait(false);
                    clipFrameCount = Directory.GetFiles(assetsDir, $"{clipPrefix}*.jpg").Length;
                }

                uiStepsPayload.Add(new
                {
                    badge = step.Badge,
                    headline = step.Headline,
                    subline = step.Subline,
                    screenshotFileName = Path.GetFileName(step.ScreenshotFileName),
                    focusX = step.FocusX,
                    focusY = step.FocusY,
                    focusW = step.FocusW,
                    focusH = step.FocusH,
                    cursorLabel = step.CursorLabel,
                    sfxFile = step.SfxFile,
                    frameDevice = string.IsNullOrWhiteSpace(step.FrameDevice) ? "browser" : step.FrameDevice,
                    maskRects = step.MaskRects ?? [],
                    subFrameFileNames = step.SubFrameFileNames?.Select(Path.GetFileName).ToArray() ?? [],
                    clipFramePrefix = clipFrameCount > 0 ? clipPrefix : null,
                    clipFrameCount,
                    clipFps
                });
            }

            var captions = FlowShortVoiceoverEnricher.BuildTimedCaptions(spokenText, request.Language, LeadInSeconds, speechEnd);
            var scenes = BuildTimelineScenes(request.Entry, totalDuration, speechEnd);

            var htmlPath = Path.Combine(workDir, "creator-tutorial.html");
            var canvasJsPath = Path.Combine(workDir, "creator-tutorial-canvas.js");
            var runnerPath = Path.Combine(workDir, "render-3d-frames.mjs");
            await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.CreatorTutorial.creator-tutorial.html", htmlPath, ct).ConfigureAwait(false);
            await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.CreatorTutorial.creator-tutorial-canvas.js", canvasJsPath, ct).ConfigureAwait(false);
            await WebGlVideoFrameRenderer.ExtractResourceAsync("AnimStudio.WebGl3D.render-3d-frames.mjs", runnerPath, ct).ConfigureAwait(false);

            var jobPayload = new
            {
                width = request.TargetWidth,
                height = request.TargetHeight,
                fps = OutputFps,
                totalFrames,
                topDown = true,
                hookBadge = request.Entry.HookBadge,
                title = request.Entry.Title,
                presenterBadge = request.PresenterBadge,
                presenterClosed = closedAssetName,
                presenterOpen = openAssetName,
                stats = request.Entry.Stats,
                uiSteps = uiStepsPayload,
                beforeLabel = request.Entry.BeforeLabel,
                beforeMetric = request.Entry.BeforeMetric,
                beforeRatio = request.Entry.BeforeRatio,
                afterLabel = request.Entry.AfterLabel,
                afterMetric = request.Entry.AfterMetric,
                afterRatio = request.Entry.AfterRatio,
                ctaHeadline = request.Entry.CtaHeadline,
                ctaSubline = request.Entry.CtaSubline,
                speechEnvelope = envelope,
                captions,
                scenes
            };

            var jobPath = Path.Combine(workDir, "job.json");
            await File.WriteAllTextAsync(jobPath, JsonSerializer.Serialize(jobPayload, JobJsonOptions), new UTF8Encoding(false), ct)
                .ConfigureAwait(false);

            var (bgmWavPath, bgmSource) = await bgmCache.EnsurePresetWavAsync(ProceduralSceneTheme.NeonCyberGrid3D, ct: ct).ConfigureAwait(false);
            var sfxCues = BuildSfxCues(request.Entry, scenes);

            var outDir = Path.GetDirectoryName(Path.GetFullPath(request.OutputMp4Path));
            if (!string.IsNullOrWhiteSpace(outDir))
                Directory.CreateDirectory(outDir);

            await StreamFramesAndMixToMp4Async(
                nodeExe,
                browserExe,
                runnerPath,
                jobPath,
                htmlPath,
                canvasJsPath,
                assetsDir,
                speechPath,
                bgmWavPath,
                sfxCues,
                request.OutputMp4Path,
                request.TargetWidth,
                request.TargetHeight,
                totalFrames,
                totalDuration,
                workDir,
                ct).ConfigureAwait(false);

            var finalDur = await voiceoverEnricher.ProbeMediaDurationAsync(request.OutputMp4Path, ct).ConfigureAwait(false);
            var bytes = new FileInfo(request.OutputMp4Path).Length;

            logger.LogInformation(
                "Rendered Creator Tutorial '{Slug}' ({W}x{H}, {Duration:0.0}s, {OpenFrames}/{TotalFrames} mouth-open frames, {Provider}/{Voice}, {Bytes} bytes).",
                request.Entry.Slug, request.TargetWidth, request.TargetHeight, finalDur > 0 ? finalDur : totalDuration,
                openFrames, totalFrames, providerId, voiceId, bytes);

            return new CreatorTutorialRenderResult(
                request.OutputMp4Path,
                finalDur > 0 ? finalDur : totalDuration,
                speechSeconds,
                providerId,
                voiceId,
                bgmSource,
                bytes,
                totalFrames,
                openFrames);
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    /// <summary>
    /// Computes normalized 0..1 per-frame speech amplitude from uncompressed RIFF WAV PCM bytes so mouth sprites
    /// open on actual spoken syllables and remain cleanly shut during lead-in silence and pauses.
    /// </summary>
    public static float[] ExtractSpeechEnvelope(
        ReadOnlySpan<byte> wavBytes,
        double leadInSeconds,
        double totalDurationSeconds,
        int fps = OutputFps)
    {
        var totalFrames = Math.Max(1, (int)Math.Ceiling(totalDurationSeconds * fps));
        var envelope = new float[totalFrames];

        if (!TryParsePcmWav(wavBytes, out var sampleRate, out var channels, out var bitsPerSample, out var isFloat, out var pcmData))
            return envelope;

        var bytesPerSample = Math.Max(1, bitsPerSample / 8);
        var bytesPerFrame = bytesPerSample * Math.Max(1, channels);
        if (bytesPerFrame <= 0 || pcmData.Length < bytesPerFrame)
            return envelope;

        var totalSamples = pcmData.Length / bytesPerFrame;
        var speechDuration = totalSamples / (double)sampleRate;
        var raw = new float[totalFrames];
        var activeSamples = new List<float>(totalFrames);

        for (var f = 0; f < totalFrames; f++)
        {
            var tStart = f / (double)fps - leadInSeconds;
            var tEnd = (f + 1) / (double)fps - leadInSeconds;
            if (tEnd <= 0 || tStart >= speechDuration)
                continue;

            var s0 = Math.Clamp((int)Math.Floor(Math.Max(0, tStart) * sampleRate), 0, totalSamples - 1);
            var s1 = Math.Clamp((int)Math.Ceiling(Math.Min(speechDuration, tEnd) * sampleRate), s0 + 1, totalSamples);
            double sumSq = 0;
            var count = 0;

            for (var s = s0; s < s1; s++)
            {
                var sample = ReadNormalizedSample(pcmData, s * bytesPerFrame, bitsPerSample, isFloat);
                sumSq += sample * sample;
                count++;
            }

            if (count > 0)
            {
                var rms = (float)Math.Sqrt(sumSq / count);
                raw[f] = rms;
                if (rms > 0.004f)
                    activeSamples.Add(rms);
            }
        }

        if (activeSamples.Count == 0)
            return envelope;

        activeSamples.Sort();
        var refPeak = Math.Max(0.02f, activeSamples[(int)Math.Min(activeSamples.Count - 1, activeSamples.Count * 0.90)]);
        for (var f = 0; f < totalFrames; f++)
        {
            var norm = Math.Clamp(raw[f] / refPeak, 0f, 1f);
            // Smooth lightly so single-frame drops do not flicker mouth closed mid-word
            var prev = f > 0 ? envelope[f - 1] : 0f;
            envelope[f] = Math.Clamp(norm * 0.72f + prev * 0.28f, 0f, 1f);
        }

        return envelope;
    }

    private static bool TryParsePcmWav(
        ReadOnlySpan<byte> wav,
        out int sampleRate,
        out int channels,
        out int bitsPerSample,
        out bool isFloat,
        out ReadOnlySpan<byte> pcmData)
    {
        sampleRate = 24000;
        channels = 1;
        bitsPerSample = 16;
        isFloat = false;
        pcmData = default;

        if (wav.Length < 44 || !wav[..4].SequenceEqual("RIFF"u8) || !wav.Slice(8, 4).SequenceEqual("WAVE"u8))
            return false;

        var pos = 12;
        var hasFmt = false;
        while (pos + 8 <= wav.Length)
        {
            var chunkId = wav.Slice(pos, 4);
            var chunkSize = BinaryPrimitives.ReadInt32LittleEndian(wav.Slice(pos + 4, 4));
            var dataStart = pos + 8;
            if (chunkSize < 0 || dataStart + chunkSize > wav.Length)
                chunkSize = Math.Max(0, wav.Length - dataStart);

            if (chunkId.SequenceEqual("fmt "u8) && chunkSize >= 16)
            {
                var formatTag = BinaryPrimitives.ReadUInt16LittleEndian(wav.Slice(dataStart, 2));
                channels = Math.Max(1, (int)BinaryPrimitives.ReadUInt16LittleEndian(wav.Slice(dataStart + 2, 2)));
                sampleRate = Math.Max(8000, BinaryPrimitives.ReadInt32LittleEndian(wav.Slice(dataStart + 4, 4)));
                bitsPerSample = Math.Max(8, (int)BinaryPrimitives.ReadUInt16LittleEndian(wav.Slice(dataStart + 14, 2)));
                isFloat = formatTag == 3;
                hasFmt = true;
            }
            else if (chunkId.SequenceEqual("data"u8))
            {
                pcmData = wav.Slice(dataStart, chunkSize);
                return hasFmt && pcmData.Length > 0;
            }

            pos = dataStart + chunkSize + (chunkSize % 2);
        }

        return false;
    }

    private static double ReadNormalizedSample(ReadOnlySpan<byte> pcm, int offset, int bitsPerSample, bool isFloat)
    {
        if (offset + bitsPerSample / 8 > pcm.Length) return 0;
        if (isFloat && bitsPerSample == 32)
            return Math.Clamp(BinaryPrimitives.ReadSingleLittleEndian(pcm.Slice(offset, 4)), -1f, 1f);
        if (bitsPerSample == 16)
            return BinaryPrimitives.ReadInt16LittleEndian(pcm.Slice(offset, 2)) / 32768.0;
        if (bitsPerSample == 24)
        {
            int val = pcm[offset] | (pcm[offset + 1] << 8) | ((sbyte)pcm[offset + 2] << 16);
            return val / 8388608.0;
        }
        return (pcm[offset] - 128) / 128.0;
    }

    private static List<SceneSlice> BuildTimelineScenes(DailyCreatorTipEntry entry, double totalDuration, double speechEnd)
    {
        var scenes = new List<SceneSlice>();
        var hookEnd = Math.Clamp(totalDuration * 0.11, 3.8, 5.2);
        var statsEnd = Math.Clamp(totalDuration * 0.28, hookEnd + 5.2, 16.0);
        var ctaStart = Math.Max(statsEnd + 4.0, speechEnd - 4.8);
        if (ctaStart > totalDuration - 3.5) ctaStart = Math.Max(statsEnd + 2.0, totalDuration - 4.0);

        scenes.Add(new("hook", 0.0, hookEnd, -1));
        scenes.Add(new("stats", hookEnd, statsEnd, -1));

        var stepsCount = Math.Max(1, entry.UiSteps.Count);
        var uiSpan = Math.Max(2.0, ctaStart - statsEnd);
        var weights = entry.UiSteps.Select(step =>
        {
            var subCount = Math.Max(1, step.SubFrameFileNames?.Count ?? 1);
            var hasClip = !string.IsNullOrWhiteSpace(step.VideoClipFileName);
            return 1.0 + 0.25 * (subCount - 1) + (hasClip ? 0.6 : 0.0);
        }).ToArray();
        var totalWeight = weights.Length > 0 ? weights.Sum() : stepsCount;

        var cursor = statsEnd;
        for (var i = 0; i < stepsCount; i++)
        {
            var share = weights.Length > i ? (weights[i] / totalWeight) * uiSpan : uiSpan / stepsCount;
            var s0 = cursor;
            var s1 = i == stepsCount - 1 ? ctaStart : cursor + share;
            scenes.Add(new("ui", s0, s1, i));
            cursor = s1;
        }

        scenes.Add(new("cta", ctaStart, totalDuration, -1));
        return scenes;
    }

    private static List<(string FilePath, double AtSeconds)> BuildSfxCues(DailyCreatorTipEntry entry, IReadOnlyList<SceneSlice> scenes)
    {
        var cues = new List<(string FilePath, double AtSeconds)>();
        var sfxDir = Path.Combine(AppContext.BaseDirectory, "wwwroot", "sfx", "memes");

        void AddIfExists(string? fileName, double atSec)
        {
            if (string.IsNullOrWhiteSpace(fileName)) return;
            var full = Path.Combine(sfxDir, fileName);
            if (File.Exists(full)) cues.Add((full, Math.Max(0, atSec)));
        }

        AddIfExists("break_whoosh.wav", 0.08);
        foreach (var scene in scenes)
        {
            if (scene.Kind == "stats") AddIfExists("punch_pop.wav", scene.StartSeconds);
            else if (scene.Kind == "ui" && scene.StepIndex >= 0 && scene.StepIndex < entry.UiSteps.Count)
                AddIfExists(entry.UiSteps[scene.StepIndex].SfxFile, scene.StartSeconds + 0.05);
            else if (scene.Kind == "cta")
                AddIfExists("bell_sting.wav", scene.StartSeconds);
        }

        return cues;
    }

    private async Task StreamFramesAndMixToMp4Async(
        string nodeExe,
        string browserExe,
        string runnerPath,
        string jobPath,
        string htmlPath,
        string canvasJsPath,
        string assetsDir,
        string speechPath,
        string bgmWavPath,
        IReadOnlyList<(string FilePath, double AtSeconds)> sfxCues,
        string outputMp4Path,
        int width,
        int height,
        int totalFrames,
        double totalDurationSeconds,
        string workDir,
        CancellationToken ct)
    {
        var nodePsi = new ProcessStartInfo
        {
            FileName = nodeExe,
            WorkingDirectory = workDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        nodePsi.ArgumentList.Add(runnerPath);
        nodePsi.ArgumentList.Add("--job");
        nodePsi.ArgumentList.Add(jobPath);
        nodePsi.ArgumentList.Add("--browser");
        nodePsi.ArgumentList.Add(browserExe);
        nodePsi.ArgumentList.Add("--html");
        nodePsi.ArgumentList.Add(htmlPath);
        nodePsi.ArgumentList.Add("--bundle");
        nodePsi.ArgumentList.Add(canvasJsPath);
        nodePsi.ArgumentList.Add("--backdrops");
        nodePsi.ArgumentList.Add(assetsDir);

        var durStr = totalDurationSeconds.ToString("0.###", CultureInfo.InvariantCulture);
        var fadeStart = Math.Max(0.2, totalDurationSeconds - 0.65).ToString("0.###", CultureInfo.InvariantCulture);

        var ffmpegExe = voiceoverEnricher.GetFfmpegExe();
        var ffArgs = new List<string>
        {
            "-hide_banner", "-nostdin", "-y",
            "-f", "rawvideo", "-pix_fmt", "rgba", "-s", $"{width}x{height}", "-r", OutputFps.ToString(CultureInfo.InvariantCulture), "-i", "pipe:0",
            "-i", speechPath,
            "-stream_loop", "-1", "-i", bgmWavPath
        };
        foreach (var (sfxFile, _) in sfxCues)
        {
            ffArgs.Add("-i");
            ffArgs.Add(sfxFile);
        }

        var filter = new StringBuilder();
        filter.Append($"[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=450|450,highpass=f=85,compand=attacks=0.02:decays=0.25:points=-80/-80|-30/-22|-10/-6|0/-2,loudnorm=I=-15:TP=-1.5:LRA=7,apad=whole_dur={durStr},asplit=2[voice_sc][voice_mix];");
        filter.Append($"[2:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.20,atrim=0:{durStr},asetpts=PTS-STARTPTS[bgm_trim];");

        if (sfxCues.Count > 0)
        {
            for (var i = 0; i < sfxCues.Count; i++)
            {
                var delayMs = Math.Max(0, (int)Math.Round(sfxCues[i].AtSeconds * 1000));
                filter.Append($"[{3 + i}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.34,adelay={delayMs}|{delayMs},apad=whole_dur={durStr}[sfx{i}];");
            }
            filter.Append("[bgm_trim]");
            for (var i = 0; i < sfxCues.Count; i++)
                filter.Append($"[sfx{i}]");
            filter.Append($"amix=inputs={1 + sfxCues.Count}:duration=first:normalize=0[bed_raw];");
        }
        else
        {
            filter.Append("[bgm_trim]acopy[bed_raw];");
        }

        filter.Append("[bed_raw][voice_sc]sidechaincompress=threshold=0.03:ratio=4.5:attack=40:release=360:makeup=1[bed_ducked];");
        filter.Append($"[voice_mix][bed_ducked]amix=inputs=2:duration=first:normalize=0,afade=t=out:st={fadeStart}:d=0.65[aout]");

        ffArgs.AddRange([
            "-filter_complex", filter.ToString(),
            "-map", "0:v",
            "-map", "[aout]",
            "-t", durStr,
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart",
            outputMp4Path
        ]);

        var ffPsi = new ProcessStartInfo
        {
            FileName = ffmpegExe,
            WorkingDirectory = workDir,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        foreach (var a in ffArgs) ffPsi.ArgumentList.Add(a);

        using var nodeProc = Process.Start(nodePsi) ?? throw new InvalidOperationException("Could not start Canvas frame renderer.");
        using var ffProc = Process.Start(ffPsi) ?? throw new InvalidOperationException("Could not start FFmpeg encoder.");

        var nodeErrTask = nodeProc.StandardError.ReadToEndAsync(ct);
        var ffOutTask = ffProc.StandardOutput.ReadToEndAsync(ct);
        var ffErrTask = ffProc.StandardError.ReadToEndAsync(ct);

        var frameBytes = width * height * 4;
        var buffer = new byte[frameBytes];
        var framesPiped = 0;

        try
        {
            var src = nodeProc.StandardOutput.BaseStream;
            var dst = ffProc.StandardInput.BaseStream;
            while (framesPiped < totalFrames)
            {
                var read = 0;
                while (read < frameBytes)
                {
                    var n = await src.ReadAsync(buffer.AsMemory(read, frameBytes - read), ct).ConfigureAwait(false);
                    if (n == 0) break;
                    read += n;
                }
                if (read == 0) break;
                if (read < frameBytes)
                    throw new InvalidOperationException($"Canvas frame stream ended mid-frame ({read}/{frameBytes} bytes). {await nodeErrTask.ConfigureAwait(false)}");

                await dst.WriteAsync(buffer.AsMemory(0, frameBytes), ct).ConfigureAwait(false);
                framesPiped++;
            }
            await dst.FlushAsync(ct).ConfigureAwait(false);
            ffProc.StandardInput.Close();
        }
        catch
        {
            try { if (!nodeProc.HasExited) nodeProc.Kill(entireProcessTree: true); } catch { }
            try { if (!ffProc.HasExited) ffProc.Kill(entireProcessTree: true); } catch { }
            throw;
        }

        await Task.WhenAll(nodeProc.WaitForExitAsync(ct), ffProc.WaitForExitAsync(ct)).ConfigureAwait(false);
        var nodeErr = await nodeErrTask.ConfigureAwait(false);
        var ffErr = await ffErrTask.ConfigureAwait(false);
        _ = await ffOutTask.ConfigureAwait(false);

        if (nodeProc.ExitCode != 0 || framesPiped == 0)
            throw new InvalidOperationException($"Creator Tutorial frame renderer failed (exit={nodeProc.ExitCode}, frames={framesPiped}): {nodeErr}");
        if (ffProc.ExitCode != 0)
            throw new InvalidOperationException($"Creator Tutorial FFmpeg mux failed (exit={ffProc.ExitCode}): {ffErr}");
    }

    private sealed record SceneSlice(string Kind, double StartSeconds, double EndSeconds, int StepIndex);
}
