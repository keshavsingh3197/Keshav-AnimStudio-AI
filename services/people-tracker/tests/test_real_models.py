"""
End to end on the real models and the synthetic crossing clip (scripts/make_test_clip.py).
Skipped when the models haven't been fetched (python scripts/fetch_models.py).
"""
import json
import os
import subprocess
import sys

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(ROOT, "models")
pytestmark = pytest.mark.skipif(
    not all(os.path.isfile(os.path.join(MODELS, n)) for n in ("detector.onnx", "body.onnx", "face.onnx")),
    reason="models not fetched",
)


def test_two_characters_crossing_keep_one_id_each(tmp_path):
    from app.models import Models
    from app.pipeline import Limits, track_video

    sys.path.insert(0, os.path.join(ROOT, "scripts"))
    from benchmark import score

    clip = os.path.join(tmp_path, "crossing.mp4")
    subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "make_test_clip.py"), clip, "8", "640", "360"],
                   check=True, capture_output=True)
    result = track_video(Models(MODELS, "cpu", 4), clip, Limits(60, 4096), fps=10)
    with open(os.path.splitext(clip)[0] + ".truth.json") as f:
        accuracy = score(result, json.load(f))

    ids = {p["id"] for frame in result["frames"] for p in frame["people"]}
    assert ids == {1, 2}, accuracy
    for who in ("character1", "character2"):
        main_id, main_count = max(accuracy[who]["ids"].items(), key=lambda kv: kv[1])
        assert main_count / sum(accuracy[who]["ids"].values()) > 0.95, accuracy
    assert {max(accuracy[w]["ids"], key=accuracy[w]["ids"].get) for w in ("character1", "character2")} == {1, 2}
    person = result["frames"][0]["people"][0]
    assert len(person["body"]) == 33
