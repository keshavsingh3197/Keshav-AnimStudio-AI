import { histDistance, histogramOf, mergeCutaways, offSceneShots, ShotSample } from './cartoon-shots';

function flat(r: number, g: number, b: number, mix?: [number, number, number]): Float32Array {
  const px = new Uint8ClampedArray(100 * 4);
  for (let i = 0; i < 100; i++) px.set(mix && i % 4 === 0 ? [...mix, 255] : [r, g, b, 255], i * 4);
  return histogramOf(px);
}

describe('shots', () => {
  const room = flat(230, 230, 230, [120, 20, 30]);
  const closer = flat(230, 230, 230, [120, 20, 30]);
  const meme = flat(90, 90, 100, [200, 170, 140]);

  it('measures how alike two pictures are in colour', () => {
    expect(histDistance(room, closer)).toBeCloseTo(0, 5);
    expect(histDistance(room, meme)).toBeGreaterThan(0.5);
  });

  it('finds the short shot of somewhere else, and keeps the scene', () => {
    const samples: ShotSample[] = [];
    for (let t = 0; t < 40; t += 0.25) samples.push({ t, hist: t >= 30 && t < 32 ? meme : room });
    for (let t = 40; t < 48; t += 0.25) samples.push({ t, hist: t < 47.5 ? closer : meme });
    const off = offSceneShots(samples, 48);
    expect(off).toEqual([{ start: 29.88, end: 31.88 }, { start: 47.38, end: 48 }]);
  });

  it('joins cut-aways that touch', () => {
    expect(mergeCutaways([{ start: 1, end: 2 }], [{ start: 2, end: 3 }, { start: 5, end: 6 }])).toEqual([{ start: 1, end: 3 }, { start: 5, end: 6 }]);
  });
});
