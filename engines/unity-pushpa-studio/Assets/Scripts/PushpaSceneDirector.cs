using System.Collections.Generic;
using UnityEngine;

namespace PushpaStudio
{
    /// <summary>
    /// Real-time C# Director for the Pushpa 2 Tirupati Cricket Tournament Stage in Unity 6.
    /// Drives cinematic camera shots (keys 1 / 2 / 3) and live rigged swagger/crowd animation.
    /// </summary>
    public class PushpaSceneDirector : MonoBehaviour
    {
        public Transform castRoot;
        public Camera heroCamera;

        [Header("Camera Shot Mode (1 = Hero Wide, 2 = Pushpa Portrait, 3 = Orbit)")]
        public int shotMode = 1;
        public float swaggerBpm = 120f;

        private Transform _pushpaHead;
        private Transform _pushpaSpine;
        private readonly List<Transform> _crowdHeads = new List<Transform>();
        private Quaternion _pushpaHeadBase = Quaternion.identity;
        private Quaternion _pushpaSpineBase = Quaternion.identity;
        private readonly List<Quaternion> _crowdHeadBases = new List<Quaternion>();

        private void Start()
        {
            if (heroCamera == null) heroCamera = Camera.main;
            if (castRoot == null) return;

            foreach (var t in castRoot.GetComponentsInChildren<Transform>(true))
            {
                if (t.name == "head")
                {
                    var p = t;
                    bool isPushpa = false;
                    while (p != null)
                    {
                        if (p.name.Contains("Pushpa")) { isPushpa = true; break; }
                        p = p.parent;
                    }
                    if (isPushpa && _pushpaHead == null)
                    {
                        _pushpaHead = t;
                        _pushpaHeadBase = t.localRotation;
                    }
                    else
                    {
                        _crowdHeads.Add(t);
                        _crowdHeadBases.Add(t.localRotation);
                    }
                }
                else if (t.name == "spine03" && _pushpaSpine == null)
                {
                    var p = t;
                    while (p != null)
                    {
                        if (p.name.Contains("Pushpa"))
                        {
                            _pushpaSpine = t;
                            _pushpaSpineBase = t.localRotation;
                            break;
                        }
                        p = p.parent;
                    }
                }
            }
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.Alpha1)) shotMode = 1;
            if (Input.GetKeyDown(KeyCode.Alpha2)) shotMode = 2;
            if (Input.GetKeyDown(KeyCode.Alpha3)) shotMode = 3;

            float t = Time.time;
            float beat = t * (swaggerBpm / 60f) * Mathf.PI * 2f;

            // Pushpa signature shoulder-up swagger & confident head nod
            if (_pushpaSpine != null)
            {
                float sway = Mathf.Sin(beat * 0.5f) * 3.5f;
                _pushpaSpine.localRotation = _pushpaSpineBase * Quaternion.Euler(Mathf.Abs(Mathf.Sin(beat * 0.5f)) * 2f, sway, 0f);
            }
            if (_pushpaHead != null)
            {
                _pushpaHead.localRotation = _pushpaHeadBase * Quaternion.Euler(Mathf.Sin(beat) * 3f, Mathf.Sin(beat * 0.5f) * 5f, 0f);
            }

            // Crowd cheering nods
            for (int i = 0; i < _crowdHeads.Count; i++)
            {
                if (_crowdHeads[i] == null) continue;
                float nod = Mathf.Sin(beat * 0.5f + i * 0.7f) * 3.5f;
                _crowdHeads[i].localRotation = _crowdHeadBases[i] * Quaternion.Euler(nod, 0f, 0f);
            }

            // Cinematic Camera Framing
            if (heroCamera == null) return;
            Vector3 targetPos;
            Vector3 lookAt;
            float fov;

            if (shotMode == 2)
            {
                targetPos = new Vector3(-0.05f, 1.54f, -1.35f);
                lookAt = new Vector3(-0.05f, 1.48f, 0.0f);
                fov = 34f;
            }
            else if (shotMode == 3)
            {
                float ang = Mathf.Sin(t * 0.4f) * 0.45f;
                targetPos = new Vector3(Mathf.Sin(ang) * 3.4f, 1.50f, -Mathf.Cos(ang) * 3.4f);
                lookAt = new Vector3(0.0f, 1.38f, 0.1f);
                fov = 38f;
            }
            else
            {
                // Shot 1: Exact 2.35:1 Tirupati Cricket Stage hero framing
                float push = Mathf.Sin(t * 0.35f) * 0.12f;
                targetPos = new Vector3(0.02f, 1.44f, -3.55f + push);
                lookAt = new Vector3(0.02f, 1.38f, 0.10f);
                fov = 34f;
            }

            heroCamera.transform.position = Vector3.Lerp(heroCamera.transform.position, targetPos, Time.deltaTime * 4f);
            heroCamera.transform.LookAt(lookAt);
            heroCamera.fieldOfView = Mathf.Lerp(heroCamera.fieldOfView, fov, Time.deltaTime * 4f);
        }
    }
}
