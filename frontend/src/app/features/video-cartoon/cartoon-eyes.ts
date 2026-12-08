/**
 * Finds a cartoon character's eyes from its picture alone. Pose models trained on real people often
 * can't read a big-headed cartoon at all, but cartoon eyes are easy to see: two white shapes, closed
 * in by outline, side by side in the head. Knowing them lets the character blink and look at whoever
 * it talks with (the pupils move inside the whites).
 *
 * Pure, on raw RGBA pixels. Tested in cartoon-eyes.spec.ts.
 */

export interface FoundEyes {
  /** Centres of the whites, picture pixels. */
  readonly left: { readonly x: number; readonly y: number };
  readonly right: { readonly x: number; readonly y: number };
  /** Half the width and half the height of the whites (the mean of both eyes), px. */
  readonly rx: number;
  readonly ry: number;
  /** The skin round the eyes, as a CSS colour, for drawing shut lids. */
  readonly skin: string;
}

interface Blob {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  n: number;
  enclosed: boolean;
}

const isWhite = (d: Uint8ClampedArray, o: number) => d[o + 3] > 200 && d[o] > 215 && d[o + 1] > 215 && d[o + 2] > 215;

/**
 * The eyes in the part of the picture above `bottom` (the shoulders), or null. Looks at white areas
 * enclosed by the drawing (not the see-through outside) and takes the biggest pair that sits level,
 * matches in size and stands apart, as eyes do.
 */
export function findCartoonEyes(rgba: Uint8ClampedArray, w: number, h: number, bottom: number): FoundEyes | null {
  const yEnd = Math.max(1, Math.min(h, Math.round(bottom)));
  // The head's width (the widest drawn row above the shoulders) sets what size an eye can be.
  let headW = 0;
  for (let y = 0; y < yEnd; y += 2) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 40) {
        if (a < 0) a = x;
        b = x;
      }
    }
    if (a >= 0) headW = Math.max(headW, b - a);
  }
  if (headW < 12) return null;

  const seen = new Uint8Array(w * yEnd);
  const blobs: Blob[] = [];
  const stack: number[] = [];
  for (let start = 0; start < w * yEnd; start++) {
    if (seen[start] || !isWhite(rgba, start * 4)) continue;
    const blob: Blob = { x0: w, y0: yEnd, x1: 0, y1: 0, n: 0, enclosed: true };
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      blob.n++;
      if (x < blob.x0) blob.x0 = x;
      if (x > blob.x1) blob.x1 = x;
      if (y < blob.y0) blob.y0 = y;
      if (y > blob.y1) blob.y1 = y;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= yEnd) {
          blob.enclosed = false;
          continue;
        }
        const j = ny * w + nx;
        if (rgba[j * 4 + 3] <= 40) blob.enclosed = false;
        if (seen[j] || !isWhite(rgba, j * 4)) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    const bw = blob.x1 - blob.x0 + 1;
    const bh = blob.y1 - blob.y0 + 1;
    // Eye-sized, roughly round or oval, closed in by the drawing.
    if (blob.enclosed && bw >= headW * 0.04 && bw <= headW * 0.3 && bh >= headW * 0.04 && bh <= headW * 0.35 && bh < bw * 2.6 && bw < bh * 2.6) {
      blobs.push(blob);
    }
  }

  let best: [Blob, Blob] | null = null;
  let bestScore = 0;
  for (let i = 0; i < blobs.length; i++) {
    for (let j = i + 1; j < blobs.length; j++) {
      const a = blobs[i], b = blobs[j];
      const ah = a.y1 - a.y0 + 1, bh = b.y1 - b.y0 + 1;
      const aw = a.x1 - a.x0 + 1, bw = b.x1 - b.x0 + 1;
      const dy = Math.abs((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
      const dx = Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2);
      if (dy > Math.max(ah, bh) * 0.35) continue;
      if (Math.max(a.n, b.n) > Math.min(a.n, b.n) * 1.8) continue;
      if (dx < Math.max(aw, bw) * 1.1 || dx > headW * 0.75) continue;
      // Bigger pairs win; a pair higher in the head beats teeth or a collar.
      const score = (a.n + b.n) * (1 - ((a.y0 + b.y0) / 2 / yEnd) * 0.5);
      if (score > bestScore) {
        bestScore = score;
        best = [a, b];
      }
    }
  }
  if (!best) return null;
  const [l, r] = best[0].x0 < best[1].x0 ? best : [best[1], best[0]];
  const centre = (b: Blob) => ({ x: (b.x0 + b.x1 + 1) / 2, y: (b.y0 + b.y1 + 1) / 2 });
  const rx = (l.x1 - l.x0 + 1 + r.x1 - r.x0 + 1) / 4;
  const ry = (l.y1 - l.y0 + 1 + r.y1 - r.y0 + 1) / 4;
  const skin = skinBelow(rgba, w, h, [centre(l), centre(r)], ry);
  return { left: centre(l), right: centre(r), rx, ry, skin };
}

/**
 * The most common colour below the eyes (the cheeks), past any glasses: outline, whites and the
 * see-through are skipped, and colours are binned so shading doesn't split the vote.
 */
function skinBelow(rgba: Uint8ClampedArray, w: number, h: number, eyes: readonly { x: number; y: number }[], ry: number): string {
  const bins = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (const e of eyes) {
    for (let dy = ry * 1.5; dy <= ry * 3.2; dy += 1) {
      for (let dx = -ry * 0.6; dx <= ry * 0.6; dx += 1) {
        const x = Math.round(e.x + dx);
        const y = Math.round(e.y + dy);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const o = (y * w + x) * 4;
        if (rgba[o + 3] < 200 || isWhite(rgba, o) || Math.max(rgba[o], rgba[o + 1], rgba[o + 2]) < 90) continue;
        const key = ((rgba[o] >> 4) << 8) | ((rgba[o + 1] >> 4) << 4) | (rgba[o + 2] >> 4);
        const bin = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
        bin.n++;
        bin.r += rgba[o];
        bin.g += rgba[o + 1];
        bin.b += rgba[o + 2];
        bins.set(key, bin);
      }
    }
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const bin of bins.values()) if (!best || bin.n > best.n) best = bin;
  return best ? `rgb(${Math.round(best.r / best.n)}, ${Math.round(best.g / best.n)}, ${Math.round(best.b / best.n)})` : 'rgb(240, 200, 170)';
}
