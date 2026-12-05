using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class SceneEffectsTests
{
    private const string StormScript = """
        [SCENE]: village | night | tense
        [Raju]: (calm) Sab shaant hai, aaj kuch nahi hoga is gaon mein, chinta mat karo.
        [Bablu]: (scared) Mujhe toh dar lag raha hai, hawa bhi ruk gayi hai bilkul.
        [SCENE]: temple | night | fierce | FX: storm, smoke | IMAGE: stone temple steps in heavy rain at night
        [Raju]: (angry, punching, crashPunch) Ab bas! Jo bhi saamne aayega, usse main rokunga!
        [Bablu]: (surprised, sfx:explosion) Dhamaka! Mandir ke peeche kuch phat gaya hai!
        [Raju]: (proud) Darr mat, ye toofan bhi guzar jayega aur hum yahin khade rahenge.
        """;

    private static ProceduralDialoguePlan Plan(string script, int seconds = 40, string? eventType = null) =>
        DialogueScriptParser.ParsePlan("Storm", script, null, seconds, enableDialogue: true, "Raju", "Bablu", eventType);

    [Fact]
    public void Scene_line_reads_effects_without_touching_place_light_or_mood()
    {
        var scene = SceneDirectives.ParseScene("temple | night | fierce | FX: rain, lightning | IMAGE: wet stone steps");

        Assert.Equal(SceneSetting.Temple, scene.Setting);
        Assert.Equal(SceneTimeOfDay.Night, scene.TimeOfDay);
        Assert.Equal("fierce", scene.Mood);
        Assert.Equal("wet stone steps", scene.ImagePrompt);
        Assert.Equal([SceneEffect.Rain, SceneEffect.Lightning], scene.Effects);
    }

    [Fact]
    public void Flood_effect_does_not_turn_a_temple_into_a_river_ghat()
    {
        var scene = SceneDirectives.ParseScene("temple | dawn | FX: flood");

        Assert.Equal(SceneSetting.Temple, scene.Setting);
        Assert.Null(scene.Mood);
        Assert.Equal([SceneEffect.Flood], scene.Effects);
    }

    [Fact]
    public void Scene_without_effects_keeps_effects_null()
    {
        Assert.Null(SceneDirectives.ParseScene("village | day | happy").Effects);
        Assert.Null(SceneDirectives.ParseScene("village | day | FX: glitter").Effects);
    }

    [Fact]
    public void Effect_words_map_to_the_allowlist_with_combined_and_hindi_words()
    {
        Assert.Equal([SceneEffect.Rain, SceneEffect.Lightning], SceneEffectTimeline.Parse("storm"));
        Assert.Equal([SceneEffect.Embers, SceneEffect.Smoke], SceneEffectTimeline.Parse("fire"));
        Assert.Equal([SceneEffect.Rain, SceneEffect.Dust], SceneEffectTimeline.Parse("बारिश, धूल"));
        Assert.Equal([SceneEffect.Fog, SceneEffect.Snow], SceneEffectTimeline.Parse("mist + snow + nonsense"));
        Assert.Equal(SceneEffectTimeline.MaxPerScene,
            SceneEffectTimeline.Parse("rain, dust, smoke, snow, fog, flood").Count);
    }

    [Fact]
    public void Timeline_covers_only_the_scene_that_asked_for_effects()
    {
        var plan = Plan(StormScript);
        var timeline = SceneEffectTimeline.Build(plan, 40);

        var window = Assert.Single(timeline.Windows);
        Assert.Equal(2, window.SceneNumber);
        var firstStormTurn = plan.Turns.First(t => SceneDirectives.SceneNumber(t.SceneBackdropCue) == 2);
        Assert.Equal(firstStormTurn.StartSeconds, window.StartSeconds, 3);
        Assert.Equal(40, window.EndSeconds, 3);

        Assert.Equal(0, timeline.Strength(SceneEffect.Rain, window.StartSeconds - 1));
        Assert.Equal(1, timeline.Strength(SceneEffect.Rain, window.StartSeconds + 2));
        Assert.True(timeline.Strength(SceneEffect.Rain, window.StartSeconds + 0.3) is > 0 and < 1);
        Assert.Equal(0, timeline.Strength(SceneEffect.Dust, window.StartSeconds + 2));
    }

    [Fact]
    public void Lightning_flashes_fall_inside_the_storm_and_shakes_follow_hits()
    {
        var plan = Plan(StormScript);
        var timeline = SceneEffectTimeline.Build(plan, 40);
        var window = timeline.Windows[0];

        Assert.NotEmpty(timeline.LightningFlashes);
        Assert.All(timeline.LightningFlashes, f => Assert.InRange(f, window.StartSeconds, window.EndSeconds));
        Assert.Equal(timeline.LightningFlashes.Order(), timeline.LightningFlashes);
        Assert.True(timeline.FlashAt(timeline.LightningFlashes[0] + 0.01) > 0.6);
        Assert.Equal(0, timeline.FlashAt(timeline.LightningFlashes[0] + 0.6));

        var explosionTurn = plan.Turns.First(t => t.SfxCue == "explosion");
        Assert.Contains(timeline.Impacts, i => i.Strength == 1.0 && Math.Abs(i.TimeSeconds - (explosionTurn.StartSeconds + 0.05)) < 1e-6);
        var punchTurn = plan.Turns.First(t => t.Action == "punching" && t.CameraShot == "crashPunch");
        Assert.Contains(timeline.Impacts, i => i.TimeSeconds > punchTurn.StartSeconds && i.TimeSeconds < punchTurn.EndSeconds);

        var hit = timeline.Impacts[0].TimeSeconds;
        var (x, y) = timeline.ShakeAt(hit + 0.02);
        Assert.True(Math.Abs(x) + Math.Abs(y) > 0);
        Assert.Equal((0.0, 0.0), timeline.ShakeAt(0.0));
    }

    [Fact]
    public void Thunder_cue_flashes_lightning_even_without_scene_effects()
    {
        var plan = Plan("""
            [Raju]: (scared, sfx:thunder) Ye awaaz suni tumne? Aasmaan phat raha hai jaise!
            [Bablu]: (calm) Bas baadal hain, ghabrao mat, abhi ruk jayega sab kuch.
            """, 12);

        var turn = plan.Turns.First(t => !t.IsTitleHook && t.SpeakerName == "Raju");
        Assert.Equal("thunder", turn.SfxCue);
        var timeline = SceneEffectTimeline.Build(plan, 12);
        Assert.Empty(timeline.Windows);
        Assert.Contains(timeline.LightningFlashes, f => Math.Abs(f - (turn.StartSeconds + 0.05)) < 0.001);
    }

    [Fact]
    public void A_script_with_no_effects_gives_an_empty_timeline_and_no_compositor()
    {
        var plan = Plan("""
            [Raju]: (happy) Aaj mausam bada suhana hai, chalo chai peete hain saath mein.
            [Bablu]: (happy) Haan bhai, adrak wali chai aur garam pakode, mazaa aa jayega.
            """, 12);

        var timeline = SceneEffectTimeline.Build(plan, 12);
        Assert.True(timeline.IsEmpty);
        Assert.Null(SceneEffectCompositor.For(timeline, 64, 64));
    }

    private static byte[] Grey(int w, int h, byte v = 100)
    {
        var frame = new byte[w * h * 4];
        for (var i = 0; i < frame.Length; i += 4)
        {
            frame[i] = v;
            frame[i + 1] = v;
            frame[i + 2] = v;
            frame[i + 3] = 255;
        }
        return frame;
    }

    private static SceneEffectTimeline Only(params SceneEffect[] effects) =>
        new([new SceneEffectWindow(0, 10, effects, 1)], [], []);

    private static double MeanLuma(byte[] f, int fromRow, int toRow, int w)
    {
        double sum = 0;
        var n = 0;
        for (var y = fromRow; y < toRow; y++)
        {
            for (var x = 0; x < w; x++)
            {
                var o = (y * w + x) * 4;
                sum += f[o] + f[o + 1] + f[o + 2];
                n += 3;
            }
        }
        return sum / n;
    }

    [Fact]
    public void Rain_draws_streaks_and_is_the_same_for_the_same_time()
    {
        const int w = 360, h = 640;
        var compositor = SceneEffectCompositor.For(Only(SceneEffect.Rain), w, h)!;

        var a = Grey(w, h);
        var b = Grey(w, h);
        Assert.True(compositor.Apply(a, 2.5));
        compositor.Apply(b, 2.5);

        Assert.Equal(a, b);
        Assert.NotEqual(Grey(w, h), a);
        Assert.True(a.Where((v, i) => i % 4 == 2 && v > 120).Count() > 50, "expected bright rain streaks");
    }

    [Fact]
    public void Flood_tints_the_bottom_of_the_frame_and_leaves_the_top()
    {
        const int w = 120, h = 200;
        var frame = Grey(w, h);
        SceneEffectCompositor.For(Only(SceneEffect.Flood), w, h)!.Apply(frame, 3);

        Assert.Equal(Grey(w, h).AsSpan(0, w * 4 * 20).ToArray(), frame.AsSpan(0, w * 4 * 20).ToArray());
        var bottom = ((h - 5) * w + w / 2) * 4;
        Assert.True(frame[bottom + 2] > frame[bottom], "flood water is blue-green, not grey");
    }

    [Fact]
    public void Lightning_flash_brightens_the_whole_frame()
    {
        const int w = 64, h = 64;
        var timeline = new SceneEffectTimeline([], [1.0], []);
        var frame = Grey(w, h, 60);
        SceneEffectCompositor.For(timeline, w, h)!.Apply(frame, 1.02);

        Assert.True(MeanLuma(frame, 0, h, w) > 150);
        var later = Grey(w, h, 60);
        Assert.False(SceneEffectCompositor.For(timeline, w, h)!.Apply(later, 3.0));
        Assert.Equal(Grey(w, h, 60), later);
    }

    [Fact]
    public void Impact_shakes_the_frame_sideways()
    {
        const int w = 200, h = 40;
        var frame = new byte[w * h * 4];
        for (var y = 0; y < h; y++)
            for (var x = 0; x < w; x++)
                frame[(y * w + x) * 4] = (byte)x; // a left-to-right ramp shows any shift

        var timeline = new SceneEffectTimeline([], [], [new SceneImpact(1.0, 1.0)]);
        var original = (byte[])frame.Clone();
        var compositor = SceneEffectCompositor.For(timeline, w, h)!;
        var shook = false;
        for (var t = 1.005; t < 1.08 && !shook; t += 0.005)
        {
            var copy = (byte[])original.Clone();
            shook = compositor.Apply(copy, t) && !copy.AsSpan().SequenceEqual(original);
        }
        Assert.True(shook);
    }

    [Fact]
    public void Compositor_refuses_a_frame_that_is_too_small()
    {
        var compositor = SceneEffectCompositor.For(Only(SceneEffect.Dust), 32, 32)!;
        Assert.Throws<ArgumentException>(() => compositor.Apply(new byte[16], 1));
    }

    [Fact]
    public void Storm_scene_sounds_thunder_and_the_explosion_outside_comedy()
    {
        var plan = Plan(StormScript);
        var events = ProceduralAudioSynthesizer.CollectComedySfxEvents(plan, comedyIntensity: false, durationSeconds: 40);
        var flashes = SceneEffectTimeline.Build(plan, 40).LightningFlashes;

        var thunder = events.Where(e => e.Kind == ProceduralAudioSynthesizer.ComedySfxKind.Thunder).ToList();
        Assert.Equal(flashes.Count, thunder.Count);
        Assert.All(thunder.Zip(flashes), p => Assert.InRange(p.First.Time - p.Second, 0.2, 0.6));
        Assert.Contains(events, e => e.Kind == ProceduralAudioSynthesizer.ComedySfxKind.Explosion);
    }

    [Fact]
    public void Effects_add_rain_fire_water_and_wind_beds()
    {
        Assert.Equal(ProceduralAudioSynthesizer.PlaceAmbience.Rain,
            ProceduralAudioSynthesizer.AmbienceFor([SceneEffect.Rain, SceneEffect.Lightning]));
        Assert.Equal(ProceduralAudioSynthesizer.PlaceAmbience.Fire | ProceduralAudioSynthesizer.PlaceAmbience.Water,
            ProceduralAudioSynthesizer.AmbienceFor([SceneEffect.Embers, SceneEffect.Flood]));
        Assert.Equal(ProceduralAudioSynthesizer.PlaceAmbience.Wind,
            ProceduralAudioSynthesizer.AmbienceFor([SceneEffect.Dust, SceneEffect.Smoke]));
        Assert.Equal(ProceduralAudioSynthesizer.PlaceAmbience.None, ProceduralAudioSynthesizer.AmbienceFor(null));
    }

    [Fact]
    public async Task Storm_scene_writes_audible_rain_and_thunder()
    {
        var plan = Plan(StormScript, 20);
        var path = Path.Combine(Path.GetTempPath(), $"fx-{Guid.NewGuid():N}.wav");
        try
        {
            await ProceduralAudioSynthesizer.WriteComedySfxWavAsync(path, plan, 20, CancellationToken.None, comedyIntensity: false);
            var bytes = await File.ReadAllBytesAsync(path);
            var stormStart = SceneEffectTimeline.Build(plan, 20).Windows[0].StartSeconds;
            // Count loud samples inside the storm scene only (stereo 16-bit at 48 kHz after a 44-byte header).
            var from = 44 + (int)((stormStart + 1) * 48_000) * 4;
            var loud = 0;
            for (var i = from; i + 1 < bytes.Length; i += 4)
                if (Math.Abs(BitConverter.ToInt16(bytes, i)) > 1500) loud++;
            Assert.True(loud > 5000, $"expected rain and thunder, got {loud} loud samples");
        }
        finally
        {
            File.Delete(path);
        }
    }
}
