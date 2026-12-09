using AnimStudio.Application.Characters;
using AnimStudio.Application.StudioVault;
using AnimStudio.Domain.Characters;
using Xunit;

namespace AnimStudio.Application.Tests.StudioVault;

public sealed class CharacterVoicePresetsTests
{
    [Fact]
    public void Every_vault_character_preset_names_a_voice_that_changes_the_sound()
    {
        foreach (var preset in StudioReferencePromptBuilder.CharacterPresets)
        {
            var voice = CharacterVoicePresets.Resolve(preset.VoicePreset);
            Assert.NotNull(voice);
            Assert.Contains(voice!.Preset!, CharacterVoicePresets.Ids);
        }
    }

    [Theory]
    [InlineData("NarratorCalmMale", "divine")]
    [InlineData("DevotionalWarmFemale", "goddess")]
    [InlineData("HeavyBassMale", "giant")]
    [InlineData("WiseElderMale", "sage")]
    [InlineData(" demon ", "demon")]
    public void Vault_names_and_ids_resolve_to_the_editor_presets(string name, string id)
    {
        var voice = CharacterVoicePresets.Resolve(name)!;
        Assert.Equal(id, voice.Preset);
    }

    [Fact]
    public void The_divine_voice_has_the_editor_amounts()
    {
        var v = CharacterVoicePresets.Resolve("divine")!;
        Assert.Equal(-2, v.PitchSemitones);
        Assert.Equal(-1, v.SizeSemitones);
        Assert.Equal(4, v.BassDecibels);
        Assert.Equal(0.5, v.Reverb);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Charon")]
    [InlineData("../etc")]
    public void A_name_that_is_no_voice_effect_resolves_to_nothing(string? name) =>
        Assert.Null(CharacterVoicePresets.Resolve(name));

    [Fact]
    public void Resolve_returns_a_copy_so_callers_cannot_change_the_catalogue()
    {
        CharacterVoicePresets.Resolve("divine")!.PitchSemitones = 11;
        Assert.Equal(-2, CharacterVoicePresets.Resolve("divine")!.PitchSemitones);
    }

    [Fact]
    public void A_stored_vault_name_with_no_amounts_is_read_as_its_preset()
    {
        var repaired = CharacterVoicePresets.Repair(new CharacterVoice { Preset = "NarratorCalmMale" });
        Assert.Equal("divine", repaired!.Preset);
        Assert.Equal(0.5, repaired.Reverb);
    }

    [Fact]
    public void A_voice_edited_by_hand_is_left_as_it_is()
    {
        var edited = new CharacterVoice { Preset = "NarratorCalmMale", PitchSemitones = 3 };
        Assert.Same(edited, CharacterVoicePresets.Repair(edited));
        var custom = new CharacterVoice { Preset = "custom" };
        Assert.Same(custom, CharacterVoicePresets.Repair(custom));
        Assert.Null(CharacterVoicePresets.Repair(null));
    }
}
