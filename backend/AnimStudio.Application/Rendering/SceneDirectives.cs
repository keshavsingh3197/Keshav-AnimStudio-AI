using System.Text.RegularExpressions;

namespace AnimStudio.Application.Rendering;

/// <summary>Painted 3D environments the procedural stage can place a scene in.</summary>
public enum SceneSetting
{
    Auto = 0,
    Temple = 1,
    ForestAshram = 2,
    RiverGhat = 3,
    Himalaya = 4,
    PalaceCourt = 5,
    Cosmos = 6,
    Village = 7,
    Battlefield = 8,
    Archive = 9,
    ModernCity = 10,
    ChaiStall = 11,
    ComedyStage = 12,
    SkyGauntlet = 13,
    TankArena = 14,
    DoorwaySet = 15,
    Bedroom = 16,
    LivingRoom = 17,
    Kitchen = 18,
    SweetShop = 19,
    BarberShop = 20,
    Courtroom = 21,
    DoctorClinic = 22,
    Classroom = 23,
    QuizStudio = 24,
    NeighborhoodGate = 25,
    Lab = 26,
    Office = 27
}

/// <summary>Light of a scene: shifts sky colours, sun position and particle kind.</summary>
public enum SceneTimeOfDay
{
    Auto = 0,
    Dawn = 1,
    Day = 2,
    Sunset = 3,
    Night = 4
}

/// <summary>One <c>[SCENE]</c> directive: where and when the following lines take place, plus an image prompt.</summary>
/// <param name="Effects">Weather and atmosphere from <c>FX: rain, lightning</c>; null when the scene asks for none.</param>
public sealed record SceneDirective(
    SceneSetting Setting,
    SceneTimeOfDay TimeOfDay,
    string? Mood,
    string? ImagePrompt,
    IReadOnlyList<SceneEffect>? Effects = null);

/// <summary>One <c>[CAST]</c> directive: a named character with an archetype, outfit colour, and optional Gemini voice.</summary>
public sealed record CastDirective(
    string Name,
    CharacterVisualRole Role,
    string? RobeHex,
    string? Look,
    string? VoiceId = null,
    string? HairHex = null,
    string? LowerHex = null,
    string? ShoeHex = null);

/// <summary>The colours a <c>[CAST]</c> look names for each part of the outfit ("grey hoodie, blue jeans, white hair").</summary>
public sealed record LookColours(string? Top, string? Hair, string? Lower, string? Shoes)
{
    public static readonly LookColours None = new(null, null, null, null);
    public bool Any => Top is not null || Hair is not null || Lower is not null || Shoes is not null;
}

/// <summary>One <c>[MEME]</c> directive: a reaction meme overlay or freeze-frame punchline dropped after a comic line.</summary>
public sealed record MemeDirective(string Name, string? Caption, double Seconds = 1.6);

/// <summary>
/// Parses the stage directions a 3D script may carry next to its dialogue lines:
/// <c>[SCENE]: forest ashram | dawn | calm | IMAGE: ...</c>, <c>[CAST]: Dhruv | child | saffron dhoti, gold crown</c>,
/// and <c>[MEME]: shocked_face | अरे बावले!</c>.
/// Directions are never spoken. Every value is matched against fixed allowlists, so pasted text only ever selects
/// one of the built-in settings, roles and colours.
/// </summary>
public static partial class SceneDirectives
{
    public static readonly string[] SceneTags = ["scene", "दृश्य", "setting", "location", "स्थान"];
    public static readonly string[] CastTags = ["cast", "पात्र", "character", "characters"];
    public static readonly string[] MemeTags = ["meme", "मीम", "reaction", "रिएक्शन"];

    /// <summary>Tags of the line that sets the small header badge at the top of the video.</summary>
    public static readonly string[] HeaderTags = ["header", "badge", "हेडर"];

    /// <summary>Header words that mean "show no header badge".</summary>
    private static readonly string[] NoHeaderWords = ["none", "off", "no", "-", "कोई नहीं"];

    /// <summary>Longest header badge kept, in characters.</summary>
    public const int MaxHeaderLength = 60;

    private static readonly (SceneSetting Setting, string[] Tokens)[] SettingTokens =
    [
        (SceneSetting.ForestAshram, ["forest", "ashram", "jungle", "woods", "tapovan", "वन", "जंगल", "आश्रम", "तपोवन", "कुटिया"]),
        (SceneSetting.RiverGhat, ["manikarnika ghat", "manikarnika", "ganga ghat", "dashashwamedh", "river", "ghat", "ganga", "yamuna", "lake", "pond", "sea", "ocean", "shore", "मणिकर्णिका", "गंगा घाट", "काशी घाट", "नदी", "घाट", "गंगा", "यमुना", "सरोवर", "समुद्र", "तट"]),
        (SceneSetting.Himalaya, ["himalaya", "mountain", "kailash", "snow", "peak", "hill", "हिमालय", "पर्वत", "कैलाश", "पहाड़", "शिखर"]),
        (SceneSetting.PalaceCourt, ["vaikuntha court", "vaikuntha palace", "celestial court", "celestial palace", "palace", "court", "darbar", "throne", "fort", "kingdom", "sheesh mahal", "mahal", "sufi", "kathak", "ghazal", "pillar", "threshold", "वैकुंठ दरबार", "वैकुंठ महल", "वैकुंठधाम", "महल", "दरबार", "राजमहल", "सिंहासन", "किला", "राज्य", "शीश महल", "हवेली", "खंभा", "खंभे", "स्तंभ", "चौखट"]),
        (SceneSetting.Cosmos, ["cosmos", "space", "heaven", "swarga", "vaikuntha", "stars", "sky", "galaxy", "brahmand", "स्वर्ग", "वैकुंठ", "ब्रह्मांड", "आकाश", "तारे", "अंतरिक्ष"]),
        (SceneSetting.Village, ["village", "home", "house", "hut", "farm", "field", "courtyard", "गाँव", "गांव", "घर", "खेत", "आँगन", "आंगन"]),
        (SceneSetting.Battlefield, ["battlefield", "battle", "war", "kurukshetra", "army", "rebellion", "revolt", "fight", "युद्ध", "रणभूमि", "कुरुक्षेत्र", "सेना", "विद्रोह", "संग्राम"]),
        (SceneSetting.Archive, ["archive", "library", "museum", "classroom", "school", "study", "manuscript", "scroll", "पुस्तकालय", "संग्रहालय", "कक्षा", "विद्यालय", "पांडुलिपि"]),
        (SceneSetting.SkyGauntlet, ["sky gauntlet", "gauntlet", "obstacle course", "portal", "sky bridge", "catwalk", "clean or dirty", "ब्रिज", "बाधा"]),
        (SceneSetting.TankArena, ["tank arena", "tank battle", "bunker", "panzer", "kv-2", "tank", "टैंक", "बंकर"]),
        (SceneSetting.DoorwaySet, ["doorway", "hallway", "corridor", "peek", "pos ronda", "shed door", "दरवाज़ा", "दरवाजा", "गलियारा"]),
        (SceneSetting.ChaiStall, ["chai", "tapri", "tea stall", "nukkad", "dhaba", "gali", "टपरी", "चाय", "नुक्कड़", "ढाबा"]),
        (SceneSetting.ComedyStage, ["comedy", "funny", "meme", "standup", "stage", "roast", "sketch", "prank", "laugh", "joker", "joke", "कॉमेडी", "हंसी", "मज़ाक", "चुटकुला"]),
        (SceneSetting.ModernCity, ["city", "street", "modern", "tech", "studio", "शहर", "सड़क", "आधुनिक"]),
        (SceneSetting.Lab, ["lab", "laboratory", "science lab", "research", "scientist", "experiment", "robot", "robotics", "reactor", "spaceship", "space station", "control room", "server room", "prototype", "प्रयोगशाला", "लैब", "वैज्ञानिक", "प्रयोग", "रोबोट"]),
        (SceneSetting.Office, ["office", "boardroom", "meeting room", "conference room", "cubicle", "desk job", "appraisal", "दफ्तर", "दफ़्तर", "ऑफिस"]),
        (SceneSetting.Temple, ["kashi vishwanath", "temple sanctum", "cosmos temple", "temple aureole", "vishwanath", "shivling", "temple", "mandir", "shrine", "sanctum", "garbhagriha", "aarti", "puja", "काशी विश्वनाथ", "विश्वनाथ", "शिवलिंग", "मंदिर", "देवालय", "गर्भगृह", "आरती", "पूजा"]),
        (SceneSetting.Bedroom, ["bedroom", "bed", "cot", "charpai", "pillow", "blanket", "sleeping", "snoring", "woke up", "alarm", "बेडरूम", "पलंग", "चारपाई", "बिस्तर", "तकिया", "रजाई", "खर्राटे", "सो रहा", "नींद"]),
        (SceneSetting.LivingRoom, ["living room", "drawing room", "sofa", "couch", "tv room", "hallway", "सोफा", "सोफे", "बैठक", "हॉल", "टीवी", "लिविंग रूम"]),
        (SceneSetting.Kitchen, ["kitchen", "stove", "cooking", "kadhai", "rabdi", "rasoi", "paratha", "भोजन", "रसोई", "किचन", "चूल्हा", "कड़ाही", "कढ़ाई", "रबड़ी", "सब्ज़ी", "नाश्ता"]),
        (SceneSetting.SweetShop, ["sweet shop", "halwai", "mithai", "jalebi", "laddoo", "laddu", "bakery", "sweets", "हलवाई", "मिठाई", "दुकान", "जलेबी", "लड्डू", "दुकानदार"]),
        (SceneSetting.BarberShop, ["barber", "salon", "haircut", "naai", "trimmer", "scissor", "shave", "नाई", "सैलून", "हजामत", "बाल कट", "दाढ़ी", "केंची"]),
        (SceneSetting.Courtroom, ["court", "courtroom", "judge", "vakeel", "lawyer", "witness", "order order", "trial", "कचहरी", "अदालत", "जज", "वकील", "गवाह", "मुकदमा"]),
        (SceneSetting.DoctorClinic, ["clinic", "doctor", "hospital", "vaidya", "patient", "stethoscope", "checkup", "medicine", "डॉक्टर", "अस्पताल", "क्लिनिक", "वैद्य", "मरीज़", "दवाई", "इलाज"]),
        (SceneSetting.Classroom, ["school", "classroom", "teacher", "masterji", "principal", "backbencher", "blackboard", "exam", "स्कूल", "कक्षा", "मास्टरजी", "प्रिंसिपल", "परीक्षा", "क्लास"]),
        (SceneSetting.QuizStudio, ["kbc", "quiz", "hot seat", "crorepati", "contestant", "buzzer", "lifeline", "केबीसी", "करोड़पति", "सवाल", "बज़र"]),
        (SceneSetting.NeighborhoodGate, ["gate", "mohalla", "colony", "padosi", "society", "main gate", "knock", "मोहल्ला", "गेट", "कॉलोनी", "पड़ोसी", "दरवाज़ा खट"])
    ];

    private static readonly (SceneTimeOfDay Time, string[] Tokens)[] TimeTokens =
    [
        (SceneTimeOfDay.Dawn, ["dawn", "sunrise", "morning", "brahma muhurta", "सुबह", "प्रातः", "भोर", "सूर्योदय", "ब्रह्म मुहूर्त"]),
        (SceneTimeOfDay.Sunset, ["sunset", "dusk", "evening", "twilight", "शाम", "संध्या", "सूर्यास्त", "गोधूलि"]),
        (SceneTimeOfDay.Night, ["night", "midnight", "moon", "dark", "रात", "रात्रि", "चाँद", "चांद", "अंधेरा"]),
        (SceneTimeOfDay.Day, ["day", "noon", "afternoon", "daylight", "दिन", "दोपहर"])
    ];

    private static readonly (CharacterVisualRole Role, string[] Tokens)[] RoleTokens =
    [
        (CharacterVisualRole.CartoonTank, ["tank", "panzer", "kv-2", "cannon", "turret", "टैंक", "तोप"]),
        (CharacterVisualRole.BrainrotLog, ["brainrot", "log", "wooden", "sahur", "tung", "club", "लकड़ा", "लाठी"]),
        (CharacterVisualRole.CupDancer, ["cup", "mug", "teacup", "kulhad", "ballerina", "espresso", "कप", "कुल्हड़"]),
        (CharacterVisualRole.ComicBobble, ["bobble", "mjo", "caricature", "prankster", "joker", "comedian", "मसखरा", "कार्टून"]),
        (CharacterVisualRole.ChildDevotee, ["child", "boy", "girl", "kid", "young devotee", "student", "बालक", "बालिका", "बच्चा", "बच्ची", "शिष्य"]),
        (CharacterVisualRole.NobleWoman, ["queen", "mother", "woman", "lady", "princess", "rani", "mata", "रानी", "माता", "माँ", "स्त्री", "राजकुमारी", "देवी"]),
        (CharacterVisualRole.Warrior, ["warrior", "soldier", "general", "fighter", "guard", "revolutionary", "योद्धा", "सैनिक", "सेनापति", "वीर", "क्रांतिकारी"]),
        (CharacterVisualRole.KingCrown, ["king", "emperor", "raja", "prince", "ruler", "राजा", "सम्राट", "राजकुमार", "महाराज"]),
        (CharacterVisualRole.SageRishi, ["sage", "rishi", "guru", "saint", "muni", "monk", "teacher", "elder", "ऋषि", "मुनि", "गुरु", "संत", "आचार्य", "महर्षि"]),
        (CharacterVisualRole.Divine, ["god", "deity", "divine", "lord", "bhagwan", "avatar", "भगवान", "प्रभु", "अवतार", "ईश्वर"]),
        (CharacterVisualRole.Scholar, ["scholar", "historian", "narrator", "commoner", "villager", "merchant", "farmer", "इतिहासकार", "विद्वान", "किसान", "व्यापारी", "ग्रामीण"])
    ];

    private static readonly (string Hex, string[] Tokens)[] ColourTokens =
    [
        ("#D9661A", ["saffron", "orange", "bhagwa", "भगवा", "केसरिया", "नारंगी"]),
        ("#E8E4DA", ["white", "ivory", "सफेद", "श्वेत"]),
        ("#0EA5E9", ["teal", "cyan", "turquoise", "sky blue", "आसमानी"]),
        ("#2F5FC9", ["blue", "indigo", "नीला", "नीले"]),
        ("#EC4899", ["pink", "coral", "magenta", "गुलाबी"]),
        ("#A3243A", ["red", "maroon", "crimson", "लाल", "मैरून"]),
        ("#2F8A57", ["green", "emerald", "lime", "हरा", "हरे"]),
        ("#D9A62B", ["gold", "golden", "yellow", "mustard", "pitambar", "सुनहरा", "पीला", "पीताम्बर"]),
        ("#6B3FA0", ["purple", "violet", "बैंगनी"]),
        ("#7A5230", ["brown", "earthy", "भूरा"]),
        ("#3A3A44", ["black", "dark", "काला"]),
        ("#8A8D93", ["grey", "gray", "silver", "ash", "slate", "charcoal", "स्लेटी", "धूसर", "सलेटी"]),
        ("#22305E", ["navy", "navy blue"]),
        ("#D9C7A3", ["beige", "cream", "off-white", "sand", "tan", "क्रीम"]),
        ("#A8955E", ["khaki", "खाकी"]),
        ("#6B6B2F", ["olive", "army green"]),
        ("#B89AD9", ["lavender", "lilac", "mauve"]),
        ("#F2A58A", ["peach", "salmon"]),
        ("#8FD9B6", ["mint"])
    ];

    private static readonly string[] HairWords =
        ["hair", "haired", "beard", "moustache", "mustache", "bun", "plait", "ponytail", "बाल", "दाढ़ी", "मूंछ", "चोटी"];
    private static readonly string[] LowerWords =
        ["dhoti", "pants", "trousers", "jeans", "pajama", "pyjama", "pajamas", "pyjamas", "skirt", "lehenga", "salwar",
         "shorts", "lungi", "churidar", "leggings", "धोती", "पैंट", "पजामा", "पायजामा", "लहंगा", "सलवार", "लुंगी"];
    private static readonly string[] ShoeWords =
        ["shoes", "shoe", "sandals", "sandal", "chappal", "chappals", "boots", "boot", "slippers", "sneakers", "juttis",
         "jutti", "mojari", "mojaris", "heels", "जूते", "जूता", "चप्पल", "जूती"];
    /// <summary>Accessories: their colour is not the outfit's ("gold crown", "gold border", "red bindi").</summary>
    private static readonly string[] AccessoryWords =
        ["crown", "border", "garland", "mala", "necklace", "jewellery", "jewelry", "tilak", "bindi", "earrings",
         "bangles", "bracelet", "ring", "watch", "glasses", "spectacles", "veena", "flute", "mukut", "मुकुट", "माला",
         "बिंदी", "तिलक", "चूड़ियाँ", "किनारी"];
    private static readonly string[] DarkWords = ["dark", "deep", "गहरा", "गहरे", "गहरी"];
    private static readonly string[] LightWords = ["light", "pale", "pastel", "हल्का", "हल्के", "हल्की"];

    /// <summary>
    /// Reads which colour goes where in a look. Each comma (or "and"/"with") part is one item: a colour next to hair
    /// words colours the hair, next to dhoti/pants words the lower half, next to shoe words the shoes, and anything
    /// else the top; accessories (crown, border, garland) colour nothing. "dark"/"light" before a colour shade it
    /// ("dark blue kurta"). The first colour for each part wins, and with no top named the lower colour dresses it too.
    /// </summary>
    public static LookColours ReadLookColours(string? look)
    {
        if (string.IsNullOrWhiteSpace(look)) return LookColours.None;
        string? top = null, hair = null, lower = null, shoes = null;
        var parts = look.ToLowerInvariant()
            .Replace(" and ", ",", StringComparison.Ordinal)
            .Replace(" with ", ",", StringComparison.Ordinal)
            .Replace(" & ", ",", StringComparison.Ordinal)
            .Replace(" और ", ",", StringComparison.Ordinal)
            .Split([',', ';', '/', '+'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        foreach (var part in parts)
        {
            var hex = ShadedColour(part);
            if (hex is null || HasAnyWord(part, AccessoryWords)) continue;
            if (HasAnyWord(part, HairWords)) hair ??= hex;
            else if (HasAnyWord(part, LowerWords)) lower ??= hex;
            else if (HasAnyWord(part, ShoeWords)) shoes ??= hex;
            else top ??= hex;
        }
        // A dhoti or lungi with no top named is the whole outfit ("saffron dhoti").
        return new LookColours(top ?? lower, hair, lower, shoes);
    }

    /// <summary>The colour a phrase names, darkened or lightened by "dark"/"light" in front of it.</summary>
    private static string? ShadedColour(string phrase)
    {
        var dark = false;
        var light = false;
        var rest = phrase;
        foreach (var word in DarkWords)
        {
            var at = IndexOfWord(rest, word);
            if (at < 0) continue;
            var after = rest[(at + word.Length)..];
            if (MatchColour(after) is null) continue;   // "dark" alone still means black
            dark = true;
            rest = after;
            break;
        }
        if (!dark)
        {
            foreach (var word in LightWords)
            {
                var at = IndexOfWord(rest, word);
                if (at < 0) continue;
                light = true;
                rest = rest[(at + word.Length)..];
                break;
            }
        }
        var hex = MatchColour(rest);
        if (hex is null) return null;
        return dark ? Shade(hex, 0.6) : light ? Tint(hex, 0.45) : hex;
    }

    private static bool HasAnyWord(string text, string[] words) => words.Any(w => IndexOfWord(text, w) >= 0);

    private static string Shade(string hex, double factor) => MapRgb(hex, c => (int)Math.Round(c * factor));

    private static string Tint(string hex, double amount) => MapRgb(hex, c => (int)Math.Round(c + (255 - c) * amount));

    private static string MapRgb(string hex, Func<int, int> map)
    {
        var r = Convert.ToInt32(hex.Substring(1, 2), 16);
        var g = Convert.ToInt32(hex.Substring(3, 2), 16);
        var b = Convert.ToInt32(hex.Substring(5, 2), 16);
        static int Clamp(int v) => Math.Clamp(v, 0, 255);
        return $"#{Clamp(map(r)):X2}{Clamp(map(g)):X2}{Clamp(map(b)):X2}";
    }

    /// <summary>True when the bracket tag names a stage direction rather than a speaker.</summary>
    public static bool IsDirectiveTag(string tag) => IsSceneTag(tag) || IsCastTag(tag);

    public static bool IsHeaderTag(string? tag) =>
        !string.IsNullOrWhiteSpace(tag) && HeaderTags.Any(t => string.Equals(tag.Trim(), t, StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// The script's <c>[HEADER]: text</c> line: null when there is none, "" when it says <c>none</c> (hide the badge),
    /// otherwise the badge text on one line, trimmed to <see cref="MaxHeaderLength"/>. The first header line wins.
    /// </summary>
    public static string? ReadHeader(string? script)
    {
        if (string.IsNullOrWhiteSpace(script)) return null;
        foreach (var raw in script.Split('\n'))
        {
            var line = raw.Trim();
            if (!line.StartsWith('[')) continue;
            var close = line.IndexOf(']');
            if (close < 2 || !IsHeaderTag(line[1..close])) continue;
            var body = line[(close + 1)..].TrimStart().TrimStart(':', '=').Trim();
            body = string.Join(' ', body.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
            if (body.Length == 0 || NoHeaderWords.Any(w => string.Equals(body, w, StringComparison.OrdinalIgnoreCase))) return string.Empty;
            return body.Length > MaxHeaderLength ? body[..MaxHeaderLength].TrimEnd() : body;
        }
        return null;
    }

    public static bool IsMemeTag(string? tag) =>
        !string.IsNullOrWhiteSpace(tag) && MemeTags.Any(t => string.Equals(tag.Trim(), t, StringComparison.OrdinalIgnoreCase));

    public static MemeDirective? ParseMeme(string? body)
    {
        if (string.IsNullOrWhiteSpace(body)) return null;
        var parts = body.Split('|', StringSplitOptions.TrimEntries);
        var rawName = parts.Length > 0 ? parts[0] : string.Empty;
        var caption = parts.Length > 1 && !string.IsNullOrWhiteSpace(parts[1]) ? parts[1] : null;
        var seconds = 1.6;
        if (parts.Length > 2 && double.TryParse(parts[2], System.Globalization.CultureInfo.InvariantCulture, out var parsed))
            seconds = Math.Clamp(parsed, 0.8, 3.0);

        var name = rawName.Trim();
        if (name.Length == 0 && caption is null) return null;
        if (name.Length > 64) name = name[..64].TrimEnd();
        if (caption is { Length: > 100 }) caption = caption[..100].TrimEnd();
        if (caption is null && name.Contains(' ') && name.Any(c => c is >= '\u0900' and <= '\u097F'))
            caption = name;
        return new MemeDirective(name.Length > 0 ? name : "reaction", caption, seconds);
    }

    public static bool IsSceneTag(string tag) =>
        SceneTags.Contains(tag.Trim(), StringComparer.OrdinalIgnoreCase);

    public static bool IsCastTag(string tag) =>
        CastTags.Contains(tag.Trim(), StringComparer.OrdinalIgnoreCase);

    /// <summary><c>setting | time | mood | FX: rain, lightning | IMAGE: prompt</c>; any part may be missing or in any order.</summary>
    public static SceneDirective ParseScene(string body)
    {
        var text = body ?? string.Empty;
        string? imagePrompt = null;
        var imageMatch = ImagePromptRegex().Match(text);
        if (imageMatch.Success)
        {
            imagePrompt = Clip(imageMatch.Groups[1].Value, 400);
            text = text[..imageMatch.Index];
        }

        // FX: is taken out before the place and light are read, so "FX: flood" can't turn a temple into a river ghat.
        IReadOnlyList<SceneEffect>? effects = null;
        var fxMatch = SceneEffectsRegex().Match(text);
        if (fxMatch.Success)
        {
            var parsed = SceneEffectTimeline.Parse(fxMatch.Groups[1].Value);
            effects = parsed.Count > 0 ? parsed : null;
            text = text.Remove(fxMatch.Index, fxMatch.Length);
        }

        var parts = text.Split(['|', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var setting = InferSetting(text);
        var time = InferTime(text);
        string? mood = parts
            .Where(p => MatchSetting(p) == SceneSetting.Auto && MatchTime(p) == SceneTimeOfDay.Auto)
            .Select(p => Clip(p, 60))
            .FirstOrDefault(p => p is { Length: > 0 });
        return new SceneDirective(setting, time, mood, imagePrompt, effects);
    }

    /// <summary><c>Name | role | look | voice=VoiceId</c>. Null when there is no usable name.</summary>
    public static CastDirective? ParseCast(string body)
    {
        var parts = (body ?? string.Empty).Split('|', StringSplitOptions.TrimEntries);
        var name = Clip(parts.ElementAtOrDefault(0), 34);
        if (string.IsNullOrWhiteSpace(name) || IsDirectiveTag(name)) return null;

        var roleText = parts.ElementAtOrDefault(1) ?? string.Empty;
        string? voiceId = null;
        var lookSegments = new List<string>();
        foreach (var rawPart in parts.Skip(2))
        {
            var matchedVoice = MatchVoiceToken(rawPart);
            if (matchedVoice is not null && rawPart.Trim().StartsWith("voice", StringComparison.OrdinalIgnoreCase))
            {
                voiceId ??= matchedVoice;
                continue;
            }
            if (matchedVoice is not null && string.Equals(rawPart.Trim(), matchedVoice, StringComparison.OrdinalIgnoreCase))
            {
                voiceId ??= matchedVoice;
                continue;
            }
            if (matchedVoice is not null)
                voiceId ??= matchedVoice;
            if (!string.IsNullOrWhiteSpace(rawPart))
                lookSegments.Add(rawPart);
        }

        var look = Clip(string.Join(' ', lookSegments), 160);
        var role = MatchRole(roleText) ?? MatchRole(look) ?? DialogueScriptParser.InferRole(name);
        var colours = ReadLookColours(look);
        var robe = colours.Top ?? MatchColour(roleText);
        return new CastDirective(name, role, robe, string.IsNullOrWhiteSpace(look) ? null : look, voiceId,
            colours.Hair, colours.Lower, colours.Shoes);
    }

    private static readonly string[] AllowedCastVoices =
        ["Fenrir", "Puck", "Algenib", "Sadachbia", "Orus", "Charon", "Alnilam", "Rasalgethi", "Sadaltager", "Kore", "Aoede", "Leda", "Zephyr", "Sulafat"];

    private static string? MatchVoiceToken(string? segment)
    {
        if (string.IsNullOrWhiteSpace(segment)) return null;
        var trimmed = segment.Trim();
        if (trimmed.StartsWith("voice", StringComparison.OrdinalIgnoreCase))
        {
            var sep = trimmed.IndexOfAny(['=', ':']);
            if (sep >= 0 && sep + 1 < trimmed.Length)
                trimmed = trimmed[(sep + 1)..].Trim();
        }
        return AllowedCastVoices.FirstOrDefault(v => string.Equals(v, trimmed, StringComparison.OrdinalIgnoreCase))
            ?? AllowedCastVoices.FirstOrDefault(v => trimmed.Contains($"voice={v}", StringComparison.OrdinalIgnoreCase)
                || trimmed.Contains($"voice:{v}", StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>Best-matching painted setting for free text (a scene line, or a spoken line with no scene given).</summary>
    public static SceneSetting InferSetting(string? text) => MatchSetting(text ?? string.Empty);

    public static SceneTimeOfDay InferTime(string? text) => MatchTime(text ?? string.Empty);

    /// <summary>The theme family a setting is painted with (sky, palette, ambient geometry).</summary>
    public static ProceduralSceneTheme ThemeFor(SceneSetting setting, ProceduralSceneTheme fallback) => setting switch
    {
        SceneSetting.Temple => ProceduralSceneTheme.VedicTempleSunrise3D,
        SceneSetting.ForestAshram or SceneSetting.RiverGhat or SceneSetting.Himalaya or SceneSetting.Village => ProceduralSceneTheme.SereneNatureGlow,
        SceneSetting.Cosmos => ProceduralSceneTheme.CosmosSacred3D,
        SceneSetting.PalaceCourt or SceneSetting.Battlefield or SceneSetting.Archive => ProceduralSceneTheme.HistoryChronicle3D,
        SceneSetting.ModernCity => ProceduralSceneTheme.NeonCyberGrid3D,
        SceneSetting.ChaiStall or SceneSetting.ComedyStage or SceneSetting.SkyGauntlet or SceneSetting.TankArena or SceneSetting.DoorwaySet
            or SceneSetting.Bedroom or SceneSetting.LivingRoom or SceneSetting.Kitchen or SceneSetting.SweetShop
            or SceneSetting.BarberShop or SceneSetting.Courtroom or SceneSetting.DoctorClinic or SceneSetting.Classroom
            or SceneSetting.QuizStudio or SceneSetting.NeighborhoodGate or SceneSetting.Lab or SceneSetting.Office
            => ProceduralSceneTheme.ComedyStage3D,
        _ => fallback
    };

    /// <summary>Encodes a scene as a compact cue carried on each dialogue turn: <c>setting/time</c>.</summary>
    public static string ToCue(SceneSetting setting, SceneTimeOfDay time) => $"{setting}/{time}";

    /// <summary>
    /// The cue of the <paramref name="sceneNumber"/>-th explicit <c>[SCENE]</c> line (1-based): <c>setting/time/n</c>.
    /// Every directed scene gets its own cue, so two scenes in the same place and light still get their own picture
    /// (the story moves on), and picture n always belongs to scene line n.
    /// </summary>
    public static string ToCue(SceneSetting setting, SceneTimeOfDay time, int sceneNumber) => $"{setting}/{time}/{sceneNumber}";

    /// <summary>The 1-based <c>[SCENE]</c> line a cue came from; null for a cue inferred from spoken text.</summary>
    public static int? SceneNumber(string? cue)
    {
        if (string.IsNullOrWhiteSpace(cue)) return null;
        var parts = cue.Split('/');
        return parts.Length > 2 && int.TryParse(parts[2], System.Globalization.NumberStyles.None,
            System.Globalization.CultureInfo.InvariantCulture, out var n) && n > 0 ? n : null;
    }

    public static (SceneSetting Setting, SceneTimeOfDay Time) FromCue(string? cue)
    {
        if (string.IsNullOrWhiteSpace(cue)) return (SceneSetting.Auto, SceneTimeOfDay.Auto);
        var parts = cue.Split('/');
        var setting = Enum.TryParse<SceneSetting>(parts[0], out var s) && Enum.IsDefined(s) ? s : SceneSetting.Auto;
        var time = parts.Length > 1 && Enum.TryParse<SceneTimeOfDay>(parts[1], out var t) && Enum.IsDefined(t) ? t : SceneTimeOfDay.Auto;
        return (setting, time);
    }

    private static SceneSetting MatchSetting(string text)
    {
        var lower = text.ToLowerInvariant();
        var best = SceneSetting.Auto;
        var bestAt = int.MaxValue;
        var bestLen = 0;
        // Concrete physical venues override atmospheric sky modifiers (e.g., "cosmos temple aureole" -> Temple, "celestial vaikuntha court" -> PalaceCourt).
        foreach (var (setting, tokens) in SettingTokens)
        {
            foreach (var token in tokens)
            {
                var at = IndexOfWord(lower, token);
                if (at < 0) continue;
                var candidateReplacesCosmos = best == SceneSetting.Cosmos && setting is SceneSetting.Temple or SceneSetting.PalaceCourt or SceneSetting.RiverGhat or SceneSetting.ForestAshram or SceneSetting.Himalaya;
                var cosmosBlockedByPhysical = setting == SceneSetting.Cosmos && best is SceneSetting.Temple or SceneSetting.PalaceCourt or SceneSetting.RiverGhat or SceneSetting.ForestAshram or SceneSetting.Himalaya;
                if (cosmosBlockedByPhysical) continue;
                if (candidateReplacesCosmos || at < bestAt || (at == bestAt && token.Length > bestLen))
                {
                    bestAt = at;
                    bestLen = token.Length;
                    best = setting;
                }
            }
        }
        return best;
    }

    private static SceneTimeOfDay MatchTime(string text)
    {
        var lower = text.ToLowerInvariant();
        foreach (var (time, tokens) in TimeTokens)
        {
            if (tokens.Any(t => IndexOfWord(lower, t) >= 0)) return time;
        }
        return SceneTimeOfDay.Auto;
    }

    private static CharacterVisualRole? MatchRole(string text)
    {
        var lower = text.ToLowerInvariant();
        foreach (var (role, tokens) in RoleTokens)
        {
            if (tokens.Any(t => IndexOfWord(lower, t) >= 0)) return role;
        }
        return null;
    }

    private static string? MatchColour(string text)
    {
        var lower = text.ToLowerInvariant();
        var best = (Hex: (string?)null, At: int.MaxValue);
        foreach (var (hex, tokens) in ColourTokens)
        {
            foreach (var token in tokens)
            {
                var at = IndexOfWord(lower, token);
                if (at >= 0 && at < best.At) best = (hex, at);
            }
        }
        return best.Hex;
    }

    /// <summary>
    /// Token must start a word (so "war" doesn't hit "toward", nor "वन" hit "जीवन"). Latin tokens must also end the
    /// word (a plural "s" allowed); Devanagari tokens may take any suffix ("मंदिरों", "वनों").
    /// </summary>
    internal static int IndexOfWord(string haystack, string token)
    {
        var from = 0;
        while (true)
        {
            var at = haystack.IndexOf(token, from, StringComparison.Ordinal);
            if (at < 0) return -1;
            var beforeOk = at == 0 || !IsWordChar(haystack[at - 1]);
            var end = at + token.Length;
            var afterOk = token[0] > 0x7F
                || end >= haystack.Length
                || !IsWordChar(haystack[end])
                || (haystack[end] == 's' && (end + 1 >= haystack.Length || !IsWordChar(haystack[end + 1])));
            if (beforeOk && afterOk) return at;
            from = at + 1;
        }
    }

    private static bool IsWordChar(char c) =>
        char.IsLetterOrDigit(c)
        || char.GetUnicodeCategory(c) is System.Globalization.UnicodeCategory.NonSpacingMark
            or System.Globalization.UnicodeCategory.SpacingCombiningMark;

    private static string Clip(string? value, int max)
    {
        var clean = MultiSpaceRegex().Replace(value ?? string.Empty, " ").Trim();
        clean = new string([.. clean.Where(c => !char.IsControl(c))]);
        return clean.Length <= max ? clean : clean[..max].TrimEnd();
    }

    [GeneratedRegex(@"(?:image|img|picture|चित्र|छवि)\s*[:=]\s*(.+)$", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex ImagePromptRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultiSpaceRegex();

    [GeneratedRegex(@"(?:^|(?<=[|;]))\s*(?:fx|vfx|effects?|प्रभाव)\s*[:=]\s*([^|;]*)", RegexOptions.IgnoreCase)]
    private static partial Regex SceneEffectsRegex();
}
