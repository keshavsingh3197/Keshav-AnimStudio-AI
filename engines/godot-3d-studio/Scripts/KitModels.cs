using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// Loads imported <c>.glb</c> models from the 3D Kit with Godot's own glTF importer (no plug-ins), fits them to a
/// real size and, for characters, drives their own animations frame-exactly from the timeline.
/// </summary>
internal static class KitModels
{
    /// <summary>Loads a binary glTF; null when the file is missing or not a valid model.</summary>
    public static Node3D? LoadGlb(string? path)
    {
        if (string.IsNullOrWhiteSpace(path) || !path.EndsWith(".glb", StringComparison.OrdinalIgnoreCase) || !File.Exists(path))
            return null;
        var doc = new GltfDocument();
        var state = new GltfState();
        var err = doc.AppendFromFile(path, state);
        if (err != Error.Ok)
        {
            GD.PushWarning($"[AnimStudio] Kit model could not be read ({err}): {Path.GetFileName(path)}");
            return null;
        }
        return doc.GenerateScene(state) as Node3D;
    }

    /// <summary>The model's bounds in its own space, from every mesh under it.</summary>
    public static Aabb Bounds(Node3D root)
    {
        Aabb? box = null;
        void Walk(Node n, Transform3D xf)
        {
            foreach (var child in n.GetChildren())
            {
                var cxf = child is Node3D c3 ? xf * c3.Transform : xf;
                if (child is MeshInstance3D mi && mi.Mesh is not null)
                {
                    var b = cxf * mi.Mesh.GetAabb();
                    box = box is { } a ? a.Merge(b) : b;
                }
                Walk(child, cxf);
            }
        }
        Walk(root, Transform3D.Identity);
        return box ?? new Aabb(Vector3.Zero, Vector3.One);
    }

    /// <summary>
    /// Wraps <paramref name="model"/> so it is <paramref name="size"/> metres tall (or across its longest side when
    /// <paramref name="byLongestSide"/>), centred on X/Z, with its base on the wrapper's origin or its centre there.
    /// </summary>
    public static Node3D Fit(Node3D model, float size, bool byLongestSide, bool centreVertically)
    {
        var wrapper = new Node3D { Name = "Kit_" + model.Name };
        wrapper.AddChild(model);
        var b = Bounds(model);
        var extent = byLongestSide ? MathF.Max(b.Size.X, MathF.Max(b.Size.Y, b.Size.Z)) : b.Size.Y;
        var k = extent > 1e-4f ? size / extent : 1f;
        model.Scale = Vector3.One * k;
        var centre = b.GetCenter();
        model.Position = new Vector3(-centre.X * k, centreVertically ? -centre.Y * k : -b.Position.Y * k, -centre.Z * k);
        return wrapper;
    }
}

/// <summary>
/// Plays an imported character's own animations by seeking to the timeline time each frame (never by real-time
/// playback), so every render chunk shows the same pose. Picks the clip by what the character is doing, and moves
/// the mouth and eyelids through blend shapes when the model has them (ARKit, VRoid, Ready Player Me names).
/// </summary>
internal sealed class KitCharacterAnimator
{
    private readonly AnimationPlayer? _player;
    private readonly string[] _clips;
    private readonly List<(MeshInstance3D Mesh, int Index)> _mouth = [];
    private readonly List<(MeshInstance3D Mesh, int Index)> _blink = [];
    private readonly List<(MeshInstance3D Mesh, int Index)> _smile = [];

    public KitCharacterAnimator(Node3D model)
    {
        _player = FindFirst<AnimationPlayer>(model);
        if (_player is not null)
        {
            _player.CallbackModeProcess = AnimationMixer.AnimationCallbackModeProcess.Manual;
            _clips = _player.GetAnimationList();
        }
        else
        {
            _clips = [];
        }

        foreach (var mi in FindAll<MeshInstance3D>(model))
        {
            if (mi.Mesh is not ArrayMesh am) continue;
            for (var i = 0; i < am.GetBlendShapeCount(); i++)
            {
                var n = am.GetBlendShapeName(i).ToString().ToLowerInvariant();
                if (n.Contains("jawopen") || n.Contains("mouthopen") || n.Contains("viseme_aa") || n.EndsWith("mth_a") || n == "a" || n == "aa")
                    _mouth.Add((mi, i));
                else if (n.Contains("blink") || n.Contains("eye_close") || n.Contains("eyesclosed") || n.EndsWith("eye_close"))
                    _blink.Add((mi, i));
                else if (n.Contains("mouthsmile") || n.Contains("smile") || n.Contains("joy") || n.EndsWith("mth_fun"))
                    _smile.Add((mi, i));
            }
        }
    }

    public bool HasClips => _clips.Length > 0;

    /// <summary>
    /// Poses the model for this frame and says whether its own clips covered it: a clip made for the action, or for a
    /// plain line an idle or talking clip. When they didn't, the caller lays the built-in gesture on top.
    /// </summary>
    public bool Update(float t, string act, bool speaking, float mouthOpen01, string emo)
    {
        var covered = false;
        if (_player is not null && _clips.Length > 0)
        {
            var (clip, fits) = PickClip(act, speaking);
            covered = fits;
            if (_player.CurrentAnimation != clip)
                _player.Play(clip);
            var len = (float)_player.GetAnimation(clip).Length;
            _player.Seek(len > 0.01f ? t % len : 0f, true);
        }

        foreach (var (m, i) in _mouth) m.SetBlendShapeValue(i, speaking ? Math.Clamp(mouthOpen01, 0f, 1f) : 0f);
        // A blink every few seconds, from the timeline alone.
        var phase = (t * 0.27f) % 1f;
        var blink = phase < 0.035f ? MathF.Sin(phase / 0.035f * MathF.PI) : 0f;
        foreach (var (m, i) in _blink) m.SetBlendShapeValue(i, blink);
        var smile = emo.Contains("happy") || emo.Contains("laugh") || act.Contains("laugh") ? 0.7f : 0f;
        foreach (var (m, i) in _smile) m.SetBlendShapeValue(i, smile);
        return covered;
    }

    private (string Clip, bool Fits) PickClip(string act, bool speaking)
    {
        string? Find(params string[] words)
        {
            foreach (var w in words)
                foreach (var c in _clips)
                    if (c.Contains(w, StringComparison.OrdinalIgnoreCase)) return c;
            return null;
        }

        string? byAction = null;
        if (act.Contains("run")) byAction = Find("run");
        else if (act.Contains("walk")) byAction = Find("walk");
        else if (act.Contains("wav")) byAction = Find("wave", "hello", "greet");
        else if (act.Contains("laugh")) byAction = Find("laugh");
        else if (act.Contains("point")) byAction = Find("point");
        else if (act.Contains("shrug")) byAction = Find("shrug");
        else if (act.Contains("pray") || act.Contains("namaste")) byAction = Find("pray", "namaste", "bow");
        else if (act.Contains("celebrat")) byAction = Find("cheer", "celebrat", "victory");
        else if (act.Contains("think")) byAction = Find("think");
        else if (act.Contains("shock") || act.Contains("doubletake")) byAction = Find("surprise", "shock", "react");
        else if (act.Contains("danc")) byAction = Find("dance");
        else if (act.Contains("sit")) byAction = Find("sit");

        if (byAction is not null) return (byAction, true);
        var plain = act.Length == 0 || act == "none" || act.Contains("idle") || act.Contains("talk");
        var general = (speaking ? Find("talk", "speak", "convers", "explain") : null) ?? Find("idle", "stand", "breath");
        return (general ?? _clips[0], plain && general is not null);
    }

    private static T? FindFirst<T>(Node n) where T : Node
    {
        foreach (var c in n.GetChildren())
        {
            if (c is T t) return t;
            if (FindFirst<T>(c) is { } found) return found;
        }
        return null;
    }

    private static IEnumerable<T> FindAll<T>(Node n) where T : Node
    {
        foreach (var c in n.GetChildren())
        {
            if (c is T t) yield return t;
            foreach (var d in FindAll<T>(c)) yield return d;
        }
    }
}
