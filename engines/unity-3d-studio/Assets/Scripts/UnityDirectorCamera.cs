using System;
using UnityEngine;

namespace AnimStudio.UnityStudio
{
    /// <summary>
    /// Multi-angle cinematic camera controller supporting establishing wide shots, over-the-shoulder tension,
    /// low dramatic hero angles, close-ups, crash zooms, and fight-impact camera shake.
    /// </summary>
    internal sealed class UnityDirectorCamera
    {
        private readonly Camera _camera;
        private readonly bool _isVertical;
        private readonly bool _enableDynamic;
        private readonly float _wideZ;
        private readonly float _closeZ;
        private Vector3 _currentPos;
        private Vector3 _currentLook;
        private float _currentFov;

        public UnityDirectorCamera(Camera camera, UnityRenderJob job)
        {
            _camera = camera;
            _isVertical = job.height > job.width;
            _enableDynamic = job.enableDynamicCamera;
            _wideZ = _isVertical ? 7.25f : 5.20f;
            _closeZ = _isVertical ? 4.85f : 3.65f;

            _currentPos = new Vector3(0f, _isVertical ? 1.78f : 1.68f, _wideZ);
            _currentLook = new Vector3(0f, 1.32f, 0f);
            _currentFov = _isVertical ? 44f : 40f;

            _camera.transform.position = _currentPos;
            _camera.transform.LookAt(_currentLook);
            _camera.fieldOfView = _currentFov;
        }

        public void Update(
            double timeSeconds,
            double durationSeconds,
            int fps,
            UnityTurn activeTurn,
            bool hasCharacters,
            Vector3 leftCharPos,
            Vector3 rightCharPos,
            float impactIntensity,
            bool memeActive)
        {
            var targetPos = new Vector3(0f, _isVertical ? 1.78f : 1.68f, _wideZ);
            var targetLook = new Vector3(0f, 1.32f, 0f);
            var targetFov = _isVertical ? 44f : 40f;

            if (_enableDynamic && hasCharacters && activeTurn != null && !activeTurn.isTitleHook)
            {
                var shot = (activeTurn.cameraShot ?? string.Empty).Trim().ToLowerInvariant();
                var act = (activeTurn.action ?? string.Empty).Trim().ToLowerInvariant();
                var emo = (activeTurn.emotion ?? string.Empty).Trim().ToLowerInvariant();
                var isRight = string.Equals(activeTurn.slot, "Right", StringComparison.OrdinalIgnoreCase);
                var isLeft = string.Equals(activeTurn.slot, "Left", StringComparison.OrdinalIgnoreCase);
                var speakerPos = isRight ? rightCharPos : leftCharPos;
                var dirSign = isRight ? 1f : -1f;

                if (shot.Contains("crash") || act == "punching" || act == "kicking" || act == "clubstrike")
                {
                    // Dynamic mid-clash framing keeping both attacker strike and defender stagger inside frame
                    targetPos = new Vector3(speakerPos.x * 0.12f, 1.42f, _closeZ + 0.85f);
                    targetLook = new Vector3(speakerPos.x * 0.08f, 1.24f, 0.15f);
                    targetFov = _isVertical ? 39f : 37f;
                }
                else if (shot.Contains("overshoulder") || shot.Contains("ots"))
                {
                    var listenerPos = isRight ? leftCharPos : rightCharPos;
                    targetPos = new Vector3(listenerPos.x * 0.92f - dirSign * 0.25f, 1.56f, listenerPos.z + 1.65f);
                    targetLook = new Vector3(speakerPos.x * 0.88f, 1.48f, speakerPos.z);
                    targetFov = _isVertical ? 37f : 34f;
                }
                else if (shot.Contains("low") || shot.Contains("hero"))
                {
                    targetPos = new Vector3(speakerPos.x * 0.42f, 0.88f, _closeZ + 0.25f);
                    targetLook = new Vector3(speakerPos.x * 0.82f, 1.46f, speakerPos.z);
                    targetFov = 37f;
                }
                else if (shot.Contains("wide") || shot.Contains("two"))
                {
                    targetPos = new Vector3(0f, 1.82f, _wideZ + 0.35f);
                    targetLook = new Vector3(0f, 1.30f, 0f);
                    targetFov = _isVertical ? 45f : 41f;
                }
                else if (isLeft || isRight)
                {
                    var tight = shot.Contains("close") || shot.Contains("reaction")
                        || emo == "angry" || emo == "shocked" || emo == "fierce";
                    var zDist = tight ? _closeZ - 0.35f : _closeZ + 0.25f;
                    targetPos = new Vector3(speakerPos.x * 0.50f - dirSign * 0.28f, tight ? 1.54f : 1.62f, zDist);
                    targetLook = new Vector3(speakerPos.x * 0.88f, 1.42f, speakerPos.z);
                    targetFov = tight ? (_isVertical ? 34f : 32f) : (_isVertical ? 39f : 36f);
                }
            }
            else if (!hasCharacters)
            {
                var u = (float)(timeSeconds / Math.Max(1.0, durationSeconds));
                targetPos = new Vector3(Mathf.Sin(u * Mathf.PI * 2f) * 1.25f, 2.05f + Mathf.Cos(u * Mathf.PI * 2f) * 0.2f, _wideZ - 0.3f);
                targetLook = new Vector3(0f, 1.35f, 0f);
            }

            var t = (float)timeSeconds;
            var swayX = Mathf.Sin(t * 0.85f) * 0.045f;
            var swayY = Mathf.Cos(t * 0.62f) * 0.032f;

            if (memeActive)
            {
                targetFov = Mathf.Max(30f, targetFov - 4.5f);
                swayX += Mathf.Sin(t * 42f) * 0.05f;
                swayY += Mathf.Cos(t * 37f) * 0.04f;
            }
            else if (impactIntensity > 0.05f)
            {
                targetFov = Mathf.Max(30f, targetFov - 3.5f * impactIntensity);
                swayX += Mathf.Sin(t * 53f) * 0.085f * impactIntensity;
                swayY += Mathf.Cos(t * 47f) * 0.068f * impactIntensity;
            }

            var alpha = 1f - Mathf.Exp(-8.5f / Mathf.Max(12, fps));
            _currentPos = Vector3.Lerp(_currentPos, targetPos, alpha);
            _currentLook = Vector3.Lerp(_currentLook, targetLook, alpha);
            _currentFov = Mathf.Lerp(_currentFov, targetFov, alpha);

            _camera.transform.position = _currentPos + new Vector3(swayX, swayY, 0f);
            _camera.transform.LookAt(_currentLook + new Vector3(swayX * 0.35f, swayY * 0.35f, 0f));
            _camera.fieldOfView = _currentFov;
        }
    }
}
