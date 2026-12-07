"""
Gives every person one id for the whole video.

ByteTrack's association (Zhang et al., 2022) with BoT-SORT's idea of mixing in appearance:

1. Every track's box is predicted forward with a constant-velocity Kalman filter.
2. Confident detections are matched to tracks on box overlap *and* looks (clothes colours), so two
   people who cross keep their own ids.
3. Low-confidence detections (a person half hidden, blurred, turning) are matched to the tracks
   still left on overlap alone, so a person isn't dropped the moment the detector doubts them.
4. A confident detection nobody claimed is first compared with people who left the picture
   recently (re-identification on looks and size); only when nobody fits is a new person started.

Pure numpy, no model; tested in tests/test_tracker.py.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

from .appearance import cosine_distance


@dataclass
class TrackerOptions:
    high_score: float = 0.5
    low_score: float = 0.1
    new_track_score: float = 0.55
    # Overlap needed in the first (looks-aware) pass and in the low-score pass.
    match_iou: float = 0.2
    low_match_iou: float = 0.4
    # Looks farther apart than this never match, however well the boxes overlap.
    max_look_distance: float = 0.35
    look_weight: float = 0.5
    # A track kept (predicted) this long without a detection before it counts as gone.
    lost_seconds: float = 1.0
    # A person gone this long can still be recognised by their looks when they return.
    reid_seconds: float = 30.0
    reid_look_distance: float = 0.12
    reid_size_ratio: float = 2.5
    # How fast a track's looks follow the latest frame (exponential moving average).
    look_momentum: float = 0.9


class KalmanXYAH:
    """Constant-velocity Kalman filter on (centre x, centre y, aspect w/h, height), as in SORT/ByteTrack."""

    _std_pos = 1.0 / 20
    _std_vel = 1.0 / 160

    def __init__(self) -> None:
        self.F = np.eye(8)
        for i in range(4):
            self.F[i, 4 + i] = 1.0
        self.H = np.eye(4, 8)

    def initiate(self, z: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        mean = np.r_[z, np.zeros(4)]
        h = z[3]
        std = [2 * self._std_pos * h, 2 * self._std_pos * h, 1e-2, 2 * self._std_pos * h,
               10 * self._std_vel * h, 10 * self._std_vel * h, 1e-5, 10 * self._std_vel * h]
        return mean, np.diag(np.square(std))

    def predict(self, mean: np.ndarray, cov: np.ndarray, steps: float = 1.0) -> tuple[np.ndarray, np.ndarray]:
        F = self.F.copy()
        for i in range(4):
            F[i, 4 + i] = steps
        h = mean[3]
        std = [self._std_pos * h, self._std_pos * h, 1e-2, self._std_pos * h,
               self._std_vel * h, self._std_vel * h, 1e-5, self._std_vel * h]
        Q = np.diag(np.square(std)) * max(1.0, steps)
        return F @ mean, F @ cov @ F.T + Q

    def update(self, mean: np.ndarray, cov: np.ndarray, z: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        h = mean[3]
        R = np.diag(np.square([self._std_pos * h, self._std_pos * h, 1e-1, self._std_pos * h]))
        S = self.H @ cov @ self.H.T + R
        K = cov @ self.H.T @ np.linalg.inv(S)
        mean = mean + K @ (z - self.H @ mean)
        cov = (np.eye(8) - K @ self.H) @ cov
        return mean, cov


def xyxy_to_xyah(box: np.ndarray) -> np.ndarray:
    w = max(1e-3, float(box[2] - box[0]))
    h = max(1e-3, float(box[3] - box[1]))
    return np.array([box[0] + w / 2, box[1] + h / 2, w / h, h], np.float64)


def xyah_to_xyxy(m: np.ndarray) -> np.ndarray:
    h = max(1e-3, float(m[3]))
    w = float(m[2]) * h
    return np.array([m[0] - w / 2, m[1] - h / 2, m[0] + w / 2, m[1] + h / 2], np.float64)


def iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    if len(a) == 0 or len(b) == 0:
        return np.zeros((len(a), len(b)))
    a = a[:, None, :4]
    b = b[None, :, :4]
    ix = np.clip(np.minimum(a[..., 2], b[..., 2]) - np.maximum(a[..., 0], b[..., 0]), 0, None)
    iy = np.clip(np.minimum(a[..., 3], b[..., 3]) - np.maximum(a[..., 1], b[..., 1]), 0, None)
    inter = ix * iy
    area_a = (a[..., 2] - a[..., 0]) * (a[..., 3] - a[..., 1])
    area_b = (b[..., 2] - b[..., 0]) * (b[..., 3] - b[..., 1])
    return inter / np.maximum(1e-6, area_a + area_b - inter)


def greedy_assign(cost: np.ndarray, max_cost: float) -> list[tuple[int, int]]:
    """Lowest-cost pairs first, each row and column used once. Optimal enough for a handful of people."""
    pairs: list[tuple[int, int]] = []
    if cost.size == 0:
        return pairs
    order = np.dstack(np.unravel_index(np.argsort(cost, axis=None), cost.shape))[0]
    used_r: set[int] = set()
    used_c: set[int] = set()
    for r, c in order:
        if cost[r, c] > max_cost:
            break
        if r in used_r or c in used_c:
            continue
        pairs.append((int(r), int(c)))
        used_r.add(int(r))
        used_c.add(int(c))
    return pairs


@dataclass(eq=False)
class Track:
    id: int
    mean: np.ndarray
    cov: np.ndarray
    look: np.ndarray | None
    last_t: float
    first_t: float
    hits: int = 1
    box: np.ndarray = field(default_factory=lambda: np.zeros(4))

    def predicted_box(self) -> np.ndarray:
        return xyah_to_xyxy(self.mean)


@dataclass
class Assignment:
    """A detection given a person id in one frame."""
    det_index: int
    track_id: int


class PeopleTracker:
    def __init__(self, options: TrackerOptions | None = None):
        self.o = options or TrackerOptions()
        self.kf = KalmanXYAH()
        self.active: list[Track] = []
        self.gone: list[Track] = []
        self.next_id = 1
        self.frame_gap = 1 / 15
        self._last_t: float | None = None

    def update(self, t: float, dets: np.ndarray, looks: list[np.ndarray | None]) -> list[Assignment]:
        """`dets`: (N, 5) x1 y1 x2 y2 score in pixels; `looks`: one appearance vector (or None) per det."""
        o = self.o
        if self._last_t is not None and t > self._last_t:
            self.frame_gap = 0.8 * self.frame_gap + 0.2 * (t - self._last_t)
        self._last_t = t

        for tr in self.active:
            steps = max(1.0, (t - tr.last_t) / max(1e-3, self.frame_gap))
            tr.mean, tr.cov = self.kf.predict(tr.mean, tr.cov, min(steps, 30.0))

        dets = np.asarray(dets, np.float64).reshape(-1, 5)
        high = [i for i in range(len(dets)) if dets[i, 4] >= o.high_score]
        low = [i for i in range(len(dets)) if o.low_score <= dets[i, 4] < o.high_score]
        result: list[Assignment] = []

        # 1. Confident detections <-> all active tracks, on overlap and looks.
        pairs = self._match(self.active, dets, high, looks, use_looks=True)
        matched_tracks = {ti for ti, _ in pairs}
        matched_dets = {di for _, di in pairs}
        for ti, di in pairs:
            result.append(self._apply(self.active[ti], dets, di, looks[di], t))

        # 2. Doubtful detections <-> tracks still unmatched, on overlap alone.
        rest = [ti for ti in range(len(self.active)) if ti not in matched_tracks]
        rest_tracks = [self.active[ti] for ti in rest]
        pairs_low = self._match(rest_tracks, dets, low, looks, use_looks=False)
        for ti, di in pairs_low:
            matched_tracks.add(rest[ti])
            result.append(self._apply(rest_tracks[ti], dets, di, None, t))

        # Tracks unmatched for too long leave the picture (kept for re-identification).
        still: list[Track] = []
        for tr in self.active:
            if t - tr.last_t > o.lost_seconds:
                self.gone.append(tr)
            else:
                still.append(tr)
        self.active = still
        self.gone = [g for g in self.gone if t - g.last_t <= o.reid_seconds]

        # 3. Confident detections nobody claimed: someone coming back, or someone new.
        for di in high:
            if di in matched_dets:
                continue
            if dets[di, 4] < o.new_track_score:
                continue
            back = self._reidentify(dets[di], looks[di], t)
            if back is not None:
                # Someone who left (or was lost a moment ago somewhere else, e.g. across a cut).
                if any(g is back for g in self.gone):
                    self.gone = [g for g in self.gone if g is not back]
                    self.active.append(back)
                back.mean, back.cov = self.kf.initiate(xyxy_to_xyah(dets[di, :4]))
                result.append(self._apply(back, dets, di, looks[di], t, fresh=True))
                continue
            if self._overlaps_active(dets[di]):
                # A second box on someone already followed (a duplicate the detector's NMS kept).
                continue
            mean, cov = self.kf.initiate(xyxy_to_xyah(dets[di, :4]))
            tr = Track(id=self.next_id, mean=mean, cov=cov, look=looks[di], last_t=t, first_t=t,
                       box=dets[di, :4].copy())
            self.next_id += 1
            self.active.append(tr)
            result.append(Assignment(det_index=di, track_id=tr.id))
        result.sort(key=lambda a: a.det_index)
        return result

    def _match(self, tracks: list[Track], dets: np.ndarray, det_idx: list[int],
               looks: list[np.ndarray | None], use_looks: bool) -> list[tuple[int, int]]:
        o = self.o
        if not tracks or not det_idx:
            return []
        boxes = np.array([tr.predicted_box() for tr in tracks])
        iou = iou_matrix(boxes, dets[det_idx, :4])
        min_iou = o.match_iou if use_looks else o.low_match_iou
        cost = np.full(iou.shape, np.inf)
        for r, tr in enumerate(tracks):
            for c, di in enumerate(det_idx):
                if iou[r, c] < min_iou:
                    continue
                overlap_cost = 1.0 - iou[r, c]
                if use_looks:
                    d = cosine_distance(tr.look, looks[di])
                    if not np.isnan(d):
                        if d > o.max_look_distance:
                            continue
                        overlap_cost = (1 - o.look_weight) * overlap_cost + o.look_weight * (d / o.max_look_distance)
                cost[r, c] = overlap_cost
        pairs = greedy_assign(cost, max_cost=1.0)
        return [(r, det_idx[c]) for r, c in pairs]

    def _apply(self, tr: Track, dets: np.ndarray, di: int, look: np.ndarray | None, t: float,
               fresh: bool = False) -> Assignment:
        det = dets[di]
        if not fresh:
            tr.mean, tr.cov = self.kf.update(tr.mean, tr.cov, xyxy_to_xyah(det[:4]))
        tr.last_t = t
        tr.hits += 1
        tr.box = det[:4].copy()
        if look is not None:
            m = self.o.look_momentum
            tr.look = look if tr.look is None else _normalise(m * tr.look + (1 - m) * look)
        return Assignment(det_index=di, track_id=tr.id)

    def _reidentify(self, det: np.ndarray, look: np.ndarray | None, t: float) -> Track | None:
        o = self.o
        if look is None:
            return None
        h = float(det[3] - det[1])
        best, best_d = None, o.reid_look_distance
        unmatched_now = [tr for tr in self.active if tr.last_t < t]
        for g in self.gone + unmatched_now:
            gh = float(g.box[3] - g.box[1])
            ratio = max(h, gh) / max(1e-3, min(h, gh))
            if ratio > o.reid_size_ratio:
                continue
            d = cosine_distance(g.look, look)
            if not np.isnan(d) and d < best_d:
                best, best_d = g, d
        return best

    def _overlaps_active(self, det: np.ndarray) -> bool:
        if not self.active:
            return False
        boxes = np.array([tr.box for tr in self.active if tr.last_t == self._last_t])
        if len(boxes) == 0:
            return False
        return bool(iou_matrix(det[None, :4], boxes).max() > 0.7)


def _normalise(v: np.ndarray) -> np.ndarray:
    n = float(np.linalg.norm(v))
    return v / n if n > 0 else v


@dataclass
class Observation:
    """One person in one frame, as kept for the offline merge."""
    t: float
    id: int
    look: np.ndarray | None
    height: float


def merge_tracklets(observations: list[Observation], max_look_distance: float = 0.2,
                    max_size_ratio: float = 3.0, max_overlap_seconds: float = 0.25,
                    edge_samples: int = 10) -> dict[int, int]:
    """
    The offline pass, with the whole video known: joins pieces of one person that the online
    tracker split (they left and came back changed by the frame edge, or were hidden for long).
    Two pieces are joined when they are never on screen together and look alike (mean appearance,
    and the looks where one ends and the other starts). Closest pairs first; a join never makes a
    person appear twice in one frame. Returns old id -> kept id (ids not merged map to themselves).
    """
    pieces: dict[int, list[Observation]] = {}
    for ob in sorted(observations, key=lambda o: o.t):
        pieces.setdefault(ob.id, []).append(ob)

    def mean_look(obs: list[Observation]) -> np.ndarray | None:
        looks = [o.look for o in obs if o.look is not None]
        return _normalise(np.mean(looks, axis=0)) if looks else None

    # Groups of pieces already joined; each group is one person.
    groups: dict[int, list[int]] = {pid: [pid] for pid in pieces}

    def spans(group: list[int]) -> list[tuple[float, float]]:
        return [(pieces[p][0].t, pieces[p][-1].t) for p in group]

    def overlap(a: list[int], b: list[int]) -> float:
        worst = 0.0
        for s1, e1 in spans(a):
            for s2, e2 in spans(b):
                worst = max(worst, min(e1, e2) - max(s1, s2))
        return worst

    def distance(a: list[int], b: list[int]) -> float:
        obs_a = sorted((o for p in a for o in pieces[p]), key=lambda o: o.t)
        obs_b = sorted((o for p in b for o in pieces[p]), key=lambda o: o.t)
        whole = cosine_distance(mean_look(obs_a), mean_look(obs_b))
        if np.isnan(whole):
            return float("inf")
        # Where they meet in time: the end of the earlier one and the start of the later one.
        first, second = (obs_a, obs_b) if obs_a[0].t <= obs_b[0].t else (obs_b, obs_a)
        seam = cosine_distance(mean_look(first[-edge_samples:]), mean_look(second[:edge_samples]))
        h1 = float(np.median([o.height for o in first[-edge_samples:]]))
        h2 = float(np.median([o.height for o in second[:edge_samples]]))
        if max(h1, h2) / max(1e-3, min(h1, h2)) > max_size_ratio:
            return float("inf")
        return whole if np.isnan(seam) else min(whole, seam) * 0.5 + whole * 0.5

    while True:
        keys = list(groups)
        best, best_d = None, max_look_distance
        for i, a in enumerate(keys):
            for b in keys[i + 1:]:
                if overlap(groups[a], groups[b]) > max_overlap_seconds:
                    continue
                d = distance(groups[a], groups[b])
                if d < best_d:
                    best, best_d = (a, b), d
        if best is None:
            break
        a, b = best
        groups[a] = groups[a] + groups.pop(b)

    mapping: dict[int, int] = {}
    for group in groups.values():
        keep = min(group, key=lambda p: pieces[p][0].t)
        for p in group:
            mapping[p] = keep
    return mapping
