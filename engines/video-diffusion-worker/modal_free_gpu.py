"""
AnimStudio AI — FREE Cloud GPU Runner on Modal ($30/month free credits, 0 idle cost!)

How to run (one-time 1-minute setup):
  1. pip install modal
  2. modal setup   (opens browser to sign in with GitHub/Google — $30/mo free credits)
  3. modal run engines/video-diffusion-worker/modal_free_gpu.py ^
       --image renders/pushpa_pushpa_song/cinema_scenes/act1_suv_entry.jpg ^
       --prompt "Cinematic South Indian action hero walking forward in slow motion, dust rising, golden hour sun rays, smooth camera push-in, 24fps film" ^
       --output renders/modal_free_gpu_clip.mp4

The GPU container spins up ONLY while generating (~40-90 seconds) and shuts down immediately -> $0 idle cost!
"""

import os
import modal

app = modal.App("animstudio-free-gpu-video")

video_image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "libgl1", "libglib2.0-0")
    .pip_install(
        "torch==2.5.1",
        "torchvision==0.20.1",
        "diffusers>=0.32.2",
        "transformers>=4.48.0",
        "accelerate>=1.3.0",
        "safetensors",
        "sentencepiece",
        "protobuf",
        "imageio[ffmpeg]",
        "pillow",
        "huggingface_hub",
    )
)

hf_cache = modal.Volume.from_name("animstudio-hf-cache", create_if_missing=True)


@app.function(
    image=video_image,
    gpu="L40S",  # 48GB VRAM — fast (~45s/clip), ~$0.03 per clip out of your $30/month FREE credits!
    timeout=900,
    volumes={"/root/.cache/huggingface": hf_cache},
)
def generate_i2v_clip(
    image_bytes: bytes,
    prompt: str,
    negative_prompt: str = "blurry, distorted face, static image, low quality, jitter, watermark",
    num_frames: int = 81,
    fps: int = 24,
    steps: int = 30,
) -> bytes:
    import io
    import tempfile
    import torch
    from PIL import Image
    from diffusers import LTXImageToVideoPipeline
    from diffusers.utils import export_to_video

    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    # 768x448 (16:9, divisible by 32)
    img = img.resize((768, 448), Image.Resampling.LANCZOS)

    pipe = LTXImageToVideoPipeline.from_pretrained(
        "Lightricks/LTX-Video-0.9.5",
        torch_dtype=torch.bfloat16,
    )
    pipe.to("cuda")

    result = pipe(
        image=img,
        prompt=prompt,
        negative_prompt=negative_prompt,
        width=768,
        height=448,
        num_frames=num_frames,
        num_inference_steps=steps,
        guidance_scale=3.5,
    )

    frames = result.frames[0]
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        out_path = tmp.name

    export_to_video(frames, out_path, fps=fps)
    with open(out_path, "rb") as f:
        mp4_bytes = f.read()

    hf_cache.commit()
    return mp4_bytes


@app.local_entrypoint()
def main(
    image: str = "renders/pushpa_pushpa_song/cinema_scenes/act1_suv_entry.jpg",
    prompt: str = "Cinematic 3D animated South Indian action hero walking forward with swagger, crowd cheering behind, dramatic golden lighting, smooth dolly camera, 24fps film",
    output: str = "renders/modal_free_gpu_clip.mp4",
    frames: int = 81,
    steps: int = 30,
):
    if not os.path.isfile(image):
        raise FileNotFoundError(f"Input image not found: {image}")

    print(f"Uploading {image} to Modal FREE GPU (L40S 48GB)...")
    with open(image, "rb") as f:
        img_bytes = f.read()

    mp4_bytes = generate_i2v_clip.remote(
        image_bytes=img_bytes,
        prompt=prompt,
        num_frames=frames,
        steps=steps,
    )

    os.makedirs(os.path.dirname(os.path.abspath(output)), exist_ok=True)
    with open(output, "wb") as f:
        f.write(mp4_bytes)

    print(f"DONE! Saved animated MP4 ({len(mp4_bytes) / (1024 * 1024):.2f} MB) -> {output}")
    print("Modal GPU container shut down automatically ($0 idle cost).")
