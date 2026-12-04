using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class CastVoiceGenderTests
{
    private static readonly string[] FemaleVoices = ["Kore", "Aoede", "Leda", "Zephyr"];

    [Fact]
    public void A_cast_woman_with_any_name_gets_a_womans_voice()
    {
        var plan = DialogueScriptParser.ParsePlan("t",
            "[CAST]: Celia | woman | navy blazer, black hair\n[CAST]: Thom | scholar | grey hoodie\n[Celia]: You're a jerk, Thom.\n[Thom]: I know.",
            null, 10, true);

        var (voiceA, voiceB) = ProceduralSpeechSynthesizer.SelectGeminiCastVoices(plan, isComedy: false);
        var celiaIsLeft = plan.LeftCharacter?.Name == "Celia";
        var celiaVoice = celiaIsLeft ? voiceA : voiceB;
        var thomVoice = celiaIsLeft ? voiceB : voiceA;

        Assert.Contains(celiaVoice, FemaleVoices);
        Assert.DoesNotContain(thomVoice, FemaleVoices);
    }

    [Theory]
    [InlineData("Meera", CharacterVisualRole.NobleWoman, null, true)]
    [InlineData("Alex", CharacterVisualRole.Scholar, "red saree, gold border", true)]
    [InlineData("Sam", CharacterVisualRole.Scholar, "young woman in a hoodie", true)]
    [InlineData("Alex", CharacterVisualRole.Scholar, "grey hoodie, khaki pants", false)]
    [InlineData("Asha", CharacterVisualRole.Scholar, "लाल साड़ी", true)]
    [InlineData("Pinki Didi", CharacterVisualRole.Scholar, null, true)]
    [InlineData("Ramesh", CharacterVisualRole.KingCrown, "gold crown", false)]
    public void Role_look_and_name_each_mark_a_womans_voice(string name, CharacterVisualRole role, string? look, bool female) =>
        Assert.Equal(female, ProceduralSpeechSynthesizer.IsLikelyFemaleSpeaker(name, role, look));

    [Fact]
    public void A_look_word_only_counts_whole() =>
        Assert.False(ProceduralSpeechSynthesizer.IsLikelyFemaleSpeaker("Alex", CharacterVisualRole.Scholar, "sarisoft engineer, queenly posture"));
}
