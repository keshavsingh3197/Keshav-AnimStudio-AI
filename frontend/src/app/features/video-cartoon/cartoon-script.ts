/**
 * The cartoon's script: who is in it, who says which line, how, and to whom. It comes from the AI's
 * reading of the uploaded video (cartoon-understand.ts), the user may edit every line, and the
 * cartoon is acted from it (cartoon-act.ts): nothing is copied from the footage's movement.
 *
 * The voices are the video's own sound (the lines keep their times) or new Gemini voices (the
 * lines are spoken again, one after another). This file also lays out that timeline and finds each
 * spoken line inside a chunk of Gemini speech.
 *
 * Pure. Tested in cartoon-script.spec.ts.
 */
import { StagePosition, VideoBreakdown } from './cartoon-understand';

/** The server's hand gestures plus local vehicle and non-contact comedy actions. */
export type Gesture =
  | 'none' | 'explain' | 'point' | 'shrug' | 'hands-on-hips' | 'wave' | 'think' | 'laugh' | 'angry' | 'facepalm' | 'clap'
  | 'nod' | 'shake-head'
  | 'ride-bicycle' | 'ride-motorcycle' | 'drive-car' | 'pretend-punch' | 'pretend-kick' | 'dodge' | 'tumble' | 'run'
  | 'drive-jeep' | 'drive-truck' | 'fly-helicopter' | 'jump' | 'aim-gun' | 'shoot-gun' | 'beard-swipe' | 'sit' | 'drink' | 'throw-bottle'
  | 'blood-hand' | 'cower' | 'walk' | 'fly-away' | 'check-gun' | 'take-bottle';

export const GESTURES: readonly Gesture[] = [
  'none', 'explain', 'point', 'shrug', 'hands-on-hips', 'wave', 'think', 'laugh', 'angry', 'facepalm', 'clap', 'nod', 'shake-head',
  'ride-bicycle', 'ride-motorcycle', 'drive-car', 'pretend-punch', 'pretend-kick', 'dodge', 'tumble', 'run',
  'drive-jeep', 'drive-truck', 'fly-helicopter', 'jump', 'aim-gun', 'shoot-gun', 'beard-swipe', 'sit', 'drink', 'throw-bottle',
  'blood-hand', 'cower', 'walk', 'fly-away', 'check-gun', 'take-bottle',
];

/** How a line is said (the server's list: VideoBreakdownRules.Emotions). */
export const EMOTIONS: readonly string[] = ['neutral', 'happy', 'laughing', 'angry', 'sad', 'surprised', 'scared', 'confused', 'annoyed', 'unknown'];

/**
 * Where the voices come from: 'tune' = AI voices saying the video's words at the video's times and
 * pace; 'ai' = the same words said one after another; 'rewrite' = new words; 'original' = the video's sound.
 */
export type VoiceMode = 'tune' | 'ai' | 'original' | 'rewrite';

export interface ScriptPerson {
  readonly id: number;
  readonly label: string;
  readonly role: string;
  readonly ageGroup: string;
  readonly description: string;
  /** Where they mostly stand, as the viewer sees the video. */
  readonly position: StagePosition;
}

export interface ScriptLine {
  /** Stable while editing (the order can change). */
  readonly id: string;
  readonly speaker: number;
  /** Whom it is said to, when someone. */
  readonly to: number | null;
  readonly text: string;
  readonly emotion: string;
  readonly gesture: Gesture;
  /** When it is said in the video, seconds. */
  readonly start: number;
  readonly end: number;
  /** Which way a moving action (walk, run, a vehicle) goes when the script says so: -1 stage left, 1 stage right. */
  readonly heading?: -1 | 1 | null;
  /**
   * One short beat of a longer action, cut by the Action Director (story-agent/action-director.ts): its pose eases
   * in and out by itself, so the beats of one action run into each other. Only the pictures use it; a script never has it.
   */
  readonly beat?: boolean;
}

/** A stretch with none of the people in it (a meme, a close-up), in the video's time. */
export interface ScriptBreak {
  readonly start: number;
  readonly end: number;
}

export interface CartoonScript {
  readonly duration: number;
  /** Left to right on stage. */
  readonly people: readonly ScriptPerson[];
  readonly lines: readonly ScriptLine[];
  readonly breaks: readonly ScriptBreak[];
}

const ORDER: Record<StagePosition, number> = { left: 0, centre: 1, right: 2 };

/**
 * The script the AI read: everyone who appears or speaks (left to right as they mostly stand), each
 * spoken turn as a line, and the cut-aways. A turn the AI heard no words for keeps an empty line for
 * the user to fill.
 */
export function scriptFromBreakdown(b: VideoBreakdown): CartoonScript {
  const speaking = new Set(b.speech.map((s) => s.personId));
  const seenFor = new Map<number, Map<StagePosition, number>>();
  for (const m of b.moments) {
    const by = seenFor.get(m.personId) ?? new Map<StagePosition, number>();
    by.set(m.position, (by.get(m.position) ?? 0) + Math.max(0, m.end - m.start));
    seenFor.set(m.personId, by);
  }
  const people = b.people
    .filter((p) => speaking.has(p.id) || seenFor.has(p.id))
    .map((p): ScriptPerson => {
      const by = seenFor.get(p.id);
      const position = by ? ([...by].sort((x, y) => y[1] - x[1])[0][0]) : 'centre';
      return { id: p.id, label: p.label, role: p.role, ageGroup: p.ageGroup, description: p.description, position };
    })
    .sort((x, y) => ORDER[x.position] - ORDER[y.position] || x.id - y.id);

  const lines = b.speech
    .filter((s) => people.some((p) => p.id === s.personId))
    .map((s, i): ScriptLine => ({
      id: `l${i + 1}`,
      speaker: s.personId,
      to: s.toPersonId ?? null,
      text: s.text ?? '',
      emotion: EMOTIONS.includes(s.emotion ?? '') ? s.emotion : 'unknown',
      gesture: (GESTURES as readonly string[]).includes(s.gesture ?? '') ? (s.gesture as Gesture) : 'none',
      start: s.start,
      end: Math.max(s.end, s.start + 0.2),
    }));

  const breaks: ScriptBreak[] = [];
  for (const s of b.scenes.filter((x) => x.isCutaway).sort((x, y) => x.start - y.start)) {
    const last = breaks[breaks.length - 1];
    if (last && s.start - last.end < 0.3) breaks[breaks.length - 1] = { start: last.start, end: Math.max(last.end, s.end) };
    else if (s.end - s.start >= 0.4) breaks.push({ start: s.start, end: s.end });
  }
  return { duration: b.durationSec, people, lines, breaks };
}

/** A new empty line after `after` (or at the end), said by `speaker`. */
export function newLine(script: CartoonScript, speaker: number, after: string | null): CartoonScript {
  const used = new Set(script.lines.map((l) => l.id));
  let n = script.lines.length + 1;
  while (used.has(`l${n}`)) n++;
  const at = after ? script.lines.findIndex((l) => l.id === after) : script.lines.length - 1;
  const prev = script.lines[at];
  const start = prev ? prev.end : 0;
  const line: ScriptLine = { id: `l${n}`, speaker, to: null, text: '', emotion: 'neutral', gesture: 'none', start, end: start + 1.5 };
  const lines = [...script.lines];
  lines.splice(at + 1, 0, line);
  return { ...script, lines };
}

/** The script with one line changed. */
export function editLine(script: CartoonScript, id: string, change: Partial<Omit<ScriptLine, 'id'>>): CartoonScript {
  return { ...script, lines: script.lines.map((l) => (l.id === id ? { ...l, ...change } : l)) };
}

export function removeLine(script: CartoonScript, id: string): CartoonScript {
  return { ...script, lines: script.lines.filter((l) => l.id !== id) };
}

export function moveLine(script: CartoonScript, id: string, by: -1 | 1): CartoonScript {
  const i = script.lines.findIndex((l) => l.id === id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= script.lines.length) return script;
  const lines = [...script.lines];
  [lines[i], lines[j]] = [lines[j], lines[i]];
  return { ...script, lines };
}

// ---- the timeline

/** A line placed on the cartoon's own clock. */
export interface TimedLine {
  readonly line: ScriptLine;
  readonly start: number;
  readonly end: number;
}

export interface Timeline {
  readonly duration: number;
  readonly lines: readonly TimedLine[];
  /** The script's cut-aways on the cartoon's clock, with their index in `script.breaks`. */
  readonly breaks: readonly (ScriptBreak & { readonly index: number })[];
}

/** With the video's sound: every line and cut-away when it happens in the video. */
export function originalTimeline(script: CartoonScript): Timeline {
  return {
    duration: script.duration,
    lines: script.lines.filter((l) => l.end > l.start).map((line) => ({ line, start: line.start, end: line.end })),
    breaks: script.breaks.map((b, index) => ({ ...b, index })),
  };
}

/** About how long a line takes to say, seconds, before it is spoken (to preview the timing). */
export function estimatedLengths(lines: readonly ScriptLine[]): Map<string, number> {
  return new Map(lines.filter((l) => l.text.trim()).map((l) => [l.id, Math.max(0.8, Math.min(12, [...l.text.trim()].length * 0.075))]));
}

/** Silence before the first line, between lines and after the last, with new voices, seconds. */
export const LEAD_SEC = 0.4;
export const GAP_SEC = 0.3;
export const TAIL_SEC = 0.6;
/** A cut-away keeps its length from the video, within these bounds. */
const MIN_BREAK_SEC = 0.8;
const MAX_BREAK_SEC = 4;

/**
 * With new voices: lines one after another, each as long as its spoken audio (`lengths`, by line
 * id; a line without audio is left out), with the cut-aways where they came in the video.
 */
export function spokenTimeline(script: CartoonScript, lengths: ReadonlyMap<string, number>, keepTimes = false): Timeline {
  type Item = { kind: 'line'; line: ScriptLine } | { kind: 'break'; index: number; b: ScriptBreak };
  const items: Item[] = [
    ...script.lines.filter((l) => (lengths.get(l.id) ?? 0) > 0).map((line): Item => ({ kind: 'line', line })),
    ...script.breaks.map((b, index): Item => ({ kind: 'break', index, b })),
  ];
  // Breaks go where they were among the lines; lines keep the script's order (the user may have reordered them).
  const lineOrder = new Map(script.lines.map((l, i) => [l.id, i]));
  const at = (it: Item) => (it.kind === 'line' ? it.line.start : it.b.start);
  const ordered: Item[] = [];
  const lines = items.filter((i): i is Extract<Item, { kind: 'line' }> => i.kind === 'line')
    .sort((a, b) => lineOrder.get(a.line.id)! - lineOrder.get(b.line.id)!);
  const breaks = items.filter((i): i is Extract<Item, { kind: 'break' }> => i.kind === 'break');
  let bi = 0;
  for (const l of lines) {
    while (bi < breaks.length && at(breaks[bi]) <= at(l)) ordered.push(breaks[bi++]);
    ordered.push(l);
  }
  while (bi < breaks.length) ordered.push(breaks[bi++]);

  let t = LEAD_SEC;
  const out: TimedLine[] = [];
  const outBreaks: (ScriptBreak & { index: number })[] = [];
  for (const it of ordered) {
    // In the video's tune each line waits for its moment in the video (its pauses stay); a longer
    // line pushes the rest later rather than talking over them.
    if (keepTimes) t = Math.max(t, at(it));
    if (it.kind === 'line') {
      const len = lengths.get(it.line.id)!;
      out.push({ line: it.line, start: round(t), end: round(t + len) });
      t += len + GAP_SEC;
    } else {
      const len = Math.max(MIN_BREAK_SEC, Math.min(MAX_BREAK_SEC, it.b.end - it.b.start));
      outBreaks.push({ start: round(t), end: round(t + len), index: it.index });
      t += len + GAP_SEC;
    }
  }
  const end = round(t - GAP_SEC + TAIL_SEC);
  return { duration: keepTimes ? Math.max(end, round(script.duration)) : end, lines: out, breaks: outBreaks };
}

/** With new voices in the video's tune: each line at its time in the video, later only when the one before runs long. */
export function tunedTimeline(script: CartoonScript, lengths: ReadonlyMap<string, number>): Timeline {
  return spokenTimeline(script, lengths, true);
}

/** True when the reading heard lines but none of their words (an old or failed reading). */
export function hasNoWords(script: CartoonScript): boolean {
  return script.lines.length > 0 && script.lines.every((l) => !l.text.trim());
}

// ---- speaking with Gemini

/** Gemini's limits per call (the server checks them too: CartoonScriptRules). */
export const MAX_LINES_PER_CALL = 16;
export const MAX_CHARS_PER_CALL = 2400;

/**
 * The lines to speak, split into calls: consecutive lines, at most two speakers (Gemini's dialogue
 * limit), 16 lines and 2,400 characters each. Lines without words are skipped.
 */
export function speakChunks(lines: readonly ScriptLine[]): ScriptLine[][] {
  const out: ScriptLine[][] = [];
  let chunk: ScriptLine[] = [];
  let chars = 0;
  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;
    const speakers = new Set(chunk.map((l) => l.speaker));
    const full = chunk.length >= MAX_LINES_PER_CALL || chars + text.length > MAX_CHARS_PER_CALL
      || (!speakers.has(line.speaker) && speakers.size >= 2);
    if (full && chunk.length) {
      out.push(chunk);
      chunk = [];
      chars = 0;
    }
    chunk.push(line);
    chars += text.length;
  }
  if (chunk.length) out.push(chunk);
  return out;
}

/** The key a chunk's speech is kept under: same words, moods and voices, same audio. */
export function chunkKey(chunk: readonly ScriptLine[], voiceOf: (speaker: number) => string, paced = false): string {
  return chunk.map((l) => `${l.speaker}|${voiceOf(l.speaker)}|${l.emotion}|${paced ? paceSeconds(l) : ''}|${l.text.trim()}`).join('\n');
}

/** How long the line took in the video, seconds, to say it at the same pace; null when it has no length. */
export function paceSeconds(line: ScriptLine): number | null {
  const len = line.end - line.start;
  return len > 0.2 ? Math.round(Math.min(60, len) * 10) / 10 : null;
}

/**
 * Where each of `weights.length` lines is inside one chunk of speech, from its loudness (`rms`, one
 * value per `hop` seconds): the longest pauses split it. When the speech has fewer clear pauses than
 * it needs, the lines share it by their length in characters (`weights`). Returns [start, end] in
 * seconds per line.
 */
export function splitBySilence(rms: ArrayLike<number>, hop: number, weights: readonly number[]): [number, number][] {
  const n = weights.length;
  const total = rms.length * hop;
  if (n === 0) return [];
  // The speech's own start and end: the first and last loud frame.
  let peak = 0;
  for (let i = 0; i < rms.length; i++) peak = Math.max(peak, rms[i]);
  const quiet = Math.max(1e-4, peak * 0.06);
  let first = 0;
  while (first < rms.length && rms[first] < quiet) first++;
  let last = rms.length - 1;
  while (last > first && rms[last] < quiet) last--;
  if (first >= rms.length) return proportional(weights, 0, total);
  if (n === 1) return [[round(first * hop), round((last + 1) * hop)]];

  // Pauses inside the speech, longest first.
  const pauses: { from: number; to: number }[] = [];
  let run = -1;
  for (let i = first; i <= last; i++) {
    if (rms[i] < quiet) {
      if (run < 0) run = i;
    } else if (run >= 0) {
      pauses.push({ from: run, to: i });
      run = -1;
    }
  }
  const minPause = Math.round(0.15 / hop);
  const chosen = pauses.filter((p) => p.to - p.from >= minPause).sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, n - 1);
  if (chosen.length < n - 1) return proportional(weights, first * hop, (last + 1) * hop);
  chosen.sort((a, b) => a.from - b.from);
  const out: [number, number][] = [];
  let start = first;
  for (const p of chosen) {
    out.push([round(start * hop), round(p.from * hop)]);
    start = p.to;
  }
  out.push([round(start * hop), round((last + 1) * hop)]);
  return out;
}

function proportional(weights: readonly number[], from: number, to: number): [number, number][] {
  const sum = weights.reduce((a, w) => a + Math.max(1, w), 0);
  const out: [number, number][] = [];
  let t = from;
  for (const w of weights) {
    const len = ((to - from) * Math.max(1, w)) / sum;
    out.push([round(t), round(t + len)]);
    t += len;
  }
  return out;
}

// ---- voices

/** Gemini's prebuilt voices (CartoonScriptRules.Voices), with how each sounds. */
export const GEMINI_VOICES: readonly { readonly id: string; readonly sound: string }[] = [
  { id: 'Zephyr', sound: 'Bright' }, { id: 'Puck', sound: 'Upbeat' }, { id: 'Charon', sound: 'Informative' },
  { id: 'Kore', sound: 'Firm' }, { id: 'Fenrir', sound: 'Excitable' }, { id: 'Leda', sound: 'Youthful' },
  { id: 'Orus', sound: 'Firm' }, { id: 'Aoede', sound: 'Breezy' }, { id: 'Callirrhoe', sound: 'Easy-going' },
  { id: 'Autonoe', sound: 'Bright' }, { id: 'Enceladus', sound: 'Breathy' }, { id: 'Iapetus', sound: 'Clear' },
  { id: 'Umbriel', sound: 'Easy-going' }, { id: 'Algieba', sound: 'Smooth' }, { id: 'Despina', sound: 'Smooth' },
  { id: 'Erinome', sound: 'Clear' }, { id: 'Algenib', sound: 'Gravelly' }, { id: 'Rasalgethi', sound: 'Informative' },
  { id: 'Laomedeia', sound: 'Upbeat' }, { id: 'Achernar', sound: 'Soft' }, { id: 'Alnilam', sound: 'Firm' },
  { id: 'Schedar', sound: 'Even' }, { id: 'Gacrux', sound: 'Mature' }, { id: 'Pulcherrima', sound: 'Forward' },
  { id: 'Achird', sound: 'Friendly' }, { id: 'Zubenelgenubi', sound: 'Casual' }, { id: 'Vindemiatrix', sound: 'Gentle' },
  { id: 'Sadachbia', sound: 'Lively' }, { id: 'Sadaltager', sound: 'Knowledgeable' }, { id: 'Sulafat', sound: 'Warm' },
];

/** Voices that suit each kind of character, best first (as the Story agent casts: StoryVoiceCasting). */
const SUITS = {
  maleChild: ['Puck', 'Fenrir', 'Sadachbia', 'Achird'],
  femaleChild: ['Leda', 'Zephyr', 'Laomedeia', 'Autonoe'],
  maleAdult: ['Orus', 'Charon', 'Iapetus', 'Alnilam', 'Umbriel'],
  femaleAdult: ['Kore', 'Despina', 'Sulafat', 'Callirrhoe', 'Erinome'],
  maleOlder: ['Sadaltager', 'Algenib', 'Rasalgethi', 'Schedar'],
  femaleOlder: ['Gacrux', 'Achernar', 'Vindemiatrix'],
  anyone: ['Achird', 'Umbriel', 'Zubenelgenubi', 'Aoede', 'Sadachbia', 'Pulcherrima'],
};

/** What a voice default needs to know about a character: its card's age and gender, as the user set them. */
export interface VoiceFor {
  readonly age?: number | null;
  readonly gender?: string | null;
  /** The reading's age group of the person the character plays, when the card gives no age. */
  readonly ageGroup?: string | null;
}

/**
 * A voice for each character, by id: its card's gender and age (never guessed from a picture), the
 * person's age group otherwise; no two alike while voices go round. `kept` (a choice the user made
 * before) always wins.
 */
export function defaultVoices(characters: readonly (VoiceFor & { readonly id: string })[], kept: ReadonlyMap<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  const taken = new Set<string>();
  for (const c of characters) {
    const k = kept.get(c.id);
    if (k && GEMINI_VOICES.some((v) => v.id === k)) {
      out.set(c.id, k);
      taken.add(k);
    }
  }
  for (const c of characters) {
    if (out.has(c.id)) continue;
    const g = (c.gender ?? '').toLowerCase();
    const sex = g.startsWith('f') ? 'female' : g.startsWith('m') ? 'male' : null;
    const group = c.age != null ? (c.age < 16 ? 'Child' : c.age >= 55 ? 'Older' : 'Adult')
      : /child|teen/.test(c.ageGroup ?? '') ? 'Child' : /older/.test(c.ageGroup ?? '') ? 'Older' : 'Adult';
    const list = sex ? SUITS[`${sex}${group}` as keyof typeof SUITS] : SUITS.anyone;
    const pick = list.find((v) => !taken.has(v)) ?? GEMINI_VOICES.map((v) => v.id).find((v) => !taken.has(v)) ?? list[0];
    out.set(c.id, pick);
    taken.add(pick);
  }
  return out;
}

const round = (t: number) => Math.round(t * 1000) / 1000;
