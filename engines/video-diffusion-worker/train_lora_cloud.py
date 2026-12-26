"""
Cloud GPU LoRA Training Launcher for AnimStudio AI (Wan 2.1 / LTX-Video)
Generates a self-contained Cloud GPU training job manifest & PyTorch LoRA training command
for any dataset collected in training_data/<tag>/, so you can train your custom character/style
LoRA on a single rented 24GB NVIDIA Cloud GPU (~20-40 min on RunPod / Vast.ai / GCP) and download
the resulting <tag>.safetensors back into presets/loras/!
"""

import argparse
import json
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
DATASET_ROOT = os.path.join(REPO_ROOT, "training_data")
JOBS_DIR = os.path.join(REPO_ROOT, "presets", "loras", "jobs")


def create_training_job(tag: str, base_model: str = "Wan-AI/Wan2.1-I2V-14B-480P-Diffusers", steps: int = 800, rank: int = 16):
    ds_dir = os.path.join(DATASET_ROOT, tag)
    meta_path = os.path.join(ds_dir, "metadata.jsonl")
    if not os.path.isfile(meta_path):
        raise FileNotFoundError(f"Dataset '{tag}' has no metadata.jsonl at {meta_path}")

    with open(meta_path, "r", encoding="utf-8") as f:
        samples = [json.loads(line) for line in f if line.strip()]

    os.makedirs(JOBS_DIR, exist_ok=True)
    job = {
        "tag": tag,
        "baseModel": base_model,
        "sampleCount": len(samples),
        "loraRank": rank,
        "trainSteps": steps,
        "learningRate": 1e-4,
        "outputLora": f"presets/loras/{tag}.safetensors",
        "datasetPath": f"training_data/{tag}",
        "recommendedGpu": "NVIDIA RTX 4090 / A100 24GB+ (RunPod / Vast.ai / GCP)",
        "cloudCommand": (
            f"accelerate launch --mixed_precision=bf16 train_wan_lora.py "
            f"--pretrained_model_name_or_path={base_model} "
            f"--dataset_dir=./training_data/{tag} "
            f"--rank={rank} --max_train_steps={steps} --learning_rate=1e-4 "
            f"--output_dir=./presets/loras --output_name={tag}"
        ),
    }
    job_path = os.path.join(JOBS_DIR, f"{tag}_train_job.json")
    with open(job_path, "w", encoding="utf-8") as f:
        json.dump(job, f, indent=2)
    return job_path, job


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--tag", required=True)
    p.add_argument("--base-model", default="Wan-AI/Wan2.1-I2V-14B-480P-Diffusers")
    p.add_argument("--steps", type=int, default=800)
    p.add_argument("--rank", type=int, default=16)
    args = p.parse_args()
    job_path, job = create_training_job(args.tag, args.base_model, args.steps, args.rank)
    print(f"LORA_JOB_CREATED: {job_path}")
    print(json.dumps(job, indent=2))


if __name__ == "__main__":
    main()
