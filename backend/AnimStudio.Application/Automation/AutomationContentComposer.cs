using System.Text;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Application.Publishing;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

public sealed record ComposedAutomationContent(
    string SourceItemKey,
    string SourceTitle,
    string? SourceSummary,
    string Title,
    string Script,
    string AiVideoPrompt,
    string AiThumbnailPrompt,
    string Description,
    string? PinnedComment,
    IReadOnlyList<string> Tags,
    string? PrimaryDestinationUrl,
    IReadOnlyList<AutomationWebsiteLink> TrackedLinks,
    string? CommunityPostText = null,
    IReadOnlyList<string>? CommunityPollOptions = null,
    string? HeaderBannerText = null,
    string? EventColorHex = null,
    string? EventDateKey = null);

/// <summary>
/// Builds rich bilingual YouTube & Shorts packages (Title, Narration Script, AI Video Prompt,
/// AI Thumbnail Prompt, SEO Description with tracked UTM & funnel links, Pinned Comment, Tags)
/// purely from dynamic live ecosystem signals and Central Admin website/channel metadata.
/// Zero channel URLs or brand constants are hardcoded here.
/// </summary>
public static class AutomationContentComposer
{
    private const int MaxTitleLength = 95;
    private const int MaxTagCount = 26;

    public static IReadOnlyList<ComposedAutomationContent> ComposeForRule(
        AutomationRule rule,
        EcosystemSignalsSnapshot signals,
        StudioEcosystemConfig ecosystem,
        IReadOnlyList<string>? predefinedPanchangTags = null)
    {
        var dateKey = string.IsNullOrWhiteSpace(signals.DateKey)
            ? DateTime.UtcNow.ToString("yyyy-MM-dd")
            : signals.DateKey;

        var isHindi = !string.Equals(rule.Language, "en", StringComparison.OrdinalIgnoreCase);
        var ratioLabel = rule.VideoFormat switch
        {
            AutomationVideoFormat.Wide => "16:9 widescreen cinematic",
            AutomationVideoFormat.CommunityPost => "1:1 square YouTube Community card",
            _ => "9:16 vertical short reel"
        };

        var links = BuildTrackedLinks(rule, signals, ecosystem, dateKey);
        var primaryLink = links.FirstOrDefault()?.TrackedUrl ?? ecosystem.StudioUrl;

        var channelMeta = ResolveChannelMeta(rule, ecosystem);
        var isDevotional = IsDevotionalSourceType(rule.SourceType);
        var baseTags = isDevotional
            ? [.. (channelMeta?.Tags ?? []).Where(t => !PanchangSearchFormatter.IsPollutedDevotionalTag(t))]
            : (channelMeta?.Tags ?? []);
        var baseHashtags = isDevotional
            ? [.. (channelMeta?.Hashtags ?? []).Where(t => !PanchangSearchFormatter.IsPollutedDevotionalTag(t))]
            : (channelMeta?.Hashtags ?? []);

        IReadOnlyList<ComposedAutomationContent> items = rule.SourceType switch
        {
            AutomationSourceType.HinduPanchang when signals.Panchang is { } p =>
                [ComposePanchang(rule, p, signals.UpcomingFestivals, dateKey, links, primaryLink, channelMeta, baseTags, baseHashtags, predefinedPanchangTags, ratioLabel, isHindi)],

            AutomationSourceType.HinduFestival =>
                ComposeFestivals(rule, signals, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi),

            AutomationSourceType.DailyKatha =>
                [ComposeDailyKathaOrFallback(rule, signals.DailyKatha, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.AajKaItihaas when signals.HistoricalIncidents.Count > 0 =>
                ComposeHistorical(rule, signals.HistoricalIncidents, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi),

            AutomationSourceType.Pratiyogita when signals.Competitions.Count > 0 =>
                [ComposePratiyogita(rule, signals.Competitions, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.EcosystemSpotlight =>
                [ComposeEcosystemSpotlight(rule, signals, ecosystem, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.CustomPrompt =>
                [ComposeCustom(rule, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.FunnyComedy =>
                [ComposeFunnyComedy(rule, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.DailyRashifal =>
                ComposeDailyRashifal(rule, signals, links, primaryLink, isHindi),

            AutomationSourceType.DevotionalPrarthana =>
                [ComposeDevotionalPrarthana(rule, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi)],

            AutomationSourceType.CreatorTips =>
                [ComposeCreatorTips(rule, dateKey, links, primaryLink, baseTags, baseHashtags, isHindi)],

            _ => []
        };

        var palette = ProceduralEventPalette.Resolve(rule.SourceType.ToString(), ProceduralSceneTheme.Auto);
        return [.. items.Select(item => EnrichCommunityAndTemplateMetadata(item, rule, palette, dateKey, isHindi))];
    }

    private static bool IsFullStoryMode(AutomationRule rule) =>
        rule.NarrativeMode == AutomationNarrativeMode.FullStory
        || (rule.NarrativeMode != AutomationNarrativeMode.ShortReel
            && (rule.TargetSeconds >= 95 || rule.VideoFormat == AutomationVideoFormat.Wide));

    private static bool IsDevotionalSourceType(AutomationSourceType sourceType) => sourceType is
        AutomationSourceType.HinduPanchang
        or AutomationSourceType.HinduFestival
        or AutomationSourceType.DailyKatha
        or AutomationSourceType.DailyRashifal
        or AutomationSourceType.DevotionalPrarthana;

    private static ComposedAutomationContent ComposePanchang(
        AutomationRule rule,
        EcosystemPanchangSignal p,
        IReadOnlyList<EcosystemFestivalSignal> upcomingFestivals,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        EcosystemChannelItem? channelMeta,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        IReadOnlyList<string>? predefinedPanchangTags,
        string ratioLabel,
        bool isHindi)
    {
        var dateInfo = PanchangSearchFormatter.ParseDateInfo(p.DateKey, p.Vaara);
        var vrat = PanchangSearchFormatter.ResolveTodayVratSpotlight(p, upcomingFestivals, dateInfo);
        var panchak = PanchangSearchFormatter.ResolvePanchak(p);
        var panchakActive = panchak?.IsActive == true;
        var shubhChoghadiya = PanchangSearchFormatter.ExtractTopShubhChoghadiya(p);
        var (dishaHi, dishaRemedyHi) = PanchangSearchFormatter.LocalizeDishaShool(p.DishaShool, dateInfo.Date?.DayOfWeek);
        var abhijitUnavailable = PanchangSearchFormatter.IsAbhijitUnavailable(p.AbhijitMuhurat);

        var hasNextTithi = !string.IsNullOrWhiteSpace(p.NextTithi)
            && !string.Equals(p.NextTithi.Trim(), p.Tithi.Trim(), StringComparison.OrdinalIgnoreCase);
        var tithiHi = PanchangSearchFormatter.LocalizeTithiHindi(p.Tithi);
        var nextTithiHi = hasNextTithi ? PanchangSearchFormatter.LocalizeTithiHindi(p.NextTithi) : string.Empty;
        var nakshatraHi = PanchangSearchFormatter.LocalizeNakshatraHindi(p.Nakshatra);
        var nextNakshatraHi = !string.IsNullOrWhiteSpace(p.NextNakshatra) ? PanchangSearchFormatter.LocalizeNakshatraHindi(p.NextNakshatra) : string.Empty;
        var yogaHi = PanchangSearchFormatter.LocalizeYogaHindi(p.Yoga);
        var karanaHi = PanchangSearchFormatter.LocalizeKaranaHindi(p.Karana);
        var monthHi = PanchangSearchFormatter.LocalizeMonthHindi(p.MonthPurnimanta);
        var pakshaHi = PanchangSearchFormatter.LocalizePakshaHindi(p.Paksha);
        var moonRashiHi = PanchangSearchFormatter.LocalizeRashiHindi(p.MoonSign);
        var tithiEndHi = PanchangSearchFormatter.LocalizeEndTimeHindi(p.TithiEndTime);
        var nakEndHi = PanchangSearchFormatter.LocalizeEndTimeHindi(p.NakshatraEndTime);

        var tithiTitleSuffix = hasNextTithi ? $"{p.Tithi} / {p.NextTithi}" : p.Tithi;
        var tithiDetailHi = string.IsNullOrWhiteSpace(tithiEndHi)
            ? (hasNextTithi ? $"{tithiHi} (उपरांत {nextTithiHi})" : tithiHi)
            : (hasNextTithi ? $"{tithiHi} ({tithiEndHi}, फिर {nextTithiHi})" : $"{tithiHi} ({tithiEndHi})");
        var tithiDetailEn = string.IsNullOrWhiteSpace(p.TithiEndTime)
            ? (hasNextTithi ? $"{p.Tithi} (followed by {p.NextTithi})" : p.Tithi)
            : (hasNextTithi ? $"{p.Tithi} ({p.TithiEndTime}, then {p.NextTithi})" : $"{p.Tithi} ({p.TithiEndTime})");
        var nakDetailHi = string.IsNullOrWhiteSpace(nakEndHi)
            ? nakshatraHi
            : (!string.IsNullOrWhiteSpace(nextNakshatraHi) ? $"{nakshatraHi} ({nakEndHi}, फिर {nextNakshatraHi})" : $"{nakshatraHi} ({nakEndHi})");

        var title = PanchangSearchFormatter.BuildSearchTitle(p, dateInfo, vrat, isHindi, MaxTitleLength);

        var (speakerA, speakerB) = ResolveSpeakerPair(rule, title, null, isHindi);
        var panIndiaRefHi = IsGenericOrDefaultLocation(p.Location) ? "भारतीय मानक समय (IST)" : p.Location.Trim();
        var panIndiaRefEn = IsGenericOrDefaultLocation(p.Location) ? "Pan-India (IST Reference)" : p.Location.Trim();
        var isHindiChar = isHindi && rule.EnableCharacterDialogue;
        var fullStory = IsFullStoryMode(rule);

        var topChoghadiya = shubhChoghadiya.FirstOrDefault();
        var choghadiyaListHi = shubhChoghadiya.Count > 0
            ? string.Join(", ", shubhChoghadiya.Select(c => $"{c.HindiName} ({c.TimeRange})"))
            : string.Empty;
        var choghadiyaListEn = shubhChoghadiya.Count > 0
            ? string.Join(", ", shubhChoghadiya.Select(c => $"{c.EnglishName} ({c.TimeRange})"))
            : string.Empty;

        var shubhMuhuratSpokenHi = abhijitUnavailable
            ? (!string.IsNullOrWhiteSpace(p.AmritKaal) && !string.IsNullOrWhiteSpace(p.VijayaMuhurat)
                ? $"आज {dateInfo.HindiWeekday} को अभिजीत मुहूर्त नहीं है; शुभ कार्य के लिए अमृत काल {p.AmritKaal} और विजय मुहूर्त {p.VijayaMuhurat} श्रेष्ठ हैं"
                : !string.IsNullOrWhiteSpace(p.AmritKaal)
                    ? $"आज {dateInfo.HindiWeekday} को अभिजीत मुहूर्त नहीं है; शुभ कार्य के लिए अमृत काल {p.AmritKaal} और ब्रह्म मुहूर्त {p.BrahmaMuhurat} श्रेष्ठ हैं"
                    : $"आज ब्रह्म मुहूर्त {p.BrahmaMuhurat} अत्यंत शुभ है")
            : $"अभिजीत मुहूर्त {p.AbhijitMuhurat} और ब्रह्म मुहूर्त {p.BrahmaMuhurat} अत्यंत शुभ हैं";

        var choghadiyaSpokenHi = topChoghadiya is not null
            ? $" आज का श्रेष्ठ {topChoghadiya.HindiName} चौघड़िया {topChoghadiya.TimeRange} तक रहेगा।"
            : string.Empty;
        var dishaSpokenHi = !string.IsNullOrWhiteSpace(dishaHi)
            ? $" आज {dishaHi} में दिशा शूल है, आवश्यक यात्रा में {dishaRemedyHi}।"
            : string.Empty;
        var panchakSpokenHi = panchakActive
            ? $" विशेष ध्यान दें — {panchak!.SummaryHindi}"
            : " आज पंचक नहीं है।";
        var panchakSpokenEn = panchakActive
            ? $" Note on Panchak: {panchak!.SummaryEnglish}"
            : " Today is Panchak-free.";
        var panchakCardLineHi = panchakActive
            ? $"• ⚠️ पंचक: {panchak!.TypeNameHindi} ({panchak.StatusBadgeHindi}) — {panchak.SummaryHindi}\n"
            : "• ✅ पंचक: आज पंचक नहीं है\n";
        var vratHookHi = vrat is not null ? $" — आज पावन {vrat.HindiName} का विशेष पर्व है!" : string.Empty;
        var monthPrefixHi = !string.IsNullOrWhiteSpace(monthHi) ? $"{monthHi} " : string.Empty;
        var sutraLine = !string.IsNullOrWhiteSpace(p.DailySanskritSutra)
            ? $"\n[{speakerA}]: (praying) आज का पावन संस्कृत सूत्र याद रखें — {p.DailySanskritSutra}। अर्थात् {p.DailySutraMeaning}"
            : string.Empty;

        string script;
        if (isHindi && !fullStory)
        {
            // High-retention 35-45s Short Reel narration with [SCENE]: transitions for 3D renderers
            // (FlowShortVoiceoverEnricher strips [SCENE]: cleanly before Gemini TTS narration).
            // Place Special Day and Panchak early (right after Tithi/Nakshatra) so they are always spoken prominently and never truncated.
            script = $"""
                [SCENE]: cosmos | dawn | serene
                हर हर महादेव! आइए जानते हैं {dateInfo.HindiDate}, {dateInfo.HindiWeekday} का {panIndiaRefHi} अनुसार संपूर्ण पंचांग और शुभ चौघड़िया{vratHookHi}
                आज {monthPrefixHi}{(string.IsNullOrWhiteSpace(pakshaHi) ? "" : $"{pakshaHi} की ")}{tithiDetailHi} तिथि है। नक्षत्र {nakDetailHi}, योग {yogaHi} और करण {karanaHi} रहेगा।{panchakSpokenHi}
                [SCENE]: temple | dawn | glowing
                भारतीय मानक समय अनुसार सूर्योदय {p.Sunrise} और सूर्यास्त {p.Sunset} पर होगा, जो मुंबई, वाराणसी और बेंगलुरु में कुछ मिनट भिन्न रहता है। {shubhMuhuratSpokenHi}।{choghadiyaSpokenHi}
                राहुकाल {p.RahuKaal} तक रहेगा, इस समय शुभ कार्य टालें।{dishaSpokenHi}
                [SCENE]: river ghat | dawn | peaceful
                {PanchangInviteHi} हर हर महादेव!
                """;
        }
        else if (isHindiChar)
        {
            script = $"""
                [सूत्रधार]: (waving) हर हर महादेव! आज {dateInfo.HindiDate}, {dateInfo.HindiWeekday} को {panIndiaRefHi} के अनुसार नक्षत्र-ग्रहों की स्थिति, पंचक और शुभ मुहूर्त क्या हैं{vratHookHi} आइए गुरु और शिष्य के संवाद से पूरा पंचांग समझते हैं।
                [SCENE]: cosmos | dawn | serene
                [{speakerB}]: (waving) गुरुदेव, आज {dateInfo.HindiDate} को कौन सी पावन तिथि, नक्षत्र और क्या आज पंचक है?
                [{speakerA}]: (proud, book) शुभ दिन! आज {dateInfo.HindiWeekday}, {monthPrefixHi}{pakshaHi} की {tithiDetailHi} तिथि है। नक्षत्र {nakDetailHi}, योग {yogaHi} तथा करण {karanaHi} रहेगा।{panchakSpokenHi}
                [SCENE]: temple | dawn | glowing
                [{speakerB}]: (confused) आचार्य, आज सूर्योदय, शुभ मुहूर्त, चौघड़िया और राहुकाल का समय भी बताइए।
                [{speakerA}]: (pointing, diya) सूर्योदय लगभग {p.Sunrise} व सूर्यास्त {p.Sunset} (IST) रहेगा। {shubhMuhuratSpokenHi}।{choghadiyaSpokenHi} राहुकाल {p.RahuKaal} रहेगा — इस दौरान नया शुभ आरंभ टालें।{dishaSpokenHi}{sutraLine}
                [SCENE]: river ghat | dawn | peaceful
                [सूत्रधार]: (praying) आज की जीवन सीख — समय, तिथि और शुभ मुहूर्त के अनुरूप अनुशासित कर्म करने से हर प्रयास मंगलमय बनता है।
                [{speakerB}]: (waving) {PanchangInviteHi}
                """;
        }
        else if (isHindi)
        {
            script = $"""
                [HOOK 0-4s] हर हर महादेव! आइए जानते हैं {dateInfo.HindiDate}, {dateInfo.HindiWeekday} का संपूर्ण पंचांग और शुभ चौघड़िया{vratHookHi}
                [CORE PANCHANG 4-38s]
                {(vrat is not null ? $"• 🪔 विशेष पर्व / व्रत: {vrat.HindiName} ({vrat.EnglishName})\n" : string.Empty)}• तिथि: {monthPrefixHi}{tithiDetailHi} | पक्ष: {pakshaHi}
                • नक्षत्र: {nakDetailHi} | योग: {yogaHi} | करण: {karanaHi}
                • सूर्योदय (IST): ~{p.Sunrise} | सूर्यास्त: ~{p.Sunset}
                • शुभ मुहूर्त: {shubhMuhuratSpokenHi}
                {(string.IsNullOrWhiteSpace(choghadiyaListHi) ? string.Empty : $"• शुभ चौघड़िया: {choghadiyaListHi}\n")}{panchakCardLineHi}• राहुकाल (अशुभ): {p.RahuKaal}{(string.IsNullOrWhiteSpace(dishaHi) ? string.Empty : $" | दिशा शूल: {dishaHi}")}
                [WEBSITE CTA 38-48s] {PanchangInviteHi}
                """;
        }
        else
        {
            var shubhEn = abhijitUnavailable
                ? $"Abhijit Muhurat is avoided on {dateInfo.EnglishWeekday}; choose Amrit Kaal ({p.AmritKaal}) or Brahma Muhurat ({p.BrahmaMuhurat})."
                : $"Abhijit Muhurat ({p.AbhijitMuhurat}), Brahma Muhurat ({p.BrahmaMuhurat}), and Amrit Kaal ({p.AmritKaal}) are highly auspicious.";
            var choghEn = !string.IsNullOrWhiteSpace(choghadiyaListEn) ? $" Best Shubh Choghadiya: {choghadiyaListEn}." : string.Empty;
            var vratEn = vrat is not null ? $" Today is the sacred special day of {vrat.EnglishName}!" : string.Empty;

            script = fullStory
                ? $"""
                  [Narrator]: Welcome to today's complete Vedic Panchang guide for {dateInfo.EnglishDate} ({dateInfo.EnglishWeekday}, {panIndiaRefEn}).{vratEn}
                  [{speakerB}]: Teacher, what is today's Tithi, Paksha, and Nakshatra for {dateInfo.EnglishDate}?
                  [{speakerA}]: Today is {p.Vaara ?? dateInfo.EnglishWeekday} under Tithi {tithiDetailEn}, Nakshatra {p.Nakshatra}, Yoga {p.Yoga}, and Karana {p.Karana}. Standard IST Sunrise is around {p.Sunrise} and Sunset around {p.Sunset}.
                  [{speakerB}]: Which windows are best for new starts and Choghadiya, and is Panchak or Rahu Kaal active?
                  [{speakerA}]: {shubhEn}{choghEn} Pause important starts during Rahu Kaal ({p.RahuKaal}).{panchakSpokenEn}
                  [Narrator]: Moral of the day — aligning action with mindful timing turns ordinary hours into sacred progress.
                  [{speakerB}]: {PanchangInviteEn}
                  """
                : $"""
                  Namaste! Here is Aaj Ka Panchang for {dateInfo.EnglishDate}, {dateInfo.EnglishWeekday}.{vratEn}
                  Tithi is {tithiDetailEn}, Nakshatra {p.Nakshatra}, Yoga {p.Yoga}, and Karana {p.Karana}.
                  Sunrise is around {p.Sunrise} and Sunset {p.Sunset} IST. {shubhEn}{choghEn}
                  Avoid new beginnings during Rahu Kaal ({p.RahuKaal}).{panchakSpokenEn}
                  {PanchangInviteEn}
                  """;
        }

        var specialVisualClause = vrat is not null ? $", golden special-day highlight badge '{vrat.HindiName}'" : string.Empty;
        var panchakVisualClause = panchakActive
            ? $", crimson alert pill '⚠️ {panchak!.TypeNameHindi} ({panchak.StatusBadgeHindi})'"
            : ", subtle green status badge '✅ पंचक मुक्त'";

        var prompt = ApplyPromptOverride(rule,
            $"Create a devotional luminous {ratioLabel} video with glowing golden temple bells, rising morning Surya rays over sacred Ganga ghats, clean Devanagari/English calendar lower-third cards showing '{dateInfo.HindiDate} {dateInfo.HindiWeekday}', Tithi '{tithiHi}', Nakshatra '{nakshatraHi}', Shubh Choghadiya, Rahu Kaal '{p.RahuKaal}'{specialVisualClause}{panchakVisualClause}. Warm saffron-gold cinematic color grade, calm spiritual flute + tanpura atmosphere, zero modern logos.");

        var thumbFocus = vrat?.HindiName ?? tithiHi;
        var thumbPanchak = panchakActive ? $" & '⚠️ {panchak!.TypeNameHindi}'" : string.Empty;
        var thumbPrompt = $"High-contrast devotional sunrise poster background, radiant temple kalash, warm saffron & gold light, crisp bold text space for '{dateInfo.HindiDate}', '{thumbFocus}'{thumbPanchak}, ultra sharp 4K.";

        var tags = PanchangSearchFormatter.BuildSearchTags(
            p, dateInfo, vrat, baseTags, baseHashtags, MaxTagCount, predefinedPanchangTags, panchak);
        var channelHashtag = baseHashtags.FirstOrDefault()
            ?? (!string.IsNullOrWhiteSpace(channelMeta?.Handle) ? channelMeta.Handle.TrimStart('@') : null)
            ?? (!string.IsNullOrWhiteSpace(rule.TargetChannelHandle) ? rule.TargetChannelHandle.TrimStart('@') : null);
        var curatedHashtags = PanchangSearchFormatter.BuildCuratedHashtags(dateInfo, vrat, channelHashtag, panchakActive);

        var exactTodayFestival = upcomingFestivals?
            .Where(f => string.Equals(f.DateKey, p.DateKey, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(f => f.IsMajorFestival)
            .FirstOrDefault();

        var descBody = new StringBuilder();
        descBody.AppendLine($"🙏 हर हर महादेव! आज का पंचांग / कल का पंचांग — {dateInfo.HindiDate}, {dateInfo.HindiWeekday} ({dateInfo.EnglishDate}, {dateInfo.EnglishWeekday} | {panIndiaRefHi})");
        if (vrat is not null)
        {
            descBody.AppendLine($"🪔 विशेष व्रत / पर्व: {vrat.HindiName} ({vrat.EnglishName})");
            if (!string.IsNullOrWhiteSpace(exactTodayFestival?.Description))
                descBody.AppendLine($"   महत्व: {exactTodayFestival.Description.Trim()}");
        }
        if (!string.IsNullOrWhiteSpace(p.VikramSamvat) || !string.IsNullOrWhiteSpace(monthHi))
            descBody.AppendLine($"📆 विक्रम संवत: {p.VikramSamvat ?? "2083"} | मास: {(string.IsNullOrWhiteSpace(monthHi) ? p.MonthPurnimanta : monthHi)} | पक्ष: {(string.IsNullOrWhiteSpace(pakshaHi) ? p.Paksha : pakshaHi)}");
        descBody.AppendLine($"🔱 तिथि: {tithiDetailHi} ({tithiDetailEn})");
        descBody.AppendLine($"⭐ नक्षत्र: {nakDetailHi} | योग: {yogaHi} | करण: {karanaHi}");
        var moonPart = !string.IsNullOrWhiteSpace(moonRashiHi) ? $" | 🌙 चंद्र राशि: {moonRashiHi}" : string.Empty;
        descBody.AppendLine($"🌅 सूर्योदय (IST): ~{p.Sunrise} | सूर्यास्त: ~{p.Sunset}{moonPart}");
        var abhijitDesc = abhijitUnavailable
            ? $"अभिजीत: आज ({dateInfo.HindiWeekday}) वर्जित"
            : $"अभिजीत मुहूर्त: {p.AbhijitMuhurat}";
        var extraShubh = new List<string> { abhijitDesc };
        if (!string.IsNullOrWhiteSpace(p.BrahmaMuhurat)) extraShubh.Add($"ब्रह्म मुहूर्त: {p.BrahmaMuhurat}");
        if (!string.IsNullOrWhiteSpace(p.AmritKaal)) extraShubh.Add($"अमृत काल: {p.AmritKaal}");
        if (!string.IsNullOrWhiteSpace(p.VijayaMuhurat)) extraShubh.Add($"विजय मुहूर्त: {p.VijayaMuhurat}");
        if (!string.IsNullOrWhiteSpace(p.GodhuliMuhurat)) extraShubh.Add($"गोधूलि मुहूर्त: {p.GodhuliMuhurat}");
        descBody.AppendLine($"✨ शुभ मुहूर्त — {string.Join(" | ", extraShubh)}");
        if (!string.IsNullOrWhiteSpace(choghadiyaListHi))
            descBody.AppendLine($"🕰️ आज का शुभ चौघड़िया (दिन): {choghadiyaListHi}");
        var ashubhParts = new List<string> { $"राहुकाल: {p.RahuKaal}" };
        if (!string.IsNullOrWhiteSpace(p.Yamaganda)) ashubhParts.Add($"यमगण्ड: {p.Yamaganda}");
        if (!string.IsNullOrWhiteSpace(p.GulikaKaal)) ashubhParts.Add($"गुलिक काल: {p.GulikaKaal}");
        descBody.AppendLine($"⛔ अशुभ समय — {string.Join(" | ", ashubhParts)}");
        if (!string.IsNullOrWhiteSpace(dishaHi))
            descBody.AppendLine($"🧭 दिशा शूल: {dishaHi} (उपाय: {dishaRemedyHi})");
        if (panchakActive)
        {
            descBody.AppendLine($"⚠️ पंचक स्थिति: {panchak!.TypeNameHindi} ({panchak.TypeName}) — {panchak.SummaryHindi}");
            if (!string.IsNullOrWhiteSpace(panchak.StartDateDisplay) && !string.IsNullOrWhiteSpace(panchak.EndDateDisplay))
                descBody.AppendLine($"   प्रारंभ (Begins): {panchak.StartDateDisplay}, {panchak.StartTimeDisplay} | समाप्ति (Ends): {panchak.EndDateDisplay}, {panchak.EndTimeDisplay}");
            if (!string.IsNullOrWhiteSpace(panchak.GuidanceHindi))
                descBody.AppendLine($"   मार्गदर्शन: {panchak.GuidanceHindi}");
        }
        else if (panchak is not null)
        {
            descBody.AppendLine($"✅ पंचक स्थिति: {panchak.SummaryHindi}");
            if (!string.IsNullOrWhiteSpace(panchak.StartDateDisplay) && !string.IsNullOrWhiteSpace(panchak.EndDateDisplay))
                descBody.AppendLine($"   आगामी पंचक ({panchak.TypeNameHindi}): {panchak.StartDateDisplay}, {panchak.StartTimeDisplay} से {panchak.EndDateDisplay}, {panchak.EndTimeDisplay} तक");
        }
        else if (!string.IsNullOrWhiteSpace(p.PanchakStatus) && !p.PanchakStatus.Contains("None", StringComparison.OrdinalIgnoreCase))
        {
            descBody.AppendLine($"⚠️ पंचक स्थिति: {p.PanchakStatus}");
        }
        else
        {
            descBody.AppendLine("✅ पंचक स्थिति: आज पंचक नहीं है (Panchak Free)");
        }
        if (!string.IsNullOrWhiteSpace(p.DailySanskritSutra))
            descBody.AppendLine($"📜 सुभाषित: {p.DailySanskritSutra} — {p.DailySutraMeaning}");
        descBody.AppendLine();
        descBody.AppendLine("📌 इस पंचांग वीडियो में जानें (Topics Covered):");
        descBody.AppendLine($"• {dateInfo.EnglishDate} ({dateInfo.HindiDate}) का संपूर्ण पंचांग — Aaj Ka Panchang & Kal Ka Panchang");
        descBody.AppendLine($"• आज की तिथि, पक्ष, नक्षत्र, योग, करण व चंद्र राशि (Aaj Ki Tithi, Aaj Kaun Si Tithi Hai, Nakshatra)");
        descBody.AppendLine($"• आज का शुभ मुहूर्त — ब्रह्म मुहूर्त, अभिजीत मुहूर्त, अमृत काल व दिन का शुभ चौघड़िया (Shubh Muhurat & Choghadiya)");
        descBody.AppendLine($"• अशुभ समय — राहुकाल, यमगण्ड, गुलिक काल, पंचक विचार और दिशा शूल का उपाय (Aaj Ka Rahu Kaal & Disha Shool, Panchak)");
        if (vrat is not null)
            descBody.AppendLine($"• आज का विशेष पर्व / व्रत: {vrat.HindiName} ({vrat.EnglishName}) — महत्व व शुभ संयोग");
        descBody.AppendLine($"• आज पंचक है या नहीं — पंचक प्रारंभ व समाप्ति समय (Panchak Dates & Timings)");
        descBody.AppendLine($"• सूर्योदय-सूर्यास्त (IST) एवं व्रत-त्योहार जानकारी (Sunrise, Sunset, Hindu Calendar & Vrat Tyohar)");
        descBody.AppendLine($"ℹ️ नोट: सभी समय भारतीय मानक समय (IST) के अनुसार हैं; शहर अनुसार सूर्योदय व चौघड़िया में कुछ मिनट का अंतर रहता है — अपने शहर के सटीक समय के लिए नीचे वेबसाइट लिंक खोलें।");

        var subscribeHandle = !string.IsNullOrWhiteSpace(channelMeta?.Handle)
            ? "@" + channelMeta.Handle.TrimStart('@')
            : (!string.IsNullOrWhiteSpace(rule.TargetChannelHandle)
                ? "@" + rule.TargetChannelHandle.TrimStart('@')
                : "@OmkarShivBhakti");
        var subscribeName = channelMeta?.Name ?? rule.TargetChannelTitle ?? "OMKAR SHIV Bhakti";
        // Use handle mention (not a 5th URL) so external URLs stay strictly within the 4-link YouTube anti-spam cap
        // while keeping Panchang, Social website, Hub, and Studio links clickable!
        var subscribeLine = $"🔔 रोज़ाना पंचांग, चौघड़िया व व्रत अपडेट के लिए {subscribeName} ({subscribeHandle}) को Subscribe करें!";

        var description = BuildDescription(
            rule,
            descBody.ToString().Trim(),
            links,
            tags,
            curatedHashtags,
            subscribeLine);

        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(isHindi
                ? $"🙏 हर हर महादेव! {dateInfo.HindiDate} ({dateInfo.HindiWeekday}) का अपने शहर के अनुसार लाइव पंचांग, चौघड़िया, होरा और राशिफल यहाँ देखें 👇\n🔗 {primaryLink}\n\nकमेंट में 'हर हर महादेव' लिखें!"
                : $"🙏 Check {dateInfo.EnglishDate} full Choghadiya, city-wise Panchang & Festival calendar here 👇\n🔗 {primaryLink}",
                links)
            : null;

        var bannerCopy = PanchangSearchFormatter.BuildVideoBannerCopy(p, dateInfo, vrat, isHindi, panchak);
        var panchakSummaryTag = panchakActive ? $" • ⚠️ {panchak!.TypeNameHindi}" : string.Empty;
        var sourceSummary = $"{dateInfo.HindiWeekday} • {tithiDetailHi} • {nakshatraHi}"
            + (vrat is not null ? $" • 🪔 {vrat.HindiName}" : string.Empty)
            + panchakSummaryTag;

        return new ComposedAutomationContent(
            $"panchang:{dateKey}",
            $"Panchang {p.DateKey} - {tithiTitleSuffix}",
            sourceSummary,
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links,
            HeaderBannerText: bannerCopy.BannerTitle,
            EventDateKey: p.DateKey);
    }

    private static IReadOnlyList<ComposedAutomationContent> ComposeFestivals(
        AutomationRule rule,
        EcosystemSignalsSnapshot signals,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        if (!DateOnly.TryParse(dateKey, out var targetDate)) targetDate = DateOnly.FromDateTime(DateTime.UtcNow);
        var lead = Math.Clamp(rule.FestivalLeadDays, 0, 7);

        var matching = signals.UpcomingFestivals
            .Where(f => DateOnly.TryParse(f.DateKey, out var fDate)
                        && fDate >= targetDate
                        && fDate <= targetDate.AddDays(lead))
            .OrderByDescending(f => f.IsMajorFestival)
            .ThenBy(f => f.DateKey)
            .Take(2)
            .ToList();

        if (matching.Count == 0) return [];

        return [.. matching.Select(f =>
        {
            var isToday = string.Equals(f.DateKey, dateKey, StringComparison.OrdinalIgnoreCase);
            var festLinks = isToday ? links : RetargetLinksDate(links, dateKey, f.DateKey);
            var festPrimaryLink = festLinks.FirstOrDefault()?.TrackedUrl ?? primaryLink;
            var whenLabel = isToday ? (isHindi ? "आज" : "Today") : f.DateKey;
            var displayHindiName = LocalizeFestivalHindiLabel(!string.IsNullOrWhiteSpace(f.NameHindi) ? f.NameHindi : f.NameEnglish);
            var displayName = !string.IsNullOrWhiteSpace(f.NameEnglish) ? $"{displayHindiName} ({f.NameEnglish})" : displayHindiName;

            var title = isHindi
                ? Truncate($"{whenLabel} {displayHindiName} | व्रत विधि, शुभ मुहूर्त व पूजा नियम", MaxTitleLength)
                : Truncate($"{whenLabel}: {f.NameEnglish} | Puja Vidhi, Significance & Auspicious Time", MaxTitleLength);

            var (festA, festB) = ResolveSpeakerPair(rule, title, null, isHindi);
            var festFull = IsFullStoryMode(rule);
            var isVaikunthaFest = f.NameEnglish.Contains("Vaikuntha Chaturdashi", StringComparison.OrdinalIgnoreCase)
                || f.NameEnglish.Contains("Harihar", StringComparison.OrdinalIgnoreCase)
                || f.NameHindi.Contains("वैकुंठ चतुर्दशी", StringComparison.OrdinalIgnoreCase)
                || f.NameHindi.Contains("हरिहर", StringComparison.OrdinalIgnoreCase);
            var festDescHi = LocalizeBriefSummaryHindi(f.Description, $"{f.NameHindi} हमें भक्ति, संयम और सकारात्मक ऊर्जा से जोड़ता है।");
            var festVidhiHi = LocalizeBriefSummaryHindi(f.RitualsAndPujaVidhi ?? f.FastingRules, "प्रातः स्नान करके दीप प्रज्वलन करें, श्रद्धा से अर्घ्य और आरती करें तथा सात्विक आचरण रखें।");
            var script = isHindi && rule.EnableCharacterDialogue
                ? (isVaikunthaFest
                    ? $"""
                       [CAST]: भगवान श्रीहरि विष्णु | divine | radiant azure silk dhoti, pitambara, glittering kiritamukut crown, golden vanamala, sudarshana chakra
                       [CAST]: भगवान शिव | divine | vibhuti sacred ash skin, crescent moon jata crown, tiger-skin drape, vasuki naga, golden trishul
                       [SCENE]: temple | night | glowing | IMAGE: sacred Kashi Vishwanath stone sanctum bathed in golden lotus glow and brass diyas around black Shivling
                       [सूत्रधार]: (waving, wide) {whenLabel} ({f.DateKey}) कार्तिक शुक्ल चतुर्दशी — पावन वैकुंठ चतुर्दशी एवं हरिहर मिलन का महापर्व है! आज की रात हरि और हर के अद्भुत प्रेम व १,००० स्वर्ण कमलों की कथा का स्मरण होता है।
                       [भगवान श्रीहरि विष्णु]: (praying, lotus, closeup) हे काशी विश्वनाथ महादेव! आज कार्तिक शुक्ल चतुर्दशी को मैं मणिकर्णिका स्नान करके सहस्र स्वर्ण कमलों से आपकी आराधना करता हूँ — पर अंतिम १,०००वाँ कमल कहाँ गया? मेरी आराधना अधूरी नहीं रहेगी — संसार मुझे कमलनयन कहता है, मैं अपना नेत्र ही अर्पित करता हूँ!
                       [भगवान शिव]: (proud, trishul, reactionZoom) ठहरो मेरे प्रिय हरि! आपके प्रेम ने तीनों लोकों को धन्य कर दिया। आज से आप संपूर्ण जगत में कमलनयन कहलाएंगे — और धर्म की रक्षा के लिए मैं आपको अजेय सुदर्शन चक्र प्रदान करता हूँ!
                       [भगवान श्रीहरि विष्णु]: (blessing, chakra, twoShot) आज से काशी व उज्जैन सहित संपूर्ण सृष्टि में जो भक्त हरि को बेलपत्र और शिव को तुलसी अर्पित कर १४ दीप जलाएगा, उसके लिए वैकुंठ के द्वार खुल जाएंगे!
                       [सूत्रधार]: (aarti, diya, wide) पूजा विधि: आज रात्रि निशीथ काल में भगवान विष्णु व शिव की संयुक्त पूजा करें, शिव को तुलसी व विष्णु को बेलपत्र चढ़ाएं तथा १४ घी के दीप जलाएं। {BuildSpokenPortalInvite(true, "पंचांग डॉट केशवसिंह डॉट इन", "वैकुंठ चतुर्दशी संपूर्ण कथा, निशीथ मुहूर्त और आरती")}
                       """
                    : festFull
                    ? $"""
                       [SCENE]: temple | sunset | glowing
                       [सूत्रधार]: (waving, wide) {whenLabel} ({f.DateKey}) को संपूर्ण भारत में {displayName} का पावन पर्व मनाया जा रहा है। आइए जानते हैं इसकी पौराणिक पृष्ठभूमि, संपूर्ण पूजा विधि और आध्यात्मिक संदेश।
                       [{festB}]: (praying, diya) जय श्री हरि पंडित जी! {displayName} किस वैदिक तिथि को आता है और इसके पीछे की कथा व महत्व क्या है?
                       [{festA}]: (proud, book) शुभ कल्याण हो! यह पर्व {f.Tithi ?? "पावन तिथि"} ({f.MonthVedic ?? "वैदिक मास"}) में आता है। {festDescHi}
                       [SCENE]: river ghat | dawn | peaceful
                       [{festB}]: (aarti, diya) घर में भक्ति व श्रद्धा के साथ पूजा और व्रत किस विधि से करना चाहिए?
                       [{festA}]: (praying) {festVidhiHi}
                       [SCENE]: temple | night | radiant
                       [{festB}]: (confused) पंडित जी, इस पर्व का मुख्य जीवन संदेश क्या है जो हर परिवार को अपनाना चाहिए?
                       [{festA}]: (praying, closeUpSpeaker) हर व्रत-त्योहार हमें संयम, कृतज्ञता, परोपकार और सत्य के मार्ग पर स्थिर रहने की प्रेरणा देता है।
                       [सूत्रधार]: (praying, wide) आज की सीख — जब पर्व बाहरी उत्सव के साथ भीतर करुणा और अनुशासन जगाए, तभी सच्चा आशीर्वाद प्राप्त होता है। {BuildSpokenPortalInvite(true, "पंचांग डॉट केशवसिंह डॉट इन", "संपूर्ण व्रत कथा, पूजा विधि, आरती और दैनिक राशिफल")}
                       """
                    : $"""
                       [SCENE]: temple | sunset | glowing
                       [सूत्रधार]: (waving, wide) {whenLabel} ({f.DateKey}) को {displayName} का पावन पर्व है — आइए जानें इसका महत्व व पूजा विधि।
                       [{festB}]: (aarti, diya) हर हर महादेव पंडित जी! {displayName} का विशेष पौराणिक महत्व क्या है?
                       [{festA}]: (proud, book) यह पर्व {f.Tithi ?? "पावन तिथि"} ({f.MonthVedic ?? "वैदिक मास"}) में आता है। {festDescHi}
                       [SCENE]: forest ashram | dawn | peaceful
                       [{festB}]: (praying) आज पूजा और व्रत किस विधि से करना सबसे फलदायी रहेगा?
                       [{festA}]: (praying, diya) {festVidhiHi}
                       [सूत्रधार]: (praying, wide) जीवन सीख — श्रद्धा, संयम और सद्भावना से मनाया गया पर्व पूरे परिवार में मंगल लाता है। {BuildSpokenPortalInvite(true, "पंचांग डॉट केशवसिंह डॉट इन", "पूरी व्रत कथा, पारण समय और दैनिक राशिफल")}
                       """)
                : isHindi
                    ? $"""
                       [HOOK 0-4s] जय श्री हरि! {whenLabel} ({f.DateKey}) को पावन पर्व {displayName} है। आइए जानते हैं इसकी सरल पूजा विधि और विशेष लाभ।
                       [BODY 4-40s]
                       • पावन तिथि: {f.Tithi ?? "पवित्र तिथि"} ({f.MonthVedic ?? "वैदिक मास"})
                       • महत्व: {f.Description}
                       • पूजा व व्रत नियम: {f.RitualsAndPujaVidhi ?? f.FastingRules ?? "प्रातः स्नान के बाद दीप प्रज्वलन और भगवान का स्मरण करें।"}
                       [MORAL] सीख — भक्ति, संयम और करुणा हर पर्व को सार्थक बनाते हैं।
                       [WEBSITE CTA 40-52s] {BuildSpokenPortalInvite(true, "पंचांग डॉट केशवसिंह डॉट इन", "पूरी व्रत कथा, आरती, पारण समय और राशिफल")}
                       """
                    : $"""
                       [HOOK 0-4s] {whenLabel} marks the sacred occasion of {displayName}! Let us explore its story, rituals, and lasting wisdom.
                       [BODY 4-40s]
                       • Sacred Tithi: {f.Tithi ?? "Auspicious Vedic Date"} ({f.MonthVedic ?? "Hindu Calendar"})
                       • Why it matters: {f.Description}
                       • Puja Vidhi & Observance: {f.RitualsAndPujaVidhi ?? f.FastingRules ?? "Morning prayers, diya lighting, and mindful charity."}
                       [MORAL] Takeaway — Sacred festivals remind us to cultivate gratitude, discipline, and kindness toward all beings.
                       [WEBSITE CTA 40-52s] {BuildSpokenPortalInvite(false, "panchang dot keshavsingh dot in", "complete Puja Vidhi, Vrat Katha, and daily Rashifal")}
                       """;

            var prompt = ApplyPromptOverride(rule,
                $"Create a serene devotional {ratioLabel} featuring '{f.NameEnglish}', traditional diyas, marigold garlands, sacred temple sanctum glow, gentle incense smoke, traditional oil-painting + cinematic light beams celebrating '{displayName}'.");

            var thumbPrompt = $"Vibrant Hindu festival artwork for {f.NameEnglish}, glowing diyas, sacred deity aura, bold space for '{f.NameHindi}' & '{f.DateKey}'.";

            var extraFestTags = isVaikunthaFest
                ? (string[])["Harihar Milan Kaise Kiya Jata Hai", "Harihar Milan Kis Din Hai", "Harihar Milan Kab Hai", "Vaikuntha Chaturdashi 2026", "Vaikuntha Chaturdashi Puja Vidhi", "Harihar Milan Katha"]
                : [];
            var tags = MergeTags([f.NameEnglish, f.NameHindi, .. extraFestTags, f.Category ?? "Hindu Festival", "Vrat Vidhi", "Puja Muhurat", "Hindu Calendar", "Sanatan"], baseTags, baseHashtags);
            var description = BuildDescription(rule,
                $"🪔 पर्व / Festival: {displayName}\n" +
                $"📆 दिनांक: {f.DateKey} | तिथि: {f.Tithi ?? "विशेष"}\n" +
                $"📖 महत्व: {f.Description}\n" +
                (!string.IsNullOrWhiteSpace(f.RitualsAndPujaVidhi) ? $"🙏 पूजा विधि: {f.RitualsAndPujaVidhi}\n" : string.Empty) +
                (!string.IsNullOrWhiteSpace(f.FastingRules) ? $"✨ नियम: {f.FastingRules}" : string.Empty),
                festLinks, tags);

            var comment = rule.IncludePinnedComment
                ? BuildPinnedComment($"🪔 {displayName} की संपूर्ण पूजा विधि और शुभ मुहूर्त यहाँ देखें 👇\n🔗 {festPrimaryLink}", festLinks)
                : null;

            return new ComposedAutomationContent(
                $"festival:{f.DateKey}:{f.Id}",
                displayName,
                f.Description,
                title, script.Trim(), prompt, thumbPrompt, description, comment, tags, festPrimaryLink, festLinks, EventDateKey: f.DateKey);
        })];
    }

    private static ComposedAutomationContent ComposeDailyKathaOrFallback(
        AutomationRule rule,
        EcosystemDailyKathaSignal? upstreamKatha,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var isShortReel = rule.VideoFormat == AutomationVideoFormat.Vertical
            && !IsFullStoryMode(rule)
            && rule.TargetSeconds <= 180;
        var hasFestivalKatha = upstreamKatha is not null
            && (string.Equals(upstreamKatha.Id, "katha-vaikuntha", StringComparison.OrdinalIgnoreCase)
                || string.Equals(upstreamKatha.Id, "katha-dev-deepawali", StringComparison.OrdinalIgnoreCase));

        // Use curated daily rotating Granth story (Shiv -> Hanuman -> Vishnu -> Ram -> Geeta) whenever
        // upstream Panchang API timed out or the rule specifies a Granth DeityFocus ("auto", "shiv", etc.)!
        if (upstreamKatha is null || (!string.IsNullOrWhiteSpace(rule.DeityFocus) && !hasFestivalKatha))
        {
            var entry = DailyGranthKathaCatalog.SelectForRule(rule.DeityFocus, dateKey, isShortReel);
            var fallbackTitle = isShortReel
                ? Truncate(entry.ShortTitleHindi, MaxTitleLength)
                : Truncate(entry.TitleHindi, MaxTitleLength);
            var fallbackScript = (isShortReel ? entry.ShortBodyScriptHindi : entry.LongBodyScriptHindi).Trim();
            var granthSignal = new EcosystemDailyKathaSignal(
                Id: $"granth-{(isShortReel ? "short" : "long")}-{entry.DeityKey}",
                Title: fallbackTitle,
                DeityOrSage: isHindi ? entry.DeityHindi : entry.DeityEnglish,
                StorySummary: entry.StorySummaryHindi,
                MoralTeaching: entry.MoralHindi,
                SanskritMantra: entry.Mantra,
                IsVerified: true,
                SourceName: entry.GranthSource);

            if (isHindi)
            {
                var formatTag = isShortReel ? "Shorts" : "Full Katha Video";
                var tags = MergeTags(
                    [entry.DeityEnglish, entry.DeityHindi, entry.SpeakerA, entry.SpeakerB, entry.GranthSource, "Pauranik Katha", "Granth Story", "Sanatan Dharma", formatTag],
                    baseTags, baseHashtags);
                var prompt = ApplyPromptOverride(rule, $"{entry.VisualPrompt} | {ratioLabel} classical Indian devotional animation, expressive characters, zero text watermarks.");
                var thumbPrompt = $"High-contrast classical Indian devotional artwork of {entry.DeityEnglish} ({entry.SpeakerA} and {entry.SpeakerB}), glowing temple horizon, clear dark space on left for bold gold Hindi title, zero text";
                var description = BuildDescription(rule,
                    $"📿 आज की ग्रंथ कथा ({entry.GranthSource}): {fallbackTitle}\n" +
                    $"🙏 पात्र: {entry.SpeakerA} एवं {entry.SpeakerB}\n" +
                    $"❓ {entry.HookHindi}\n" +
                    $"{entry.StorySummaryHindi}\n\n" +
                    $"💡 जीवन सीख: {entry.MoralHindi}\n" +
                    $"🕉️ पावन मंत्र: {entry.Mantra}",
                    links, tags);
                var comment = rule.IncludePinnedComment
                    ? BuildPinnedComment($"🙏 {entry.Mantra} • स्रोत: {entry.GranthSource}\nसंपूर्ण कथा एवं आज का पंचांग देखें 👇\n🔗 {primaryLink}", links)
                    : null;
                var sourceKey = isShortReel ? $"katha-short:{dateKey}:{entry.DeityKey}" : $"katha-long:{dateKey}:{entry.DeityKey}";
                return new ComposedAutomationContent(
                    sourceKey,
                    fallbackTitle,
                    $"{entry.GranthSource} — {entry.MoralHindi}",
                    fallbackTitle, fallbackScript, prompt, thumbPrompt, description, comment, tags, primaryLink, links);
            }

            return ComposeDailyKatha(rule, granthSignal, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi);
        }

        return ComposeDailyKatha(rule, upstreamKatha, dateKey, links, primaryLink, baseTags, baseHashtags, ratioLabel, isHindi);
    }

    private static ComposedAutomationContent ComposeDailyKatha(
        AutomationRule rule,
        EcosystemDailyKathaSignal k,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var (speakerA, speakerB) = ResolveSpeakerPair(rule, k.Title, k.DeityOrSage, isHindi);
        string title;
        string script;

        if (isHindi)
        {
            (title, script) = BuildHindiKathaPackage(rule, k, dateKey, primaryLink, speakerA, speakerB);
        }
        else
        {
            title = Truncate($"{k.Title} | Sacred Story of {k.DeityOrSage} & Daily Wisdom", MaxTitleLength);
            var mantraEn = k.SanskritMantra ?? "Om Namo Bhagavate Vasudevaya";
            var moralEn = k.MoralTeaching ?? "Faith anchored in dharma and perseverance brings clarity and divine grace.";
            script = IsFullStoryMode(rule)
                ? $"""
                   [Narrator]: Before the legend begins, let us step into the world of {k.Title} ({k.DeityOrSage}) — why it began and how one moment of resolve changed destiny forever.
                   [{speakerA}]: {k.StorySummary}
                   [{speakerB}]: Yet when hardship appears and no earthly comfort remains, what truly guides a seeker forward?
                   [{speakerA}]: Surrender without bitterness, courage without pride, and unwavering remembrance of the Divine.
                   [{speakerB}]: Meditate deeply upon the sacred chant — {mantraEn}.
                   [{speakerA}]: Steadfast devotion opens doors no obstacle in all the worlds can shut.
                   [Narrator]: Moral of the story — {moralEn} Reflect gently on how this timeless lesson speaks to your own challenges today.
                   [{speakerB}]: {BuildSpokenPortalInvite(false, "panchang dot keshavsingh dot in", "complete Pauranik Kathas, daily Panchang, and Rashifal")}
                   """
                : $"""
                   [Narrator]: Today we bring you a living sacred story — {k.Title}.
                   [{speakerA}]: {k.StorySummary}
                   [{speakerB}]: Remember the timeless lesson: {moralEn}
                   [{speakerA}]: Chant together with devotion — {mantraEn}.
                   [Narrator]: Moral — {moralEn} {BuildSpokenPortalInvite(false, "panchang dot keshavsingh dot in", "full sacred stories, Panchang, and daily Rashifal")}
                   """;
        }

        var visualSubject = string.IsNullOrWhiteSpace(k.DeityOrSage) ? speakerA : k.DeityOrSage;
        var isVaikunthaPrompt = $"{k.Title} {k.DeityOrSage}".Contains("Vaikuntha", StringComparison.OrdinalIgnoreCase)
            || $"{k.Title} {k.DeityOrSage}".Contains("Harihar", StringComparison.OrdinalIgnoreCase)
            || $"{k.Title} {k.DeityOrSage}".Contains("वैकुंठ", StringComparison.Ordinal)
            || $"{k.Title} {k.DeityOrSage}".Contains("हरिहर", StringComparison.Ordinal);
        var prompt = ApplyPromptOverride(rule,
            isVaikunthaPrompt
                ? $"Create an attractive classical Indian multi-scene spiritual animation in {ratioLabel} depicting '{k.Title}' with Lord Vishnu ({speakerA}) and Lord Shiva ({speakerB}): act 1 radiant golden Vaikuntha gateway & Manikarnika Ganga Ghat in Kashi at sunrise with floating brass diyas, act 2 Kashi Vishwanath temple sanctum where azure four-armed Lord Vishnu offers 1,000 golden lotuses to the Shivling and raises his hand to offer his lotus-eye, act 3 blazing manifestation of ash-smeared Lord Shiva with crescent moon jata & trishul stopping Vishnu's hand in Harihar Milan, embracing and bestowing the spinning golden Sudarshana Chakra amidst showering Tulsi and Belpatra petals. Expressive 3D mythology characters, zero text watermarks."
                : $"Create an attractive classical Indian multi-scene spiritual animation in {ratioLabel} depicting '{k.Title}' with characters {speakerA} and {speakerB} ({visualSubject}): act 1 sacred Madhuvan forest ashram at dawn with lotus pond and swaying temple bells, act 2 radiant guru-shishya mantra initiation with golden light orbs, act 3 steadfast tapasya glow culminating in eternal starlight & flower petals blessing. Expressive talking characters, rich depth, zero text watermarks.");

        var thumbPrompt = $"Epic Indian devotional artwork with {speakerA} and {speakerB}, golden celestial glow and sacred temple horizon, crisp dark vignette space on the left for large gold Hindi headline, zero text";
        var formatTag = IsFullStoryMode(rule) || rule.VideoFormat == AutomationVideoFormat.Wide ? "Full Katha Video" : "Shorts";
        var vaikunthaSearchTags = isVaikunthaPrompt
            ? (string[])["Harihar Milan Kaise Kiya Jata Hai", "Harihar Milan Kab Hai 2026", "Harihar Milan Kis Din Hai", "Vaikuntha Chaturdashi Katha", "Vaikuntha Chaturdashi Puja Vidhi", "Kashi 1000 Lotus Story", "Kamalnayan Vishnu"]
            : [];
        var tags = MergeTags([visualSubject, speakerA, speakerB, .. vaikunthaSearchTags, "Vedic Katha", "Pauranik Katha", "Hindi Kahani", "Sanatan Wisdom", "Daily Katha", formatTag], baseTags, baseHashtags);
        var hindiSummary = isHindi ? LocalizeBriefSummaryHindi(k.StorySummary, $"{speakerA} और {speakerB} की पावन भक्ति कथा।") : k.StorySummary;
        var hindiMoral = isHindi ? LocalizeBriefSummaryHindi(k.MoralTeaching, "सच्ची भक्ति और दृढ़ संकल्प से ईश्वर अवश्य दर्शन देते हैं।") : (k.MoralTeaching ?? string.Empty);
        var searchVidhiBlock = isVaikunthaPrompt
            ? "\n🪔 हरिहर मिलन और वैकुंठ चतुर्दशी कब व कैसे मनाएं (Puja Vidhi):\n• तिथि: कार्तिक शुक्ल चतुर्दशी (23 नवंबर 2026)\n• पूजा विधि: निशीथ काल में भगवान श्रीहरि विष्णु व भगवान शिव की संयुक्त पूजा करें, शिव को प्रिय तुलसी व विष्णु को प्रिय बेलपत्र अर्पित करें तथा 14 घी के दीपक प्रज्वलित करें।\n"
            : string.Empty;
        var description = BuildDescription(rule,
            $"📿 आज की पावन कथा: {title}\n" +
            $"🙏 पात्र: {speakerA} व {speakerB}\n" +
            $"{hindiSummary}" +
            $"{searchVidhiBlock}\n" +
            (!string.IsNullOrWhiteSpace(hindiMoral) ? $"💡 जीवन संदेश: {hindiMoral}\n" : string.Empty) +
            (!string.IsNullOrWhiteSpace(k.SanskritMantra) ? $"🕉️ पावन मंत्र: {k.SanskritMantra}" : string.Empty),
            links, tags);

        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment($"🙏 {k.SanskritMantra ?? "ॐ नमो भगवते वासुदेवाय"}\nसंपूर्ण पौराणिक कथा व आज का पंचांग पढ़ने के लिए 👇\n🔗 {primaryLink}", links)
            : null;

        var kathaSourceKey = string.Equals(k.Id, "katha-vaikuntha", StringComparison.OrdinalIgnoreCase)
            || string.Equals(k.Id, "katha-dev-deepawali", StringComparison.OrdinalIgnoreCase)
            ? $"katha:{dateKey}:{k.Id}"
            : $"katha:{dateKey}";

        return new ComposedAutomationContent(
            kathaSourceKey,
            k.Title,
            $"{k.DeityOrSage} — {hindiMoral}",
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static IReadOnlyList<ComposedAutomationContent> ComposeHistorical(
        AutomationRule rule,
        IReadOnlyList<EcosystemHistoricalSignal> incidents,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var leadIncident = incidents[0];
        var secondary = incidents.Skip(1).Take(2).ToList();
        var bulletSummary = string.Join("\n", incidents.Take(3).Select(i => $"• {i.Year}: {i.Title} — {i.Description}"));

        var title = isHindi
            ? Truncate($"आज का इतिहास ({dateKey}) | {leadIncident.Year}: {leadIncident.Title}", MaxTitleLength)
            : Truncate($"On This Day ({dateKey}) | {leadIncident.Year}: {leadIncident.Title}", MaxTitleLength);

        var (histA, histB) = ResolveSpeakerPair(rule, title, null, isHindi);
        var histFull = IsFullStoryMode(rule);
        var script = isHindi && rule.EnableCharacterDialogue
            ? (histFull
                ? $"""
                   [SCENE]: archive | dawn | dramatic
                   [सूत्रधार]: (waving, wide) आज की तारीख {dateKey} विश्व व भारत के इतिहास का एक निर्णायक मोड़ है। आइए समय के पन्नों से जानते हैं कि सन् {leadIncident.Year} में असल में क्या हुआ था और उसने हमारा आज कैसे बदला।
                   [{histB}]: (confused, book) इतिहासकार महोदय, {dateKey} की तारीख विश्व और भारत के इतिहास में क्यों इतनी महत्वपूर्ण मानी जाती है?
                   [{histA}]: (pointing, proud, closeUpSpeaker) आइए समय की यात्रा में पीछे चलते हैं! आज ही के दिन सन् {leadIncident.Year} में '{leadIncident.Title}' की ऐतिहासिक घटना घटी थी।
                   [SCENE]: palace court | sunset | dramatic
                   [{histB}]: (surprised) उस समय देश व समाज की परिस्थिति क्या थी और इसका भविष्य पर क्या प्रभाव पड़ा?
                   [{histA}]: (proud, twoShot) {LocalizeBriefSummaryHindi(leadIncident.Description, $"सन् {leadIncident.Year} की यह घटना इतिहास का एक निर्णायक मोड़ बनी।")} {LocalizeBriefSummaryHindi(leadIncident.CulturalSignificance, string.Empty)}
                   [SCENE]: modern city | day | radiant
                   {(secondary.Count > 0 ? $"[{histB}]: (waving) इसके अलावा आज के दिन इतिहास में {string.Join(" और ", secondary.Select(s => $"सन् {s.Year} की प्रमुख घटना '{s.Title}'"))} भी दर्ज है।" : $"[{histB}]: (waving) इतिहास की ये घटनाएं केवल तारीखें नहीं, बल्कि मानव साहस और दूरदृष्टि के प्रमाण हैं।")}
                   [सूत्रधार]: (proud, wide) आज की ऐतिहासिक सीख — अतीत के संघर्ष और नवाचार हमें वर्तमान में सही निर्णय लेने की स्पष्ट दृष्टि देते हैं। {BuildSpokenPortalInvite(true, "केशवसिंह डॉट इन", "पूरी ऐतिहासिक टाइमलाइन और सामान्य ज्ञान नोट्स")}
                   """
                : $"""
                   [SCENE]: archive | dawn | dramatic
                   [सूत्रधार]: (waving, wide) जानिए {dateKey} की वो ऐतिहासिक घटना जिसने सन् {leadIncident.Year} में इतिहास बदल दिया!
                   [{histB}]: (confused, book) {dateKey} इतिहास में क्यों खास है?
                   [SCENE]: palace court | sunset | dramatic
                   [{histA}]: (pointing, closeUpSpeaker) सन् {leadIncident.Year} में आज ही के दिन '{leadIncident.Title}' घटी थी। {LocalizeBriefSummaryHindi(leadIncident.Description, $"सन् {leadIncident.Year} की यह घटना इतिहास का प्रमुख मोड़ रही।")}
                   [SCENE]: modern city | day | clear
                   {(secondary.Count > 0 ? $"[{histB}]: (waving) साथ ही आज के दिन {string.Join(" व ", secondary.Select(s => $"सन् {s.Year} की घटना '{s.Title}'"))} भी महत्वपूर्ण रही।" : $"[{histB}]: (waving) इसका दूरगामी प्रभाव आज भी महसूस किया जाता है।")}
                   [सूत्रधार]: (proud, wide) सीख — इतिहास हमें वर्तमान को संवारने की प्रेरणा देता है। {BuildSpokenPortalInvite(true, "केशवसिंह डॉट इन", "पूरी ऐतिहासिक टाइमलाइन व नोट्स")}
                   """)
            : isHindi
                ? $"""
                   [HOOK 0-4s] {dateKey} — इतिहास के पन्नों में आज का दिन क्यों बेहद खास है? आइए जानते हैं {leadIncident.Year} की ऐतिहासिक घटना!
                   [STORY 4-42s]
                   {leadIncident.Year} में आज ही के दिन: {leadIncident.Title}।
                   {leadIncident.Description}
                   {(string.IsNullOrWhiteSpace(leadIncident.CulturalSignificance) ? "" : $"प्रभाव: {leadIncident.CulturalSignificance}")}
                   {(secondary.Count > 0 ? "\nआज की अन्य प्रमुख घटनाएं:\n" + string.Join("\n", secondary.Select(s => $"• {s.Year}: {s.Title}")) : "")}
                   [MORAL] सीख — अतीत की घटनाएं हमें धैर्य, दूरदृष्टि और जागरूकता का पाठ पढ़ाती हैं।
                   [WEBSITE CTA 42-55s] {BuildSpokenPortalInvite(true, "केशवसिंह डॉट इन", "इतिहास की पूरी टाइमलाइन, एग्जाम नोट्स और क्विज़ प्रैक्टिस")}
                   """
                : $"""
                   [HOOK 0-4s] What happened on this exact date ({dateKey}) that changed world & Indian history?
                   [STORY 4-42s]
                   Back in {leadIncident.Year}: {leadIncident.Title}.
                   {leadIncident.Description}
                   {(string.IsNullOrWhiteSpace(leadIncident.CulturalSignificance) ? "" : $"Why it shaped today: {leadIncident.CulturalSignificance}")}
                   {(secondary.Count > 0 ? "\nAlso on this date:\n" + string.Join("\n", secondary.Select(s => $"• {s.Year}: {s.Title}")) : "")}
                   [MORAL] Lesson — Remembering pivotal turning points empowers wiser choices in the present.
                   [WEBSITE CTA 42-55s] {BuildSpokenPortalInvite(false, "keshavsingh dot in", "the full interactive world history archive and daily milestones")}
                   """;

        var prompt = ApplyPromptOverride(rule,
            $"Create a compelling documentary {ratioLabel} depicting '{leadIncident.Year}: {leadIncident.Title}' in historical cinematic realism: archival paper textures, dramatic chiaroscuro lighting, {(isHindi ? "animated world map highlights showing India & global context" : "animated global world map highlights with international perspective")}, smooth parallax motion, crisp typography space for '{leadIncident.Year}'.");

        var thumbPrompt = $"Dramatic historical documentary thumbnail showing '{leadIncident.Year}: {leadIncident.Title}', vintage gold-sepia meets high-contrast cinematic teal, clean space for large date '{leadIncident.Year}'.";

        var tags = isHindi
            ? MergeTags(["Aaj Ka Itihaas", "On This Day", $"History {leadIncident.Year}", leadIncident.Category, "Indian History", "World History", "UPSC GK", "Shorts"], baseTags, baseHashtags)
            : MergeTags(["On This Day", "World History", $"History {leadIncident.Year}", leadIncident.Category, "Global History", "Historical Milestones", "History Documentary", "Shorts"], baseTags, baseHashtags);
        var verificationNote = !string.IsNullOrWhiteSpace(leadIncident.SourceUrl)
            ? $"\n\n✅ {(isHindi ? "Verified Historical Source" : "Verified Archive Source")} ({leadIncident.SourceName ?? "Historical Archive"}): {leadIncident.SourceUrl}"
            : string.Empty;
        var description = BuildDescription(rule,
            (isHindi
                ? $"🌍 आज का इतिहास / On This Day ({dateKey})\n" +
                  bulletSummary +
                  (!string.IsNullOrWhiteSpace(leadIncident.CulturalSignificance) ? $"\n\n✨ महत्व: {leadIncident.CulturalSignificance}" : string.Empty)
                : $"🌍 On This Day in World History ({dateKey})\n" +
                  bulletSummary +
                  (!string.IsNullOrWhiteSpace(leadIncident.CulturalSignificance) ? $"\n\n✨ Global Impact: {leadIncident.CulturalSignificance}" : string.Empty)) +
            verificationNote,
            links, tags);

        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isHindi
                    ? $"📚 {dateKey} की सभी ऐतिहासिक घटनाएं और डेली GK क्विज़ यहाँ पढ़ें 👇\n🔗 {primaryLink}\n\nआपके हिसाब से आज की सबसे महत्वपूर्ण घटना कौन सी थी?"
                    : $"🌍 Which milestone from {dateKey} fascinates you most? Explore full world timelines & notes 👇\n🔗 {primaryLink}",
                links)
            : null;

        return
        [
            new ComposedAutomationContent(
                $"history:{dateKey}",
                $"{leadIncident.Year} — {leadIncident.Title}",
                leadIncident.Description,
                title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links)
        ];
    }

    private static ComposedAutomationContent ComposePratiyogita(
        AutomationRule rule,
        IReadOnlyList<EcosystemCompetitionSignal> competitions,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var top = competitions[0];
        var title = isHindi
            ? Truncate($"प्रज्ञा / प्रतियोगिता अलर्ट: {top.Title} | अभी हिस्सा लें! ({dateKey})", MaxTitleLength)
            : Truncate($"Competition & Quiz Spotlight: {top.Title} | Register & Win", MaxTitleLength);

        var (mentorName, participantName) = ResolveSpeakerPair(rule, title, null, isHindi);
        var fullStory = IsFullStoryMode(rule);
        var script = isHindi
            ? (rule.EnableCharacterDialogue
                ? (fullStory
                    ? $"""
                       [सूत्रधार]: आज की युवा पीढ़ी व विद्यार्थियों के लिए बड़ी खबर — '{top.Title}' प्रतियोगिता अभी {top.Status} है! आइए जानते हैं इसकी पूरी तैयारी व नियम।
                       [{participantName}]: नमस्ते {mentorName}! क्या '{top.Title}' ({top.Category}) में हिस्सा लेने से मेरी तैयारी व रैंक मजबूत हो सकती है?
                       [{mentorName}]: बिल्कुल! इसकी खास बात है — {LocalizeBriefSummaryHindi(top.PrizeOrHighlight, "सटीक अभ्यास, लाइव लीडरबोर्ड और राष्ट्रीय स्तर का अनुभव।")}{(string.IsNullOrWhiteSpace(top.DeadlineLabel) ? "" : $" ध्यान रहे अंतिम तिथि {top.DeadlineLabel} है।")}
                       [{participantName}]: इसमें सफलता पाने का सबसे सही तरीका क्या रहेगा?
                       [{mentorName}]: रोज़ नियमित अभ्यास करें, पिछले प्रश्नों का विश्लेषण करें और समय-प्रबंधन पर ध्यान दें।
                       [सूत्रधार]: आज की सीख — निरंतर प्रयास और स्वयं को परखने का साहस हर विद्यार्थी को विजेता बनाता है। {BuildSpokenPortalInvite(true, "प्रतियोगिता डॉट केशवसिंह डॉट इन", "फ्री रजिस्ट्रेशन, लाइव लीडरबोर्ड और प्रैक्टिस सेट")}
                       """
                    : $"""
                       [सूत्रधार]: विद्यार्थियों के लिए बड़ा अवसर — '{top.Title}' ({top.Category}) में हिस्सा लें!
                       [{participantName}]: {mentorName}, इसकी अंतिम तिथि और खास लाभ क्या हैं?
                       [{mentorName}]: स्टेटस अभी {top.Status} है{(string.IsNullOrWhiteSpace(top.DeadlineLabel) ? "" : $" (अंतिम तिथि: {top.DeadlineLabel})")}। {(string.IsNullOrWhiteSpace(top.PrizeOrHighlight) ? "" : LocalizeBriefSummaryHindi(top.PrizeOrHighlight, "लाइव प्रैक्टिस व सम्मान प्राप्त करें।"))}
                       [सूत्रधार]: सीख — जो अभ्यास की चुनौती स्वीकारते हैं, वही आगे बढ़ते हैं। {BuildSpokenPortalInvite(true, "प्रतियोगिता डॉट केशवसिंह डॉट इन", "फ्री रजिस्ट्रेशन और क्विज़ अभ्यास")}
                       """)
                : $"""
                   [HOOK 0-4s] क्या आप अपनी तैयारी और नॉलेज को आज़माना चाहते हैं? सुनहरा मौका आ गया है!
                   [DETAILS 4-40s]
                   • प्रतियोगिता: {top.Title} ({top.Category})
                   • स्टेटस: {top.Status}{(string.IsNullOrWhiteSpace(top.DeadlineLabel) ? "" : $" | अंतिम तिथि: {top.DeadlineLabel}")}
                   {(string.IsNullOrWhiteSpace(top.PrizeOrHighlight) ? "" : $"• खास बात: {top.PrizeOrHighlight}")}
                   [MORAL] सीख — नियमित स्व-मूल्यांकन और अभ्यास हर लक्ष्य को आसान बनाता है।
                   [CTA 40-55s] {BuildSpokenPortalInvite(true, "प्रतियोगिता डॉट केशवसिंह डॉट इन", "फ्री रजिस्ट्रेशन, लीडरबोर्ड और प्रैक्टिस सेट")}
                   """)
            : $"""
               [HOOK 0-4s] Ready to test your skills and compete nationwide? Here is what '{top.Title}' offers.
               [DETAILS 4-40s]
               • Event: {top.Title} ({top.Category}) — Status: {top.Status}
               {(string.IsNullOrWhiteSpace(top.DeadlineLabel) ? "" : $"• Deadline: {top.DeadlineLabel}")}
               {(string.IsNullOrWhiteSpace(top.PrizeOrHighlight) ? "" : $"• Highlight: {top.PrizeOrHighlight}")}
               [MORAL] Takeaway — Consistent practice under real challenge builds lasting mastery.
               [CTA 40-55s] {BuildSpokenPortalInvite(false, "pratiyogita dot keshavsingh dot in", "live competitions and instant registration")}
               """;

        var prompt = ApplyPromptOverride(rule,
            $"Modern crisp energetic motion-graphic {ratioLabel} announcing '{top.Title}', electric indigo & emerald HUD accents, trophy emblem, fast upbeat transitions.");

        var thumbPrompt = $"Modern vibrant quiz & competition poster background for '{top.Title}', clean trophy glow, sharp typography space.";
        var tags = MergeTags(["Pratiyogita", top.Category, "Quiz", "Students", "Competition", "GK Challenge"], baseTags, baseHashtags);
        var description = BuildDescription(rule,
            $"🏆 Featured Competition: {top.Title}\n" +
            $"📌 Category: {top.Category} | Status: {top.Status}\n" +
            (!string.IsNullOrWhiteSpace(top.PrizeOrHighlight) ? $"✨ {top.PrizeOrHighlight}" : string.Empty),
            links, tags);

        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isHindi
                    ? $"🎯 अभी भाग लें और अपनी रैंक चेक करें 👇\n🔗 {primaryLink}"
                    : $"🎯 Join the live quiz challenge and check global rankings 👇\n🔗 {primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"pratiyogita:{dateKey}:{top.Id}",
            top.Title,
            top.PrizeOrHighlight ?? top.Category,
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static ComposedAutomationContent ComposeEcosystemSpotlight(
        AutomationRule rule,
        EcosystemSignalsSnapshot signals,
        StudioEcosystemConfig ecosystem,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var panchangNote = signals.Panchang is { } p ? $"Today's Tithi: {p.Tithi}" : $"Daily AI & Creator Hub ({dateKey})";
        var title = isHindi
            ? Truncate($"AI से ऑटो-वीडियो और YouTube ग्रोथ टूल्स | {ecosystem.StudioTitle} ({dateKey})", MaxTitleLength)
            : Truncate($"Automate AI Videos, Daily Panchang & Creator Growth Tools ({dateKey})", MaxTitleLength);

        var (guideA, guideB) = ResolveSpeakerPair(rule, title, null, isHindi);
        var ecoFull = IsFullStoryMode(rule);
        var script = isHindi
            ? (rule.EnableCharacterDialogue
                ? (ecoFull
                    ? $"""
                       [सूत्रधार]: आज के डिजिटल युग में हर रचनात्मक व्यक्ति चाहता है कि उसके विचार, सनातन कथाएँ और ज्ञान बिना किसी जटिल सॉफ्टवेयर के करोड़ों दर्शकों तक पहुँचें।
                       [{guideB}]: {guideA}, एक साधारण व्यक्ति या छोटा क्रिएटर रोज़ समय पर उच्च-गुणवत्ता वाले एनिमेटेड कहानी वीडियो कैसे बना सकता है?
                       [{guideA}]: जब लेखन, आवाज़, पात्र निर्माण और दृश्य रचना एक ही बुद्धिमान प्रणाली से जुड़ जाते हैं, तब घंटों का काम मिनटों में पूरा हो जाता है!
                       [{guideB}]: क्या इसमें आज का सटीक वैदिक पंचांग ({panchangNote}), इतिहास और पौराणिक कथाएँ भी स्वतः जुड़ती हैं?
                       [{guideA}]: बिल्कुल! {ecosystem.StudioTitle} में स्वचालित स्क्रिप्ट, हिंदी आवाज़, जीवंत पात्र और सीधा YouTube प्रकाशन एक साथ काम करते हैं।
                       [सूत्रधार]: आज की सीख — सही प्रणाली और निरंतरता किसी भी अच्छे विचार को व्यापक प्रभाव में बदल सकती है। {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "सभी फ्री क्रिएटर टूल्स और एआई वीडियो वर्कफ़्लो")}
                       """
                    : $"""
                       [सूत्रधार]: आज डिजिटल युग में हर क्रिएटर चाहता है कि उसका ज्ञान और सनातन कहानियाँ बिना भारी तकनीकी झंझट के दुनिया तक पहुँचें।
                       [{guideB}]: {guideA}, क्या बिना घंटों एडिटिंग किए रोज़ प्रोफेशनल AI स्टोरी वीडियो और शॉर्ट्स बनाए जा सकते हैं?
                       [{guideA}]: बिल्कुल! {ecosystem.StudioTitle} में AI स्क्रिप्ट, हिंदी आवाज़, 3D एनिमेशन और लाइव वैदिक पंचांग ({panchangNote}) एक साथ काम करते हैं।
                       [सूत्रधार]: सीख — सही तकनीक का उपयोग सृजनशीलता को पंख देता है और आपका समय बचाता है। {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "सभी फ्री क्रिएटर टूल्स और लाइव वेब ऐप्स")}
                       """)
                : $"""
                   [HOOK 0-4s] क्या आप हर दिन बिना घंटों एडिटिंग किए प्रोफेशनल AI वीडियो, शॉर्ट्स और चैनल ग्रोथ एनालिटिक्स चाहते हैं?
                   [BODY 4-42s]
                   हमारे ऑल-इन-वन क्रिएटर इकोसिस्टम पर आज ही एक्सप्लोर करें:
                   • AI स्टोरी व शॉर्ट्स जनरेटर ({ecosystem.StudioTitle})
                   • लाइव YouTube ग्रोथ और RPM कैलकुलेटर
                   • आज का सटीक वैदिक पंचांग ({panchangNote}) और डेली इतिहास
                   [MORAL] सीख — स्मार्ट टूल्स सार्थक विचारों को तेज़ी से लोगों तक पहुँचाते हैं।
                   [CTA 42-55s] {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "सभी फ्री टूल्स और क्रिएटर वर्कस्पेस")}
                   """)
            : (ecoFull && rule.EnableCharacterDialogue
                ? $"""
                   [Narrator]: Before exploring the platform, consider how modern creators turn daily cultural knowledge and stories into consistent animated videos.
                   [{guideB}]: How can one creator publish daily Panchang updates, historical stories, and multi-character animations without a studio team?
                   [{guideA}]: By connecting research, scriptwriting, character design, voiceover, and publishing in one workflow inside {ecosystem.StudioTitle} ({panchangNote}).
                   [{guideB}]: So the creator stays focused on the message while scenes and voices build automatically?
                   [{guideA}]: Exactly — consistency becomes effortless while every story keeps clear visuals, clean music, and authentic citations.
                   [Narrator]: Takeaway — A well-designed creative workflow turns scattered ideas into lasting daily impact. {BuildSpokenPortalInvite(false, "studio dot keshavsingh dot in", "all creator tools and workflows")}
                   """
                : $"""
                   [HOOK 0-4s] Want AI storytelling, daily Vedic knowledge, and creator analytics in one unified workspace?
                   [BODY 4-42s]
                   Explore our creator platform: automated AI stories & Shorts ({ecosystem.StudioTitle}), YouTube RPM & Growth Advisor, daily Panchang ({panchangNote}), and interactive quizzes.
                   [MORAL] Takeaway — The right creative system turns ideas into finished stories consistently.
                   [CTA 42-55s] {BuildSpokenPortalInvite(false, "studio dot keshavsingh dot in", "AI storytelling and creator analytics tools")}
                   """);

        var prompt = ApplyPromptOverride(rule,
            $"Futuristic creator workstation montage in {ratioLabel}: sleek dark glowing dashboard screens rendering animated stories, analytics charts rising upward, warm holographic accents.");

        var thumbPrompt = $"Futuristic AI creator studio workstation thumbnail, glowing timeline + rising analytics arrows, bold modern contrast.";
        var tags = MergeTags(["AI Video", "Creator Tools", "YouTube Growth", "Automation", ecosystem.EngineName], baseTags, baseHashtags);
        var description = BuildDescription(rule,
            $"🚀 Explore the complete creator & culture web ecosystem ({dateKey}):\n" +
            "AI Video & Shorts Creation • Real-Time Panchang & History • YouTube Growth & Traffic Funnels",
            links, tags);

        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isHindi
                    ? $"🚀 आज ही ट्राई करें — सारे क्रिएटर टूल्स और लाइव वेब ऐप्स 👇\n🔗 {primaryLink}"
                    : $"🚀 Try our AI storytelling studio & YouTube analytics toolkit today 👇\n🔗 {primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"ecosystem:{dateKey}:{rule.Id}",
            ecosystem.StudioTitle,
            panchangNote,
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static ComposedAutomationContent ComposeCustom(
        AutomationRule rule,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var topicSeed = !string.IsNullOrWhiteSpace(rule.CustomTopicPrompt) ? rule.CustomTopicPrompt!.Trim() : rule.Name;
        var title = Truncate($"{topicSeed} ({dateKey})", MaxTitleLength);

        var (custA, custB) = ResolveSpeakerPair(rule, topicSeed, null, isHindi);
        var custDetail = string.IsNullOrWhiteSpace(rule.Description) ? topicSeed : rule.Description.Trim();
        var custFull = IsFullStoryMode(rule);
        var script = isHindi
            ? (rule.EnableCharacterDialogue
                ? (custFull
                    ? $"""
                       [सूत्रधार]: आइए जानते हैं '{topicSeed}' की पूरी पृष्ठभूमि और वह प्रेरणादायक यात्रा जो हर व्यक्ति को नई दिशा देती है।
                       [{custB}]: {custA}, '{topicSeed}' के पीछे मुख्य संदर्भ और वास्तविक घटना क्या है?
                       [{custA}]: {LocalizeBriefSummaryHindi(custDetail, $"{topicSeed} हमें धैर्य, सत्य और संकल्प का जीवंत उदाहरण दिखाता है।")}
                       [{custB}]: जब परिस्थिति सबसे कठिन हुई, तब आगे बढ़ने की शक्ति कहाँ से मिली?
                       [{custA}]: अटूट विश्वास, सही मार्गदर्शन और अपने कर्तव्य पर अडिग रहने से ही हर असंभव दिखने वाला मार्ग खुलता है।
                       [सूत्रधार]: इस कथा की मुख्य सीख — कठिन समय हमें तोड़ने नहीं, बल्कि भीतर की शक्ति जगाने आता है। {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "पूरी जानकारी और अन्य कहानियां")}
                       """
                    : $"""
                       [सूत्रधार]: आज की विशेष कथा — '{topicSeed}' का संक्षिप्त संदर्भ व प्रेरणादायक सीख!
                       [{custB}]: {custA}, '{topicSeed}' से हमें क्या विशेष जानने को मिलता है?
                       [{custA}]: {LocalizeBriefSummaryHindi(custDetail, $"{topicSeed} हमें कर्मनिष्ठा और आत्मविश्वास की राह दिखाता है।")}
                       [सूत्रधार]: मुख्य सीख — सच्चा संकल्प हमेशा विजय दिलाता है। {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "विस्तृत कथा और दैनिक अपडेट")}
                       """)
                : $"""
                   [HOOK 0-4s] {topicSeed} पर आज की विशेष प्रस्तुति।
                   [BODY 4-42s] मुख्य विषय: {custDetail}।
                   [MORAL] सीख — स्पष्ट उद्देश्य और धैर्य जीवन में बड़ा परिवर्तन लाते हैं।
                   [CTA 42-55s] {BuildSpokenPortalInvite(true, "स्टूडियो डॉट केशवसिंह डॉट इन", "पूरी जानकारी और टूल्स")}
                   """)
            : $"""
               [Narrator]: Before we begin, here is the context behind {topicSeed}.
               [{custB}]: What happens at the heart of {topicSeed}, and why does it resonate so deeply?
               [{custA}]: {custDetail}. Through challenge and persistence, every scene moves toward clarity and transformation.
               [Narrator]: Moral of the story — Steadfast purpose and kindness turn obstacles into wisdom. {BuildSpokenPortalInvite(false, "studio dot keshavsingh dot in", "more stories and creative tools")}
               """;

        var prompt = ApplyPromptOverride(rule,
            $"Cinematic {ratioLabel} illustrating '{topicSeed}': cohesive visual storytelling, crisp lighting, atmospheric music vibe.");

        var thumbPrompt = $"Clean striking thumbnail centered on '{topicSeed}', atmospheric depth and bold readability.";
        var tags = MergeTags([topicSeed, "Shorts", "DailyUpdate"], baseTags, baseHashtags);
        var description = BuildDescription(rule, $"{topicSeed}\n{rule.Description}", links, tags);
        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isHindi ? $"🔗 और देखें 👇\n{primaryLink}" : $"🔗 Explore more & try live tools 👇\n{primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"custom:{dateKey}:{rule.Id}",
            topicSeed,
            rule.Description,
            title, script, prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static ComposedAutomationContent ComposeDevotionalPrarthana(
        AutomationRule rule,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var entry = DevotionalPrarthanaCatalog.SelectForDate(rule.DeityFocus, dateKey, rule.CustomTopicPrompt);
        var title = isHindi
            ? Truncate($"{entry.TitleHindi} 🙏", MaxTitleLength)
            : Truncate($"{entry.TitleEnglish} 🙏", MaxTitleLength);

        var script = isHindi
            ? $"{entry.HookHindi}\n{entry.PrayerHindi}"
            : entry.PrayerEnglish;

        var customVisual = !string.IsNullOrWhiteSpace(rule.CustomTopicPrompt)
            ? $" Theme focus: {rule.CustomTopicPrompt.Trim()}."
            : string.Empty;

        var prompt = ApplyPromptOverride(rule,
            $"Devotional {ratioLabel} depicting {entry.DeityEnglish}: {entry.VisualSubject}.{customVisual} Soft golden rim light on deep dark sanctum backdrop, centered composition ideal for smooth non-shaking zoom and orbital motion, zero embedded text or watermarks.");

        var thumbPrompt = $"Serene glowing portrait artwork of {entry.DeityEnglish} framed in deep temple darkness with warm diya halo, zero text.";
        var deityLabel = isHindi ? entry.DeityHindi : entry.DeityEnglish;
        var tags = MergeTags([.. entry.Tags, deityLabel, "Sanatan", "Shorts"], baseTags, baseHashtags);

        var bodyCore = isHindi
            ? $"🙏 आज की पावन प्रार्थना — {entry.DeityHindi} ({dateKey})\n\n\"{entry.HookHindi}\n{entry.PrayerHindi}\"\n\n🕉️ मंत्र स्मरण: {entry.Mantra}"
            : $"🙏 Daily Devotional Prayer — {entry.DeityEnglish} ({dateKey})\n\n\"{entry.PrayerEnglish}\"\n\n🕉️ Sacred Chant: {entry.Mantra}";
        var description = BuildDescription(rule, bodyCore, links, tags);
        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isHindi
                    ? $"🙏 {entry.Mantra} • रोज़ की पावन भक्ति प्रार्थना व पंचांग देखें 👇\n🔗 {primaryLink}"
                    : $"🙏 {entry.Mantra} • Explore daily Vedic prayers & sacred stories 👇\n🔗 {primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"prarthana:{dateKey}:{entry.DeityKey}",
            entry.DeityEnglish,
            entry.Mantra,
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static ComposedAutomationContent ComposeCreatorTips(
        AutomationRule rule,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        bool isHindi)
    {
        var entry = DailyCreatorTipsCatalog.ResolveForDate(dateKey, rule.CustomTopicPrompt);
        var title = Truncate(entry.Title, MaxTitleLength);
        var script = entry.SpokenScript.Trim();
        var prompt = ApplyPromptOverride(rule, entry.AiVideoPrompt);
        var thumbPrompt = entry.AiThumbnailPrompt;
        var tags = MergeTags(entry.Tags, baseTags, baseHashtags);

        var statsSummary = string.Join(" • ", entry.Stats.Select(s => $"{s.Value}{s.Suffix} {s.Label}"));
        var bodyCore = isHindi
            ? $"🎬 YouTube Creator Workflow ({dateKey}): {entry.Title}\n\n{entry.Summary}\n\n📊 Key Stats: {statsSummary}\n🔒 Note: Live UI examples keep personal email addresses & private channel info masked."
            : $"🎬 YouTube Creator Workflow ({dateKey}): {entry.Title}\n\n{entry.Summary}\n\n📊 Key Numbers: {statsSummary}\n🔒 Privacy Note: Personal email addresses and private channel data stay masked in every UI step.";
        var description = BuildDescription(rule, bodyCore, links, tags);
        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                $"🚀 Trying {entry.Title}? Drop your next YouTube Studio question below! Checklist & tools 👇\n🔗 {primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"creator-tips:{entry.Slug}",
            entry.Title,
            entry.Summary,
            title, script, prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static ComposedAutomationContent ComposeFunnyComedy(
        AutomationRule rule,
        string dateKey,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        IReadOnlyList<string> baseTags,
        IReadOnlyList<string> baseHashtags,
        string ratioLabel,
        bool isHindi)
    {
        var customSeed = string.IsNullOrWhiteSpace(rule.CustomTopicPrompt) ? null : rule.CustomTopicPrompt.Trim();
        var effectiveTone = rule.ComedyStyle;
        if (effectiveTone == AnimStudio.Domain.Stories.ComedyToneStyle.Auto && !isHindi)
            effectiveTone = AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick;
        var isKhadi = effectiveTone is AnimStudio.Domain.Stories.ComedyToneStyle.KhadiBhasha
            or AnimStudio.Domain.Stories.ComedyToneStyle.DesiKhadiSitcom;
        var isClean = effectiveTone == AnimStudio.Domain.Stories.ComedyToneStyle.FamilyClean;
        var isTank = effectiveTone == AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries;
        var isGlobal = effectiveTone == AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick;
        var defaultPairSeed = isTank ? "KV-Tiny Tank & Blitz Tank"
            : isGlobal ? "Woody Log & Cuppy Mug"
            : "Comedy Chai Tapri";
        var (speakerA, speakerB) = ResolveSpeakerPair(rule, customSeed ?? defaultPairSeed, null, isHindi && !isTank && !isGlobal);
        var byStander = isHindi ? "टपरी भैया" : "Chai Guy";
        var slot = Math.Abs(StringComparer.Ordinal.GetHashCode($"{dateKey}:{rule.TargetChannelHandle}:{rule.Id}")) % 7;
        var isFull = IsFullStoryMode(rule);
        var includeMemes = rule.AutoInsertMemes;

        var topicTitleHi = customSeed ?? (isKhadi ? slot switch
        {
            0 => "ताऊ का खड़ी भाषा देसी जुगाड़ 😂 टपरी पर उधार कांड",
            1 => "सुबह 5 बजे का अलार्म और छोले-भटूरे का सपना 😂",
            2 => "भाई के 2 मिनट मतलब पूरा एक युग 😂 देसी रोस्ट",
            3 => "मम्मी का फ्लाइंग चप्पल रडार बनाम पप्पू 😂",
            4 => "शादी के बुफ़े में पनीर लूटने की खुफ़िया प्लानिंग 😂",
            5 => "ऑफिस मीटिंग में लाल फ़ाइल कांड 😂 बॉस बनाम पप्पू",
            _ => "स्कूटर का ब्रेक फ़ेल और चाचा का ट्रैफ़िक कांड 😂"
        } : slot switch
        {
            0 => "टपरी पर फ्री की चाय और दोस्त का 'वॉलेट घर पे' स्कैम 😂",
            1 => "सुबह 5 बजे जिम का जोश और 11 बजे तक खर्राटे 😂",
            2 => "'अबे 2 मिनट में आया' बोलकर चप्पल ढूँढता दोस्त 😂",
            3 => "फ्री वाई-फ़ाई पासवर्ड के लिए दोस्त की भयानक बेइज़्ज़ती 😂",
            4 => "शादी के बुफ़े में पनीर बचाने की सीक्रेट प्लानिंग 😂",
            5 => "ऑफिस मीटिंग का लाल फ़ाइल कांड 😂 डेडलाइन और पप्पू",
            _ => "स्कूटर का ब्रेक फ़ेल और रोड पर कॉमेडी बवाल 😂"
        });

        var topicTitleEn = customSeed ?? slot switch
        {
            0 => "Friend Shows Up Broke to Free Chai Tapri 😂",
            1 => "The 5 AM Gym Plan vs. Chole Bhature 😂",
            2 => "When '2 Minutes Away' Means Still In Bed 😂",
            3 => "Free Wi-Fi Password Negotiation Gone Wrong 😂",
            4 => "Wedding Buffet Paneer Strategy Exposed 😂",
            5 => "Office Meeting Red File Disaster 😂 Boss vs Employee",
            _ => "Scooter Brake Fail & Traffic Horn Disaster 😂"
        };

        var epTag = $"EP {(slot + 1):00}";
        var title = Truncate(
            isTank ? $"{topicTitleEn} | Cartoon Tank Series | {epTag}"
                : isHindi ? $"{topicTitleHi} | {(isFull ? "Full 3D Comedy Story" : "#Shorts Comedy")}"
                : $"{topicTitleEn} | {(isFull ? "Full 3D Comedy Episode" : "3D Comedy Loop")}",
            MaxTitleLength);

        var script = isTank || isGlobal
            ? BuildEnglishComedyScript(speakerA, speakerB, byStander, slot, isFull, includeMemes, rule.EnableCharacterDialogue, effectiveTone)
            : isHindi
                ? BuildHindiComedyScript(speakerA, speakerB, byStander, slot, effectiveTone, isFull, includeMemes, rule.EnableCharacterDialogue)
                : BuildEnglishComedyScript(speakerA, speakerB, byStander, slot, isFull, includeMemes, rule.EnableCharacterDialogue, effectiveTone);

        var styleLabelHi = FriendlyComedyStyleLabel(effectiveTone, isHindi: true);
        var summaryText = isTank
            ? $"{topicTitleEn} — {epTag} animated cartoon tank comedy"
            : isHindi
                ? $"{topicTitleHi} — {styleLabelHi}"
                : $"{topicTitleEn} — unique 3D slapstick loop";
        var prompt = ApplyPromptOverride(rule,
            isTank
                ? $"Vibrant 3D cartoon tank arena comedy in {ratioLabel}, expressive googly-eyed tanks, canyon dust and comic cannon twist on '{topicTitleEn}'."
                : isGlobal
                    ? $"World-friendly 3D cartoon slapstick animation in {ratioLabel}, stylized doorway & sky gauntlet characters, vivid reaction faces on '{topicTitleEn}'."
                    : $"Expressive colorful 3D comedy animation in {ratioLabel} across an Indian chai tapri and comedy spot stage: warm tangerine lighting, exaggerated wide-eyed cartoon reactions, rapid banter cuts on '{topicTitleHi}'.");
        var thumbPrompt = isHindi && !isTank && !isGlobal
            ? $"Bright MJO-style 3D cartoon comedy thumbnail for '{title}', shocked bulging eyes, bold high-contrast background, punchy 1-3 word Hinglish shock hook."
            : $"Bright viral 3D animation thumbnail for '{title}', extreme wide-eyed comic reaction close-up, saturated neon sky rim light, zero clutter.";
        var isInternational = isTank || isGlobal || !isHindi;
        var tags = isInternational
            ? MergeTags(
                [
                    "3D Comedy", "Animated Shorts", "Cartoon Comedy",
                    isTank ? "Cartoon Tank Series" : "Slapstick Loop",
                    "Funny 3D Animation", "Make Joke Of Style", "Comedy Cartoon",
                    "Funny Animation Video", "Viral Comedy Shorts", "Animated Sitcom",
                    "Cartoon Comedy Episode", "3D Character Comedy", "Laugh Out Loud",
                    "Funny Animated Series", "Comedy Reel", "Funny Shorts",
                    "Trending Shorts", "Shorts"
                ],
                baseTags,
                baseHashtags)
            : MergeTags(
                [
                    "Make Joke Of Style", "MJO Comedy", "Hindi Comedy Video",
                    "Desi 3D Cartoon", "Funny Cartoon Animation", "Hindi Funny Video",
                    "Kanpuria Comedy", "UP Style Comedy", "Comedy Shorts",
                    "Desi Comedy", isKhadi ? "Khadi Bhasha Comedy" : "Tu Tadak Comedy",
                    "Barber Shop Comedy", "Chai Tapri Comedy", "Mohalla Comedy",
                    "Funny Dubbing Hindi", "Animated Comedy Series", "KESHAV-ANIM-FF",
                    "Viral Hindi Shorts", "Hindi Cartoon Comedy", "3D Cartoon Comedy",
                    "Hinglish Comedy", "Shorts"
                ],
                baseTags,
                baseHashtags);
        var description = isInternational
            ? BuildDescription(rule,
                $"{summaryText}\n😂 Original 3D cartoon animation crafted in AnimStudio AI — subscribe for fresh comedy episodes!",
                links, tags)
            : BuildDescription(rule,
                $"{summaryText}\n😂 {(isClean ? "सबके साथ बैठकर देखें!" : "असली यारों वाला देसी रोस्ट!")} रोज़ ऐसे ही मज़ेदार 3D कॉमेडी वीडियो के लिए सब्सक्राइब करें!",
                links, tags);
        var comment = rule.IncludePinnedComment
            ? BuildPinnedComment(
                isInternational
                    ? $"😂 Which punchline caught you off guard? Drop a comment! 👇\n🔗 {primaryLink}"
                    : $"😂 ऐसा दोस्त किसके ग्रुप में है? नाम लिख के बेइज़्ज़ती करो 👇\n🔗 {primaryLink}",
                links)
            : null;

        return new ComposedAutomationContent(
            $"comedy:{dateKey}:{rule.Id}",
            summaryText,
            topicTitleEn,
            title, script.Trim(), prompt, thumbPrompt, description, comment, tags, primaryLink, links);
    }

    private static string BuildHindiComedyScript(
        string speakerA,
        string speakerB,
        string bystander,
        int slot,
        AnimStudio.Domain.Stories.ComedyToneStyle tone,
        bool isFull,
        bool includeMemes,
        bool dialogueEnabled)
    {
        if (!dialogueEnabled)
        {
            return $"""
                [SCENE]: chai stall | day | playful
                जब यार कहे आज टपरी का बिल मैं दूँगा, और जेब से सिर्फ़ खाली रसीद निकले!
                {(includeMemes ? "[MEME]: shocked_face | भाई का वॉलेट गायब!\n" : string.Empty)}बस यहीं से असली दोस्ती और खड़ी भाषा की बेइज़्ज़ती शुरू होती है — अपना ऐसा दोस्त कमेंट में टैग करो!
                """;
        }

        string memeMid(string key, string caption) => includeMemes ? $"[MEME]: {key} | {caption}\n" : string.Empty;

        if (tone is AnimStudio.Domain.Stories.ComedyToneStyle.KhadiBhasha or AnimStudio.Domain.Stories.ComedyToneStyle.DesiKhadiSitcom)
        {
            var khadiBody = slot switch
            {
                0 => $"""
                    [CAST]: {speakerA} | scholar | bright orange hoodie, tousled hair, cheeky grin
                    [CAST]: {speakerB} | child | mustard kurta, funky scarf, mischievous look
                    [CAST]: {bystander} | villager | white apron, towel on shoulder, deadpan stare
                    [SCENE]: bedroom | day | playful
                    [{speakerA}]: (sleeping) ख्र्र्र... बस पाँच मिनट और सोने दे यार, आज रविवार है...
                    [{speakerB}]: (angry, pointing) अबे सुन बावले! ग्यारह बज गए — तू अभी तक पलंग पे ही सो रहा है क्या?!
                    [{speakerA}]: (waking up, scared, sfx: gasp) अरे बाप रे! ग्यारह बज गए?! गरम समोसे खत्म हो जाएँगे, जल्दी चल!
                    {memeMid("shocked_face", "अरे बावले, यो के बोल दिया!")}[SCENE]: chai stall | day | playful
                    [{speakerA}]: (walking, proud) {bystander}, दो बढ़िया अदरक की चाय और गरम समोसे ठोक दे — इब म्हारा भाई बिल देगा!
                    [{bystander}]: (smug, pointing, sfx: paper) यारा, थारा पिछला चार सौ रुपया का उधार खाता दीवार पे टँगा सै — किसे मूर्ख बनावै सै!
                    [{speakerB}]: (facepalm, laughing, sfx: rimshot) ले इब कर ले जुगाड़ — बर्तन मांजने की ड्यूटी पक्की तेरी!
                    {(isFull ? $"""
                    [{speakerA}]: (scared) अरे बबलू भैया, मेरा फोन अभी अपडेट पे लगा है — दस मिनट में ट्रांसफ़र मार दूँगा!
                    [{bystander}]: (angry, sfx: trombone) पिछली दीवाली से तेरा फोन अपडेट ही चल रहा है — जा के पतीला रगड़!
                    [{speakerB}]: (proud, celebrate, sfx: tada) काम हो गया गुरु! चाय फ्री और बर्तन साफ़ — दोनों टारगेट पूरे!
                    """ : string.Empty)}
                    {memeMid("khatam_tata_bye", "इब बोल... मोये मोये हो गया!")}
                    """,
                1 => $"""
                    [CAST]: {speakerA} | scholar | vibrant yellow sweater, messy hair, oversized specs
                    [CAST]: {speakerB} | child | teal jacket, backwards cap, smug smile
                    [SCENE]: bedroom | night | playful
                    [{speakerA}]: (sleeping) ख्र्र्र... रसोई से गरम रबड़ी की खुशबू आ रही है...
                    [{speakerB}]: (waking up, confused, sfx: cricket) अरे पप्पू! आधी रात को ये रसोई में कड़ाही कौन खड़का रहा है?!
                    [SCENE]: kitchen | night | mischievous
                    [{speakerA}]: (eating, proud, celebrate, sfx: tada) आहाहा! पूरा मिशन कंप्लीट — मलाईदार रबड़ी अकेले साफ कर दी!
                    {memeMid("shocked_face", "रबड़ी कांड रंगे हाथ पकड़ा गया!")}[{speakerB}]: (angry, pointing, sfx: gasp) पकड़ लिया बे बावले! सारी रबड़ी अकेले चट कर गया नालायक?!
                    [{speakerA}]: (scared) अरे नहीं यार! मैं तो बस चेक कर रहा था कि दूध ठंडा हुआ या नहीं!
                    [{speakerB}]: (smug, facepalm, sfx: rimshot) अबे पूरी कड़ाही चाट के टेम्परेचर चेक होता है क्या?!
                    {(isFull ? $"""
                    [{speakerA}]: (sad) यार टेस्टिंग में क्वालिटी कंट्रोल भी ज़रूरी होता है ना...
                    [{speakerB}]: (laughing) सही है गुरु — अब मम्मी का फ्लाइंग चप्पल रडार भी लाइव टेस्ट करा दूँ क्या?!
                    """ : string.Empty)}
                    {memeMid("run_comedy", "रबड़ी ग़ायब, बहाना तैयार!")}
                    """,
                5 => $"""
                    [CAST]: {speakerA} | scholar | charcoal office blazer, oversized black specs, red file folder
                    [CAST]: {speakerB} | child | wrinkled striped shirt, nervous tie, panicked face
                    [CAST]: {bystander} | villager | office peon uniform, teacup tray, deadpan stare
                    [SCENE]: modern city | day | tense
                    [{speakerA}]: (angry, pointing, sfx: paper) अबे ओ बावले पप्पू! मीटिंग में तीन दिन पुरानी लाल फ़ाइल अभी तक मेरी टेबल पे क्यों नहीं आई?!
                    [{speakerB}]: (scared, sfx: gasp) सर जी! रात भर जाग के सारी रिपोर्ट टाइप करी — बस प्रिंटर ने आखिरी पेज खा लिया!
                    [{speakerA}]: (smug, sfx: slideup) अच्छा? तो ईमेल काहे नहीं भेजा — क्या वाई-फ़ाई भी समोसा खाने गया था?!
                    {memeMid("brain_buffering", "बॉस का पारा 100 पार!")}[{bystander}]: (smug, pointing, sfx: cricket) मालिक, ये सुबह से कैंटीन में समोसे का ही रिव्यू मीटिंग कर रहे थे!
                    [{speakerB}]: (sad) भैया तुमने भी आज ही गद्दारी करनी थी — पूरी सैलरी की ऐसी-तैसी करा दी!
                    [{speakerA}]: (proud, celebrate, sfx: tada) बहुत बढ़िया! दोनों का काम हो गया — इब तुम दोनों चाय के कप धोओ, और मीटिंग मेरी कैंसल!
                    [{speakerB}]: (laughing, sfx: rimshot) वाह सर! मीटिंग से बचे, ऊपर से चाय भी फ्री मिली!
                    {(isFull ? $"""
                    [SCENE]: chai stall | sunset | laughing
                    [{speakerA}]: (angry) अबे हँसता क्या है बावले! कल सुबह नौ बजे लाल फ़ाइल का पूरा टारगेट कंप्लीट चाहिए!
                    [{speakerB}]: (proud, celebrate, sfx: coin) डन सर जी! बोनस दोगे तो दो मिनट में फ़ाइल क्या, पूरा ऑफिस कलर प्रिंट कर दूँगा!
                    """ : string.Empty)}
                    {memeMid("khatam_tata_bye", "लाल फ़ाइल गायब, बर्तन पक्के!")}
                    """,
                6 => $"""
                    [CAST]: {speakerA} | scholar | bright windbreaker jacket, crooked helmet, wide panicked eyes
                    [CAST]: {speakerB} | child | kurta waistcoat, tea mug, calm smirk
                    [SCENE]: modern city | day | slapstick
                    [{speakerA}]: (proud, sfx: engine) हटो रे बावले! आज चाचा का नया स्कूटर सौ की स्पीड से सीधा टपरी पे लैंड करेगा!
                    [{speakerB}]: (scared, pointing, sfx: horn) अबे ताऊ! सामने ट्रैफ़िक पुलिस और ठेला दोनों खड़े हैं — ब्रेक लगा, ब्रेक लगा!!
                    [{speakerA}]: (scared, brakeStop, sfx: brake) अरे मोरी मैया रे! अरे इसका ब्रेक तो पिछले महीने ही गिर गया था — चप्पल घिस के रोको!!
                    {memeMid("shocked_face", "ब्रेक गायब, चप्पल मोड ऑन!")}[{speakerB}]: (smug, laughing, sfx: rimshot) वाह ताऊ! बिना डिस्क ब्रेक के सड़क पे ऐसा ड्रिफ्ट तो फ़िल्मों में भी ना दिखा!
                    [{speakerA}]: (proud, celebrate, sfx: tada) देखा भतीजे! गाड़ी भी सही सलामत रुक गई और दो समोसे का ठेला भी बच गया — मिशन कंप्लीट!
                    {(isFull ? $"""
                    [SCENE]: chai stall | sunset | playful
                    [{speakerB}]: (surprised, sfx: horn) पर ताऊ, सामने वाले हवलदार ने हेलमेट के बिना चालान की कॉपी खोल ली है!
                    [{speakerA}]: (sad, sfx: trombone) अरे बाप रे! स्कूटर बचा और दो सौ की चप्पल का भी नुकसान हो गया — अब पैदल ही घर चल!
                    """ : string.Empty)}
                    {memeMid("run_comedy", "देसी चप्पल ब्रेक ज़िंदाबाद!")}
                    """,
                _ => $"""
                    [CAST]: {speakerA} | scholar | yellow sweater, messy hair, oversized specs
                    [CAST]: {speakerB} | child | teal jacket, backwards cap, smug smile
                    [SCENE]: living room | dawn | playful
                    [{speakerA}]: (sitting) ताऊ की कसम खा के बोला था पाँच बजे जिम फोड़ूँगा — अब सोफे पे कमर सीधी कर लूँ!
                    [{speakerB}]: (smug, pointing, sfx: slideup) अरे बावले! ग्यारह बज गए और हाथ में समोसा दबा के जिम हो रहा है?!
                    {memeMid("confused_math", "ताऊ का अलार्म फेल हो गया!")}[SCENE]: sweet shop | day | laughing
                    [{speakerB}]: (laughing, sfx: rimshot) यो के जुगाड़ सै? बॉडी बनानी थी और हलवाई की दुकान पे लड्डू फोड़ रहा है!
                    [{speakerA}]: (eating, proud, celebrate, sfx: tada) चुपचाप प्लेट पकड़ — डंबल से भारी तो अपना यह मलाई लड्डू सै! डाइट मिशन कंप्लीट!
                    {(isFull ? $"""
                    [{speakerB}]: (sad, sfx: trombone) तेरे जैसे जिम पार्टनर की वजह से मेरा भी वजन तीन किलो बढ़ गया बावले!
                    [{speakerA}]: (smug) खुश रह यार — भारी आदमी की हवा में भी इज़्ज़त होती है!
                    """ : string.Empty)}
                    {memeMid("run_comedy", "बॉडी नहीं, मिठाई चैंपियन!")}
                    """
            };
            return khadiBody;
        }

        if (tone == AnimStudio.Domain.Stories.ComedyToneStyle.FamilyClean)
        {
            return $"""
                [CAST]: {speakerA} | scholar | sky blue shirt, neat hair, cheerful expression
                [CAST]: {speakerB} | child | sunny yellow vest, bright smile, curious eyes
                [SCENE]: chai stall | day | playful | IMAGE: cozy clean Indian tea corner courtyard with colorful bunting and clay cups, cheerful daylight, 3D cartoon background, no people
                [{speakerB}]: (excited, proud) अरे वाह भैया, आज पूरे मोहल्ले को चाय पिलाने का इरादा है क्या?
                [{speakerA}]: (proud, celebrate, sfx: tada) बिल्कुल बबलू! आज अपनी नई लॉटरी निकलने ही वाली थी बस...
                {memeMid("surprised_kid", "अरे यह क्या गड़बड़ हो गई!")}[SCENE]: comedy stage | sunset | joyful | IMAGE: lively bright cartoon park bench scene, festive lamps, playful sunset light, no people
                [{speakerB}]: (surprised, sfx: paper) भैया नंबर तो ठीक से पढ़ो — वह लॉटरी का नहीं, किराने का उधार बिल है!
                [{speakerA}]: (scared, sfx: trombone) अरे बाप रे! चलो कोई बात नहीं, अगले हफ़्ते चाय पक्की!
                {(isFull ? $"""
                [{speakerB}]: (laughing, sfx: rimshot) भैया लॉटरी लगे ना लगे, आपकी हँसी से पूरा मोहल्ला खुश हो जाता है!
                [{speakerA}]: (proud, sfx: coin) बस यही असली इनाम है छोटू — खुशी बाँटो और मुस्कुराते रहो!
                """ : string.Empty)}
                {memeMid("laugh_clean", "सपना टूटा पर हँसी छूटी!")}
                """;
        }

        // Tu-Tadak / Auto / Roast & Twist desi Hindi buddy banter
        return slot switch
        {
            0 => $"""
                [CAST]: {speakerA} | scholar | vibrant orange jacket, wild spiky hair, smug shades
                [CAST]: {speakerB} | child | lime hoodie, raised eyebrow, cheeky smile
                [CAST]: {bystander} | villager | white apron, steaming tea kettle prop, stern look
                [SCENE]: bedroom | day | playful
                [{speakerA}]: (sleeping) ख्र्र्र... बस आ रहा हूँ भाई, रास्ते में ट्रैफिक बहुत है...
                [{speakerB}]: (angry, pointing) अबे सुन पप्पू! दस बार फ़ोन कर चुका — दो मिनट बोल के अभी तक पलंग पे ही सो रहा है क्या?!
                [{speakerA}]: (waking up, scared, sfx: gasp) अरे बाप रे! इंडिया में 'दो मिनट' का मतलब आधा घंटा होता है, आ रहा हूँ!
                {memeMid("dimag_hang", "भाई का टाइम ज़ोन ही अलग है!")}[SCENE]: chai stall | sunset | excited
                [{bystander}]: (walking, smug, sfx: slideup) तेरे इसी दो मिनट के चक्कर में इसकी चार चाय ठंडी हो गई — आज बिल तेरे नाम!
                [{speakerB}]: (facepalm, laughing, sfx: rimshot) अबे निकल ले चुपचाप! बड़ा आया घड़ी का मालिक — अब समोसा भी खिला!
                {(isFull ? $"""
                [{speakerA}]: (scared, brakeStop, sfx: brake) अरे ठहर यार, मेरी बाइक का भी ब्रेक अभी यहीं फ़ेल हुआ है — और यूपीआई भी डाउन है!
                [{speakerB}]: (proud, celebrate, sfx: tada) बहुत बढ़िया, बिल तू दे दे या आज बर्तन धो दे — काम हो गया अपना!
                """ : string.Empty)}
                {memeMid("khatam_tata_bye", "ख़त्म... टाटा... बाय-बाय!")}
                """,
            1 => $"""
                [CAST]: {speakerA} | scholar | red tracksuit, headband, dramatic pose
                [CAST]: {speakerB} | child | blue casual tee, coffee mug, deadpan face
                [SCENE]: modern city | dawn | tense | IMAGE: sunny Indian rooftop terrace apartment morning view with yoga mat, bright 3D cartoon background, no people
                [{speakerA}]: (proud, celebrate, sfx: tada) अबे सुन {speakerB}, आज से सुबह पाँच बजे जिम और सीधा सिक्स-पैक एब्स — टारगेट फिक्स!
                [{speakerB}]: (smug, sfx: slideup) अच्छा? पर अभी साढ़े ग्यारह बज रहे हैं और हाथ में समोसा क्यों दबा रखा है भाई?
                {memeMid("overconfidence", "सपने सिक्स-पैक के, हाथ में समोसा!")}[SCENE]: comedy stage | day | laughing | IMAGE: vibrant living room sofa with snacks table, comic morning light, 3D cartoon background, no people
                [{speakerA}]: (smug) अबे यह प्री-वर्कआउट कार्ब लोडिंग है! कल से पक्का पसीना बहाऊँगा!
                [{speakerB}]: (laughing, sfx: rimshot) हाँ पिछले तीन साल से तेरा 'कल' सोमवार को ही अटका है!
                {(isFull ? $"""
                [{speakerA}]: (sad, sfx: trombone) भाई डिमोटिवेट मत कर, दो पुश-अप मार के अभी मेरी कमर का वाई-फ़ाई हिल गया है!
                [{speakerB}]: (proud, sfx: coin) चल छोड़ जिम, दो प्लेट भटूरे का ऑर्डर मार — आज चीट-डे कंप्लीट!
                """ : string.Empty)}
                {memeMid("emotional_damage", "दोस्त ने सरेआम धो दिया!")}
                """,
            5 => $"""
                [CAST]: {speakerA} | scholar | crisp corporate shirt, dark specs, bright red report file
                [CAST]: {speakerB} | child | crooked tie, tousled hair, terrified expression
                [CAST]: {bystander} | villager | office peon, chai kettle, deadpan smirk
                [SCENE]: modern city | day | tense
                [{speakerA}]: (angry, pointing, sfx: paper) अबे सुन पप्पू! पूरी लाल फ़ाइल खाली कैसे है?! क्लाइंट मीटिंग दो मिनट में शुरू होने वाली है!
                [{speakerB}]: (scared, sfx: gasp) सर, डेटा तो पूरा तैयार था — बस मैंने सेव बटन की जगह रीस्टार्ट दबा दिया!
                [{speakerA}]: (smug, sfx: cricket) वाह बेटे... पूरा एक महीने का काम एक क्लिक में धुआँ कर दिया!
                {memeMid("emotional_damage", "बॉस का बीपी रॉकेट पर!")}[{bystander}]: (smug, pointing, sfx: rimshot) सर, टेंशन ना लो — मीटिंग क्लाइंट भी ट्रैफिक में फँस के कैंसल बोल दिया!
                [{speakerB}]: (proud, celebrate, sfx: tada) हाहा! किस्मत चमक गई बॉस — बिना काम के भी आज का टास्क पूरा हो गया!
                {(isFull ? $"""
                [{speakerA}]: (angry, sfx: slidedown) अबे जश्न बाद में मना — पहले जा के वो गायब हुई एक्सेल शीट दुबारा बना वरना सैलरी भी गायब!
                [{speakerB}]: (scared) अरे बॉस माफ़ी! अभी पाँच मिनट में पूरा प्रोजेक्ट कंप्लीट करके देता हूँ!
                """ : string.Empty)}
                {memeMid("khatam_tata_bye", "मीटिंग टली, पप्पू बच गया!")}
                """,
            6 => $"""
                [CAST]: {speakerA} | scholar | orange hoodie, oversized shades, dramatic hand gestures
                [CAST]: {speakerB} | child | cyan jacket, helmet crooked on head, sweating bullets
                [SCENE]: modern city | day | slapstick
                [{speakerA}]: (proud, sfx: engine) अबे सुन भाई, बैठ जा पीछे — आज तुझे शहर की सबसे फास्ट शॉर्टकट गली से स्टेशन पहुँचाता हूँ!
                [{speakerB}]: (scared, sfx: horn) अबे पागल! सामने गड्ढा और गाय दोनों आ रही हैं — स्कूटर का ब्रेक दबा!!
                [{speakerA}]: (scared, brakeStop, sfx: brake) अरे भाई पकड़ के बैठ — ब्रेक वायर टूट गया है, आज दोनों पाँव के जूते ही एबीएस बनेंगे!
                {memeMid("shocked_face", "देसी जूता एबीएस मोड!")}[{speakerB}]: (angry, sfx: trombone) अरे मेरे पाँच सौ के नए जूते सड़क पे घिस के चप्पल बन गए तेरे शॉर्टकट में!!
                [{speakerA}]: (proud, celebrate, sfx: tada) पर टाइम देख भाई — ट्रेन छूटने से पूरे दो सेकंड पहले स्टेशन पहुँच गए, काम हो गया!
                {(isFull ? $"""
                [{speakerB}]: (smug, sfx: cricket) बहुत बढ़िया — पर ज़रा प्लेटफॉर्म का बोर्ड भी पढ़ ले... ट्रेन दो घंटे लेट है!
                [{speakerA}]: (facepalm, laughing, sfx: rimshot) ले कर लो बात — चलो तब तक स्टेशन के बाहर दो गरम चाय पीते हैं!
                """ : string.Empty)}
                {memeMid("run_comedy", "ब्रेक फ़ेल, ट्रेन लेट!")}
                """,
            _ => $"""
                [CAST]: {speakerA} | scholar | purple blazer, shiny watch, overconfident grin
                [CAST]: {speakerB} | child | teal shirt, phone in hand, suspicious look
                [SCENE]: chai stall | sunset | mischievous | IMAGE: bustling evening Indian street food corner with glowing stall signboards, bright comic atmosphere, 3D cartoon frame, no people
                [{speakerA}]: (proud, sfx: coin) अबे सुन! तेरा भाई आज करोड़पति बिज़नेस आइडिया लाया है — फ्री वाई-फ़ाई वाली टपरी!
                [{speakerB}]: (confused, sfx: cricket) फ्री में वाई-फ़ाई बाँटेगा तो कमाई कहाँ से करेगा, मेरे दिमाग़ के बंद ताले?
                {memeMid("wait_what", "अरे भाई ये कौन सा बिज़नेस है!")}[SCENE]: comedy stage | night | excited | IMAGE: neon-lit bustling chai counter at night with funny signboard glow, vibrant 3D cartoon frame, no people
                [{speakerA}]: (smug, sfx: slideup) पासवर्ड बोर्ड पे लिख दूँगा — 'पहले दो स्पेशल चाय पियो, वरना हॉटस्पॉट ऑफ़!'
                [{speakerB}]: (proud, celebrate, sfx: tada) तेरा तो दिमाग़ चाचा चौधरी से भी तेज़ भाग गया बे — आज का सेल टारगेट पूरा!
                {(isFull ? $"""
                [{speakerA}]: (laughing, sfx: rimshot) हाँ बस दिक्कत एक ही है — मोहल्ले के पाँच दोस्त सुबह से मुफ़्त के ट्रायल पर बैठे हैं!
                [{speakerB}]: (sad, sfx: trombone) तो लॉगिन बंद कर और पहले अपनी खुद की चाय का बिल निकलवा!
                """ : string.Empty)}
                {memeMid("mind_blown", "असली जुगाड़ गुरु मिल गया!")}
                """
        };
    }

    private static string BuildEnglishComedyScript(
        string speakerA,
        string speakerB,
        string bystander,
        int slot,
        bool isFull,
        bool includeMemes,
        bool dialogueEnabled,
        AnimStudio.Domain.Stories.ComedyToneStyle tone = AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick)
    {
        if (!dialogueEnabled)
        {
            return $"""
                [CAST]: {speakerA} | log | warm carved wood, huge googly eyes
                [CAST]: {speakerB} | cup | bright ceramic mug, bouncing steam
                [SCENE]: doorway set | day | slapstick | IMAGE: colorful 3D hallway with central wooden slapstick doorway and spotlight
                Me tip-toeing past the doorway thinking nobody saw that sneaky snack grab...
                {(includeMemes ? "[MEME]: shocked_face | BUSTED IN 4K!\n" : string.Empty)}Wait... why is everyone standing right behind the door?!
                """;
        }

        string memeMid(string key, string caption) => includeMemes ? $"[MEME]: {key} | {caption}\n" : string.Empty;

        if (slot == 5 && tone != AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries)
        {
            return $"""
                [CAST]: {speakerA} | scholar | crisp dark blazer, oversized black specs, red office file
                [CAST]: {speakerB} | child | crooked tie, ruffled hair, wide panicked eyes
                [CAST]: {bystander} | villager | office coffee tray, deadpan stare
                [SCENE]: {(tone == AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick ? "doorway set" : "modern city")} | day | slapstick | IMAGE: comic stylized 3D office conference doorway leading to desk with red file folder, no people
                [{speakerA}]: (angry, pointing, sfx: paper) Where is the red client file?! The board meeting starts in ninety seconds!
                [{speakerB}]: (scared, sfx: gasp) Sir, I finished every single chart at 3 AM — then the printer ate the final cover sheet!
                [{speakerA}]: (smug, sfx: slideup) Amazing... did the office Wi-Fi also get stuck in traffic on the way to my inbox?!
                {memeMid("brain_buffering", "BOSS PATIENCE: ZERO!")}[{bystander}]: (smug, pointing, sfx: cricket) Actually boss, he was still renaming the folder 'Final_Final_Real_2' ten minutes ago!
                [{speakerB}]: (sad) Why would you snitch during a budget freeze — my bonus just evaporated!
                [{speakerA}]: (proud, celebrate, sfx: tada) Good news team — the client postponed until Friday, so our stress target is officially completed!
                {(isFull ? $"""
                [SCENE]: comedy stage | sunset | laughing
                [{speakerB}]: (laughing, sfx: rimshot) Does that mean we celebrate with extra coffee now, boss?!
                [{speakerA}]: (angry, sfx: slidedown) Celebrate AFTER you back up that red file twice before five o'clock!
                """ : string.Empty)}
                {memeMid("khatam_tata_bye", "DEADLINE SAVED LAST SECOND!")}
                """;
        }

        if (slot == 6 && tone != AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries)
        {
            return $"""
                [CAST]: {speakerA} | bobble | bright windbreaker, oversized helmet, overconfident grin
                [CAST]: {speakerB} | bobble | teal hoodie, sweating forehead, nervous look
                [SCENE]: {(tone == AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick ? "doorway set" : "modern city")} | day | slapstick | IMAGE: vibrant 3D cartoon street doorway & traffic crossing with scooter lane, no people
                [{speakerA}]: (proud, sfx: engine) Hop on bro — my express scooter shortcut reaches the cafe in thirty seconds flat!
                [{speakerB}]: (scared, sfx: horn) Bro watch out!! There's a speed bump AND a tea cart right ahead — hit the brakes!
                [{speakerA}]: (scared, brakeStop, sfx: brake) Uh oh... tiny update: the brake cable snapped last week, start dragging both sneakers right now!
                {memeMid("shocked_face", "SHOE BRAKES ACTIVATED!")}[{speakerB}]: (angry, sfx: trombone) You turned my brand-new sneakers into emergency tire rubber just to save fifty cents?!
                [{speakerA}]: (proud, celebrate, sfx: tada) Hey look on the bright side — we stopped two inches before the samosa tray! Mission completed!
                {(isFull ? $"""
                [SCENE]: chai stall | sunset | playful
                [{speakerB}]: (smug, sfx: cricket) Incredible driving... except we took the wrong shortcut and ended up three blocks further away!
                [{speakerA}]: (facepalm, laughing, sfx: rimshot) Perfect! Now we walk back slowly so your sneakers cool down!
                """ : string.Empty)}
                {memeMid("run_comedy", "ZERO BRAKES, MAXIMUM DRAMA!")}
                """;
        }

        if (tone == AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries
            || (tone != AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick && slot % 3 == 2))
        {
            return $"""
                [CAST]: {speakerA} | tank | olive green turret, googly eyes, oversized barrel
                [CAST]: {speakerB} | tank | crimson armor plating, nervous eyebrows
                [SCENE]: tank arena | sunset | dramatic | IMAGE: stylized cartoon desert canyon tank arena with bunkers and smoke plumes, no people
                [{speakerA}]: (proud, sfx: engine) Step aside mini tank — one blast from this mega cannon ends the whole episode!
                [{speakerB}]: (scared, brakeStop, sfx: brake) Bro wait, stop right there — did you check what ammo you loaded in that barrel?!
                {memeMid("shocked_face", "WRONG AMMO LOADED!")}[SCENE]: tank arena | day | laughing | IMAGE: colorful cartoon tank canyon with tiny confetti puff and shocked birds, no people
                [{speakerA}]: (confused, sfx: slidedown) Wait... why did my super cannon just shoot one squeaky rubber duck?!
                [{speakerB}]: (proud, celebrate, sfx: tada) Victory by rubber ducky — mission completed, see you in the next episode!
                {(isFull ? $"""
                [{speakerA}]: (angry, sfx: rimshot) Stop laughing! Next episode I'm loading industrial bubble soap and foam rockets!
                [{speakerB}]: (smug, sfx: cricket) Sure buddy — wake me up when the duck squeaks louder than your turbo engine!
                """ : string.Empty)}
                {memeMid("emotional_damage", "TOTAL CONFUSION!")}
                """;
        }

        if (tone == AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick || slot % 3 == 0)
        {
            return $"""
                [CAST]: {speakerA} | log | carved wooden buddy, expressive giant eyes, sports bat
                [CAST]: {speakerB} | cup | pastel espresso dancer, golden rim, cheeky grin
                [SCENE]: bedroom | day | slapstick
                [{speakerA}]: (sleeping) Zzz... nobody knows my secret trophy heist plan yet...
                [{speakerB}]: (angry, pointing) Wake up sleepyhead — the alarm went off twenty minutes ago!
                [{speakerA}]: (waking up, scared, sfx: gasp) Whoa!! Zero noise, maximum stealth — time to run for that golden trophy!
                [SCENE]: doorway set | day | slapstick
                [{speakerA}]: (walking, smug, sfx: slideup) Tip-toe past the door without anyone noticing...
                {memeMid("brain_buffering", "LOOK BEHIND THE DOOR!")}[SCENE]: sky gauntlet | sunset | excited
                [{speakerB}]: (proud, celebrate, sfx: tada) Spoiler alert: both doors lead straight onto the bouncy sky bridge — prank completed!
                [{speakerA}]: (scared, brakeStop, sfx: brake) Whoa! Who put a trampoline right behind the exit door?!
                {(isFull ? $"""
                [{speakerB}]: (laughing, sfx: rimshot) Gravity just voted on your stealth mission — ten out of ten landing!
                [{speakerA}]: (sad, sfx: trombone) Next time I'm checking behind the curtain before doing dramatic tip-toe moves...
                """ : string.Empty)}
                {memeMid("shocked_face", "INSTANT REPLAY LOOP!")}
                """;
        }

        return $"""
            [CAST]: {speakerA} | bobble | bright orange hoodie, giant expressive cartoon eyes
            [CAST]: {speakerB} | bobble | cyan jacket, suspicious sideways glance
            [CAST]: {bystander} | cup | cafe mug mascot holding tray, unimpressed
            [SCENE]: chai stall | day | playful | IMAGE: bright stylized 3D cartoon corner cafe with floating neon mug sign, no people
            [{speakerB}]: (angry, sfx: horn) Bro, you texted 'two minutes away' forty minutes ago — why are you still wearing slippers?!
            [{speakerA}]: (smug, sfx: slideup) Relax, my spirit arrived on time — my slippers just got stuck buffering on the couch!
            {memeMid("brain_buffering", "EXCUSE LEVEL 999+")}[SCENE]: comedy stage | sunset | laughing | IMAGE: vibrant 3D cartoon stage with spotlight rings and brick wall, no people
            [{bystander}]: (smug, sfx: paper) Hilarious — anyway your friend ordered four extra snacks on your tab while waiting!
            [{speakerA}]: (scared, sfx: gasp) Wait... my payment app suddenly lost Wi-Fi right outside the door!
            {(isFull ? $"""
            [{speakerB}]: (proud, celebrate, sfx: tada) Nice try, I turned on my mobile hotspot — bill settlement completed!
            [{speakerA}]: (sad, sfx: trombone) Fine... next time I'm claiming my phone battery died in the elevator!
            """ : string.Empty)}
            {memeMid("emotional_damage", "CAUGHT ZERO SIGNAL!")}
            """;
    }

    private static IReadOnlyList<AutomationWebsiteLink> BuildTrackedLinks(
        AutomationRule rule,
        EcosystemSignalsSnapshot signals,
        StudioEcosystemConfig ecosystem,
        string dateKey)
    {
        var campaign = $"auto_{rule.SourceType.ToString().ToLowerInvariant()}_{dateKey.Replace("-", string.Empty)}";
        var content = SanitizeUtmValue(rule.TargetChannelHandle ?? rule.TargetChannelTitle ?? "channel");

        var wantedKeys = rule.FunnelWebsiteKeys.Count > 0
            ? rule.FunnelWebsiteKeys.ToList()
            : DefaultKeysForSource(rule.SourceType).ToList();

        // Always include the Social & Hub ecosystem portals for devotional/Panchang uploads when configured,
        // even on older saved rules that only had ["panchang", "studio"].
        if (IsDevotionalSourceType(rule.SourceType))
        {
            foreach (var requiredKey in new[] { "panchang", "social", "hub", "studio" })
            {
                if (!wantedKeys.Contains(requiredKey, StringComparer.OrdinalIgnoreCase))
                    wantedKeys.Add(requiredKey);
            }
        }

        var result = new List<AutomationWebsiteLink>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        if (!string.IsNullOrWhiteSpace(rule.SocialFunnelSlug)
            && signals.FunnelCampaigns.FirstOrDefault(c =>
                string.Equals(c.Slug, rule.SocialFunnelSlug.Trim(), StringComparison.OrdinalIgnoreCase)) is { } matchedCampaign
            && seen.Add(matchedCampaign.DestinationUrl))
        {
            var tracked = AppendUtm(matchedCampaign.DestinationUrl, campaign, content);
            result.Add(new AutomationWebsiteLink
            {
                Key = matchedCampaign.Slug,
                Label = string.IsNullOrWhiteSpace(matchedCampaign.CallToActionText) ? matchedCampaign.Title : matchedCampaign.CallToActionText,
                BaseUrl = matchedCampaign.DestinationUrl,
                TrackedUrl = tracked
            });
        }

        foreach (var key in wantedKeys)
        {
            var site = ecosystem.Websites.FirstOrDefault(w =>
                string.Equals(w.Key, key, StringComparison.OrdinalIgnoreCase));
            if (site is null || string.IsNullOrWhiteSpace(site.Url) || !seen.Add(site.Url)) continue;

            var targetBase = key.Equals("panchang", StringComparison.OrdinalIgnoreCase) && rule.SourceType == AutomationSourceType.AajKaItihaas
                ? site.Url.TrimEnd('/') + "/aaj-ka-itihaas"
                : key.Equals("panchang", StringComparison.OrdinalIgnoreCase) && rule.SourceType == AutomationSourceType.HinduFestival
                    ? site.Url.TrimEnd('/') + "/festivals"
                    : site.Url;

            result.Add(new AutomationWebsiteLink
            {
                Key = site.Key,
                Label = site.Name,
                BaseUrl = targetBase,
                TrackedUrl = AppendUtm(targetBase, campaign, content)
            });
        }

        if (IsDevotionalSourceType(rule.SourceType)
            && (ecosystem.StudioUrl?.Contains("keshavsingh.in", StringComparison.OrdinalIgnoreCase) ?? false))
        {
            void EnsureFallbackPortal(string key, string label, string url)
            {
                if (seen.Add(url))
                {
                    result.Add(new AutomationWebsiteLink
                    {
                        Key = key,
                        Label = label,
                        BaseUrl = url,
                        TrackedUrl = AppendUtm(url, campaign, content)
                    });
                }
            }

            if (!result.Any(l => l.Key.Equals("panchang", StringComparison.OrdinalIgnoreCase)))
                EnsureFallbackPortal("panchang", "Hindu Panchang & Choghadiya", "https://panchang.keshavsingh.in");
            if (!result.Any(l => l.Key.Equals("social", StringComparison.OrdinalIgnoreCase)))
                EnsureFallbackPortal("social", "Social Website & Creator Hub", "https://social.keshavsingh.in");
            if (!result.Any(l => l.Key.Equals("hub", StringComparison.OrdinalIgnoreCase)))
                EnsureFallbackPortal("hub", "Keshav Hub", "https://keshavsingh.in");
            if (!result.Any(l => l.Key.Equals("studio", StringComparison.OrdinalIgnoreCase)))
                EnsureFallbackPortal("studio", "AnimStudio AI", "https://studio.keshavsingh.in");
        }

        if (result.Count == 0)
        {
            foreach (var site in ecosystem.Websites.Take(2))
            {
                if (!seen.Add(site.Url)) continue;
                result.Add(new AutomationWebsiteLink
                {
                    Key = site.Key,
                    Label = site.Name,
                    BaseUrl = site.Url,
                    TrackedUrl = AppendUtm(site.Url, campaign, content)
                });
            }
        }

        return result;
    }

    private static IReadOnlyList<ComposedAutomationContent> ComposeDailyRashifal(
        AutomationRule rule,
        EcosystemSignalsSnapshot signals,
        IReadOnlyList<AutomationWebsiteLink> links,
        string? primaryLink,
        bool isHindi)
    {
        var report = DailyRashifalEngine.BuildReport(signals);
        if (!string.IsNullOrWhiteSpace(rule.CustomTopicPrompt))
        {
            var rashiMatch = report.Rashis.FirstOrDefault(r =>
                rule.CustomTopicPrompt.Contains(r.Key, StringComparison.OrdinalIgnoreCase)
                || rule.CustomTopicPrompt.Contains(r.EnglishName, StringComparison.OrdinalIgnoreCase)
                || rule.CustomTopicPrompt.Contains(r.HindiName, StringComparison.OrdinalIgnoreCase));
            if (rashiMatch is not null)
                return [DailyRashifalEngine.ComposeSingleRashiPackage(report, rashiMatch, rule, links, primaryLink, isHindi)];
        }

        return [DailyRashifalEngine.ComposeCombinedOverviewPackage(report, rule, links, primaryLink, isHindi)];
    }

    private static IReadOnlyList<string> DefaultKeysForSource(AutomationSourceType sourceType) => sourceType switch
    {
        AutomationSourceType.HinduPanchang or AutomationSourceType.HinduFestival or AutomationSourceType.DailyKatha or AutomationSourceType.DailyRashifal or AutomationSourceType.DevotionalPrarthana
            => ["panchang", "social", "hub", "studio"],
        AutomationSourceType.AajKaItihaas
            => ["panchang", "blog", "pratiyogita", "studio"],
        AutomationSourceType.Pratiyogita
            => ["pratiyogita", "social", "hub", "studio"],
        AutomationSourceType.FunnyComedy
            => ["hub", "studio", "pratiyogita", "social"],
        _ => ["studio", "hub", "social", "panchang"]
    };

    private static string BuildDescription(
        AutomationRule rule,
        string coreBody,
        IReadOnlyList<AutomationWebsiteLink> links,
        IReadOnlyList<string> tags,
        IReadOnlyList<string>? curatedHashtags = null,
        string? subscribeLine = null)
    {
        var sb = new StringBuilder();
        sb.AppendLine(coreBody.Trim());
        sb.AppendLine();

        var linkLines = YouTubePolicyComplianceSanitizer.FormatRootPortalLines(
            links.Select(l => (l.Label, (string?)(string.IsNullOrWhiteSpace(l.BaseUrl) ? l.TrackedUrl : l.BaseUrl))),
            maxCount: 4);
        if (linkLines.Count > 0)
        {
            foreach (var line in linkLines)
                sb.AppendLine(line);
            sb.AppendLine();
        }

        if (!string.IsNullOrWhiteSpace(subscribeLine))
        {
            sb.AppendLine(subscribeLine.Trim());
            sb.AppendLine();
        }

        if (!string.IsNullOrWhiteSpace(rule.DescriptionFooterOverride))
        {
            sb.AppendLine(rule.DescriptionFooterOverride.Trim());
            sb.AppendLine();
        }

        var hashLine = curatedHashtags is { Count: > 0 }
            ? string.Join(" ", curatedHashtags.Take(8))
            : string.Join(" ", tags.Take(8).Select(t => "#" + new string([.. t.Where(char.IsLetterOrDigit)])));
        if (!string.IsNullOrWhiteSpace(hashLine))
        {
            sb.AppendLine(hashLine.Trim());
        }

        return sb.ToString().Trim();
    }

    private static string FriendlyComedyStyleLabel(AnimStudio.Domain.Stories.ComedyToneStyle tone, bool isHindi) => tone switch
    {
        AnimStudio.Domain.Stories.ComedyToneStyle.DesiKhadiSitcom => isHindi ? "देसी खड़ी कॉमेडी शॉर्ट" : "Desi Sitcom Comedy",
        AnimStudio.Domain.Stories.ComedyToneStyle.KhadiBhasha => isHindi ? "खड़ी भाषा देसी कॉमेडी" : "Khadi Bhasha Comedy",
        AnimStudio.Domain.Stories.ComedyToneStyle.TuTadak => isHindi ? "असली यारों वाला देसी रोस्ट" : "Buddy Banter Comedy",
        AnimStudio.Domain.Stories.ComedyToneStyle.RoastAndTwist => isHindi ? "रोस्ट और ट्विस्ट कॉमेडी" : "Roast & Twist Comedy",
        AnimStudio.Domain.Stories.ComedyToneStyle.FamilyClean => isHindi ? "फैमिली कॉमेडी शॉर्ट" : "Family Comedy Short",
        AnimStudio.Domain.Stories.ComedyToneStyle.GlobalSlapstick => isHindi ? "3D स्लैपस्टिक कॉमेडी" : "3D Slapstick Comedy",
        AnimStudio.Domain.Stories.ComedyToneStyle.TankSeries => isHindi ? "कार्टून टैंक कॉमेडी" : "Cartoon Tank Series",
        _ => isHindi ? "देसी 3D कॉमेडी शॉर्ट" : "3D Comedy Short"
    };

    private static string BuildPinnedComment(string headline, IReadOnlyList<AutomationWebsiteLink> links)
    {
        var cleanHeadline = YouTubePolicyComplianceSanitizer.NormalizeUrlsToRootDomain(headline);
        if (links.Count <= 1) return cleanHeadline;
        var extraLines = YouTubePolicyComplianceSanitizer.FormatRootPortalLines(
            links.Skip(1).Select(l => (l.Label, (string?)(string.IsNullOrWhiteSpace(l.BaseUrl) ? l.TrackedUrl : l.BaseUrl))),
            maxCount: 3,
            primaryPrefix: "• ",
            secondaryPrefix: "• ");
        return extraLines.Count == 0 ? cleanHeadline : $"{cleanHeadline}\n\n{string.Join("\n", extraLines)}".Trim();
    }

    private static EcosystemChannelItem? ResolveChannelMeta(AutomationRule rule, StudioEcosystemConfig ecosystem)
    {
        if (ecosystem.Channels.Count == 0) return null;
        return ecosystem.Channels.FirstOrDefault(c =>
                   (!string.IsNullOrWhiteSpace(rule.TargetChannelId) && string.Equals(c.ChannelId, rule.TargetChannelId, StringComparison.OrdinalIgnoreCase))
                   || (!string.IsNullOrWhiteSpace(rule.TargetChannelHandle) && string.Equals(c.Handle, rule.TargetChannelHandle, StringComparison.OrdinalIgnoreCase)))
               ?? ecosystem.Channels.FirstOrDefault(c => c.IsPrimary);
    }

    private static List<string> MergeTags(IEnumerable<string> signalTags, IReadOnlyList<string> channelTags, IReadOnlyList<string> channelHashtags)
    {
        var merged = new List<string>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var raw in signalTags.Concat(channelTags).Concat(channelHashtags))
        {
            var cleaned = raw?.Trim().TrimStart('#');
            if (string.IsNullOrWhiteSpace(cleaned) || cleaned.Length > 45) continue;
            if (seen.Add(cleaned)) merged.Add(cleaned);
            if (merged.Count >= MaxTagCount) break;
        }
        return merged;
    }

    private static string ApplyPromptOverride(AutomationRule rule, string generated) =>
        string.IsNullOrWhiteSpace(rule.PromptTemplateOverride)
            ? generated
            : $"{rule.PromptTemplateOverride.Trim()}\n\n{generated}";

    private static string AppendUtm(string url, string campaign, string content)
    {
        var sep = url.Contains('?') ? "&" : "?";
        return $"{url}{sep}utm_source=youtube&utm_medium=automation&utm_campaign={Uri.EscapeDataString(campaign)}&utm_content={Uri.EscapeDataString(content)}";
    }

    private static string SanitizeUtmValue(string raw)
    {
        var chars = raw.Trim().TrimStart('@').Where(c => char.IsLetterOrDigit(c) || c == '-' || c == '_').ToArray();
        return chars.Length > 0 ? new string(chars).ToLowerInvariant() : "creator";
    }

    private static (string SpeakerA, string SpeakerB) ResolveSpeakerPair(
        AutomationRule rule,
        string title,
        string? deityOrSage,
        bool isHindi = true)
    {
        if (!string.IsNullOrWhiteSpace(rule.SpeakerAName) && !string.IsNullOrWhiteSpace(rule.SpeakerBName))
            return (rule.SpeakerAName.Trim(), rule.SpeakerBName.Trim());

        var combined = $"{title} {deityOrSage}".ToLowerInvariant();
        if (isHindi)
        {
            if (combined.Contains("vaikunth", StringComparison.Ordinal) || combined.Contains("वैकुंठ", StringComparison.Ordinal) || combined.Contains("harihar", StringComparison.Ordinal) || combined.Contains("हरिहर", StringComparison.Ordinal))
                return ("भगवान श्रीहरि विष्णु", "भगवान शिव");
            if (combined.Contains("dev deepawali", StringComparison.Ordinal) || combined.Contains("देव दीपावली", StringComparison.Ordinal) || combined.Contains("त्रिपुरासुर", StringComparison.Ordinal))
                return ("भगवान शिव", "देवर्षि नारद मुनि");
            if (combined.Contains("markandeya", StringComparison.Ordinal) || combined.Contains("मार्कण्डेय", StringComparison.Ordinal) || combined.Contains("प्रदोष", StringComparison.Ordinal))
                return ("बालक मार्कण्डेय", "भगवान शिव");
            if (combined.Contains("neelkanth", StringComparison.Ordinal) || combined.Contains("नीलकंठ", StringComparison.Ordinal) || combined.Contains("समुद्र मंथन", StringComparison.Ordinal))
                return ("भगवान शिव", "नारद मुनि");
            if (combined.Contains("savitri", StringComparison.Ordinal) || combined.Contains("सावित्री", StringComparison.Ordinal))
                return ("देवी सावित्री", "धर्मराज यम");
            if (combined.Contains("nachiketa", StringComparison.Ordinal) || combined.Contains("नचिकेता", StringComparison.Ordinal))
                return ("बालक नचिकेता", "यमराज");
            if (combined.Contains("dhruv", StringComparison.Ordinal) || combined.Contains("ध्रुव", StringComparison.Ordinal))
                return ("भक्त ध्रुव", "देवर्षि नारद मुनि");
            if (combined.Contains("harishchandra", StringComparison.Ordinal) || combined.Contains("हरिश्चंद्र", StringComparison.Ordinal))
                return ("राजा हरिश्चंद्र", "महर्षि विश्वामित्र");
            if (combined.Contains("prahlad", StringComparison.Ordinal) || combined.Contains("प्रह्लाद", StringComparison.Ordinal))
                return ("भक्त प्रह्लाद", "देवर्षि नारद मुनि");
            if (combined.Contains("sudama", StringComparison.Ordinal) || combined.Contains("सुदामा", StringComparison.Ordinal))
                return ("सुदामा", "भगवान श्रीकृष्ण");
            if (combined.Contains("arjun", StringComparison.Ordinal) || combined.Contains("अर्जुन", StringComparison.Ordinal) || combined.Contains("gita", StringComparison.Ordinal))
                return ("अर्जुन", "भगवान श्रीकृष्ण");
            if (combined.Contains("hanuman", StringComparison.Ordinal) || combined.Contains("हनुमान", StringComparison.Ordinal))
                return ("भगवान श्रीराम", "भक्त हनुमान");
        }

        var (inferredA, inferredB) = DialogueScriptParser.InferCharacterPairFromTitle(title, rule.SourceType.ToString());
        if (!string.IsNullOrWhiteSpace(inferredA) && !string.IsNullOrWhiteSpace(inferredB))
            return (inferredA, inferredB);

        var focus = !string.IsNullOrWhiteSpace(deityOrSage) ? deityOrSage.Trim() : (isHindi ? "जिज्ञासु" : "Curious Mind");
        return (isHindi ? "आचार्य" : "Acharya", focus);
    }

    private static (string Title, string Script) BuildHindiKathaPackage(
        AutomationRule rule,
        EcosystemDailyKathaSignal k,
        string dateKey,
        string? primaryLink,
        string speakerA,
        string speakerB)
    {
        var combined = $"{k.Title} {k.DeityOrSage} {k.StorySummary}".ToLowerInvariant();
        var mantra = !string.IsNullOrWhiteSpace(k.SanskritMantra)
            ? k.SanskritMantra.Trim()
            : "ॐ नमो भगवते वासुदेवाय";

        var fullStory = IsFullStoryMode(rule) || rule.VideoFormat == AutomationVideoFormat.Wide;
        var summaryBody = LocalizeBriefSummaryHindi(k.StorySummary, $"{k.Title} का यह अद्भुत प्रसंग हमें भक्ति, संयम और धर्म के मार्ग पर आगे बढ़ने की प्रेरणा देता है।");
        var moralBody = LocalizeBriefSummaryHindi(k.MoralTeaching, "सच्ची श्रद्धा, धैर्य और सद्कर्म से जीवन के हर संकट पर विजय मिलती है।");

        if (combined.Contains("vaikunth", StringComparison.Ordinal)
            || combined.Contains("वैकुंठ", StringComparison.Ordinal)
            || combined.Contains("harihar", StringComparison.Ordinal)
            || combined.Contains("हरिहर", StringComparison.Ordinal)
            || combined.Contains("कमलनयन", StringComparison.Ordinal))
        {
            var title = Truncate("वैकुंठ चतुर्दशी और हरिहर मिलन की अमर कथा | विष्णु जी के १,००० कमल व सुदर्शन चक्र रहस्य", MaxTitleLength);
            var script = fullStory
                ? $"""
                   [SCENE]: palace court | dawn | regal | IMAGE: radiant golden celestial palace of Vaikuntha with lotus pillars, drifting clouds and divine starlight
                   [CAST]: भगवान श्रीहरि विष्णु | divine | radiant azure silk dhoti, bright pitambara silk robes, glittering tall gold kiritamukut crown, vaijayanti floral garland and spinning sudarshana chakra
                   [CAST]: भगवान शिव | divine | sacred white vibhuti ash skin, jata topknot with glowing crescent moon and ganga stream, snake necklace, tiger-skin drape and golden trishul
                   [CAST]: देवर्षि नारद मुनि | sage | saffron dhoti, wooden veena, serene sage smile and glowing tilak
                   [सूत्रधार]: (waving, wide) आज कार्तिक शुक्ल चतुर्दशी — वैकुंठ चतुर्दशी और पावन हरिहर मिलन का वह दिव्य पर्व है जब काशी में श्रीहरि विष्णु ने शिवलिंग पर अपना कमल नेत्र अर्पित किया! आइए जानें पूरी कथा और हरिहर मिलन की पूजा विधि।
                   [देवर्षि नारद मुनि]: (praying, closeup) नारायण नारायण! हे जगतपति भगवान श्रीहरि, आज वैकुंठ चतुर्दशी की इस पावन वेला में आप वैकुंठधाम से निकलकर पृथ्वीलोक पर काशी नगरी क्यों पधार रहे हैं?
                   [भगवान श्रीहरि विष्णु]: (proud, twoShot) हे देवर्षि नारद! शिव पुराण का परम सत्य है — शिवस्य हृदयं विष्णुः विष्णोश्च हृदयं शिवः! आज मैं काशी विश्वनाथ में १,००० स्वर्ण कमलों से महादेव का पूजन कर हरि और हर की एकता स्थापित करूँगा।
                   [SCENE]: river ghat | dawn | serene | IMAGE: sacred Manikarnika Ganga ghat in Kashi at golden sunrise with carved stone steps, floating brass diyas and serene misty river
                   [सूत्रधार]: (walking) मणिकर्णिका घाट के निर्मल गंगा जल में अरुणोदय स्नान करके भगवान श्रीहरि विष्णु ने १,००० दिव्य स्वर्ण कमल एकत्रित किए और पार्थिव काशी विश्वनाथ शिवलिंग के समक्ष आसन ग्रहण किया।
                   [देवर्षि नारद मुनि]: (waving, happy) देखिए काशी का यह अद्भुत दृश्य! आज न आकाश से पुष्पवर्षा थम रही है और न ही घंटा-नाद — स्वयं पालनहार हरि, महादेव की आराधना कर रहे हैं!
                   [SCENE]: temple | sunset | glowing | IMAGE: sacred carved stone Kashi Vishwanath sanctum glowing with black Shivling, marigolds, hanging brass bells and hundreds of golden lamps
                   [भगवान श्रीहरि विष्णु]: (praying, lotus, closeUpSpeaker) हे आशुतोष महादेव! प्रत्येक पावन नाम के साथ मैं एक स्वर्ण कमल आपके चरणों में अर्पित करता हूँ — ॐ शिवाय नमः, ॐ विश्वनाथ्याय नमः!
                   [सूत्रधार]: (reactionZoom) भगवान विष्णु एकाग्र भक्ति से ९९९ कमल अर्पित कर चुके थे — तभी अपने प्रिय हरि की निष्काम भक्ति का आदर्श संसार को दिखाने हेतु, भगवान शिव ने १,०००वाँ अंतिम स्वर्ण कमल अदृश्य कर दिया!
                   [भगवान श्रीहरि विष्णु]: (surprised, lotus) अरे! मेरे संकल्प के ९९९ कमल पूर्ण हो गए, किंतु थाल में अंतिम १,०००वाँ कमल नहीं है! यदि मैं आसन से उठा तो सहस्रनाम पूजन का व्रत खंडित हो जाएगा... अब क्या करूँ?
                   [देवर्षि नारद मुनि]: (surprised, praying) हा नाथ! केवल एक कमल कम है और मध्यरात्रि निशीथ वेला बीती जा रही है — अब सहस्र कमल अर्पण कैसे पूर्ण होगा?!
                   [भगवान श्रीहरि विष्णु]: (proud, praying, closeUpSpeaker) चिंता न करो नारद! वेद मुझे 'कमलनयन' अर्थात् कमल जैसे नेत्रों वाला पुकारते हैं! जब पुष्प कम पड़ गया, तो मैं स्वयं अपना नेत्र कमल बनाकर अपने आराध्य महादेव को अर्पित करता हूँ! {mantra}!
                   [SCENE]: temple | dawn | radiant | IMAGE: luminous Kashi Vishwanath temple sanctum bathed in golden celestial dawn light with glowing Shivling, 1000 lotuses and floating lamps
                   [सूत्रधार]: (reactionZoom) जैसे ही श्रीहरि ने अपना दायाँ नेत्र अर्पित करने हेतु हाथ उठाया, काशी विश्वनाथ का शिवलिंग करोड़ों सूर्यों के तेज से दमक उठा और साक्षात् त्रिशूलधारी भगवान शिव प्रकट होकर विष्णु जी का हाथ थाम लिया!
                   [भगवान शिव]: (proud, trishul, closeUpSpeaker) ठहरो मेरे प्रिय हरि! आपके इस अनन्य प्रेम और समर्पण ने संपूर्ण सृष्टि को धन्य कर दिया! आज से समस्त ब्रह्मांड सदैव आपको 'कमलनयन' कहकर वंदन करेगा!
                   [भगवान श्रीहरि विष्णु]: (praying, happy) हे करुणासागर भोलेनाथ! आपके दर्शन मात्र से मेरा जीवन और यह काशी तीर्थ सार्थक हो गया!
                   [भगवान शिव]: (blessing, chakra, twoShot) हे श्रीहरि! जैसे आपने मेरे लिए अपना नेत्र अर्पित करना चाहा, उसी प्रेम के प्रतिफल में आज मैं आपको अपना अजेय, तेजोमय 'सुदर्शन चक्र' प्रदान करता हूँ — जो सदैव धर्म और भक्तों की रक्षा करेगा!
                   [भगवान श्रीहरि विष्णु]: (proud, chakra, blessing) धन्य हो देवाधिदेव महादेव! आज कार्तिक शुक्ल चतुर्दशी को 'हरिहर मिलन' पर मैं आपको अपनी प्रिय तुलसी अर्पित करता हूँ और आपके प्रिय बेलपत्र को मस्तक पर धारण करता हूँ!
                   [भगवान शिव]: (happy, lotus) हरिहर मिलन कैसे किया जाता है, सुनिए — आज मध्यरात्रि निशीथ वेला में श्रीहरि और शिव जी की संयुक्त आरती कर, शिव जी को तुलसी व विष्णु जी को बेलपत्र चढ़ाकर १४ घी के दीप जलाने से वैकुंठ के द्वार खुल जाते हैं!
                   [सूत्रधार]: (praying, diya, wide) आज की पावन वैकुंठ चतुर्दशी एवं हरिहर मिलन कथा की सीख — ईश्वर के रूप अनेक हो सकते हैं, किंतु प्रेम, समर्पण और एकता का तत्व एक ही है। {PanchangInviteHi}
                   """
                : $"""
                   [SCENE]: temple | night | glowing | IMAGE: sacred Kashi Vishwanath temple sanctum glowing with Shivling, lotus flowers and brass diyas
                   [CAST]: भगवान श्रीहरि विष्णु | divine | azure silk dhoti, pitambara, gold mukut crown, sudarshana chakra
                   [CAST]: भगवान शिव | divine | sacred ash skin, crescent moon jata crown, vasuki snake, trishul
                   [सूत्रधार]: (waving) कार्तिक शुक्ल चतुर्दशी — वैकुंठ चतुर्दशी एवं हरिहर मिलन की रात काशी में कैसा अद्भुत चमत्कार हुआ जब भगवान विष्णु ने भगवान शिव को १,००० स्वर्ण कमल अर्पित किए?
                   [भगवान श्रीहरि विष्णु]: (surprised, lotus) ९९९ कमल अर्पित हो चुके — पर अंतिम १,०००वाँ कमल कहाँ गया? वेद मुझे कमलनयन कहते हैं, तो आज मैं अपना नेत्र ही महादेव को अर्पित करूँगा!
                   [भगवान शिव]: (proud, trishul, closeUpSpeaker) ठहरो मेरे प्रिय हरि! आपके इस अनन्य समर्पण से प्रसन्न होकर मैं आपको अजेय 'सुदर्शन चक्र' प्रदान करता हूँ — आज से हरि और हर सदैव एक हैं!
                   [भगवान श्रीहरि विष्णु]: (blessing, chakra, twoShot) आज से शिव को तुलसी और विष्णु को बेलपत्र अर्पित होंगे — हर हर महादेव, जय श्री हरि! {mantra}।
                   [सूत्रधार]: (praying) जीवन सीख — सच्ची भक्ति सभी भेदभाव मिटाकर वैकुंठ के द्वार खोलती है। {PanchangInviteHi}
                   """;
            return (title, script);
        }

        if (combined.Contains("dev deepawali", StringComparison.Ordinal)
            || combined.Contains("देव दीपावली", StringComparison.Ordinal)
            || combined.Contains("त्रिपुरासुर", StringComparison.Ordinal)
            || combined.Contains("tripurasura", StringComparison.Ordinal))
        {
            var title = Truncate("कार्तिक पूर्णिमा और देव दीपावली की अमर कथा | भगवान शिव त्रिपुरारी व काशी दीपदान", MaxTitleLength);
            var script = $"""
                [SCENE]: temple | night | glowing | IMAGE: sacred Kashi Ganga ghats illuminated with thousands of glowing earthen diyas at Karthik Purnima night
                [CAST]: भगवान शिव | divine | sacred ash skin, crescent moon jata, gold trishul, bow
                [CAST]: देवर्षि नारद मुनि | sage | saffron dhoti, wooden veena
                [सूत्रधार]: (waving, wide) कार्तिक पूर्णिमा को मनाया जाने वाला देव दीपावली पर्व उस दिव्य रात्रि की स्मृति है जब स्वयं देवतागण स्वर्ग से काशी के गंगा घाटों पर लाखो दीप जलाने उतरे थे।
                [देवर्षि नारद मुनि]: (surprised, praying) हे देवाधिदेव महादेव! तारकासुर के तीनों पुत्रों तारकाक्ष, कमलाक्ष और विद्युन्माली ने सोने, चांदी और लोहे के तीन अभेद्य नगर — 'त्रिपुर' बसाकर तीनों लोकों में हाहाकार मचा रखा है!
                [भगवान शिव]: (proud, bow, closeUpSpeaker) शांत हो जाओ देवगण! जब धरती और आकाश स्वयं रथ बनें, सूर्य-चंद्र पहिये बनें और भगवान विष्णु मेरे बाण की शक्ति बनें — तब अहंकार के वे तीनों पुर एक ही बाण से भस्म होंगे: {mantra}।
                [सूत्रधार]: (aarti, diya, wide) अभिजित क्षण में तीनों पुर एक सीध में आए और भगवान शिव त्रिपुरारी ने एक ही दिव्य पाशुपत बाण से त्रिपुरासुर का संहार कर दिया। हर्षित देवताओं ने कार्तिक पूर्णिमा को काशी के तट पर अनगिनत दीप प्रज्वलित कर देव दीपावली मनाई!
                [सूत्रधार]: (praying) कथा की सीख — अहंकार चाहे कितना भी सुरक्षित किला बना ले, धर्म और करुणा की एकजुट ज्योति अंधकार को सदा के लिए मिटा देती है। {PanchangInviteHi}
                """;
            return (title, script);
        }

        if (combined.Contains("markandeya", StringComparison.Ordinal)
            || combined.Contains("मार्कण्डेय", StringComparison.Ordinal)
            || combined.Contains("प्रदोष", StringComparison.Ordinal))
        {
            var title = Truncate($"मार्कण्डेय ऋषि और भगवान शिव की अमर कथा | प्रदोष व्रत महामृत्युंजय महिमा", MaxTitleLength);
            var script = fullStory
                ? $"""
                   [SCENE]: forest ashram | dawn | serene
                   [सूत्रधार]: (waving, wide) आज की यह पावन पौराणिक कथा प्रदोष वेला की महाशक्ति और ऋषि मृकण्डु के तेजस्वी पुत्र बालक मार्कण्डेय की अटूट शिव-भक्ति की अमर गाथा है। प्राचीन समय में आर्यावर्त के शांत तपोवन में ऋषि मृकण्डु और उनकी धर्मपत्नी माता मरुदमती संतान सुख की कामना से महादेव की आराधना करते रहे।
                   [ऋषि मृकण्डु]: (praying, diya) हे करुणासागर देवाधिदेव महादेव! हमारे तपोवन में धर्म और तपस्या का दीपक प्रज्वलित रखने के लिए एक सुयोग्य संतान का वरदान दीजिए।
                   [माता मरुदमती]: (praying) हे आशुतोष शंभो! हम वर्षों से निष्काम भाव से आपकी उपासना में लीन हैं — कृपया हमारी भक्ति स्वीकार करें।
                   [सूत्रधार]: (serene) उनकी निष्काम भक्ति से प्रसन्न होकर स्वयं महादेव प्रकट हुए और अनूठी परीक्षा रखी — सौ वर्ष का गुणहीन पुत्र या केवल सोलह वर्ष की अल्पायु वाला सर्वगुणसंपन्न शिवभक्त बालक?
                   [ऋषि मृकण्डु]: (proud, twoShot) हे प्रभो! सौ वर्षों का अज्ञान भला किस काम का? हमें तो वह अल्पजीवी किंतु धर्मनिष्ठ और शिवभक्त पुत्र ही स्वीकार है जो जीवन को परम सत्य से आलोकित कर दे।
                   [SCENE]: river ghat | day | peaceful
                   [सूत्रधार]: (happy) महादेव के वरदान से तेजस्वी बालक मार्कण्डेय का जन्म हुआ। माता-पिता के संस्कारों से मार्कण्डेय बचपन से ही वेदों और शिव मंत्र के परम साधक बन गए।
                   [{speakerA}]: (walking, happy, book) हे पूज्य पिताजी, मेरी सोलहवीं वर्षगाँठ समीप आ रही है, फिर आपके मुख पर यह गहरी चिंता और नेत्रों में अश्रु किस कारण हैं? कृपया यह रहस्य न छिपाएं।
                   [ऋषि मृकण्डु]: (sad, reactionZoom) वत्स मार्कण्डेय, तुम्हारे जन्म से पूर्व महादेव ने केवल सोलह वर्ष की ही आयु का विधान लिखा था। अब तुम्हारे जीवन का अंतिम प्रहर निकट आ रहा है।
                   [{speakerA}]: (proud, closeup) पिताजी, तनिक भी शोक न करें! जब महाकाल भगवान शिव सृष्टि के नियंता हैं, तब उनके चरणों की शरण में मृत्यु भी अमरता का द्वार बन जाती है।
                   [SCENE]: temple | sunset | glowing
                   [सूत्रधार]: (aarti, diya) बालक मार्कण्डेय प्रदोष वेला में संगम तट के पावन शिव मंदिर पहुँचे और दीप प्रज्वलित कर महादेव की एकाग्र भक्ति में लीन हो गए। चारों ओर मंत्रोच्चार गूँजने लगा: {mantra}।
                   [{speakerA}]: (aarti, diya) हे देवाधिदेव महादेव, प्रदोष वेला में यह पार्थिव शिवलिंग मेरी शरण है — ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्!
                   [SCENE]: cosmos | night | radiant
                   [यमराज]: (walking, angry, pointing, baton, lowDramatic) हे बालक मार्कण्डेय! सोलह वर्ष की आयु पूर्ण हो चुकी है। मृत्यु के अटल नियम से देवता और ऋषि भी मुक्त नहीं हो सकते। अब मेरे साथ यमलोक चलो!
                   [{speakerA}]: (praying, diya, closeUpSpeaker) हे धर्मराज यम, मैं महादेव के ध्यान और प्रदोष पूजन में स्थित हूँ। जब तक शिव आराधना पूर्ण नहीं होती, मैं अपने आराध्य के चरण नहीं छोड़ सकता!
                   [सूत्रधार]: (surprised, reactionZoom) जब यमराज ने कालपाश फेंका, तब नन्हे मार्कण्डेय ने भक्तिपूर्वक शिवलिंग का आलिंगन कर लिया — और उसी क्षण साक्षात् त्रिशूलधारी भगवान शिव प्रचंड दिव्य ज्योति से प्रकट हो गए!
                   [{speakerB}]: (proud, trishul, closeUpSpeaker) ठहरो धर्मराज! जो भक्त निष्काम प्रेम और प्रदोष भक्ति से मेरे चरणों में समर्पित होता है, काल उसे स्पर्श भी नहीं कर सकता। आज से मार्कण्डेय कल्प के अंत तक अजर-अमर रहेंगे!
                   [यमराज]: (praying, surprised) धन्य हो भक्तवत्सल महादेव! धन्य है बालक मार्कण्डेय की भक्ति — आज कालपाश स्वयं आपकी करुणा के आगे नतमस्तक है!
                   [{speakerA}]: (praying, twoShot) हे भक्तवत्सल शंभो! आपकी असीम कृपा से संपूर्ण जगत में महामृत्युंजय मंत्र और प्रदोष व्रत की महिमा सदैव अमर रहेगी।
                   [सूत्रधार]: (praying, wide) आज की पावन कथा की सीख — कठिनतम संकट में भी भय के बजाय ईश्वर पर अडिग विश्वास और सद्कर्म ही मनुष्य को विजयी बनाते हैं। {PanchangInviteHi}
                   """
                : $"""
                   [SCENE]: temple | sunset | glowing
                   [सूत्रधार]: (waving) सोलह वर्ष की अल्पायु का वरदान पाने वाले बालक मार्कण्डेय ने प्रदोष वेला में साक्षात् महाकाल महादेव से अमरता कैसे प्राप्त की?
                   [{speakerA}]: (aarti, diya) पिताजी, महादेव की शरण में मृत्यु भी झुक जाती है। मैं आज प्रदोष काल में अखंड महामृत्युंजय जप करूँगा: {mantra}।
                   [SCENE]: cosmos | night | radiant
                   [यमराज]: (pointing, angry, baton) बालक मार्कण्डेय! तुम्हारे सोलह वर्ष पूर्ण हुए!
                   [{speakerB}]: (proud, trishul, closeUpSpeaker) ठहरो धर्मराज! मेरे अनन्य भक्त मार्कण्डेय पर कालपाश नहीं चल सकता — आज से यह अजर-अमर चिरंजीवी रहेगा!
                   [सूत्रधार]: (praying) जीवन सीख — अटल श्रद्धा और समर्पण हर महासंकट को विजय में बदल देते हैं। {PanchangInviteHi}
                   """;
            return (title, script);
        }

        if (combined.Contains("neelkanth", StringComparison.Ordinal)
            || combined.Contains("नीलकंठ", StringComparison.Ordinal)
            || combined.Contains("समुद्र मंथन", StringComparison.Ordinal))
        {
            var title = Truncate($"समुद्र मंथन और भगवान शिव के नीलकंठ अवतार की संपूर्ण कथा | जीवन संदेश", MaxTitleLength);
            var script = $"""
                [सूत्रधार]: (waving) यह दिव्य कथा उस महासमुद्र मंथन की है जब अमरत्व और सृष्टि कल्याण के लिए देवताओं और असुरों ने मिलकर विशाल क्षीरसागर को मथा। मंदराचल पर्वत की मथानी और नागराज वासुकि की नेती बनी, किंतु अमृत से पहले जो प्रकट हुआ उसने तीनों लोकों को कंपकंपा दिया।
                [SCENE]: river bank | sunset | dramatic
                [{speakerB}]: (surprised) हे प्रभो श्रीहरि, समुद्र मंथन से अमृत के स्थान पर यह भयंकर कालकूट हलाहल विष निकल आया है! इसकी ज्वाला से समस्त वनस्पतियाँ, आकाश और प्राणी भस्म होने लगे हैं, अब सृष्टि की रक्षा कैसे होगी?
                [सूत्रधार]: चारों दिशाओं में त्राहि-त्राहि मच गई। ऐसे विकट क्षण में न कोई धन काम आया, न कोई अभिमान — तब सभी देवतागण करुण पुकार लेकर कैलाश पर्वत पर भगवान आशुतोष महादेव की शरण में पहुँचे।
                [SCENE]: himalaya | dawn | radiant
                [{speakerA}]: (praying) शांत हो जाओ देवगण! जब जीवन में विष और अमृत का मंथन होता है, तब पहले कड़वे संकटों को स्वीकार करना पड़ता है। लोककल्याण के लिए मैं स्वयं इस हलाहल विष को ग्रहण करता हूँ।
                [{speakerB}]: (confused) किंतु हे देवाधिदेव महादेव! यह विष इतना प्रबल है कि यदि आपने इसे पिया, तो संपूर्ण सृष्टि का संतुलन डगमगा सकता है।
                [{speakerA}]: (proud) चिन्ता न करो नारद! विश्व के मंगल के लिए मैं इस विष को न भीतर जाने दूँगा और न बाहर फैलने दूँगा — मैं इसे अपने कंठ में ही धारण करूँगा।
                [सूत्रधार]: महादेव ने निर्भय होकर हथेली पर संपूर्ण हलाहल विष लिया और जगत कल्याण की भावना से उसे कंठ में धारण कर लिया। विष के प्रभाव से महादेव का कंठ नीला हो गया और वे संपूर्ण ब्रह्मांड में 'नीलकंठ' कहलाए!
                [{speakerB}]: (praying) धन्य हो करुणासागर नीलकंठ! आज आपने हमें सिखाया कि सच्चा नेतृत्व सुख बांटने में नहीं, बल्कि समाज के विष को भी प्रेम और धैर्य से थाम लेने में है। {mantra}।
                [सूत्रधार]: कुछ समय पश्चात् धन्वंतरि भगवान अमृत कलश लेकर प्रकट हुए और देवताओं को नवजीवन प्राप्त हुआ। आज भी जीवन में सफलता से पहले संघर्षों का विष सामने आता है — जो धैर्य और परोपकार से उसे थाम लेता है, वही महान बनता है। {PanchangInviteHi}
                """;
            return (title, script);
        }

        if (combined.Contains("dhruv", StringComparison.Ordinal) || combined.Contains("ध्रुव", StringComparison.Ordinal))
        {
            var title = Truncate($"भक्त ध्रुव और देवर्षि नारद मुनि की संपूर्ण कथा | ध्रुव तारा की अमिट तपस्या", MaxTitleLength);
            var script = fullStory
                ? $"""
                   [सूत्रधार]: (waving) यह पावन कथा महाराज उत्तानपाद के पाँच वर्षीय नन्हे राजकुमार ध्रुव की है। एक दिन राजसभा में पिता की गोद में बैठने पर सौतेली माता रानी सुरुचि के कठोर वचनों से आहत होकर बालक ध्रुव रोते हुए अपनी माता सुनीति के पास पहुँचा।
                   [SCENE]: palace court | day | tense
                   [रानी सुनीति]: (sitting, sad) रोओ मत पुत्र ध्रुव! किसी के प्रति क्रोध मत रखो। जो स्थान ब्रह्मा और इंद्र से भी ऊपर तथा अटल है, वह राजसिंहासन से नहीं बल्कि केवल भगवान श्रीहरि विष्णु की भक्ति से मिलता है।
                   [{speakerA}]: (walking) माता, अब मैं उसी परमपिता श्रीहरि को पाने के लिए अभी उत्तर दिशा के वन की ओर जा रहा हूँ!
                   [SCENE]: forest ashram | dawn | serene
                   [सूत्रधार]: नन्हा बालक ध्रुव राजमहल का वैभव त्यागकर घने उत्तर वन पथ पर निकल पड़ा। मार्ग में आकाश मार्ग से विचरते देवर्षि नारद मुनि उसके सामने प्रकट हुए।
                   [{speakerB}]: (pointing) ठहरो बालक ध्रुव! अभी तुम्हारी उम्र खेलने की है। यह घोर मधुवन और कठोर तपस्या तुम्हारे बस की नहीं, लौट जाओ राजकुमार।
                   [{speakerA}]: (praying) हे देवर्षि नारद मुनि! स्वाभिमान और सत्य की अग्नि मेरे हृदय में प्रज्वलित है। मुझे ऐसा अटल पद चाहिए जो कभी न डगमगाए। कृपया मुझे भक्ति का सही मार्ग व मंत्र दीजिए।
                   [{speakerB}]: (proud) बालक ध्रुव, तुम्हारा संकल्प हिमालय जैसा अटल है! तो सुनो — यमुना तट स्थित पावन मधुवन में जाकर एकाग्र मन से द्वादशाक्षर महामंत्र जपो: {mantra}।
                   [SCENE]: cosmos | night | radiant
                   [सूत्रधार]: (sitting) नारद मुनि से मंत्र दीक्षा पाकर बालक ध्रुव ने मधुवन में निरंतर छह मास तक अखंड तपस्या की। उसके तेज से तीनों लोक आलोकित हो उठे!
                   [भगवान श्रीहरि विष्णु]: (proud, closeup) उठो प्यारे वत्स ध्रुव! मैं तुम्हारे निश्छल समर्पण से अत्यंत प्रसन्न हूँ। आज मैं तुम्हें आकाश मंडल में सप्तर्षियों से भी ऊपर अटल 'ध्रुव तारा' का अमर स्थान वरदान में देता हूँ, जो युगों-युगों तक दिशा दिखाएगा!
                   [{speakerA}]: (praying) हे प्रभो नारायण! आज मेरा जीवन सफल हुआ। जब भक्त निष्ठा से पुकारता है, तो आप स्वयं दर्शन देते हैं।
                   [सूत्रधार]: (praying) आज की पावन कथा की सीख — उम्र चाहे छोटी हो या परिस्थिति कितनी भी कठिन, सच्ची श्रद्धा, गुरु का मार्गदर्शन और अडिग संकल्प असंभव को भी संभव बना देता है। {PanchangInviteHi}
                   """
                : $"""
                   [सूत्रधार]: (waving) महाराज उत्तानपाद के पाँच वर्षीय पुत्र ध्रुव जब माता सुरुचि के कठोर वचनों से आहत हुए, तो माता सुनीति ने उन्हें राजमहल के बजाय भगवान श्रीहरि से अटल पद मांगने की प्रेरणा दी।
                   [SCENE]: palace court | day | tense
                   [{speakerB}]: (walking, surprised) ठहरो बालक ध्रुव! इतनी छोटी उम्र में तुम इस घोर वन की ओर क्यों जा रहे हो?
                   [SCENE]: forest ashram | dawn | serene
                   [{speakerA}]: (praying) हे देवर्षि नारद मुनि! मुझे तीनों लोकों में सबसे अटल स्थान पाना है। कृपया मुझे श्रीहरि की भक्ति का सही मंत्र व मार्ग बताइए।
                   [{speakerB}]: (proud) तुम्हारा संकल्प हिमालय जैसा अडिग है ध्रुव! यमुना तट पर मधुवन में जाकर एकाग्र मन से पावन मंत्र जपो: {mantra}।
                   [SCENE]: cosmos | night | radiant
                   [सूत्रधार]: (praying) छह मास की अखंड तपस्या के बाद स्वयं भगवान विष्णु ने दर्शन देकर ध्रुव को आकाश में अमर 'ध्रुव तारा' बनने का वरदान दिया!
                   [सूत्रधार]: कथा की सीख — उम्र या बाधा चाहे जैसी हो, निश्छल भक्ति, गुरु कृपा और अटूट संकल्प हर असंभव लक्ष्य दिलाते हैं। {PanchangInviteHi}
                   """;
            return (title, script);
        }

        if (combined.Contains("harishchandra", StringComparison.Ordinal) || combined.Contains("हरिश्चंद्र", StringComparison.Ordinal))
        {
            var title = Truncate($"राजा हरिश्चंद्र और महर्षि विश्वामित्र की सत्य परीक्षा | संपूर्ण पौराणिक संवाद", MaxTitleLength);
            var script = $"""
                [सूत्रधार]: सूर्यवंश के प्रतापी सम्राट राजा हरिश्चंद्र अपनी सत्यवादिता और दानशीलता के लिए तीनों लोकों में विख्यात थे। उनके अडिग सत्य की परीक्षा लेने स्वयं महर्षि विश्वामित्र पधारे।
                [{speakerA}]: हे महर्षि विश्वामित्र, वचन देकर मुकर जाना रघुकुल की मर्यादा नहीं। चाहे राज्य चला जाए, मैं अपने सत्य पर अडिग रहूँगा।
                [{speakerB}]: राजन्! आपकी परीक्षा अभी समाप्त नहीं हुई। जब राजपाट, परिवार और सर्वस्व छिन जाएगा, तब क्या यह सत्य का संकल्प टिक पाएगा?
                [{speakerA}]: धन, सिंहासन और वैभव तो अस्थायी हैं गुरुदेव, किंतु सत्य और धर्म अनंत हैं। मैं हर कठिन परीक्षा स्वीकार करता हूँ।
                [{speakerB}]: धन्य हो हरिश्चंद्र! आपके अटल सत्य ने आज स्वर्ग को भी नतमस्तक कर दिया। यही धर्म की वास्तविक विजय है: {mantra}।
                [सूत्रधार]: कथा की सीख — जो मनुष्य घोर संकट में भी सत्य और धर्म का साथ नहीं छोड़ता, अंततः ईश्वर स्वयं उसकी रक्षा व यश की पुनः स्थापना करते हैं। {PanchangInviteHi}
                """;
            return (title, script);
        }

        if (combined.Contains("prahlad", StringComparison.Ordinal) || combined.Contains("प्रह्लाद", StringComparison.Ordinal))
        {
            var title = Truncate($"भक्त प्रह्लाद की अटूट भक्ति और नरसिंह अवतार की कथा | संपूर्ण पौराणिक कथा", MaxTitleLength);
            var script = $"""
                [SCENE]: palace court | dawn | regal | IMAGE: grand golden ancient palace courtyard with tall carved pillars
                [CAST]: हिरण्यकशिपु | king | crimson and gold asura armor with horned mukut crown and patta
                [CAST]: भक्त प्रह्लाद | child | bright saffron silk dhoti and angavastram patta
                [CAST]: होलिका | woman | deep crimson and gold silk saree with heavy ornaments
                [CAST]: भगवान नरसिंह | divine | fierce half-lion half-human avatar with fiery golden mane, ornate mukut inside mane, pitambara dhoti, flowing patta and sudarshana chakra
                [सूत्रधार]: असुरराज हिरण्यकशिपु के महल में जन्म लेकर भी बालक प्रह्लाद बचपन से ही भगवान श्रीहरि के अनन्य भक्त थे। पिता के घोर विरोध के बीच भी उन्होंने हरिनाम नहीं छोड़ा।
                [हिरण्यकशिपु]: मूर्ख बालक प्रह्लाद! मेरी सभा में मेरे अतिरिक्त कोई विष्णु नाम नहीं ले सकता। यदि तू नहीं माना तो कठोर प्राणदंड पाएगा!
                [भक्त प्रह्लाद]: पूज्य पिताश्री, कण-कण में केवल श्रीहरि विद्यमान हैं: {mantra}।
                [SCENE]: himalaya | day | perilous | IMAGE: steep rocky mountain cliff edge with swirling clouds and glowing golden lotus light
                [हिरण्यकशिपु]: सैनिकों, इसे ऊँचे पर्वत शिखर से नीचे गहरी खाई में फेंक दो! देखें इसका विष्णु कैसे बचाता है!
                [भक्त प्रह्लाद]: श्रीहरि की कृपा से गहरी खाई से गिरने पर भी मुझे तनिक चोट नहीं आई!
                [SCENE]: palace court | night | dark | IMAGE: shadowy ancient stone chamber with venomous snakes and iron bars
                [हिरण्यकशिपु]: अब इसे विषैले सर्पों के बीच बंद करके डसवा दो — देखें यह कैसे जीवित बचता है!
                [भक्त प्रह्लाद]: सर्पों का विष भी प्रभु की कृपा से मेरे लिए अमृत बन गया और मैं सुरक्षित बच गया!
                [हिरण्यकशिपु]: इसे मतवाले हाथी के पैरों तले कुचलवा दो! आज इसका अंत निश्चित है!
                [भक्त प्रह्लाद]: गजराज ने भी श्रीहरि की माया से नतमस्तक होकर मेरी रक्षा की!
                [SCENE]: temple | night | fiery | IMAGE: blazing sacred agnikunda bonfire pit in stone temple courtyard
                [होलिका]: भैया हिरण्यकशिपु, मुझे वरदान से अग्नि नहीं जला सकती — मैं प्रह्लाद को गोद में लेकर इस धधकती ज्वाला में बैठती हूँ।
                [सूत्रधार]: प्रचंड अग्निकुंड की ज्वाला में अहंकारी होलिका भस्म हो गई, परंतु प्रभु के रक्षा कवच से भक्त प्रह्लाद पूर्णतः सुरक्षित बाहर निकल आए!
                [SCENE]: palace court | sunset | dramatic | IMAGE: cracked stone sabha pillar splitting in dusk godhuli twilight at palace threshold
                [हिरण्यकशिपु]: तेरा हरि इस खंभे में है? गदा के प्रहार से आज मैं इस खंभे को तोड़ता हूँ!
                [सूत्रधार]: जैसे ही हिरण्यकशिपु ने गदा से खंभे पर प्रहार किया, गोधूलि वेला में खंभा फटा और प्रचंड गर्जना के साथ भगवान नरसिंह प्रकट हो गए!
                [भगवान नरसिंह]: दुष्ट असुर! न दिन है न रात, न घर है न बाहर — चौखट पर मेरी जंघा पर अब तेरे अधर्म का अंत होगा!
                [हिरण्यकशिपु]: त्राहिमाम! न नर, न पशु, न अस्त्र, न शस्त्र! मुझे क्षमा कर दो प्रह्लाद के ईश्वर!
                [भगवान नरसिंह]: अपने तीक्ष्ण नखों से तेरे अत्याचार का अंत कर आज मैं धर्म की पुनर्स्थापना करता हूँ!
                [SCENE]: palace court | sunset | serene | IMAGE: golden dusk palace courtyard after victory bathed in flower petals and celestial peace
                [भक्त प्रह्लाद]: हे शरणागतवत्सल भगवान नरसिंह, आपके इस दिव्य अवतार की जय हो!
                [भगवान नरसिंह]: वत्स प्रह्लाद, तुम्हारी निष्काम भक्ति से मैं अत्यंत प्रसन्न हूँ। युगों-युगों तक तुम्हारा नाम धर्म का प्रतीक रहेगा।
                [सूत्रधार]: कथा की सीख — निश्छल भक्ति और धर्म का विश्वास हर संकट पर विजयी होता है। {PanchangInviteHi}
                """;
            return (title, script);
        }

        var hindiFocus = !IsMostlyLatin(k.Title) ? k.Title : $"{speakerA} और {speakerB} की पावन कथा";
        var genericTitle = Truncate($"आज की पौराणिक कथा • {hindiFocus} | {dateKey}", MaxTitleLength);

        var genericScript = $"""
            [सूत्रधार]: आइए समझते हैं '{hindiFocus}' की पावन पृष्ठभूमि — यह कथा कब, क्यों घटी और आज के जीवन के लिए क्यों महत्वपूर्ण है।
            [{speakerA}]: हे {speakerB}, आज की यह पावन कथा जीवन के सबसे गहरे सत्य को उजागर करती है — {hindiFocus}!
            [{speakerB}]: आप बिल्कुल सत्य कह रहे हैं {speakerA}। {summaryBody}
            [{speakerA}]: कठिन परिस्थिति और बदले हुए समय में भी जब मनुष्य अपने कर्तव्य और भक्ति से नहीं डिगता, तब ईश्वरीय कृपा स्वयं मार्ग बनाती है।
            [{speakerB}]: आइए स्मरण करें यह पावन मंत्र: {mantra}।
            [सूत्रधार]: कथा की अमूल्य सीख — {moralBody} {PanchangInviteHi}
            """;

        return (genericTitle, genericScript);
    }

    private static string LocalizeFestivalHindiLabel(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return "पर्व";
        var cleaned = raw.Trim()
            .Replace("Kartika ", "कार्तिक ", StringComparison.OrdinalIgnoreCase)
            .Replace("Margashirsha ", "मार्गशीर्ष ", StringComparison.OrdinalIgnoreCase)
            .Replace("Pausha ", "पौष ", StringComparison.OrdinalIgnoreCase)
            .Replace("Magha ", "माघ ", StringComparison.OrdinalIgnoreCase)
            .Replace("Phalguna ", "फाल्गुन ", StringComparison.OrdinalIgnoreCase)
            .Replace("Chaitra ", "चैत्र ", StringComparison.OrdinalIgnoreCase)
            .Replace("Vaishakha ", "वैशाख ", StringComparison.OrdinalIgnoreCase)
            .Replace("Jyeshtha ", "ज्येष्ठ ", StringComparison.OrdinalIgnoreCase)
            .Replace("Ashadha ", "आषाढ़ ", StringComparison.OrdinalIgnoreCase)
            .Replace("Shravana ", "श्रावण ", StringComparison.OrdinalIgnoreCase)
            .Replace("Bhadrapada ", "भाद्रपद ", StringComparison.OrdinalIgnoreCase)
            .Replace("Ashwin ", "आश्विन ", StringComparison.OrdinalIgnoreCase)
            .Replace("Shukla ", "शुक्ल ", StringComparison.OrdinalIgnoreCase)
            .Replace("Krishna ", "कृष्ण ", StringComparison.OrdinalIgnoreCase);
        return System.Text.RegularExpressions.Regex.Replace(cleaned, @"\s+", " ").Trim();
    }

    private static string LocalizeBriefSummaryHindi(string? raw, string hindiFallback)
    {
        if (string.IsNullOrWhiteSpace(raw)) return hindiFallback;
        var clean = raw.Trim();
        if (!IsMostlyLatin(clean)) return clean;

        // Clean known English prefixes so fallback narration never leaks mechanical labels like "Focus:" in Hindi videos.
        return hindiFallback;
    }

    public static bool IsMostlyLatin(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        var latin = 0;
        var devanagari = 0;
        foreach (var ch in value)
        {
            if (ch is >= 'A' and <= 'Z' or >= 'a' and <= 'z') latin++;
            else if (ch is >= '\u0900' and <= '\u097F') devanagari++;
        }
        return latin > devanagari * 2 && latin >= 6;
    }

    public static bool NeedsHindiDialogueUpgrade(
        AutomationSourceType sourceType,
        string? language,
        string? title,
        string? script,
        bool isWideFormat = false)
    {
        if (string.Equals(language, "en", StringComparison.OrdinalIgnoreCase))
            return false;

        // Crisp single-narrator Hindi Panchang Shorts are intentionally non-dialogue for high 35-45s retention.
        if (sourceType == AutomationSourceType.HinduPanchang && !isWideFormat && !IsMostlyLatin(script))
            return false;

        var dialogueCount = CountDialogueLines(script);
        if (dialogueCount == 0 || (script?.Contains("Focus:", StringComparison.OrdinalIgnoreCase) ?? false))
            return true;

        if (sourceType is AutomationSourceType.DailyKatha or AutomationSourceType.HinduPanchang
            or AutomationSourceType.HinduFestival or AutomationSourceType.AajKaItihaas)
        {
            if (IsMostlyLatin($"{title} {script}"))
                return true;
            if (isWideFormat && dialogueCount < 6)
                return true;
        }

        return false;
    }

    public static (string Title, string Script, string SpeakerA, string SpeakerB)? TryUpgradeLegacyPostToHindiDialogue(
        AutomationSourceType sourceType,
        string? language,
        string title,
        string script,
        string? dateKey,
        string? primaryUrl,
        string? speakerAName,
        string? speakerBName)
    {
        if (!NeedsHindiDialogueUpgrade(sourceType, language, title, script))
            return null;

        if (sourceType != AutomationSourceType.DailyKatha)
            return null;

        var syntheticRule = new AutomationRule
        {
            Language = "hi",
            SourceType = sourceType,
            EnableCharacterDialogue = true,
            SpeakerAName = speakerAName,
            SpeakerBName = speakerBName
        };
        var (speakerA, speakerB) = ResolveSpeakerPair(syntheticRule, title, null, isHindi: true);
        var syntheticKatha = new EcosystemDailyKathaSignal(
            null,
            title,
            $"{speakerA} & {speakerB}",
            script,
            null,
            null);
        var (upgradedTitle, upgradedScript) = BuildHindiKathaPackage(
            syntheticRule,
            syntheticKatha,
            dateKey ?? DateTime.UtcNow.ToString("yyyy-MM-dd"),
            primaryUrl,
            speakerA,
            speakerB);
        return (upgradedTitle, upgradedScript, speakerA, speakerB);
    }

    private static int CountDialogueLines(string? script)
    {
        if (string.IsNullOrWhiteSpace(script)) return 0;
        var count = 0;
        foreach (var raw in script.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries))
        {
            var trimmed = raw.Trim();
            if (trimmed.StartsWith("[HOOK", StringComparison.OrdinalIgnoreCase)
                || trimmed.StartsWith("[CORE", StringComparison.OrdinalIgnoreCase)
                || trimmed.StartsWith("[CTA", StringComparison.OrdinalIgnoreCase)
                || trimmed.StartsWith("[STORY", StringComparison.OrdinalIgnoreCase))
                continue;

            var colonIdx = trimmed.IndexOf(':');
            if (colonIdx > 1 && colonIdx <= 40 && !trimmed.StartsWith("http", StringComparison.OrdinalIgnoreCase))
                count++;
        }
        return count;
    }

    private static ComposedAutomationContent EnrichCommunityAndTemplateMetadata(
        ComposedAutomationContent item,
        AutomationRule rule,
        ProceduralEventPalette palette,
        string dateKey,
        bool isHindi)
    {
        var poll = rule.SourceType switch
        {
            AutomationSourceType.HinduPanchang => isHindi
                ? new[] { "हां, हर हर महादेव 🙏", "सुबह शुभ मुहूर्त चेक कर लिया ✨", "पूरी पंचांग वेबसाइट देखना चाहता हूं 🔗" }
                : new[] { "Yes — checking Muhurat daily 🙏", "Useful Shubh Muhurat timing ✨", "Visit Panchang website 🔗" },
            AutomationSourceType.DailyRashifal => isHindi
                ? new[] { "आज का राशिफल व उपाय बहुत सटीक लगा ♈✨", "मेरी राशि का शुभ योग अच्छा है 🙏", "सभी 12 राशियों व पंचांग देखें 🔗" }
                : new[] { "Today's Rashi guidance feels spot on ♈✨", "Lucky transit & helpful Upay 🙏", "Check full Panchang & Rashifal 🔗" },
            AutomationSourceType.HinduFestival => isHindi
                ? new[] { "आज पूजा और व्रत कर रहे हैं 🪔", "कल के मुहूर्त की तैयारी ✨", "आरती व पूजा विधि लिंक देखें 🔗" }
                : new[] { "Celebrating today with Puja 🪔", "Preparing for tomorrow's Vrat ✨", "Read full Puja Vidhi 🔗" },
            AutomationSourceType.DailyKatha or AutomationSourceType.DevotionalPrarthana => isHindi
                ? new[] { "हर हर महादेव / जय श्री राम 🙏", "मन को बहुत शांति मिली ✨", "कल किस भगवान की प्रार्थना लाएँ? 🌸" }
                : new[] { "Feeling peaceful & blessed 🙏", "Daily devotion keeps us grounded ✨", "Share your favorite deity prayer 🌸" },
            AutomationSourceType.CreatorTips =>
                new[] { "Set this up in YouTube Studio today! ⚡", "Need another creator tutorial next 📊", "Masking personal info is a must 🔒" },
            AutomationSourceType.AajKaItihaas => isHindi
                ? new[] { "इतिहास से अनजानी जानकारी 📚", "एग्जाम GK के लिए उपयोगी ✅", "पूरी टाइमलाइन वेबसाइट पर पढ़ें 🔗" }
                : new[] { "Did not know this event! 📚", "Great for GK & Exam prep ✅", "Read full timeline 🔗" },
            AutomationSourceType.Pratiyogita => isHindi
                ? new[] { "क्विज़ में हिस्सा ले लिया 🏆", "आज ही प्रैक्टिस करूंगा ✍️", "रैंक और रिजल्ट लिंक देखें 🔗" }
                : new[] { "Already joined today's challenge 🏆", "Practicing right now ✍️", "View live leaderboard 🔗" },
            AutomationSourceType.FunnyComedy => isHindi
                ? new[] { "हाहा! आखिरी पंच ने लुटिया डुबो दी 😂", "पप्पू भैया और बबलू जैसा दोस्त सबको मिले 🤣", "अगला देसी रोस्ट किस टॉपिक पर लाएँ? 🔥" }
                : new[] { "That plot twist caught me off guard 😂", "Tag your friend who acts just like this 🤣", "Drop next comedy skit topic below! 🔥" },
            _ => isHindi
                ? new[] { "बहुत उपयोगी जानकारी 🚀", "प्रतिदिन उपयोग के लिए सेव किया ⭐", "सभी टूल्स व लिंक देखें 🔗" }
                : new[] { "Excited to try this tool 🚀", "Saving for daily workflow ⭐", "Visit full ecosystem links 🔗" }
        };

        var primaryUrl = item.PrimaryDestinationUrl ?? string.Empty;
        var summaryLine = string.IsNullOrWhiteSpace(item.SourceSummary) ? string.Empty : $"{item.SourceSummary}\n\n";
        var pollLines = string.Join("\n", poll.Select((opt, idx) => $"{idx + 1}. {opt}"));
        var ctaBlock = !string.IsNullOrWhiteSpace(primaryUrl)
            ? (isHindi ? $"🔗 पूरा विवरण व टूल्स यहाँ देखें: {primaryUrl}" : $"🔗 Explore full details here: {primaryUrl}")
            : string.Empty;

        var communityBody = $"""
            📌 {item.Title}

            {summaryLine}🗳️ {(isHindi ? "आपका वोट और विचार साझा करें:" : "Vote in today's Community Poll:")}
            {pollLines}

            {ctaBlock}
            """.Trim();

        var bannerDate = string.IsNullOrWhiteSpace(item.EventDateKey) ? dateKey : item.EventDateKey;
        var bannerText = string.IsNullOrWhiteSpace(item.HeaderBannerText)
            ? $"{palette.HeaderBadgeText} • {bannerDate}"
            : item.HeaderBannerText;

        // Automatically sanitize & enforce all YouTube & AdSense policy rules (title <= 100, clean description + CTA,
        // <= 8 hashtags, <= 500-char tags, zero engagement-bait / shorteners, proper MadeForKids declaration).
        var sanitized = YouTubePolicyComplianceSanitizer.Sanitize(
            rawTitle: item.Title,
            rawDescription: item.Description,
            rawTags: item.Tags,
            rawPinnedComment: item.PinnedComment,
            fallbackTopicTitle: item.SourceTitle,
            primaryDestinationUrl: item.PrimaryDestinationUrl,
            requestedMadeForKids: rule.MadeForKids,
            isShort: rule.VideoFormat == AutomationVideoFormat.Vertical,
            language: rule.Language);

        return item with
        {
            Title = sanitized.Title,
            Description = sanitized.Description,
            Tags = sanitized.Tags,
            PinnedComment = sanitized.PinnedComment,
            CommunityPostText = communityBody,
            CommunityPollOptions = poll,
            HeaderBannerText = bannerText,
            EventColorHex = palette.PrimaryHex
        };
    }

    private static IReadOnlyList<AutomationWebsiteLink> RetargetLinksDate(
        IReadOnlyList<AutomationWebsiteLink> links,
        string fromDateKey,
        string toDateKey)
    {
        if (string.Equals(fromDateKey, toDateKey, StringComparison.Ordinal)) return links;
        var oldStamp = $"_{fromDateKey.Replace("-", string.Empty)}";
        var newStamp = $"_{toDateKey.Replace("-", string.Empty)}";
        return [.. links.Select(l => new AutomationWebsiteLink
        {
            Key = l.Key,
            Label = l.Label,
            BaseUrl = l.BaseUrl,
            TrackedUrl = l.TrackedUrl.Replace(oldStamp, newStamp, StringComparison.Ordinal)
        })];
    }

    private static bool IsGenericOrDefaultLocation(string? location)
    {
        if (string.IsNullOrWhiteSpace(location)) return true;
        var loc = location.Trim();
        return loc.Contains("New Delhi", StringComparison.OrdinalIgnoreCase)
            || loc.Contains("India", StringComparison.OrdinalIgnoreCase) && !loc.Contains(',', StringComparison.Ordinal)
            || loc.Contains("IST", StringComparison.OrdinalIgnoreCase);
    }

    private static string PanchangInviteHi => BuildSpokenPortalInvite(
        isHindi: true,
        portalDomainSpoken: "पंचांग डॉट केशवसिंह डॉट इन",
        focusClause: "शहर का सटीक सूर्योदय, चौघड़िया, होरा, और अपने नाम व राशि से आज का संपूर्ण राशिफल");

    private static string PanchangInviteEn => BuildSpokenPortalInvite(
        isHindi: false,
        portalDomainSpoken: "panchang dot keshavsingh dot in",
        focusClause: "city-wise Panchang, Choghadiya, Hora, and your personalized Rashifal by name");

    public static string BuildSpokenPortalInvite(bool isHindi, string portalDomainSpoken, string focusClause) =>
        isHindi
            ? $"अपने {focusClause} देखने के लिए हमारी वेबसाइट {portalDomainSpoken} पर जरूर विज़िट करें — पूरा लिंक नीचे डिस्क्रिप्शन में दिया गया है।"
            : $"Please visit our website {portalDomainSpoken} for {focusClause} — full links are available in the description below.";

    private static string Truncate(string input, int maxLen) =>
        input.Length <= maxLen ? input : input[..(maxLen - 1)].TrimEnd() + "…";
}
