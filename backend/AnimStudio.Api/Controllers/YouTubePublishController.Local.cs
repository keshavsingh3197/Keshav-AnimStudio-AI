using System.Diagnostics;
using AnimStudio.Api.Common;
using AnimStudio.Application.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

public sealed partial class YouTubePublishController
{
    public sealed record LocalYouTubePublishRequest(
        string? ChannelId,
        string? VideoRelativePath,
        string? ThumbnailRelativePath,
        YouTubeVideoMetadata? Metadata,
        double DurationSeconds = 58.12,
        int Width = 1080,
        int Height = 1920);

    public sealed record AnalyzeRemakeRequest(string? Url, string? Format = "9x16");

    /// <summary>Lists finished rendered MP4 videos under <c>renders/</c> for 1-click scheduling.</summary>
    [HttpGet("local-renders")]
    public IActionResult ListLocalRenders([FromServices] IWebHostEnvironment webEnv)
    {
        var rendersRoot = Path.GetFullPath(Path.Combine(webEnv.ContentRootPath, "..", "..", "renders"));
        if (!Directory.Exists(rendersRoot))
            return Ok(ApiResponse<object>.Ok(Array.Empty<object>()));

        var files = Directory.GetFiles(rendersRoot, "*.mp4", SearchOption.AllDirectories)
            .Where(p => !p.Contains($"{Path.DirectorySeparatorChar}_work{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase)
                     && !p.Contains($"{Path.DirectorySeparatorChar}source_", StringComparison.OrdinalIgnoreCase)
                     && !Path.GetFileName(p).Equals("source_short.mp4", StringComparison.OrdinalIgnoreCase))
            .Select(p => new FileInfo(p))
            .OrderByDescending(fi => fi.LastWriteTimeUtc)
            .Take(20)
            .Select(fi =>
            {
                var dir = fi.DirectoryName;
                string? thumbRel = null;
                if (dir is not null)
                {
                    var thumbFile = Directory.GetFiles(dir, "*.jpg")
                        .Concat(Directory.GetFiles(dir, "*.jpeg"))
                        .Concat(Directory.GetFiles(dir, "*.png"))
                        .FirstOrDefault(t =>
                        {
                            var tn = Path.GetFileName(t);
                            return tn.Contains("thumb", StringComparison.OrdinalIgnoreCase)
                                && !tn.Contains("ref_thumb", StringComparison.OrdinalIgnoreCase)
                                && !tn.Contains("contact", StringComparison.OrdinalIgnoreCase);
                        });
                    if (thumbFile is not null)
                        thumbRel = Path.GetRelativePath(rendersRoot, thumbFile).Replace('\\', '/');
                }
                return new
                {
                    relativePath = Path.GetRelativePath(rendersRoot, fi.FullName).Replace('\\', '/'),
                    fileName = fi.Name,
                    sizeMb = Math.Round(fi.Length / (1024.0 * 1024.0), 1),
                    updatedUtc = fi.LastWriteTimeUtc,
                    isShort = fi.Name.Contains("9x16", StringComparison.OrdinalIgnoreCase) || fi.Name.Contains("Short", StringComparison.OrdinalIgnoreCase),
                    thumbnailRelativePath = thumbRel,
                };
            })
            .ToArray();

        // Suggest next optimal IST morning slot (07:00 AM IST = 01:30 UTC) for Indian Bhakti/Shorts SEO
        var istNow = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(5.5));
        var nextMorningIst = new DateTimeOffset(istNow.Year, istNow.Month, istNow.Day, 7, 0, 0, TimeSpan.FromHours(5.5));
        if (nextMorningIst <= istNow.AddMinutes(30))
            nextMorningIst = nextMorningIst.AddDays(1);

        return Ok(ApiResponse<object>.Ok(new
        {
            renders = files,
            suggestedPublishAtUtc = nextMorningIst.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"),
            suggestedLabel = $"{nextMorningIst:ddd, MMM dd, yyyy} · 7:00 AM IST (Peak Morning Bhakti SEO Window)",
        }));
    }

    /// <summary>
    /// Analyzes any YouTube video/Short link via yt-dlp and generates a ready-to-use 3D scene prompt pack,
    /// SEO title/description/tags, and best channel schedule slot.
    /// </summary>
    [HttpPost("analyze-remake")]
    public async Task<IActionResult> AnalyzeRemake([FromBody] AnalyzeRemakeRequest? req, CancellationToken ct)
    {
        var url = (req?.Url ?? "").Trim();
        if (string.IsNullOrWhiteSpace(url) || (!url.Contains("youtube.com", StringComparison.OrdinalIgnoreCase) && !url.Contains("youtu.be", StringComparison.OrdinalIgnoreCase)))
            return BadRequest(ApiResponse<object>.Fail("Paste a valid YouTube video or Shorts URL."));

        var title = "Devotional 3D Animated Story";
        var durationSec = 58.0;
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = "yt-dlp",
                ArgumentList = { "--skip-download", "--print", "%(title)s ||| %(duration)s", url },
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            using var proc = Process.Start(psi);
            if (proc is not null)
            {
                var stdout = (await proc.StandardOutput.ReadToEndAsync(ct)).Trim();
                await proc.WaitForExitAsync(ct);
                var line = stdout.Split('\n', StringSplitOptions.RemoveEmptyEntries).LastOrDefault() ?? "";
                var parts = line.Split("|||", StringSplitOptions.TrimEntries);
                if (parts.Length >= 1 && !string.IsNullOrWhiteSpace(parts[0])) title = parts[0];
                if (parts.Length >= 2 && double.TryParse(parts[1], out var d) && d > 0) durationSec = d;
            }
        }
        catch { }

        var isShort = (req?.Format ?? "9x16").Contains("9", StringComparison.OrdinalIgnoreCase) || durationSec <= 65;
        var ratio = isShort ? "9:16 VERTICAL portrait (1080x1920)" : "16:9 widescreen (1920x1080)";
        var istNow = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(5.5));
        var nextMorningIst = new DateTimeOffset(istNow.Year, istNow.Month, istNow.Day, 7, 0, 0, TimeSpan.FromHours(5.5));
        if (nextMorningIst <= istNow.AddMinutes(30)) nextMorningIst = nextMorningIst.AddDays(1);

        var prompts = new[]
        {
            $"Scene 1 (Opening Hook): {ratio} stylized 3D Pixar/DreamWorks epic mythological cinema still introducing the main characters of '{title}', dramatic golden lighting, ultra-sharp faces, NO text, NO watermark.",
            $"Scene 2 (Rising Action): {ratio} stylized 3D Pixar epic close-up hero stance with calm divine aura and golden sunlight halo, ultra-sharp expressive face, NO text, NO watermark.",
            $"Scene 3 (Climax Impact): {ratio} stylized 3D Pixar dynamic action climax with glowing golden energy shockwaves and sparks, razor-sharp 3D CGI quality, NO text, NO watermark.",
            $"Scene 4 (Divine Finale): {ratio} stylized 3D Pixar majestic heavenly reveal in golden clouds with radiant divine blessing aura, ultra-sharp 3D cinema quality, NO text, NO watermark.",
        };

        return Ok(ApiResponse<object>.Ok(new
        {
            sourceUrl = url,
            sourceTitle = title,
            durationSeconds = durationSec,
            format = isShort ? "9:16 Short" : "16:9 Wide",
            suggestedTitle = $"{title.Trim()} 🔥🙏 | 3D Animated Story #shorts",
            suggestedDescription = $"🙏 {title.Trim()}\n\nयह दिव्य 3D एनिमेटेड कथा पसंद आई हो तो Like करें और कमेंट में जय श्री राम / ॐ नमो भगवते वासुदेवाय ज़रूर लिखें!\n\n#Hanuman #Ramayan #BhaktiShorts #SanatanDharma #3DAnimation #Shorts",
            suggestedTags = new[] { "Bhakti Shorts", "Indian Mythology 3D", "Hanuman", "Ramayan", "Sanatan Dharma", "Omkar Shiv Bhakti" },
            suggestedPublishAtUtc = nextMorningIst.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"),
            suggestedScheduleLabel = $"{nextMorningIst:ddd, MMM dd, yyyy} · 7:00 AM IST (Best Morning Bhakti SEO Slot)",
            scenePrompts = prompts,
        }));
    }

    /// <summary>
    /// Publishes or schedules a finished local MP4 from the workspace's <c>renders/</c> folder
    /// through the caller's connected YouTube channel via AnimStudio's standard resumable uploader.
    /// </summary>
    [HttpPost("publish-local")]
    public async Task<ActionResult<ApiResponse<YouTubeUploadStatus>>> PublishLocal(
        [FromBody] LocalYouTubePublishRequest? request,
        [FromServices] IWebHostEnvironment webEnv,
        CancellationToken ct)
    {
        if (!currentUser.IsAuthenticated)
        {
            const string msg = "Publishing to YouTube requires an authenticated member account.";
            return StatusCode(403, ApiResponse<YouTubeUploadStatus>.Fail(msg, new ApiError("auth-required", msg)));
        }

        if (request is null || string.IsNullOrWhiteSpace(request.VideoRelativePath))
            return BadRequest(ApiResponse<YouTubeUploadStatus>.Fail("Provide a video path under renders/.",
                new ApiError("video-missing", "Provide a video path under renders/.")));

        var rendersRoot = Path.GetFullPath(Path.Combine(webEnv.ContentRootPath, "..", "..", "renders"));
        var videoFull = Path.GetFullPath(Path.Combine(rendersRoot, request.VideoRelativePath.Replace('/', Path.DirectorySeparatorChar)));
        if (!videoFull.StartsWith(rendersRoot, StringComparison.OrdinalIgnoreCase) || !System.IO.File.Exists(videoFull))
            return NotFound(ApiResponse<YouTubeUploadStatus>.Fail("Rendered video file not found under renders/.",
                new ApiError("video-not-found", "Rendered video file not found under renders/.")));

        YouTubeThumbnailChoice? thumbChoice = null;
        var thumbRelPath = request.ThumbnailRelativePath;
        if (string.IsNullOrWhiteSpace(thumbRelPath))
        {
            var videoDir = Path.GetDirectoryName(videoFull);
            if (videoDir is not null)
            {
                var autoThumb = Directory.GetFiles(videoDir, "*.jpg")
                    .Concat(Directory.GetFiles(videoDir, "*.jpeg"))
                    .Concat(Directory.GetFiles(videoDir, "*.png"))
                    .FirstOrDefault(t =>
                    {
                        var tn = Path.GetFileName(t);
                        return tn.Contains("thumb", StringComparison.OrdinalIgnoreCase)
                            && !tn.Contains("ref_thumb", StringComparison.OrdinalIgnoreCase)
                            && !tn.Contains("contact", StringComparison.OrdinalIgnoreCase);
                    });
                if (autoThumb is not null)
                    thumbRelPath = Path.GetRelativePath(rendersRoot, autoThumb).Replace('\\', '/');
            }
        }
        if (!string.IsNullOrWhiteSpace(thumbRelPath))
        {
            var thumbFull = Path.GetFullPath(Path.Combine(rendersRoot, thumbRelPath.Replace('/', Path.DirectorySeparatorChar)));
            if (thumbFull.StartsWith(rendersRoot, StringComparison.OrdinalIgnoreCase) && System.IO.File.Exists(thumbFull))
            {
                var thumbBytes = await System.IO.File.ReadAllBytesAsync(thumbFull, ct);
                var mime = thumbFull.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ? "image/png" : "image/jpeg";
                thumbChoice = new YouTubeThumbnailChoice(null, $"data:{mime};base64,{Convert.ToBase64String(thumbBytes)}");
            }
        }

        var sizeBytes = new FileInfo(videoFull).Length;
        var facts = new YouTubeVideoFacts(
            IsCompleted: true,
            HasOutput: true,
            sizeBytes,
            request.DurationSeconds,
            request.Width,
            request.Height);

        var jobId = Guid.NewGuid().ToString("n");
        var publishReq = new YouTubePublishRequest(request.ChannelId, request.Metadata, Thumbnail: thumbChoice);

        return await QueueUploadAsync(
            publishReq,
            facts,
            _ => Task.FromResult(videoFull),
            "local render",
            (connection, metadata, related, firstComment) => new YouTubeUploadRequest(
                currentUser.UserId,
                jobId,
                StorageKey: string.Empty,
                sizeBytes,
                connection.ChannelId,
                connection.ChannelTitle,
                metadata,
                ProjectId: string.Empty,
                related,
                firstComment,
                LocalFilePath: videoFull),
            ct);
    }
}
