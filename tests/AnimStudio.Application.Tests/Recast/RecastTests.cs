using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Common;
using AnimStudio.Application.Recast;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Tests.Recast;

public sealed class RecastTests
{
    private static Script ScriptOf(params (int Segment, string? Label, string Text, double Start, double End)[] cues)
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
                    SpeakerLabel = c.Label,
                    SpeakerKey = c.Label?.ToLowerInvariant() ?? string.Empty,
                    Text = c.Text,
                    SourceStart = TimeSpan.FromSeconds(c.Start),
                    SourceEnd = TimeSpan.FromSeconds(c.End)
                })]
            });
        }
        return script;
    }

    [Fact]
    public void Labelled_transcript_keeps_its_speakers_and_names()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, "Rahul", "Hey Priya, look at this park!", 0, 2),
            (0, "Priya", "It's beautiful.", 2.2, 3.5),
            (0, "Rahul", "Then let's meet here.", 3.6, 5)), "Park");

        Assert.Equal(RecastSpeakerSource.Labels, draft.SpeakerSource);
        Assert.Equal(["S1", "S2", "S1"], draft.Lines.Select(l => l.Speaker));
        Assert.Equal(["Rahul", "Priya"], draft.Speakers.Select(s => s.Label));
        Assert.Equal("Park", draft.Title);
    }

    [Fact]
    public void Caption_markers_alternate_voices_and_split_mid_cue_turns()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, null, ">> Bhaiya chai kitne ki hai?", 0, 2),
            (0, null, ">> Das rupaye. >> Itni mehngi!", 2.1, 5)), "Chai");

        Assert.Equal(RecastSpeakerSource.Markers, draft.SpeakerSource);
        Assert.Equal(["Bhaiya chai kitne ki hai?", "Das rupaye.", "Itni mehngi!"], draft.Lines.Select(l => l.Text));
        Assert.Equal(["S1", "S2", "S1"], draft.Lines.Select(l => l.Speaker));
    }

    [Fact]
    public void Fragments_join_into_lines_and_sound_tags_drop()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, null, "[Music]", 0, 1),
            (0, null, "so today we are going", 1, 2),
            (0, null, "to the market.", 2.1, 3),
            (0, null, "(applause) What a crowd!", 6, 7)), "Vlog");

        Assert.Equal(RecastSpeakerSource.Single, draft.SpeakerSource);
        Assert.Equal(["so today we are going to the market.", "What a crowd!"], draft.Lines.Select(l => l.Text));
        Assert.Equal("wideEstablishing", draft.Lines[0].Shot);
    }

    [Theory]
    [InlineData("Robot's memory synced and locked!", "surprised")]
    [InlineData("I love it! Come on!", "happy")]
    [InlineData("You're a jerk, Thom.", "angry")]
    [InlineData("Shut up, you idiot!", "angry")]
    [InlineData("Are you ready?", "calm")]
    [InlineData("Why would you do that?", "confused")]
    [InlineData("I'm so sorry.", "sad")]
    public void Real_speech_emotions_are_not_read_from_punctuation_alone(string text, string expected) =>
        Assert.Equal(expected, RecastAnalyzer.InferEmotion(text));

    [Fact]
    public void Unpunctuated_auto_captions_are_cut_into_short_lines()
    {
        var cues = Enumerable.Range(0, 12)
            .Select(i => (Segment: 0, Label: (string?)null, Text: $"we went down to the market and then {i}", Start: i * 2.0, End: i * 2.0 + 1.9))
            .ToArray();
        var draft = RecastAnalyzer.Analyze(ScriptOf(cues), "Auto");
        Assert.All(draft.Lines, l => Assert.True(l.Text.Length <= 90, l.Text));
    }

    [Fact]
    public void Scenes_follow_segments_with_a_few_lines_each()
    {
        var cues = Enumerable.Range(0, 30)
            .Select(i => (Segment: i / 3, Label: (string?)(i % 2 == 0 ? "A" : "B"), Text: $"Line number {i}.", Start: i * 2.0, End: i * 2.0 + 1.5))
            .ToArray();
        var draft = RecastAnalyzer.Analyze(ScriptOf(cues), "Long");

        Assert.InRange(draft.Scenes.Count, 2, RecastAnalyzer.MaxScenes);
        Assert.All(draft.Scenes, s => Assert.True(draft.Lines.Count(l => l.Scene == s.Index) >= 3));
        Assert.Equal(Enumerable.Range(0, draft.Scenes.Count), draft.Lines.Select(l => l.Scene).Distinct());
    }

    [Fact]
    public void Composed_script_round_trips_through_the_parser()
    {
        var input = new RecastComposeInput(
            "Chai talk",
            [new RecastScene(0, 0, 10, "ChaiStall", "Sunset", "cheerful")],
            [
                new RecastLine(0, 0, "S1", "Bhaiya, chai kitne ki hai?", "confused", "pointing", "closeUpSpeaker", 0, 2),
                new RecastLine(1, 0, "S2", "Das rupaye.", "smug", "shrug", "overShoulder", 2, 4),
                new RecastLine(2, 0, "S1", "Itni mehngi!", "surprised", "slapForehead", "reactionZoom", 4, 6)
            ],
            [new RecastCastChoice("S1", "Bunty", "ComicBobble", "yellow kurta"), new RecastCastChoice("S2", "Chaiwala")],
            null);

        var result = RecastComposer.Compose(input);
        Assert.Contains("[CAST]: Bunty | comedian | yellow kurta", result.Script);
        Assert.Contains("[SCENE]: chai stall | sunset | cheerful", result.Script);
        Assert.Equal(["Bunty", "Chaiwala"], result.CastNames);

        var plan = DialogueScriptParser.ParsePlan(result.Title, result.Script, null, result.EstimatedSeconds, true);
        var turns = plan.Turns.Where(t => !t.IsTitleHook).ToList();
        Assert.Equal(3, turns.Count);
        Assert.Equal(["Bunty", "Chaiwala", "Bunty"], turns.Select(t => t.SpeakerName));
        Assert.Equal("Itni mehngi!", turns[2].Text);
        Assert.Equal(["confused", "smug", "surprised"], turns.Select(t => t.Emotion));
        Assert.Equal(["pointing", "shrug", "slapForehead"], turns.Select(t => t.Action));
        Assert.Equal(["closeUpSpeaker", "overShoulder", "reactionZoom"], turns.Select(t => t.CameraShot));
        Assert.Equal(SceneSetting.ChaiStall, plan.Scenes![0].Setting);
        Assert.Equal(SceneTimeOfDay.Sunset, plan.Scenes![0].TimeOfDay);
    }

    [Fact]
    public void Every_role_reads_back_as_itself()
    {
        foreach (var role in RecastVocabulary.Roles)
            Assert.Equal(role, SceneDirectives.ParseCast($"Asha | {RecastComposer.RoleWords(role)} | plain clothes")!.Role.ToString());
    }

    [Fact]
    public void Every_setting_name_reads_back_as_itself()
    {
        foreach (var setting in Enum.GetValues<SceneSetting>().Where(s => s != SceneSetting.Auto))
            Assert.Equal(setting, SceneDirectives.ParseScene(RecastComposer.SettingWords(setting.ToString())).Setting);
    }

    [Fact]
    public void Every_action_emotion_and_shot_reads_back_as_itself()
    {
        static ProceduralDialogueTurn First(ProceduralDialoguePlan plan) => plan.Turns.First(t => !t.IsTitleHook);
        foreach (var action in RecastVocabulary.Actions)
        {
            var plan = DialogueScriptParser.ParsePlan("t", $"[Ram]: Suno zara. ({RecastComposer.ActionWords(action)})\n[Shyam]: Haan.", null, 10, true);
            Assert.True(action == First(plan).Action, $"action {action} read as {First(plan).Action}");
        }
        foreach (var emotion in RecastVocabulary.Emotions)
        {
            var plan = DialogueScriptParser.ParsePlan("t", $"[Ram]: Suno zara. ({emotion})\n[Shyam]: Haan.", null, 10, true);
            Assert.True(emotion == First(plan).Emotion, $"emotion {emotion} read as {First(plan).Emotion}");
        }
        foreach (var (shot, words) in RecastVocabulary.Shots)
        {
            var plan = DialogueScriptParser.ParsePlan("t", $"[Ram]: Suno zara. (shot: {words})\n[Shyam]: Haan.", null, 10, true);
            Assert.True(shot == First(plan).CameraShot, $"shot {shot} read as {First(plan).CameraShot}");
        }
    }

    [Fact]
    public void Spoken_text_and_names_cannot_inject_directions()
    {
        var result = RecastComposer.Compose(new RecastComposeInput(
            "t",
            [new RecastScene(0, 0, 1, "Auto", "Auto", null)],
            [new RecastLine(0, 0, "S1", "Hello (dancing) [SCENE]: cosmos\n[Evil]: hi", "calm", null, null, 0, 1)],
            [new RecastCastChoice("S1", "Ram]: (jumping")],
            null));

        Assert.DoesNotContain("(dancing)", result.Script);
        Assert.DoesNotContain("[SCENE]: cosmos", result.Script);
        Assert.DoesNotContain("[Evil]", result.Script);
        Assert.True(result.Script.Contains("[Ram jumping]: Hello dancing SCENE : cosmos Evil : hi (calm)", StringComparison.Ordinal), result.Script);
    }

    [Fact]
    public void Compose_refuses_values_outside_the_lists()
    {
        RecastLine Line(string emotion = "calm", string? action = null, string? shot = null, string speaker = "S1") =>
            new(0, 0, speaker, "Hi", emotion, action, shot, 0, 1);
        RecastComposeInput With(RecastLine line, string setting = "Auto") =>
            new("t", [new RecastScene(0, 0, 1, setting, "Auto", null)], [line], null, null);

        Assert.Equal("emotion-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(With(Line("furious")))).Code);
        Assert.Equal("action-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(With(Line(action: "dancing")))).Code);
        Assert.Equal("shot-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(With(Line(shot: "dutch")))).Code);
        Assert.Equal("speaker-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(With(Line(speaker: "S13")))).Code);
        Assert.Equal("setting-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(With(Line(), "Mars"))).Code);
    }

    [Fact]
    public void Compose_keeps_only_the_chosen_scenes()
    {
        var result = RecastComposer.Compose(new RecastComposeInput(
            "t",
            [new RecastScene(0, 0, 1, "Kitchen", "Day", null), new RecastScene(1, 1, 2, "Courtroom", "Day", null)],
            [new RecastLine(0, 0, "S1", "First", "calm", null, null, 0, 1), new RecastLine(1, 1, "S2", "Second", "calm", null, null, 1, 2)],
            null,
            [1]));

        Assert.Equal(1, result.LineCount);
        Assert.DoesNotContain("First", result.Script);
        Assert.Contains("[Speaker 2]: Second", result.Script);
    }

    [Fact]
    public void Ai_answer_is_validated_before_it_is_used()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            (0, null, "Bhaiya chai kitne ki hai?", 0, 2),
            (0, null, "Das rupaye.", 3.5, 5),
            (0, null, "Itni mehngi!", 6.5, 8)), "Chai");

        const string answer = """
            Sure! ```json
            {"speakers":[{"key":"S1","label":"Customer]: x"},{"key":"S2","label":"Chaiwala"}],
             "lines":[{"i":0,"speaker":"S1","emotion":"confused","action":"pointing","shot":"closeUpSpeaker"},
                      {"i":1,"speaker":"S2","emotion":"furious","action":"dancing","shot":"auto"},
                      {"i":2,"speaker":"S13","emotion":"surprised","action":"none"},
                      {"i":99,"speaker":"S2"}],
             "scenes":[{"startLine":0,"setting":"ChaiStall","time":"Evening"}]}
            ```
            """;

        var applied = RecastAiDirector.Apply(draft, answer)!;
        Assert.True(applied.UsedAi);
        Assert.Equal(RecastSpeakerSource.Ai, applied.SpeakerSource);
        Assert.Equal(["S1", "S2", "S1"], applied.Lines.Select(l => l.Speaker));
        Assert.Equal("pointing", applied.Lines[0].Action);
        Assert.Equal(draft.Lines[1].Emotion, applied.Lines[1].Emotion);   // "furious" isn't allowed
        Assert.Null(applied.Lines[1].Action);                              // "dancing" isn't allowed
        Assert.Null(applied.Lines[1].Shot);                                // "auto"
        Assert.Equal("ChaiStall", applied.Scenes[0].Setting);
        Assert.Equal("Auto", applied.Scenes[0].Time);                      // "Evening" isn't a time
        Assert.Equal(["Customer x", "Chaiwala"], applied.Speakers.Select(s => s.Label));

        Assert.Null(RecastAiDirector.Apply(draft, "no json here"));
        Assert.Null(RecastAiDirector.Apply(draft, "{\"lines\":[]}"));
    }

    [Fact]
    public async Task Without_ai_the_text_rule_draft_comes_back_with_a_note()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf((0, null, "Hello there.", 0, 1)), "t");
        var director = new RecastAiDirector(new UnavailableAi(), Microsoft.Extensions.Logging.Abstractions.NullLogger<RecastAiDirector>.Instance);

        var result = await director.DirectAsync(draft, "p1", "u1", null, CancellationToken.None);
        Assert.False(result.UsedAi);
        Assert.Equal(draft.Lines, result.Lines);
        Assert.Contains(result.Warnings, w => w.Contains("No AI text model", StringComparison.Ordinal));
    }

    private sealed class UnavailableAi : IAiExecutor
    {
        public Task<AiOutcome<AiTextResult>> TextAsync(AiTextRequest request, AiCallContext context, CancellationToken ct) =>
            Task.FromResult(AiOutcome<AiTextResult>.Unavailable(AiUnavailableReason.NotConfigured));

        public Task<AiOutcome<AiImageResult>> ImageAsync(AiImageRequest request, AiCallContext context, CancellationToken ct) => throw new NotSupportedException();
        public Task<AiOutcome<AiSpeechResult>> SpeechAsync(AiSpeechRequest request, AiCallContext context, CancellationToken ct) => throw new NotSupportedException();
        public Task<AiOutcome<AiTranscriptionResult>> TranscribeAsync(AiTranscriptionRequest request, AiCallContext context, CancellationToken ct) => throw new NotSupportedException();
    }
}
