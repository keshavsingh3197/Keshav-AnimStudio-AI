/**
 * Leg poses for a front view: standing, and sitting cross-legged (the seated posture of a sage, a
 * devotee at puja, a storyteller), each leg's thigh and shin turned as rigid parts so clothes and
 * shoes stay pinned to them. Pure; tested in cartoon-legs.spec.ts.
 */
import { JointName, Joints, V2 } from '../motion-copy/sprite-rig';

export type LegPose = 'stand' | 'sit';

export interface PosedLegs {
  /** The knees and ankles (the rest of the body's joints are left to whoever drives the arms). */
  readonly joints: Joints;
  /** How far the whole figure goes down so it sits on the floor, in the rest picture's pixels. */
  readonly drop: number;
}

/** How far each thigh turns out from hanging straight down when sitting cross-legged, radians. */
const SIT_THIGH = 1.2;
/** The shins' tilt below the horizontal as they fold back in under the other knee, radians. */
const SIT_SHIN = 0.22;

const dist = (a: V2, b: V2) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * The legs in `pose` from the rest joints (picture pixels). Sitting keeps every bone its rest
 * length: the thighs open out, the shins fold back across, and `drop` lowers the figure until the
 * lowest knee or foot touches where the feet stood.
 */
export function legJoints(rest: Record<JointName, V2>, pose: LegPose): PosedLegs {
  if (pose === 'stand') return { joints: { lK: rest.lK, rK: rest.rK, lA: rest.lA, rA: rest.rA }, drop: 0 };
  const out: Joints = {};
  let lowest = -Infinity;
  for (const side of ['l', 'r'] as const) {
    const H = rest[`${side}H`], K = rest[`${side}K`], A = rest[`${side}A`];
    // The character's left is on the picture's right: that thigh opens toward +x.
    const outward = side === 'l' ? 1 : -1;
    const thigh = dist(H, K), shin = dist(K, A);
    const thighAngle = Math.PI / 2 - outward * SIT_THIGH;
    const knee = { x: H.x + thigh * Math.cos(thighAngle), y: H.y + thigh * Math.sin(thighAngle) };
    const shinAngle = outward > 0 ? Math.PI - SIT_SHIN : SIT_SHIN;
    const ankle = { x: knee.x + shin * Math.cos(shinAngle), y: knee.y + shin * Math.sin(shinAngle) };
    out[`${side}K`] = knee;
    out[`${side}A`] = ankle;
    lowest = Math.max(lowest, knee.y, ankle.y);
  }
  const floor = Math.max(rest.lA.y, rest.rA.y);
  return { joints: out, drop: Math.max(0, floor - lowest) };
}
