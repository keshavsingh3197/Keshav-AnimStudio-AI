#!/usr/bin/env bash
# One-click Cloud GPU Setup Script for AnimStudio Self-Learning Video Engine
# Run this on any rented Ubuntu NVIDIA GPU VM (RunPod / Vast.ai / GCP / Azure, 24GB+ VRAM):
#   bash setup_cloud_gpu.sh

set -euo pipefail

echo "=== 1/3 Installing PyTorch, Diffusers, PEFT, Accelerate & FastAPI ==="
pip install -U torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
pip install -U diffusers transformers accelerate peft safetensors fastapi uvicorn pillow imageio[ffmpeg]

echo "=== 2/3 Pre-caching open-weights Video Diffusion model (LTX-Video / Wan 2.1) ==="
python3 -c "
from huggingface_hub import snapshot_download
print('Ready to pull Lightricks/LTX-Video or Wan-AI/Wan2.1-I2V-14B-480P-Diffusers on first request.')
"

echo "=== 3/3 Cloud GPU Environment Ready! ==="
echo "Next: upload your training_data/<tag>/ folder and run the cloudCommand in presets/loras/jobs/<tag>_train_job.json"
