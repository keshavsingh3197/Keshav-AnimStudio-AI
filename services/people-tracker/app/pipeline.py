"""
One video in, everyone in it out: per analysed frame, per person, a stable id, the face (box,
roll, mouth open, blink), the 33 body landmarks and the person's look.

The video is read once, start to end, at `fps` frames a second (decoding is cheap next to the
models, so frames in between are only grabbed, not converted). Coordinates are 0-1 of `region`
(the part of the picture the browser chose to analyse), like the browser's own analysis.
"""
from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Callable

import cv2
import numpy as np

from . import appearance, keypoints
from .tracker import Observation, PeopleTracker, TrackerOptions, merge_tracklets

# Frames are scaled down to this long side before the models see them; the detector looks at
# 416 px anyway, and the pose crops are sharp enough at this size.
WORK_SIDE = 1280
MAX_PEOPLE = 8
# Faces smaller than this (pixels, in the work frame) are too small for the face model to read a
# mouth or a blink; those people are followed by their bodies only.
MIN_FACE_SIDE = 22
# A person seen in fewer analysed frames than this is a false detection or a glimpse (a body cut
# by the frame edge); dropped, like ByteTrack's minimum hits.
MIN_TRACK_FRAMES = 5


class VideoError(Exception):
    """The upload is not a video this service will analyse. The message is safe to show."""


@dataclass(frozen=True)
class Region:
    x: float = 0.0
    y: float = 0.0
    w: float = 1.0
    h: float = 1.0


@dataclass
class Limits:
    max_seconds: int
    max_side: int


def probe(path: str, limits: Limits) -> tuple[cv2.VideoCapture, float, int, int, int]:
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise VideoError("This file could not be read as a video. Upload an MP4 or WebM file.")
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0)
    count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    if not (1 <= fps <= 240) or width <= 0 or height <= 0:
        cap.release()
        raise VideoError("This file has no readable picture. Upload an MP4 or WebM file.")
    if max(width, height) > limits.max_side:
        cap.release()
        raise VideoError(f"The video is larger than {limits.max_side} pixels on a side.")
    if count > 0 and count / fps > limits.max_seconds + 0.5:
        cap.release()
        raise VideoError(f"The video is longer than {limits.max_seconds} seconds.")
    return cap, fps, count, width, height


def _round(v: float) -> float:
    return round(float(v), 4)


def track_video(
    models,
    path: str,
    limits: Limits,
    fps: int = 15,
    region: Region = Region(),
    on_progress: Callable[[float], None] | None = None,
    is_cancelled: Callable[[], bool] | None = None,
    tracker_options: TrackerOptions | None = None,
    detect_every: int = 2,
) -> dict:
    """
    `detect_every`: run the person detector on every n-th analysed frame; in between, each person's
    box comes from their keypoints in the previous frame (people move little in 1/15 s). New people
    are picked up at the next detector frame.
    """
    cap, src_fps, count, width, height = probe(path, limits)
    started = time.perf_counter()
    timings = {"decode": 0.0, "detect": 0.0, "body": 0.0, "face": 0.0, "track": 0.0}
    try:
        rx, ry = int(round(region.x * width)), int(round(region.y * height))
        rw = max(16, min(width - rx, int(round(region.w * width))))
        rh = max(16, min(height - ry, int(round(region.h * height))))
        scale = min(1.0, WORK_SIDE / max(rw, rh))
        ww, wh = max(16, int(round(rw * scale))), max(16, int(round(rh * scale)))

        step = max(1, int(round(src_fps / max(1, min(fps, 30)))))
        tracker = PeopleTracker(tracker_options)
        carried: np.ndarray | None = None
        observations: list[Observation] = []
        frames: list[dict] = []
        index = -1
        duration = count / src_fps if count > 0 else 0.0
        while True:
            if is_cancelled and is_cancelled():
                break
            t0 = time.perf_counter()
            if not cap.grab():
                break
            index += 1
            t = index / src_fps
            if t > limits.max_seconds + 0.5:
                raise VideoError(f"The video is longer than {limits.max_seconds} seconds.")
            if index % step:
                timings["decode"] += time.perf_counter() - t0
                continue
            ok, frame = cap.retrieve()
            if not ok or frame is None:
                break
            frame = frame[ry:ry + rh, rx:rx + rw]
            if scale < 1.0:
                frame = cv2.resize(frame, (ww, wh), interpolation=cv2.INTER_AREA)
            timings["decode"] += time.perf_counter() - t0

            detect = carried is None or len(frames) % max(1, detect_every) == 0
            result, carried = _analyse(models, tracker, frame, t, timings, None if detect else carried, observations)
            frames.append(result)
            if on_progress and duration > 0 and len(frames) % 5 == 0:
                on_progress(min(1.0, t / duration))
    finally:
        cap.release()

    t0 = time.perf_counter()
    frames = relabel(frames, merge_tracklets(observations))
    timings["track"] += time.perf_counter() - t0
    elapsed = time.perf_counter() - started
    analysed = len(frames)
    return {
        "width": width,
        "height": height,
        "region": {"x": region.x, "y": region.y, "w": region.w, "h": region.h},
        "aspect": _round(ww / wh),
        "fps": _round(src_fps / step),
        "duration": _round(index / src_fps if index >= 0 else 0.0),
        "frames": frames,
        "stats": {
            "framesAnalysed": analysed,
            "seconds": round(elapsed, 2),
            "msPerFrame": {k: round(v * 1000 / max(1, analysed), 1) for k, v in timings.items()},
            "providers": list(getattr(models, "providers", [])),
        },
    }


def _keypoint_box(xy: np.ndarray, score: np.ndarray, w: int, h: int) -> np.ndarray | None:
    """The person's box from their keypoints, a little larger, like a detector box."""
    pts = xy[score >= keypoints.SEEN]
    if len(pts) < 4:
        return None
    x1, y1 = pts.min(axis=0)
    x2, y2 = pts.max(axis=0)
    pw, ph = (x2 - x1) * 0.12, (y2 - y1) * 0.08
    return np.array([max(0, x1 - pw), max(0, y1 - ph * 1.5), min(w - 1, x2 + pw), min(h - 1, y2 + ph)], np.float32)


def relabel(frames: list[dict], mapping: dict[int, int], min_frames: int = MIN_TRACK_FRAMES) -> list[dict]:
    """
    Applies the offline merge, drops people seen in fewer than `min_frames` frames, and numbers the
    rest 1, 2, 3... in order of first appearance. Where a merge left one person twice in a frame
    (their pieces overlapped by a moment), the surer one stays.
    """
    counts: dict[int, int] = {}
    for frame in frames:
        for pid in {mapping.get(p["id"], p["id"]) for p in frame["people"]}:
            counts[pid] = counts.get(pid, 0) + 1
    order: dict[int, int] = {}
    out = []
    for frame in frames:
        best: dict[int, dict] = {}
        for person in frame["people"]:
            pid = mapping.get(person["id"], person["id"])
            if counts[pid] < min_frames:
                continue
            if pid not in best or person["score"] > best[pid]["score"]:
                best[pid] = person
        people = []
        for pid, person in best.items():
            if pid not in order:
                order[pid] = len(order) + 1
            people.append({**person, "id": order[pid]})
        people.sort(key=lambda p: p["id"])
        out.append({**frame, "people": people})
    return out


def _analyse(models, tracker: PeopleTracker, frame: np.ndarray, t: float, timings: dict,
             carried: np.ndarray | None, observations: list[Observation]) -> tuple[dict, np.ndarray | None]:
    """One frame. `carried`: boxes (N, 5) from the last frame's keypoints instead of the detector."""
    h, w = frame.shape[:2]

    t0 = time.perf_counter()
    if carried is not None:
        dets = carried
    else:
        dets = models.detector(frame, min_score=tracker.o.low_score)
        if len(dets) > MAX_PEOPLE * 2:
            dets = dets[np.argsort(-dets[:, 4])[: MAX_PEOPLE * 2]]
    timings["detect"] += time.perf_counter() - t0

    t0 = time.perf_counter()
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    looks = [appearance.embedding(hsv, d) if d[4] >= tracker.o.high_score else None for d in dets]
    assigned = tracker.update(t, dets, looks)[:MAX_PEOPLE]
    for a in assigned:
        d = dets[a.det_index]
        observations.append(Observation(t=t, id=a.track_id, look=looks[a.det_index], height=float(d[3] - d[1])))
    timings["track"] += time.perf_counter() - t0
    if not assigned:
        return {"t": _round(t), "people": []}, None

    boxes = np.array([dets[a.det_index, :4] for a in assigned], np.float32)
    t0 = time.perf_counter()
    body_xy, body_score = models.body(frame, boxes)
    timings["body"] += time.perf_counter() - t0

    heads = [keypoints.head_box(body_xy[i], body_score[i]) for i in range(len(assigned))]
    with_face = [i for i, hb in enumerate(heads) if hb is not None and hb[2] - hb[0] >= MIN_FACE_SIDE]
    faces: dict[int, dict | None] = {}
    face_points: dict[int, np.ndarray] = {}
    if with_face:
        t0 = time.perf_counter()
        face_xy, face_score = models.face(frame, np.array([heads[i] for i in with_face], np.float32))
        timings["face"] += time.perf_counter() - t0
        for k, i in enumerate(with_face):
            faces[i] = keypoints.face_observation(face_xy[k], face_score[k], w, h)
            face_points[i] = face_xy[k]

    rgb = None
    people = []
    for i, a in enumerate(assigned):
        face = faces.get(i)
        body = keypoints.blazepose33(body_xy[i], body_score[i], w, h, face_points.get(i), face is not None)
        if face is not None:
            face_px = (face["cx"] * w, face["cy"] * h, face["w"] * w, face["h"] * h)
        elif heads[i] is not None:
            hb = heads[i]
            face_px = ((hb[0] + hb[2]) / 2, (hb[1] + hb[3]) / 2, (hb[2] - hb[0]) * 0.8, hb[3] - hb[1])
        else:
            face_px = None
        if face_px is not None and rgb is None:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        box = dets[a.det_index]
        people.append({
            "id": a.track_id,
            "score": _round(box[4]),
            "box": [_round(box[0] / w), _round(box[1] / h), _round(box[2] / w), _round(box[3] / h)],
            "face": {k: _round(v) for k, v in face.items()} if face else None,
            "body": [[_round(x), _round(y), _round(v)] for x, y, v in body],
            "look": appearance.look(rgb, face_px) if face_px is not None else None,
        })

    # Boxes for the next frame when it skips the detector.
    nxt = []
    for i, a in enumerate(assigned):
        kb = _keypoint_box(body_xy[i], body_score[i], w, h)
        if kb is not None:
            nxt.append([*kb, max(float(dets[a.det_index, 4]), tracker.o.high_score)])
    return {"t": _round(t), "people": people}, (np.array(nxt, np.float32) if nxt else None)
