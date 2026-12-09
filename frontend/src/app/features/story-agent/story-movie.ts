/**
 * Story → live 2D movie: turns a Story Agent script (already researched, cited and voiced) into
 * what the cartoon player acts on the canvas, scene by scene, with no server render:
 * - who plays whom: each story character matched to a Creative Vault puppet by name or alias;
 * - who stands on stage in a scene, left to right, and who is talking to whom;
 * - when each line is said inside the scene's narration audio, from its silences;
 * - which picture is behind them, and which devotional sound marks the scene.
 *
 * Nothing here invents story content: every line, speaker and emotion is the script's own.
 * Pure. Tested in story-movie.spec.ts.
 */
import { Gesture, ScriptLine, TimedLine, Timeline } from '../video-cartoon/cartoon-script';

/** The narrator's speaker name in a story script (StoryCastMember.Narrator on the server). */
export const NARRATOR = 'narrator';
/** At most this many characters stand on stage in one scene. */
export const MAX_ON_STAGE = 4;

export interface MovieSceneInput {
  readonly number: number;
  readonly headline: string;
  readonly narration: string;
  readonly english?: string | null;
  readonly mood?: string | null;
  readonly background?: string | null;
  readonly onScreen?: readonly string[] | null;
  readonly lines?: readonly { readonly speaker: string; readonly text: string; readonly emotion?: string | null }[];
  readonly audioSeconds?: number | null;
  readonly estimatedSeconds: number;
}

export interface PuppetCandidate {
  readonly id: string;
  readonly name: string;
  readonly aliases: readonly string[];
}

/** Lower case, accents and punctuation gone, so "Shri Krishna", "shri-krishna" and "Shrī Kṛṣṇa" agree. */
export function normaliseName(s: string): string {
  // Latin accents go (NFKD splits them off); Devanagari vowel signs (also marks) stay part of the word.
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

/** Honorifics that don't tell two characters apart. */
const HONORIFICS = new Set(['shri', 'sri', 'shree', 'bhagwan', 'bhagavan', 'lord', 'maa', 'mata', 'devi', 'dev', 'ji', 'the', 'bhakt', 'devarshi', 'maharishi', 'rishi', 'raja', 'king', 'queen', 'rani']);

function nameWords(s: string): string[] {
  return normaliseName(s).split(' ').filter((w) => w.length > 1 && !HONORIFICS.has(w));
}

/**
 * The Vault puppet that plays a story character: its exact name or alias first, then one whose
 * name or alias shares a telling word ("Hanuman" ↔ "Bhakt Hanuman"). Null when none fits: the
 * character is left off stage (heard, not seen) rather than played by a wrong puppet.
 */
export function matchPuppet(name: string, puppets: readonly PuppetCandidate[]): string | null {
  const key = normaliseName(name);
  if (!key || key === NARRATOR) return null;
  const names = (p: PuppetCandidate) => [p.name, ...p.aliases];
  const exact = puppets.find((p) => names(p).some((n) => normaliseName(n) === key));
  if (exact) return exact.id;
  const words = new Set(nameWords(name));
  if (!words.size) return null;
  let best: { id: string; score: number } | null = null;
  for (const p of puppets) {
    const score = Math.max(0, ...names(p).map((n) => nameWords(n).filter((w) => words.has(w)).length));
    if (score > 0 && (!best || score > best.score)) best = { id: p.id, score };
  }
  if (best) return best.id;
  // A name in another script ("श्रीकृष्ण" for "Shri Krishna"): compared by its consonants, read in
  // Latin letters, so the vowel spellings that differ between the two (Krishna / Krishn) don't matter.
  const story = skeleton(name);
  if (story.length < 3) return null;
  for (const p of puppets) {
    for (const n of names(p)) {
      for (const w of nameWords(n)) {
        const k = skeleton(w);
        if (k.length >= 3 && (story === k || story.includes(k))) return p.id;
      }
    }
  }
  return null;
}

/** Devanagari read in Latin letters, closely enough to compare names. */
const DEVANAGARI: Record<string, string> = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h', 'ळ': 'l', 'क़': 'q', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
  'ं': 'n', 'ँ': 'n', 'ः': 'h', '्': '',
};

/**
 * A name's consonants in Latin letters, the same for "श्रीकृष्ण", "Shri Krishna" and "shrikrishn":
 * vowels are dropped (scripts and spellings disagree on them), sh/s and v/w are one sound each.
 */
export function skeleton(name: string): string {
  const latin = [...name.normalize('NFC')].map((ch) => DEVANAGARI[ch] ?? ch).join('');
  return normaliseName(latin).replace(/\s+/g, '').replace(/sh/g, 's').replace(/w/g, 'v').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
}

/**
 * Who stands on stage, left to right: the characters the scene says are seen, then everyone who
 * speaks in it, in the order they first appear; the narrator never. Only characters with a puppet.
 */
export function sceneStage(scene: MovieSceneInput, hasPuppet: (name: string) => boolean): string[] {
  const out: string[] = [];
  const add = (n: string | null | undefined) => {
    const name = n?.trim();
    if (!name || normaliseName(name) === NARRATOR || !hasPuppet(name)) return;
    if (!out.some((o) => normaliseName(o) === normaliseName(name))) out.push(name);
  };
  for (const n of scene.onScreen ?? []) add(n);
  for (const l of scene.lines ?? []) add(l.speaker);
  return out.slice(0, MAX_ON_STAGE);
}

/** The scene's spoken parts: its lines, or the whole narration said by the narrator. */
export function sceneLines(scene: MovieSceneInput): { speaker: string; text: string; emotion: string }[] {
  const lines = (scene.lines ?? []).filter((l) => l.text.trim());
  if (lines.length) return lines.map((l) => ({ speaker: l.speaker || NARRATOR, text: l.text, emotion: (l.emotion ?? 'neutral').toLowerCase() }));
  return scene.narration.trim() ? [{ speaker: NARRATOR, text: scene.narration, emotion: 'neutral' }] : [];
}

/** A line's gesture from how it is said (the script has emotions, not gestures). */
export function gestureFor(emotion: string): Gesture {
  switch (emotion) {
    case 'angry': case 'shouting': return 'angry';
    case 'laughing': case 'happy': case 'excited': return 'laugh';
    case 'surprised': case 'confused': return 'shrug';
    case 'sad': case 'worried': return 'think';
    case 'proud': return 'hands-on-hips';
    case 'neutral': case 'calm': return 'explain';
    default: return 'explain';
  }
}

/** A quiet stretch in the narration audio, seconds from the scene's start. */
export interface Silence {
  readonly start: number;
  readonly end: number;
}

/**
 * The quiet stretches in a loudness track (one value per `hop` seconds): at least `minSec` long,
 * below a fifth of the track's typical loudness.
 */
export function silencesIn(rms: ArrayLike<number>, hop: number, minSec = 0.16): Silence[] {
  const values = Array.from(rms).filter((v) => v > 0).sort((a, b) => a - b);
  if (!values.length) return [];
  const typical = values[Math.floor(values.length * 0.6)];
  const floor = typical * 0.2;
  const out: Silence[] = [];
  let from = -1;
  for (let i = 0; i <= rms.length; i++) {
    const quiet = i < rms.length && rms[i] < floor;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      if ((i - from) * hop >= minSec) out.push({ start: from * hop, end: i * hop });
      from = -1;
    }
  }
  return out;
}

/**
 * When each line is said, seconds into the scene: shared out by length (letters spoken), then each
 * boundary moved to the middle of the nearest silence within reach, so a speaker's mouth stops
 * when their part of the narration does. Without silences the shares stand.
 */
export function lineTimes(texts: readonly string[], seconds: number, silences: readonly Silence[] = []): { start: number; end: number }[] {
  if (!texts.length || seconds <= 0) return [];
  const weights = texts.map((t) => Math.max(1, [...t.replace(/\s+/g, '')].length));
  const total = weights.reduce((a, b) => a + b, 0);
  const bounds: number[] = [0];
  let acc = 0;
  for (let i = 0; i < weights.length - 1; i++) {
    acc += weights[i];
    const guess = (acc / total) * seconds;
    const reach = Math.max(0.4, Math.min(1.2, (weights[i] / total) * seconds * 0.4));
    let best = guess;
    let bestDist = reach;
    for (const s of silences) {
      const mid = (s.start + s.end) / 2;
      const d = Math.abs(mid - guess);
      if (d < bestDist && mid > bounds[bounds.length - 1] + 0.2 && mid < seconds - 0.2) {
        best = mid;
        bestDist = d;
      }
    }
    bounds.push(Math.max(bounds[bounds.length - 1], best));
  }
  bounds.push(seconds);
  return texts.map((_, i) => ({ start: bounds[i], end: bounds[i + 1] }));
}

export interface MovieScene {
  readonly number: number;
  readonly headline: string;
  /** Where the scene starts in the movie, seconds. */
  readonly start: number;
  readonly duration: number;
  /** Characters on stage, left to right; their stage ids are their indexes + 1. */
  readonly stage: readonly string[];
  /** The scene's lines on its own clock (0 = scene start). Speaker 0 is someone not on stage (the narrator). */
  readonly timeline: Timeline;
  /** The sound cue at the scene's start, when the scene calls for one. */
  readonly sfx: DevotionalSfx | null;
}

/**
 * The movie: every scene in order with its stage and timed lines. `seconds(scene)` is its length
 * (its narration audio's, else the estimate); `silences(scene)` the quiet stretches in its audio.
 */
export function planMovie(
  scenes: readonly MovieSceneInput[],
  hasPuppet: (name: string) => boolean,
  seconds: (scene: MovieSceneInput) => number,
  silences: (scene: MovieSceneInput) => readonly Silence[] = () => [],
  devotional = false,
): MovieScene[] {
  const out: MovieScene[] = [];
  let start = 0;
  let lastSfx: DevotionalSfx | null = null;
  for (const scene of scenes) {
    const duration = Math.max(1, seconds(scene));
    const stage = sceneStage(scene, hasPuppet);
    const idOf = (name: string) => {
      const i = stage.findIndex((s) => normaliseName(s) === normaliseName(name));
      return i < 0 ? 0 : i + 1;
    };
    const lines = sceneLines(scene);
    const times = lineTimes(lines.map((l) => l.text), duration, silences(scene));
    let lastOther: number | null = null;
    const timed: TimedLine[] = lines.map((l, i) => {
      const speaker = idOf(l.speaker);
      // Said to the last other character who spoke, else to the nearest one on stage.
      const to = speaker && lastOther !== null && lastOther !== speaker ? lastOther : null;
      if (speaker) lastOther = speaker;
      const line: ScriptLine = {
        id: `s${scene.number}-l${i}`, speaker, to, text: l.text, emotion: l.emotion, gesture: gestureFor(l.emotion),
        start: times[i].start, end: times[i].end,
      };
      return { line, start: times[i].start, end: times[i].end };
    });
    const sfx = devotional ? devotionalSfxFor(scene) : null;
    out.push({
      number: scene.number, headline: scene.headline, start, duration, stage,
      timeline: { duration, lines: timed, breaks: [] },
      // The same sound in two scenes running is dropped: a bell on every scene of a temple story is noise.
      sfx: sfx && sfx !== lastSfx ? sfx : null,
    });
    lastSfx = sfx;
    start += duration;
  }
  return out;
}

/** The scene playing at movie time t, and t on its own clock. */
export function sceneAt(movie: readonly MovieScene[], t: number): { scene: MovieScene; local: number; index: number } | null {
  if (!movie.length) return null;
  let index = movie.findIndex((s) => t >= s.start && t < s.start + s.duration);
  if (index < 0) index = t < 0 ? 0 : movie.length - 1;
  const scene = movie[index];
  return { scene, local: Math.min(scene.duration, Math.max(0, t - scene.start)), index };
}

export function movieLength(movie: readonly MovieScene[]): number {
  const last = movie[movie.length - 1];
  return last ? last.start + last.duration : 0;
}

/** How dark the frame is at a scene cut (a short dip through black), 0-1. */
export function cutDip(movie: readonly MovieScene[], t: number, half = 0.3): number {
  let k = 0;
  for (let i = 1; i < movie.length; i++) {
    const d = Math.abs(t - movie[i].start);
    if (d < half) k = Math.max(k, 1 - d / half);
  }
  return k;
}

/** The devotional sound library's cues (the Effects library's devotional pack). */
export type DevotionalSfx = 'damaru' | 'shankh' | 'bell' | 'om' | 'aarti';

const SFX_WORDS: readonly [DevotionalSfx, RegExp][] = [
  ['damaru', /\b(shiva?|shiv|mahadev|shankar|bholenath|rudra|kailash|tandav|damaru|neelkanth)\b|शिव|महादेव|डमरू|कैलाश/iu],
  ['shankh', /\b(shankh|conch|kurukshetra|battle|war|yuddh|panchajanya|invocation)\b|शंख|युद्ध|कुरुक्षेत्र/iu],
  ['aarti', /\b(aarti|arti|bhajan|kirtan|festival|celebrat\w*|utsav|diwali|holi|navratri|janmashtami)\b|आरती|भजन|कीर्तन|उत्सव/iu],
  ['bell', /\b(temple|mandir|puja|pooja|worship|prayer|prarthana|ghanti|bell)\b|मंदिर|पूजा|प्रार्थना|घंटी/iu],
  ['om', /\b(om|meditat\w*|dhyan|tapasya|penance|yoga|sage|rishi|ashram|peace|shanti)\b|ॐ|ध्यान|तपस्या|शांति/iu],
];

/** The sound a devotional scene opens with, from what the scene itself says; null when nothing calls for one. */
export function devotionalSfxFor(scene: MovieSceneInput): DevotionalSfx | null {
  const text = [scene.headline, scene.english ?? '', scene.background ?? '', scene.mood ?? '', scene.narration].join(' ');
  for (const [cue, re] of SFX_WORDS) if (re.test(text)) return cue;
  return null;
}

/** The Effects library's tag for each cue (the devotional pack's tags). */
export const SFX_TAG: Record<DevotionalSfx, string> = { damaru: 'damaru', shankh: 'shankh', bell: 'bell', om: 'om', aarti: 'kirtan' };

export interface BackdropCandidate {
  readonly assetId: string;
  readonly name: string;
  readonly settingTag: string | null;
}

/** The Vault background whose name or setting shares the most words with where the scene happens; null when none does. */
export function matchBackdrop<T extends BackdropCandidate>(place: string | null | undefined, backgrounds: readonly T[]): T | null {
  const words = new Set(nameWords(place ?? '').filter((w) => w.length > 2));
  if (!words.size) return null;
  let best: { bg: T; score: number } | null = null;
  for (const bg of backgrounds) {
    const own = new Set([...nameWords(bg.name), ...nameWords((bg.settingTag ?? '').replace(/([a-z])([A-Z])/g, '$1 $2'))]);
    const score = [...words].filter((w) => own.has(w)).length;
    if (score > 0 && (!best || score > best.score)) best = { bg, score };
  }
  return best?.bg ?? null;
}
