#!/usr/bin/env python3
"""
AnimStudio AI — Omni Video Swap Pipeline Runner.
End-to-end automated video swap:
  1. Download YouTube URL (yt-dlp) or use uploaded local MP4
  2. Probe dimensions, duration, orientation; optionally strip letterbox bars
  3. Normalize to H.264 24 fps, strip audio (-an), split into <=13 s chunks
  4. Generate consistent reference images via gemini-nano-banana-3
  5. Batch-edit chunks in parallel via gemini-omni-1.2-flash (with retries)
  6. Optional second pass for background swap
  7. Frame-accurately concat & remux untouched original AAC audio
  8. Generate crisp YouTube thumbnail with optional Impact headline text

Progress is atomically written to <job_dir>/status.json after every stage.
"""

import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import traceback


STATUS_LOCK = None
import threading
STATUS_LOCK = threading.Lock()


def update_status(status_path: pathlib.Path, state: dict):
    with STATUS_LOCK:
        state["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        tmp = status_path.with_suffix(".tmp")
        tmp.write_text(json.dumps(state, indent=2), encoding="utf-8")
        tmp.replace(status_path)


def log_msg(status_path: pathlib.Path, state: dict, msg: str):
    ts = time.strftime("%H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line, flush=True)
    with STATUS_LOCK:
        logs = state.setdefault("logs", [])
        logs.append(line)
        if len(logs) > 200:
            state["logs"] = logs[-200:]
    update_status(status_path, state)


def run_cmd(cmd: list[str], check: bool = True, capture: bool = True):
    return subprocess.run(
        cmd,
        check=check,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.PIPE if capture else None,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def ffprobe_info(path: pathlib.Path) -> dict:
    r = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-show_entries", "stream=codec_type,width,height,r_frame_rate,duration",
        "-of", "json", str(path),
    ])
    data = json.loads(r.stdout)
    v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    has_audio = any(s.get("codec_type") == "audio" for s in data.get("streams", []))
    dur = float(data.get("format", {}).get("duration") or v.get("duration") or 0)
    return {
        "width": int(v.get("width") or 0),
        "height": int(v.get("height") or 0),
        "duration": dur,
        "hasAudio": has_audio,
    }


def detect_crop(source: pathlib.Path, w: int, h: int) -> str | None:
    """Detect horizontal letterbox bars with cropdetect; return safe crop filter or None."""
    r = run_cmd(
        ["ffmpeg", "-i", str(source), "-vf", "cropdetect=24:16:0", "-t", "5", "-f", "null", "-"],
        check=False,
    )
    matches = re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", r.stderr or "")
    if not matches:
        return None
    cw, ch, cx, cy = map(int, matches[-1])
    # Only crop if meaningful vertical bars (> 12% of height) exist
    if ch < int(h * 0.88) and cw >= int(w * 0.90) and ch > 100:
        # Shave 4px inward to eliminate stray white/caption fringe near borders
        sy = min(h - 10, cy + 4)
        sh = max(64, ch - 8)
        sh = sh - (sh % 2)
        return f"crop={cw}:{sh}:{cx}:{sy}"
    return None


def generate_ref_image(client, prompt: str, aspect_ratio: str, out_path: pathlib.Path) -> pathlib.Path:
    inter = client.interactions.create(
        model="gemini-nano-banana-3",
        input=prompt,
        generation_config={"image_config": {"aspect_ratio": aspect_ratio}},
    )
    img = getattr(inter, "output_image", None)
    if img is not None and getattr(img, "data", None):
        raw = base64.b64decode(img.data) if isinstance(img.data, str) else img.data
        out_path.write_bytes(raw)
        return out_path
    for step in (getattr(inter, "steps", None) or []):
        for item in (getattr(step, "content", None) or []):
            if getattr(item, "type", None) == "image" and getattr(item, "data", None):
                raw = base64.b64decode(item.data) if isinstance(item.data, str) else item.data
                out_path.write_bytes(raw)
                return out_path
    raise RuntimeError(f"No image bytes returned for {out_path.name}")


def call_omni_edit(
    client,
    video_path: pathlib.Path,
    ref_images: list[pathlib.Path],
    prompt: str,
    aspect_ratio: str,
    resolution: str,
    out_path: pathlib.Path,
    retry_prompts: list[str] | None = None,
):
    """Upload media once per call, run gemini-omni-1.2-flash, retry with gentler prompts on content blocks."""
    uploaded_imgs = []
    for img_p in ref_images:
        f = client.files.upload(file=str(img_p))
        while getattr(f, "state", None) and str(f.state).upper().endswith("PROCESSING"):
            time.sleep(2)
            f = client.files.get(name=f.name)
        uploaded_imgs.append({"type": "image", "uri": f.uri, "mime_type": "image/jpeg"})

    fv = client.files.upload(file=str(video_path))
    while getattr(fv, "state", None) and str(fv.state).upper().endswith("PROCESSING"):
        time.sleep(3)
        fv = client.files.get(name=fv.name)

    attempts = [prompt] + (retry_prompts or [])
    last_err = None
    for idx, p in enumerate(attempts):
        try:
            inter = client.interactions.create(
                model="gemini-omni-1.2-flash",
                input=[
                    *uploaded_imgs,
                    {"type": "video", "uri": fv.uri, "mime_type": "video/mp4"},
                    {"type": "text", "text": p},
                ],
                generation_config={
                    "video_config": {
                        "aspect_ratio": aspect_ratio,
                        "resolution": resolution,
                    }
                },
            )
            vid = getattr(inter, "output_video", None)
            if vid is not None:
                if getattr(vid, "uri", None):
                    data = client.files.download(file=vid.uri)
                    out_path.write_bytes(data)
                    return out_path
                if getattr(vid, "data", None):
                    raw = base64.b64decode(vid.data) if isinstance(vid.data, str) else vid.data
                    out_path.write_bytes(raw)
                    return out_path
            for step in (getattr(inter, "steps", None) or []):
                for item in (getattr(step, "content", None) or []):
                    if getattr(item, "type", None) == "video":
                        if getattr(item, "uri", None):
                            data = client.files.download(file=item.uri)
                            out_path.write_bytes(data)
                            return out_path
                        if getattr(item, "data", None):
                            raw = base64.b64decode(item.data) if isinstance(item.data, str) else item.data
                            out_path.write_bytes(raw)
                            return out_path
            raise RuntimeError("Omni returned no video output.")
        except Exception as e:
            last_err = e
            msg = str(e).lower()
            if idx + 1 < len(attempts) and any(k in msg for k in ("content_blocked", "prohibited_content", "recitation")):
                continue
            raise
    raise last_err or RuntimeError("Omni edit failed.")


def render_thumbnail(
    final_video: pathlib.Path,
    duration: float,
    aspect_ratio: str,
    top_text: str,
    bottom_text: str,
    out_path: pathlib.Path,
):
    pick_t = min(max(1.5, duration * 0.25), max(0.5, duration - 1.0))
    frame_path = out_path.with_name("_thumb_raw.jpg")
    run_cmd([
        "ffmpeg", "-y", "-ss", f"{pick_t:.2f}", "-i", str(final_video),
        "-frames:v", "1", "-q:v", "2", "-update", "1", str(frame_path),
    ])

    top_clean = (top_text or "").strip().replace(":", r"\:").replace("'", "")
    bot_clean = (bottom_text or "").strip().replace(":", r"\:").replace("'", "")
    if not top_clean and not bot_clean:
        shutil.copyfile(frame_path, out_path)
        return

    font_path = r"C:\Windows\Fonts\impact.ttf"
    if not os.path.exists(font_path):
        shutil.copyfile(frame_path, out_path)
        return
    font_ff = font_path.replace("\\", "/").replace(":", r"\:")

    filters = ["eq=contrast=1.10:saturation=1.18"]
    if aspect_ratio == "9:16":
        if top_clean:
            filters.append("drawbox=x=0:y=0:w=iw:h=220:color=black@0.42:t=fill")
            filters.append(
                f"drawtext=fontfile='{font_ff}':text='{top_clean}':fontsize=78:"
                f"fontcolor=#FFE600:borderw=6:bordercolor=black:shadowx=3:shadowy=3:x=(w-text_w)/2:y=72"
            )
        if bot_clean:
            filters.append("drawbox=x=0:y=1040:w=iw:h=240:color=black@0.45:t=fill")
            filters.append("drawbox=x=56:y=1080:w=608:h=102:color=#D91922@0.94:t=fill")
            filters.append("drawbox=x=56:y=1080:w=608:h=102:color=#FFE600:t=4")
            filters.append(
                f"drawtext=fontfile='{font_ff}':text='{bot_clean}':fontsize=60:"
                f"fontcolor=white:borderw=4:bordercolor=black:x=(w-text_w)/2:y=1100"
            )
    else:
        if top_clean:
            filters.append("drawbox=x=0:y=0:w=iw:h=138:color=black@0.42:t=fill")
            filters.append(
                f"drawtext=fontfile='{font_ff}':text='{top_clean}':fontsize=82:"
                f"fontcolor=#FFE600:borderw=6:bordercolor=black:shadowx=3:shadowy=3:x=(w-text_w)/2:y=28"
            )
        if bot_clean:
            filters.append("drawbox=x=0:y=595:w=iw:h=125:color=black@0.45:t=fill")
            filters.append("drawbox=x=275:y=612:w=730:h=78:color=#C91820@0.94:t=fill")
            filters.append("drawbox=x=275:y=612:w=730:h=78:color=#FFE600:t=4")
            filters.append(
                f"drawtext=fontfile='{font_ff}':text='{bot_clean}':fontsize=52:"
                f"fontcolor=white:borderw=4:bordercolor=black:x=(w-text_w)/2:y=626"
            )

    run_cmd([
        "ffmpeg", "-y", "-i", str(frame_path),
        "-vf", ",".join(filters), "-q:v", "2", "-update", "1", str(out_path),
    ])


def main():
    if len(sys.argv) < 2:
        print("Usage: omni_swap_runner.py <job.json>", file=sys.stderr)
        sys.exit(2)

    job_file = pathlib.Path(sys.argv[1]).resolve()
    job_dir = job_file.parent
    status_path = job_dir / "status.json"
    cfg = json.loads(job_file.read_text(encoding="utf-8"))

    state = {
        "jobId": cfg["jobId"],
        "stage": "starting",
        "progress": 2,
        "error": None,
        "sourceTitle": cfg.get("title") or "",
        "aspectRatio": cfg.get("aspectRatio") or "auto",
        "duration": 0,
        "refImages": [],
        "chunks": [],
        "finalVideo": None,
        "thumbnail": None,
        "logs": [],
        "createdAt": cfg.get("createdAt") or time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    update_status(status_path, state)

    try:
        from google import genai

        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not set on the server environment.")

        # 1. Source video
        state["stage"] = "downloading"
        state["progress"] = 8
        source_mp4 = job_dir / "source.mp4"
        if cfg.get("sourceFile") and pathlib.Path(cfg["sourceFile"]).exists():
            src_local = pathlib.Path(cfg["sourceFile"])
            if src_local.resolve() != source_mp4.resolve():
                shutil.copyfile(src_local, source_mp4)
            log_msg(status_path, state, f"Using uploaded source video: {src_local.name}")
        elif cfg.get("sourceUrl"):
            url = cfg["sourceUrl"].strip()
            log_msg(status_path, state, f"Downloading video via yt-dlp: {url}")
            r = run_cmd(["yt-dlp", "--dump-json", "--no-download", url], check=False)
            if r.returncode == 0 and r.stdout.strip():
                meta = json.loads(r.stdout)
                if not state["sourceTitle"]:
                    state["sourceTitle"] = meta.get("title") or ""
            run_cmd([
                "yt-dlp",
                "-f", "bestvideo[height<=1280][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
                "--merge-output-format", "mp4",
                "-o", str(job_dir / "source.%(ext)s"),
                url,
            ])
        else:
            raise RuntimeError("Provide either a YouTube URL or an uploaded MP4 file.")

        info = ffprobe_info(source_mp4)
        state["duration"] = round(info["duration"], 3)
        ar = (cfg.get("aspectRatio") or "auto").strip().lower()
        if ar not in ("16:9", "9:16"):
            ar = "9:16" if info["height"] > info["width"] else "16:9"
        state["aspectRatio"] = ar
        target_w, target_h = (720, 1280) if ar == "9:16" else (1280, 720)
        log_msg(status_path, state, f"Source ready: {info['width']}x{info['height']}, {info['duration']:.2f}s -> {ar} ({target_w}x{target_h})")

        # 2. Clean, normalize & chunk
        state["stage"] = "chunking"
        state["progress"] = 18
        vf_parts = []
        if cfg.get("cropTextBars"):
            crop = detect_crop(source_mp4, info["width"], info["height"])
            if crop:
                vf_parts.append(crop)
                log_msg(status_path, state, f"Auto-cropping letterbox/text bars: {crop}")
        if ar == "9:16" and vf_parts:
            vf_parts.append(f"scale={target_w}:-2:force_original_aspect_ratio=decrease,pad={target_w}:{target_h}:(ow-iw)/2:(oh-ih)/2:black")
        else:
            vf_parts.append(f"scale={target_w}:{target_h}:force_original_aspect_ratio=increase,crop={target_w}:{target_h}")
        vf_parts.extend(["fps=24", "format=yuv420p"])
        vf = ",".join(vf_parts)

        chunk_sec = max(5, min(13, int(cfg.get("chunkSeconds") or 12)))
        total_dur = info["duration"]
        chunks_meta = []
        t = 0.0
        idx = 0
        while t < total_dur - 0.15:
            d = min(chunk_sec, total_dur - t)
            cp = job_dir / f"chunk_{idx}.mp4"
            run_cmd([
                "ffmpeg", "-y", "-ss", f"{t:.3f}", "-t", f"{d:.3f}",
                "-i", str(source_mp4), "-vf", vf,
                "-c:v", "libx264", "-crf", "19", "-preset", "fast",
                "-an", str(cp),
            ])
            chunks_meta.append({
                "index": idx,
                "start": round(t, 3),
                "duration": round(d, 3),
                "status": "pending",
                "output": f"edited_{idx}.mp4",
            })
            t += d
            idx += 1

        state["chunks"] = chunks_meta
        log_msg(status_path, state, f"Created {len(chunks_meta)} audio-stripped H.264 chunks ({chunk_sec}s max).")

        # 3. Reference images
        state["stage"] = "generating_refs"
        state["progress"] = 28
        img_client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
        ref_paths: list[pathlib.Path] = []
        ref_prompts = [p.strip() for p in (cfg.get("referencePrompts") or []) if p and p.strip()]
        for r_i, rp in enumerate(ref_prompts):
            rp_out = job_dir / f"ref_{r_i}.jpg"
            log_msg(status_path, state, f"Generating reference image {r_i + 1}/{len(ref_prompts)}...")
            generate_ref_image(img_client, rp, ar, rp_out)
            ref_paths.append(rp_out)
            state["refImages"].append(rp_out.name)
            update_status(status_path, state)

        bg_ref_path = None
        bg_prompt = (cfg.get("backgroundPrompt") or "").strip()
        if bg_prompt:
            bg_ref_path = job_dir / "ref_bg.jpg"
            log_msg(status_path, state, "Generating background reference image...")
            generate_ref_image(img_client, bg_prompt, ar, bg_ref_path)
            state["refImages"].append(bg_ref_path.name)
            update_status(status_path, state)

        # 4. Edit chunks in parallel with Omni 1.2 Flash
        state["stage"] = "editing_chunks"
        state["progress"] = 40
        vid_client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
        swap_prompt = (cfg.get("swapPrompt") or "").strip() or (
            "Replace the characters with the characters from the reference images. "
            "Keep the exact motion, poses, camera movement, and timing. Keep everything else the same."
        )
        retries = [
            "Transform the characters into the characters in the reference images. Keep the exact motion, poses, background, and timing. Keep everything else the same.",
            "Reimagine this animated or filmed clip with enhanced cinematic lighting and crisp detail using the characters from the reference images. Match the motion and timing.",
        ]

        def process_chunk(cm):
            i = cm["index"]
            cm["status"] = "editing"
            update_status(status_path, state)
            in_p = job_dir / f"chunk_{i}.mp4"
            out_p = job_dir / f"edited_{i}.mp4"
            call_omni_edit(vid_client, in_p, ref_paths, swap_prompt, ar, "720p", out_p, retries)
            if bg_ref_path is not None:
                cm["status"] = "swapping_bg"
                update_status(status_path, state)
                no_a = job_dir / f"edited_{i}_noaudio.mp4"
                run_cmd(["ffmpeg", "-y", "-i", str(out_p), "-c:v", "copy", "-an", str(no_a)])
                bg_out = job_dir / f"modern_{i}.mp4"
                call_omni_edit(
                    vid_client,
                    no_a,
                    [bg_ref_path],
                    "Change only the background behind the characters to the scene in the reference image. Match the ambient lighting naturally. Keep the characters, outfits, poses, movements, and timing exactly the same.",
                    ar,
                    "720p",
                    bg_out,
                    ["Replace only the background with the reference image. Keep the characters and motion unchanged."],
                )
                shutil.move(str(bg_out), str(out_p))
            cm["status"] = "done"
            done_count = sum(1 for c in state["chunks"] if c["status"] == "done")
            state["progress"] = 40 + int(45 * (done_count / max(1, len(state["chunks"]))))
            update_status(status_path, state)
            return i

        concurrency = max(1, min(4, int(cfg.get("concurrency") or 3)))
        log_msg(status_path, state, f"Editing {len(chunks_meta)} chunks with gemini-omni-1.2-flash (concurrency={concurrency})...")
        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            futs = [pool.submit(process_chunk, cm) for cm in chunks_meta]
            for fut in as_completed(futs):
                ci = fut.result()
                log_msg(status_path, state, f"Chunk {ci} complete.")

        # 5. Stitch frame-accurately + remux original untouched audio
        state["stage"] = "stitching"
        state["progress"] = 88
        log_msg(status_path, state, "Stitching edited chunks and remuxing original audio...")
        inputs = []
        fc_parts = []
        concat_refs = []
        for cm in chunks_meta:
            i = cm["index"]
            ep = job_dir / f"edited_{i}.mp4"
            e_info = ffprobe_info(ep)
            trim_d = min(cm["duration"], e_info["duration"]) if e_info["duration"] > 0 else cm["duration"]
            inputs.extend(["-i", str(ep)])
            fc_parts.append(f"[{i}:v]trim=0:{trim_d:.3f},setpts=PTS-STARTPTS[v{i}]")
            concat_refs.append(f"[v{i}]")

        n = len(chunks_meta)
        inputs.extend(["-i", str(source_mp4)])
        fc_parts.append("".join(concat_refs) + f"concat=n={n}:v=1:a=0[vout]")
        final_mp4 = job_dir / "final.mp4"
        ff_cmd = [
            "ffmpeg", "-y", *inputs,
            "-filter_complex", ";".join(fc_parts),
            "-map", "[vout]",
        ]
        if info["hasAudio"]:
            ff_cmd.extend(["-map", f"{n}:a:0", "-c:a", "copy"])
        ff_cmd.extend([
            "-c:v", "libx264", "-crf", "18", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-shortest",
            str(final_mp4),
        ])
        run_cmd(ff_cmd)
        state["finalVideo"] = final_mp4.name

        # 6. Thumbnail
        state["stage"] = "thumbnail"
        state["progress"] = 95
        log_msg(status_path, state, "Generating thumbnail...")
        thumb_jpg = job_dir / "thumbnail.jpg"
        render_thumbnail(
            final_mp4,
            info["duration"],
            ar,
            cfg.get("thumbTopText") or "",
            cfg.get("thumbBottomText") or "",
            thumb_jpg,
        )
        state["thumbnail"] = thumb_jpg.name
        state["stage"] = "done"
        state["progress"] = 100
        log_msg(status_path, state, "Complete! Final video and thumbnail ready.")

    except Exception as exc:
        state["stage"] = "failed"
        safe_err = re.sub(r"AQ\.[0-9A-Za-z_\-]+", "[REDACTED]", str(exc))
        safe_err = re.sub(r"AIza[0-9A-Za-z_\-]{30,}", "[REDACTED]", safe_err)
        state["error"] = safe_err[:600]
        log_msg(status_path, state, f"FAILED: {safe_err}")
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
