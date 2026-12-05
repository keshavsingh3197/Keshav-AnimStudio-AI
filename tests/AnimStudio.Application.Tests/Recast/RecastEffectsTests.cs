using AnimStudio.Application.Common;
using AnimStudio.Application.Recast;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Scripts;

namespace AnimStudio.Application.Tests.Recast;

public sealed class RecastEffectsTests
{
    private static Script ScriptOf(params (string? Label, string Text, double Start, double End)[] cues)
    {
        var script = new Script { Id = "script-1", ProjectId = "p1" };
        script.Segments.Add(new ScriptSegment
        {
            Order = 0,
            SourceStart = TimeSpan.FromSeconds(cues.Min(c => c.Start)),
            SourceEnd = TimeSpan.FromSeconds(cues.Max(c => c.End)),
            Lines = [.. cues.Select(c => new ScriptLine
            {
                SpeakerLabel = c.Label,
                SpeakerKey = c.Label?.ToLowerInvariant() ?? string.Empty,
                Text = c.Text,
                SourceStart = TimeSpan.FromSeconds(c.Start),
                SourceEnd = TimeSpan.FromSeconds(c.End)
            })]
        });
        return script;
    }

    [Fact]
    public void Caption_sound_tags_become_effects_and_sound_cues()
    {
        Assert.Equal("[rain,lightning] thunder", Unpack(RecastSounds.Read("[thunderstorm] Get inside!")));
        Assert.Equal("[smoke] explosion", Unpack(RecastSounds.Read("(EXPLOSION) What was that?")));
        Assert.Equal("[embers,smoke] -", Unpack(RecastSounds.Read("[fire crackling]")));
        Assert.Equal("[] impact", Unpack(RecastSounds.Read("[glass breaking] Oh no")));
        Assert.Equal("[rain] -", Unpack(RecastSounds.Read("[बारिश] चलो अंदर")));
        Assert.Equal("[] -", Unpack(RecastSounds.Read("[Music] [Applause] hello")));
        Assert.Equal("[] -", Unpack(RecastSounds.Read("No tags here, just rain talk.")));
        // Whole words only: "brainstorm" is not a storm.
        Assert.Equal("[] -", Unpack(RecastSounds.Read("[brainstorming]")));
    }

    private static string Unpack((IReadOnlyList<string> Effects, string? Sfx) r) => $"[{string.Join(",", r.Effects)}] {r.Sfx ?? "-"}";

    [Fact]
    public void Analyzer_puts_tag_sounds_on_the_line_and_effects_on_its_scene()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            ("Rahul", "[thunder] Did you hear that?", 0, 2),
            ("Priya", "It's only the storm. Stay calm.", 2.2, 4),
            ("Rahul", "[explosion] That was no storm!", 4.2, 6)), "Night");

        Assert.Equal(["thunder", null, "explosion"], draft.Lines.Select(l => l.Sfx));
        Assert.DoesNotContain(draft.Lines, l => l.Text.Contains("thunder") || l.Text.Contains('['));
        var scene = Assert.Single(draft.Scenes);
        Assert.Equal(["lightning", "smoke"], scene.Effects);
    }

    [Fact]
    public void A_cue_that_is_only_a_sound_tag_passes_its_sound_to_the_next_line()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            ("Rahul", "We should leave now.", 0, 2),
            (null, "[heavy rain] [thunder]", 2.1, 3),
            ("Priya", "Too late, the road is gone.", 3.2, 5)), "Storm");

        Assert.Equal(2, draft.Lines.Count);
        Assert.Null(draft.Lines[0].Sfx);
        Assert.Equal("thunder", draft.Lines[1].Sfx);
        Assert.Equal(["rain", "lightning"], draft.Scenes.Single().Effects);
    }

    [Fact]
    public void Captions_without_sound_tags_leave_effects_and_sounds_empty()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            ("Rahul", "Hey Priya, look at this park!", 0, 2),
            ("Priya", "[Music] It's beautiful.", 2.2, 3.5)), "Park");

        Assert.All(draft.Lines, l => Assert.Null(l.Sfx));
        Assert.All(draft.Scenes, s => Assert.Null(s.Effects));
    }

    [Fact]
    public void Ai_answer_adds_checked_effects_and_sounds_and_keeps_caption_ones()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(
            ("Rahul", "[thunder] Did you hear that?", 0, 2),
            ("Priya", "Yes, run to the temple.", 2.2, 4),
            ("Rahul", "The river is rising fast!", 4.2, 6)), "Night");

        var answer = """
            {"lines":[
              {"i":0,"speaker":"S1","emotion":"scared","sfx":"gasp"},
              {"i":1,"speaker":"S2","emotion":"calm","sfx":"lasers"},
              {"i":2,"speaker":"S1","emotion":"scared","sfx":"water"}],
             "scenes":[
              {"startLine":0,"setting":"Village","time":"Night","effects":["rain","glitter"]},
              {"startLine":2,"setting":"RiverGhat","time":"Night","effects":["flood","rain","fog","snow","dust"]}]}
            """;
        var directed = RecastAiDirector.Apply(draft, answer)!;

        // The caption's thunder wins over the model's gasp; an unknown sound is dropped.
        Assert.Equal(["thunder", null, "water"], directed.Lines.Select(l => l.Sfx));
        Assert.Equal(2, directed.Scenes.Count);
        Assert.Equal(["lightning", "rain"], directed.Scenes[0].Effects);
        Assert.Equal(["flood", "rain", "fog", "snow"], directed.Scenes[1].Effects);
    }

    [Fact]
    public void Prompt_asks_for_sounds_and_scene_effects_from_the_lists()
    {
        var draft = RecastAnalyzer.Analyze(ScriptOf(("Rahul", "Hello there.", 0, 2), ("Priya", "Hi!", 2.2, 3)), "Hi");
        var prompt = RecastAiDirector.BuildPrompt(draft);

        Assert.Contains("sfx: a sound the line clearly calls for, one of thunder, explosion, impact", prompt);
        Assert.Contains("rain, lightning, dust, smoke, embers, flood, snow, fog", prompt);
        Assert.Contains("\"effects\":[]", prompt);
    }

    private static RecastComposeInput Input(IReadOnlyList<string>? effects, string? sfx) => new(
        "Storm",
        [new RecastScene(0, 0, 6, "Temple", "Night", "tense", effects)],
        [new RecastLine(0, 0, "S1", "Did you hear that?", "scared", null, null, 0, 2, sfx)],
        [new RecastCastChoice("S1", "Rudra", "Warrior")],
        null);

    [Fact]
    public void Composer_writes_fx_on_the_scene_and_sfx_on_the_line_that_the_parser_reads()
    {
        var result = RecastComposer.Compose(Input(["rain", "lightning"], "thunder"));

        Assert.Contains("[SCENE]: temple | night | tense | FX: rain, lightning", result.Script);
        Assert.Contains("[Rudra]: Did you hear that? (scared, sfx: thunder)", result.Script);

        var plan = DialogueScriptParser.ParsePlan(result.Title, result.Script, null, 12, enableDialogue: true);
        Assert.Equal([SceneEffect.Rain, SceneEffect.Lightning], plan.Scenes!.Single().Effects);
        Assert.Equal("thunder", plan.Turns.Single(t => !t.IsTitleHook).SfxCue);
    }

    [Fact]
    public void Composer_refuses_effects_and_sounds_off_the_lists()
    {
        Assert.Equal("effect-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(Input(["glitter"], null))).Code);
        Assert.Equal("too-many-effects", Assert.Throws<EditingException>(() =>
            RecastComposer.Compose(Input(["rain", "dust", "smoke", "fog", "snow"], null))).Code);
        Assert.Equal("sfx-invalid", Assert.Throws<EditingException>(() => RecastComposer.Compose(Input(null, "lasers"))).Code);
    }

    [Fact]
    public void Composer_keeps_scenes_without_effects_as_before()
    {
        var result = RecastComposer.Compose(Input(null, null));
        Assert.Contains("[SCENE]: temple | night | tense\n", result.Script);
        Assert.DoesNotContain("FX:", result.Script);
        Assert.DoesNotContain("sfx", result.Script);
    }
}
