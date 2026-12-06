/**
 * Character pictures from the Creative Vault are generated on plain white so they can be cut out.
 * Drawn as they are, each character would stand in a white box. This makes that white transparent:
 * only white connected to the picture's edge, so white inside the character (eyes, a shirt) stays.
 *
 * Pure, on raw RGBA pixels. Tested in cartoon-cutout.spec.ts.
 */

/** A pixel at least this bright in every channel, and nearly grey, counts as backdrop white. */
const WHITE = 232;
/** Softer edge: pixels this bright next to the backdrop become half see-through, which hides the white fringe. */
const FRINGE = 205;
const MAX_CHROMA = 24;

/** True when the picture looks like it sits on white: most of its border is opaque near-white. */
export function hasWhiteBackdrop(rgba: Uint8ClampedArray, w: number, h: number): boolean {
  let white = 0;
  let total = 0;
  const check = (x: number, y: number) => {
    total++;
    if (isWhite(rgba, (y * w + x) * 4, WHITE)) white++;
  };
  const step = Math.max(1, Math.floor(Math.min(w, h) / 64));
  for (let x = 0; x < w; x += step) { check(x, 0); check(x, h - 1); }
  for (let y = 0; y < h; y += step) { check(0, y); check(w - 1, y); }
  return total > 0 && white / total >= 0.8;
}

/**
 * Clears the white backdrop in place: a flood fill from every edge pixel through near-white pixels.
 * Bright pixels bordering the cleared area keep half their opacity, so the edge is not a hard white line.
 */
export function cutOutWhite(rgba: Uint8ClampedArray, w: number, h: number): void {
  const cleared = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!cleared[i] && isWhite(rgba, i * 4, WHITE)) {
      cleared[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }

  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }

  for (let i = 0; i < w * h; i++) {
    if (cleared[i]) {
      rgba[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    const nextToBackdrop = (x > 0 && cleared[i - 1]) || (x < w - 1 && cleared[i + 1])
      || (i >= w && cleared[i - w]) || (i < w * (h - 1) && cleared[i + w]);
    if (nextToBackdrop && isWhite(rgba, i * 4, FRINGE)) rgba[i * 4 + 3] = Math.round(rgba[i * 4 + 3] / 2);
  }
}

function isWhite(rgba: Uint8ClampedArray, o: number, min: number): boolean {
  const r = rgba[o];
  const g = rgba[o + 1];
  const b = rgba[o + 2];
  return rgba[o + 3] > 0 && r >= min && g >= min && b >= min
    && Math.max(r, g, b) - Math.min(r, g, b) <= MAX_CHROMA;
}
