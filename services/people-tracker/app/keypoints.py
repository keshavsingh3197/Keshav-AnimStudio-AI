"""
Turns the models' keypoints into what the browser already understands:

- the 33 MediaPipe (BlazePose) body landmarks, from Halpe-26 body points and the 106 face points;
- a face like MediaPipe's FaceObservation: box, roll, yaw, pitch, mouth open (like jawOpen) and
  blink (like eyeBlinkLeft/Right), from the 106 LaPa face points.

Pure numpy, tested in tests/test_keypoints.py.
"""
from __future__ import annotations

import math

import numpy as np

# Halpe-26 indices (COCO-17 first).
H_NOSE, H_LEYE, H_REYE, H_LEAR, H_REAR = 0, 1, 2, 3, 4
H_LSHO, H_RSHO, H_LELB, H_RELB, H_LWRI, H_RWRI = 5, 6, 7, 8, 9, 10
H_LHIP, H_RHIP, H_LKNE, H_RKNE, H_LANK, H_RANK = 11, 12, 13, 14, 15, 16
H_HEAD, H_NECK, H_HIP = 17, 18, 19
H_LBIGTOE, H_RBIGTOE, H_LSMALLTOE, H_RSMALLTOE, H_LHEEL, H_RHEEL = 20, 21, 22, 23, 24, 25

# LaPa-106 indices. "First" is the eye/corner on the picture's left.
F_CONTOUR_LEFT, F_CONTOUR_RIGHT, F_CHIN = 0, 32, 16
F_BROWS = range(33, 51)
F_NOSE_TIP = 54
F_EYE_A = (66, 67, 68, 69, 70, 71, 72, 73)  # outer corner, 3 upper, inner corner, 3 lower
F_EYE_B = (79, 78, 77, 76, 75, 82, 81, 80)  # the other eye in the same order (its swap pairs)
F_MOUTH_LEFT, F_MOUTH_RIGHT = 84, 90
F_INNER_TOP = (97, 98, 99)
F_INNER_BOTTOM = (103, 102, 101)

# BlazePose slot <- Halpe index, for the slots Halpe has directly.
_FROM_BODY = {
    0: H_NOSE, 2: H_LEYE, 5: H_REYE, 7: H_LEAR, 8: H_REAR,
    11: H_LSHO, 12: H_RSHO, 13: H_LELB, 14: H_RELB, 15: H_LWRI, 16: H_RWRI,
    23: H_LHIP, 24: H_RHIP, 25: H_LKNE, 26: H_RKNE, 27: H_LANK, 28: H_RANK,
    29: H_LHEEL, 30: H_RHEEL, 31: H_LBIGTOE, 32: H_RBIGTOE,
}

# Scores below this are the model guessing.
SEEN = 0.3
# A face is "seen" when its landmarks are this sure on average, and this many pixels wide.
FACE_SEEN = 0.45
FACE_MIN_PX = 14


def _clamp01(v: float) -> float:
    return 0.0 if v < 0 else 1.0 if v > 1 else v


def blazepose33(body_xy: np.ndarray, body_score: np.ndarray, width: int, height: int,
                face_xy: np.ndarray | None = None, face_seen: bool = False) -> list[list[float]]:
    """33 [x, y, visibility] in 0-1 picture coordinates. Slots without a source get visibility 0."""
    out = [[0.0, 0.0, 0.0] for _ in range(33)]
    for slot, idx in _FROM_BODY.items():
        x, y = body_xy[idx]
        out[slot] = [float(x) / width, float(y) / height, _clamp01(float(body_score[idx]))]
    # Eye corners and mouth corners from the face model when it saw the face. Picture-left is the
    # person's right for a person facing the camera; BlazePose "left" is the person's left.
    if face_xy is not None and face_seen:
        person_left_eye, person_right_eye = F_EYE_B, F_EYE_A
        for slot, idx in ((1, person_left_eye[4]), (3, person_left_eye[0]), (4, person_right_eye[4]),
                          (6, person_right_eye[0]), (9, F_MOUTH_RIGHT), (10, F_MOUTH_LEFT)):
            x, y = face_xy[idx]
            out[slot] = [float(x) / width, float(y) / height, 0.9]
    # Hands: wrist stands in for pinky/index/thumb (the cartoon rig only reads the wrist).
    for slots, wrist in (((17, 19, 21), 15), ((18, 20, 22), 16)):
        for slot in slots:
            x, y, v = out[wrist]
            out[slot] = [x, y, v * 0.5]
    return out


def head_box(body_xy: np.ndarray, body_score: np.ndarray) -> np.ndarray | None:
    """
    A square box around the face from the body keypoints (x1, y1, x2, y2 pixels), or None when the
    face can't be in view (no nose and no eye seen: the back of the head, or out of frame).
    """
    seen = body_score >= SEEN
    if not seen[H_NOSE] and not (seen[H_LEYE] or seen[H_REYE]):
        return None
    pts = [body_xy[i] for i in (H_NOSE, H_LEYE, H_REYE) if seen[i]]
    center = np.mean(pts, axis=0)

    sizes = []
    if seen[H_LEAR] and seen[H_REAR]:
        sizes.append(np.linalg.norm(body_xy[H_LEAR] - body_xy[H_REAR]) * 1.25)
    if seen[H_LEYE] and seen[H_REYE]:
        sizes.append(np.linalg.norm(body_xy[H_LEYE] - body_xy[H_REYE]) * 2.8)
    if seen[H_HEAD] and seen[H_NECK]:
        sizes.append(np.linalg.norm(body_xy[H_HEAD] - body_xy[H_NECK]) * 0.85)
    if seen[H_LSHO] and seen[H_RSHO]:
        sizes.append(np.linalg.norm(body_xy[H_LSHO] - body_xy[H_RSHO]) * 0.55)
    if not sizes:
        return None
    side = float(max(sizes))
    if side < 6:
        return None
    # The eyes and nose sit a little above the face's middle.
    cx, cy = float(center[0]), float(center[1]) + side * 0.08
    return np.array([cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2], np.float32)


def face_observation(face_xy: np.ndarray, face_score: np.ndarray, width: int, height: int) -> dict | None:
    """MediaPipe-like face fields in 0-1 picture coordinates, or None when the face wasn't really seen."""
    if float(face_score.mean()) < FACE_SEEN:
        return None
    outline = np.concatenate([face_xy[F_CONTOUR_LEFT:F_CONTOUR_RIGHT + 1], face_xy[list(F_BROWS)]])
    x1, y1 = outline.min(axis=0)
    x2, y2 = outline.max(axis=0)
    if x2 - x1 < FACE_MIN_PX:
        return None
    # MediaPipe's mesh reaches up the forehead; the 106 points stop at the brows.
    y1 = y1 - (y2 - y1) * 0.3

    eye_a, eye_b = face_xy[F_EYE_A[0]], face_xy[F_EYE_B[0]]
    roll = math.atan2(float(eye_b[1] - eye_a[1]), float(eye_b[0] - eye_a[0]))
    cheek_l, cheek_r = face_xy[F_CONTOUR_LEFT], face_xy[F_CONTOUR_RIGHT]
    span = max(1e-3, float(cheek_r[0] - cheek_l[0]))
    nose = face_xy[F_NOSE_TIP]
    yaw = max(-1.0, min(1.0, ((float(nose[0]) - float(cheek_l[0])) / span - 0.5) * 2))
    eye_y = (float(eye_a[1]) + float(eye_b[1])) / 2
    pitch = (float(nose[1]) - eye_y) / max(1e-3, float(y2 - y1))

    blink_a = blink_from_eye(face_xy[list(F_EYE_A)])
    blink_b = blink_from_eye(face_xy[list(F_EYE_B)])
    return {
        "cx": float((x1 + x2) / 2) / width,
        "cy": float((y1 + y2) / 2) / height,
        "w": float(x2 - x1) / width,
        "h": float(y2 - y1) / height,
        "roll": roll,
        "yaw": yaw,
        "pitch": pitch,
        "mouthOpen": mouth_open(face_xy),
        # Picture-left eye is the person's right eye for someone facing the camera.
        "blinkLeft": blink_b,
        "blinkRight": blink_a,
    }


def mouth_open(face_xy: np.ndarray) -> float:
    """
    How open the mouth is, 0-1, on the scale of MediaPipe's jawOpen: the gap between the inner
    lips over the mouth's width. Shut ~0, talking ~0.2-0.5, wide open ~0.8+.
    """
    width = float(np.linalg.norm(face_xy[F_MOUTH_RIGHT] - face_xy[F_MOUTH_LEFT]))
    if width < 1e-3:
        return 0.0
    gap = float(np.mean([np.linalg.norm(face_xy[t] - face_xy[b]) for t, b in zip(F_INNER_TOP, F_INNER_BOTTOM)]))
    return _clamp01(gap / width * 1.4)


def blink_from_eye(eye: np.ndarray) -> float:
    """
    How shut one eye is, 0 open - 1 shut, from its eye aspect ratio (height over width). `eye`: 8
    points, outer corner, 3 upper, inner corner, 3 lower (upper and lower in the same order from the
    outer corner).
    """
    width = float(np.linalg.norm(eye[0] - eye[4]))
    if width < 1e-3:
        return 0.0
    # Upper i (1..3) faces lower 8 - i (7..5): both run from the outer corner when the lower lid
    # is listed inner-to-outer.
    heights = [float(np.linalg.norm(eye[i] - eye[8 - i])) for i in (1, 2, 3)]
    ear = float(np.mean(heights)) / width
    # Open eyes sit around 0.28-0.35, shut ones under 0.12.
    return _clamp01((0.27 - ear) / 0.15)
