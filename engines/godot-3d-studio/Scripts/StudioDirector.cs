using System.Net.Sockets;
using System.Text.Json;
using Godot;

namespace AnimStudio.Godot3D;

public partial class StudioDirector : Node3D
{
    private SubViewport? _renderViewport;
    private Node3D? _sceneRoot;
    private Camera3D? _camera;
    private StageEnvironmentBuilder? _stage;
    private DirectorCameraController? _directorCam;
    private WaterFx? _water;
    private string? _waterSetting;
    private readonly List<ArticulatedCharacterRig> _rigs = [];
    private AnimStudioRenderJob _job = new();
    private bool _batchMode;
    private string? _jobPath;
    private string? _backdropsDir;
    private string? _outPngDir;
    private int _pipePort;

    public override void _Ready()
    {
        ParseArgs();

        if (!string.IsNullOrWhiteSpace(_jobPath) && File.Exists(_jobPath))
        {
            var rawJson = File.ReadAllText(_jobPath);
            _job = JsonSerializer.Deserialize<AnimStudioRenderJob>(rawJson, AnimStudioRenderJob.JsonOptions) ?? new AnimStudioRenderJob();
            _batchMode = true;
            BuildOffscreenViewportPipeline();
            CallDeferred(MethodName.StartBatchRender);
        }
        else
        {
            // Interactive editor / preview mode: full-screen live animated demo of the studio stage!
            BuildInteractivePreview();
        }
    }

    public override void _Process(double delta)
    {
        if (_batchMode)
            return;

        UpdateSceneAtTime(Time.GetTicksMsec() / 1000.0);
    }

    private void ParseArgs()
    {
        var allArgs = OS.GetCmdlineUserArgs().Concat(OS.GetCmdlineArgs()).ToArray();
        for (var i = 0; i < allArgs.Length; i++)
        {
            var arg = allArgs[i];
            if ((arg == "--animstudio-job" || arg == "--job") && i + 1 < allArgs.Length)
                _jobPath = allArgs[++i];
            else if (arg == "--backdrops" && i + 1 < allArgs.Length)
                _backdropsDir = allArgs[++i];
            else if (arg == "--out-png" && i + 1 < allArgs.Length)
                _outPngDir = allArgs[++i];
            else if (arg == "--pipe-port" && i + 1 < allArgs.Length)
                int.TryParse(allArgs[++i], out _pipePort);
        }
    }

    private void BuildInteractivePreview()
    {
        _job = new AnimStudioRenderJob
        {
            Width = 1280,
            Height = 720,
            HasCharacters = true,
            LeftCharacter = new JobCharacter { Slot = "Left", Name = "Chacha", Role = "ComicBobble", RobeHex = "#2563EB" },
            RightCharacter = new JobCharacter { Slot = "Right", Name = "Raju", Role = "Scholar", RobeHex = "#F97316", HasGlasses = true },
            Turns =
            [
                new JobTurn { Index = 0, StartSeconds = 0, EndSeconds = 4, Slot = "Left", SpeakerName = "Chacha", Action = "pointing", SpeakerProp = "teacup" },
                new JobTurn { Index = 1, StartSeconds = 4, EndSeconds = 8, Slot = "Right", SpeakerName = "Raju", Action = "laughing", Emotion = "happy", SpeakerProp = "mic" }
            ]
        };

        _sceneRoot = new Node3D { Name = "StudioSceneRoot" };
        AddChild(_sceneRoot);
        _camera = new Camera3D { Name = "DirectorCamera", Current = true };
        _sceneRoot.AddChild(_camera);
        BuildStageAndCast();
    }

    private void BuildOffscreenViewportPipeline()
    {
        // Keep the OS helper window tiny and pushed off-screen while rendering exact job dimensions in a SubViewport.
        DisplayServer.WindowSetSize(new Vector2I(64, 64));
        DisplayServer.WindowSetPosition(new Vector2I(-32000, -32000));

        _renderViewport = new SubViewport
        {
            Name = "RenderViewport",
            Size = new Vector2I(_job.Width, _job.Height),
            RenderTargetUpdateMode = SubViewport.UpdateMode.Always,
            Msaa3D = Viewport.Msaa.Msaa2X,
            UseHdr2D = false
        };
        AddChild(_renderViewport);

        _sceneRoot = new Node3D { Name = "StudioSceneRoot" };
        _renderViewport.AddChild(_sceneRoot);

        _camera = new Camera3D { Name = "DirectorCamera", Current = true };
        _sceneRoot.AddChild(_camera);

        BuildStageAndCast();
    }

    private void BuildStageAndCast()
    {
        _stage = new StageEnvironmentBuilder(_sceneRoot!);
        _stage.Initialize(_job, _backdropsDir);
        _water = new WaterFx(_sceneRoot!);

        var leftColor = SceneColorUtility.ParseHex(_job.Palette.SpeakerAHex, new Color(0.22f, 0.74f, 0.97f));
        var rightColor = SceneColorUtility.ParseHex(_job.Palette.SpeakerBHex, new Color(0.98f, 0.57f, 0.24f));

        if (_job.HasCharacters && _job.LeftCharacter is not null && _job.RightCharacter is not null)
        {
            var isVertical = _job.Height > _job.Width;
            // The spots chosen in the placement editor, or the usual pair positions without one.
            var (leftPos, leftSize) = StagePlacement.Resolve(_job.StageLayout?.Left, isLeft: true, isVertical);
            var (rightPos, rightSize) = StagePlacement.Resolve(_job.StageLayout?.Right, isLeft: false, isVertical);
            var left = CharacterRigBuilder.Build(_sceneRoot!, _job.LeftCharacter, leftColor, leftPos, 20f, leftSize);
            var right = CharacterRigBuilder.Build(_sceneRoot!, _job.RightCharacter, rightColor, rightPos, -20f, rightSize);
            _rigs.Add(left);
            _rigs.Add(right);

            if (_job.SupportingCast is { Count: > 0 })
            {
                // Up to ten supporting characters (the script parser's limit). The first five spread across a back
                // row (with more than three, every other one a step further back so nobody fully hides a neighbour);
                // the rest form a far row set in the gaps of the first.
                var count = Math.Min(10, _job.SupportingCast.Count);
                var nearCount = Math.Min(5, count);
                var farCount = count - nearCount;
                var spacing = isVertical ? (nearCount > 3 ? 0.78f : 1.05f) : (nearCount > 3 ? 1.1f : 1.35f);
                for (var i = 0; i < count; i++)
                {
                    var sup = _job.SupportingCast[i];
                    var far = i >= nearCount;
                    var k = far ? i - nearCount : i;
                    var sx = far ? (k - (farCount - 1) / 2f) * spacing : (k - (nearCount - 1) / 2f) * spacing;
                    var sz = far ? -2.15f : nearCount > 3 && i % 2 == 1 ? -1.55f : -0.95f;
                    var rig = CharacterRigBuilder.Build(_sceneRoot!, sup, rightColor.Lerp(leftColor, 0.5f), new Vector3(sx, 0.13f, sz), sx >= 0 ? -10f : 10f);
                    _rigs.Add(rig);
                }
            }
        }

        // The project's 3D Kit: imported character models replace the procedural bodies, and kit props are
        // available to every character by id.
        var kitProps = (_job.KitProps ?? [])
            .Where(k => !string.IsNullOrWhiteSpace(k.Id))
            .GroupBy(k => k.Id, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);
        var specs = new[] { _job.LeftCharacter, _job.RightCharacter }.Concat(_job.SupportingCast ?? []).Where(c => c is not null).ToList();
        foreach (var rig in _rigs)
        {
            rig.KitProps = kitProps;
            var spec = specs.FirstOrDefault(c => string.Equals(c!.Name, rig.Name, StringComparison.OrdinalIgnoreCase));
            if (KitModels.LoadGlb(spec?.ModelPath) is { } model)
                rig.AttachKitModel(model);
        }

        _directorCam = new DirectorCameraController(_camera!, _job);
    }

    private async void StartBatchRender()
    {
        try
        {
            await RenderBatchFramesAsync();
            GetTree().Quit(0);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"[ANIMSTUDIO_GODOT_ERROR] {ex}");
            GetTree().Quit(1);
        }
    }

    private async Task RenderBatchFramesAsync()
    {
        var fps = Math.Clamp(_job.Fps <= 0 ? 24 : _job.Fps, 12, 30);
        var startFrame = Math.Max(0, _job.StartFrame);
        var endFrame = Math.Clamp(_job.EndFrame <= 0 ? _job.TotalFrames : _job.EndFrame, startFrame, Math.Max(1, _job.TotalFrames));
        var expectedBytes = _job.Width * _job.Height * 4;

        if (!string.IsNullOrWhiteSpace(_outPngDir))
            Directory.CreateDirectory(_outPngDir);

        using var tcp = _pipePort > 0 ? new TcpClient("127.0.0.1", _pipePort) : null;
        using var pipeStream = tcp?.GetStream();

        // Warm up one frame so Vulkan shaders/shadows settle before capturing frame 0.
        UpdateSceneAtTime(startFrame / (double)fps);
        await ToSignal(RenderingServer.Singleton, RenderingServer.SignalName.FramePostDraw);

        for (var frame = startFrame; frame < endFrame; frame++)
        {
            var timeSeconds = frame / (double)fps;
            UpdateSceneAtTime(timeSeconds, frame);

            await ToSignal(RenderingServer.Singleton, RenderingServer.SignalName.FramePostDraw);

            using var img = _renderViewport!.GetTexture().GetImage();
            if (img is null)
                throw new InvalidOperationException($"Godot SubViewport returned null image at frame {frame}.");

            if (img.GetFormat() != Image.Format.Rgba8)
                img.Convert(Image.Format.Rgba8);

            if (!string.IsNullOrWhiteSpace(_outPngDir))
            {
                img.SavePng(Path.Combine(_outPngDir, $"frame_{frame:D6}.png"));
            }
            if (pipeStream is not null)
            {
                var rgba = img.GetData();
                if (rgba.Length != expectedBytes)
                    throw new InvalidOperationException($"Expected {expectedBytes} RGBA bytes, got {rgba.Length}.");
                await pipeStream.WriteAsync(rgba, 0, rgba.Length);
            }
        }

        if (pipeStream is not null)
            await pipeStream.FlushAsync();
    }

    /// <summary>
    /// The water gag starts on the first line in this scene cued <c>(fx: water)</c> and runs to the scene's end.
    /// It is derived from the timeline alone, so every render chunk agrees on how far the flood has spread.
    /// </summary>
    private void UpdateWater(double timeSeconds, JobSceneRun? activeScene)
    {
        if (_water is null) return;
        var sceneStart = activeScene?.StartSeconds ?? double.NegativeInfinity;
        var sceneEnd = activeScene?.EndSeconds ?? double.PositiveInfinity;
        var start = _job.Turns?
            .Where(t => t.StartSeconds >= sceneStart - 0.02 && t.StartSeconds < sceneEnd
                && string.Equals(t.SfxCue?.Trim(), "water", StringComparison.OrdinalIgnoreCase))
            .Select(t => (double?)t.StartSeconds)
            .Min();

        var setting = !string.IsNullOrWhiteSpace(activeScene?.Setting) ? activeScene!.Setting! : _job.Theme;
        if (!string.Equals(setting, _waterSetting, StringComparison.Ordinal))
        {
            _waterSetting = setting;
            _water.SetSpout(StageSetDressing.WaterSpoutFor(setting, _job.Height > _job.Width));
        }

        float? elapsed = start is { } s && timeSeconds >= s ? (float)(timeSeconds - s) : null;
        _water.Update(elapsed);
        _stage?.SetWaterReflections(elapsed is not null);
    }

    private ArticulatedCharacterRig? RigNamed(string? name) =>
        string.IsNullOrWhiteSpace(name) ? null : _rigs.FirstOrDefault(r => string.Equals(r.Name, name, StringComparison.OrdinalIgnoreCase));

    /// <summary>The latest spoken line that has started by <paramref name="timeSeconds"/>, and the one before it.</summary>
    private (JobTurn? Now, JobTurn? Prev) LatestLines(double timeSeconds)
    {
        JobTurn? now = null, prev = null;
        foreach (var turn in _job.Turns ?? [])
        {
            if (turn.IsTitleHook || turn.StartSeconds > timeSeconds) continue;
            if (now is null || turn.StartSeconds >= now.StartSeconds)
            {
                prev = now;
                now = turn;
            }
        }
        return (now, prev);
    }

    /// <summary>Body yaw for a line: listeners turn most of the way toward its speaker, keeping the face readable to camera.</summary>
    private float FacingFor(ArticulatedCharacterRig rig, JobTurn? line)
    {
        var speaker = line is null ? null : RigNamed(line.SpeakerName);
        if (speaker is null || speaker == rig) return rig.FacingYawRad;
        var me = rig.HomePos + rig.MarkOffset;
        var them = speaker.HomePos + speaker.MarkOffset;
        var yaw = MathF.Atan2(them.X - me.X, MathF.Max(0.6f, them.Z - me.Z + 1.2f));
        return Math.Clamp(yaw, -1.05f, 1.05f);
    }

    private void UpdateSceneAtTime(double timeSeconds, int? explicitFrame = null)
    {
        var fps = Math.Clamp(_job.Fps <= 0 ? 24 : _job.Fps, 12, 30);
        var frameIdx = explicitFrame ?? (int)Math.Floor(timeSeconds * fps);
        var mouthOpen = _job.SpeechEnvelope is { Length: > 0 } env
            ? env[Math.Clamp(frameIdx, 0, env.Length - 1)]
            : 0.45f;

        var activeTurn = _job.Turns?.FirstOrDefault(t =>
            !t.IsTitleHook && timeSeconds >= t.StartSeconds && timeSeconds <= t.EndSeconds);
        var activeScene = _job.SceneRuns?.FirstOrDefault(s =>
            timeSeconds >= s.StartSeconds - 0.02 && timeSeconds < s.EndSeconds);
        var activeMeme = _job.MemeCues?.FirstOrDefault(m =>
            timeSeconds >= m.StartSeconds && timeSeconds <= m.StartSeconds + Math.Max(0.4, m.Seconds));

        _stage?.Update(timeSeconds, activeTurn, activeScene, _job);
        UpdateWater(timeSeconds, activeScene);

        // Blocking first, so listeners can turn toward where the speaker actually stands this frame.
        // Beds in this scene (a sleeper's cot): nobody else may stand inside one.
        var beds = _rigs
            .Where(r => ResolveSleep(r.Name, timeSeconds, activeScene, activeTurn, false).ShowBed)
            .Select(r => (Center: r.HomePos.X, Half: 1.25f * r.BodyScale))
            .ToList();
        var displaced = 0;
        foreach (var rig in _rigs)
        {
            var avoid = AvoidBeds(rig, beds, displaced);
            if (avoid != Vector3.Zero) displaced++;
            ApplyBlocking(rig, timeSeconds, activeScene, avoid);
        }
        // Who is facing whom follows the latest line that has started (also through the pause after it), and turns
        // ease over half a second from the previous line's facing instead of snapping when the speaker changes.
        var (lineNow, linePrev) = LatestLines(timeSeconds);
        var turnBlend = lineNow is null ? 1f : Mathf.SmoothStep(0f, 1f, Math.Clamp((float)(timeSeconds - lineNow.StartSeconds) / 0.5f, 0f, 1f));
        var lineSpeaker = lineNow is null ? null : RigNamed(lineNow.SpeakerName);
        var answering = linePrev is null ? null : RigNamed(linePrev.SpeakerName);

        for (var i = 0; i < _rigs.Count; i++)
        {
            var rig = _rigs[i];
            if (!rig.IsWalking)
            {
                var from = FacingFor(rig, linePrev);
                var to = FacingFor(rig, lineNow);
                rig.LookYawRad = Mathf.Lerp(from, to, turnBlend);
            }

            // Eyes: listeners watch the speaker; the speaker talks to whoever spoke last, else the nearest person.
            Vector3? lookTarget = null;
            if (lineSpeaker is not null)
            {
                var target = lineSpeaker != rig ? lineSpeaker
                    : answering is not null && answering != rig ? answering
                    : _rigs.Where(r => r != rig).OrderBy(r => (r.HomePos + r.MarkOffset).DistanceTo(rig.HomePos + rig.MarkOffset)).FirstOrDefault();
                if (target is not null) lookTarget = target.HomePos + target.MarkOffset;
            }
            var isVisible = true;
            // Only the people in this scene are on set; the rest are somewhere else in the story.
            if (activeScene?.ActiveCharacters is { Count: > 0 } present
                && !present.Contains(rig.Name, StringComparer.OrdinalIgnoreCase))
                isVisible = false;
            if (activeScene?.CharacterEntryAt is { Count: > 0 } entryAt && entryAt.TryGetValue(rig.Name, out var enterSec))
                isVisible = isVisible && timeSeconds >= enterSec - 0.05;

            var isSpeaking = activeTurn is not null
                && !string.IsNullOrWhiteSpace(activeTurn.SpeakerName)
                && string.Equals(activeTurn.SpeakerName, rig.Name, StringComparison.OrdinalIgnoreCase);

            var action = isSpeaking ? activeTurn?.Action : activeTurn?.ListenerAction;
            var emotion = isSpeaking ? activeTurn?.Emotion : activeTurn?.ListenerEmotion;
            var prop = isSpeaking ? activeTurn?.SpeakerProp : activeTurn?.ListenerProp;
            var (sleep, showBed) = ResolveSleep(rig.Name, timeSeconds, activeScene, activeTurn, isSpeaking);

            rig.UpdatePose(
                timeSeconds,
                isVisible,
                isSpeaking,
                mouthOpen,
                action,
                emotion,
                prop,
                seedOffset: i * 1.7f,
                sleep: sleep,
                showBed: showBed,
                turnElapsed: activeTurn is null ? 999f : (float)(timeSeconds - activeTurn.StartSeconds),
                turnRemaining: activeTurn is null ? 999f : (float)(activeTurn.EndSeconds - timeSeconds),
                lookTarget: lookTarget,
                line: isSpeaking ? activeTurn?.Text : null,
                turnSeed: activeTurn?.Index ?? 0);
        }

        var leftPos = _rigs.Count > 0 ? _rigs[0].FocusPos : new Vector3(-1.2f, 0f, 0f);
        var rightPos = _rigs.Count > 1 ? _rigs[1].FocusPos : new Vector3(1.2f, 0f, 0f);
        var focusY = 1.42f;
        // A supporting speaker uses a main slot's name in the turn; frame the person actually talking.
        var speakerRig = activeTurn is null ? null : _rigs.FirstOrDefault(r =>
            string.Equals(r.Name, activeTurn.SpeakerName, StringComparison.OrdinalIgnoreCase));
        if (speakerRig is not null && activeTurn is not null)
        {
            focusY = speakerRig.FocusY;
            if (string.Equals(activeTurn.Slot, "Right", StringComparison.OrdinalIgnoreCase)) rightPos = speakerRig.FocusPos;
            else leftPos = speakerRig.FocusPos;
        }
        _directorCam?.Update(timeSeconds, Math.Max(1.0, _job.DurationSeconds), activeTurn, _job.HasCharacters, leftPos, rightPos, activeMeme, focusY,
            activeScene?.StartSeconds);
    }

    /// <summary>
    /// Where a character stands this frame, worked out from the script alone (so any chunk of frames renders the same):
    /// someone who first appears mid-scene walks in from the nearer side of the set, and a <c>walking</c> or
    /// <c>running</c> line moves them toward the middle (or back to their own mark, on the next such line).
    /// </summary>
    private void ApplyBlocking(ArticulatedCharacterRig rig, double t, JobSceneRun? scene, Vector3 baseOffset)
    {
        rig.MarkOffset = baseOffset;
        rig.IsWalking = false;
        rig.IsRunning = false;
        if (scene is null || _job.Turns is not { Count: > 0 } turns) return;

        var home = rig.HomePos + baseOffset;
        var side = home.X < 0f ? -1f : home.X > 0f ? 1f : (rig.Name.Length % 2 == 0 ? 1f : -1f);
        var mark = baseOffset;

        // Walk-on entrance.
        if (scene.CharacterEntryAt is { Count: > 0 } entry && entry.TryGetValue(rig.Name, out var enterAt)
            && enterAt > scene.StartSeconds + 0.05)
        {
            const double walkIn = 1.5;
            var p = (float)Math.Clamp((t - enterAt) / walkIn, 0, 1);
            if (p < 1f)
            {
                var offstage = new Vector3(side * 5.2f - rig.HomePos.X, 0f, 0.6f);
                rig.MarkOffset = offstage.Lerp(baseOffset, SmoothStep(p));
                rig.IsWalking = true;
                rig.LookYawRad = -side * 1.35f;
                return;
            }
        }

        var own = turns
            .Where(x => !x.IsTitleHook
                && string.Equals(x.SpeakerName, rig.Name, StringComparison.OrdinalIgnoreCase)
                && x.StartSeconds >= scene.StartSeconds - 0.02 && x.StartSeconds < scene.EndSeconds
                && x.StartSeconds <= t)
            .OrderBy(x => x.StartSeconds);
        foreach (var turn in own)
        {
            var running = string.Equals(turn.Action, "running", StringComparison.OrdinalIgnoreCase);
            var walking = running || string.Equals(turn.Action, "walking", StringComparison.OrdinalIgnoreCase);
            if (!walking) continue;

            var target = mark == baseOffset
                ? baseOffset + new Vector3(-home.X * 0.62f, 0f, 0.55f - rig.HomePos.Z * 0.5f)
                : baseOffset;
            var dur = Math.Min(running ? 0.9 : 1.6, Math.Max(0.4, turn.EndSeconds - turn.StartSeconds));
            var p = (float)Math.Clamp((t - turn.StartSeconds) / dur, 0, 1);
            if (p < 1f)
            {
                rig.MarkOffset = mark.Lerp(target, SmoothStep(p));
                rig.IsWalking = true;
                rig.IsRunning = running;
                var dx = target.X - mark.X;
                rig.LookYawRad = MathF.Abs(dx) > 0.05f ? MathF.Sign(dx) * 1.2f : 0f;
                return;
            }
            mark = target;
        }
        rig.MarkOffset = mark;
    }

    /// <summary>A sideways (and forward) shift that takes a standing character out of any bed's footprint.</summary>
    private static Vector3 AvoidBeds(ArticulatedCharacterRig rig, List<(float Center, float Half)> beds, int alreadyMoved)
    {
        foreach (var (center, half) in beds)
        {
            if (Math.Abs(rig.HomePos.X - center) < 0.01f && rig.HomePos.Z > 0f) continue; // the sleeper themself
            var gap = rig.HomePos.X - center;
            if (MathF.Abs(gap) >= half + 0.35f) continue;
            // Step to the open side of the bed (toward stage centre) and a little downstage.
            var dir = center < 0f ? 1f : -1f;
            // Each displaced person gets their own spot further along, alternating depth so nobody hides another.
            var targetX = center + dir * (half + 0.55f + alreadyMoved * 0.95f);
            return new Vector3(targetX - rig.HomePos.X, 0f, alreadyMoved % 2 == 0 ? 0.7f : 0.1f);
        }
        return Vector3.Zero;
    }

    private static float SmoothStep(float p) => p * p * (3f - 2f * p);

    /// <summary>
    /// Sleep gag state from the script alone (so any chunk of frames renders the same): a character is asleep from
    /// their last <c>sleeping</c> line in this scene (or from the scene start, when their first line here is one)
    /// until they speak a line that is not one. Loud lines from others make the sleeper twitch, not wake.
    /// </summary>
    private (SleepState State, bool ShowBed) ResolveSleep(string name, double t, JobSceneRun? scene, JobTurn? activeTurn, bool isSpeaking)
    {
        if (_job.Turns is not { Count: > 0 } turns) return (SleepState.None, false);
        var from = scene?.StartSeconds ?? 0;
        var to = scene?.EndSeconds ?? double.MaxValue;
        var own = turns
            .Where(x => !x.IsTitleHook
                && string.Equals(x.SpeakerName, name, StringComparison.OrdinalIgnoreCase)
                && x.StartSeconds >= from - 0.02 && x.StartSeconds < to)
            .OrderBy(x => x.StartSeconds)
            .ToList();
        static bool IsSleep(JobTurn x) => string.Equals(x.Action, "sleeping", StringComparison.OrdinalIgnoreCase);
        static bool IsWake(JobTurn x) => string.Equals(x.Action, "wakingUp", StringComparison.OrdinalIgnoreCase);

        var showBed = own.Any(IsSleep);
        if (!showBed) return (SleepState.None, false);

        var last = own.LastOrDefault(x => x.StartSeconds <= t + 0.001);
        if (last is null)
            return (IsSleep(own[0]) ? SleepState.Asleep : SleepState.None, true);
        if (IsWake(last) && isSpeaking)
            return (SleepState.WakingUp, true);
        if (!IsSleep(last))
            return (SleepState.None, true);
        if (isSpeaking)
            return (SleepState.Asleep, true);

        var disturbed = activeTurn is not null
            && (activeTurn.ListenerAction is "wakingUp" or "shockedFall" or "hitReact"
                || activeTurn.Emotion is "angry" or "surprised");
        return (disturbed ? SleepState.Stirring : SleepState.Asleep, true);
    }
}
