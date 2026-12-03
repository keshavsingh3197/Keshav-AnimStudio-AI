using System.Diagnostics;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Ffmpeg;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Orchestrates live device/model inspection and multi-model Video-to-Animated &amp; Image-to-Animated conversions
/// so users can benchmark local FFmpeg/QuickSync models against multimodal Gemini animation keyframing.
/// </summary>
internal sealed class AnimatedMediaLabService(
    LiveHardwareProbe hardwareProbe,
    IRenderCapabilities renderCapabilities,
    IFfmpegRunner ffmpeg,
    IRenderWorkspaceFactory workspaces,
    IImageAnimationRenderer imageAnimator,
    IWebGl3DDepthRenderer webglDepth,
    IAiExecutor ai,
    IAiProviderRegistry aiRegistry,
    ILogger<AnimatedMediaLabService> logger) : IAnimatedMediaLabService
{
    private const int DefaultFps = 24;

    public async Task<DeviceAndModelsSnapshot> ProbeDeviceAndModelsAsync(bool forceRefresh, CancellationToken ct)
    {
        var device = await hardwareProbe.ProbeAsync(forceRefresh, ct).ConfigureAwait(false);
        var fc = renderCapabilities as FfmpegCapabilities;
        var hasHwEncode = !string.IsNullOrWhiteSpace(fc?.BestHardwareEncoder);
        var hwEncoderName = fc?.BestHardwareEncoder ?? "None";

        var imageChain = aiRegistry.ImageChain();
        var geminiProvider = imageChain.FirstOrDefault(p => p.Id.Value.Contains("gemini", StringComparison.OrdinalIgnoreCase));
        var fallbackImageProvider = imageChain.FirstOrDefault();
        var imageAiAvailable = imageChain.Count > 0;
        var activeAiProvider = geminiProvider ?? fallbackImageProvider;

        var models = new List<AnimationModelInfo>
        {
            // ---- VIDEO -> ANIMATED MODELS ----
            new(
                Id: "ffmpeg-cel-anime",
                Name: "Anime Cel Shader (FFmpeg)",
                Mode: "video",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads, libx264)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: device.FfmpegAvailable ? null : "Install FFmpeg 7+ on PATH or Ffmpeg:FfmpegPath.",
                SpeedTier: "Fast (~2-6s)",
                Description: "Smooths skin/surfaces into flat anime cel shading with crisp dark ink outlines and saturated colors.",
                Tags: ["Local", "2D Anime", "Preserves Audio"]),
            new(
                Id: "ffmpeg-3d-cartoon",
                Name: "3D Cartoon Bloom (FFmpeg)",
                Mode: "video",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads, libx264)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Fast (~2-6s)",
                Description: "Applies multi-pass surface smoothing, vivid Pix-style lighting contrast, and soft atmospheric screen bloom.",
                Tags: ["Local", "3D Stylized", "Soft Bloom"]),
            new(
                Id: "ffmpeg-comic-ink",
                Name: "Comic Bold Ink (FFmpeg)",
                Mode: "video",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads, libx264)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Fast (~2-5s)",
                Description: "High-contrast graphic novel contours with deep curved edge detection and punchy primary colors.",
                Tags: ["Local", "Comic / Manga", "Bold Ink"]),
            new(
                Id: "ffmpeg-devotional-glow",
                Name: "Devotional Aura & Cel (FFmpeg)",
                Mode: "video",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads, libx264)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Fast (~3-7s)",
                Description: "Warm golden highlights combined with cel ink edges and soft divine glow tailored for Pauranik / Bhakti clips.",
                Tags: ["Local", "Bhakti / Aura", "Warm Gold"]),
            new(
                Id: "ffmpeg-qsv-anime",
                Name: $"Hardware GPU Cel ({hwEncoderName})",
                Mode: "video",
                EngineFamily: hasHwEncode ? "GPU Hardware Encode" : "No HW Encoder",
                DeviceTarget: hasHwEncode ? $"{device.GpuName} ({hwEncoderName})" : "Hardware encoder unavailable",
                Available: device.FfmpegAvailable && hasHwEncode,
                Status: device.FfmpegAvailable && hasHwEncode ? "Ready" : "Requires GPU Encoder",
                UnavailableReason: hasHwEncode ? null : "Neither NVIDIA NVENC, Intel QSV, nor Apple VideoToolbox was detected.",
                SetupHint: hasHwEncode ? null : "Enable Intel QuickSync / NVIDIA driver support for hardware encoding.",
                SpeedTier: "Hardware Benchmark",
                Description: "Runs the Anime Cel stylization encoded through your GPU hardware pipeline so you can benchmark GPU vs CPU.",
                Tags: ["GPU Encode", hwEncoderName, "Benchmark"]),
            new(
                Id: "comfyui-vid2vid",
                Name: "ComfyUI AnimateDiff Vid2Vid",
                Mode: "video",
                EngineFamily: "ComfyUI Local Diffusion",
                DeviceTarget: device.ComfyUiReachable
                    ? (device.ComfyUiSummary ?? "Local ComfyUI :8188")
                    : $"Local :8188 ({device.GpuName})",
                Available: device.ComfyUiReachable,
                Status: device.ComfyUiReachable ? "Ready" : "Offline (Needs ComfyUI + GPU)",
                UnavailableReason: device.ComfyUiReachable
                    ? null
                    : $"ComfyUI is not running on :8188; this machine has {device.GpuName} (no CUDA GPU).",
                SetupHint: "Start ComfyUI on port 8188 on a CUDA GPU host or connect a GCP Cloud GPU VM.",
                SpeedTier: "GPU Diffusion",
                Description: "Full temporal AI diffusion Video-to-Video stylization via ComfyUI AnimateDiff / ControlNet workflow.",
                Tags: ["AI Diffusion", "Requires :8188"]),

            // ---- IMAGE -> ANIMATED MODELS ----
            new(
                Id: "gemini-keyframe-morph",
                Name: "Gemini Multimodal Keyframe Morph",
                Mode: "image",
                EngineFamily: "Google Cloud AI + FFmpeg",
                DeviceTarget: activeAiProvider is not null
                    ? $"Cloud ({activeAiProvider.Id.Value}) + {device.CpuName}"
                    : "No AI image provider configured",
                Available: device.FfmpegAvailable && imageAiAvailable,
                Status: device.FfmpegAvailable && imageAiAvailable ? "Cloud Ready" : "Needs AI Image Key",
                UnavailableReason: imageAiAvailable
                    ? renderCapabilities.UnavailableReason
                    : "No enabled/configured image AI provider (configure gemini-image in Admin).",
                SetupHint: imageAiAvailable ? null : "Add a Gemini API key in Admin -> AI Providers (gemini-image).",
                SpeedTier: "Cloud AI (~8-20s)",
                Description: "Uses Gemini multimodal image generation with your uploaded picture as reference to paint multiple animated progression keyframes and morph them with smooth camera motion.",
                Tags: ["Cloud AI", "Prompt-Driven", "Multi-Keyframe"]),
            new(
                Id: "ffmpeg-anime-motion",
                Name: "Anime Cel Restyle + Motion (FFmpeg)",
                Mode: "image",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Instant (~1-3s)",
                Description: "Restyles any photo or portrait into Anime Cel shading + ink contours and renders smooth cinema camera motion.",
                Tags: ["Local", "2D Anime", "Instant"]),
            new(
                Id: "ffmpeg-comic-motion",
                Name: "Comic Ink Restyle + Motion (FFmpeg)",
                Mode: "image",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Instant (~1-3s)",
                Description: "Applies bold comic-book outlines and vivid punchy lighting to your picture alongside smooth motion.",
                Tags: ["Local", "Comic Ink", "Instant"]),
            new(
                Id: "ffmpeg-kenburns-vfx",
                Name: "Cinema Ken Burns + Glow VFX (FFmpeg)",
                Mode: "image",
                EngineFamily: "FFmpeg CPU",
                DeviceTarget: $"{device.CpuName} ({device.LogicalCores} threads)",
                Available: device.FfmpegAvailable,
                Status: device.FfmpegAvailable ? "Ready" : "Unavailable",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Instant (~1-3s)",
                Description: "Preserves original image fidelity with crisp 2x supersampled camera zoom/pan, warm glow, and vignette.",
                Tags: ["Local", "Photoreal", "Supersampled"]),
            new(
                Id: "ffmpeg-qsv-motion",
                Name: $"GPU Hardware Restyle + Motion ({hwEncoderName})",
                Mode: "image",
                EngineFamily: hasHwEncode ? "GPU Hardware Encode" : "No HW Encoder",
                DeviceTarget: hasHwEncode ? $"{device.GpuName} ({hwEncoderName})" : "Hardware encoder unavailable",
                Available: device.FfmpegAvailable && hasHwEncode,
                Status: device.FfmpegAvailable && hasHwEncode ? "Ready" : "Requires GPU Encoder",
                UnavailableReason: hasHwEncode ? null : "Hardware video encoder not detected on this host.",
                SetupHint: null,
                SpeedTier: "Hardware Benchmark",
                Description: "Encodes the Anime Cel image-to-motion animation using your GPU hardware encoder for latency comparison.",
                Tags: ["GPU Encode", hwEncoderName]),
            new(
                Id: "comfyui-img2vid",
                Name: "ComfyUI Stable Video Diffusion / Wan",
                Mode: "image",
                EngineFamily: "ComfyUI Local Diffusion",
                DeviceTarget: device.ComfyUiReachable
                    ? (device.ComfyUiSummary ?? "Local ComfyUI :8188")
                    : $"Offline ({device.GpuName})",
                Available: device.ComfyUiReachable,
                Status: device.ComfyUiReachable ? "Ready" : "Offline (Needs CUDA + ComfyUI)",
                UnavailableReason: device.ComfyUiReachable
                    ? null
                    : $"Local ComfyUI (:8188) is not reachable; detected GPU '{device.GpuName}' lacks CUDA.",
                SetupHint: "Start ComfyUI on a CUDA GPU machine at http://127.0.0.1:8188.",
                SpeedTier: "GPU Diffusion",
                Description: "Neural Image-to-Video synthesis (SVD / Wan2.1) hosted through ComfyUI.",
                Tags: ["AI Video", "Requires :8188"]),
            new(
                Id: "cloud-gpu-wan21",
                Name: "GCP Cloud GPU (Wan2.1 / SVD VM)",
                Mode: "image",
                EngineFamily: "Remote Cloud GPU",
                DeviceTarget: device.CloudGpuStatus ?? "Not connected",
                Available: device.CloudGpuConnected,
                Status: device.CloudGpuConnected ? "VM Running" : "VM Offline / Not Connected",
                UnavailableReason: device.CloudGpuConnected
                    ? null
                    : $"Cloud GPU VM state is '{device.CloudGpuStatus}'. Start it on Admin -> Cloud GPU to enable remote GPU inference.",
                SetupHint: "Open Admin -> Cloud GPU to connect & start your L4/T4 worker VM.",
                SpeedTier: "Cloud GPU",
                Description: "Offloads heavy neural video diffusion to your on-demand GCP L4/T4 GPU instance.",
                Tags: ["GCP VM", "Neural Video"]),

            // ---- SCENE & ELEMENT-SWAP 3D MODELS (Image / YouTube -> 3D CGI + WebGL2) ----
            new(
                Id: "3d-cgi-webgl-recreate",
                Name: "Realistic 3D CGI + WebGL2 Depth Mesh",
                Mode: "3d",
                EngineFamily: "Gemini 3D CGI + WebGL2",
                DeviceTarget: webglDepth.IsAvailable && imageAiAvailable
                    ? $"Cloud ({activeAiProvider?.Id.Value ?? "gemini"}) + WebGL2 ({device.GpuName})"
                    : "Requires AI Image + WebGL2",
                Available: device.FfmpegAvailable && imageAiAvailable,
                Status: device.FfmpegAvailable && imageAiAvailable ? "Ready (AI + 3D)" : "Needs AI Key",
                UnavailableReason: imageAiAvailable ? renderCapabilities.UnavailableReason : "Configure Gemini AI key for 3D CGI re-creation.",
                SetupHint: imageAiAvailable ? null : "Configure gemini-image in Admin -> AI Providers.",
                SpeedTier: "Studio 3D (~12-25s)",
                Description: "Converts any photo or YouTube scene into realistic Pixar/UE5 3D CGI characters, props (cycles/objects) & background while replacing characters on demand, animated in real WebGL2 3D depth space.",
                Tags: ["3D Characters", "3D Props & BG", "Zero Replication"]),
            new(
                Id: "3d-cgi-keyframe-morph",
                Name: "Realistic 3D CGI Action Sequence",
                Mode: "3d",
                EngineFamily: "Gemini Multi-Beat 3D CGI",
                DeviceTarget: imageAiAvailable
                    ? $"Cloud ({activeAiProvider?.Id.Value ?? "gemini"}) + {device.CpuName}"
                    : "No AI image provider configured",
                Available: device.FfmpegAvailable && imageAiAvailable,
                Status: device.FfmpegAvailable && imageAiAvailable ? "Cloud Ready" : "Needs AI Key",
                UnavailableReason: imageAiAvailable ? renderCapabilities.UnavailableReason : "Configure Gemini AI key in Admin.",
                SetupHint: null,
                SpeedTier: "Studio 3D (~18-35s)",
                Description: "Renders sequential continuous 3D CGI motion beats keeping replaced characters, vehicles/cycles & 3D environment locked.",
                Tags: ["3D Character Swap", "Continuous Action"]),
            new(
                Id: "webgl3d-instant-mesh",
                Name: "WebGL2 3D Depth-Mesh Projector (Local)",
                Mode: "3d",
                EngineFamily: webglDepth.IsAvailable ? "Headless Edge WebGL2 GPU" : "FFmpeg Fallback",
                DeviceTarget: webglDepth.IsAvailable ? $"WebGL2 ({device.GpuName})" : $"{device.CpuName} (FFmpeg)",
                Available: device.FfmpegAvailable,
                Status: webglDepth.IsAvailable ? "Local WebGL2 Ready" : "FFmpeg Fallback",
                UnavailableReason: renderCapabilities.UnavailableReason,
                SetupHint: null,
                SpeedTier: "Fast Local (~3-8s)",
                Description: "Zero AI cost: builds an aligned depth relief mesh (200x200 triangles) inside Edge/Chrome WebGL2 with genuine 3D camera orbit & directional lighting.",
                Tags: ["Local GPU", "WebGL2 3D", "Free"]),
        };

        return new DeviceAndModelsSnapshot(device, models);
    }

    public async Task<AnimatedConversionResult> ConvertVideoToAnimatedAsync(
        VideoToAnimatedRequest request,
        AiCallContext aiContext,
        CancellationToken ct)
    {
        if (!renderCapabilities.IsAvailable)
            throw new InvalidOperationException(renderCapabilities.UnavailableReason ?? "FFmpeg is not available on this host.");

        var normalizedModel = request.ModelId?.Trim().ToLowerInvariant() ?? "ffmpeg-cel-anime";
        if (normalizedModel is "comfyui-vid2vid")
            throw new InvalidOperationException("ComfyUI AnimateDiff Vid2Vid requires a running ComfyUI server with an AnimateDiff workflow on port 8188.");

        var sw = Stopwatch.StartNew();
        var device = await hardwareProbe.ProbeAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var fc = renderCapabilities as FfmpegCapabilities;
        var useHw = (normalizedModel == "ffmpeg-qsv-anime" || request.PreferHardwareEncoder)
                    && !string.IsNullOrWhiteSpace(fc?.BestHardwareEncoder);

        if (normalizedModel == "ffmpeg-qsv-anime" && string.IsNullOrWhiteSpace(fc?.BestHardwareEncoder))
            throw new InvalidOperationException("No hardware video encoder (NVENC / QSV / VideoToolbox) is available on this host.");

        var encoder = useHw ? fc!.BestHardwareEncoder! : "libx264";
        var ext = SanitizeExtension(request.Extension, ".mp4");
        var maxSecs = Math.Clamp(request.MaxSeconds, 2, 45);
        var filterGraph = AnimatedFilterGraphBuilder.BuildVideoFilterGraph(normalizedModel, request.Resolution, request.Intensity);

        await using var ws = await workspaces.CreateAsync($"anim-vid-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var inRel = $"in/source{ext}";
        var outRel = "out/animated.mp4";
        await File.WriteAllBytesAsync(ws.Resolve(inRel), request.VideoBytes, ct).ConfigureAwait(false);

        var args = BuildVideoFfmpegArgs(inRel, outRel, filterGraph, encoder, maxSecs, request.IncludeAudio);
        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = args,
            Timeout = TimeSpan.FromMinutes(3),
            FailureExpected = useHw,
        }, progress: null, ct).ConfigureAwait(false);

        var notes = new List<string>();
        if (res.ExitCode != 0 && useHw)
        {
            // Hardware encoder rejected an input pixel/driver constraint; retry transparently with CPU libx264 and record note.
            logger.LogWarning("Hardware encoder {Encoder} exited {Code}; falling back to CPU libx264.", encoder, res.ExitCode);
            notes.Add($"Hardware encoder {encoder} failed on this clip (exit {res.ExitCode}); fell back to CPU libx264.");
            encoder = "libx264";
            args = BuildVideoFfmpegArgs(inRel, outRel, filterGraph, encoder, maxSecs, request.IncludeAudio);
            res = await ffmpeg.RunAsync(new FfmpegInvocation
            {
                Tool = FfmpegTool.Ffmpeg,
                WorkingDirectory = ws.RootPath,
                Arguments = args,
                Timeout = TimeSpan.FromMinutes(3),
            }, progress: null, ct).ConfigureAwait(false);
        }

        if (res.ExitCode != 0)
        {
            ws.MarkFailed($"FFmpeg exited {res.ExitCode}");
            throw new InvalidOperationException($"Video animation conversion failed (FFmpeg exit {res.ExitCode}): {res.StderrTail}");
        }

        var mp4Bytes = await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
        sw.Stop();

        var deviceUsed = encoder == "libx264"
            ? $"CPU: {device.CpuName} ({device.LogicalCores} threads)"
            : $"GPU: {device.GpuName} ({encoder})";

        return new AnimatedConversionResult(
            Mp4Bytes: mp4Bytes,
            ModelId: normalizedModel,
            ModelName: ResolveModelTitle(normalizedModel, encoder),
            DeviceUsed: deviceUsed,
            EncoderUsed: encoder,
            ElapsedMs: sw.ElapsedMilliseconds,
            FramesGenerated: maxSecs * DefaultFps,
            DurationSeconds: maxSecs,
            Notes: notes);
    }

    public async Task<AnimatedConversionResult> ConvertImageToAnimatedAsync(
        ImageToAnimatedRequest request,
        AiCallContext aiContext,
        CancellationToken ct)
    {
        if (!renderCapabilities.IsAvailable)
            throw new InvalidOperationException(renderCapabilities.UnavailableReason ?? "FFmpeg is not available on this host.");

        var normalizedModel = request.ModelId?.Trim().ToLowerInvariant() ?? "ffmpeg-anime-motion";
        if (normalizedModel is "comfyui-img2vid" or "cloud-gpu-wan21")
            throw new InvalidOperationException($"Model '{normalizedModel}' requires its remote/local GPU worker to be online first.");

        var sw = Stopwatch.StartNew();
        var device = await hardwareProbe.ProbeAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var fc = renderCapabilities as FfmpegCapabilities;
        var ext = SanitizeExtension(request.Extension, ".png");
        var secs = Math.Clamp(request.DurationSeconds, 2, 20);
        var (width, height) = AnimatedFilterGraphBuilder.ResolveCanvas(request.Format, "720p");

        if (normalizedModel == "ffmpeg-kenburns-vfx")
        {
            var motionEnum = ParseMotion(request.Motion);
            var settings = new CinematicImageSettings(
                Motion: motionEnum,
                Intensity: Math.Clamp(request.Intensity, CinematicImageSettings.MinIntensity, 0.35),
                FocusX: 0.5,
                FocusY: 0.5,
                Easing: AnimStudio.Domain.Rendering.Easing.EaseInOut,
                Look: ImageLook.Warm,
                Vignette: true,
                Grain: false,
                CinemaBars: false);
            var canvas = ImageAnimation.CanvasFor(request.Format);
            var kbBytes = await imageAnimator.RenderAsync(request.ImageBytes, ext, settings, canvas, secs, ct).ConfigureAwait(false);
            sw.Stop();
            return new AnimatedConversionResult(
                Mp4Bytes: kbBytes,
                ModelId: normalizedModel,
                ModelName: "Cinema Ken Burns + Glow VFX (FFmpeg)",
                DeviceUsed: $"CPU: {device.CpuName} ({device.LogicalCores} threads)",
                EncoderUsed: "libx264",
                ElapsedMs: sw.ElapsedMilliseconds,
                FramesGenerated: secs * DefaultFps,
                DurationSeconds: secs,
                Notes: []);
        }

        if (normalizedModel == "gemini-keyframe-morph")
            return await ConvertImageWithGeminiKeyframesAsync(request, aiContext, device, width, height, secs, ext, sw, ct).ConfigureAwait(false);

        var useHw = (normalizedModel == "ffmpeg-qsv-motion" || request.PreferHardwareEncoder)
                    && !string.IsNullOrWhiteSpace(fc?.BestHardwareEncoder);
        if (normalizedModel == "ffmpeg-qsv-motion" && string.IsNullOrWhiteSpace(fc?.BestHardwareEncoder))
            throw new InvalidOperationException("Hardware video encoder (NVENC / QSV / VideoToolbox) is not available on this host.");

        var encoder = useHw ? fc!.BestHardwareEncoder! : "libx264";
        var filterGraph = AnimatedFilterGraphBuilder.BuildImageFilterGraph(
            normalizedModel, request.Motion, request.Intensity, width, height, DefaultFps, secs);

        await using var ws = await workspaces.CreateAsync($"anim-img-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var inRel = $"in/source{ext}";
        var outRel = "out/animated.mp4";
        await File.WriteAllBytesAsync(ws.Resolve(inRel), request.ImageBytes, ct).ConfigureAwait(false);

        var args = BuildImageFfmpegArgs([inRel], outRel, filterGraph, encoder, secs);
        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = args,
            Timeout = TimeSpan.FromMinutes(2),
            FailureExpected = useHw,
        }, progress: null, ct).ConfigureAwait(false);

        var notes = new List<string>();
        if (res.ExitCode != 0 && useHw)
        {
            notes.Add($"Hardware encoder {encoder} fell back to CPU libx264.");
            encoder = "libx264";
            args = BuildImageFfmpegArgs([inRel], outRel, filterGraph, encoder, secs);
            res = await ffmpeg.RunAsync(new FfmpegInvocation
            {
                Tool = FfmpegTool.Ffmpeg,
                WorkingDirectory = ws.RootPath,
                Arguments = args,
                Timeout = TimeSpan.FromMinutes(2),
            }, progress: null, ct).ConfigureAwait(false);
        }

        if (res.ExitCode != 0)
        {
            ws.MarkFailed($"FFmpeg exited {res.ExitCode}");
            throw new InvalidOperationException($"Image animation conversion failed (FFmpeg exit {res.ExitCode}): {res.StderrTail}");
        }

        var mp4Bytes = await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
        sw.Stop();
        var deviceUsed = encoder == "libx264"
            ? $"CPU: {device.CpuName} ({device.LogicalCores} threads)"
            : $"GPU: {device.GpuName} ({encoder})";

        return new AnimatedConversionResult(
            Mp4Bytes: mp4Bytes,
            ModelId: normalizedModel,
            ModelName: ResolveModelTitle(normalizedModel, encoder),
            DeviceUsed: deviceUsed,
            EncoderUsed: encoder,
            ElapsedMs: sw.ElapsedMilliseconds,
            FramesGenerated: secs * DefaultFps,
            DurationSeconds: secs,
            Notes: notes);
    }

    private async Task<AnimatedConversionResult> ConvertImageWithGeminiKeyframesAsync(
        ImageToAnimatedRequest request,
        AiCallContext aiContext,
        HardwareDeviceInfo device,
        int width,
        int height,
        int secs,
        string ext,
        Stopwatch sw,
        CancellationToken ct)
    {
        var frameCount = Math.Clamp(request.KeyframeCount, 2, 3);
        var srcMime = MimeFromExtension(ext);
        var userGuidance = string.IsNullOrWhiteSpace(request.Prompt)
            ? "high-quality anime animation frame with expressive lighting and subtle natural motion"
            : request.Prompt.Trim();

        string[] beatInstructions =
        [
            $"Transform this reference image into Frame 1 of a lush high-definition animated film: {userGuidance}. Keep the exact subject identity, clothing, colors, and composition coherent, styled like modern hand-painted anime cinema.",
            $"Create Frame 2 (next continuous motion beat 1.5s later) of this same animated scene: {userGuidance}. Preserve exact character face and outfit while adding expressive dynamic motion (hair/cloth breeze, ambient glowing light particles, slight camera shift).",
            $"Create Frame 3 (dramatic climax beat 3s later) of this same animated scene: {userGuidance}. Keep character continuity intact with rich cinematic rim light, energy flow, and depth."
        ];

        var generatedFrames = new List<(byte[] Bytes, string Ext, string Provenance)>();
        var notes = new List<string>();
        string? providerLabel = null;

        for (var i = 0; i < frameCount; i++)
        {
            var aiReq = new AiImageRequest
            {
                Prompt = beatInstructions[i],
                Width = width,
                Height = height,
                BypassCache = true,
                ReferenceImages = [new AiReferenceImage($"source-frame-{i + 1}", request.ImageBytes, srcMime)],
            };

            var outcome = await ai.ImageAsync(aiReq, aiContext, ct).ConfigureAwait(false);
            if (!outcome.IsSuccess || outcome.Value is null)
            {
                logger.LogWarning("Gemini keyframe {Index} returned {Kind}: {Msg}", i + 1, outcome.Kind, outcome.Message ?? outcome.ErrorCode);
                notes.Add($"Keyframe {i + 1} skipped ({outcome.Message ?? outcome.Reason.ToString()}).");
                break;
            }

            var sniffedMime = AiImageValidator.Sniff(outcome.Value.Content);
            if (sniffedMime is null)
            {
                notes.Add($"Keyframe {i + 1} returned unverified image payload.");
                continue;
            }

            var frameExt = sniffedMime switch
            {
                AiImageValidator.Jpeg => ".jpg",
                AiImageValidator.WebP => ".webp",
                _ => ".png",
            };
            providerLabel ??= $"{outcome.Value.Provenance.ProviderId} ({outcome.Value.Provenance.Model})";
            generatedFrames.Add((outcome.Value.Content, frameExt, providerLabel));
        }

        if (generatedFrames.Count == 0)
        {
            throw new InvalidOperationException(
                "Gemini multimodal keyframe generation could not produce frames right now (" +
                string.Join(" ", notes) +
                "). Try one of the local FFmpeg animation models or check your Gemini API key/quota.");
        }

        await using var ws = await workspaces.CreateAsync($"anim-ai-{Guid.NewGuid():N}", ct).ConfigureAwait(false);
        var inputFiles = new List<string>();

        if (generatedFrames.Count == 1)
        {
            // Pair stylized Frame 1 with a smooth motion morph of original source or single styled anime frame.
            var origRel = $"in/f0{ext}";
            var aiRel = $"in/f1{generatedFrames[0].Ext}";
            await File.WriteAllBytesAsync(ws.Resolve(origRel), request.ImageBytes, ct).ConfigureAwait(false);
            await File.WriteAllBytesAsync(ws.Resolve(aiRel), generatedFrames[0].Bytes, ct).ConfigureAwait(false);
            inputFiles.Add(origRel);
            inputFiles.Add(aiRel);
            notes.Add("Morphed original picture smoothly into Gemini stylized anime keyframe.");
        }
        else
        {
            for (var i = 0; i < generatedFrames.Count; i++)
            {
                var rel = $"in/k{i}{generatedFrames[i].Ext}";
                await File.WriteAllBytesAsync(ws.Resolve(rel), generatedFrames[i].Bytes, ct).ConfigureAwait(false);
                inputFiles.Add(rel);
            }
        }

        var morphGraph = AnimatedFilterGraphBuilder.BuildKeyframeMorphFilterGraph(
            inputFiles.Count, width, height, DefaultFps, secs, request.Intensity);

        var outRel = "out/gemini-morph.mp4";
        var args = BuildImageFfmpegArgs(inputFiles, outRel, morphGraph, "libx264", secs);
        var res = await ffmpeg.RunAsync(new FfmpegInvocation
        {
            Tool = FfmpegTool.Ffmpeg,
            WorkingDirectory = ws.RootPath,
            Arguments = args,
            Timeout = TimeSpan.FromMinutes(2),
        }, progress: null, ct).ConfigureAwait(false);

        if (res.ExitCode != 0)
        {
            ws.MarkFailed($"FFmpeg morph exited {res.ExitCode}");
            throw new InvalidOperationException($"FFmpeg keyframe morph failed (exit {res.ExitCode}): {res.StderrTail}");
        }

        var mp4Bytes = await File.ReadAllBytesAsync(ws.Resolve(outRel), ct).ConfigureAwait(false);
        sw.Stop();

        return new AnimatedConversionResult(
            Mp4Bytes: mp4Bytes,
            ModelId: "gemini-keyframe-morph",
            ModelName: "Gemini Multimodal Keyframe Morph",
            DeviceUsed: $"Cloud AI ({providerLabel ?? "gemini-image"}) + {device.CpuName}",
            EncoderUsed: "gemini+libx264",
            ElapsedMs: sw.ElapsedMilliseconds,
            FramesGenerated: generatedFrames.Count,
            DurationSeconds: secs,
            Notes: notes);
    }

    private static IReadOnlyList<string> BuildVideoFfmpegArgs(
        string inputRel,
        string outputRel,
        string filterGraph,
        string encoder,
        int maxSeconds,
        bool includeAudio)
    {
        var args = new List<string>
        {
            "-y",
            "-t", maxSeconds.ToString(),
            "-i", inputRel,
            "-filter_complex", filterGraph,
            "-map", "[v]",
        };

        if (includeAudio)
        {
            args.Add("-map");
            args.Add("0:a?");
            args.Add("-c:a");
            args.Add("aac");
            args.Add("-b:a");
            args.Add("128k");
        }
        else
        {
            args.Add("-an");
        }

        args.Add("-c:v");
        args.Add(encoder);
        if (encoder == "libx264")
        {
            args.Add("-preset");
            args.Add("veryfast");
            args.Add("-crf");
            args.Add("20");
        }
        args.Add("-pix_fmt");
        args.Add("yuv420p");
        args.Add("-movflags");
        args.Add("+faststart");
        args.Add(outputRel);
        return args;
    }

    private static IReadOnlyList<string> BuildImageFfmpegArgs(
        IReadOnlyList<string> inputRels,
        string outputRel,
        string filterGraph,
        string encoder,
        int durationSeconds)
    {
        var args = new List<string> { "-y" };
        foreach (var input in inputRels)
        {
            args.Add("-i");
            args.Add(input);
        }

        args.AddRange(
        [
            "-filter_complex", filterGraph,
            "-map", "[v]",
            "-an",
            "-t", durationSeconds.ToString(),
            "-c:v", encoder,
        ]);

        if (encoder == "libx264")
        {
            args.Add("-preset");
            args.Add("veryfast");
            args.Add("-crf");
            args.Add("19");
        }

        args.AddRange(["-pix_fmt", "yuv420p", "-movflags", "+faststart", outputRel]);
        return args;
    }

    private static ImageMotion ParseMotion(string? motion) => motion?.Trim().ToLowerInvariant() switch
    {
        "zoom-out" => ImageMotion.ZoomOut,
        "pan-left" => ImageMotion.PanLeft,
        "pan-right" => ImageMotion.PanRight,
        "pan-up" => ImageMotion.PanUp,
        "pan-down" => ImageMotion.PanDown,
        "drift" => ImageMotion.Drift,
        "handheld" => ImageMotion.Handheld,
        "breathe" => ImageMotion.Breathe,
        "orbit-round" => ImageMotion.OrbitRound,
        "gentle-rotate" => ImageMotion.GentleRotate,
        _ => ImageMotion.ZoomIn,
    };

    private static string ResolveModelTitle(string modelId, string encoder) => modelId switch
    {
        "ffmpeg-cel-anime" => "Anime Cel Shader (FFmpeg)",
        "ffmpeg-3d-cartoon" => "3D Cartoon Bloom (FFmpeg)",
        "ffmpeg-comic-ink" => "Comic Bold Ink (FFmpeg)",
        "ffmpeg-devotional-glow" => "Devotional Aura & Cel (FFmpeg)",
        "ffmpeg-qsv-anime" => $"Hardware GPU Cel ({encoder})",
        "ffmpeg-anime-motion" => "Anime Cel Restyle + Motion (FFmpeg)",
        "ffmpeg-comic-motion" => "Comic Ink Restyle + Motion (FFmpeg)",
        "ffmpeg-qsv-motion" => $"GPU Hardware Restyle + Motion ({encoder})",
        _ => modelId,
    };

    private static string SanitizeExtension(string? ext, string fallback)
    {
        var clean = (ext ?? fallback).Trim().ToLowerInvariant();
        if (!clean.StartsWith('.')) clean = "." + clean;
        return clean is ".mp4" or ".mov" or ".webm" or ".mkv" or ".png" or ".jpg" or ".jpeg" or ".webp"
            ? clean
            : fallback;
    }

    private static string MimeFromExtension(string ext) => ext switch
    {
        ".jpg" or ".jpeg" => AiImageValidator.Jpeg,
        ".webp" => AiImageValidator.WebP,
        _ => AiImageValidator.Png,
    };
}
