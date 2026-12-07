/**
 * Video → Cartoon: what the AI video reader understood about the clip (who is in it, where each
 * stands, who speaks when, whom they look at, where it takes place), and how that is merged with the
 * browser's own trackers.
 *
 * The two are complementary. The trackers know exactly where a face or body is in every frame but
 * not who it is; they can swap two people who cross, and a mouth they can't see says nothing. The AI
 * watches the whole video with its sound: it keeps one id per person across cuts and knows who is
 * speaking and to whom, but its places are coarse (left / centre / right) and its times are to about
 * a second. So the AI's word is taken only where it is sure and the trackers are not:
 *
 * - identity: each track is matched to the AI person whose positions agree with it over time; a
 *   track that hands over from one person to another is split, and pieces of one person joined;
 * - cast: one character per AI person (not per track), the busiest person first;
 * - talking: the AI's speech turns gate the mouths, so a laugh or a chew doesn't talk and a person
 *   whose mouth can't be seen still does, on their own turns only;
 * - facing: each character turns toward whom the person looks at, or else toward whoever speaks;
 * - staging: where the tracker only has a guess (a body stand-in, a held pose), the AI's side;
 * - background: the setting the AI saw for the longest.
 *
 * The server has already checked the reply strictly (VideoBreakdownRules); {@link readBreakdown}
 * checks its shape again, because it crossed the network. Pure: tested in cartoon-understand.spec.ts.
 */
import { CastPick } from './cartoon-cast';
import { FaceSample, FaceTrack, trackFrom } from './cartoon-track';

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

export interface VideoSpeechTurn {
  readonly start: number;
  readonly end: number;
  readonly personId: number;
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
/** The middle of each third of the frame, 0-1. */
const POSITION_X: Record<StagePosition, number> = { left: 1 / 6, centre: 0.5, right: 5 / 6 };

/** An AI moment counts for a time this close to it, seconds: its times are to about a second. */
const MOMENT_SLACK = 0.5;
/** A track is matched to an AI person when their positions agree at least this well (0-1). */
const MIN_MATCH = 0.5;
/** Two tracks of one person may overlap this much in time (a hand-over at a cut), seconds. */
const MAX_OVERLAP = 0.5;
/** A track is split only where each side is somebody else for at least this long, seconds. */
const MIN_RUN_SEC = 1.5;
/** Speech turns are widened by this much each side, for the AI's coarse times, seconds. */
const TURN_PAD = 0.25;
/** Most samples looked at per track when matching (evenly spread). */
const MATCH_SAMPLES = 240;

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
      .map((s) => ({ start: s['start'] as number, end: s['end'] as number, personId: s['personId'] as number })),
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
function str(v: unknown): string {
  return typeof v === 'string' ? v.slice(0, 200) : '';
}

// ---- where and when

/** Which third of the frame x (0-1) is in. */
export function positionOf(x: number): StagePosition {
  return x < 1 / 3 ? 'left' : x > 2 / 3 ? 'right' : 'centre';
}

/** The person's moment at t: the one containing it, or the nearest within the AI's slack. */
export function momentAt(b: VideoBreakdown, personId: number, t: number, slack = MOMENT_SLACK): VideoPersonMoment | null {
  let best: VideoPersonMoment | null = null;
  let bestGap = Infinity;
  for (const m of b.moments) {
    if (m.personId !== personId) continue;
    const gap = t < m.start ? m.start - t : t > m.end ? t - m.end : 0;
    if (gap < bestGap) {
      best = m;
      bestGap = gap;
      if (gap === 0) break;
    }
  }
  return bestGap <= slack ? best : null;
}

/** Who the AI says is speaking at t (the turn containing t, widened a little), or null. */
export function speakerAt(b: VideoBreakdown, t: number, pad = TURN_PAD): number | null {
  for (const s of b.speech) if (t >= s.start - pad && t <= s.end + pad) return s.personId;
  return null;
}

function agreement(a: StagePosition, b: StagePosition): number {
  if (a === b) return 1;
  return a === 'centre' || b === 'centre' ? 0.3 : 0;
}

function evenly<T>(list: readonly T[], max: number): readonly T[] {
  if (list.length <= max) return list;
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(list[Math.floor((i * list.length) / max)]);
  return out;
}

// ---- identity

export interface PersonMatch {
  readonly personId: number;
  /** How well the positions agreed, 0-1. */
  readonly score: number;
}

/**
 * Which AI person each track is: the one whose positions over time agree best with where the track
 * was, when they agree well enough. One person may have several tracks (the tracker lost and found
 * them), but never two at the same time.
 */
export function matchTracks(tracks: readonly FaceTrack[], b: VideoBreakdown): Map<number, PersonMatch> {
  const pairs: { track: FaceTrack; personId: number; score: number }[] = [];
  for (const track of tracks) {
    const samples = evenly(track.samples, MATCH_SAMPLES);
    for (const person of b.people) {
      let agree = 0;
      for (const s of samples) {
        const m = momentAt(b, person.id, s.t);
        if (!m) continue;
        const where = positionOf(s.cx);
        // Two people the AI puts in the same spot can't be told apart there: that sample counts half.
        const shared = b.people.some((o) => o.id !== person.id && momentAt(b, o.id, s.t)?.position === m.position);
        agree += agreement(where, m.position) * (shared ? 0.5 : 1);
      }
      pairs.push({ track, personId: person.id, score: samples.length ? agree / samples.length : 0 });
    }
  }

  pairs.sort((x, y) => y.score - x.score || x.track.id - y.track.id);
  const out = new Map<number, PersonMatch>();
  const taken = new Map<number, FaceTrack[]>();
  for (const p of pairs) {
    if (p.score < MIN_MATCH || out.has(p.track.id)) continue;
    const theirs = taken.get(p.personId) ?? [];
    if (theirs.some((o) => overlap(o, p.track) > MAX_OVERLAP)) continue;
    out.set(p.track.id, { personId: p.personId, score: p.score });
    taken.set(p.personId, [...theirs, p.track]);
  }
  return out;
}

function overlap(a: { firstT: number; lastT: number }, b: { firstT: number; lastT: number }): number {
  return Math.max(0, Math.min(a.lastT, b.lastT) - Math.max(a.firstT, b.firstT));
}

/**
 * The AI person a sample is, when the AI is sure: the only person it places in that third of the
 * frame then (or the only person on screen, standing about there). Null when it can't say.
 */
function sampleLabel(b: VideoBreakdown, s: FaceSample): number | null {
  const where = positionOf(s.cx);
  const here = b.people
    .map((p) => ({ id: p.id, m: momentAt(b, p.id, s.t, 0.3) }))
    .filter((x): x is { id: number; m: VideoPersonMoment } => !!x.m);
  if (here.length === 1) return agreement(where, here[0].m.position) > 0 ? here[0].id : null;
  const same = here.filter((x) => x.m.position === where);
  return same.length === 1 ? same[0].id : null;
}

export interface Regrouped {
  readonly tracks: FaceTrack[];
  /** True when any track was split or joined; false returns the tracks as they were. */
  readonly changed: boolean;
}

/**
 * Fixes swaps the trackers missed, using the AI's people: a track whose samples belong to one AI
 * person for a while and then (for at least {@link MIN_RUN_SEC}) to another is split there, and
 * pieces of the same AI person that never overlap are joined into one track. Samples the AI can't
 * place stay with the piece around them. Tracks are renumbered by when they first appear.
 */
export function regroupTracks(tracks: readonly FaceTrack[], b: VideoBreakdown): Regrouped {
  if (b.people.length === 0 || b.moments.length === 0) return { tracks: [...tracks], changed: false };

  let changed = false;
  const pieces: { label: number | null; samples: FaceSample[] }[] = [];
  for (const track of tracks) {
    const labels = fillGaps(track.samples.map((s) => sampleLabel(b, s)));
    const runs = longRuns(track.samples, labels);
    if (runs.length > 1) changed = true;
    pieces.push(...runs);
  }

  // Join pieces of one person, earliest first, when they don't overlap in time.
  const joined: { label: number | null; samples: FaceSample[] }[] = [];
  for (const piece of [...pieces].sort((x, y) => x.samples[0].t - y.samples[0].t)) {
    const into = piece.label === null ? null : joined.find((j) => j.label === piece.label && j.samples[j.samples.length - 1].t < piece.samples[0].t);
    if (into) {
      into.samples.push(...piece.samples);
      changed = true;
    } else {
      joined.push({ label: piece.label, samples: [...piece.samples] });
    }
  }
  if (!changed) return { tracks: [...tracks], changed: false };
  return { tracks: joined.map((j, i) => trackFrom(i + 1, j.samples)), changed: true };
}

/** Unknown labels take the label on both sides of them when the two agree. */
function fillGaps(labels: (number | null)[]): (number | null)[] {
  const out = [...labels];
  let i = 0;
  while (i < out.length) {
    if (out[i] !== null) { i++; continue; }
    let j = i;
    while (j < out.length && out[j] === null) j++;
    const before = i > 0 ? out[i - 1] : null;
    const after = j < out.length ? out[j] : null;
    const fill = before === null ? after : after === null ? before : before === after ? before : null;
    for (let k = i; k < j; k++) out[k] = fill;
    i = j;
  }
  return out;
}

/**
 * The track cut where its person changes for long enough: runs of one label shorter than
 * MIN_RUN_SEC (and unknown stretches) belong to the run before them, or the first one after.
 */
function longRuns(samples: readonly FaceSample[], labels: readonly (number | null)[]): { label: number | null; samples: FaceSample[] }[] {
  const raw: { label: number | null; from: number; to: number }[] = [];
  for (let i = 0; i < samples.length; i++) {
    const last = raw[raw.length - 1];
    if (last && last.label === labels[i]) last.to = i;
    else raw.push({ label: labels[i], from: i, to: i });
  }
  const long = (r: { label: number | null; from: number; to: number }) =>
    r.label !== null && samples[r.to].t - samples[r.from].t >= MIN_RUN_SEC;

  const runs: { label: number | null; samples: FaceSample[] }[] = [];
  let pending: FaceSample[] = [];
  for (const r of raw) {
    const part = samples.slice(r.from, r.to + 1);
    const last = runs[runs.length - 1];
    if (long(r) && (!last || last.label !== r.label)) {
      runs.push({ label: r.label, samples: [...pending, ...part] });
      pending = [];
    } else if (last) {
      last.samples.push(...part);
    } else {
      pending.push(...part);
    }
  }
  if (runs.length === 0) return [{ label: dominant(labels), samples: [...samples] }];
  if (pending.length) runs[runs.length - 1].samples.push(...pending);
  return runs;
}

function dominant(labels: readonly (number | null)[]): number | null {
  const counts = new Map<number, number>();
  for (const l of labels) if (l !== null) counts.set(l, (counts.get(l) ?? 0) + 1);
  let best: number | null = null;
  let most = 0;
  for (const [l, n] of counts) if (n > most) { best = l; most = n; }
  // A label on too few samples is not this track's identity.
  return most >= labels.length * 0.5 ? best : null;
}

// ---- cast

/**
 * One character per AI person, in `order` (main character first), the person with the most screen
 * time and speech first; every track of that person plays the same character. Tracks the AI didn't
 * place get the characters left over, by screen time.
 */
export function castWithAi(
  tracks: readonly FaceTrack[], matches: ReadonlyMap<number, PersonMatch>, b: VideoBreakdown, order: readonly string[],
): CastPick[] {
  const speech = new Map<number, number>();
  for (const s of b.speech) speech.set(s.personId, (speech.get(s.personId) ?? 0) + (s.end - s.start));

  const groups = new Map<string, { tracks: FaceTrack[]; weight: number; firstT: number }>();
  for (const t of tracks) {
    const personId = matches.get(t.id)?.personId;
    const key = personId === undefined ? `track:${t.id}` : `person:${personId}`;
    const g = groups.get(key) ?? { tracks: [], weight: personId === undefined ? 0 : (speech.get(personId) ?? 0) * 0.5, firstT: t.firstT };
    g.tracks.push(t);
    g.weight += t.screenTime;
    g.firstT = Math.min(g.firstT, t.firstT);
    groups.set(key, g);
  }
  const ranked = [...groups.values()].sort((x, y) => y.weight - x.weight || x.firstT - y.firstT);
  const picks = new Map<number, string | null>();
  ranked.forEach((g, i) => g.tracks.forEach((t) => picks.set(t.id, order[i] ?? null)));
  return tracks.map((t) => ({ trackId: t.id, characterId: picks.get(t.id) ?? null }));
}

// ---- talking

export interface TalkingSources {
  /** Mouth open from the sound's loudness, one per `hop` seconds (cartoon-voice.ts). */
  readonly loudMouth?: readonly boolean[] | null;
  readonly hop?: number;
}

/**
 * The track's talking with the AI's speech turns applied. In this person's turns the mouth moves:
 * with their own mouth when the face model saw it move in that turn, else with the sound. In
 * someone else's turn it stays shut (a laugh, a chew, a nod). Where the AI heard nobody, only a
 * mouth the face model actually saw moving talks.
 */
export function talkingWithAi(track: FaceTrack, personId: number, b: VideoBreakdown, sources: TalkingSources = {}): boolean[] {
  const hop = sources.hop ?? 1 / 30;
  const loud = sources.loudMouth ?? null;
  const own = b.speech.filter((s) => s.personId === personId);
  const others = b.speech.filter((s) => s.personId !== personId);
  const turnOf = (t: number) => own.find((s) => t >= s.start - TURN_PAD && t <= s.end + TURN_PAD) ?? null;
  const inOther = (t: number) => others.some((s) => t >= s.start && t <= s.end);

  // Turns in which the face model saw this person's mouth move at all.
  const mouthSeen = new Set<VideoSpeechTurn>();
  track.samples.forEach((s, i) => {
    const turn = turnOf(s.t);
    if (turn && s.seenFace && track.talking[i]) mouthSeen.add(turn);
  });

  return track.samples.map((s, i) => {
    const turn = turnOf(s.t);
    if (turn) {
      if (mouthSeen.has(turn)) return track.talking[i];
      if (loud) return loud[Math.min(loud.length - 1, Math.max(0, Math.round(s.t / hop)))] ?? false;
      // No sound to follow: a steady open-shut while they speak.
      return Math.floor(s.t * 6) % 2 === 0;
    }
    if (inOther(s.t)) return false;
    return s.seenFace && track.talking[i];
  });
}

// ---- facing and staging

/** -1 faces left, 1 faces right, 0 faces the viewer. */
export type Facing = -1 | 0 | 1;

/**
 * Which way the person faces at t, given where everyone stands on stage now (`stageX`, px by AI
 * person): toward whom the AI says they look at, else toward whoever is speaking, else the viewer.
 * A listener turns to the speaker; the speaker turns to whom they talk to.
 */
export function facingAt(b: VideoBreakdown, personId: number, t: number, stageX: ReadonlyMap<number, number>): Facing {
  const self = stageX.get(personId);
  if (self === undefined) return 0;
  const toward = (other: number | null): Facing | null => {
    if (other === null || other === personId) return null;
    const x = stageX.get(other);
    if (x === undefined || Math.abs(x - self) < 1) return null;
    return x < self ? -1 : 1;
  };
  const m = momentAt(b, personId, t);
  if (m?.gaze === 'person') {
    const f = toward(m.looksAtPersonId);
    if (f !== null) return f;
  }
  if (m?.gaze === 'camera') return 0;
  const speaker = speakerAt(b, t, 0);
  const f = toward(speaker);
  if (f !== null) return f;
  // The speaker with nobody named: toward the nearest other person on stage.
  if (speaker === personId) {
    let nearest: number | null = null;
    for (const [id, x] of stageX) if (id !== personId && (nearest === null || Math.abs(x - self) < Math.abs(stageX.get(nearest)! - self))) nearest = id;
    return toward(nearest) ?? 0;
  }
  return 0;
}

/**
 * The track's place across the frame (0-1) at t, with the AI's side used where the tracker was
 * unsure: the nearest sample is a body stand-in (no face seen) or far from t (the pose is held),
 * and the AI puts the person in another third. Otherwise the tracker's own place.
 */
export function stagedX(track: FaceTrack, personId: number, b: VideoBreakdown, t: number, trackedX: number): number {
  const s = nearestSample(track, t);
  if (!s) return trackedX;
  const unsure = !s.seenFace || Math.abs(s.t - t) > 0.4;
  if (!unsure) return trackedX;
  const m = momentAt(b, personId, t);
  if (!m || positionOf(trackedX) === m.position) return trackedX;
  return trackedX * 0.4 + POSITION_X[m.position] * 0.6;
}

function nearestSample(track: FaceTrack, t: number): FaceSample | null {
  const s = track.samples;
  if (s.length === 0) return null;
  let lo = 0;
  let hi = s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (s[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  const prev = lo > 0 ? s[lo - 1] : null;
  return prev && Math.abs(prev.t - t) < Math.abs(s[lo].t - t) ? prev : s[lo];
}

/**
 * What the drawing asks of the AI reading, per track: built once per merge, used every frame.
 * (DrawInput.direction in cartoon-draw.ts.)
 */
export interface StageDirection {
  /** The track's place across the frame (0-1) at t, given the tracker's own. */
  x(trackId: number, t: number, trackedX: number): number;
  /** Which way the track's character faces at t, given everyone's place on stage (px, by track). */
  facing(trackId: number, t: number, stageX: ReadonlyMap<number, number>): Facing;
}

export function stageDirection(tracks: readonly FaceTrack[], matches: ReadonlyMap<number, PersonMatch>, b: VideoBreakdown): StageDirection {
  const byId = new Map(tracks.map((t) => [t.id, t]));
  return {
    x: (trackId, t, trackedX) => {
      const track = byId.get(trackId);
      const m = matches.get(trackId);
      return track && m ? stagedX(track, m.personId, b, t, trackedX) : trackedX;
    },
    facing: (trackId, t, stageX) => {
      const m = matches.get(trackId);
      if (!m) return 0;
      const byPerson = new Map<number, number>();
      for (const [id, x] of stageX) {
        const p = matches.get(id)?.personId;
        if (p !== undefined) byPerson.set(p, x);
      }
      return facingAt(b, m.personId, t, byPerson);
    },
  };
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
