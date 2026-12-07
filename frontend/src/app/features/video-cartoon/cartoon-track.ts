/**
 * Video → Cartoon, step 1: turns the faces found in each frame of the uploaded video into people
 * ("tracks") that each keep one id from start to end, with where their face is and how open their
 * mouth is over time.
 *
 * Frames from the people tracker service (cartoon-tracker.ts) already name their people; those ids
 * are kept as they are. Otherwise the per-frame matching is the Camera Studio's {@link FaceTracker}.
 * On top of either, this joins the
 * pieces of one person that the matcher split (the face was lost for a moment, or the head turned
 * away): a piece that starts shortly after another ended, in about the same place and at about the
 * same size, is the same person.
 *
 * The mouth is what makes the character talk. No speech separation is needed: each person's own
 * mouth movement (the face model's jawOpen) says when *they* are talking, so the character on that
 * person opens its mouth at the same moments, in time with the original audio.
 *
 * Pure: no DOM, no model. Tested in cartoon-track.spec.ts.
 */
import { FaceObservation, FaceTracker } from '../live-camera/face-tracker';
import { BodyPose } from '../live-camera/motion';
import { Joints } from '../motion-copy/sprite-rig';
import { blinkStates, bodyForFace, bodyJoints, mixJoints, smoothJoints } from './cartoon-body';
import { FramePixels, lookDistance, lookOf, meanLook } from './cartoon-look';
import { faceFromBody } from './cartoon-voice';

export interface FaceFrame {
  /** Media time of the frame, seconds. */
  readonly t: number;
  readonly faces: readonly FaceObservation[];
  /** The bodies the pose model found in the same frame, 0-1 picture coordinates. */
  readonly bodies?: readonly BodyPose[];
  /** A small copy of the frame, for telling people apart by their clothes and hair (cartoon-look.ts). */
  readonly pixels?: FramePixels;
  /**
   * The people in this frame with ids that already hold for the whole video (from the people
   * tracker service). When present, the frame's people are taken from here, not matched by position.
   */
  readonly people?: readonly TrackedPerson[];
}

/** A person the people tracker service followed, in one frame. */
export interface TrackedPerson {
  readonly id: number;
  /** Their face; a stand-in from the body when `seenFace` is false. */
  readonly face: FaceObservation;
  readonly seenFace: boolean;
  readonly body: BodyPose | null;
  /** Clothes then hair colour (see cartoon-look.ts), NaN for a part out of the picture. */
  readonly look: readonly number[] | null;
}

/** One person's face in one frame, in 0-1 picture coordinates. */
export interface FaceSample {
  readonly t: number;
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly h: number;
  readonly roll: number;
  /** The face model's jawOpen, 0-1. */
  readonly mouthOpen: number;
  /** The more shut of the two eyes, 0-1 (the face model's eyeBlink). */
  readonly blink: number;
  /** This person's body joints in aspect units (see cartoon-body.ts), when the pose model saw them. */
  readonly body: Joints | null;
  /** True when the face model saw this face; false for a stand-in from the body (a side-on person). */
  readonly seenFace: boolean;
  /** How the person looks in this frame (clothes and hair colours), when the frame's pixels were kept. */
  readonly look?: readonly number[] | null;
}

export interface FaceTrack {
  readonly id: number;
  readonly samples: readonly FaceSample[];
  /** Per sample: is the character's mouth open (the person talking), with hysteresis so it doesn't flicker. */
  readonly talking: readonly boolean[];
  /** Per sample: are the person's eyes shut. */
  readonly shut: readonly boolean[];
  readonly firstT: number;
  readonly lastT: number;
  /** Seconds this person is on screen. */
  readonly screenTime: number;
  /** Mean horizontal position, 0 left – 1 right. */
  readonly meanX: number;
  /** Share of the samples where the face model saw the face; low means the mouth comes from the sound. */
  readonly faceShare: number;
}

export interface TrackOptions {
  /** How long the frame matcher keeps a face it lost, seconds. */
  readonly holdSec?: number;
  /** A piece starting at most this long after another ended can be the same person. Seconds. */
  readonly rejoinSec?: number;
  /** People on screen for less than this share of the video (a false detection, a passer-by) are dropped. */
  readonly minShare?: number;
  /** ...and for less than this many seconds. */
  readonly minSeconds?: number;
  /** The video's width / height, for matching bodies to faces and keeping joint angles true. */
  readonly aspect?: number;
}

const DEFAULT_HOLD_SEC = 0.3;
const DEFAULT_REJOIN_SEC = 1.5;
const DEFAULT_MIN_SHARE = 0.04;
const DEFAULT_MIN_SECONDS = 0.5;
/** Two pieces this far apart (in face widths) are not rejoined. */
const REJOIN_DISTANCE = 1.2;
/** ...nor when one face is this many times bigger than the other. */
const REJOIN_SIZE_RATIO = 1.8;
/**
 * A second, looser pass: a person who was out of view for a few seconds (turned away, covered by
 * the other person, or just missed) comes back about where they left. Pieces that never overlap in
 * time and start near where another ended are one person.
 */
const LONG_REJOIN_SEC = 8;
const LONG_REJOIN_DISTANCE = 2.5;
const LONG_REJOIN_SIZE_RATIO = 2.2;
/** Pieces whose people look this different (mean colour difference, 0-1) are never joined. */
const REJOIN_LOOK = 0.14;
/** A last pass joins pieces that never overlap and look this alike, wherever and whenever they are. */
const SAME_LOOK = 0.06;
/** Inside one piece, this many samples in a row looking this different from before is someone else. */
const SWITCH_LOOK = 0.18;
const SWITCH_SAMPLES = 4;
/** Samples averaged for a piece's look at its start or end. */
const LOOK_SAMPLES = 12;
/** Longest gap between samples that still counts as on screen; beyond it the person was away. */
const MAX_SAMPLE_GAP = 0.12;
/** A gap this long or shorter between two samples is bridged when drawing (missed detections). */
const BRIDGE_SEC = 0.5;
/** When the video was sampled sparsely (a slow computer, a hidden tab), gaps up to this are bridged. */
const MAX_BRIDGE_SEC = 1.5;
/** Held at the last known spot for this long past a track's ends. */
const EDGE_HOLD_SEC = 0.2;

export function buildFaceTracks(frames: readonly FaceFrame[], opts: TrackOptions = {}): FaceTrack[] {
  const holdMs = (opts.holdSec ?? DEFAULT_HOLD_SEC) * 1000;
  const aspect = opts.aspect ?? 1;
  const tracker = new FaceTracker();
  const pieces = new Map<number, FaceSample[]>();
  // The service's people: their ids are already checked against their looks over the whole video.
  const named = new Map<number, FaceSample[]>();

  for (const frame of frames) {
    if (frame.people) {
      for (const p of frame.people) {
        const list = named.get(p.id) ?? [];
        list.push({
          t: frame.t, cx: p.face.cx, cy: p.face.cy, w: p.face.w, h: p.face.h, roll: p.face.roll,
          mouthOpen: p.seenFace ? p.face.mouthOpen : 0,
          blink: p.seenFace ? Math.max(p.face.blinkLeft, p.face.blinkRight) : 0,
          body: p.body ? bodyJoints(p.body.points, aspect) : null,
          seenFace: p.seenFace,
          look: p.look,
        });
        named.set(p.id, list);
      }
      continue;
    }
    // People the face model missed (side-on, far away) are followed by their bodies instead.
    const bodies = frame.bodies ?? [];
    const standIns = bodies
      .filter((b) => !frame.faces.some((f) => bodyForFace(f, [b], aspect)))
      .map((b) => faceFromBody(b.points, aspect))
      .filter((f): f is FaceObservation => !!f);
    for (const face of tracker.update([...frame.faces, ...standIns], frame.t * 1000, holdMs)) {
      if (!face.visible) continue;
      const body = bodies.length ? bodyForFace(face, bodies, aspect) : null;
      const seenFace = frame.faces.some((f) => Math.hypot(f.cx - face.cx, f.cy - face.cy) < Math.max(0.01, face.w) * 0.6);
      const list = pieces.get(face.id) ?? [];
      list.push({
        t: frame.t, cx: face.cx, cy: face.cy, w: face.w, h: face.h, roll: face.roll, mouthOpen: face.mouthOpen,
        blink: Math.max(face.blinkLeft, face.blinkRight),
        body: body ? bodyJoints(body.points, aspect) : null,
        seenFace,
        look: frame.pixels ? lookOf(frame.pixels, face) : null,
      });
      pieces.set(face.id, list);
    }
  }

  // The frame matcher follows positions, so two people who come close can swap; their looks split them again.
  const split = [...[...pieces.values()].flatMap(splitOnLook), ...named.values()];
  const joined = rejoin(
    rejoin(
      rejoin(split, opts.rejoinSec ?? DEFAULT_REJOIN_SEC, REJOIN_DISTANCE, REJOIN_SIZE_RATIO, REJOIN_LOOK),
      LONG_REJOIN_SEC, LONG_REJOIN_DISTANCE, LONG_REJOIN_SIZE_RATIO, REJOIN_LOOK,
    ),
    Infinity, Infinity, Infinity, SAME_LOOK, true,
  );
  const duration = frames.length ? frames[frames.length - 1].t - frames[0].t : 0;
  const minTime = Math.max(opts.minSeconds ?? DEFAULT_MIN_SECONDS, duration * (opts.minShare ?? DEFAULT_MIN_SHARE));

  return joined
    .map((samples) => smoothBodies(samples))
    .map((samples) => ({ samples, screenTime: screenTime(samples) }))
    .filter((p) => p.screenTime >= minTime)
    .sort((a, b) => a.samples[0].t - b.samples[0].t)
    .map((p, i) => trackFrom(i + 1, p.samples));
}

/**
 * A track from one person's samples (in time order, at least one): their talking and blinking read
 * from the samples, and the summary numbers. Used again when the samples are regrouped (cartoon-understand.ts).
 */
export function trackFrom(id: number, samples: readonly FaceSample[]): FaceTrack {
  return {
    id,
    samples,
    talking: talkingStates(samples),
    shut: blinkStates(samples.map((x) => x.blink)),
    firstT: samples[0].t,
    lastT: samples[samples.length - 1].t,
    screenTime: screenTime(samples),
    meanX: samples.reduce((s, x) => s + x.cx, 0) / samples.length,
    faceShare: samples.filter((x) => x.seenFace).length / samples.length,
  };
}

/**
 * Joins each piece onto the best earlier piece that ended just before it started, nearby, alike in
 * size, and (when both looks are known) dressed alike. `needLook`: only pieces whose looks are known
 * and within `maxLook` are joined.
 */
function rejoin(
  pieces: readonly FaceSample[][], rejoinSec: number, maxDistance: number, maxRatio: number, maxLook: number, needLook = false,
): FaceSample[][] {
  const ordered = pieces.filter((p) => p.length > 0).sort((a, b) => a[0].t - b[0].t);
  const chains: FaceSample[][] = [];
  for (const piece of ordered) {
    const first = piece[0];
    const pieceLook = meanLook(piece.slice(0, LOOK_SAMPLES).map((x) => x.look));
    let best: FaceSample[] | null = null;
    let bestScore = Infinity;
    for (const chain of chains) {
      const last = chain[chain.length - 1];
      const gap = first.t - last.t;
      if (gap <= 0 || gap > rejoinSec) continue;
      const size = Math.max(first.w, last.w);
      const distance = Math.hypot(first.cx - last.cx, first.cy - last.cy) / Math.max(0.01, size);
      const ratio = Math.max(first.w, last.w) / Math.max(0.001, Math.min(first.w, last.w));
      if (distance > maxDistance || ratio > maxRatio) continue;
      const look = lookDistance(meanLook(chain.slice(-LOOK_SAMPLES).map((x) => x.look)), pieceLook);
      if (Number.isNaN(look) ? needLook : look > maxLook) continue;
      const score = (Number.isFinite(maxDistance) ? distance : 0) + (Number.isFinite(rejoinSec) ? gap / rejoinSec : 0)
        + (Number.isNaN(look) ? 0 : look * 10);
      if (score < bestScore) {
        bestScore = score;
        best = chain;
      }
    }
    if (best) best.push(...piece);
    else chains.push([...piece]);
  }
  return chains;
}

/**
 * Splits a piece where the person in it changes: the frame matcher can hand one person's spot to
 * another (they stood close, or one stepped in where the other was). A run of samples that all look
 * unlike the piece so far starts a new piece.
 */
function splitOnLook(piece: FaceSample[]): FaceSample[][] {
  const out: FaceSample[][] = [];
  let current: FaceSample[] = [];
  let run = 0;
  for (const sample of piece) {
    // The look so far: the samples before the run of unlike ones (if any), once there are enough.
    const end = current.length - run;
    const before = end > SWITCH_SAMPLES ? meanLook(current.slice(Math.max(0, end - LOOK_SAMPLES), end).map((x) => x.look)) : null;
    const d = lookDistance(before, sample.look);
    current.push(sample);
    run = !Number.isNaN(d) && d > SWITCH_LOOK ? run + 1 : 0;
    if (run >= SWITCH_SAMPLES) {
      const moved = current.splice(current.length - run, run);
      out.push(current);
      current = moved;
      run = 0;
    }
  }
  if (current.length) out.push(current);
  return out;
}

/** The person's joints with the pose model's jitter smoothed out. */
function smoothBodies(samples: FaceSample[]): FaceSample[] {
  const smooth = smoothJoints(samples.map((x) => x.body));
  return samples.map((x, i) => (x.body ? { ...x, body: smooth[i] } : x));
}

function screenTime(samples: readonly FaceSample[]): number {
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const next = samples[i + 1];
    total += next ? Math.min(MAX_SAMPLE_GAP, next.t - samples[i].t) : 1 / 30;
  }
  return total;
}

/**
 * When the person is talking, judged against their own resting mouth: a mouth that hangs a little
 * open all the time should not make the character chatter. Opens above `rest + 0.1` (at least
 * 0.15) and closes again below a lower line, so small wobbles around one line don't flicker.
 */
export function talkingStates(samples: readonly FaceSample[]): boolean[] {
  if (samples.length === 0) return [];
  const sorted = samples.map((s) => s.mouthOpen).sort((a, b) => a - b);
  const rest = sorted[Math.floor(sorted.length * 0.2)];
  const open = Math.max(0.15, rest + 0.1);
  const close = Math.max(0.08, open - 0.06);
  let talking = false;
  return samples.map((s) => {
    talking = talking ? s.mouthOpen > close : s.mouthOpen >= open;
    return talking;
  });
}

export interface TrackPose {
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly h: number;
  readonly roll: number;
  readonly talking: boolean;
  readonly eyesShut: boolean;
  /** Body joints (aspect units), or null when the video doesn't show this person's body then. */
  readonly body: Joints | null;
}

/**
 * Where the person's face is at time `t`, between samples when the detector missed a few frames,
 * or null when the person is not on screen then.
 */
/**
 * How long the drawing keeps a person on stage through a stretch where the video lost them (a turn
 * of the head, a missed detection, the other person in front): they stay where they were last
 * seen, with the idle motion, instead of vanishing.
 */
export const STAGE_HOLD_SEC = 6;

/**
 * The person's pose at t. Between samples further apart than the bridge, the person counts as away:
 * shown only within `holdSec` of a sample, held there with no body (the idle motion) and mouth shut.
 */
export function poseAt(track: FaceTrack, t: number, holdSec = EDGE_HOLD_SEC): TrackPose | null {
  const s = track.samples;
  if (s.length === 0 || t < track.firstT - EDGE_HOLD_SEC || t > track.lastT + EDGE_HOLD_SEC) return null;

  // First sample at or after t.
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (s[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  const after = lo < s.length ? lo : -1;
  const before = lo > 0 ? lo - 1 : -1;

  if (before >= 0 && after >= 0) {
    const a = s[before];
    const b = s[after];
    const gap = b.t - a.t;
    if (gap <= bridgeFor(track)) {
      const k = gap > 0 ? (t - a.t) / gap : 0;
      const mix = (x: number, y: number) => x + (y - x) * k;
      return {
        cx: mix(a.cx, b.cx), cy: mix(a.cy, b.cy), w: mix(a.w, b.w), h: mix(a.h, b.h), roll: mix(a.roll, b.roll),
        talking: k < 0.5 ? track.talking[before] : track.talking[after],
        eyesShut: k < 0.5 ? track.shut[before] : track.shut[after],
        body: mixJoints(a.body, b.body, k),
      };
    }
    // The person was away in between: shown only near a sample, held there.
    const near = t - a.t <= b.t - t ? before : after;
    const away = Math.abs(s[near].t - t);
    if (away <= EDGE_HOLD_SEC) return pose(track, near);
    return away <= holdSec ? { ...pose(track, near), talking: false, eyesShut: false, body: null } : null;
  }
  const only = before >= 0 ? before : after;
  return pose(track, only);
}

const bridges = new WeakMap<FaceTrack, number>();

/**
 * The longest gap between samples bridged for this track: BRIDGE_SEC, or three of its usual sample
 * gaps when the analysis sampled it sparsely, so a person isn't drawn blinking in and out.
 */
function bridgeFor(track: FaceTrack): number {
  let bridge = bridges.get(track);
  if (bridge === undefined) {
    const gaps: number[] = [];
    for (let i = 1; i < track.samples.length; i++) gaps.push(track.samples[i].t - track.samples[i - 1].t);
    gaps.sort((x, y) => x - y);
    const usual = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
    bridge = Math.max(BRIDGE_SEC, Math.min(MAX_BRIDGE_SEC, usual * 3));
    bridges.set(track, bridge);
  }
  return bridge;
}

const faceHeights = new WeakMap<FaceTrack, number>();

/** The person's typical face height (the median), 0-1 of the picture: their steady size on stage. */
export function typicalFaceHeight(track: FaceTrack): number {
  let h = faceHeights.get(track);
  if (h === undefined) {
    const sorted = track.samples.map((x) => x.h).sort((a, b) => a - b);
    h = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    faceHeights.set(track, h);
  }
  return h;
}

function pose(track: FaceTrack, i: number): TrackPose {
  const x = track.samples[i];
  return { cx: x.cx, cy: x.cy, w: x.w, h: x.h, roll: x.roll, talking: track.talking[i], eyesShut: track.shut[i], body: x.body };
}

/** The time with the most people on screen at once (the first such moment), for the preview still. */
export function busiestMoment(tracks: readonly FaceTrack[], duration: number): number {
  let bestT = tracks[0]?.firstT ?? 0;
  let best = -1;
  const steps = Math.max(1, Math.min(200, Math.round(duration * 4)));
  for (let i = 0; i <= steps; i++) {
    const t = (duration * i) / steps;
    const n = tracks.filter((tr) => t >= tr.firstT && t <= tr.lastT).length;
    if (n > best) {
      best = n;
      bestT = t;
    }
  }
  return bestT;
}

/** The same track with its talking replaced (e.g. by the sound, for a person whose mouth can't be read). */
export function withTalking(track: FaceTrack, talking: readonly boolean[]): FaceTrack {
  return talking.length === track.samples.length ? { ...track, talking } : track;
}
