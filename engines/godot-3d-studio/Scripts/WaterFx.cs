using Godot;

namespace AnimStudio.Godot3D;

/// <summary>
/// An overflowing-pipe water gag: a pipe spout gushes a stream that arcs to the ground, splashes, and floods a
/// spreading puddle with rippling, mirror-like water across the floor. It is triggered by a turn whose SfxCue is
/// "water" and runs until the scene ends.
///
/// Everything is a pure function of the render clock (seconds since the water started), never of engine frame time:
/// frames render in steps and in separate chunk processes, so engine particles would differ between renders and jump
/// at chunk boundaries. Droplets are computed from seeded ballistic arcs instead.
/// </summary>
internal sealed class WaterFx
{
    private const float Gravity = 9.8f;
    private const float SpoutSpeed = 1.9f;
    private const int StreamSegments = 12;
    private const int DropletCount = 140;
    private const float DropletLife = 0.6f;
    private const float FloorTop = 0.132f;

    private readonly Node3D _root;
    private readonly List<MeshInstance3D> _stream = [];
    private readonly ShaderMaterial _streamMat;
    private readonly ShaderMaterial _puddleMat;
    private readonly MeshInstance3D _pipe;
    private readonly MeshInstance3D _puddle;
    private readonly MultiMeshInstance3D _droplets;
    private Vector3 _spout;
    private Vector3 _impact;
    private float _fallTime;

    public WaterFx(Node3D parent)
    {
        _root = new Node3D { Name = "WaterFx", Visible = false };
        parent.AddChild(_root);

        _pipe = SceneColorUtility.AddMesh(_root, "DrainPipe",
            new CylinderMesh { TopRadius = 0.055f, BottomRadius = 0.055f, Height = 0.5f, RadialSegments = 16 },
            SceneColorUtility.CreatePbrMaterial(new Color(0.42f, 0.44f, 0.46f), 0.45f, 0.3f), Vector3.Zero);

        _streamMat = new ShaderMaterial { Shader = new Shader { Code = StreamShader } };
        var segmentMesh = new CylinderMesh { TopRadius = 0.06f, BottomRadius = 0.06f, Height = 1f, RadialSegments = 12, Rings = 1 };
        for (var i = 0; i < StreamSegments; i++)
        {
            var seg = SceneColorUtility.AddMesh(_root, $"Stream_{i}", segmentMesh, _streamMat, Vector3.Zero, castShadow: false);
            _stream.Add(seg);
        }

        // Opaque (cut-out edge) so screen-space reflections apply: the puddle mirrors actors and walls.
        _puddleMat = new ShaderMaterial { Shader = new Shader { Code = PuddleShader } };
        _puddle = SceneColorUtility.AddMesh(_root, "Puddle",
            new PlaneMesh { Size = new Vector2(14f, 14f), SubdivideWidth = 1, SubdivideDepth = 1 },
            _puddleMat, Vector3.Zero, castShadow: false);

        var dropletMat = SceneColorUtility.CreatePbrMaterial(new Color(0.82f, 0.90f, 1.0f, 0.8f), 0.05f,
            transparency: BaseMaterial3D.TransparencyEnum.Alpha);
        _droplets = new MultiMeshInstance3D
        {
            Name = "Droplets",
            CastShadow = GeometryInstance3D.ShadowCastingSetting.Off,
            MaterialOverride = dropletMat,
            Multimesh = new MultiMesh
            {
                TransformFormat = MultiMesh.TransformFormatEnum.Transform3D,
                Mesh = new SphereMesh { Radius = 0.022f, Height = 0.05f, RadialSegments = 8, Rings = 4 },
                InstanceCount = DropletCount
            }
        };
        _root.AddChild(_droplets);
    }

    /// <summary>Places the pipe mouth for the current set. The spout points toward the camera (+Z).</summary>
    public void SetSpout(Vector3 spout)
    {
        _spout = spout;
        _fallTime = MathF.Sqrt(2f * MathF.Max(0.05f, spout.Y - FloorTop) / Gravity);
        _impact = new Vector3(spout.X, FloorTop, spout.Z + SpoutSpeed * _fallTime);

        _pipe.Position = spout + new Vector3(0f, 0f, -0.22f);
        _pipe.RotationDegrees = new Vector3(90f, 0f, 0f);
        _puddle.Position = new Vector3(_impact.X, FloorTop + 0.004f, _impact.Z);
        _puddleMat.SetShaderParameter("centre", new Vector2(_impact.X, _impact.Z));
    }

    /// <param name="elapsed">Seconds since the water started, or null when it is off in this scene.</param>
    public void Update(float? elapsed)
    {
        _root.Visible = elapsed is >= 0f;
        if (elapsed is not { } e || e < 0f)
            return;

        // The stream's leading edge falls from the spout; after that the arc is complete and steady.
        var reach = Math.Clamp(e / _fallTime, 0f, 1f);
        for (var i = 0; i < StreamSegments; i++)
        {
            var t0 = i / (float)StreamSegments * reach * _fallTime;
            var t1 = (i + 1) / (float)StreamSegments * reach * _fallTime;
            var p0 = ArcPoint(t0);
            var p1 = ArcPoint(t1);
            var dir = p1 - p0;
            var len = dir.Length();
            var seg = _stream[i];
            seg.Visible = len > 0.001f;
            if (!seg.Visible) continue;
            var y = dir / len;
            var x = y.Cross(MathF.Abs(y.Y) < 0.99f ? Vector3.Up : Vector3.Right).Normalized();
            // The jet thins slightly as it falls and speeds up, like a real pour.
            var thickness = 1f - 0.35f * (i / (float)StreamSegments);
            seg.Transform = new Transform3D(new Basis(x * thickness, y * (len + 0.02f), x.Cross(y) * thickness), (p0 + p1) / 2f);
        }
        _streamMat.SetShaderParameter("flow_time", e);

        // The puddle spreads fast at first, then slows, and creeps down the lane toward the camera.
        var flooding = MathF.Max(0f, e - _fallTime);
        var radius = 0.15f + 3.4f * (1f - MathF.Exp(-flooding / 3.2f));
        _puddle.Visible = flooding > 0f;
        _puddleMat.SetShaderParameter("radius", radius);
        _puddleMat.SetShaderParameter("flow_time", e);

        UpdateDroplets(flooding);
    }

    private Vector3 ArcPoint(float t) =>
        _spout + new Vector3(0f, -0.5f * Gravity * t * t, SpoutSpeed * t);

    /// <summary>
    /// Splash droplets from the impact point. Each droplet loops on its own phase; each loop (epoch) draws a new
    /// seeded launch velocity, so the splash never visibly repeats but is identical every time it is rendered.
    /// </summary>
    private void UpdateDroplets(float flooding)
    {
        var mm = _droplets.Multimesh;
        for (var i = 0; i < DropletCount; i++)
        {
            var phase = Hash(i, 0) * DropletLife;
            var clock = flooding + phase;
            var epoch = (int)MathF.Floor(clock / DropletLife);
            var tau = clock - epoch * DropletLife;
            if (flooding <= 0f || clock < DropletLife)
            {
                mm.SetInstanceTransform(i, new Transform3D(Basis.Identity.Scaled(Vector3.Zero), _impact));
                continue;
            }

            var angle = Hash(i, epoch * 3 + 1) * MathF.Tau;
            var outward = 0.5f + Hash(i, epoch * 3 + 2) * 1.4f;
            var up = 1.0f + Hash(i, epoch * 3 + 3) * 1.8f;
            // Splashes kick forward more than back: the jet arrives moving toward the camera.
            var v = new Vector3(MathF.Cos(angle) * outward, up, MathF.Sin(angle) * outward * 0.7f + 0.45f);
            var pos = _impact + new Vector3(v.X * tau, v.Y * tau - 0.5f * Gravity * tau * tau, v.Z * tau);
            var scale = pos.Y < FloorTop ? 0f : 1f - 0.6f * (tau / DropletLife);
            mm.SetInstanceTransform(i, new Transform3D(Basis.Identity.Scaled(new Vector3(scale, scale * 1.4f, scale)), pos));
        }
    }

    private static float Hash(int a, int b)
    {
        unchecked
        {
            var h = (uint)(a * 374761393 + b * 668265263 + 0x5bd1e995);
            h = (h ^ (h >> 13)) * 1274126177u;
            h ^= h >> 16;
            return (h & 0xFFFFFF) / (float)0x1000000;
        }
    }

    private const string StreamShader = """
        shader_type spatial;
        render_mode blend_mix, depth_draw_opaque, cull_disabled;
        uniform float flow_time;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }

        void fragment() {
            // Streaks race down the jet; the rim is brighter, like light caught in falling water.
            float streak = noise(vec2(UV.x * 10.0, UV.y * 3.0 + flow_time * 6.0));
            float rim = pow(1.0 - abs(dot(NORMAL, VIEW)), 2.0);
            ALBEDO = mix(vec3(0.55, 0.68, 0.78), vec3(0.92, 0.97, 1.0), streak * 0.6 + rim * 0.4);
            ALPHA = 0.45 + 0.3 * streak + 0.25 * rim;
            ROUGHNESS = 0.05;
            SPECULAR = 0.9;
        }
        """;

    private const string PuddleShader = """
        shader_type spatial;
        render_mode cull_disabled;
        uniform float flow_time;
        uniform float radius = 0.2;
        uniform vec2 centre;
        varying vec3 world_pos;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }

        void vertex() {
            world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
        }

        void fragment() {
            vec2 d = world_pos.xz - centre;
            // Water runs down the lane toward the camera, so the pool stretches along +Z.
            vec2 stretched = vec2(d.x, d.y > 0.0 ? d.y * 0.55 : d.y * 1.4);
            float dist = length(stretched);
            float edge = radius * (0.78 + 0.4 * noise(world_pos.xz * 1.1) + 0.12 * noise(world_pos.xz * 4.0));
            if (dist > edge) discard;

            // Concentric ripples from the impact plus slow drifting surface noise.
            float r = length(d);
            vec2 dir = r > 0.001 ? d / r : vec2(0.0);
            float ring = sin(r * 26.0 - flow_time * 10.0) * exp(-r * 1.1);
            float n1 = noise(world_pos.xz * 5.0 + vec2(flow_time * 0.7, flow_time * 0.3));
            float n2 = noise(world_pos.xz * 9.0 - vec2(flow_time * 0.4, -flow_time * 0.8));
            vec2 slope = dir * ring * 0.22 + (vec2(n1, n2) - 0.5) * 0.18;
            NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);

            // Wet, dark and mirror-smooth; a thin bright wet line where the water's edge meets the dry floor.
            float shore = smoothstep(edge - 0.08, edge, dist);
            ALBEDO = mix(vec3(0.05, 0.07, 0.08), vec3(0.18, 0.20, 0.21), shore);
            ROUGHNESS = mix(0.03, 0.25, shore);
            METALLIC = 0.0;
            SPECULAR = 0.9;
        }
        """;
}
