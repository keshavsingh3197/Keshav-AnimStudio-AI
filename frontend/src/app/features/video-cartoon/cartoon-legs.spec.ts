import { FullJoints } from '../motion-copy/sprite-rig';
import { legJoints } from './cartoon-legs';
import { chinCut, plainBodyJoints, rgbOf } from './cartoon-plain-body';
import { newPiece, placePiece, wardrobeItem } from './cartoon-wardrobe';

const rest: FullJoints = plainBodyJoints({ x: 100, y: 0, w: 120, h: 120 }, 400).joints;
const len = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, b.y - a.y);

describe('leg poses', () => {
  it('standing leaves the legs as they are', () => {
    const { joints, drop } = legJoints(rest, 'stand');
    expect(joints.lA).toEqual(rest.lA);
    expect(drop).toBe(0);
  });

  it('sitting cross-legged keeps every bone its length and lowers the figure to the floor', () => {
    const { joints, drop } = legJoints(rest, 'sit');
    expect(len(rest.lH, joints.lK!)).toBeCloseTo(len(rest.lH, rest.lK), 6);
    expect(len(joints.lK!, joints.lA!)).toBeCloseTo(len(rest.lK, rest.lA), 6);
    // Knees open out past the hips, each foot folds back toward the middle.
    expect(joints.lK!.x).toBeGreaterThan(rest.lH.x);
    expect(joints.rK!.x).toBeLessThan(rest.rH.x);
    expect(joints.lA!.x).toBeLessThan(joints.lK!.x);
    expect(drop).toBeGreaterThan(0);
    const lowest = Math.max(joints.lK!.y, joints.lA!.y, joints.rK!.y, joints.rA!.y) + drop;
    expect(lowest).toBeCloseTo(Math.max(rest.lA.y, rest.rA.y), 6);
  });
});

describe('plain body', () => {
  it('stands under the head with the character\'s left on the picture\'s right', () => {
    const s = plainBodyJoints({ x: 100, y: 0, w: 120, h: 120 }, 400);
    expect(s.joints.lS.x).toBeGreaterThan(s.joints.rS.x);
    expect(s.joints.lA.x).toBeGreaterThan(s.joints.rA.x);
    expect(s.joints.lS.y).toBeGreaterThan(120 * 0.9);
    expect(s.joints.lA.y).toBeLessThan(400);
    expect(s.floorY).toBe(400);
    // Head, shoulders, hips, knees and ankles go down in that order.
    const ys = [s.joints.head.y, s.joints.lS.y, s.joints.lH.y, s.joints.lK.y, s.joints.lA.y];
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
  });

  it('gives a chest-up picture a whole body, and keeps a tall one from a pin-sized body', () => {
    const short = plainBodyJoints({ x: 0, y: 0, w: 100, h: 100 }, 110);
    expect(short.floorY - short.neckY).toBeCloseTo(150, 6);
    const tall = plainBodyJoints({ x: 0, y: 0, w: 100, h: 100 }, 2000);
    expect(tall.floorY - tall.neckY).toBeCloseTo(320, 6);
  });
});

describe('chin cut', () => {
  const face = (n: number) => Array.from({ length: n }, () => ({ skin: 0.8, width: 60 }));
  it('cuts where a collar wider than the face starts under the chin', () => {
    const rows = [...face(70), { skin: 0.9, width: 30 }, { skin: 0.9, width: 30 }, ...Array.from({ length: 8 }, () => ({ skin: 0.1, width: 90 }))];
    expect(chinCut(rows)).toBe(72);
  });
  it('cuts at the base of the neck, above a V-neck flaring into the shoulders', () => {
    const neck = [{ skin: 0.1, width: 45 }, { skin: 0.5, width: 45 }];
    const flare = [{ skin: 0.55, width: 65 }, { skin: 0.5, width: 85 }, { skin: 0.35, width: 105 }];
    const vest = Array.from({ length: 8 }, () => ({ skin: 0.15, width: 130 }));
    expect(chinCut([...face(70), ...neck, ...flare, ...vest])).toBe(72);
  });
  it('cuts at the neck when only the V-neck edges show at the bottom', () => {
    const neck = [{ skin: 0.1, width: 45 }, { skin: 0.5, width: 43 }];
    const flare = [{ skin: 0.55, width: 65 }, { skin: 0.5, width: 85 }, { skin: 0.35, width: 105 }];
    expect(chinCut([...face(70), ...neck, ...flare])).toBe(72);
  });
  it('keeps a face with nothing under it', () => {
    expect(chinCut(face(80))).toBeNull();
  });
  it('keeps a beard, which narrows as it goes down', () => {
    const rows = [...face(70), ...Array.from({ length: 30 }, (_, i) => ({ skin: 0.05, width: 55 - i }))];
    expect(chinCut(rows)).toBeNull();
  });
  it('reads hex and rgb colours', () => {
    expect(rgbOf('#e9b48a')).toEqual([233, 180, 138]);
    expect(rgbOf('rgb(10, 20, 30)')).toEqual([10, 20, 30]);
    expect(rgbOf('peach')).toBeNull();
  });
});

describe('wardrobe on the plain body', () => {
  it('sizes shoes and trousers to the drawn limbs, not the head-wide shoulders', () => {
    const s = plainBodyJoints({ x: 0, y: 0, w: 200, h: 120 }, 420);
    const frame = { joints: s.joints, eyes: null, head: null, floorY: s.floorY, limbs: { arm: s.arm, leg: s.leg, torso: 100 } };
    const [shoe] = placePiece(newPiece(wardrobeItem('shoes-boots')!), frame);
    expect(shoe.w).toBeCloseTo(s.leg * 1.75, 6);
    const thigh = placePiece(newPiece(wardrobeItem('legs-trousers')!), frame).find((p) => p.part === 'lTh')!;
    expect(thigh.w).toBeCloseTo(s.leg * 1.2, 6);
  });
});
