using System.Text.Json;
using AnimStudio.Api.Common;
using AnimStudio.Application.Security;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Application.StudioVault;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

/// <summary>
/// Unified Studio Reference Vault endpoint serving reusable Characters (Closed/Open mouth portraits),
/// Background Plates, Prompt Templates for external AI tools, and in-app AI generation across all workflows.
/// </summary>
[ApiController]
[Route("api/studio-vault")]
public sealed class StudioVaultController(
    IStudioReferenceVaultService vault,
    ICurrentUser currentUser) : ControllerBase
{
    private const long MaxImageUploadBytes = 25L * 1024 * 1024;

    [HttpGet("overview")]
    public async Task<ActionResult<ApiResponse<VaultOverview>>> Overview(CancellationToken ct = default) =>
        Ok(ApiResponse<VaultOverview>.Ok(await vault.GetOverviewAsync(currentUser.UserId, ct)));

    [HttpGet("characters")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<VaultCharacterDto>>>> Characters(CancellationToken ct = default) =>
        Ok(ApiResponse<IReadOnlyList<VaultCharacterDto>>.Ok(await vault.ListUserCharactersAsync(currentUser.UserId, ct)));

    [HttpPost("characters/prompt")]
    public ActionResult<ApiResponse<VaultPromptPackage>> BuildCharacterPrompt([FromBody] VaultCharacterPromptRequest request) =>
        Ok(ApiResponse<VaultPromptPackage>.Ok(StudioReferencePromptBuilder.BuildCharacterPrompt(request)));

    [HttpPost("characters/generate")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> GenerateCharacter(
        [FromBody] VaultCharacterGenerateRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.GenerateCharacterAsync(currentUser.UserId, request, ct)));

    [HttpPost("characters")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> CreateCharacter(
        [FromBody] VaultCharacterUpsertRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.UpsertCharacterAsync(currentUser.UserId, null, request, ct)));

    [HttpPut("characters/{characterId}")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> UpdateCharacter(
        string characterId,
        [FromBody] VaultCharacterUpsertRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.UpsertCharacterAsync(currentUser.UserId, characterId, request, ct)));

    [HttpPost("characters/{characterId}/sprite")]
    [RequestSizeLimit(MaxImageUploadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxImageUploadBytes)]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> UploadCharacterSprite(
        string characterId,
        IFormFile file,
        [FromQuery] string mouth = "closed",
        CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            return BadRequest(ApiResponse<VaultCharacterDto>.Fail("Choose a PNG, JPEG or WebP image.", new ApiError("file-required", "Choose an image file.")));

        var isOpenMouth = string.Equals(mouth, "open", StringComparison.OrdinalIgnoreCase);
        await using var stream = file.OpenReadStream();
        var updated = await vault.UploadCharacterSpriteAsync(
            currentUser.UserId, characterId, isOpenMouth, stream, file.FileName, file.ContentType, ct);
        return Ok(ApiResponse<VaultCharacterDto>.Ok(updated));
    }

    [HttpPost("characters/{characterId}/generate-open-mouth")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> GenerateOpenMouth(
        string characterId,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.GenerateOpenMouthSpriteAsync(currentUser.UserId, characterId, ct)));

    /// <summary>
    /// Has the image AI draw the character in a puppet view to cut parts from. Signed-in users only,
    /// because it spends the operator's image AI.
    /// </summary>
    [HttpPost("characters/{characterId}/puppet/{view}/source")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<VaultPuppetSourceDto>>> GeneratePuppetViewSource(
        string characterId,
        string view,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultPuppetSourceDto>.Ok(await vault.GeneratePuppetViewSourceAsync(currentUser.UserId, characterId, view, ct)));

    /// <summary>
    /// Saves one view's layered parts: a `layout` JSON field (joints and where each part goes) and
    /// one PNG per part, named `part:{id}` (and `open:head` for the open-mouth head).
    /// </summary>
    [HttpPost("characters/{characterId}/puppet/{view}")]
    [RequestSizeLimit(PuppetRules.MaxUploadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = PuppetRules.MaxUploadBytes)]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> SavePuppetView(
        string characterId,
        string view,
        [FromForm] string layout,
        CancellationToken ct = default)
    {
        VaultPuppetLayout? parsed = null;
        if (!string.IsNullOrWhiteSpace(layout) && layout.Length <= PuppetRules.MaxLayoutChars)
        {
            try { parsed = JsonSerializer.Deserialize<VaultPuppetLayout>(layout, JsonSerializerOptions.Web); }
            catch (JsonException) { parsed = null; }
        }
        if (parsed is null)
            return BadRequest(ApiResponse<VaultCharacterDto>.Fail("The parts layout could not be read.", new ApiError("puppet-invalid", "Send the parts layout.")));

        var uploads = new List<VaultPuppetPartUpload>();
        foreach (var file in Request.Form.Files)
        {
            var name = file.Name ?? string.Empty;
            var isOpen = name.StartsWith("open:", StringComparison.Ordinal);
            if (!isOpen && !name.StartsWith("part:", StringComparison.Ordinal))
                return BadRequest(ApiResponse<VaultCharacterDto>.Fail("Unexpected file.", new ApiError("puppet-invalid", "Unexpected file.")));
            if (file.Length == 0 || file.Length > PuppetRules.MaxPartBytes)
                return BadRequest(ApiResponse<VaultCharacterDto>.Fail("Each part picture must be a PNG of at most 4 MB.", new ApiError("puppet-invalid", "Part too large.")));
            using var buffer = new MemoryStream();
            await using (var stream = file.OpenReadStream()) await stream.CopyToAsync(buffer, ct);
            uploads.Add(new VaultPuppetPartUpload(name[(name.IndexOf(':') + 1)..], isOpen, buffer.ToArray()));
        }

        return Ok(ApiResponse<VaultCharacterDto>.Ok(
            await vault.SavePuppetViewAsync(currentUser.UserId, characterId, view, parsed, uploads, ct)));
    }

    [HttpPut("characters/{characterId}/outfit")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> SaveOutfit(
        string characterId,
        [FromBody] VaultOutfitRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.SaveOutfitAsync(currentUser.UserId, characterId, request?.Pieces, ct, request?.PlainBody)));

    [HttpPost("characters/{characterId}/bare")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> MakeBare(string characterId, CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.MakeBareAsync(currentUser.UserId, characterId, ct)));

    [HttpPut("characters/{characterId}/design")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> SaveDesign(
        string characterId,
        [FromBody] VaultCharacterDesignDto? request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.SaveDesignAsync(currentUser.UserId, characterId, request, ct)));

    /// <summary>What a design sheet can be filled with: ways of moving, speech voices, and the deities with their sourced attributes.</summary>
    [HttpGet("design-options")]
    public ActionResult<ApiResponse<VaultDesignOptions>> DesignOptions() =>
        Ok(ApiResponse<VaultDesignOptions>.Ok(new VaultDesignOptions(
            CharacterDesignRules.MovementStyles, StoryVoiceCasting.Catalogue, DeityCanon.Entries,
            DeityCanon.Entries.SelectMany(e => e.Facts).Select(f => f.TextId).OfType<string>().Distinct()
                .Select(id => GranthCatalog.Get(id)).OfType<GranthText>().ToDictionary(t => t.Id, t => t.English),
            CharacterTraits.All)));

    [HttpDelete("characters/{characterId}/puppet/{view}")]
    public async Task<ActionResult<ApiResponse<VaultCharacterDto>>> DeletePuppetView(
        string characterId,
        string view,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultCharacterDto>.Ok(await vault.DeletePuppetViewAsync(currentUser.UserId, characterId, view, ct)));

    [HttpDelete("characters/{characterId}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteCharacter(
        string characterId,
        CancellationToken ct = default)
    {
        await vault.DeleteCharacterAsync(currentUser.UserId, characterId, ct);
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }

    [HttpGet("backgrounds")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<VaultBackgroundDto>>>> Backgrounds(CancellationToken ct = default) =>
        Ok(ApiResponse<IReadOnlyList<VaultBackgroundDto>>.Ok(await vault.ListUserBackgroundsAsync(currentUser.UserId, ct)));

    [HttpPost("backgrounds/prompt")]
    public ActionResult<ApiResponse<VaultBackgroundPromptResult>> BuildBackgroundPrompt([FromBody] VaultBackgroundPromptRequest request) =>
        Ok(ApiResponse<VaultBackgroundPromptResult>.Ok(StudioReferencePromptBuilder.BuildBackgroundPrompt(request)));

    [HttpPost("backgrounds/generate")]
    public async Task<ActionResult<ApiResponse<VaultBackgroundDto>>> GenerateBackground(
        [FromBody] VaultBackgroundGenerateRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultBackgroundDto>.Ok(await vault.GenerateBackgroundAsync(currentUser.UserId, request, ct)));

    /// <summary>
    /// Which background setting a video frame shows (Video -> Cartoon). Signed-in users only, because it
    /// spends the operator's vision AI; the browser blanks the people out before sending the frame.
    /// </summary>
    [HttpPost("backgrounds/read-scene")]
    [Authorize]
    [RequestSizeLimit(VideoSceneRules.MaxFrameBytes + 64 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = VideoSceneRules.MaxFrameBytes + 64 * 1024)]
    public async Task<ActionResult<ApiResponse<VideoSceneSuggestion>>> ReadScene(
        IFormFile frame,
        [FromServices] IVideoSceneReader reader,
        CancellationToken ct = default)
    {
        if (frame is null || frame.Length == 0 || frame.Length > VideoSceneRules.MaxFrameBytes)
            return BadRequest(ApiResponse<VideoSceneSuggestion>.Fail("Send one JPEG frame of at most 1 MB.", new ApiError("frame-invalid", "Send one JPEG frame.")));

        using var buffer = new MemoryStream();
        await using (var stream = frame.OpenReadStream()) await stream.CopyToAsync(buffer, ct);
        var bytes = buffer.ToArray();
        if (!VideoSceneRules.IsAcceptableFrame(bytes))
            return BadRequest(ApiResponse<VideoSceneSuggestion>.Fail("Send one JPEG frame of at most 1 MB.", new ApiError("frame-invalid", "Send one JPEG frame.")));

        return Ok(ApiResponse<VideoSceneSuggestion>.Ok(VideoSceneRules.Clean(await reader.ReadAsync(bytes, ct))));
    }

    [HttpPost("backgrounds/upload")]
    [RequestSizeLimit(MaxImageUploadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxImageUploadBytes)]
    public async Task<ActionResult<ApiResponse<VaultBackgroundDto>>> UploadBackground(
        IFormFile file,
        [FromForm] string? title = null,
        [FromForm] string? settingTag = null,
        CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            return BadRequest(ApiResponse<VaultBackgroundDto>.Fail("Choose a PNG, JPEG or WebP image.", new ApiError("file-required", "Choose an image file.")));

        await using var stream = file.OpenReadStream();
        var created = await vault.UploadBackgroundAsync(
            currentUser.UserId, stream, file.FileName, file.ContentType, title, settingTag, ct);
        return Ok(ApiResponse<VaultBackgroundDto>.Ok(created));
    }

    public sealed record RenameBackgroundRequest(string Name);

    [HttpPut("backgrounds/{assetId}")]
    public async Task<ActionResult<ApiResponse<VaultBackgroundDto>>> RenameBackground(
        string assetId,
        [FromBody] RenameBackgroundRequest request,
        CancellationToken ct = default) =>
        Ok(ApiResponse<VaultBackgroundDto>.Ok(await vault.RenameBackgroundAsync(currentUser.UserId, assetId, request.Name, ct)));

    [HttpDelete("backgrounds/{assetId}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteBackground(
        string assetId,
        CancellationToken ct = default)
    {
        await vault.DeleteBackgroundAsync(currentUser.UserId, assetId, ct);
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }
}
