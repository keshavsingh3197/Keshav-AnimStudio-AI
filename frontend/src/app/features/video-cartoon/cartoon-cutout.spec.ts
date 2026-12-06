import { cutOutWhite, hasWhiteBackdrop } from './cartoon-cutout';

/**
 * A 9×9 picture: white backdrop, a dark ring (the character's outline) from 2 to 6, and white
 * inside the ring (like the white of an eye) that must stay.
 */
function picture(): Uint8ClampedArray {
  const w = 9;
  const px = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y++) {
    for (let x = 0; x < w; x++) {
      const ring = (x >= 2 && x <= 6 && (y === 2 || y === 6)) || (y >= 2 && y <= 6 && (x === 2 || x === 6));
      const o = (y * w + x) * 4;
      const v = ring ? 30 : 255;
      px.set([v, v, v, 255], o);
    }
  }
  return px;
}
const alpha = (px: Uint8ClampedArray, x: number, y: number) => px[(y * 9 + x) * 4 + 3];

describe('cartoon cut-out', () => {
  it('spots a white backdrop, and not a transparent or coloured one', () => {
    expect(hasWhiteBackdrop(picture(), 9, 9)).toBe(true);
    const clear = new Uint8ClampedArray(9 * 9 * 4);
    expect(hasWhiteBackdrop(clear, 9, 9)).toBe(false);
    const blue = new Uint8ClampedArray(9 * 9 * 4).map((_, i) => (i % 4 === 2 || i % 4 === 3 ? 255 : 40));
    expect(hasWhiteBackdrop(blue, 9, 9)).toBe(false);
  });

  it('clears the white around the character and keeps the white inside it', () => {
    const px = picture();
    cutOutWhite(px, 9, 9);
    expect(alpha(px, 0, 0)).toBe(0);
    expect(alpha(px, 8, 4)).toBe(0);
    expect(alpha(px, 2, 2)).toBe(255);
    expect(alpha(px, 4, 4)).toBe(255);
  });
});
