using AnimStudio.Api.Controllers;
using AnimStudio.Application.StoryAgent;

namespace AnimStudio.Application.Tests.StoryAgent;

public sealed class OwnVideoScriptRulesTests
{
    private const string Mine = "UCaaaaaaaaaaaaaaaaaaaaaa";
    private const string Second = "UCbbbbbbbbbbbbbbbbbbbbbb";
    private const string Theirs = "UCzzzzzzzzzzzzzzzzzzzzzz";

    [Fact]
    public void A_video_on_a_connected_channel_is_own()
    {
        Assert.True(OwnVideoScriptRules.IsOwnVideo(Mine, [Mine]));
        Assert.True(OwnVideoScriptRules.IsOwnVideo(Second, [Mine, Second]));
    }

    [Theory]
    [InlineData(Theirs)]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("ucaaaaaaaaaaaaaaaaaaaaaa")] // case matters: channel ids are compared exactly
    [InlineData("UCaaaaaaaaaaaaaaaaaaaaaa ")]
    [InlineData("not-a-channel")]
    public void Anything_else_is_refused(string? videoChannel)
    {
        Assert.False(OwnVideoScriptRules.IsOwnVideo(videoChannel, [Mine, Second]));
    }

    [Fact]
    public void No_connected_channels_means_no_video_is_own()
    {
        Assert.False(OwnVideoScriptRules.IsOwnVideo(Mine, []));
        Assert.False(OwnVideoScriptRules.IsOwnVideo(Mine, null));
    }

    [Fact]
    public void A_malformed_connected_id_never_matches()
    {
        Assert.False(OwnVideoScriptRules.IsOwnVideo("UC", ["UC"]));
    }

    [Theory]
    [InlineData("https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ")]
    [InlineData("youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://evil.example/watch?v=dQw4w9WgXcQ", null)]
    [InlineData("https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ", null)]
    [InlineData("https://www.youtube.com/@cartoonsmash", null)]
    [InlineData("", null)]
    public void Only_youtube_video_links_are_read(string link, string? expected)
    {
        Assert.Equal(expected, OwnVideoScriptController.VideoIdFrom(link));
    }

    [Fact]
    public void Clean_keeps_script_lines_and_drops_prose_fences_and_media()
    {
        var reply = """
            Sure! Here is your script:
            ```text
            [TITLE]: Samosa Wars
            [STYLE]: 3D
            [CAST]: Pappu | youth | fair skin, blue shirt, black jeans | voice=man
            # scene one
            [SCENE]: kitchen | day | angry | length=12
            [Pappu]: (angry, at=0.5-3.2) Who ate my samosa?
            [SHAKE] [DUST]
            [MEDIA]: take | s1-l0 | audio/webm | AAAA
            ```
            Hope you like it!
            """;

        var script = OwnVideoScriptRules.CleanReply(reply);

        Assert.NotNull(script);
        Assert.Equal(
            "[TITLE]: Samosa Wars\n[STYLE]: 3D\n[CAST]: Pappu | youth | fair skin, blue shirt, black jeans | voice=man\n" +
            "# scene one\n[SCENE]: kitchen | day | angry | length=12\n[Pappu]: (angry, at=0.5-3.2) Who ate my samosa?\n[SHAKE] [DUST]",
            script);
    }

    [Fact]
    public void Clean_keeps_names_in_any_script()
    {
        var script = OwnVideoScriptRules.CleanReply("[SCENE]: street | night | length=8\n[बबलू]: (excited, at=1-2) भैया आ गए!");
        Assert.Contains("[बबलू]: (excited, at=1.0-2.0) भैया आ गए!", script);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("I can't watch that video.")]
    [InlineData("[TITLE]: Only a title\n[CAST]: A | youth | blue shirt")] // no scene, nobody speaks
    [InlineData("[SCENE]: kitchen | length=5\n[SFX]: rimshot")]            // a scene but nobody speaks
    public void Clean_returns_null_when_it_is_not_a_script(string? reply)
    {
        Assert.Null(OwnVideoScriptRules.CleanReply(reply));
    }

    [Fact]
    public void Clean_strips_control_and_bidi_characters()
    {
        var script = OwnVideoScriptRules.CleanReply("[SCENE]: park\u0007 | length=4\n[Raja]: (happy)‮ Hello​ there\t!");
        Assert.Equal("[SCENE]: park | length=4\n[Raja]: (happy) Hello there !", script);
    }

    [Fact]
    public void Clean_caps_lines_line_length_and_total_size()
    {
        var longLine = "[Raja]: " + new string('a', 5000);
        var many = string.Join('\n', Enumerable.Repeat(longLine, 5000));
        var script = OwnVideoScriptRules.CleanReply("[SCENE]: park | length=4\n" + many);

        Assert.NotNull(script);
        Assert.True(script!.Length <= OwnVideoScriptRules.MaxScriptChars);
        var lines = script.Split('\n');
        Assert.True(lines.Length <= OwnVideoScriptRules.MaxLines);
        Assert.All(lines, l => Assert.True(l.Length <= OwnVideoScriptRules.MaxLineChars));
    }

    [Fact]
    public void Clean_collapses_runs_of_blank_lines()
    {
        var script = OwnVideoScriptRules.CleanReply("\n\n[SCENE]: park | length=4\n\n\n\n[Raja]: Hi\n\n");
        Assert.Equal("[SCENE]: park | length=4\n\n[Raja]: Hi", script);
    }

    [Fact]
    public void The_prompt_carries_the_style_and_the_guide_as_data()
    {
        var prompt = OwnVideoScriptRules.Prompt("3d", "GUIDE BODY");
        Assert.Contains("3D script", prompt);
        Assert.Contains("=== GUIDE ===\nGUIDE BODY\n=== END OF GUIDE ===", prompt);
        Assert.Contains("length=", prompt);
        Assert.Contains("at=", prompt);
    }
}
