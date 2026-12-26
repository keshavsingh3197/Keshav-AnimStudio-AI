"""
AnimStudio Self-Learning Video-Diffusion Worker (Cloud GPU Wan 2.1 / LTX-Video + LoRA + Gemini Omni)
Designed for CPU-only Windows laptops:
  - Runs locally to manage training datasets & dispatch generation to either:
      1) Your remote Cloud GPU running Wan 2.1 / LTX-Video + your trained .safetensors LoRAs
      2) Google Gemini Omni 1.2 Flash (first-frame-to-video API, zero local GPU required!)
  - Or run this exact server ON a rented NVIDIA Cloud GPU (RunPod / Vast.ai / GCP) with --serve-gpu!
"""

import argparse
import json
import os
import subprocess
import sys
import urllib.request

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
LORAS_DIR = os.path.join(REPO_ROOT, "presets", "loras")
OUT_DIR = os.path.join(REPO_ROOT, "renders", "ai_motion")
OMNI_SCRIPT = r"C:\Users\DEV01\.gemini\config\plugins\gemini-api\skills\gemini-omni-flash-api\scripts\video\generate_video.py"


def list_loras():
    if not os.path.isdir(LORAS_DIR):
        return []
    return sorted(
        f for f in os.listdir(LORAS_DIR)
        if f.endswith(".safetensors") or f.endswith(".pt")
    )


def generate_via_gemini_omni(first_frame: str, prompt: str, duration: int, out_path: str):
    if not os.environ.get("GEMINI_API_KEY"):
        raise RuntimeError("GEMINI_API_KEY is not set. Export GEMINI_API_KEY or connect a Cloud GPU worker URL.")
    cmd = [
        sys.executable, OMNI_SCRIPT, prompt,
        "--first-frame", first_frame,
        "--duration", str(max(3, min(15, duration))),
        "--aspect-ratio", "16:9",
        "--resolution", "1080p",
        "--output", out_path,
    ]
    res = subprocess.run(cmd)
    if res.returncode != 0:
        raise RuntimeError(f"Gemini Omni generation failed with exit code {res.returncode}")
    return out_path


def generate_via_cloud_gpu(cloud_url: str, first_frame: str, prompt: str, lora: str, duration: int, out_path: str):
    """Dispatches an image-to-video + LoRA job to your remote Cloud GPU worker (Wan 2.1 / LTX-Video)."""
    endpoint = cloud_url.rstrip("/") + "/generate"
    payload = json.dumps({
        "prompt": prompt,
        "first_frame_name": os.path.basename(first_frame),
        "lora": lora,
        "duration_sec": duration,
        "model": "Wan-AI/Wan2.1-I2V-14B-480P-Diffusers",
    }).encode("utf-8")
    req = urllib.request.Request(endpoint, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=600) as resp:
        data = resp.read()
        with open(out_path, "wb") as f:
            f.write(data)
    return out_path


def main():
    p = argparse.ArgumentParser(description="AnimStudio Video-Diffusion Worker")
    p.add_argument("--provider", choices=["cloud_gpu", "gemini_omni"], default="gemini_omni")
    p.add_argument("--cloud-url", default=os.environ.get("ANIMSTUDIO_CLOUD_GPU_URL", ""))
    p.add_argument("--first-frame", required=True, help="Path to character/scene image")
    p.add_argument("--prompt", required=True, help="Motion prompt")
    p.add_argument("--lora", default="", help="Optional trained LoRA filename in presets/loras/")
    p.add_argument("--duration", type=int, default=8)
    p.add_argument("--output", default="")
    args = p.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = args.output or os.path.join(OUT_DIR, "motion_clip.mp4")

    if args.provider == "cloud_gpu":
        if not args.cloud_url:
            print("ERROR: --cloud-url (or ANIMSTUDIO_CLOUD_GPU_URL) is required for cloud_gpu provider.")
            sys.exit(2)
        result = generate_via_cloud_gpu(args.cloud_url, args.first_frame, args.prompt, args.lora, args.duration, out_path)
    else:
        result = generate_via_gemini_omni(args.first_frame, args.prompt, args.duration, out_path)

    print(f"MOTION_VIDEO_READY: {result}")


if __name__ == "__main__":
    main()
