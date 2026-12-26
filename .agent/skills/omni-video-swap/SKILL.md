---
name: omni-video-swap
description: End-to-end YouTube/local video character, style, and background swap pipeline using yt-dlp, ffmpeg, Gemini Nano Banana 3 (consistent reference images), and Gemini Omni 1.2 Flash (parallel chunk editing). Automatically downloads/normalizes any video, strips captions/watermarks, chunks to <=13s, swaps characters/backgrounds consistently, stitches frame-accurately, remuxes untouched original audio, and generates a bold YouTube thumbnail + SEO metadata.
---

# Omni Video Swap Pipeline

Use this skill whenever the user supplies a YouTube URL (or local `.mp4`) and asks to replace characters, upgrade visuals, swap the background, remove letterbox text/watermarks, and keep the original audio.

## Prerequisites
- `yt-dlp`, `ffmpeg`, `ffprobe`, and Python 3.10+ with `google-genai >= 2.30.1`.
- `GEMINI_API_KEY` set in the environment (User env on Windows, or shell env).
- Helper script from the `gemini-omni-flash-api` skill:
  `C:\Users\DEV01\.gemini\config\plugins\gemini-api\skills\gemini-omni-flash-api\scripts\video\generate_video.py`

## Step-by-Step Workflow

### 1. Download & Inspect Source Video
- Create a clean scratch folder (never pollute the repo root; put final deliverables in `renders/<slug>/` which is gitignored).
- Fetch metadata:
  ```powershell
  yt-dlp --dump-json --no-download "<URL>"
  ```
- Download best MP4 ≤ 1280px height:
  ```powershell
  yt-dlp -f "bestvideo[height<=1280][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --merge-output-format mp4 -o "<dir>\source.%(ext)s" "<URL>"
  ```
- Extract a contact sheet (`tile=4x4`) and inspect with `read_file` to check orientation (`9:16` vs `16:9`), duration, and any letterbox captions/watermarks to crop out.

### 2. Clean, Normalize & Chunk (≤ 13 s per chunk)
- **Remove letterbox captions/watermarks** when requested: detect the active frame bounds (`cropdetect`) and re-pad cleanly with pure black (e.g., `crop=720:714:0:286,pad=720:1280:0:283:black`).
- **Normalize to H.264 24 fps (`yuv420p`) and strip audio (`-an`)** before uploading to Gemini Omni:
  - Stripping audio prevents false `content_blocked` rejections on raw speech/audio tracks.
  - The untouched original audio stream is remuxed back at Step 5.
- Split into chunks of `12–13 s` (`gemini-omni-1.2-flash` hard cap is `15 s`).

### 3. Generate Consistent Reference Images (`gemini-nano-banana-3`)
- Use `http_options={'api_version': 'v1beta'}` and `generation_config={'image_config': {'aspect_ratio': '16:9' | '9:16'}}` (do **not** pass `output_mime_type` inside `image_config`).
- Generate one clean reference image per character (and optionally one empty room/background reference if doing a background swap).
- **Likeness safety tip:** For fictional/mythological/superhero characters, describe an original fictional design (e.g., winged helmet, distinctive armor/scales) rather than a real actor's likeness to avoid `content_blocked` errors on Omni.
- Match the art style of the source video (live-action photo for live-action clips; hand-painted anime illustration for anime clips).
- Save returned JPEG bytes as `.jpg` so MIME detection matches during upload.

### 4. Batch-Edit Chunks with `gemini-omni-1.2-flash`
- Write `jobs.json` referencing the **same** character/background image paths across every chunk for frame-to-frame consistency.
- Run:
  ```powershell
  python "<generate_video.py>" --batch "<dir>\jobs.json" --concurrency 4
  ```
- **Prompt tips:**
  - Keep prompts short and direct (`"Replace the person on the right with the character in the first image..."`, `"Keep everything else the same."`).
  - If a chunk fails with `content_blocked` or `prohibited_content`, retry with a shorter/neutral prompt (`"Transform the person on the right..."` / `"Change only the background..."`).
  - If a chunk fails with `recitation`, rephrase as a creative restyle (`"Reimagine this animated battle with enhanced cinematic lighting..."`).
- Optionally run a **second pass** (audio-stripped edited chunks + one `bg_*.jpg` reference) to swap the background consistently across all chunks.

### 5. Stitch Frame-Accurately & Remux Original Audio
- Probe each `edited_N.mp4` video stream duration, then concatenate with `trim` + `setpts=PTS-STARTPTS` and map the **original** audio stream (`-map 4:a:0 -c:a copy -shortest`):
  ```powershell
  ffmpeg -y -i edited_0.mp4 -i edited_1.mp4 ... -i source.mp4 `
    -filter_complex "[0:v]trim=0:12,setpts=PTS-STARTPTS[v0];...[v0][v1]...concat=n=N:v=1:a=0[vout]" `
    -map "[vout]" -map N:a:0 -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p `
    -c:a copy -movflags +faststart -shortest "<out>.mp4"
  ```
- Generate preview contact sheets for every edited chunk and verify consistency before reporting completion.

### 6. Thumbnail & YouTube SEO Pack
- Pick the sharpest peak-action frame from the final stitched video (no motion blur, clear expressions/clash).
- Overlay bold Impact (`C:\Windows\Fonts\impact.ttf`) top headline + bottom crimson/gold punchline pill via `ffmpeg drawtext`, keeping faces and key action completely uncovered.
- Provide ready-to-use **Title**, **Description**, **Tags**, **Category**, and **Visibility/Schedule** suggestion.
