using System.Buffers.Binary;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AnimStudio.Application.Kit;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Kit;
using AnimStudio.Infrastructure.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class Kit3DTests
{
    // ---- .glb validation ----

    private static byte[] Glb(string json, byte[]? bin = null, uint version = 2, int lengthDelta = 0)
    {
        var js = Encoding.UTF8.GetBytes(json);
        var pad = (4 - js.Length % 4) % 4;
        js = [.. js, .. Enumerable.Repeat((byte)' ', pad)];
        var total = 12 + 8 + js.Length + (bin is null ? 0 : 8 + bin.Length);
        var buf = new byte[total];
        BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(0), 0x46546C67);
        BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(4), version);
        BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(8), (uint)(total + lengthDelta));
        BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(12), (uint)js.Length);
        BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(16), 0x4E4F534A);
        js.CopyTo(buf, 20);
        if (bin is not null)
        {
            var o = 20 + js.Length;
            BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(o), (uint)bin.Length);
            BinaryPrimitives.WriteUInt32LittleEndian(buf.AsSpan(o + 4), 0x004E4942);
            bin.CopyTo(buf, o + 8);
        }
        return buf;
    }

    private static Task<GlbValidationResult> Check(byte[] bytes) =>
        GlbValidator.ValidateAsync(new MemoryStream(bytes), bytes.Length, CancellationToken.None);

    [Fact]
    public async Task A_self_contained_glb_is_accepted()
    {
        var bytes = Glb("""{"asset":{"version":"2.0"},"buffers":[{"byteLength":4}],"images":[{"uri":"data:image/png;base64,AAAA"}]}""", [1, 2, 3, 4]);
        Assert.True((await Check(bytes)).IsValid);
    }

    [Theory]
    [InlineData("../../secrets.bin")]
    [InlineData("https://example.com/tex.png")]
    [InlineData("C:/Windows/win.ini")]
    public async Task A_glb_pointing_at_outside_files_is_refused(string uri)
    {
        var bytes = Glb($$"""{"asset":{"version":"2.0"},"images":[{"uri":"{{uri}}"}]}""");
        var result = await Check(bytes);
        Assert.False(result.IsValid);
        Assert.Equal("model-external-file", result.Code);
    }

    [Fact]
    public async Task Wrong_magic_version_or_length_is_refused()
    {
        Assert.Equal("model-not-glb", (await Check(Encoding.ASCII.GetBytes("PK\u0003\u0004 not a model at all ...."))).Code);
        Assert.Equal("model-version", (await Check(Glb("""{"asset":{"version":"2.0"}}""", version: 1))).Code);
        Assert.Equal("model-length", (await Check(Glb("""{"asset":{"version":"2.0"}}""", lengthDelta: 8))).Code);
        Assert.Equal("model-json", (await Check(Glb("{not json"))).Code);
    }

    // ---- casting a kit onto a script ----

    private static ProceduralDialoguePlan Plan() => DialogueScriptParser.ParsePlan("Kit", """
        [Papa]: Beta, chai le aao.
        [Gullu]: Ye lo papa, aapka lota bhi.
        [Papa]: Phone kahan hai mera?
        """, null, 20, enableDialogue: true, "Papa", "Gullu", "FunnyComedy");

    [Fact]
    public void Kit_characters_take_over_their_speakers_look_role_and_colours()
    {
        var papa = new KitItem
        {
            Id = "c1", Kind = KitItemKind.Character, Name = "Dad", Keywords = ["Papa"],
            Look = "old man, grey hair, white kurta", Role = "KingCrown",
            Colors = new KitColors { Top = "#ffffff", Hair = "#aaaaaa", Shoes = "#222222" }
        };
        var (plan, loadout) = KitCasting.Apply(Plan(), [papa], _ => "C:/kit/papa.glb");

        var left = new[] { plan.LeftCharacter, plan.RightCharacter }.Single(c => c!.Name == "Papa")!;
        Assert.Equal("old man, grey hair, white kurta", left.Look);
        Assert.Equal(CharacterVisualRole.KingCrown, left.Role);
        Assert.Equal("#FFFFFF", left.RobeHex);
        var render = Assert.Single(loadout.Characters);
        Assert.Equal("C:/kit/papa.glb", render.ModelPath);
        Assert.Equal("#AAAAAA", render.HairHex);
        Assert.All(plan.Turns.Where(t => t.SpeakerName == "Papa"), t => Assert.Equal(CharacterVisualRole.KingCrown, t.SpeakerRole));
    }

    [Fact]
    public void Kit_props_go_to_whoever_mentions_them_or_replace_the_built_in_one()
    {
        var lota = new KitItem { Id = "p1", Kind = KitItemKind.Prop, Name = "Golden lota", Keywords = ["lota", "लोटा"], BaseProp = "lota", ColorHex = "#E5B53A" };
        var cup = new KitItem { Id = "p2", Kind = KitItemKind.Prop, Name = "Papa's cup", Keywords = ["teacup"], BaseProp = "teacup" };
        var (plan, loadout) = KitCasting.Apply(Plan(), [lota, cup], _ => null);

        var spoken = plan.Turns.Where(t => !t.IsTitleHook).ToList();
        Assert.Equal("kit:p2", spoken[0].SpeakerProp);   // "chai" made the parser pick teacup; the kit cup replaces it
        Assert.Equal("kit:p1", spoken[1].SpeakerProp);   // says "lota"
        Assert.Equal("phone", spoken[2].SpeakerProp);    // no kit phone: the built-in one stays
        Assert.Equal(2, loadout.Props.Count);
        Assert.Equal("#E5B53A", loadout.Props.Single(p => p.Id == "kit:p1").ColorHex);
    }

    [Fact]
    public void Prop_keywords_match_whole_words_only()
    {
        var cup = new KitItem { Id = "p", Kind = KitItemKind.Prop, Name = "cup" };
        Assert.Null(KitCasting.PropFor([cup], null, "Open the cupboard"));
        Assert.Equal("kit:p", KitCasting.PropFor([cup], null, "Give me the cup!"));
    }

    [Fact]
    public void The_job_json_carries_kit_models_colours_props_and_sets()
    {
        var items = new List<KitItem>
        {
            new() { Id = "c1", Kind = KitItemKind.Character, Name = "Gullu", Colors = new KitColors { Lower = "#1E3A8A" } },
            new() { Id = "p1", Kind = KitItemKind.Prop, Name = "lota", BaseProp = "lota" },
            new() { Id = "s1", Kind = KitItemKind.Set, Name = "My kitchen", Settings = ["Kitchen"] }
        };
        var (plan, loadout) = KitCasting.Apply(Plan(), items, i => i.Kind == KitItemKind.Set ? "C:/kit/kitchen.glb" : null);
        plan = plan with { Kit = loadout };
        var palette = ProceduralEventPalette.Resolve("FunnyComedy", ProceduralSceneTheme.ComedyStage3D);
        var req = new ProceduralVideoRequest { Title = "Kit", Theme = ProceduralSceneTheme.ComedyStage3D };

        var json = ProceduralRenderJobWriter.SerializeJobJson(720, 1280, 24, 20, 480, 1, ProceduralSceneTheme.ComedyStage3D, req, palette, plan, null, 0);
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        var chars = new[] { root.GetProperty("leftCharacter"), root.GetProperty("rightCharacter") };
        Assert.Contains(chars, c => c.GetProperty("name").GetString() == "Gullu" && c.GetProperty("lowerHex").GetString() == "#1E3A8A");
        Assert.Equal("kit:p1", root.GetProperty("kitProps")[0].GetProperty("id").GetString());
        Assert.Equal("C:/kit/kitchen.glb", root.GetProperty("kitSets")[0].GetProperty("modelPath").GetString());
        Assert.Equal("Kitchen", root.GetProperty("kitSets")[0].GetProperty("settings")[0].GetString());
    }

    // ---- reference colours ----

    [Fact]
    public void Colours_are_read_top_to_bottom_from_a_figure_on_a_plain_background()
    {
        const int w = ReferenceColorReader.SampleWidth, h = ReferenceColorReader.SampleHeight;
        var rgba = new byte[w * h * 4];
        void Fill(int y0, int y1, int x0, int x1, byte r, byte g, byte b)
        {
            for (var y = y0; y < y1; y++)
                for (var x = x0; x < x1; x++)
                {
                    var i = (y * w + x) * 4;
                    rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255;
                }
        }
        Fill(0, h, 0, w, 240, 240, 240);         // white backdrop
        Fill(5, 10, 18, 30, 20, 15, 10);         // hair
        Fill(10, 20, 18, 30, 220, 170, 130);     // face
        Fill(20, 50, 12, 36, 200, 30, 30);       // red kurta
        Fill(50, 86, 16, 32, 30, 50, 120);       // blue pants
        Fill(86, 90, 14, 34, 90, 50, 20);        // brown shoes

        var c = ReferenceColorReader.Read(rgba, w, h)!;
        Assert.Equal("#140F0A", c.Hair);
        Assert.Equal("#DCAA82", c.Skin);
        Assert.Equal("#C81E1E", c.Top);
        Assert.Equal("#1E3278", c.Lower);
        Assert.Equal("#5A3214", c.Shoes);
    }

    // ---- the catalogue matches what the renderer can build ----

    [Fact]
    public void The_built_in_prop_list_matches_the_Godot_prop_library()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "engines", "godot-3d-studio", "Scripts", "PropLibrary.cs")))
            dir = dir.Parent;
        if (dir is null) return; // the engine sources are not next to this build (e.g. a packaged test run)

        var source = File.ReadAllText(Path.Combine(dir.FullName, "engines", "godot-3d-studio", "Scripts", "PropLibrary.cs"));
        var block = Regex.Match(source, @"Ids\s*=\s*\[(?<ids>[^\]]*)\]").Groups["ids"].Value;
        var godotIds = Regex.Matches(block, "\"(\\w+)\"").Select(m => m.Groups[1].Value).Order().ToList();
        Assert.Equal(godotIds, KitCatalog.Props.Select(p => p.Id).Order().ToList());
    }
}
