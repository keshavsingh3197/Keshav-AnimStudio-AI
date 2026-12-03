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

    public void Update(
        double timeSeconds,
        double durationSeconds,
        JobTurn? activeTurn,
        bool hasCharacters,
        Vector3 leftCharPos,
        Vector3 rightCharPos,
        JobMemeCue? activeMeme,
        float speakerFocusY = 1.42f)
    {
        // Shots below were tuned for a standing head at 1.42; a lying or sitting speaker shifts them.
        var focusShift = speakerFocusY - 1.42f;
        var wideZ = _isVertical ? 7.85f : 5.45f;
        var closeZ = _isVertical ? 5.55f : 4.05f;

        var targetPos = new Vector3(0f, _isVertical ? 1.82f : 1.72f, wideZ);
        var targetLook = new Vector3(0f, 1.34f, 0f);
        var targetFov = _isVertical ? 44f : 40f;

        if (_enableDynamic && hasCharacters && activeTurn is { IsTitleHook: false })
        {
            var shot = (activeTurn.CameraShot ?? string.Empty).Trim().ToLowerInvariant();
            var isLeft = string.Equals(activeTurn.Slot, "Left", StringComparison.OrdinalIgnoreCase);
            var isRight = string.Equals(activeTurn.Slot, "Right", StringComparison.OrdinalIgnoreCase);

            if (shot.Contains("wide") || shot.Contains("two"))
            {
                targetPos = new Vector3(0f, 1.9f, wideZ + 0.45f);
                targetLook = new Vector3(0f, 1.35f, 0f);
                targetFov = _isVertical ? 46f : 42f;
            }
            else if (shot.Contains("low") || shot.Contains("hero"))
            {
                var speakerPos = isRight ? rightCharPos : leftCharPos;
                targetPos = new Vector3(speakerPos.X * 0.48f, 0.92f, closeZ + 0.35f);
                targetLook = new Vector3(speakerPos.X * 0.85f, 1.48f, speakerPos.Z);
                targetFov = 38f;
            }
            else if (isLeft || isRight)
            {
                var speakerPos = isRight ? rightCharPos : leftCharPos;
                var dirSign = isRight ? 1f : -1f;
                var tight = shot.Contains("close") || string.Equals(activeTurn.Emotion, "angry", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(activeTurn.Emotion, "shocked", StringComparison.OrdinalIgnoreCase);
                // Taller speakers (a giant's head is ~0.5 m higher) need the camera further back to stay in frame.
                var zDist = (tight ? closeZ - 0.55f : closeZ) + MathF.Max(0f, focusShift) * 2.2f;
                targetPos = new Vector3(speakerPos.X * 0.52f - dirSign * 0.32f, (tight ? 1.56f : 1.66f) + focusShift * 0.8f, zDist);
                targetLook = new Vector3(speakerPos.X * 0.86f, 1.42f + focusShift, speakerPos.Z);
                targetFov = tight ? 35f : (_isVertical ? 40f : 37f);
            }
        }
        else if (!hasCharacters)
        {
            var u = (float)(timeSeconds / Math.Max(1.0, durationSeconds));
            targetPos = new Vector3(MathF.Sin(u * MathF.Tau) * 1.4f, 2.2f + MathF.Cos(u * MathF.Tau) * 0.25f, wideZ - 0.4f);
            targetLook = new Vector3(0f, 1.4f, 0f);
        }

        // Gentle organic float so shots feel cinematic rather than frozen security-camera frames.
        var t = (float)timeSeconds;
        var swayX = MathF.Sin(t * 0.72f) * 0.06f;
        var swayY = MathF.Cos(t * 0.54f) * 0.04f;

        if (activeMeme is not null)
        {
            targetFov = MathF.Max(31f, targetFov - 4.5f);
            swayX += MathF.Sin(t * 42f) * 0.055f;
            swayY += MathF.Cos(t * 37f) * 0.045f;
        }
        else if (activeTurn is not null &&
                 (string.Equals(activeTurn.Action, "punching", StringComparison.OrdinalIgnoreCase)
                  || string.Equals(activeTurn.Action, "hitReact", StringComparison.OrdinalIgnoreCase)
                  || string.Equals(activeTurn.Action, "bangingGavel", StringComparison.OrdinalIgnoreCase)))
        {
            swayX += MathF.Sin(t * 48f) * 0.04f;
            swayY += MathF.Cos(t * 44f) * 0.03f;
        }

        const float blend = 0.14f;
        _currentPos = _currentPos.Lerp(targetPos + new Vector3(swayX, swayY, 0f), blend);
        _currentLook = _currentLook.Lerp(targetLook, blend * 1.15f);
        _currentFov = Mathf.Lerp(_currentFov, targetFov, blend);

        _camera.Position = _currentPos;
        _camera.Fov = _currentFov;
        _camera.LookAt(_currentLook, Vector3.Up);

        // Focus on the point the camera looks at; blur begins a little behind it so the whole body stays crisp.
        // Narrower FOV (tighter shot) means a stronger background blur, like a longer lens.
        var focusDistance = _currentPos.DistanceTo(_currentLook);
        var tightness = Math.Clamp((42f - _currentFov) / 8f, 0f, 1f);
        _currentBlur = Mathf.Lerp(_currentBlur, Mathf.Lerp(WideBlur, CloseBlur, tightness), blend);
        _dof.DofBlurFarDistance = focusDistance + 1.1f;
        _dof.DofBlurFarTransition = MathF.Max(1.5f, focusDistance * 0.9f);
        _dof.DofBlurAmount = _currentBlur;
    }
}
