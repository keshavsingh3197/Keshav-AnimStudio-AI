using AnimStudio.Application.Common;
using AnimStudio.Application.StudioVault;
using AnimStudio.Application.Tests.Ai;
using AnimStudio.Application.Tests.Editing;
using AnimStudio.Application.Tests.StoryAgent;
using AnimStudio.Infrastructure.StudioVault;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class PuppetPartsTests
{
    /// <summary>The start of a PNG of the given size: the rules read only its header.</summary>
    private static byte[] Png(int w, int h)
    {
        var b = new byte[40];
        new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, (byte)'I', (byte)'H', (byte)'D', (byte)'R' }.CopyTo(b, 0);
        b[16] = (byte)(w >> 24); b[17] = (byte)(w >> 16); b[18] = (byte)(w >> 8); b[19] = (byte)w;
        b[20] = (byte)(h >> 24); b[21] = (byte)(h >> 16); b[22] = (byte)(h >> 8); b[23] = (byte)h;
        return b;
    }

    private static IReadOnlyList<VaultPuppetJointDto> Joints() =>
        [.. PuppetRules.Joints.Select((n, i) => new VaultPuppetJointDto(n, 50 + i, 60 + i * 5))];

    private static (VaultPuppetLayout Layout, List<VaultPuppetPartUpload> Uploads) TwoParts(bool openHead = false)
    {
        var layout = new VaultPuppetLayout(200, 400, null, Joints(),
        [
            new VaultPuppetPartLayout("torso", 40, 120, 120, 150),
            new VaultPuppetPartLayout("head", 50, 10, 100, 110, openHead),
        ]);
        var uploads = new List<VaultPuppetPartUpload>
        {
            new("torso", false, Png(120, 150)),
            new("head", false, Png(100, 110)),
        };
        if (openHead) uploads.Add(new("head", true, Png(100, 110)));
        return (layout, uploads);
    }

    [Fact]
    public void A_complete_layout_with_matching_pngs_passes()
    {
        var (layout, uploads) = TwoParts(openHead: true);
        PuppetRules.Validate(layout, uploads);
    }

    [Fact]
    public void Unknown_parts_missing_joints_wrong_sizes_and_non_pngs_are_refused()
    {
        var (layout, uploads) = TwoParts();
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout with { Parts = [.. layout.Parts, new VaultPuppetPartLayout("tail", 0, 0, 10, 10)] }, uploads));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout with { Joints = [.. layout.Joints.Skip(1)] }, uploads));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout, [uploads[0], new("head", false, Png(99, 110))]));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout, [uploads[0], new("head", false, [1, 2, 3])]));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout, [uploads[0]]));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(layout with { Width = 100_000 }, uploads));
        Assert.Throws<EditingException>(() => PuppetRules.Validate(
            layout with { Joints = [.. layout.Joints.Skip(1), new VaultPuppetJointDto("lS", double.NaN, 0)] }, uploads));
        Assert.Throws<EditingException>(() => PuppetRules.NormalizeView("../etc"));
        Assert.Equal("left", PuppetRules.NormalizeView(" Left "));
    }

    [Fact]
    public async Task Saving_a_view_stores_each_part_as_an_asset_and_replacing_it_deletes_the_old_parts()
    {
        var projects = new FakeProjectRepository();
        var characters = new FakeCharacterRepository();
        var assets = new FakeAssetRepository();
        var store = new InMemoryObjectStore();
        var registry = new StudioReferenceVaultTests.StubVaultRegistry(imageChain: [], speechChain: []);
        var svc = new StudioReferenceVaultService(projects, characters, assets, store, new FakeAi(), registry, clock: new StoryClock(StorySamples.Now));
        var golu = await svc.UpsertCharacterAsync("user-1", null, new VaultCharacterUpsertRequest("Golu"), CancellationToken.None);

        var (layout, uploads) = TwoParts(openHead: true);
        var saved = await svc.SavePuppetViewAsync("user-1", golu.Id, "front", layout, uploads, CancellationToken.None);
        var view = Assert.Single(saved.PuppetViews!);
        Assert.Equal("front", view.View);
        Assert.Equal(2, view.Parts.Count);
        Assert.NotNull(view.Parts.Single(p => p.Id == "head").OpenUrl);
        Assert.Equal(3, store.Keys.Count);

        var again = await svc.SavePuppetViewAsync("user-1", golu.Id, "front", layout, uploads, CancellationToken.None);
        Assert.Single(again.PuppetViews!);
        Assert.Equal(3, store.Keys.Count);

        var gone = await svc.DeletePuppetViewAsync("user-1", golu.Id, "front", CancellationToken.None);
        Assert.Null(gone.PuppetViews);
        Assert.Empty(store.Keys);
    }

    [Fact]
    public async Task Someone_elses_character_cannot_get_parts()
    {
        var projects = new FakeProjectRepository();
        var characters = new FakeCharacterRepository();
        var svc = new StudioReferenceVaultService(projects, characters, new FakeAssetRepository(), new InMemoryObjectStore(),
            new FakeAi(), new StudioReferenceVaultTests.StubVaultRegistry(imageChain: [], speechChain: []), clock: new StoryClock(StorySamples.Now));
        var golu = await svc.UpsertCharacterAsync("user-1", null, new VaultCharacterUpsertRequest("Golu"), CancellationToken.None);

        var (layout, uploads) = TwoParts();
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            svc.SavePuppetViewAsync("user-2", golu.Id, "front", layout, uploads, CancellationToken.None));
    }

    [Fact]
    public void The_view_prompt_asks_for_the_turn_and_arms_clear_of_the_body()
    {
        Assert.Contains("LEFT edge", StudioReferenceVaultService.PuppetViewPrompt("left"));
        Assert.Contains("slightly away from the body", StudioReferenceVaultService.PuppetViewPrompt("front"));
    }
}
