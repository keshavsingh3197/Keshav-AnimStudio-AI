using System.Net;
using System.Text;
using AnimStudio.Application.Automation;
using AnimStudio.Application.Ecosystem;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Automation;
using AnimStudio.Domain.Publishing;
using AnimStudio.Infrastructure.Automation;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace AnimStudio.Application.Tests.Automation;

/// <summary>
/// The 3-minute automation tick must stay quiet when nothing is due: snapshots for a fixed date are cached for hours,
/// a failing Panchang feed is retried on a back-off, and buffer days / publishes that keep failing are spaced out.
/// </summary>
public sealed class BackgroundTickGatingTests
{
    private const string Today = "2026-12-06";

    [Fact]
    public void Complete_snapshot_for_today_is_cached_for_fifteen_minutes()
    {
        Assert.Equal(TimeSpan.FromMinutes(15), EcosystemSignalsClient.ResolveFreshTtl(Today, Today, complete: true, 0));
        // The workspace time zone can be a day off IST, so neighbouring days count as today.
        Assert.Equal(TimeSpan.FromMinutes(15), EcosystemSignalsClient.ResolveFreshTtl("2026-12-07", Today, complete: true, 0));
        Assert.Equal(TimeSpan.FromMinutes(15), EcosystemSignalsClient.ResolveFreshTtl("2026-12-05", Today, complete: true, 0));
    }

    [Theory]
    [InlineData("2026-12-10")]
    [InlineData("2026-12-19")]
    [InlineData("2026-11-01")]
    public void Complete_snapshot_for_another_date_is_cached_for_twelve_hours(string dateKey)
    {
        Assert.Equal(TimeSpan.FromHours(12), EcosystemSignalsClient.ResolveFreshTtl(dateKey, Today, complete: true, 0));
    }

    [Theory]
    [InlineData(1, 2)]
    [InlineData(2, 4)]
    [InlineData(3, 8)]
    [InlineData(4, 16)]
    [InlineData(5, 30)]
    [InlineData(40, 30)]
    public void Partial_snapshot_backs_off_from_two_to_thirty_minutes(int consecutivePartials, int expectedMinutes)
    {
        Assert.Equal(
            TimeSpan.FromMinutes(expectedMinutes),
            EcosystemSignalsClient.ResolveFreshTtl("2026-12-10", Today, complete: false, consecutivePartials));
    }

    [Fact]
    public async Task Future_date_snapshot_is_served_from_cache_without_http_calls()
    {
        var clock = new ManualClock(new DateTimeOffset(2026, 12, 6, 4, 0, 0, TimeSpan.Zero));
        var handler = new CountingHandler(panchangUp: true);
        var client = CreateClient(handler, clock);

        var first = await client.FetchAsync("2026-12-12");
        Assert.NotNull(first.Panchang);
        var callsAfterFirst = handler.Calls;
        Assert.True(callsAfterFirst >= 6, $"expected the six feeds to be called, got {callsAfterFirst}");

        clock.Advance(TimeSpan.FromHours(1));
        await client.FetchAsync("2026-12-12");
        clock.Advance(TimeSpan.FromHours(6));
        await client.FetchAsync("2026-12-12");
        Assert.Equal(callsAfterFirst, handler.Calls);

        clock.Advance(TimeSpan.FromHours(6));
        await client.FetchAsync("2026-12-12");
        Assert.True(handler.Calls > callsAfterFirst);
    }

    [Fact]
    public async Task Failing_panchang_feed_is_retried_on_a_back_off_not_every_tick()
    {
        var clock = new ManualClock(new DateTimeOffset(2026, 12, 6, 4, 0, 0, TimeSpan.Zero));
        var handler = new CountingHandler(panchangUp: false);
        var client = CreateClient(handler, clock);

        var first = await client.FetchAsync("2026-12-12");
        Assert.Null(first.Panchang);
        var afterFirst = handler.Calls;

        clock.Advance(TimeSpan.FromMinutes(3)); // past the 2-minute window → second live attempt
        await client.FetchAsync("2026-12-12");
        var afterSecond = handler.Calls;
        Assert.True(afterSecond > afterFirst);

        clock.Advance(TimeSpan.FromMinutes(3)); // inside the 4-minute window → cached
        await client.FetchAsync("2026-12-12");
        Assert.Equal(afterSecond, handler.Calls);

        clock.Advance(TimeSpan.FromMinutes(2)); // 5 minutes after the second attempt → third live attempt
        await client.FetchAsync("2026-12-12");
        Assert.True(handler.Calls > afterSecond);
    }

    [Fact]
    public async Task Recovered_feed_resets_the_partial_back_off()
    {
        var clock = new ManualClock(new DateTimeOffset(2026, 12, 6, 4, 0, 0, TimeSpan.Zero));
        var handler = new CountingHandler(panchangUp: false);
        var client = CreateClient(handler, clock);

        await client.FetchAsync("2026-12-12");
        clock.Advance(TimeSpan.FromMinutes(3));
        handler.PanchangUp = true;
        var recovered = await client.FetchAsync("2026-12-12");
        Assert.NotNull(recovered.Panchang);

        var calls = handler.Calls;
        clock.Advance(TimeSpan.FromHours(2));
        await client.FetchAsync("2026-12-12");
        Assert.Equal(calls, handler.Calls);
    }

    [Fact]
    public void Retry_backoff_first_attempt_is_due_then_doubles_up_to_the_cap()
    {
        var backoff = new AutomationRetryBackoff(TimeSpan.FromMinutes(30), TimeSpan.FromHours(12));
        var now = new DateTimeOffset(2026, 12, 6, 0, 0, 0, TimeSpan.Zero);

        Assert.True(backoff.IsDue("k", now));
        Assert.Equal(TimeSpan.FromMinutes(30), backoff.RecordFailure("k", now));
        Assert.False(backoff.IsDue("k", now + TimeSpan.FromMinutes(29)));
        Assert.True(backoff.IsDue("k", now + TimeSpan.FromMinutes(30)));

        Assert.Equal(TimeSpan.FromHours(1), backoff.RecordFailure("k", now));
        Assert.Equal(TimeSpan.FromHours(2), backoff.RecordFailure("k", now));
        for (var i = 0; i < 10; i++) backoff.RecordFailure("k", now);
        Assert.Equal(TimeSpan.FromHours(12), backoff.RecordFailure("k", now));

        Assert.True(backoff.IsDue("other", now));
        backoff.RecordSuccess("k");
        Assert.True(backoff.IsDue("k", now));
        Assert.Equal(TimeSpan.FromMinutes(30), backoff.RecordFailure("k", now));
    }

    [Fact]
    public void Publish_backoff_retries_on_the_next_tick_after_one_failure()
    {
        var now = new DateTimeOffset(2026, 12, 6, 0, 0, 0, TimeSpan.Zero);
        var key = $"publish|test-{Guid.NewGuid():n}";
        Assert.True(EcosystemAutomationService.PublishRetryBackoff.IsDue(key, now));
        EcosystemAutomationService.PublishRetryBackoff.RecordFailure(key, now);
        Assert.True(EcosystemAutomationService.PublishRetryBackoff.IsDue(key, now + TimeSpan.FromMinutes(3)));
        EcosystemAutomationService.PublishRetryBackoff.RecordFailure(key, now);
        Assert.False(EcosystemAutomationService.PublishRetryBackoff.IsDue(key, now + TimeSpan.FromMinutes(3)));
        EcosystemAutomationService.PublishRetryBackoff.RecordSuccess(key);
    }

    [Fact]
    public void Buffer_selects_nothing_when_every_day_already_has_its_cards()
    {
        var rules = new[] { Rule("r1"), Rule("r2") };
        var today = DateOnly.Parse(Today);
        var existing = new HashSet<string>(StringComparer.Ordinal);
        for (var i = 1; i < 14; i++)
        {
            var key = today.AddDays(i).ToString("yyyy-MM-dd");
            existing.Add(EcosystemAutomationService.SlotOf(key, "r1"));
            existing.Add(EcosystemAutomationService.SlotOf(key, "r2"));
        }

        var selected = EcosystemAutomationService.SelectBufferDatesToPrepare(rules, today, 14, existing, _ => true, 2);
        Assert.Empty(selected);
    }

    [Fact]
    public void Buffer_skips_days_on_back_off_and_moves_on_to_the_next_missing_days()
    {
        // A festival-style rule never gets a card on most days: those days must not be retried every tick.
        var rules = new[] { Rule("festival") };
        var today = DateOnly.Parse(Today);
        var backedOff = new HashSet<string>(StringComparer.Ordinal) { "2026-12-07", "2026-12-08" };

        var selected = EcosystemAutomationService.SelectBufferDatesToPrepare(
            rules, today, 14, new HashSet<string>(StringComparer.Ordinal), key => !backedOff.Contains(key), 2);

        Assert.Equal(["2026-12-09", "2026-12-10"], selected);
    }

    [Fact]
    public void Buffer_selects_nothing_when_every_missing_day_is_on_back_off()
    {
        var rules = new[] { Rule("festival") };
        var selected = EcosystemAutomationService.SelectBufferDatesToPrepare(
            rules, DateOnly.Parse(Today), 14, new HashSet<string>(StringComparer.Ordinal), _ => false, 2);
        Assert.Empty(selected);
    }

    [Fact]
    public void Buffer_respects_rule_weekdays_and_never_includes_today()
    {
        // 2026-12-06 is a Sunday; this rule only runs on Wednesdays.
        var rules = new[] { Rule("wed", (int)DayOfWeek.Wednesday) };
        var selected = EcosystemAutomationService.SelectBufferDatesToPrepare(
            rules, DateOnly.Parse(Today), 14, new HashSet<string>(StringComparer.Ordinal), _ => true, 5);
        Assert.Equal(["2026-12-09", "2026-12-16"], selected);
    }

    [Fact]
    public void Daily_sweep_is_done_once_rules_record_today_and_new_rules_make_it_due_again()
    {
        var prepared = Rule("r1");
        prepared.LastPreparedDateKey = Today;
        var movedToFuture = Rule("r2");
        movedToFuture.LastPreparedDateKey = "2026-12-08";

        Assert.True(EcosystemAutomationService.RulesPreparedFor([prepared], Today));
        Assert.False(EcosystemAutomationService.RulesPreparedFor([prepared, movedToFuture], Today));

        var before = EcosystemAutomationService.DailyPrepareMarker("u1", Today, [prepared, movedToFuture]);
        var sameReordered = EcosystemAutomationService.DailyPrepareMarker("u1", Today, [movedToFuture, prepared]);
        var withNewRule = EcosystemAutomationService.DailyPrepareMarker("u1", Today, [prepared, movedToFuture, Rule("r3")]);
        Assert.Equal(before, sameReordered);
        Assert.NotEqual(before, withNewRule);
        Assert.NotEqual(
            EcosystemAutomationService.BufferBackoffKey("u1", "2026-12-09", [prepared]),
            EcosystemAutomationService.BufferBackoffKey("u1", "2026-12-09", [prepared, Rule("r3")]));
    }

    private static AutomationRule Rule(string id, params int[] days) => new()
    {
        Id = id,
        UserId = "u1",
        Enabled = true,
        DaysOfWeek = [.. days]
    };

    private static EcosystemSignalsClient CreateClient(CountingHandler handler, TimeProvider clock) =>
        new(new SingleHandlerFactory(handler),
            new StaticOptions(new EcosystemServiceOptions
            {
                PanchangApiBaseUrl = "https://panchang.example.test",
                SocialApiBaseUrl = "https://social.example.test",
                PratiyogitaApiBaseUrl = "https://pratiyogita.example.test"
            }),
            new FakeEcosystemProvider(),
            NullLogger<EcosystemSignalsClient>.Instance,
            clock);

    private sealed class ManualClock(DateTimeOffset start) : TimeProvider
    {
        private DateTimeOffset _now = start;
        public override DateTimeOffset GetUtcNow() => _now;
        public void Advance(TimeSpan by) => _now += by;
    }

    private sealed class CountingHandler(bool panchangUp) : HttpMessageHandler
    {
        private int _calls;
        public int Calls => Volatile.Read(ref _calls);
        public bool PanchangUp { get; set; } = panchangUp;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref _calls);
            var path = request.RequestUri!.AbsolutePath;
            if (path.Contains("/api/panchang/daily", StringComparison.Ordinal))
            {
                return Task.FromResult(PanchangUp
                    ? Json("""{"dateKey":"2026-12-12","tithi":"Dwitiya","nakshatra":"Rohini"}""")
                    : new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));
            }
            if (path.Contains("daily-katha", StringComparison.Ordinal) || request.RequestUri.Host.Contains("wikipedia", StringComparison.Ordinal))
                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.NotFound));
            return Task.FromResult(Json("[]"));
        }

        private static HttpResponseMessage Json(string body) => new(HttpStatusCode.OK)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json")
        };
    }

    private sealed class SingleHandlerFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }

    private sealed class StaticOptions(EcosystemServiceOptions value) : IOptionsMonitor<EcosystemServiceOptions>
    {
        public EcosystemServiceOptions CurrentValue => value;
        public EcosystemServiceOptions Get(string? name) => value;
        public IDisposable? OnChange(Action<EcosystemServiceOptions, string?> listener) => null;
    }

    private sealed class FakeEcosystemProvider : IEcosystemConfigProvider
    {
        public StudioEcosystemConfig Current { get; } = new(
            StudioTitle: "AnimStudio",
            StudioTagline: string.Empty,
            CreatorName: string.Empty,
            CreatorPortfolioUrl: null,
            LegalUpdatedDate: null,
            CopyrightNotice: null,
            AdminUrl: "https://admin.example.test",
            IdpUrl: "https://id.example.test/api",
            StudioUrl: string.Empty,
            DefaultChannelKey: null,
            EngineName: "AnimStudio",
            VisualsCredit: null,
            DefaultBranding: new ChannelBranding(),
            Websites: [],
            Channels: [],
            SocialLinks: [],
            RetiredChannelUrls: [],
            RetiredChannelNames: [],
            SyncedFromCentral: false,
            LastSyncedAt: null);

        public Task<StudioEcosystemConfig> GetAsync(bool forceRefresh = false, CancellationToken ct = default) => Task.FromResult(Current);
        public void ApplyBrandKit(AiSettings? aiSettings, StudioEcosystemConfig? config = null) { }
        public Task<CentralChannelSyncSummary> SyncToAiSettingsAsync(string? actorUserId, CancellationToken ct = default) =>
            throw new NotSupportedException();
    }
}
