using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Colab Pro GPU Helper API Bridge.
/// Connects AnimStudio AI directly to your Google Colab Pro (T4/L4) FastAPI worker for the 4 things
/// Colab Pro is fastest & cheapest at:
///   1) 3D Pixar / 2D Cartoon Character Sheets
///   2) 16:9 Cartoon Scene Backgrounds
///   3) Hindi Talking Character / Lip-Sync Clips (1080p MP4)
///   4) 2x/4x HD/4K Cartoon Upscaling
/// </summary>
[ApiController]
[Route("api/colab-gpu")]
public sealed class ColabGpuController : ControllerBase
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromMinutes(5) };
    private static readonly Regex SafeFileRegex = new("^[a-zA-Z0-9._-]+$", RegexOptions.Compiled);
    private readonly IWebHostEnvironment _env;

    public ColabGpuController(IWebHostEnvironment env)
    {
        _env = env;
    }

    private string RepoRoot => Path.GetFullPath(Path.Combine(_env.ContentRootPath, "..", ".."));
    private string ConfigPath => Path.Combine(RepoRoot, "presets", "colab_gpu_config.json");
    private string NotebookPath => Path.Combine(RepoRoot, "engines", "colab-gpu-worker", "AnimStudio_Colab_Pro_GPU_Server.ipynb");
    private string OutputsDir => Path.Combine(RepoRoot, "renders", "colab_gpu_outputs");
    private string DesignsDir => Path.Combine(RepoRoot, "renders", "pushpa_cricket_scene", "character_designs");

    private string ReadSavedUrl()
    {
        try
        {
            if (System.IO.File.Exists(ConfigPath))
            {
                using var doc = JsonDocument.Parse(System.IO.File.ReadAllText(ConfigPath));
                if (doc.RootElement.TryGetProperty("url", out var u))
                    return (u.GetString() ?? "").Trim().TrimEnd('/');
            }
        }
        catch { }
        return "";
    }

    private void SaveUrl(string url)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(ConfigPath)!);
        var json = JsonSerializer.Serialize(new { url = url.Trim().TrimEnd('/'), updatedAt = DateTimeOffset.UtcNow });
        System.IO.File.WriteAllText(ConfigPath, json);
    }

    [HttpGet("notebook")]
    public async Task<IActionResult> DownloadWorkerNotebook(CancellationToken ct)
    {
        if (!System.IO.File.Exists(NotebookPath))
            return NotFound(new { error = "Colab Pro Worker notebook not found." });
        var bytes = await System.IO.File.ReadAllBytesAsync(NotebookPath, ct);
        return File(bytes, "application/x-ipynb+json", "AnimStudio_Colab_Pro_GPU_Server.ipynb");
    }

    [HttpGet("config")]
    public IActionResult GetConfig()
    {
        Directory.CreateDirectory(OutputsDir);
        var outputs = Directory.GetFiles(OutputsDir)
            .Select(f => new FileInfo(f))
            .OrderByDescending(fi => fi.LastWriteTimeUtc)
            .Take(24)
            .Select(fi => new
            {
                file = fi.Name,
                kind = fi.Extension.Equals(".mp4", StringComparison.OrdinalIgnoreCase) ? "video" : "image",
                sizeKb = Math.Round(fi.Length / 1024.0, 1),
                url = $"/api/colab-gpu/outputs/{fi.Name}",
            })
            .ToArray();

        return Ok(new
        {
            colabUrl = ReadSavedUrl(),
            outputs,
        });
    }

    public sealed record ConnectReq(string Url);

    [HttpPost("connect")]
    public async Task<IActionResult> Connect([FromBody] ConnectReq req, CancellationToken ct)
    {
        var url = (req.Url ?? "").Trim().TrimEnd('/');
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http"))
            return BadRequest(new { error = "Please paste a valid https://...trycloudflare.com URL from Colab." });

        SaveUrl(url);
        try
        {
            using var resp = await Http.GetAsync($"{url}/health", ct);
            var body = await resp.Content.ReadAsStringAsync(ct);
            if (!resp.IsSuccessStatusCode)
                return StatusCode(502, new { error = $"Colab server responded {(int)resp.StatusCode}.", colabUrl = url });
            var health = JsonDocument.Parse(body).RootElement.Clone();
            return Ok(new { connected = true, colabUrl = url, health });
        }
        catch (Exception ex)
        {
            return StatusCode(502, new { connected = false, colabUrl = url, error = $"Could not reach Colab GPU server: {ex.Message}" });
        }
    }

    [HttpPost("shutdown")]
    public async Task<IActionResult> ShutdownColab(CancellationToken ct)
    {
        var url = ReadSavedUrl();
        if (!string.IsNullOrWhiteSpace(url))
        {
            try { await Http.PostAsync($"{url}/shutdown", null, ct); } catch { }
        }
        SaveUrl("");
        return Ok(new { stopped = true, message = "Colab GPU helper stopped cleanly. Remember to disconnect runtime in Colab if still open." });
    }

    public sealed record GenerateAssetReq(string Kind, string Style, string Prompt, int Width = 1024, int Height = 576, int Seed = 4242);

    [HttpPost("generate-asset")]
    public async Task<IActionResult> GenerateAsset([FromBody] GenerateAssetReq req, CancellationToken ct)
    {
        var url = ReadSavedUrl();
        if (string.IsNullOrWhiteSpace(url))
            return BadRequest(new { error = "Connect your Colab Pro GPU URL first." });
        if (string.IsNullOrWhiteSpace(req.Prompt))
            return BadRequest(new { error = "Enter a prompt describing the character or background." });

        var payload = new
        {
            kind = req.Kind == "background" ? "background" : "character",
            style = req.Style == "2d-cartoon" ? "2d-cartoon" : "3d-pixar",
            prompt = req.Prompt.Trim(),
            width = req.Width,
            height = req.Height,
            seed = req.Seed,
        };

        using var resp = await Http.PostAsJsonAsync($"{url}/generate-asset", payload, ct);
        var raw = await resp.Content.ReadAsStringAsync(ct);
        if (!resp.IsSuccessStatusCode)
            return StatusCode(502, new { error = $"Colab GPU returned {(int)resp.StatusCode}: {raw}" });

        using var doc = JsonDocument.Parse(raw);
        var b64 = doc.RootElement.GetProperty("imageBase64").GetString() ?? "";
        var bytes = Convert.FromBase64String(b64);

        Directory.CreateDirectory(OutputsDir);
        var stamp = DateTime.UtcNow.ToString("yyyyMMdd_HHmmss");
        var prefix = payload.kind == "background" ? "bg" : "char";
        var fileName = $"{prefix}_{payload.style}_{stamp}.png";
        var outPath = Path.Combine(OutputsDir, fileName);
        await System.IO.File.WriteAllBytesAsync(outPath, bytes, ct);

        return Ok(new
        {
            ok = true,
            file = fileName,
            kind = "image",
            url = $"/api/colab-gpu/outputs/{fileName}",
            sizeKb = Math.Round(bytes.Length / 1024.0, 1),
        });
    }

    public sealed record LipSyncReq(string SourceFile, string SourceBucket, string Dialogue, string Voice = "hi-IN-MadhurNeural", string Rate = "+0%", string Pitch = "+0Hz");

    [HttpPost("lip-sync")]
    public async Task<IActionResult> GenerateLipSync([FromBody] LipSyncReq req, CancellationToken ct)
    {
        var url = ReadSavedUrl();
        if (string.IsNullOrWhiteSpace(url))
            return BadRequest(new { error = "Connect your Colab Pro GPU URL first." });
        if (string.IsNullOrWhiteSpace(req.Dialogue))
            return BadRequest(new { error = "Enter Hindi/English dialogue text for the character to speak." });
        if (string.IsNullOrWhiteSpace(req.SourceFile) || !SafeFileRegex.IsMatch(req.SourceFile))
            return BadRequest(new { error = "Invalid character image file." });

        var dir = req.SourceBucket == "designs" ? DesignsDir : OutputsDir;
        var imgPath = Path.Combine(dir, req.SourceFile);
        if (!System.IO.File.Exists(imgPath))
            return NotFound(new { error = $"Character image '{req.SourceFile}' not found." });

        var imgB64 = Convert.ToBase64String(await System.IO.File.ReadAllBytesAsync(imgPath, ct));
        var payload = new
        {
            imageBase64 = imgB64,
            dialogue = req.Dialogue.Trim(),
            voice = string.IsNullOrWhiteSpace(req.Voice) ? "hi-IN-MadhurNeural" : req.Voice,
            rate = string.IsNullOrWhiteSpace(req.Rate) ? "+0%" : req.Rate,
            pitch = string.IsNullOrWhiteSpace(req.Pitch) ? "+0Hz" : req.Pitch,
        };

        using var resp = await Http.PostAsJsonAsync($"{url}/lip-sync", payload, ct);
        var raw = await resp.Content.ReadAsStringAsync(ct);
        if (!resp.IsSuccessStatusCode)
            return StatusCode(502, new { error = $"Colab GPU returned {(int)resp.StatusCode}: {raw}" });

        using var doc = JsonDocument.Parse(raw);
        var mp4B64 = doc.RootElement.GetProperty("videoBase64").GetString() ?? "";
        var dur = doc.RootElement.TryGetProperty("durationSec", out var d) ? d.GetDouble() : 0.0;
        var bytes = Convert.FromBase64String(mp4B64);

        Directory.CreateDirectory(OutputsDir);
        var fileName = $"talking_{DateTime.UtcNow:yyyyMMdd_HHmmss}.mp4";
        await System.IO.File.WriteAllBytesAsync(Path.Combine(OutputsDir, fileName), bytes, ct);

        return Ok(new
        {
            ok = true,
            file = fileName,
            kind = "video",
            durationSec = dur,
            url = $"/api/colab-gpu/outputs/{fileName}",
            sizeKb = Math.Round(bytes.Length / 1024.0, 1),
        });
    }

    public sealed record UpscaleReq(string FileName, int Scale = 2);

    [HttpPost("upscale")]
    public async Task<IActionResult> UpscaleImage([FromBody] UpscaleReq req, CancellationToken ct)
    {
        var url = ReadSavedUrl();
        if (string.IsNullOrWhiteSpace(url))
            return BadRequest(new { error = "Connect your Colab Pro GPU URL first." });
        if (string.IsNullOrWhiteSpace(req.FileName) || !SafeFileRegex.IsMatch(req.FileName))
            return BadRequest(new { error = "Invalid image file name." });

        var srcPath = Path.Combine(OutputsDir, req.FileName);
        if (!System.IO.File.Exists(srcPath))
            return NotFound(new { error = "Image not found." });

        var imgB64 = Convert.ToBase64String(await System.IO.File.ReadAllBytesAsync(srcPath, ct));
        using var resp = await Http.PostAsJsonAsync($"{url}/upscale-image", new { imageBase64 = imgB64, scale = req.Scale }, ct);
        var raw = await resp.Content.ReadAsStringAsync(ct);
        if (!resp.IsSuccessStatusCode)
            return StatusCode(502, new { error = $"Colab GPU returned {(int)resp.StatusCode}: {raw}" });

        using var doc = JsonDocument.Parse(raw);
        var upBytes = Convert.FromBase64String(doc.RootElement.GetProperty("imageBase64").GetString() ?? "");
        var outName = $"hd_{Path.GetFileNameWithoutExtension(req.FileName)}_{DateTime.UtcNow:HHmmss}.png";
        await System.IO.File.WriteAllBytesAsync(Path.Combine(OutputsDir, outName), upBytes, ct);

        return Ok(new
        {
            ok = true,
            file = outName,
            kind = "image",
            url = $"/api/colab-gpu/outputs/{outName}",
            sizeKb = Math.Round(upBytes.Length / 1024.0, 1),
        });
    }

    [HttpGet("outputs/{fileName}")]
    public IActionResult GetOutputFile(string fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName) || !SafeFileRegex.IsMatch(fileName))
            return BadRequest();
        var path = Path.Combine(OutputsDir, fileName);
        if (!System.IO.File.Exists(path))
            return NotFound();
        var mime = fileName.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase) ? "video/mp4" : "image/png";
        return PhysicalFile(path, mime, enableRangeProcessing: true);
    }
}
