"""
Times the tracker on a clip and, when a ground-truth file from make_test_clip.py sits next to it,
scores it: how much of each character's screen time was found, and how many times a character's
id changed (a swap or a lost-and-new person).

    python scripts/benchmark.py clip.mp4 [fps] [threads] [detect_every]
"""
from __future__ import annotations

import json
import os
import sys
import time
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))

from app.models import Models  # noqa: E402
from app.pipeline import Limits, track_video  # noqa: E402
from app.tracker import iou_matrix  # noqa: E402

import numpy as np  # noqa: E402


def score(result: dict, truth: dict) -> dict:
    """
    Per frame, each detected person is given to at most one character (best overlap first), so a
    character hidden behind the other isn't counted as found through the other's box.
    """
    by_t = {round(f["t"], 3): f for f in result["frames"]}
    seen = [0, 0]
    found = [0, 0]
    switches = [0, 0]
    ids: list[Counter] = [Counter(), Counter()]
    last: list[int | None] = [None, None]
    for frame in truth["frames"]:
        got = by_t.get(round(frame["t"], 3))
        if got is None:
            continue
        boxes = [b for b in frame["boxes"]]
        for who in range(2):
            if boxes[who] is not None:
                seen[who] += 1
        if not got["people"]:
            continue
        pboxes = np.array([p["box"] for p in got["people"]])
        pairs = []
        for who in range(2):
            if boxes[who] is None:
                continue
            iou = iou_matrix(np.array([boxes[who]]), pboxes)[0]
            pairs += [(float(iou[k]), who, k) for k in range(len(iou)) if iou[k] >= 0.3]
        used_w, used_k = set(), set()
        for _, who, k in sorted(pairs, reverse=True):
            if who in used_w or k in used_k:
                continue
            used_w.add(who)
            used_k.add(k)
            found[who] += 1
            pid = got["people"][k]["id"]
            ids[who][pid] += 1
            if last[who] is not None and pid != last[who]:
                switches[who] += 1
            last[who] = pid
    return {
        f"character{w + 1}": {
            "found": f"{found[w]}/{seen[w]} ({100 * found[w] / max(1, seen[w]):.1f}%)",
            "ids": dict(ids[w]),
            "idSwitches": switches[w],
        }
        for w in range(2)
    }


def main() -> None:
    clip = sys.argv[1]
    fps = int(sys.argv[2]) if len(sys.argv) > 2 else 15
    threads = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    t0 = time.perf_counter()
    models = Models(os.path.join(HERE, "..", "models"), "auto", threads)
    load = time.perf_counter() - t0
    detect_every = int(sys.argv[4]) if len(sys.argv) > 4 else 2
    result = track_video(models, clip, Limits(max_seconds=1800, max_side=8192), fps=fps, detect_every=detect_every)
    out = {"modelLoadSeconds": round(load, 2), "durationSeconds": result["duration"], **result["stats"],
           "realtimeFactor": round(result["duration"] / max(1e-6, result["stats"]["seconds"]), 2)}
    truth_path = os.path.splitext(clip)[0] + ".truth.json"
    if os.path.isfile(truth_path):
        with open(truth_path) as f:
            out["accuracy"] = score(result, json.load(f))
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
