using Godot;

namespace AnimStudio.Godot3D;

internal sealed class DirectorCameraController
{
    private readonly Camera3D _camera;
    private readonly bool _isVertical;
    private readonly bool _enableDynamic;
    private Vector3 _currentPos;
    private Vector3 _currentLook;
    private float _currentFov;

    public Camera3D Camera => _camera;

    public DirectorCameraController(Camera3D camera, AnimStudioRenderJob job)
    {
        _camera = camera;
        _isVertical = job.Height > job.Width;
        _enableDynamic = job.EnableDynamicCamera;

        _currentPos = _isVertical ? new Vector3(0f, 1.85f, 7.85f) : new Vector3(0f, 1.75f, 5.45f);
        _currentLook = new Vector3(0f, 1.32f, 0f);
        _currentFov = _isVertical ? 45f : 41f;

        _camera.Position = _currentPos;
        _camera.Fov = _currentFov;
        _camera.Near = 0.05f;
        _camera.Far = 150f;

        // Film-style depth of field: the subject stays sharp and the set behind softens, stronger in close-ups.
        _dof = new CameraAttributesPractical
        {
            DofBlurFarEnabled = true,
            DofBlurNearEnabled = false,
            DofBlurAmount = WideBlur
        };
        _currentBlur = WideBlur;
        _camera.Attributes = _dof;
    }

    private const float WideBlur = 0.04f;
    private const float CloseBlur = 0.11f;
    private readonly CameraAttributesPractical _dof;
    private float _currentBlur;

    /// <summary>Framing families. A change of kind between turns is a hard cut; within a kind the camera glides.</summary>
    private enum ShotKind { None, Wide, Establishing, Drone, LowAngle, OverShoulder, PushIn, CrashZoom, Speaker }

    private int _lastTurnIndex = int.MinValue;
    private ShotKind _lastKind = ShotKind.None;

    private static ShotKind Classify(string shot) =>
        shot.Contains("establish") ? ShotKind.Establishing
        : shot.Contains("drone") || shot.Contains("overhead") || shot.Contains("aerial") ? ShotKind.Drone
        : shot.Contains("wide") || shot.Contains("two") ? ShotKind.Wide
        : shot.Contains("low") || shot.Contains("hero") ? ShotKind.LowAngle
        : shot.Contains("shoulder") ? ShotKind.OverShoulder
        : shot.Contains("push") || shot.Contains("reaction") ? ShotKind.PushIn
        : shot.Contains("crash") || shot.Contains("punch") ? ShotKind.CrashZoom
        : ShotKind.Speaker;

    private static float EaseInOut(float x)
    {
        x = Math.Clamp(x, 0f, 1f);
        return x * x * (3f - 2f * x);
    }

    public void Update(
        double timeSeconds,
        double durationSeconds,
        JobTurn? activeTurn,
        bool hasCharacters,
        Vector3 leftCharPos,
        Vector3 rightCharPos,
        JobMemeCue? activeMeme,
        float speakerFocusY = 1.42f,
        double? sceneStartSeconds = null)
    {
        // Shots below were tuned for a standing head at 1.42; a lying or sitting speaker shifts them.
        var focusShift = speakerFocusY - 1.42f;
        const float StandingFaceLift = 0.16f;
        var wideZ = _isVertical ? 7.85f : 5.45f;
        var closeZ = _isVertical ? 5.55f : 4.05f;

        var targetPos = new Vector3(0f, _isVertical ? 1.82f : 1.72f, wideZ);
        var targetLook = new Vector3(0f, 1.34f, 0f);
        var targetFov = _isVertical ? 44f : 40f;
        var kind = ShotKind.None;
        var t = (float)timeSeconds;
        var shake = 0f;

        if (_enableDynamic && hasCharacters && activeTurn is { IsTitleHook: false })
        {
            var shot = (activeTurn.CameraShot ?? string.Empty).Trim().ToLowerInvariant();
            var isLeft = string.Equals(activeTurn.Slot, "Left", StringComparison.OrdinalIgnoreCase);
            var isRight = string.Equals(activeTurn.Slot, "Right", StringComparison.OrdinalIgnoreCase);
            var speakerPos = isRight ? rightCharPos : leftCharPos;
            var listenerPos = isRight ? leftCharPos : rightCharPos;
            var dirSign = isRight ? 1f : -1f;
            var elapsed = (float)(timeSeconds - activeTurn.StartSeconds);
            var length = MathF.Max(0.5f, (float)(activeTurn.EndSeconds - activeTurn.StartSeconds));
            kind = Classify(shot);
            // Shots that frame one person fall back to the wide shot for narrator or unassigned lines.
            if (!isLeft && !isRight && kind is ShotKind.LowAngle or ShotKind.OverShoulder or ShotKind.PushIn
                    or ShotKind.CrashZoom or ShotKind.Speaker)
                kind = ShotKind.Wide;
            // Only a scene's opening line gets the crane-down; later establishing lines (walks, narration) hold wide.
            if (kind == ShotKind.Establishing
                && !(sceneStartSeconds is { } sceneStart && activeTurn.StartSeconds - sceneStart < 0.35))
                kind = ShotKind.Wide;

            var widePos = new Vector3(0f, 1.9f, wideZ + 0.45f);
            var wideLook = new Vector3(0f, 1.35f, 0f);
            var wideFov = _isVertical ? 46f : 42f;
            // Taller speakers (a giant's head is ~0.5 m higher) need the camera further back to stay in frame.
            // Adults now stand with their faces 0.16 m above the old 1.42 aim; only taller speakers back the camera off.
            var tallBack = MathF.Max(0f, focusShift - StandingFaceLift) * 2.2f;
            var speakerLook = new Vector3(speakerPos.X * 0.86f, 1.42f + focusShift, speakerPos.Z);

            switch (kind)
            {
                case ShotKind.Wide:
                    (targetPos, targetLook, targetFov) = (widePos, wideLook, wideFov);
                    break;

                case ShotKind.Establishing:
                {
                    // Drone-style crane: open high above the lane looking down, then settle into the wide shot.
                    var e = EaseInOut(elapsed / MathF.Min(3.2f, length));
                    var highPos = new Vector3(0f, 5.4f, wideZ + 3.4f);
                    var highLook = new Vector3(0f, 0.9f, -1.6f);
                    targetPos = highPos.Lerp(widePos, e);
                    targetLook = highLook.Lerp(wideLook, e);
                    targetFov = Mathf.Lerp(wideFov + 4f, wideFov, e);
                    break;
                }

                case ShotKind.Drone:
                {
                    // High, slowly orbiting look down onto both actors.
                    var centre = (leftCharPos + rightCharPos) / 2f;
                    var angle = 0.35f + elapsed * 0.07f;
                    targetPos = new Vector3(centre.X + MathF.Sin(angle) * 3.2f, 7.2f, centre.Z + MathF.Cos(angle) * 3.2f);
                    targetLook = new Vector3(centre.X, 0.8f, centre.Z);
                    targetFov = _isVertical ? 46f : 40f;
                    break;
                }

                case ShotKind.LowAngle:
                    targetPos = new Vector3(speakerPos.X * 0.48f, 0.92f, closeZ + 0.35f);
                    targetLook = new Vector3(speakerPos.X * 0.85f, 1.48f + focusShift, speakerPos.Z);
                    targetFov = 38f;
                    break;

                case ShotKind.OverShoulder:
                {
                    // A 3/4 "dirty single" from behind the listener's outer shoulder: the listener frames one edge and
                    // the speaker is the subject. The actors stand ~3 m apart, so the camera sits ~3 m back for both
                    // to fit; the aim leans toward the speaker. Portrait is too narrow for both, so it favours the speaker.
                    float side = MathF.Sign(listenerPos.X - speakerPos.X);
                    if (side == 0f) side = -dirSign;
                    targetPos = new Vector3(listenerPos.X + side * 0.3f, 1.62f + focusShift * 0.8f, listenerPos.Z + 3.0f + tallBack);
                    var speakerHead = new Vector3(speakerPos.X, 1.4f + focusShift, speakerPos.Z);
                    var listenerHead = new Vector3(listenerPos.X, 1.4f, listenerPos.Z);
                    targetLook = speakerHead.Lerp(listenerHead, _isVertical ? 0.15f : 0.42f);
                    targetFov = _isVertical ? 40f : 34f;
                    break;
                }

                case ShotKind.PushIn:
                {
                    // Slow dolly-in on the speaker across the whole line, from a medium to a tight framing.
                    var p = EaseInOut(elapsed / length);
                    var startPos = new Vector3(speakerPos.X * 0.52f - dirSign * 0.32f, 1.66f + focusShift * 0.8f, closeZ + tallBack);
                    var endPos = new Vector3(speakerPos.X * 0.62f - dirSign * 0.18f, 1.58f + focusShift * 0.8f, closeZ - 0.75f + tallBack);
                    targetPos = startPos.Lerp(endPos, p);
                    targetLook = speakerLook;
                    targetFov = Mathf.Lerp(_isVertical ? 40f : 37f, 28f, p);
                    break;
                }

                case ShotKind.CrashZoom:
                {
                    // Snap-zoom onto the face in a fifth of a second, with a jolt that dies away.
                    var z = EaseInOut(elapsed / 0.22f);
                    targetPos = new Vector3(speakerPos.X * 0.6f - dirSign * 0.2f, 1.56f + focusShift * 0.8f, closeZ - 0.4f + tallBack);
                    targetLook = speakerLook;
                    targetFov = Mathf.Lerp(38f, 22f, z);
                    shake = 0.07f * MathF.Exp(-elapsed * 5f);
                    break;
                }

                default:
                {
                    var tight = shot.Contains("close") || string.Equals(activeTurn.Emotion, "angry", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(activeTurn.Emotion, "shocked", StringComparison.OrdinalIgnoreCase);
                    var zDist = (tight ? closeZ - 0.55f : closeZ) + tallBack;
                    targetPos = new Vector3(speakerPos.X * 0.52f - dirSign * 0.32f, (tight ? 1.56f : 1.66f) + focusShift * 0.8f, zDist);
                    targetLook = speakerLook;
                    targetFov = tight ? 29f : (_isVertical ? 38f : 34f);
                    break;
                }
            }
        }
        else if (!hasCharacters)
        {
            var u = (float)(timeSeconds / Math.Max(1.0, durationSeconds));
            targetPos = new Vector3(MathF.Sin(u * MathF.Tau) * 1.4f, 2.2f + MathF.Cos(u * MathF.Tau) * 0.25f, wideZ - 0.4f);
            targetLook = new Vector3(0f, 1.4f, 0f);
        }

        // Handheld float: a few incommensurate sines read as an operator breathing, not a machine oscillating.
        var swayX = MathF.Sin(t * 0.72f) * 0.04f + MathF.Sin(t * 1.93f + 1.3f) * 0.012f;
        var swayY = MathF.Cos(t * 0.54f) * 0.03f + MathF.Sin(t * 2.41f + 0.4f) * 0.008f;
        var roll = MathF.Sin(t * 0.61f + 0.8f) * 0.0045f + MathF.Sin(t * 1.7f) * 0.0018f;
        if (shake > 0f)
        {
            swayX += MathF.Sin(t * 53f) * shake;
            swayY += MathF.Cos(t * 47f) * shake * 0.8f;
            roll += MathF.Sin(t * 41f) * shake * 0.15f;
        }

        if (activeMeme is not null)
        {
            targetFov = MathF.Max(31f, targetFov - 4.5f);
            swayX += MathF.Sin(t * 42f) * 0.055f;
            swayY += MathF.Cos(t * 37f) * 0.045f;
        }
        else if (activeTurn is not null && string.Equals(activeTurn.Action, "bangingGavel", StringComparison.OrdinalIgnoreCase))
        {
            swayX += MathF.Sin(t * 48f) * 0.04f;
            swayY += MathF.Cos(t * 44f) * 0.03f;
        }
        else if (activeTurn is not null
                 && StrikeTiming.SinceImpactFor(activeTurn.Action, (float)(timeSeconds - activeTurn.StartSeconds)) is >= 0f and var sinceHit)
        {
            // The frame jolts as each punch or kick lands and settles within a third of a second, instead of
            // shaking the whole line.
            var jolt = 0.06f * MathF.Exp(-sinceHit * 11f);
            swayX += MathF.Sin(t * 53f) * jolt;
            swayY += MathF.Cos(t * 47f) * jolt * 0.8f;
        }

        // Edit like a film: a new line in a different kind of shot is a hard cut, so the camera jumps straight to its
        // mark instead of swooping across the set. The first frame of a render (or chunk) also starts on its mark.
        // A crash zoom always cuts, even when two land back to back.
        // Gaps between lines (no active turn) glide rather than cut, so a short pause never flashes the wide shot.
        var isCut = _lastTurnIndex == int.MinValue;
        if (activeTurn is not null)
        {
            isCut |= activeTurn.Index != _lastTurnIndex && (kind != _lastKind || kind == ShotKind.CrashZoom);
            _lastTurnIndex = activeTurn.Index;
            _lastKind = kind;
        }
        else if (_lastTurnIndex == int.MinValue)
        {
            _lastTurnIndex = -1;
        }

        // Moving shots (crane, dolly, snap zoom) already animate their targets, so they follow them tightly.
        var blend = kind is ShotKind.Establishing or ShotKind.PushIn or ShotKind.CrashZoom or ShotKind.Drone ? 0.35f : 0.14f;
        var swayedTarget = targetPos + new Vector3(swayX, swayY, 0f);
        var tightness = Math.Clamp((42f - targetFov) / 8f, 0f, 1f);
        if (isCut)
        {
            _currentPos = swayedTarget;
            _currentLook = targetLook;
            _currentFov = targetFov;
            _currentBlur = Mathf.Lerp(WideBlur, CloseBlur, tightness);
        }
        else
        {
            _currentPos = _currentPos.Lerp(swayedTarget, blend);
            _currentLook = _currentLook.Lerp(targetLook, MathF.Min(1f, blend * 1.15f));
            _currentFov = Mathf.Lerp(_currentFov, targetFov, blend);
        }

        _camera.Position = _currentPos;
        _camera.Fov = _currentFov;
        _camera.LookAt(_currentLook, Vector3.Up);
        _camera.RotateObjectLocal(Vector3.Back, roll);

        // Focus on the point the camera looks at; blur begins a little behind it so the whole body stays crisp.
        // Narrower FOV (tighter shot) means a stronger background blur, like a longer lens.
        var focusDistance = _currentPos.DistanceTo(_currentLook);
        tightness = Math.Clamp((42f - _currentFov) / 8f, 0f, 1f);
        _currentBlur = Mathf.Lerp(_currentBlur, Mathf.Lerp(WideBlur, CloseBlur, tightness), blend);
        _dof.DofBlurFarDistance = focusDistance + 1.1f;
        _dof.DofBlurFarTransition = MathF.Max(1.5f, focusDistance * 0.9f);
        _dof.DofBlurAmount = _currentBlur;
    }
}
