using System.Text.Json;
using System.Text.Json.Serialization;

namespace AnimStudio.Godot3D;

public sealed class AnimStudioRenderJob
{
    public int Width { get; set; } = 720;
    public int Height { get; set; } = 1280;
    public int Fps { get; set; } = 24;
    public int DurationSeconds { get; set; } = 15;
    public int TotalFrames { get; set; } = 360;
    public int StartFrame { get; set; }
    public int EndFrame { get; set; } = 360;
    public int Seed { get; set; } = 42;
    public string Theme { get; set; } = "Auto";
    public string VfxStyle { get; set; } = "Auto";
    public bool EnableDynamicCamera { get; set; } = true;
    public bool IsSeamlessLoop { get; set; }
    public bool IsComedyMode { get; set; }
    public int UniqueVariant { get; set; }
    public string? TopCategoryLabel { get; set; }
    public string? FooterLabel { get; set; }
    public bool ShowWatermark { get; set; } = true;
    public string? Title { get; set; }
    public JobPalette Palette { get; set; } = new();
    public bool HasCharacters { get; set; }
    public JobCharacter? LeftCharacter { get; set; }
    public JobCharacter? RightCharacter { get; set; }
    public List<JobCharacter>? SupportingCast { get; set; }
    public List<JobTurn>? Turns { get; set; }
    public List<JobMemeCue>? MemeCues { get; set; }
    public List<JobSceneRun>? SceneRuns { get; set; }
    public float[]? SpeechEnvelope { get; set; }
    public int BackdropCount { get; set; }

    /// <summary>Per backdrop, a 360° picture's file to wrap round the scene as the sky, or null for a flat photo.</summary>
    public List<string?>? PanoramaPaths { get; set; }
    public JobStageLayout? StageLayout { get; set; }

    /// <summary>Props from the project's 3D Kit, referenced by id from turns' SpeakerProp/ListenerProp.</summary>
    public List<JobKitProp>? KitProps { get; set; }

    /// <summary>Imported set models from the 3D Kit, used in place of the built-in set for matching scenes.</summary>
    public List<JobKitSet>? KitSets { get; set; }

    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };
}

public sealed class JobPalette
{
    public string PrimaryHex { get; set; } = "#EA580C";
    public string SecondaryHex { get; set; } = "#F59E0B";
    public string SpeakerAHex { get; set; } = "#38BDF8";
    public string SpeakerBHex { get; set; } = "#FB923C";
    public string TopBackdropHex { get; set; } = "#1A1230";
    public string MidBackdropHex { get; set; } = "#281845";
    public string BotBackdropHex { get; set; } = "#0D0B18";
    public string? HeaderBadgeText { get; set; }
}

public sealed class JobCharacter
{
    public string Slot { get; set; } = "Left";
    public string Name { get; set; } = "Speaker";
    public string Role { get; set; } = "ComicBobble";
    public string? RobeHex { get; set; }
    public bool? HasGlasses { get; set; }
    public string? VoiceId { get; set; }

    /// <summary>Free-text look from the script's [CAST] line, e.g. "giant, big belly, green dhoti".</summary>
    public string? Look { get; set; }

    /// <summary>Absolute path of an imported .glb that replaces the procedural body (from the 3D Kit).</summary>
    public string? ModelPath { get; set; }

    /// <summary>Colour overrides from the 3D Kit (picked by hand or read from reference pictures).</summary>
    public string? HairHex { get; set; }
    public string? LowerHex { get; set; }
    public string? ShoeHex { get; set; }
    public string? SkinHex { get; set; }

    /// <summary>From the look: "none", "crown", "helmet" or "turban"; null keeps the role's own headwear.</summary>
    public string? Headwear { get; set; }
    /// <summary>From the look: a cape in this colour.</summary>
    public string? CapeHex { get; set; }
    /// <summary>From the look: a scarf or gamchha in this colour.</summary>
    public string? SashHex { get; set; }
    /// <summary>From the look: the prop held whenever a line names none (hammer, sword, spear, staff, axe, diya...).</summary>
    public string? Carry { get; set; }
    /// <summary>From the look: a scar on the cheek.</summary>
    public bool? Scar { get; set; }
    /// <summary>From the look: a breastplate and shoulder guards.</summary>
    public bool? Armour { get; set; }
}

public sealed class JobKitProp
{
    /// <summary>The id turns use, e.g. "kit:golden-lota".</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>A built-in prop to build when there is no model (or the model fails to load).</summary>
    public string? BaseProp { get; set; }
    public string? ColorHex { get; set; }
    public double Scale { get; set; } = 1.0;
    public string? ModelPath { get; set; }

    /// <summary>Size of an imported model along its longest side, metres.</summary>
    public double SizeMeters { get; set; } = 0.25;

    /// <summary>Hand, Level, Plate, Hang or Upright; null uses the base prop's grip (or Hand).</summary>
    public string? Grip { get; set; }
}

public sealed class JobKitSet
{
    public string Name { get; set; } = string.Empty;

    /// <summary>Scene settings (e.g. "Kitchen") this set is used for; empty means every scene.</summary>
    public List<string>? Settings { get; set; }
    public string? ModelPath { get; set; }
    public double Scale { get; set; } = 1.0;
}

public sealed class JobTurn
{
    public int Index { get; set; }
    public double StartSeconds { get; set; }
    public double EndSeconds { get; set; }
    public string Slot { get; set; } = "Left";
    public string SpeakerName { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public bool IsTitleHook { get; set; }
    public string? SpeakerRole { get; set; }
    public string? SceneBackdropCue { get; set; }
    public string? Emotion { get; set; }
    public string? Action { get; set; }
    public string? ListenerAction { get; set; }
    public string? CameraShot { get; set; }
    public string? StageTarget { get; set; }
    public string? SpeakerProp { get; set; }
    public string? ListenerProp { get; set; }
    public string? SpeakerGlasses { get; set; }
    public string? ListenerGlasses { get; set; }
    public string? ListenerEmotion { get; set; }
    public string? SfxCue { get; set; }
}

public sealed class JobMemeCue
{
    public int AfterTurnIndex { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Caption { get; set; }
    public double Seconds { get; set; }
    public double StartSeconds { get; set; }
}

public sealed class JobSceneRun
{
    public double StartSeconds { get; set; }
    public double EndSeconds { get; set; }
    public string? Setting { get; set; }
    public string? TimeOfDay { get; set; }
    public int SceneIndex { get; set; }
    public List<string>? ActiveCharacters { get; set; }
    public Dictionary<string, double>? CharacterEntryAt { get; set; }
}

public sealed class JobStageLayout
{
    public JobPlacement? Left { get; set; }
    public JobPlacement? Right { get; set; }
    /// <summary>The backend's <c>TemplateBackdropMotion</c> name (Still, GentleZoom, SlowPan, OrbitRound, ...).</summary>
    public string? TemplateMotion { get; set; }
    public bool TemplateBackdrop { get; set; }
    public bool DevotionalReelFrame { get; set; }
}

public sealed class JobPlacement
{
    public double X { get; set; }
    public double Y { get; set; }
    public double Scale { get; set; } = 1.0;
}
