# People tracker: design note

**Problem.** Video → Cartoon follows people in the browser: MediaPipe face and pose models
(`live-camera/vision-engine.ts`), then position matching in `buildFaceTracks`, plus a clothes and
hair colour check (`cartoon-look.ts`, #193). It still misses people, can swap person 1 and person 2,
and analyses at about 0.3× real time because the video has to play in the tab.

**Goal.** An optional service that gets the video and returns, for every analysed frame and every
person, a stable person id, the face box, 33 body keypoints, mouth open and blink. When the service
isn't there, the page uses the browser as before.

## Options

| | A. Ultralytics YOLO11-pose + BoT-SORT | B. MediaPipe (Python) + ByteTrack | **C. OpenMMLab YOLOX + RTMPose on ONNX Runtime, ByteTrack + re-ID (chosen)** |
|---|---|---|---|
| Detection | Strong (COCO) | BlazeFace/BlazePose: the same models the browser runs | YOLOX trained on **Human-Art**: photos *and* drawn, 3D and cartoon people |
| Keypoints | 17 COCO; no face landmarks, so mouth and blink need a second model | 33 pose points + 478-point face with blendshapes (exact jawOpen) | Halpe-26 body (COCO-17 + head, neck, feet) + 106 face points; mapped onto the 33 MediaPipe slots |
| Tracking | BoT-SORT with ReID, built in | Write it | ByteTrack association + appearance in matching + re-ID of returning people + an **offline merge** over the whole video (~250 lines, tested) |
| CPU speed (per frame, 2 people) | ~30–60 ms for pose, plus a face model | Fast per model, but multi-person pose is the weak point the browser already has | ~20 ms detect + ~5 ms per body + ~10 ms per face (4 threads, before contention) |
| GPU | PyTorch CUDA | Limited on desktop Linux | Same code with `onnxruntime-gpu` (CUDA EP picked automatically) |
| Licence | **AGPL-3.0** for code *and* weights; a network service must offer its source under AGPL, which doesn't fit this MIT repo, and a commercial licence costs money | Apache-2.0 | Apache-2.0 for the models (OpenMMLab) and ONNX Runtime (MIT); our tracker code is MIT |
| Image size | PyTorch: 1–2 GB | `mediapipe` brings jax, matplotlib and opencv-contrib | ~63 MB of models + onnxruntime + opencv-headless (~350 MB image) |
| Accuracy gain over today | Detection and tracking yes, face no | Mostly speed only | Detection, tracking and re-ID; face landmarks need a real-clip check (see below) |

**Why C.** It is the only option that is permissive end to end (A is AGPL), small and CPU-friendly
(Render has no GPU), and still a real step up from the browser: a stronger person detector that
also sees animated and drawn people, which this channel's templates often contain, and a tracker
that sees the whole video. The online pass handles crossings using looks. The offline pass joins
the pieces of a person who left and came back, which the browser's single online pass cannot do
well.

## How it fits

```
Video → Cartoon page ──GET /health (800 ms timeout)──▶ people tracker (Python, FastAPI)
      │  reachable & "use the tracker" on                    │ YOLOX-tiny (Human-Art) every 2nd frame
      │──POST /track (video body, JWT, region, fps)────────▶ │ RTMPose-s Halpe-26 per person
      │◀── NDJSON: progress … result                         │ RTMPose-t face-106 per seen face
      │                                                       │ ByteTrack + looks + re-ID + offline merge
      ▼
framesFromTracker → buildFaceTracks (keeps the service's ids) → voices, cast, render (unchanged)
      (otherwise: the browser analysis as before)
```

- **On by default.** Video → Cartoon checks the tracker's `/health` and uses it automatically
  whenever it answers. A checkbox under the upload box ("People tracker (on by default)") turns
  it off; the choice is kept in this browser. If the tracker isn't running, or stops partway, the
  browser analysis runs and the step note says so, with the command to start it:
  `npm run tracker` from the repo root (`run.bat` also opens it in its own tab).
- **Same data shape.** The service's frames become `FaceFrame`s with a `people` list carrying ids,
  so `buildFaceTracks`, talking, blinking, rigging, cut-aways and the cast picker are unchanged.
  The browser's look-based rejoin passes still run on top.
- **Auth.** The same family SSO token and the same validation as the .NET API (HS256, issuer,
  audience, `exp`, `sub`; shared key from the environment). No token, no tracking.
- **Where it runs.**
  - *Now: on the user's own computer* (`python -m app` or Docker). The hosted page reaches
    `http://localhost:5190`: Chrome's Private Network Access preflight is answered only for the
    studio's origins. It is free, uses the user's own CPU (or GPU), and the video never leaves
    the machine.
  - *Hosted, later, with your OK:* a separate Render web service from `services/people-tracker`
    (its own Dockerfile and `/health`). It is **not** in `render.yaml`: a useful instance is a
    paid plan (the `standard` plan's single CPU would be about as fast as the browser). A sidecar
    in the API container was rejected because it would share that CPU with x264 renders and mix
    two runtimes in one image.

## Measured

On the synthetic clip from `scripts/make_test_clip.py`: the two 3D characters from the repo's
own preview still, 20 s, 1280×720 at 30 fps, analysed at 15 fps. They walk towards each other,
one passes fully behind the other, they swap sides, then one walks out of the frame and back in.
Ground truth comes from the generator.

Machine: the dev laptop (i7-1260P, 4P+8E cores) **on battery**, Balanced power plan. Per-model
times on it swing by 3× from run to run, so read these numbers as a pessimistic floor:

| Run (20 s clip, 1280×720, analysed at 15 fps = 300 frames) | Total | × realtime |
|---|---|---|
| 8 threads, shared ONNX Runtime pool, detect every 2nd frame | **37.8 s** | 0.53× |
| 4 threads, one pool per model (before the fix) | 82.5 s | 0.24× |

| Stage (8 threads, shared pool) | ms per frame |
|---|---|
| Decode + resize | 5.7 |
| Person detector (YOLOX-tiny, every 2nd frame) | 34.6 |
| Body pose (RTMPose-s, all people) | 37.2 |
| Face landmarks (RTMPose-t, all faces) | 39.1 |
| Tracker + looks | 5.0 |

Single-model micro-benchmarks at 4 threads: detector 20 ms, body 5 ms per person, face 10 ms per
person. A GPU (`requirements-gpu.txt`) or a plugged-in laptop should be several times faster.

Id accuracy on the same clip (`scripts/benchmark.py`): every analysed frame of character 1 under
one id; character 2 under one id for all but the frames where it is fully hidden behind
character 1 or half out of the picture. The ghost pieces from the frame edge are dropped by the
minimum-frames rule. No swap at either crossing. Without the shared thread pool and the offline
pass, the same clip took 82 s and had extra ids.

**Not yet checked on real people.** The repo has no clip of real faces, and none was used. The
face model's mouth-open and blink scales are calibrated from geometry (inner-lip gap over mouth
width; eye aspect ratio) to match MediaPipe's jawOpen and eyeBlink ranges, and are unit-tested on
synthetic landmarks. They need one user-approved real clip to confirm. The 3D characters'
stylised faces are (correctly) rejected by the face model, so those people are followed by body,
with talking taken from the sound, as the browser already does for side-on people.

## Speed notes

- The three models share **one ONNX Runtime thread pool**. With a pool per model, the idle pools
  fight the busy one, and each frame took 3–6× longer than the models on their own.
- The detector runs on every 2nd analysed frame. In between, each person's box comes from their
  keypoints in the previous frame (mmpose's pose-tracking approach). New people are picked up
  within 2/15 s.
- Faces smaller than 22 px skip the face model: it can't read a mouth that small anyway.
- On a GPU, `requirements-gpu.txt` swaps in `onnxruntime-gpu`; nothing else changes.

## Follow-ups

- Validate mouth and blink on one real, user-approved clip, and tune the two scale constants in
  `app/keypoints.py` if needed.
- A learned re-ID embedding (OSNet, MIT) in place of the colour histogram, if crowds or
  look-alike clothes turn out to matter.
- A hosted instance, if wanted: a Render service plus its env vars (`TRACKER_JWT_SIGNING_KEY` as
  a secret) and `trackerUrl` pointing at it. This is a paid plan, so it needs your decision first.
