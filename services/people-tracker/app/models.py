"""
The three networks, on ONNX Runtime (CPU, or CUDA when there is a GPU):

- person detector: YOLOX-tiny trained on Human-Art (photos *and* drawn/3D people), 416x416;
- body pose: RTMPose-s, Halpe-26 keypoints (COCO-17 + head top, neck, hip centre, feet), 256x192;
- face landmarks: RTMPose-t on LaPa, 106 points (eyes, lips), 256x256.

All three are OpenMMLab models, Apache-2.0. The pre/post-processing follows mmpose's
top-down pipeline (as packaged by rtmlib, also Apache-2.0), written out here so the service
needs no GUI OpenCV build or extra packages.
"""
from __future__ import annotations

import logging
import os

import cv2
import numpy as np
import onnxruntime as ort

log = logging.getLogger("tracker.models")

DETECTOR_FILE = "detector.onnx"
BODY_FILE = "body.onnx"
FACE_FILE = "face.onnx"

# ImageNet statistics, RGB order (mmpose pipeline.json: Normalize to_rgb=True).
_MEAN = np.array([123.675, 116.28, 103.53], dtype=np.float32)
_STD = np.array([58.395, 57.12, 57.375], dtype=np.float32)


def providers_for(device: str) -> list[str]:
    available = ort.get_available_providers()
    if device in ("auto", "cuda") and "CUDAExecutionProvider" in available:
        return ["CUDAExecutionProvider", "CPUExecutionProvider"]
    if device == "cuda":
        log.warning("CUDA was asked for but ONNX Runtime has no CUDA provider here; using the CPU.")
    return ["CPUExecutionProvider"]


_pool_threads: int | None = None


def _use_global_pool(threads: int) -> None:
    """
    One thread pool for all three models. With a pool per model, each frame hands the CPU from
    one pool to the next and the idle pools' threads (spinning, or slow to wake) fight the busy
    one: measured 3-6x slower per frame than the models on their own.
    """
    global _pool_threads
    if _pool_threads is None:
        n = threads if threads > 0 else max(1, min(8, os.cpu_count() or 1))
        ort.set_global_thread_pool_sizes(n, 1)
        _pool_threads = n


def _session(path: str, device: str, threads: int) -> ort.InferenceSession:
    _use_global_pool(threads)
    opts = ort.SessionOptions()
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    opts.use_per_session_threads = False
    opts.log_severity_level = 3
    return ort.InferenceSession(path, opts, providers=providers_for(device))


class Detector:
    """People boxes, x1 y1 x2 y2 score, in the frame's pixels."""

    def __init__(self, path: str, device: str = "auto", threads: int = 0, size: int = 416):
        self.session = _session(path, device, threads)
        self.input = self.session.get_inputs()[0].name
        shape = self.session.get_inputs()[0].shape
        self.size = int(shape[2]) if isinstance(shape[2], int) else size

    def __call__(self, frame_bgr: np.ndarray, min_score: float = 0.1) -> np.ndarray:
        h, w = frame_bgr.shape[:2]
        ratio = min(self.size / h, self.size / w)
        nh, nw = int(h * ratio), int(w * ratio)
        padded = np.full((self.size, self.size, 3), 114, dtype=np.uint8)
        padded[:nh, :nw] = cv2.resize(frame_bgr, (nw, nh), interpolation=cv2.INTER_LINEAR)
        blob = padded.transpose(2, 0, 1)[None].astype(np.float32)
        dets, labels = self.session.run(None, {self.input: blob})
        dets = dets[0]
        labels = labels[0]
        keep = (labels == 0) & (dets[:, 4] >= min_score)
        out = dets[keep].astype(np.float32)
        out[:, :4] /= ratio
        out[:, [0, 2]] = out[:, [0, 2]].clip(0, w - 1)
        out[:, [1, 3]] = out[:, [1, 3]].clip(0, h - 1)
        # Drop slivers (a box squashed against the frame edge).
        size_ok = ((out[:, 2] - out[:, 0]) >= 4) & ((out[:, 3] - out[:, 1]) >= 4)
        return out[size_ok]


class TopDownPose:
    """An RTMPose (SimCC) model: keypoints inside given boxes, batched."""

    def __init__(self, path: str, device: str = "auto", threads: int = 0, padding: float = 1.25):
        self.session = _session(path, device, threads)
        self.input = self.session.get_inputs()[0].name
        _, _, ih, iw = self.session.get_inputs()[0].shape
        self.in_w, self.in_h = int(iw), int(ih)
        self.padding = padding

    def __call__(self, frame_bgr: np.ndarray, boxes: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """`boxes`: (N, 4) x1 y1 x2 y2. Returns keypoints (N, K, 2) in frame pixels and scores (N, K)."""
        if len(boxes) == 0:
            return np.zeros((0, 0, 2), np.float32), np.zeros((0, 0), np.float32)
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        crops, centers, scales = [], [], []
        for box in boxes:
            center, scale = _center_scale(box, self.padding, self.in_w / self.in_h)
            crop = cv2.warpAffine(rgb, _warp(center, scale, self.in_w, self.in_h), (self.in_w, self.in_h), flags=cv2.INTER_LINEAR)
            crops.append(((crop.astype(np.float32) - _MEAN) / _STD).transpose(2, 0, 1))
            centers.append(center)
            scales.append(scale)
        simcc_x, simcc_y = self.session.run(None, {self.input: np.stack(crops).astype(np.float32)})
        locs, scores = _simcc_maximum(simcc_x, simcc_y)
        # SimCC bins are half a pixel of the model input (split ratio 2).
        locs = locs / 2.0
        centers_a = np.array(centers, np.float32)[:, None, :]
        scales_a = np.array(scales, np.float32)[:, None, :]
        keypoints = locs / np.array([self.in_w, self.in_h], np.float32) * scales_a + centers_a - scales_a / 2
        return keypoints.astype(np.float32), scores.astype(np.float32)


def _center_scale(box: np.ndarray, padding: float, aspect: float) -> tuple[np.ndarray, np.ndarray]:
    x1, y1, x2, y2 = (float(v) for v in box[:4])
    center = np.array([(x1 + x2) / 2, (y1 + y2) / 2], np.float32)
    w, h = (x2 - x1) * padding, (y2 - y1) * padding
    # Grow the short side so the crop has the model's aspect ratio.
    if w > h * aspect:
        h = w / aspect
    else:
        w = h * aspect
    return center, np.array([w, h], np.float32)


def _warp(center: np.ndarray, scale: np.ndarray, out_w: int, out_h: int) -> np.ndarray:
    """Affine matrix taking the box (center, scale) onto the model input, no rotation."""
    sx = out_w / scale[0]
    sy = out_h / scale[1]
    return np.array(
        [[sx, 0, out_w / 2 - center[0] * sx], [0, sy, out_h / 2 - center[1] * sy]],
        dtype=np.float32,
    )


def _simcc_maximum(simcc_x: np.ndarray, simcc_y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    n, k, _ = simcc_x.shape
    x = simcc_x.reshape(n * k, -1)
    y = simcc_y.reshape(n * k, -1)
    locs = np.stack((x.argmax(1), y.argmax(1)), axis=-1).astype(np.float32)
    vals = 0.5 * (x.max(1) + y.max(1))
    locs[vals <= 0] = -1
    return locs.reshape(n, k, 2), vals.reshape(n, k)


class Models:
    def __init__(self, model_dir: str, device: str = "auto", threads: int = 0):
        paths = {name: os.path.join(model_dir, name) for name in (DETECTOR_FILE, BODY_FILE, FACE_FILE)}
        missing = [name for name, path in paths.items() if not os.path.isfile(path)]
        if missing:
            raise FileNotFoundError(f"Model files missing in {model_dir}: {', '.join(missing)}. Run scripts/fetch_models.py.")
        self.detector = Detector(paths[DETECTOR_FILE], device, threads)
        self.body = TopDownPose(paths[BODY_FILE], device, threads)
        # Face boxes are made from the head's keypoints and are already loose, so less padding.
        self.face = TopDownPose(paths[FACE_FILE], device, threads, padding=1.1)
        self.providers = self.detector.session.get_providers()
