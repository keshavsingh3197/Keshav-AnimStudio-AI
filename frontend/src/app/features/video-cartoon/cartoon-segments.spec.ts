import { maskWeights, partLimbs } from './cartoon-segments';

/** A 20 x 10 picture: a red part (x 0-8), a dark outline (x 9), a navy part (x 10-19). */
function picture(): Uint8ClampedArray {
  const w = 20, h = 10;
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = x < 9 ? [220, 40, 40] : x === 9 ? [20, 20, 20] : [25, 35, 90];
      px.set([...c, 255], (y * w + x) * 4);
    }
  }
  return px;
}

describe('cartoon parts', () => {
  it('lets only the limbs with a real share of a part move it', () => {
    // The arm (limb 2) pulls on the red part and reaches just past the outline into the navy one.
    const limbs = partLimbs(picture(), 20, 10, 3, (x) => (x < 11 ? 2 : 1));
    expect(limbs[0]).toBe(1 << 2);
    expect(limbs[9]).toBe(0);
    expect(limbs[15]).toBe(1 << 1);
  });

  it('keeps every limb that holds a real share of a part', () => {
    const limbs = partLimbs(picture(), 20, 10, 3, (x) => (x < 14 ? 2 : 1));
    expect(limbs[12]).toBe((1 << 1) | (1 << 2));
  });

  it('takes a neighbouring limb\'s pull off a part, and keeps the limb\'s own bones', () => {
    const limbs = partLimbs(picture(), 20, 10, 3, (x) => (x < 11 ? 2 : 1));
    // Bones: 0 is the hips (limb 1), 1 and 2 an arm (limb 2).
    const rest = new Float32Array([15, 5, 3, 5]);
    const weights = new Float32Array([0.3, 0.5, 0.2, 0.1, 0.6, 0.3]);
    maskWeights(rest, weights, 3, [1, 2, 2], limbs, 20, 10, 1);
    expect(Array.from(weights.slice(0, 3))).toEqual([1, 0, 0]);
    expect(weights[3]).toBe(0);
    expect(weights[4]).toBeCloseTo(0.6 / 0.9, 5);
    expect(weights[5]).toBeCloseTo(0.3 / 0.9, 5);
  });
});
