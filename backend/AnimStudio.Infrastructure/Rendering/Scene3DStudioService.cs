using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using AnimStudio.Infrastructure.Ai;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Media;
using AnimStudio.Application.Options;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Assets;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Media;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Converts uploaded images, uploaded videos, or downloaded YouTube clips into realistic 3D CGI
/// scenes (with character/prop/background replacement) animated through real WebGL2 3D depth-mesh camera motion.
/// </summary>
internal sealed class Scene3DStudioService(
    LiveHardwareProbe hardwareProbe,
    IWebGl3DDepthRenderer webglDepth,
    IRenderCapabilities renderCapabilities,
    IFfmpegRunner ffmpeg,
    IRenderWorkspaceFactory workspaces,
    IAiExecutor ai,
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> aiOptions,
    IOptions<IngestOptions> ingestOptions,
    YtDlpMediaDownloader ytDlp,
    AppDataPaths dataPaths,
    IStudioReferenceVaultService vault,
    IAssetRepository assets,
    IObjectStore objectStore,
    ILogger<Scene3DStudioService> logger,
    IGoogleModelCatalog? googleCatalog = null) : IScene3DStudioService
{
    private const int OutputFps = 24;
    private static readonly HttpClient VisionHttp = new() { Timeout = TimeSpan.FromSeconds(45) };

    private sealed record SceneTicket(
        string TicketId,
        string SourceType,
        string Title,
        string MediaPath,
        string? TempRootToClean,
        bool HasAudio,
        double DurationSeconds,
        IReadOnlyList<StoredFrame> Frames,
        DateTimeOffset CreatedAt);

    private sealed record StoredFrame(int Index, double TimestampSeconds, byte[] PngBytes);
    private sealed record CachedPreview(byte[] Bytes, string MimeType, DateTimeOffset CreatedAt);

    private static readonly ConcurrentDictionary<string, SceneTicket> Tickets = new(StringComparer.Ordinal);
    private static readonly ConcurrentDictionary<string, CachedPreview> Previews = new(StringComparer.Ordinal);

    public byte[]? GetPreviewImage(string token, out string mimeType)
    {
        SweepExpired();
        if (Previews.TryGetValue(token, out var entry))
        {
            mimeType = entry.MimeType;
            return entry.Bytes;
        }
        mimeType = AiImageValidator.Png;
        return null;
    }

    public async Task<Extract3DScenesResponse> ExtractScenesAsync(
        byte[]? uploadBytes,
        string? uploadFileName,
        string? sourceUrl,
        double startSeconds,
        int maxSeconds,
        int frameCount,
        CancellationToken ct)
    {
        if (!renderCapabilities.IsAvailable)
            throw new InvalidOperationException(renderCapabilities.UnavailableReason ?? "FFmpeg is required for scene extraction.");

        SweepExpired();
        var clampedCount = Math.Clamp(frameCount, 1, 4);
        var clampedStart = Math.Max(0, startSeconds);
        var clampedWindow = Math.Clamp(maxSeconds, 3, 30);

        if (!string.IsNullOrWhiteSpace(sourceUrl))
        {
            if (!ingestOptions.Value.AllowMediaDownload)
                throw new InvalidOperationException("URL media download is disabled in server configuration.");

            var validation = MediaSourceValidator.Validate(sourceUrl.Trim(), allowHttp: false);
            if (!validation.IsValid || validation.CanonicalUrl is null || validation.Platform is null)
                throw new InvalidOperationException(validation.ErrorMessage ?? "Enter a valid YouTube or supported video URL.");

            var ticketId = Guid.NewGuid().ToString("N");
            var workRoot = Path.Combine(dataPaths.Temp, "scene3d", ticketId);
            Directory.CreateDirectory(workRoot);

            var dlReq = new MediaDownloadRequest(Url: validation.CanonicalUrl, Format: "mp4", Resolution: "720p");
            var downloaded = await ytDlp.DownloadAsync(dlReq, new Uri(validation.CanonicalUrl), validation.Platform, workRoot, ct).ConfigureAwait(false);
            return await BuildTicketFromVideoFileAsync(ticketId, "youtube", downloaded.Title, downloaded.FilePath, workRoot, clampedStart, clampedWindow, clampedCount, ct).ConfigureAwait(false);
        }

        if (uploadBytes is null || uploadBytes.Length == 0)
            throw new InvalidOperationException("Upload a picture, a video file, or enter a YouTube URL.");

        var ticket = Guid.NewGuid().ToString("N");
        var root = Path.Combine(dataPaths.Temp, "scene3d", ticket);
        Directory.CreateDirectory(root);

        var imgMime = AiImageValidator.Sniff(uploadBytes);
        if (imgMime is not null)
        {
            var stored = new StoredFrame(0, 0, uploadBytes);
            var dto = new ExtractedSceneFrameDto(0, 0, $"data:{imgMime};base64,{Convert.ToBase64String(uploadBytes)}");
            Tickets[ticket] = new SceneTicket(ticket, "image", uploadFileName ?? "Uploaded Image", "", root, false, 6, [stored], DateTimeOffset.UtcNow);
            return new Extract3DScenesResponse(ticket, "image", uploadFileName, 6, false, [dto]);
        }

        var ext = Path.GetExtension(uploadFileName ?? ".mp4").ToLowerInvariant();
        if (ext is not (".mp4" or ".mov" or ".webm" or ".mkv")) ext = ".mp4";
        var videoPath = Path.Combine(root, $"source{ext}");
        await File.WriteAllBytesAsync(videoPath, uploadBytes, ct).ConfigureAwait(false);
        return await BuildTicketFromVideoFileAsync(ticket, "video", uploadFileName ?? "Uploaded Video", videoPath, root, clampedStart, clampedWindow, clampedCount, ct).ConfigureAwait(false);
    }

    public async Task<Scene3DBlueprint> AnalyzeSceneAsync(
        byte[]? imageBytes,
        string? ticketId,
        int frameIndex,
        CancellationToken ct)
    {
        byte[]? targetBytes = imageBytes;
        string? mime = targetBytes is not null ? AiImageValidator.Sniff(targetBytes) : null;

        if ((targetBytes is null || mime is null) && !string.IsNullOrWhiteSpace(ticketId) && Tickets.TryGetValue(ticketId, out var ticket))
        {
            var frame = ticket.Frames.FirstOrDefault(f => f.Index == frameIndex) ?? ticket.Frames.FirstOrDefault();
            if (frame is not null)
            {
                targetBytes = frame.PngBytes;
                mime = AiImageValidator.Sniff(targetBytes) ?? AiImageValidator.Png;
            }
        }

        if (targetBytes is null || targetBytes.Length == 0 || mime is null)
            throw new InvalidOperationException("Provide an image or extract scenes first before analyzing.");

        var analyzed = await TryAnalyzeWithGeminiVisionAsync(targetBytes, mime, ct).ConfigureAwait(false);
        if (analyzed is not null)
            return analyzed;

        return new Scene3DBlueprint(
            Characters: "Subject / person in foreground",
            ObjectsAndProps: "All objects, vehicles, cycles, and props from scene",
            Background: "Original environment, road/room, trees, buildings, and horizon",
            CameraAndLighting: "Matched perspective & natural studio illumination",
            PromptSummary: "Could not reach Gemini Vision analyzer; pre-filled general 3D preservation template (you can edit any field below).",
            AnalyzedBy: "template-fallback");
    }

    public async Task<ConvertTo3DResult> ConvertTo3DAsync(
        ConvertTo3DRequest request,
        string userId,
        CancellationToken ct)
    {
        if (!renderCapabilities.IsAvailable)
            throw new InvalidOperationException(renderCapabilities.UnavailableReason ?? "FFmpeg is not available.");

        var sw = Stopwatch.StartNew();
        var device = await hardwareProbe.ProbeAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var modelId = string.IsNullOrWhiteSpace(request.ModelId) ? "3d-cgi-webgl-recreate" : request.ModelId.Trim().ToLowerInvariant();
        var (width, height) = AnimatedFilterGraphBuilder.ResolveCanvas(request.Format, "720p");
        var totalDuration = Math.Clamp(request.DurationSeconds, 3, 24);
        var notes = new List<string>();

        // 1. Collect source frames (single image or selected keyframes from Video/YouTube ticket)
        var sourceFrames = ResolveSourceFrames(request, out var audioSourcePath);
        if (sourceFrames.Count == 0)
            throw new InvalidOperationException("Upload an image or extract video/YouTube frames before converting to 3D.");

        // 2. Instant Local WebGL2 3D Depth-Mesh mode (zero cloud AI calls)
        if (modelId == "webgl3d-instant-mesh")
        {
            var first = sourceFrames[0];
            var mime = AiImageValidator.Sniff(first.Bytes) ?? AiImageValidator.Png;
            var mp4 = await RenderSingleSceneMotionAsync(
                first.Bytes, mime, width, height, totalDuration, request.Camera3DMotion, request.DepthStrength, notes, ct).ConfigureAwait(false);
            mp4 = await MaybeMuxTicketAudioAsync(mp4, audioSourcePath, request.KeepOriginalAudio, first.Timestamp, totalDuration, ct).ConfigureAwait(false);
            sw.Stop();
            var usedWebGl = webglDepth.IsAvailable;
            return new ConvertTo3DResult(
                VideoResult: new AnimatedConversionResult(
                    Mp4Bytes: mp4,
                    ModelId: modelId,
                    ModelName: "WebGL2 3D Depth-Mesh Projector (Local)",
                    DeviceUsed: usedWebGl ? $"WebGL2 Edge/Chrome + {device.GpuName}" : $"CPU FFmpeg ({device.CpuName})",
                    EncoderUsed: usedWebGl ? "webgl2+libx264" : "libx264",
                    ElapsedMs: sw.ElapsedMilliseconds,
                    FramesGenerated: totalDuration * OutputFps,
                    DurationSeconds: totalDuration,
                    Notes: notes),
                PreviewImageToken: CachePreview(first.Bytes, mime),
                PromptUsed: "Local hardware WebGL2 200x200 displaced 3D mesh + depth lighting.");
        }

        // 3. Resolve optional Replacement Character & Background references
        var refs = new List<AiReferenceImage>();
        var charRef = await ResolveReplacementCharacterAsync(request, userId, ct).ConfigureAwait(false);
        var bgRef = ResolveOptionalImage(request.ReplacementBackgroundBytes);

        // 4. Multi-beat keyframe morph (2-3 action beats from a single image) OR per-scene 3D reconstruction (1..4 frames)
        var isMorphMode = modelId == "3d-cgi-keyframe-morph" && sourceFrames.Count == 1;
        var reconstructedFrames = new List<(byte[] Bytes, string Mime, double Timestamp)>();
        string lastPrompt = string.Empty;
        string? aiProviderLabel = null;
        var beatsToRun = isMorphMode ? 2 : sourceFrames.Count;

        for (var i = 0; i < beatsToRun; i++)
        {
            var src = sourceFrames[Math.Min(i, sourceFrames.Count - 1)];
            var srcMime = AiImageValidator.Sniff(src.Bytes) ?? AiImageValidator.Png;

            refs.Clear();
            refs.Add(new AiReferenceImage("scene-composition-to-recreate", src.Bytes, srcMime));
            if (charRef is not null)
                refs.Add(new AiReferenceImage("replacement-3d-character-identity", charRef.Value.Bytes, charRef.Value.Mime));
            if (bgRef is not null)
                refs.Add(new AiReferenceImage("replacement-3d-background", bgRef.Value.Bytes, bgRef.Value.Mime));

            lastPrompt = Scene3DPromptBuilder.BuildReconstructionPrompt(
                request,
                hasCharacterRefImage: charRef is not null,
                hasBackgroundRefImage: bgRef is not null,
                beatIndex: i,
                totalBeats: beatsToRun);

            var outcome = await ai.ImageAsync(new AiImageRequest
            {
                Prompt = lastPrompt,
                Width = width,
                Height = height,
                Seed = 42042, // Keep character face, outfit & cycle props coherent across shots
                BypassCache = true,
                ReferenceImages = [.. refs],
            }, new AiCallContext(UserId: userId), ct).ConfigureAwait(false);

            if (!outcome.IsSuccess || outcome.Value is null)
            {
                logger.LogWarning("3D CGI conversion beat {Idx} failed: {Msg}", i, outcome.Message ?? outcome.Reason.ToString());
                notes.Add($"Scene {i + 1}: {outcome.Message ?? outcome.Reason.ToString()}");
                if (i == 0)
                {
                    throw new InvalidOperationException(
                        $"Realistic 3D CGI conversion failed ({outcome.Message ?? outcome.Reason.ToString()}). Try 'WebGL2 3D Depth-Mesh (Local)' for offline 3D parallax.");
                }
                break;
            }

            var sniffed = AiImageValidator.Sniff(outcome.Value.Content) ?? outcome.Value.MimeType;
            aiProviderLabel ??= $"{outcome.Value.Provenance.ProviderId} ({outcome.Value.Provenance.Model})";
            reconstructedFrames.Add((outcome.Value.Content, sniffed, src.Timestamp));
        }

        var previewToken = CachePreview(reconstructedFrames[0].Bytes, reconstructedFrames[0].Mime);

        byte[] finalMp4;
        if (reconstructedFrames.Count == 1)
        {
            finalMp4 = await RenderSingleSceneMotionAsync(
                reconstructedFrames[0].Bytes,
                reconstructedFrames[0].Mime,
                width,
                height,
                totalDuration,
                request.Camera3DMotion,
                request.DepthStrength,
                notes,
                ct).ConfigureAwait(false);
        }
        else if (isMorphMode)
        {
            finalMp4 = await MorphFramesAsync(reconstructedFrames.Select(f => (f.Bytes, f.Mime)).ToList(), width, height, totalDuration, ct).ConfigureAwait(false);
        }
        else
        {
            finalMp4 = await RenderMultiScene3DSequenceAsync(
                reconstructedFrames, width, height, totalDuration, request.Camera3DMotion, request.DepthStrength, notes, ct).ConfigureAwait(false);
        }

        finalMp4 = await MaybeMuxTicketAudioAsync(finalMp4, audioSourcePath, request.KeepOriginalAudio, sourceFrames[0].Timestamp, totalDuration, ct).ConfigureAwait(false);
        sw.Stop();

        var webGlUsed = !isMorphMode && webglDepth.IsAvailable;
        var modelName = modelId switch
        {
            "3d-cgi-keyframe-morph" => "Realistic 3D CGI Action Morph (Gemini)",
            _ => webGlUsed ? "Realistic 3D CGI + WebGL2 3D Depth Mesh" : "Realistic 3D CGI + Cinema 3D Motion",
        };
        var deviceUsed = webGlUsed
            ? $"Cloud AI ({aiProviderLabel ?? "gemini-image"}) + WebGL2 ({device.GpuName})"
            : $"Cloud AI ({aiProviderLabel ?? "gemini-image"}) + {device.CpuName}";

        return new ConvertTo3DResult(
            VideoResult: new AnimatedConversionResult(
                Mp4Bytes: finalMp4,
                ModelId: modelId,
                ModelName: modelName,
                DeviceUsed: deviceUsed,
                EncoderUsed: webGlUsed ? "gemini+webgl2+libx264" : "gemini+libx264",
                ElapsedMs: sw.ElapsedMilliseconds,
                FramesGenerated: totalDuration * OutputFps,
                DurationSeconds: totalDuration,
                Notes: notes),
            PreviewImageToken: previewToken,
            PromptUsed: lastPrompt);
    }

    private async Task<Extract3DScenesResponse> BuildTicketFromVideoFileAsync(
        string ticketId,
        string sourceType,
        string? title,
        string videoPath,
        string tempRoot,
        double startSeconds,
        int maxWindowSeconds,
        int frameCount,
        CancellationToken ct)
    {
        var probeRes = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffprobe,
            WorkingDirectory = tempRoot,
            Arguments = ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", Path.GetFileName(videoPath)],
            Timeout = TimeSpan.FromSeconds(20),
            FailureExpected = true,
        }, progress: null, ct).ConfigureAwait(false);

        double totalDur = 10;
        bool hasAudio = false;
        if (probeRes.ExitCode == 0 && !string.IsNullOrWhiteSpace(probeRes.StdOut))
        {
            try
            {
                using var doc = JsonDocument.Parse(probeRes.StdOut);
                if (doc.RootElement.TryGetProperty("format", out var fmt)
                    && fmt.TryGetProperty("duration", out var durProp)
                    && double.TryParse(durProp.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var parsedDur))
                {
                    totalDur = Math.Max(1.0, parsedDur);
                }
                if (doc.RootElement.TryGetProperty("streams", out var streams) && streams.ValueKind == JsonValueKind.Array)
                {
                    foreach (var st in streams.EnumerateArray())
                    {
                        if (st.TryGetProperty("codec_type", out var ctProp) && ctProp.GetString() == "audio")
                            hasAudio = true;
                    }
                }
            }
            catch { /* default fallback */ }
        }

        var safeStart = Math.Min(startSeconds, Math.Max(0, totalDur - 1.0));
        var usableSpan = Math.Clamp(totalDur - safeStart, 1.0, maxWindowSeconds);
        var frames = new List<StoredFrame>();
        var dtos = new List<ExtractedSceneFrameDto>();

        for (var i = 0; i < frameCount; i++)
        {
            var ratio = frameCount == 1 ? 0.15 : (i + 0.5) / frameCount;
            var ts = Math.Round(safeStart + usableSpan * ratio, 2);
            var outPng = Path.Combine(tempRoot, $"frame_{i}.jpg");
            var exRes = await ffmpeg.RunAsync(new FfmpegInvocation
            {
                Tool = FfmpegTool.Ffmpeg,
                WorkingDirectory = tempRoot,
                Arguments =
                [
                    "-y",
                    "-ss", ts.ToString("0.##", CultureInfo.InvariantCulture),
                    "-i", Path.GetFileName(videoPath),
                    "-frames:v", "1",
                    "-vf", "scale='if(gte(iw,ih),min(iw,1280),-2)':'if(gte(iw,ih),-2,min(ih,1280))'",
                    "-q:v", "3",
                    Path.GetFileName(outPng),
                ],
                Timeout = TimeSpan.FromSeconds(30),
                FailureExpected = true,
            }, progress: null, ct).ConfigureAwait(false);

            if (exRes.ExitCode == 0 && File.Exists(outPng))
            {
                var bytes = await File.ReadAllBytesAsync(outPng, ct).ConfigureAwait(false);
                frames.Add(new StoredFrame(i, ts, bytes));
                dtos.Add(new ExtractedSceneFrameDto(i, ts, $"data:image/jpeg;base64,{Convert.ToBase64String(bytes)}"));
            }
        }

        if (frames.Count == 0)
            throw new InvalidOperationException("Could not extract any readable video frames from this source.");

        Tickets[ticketId] = new SceneTicket(
            ticketId,
            sourceType,
            title ?? "Scene Source",
            videoPath,
            tempRoot,
            hasAudio,
            totalDur,
            frames,
            DateTimeOffset.UtcNow);

        return new Extract3DScenesResponse(ticketId, sourceType, title, Math.Round(totalDur, 1), hasAudio, dtos);
    }

    private List<(byte[] Bytes, double Timestamp)> ResolveSourceFrames(ConvertTo3DRequest req, out string? audioSourcePath)
    {
        audioSourcePath = null;
        if (!string.IsNullOrWhiteSpace(req.TicketId) && Tickets.TryGetValue(req.TicketId, out var ticket))
        {
            if (ticket.HasAudio && !string.IsNullOrWhiteSpace(ticket.MediaPath) && File.Exists(ticket.MediaPath))
                audioSourcePath = ticket.MediaPath;

            var chosen = req.FrameIndices is { Count: > 0 }
                ? ticket.Frames.Where(f => req.FrameIndices.Contains(f.Index)).ToList()
                : ticket.Frames.ToList();
            if (chosen.Count == 0 && ticket.Frames.Count > 0)
                chosen = [ticket.Frames[0]];

            if (chosen.Count > 0)
                return chosen.Take(4).Select(f => (f.PngBytes, f.TimestampSeconds)).ToList();
        }

        if (req.SourceImageBytes is { Length: > 0 })
            return [(req.SourceImageBytes, 0d)];

        return [];
    }

    private async Task<(byte[] Bytes, string Mime)?> ResolveReplacementCharacterAsync(
        ConvertTo3DRequest req,
        string userId,
        CancellationToken ct)
    {
        var uploaded = ResolveOptionalImage(req.ReplacementCharacterBytes);
        if (uploaded is not null)
            return uploaded;

        if (!string.Equals(req.CharacterMode, "replace-vault", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(req.VaultCharacterId))
            return null;

        try
        {
            var chars = await vault.ListUserCharactersAsync(userId, ct).ConfigureAwait(false);
            var matched = chars.FirstOrDefault(c => string.Equals(c.Id, req.VaultCharacterId, StringComparison.Ordinal));
            var assetId = matched?.ClosedMouthAssetId ?? matched?.OpenMouthAssetId;
            if (string.IsNullOrWhiteSpace(assetId)) return null;

            var asset = await assets.GetAsync(assetId, ct).ConfigureAwait(false);
            if (asset is null || string.IsNullOrWhiteSpace(asset.StorageKey)) return null;

            await using var stream = await objectStore.OpenAsync(asset.StorageKey, ct).ConfigureAwait(false);
            if (stream is null) return null;

            using var ms = new MemoryStream();
            await stream.CopyToAsync(ms, ct).ConfigureAwait(false);
            var bytes = ms.ToArray();
            var mime = AiImageValidator.Sniff(bytes);
            return mime is null ? null : (bytes, mime);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Could not load Creative Vault character '{Id}'.", req.VaultCharacterId);
            return null;
        }
    }

    private static (byte[] Bytes, string Mime)? ResolveOptionalImage(byte[]? raw)
    {
        if (raw is not { Length: > 0 }) return null;
        var mime = AiImageValidator.Sniff(raw);
        return mime is null ? null : (raw, mime);
    }

    private async Task<byte[]> RenderSingleSceneMotionAsync(
        byte[] imageBytes,
        string mime,
        int width,
        int height,
        int durationSeconds,
        string cameraMode,
        double depthStrength,
        List<string> notes,
        CancellationToken ct)
    {
        if (webglDepth.IsAvailable)
        {
            try
            {
                return await webglDepth.RenderImageDepthMp4Async(
                    imageBytes, mime, width, height, OutputFps, durationSeconds, cameraMode, depthStrength, ct).ConfigureAwait(false);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "WebGL2 3D depth mesh failed; falling back to FFmpeg zoompan motion.");
                notes.Add($"WebGL2 fallback ({ex.Message}).");
            }
        }

        // Graceful CPU fallback when Edge/Chrome headless isn't present
        var ext = mime == AiImageValidator.Jpeg ? ".jpg" : mime == AiImageValidator.WebP ? ".webp" : ".png";
        var graph = AnimatedFilterGraphBuilder.BuildImageFilterGraph("ffmpeg-kenburns-vfx", "zoom-in", 0.22, width, height, OutputFps, durationSeconds);
        return await RunSingleImageFfmpegAsync(imageBytes, ext, graph, durationSeconds, ct).ConfigureAwait(false);
    }

    private async Task<byte[]> RenderMultiScene3DSequenceAsync(
        List<(byte[] Bytes, string Mime, double Timestamp)> frames,
        int width,
        int height,
        int totalDurationSeconds,
        string cameraMode,
        double depthStrength,
        List<string> notes,
        CancellationToken ct)
    {
        var perSceneSecs = Math.Max(3, (int)Math.Ceiling((double)totalDurationSeconds / frames.Count));
        string[] camModes = [cameraMode, "3d-dolly-push", "3d-tracking-pan", "3d-hero-sweep"];
        var clipBytesList = new List<byte[]>(frames.Count);

        for (var i = 0; i < frames.Count; i++)
        {
            var clip = await RenderSingleSceneMotionAsync(
                frames[i].Bytes,
                frames[i].Mime,
                width,
                height,
                perSceneSecs,
                camModes[i % camModes.Length],
                depthStrength,
                notes,
                ct).ConfigureAwait(false);
            clipBytesList.Add(clip);
        }

        if (clipBytesList.Count == 1)
            return clipBytesList[0];

        await using var ws = await workspaces.CreateAsync($"3d-join-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var args = new List<string> { "-y" };
        var fadeSecs = 0.5;
        var sb = new StringBuilder();

        for (var i = 0; i < clipBytesList.Count; i++)
        {
            var rel = $"clips/c{i}.mp4";
            await File.WriteAllBytesAsync(ws.Resolve(rel), clipBytesList[i], ct).ConfigureAwait(false);
            args.Add("-i");
            args.Add(rel);
        }

        var prev = "[0:v]";
        for (var i = 1; i < clipBytesList.Count; i++)
        {
            var offset = Math.Max(0.5, i * (perSceneSecs - fadeSecs));
            var outLbl = i == clipBytesList.Count - 1 ? "[v]" : $"[xf{i}]";
            sb.Append(FormattableString.Invariant($"{prev}[{i}:v]xfade=transition=smoothleft:duration={fadeSecs:0.00}:offset={offset:0.00}{outLbl}"));
            if (i < clipBytesList.Count - 1) sb.Append(';');
            prev = outLbl;
        }

        var outRel = "out/joined3d.mp4";
        args.AddRange(
        [
            "-filter_complex", sb.ToString(),
            "-map", "[v]",
            "-an",
            "-t", totalDurationSeconds.ToString(),
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "19",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            outRel
        ]);

        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = args,
            Timeout = TimeSpan.FromMinutes(2),
        }, progress: null, ct).ConfigureAwait(false);

        if (res.ExitCode != 0)
            throw new InvalidOperationException($"Joining 3D scene shots failed (exit {res.ExitCode}): {res.StderrTail}");

        return await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
    }

    private async Task<byte[]> MorphFramesAsync(
        IReadOnlyList<(byte[] Bytes, string Mime)> frames,
        int width,
        int height,
        int totalDurationSeconds,
        CancellationToken ct)
    {
        await using var ws = await workspaces.CreateAsync($"3d-morph-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var args = new List<string> { "-y" };
        for (var i = 0; i < frames.Count; i++)
        {
            var ext = frames[i].Mime == AiImageValidator.Jpeg ? ".jpg" : ".png";
            var rel = $"in/b{i}{ext}";
            await File.WriteAllBytesAsync(ws.Resolve(rel), frames[i].Bytes, ct).ConfigureAwait(false);
            args.Add("-i");
            args.Add(rel);
        }

        var graph = AnimatedFilterGraphBuilder.BuildKeyframeMorphFilterGraph(frames.Count, width, height, OutputFps, totalDurationSeconds, 0.25);
        var outRel = "out/morph3d.mp4";
        args.AddRange(["-filter_complex", graph, "-map", "[v]", "-an", "-t", totalDurationSeconds.ToString(), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outRel]);

        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = args,
            Timeout = TimeSpan.FromMinutes(2),
        }, progress: null, ct).ConfigureAwait(false);

        if (res.ExitCode != 0)
            throw new InvalidOperationException($"3D keyframe morph failed (exit {res.ExitCode}): {res.StderrTail}");

        return await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
    }

    private async Task<byte[]> RunSingleImageFfmpegAsync(
        byte[] imageBytes,
        string ext,
        string filterGraph,
        int durationSeconds,
        CancellationToken ct)
    {
        await using var ws = await workspaces.CreateAsync($"3d-fallback-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var inRel = $"in/src{ext}";
        var outRel = "out/fb.mp4";
        await File.WriteAllBytesAsync(ws.Resolve(inRel), imageBytes, ct).ConfigureAwait(false);

        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = ["-y", "-i", inRel, "-filter_complex", filterGraph, "-map", "[v]", "-an", "-t", durationSeconds.ToString(), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outRel],
            Timeout = TimeSpan.FromMinutes(2),
        }, progress: null, ct).ConfigureAwait(false);

        if (res.ExitCode != 0)
            throw new InvalidOperationException($"FFmpeg 3D fallback failed (exit {res.ExitCode}): {res.StderrTail}");

        return await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
    }

    private async Task<byte[]> MaybeMuxTicketAudioAsync(
        byte[] mp4Bytes,
        string? audioSourcePath,
        bool keepOriginalAudio,
        double startSeconds,
        int durationSeconds,
        CancellationToken ct)
    {
        if (!keepOriginalAudio || string.IsNullOrWhiteSpace(audioSourcePath) || !File.Exists(audioSourcePath))
            return mp4Bytes;

        await using var ws = await workspaces.CreateAsync($"3d-mux-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var vidRel = "in/video.mp4";
        var audRel = $"in/audio{Path.GetExtension(audioSourcePath)}";
        var outRel = "out/muxed.mp4";

        await File.WriteAllBytesAsync(ws.Resolve(vidRel), mp4Bytes, ct).ConfigureAwait(false);
        await File.WriteAllBytesAsync(ws.Resolve(audRel), await File.ReadAllBytesAsync(audioSourcePath, ct).ConfigureAwait(false), ct).ConfigureAwait(false);

        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments =
            [
                "-y",
                "-i", vidRel,
                "-ss", Math.Max(0, startSeconds).ToString("0.##", CultureInfo.InvariantCulture),
                "-t", durationSeconds.ToString(),
                "-i", audRel,
                "-map", "0:v:0",
                "-map", "1:a?",
                "-c:v", "copy",
                "-c:a", "aac",
                "-shortest",
                "-movflags", "+faststart",
                outRel
            ],
            Timeout = TimeSpan.FromSeconds(45),
            FailureExpected = true,
        }, progress: null, ct).ConfigureAwait(false);

        return res.ExitCode == 0 && File.Exists(ws.Resolve(outRel))
            ? await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false)
            : mp4Bytes;
    }

    private async Task<Scene3DBlueprint?> TryAnalyzeWithGeminiVisionAsync(byte[] imageBytes, string mime, CancellationToken ct)
    {
        var keys = new List<string>();
        var seenKeys = new HashSet<string>(StringComparer.Ordinal);
        foreach (var pidName in new[] { KnownAiProviders.Gemini, KnownAiProviders.GeminiImage, KnownAiProviders.GeminiTts })
        {
            if (!AiProviderId.TryParse(pidName, out var pid)) continue;
            var candidates = await secrets.GetSecretCandidatesAsync(pid, ct).ConfigureAwait(false);
            foreach (var candidate in candidates)
            {
                if (!string.IsNullOrWhiteSpace(candidate.Secret) && seenKeys.Add(candidate.Secret))
                    keys.Add(candidate.Secret);
            }
        }
        if (keys.Count == 0)
            return null;

        var configuredModel = aiOptions.CurrentValue.Providers.TryGetValue(KnownAiProviders.Gemini, out var opts) && !string.IsNullOrWhiteSpace(opts.Model)
            ? opts.Model.Trim()
            : null;

        IReadOnlyList<string> candidateModels;
        if (googleCatalog is not null)
        {
            candidateModels = await googleCatalog
                .GetCandidateModelsAsync(GoogleModelCapability.Text, configuredModel, ct: ct)
                .ConfigureAwait(false);
        }
        else
        {
            var offline = new List<string>();
            if (!IGoogleModelCatalog.IsAutoModel(configuredModel) && !GoogleModelCatalog.IsKnownDeprecatedId(configuredModel!, GoogleModelCapability.Text))
                offline.Add(configuredModel!);
            foreach (var fallback in new[] { "gemini-3.8-flash", "gemini-4-carbon", "gemini-3.5-flash-lite" })
            {
                if (!offline.Contains(fallback, StringComparer.OrdinalIgnoreCase))
                    offline.Add(fallback);
            }
            candidateModels = offline;
        }

        foreach (var model in candidateModels.Take(4))
        {
            foreach (var apiKey in keys)
            {
                try
                {
                    var url = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:generateContent";
                    var payload = new
                    {
                        contents = new[]
                        {
                            new
                            {
                                parts = new object[]
                                {
                                    new { inline_data = new { mime_type = mime, data = Convert.ToBase64String(imageBytes) } },
                                    new
                                    {
                                        text = "Analyze this scene so it can be recreated as an original 3D animated scene with optional element swaps. Return ONLY strict JSON with exact keys: " +
                                               "{\"characters\":\"description of every person/character and pose\",\"objectsAndProps\":\"every object, vehicle, bicycle/cycle, prop and exact placement\",\"background\":\"road, building, sky, trees or interior layout\",\"cameraAndLighting\":\"camera framing, angle and sunlight/mood\",\"promptSummary\":\"1 sentence summary\"}."
                                    }
                                }
                            }
                        },
                        generationConfig = new { temperature = 0.2, responseMimeType = "application/json" }
                    };

                    using var msg = new HttpRequestMessage(HttpMethod.Post, url)
                    {
                        Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                    };
                    msg.Headers.Add("x-goog-api-key", apiKey);

                    using var res = await VisionHttp.SendAsync(msg, ct).ConfigureAwait(false);
                    if (!res.IsSuccessStatusCode)
                    {
                        if (res.StatusCode == HttpStatusCode.NotFound)
                        {
                            googleCatalog?.MarkUnavailable(model);
                            break;
                        }

                        if (res.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or HttpStatusCode.TooManyRequests)
                            continue;

                        break;
                    }

                    var raw = await res.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                    using var doc = JsonDocument.Parse(raw);
                    var text = doc.RootElement.GetProperty("candidates")[0]
                        .GetProperty("content").GetProperty("parts")[0]
                        .GetProperty("text").GetString();
                    if (string.IsNullOrWhiteSpace(text)) break;

                    var cleanJson = text.Trim().Trim('`');
                    if (cleanJson.StartsWith("json", StringComparison.OrdinalIgnoreCase))
                        cleanJson = cleanJson[4..].Trim();

                    using var parsed = JsonDocument.Parse(cleanJson);
                    var root = parsed.RootElement;
                    return new Scene3DBlueprint(
                        Characters: root.TryGetProperty("characters", out var ch) ? ch.GetString() ?? "" : "",
                        ObjectsAndProps: root.TryGetProperty("objectsAndProps", out var ob) ? ob.GetString() ?? "" : "",
                        Background: root.TryGetProperty("background", out var bg) ? bg.GetString() ?? "" : "",
                        CameraAndLighting: root.TryGetProperty("cameraAndLighting", out var cam) ? cam.GetString() ?? "" : "",
                        PromptSummary: root.TryGetProperty("promptSummary", out var ps) ? ps.GetString() ?? "" : "",
                        AnalyzedBy: $"gemini ({model})");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogDebug(ex, "Gemini Vision scene inspection failed on model {Model}.", model);
                    break;
                }
            }
        }

        return null;
    }

    private static string CachePreview(byte[] bytes, string mime)
    {
        var token = Guid.NewGuid().ToString("N");
        Previews[token] = new CachedPreview(bytes, mime, DateTimeOffset.UtcNow);
        return token;
    }

    private static void SweepExpired()
    {
        var cutoff = DateTimeOffset.UtcNow.AddMinutes(-30);
        foreach (var kv in Previews.Where(x => x.Value.CreatedAt < cutoff).ToList())
            Previews.TryRemove(kv.Key, out _);

        foreach (var kv in Tickets.Where(x => x.Value.CreatedAt < cutoff).ToList())
        {
            if (Tickets.TryRemove(kv.Key, out var removed) && !string.IsNullOrWhiteSpace(removed.TempRootToClean))
            {
                try { if (Directory.Exists(removed.TempRootToClean)) Directory.Delete(removed.TempRootToClean, recursive: true); } catch { }
            }
        }
    }
}
