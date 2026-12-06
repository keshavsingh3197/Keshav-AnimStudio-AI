/**
 * Many Shorts are a template: a still backdrop with a caption, and the real footage in a small box.
 * The people in that box are too small for the face and body models to see. This finds the part of
 * the frame that moves (the footage), so the analysis can zoom into it and the cartoon can fill the
 * frame with it.
 *
 * Pure: works on small greyscale frames. Tested in cartoon-region.spec.ts.
 */

/** A rectangle in 0-1 frame coordinates. */
export interface Region {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const FULL_FRAME: Region = { x: 0, y: 0, w: 1, h: 1 };

/** A pixel whose brightness changes by more than this across the samples is moving. */
const MOVING = 22;
/** A row or column is part of the footage when this share of it moves. */
const ACTIVE_SHARE = 0.04;
/** Gaps of this many rows or columns inside the footage are bridged. */
const GAP = 3;
/** Footage covering this much of the frame (or more) is the whole frame. */
const WHOLE = 0.75;
/** Less than this is noise (a blinking icon), and the whole frame is used. */
const TOO_SMALL = 0.04;
/** Grown by this share of its size, so heads and hands at the edge stay in. */
const PAD = 0.06;

/**
 * The moving part of the frame, from `frames` (greyscale, `w` x `h`, the same size), or the whole
 * frame when the footage fills it, nothing moves, or too few samples are given.
 */
export function motionRegion(frames: readonly Uint8Array[], w: number, h: number): Region {
  if (frames.length < 3 || w < 4 || h < 4) return FULL_FRAME;
  const moving = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    let lo = 255;
    let hi = 0;
    for (const f of frames) {
      const v = f[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    moving[i] = hi - lo > MOVING ? 1 : 0;
  }

  const rows = new Array<number>(h).fill(0);
  const cols = new Array<number>(w).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (moving[y * w + x]) {
        rows[y]++;
        cols[x]++;
      }
    }
  }
  const ys = longestRun(rows.map((n) => n >= w * ACTIVE_SHARE));
  const xs = longestRun(cols.map((n) => n >= h * ACTIVE_SHARE));
  if (!ys || !xs) return FULL_FRAME;

  let x0 = xs[0] / w, x1 = (xs[1] + 1) / w;
  let y0 = ys[0] / h, y1 = (ys[1] + 1) / h;
  const area = (x1 - x0) * (y1 - y0);
  if (area >= WHOLE || area < TOO_SMALL) return FULL_FRAME;

  const padX = (x1 - x0) * PAD;
  const padY = (y1 - y0) * PAD;
  x0 = Math.max(0, x0 - padX);
  x1 = Math.min(1, x1 + padX);
  y0 = Math.max(0, y0 - padY);
  y1 = Math.min(1, y1 + padY);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The first and last index of the longest run of true values, bridging short gaps. */
function longestRun(on: readonly boolean[]): [number, number] | null {
  let best: [number, number] | null = null;
  let start = -1;
  let last = -1;
  for (let i = 0; i <= on.length; i++) {
    if (i < on.length && on[i]) {
      if (start < 0 || i - last > GAP + 1) {
        if (start >= 0 && (!best || last - start > best[1] - best[0])) best = [start, last];
        start = i;
      }
      last = i;
    }
  }
  if (start >= 0 && (!best || last - start > best[1] - best[0])) best = [start, last];
  return best;
}

/** How a source rectangle is placed on the output: scale, offset, and whether it is wide. */
export interface Layout {
  readonly scale: number;
  readonly dx: number;
  readonly dy: number;
  /** True when the footage is much wider than the output, so it is fitted to the width. */
  readonly wide: boolean;
}

/**
 * Where the footage goes on the output. Footage about as tall as the output covers it (cropping a
 * little). Wide footage (a landscape box in a Shorts frame) is fitted to the width instead, so
 * everyone in it stays on screen, and sits a little above the middle so the characters standing in
 * it have room for their legs.
 */
export function layoutFor(srcW: number, srcH: number, outW: number, outH: number): Layout {
  const srcAspect = srcW / Math.max(1, srcH);
  const outAspect = outW / Math.max(1, outH);
  if (srcAspect > outAspect * 1.4) {
    const scale = outW / Math.max(1, srcW);
    return { scale, dx: 0, dy: outH * 0.42 - (srcH * scale) / 2, wide: true };
  }
  const scale = Math.max(outW / Math.max(1, srcW), outH / Math.max(1, srcH));
  return { scale, dx: (outW - srcW * scale) / 2, dy: (outH - srcH * scale) / 2, wide: false };
}

/** The region in the video's pixels, rounded to whole pixels inside the frame. */
export function regionPixels(region: Region, videoW: number, videoH: number): { x: number; y: number; w: number; h: number } {
  const x = Math.max(0, Math.floor(region.x * videoW));
  const y = Math.max(0, Math.floor(region.y * videoH));
  return {
    x,
    y,
    w: Math.max(1, Math.min(videoW - x, Math.round(region.w * videoW))),
    h: Math.max(1, Math.min(videoH - y, Math.round(region.h * videoH))),
  };
}
