/**
 * Layered puppet maths: a character made of separate part pictures (head, torso, upper and lower
 * arms, upper and lower legs), each turning rigidly about its joint, as in cut-out animation. A hand
 * then moves without dragging the clothes beside it, which one warped picture can't do.
 *
 * Parts are named after the sprite rig's bones and move by its bone moves (SpriteRig.pose), so a
 * puppet copies the person's motion exactly as the mesh rig does. Everything here is in a view's own
 * pixel space ("puppet space") until `partTransform` puts it on the canvas.
 *
 * Pure: no DOM. Tested in cartoon-puppet.spec.ts.
 */
import { BoneId, BoneXform, FullJoints, JointName, Joints, V2, View } from '../motion-copy/sprite-rig';

/** Which way a character looks: at the camera, or turned three-quarters to the picture's left or right. */
export type PuppetFacing = 'front' | 'left' | 'right';

/** Every part, in the order the sprite rig lists its bones. */
export const PART_IDS: readonly BoneId[] = ['torso', 'head', 'lUA', 'lFA', 'rUA', 'rFA', 'lTh', 'lSh', 'rTh', 'rSh'];

/** The joint each part turns about (its pivot) and the joint at its far end. */
export const PART_JOINTS: Record<BoneId, { readonly pivot: JointName | 'hipMid' | 'shMid'; readonly end: JointName | 'shMid' }> = {
  torso: { pivot: 'hipMid', end: 'shMid' },
  head: { pivot: 'shMid', end: 'head' },
  lUA: { pivot: 'lS', end: 'lE' },
  lFA: { pivot: 'lE', end: 'lW' },
  rUA: { pivot: 'rS', end: 'rE' },
  rFA: { pivot: 'rE', end: 'rW' },
  lTh: { pivot: 'lH', end: 'lK' },
  lSh: { pivot: 'lK', end: 'lA' },
  rTh: { pivot: 'rH', end: 'rK' },
  rSh: { pivot: 'rK', end: 'rA' },
};

/** The part a part hangs from (null for the torso, the root). */
export const PART_PARENT: Record<BoneId, BoneId | null> = {
  torso: null, head: 'torso', lUA: 'torso', rUA: 'torso', lFA: 'lUA', rFA: 'rUA', lTh: 'torso', rTh: 'torso', lSh: 'lTh', rSh: 'rTh',
};

/** A joint, or the mid-points between the hips and between the shoulders. */
export function jointAt(j: FullJoints, name: JointName | 'hipMid' | 'shMid'): V2 {
  if (name === 'hipMid') return mid(j.lH, j.rH);
  if (name === 'shMid') return mid(j.lS, j.rS);
  return j[name];
}

/** A 2D affine map, as canvas `setTransform(a, b, c, d, e, f)` takes it: x' = a x + c y + e, y' = b x + d y + f. */
export interface Affine {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

/**
 * Where a part's picture goes on the canvas: turned by its bone move (about the bone's rest start
 * `a0`, which lands on `a1`), then scaled by the view about the rest hips onto `view.screen`. The
 * same map `skin()` applies to a vertex wholly owned by one bone, so parts and mesh agree.
 */
export function partTransform(xf: BoneXform, view: View): Affine {
  const k = view.k;
  return {
    a: k * xf.cos,
    b: k * xf.sin,
    c: -k * xf.sin,
    d: k * xf.cos,
    e: view.screen.x + k * (xf.a1.x - view.hip.x - (xf.cos * xf.a0.x - xf.sin * xf.a0.y)),
    f: view.screen.y + k * (xf.a1.y - view.hip.y - (xf.sin * xf.a0.x + xf.cos * xf.a0.y)),
  };
}

export function applyAffine(m: Affine, p: V2): V2 {
  return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}

/** The map followed by a mirror about the vertical line x = axis (a right-facing view drawn from a left-facing one). */
export function mirrorAffine(m: Affine, axis: number): Affine {
  return { a: -m.a, b: m.b, c: -m.c, d: m.d, e: 2 * axis - m.e, f: m.f };
}

const SWAP: Record<JointName, JointName> = {
  lS: 'rS', rS: 'lS', lE: 'rE', rE: 'lE', lW: 'rW', rW: 'lW', lH: 'rH', rH: 'lH', lK: 'rK', rK: 'lK', lA: 'rA', rA: 'lA', head: 'head',
};

/**
 * The person's joints as seen in a mirror (x negated, left and right swapped). Drives a puppet that
 * is drawn mirrored, so the cartoon still lifts the hand on the same side of the screen as the
 * person. Directions only matter to the rig, so no axis is needed.
 */
export function mirrorJoints(j: Joints | null): Joints | null {
  if (!j) return null;
  const out: Joints = {};
  for (const name of Object.keys(j) as JointName[]) {
    const p = j[name];
    if (p) out[SWAP[name]] = { x: -p.x, y: p.y };
  }
  return out;
}

/** Where a puppet-space point on a part ends up after its bone move (still in puppet space). */
export function movedBy(p: V2, xf: BoneXform): V2 {
  const dx = p.x - xf.a0.x;
  const dy = p.y - xf.a0.y;
  return { x: xf.cos * dx - xf.sin * dy + xf.a1.x, y: xf.sin * dx + xf.cos * dy + xf.a1.y };
}

/** Each joint after the bone moves (puppet space), from the rest joints and the moves in PART_IDS order. */
export function posedJoints(rest: FullJoints, xf: readonly BoneXform[]): FullJoints {
  const by = (id: BoneId) => xf[PART_IDS.indexOf(id)];
  return {
    lS: movedBy(rest.lS, by('torso')), rS: movedBy(rest.rS, by('torso')),
    lH: movedBy(rest.lH, by('torso')), rH: movedBy(rest.rH, by('torso')),
    lE: movedBy(rest.lE, by('lUA')), rE: movedBy(rest.rE, by('rUA')),
    lW: movedBy(rest.lW, by('lFA')), rW: movedBy(rest.rW, by('rFA')),
    lK: movedBy(rest.lK, by('lTh')), rK: movedBy(rest.rK, by('rTh')),
    lA: movedBy(rest.lA, by('lSh')), rA: movedBy(rest.rA, by('rSh')),
    head: movedBy(rest.head, by('head')),
  };
}

/**
 * The order to draw the parts, back to front.
 *
 * Front view: legs, torso, head, then both arms over the body (hands in front of the face when
 * they come up, as when someone gestures). Each lower limb goes over its upper limb, so the round
 * end cut around the elbow or knee hides the joint.
 *
 * Three-quarter view (facing `left` turns the character's right side away from us, `right` its
 * left): the far arm and leg go behind the torso and the near ones in front, except a far arm
 * reaching forward (its hand lifted to chest height and ahead of its shoulder, towards where the
 * character looks): that one comes in front of the body, still behind the near arm, as when someone talking
 * gestures at the person they face.
 */
export function partOrder(facing: PuppetFacing, posed: FullJoints): BoneId[] {
  const legs: BoneId[] = ['lTh', 'lSh', 'rTh', 'rSh'];
  if (facing === 'front') return [...legs, 'torso', 'head', 'lUA', 'lFA', 'rUA', 'rFA'];

  const far = facing === 'left' ? 'r' : 'l';
  const near = far === 'r' ? 'l' : 'r';
  const arm = (s: string): BoneId[] => [`${s}UA` as BoneId, `${s}FA` as BoneId];
  const leg = (s: string): BoneId[] => [`${s}Th` as BoneId, `${s}Sh` as BoneId];

  // Reaching: the far hand lifted to chest height and out ahead of its own shoulder (hanging at
  // rest it is low, by the hips, even though a turned body puts the far shoulder ahead).
  const forward = facing === 'left' ? -1 : 1;
  const chest = mid(posed.lS, posed.rS);
  const hips = mid(posed.lH, posed.rH);
  const wrist = far === 'r' ? posed.rW : posed.lW;
  const shoulder = far === 'r' ? posed.rS : posed.lS;
  const shoulderWidth = Math.max(1, Math.hypot(posed.lS.x - posed.rS.x, posed.lS.y - posed.rS.y));
  const reaching = wrist.y < chest.y + (hips.y - chest.y) * 0.6 && (wrist.x - shoulder.x) * forward > shoulderWidth * 0.25;

  return reaching
    ? [...leg(far), ...leg(near), 'torso', 'head', ...arm(far), ...arm(near)]
    : [...arm(far), ...leg(far), ...leg(near), 'torso', 'head', ...arm(near)];
}

/** The rest outline of a puppet: the box holding all its parts, in puppet space. */
export function partsBounds(parts: readonly { readonly x: number; readonly y: number; readonly w: number; readonly h: number }[]): { x: number; y: number; w: number; h: number } {
  if (parts.length === 0) return { x: 0, y: 0, w: 1, h: 1 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of parts) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x + p.w);
    y1 = Math.max(y1, p.y + p.h);
  }
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}

function mid(a: V2, b: V2): V2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
