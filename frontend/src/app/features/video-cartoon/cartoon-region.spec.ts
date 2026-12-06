import { FULL_FRAME, layoutFor, motionRegion, regionPixels } from './cartoon-region';

/** `count` 40x80 greyscale frames: grey, with a still caption at the top and changing pixels in a box. */
function frames(count: number, box: { x0: number; x1: number; y0: number; y1: number } | null): Uint8Array[] {
  return Array.from({ length: count }, (_, k) => {
    const f = new Uint8Array(40 * 80).fill(140);
    for (let x = 5; x < 35; x++) f[5 * 40 + x] = 20; // a caption line that never moves
    if (box) {
      for (let y = box.y0; y < box.y1; y++) {
        for (let x = box.x0; x < box.x1; x++) f[y * 40 + x] = (x * 7 + y * 3 + k * 50) % 256;
      }
    }
    return f;
  });
}

describe('cartoon region', () => {
  it('finds the moving footage box inside a still Shorts template', () => {
    const r = motionRegion(frames(8, { x0: 2, x1: 38, y0: 30, y1: 46 }), 40, 80);
    expect(r.x).toBeLessThan(0.06);
    expect(r.x + r.w).toBeGreaterThan(0.94);
    expect(r.y).toBeGreaterThan(0.33);
    expect(r.y).toBeLessThan(0.375);
    expect(r.y + r.h).toBeGreaterThan(0.575);
    expect(r.y + r.h).toBeLessThan(0.62);
  });

  it('uses the whole frame when the footage fills it, nothing moves, or there are too few samples', () => {
    expect(motionRegion(frames(8, { x0: 0, x1: 40, y0: 0, y1: 80 }), 40, 80)).toEqual(FULL_FRAME);
    expect(motionRegion(frames(8, null), 40, 80)).toEqual(FULL_FRAME);
    expect(motionRegion(frames(2, { x0: 2, x1: 38, y0: 30, y1: 46 }), 40, 80)).toEqual(FULL_FRAME);
  });

  it('fits wide footage to the width and covers the frame with tall footage', () => {
    const wide = layoutFor(1600, 640, 720, 1280);
    expect(wide.wide).toBe(true);
    expect(wide.scale).toBeCloseTo(720 / 1600, 5);
    expect(wide.dx).toBe(0);
    const tall = layoutFor(720, 1280, 720, 1280);
    expect(tall.wide).toBe(false);
    expect(tall.scale).toBeCloseTo(1, 5);
  });

  it('turns a region into whole pixels inside the video', () => {
    expect(regionPixels({ x: 0.05, y: 0.35, w: 0.9, h: 0.25 }, 360, 640)).toEqual({ x: 18, y: 224, w: 324, h: 160 });
    expect(regionPixels({ x: 0.9, y: 0, w: 0.5, h: 1 }, 100, 100).w).toBe(10);
  });
});
