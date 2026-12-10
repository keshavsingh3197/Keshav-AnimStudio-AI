using AnimStudio.Application.Rendering;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Shared high-CTR pixel lighting compositor and emotion palette mapper for YouTube thumbnails (9:16 Shorts and 16:9).
/// Applies the 60-30-10 color rule: darkened periphery vignette, bright radial emotion halo behind the hero character,
/// and smooth scrim backing in mobile safe zones so thick-stroked typography pops at 150px scroll scale.
/// </summary>
internal static class ProceduralThumbnailStyler
{
    public static readonly IReadOnlyList<string> ValidTemplateStyles =
    [
        "Auto",
        "SaffronTemple",
        "MidnightGold",
        "RoyalMaroon",
        "SunriseAuspicious",
        "EmeraldVedic"
    ];

    public sealed record EmotionPalette(
        string HeroTextHex,
        string HeroOutlineHex,
        string PillBgHex,
        string PillTextHex,
        string AccentHex,
        byte GlowR,
        byte GlowG,
        byte GlowB,
        double ContrastBoost,
        double SaturationBoost);

    public static string NormalizeTemplateStyle(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return "Auto";
        var trimmed = raw.Trim();
        return ValidTemplateStyles.FirstOrDefault(s => string.Equals(s, trimmed, StringComparison.OrdinalIgnoreCase))
            ?? "Auto";
    }

    public static string ResolveEffectiveTemplateStyle(string? requestedStyle, string? dateText, string? eventType)
    {
        var normalized = NormalizeTemplateStyle(requestedStyle);
        if (!string.Equals(normalized, "Auto", StringComparison.OrdinalIgnoreCase))
            return normalized;

        var isPanchangOrDevotional = !string.IsNullOrWhiteSpace(eventType)
            && (eventType.Contains("Panchang", StringComparison.OrdinalIgnoreCase)
                || eventType.Contains("Rashifal", StringComparison.OrdinalIgnoreCase)
                || eventType.Contains("Festival", StringComparison.OrdinalIgnoreCase)
                || eventType.Contains("Devotional", StringComparison.OrdinalIgnoreCase));
        if (!isPanchangOrDevotional)
            return "Auto";

        if (!string.IsNullOrWhiteSpace(dateText) && DateOnly.TryParse(dateText.Trim(), out var parsed))
        {
            return parsed.DayOfWeek switch
            {
                DayOfWeek.Monday => "MidnightGold",       // Somwar — Mahadev celestial indigo & gold
                DayOfWeek.Tuesday => "RoyalMaroon",       // Mangalwar — Hanuman sindoor crimson & gold
                DayOfWeek.Wednesday => "EmeraldVedic",    // Budhwar — Ganesh auspicious emerald & gold
                DayOfWeek.Thursday => "SaffronTemple",    // Guruwar — Brihaspati / Vishnu temple saffron
                DayOfWeek.Friday => "SunriseAuspicious",  // Shukrawar — Devi luminous dawn vermilion
                DayOfWeek.Saturday => "MidnightGold",     // Shaniwar — Deep royal midnight & gold
                _ => "SunriseAuspicious"                  // Raviwar — Surya golden sunrise
            };
        }

        return "SaffronTemple";
    }

    public static EmotionPalette ResolveTemplateStylePalette(
        string? requestedStyle,
        string? dateText,
        string? eventType,
        ThumbnailEmotion fallbackEmotion)
    {
        var resolved = ResolveEffectiveTemplateStyle(requestedStyle, dateText, eventType);
        return resolved switch
        {
            "SaffronTemple" => new(
                HeroTextHex: "#FEF08A",
                HeroOutlineHex: "#450A0A",
                PillBgHex: "#C2410C",
                PillTextHex: "#FFFFFF",
                AccentHex: "#F59E0B",
                GlowR: 245, GlowG: 158, GlowB: 11,
                ContrastBoost: 1.22,
                SaturationBoost: 1.44),
            "MidnightGold" => new(
                HeroTextHex: "#FDE047",
                HeroOutlineHex: "#0F172A",
                PillBgHex: "#3730A3",
                PillTextHex: "#FEF9C3",
                AccentHex: "#FACC15",
                GlowR: 129, GlowG: 140, GlowB: 248,
                ContrastBoost: 1.24,
                SaturationBoost: 1.38),
            "RoyalMaroon" => new(
                HeroTextHex: "#FFE600",
                HeroOutlineHex: "#3B0712",
                PillBgHex: "#991B1B",
                PillTextHex: "#FFFFFF",
                AccentHex: "#F59E0B",
                GlowR: 220, GlowG: 38, GlowB: 38,
                ContrastBoost: 1.24,
                SaturationBoost: 1.46),
            "SunriseAuspicious" => new(
                HeroTextHex: "#FFFBEB",
                HeroOutlineHex: "#7C2D12",
                PillBgHex: "#EA580C",
                PillTextHex: "#FFFFFF",
                AccentHex: "#FB923C",
                GlowR: 251, GlowG: 146, GlowB: 60,
                ContrastBoost: 1.20,
                SaturationBoost: 1.45),
            "EmeraldVedic" => new(
                HeroTextHex: "#FDE047",
                HeroOutlineHex: "#052E16",
                PillBgHex: "#047857",
                PillTextHex: "#FFFFFF",
                AccentHex: "#34D399",
                GlowR: 16, GlowG: 185, GlowB: 129,
                ContrastBoost: 1.22,
                SaturationBoost: 1.40),
            _ => GetEmotionPalette(fallbackEmotion)
        };
    }

    public static EmotionPalette GetEmotionPalette(ThumbnailEmotion emotion) => emotion switch
    {
        ThumbnailEmotion.Rage => new(
            HeroTextHex: "#FFE600",
            HeroOutlineHex: "#450A0A",
            PillBgHex: "#DC2626",
            PillTextHex: "#FFFFFF",
            AccentHex: "#EF4444",
            GlowR: 239, GlowG: 68, GlowB: 68,
            ContrastBoost: 1.24,
            SaturationBoost: 1.46),
        ThumbnailEmotion.Shock => new(
            HeroTextHex: "#FFE600",
            HeroOutlineHex: "#09090B",
            PillBgHex: "#EA580C",
            PillTextHex: "#FFFFFF",
            AccentHex: "#FACC15",
            GlowR: 250, GlowG: 204, GlowB: 21,
            ContrastBoost: 1.24,
            SaturationBoost: 1.44),
        ThumbnailEmotion.Laugh => new(
            HeroTextHex: "#FFFFFF",
            HeroOutlineHex: "#1E1B4B",
            PillBgHex: "#7C3AED",
            PillTextHex: "#FEF08A",
            AccentHex: "#F97316",
            GlowR: 249, GlowG: 115, GlowB: 22,
            ContrastBoost: 1.20,
            SaturationBoost: 1.45),
        ThumbnailEmotion.Mystery => new(
            HeroTextHex: "#FFFFFF",
            HeroOutlineHex: "#0F172A",
            PillBgHex: "#1D4ED8",
            PillTextHex: "#FEF08A",
            AccentHex: "#38BDF8",
            GlowR: 56, GlowG: 189, GlowB: 248,
            ContrastBoost: 1.22,
            SaturationBoost: 1.38),
        ThumbnailEmotion.Alert => new(
            HeroTextHex: "#FDE047",
            HeroOutlineHex: "#18181B",
            PillBgHex: "#B91C1C",
            PillTextHex: "#FFFFFF",
            AccentHex: "#F59E0B",
            GlowR: 234, GlowG: 88, GlowB: 12,
            ContrastBoost: 1.22,
            SaturationBoost: 1.40),
        _ => new(
            HeroTextHex: "#FACC15",
            HeroOutlineHex: "#450A0A",
            PillBgHex: "#B91C1C",
            PillTextHex: "#FFFFFF",
            AccentHex: "#F59E0B",
            GlowR: 245, GlowG: 158, GlowB: 11,
            ContrastBoost: 1.20,
            SaturationBoost: 1.42)
    };

    public static void ApplyHighCtrLightingRgba(
        byte[] rgba,
        int width,
        int height,
        ThumbnailEmotion emotion,
        bool isPortrait,
        bool maskBottomRightWatermark = false,
        EmotionPalette? paletteOverride = null)
    {
        if (rgba.Length < width * height * 4 || width <= 1 || height <= 1)
            return;

        var pal = paletteOverride ?? GetEmotionPalette(emotion);
        // Rule-of-Thirds subject focal spotlight center (centered portrait face vs right split hero in 16:9)
        var cx = isPortrait ? 0.50 : 0.66;
        var cy = isPortrait ? 0.46 : 0.44;
        var invW = 1.0 / (width - 1);
        var invH = 1.0 / (height - 1);
        var edgeBand = Math.Max(3, (int)Math.Round(height * 0.006));

        for (var y = 0; y < height; y++)
        {
            var ny = y * invH;
            var rowOffset = y * width * 4;
            var isAccentBorder = y < edgeBand || y >= height - edgeBand;

            for (var x = 0; x < width; x++)
            {
                var nx = x * invW;
                var idx = rowOffset + x * 4;

                if (maskBottomRightWatermark && ny > 0.945 && nx > 0.72)
                {
                    rgba[idx] = (byte)(rgba[idx] * 0.06);
                    rgba[idx + 1] = (byte)(rgba[idx + 1] * 0.06);
                    rgba[idx + 2] = (byte)(rgba[idx + 2] * 0.06);
                    continue;
                }

                // Radial spotlight near subject face vs darkened outer vignette
                var dx = (nx - cx) * (isPortrait ? 1.0 : 1.35);
                var dy = (ny - cy) * (isPortrait ? 1.15 : 1.0);
                var distSq = dx * dx + dy * dy;
                var vignette = Math.Clamp(1.06 - distSq * 0.68, 0.52, 1.08);
                var halo = Math.Exp(-distSq * 6.5) * 0.14;

                // Soft smooth readability gradient strictly inside headline safe bands (top/bottom on 9:16, left panel on 16:9)
                double scrim;
                if (isPortrait)
                {
                    var topScrim = ny < 0.25 ? 0.42 + (ny / 0.25) * 0.58 : 1.0;
                    var bottomScrim = ny > 0.78 ? 1.0 - ((ny - 0.78) / 0.22) * 0.52 : 1.0;
                    scrim = Math.Min(topScrim, bottomScrim);
                }
                else
                {
                    scrim = nx < 0.45 ? 0.30 + (nx / 0.45) * 0.70 : 1.0;
                }

                var gain = vignette * scrim;
                var r = rgba[idx] * gain + pal.GlowR * halo;
                var g = rgba[idx + 1] * gain + pal.GlowG * halo;
                var b = rgba[idx + 2] * gain + pal.GlowB * halo;

                if (isAccentBorder)
                {
                    r = r * 0.28 + pal.GlowR * 0.72;
                    g = g * 0.28 + pal.GlowG * 0.72;
                    b = b * 0.28 + pal.GlowB * 0.72;
                }

                rgba[idx] = (byte)Math.Clamp(r, 0, 255);
                rgba[idx + 1] = (byte)Math.Clamp(g, 0, 255);
                rgba[idx + 2] = (byte)Math.Clamp(b, 0, 255);
            }
        }
    }
}
