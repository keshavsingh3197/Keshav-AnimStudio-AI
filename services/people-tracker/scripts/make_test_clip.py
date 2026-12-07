"""
Makes a synthetic test clip with known ground truth, from the two 3D characters in the repo's
own preview still (frontend/public/engine-previews/Godot3D.jpg), so no real person's video is
needed: they walk towards each other, cross (one in front of the other), swap sides, then one
walks out of the picture and comes back a few seconds later.

    python scripts/make_test_clip.py out.mp4 [seconds] [width] [height]

Writes out.mp4 and out.truth.json (per frame: each character's box, in 0-1).
"""
from __future__ import annotations

import json
import math
import os
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
STILL = os.path.join(HERE, "..", "..", "..", "frontend", "public", "engine-previews", "Godot3D.jpg")
# The two characters' boxes in the 400x225 still, stopping above the subtitles.
BOXES = [(100, 60, 154, 177), (252, 60, 298, 178)]


def cut_out(img: np.ndarray, box: tuple[int, int, int, int]) -> tuple[np.ndarray, np.ndarray]:
    """The character inside `box` and a soft alpha mask, by GrabCut seeded with the body's middle."""
    x1, y1, x2, y2 = box
    mask = np.full(img.shape[:2], cv2.GC_BGD, np.uint8)
    mask[y1:y2, x1:x2] = cv2.GC_PR_BGD
    w, h = x2 - x1, y2 - y1
    # A central ellipse is surely the character (head to feet); its surroundings probably are.
    cv2.ellipse(mask, (x1 + w // 2, y1 + h // 2), (int(w * 0.32), int(h * 0.47)), 0, 0, 360, cv2.GC_PR_FGD, -1)
    cv2.line(mask, (x1 + w // 2, y1 + h // 10), (x1 + w // 2, y2 - h // 12), cv2.GC_FGD, max(2, w // 8))
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1.0, 0.0)[y1:y2, x1:x2]
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (3, 3), 0)
    return img[y1:y2, x1:x2].copy(), alpha


def paste(frame: np.ndarray, sprite: np.ndarray, alpha: np.ndarray, cx: float, bottom: float, height: float):
    """Draws the sprite with its feet at (cx, bottom), `height` pixels tall. Returns its box or None."""
    scale = height / sprite.shape[0]
    sw, sh = max(2, int(sprite.shape[1] * scale)), max(2, int(height))
    spr = cv2.resize(sprite, (sw, sh), interpolation=cv2.INTER_LINEAR).astype(np.float32)
    a = cv2.resize(alpha, (sw, sh), interpolation=cv2.INTER_LINEAR)[..., None]
    x0, y0 = int(cx - sw / 2), int(bottom - sh)
    fx0, fy0 = max(0, x0), max(0, y0)
    fx1, fy1 = min(frame.shape[1], x0 + sw), min(frame.shape[0], y0 + sh)
    if fx1 <= fx0 or fy1 <= fy0:
        return None
    sub = (slice(fy0 - y0, fy1 - y0), slice(fx0 - x0, fx1 - x0))
    region = frame[fy0:fy1, fx0:fx1].astype(np.float32)
    frame[fy0:fy1, fx0:fx1] = (region * (1 - a[sub]) + spr[sub] * a[sub]).astype(np.uint8)
    # Visible part only.
    return [fx0, fy0, fx1, fy1]


def background(w: int, h: int, t: float) -> np.ndarray:
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    x = np.linspace(0, 1, w, dtype=np.float32)[None, :]
    b = 60 + 40 * y + 10 * np.sin(x * 6 + t)
    g = 90 + 50 * y
    r = 150 + 60 * (1 - y)
    img = np.stack([np.broadcast_to(b, (h, w)), np.broadcast_to(g, (h, w)), np.broadcast_to(r, (h, w))], -1)
    img[int(h * 0.78):] *= 0.6  # the floor
    return np.clip(img, 0, 255).astype(np.uint8)


def positions(t: float, seconds: float) -> list[tuple[float, float] | None]:
    """Each character's (centre x 0-1, depth 0-1: 1 is nearer) at time t, or None when off screen."""
    k = t / seconds
    # A walks left -> right and back; B right -> left and back, crossing twice.
    ax = 0.2 + 0.6 * (0.5 - 0.5 * math.cos(2 * math.pi * k))
    bx = 0.8 - 0.6 * (0.5 - 0.5 * math.cos(2 * math.pi * k))
    a = (ax, 1.0)
    b = (bx, 0.85)
    # B steps out of the right edge between 55% and 70% of the clip.
    if 0.55 <= k < 0.70:
        out = (k - 0.55) / 0.15
        bx = bx + 0.9 * math.sin(math.pi * out)
        b = (bx, 0.85) if bx < 1.08 else None
    return [a, b]


def main() -> None:
    out = sys.argv[1]
    seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 20
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
    h = int(sys.argv[4]) if len(sys.argv) > 4 else 720
    fps = 30
    still = cv2.imread(STILL)
    if still is None:
        raise SystemExit(f"Could not read {STILL}")
    sprites = [cut_out(still, box) for box in BOXES]
    writer = cv2.VideoWriter(out, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    truth = []
    for i in range(int(seconds * fps)):
        t = i / fps
        frame = background(w, h, t)
        pos = positions(t, seconds)
        boxes: list = [None, None]
        # Farther character first, so the nearer one covers it when they cross.
        for idx in sorted(range(2), key=lambda j: pos[j][1] if pos[j] else 0):
            p = pos[idx]
            if p is None:
                continue
            height = h * 0.62 * p[1]
            bottom = h * (0.7 + 0.2 * p[1])
            box = paste(frame, *sprites[idx], p[0] * w, bottom, height)
            boxes[idx] = None if box is None else [round(box[0] / w, 4), round(box[1] / h, 4),
                                                   round(box[2] / w, 4), round(box[3] / h, 4)]
        writer.write(frame)
        truth.append({"t": round(t, 4), "boxes": boxes})
    writer.release()
    with open(os.path.splitext(out)[0] + ".truth.json", "w") as f:
        json.dump({"fps": fps, "frames": truth}, f)
    print(f"wrote {out}: {seconds}s {w}x{h}")


if __name__ == "__main__":
    main()
