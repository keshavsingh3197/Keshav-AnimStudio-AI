using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Persistence;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Common;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Planning;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Rendering;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Assets;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Characters;
using AnimStudio.Domain.Jobs;
using AnimStudio.Domain.Projects;
using AnimStudio.Domain.Planning;
using AnimStudio.Domain.Publishing;
using AnimStudio.Domain.Stories;
using AnimStudio.Domain.System;
using AnimStudio.Infrastructure.Publishing;
using AnimStudio.Infrastructure.Rendering;
using AnimStudio.Infrastructure.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// The cast and scene backdrops a post's procedural render needs: characters, scene image prompts and backdrop pictures.
/// </summary>
public sealed partial class EcosystemAutomationService
{
    private async Task EnsureAutomationCastCharactersAsync(
        string userId,
        AutomationPost post,
        StoryScript script,
        CancellationToken ct)
    {
        var names = new List<string>();
        foreach (var member in script.Cast)
        {
            if (!string.IsNullOrWhiteSpace(member.Name))
                names.Add(member.Name.Trim());
        }
        post.ProvisionedCharacterNames = [.. names.Distinct(StringComparer.OrdinalIgnoreCase).Take(12)];

        if (characters is null || script.Cast.Count == 0) return;

        try
        {
            var userProjects = await projects.ListAsync(userId, ct).ConfigureAwait(false);
            var libProject = userProjects.FirstOrDefault(p =>
                string.Equals(p.Name, CharacterLibraryProjectName, StringComparison.OrdinalIgnoreCase));

            if (libProject is null)
            {
                libProject = new Project
                {
                    Id = $"proj_autolib_{Guid.NewGuid():n}",
                    UserId = userId,
                    Name = CharacterLibraryProjectName,
                    Description = "Reusable animated characters provisioned automatically for daily stories.",
                    Status = ProjectStatus.Draft,
                    Settings = new ProjectSettings(),
                    CreatedAt = UtcNow,
                    UpdatedAt = UtcNow
                };
                await projects.InsertAsync(libProject, ct).ConfigureAwait(false);
            }

            var existing = await characters.ListByProjectAsync(libProject.Id, ct).ConfigureAwait(false);
            var byName = existing.ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);
            var colorIndex = byName.Count;

            foreach (var member in script.Cast)
            {
                var name = member.Name?.Trim();
                if (string.IsNullOrWhiteSpace(name)) continue;

                var isNarrator = string.Equals(name, StoryCastMember.Narrator, StringComparison.OrdinalIgnoreCase)
                    || string.Equals(name, "सूत्रधार", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(name, "sutradhar", StringComparison.OrdinalIgnoreCase);

                if (byName.TryGetValue(name, out var existingChar))
                {
                    var changed = false;
                    if (!string.IsNullOrWhiteSpace(member.Look) && string.IsNullOrWhiteSpace(existingChar.Appearance.AdditionalDetails))
                    {
                        existingChar.Appearance.AdditionalDetails = member.Look;
                        existingChar.Description ??= member.Look;
                        changed = true;
                    }
                    if (!string.IsNullOrWhiteSpace(member.VoiceId) && existingChar.Voice is null)
                    {
                        existingChar.Voice = new CharacterVoice { Preset = member.VoiceId };
                        changed = true;
                    }
                    if (changed)
                    {
                        existingChar.UpdatedAt = UtcNow;
                        await characters.ReplaceAsync(existingChar, ct).ConfigureAwait(false);
                    }
                    continue;
                }

                var created = new Character
                {
                    Id = $"chr_{Guid.NewGuid():n}",
                    ProjectId = libProject.Id,
                    Name = name,
                    Description = string.IsNullOrWhiteSpace(member.Look)
                        ? $"Story character created for '{post.Title}'"
                        : member.Look,
                    IsNarrator = isNarrator,
                    IsAutoCreated = false,
                    SubtitleColorHex = isNarrator ? "#FDE68A" : CharacterPalette[colorIndex++ % CharacterPalette.Length],
                    Appearance = new CharacterAppearance
                    {
                        Gender = member.Gender,
                        AdditionalDetails = member.Look,
                        Age = member.Age?.ToLowerInvariant() switch
                        {
                            "child" => 9,
                            "young" => 22,
                            "adult" => 35,
                            "elder" => 65,
                            _ => null
                        }
                    },
                    Voice = string.IsNullOrWhiteSpace(member.VoiceId) ? null : new CharacterVoice { Preset = member.VoiceId },
                    CreatedAt = UtcNow,
                    UpdatedAt = UtcNow
                };
                await characters.InsertAsync(created, ct).ConfigureAwait(false);
                byName[name] = created;
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not mirror story cast characters to library for post {PostId}", post.Id);
        }
    }

    private Task EnsureProceduralCharactersAsync(
        string userId,
        AutomationPost post,
        ProceduralDialoguePlan plan,
        CancellationToken ct)
    {
        var cast = new List<StoryCastMember>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void AddMember(string? rawName, CharacterVisualRole? role, string? description = null)
        {
            var name = rawName?.Trim();
            if (string.IsNullOrWhiteSpace(name) || !seen.Add(name)) return;
            var age = role switch
            {
                CharacterVisualRole.ChildDevotee => "child",
                CharacterVisualRole.SageRishi => "elder",
                _ => "adult"
            };
            cast.Add(new StoryCastMember
            {
                Name = name,
                Age = age,
                Look = description ?? role?.ToString()
            });
        }

        foreach (var turn in plan.Turns)
        {
            if (turn.IsTitleHook) continue;
            AddMember(turn.SpeakerName, turn.SpeakerRole);
        }
        if (plan.LeftCharacter is not null)
            AddMember(plan.LeftCharacter.Name, plan.LeftCharacter.Role);
        if (plan.RightCharacter is not null)
            AddMember(plan.RightCharacter.Name, plan.RightCharacter.Role);
        foreach (var extra in plan.Supporting)
            AddMember(extra.Name, extra.Role);

        if (cast.Count == 0)
            return Task.CompletedTask;

        var syntheticScript = new StoryScript
        {
            Title = post.Title,
            Language = string.IsNullOrWhiteSpace(post.Language) ? "hi" : post.Language,
            Cast = cast
        };
        return EnsureAutomationCastCharactersAsync(userId, post, syntheticScript, ct);
    }

    private const int MaxSceneBackdrops = 6;
    private static readonly TimeSpan SceneBackdropBudget = TimeSpan.FromSeconds(150);

    /// <summary>
    /// One photoreal backdrop per distinct scene of the script (in first-appearance order, matching the renderer's
    /// scene index), from the configured image engine. Uses the scene's own IMAGE prompt, or one written from its
    /// setting and time. Best-effort and time-boxed: with no image engine, or on any failure, the renderer paints
    /// the scenes procedurally instead.
    /// </summary>
    private async Task<(string? TempDir, List<string> FilePaths)> GenerateSceneBackdropsAsync(
        string userId,
        AutomationPost post,
        AutomationRule? rule,
        string format,
        PostRenderProgressWriter? tracker,
        CancellationToken ct,
        string? script = null)
    {
        var plan = DialogueScriptParser.ParsePlan(
            post.Title, script ?? post.Script, post.AiVideoPrompt, 60, enableDialogue: true,
            post.SpeakerAName ?? rule?.SpeakerAName, post.SpeakerBName ?? rule?.SpeakerBName, post.SourceType.ToString());
        var cues = plan.SceneCueOrder.Take(MaxSceneBackdrops).ToList();
        // Only scripts that direct their scenes ask for pictures; auto-detected places stay procedural.
        if (cues.Count == 0 || plan.Scenes is not { Count: > 0 } directed) return (null, []);

        var (width, height) = format switch
        {
            "landscape" => (1344, 768),
            "square" => (1024, 1024),
            _ => (768, 1344)
        };

        string? tempDir = null;
        var paths = new List<string>();
        using var budget = CancellationTokenSource.CreateLinkedTokenSource(ct);
        budget.CancelAfter(SceneBackdropBudget);
        try
        {
            for (var i = 0; i < cues.Count; i++)
            {
                tracker?.Report(new ProceduralRenderProgress(ProceduralRenderStages.Dialogue + 4,
                    $"Painting realistic scene {i + 1} of {cues.Count}"));
                var (setting, time) = SceneDirectives.FromCue(cues[i]);
                var directive = SceneDirectives.SceneNumber(cues[i]) is { } n && n <= directed.Count
                    ? directed[n - 1]
                    : directed.FirstOrDefault(d => SceneDirectives.ToCue(d.Setting, d.TimeOfDay) == cues[i]);
                var request = new AiImageRequest
                {
                    Prompt = BuildSceneImagePrompt(directive, setting, time),
                    NegativePrompt = "text, letters, watermark, logo, people, faces, characters, cartoon, blurry, distorted",
                    Width = width,
                    Height = height,
                    Seed = StableSeed($"{post.Id}:{cues[i]}")
                };

                var generatedImage = await TryMakeBackgroundPictureAsync(userId, request, budget.Token).ConfigureAwait(false);
                if (generatedImage is not { Content.Length: > 0 } image)
                {
                    // Keep scene indexes aligned: a missing picture would shift every later scene onto the wrong photo.
                    break;
                }

                tempDir ??= Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), $"animstudio-scene-bg-{Guid.NewGuid():n}")).FullName;
                var ext = image.MimeType.ToLowerInvariant() switch
                {
                    "image/png" => ".png",
                    "image/webp" => ".webp",
                    _ => ".jpg"
                };
                var file = Path.Combine(tempDir, $"{i:D2}_scene{ext}");
                await File.WriteAllBytesAsync(file, image.Content, budget.Token).ConfigureAwait(false);
                paths.Add(file);
            }
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            logger.LogInformation("Scene backdrops for post {PostId} hit the time budget after {Count} image(s).", post.Id, paths.Count);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Scene backdrop generation failed for post {PostId}; rendering painted scenes.", post.Id);
        }

        // Partial sets would put later scenes on the wrong picture; use them only when every scene has one.
        if (paths.Count < cues.Count)
        {
            if (tempDir is not null)
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* best-effort scratch cleanup */ }
            }
            return (null, []);
        }
        return (tempDir, paths);
    }

    internal static string BuildSceneImagePrompt(SceneDirective? directive, SceneSetting setting, SceneTimeOfDay time)
    {
        var subject = !string.IsNullOrWhiteSpace(directive?.ImagePrompt)
            ? directive!.ImagePrompt!
            : AutomationBackgroundPromptBuilder.SubjectFor(setting);
        var light = time switch
        {
            SceneTimeOfDay.Dawn => "golden sunrise light",
            SceneTimeOfDay.Sunset => "warm sunset glow",
            SceneTimeOfDay.Night => "moonlit night, lamp light",
            SceneTimeOfDay.Day => "bright natural daylight",
            _ => "cinematic soft light"
        };
        var mood = string.IsNullOrWhiteSpace(directive?.Mood) ? string.Empty : $", {directive!.Mood} mood";
        return $"{subject.TrimEnd('.', ' ')}, {light}{mood}, photorealistic cinematic background plate, empty scene with no people, " +
               "depth of field, volumetric atmosphere, highly detailed, 8k matte painting, no text";
    }

    private static long StableSeed(string input)
    {
        unchecked
        {
            long hash = 1469598103934665603;
            foreach (var c in input)
            {
                hash ^= c;
                hash *= 1099511628211;
            }
            return hash & 0x7FFFFFFF;
        }
    }

    private async Task<(string? TempDir, List<string> FilePaths)> MaterializeStorageImagesAsync(
        string userId,
        IReadOnlyList<string> assetIds,
        CancellationToken ct)
    {
        if (assets is null || assetIds.Count == 0) return (null, []);

        // Only images from the user's own projects: an asset id from another account is ignored, never rendered.
        var ownedProjectIds = (await projects.ListAsync(userId, ct).ConfigureAwait(false))
            .Select(p => p.Id)
            .ToHashSet(StringComparer.Ordinal);
        var fetched = await assets.GetManyAsync(assetIds, ct).ConfigureAwait(false);
        var byId = fetched
            .Where(a => a.Kind == AssetKind.Image && !string.IsNullOrWhiteSpace(a.StorageKey)
                && ownedProjectIds.Contains(a.ProjectId))
            .GroupBy(a => a.Id, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);

        if (byId.Count == 0) return (null, []);

        var tempDir = Path.Combine(Path.GetTempPath(), $"animstudio-auto-bg-{Guid.NewGuid():n}");
        Directory.CreateDirectory(tempDir);
        var paths = new List<string>(assetIds.Count);

        foreach (var id in assetIds)
        {
            if (!byId.TryGetValue(id, out var asset)) continue;
            await using var stream = await objectStore.OpenAsync(asset.StorageKey, ct).ConfigureAwait(false);
            if (stream is null) continue;

            var ext = asset.MimeType.ToLowerInvariant() switch
            {
                "image/png" => ".png",
                "image/webp" => ".webp",
                _ => ".jpg"
            };
            var filePath = Path.Combine(tempDir, $"{paths.Count:D2}_{asset.Id}{ext}");
            await using var fs = File.Create(filePath);
            await stream.CopyToAsync(fs, ct).ConfigureAwait(false);
            paths.Add(filePath);
        }

        if (paths.Count == 0)
        {
            try { Directory.Delete(tempDir, recursive: true); } catch { }
            return (null, []);
        }

        return (tempDir, paths);
    }

    private async Task<(string? TempDir, IReadOnlyDictionary<string, ProceduralCharacterSpriteFiles>? Sprites)>
        MaterializeMatchedCharacterSpritesAsync(
            string userId,
            AutomationPost post,
            AutomationRule? rule,
            string? scriptText,
            CancellationToken ct)
    {
        if (referenceVault is null) return (null, null);

        var speakers = new List<string>();
        if (!string.IsNullOrWhiteSpace(post.SpeakerAName)) speakers.Add(post.SpeakerAName.Trim());
        else if (!string.IsNullOrWhiteSpace(rule?.SpeakerAName)) speakers.Add(rule.SpeakerAName.Trim());
        if (!string.IsNullOrWhiteSpace(post.SpeakerBName)) speakers.Add(post.SpeakerBName.Trim());
        else if (!string.IsNullOrWhiteSpace(rule?.SpeakerBName)) speakers.Add(rule.SpeakerBName.Trim());

        if (!string.IsNullOrWhiteSpace(scriptText))
        {
            foreach (System.Text.RegularExpressions.Match m in System.Text.RegularExpressions.Regex.Matches(
                scriptText, @"^\s*\[([^\]\r\n]{1,40})\]\s*:", System.Text.RegularExpressions.RegexOptions.Multiline))
            {
                var label = m.Groups[1].Value.Trim();
                if (!SceneDirectives.IsSceneTag(label)
                    && !string.Equals(label, "MEME", StringComparison.OrdinalIgnoreCase)
                    && !string.Equals(label, "HOOK", StringComparison.OrdinalIgnoreCase))
                {
                    speakers.Add(label);
                }
            }
        }
        if (!string.IsNullOrWhiteSpace(post.Title)) speakers.Add(post.Title.Trim());

        var resolved = await referenceVault.ResolveSpritesForSpeakersAsync(userId, speakers, ct).ConfigureAwait(false);
        if (resolved.Count == 0) return (null, null);

        var dir = Path.Combine(Path.GetTempPath(), $"animstudio-vault-sprites-{Guid.NewGuid():n}");
        Directory.CreateDirectory(dir);
        var map = new Dictionary<string, ProceduralCharacterSpriteFiles>(StringComparer.OrdinalIgnoreCase);

        foreach (var kv in resolved)
        {
            var closedPath = await MaterializeStorageKeyToDirAsync(kv.Value.ClosedMouthStorageKey, dir, $"{kv.Value.CharacterId}_closed", ct)
                .ConfigureAwait(false);
            if (closedPath is null) continue;
            var openPath = await MaterializeStorageKeyToDirAsync(kv.Value.OpenMouthStorageKey, dir, $"{kv.Value.CharacterId}_open", ct)
                .ConfigureAwait(false);
            map[kv.Key] = new ProceduralCharacterSpriteFiles(closedPath, openPath);
        }

        if (map.Count == 0)
        {
            try { Directory.Delete(dir, recursive: true); } catch { }
            return (null, null);
        }
        return (dir, map);
    }

    private async Task<string?> MaterializeStorageKeyToDirAsync(string? storageKey, string dir, string fileStem, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(storageKey)) return null;
        await using var stream = await objectStore.OpenAsync(storageKey, ct).ConfigureAwait(false);
        if (stream is null) return null;

        var ext = Path.GetExtension(storageKey);
        if (string.IsNullOrWhiteSpace(ext)) ext = ".png";
        var targetPath = Path.Combine(dir, $"{fileStem}{ext}");
        if (File.Exists(targetPath)) return targetPath;

        await using var fs = File.Create(targetPath);
        await stream.CopyToAsync(fs, ct).ConfigureAwait(false);
        return targetPath;
    }
}
