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
import { omitKeys } from '../../shared/omit-keys';
import { GESTURES, Gesture, ScriptLine, TimedLine, Timeline } from '../video-cartoon/cartoon-script';
import { ArmPose } from '../video-cartoon/cartoon-act';
import { COMEDY_FX, ComedyFx, FxCue, parseFx } from '../video-cartoon/comedy-fx';
import { MusicKind } from '../video-cartoon/comedy-music';
import { ToonMood } from '../video-cartoon/cartoon-toon';
import { stuntSounds } from '../video-cartoon/cartoon-stunts';
import { LookCue, lookCue, lookInfo } from '../video-cartoon/trailer-fx';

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
  readonly lines?: readonly { readonly speaker: string; readonly text: string; readonly emotion?: string | null; readonly gesture?: string | null; readonly target?: string | null }[];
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
export function sceneLines(scene: MovieSceneInput): { speaker: string; text: string; emotion: string; gesture: Gesture; target?: string | null }[] {
  const lines = (scene.lines ?? []).filter((l) => l.text.trim());
  if (lines.length) {
    return lines.map((l) => {
      const emotion = (l.emotion ?? 'neutral').toLowerCase();
      // A gesture the script asks for, else the one that goes with how it is said.
      const asked = (GESTURES as readonly string[]).includes(l.gesture ?? '') ? (l.gesture as Gesture) : null;
      return { speaker: l.speaker || NARRATOR, text: l.text, emotion, gesture: asked ?? gestureFor(emotion), ...(l.target ? { target: l.target } : {}) };
    });
  }
  return scene.narration.trim() ? [{ speaker: NARRATOR, text: scene.narration, emotion: 'neutral', gesture: 'explain' }] : [];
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

/** The longest a scene can be set to, seconds. */
export const MAX_SCENE_SECONDS = 600;
/** The shortest a line can be timed to, seconds. */
export const MIN_LINE_SECONDS = 0.3;

/** A character's screen position, depth, size and orientation in one scene. */
export interface ScenePlace {
  readonly x?: number | null;
  /** Feet from top to bottom (0-1), independent of depth so a character can stand on a raised prop. */
  readonly y?: number | null;
  /** 0 near, 1 far; unset is the original plane (0.5). */
  readonly depth?: number | null;
  /** Full turn in degrees around the vertical axis; unset keeps the old facing/automatic acting. */
  readonly yaw?: number | null;
  readonly size?: number | null;
  /** Set by you: they always face this way; unset: they turn to whoever talks. */
  readonly face?: Facing | null;
  /** Set by you (built-in cartoons): the face they pull all through the scene. */
  readonly mood?: ToonMood | null;
  /** Set by you (built-in cartoons): how they hold their arms (picture's left and right) all through the scene. */
  readonly arms?: { readonly left?: ArmPose | null; readonly right?: ArmPose | null } | null;
  /** When the turn, face and hands you set hold, seconds on the scene's clock; unset: from its start, to its end. */
  readonly from?: number | null;
  readonly to?: number | null;
}

/** Whether the turn, face and hands you set for a character hold at `t` seconds into the scene. */
export function poseHeldAt(place: ScenePlace, t: number): boolean {
  return (place.from == null || t >= place.from) && (place.to == null || t < place.to);
}

/** Gemini's voices that suit a comedy cartoon, with who each fits. */
export const GEMINI_VOICES: readonly { id: string; label: string }[] = [
  { id: 'Puck', label: 'Puck — upbeat young man' },
  { id: 'Fenrir', label: 'Fenrir — excitable, loud' },
  { id: 'Leda', label: 'Leda — youthful, a child' },
  { id: 'Kore', label: 'Kore — firm woman (a strict mummy)' },
  { id: 'Aoede', label: 'Aoede — breezy woman' },
  { id: 'Laomedeia', label: 'Laomedeia — upbeat girl' },
  { id: 'Algenib', label: 'Algenib — gravelly old man' },
  { id: 'Gacrux', label: 'Gacrux — mature, an elder' },
  { id: 'Charon', label: 'Charon — storyteller' },
  { id: 'Orus', label: 'Orus — firm man (police, boss)' },
  { id: 'Sadachbia', label: 'Sadachbia — lively, cheeky' },
  { id: 'Zubenelgenubi', label: 'Zubenelgenubi — casual friend' },
];

/** The Gemini voice a character gets until you pick one, from the voice preset they speak in. */
export function geminiVoiceFor(preset: string | null | undefined): string {
  switch (preset) {
    case 'child': return 'Leda';
    case 'woman': case 'goddess': return 'Kore';
    case 'elder': case 'sage': return 'Algenib';
    case 'narrator': case 'divine': case 'radio': return 'Charon';
    case 'villain': case 'demon': case 'giant': return 'Orus';
    case 'spirit': return 'Aoede';
    case 'robot': return 'Fenrir';
    default: return 'Puck';
  }
}

const MOOD_ADVERB: Record<string, string> = {
  happy: 'cheerfully', cheerful: 'cheerfully', excited: 'excitedly', angry: 'angrily', laughing: 'laughing',
  sad: 'sadly', scared: 'fearfully', surprised: 'in surprise', shouting: 'loudly', whisper: 'in a whisper',
  playful: 'playfully', crying: 'crying',
};

/**
 * What Gemini is sent for a line, best first. Gemini 2.5 TTS often answers bare Hindi text with no
 * audio, but reliably reads it after "Read aloud in Hindi:"; a mood word helps the acting but now
 * and then fails, so the plain wording is the fallback.
 */
export function geminiPrompts(text: string, emotion: string | null | undefined): string[] {
  const words = text.trim().slice(0, 1900);
  const lead = /[\u0900-\u097F]/.test(words) ? 'Read aloud in Hindi' : 'Read aloud';
  const adverb = emotion ? MOOD_ADVERB[emotion.toLowerCase()] : undefined;
  const plain = `${lead}: ${words}`;
  return adverb ? [`${lead}, ${adverb}: ${words}`, plain] : [plain];
}

/**
 * Line times when some lines have real audio (a Gemini voice or your recording): each line lasts
 * as long as it is spoken (else its share of the estimate), one after another with a short gap,
 * so no line is cut off or talked over. Null when no line has audio.
 */
export function spokenTimes(
  texts: readonly string[], estimate: number, spoken: readonly (number | null | undefined)[], gap = 0.25,
): { times: { start: number; end: number }[]; seconds: number } | null {
  if (!texts.length || !spoken.some((s) => s && s > 0)) return null;
  const shares = lineTimes(texts, Math.max(1, estimate)).map((t) => t.end - t.start);
  const times: { start: number; end: number }[] = [];
  let at = 0;
  texts.forEach((_, i) => {
    const len = spoken[i] && spoken[i]! > 0 ? spoken[i]! : shares[i];
    times.push({ start: at, end: at + len });
    at += len + gap;
  });
  return { times, seconds: Math.max(1, at) };
}

export type Facing = 'left' | 'front' | 'right';

/** A facing as the stage's turn: -1 left, 0 the camera, 1 right; null to follow the talk. */
export function facingTurn(face: Facing | null | undefined): number | null {
  return face === 'left' ? -0.9 : face === 'right' ? 0.9 : face === 'front' ? 0 : null;
}

/** How a scene's camera moves: directed, still, push, 360° turn, chase, low-angle front hero, high crane, top-down aerial, or sharp whip-pan. */
export type SceneCamera = 'auto' | 'still' | 'push' | 'turn' | 'chase' | 'low' | 'crane' | 'whip' | 'top';

/** What you changed in a scene, on top of what the script gives it. Everything is optional. */
export interface SceneEdit {
  /** The scene's length, seconds, instead of its narration's. */
  readonly seconds?: number | null;
  /** Line index → when it is said, seconds on the scene's own clock. */
  readonly times?: Readonly<Record<number, { readonly start: number; readonly end: number }>> | null;
  /** Normalised character name → where they stand. */
  readonly places?: Readonly<Record<string, ScenePlace>> | null;
  /** '' automatic, 'picture' the scene's own picture, 'studio' the drawn room, else a Vault background's asset id. */
  readonly backdrop?: string | null;
  readonly camera?: SceneCamera | null;
  /** Line index → a sound effect at the end of that line (its punchline), or null for none. */
  readonly lineFx?: Readonly<Record<number, ComedyFx | null>> | null;
  /** Characters you took off the stage in this scene (normalised names); their lines are still heard. */
  readonly removed?: readonly string[] | null;
  /** Characters you put on the stage in this scene though the script doesn't have them speak: they listen and react. */
  readonly added?: readonly string[] | null;
  /** Line index → how it is said and the action with it, instead of the script's. */
  readonly lineActs?: Readonly<Record<number, { readonly emotion?: string | null; readonly gesture?: Gesture | null; readonly target?: string | null }>> | null;
  /** Line index → the word that pops up (the meme caption) with the effect picked for that line. */
  readonly lineWords?: Readonly<Record<number, string>> | null;
  /** The scene's background music, 'none' for silence; unset: the script's. */
  readonly music?: MusicKind | 'none' | null;
}

/** Who stands on stage in a scene: the script's people, less the ones you took off, plus the ones you added. */
export function editedStage(stage: readonly string[], edit: SceneEdit | null | undefined, hasPuppet: (name: string) => boolean): string[] {
  const removed = new Set(edit?.removed ?? []);
  const out = stage.filter((n) => !removed.has(normaliseName(n)));
  for (const n of edit?.added ?? []) {
    if (!removed.has(normaliseName(n)) && hasPuppet(n) && !out.some((o) => normaliseName(o) === normaliseName(n))) out.push(n);
  }
  return out.slice(0, MAX_ON_STAGE);
}

/** One thing you changed in a scene, with the key `undoEdit` takes to put it back. */
export interface EditChange {
  readonly scene: number;
  readonly key: string;
  readonly label: string;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Everything you changed from what was made automatically, scene by scene, in words. */
export function describeEdits(edits: Readonly<Record<number, SceneEdit>>, nameOf: (key: string) => string = (k) => k): EditChange[] {
  const out: EditChange[] = [];
  for (const [n, e] of Object.entries(edits).sort((a, b) => Number(a[0]) - Number(b[0]))) {
    const scene = Number(n);
    const add = (key: string, label: string) => out.push({ scene, key, label });
    if (e.seconds) add('seconds', `Length set to ${e.seconds} s`);
    if (e.camera) add('camera', `Camera: ${e.camera === 'turn' ? '360° turn' : e.camera}`);
    if (e.backdrop) add('backdrop', `Background: ${e.backdrop === 'studio' ? 'the drawn room' : e.backdrop === 'picture' ? "the scene's picture" : e.backdrop === 'upload' ? 'my own picture' : 'a Vault background'}`);
    for (const [key, p] of Object.entries(e.places ?? {})) {
      const bits = [
        p.x != null ? `moved to ${pct(p.x)} across` : '',
        p.y != null ? `feet ${pct(p.y)} down` : '',
        p.depth != null ? `depth ${pct(p.depth)} (near to far)` : '',
        p.size != null && p.size !== 1 ? `size ${pct(p.size)}` : '',
        p.yaw != null ? `turned ${p.yaw}°` : '',
        p.face ? `faces ${p.face}` : '',
        p.mood ? `looks ${p.mood}` : '',
        p.arms ? 'arms posed' : '',
        p.from != null || p.to != null ? `held ${(p.from ?? 0).toFixed(1)}–${p.to != null ? `${p.to.toFixed(1)} s` : 'the end'}` : '',
      ].filter(Boolean);
      if (bits.length) add(`place:${key}`, `${nameOf(key)}: ${bits.join(', ')}`);
    }
    for (const key of e.removed ?? []) add(`removed:${key}`, `${nameOf(key)} taken off the stage`);
    for (const name of e.added ?? []) add(`added:${normaliseName(name)}`, `${name} put on the stage`);
    for (const [i, t] of Object.entries(e.times ?? {})) add(`time:${i}`, `Line ${Number(i) + 1} timed ${t.start.toFixed(1)}–${t.end.toFixed(1)} s`);
    for (const [i, fx] of Object.entries(e.lineFx ?? {})) add(`fx:${i}`, `Line ${Number(i) + 1} ends with ${fx ?? 'no effect'}`);
    for (const [i, a] of Object.entries(e.lineActs ?? {})) {
      const bits = [a.emotion ? `said ${a.emotion}` : '', a.gesture ? `action ${a.gesture}` : '', a.target ? `partner ${a.target}` : ''].filter(Boolean);
      if (bits.length) add(`act:${i}`, `Line ${Number(i) + 1}: ${bits.join(', ')}`);
    }
    for (const [i, w] of Object.entries(e.lineWords ?? {})) add(`word:${i}`, `Line ${Number(i) + 1} pops up “${w}”`);
    if (e.music) add('music', `Music: ${e.music}`);
  }
  return out;
}

/** A scene's changes with one of them (a key from `describeEdits`) put back to automatic. */
export function undoEdit(e: SceneEdit, key: string): SceneEdit {
  const [kind, rest] = [key.slice(0, key.indexOf(':') < 0 ? key.length : key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  const without = <T>(rec: Readonly<Record<string, T>> | null | undefined) => {
    const left = omitKeys(rec ?? {}, rest);
    return Object.keys(left).length ? left : null;
  };
  switch (kind) {
    case 'seconds': return { ...e, seconds: null };
    case 'camera': return { ...e, camera: null };
    case 'backdrop': return { ...e, backdrop: null };
    case 'place': return { ...e, places: without(e.places) };
    case 'time': return { ...e, times: without(e.times) };
    case 'fx': return { ...e, lineFx: without(e.lineFx) };
    case 'act': return { ...e, lineActs: without(e.lineActs) };
    case 'word': return { ...e, lineWords: without(e.lineWords) };
    case 'music': return { ...e, music: null };
    case 'removed': return { ...e, removed: (e.removed ?? []).filter((k) => k !== rest) };
    case 'added': return { ...e, added: (e.added ?? []).filter((n) => normaliseName(n) !== rest) };
    default: return e;
  }
}

/** One line of a comparison between two scripts. */
export interface DiffLine {
  readonly op: 'same' | 'added' | 'removed';
  readonly text: string;
}

/** The lines of `after` against `before`: kept, added or removed (the longest common run of lines is kept). */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r/g, '').split('\n');
  const b = after.replace(/\r/g, '').split('\n');
  const n = a.length;
  const m = b.length;
  // lcs[i][j]: the longest common run of a[i..] and b[j..].
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ op: 'same', text: a[i] }); i++; j++; }
    else if (lcs[i + 1][j] >= lcs[i][j + 1]) out.push({ op: 'removed', text: a[i++] });
    else out.push({ op: 'added', text: b[j++] });
  }
  while (i < n) out.push({ op: 'removed', text: a[i++] });
  while (j < m) out.push({ op: 'added', text: b[j++] });
  return out;
}

/** Line times with your changes laid over them: each kept inside the scene and at least a moment long. */
export function editedTimes(
  times: readonly { start: number; end: number }[],
  edits: SceneEdit['times'],
  seconds: number,
): { start: number; end: number }[] {
  if (!edits) return times.map((t) => ({ ...t }));
  return times.map((t, i) => {
    const e = edits[i];
    if (!e || !Number.isFinite(e.start) || !Number.isFinite(e.end)) return { ...t };
    const start = Math.max(0, Math.min(seconds - MIN_LINE_SECONDS, e.start));
    return { start, end: Math.max(start + MIN_LINE_SECONDS, Math.min(seconds, e.end)) };
  });
}

/** Where a character stands, clamped to the stage, or null to leave it to the even spread. */
export function placeX(place: ScenePlace | null | undefined): number | null {
  const x = place?.x;
  return typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : null;
}

export function placeY(place: ScenePlace | null | undefined): number | null {
  const y = place?.y;
  return typeof y === 'number' && Number.isFinite(y) ? Math.max(0, Math.min(1, y)) : null;
}

export function placeDepth(place: ScenePlace | null | undefined): number {
  const depth = place?.depth;
  return typeof depth === 'number' && Number.isFinite(depth) ? Math.max(0, Math.min(1, depth)) : 0.5;
}

export function placeYaw(place: ScenePlace | null | undefined): number | null {
  const yaw = place?.yaw;
  return typeof yaw === 'number' && Number.isFinite(yaw) ? Math.max(0, Math.min(360, yaw)) : null;
}

/** Move by the pointer delta, preserving where the character was grabbed. */
export function dragPlace(origin: { x: number; y: number }, dx: number, dy: number): ScenePlace {
  const round = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000;
  return { x: round(origin.x + dx), y: round(origin.y + dy) };
}

/** A character's size on stage, 0.5-1.5 (1 when not changed). */
export function placeSize(place: ScenePlace | null | undefined): number {
  const s = place?.size;
  return typeof s === 'number' && Number.isFinite(s) ? Math.max(0.5, Math.min(1.5, s)) : 1;
}

/** The steps of making the movie, in order. */
export type MovieStep = 'characters' | 'scenes' | 'voices' | 'check' | 'edit';

export interface MovieIssue {
  /** A problem spoils the movie; a note is worth a look. */
  readonly level: 'problem' | 'note';
  /** Where it's put right. */
  readonly step: MovieStep;
  readonly scene: number | null;
  readonly text: string;
}

export interface MovieCheckInput {
  /** Everyone who could be seen (not the narrator). */
  readonly people: readonly string[];
  /** Everyone who says a line, narrator included. */
  readonly speakers: readonly string[];
  /** Whether a person has a Vault character that can be drawn, one with no picture yet, or none. */
  readonly cast: (name: string) => 'ok' | 'no-picture' | 'missing';
  /** The voice a speaker always speaks in (a voice preset id), or null when none is set. */
  readonly voiceOf: (name: string) => string | null;
  readonly movie: readonly MovieScene[];
  /** Whether a scene has something to hear: its narration or your recorded lines. */
  readonly heard: (scene: number) => boolean;
  /** Whether a scene has a picture behind it (else the drawn room). */
  readonly backdrop: (scene: number) => boolean;
  /** Whether a scene is set to turn 360° round its place. */
  readonly turns?: (scene: number) => boolean;
  readonly places: (scene: number) => Readonly<Record<string, ScenePlace>>;
}

/** target=left / right (बाएँ / दाएँ): a side of the stage to move towards, not a partner. */
export function stageSide(target: string | null | undefined): -1 | 1 | null {
  const t = (target ?? '').trim().toLowerCase();
  if (/^(left|stage[- ]left|baen|bayen|बाएँ|बाएं|बायें)$/.test(t)) return -1;
  if (/^(right|stage[- ]right|daen|dayen|दाएँ|दाएं|दायें)$/.test(t)) return 1;
  return null;
}

/** A line nobody says: empty, or only the music-beat mark. */
const isBeat = (text: string): boolean => /^[\s♪]*$/.test(text);

/** Everything worth fixing before the movie is recorded, in the order the steps go. */
export function checkMovie(input: MovieCheckInput): MovieIssue[] {
  const out: MovieIssue[] = [];
  for (const name of input.people) {
    const c = input.cast(name);
    if (c === 'missing') out.push({ level: 'problem', step: 'characters', scene: null, text: `${name} has no character, so they are heard but not seen.` });
    if (c === 'no-picture') out.push({ level: 'problem', step: 'characters', scene: null, text: `${name}'s character has no picture yet.` });
  }
  for (const s of input.movie) {
    if (!input.backdrop(s.number)) {
      const text = input.turns?.(s.number)
        ? `Scene ${s.number} is set to turn 360° but has no background picture to turn; the drawn room is used, held still.`
        : `Scene ${s.number} has no background picture; the drawn room is used.`;
      out.push({ level: 'note', step: 'scenes', scene: s.number, text });
    }
    for (const u of s.unknownFx ?? []) {
      out.push({ level: 'note', step: 'scenes', scene: s.number, text: `Scene ${s.number}, line ${u.line}: [${u.tag}] is not a sound effect we have, so it shows in the caption.` });
    }
  }
  for (const name of input.speakers) {
    if (!input.voiceOf(name)) out.push({ level: 'note', step: 'voices', scene: null, text: `${name} has no fixed voice yet.` });
  }
  const silent = input.movie.filter((s) => !input.heard(s.number));
  if (silent.length > 2 && silent.length === input.movie.length) {
    // Nothing has a voice yet: said once, not once a scene, so the other things to fix are not buried under it.
    out.push({ level: 'problem', step: 'voices', scene: null, text: `All ${silent.length} scenes are silent: record their lines or build the story's voice.` });
  } else {
    for (const s of silent) out.push({ level: 'problem', step: 'voices', scene: s.number, text: `Scene ${s.number} is silent: record its lines or build the story's voice.` });
  }
  for (const s of input.movie) {
    const lines = s.timeline.lines;
    lines.forEach((l, i) => {
      if (l.end - l.start < MIN_LINE_SECONDS + 0.05) {
        out.push({ level: 'problem', step: 'edit', scene: s.number, text: `Scene ${s.number}, line ${i + 1} is too short to be said.` });
      } else if (i > 0 && l.start < lines[i - 1].end - 0.05 && !isBeat(l.line.text) && !isBeat(lines[i - 1].line.text)) {
        // Two spoken lines on top of each other; a wordless music beat (♪) under a title card is meant to overlap.
        out.push({ level: 'note', step: 'edit', scene: s.number, text: `Scene ${s.number}, line ${i + 1} starts before line ${i} ends.` });
      }
    });
    const places = input.places(s.number);
    const xs = s.stage.map((n) => {
      const place = places[normaliseName(n)];
      return { n, x: placeX(place), y: placeY(place) ?? 0.9, depth: placeDepth(place) };
    }).filter((p) => p.x !== null);
    for (let i = 0; i < xs.length; i++) {
      for (let j = i + 1; j < xs.length; j++) {
        if (Math.abs(xs[i].x! - xs[j].x!) < 0.08 && Math.abs(xs[i].y - xs[j].y) < 0.08 && Math.abs(xs[i].depth - xs[j].depth) < 0.08) {
          out.push({ level: 'note', step: 'edit', scene: s.number, text: `Scene ${s.number}: ${xs[i].n} and ${xs[j].n} are placed on the same spot.` });
        }
      }
    }
  }
  return out;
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
  /** Comedy sound effects, from the tags in the lines ([boing]) and the ones picked per line. */
  readonly fx: readonly FxCue[];
  /** Tags in the lines that name no effect we have, with the line they are in (1-based). */
  readonly unknownFx: readonly { line: number; tag: string }[];
  /** Trailer looks from the tags in the lines ([zoom_in], [shake], [fire], [card: …]). */
  readonly looks?: readonly LookCue[];
  /**
   * The lines the people are drawn from when the Action Director (action-director.ts) cut long actions into beats: the same
   * lines, finer. Speech, mouths, captions, recordings and edits keep using `timeline`. Absent when nothing was cut.
   */
  readonly staged?: Timeline;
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
  edits: (scene: MovieSceneInput) => SceneEdit | null | undefined = () => null,
  spoken: (scene: MovieSceneInput, line: number) => number | null | undefined = () => null,
): MovieScene[] {
  const out: MovieScene[] = [];
  let start = 0;
  let lastSfx: DevotionalSfx | null = null;
  for (const scene of scenes) {
    const edit = edits(scene);
    const lines = sceneLines(scene);
    const parsed = lines.map((l) => parseFx(l.text));
    // Lines with audio last as long as they are spoken, unless you set the scene's length yourself.
    const fitted = edit?.seconds ? null : spokenTimes(parsed.map((p) => p.text), seconds(scene), lines.map((_, i) => spoken(scene, i)));
    const duration = Math.max(1, edit?.seconds && edit.seconds > 0 ? Math.min(MAX_SCENE_SECONDS, edit.seconds) : fitted?.seconds ?? seconds(scene));
    const stage = editedStage(sceneStage(scene, hasPuppet), edit, hasPuppet);
    const idOf = (name: string) => {
      const i = stage.findIndex((s) => normaliseName(s) === normaliseName(name));
      return i < 0 ? 0 : i + 1;
    };
    const times = editedTimes(fitted?.times ?? lineTimes(parsed.map((p) => p.text), duration, silences(scene)), edit?.times, duration);
    const fx: FxCue[] = [];
    const unknownFx: { line: number; tag: string }[] = [];
    const looks: LookCue[] = [];
    let lastOther: number | null = null;
    const timed: TimedLine[] = lines.map((l, i) => {
      const speaker = idOf(l.speaker);
      // Said to the last other character who spoke, else to the nearest one on stage.
      const to = speaker && lastOther !== null && lastOther !== speaker ? lastOther : null;
      if (speaker) lastOther = speaker;
      const { start, end } = times[i];
      for (const m of parsed[i].marks) fx.push({ fx: m.fx, at: start + m.pos * (end - start), word: m.word });
      for (const l of parsed[i].looks) looks.push(lookCue(l.look, l.pos, start, end, l.word));
      const picked = edit?.lineFx?.[i];
      if (picked) fx.push({ fx: picked, at: Math.max(start, end - 0.1), word: edit?.lineWords?.[i] || null });
      for (const tag of parsed[i].unknown) unknownFx.push({ line: i + 1, tag });
      const acted = edit?.lineActs?.[i];
      const emotion = acted?.emotion || l.emotion;
      const gesture = acted?.gesture ?? (acted?.emotion ? gestureFor(acted.emotion) : l.gesture);
      if (speaker && !parsed[i].marks.length && !picked) fx.push(...stuntSounds(gesture, start, end));
      const target = acted?.target ?? l.target;
      const side = stageSide(target);
      const targetId = target && side === null ? idOf(target) : 0;
      const line: ScriptLine = {
        id: `s${scene.number}-l${i}`, speaker, to: targetId && targetId !== speaker ? targetId : to, text: parsed[i].text, emotion, gesture,
        start, end, ...(side !== null ? { heading: side } : {}),
      };
      return { line, start, end };
    });
    const sfx = devotional ? devotionalSfxFor(scene) : null;
    // An effect at the very end of the scene (an ending meme, a ba-dum-tss) gets the time to play out.
    // A scene whose length you set keeps exactly that length: a script timed to a reference video (length= on
    // every scene) must not drift, so an effect still sounding at the cut is cut by it, not waited for.
    const pinned = !!edit?.seconds && edit.seconds > 0;
    // What has happened stays happened: an opened lorry is still open when the next line is said.
    for (let i = 0; i < looks.length; i++) {
      if (lookInfo(looks[i].look).hold && looks[i].until < duration) looks[i] = { ...looks[i], until: duration };
    }
    const length = pinned
      ? duration
      : Math.max(duration, ...fx.map((c) => c.at + (COMEDY_FX.find((f) => f.id === c.fx)?.seconds ?? 0)), ...looks.map((l) => l.until));
    out.push({
      number: scene.number, headline: scene.headline, start, duration: length, stage,
      timeline: { duration: length, lines: timed, breaks: [] },
      // The same sound in two scenes running is dropped: a bell on every scene of a temple story is noise.
      sfx: sfx && sfx !== lastSfx ? sfx : null,
      fx: fx.sort((a, b) => a.at - b.at), unknownFx, looks: looks.sort((a, b) => a.at - b.at),
    });
    lastSfx = sfx;
    start += length;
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
