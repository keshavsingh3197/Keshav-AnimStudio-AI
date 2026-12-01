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

            var rigs = new List<UnityCharacterRig>();
            var leftColor = UnityStageBuilder.ParseHex(job.palette.speakerAHex, new Color(0.22f, 0.74f, 0.97f));
            var rightColor = UnityStageBuilder.ParseHex(job.palette.speakerBHex, new Color(0.98f, 0.57f, 0.24f));
            var isVertical = height > width;
            if (job.hasCharacters && job.leftCharacter != null && job.rightCharacter != null)
            {
                var spread = isVertical ? 1.15f : 1.55f;
                rigs.Add(UnityCharacterRig.Build(root.transform, job.leftCharacter, leftColor, new Vector3(-spread, 0.13f, 0.18f), 22f));
                rigs.Add(UnityCharacterRig.Build(root.transform, job.rightCharacter, rightColor, new Vector3(spread, 0.13f, 0.18f), -22f));
                if (job.supportingCast != null)
                {
                    for (var i = 0; i < Mathf.Min(3, job.supportingCast.Count); i++)
                    {
                        var sx = (i - 1) * (isVertical ? 1.05f : 1.35f);
                        rigs.Add(UnityCharacterRig.Build(root.transform, job.supportingCast[i], Color.Lerp(leftColor, rightColor, 0.5f), new Vector3(sx, 0.13f, -0.95f), 0f));
                    }
                }
            }

            var camGo = new GameObject("DirectorCamera");
            camGo.transform.SetParent(root.transform, false);
            var cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = UnityStageBuilder.ParseHex(job.palette?.topBackdropHex, new Color(0.10f, 0.07f, 0.20f));
            cam.fieldOfView = isVertical ? 44f : 40f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 150f;
            var wideZ = isVertical ? 7.15f : 5.35f;
            cam.transform.position = new Vector3(0f, 1.75f, wideZ);
            cam.transform.LookAt(new Vector3(0f, 1.35f, 0f));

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

                    stage.Update(timeSec, activeScene, job);
                    for (var i = 0; i < rigs.Count; i++)
                    {
                        var rig = rigs[i];
                        var visible = true;
                        if (activeScene?.characterEntryAt != null && activeScene.characterEntryAt.TryGetValue(rig.Name, out var enterAt))
                            visible = timeSec >= enterAt - 0.05;
                        var speaking = activeTurn != null && string.Equals(activeTurn.speakerName, rig.Name, StringComparison.OrdinalIgnoreCase);
                        rig.UpdatePose(timeSec, visible, speaking, mouth,
                            speaking ? activeTurn?.action : activeTurn?.listenerAction,
                            speaking ? activeTurn?.emotion : activeTurn?.listenerEmotion,
                            speaking ? activeTurn?.speakerProp : activeTurn?.listenerProp,
                            i * 1.7f);
                    }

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
