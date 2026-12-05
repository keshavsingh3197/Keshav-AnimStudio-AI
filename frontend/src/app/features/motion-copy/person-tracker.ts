/**
 * Keeps each person in a video under one stable id from start to end, so the character cast for
 * "person 1" stays on person 1 even when dancers cross, leave the picture or the camera cuts.
 *
 * The pose model reports the bodies of each frame in no particular order. Per frame this:
 *  1. predicts where every known person should be now (last position + velocity),
 *  2. scores each detected body against each known person: distance from the prediction in body
 *     heights, overlap of their boxes, and how alike their body proportions are,
 *  3. picks the cheapest joint assignment (exhaustive: there are at most a few people per frame),
 *     and starts a new person for any body that matches nobody well enough.
 *
 * A person who has not been seen for a while (left the picture, or the camera cut to another
 * shot) can no longer be matched by position; they are matched by body proportions alone (bone
 * length ratios from the 3D landmarks, which do not change with pose or distance). That cue is
 * weaker than position, so it costs more and only claims a body when it is clearly the best fit.
 *
 * Pure: no DOM, no Angular, no model. Tested in person-tracker.spec.ts.
 */
import { BodyPose, POSE, VISIBLE, WorldPoint } from '../live-camera/motion';

export interface TrackerFrame {
  /** Media time of the frame, seconds. */
  readonly t: number;
  readonly bodies: readonly BodyPose[];
}

export interface TrackerOptions {
  /** A person unseen for longer than this is matched by proportions only, not position. Seconds. */
  readonly maxGapSec?: number;
  /** Most people tracked at once; bodies beyond this in a frame start no new person. */
  readonly maxPeople?: number;
}

export interface PersonSummary {
  readonly id: number;
  readonly firstT: number;
  readonly lastT: number;
  /** Frames this person was detected in. */
  readonly frames: number;
  /** Mean horizontal position in the picture (0 left – 1 right), for ordering people left to right. */
  readonly meanX: number;
}

export interface TrackingResult {
  /** Per frame, per body (same order as the input): the person id, or -1 when the body was dropped. */
  readonly ids: readonly (readonly number[])[];
  readonly people: readonly PersonSummary[];
}

const DEFAULT_MAX_GAP_SEC = 0.75;
const DEFAULT_MAX_PEOPLE = 6;
/** A body farther than this (in body heights) from a person's predicted spot is not that person by position. */
const POSITION_GATE = 1.6;
/** Cost of starting a new person instead of matching a known one. */
const NEW_PERSON_COST = 1.3;
/** Base cost of a proportions-only match, so a position match always wins when there is one. */
const REID_BASE_COST = 0.55;
const REID_WEIGHT = 6;
const SIGNATURE_WEIGHT = 2.5;
/** Proportion samples a person needs before their signature is trusted for re-identification. */
const MIN_SIGNATURE_SAMPLES = 5;
/** Velocity is a running estimate; this much of each new step goes into it. */
const VELOCITY_BLEND = 0.5;

interface Box {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface BodyFeatures {
  readonly cx: number;
  readonly cy: number;
  /** Body height in picture units (never below a small floor, so distances stay finite). */
  readonly scale: number;
  readonly box: Box;
  /** Bone length ratios, or null when too few joints are visible to measure them. */
  readonly signature: readonly number[] | null;
}

interface Person {
  readonly id: number;
  cx: number;
  cy: number;
  vx: number;
  vy: number;
  scale: number;
  box: Box;
  lastT: number;
  firstT: number;
  frames: number;
  sumX: number;
  signature: number[] | null;
  signatureSamples: number;
}

/** Bones measured for the proportion signature, each as a ratio to torso length. */
const BONES: readonly (readonly [number, number])[] = [
  [POSE.leftShoulder, POSE.rightShoulder],
  [POSE.leftHip, POSE.rightHip],
  [POSE.leftShoulder, POSE.leftElbow],
  [POSE.rightShoulder, POSE.rightElbow],
  [POSE.leftElbow, POSE.leftWrist],
  [POSE.rightElbow, POSE.rightWrist],
  [POSE.leftHip, POSE.leftKnee],
  [POSE.rightHip, POSE.rightKnee],
  [POSE.leftKnee, POSE.leftAnkle],
  [POSE.rightKnee, POSE.rightAnkle],
];

function dist3(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function mid3(a: WorldPoint, b: WorldPoint): WorldPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

/**
 * Bone length ratios from the 3D landmarks: pose- and distance-independent, so the same person
 * gives roughly the same numbers in any shot. Null unless the torso and most bones are visible.
 */
export function bodySignature(body: BodyPose): number[] | null {
  const w = body.world;
  if (!w || w.length < 33) return null;
  const seen = (i: number) => (body.points[i]?.v ?? 0) >= VISIBLE;
  const torsoJoints = [POSE.leftShoulder, POSE.rightShoulder, POSE.leftHip, POSE.rightHip];
  if (!torsoJoints.every(seen)) return null;
  const torso = dist3(mid3(w[POSE.leftShoulder], w[POSE.rightShoulder]), mid3(w[POSE.leftHip], w[POSE.rightHip]));
  if (!(torso > 1e-4)) return null;

  const ratios: number[] = [];
  let measured = 0;
  for (const [a, b] of BONES) {
    if (seen(a) && seen(b)) {
      ratios.push(dist3(w[a], w[b]) / torso);
      measured++;
    } else {
      ratios.push(Number.NaN);
    }
  }
  return measured >= 6 ? ratios : null;
}

/** Mean absolute difference over the bones both signatures measured; Infinity when they share fewer than 4. */
export function signatureDistance(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (Number.isNaN(a[i]) || Number.isNaN(b[i])) continue;
    sum += Math.abs(a[i] - b[i]);
    count++;
  }
  return count >= 4 ? sum / count : Number.POSITIVE_INFINITY;
}

/** Centre, size, box and signature of one detected body, from its visible joints. */
export function bodyFeatures(body: BodyPose): BodyFeatures | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let visible = 0;
  for (const p of body.points) {
    if (!p || p.v < VISIBLE || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
    visible++;
  }
  if (visible < 4) return null;

  const ls = body.points[POSE.leftShoulder];
  const rs = body.points[POSE.rightShoulder];
  const lh = body.points[POSE.leftHip];
  const rh = body.points[POSE.rightHip];
  const ok = (p?: { v: number }) => !!p && p.v >= VISIBLE;
  let cx: number;
  let cy: number;
  if (ok(lh) && ok(rh)) {
    cx = (lh.x + rh.x) / 2;
    cy = (lh.y + rh.y) / 2;
  } else if (ok(ls) && ok(rs)) {
    cx = (ls.x + rs.x) / 2;
    cy = (ls.y + rs.y) / 2;
  } else {
    cx = (minX + maxX) / 2;
    cy = (minY + maxY) / 2;
  }
  return {
    cx,
    cy,
    scale: Math.max(0.05, maxY - minY, (maxX - minX) * 0.8),
    box: { minX, minY, maxX, maxY },
    signature: bodySignature(body),
  };
}

function iou(a: Box, b: Box): number {
  const ix = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX));
  const iy = Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));
  const inter = ix * iy;
  const union = (a.maxX - a.minX) * (a.maxY - a.minY) + (b.maxX - b.minX) * (b.maxY - b.minY) - inter;
  return union > 0 ? inter / union : 0;
}

/** Cost of saying body f is person p at time t; Infinity when it cannot be. */
function matchCost(p: Person, f: BodyFeatures, t: number, maxGapSec: number): number {
  const sig = p.signature && p.signatureSamples >= MIN_SIGNATURE_SAMPLES && f.signature
    ? signatureDistance(p.signature, f.signature)
    : Number.POSITIVE_INFINITY;
  const dt = t - p.lastT;

  let position = Number.POSITIVE_INFINITY;
  if (dt <= maxGapSec) {
    const px = p.cx + p.vx * dt;
    const py = p.cy + p.vy * dt;
    const d = Math.hypot(f.cx - px, f.cy - py) / Math.max(p.scale, f.scale);
    if (d <= POSITION_GATE) {
      const sizeChange = Math.abs(Math.log(f.scale / p.scale));
      position = d + (1 - iou(p.box, f.box)) * 0.4 + sizeChange * 0.5 + (Number.isFinite(sig) ? sig * SIGNATURE_WEIGHT : 0);
    }
  }
  const reid = Number.isFinite(sig) ? REID_BASE_COST + sig * REID_WEIGHT : Number.POSITIVE_INFINITY;
  return Math.min(position, reid);
}

/**
 * The cheapest way to give each body a person (or a new person). Exhaustive search: frames hold a
 * handful of bodies at most, so this stays tiny, and unlike greedy matching it gets crossings right.
 */
function bestAssignment(costs: readonly (readonly number[])[], people: number): number[] {
  const bodies = costs.length;
  const choice = new Array<number>(bodies).fill(-1);
  const best = { total: Number.POSITIVE_INFINITY, pick: new Array<number>(bodies).fill(-1) };
  const used = new Array<boolean>(people).fill(false);

  const search = (b: number, total: number) => {
    if (total >= best.total) return;
    if (b === bodies) {
      best.total = total;
      best.pick = [...choice];
      return;
    }
    for (let p = 0; p < people; p++) {
      if (used[p] || !Number.isFinite(costs[b][p])) continue;
      used[p] = true;
      choice[b] = p;
      search(b + 1, total + costs[b][p]);
      used[p] = false;
    }
    choice[b] = -1; // a new person
    search(b + 1, total + NEW_PERSON_COST);
  };
  search(0, 0);
  return best.pick;
}

/** Gives every detected body in every frame a stable person id. Frames must be in time order. */
export function trackPeople(frames: readonly TrackerFrame[], options: TrackerOptions = {}): TrackingResult {
  const maxGapSec = options.maxGapSec ?? DEFAULT_MAX_GAP_SEC;
  const maxPeople = Math.max(1, options.maxPeople ?? DEFAULT_MAX_PEOPLE);
  const people: Person[] = [];
  const ids: number[][] = [];

  for (const frame of frames) {
    const features = frame.bodies.map(bodyFeatures);
    const frameIds = new Array<number>(frame.bodies.length).fill(-1);
    const live = features.map((f, i) => ({ f, i })).filter((x): x is { f: BodyFeatures; i: number } => x.f !== null);

    const costs = live.map(({ f }) => people.map((p) => matchCost(p, f, frame.t, maxGapSec)));
    const pick = bestAssignment(costs, people.length);

    live.forEach(({ f, i }, k) => {
      let person = pick[k] >= 0 ? people[pick[k]] : undefined;
      if (!person) {
        if (people.length >= maxPeople) return; // dropped: more bodies than we follow
        person = {
          id: people.length, cx: f.cx, cy: f.cy, vx: 0, vy: 0, scale: f.scale, box: f.box,
          lastT: frame.t, firstT: frame.t, frames: 0, sumX: 0, signature: null, signatureSamples: 0,
        };
        people.push(person);
      } else {
        const dt = frame.t - person.lastT;
        if (dt > 0 && dt <= maxGapSec) {
          person.vx += ((f.cx - person.cx) / dt - person.vx) * VELOCITY_BLEND;
          person.vy += ((f.cy - person.cy) / dt - person.vy) * VELOCITY_BLEND;
        } else {
          person.vx = 0; // a re-identification after a gap or a cut: the old motion means nothing here
          person.vy = 0;
        }
      }
      person.cx = f.cx;
      person.cy = f.cy;
      person.scale = f.scale;
      person.box = f.box;
      person.lastT = frame.t;
      person.frames++;
      person.sumX += f.cx;
      if (f.signature) {
        const n = Math.min(person.signatureSamples, 30); // running mean over roughly the last 30 samples
        person.signature = person.signature
          ? person.signature.map((v, j) => {
              const s = f.signature![j];
              if (Number.isNaN(s)) return v;
              return Number.isNaN(v) ? s : (v * n + s) / (n + 1);
            })
          : [...f.signature];
        person.signatureSamples++;
      }
      frameIds[i] = person.id;
    });
    ids.push(frameIds);
  }

  return {
    ids,
    people: people.map((p) => ({
      id: p.id, firstT: p.firstT, lastT: p.lastT, frames: p.frames, meanX: p.frames ? p.sumX / p.frames : 0.5,
    })),
  };
}

/**
 * The `count` people to animate: those seen in the most frames, ordered left to right by their
 * mean position so the first cast role goes to whoever is usually on the left.
 */
export function leadPeople(people: readonly PersonSummary[], count: number): PersonSummary[] {
  return [...people]
    .sort((a, b) => b.frames - a.frames || a.firstT - b.firstT)
    .slice(0, Math.max(0, count))
    .sort((a, b) => a.meanX - b.meanX);
}
