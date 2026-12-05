using System.Globalization;
using AnimStudio.Api.Common;
using AnimStudio.Api.Contracts;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.Security;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// The Animate Image page: a picture and what the person wants it to do, back as a short MP4 with a camera move and a
/// grade. The plan is read from their words by the configured text AI when there is one, and by keywords when there is
/// not, so the page works with no AI at all. Nothing is stored - the picture lives only as long as its render.
/// </summary>
[ApiController]
[Route("api/animate")]
public sealed class AnimateController(
    IImageAnimationRenderer renderer,
    IProceduralVideoGenerator proceduralGenerator,
    IRenderCapabilities capabilities,
    I3DEngineCapabilitiesProvider engineCapabilities,
    IAiExecutor ai,
    IPromptLibrary prompts,
    IStudioAccessEvaluator access,
    ICurrentUser currentUser,
    IAiSettingsRepository aiSettings,
    ILogger<AnimateController> logger) : ControllerBase
{
    /// <summary>The picture plus the form fields.</summary>
    private const long MaxRequestBytes = ImageAnimation.MaxImageBytes + 64 * 1024;

    /// <summary>Each render holds a CPU-bound ffmpeg for seconds; more than this at once only slows them all.</summary>
    private static readonly SemaphoreSlim RenderSlots = new(2, 2);

    [HttpGet("capabilities")]
    public async Task<ActionResult<ApiResponse<AnimateCapabilitiesResponse>>> Capabilities(CancellationToken ct) =>
        Ok(ApiResponse<AnimateCapabilitiesResponse>.Ok(new AnimateCapabilitiesResponse(
            capabilities.IsAvailable && capabilities.Supports(RenderFeature.KenBurns),
            capabilities.UnavailableReason,
            ImageAnimation.MinSeconds,
            ImageAnimation.MaxSeconds,
            ImageAnimation.MaxImageBytes,
            ImageAnimation.Motions,
            ImageAnimation.Looks,
            ImageAnimation.Formats,
            ProceduralVideoPlanner.Presets,
            ProceduralVideoRequest.MinSeconds,
            ProceduralVideoRequest.MaxSeconds,
            await EnginesWithDefaultAsync(ct))));

    /// <summary>Every engine, whether it is ready here, and which one new "make a video" boxes open on.</summary>
    [HttpGet("engines")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<EngineCapabilityInfo>>>> Engines(CancellationToken ct) =>
        Ok(ApiResponse<IReadOnlyList<EngineCapabilityInfo>>.Ok(await EnginesWithDefaultAsync(ct)));

    private async Task<IReadOnlyList<EngineCapabilityInfo>> EnginesWithDefaultAsync(CancellationToken ct)
    {
        var settings = await aiSettings.GetAsync(ct);
        return DefaultRenderEngine.Mark(engineCapabilities.DescribeEngines(), settings?.DefaultRenderEngine);
    }

    /// <summary>Turns "slowly zoom into her face, warm sunset look" into settings the page shows and can adjust.</summary>
    [HttpPost("plan")]
    public async Task<ActionResult<ApiResponse<AnimatePlanResponse>>> Plan(
        [FromBody] AnimatePlanRequest? request, CancellationToken ct)
    {
        var description = request?.Description?.Trim();
        if (string.IsNullOrEmpty(description))
            return BadRequest(ApiResponse<AnimatePlanResponse>.Fail(
                "Describe how the picture should move.",
                new ApiError("description-required", "Describe how the picture should move.", Field: "description")));
        if (description.Length > ImageAnimation.MaxDescriptionChars)
            return BadRequest(ApiResponse<AnimatePlanResponse>.Fail(
                "That description is too long.",
                new ApiError("description-too-long",
                    $"Keep the description to {ImageAnimation.MaxDescriptionChars} characters.", Field: "description")));

        var words = ImageAnimation.FromWords(description, request!.Format);
        if (!request.UseAi)
            return Ok(ApiResponse<AnimatePlanResponse>.Ok(ToResponse(words, "built-in", null)));

        var (allowed, reason) = access.CheckAiQuota(currentUser);
        if (!allowed)
            return Ok(ApiResponse<AnimatePlanResponse>.Ok(ToResponse(words, "built-in", reason)));

        var rendered = await prompts.RenderAsync(
            BuiltInPrompts.ImageMotionPlan,
            new Dictionary<string, string?> { ["description"] = description },
            ct);

        var outcome = await ai.TextAsync(new AiTextRequest
        {
            SystemPrompt = rendered.SystemPrompt,
            Prompt = rendered.Body,
            JsonSchema = rendered.OutputJsonSchema,
            PromptTemplateKey = rendered.TemplateKey,
            PromptTemplateVersion = rendered.Version,
            MaxOutputTokens = 400,
            Temperature = 0.3
        }, new AiCallContext(null, currentUser.UserId), ct);

        if (outcome.IsSuccess && ImageAnimation.Parse(outcome.Value!.Text, words) is { } planned)
        {
            logger.LogInformation("Planned an image animation with {Provider}.", outcome.Value.Provenance.ProviderId);
            return Ok(ApiResponse<AnimatePlanResponse>.Ok(
                ToResponse(planned, outcome.Value.Provenance.ProviderId.ToString(), null)));
        }

        var note = outcome.Kind == AiOutcomeKind.Unavailable
            ? "No AI text engine is set up, so the built-in reader planned this. Add a free Groq or Gemini key in Settings > AI providers for smarter plans."
            : "The AI engine couldn't plan this just now, so the built-in reader did.";
        return Ok(ApiResponse<AnimatePlanResponse>.Ok(ToResponse(words, "built-in", note)));
    }

    /// <summary>
    /// Multipart: <c>file</c> (PNG, JPEG or WebP - the bytes decide), and the plan's fields: <c>motion</c>,
    /// <c>intensity</c>, <c>focusX</c>, <c>focusY</c> (percent), <c>easing</c>, <c>look</c>, <c>vignette</c>,
    /// <c>grain</c>, <c>cinemaBars</c>, <c>durationSeconds</c> and <c>format</c>. Returns the MP4.
    /// </summary>
    [HttpPost("render")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<IActionResult> Render(
        IFormFile? file,
        [FromForm] string? motion,
        [FromForm] string? intensity,
        [FromForm] string? focusX,
        [FromForm] string? focusY,
        [FromForm] string? easing,
        [FromForm] string? look,
        [FromForm] bool vignette,
        [FromForm] bool grain,
        [FromForm] bool cinemaBars,
        [FromForm] string? durationSeconds,
        [FromForm] string? format,
        CancellationToken ct)
    {
        if (!capabilities.IsAvailable || !capabilities.Supports(RenderFeature.KenBurns))
            return Fail(StatusCodes.Status503ServiceUnavailable, "renderer-unavailable",
                "Video rendering isn't available on this server right now.");

        if (file is null || file.Length == 0)
            return Fail(StatusCodes.Status400BadRequest, "file-required", "Choose a picture to animate.");
        if (file.Length > ImageAnimation.MaxImageBytes)
            return Fail(StatusCodes.Status400BadRequest, "file-too-large",
                $"Pictures can be up to {ImageAnimation.MaxImageBytes / (1024 * 1024)} MB.");

        var seconds = ImageAnimation.ClampSeconds(Number(durationSeconds, ImageAnimation.DefaultSeconds));
        var (allowed, reason) = access.CheckRenderQuota(currentUser, seconds);
        if (!allowed)
            return Fail(StatusCodes.Status403Forbidden, "render-not-allowed", reason ?? "Rendering isn't allowed.");

        byte[] bytes;
        await using (var stream = file.OpenReadStream())
        using (var buffer = new MemoryStream((int)file.Length))
        {
            await stream.CopyToAsync(buffer, ct);
            bytes = buffer.ToArray();
        }

        // The bytes decide, never the name or the browser's claim.
        var extension = AiImageValidator.Sniff(bytes) switch
        {
            AiImageValidator.Png => ".png",
            AiImageValidator.Jpeg => ".jpg",
            AiImageValidator.WebP => ".webp",
            _ => null
        };
        if (extension is null)
            return Fail(StatusCodes.Status400BadRequest, "file-not-image", "That file isn't a PNG, JPEG or WebP picture.");

        var plan = new ImageMotionPlan(
            motion ?? "zoom-in",
            Number(intensity, CinematicImageSettings.DefaultIntensity),
            Number(focusX, 50),
            Number(focusY, 50),
            easing ?? "ease-in-out",
            look ?? "none",
            vignette, grain, cinemaBars, seconds,
            format ?? "landscape",
            string.Empty);
        var settings = ImageAnimation.Settings(plan);

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(30), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "animate-busy",
                "Other pictures are being animated right now. Try again in a minute.");

        byte[] video;
        try
        {
            video = await renderer.RenderAsync(bytes, extension, settings, ImageAnimation.CanvasFor(format), seconds, ct);
        }
        finally
        {
            RenderSlots.Release();
        }

        logger.LogInformation("Animated an image: {Motion}, {Seconds}s, {Bytes} bytes.",
            ImageAnimation.MotionId(settings.Motion), seconds, video.Length);

        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.CacheControl = "no-store";
        return File(video, "video/mp4", "animated.mp4");
    }

    /// <summary>
    /// Generates a complete 2D/3D procedural animated MP4 directly on the server from a title, prompt, and
    /// optional script/captions with zero GPU or external paid video APIs, returning the playable MP4 bytes.
    /// </summary>
    [HttpPost("generate-video")]
    public async Task<IActionResult> GenerateProceduralVideo(
        [FromBody] ProceduralVideoGenerationRequest? request,
        CancellationToken ct)
    {
        if (!capabilities.IsAvailable)
            return Fail(StatusCodes.Status503ServiceUnavailable, "renderer-unavailable",
                capabilities.UnavailableReason ?? "Video rendering (FFmpeg) isn't available on this server right now.");

        var title = request?.Title?.Trim() ?? string.Empty;
        var prompt = request?.Prompt?.Trim();
        var script = request?.Script?.Trim();
        if (string.IsNullOrEmpty(title) && string.IsNullOrEmpty(prompt) && string.IsNullOrEmpty(script))
            return Fail(StatusCodes.Status400BadRequest, "prompt-required",
                "Provide a title, motion prompt, or script to generate an animated video.");

        var seconds = ProceduralVideoPlanner.ClampDuration(request?.DurationSeconds ?? ProceduralVideoRequest.DefaultSeconds);
        var (allowed, reason) = access.CheckRenderQuota(currentUser, seconds);
        if (!allowed)
            return Fail(StatusCodes.Status403Forbidden, "render-not-allowed", reason ?? "Rendering isn't allowed.");

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(45), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "animate-busy",
                "Other videos are rendering right now. Try again in a minute.");

        ProceduralVideoResult result;
        try
        {
            var saveJob = currentUser.IsAuthenticated && (request?.SaveAsRenderJob ?? false);
            result = await proceduralGenerator.GenerateAsync(
                currentUser.IsAuthenticated ? currentUser.UserId : string.Empty,
                BuildProceduralRequest(request, title, prompt, script, seconds, saveAsJob: saveJob, returnInline: true),
                ct);
        }
        finally
        {
            RenderSlots.Release();
        }

        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.CacheControl = "no-store";
        Response.Headers["X-Procedural-Theme"] = result.ThemeDisplayName;
        if (!string.IsNullOrWhiteSpace(result.EngineUsed))
            Response.Headers["X-Procedural-Engine"] = result.EngineUsed;
        if (!string.IsNullOrWhiteSpace(result.RenderJobId))
            Response.Headers["X-Render-Job-Id"] = result.RenderJobId;

        return File(result.InlineMp4Bytes!, "video/mp4", "animated-3d.mp4");
    }

    /// <summary>
    /// Authenticated variant of <see cref="GenerateProceduralVideo"/> that persists the rendered MP4 into
    /// Studio Renders (<see cref="RenderJob"/>) and returns its job ID, preview URL, and download URL.
    /// </summary>
    [Microsoft.AspNetCore.Authorization.Authorize]
    [HttpPost("generate-render-job")]
    public async Task<ActionResult<ApiResponse<ProceduralVideoResponse>>> GenerateProceduralRenderJob(
        [FromBody] ProceduralVideoGenerationRequest? request,
        CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
            return StatusCode(StatusCodes.Status403Forbidden,
                ApiResponse<ProceduralVideoResponse>.Fail("Sign in to save generated videos.",
                    new ApiError("auth-required", "Sign in to save generated videos.")));

        if (!capabilities.IsAvailable)
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                ApiResponse<ProceduralVideoResponse>.Fail(
                    capabilities.UnavailableReason ?? "Video rendering (FFmpeg) isn't available on this server right now.",
                    new ApiError("renderer-unavailable",
                        capabilities.UnavailableReason ?? "Video rendering (FFmpeg) isn't available on this server right now.")));

        var title = request?.Title?.Trim() ?? string.Empty;
        var prompt = request?.Prompt?.Trim();
        var script = request?.Script?.Trim();
        if (string.IsNullOrEmpty(title) && string.IsNullOrEmpty(prompt) && string.IsNullOrEmpty(script))
            return BadRequest(ApiResponse<ProceduralVideoResponse>.Fail("Provide a title, motion prompt, or script.",
                new ApiError("prompt-required", "Provide a title, motion prompt, or script.")));

        var seconds = ProceduralVideoPlanner.ClampDuration(request?.DurationSeconds ?? ProceduralVideoRequest.DefaultSeconds);
        var (allowed, reason) = access.CheckRenderQuota(currentUser, seconds);
        if (!allowed)
            return StatusCode(StatusCodes.Status403Forbidden,
                ApiResponse<ProceduralVideoResponse>.Fail(reason ?? "Rendering isn't allowed.",
                    new ApiError("render-not-allowed", reason ?? "Rendering isn't allowed.")));

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(45), ct))
            return StatusCode(StatusCodes.Status429TooManyRequests,
                ApiResponse<ProceduralVideoResponse>.Fail("Render slots busy.",
                    new ApiError("animate-busy", "Other videos are rendering right now. Try again in a minute.")));

        ProceduralVideoResult result;
        try
        {
            result = await proceduralGenerator.GenerateAsync(
                currentUser.UserId,
                BuildProceduralRequest(request, title, prompt, script, seconds, saveAsJob: true, returnInline: false),
                ct);
        }
        finally
        {
            RenderSlots.Release();
        }

        var jobId = result.RenderJobId;
        var payload = new ProceduralVideoResponse(
            jobId,
            result.ProjectId,
            result.ResolvedTheme,
            result.ThemeDisplayName,
            result.Width,
            result.Height,
            result.DurationSeconds,
            result.SizeBytes,
            jobId is null ? null : $"/api/render-jobs/{jobId}/preview",
            jobId is null ? null : $"/api/render-jobs/{jobId}/download",
            result.Summary,
            result.EngineUsed,
            result.SpeechWarning);

        return Ok(ApiResponse<ProceduralVideoResponse>.Ok(payload));
    }

    private ObjectResult Fail(int status, string code, string message) =>
        StatusCode(status, ApiResponse<EmptyPayload>.Fail(message, new ApiError(code, message)));

    /// <summary>
    /// The header badge text (e.g. "VIDEO RECAST"): letters, digits, spaces and a few separators, at most 40 characters.
    /// Without it the badge comes from the event palette, which defaults to the Panchang header.
    /// </summary>
    private static string? CategoryLabel(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var kept = new string([.. value.Trim().Where(c => char.IsLetterOrDigit(c) || c is ' ' or '-' or '&' or '•' or '.')]);
        kept = string.Join(' ', kept.Split(' ', StringSplitOptions.RemoveEmptyEntries));
        return kept.Length == 0 ? null : kept.Length <= 40 ? kept : kept[..40].TrimEnd();
    }

    /// <summary>Form numbers are read invariantly: a server in a comma-decimal locale must not read "0.15" as 15.</summary>
    private static double Number(string? value, double fallback) =>
        double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) && double.IsFinite(n)
            ? n
            : fallback;

    private static ProceduralVideoRequest BuildProceduralRequest(
        ProceduralVideoGenerationRequest? request,
        string title,
        string? prompt,
        string? script,
        int seconds,
        bool saveAsJob,
        bool returnInline) => new()
    {
        Title = string.IsNullOrEmpty(title) ? (prompt ?? "AnimStudio 3D") : title,
        Prompt = prompt,
        Script = script,
        Theme = request?.Theme ?? ProceduralSceneTheme.Auto,
        Format = request?.Format ?? "vertical",
        Resolution = request?.Resolution ?? "720p",
        DurationSeconds = seconds,
        IncludeCaptions = request?.IncludeCaptions ?? true,
        IncludeAmbientAudio = request?.IncludeAmbientAudio ?? true,
        IncludeSpeech = request?.IncludeSpeech ?? true,
        SpeechProviderId = string.IsNullOrWhiteSpace(request?.SpeechProviderId) ? null : request.SpeechProviderId.Trim(),
        SpeakerAVoiceId = string.IsNullOrWhiteSpace(request?.SpeakerAVoiceId) ? null : request.SpeakerAVoiceId.Trim(),
        SpeakerBVoiceId = string.IsNullOrWhiteSpace(request?.SpeakerBVoiceId) ? null : request.SpeakerBVoiceId.Trim(),
        VoiceProfileId = string.IsNullOrWhiteSpace(request?.VoiceProfileId) ? null : request.VoiceProfileId.Trim(),
        EnableCharacterDialogue = request?.EnableCharacterDialogue ?? false,
        SpeakerAName = string.IsNullOrWhiteSpace(request?.SpeakerAName) ? null : request.SpeakerAName.Trim(),
        SpeakerBName = string.IsNullOrWhiteSpace(request?.SpeakerBName) ? null : request.SpeakerBName.Trim(),
        EnableComedySfx = request?.EnableComedySfx ?? false,
        FollowScriptExactly = request?.FollowScriptExactly ?? false,
        TopCategoryLabel = CategoryLabel(request?.TopCategoryLabel),
        Language = string.IsNullOrWhiteSpace(request?.Language) ? "hi" : request.Language.Trim(),
        FooterLabel = request?.FooterLabel,
        ProjectId = request?.ProjectId,
        TopicId = request?.TopicId,
        SaveAsRenderJob = saveAsJob,
        ReturnInlineBytes = returnInline,
        RenderEngine = request?.RenderEngine ?? ProceduralRenderEngine.Auto,
        VfxStyle = request?.VfxStyle ?? ProceduralVfxStyle.Auto,
        EnableDynamicCamera = request?.EnableDynamicCamera ?? true
    };

    [HttpGet("device-and-models")]
    public async Task<ActionResult<ApiResponse<DeviceAndModelsResponse>>> DeviceAndModels(
        [FromServices] IAnimatedMediaLabService lab,
        [FromQuery] bool refresh = false,
        CancellationToken ct = default)
    {
        var snapshot = await lab.ProbeDeviceAndModelsAsync(refresh, ct);
        return Ok(ApiResponse<DeviceAndModelsResponse>.Ok(new DeviceAndModelsResponse(snapshot.Device, snapshot.Models)));
    }

    private const long MaxVideoLabBytes = 150L * 1024 * 1024;

    [HttpPost("video-to-animated")]
    [RequestSizeLimit(MaxVideoLabBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxVideoLabBytes)]
    public async Task<IActionResult> ConvertVideoToAnimated(
        [FromServices] IAnimatedMediaLabService lab,
        IFormFile? file,
        [FromForm] string? modelId = null,
        [FromForm] int maxSeconds = 12,
        [FromForm] string? resolution = "720p",
        [FromForm] double intensity = 0.7,
        [FromForm] bool includeAudio = true,
        [FromForm] string? prompt = null,
        [FromForm] bool preferHardwareEncoder = false,
        CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            return Fail(StatusCodes.Status400BadRequest, "missing-video", "Upload an MP4, MOV, WebM, or MKV video first.");
        if (file.Length > MaxVideoLabBytes)
            return Fail(StatusCodes.Status400BadRequest, "video-too-large", "Videos up to 150 MB are supported.");

        var clampedSeconds = Math.Clamp(maxSeconds, 2, 45);
        var (allowed, reason) = access.CheckRenderQuota(currentUser, clampedSeconds);
        if (!allowed)
            return Fail(StatusCodes.Status403Forbidden, "render-not-allowed", reason ?? "Rendering isn't allowed.");

        var bytes = await ReadFormBytesAsync(file, (int)MaxVideoLabBytes, ct);
        var ext = SniffVideoExtension(bytes, file.FileName);
        if (ext is null)
            return Fail(StatusCodes.Status400BadRequest, "unsupported-video", "Please upload a valid MP4, MOV, WebM, or MKV video file.");

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(45), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "animate-busy", "Other animations are rendering right now. Try again in a moment.");

        try
        {
            var req = new VideoToAnimatedRequest(
                VideoBytes: bytes,
                Extension: ext,
                ModelId: string.IsNullOrWhiteSpace(modelId) ? "ffmpeg-cel-anime" : modelId.Trim(),
                MaxSeconds: clampedSeconds,
                Resolution: string.IsNullOrWhiteSpace(resolution) ? "720p" : resolution.Trim(),
                Intensity: Math.Clamp(intensity, 0.1, 1.0),
                IncludeAudio: includeAudio,
                Prompt: string.IsNullOrWhiteSpace(prompt) ? null : prompt.Trim(),
                PreferHardwareEncoder: preferHardwareEncoder);

            var result = await lab.ConvertVideoToAnimatedAsync(req, new AiCallContext(null, currentUser.UserId), ct);
            WriteTelemetryHeaders(result);
            return File(result.Mp4Bytes, "video/mp4", $"animated-{result.ModelId}.mp4");
        }
        catch (InvalidOperationException ex)
        {
            return Fail(StatusCodes.Status422UnprocessableEntity, "conversion-failed", ex.Message);
        }
        finally
        {
            RenderSlots.Release();
        }
    }

    [HttpPost("image-to-animated")]
    [RequestSizeLimit(25L * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 25L * 1024 * 1024)]
    public async Task<IActionResult> ConvertImageToAnimated(
        [FromServices] IAnimatedMediaLabService lab,
        IFormFile? file,
        [FromForm] string? modelId = null,
        [FromForm] string? prompt = null,
        [FromForm] string? motion = "zoom-in",
        [FromForm] double intensity = 0.2,
        [FromForm] int durationSeconds = 6,
        [FromForm] string? format = "landscape",
        [FromForm] int keyframeCount = 2,
        [FromForm] bool preferHardwareEncoder = false,
        CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            return Fail(StatusCodes.Status400BadRequest, "missing-image", "Upload a PNG, JPEG, or WebP picture first.");
        if (file.Length > ImageAnimation.MaxImageBytes)
            return Fail(StatusCodes.Status400BadRequest, "image-too-large", $"Pictures up to {ImageAnimation.MaxImageBytes / (1024 * 1024)} MB are supported.");

        var clampedSeconds = Math.Clamp(durationSeconds, 2, 20);
        var (allowed, reason) = access.CheckRenderQuota(currentUser, clampedSeconds);
        if (!allowed)
            return Fail(StatusCodes.Status403Forbidden, "render-not-allowed", reason ?? "Rendering isn't allowed.");

        var bytes = await ReadFormBytesAsync(file, (int)ImageAnimation.MaxImageBytes, ct);
        var mime = AnimStudio.Application.Ai.AiImageValidator.Sniff(bytes);
        if (mime is null)
            return Fail(StatusCodes.Status400BadRequest, "unsupported-image", "Please upload a valid PNG, JPEG, or WebP picture.");

        var ext = mime switch
        {
            AnimStudio.Application.Ai.AiImageValidator.Jpeg => ".jpg",
            AnimStudio.Application.Ai.AiImageValidator.WebP => ".webp",
            _ => ".png",
        };

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(45), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "animate-busy", "Other animations are rendering right now. Try again in a moment.");

        try
        {
            var req = new ImageToAnimatedRequest(
                ImageBytes: bytes,
                Extension: ext,
                ModelId: string.IsNullOrWhiteSpace(modelId) ? "ffmpeg-anime-motion" : modelId.Trim(),
                Prompt: string.IsNullOrWhiteSpace(prompt) ? null : prompt.Trim(),
                Motion: string.IsNullOrWhiteSpace(motion) ? "zoom-in" : motion.Trim(),
                Intensity: Math.Clamp(intensity, 0.05, 1.0),
                DurationSeconds: clampedSeconds,
                Format: string.IsNullOrWhiteSpace(format) ? "landscape" : format.Trim(),
                KeyframeCount: Math.Clamp(keyframeCount, 2, 3),
                PreferHardwareEncoder: preferHardwareEncoder);

            var result = await lab.ConvertImageToAnimatedAsync(req, new AiCallContext(null, currentUser.UserId), ct);
            WriteTelemetryHeaders(result);
            return File(result.Mp4Bytes, "video/mp4", $"animated-{result.ModelId}.mp4");
        }
        catch (InvalidOperationException ex)
        {
            return Fail(StatusCodes.Status422UnprocessableEntity, "conversion-failed", ex.Message);
        }
        finally
        {
            RenderSlots.Release();
        }
    }

    private void WriteTelemetryHeaders(AnimatedConversionResult result)
    {
        Response.Headers["X-Model-Id"] = result.ModelId;
        Response.Headers["X-Model-Name"] = result.ModelName;
        Response.Headers["X-Device-Used"] = result.DeviceUsed;
        Response.Headers["X-Encoder"] = result.EncoderUsed;
        Response.Headers["X-Elapsed-Ms"] = result.ElapsedMs.ToString();
        Response.Headers["X-Frames-Generated"] = result.FramesGenerated.ToString();
        Response.Headers["X-Video-Duration"] = result.DurationSeconds.ToString("0.0");
        if (result.Notes.Count > 0)
            Response.Headers["X-Conversion-Notes"] = string.Join(" | ", result.Notes);
    }

    private static async Task<byte[]> ReadFormBytesAsync(IFormFile file, int maxBytes, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        using var ms = new MemoryStream(Math.Min((int)file.Length, maxBytes));
        await stream.CopyToAsync(ms, ct);
        return ms.ToArray();
    }

    private static string? SniffVideoExtension(ReadOnlySpan<byte> bytes, string? fileName)
    {
        if (bytes.Length < 12) return null;
        // MP4 / MOV: "ftyp" at offset 4
        if (bytes[4] == (byte)'f' && bytes[5] == (byte)'t' && bytes[6] == (byte)'y' && bytes[7] == (byte)'p')
            return Path.GetExtension(fileName ?? "").Equals(".mov", StringComparison.OrdinalIgnoreCase) ? ".mov" : ".mp4";
        // WebM / MKV: EBML header 0x1A 0x45 0xDF 0xA3
        if (bytes[0] == 0x1A && bytes[1] == 0x45 && bytes[2] == 0xDF && bytes[3] == 0xA3)
            return Path.GetExtension(fileName ?? "").Equals(".mkv", StringComparison.OrdinalIgnoreCase) ? ".mkv" : ".webm";
        return null;
    }

    [HttpPost("3d-extract")]
    [RequestSizeLimit(MaxVideoLabBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxVideoLabBytes)]
    public async Task<ActionResult<ApiResponse<Extract3DScenesResponse>>> Extract3DScenes(
        [FromServices] IScene3DStudioService studio3d,
        IFormFile? file = null,
        [FromForm] string? sourceUrl = null,
        [FromForm] double startSeconds = 0,
        [FromForm] int maxSeconds = 12,
        [FromForm] int frameCount = 3,
        CancellationToken ct = default)
    {
        byte[]? bytes = null;
        if (file is not null && file.Length > 0)
        {
            if (file.Length > MaxVideoLabBytes)
                return Fail(StatusCodes.Status400BadRequest, "file-too-large", "Files up to 150 MB are supported.");
            bytes = await ReadFormBytesAsync(file, (int)MaxVideoLabBytes, ct);
        }

        try
        {
            var res = await studio3d.ExtractScenesAsync(bytes, file?.FileName, sourceUrl, startSeconds, maxSeconds, frameCount, ct);
            return Ok(ApiResponse<Extract3DScenesResponse>.Ok(res));
        }
        catch (AnimStudio.Application.Media.MediaDownloadException ex)
        {
            return Fail(StatusCodes.Status422UnprocessableEntity, ex.Failure.Code, ex.Failure.Message);
        }
        catch (InvalidOperationException ex)
        {
            return Fail(StatusCodes.Status422UnprocessableEntity, "extract-failed", ex.Message);
        }
    }

    [HttpPost("3d-analyze")]
    [RequestSizeLimit(25L * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<Scene3DBlueprint>>> Analyze3DScene(
        [FromServices] IScene3DStudioService studio3d,
        IFormFile? file = null,
        [FromForm] string? ticketId = null,
        [FromForm] int frameIndex = 0,
        CancellationToken ct = default)
    {
        byte[]? bytes = file is not null && file.Length > 0
            ? await ReadFormBytesAsync(file, (int)ImageAnimation.MaxImageBytes, ct)
            : null;
        try
        {
            var blueprint = await studio3d.AnalyzeSceneAsync(bytes, ticketId, frameIndex, ct);
            return Ok(ApiResponse<Scene3DBlueprint>.Ok(blueprint));
        }
        catch (InvalidOperationException ex)
        {
            return Fail(StatusCodes.Status400BadRequest, "analyze-failed", ex.Message);
        }
    }

    [HttpGet("3d-preview/{token}")]
    public IActionResult Get3DPreviewImage(
        [FromServices] IScene3DStudioService studio3d,
        string token)
    {
        var bytes = studio3d.GetPreviewImage(token, out var mime);
        return bytes is null ? NotFound() : File(bytes, mime);
    }

    [HttpPost("convert-to-3d")]
    [RequestSizeLimit(MaxVideoLabBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxVideoLabBytes)]
    public async Task<IActionResult> ConvertTo3DScene(
        [FromServices] IScene3DStudioService studio3d,
        IFormFile? file = null,
        IFormFile? replacementCharacterFile = null,
        IFormFile? replacementBackgroundFile = null,
        [FromForm] string? ticketId = null,
        [FromForm] string? frameIndices = null,
        [FromForm] string? modelId = "3d-cgi-webgl-recreate",
        [FromForm] string? realismStyle = "pixar-3d",
        [FromForm] string? characterMode = "keep-convert-3d",
        [FromForm] string? vaultCharacterId = null,
        [FromForm] string? characterInstruction = null,
        [FromForm] string? propRule = "keep-exact-3d",
        [FromForm] string? propInstruction = null,
        [FromForm] string? backgroundMode = "keep-exact-3d",
        [FromForm] string? backgroundInstruction = null,
        [FromForm] string? extraChanges = null,
        [FromForm] string? camera3dMotion = "3d-orbit-lr",
        [FromForm] double depthStrength = 0.65,
        [FromForm] int durationSeconds = 6,
        [FromForm] string? format = "landscape",
        [FromForm] bool keepOriginalAudio = false,
        [FromForm] string? analyzedCharacters = null,
        [FromForm] string? analyzedObjects = null,
        [FromForm] string? analyzedBackground = null,
        CancellationToken ct = default)
    {
        var clampedSeconds = Math.Clamp(durationSeconds, 3, 24);
        var (allowed, reason) = access.CheckRenderQuota(currentUser, clampedSeconds);
        if (!allowed)
            return Fail(StatusCodes.Status403Forbidden, "render-not-allowed", reason ?? "Rendering isn't allowed.");

        byte[]? sourceBytes = null;
        if (file is not null && file.Length > 0)
        {
            if (file.Length > ImageAnimation.MaxImageBytes)
                return Fail(StatusCodes.Status400BadRequest, "image-too-large", "Source images up to 20 MB are supported.");
            sourceBytes = await ReadFormBytesAsync(file, (int)ImageAnimation.MaxImageBytes, ct);
        }

        byte[]? repCharBytes = replacementCharacterFile is not null && replacementCharacterFile.Length > 0
            ? await ReadFormBytesAsync(replacementCharacterFile, (int)ImageAnimation.MaxImageBytes, ct)
            : null;
        byte[]? repBgBytes = replacementBackgroundFile is not null && replacementBackgroundFile.Length > 0
            ? await ReadFormBytesAsync(replacementBackgroundFile, (int)ImageAnimation.MaxImageBytes, ct)
            : null;

        IReadOnlyList<int>? parsedIndices = null;
        if (!string.IsNullOrWhiteSpace(frameIndices))
        {
            parsedIndices = frameIndices.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(s => int.TryParse(s, out var v) ? v : -1)
                .Where(v => v >= 0)
                .ToList();
        }

        if (!await RenderSlots.WaitAsync(TimeSpan.FromSeconds(45), ct))
            return Fail(StatusCodes.Status429TooManyRequests, "animate-busy", "Other 3D renders are busy right now. Try again shortly.");

        try
        {
            var req = new ConvertTo3DRequest(
                SourceImageBytes: sourceBytes,
                SourceImageExtension: Path.GetExtension(file?.FileName ?? ".png"),
                TicketId: string.IsNullOrWhiteSpace(ticketId) ? null : ticketId.Trim(),
                FrameIndices: parsedIndices,
                ModelId: modelId ?? "3d-cgi-webgl-recreate",
                RealismStyle: realismStyle ?? "pixar-3d",
                CharacterMode: characterMode ?? "keep-convert-3d",
                VaultCharacterId: string.IsNullOrWhiteSpace(vaultCharacterId) ? null : vaultCharacterId.Trim(),
                ReplacementCharacterBytes: repCharBytes,
                ReplacementCharacterExt: Path.GetExtension(replacementCharacterFile?.FileName ?? ".png"),
                CharacterInstruction: characterInstruction,
                PropRule: propRule ?? "keep-exact-3d",
                PropInstruction: propInstruction,
                BackgroundMode: backgroundMode ?? "keep-exact-3d",
                ReplacementBackgroundBytes: repBgBytes,
                ReplacementBackgroundExt: Path.GetExtension(replacementBackgroundFile?.FileName ?? ".png"),
                BackgroundInstruction: backgroundInstruction,
                ExtraChanges: extraChanges,
                Camera3DMotion: camera3dMotion ?? "3d-orbit-lr",
                DepthStrength: Math.Clamp(depthStrength, 0.15, 1.0),
                DurationSeconds: clampedSeconds,
                Format: format ?? "landscape",
                KeepOriginalAudio: keepOriginalAudio,
                AnalyzedCharacters: analyzedCharacters,
                AnalyzedObjects: analyzedObjects,
                AnalyzedBackground: analyzedBackground);

            var outcome = await studio3d.ConvertTo3DAsync(req, currentUser.UserId, ct);
            WriteTelemetryHeaders(outcome.VideoResult);
            if (!string.IsNullOrWhiteSpace(outcome.PreviewImageToken))
                Response.Headers["X-Preview-Token"] = outcome.PreviewImageToken;
            if (!string.IsNullOrWhiteSpace(outcome.PromptUsed))
            {
                var compactPrompt = outcome.PromptUsed.Replace('\r', ' ').Replace('\n', ' ');
                Response.Headers["X-Prompt-Used"] = compactPrompt.Length > 450 ? compactPrompt[..450] + "..." : compactPrompt;
            }
            return File(outcome.VideoResult.Mp4Bytes, "video/mp4", $"scene-3d-{outcome.VideoResult.ModelId}.mp4");
        }
        catch (InvalidOperationException ex)
        {
            return Fail(StatusCodes.Status422UnprocessableEntity, "conversion-3d-failed", ex.Message);
        }
        finally
        {
            RenderSlots.Release();
        }
    }

    private static AnimatePlanResponse ToResponse(ImageMotionPlan plan, string plannedBy, string? note) => new(
        plan.Motion, plan.Intensity, plan.FocusX, plan.FocusY, plan.Easing, plan.Look,
        plan.Vignette, plan.Grain, plan.CinemaBars, plan.DurationSeconds, plan.Format, plan.Summary,
        plannedBy, note);
}
