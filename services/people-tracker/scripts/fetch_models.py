"""
Downloads the three ONNX models from OpenMMLab (Apache-2.0) and checks them against pinned
SHA-256 sums, so a changed or tampered file is refused. Used by the Dockerfile at build time and
by developers once: `python scripts/fetch_models.py [target_dir]` (default: ./models).
Standard library only.
"""
from __future__ import annotations

import hashlib
import io
import os
import sys
import urllib.request
import zipfile

BASE = "https://download.openmmlab.com/mmpose/v1/projects/rtmposev1/onnx_sdk/"

# name -> (archive, archive sha256, model sha256)
MODELS = {
    "detector.onnx": (
        "yolox_tiny_8xb8-300e_humanart-6f3252f9.zip",
        "36e09ca555916253fa1b5d51bec01e48e98e1f0af966c51ce3e844d8c8fc4cfc",
        "ceb11c07298f95c50d7c5abeb906d03340c85f23aa79e3e66966e7fb6c307250",
    ),
    "body.onnx": (
        "rtmpose-s_simcc-body7_pt-body7-halpe26_700e-256x192-7f134165_20230605.zip",
        "0b3d2545ab048c403c3824af8320f0842c52570f5bc1b6745087749f4fef3a28",
        "85c5d669aa0b0c7969799ea9e0620d3b8c1d3c2b6878243e98a1ef8351457986",
    ),
    "face.onnx": (
        "rtmpose-t_simcc-face6_pt-in1k_120e-256x256-df79d9a5_20230529.zip",
        "7fd065c7d5738354d97c78dcc86bdb0a1e3c7ce71b3497b87517dffc6603c3f6",
        "240da5ebaa6f00e88d11e0f58e188f023cb4ec171e19cc185ed8aea87072394f",
    ),
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fetch(target: str) -> None:
    os.makedirs(target, exist_ok=True)
    for name, (archive, archive_sum, model_sum) in MODELS.items():
        out = os.path.join(target, name)
        if os.path.isfile(out):
            with open(out, "rb") as f:
                if sha256(f.read()) == model_sum:
                    print(f"{name}: already there")
                    continue
        print(f"{name}: downloading {archive}")
        with urllib.request.urlopen(BASE + archive, timeout=120) as resp:  # noqa: S310 - fixed https URL
            data = resp.read()
        if sha256(data) != archive_sum:
            raise SystemExit(f"{archive}: checksum mismatch, refusing it.")
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            members = [m for m in zf.namelist() if m.endswith("end2end.onnx")]
            if len(members) != 1:
                raise SystemExit(f"{archive}: expected one end2end.onnx inside.")
            model = zf.read(members[0])
        if sha256(model) != model_sum:
            raise SystemExit(f"{archive}: model checksum mismatch, refusing it.")
        with open(out, "wb") as f:
            f.write(model)
        print(f"{name}: ok ({len(model) // (1024 * 1024)} MB)")


if __name__ == "__main__":
    fetch(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "models"))
