using AnimStudio.Application.Common;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Publishing;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

public sealed record AutomationDriveUploadResult(
    PhoneHandoff Handoff,
    AutomationPost? Post,
    string DriveUrl);

public sealed partial class EcosystemAutomationService
{
    private static readonly HashSet<string> AllowedVideoExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp4", ".mov", ".webm", ".mkv", ".m4v"
    };

    /// <summary>
    /// Uploads a downloaded video clip (for example a Google Flow / Veo export) straight to the
    /// user's connected Google Drive folder, records it in the Shorts/Drive Library, and optionally
    /// attaches it to an automation queue post ready for YouTube High-SEO scheduling.
    /// </summary>
    public async Task<AutomationDriveUploadResult> UploadVideoToGoogleDriveAsync(
        string userId,
        Stream content,
        long length,
        string fileName,
        string? postId = null,
        string? channelId = null,
        string? folderName = null,
        string? title = null,
        CancellationToken ct = default)
    {
        if (length <= 0)
            throw EditingException.Invalid("video-empty", "Choose a non-empty MP4/MOV video file to upload.");

        var ext = Path.GetExtension(fileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedVideoExtensions.Contains(ext))
            ext = ".mp4";

        AutomationPost? post = null;
        if (!string.IsNullOrWhiteSpace(postId))
        {
            post = await LoadOwnedPostAsync(userId, postId.Trim(), ct).ConfigureAwait(false);
            if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
                throw EditingException.Conflict("post-locked", "Cannot attach a new video while this post is uploading or published.");
        }

        var effectiveChannelId = !string.IsNullOrWhiteSpace(channelId) ? channelId.Trim() : post?.TargetChannelId;
        var resolvedFolder = string.IsNullOrWhiteSpace(folderName) ? null : folderName.Trim();
        var target = await driveStore.ResolveAsync(userId, effectiveChannelId, resolvedFolder, ct).ConfigureAwait(false);
        var token = await driveStore.GetAccessTokenAsync(target, ct).ConfigureAwait(false);

        IReadOnlyList<string> subfolders = post is not null
            ? ["Automation Clips", post.Format == AutomationVideoFormat.Vertical ? "Shorts 9x16" : "Long 16x9"]
            : ["Flow Uploads"];
        var parentFolderId = await driveStore.EnsureFolderPathAsync(target, subfolders, token, ct).ConfigureAwait(false);

        var rawTitle = !string.IsNullOrWhiteSpace(title)
            ? title.Trim()
            : (!string.IsNullOrWhiteSpace(post?.Title)
                ? post.Title.Trim()
                : Path.GetFileNameWithoutExtension(fileName).Replace('_', ' ').Replace('-', ' ').Trim());
        if (string.IsNullOrWhiteSpace(rawTitle)) rawTitle = $"AnimStudio Video {UtcNow:yyyy-MM-dd HHmm}";
        var safeTitle = TrimToWordBoundary(rawTitle, 90);
        var driveFileName = BuildSafeDriveVideoFileName(safeTitle, post?.DateKey, ext);

        var driveFileId = await driveClient.UploadAsync(
            content,
            length,
            driveFileName,
            parentFolderId,
            description: post?.Description ?? safeTitle,
            accessToken: (_, tokenCt) => driveStore.GetAccessTokenAsync(target, tokenCt),
            progress: new Progress<long>(_ => { }),
            ct).ConfigureAwait(false);

        var handoff = new PhoneHandoff
        {
            Id = Guid.NewGuid().ToString("N"),
            UserId = userId,
            ProjectId = post?.AttachedProjectId ?? string.Empty,
            JobId = $"drive-{driveFileId}",
            ChannelId = effectiveChannelId ?? string.Empty,
            ChannelTitle = post?.TargetChannelTitle ?? target.FolderName,
            Title = safeTitle,
            Description = post?.Description ?? string.Empty,
            Tags = post?.Tags is { Count: > 0 } ? [.. post.Tags] : [],
            CategoryId = post?.CategoryId ?? "22",
            Privacy = post?.Privacy ?? "private",
            MadeForKids = post?.MadeForKids ?? false,
            FirstComment = post?.PinnedComment,
            SaveOnly = post is null,
            DriveChannelId = target.DriveChannelId,
            DriveFolderName = target.FolderName,
            DriveSubfolders = [.. subfolders],
            DriveFileId = driveFileId,
            DriveFileName = driveFileName,
            Topic = post?.SourceType.ToString(),
            BytesSent = length,
            TotalBytes = length,
            State = PhoneHandoffState.Saved,
            CreatedAt = UtcNow,
            SentAt = UtcNow
        };
        await handoffs.UpsertAsync(handoff, ct).ConfigureAwait(false);

        if (post is not null)
        {
            post.AttachedHandoffId = handoff.Id;
            post.AttachedHandoffTitle = handoff.Title;
            post.AttachedRenderJobId = null;
            post.AttachedVideoSourceLabel = $"Google Drive ({subfolders[^1]}): {driveFileName}";
            post.Status = AutomationPostStatus.VideoReadyForReview;
            post.LastError = null;
            post.UpdatedAtUtc = UtcNow;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
            await SyncQueuedItemAsync(userId, post, includeSchedule: false, ct).ConfigureAwait(false);
        }

        var driveUrl = $"https://drive.google.com/file/d/{Uri.EscapeDataString(driveFileId)}/view";
        logger.LogInformation(
            "Uploaded video {FileName} ({Bytes} bytes) to Google Drive file {DriveFileId} for user {UserId} (post={PostId}).",
            driveFileName, length, driveFileId, userId, post?.Id ?? "none");

        return new AutomationDriveUploadResult(handoff, post, driveUrl);
    }

    private static string BuildSafeDriveVideoFileName(string title, string? dateKey, string ext)
    {
        var invalid = Path.GetInvalidFileNameChars();
        var clean = new string(title.Select(c => invalid.Contains(c) || c == '/' || c == '\\' ? '-' : c).ToArray()).Trim();
        clean = System.Text.RegularExpressions.Regex.Replace(clean, @"\s+", " ");
        if (clean.Length > 64) clean = clean[..64].TrimEnd(' ', '-', '_');
        if (string.IsNullOrWhiteSpace(clean)) clean = "AnimStudio-Video";
        var prefix = !string.IsNullOrWhiteSpace(dateKey) ? $"{dateKey}_" : string.Empty;
        return $"{prefix}{clean}{ext}";
    }
}
