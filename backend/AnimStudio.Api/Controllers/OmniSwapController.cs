using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Api.Common;
using AnimStudio.Infrastructure.Storage;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Automated end-to-end Omni Video Swap pipeline:
/// YouTube URL or MP4 upload -> ffmpeg crop/normalize/chunk (audio-stripped) ->
/// Gemini Nano Banana 3 consistent references -> Gemini Omni 1.2 Flash batch edits ->
/// optional background swap pass -> frame-accurate stitch + original audio remux -> thumbnail.
/// </summary>
[ApiController]
[Route("api/omni-swap")]
public sealed class OmniSwapController(
    AppDataPaths dataPaths,
    IWebHostEnvironment env,
    ILogger<OmniSwapController> logger) : ControllerBase
{
    private static readonly Regex SafeJobId = new("^[a-zA-Z0-9_-]{6,64}$", RegexOptions.Compiled);
    private static readonly HashSet<string> AllowedMediaExts = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp4", ".jpg", ".jpeg", ".png",
    };

    private string JobsRoot
    {
        get
        {
            var dir = Path.Combine(dataPaths.Root, "omni-swap");
            Directory.CreateDirectory(dir);
            return dir;
        }
    }

    private string RunnerScriptPath =>
        Path.GetFullPath(Path.Combine(env.ContentRootPath, "..", "AnimStudio.Infrastructure", "OmniSwap", "omni_swap_runner.py"));

    public sealed record OmniSwapEnvironmentStatus(
        bool PythonAvailable,
        bool FfmpegAvailable,
        bool YtDlpAvailable,
        bool GeminiKeyConfigured,
        bool RunnerFound);

    public sealed record StartOmniSwapRequest(
        string? SourceUrl,
        string? Title,
        string[]? ReferencePrompts,
        string? SwapPrompt,
        string? BackgroundPrompt,
        string? AspectRatio,
        int ChunkSeconds = 12,
        int Concurrency = 3,
        bool CropTextBars = true,
        string? ThumbTopText = null,
        string? ThumbBottomText = null);

    public sealed record StartJobResult(string JobId, string Stage);

    [HttpGet("status")]
    public ActionResult<ApiResponse<OmniSwapEnvironmentStatus>> Status()
    {
        var key = ResolveGeminiKey();
        return Ok(ApiResponse<OmniSwapEnvironmentStatus>.Ok(new OmniSwapEnvironmentStatus(
            PythonAvailable: ToolExists("python") || ToolExists("python3"),
            FfmpegAvailable: ToolExists("ffmpeg") && ToolExists("ffprobe"),
            YtDlpAvailable: ToolExists("yt-dlp"),
            GeminiKeyConfigured: !string.IsNullOrWhiteSpace(key),
            RunnerFound: System.IO.File.Exists(RunnerScriptPath))));
    }

    [HttpGet("jobs")]
    public ActionResult<ApiResponse<IReadOnlyList<JsonElement>>> ListJobs()
    {
        var list = new List<JsonElement>();
        if (!Directory.Exists(JobsRoot))
            return Ok(ApiResponse<IReadOnlyList<JsonElement>>.Ok(list));

        foreach (var dir in Directory.GetDirectories(JobsRoot).OrderByDescending(Directory.GetCreationTimeUtc).Take(30))
        {
            var sp = Path.Combine(dir, "status.json");
            if (!System.IO.File.Exists(sp)) continue;
            try
            {
                using var doc = JsonDocument.Parse(System.IO.File.ReadAllText(sp));
                list.Add(doc.RootElement.Clone());
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Skipping unreadable omni-swap status file: {Path}", sp);
            }
        }
        return Ok(ApiResponse<IReadOnlyList<JsonElement>>.Ok(list));
    }

    [HttpGet("jobs/{jobId}")]
    public ActionResult<ApiResponse<JsonElement>> GetJob(string jobId)
    {
        if (!SafeJobId.IsMatch(jobId))
            return BadRequest(ApiResponse<JsonElement>.Fail("Invalid job id."));

        var sp = Path.Combine(JobsRoot, jobId, "status.json");
        if (!System.IO.File.Exists(sp))
            return NotFound(ApiResponse<JsonElement>.Fail("Job not found."));

        using var doc = JsonDocument.Parse(System.IO.File.ReadAllText(sp));
        return Ok(ApiResponse<JsonElement>.Ok(doc.RootElement.Clone()));
    }

    [HttpPost("jobs")]
    public ActionResult<ApiResponse<StartJobResult>> StartFromUrl([FromBody] StartOmniSwapRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.SourceUrl))
            return BadRequest(ApiResponse<StartJobResult>.Fail("Provide a YouTube URL."));
        if (string.IsNullOrWhiteSpace(ResolveGeminiKey()))
            return BadRequest(ApiResponse<StartJobResult>.Fail("GEMINI_API_KEY is not configured on the server."));
        if (!System.IO.File.Exists(RunnerScriptPath))
            return StatusCode(500, ApiResponse<StartJobResult>.Fail("Omni swap runner script is missing."));

        var jobId = NewJobId();
        var jobDir = Path.Combine(JobsRoot, jobId);
        Directory.CreateDirectory(jobDir);

        return Ok(ApiResponse<StartJobResult>.Ok(LaunchJob(jobId, jobDir, new Dictionary<string, object?>
        {
            ["jobId"] = jobId,
            ["title"] = req.Title?.Trim(),
            ["sourceUrl"] = req.SourceUrl.Trim(),
            ["sourceFile"] = null,
            ["referencePrompts"] = (req.ReferencePrompts ?? []).Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()).ToArray(),
            ["swapPrompt"] = req.SwapPrompt?.Trim(),
            ["backgroundPrompt"] = req.BackgroundPrompt?.Trim(),
            ["aspectRatio"] = string.IsNullOrWhiteSpace(req.AspectRatio) ? "auto" : req.AspectRatio.Trim(),
            ["chunkSeconds"] = Math.Clamp(req.ChunkSeconds, 5, 13),
            ["concurrency"] = Math.Clamp(req.Concurrency, 1, 4),
            ["cropTextBars"] = req.CropTextBars,
            ["thumbTopText"] = req.ThumbTopText?.Trim(),
            ["thumbBottomText"] = req.ThumbBottomText?.Trim(),
            ["createdAt"] = DateTime.UtcNow.ToString("O"),
        })));
    }

    [HttpPost("upload")]
    [RequestSizeLimit(300L * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 300L * 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<StartJobResult>>> StartFromUpload(
        IFormFile? video,
        [FromForm] string? title,
        [FromForm] string? referencePromptsJson,
        [FromForm] string? swapPrompt,
        [FromForm] string? backgroundPrompt,
        [FromForm] string? aspectRatio,
        [FromForm] int chunkSeconds = 12,
        [FromForm] int concurrency = 3,
        [FromForm] bool cropTextBars = true,
        [FromForm] string? thumbTopText = null,
        [FromForm] string? thumbBottomText = null,
        CancellationToken ct = default)
    {
        if (video is null || video.Length == 0)
            return BadRequest(ApiResponse<StartJobResult>.Fail("Upload an MP4 video file."));
        if (string.IsNullOrWhiteSpace(ResolveGeminiKey()))
            return BadRequest(ApiResponse<StartJobResult>.Fail("GEMINI_API_KEY is not configured on the server."));
        if (!System.IO.File.Exists(RunnerScriptPath))
            return StatusCode(500, ApiResponse<StartJobResult>.Fail("Omni swap runner script is missing."));

        var jobId = NewJobId();
        var jobDir = Path.Combine(JobsRoot, jobId);
        Directory.CreateDirectory(jobDir);

        var sourcePath = Path.Combine(jobDir, "source.mp4");
        await using (var fs = System.IO.File.Create(sourcePath))
        {
            await video.CopyToAsync(fs, ct);
        }

        string[] refPrompts = [];
        if (!string.IsNullOrWhiteSpace(referencePromptsJson))
        {
            try
            {
                refPrompts = JsonSerializer.Deserialize<string[]>(referencePromptsJson) ?? [];
            }
            catch
            {
                refPrompts = referencePromptsJson.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            }
        }

        return Ok(ApiResponse<StartJobResult>.Ok(LaunchJob(jobId, jobDir, new Dictionary<string, object?>
        {
            ["jobId"] = jobId,
            ["title"] = string.IsNullOrWhiteSpace(title) ? Path.GetFileNameWithoutExtension(video.FileName) : title.Trim(),
            ["sourceUrl"] = null,
            ["sourceFile"] = sourcePath,
            ["referencePrompts"] = refPrompts.Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()).ToArray(),
            ["swapPrompt"] = swapPrompt?.Trim(),
            ["backgroundPrompt"] = backgroundPrompt?.Trim(),
            ["aspectRatio"] = string.IsNullOrWhiteSpace(aspectRatio) ? "auto" : aspectRatio.Trim(),
            ["chunkSeconds"] = Math.Clamp(chunkSeconds, 5, 13),
            ["concurrency"] = Math.Clamp(concurrency, 1, 4),
            ["cropTextBars"] = cropTextBars,
            ["thumbTopText"] = thumbTopText?.Trim(),
            ["thumbBottomText"] = thumbBottomText?.Trim(),
            ["createdAt"] = DateTime.UtcNow.ToString("O"),
        })));
    }

    [HttpGet("jobs/{jobId}/media/{fileName}")]
    public IActionResult GetMedia(string jobId, string fileName)
    {
        if (!SafeJobId.IsMatch(jobId))
            return BadRequest();
        var cleanName = Path.GetFileName(fileName);
        if (string.IsNullOrWhiteSpace(cleanName) || cleanName != fileName)
            return BadRequest();
        var ext = Path.GetExtension(cleanName);
        if (!AllowedMediaExts.Contains(ext))
            return BadRequest();

        var fullPath = Path.Combine(JobsRoot, jobId, cleanName);
        if (!System.IO.File.Exists(fullPath))
            return NotFound();

        var mime = ext.ToLowerInvariant() switch
        {
            ".mp4" => "video/mp4",
            ".png" => "image/png",
            _ => "image/jpeg",
        };
        return PhysicalFile(fullPath, mime, enableRangeProcessing: true);
    }

    private StartJobResult LaunchJob(string jobId, string jobDir, Dictionary<string, object?> config)
    {
        var jobJsonPath = Path.Combine(jobDir, "job.json");
        var statusJsonPath = Path.Combine(jobDir, "status.json");
        System.IO.File.WriteAllText(jobJsonPath, JsonSerializer.Serialize(config, new JsonSerializerOptions { WriteIndented = true }));
        System.IO.File.WriteAllText(statusJsonPath, JsonSerializer.Serialize(new
        {
            jobId,
            stage = "queued",
            progress = 1,
            sourceTitle = config["title"] ?? "",
            aspectRatio = config["aspectRatio"] ?? "auto",
            duration = 0,
            refImages = Array.Empty<string>(),
            chunks = Array.Empty<object>(),
            finalVideo = (string?)null,
            thumbnail = (string?)null,
            logs = new[] { $"[{DateTime.UtcNow:HH:mm:ss}] Job queued." },
            createdAt = config["createdAt"],
        }, new JsonSerializerOptions { WriteIndented = true }));

        var pythonExe = ToolExists("python") ? "python" : "python3";
        var psi = new ProcessStartInfo
        {
            FileName = pythonExe,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            WorkingDirectory = jobDir,
        };
        psi.ArgumentList.Add(RunnerScriptPath);
        psi.ArgumentList.Add(jobJsonPath);

        var key = ResolveGeminiKey();
        if (!string.IsNullOrWhiteSpace(key))
            psi.Environment["GEMINI_API_KEY"] = key;

        var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start omni_swap_runner.py.");
        // Drain stdout/stderr asynchronously so buffers never deadlock.
        var logFile = Path.Combine(jobDir, "runner.log");
        _ = Task.Run(async () =>
        {
            try
            {
                var stdout = await proc.StandardOutput.ReadToEndAsync();
                var stderr = await proc.StandardError.ReadToEndAsync();
                await System.IO.File.WriteAllTextAsync(logFile, stdout + Environment.NewLine + stderr);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Error draining omni-swap runner logs for {JobId}", jobId);
            }
        });

        logger.LogInformation("Started Omni Swap job {JobId} (pid={Pid})", jobId, proc.Id);
        return new StartJobResult(jobId, "queued");
    }

    private static string NewJobId() =>
        $"swap_{DateTime.UtcNow:yyyyMMdd_HHmmss}_{Guid.NewGuid().ToString("N")[..6]}";

    private static string? ResolveGeminiKey()
    {
        var key = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
                  ?? Environment.GetEnvironmentVariable("GOOGLE_API_KEY");
        if (!string.IsNullOrWhiteSpace(key)) return key;
        if (OperatingSystem.IsWindows())
        {
            key = Environment.GetEnvironmentVariable("GEMINI_API_KEY", EnvironmentVariableTarget.User)
                  ?? Environment.GetEnvironmentVariable("GOOGLE_API_KEY", EnvironmentVariableTarget.User);
        }
        return key;
    }

    private static bool ToolExists(string name)
    {
        var pathEnv = Environment.GetEnvironmentVariable("PATH") ?? string.Empty;
        var exts = OperatingSystem.IsWindows() ? new[] { ".exe", ".cmd", ".bat", "" } : new[] { "" };
        foreach (var dir in pathEnv.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries))
        {
            foreach (var ext in exts)
            {
                try
                {
                    if (System.IO.File.Exists(Path.Combine(dir.Trim(), name + ext)))
                        return true;
                }
                catch { /* ignore invalid PATH segments */ }
            }
        }
        return false;
    }
}
