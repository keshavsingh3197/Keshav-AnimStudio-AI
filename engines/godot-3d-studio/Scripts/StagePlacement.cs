using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Turns a spot chosen in the placement editor (fractions of the frame: X the figure's centre, Y its feet line, and a
/// size) into a place on Godot's stage. The editor's default spots land exactly where Godot puts the pair without a
/// layout; across the frame means sideways, and lower in the frame means nearer the camera, because Godot's director
/// moves the camera and a fixed screen height would not hold.
/// </summary>
internal static class StagePlacement
{
    /// <summary>The editor's default spots, as in <c>STAGE_DEFAULTS</c> and the CPU renderer.</summary>
    private const double VerticalDefaultX = 0.27, VerticalDefaultY = 0.555;
    private const double WideDefaultX = 0.24, WideDefaultY = 0.77;

    /// <summary>Where Godot stands the pair without a layout: half the gap between them, and their depth.</summary>
    public const float VerticalSpread = 0.92f, WideSpread = 1.50f, HomeZ = 0.18f, FloorY = 0.13f;

    /// <summary>Metres nearer the camera per frame-height the feet move down.</summary>
    private const float DepthPerFrame = 3.0f;

    public static (Vector3 Position, float Size) Resolve(JobPlacement? spot, bool isLeft, bool isVertical)
    {
        var spread = isVertical ? VerticalSpread : WideSpread;
        var home = new Vector3(isLeft ? -spread : spread, FloorY, HomeZ);
        if (spot is null || !double.IsFinite(spot.X) || !double.IsFinite(spot.Y))
            return (home, 1f);

        var defaultX = isVertical ? VerticalDefaultX : WideDefaultX;
        var defaultY = isVertical ? VerticalDefaultY : WideDefaultY;
        // The default left spot maps to -spread, so one unit of X is spread / (0.5 - defaultX) metres.
        var metresPerX = spread / (0.5 - defaultX);
        var x = (float)((Math.Clamp(spot.X, 0.05, 0.95) - 0.5) * metresPerX);
        var z = HomeZ + (float)(Math.Clamp(spot.Y, 0.25, 0.95) - defaultY) * DepthPerFrame;
        var size = (float)Math.Clamp(double.IsFinite(spot.Scale) && spot.Scale > 0 ? spot.Scale : 1.0, 0.5, 1.8);
        return (new Vector3(x, FloorY, Math.Clamp(z, -1.4f, 1.4f)), size);
    }
}
