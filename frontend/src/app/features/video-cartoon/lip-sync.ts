/**
 * Mouth shapes for the words being said (symbol-swap lip sync, as cutout cartoons do it): instead
 * of a mouth that only opens and shuts, the speaker's mouth snaps between drawn shapes for the
 * sounds of the line. The shapes are the classic cartoon set Rhubarb Lip Sync uses, so the cues
 * can go straight to another tool:
 *
 *   A  closed, lips pressed (M, B, P)          E  slightly rounded (O, AW, ER)
 *   B  slightly open, teeth together (K, S, T, EE)   F  puckered (OO, W)
 *   C  open (EH, AE, the short "a")            G  top teeth on the lower lip (F, V)
 *   D  wide open (AA)                           H  tongue up (L)
 *   X  at rest (a pause)
 *
 * The shapes come from the line's own letters (Hindi or English/Hinglish), spread over the time
 * the voice is heard, and the recording's loudness shuts the mouth in its silences.
 * Pure. Tested in lip-sync.spec.ts.
 */

export type MouthShape = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';

export const MOUTH_SHAPES: readonly { id: MouthShape; label: string }[] = [
  { id: 'A', label: 'closed (M, B, P)' },
  { id: 'B', label: 'teeth together (K, S, T, EE)' },
  { id: 'C', label: 'open (EH, short a)' },
  { id: 'D', label: 'wide open (AA)' },
  { id: 'E', label: 'rounded (O)' },
  { id: 'F', label: 'puckered (OO, W)' },
  { id: 'G', label: 'teeth on lip (F, V)' },
  { id: 'H', label: 'tongue up (L)' },
  { id: 'X', label: 'at rest' },
];

/** One mouth shape held from `start` to `end` seconds: Rhubarb Lip Sync's JSON cue. */
export interface MouthCue {
  readonly start: number;
  readonly end: number;
  readonly value: MouthShape;
}

/** Whether the lips are apart (the shape shows the inside of the mouth). */
export function isOpenShape(shape: MouthShape): boolean {
  return shape !== 'A' && shape !== 'X';
}

/** A sound of the line: its mouth shape and how long it is held, relative to the others. */
interface Unit {
  readonly shape: MouthShape;
  readonly weight: number;
}

const VOWEL = 1;
const CONSONANT = 0.55;
const PAUSE = 1.4;
/** Shorter than this (seconds) a shape would only flicker at 25-30 frames a second. */
const MIN_CUE = 0.06;

// ---- Hindi (Devanagari)

const DEV_VOWELS: Record<string, MouthShape> = {
  'अ': 'C', 'आ': 'D', 'इ': 'B', 'ई': 'B', 'उ': 'F', 'ऊ': 'F', 'ऋ': 'E', 'ए': 'C', 'ऐ': 'C', 'ओ': 'E', 'औ': 'E', 'ऑ': 'E',
};
const DEV_SIGNS: Record<string, MouthShape> = {
  'ा': 'D', 'ि': 'B', 'ी': 'B', 'ु': 'F', 'ू': 'F', 'ृ': 'E', 'े': 'C', 'ै': 'C', 'ो': 'E', 'ौ': 'E', 'ॉ': 'E', 'ॅ': 'C',
};
const DEV_LIPS = new Set(['प', 'फ', 'ब', 'भ', 'म']);
const VIRAMA = '\u094D';
const NUKTA = '\u093C';
const isDevConsonant = (ch: string) => ch >= '\u0915' && ch <= '\u0939' || ch >= '\u0958' && ch <= '\u095F';

function devConsonant(ch: string, next: string | undefined): MouthShape {
  if (ch === 'फ' && next === NUKTA) return 'G';
  if (ch === '\u095E') return 'G';
  if (ch === 'व') return 'G';
  if (DEV_LIPS.has(ch)) return 'A';
  if (ch === 'ल' || ch === 'ळ') return 'H';
  return 'B';
}

// ---- English / Hinglish (Latin letters)

const LATIN_PAIRS: Record<string, MouthShape> = {
  aa: 'D', ah: 'D', ai: 'C', ay: 'C', au: 'E', aw: 'E', ee: 'B', ea: 'B', ei: 'C', oo: 'F', ou: 'F', ow: 'E', oi: 'E', oy: 'E',
  ph: 'G', th: 'B', sh: 'B', ch: 'B', ng: 'B', wh: 'F', bh: 'A',
};
const LATIN: Record<string, MouthShape> = {
  a: 'C', e: 'C', i: 'B', o: 'E', u: 'F', y: 'B',
  m: 'A', b: 'A', p: 'A', f: 'G', v: 'G', l: 'H', w: 'F', r: 'E',
};
const LATIN_VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

const PAUSE_MARKS = /[,.!?;:…।॥—–]/;

/** The sounds of a line, in order, each with its mouth shape. Tags in [brackets] and (stage directions) are not said. */
function unitsOf(text: string): Unit[] {
  const said = text.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').toLowerCase();
  const units: Unit[] = [];
  const push = (shape: MouthShape, weight: number) => units.push({ shape, weight });
  const chars = [...said];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (PAUSE_MARKS.test(ch)) {
      if (units.length && units[units.length - 1].shape !== 'X') push('X', PAUSE);
      continue;
    }
    if (isDevConsonant(ch)) {
      push(devConsonant(ch, next), CONSONANT);
      let j = i + 1;
      if (chars[j] === NUKTA) j++;
      const sign = chars[j];
      if (sign && DEV_SIGNS[sign]) {
        push(DEV_SIGNS[sign], VOWEL);
        i = j;
      } else if (sign === VIRAMA) {
        i = j;
      } else {
        i = j - 1;
        // The short "a" said after a consonant, dropped at a word's end as Hindi speakers do.
        const endsWord = !sign || !/[\u0900-\u0963\u0966-\u097F]/.test(sign);
        if (!endsWord) push('C', VOWEL * 0.8);
      }
      continue;
    }
    if (DEV_VOWELS[ch]) { push(DEV_VOWELS[ch], VOWEL); continue; }
    if (DEV_SIGNS[ch]) { push(DEV_SIGNS[ch], VOWEL); continue; }
    if (ch >= 'a' && ch <= 'z') {
      const pair = next ? LATIN_PAIRS[ch + next] : undefined;
      if (pair) {
        push(pair, LATIN_VOWELS.has(ch) ? VOWEL * 1.2 : CONSONANT);
        i++;
        continue;
      }
      // A doubled consonant is said once.
      if (ch === next && !LATIN_VOWELS.has(ch)) continue;
      // A silent "e" ending a word like "make" or "come" (a vowel, a consonant, then the e).
      const prev = chars[i - 1] ?? '';
      const before = chars[i - 2] ?? '';
      if (ch === 'e' && (!next || !/[a-z]/.test(next)) && /[a-z]/.test(prev) && !LATIN_VOWELS.has(prev) && LATIN_VOWELS.has(before)) continue;
      push(LATIN[ch] ?? 'B', LATIN_VOWELS.has(ch) || ch === 'y' ? VOWEL : CONSONANT);
      continue;
    }
    if (/\d/.test(ch)) { push('C', VOWEL); continue; }
  }
  while (units.length && units[units.length - 1].shape === 'X') units.pop();
  return units;
}

/**
 * The mouth shapes of a line spread over `start`-`end` seconds (when the voice is heard), at rest
 * before and after. Same shapes running on are one cue; a sound too short to see joins the one before.
 */
export function mouthCues(text: string, start: number, end: number): MouthCue[] {
  const units = unitsOf(text);
  const span = end - start;
  if (!units.length || !(span > 0)) return [];
  const total = units.reduce((s, u) => s + u.weight, 0);
  const cues: { start: number; end: number; value: MouthShape }[] = [];
  let at = start;
  for (const u of units) {
    const until = at + (span * u.weight) / total;
    const last = cues[cues.length - 1];
    if (last && (last.value === u.shape || until - at < MIN_CUE && last.end - last.start >= MIN_CUE)) last.end = until;
    else if (last && last.end - last.start < MIN_CUE) {
      last.end = until;
      last.value = u.shape;
      const before = cues[cues.length - 2];
      if (before && before.value === last.value) {
        before.end = last.end;
        cues.pop();
      }
    } else cues.push({ start: at, end: until, value: u.shape });
    at = until;
  }
  cues[cues.length - 1].end = end;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  return cues.map((c) => ({ start: r3(c.start), end: r3(c.end), value: c.value }));
}

/** The shape held at `t`: at rest outside the cues. */
export function mouthShapeAt(cues: readonly MouthCue[], t: number): MouthShape {
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (t < cues[mid].start) hi = mid - 1;
    else if (t >= cues[mid].end) lo = mid + 1;
    else return cues[mid].value;
  }
  return 'X';
}

/**
 * Loudness-driven mouth (open per window) with the short gaps between syllables filled, so only
 * the real pauses (at least `minGap` seconds) read as silence.
 */
export function voicedFrames(mouth: readonly boolean[], hop: number, minGap = 0.2): boolean[] {
  const out = [...mouth];
  const gap = Math.max(1, Math.round(minGap / hop));
  let i = 0;
  while (i < out.length) {
    if (out[i]) { i++; continue; }
    let j = i;
    while (j < out.length && !out[j]) j++;
    if (i > 0 && j < out.length && j - i < gap) out.fill(true, i, j);
    i = j;
  }
  return out;
}

/** The first and last moment (seconds from the frames' start) the voice is heard, or null for silence. */
export function voicedSpan(voiced: readonly boolean[], hop: number): { start: number; end: number } | null {
  const first = voiced.indexOf(true);
  if (first < 0) return null;
  const last = voiced.lastIndexOf(true);
  return { start: first * hop, end: (last + 1) * hop };
}

/**
 * The shape to draw: the letters' shape while the voice is heard, at rest in its silences (lips
 * kept pressed for an M/B/P). `voiced` null: no recording to listen to, so the letters alone.
 */
export function speakingShape(fromText: MouthShape, voiced: boolean | null): MouthShape {
  if (voiced === null) return fromText;
  if (!voiced) return fromText === 'A' ? 'A' : 'X';
  return fromText === 'X' ? 'B' : fromText;
}
