using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Automation;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// Local delivery rendering engine for <see cref="RemakeDeliveryJob"/>:
/// synthesizes crisp narration per scene, masters audio with cached Google Lyria 3.5 BGM &amp; SFX,
/// generates high-CTR 16:9 thumbnail + 1:1 community card, and renders 1080p full 16:9 MP4 (via
/// resilient parallel micro-chunks) + 1080x1920 companion 9:16 Short using embedded headless
/// Chromium/Edge HTML5 Canvas renderers.
/// </summary>
public sealed class RemakeMediaRenderer(
    FlowShortVoiceoverEnricher voiceoverEnricher,
    ProceduralBgmCacheService bgmCache,
    IAiExecutor ai,
    AppDataPaths dataPaths,
    IOptions<FfmpegOptions> ffmpegOptions,
    IConfiguration configuration,
    ILogger<RemakeMediaRenderer> logger)
{
    private const int FullFps = 20;
    private const int ShortFps = 24;
    private const int ChunkFrames = 900;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public (string? NodeExe, string? BrowserExe, string FfmpegExe) ResolveLocalTools()
    {
        var (nodeExe, browserExe) = WebGlVideoFrameRenderer.ResolveTools(configuration);
        var ffmpegExe = string.IsNullOrWhiteSpace(ffmpegOptions.Value.FfmpegPath) ? "ffmpeg" : ffmpegOptions.Value.FfmpegPath;
        return (nodeExe, browserExe, ffmpegExe);
    }

    public string GetJobDirectory(string jobId)
    {
        var safe = Path.GetFileName(jobId);
        var dir = Path.Combine(dataPaths.Root, "remake-agent", safe);
        Directory.CreateDirectory(dir);
        return dir;
    }

    public async Task GenerateHeroBackdropAsync(RemakeDeliveryJob job, CancellationToken ct)
    {
        var jobDir = GetJobDirectory(job.Id);
        var assetsDir = Path.Combine(jobDir, "assets");
        Directory.CreateDirectory(assetsDir);

        // 1. Prefer user-uploaded Google Flow / custom backdrop if present
        if (!string.IsNullOrWhiteSpace(job.CustomBackdropPath) && File.Exists(job.CustomBackdropPath))
        {
            var dest = Path.Combine(assetsDir, "hero_bg.png");
            await NormalizeBackdrop1080Async(job.CustomBackdropPath, dest, ct).ConfigureAwait(false);
            job.HeroBackdropPath = dest;
            job.AddLog("Using uploaded Google Flow / custom hero backdrop.");
            return;
        }

        // 2. Try AnimStudio's configured AI Image provider (e.g., Gemini Image) — never fatal on 503/quota!
        try
        {
            var prompt =
                $"Ultra-crisp 16:9 widescreen 3D motion graphics studio backdrop for a modern video about '{job.Title}', " +
                "ABSOLUTELY NO TEXT, NO LETTERS, NO NUMBERS anywhere in the image. " +
                "High-contrast dramatic split lighting: moody crimson tech warning glow on left, radiant emerald-gold growth surge with glossy 3D glass panels on right, clean open space for typography overlay.";
            var outcome = await ai.ImageAsync(
                new AiImageRequest
                {
                    Prompt = prompt,
                    NegativePrompt = "text, letters, watermark, blurry, low quality, distorted faces",
                    Width = 1280,
                    Height = 720
                },
                new AiCallContext(UserId: job.UserId),
                ct).ConfigureAwait(false);

            if (outcome.IsSuccess && outcome.Value is { Content.Length: > 1000 } imgVal)
            {
                var rawPath = Path.Combine(assetsDir, "hero_bg_raw.png");
                await File.WriteAllBytesAsync(rawPath, imgVal.Content, ct).ConfigureAwait(false);
                var normPath = Path.Combine(assetsDir, "hero_bg.png");
                await NormalizeBackdrop1080Async(rawPath, normPath, ct).ConfigureAwait(false);
                job.HeroBackdropPath = normPath;
                job.AddLog($"Generated bespoke 16:9 studio hero art via {imgVal.Provenance.ProviderId}.");
                return;
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogInformation(ex, "AI image backdrop skipped for remake job {JobId}; using crisp studio procedural split backdrop.", job.Id);
        }

        job.HeroBackdropPath = null;
        job.AddLog("Using crisp procedural 3D studio split lighting backdrop (you can also drop a Google Flow image anytime).");
    }

    public async Task RenderStillsAsync(RemakeDeliveryJob job, CancellationToken ct)
    {
        var (nodeExe, browserExe, ffmpegExe) = ResolveLocalTools();
        EnsureTools(nodeExe, browserExe);

        var jobDir = GetJobDirectory(job.Id);
        var scriptsDir = ExtractEmbeddedScripts(jobDir);
        var assetsDir = Path.Combine(jobDir, "assets");
        Directory.CreateDirectory(assetsDir);
        var bgAsset = !string.IsNullOrWhiteSpace(job.HeroBackdropPath) && File.Exists(job.HeroBackdropPath)
            ? Path.GetFileName(job.HeroBackdropPath)
            : string.Empty;

        if (job.GenerateThumbnail)
        {
            var thumbJobPath = Path.Combine(jobDir, "thumb_job.json");
            var thumb2kPng = Path.Combine(jobDir, "thumb_2k.png");
            var thumbJpg = Path.Combine(jobDir, "thumbnail_1280x720.jpg");

            var thumbPayload = new
            {
                kind = "thumbnail",
                width = 2560,
                height = 1440,
                bgAsset,
                topHeadline = job.ThumbnailCopy.TopHeadline,
                highlightBadge = job.ThumbnailCopy.HighlightBadge,
                leftMetric = job.ThumbnailCopy.LeftMetric,
                leftSubline = job.ThumbnailCopy.LeftSubline,
                rightMetric = job.ThumbnailCopy.RightMetric,
                rightSubline = job.ThumbnailCopy.RightSubline,
                footerTag = job.ThumbnailCopy.FooterTag
            };
            await File.WriteAllTextAsync(thumbJobPath, JsonSerializer.Serialize(thumbPayload, JsonOptions), Encoding.UTF8, ct).ConfigureAwait(false);

            await RunProcessAsync(nodeExe!, [
                Path.Combine(scriptsDir, "remake-bridge.mjs"),
                "--mode", "still",
                "--html", Path.Combine(scriptsDir, "remake-stage.html"),
                "--script", Path.Combine(scriptsDir, "remake-still-renderer.js"),
                "--job", thumbJobPath,
                "--browser", browserExe!,
                "--ffmpeg", ffmpegExe,
                "--assets", assetsDir,
                "--out", thumb2kPng
            ], jobDir, ct).ConfigureAwait(false);

            await RunProcessAsync(ffmpegExe, [
                "-y", "-v", "error", "-i", thumb2kPng,
                "-vf", "scale=1280:720:flags=lanczos", "-frames:v", "1", "-q:v", "2", thumbJpg
            ], jobDir, ct).ConfigureAwait(false);

            job.ThumbnailPath = thumbJpg;
            job.AddLog("Rendered supersampled 1280x720 high-CTR YouTube thumbnail.");
        }

        if (job.GenerateCommunityPack)
        {
            var commJobPath = Path.Combine(jobDir, "community_job.json");
            var commPng = Path.Combine(jobDir, "community_card_1080x1080.png");

            var commPayload = new
            {
                kind = "community",
                width = 1080,
                height = 1080,
                bgAsset,
                brandLabel = job.BrandLabel,
                cardHeadline = job.CommunityPack.CardHeadline,
                cardSubheadline = job.CommunityPack.CardSubheadline,
                cardScorePrompt = job.CommunityPack.CardScorePrompt,
                cardHighlights = job.CommunityPack.CardHighlights
            };
            await File.WriteAllTextAsync(commJobPath, JsonSerializer.Serialize(commPayload, JsonOptions), Encoding.UTF8, ct).ConfigureAwait(false);

            await RunProcessAsync(nodeExe!, [
                Path.Combine(scriptsDir, "remake-bridge.mjs"),
                "--mode", "still",
                "--html", Path.Combine(scriptsDir, "remake-stage.html"),
                "--script", Path.Combine(scriptsDir, "remake-still-renderer.js"),
                "--job", commJobPath,
                "--browser", browserExe!,
                "--ffmpeg", ffmpegExe,
                "--assets", assetsDir,
                "--out", commPng
            ], jobDir, ct).ConfigureAwait(false);

            job.CommunityCardPath = commPng;
            job.AddLog("Rendered 1080x1080 Community Post promo card.");
        }
    }

    public async Task<(string MasterWavPath, double TotalSeconds)> SynthesizeAndMasterFullAudioAsync(
        RemakeDeliveryJob job, CancellationToken ct)
    {
        var jobDir = GetJobDirectory(job.Id);
        var audioDir = Path.Combine(jobDir, "audio_full");
        Directory.CreateDirectory(audioDir);

        var style = "Energetic, crystal-clear modern YouTube creator coach explaining actionable steps at engaging pacing";
        var segmentFiles = new List<(string FilePath, double StartSec)>();
        var cursor = 0.35;

        for (var i = 0; i < job.FullScenes.Count; i++)
        {
            var sc = job.FullScenes[i];
            var segDir = Path.Combine(audioDir, $"seg_{i:00}");
            Directory.CreateDirectory(segDir);

            var spoken = FlowShortVoiceoverEnricher.NormalizeSpokenScript(sc.Narration, job.Language);
            if (string.IsNullOrWhiteSpace(spoken)) spoken = sc.Title;

            var (speechPath, speechSec, _, _) = await voiceoverEnricher.SynthesizeSpeechToFileAsync(
                segDir, spoken, job.Language, job.VoiceId, style, job.UserId, ct).ConfigureAwait(false);

            var pad = i == job.FullScenes.Count - 1 ? 0.95 : 0.45;
            sc.SpeechStartSeconds = Math.Round(cursor, 3);
            sc.SpeechDurationSeconds = Math.Round(Math.Max(1.0, speechSec), 3);
            sc.SceneStartSeconds = i == 0 ? 0.0 : sc.SpeechStartSeconds;
            sc.SceneEndSeconds = Math.Round(cursor + sc.SpeechDurationSeconds + pad, 3);
            segmentFiles.Add((speechPath, sc.SpeechStartSeconds));
            cursor = sc.SceneEndSeconds;
        }

        RemakeScriptPlanner.RefreshDescriptions(job);
        var masterWav = Path.Combine(jobDir, "master_full.wav");
        await MasterAudioTrackAsync(segmentFiles, cursor, job.BgmPresetId, masterWav, isShort: false, ct).ConfigureAwait(false);
        job.AddLog($"Mastered full audio ({RemakeScriptPlanner.FormatMmSs(cursor)}) with Lyria BGM & ducking.");
        return (masterWav, cursor);
    }

    public async Task<(string MasterWavPath, double TotalSeconds)> SynthesizeAndMasterShortAudioAsync(
        RemakeDeliveryJob job, CancellationToken ct)
    {
        var jobDir = GetJobDirectory(job.Id);
        var audioDir = Path.Combine(jobDir, "audio_short");
        Directory.CreateDirectory(audioDir);

        var style = "Fast, punchy, high-energy YouTube Shorts hook narrator with crisp emphasis";
        var segmentFiles = new List<(string FilePath, double StartSec)>();
        var cursor = 0.20;

        for (var i = 0; i < job.ShortBeats.Count; i++)
        {
            var beat = job.ShortBeats[i];
            var segDir = Path.Combine(audioDir, $"beat_{i:00}");
            Directory.CreateDirectory(segDir);

            var spoken = FlowShortVoiceoverEnricher.NormalizeSpokenScript(beat.Narration, job.Language);
            if (string.IsNullOrWhiteSpace(spoken)) spoken = beat.Headline;

            var (speechPath, speechSec, _, _) = await voiceoverEnricher.SynthesizeSpeechToFileAsync(
                segDir, spoken, job.Language, job.VoiceId, style, job.UserId, ct).ConfigureAwait(false);

            var pad = i == job.ShortBeats.Count - 1 ? 0.65 : 0.22;
            beat.SpeechStartSeconds = Math.Round(cursor, 3);
            beat.SpeechDurationSeconds = Math.Round(Math.Max(1.0, speechSec), 3);
            beat.SceneStartSeconds = i == 0 ? 0.0 : beat.SpeechStartSeconds;
            beat.SceneEndSeconds = Math.Round(cursor + beat.SpeechDurationSeconds + pad, 3);
            segmentFiles.Add((speechPath, beat.SpeechStartSeconds));
            cursor = beat.SceneEndSeconds;
        }

        var masterWav = Path.Combine(jobDir, "master_short.wav");
        await MasterAudioTrackAsync(segmentFiles, cursor, job.BgmPresetId, masterWav, isShort: true, ct).ConfigureAwait(false);
        job.AddLog($"Mastered companion Short audio ({cursor:F1}s) with Lyria BGM.");
        return (masterWav, cursor);
    }

    public async Task RenderFullVideoAsync(RemakeDeliveryJob job, string masterWavPath, double totalSeconds, Func<int, Task> onChunkProgress, CancellationToken ct)
    {
        var (nodeExe, browserExe, ffmpegExe) = ResolveLocalTools();
        EnsureTools(nodeExe, browserExe);

        var jobDir = GetJobDirectory(job.Id);
        var scriptsDir = ExtractEmbeddedScripts(jobDir);
        var assetsDir = Path.Combine(jobDir, "assets");
        var chunksDir = Path.Combine(jobDir, "chunks_full");
        Directory.CreateDirectory(chunksDir);

        var totalFrames = Math.Max(20, (int)Math.Ceiling(totalSeconds * FullFps));
        var bgAsset = !string.IsNullOrWhiteSpace(job.HeroBackdropPath) && File.Exists(job.HeroBackdropPath)
            ? Path.GetFileName(job.HeroBackdropPath)
            : string.Empty;

        var chunkSpecs = new List<(int Index, int Start, int End)>();
        for (int sf = 0, idx = 0; sf < totalFrames; sf += ChunkFrames, idx++)
            chunkSpecs.Add((idx, sf, Math.Min(totalFrames, sf + ChunkFrames)));

        var concurrency = Math.Clamp(Environment.ProcessorCount / 4, 1, 4);
        using var sem = new SemaphoreSlim(concurrency, concurrency);
        var completed = 0;
        var chunkFiles = new string[chunkSpecs.Count];

        var tasks = chunkSpecs.Select(async c =>
        {
            await sem.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var outChunk = Path.Combine(chunksDir, $"chunk_{c.Index:00}.mp4");
                var okFlag = outChunk + ".ok";
                if (!File.Exists(okFlag) || !File.Exists(outChunk) || new FileInfo(outChunk).Length < 20_000)
                {
                    var chunkJobFile = Path.Combine(chunksDir, $"job_{c.Index:00}.json");
                    var payload = new
                    {
                        width = 1920,
                        height = 1080,
                        fps = FullFps,
                        totalDurationSec = totalSeconds,
                        startFrame = c.Start,
                        endFrame = c.End,
                        brandLabel = job.BrandLabel,
                        bgAsset,
                        myths = job.FakeMyths.Select(m => new { number = m.Number, claim = m.Claim, verdict = m.Verdict }),
                        scenes = job.FullScenes.Select(s => new
                        {
                            id = s.Id,
                            number = s.Number,
                            actLabel = s.ActLabel,
                            breadcrumb = s.Breadcrumb,
                            title = s.Title,
                            subtitle = s.Subtitle,
                            theme = s.Theme,
                            visualKind = s.VisualKind,
                            panelTitle = s.PanelTitle,
                            points = s.Points,
                            leftItems = s.LeftItems,
                            rightItems = s.RightItems,
                            callouts = s.Callouts.Select(co => new { badge = co.Badge, text = co.Text, tone = co.Tone }),
                            narration = s.Narration,
                            speechStartSec = s.SpeechStartSeconds,
                            speechDurationSec = s.SpeechDurationSeconds,
                            sceneStartSec = s.SceneStartSeconds,
                            sceneEndSec = s.SceneEndSeconds
                        })
                    };
                    await File.WriteAllTextAsync(chunkJobFile, JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, ct).ConfigureAwait(false);

                    // Auto-retry once per micro-chunk in case Chromium hits a transient stall
                    for (var attempt = 1; attempt <= 2; attempt++)
                    {
                        try
                        {
                            await RunProcessAsync(nodeExe!, [
                                Path.Combine(scriptsDir, "remake-bridge.mjs"),
                                "--mode", "video",
                                "--html", Path.Combine(scriptsDir, "remake-stage.html"),
                                "--script", Path.Combine(scriptsDir, "remake-full-renderer.js"),
                                "--job", chunkJobFile,
                                "--browser", browserExe!,
                                "--ffmpeg", ffmpegExe,
                                "--assets", assetsDir,
                                "--crf", "19",
                                "--preset", "veryfast",
                                "--out", outChunk
                            ], jobDir, ct).ConfigureAwait(false);
                            break;
                        }
                        catch when (attempt == 1 && !ct.IsCancellationRequested)
                        {
                            logger.LogWarning("Retrying remake full video chunk {Index} for job {JobId}.", c.Index, job.Id);
                        }
                    }
                    await File.WriteAllTextAsync(okFlag, "ok", ct).ConfigureAwait(false);
                }

                chunkFiles[c.Index] = outChunk;
                var done = Interlocked.Increment(ref completed);
                await onChunkProgress((int)Math.Round((done / (double)chunkSpecs.Count) * 100.0)).ConfigureAwait(false);
            }
            finally
            {
                sem.Release();
            }
        });

        await Task.WhenAll(tasks).ConfigureAwait(false);

        var concatList = Path.Combine(chunksDir, "concat.txt");
        await File.WriteAllTextAsync(
            concatList,
            string.Join('\n', chunkFiles.Select(f => $"file '{f.Replace("\\", "/")}'")),
            Encoding.UTF8,
            ct).ConfigureAwait(false);

        var outMp4 = Path.Combine(jobDir, "full_1080p.mp4");
        await RunProcessAsync(ffmpegExe, [
            "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", concatList,
            "-i", masterWavPath,
            "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", "-shortest",
            outMp4
        ], jobDir, ct).ConfigureAwait(false);

        job.FullVideoPath = outMp4;
        job.FullDurationSeconds = Math.Round(totalSeconds, 2);
        job.FullSizeBytes = new FileInfo(outMp4).Length;
        job.AddLog($"Rendered full 1080p 16:9 MP4 ({job.FullSizeBytes / (1024.0 * 1024.0):F1} MB, {RemakeScriptPlanner.FormatMmSs(totalSeconds)}).");
    }

    public async Task RenderShortVideoAsync(RemakeDeliveryJob job, string masterWavPath, double totalSeconds, CancellationToken ct)
    {
        var (nodeExe, browserExe, ffmpegExe) = ResolveLocalTools();
        EnsureTools(nodeExe, browserExe);

        var jobDir = GetJobDirectory(job.Id);
        var scriptsDir = ExtractEmbeddedScripts(jobDir);
        var assetsDir = Path.Combine(jobDir, "assets");
        var bgAsset = !string.IsNullOrWhiteSpace(job.HeroBackdropPath) && File.Exists(job.HeroBackdropPath)
            ? Path.GetFileName(job.HeroBackdropPath)
            : string.Empty;

        var shortJobPath = Path.Combine(jobDir, "short_job.json");
        var outMp4 = Path.Combine(jobDir, "short_9x16.mp4");

        var payload = new
        {
            width = 1080,
            height = 1920,
            fps = ShortFps,
            totalDurationSec = totalSeconds,
            brandLabel = job.BrandLabel,
            bgAsset,
            scenes = job.ShortBeats.Select(b => new
            {
                id = b.Id,
                badge = b.Badge,
                headline = b.Headline,
                subline = b.Subline,
                accentHex = b.AccentHex,
                pathLabel = b.PathLabel,
                wrongLabel = b.WrongLabel,
                wrongValue = b.WrongValue,
                rightLabel = b.RightLabel,
                rightValue = b.RightValue,
                narration = b.Narration,
                speechStartSec = b.SpeechStartSeconds,
                speechDurationSec = b.SpeechDurationSeconds,
                sceneStartSec = b.SceneStartSeconds,
                sceneEndSec = b.SceneEndSeconds
            })
        };
        await File.WriteAllTextAsync(shortJobPath, JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, ct).ConfigureAwait(false);

        await RunProcessAsync(nodeExe!, [
            Path.Combine(scriptsDir, "remake-bridge.mjs"),
            "--mode", "video",
            "--html", Path.Combine(scriptsDir, "remake-stage.html"),
            "--script", Path.Combine(scriptsDir, "remake-short-renderer.js"),
            "--job", shortJobPath,
            "--browser", browserExe!,
            "--ffmpeg", ffmpegExe,
            "--assets", assetsDir,
            "--audio", masterWavPath,
            "--crf", "19",
            "--preset", "veryfast",
            "--out", outMp4
        ], jobDir, ct).ConfigureAwait(false);

        job.ShortVideoPath = outMp4;
        job.ShortDurationSeconds = Math.Round(totalSeconds, 2);
        job.ShortSizeBytes = new FileInfo(outMp4).Length;
        job.AddLog($"Rendered companion 9:16 Short MP4 ({job.ShortSizeBytes / (1024.0 * 1024.0):F1} MB, {totalSeconds:F1}s).");
    }

    private async Task MasterAudioTrackAsync(
        List<(string FilePath, double StartSec)> segments,
        double totalSeconds,
        string bgmPresetId,
        string outWavPath,
        bool isShort,
        CancellationToken ct)
    {
        var (_, _, ffmpegExe) = ResolveLocalTools();
        var workDir = Path.GetDirectoryName(outWavPath)!;
        var voiceWav = outWavPath + ".voice.wav";

        var vArgs = new List<string> { "-y", "-v", "error" };
        var filterParts = new List<string>();
        var labels = new List<string>();

        for (var i = 0; i < segments.Count; i++)
        {
            vArgs.Add("-i");
            vArgs.Add(segments[i].FilePath);
            var delayMs = Math.Max(0, (int)Math.Round(segments[i].StartSec * 1000.0));
            filterParts.Add(
                $"[{i}:a]aresample=48000,aformat=channel_layouts=stereo," +
                $"highpass=f=85,acompressor=threshold=-18dB:ratio=2.8:attack=10:release=120," +
                $"adelay={delayMs}|{delayMs}[v{i}]");
            labels.Add($"[v{i}]");
        }

        var totStr = totalSeconds.ToString("F3", CultureInfo.InvariantCulture);
        filterParts.Add(
            $"{string.Join("", labels)}amix=inputs={segments.Count}:duration=longest:dropout_transition=0:normalize=0," +
            $"apad=whole_dur={totStr},atrim=0:{totStr},volume=1.18[vout]");

        vArgs.AddRange(["-filter_complex", string.Join(";", filterParts), "-map", "[vout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", voiceWav]);
        await RunProcessAsync(ffmpegExe, vArgs, workDir, ct).ConfigureAwait(false);

        var theme = bgmCache.ResolveThemeByPresetId(bgmPresetId) ?? ProceduralSceneTheme.NeonCyberGrid3D;
        var (bgmPath, _) = await bgmCache.EnsurePresetWavAsync(theme, forceRefresh: false, ct).ConfigureAwait(false);

        var fadeOutStart = Math.Max(0, totalSeconds - (isShort ? 1.2 : 2.0)).ToString("F3", CultureInfo.InvariantCulture);
        var bgmVol = isShort ? "0.16" : "0.14";
        var mixFilter =
            $"[1:a]aloop=loop=-1:size=2000000,aresample=48000,aformat=channel_layouts=stereo," +
            $"atrim=0:{totStr},afade=t=in:st=0:d=0.8,afade=t=out:st={fadeOutStart}:d=1.2,volume={bgmVol}[bgmraw];" +
            $"[0:a]asplit=2[voice_main][voice_sc];" +
            $"[bgmraw][voice_sc]sidechaincompress=threshold=0.03:ratio=5:attack=35:release=300:makeup=1[bgm_duck];" +
            $"[voice_main][bgm_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=8[master]";

        await RunProcessAsync(ffmpegExe, [
            "-y", "-v", "error",
            "-i", voiceWav,
            "-i", bgmPath,
            "-filter_complex", mixFilter,
            "-map", "[master]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            outWavPath
        ], workDir, ct).ConfigureAwait(false);
    }

    private async Task NormalizeBackdrop1080Async(string srcPath, string destPath, CancellationToken ct)
    {
        var (_, _, ffmpegExe) = ResolveLocalTools();
        await RunProcessAsync(ffmpegExe, [
            "-y", "-v", "error", "-i", srcPath,
            "-vf", "crop=iw*0.82:ih*0.82:(iw-iw*0.82)/2:(ih-ih*0.82)/2,scale=1920:1080:flags=lanczos",
            "-frames:v", "1", destPath
        ], Path.GetDirectoryName(destPath)!, ct).ConfigureAwait(false);
    }

    private static string ExtractEmbeddedScripts(string jobDir)
    {
        var dir = Path.Combine(jobDir, "scripts");
        Directory.CreateDirectory(dir);
        var asm = Assembly.GetExecutingAssembly();
        var files = new[]
        {
            ("AnimStudio.RemakeAgent.remake-stage.html", "remake-stage.html"),
            ("AnimStudio.RemakeAgent.remake-bridge.mjs", "remake-bridge.mjs"),
            ("AnimStudio.RemakeAgent.remake-still-renderer.js", "remake-still-renderer.js"),
            ("AnimStudio.RemakeAgent.remake-full-renderer.js", "remake-full-renderer.js"),
            ("AnimStudio.RemakeAgent.remake-short-renderer.js", "remake-short-renderer.js"),
        };
        foreach (var (resName, fileName) in files)
        {
            var target = Path.Combine(dir, fileName);
            using var stream = asm.GetManifestResourceStream(resName)
                ?? throw new InvalidOperationException($"Missing embedded RemakeAgent resource: {resName}");
            using var fs = File.Create(target);
            stream.CopyTo(fs);
        }
        return dir;
    }

    private static void EnsureTools(string? nodeExe, string? browserExe)
    {
        if (string.IsNullOrWhiteSpace(nodeExe) || string.IsNullOrWhiteSpace(browserExe))
            throw new InvalidOperationException("Node.js and Edge/Chrome are required on this machine to render Remake Agent videos.");
    }

    private static async Task RunProcessAsync(string exe, IReadOnlyList<string> args, string workingDir, CancellationToken ct)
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
        foreach (var a in args) psi.ArgumentList.Add(a);

        using var proc = Process.Start(psi) ?? throw new InvalidOperationException($"Failed to start {exe}.");
        var stderrTask = proc.StandardError.ReadToEndAsync(ct);
        var stdoutTask = proc.StandardOutput.ReadToEndAsync(ct);
        await proc.WaitForExitAsync(ct).ConfigureAwait(false);
        var stderr = await stderrTask.ConfigureAwait(false);
        _ = await stdoutTask.ConfigureAwait(false);

        if (proc.ExitCode != 0)
            throw new InvalidOperationException($"{Path.GetFileName(exe)} exited with code {proc.ExitCode}: {(stderr.Length > 800 ? stderr[^800..] : stderr)}");
    }
}
