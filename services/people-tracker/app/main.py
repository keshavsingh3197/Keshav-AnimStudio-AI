"""
HTTP API of the people tracker.

GET  /health  -> {"status": "ok", "ready": bool}. No auth: the browser calls it to see whether the
               tracker is there before choosing it over its own analysis.
POST /track   -> the video as the raw request body (Content-Type video/mp4, video/webm or
               video/quicktime), options in the query string (fps, x, y, w, h). Needs a family SSO
               token. Answers with NDJSON lines: {"type":"progress","share":0.42} ... then one
               {"type":"result", ...} (see pipeline.track_video) or {"type":"error","message":...}.

The body is read in chunks straight to a temp file, so the size limit holds while uploading, and
the file is deleted when the request ends. Errors never carry stack traces or paths.
"""
from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import math
import os
import tempfile
import threading
import time
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from starlette.types import ASGIApp, Receive, Scope, Send

from .auth import AuthError, authenticate
from .config import Settings, load_settings
from .pipeline import Limits, Region, VideoError, track_video

log = logging.getLogger("tracker")

ALLOWED_TYPES = {"video/mp4", "video/webm", "video/quicktime", "video/x-matroska"}
CHUNK = 1024 * 1024


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status,
                        headers={"Cache-Control": "no-store"})


def _looks_like_video(head: bytes) -> bool:
    """MP4/MOV ('ftyp' box at offset 4) or Matroska/WebM (EBML magic)."""
    return (len(head) >= 12 and head[4:8] == b"ftyp") or head[:4] == b"\x1a\x45\xdf\xa3"


def _float_param(request: Request, name: str, default: float) -> float:
    raw = request.query_params.get(name)
    if raw is None:
        return default
    if len(raw) > 32:
        raise ValueError(name)
    value = float(raw)
    if not math.isfinite(value) or not 0.0 <= value <= 1.0:
        raise ValueError(name)
    return value


def parse_options(request: Request, settings: Settings) -> tuple[int, Region]:
    raw_fps = request.query_params.get("fps")
    fps = settings.default_fps
    if raw_fps is not None:
        if not raw_fps.isdigit() or not 1 <= int(raw_fps) <= 30:
            raise ValueError("fps")
        fps = int(raw_fps)
    region = Region(
        x=_float_param(request, "x", 0.0), y=_float_param(request, "y", 0.0),
        w=_float_param(request, "w", 1.0), h=_float_param(request, "h", 1.0),
    )
    if region.w < 0.02 or region.h < 0.02 or region.x + region.w > 1.0001 or region.y + region.h > 1.0001:
        raise ValueError("region")
    return fps, region


class SecurityHeaders:
    """Plain ASGI middleware (works with streaming): no sniffing, no caching, no referrer."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                headers += [(b"x-content-type-options", b"nosniff"), (b"referrer-policy", b"no-referrer"),
                            (b"cache-control", b"no-store")]
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_headers)


def create_app(settings: Settings | None = None, models=None) -> FastAPI:
    # No-op when logging is already set up (python -m app); gives the container its log lines.
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    settings = settings or load_settings()
    state: dict = {"models": models, "load_error": None}
    gate = asyncio.Semaphore(settings.max_concurrent)

    @contextlib.asynccontextmanager
    async def lifespan(_app: FastAPI):
        if state["models"] is None:
            try:
                from .models import Models
                state["models"] = await asyncio.to_thread(Models, settings.model_dir, settings.device, settings.threads)
                log.info("models.loaded providers=%s", state["models"].providers)
            except Exception:  # noqa: BLE001 - the service stays up and says it isn't ready
                log.exception("models.load_failed")
                state["load_error"] = "The tracking models are not installed."
        yield

    app = FastAPI(title="People tracker", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
        allow_credentials=False,
        # Lets the hosted studio page (https) call a tracker on the user's own computer: Chrome
        # asks first (Private Network Access), and only the allowed origins get a yes.
        allow_private_network=True,
        max_age=600,
    )
    app.add_middleware(SecurityHeaders)

    @app.exception_handler(Exception)
    async def unexpected(_request: Request, _exc: Exception):  # pragma: no cover - last resort
        log.exception("request.failed")
        return _error(500, "internal", "The tracker hit a problem. Try again.")

    @app.get("/health")
    async def health():
        return {"status": "ok", "ready": state["models"] is not None}

    @app.post("/track")
    async def track(request: Request):
        client = request.client.host if request.client else None
        origin = request.headers.get("origin")
        if origin is not None and origin.rstrip("/") not in settings.allowed_origins:
            log.warning("request.refused reason=origin ip=%s", client)
            return _error(403, "forbidden", "This site may not use the tracker.")
        try:
            caller = authenticate(settings, request.headers.get("authorization"), client)
        except AuthError as err:
            return _error(err.status, err.code, err.message)

        if state["models"] is None:
            return _error(503, "not-ready", state["load_error"] or "The tracker is still starting.")
        content_type = (request.headers.get("content-type") or "").split(";")[0].strip().lower()
        if content_type not in ALLOWED_TYPES:
            return _error(415, "unsupported-type", "Send the video as MP4, WebM or MOV.")
        length = request.headers.get("content-length")
        if length is not None and (not length.isdigit() or int(length) > settings.max_upload_bytes):
            return _error(413, "too-large", f"The video is larger than {settings.max_upload_mb} MB.")
        try:
            fps, region = parse_options(request, settings)
        except ValueError:
            return _error(400, "bad-options", "fps must be 1-30 and the region x, y, w, h must lie inside 0-1.")

        if gate.locked():
            return _error(429, "busy", "The tracker is busy with another video. Try again in a minute.")
        await gate.acquire()
        path = None
        try:
            path = await _receive_video(request, settings)
        except VideoError as err:
            gate.release()
            _remove(path)
            return _error(413 if "larger" in str(err) else 400, "bad-video", str(err))
        except Exception:
            gate.release()
            _remove(path)
            log.exception("upload.failed")
            return _error(400, "bad-video", "The upload did not arrive in one piece. Try again.")

        log.info("track.start user=%s ip=%s fps=%s", caller.subject, client, fps)
        job = Job(state["models"], path, settings, fps, region, gate, caller.subject)
        return StreamingResponse(job.stream(), media_type="application/x-ndjson")

    return app


async def _receive_video(request: Request, settings: Settings) -> str:
    fd, path = tempfile.mkstemp(prefix="track-", suffix=".video", dir=settings.temp_dir)
    total = 0
    try:
        with os.fdopen(fd, "wb") as out:
            head = b""
            async for chunk in request.stream():
                total += len(chunk)
                if total > settings.max_upload_bytes:
                    raise VideoError(f"The video is larger than {settings.max_upload_mb} MB.")
                if len(head) < 12:
                    head += chunk[: 12 - len(head)]
                out.write(chunk)
        if total == 0 or not _looks_like_video(head):
            raise VideoError("This file is not an MP4, WebM or MOV video.")
        return path
    except BaseException:
        _remove(path)
        raise


def _remove(path: str | None) -> None:
    if path:
        with contextlib.suppress(OSError):
            os.remove(path)


class Job:
    """
    One video being tracked on a worker thread. Started before the response so the gate and the
    temp file are released when the work really ends, even if the browser never reads the stream.
    """

    def __init__(self, models, path: str, settings: Settings, fps: int, region: Region,
                 gate: asyncio.Semaphore, subject: str):
        self.loop = asyncio.get_running_loop()
        self.queue: asyncio.Queue = asyncio.Queue()
        self.cancelled = threading.Event()
        self.subject = subject
        self.started = time.perf_counter()
        limits = Limits(settings.max_seconds, settings.max_side)

        def work() -> dict:
            return track_video(models, path, limits, fps, region,
                               on_progress=self._progress, is_cancelled=self.cancelled.is_set)

        def finished(_future) -> None:
            _remove(path)
            gate.release()

        self.task = self.loop.run_in_executor(None, work)
        self.task.add_done_callback(finished)

    def _progress(self, share: float) -> None:
        self.loop.call_soon_threadsafe(self.queue.put_nowait, {"type": "progress", "share": round(share, 3)})

    async def stream(self) -> AsyncIterator[bytes]:
        try:
            yield _line({"type": "progress", "share": 0})
            while not self.task.done():
                getter = asyncio.ensure_future(self.queue.get())
                done, _ = await asyncio.wait({getter, self.task}, timeout=5, return_when=asyncio.FIRST_COMPLETED)
                if getter in done:
                    yield _line(getter.result())
                else:
                    getter.cancel()
                    if not done:
                        # Keeps proxies from closing a quiet connection.
                        yield _line({"type": "progress"})
            try:
                result = self.task.result()
            except VideoError as err:
                yield _line({"type": "error", "message": str(err)})
                return
            except Exception:
                log.exception("track.failed user=%s", self.subject)
                yield _line({"type": "error", "message": "The video could not be analysed. Try again."})
                return
            log.info("track.done user=%s frames=%s seconds=%.1f", self.subject, len(result["frames"]),
                     time.perf_counter() - self.started)
            yield _line({"type": "result", **result})
        finally:
            # The browser went away (or the result was sent): stop the worker at its next frame.
            self.cancelled.set()


def _line(obj: dict) -> bytes:
    return (json.dumps(obj, separators=(",", ":")) + "\n").encode()
