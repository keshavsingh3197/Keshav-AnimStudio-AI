using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Self-Learning Video-Diffusion API (Cloud GPU Wan 2.1 / LTX-Video + LoRA Training + Gemini Omni).
/// Works cleanly on CPU-only laptops by collecting training datasets locally and dispatching heavy
/// video diffusion & LoRA fine-tuning to your Cloud GPU worker or Gemini Omni API.
/// </summary>
[ApiController]
[Route("api/video-diffusion")]
public sealed class VideoDiffusionController : ControllerBase
{
    private static readonly Regex SafeTagRegex = new("^[a-z0-9][a-z0-9_-]{0,48}$", RegexOptions.Compiled);
    private readonly IWebHostEnvironment _env;

    public VideoDiffusionController(IWebHostEnvironment env)
    {
        _env = env;
    }

    private string RepoRoot => Path.GetFullPath(Path.Combine(_env.ContentRootPath, "..", ".."));
    private string DatasetRoot => Path.Combine(RepoRoot, "training_data");
    private string LorasDir => Path.Combine(RepoRoot, "presets", "loras");
    private string DesignsDir => Path.Combine(RepoRoot, "renders", "pushpa_cricket_scene", "character_designs");
    private string WorkerDir => Path.Combine(RepoRoot, "engines", "video-diffusion-worker");

    [HttpGet("status")]
    public IActionResult GetStatus()
    {
        var datasets = new List<object>();
        if (Directory.Exists(DatasetRoot))
        {
            foreach (var dir in Directory.GetDirectories(DatasetRoot).OrderBy(d => d))
            {
                var tag = Path.GetFileName(dir);
                var meta = Path.Combine(dir, "metadata.jsonl");
                var count = System.IO.File.Exists(meta)
                    ? System.IO.File.ReadAllLines(meta).Count(l => !string.IsNullOrWhiteSpace(l))
                    : 0;
                datasets.Add(new { tag, samples = count });
            }
        }

        var loras = Directory.Exists(LorasDir)
            ? Directory.GetFiles(LorasDir, "*.safetensors").Select(Path.GetFileName).OrderBy(x => x).ToArray()
            : Array.Empty<string?>();

        var jobsDir = Path.Combine(LorasDir, "jobs");
        var pendingJobs = Directory.Exists(jobsDir)
            ? Directory.GetFiles(jobsDir, "*_train_job.json").Select(Path.GetFileName).OrderBy(x => x).ToArray()
            : Array.Empty<string?>();

        return Ok(new
        {
            cloudGpuUrl = Environment.GetEnvironmentVariable("ANIMSTUDIO_CLOUD_GPU_URL") ?? "",
            hasGeminiKey = !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("GEMINI_API_KEY")),
            datasets,
            trainedLoras = loras,
            trainingJobs = pendingJobs,
        });
    }

    public sealed record ApproveSampleRequest(string Tag, string DesignFile, string Caption, string? TriggerWord = null);

    [HttpPost("dataset/approve")]
    public async Task<IActionResult> ApproveDesignForTraining([FromBody] ApproveSampleRequest req, CancellationToken ct)
    {
        var tag = (req.Tag ?? "").Trim().ToLowerInvariant();
        if (!SafeTagRegex.IsMatch(tag))
            return BadRequest(new { error = "Invalid dataset tag. Use lowercase letters, numbers, hyphens, or underscores." });
        if (string.IsNullOrWhiteSpace(req.DesignFile) || req.DesignFile.Contains("..") || req.DesignFile.Contains('/') || req.DesignFile.Contains('\\'))
            return BadRequest(new { error = "Invalid design file name." });

        var srcPath = Path.Combine(DesignsDir, req.DesignFile);
        if (!System.IO.File.Exists(srcPath))
            return NotFound(new { error = $"Character design '{req.DesignFile}' not found." });

        var script = Path.Combine(WorkerDir, "dataset_collector.py");
        var psi = new ProcessStartInfo
        {
            FileName = "python",
            ArgumentList = { script, "--tag", tag, "--file", srcPath, "--caption", req.Caption ?? req.DesignFile, "--trigger", req.TriggerWord ?? tag },
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        using var proc = Process.Start(psi);
        if (proc is null) return StatusCode(500, new { error = "Failed to start dataset_collector.py." });
        var stdout = await proc.StandardOutput.ReadToEndAsync(ct);
        var stderr = await proc.StandardError.ReadToEndAsync(ct);
        await proc.WaitForExitAsync(ct);
        if (proc.ExitCode != 0)
            return StatusCode(500, new { error = string.IsNullOrWhiteSpace(stderr) ? "Dataset collector failed." : stderr });

        return Ok(JsonDocument.Parse(stdout).RootElement.Clone());
    }

    public sealed record TrainLoraRequest(string Tag, string? BaseModel = "Wan-AI/Wan2.1-I2V-14B-480P-Diffusers", int Steps = 800, int Rank = 16);

    [HttpPost("train-lora")]
    public async Task<IActionResult> CreateLoraTrainingJob([FromBody] TrainLoraRequest req, CancellationToken ct)
    {
        var tag = (req.Tag ?? "").Trim().ToLowerInvariant();
        if (!SafeTagRegex.IsMatch(tag))
            return BadRequest(new { error = "Invalid dataset tag." });

        var script = Path.Combine(WorkerDir, "train_lora_cloud.py");
        var psi = new ProcessStartInfo
        {
            FileName = "python",
            ArgumentList =
            {
                script, "--tag", tag,
                "--base-model", string.IsNullOrWhiteSpace(req.BaseModel) ? "Wan-AI/Wan2.1-I2V-14B-480P-Diffusers" : req.BaseModel,
                "--steps", Math.Clamp(req.Steps, 100, 4000).ToString(),
                "--rank", Math.Clamp(req.Rank, 4, 64).ToString(),
            },
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        using var proc = Process.Start(psi);
        if (proc is null) return StatusCode(500, new { error = "Failed to start train_lora_cloud.py." });
        var stdout = await proc.StandardOutput.ReadToEndAsync(ct);
        var stderr = await proc.StandardError.ReadToEndAsync(ct);
        await proc.WaitForExitAsync(ct);
        if (proc.ExitCode != 0)
            return BadRequest(new { error = string.IsNullOrWhiteSpace(stderr) ? stdout : stderr });

        var jobFile = Path.Combine(LorasDir, "jobs", $"{tag}_train_job.json");
        var jobJson = System.IO.File.Exists(jobFile)
            ? JsonDocument.Parse(await System.IO.File.ReadAllTextAsync(jobFile, ct)).RootElement.Clone()
            : default;
        return Ok(new { created = true, tag, jobFile, job = jobJson });
    }

    [HttpGet("kaggle-cartoon-notebook")]
    public async Task<IActionResult> DownloadKaggleCartoonNotebook(CancellationToken ct)
    {
        var nbPath = Path.Combine(WorkerDir, "kaggle_pushpa2_full_cartoon.ipynb");
        if (!System.IO.File.Exists(nbPath))
        {
            var script = Path.Combine(WorkerDir, "build_kaggle_cartoon_notebook.py");
            if (System.IO.File.Exists(script))
            {
                var psi = new ProcessStartInfo
                {
                    FileName = "python",
                    ArgumentList = { script },
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                };
                using var proc = Process.Start(psi);
                if (proc is not null) await proc.WaitForExitAsync(ct);
            }
        }
        if (!System.IO.File.Exists(nbPath))
            return NotFound(new { error = "Kaggle cartoon notebook not found." });

        var bytes = await System.IO.File.ReadAllBytesAsync(nbPath, ct);
        return File(bytes, "application/x-ipynb+json", "Pushpa2_Full_Cartoon_Kaggle_GPU.ipynb");
    }
}
