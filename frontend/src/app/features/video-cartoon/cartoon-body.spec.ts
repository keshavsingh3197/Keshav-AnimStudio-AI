import { FullJoints, Joints, SpriteRig } from '../motion-copy/sprite-rig';
import { autoBlink, idleJoints, LIMB_LIMITS, limitLimbs } from './cartoon-body';

const REST: FullJoints = {
  head: { x: 50, y: 20 },
  lS: { x: 60, y: 40 }, rS: { x: 40, y: 40 },
  lE: { x: 62, y: 60 }, rE: { x: 38, y: 60 },
  lW: { x: 62, y: 80 }, rW: { x: 38, y: 80 },
  lH: { x: 56, y: 90 }, rH: { x: 44, y: 90 },
  lK: { x: 56, y: 120 }, rK: { x: 44, y: 120 },
  lA: { x: 56, y: 150 }, rA: { x: 44, y: 150 },
};

const angle = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(b.y - a.y, b.x - a.x);

describe('cartoon body', () => {
  it('blinks by itself every few seconds', () => {
    let shut = 0;
    let blinks = 0;
    let was = false;
    for (let t = 0; t < 30; t += 1 / 60) {
      const now = autoBlink(t, 3);
      if (now) shut++;
      if (now && !was) blinks++;
      was = now;
    }
    expect(blinks).toBeGreaterThanOrEqual(6);
    expect(blinks).toBeLessThanOrEqual(12);
    expect(shut / 60 / blinks).toBeLessThan(0.2);
    expect(autoBlink(5, 1)).toBe(autoBlink(5, 1));
  });

  it('moves the hands while talking and keeps the lower body steady', () => {
    const still = idleJoints(REST, 1, false, 0);
    const talking = idleJoints(REST, 1, true, 0);
    const reach = (j: Joints) => Math.hypot(j.rW!.x - REST.rW.x, j.rW!.y - REST.rW.y);
    expect(reach(talking)).toBeGreaterThan(reach(still) + 5);
    expect(Math.abs(angle(talking.lH!, talking.lA!) - angle(REST.lH, REST.lA))).toBeLessThan(0.05);
  });

  it('keeps arms below the face, however high the person raises a hand', () => {
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    // The right arm goes straight up, the hand over the head.
    const up = { ...REST, rE: { x: REST.rS.x, y: REST.rS.y - 40 }, rW: { x: REST.rS.x, y: REST.rS.y - 80 } };
    const out = limitLimbs(up, REST);
    const upper = wrap(angle(out.rS!, out.rE!) - angle(REST.rS, REST.rE));
    expect(Math.abs(upper)).toBeLessThanOrEqual(LIMB_LIMITS.upperArm + 1e-6);
    expect(out.rW!.y).toBeGreaterThan(REST.head.y);
    // A pose inside the limits is left as it is.
    const calm = limitLimbs(REST, REST);
    expect(calm.rW!.x).toBeCloseTo(REST.rW.x, 6);
    expect(calm.lA!.y).toBeCloseTo(REST.lA.y, 6);
  });

  it('moves a big cartoon head (ears, hair) with the head alone when asked', () => {
    const headIndex = (rig: SpriteRig) => rig.bones.findIndex((b) => b.id === 'head');
    const at = (rig: SpriteRig, x: number, y: number) => {
      const w = new Float32Array(rig.bones.length);
      rig.weights(x, y, w, 0);
      return w;
    };
    const rigid = new SpriteRig(REST, { rigidHead: true });
    const loose = new SpriteRig(REST);
    // An ear out at the side of the head, just above the shoulder.
    expect(at(rigid, 28, 30)[headIndex(rigid)]).toBeCloseTo(1, 5);
    expect(at(loose, 28, 30)[headIndex(loose)]).toBeLessThan(0.9);
    // The arms and body below the shoulders are as before.
    expect(Array.from(at(rigid, 38, 70))).toEqual(Array.from(at(loose, 38, 70)));
  });
});
