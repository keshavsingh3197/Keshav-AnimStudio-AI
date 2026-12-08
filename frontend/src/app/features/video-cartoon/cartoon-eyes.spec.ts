import { findCartoonEyes } from './cartoon-eyes';

/** A 100 x 140 cartoon: a skin-coloured head with two outlined white eyes, a white collar below the shoulders. */
function cartoon(): Uint8ClampedArray {
  const w = 100, h = 140;
  const px = new Uint8ClampedArray(w * h * 4);
  const set = (x: number, y: number, c: number[]) => px.set([...c, 255], (y * w + x) * 4);
  for (let y = 10; y < 130; y++) for (let x = 15; x < 85; x++) set(x, y, [236, 170, 130]);
  for (const ex of [35, 65]) {
    for (let y = 30; y < 52; y++) {
      for (let x = ex - 10; x <= ex + 10; x++) {
        const d = ((x - ex) / 10) ** 2 + ((y - 41) / 11) ** 2;
        if (d <= 1) set(x, y, d > 0.7 ? [20, 20, 20] : [250, 250, 250]);
      }
    }
    for (let y = 39; y < 44; y++) for (let x = ex - 2; x <= ex + 2; x++) set(x, y, [30, 20, 15]);
  }
  for (let y = 100; y < 110; y++) for (let x = 30; x < 70; x++) set(x, y, [250, 250, 250]);
  return px;
}

describe('cartoon eyes', () => {
  it('finds the two whites of a drawn face and the skin round them', () => {
    const eyes = findCartoonEyes(cartoon(), 100, 140, 90)!;
    expect(eyes).not.toBeNull();
    expect(Math.abs(eyes.left.x - 35.5)).toBeLessThan(1);
    expect(Math.abs(eyes.right.x - 65.5)).toBeLessThan(1);
    expect(eyes.left.y).toBeGreaterThan(36);
    expect(eyes.left.y).toBeLessThan(46);
    expect(eyes.rx).toBeGreaterThan(4);
    expect(eyes.skin).toBe('rgb(236, 170, 130)');
  });

  it('finds none in a picture without eyes', () => {
    const px = new Uint8ClampedArray(100 * 140 * 4);
    for (let i = 0; i < 100 * 140; i++) px.set([236, 170, 130, 255], i * 4);
    expect(findCartoonEyes(px, 100, 140, 90)).toBeNull();
  });
});
