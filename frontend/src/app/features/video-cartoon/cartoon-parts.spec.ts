import { FullJoints } from '../motion-copy/sprite-rig';
import { PartLayer, crackingParts, labelOf, labelParts, layerFrom, outlineSeams, paintLabels, partLayers, settleShoulders } from './cartoon-parts';
import { withoutLocked } from './cartoon-puppet-draw';

const W = 200, H = 400;
const inRect = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/**
 * A flat-colour kid: skin head, blue shirt (torso), skin arms hanging at the sides with the right
 * hand resting on the brown trousers, two trouser legs. Dark outline between the shirt and trousers.
 */
function kid(): Uint8ClampedArray {
  const px = new Uint8ClampedArray(W * H * 4);
  const set = (x: number, y: number, c: readonly number[]) => px.set([...c, 255], (y * W + x) * 4);
  const skin = [240, 200, 160], shirt = [40, 90, 220], trousers = [140, 90, 50], line = [20, 20, 20];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (Math.hypot(x - 100, y - 75) < 70) set(x, y, skin);
      else if (inRect(x, y, 60, 160, 140, 269)) set(x, y, shirt);
      else if (y === 270 && inRect(x, y, 60, 270, 140, 270)) set(x, y, line);
      else if (inRect(x, y, 66, 271, 94, 395) || inRect(x, y, 106, 271, 134, 395) || inRect(x, y, 66, 271, 134, 300)) set(x, y, trousers);
      if (inRect(x, y, 40, 160, 56, 262) || inRect(x, y, 144, 160, 160, 262)) set(x, y, skin);
      // The right hand rests over the shirt's edge (an arm across the body).
      if (inRect(x, y, 56, 240, 70, 262)) set(x, y, skin);
    }
  }
  // Cartoon art outlines its parts: a dark line round the right arm and hand.
  const arm = (x: number, y: number) => inRect(x, y, 40, 160, 56, 262) || inRect(x, y, 56, 240, 70, 262);
  for (let y = 159; y <= 263; y++) {
    for (let x = 39; x <= 71; x++) {
      if (!arm(x, y) && (arm(x - 1, y) || arm(x + 1, y) || arm(x, y - 1) || arm(x, y + 1))) set(x, y, line);
    }
  }
  return px;
}

const joints: FullJoints = {
  head: { x: 100, y: 75 },
  lS: { x: 150, y: 168 }, rS: { x: 50, y: 168 },
  lE: { x: 152, y: 212 }, rE: { x: 48, y: 212 },
  lW: { x: 152, y: 255 }, rW: { x: 50, y: 255 },
  lH: { x: 120, y: 272 }, rH: { x: 80, y: 272 },
  lK: { x: 120, y: 330 }, rK: { x: 80, y: 330 },
  lA: { x: 120, y: 390 }, rA: { x: 80, y: 390 },
};

const at = (labels: Uint8Array, x: number, y: number) => labels[y * W + x];

describe('cutting a character into parts', () => {
  const rgba = kid();
  const labels = labelParts(rgba, W, H, joints);

  it('labels the head, torso, arms and legs', () => {
    expect(at(labels, 100, 60)).toBe(labelOf('head'));
    expect(at(labels, 100, 200)).toBe(labelOf('torso'));
    expect(at(labels, 152, 180)).toBe(labelOf('lUA'));
    expect(at(labels, 152, 250)).toBe(labelOf('lFA'));
    expect(at(labels, 48, 250)).toBe(labelOf('rFA'));
    expect(at(labels, 120, 310)).toBe(labelOf('lTh'));
    expect(at(labels, 80, 380)).toBe(labelOf('rSh'));
    expect(at(labels, 5, 5)).toBe(0);
  });

  it('cuts each part to its own box, placed where it was', () => {
    const layers = partLayers(rgba, W, H, joints, labels);
    const ids = layers.map((l) => l.id);
    expect(ids).toEqual(expect.arrayContaining(['head', 'torso', 'lUA', 'lFA', 'rUA', 'rFA', 'lTh', 'lSh', 'rTh', 'rSh']));
    const head = layers.find((l) => l.id === 'head')!;
    expect(head.x).toBeLessThanOrEqual(31);
    expect(head.x + head.w).toBeGreaterThanOrEqual(169);
    const px = (l: PartLayer, x: number, y: number) => Array.from(l.rgba.subarray(((y - l.y) * l.w + x - l.x) * 4, ((y - l.y) * l.w + x - l.x) * 4 + 4));
    expect(px(head, 100, 60)).toEqual([240, 200, 160, 255]);
  });

  it('fills the shirt where the hand covered it, in the shirt colour', () => {
    const torso = partLayers(rgba, W, H, joints, labels).find((l) => l.id === 'torso')!;
    const o = ((250 - torso.y) * torso.w + (64 - torso.x)) * 4;
    expect(Array.from(torso.rgba.subarray(o, o + 4))).toEqual([40, 90, 220, 255]);
  });

  it('gives a forearm a disc of the upper arm round the elbow, to hide the joint', () => {
    const fore = partLayers(rgba, W, H, joints, labels).find((l) => l.id === 'lFA')!;
    const upperOnly = labels.findIndex((l, i) => l === labelOf('lUA') && Math.hypot((i % W) - 152, Math.floor(i / W) - 212) < 5);
    expect(upperOnly).toBeGreaterThan(0);
    const x = upperOnly % W, y = Math.floor(upperOnly / W);
    expect(fore.rgba[((y - fore.y) * fore.w + x - fore.x) * 4 + 3]).toBe(255);
  });

  it('cuts the open-mouth head through the same shape', () => {
    const head = partLayers(rgba, W, H, joints, labels).find((l) => l.id === 'head')!;
    const open = new Uint8ClampedArray(rgba.length).fill(9);
    const cut = layerFrom(open, W, head);
    expect(cut.x).toBe(head.x);
    const o = ((60 - head.y) * head.w + 100 - head.x) * 4;
    expect(cut.rgba[o]).toBe(9);
    expect(cut.rgba[3]).toBe(0);
  });

  it('paints labels only where the picture has pixels', () => {
    const copy = labels.slice();
    paintLabels(copy, rgba, W, H, 152, 180, 4, labelOf('torso'));
    expect(at(copy, 152, 180)).toBe(labelOf('torso'));
    paintLabels(copy, rgba, W, H, 5, 5, 4, labelOf('torso'));
    expect(at(copy, 5, 5)).toBe(0);
  });
});

describe('settling shoulders', () => {
  it('moves a shoulder found at the collar out over its hanging elbow', () => {
    const narrow = { ...joints, lS: { x: 112, y: 168 }, rS: { x: 88, y: 168 } };
    const s = settleShoulders(narrow);
    expect(s.lS.x).toBeGreaterThan(140);
    expect(s.rS.x).toBeLessThan(60);
    expect(s.lS.y).toBe(168);
  });

  it('leaves shoulders alone when they are already over the arms, or the arm is raised', () => {
    expect(settleShoulders(joints).lS).toEqual(joints.lS);
    const raised = { ...joints, lS: { x: 112, y: 168 }, lE: { x: 170, y: 140 } };
    expect(settleShoulders(raised).lS).toEqual(raised.lS);
  });

  it('locks an arm cut out of a shirt of the same colour, and lets an outlined forearm turn', () => {
    const clean = kid();
    const plain = crackingParts(clean, W, H, joints, labelParts(clean, W, H, joints));
    // The outlined skin forearms turn freely; the trousers, cut in two down the middle, don't.
    expect(plain.has('rFA')).toBe(false);
    expect(plain.has('lFA')).toBe(false);
    expect(plain.has('lTh')).toBe(true);
    expect(plain.has('torso')).toBe(false);

    // The left arm drawn as one with the shirt: shirt colour, touching it, no line between.
    const px = kid();
    for (let y = 160; y <= 262; y++) for (let x = 141; x <= 160; x++) px.set([40, 90, 220, 255], (y * W + x) * 4);
    const locked = crackingParts(px, W, H, joints, labelParts(px, W, H, joints));
    expect(locked.has('lFA')).toBe(true);
    expect(locked.has('rFA')).toBe(false);
  });

  it('draws in the line an arm cut out of the shirt is missing, along its edge with the body', () => {
    const px = kid();
    for (let y = 160; y <= 262; y++) for (let x = 141; x <= 160; x++) px.set([40, 90, 220, 255], (y * W + x) * 4);
    const labels = labelParts(px, W, H, joints);
    const layers = partLayers(px, W, H, joints, labels);
    const lined = outlineSeams(layers, W, H, joints, labels, ['lFA']);
    const before = layers.find((l) => l.id === 'lFA')!;
    const after = lined.find((l) => l.id === 'lFA')!;
    let darker = 0;
    for (let o = 0; o < before.rgba.length; o += 4) if (after.rgba[o + 2] < before.rgba[o + 2]) darker++;
    expect(darker).toBeGreaterThan(5);
    // Other parts are untouched.
    expect(lined.find((l) => l.id === 'rFA')).toBe(layers.find((l) => l.id === 'rFA'));
  });

  it('keeps locked parts at rest by leaving out the joints that turn them', () => {
    const driver = withoutLocked({ lE: { x: 1, y: 1 }, lW: { x: 2, y: 2 }, head: { x: 0, y: 0 } }, new Set(['lFA', 'head'] as const));
    expect(driver.lE).toBeDefined();
    expect(driver.lW).toBeUndefined();
    expect(driver.head).toBeUndefined();
  });
});
