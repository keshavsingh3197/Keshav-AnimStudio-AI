using AnimStudio.Application.StoryAgent;

namespace AnimStudio.Application.Tests;

public sealed class OwnVideoScriptTimingTests
{
    private const string Header =
        "[TITLE]: Test\n[STYLE]: 3D\n[FORMAT]: Wide\n[MUSIC]: epic\n[CAST]: Raj | youth | red shirt | voice=man\n";

    [Fact]
    public void NormalizeWindow_swaps_a_reversed_window_and_keeps_it_inside_the_scene()
    {
        var cursor = 0.0;
        var line = OwnVideoScriptRules.NormalizeWindow("[Raj]: (happy, at=9.0-3.0) hello", 8.0, ref cursor);

        Assert.Equal("[Raj]: (happy, at=3.0-8.0) hello", line);
        Assert.Equal(8.0, cursor);
    }

    [Fact]
    public void NormalizeWindow_never_lets_a_line_start_before_the_previous_one_ends()
    {
        var cursor = 0.0;
        _ = OwnVideoScriptRules.NormalizeWindow("[Raj]: (at=0.0-5.0) one", 20.0, ref cursor);
        var second = OwnVideoScriptRules.NormalizeWindow("[Raj]: (at=4.0-9.0) two", 20.0, ref cursor);

        Assert.Equal("[Raj]: (at=5.0-9.0) two", second);
    }

    [Fact]
    public void NormalizeWindow_gives_a_collapsed_window_a_minimum_length()
    {
        var cursor = 0.0;
        var line = OwnVideoScriptRules.NormalizeWindow("[Raj]: (at=2.0-2.0) hmm", 20.0, ref cursor);

        Assert.Equal("[Raj]: (at=2.0-2.4) hmm", line);
    }

    [Fact]
    public void NormalizeWindow_leaves_a_line_without_a_window_alone()
    {
        var cursor = 1.5;
        var line = OwnVideoScriptRules.NormalizeWindow("[Raj]: (happy) hello", 20.0, ref cursor);

        Assert.Equal("[Raj]: (happy) hello", line);
        Assert.Equal(1.5, cursor);
    }

    [Fact]
    public void CleanReply_resets_the_timing_cursor_at_each_scene()
    {
        var reply = Header +
            "[SCENE]: road | day | convoy | length=10\n" +
            "[Raj]: (happy, at=0.0-9.0) first\n" +
            "[SCENE]: house | night | home | length=10\n" +
            "[Raj]: (happy, at=0.5-3.0) second\n";

        var script = OwnVideoScriptRules.CleanReply(reply);

        Assert.NotNull(script);
        Assert.Contains("at=0.0-9.0", script);
        Assert.Contains("at=0.5-3.0", script);
    }

    [Fact]
    public void CleanReply_clamps_a_window_that_runs_past_the_scene_length()
    {
        var reply = Header +
            "[SCENE]: road | day | convoy | length=10\n" +
            "[Raj]: (happy, at=2.0-14.0) too long\n";

        var script = OwnVideoScriptRules.CleanReply(reply);

        Assert.NotNull(script);
        Assert.Contains("at=2.0-10.0", script);
    }

    [Fact]
    public void Prompt_asks_for_every_second_and_the_known_video_length()
    {
        var prompt = OwnVideoScriptRules.Prompt("3d", "guide text", 603);

        Assert.Contains("SECOND-BY-SECOND", prompt);
        Assert.Contains("603 seconds (10:03)", prompt);
        Assert.Contains("guide text", prompt);
    }

    [Fact]
    public void SceneSeconds_adds_up_every_scene_length()
    {
        var script = Header +
            "[SCENE]: a | day | x | length=30\n[Raj]: (at=0.0-3.0) one\n" +
            "[SCENE]: b | night | y | length=45.5\n[Raj]: (at=0.0-3.0) two\n";

        Assert.Equal(75.5, OwnVideoScriptRules.SceneSeconds(script));
        Assert.True(OwnVideoScriptRules.IsCovered(script, 78));
        Assert.False(OwnVideoScriptRules.IsCovered(script, 120));
    }

    [Fact]
    public void MergeContinuation_appends_scenes_and_only_new_cast_without_repeating_the_header()
    {
        var first = Header + "[SCENE]: a | day | x | length=30\n[Raj]: (at=0.0-3.0) one";
        var more = "[TITLE]: Again\n[CAST]: Raj | youth | red shirt | voice=man\n[CAST]: Mira | youth | blue sari | voice=woman\n" +
                   "[SCENE]: b | night | y | length=40\n[Mira]: (at=0.0-3.0) two";

        var merged = OwnVideoScriptRules.MergeContinuation(first, more);

        Assert.Equal(1, merged.Split('\n').Count(l => l.StartsWith("[TITLE]", StringComparison.Ordinal)));
        Assert.Equal(1, merged.Split('\n').Count(l => l.StartsWith("[CAST]: Raj", StringComparison.Ordinal)));
        Assert.Contains("[CAST]: Mira", merged);
        Assert.True(merged.IndexOf("[CAST]: Mira", StringComparison.Ordinal) < merged.IndexOf("[SCENE]: a", StringComparison.Ordinal));
        Assert.Equal(70.0, OwnVideoScriptRules.SceneSeconds(merged));
    }

    [Fact]
    public void MergeContinuation_ignores_a_reply_with_no_scene()
    {
        var first = Header + "[SCENE]: a | day | x | length=30\n[Raj]: (at=0.0-3.0) one";

        Assert.Equal(first, OwnVideoScriptRules.MergeContinuation(first, "[Raj]: (at=0.0-3.0) stray"));
    }

    [Fact]
    public void ContinuationPrompt_names_the_uncovered_seconds_and_carries_the_cast()
    {
        var first = Header + "[SCENE]: a | day | x | length=30\n[Raj]: (at=0.0-3.0) one";

        var prompt = OwnVideoScriptRules.ContinuationPrompt("3d", "guide text", first, 30, 90);

        Assert.Contains("from second 30 to second 90", prompt);
        Assert.Contains("[CAST]: Raj", prompt);
        Assert.Contains("Do NOT write [TITLE]", prompt);
    }

    [Fact]
    public void CleanReply_keeps_a_line_of_only_sound_tags_with_a_pop_up_word()
    {
        var reply = Header +
            "[SCENE]: road | day | convoy | length=10\n" +
            "[gunshot: BANG!] [glass: SMASH!]\n" +
            "[Raj]: (angry, at=0.0-3.0) hello";

        var script = OwnVideoScriptRules.CleanReply(reply);

        Assert.NotNull(script);
        Assert.Contains("[gunshot: BANG!] [glass: SMASH!]", script);
    }

    [Fact]
    public void CleanReply_still_drops_prose_and_media_lines()
    {
        var reply = Header +
            "Here is your script!\n" +
            "[SCENE]: road | day | convoy | length=10\n" +
            "[MEDIA]: take | s1-l0 | audio/webm | AAAA\n" +
            "[Raj]: (angry, at=0.0-3.0) hello";

        var script = OwnVideoScriptRules.CleanReply(reply);

        Assert.NotNull(script);
        Assert.DoesNotContain("Here is your script", script);
        Assert.DoesNotContain("[MEDIA]", script);
    }
}
