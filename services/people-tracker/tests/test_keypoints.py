import math

import numpy as np

from app import keypoints as K


def face_points(mouth_gap: float = 0.0, eye_height: float = 6.0, tilt: float = 0.0) -> np.ndarray:
    """A synthetic 106-point face, 100 px wide, centred at (200, 200)."""
    pts = np.zeros((106, 2), np.float32)
    # Contour: a U from the left cheek (0) down to the chin (16) and up to the right cheek (32).
    for i in range(33):
        a = math.pi * i / 32
        pts[i] = (200 - 50 * math.cos(a), 200 + 60 * math.sin(a))
    for i in range(33, 51):
        pts[i] = (160 + (i - 33) * 4.5, 165)  # brows
    pts[54] = (200, 205)  # nose tip

    def eye(ids, cx):
        outer, up, inner, low = ids[0], ids[1:4], ids[4], ids[5:8]
        sign = -1 if cx < 200 else 1
        pts[outer] = (cx + sign * 12, 180)
        pts[inner] = (cx - sign * 12, 180)
        for k, i in enumerate(up):
            pts[i] = (cx + sign * (6 - 6 * k), 180 - eye_height / 2)
        for k, i in enumerate(low):
            pts[i] = (cx - sign * (6 - 6 * k), 180 + eye_height / 2)

    eye(K.F_EYE_A, 175)
    eye(K.F_EYE_B, 225)
    pts[K.F_MOUTH_LEFT] = (180, 235)
    pts[K.F_MOUTH_RIGHT] = (220, 235)
    for k, (top, bottom) in enumerate(zip(K.F_INNER_TOP, K.F_INNER_BOTTOM)):
        x = 190 + 10 * k
        pts[top] = (x, 235 - mouth_gap / 2)
        pts[bottom] = (x, 235 + mouth_gap / 2)
    if tilt:
        c, s = math.cos(tilt), math.sin(tilt)
        pts = (pts - 200) @ np.array([[c, s], [-s, c]], np.float32) + 200
    return pts


def test_mouth_open_grows_with_the_gap():
    shut = K.mouth_open(face_points(0))
    talking = K.mouth_open(face_points(8))
    wide = K.mouth_open(face_points(30))
    assert shut == 0
    assert 0.15 < talking < 0.5
    assert wide > 0.8


def test_blink_open_and_shut():
    open_eye = K.blink_from_eye(face_points(eye_height=7.5)[list(K.F_EYE_A)])
    shut_eye = K.blink_from_eye(face_points(eye_height=1.0)[list(K.F_EYE_A)])
    assert open_eye < 0.2
    assert shut_eye > 0.8


def test_face_observation_box_and_roll():
    pts = face_points(8, tilt=0.2)
    obs = K.face_observation(pts, np.full(106, 0.9, np.float32), 400, 400)
    assert obs is not None
    assert abs(obs["roll"] - 0.2) < 0.02
    assert 0.4 < obs["cx"] < 0.6
    assert abs(obs["yaw"]) < 0.1
    assert 0.15 < obs["mouthOpen"] < 0.5


def test_unsure_or_tiny_faces_are_not_seen():
    pts = face_points()
    assert K.face_observation(pts, np.full(106, 0.2, np.float32), 400, 400) is None
    tiny = (pts - 200) * 0.05 + 200
    assert K.face_observation(tiny, np.full(106, 0.9, np.float32), 400, 400) is None


def body(seen: float = 0.9) -> tuple[np.ndarray, np.ndarray]:
    xy = np.zeros((26, 2), np.float32)
    xy[K.H_NOSE] = (100, 50)
    xy[K.H_LEYE], xy[K.H_REYE] = (110, 45), (90, 45)
    xy[K.H_LEAR], xy[K.H_REAR] = (120, 50), (80, 50)
    xy[K.H_LSHO], xy[K.H_RSHO] = (140, 100), (60, 100)
    xy[K.H_LWRI], xy[K.H_RWRI] = (150, 180), (50, 180)
    xy[K.H_LHIP], xy[K.H_RHIP] = (125, 200), (75, 200)
    xy[K.H_HEAD], xy[K.H_NECK] = (100, 20), (100, 85)
    return xy, np.full(26, seen, np.float32)


def test_blazepose_mapping_puts_joints_in_mediapipe_slots():
    xy, sc = body()
    pts = K.blazepose33(xy, sc, 200, 400)
    assert len(pts) == 33
    assert pts[0][:2] == [0.5, 0.125]  # nose
    assert pts[11][:2] == [0.7, 0.25]  # left shoulder (person's left)
    assert pts[23][:2] == [0.625, 0.5]  # left hip
    assert pts[17][:2] == pts[15][:2]  # left pinky stands in at the wrist
    assert pts[1][2] == 0  # no face model: eye inner corner unknown


def test_head_box_needs_a_face_side():
    xy, sc = body()
    hb = K.head_box(xy, sc)
    assert hb is not None
    assert hb[0] < 100 < hb[2]
    sc[[K.H_NOSE, K.H_LEYE, K.H_REYE]] = 0.05  # back of the head
    assert K.head_box(xy, sc) is None
