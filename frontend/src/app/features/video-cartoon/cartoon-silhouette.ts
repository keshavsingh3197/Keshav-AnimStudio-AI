/**
 * Joints for a cartoon character the body model can't read. Channel characters are drawn with big
 * heads and short bodies, which the pose model (trained on real people) doesn't see as a body. A
 * cut-out character standing front-on, arms down, still has a shape that gives its joints away:
 * the neck is the narrowest row under the head, the legs part below the hips, and the arms hang
 * at the sides of the body. A long dress or saree hides where the legs part, so a whole figure
 * (feet inside the picture) without that gap gets its legs placed under the dress.
 *
 * Joint names follow the pose model: "left" is the character's own left, the right of the picture.
 */
import { FullJoints, V2 } from '../motion-copy/sprite-rig';

/** Alpha above this counts as part of the character. */
const SOLID = 128;
/** A picture whose bounding box is mostly filled has no cut-out shape to read (a white card). */
const MAX_FILL = 0.85;

interface Run {
  readonly from: number;
  readonly to: number;
}

/** The solid stretches of one row, at least `minRun` pixels long. */
function runsOf(rgba: Uint8ClampedArray, w: number, y: number, minRun: number): Run[] {
  const runs: Run[] = [];
  let start = -1;
  for (let x = 0; x <= w; x++) {
    const solid = x < w && rgba[(y * w + x) * 4 + 3] > SOLID;
    if (solid && start < 0) start = x;
    else if (!solid && start >= 0) {
      if (x - start >= minRun) runs.push({ from: start, to: x - 1 });
      start = -1;
    }
  }
  return runs;
}

const centre = (r: Run): number => (r.from + r.to) / 2;
const width = (r: Run): number => r.to - r.from + 1;

/**
 * The joints of a front-facing cut-out character, in pixels of its w x h RGBA picture, or null
 * when the picture doesn't look like one (no transparency, no neck, no legs).
 */
export function silhouetteJoints(rgba: Uint8ClampedArray, w: number, h: number): FullJoints | null {
  let top = -1, bottom = -1, minX = w, maxX = -1, solid = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] <= SOLID) continue;
      solid++;
      if (top < 0) top = y;
      bottom = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  if (top < 0) return null;
  const H = bottom - top + 1;
  const W = maxX - minX + 1;
  if (H < 40 || W < 16 || solid / (H * W) > MAX_FILL) return null;
  const minRun = Math.max(2, Math.round(W * 0.02));
  const at = (f: number) => Math.round(top + f * H);

  // The body's middle run on a row: the one nearest the picture's centre line.
  const mid = (minX + maxX) / 2;
  const body = (y: number): Run | null => {
    const runs = runsOf(rgba, w, y, minRun);
    let best: Run | null = null;
    for (const r of runs) if (!best || Math.abs(centre(r) - mid) < Math.abs(centre(best) - mid)) best = r;
    return best;
  };

  // Neck: the narrowest body row between the head and the shoulders.
  let neckY = -1;
  let neckW = Infinity;
  let headW = 0;
  for (let y = at(0.08); y <= at(0.3); y++) headW = Math.max(headW, width(body(y) ?? { from: 0, to: -1 }));
  for (let y = at(0.25); y <= at(0.6); y++) {
    const r = body(y);
    if (r && width(r) < neckW) {
      neckW = width(r);
      neckY = y;
    }
  }
  if (neckY < 0 || neckW > headW * 0.8) return null;
  const headRun = body(Math.round((top + neckY) / 2));
  const head: V2 = { x: headRun ? centre(headRun) : mid, y: (top + neckY) / 2 };

  // Hips: where the legs part, reading up from the feet.
  let crotchY = -1;
  for (let y = at(0.97); y > neckY; y--) {
    const runs = runsOf(rgba, w, y, minRun).filter((r) => r.to > mid - W * 0.35 && r.from < mid + W * 0.35);
    // Parted legs leave the middle line clear; hands hanging beside the body don't (the torso
    // still crosses it), so legs drawn together are not mistaken for a gap up at the hands.
    const parted = !runs.some((r) => r.from <= mid && r.to >= mid) && runs.some((r) => r.to < mid) && runs.some((r) => r.from > mid);
    if (parted) crotchY = y;
    else if (crotchY >= 0) break;
  }
  // No gap: a long dress when the whole figure is in the picture, else a cut-off portrait.
  const dressed = crotchY < 0;
  if (dressed && bottom >= h - 2) return null;
  const hipY = dressed ? neckY + (bottom - neckY) * 0.42 : crotchY - H * 0.04;
  const shoulderY = neckY + H * 0.05;
  if (hipY - shoulderY < H * 0.12) return null;

  // The legs: the two runs either side of the middle, at knee and ankle height.
  const kneeY = (hipY + bottom) / 2;
  const ankleY = bottom - H * 0.05;
  const legs = (y: number): [number, number] => {
    if (dressed) return [mid + W * 0.1, mid - W * 0.1];
    const runs = runsOf(rgba, w, Math.round(y), minRun);
    const left = runs.filter((r) => centre(r) > mid).sort((a, b) => a.from - b.from)[0];
    const right = runs.filter((r) => centre(r) < mid).sort((a, b) => b.to - a.to)[0];
    return [left ? centre(left) : mid + W * 0.12, right ? centre(right) : mid - W * 0.12];
  };
  const [lKx, rKx] = legs(kneeY);
  const [lAx, rAx] = legs(ankleY);

  // Shoulders: inside the body's width just below the neck.
  const chest = body(Math.round(shoulderY + H * 0.03));
  const chestW = chest ? width(chest) : W * 0.5;
  const chestX = chest ? centre(chest) : mid;

  // The arms hang at the sides: the outer runs on the row when they stand apart, else the edges.
  const arm = (y: number): [number, number] => {
    const runs = runsOf(rgba, w, Math.round(y), minRun);
    const inset = W * 0.05;
    if (!runs.length) return [chestX + chestW * 0.45, chestX - chestW * 0.45];
    const first = runs[0];
    const last = runs[runs.length - 1];
    const leftX = runs.length >= 3 ? centre(last) : last.to - inset;
    const rightX = runs.length >= 3 ? centre(first) : first.from + inset;
    return [leftX, rightX];
  };
  const elbowY = shoulderY + (hipY - shoulderY) * 0.5;
  const wristY = hipY + H * 0.02;
  const [lEx, rEx] = arm(elbowY);
  const [lWx, rWx] = arm(wristY);

  return {
    head,
    lS: { x: chestX + chestW * 0.32, y: shoulderY },
    rS: { x: chestX - chestW * 0.32, y: shoulderY },
    lE: { x: lEx, y: elbowY },
    rE: { x: rEx, y: elbowY },
    lW: { x: lWx, y: wristY },
    rW: { x: rWx, y: wristY },
    lH: { x: lKx, y: hipY },
    rH: { x: rKx, y: hipY },
    lK: { x: lKx, y: kneeY },
    rK: { x: rKx, y: kneeY },
    lA: { x: lAx, y: ankleY },
    rA: { x: rAx, y: ankleY },
  };
}
