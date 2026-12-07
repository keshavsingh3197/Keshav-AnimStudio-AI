import os
import sys

import cv2
import numpy as np
import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from app.config import Settings  # noqa: E402

TEST_KEY = "test-only-signing-key-0123456789-abcdef"  # synthetic, 39 bytes


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(auth_mode="jwt", env="production", jwt_signing_key=TEST_KEY, temp_dir=str(tmp_path),
                    max_upload_mb=5, max_seconds=10)


def write_clip(path: str, seconds: float = 1.0, fps: int = 10, size=(160, 120)) -> str:
    """A small synthetic MP4: a bright box moving across a dark frame."""
    w, h = size
    writer = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    for i in range(int(seconds * fps)):
        frame = np.full((h, w, 3), 30, np.uint8)
        x = 10 + i * 4
        cv2.rectangle(frame, (x, 30), (x + 30, 100), (60, 160, 60), -1)
        writer.write(frame)
    writer.release()
    return path
