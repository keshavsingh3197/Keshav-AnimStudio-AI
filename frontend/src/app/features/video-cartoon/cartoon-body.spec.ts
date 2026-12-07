import { BodyPose, POSE } from '../live-camera/motion';
import { FullJoints, Joints, SpriteRig } from '../motion-copy/sprite-rig';
import { autoBlink, blinkStates, bodyForFace, bodyJoints, idleJoints, LIMB_LIMITS, limitLimbs, mixJoints, smoothJoints, withIdle } from './cartoon-body';
import { FaceObservation } from '../live-camera/face-tracker';
import { buildFaceTracks, poseAt } from './cartoon-track';

/** A standing body with its nose at (x, 0.3), arms hanging, in 0-1 picture coordinates. */
function body(x: number): BodyPose {
  const points = Array.from({ length: 33 }, () => ({ x, y: 0.3, v: 1 }));
  const at = (i: number, dx: number, y: number) => (points[i] = { x: x + dx, y, v: 1 });
  at(POSE.nose, 0, 0.3);
  at(POSE.leftEar, 0.02, 0.3);
  at(POSE.rightEar, -0.02, 0.3);
  at(POSE.leftShoulder, 0.06, 0.4);
  at(POSE.rightShoulder, -0.06, 0.4);
  at(POSE.leftElbow, 0.07, 0.5);
  at(POSE.rightElbow, -0.07, 0.5);
  at(POSE.leftWrist, 0.07, 0.6);
  at(POSE.rightWrist, -0.07, 0.6);
  at(POSE.leftHip, 0.04, 0.65);
  at(POSE.rightHip, -0.04, 0.65);
  at(POSE.leftKnee, 0.04, 0.8);
  at(POSE.rightKnee, -0.04, 0.8);
  at(POSE.leftAnkle, 0.04, 0.95);
  at(POSE.rightAnkle, -0.04, 0.95);
  return { points };
}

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
  it('gives each face the body whose nose is on it, and none to a face without one', () => {
    const bodies = [body(0.25), body(0.75)];
    expect(bodyForFace({ cx: 0.74, cy: 0.31, w: 0.1 }, bodies, 1)).toBe(bodies[1]);
    expect(bodyForFace({ cx: 0.5, cy: 0.3, w: 0.1 }, bodies, 1)).toBeNull();
  });

  it('smooths a jittery joint and mixes joints between samples', () => {
    const j = (x: number): Joints => ({ lW: { x, y: 0 } });
    const smooth = smoothJoints([j(0), j(10), j(0), j(10), j(0)], 1);
    expect(smooth[2]!.lW!.x).toBeCloseTo(20 / 3, 5);
    expect(smoothJoints([null, j(4)], 1)[0]).toBeNull();
    expect(mixJoints(j(0), j(10), 0.25)!.lW!.x).toBeCloseTo(2.5, 5);
    expect(mixJoints(null, j(10), 0.2)!.lW!.x).toBe(10);
  });

  it('shuts the eyes on a blink with hysteresis, and blinks by itself every few seconds', () => {
    expect(blinkStates([0, 0.6, 0.4, 0.3, 0.45])).toEqual([false, true, true, false, false]);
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

  it('follows the seen arm and fills the unseen legs from the idle motion', () => {
    const seen = bodyJoints(body(0.5).points, 1);
    delete seen.lK;
    delete seen.lA;
    // The person raises the right forearm straight out to the side.
    seen.rW = { x: seen.rE!.x - 0.1, y: seen.rE!.y };
    const idle = idleJoints(REST, 0, false, 0);
    const out = withIdle(seen, idle);
    expect(angle(out.rE!, out.rW!)).toBeCloseTo(Math.PI, 5);
    expect(angle(out.lH!, out.lK!)).toBeCloseTo(angle(idle.lH!, idle.lK!), 5);
    expect(withIdle(null, idle)).toBe(idle);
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

  it('attaches the matched body to the right person track', () => {
    const face = (cx: number): FaceObservation => ({
      cx, cy: 0.3, w: 0.1, h: 0.12, roll: 0, yaw: 0, pitch: 0, mouthOpen: 0,
      blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
    });
    const frames = Array.from({ length: 60 }, (_, i) => ({ t: i / 30, faces: [face(0.25), face(0.75)], bodies: [body(0.25)] }));
    const tracks = buildFaceTracks(frames, { aspect: 1 });
    const left = tracks.find((t) => t.meanX < 0.5)!;
    const right = tracks.find((t) => t.meanX > 0.5)!;
    expect(poseAt(left, 1)!.body?.lW).toBeDefined();
    expect(poseAt(right, 1)!.body).toBeNull();
  });
});
