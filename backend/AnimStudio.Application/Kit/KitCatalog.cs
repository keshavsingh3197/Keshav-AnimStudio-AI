namespace AnimStudio.Application.Kit;

public sealed record BuiltInProp(string Id, string Label, string Hindi, string Grip, string Group);

/// <summary>
/// The props the Godot renderer builds itself (engines/godot-3d-studio/Scripts/PropLibrary.cs), for the 3D Kit page
/// and for validating a kit prop's base. Keep the ids in step with PropLibrary.Ids.
/// </summary>
public static class KitCatalog
{
    public static readonly IReadOnlyList<BuiltInProp> Props =
    [
        new("lota", "Lota (water pot)", "लोटा", "Level", "Utensils"),
        new("thali", "Thali (plate with katori)", "थाली", "Plate", "Utensils"),
        new("steelGlass", "Steel glass", "गिलास", "Level", "Utensils"),
        new("teacup", "Cutting chai glass", "चाय", "Level", "Utensils"),
        new("kulhad", "Kulhad (clay cup)", "कुल्हड़", "Level", "Utensils"),
        new("pressureCooker", "Pressure cooker", "कुकर", "Level", "Utensils"),
        new("kettle", "Kettle", "केतली", "Level", "Utensils"),
        new("ladle", "Ladle", "करछी", "Hand", "Utensils"),
        new("sweetplate", "Plate of laddoos", "लड्डू", "Plate", "Utensils"),
        new("bucket", "Bucket", "बाल्टी", "Hang", "Household"),
        new("broom", "Broom (jhadu)", "झाड़ू", "Upright", "Household"),
        new("stick", "Stick (lathi)", "लाठी", "Upright", "Household"),
        new("umbrella", "Umbrella", "छाता", "Upright", "Household"),
        new("phone", "Mobile phone", "फ़ोन", "Hand", "Household"),
        new("newspaper", "Newspaper", "अखबार", "Hand", "Household"),
        new("book", "Book", "किताब", "Hand", "Household"),
        new("money", "Cash", "पैसे", "Hand", "Household"),
        new("key", "Key", "चाबी", "Hand", "Household"),
        new("towel", "Towel", "तौलिया", "Hand", "Household"),
        new("comb", "Comb", "कंघी", "Hand", "Work"),
        new("scissors", "Scissors", "कैंची", "Hand", "Work"),
        new("sprayBottle", "Spray bottle", "स्प्रे", "Level", "Work"),
        new("gavel", "Gavel", "हथौड़ी", "Hand", "Work"),
        new("hammer", "Hammer", "हथौड़ा", "Hand", "Work"),
        new("stethoscope", "Stethoscope", "स्टेथोस्कोप", "Hand", "Work"),
        new("syringe", "Syringe", "सुई", "Hand", "Work"),
        new("chalk", "Chalk", "चॉक", "Hand", "Work"),
        new("mic", "Microphone", "माइक", "Hand", "Work"),
        new("diya", "Diya (lamp)", "दीया", "Plate", "Devotional"),
        new("lotus", "Lotus", "कमल", "Plate", "Devotional"),
        new("flute", "Flute", "बाँसुरी", "Hand", "Devotional"),
        new("trishul", "Trishul", "त्रिशूल", "Upright", "Devotional"),
        new("gada", "Gada (mace)", "गदा", "Upright", "Devotional"),
        new("chakra", "Sudarshan chakra", "चक्र", "Upright", "Devotional"),
        new("bow", "Bow", "धनुष", "Hand", "Devotional"),
        new("sword", "Sword", "तलवार", "Hand", "Devotional"),
        new("axe", "Axe", "कुल्हाड़ी", "Hand", "Devotional"),
        new("spear", "Spear", "भाला", "Upright", "Devotional"),
        new("staff", "Staff", "दंड", "Upright", "Devotional")
    ];

    public static readonly IReadOnlyList<string> Grips = ["Hand", "Level", "Plate", "Hang", "Upright"];

    public static readonly IReadOnlyList<string> Roles =
        ["ComicBobble", "KingCrown", "SageRishi", "Divine", "Scholar", "ChildDevotee", "NobleWoman", "Warrior"];

    public static readonly IReadOnlyList<string> ReferenceViews = ["front", "side", "back", "360", "other"];

    public static bool IsBuiltInProp(string? id) =>
        id is not null && Props.Any(p => string.Equals(p.Id, id, StringComparison.OrdinalIgnoreCase));

    public static string? CanonicalPropId(string? id) =>
        id is null ? null : Props.FirstOrDefault(p => string.Equals(p.Id, id.Trim(), StringComparison.OrdinalIgnoreCase))?.Id;
}
