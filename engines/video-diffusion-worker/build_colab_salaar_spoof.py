"""
AnimStudio AI — Salaar Kateramma Scene (https://youtu.be/1B7hX11LBZY)
Full 8-Scene 3D Comedy Cartoon Spoof Notebook Generator for Google Colab Pro (A100 / L4 / T4).
"""

import json
import os
import shutil

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_NB = os.path.join(SCRIPT_DIR, "AnimStudio_Salaar_Kateramma_Cartoon_Spoof_Colab_Pro.ipynb")
STAGED_NB = r"C:\Users\DEV01\.gemini\antigravity\brain\8f97a069-3f26-4ce9-9599-c849bcbc4755\browser_sandbox\uploads\AnimStudio_Salaar_Kateramma_Cartoon_Spoof_Colab_Pro.ipynb"

STYLE = (
    "Vibrant stylized 3D Indian action-comedy cartoon animation, Pixar DreamWorks expressive characters, "
    "dramatic Prashanth Neel dark coal-dust and glowing orange torchlight cinematography, bold comedic expressions, "
    "smooth 24fps cinematic camera motion, "
)

MOVIE_SPEC = {
    "title": "Salaar: Kateramma Scene — Full 3D Cartoon Spoof (AnimStudio AI)",
    "source_url": "https://youtu.be/1B7hX11LBZY",
    "output_mp4": "/content/Salaar_Kateramma_Cartoon_Spoof_AnimStudio.mp4",
    "voices": {
        "NARRATOR": {"voice": "hi-IN-SwaraNeural", "rate": "+4%", "pitch": "+0Hz"},
        "DEVA": {"voice": "hi-IN-MadhurNeural", "rate": "-10%", "pitch": "-16Hz"},
        "VARADHA": {"voice": "hi-IN-MadhurNeural", "rate": "+4%", "pitch": "+4Hz"},
        "VISHNU": {"voice": "hi-IN-MadhurNeural", "rate": "+8%", "pitch": "+8Hz"},
        "GOON": {"voice": "hi-IN-MadhurNeural", "rate": "+14%", "pitch": "+14Hz"},
    },
    "scenes": [
        {
            "index": 1,
            "title": "Scene 1: Kateramma Festival Night & The Stolen Laddoo",
            "prompt": STYLE + "dark smoky Indian temple festival at night illuminated by blazing orange fire torches and glowing red embers, arrogant mustached 3D cartoon gangster boss and comical henchmen strutting proudly while terrified cartoon villagers hide behind pillars",
            "dialogues": [
                {"speaker": "NARRATOR", "text": "केशव एनिमस्टूडियो पेश करता है — सालार काटेराम्मा सीन का महा-कॉमेडी 3D कार्टून स्पूफ़!"},
                {"speaker": "VISHNU", "text": "हा हा हा! आज काटेराम्मा उत्सव का पूरा प्रसाद और सारे लड्डू सिर्फ़ मेरे हैं! कौन रोकेगा मुझे?"},
                {"speaker": "GOON", "text": "बॉस, कोई नहीं रोकेगा! बस एक छोटा सा प्रॉब्लम है — वो कोयले वाला लंबा सा आदमी हमें घूर रहा है!"},
            ],
        },
        {
            "index": 2,
            "title": "Scene 2: Varadha's Chalk Line Warning",
            "prompt": STYLE + "dramatic torchlit temple courtyard, nervous stylish 3D cartoon friend drawing a glowing white chalk line on dusty dark ground warning the laughing cartoon villain who cheekily puts one toe across the line",
            "dialogues": [
                {"speaker": "VARADHA", "text": "सुनो भाई, हाथ जोड़ता हूँ! ये चॉक की लाइन मत क्रॉस करना... वरना मेरा दोस्त देवा बहुत गंदा गुस्सा होता है!"},
                {"speaker": "VISHNU", "text": "अरे हट! तेरी लाइन की ऐसी की तैसी! ये ले, मैंने अंगूठा रख दिया लाइन के पार! अब क्या कर लेगा तेरा देवा?"},
            ],
        },
        {
            "index": 3,
            "title": "Scene 3: Deva's Coal-Dust Awakening",
            "prompt": STYLE + "ultra-dramatic dark silhouette of towering muscular bearded 3D cartoon hero covered in swirling black coal dust and glowing orange sparks, slowly standing up with intense glowing eyes, cracking knuckles as temple bells shake behind him",
            "dialogues": [
                {"speaker": "DEVA", "text": "वरधा... मैंने पहले ही कहा था... लाइन क्रॉस मत करने देना।"},
                {"speaker": "NARRATOR", "text": "देवा ने जैसे ही उंगलियाँ चटकाईं, मंदिर की घंटियाँ अपने आप बजने लगीं और गुंडों के बाल खड़े हो गए!"},
                {"speaker": "GOON", "text": "अरे बॉस! ये आदमी है या चलता-फिरता कोयले का ट्रक?! भागो रे!"},
            ],
        },
        {
            "index": 4,
            "title": "Scene 4: The Giant Cartoon Axe & Instant Sorry",
            "prompt": STYLE + "epic low-angle 3D cartoon shot of heroic bearded warrior lifting a comically huge glowing ceremonial battle axe amidst swirling fire embers, arrogant cartoon villain instantly dropping to his knees with comical scared sweating face",
            "dialogues": [
                {"speaker": "DEVA", "text": "प्रसाद के लड्डू... वापस रख दो।"},
                {"speaker": "VISHNU", "text": "सॉरी सर! गलती से मिस्टेक हो गया! मैं तो बस लड्डू की क्वालिटी चेक करने आया था, प्लीज़ मुझे मत मारना!"},
            ],
        },
        {
            "index": 5,
            "title": "Scene 5: Slow-Motion Coal-Dust Mass Cartoon Fight",
            "prompt": STYLE + "explosive slow-motion 3D Pixar action-comedy battle in blazing orange torchlight, heroic cartoon warrior swinging dramatically sending five comical mustached villains spinning wildly through the air like tops amidst golden fire sparks and dust",
            "dialogues": [
                {"speaker": "NARRATOR", "text": "और शुरू हुआ कोयले की धूल में महा-एक्शन! एक ही झटके में दस गुंडे हवा में लट्टू की तरह घूम गए!"},
                {"speaker": "GOON", "text": "मम्मी बचाओ! हम तो बिना टिकट के हवाई जहाज़ बन गए!"},
            ],
        },
        {
            "index": 6,
            "title": "Scene 6: Varadha Counting Flying Villains Like Cricket Sixes",
            "prompt": STYLE + "comedic 3D cartoon reaction shot, stylish friend holding hands over his head laughing in disbelief while watching cartoon villains fly across the dark starry night sky like fireworks in the background",
            "dialogues": [
                {"speaker": "VARADHA", "text": "एक... दो... चार... अरे देवा रुक जा भाई! वो वाला गुंडा तो सीधा स्टेडियम के बाहर छक्का चला गया!"},
                {"speaker": "DEVA", "text": "वरधा, अभी तो सिर्फ़ वार्म-अप हुआ है।"},
            ],
        },
        {
            "index": 7,
            "title": "Scene 7: Frying Pan Shield vs The Salaar Roar",
            "prompt": STYLE + "hilarious 3D cartoon showdown in fiery temple courtyard, panicked cartoon villain holding up a tiny kitchen frying pan as a shield while towering bearded cartoon hero lets out a mighty glowing shockwave roar blasting the villain backwards into a pile of hay",
            "dialogues": [
                {"speaker": "VISHNU", "text": "रुक जा! मेरे पास लोहे का तवा है! इससे तेरा कुछ नहीं चलेगा!"},
                {"speaker": "DEVA", "text": "सालार!"},
                {"speaker": "VISHNU", "text": "आआआआ! तवा भी उड़ गया और मैं भी भूसे में गिर गया!"},
            ],
        },
        {
            "index": 8,
            "title": "Scene 8: Temple Victory & The Rescued Laddoo Finale",
            "prompt": STYLE + "warm golden sunrise celebration at Indian temple courtyard, cheering 3D cartoon villagers showering orange marigold flower petals, heroic bearded cartoon warrior smiling calmly sitting next to his best friend happily sharing a giant glowing orange laddoo",
            "dialogues": [
                {"speaker": "VARADHA", "text": "देवा, तू सच में गज़ब है यार! पूरा गांव बच गया और प्रसाद के लड्डू भी मिल गए!"},
                {"speaker": "DEVA", "text": "दोस्ती और लड्डू... दोनों के लिए मैं हमेशा खड़ा हूँ।"},
                {"speaker": "NARRATOR", "text": "ऐसे ही मज़ेदार 3D कार्टून स्पूफ़ के लिए केशव एनिमस्टूडियो को सब्सक्राइब करें!"},
            ],
        },
    ],
}

payload_json = json.dumps(MOVIE_SPEC, ensure_ascii=False, indent=2)

cells = [
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "# 🎬 AnimStudio AI — Salaar: Kateramma Scene (Full 3D Cartoon Spoof)\n",
            "Inspired by `https://youtu.be/1B7hX11LBZY` — built for **Google Colab Pro (A100 / L4 / T4 GPU)**.\n",
            "\n",
            "### How to run:\n",
            "1. Top menu: **Runtime → Change runtime type → Select `A100 GPU` or `L4 GPU` → Save**\n",
            "2. Click **Runtime → Run all** (`Ctrl+F9`)\n",
            "3. Wait **~4–6 minutes** (on A100/L4) — the full voiced HD 720p cartoon movie **`Salaar_Kateramma_Cartoon_Spoof_AnimStudio.mp4`** plays right in Colab AND auto-downloads to your PC!\n",
        ],
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "# Cell 1: Install AI Video Diffusion + Free Neural Hindi Multi-Character TTS\n",
            '!pip install -q --upgrade "diffusers>=0.32.2" transformers accelerate safetensors sentencepiece "imageio[ffmpeg]" edge-tts\n',
            "import os, json, torch\n",
            'os.makedirs("/content/scenes", exist_ok=True)\n',
            'os.makedirs("/content/audio", exist_ok=True)\n',
            "gpu_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'NONE'\n",
            "vram_gb = (torch.cuda.get_device_properties(0).total_memory / 1e9) if torch.cuda.is_available() else 0\n",
            'print(f"CUDA: {torch.cuda.is_available()} | GPU: {gpu_name} | VRAM: {vram_gb:.1f} GB")\n',
        ],
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "# Cell 2: Full 8-Scene Salaar Kateramma Cartoon Spoof Storyboard & Hindi Script\n",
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
            "# Cell 3: Generate Multi-Character Hindi Comedy Voiceover (FREE via edge-tts)\n",
            "import asyncio, subprocess, edge_tts\n",
            "\n",
            "async def synth_scene_audio(scene):\n",
            "    idx = scene['index']\n",
            "    out_wav = f'/content/audio/scene_{idx:02d}.wav'\n",
            "    parts = []\n",
            "    voices = MOVIE_SPEC['voices']\n",
            "    for j, dlg in enumerate(scene['dialogues']):\n",
            "        prof = voices.get(dlg['speaker'], {'voice': 'hi-IN-MadhurNeural', 'rate': '+0%', 'pitch': '+0Hz'})\n",
            "        mp3_p = f'/content/audio/s{idx:02d}_{j:02d}.mp3'\n",
            "        comm = edge_tts.Communicate(dlg['text'], voice=prof['voice'], rate=prof['rate'], pitch=prof['pitch'])\n",
            "        await comm.save(mp3_p)\n",
            "        parts.append(mp3_p)\n",
            "    list_txt = f'/content/audio/s{idx:02d}_list.txt'\n",
            "    with open(list_txt, 'w', encoding='utf-8') as f:\n",
            "        for p in parts:\n",
            "            f.write(f\"file '{p}'\\n\")\n",
            "    subprocess.run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', list_txt, '-ar', '44100', '-ac', '2', out_wav, '-loglevel', 'error'], check=True)\n",
            "    return out_wav\n",
            "\n",
            "for sc in MOVIE_SPEC['scenes']:\n",
            "    wav = await synth_scene_audio(sc)\n",
            "    print(f\"[Audio Ready] Scene {sc['index']:02d}: {sc['title']} ({len(sc['dialogues'])} lines)\")\n",
        ],
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "# Cell 4: Render All 8 High-Quality 3D Cartoon Scenes on Colab Pro GPU (Auto-tuned for A100/L4/T4)\n",
            "import gc, torch\n",
            "import google.protobuf.runtime_version as _rv\n",
            "_rv.ValidateProtobufRuntimeVersion = lambda *a, **k: None\n",
            "from diffusers import LTXPipeline\n",
            "from diffusers.utils import export_to_video\n",
            "from transformers import T5Tokenizer\n",
            "\n",
            "is_a100 = torch.cuda.is_available() and (torch.cuda.get_device_properties(0).total_memory / 1e9) >= 35\n",
            "is_l4 = torch.cuda.is_available() and (torch.cuda.get_device_properties(0).total_memory / 1e9) >= 22\n",
            "use_dtype = torch.bfloat16 if (is_a100 or is_l4) else torch.float16\n",
            "if is_a100:\n",
            "    W, H, FRAMES, STEPS = 832, 480, 121, 36  # Full 5-sec continuous action per scene on A100!\n",
            "elif is_l4:\n",
            "    W, H, FRAMES, STEPS = 768, 448, 81, 30\n",
            "else:\n",
            "    W, H, FRAMES, STEPS = 640, 384, 49, 24\n",
            'print(f"V2 Action Render preset: {W}x{H} | {FRAMES} frames | {STEPS} steps | dtype={use_dtype}")\n',
            "\n",
            'tokenizer = T5Tokenizer.from_pretrained("Lightricks/LTX-Video-0.9.5", subfolder="tokenizer", legacy=True)\n',
            'pipe = LTXPipeline.from_pretrained("Lightricks/LTX-Video-0.9.5", tokenizer=tokenizer, dtype=use_dtype)\n',
            "if is_a100:\n",
            '    pipe.to("cuda")\n',
            "else:\n",
            "    pipe.enable_model_cpu_offload()\n",
            "pipe.vae.enable_tiling()\n",
            "\n",
            'NEG = "blurry, deformed, static, watermark, text, low quality, photorealistic stock photo, jitter"\n',
            "\n",
            "for sc in MOVIE_SPEC['scenes']:\n",
            "    idx = sc['index']\n",
            "    clip_path = f'/content/scenes/raw_scene_{idx:02d}.mp4'\n",
            "    print(f\"[Rendering Scene {idx:02d}/{len(MOVIE_SPEC['scenes'])}] {sc['title']}...\")\n",
            "    gen = torch.Generator(device='cpu').manual_seed(9000 + idx * 31)\n",
            "    frames = pipe(\n",
            "        prompt=sc['prompt'],\n",
            "        negative_prompt=NEG,\n",
            "        width=W,\n",
            "        height=H,\n",
            "        num_frames=FRAMES,\n",
            "        num_inference_steps=STEPS,\n",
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
            "# Cell 5: Assemble Full HD 720p Voiced Cartoon Movie + Inline Preview + Auto-Download\n",
            "import subprocess\n",
            "from IPython.display import HTML, display\n",
            "from google.colab import files\n",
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
            "    raw_vid = f'/content/scenes/raw_scene_{idx:02d}.mp4'\n",
            "    wav = f'/content/audio/scene_{idx:02d}.wav'\n",
            "    pingpong = f'/content/scenes/pp_{idx:02d}.mp4'\n",
            "    merged = f'/content/scenes/voiced_scene_{idx:02d}.mp4'\n",
            "    dur = get_duration(wav) + 0.6\n",
            "\n",
            "    subprocess.run([\n",
            "        'ffmpeg', '-y', '-i', raw_vid,\n",
            "        '-filter_complex', '[0:v]split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0,scale=1920:1080:flags=lanczos,eq=contrast=1.08:saturation=1.18[vout]',\n",
            "        '-map', '[vout]', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', pingpong, '-loglevel', 'error'\n",
            "    ], check=True)\n",
            "\n",
            "    # Mix cinematic low-bass action pulse + thunder rumble gently under Hindi character voices\n",
            "    bgm_expr = f\"0.09*sin(2*PI*55*t)*(0.5+0.5*sin(2*PI*2.2*t))+0.04*sin(2*PI*110*t)*exp(-3*mod(t,0.5))\"\n",
            "    subprocess.run([\n",
            "        'ffmpeg', '-y', '-stream_loop', '-1', '-i', pingpong, '-i', wav,\n",
            "        '-f', 'lavfi', '-t', f'{dur:.2f}', '-i', f\"aevalsrc='{bgm_expr}':s=44100:c=stereo\",\n",
            "        '-filter_complex', '[1:a]volume=1.35[v];[2:a]volume=0.35[m];[v][m]amix=inputs=2:duration=first:dropout_transition=2[aout]',\n",
            "        '-t', f'{dur:.2f}', '-map', '0:v:0', '-map', '[aout]',\n",
            "        '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',\n",
            "        '-c:a', 'aac', '-b:a', '192k', merged, '-loglevel', 'error'\n",
            "    ], check=True)\n",
            "    final_parts.append(merged)\n",
            "    print(f'[Assembled Scene {idx:02d}] {dur:.1f}s')\n",
            "\n",
            "concat_txt = '/content/movie_concat.txt'\n",
            "with open(concat_txt, 'w', encoding='utf-8') as f:\n",
            "    for p in final_parts:\n",
            "        f.write(f\"file '{p}'\\n\")\n",
            "\n",
            "FINAL_MP4 = MOVIE_SPEC['output_mp4']\n",
            "subprocess.run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', concat_txt, '-c', 'copy', FINAL_MP4, '-loglevel', 'error'], check=True)\n",
            "size_mb = os.path.getsize(FINAL_MP4) / (1024 * 1024)\n",
            "total_sec = get_duration(FINAL_MP4)\n",
            "print(f'🎉 FULL CARTOON MOVIE READY: {FINAL_MP4} ({size_mb:.1f} MB, {total_sec:.1f}s)')\n",
            "files.download(FINAL_MP4)\n",
        ],
    },
]

nb = {
    "cells": cells,
    "metadata": {
        "colab": {"provenance": [], "gpuType": "A100"},
        "kernelspec": {"display_name": "Python 3", "name": "python3"},
        "language_info": {"name": "python"},
        "accelerator": "GPU",
    },
    "nbformat": 4,
    "nbformat_minor": 4,
}

with open(OUT_NB, "w", encoding="utf-8") as f:
    json.dump(nb, f, ensure_ascii=False, indent=1)
os.makedirs(os.path.dirname(STAGED_NB), exist_ok=True)
shutil.copy2(OUT_NB, STAGED_NB)
print(f"COLAB_SPOOF_READY: {OUT_NB} ({os.path.getsize(OUT_NB)} bytes) | staged={STAGED_NB}")
