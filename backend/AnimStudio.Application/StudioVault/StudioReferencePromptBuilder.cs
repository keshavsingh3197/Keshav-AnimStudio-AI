using System.Text;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.StudioVault;

/// <summary>
/// Builds curated Character, Background and Effect prompts for BOTH in-app AI generation
/// and copy-paste workflows into external tools (Gemini, ChatGPT, Midjourney, Google Flow).
/// Reuses <see cref="AutomationBackgroundPromptBuilder"/> for setting templates so sets stay consistent.
/// </summary>
public static class StudioReferencePromptBuilder
{
    public const string DefaultCharacterNegativePrompt =
        "text, watermark, signature, frame, border, multiple heads, extra limbs, distorted eyes, " +
        "cropped face, blurry, low resolution, ugly plastic skin, heavy shadow hiding eyes, open gaping mouth, speech bubble";

    public static readonly IReadOnlyList<VaultCharacterPreset> CharacterPresets =
    [
        new("shiv", "Lord Shiva (Mahadev)", "Mythology & Granth", "Mahadev",
            "Shiv, Shiva, Shankar, Bholenath, Neelkanth, Rudra",
            "Serene luminous cosmic yogi, sacred ash (vibhuti) three-line tripundra on forehead, third eye mark, crescent moon in matted jata hair",
            "Flowing dark matted jata hair adorned with crescent moon and sacred Ganga stream glow",
            "Tiger-skin angavastra drape, Rudraksha bead necklace and armlets, trishul held beside shoulder",
            "Divine blue-tinted throat (Neelkanth), calm compassionate eyes, golden ethereal halo behind head",
            "NarratorCalmMale", "#7DD3FC"),

        new("krishna", "Shri Krishna", "Mythology & Granth", "Shri Krishna",
            "Krishna, Kanha, Govind, Madhav, Keshav, Vasudev",
            "Radiant divine flute player with dark clouds-blue complexion (Shyama varna), warm wise gentle smile",
            "Lush dark wavy locks crowned with golden mukut and vibrant iridescent peacock feather (Morpankh)",
            "Rich golden yellow silk pitambara dhoti-shawl, Kaustubha gem garland, pearl necklaces and flute",
            "Tilak on forehead, lotus-shaped radiant eyes, divine golden radiance",
            "StorytellerWarm", "#FDE047"),

        new("ram", "Shri Ram", "Mythology & Granth", "Shri Ram",
            "Ram, Rama, Raghav, Maryada Purushottam, Ramchandra",
            "Noble royal prince warrior with calm dignified features and golden saffron aura",
            "Royal topknot crown adorned with ornate gold mukut",
            "Saffron silk royal robes with gold zari border, golden bow Kodanda slung diagonally on back",
            "Sacred upright vaishnav tilak on forehead, poised compassionate gaze",
            "EpicDeepMale", "#FDBA74"),

        new("hanuman", "Bhakt Hanuman", "Mythology & Granth", "Hanuman",
            "Hanuman, Bajrangbali, Pavanputra, Anjaneya, Maruti",
            "Powerful devoted vanara hero with noble radiant countenance, humble bhakti eyes, muscular stature",
            "Golden royal mukut crown and glowing orange-saffron aura behind head",
            "Saffron silk dhoti, sacred gold janeu thread, heavy carved golden Gada mace",
            "Sacred vermilion sindoor mark, glowing bhakti energy",
            "HeavyBassMale", "#FB923C"),

        new("durga", "Maa Durga", "Mythology & Granth", "Maa Durga",
            "Durga, Maa Durga, Devi, Bhavani, Parvati, Shakti",
            "Radiant majestic Divine Mother with serene yet fearless golden face and crimson bindi",
            "Long cascading black hair under an ornate gold temple crown with halo",
            "Crimson embroidered Banarasi silk saree with heavy gold temple jewelry and floral garland",
            "Luminous calm gaze, warm golden temple rim lighting",
            "DevotionalWarmFemale", "#F472B6"),

        new("narad", "Devarshi Narad / Rishi", "Mythology & Granth", "Devarshi Narad",
            "Narad, Rishi, Muni, Vyas, Guru, Sage, Sutradhar",
            "Wise wandering Vedic sage with expressive brow, gentle twinkle in eye, white sandalwood tilak",
            "Grey-streaked or dark knotted rishi shikha topknot hair",
            "Pure saffron silk kurta/angavastra, rudraksha beads, traditional veena resting on shoulder",
            "Photorealistic Vedic sage portrait with warm hermitage light",
            "WiseElderMale", "#FCD34D"),

        new("pappu", "Pappu Bhaiya (Comedy Lead)", "Comedy / MJO", "Pappu Bhaiya",
            "Pappu, Bhaiya, Boy, Hero, Chintu",
            "Hilarious expressive North Indian neighborhood guy with oversized round eyes, mischievous smirk, raised eyebrow",
            "Messy side-parted spiky dark hair with one stray lock",
            "Loud mustard-check half-sleeve shirt over white banian collar and bright orange gamcha towel",
            "Expressive cartoon-3D comedy facial proportions, sharp Blender/MJO-inspired comic charisma",
            "FunnyHyperMale", "#38BDF8"),

        new("bablu", "Bablu Yaar (Comedy Sidekick)", "Comedy / MJO", "Bablu Yaar",
            "Bablu, Yaar, Friend, Sharma, Raju",
            "Animated panicky best friend with crooked glasses, wide expressive eyes and dramatic jaw look",
            "Neat oiled hair parted in the middle with thick curved mustache",
            "Crisp mint-green retro polo shirt tucked high with wristwatch and pocket pen",
            "High-expressiveness Blender 3D / Pixar comedy styling, clean vibrant studio rim light",
            "BrightYoungMale", "#A7F3D0"),

        new("pandit", "Chacha / Pandit / Judge", "Comedy / Drama", "Chacha Ji",
            "Chacha, Pandit, Judge, Dada, Lala, Inspector",
            "Grumpy yet hilarious elder neighborhood uncle or strict judge with bushy white eyebrows and walrus mustache",
            "Balding top with fluffy white side hair and brass spectacles perched on nose",
            "White crisp kurta-waistcoat with saffron pocket square or classic black advocate coat",
            "Dramatic high-contrast studio lighting, expressive eyebrow crease",
            "WiseElderMale", "#E2E8F0")
    ];

    public static readonly IReadOnlyList<VaultBackgroundPreset> BackgroundPresets = BuildBackgroundPresets();

    /// <summary>Flat 2D cartoon, whole body on white: the look of a Video → Cartoon cast member.</summary>
    public const string Cartoon2DStyle = "cartoon-2d";

    public static VaultPromptPackage BuildCharacterPrompt(VaultCharacterPromptRequest req)
    {
        var preset = !string.IsNullOrWhiteSpace(req.PresetId)
            ? CharacterPresets.FirstOrDefault(p => string.Equals(p.Id, req.PresetId, StringComparison.OrdinalIgnoreCase))
            : null;

        var name = string.IsNullOrWhiteSpace(req.Name) ? (preset?.DefaultName ?? "Story Character") : req.Name.Trim();
        var gender = FirstNonEmpty(req.Gender, InferGender(preset, name));
        var hair = FirstNonEmpty(req.Hair, preset?.Hair, "natural well-styled hair");
        var clothes = FirstNonEmpty(req.Clothes, preset?.Clothes, "authentic culturally detailed costume");
        var details = FirstNonEmpty(req.AdditionalDetails, preset?.Description, preset?.AdditionalDetails, "expressive charismatic facial features");

        var style = (req.Style ?? "photorealistic-sacred").Trim().ToLowerInvariant();
        // A 2D cartoon cast member is drawn whole, head to shoes, so Video → Cartoon can stand them where a person stands.
        var fullBody = style == Cartoon2DStyle;
        var (width, height, ratio) = (fullBody && string.IsNullOrWhiteSpace(req.AspectRatio) ? "9:16" : req.AspectRatio ?? "1:1").Trim() switch
        {
            "9:16" => (768, 1344, "9:16"),
            "16:9" => (1344, 768, "16:9"),
            "3:4" => (896, 1152, "3:4"),
            _ => (1024, 1024, "1:1")
        };

        var styleClause = style switch
        {
            Cartoon2DStyle =>
                "clean flat 2D vector cartoon in the look of Indian TV kids' animation, bold dark outlines, flat cel colours with one soft shade, big round head about one third of total height, huge expressive eyes with white highlights, simple readable shapes",
            "cinematic-realistic" =>
                "ultra-photorealistic 85mm cinema portrait, real human skin pores and natural fabric textures, golden softbox key light, hyper-realistic Indian cinema look, IMAX clarity",
            "comedy-3d-mjo" =>
                "stylized Blender 3D / Pixar comedy character render inspired by Make Joke Of expressive Indian comedy aesthetic, crisp clean skin shading, oversized expressive eyes and eyebrows, vibrant rim lighting",
            "devotional-cutout" =>
                "classical Indian sacred digital painting, Raja Ravi Varma and cinema poster realism blend, jewel-toned silk details, soft divine halo, crisp clean character edge",
            _ =>
                "photorealistic Indian mythological and Granth epic cinema art, ultra-detailed realistic face, ornate silk and brass craftsmanship, warm volumetric temple glow, museum-grade finish"
        };

        var ageClause = req.Age is > 0 ? $"age around {req.Age}, " : string.Empty;
        var backdropClause = req.TransparentBackdrop || fullBody
            ? "isolated cleanly on a solid pure white (#FFFFFF) seamless studio background with crisp anti-aliased silhouette edges and NO shadows on the wall (easy PNG cutout)."
            : "framed cleanly against a soft bokeh atmospheric backdrop matching their world.";

        var promptSb = new StringBuilder();
        promptSb.Append(fullBody
            ? $"Single full-body 2D cartoon character {name} ({gender}, {ageClause}"
            : $"Single character front-facing upper-body portrait of {name} ({gender}, {ageClause}");
        promptSb.Append($"style: {styleClause}). ");
        promptSb.Append($"Facial identity & look: {details.TrimEnd('.')}. ");
        promptSb.Append($"Hair / Crown: {hair.TrimEnd('.')}. ");
        promptSb.Append(req.Bare
            // Made to be dressed in the wardrobe: nothing worn that the wardrobe's clothes would have to cover.
            ? "Costume & Props: only a plain light-grey sleeveless vest and plain light-grey knee-length shorts, bare arms and bare feet; NO glasses, NO hat, NO jewellery, NO tie, NO bag, nothing held. "
            : $"Costume & Props: {clothes.TrimEnd('.')}. ");
        // Only when the person named the deity: a modern character called Ram is not given a bow.
        if (DeityCanon.Get(req.CanonId) is { } deity && DeityCanon.MustShow(deity) is { Count: > 0 } marks)
            promptSb.Append($"Sacred iconography of {deity.Name}, keep every one: {string.Join("; ", marks.Select(m => m.TrimEnd('.')))}. ");
        promptSb.Append(fullBody
            ? $"Framing: standing straight and facing the camera, arms relaxed at the sides, the whole body from the top of the head to the {(req.Bare ? "bare feet" : "shoes")} visible with a little space above and below, centred, "
            : "Framing: centered chest-up portrait looking directly toward camera at eye level, well-lit even front lighting on face, ");
        promptSb.Append("MOUTH GENTLY CLOSED in calm neutral expression so open-mouth lip-sync variants align pixel-for-pixel later. ");
        promptSb.Append(backdropClause).Append(' ');
        promptSb.Append("Do NOT include text, names, watermarks, split panels or extra people.");

        var openMouthPrompt =
            "Keep the EXACT same camera framing, face, eyes, hair/crown, lighting, clothes and studio background as this character image, " +
            "and ONLY naturally open the character's mouth cleanly mid-speech showing gentle upper teeth and tongue inside the lips. Do not shift head pose or background.";

        var guide =
            "External AI Workflow (Gemini / ChatGPT / Midjourney / Google Flow):\n" +
            "1. Copy Prompt above and paste into ChatGPT / Gemini / Flow Image generator (select aspect ratio " + ratio + ").\n" +
            "2. Optional: attach the output PNG/JPG here via Upload or Ctrl+V into 'Closed Mouth (Main Portrait)'.\n" +
            "3. Then either click 'AI Make Open Mouth' right inside Creative Vault, or send that image back to your AI chat with the Open-Mouth Prompt below and paste the result into 'Open Mouth (Talking)'.";

        return new VaultPromptPackage(
            promptSb.ToString(),
            DefaultCharacterNegativePrompt,
            openMouthPrompt,
            ratio,
            width,
            height,
            guide);
    }

    public static VaultBackgroundPromptResult BuildBackgroundPrompt(VaultBackgroundPromptRequest req)
    {
        var setting = Enum.TryParse<SceneSetting>(req.Setting, true, out var s) && s != SceneSetting.Auto
            ? s
            : SceneSetting.Temple;
        var time = Enum.TryParse<SceneTimeOfDay>(req.TimeOfDay, true, out var t) && t != SceneTimeOfDay.Auto
            ? t
            : SceneTimeOfDay.Dawn;
        var format = Enum.TryParse<AutomationVideoFormat>(req.Format, true, out var f)
            ? f
            : AutomationVideoFormat.Vertical;
        var sourceType = (req.MoodTone ?? "").Trim().ToLowerInvariant() switch
        {
            "comedy" => AutomationSourceType.FunnyComedy,
            "devotional" or "bhakti" => AutomationSourceType.DevotionalPrarthana,
            "history" => AutomationSourceType.AajKaItihaas,
            "cosmos" or "modern" => AutomationSourceType.EcosystemSpotlight,
            _ => AutomationSourceType.DailyKatha
        };

        var subjectText = string.IsNullOrWhiteSpace(req.Subject)
            ? AutomationBackgroundPromptBuilder.SubjectFor(setting)
            : $"{req.Subject.Trim()} ({AutomationBackgroundPromptBuilder.SubjectFor(setting)})";

        var dummyPost = new AutomationPost
        {
            Id = "vault_preview",
            RuleId = "vault_preview",
            SourceType = sourceType,
            Format = format,
            Title = req.Subject ?? setting.ToString(),
            SourceTitle = setting.ToString()
        };
        var dummyStage = new AutomationStageSettings
        {
            LocationPrompt = $"{subjectText}, lighting {time}"
        };

        var built = AutomationBackgroundPromptBuilder.Build(dummyPost, dummyStage);
        var (engineW, engineH) = AutomationBackgroundPromptBuilder.EngineSize(format);

        var guide =
            $"Copy Prompt into Gemini / ChatGPT / Midjourney / Flow ({built.AspectRatio}, {built.Width}x{built.Height}), " +
            "or click 'Generate Background in AnimStudio' above to save straight into your Shared Backgrounds Vault.";

        return new VaultBackgroundPromptResult(
            built.Prompt,
            built.NegativePrompt,
            built.AspectRatio,
            engineW,
            engineH,
            guide);
    }

    private static IReadOnlyList<VaultBackgroundPreset> BuildBackgroundPresets()
    {
        var list = new List<VaultBackgroundPreset>();
        var mappings = new (SceneSetting Setting, string Label, string Category, string Time)[]
        {
            (SceneSetting.Temple, "Ancient Stone Temple Courtyard", "Devotional & Granth", "Dawn"),
            (SceneSetting.ForestAshram, "Sacred Forest Rishi Ashram", "Devotional & Granth", "Dawn"),
            (SceneSetting.RiverGhat, "Holy River Ghat & Floating Diyas", "Devotional & Granth", "Sunset"),
            (SceneSetting.Himalaya, "Kailash / Himalayan Snow Peaks", "Devotional & Granth", "Dawn"),
            (SceneSetting.PalaceCourt, "Royal Ancient Palace Darbar", "Devotional & Granth", "Day"),
            (SceneSetting.Cosmos, "Cosmic Nebula & Celestial Stage", "Devotional & Granth", "Night"),
            (SceneSetting.Village, "Traditional Indian Village Square", "Daily Life & Folk", "Day"),
            (SceneSetting.Battlefield, "Kurukshetra Epic Battlefield", "Mythology & History", "Sunset"),
            (SceneSetting.Archive, "Antique Granth Manuscript Library", "Knowledge & History", "Sunset"),
            (SceneSetting.NeighborhoodGate, "Sunlit Indian Mohalla Gate (MJO)", "Comedy Sets", "Day"),
            (SceneSetting.DoorwaySet, "Slapstick Comedy Hallway Door", "Comedy Sets", "Day"),
            (SceneSetting.Bedroom, "Indian Middle-Class Bedroom (Charpai)", "Comedy Sets", "Day"),
            (SceneSetting.LivingRoom, "Indian Family Living Room Sofa Set", "Comedy Sets", "Day"),
            (SceneSetting.Kitchen, "Home Kitchen Kadhai & Counter", "Comedy Sets", "Day"),
            (SceneSetting.SweetShop, "Halwai Mithai Sweet Shop Counter", "Comedy Sets", "Day"),
            (SceneSetting.BarberShop, "Neighborhood Barber Salon Mirror", "Comedy Sets", "Day"),
            (SceneSetting.Courtroom, "Indian Courtroom Judge Bench", "Comedy / Drama", "Day"),
            (SceneSetting.DoctorClinic, "Neighborhood Doctor Clinic", "Comedy Sets", "Day"),
            (SceneSetting.Classroom, "Desi School Classroom Chalkboard", "Comedy Sets", "Day"),
            (SceneSetting.ChaiStall, "Evening Street Corner Chai Stall", "Comedy Sets", "Sunset"),
            (SceneSetting.ComedyStage, "Spotlight Stand-Up Comedy Club", "Comedy Sets", "Night"),
            (SceneSetting.QuizStudio, "Television Quiz Studio Arena", "Quiz & Shows", "Night"),
            (SceneSetting.ModernCity, "Indian City Rooftop Skyline", "Modern & Tech", "Night"),
        };
        foreach (var (setting, label, category, defaultTime) in mappings)
        {
            list.Add(new VaultBackgroundPreset(
                setting.ToString(),
                label,
                category,
                AutomationBackgroundPromptBuilder.SubjectFor(setting),
                defaultTime));
        }
        return list;
    }

    private static readonly string[] FemaleNameHints =
        ["maa", "devi", "sita", "radha", "parvati", "mummy", "mother", "dadi", "nani", "didi", "mausi", "chachi", "aunty", "bua"];

    private static string InferGender(VaultCharacterPreset? preset, string name)
    {
        if (preset?.Id == "durga") return "female deity";
        if (FemaleNameHints.Any(h => name.Contains(h, StringComparison.OrdinalIgnoreCase)))
            return "female";
        // The sacred presets are male unless marked; a custom character with no gender given gets none guessed.
        return preset is not null ? "male" : "character";
    }

    private static string FirstNonEmpty(params string?[] candidates) =>
        candidates.FirstOrDefault(s => !string.IsNullOrWhiteSpace(s))?.Trim() ?? string.Empty;
}
