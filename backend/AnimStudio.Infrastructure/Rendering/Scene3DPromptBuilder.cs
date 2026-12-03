using AnimStudio.Application.Rendering;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Builds high-detail, element-preserving 3D CGI reconstruction prompts from structured user
/// replacement controls and detected scene blueprints.
/// </summary>
internal static class Scene3DPromptBuilder
{
    public static string StyleDescriptor(string? realismStyle) => realismStyle?.Trim().ToLowerInvariant() switch
    {
        "ue5-photoreal" =>
            "Unreal Engine 5 photorealistic 3D CGI cinema quality, physically-based rendering (PBR) metallic & fabric materials, raytraced soft shadows, subsurface skin scattering, global illumination, realistic depth of field",
        "mythological-3d" =>
            "Grand mythological 3D animated feature film CGI look, volumetric golden sunlight shafts, intricately sculpted PBR gold/silk textures, dramatic hero rim lighting, rich 3D depth",
        "blender-stylized" =>
            "Blender Cycles high-end stylized 3D animation, clean sculpted 3D geometry, tactile studio softbox lighting, smooth atmospheric perspective",
        _ =>
            "Feature-film Pixar / Disney realistic 3D CGI animation quality, detailed PBR shaders, subsurface scattering skin, natural woven fabrics, crisp 3D vehicle/prop geometry, warm cinematic lighting and lens bokeh",
    };

    public static string BuildReconstructionPrompt(
        ConvertTo3DRequest req,
        bool hasCharacterRefImage,
        bool hasBackgroundRefImage,
        int beatIndex = 0,
        int totalBeats = 1)
    {
        var style = StyleDescriptor(req.RealismStyle);

        var characterClause = req.CharacterMode?.Trim().ToLowerInvariant() switch
        {
            "replace-vault" or "replace-upload" when hasCharacterRefImage =>
                BuildCharacterSwapText(req.CharacterInstruction, req.AnalyzedCharacters, withAttachedRef: true),
            "replace-prompt" when !string.IsNullOrWhiteSpace(req.CharacterInstruction) =>
                $"REPLACE every person/character visible in [scene-composition-to-recreate] with: {req.CharacterInstruction.Trim()}. Match the exact body pose, limb placement, grip, seating/standing posture, and gaze from [scene-composition-to-recreate], sculpted as a realistic 3D CGI animated character.",
            _ =>
                string.IsNullOrWhiteSpace(req.AnalyzedCharacters)
                    ? "RE-CREATE every person/character in [scene-composition-to-recreate] matching their exact pose, expression, and placement, rebuilt completely as realistic original 3D CGI animated characters (no flat photographic texture pasting)."
                    : $"RE-CREATE the subject(s) ({req.AnalyzedCharacters.Trim()}) matching their exact pose and proportions from [scene-composition-to-recreate], rebuilt completely as realistic original 3D CGI animated characters."
        };

        var propClause = string.Equals(req.PropRule, "replace-custom", StringComparison.OrdinalIgnoreCase)
                         && !string.IsNullOrWhiteSpace(req.PropInstruction)
            ? $"OBJECTS & VEHICLES: Modify/replace key foreground objects/vehicles cleanly according to: {req.PropInstruction.Trim()}, anchored physically to the ground/hands at the exact scale and angle of [scene-composition-to-recreate]."
            : BuildKeepPropsText(req.AnalyzedObjects, req.PropInstruction);

        var bgClause = req.BackgroundMode?.Trim().ToLowerInvariant() switch
        {
            "replace-upload" when hasBackgroundRefImage =>
                $"BACKGROUND: Replace the background setting using [replacement-3d-background] rebuilt as a rich 3D CGI environment seamlessly matching the horizon line and perspective of [scene-composition-to-recreate].{(string.IsNullOrWhiteSpace(req.BackgroundInstruction) ? "" : " Additional notes: " + req.BackgroundInstruction.Trim())}",
            "replace-prompt" when !string.IsNullOrWhiteSpace(req.BackgroundInstruction) =>
                $"BACKGROUND: Replace the background environment with: {req.BackgroundInstruction.Trim()}, rendered in cohesive 3D CGI matching the exact camera perspective and lighting of the foreground.",
            _ =>
                BuildKeepBackgroundText(req.AnalyzedBackground, req.BackgroundInstruction)
        };

        var motionBeatClause = totalBeats <= 1
            ? "Maintain clean 3D depth separation between foreground subject/props and recessed 3D background."
            : beatIndex switch
            {
                0 => "Animation Beat 1 (Opening Moment): Natural grounded starting pose & subtle breezy foliage/fabric settle, crisp 3D depth.",
                1 => "Animation Beat 2 (Mid-Action Progression): Keep the exact character identity, cycle/props, and 3D background identical while advancing subtle continuous motion (pedals/limbs slightly progressed, hair/cloth breeze, shifting sun rays).",
                _ => "Animation Beat 3 (Follow-Through Beat): Keep scene identity 100% locked with natural follow-through motion, warm rim highlights, and dynamic 3D parallax.",
            };

        var extraClause = string.IsNullOrWhiteSpace(req.ExtraChanges)
            ? string.Empty
            : $" ADDITIONAL USER CHANGES: {req.ExtraChanges.Trim()}.";

        var originalityClause =
            "CRITICAL ORIGINALITY RULE: Render as 100% newly generated original 3D computer-animated cinema artwork with 3D sculpted models, physically based materials, and volumetric lighting — zero direct photographic pixel cloning so every element is copyright-safe while matching layout, camera framing, and object roles faithfully.";

        return $"Convert [scene-composition-to-recreate] into {style}. " +
               $"{characterClause} {propClause} {bgClause} {motionBeatClause}{extraClause} {originalityClause}";
    }

    private static string BuildCharacterSwapText(string? customNote, string? detectedChars, bool withAttachedRef)
    {
        var who = withAttachedRef
            ? "[replacement-3d-character-identity]"
            : (string.IsNullOrWhiteSpace(customNote) ? "a custom 3D hero character" : customNote.Trim());
        var orig = string.IsNullOrWhiteSpace(detectedChars) ? "the original person(s)" : detectedChars.Trim();
        var extra = string.IsNullOrWhiteSpace(customNote) ? "" : $" ({customNote.Trim()})";
        return $"CHARACTER REPLACEMENT: Completely REPLACE {orig} in [scene-composition-to-recreate] with our character from {who}{extra}. Preserve the replacement character's exact face, outfit, colors, and identity sculpted in realistic 3D CGI, while adopting the EXACT body posture, limb positions, hands gripping any object/handlebars, and spatial position from [scene-composition-to-recreate].";
    }

    private static string BuildKeepPropsText(string? detectedObjects, string? extraPropHint)
    {
        var objs = string.IsNullOrWhiteSpace(detectedObjects)
            ? "every object, vehicle, bicycle/cycle, tool, and prop"
            : detectedObjects.Trim();
        var hint = string.IsNullOrWhiteSpace(extraPropHint) ? "" : $" Extra prop detail: {extraPropHint.Trim()}.";
        return $"OBJECTS & VEHICLES (KEEP SAME IN 3D): Preserve {objs} from [scene-composition-to-recreate] in exact position, orientation, and scale (for example if there is a bicycle/cycle, convert it same-to-same into a hyper-detailed realistic 3D CGI metallic PBR cycle matching frame, wheels, and contact shadows).{hint}";
    }

    private static string BuildKeepBackgroundText(string? detectedBackground, string? extraBgHint)
    {
        var bg = string.IsNullOrWhiteSpace(detectedBackground)
            ? "the road, buildings, trees, sky, props, and camera framing"
            : detectedBackground.Trim();
        var hint = string.IsNullOrWhiteSpace(extraBgHint) ? "" : $" Refinement: {extraBgHint.Trim()}.";
        return $"BACKGROUND (KEEP SAME IN 3D): Keep the exact layout, architecture, landscape, road, foliage, and horizon composition ({bg}) from [scene-composition-to-recreate], converted same-to-same into a lush realistic 3D CGI environment with volumetric shadows and perspective depth.{hint}";
    }
}
