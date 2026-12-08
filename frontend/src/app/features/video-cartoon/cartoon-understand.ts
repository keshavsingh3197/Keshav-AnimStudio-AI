/**
 * Video → Cartoon: what the AI video reader understood about the clip: who is in it, where each
 * mostly stands, the script (who says what, how, and to whom), the places and the cut-aways. The
 * cartoon is made from this alone (cartoon-script.ts); nothing is tracked or copied from the footage.
 *
 * The server has already checked the reply strictly (VideoBreakdownRules); {@link readBreakdown}
 * checks its shape again, because it crossed the network. Pure: tested in cartoon-understand.spec.ts.
 */
export type StagePosition = 'left' | 'centre' | 'right';

export interface VideoPerson {
  readonly id: number;
  readonly label: string;
  readonly description: string;
  readonly ageGroup: string;
  readonly role: string;
}

export interface VideoScenePart {
  readonly start: number;
  readonly end: number;
  readonly setting: string | null;
  readonly place: string;
  readonly isCutaway: boolean;
}

export interface VideoPersonMoment {
  readonly start: number;
  readonly end: number;
  readonly personId: number;
  readonly position: StagePosition;
  readonly depth: string;
  readonly posture: string;
  readonly movement: string;
  readonly action: string;
  readonly gaze: string;
  readonly looksAtPersonId: number | null;
  readonly emotion: string;
}

/** One spoken turn: a line of the script. */
export interface VideoSpeechTurn {
  readonly start: number;
  readonly end: number;
  readonly personId: number;
  /** The words as spoken, in the language spoken; empty when not heard. */
  readonly text: string;
  readonly emotion: string;
  /** What their hands do (cartoon-script.ts GESTURES). */
  readonly gesture: string;
  /** Whom it is said to. */
  readonly toPersonId: number | null;
}

export interface VideoOnScreenText {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export interface VideoBreakdown {
  readonly durationSec: number;
  readonly people: readonly VideoPerson[];
  readonly scenes: readonly VideoScenePart[];
  readonly moments: readonly VideoPersonMoment[];
  readonly speech: readonly VideoSpeechTurn[];
  readonly onScreenText: readonly VideoOnScreenText[];
}

/** The server's answer to "read this video" (VideoUnderstanding on the server). */
export interface VideoUnderstanding {
  readonly available: boolean;
  /** not-configured, failed, unreadable or busy, when not available. */
  readonly problem: string | null;
  readonly videoHash: string;
  readonly fromCache: boolean;
  readonly model: string | null;
  readonly readAtUtc: string | null;
  readonly breakdown: VideoBreakdown | null;
}

const POSITIONS: readonly StagePosition[] = ['left', 'centre', 'right'];
/** The longest line kept (the server's VideoBreakdownRules.MaxLineLength). */
const LINE_MAX = 300;

// ---- reading the server's answer

/**
 * The breakdown when `raw` has its shape; entries that don't are left out. Null when it isn't a
 * breakdown at all.
 */
export function readBreakdown(raw: unknown): VideoBreakdown | null {
  if (!isObject(raw)) return null;
  const list = (name: string): Record<string, unknown>[] => (Array.isArray(raw[name]) ? (raw[name] as unknown[]).filter(isObject) : []);
  const people: VideoPerson[] = list('people')
    .filter((p) => isInt(p['id']))
    .map((p) => ({ id: p['id'] as number, label: str(p['label']), description: str(p['description']), ageGroup: str(p['ageGroup']), role: str(p['role']) }));
  const ids = new Set(people.map((p) => p.id));
  const spans = (name: string) => list(name).filter((x) => isNum(x['start']) && isNum(x['end']) && (x['end'] as number) > (x['start'] as number));
  return {
    durationSec: isNum(raw['durationSec']) ? (raw['durationSec'] as number) : 0,
    people,
    scenes: spans('scenes').map((s) => ({
      start: s['start'] as number, end: s['end'] as number, setting: typeof s['setting'] === 'string' ? s['setting'] : null,
      place: str(s['place']), isCutaway: s['isCutaway'] === true,
    })),
    moments: spans('moments')
      .filter((m) => ids.has(m['personId'] as number) && POSITIONS.includes(m['position'] as StagePosition))
      .map((m) => ({
        start: m['start'] as number, end: m['end'] as number, personId: m['personId'] as number,
        position: m['position'] as StagePosition, depth: str(m['depth']), posture: str(m['posture']), movement: str(m['movement']),
        action: str(m['action']), gaze: str(m['gaze']),
        looksAtPersonId: ids.has(m['looksAtPersonId'] as number) ? (m['looksAtPersonId'] as number) : null,
        emotion: str(m['emotion']),
      })),
    speech: spans('speech')
      .filter((s) => ids.has(s['personId'] as number))
      .map((s) => ({
        start: s['start'] as number, end: s['end'] as number, personId: s['personId'] as number,
        text: str(s['text'], LINE_MAX).trim(), emotion: str(s['emotion']) || 'unknown', gesture: str(s['gesture']) || 'none',
        toPersonId: ids.has(s['toPersonId'] as number) && s['toPersonId'] !== s['personId'] ? (s['toPersonId'] as number) : null,
      })),
    onScreenText: spans('onScreenText').map((x) => ({ start: x['start'] as number, end: x['end'] as number, text: str(x['text']) })),
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
function isInt(v: unknown): v is number {
  return isNum(v) && Number.isInteger(v);
}
function str(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

// ---- the place

/** The setting the AI saw for the longest (cut-aways left out), with the place it described there. */
export function mainSetting(b: VideoBreakdown): { setting: string; place: string } | null {
  const time = new Map<string, number>();
  for (const s of b.scenes) if (!s.isCutaway && s.setting) time.set(s.setting, (time.get(s.setting) ?? 0) + (s.end - s.start));
  let best: string | null = null;
  for (const [k, v] of time) if (best === null || v > time.get(best)!) best = k;
  if (!best) return null;
  const longest = b.scenes
    .filter((s) => s.setting === best && !s.isCutaway)
    .reduce((x, y) => (y.end - y.start > x.end - x.start ? y : x));
  return { setting: best, place: longest.place };
}

/** Seconds each AI person speaks, by id. */
export function speakingTime(b: VideoBreakdown): Map<number, number> {
  const out = new Map<number, number>();
  for (const s of b.speech) out.set(s.personId, (out.get(s.personId) ?? 0) + (s.end - s.start));
  return out;
}
