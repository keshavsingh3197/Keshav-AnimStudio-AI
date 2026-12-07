using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.StoryAgent;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Application.StoryAgent.Stages;
using AnimStudio.Application.StudioVault;
using AnimStudio.Application.Tests.Ai;
using AnimStudio.Application.Tests.Editing;
using AnimStudio.Application.Tests.StoryAgent;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Stories;
using AnimStudio.Infrastructure.StudioVault;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class StudioReferenceVaultTests
{
    private static byte[] SamplePng() => StoryPlaceholderImage.Create(1, vertical: false);

    private static (StudioReferenceVaultService Service, FakeProjectRepository Projects, FakeCharacterRepository Characters,
        FakeAssetRepository Assets, InMemoryObjectStore Store, FakeAi Ai) CreateVault(bool withEditor = true)
    {
        var projects = new FakeProjectRepository();
        var characters = new FakeCharacterRepository();
        var assets = new FakeAssetRepository();
        var store = new InMemoryObjectStore();
        var ai = new FakeAi();
        var editor = withEditor ? new FakeSpeechWithImageEditor(SamplePng()) : null;
        var registry = new StubVaultRegistry(
            imageChain: [new FakeImageProvider("gemini-image")],
            speechChain: editor is null ? [] : [editor]);
        var svc = new StudioReferenceVaultService(
            projects, characters, assets, store, ai, registry, clock: new StoryClock(StorySamples.Now));
        return (svc, projects, characters, assets, store, ai);
    }

    [Fact]
    public void Prompt_builder_includes_character_details_closed_mouth_rule_and_open_mouth_followup()
    {
        var pkg = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(
            Name: "Mahadev",
            PresetId: "shiv",
            Style: "photorealistic-sacred",
            AspectRatio: "1:1"));

        Assert.Contains("Mahadev", pkg.Prompt);
        Assert.Contains("MOUTH GENTLY CLOSED", pkg.Prompt);
        Assert.Contains("open the character's mouth", pkg.OpenMouthPrompt);
        Assert.Equal(1024, pkg.Width);
        Assert.Equal(1024, pkg.Height);
        Assert.False(string.IsNullOrWhiteSpace(pkg.NegativePrompt));
    }

    [Fact]
    public void A_custom_character_with_no_gender_gets_none_guessed_and_family_names_read_as_female()
    {
        var golu = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(Name: "Golu", Style: "cartoon-2d"));
        var mummy = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(Name: "Mummy", Style: "cartoon-2d"));
        var shiv = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(Name: "Mahadev", PresetId: "shiv"));

        Assert.Contains("Golu (character,", golu.Prompt);
        Assert.Contains("Mummy (female,", mummy.Prompt);
        Assert.Contains("(male,", shiv.Prompt);
    }

    [Fact]
    public void Cartoon_2d_style_draws_the_whole_body_on_white_for_cutting_out()
    {
        var pkg = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest(
            Name: "Golu",
            Style: StudioReferencePromptBuilder.Cartoon2DStyle,
            AspectRatio: "9:16",
            TransparentBackdrop: false));

        Assert.Contains("full-body 2D cartoon", pkg.Prompt);
        Assert.Contains("to the shoes", pkg.Prompt);
        Assert.Contains("pure white", pkg.Prompt);
        Assert.DoesNotContain("chest-up", pkg.Prompt);
        Assert.Equal((768, 1344), (pkg.Width, pkg.Height));
    }

    [Fact]
    public void Prompt_builder_reuses_background_settings_for_requested_aspect_ratio()
    {
        var bg = StudioReferencePromptBuilder.BuildBackgroundPrompt(new VaultBackgroundPromptRequest(
            Setting: "Temple",
            Subject: "evening aarti",
            TimeOfDay: "Sunset",
            Format: "Wide",
            MoodTone: "Devotional"));

        Assert.Equal("16:9", bg.AspectRatio);
        Assert.Contains("16:9", bg.Prompt);
        Assert.Contains("evening aarti", bg.Prompt);
        Assert.Contains("sunset", bg.Prompt);
    }

    [Fact]
    public async Task Generate_character_saves_shared_library_character_with_closed_and_open_mouth_pair()
    {
        var (svc, projects, _, _, store, ai) = CreateVault(withEditor: true);
        ai.Image = _ => AiOutcome<AiImageResult>.Success(
            new AiImageResult(SamplePng(), "image/png", new AiProvenance { ProviderId = "gemini-image", Capability = AiCapability.Image }));

        var created = await svc.GenerateCharacterAsync("user-1", new VaultCharacterGenerateRequest(
            Name: "Mahadev",
            PresetId: "shiv",
            GenerateOpenMouthToo: true), CancellationToken.None);

        Assert.True(created.IsSharedVault);
        Assert.NotNull(created.ClosedMouthAssetId);
        Assert.NotNull(created.OpenMouthAssetId);
        Assert.Contains("Shiv", created.Aliases);
        Assert.Equal(2, store.Keys.Count);

        var userProjects = await projects.ListAsync("user-1", CancellationToken.None);
        Assert.Contains(userProjects, p => p.Name == StudioVaultConstants.CharacterLibraryProjectName);
    }

    [Fact]
    public async Task Resolves_character_references_by_alias_and_passes_reference_images_to_visuals_stage()
    {
        var (svc, _, _, _, store, ai) = CreateVault(withEditor: false);
        var created = await svc.UpsertCharacterAsync("user-1", null, new VaultCharacterUpsertRequest(
            Name: "Mahadev",
            Aliases: ["Bholenath", "Shiv"],
            Description: "Serene cosmic yogi with trident and crescent moon",
            Clothes: "Tiger skin drape and rudraksha beads"), CancellationToken.None);

        await using (var ms = new MemoryStream(SamplePng()))
        {
            await svc.UploadCharacterSpriteAsync("user-1", created.Id, isOpenMouth: false, ms, "shiv.png", "image/png", CancellationToken.None);
        }

        // Alias match in story/visuals
        var refs = await svc.LoadMatchedCharacterReferencesAsync("user-1", ["Bholenath", "Kailash scene"], maxCount: 2, CancellationToken.None);
        var match = Assert.Single(refs);
        Assert.Equal("Mahadev", match.Name);
        Assert.True(match.Content.Length > 0);

        // StoryScriptPrompt NotesFor advertises Vault character
        var run = StoryTestData.Run(StoryRunStatus.Building, withScript: true);
        run.Script!.Scenes[0].OnScreen = ["Bholenath"];
        run.Script.Scenes[0].ImagePrompt = "Lord Bholenath meditating on snow mountain";

        var vaultChars = await svc.ListUserCharactersAsync("user-1", CancellationToken.None);
        var notes = StoryScriptPrompt.NotesFor(run, vaultChars);
        Assert.Contains("Mahadev", notes);
        Assert.Contains("Creative Vault Character Roster", notes);

        // VisualsStage attaches matched ReferenceImages to AiImageRequest
        ai.Image = _ => AiOutcome<AiImageResult>.Success(
            new AiImageResult(SamplePng(), "image/png", new AiProvenance { ProviderId = "gemini-image", Capability = AiCapability.Image }));

        var stage = new VisualsStage(
            ai,
            store,
            NullLogger<VisualsStage>.Instance,
            referenceVault: svc);
        var outcome = await stage.RunAsync(new StoryStageContext
        {
            Run = run,
            Report = (_, _) => Task.CompletedTask,
            Save = () => Task.CompletedTask
        }, CancellationToken.None);

        Assert.Equal(StoryStageResult.Completed, outcome.Result);
        Assert.NotEmpty(ai.ImageCalls);
        Assert.NotNull(ai.ImageCalls[0].ReferenceImages);
        Assert.Equal("Character portrait of Mahadev", ai.ImageCalls[0].ReferenceImages![0].Label);
        Assert.Contains("Character reference continuity", ai.ImageCalls[0].Prompt);
    }

    [Fact]
    public async Task Matches_shared_background_plates_by_setting_tag_and_topic()
    {
        var (svc, _, _, _, _, _) = CreateVault(withEditor: false);
        await using (var ms = new MemoryStream(SamplePng()))
        {
            await svc.UploadBackgroundAsync("user-1", ms, "kedarnath.png", "image/png", "Kedarnath Courtyard", "Temple", CancellationToken.None);
        }

        var matched = await svc.MatchBackgroundAssetIdsAsync("user-1", "Shiv mandir temple aarti story", maxCount: 2, CancellationToken.None);
        Assert.Single(matched);

        var overview = await svc.GetOverviewAsync("user-1", CancellationToken.None);
        Assert.Single(overview.Backgrounds);
        Assert.Equal("Temple", overview.Backgrounds[0].SettingTag);
    }

    private sealed class FakeSpeechWithImageEditor(byte[] outputBytes) : ISpeechAiProvider, IImageEditingProvider
    {
        public AiProviderId Id => AiProviderId.Parse("gemini-speech");
        public AiCapability Capability => AiCapability.Speech;
        public bool IsConfigured => true;

        public Task<AiProviderHealth> CheckHealthAsync(CancellationToken ct) =>
            Task.FromResult(AiProviderHealth.Healthy);

        public Task<IReadOnlyList<AiVoice>> ListVoicesAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<AiVoice>>([]);

        public Task<AiSpeechResult> SynthesizeAsync(AiSpeechRequest request, CancellationToken ct) =>
            Task.FromResult(new AiSpeechResult(StoryFakesAudio(), "audio/wav", 1.0,
                new AiProvenance { ProviderId = Id.Value, Capability = AiCapability.Speech }));

        public Task<AiEditedImage> EditImageAsync(byte[] image, string mimeType, string prompt, string? model, CancellationToken ct) =>
            Task.FromResult(new AiEditedImage(outputBytes, "image/png", model ?? "gemini-2.5-flash-image"));

        private static byte[] StoryFakesAudio() => new byte[44];
    }

    internal sealed class StubVaultRegistry(
        IReadOnlyList<IImageAiProvider> imageChain,
        IReadOnlyList<ISpeechAiProvider> speechChain) : IAiProviderRegistry
    {
        public IReadOnlyList<ITextAiProvider> TextChain() => [];
        public IReadOnlyList<ITextAiProvider> UsableTextProviders() => [];
        public IReadOnlyList<IImageAiProvider> ImageChain() => imageChain;
        public IReadOnlyList<ISpeechAiProvider> SpeechChain() => speechChain;
        public IReadOnlyList<ITranscriptionProvider> TranscriptionChain() => [];
        public AiCapabilityStatus Describe(AiCapability capability) =>
            new(capability, null, null, false, AiUnavailableReason.NotConfigured, []);
        public IReadOnlyList<AiCapabilityStatus> DescribeAll() => [];
        public void ReportOutcome(AiProviderId providerId, bool success) { }
    }
}
