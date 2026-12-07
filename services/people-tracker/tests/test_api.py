import json
import os
from dataclasses import replace

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from conftest import write_clip
from test_auth import token


class FakeDetector:
    def __call__(self, frame, min_score=0.1):
        h, w = frame.shape[:2]
        return np.array([[w * 0.1, h * 0.1, w * 0.5, h * 0.9, 0.9]], np.float32)


class FakePose:
    def __init__(self, k: int, score: float):
        self.k, self.score = k, score

    def __call__(self, frame, boxes):
        n = len(boxes)
        xy = np.zeros((n, self.k, 2), np.float32)
        for i, b in enumerate(boxes):
            xy[i, :, 0] = np.linspace(b[0], b[2], self.k)
            xy[i, :, 1] = np.linspace(b[1], b[3], self.k)
        return xy, np.full((n, self.k), self.score, np.float32)


class FakeModels:
    providers = ["FakeProvider"]

    def __init__(self):
        self.detector = FakeDetector()
        self.body = FakePose(26, 0.9)
        self.face = FakePose(106, 0.1)


@pytest.fixture
def client(settings):
    app = create_app(settings, models=FakeModels())
    with TestClient(app) as c:
        yield c


@pytest.fixture
def clip(tmp_path):
    return write_clip(os.path.join(tmp_path, "clip.mp4"), seconds=1.0, fps=10)


def auth():
    return {"Authorization": f"Bearer {token()}"}


def read_lines(response):
    return [json.loads(line) for line in response.text.splitlines() if line.strip()]


def test_health_needs_no_token(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "ready": True}
    assert r.headers["x-content-type-options"] == "nosniff"


def test_track_needs_a_token(client, clip):
    with open(clip, "rb") as f:
        r = client.post("/track", content=f.read(), headers={"Content-Type": "video/mp4"})
    assert r.status_code == 401
    body = r.json()
    assert body["error"]["code"] == "unauthorized"
    assert "Traceback" not in r.text


def test_track_streams_progress_then_people(client, clip):
    with open(clip, "rb") as f:
        r = client.post("/track?fps=10", content=f.read(), headers={**auth(), "Content-Type": "video/mp4"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/x-ndjson")
    lines = read_lines(r)
    assert lines[0]["type"] == "progress"
    result = lines[-1]
    assert result["type"] == "result"
    assert result["width"] == 160 and result["height"] == 120
    assert len(result["frames"]) == 10
    person = result["frames"][5]["people"][0]
    assert person["id"] == 1
    assert len(person["body"]) == 33
    assert person["face"] is None  # the fake face model is unsure
    assert len(person["look"]) == 6
    assert result["stats"]["framesAnalysed"] == 10


def test_region_is_applied(client, clip):
    with open(clip, "rb") as f:
        r = client.post("/track?x=0.5&y=0&w=0.5&h=1", content=f.read(),
                        headers={**auth(), "Content-Type": "video/mp4"})
    result = read_lines(r)[-1]
    assert result["region"] == {"x": 0.5, "y": 0.0, "w": 0.5, "h": 1.0}
    assert abs(result["aspect"] - (80 / 120)) < 0.02


@pytest.mark.parametrize("query", ["fps=0", "fps=31", "fps=abc", "x=-0.1", "w=1.5", "x=0.8&w=0.5", "w=0.001", "x=nan"])
def test_bad_options_are_refused(client, clip, query):
    with open(clip, "rb") as f:
        r = client.post(f"/track?{query}", content=f.read(), headers={**auth(), "Content-Type": "video/mp4"})
    assert r.status_code == 400


def test_wrong_type_and_non_video_are_refused(client):
    r = client.post("/track", content=b"hello", headers={**auth(), "Content-Type": "text/plain"})
    assert r.status_code == 415
    r = client.post("/track", content=b"<html>not a video at all</html>", headers={**auth(), "Content-Type": "video/mp4"})
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "bad-video"


def test_too_large_is_refused(client, settings):
    big = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * (settings.max_upload_bytes + 10)
    r = client.post("/track", content=big, headers={**auth(), "Content-Type": "video/mp4"})
    assert r.status_code == 413


def test_too_long_is_refused(settings, tmp_path):
    short = replace(settings, max_seconds=1)
    app = create_app(short, models=FakeModels())
    path = write_clip(os.path.join(tmp_path, "long.mp4"), seconds=3, fps=10)
    with TestClient(app) as c, open(path, "rb") as f:
        r = c.post("/track", content=f.read(), headers={**auth(), "Content-Type": "video/mp4"})
    last = read_lines(r)[-1]
    assert last["type"] == "error"
    assert "longer than 1 seconds" in last["message"]


def test_unreadable_video_reports_a_plain_error(client):
    junk = b"\x00\x00\x00\x18ftypmp42" + os.urandom(4000)
    r = client.post("/track", content=junk, headers={**auth(), "Content-Type": "video/mp4"})
    last = read_lines(r)[-1]
    assert last["type"] == "error"
    assert "Traceback" not in r.text and "\\" not in last["message"]


def test_other_sites_are_refused(client, clip):
    with open(clip, "rb") as f:
        r = client.post("/track", content=f.read(),
                        headers={**auth(), "Content-Type": "video/mp4", "Origin": "https://evil.example"})
    assert r.status_code == 403


def test_cors_preflight_allows_the_studio_and_private_network(client):
    r = client.options("/track", headers={
        "Origin": "https://studio.keshavsingh.in",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type",
        "Access-Control-Request-Private-Network": "true",
    })
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == "https://studio.keshavsingh.in"
    assert r.headers["access-control-allow-private-network"] == "true"
    r = client.options("/track", headers={
        "Origin": "https://evil.example",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Private-Network": "true",
    })
    # The preflight fails and names no origin, so the browser never sends the request.
    assert r.status_code == 400
    assert "access-control-allow-origin" not in r.headers


def test_not_ready_without_models(settings, tmp_path):
    missing = replace(settings, model_dir=str(tmp_path / "nothing"))
    with TestClient(create_app(missing)) as c:
        assert c.get("/health").json()["ready"] is False
        r = c.post("/track", content=b"x", headers={**auth(), "Content-Type": "video/mp4"})
        assert r.status_code == 503
        assert str(tmp_path) not in r.text


def test_temp_files_are_removed(client, clip, settings):
    with open(clip, "rb") as f:
        client.post("/track", content=f.read(), headers={**auth(), "Content-Type": "video/mp4"})
    assert [n for n in os.listdir(settings.temp_dir) if n.startswith("track-")] == []
