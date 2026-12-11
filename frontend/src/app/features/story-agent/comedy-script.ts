/**
 * A comedy script in the Comedy studio's plain-text format, read into scenes the live 2D movie
 * plays, with a built-in cartoon for every character. Everything the movie needs comes from the
 * script: who is in it and how they look and sound, where each scene happens, how the camera
 * moves, the lines with how they are said, and the sound effects.
 *
 *   [TITLE]: Who ate the samosa?
 *   [STYLE]: 2D                              (2D flat, or 3D for depth, parallax and light)
 *   [FORMAT]: Wide                           (Wide 16:9, or Vertical 9:16 for Shorts)
 *   [MUSIC]: comedy                          (background music: comedy, sneaky, chase, tense, sad, happy, none)
 *   [CAST]: Pappu | youth | mustard hoodie, moustache | voice=man
 *   [SCENE]: kitchen | morning | camera=push | music=chase (camera: auto, still, push, turn = 360°)
 *   [Pappu]: (surprised, run) The samosas flew away! [whoosh]
 *   [Chintu]: (laughing, points) Ha! Chutney on your face!   (points, wave, shrug, facepalm, clap, nod, think, hips, no)
 *   [NARRATOR]: Meanwhile, in the park…
 *   [SFX]: rimshot                           (an effect at the end of the line before)
 *   [MEME]: bruh | What?!                    (a meme moment: freeze, zoom, boom and the caption, after the line before)
 *
 * Pure. Tested in comedy-script.spec.ts.
 */
import type { StoryScene } from '../../core/models/story-agent.models';
import { VOICE_PRESETS } from '../../shared/voice/character-voice';
import { COMEDY_FX, ComedyFx, fxFromTag, parseFx } from '../video-cartoon/comedy-fx';
import { MUSIC_KINDS, MusicKind, musicFromWord } from '../video-cartoon/comedy-music';
import type { Gesture } from '../video-cartoon/cartoon-script';
import { TOON_EXTRAS, type ToonRole } from '../video-cartoon/cartoon-toon';
import { NARRATOR, SceneCamera, normaliseName } from './story-movie';
import { STUNT_LABELS } from '../video-cartoon/cartoon-stunts';

export interface ComedyRole {
  readonly name: string;
  readonly role: ToonRole;
  /** How they look, in your words: colours and clothes are read from it. */
  readonly look: string;
  /** The voice preset your recordings of their lines are turned into. */
  readonly voice: string;
}

export interface ComedyScript {
  readonly title: string;
  readonly style: '2d' | '3d';
  readonly format: 'Wide' | 'Vertical';
  readonly cast: ComedyRole[];
  readonly scenes: StoryScene[];
  /** The camera each scene asks for, by scene number. */
  readonly cameras: Record<number, SceneCamera>;
  /** The background music each scene asks for, by scene number. */
  readonly music: Record<number, MusicKind | 'none'>;
  /** The music for scenes that don't ask for their own ([MUSIC] before the first scene). */
  readonly musicDefault: MusicKind | 'none' | null;
  /** What was guessed or left out, to show beside the script. */
  readonly warnings: string[];
}

const EMOTIONS: Record<string, string> = {
  angry: 'angry', gussa: 'angry', furious: 'angry', rage: 'angry', shouting: 'shouting', shout: 'shouting', yelling: 'shouting',
  laughing: 'laughing', laugh: 'laughing', happy: 'happy', excited: 'excited', proud: 'proud',
  surprised: 'surprised', shocked: 'surprised', confused: 'confused', scared: 'scared', afraid: 'scared', panic: 'scared',
  sad: 'sad', crying: 'sad', worried: 'worried', calm: 'calm', neutral: 'neutral',
};

/** Actions in the stage directions that set what the hands do (else it comes from the emotion). */
const GESTURE_WORDS: Record<string, Gesture> = {
  point: 'point', points: 'point', pointing: 'point', wave: 'wave', waves: 'wave', waving: 'wave',
  shrug: 'shrug', shrugs: 'shrug', facepalm: 'facepalm', clap: 'clap', claps: 'clap', clapping: 'clap',
  nod: 'nod', nods: 'nod', think: 'think', thinks: 'think', thinking: 'think',
  'hands-on-hips': 'hands-on-hips', hips: 'hands-on-hips', 'shake-head': 'shake-head', no: 'shake-head',
  bicycle: 'ride-bicycle', cycle: 'ride-bicycle', cycling: 'ride-bicycle', 'ride-bicycle': 'ride-bicycle',
  motorcycle: 'ride-motorcycle', bike: 'ride-motorcycle', 'ride-motorcycle': 'ride-motorcycle',
  car: 'drive-car', driving: 'drive-car', 'drive-car': 'drive-car',
  punch: 'pretend-punch', punches: 'pretend-punch', 'pretend-punch': 'pretend-punch',
  kick: 'pretend-kick', kicks: 'pretend-kick', 'pretend-kick': 'pretend-kick',
  dodge: 'dodge', duck: 'dodge', tumble: 'tumble', fall: 'tumble', slip: 'tumble',
};

/** Actions in the stage directions that make a sound when the line has no effect of its own. */
const ACTION_FX: Record<string, ComedyFx> = {
  punch: 'crash', punches: 'crash', slap: 'crash', slaps: 'crash', hit: 'crash', hits: 'crash', maar: 'crash',
  run: 'whoosh', runs: 'whoosh', running: 'whoosh', bhaag: 'whoosh', escape: 'whoosh',
  fall: 'slide', falls: 'slide', slip: 'slide', slips: 'slide', trip: 'slide',
  gavel: 'thud', knock: 'thud', bonk: 'thud',
  idea: 'ding',
};

const MEME_FX: readonly [RegExp, ComedyFx][] = [
  [/run|bhaag|escape/i, 'whoosh'],
  [/laugh|haha|lol|funny/i, 'laugh'],
  [/awkward|silence|cricket/i, 'cricket'],
  [/angry|rage|gussa/i, 'rage'],
];

/** The ways a line can be said, as written in its (brackets). */
export const EMOTION_WORDS: readonly string[] = [...new Set(Object.values(EMOTIONS))];

/** A role from the words you used for it. */
export function roleFor(words: string): ToonRole {
  const w = words.toLowerCase();
  if (/monkey|bandar|bander|langur|\bape\b|बंदर|बन्दर|लंगूर/.test(w)) return 'monkey';
  if (/tank|टैंक/.test(w)) return 'tank';
  if (/child|kid|boy|girl|baby|chhotu|chintu|बच्च|बालक|बालिका|छोटू/.test(w)) return 'child';
  if (/elder|old|uncle|grand|dada|nana|chacha|baba|sage|बुज़ुर्ग|बुजुर्ग|दादा|नाना|चाचा|बाबा/.test(w)) return 'elder';
  if (/woman|lady|aunt|mother|mom|mummy|maa|wife|nurse|queen|sister|दीदी|आंटी|मम्मी|माँ|मां|बहन|नर्स|महिला|औरत/.test(w)) return 'woman';
  if (/king|judge|police|boss|teacher|master|doctor|officer|raja|जज|पुलिस|मास्टर|डॉक्टर|राजा|साहब/.test(w)) return 'king';
  return 'scholar';
}

const ROLE_VOICE: Record<ToonRole, string> = { child: 'child', elder: 'elder', woman: 'woman', king: 'man', scholar: 'man', tank: 'robot', monkey: 'child' };

/** Rough seconds a line takes to say, with a breath after it. */
export function lineSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1.4, words * 0.42 + 0.5);
}

interface Draft {
  headline: string;
  mood: string | null;
  lines: { speaker: string; text: string; emotion: string | null; gesture: Gesture | null; target?: string }[];
}

export function parseComedyScript(source: string): ComedyScript {
  let title = '';
  let style: '2d' | '3d' = '2d';
  let format: 'Wide' | 'Vertical' = 'Wide';
  const cast: ComedyRole[] = [];
  const drafts: Draft[] = [];
  const cameras: Record<number, SceneCamera> = {};
  const music: Record<number, MusicKind | 'none'> = {};
  let musicDefault: MusicKind | 'none' | null = null;
  const warnings: string[] = [];
  const known = (name: string) => cast.find((c) => normaliseName(c.name) === normaliseName(name));
  const current = (): Draft => {
    if (!drafts.length) drafts.push({ headline: 'Scene 1', mood: null, lines: [] });
    return drafts[drafts.length - 1];
  };
  /** Puts an effect tag at the end of the last line said, wherever it was. */
  const tagLast = (tag: string, what: string) => {
    const last = [...drafts].reverse().find((d) => d.lines.length)?.lines.at(-1);
    if (last) last.text = `${last.text} [${tag}]`;
    else warnings.push(`${what} comes before any line, so it was left out.`);
  };
  const say = (speaker: string, rest: string) => {
    const paren = /^\s*\(([^)]*)\)\s*/.exec(rest);
    const targetMatch = paren ? /(?:^|[,;])\s*target\s*=\s*([^,;]+)/i.exec(paren[1]) : null;
    const target = targetMatch?.[1].trim();
    const directionText = paren ? paren[1].replace(/(?:^|[,;])\s*target\s*=\s*([^,;]+)/i, '') : '';
    const directions = directionText.split(/[,;]|\s+/).map((w) => w.trim().toLowerCase()).filter(Boolean);
    let text = (paren ? rest.slice(paren[0].length) : rest).trim();
    if (!text) return;
    const emotion = directions.map((d) => EMOTIONS[d]).find(Boolean) ?? null;
    const gesture = directions.map((d) => GESTURE_WORDS[d]).find(Boolean) ?? null;
    if (!parseFx(text).marks.length && !(gesture && STUNT_LABELS[gesture])) {
      const action = directions.map((d) => ACTION_FX[d]).find(Boolean);
      if (action) text = `${text} [${action}]`;
    }
    const isNarrator = normaliseName(speaker) === NARRATOR || /^(sutradhar|सूत्रधार|कथावाचक)$/i.test(speaker.trim());
    if (!isNarrator && !known(speaker)) {
      cast.push({ name: speaker, role: roleFor(speaker), look: '', voice: ROLE_VOICE[roleFor(speaker)] });
      warnings.push(`${speaker} isn't in a [CAST] line, so a cartoon was made for them from their name.`);
    }
    current().lines.push({ speaker: isNarrator ? NARRATOR : known(speaker)!.name, text, emotion, gesture, ...(target ? { target } : {}) });
  };

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const directive = /^\[([^\]]+)\]\s*:\s*(.*)$/.exec(line);
    if (!directive) {
      const plain = /^([^:[\]()]{1,40}):\s*(.+)$/.exec(line);
      if (plain && (known(plain[1]) || normaliseName(plain[1]) === NARRATOR)) say(plain[1].trim(), plain[2]);
      else say(NARRATOR, line);
      continue;
    }
    const key = directive[1].trim();
    const value = directive[2].trim();
    const k = key.toUpperCase();
    if (k === 'TITLE' || key === 'शीर्षक') {
      title = value;
    } else if (k === 'STYLE') {
      style = /3/.test(value) ? '3d' : '2d';
    } else if (k === 'FORMAT') {
      format = /vert|short|reel|9\s*:\s*16|portrait/i.test(value) ? 'Vertical' : 'Wide';
    } else if (/^(CAST|CHARACTERS?)$/.test(k) || key === 'पात्र') {
      const parts = value.split('|').map((p) => p.trim());
      const name = parts[0];
      if (!name) continue;
      const role = roleFor(`${parts[1] ?? ''} ${name}`);
      let voice = ROLE_VOICE[role];
      const look: string[] = [];
      for (const p of parts.slice(2)) {
        const v = /^voice\s*[:=]\s*(.+)$/i.exec(p);
        if (!v) { if (p) look.push(p); continue; }
        const id = v[1].trim().toLowerCase();
        if (VOICE_PRESETS.some((x) => x.id === id)) voice = id;
        else warnings.push(`${name}'s voice "${v[1].trim()}" isn't one of ours, so the ${voice} voice is used. Your own voice is recorded for every line.`);
      }
      const entry = { name, role, look: look.join(', '), voice };
      const at = cast.findIndex((c) => normaliseName(c.name) === normaliseName(name));
      if (at >= 0) cast[at] = entry;
      else cast.push(entry);
    } else if (k === 'SCENE' || key === 'दृश्य') {
      const parts = value.split('|').map((p) => p.trim()).filter(Boolean);
      const words: string[] = [];
      let camera: SceneCamera | null = null;
      let sceneMusic: MusicKind | 'none' | null = null;
      for (const p of parts) {
        const m = /^music\s*[:=]\s*(.+)$/i.exec(p);
        if (m) {
          sceneMusic = musicFromWord(m[1]);
          if (!sceneMusic) warnings.push(`music=${m[1].trim()} isn't music we have, so it was left out.`);
          continue;
        }
        const c = /^camera\s*[:=]\s*(.+)$/i.exec(p);
        if (!c) { words.push(p); continue; }
        const v = c[1].trim().toLowerCase();
        camera = /360|turn|round|pan/.test(v) ? 'turn' : /push|zoom/.test(v) ? 'push' : /still|static|fixed/.test(v) ? 'still' : 'auto';
      }
      drafts.push({ headline: words[0] || `Scene ${drafts.length + 1}`, mood: words.slice(1).join(', ') || null, lines: [] });
      if (camera) cameras[drafts.length] = camera;
      if (sceneMusic) music[drafts.length] = sceneMusic;
    } else if (k === 'NARRATOR' || key === 'सूत्रधार') {
      say(NARRATOR, value);
    } else if (k === 'SFX' || k === 'EFFECT' || k === 'SOUND') {
      if (fxFromTag(value.split(':')[0])) tagLast(value, `[${key}]: ${value}`);
      else warnings.push(`[${key}]: ${value} isn't a sound effect we have, so it was left out.`);
    } else if (k === 'MEME') {
      const [id, ...caption] = value.split('|').map((p) => p.trim());
      const sound = MEME_FX.find(([re]) => re.test(id ?? ''))?.[1];
      const word = caption.join(' ').replace(/[[\]:]/g, ' ').trim();
      if (sound) tagLast(sound, `[MEME]: ${value}`);
      tagLast(word ? `meme: ${word}` : 'meme', `[MEME]: ${value}`);
    } else if (k === 'MUSIC' || k === 'BGM' || key === 'संगीत') {
      const kind = musicFromWord(value);
      if (!kind) warnings.push(`[${key}]: ${value} isn't music we have (${MUSIC_KINDS.map((m) => m.id).join(', ')}, none), so it was left out.`);
      else if (drafts.length) music[drafts.length] = kind;
      else musicDefault = kind;
    } else {
      say(key, value);
    }
  }

  const spoken = drafts.filter((d) => d.lines.length);
  for (const d of spoken) {
    for (const l of d.lines) {
      if (l.target && (!known(l.target) || normaliseName(l.target) === normaliseName(l.speaker))) {
        warnings.push(`${l.speaker}'s partner "${l.target}" must be another cast member; an on-stage partner will be chosen automatically.`);
      }
    }
  }
  if (drafts.length > spoken.length) warnings.push(`${drafts.length - spoken.length} scene(s) had no lines and were left out.`);
  const keptCameras: Record<number, SceneCamera> = {};
  const keptMusic: Record<number, MusicKind | 'none'> = {};
  const scenes: StoryScene[] = spoken.map((d, i) => {
    const number = i + 1;
    const cam = cameras[drafts.indexOf(d) + 1];
    if (cam) keptCameras[number] = cam;
    const tune = music[drafts.indexOf(d) + 1];
    if (tune) keptMusic[number] = tune;
    const onScreen = cast.filter((c) => d.lines.some((l) => l.speaker === c.name || normaliseName(l.target ?? '') === normaliseName(c.name))).map((c) => c.name);
    const seconds = Math.round((d.lines.reduce((s, l) => s + lineSeconds(parseFx(l.text).text), 0) + 0.8) * 10) / 10;
    return {
      number, headline: d.headline, narration: d.lines.map((l) => parseFx(l.text).text).join(' '), english: null,
      basis: 'Reflection', sources: [], imagePrompt: null, imageKeywords: [], mood: d.mood, estimatedSeconds: seconds,
      hasImage: false, imageSource: null, imageName: null, hasAudio: false, audioSeconds: null,
      lines: d.lines.map((l) => ({ ...l })),
      background: d.headline, onScreen,
    };
  });
  if (!scenes.length) warnings.push('No lines were found. Write lines as [Name]: (emotion) what they say.');
  return { title: title || 'Untitled comedy', style, format, cast, scenes, cameras: keptCameras, music: keptMusic, musicDefault, warnings };
}

/** The sample comedy the demo opens with, and a template to write your own. */
export const SAMPLE_COMEDY = `# A comedy script for the live 2D movie. Lines starting with # are notes and are skipped.
[TITLE]: समोसा किसने खाया?
[STYLE]: 2D
[FORMAT]: Wide
# Background music for every scene (comedy, sneaky, chase, tense, sad, happy, none); a scene can set its own.
[MUSIC]: comedy

# Who is in it: name | role (youth, child, elder, woman, judge/police/boss, monkey, tank) | look | voice
# Funny looks: moustache, beard, glasses, bald, cap, pigtails, buck teeth, curly hair, unibrow.
[CAST]: पप्पू | youth | mustard hoodie, buck teeth | voice=man
[CAST]: चिंटू | child | red t-shirt, cap | voice=child
[CAST]: मम्मी | woman | green saree | voice=woman
[CAST]: दादाजी | elder | white kurta, glasses, bald, moustache | voice=elder
[CAST]: बंदर | monkey | red vest | voice=child

# Where it happens | when | mood | camera (auto, still, push, turn = 360°) | music
# In a line's (brackets): how it is said (angry, laughing, surprised, sad, proud…) and what they do
# (points, wave, shrug, facepalm, clap, nod, think, hips, no; slap/run/fall also make a sound).
[SCENE]: kitchen | morning | panic comedy | camera=push | music=chase
[मम्मी]: (angry) पप्पू! प्लेट में चार समोसे थे, अब सिर्फ़ एक बचा है! [rage]
[पप्पू]: (surprised) मम्मी, मैंने तो बस सूँघा था... समोसे खुद ही उड़ गए होंगे! [whoosh]
[चिंटू]: (laughing, points) हाहा! भैया के मुँह पे तो चटनी लगी है! [laugh]
[पप्पू]: (angry, slap) चुप कर चिंटू! [crash: धड़ाम!]

[SCENE]: living room | day | detective comedy | music=sneaky
[दादाजी]: (proud) मैंने सब देखा है! चोर इसी घर में है... [ding]
[पप्पू]: (worried, shrug) दादाजी, आप तो सो रहे थे! खर्राटे पूरे मोहल्ले ने सुने! [scratch]
[दादाजी]: (angry) सपने में देखा, बेटा! सपने कभी झूठ नहीं बोलते!
[MEME]: dimag_hang | सपने वाला CCTV!

[SCENE]: park | evening | happy ending | camera=turn | music=happy
[NARRATOR]: और फिर, पार्क में असली चोर पकड़ा गया... [cricket]
[चिंटू]: (excited, points) मम्मी! देखो, बंदर के हाथ में दो समोसे! [boing]
[मम्मी]: (surprised, facepalm) हे भगवान! बंदर तो चटनी भी ले गया! [honk]
[बंदर]: (laughing, wave) हीही हीही! समोसा मस्त है, मम्मी जी! [boing]
[पप्पू]: (proud) देखा! मैं बेकसूर हूँ... मैंने तो बस एक ही खाया था! [rimshot]
[मम्मी]: (angry, run) पप्पू!!!
[MEME]: laugh | पप्पू पकड़ा गया 😂
`;

/**
 * The whole script format, every word it understands and the sample, as one text: download it
 * and give it to any AI tool (ChatGPT, Gemini, Claude…) with your idea, and paste back what it writes.
 */
export function scriptGuide(): string {
  const fx = COMEDY_FX.map((f) => `  [${f.id}]  ${f.icon} ${f.label} — pops up "${f.word}"`).join('\n');
  const music = MUSIC_KINDS.map((m) => `  ${m.id}  ${m.icon} ${m.label}`).join('\n');
  const looks = [...new Set(TOON_EXTRAS.map(([, , label]) => label))].join(', ');
  const voices = VOICE_PRESETS.map((v) => v.id).join(', ');
  return `AnimStudio comedy script — the template and every rule
=========================================================

HOW TO USE THIS WITH AN AI TOOL
Paste this whole file into ChatGPT, Gemini, Claude or any AI chat, then write:
  "Write a funny 2D cartoon script in this exact format about: <your idea>. Language: Hindi (or English)."
Copy what it writes into AnimStudio → Live 2D movie → "Write your own script", then press Make the movie.
Every character is drawn for you, every voice is your own recording, and you can change everything afterwards.

THE FORMAT (one thing per line; lines starting with # are notes)
  [TITLE]: the name of the cartoon
  [STYLE]: 2D            (or 3D: depth, parallax and light)
  [FORMAT]: Wide         (Wide 16:9, or Vertical 9:16 for Shorts and Reels)
  [MUSIC]: comedy        (background music for every scene; a scene can set its own)
  [CAST]: Name | role | look | voice=preset
  [SCENE]: place | time | mood | camera=push | music=chase
  [Name]: (emotion, action) What they say. [effect]
  [NARRATOR]: What the narrator says.
  [SFX]: effect          (an effect at the end of the line before)
  [MEME]: id | caption   (a meme moment after the line before: the picture freezes, zooms on the speaker, BOOM, with the caption)

ROLES (how the cartoon is drawn)
  youth (default), child, elder, woman, judge/police/boss/teacher (a cap), monkey (bandar, with a tail and a samosa), tank

LOOK (colours and funny features are drawn from the words)
  Colours: red, blue, green, yellow, mustard, orange, purple, pink, white, black…
  Funny features: ${looks}

VOICES (your own recording of each line is turned into this voice, the same every time)
  ${voices}

PLACES (drawn for you when no picture is given)
  kitchen, living room, park, classroom, street / chai tapri, office

CAMERA
  auto (follows who talks), still, push (slow push in), turn (a 360° turn round the place)

MUSIC
${music}
  none     no music

HOW A LINE IS SAID (in the brackets)
  ${EMOTION_WORDS.join(', ')}

ACTIONS (in the brackets; some also make a sound)
  points, wave, shrug, facepalm, clap, nod, think, hips, no (shake head)
  slap/hit → crash, run → whoosh, knock/bonk → thud, idea → ding

VEHICLES & PLAYFUL STUNTS (one action per line, lasting for that line)
  bicycle / cycle / ride-bicycle: seated rider, pedalling, turning wheels, bell
  bike / motorcycle / ride-motorcycle: seated rider, rolling wheels, cartoon engine rev
  car / drive-car: driver in a cartoon car, rolling wheels, engine rev
  pretend-punch / punch, pretend-kick / kick: pretend action; partner dodges, stars, whoosh & boing
  dodge / duck, tumble / fall: duck away or tumble and get back up; no injuries
  Optional partner: (happy, pretend-kick, target=Chintu). Use the exact cast name.
  Without a partner, the last other speaker or nearest character is chosen.
  A solo character mimes the action. Removed characters are never animated as partners.
  Vehicles make a short rolling excursion from the character's placed position and return.
  No road physics, collisions, or steering simulation. Best limb animation uses built-in cartoons;
  uploaded single pictures move as cut-outs. Existing turn/face/hand overrides still apply.
  To change duration, edit the line's from/to times. Sounds follow those times.
  An explicit [effect] or a selected line-end effect replaces the automatic action sounds.
  [engine], [brake], [honk], [scream] (synthetic silly squeal) are also available separately.
  For a character's own scream, write "Aaah!" as dialogue with (shouting) and record it or use Gemini.

  Example:
  [Pappu]: (happy, bicycle) Tring tring! My samosa delivery is here!
  [Chintu]: (excited, motorcycle) Vroom! Mine arrived yesterday!
  [Pappu]: (proud, car) Beep beep! I brought the whole shop! [honk]
  [Chintu]: (laughing, pretend-kick, target=Pappu) Missed again!
  [Pappu]: (surprised, tumble) My legs went on holiday!

SOUND EFFECTS (put [id] anywhere in a line; [id: WORD] changes the word that pops up)
${fx}

MEMES
  [MEME]: bruh | caption        the meme moment (boom, freeze, zoom) with your caption
  [MEME]: laugh | caption       … with audience laughter
  [MEME]: run | caption         … with a whoosh
  [MEME]: awkward | caption     … with crickets
  [MEME]: angry | caption       … with a rage growl
  Put one after the punchline of a scene, and one at the very end.

TIPS FOR A FUNNY CARTOON
  - Short lines: 5 to 12 words each. Comedy is fast.
  - Three or four characters with big, opposite personalities (the angry mummy, the innocent liar, the cheeky kid, the know-all grandpa).
  - Every scene ends on a punchline with an effect ([rimshot], [sting], [laugh]) or a [MEME].
  - Exaggerate: angry is VERY angry ([rage]), shock is a big [sting], silence after a bad joke is [cricket].
  - Two or three scenes, 30 to 90 seconds in all.

THE SAMPLE
${SAMPLE_COMEDY}`;
}
