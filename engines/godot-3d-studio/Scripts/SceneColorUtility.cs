using Godot;

namespace AnimStudio.Godot3D;

internal static class SceneColorUtility
{
    public static Color ParseHex(string? hex, Color fallback)
    {
        if (string.IsNullOrWhiteSpace(hex))
            return fallback;

        var trimmed = hex.Trim();
        return Color.FromHtml(trimmed.StartsWith('#') ? trimmed : "#" + trimmed);
    }

    public static StandardMaterial3D CreatePbrMaterial(
        Color albedo,
        float roughness = 0.55f,
        float metallic = 0.05f,
        Color? emission = null,
        float emissionEnergy = 0f,
        bool unshaded = false,
        bool doubleSided = false,
        BaseMaterial3D.TransparencyEnum transparency = BaseMaterial3D.TransparencyEnum.Disabled)
    {
        var mat = new StandardMaterial3D
        {
            AlbedoColor = albedo,
            Roughness = roughness,
            Metallic = metallic,
            CullMode = doubleSided ? BaseMaterial3D.CullModeEnum.Disabled : BaseMaterial3D.CullModeEnum.Back,
            Transparency = transparency,
            ShadingMode = unshaded ? BaseMaterial3D.ShadingModeEnum.Unshaded : BaseMaterial3D.ShadingModeEnum.PerPixel
        };

        if (emission is { } em && emissionEnergy > 0.001f)
        {
            mat.EmissionEnabled = true;
            mat.Emission = em;
            mat.EmissionEnergyMultiplier = emissionEnergy;
        }

        return mat;
    }

    public static MeshInstance3D AddMesh(
        Node3D parent,
        string name,
        Mesh mesh,
        Material material,
        Vector3 position,
        Vector3? rotationDeg = null,
        Vector3? scale = null,
        bool castShadow = true)
    {
        var node = new MeshInstance3D
        {
            Name = name,
            Mesh = mesh,
            MaterialOverride = material,
            Position = position,
            CastShadow = castShadow
                ? GeometryInstance3D.ShadowCastingSetting.On
                : GeometryInstance3D.ShadowCastingSetting.Off
        };

        if (rotationDeg is { } rot)
            node.RotationDegrees = rot;
        if (scale is { } sc)
            node.Scale = sc;

        parent.AddChild(node);
        return node;
    }
}
