using AnimStudio.Domain.Rendering;

namespace AnimStudio.Domain.Characters;

public sealed class CharacterAppearance
{
    public int? Age { get; set; }
    public string? Gender { get; set; }
    public string? Hair { get; set; }
    public string? Clothes { get; set; }
    public string? AdditionalDetails { get; set; }
}

/// <summary>
/// Sprite set for one character. Two images are enough for the mouth-flap talking
/// effect; a character with only a closed-mouth sprite still renders, just without
/// the flap.
/// </summary>
public sealed class CharacterSprites
{
    public string? ClosedMouthAssetId { get; set; }
    public string? OpenMouthAssetId { get; set; }

    /// <summary>
    /// The same character made bare (no glasses, hat, jewellery, tie or clothes; same face, hair and size), for the
    /// plain body the wardrobe dresses. Kept apart: the original pictures are never changed.
    /// </summary>
    public string? BareClosedMouthAssetId { get; set; }
    public string? BareOpenMouthAssetId { get; set; }

    public bool CanFlap => !string.IsNullOrEmpty(ClosedMouthAssetId)
                           && !string.IsNullOrEmpty(OpenMouthAssetId);
}

/// <summary>
/// The character as a layered 2D puppet (as in cut-out animation tools): separate transparent
/// pictures for the head, torso, upper and lower arms (with hands) and upper and lower legs (with
/// feet), each turning rigidly about its joint, so a hand can move without warping the clothes
/// beside it. One set per view: the front and a three-quarter view, so characters can turn
/// towards each other.
/// </summary>
public sealed class CharacterPuppet
{
    public List<PuppetView> Views { get; set; } = [];
}

public sealed class PuppetView
{
    /// <summary>"front", "left" (three-quarter, facing the picture's left) or "right".</summary>
    public string View { get; set; } = "front";

    /// <summary>The whole-body picture of this view the parts were cut from.</summary>
    public string? SourceAssetId { get; set; }

    /// <summary>The pixel space the joints and parts are placed in (the source picture's size).</summary>
    public int Width { get; set; }
    public int Height { get; set; }

    /// <summary>The joints (shoulders, elbows, wrists, hips, knees, ankles, head), each a part's pivot.</summary>
    public List<PuppetJoint> Joints { get; set; } = [];
    public List<PuppetPart> Parts { get; set; } = [];
    public DateTime UpdatedAt { get; set; }
}

public sealed class PuppetJoint
{
    public string Name { get; set; } = string.Empty;
    public double X { get; set; }
    public double Y { get; set; }
}

public sealed class PuppetPart
{
    /// <summary>The bone it moves with: torso, head, lUA, lFA, rUA, rFA, lTh, lSh, rTh, rSh.</summary>
    public string Id { get; set; } = string.Empty;
    public string AssetId { get; set; } = string.Empty;

    /// <summary>The head cut from the open-mouth picture, for talking.</summary>
    public string? OpenAssetId { get; set; }

    /// <summary>Where the part's picture sits in the view's pixel space.</summary>
    public double X { get; set; }
    public double Y { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
}

public sealed class CharacterStaging
{
    public Anchor Anchor { get; set; } = Anchor.BottomCenter;

    /// <summary>Sprite height as a fraction of canvas height, so staging is resolution-independent.</summary>
    public double HeightFraction { get; set; } = 0.70;
    public double OffsetXFraction { get; set; }
    public double OffsetYFraction { get; set; }
    public bool FlipHorizontal { get; set; }
    public int ZOrder { get; set; }
}

/// <summary>
/// How a performer's own voice is transformed to speak as this character. The browser
/// applies it live while recording (pitch shift, tone, grit, ring modulation, space), so
/// every number here is a plain effect amount rather than a provider-specific voice id.
/// </summary>
/// <summary>One wardrobe item worn: drawn by the browser from its id, in this colour, size and nudge.</summary>
public sealed class OutfitPiece
{
    public string ItemId { get; set; } = string.Empty;
    public string Colour { get; set; } = "#000000";
    public double Scale { get; set; } = 1;
    public double Dx { get; set; }
    public double Dy { get; set; }
}

public sealed class CharacterVoice
{
    public const double MaxPitchSemitones = 12;
    public const double MaxSizeSemitones = 6;
    public const double MaxToneDecibels = 12;
    public const double MinRobotHertz = 20;
    public const double MaxRobotHertz = 400;

    /// <summary>The preset it started from, for the picker; "custom" once edited by hand.</summary>
    public string? Preset { get; set; }

    /// <summary>-12 (an octave down) to +12 (an octave up).</summary>
    public double PitchSemitones { get; set; }

    /// <summary>
    /// -6 to +6: the size of the body the voice comes from (its formants), independent of
    /// pitch. Negative sounds bigger and older, positive smaller and younger. Moving this
    /// with pitch is what makes a changed voice sound like another person rather than an
    /// effect; it is applied by the studio render, not the live preview.
    /// </summary>
    public double SizeSemitones { get; set; }

    /// <summary>Low-shelf boost or cut, dB.</summary>
    public double BassDecibels { get; set; }

    /// <summary>High-shelf boost or cut, dB.</summary>
    public double TrebleDecibels { get; set; }

    /// <summary>0-1: gravel and growl from soft saturation.</summary>
    public double Drive { get; set; }

    /// <summary>0-1: how much ring modulation (the metallic robot sound).</summary>
    public double Robot { get; set; }

    public double RobotHertz { get; set; } = 60;

    /// <summary>A narrow walkie-talkie band.</summary>
    public bool Radio { get; set; }

    /// <summary>0-1: a slapback echo.</summary>
    public double Echo { get; set; }

    /// <summary>0-1: a large hall, for divine or distant voices.</summary>
    public double Reverb { get; set; }

    /// <summary>
    /// A project audio (or video) file with a real person's voice, for AI voice conversion:
    /// the studio render turns the performance into that person's voice, keeping its timing
    /// and acting. Pitch and size then come from the sample; the other effects still apply.
    /// </summary>
    public string? AiSampleAssetId { get; set; }

    /// <summary>
    /// The project owner confirmed the person in the sample agreed to their voice being
    /// used. Required with a sample: a voice is never converted to someone's without it.
    /// </summary>
    public bool AiSampleConsent { get; set; }
}

public sealed class Character
{
    public string Id { get; set; } = string.Empty;
    public string ProjectId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    /// <summary>
    /// Alternate names this character answers to when casting transcript speakers
    /// (nicknames, full names, transliterations).
    /// </summary>
    public List<string> Aliases { get; set; } = [];

    public CharacterAppearance Appearance { get; set; } = new();
    public CharacterSprites Sprites { get; set; } = new();
    public CharacterStaging Staging { get; set; } = new();

    /// <summary>Layered parts for puppet animation; null until they are made in the Creative Vault.</summary>
    public CharacterPuppet? Puppet { get; set; }

    /// <summary>What the character wears from the 2D wardrobe (glasses, hats, shoes, things held), drawn over its parts.</summary>
    public List<OutfitPiece> Outfit { get; set; } = [];

    /// <summary>
    /// Drawn with a plain body (their own head on a body drawn in code) instead of their picture's body, so the
    /// wardrobe dresses them: a picture made elsewhere already wears clothes, and wardrobe clothes over those never sit
    /// right. The plain body's joints are known exactly, so every piece fits in any pose.
    /// </summary>
    public bool PlainBody { get; set; }

    /// <summary>A spriteless character used for unattributed lines; renders as subtitles only.</summary>
    public bool IsNarrator { get; set; }
    public bool IsAutoCreated { get; set; }

    public string? SubtitleColorHex { get; set; }

    /// <summary>Null: the performer's own, unchanged voice.</summary>
    public CharacterVoice? Voice { get; set; }

    /// <summary>Who the character is and how they behave, speak and look; null until it is filled in.</summary>
    public CharacterDesign? Design { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// The character's design sheet: what a story, a picture prompt and the animation need to keep them the same
/// character every time. Every field is optional; the lists hold short phrases, not prose.
/// </summary>
public sealed class CharacterDesign
{
    /// <summary>A sentence or two: temperament, values, how they treat others.</summary>
    public string? Personality { get; set; }

    /// <summary>How they move on stage, one of <c>CharacterDesignRules.MovementStyles</c>.</summary>
    public string? MovementStyle { get; set; }

    /// <summary>How they talk: pace, warmth, words they favour.</summary>
    public string? SpeakingStyle { get; set; }

    /// <summary>Their colours, #rrggbb, most important first.</summary>
    public List<string> Palette { get; set; } = [];

    /// <summary>What they carry or are always seen with.</summary>
    public List<string> Props { get; set; } = [];

    /// <summary>Lines they are known for.</summary>
    public List<string> Catchphrases { get; set; } = [];

    /// <summary>The speech engine voice they speak in, in every story: one voice, so they always sound the same.</summary>
    public CharacterSpeechVoice? SpeechVoice { get; set; }

    /// <summary>
    /// The deity or figure of the scriptures this character is (an id of <c>DeityCanon</c>), so pictures and checks
    /// use their established attributes; null for an everyday character.
    /// </summary>
    public string? CanonId { get; set; }

    /// <summary>Mood and personality dials (cheerful, temper, energy, warmth, confidence), 0-100 with 50 the middle.</summary>
    public Dictionary<string, int> Traits { get; set; } = [];
}

/// <summary>A speech engine's own voice: the engine family that speaks it and its name there.</summary>
public sealed class CharacterSpeechVoice
{
    /// <summary><c>gemini</c>, <c>openai</c> or <c>kokoro</c>.</summary>
    public string Family { get; set; } = string.Empty;
    public string VoiceId { get; set; } = string.Empty;
}

