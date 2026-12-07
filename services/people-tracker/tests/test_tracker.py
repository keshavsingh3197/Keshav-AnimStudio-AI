import numpy as np

from app.tracker import (
    KalmanXYAH, Observation, PeopleTracker, TrackerOptions, greedy_assign, iou_matrix, merge_tracklets,
    xyah_to_xyxy, xyxy_to_xyah,
)


def look(i: int) -> np.ndarray:
    """Distinct, unit-length appearance vectors: one-hot plus a little shared mass."""
    v = np.full(8, 0.05)
    v[i] = 1.0
    return v / np.linalg.norm(v)


def box(cx: float, w: float = 40, h: float = 120, cy: float = 200, score: float = 0.9) -> list[float]:
    return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, score]


def run(tracker, frames):
    """frames: list of (t, [(det, look)]) -> list of id lists per frame (in det order)."""
    out = []
    for t, items in frames:
        dets = np.array([d for d, _ in items], np.float64).reshape(-1, 5)
        assigned = tracker.update(t, dets, [lk for _, lk in items])
        ids = [None] * len(items)
        for a in assigned:
            ids[a.det_index] = a.track_id
        out.append(ids)
    return out


def test_iou_and_conversions():
    a = np.array([[0, 0, 10, 10]], float)
    b = np.array([[5, 0, 15, 10], [20, 20, 30, 30]], float)
    iou = iou_matrix(a, b)
    assert abs(iou[0, 0] - 50 / 150) < 1e-9
    assert iou[0, 1] == 0
    box_ = np.array([10, 20, 50, 140], float)
    assert np.allclose(xyah_to_xyxy(xyxy_to_xyah(box_)), box_)


def test_greedy_assign_takes_cheapest_pairs_once():
    cost = np.array([[0.1, 0.2], [0.15, 0.9]])
    assert sorted(greedy_assign(cost, 1.0)) == [(0, 0), (1, 1)]
    assert greedy_assign(cost, 0.5) == [(0, 0)]
    assert greedy_assign(np.array([[2.0]]), 1.0) == []


def test_kalman_follows_constant_motion():
    kf = KalmanXYAH()
    mean, cov = kf.initiate(xyxy_to_xyah(np.array(box(100)[:4])))
    for i in range(1, 10):
        mean, cov = kf.predict(mean, cov)
        mean, cov = kf.update(mean, cov, xyxy_to_xyah(np.array(box(100 + 5 * i)[:4])))
    pred, _ = kf.predict(mean, cov)
    assert abs(pred[0] - 150) < 3


def test_two_people_crossing_keep_their_ids():
    """Walk towards each other, pass (boxes overlap heavily), and carry on: no swap thanks to looks."""
    tr = PeopleTracker()
    frames = []
    for i in range(40):
        t = i / 15
        a = 100 + i * 8
        b = 420 - i * 8
        frames.append((t, [(box(a), look(0)), (box(b), look(1))]))
    ids = run(tr, frames)
    assert ids[0] == [1, 2]
    assert all(f == [1, 2] for f in ids), ids


def test_low_score_detection_keeps_a_person():
    tr = PeopleTracker()
    frames = [(i / 15, [(box(100 + i * 3), look(0))]) for i in range(5)]
    # The detector doubts the person for a few frames (score 0.3): still the same id.
    frames += [((5 + i) / 15, [(box(115 + i * 3, score=0.3), None)]) for i in range(5)]
    ids = run(tr, frames)
    assert all(f == [1] for f in ids)


def test_person_who_leaves_and_returns_gets_the_old_id_back():
    tr = PeopleTracker(TrackerOptions(lost_seconds=0.5, reid_seconds=30))
    frames = [(i / 15, [(box(100), look(0)), (box(400), look(1))]) for i in range(10)]
    # Person 2 is gone for 3 s, then comes back somewhere else.
    frames += [((10 + i) / 15, [(box(100), look(0))]) for i in range(45)]
    frames += [((55 + i) / 15, [(box(100), look(0)), (box(250), look(1))]) for i in range(5)]
    ids = run(tr, frames)
    assert ids[-1] == [1, 2]


def test_a_new_person_gets_a_new_id():
    tr = PeopleTracker()
    frames = [(i / 15, [(box(100), look(0))]) for i in range(5)]
    frames += [((5 + i) / 15, [(box(100), look(0)), (box(400), look(2))]) for i in range(5)]
    ids = run(tr, frames)
    assert ids[-1] == [1, 2]


def test_looks_block_a_swap_when_boxes_jump():
    """Two people swap places between frames (a cut): overlap says swap, looks say no."""
    tr = PeopleTracker()
    frames = [(i / 15, [(box(200), look(0)), (box(240), look(1))]) for i in range(5)]
    frames.append((5 / 15, [(box(240), look(0)), (box(200), look(1))]))
    ids = run(tr, frames)
    assert ids[-1] == [1, 2]


def obs(pid: int, t0: float, t1: float, lk: np.ndarray, height: float = 100.0) -> list[Observation]:
    n = int(round((t1 - t0) * 15)) + 1
    return [Observation(t=t0 + i / 15, id=pid, look=lk, height=height) for i in range(n)]


def test_merge_joins_pieces_of_one_person():
    observations = obs(1, 0, 5, look(0)) + obs(2, 0, 10, look(1)) + obs(3, 6, 10, look(0))
    mapping = merge_tracklets(observations)
    assert mapping[3] == 1
    assert mapping[2] == 2


def test_merge_never_joins_people_on_screen_together():
    observations = obs(1, 0, 5, look(0)) + obs(2, 0, 5, look(0))
    mapping = merge_tracklets(observations)
    assert mapping[1] != mapping[2]


def test_merge_keeps_different_looks_apart():
    observations = obs(1, 0, 5, look(0)) + obs(2, 6, 10, look(3))
    assert merge_tracklets(observations) == {1: 1, 2: 2}


def test_merge_refuses_very_different_sizes():
    observations = obs(1, 0, 5, look(0), height=50) + obs(2, 6, 10, look(0), height=400)
    assert merge_tracklets(observations) == {1: 1, 2: 2}
