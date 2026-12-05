using System;
using System.Collections.Generic;
using System.IO;
using System.Net.Sockets;
using Newtonsoft.Json;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace AnimStudio.UnityStudio
{
    public static class BatchRenderer
    {
        public static void Run()
        {
            try
            {
                RunCore();
                EditorApplication.Exit(0);
            }
            catch (Exception ex)
            {
                Debug.LogError("[ANIMSTUDIO_UNITY_ERROR] " + ex);
                EditorApplication.Exit(1);
            }
        }

        private static void RunCore()
        {
            var args = Environment.GetCommandLineArgs();
            string jobPath = null;
            string backdropsDir = null;
            string outPngDir = null;
            int pipePort = 0;

            for (var i = 0; i < args.Length; i++)
            {
                if ((args[i] == "--animstudio-job" || args[i] == "--job") && i + 1 < args.Length)
                    jobPath = args[++i];
                else if (args[i] == "--backdrops" && i + 1 < args.Length)
                    backdropsDir = args[++i];
                else if (args[i] == "--out-png" && i + 1 < args.Length)
                    outPngDir = args[++i];
                else if (args[i] == "--pipe-port" && i + 1 < args.Length)
                    int.TryParse(args[++i], out pipePort);
            }

            if (string.IsNullOrWhiteSpace(jobPath) || !File.Exists(jobPath))
                throw new FileNotFoundException("AnimStudio Unity batch job JSON not found.", jobPath);

            var job = JsonConvert.DeserializeObject<UnityRenderJob>(File.ReadAllText(jobPath)) ?? new UnityRenderJob();
            var width = Mathf.Max(64, job.width);
            var height = Mathf.Max(64, job.height);
            var fps = Mathf.Clamp(job.fps <= 0 ? 24 : job.fps, 12, 30);
            var startFrame = Mathf.Max(0, job.startFrame);
            var endFrame = Mathf.Clamp(job.endFrame <= 0 ? job.totalFrames : job.endFrame, startFrame, Mathf.Max(1, job.totalFrames));

            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var root = new GameObject("AnimStudioUnityRoot");

            var stage = new UnityStageBuilder(root);
            stage.Initialize(job, backdropsDir);

            var isActionDrama = UnityStageBuilder.IsIndustrialFightHint(job.theme, job);
            var floorY = isActionDrama ? 0.0f : 0.12f;

            var rigs = new List<UnityCharacterRig>();
            var leftColor = UnityStageBuilder.ParseHex(job.palette.speakerAHex, new Color(0.22f, 0.74f, 0.97f));
            var rightColor = UnityStageBuilder.ParseHex(job.palette.speakerBHex, new Color(0.98f, 0.57f, 0.24f));
            var isVertical = height > width;
            if (job.hasCharacters && job.leftCharacter != null && job.rightCharacter != null)
            {
                var spread = isVertical ? 1.12f : 1.52f;
                rigs.Add(UnityCharacterRig.Build(root.transform, job.leftCharacter, leftColor, new Vector3(spread, floorY, 0.18f), -22f, isActionDrama));
                rigs.Add(UnityCharacterRig.Build(root.transform, job.rightCharacter, rightColor, new Vector3(-spread, floorY, 0.18f), 22f, isActionDrama));
                if (job.supportingCast != null)
                {
                    // Up to ten supporting characters (the script parser's limit): five across a back row, the rest
                    // in a far row set in its gaps.
                    var count = Mathf.Min(10, job.supportingCast.Count);
                    var nearCount = Mathf.Min(5, count);
                    var farCount = count - nearCount;
                    var spacing = isVertical ? (nearCount > 3 ? 0.78f : 1.05f) : (nearCount > 3 ? 1.1f : 1.35f);
                    for (var i = 0; i < count; i++)
                    {
                        var far = i >= nearCount;
                        var k = far ? i - nearCount : i;
                        var sx = far ? (k - (farCount - 1) / 2f) * spacing : (k - (nearCount - 1) / 2f) * spacing;
                        var sz = far ? -2.15f : nearCount > 3 && i % 2 == 1 ? -1.55f : -0.95f;
                        rigs.Add(UnityCharacterRig.Build(root.transform, job.supportingCast[i], Color.Lerp(leftColor, rightColor, 0.5f), new Vector3(sx, floorY, sz), 0f, isActionDrama));
                    }
                }
            }

            var camGo = new GameObject("DirectorCamera");
            camGo.tag = "MainCamera";
            camGo.transform.SetParent(root.transform, false);
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = UnityStageBuilder.ParseHex(
                job.palette?.topBackdropHex,
                isActionDrama ? new Color(0.08f, 0.10f, 0.11f) : new Color(0.10f, 0.07f, 0.20f));
            cam.fieldOfView = isVertical ? 44f : 40f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 150f;
            var directorCam = new UnityDirectorCamera(cam, job);

            var rt = new RenderTexture(width, height, 24, RenderTextureFormat.ARGB32);
            var tex = new Texture2D(width, height, TextureFormat.RGBA32, false);
            cam.targetTexture = rt;

            if (!string.IsNullOrWhiteSpace(outPngDir))
                Directory.CreateDirectory(outPngDir);

            TcpClient tcp = null;
            NetworkStream netStream = null;
            byte[] flipped = null;
            var rowBytes = width * 4;
            if (pipePort > 0)
            {
                tcp = new TcpClient("127.0.0.1", pipePort);
                netStream = tcp.GetStream();
                flipped = new byte[height * rowBytes];
            }

            try
            {
                for (var frame = startFrame; frame < endFrame; frame++)
                {
                    var timeSec = frame / (double)fps;
                    var mouth = job.speechEnvelope != null && job.speechEnvelope.Length > 0
                        ? job.speechEnvelope[Mathf.Clamp(frame, 0, job.speechEnvelope.Length - 1)]
                        : 0.45f;

                    UnityTurn activeTurn = null;
                    if (job.turns != null)
                    {
                        foreach (var turn in job.turns)
                        {
                            if (!turn.isTitleHook && timeSec >= turn.startSeconds && timeSec <= turn.endSeconds)
                            {
                                activeTurn = turn;
                                break;
                            }
                        }
                    }

                    UnitySceneRun activeScene = null;
                    if (job.sceneRuns != null)
                    {
                        foreach (var s in job.sceneRuns)
                        {
                            if (timeSec >= s.startSeconds - 0.02 && timeSec < s.endSeconds)
                            {
                                activeScene = s;
                                break;
                            }
                        }
                    }

                    var memeActive = false;
                    if (job.memeCues != null)
                    {
                        foreach (var m in job.memeCues)
                        {
                            if (timeSec >= m.startSeconds && timeSec <= m.startSeconds + Math.Max(0.4, m.seconds))
                            {
                                memeActive = true;
                                break;
                            }
                        }
                    }

                    for (var i = 0; i < rigs.Count; i++)
                    {
                        var rig = rigs[i];
                        var visible = true;
                        // With a big cast, a supporting character who isn't in this scene stays off set.
                        if (i >= 2 && activeScene?.activeCharacters != null && activeScene.activeCharacters.Count > 0
                            && !activeScene.activeCharacters.Exists(n => string.Equals(n, rig.Name, StringComparison.OrdinalIgnoreCase)))
                            visible = false;
                        if (activeScene?.characterEntryAt != null && activeScene.characterEntryAt.TryGetValue(rig.Name, out var enterAt))
                            visible = visible && timeSec >= enterAt - 0.05;
                        var speaking = activeTurn != null && string.Equals(activeTurn.speakerName, rig.Name, StringComparison.OrdinalIgnoreCase);
                        rig.UpdatePose(timeSec, visible, speaking, mouth,
                            speaking ? activeTurn?.action : activeTurn?.listenerAction,
                            speaking ? activeTurn?.emotion : activeTurn?.listenerEmotion,
                            speaking ? activeTurn?.speakerProp : activeTurn?.listenerProp,
                            i * 1.7f);
                    }

                    var impactIntensity = Mathf.Max(
                        UnityCharacterRig.ComputeCombatImpact(timeSec, activeTurn?.action),
                        UnityCharacterRig.ComputeCombatImpact(timeSec, activeTurn?.listenerAction));
                    var leftPos = rigs.Count > 0 ? rigs[0].WorldPosition : new Vector3(-1f, floorY, 0.18f);
                    var rightPos = rigs.Count > 1 ? rigs[1].WorldPosition : new Vector3(1f, floorY, 0.18f);
                    var clashCenter = (leftPos + rightPos) * 0.5f + new Vector3(0f, 1.25f, 0.12f);

                    stage.Update(timeSec, activeScene, job, impactIntensity, clashCenter);
                    directorCam.Update(timeSec, job.durationSeconds, fps, activeTurn, rigs.Count > 0, leftPos, rightPos, impactIntensity, memeActive);

                    RenderTexture.active = rt;
                    cam.Render();
                    tex.ReadPixels(new Rect(0, 0, width, height), 0, 0, false);
                    tex.Apply(false, false);

                    if (!string.IsNullOrWhiteSpace(outPngDir))
                    {
                        File.WriteAllBytes(Path.Combine(outPngDir, $"frame_{frame:D6}.png"), tex.EncodeToPNG());
                    }
                    else if (netStream != null && flipped != null)
                    {
                        var raw = tex.GetRawTextureData();
                        for (var y = 0; y < height; y++)
                            Buffer.BlockCopy(raw, (height - 1 - y) * rowBytes, flipped, y * rowBytes, rowBytes);
                        netStream.Write(flipped, 0, flipped.Length);
                    }
                }
                netStream?.Flush();
            }
            finally
            {
                netStream?.Dispose();
                tcp?.Dispose();
                RenderTexture.active = null;
                cam.targetTexture = null;
                UnityEngine.Object.DestroyImmediate(rt);
                UnityEngine.Object.DestroyImmediate(tex);
            }
        }
    }
}
