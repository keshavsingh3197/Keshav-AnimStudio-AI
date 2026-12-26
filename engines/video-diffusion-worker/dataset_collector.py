"""
Self-Learning Dataset Collector for AnimStudio AI
Collects approved character sheets, scenes, and video clips into clean LoRA training datasets:
  training_data/<tag>/
    images/
    metadata.jsonl   ({"file_name": "images/...", "text": "<trigger_word>, <caption...>"})

Compatible with HuggingFace Diffusers, Musubi-Tuner (Wan 2.1 / HunyuanVideo), and Kohya LoRA trainers!
"""

import argparse
import datetime
import json
import os
import re
import shutil
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
DATASET_ROOT = os.path.join(REPO_ROOT, "training_data")


def safe_tag(tag: str) -> str:
    s = re.sub(r"[^a-z0-9_-]+", "_", tag.strip().lower()).strip("_")
    return s or "default_cast"


def add_sample(tag: str, src_path: str, caption: str, trigger_word: str = ""):
    if not os.path.isfile(src_path):
        raise FileNotFoundError(f"Source file not found: {src_path}")

    t = safe_tag(tag)
    ds_dir = os.path.join(DATASET_ROOT, t)
    img_dir = os.path.join(ds_dir, "images")
    os.makedirs(img_dir, exist_ok=True)

    ext = os.path.splitext(src_path)[1].lower() or ".jpg"
    base = re.sub(r"[^a-z0-9_-]+", "_", os.path.splitext(os.path.basename(src_path))[0].lower())
    dst_name = f"{base}{ext}"
    dst_path = os.path.join(img_dir, dst_name)
    shutil.copy2(src_path, dst_path)

    full_caption = f"{trigger_word}, {caption}".strip(", ") if trigger_word else caption
    meta_path = os.path.join(ds_dir, "metadata.jsonl")

    # Deduplicate by file_name so re-approving updates the caption cleanly
    rows = []
    if os.path.isfile(meta_path):
        with open(meta_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    rec = json.loads(line)
                    if rec.get("file_name") != f"images/{dst_name}":
                        rows.append(rec)
                except json.JSONDecodeError:
                    pass

    rows.append({
        "file_name": f"images/{dst_name}",
        "text": full_caption,
        "added_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })

    with open(meta_path, "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    return {"tag": t, "samples": len(rows), "dataset_dir": ds_dir, "file": f"images/{dst_name}"}


def main():
    p = argparse.ArgumentParser(description="Add approved sample to AnimStudio LoRA training dataset")
    p.add_argument("--tag", required=True, help="Character or style dataset tag (e.g. pushpa_cast)")
    p.add_argument("--file", required=True, help="Path to image or clip")
    p.add_argument("--caption", required=True, help="Training caption")
    p.add_argument("--trigger", default="", help="Optional LoRA trigger token (e.g. kshv_hero)")
    args = p.parse_args()
    info = add_sample(args.tag, args.file, args.caption, args.trigger)
    print(json.dumps(info))


if __name__ == "__main__":
    main()
