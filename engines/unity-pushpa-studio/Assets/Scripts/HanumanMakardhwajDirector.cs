using UnityEngine;

namespace AnimStudio.HanumanMakardhwaj
{
    /// <summary>
    /// Runtime cinematic fight director for Hanuman Ji vs Makardhwaj (Gates of Patal Lok).
    /// Drives camera presets, auto-director cuts, impact shockwave VFX, camera shake,
    /// flickering Patal Lok braziers, and Makardhwaj water-skid sprays synchronized to the 5.5s fight cycle.
    /// Hotkeys: 1=Establishing  2=Clash Low-Angle  3=Hanuman Hero  4=Makardhwaj Hero  5=Auto-Director  Space=Pause  R=Replay
    /// </summary>
    public class HanumanMakardhwajDirector : MonoBehaviour
    {
        public Transform fightersRoot;
        public Transform hanumanAnchor;
        public Transform makardhwajAnchor;
        public Camera heroCamera;

        [Header("VFX & Atmosphere")]
        public ParticleSystem clashSparksGold;
        public ParticleSystem clashSparksCyan;
        public ParticleSystem skidWaterSpray;
        public Transform shockwaveRing;
        public Light clashFlashLight;
        public Light[] brazierLights;
        public float cycleDuration = 5.5f;

        private enum CamMode { Establishing = 0, ClashLow = 1, HanumanHero = 2, MakardhwajHero = 3, AutoDirector = 4 }
        private CamMode _mode = CamMode.AutoDirector;
        private bool _paused = false;
        private float _t = 0f;
        private bool _clashTriggered = false;
        private bool _skidTriggered = false;
        private Animation _legacyAnim;
        private Animator _animator;
        private Vector3 _hanBasePos = Vector3.zero;
        private Vector3 _makBasePos = Vector3.zero;
        private Quaternion _hanBaseRot = Quaternion.identity;
        private Quaternion _makBaseRot = Quaternion.identity;
        private bool _anchorsCached = false;

        private readonly Vector3 _posEst = new Vector3(0.0f, 1.85f, -6.4f);
        private readonly Vector3 _tgtEst = new Vector3(0.0f, 1.15f, 0.0f);

        private readonly Vector3 _posClash = new Vector3(0.55f, 0.92f, -3.35f);
        private readonly Vector3 _tgtClash = new Vector3(0.0f, 1.25f, 0.0f);

        private readonly Vector3 _posHan = new Vector3(-0.35f, 1.38f, -2.55f);
        private readonly Vector3 _tgtHan = new Vector3(1.18f, 1.25f, 0.0f);

        private readonly Vector3 _posMak = new Vector3(0.35f, 1.38f, -2.55f);
        private readonly Vector3 _tgtMak = new Vector3(-1.35f, 1.22f, 0.0f);

        private void Start()
        {
            if (heroCamera == null) heroCamera = GetComponent<Camera>();
            if (hanumanAnchor != null)
            {
                _hanBasePos = hanumanAnchor.localPosition;
                _hanBaseRot = hanumanAnchor.localRotation;
            }
            if (makardhwajAnchor != null)
            {
                _makBasePos = makardhwajAnchor.localPosition;
                _makBaseRot = makardhwajAnchor.localRotation;
            }
            _anchorsCached = (hanumanAnchor != null && makardhwajAnchor != null);
            if (fightersRoot != null)
            {
                _animator = fightersRoot.GetComponentInChildren<Animator>();
                _legacyAnim = fightersRoot.GetComponentInChildren<Animation>();
            }
            ResetCycle();
        }

        private void Update()
        {
            HandleInput();
            AnimateBraziers();

            if (!_paused)
            {
                _t += Time.deltaTime;
                if (_t >= cycleDuration)
                {
                    ResetCycle();
                }
            }

            // Trigger Clash VFX at t = 1.00s (Frame 24 / 24fps)
            if (_t >= 0.98f && !_clashTriggered)
            {
                _clashTriggered = true;
                if (clashSparksGold != null) clashSparksGold.Play();
                if (clashSparksCyan != null) clashSparksCyan.Play();
            }

            // Trigger Makardhwaj wet-stone skid spray at t = 1.60s (Frame 38)
            if (_t >= 1.60f && !_skidTriggered)
            {
                _skidTriggered = true;
                if (skidWaterSpray != null) skidWaterSpray.Play();
            }

            UpdateFighterChoreography();
            UpdateShockwaveAndFlash();
            UpdateCamera();
        }

        private void UpdateFighterChoreography()
        {
            if (!_anchorsCached) return;
            // Smooth 3-beat Father vs Son clash:
            //   0.0 - 0.98s: Lunging charge toward center
            //   0.98 - 1.55s: Locked weapon clash (hit-stop vibration)
            //   1.55 - 3.20s: Hanuman immovable pressure step; Makardhwaj skids back on wet stone
            //   3.20 - 5.50s: Mutual respect warrior guard standoff
            float hanX = 0f, makX = 0f, hanTilt = 0f, makTilt = 0f;
            if (_t < 0.98f)
            {
                float u = Mathf.SmoothStep(0f, 1f, _t / 0.98f);
                hanX = Mathf.Lerp(0.85f, 0.0f, u);
                makX = Mathf.Lerp(-0.85f, 0.0f, u);
                hanTilt = Mathf.Lerp(-8f, 6f, u);
                makTilt = Mathf.Lerp(8f, -6f, u);
            }
            else if (_t < 1.55f)
            {
                float vib = Mathf.Sin(Time.time * 65f) * 0.015f;
                hanX = vib;
                makX = -vib;
                hanTilt = 8f;
                makTilt = -8f;
            }
            else if (_t < 3.20f)
            {
                float u = Mathf.SmoothStep(0f, 1f, (_t - 1.55f) / 1.65f);
                hanX = Mathf.Lerp(0.0f, -0.35f, u);     // Hanuman steps forward immovable!
                makX = Mathf.Lerp(0.0f, -1.05f, u);     // Makardhwaj skids backward!
                hanTilt = Mathf.Lerp(8f, 4f, u);
                makTilt = Mathf.Lerp(-8f, -12f, u);
            }
            else
            {
                float u = Mathf.SmoothStep(0f, 1f, (_t - 3.20f) / 2.30f);
                hanX = Mathf.Lerp(-0.35f, 0.15f, u);
                makX = Mathf.Lerp(-1.05f, -0.35f, u);
                hanTilt = Mathf.Lerp(4f, 0f, u);
                makTilt = Mathf.Lerp(-12f, 0f, u);
            }

            hanumanAnchor.localPosition = _hanBasePos + new Vector3(hanX, 0f, 0f);
            makardhwajAnchor.localPosition = _makBasePos + new Vector3(makX, 0f, 0f);
            hanumanAnchor.localRotation = _hanBaseRot * Quaternion.Euler(0f, 0f, hanTilt);
            makardhwajAnchor.localRotation = _makBaseRot * Quaternion.Euler(0f, 0f, makTilt);
        }

        private void HandleInput()
        {
            if (Input.GetKeyDown(KeyCode.Alpha1)) _mode = CamMode.Establishing;
            if (Input.GetKeyDown(KeyCode.Alpha2)) _mode = CamMode.ClashLow;
            if (Input.GetKeyDown(KeyCode.Alpha3)) _mode = CamMode.HanumanHero;
            if (Input.GetKeyDown(KeyCode.Alpha4)) _mode = CamMode.MakardhwajHero;
            if (Input.GetKeyDown(KeyCode.Alpha5)) _mode = CamMode.AutoDirector;
            if (Input.GetKeyDown(KeyCode.Space))
            {
                _paused = !_paused;
                if (_animator != null) _animator.speed = _paused ? 0f : 1f;
            }
            if (Input.GetKeyDown(KeyCode.R)) ResetCycle();
        }

        private void ResetCycle()
        {
            _t = 0f;
            _clashTriggered = false;
            _skidTriggered = false;
            if (clashSparksGold != null) clashSparksGold.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            if (clashSparksCyan != null) clashSparksCyan.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            if (skidWaterSpray != null) skidWaterSpray.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            if (_animator != null)
            {
                _animator.Play(0, 0, 0f);
                _animator.speed = _paused ? 0f : 1f;
            }
            if (_legacyAnim != null && _legacyAnim.clip != null)
            {
                _legacyAnim.Rewind();
                _legacyAnim.Play();
            }
        }

        private void UpdateShockwaveAndFlash()
        {
            float dt = _t - 0.98f;
            if (shockwaveRing != null)
            {
                if (dt >= 0f && dt < 0.85f)
                {
                    float u = dt / 0.85f;
                    float scale = Mathf.Lerp(0.18f, 3.6f, 1f - Mathf.Pow(1f - u, 3f));
                    shockwaveRing.gameObject.SetActive(true);
                    shockwaveRing.localScale = new Vector3(scale, scale, 0.08f);
                    var rend = shockwaveRing.GetComponent<Renderer>();
                    if (rend != null && rend.material.HasProperty("_Color"))
                    {
                        Color c = rend.material.color;
                        c.a = Mathf.Lerp(0.95f, 0f, u);
                        rend.material.color = c;
                    }
                }
                else
                {
                    shockwaveRing.gameObject.SetActive(false);
                }
            }

            if (clashFlashLight != null)
            {
                if (dt >= 0f && dt < 0.65f)
                {
                    float u = dt / 0.65f;
                    clashFlashLight.intensity = Mathf.Lerp(14f, 0f, u * u);
                }
                else
                {
                    clashFlashLight.intensity = 0f;
                }
            }
        }

        private void AnimateBraziers()
        {
            if (brazierLights == null) return;
            float time = Time.time;
            for (int i = 0; i < brazierLights.Length; i++)
            {
                if (brazierLights[i] == null) continue;
                float flicker = 0.88f + 0.16f * Mathf.Sin(time * (7.5f + i * 1.9f)) + 0.08f * Mathf.Cos(time * (13.3f + i));
                brazierLights[i].intensity = 6.2f * flicker;
            }
        }

        private void UpdateCamera()
        {
            if (heroCamera == null) return;

            CamMode active = _mode;
            if (_mode == CamMode.AutoDirector)
            {
                if (_t < 0.90f) active = CamMode.Establishing;
                else if (_t < 2.35f) active = CamMode.ClashLow;
                else if (_t < 3.65f) active = CamMode.HanumanHero;
                else active = CamMode.Establishing;
            }

            Vector3 desiredPos = _posEst;
            Vector3 desiredTgt = _tgtEst;
            float desiredFov = 38f;

            switch (active)
            {
                case CamMode.Establishing:
                    desiredPos = _posEst + new Vector3(Mathf.Sin(_t * 0.45f) * 0.55f, 0.0f, 0.25f * Mathf.Sin(_t * 0.5f));
                    desiredTgt = _tgtEst;
                    desiredFov = 40f;
                    break;
                case CamMode.ClashLow:
                    desiredPos = _posClash + new Vector3(Mathf.Sin(_t * 0.8f) * 0.22f, 0f, -Mathf.Clamp01((_t - 0.98f) * 0.5f) * 0.35f);
                    desiredTgt = _tgtClash;
                    desiredFov = 34f;
                    break;
                case CamMode.HanumanHero:
                    desiredPos = _posHan;
                    desiredTgt = _tgtHan;
                    desiredFov = 30f;
                    break;
                case CamMode.MakardhwajHero:
                    desiredPos = _posMak;
                    desiredTgt = _tgtMak;
                    desiredFov = 30f;
                    break;
            }

            // Impact camera shake for 0.5s after clash
            float dt = _t - 0.98f;
            if (dt >= 0f && dt < 0.50f && !_paused)
            {
                float mag = 0.14f * (1f - dt / 0.50f);
                desiredPos += new Vector3(Mathf.Sin(Time.time * 78f) * mag, Mathf.Cos(Time.time * 66f) * mag * 0.7f, 0f);
            }

            heroCamera.transform.position = Vector3.Lerp(heroCamera.transform.position, desiredPos, Time.deltaTime * 4.5f);
            heroCamera.transform.LookAt(desiredTgt);
            heroCamera.fieldOfView = Mathf.Lerp(heroCamera.fieldOfView, desiredFov, Time.deltaTime * 4.0f);
        }

        private void OnGUI()
        {
            GUIStyle boxStyle = new GUIStyle(GUI.skin.box);
            boxStyle.fontSize = 12;
            boxStyle.normal.textColor = new Color(1f, 0.93f, 0.75f);

            GUILayout.BeginArea(new Rect(14, 14, 520, 44));
            GUILayout.BeginHorizontal(boxStyle);
            GUILayout.Label($"HANUMAN JI vs MAKARDHWAJ  |  {_t:0.0}s / {cycleDuration:0.0}s");
            if (GUILayout.Button(_paused ? "Play" : "Pause", GUILayout.Width(52)))
            {
                _paused = !_paused;
                if (_animator != null) _animator.speed = _paused ? 0f : 1f;
            }
            if (GUILayout.Button("Replay", GUILayout.Width(58))) ResetCycle();
            GUILayout.EndHorizontal();
            GUILayout.EndArea();

            GUILayout.BeginArea(new Rect(14, Screen.height - 46, 560, 36));
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("1: Gates")) _mode = CamMode.Establishing;
            if (GUILayout.Button("2: Clash")) _mode = CamMode.ClashLow;
            if (GUILayout.Button("3: Hanuman")) _mode = CamMode.HanumanHero;
            if (GUILayout.Button("4: Makardhwaj")) _mode = CamMode.MakardhwajHero;
            if (GUILayout.Button("5: Auto")) _mode = CamMode.AutoDirector;
            GUILayout.EndHorizontal();
            GUILayout.EndArea();
        }
    }
}
