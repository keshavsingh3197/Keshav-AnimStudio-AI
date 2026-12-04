using AnimStudio.Application.Recast;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Tests.Recast;

/// <summary>Captions without speaker labels: the names people call each other bring in a third voice and name the cast.</summary>
public sealed class RecastNamedSpeakerTests
{
    private static Script ScriptOf(params string[] lines)
    {
        var script = new Script { Id = "script-1", ProjectId = "p1" };
        var t = 0.0;
        script.Segments.Add(new ScriptSegment
        {
            Order = 0,
            SourceStart = TimeSpan.Zero,
            SourceEnd = TimeSpan.FromSeconds(lines.Length * 2),
            Lines = [.. lines.Select(text =>
            {
                var line = new ScriptLine
                {
                    SpeakerKey = string.Empty,
                    Text = text,
                    SourceStart = TimeSpan.FromSeconds(t),
                    SourceEnd = TimeSpan.FromSeconds(t + 1.6)
                };
                t += 2;
                return line;
            })]
        });
        return script;
    }

    private static string LabelOf(RecastDraft draft, string speaker) =>
        draft.Speakers.Single(s => s.Key == speaker).Label;

    [Fact]
    public void A_question_to_someone_new_brings_in_a_third_voice()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            "Did you fix the robot?",
            "Yes, last night.",
            "Okay. What do you think, Priya?",
            "I think it still needs oil.",
            "Okay, fine."), "Lab");

        Assert.Equal(RecastSpeakerSource.Guessed, draft.SpeakerSource);
        Assert.Equal(["S1", "S2", "S1", "S3", "S1"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal(3, draft.Speakers.Count);
        Assert.Equal("Priya", LabelOf(draft, "S3"));
        Assert.Contains(draft.Warnings, w => w.Contains("3 voices", StringComparison.Ordinal));
    }

    [Fact]
    public void A_known_name_hands_the_turn_back_to_that_person()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            "Ravi, did you lock the lab?",
            "No, I forgot.",
            "Okay. Priya, can you check?",
            "Yes, it is open.",
            "Okay. Ravi, why did you forget?",
            "Sorry, I was busy."), "Lab");

        // S1 asks Ravi (S2), then Priya (S3), then Ravi again: the same voice as before.
        Assert.Equal(["S1", "S2", "S1", "S3", "S1", "S2"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal("Ravi", LabelOf(draft, "S2"));
        Assert.Equal("Priya", LabelOf(draft, "S3"));
    }

    [Fact]
    public void Naming_the_person_being_answered_names_them_without_adding_a_voice()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            "Is the tea ready?",
            "Yes, almost.",
            "Okay. Can I have some?",
            "Of course, Ravi.",
            "Yes, thanks."), "Tea");

        Assert.Equal(2, draft.Speakers.Count);
        Assert.Equal(["S1", "S2", "S1", "S2", "S1"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal("Ravi", LabelOf(draft, "S1"));
    }

    [Theory]
    [InlineData("I live in Delhi, India.")]
    [InlineData("Well, that is that.")]
    [InlineData("Yes, Sir.")]
    [InlineData("We went to Goa, Mumbai and Pune.")]
    public void Places_and_fillers_are_not_taken_for_names(string line)
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf("Where are you from?", line, "Really?", "Yes, really."), "Talk");

        Assert.Equal(2, draft.Speakers.Count);
    }

    [Fact]
    public void Without_names_two_people_still_alternate()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            "Did you fix the robot?",
            "Yes, last night.",
            "Okay, are you sure?",
            "No, maybe not."), "Lab");

        Assert.Equal(["S1", "S2", "S1", "S2"], draft.Lines.Select(l => l.Speaker));
        Assert.Contains(draft.Warnings, w => w.Contains("two voices are guessed", StringComparison.Ordinal));
    }

    [Fact]
    public void Turn_markers_use_names_too()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            "Hello everyone.",
            ">> Hi. What's the plan, Amit?",
            ">> We go at nine.",
            ">> Fine by me."), "Plan");

        Assert.Equal(RecastSpeakerSource.Markers, draft.SpeakerSource);
        Assert.Equal(["S1", "S2", "S3", "S2"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal("Amit", LabelOf(draft, "S3"));
    }
}
