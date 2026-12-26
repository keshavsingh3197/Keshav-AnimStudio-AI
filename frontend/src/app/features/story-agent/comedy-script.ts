/**
 * A comedy script in the Comedy studio's plain-text format, read into scenes the live 2D movie
 * plays, with a built-in cartoon for every character. Everything the movie needs comes from the
 * script: who is in it and how they look and sound, where each scene happens, how the camera
 * moves, the lines with how they are said, and the sound effects.
 *
 *   [TITLE]: Who ate the samosa?
 *   [STYLE]: 2D                              (2D cartoon, or 3D: modelled people, sets and vehicles in WebGL)
 *   [FORMAT]: Wide                           (Wide 16:9, or Vertical 9:16 for Shorts)
 *   [MUSIC]: comedy                          (background music: comedy, sneaky, chase, tense, sad, happy, none)
 *   [CAST]: Pappu | youth | mustard hoodie, moustache | voice=man
 *   [SCENE]: kitchen | morning | camera=push | music=chase (camera: auto, still, push, turn = 360°)
 *   [Pappu]: (surprised, run) The samosas flew away! [whoosh]
 *   [Chintu]: (laughing, points) Ha! Chutney on your face!   (points, wave, shrug, facepalm, clap, nod, think, hips, no)
 *   [NARRATOR]: Meanwhile, in the park…
 *   [SFX]: rimshot                           (an effect at the end of the line before)
 *   [MEME]: bruh | What?!                    (a meme moment: freeze, zoom, boom and the caption, after the line before)
 *   [TRAILER]: on                            (a movie-trailer spoof: black cinema bars)
 *   [HEADER]: MASS ENTRY                     (the badge a server-rendered video wears; none hides it. Read, not spoken)
 *   [CARD]: IN A WORLD…                      (a title card slammed on black, said by the narrator)
 *   [Pappu]: (angry) [zoom_in] No! [shake] [fire]   (trailer looks, trailer-fx.ts; a scene can set look=flashback)
 *   [SETTINGS]: captions=on | music_volume=40%       (the page's switches; also [PLACE], [ON STAGE], [OFF STAGE],
 *                                                    at=1.2-3.4 and do=<action> in a line's brackets, length= and
 *                                                    backdrop= in [SCENE], gemini= and vault= in [CAST]: script-writer.ts writes them back)
 *
 * Pure. Tested in comedy-script.spec.ts.
 */
import type { StoryScene } from '../../core/models/story-agent.models';
import { VOICE_PRESETS } from '../../shared/voice/character-voice';
import { COMEDY_FX, ComedyFx, fxFromTag, parseFx } from '../video-cartoon/comedy-fx';
import { MUSIC_KINDS, MusicKind, musicFromWord } from '../video-cartoon/comedy-music';
import type { Gesture } from '../video-cartoon/cartoon-script';
import { GESTURES } from '../video-cartoon/cartoon-script';
import { TOON_EXTRAS, type ToonMood, type ToonRole } from '../video-cartoon/cartoon-toon';
import type { ArmPose } from '../video-cartoon/cartoon-act';
import { Facing, NARRATOR, SceneCamera, SceneEdit, ScenePlace, normaliseName, stageSide } from './story-movie';
import { STUNT_LABELS } from '../video-cartoon/cartoon-stunts';
import { TRAILER_LOOKS, TrailerLook, lookFromTag } from '../video-cartoon/trailer-fx';
import { MOUTH_SHAPES } from '../video-cartoon/lip-sync';
import { MEDIA_MARKER } from './template-media';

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
  /** Looks laid over a whole scene (its look=…), by scene number. */
  readonly looks: Record<number, TrailerLook[]>;
  /** A movie-trailer spoof: black wide-screen bars over every scene ([TRAILER]). */
  readonly letterbox: boolean;
  /**
   * What a [HEADER] line asks for (the small badge at the top of a rendered video): '' when it says none, null when the
   * script has no such line. Read the way the server's renderer reads it, so one script means the same on both; the live
   * movie draws no badge, but the line is not a character speaking.
   */
  readonly badge: string | null;
  /**
   * What the page lets you change, written in the script: each scene's length, backdrop, where
   * everyone stands, who is on or off stage and each line's times (by scene number).
   */
  readonly edits: Record<number, SceneEdit>;
  /** The page's switches from [SETTINGS] (only the ones written). */
  readonly settings: ScriptSettings;
  /** The Gemini voice of each speaker, from CAST's gemini=… . */
  readonly aiVoices: Record<string, string>;
  /** The Vault character playing each speaker, by its name, from CAST's vault=… . */
  readonly vaultCast: Record<string, string>;
  /** Where each part of the script is, by line, so changes can be written back into it. */
  readonly map: ScriptSourceMap;
}

/** The page's switches, as a script can set them in [SETTINGS]. */
export interface ScriptSettings {
  readonly captions?: boolean;
  readonly popups?: boolean;
  readonly sounds?: boolean;
  readonly music?: boolean;
  /** 0-1. */
  readonly musicVolume?: number;
  readonly cameraMoves?: boolean;
  /** Long actions (a drink, a revolver, a long talk) are cut into short beats with their own sounds and camera moves. */
  readonly actionBoost?: boolean;
  readonly backdrop?: 'auto' | 'picture' | 'vault' | 'studio';
}

export interface ScriptSceneSource {
  readonly number: number;
  readonly headline: string;
  /** The [SCENE] line, or null when the lines came before any. */
  readonly sceneLine: number | null;
  /** The scene's first said line. */
  readonly firstLine: number;
  /** Its [PLACE], [ON STAGE] and [OFF STAGE] lines. */
  readonly extraLines: number[];
  /** Line index in the scene → the script line it was said on. */
  readonly lineSources: number[];
}

export interface ScriptSourceMap {
  /** The first [CAST] or [SCENE] line (where [SETTINGS] goes), or the end. */
  readonly header: number;
  readonly settingsLines: number[];
  /** Normalised cast name → its [CAST] line. */
  readonly castLines: Record<string, number>;
  readonly scenes: ScriptSceneSource[];
}

const MOODS: readonly ToonMood[] = ['neutral', 'happy', 'angry', 'sad', 'surprised', 'laugh', 'shock', 'awkward'];
const FACES: readonly Facing[] = ['left', 'front', 'right'];

/** The emotion a word in a line's (brackets) names, or null. */
export function emotionWord(word: string): string | null {
  return EMOTIONS[word.trim().toLowerCase()] ?? null;
}

/** The action a word in a line's (brackets) names, or null. */
export function gestureWord(word: string): Gesture | null {
  return GESTURE_WORDS[word.trim().toLowerCase()] ?? null;
}

/** Longest header badge kept, in characters (the server's SceneDirectives.MaxHeaderLength). */
export const MAX_BADGE_LENGTH = 60;

/** The badge a [HEADER] line asks for: '' for none (or nothing), else its words on one line, kept to 60 characters. */
export function readBadge(value: string): string {
  const body = value.replace(/^[\s:=]+/, '').split(/\s+/).filter(Boolean).join(' ');
  if (!body || /^(none|off|no|-|कोई नहीं)$/i.test(body)) return '';
  return body.length > MAX_BADGE_LENGTH ? body.slice(0, MAX_BADGE_LENGTH).trimEnd() : body;
}

const num = (v: string): number | null => {
  const m = /^(-?\d+(?:\.\d+)?)\s*(%)?$/.exec(v.trim());
  if (!m) return null;
  return m[2] ? Number(m[1]) / 100 : Number(m[1]);
};
const yes = (v: string): boolean | null => (/^(on|yes|true|1)$/i.test(v.trim()) ? true : /^(off|no|false|0|none)$/i.test(v.trim()) ? false : null);

/** A [PLACE] line's parts after the name: x=0.3 | y=0.85 | depth=0.5 | size=1.2 | turn=45 | face=left | mood=angry | left_arm=0.4/-1.4 | from=1 | to=3. */
function readPlace(parts: readonly string[], warn: (w: string) => void): ScenePlace {
  const place: { -readonly [K in keyof ScenePlace]: ScenePlace[K] } = {};
  const arms: { left?: ArmPose; right?: ArmPose } = {};
  for (const p of parts) {
    const kv = /^([a-z_ ]+?)\s*[:=]\s*(.+)$/i.exec(p);
    if (!kv) { warn(`[PLACE] "${p}" isn't key=value, so it was left out.`); continue; }
    const key = kv[1].trim().toLowerCase().replace(/\s+/g, '_');
    const value = kv[2].trim();
    const n = num(value);
    if (['x', 'y', 'depth', 'size', 'from', 'to'].includes(key) && n !== null) {
      place[key as 'x' | 'y' | 'depth' | 'size' | 'from' | 'to'] = n;
    } else if ((key === 'turn' || key === 'yaw') && n !== null) {
      place.yaw = n;
    } else if (key === 'face' && FACES.includes(value.toLowerCase() as Facing)) {
      place.face = value.toLowerCase() as Facing;
    } else if (key === 'mood' && MOODS.includes(value.toLowerCase() as ToonMood)) {
      place.mood = value.toLowerCase() as ToonMood;
    } else if (key === 'left_arm' || key === 'right_arm') {
      const [up, bend] = value.split('/').map((x) => num(x));
      if (up != null && bend != null) arms[key === 'left_arm' ? 'left' : 'right'] = { up, bend };
      else warn(`[PLACE] ${key}=${value} should be up/bend in radians (like 0.4/-1.4), so it was left out.`);
    } else {
      warn(`[PLACE] ${key}=${value} isn't something we can set, so it was left out.`);
    }
  }
  if (arms.left || arms.right) place.arms = arms;
  return place;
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
  run: 'run', runs: 'run', running: 'run', bhaag: 'run', bhago: 'run', escape: 'run', chase: 'run',
  jeep: 'drive-jeep', gypsy: 'drive-jeep', 'drive-jeep': 'drive-jeep',
  truck: 'drive-truck', lorry: 'drive-truck', 'drive-truck': 'drive-truck',
  helicopter: 'fly-helicopter', chopper: 'fly-helicopter', heli: 'fly-helicopter', 'fly-helicopter': 'fly-helicopter',
  jump: 'jump', jumps: 'jump', jumping: 'jump', leap: 'jump', kood: 'jump', hop: 'jump',
  gun: 'aim-gun', pistol: 'aim-gun', revolver: 'aim-gun', aim: 'aim-gun', bandook: 'aim-gun', 'aim-gun': 'aim-gun',
  shoot: 'shoot-gun', shoots: 'shoot-gun', shooting: 'shoot-gun', gunshot: 'shoot-gun', goli: 'shoot-gun', 'shoot-gun': 'shoot-gun',
  'beard-swipe': 'beard-swipe', beardswipe: 'beard-swipe', swipe: 'beard-swipe', pushpa: 'beard-swipe', jhukega: 'beard-swipe',
  sit: 'sit', sits: 'sit', sitting: 'sit', chair: 'sit', seated: 'sit', baithe: 'sit',
  drink: 'drink', drinks: 'drink', drinking: 'drink', bottle: 'drink', peg: 'drink', peena: 'drink',
  'take-bottle': 'take-bottle', 'grab-bottle': 'take-bottle', 'pick-bottle': 'take-bottle', 'new-bottle': 'take-bottle', 'next-bottle': 'take-bottle',
  'check-gun': 'check-gun', checkgun: 'check-gun', 'check-bullets': 'check-gun', bullets: 'check-gun', cylinder: 'check-gun',
  'spin-cylinder': 'check-gun', reload: 'check-gun', reloading: 'check-gun', 'count-bullets': 'check-gun',
  'throw-bottle': 'throw-bottle', throw: 'throw-bottle', throws: 'throw-bottle', smash: 'throw-bottle', fenk: 'throw-bottle',
  'blood-hand': 'blood-hand', blood: 'blood-hand', khoon: 'blood-hand',
  cower: 'cower', fear: 'cower', tremble: 'cower', shiver: 'cower', dar: 'cower',
  'fly-away': 'fly-away', flyaway: 'fly-away', flung: 'fly-away', knocked: 'fly-away', launched: 'fly-away', thrown: 'fly-away', udgaya: 'fly-away', hawa: 'fly-away',
  walk: 'walk', walks: 'walk', walking: 'walk', 'walk-over': 'walk', goes: 'walk', chal: 'walk', chalo: 'walk', jao: 'walk',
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
  sceneLine: number | null;
  extraLines: number[];
  sources: number[];
  seconds?: number;
  backdrop?: string;
  places: Record<string, ScenePlace>;
  added: string[];
  removed: string[];
  times: Record<number, { start: number; end: number }>;
}

const newDraft = (headline: string, mood: string | null, sceneLine: number | null): Draft => ({
  headline, mood, lines: [], sceneLine, extraLines: [], sources: [], places: {}, added: [], removed: [], times: {},
});

/** A line's own times in its (brackets): at=1.2-3.4 (seconds on the scene's clock). */
const AT = /(?:^|[,;\s])at\s*=\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*s?/i;
/** Any action by its exact name, for the ones that have no word of their own: do=explain. */
const DO = /(?:^|[,;\s])do\s*=\s*([a-z-]+)/i;
const TARGET = /(?:^|[,;])\s*target\s*=\s*([^,;]+)/i;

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
  const sceneLooks: Record<number, TrailerLook[]> = {};
  let letterbox = false;
  let badge: string | null = null;
  const settings: { -readonly [K in keyof ScriptSettings]: ScriptSettings[K] } = {};
  const aiVoices: Record<string, string> = {};
  const vaultCast: Record<string, string> = {};
  let header = -1;
  const settingsLines: number[] = [];
  const castLines: Record<string, number> = {};
  /** The script line being read. */
  let src = 0;
  /** Tags on a line of their own ([SHAKE], [LOOK]: fire), put at the start of the next line said. */
  let pending: string[] = [];
  const known = (name: string) => cast.find((c) => normaliseName(c.name) === normaliseName(name));
  const current = (): Draft => {
    if (!drafts.length) drafts.push(newDraft('Scene 1', null, null));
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
    const targetMatch = paren ? TARGET.exec(paren[1]) : null;
    const target = targetMatch?.[1].trim();
    const at = paren ? AT.exec(paren[1]) : null;
    const named = paren ? DO.exec(paren[1]) : null;
    const directionText = paren ? paren[1].replace(TARGET, '').replace(AT, ' ').replace(DO, ' ') : '';
    const directions = directionText.split(/[,;]|\s+/).map((w) => w.trim().toLowerCase()).filter(Boolean);
    let text = (paren ? rest.slice(paren[0].length) : rest).trim();
    if (!text) return;
    if (pending.length) {
      text = `${pending.map((t) => `[${t}]`).join(' ')} ${text}`;
      pending = [];
    }
    const emotion = directions.map((d) => EMOTIONS[d]).find(Boolean) ?? null;
    let gesture = directions.map((d) => GESTURE_WORDS[d]).find(Boolean) ?? null;
    if (named) {
      const id = named[1].toLowerCase() as Gesture;
      if ((GESTURES as readonly string[]).includes(id)) gesture = id;
      else warnings.push(`do=${named[1]} isn't an action we have, so it was left out.`);
    }
    if (!parseFx(text).marks.length && !(gesture && STUNT_LABELS[gesture])) {
      const action = directions.map((d) => ACTION_FX[d]).find(Boolean);
      if (action) text = `${text} [${action}]`;
    }
    const isNarrator = normaliseName(speaker) === NARRATOR || /^(sutradhar|सूत्रधार|कथावाचक)$/i.test(speaker.trim());
    if (!isNarrator && !known(speaker)) {
      cast.push({ name: speaker, role: roleFor(speaker), look: '', voice: ROLE_VOICE[roleFor(speaker)] });
      warnings.push(`${speaker} isn't in a [CAST] line, so a cartoon was made for them from their name.`);
    }
    const d = current();
    if (header < 0) header = src;
    d.lines.push({ speaker: isNarrator ? NARRATOR : known(speaker)!.name, text, emotion, gesture, ...(target ? { target } : {}) });
    d.sources.push(src);
    if (at) {
      const start = Number(at[1]);
      const end = Number(at[2]);
      if (end > start) d.times[d.lines.length - 1] = { start, end };
      else warnings.push(`at=${at[1]}-${at[2]} must end after it starts, so it was left out.`);
    }
  };

  for (const [n, raw] of source.replace(/\r\n/g, '\n').split('\n').entries()) {
    src = n;
    const line = raw.trim();
    // A template's recordings and pictures come last; they aren't part of the story.
    if (line === MEDIA_MARKER) break;
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const directive = /^\[([^\]]+)\]\s*:\s*(.*)$/.exec(line);
    if (!directive) {
      // Only tags on the line ([SHAKE] [ZOOM_IN]): they go with the next line said.
      const only = parseFx(line);
      if (!only.text && (only.marks.length || only.looks.length)) {
        pending.push(...[...line.matchAll(/\[([^\]\n]{1,240})\]/g)].map((m) => m[1].trim()));
        continue;
      }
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
      if (header < 0) header = n;
      const role = roleFor(`${parts[1] ?? ''} ${name}`);
      let voice = ROLE_VOICE[role];
      const look: string[] = [];
      for (const p of parts.slice(2)) {
        const g = /^gemini\s*[:=]\s*(.+)$/i.exec(p);
        if (g) { aiVoices[name] = g[1].trim(); continue; }
        const vc = /^vault\s*[:=]\s*(.+)$/i.exec(p);
        if (vc) { vaultCast[name] = vc[1].trim(); continue; }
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
      castLines[normaliseName(name)] = n;
    } else if (k === 'SCENE' || key === 'दृश्य') {
      if (header < 0) header = n;
      const parts = value.split('|').map((p) => p.trim()).filter(Boolean);
      const words: string[] = [];
      let camera: SceneCamera | null = null;
      let sceneMusic: MusicKind | 'none' | null = null;
      let seconds: number | undefined;
      let backdrop: string | undefined;
      for (const p of parts) {
        const len = /^(?:length|seconds|duration)\s*[:=]\s*(\d+(?:\.\d+)?)\s*s?$/i.exec(p);
        if (len) { seconds = Number(len[1]); continue; }
        const bd = /^backdrop\s*[:=]\s*(.+)$/i.exec(p);
        if (bd) { const b = bd[1].trim(); backdrop = /^auto$/i.test(b) ? '' : b; continue; }
        const lk = /^looks?\s*[:=]\s*(.+)$/i.exec(p);
        if (lk) {
          for (const w of lk[1].split(/[,+/\s]+/).filter(Boolean)) {
            const look = lookFromTag(w);
            if (look && look !== 'card') (sceneLooks[drafts.length + 1] ??= []).push(look);
            else warnings.push(`look=${w} isn't a scene look we have, so it was left out.`);
          }
          continue;
        }
        const m = /^music\s*[:=]\s*(.+)$/i.exec(p);
        if (m) {
          sceneMusic = musicFromWord(m[1]);
          if (!sceneMusic) warnings.push(`music=${m[1].trim()} isn't music we have, so it was left out.`);
          continue;
        }
        const c = /^camera\s*[:=]\s*(.+)$/i.exec(p);
        if (!c) { words.push(p); continue; }
        const v = c[1].trim().toLowerCase();
        camera = /chase|track|action|drive|follow/.test(v) ? 'chase'
          : /low|front|hero|bumper|uphill/.test(v) ? 'low'
          : /top|bird|overhead/.test(v) ? 'top'
          : /crane|high|aerial|drone/.test(v) ? 'crane'
          : /whip|snap|sharp|quick/.test(v) ? 'whip'
          : /360|turn|round|pan/.test(v) ? 'turn'
          : /push|zoom/.test(v) ? 'push'
          : /still|static|fixed/.test(v) ? 'still'
          : 'auto';
      }
      drafts.push(newDraft(words[0] || `Scene ${drafts.length + 1}`, words.slice(1).join(', ') || null, n));
      if (seconds) drafts[drafts.length - 1].seconds = seconds;
      if (backdrop !== undefined) drafts[drafts.length - 1].backdrop = backdrop;
      if (camera) cameras[drafts.length] = camera;
      if (sceneMusic) music[drafts.length] = sceneMusic;
    } else if (k === 'PLACE' || k === 'POSITION') {
      const [name, ...parts] = value.split('|').map((p) => p.trim()).filter(Boolean);
      if (!name) continue;
      if (!known(name)) warnings.push(`[PLACE]: ${name} isn't in a [CAST] line, so it may not be on stage.`);
      const d = current();
      d.places[normaliseName(name)] = readPlace(parts, (w) => warnings.push(w));
      d.extraLines.push(n);
    } else if (k === 'ON STAGE' || k === 'ON_STAGE' || k === 'ADD') {
      const d = current();
      for (const name of value.split(/[,|]/).map((x) => x.trim()).filter(Boolean)) {
        const who = known(name)?.name ?? name;
        if (!known(name)) warnings.push(`[ON STAGE]: ${name} isn't in a [CAST] line.`);
        if (!d.added.some((a) => normaliseName(a) === normaliseName(who))) d.added.push(who);
      }
      d.extraLines.push(n);
    } else if (k === 'OFF STAGE' || k === 'OFF_STAGE' || k === 'REMOVE') {
      const d = current();
      for (const name of value.split(/[,|]/).map((x) => x.trim()).filter(Boolean)) {
        const key2 = normaliseName(name);
        if (!d.removed.includes(key2)) d.removed.push(key2);
      }
      d.extraLines.push(n);
    } else if (k === 'SETTINGS' || k === 'SETTING') {
      settingsLines.push(n);
      for (const p of value.split('|').map((x) => x.trim()).filter(Boolean)) {
        const kv = /^([a-z_ ]+?)\s*[:=]\s*(.+)$/i.exec(p);
        const name = kv?.[1].trim().toLowerCase().replace(/\s+/g, '_') ?? '';
        const v = kv?.[2].trim() ?? '';
        const flag = yes(v);
        if (['captions', 'subtitles'].includes(name) && flag !== null) settings.captions = flag;
        else if (['popups', 'pop_ups', 'words'].includes(name) && flag !== null) settings.popups = flag;
        else if (['sounds', 'sound_effects', 'sfx'].includes(name) && flag !== null) settings.sounds = flag;
        else if (name === 'music' && flag !== null) settings.music = flag;
        else if (name === 'music_volume' && num(v) !== null) {
          const vol = num(v)!;
          settings.musicVolume = Math.min(1, Math.max(0, vol > 1 ? vol / 100 : vol));
        } else if (name === 'camera_moves' && flag !== null) settings.cameraMoves = flag;
        else if (['action_boost', 'action_beats', 'actions'].includes(name) && flag !== null) settings.actionBoost = flag;
        else if (name === 'backdrop' && /^(auto|picture|vault|studio)$/i.test(v)) settings.backdrop = v.toLowerCase() as ScriptSettings['backdrop'];
        else warnings.push(`[SETTINGS] "${p}" isn't a setting we have, so it was left out.`);
      }
    } else if (k === 'MEDIA') {
      // A recording or picture carried by a downloaded template; the page stores it, the story ignores it.
    } else if (k === 'NARRATOR' || key === 'सूत्रधार') {
      say(NARRATOR, value);
    } else if (k === 'TRAILER' || k === 'SPOOF') {
      letterbox = !/^(off|no|none|false|0)$/i.test(value);
    } else if (k === 'HEADER' || k === 'BADGE' || key === 'हेडर') {
      // The server's renderer reads this line (SceneDirectives.ReadHeader); here it must not become a character called
      // HEADER who says it. The first one wins, as there.
      if (badge === null) badge = readBadge(value);
    } else if (k === 'CARD' || k === 'TITLE CARD' || k === 'TITLE_CARD') {
      // A trailer title card: slammed on black while the narrator's trailer voice says it.
      const paren = /^\s*\(([^)]*)\)\s*/.exec(value);
      const body = paren ? value.slice(paren[0].length) : value;
      const words = body.replace(/[[\]]/g, ' ').replace(/\s{2,}/g, ' ').trim();
      if (words) say(NARRATOR, `${paren ? `(${paren[1]}) ` : ''}[card: ${words}] ${words}`);
    } else if (k === 'LOOK' || k === 'VFX' || k === 'CAMERA FX') {
      for (const w of value.split(/[,+|]+/).map((x) => x.trim()).filter(Boolean)) {
        if (lookFromTag(w.split(':')[0])) pending.push(w);
        else warnings.push(`[${key}]: ${w} isn't a look we have, so it was left out.`);
      }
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

  if (pending.length) {
    const tags = pending.map((t) => `[${t}]`).join(' ');
    pending = [];
    tagLast(tags.slice(1, -1), tags);
  }
  const spoken = drafts.filter((d) => d.lines.length);
  for (const d of spoken) {
    for (const l of d.lines) {
      if (l.target && stageSide(l.target) === null && (!known(l.target) || normaliseName(l.target) === normaliseName(l.speaker))) {
        warnings.push(`${l.speaker}'s partner "${l.target}" must be another cast member; an on-stage partner will be chosen automatically.`);
      }
    }
  }
  if (drafts.length > spoken.length) warnings.push(`${drafts.length - spoken.length} scene(s) had no lines and were left out.`);
  const keptCameras: Record<number, SceneCamera> = {};
  const keptMusic: Record<number, MusicKind | 'none'> = {};
  const keptLooks: Record<number, TrailerLook[]> = {};
  const scenes: StoryScene[] = spoken.map((d, i) => {
    const number = i + 1;
    const cam = cameras[drafts.indexOf(d) + 1];
    if (cam) keptCameras[number] = cam;
    const tune = music[drafts.indexOf(d) + 1];
    if (tune) keptMusic[number] = tune;
    const look = sceneLooks[drafts.indexOf(d) + 1];
    if (look?.length) keptLooks[number] = [...new Set(look)];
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
  const edits: Record<number, SceneEdit> = {};
  spoken.forEach((d, i) => {
    const e: { -readonly [K in keyof SceneEdit]: SceneEdit[K] } = {};
    if (d.seconds) e.seconds = d.seconds;
    if (d.backdrop !== undefined) e.backdrop = d.backdrop || null;
    if (Object.keys(d.places).length) e.places = d.places;
    if (d.added.length) e.added = d.added;
    if (d.removed.length) e.removed = d.removed;
    if (Object.keys(d.times).length) e.times = d.times;
    if (Object.keys(e).length) edits[i + 1] = e;
  });
  const map: ScriptSourceMap = {
    header: header < 0 ? source.replace(/\r\n/g, '\n').split('\n').length : header,
    settingsLines, castLines,
    scenes: spoken.map((d, i) => ({
      number: i + 1, headline: d.headline, sceneLine: d.sceneLine, firstLine: d.sources[0],
      extraLines: d.extraLines, lineSources: d.sources,
    })),
  };
  return {
    title: title || 'Untitled comedy', style, format, cast, scenes, cameras: keptCameras, music: keptMusic, musicDefault, warnings, looks: keptLooks, letterbox, badge,
    edits, settings, aiVoices, vaultCast, map,
  };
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
 * A movie-trailer spoof in the Cartoon Smash style: title cards slammed on black, punch-in close-ups,
 * screen shakes, speed lines, fire, flying money and a sepia flashback, all from the script.
 */
export const SAMPLE_TRAILER = `# A movie-TRAILER SPOOF for the live 2D movie. Lines starting with # are notes and are skipped.
[TITLE]: पप्पू 2 — द चाय रूल (Trailer Spoof)
[STYLE]: 3D
[FORMAT]: Wide
# [TRAILER]: on puts black cinema bars on every scene.
[TRAILER]: on
[MUSIC]: tense

[CAST]: पप्पू भैया | youth | orange hoodie, cocky smirk, beard | voice=man
[CAST]: बबलू यार | child | teal jacket, backwards cap | voice=child
[CAST]: टपरी भैया | elder | white apron, towel on shoulder, moustache | voice=elder
[CAST]: सुशीला आंटी | woman | red saree, scolding finger | voice=woman

# [CARD]: the narrator's trailer voice says it while it is slammed on black.
[SCENE]: street / chai tapri | night | epic | camera=push | music=tense
[CARD]: एक ऐसी दुनिया में... जहाँ चाय उधार नहीं मिलती
[टपरी भैया]: (angry, no) [zoom_in] पिछला हिसाब चुकाओ, फिर चाय मिलेगी! [sting]
[CARD]: एक आदमी... झुकेगा नहीं
[SHAKE] [DUST]
[पप्पू भैया]: (proud, hips) [zoom_in] पप्पू नाम सुनके चाय समझे क्या? तूफ़ान है मैं! [fire]

[SCENE]: street / chai tapri | day | flashback | look=flashback
[NARRATOR]: बीस साल पहले...
[बबलू यार]: (laughing, points) भैया, आप तो बचपन से ही उधारी किंग थे! [laugh]

[SCENE]: street | day | chase | camera=auto | music=chase | look=speed_lines
[सुशीला आंटी]: (angry, run) रुक पप्पू! मेरे दूध के पैसे दे! [whoosh] [shake]
[पप्पू भैया]: (scared, motorcycle) भागो बबलू! आंटी फुल स्पीड में है! [dust]
[बबलू यार]: (excited, points) भैया, पैसे उड़ रहे हैं! [money] [flash]

[SCENE]: street / chai tapri | night | finale | camera=push | music=tense
[CARD]: इस दिवाली... उधारी का अंत
[पप्पू भैया]: (angry, pretend-punch, target=टपरी भैया) [zoom_in] चाय तो पीके ही जाऊँगा! [shake] [sparks]
[टपरी भैया]: (surprised, dodge) [zoom_out] अरे! कप तो छोड़ दे! [crash: धड़ाम!]
[CARD]: पप्पू 2 — द चाय रूल... जल्द आ रही है
[MEME]: laugh | उधारी झुकेगी नहीं 😂
`;

/**
 * A long-form gangster spoof laid out like the 10-minute cartoon spoofs: a night campfire, the gang's
 * party table, a car showroom and a jungle clearing with jeeps, a helicopter and money in the air.
 * It uses the action-spoof places (campfire, party, showroom, jungle), night scenes, and the fade,
 * crowd and firelight looks. An original story with original lines.
 */
export const SAMPLE_GANG = `# A long GANGSTER SPOOF for the live 2D movie (an original parody). Lines starting with # are notes.
[TITLE]: लड्डू भाई — द लकड़ी किंग (Gangster Spoof)
[STYLE]: 2D
[FORMAT]: Wide
[TRAILER]: on
[MUSIC]: epic

[CAST]: लड्डू भाई | youth | white shirt, curly hair, thick beard, one shoulder up | voice=man
[CAST]: गोलू | youth | orange shirt, short | voice=man
[CAST]: मंगल सेठ | elder | bald, black t-shirt, moustache | voice=elder
[CAST]: इंस्पेक्टर चक्कू | police | khaki uniform, cap, moustache | voice=man
[CAST]: शोरूम वाले बाबू | boss | pink shirt, tie, bald | voice=man

# Scene 1: night, round the fire. The firelight flickers over everyone.
[SCENE]: jungle campfire | night | villain plans | camera=push | music=tense | look=firelight
[CARD]: जंगल की लकड़ी... और एक आदमी
[मंगल सेठ]: (angry) [fade_in] इस जंगल की हर लकड़ी मेरी है, समझे?
[गोलू]: (scared) सेठ जी... लड्डू भाई ने आधा जंगल ख़रीद लिया! [sting]
[मंगल सेठ]: (angry, no) [zoom_in] क्या?! वो लकड़ी काटता था, अब लकड़ी बेचता है? [rage]
[गोलू]: (awkward, shrug) अब तो लकड़ी उसको सलाम करती है! [cricket] [fade_out]

# Scene 2: the gang's party table, at night.
[SCENE]: party hall | night | gang meeting | camera=auto | music=sneaky
[ON STAGE]: लड्डू भाई
[लड्डू भाई]: (proud, hips) [glow] नाम सुना है? लड्डू... मीठा भी, भारी भी! [crowd]
[गोलू]: (excited, clap) भाई के आते ही पार्टी में लस्सी डबल हो गई! [laugh]
[मंगल सेठ]: (angry, points) ये पार्टी मेरी है, लड्डू! [thud]
[लड्डू भाई]: (calm, shrug) पार्टी आपकी, बिल मेरा। हिसाब बराबर। [rimshot]

# Scene 3: the car showroom.
[SCENE]: car showroom | day | showing off | camera=still | music=comedy
[शोरूम वाले बाबू]: (surprised) सर, ये गाड़ी बहुत महँगी है... [scratch]
[लड्डू भाई]: (proud) [zoom_in] दोनों पैक कर दो। और शोरूम भी! [money]
[गोलू]: (surprised, facepalm) भाई, पार्किंग कहाँ करेंगे? जंगल में? [laugh]
[शोरूम वाले बाबू]: (happy, clap) सर आप पहले कस्टमर हो जो मुस्कुरा के पैसे देते हो! [ding]

# Scene 4: the jungle clearing: the police arrive, the helicopter, money in the air.
[SCENE]: jungle clearing | day | finale | camera=auto | music=chase | look=dust
[ON STAGE]: इंस्पेक्टर चक्कू, मंगल सेठ
[इंस्पेक्टर चक्कू]: (angry, jeep) रुक जाओ! जीप भी मेरी, सायरन भी मेरा! [honk]
[लड्डू भाई]: (calm, helicopter) [speed_lines] हम हेलिकॉप्टर से जाते हैं, इंस्पेक्टर साहब। [engine]
[मंगल सेठ]: (shocked) [smoke] अरे! उसके हेलिकॉप्टर से तो पैसे गिर रहे हैं! [money]
[गोलू]: (excited, run) बटोरो! सब बटोरो! [whoosh] [crowd]
[इंस्पेक्टर चक्कू]: (surprised, tumble) [zoom_out] ये केस तो पैसे में उड़ गया! [rimshot]
[CARD]: लड्डू भाई 2 — झुकेगा? बिल्कुल नहीं!
[MEME]: laugh | लकड़ी किंग ज़िंदाबाद 😂
`;

/**
 * A full mass-hero ACTION spoof in the style of the cartoon spoof channels (an original parody,
 * no copied dialogue): hero entry with glow, jeep and truck chase, helicopter, a squash-and-stretch
 * jump, explosion, red rage and wind, on epic dhol music. It also writes the page's settings in the
 * script: [SETTINGS], [PLACE], [ON STAGE]/[OFF STAGE], at= line times, length= and gemini= voices.
 */
export const SAMPLE_PUSHPA_RULE = `# Complete A-to-Z 10-Minute (10:03) 11-Scene Pushpa 2: The Rule 3D Spoof — Exact Video Matching, Sound Effects, Looks & Multi-Character Dialogue
[TITLE]: पुष्पा 2: द रूल — कंप्लीट A-to-Z 3D स्पूफ़
[STYLE]: 3D
[FORMAT]: Wide
[TRAILER]: on
[MUSIC]: epic
[SETTINGS]: captions=on | popups=on | sounds=on | music=on | music_volume=40% | camera_moves=on | backdrop=auto

[CAST]: पुष्पा राज | youth | dark skin, long wavy hair, full beard, white open shirt, brown lungi, gold chain | voice=man | gemini=Fenrir
[CAST]: एसपी शेखावत | police | fair skin, bald, big moustache, black shirt, khaki trousers, pistol | voice=man | gemini=Orus
[CAST]: रिपोर्टर | youth | navy suit, grey trousers, glasses, mic | voice=man | gemini=Puck
[CAST]: कैमरामैन | youth | green jacket, black jeans, cap, stubble, camera | voice=man | gemini=Fenrir
[CAST]: मंगलम श्रीनु | elder | shirtless, dark skin, big moustache, green lungi, gold chain | voice=elder | gemini=Algenib
[CAST]: बुग्गा रेड्डी | youth | blue shirt, black trousers, full beard, gold chain | voice=man | gemini=Charon
[CAST]: जाली रेड्डी | youth | mustard shirt, black trousers, moustache, beard | voice=man | gemini=Puck
[CAST]: भाऊ | tank | white open shirt, white vest, black trousers, full beard, gold chain, black sunglasses | voice=man | gemini=Charon
[CAST]: केशव | child | orange shirt, blue jeans, curly hair | voice=child | gemini=Leda
[CAST]: शोरूम वाला | elder | pink shirt, black trousers, bald, big moustache, gold chain | voice=elder | gemini=Algenib
[CAST]: हेलिकॉप्टर वाला | youth | red shirt, black jeans, curly hair | voice=man | gemini=Puck

# ── Scene 1 · 0:00–1:20 · Channel Intro + Night Hilltop Campfire (Drinking, Bottle Smash, Revolver Spin & Fire, Blood Handprint & Tide Ad)
[SCENE]: campfire | night | the brand | camera=push | music=tense | look=firelight | length=80
[PLACE]: एसपी शेखावत | x=0.28 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.72 | y=0.86 | size=1.08 | face=left
[CARD]: (at=0.0-4.5) 🔥 KESHAV ANIMSTUDIO · 3D SPOOF
[NARRATOR]: (at=0.0-4.5) [intro] [glow] [sparks] ♪
[पुष्पा राज]: (happy, drink, at=4.5-23.5) [fade_in] [gulp: GLUG-GLUG!] ♪
[एसपी शेखावत]: (laughing, wave, at=23.5-30.5) ऐ पुष्पा! चढ़ गई क्या तने? कब से ब्रांड पे ब्रांड गटके जा रह्यो से... [laugh]
[एसपी शेखावत]: (confused, points, at=30.5-35.0) ये तो बता दे, के है थारो ब्रांड?
[पुष्पा राज]: (angry, shoot-gun, at=35.0-38.5) [zoom_in] [flash] [reload: CLICK-CLACK!] ये! [sting]
[एसपी शेखावत]: (scared, cower, at=38.5-45.5) [fear: GASP!] [heartbeat] अरे बंदूक!
[पुष्पा राज]: (angry, shoot-gun, at=45.5-48.5) [shake] [flash] [gunshot: BANG!] [glass: SMASH!]
[एसपी शेखावत]: (scared, cower, at=48.5-52.5) [fear: GASP!]
[पुष्पा राज]: (angry, blood-hand, at=52.5-58.5) [zoom_in] [red_tint] ये... ये खून ही है मेरा ब्रांड! [heartbeat]
[पुष्पा राज]: (proud, beard-swipe, at=58.5-62.5) इसे मेरे सर से कोई जुदा नहीं कर सकता!
[पुष्पा राज]: (shouting, aim-gun, at=62.5-65.5) [shake] कोई नहीं, कोई नहीं, कोई नहीं! [fire]
[एसपी शेखावत]: (scared, facepalm, at=65.5-71.5) [smoke] अरे! पीठ पे लाल हाथ का निशान छाप दिया! [sting]
[NARRATOR]: (excited, at=71.5-79.5) चौंक गए पुष्पा जी? अब ले टाइड, सिर्फ़ दस रुपये में! [ding] [pop] [fade_out]
[MEME]: laugh | खून भी टाइड से साफ़ हो गया 😂

# ── Scene 2 · 1:20–2:22 · Title Card + Night Forest Sandalwood Truck Convoy & Pursuit
[SCENE]: forest road | night | the convoy | camera=top | music=epic | look=night | length=62
[PLACE]: पुष्पा राज | x=0.55 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.25 | y=0.86 | face=right
[CARD]: (at=0.5-8.0) KESHAV ANIMSTUDIO PRESENTS — PUSHPA 2: THE RULE (3D SPOOF)
[पुष्पा राज]: (proud, beard-swipe, at=8.0-17.0) [zoom_in] [glow] [cheer] पुष्पा... पुष्पा! ♪
[पुष्पा राज]: (proud, truck, at=17.0-34.0) [speed_lines] [engine: VROOM!] [honk: PAAM-PAAM!] ♪
[पुष्पा राज]: (excited, run, at=34.0-42.0) [whoosh] [dust] ♪
[एसपी शेखावत]: (angry, drive-truck, at=42.0-46.5) [dashboard] [engine] [siren: WEE-OO!] ♪
[पुष्पा राज]: (excited, jump, at=46.5-58.0) [zoom_in] [whoosh] [boing] ♪
[एसपी शेखावत]: (angry, drive-truck, at=58.0-61.5) [brake: SCREEECH!] [fade_out]

# ── Scene 3 · 2:22–3:18 · Night Police Checkpost — Breaking News 10-Lorry Raid & Sheep Reveal (3 Characters)
[SCENE]: checkpost / naka | night | breaking news | camera=whip | music=tense | look=parked_truck | length=56
[PLACE]: रिपोर्टर | x=0.14 | y=0.86 | face=right
[PLACE]: कैमरामैन | x=0.30 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.48 | y=0.86 | face=left
[रिपोर्टर]: (excited, points, at=0.5-15.0) [news: BREAKING NEWS — एसपी शेखावत ने पुष्पा की 10 चंदन की लॉरी को रंगे हाथों पकड़ा] ब्रेकिंग न्यूज़! एसपी शेखावत ने पुष्पा की दस चंदन की लॉरी को रंगे हाथों पकड़ा! चलिए हम आपको ये पूरी घटना लाइव दिखाते हैं, आप देखते रहिए हम दिखाते रहेंगे! [flash]
[एसपी शेखावत]: (proud, hips, at=15.0-18.8) [zoom_in] जी हाँ, मैं हूँ खलनायक! [laugh] [siren]
[एसपी शेखावत]: (surprised, walk, target=right, at=18.8-29.0) ये क्या?! [truck_open] [crash] [smoke] ट्रक से काला धुआँ कैसे निकल रहा है?! [whoosh] [sting]
[रिपोर्टर]: (confused, points, at=29.0-39.0) अरे ये क्या! ये तो लाल चंदन नहीं, कुछ काला-काला निकल रहा है यहाँ से! लगता है काला चंदन है... काला चंदन! [scratch]
[कैमरामैन]: (laughing, clap, at=39.0-46.5) अरे क्या हो गया सर जी? धन्य हो गया मैं! [laugh] [rimshot]
[एसपी शेखावत]: (angry, jump, at=46.5-55.5) [zoom_in] [red_tint] आआआआ! ट्रक में तो भेड़ें भरी हैं! [rage] [shake] [fade_out]
[MEME]: awkward | लाल चंदन की जगह बकरी निकल गई 🐐

# ── Scene 4 · 3:18–3:50 · Day Market Street — Eagle Dive, Red Car & Mass Hero Entry
[SCENE]: street / chai tapri | day | hero entry | camera=push | music=epic | look=wind | length=32
[PLACE]: मंगलम श्रीनु | x=0.22 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.54 | y=0.86 | size=1.14 | face=front
[PLACE]: बुग्गा रेड्डी | x=0.82 | y=0.86 | face=left
[NARRATOR]: (at=0.0-6.5) [fade_in] [whoosh] [engine] ♪
[पुष्पा राज]: (proud, walk, target=left, at=0.5-6.5) ♪
[पुष्पा राज]: (proud, beard-swipe, at=6.5-26.0) [zoom_in] [glow] [crowd] [cheer] पुष्पा... पुष्पा! ♪
[बुग्गा रेड्डी]: (scared, cower, at=19.0-25.5) ♪
[मंगलम श्रीनु]: (angry, no, at=26.0-31.5) [rage] ♪

# ── Scene 5 · 3:50–5:30 · Night Party Hall — Villains' Bar Meeting, B&W Flashbacks & "Galti Se Mistake" (4 Characters)
[SCENE]: party hall | night | gang meeting | camera=whip | music=sneaky | length=100
[PLACE]: मंगलम श्रीनु | x=0.18 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.42 | y=0.86 | face=right
[PLACE]: बुग्गा रेड्डी | x=0.66 | y=0.86 | face=left
[PLACE]: जाली रेड्डी | x=0.86 | y=0.86 | face=left
[मंगलम श्रीनु]: (sad, drink, at=0.0-14.0) [gulp] एक ही तो था मेरा साला... [bw_flashback] [sad]
[मंगलम श्रीनु]: (sad, facepalm, at=14.0-23.0) सिर्फ़ साला नहीं था, वो मेरा घरवाला था! [bw_flashback] [sting]
[मंगलम श्रीनु]: (angry, throw-bottle, at=23.0-31.5) और उसको ही पुष्पा ने उड़ा डाला! [bw_flashback] [glass: SMASH!] [gunshot: BANG!]
[मंगलम श्रीनु]: (sad, shrug, at=31.5-38.0) सदमे में आके मेरी खुद की बीवी ने मेरा ही काट डाला...
[एसपी शेखावत]: (confused, points, at=38.0-45.5) वालेकुम है? गला, गला, गला बोल रे बाबू, गला गला! हाँ, गलत! [rimshot]
[बुग्गा रेड्डी]: (angry, points, at=45.5-56.0) [zoom_in] तेरी साली को मारा! सरेआम मेरे इंजन को फोड़ा! अब मैं तेरा इंजन फोड़ दूँगा! [bw_flashback] [crash: POW!] [shake]
[बुग्गा रेड्डी]: (angry, hips, at=56.0-69.5) और सिखा हुआ सर को तो कहीं का नहीं... झुकेगा नहीं, यही बोलता है ना साला! [rage]
[जाली रेड्डी]: (laughing, shrug, at=69.5-78.0) भाऊ, थोड़ा गलती से मिस्टेक हो गया है! [scratch] [laugh]
[जाली रेड्डी]: (happy, points, at=78.0-89.0) गलती से मिस्टेक क्या है कि वो "साला" "झुकेगा नहीं" के बाद आता है! आपने पूरा आख़िरी में लगा दिया, ये तो मिस्टेक हो गया ना! [rimshot]
[बुग्गा रेड्डी]: (angry, aim-gun, at=89.0-99.5) [zoom_in] [red_tint] [reload] अब हम उसे दिखाएंगे कि झुकते कैसे हैं! [fire] [shake] [fade_out]
[MEME]: bruh | साला पहले बोल दिया, गलती से मिस्टेक हो गई 😂

# ── Scene 6 · 5:30–6:10 · Day Luxury Car Showroom — Orange Lamborghini (3 Characters)
[SCENE]: car showroom | day | showing off | camera=push | music=comedy | length=40
[PLACE]: पुष्पा राज | x=0.38 | y=0.86 | size=1.08 | face=right
[PLACE]: केशव | x=0.16 | y=0.88 | face=right
[PLACE]: शोरूम वाला | x=0.76 | y=0.86 | face=left
[पुष्पा राज]: (proud, beard-swipe, at=0.0-4.5) [zoom_in] मैं झुकेगा नहीं साला!
[पुष्पा राज]: (happy, walk, target=right, at=4.5-10.5) माल तो मस्त है! चल उठा ले इसको, चल चल चल! [ding]
[शोरूम वाला]: (worried, no, at=10.5-15.5) अरे सर, ख़रीद तो सकते हैं पर चला नहीं पाएंगे!
[पुष्पा राज]: (angry, points, at=15.5-17.5) क्यों बे?
[शोरूम वाला]: (worried, shrug, at=17.5-27.5) अरे सर, इसको चलाने के लिए झुकना पड़ेगा, पर आप तो झुकने वाले नहीं दिखते! [cricket]
[पुष्पा राज]: (proud, beard-swipe, at=27.5-32.0) ना धिन-धिन-ना! पर मैं तो इसको बिना झुके ही चला सकता है! [ding]
[शोरूम वाला]: (surprised, shrug, at=32.0-34.5) कैसे सर?
[केशव]: (excited, run, at=34.5-38.0) हमको भी थोड़ा बता दो ना!
[पुष्पा राज]: (angry, pretend-punch, target=केशव, at=38.0-39.8) चल हट, हट! [whoosh]

# ── Scene 7 · 6:10–6:52 · Day Forest Highway Chase (Orange Lamborghini vs White Thar Jeeps)
[SCENE]: forest road | day | the chase | camera=chase | music=chase | look=speed_lines | length=42
[PLACE]: पुष्पा राज | x=0.62 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.26 | y=0.86 | face=right
[पुष्पा राज]: (proud, drive-car, at=0.0-4.5) [dashboard] [engine: VROOM!] ♪
[पुष्पा राज]: (proud, drive-car, at=4.5-12.5) [dashboard] [zoom_in] वाह! पुष्पराज... हरगिज़ झुकेगा नहीं साला! [honk]
[पुष्पा राज]: (excited, drive-car, at=12.5-25.0) [speed_lines] [engine] [whoosh] ♪
[एसपी शेखावत]: (angry, drive-jeep, at=25.0-41.5) [dust] [siren: WEE-OO!] [brake: SCREEECH!] ♪

# ── Scene 8 · 6:52–8:04 · Day Jungle Clearing — International Red Helicopter & Dollar Rain (5 Characters)
[SCENE]: jungle clearing | day | international | camera=crane | music=epic | look=dust | length=72
[PLACE]: बुग्गा रेड्डी | x=0.16 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.32 | y=0.86 | face=right
[PLACE]: हेलिकॉप्टर वाला | x=0.50 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.66 | y=0.86 | size=1.10 | face=front
[PLACE]: मंगलम श्रीनु | x=0.84 | y=0.86 | face=left
[NARRATOR]: (at=0.0-8.5) [crowd] [cheer] ♪
[पुष्पा राज]: (proud, walk, target=left, at=1.0-8.0) ♪
[पुष्पा राज]: (proud, hips, at=8.5-15.0) [zoom_in] पुष्पा को नेशनल खिलाड़ी समझे क्या?
[पुष्पा राज]: (proud, beard-swipe, at=15.0-25.0) [glow] इंटरनेशनल है! [shake] [cheer]
[हेलिकॉप्टर वाला]: (excited, helicopter, at=25.0-35.0) [money] [cash: KA-CHING!] अबे ग़रीबों, यस ये लो, ये लो इंटरनेशनल पैसा! डॉलर से खेलो, डॉलर डॉलर! [confetti] [engine]
[हेलिकॉप्टर वाला]: (happy, helicopter, at=35.0-50.0) [money] [cash] अरे हां-हां, अगर तुम लोग भी मेरी तरह डॉलर से खेलना चाहते हो तो 2D एनिमेशन सीख लो! क्या, कहाँ से? अरे पिछले वीडियो में ही तो बोला था, भूल गए क्या?
[हेलिकॉप्टर वाला]: (excited, helicopter, at=50.0-64.0) [money] [cash] तो दुबारा बोल लेता हूँ — अगर तुम लोग भी इस तरह का कार्टून वीडियो कैसे बनता है ये सीखना चाहते हो, तो डिस्क्रिप्शन पे दिए गए लिंक पे जाके तुरंत रजिस्टर कर लो! उसमें क्या है कि हम आपको डायरेक्ट सिखाएंगे!
[हेलिकॉप्टर वाला]: (happy, helicopter, at=64.0-71.5) [money] [cash] अरे मैं भूल ही गया! अरे पुष्पा बाबू का डॉलर... अरे डॉलर ले लो ले लो, चलो डॉलर ले लो! [laugh]

# ── Scene 9 · 8:04–8:41 · Climax Jungle Clearing — Bandook Fire, "Pichkari? Mombatti? WILDFIRE!" & Fight (4 Characters)
[SCENE]: jungle clearing | day | not a flower | camera=low | music=epic | length=37
[PLACE]: बुग्गा रेड्डी | x=0.16 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.34 | y=0.86 | face=right
[PLACE]: मंगलम श्रीनु | x=0.52 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.78 | y=0.86 | size=1.12 | face=left
[पुष्पा राज]: (proud, beard-swipe, at=0.0-10.5) [zoom_in] पुष्पा नाम सुनके फ्लावर समझे क्या?
[एसपी शेखावत]: (angry, shoot-gun, at=10.5-15.0) [flash] [gunshot: BANG!] के... फायर है तू?
[पुष्पा राज]: (laughing, shrug, at=15.0-18.0) पिचकारी! [pop: POP!]
[मंगलम श्रीनु]: (confused, shrug, at=18.0-20.5) क्या, मोमबत्ती? [cricket]
[पुष्पा राज]: (angry, blood-hand, at=20.5-24.0) [zoom_in] [fire] वाइल्ड फायर! [explosion: WILDFIRE!] [shake]
[पुष्पा राज]: (angry, pretend-punch, target=एसपी शेखावत, at=24.0-36.5) [speed_lines] [crash: धड़ाम!] [whoosh] सब हवा में उड़ गए! [thud]
[एसपी शेखावत]: (scared, fly-away, at=26.0-31.0) ♪
[मंगलम श्रीनु]: (scared, fly-away, at=26.7-32.0) ♪
[बुग्गा रेड्डी]: (scared, fly-away, at=27.4-33.0) ♪

# ── Scene 10 · 8:41–9:42 · Climax Payback — B&W Dog Flashback, Lungi Tug-of-War & Helicopter Saree Rescue (5 Characters)
[SCENE]: jungle clearing | day | the payback | camera=whip | music=tense | length=61
[PLACE]: मंगलम श्रीनु | x=0.16 | y=0.86 | face=right
[PLACE]: एसपी शेखावत | x=0.34 | y=0.86 | face=right
[PLACE]: हेलिकॉप्टर वाला | x=0.50 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.68 | y=0.86 | size=1.10 | face=left
[PLACE]: बुग्गा रेड्डी | x=0.86 | y=0.86 | face=left
[एसपी शेखावत]: (angry, points, at=0.0-11.0) [bw_flashback] तूने मारे को कुतिया के सामने नंगा किया था ना? [sting]
[एसपी शेखावत]: (shouting, points, at=11.0-21.5) [zoom_in] [red_tint] अब मैं थारे को इन सारे कुत्तों के सामने नंगा करूँगा! [rage] [shake]
[मंगलम श्रीनु]: (excited, run, at=21.5-26.5) अबे देख क्या रहा है? खींच, खींच, खींच! [whoosh]
[पुष्पा राज]: (scared, tumble, at=26.5-37.5) नहीं! [scream: AAAH!] [fear: GASP!]
[हेलिकॉप्टर वाला]: (excited, helicopter, at=37.5-47.0) [wind] अरे भाऊ तू फ़िकर मत कर, मैं है इधर! तेरी इज़्ज़त को ऐसे लूटने नहीं देगा जी! [whoosh]
[पुष्पा राज]: (proud, hips, at=47.0-60.5) [flash] [glow] [sparks] मेकअप और साड़ी तैयार! [ding]
[एसपी शेखावत]: (scared, fly-away, at=51.0-57.0) ♪

# ── Scene 11 · 9:42–10:03 · Grand Finale — Saree Swag & Final "Harghiz Jhukega Nahi Saala!"
[SCENE]: jungle clearing | day | finale | camera=low | music=epic | look=wind | length=21
[PLACE]: बुग्गा रेड्डी | x=0.18 | y=0.86 | face=right
[PLACE]: मंगलम श्रीनु | x=0.36 | y=0.86 | face=right
[PLACE]: पुष्पा राज | x=0.62 | y=0.86 | size=1.16 | face=front
[PLACE]: एसपी शेखावत | x=0.84 | y=0.86 | face=left
[पुष्पा राज]: (proud, beard-swipe, at=0.0-11.5) [zoom_in] [glow] [cheer] हरगिज़ झुकेगा नहीं साले!
[पुष्पा राज]: (angry, blood-hand, at=11.5-15.5) [red_tint] मैं नहीं झुकेगा!
[एसपी शेखावत]: (scared, cower, at=11.5-20.0) ♪
[पुष्पा राज]: (shouting, beard-swipe, at=15.5-20.5) [fire] [shake] बोला ना, झुकेगा नहीं! [explosion: THE RULE!] [fade_out]
[MEME]: laugh | साड़ी पहन के भी पुष्पा नहीं झुका 😂`;

/**
 * Complete 4:29 (269s) 6-scene Dragon Glimpse (NTR x Prashanth Neel) 3D comedy spoof, timed beat for beat
 * to the Hindi teaser (https://youtu.be/DZ9lpup4VZ0): night office history briefing, Genesis 7-day tapri
 * montage, jungle devil reveal, campfire revolver monologue, checkpost hero arrival, and night forest chase.
 */
export const SAMPLE_DRAGON_SPOOF = `# Dragon Glimpse (NTR x Prashanth Neel) — Complete 4:29 (269s) 6-Scene 3D Spoof — Exact Video Timing, Action Boost, Sound Effects & Comedy Dialogue
# Timed to https://youtu.be/DZ9lpup4VZ0 (4:29 = 269s): every scene's length= and every line's at= match the original teaser beat for beat.
[TITLE]: ड्रैगन: चटनी का कहर — 3D मूवी स्पूफ़
[STYLE]: 3D
[FORMAT]: Wide
[TRAILER]: on
[MUSIC]: epic
[SETTINGS]: captions=on | popups=on | sounds=on | music=on | music_volume=40% | camera_moves=on | action_boost=on | backdrop=auto

[CAST]: ड्रैगन लूगर | youth | dark skin, long wavy hair, thick beard, black leather jacket, black trousers, pistol | voice=man | gemini=Fenrir
[CAST]: रघुवीर राठौड़ | police | fair skin, grey hair, big moustache, khaki uniform, glasses | voice=elder | gemini=Algenib
[CAST]: जलील साहब | boss | navy suit, grey trousers, beard, glasses | voice=man | gemini=Orus
[CAST]: चटनी बॉस | youth | red shirt, black jeans, thick moustache, gold chain | voice=man | gemini=Charon
[CAST]: समोसा सेठ | elder | yellow shirt, brown trousers, bald, moustache | voice=elder | gemini=Puck

# ── Scene 1 · 0:00–1:12 · Night Office Briefing — The British, 250 Years & The Chai-Samosa Wars
[SCENE]: office | night | the history of chai | camera=push | music=tense | look=night | length=72
[PLACE]: रघुवीर राठौड़ | x=0.30 | y=0.86 | face=right
[PLACE]: जलील साहब | x=0.70 | y=0.86 | face=left
[CARD]: (at=0.0-3.0) 🔥 KESHAV ANIMSTUDIO · DRAGON 3D SPOOF
[NARRATOR]: (at=0.0-3.0) [intro] [glow] [sparks] ♪
[रघुवीर राठौड़]: (calm, think, at=3.0-7.5) [fade_in] सच है... बिल्कुल सच है! [heartbeat]
[रघुवीर राठौड़]: (angry, points, at=7.5-16.5) [zoom_in] अंग्रेज़ भारत आए थे कपास, स्टील और मसालों के लिए... पर ढाई सौ साल यहाँ रुके क्यों?
[रघुवीर राठौड़]: (surprised, hips, at=16.5-21.5) एक पौधे के लिए! [sting: पौधा?!]
[रघुवीर राठौड़]: (excited, points, at=21.5-27.5) वो आए थे चायपत्ती और आलू-समोसे के लिए, जिससे दुनिया का सबसे ख़तरनाक नशा बनता है — कड़क अदरक वाली चाय और लाल चटनी! [rimshot]
[जलील साहब]: (calm, points, at=27.5-37.5) [flash] दुनिया में दो ही इलाके हैं जहाँ सबसे तगड़ा समोसा-चाय उगता है — अफ़ग़ान समोसा गली... और गोल्डन चाय चौराहा!
[रघुवीर राठौड़]: (angry, walk, target=right, at=37.5-44.0) अंग्रेज़ों का इन दोनों नुक्कड़ों पर क़ब्ज़ा था — पचानवे परसेंट उधार चाय का धंधा उनके हाथ में था!
[जलील साहब]: (proud, hips, at=44.0-52.0) 1947 में जब अंग्रेज़ भारत छोड़कर गए, तो अपने पीछे छोड़ गए दुनिया का सबसे मुनाफ़े वाला धंधा... नुक्कड़ कैंटीन! [cash]
[रघुवीर राठौड़]: (angry, points, at=52.0-61.5) [whoosh] तभी ये धंधा दो हिस्सों में बंट गया — अफ़ग़ान समोसा कंपनी... और गोल्डन चाय कंपनी!
[रघुवीर राठौड़]: (shouting, shake-head, at=61.5-67.5) [shake] [explosion] तभी शुरू हुए असली समोसा वॉर्स!
[जलील साहब]: (scared, facepalm, at=67.5-71.5) [red_tint] और तभी पैदा हुए... ये चटोरे विलेन! [sting] [fade_out]

# ── Scene 2 · 1:12–1:54 · Night Chai Tapri — Genesis Chapter 1 Verse 1 (Days 1 to 4)
[SCENE]: street / chai tapri | night | genesis days 1 to 4 | camera=whip | music=epic | look=rain | length=42
[PLACE]: जलील साहब | x=0.20 | y=0.86 | face=right
[PLACE]: चटनी बॉस | x=0.52 | y=0.86 | face=right
[PLACE]: समोसा सेठ | x=0.80 | y=0.86 | face=left
[CARD]: (at=0.5-5.5) 📜 जेनेसिस — अध्याय 1, श्लोक 1
[जलील साहब]: (calm, points, at=5.5-14.5) [glow] [flash] पहले दिन, ऊपर वाले ने उजाला बनाया... और बिजली विभाग ने पाँच मिनट में कट लगा दिया! [cricket]
[जलील साहब]: (laughing, shrug, at=14.5-25.0) दूसरे दिन, आसमान और पानी बनाया... और दूध वाले ने उसमें नब्बे परसेंट पानी मिला दिया! [laugh]
[चटनी बॉस]: (angry, throw-bottle, at=25.0-33.5) तीसरे दिन ज़मीन और आलू-धनिया बना... [glass: SMASH!] पर चटनी में नमक कम पड़ गया!
[समोसा सेठ]: (shouting, aim-gun, at=33.5-41.5) [zoom_in] [sparks] चौथे दिन सूरज, चाँद और तारे बने... ताकि रात दो बजे भी नुक्कड़ पे चाय-समोसा मिल सके! [fade_out]

# ── Scene 3 · 1:54–2:38 · Dark Jungle — Days 5 to 7 & The Devil Was Born (Dragon Reveal!)
[SCENE]: jungle | night | the devil was born | camera=push | music=tense | look=firelight | length=44
[PLACE]: रघुवीर राठौड़ | x=0.22 | y=0.86 | face=right
[PLACE]: जलील साहब | x=0.44 | y=0.86 | face=right
[PLACE]: ड्रैगन लूगर | x=0.76 | y=0.86 | size=1.12 | face=left
[जलील साहब]: (calm, wave, at=0.5-8.0) [fade_in] [wind] पाँचवें दिन, समंदर के जीव और आसमान के पंछी बनाए... [whoosh]
[जलील साहब]: (laughing, clap, at=8.0-16.0) छठे दिन, जानवर और इंसान बनाए... और इंसानों ने तुरंत उधार खाता खोल लिया! [rimshot]
[जलील साहब]: (calm, nod, at=16.0-24.5) और सातवें दिन... ऊपर वाले ने आराम किया! संडे की छुट्टी ले ली! [heartbeat]
[रघुवीर राठौड़]: (scared, cower, at=24.5-30.0) [smoke] और फिर... [heartbeat]
[रघुवीर राठौड़]: (scared, points, at=30.0-36.0) [zoom_in] [red_tint] और फिर... [fear: GASP!]
[ड्रैगन लूगर]: (angry, check-gun, at=36.0-43.5) [gun_check] [fire] [shake] पैदा हुआ असली शैतान... ड्रैगन! [gunshot: BANG!] [cheer] [fade_out]

# ── Scene 4 · 2:38–3:24 · Night Campfire — Luger's Iconic Mass Monologue ("Do Not Stumble Into My Dreams")
[SCENE]: campfire | night | do not enter my dreams | camera=push | music=tense | look=firelight | length=46
[PLACE]: चटनी बॉस | x=0.24 | y=0.86 | face=right
[PLACE]: समोसा सेठ | x=0.44 | y=0.86 | face=right
[PLACE]: ड्रैगन लूगर | x=0.74 | y=0.86 | size=1.12 | face=left
[ड्रैगन लूगर]: (calm, drink, at=0.5-8.0) [fade_in] [gulp: SLURP!] [fire] ♪
[ड्रैगन लूगर]: (angry, check-gun, at=8.0-18.0) [zoom_in] ऊपर वाले ने मुझे सबसे बड़ा तोहफ़ा ये दिया है... कि ट्रिगर दबाने के बाद — और आखिरी समोसा खाने के बाद — मुझे कभी पछतावा नहीं होता! [reload: CLICK-CLACK!]
[चटनी बॉस]: (scared, cower, at=18.0-23.5) [fear: GASP!] अरे भाई, एक समोसा तो मेरे लिए छोड़ देता!
[ड्रैगन लूगर]: (angry, shoot-gun, at=23.5-35.0) [shake] [flash] [gunshot: BANG!] [red_tint] सोते वक़्त सपने में उनकी शक्ल नहीं आती जिनकी प्लेट मैं साफ़ कर चुका हूँ... सिर्फ़ उनकी आती है जिनका समोसा अभी बचा है! [heartbeat]
[ड्रैगन लूगर]: (shouting, aim-gun, at=35.0-45.5) [zoom_in] [fire] भटकते हुए भी मेरे सपनों में मत आ जाना... वरना तुम्हारी चाय भी ठंडी कर दूँगा और लाल चटनी भी चट कर जाऊँगा! [sting] [fade_out]
[MEME]: rage | सपने में भी समोसा नहीं बचेगा 🥟🔥

# ── Scene 5 · 3:24–3:56 · Night Checkpost — "Everyone Is A Villain... A Hero Must Arrive"
[SCENE]: checkpost / naka | night | a hero must arrive | camera=whip | music=tense | look=parked_truck | length=32
[PLACE]: जलील साहब | x=0.28 | y=0.86 | face=right
[PLACE]: रघुवीर राठौड़ | x=0.68 | y=0.86 | face=left
[जलील साहब]: (confused, shrug, at=0.5-10.5) [fade_in] मुझे एक शक है रघुवीर साहब... समझ नहीं आता इस पौधे से ज़्यादा कड़क चाय निकलती है... या ज़्यादा उधार खाने वाले विलेन? [scratch]
[जलील साहब]: (worried, facepalm, at=10.5-15.0) लगता है इस पूरी कहानी में सब के सब विलेन ही हैं!
[रघुवीर राठौड़]: (proud, hips, at=15.0-23.0) [zoom_in] हर कहानी का राइटर जानता है... जब विलेनों का अत्याचार और कैंटीन का उधार हद से बढ़ जाए... तब एक हीरो को आना ही पड़ता है! [glow]
[जलील साहब]: (excited, points, at=23.0-28.5) इस बार वो हीरो का रोल आपको निभाना है सर... आपको ड्रैगन को रोकना होगा! [sting]
[रघुवीर राठौड़]: (laughing, drink, at=28.5-31.5) [gulp] बिलकुल रोकूँगा... बस पहले ये अदरक वाली चाय ख़त्म कर लूँ! [rimshot] [fade_out]

# ── Scene 6 · 3:56–4:29 · Night Forest Road — High-Speed Chase, Dragon Climax & Title Card
[SCENE]: forest road | night | dragon climax | camera=top | music=epic | look=night | length=33
[PLACE]: रघुवीर राठौड़ | x=0.26 | y=0.86 | face=right
[PLACE]: ड्रैगन लूगर | x=0.64 | y=0.86 | size=1.10 | face=right
[ड्रैगन लूगर]: (angry, drive-jeep, at=0.5-8.0) [fade_in] [speed_lines] [engine: VROOM!] [fire] ♪
[रघुवीर राठौड़]: (angry, drive-truck, at=8.0-15.0) [dashboard] [siren: WEE-OO!] [honk: PAAM-PAAM!] रुक जा ड्रैगन! समोसे का बिल कौन देगा?!
[ड्रैगन लूगर]: (proud, jump, at=15.0-21.5) [zoom_in] [explosion] [sparks] [cheer] उधार बंद... आज से ड्रैगन का राज! [gunshot: BANG!]
[CARD]: (at=21.5-28.0) 🐉 DRAGON — चटनी का कहर (3D SPOOF)
[CARD]: (at=28.0-32.5) 📅 रिलीज़: 11 जून 2027 (जब उधार चुकता होगा!) · KESHAV ANIMSTUDIO
[MEME]: laugh | 11 जून 2027 — चाय ठंडी होने से पहले सब्सक्राइब करो! 😂🐉`;

export const SAMPLE_SPOOF = `# A mass-hero ACTION SPOOF for the live 2D movie (an original parody). Lines starting with # are notes.
[TITLE]: पप्पू राज 2 — द समोसा रूल (Action Spoof)
[STYLE]: 3D
[FORMAT]: Wide
[TRAILER]: on
[MUSIC]: epic
# The page's switches, written in the script.
[SETTINGS]: captions=on | popups=on | sounds=on | music=on | music_volume=40% | camera_moves=on | backdrop=auto

[CAST]: पप्पू राज | youth | black shirt, red gamcha, beard, cocky smirk | voice=man | gemini=Fenrir
[CAST]: बबलू | child | yellow t-shirt, backwards cap | voice=child | gemini=Leda
[CAST]: सेठ घोटालाराम | elder | white safari suit, gold chain, moustache | voice=elder | gemini=Algenib
[CAST]: इंस्पेक्टर डंडा | police | khaki uniform, cap, moustache | voice=man | gemini=Orus

# Scene 1: the hero entry. [PLACE] sets where each one stands (x, y 0-1, size, face).
[SCENE]: street / chai tapri | night | hero entry | camera=push | music=epic | look=wind | length=12
[PLACE]: पप्पू राज | x=0.5 | y=0.86 | size=1.15 | face=front
[PLACE]: बबलू | x=0.22 | y=0.88 | size=0.9 | face=right
[CARD]: जब शहर में समोसे महँगे हुए...
[CARD]: तब आया एक आदमी
[बबलू]: (excited, points, at=4.2-6.6) भैया आ गए! हवा भी रुक गई! [wind]
[पप्पू राज]: (proud, hips) [zoom_in] [glow] समोसा नाम सुनके आलू समझे क्या? मसाला है मैं! [shake]

# Scene 2: the villain. Seth is on stage alone with Pappu: Babloo steps off.
[SCENE]: office | night | villain | camera=still | music=tense
[OFF STAGE]: बबलू
[सेठ घोटालाराम]: (angry, no) सारे समोसे मेरे गोदाम में हैं! [sting]
[सेठ घोटालाराम]: (laughing, clap) पूरा शहर अब उधार पे चटनी खाएगा! [money]
[पप्पू राज]: (angry) [zoom_in] [red_tint] गोदाम खोलो सेठ... वरना मैं खोलूँगा! [fire] [shake]

# Scene 3: the chase: jeep, truck, helicopter and a jump.
[SCENE]: street | day | chase | camera=auto | music=chase | look=speed_lines
[ON STAGE]: इंस्पेक्टर डंडा
[इंस्पेक्टर डंडा]: (angry, jeep) रुक जा पप्पू! जीप में सायरन भी है! [honk]
[पप्पू राज]: (excited, truck) ट्रक मेरा, सड़क मेरी, हॉर्न भी मेरा!
[सेठ घोटालाराम]: (scared, helicopter) मैं तो हेलिकॉप्टर से भाग रहा हूँ!
[पप्पू राज]: (proud, jump) [zoom_in] कूदना तो बचपन से आता है! [dust]
[बबलू]: (surprised) भैया उड़ गए... फिर उतर भी गए! [laugh]

# Scene 4: the flashback.
[SCENE]: street / chai tapri | day | flashback | look=flashback | music=sad
[NARRATOR]: बीस साल पहले...
[बबलू]: (laughing, points) भैया तब भी एक समोसे के लिए लाइन तोड़ते थे! [laugh]

# Scene 5: the finale: a pretend fight (nobody is hurt), the explosion and the last card.
[SCENE]: street | night | finale | camera=push | music=epic
[पप्पू राज]: (angry, pretend-punch, target=सेठ घोटालाराम) [zoom_in] ये समोसा... झुकेगा नहीं! [whoosh]
[सेठ घोटालाराम]: (shocked, tumble) मेरा गोदाम! मेरी चटनी! [explosion]
[इंस्पेक्टर डंडा]: (surprised, facepalm) [zoom_out] केस तो मैं भी नहीं लिख पाऊँगा! [rimshot]
[CARD]: पप्पू राज 2 — इस होली, समोसे के दाम घटेंगे
[MEME]: laugh | समोसा रूल ज़िंदाबाद 😂
`;

/**
 * The whole script format, every word it understands and the sample, as one text: download it
 * and give it to any AI tool (ChatGPT, Gemini, Claude…) with your idea, and paste back what it writes.
 */
export type MovieStyle = '2d' | '3d';

/** The script with its [STYLE] line set (replaced where there is one, else put after the [TITLE] line or at the top). */
export function withStyleLine(script: string, style: MovieStyle): string {
  const line = `[STYLE]: ${style === '3d' ? '3D' : '2D'}`;
  const lines = script.split('\n');
  const at = lines.findIndex((l) => /^\s*\[STYLE\]:/i.test(l));
  if (at >= 0) {
    lines[at] = line;
    return lines.join('\n');
  }
  const title = lines.findIndex((l) => /^\s*\[TITLE\]:/i.test(l));
  lines.splice(title + 1, 0, line);
  return lines.join('\n');
}

/** What only one of the styles does, for its template. */
function styleSection(style: MovieStyle): string {
  if (style === '3d') {
    return `THIS IS THE 3D TEMPLATE
  Write [STYLE]: 3D at the top. Everything below works the same as in 2D, drawn in 3D:
  - People are modelled from their [CAST] look: skin, hair (short, long wavy, curly, bald, pigtails) and its
    colour, beard, stubble or moustache, glasses or sunglasses, shirt, open shirt over a vest, kurta, hoodie,
    khaki uniform (police), saree, lungi or trousers, gold chain, cap, tilak. They blink, look at whoever
    talks, lip-sync, and act every (emotion, action) with their whole body.
  - Places are built in 3D with lights and shadows: campfire, forest road, police checkpost, street/market,
    party hall, car showroom, jungle clearing, kitchen, living room, classroom, office, park; "night" in the
    [SCENE] line lights them by moon, lamps and fire.
  - Vehicles are modelled and move: car (convertible), jeep, truck (painted, with its load), helicopter
    (spinning rotors, it lifts off), motorcycle, bicycle. The driver sits in the seat and turns to the camera.
  - The camera frames everyone on stage (and their vehicles) by itself; camera=push moves in slowly,
    camera=turn circles the place, camera=still holds, and [zoom_in] or a [MEME] goes in close on the speaker.
  - Not in 3D: dragging people on the stage, Vault or uploaded background pictures (the 3D place is always
    used), and [PLACE] x/y positions (the order of the cast sets who stands where).
  Use the Character designer on the Live movie page to build each [CAST] line and see it in 3D first.`;
  }
  return `THIS IS THE 2D TEMPLATE
  Write [STYLE]: 2D at the top (or leave it out). Cartoons are drawn flat with thick outlines:
  - Your own pictures can be the background of a scene: backdrop=upload or a Vault backdrop, and
    [SETTINGS] backdrop=picture uses the drawn places.
  - [PLACE] lines set exactly where each character stands, how big, turned and facing, and their arm poses;
    you can also drag them on the stage and press "Write my changes into the script".
  - Creative Vault characters can play a part: [CAST]: Name | role | look | vault=My Vault Character.
  Write [STYLE]: 3D to make the same script in 3D (download the 3D template for its rules).`;
}

export function scriptGuide(style: MovieStyle = '2d'): string {
  const fx = COMEDY_FX.map((f) => `  [${f.id}]  ${f.icon} ${f.label} — pops up "${f.word}"`).join('\n');
  const music = MUSIC_KINDS.map((m) => `  ${m.id}  ${m.icon} ${m.label}`).join('\n');
  const looks = [...new Set(TOON_EXTRAS.map(([, , label]) => label))].join(', ');
  const voices = VOICE_PRESETS.map((v) => v.id).join(', ');
  const kind = style === '3d' ? '3D' : '2D';
  return `AnimStudio comedy script — the template and every rule
${kind} template · =========================================================

HOW TO USE THIS WITH AN AI TOOL
Paste this whole file into ChatGPT, Gemini, Claude or any AI chat, then write:
  "Write a funny ${kind} cartoon script in this exact format about: <your idea>. Language: Hindi (or English)."
Copy what it writes into AnimStudio → Live movie → "Write your own script", then press Make the movie.
Every character is drawn for you, every voice is your own recording, and you can change everything afterwards.

MAKING A SCRIPT FROM ONE OF YOUR OWN VIDEOS
Give an AI tool that can watch videos (Gemini can open a YouTube link) this whole file and write:
  "Watch <your video link>. Write it as a ${kind} script in this exact format, scene by scene, with each
   scene's length= and each line's at= start and end in seconds, so the timing matches the video. Give each
   character a [CAST] line describing how they look (hair, beard, clothes and colours)."
Paste what it writes here (or open the file with "Open a template file") and press Make the movie.

${styleSection(style)}

THE FORMAT (one thing per line; lines starting with # are notes)
  [TITLE]: the name of the cartoon
  [STYLE]: ${kind}            (2D: flat cartoons; 3D: the same movie with modelled 3D people, places and vehicles)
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

LOOK (colours and features are drawn from the words, in 2D and in 3D)
  Colours: red, maroon, orange, saffron, mustard, yellow, green, olive, teal, blue, navy, purple, pink, white,
    cream, grey, black, brown, khaki. The first colour is the shirt, the next what is worn below.
  Skin: fair skin, dark skin (or leave it out). Hair colour: grey hair, brown hair, golden hair…
  Clothes: shirt, open shirt, vest (white vest), kurta, hoodie, khaki uniform, saree, lungi/dhoti, jeans, shirtless
  Features: ${looks}
  Example: [CAST]: Raja | youth | dark skin, long wavy hair, full beard, blue open shirt, white vest, black lungi, gold chain

VOICES (your own recording of each line is turned into this voice, the same every time)
  ${voices}

PLACES (drawn for you when no picture is given)
  kitchen, living room, park, classroom, street / chai tapri, office,
  campfire (night in the woods round a log fire), party hall (string lights, a long table),
  car showroom (glass wall, two sports cars), jungle clearing / village (trees, a dirt patch, parked jeeps),
  checkpost / naka (police booth, street lamps, a striped barrier), forest road / highway (a road through the trees, for convoys and chases)
  Write night (or raat / रात) in the [SCENE] line and the place is drawn at night: dark blue, with a moon and stars outside.

CAMERA
  auto (smart director: sweeps low-front, tracking & crane on moving vehicles; pushes in on emotional dialogue),
  chase (dynamic vehicle/action chase cam with low-to-high angles, road bump shake & motion blur),
  low (dramatic low-angle front hero shot near the road looking up as the road climbs & trees zip past),
  crane (sweeping high crane / drone shot moving down to eye level),
  top (bird's-eye top-down aerial sweep left-to-right over the highway & multi-vehicle convoy),
  whip (sharp whip-pan & snap-zoom between speakers for punchy comedy & action),
  still (locked wide shot), push (slow push in), turn (360° orbit turn)
  Tip: When a character drives a truck, car, jeep or motorcycle on forest road / jungle, a 3-vehicle highway convoy, scrolling asphalt dashes, passing trees & distant hills, rolling hill elevation, tire water-splash spray, and speed motion blur activate automatically! Running characters also kick up dust puffs & speed streaks.

MUSIC
${music}
  none     no music

HOW A LINE IS SAID (in the brackets)
  ${EMOTION_WORDS.join(', ')}

ACTIONS (in the brackets; some also make a sound)
  points, wave, shrug, facepalm, clap, nod, think, hips, no (shake head)
  slap/hit → crash, knock/bonk → thud, idea → ding
  3D CINEMA & SPOOF ACTIONS:
    sit / chair / seated: sits on a 3D wooden camp chair (automatic in campfire & party scenes!)
    drink / bottle / peg: sits & drinks from a 3D green glass liquor bottle ([gulp] GLUG-GLUG!)
    throw-bottle / smash / fenk: hurls the spinning 3D bottle high up & shatters into 12 glass shards ([glass: SMASH!])
    aim-gun / pistol / bandook: aims a 3D silver revolver ([reload: CLICK-CLACK!])
    check-gun / bullets / cylinder / reload: checks the revolver: a close-up of the cylinder spinning and clicking round every bullet (1/6 … 6/6) and locking ([spin: CLICK-CLICK-CLACK!])
    take-bottle / grab-bottle / pick-bottle: reaches for the next bottle and clinks it against the last ([clink: CLINK!])
    shoot-gun / gunshot / goli: fires the 3D revolver with bright muzzle flash, golden bullet tracer, gunsmoke & recoil ([gunshot: BANG!]); partner automatically cowers in fear!
    beard-swipe / pushpa / jhukega: Pushpa's iconic chin-to-jaw beard swipe with tilted swagger
    blood-hand / blood / khoon: dramatically raises crimson-splashed hand with glowing dripping drops ([heartbeat: THUMP-THUMP!]); partner automatically cowers in fear!
    cower / fear / tremble: trembles back in fear with hands up & flying blue cartoon sweat drops ([fear: GASP!])
  3D CHARACTER PROPS (write in [CAST] look column):
    pistol / gun / bandook (always carries 3D silver revolver), mic (handheld news mic), camera (shoulder-mounted TV camera with red REC light),
    gold chain, lungi, open shirt, white vest, sunglasses, tilak, long wavy hair, full beard, bald, moustache, glasses

SECOND-BY-SECOND TIMING RULES (FOR GEMINI / AI SCRIPT WRITERS)
  - Write EVERY scene with length=<seconds> and EVERY line with (emotion, action, at=<start>-<end>) on that scene's clock.
  - Put a [PLACE]: Name | x=0.25 | y=0.86 | face=right line for EVERY character who appears in that scene (supports 2 to 6 characters on stage together).
  - For silent visual/action beats (no spoken dialogue), write ♪ plus the action & effect tags:
    [Pushpa]: (happy, drink, at=4.5-12.0) [gulp: GLUG-GLUG!] ♪
  - Start Scene 1 with a Channel Intro card + fanfare:
    [CARD]: (at=0.0-4.5) 🔥 KESHAV ANIMSTUDIO · 3D SPOOF
    [NARRATOR]: (at=0.0-4.5) [intro] [glow] [sparks] ♪
  - Never invent unknown [tags]: only use SOUND EFFECTS and TRAILER LOOKS listed below.

ACTION BOOST (on by default): EVERY SECOND SHOULD HAVE SOMETHING HAPPENING
  A long action never stays one slow pose. Give a line ONE action for its whole time and the movie cuts it into short
  beats, each with its own sound and camera move (and anything you wrote on the line is kept):
    drink, 6 s or more:   drink → take the next bottle → throw it and smash → drink again … (clink, glug, whoosh, smash)
    shoot-gun, 3 s or more: check the revolver (a close-up of the cylinder counting 1/6 … 6/6) → aim → fire on the muzzle flashes
    aim-gun, 3.8 s or more: check the revolver → aim · throw-bottle, 3.6 s or more: take a bottle → throw it
    a long spoken line (5.6 s or more): the body language changes every few seconds with the mood (angry: fists, points, hips; happy: laughs, claps)
  So for a long scene write the action once with its at=<start>-<end> and let the movie block it, or write each beat
  yourself with its own at= times (take-bottle, check-gun, aim-gun, shoot-gun, throw-bottle …).

VEHICLES & PLAYFUL STUNTS (one action per line, lasting for that line)
  bicycle / cycle / ride-bicycle: seated rider, pedalling, turning wheels, bell
  bike / motorcycle / ride-motorcycle: seated rider, rolling wheels, cartoon engine rev
  car / drive-car: driver in a cartoon car, rolling wheels, engine rev
  jeep / gypsy / drive-jeep: an open jeep with roll bar and spare wheel, engine and brake
  truck / lorry / drive-truck: a "HORN OK PLEASE" truck, PAAM PAAM horn, engine and brake
  helicopter / chopper / fly-helicopter: rises and hovers with spinning rotors, CHOP CHOP CHOP
  jump / leap / kood / hop: a squash-and-stretch jump (crouch, fly up with arms high, land and squash), boing and thud
  pretend-punch / punch, pretend-kick / kick: pretend action; partner dodges, stars, whoosh & boing
  dodge / duck, tumble / fall: duck away or tumble and get back up; no injuries
  run / running / bhaag / chase: a cartoon run cycle (legs jointed at hip, knee and ankle, arms pumping),
    out and back to their place, with a whoosh
  fly-away / flung / knocked / launched: sent flying up into the air, spinning, and back down with a thud
    (give it to whoever is hit: [Villain]: (scared, fly-away) Aaaah!)
  walk / walks / chalo / jao: walks over, stops there for the middle of the line, and walks back to their place
  Send a walk, a run or a vehicle to a side of the stage with target=left or target=right:
    (surprised, walk, target=right). Park a lorry there with look=parked_truck on the [SCENE] line and write
    [truck_open] in the line where it is opened: its doors swing open and the load pours out, and it stays open.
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

TRAILER / SPOOF LOOKS (a movie-trailer spoof like the cartoon spoof channels make)
  [TRAILER]: on          black cinema bars on every scene
  [CARD]: IN A WORLD…    a title card slammed on black, said by the narrator's trailer voice
  [SCENE]: … | look=flashback   a look over the whole scene (flashback, speed_lines, rain, smoke, fire…)
  Put a look tag anywhere in a line: it starts there and lasts to the line's end.
  A line of only tags ([SHAKE] [DUST]) or [LOOK]: shake, dust goes with the next line.
${TRAILER_LOOKS.map((l) => `  [${l.tag}]${' '.repeat(Math.max(1, 14 - l.tag.length))}${l.icon} ${l.label}`).join('\n')}
  The face comes from the line's (emotion): (angry) [zoom_in] [shake] [fire] is the full angry hero shot.
  Example:
  [CARD]: ONE MAN… WILL NOT BOW
  [Pappu]: (angry, hips) [zoom_in] Pappu naam sunke chai samjhe kya? [shake] [fire]
  Action-spoof looks: [explosion] (fireball, smoke ring and a big shake, with a crash), [glow] (hero entry
  light rays), [red_tint] (red rage), [wind] (leaves and papers blow). [MUSIC]: epic is the dhol-and-brass mass-hero beat.
  Long-spoof looks: [fade_in] at the first line of a scene and [fade_out] at its last (the cut through black),
  [night] (moonlight over any picture), [crowd] (cheering silhouettes along the bottom), [firelight]
  (look=firelight on a campfire scene makes the fire's light flicker over everyone).

THE SCRIPT HOLDS EVERYTHING (whatever you change on the page can be written here, and the page reads it back)
  Press "Write my changes into the script" on the page and every change below is written in for you.
  [SETTINGS]: captions=on | popups=on | sounds=on | music=on | music_volume=40% | camera_moves=on | backdrop=auto
      (backdrop: auto, picture, vault, studio; action_boost=off turns the automatic action beats off)
  [CAST]: Name | role | look | voice=man | gemini=Fenrir | vault=My Vault Character
      gemini= the Gemini voice for their lines; vault= the Creative Vault character who plays them (by its name)
  [SCENE]: place | mood | camera=push | music=epic | look=wind | length=12 | backdrop=studio
      length= the scene's seconds; backdrop= auto, picture, studio, upload (your own picture, carried in the template's [MEDIA] lines) or a Vault backdrop id
  [PLACE]: Name | x=0.5 | y=0.86 | depth=0.5 | size=1.2 | turn=30 | face=left | mood=angry | left_arm=0.4/-1.4 | right_arm=0.4/-1.4 | from=1 | to=3
      where they stand in the scene below the [SCENE] (x and y 0-1 across and down the stage), how big, turned, facing,
      their face and arms; from/to the seconds of a held pose
  [ON STAGE]: Name, Name     put someone on stage in this scene who says nothing
  [OFF STAGE]: Name          take someone off this scene's stage
  [Name]: (angry, at=4.2-6.6) …        the line's start and end, in seconds within the scene
  [Name]: (happy, do=fly-helicopter) … an action by its exact id
  A sound effect picked on the page is   written as a [tag] at the line's end.
  Your own recorded voice takes and uploaded backdrop pictures go in the downloaded template too, at its
  end, as [MEDIA]: take | s1-l0 | audio/webm | <base64> and [MEDIA]: backdrop | 2 | image/png | <base64>
  lines. "Open a template file" on the page brings back the script and every recording and picture.

EVERY SECOND IS WRITTEN DOWN
  "Download the timeline (JSON)" lists every second of the movie in "seconds": the clock (0:00, 0:01…),
  the scene and its place, who is speaking and what they say, which sound effects are heard in that second
  and which looks are on, with a one-line "note" to read it by eye. Each line's own at= times are in the
  script, so the template and the timeline say the same thing to the second.

LIP SYNC (automatic, nothing to write)
  The speaker's mouth snaps between drawn shapes for the sounds of the words (Hindi or English):
${MOUTH_SHAPES.map((m) => `  ${m.id}  ${m.label}`).join('\n')}
  The shapes follow the line's letters, timed to when the voice is heard in the recording.
  "Download the timeline (JSON)" gives every line's mouth cues as {start, end, value} on the movie
  clock (the Rhubarb Lip Sync format), with how the cutout characters are jointed, for any other tool.

TIPS FOR A FUNNY CARTOON
  - Short lines: 5 to 12 words each. Comedy is fast.
  - Three or four characters with big, opposite personalities (the angry mummy, the innocent liar, the cheeky kid, the know-all grandpa).
  - Every scene ends on a punchline with an effect ([rimshot], [sting], [laugh]) or a [MEME].
  - Exaggerate: angry is VERY angry ([rage]), shock is a big [sting], silence after a bad joke is [cricket].
  - Two or three scenes, 30 to 90 seconds in all.

THE SAMPLE
${SAMPLE_COMEDY}
THE TRAILER SPOOF SAMPLE
${SAMPLE_TRAILER}
THE ACTION SPOOF SAMPLE (vehicles, jump, explosion, glow, red rage, wind, epic music, and the page's settings written in)
${SAMPLE_SPOOF}
THE GANGSTER SPOOF SAMPLE (campfire at night, party hall, car showroom, jungle clearing, fades, crowd, firelight)
${SAMPLE_GANG}`;
}
