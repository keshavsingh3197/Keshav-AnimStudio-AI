using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Manages unified WorldPreset JSON files (presets/worlds/*.json) shared across the Angular UI,
/// Blender 5.3 (Cycles/EEVEE), and Unity 6 so any edit in the UI immediately drives both 3D engines.
/// </summary>
[ApiController]
[Route("api/world-presets")]
public sealed class WorldPresetsController : ControllerBase
{
    private static readonly Regex SafeIdRegex = new("^[a-z0-9][a-z0-9-]{0,63}$", RegexOptions.Compiled);
    private sealed record RenderJobState(string Engine, string State, DateTimeOffset StartedAt, string Message);
    private static readonly ConcurrentDictionary<string, RenderJobState> ActiveJobs = new();
    private readonly IWebHostEnvironment _env;

    public WorldPresetsController(IWebHostEnvironment env)
    {
        _env = env;
    }

    private string RepoRoot => Path.GetFullPath(Path.Combine(_env.ContentRootPath, "..", ".."));
    private string PresetsDir => Path.Combine(RepoRoot, "presets", "worlds");
    private string RendersDir => Path.Combine(RepoRoot, "renders", "worlds");
    private string DesignsDir => Path.Combine(RepoRoot, "renders", "pushpa_cricket_scene", "character_designs");

    [HttpGet("character-designs")]
    public IActionResult ListCharacterDesigns()
    {
        if (!Directory.Exists(DesignsDir))
            return Ok(Array.Empty<object>());
        var files = Directory.GetFiles(DesignsDir)
            .Where(f => f.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) || f.EndsWith(".png", StringComparison.OrdinalIgnoreCase))
            .OrderBy(f => f)
            .Select(f =>
            {
                var name = Path.GetFileName(f);
                var label = Path.GetFileNameWithoutExtension(f).Replace("_", " ");
                return new { file = name, label };
            });
        return Ok(files);
    }

    [HttpGet("character-designs/{file}")]
    public IActionResult GetCharacterDesign(string file)
    {
        if (string.IsNullOrWhiteSpace(file) || file.Contains("..") || file.Contains('/') || file.Contains('\\'))
            return BadRequest();
        var path = Path.Combine(DesignsDir, file);
        if (!System.IO.File.Exists(path))
            return NotFound();
        var mime = file.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ? "image/png" : "image/jpeg";
        return PhysicalFile(path, mime);
    }

    [HttpGet]
    public IActionResult List()
    {
        if (!Directory.Exists(PresetsDir))
            return Ok(Array.Empty<object>());

        var results = new List<object>();
        foreach (var file in Directory.GetFiles(PresetsDir, "*.json").OrderBy(f => f))
        {
            try
            {
                using var doc = JsonDocument.Parse(System.IO.File.ReadAllText(file));
                var id = doc.RootElement.TryGetProperty("id", out var idEl)
                    ? idEl.GetString() ?? Path.GetFileNameWithoutExtension(file)
                    : Path.GetFileNameWithoutExtension(file);
                results.Add(new
                {
                    id,
                    preset = doc.RootElement.Clone(),
                    hasBlenderPreview = System.IO.File.Exists(Path.Combine(RendersDir, $"{id}_blender.png")),
                    hasUnityPreview = System.IO.File.Exists(Path.Combine(RendersDir, $"{id}_unity.png")),
                });
            }
            catch
            {
                // Skip malformed preset files
            }
        }
        return Ok(results);
    }

    [HttpPut("{id}")]
    public IActionResult Save(string id, [FromBody] JsonElement preset)
    {
        if (!SafeIdRegex.IsMatch(id))
            return BadRequest(new { error = "Invalid preset id. Use lowercase letters, numbers, and hyphens only." });

        Directory.CreateDirectory(PresetsDir);
        var path = Path.Combine(PresetsDir, $"{id}.json");
        var formatted = JsonSerializer.Serialize(preset, new JsonSerializerOptions { WriteIndented = true });
        System.IO.File.WriteAllText(path, formatted);
        return Ok(new { saved = true, id, path });
    }

    [HttpGet("{id}/preview")]
    public IActionResult GetPreview(string id, [FromQuery] string engine = "blender")
    {
        if (!SafeIdRegex.IsMatch(id))
            return BadRequest();
        var suffix = string.Equals(engine, "unity", StringComparison.OrdinalIgnoreCase) ? "unity" : "blender";
        var file = Path.Combine(RendersDir, $"{id}_{suffix}.png");
        if (!System.IO.File.Exists(file))
            return NotFound();
        return PhysicalFile(file, "image/png");
    }

    [HttpGet("{id}/status")]
    public IActionResult GetStatus(string id)
    {
        if (!SafeIdRegex.IsMatch(id))
            return BadRequest();
        var hasBlender = System.IO.File.Exists(Path.Combine(RendersDir, $"{id}_blender.png"));
        var hasUnity = System.IO.File.Exists(Path.Combine(RendersDir, $"{id}_unity.png"));
        var hasBlendFile = System.IO.File.Exists(Path.Combine(RendersDir, $"{id}.blend"));
        ActiveJobs.TryGetValue(id, out var job);
        var elapsedSec = job is null ? 0 : (int)Math.Max(0, (DateTimeOffset.UtcNow - job.StartedAt).TotalSeconds);
        return Ok(new
        {
            id,
            state = job?.State ?? "idle",
            engine = job?.Engine ?? "",
            message = job?.Message ?? "",
            elapsedSec,
            hasBlenderPreview = hasBlender,
            hasUnityPreview = hasUnity,
            hasBlendFile,
        });
    }

    [HttpPost("{id}/render")]
    public IActionResult TriggerRender(string id, [FromQuery] string engine = "blender")
    {
        if (!SafeIdRegex.IsMatch(id))
            return BadRequest(new { error = "Invalid preset id." });

        var presetPath = Path.Combine(PresetsDir, $"{id}.json");
        if (!System.IO.File.Exists(presetPath))
            return NotFound(new { error = $"Preset '{id}' not found." });

        if (string.Equals(engine, "blender", StringComparison.OrdinalIgnoreCase))
        {
            var blenderExe = @"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe";
            var scriptPath = Path.Combine(RepoRoot, "engines", "blender-world-studio", "build_from_preset.py");
            if (!System.IO.File.Exists(blenderExe))
                return StatusCode(503, new { error = "Blender 5.3 not found at default install path." });

            var psi = new ProcessStartInfo
            {
                FileName = blenderExe,
                Arguments = $"--background --python \"{scriptPath}\" -- \"{presetPath}\"",
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            StartTrackedJob(id, "blender", psi, "Rendering in Blender 5.3 (Cycles + MPFB2)...");
            return Accepted(new { started = true, engine = "blender", id });
        }

        if (string.Equals(engine, "unity", StringComparison.OrdinalIgnoreCase))
        {
            var unityExe = @"C:\Program Files\Unity\Hub\Editor\6000.6.11f1\Editor\Unity.exe";
            var projectPath = Path.Combine(RepoRoot, "engines", "unity-pushpa-studio");
            if (!System.IO.File.Exists(unityExe))
                return StatusCode(503, new { error = "Unity 6 not found at default install path." });

            var psi = new ProcessStartInfo
            {
                FileName = unityExe,
                Arguments = $"-batchmode -quit -projectPath \"{projectPath}\" -executeMethod PushpaStudio.Editor.UnityWorldPresetRunner.BuildFromArgs -presetId \"{id}\"",
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            StartTrackedJob(id, "unity", psi, "Building live world in Unity 6...");
            return Accepted(new { started = true, engine = "unity", id });
        }

        return BadRequest(new { error = "Engine must be 'blender' or 'unity'." });
    }

    private static void StartTrackedJob(string id, string engine, ProcessStartInfo psi, string startMsg)
    {
        var startedAt = DateTimeOffset.UtcNow;
        ActiveJobs[id] = new RenderJobState(engine, "running", startedAt, startMsg);
        var proc = Process.Start(psi);
        if (proc is null)
        {
            ActiveJobs[id] = new RenderJobState(engine, "failed", startedAt, $"Could not start {engine}.");
            return;
        }
        proc.EnableRaisingEvents = true;
        proc.Exited += (_, _) =>
        {
            var ok = proc.ExitCode == 0;
            ActiveJobs[id] = new RenderJobState(
                engine,
                ok ? "done" : "failed",
                startedAt,
                ok ? $"{engine.ToUpperInvariant()} render finished!" : $"{engine.ToUpperInvariant()} exited with code {proc.ExitCode}.");
            proc.Dispose();
        };
    }

    public sealed record FromYoutubeRequest(string Url, string? Engine = "blender", bool AutoRender = false);

    [HttpPost("from-youtube")]
    public async Task<IActionResult> CreateFromYoutube([FromBody] FromYoutubeRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Url) ||
            !(request.Url.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
              request.Url.StartsWith("http://", StringComparison.OrdinalIgnoreCase)))
        {
            return BadRequest(new { error = "Please provide a valid YouTube video or channel URL." });
        }

        // Fetch metadata from YouTube video or latest channel video via yt-dlp
        string title = "YouTube World";
        string description = "";
        int durationSec = 120;
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = "yt-dlp",
                ArgumentList = { "--playlist-items", "1", "--dump-json", "--no-warnings", request.Url.Trim() },
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            using var proc = Process.Start(psi);
            if (proc is not null)
            {
                var stdout = await proc.StandardOutput.ReadToEndAsync(ct);
                await proc.WaitForExitAsync(ct);
                var firstLine = stdout.Split('\n', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
                if (!string.IsNullOrWhiteSpace(firstLine))
                {
                    using var meta = JsonDocument.Parse(firstLine);
                    if (meta.RootElement.TryGetProperty("title", out var tEl) && tEl.GetString() is { Length: > 0 } t)
                        title = t;
                    if (meta.RootElement.TryGetProperty("description", out var dEl) && dEl.GetString() is string d)
                        description = d.Length > 400 ? d[..400] : d;
                    if (meta.RootElement.TryGetProperty("duration", out var durEl) && durEl.TryGetInt32(out var dur))
                        durationSec = dur;
                }
            }
        }
        catch
        {
            // Fallback gracefully to URL-based slug if yt-dlp is unavailable
        }

        var combined = $"{title} {description}".ToLowerInvariant();
        string biome = "lake_village";
        string timeOfDay = "sunset";
        double[] sunColor = [1.0, 0.72, 0.34];
        double[] skyColor = [0.42, 0.28, 0.18];
        bool waterEnabled = true;
        int popCount = 8;
        string popArchetype = "villagers";
        string heroAction = "hero_swagger";

        if (combined.Contains("dragon") || combined.Contains("port") || combined.Contains("container") ||
            combined.Contains("teaser") || combined.Contains("glimpse") || combined.Contains("action"))
        {
            biome = "shipping_port";
            timeOfDay = "golden_sunrise";
            sunColor = [1.0, 0.70, 0.22];
            skyColor = [0.28, 0.14, 0.04];
            waterEnabled = false;
            popCount = 6;
            popArchetype = "gang_silhouettes";
            heroAction = "stride_shotgun";
        }
        else if (combined.Contains("song") || combined.Contains("dance") || combined.Contains("cricket") ||
                 combined.Contains("pushpa") || combined.Contains("festival") || combined.Contains("stage"))
        {
            biome = "cricket_stage";
            timeOfDay = "daylight";
            sunColor = [1.0, 0.93, 0.82];
            skyColor = [0.34, 0.36, 0.40];
            waterEnabled = false;
            popCount = 10;
            popArchetype = "cricket_crowd";
            heroAction = "hero_swagger";
        }

        var slug = Regex.Replace(title.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        if (string.IsNullOrWhiteSpace(slug)) slug = $"yt-world-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}";
        if (slug.Length > 42) slug = slug[..42].TrimEnd('-');
        var preferredEngine = string.Equals(request.Engine, "unity", StringComparison.OrdinalIgnoreCase) ? "unity" : "blender";

        var presetObj = new
        {
            id = slug,
            name = title.Length > 60 ? title[..60] : title,
            description = $"Auto-generated from YouTube ({durationSec}s): {(string.IsNullOrWhiteSpace(description) ? title : description.Split('\n')[0])}",
            sourceYoutubeUrl = request.Url.Trim(),
            engine = new
            {
                preferred = preferredEngine,
                blenderMode = "cycles",
                unityEnabled = true,
                resolution = new { width = 1280, height = 720 },
                fps = 24,
                samples = 24,
            },
            world = new
            {
                biome,
                timeOfDay,
                fogDensity = biome == "shipping_port" ? 0.018 : 0.010,
                sunColor,
                skyColor,
                water = new { enabled = waterEnabled, color = new[] { 0.04, 0.22, 0.30 }, roughness = 0.06, hasBoat = waterEnabled },
                structures = biome == "lake_village"
                    ? new object[] { new { id = "home_1", kind = "indian_home", label = "Village Home", position = new[] { -3.8, 4.5, 0.0 }, yawDeg = 18, wallColor = new[] { 0.92, 0.78, 0.56 }, roofColor = new[] { 0.68, 0.22, 0.10 } } }
                    : new object[] { new { id = "main_set", kind = biome, label = biome == "shipping_port" ? "Container Canyon" : "Festival Stage", position = new[] { 0.0, 3.0, 0.0 }, yawDeg = 0, wallColor = new[] { 0.14, 0.18, 0.18 }, roofColor = new[] { 0.46, 0.08, 0.08 } } },
            },
            characters = new object[]
            {
                new
                {
                    id = "hero_lead",
                    name = "Hero Lead",
                    role = "hero",
                    age = 0.50,
                    muscle = 0.72,
                    height = 0.63,
                    skinColor = new[] { 0.44, 0.27, 0.17 },
                    shirtColor = biome == "shipping_port" ? new[] { 0.18, 0.085, 0.045 } : new[] { 0.06, 0.46, 0.34 },
                    pantColor = new[] { 0.16, 0.15, 0.19 },
                    hairStyle = "pushpa",
                    beardStyle = "pushpa",
                    position = new[] { 0.0, 0.0, 0.0 },
                    yawDeg = 6,
                    action = heroAction,
                    voice = "Fenrir",
                },
                new
                {
                    id = "sidekick",
                    name = "Companion",
                    role = "supporting",
                    age = 0.48,
                    muscle = 0.60,
                    height = 0.58,
                    skinColor = new[] { 0.34, 0.20, 0.13 },
                    shirtColor = new[] { 0.76, 0.52, 0.18 },
                    pantColor = new[] { 0.16, 0.16, 0.20 },
                    hairStyle = "curly",
                    beardStyle = "full",
                    position = new[] { -1.3, 0.5, 0.0 },
                    yawDeg = -22,
                    action = "talking",
                    voice = "Puck",
                },
            },
            population = new { count = popCount, archetype = popArchetype, activity = "live_world", spreadRadius = 5.5 },
            camera = new { preset = "cinema_wide", lensMm = 40, position = new[] { 0.2, -4.6, 1.65 }, lookAt = new[] { 0.0, 1.2, 1.25 } },
        };

        Directory.CreateDirectory(PresetsDir);
        var path = Path.Combine(PresetsDir, $"{slug}.json");
        var json = JsonSerializer.Serialize(presetObj, new JsonSerializerOptions { WriteIndented = true });
        await System.IO.File.WriteAllTextAsync(path, json, ct);

        if (request.AutoRender)
            TriggerRender(slug, preferredEngine);

        return Ok(new { id = slug, preset = presetObj, hasBlenderPreview = false, hasUnityPreview = false });
    }
}
