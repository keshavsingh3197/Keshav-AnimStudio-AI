/**
 * Video → Cartoon body motion: a natural blink, gentle idle motion so a character never stands
 * frozen, and how far each bone may turn from the rest pose. The acting on top of it is in
 * cartoon-act.ts.
 *
 * Pure: no DOM, no model. Tested in cartoon-body.spec.ts.
 */
import { JointName, Joints, V2 } from '../motion-copy/sprite-rig';

/** Pose-model landmark indices of the eyes, used to find a character picture's eyes. */
export const POSE_EYES = { left: 2, right: 5 } as const;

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
