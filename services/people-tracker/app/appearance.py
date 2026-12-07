"""
How a person looks, for telling people apart when position alone can't (they cross, stand close,
or one leaves and another steps into the same spot):

- `embedding`: a colour histogram (hue x saturation, plus brightness) of the upper and lower body
  inside the person's box, L2-normalised; compared with a cosine distance by the tracker.
- `look`: the browser's own look (frontend cartoon-look.ts): mean RGB of the clothes just under
  the face, then of the hair just above it, so the browser's rejoin rules work on these frames too.
"""
from __future__ import annotations

import cv2
import numpy as np

H_BINS, S_BINS, V_BINS = 12, 4, 4
EMBEDDING_SIZE = 2 * (H_BINS * S_BINS + V_BINS)


def _hist(hsv: np.ndarray) -> np.ndarray:
    if hsv.size == 0:
        return np.zeros(H_BINS * S_BINS + V_BINS, np.float32)
    hs = cv2.calcHist([hsv], [0, 1], None, [H_BINS, S_BINS], [0, 180, 0, 256]).flatten()
    v = cv2.calcHist([hsv], [2], None, [V_BINS], [0, 256]).flatten()
    out = np.concatenate([hs, v * 0.5]).astype(np.float32)
    total = out.sum()
    return out / total if total > 0 else out


def embedding(frame_hsv: np.ndarray, box: np.ndarray) -> np.ndarray | None:
    """Appearance vector for the person in `box` (x1, y1, x2, y2 pixels), or None for a tiny box."""
    h, w = frame_hsv.shape[:2]
    x1, y1, x2, y2 = (int(round(float(v))) for v in box[:4])
    bw, bh = x2 - x1, y2 - y1
    if bw < 6 or bh < 12:
        return None
    # The middle of the box: less background, and no arms swinging in and out.
    cx1 = max(0, x1 + bw // 5)
    cx2 = min(w, x2 - bw // 5)
    upper = frame_hsv[max(0, y1 + bh // 6): max(0, y1 + bh // 2), cx1:cx2]
    lower = frame_hsv[max(0, y1 + bh // 2): min(h, y2 - bh // 10), cx1:cx2]
    vec = np.concatenate([_hist(upper), _hist(lower)])
    norm = float(np.linalg.norm(vec))
    return vec / norm if norm > 0 else None


def cosine_distance(a: np.ndarray | None, b: np.ndarray | None) -> float:
    if a is None or b is None:
        return float("nan")
    return float(max(0.0, 1.0 - float(np.dot(a, b))))


def _mean_rgb(frame_rgb: np.ndarray, x0: float, y0: float, x1: float, y1: float) -> list[float] | None:
    h, w = frame_rgb.shape[:2]
    ax, bx = max(0, int(np.floor(x0))), min(w, int(np.ceil(x1)))
    ay, by = max(0, int(np.floor(y0))), min(h, int(np.ceil(y1)))
    if bx <= ax or by <= ay:
        return None
    region = frame_rgb[ay:by, ax:bx].reshape(-1, 3)
    return [round(float(c) / 255.0, 4) for c in region.mean(axis=0)]


def look(frame_rgb: np.ndarray, face_px: tuple[float, float, float, float]) -> list[float] | None:
    """Same regions as cartoon-look.ts lookOf; `face_px` = (cx, cy, w, h) in pixels. NaN parts -> None."""
    cx, cy, fw, fh = face_px
    clothes = _mean_rgb(frame_rgb, cx - fw * 0.8, cy + fh * 0.85, cx + fw * 0.8, cy + fh * 2.4)
    hair = _mean_rgb(frame_rgb, cx - fw * 0.45, cy - fh * 0.85, cx + fw * 0.45, cy - fh * 0.45)
    if clothes is None and hair is None:
        return None
    # JSON has no NaN; the browser turns null parts back into NaN.
    return (clothes or [None, None, None]) + (hair or [None, None, None])
