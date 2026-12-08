/**
 * Video → Cartoon body motion: which body (from the pose model) belongs to which tracked face, the
 * joints between samples, a natural blink, and gentle procedural motion for when the video doesn't
 * show the person's body (a close-up), so a character never stands frozen.
 *
 * Joints are kept in "aspect units": x scaled by the video's width / height and y as 0-1, so the
 * angles between them are the real ones. The rig copies only directions, so the unit doesn't matter.
 *
 * Pure: no DOM, no model. Tested in cartoon-body.spec.ts.
 */
import { BodyPose, MotionPoint, POSE } from '../live-camera/motion';
import { JointName, Joints, V2, readJoints } from '../motion-copy/sprite-rig';

/** A body this many face widths or nearer (nose to face centre) belongs to the face. */
const MATCH_DISTANCE = 1.2;
/** Joints the pose model is less sure about than this are left out. */
const MIN_VISIBLE = 0.5;

/** Pose-model landmark indices of the eyes, used to find a character picture's eyes. */
export const POSE_EYES = { left: 2, right: 5 } as const;

/**
 * The body whose nose is nearest a face, when near enough; null when none is. Bodies are 0-1 picture
 * coordinates; the face is its centre and width, also 0-1.
 */
export function bodyForFace(face: { cx: number; cy: number; w: number }, bodies: readonly BodyPose[], aspect: number): BodyPose | null {
  let best: BodyPose | null = null;
  let bestD = Infinity;
  for (const body of bodies) {
    const nose = body.points[POSE.nose];
    if (!nose) continue;
    const d = Math.hypot((nose.x - face.cx) * aspect, nose.y - face.cy) / Math.max(0.01, face.w * aspect);
    if (d < bestD) {
      bestD = d;
      best = body;
    }
  }
  return bestD <= MATCH_DISTANCE ? best : null;
}

/** The joints of a body in aspect units, only those the model is sure of. */
export function bodyJoints(points: readonly MotionPoint[], aspect: number): Joints {
  return readJoints(points, aspect, 1, MIN_VISIBLE);
}

const NAMES: readonly JointName[] = ['lS', 'rS', 'lE', 'rE', 'lW', 'rW', 'lH', 'rH', 'lK', 'rK', 'lA', 'rA', 'head'];

/**
 * Smooths each joint over its neighbours (`radius` samples each side), which takes out the pose
 * model's frame-to-frame jitter without lagging. Samples without a body stay without one.
 */
export function smoothJoints(list: readonly (Joints | null)[], radius = 2): (Joints | null)[] {
  return list.map((joints, i) => {
    if (!joints) return null;
    const out: Joints = {};
    for (const name of NAMES) {
      if (!joints[name]) continue;
      let x = 0, y = 0, n = 0;
      for (let k = Math.max(0, i - radius); k <= Math.min(list.length - 1, i + radius); k++) {
        const p = list[k]?.[name];
        if (!p) continue;
        x += p.x;
        y += p.y;
        n++;
      }
      out[name] = { x: x / n, y: y / n };
    }
    return out;
  });
}

/** Joints between two samples: each joint both have is mixed, the rest come from the nearer one. */
export function mixJoints(a: Joints | null, b: Joints | null, k: number): Joints | null {
  if (!a || !b) return (k < 0.5 ? a : b) ?? a ?? b;
  const out: Joints = {};
  for (const name of NAMES) {
    const p = a[name];
    const q = b[name];
    if (p && q) out[name] = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
    else if (p || q) out[name] = (k < 0.5 ? p ?? q : q ?? p)!;
  }
  return out;
}

/**
 * Whether the person's eyes are shut in each sample, with hysteresis: shut above 0.5 (the face
 * model's eyeBlink), open again below 0.35.
 */
export function blinkStates(blinks: readonly number[]): boolean[] {
  let shut = false;
  return blinks.map((b) => {
    shut = shut ? b > 0.35 : b >= 0.5;
    return shut;
  });
}

/** How long a natural blink lasts, seconds. */
export const BLINK_SEC = 0.13;

/**
 * A natural blink every 2.5-5 seconds, different per character (`seed`), for when the video's eyes
 * are too small or still for the face model to see a blink. Deterministic, so the preview and the
 * render agree.
 */
export function autoBlink(t: number, seed: number): boolean {
  if (t < 0) return false;
  let start = 0.8 + fract(seed * 0.618) * 2;
  for (let i = 0; i < 10_000 && start <= t; i++) {
    if (t < start + BLINK_SEC) return true;
    start += 2.5 + fract(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) * 2.5;
  }
  return false;
}

function fract(x: number): number {
  return x - Math.floor(x);
}

/**
 * Procedural motion on the character's own rest joints, for when the video shows no body: breathing,
 * a slight sway, and (while talking) hands that gesture like someone explaining. Joints are in the
 * rest picture's pixels; only their directions drive the rig.
 */
export function idleJoints(rest: Record<JointName, V2>, t: number, talking: boolean, seed: number): Joints {
  const phase = seed * 1.7;
  const swing = (amp: number, speed: number, off: number) => amp * Math.sin(t * speed + phase + off);
  const turn = (pivot: V2, p: V2, a: number): V2 => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const dx = p.x - pivot.x;
    const dy = p.y - pivot.y;
    return { x: pivot.x + c * dx - s * dy, y: pivot.y + s * dx + c * dy };
  };

  // Talking: the hands move in a loose rhythm, the right more than the left. Gentle: a cartoon
  // picture's short arms rest against its body, and big swings warp it.
  const lUpper = swing(0.04, 1.3, 0) + (talking ? -0.12 + swing(0.06, 3.1, 1) : 0);
  const rUpper = -swing(0.04, 1.3, 0.5) + (talking ? 0.18 + swing(0.08, 3.7, 2) : 0);
  const lFore = lUpper + (talking ? -0.3 + swing(0.12, 4.3, 3) : swing(0.04, 1.1, 1));
  const rFore = rUpper + (talking ? 0.45 + swing(0.16, 5.1, 4) : -swing(0.04, 1.1, 2));

  const lE = turn(rest.lS, rest.lE, lUpper);
  const rE = turn(rest.rS, rest.rE, rUpper);
  const lW = turn(lE, { x: lE.x + rest.lW.x - rest.lE.x, y: lE.y + rest.lW.y - rest.lE.y }, lFore);
  const rW = turn(rE, { x: rE.x + rest.rW.x - rest.rE.x, y: rE.y + rest.rW.y - rest.rE.y }, rFore);

  // The torso and head sway a little; a slow weight shift moves the knees.
  const shMid = { x: (rest.lS.x + rest.rS.x) / 2, y: (rest.lS.y + rest.rS.y) / 2 };
  const sway = swing(0.025, 0.9, 0);
  const head = turn(shMid, rest.head, swing(0.05, 1.6, 0.3) + (talking ? swing(0.05, 4.7, 1.2) : 0));
  const shift = swing(0.03, 0.7, 2);

  return {
    lS: turn(shMid, rest.lS, sway), rS: turn(shMid, rest.rS, sway),
    lH: rest.lH, rH: rest.rH,
    lE, rE, lW, rW, head,
    lK: turn(rest.lH, rest.lK, shift), rK: turn(rest.rH, rest.rK, shift),
    lA: turn(rest.lH, rest.lA, shift), rA: turn(rest.rH, rest.rA, shift),
  };
}

/**
 * Fills in what the video doesn't show (legs out of frame, a hidden arm) from the idle motion, so
 * the lower body still moves naturally while the arms follow the person. Works bone by bone: each
 * bone's direction comes from the video when both its ends are seen, otherwise from the idle motion.
 * The two are in different units, which is fine because the rig reads only directions.
 */
export function withIdle(seen: Joints | null, idle: Joints): Joints {
  if (!seen) return idle;
  const torso = seen.lS && seen.rS && seen.lH && seen.rH ? seen : idle;
  const out: Joints = { lS: torso.lS, rS: torso.rS, lH: torso.lH, rH: torso.rH };
  const dir = (from: JointName, to: JointName): V2 => {
    const src = seen[from] && seen[to] ? seen : idle;
    return { x: src[to]!.x - src[from]!.x, y: src[to]!.y - src[from]!.y };
  };
  const chain = (a: JointName, b: JointName, c: JointName) => {
    const vb = dir(a, b);
    out[b] = { x: out[a]!.x + vb.x, y: out[a]!.y + vb.y };
    const vc = dir(b, c);
    out[c] = { x: out[b]!.x + vc.x, y: out[b]!.y + vc.y };
  };
  chain('lS', 'lE', 'lW');
  chain('rS', 'rE', 'rW');
  chain('lH', 'lK', 'lA');
  chain('rH', 'rK', 'rA');

  const mid = (j: Joints): V2 => ({ x: (j.lS!.x + j.rS!.x) / 2, y: (j.lS!.y + j.rS!.y) / 2 });
  const headSrc = seen.head && seen.lS && seen.rS ? seen : idle;
  const from = mid(headSrc);
  const base = mid(out);
  out.head = { x: base.x + headSrc.head!.x - from.x, y: base.y + headSrc.head!.y - from.y };
  return out;
}

/**
 * How far each bone may turn from the character's rest pose, in radians (forearms and shins measured
 * from their upper bone). Cartoon characters have big heads and short arms: copying a person who
 * raises a hand to their face would put the cartoon's hand (and the picture pixels the arm carries)
 * over its eyes, so arms swing and gesture but stay below the face.
 */
export const LIMB_LIMITS: LimbLimits = { upperArm: 0.7, forearm: 0.6, thigh: 0.3, shin: 0.35, head: 0.3, torso: 0.18 };

export interface LimbLimits {
  readonly upperArm: number;
  readonly forearm: number;
  readonly thigh: number;
  readonly shin: number;
  readonly head: number;
  readonly torso: number;
}

/**
 * For parts cut automatically and never checked: the arms gesture (rigid pieces, so nothing
 * stretches) but not as far as a checked rig, so the joins stay hidden; the
 * legs and torso stand still (trousers are cut in two down the middle). Parts that would crack the
 * picture don't turn at all (PuppetViewArt.locked).
 */
export const GENTLE_LIMITS: LimbLimits = { upperArm: 0.55, forearm: 0.6, thigh: 0, shin: 0, head: 0.05, torso: 0.04 };

/** For a gentle puppet whose arms were drawn as one with the shirt: they gesture, but less far, so the filled body behind shows little. */
export const LINED_LIMITS: LimbLimits = { ...GENTLE_LIMITS, upperArm: 0.32, forearm: 0.4 };

/**
 * The driver joints with every bone kept inside `LIMB_LIMITS` of the rest pose (`rest`, in the
 * picture's pixels). Directions only, like the rig: the driver keeps its own bone lengths. Torso turns
 * are allowed and the limbs are measured from the turned torso.
 */
export function limitLimbs(driver: Joints, rest: Record<JointName, V2>, LIMITS: LimbLimits = LIMB_LIMITS): Joints {
  const out: Joints = { ...driver };
  const ang = (a: V2, b: V2) => Math.atan2(b.y - a.y, b.x - a.x);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  const mid = (a: V2, b: V2): V2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  // The torso leans a little at most (a deep lean shears the trousers); the shoulders turn back about the hips.
  let torso = 0;
  if (driver.lS && driver.rS && driver.lH && driver.rH) {
    const hips = mid(driver.lH, driver.rH);
    const seen = wrap(ang(hips, mid(driver.lS, driver.rS)) - ang(mid(rest.lH, rest.rH), mid(rest.lS, rest.rS)));
    torso = clamp(seen, LIMITS.torso);
    const back = torso - seen;
    if (Math.abs(back) > 1e-6) {
      const c = Math.cos(back);
      const s = Math.sin(back);
      const turn = (p: V2): V2 => ({ x: hips.x + c * (p.x - hips.x) - s * (p.y - hips.y), y: hips.y + s * (p.x - hips.x) + c * (p.y - hips.y) });
      out.lS = turn(driver.lS);
      out.rS = turn(driver.rS);
    }
  }

  // Re-aims one bone: its turn from rest (beyond `base`) is clamped; returns the turn it ends with.
  const bone = (from: JointName, to: JointName, base: number, max: number): number => {
    const a = out[from];
    const b = driver[to];
    if (!a || !b || !driver[from]) return base;
    const length = Math.hypot(b.x - driver[from]!.x, b.y - driver[from]!.y);
    const turn = base + clamp(wrap(ang(driver[from]!, b) - ang(rest[from], rest[to]) - base), max);
    const dir = ang(rest[from], rest[to]) + turn;
    out[to] = { x: a.x + Math.cos(dir) * length, y: a.y + Math.sin(dir) * length };
    return turn;
  };
  for (const [s, e, w] of [['lS', 'lE', 'lW'], ['rS', 'rE', 'rW']] as const) {
    bone(e, w, bone(s, e, torso, LIMITS.upperArm), LIMITS.forearm);
  }
  for (const [h, k, a] of [['lH', 'lK', 'lA'], ['rH', 'rK', 'rA']] as const) {
    bone(k, a, bone(h, k, torso, LIMITS.thigh), LIMITS.shin);
  }
  if (driver.head && out.lS && out.rS && driver.lS && driver.rS) {
    const from = mid(out.lS, out.rS);
    const seenFrom = mid(driver.lS, driver.rS);
    const length = Math.hypot(driver.head.x - seenFrom.x, driver.head.y - seenFrom.y);
    const restDir = ang(mid(rest.lS, rest.rS), rest.head);
    const dir = restDir + torso + clamp(wrap(ang(seenFrom, driver.head) - restDir - torso), LIMITS.head);
    out.head = { x: from.x + Math.cos(dir) * length, y: from.y + Math.sin(dir) * length };
  }
  return out;
}
