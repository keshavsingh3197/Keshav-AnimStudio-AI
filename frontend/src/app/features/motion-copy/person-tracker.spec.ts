import { BodyPose, MotionPoint, POSE, WorldPoint } from '../live-camera/motion';
import {
  TrackerFrame, bodyFeatures, bodySignature, leadPeople, signatureDistance, trackPeople,
} from './person-tracker';

/** Body build in metres; two people with different builds get different proportion signatures. */
interface Build {
  torso: number;
  shoulders: number;
  hips: number;
  upperArm: number;
  forearm: number;
  thigh: number;
  shin: number;
}

const TALL_LANKY: Build = { torso: 0.5, shoulders: 0.36, hips: 0.26, upperArm: 0.34, forearm: 0.3, thigh: 0.5, shin: 0.48 };
const SHORT_STOCKY: Build = { torso: 0.5, shoulders: 0.5, hips: 0.4, upperArm: 0.24, forearm: 0.2, thigh: 0.34, shin: 0.3 };
const MIDDLE: Build = { torso: 0.5, shoulders: 0.42, hips: 0.32, upperArm: 0.29, forearm: 0.25, thigh: 0.42, shin: 0.39 };

/**
 * A synthetic 33-landmark body standing at (cx, cy) in the picture, `height` picture units tall.
 * `armsUp` raises both arms, to check that pose does not change the signature.
 */
function body(build: Build, cx: number, cy: number, height: number, opts: { armsUp?: boolean; vis?: number } = {}): BodyPose {
  const vis = opts.vis ?? 0.95;
  const world: WorldPoint[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }));
  const set = (i: number, x: number, y: number) => (world[i] = { x, y, z: 0 });
  const arm = opts.armsUp ? -1 : 1;
  set(POSE.leftHip, -build.hips / 2, 0);
  set(POSE.rightHip, build.hips / 2, 0);
  set(POSE.leftShoulder, -build.shoulders / 2, -build.torso);
  set(POSE.rightShoulder, build.shoulders / 2, -build.torso);
  set(POSE.leftElbow, -build.shoulders / 2, -build.torso + arm * build.upperArm);
  set(POSE.rightElbow, build.shoulders / 2, -build.torso + arm * build.upperArm);
  set(POSE.leftWrist, -build.shoulders / 2, -build.torso + arm * (build.upperArm + build.forearm));
  set(POSE.rightWrist, build.shoulders / 2, -build.torso + arm * (build.upperArm + build.forearm));
  set(POSE.leftKnee, -build.hips / 2, build.thigh);
  set(POSE.rightKnee, build.hips / 2, build.thigh);
  set(POSE.leftAnkle, -build.hips / 2, build.thigh + build.shin);
  set(POSE.rightAnkle, build.hips / 2, build.thigh + build.shin);
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) set(i, 0, -build.torso - 0.2); // head

  const top = -build.torso - 0.2;
  const bottom = build.thigh + build.shin;
  const k = height / (bottom - top);
  const points: MotionPoint[] = world.map((w) => ({ x: cx + w.x * k, y: cy + (w.y - (top + bottom) / 2) * k, v: vis }));
  return { points, world };
}

/** Frames at 30 fps from a function giving the bodies at time t. */
function frames(seconds: number, at: (t: number) => BodyPose[], from = 0): TrackerFrame[] {
  const out: TrackerFrame[] = [];
  for (let i = 0; i <= Math.round(seconds * 30); i++) {
    const t = from + i / 30;
    out.push({ t, bodies: at(t) });
  }
  return out;
}

/** The id of the body in a frame whose centre is nearest x. */
function idNear(result: ReturnType<typeof trackPeople>, frameList: TrackerFrame[], index: number, x: number): number {
  const f = frameList[index];
  let best = -1;
  let bestD = Infinity;
  f.bodies.forEach((b, i) => {
    const d = Math.abs(bodyFeatures(b)!.cx - x);
    if (d < bestD) {
      bestD = d;
      best = result.ids[index][i];
    }
  });
  return best;
}

describe('bodySignature', () => {
  it('is the same for one person in different poses and at different distances', () => {
    const standing = bodySignature(body(MIDDLE, 0.5, 0.5, 0.6))!;
    const armsUpFar = bodySignature(body(MIDDLE, 0.2, 0.4, 0.25, { armsUp: true }))!;
    expect(signatureDistance(standing, armsUpFar)).toBeLessThan(1e-9);
  });

  it('tells different builds apart', () => {
    const a = bodySignature(body(TALL_LANKY, 0.5, 0.5, 0.6))!;
    const b = bodySignature(body(SHORT_STOCKY, 0.5, 0.5, 0.6))!;
    expect(signatureDistance(a, b)).toBeGreaterThan(0.1);
  });

  it('is null when the torso is hidden or there are no 3D landmarks', () => {
    const hidden = body(MIDDLE, 0.5, 0.5, 0.6);
    hidden.points[POSE.leftHip] = { ...hidden.points[POSE.leftHip], v: 0.1 };
    expect(bodySignature(hidden)).toBeNull();
    expect(bodySignature({ points: body(MIDDLE, 0.5, 0.5, 0.6).points })).toBeNull();
  });

  it('compares only bones both signatures measured, and needs at least four', () => {
    expect(signatureDistance([1, 2, NaN, 4, 5, 6], [1, 2, 3, NaN, 5, 8])).toBe(0.5);
    expect(signatureDistance([1, NaN, NaN, NaN], [1, 2, 3, 4])).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('bodyFeatures', () => {
  it('centres on the hips and measures the visible height', () => {
    const f = bodyFeatures(body(MIDDLE, 0.3, 0.5, 0.6))!;
    expect(f.cx).toBeCloseTo(0.3, 5);
    expect(f.scale).toBeCloseTo(0.6, 5);
  });

  it('ignores a body with almost nothing visible', () => {
    expect(bodyFeatures(body(MIDDLE, 0.5, 0.5, 0.6, { vis: 0.1 }))).toBeNull();
  });
});

describe('trackPeople', () => {
  it('keeps two people standing still under the same two ids', () => {
    const list = frames(2, () => [body(TALL_LANKY, 0.3, 0.5, 0.5), body(SHORT_STOCKY, 0.7, 0.5, 0.5)]);
    const result = trackPeople(list);
    expect(result.people).toHaveLength(2);
    expect(new Set(result.ids.map((ids) => ids.join(',')))).toEqual(new Set(['0,1']));
  });

  it('follows each dancer through a crossing instead of swapping them', () => {
    // The left dancer walks right while the right one walks left; they pass at t = 1 s.
    const list = frames(2, (t) => {
      const shift = (t / 2) * 0.5;
      // Report them in a different order every other frame, as the pose model may.
      const pair = [body(TALL_LANKY, 0.25 + shift, 0.5, 0.5), body(SHORT_STOCKY, 0.75 - shift, 0.5, 0.5)];
      return Math.round(t * 30) % 2 ? pair.reverse() : pair;
    });
    const result = trackPeople(list);
    const startedLeft = idNear(result, list, 0, 0.25);
    const endedRight = idNear(result, list, list.length - 1, 0.75);
    expect(endedRight).toBe(startedLeft);
    expect(result.people).toHaveLength(2);
  });

  it('recognises a dancer who leaves and comes back somewhere else', () => {
    const before = frames(1, () => [body(TALL_LANKY, 0.3, 0.5, 0.5), body(SHORT_STOCKY, 0.7, 0.5, 0.5)]);
    const away = frames(2, () => [body(SHORT_STOCKY, 0.7, 0.5, 0.5)], 1 + 1 / 30);
    const back = frames(1, () => [body(SHORT_STOCKY, 0.7, 0.5, 0.5), body(TALL_LANKY, 0.85, 0.55, 0.4)], 3 + 2 / 30);
    const list = [...before, ...away, ...back];
    const result = trackPeople(list);
    const lanky = idNear(result, list, 0, 0.3);
    expect(idNear(result, list, list.length - 1, 0.85)).toBe(lanky);
    expect(result.people).toHaveLength(2);
  });

  it('keeps identities across a camera cut that swaps sides and changes the framing', () => {
    const wide = frames(1, () => [body(TALL_LANKY, 0.3, 0.5, 0.4), body(SHORT_STOCKY, 0.7, 0.5, 0.4)]);
    const close = frames(1, () => [body(SHORT_STOCKY, 0.25, 0.55, 0.8), body(TALL_LANKY, 0.75, 0.55, 0.8)], 1 + 1 / 30);
    const list = [...wide, ...close];
    const result = trackPeople(list);
    expect(idNear(result, list, list.length - 1, 0.75)).toBe(idNear(result, list, 0, 0.3));
    expect(idNear(result, list, list.length - 1, 0.25)).toBe(idNear(result, list, 0, 0.7));
    expect(result.people).toHaveLength(2);
  });

  it('gives someone who walks in later a new id', () => {
    const list = [
      ...frames(1, () => [body(TALL_LANKY, 0.3, 0.5, 0.5)]),
      ...frames(1, () => [body(TALL_LANKY, 0.3, 0.5, 0.5), body(MIDDLE, 0.75, 0.5, 0.5)], 1 + 1 / 30),
    ];
    const result = trackPeople(list);
    expect(result.people).toHaveLength(2);
    expect(result.people[1].firstT).toBeGreaterThan(1);
  });

  it('follows no more people than asked, dropping the extra bodies', () => {
    const list = frames(0.5, () => [
      body(TALL_LANKY, 0.2, 0.5, 0.4), body(SHORT_STOCKY, 0.5, 0.5, 0.4), body(MIDDLE, 0.8, 0.5, 0.4),
    ]);
    const result = trackPeople(list, { maxPeople: 2 });
    expect(result.people).toHaveLength(2);
    expect(result.ids[0]).toEqual([0, 1, -1]);
  });

  it('skips bodies with too little visible and handles empty frames', () => {
    const list: TrackerFrame[] = [
      { t: 0, bodies: [] },
      { t: 0.1, bodies: [body(MIDDLE, 0.5, 0.5, 0.5, { vis: 0.1 })] },
    ];
    const result = trackPeople(list);
    expect(result.ids).toEqual([[], [-1]]);
    expect(result.people).toEqual([]);
  });

  it('summarises when and where each person was seen', () => {
    const list = frames(1, () => [body(MIDDLE, 0.4, 0.5, 0.5)]);
    const [person] = trackPeople(list).people;
    expect(person.firstT).toBe(0);
    expect(person.lastT).toBeCloseTo(1, 5);
    expect(person.frames).toBe(31);
    expect(person.meanX).toBeCloseTo(0.4, 5);
  });
});

describe('leadPeople', () => {
  const people = [
    { id: 0, firstT: 0, lastT: 9, frames: 300, meanX: 0.8 },
    { id: 1, firstT: 0, lastT: 1, frames: 20, meanX: 0.1 },
    { id: 2, firstT: 2, lastT: 9, frames: 250, meanX: 0.3 },
  ];

  it('picks the people seen most, ordered left to right', () => {
    expect(leadPeople(people, 2).map((p) => p.id)).toEqual([2, 0]);
  });

  it('copes with asking for more people than there are, or none', () => {
    expect(leadPeople(people, 5).map((p) => p.id)).toEqual([1, 2, 0]);
    expect(leadPeople(people, 0)).toEqual([]);
  });
});
