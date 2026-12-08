using AnimStudio.Application.Common;
using AnimStudio.Application.VideoCartoon;
using Xunit;

namespace AnimStudio.Application.Tests.VideoCartoon;

public sealed class CartoonScriptRulesTests
{
    private static CartoonSpeakRequest Speak(params CartoonLine[] lines) =>
        new(lines, [new CartoonVoice(1, "Sadaltager"), new CartoonVoice(2, "Puck"), new CartoonVoice(3, "Kore")]);

    [Fact]
    public void A_dialogue_between_two_is_cleaned_and_keeps_only_its_voices()
    {
        var (lines, voices) = CartoonScriptRules.ValidateSpeak(Speak(
            new CartoonLine(1, "  होमवर्क   कहाँ है? <b>", "angry"),
            new CartoonLine(2, "Sir, kutta kha gaya!", "not-an-emotion")));

        Assert.Equal("होमवर्क कहाँ है? b", lines[0].Text);
        Assert.Equal("angry", lines[0].Emotion);
        Assert.Null(lines[1].Emotion);
        Assert.Equal([1, 2], voices.Keys.Order());
    }

    [Fact]
    public void Three_speakers_unknown_voices_and_empty_lines_are_refused()
    {
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak(
            new CartoonLine(1, "a", null), new CartoonLine(2, "b", null), new CartoonLine(3, "c", null))));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(
            new CartoonSpeakRequest([new CartoonLine(1, "hello", null)], [new CartoonVoice(1, "../../etc")])));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak(new CartoonLine(1, " <> ", null))));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak(new CartoonLine(9, "no voice", null))));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak()));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(null));
    }

    [Fact]
    public void Too_many_lines_or_characters_at_once_are_refused()
    {
        var many = Enumerable.Range(0, CartoonScriptRules.MaxLinesPerCall + 1).Select(_ => new CartoonLine(1, "line", null)).ToArray();
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak(many)));
        var long_ = Enumerable.Range(0, 9).Select(_ => new CartoonLine(1, new string('a', 290), null)).ToArray();
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateSpeak(Speak(long_)));
    }

    [Fact]
    public void Every_emotion_but_unknown_has_a_delivery()
    {
        foreach (var e in VideoBreakdownRules.Emotions.Where(e => e != "unknown"))
            Assert.NotNull(CartoonScriptRules.DeliveryOf(e));
        Assert.Null(CartoonScriptRules.DeliveryOf("unknown"));
        Assert.Null(CartoonScriptRules.DeliveryOf(null));
    }

    [Fact]
    public void A_line_keeps_the_pace_it_was_said_at_in_the_video()
    {
        // 30 letters in 1.2 s is a rush; in 6 s it is drawn out; without a length only the mood is given.
        var words = new string('a', 30);
        Assert.Equal("angrily, raising their voice, very fast, in a rush, taking about 1.2 seconds",
            CartoonScriptRules.DeliveryFor(new CartoonLine(1, words, "angry", 1.2)));
        Assert.Equal("slowly, drawing the words out, taking about 6 seconds",
            CartoonScriptRules.DeliveryFor(new CartoonLine(1, words, null, 6)));
        Assert.Equal("taking about 2.3 seconds", CartoonScriptRules.DeliveryFor(new CartoonLine(1, words, null, 2.3)));
        Assert.Equal("sadly", CartoonScriptRules.DeliveryFor(new CartoonLine(1, words, "sad")));
    }

    [Fact]
    public void A_lines_length_is_kept_only_when_it_makes_sense()
    {
        var (lines, _) = CartoonScriptRules.ValidateSpeak(Speak(
            new CartoonLine(1, "one", null, 2.345),
            new CartoonLine(1, "two", null, double.NaN),
            new CartoonLine(1, "three", null, 0.05),
            new CartoonLine(1, "four", null, 900)));

        Assert.Equal([2.3, null, null, CartoonScriptRules.MaxSeconds], lines.Select(l => l.Seconds));
    }

    [Fact]
    public void A_rewrite_must_match_the_script_line_for_line()
    {
        Assert.Equal(["Naya line", "दूसरी"], CartoonScriptRules.ParseRewrite("""{"lines":["Naya line","दूसरी"]}""", 2));
        Assert.Equal(["a"], CartoonScriptRules.ParseRewrite("```json\n{\"lines\":[\"a\"]}\n```", 1));
        Assert.Null(CartoonScriptRules.ParseRewrite("""{"lines":["only one"]}""", 2));
        Assert.Null(CartoonScriptRules.ParseRewrite("""{"lines":["", "b"]}""", 2));
        Assert.Null(CartoonScriptRules.ParseRewrite("""{"lines":[1, 2]}""", 2));
        Assert.Null(CartoonScriptRules.ParseRewrite("not json", 1));
    }

    [Fact]
    public void Rewrite_input_is_cleaned_and_bounded()
    {
        var (lines, roles) = CartoonScriptRules.ValidateRewrite(new CartoonRewriteRequest(
            [new CartoonLine(1, "Hello <script>", null)], [new CartoonRole(1, "teacher"), new CartoonRole(2, "")]));
        Assert.Equal("Hello script", lines[0].Text);
        Assert.Equal("teacher", roles[1]);
        Assert.False(roles.ContainsKey(2));
        Assert.Throws<EditingException>(() => CartoonScriptRules.ValidateRewrite(new CartoonRewriteRequest([], null)));
    }
}
