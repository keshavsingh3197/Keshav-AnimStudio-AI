namespace AnimStudio.Application.Automation;

public sealed record EcosystemChoghadiyaPeriod(
    string Name,
    string Type,
    string TimeRange);

public sealed record EcosystemPanchakSignal(
    bool IsActive,
    bool StartsToday,
    bool EndsToday,
    bool IsFullDay,
    string StatusBadge,
    string StatusBadgeHindi,
    string TypeName,
    string TypeNameHindi,
    string StartDateKey,
    string StartDateDisplay,
    string StartTimeDisplay,
    string EndDateKey,
    string EndDateDisplay,
    string EndTimeDisplay,
    string SummaryEnglish,
    string SummaryHindi,
    string? GuidanceEnglish = null,
    string? GuidanceHindi = null);

public sealed record EcosystemPanchangSignal(
    string DateKey,
    string Location,
    string Tithi,
    string? TithiEndTime,
    string Nakshatra,
    string? NakshatraEndTime,
    string Yoga,
    string Karana,
    string Vaara,
    string? Paksha,
    string? MonthPurnimanta,
    string? VikramSamvat,
    string Sunrise,
    string Sunset,
    string AbhijitMuhurat,
    string BrahmaMuhurat,
    string AmritKaal,
    string RahuKaal,
    string? DailySanskritSutra,
    string? DailySutraMeaning,
    bool IsVerified = true,
    string? SourceName = null,
    string? SourceUrl = null,
    string? VerificationNote = null,
    string? NextTithi = null,
    string? NextNakshatra = null,
    string? MoonSign = null,
    string? SunSign = null,
    string? PanchakStatus = null,
    IReadOnlyList<string>? ChandrabalamGoodRashis = null,
    string? YogaEndTime = null,
    string? KaranaEndTime = null,
    string? Moonrise = null,
    string? Moonset = null,
    string? Yamaganda = null,
    string? GulikaKaal = null,
    string? DishaShool = null,
    string? VijayaMuhurat = null,
    string? GodhuliMuhurat = null,
    string? NishitaMuhurat = null,
    string? DurMuhurtam = null,
    string? Shivavasa = null,
    string? Agnivasa = null,
    IReadOnlyList<EcosystemChoghadiyaPeriod>? DayChoghadiya = null,
    IReadOnlyList<EcosystemChoghadiyaPeriod>? NightChoghadiya = null,
    EcosystemPanchakSignal? Panchak = null,
    IReadOnlyList<string>? SpecialDayNames = null);

public sealed record EcosystemFestivalSignal(
    string Id,
    string NameHindi,
    string NameEnglish,
    string DateKey,
    string? Tithi,
    string? MonthVedic,
    string Description,
    string? RitualsAndPujaVidhi,
    string? FastingRules,
    bool IsMajorFestival,
    string? Category,
    bool IsVerified = true,
    string? VerificationSource = null,
    string? VerificationUrl = null);

public sealed record EcosystemDailyKathaSignal(
    string? Id,
    string Title,
    string DeityOrSage,
    string StorySummary,
    string? MoralTeaching,
    string? SanskritMantra,
    bool IsVerified = true,
    string? SourceName = null);

public sealed record EcosystemHistoricalSignal(
    string? Id,
    string DateKey,
    int Year,
    string Title,
    string Category,
    string Description,
    string? CulturalSignificance,
    bool IsExactDateMatch = true,
    bool IsVerified = false,
    string? SourceName = null,
    string? SourceUrl = null,
    string? VerificationNote = null);

public sealed record EcosystemCompetitionSignal(
    string Id,
    string Title,
    string Category,
    string Status,
    string? PrizeOrHighlight,
    string? DeadlineLabel,
    string? WebUrl);

public sealed record EcosystemFunnelCampaignSignal(
    string Id,
    string Slug,
    string Title,
    string SourcePlatform,
    string DestinationUrl,
    string? CallToActionText);

public sealed record SignalVerificationCheck(
    string Category,
    string Status,
    string Message,
    string? SourceName = null,
    string? SourceUrl = null,
    string? VerifySearchUrl = null);

public sealed record SignalVerificationReport(
    string OverallStatus,
    string Summary,
    IReadOnlyList<SignalVerificationCheck> Checks,
    int MismatchesCount,
    int WarningsCount);

public sealed record EcosystemSignalsSnapshot(
    string DateKey,
    string Location,
    EcosystemPanchangSignal? Panchang,
    IReadOnlyList<EcosystemFestivalSignal> UpcomingFestivals,
    EcosystemDailyKathaSignal? DailyKatha,
    IReadOnlyList<EcosystemHistoricalSignal> HistoricalIncidents,
    IReadOnlyList<EcosystemCompetitionSignal> Competitions,
    IReadOnlyList<EcosystemFunnelCampaignSignal> FunnelCampaigns,
    IReadOnlyList<string> Warnings,
    DateTimeOffset FetchedAtUtc,
    SignalVerificationReport? Verification = null);

public sealed class EcosystemServiceOptions
{
    public const string Section = "Ecosystem";
    public string? AdminConfigUrl { get; set; }
    public string? PanchangApiBaseUrl { get; set; }
    public string? SocialApiBaseUrl { get; set; }
    public string? PratiyogitaApiBaseUrl { get; set; }
    public string? SyncKey { get; set; }
}

public interface IEcosystemSignalsClient
{
    Task<EcosystemSignalsSnapshot> FetchAsync(
        string dateKey,
        string? location = null,
        string? panchangOverrideUrl = null,
        string? socialOverrideUrl = null,
        string? pratiyogitaOverrideUrl = null,
        CancellationToken ct = default);
}
