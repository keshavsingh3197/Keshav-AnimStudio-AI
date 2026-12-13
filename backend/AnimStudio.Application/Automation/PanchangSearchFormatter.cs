using System.Globalization;
using System.Text.RegularExpressions;

namespace AnimStudio.Application.Automation;

/// <summary>
/// Search-driven Hindi &amp; Hinglish localization and SEO helpers for daily Hindu Panchang videos,
/// Shorts scripts, titles, descriptions, tags, hashtags, and on-video top banners.
/// Built from real YouTube Search patterns (e.g. "8 december 2026 ka panchang", "aaj kaun si tithi hai",
/// "aaj ka choghadiya", "kal ka panchang", "rahu kaal today").
/// </summary>
public static partial class PanchangSearchFormatter
{
    public sealed record PanchangDateInfo(
        DateOnly? Date,
        string HindiDate,
        string EnglishDate,
        string ShortEnglishDate,
        string HashtagDateSlug,
        string HindiWeekday,
        string HinglishWeekday,
        string EnglishWeekday);

    public sealed record VratSpotlight(
        string HindiName,
        string EnglishName,
        string HashtagSlug,
        IReadOnlyList<string> SearchTags);

    public sealed record ChoghadiyaSlotSummary(
        string HindiName,
        string EnglishName,
        string TimeRange);

    private static readonly string[] HindiMonths =
    [
        "", "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
        "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
    ];

    private static readonly string[] EnglishMonths =
    [
        "", "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    private static readonly string[] ShortEnglishMonths =
    [
        "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    private static readonly Dictionary<string, string> VedicMonthHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Chaitra"] = "चैत्र",
        ["Vaishakha"] = "वैशाख",
        ["Jyeshtha"] = "ज्येष्ठ",
        ["Ashadha"] = "आषाढ़",
        ["Shravana"] = "श्रावण",
        ["Bhadrapada"] = "भाद्रपद",
        ["Ashwin"] = "आश्विन",
        ["Ashvina"] = "आश्विन",
        ["Kartika"] = "कार्तिक",
        ["Margashirsha"] = "मार्गशीर्ष",
        ["Pausha"] = "पौष",
        ["Magha"] = "माघ",
        ["Phalguna"] = "फाल्गुन"
    };

    private static readonly Dictionary<string, string> TithiWordHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Shukla"] = "शुक्ल",
        ["Krishna"] = "कृष्ण",
        ["Paksha"] = "पक्ष",
        ["Pratipada"] = "प्रतिपदा",
        ["Dwitiya"] = "द्वितीया",
        ["Tritiya"] = "तृतीया",
        ["Chaturthi"] = "चतुर्थी",
        ["Panchami"] = "पंचमी",
        ["Shashthi"] = "षष्ठी",
        ["Saptami"] = "सप्तमी",
        ["Ashtami"] = "अष्टमी",
        ["Navami"] = "नवमी",
        ["Dashami"] = "दशमी",
        ["Ekadashi"] = "एकादशी",
        ["Dwadashi"] = "द्वादशी",
        ["Trayodashi"] = "त्रयोदशी",
        ["Chaturdashi"] = "चतुर्दशी",
        ["Purnima"] = "पूर्णिमा",
        ["Amavasya"] = "अमावस्या"
    };

    private static readonly Dictionary<string, string> NakshatraHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Ashwini"] = "अश्विनी",
        ["Bharani"] = "भरणी",
        ["Krittika"] = "कृत्तिका",
        ["Rohini"] = "रोहिणी",
        ["Mrigashira"] = "मृगशिरा",
        ["Mrigashirsha"] = "मृगशिरा",
        ["Ardra"] = "आर्द्रा",
        ["Punarvasu"] = "पुनर्वसु",
        ["Pushya"] = "पुष्य",
        ["Ashlesha"] = "आश्लेषा",
        ["Magha"] = "मघा",
        ["Purva Phalguni"] = "पूर्व फाल्गुनी",
        ["Uttara Phalguni"] = "उत्तर फाल्गुनी",
        ["Hasta"] = "हस्त",
        ["Chitra"] = "चित्रा",
        ["Swati"] = "स्वाति",
        ["Vishakha"] = "विशाखा",
        ["Anuradha"] = "अनुराधा",
        ["Jyeshtha"] = "ज्येष्ठा",
        ["Mula"] = "मूल",
        ["Moola"] = "मूल",
        ["Purva Ashadha"] = "पूर्वाषाढ़ा",
        ["Uttara Ashadha"] = "उत्तराषाढ़ा",
        ["Shravana"] = "श्रवण",
        ["Dhanishta"] = "धनिष्ठा",
        ["Shatabhisha"] = "शतभिषा",
        ["Purva Bhadrapada"] = "पूर्व भाद्रपद",
        ["Uttara Bhadrapada"] = "उत्तर भाद्रपद",
        ["Revati"] = "रेवती"
    };

    private static readonly Dictionary<string, string> YogaHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Vishkumbha"] = "विष्कुम्भ",
        ["Vishkambha"] = "विष्कुम्भ",
        ["Priti"] = "प्रीति",
        ["Ayushman"] = "आयुष्मान",
        ["Saubhagya"] = "सौभाग्य",
        ["Shobhana"] = "शोभन",
        ["Atiganda"] = "अतिगंड",
        ["Sukarma"] = "सुकर्मा",
        ["Dhriti"] = "धृति",
        ["Shula"] = "शूल",
        ["Ganda"] = "गंड",
        ["Vriddhi"] = "वृद्धि",
        ["Dhruva"] = "ध्रुव",
        ["Vyaghata"] = "व्याघात",
        ["Harshana"] = "हर्षण",
        ["Vajra"] = "वज्र",
        ["Siddhi"] = "सिद्धि",
        ["Siddha"] = "सिद्ध",
        ["Vyatipata"] = "व्यतीपात",
        ["Variyan"] = "वरीयान",
        ["Parigha"] = "परिघ",
        ["Shiva"] = "शिव",
        ["Sadhya"] = "साध्य",
        ["Shubha"] = "शुभ",
        ["Shukla"] = "शुक्ल",
        ["Brahma"] = "ब्रह्म",
        ["Indra"] = "इन्द्र",
        ["Vaidhriti"] = "वैधृति"
    };

    private static readonly Dictionary<string, string> KaranaHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Bava"] = "बव",
        ["Balava"] = "बालव",
        ["Kaulava"] = "कौलव",
        ["Taitila"] = "तैतिल",
        ["Gara"] = "गर",
        ["Garaja"] = "गरज",
        ["Vanija"] = "वणिज",
        ["Vishti"] = "विष्टि (भद्रा)",
        ["Bhadra"] = "भद्रा",
        ["Shakuni"] = "शकुनि",
        ["Chatushpada"] = "चतुष्पद",
        ["Naga"] = "नाग",
        ["Kimstughna"] = "किंस्तुघ्न"
    };

    private static readonly Dictionary<string, string> RashiHi = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Mesha"] = "मेष",
        ["Vrishabha"] = "वृषभ",
        ["Mithuna"] = "मिथुन",
        ["Karka"] = "कर्क",
        ["Simha"] = "सिंह",
        ["Kanya"] = "कन्या",
        ["Tula"] = "तुला",
        ["Vrischika"] = "वृश्चिक",
        ["Vrishchika"] = "वृश्चिक",
        ["Dhanu"] = "धनु",
        ["Makara"] = "मकर",
        ["Kumbha"] = "कुंभ",
        ["Meena"] = "मीन"
    };

    public static readonly HashSet<string> NonDevotionalPollutedTags = new(StringComparer.OrdinalIgnoreCase)
    {
        "ai", "dotnet", ".net", "csharp", "tech", "technology", "coding", "programming",
        "keshavsinghworld", "keshav singh world", "comedy", "funny", "memes", "roast",
        "mjo", "cartoon", "slapstick", "pratiyogita", "quiz", "upsc"
    };

    public static PanchangDateInfo ParseDateInfo(string? dateKey, string? vaaraFallback = null)
    {
        if (DateOnly.TryParseExact(dateKey?.Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
        {
            var (hiDay, hinglishDay, enDay) = d.DayOfWeek switch
            {
                DayOfWeek.Sunday => ("रविवार", "Raviwar", "Sunday"),
                DayOfWeek.Monday => ("सोमवार", "Somwar", "Monday"),
                DayOfWeek.Tuesday => ("मंगलवार", "Mangalwar", "Tuesday"),
                DayOfWeek.Wednesday => ("बुधवार", "Budhwar", "Wednesday"),
                DayOfWeek.Thursday => ("गुरुवार", "Guruwar", "Thursday"),
                DayOfWeek.Friday => ("शुक्रवार", "Shukrawar", "Friday"),
                _ => ("शनिवार", "Shaniwar", "Saturday")
            };
            return new PanchangDateInfo(
                Date: d,
                HindiDate: $"{d.Day} {HindiMonths[d.Month]} {d.Year}",
                EnglishDate: $"{d.Day} {EnglishMonths[d.Month]} {d.Year}",
                ShortEnglishDate: $"{d.Day} {ShortEnglishMonths[d.Month]} {d.Year}",
                HashtagDateSlug: $"{d.Day}{EnglishMonths[d.Month]}{d.Year}",
                HindiWeekday: hiDay,
                HinglishWeekday: hinglishDay,
                EnglishWeekday: enDay);
        }

        var fallbackDay = LocalizeVaaraHindi(vaaraFallback);
        var cleanDate = string.IsNullOrWhiteSpace(dateKey) ? DateTime.UtcNow.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : dateKey.Trim();
        return new PanchangDateInfo(null, cleanDate, cleanDate, cleanDate, cleanDate.Replace("-", ""), fallbackDay, string.Empty, string.Empty);
    }

    public static string LocalizeVaaraHindi(string? raw)
    {
        var v = (raw ?? string.Empty).Trim().ToLowerInvariant();
        if (v.Contains("ravivar") || v.Contains("sunday") || v.Contains("रविवार")) return "रविवार";
        if (v.Contains("somavar") || v.Contains("monday") || v.Contains("सोमवार")) return "सोमवार";
        if (v.Contains("mangal") || v.Contains("tuesday") || v.Contains("मंगलवार")) return "मंगलवार";
        if (v.Contains("budh") || v.Contains("wednesday") || v.Contains("बुधवार")) return "बुधवार";
        if (v.Contains("guru") || v.Contains("brihaspati") || v.Contains("thursday") || v.Contains("गुरुवार")) return "गुरुवार";
        if (v.Contains("shukra") || v.Contains("friday") || v.Contains("शुक्रवार")) return "शुक्रवार";
        if (v.Contains("shani") || v.Contains("saturday") || v.Contains("शनिवार")) return "शनिवार";
        return "पावन दिवस";
    }

    public static string LocalizeMonthHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        foreach (var kv in VedicMonthHi)
        {
            if (clean.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
                return kv.Value;
        }
        return clean;
    }

    public static string LocalizePakshaHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        if (clean.Contains("Shukla", StringComparison.OrdinalIgnoreCase) || clean.Contains("शुक्ल", StringComparison.Ordinal))
            return "शुक्ल पक्ष";
        if (clean.Contains("Krishna", StringComparison.OrdinalIgnoreCase) || clean.Contains("कृष्ण", StringComparison.Ordinal))
            return "कृष्ण पक्ष";
        return clean;
    }

    public static string LocalizeTithiHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var tokens = raw.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var mapped = tokens.Select(t => TithiWordHi.TryGetValue(t.Trim(',', '.', '(', ')'), out var hi) ? hi : t);
        return string.Join(' ', mapped);
    }

    public static string LocalizeNakshatraHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        if (NakshatraHi.TryGetValue(clean, out var exact)) return exact;
        foreach (var kv in NakshatraHi)
        {
            if (clean.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
                return kv.Value;
        }
        return clean;
    }

    public static string LocalizeYogaHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        if (YogaHi.TryGetValue(clean, out var exact)) return exact;
        foreach (var kv in YogaHi)
        {
            if (clean.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
                return kv.Value;
        }
        return clean;
    }

    public static string LocalizeKaranaHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        if (KaranaHi.TryGetValue(clean, out var exact)) return exact;
        foreach (var kv in KaranaHi)
        {
            if (clean.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
                return kv.Value;
        }
        return clean;
    }

    public static string LocalizeRashiHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        foreach (var kv in RashiHi)
        {
            if (clean.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
                return kv.Value;
        }
        return clean;
    }

    public static string LocalizeEndTimeHindi(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = raw.Trim();
        var nextDay = clean.Contains("+1d", StringComparison.OrdinalIgnoreCase)
            || clean.Contains("next day", StringComparison.OrdinalIgnoreCase);
        var timeMatch = TimeRegex().Match(clean);
        if (!timeMatch.Success)
            return clean.Replace("Until ", "", StringComparison.OrdinalIgnoreCase).Trim() + " तक";

        var timeVal = timeMatch.Groups[1].Value;
        var amPm = timeMatch.Groups[2].Value.ToUpperInvariant();
        var periodHi = amPm == "AM"
            ? (nextDay ? "अगले दिन सुबह" : "सुबह")
            : (int.TryParse(timeVal.Split(':')[0], out var h) && (h == 12 || h < 4) ? "दोपहर" : h < 8 ? "शाम" : "रात");
        return $"{periodHi} {timeVal} बजे तक";
    }

    public static bool IsAbhijitUnavailable(string? abhijit)
    {
        if (string.IsNullOrWhiteSpace(abhijit)) return true;
        var lower = abhijit.Trim().ToLowerInvariant();
        return lower.Contains("none", StringComparison.Ordinal)
            || lower.Contains("avoid", StringComparison.Ordinal)
            || lower.Contains("n/a", StringComparison.Ordinal)
            || lower.Contains("नहीं", StringComparison.Ordinal);
    }

    public static (string HindiLabel, string RemedyHi) LocalizeDishaShool(string? raw, DayOfWeek? dayOfWeek)
    {
        var lower = (raw ?? string.Empty).Trim().ToLowerInvariant();
        string dirHi;
        if (lower.Contains("north", StringComparison.Ordinal) || lower.Contains("उत्तर", StringComparison.Ordinal))
            dirHi = "उत्तर दिशा";
        else if (lower.Contains("south", StringComparison.Ordinal) || lower.Contains("दक्षिण", StringComparison.Ordinal))
            dirHi = "दक्षिण दिशा";
        else if (lower.Contains("east", StringComparison.Ordinal) || lower.Contains("पूर्व", StringComparison.Ordinal))
            dirHi = "पूर्व दिशा";
        else if (lower.Contains("west", StringComparison.Ordinal) || lower.Contains("पश्चिम", StringComparison.Ordinal))
            dirHi = "पश्चिम दिशा";
        else
            dirHi = dayOfWeek switch
            {
                DayOfWeek.Monday or DayOfWeek.Saturday => "पूर्व दिशा",
                DayOfWeek.Tuesday or DayOfWeek.Wednesday => "उत्तर दिशा",
                DayOfWeek.Thursday => "दक्षिण दिशा",
                DayOfWeek.Friday or DayOfWeek.Sunday => "पश्चिम दिशा",
                _ => string.Empty
            };

        var remedy = dayOfWeek switch
        {
            DayOfWeek.Sunday => "पान या घी खाकर यात्रा करें",
            DayOfWeek.Monday => "दर्पण देखकर या दूध पीकर निकलें",
            DayOfWeek.Tuesday => "गुड़ खाकर यात्रा प्रारंभ करें",
            DayOfWeek.Wednesday => "धनिया या तिल खाकर निकलें",
            DayOfWeek.Thursday => "दही या जीरा खाकर निकलें",
            DayOfWeek.Friday => "जौ या दही खाकर निकलें",
            DayOfWeek.Saturday => "अदरक या उड़द खाकर निकलें",
            _ => "आवश्यक होने पर इष्ट देव का स्मरण कर निकलें"
        };

        return (dirHi, remedy);
    }

    public static VratSpotlight? ResolveTodayVratSpotlight(
        EcosystemPanchangSignal p,
        IReadOnlyList<EcosystemFestivalSignal>? festivals,
        PanchangDateInfo dateInfo)
    {
        var exactFestival = festivals?
            .Where(f => string.Equals(f.DateKey, p.DateKey, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(f => f.IsMajorFestival)
            .FirstOrDefault();

        if (exactFestival is not null)
        {
            var rawHi = !string.IsNullOrWhiteSpace(exactFestival.NameHindi) ? exactFestival.NameHindi.Trim() : exactFestival.NameEnglish.Trim();
            var rawEn = !string.IsNullOrWhiteSpace(exactFestival.NameEnglish) ? exactFestival.NameEnglish.Trim() : rawHi;
            // Keep title/banner focus concise by stripping long parenthetical qualifiers like "(Pitru Tarpan)".
            var hiName = rawHi.Split('(', StringSplitOptions.TrimEntries)[0].Trim();
            var enName = rawEn.Split('(', StringSplitOptions.TrimEntries)[0].Trim();
            var yearStr = dateInfo.Date?.Year.ToString(CultureInfo.InvariantCulture) ?? "2026";
            var slug = BuildAsciiSlug(enName);
            var tags = new List<string> { enName, $"{enName} {yearStr}", $"{enName} kab hai", hiName };
            if (enName.Contains("Amavasya", StringComparison.OrdinalIgnoreCase) && dateInfo.Date?.DayOfWeek == DayOfWeek.Tuesday)
            {
                tags.Add("Bhaumvati Amavasya");
                tags.Add($"Bhaumvati Amavasya {yearStr}");
                tags.Add("भौमवती अमावस्या");
            }
            return new VratSpotlight(hiName, enName, string.IsNullOrWhiteSpace(slug) ? $"Vrat{yearStr}" : $"{slug}{yearStr}", tags);
        }

        if (p.SpecialDayNames is { Count: > 0 })
        {
            var rawSpec = p.SpecialDayNames.FirstOrDefault(s => !string.IsNullOrWhiteSpace(s))?.Trim();
            if (!string.IsNullOrWhiteSpace(rawSpec))
            {
                var cleanSpec = rawSpec.Split('(', StringSplitOptions.TrimEntries)[0].Trim();
                var yearStr = dateInfo.Date?.Year.ToString(CultureInfo.InvariantCulture) ?? "2026";
                var slug = BuildAsciiSlug(cleanSpec);
                return new VratSpotlight(cleanSpec, cleanSpec, string.IsNullOrWhiteSpace(slug) ? $"SpecialDay{yearStr}" : $"{slug}{yearStr}", [cleanSpec, $"{cleanSpec} {yearStr}"]);
            }
        }

        var tithiLower = (p.Tithi ?? string.Empty).ToLowerInvariant();
        var monthHi = LocalizeMonthHindi(p.MonthPurnimanta);
        var monthEn = string.IsNullOrWhiteSpace(p.MonthPurnimanta) ? string.Empty : p.MonthPurnimanta.Trim();
        var year = dateInfo.Date?.Year.ToString(CultureInfo.InvariantCulture) ?? "2026";

        if (monthEn.Contains("Margashirsha", StringComparison.OrdinalIgnoreCase)
            && tithiLower.Contains("shukla", StringComparison.Ordinal)
            && tithiLower.Contains("panchami", StringComparison.Ordinal))
        {
            return new VratSpotlight(
                "विवाह पंचमी",
                "Vivah Panchami",
                $"VivahPanchami{year}",
                ["Vivah Panchami", $"Vivah Panchami {year}", "Vivah Panchami kab hai", "विवाह पंचमी"]);
        }

        if (tithiLower.Contains("amavasya", StringComparison.Ordinal) || tithiLower.Contains("अमावस्या", StringComparison.Ordinal))
        {
            var isTuesday = dateInfo.Date?.DayOfWeek == DayOfWeek.Tuesday;
            var isMonday = dateInfo.Date?.DayOfWeek == DayOfWeek.Monday;
            var hi = isTuesday ? "भौमवती अमावस्या"
                : isMonday ? "सोमवती अमावस्या"
                : string.IsNullOrWhiteSpace(monthHi) ? "अमावस्या" : $"{monthHi} अमावस्या";
            var en = isTuesday ? "Bhaumvati Amavasya"
                : isMonday ? "Somvati Amavasya"
                : string.IsNullOrWhiteSpace(monthEn) ? "Amavasya" : $"{monthEn} Amavasya";
            var tags = new List<string> { "Amavasya", $"Amavasya {year}", "Amavasya kab hai", en, $"{monthEn} Amavasya".Trim(), "अमावस्या" };
            return new VratSpotlight(hi, en, $"Amavasya{year}", tags);
        }

        if (tithiLower.Contains("ekadashi", StringComparison.Ordinal) || tithiLower.Contains("एकादशी", StringComparison.Ordinal))
        {
            var hi = string.IsNullOrWhiteSpace(monthHi) ? "एकादशी व्रत" : $"{monthHi} एकादशी";
            var en = string.IsNullOrWhiteSpace(monthEn) ? "Ekadashi Vrat" : $"{monthEn} Ekadashi";
            return new VratSpotlight(hi, en, $"Ekadashi{year}", ["Ekadashi", $"Ekadashi {year}", "Ekadashi kab hai", "aaj kaun sa ekadashi hai", en, "एकादशी"]);
        }

        if (tithiLower.Contains("purnima", StringComparison.Ordinal) || tithiLower.Contains("पूर्णिमा", StringComparison.Ordinal))
        {
            var hi = string.IsNullOrWhiteSpace(monthHi) ? "पूर्णिमा व्रत" : $"{monthHi} पूर्णिमा";
            var en = string.IsNullOrWhiteSpace(monthEn) ? "Purnima" : $"{monthEn} Purnima";
            return new VratSpotlight(hi, en, $"Purnima{year}", ["Purnima", $"Purnima {year}", "Purnima kab hai", en, "पूर्णिमा"]);
        }

        if (tithiLower.Contains("trayodashi", StringComparison.Ordinal) || tithiLower.Contains("त्रयोदशी", StringComparison.Ordinal))
        {
            var hi = "प्रदोष व्रत";
            var en = "Pradosh Vrat";
            return new VratSpotlight(hi, en, $"PradoshVrat{year}", ["Pradosh Vrat", $"Pradosh Vrat {year}", "Pradosh Vrat kab hai", "प्रदोष व्रत"]);
        }

        if (tithiLower.Contains("chaturthi", StringComparison.Ordinal) || tithiLower.Contains("चतुर्थी", StringComparison.Ordinal))
        {
            var isKrishna = tithiLower.Contains("krishna", StringComparison.Ordinal) || (p.Paksha?.Contains("Krishna", StringComparison.OrdinalIgnoreCase) ?? false);
            var hi = isKrishna ? "संकष्टी चतुर्थी" : "विनायक चतुर्थी";
            var en = isKrishna ? "Sankashti Chaturthi" : "Vinayaka Chaturthi";
            return new VratSpotlight(hi, en, isKrishna ? $"SankashtiChaturthi{year}" : $"VinayakaChaturthi{year}", [en, "Chaturthi kab hai", hi]);
        }

        return null;
    }

    public static IReadOnlyList<ChoghadiyaSlotSummary> ExtractTopShubhChoghadiya(EcosystemPanchangSignal p)
    {
        if (p.DayChoghadiya is not { Count: > 0 })
            return [];

        var rahuNorm = (p.RahuKaal ?? string.Empty).Trim();
        var shubhList = p.DayChoghadiya
            .Where(c => string.Equals(c.Type, "Shubh", StringComparison.OrdinalIgnoreCase))
            .Select(c =>
            {
                var baseEn = c.Name.Split('(', StringSplitOptions.TrimEntries)[0].Trim();
                var hi = baseEn.ToLowerInvariant() switch
                {
                    "amrit" => "अमृत",
                    "labh" => "लाभ",
                    "shubh" => "शुभ",
                    "char" => "चर",
                    _ => baseEn
                };
                var overlapsRahu = !string.IsNullOrWhiteSpace(rahuNorm)
                    && string.Equals(c.TimeRange.Trim(), rahuNorm, StringComparison.OrdinalIgnoreCase);
                var priority = baseEn.ToLowerInvariant() switch
                {
                    "amrit" => 0,
                    "shubh" => 1,
                    "labh" => 2,
                    "char" => 3,
                    _ => 4
                };
                return (Summary: new ChoghadiyaSlotSummary(hi, baseEn, c.TimeRange.Trim()), OverlapsRahu: overlapsRahu, Priority: priority);
            })
            .OrderBy(x => x.OverlapsRahu ? 1 : 0)
            .ThenBy(x => x.Priority)
            .Select(x => x.Summary)
            .Take(3)
            .ToList();

        return shubhList;
    }

    public static string BuildSearchTitle(
        EcosystemPanchangSignal p,
        PanchangDateInfo dateInfo,
        VratSpotlight? vrat,
        bool isHindi,
        int maxLength = 95)
    {
        if (!isHindi)
        {
            var enFocus = vrat?.EnglishName ?? p.Tithi;
            var enCandidate = $"Aaj Ka Panchang {dateInfo.EnglishDate} {dateInfo.EnglishWeekday} | {enFocus}, Choghadiya & Shubh Muhurat";
            return TrimTitle(enCandidate, maxLength);
        }

        var tithiHi = LocalizeTithiHindi(p.Tithi);
        var focusHi = vrat?.HindiName ?? tithiHi;
        // Combines Devanagari ("आज का पंचांग"), Hinglish exact date ("8 December 2026" matching "8 december 2026 ka panchang"),
        // Hindi weekday ("मंगलवार"), Vrat/Tithi + "चौघड़िया", and Hinglish "Aaj Ka Panchang" — modeled directly on
        // YouTube Studio search queries + top 31K-152K competitor Shorts.
        var candidate = $"आज का पंचांग {dateInfo.EnglishDate} {dateInfo.HindiWeekday} | {focusHi}, चौघड़िया | Aaj Ka Panchang";
        if (candidate.Length <= maxLength) return candidate;

        var compact = $"आज का पंचांग {dateInfo.ShortEnglishDate} {dateInfo.HindiWeekday} | {focusHi}, चौघड़िया | Aaj Ka Panchang";
        return TrimTitle(compact, maxLength);
    }

    /// <summary>
    /// Researched high-volume YouTube &amp; Google India search tags for Daily Panchang uploads
    /// covering both evening-before ("Kal Ka Panchang") and next-morning ("Aaj Ka Panchang") search waves.
    /// </summary>
    public static readonly IReadOnlyList<string> DefaultPredefinedTags =
    [
        "Aaj Ka Panchang",
        "Kal Ka Panchang",
        "आज का पंचांग",
        "कल का पंचांग",
        "aaj ka choghadiya",
        "kal ka choghadiya",
        "aaj ki tithi",
        "aaj kaun si tithi hai",
        "aaj ka nakshatra",
        "aaj ka shubh muhurat",
        "kal ka shubh muhurat",
        "rahu kaal today",
        "aaj ka rahu kaal",
        "disha shool",
        "brahma muhurat",
        "abhijit muhurat",
        "Hindu Panchang",
        "Daily Panchang",
        "Vedic Panchang",
        "Vrat aur Tyohar",
        "Shorts"
    ];

    public static EcosystemPanchakSignal? ResolvePanchak(EcosystemPanchangSignal p)
    {
        if (p.Panchak is not null)
            return p.Panchak;
        if (!string.IsNullOrWhiteSpace(p.DateKey) && DateOnly.TryParseExact(p.DateKey.Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            return VedicFestivalResolver.ComputePanchakForDate(p.DateKey.Trim());
        return null;
    }

    public static List<string> BuildSearchTags(
        EcosystemPanchangSignal p,
        PanchangDateInfo dateInfo,
        VratSpotlight? vrat,
        IReadOnlyList<string> channelTags,
        IReadOnlyList<string> channelHashtags,
        int maxCount = 26,
        IReadOnlyList<string>? predefinedTags = null,
        EcosystemPanchakSignal? panchak = null)
    {
        var dateSeed = new List<string>();
        if (dateInfo.Date is { } d)
        {
            var mon = EnglishMonths[d.Month].ToLowerInvariant();
            dateSeed.Add($"{d.Day} {mon} {d.Year} ka panchang");
            dateSeed.Add($"{d.Day} {mon} ka panchang");
            dateSeed.Add($"{d.Day} {mon} ko kya tithi hai");
            dateSeed.Add($"Aaj Ka Panchang {d.Day} {EnglishMonths[d.Month]} {d.Year}");
            dateSeed.Add($"{d.Day} {HindiMonths[d.Month]} {d.Year} का पंचांग");
        }

        if (vrat is not null)
            dateSeed.AddRange(vrat.SearchTags);

        var resolvedPanchak = panchak ?? p.Panchak;
        if (resolvedPanchak?.IsActive == true)
        {
            dateSeed.Add("Panchak");
            dateSeed.Add("aaj panchak hai kya");
            dateSeed.Add("Panchak kab hai");
            if (!string.IsNullOrWhiteSpace(resolvedPanchak.TypeName) && !resolvedPanchak.TypeName.Equals("None", StringComparison.OrdinalIgnoreCase))
                dateSeed.Add(resolvedPanchak.TypeName);
            if (!string.IsNullOrWhiteSpace(resolvedPanchak.TypeNameHindi))
                dateSeed.Add(resolvedPanchak.TypeNameHindi);
            dateSeed.Add("पंचक");
        }

        if (!string.IsNullOrWhiteSpace(p.Tithi)) dateSeed.Add(p.Tithi);
        if (!string.IsNullOrWhiteSpace(p.Nakshatra)) dateSeed.Add(p.Nakshatra);

        var pakshaLower = (p.Paksha ?? p.Tithi ?? string.Empty).ToLowerInvariant();
        if (pakshaLower.Contains("shukla", StringComparison.Ordinal))
            dateSeed.Add("shukla paksh kab hai");
        else if (pakshaLower.Contains("krishna", StringComparison.Ordinal))
            dateSeed.Add("krishna paksha");

        var hasCustomPredefined = predefinedTags is { Count: > 0 } && predefinedTags.Any(t => !string.IsNullOrWhiteSpace(t));
        var merged = new List<string>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void TryAdd(string? raw, bool filterPolluted)
        {
            if (merged.Count >= maxCount) return;
            var cleaned = raw?.Trim().TrimStart('#');
            if (string.IsNullOrWhiteSpace(cleaned) || cleaned.Length < 2 || cleaned.Length > 45) return;
            if (filterPolluted && IsPollutedDevotionalTag(cleaned)) return;
            if (!seen.Add(cleaned)) return;

            var candidate = new List<string>(merged) { cleaned };
            if (Publishing.YouTubePublishValidator.TagsLength(candidate) <= Publishing.YouTubePublishValidator.MaxTagsLength)
                merged.Add(cleaned);
            else
                seen.Remove(cleaned);
        }

        foreach (var t in dateSeed)
            TryAdd(t, filterPolluted: false);

        if (hasCustomPredefined)
        {
            foreach (var t in predefinedTags!)
                TryAdd(t, filterPolluted: true);
        }

        foreach (var t in DefaultPredefinedTags)
            TryAdd(t, filterPolluted: false);

        foreach (var t in channelTags.Concat(channelHashtags))
            TryAdd(t, filterPolluted: true);

        return merged;
    }

    public static IReadOnlyList<string> BuildCuratedHashtags(
        PanchangDateInfo dateInfo,
        VratSpotlight? vrat,
        string? channelHashtag,
        bool panchakActive = false)
    {
        var list = new List<string>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void Add(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return;
            var body = new string(raw.Trim().TrimStart('#').Where(char.IsAsciiLetterOrDigit).ToArray());
            if (body.Length < 2 || body.Length > 28) return;
            var tag = "#" + body;
            if (seen.Add(tag) && list.Count < 8) list.Add(tag);
        }

        Add("AajKaPanchang");
        if (!string.IsNullOrWhiteSpace(dateInfo.HashtagDateSlug))
            Add(dateInfo.HashtagDateSlug);
        Add("AajKaChoghadiya");
        if (vrat is not null)
            Add(vrat.HashtagSlug);
        if (panchakActive)
            Add("Panchak");
        Add("ShubhMuhurat");
        Add("RahuKaal");
        Add(!string.IsNullOrWhiteSpace(channelHashtag) ? channelHashtag : "HinduPanchang");
        Add("Shorts");
        return list;
    }

    public static (string BannerTitle, string BannerSubtitle) BuildVideoBannerCopy(
        EcosystemPanchangSignal p,
        PanchangDateInfo dateInfo,
        VratSpotlight? vrat,
        bool isHindi,
        EcosystemPanchakSignal? panchak = null)
    {
        var resolvedPanchak = panchak ?? p.Panchak;
        var panchakOn = resolvedPanchak?.IsActive == true;

        if (!isHindi)
        {
            var enFocus = vrat?.EnglishName ?? p.Tithi;
            var enSub = panchakOn
                ? $"{enFocus} • ⚠️ {resolvedPanchak!.TypeName} • Shubh Muhurat"
                : vrat is not null
                    ? $"{vrat.EnglishName} • Shubh Muhurat • Rahu Kaal"
                    : $"{p.Tithi} • {p.Nakshatra} • Choghadiya";
            return ($"AAJ KA PANCHANG • {dateInfo.ShortEnglishDate.ToUpperInvariant()}", enSub);
        }

        var tithiHi = LocalizeTithiHindi(p.Tithi);
        var focus = vrat?.HindiName ?? tithiHi;
        var title = string.IsNullOrWhiteSpace(dateInfo.HindiWeekday)
            ? $"आज का पंचांग • {dateInfo.HindiDate}"
            : $"आज का पंचांग • {dateInfo.HindiDate} ({dateInfo.HindiWeekday})";
        var subtitle = panchakOn
            ? $"{focus} • ⚠️ {resolvedPanchak!.TypeNameHindi} • शुभ मुहूर्त • राहुकाल"
            : $"{focus} • शुभ मुहूर्त • चौघड़िया • राहुकाल";
        return (title, subtitle);
    }

    public static bool IsPollutedDevotionalTag(string? tag)
    {
        if (string.IsNullOrWhiteSpace(tag)) return false;
        var clean = tag.Trim().TrimStart('#');
        if (NonDevotionalPollutedTags.Contains(clean)) return true;
        var lower = clean.ToLowerInvariant();
        return lower.Contains("dotnet", StringComparison.Ordinal)
            || lower.Contains("keshavsinghworld", StringComparison.Ordinal)
            || lower.Contains("comedy", StringComparison.Ordinal);
    }

    private static string BuildAsciiSlug(string value) =>
        new([.. value.Where(char.IsAsciiLetterOrDigit)]);

    private static string TrimTitle(string input, int maxLen) =>
        input.Length <= maxLen ? input : input[..(maxLen - 1)].TrimEnd(' ', '|', ',', '•', '-') + "…";

    [GeneratedRegex(@"(\d{1,2}:\d{2})\s*(AM|PM)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex TimeRegex();
}
