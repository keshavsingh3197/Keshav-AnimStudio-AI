"""
AnimStudio AI — Full Multi-Scene Cartoon Movie Notebook Generator for Kaggle FREE GPU (T4 x2)

Reads an AnimStudio spoof/cartoon script (default: Pushpa 2: The Rule 11-scene spoof matching
https://youtu.be/4p_rMcACpkk) and outputs a compact (<40 KB) self-contained Kaggle .ipynb notebook that:
  1. Generates all 11 stylized 3D cartoon animated video scenes on Kaggle FREE GPU T4 x2 (LTX-Video-0.9.5)
  2. Synthesizes distinct Hindi character voices for every dialogue line (edge-tts, 100% free)
  3. Assembles the full voiced HD 720p cartoon movie with ffmpeg -> Pushpa2_Full_Cartoon_Movie_AnimStudio.mp4
"""

import argparse
import json
import os
import re

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
DEFAULT_SCRIPT = os.path.join(REPO_ROOT, "renders", "pushpa2_adobe_studio", "Pushpa2_Spoof_Script.txt")
DEFAULT_OUT = os.path.join(SCRIPT_DIR, "kaggle_pushpa2_full_cartoon.ipynb")

CARTOON_STYLE_PREFIX = (
    "Vibrant stylized 3D Indian comedy cartoon animation, Pixar DreamWorks expressive character acting, "
    "bold cinematic lighting, exaggerated comedic expressions, rich colors, smooth 24fps film motion, "
)

# Tailored visual prompts for the 11 Pushpa 2 Spoof scenes (matching https://youtu.be/4p_rMcACpkk)
SCENE_VISUAL_PROMPTS = [
    "night hilltop campfire in dark jungle, bearded rugged Indian cartoon hero in open white shirt and brown lungi holding glowing glass bottle and spinning revolver, bald mustached cartoon police officer in black shirt looking terrified, warm crackling orange fire sparks",
    "night forest highway, stylized 3D cartoon red sandalwood cargo truck speeding through misty trees with headlights blazing, cartoon hero leaping onto truck roof while cartoon police jeep chases with flashing red blue siren lights",
    "night Indian police checkpost naka under bright floodlights, cartoon news reporter holding microphone and cameraman filming, bald cartoon police officer opening back of wooden truck as funny fluffy black sheep jump out in thick comic smoke",
    "sunny busy Indian market street tea stall, dramatic slow-motion cartoon hero entry with curly wavy hair and beard doing signature chin-beard swipe, golden dust swirling, shocked cartoon villains stepping back",
    "dimly lit comedic villains bar party hall at night, four expressive 3D cartoon gangsters sitting around table with soda bottles arguing dramatically and gesturing wildly, colorful neon bar lights",
    "bright shiny luxury car showroom daytime, sleek bright orange cartoon sports supercar in center, bearded cartoon hero in lungi admiring car proudly while nervous bald cartoon showroom salesman waves hands and young curly-haired cartoon kid watches excitedly",
    "sunny forest highway high-speed cartoon chase, bright orange sports car drifting around curves with comedic speed lines while white police jeep bounces behind kicking up golden dust clouds",
    "wide sunny green jungle clearing, bright red cartoon helicopter hovering overhead raining fluttering green paper dollar bills onto cheering cartoon hero and shocked villains below, sunlit dust clouds",
    "dramatic sunlit jungle clearing climax battle, cartoon hero doing glowing fiery wildfire pose with comic flame aura, launching exaggerated slapstick cartoon punch that sends three cartoon villains flying comically into the sky",
    "comedic jungle clearing tug-of-war chaos, cartoon villains pulling hilariously while bright red cartoon helicopter swoops down dropping vibrant silk saree and sparkles around cartoon hero",
    "grand heroic sunset jungle finale, cartoon hero standing tall in dramatic wind wearing colorful festive saree with sunglasses doing signature beard-swipe salute, golden fire glow and cheering crowd",
]

CHARACTER_VOICE_PROFILES = {
    "पुष्पा राज": {"voice": "hi-IN-MadhurNeural", "rate": "-6%", "pitch": "-12Hz"},
    "एसपी शेखावत": {"voice": "hi-IN-MadhurNeural", "rate": "+6%", "pitch": "+4Hz"},
    "रिपोर्टर": {"voice": "hi-IN-MadhurNeural", "rate": "+14%", "pitch": "+10Hz"},
    "कैमरामैन": {"voice": "hi-IN-MadhurNeural", "rate": "+8%", "pitch": "+14Hz"},
    "मंगलम श्रीनु": {"voice": "hi-IN-MadhurNeural", "rate": "-10%", "pitch": "-16Hz"},
    "बुग्गा रेड्डी": {"voice": "hi-IN-MadhurNeural", "rate": "-2%", "pitch": "-8Hz"},
    "जाली रेड्डी": {"voice": "hi-IN-MadhurNeural", "rate": "+10%", "pitch": "+12Hz"},
    "भाऊ": {"voice": "hi-IN-MadhurNeural", "rate": "-8%", "pitch": "-14Hz"},
    "केशव": {"voice": "hi-IN-SwaraNeural", "rate": "+12%", "pitch": "+18Hz"},
    "शोरूम वाला": {"voice": "hi-IN-MadhurNeural", "rate": "+5%", "pitch": "+6Hz"},
    "हेलिकॉप्टर वाला": {"voice": "hi-IN-MadhurNeural", "rate": "+10%", "pitch": "+8Hz"},
    "NARRATOR": {"voice": "hi-IN-SwaraNeural", "rate": "+4%", "pitch": "+0Hz"},
}


def parse_script_scenes(script_path: str):
    with open(script_path, "r", encoding="utf-8") as f:
        lines = f.readlines()

    scenes = []
    current = None
    title = "Pushpa 2: The Rule — Full Cartoon Spoof"

    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if line.startswith("[TITLE]:"):
            title = line.split(":", 1)[1].strip()
            continue
        if line.startswith("[SCENE]:"):
            idx = len(scenes)
            meta = line.split(":", 1)[1].strip()
            parts = [p.strip() for p in meta.split("|")]
            setting = parts[0] if parts else f"Scene {idx + 1}"
            label = parts[2] if len(parts) >= 3 else f"Scene {idx + 1}"
            visual = (
                SCENE_VISUAL_PROMPTS[idx]
                if idx < len(SCENE_VISUAL_PROMPTS)
                else f"3D comedy cartoon scene set in {setting}, expressive Indian cartoon characters acting dramatically"
            )
            current = {
                "index": idx + 1,
                "title": f"Scene {idx + 1}: {label.title()}",
                "prompt": CARTOON_STYLE_PREFIX + visual,
                "dialogues": [],
            }
            scenes.append(current)
            continue

        if current is None or line.startswith("#"):
            continue

        # Parse dialogue lines like: [पुष्पा राज]: (proud, at=0.0-4.5) [zoom_in] मैं झुकेगा नहीं साला!
        m = re.match(r"^\[([^\]]+)\]:\s*(.*)$", line)
        if not m:
            continue
        speaker = m.group(1).strip()
        if speaker in {"TITLE", "STYLE", "FORMAT", "TRAILER", "MUSIC", "SETTINGS", "CAST", "SCENE", "PLACE", "CARD", "MEME"}:
            continue
        rest = m.group(2).strip()
        # Strip leading (...) emotion/timing block
        rest = re.sub(r"^\([^)]*\)\s*", "", rest)
        # Strip inline [sfx] tags and music notes
        spoken = re.sub(r"\[[^\]]*\]", "", rest).replace("♪", "").strip()
        spoken = re.sub(r"\s+", " ", spoken).strip()
        if spoken:
            current["dialogues"].append({"speaker": speaker, "text": spoken})

    return title, scenes


def build_notebook(script_path: str, output_path: str, source_url: str = "https://youtu.be/4p_rMcACpkk"):
    title, scenes = parse_script_scenes(script_path)

    payload = {
        "title": title,
        "source_url": source_url,
        "voices": CHARACTER_VOICE_PROFILES,
        "scenes": scenes,
    }
    payload_json = json.dumps(payload, ensure_ascii=False, indent=2)

    cells = [
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                f"# 🎬 AnimStudio AI — {title}\n",
                f"Full 11-Scene **3D Cartoon Movie** (AI Video Animation + Hindi Multi-Character Voices + HD 720p Assembly) on **Kaggle FREE GPU (T4 x2)**.\n",
                "\n",
                "**How to run (₹0 cost):**\n",
                "1. Right sidebar → **Accelerator: GPU T4 x2** & **Internet: ON**\n",
                "2. Click **Save Version → Save & Run All (Commit)** (takes ~15–20 min for all 11 scenes)\n",
                "3. Download **`Pushpa2_Full_Cartoon_Movie_AnimStudio.mp4`** from the **Output** tab!\n",
            ],
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                '# Cell 1: Install AI Video + Free Neural Hindi TTS libraries\n',
                '!pip install -q "diffusers>=0.32.2" transformers accelerate safetensors sentencepiece imageio[ffmpeg] edge-tts\n',
                "import os, json, torch\n",
                'os.makedirs("/kaggle/working/scenes", exist_ok=True)\n',
                'os.makedirs("/kaggle/working/audio", exist_ok=True)\n',
                'print("CUDA:", torch.cuda.is_available(), "| GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "NONE")\n',
            ],
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "# Cell 2: Full 11-Scene Cartoon Storyboard & Hindi Dialogue Script\n",
                f"MOVIE_SPEC = json.loads(r'''{payload_json}''')\n",
                'print(f"Loaded {len(MOVIE_SPEC[\'scenes\'])} scenes for: {MOVIE_SPEC[\'title\']}")\n',
            ],
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "# Cell 3: Synthesize Multi-Character Hindi Comedy Voiceover for all 11 scenes (FREE via edge-tts)\n",
                "import asyncio, subprocess, edge_tts\n",
                "\n",
                "async def synth_scene_audio(scene):\n",
                "    idx = scene['index']\n",
                "    out_wav = f'/kaggle/working/audio/scene_{idx:02d}.wav'\n",
                "    parts = []\n",
                "    voices = MOVIE_SPEC['voices']\n",
                "    for j, dlg in enumerate(scene['dialogues']):\n",
                "        prof = voices.get(dlg['speaker'], {'voice': 'hi-IN-MadhurNeural', 'rate': '+0%', 'pitch': '+0Hz'})\n",
                "        mp3_p = f'/kaggle/working/audio/s{idx:02d}_{j:02d}.mp3'\n",
                "        comm = edge_tts.Communicate(dlg['text'], voice=prof['voice'], rate=prof['rate'], pitch=prof['pitch'])\n",
                "        await comm.save(mp3_p)\n",
                "        parts.append(mp3_p)\n",
                "\n",
                "    if not parts:\n",
                "        # 4s silent placeholder for pure action/music scenes\n",
                "        subprocess.run(['ffmpeg', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '4', out_wav, '-loglevel', 'error'], check=True)\n",
                "        return out_wav\n",
                "\n",
                "    list_txt = f'/kaggle/working/audio/s{idx:02d}_list.txt'\n",
                "    with open(list_txt, 'w', encoding='utf-8') as f:\n",
                "        for p in parts:\n",
                "            f.write(f\"file '{p}'\\n\")\n",
                "    subprocess.run([\n",
                "        'ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', list_txt,\n",
                "        '-ar', '44100', '-ac', '2', out_wav, '-loglevel', 'error'\n",
                "    ], check=True)\n",
                "    return out_wav\n",
                "\n",
                "async def build_all_audio():\n",
                "    for sc in MOVIE_SPEC['scenes']:\n",
                "        wav = await synth_scene_audio(sc)\n",
                "        print(f\"[Audio Ready] Scene {sc['index']:02d}: {wav} ({len(sc['dialogues'])} lines)\")\n",
                "\n",
                "await build_all_audio()\n",
            ],
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "# Cell 4: Generate 11 Animated 3D Cartoon Video Clips on Kaggle FREE GPU (LTX-Video 0.9.5)\n",
                "import gc, torch\n",
                "import google.protobuf.runtime_version as _rv\n",
                "_rv.ValidateProtobufRuntimeVersion = lambda *a, **k: None\n",
                "from diffusers import LTXPipeline\n",
                "from diffusers.utils import export_to_video\n",
                "from transformers import T5Tokenizer\n",
                "\n",
                'tokenizer = T5Tokenizer.from_pretrained("Lightricks/LTX-Video-0.9.5", subfolder="tokenizer", legacy=True)\n',
                'pipe = LTXPipeline.from_pretrained("Lightricks/LTX-Video-0.9.5", tokenizer=tokenizer, dtype=torch.float16)\n',
                "pipe.enable_model_cpu_offload()\n",
                "\n",
                'NEG = "blurry, ugly, deformed, static, text watermark, low quality, photorealistic stock photo, jitter"\n',
                "\n",
                "for sc in MOVIE_SPEC['scenes']:\n",
                "    idx = sc['index']\n",
                "    clip_path = f'/kaggle/working/scenes/raw_scene_{idx:02d}.mp4'\n",
                "    if os.path.exists(clip_path):\n",
                "        print(f'[Skip existing] {clip_path}')\n",
                "        continue\n",
                "    print(f\"[Rendering Scene {idx:02d}/{len(MOVIE_SPEC['scenes'])}] {sc['title']}...\")\n",
                "    gen = torch.Generator(device='cpu').manual_seed(2025 + idx * 17)\n",
                "    frames = pipe(\n",
                "        prompt=sc['prompt'],\n",
                "        negative_prompt=NEG,\n",
                "        width=640,\n",
                "        height=384,\n",
                "        num_frames=49,\n",
                "        num_inference_steps=24,\n",
                "        guidance_scale=3.5,\n",
                "        generator=gen,\n",
                "    ).frames[0]\n",
                "    export_to_video(frames, clip_path, fps=24)\n",
                "    del frames\n",
                "    gc.collect()\n",
                "    torch.cuda.empty_cache()\n",
                "    print(f'[Done Scene {idx:02d}] -> {clip_path}')\n",
            ],
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "# Cell 5: Assemble Full Voiced HD 720p Cartoon Movie (Ping-Pong Smooth Loops + Hindi Audio + Transitions)\n",
                "import subprocess\n",
                "\n",
                "def get_duration(path):\n",
                "    out = subprocess.check_output([\n",
                "        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',\n",
                "        '-of', 'default=noprint_wrappers=1:nokey=1', path\n",
                "    ]).decode().strip()\n",
                "    return max(3.5, float(out))\n",
                "\n",
                "final_parts = []\n",
                "for sc in MOVIE_SPEC['scenes']:\n",
                "    idx = sc['index']\n",
                "    raw_vid = f'/kaggle/working/scenes/raw_scene_{idx:02d}.mp4'\n",
                "    wav = f'/kaggle/working/audio/scene_{idx:02d}.wav'\n",
                "    merged = f'/kaggle/working/scenes/voiced_scene_{idx:02d}.mp4'\n",
                "    dur = get_duration(wav) + 0.6\n",
                "\n",
                "    # Create smooth ping-pong (forward + reverse) seamlessly looped to match Hindi dialogue duration, upscaled to 1280x720\n",
                "    pingpong = f'/kaggle/working/scenes/pp_{idx:02d}.mp4'\n",
                "    subprocess.run([\n",
                "        'ffmpeg', '-y', '-i', raw_vid,\n",
                "        '-filter_complex', '[0:v]split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0,scale=1280:720:flags=lanczos[vout]',\n",
                "        '-map', '[vout]', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', pingpong, '-loglevel', 'error'\n",
                "    ], check=True)\n",
                "\n",
                "    subprocess.run([\n",
                "        'ffmpeg', '-y', '-stream_loop', '-1', '-i', pingpong, '-i', wav,\n",
                "        '-t', f'{dur:.2f}', '-map', '0:v:0', '-map', '1:a:0',\n",
                "        '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p',\n",
                "        '-c:a', 'aac', '-b:a', '192k', '-shortest', merged, '-loglevel', 'error'\n",
                "    ], check=True)\n",
                "    final_parts.append(merged)\n",
                "    print(f'[Assembled Scene {idx:02d}] {dur:.1f}s -> {merged}')\n",
                "\n",
                "concat_txt = '/kaggle/working/movie_concat.txt'\n",
                "with open(concat_txt, 'w', encoding='utf-8') as f:\n",
                "    for p in final_parts:\n",
                "        f.write(f\"file '{p}'\\n\")\n",
                "\n",
                "FINAL_MOVIE = '/kaggle/working/Pushpa2_Full_Cartoon_Movie_AnimStudio.mp4'\n",
                "subprocess.run([\n",
                "    'ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', concat_txt,\n",
                "    '-c', 'copy', FINAL_MOVIE, '-loglevel', 'error'\n",
                "], check=True)\n",
                "\n",
                "size_mb = os.path.getsize(FINAL_MOVIE) / (1024 * 1024)\n",
                "total_sec = get_duration(FINAL_MOVIE)\n",
                "print(f'🎉 FULL CARTOON MOVIE READY: {FINAL_MOVIE} ({size_mb:.1f} MB, {total_sec:.1f}s)')\n",
            ],
        },
    ]

    nb = {
        "cells": cells,
        "metadata": {
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python", "version": "3.11.0"},
        },
        "nbformat": 4,
        "nbformat_minor": 4,
    }

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(nb, f, ensure_ascii=False, indent=1)
    return output_path, len(scenes), os.path.getsize(output_path)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--script", default=DEFAULT_SCRIPT)
    p.add_argument("--output", default=DEFAULT_OUT)
    p.add_argument("--url", default="https://youtu.be/4p_rMcACpkk")
    args = p.parse_args()
    out, count, size = build_notebook(args.script, args.output, args.url)
    print(f"KAGGLE_MOVIE_NOTEBOOK_READY: {out} | scenes={count} | bytes={size}")


if __name__ == "__main__":
    main()
