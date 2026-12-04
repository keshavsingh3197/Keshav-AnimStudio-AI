using AnimStudio.Application.Recast;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Tests.Recast;

public sealed class RecastSpeakerGuessTests
{
    private static Script ScriptOf(params (int Segment, string Text, double Start, double End)[] cues)
    {
        var script = new Script { Id = "script-1", ProjectId = "p1" };
        foreach (var group in cues.GroupBy(c => c.Segment).OrderBy(g => g.Key))
        {
            script.Segments.Add(new ScriptSegment
            {
                Order = group.Key,
                SourceStart = TimeSpan.FromSeconds(group.Min(c => c.Start)),
                SourceEnd = TimeSpan.FromSeconds(group.Max(c => c.End)),
                Lines = [.. group.Select(c => new ScriptLine
                {
                    SpeakerKey = string.Empty,
                    Text = c.Text,
                    SourceStart = TimeSpan.FromSeconds(c.Start),
                    SourceEnd = TimeSpan.FromSeconds(c.End)
                })]
            });
        }
        return script;
    }

    [Fact]
    public void Unmarked_questions_and_replies_become_two_voices()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "Did you fix the robot?", 0, 2),
            (0, "Yes, last night.", 2.2, 3.4),
            (0, "It still makes that noise.", 3.5, 5),
            (0, "Okay, are you sure?", 5.1, 6),
            (0, "No, maybe not.", 6.2, 7.5)), "Lab");

        Assert.Equal(RecastSpeakerSource.Guessed, draft.SpeakerSource);
        Assert.Equal(["S1", "S2", "S2", "S1", "S2"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal(2, draft.Speakers.Count);
        Assert.Contains(draft.Warnings, w => w.Contains("guessed from questions and replies", StringComparison.Ordinal));
    }

    [Fact]
    public void Hindi_reply_words_count_as_replies()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "Chai kitne ki hai?", 0, 2),
            (0, "Das rupaye.", 2.2, 3),
            (0, "Itni mehngi.", 3.2, 4),
            (0, "Haan bhai, sab mehnga hai.", 5, 6.5)), "Chai");

        Assert.Equal(RecastSpeakerSource.Guessed, draft.SpeakerSource);
        Assert.Equal(["S1", "S2", "S2", "S1"], draft.Lines.Select(l => l.Speaker));
    }

    [Fact]
    public void A_monologue_stays_one_voice()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "Welcome back to the channel.", 0, 2),
            (0, "Today we are cooking dal.", 2.2, 4),
            (0, "First, wash the lentils.", 4.2, 6),
            (0, "Now, why soak them?", 6.2, 8),
            (0, "Because they cook faster.", 8.1, 10)), "Dal");

        // One rhetorical question is not a conversation.
        Assert.Equal(RecastSpeakerSource.Single, draft.SpeakerSource);
        Assert.All(draft.Lines, l => Assert.Equal("S1", l.Speaker));
    }

    [Fact]
    public void A_reply_word_inside_a_sentence_does_not_change_the_voice()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "I said", 0, 1),
            (0, "no to him and", 1.1, 2),
            (0, "okayed the rest.", 2.1, 3)), "Talk");

        Assert.Equal(RecastSpeakerSource.Single, draft.SpeakerSource);
        Assert.Single(draft.Lines);
    }

    [Fact]
    public void A_new_segment_alone_does_not_flip_the_voice()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "Where is the key?", 0, 2),
            (1, "The market opens at nine.", 30, 32),
            (1, "Yes, I know.", 32.2, 33),
            (1, "Then hurry.", 33.2, 34)), "Key");

        Assert.Equal(RecastSpeakerSource.Single, draft.SpeakerSource);
    }

    [Fact]
    public void Labelled_and_marked_captions_are_not_guessed()
    {
        var marked = RecastAnalyzer.Analyze(ScriptOf(
            (0, ">> Did you eat?", 0, 2),
            (0, ">> Yes.", 2.1, 3),
            (0, "Are you sure?", 3.1, 4)), "Food");
        Assert.Equal(RecastSpeakerSource.Markers, marked.SpeakerSource);
    }

    [Theory]
    [InlineData("What the [ __ ] is that?", "What the is that?")]
    [InlineData("What the [ __ ] is that?", "What the is that?")]
    [InlineData("That is f*** amazing", "That is amazing")]
    [InlineData("oh s**t, the door", "oh, the door")]
    [InlineData("you #$%& liar", "you liar")]
    [InlineData("go *bleep* yourself", "go yourself")]
    [InlineData("[bleep] off", "off")]
    [InlineData("a __ word", "a word")]
    public void Bleeped_words_are_dropped_whole(string text, string expected) =>
        Assert.Equal(expected, RecastAnalyzer.StripSounds(text));

    [Theory]
    [InlineData("I love C# and F#", "I love C# and F#")]
    [InlineData("What!!! No way!", "What!!! No way!")]
    [InlineData("Rated 5*", "Rated 5*")]
    [InlineData("Email me at home", "Email me at home")]
    public void Ordinary_symbols_are_kept(string text, string expected) =>
        Assert.Equal(expected, RecastAnalyzer.StripSounds(text));

    [Fact]
    public void Bleeps_never_reach_the_draft_lines()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "What the [ __ ] was that", 0, 2),
            (0, "noise in the lab", 2.1, 3)), "Bleep");

        Assert.Equal("What the was that noise in the lab", draft.Lines.Single().Text);
    }
}
