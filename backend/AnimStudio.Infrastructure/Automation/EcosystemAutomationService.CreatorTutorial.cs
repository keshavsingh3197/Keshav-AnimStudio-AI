using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;

namespace AnimStudio.Infrastructure.Automation;

public sealed record CreateCreatorTipPostRequest(
    string? Slug = null,
    string? DateKey = null,
    AutomationVideoFormat? Format = null);

public sealed record RenderCreatorTutorialRequest(
    string? Slug = null,
    string? SpokenScript = null,
    string? VoiceId = null,
    string? StyleInstruction = null);

public sealed record CreatorPresenterStatus(
    string CharacterId,
    string Name,
    string? ClosedMouthAssetId,
    string? OpenMouthAssetId,
    string? LocalOpenMouthPath);

public sealed partial class EcosystemAutomationService
{
    private const string CreatorAssetsRoot = @"D:\AI_STUDIO\creator-tutorial-assets";
    private const string PresenterFolderName = "presenter";
    private const string PresenterName = "Keshav Singh (Presenter)";
    private const string DownloadsCreatorDirName = "Creator_Tutorials";

    public async Task<AutomationPost> CreateCreatorTipPostAsync(
        string userId,
        CreateCreatorTipPostRequest? request,
        CancellationToken ct = default)
    {
        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var ecosystem = await ecosystemProvider.GetAsync(forceRefresh: false, ct).ConfigureAwait(false);
        var connected = await connections.ListAsync(userId, ct).ConfigureAwait(false);
        var now = UtcNow;
        var dateKey = ResolveDateKey(request?.DateKey, settings.DefaultTimeZone);

        var channelMap = ResolveStarterChannels(connected, ecosystem);
        var worldChannel = channelMap.WorldHistory ?? channelMap.AnyFallback;
        var worldConn = worldChannel is null
            ? null
            : connected.FirstOrDefault(c => string.Equals(c.ChannelId, worldChannel.Value.ChannelId, StringComparison.OrdinalIgnoreCase));

        var topics = (await topicsRepo.ListByUserAsync(userId, ct).ConfigureAwait(false)).ToList();
        var topic = await EnsureTopicAsync(
            userId, topics, "YouTuber & Creator Tips", worldChannel?.ChannelId, worldChannel?.Title, ct).ConfigureAwait(false);

        var rules = await repository.ListRulesAsync(userId, ct).ConfigureAwait(false);
        var existingRule = rules.FirstOrDefault(r => r.SourceType == AutomationSourceType.CreatorTips);
        var format = request?.Format ?? existingRule?.VideoFormat ?? AutomationVideoFormat.Vertical;

        var rule = existingRule ?? BuildStarterRule(
            userId,
            9,
            "Daily YouTuber & Creator Tips",
            "Daily masked live YouTube Studio tutorials, animated creator growth stats & talking-head presenter PIP.",
            AutomationSourceType.CreatorTips,
            worldChannel,
            topic,
            "19:00",
            settings,
            ["studio", "hub", "social"],
            "28",
            now);

        rule.Mode = AutomationPostMode.PreviewOnly;
        rule.VideoFormat = format;
        rule.VisualEngine = AutomationVisualEngine.CreatorTutorialStudio;
        rule.Language = "en";
        rule.Location = "Global (English)";
        rule.TopicId ??= topic?.Id;
        rule.TopicName ??= topic?.Name;
        if (!string.IsNullOrWhiteSpace(request?.Slug))
            rule.CustomTopicPrompt = request.Slug.Trim();
        if (existingRule is null)
            await repository.UpsertRuleAsync(rule, ct).ConfigureAwait(false);

        var signals = await signalsClient.FetchAsync(
            dateKey, settings.DefaultLocation, settings.PanchangApiBaseUrl, settings.SocialApiBaseUrl, settings.PratiyogitaApiBaseUrl, ct)
            .ConfigureAwait(false);
        var composed = AutomationContentComposer.ComposeForRule(rule, signals, ecosystem).First();
        var safePkg = YouTubePolicyComplianceSanitizer.Sanitize(
            rawTitle: composed.Title,
            rawDescription: composed.Description,
            rawTags: composed.Tags,
            rawPinnedComment: composed.PinnedComment,
            fallbackTopicTitle: composed.SourceTitle,
            primaryDestinationUrl: composed.PrimaryDestinationUrl,
            requestedMadeForKids: false,
            isShort: format == AutomationVideoFormat.Vertical,
            language: "en");

        var formatSuffix = format == AutomationVideoFormat.Vertical ? string.Empty : $":{format.ToString().ToLowerInvariant()}";
        var fingerprint = $"{dateKey}:{rule.Id}:{composed.SourceItemKey}{formatSuffix}";
        var existingPost = await repository.FindPostByFingerprintAsync(userId, fingerprint, ct).ConfigureAwait(false);

        var entry = DailyCreatorTipsCatalog.ResolveForDate(dateKey, request?.Slug ?? composed.SourceItemKey);
        var post = existingPost ?? new AutomationPost
        {
            Id = $"ap_{Guid.NewGuid():n}"[..24],
            UserId = userId,
            RuleId = rule.Id,
            Fingerprint = fingerprint,
            CreatedAtUtc = now
        };

        post.RuleName = rule.Name;
        post.SourceType = AutomationSourceType.CreatorTips;
        post.DateKey = dateKey;
        post.SourceItemKey = $"creator-tips:{entry.Slug}";
        post.SourceTitle = composed.SourceTitle;
        post.SourceSummary = composed.SourceSummary;
        post.TargetChannelId = worldConn?.ChannelId ?? worldChannel?.ChannelId ?? rule.TargetChannelId;
        post.TargetChannelHandle = worldConn?.ChannelHandle ?? worldChannel?.Handle ?? rule.TargetChannelHandle;
        post.TargetChannelTitle = worldConn?.ChannelTitle ?? worldChannel?.Title ?? rule.TargetChannelTitle;
        post.TopicId = topic?.Id;
        post.TopicName = topic?.Name;
        post.Title = safePkg.Title;
        post.Script = composed.Script;
        post.AiVideoPrompt = composed.AiVideoPrompt;
        post.AiThumbnailPrompt = composed.AiThumbnailPrompt;
        post.Description = safePkg.Description;
        post.PinnedComment = safePkg.PinnedComment;
        post.Tags = [.. safePkg.Tags];
        post.CategoryId = "28";
        post.Privacy = "public";
        post.MadeForKids = false;
        post.Format = format;
        post.Language = "en";
        post.VisualEngine = AutomationVisualEngine.CreatorTutorialStudio;
        post.PrimaryDestinationUrl = composed.PrimaryDestinationUrl;
        post.TrackedFunnelUrls = [.. composed.TrackedLinks];
        post.CommunityPostText = composed.CommunityPostText;
        post.CommunityPollOptions = composed.CommunityPollOptions?.ToList() ?? [];
        post.HeaderBannerText = composed.HeaderBannerText;
        post.EventColorHex = composed.EventColorHex;
        post.ScheduledAtUtc ??= ComputeScheduledUtc(dateKey, rule.PreferredPublishTime, settings.DefaultTimeZone);
        if (post.Status is AutomationPostStatus.Skipped or AutomationPostStatus.Failed)
            post.Status = AutomationPostStatus.PreparedPreview;
        post.LastError = null;
        post.UpdatedAtUtc = now;

        await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);
        return post;
    }

    public async Task<CreatorPresenterStatus> EnsureCreatorPresenterAsync(
        string userId,
        CancellationToken ct = default)
    {
        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-presenter-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);
        try
        {
            var (_, _, dto, localOpenPath) = await MaterializeCreatorPresenterSpritesAsync(userId, workDir, ct).ConfigureAwait(false);
            return new CreatorPresenterStatus(
                dto.Id,
                dto.Name,
                dto.ClosedMouthAssetId,
                dto.OpenMouthAssetId,
                localOpenPath);
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    public async Task<AutomationPost> RenderCreatorTutorialForPostAsync(
        string userId,
        string postId,
        RenderCreatorTutorialRequest? request = null,
        CancellationToken ct = default)
    {
        if (creatorTutorialRenderer is null)
            throw EditingException.Conflict("creator-tutorial-unavailable", "Creator Tutorial renderer is not configured.");

        var post = await LoadOwnedPostAsync(userId, postId, ct).ConfigureAwait(false);
        if (post.Status is AutomationPostStatus.Publishing or AutomationPostStatus.Published)
            throw EditingException.Conflict("post-locked", "Cannot regenerate a post that is already uploading or published.");

        var slugHint = !string.IsNullOrWhiteSpace(request?.Slug)
            ? request.Slug.Trim()
            : ExtractCreatorTipSlug(post.SourceItemKey);
        var entry = DailyCreatorTipsCatalog.ResolveForDate(post.DateKey, slugHint);

        var spokenScript = !string.IsNullOrWhiteSpace(request?.SpokenScript)
            ? request.SpokenScript.Trim()
            : (!string.IsNullOrWhiteSpace(post.Script) ? post.Script.Trim() : entry.SpokenScript.Trim());
        var voiceId = !string.IsNullOrWhiteSpace(request?.VoiceId) ? request.VoiceId.Trim() : "Charon";
        var (outWidth, outHeight) = post.Format switch
        {
            AutomationVideoFormat.Wide => (1920, 1080),
            AutomationVideoFormat.CommunityPost => (1080, 1080),
            _ => (1080, 1920)
        };

        var workDir = Path.Combine(Path.GetTempPath(), $"animstudio-creator-tut-post-{Guid.NewGuid():n}");
        Directory.CreateDirectory(workDir);

        try
        {
            var (closedPath, openPath, _, _) = await MaterializeCreatorPresenterSpritesAsync(userId, workDir, ct).ConfigureAwait(false);
            var screenshotMap = ResolveCreatorTutorialScreenshots(entry);
            var videoClipMap = ResolveCreatorTutorialVideoClips(entry);

            var outMp4Path = Path.Combine(workDir, "creator_tutorial.mp4");
            var presenterBadge = !string.IsNullOrWhiteSpace(post.TargetChannelHandle)
                ? post.TargetChannelHandle.Trim()
                : "@KeshavSinghWorld";

            var rendered = await creatorTutorialRenderer.RenderAsync(new CreatorTutorialRenderRequest(
                Entry: entry,
                SpokenScript: spokenScript,
                PresenterClosedPath: closedPath,
                PresenterOpenPath: openPath,
                ScreenshotPathsByFileName: screenshotMap,
                OutputMp4Path: outMp4Path,
                PresenterBadge: presenterBadge,
                Language: "en",
                VoiceId: voiceId,
                StyleInstruction: request?.StyleInstruction,
                TargetWidth: outWidth,
                TargetHeight: outHeight,
                UserId: userId,
                VideoClipPathsByFileName: videoClipMap), ct).ConfigureAwait(false);

            var enrichedEquivalent = new ShortVoiceoverResult(
                OutputMp4Path: rendered.OutputMp4Path,
                DurationSeconds: rendered.DurationSeconds,
                SpeechDurationSeconds: rendered.SpeechDurationSeconds,
                ProviderId: rendered.ProviderId,
                VoiceId: rendered.VoiceId,
                BgmSource: rendered.BgmSource,
                OutputSizeBytes: rendered.OutputSizeBytes);

            post.VisualEngine = AutomationVisualEngine.CreatorTutorialStudio;
            post.Language = "en";
            post.Script = spokenScript;

            await PersistVoicedRenderAsync(
                userId,
                post,
                outMp4Path,
                enrichedEquivalent,
                outWidth,
                outHeight,
                labelPrefix: "Creator Tutorial",
                sourceLabel: $"Creator Tutorial ({entry.Slug}, {rendered.VoiceId} + Talking PIP, {rendered.ActiveMouthOpenFrames}/{rendered.FrameCount} mouth frames)",
                ct).ConfigureAwait(false);

            post.StoryStageSummary = $"Creator Tutorial Ready ({rendered.DurationSeconds:0.0}s)";
            post.StoryProgressPercent = 100;
            await repository.UpsertPostAsync(post, ct).ConfigureAwait(false);

            TryExportPreviewCopyToDownloads(outMp4Path, entry.Slug, post.Format);
            return post;
        }
        finally
        {
            try { Directory.Delete(workDir, recursive: true); } catch { }
        }
    }

    private async Task<(string ClosedPath, string OpenPath, VaultCharacterDto Character, string? LocalOpenExportPath)> MaterializeCreatorPresenterSpritesAsync(
        string userId,
        string workDir,
        CancellationToken ct)
    {
        if (referenceVault is null || assets is null)
            throw EditingException.Conflict("vault-unavailable", "Creative Vault and Asset storage are required for Creator Presenter sprites.");

        var settings = await GetWorkspaceConfigAsync(ct).ConfigureAwait(false);
        var characters = await referenceVault.ListUserCharactersAsync(userId, ct).ConfigureAwait(false);

        var presenter = (!string.IsNullOrWhiteSpace(settings.CreatorPresenterCharacterId)
                ? characters.FirstOrDefault(c => string.Equals(c.Id, settings.CreatorPresenterCharacterId, StringComparison.Ordinal))
                : null)
            ?? characters.FirstOrDefault(c => c.Name.Contains("Keshav", StringComparison.OrdinalIgnoreCase));

        if (presenter is null)
        {
            presenter = await referenceVault.UpsertCharacterAsync(
                userId,
                null,
                new VaultCharacterUpsertRequest(
                    Name: PresenterName,
                    Description: "Keshav Singh creator host portrait in casual dark-toned hoodie looking directly at camera for PIP tutorials.",
                    Aliases: ["keshav", "keshav singh", "founder", "presenter", "host"],
                    SubtitleColorHex: "#38BDF8",
                    VoicePreset: "Charon"),
                ct).ConfigureAwait(false);
        }

        if (string.IsNullOrWhiteSpace(presenter.ClosedMouthAssetId))
        {
            var localClosed = FindLocalPresenterClosedFile();
            if (localClosed is null)
                throw EditingException.Invalid("presenter-portrait-missing", $"Place Keshav's closed-mouth portrait in {Path.Combine(CreatorAssetsRoot, PresenterFolderName)} first.");

            var bytes = await File.ReadAllBytesAsync(localClosed, ct).ConfigureAwait(false);
            var (ext, mime) = SniffImageExtensionAndMime(bytes);
            await using var ms = new MemoryStream(bytes, writable: false);
            presenter = await referenceVault.UploadCharacterSpriteAsync(
                userId,
                presenter.Id,
                isOpenMouth: false,
                ms,
                $"keshav_closed{ext}",
                mime,
                ct).ConfigureAwait(false);
        }

        if (string.IsNullOrWhiteSpace(presenter.OpenMouthAssetId))
        {
            presenter = await referenceVault.GenerateOpenMouthSpriteAsync(userId, presenter.Id, ct).ConfigureAwait(false);
        }

        if (!string.Equals(settings.CreatorPresenterCharacterId, presenter.Id, StringComparison.Ordinal))
        {
            settings.CreatorPresenterCharacterId = presenter.Id;
            await SaveWorkspaceConfigAsync(settings, userId, ct).ConfigureAwait(false);
        }

        var spriteIds = new[] { presenter.ClosedMouthAssetId, presenter.OpenMouthAssetId }
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Cast<string>()
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        var loadedAssets = (await assets.GetManyAsync(spriteIds, ct).ConfigureAwait(false))
            .ToDictionary(a => a.Id, StringComparer.Ordinal);

        if (presenter.ClosedMouthAssetId is null
            || !loadedAssets.TryGetValue(presenter.ClosedMouthAssetId, out var closedAsset)
            || string.IsNullOrWhiteSpace(closedAsset.StorageKey))
        {
            throw EditingException.Invalid("presenter-closed-missing", "Presenter closed-mouth sprite asset could not be loaded.");
        }

        var closedBytes = await ReadStorageObjectBytesAsync(closedAsset.StorageKey, ct).ConfigureAwait(false)
            ?? throw EditingException.Invalid("presenter-closed-bytes-missing", "Presenter closed-mouth bytes were missing from object storage.");
        var (closedExt, _) = SniffImageExtensionAndMime(closedBytes);
        var closedPath = Path.Combine(workDir, $"keshav_closed{closedExt}");
        await File.WriteAllBytesAsync(closedPath, closedBytes, ct).ConfigureAwait(false);

        string openPath = closedPath;
        string? localOpenExportPath = null;
        if (!string.IsNullOrWhiteSpace(presenter.OpenMouthAssetId)
            && loadedAssets.TryGetValue(presenter.OpenMouthAssetId, out var openAsset)
            && !string.IsNullOrWhiteSpace(openAsset.StorageKey))
        {
            var openBytes = await ReadStorageObjectBytesAsync(openAsset.StorageKey, ct).ConfigureAwait(false);
            if (openBytes is { Length: > 0 })
            {
                var (openExt, _) = SniffImageExtensionAndMime(openBytes);
                openPath = Path.Combine(workDir, $"keshav_open{openExt}");
                await File.WriteAllBytesAsync(openPath, openBytes, ct).ConfigureAwait(false);

                try
                {
                    var presenterDir = Path.Combine(CreatorAssetsRoot, PresenterFolderName);
                    Directory.CreateDirectory(presenterDir);
                    localOpenExportPath = Path.Combine(presenterDir, $"keshav_open{openExt}");
                    await File.WriteAllBytesAsync(localOpenExportPath, openBytes, ct).ConfigureAwait(false);
                }
                catch { /* non-fatal local mirror */ }
            }
        }

        return (closedPath, openPath, presenter, localOpenExportPath);
    }

    private async Task<byte[]?> ReadStorageObjectBytesAsync(string storageKey, CancellationToken ct)
    {
        await using var stream = await objectStore.OpenAsync(storageKey, ct).ConfigureAwait(false);
        if (stream is null) return null;
        using var ms = new MemoryStream();
        await stream.CopyToAsync(ms, ct).ConfigureAwait(false);
        return ms.ToArray();
    }

    private static string? FindLocalPresenterClosedFile()
    {
        var dir = Path.Combine(CreatorAssetsRoot, PresenterFolderName);
        if (!Directory.Exists(dir)) return null;
        foreach (var name in new[] { "keshav_closed.png", "keshav_closed.jpg", "keshav_closed.jpeg", "keshav_closed.webp" })
        {
            var candidate = Path.Combine(dir, name);
            if (File.Exists(candidate)) return candidate;
        }
        return null;
    }

    private static IReadOnlyDictionary<string, string> ResolveCreatorTutorialScreenshots(DailyCreatorTipEntry entry)
    {
        var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var episodeDir = Path.Combine(CreatorAssetsRoot, entry.Slug);
        var liveStepsDir = Path.Combine(episodeDir, "live_steps");
        var fallbackDir = Path.Combine(CreatorAssetsRoot, "upload-defaults");
        var fallbackLiveDir = Path.Combine(fallbackDir, "live_steps");
        string[] searchDirs = [liveStepsDir, episodeDir, fallbackLiveDir, fallbackDir];

        void TryRegister(string? rawName)
        {
            var safeName = Path.GetFileName(rawName);
            if (string.IsNullOrWhiteSpace(safeName) || map.ContainsKey(safeName))
                return;

            foreach (var dir in searchDirs)
            {
                var candidate = Path.Combine(dir, safeName);
                if (File.Exists(candidate))
                {
                    map[safeName] = candidate;
                    return;
                }
            }
        }

        foreach (var step in entry.UiSteps)
        {
            TryRegister(step.ScreenshotFileName);
            if (step.SubFrameFileNames is { Count: > 0 })
            {
                foreach (var sub in step.SubFrameFileNames)
                    TryRegister(sub);
            }
        }

        return map;
    }

    private static IReadOnlyDictionary<string, string> ResolveCreatorTutorialVideoClips(DailyCreatorTipEntry entry)
    {
        var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var episodeDir = Path.Combine(CreatorAssetsRoot, entry.Slug);
        var liveStepsDir = Path.Combine(episodeDir, "live_steps");
        string[] searchDirs = [episodeDir, liveStepsDir];

        foreach (var step in entry.UiSteps)
        {
            var safeName = Path.GetFileName(step.VideoClipFileName);
            if (string.IsNullOrWhiteSpace(safeName) || map.ContainsKey(safeName))
                continue;

            foreach (var dir in searchDirs)
            {
                var candidate = Path.Combine(dir, safeName);
                if (File.Exists(candidate))
                {
                    map[safeName] = candidate;
                    break;
                }
            }
        }

        return map;
    }

    private static string? ExtractCreatorTipSlug(string? sourceItemKey)
    {
        if (string.IsNullOrWhiteSpace(sourceItemKey)) return null;
        const string prefix = "creator-tips:";
        var idx = sourceItemKey.IndexOf(prefix, StringComparison.OrdinalIgnoreCase);
        return idx >= 0 ? sourceItemKey[(idx + prefix.Length)..].Trim() : sourceItemKey.Trim();
    }

    private static (string Extension, string MimeType) SniffImageExtensionAndMime(ReadOnlySpan<byte> bytes)
    {
        if (bytes.Length >= 8 && bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47)
            return (".png", "image/png");
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
            return (".jpg", "image/jpeg");
        if (bytes.Length >= 12 && bytes[..4].SequenceEqual("RIFF"u8) && bytes.Slice(8, 4).SequenceEqual("WEBP"u8))
            return (".webp", "image/webp");
        return (".png", "image/png");
    }

    private static void TryExportPreviewCopyToDownloads(string sourceMp4Path, string slug, AutomationVideoFormat format)
    {
        try
        {
            var userHome = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            if (string.IsNullOrWhiteSpace(userHome)) return;
            var dir = Path.Combine(userHome, "Downloads", DownloadsCreatorDirName);
            Directory.CreateDirectory(dir);
            var fileName = slug.Equals("upload-defaults", StringComparison.OrdinalIgnoreCase)
                ? format switch
                {
                    AutomationVideoFormat.Wide => "01_YouTube_Upload_Defaults_16x9_Full.mp4",
                    _ => "01_YouTube_Upload_Defaults_9x16_Short.mp4"
                }
                : $"{slug}_{format.ToString().ToLowerInvariant()}_preview.mp4";
            File.Copy(sourceMp4Path, Path.Combine(dir, fileName), overwrite: true);
        }
        catch
        {
            // Non-fatal convenience preview copy
        }
    }
}
