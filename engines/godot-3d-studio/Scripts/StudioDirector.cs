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

        var leftColor = SceneColorUtility.ParseHex(_job.Palette.SpeakerAHex, new Color(0.22f, 0.74f, 0.97f));
        var rightColor = SceneColorUtility.ParseHex(_job.Palette.SpeakerBHex, new Color(0.98f, 0.57f, 0.24f));

        if (_job.HasCharacters && _job.LeftCharacter is not null && _job.RightCharacter is not null)
        {
            var isVertical = _job.Height > _job.Width;
            var spreadX = isVertical ? 0.92f : 1.50f;
            var left = CharacterRigBuilder.Build(_sceneRoot!, _job.LeftCharacter, leftColor, new Vector3(-spreadX, 0.13f, 0.18f), 20f);
            var right = CharacterRigBuilder.Build(_sceneRoot!, _job.RightCharacter, rightColor, new Vector3(spreadX, 0.13f, 0.18f), -20f);
            _rigs.Add(left);
            _rigs.Add(right);

            if (_job.SupportingCast is { Count: > 0 })
            {
                for (var i = 0; i < Math.Min(3, _job.SupportingCast.Count); i++)
                {
                    var sup = _job.SupportingCast[i];
                    var sx = (i - 1) * (isVertical ? 1.05f : 1.35f);
                    var rig = CharacterRigBuilder.Build(_sceneRoot!, sup, rightColor.Lerp(leftColor, 0.5f), new Vector3(sx, 0.13f, -0.95f), sx >= 0 ? -10f : 10f);
                    _rigs.Add(rig);
                }
            }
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

        for (var i = 0; i < _rigs.Count; i++)
        {
            var rig = _rigs[i];
            var isVisible = true;
            if (activeScene?.CharacterEntryAt is { Count: > 0 } entryAt && entryAt.TryGetValue(rig.Name, out var enterSec))
                isVisible = timeSeconds >= enterSec - 0.05;

            var isSpeaking = activeTurn is not null
                && !string.IsNullOrWhiteSpace(activeTurn.SpeakerName)
                && string.Equals(activeTurn.SpeakerName, rig.Name, StringComparison.OrdinalIgnoreCase);

            var action = isSpeaking ? activeTurn?.Action : activeTurn?.ListenerAction;
            var emotion = isSpeaking ? activeTurn?.Emotion : activeTurn?.ListenerEmotion;
            var prop = isSpeaking ? activeTurn?.SpeakerProp : activeTurn?.ListenerProp;

            rig.UpdatePose(
                timeSeconds,
                isVisible,
                isSpeaking,
                mouthOpen,
                action,
                emotion,
                prop,
                seedOffset: i * 1.7f);
        }

        var leftPos = _rigs.Count > 0 ? _rigs[0].HomePos : new Vector3(-1.2f, 0f, 0f);
        var rightPos = _rigs.Count > 1 ? _rigs[1].HomePos : new Vector3(1.2f, 0f, 0f);
        _directorCam?.Update(timeSeconds, Math.Max(1.0, _job.DurationSeconds), activeTurn, _job.HasCharacters, leftPos, rightPos, activeMeme);
    }
}
