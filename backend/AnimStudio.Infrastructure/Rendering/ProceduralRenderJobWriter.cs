using System.Text.Json;
using System.Text.Json.Serialization;
using AnimStudio.Application.Rendering;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Serializes a single unified AnimStudio 3D scene timeline JSON (<c>job.json</c>) and optional RGBA backdrop
/// textures consumed identically by <c>WebGl3D</c>, <c>Godot3D</c>, and <c>Unity3D</c>.
/// </summary>
internal static class ProceduralRenderJobWriter
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public static string SerializeJobJson(
        int width,
        int height,
        int fps,
        int durationSeconds,
        int totalFrames,
        int seed,
        ProceduralSceneTheme resolvedTheme,
        ProceduralVideoRequest request,
        ProceduralEventPalette palette,
        ProceduralDialoguePlan dialoguePlan,
        float[]? speechEnvelope,
        int backdropCount,
        int startFrame = 0,
        int? endFrame = null)
    {
        var runs = ProceduralSceneRasterizer.BuildSceneRuns(dialoguePlan);
        var effectiveVfx = request.VfxStyle != ProceduralVfxStyle.Auto
            ? request.VfxStyle
            : resolvedTheme switch
            {
                ProceduralSceneTheme.ComedyStage3D => ProceduralVfxStyle.ComedyBurst,
                ProceduralSceneTheme.NeonCyberGrid3D => ProceduralVfxStyle.CyberNeon,
                ProceduralSceneTheme.HistoryChronicle3D => ProceduralVfxStyle.CinematicDrama,
                _ => ProceduralVfxStyle.DivineAura
            };

        var payload = new
        {
            width,
            height,
            fps,
            durationSeconds,
            totalFrames,
            startFrame,
            endFrame = endFrame ?? totalFrames,
            seed,
            theme = resolvedTheme,
            vfxStyle = effectiveVfx,
            enableDynamicCamera = request.EnableDynamicCamera,
            isSeamlessLoop = request.IsSeamlessLoop,
            isComedyMode = resolvedTheme == ProceduralSceneTheme.ComedyStage3D
                || string.Equals(request.EventType, "FunnyComedy", StringComparison.OrdinalIgnoreCase),
            uniqueVariant = unchecked(seed ^ (request.EpisodeNumber * 7919)),
            topCategoryLabel = request.TopCategoryLabel,
            footerLabel = request.ShowWatermark ? request.FooterLabel : null,
            showWatermark = request.ShowWatermark,
            title = request.Title,
            palette = new
            {
                primaryHex = palette.PrimaryHex,
                secondaryHex = palette.SecondaryHex,
                speakerAHex = palette.SpeakerAHex,
                speakerBHex = palette.SpeakerBHex,
                topBackdropHex = ToHex(palette.TopBackdropRgb),
                midBackdropHex = ToHex(palette.MidBackdropRgb),
                botBackdropHex = ToHex(palette.BotBackdropRgb),
                headerBadgeText = palette.HeaderBadgeText
            },
            hasCharacters = dialoguePlan.HasCharacters,
            leftCharacter = CharacterJson(dialoguePlan.LeftCharacter, dialoguePlan.Kit),
            rightCharacter = CharacterJson(dialoguePlan.RightCharacter, dialoguePlan.Kit),
            supportingCast = dialoguePlan.Supporting.Select(c => CharacterJson(c, dialoguePlan.Kit)),
            kitProps = dialoguePlan.Kit?.Props.Select(p => new
            {
                id = p.Id, baseProp = p.BaseProp, colorHex = p.ColorHex, scale = p.Scale,
                modelPath = p.ModelPath, sizeMeters = p.SizeMeters, grip = p.Grip
            }),
            kitSets = dialoguePlan.Kit?.Sets.Select(s => new { name = s.Name, settings = s.Settings, modelPath = s.ModelPath, scale = s.Scale }),
            turns = dialoguePlan.Turns,
            memeCues = dialoguePlan.Memes,
            sceneRuns = runs.Select(r =>
            {
                var rEnd = double.IsFinite(r.End) ? r.End : durationSeconds;
                var inScene = dialoguePlan.Turns
                    .Where(t => !t.IsTitleHook && t.StartSeconds >= r.Start - 0.02 && t.StartSeconds < rEnd)
                    .OrderBy(t => t.StartSeconds)
                    .ToList();
                var activeChars = inScene
                    .Where(t => t.SpeakerRole != CharacterVisualRole.Narrator
                        && !string.Equals(t.SpeakerName, "सूत्रधार", StringComparison.OrdinalIgnoreCase)
                        && !string.Equals(t.SpeakerName, "Narrator", StringComparison.OrdinalIgnoreCase))
                    .Select(t => t.SpeakerName)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();
                var entryAt = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase);
                foreach (var t in inScene)
                {
                    if (t.SpeakerRole == CharacterVisualRole.Narrator
                        || string.Equals(t.SpeakerName, "सूत्रधार", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(t.SpeakerName, "Narrator", StringComparison.OrdinalIgnoreCase))
                        continue;
                    if (!entryAt.ContainsKey(t.SpeakerName))
                    {
                        var idx = activeChars.FindIndex(c => string.Equals(c, t.SpeakerName, StringComparison.OrdinalIgnoreCase));
                        entryAt[t.SpeakerName] = idx <= 1 ? r.Start : t.StartSeconds;
                    }
                }
                return new
                {
                    startSeconds = r.Start,
                    endSeconds = rEnd,
                    setting = r.Setting,
                    timeOfDay = r.Time,
                    sceneIndex = r.Index,
                    activeCharacters = activeChars,
                    characterEntryAt = entryAt
                };
            }),
            speechEnvelope,
            backdropCount,
            panoramaPaths = dialoguePlan.Panoramas,
            stageLayout = request.StageLayout
        };

        return JsonSerializer.Serialize(payload, JsonOptions);
    }

    public static async Task<(string JobPath, string BackdropsDir)> WriteJobAndBackdropsAsync(
        string workDir,
        int width,
        int height,
        int fps,
        int durationSeconds,
        int totalFrames,
        int seed,
        ProceduralSceneTheme resolvedTheme,
        ProceduralVideoRequest request,
        ProceduralEventPalette palette,
        ProceduralDialoguePlan dialoguePlan,
        float[]? speechEnvelope,
        IReadOnlyList<byte[]>? backdropFrames,
        CancellationToken ct,
        int startFrame = 0,
        int? endFrame = null)
    {
        Directory.CreateDirectory(workDir);
        var backdropsDir = string.Empty;
        var backdropCount = 0;

        if (backdropFrames is { Count: > 0 })
        {
            backdropsDir = Path.Combine(workDir, "backdrops");
            Directory.CreateDirectory(backdropsDir);
            for (var i = 0; i < backdropFrames.Count; i++)
            {
                await File.WriteAllBytesAsync(Path.Combine(backdropsDir, $"{i}.rgba"), backdropFrames[i], ct)
                    .ConfigureAwait(false);
            }
            backdropCount = backdropFrames.Count;
        }

        var jobPath = Path.Combine(workDir, "job.json");
        var jobJson = SerializeJobJson(
            width, height, fps, durationSeconds, totalFrames, seed,
            resolvedTheme, request, palette, dialoguePlan, speechEnvelope, backdropCount, startFrame, endFrame);
        await File.WriteAllTextAsync(jobPath, jobJson, ct).ConfigureAwait(false);
        return (jobPath, backdropsDir);
    }

    /// <summary>A cast member for the 3D engines, with the 3D Kit's model and colours when it has them.</summary>
    private static object? CharacterJson(ProceduralCharacterProfile? c, AnimStudio.Application.Kit.KitLoadout? kit)
    {
        if (c is null) return null;
        var k = kit?.CharacterFor(c.Name);
        var traits = SceneDirectives.ReadLookTraits(c.Look);
        return new
        {
            slot = c.Slot,
            name = c.Name,
            role = c.Role,
            robeHex = c.RobeHex,
            hasGlasses = c.HasGlasses,
            voiceId = c.VoiceId,
            look = c.Look,
            modelPath = k?.ModelPath,
            hairHex = k?.HairHex ?? c.HairHex,
            lowerHex = k?.LowerHex ?? c.LowerHex,
            shoeHex = k?.ShoeHex ?? c.ShoeHex,
            skinHex = k?.SkinHex,
            // The look's dressing beyond colours: headwear, cape, sash or gamchha, carried prop and a scar.
            headwear = traits.Headwear == CastHeadwear.Auto ? null : traits.Headwear.ToString().ToLowerInvariant(),
            capeHex = traits.CapeHex,
            sashHex = traits.SashHex,
            carry = traits.Carry,
            scar = traits.Scar ? true : (bool?)null,
            armour = traits.Armour ? true : (bool?)null
        };
    }

    private static string ToHex(RgbColor c) => $"#{c.R:X2}{c.G:X2}{c.B:X2}";
}
