using System.Text;
using AnimStudio.Application.Recast;
using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class BigCastTests
{
    private static readonly string[] Names =
        ["Rudra", "Kaalsen", "Guddu", "Baba", "Meera", "Arjun", "Kavya", "Bhola", "Sitara", "Veer", "Tara", "Mohan", "Extra"];

    /// <summary>A script where each of the first <paramref name="speakers"/> names says one line, in order.</summary>
    private static string ScriptWith(int speakers)
    {
        var sb = new StringBuilder();
        for (var i = 0; i < speakers; i++)
            sb.Append('[').Append(Names[i]).Append("]: (calm) Main ").Append(Names[i]).Append(" hoon, aur aaj main bhi is kahani mein hoon.\n");
        return sb.ToString();
    }

    [Fact]
    public void Limits_are_two_main_characters_and_ten_supporting()
    {
        Assert.Equal(10, DialogueScriptParser.MaxSupportingCast);
        Assert.Equal(12, DialogueScriptParser.MaxCast);
        Assert.Equal(12, RecastVocabulary.MaxSpeakers);
    }

    [Fact]
    public void Twelve_speakers_all_get_their_own_body()
    {
        var plan = DialogueScriptParser.ParsePlan("Big cast", ScriptWith(12), null, 90, enableDialogue: true);

        Assert.Equal("Rudra", plan.LeftCharacter!.Name);
        Assert.Equal("Kaalsen", plan.RightCharacter!.Name);
        Assert.Equal(Names[2..12], plan.Supporting.Select(s => s.Name));
    }

    [Fact]
    public void A_thirteenth_speaker_still_speaks_but_has_no_body_of_its_own()
    {
        var plan = DialogueScriptParser.ParsePlan("Too big", ScriptWith(13), null, 90, enableDialogue: true);

        Assert.Equal(10, plan.Supporting.Count);
        Assert.DoesNotContain(plan.Supporting, s => s.Name == "Extra");
        Assert.Contains(plan.Turns, t => t.SpeakerName == "Extra");
    }

    [Fact]
    public void Cast_lines_are_read_for_the_whole_cast()
    {
        var sb = new StringBuilder();
        for (var i = 0; i < 12; i++) sb.Append("[CAST]: ").Append(Names[i]).Append(" | warrior | saffron\n");
        sb.Append("[Rudra]: (calm) Sab taiyaar hain? Aaj poora gaon saath khada hai.\n");
        sb.Append("[Kaalsen]: (angry) Dekhta hoon kitni der tikte ho tum sab mere saamne.\n");

        var plan = DialogueScriptParser.ParsePlan("Cast", sb.ToString(), null, 30, enableDialogue: true);

        // Everyone named in [CAST] is on stage, even the ones who never speak.
        Assert.Equal(10, plan.Supporting.Count);
        Assert.Equal("Mohan", plan.Supporting[^1].Name);
        Assert.All(plan.Supporting, s => Assert.Equal(CharacterVisualRole.Warrior, s.Role));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void Small_casts_keep_their_old_places(bool landscape)
    {
        Assert.Equal([new CastSlot(0.5f, 0)], CastLayout.Slots(1, landscape));
        Assert.Equal(landscape ? [0.42f, 0.58f] : [0.5f, 0.12f], CastLayout.Slots(2, landscape).Select(s => s.X));
        Assert.Equal(landscape ? [0.5f, 0.38f, 0.62f] : [0.5f, 0.11f, 0.89f], CastLayout.Slots(3, landscape).Select(s => s.X));
        Assert.Empty(CastLayout.Slots(0, landscape));
    }

    [Theory]
    [InlineData(4, true)]
    [InlineData(5, false)]
    [InlineData(7, true)]
    [InlineData(10, false)]
    [InlineData(10, true)]
    public void Big_casts_fill_two_rows_inside_the_frame_without_sharing_a_spot(int count, bool landscape)
    {
        var slots = CastLayout.Slots(count, landscape);

        Assert.Equal(count, slots.Count);
        Assert.Equal(Math.Min(count, CastLayout.RowSize), slots.Count(s => s.Row == 0));
        Assert.Equal(Math.Max(0, count - CastLayout.RowSize), slots.Count(s => s.Row == 1));
        Assert.All(slots, s => Assert.InRange(s.X, 0.05f, 0.95f));
        Assert.Equal(count, slots.Distinct().Count());
        // The first-listed character stands nearest the middle of the near row.
        var near = slots.Where(s => s.Row == 0).ToList();
        Assert.Equal(near.Min(s => Math.Abs(s.X - 0.5f)), Math.Abs(slots[0].X - 0.5f));
    }

    [Fact]
    public void Far_row_stands_in_the_gaps_of_the_near_row()
    {
        var slots = CastLayout.Slots(10, landscape: true);
        var near = slots.Where(s => s.Row == 0).Select(s => s.X).ToList();
        foreach (var far in slots.Where(s => s.Row == 1))
            Assert.True(near.Min(x => Math.Abs(x - far.X)) > 0.03f, $"far x {far.X} sits right behind a near-row character");
    }

    [Fact]
    public void Layout_never_returns_more_than_the_parser_keeps()
    {
        Assert.Equal(DialogueScriptParser.MaxSupportingCast, CastLayout.Slots(40, landscape: true).Count);
    }

    [Fact]
    public void Cpu_rasterizer_draws_a_twelve_character_frame()
    {
        var plan = DialogueScriptParser.ParsePlan("Big cast", ScriptWith(12), null, 40, enableDialogue: true);
        var palette = ProceduralEventPalette.Resolve("DailyKatha", ProceduralSceneTheme.Auto);
        var withTwelve = new ProceduralSceneRasterizer(180, 320, ProceduralSceneTheme.VedicTempleSunrise3D, 7, palette, plan);
        var small = DialogueScriptParser.ParsePlan("Small cast", ScriptWith(5), null, 40, enableDialogue: true);
        var withFive = new ProceduralSceneRasterizer(180, 320, ProceduralSceneTheme.VedicTempleSunrise3D, 7, palette, small);

        var big = withTwelve.RenderFrame(2.0, 40).ToArray();
        Assert.Equal(180 * 320 * 4, big.Length);
        // The extra characters are really painted: the frame differs from the same scene with five.
        Assert.NotEqual(withFive.RenderFrame(2.0, 40).ToArray(), big);
    }

    [Fact]
    public void Recast_warns_only_past_the_new_limit()
    {
        RecastComposeResult Compose(int voices) => RecastComposer.Compose(new RecastComposeInput(
            "Crowd",
            [new RecastScene(0, 0, 60, "Village", "Day", null)],
            [.. Enumerable.Range(0, voices).Select(i => new RecastLine(i, 0, $"S{i + 1}", $"Line number {i + 1} from this voice.", "calm", null, null, i * 3, i * 3 + 2))],
            [.. Enumerable.Range(0, voices).Select(i => new RecastCastChoice($"S{i + 1}", Names[i]))],
            null));

        Assert.DoesNotContain(Compose(12).Warnings, w => w.Contains("share bodies"));
        Assert.Equal(12, Compose(12).CastNames.Count);
    }
}
