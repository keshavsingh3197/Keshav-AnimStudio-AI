using System.Net;
using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Domain.Ai;
using AnimStudio.Infrastructure.Ai;
using AnimStudio.Infrastructure.Ai.Providers;
using KeshavSingh.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

namespace AnimStudio.Application.Tests.Ai;

public sealed class GoogleModelCatalogTests
{
    private const string NativeBaseUrl = "https://generativelanguage.googleapis.com/v1beta/";
    private const string OpenAiBaseUrl = "https://generativelanguage.googleapis.com/v1beta/openai/";
    private static readonly DateTimeOffset StartTime = new(2026, 12, 6, 12, 0, 0, TimeSpan.Zero);

    private const string RichModelsPage1 = """
        {
          "models": [
            {
              "name": "models/gemini-2.5-flash",
              "displayName": "Gemini 2.5 Flash",
              "description": "Deprecated legacy model rerouted to 3.5 Flash-Lite.",
              "supportedGenerationMethods": ["generateContent", "countTokens"],
              "inputTokenLimit": 1000000,
              "outputTokenLimit": 8192
            },
            {
              "name": "models/gemini-4-argon",
              "displayName": "Gemini 4 Argon",
              "description": "Earlier Gemini 4 release.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-3.8-flash",
              "displayName": "Gemini 3.8 Flash",
              "description": "Fast balanced model.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-4-carbon",
              "displayName": "Gemini 4 Carbon",
              "description": "Flagship Gemini 4 text and multimodal model.",
              "supportedGenerationMethods": ["generateContent"],
              "inputTokenLimit": 2000000,
              "outputTokenLimit": 65536
            },
            {
              "name": "models/gemini-3.5-flash-lite",
              "displayName": "Gemini 3.5 Flash-Lite",
              "description": "Fast low-cost model.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-9-retired-test",
              "displayName": "Gemini 9 Retired Test",
              "description": "This model has been discontinued and will be shut down soon.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/text-embedding-004",
              "displayName": "Text Embedding 004",
              "supportedGenerationMethods": ["embedContent"]
            },
            {
              "name": "models/gemini-embedding-001",
              "displayName": "Gemini Embedding",
              "supportedGenerationMethods": ["embedContent", "generateContent"]
            },
            {
              "name": "models/gemini-2.5-computer-use-preview",
              "displayName": "Computer Use",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/../../evil-path",
              "displayName": "Bad Path",
              "supportedGenerationMethods": ["generateContent"]
            }
          ],
          "nextPageToken": "page-2-token"
        }
        """;

    private const string RichModelsPage2 = """
        {
          "models": [
            {
              "name": "models/gemini-3.8-flash-tts",
              "displayName": "Gemini 3.8 Flash TTS",
              "description": "Expressive speech synthesis.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-4-flash-tts",
              "displayName": "Gemini 4 Flash TTS",
              "description": "Next-gen studio TTS.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-3.8-flash-lite-tts",
              "displayName": "Gemini 3.8 Flash-Lite TTS",
              "description": "Low-cost TTS.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-2.5-flash-preview-tts",
              "displayName": "Gemini 2.5 Flash Preview TTS",
              "description": "Older TTS generation.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/imagen-3.0-generate-002",
              "displayName": "Imagen 3",
              "description": "Predict-only Imagen model.",
              "supportedGenerationMethods": ["predict"]
            },
            {
              "name": "models/gemini-2.5-flash-image",
              "displayName": "Gemini 2.5 Flash Image",
              "description": "Fast image generation.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/nano-banana-2.1",
              "displayName": "Nano Banana 2.1",
              "description": "Newest native Gemini image model.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/gemini-2.0-flash-image-legacy",
              "displayName": "Legacy Image",
              "description": "Deprecated image model.",
              "supportedGenerationMethods": ["generateContent"]
            },
            {
              "name": "models/lyria-3.5",
              "displayName": "Lyria 3.5",
              "description": "Music composition model.",
              "supportedGenerationMethods": ["createInteraction"]
            },
            {
              "name": "models/lyria-4.0",
              "displayName": "Lyria 4.0",
              "description": "Next-generation music composition.",
              "supportedGenerationMethods": ["createInteraction"]
            },
            {
              "name": "models/lyria-3-clip-preview",
              "displayName": "Lyria 3 Clip",
              "description": "30-second music clip.",
              "supportedGenerationMethods": ["createInteraction"]
            },
            {
              "name": "models/veo-3.1-generate-preview",
              "displayName": "Veo 3.1 Preview",
              "description": "Video preview.",
              "supportedGenerationMethods": ["predictLongRunning"]
            }
          ]
        }
        """;

    private static (GoogleModelCatalog Catalog, StubHandler Handler, ManualTimeProvider Clock) BuildCatalog(
        AiOptions? options = null,
        string baseUrl = NativeBaseUrl,
        string? secret = "google-test-key")
    {
        options ??= new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.Gemini] = new AiProviderOptions { Enabled = true, BaseUrl = OpenAiBaseUrl, Model = "auto" },
                [KnownAiProviders.GeminiTts] = new AiProviderOptions { Enabled = true, BaseUrl = NativeBaseUrl, Model = "auto" },
                [KnownAiProviders.GeminiImage] = new AiProviderOptions { Enabled = true, BaseUrl = NativeBaseUrl, Model = "auto" }
            }
        };

        var handler = new StubHandler();
        var clock = new ManualTimeProvider(StartTime);
        var catalog = new GoogleModelCatalog(
            new StubHttpClientFactory(handler, baseUrl),
            new StubSecretResolver(secret),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GoogleModelCatalog>.Instance,
            clock);

        return (catalog, handler, clock);
    }

    private static string AudioResponse(byte[] pcm) =>
        $$"""
          { "candidates": [ { "content": { "parts": [ { "inlineData": {
              "mimeType": "audio/L16;codec=pcm;rate=24000",
              "data": "{{Convert.ToBase64String(pcm)}}" } } ] } } ] }
          """;

    private static string ImageResponse(byte[] png) =>
        $$"""
          { "candidates": [ { "content": { "parts": [ { "inlineData": {
              "mimeType": "image/png",
              "data": "{{Convert.ToBase64String(png)}}" } } ] } } ] }
          """;

    private static string OpenAiTextResponse(string content) =>
        $$"""
          { "choices": [ { "message": { "role": "assistant", "content": {{JsonSerializer.Serialize(content)}} },
                           "finish_reason": "stop" } ],
            "usage": { "prompt_tokens": 10, "completion_tokens": 15 } }
          """;

    [Fact]
    public async Task Live_discovery_paginates_classifies_and_ranks_newer_active_models_ahead_of_deprecated()
    {
        var (catalog, handler, _) = BuildCatalog();
        handler.RespondJson(RichModelsPage1).RespondJson(RichModelsPage2);

        var snapshot = await catalog.GetSnapshotAsync(allowNetwork: true, CancellationToken.None);

        Assert.Equal("live", snapshot.Source);
        Assert.Equal(StartTime.UtcDateTime, snapshot.UpdatedAtUtc);
        Assert.Equal(2, handler.Requests.Count);
        Assert.Equal(NativeBaseUrl + "models?pageSize=1000", handler.Requests[0].RequestUri!.ToString());
        Assert.Equal(NativeBaseUrl + "models?pageSize=1000&pageToken=page-2-token", handler.Requests[1].RequestUri!.ToString());
        Assert.Equal("google-test-key", handler.Requests[0].Headers.GetValues("x-goog-api-key").Single());

        // Excluded junk / embeddings / Imagen predict-only / path-traversal IDs never enter the catalog.
        Assert.DoesNotContain(snapshot.Models, m => m.Id.Contains("embedding", StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(snapshot.Models, m => m.Id.Contains("imagen", StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(snapshot.Models, m => m.Id.Contains("computer-use", StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(snapshot.Models, m => m.Id.Contains("evil-path", StringComparison.OrdinalIgnoreCase));

        // Text ranking: gemini-4-carbon > gemini-3.8-flash > gemini-3.5-flash-lite > deprecated (4-argon, 2.5-flash, 9-retired-test)
        var text = snapshot.Models.Where(m => m.Capability == GoogleModelCapability.Text).ToList();
        Assert.Equal("gemini-4-carbon", text[0].Id);
        Assert.True(text[0].Recommended);
        Assert.Equal("gemini-3.8-flash", text[1].Id);
        Assert.Equal("gemini-3.5-flash-lite", text[2].Id);
        Assert.True(text.Single(m => m.Id == "gemini-2.5-flash").Deprecated);
        Assert.True(text.Single(m => m.Id == "gemini-4-argon").Deprecated);
        Assert.True(text.Single(m => m.Id == "gemini-9-retired-test").Deprecated);
        Assert.True(text.FindIndex(m => m.Id == "gemini-3.8-flash") < text.FindIndex(m => m.Id == "gemini-2.5-flash"));

        // Speech ranking: gemini-4-flash-tts > gemini-3.8-flash-tts > gemini-3.8-flash-lite-tts > deprecated 2.5-flash-preview-tts
        var speech = snapshot.Models.Where(m => m.Capability == GoogleModelCapability.Speech).ToList();
        Assert.Equal("gemini-4-flash-tts", speech[0].Id);
        Assert.True(speech[0].Recommended);
        Assert.Equal("gemini-3.8-flash-tts", speech[1].Id);
        Assert.Equal("gemini-3.8-flash-lite-tts", speech[2].Id);
        Assert.True(speech.Single(m => m.Id == "gemini-2.5-flash-preview-tts").Deprecated);

        // Image ranking: nano-banana-2.1 > gemini-2.5-flash-image > deprecated legacy image
        var image = snapshot.Models.Where(m => m.Capability == GoogleModelCapability.Image).ToList();
        Assert.Equal("nano-banana-2.1", image[0].Id);
        Assert.True(image[0].Recommended);
        Assert.Equal("gemini-2.5-flash-image", image[1].Id);
        Assert.True(image.Single(m => m.Id == "gemini-2.0-flash-image-legacy").Deprecated);

        // Music ranking: lyria-4.0 > lyria-3.5 > lyria-3-clip-preview
        var music = snapshot.Models.Where(m => m.Capability == GoogleModelCapability.Music).ToList();
        Assert.Equal("lyria-4.0", music[0].Id);
        Assert.Equal("lyria-3.5", music[1].Id);
        Assert.Equal("lyria-3-clip-preview", music[2].Id);

        // Video deprecation detection
        var video = Assert.Single(snapshot.Models, m => m.Capability == GoogleModelCapability.Video);
        Assert.Equal("veo-3.1-generate-preview", video.Id);
        Assert.True(video.Deprecated);
    }

    [Fact]
    public async Task Discovery_steps_out_of_openai_path_when_only_gemini_text_provider_is_configured()
    {
        var onlyOpenAi = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.Gemini] = new AiProviderOptions { Enabled = true, BaseUrl = OpenAiBaseUrl, Model = "auto" }
            }
        };

        var (catalog, handler, _) = BuildCatalog(onlyOpenAi, baseUrl: OpenAiBaseUrl);
        handler.RespondJson(RichModelsPage2);

        var snapshot = await catalog.GetSnapshotAsync(allowNetwork: true, CancellationToken.None);

        Assert.Equal("live", snapshot.Source);
        Assert.Equal(NativeBaseUrl + "models?pageSize=1000", handler.Requests[0].RequestUri!.ToString());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("auto")]
    [InlineData("AUTO")]
    public async Task Auto_resolution_picks_top_ranked_live_model_for_each_capability(string? autoToken)
    {
        var (catalog, handler, _) = BuildCatalog();
        handler.RespondJson(RichModelsPage1).RespondJson(RichModelsPage2);

        Assert.Equal("gemini-4-carbon", await catalog.ResolveModelAsync(GoogleModelCapability.Text, autoToken));
        Assert.Equal("gemini-4-flash-tts", await catalog.ResolveModelAsync(GoogleModelCapability.Speech, autoToken));
        Assert.Equal("nano-banana-2.1", await catalog.ResolveModelAsync(GoogleModelCapability.Image, autoToken));
        Assert.Equal("lyria-4.0", await catalog.ResolveModelAsync(GoogleModelCapability.Music, autoToken));
    }

    [Fact]
    public async Task Dead_model_negative_cache_skips_404d_model_until_ttl_expires_or_explicit_refresh()
    {
        var (catalog, handler, clock) = BuildCatalog();
        handler.RespondJson(RichModelsPage1).RespondJson(RichModelsPage2);

        Assert.Equal("gemini-4-carbon", await catalog.ResolveModelAsync(GoogleModelCapability.Text, "auto"));

        catalog.MarkUnavailable("gemini-4-carbon");
        Assert.True(catalog.IsMarkedUnavailable("gemini-4-carbon"));
        Assert.Equal("gemini-3.8-flash", await catalog.ResolveModelAsync(GoogleModelCapability.Text, "auto"));
        Assert.Equal("gemini-3.8-flash", await catalog.ResolveModelAsync(GoogleModelCapability.Text, "gemini-4-carbon"));

        // Throttled auto-refresh within 30s does not clear negative cache or re-query excessively.
        handler.RespondJson(RichModelsPage1).RespondJson(RichModelsPage2);
        await catalog.RefreshAsync(bypassThrottle: false, CancellationToken.None);
        Assert.True(catalog.IsMarkedUnavailable("gemini-4-carbon"));

        var requestsAfterFirstRefresh = handler.Requests.Count;
        await catalog.RefreshAsync(bypassThrottle: false, CancellationToken.None);
        Assert.Equal(requestsAfterFirstRefresh, handler.Requests.Count); // throttled within 30s

        // Advance past 30-minute TTL -> model becomes eligible again.
        clock.Advance(TimeSpan.FromMinutes(31));
        Assert.False(catalog.IsMarkedUnavailable("gemini-4-carbon"));
        Assert.Equal("gemini-4-carbon", await catalog.ResolveModelAsync(GoogleModelCapability.Text, "auto"));
    }

    [Fact]
    public async Task IngestRawModelsJson_and_TestKeyAsync_warm_catalog_with_zero_extra_calls()
    {
        var (catalog, _, _) = BuildCatalog(secret: null);
        Assert.Equal("catalog", (await catalog.GetSnapshotAsync(allowNetwork: false)).Source);

        catalog.IngestRawModelsJson(RichModelsPage2);

        var warmed = await catalog.GetSnapshotAsync(allowNetwork: false);
        Assert.Equal("live", warmed.Source);
        Assert.Contains(warmed.Models, m => m.Id == "nano-banana-2.1" && m.Capability == GoogleModelCapability.Image);
        Assert.Contains(warmed.Models, m => m.Id == "gemini-4-flash-tts" && m.Capability == GoogleModelCapability.Speech);

        // Also verify AiApiKeyPoolStore.TestKeyAsync directly feeds GET /v1beta/models into IGoogleModelCatalog.
        var (catalogFromProbe, _, clock) = BuildCatalog(secret: null);
        var opts = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.GeminiTts] = new AiProviderOptions { Enabled = true, BaseUrl = NativeBaseUrl }
            }
        };
        var probeHandler = new StubHandler().RespondJson(RichModelsPage2);
        var poolRepo = new InMemoryKeyPoolRepo();
        var legacyRepo = new InMemoryLegacyCredRepo();
        var encryptionKey = Convert.ToBase64String(Enumerable.Range(1, 32).Select(i => (byte)i).ToArray());
        var protector = new Lazy<DataProtector>(() => new DataProtector(
            Microsoft.Extensions.Options.Options.Create(new EncryptionOptions { DataKey = encryptionKey })));
        var config = new ConfigurationBuilder().Build();
        var secretResolver = new StubSecretResolver("test-secret");

        var poolStore = new AiApiKeyPoolStore(
            poolRepo, legacyRepo, protector, config, secretResolver, clock,
            NullLogger<AiApiKeyPoolStore>.Instance,
            new StubHttpClientFactory(probeHandler, NativeBaseUrl),
            new StaticOptionsMonitor<AiOptions>(opts),
            centralSecrets: null,
            googleCatalog: catalogFromProbe);

        var added = await poolStore.AddKeyAsync(
            new CreateAiApiKeyCommand(AiProviderVendors.Google, "Primary", null, null, "AIzaSyTestKey1234567890", true, null),
            "admin", CancellationToken.None);

        var verdict = await poolStore.TestKeyAsync(added.Id, CancellationToken.None);
        Assert.True(verdict.Healthy);

        var afterProbe = await catalogFromProbe.GetSnapshotAsync(allowNetwork: false);
        Assert.Equal("live", afterProbe.Source);
        Assert.Equal("gemini-4-flash-tts", await catalogFromProbe.ResolveModelAsync(GoogleModelCapability.Speech, "auto"));
    }

    [Fact]
    public async Task OpenAiCompatibleTextProvider_heals_any_404d_gemini_model_and_reports_actual_model_in_provenance()
    {
        var options = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.Gemini] = new AiProviderOptions
                {
                    Enabled = true, BaseUrl = OpenAiBaseUrl, Model = "gemini-3.6-flash"
                },
                [KnownAiProviders.GeminiTts] = new AiProviderOptions
                {
                    Enabled = true, BaseUrl = NativeBaseUrl
                }
            }
        };

        var catalogHandler = new StubHandler().RespondJson(RichModelsPage1).RespondJson(RichModelsPage2);
        var catalog = new GoogleModelCatalog(
            new StubHttpClientFactory(catalogHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GoogleModelCatalog>.Instance,
            new ManualTimeProvider(StartTime));

        // Seed live catalog with gemini-3.6-flash present so the initial call attempts it, then 404 triggers heal.
        catalog.IngestRawModelsJson("""
            { "models": [
                { "name": "models/gemini-3.6-flash", "supportedGenerationMethods": ["generateContent"] },
                { "name": "models/gemini-4-carbon", "supportedGenerationMethods": ["generateContent"] }
              ] }
            """);

        var textHandler = new StubHandler()
            .Respond(HttpStatusCode.NotFound, """{"error":{"code":404,"status":"NOT_FOUND"}}""")
            .RespondJson(OpenAiTextResponse("Healed text answer"));

        var provider = new OpenAiCompatibleTextProvider(
            AiProviderId.Parse(KnownAiProviders.Gemini),
            new StubHttpClientFactory(textHandler, OpenAiBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<OpenAiCompatibleTextProvider>.Instance,
            catalog);

        var result = await provider.CompleteAsync(new AiTextRequest { Prompt = "Namaste" }, CancellationToken.None);

        Assert.Equal("Healed text answer", result.Text);
        Assert.Equal("gemini-4-carbon", result.Provenance.Model);
        Assert.Equal(2, textHandler.Requests.Count);
        Assert.Equal("gemini-3.6-flash", textHandler.Sent(0).GetProperty("model").GetString());
        Assert.Equal("gemini-4-carbon", textHandler.Sent(1).GetProperty("model").GetString());
        Assert.True(catalog.IsMarkedUnavailable("gemini-3.6-flash"));
    }

    [Fact]
    public async Task GeminiImageProvider_heals_404d_model_to_live_nano_banana_model()
    {
        var options = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.GeminiImage] = new AiProviderOptions
                {
                    Enabled = true, BaseUrl = NativeBaseUrl, Model = "gemini-2.5-flash-image"
                }
            }
        };

        var catalogHandler = new StubHandler().RespondJson(RichModelsPage2);
        var catalog = new GoogleModelCatalog(
            new StubHttpClientFactory(catalogHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GoogleModelCatalog>.Instance,
            new ManualTimeProvider(StartTime));
        catalog.IngestRawModelsJson(RichModelsPage2);

        var imageHandler = new StubHandler()
            .Respond(HttpStatusCode.NotFound, """{"error":{"code":404,"status":"NOT_FOUND"}}""")
            .RespondJson(ImageResponse(ImageBytes.Png()));

        var provider = new GeminiImageProvider(
            AiProviderId.Parse(KnownAiProviders.GeminiImage),
            new StubHttpClientFactory(imageHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiImageProvider>.Instance,
            catalog);

        var result = await provider.GenerateAsync(new AiImageRequest { Prompt = "Golden temple sunrise", Width = 1024, Height = 576 }, CancellationToken.None);

        Assert.Equal("image/png", result.MimeType);
        Assert.Equal("nano-banana-2.1", result.Provenance.Model);
        Assert.Equal(2, imageHandler.Requests.Count);
        Assert.Contains("models/gemini-2.5-flash-image:generateContent", imageHandler.Requests[0].RequestUri!.ToString());
        Assert.Contains("models/nano-banana-2.1:generateContent", imageHandler.Requests[1].RequestUri!.ToString());
        Assert.True(catalog.IsMarkedUnavailable("gemini-2.5-flash-image"));
    }

    [Fact]
    public async Task GeminiSpeechProvider_heals_flash_404_but_never_downgrades_pro_to_flash()
    {
        var options = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.GeminiTts] = new AiProviderOptions
                {
                    Enabled = true, BaseUrl = NativeBaseUrl, Model = "gemini-3.8-flash-tts"
                }
            }
        };

        var catalogHandler = new StubHandler().RespondJson(RichModelsPage2);
        var catalog = new GoogleModelCatalog(
            new StubHttpClientFactory(catalogHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GoogleModelCatalog>.Instance,
            new ManualTimeProvider(StartTime));
        catalog.IngestRawModelsJson(RichModelsPage2);

        // 1. Flash TTS 404 heals cleanly to newer live gemini-4-flash-tts.
        var flashHandler = new StubHandler()
            .Respond(HttpStatusCode.NotFound, """{"error":{"code":404,"status":"NOT_FOUND"}}""")
            .RespondJson(AudioResponse(new byte[4_800]));

        var provider = new GeminiSpeechProvider(
            AiProviderId.Parse(KnownAiProviders.GeminiTts),
            new StubHttpClientFactory(flashHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiSpeechProvider>.Instance,
            new ManualTimeProvider(StartTime),
            catalog);

        var healed = await provider.SynthesizeAsync(
            new AiSpeechRequest { Text = "नमस्ते", VoiceId = "Kore", Model = "gemini-3.8-flash-tts" },
            CancellationToken.None);

        Assert.Equal("gemini-4-flash-tts", healed.Provenance.Model);
        Assert.Equal(2, flashHandler.Requests.Count);
        Assert.Contains("models/gemini-4-flash-tts:generateContent", flashHandler.Requests[1].RequestUri!.ToString());

        // 2. Pro TTS 404 with NO live Pro TTS model MUST NOT silently downgrade to Flash.
        var strictProHandler = new StubHandler()
            .Respond(HttpStatusCode.NotFound, """{"error":{"code":404,"status":"NOT_FOUND"}}""");

        var strictProProvider = new GeminiSpeechProvider(
            AiProviderId.Parse(KnownAiProviders.GeminiTts),
            new StubHttpClientFactory(strictProHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiSpeechProvider>.Instance,
            new ManualTimeProvider(StartTime),
            catalog);

        var proError = await Assert.ThrowsAsync<AiProviderException>(() =>
            strictProProvider.SynthesizeAsync(
                new AiSpeechRequest { Text = "नमस्ते", VoiceId = "Kore", Model = "gemini-2.5-pro-preview-tts" },
                CancellationToken.None));

        Assert.Equal("endpoint-or-model-not-found", proError.Code);
        Assert.Single(strictProHandler.Requests);
        Assert.Contains("models/gemini-2.5-pro-preview-tts:generateContent", strictProHandler.Requests[0].RequestUri!.ToString());

        // 3. Pro TTS 404 DOES heal when a newer live Pro TTS model exists in the catalog!
        catalog.Invalidate();
        catalog.IngestRawModelsJson("""
            { "models": [
                { "name": "models/gemini-4-flash-tts", "supportedGenerationMethods": ["generateContent"] },
                { "name": "models/gemini-4-pro-tts", "supportedGenerationMethods": ["generateContent"] },
                { "name": "models/gemini-2.5-pro-preview-tts", "supportedGenerationMethods": ["generateContent"] }
              ] }
            """);

        var proHealHandler = new StubHandler()
            .Respond(HttpStatusCode.NotFound, """{"error":{"code":404,"status":"NOT_FOUND"}}""")
            .RespondJson(AudioResponse(new byte[4_800]));

        var proHealProvider = new GeminiSpeechProvider(
            AiProviderId.Parse(KnownAiProviders.GeminiTts),
            new StubHttpClientFactory(proHealHandler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiSpeechProvider>.Instance,
            new ManualTimeProvider(StartTime),
            catalog);

        var proHealed = await proHealProvider.SynthesizeAsync(
            new AiSpeechRequest { Text = "नमस्ते", VoiceId = "Kore", Model = "gemini-2.5-pro-preview-tts" },
            CancellationToken.None);

        Assert.Equal("gemini-4-pro-tts", proHealed.Provenance.Model);
        Assert.Equal(2, proHealHandler.Requests.Count);
        Assert.Contains("models/gemini-4-pro-tts:generateContent", proHealHandler.Requests[1].RequestUri!.ToString());
    }

    [Fact]
    public async Task GeminiSpeechProvider_dynamically_caches_speechMetadata_400_fallback_for_unknown_models()
    {
        var options = new AiOptions
        {
            Providers =
            {
                [KnownAiProviders.GeminiTts] = new AiProviderOptions
                {
                    Enabled = true, BaseUrl = NativeBaseUrl, Model = "gemini-4.9-strict-tts"
                }
            }
        };

        var handler = new StubHandler()
            .Respond(HttpStatusCode.BadRequest, """{"error":{"code":400,"status":"INVALID_ARGUMENT"}}""")
            .RespondJson(AudioResponse(new byte[4_800]))
            .RespondJson(AudioResponse(new byte[4_800]));

        var provider = new GeminiSpeechProvider(
            AiProviderId.Parse(KnownAiProviders.GeminiTts),
            new StubHttpClientFactory(handler, NativeBaseUrl),
            new StubSecretResolver("google-key"),
            new StaticOptionsMonitor<AiOptions>(options),
            NullLogger<GeminiSpeechProvider>.Instance);

        await provider.SynthesizeAsync(
            new AiSpeechRequest { Text = "Hello", VoiceId = "Kore", Style = "warm", Model = "gemini-4.9-strict-tts" },
            CancellationToken.None);

        // First attempt sent speechMetadata, got 400; retry omitted speechMetadata and succeeded.
        Assert.Equal(2, handler.Requests.Count);
        Assert.True(handler.Sent(0).GetProperty("contents")[0].GetProperty("parts")[0].TryGetProperty("speechMetadata", out _));
        Assert.False(handler.Sent(1).GetProperty("contents")[0].GetProperty("parts")[0].TryGetProperty("speechMetadata", out _));

        // Second call uses cached knowledge and skips speechMetadata on the very first request.
        await provider.SynthesizeAsync(
            new AiSpeechRequest { Text = "Again", VoiceId = "Kore", Style = "warm", Model = "gemini-4.9-strict-tts" },
            CancellationToken.None);

        Assert.Equal(3, handler.Requests.Count);
        Assert.False(handler.Sent(2).GetProperty("contents")[0].GetProperty("parts")[0].TryGetProperty("speechMetadata", out _));
    }

    [Fact]
    public async Task AiExecutor_preserves_healed_provider_model_in_provenance_usage_and_cache()
    {
        var options = AiOptionsBuilder.WithChain(AiCapability.Text, KnownAiProviders.Gemini);
        options.Providers[KnownAiProviders.Gemini].Model = "auto";

        var healingProvider = new HealedModelTextProvider(KnownAiProviders.Gemini, "gemini-4-carbon");
        var monitor = new StaticOptionsMonitor<AiOptions>(options);
        var clock = new ManualTimeProvider(StartTime);
        var registry = new AiProviderRegistry([healingProvider], monitor, clock, NullLogger<AiProviderRegistry>.Instance);
        var cache = new AiResultCache(new InMemoryObjectStore(), monitor, clock, NullLogger<AiResultCache>.Instance);
        var usage = new InMemoryAiUsageRepository();
        var executor = new AiExecutor(registry, cache, new StubQuotaGuard(), usage, monitor, clock, NullLogger<AiExecutor>.Instance);

        var first = await executor.TextAsync(new AiTextRequest { Prompt = "Tell a story" }, AiCallContext.None, CancellationToken.None);
        var second = await executor.TextAsync(new AiTextRequest { Prompt = "Tell a story" }, AiCallContext.None, CancellationToken.None);

        Assert.True(first.IsSuccess);
        Assert.Equal("gemini-4-carbon", first.Value!.Provenance.Model);
        Assert.False(first.Value.Provenance.FromCache);

        Assert.True(second.IsSuccess);
        Assert.Equal("gemini-4-carbon", second.Value!.Provenance.Model);
        Assert.True(second.Value.Provenance.FromCache);

        Assert.Equal(2, usage.Records.Count);
        Assert.All(usage.Records, r => Assert.Equal("gemini-4-carbon", r.Model));
    }

    [Fact]
    public void IsAllowedModel_enforces_capability_boundaries_and_safe_characters()
    {
        var (catalog, _, _) = BuildCatalog();
        catalog.IngestRawModelsJson(RichModelsPage1);
        catalog.IngestRawModelsJson(RichModelsPage2);

        Assert.True(catalog.IsAllowedModel(KnownAiProviders.GeminiTts, "auto", null));
        Assert.True(catalog.IsAllowedModel(KnownAiProviders.GeminiTts, "gemini-4-flash-tts", null));
        Assert.True(catalog.IsAllowedModel(KnownAiProviders.GeminiTts, "custom-tts-v9", configuredModel: "custom-tts-v9"));

        // Text model must NOT be allowed on gemini-tts, and path traversal is always refused.
        Assert.False(catalog.IsAllowedModel(KnownAiProviders.GeminiTts, "gemini-4-carbon", null));
        Assert.False(catalog.IsAllowedModel(KnownAiProviders.GeminiTts, "../../etc/passwd", configuredModel: "../../etc/passwd"));
    }

    [Theory]
    [InlineData("gemini-5-hydrogen", 10_000)]
    [InlineData("gemini-5-pro", 250)]
    [InlineData("gemini-4-carbon", 250)]
    [InlineData("gemini-5-flash-tts", 100)]
    [InlineData("gemini-5-pro-tts", 50)]
    [InlineData("nano-banana-3.0", 150)]
    [InlineData("lyria-4.2", 500)]
    public void StoryBudgetOptions_resolves_sensible_daily_limits_for_future_google_model_families(
        string model, int expectedLimit)
    {
        var budget = new StoryBudgetOptions();
        Assert.Equal(expectedLimit, budget.ResolveDailyRequestLimit(model));
    }

    private sealed class HealedModelTextProvider(string id, string actualModel) : ITextAiProvider
    {
        public AiProviderId Id { get; } = AiProviderId.Parse(id);
        public AiCapability Capability => AiCapability.Text;
        public bool IsConfigured => true;

        public Task<AiProviderHealth> CheckHealthAsync(CancellationToken ct) => Task.FromResult(AiProviderHealth.Healthy);

        public Task<AiTextResult> CompleteAsync(AiTextRequest request, CancellationToken ct) =>
            Task.FromResult(new AiTextResult("ok", new AiProvenance
            {
                ProviderId = Id.Value,
                Capability = AiCapability.Text,
                Model = actualModel
            }));
    }

    private sealed class InMemoryKeyPoolRepo : AnimStudio.Application.Abstractions.Persistence.IAiApiKeyRepository
    {
        private readonly List<AiApiKeyEntry> _entries = [];

        public Task<IReadOnlyList<AiApiKeyEntry>> ListAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AiApiKeyEntry>>([.. _entries]);

        public Task<IReadOnlyList<AiApiKeyEntry>> ListByVendorAsync(string vendor, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AiApiKeyEntry>>([.. _entries.Where(e => string.Equals(e.Vendor, vendor, StringComparison.OrdinalIgnoreCase))]);

        public Task<AiApiKeyEntry?> GetByIdAsync(string id, CancellationToken ct) =>
            Task.FromResult(_entries.FirstOrDefault(e => e.Id == id));

        public Task InsertAsync(AiApiKeyEntry entry, CancellationToken ct)
        {
            if (string.IsNullOrEmpty(entry.Id)) entry.Id = Guid.NewGuid().ToString("n");
            _entries.Add(entry);
            return Task.CompletedTask;
        }

        public Task ReplaceAsync(AiApiKeyEntry entry, CancellationToken ct)
        {
            var idx = _entries.FindIndex(e => e.Id == entry.Id);
            if (idx >= 0) _entries[idx] = entry;
            return Task.CompletedTask;
        }

        public Task<bool> DeleteAsync(string id, CancellationToken ct) =>
            Task.FromResult(_entries.RemoveAll(e => e.Id == id) > 0);
    }

    private sealed class InMemoryLegacyCredRepo : AnimStudio.Application.Abstractions.Persistence.IAiCredentialRepository
    {
        private readonly Dictionary<string, AiCredential> _items = new(StringComparer.OrdinalIgnoreCase);

        public Task<IReadOnlyList<AiCredential>> ListAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AiCredential>>([.. _items.Values]);

        public Task<AiCredential?> GetAsync(string providerId, CancellationToken ct) =>
            Task.FromResult(_items.GetValueOrDefault(providerId));

        public Task UpsertAsync(AiCredential credential, CancellationToken ct)
        {
            _items[credential.ProviderId] = credential;
            return Task.CompletedTask;
        }

        public Task<bool> DeleteAsync(string providerId, CancellationToken ct) =>
            Task.FromResult(_items.Remove(providerId));
    }
}
