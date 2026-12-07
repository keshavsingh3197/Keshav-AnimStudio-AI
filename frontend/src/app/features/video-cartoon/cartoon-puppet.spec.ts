import { FullJoints, SpriteRig, V2, skin } from '../motion-copy/sprite-rig';
import {
  PART_IDS, applyAffine, mirrorAffine, mirrorJoints, partOrder, partTransform, partsBounds, posedJoints,
} from './cartoon-puppet';

/** A front-on character, 200 x 400 picture pixels: shoulders at y 160, hips 270, arms hanging. */
const rest: FullJoints = {
  head: { x: 100, y: 75 },
  lS: { x: 140, y: 165 }, rS: { x: 60, y: 165 },
  lE: { x: 150, y: 215 }, rE: { x: 50, y: 215 },
  lW: { x: 152, y: 262 }, rW: { x: 48, y: 262 },
  lH: { x: 120, y: 270 }, rH: { x: 80, y: 270 },
  lK: { x: 120, y: 330 }, rK: { x: 80, y: 330 },
  lA: { x: 120, y: 390 }, rA: { x: 80, y: 390 },
};

const close = (a: V2, b: V2, eps = 1e-6) => {
  expect(a.x).toBeCloseTo(b.x, 5);
  expect(a.y).toBeCloseTo(b.y, 5);
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(eps + 1e-5);
};

/** The right forearm raised: elbow out to the side, hand up by the head. */
function waving(): Partial<FullJoints> {
  return { ...rest, rE: { x: 30, y: 180 }, rW: { x: 30, y: 120 } };
}

describe('puppet part placement', () => {
  it('leaves every part where it is at rest with a 1:1 view', () => {
    const rig = new SpriteRig(rest);
    const xf = rig.pose(rest, { x: 0, y: 0 });
    const view = { k: 1, hip: rig.hipMid, screen: rig.hipMid };
    for (const m of xf.map((x) => partTransform(x, view))) {
      close(applyAffine(m, { x: 12, y: 34 }), { x: 12, y: 34 });
    }
  });

  it('scales the puppet about its hips onto the screen point', () => {
    const rig = new SpriteRig(rest);
    const xf = rig.pose(rest, { x: 0, y: 0 });
    const m = partTransform(xf[PART_IDS.indexOf('head')], { k: 2, hip: rig.hipMid, screen: { x: 500, y: 600 } });
    close(applyAffine(m, rig.hipMid), { x: 500, y: 600 });
    close(applyAffine(m, rest.head), { x: 500 + 2 * (100 - 100), y: 600 + 2 * (75 - 270) });
  });

  it('turns a forearm rigidly about the elbow and keeps the elbow joined to the upper arm', () => {
    const rig = new SpriteRig(rest);
    const xf = rig.pose(waving(), { x: 0, y: 0 });
    const view = { k: 1.5, hip: rig.hipMid, screen: { x: 300, y: 300 } };
    const upper = partTransform(xf[PART_IDS.indexOf('rUA')], view);
    const fore = partTransform(xf[PART_IDS.indexOf('rFA')], view);

    // Both parts put the rest elbow at the same place: no gap opens at the joint.
    close(applyAffine(upper, rest.rE), applyAffine(fore, rest.rE));
    // The hand went up: the rest wrist lands above the elbow, at the forearm's own length.
    const elbow = applyAffine(fore, rest.rE);
    const wrist = applyAffine(fore, rest.rW);
    expect(wrist.y).toBeLessThan(elbow.y);
    expect(Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y)).toBeCloseTo(1.5 * Math.hypot(rest.rW.x - rest.rE.x, rest.rW.y - rest.rE.y), 5);
    // Rigid: the map has no shear or stretch.
    expect(fore.a * fore.d - fore.b * fore.c).toBeCloseTo(1.5 * 1.5, 5);
  });

  it('places parts exactly where the mesh rig puts a vertex owned by the same bone', () => {
    const rig = new SpriteRig(rest);
    const xf = rig.pose(waving(), { x: 0, y: 0 });
    const view = { k: 0.7, hip: rig.hipMid, screen: { x: 210, y: 640 } };
    const b = PART_IDS.indexOf('rFA');
    const weights = new Float32Array(PART_IDS.length);
    weights[b] = 1;
    const p = { x: 40, y: 240 };
    const out = new Float32Array(2);
    skin({ rest: new Float32Array([p.x, p.y]), uv: new Float32Array(2), indices: new Uint16Array(0), weights, bounds: { x: 0, y: 0, w: 1, h: 1 } }, xf, view, out);
    // The mesh works in 32-bit floats.
    const q = applyAffine(partTransform(xf[b], view), p);
    expect(q.x).toBeCloseTo(out[0], 3);
    expect(q.y).toBeCloseTo(out[1], 3);
  });

  it('mirrors a placement about a vertical line', () => {
    const rig = new SpriteRig(rest);
    const xf = rig.pose(waving(), { x: 0, y: 0 });
    const m = partTransform(xf[PART_IDS.indexOf('rFA')], { k: 1, hip: rig.hipMid, screen: { x: 400, y: 500 } });
    const p = applyAffine(m, rest.rW);
    const q = applyAffine(mirrorAffine(m, 420), rest.rW);
    expect(q.x).toBeCloseTo(840 - p.x, 6);
    expect(q.y).toBeCloseTo(p.y, 6);
  });

  it('mirrors the driving joints: x flipped, left and right swapped', () => {
    const m = mirrorJoints({ lW: { x: 3, y: 4 }, head: { x: 1, y: 2 } })!;
    expect(m.rW).toEqual({ x: -3, y: 4 });
    expect(m.lW).toBeUndefined();
    expect(m.head).toEqual({ x: -1, y: 2 });
    expect(mirrorJoints(null)).toBeNull();
  });

  it('finds where each joint lands after the move', () => {
    const rig = new SpriteRig(rest);
    const posed = posedJoints(rest, rig.pose(waving(), { x: 0, y: 0 }));
    expect(posed.rW.y).toBeLessThan(posed.rE.y);
    close(posed.lA, rest.lA);
  });

  it('boxes all the parts', () => {
    expect(partsBounds([{ x: 10, y: 20, w: 30, h: 40 }, { x: 0, y: 50, w: 5, h: 5 }])).toEqual({ x: 0, y: 20, w: 40, h: 40 });
  });
});

describe('puppet layer order', () => {
  const indexOf = (order: string[], id: string) => order.indexOf(id);

  it('puts the arms over the body and each lower limb over its upper limb, front on', () => {
    const order = partOrder('front', rest);
    expect(order).toHaveLength(PART_IDS.length);
    expect(indexOf(order, 'lUA')).toBeGreaterThan(indexOf(order, 'torso'));
    expect(indexOf(order, 'lFA')).toBeGreaterThan(indexOf(order, 'lUA'));
    expect(indexOf(order, 'rSh')).toBeGreaterThan(indexOf(order, 'rTh'));
    expect(indexOf(order, 'head')).toBeGreaterThan(indexOf(order, 'torso'));
  });

  it('puts the far arm behind the body when turned, and the near arm in front', () => {
    // Facing left turns the character's right side away.
    const left = partOrder('left', rest);
    expect(indexOf(left, 'rUA')).toBeLessThan(indexOf(left, 'torso'));
    expect(indexOf(left, 'lUA')).toBeGreaterThan(indexOf(left, 'torso'));
    const right = partOrder('right', rest);
    expect(indexOf(right, 'lUA')).toBeLessThan(indexOf(right, 'torso'));
    expect(indexOf(right, 'rUA')).toBeGreaterThan(indexOf(right, 'torso'));
  });

  it('brings a far arm reaching forward in front of the body, behind the near arm', () => {
    // Facing left, the far (right) hand reaches out to the left at chest height.
    const reaching = { ...rest, rE: { x: 30, y: 200 }, rW: { x: 0, y: 190 } };
    const order = partOrder('left', reaching);
    expect(indexOf(order, 'rFA')).toBeGreaterThan(indexOf(order, 'torso'));
    expect(indexOf(order, 'rFA')).toBeLessThan(indexOf(order, 'lUA'));
  });
});
