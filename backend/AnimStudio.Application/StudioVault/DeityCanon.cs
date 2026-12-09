namespace AnimStudio.Application.StudioVault;

/// <summary>Where a fact about a deity comes from.</summary>
public enum CanonBasis
{
    /// <summary>Stated in the text named (<see cref="CanonFact.TextId"/>, a <c>GranthCatalog</c> id).</summary>
    Text,

    /// <summary>Established in temple images and painting, not something a single text is cited for here.</summary>
    Tradition
}

/// <summary>
/// One attribute of a deity as they are recognised: what they hold, ride, wear, or how they look.
/// <paramref name="Note"/> says where images differ, so a picture is never "corrected" against one form only.
/// </summary>
public sealed record CanonFact(string Kind, string Fact, CanonBasis Basis, string? TextId = null, string? Where = null, string? Note = null);

/// <summary>
/// A deity or figure of the scriptures, by the attributes that make them recognisable, with the voice effect and the
/// way of moving that suit them in a devotional film.
/// </summary>
public sealed record DeityEntry(
    string Id,
    string Name,
    string NameHindi,
    IReadOnlyList<string> Aliases,
    IReadOnlyList<CanonFact> Facts,
    string VoicePreset,
    string MovementStyle);

/// <summary>
/// What a deity looks like and carries, kept strict: a fact is tagged <see cref="CanonBasis.Text"/> only where it is
/// plainly told in the text named (the chapter given only where it is certain); the rest are tagged
/// <see cref="CanonBasis.Tradition"/>: established iconography, not quoted scripture. Nothing here is a reading of a
/// verse, so a story still cites its own sources; this only keeps a character's picture and props true to who they are.
/// </summary>
public static class DeityCanon
{
    private static CanonFact T(string kind, string fact, string textId, string? where = null, string? note = null) =>
        new(kind, fact, CanonBasis.Text, textId, where, note);

    private static CanonFact I(string kind, string fact, string? note = null) => new(kind, fact, CanonBasis.Tradition, null, null, note);

    public static readonly IReadOnlyList<DeityEntry> Entries =
    [
        new("shiva", "Shiva", "शिव", ["Shiv", "Mahadev", "Shankar", "Bholenath", "Rudra", "Neelkanth", "महादेव", "शंकर", "भोलेनाथ"],
        [
            T("look", "Blue throat (Neelkanth), from drinking the halahala poison at the churning of the ocean", "bhagavata-purana", "Skandha 8"),
            T("hair", "Ganga received in his matted locks when she descends to earth", "valmiki-ramayana", "Bala Kanda"),
            I("hair", "Matted locks (jata) with a crescent moon"),
            I("look", "Third eye on the forehead; ash (vibhuti) with three horizontal lines"),
            I("holds", "Trident (trishul) with a small drum (damaru)"),
            I("wears", "Tiger skin, a serpent around the neck, rudraksha beads"),
            I("vahana", "Nandi, the bull"),
        ], "divine", "serene"),

        new("krishna", "Krishna", "कृष्ण", ["Shri Krishna", "Kanha", "Govind", "Madhav", "Keshav", "Vasudev", "श्रीकृष्ण", "कान्हा", "गोविंद"],
        [
            T("holds", "The conch Panchajanya, blown at Kurukshetra", "bhagavad-gita", "Adhyaya 1"),
            T("role", "Arjuna's charioteer at Kurukshetra", "bhagavad-gita", "Adhyaya 1"),
            I("look", "Dark, blue-black complexion (shyama)"),
            I("holds", "A flute (bansuri)"),
            I("wears", "A peacock feather in the crown; yellow silk (pitambara)"),
            I("holds", "The discus Sudarshana chakra", "Shown in his warrior and divine forms, not with the flute as a cowherd"),
        ], "divine", "graceful"),

        new("ram", "Ram", "राम", ["Rama", "Shri Ram", "Raghav", "Ramchandra", "Raghunath", "श्रीराम", "रामचंद्र"],
        [
            T("holds", "Bow and arrows: an archer prince", "valmiki-ramayana"),
            I("look", "Dark complexion (shyama)"),
            I("wears", "Crown and royal dress in Ayodhya; bark garments and matted hair in the forest years", "Which one depends on when in the story the scene is"),
            I("holds", "His bow is often named Kodanda"),
        ], "divine", "regal"),

        new("sita", "Sita", "सीता", ["Janaki", "Vaidehi", "Maithili", "जानकी", "वैदेही"],
        [
            T("role", "Daughter of King Janaka of Mithila, wife of Ram", "valmiki-ramayana", "Bala Kanda"),
            I("wears", "A sari with ornaments in the palace; simple garments in the forest years"),
        ], "goddess", "graceful"),

        new("lakshman", "Lakshman", "लक्ष्मण", ["Lakshmana", "Saumitri", "लखन"],
        [
            T("role", "Ram's younger brother, who goes with him into exile", "valmiki-ramayana", "Ayodhya Kanda"),
            T("holds", "Bow and arrows", "valmiki-ramayana"),
        ], "narrator", "warrior"),

        new("hanuman", "Hanuman", "हनुमान", ["Bajrangbali", "Pavanputra", "Anjaneya", "Maruti", "Mahavir", "बजरंगबली", "पवनपुत्र", "मारुति"],
        [
            T("look", "A vanara", "valmiki-ramayana"),
            T("deed", "Leaps across the ocean to Lanka", "valmiki-ramayana", "Sundara Kanda"),
            T("deed", "Brings the mountain of healing herbs to revive Lakshman", "valmiki-ramayana", "Yuddha Kanda"),
            I("holds", "A mace (gada)", "Temple iconography; in Valmiki's battles he fights with trees and rocks"),
            I("look", "Orange-red with sindoor"),
        ], "giant", "warrior"),

        new("durga", "Durga", "दुर्गा", ["Maa Durga", "Devi", "Bhavani", "Ambe", "Chandika", "माँ दुर्गा", "अम्बे", "भवानी"],
        [
            T("vahana", "Rides a lion", "devi-mahatmya"),
            T("holds", "Weapons given to her by the gods, one in each hand", "devi-mahatmya", "Adhyaya 2"),
            T("deed", "Slays the buffalo demon Mahishasura", "devi-mahatmya", "Adhyayas 2-3"),
            I("look", "Many arms", "Often eight or ten; images differ, so the count is not fixed"),
            I("wears", "A red sari with gold ornaments and a crown"),
        ], "goddess", "regal"),

        new("ganesha", "Ganesha", "गणेश", ["Ganesh", "Ganapati", "Vinayaka", "Gajanan", "Lambodar", "गणपति", "विनायक", "गजानन"],
        [
            I("look", "An elephant's head; a broken tusk; a large belly"),
            I("holds", "Modak sweets; often a noose and an elephant goad"),
            I("vahana", "A mouse (mushak)"),
        ], "divine", "playful"),

        new("vishnu", "Vishnu", "विष्णु", ["Narayan", "Narayana", "Hari", "नारायण", "हरि"],
        [
            I("look", "Blue complexion; four arms"),
            I("holds", "Conch (shankha), discus (chakra), mace (gada) and lotus (padma)", "Which hand holds which varies by form"),
            I("vahana", "Garuda, the eagle; reclines on the serpent Shesha"),
        ], "divine", "serene"),

        new("lakshmi", "Lakshmi", "लक्ष्मी", ["Laxmi", "Shri", "Mahalakshmi", "महालक्ष्मी"],
        [
            I("look", "Seated or standing on a lotus, holding lotuses"),
            I("look", "Gold coins falling from her hand; often elephants on either side"),
        ], "goddess", "graceful"),

        new("saraswati", "Saraswati", "सरस्वती", ["Sarasvati", "Sharada", "Vani", "शारदा"],
        [
            I("wears", "White"),
            I("holds", "A veena; often a book and prayer beads"),
            I("vahana", "A swan (hamsa)"),
        ], "goddess", "serene"),

        new("narad", "Narad", "नारद", ["Narada", "Devarshi Narad", "Narad Muni", "नारद मुनि", "देवर्षि नारद"],
        [
            I("holds", "A veena (the mahati)"),
            I("speech", "Chanting \"Narayana, Narayana\""),
            I("look", "A sage who travels between the worlds"),
        ], "sage", "playful"),

        new("arjuna", "Arjuna", "अर्जुन", ["Arjun", "Partha", "Dhananjaya", "पार्थ", "धनंजय"],
        [
            T("holds", "The conch Devadatta", "bhagavad-gita", "Adhyaya 1"),
            T("holds", "The bow Gandiva", "bhagavad-gita", "Adhyaya 1"),
        ], "narrator", "warrior"),
    ];

    public static DeityEntry? Get(string? id) =>
        id is null ? null : Entries.FirstOrDefault(e => string.Equals(e.Id, id.Trim(), StringComparison.OrdinalIgnoreCase));

    /// <summary>The entry a character's name or alias names, exactly (spacing and case aside); null for anyone else.</summary>
    public static DeityEntry? Find(params string?[] names)
    {
        foreach (var raw in names)
        {
            var key = Key(raw);
            if (key.Length == 0) continue;
            var hit = Entries.FirstOrDefault(e => Key(e.Name) == key || Key(e.NameHindi) == key || e.Aliases.Any(a => Key(a) == key));
            if (hit is not null) return hit;
        }
        return null;
    }

    /// <summary>The facts as phrases for a picture prompt: what must be seen for the deity to be recognised.</summary>
    public static IReadOnlyList<string> MustShow(DeityEntry entry) =>
        [.. entry.Facts.Where(f => f.Kind is "look" or "hair" or "holds" or "wears" or "vahana").Select(f => f.Fact)];

    private static string Key(string? s) =>
        new string((s ?? string.Empty).Trim().ToLowerInvariant().Where(c => !char.IsWhiteSpace(c) && c is not '-' and not '.').ToArray());
}
