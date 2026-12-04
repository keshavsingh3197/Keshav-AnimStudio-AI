using System.Text;
using System.Text.Json;
using AnimStudio.Api.Common;
using AnimStudio.Application.Kit;
using AnimStudio.Application.Security;
using AnimStudio.Domain.Kit;
using Microsoft.AspNetCore.Mvc;

namespace AnimStudio.Api.Controllers;

public sealed record KitColorsResponse(string? Hair, string? Skin, string? Top, string? Lower, string? Shoes);

public sealed record KitItemResponse(
    string Id,
    string ProjectId,
    KitItemKind Kind,
    string Name,
    IReadOnlyList<string> Keywords,
    string? Look,
    string? Role,
    KitColorsResponse Colors,
    string? BaseProp,
    string? ColorHex,
    string? Grip,
    double SizeMeters,
    double Scale,
    IReadOnlyList<string> Settings,
    bool HasModel,
    string? ModelFileName,
    long ModelSizeBytes,
    IReadOnlyDictionary<string, string> ReferenceAssetIds,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record KitCatalogResponse(
    IReadOnlyList<BuiltInProp> Props,
    IReadOnlyList<string> Grips,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> ReferenceViews,
    IReadOnlyList<string> Settings);

public sealed record KitImportCardRequest(string Card);

public sealed record KitGenerateRequest(string Script, bool IncludeProps = true);

public sealed record KitReadColorsRequest(string AssetId);

public sealed record KitLookSuggestionResponse(string Look, string? Role, KitColorsResponse? Colors);

/// <summary>
/// The 3D Kit page: a project's characters, props and sets for the 3D renderer, with .glb model import/export,
/// portable character cards, generation from a script's cast and colours read from reference pictures.
/// </summary>
[ApiController]
public sealed class KitController(KitService kit, ICurrentUser currentUser) : ControllerBase
{
    /// <summary>The 3D renderer's scene settings a kit set can stand in for.</summary>
    private static readonly string[] SceneSettings = Enum.GetNames<AnimStudio.Application.Rendering.SceneSetting>();

    [HttpGet("api/kit/catalog")]
    public ActionResult<ApiResponse<KitCatalogResponse>> Catalog() =>
        Ok(ApiResponse<KitCatalogResponse>.Ok(new KitCatalogResponse(
            KitCatalog.Props, KitCatalog.Grips, KitCatalog.Roles, KitCatalog.ReferenceViews, SceneSettings)));

    [HttpGet("api/projects/{projectId}/kit")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<KitItemResponse>>>> List(string projectId, CancellationToken ct)
    {
        var list = await kit.ListAsync(projectId, currentUser.UserId, ct);
        return Ok(ApiResponse<IReadOnlyList<KitItemResponse>>.Ok([.. list.Select(ToResponse)]));
    }

    [HttpPost("api/projects/{projectId}/kit")]
    public async Task<ActionResult<ApiResponse<KitItemResponse>>> Create(string projectId, [FromBody] KitItemInput input, CancellationToken ct)
    {
        var item = await kit.CreateAsync(projectId, currentUser.UserId, input, ct);
        return Ok(ApiResponse<KitItemResponse>.Ok(ToResponse(item)));
    }

    [HttpPut("api/kit/{id}")]
    public async Task<ActionResult<ApiResponse<KitItemResponse>>> Update(string id, [FromBody] KitItemInput input, CancellationToken ct)
    {
        var item = await kit.UpdateAsync(id, currentUser.UserId, input, ct);
        return Ok(ApiResponse<KitItemResponse>.Ok(ToResponse(item)));
    }

    [HttpDelete("api/kit/{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(string id, CancellationToken ct)
    {
        await kit.DeleteAsync(id, currentUser.UserId, ct);
        return Ok(ApiResponse<bool>.Ok(true));
    }

    /// <summary>Imports a .glb model for the item (checked: glTF 2.0, everything embedded, at most 60MB).</summary>
    [HttpPost("api/kit/{id}/model")]
    [RequestSizeLimit(GlbValidator.MaxBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = GlbValidator.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<ApiResponse<KitItemResponse>>> UploadModel(string id, IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest(ApiResponse<KitItemResponse>.Fail("Choose a .glb file.", new ApiError("file-required", "Choose a .glb file.")));
        await using var stream = file.OpenReadStream();
        var item = await kit.SetModelAsync(id, currentUser.UserId, stream, file.Length, file.FileName, ct);
        return Ok(ApiResponse<KitItemResponse>.Ok(ToResponse(item)));
    }

    [HttpDelete("api/kit/{id}/model")]
    public async Task<ActionResult<ApiResponse<KitItemResponse>>> RemoveModel(string id, CancellationToken ct)
    {
        var item = await kit.RemoveModelAsync(id, currentUser.UserId, ct);
        return Ok(ApiResponse<KitItemResponse>.Ok(ToResponse(item)));
    }

    /// <summary>Exports the item's model as a .glb download.</summary>
    [HttpGet("api/kit/{id}/model")]
    public async Task<IActionResult> DownloadModel(string id, CancellationToken ct)
    {
        var (stream, fileName) = await kit.OpenModelAsync(id, currentUser.UserId, ct);
        return File(stream, "model/gltf-binary", fileName);
    }

    /// <summary>Exports the item's settings as a JSON card that can be imported into another project.</summary>
    [HttpGet("api/kit/{id}/card")]
    public async Task<IActionResult> ExportCard(string id, CancellationToken ct)
    {
        var item = await kit.GetAsync(id, currentUser.UserId, ct);
        var json = JsonSerializer.Serialize(KitService.ToCard(item), KitService.CardJson);
        return File(Encoding.UTF8.GetBytes(json), "application/json", SafeFileName(item.Name) + ".kit.json");
    }

    [HttpPost("api/projects/{projectId}/kit/import-card")]
    public async Task<ActionResult<ApiResponse<KitItemResponse>>> ImportCard(string projectId, [FromBody] KitImportCardRequest request, CancellationToken ct)
    {
        var item = await kit.ImportCardAsync(projectId, currentUser.UserId, request.Card ?? string.Empty, ct);
        return Ok(ApiResponse<KitItemResponse>.Ok(ToResponse(item)));
    }

    /// <summary>Adds kit characters (and props) for everyone and everything a script uses.</summary>
    [HttpPost("api/projects/{projectId}/kit/generate")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<KitItemResponse>>>> Generate(string projectId, [FromBody] KitGenerateRequest request, CancellationToken ct)
    {
        var created = await kit.GenerateFromScriptAsync(projectId, currentUser.UserId, request.Script ?? string.Empty, request.IncludeProps, ct);
        return Ok(ApiResponse<IReadOnlyList<KitItemResponse>>.Ok([.. created.Select(ToResponse)]));
    }

    /// <summary>Suggests hair, skin, top, lower and shoe colours from a reference picture in the project.</summary>
    [HttpPost("api/projects/{projectId}/kit/read-colors")]
    public async Task<ActionResult<ApiResponse<KitColorsResponse?>>> ReadColors(string projectId, [FromBody] KitReadColorsRequest request, CancellationToken ct)
    {
        var colors = await kit.ReadColorsAsync(projectId, currentUser.UserId, request.AssetId ?? string.Empty, ct);
        return Ok(ApiResponse<KitColorsResponse?>.Ok(colors is null ? null
            : new KitColorsResponse(colors.Hair, colors.Skin, colors.Top, colors.Lower, colors.Shoes)));
    }

    /// <summary>
    /// Suggests a look, role and colours from a picture of a person in the project. The picture is sent to
    /// Gemini, so the page asks for it explicitly; nothing is saved until the user applies the suggestion.
    /// </summary>
    [HttpPost("api/projects/{projectId}/kit/describe-picture")]
    public async Task<ActionResult<ApiResponse<KitLookSuggestionResponse?>>> DescribePicture(string projectId, [FromBody] KitReadColorsRequest request, CancellationToken ct)
    {
        var s = await kit.DescribePictureAsync(projectId, currentUser.UserId, request.AssetId ?? string.Empty, ct);
        return Ok(ApiResponse<KitLookSuggestionResponse?>.Ok(s is null ? null
            : new KitLookSuggestionResponse(s.Look, s.Role, s.Colors is null ? null
                : new KitColorsResponse(s.Colors.Hair, s.Colors.Skin, s.Colors.Top, s.Colors.Lower, s.Colors.Shoes))));
    }

    private static string SafeFileName(string name)
    {
        var chars = name.Where(c => char.IsLetterOrDigit(c) || c is '-' or '_' or ' ').ToArray();
        var s = new string(chars).Trim().Replace(' ', '-');
        return s.Length == 0 ? "kit-item" : s.Length > 60 ? s[..60] : s;
    }

    private static KitItemResponse ToResponse(KitItem i) => new(
        i.Id, i.ProjectId, i.Kind, i.Name, i.Keywords, i.Look, i.Role,
        new KitColorsResponse(i.Colors.Hair, i.Colors.Skin, i.Colors.Top, i.Colors.Lower, i.Colors.Shoes),
        i.BaseProp, i.ColorHex, i.Grip, i.SizeMeters, i.Scale, i.Settings,
        i.ModelStorageKey is not null, i.ModelFileName, i.ModelSizeBytes, i.ReferenceAssetIds, i.CreatedAt, i.UpdatedAt);
}
