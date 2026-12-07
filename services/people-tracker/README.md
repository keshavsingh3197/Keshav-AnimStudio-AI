# People tracker

An optional Python service for **Video → Cartoon**. It finds everyone in an uploaded video and
gives each person one id for the whole clip, with their face box, mouth open, blink and the 33
body landmarks the cartoon rig uses. When it isn't running, the page does the same work in the
browser, more slowly and with less accurate tracking.

Why it exists, and why this stack: [docs/PEOPLE_TRACKER.md](../../docs/PEOPLE_TRACKER.md).

## Run it on your computer

Python 3.11 or newer. One command from the repo root (the first run sets everything up; `run.bat`
also starts it in its own tab):

```powershell
npm run tracker          # or: npm run tracker:gpu   (NVIDIA GPU)
```

It makes `.venv`, installs the pinned packages, fetches the models and starts on
`http://127.0.0.1:5190`. Without a signing key in `.env` it runs in local development mode (no
token, this computer only). By hand:

```powershell
cd services/people-tracker
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt     # requirements-gpu.txt for an NVIDIA GPU
.venv\Scripts\python scripts\fetch_models.py               # about 63 MB, checksums verified
copy .env.example .env                                     # then put the family SSO signing key in .env
.venv\Scripts\python -m app                                # http://127.0.0.1:5190
```

`python -m app` reads its settings from environment variables and from `.env` (for any variable
not already set). With Docker:

```powershell
docker build -t people-tracker services/people-tracker
docker run --rm -p 127.0.0.1:5190:8080 --env-file services/people-tracker/.env people-tracker
```

Open Video → Cartoon (local dev or studio.keshavsingh.in). It uses the tracker automatically:
under the upload box it says "running on this computer", and the analysis step ends with
"(people tracker)". Untick "People tracker (on by default)" to always use the browser.

For development without a token: `TRACKER_AUTH_MODE=local` and `TRACKER_ENV=development`. Only
callers on the same computer are accepted, and production refuses this mode at start-up.

## API

| | |
|---|---|
| `GET /health` | `{"status":"ok","ready":true}`. No auth; the page calls it to find the tracker. |
| `POST /track?fps=15&x=0&y=0&w=1&h=1` | The video is the raw request body (`Content-Type: video/mp4`, `video/webm`, `video/quicktime` or `video/x-matroska`). Requires `Authorization: Bearer <family SSO access token>`. `x y w h` is the part of the frame to analyse, 0–1. |

`/track` streams NDJSON: `{"type":"progress","share":0.42}` lines, then one
`{"type":"result","frames":[{"t":0.0,"people":[{"id":1,"box":[...],"face":{...}|null,"body":[[x,y,v]×33],"look":[r,g,b,r,g,b]}]}],...}`,
or `{"type":"error","message":"..."}`.

Limits, all set by environment variables (see `.env.example`): 200 MB per upload, 180 s per
video, 3840 px per side, one video at a time (`429` when busy). Uploads go to a temp file that is
deleted when the request ends. Errors never include stack traces or paths.

## Security

- Tokens are checked the same way as in the .NET API: HS256 only, issuer `keshavsingh-idp`,
  audience `keshavsingh-apps`, `exp`/`sub` required, 60 s clock skew, and the shared key from
  `TRACKER_JWT_SIGNING_KEY` (at least 32 bytes; start-up fails without it).
  `TRACKER_REQUIRED_ROLES` can limit access to some roles.
- CORS and the server-side `Origin` check allow only `TRACKER_ALLOWED_ORIGINS`. The Private
  Network Access preflight, which lets the hosted page call `localhost`, is answered only for
  those origins.
- Auth failures are logged with time, source IP and the reason. No video content or personal
  data is logged.
- Models are pinned by SHA-256 in `scripts/fetch_models.py`. Python packages are pinned in
  `requirements*.txt`.

## Tests and timings

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest tests                       # the real-model test is skipped without models
.venv\Scripts\python scripts\make_test_clip.py clip.mp4    # synthetic clip with ground truth
.venv\Scripts\python scripts\benchmark.py clip.mp4 15 8     # fps, threads; prints timings and id accuracy
```
