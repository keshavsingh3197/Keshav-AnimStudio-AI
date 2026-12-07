/**
 * How a person looks, so two people are never mixed up: the colours of their clothes (just under the
 * face) and their hair (just above it), from a small copy of each analysed frame. Position alone
 * can't tell two people apart when they stand close, cross, or one leaves and the other steps into
 * the same spot; their clothes can.
 *
 * Pure, on raw RGBA pixels. Tested in cartoon-look.spec.ts.
 */

/** A small copy of one analysed frame (the people's part of the video), RGBA. */
export interface FramePixels {
  readonly data: Uint8ClampedArray;
  readonly w: number;
  readonly h: number;
}

/** A face (or a body stand-in) in 0-1 picture coordinates. */
export interface LookBox {
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly h: number;
}

/** Width of the frame copies the analysis keeps. Plenty for colours, small enough to keep every frame. */
export const LOOK_WIDTH = 32;

/**
 * The person's look: mean colour (0-1 RGB) of the clothes under the face, then of the hair above it.
 * A part out of the frame is NaN. Null when neither part is in the frame.
 */
export function lookOf(px: FramePixels, box: LookBox): number[] | null {
  const clothes = meanColour(px, box.cx - box.w * 0.8, box.cy + box.h * 0.85, box.cx + box.w * 0.8, box.cy + box.h * 2.4);
  const hair = meanColour(px, box.cx - box.w * 0.45, box.cy - box.h * 0.85, box.cx + box.w * 0.45, box.cy - box.h * 0.45);
  if (!clothes && !hair) return null;
  return [...(clothes ?? [NaN, NaN, NaN]), ...(hair ?? [NaN, NaN, NaN])];
}

/**
 * How different two looks are: the mean colour difference (0-1) over the parts both have, the
 * clothes counting twice as much as the hair. NaN when they share no part.
 */
export function lookDistance(a: readonly number[] | null | undefined, b: readonly number[] | null | undefined): number {
  if (!a || !b) return NaN;
  let sum = 0;
  let weight = 0;
  for (let part = 0; part < 2; part++) {
    const o = part * 3;
    if (Number.isNaN(a[o]) || Number.isNaN(b[o])) continue;
    const d = (Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2])) / 3;
    const w = part === 0 ? 2 : 1;
    sum += d * w;
    weight += w;
  }
  return weight ? sum / weight : NaN;
}

/** The average of several looks, part by part (parts missing from all stay NaN). */
export function meanLook(looks: readonly (readonly number[] | null | undefined)[]): number[] | null {
  const sum = [0, 0, 0, 0, 0, 0];
  const count = [0, 0];
  for (const look of looks) {
    if (!look) continue;
    for (let part = 0; part < 2; part++) {
      if (Number.isNaN(look[part * 3])) continue;
      count[part]++;
      for (let c = 0; c < 3; c++) sum[part * 3 + c] += look[part * 3 + c];
    }
  }
  if (!count[0] && !count[1]) return null;
  return sum.map((v, i) => (count[i < 3 ? 0 : 1] ? v / count[i < 3 ? 0 : 1] : NaN));
}

function meanColour(px: FramePixels, x0: number, y0: number, x1: number, y1: number): [number, number, number] | null {
  const ax = Math.max(0, Math.floor(x0 * px.w));
  const bx = Math.min(px.w, Math.ceil(x1 * px.w));
  const ay = Math.max(0, Math.floor(y0 * px.h));
  const by = Math.min(px.h, Math.ceil(y1 * px.h));
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = ay; y < by; y++) {
    for (let x = ax; x < bx; x++) {
      const o = (y * px.w + x) * 4;
      r += px.data[o];
      g += px.data[o + 1];
      b += px.data[o + 2];
      n++;
    }
  }
  // Too few pixels (the part is mostly off the frame) says nothing about the person.
  if (n < 3) return null;
  return [r / n / 255, g / n / 255, b / n / 255];
}
