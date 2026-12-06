/**
 * Who is talking when the faces can't say. In many clips people stand side-on or are too small for
 * the face model to read their mouths. Then the sound decides *when* someone talks (its loudness,
 * syllable by syllable), and their bodies decide *who*: the person gesturing more is the speaker.
 * It is sticky, so the voice doesn't jump between people on every small move.
 *
 * Also turns a body into a stand-in face (head position and size), so people seen side-on are
 * still followed.
 *
 * Pure. Tested in cartoon-voice.spec.ts.
 */
import { FaceObservation } from '../live-camera/face-tracker';
import { MotionPoint, POSE } from '../live-camera/motion';
import { Joints } from '../motion-copy/sprite-rig';

/** Loudness (root mean square) of each `hop`-second window of mono samples. */
export function loudness(samples: Float32Array, sampleRate: number, hop = 1 / 30): Float32Array {
  const size = Math.max(1, Math.round(sampleRate * hop));
  const out = new Float32Array(Math.ceil(samples.length / size));
  for (let w = 0; w < out.length; w++) {
    let sum = 0;
    const end = Math.min(samples.length, (w + 1) * size);
    for (let i = w * size; i < end; i++) sum += samples[i] * samples[i];
    out[w] = Math.sqrt(sum / Math.max(1, end - w * size));
  }
  return out;
}

/**
 * Mouth open per loudness window: opens on a syllable well above the quiet floor and closes again
 * a little lower, so it flaps with the words and rests in the pauses. All closed for silence.
 */
export function mouthFromLoudness(rms: ArrayLike<number>): boolean[] {
  const sorted = Array.from(rms).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const floor = sorted[Math.floor(sorted.length * 0.2)];
  const peak = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.97))];
  const range = peak - floor;
  if (range < 1e-4) return Array.from(rms, () => false);
  const open = floor + range * 0.3;
  const close = floor + range * 0.2;
  let on = false;
  return Array.from(rms, (v) => {
    on = on ? v > close : v >= open;
    return on;
  });
}

/** What the speaker choice needs from one person over time. */
export interface VoiceTrack {
  readonly id: number;
  readonly samples: readonly { readonly t: number; readonly body: Joints | null }[];
}

const ACTIVITY_WINDOW = 0.8;
/** Another person must gesture this many times more to take the voice over. */
const SWITCH_RATIO = 1.3;
const NEAR_SEC = 0.25;

/**
 * Per person, per sample: is this person talking. `mouth` is per `hop` window from the start of
 * the video (see {@link mouthFromLoudness}).
 */
export function assignVoice(tracks: readonly VoiceTrack[], mouth: readonly boolean[], hop: number): Map<number, boolean[]> {
  const activity = new Map(tracks.map((t) => [t.id, smoothedActivity(t)]));
  const steps = mouth.length;
  const speaker = new Array<number>(steps).fill(-1);
  let current = -1;
  for (let s = 0; s < steps; s++) {
    const t = s * hop;
    let best = -1;
    let bestA = -1;
    let currentA = -1;
    for (const tr of tracks) {
      const a = activityAt(tr, activity.get(tr.id)!, t);
      if (a < 0) continue;
      if (tr.id === current) currentA = a;
      if (a > bestA) {
        bestA = a;
        best = tr.id;
      }
    }
    if (best < 0) {
      speaker[s] = -1;
      continue;
    }
    if (currentA < 0 || (best !== current && bestA > currentA * SWITCH_RATIO + 1e-6)) current = best;
    speaker[s] = current;
  }

  const out = new Map<number, boolean[]>();
  for (const tr of tracks) {
    out.set(tr.id, tr.samples.map((x) => {
      const s = Math.min(steps - 1, Math.max(0, Math.round(x.t / hop)));
      return steps > 0 && mouth[s] && speaker[s] === tr.id;
    }));
  }
  return out;
}

/** How much the person moves (hands, elbows, head) per sample, relative to their size, smoothed. */
function smoothedActivity(track: VoiceTrack): number[] {
  const raw = track.samples.map((x, i) => {
    const prev = track.samples[i - 1];
    if (!prev || !x.body || !prev.body) return 0;
    const dt = Math.max(1 / 60, x.t - prev.t);
    const size = bodySize(x.body);
    let moved = 0;
    for (const name of ['lW', 'rW', 'lE', 'rE', 'head'] as const) {
      const a = x.body[name];
      const b = prev.body[name];
      if (a && b) moved += Math.hypot(a.x - b.x, a.y - b.y);
    }
    return size > 0 ? Math.min(20, moved / size / dt) : 0;
  });
  return track.samples.map((x, i) => {
    let sum = 0;
    let n = 0;
    for (let k = i; k >= 0 && x.t - track.samples[k].t <= ACTIVITY_WINDOW / 2; k--) { sum += raw[k]; n++; }
    for (let k = i + 1; k < raw.length && track.samples[k].t - x.t <= ACTIVITY_WINDOW / 2; k++) { sum += raw[k]; n++; }
    return n ? sum / n : 0;
  });
}

/** The smoothed activity at time t, or -1 when the person isn't on screen then. */
function activityAt(track: VoiceTrack, activity: readonly number[], t: number): number {
  const s = track.samples;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (s[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  let best = -1;
  let bestD = NEAR_SEC;
  for (const i of [lo - 1, lo]) {
    if (i < 0 || i >= s.length) continue;
    const d = Math.abs(s[i].t - t);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  }
  return best < 0 ? -1 : activity[best];
}

function bodySize(j: Joints): number {
  if (j.lS && j.rS && j.lH && j.rH) {
    return Math.hypot((j.lS.x + j.rS.x - j.lH.x - j.rH.x) / 2, (j.lS.y + j.rS.y - j.lH.y - j.rH.y) / 2);
  }
  if (j.lS && j.rS) return Math.hypot(j.lS.x - j.rS.x, j.lS.y - j.rS.y) * 1.5;
  return 0;
}

/**
 * A stand-in face from a body (0-1 picture coordinates), for someone the face model can't see:
 * centred on the nose, sized from the ears, shoulders or torso, whichever reads biggest (a profile
 * hides one ear and narrows the shoulders, but not the torso). Null without a visible nose.
 */
export function faceFromBody(points: readonly MotionPoint[], aspect: number): FaceObservation | null {
  const nose = points[POSE.nose];
  if (!nose || nose.v < 0.5) return null;
  const at = (i: number) => (points[i] && points[i].v >= 0.4 ? { x: points[i].x * aspect, y: points[i].y } : null);
  const dist = (a: { x: number; y: number } | null, b: { x: number; y: number } | null) =>
    a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  const lS = at(POSE.leftShoulder);
  const rS = at(POSE.rightShoulder);
  const lH = at(POSE.leftHip);
  const rH = at(POSE.rightHip);
  const shoulders = lS && rS ? { x: (lS.x + rS.x) / 2, y: (lS.y + rS.y) / 2 } : lS ?? rS;
  const hips = lH && rH ? { x: (lH.x + rH.x) / 2, y: (lH.y + rH.y) / 2 } : lH ?? rH;
  const size = Math.max(
    dist(at(POSE.leftEar), at(POSE.rightEar)) * 1.6,
    dist(lS, rS) * 0.55,
    dist(shoulders, hips) * 0.38,
  );
  if (size <= 0) return null;
  return {
    cx: nose.x, cy: nose.y, w: size / Math.max(0.01, aspect), h: size * 1.25,
    roll: 0, yaw: 0, pitch: 0, mouthOpen: 0, blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
  };
}
