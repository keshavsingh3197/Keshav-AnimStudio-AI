---
name: keshav-visual-story-studio
description: End-to-end Keshav Singh visual storytelling & devotional/anime video pipeline for YouTube Shorts (9:16) and full videos (16:9). Supports both Configured AI (gemini-nano-banana-3, lyria-3.5, gemini-omni-1.2-flash) and External AI Prompt-Pack templates (Google Flow, Midjourney, ChatGPT, Gemini Web), Ken Burns scene-by-scene animated paintings, audio-synced RMS lip-sync speech visualization, clean circular speaker PiP (watermark/letterbox removed), crisp Chrome Canvas Nirmala UI Devanagari captions, bold high-CTR Hindi/English thumbnails, OneDrive mobile upload packs, and direct YouTube native scheduling via AnimStudio AI.
---

# Keshav Visual Story Studio

Use this skill whenever the user shares a YouTube URL (or topic/script) and wants:
- A complete **summary + scene-by-scene animated 2D/mythological/storybook video** (`16:9` or `9:16`)
- An **audio-synced speech visualization Short** (lip-sync avatar + waveform + kinetic Hindi/English captions)
- A **clean circular speaker PiP** (*कथावाचक*, *रावण*, *श्री कृष्ण*, etc.) with source black bars/watermarks/captions cropped out
- **Bold Hindi/English YouTube thumbnails** + **high-SEO metadata** + **best IST schedule times**
- **Direct YouTube native scheduled upload** (via AnimStudio AI `localhost:4200`) **or OneDrive mobile upload pack** (for adding trending songs on mobile)

---

## Mode Selection (Always Offer Both!)

1. **Configured AI Mode (Auto):**
   - Uses `GEMINI_API_KEY` (check Windows User env: `[Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')` if unset in shell).
   - Images: `gemini-nano-banana-3` (fallback: `gemini-nano-banana-2.1`, `gemini-3.1-flash-lite-image`) via `client.interactions.create(..., generation_config={"image_config": {"aspect_ratio": "9:16"|"16:9"}})`.
   - Music / BGM: `lyria-3.5` via `client.interactions.create(model="lyria-3.5", input=...)`.
   - Video swap: `gemini-omni-1.2-flash` (delegate to `omni-video-swap` skill).
   - Narration (only when requested instead of original audio): `edge_tts` (`hi-IN-MadhurNeural` / `hi-IN-SwaraNeural`).

2. **External AI Prompt-Pack Mode (Zero API Cost / Bring Your Own Art):**
   - Always save a structured `prompts.txt` + `scene_plan.json` containing:
     - Unified style prefix (no text, no captions, no watermarks, no borders, exact aspect ratio `9:16` or `16:9`)
     - Numbered scene filenames matching AnimStudio's `artwork-pack.ts` conventions (`scene_1.jpg` … `scene_N.jpg`, `thumbnail_bg.jpg`)
     - Exact timestamp ranges (`start` → `end`) and spoken Hindi/English lines for each scene
   - User generates images in Google Flow, Midjourney, ChatGPT, or Gemini Web, drops them into the folder, and runs the local HTML5 Canvas + `ffmpeg` renderer with **0 API calls**.

---

## End-to-End Workflow

### 1. Inspect Source & Extract Transcript + Bounds
- Output directory: `d:\GITHUB\Keshav-AnimStudio-AI\renders\<slug>\` (gitignored).
- Fetch metadata + download video/audio + auto-captions:
  ```powershell
  yt-dlp --dump-json --no-warnings "<URL>"
  yt-dlp -f "bestvideo[height<=1280][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --merge-output-format mp4 -o "<dir>\source.%(ext)s" "<URL>"
  yt-dlp --write-auto-sub --sub-lang hi-orig,hi,en-orig,en --skip-download --sub-format vtt -o "<dir>\subs.%(ext)s" "<URL>"
  ```
- Generate a `4×4` contact sheet (`contact.jpg`) and run `cropdetect=24:16:0` to locate:
  - Active speaker face bounds (excluding black bars, corner logos, and baked-in captions).
  - Exact chapter timestamps for tight-cut pacing (remove dead pauses and long repeated bhajan loops while keeping the **complete story arc**).

### 2. Visual Storytelling Architecture (Choose Best Fit)

#### Option A — Scene-by-Scene Animated Paintings (Best for Katha, Geeta, Ramayan, Parenting, Mythology)
- Create `7–10` cohesive paintings (`scene_1.jpg`–`scene_N.jpg`) matching every major spoken beat/metaphor.
- Animate via headless Chrome HTML5 Canvas (`1080×1920` for `9:16` Shorts or `1280×720` for `16:9` films, `24 fps`):
  - Alternating **Ken Burns zoom-in / zoom-out** with subtle pan drift
  - Smooth `0.40s` crossfades between scenes
  - Ambient floating golden embers / stardust / lotus petals
  - Top chapter pill + thin top progress bar
  - Bottom **Devanagari subtitles rendered in Chrome Canvas (`Nirmala UI`)** — never rely on `ffmpeg libass` for Hindi matras!
- **Optional Clean Speaker Circle PiP:**
  - Reserve bottom-right golden glowing ring (`cx=916, cy=1458, r=136` on `9:16`; `cx=1152, cy=588, r=104` on `16:9`) + pill label (`कथावाचक`, `रावण`, `श्री कृष्ण`, `अनमोल वचन`).
  - Shift the subtitle pill left so it never overlaps the circle.
  - Composite with `ffmpeg` anti-aliased circular mask:
    `crop=S:S:X:Y,scale=D:D,format=yuva420p,geq=lum='p(X,Y)':a='if(lte(hypot(X-R,Y-R),R-2),255,0)'`
  - **Caption-bleed rule:** If source captions sit directly over the speaker's face, also render a clean `*_clean_no_pip.mp4` variant with pure paintings.

#### Option B — Audio-Synced Speech Visualization (Best When No Paintings Are Needed)
- Extract raw 16kHz mono PCM (`ffmpeg -i audio.m4a -ac 1 -ar 16000 -f s16le audio.pcm`).
- Compute `24 fps` smoothed RMS amplitude envelope (`audio_env.json`, `0.0..1.0`).
- Drive a real-time HTML5 Canvas speaking avatar (mouth aperture, eyebrow lift, head nod, `● SPEAKING` badge), concentric expanding soundwave rings, 32-bar symmetric spectrum waveform, color-graded scene moods, and kinetic emphasis subtitles.

#### Option C — Full Character & Background Video Swap (Best for Anime/Action Clips)
- Use the `omni-video-swap` skill (`gemini-nano-banana-3` refs + `gemini-omni-1.2-flash` chunks + `lyria-3.5` BGM + Omni SFX + original audio mix).

### 3. Bold High-CTR Thumbnail Generator (Chrome Canvas)
- Render `1280×720` (`16:9`) or `1080×1920` (`9:16`) via headless Chrome Canvas with **`Nirmala UI`** (Hindi) or **`Impact`** (English):
  - Outer golden frame border (`10–14px`)
  - Left/top darkened gradient vignette for razor-sharp contrast
  - Top crimson/teal hook pill (`कलयुग की सत्य घटना`, `स्त्री का सम्मान करो!`, `रावण को कब लगा…`)
  - Giant thick-stroked white/gold headline
  - Optional circular face/inset portrait (zero source watermark!)
  - Bottom brand badge (`ओमकार शिव भक्ति` / `KeshavSinghWorld`)
- Always inspect generated thumbnails and 2–3 rendered video preview frames with `read_file` before uploading.

### 4. Delivery Options

#### A. Direct YouTube Native Schedule (AnimStudio AI — `http://localhost:4200`)
- Browser tool upload cap is **50 MiB** per file: compress under ~45 MiB (`libx264 -crf 28–30 -movflags +faststart`) when staging into `browser_sandbox/uploads/`.
- Import via **`/drop-studio`** (`16:9 YouTube Video` or `9:16 Shorts`).
- On `/projects/<id>/render`, click **`▶ Publish to YouTube`**, select the exact channel (`OMKAR SHIV Bhakti` or `KeshavSinghWorld`), upload the custom thumbnail, fill Title/Description/Tags/Category (`Film & Animation`)/Audience (`Not made for kids`), set **`Visibility: Scheduled`**, and click **`Review & schedule…` → `Confirm & schedule`**.
- **CRITICAL GOTCHA:** On `/youtube/queue`, the default **`🚀 Now`** button passes `preserveYouTubeReleaseSchedule = false`, which strips the scheduled time and publishes **PUBLIC immediately**! Always use **`Review & schedule…`** (or pass `preserveYouTubeReleaseSchedule: true` when using the API) so YouTube publishes automatically even when the PC is off.
- **First comment note:** YouTube rejects comments on Private/scheduled videos — pin the first comment in YouTube Studio after release.

#### B. OneDrive Mobile Upload Pack (For Adding Trending Shorts Songs on Phone)
- Copy final `.mp4`, custom `thumbnail.jpg`, and `SEO_METADATA.txt` into:
  `C:\Users\DEV01\OneDrive\OmkarShivBhakti_MobileUpload\<Slug>\`
- Include Title, Alternate Titles, Description (with chapter timestamps), Tags, Category, **Best IST Upload Times**, and **2–3 recommended Shorts flute/BGM songs** (mixed at 15–22% volume under original dialogue).

---

## Peak IST Scheduling Defaults
- **OMKAR SHIV Bhakti (`@omkarshivbhakti`):** `06:30 AM – 07:30 AM IST` (morning bhakti/katha peak) or `06:30 PM – 08:00 PM IST` (evening aarti). Best days: Tue, Thu, Sat, Sun, Ekadashi.
- **KeshavSinghWorld (`@keshavsinghworld`):** `06:30 PM – 09:00 PM IST` (full videos) and `12:30 PM IST` (lunchtime Shorts peak).

---

## Related AnimStudio AI Codebase Files
- Remake Agent: `backend/AnimStudio.Api/Controllers/RemakeAgentController.cs`, `backend/AnimStudio.Infrastructure/Automation/RemakeAgentService.cs`, `frontend/src/app/features/remake-agent/`
- Omni Swap: `backend/AnimStudio.Api/Controllers/OmniSwapController.cs`, `frontend/src/app/features/omni-swap/`
- External Art Matching: `frontend/src/app/features/story-agent/artwork-pack.ts`
- Publish Queue Rules: `backend/AnimStudio.Application/Publishing/PublishQueueRules.cs`, `backend/AnimStudio.Infrastructure/Publishing/PublishQueueService.cs`, `backend/AnimStudio.Api/Controllers/YouTubePublishController.Queue.cs`
