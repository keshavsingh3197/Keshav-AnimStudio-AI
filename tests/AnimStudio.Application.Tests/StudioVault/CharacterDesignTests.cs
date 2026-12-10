using AnimStudio.Application.Ai;
using AnimStudio.Application.Common;
using AnimStudio.Application.StoryAgent;
using AnimStudio.Application.StudioVault;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class CharacterDesignTests
{
    private static VaultCharacterDesignDto Sheet(
        string? personality = null, string? movement = null, IReadOnlyList<string>? palette = null,
        IReadOnlyList<string>? props = null, string? family = null, string? voice = null, string? canon = null) =>
        new(personality, movement, null, palette ?? [], props ?? [], [], family, voice, canon);

    [Fact]
    public void An_empty_sheet_clears_the_design()
    {
        Assert.Null(CharacterDesignRules.Validate(null));
        Assert.Null(CharacterDesignRules.Validate(Sheet()));
    }

    [Fact]
    public void A_filled_sheet_is_kept_cleaned()
    {
        var d = CharacterDesignRules.Validate(Sheet(
            personality: "  Calm and kind ", movement: "Serene", palette: ["#AABBCC", "#aabbcc"], props: ["flute", "Flute", " "],
            family: SpeechVoiceOption.Gemini, voice: "charon", canon: "krishna"));
        Assert.NotNull(d);
        Assert.Equal("Calm and kind", d!.Personality);
        Assert.Equal("serene", d.MovementStyle);
        Assert.Equal(["#aabbcc"], d.Palette);
        Assert.Single(d.Props);
        Assert.Equal("Charon", d.SpeechVoice!.VoiceId);
        Assert.Equal("krishna", d.CanonId);
    }

    [Theory]
    [InlineData("flying", null, null, null)]
    [InlineData(null, "red", null, null)]
    [InlineData(null, null, "NotAVoice", null)]
    [InlineData(null, null, null, "zeus")]
    public void Values_off_the_lists_are_refused(string? movement, string? colour, string? voice, string? canon)
    {
        var dto = Sheet(movement: movement, palette: colour is null ? null : [colour],
            family: voice is null ? null : SpeechVoiceOption.Gemini, voice: voice, canon: canon);
        Assert.Throws<EditingException>(() => CharacterDesignRules.Validate(dto));
    }

    [Fact]
    public void Too_many_colours_or_props_are_refused()
    {
        Assert.Throws<EditingException>(() => CharacterDesignRules.Validate(Sheet(
            palette: [.. Enumerable.Range(0, 7).Select(i => $"#0000{i:00}")])));
        Assert.Throws<EditingException>(() => CharacterDesignRules.Validate(Sheet(
            props: [.. Enumerable.Range(0, 9).Select(i => $"prop {i}")])));
    }

    [Fact]
    public void The_sheet_round_trips_through_its_dto()
    {
        var d = CharacterDesignRules.Validate(Sheet(personality: "Brave", family: SpeechVoiceOption.Kokoro, voice: "hm_omega"));
        var dto = CharacterDesignRules.ToDto(d)!;
        Assert.Equal("Brave", dto.Personality);
        Assert.Equal("kokoro", dto.SpeechVoiceFamily);
        Assert.Equal("hm_omega", dto.SpeechVoiceId);
        Assert.Null(CharacterDesignRules.ToDto(null));
    }
}

public sealed class DeityCanonTests
{
    [Fact]
    public void Every_entry_has_a_unique_id_and_a_known_voice_and_movement()
    {
        Assert.Equal(DeityCanon.Entries.Count, DeityCanon.Entries.Select(e => e.Id).Distinct().Count());
        foreach (var e in DeityCanon.Entries)
        {
            Assert.Contains(e.MovementStyle, CharacterDesignRules.MovementStyles);
            Assert.NotNull(AnimStudio.Application.Characters.CharacterVoicePresets.Resolve(e.VoicePreset));
            Assert.NotEmpty(e.Facts);
        }
    }

    [Fact]
    public void A_fact_from_the_texts_names_a_catalogued_scripture()
    {
        // A place in it is given where the fact belongs to one; a bow or a vanara form runs through the whole epic.
        foreach (var f in DeityCanon.Entries.SelectMany(e => e.Facts).Where(f => f.Basis == CanonBasis.Text))
            Assert.NotNull(GranthCatalog.Get(f.TextId));
    }

    [Fact]
    public void Traditional_iconography_never_claims_a_scripture()
    {
        foreach (var f in DeityCanon.Entries.SelectMany(e => e.Facts).Where(f => f.Basis == CanonBasis.Tradition))
            Assert.Null(f.TextId);
    }

    [Fact]
    public void Find_matches_names_in_either_script_but_not_partial_words()
    {
        Assert.Equal("hanuman", DeityCanon.Find("Hanuman")?.Id);
        Assert.Equal("krishna", DeityCanon.Find("श्रीकृष्ण")?.Id);
        Assert.Equal("krishna", DeityCanon.Find("Shri Krishna")?.Id);
        Assert.Null(DeityCanon.Find("Ramesh"));
    }

    [Fact]
    public void A_deity_named_on_the_sheet_puts_their_iconography_in_the_picture_prompt()
    {
        var plain = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest("Ram"));
        var deity = StudioReferencePromptBuilder.BuildCharacterPrompt(new VaultCharacterPromptRequest("Ram", CanonId: "shiva"));
        Assert.DoesNotContain("Sacred iconography", plain.Prompt);
        Assert.Contains("Sacred iconography of", deity.Prompt);
        Assert.Contains("trishul", deity.Prompt);
    }
}

public sealed class CharacterTraitsTests
{
    [Fact]
    public void Dials_are_kept_off_the_middle_and_checked_against_the_list()
    {
        var d = CharacterDesignRules.Validate(new VaultCharacterDesignDto(Traits: new Dictionary<string, int> { ["cheerful"] = 90, ["energy"] = 50 }));
        Assert.Equal(new Dictionary<string, int> { ["cheerful"] = 90 }, d!.Traits);
        Assert.Throws<EditingException>(() => CharacterDesignRules.Validate(new VaultCharacterDesignDto(Traits: new Dictionary<string, int> { ["evil"] = 90 })));
        Assert.Throws<EditingException>(() => CharacterDesignRules.Validate(new VaultCharacterDesignDto(Traits: new Dictionary<string, int> { ["energy"] = 120 })));
        Assert.Null(CharacterDesignRules.Validate(new VaultCharacterDesignDto(Traits: new Dictionary<string, int> { ["energy"] = 50 })));
    }

    [Fact]
    public void The_voice_is_told_only_the_dials_near_an_end_and_their_own_words()
    {
        Assert.Equal("speaks cheerful, with a smile in the voice; slow and unhurried; softly",
            CharacterTraits.Manner(new Dictionary<string, int> { ["cheerful"] = 85, ["energy"] = 20, ["temper"] = 55 }, "softly"));
        Assert.Null(CharacterTraits.Manner(new Dictionary<string, int> { ["temper"] = 60 }, null));
    }
}

public sealed class BareCharacterPromptTests
{
    [Fact]
    public void A_bare_character_is_drawn_with_nothing_worn()
    {
        var bare = StudioReferencePromptBuilder.BuildCharacterPrompt(
            new VaultCharacterPromptRequest("Chintu", Style: StudioReferencePromptBuilder.Cartoon2DStyle, Clothes: "school uniform with tie", Bare: true));
        Assert.Contains("NO glasses", bare.Prompt);
        Assert.DoesNotContain("school uniform", bare.Prompt);
        var dressed = StudioReferencePromptBuilder.BuildCharacterPrompt(
            new VaultCharacterPromptRequest("Chintu", Style: StudioReferencePromptBuilder.Cartoon2DStyle, Clothes: "school uniform with tie"));
        Assert.Contains("school uniform", dressed.Prompt);
    }
}

public sealed class StoryVoiceCastingChosenTests
{
    [Fact]
    public void A_chosen_voice_replaces_the_assigned_one_when_the_engine_speaks_it()
    {
        var assigned = new Dictionary<string, string> { ["Hanuman"] = "Puck", ["Ram"] = "Orus" };
        var cast = StoryVoiceCasting.WithChosen(assigned, new Dictionary<string, string> { ["Hanuman"] = "fenrir" },
            "Charon", KnownAiProviders.GeminiTts, "hi");
        Assert.Equal("Fenrir", cast!["Hanuman"]);
        Assert.Equal("Orus", cast["Ram"]);
    }

    [Fact]
    public void A_voice_the_engine_lacks_or_the_narrators_own_is_ignored()
    {
        var assigned = new Dictionary<string, string> { ["Hanuman"] = "Puck" };
        var cast = StoryVoiceCasting.WithChosen(assigned,
            new Dictionary<string, string> { ["Hanuman"] = "hm_omega", ["Ram"] = "Charon" },
            "Charon", KnownAiProviders.GeminiTts, "hi");
        Assert.Equal(assigned, cast);
    }

    [Fact]
    public void Every_catalogued_voice_is_one_its_engine_can_be_given()
    {
        Assert.NotEmpty(StoryVoiceCasting.Catalogue);
        Assert.All(StoryVoiceCasting.Catalogue, v =>
            Assert.Contains(v.Family, new[] { SpeechVoiceOption.Gemini, SpeechVoiceOption.OpenAi, SpeechVoiceOption.Kokoro }));
    }
}
