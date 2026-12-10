using AnimStudio.Domain.Automation;
using AnimStudio.Infrastructure.Automation;

namespace AnimStudio.Application.Tests.Automation;

public class ClipTemplateSelectionTests
{
    private static AutomationVideoTemplate MakeTemplate(
        string id,
        string name,
        AutomationVideoFormat format,
        AutomationSourceType[] sourceTypes,
        int useCount = 0,
        bool enabled = true,
        DateTime? lastUsedUtc = null) =>
        new()
        {
            Id = id,
            UserId = "u1",
            Name = name,
            Format = format,
            SourceTypes = [.. sourceTypes],
            StorageKey = $"clip-templates/{id}.mp4",
            Enabled = enabled,
            UseCount = useCount,
            LastUsedAtUtc = lastUsedUtc
        };

    [Fact]
    public void SelectTemplatesForPost_picks_exact_category_and_rotates_least_used_first()
    {
        var templates = new[]
        {
            MakeTemplate("t1", "Zodiac", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 4),
            MakeTemplate("t2", "Sun Water", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 1),
            MakeTemplate("t3", "Scroll Diya", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 2),
            MakeTemplate("t4", "History Globe", AutomationVideoFormat.Vertical, [AutomationSourceType.AajKaItihaas], useCount: 0),
            MakeTemplate("t5", "Disabled Panchang", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 0, enabled: false),
            MakeTemplate("t6", "Wide Panchang", AutomationVideoFormat.Wide, [AutomationSourceType.HinduPanchang], useCount: 0),
        };

        var picked = EcosystemAutomationService.SelectTemplatesForPost(
            templates,
            AutomationSourceType.HinduPanchang,
            AutomationVideoFormat.Vertical,
            explicitTemplateIds: null,
            maxClips: 3);

        Assert.Equal(["t2", "t3", "t1"], picked.Select(t => t.Id).ToArray());
    }

    [Fact]
    public void SelectTemplatesForPost_falls_back_to_related_devotional_templates_before_failing()
    {
        var templates = new[]
        {
            MakeTemplate("t_history", "Globe", AutomationVideoFormat.Vertical, [AutomationSourceType.AajKaItihaas]),
            MakeTemplate("t_temple", "Temple Bells", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduFestival, AutomationSourceType.DailyKatha]),
        };

        var picked = EcosystemAutomationService.SelectTemplatesForPost(
            templates,
            AutomationSourceType.DailyRashifal,
            AutomationVideoFormat.Vertical);

        Assert.Single(picked);
        Assert.Equal("t_temple", picked[0].Id);
    }

    [Fact]
    public void SelectTemplatesForPost_respects_explicit_template_ids_in_order()
    {
        var templates = new[]
        {
            MakeTemplate("a", "A", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang]),
            MakeTemplate("b", "B", AutomationVideoFormat.Vertical, [AutomationSourceType.AajKaItihaas]),
        };

        var picked = EcosystemAutomationService.SelectTemplatesForPost(
            templates,
            AutomationSourceType.HinduPanchang,
            AutomationVideoFormat.Vertical,
            explicitTemplateIds: ["b", "a"]);

        Assert.Equal(["b", "a"], picked.Select(t => t.Id).ToArray());
    }

    [Fact]
    public void ResolvePlannedClipTemplatePreview_uses_pinned_panchang_default_or_auto_preview()
    {
        var templates = new[]
        {
            MakeTemplate("t_zodiac", "Sacred Zodiac Wheel (9:16)", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 5),
            MakeTemplate("t_surya", "Dawn Surya Arghya (9:16)", AutomationVideoFormat.Vertical, [AutomationSourceType.HinduPanchang], useCount: 1),
        };

        var (pinnedIds, pinnedLabel) = EcosystemAutomationService.ResolvePlannedClipTemplatePreview(
            templates,
            AutomationSourceType.HinduPanchang,
            AutomationVideoFormat.Vertical,
            defaultPanchangTemplateId: "t_zodiac");

        Assert.Equal(["t_zodiac"], pinnedIds);
        Assert.Equal("Sacred Zodiac Wheel", pinnedLabel);

        var (autoIds, autoLabel) = EcosystemAutomationService.ResolvePlannedClipTemplatePreview(
            templates,
            AutomationSourceType.HinduPanchang,
            AutomationVideoFormat.Vertical,
            defaultPanchangTemplateId: null);

        Assert.Empty(autoIds);
        Assert.NotNull(autoLabel);
        Assert.StartsWith("Auto:", autoLabel);
        Assert.Contains("Dawn Surya Arghya", autoLabel);
    }

    [Fact]
    public void ProceduralThumbnailStyler_resolves_weekday_auto_styles_and_explicit_overrides()
    {
        // 2026-12-07 is Monday -> MidnightGold, 2026-12-08 is Tuesday -> RoyalMaroon,
        // 2026-12-09 is Wednesday -> EmeraldVedic, 2026-12-10 is Thursday -> SaffronTemple,
        // 2026-12-11 is Friday -> SunriseAuspicious
        Assert.Equal("MidnightGold", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("Auto", "2026-12-07", "HinduPanchang"));
        Assert.Equal("RoyalMaroon", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("Auto", "2026-12-08", "HinduPanchang"));
        Assert.Equal("EmeraldVedic", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("Auto", "2026-12-09", "HinduPanchang"));
        Assert.Equal("SaffronTemple", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("Auto", "2026-12-10", "HinduPanchang"));
        Assert.Equal("SunriseAuspicious", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("Auto", "2026-12-11", "HinduPanchang"));
        Assert.Equal("RoyalMaroon", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.ResolveEffectiveTemplateStyle("RoyalMaroon", "2026-12-11", "HinduPanchang"));
        Assert.Equal("Auto", AnimStudio.Infrastructure.Rendering.ProceduralThumbnailStyler.NormalizeTemplateStyle("UnknownStyleName"));
    }
}
