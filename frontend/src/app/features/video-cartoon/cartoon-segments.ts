/**
 * Keeps each part of a cartoon picture on its own limbs. Bones pull on the picture by distance, so a
 * hand resting by the trousers drags the trousers along when the arm moves, and they smear.
 *
 * Cartoon art is flat colour inside dark outlines. This splits the picture at its outlines into
 * parts (a sleeve, a hand, the trousers, the shirt). Each part lets the limbs vote on it (the limb
 * whose bones pull hardest at each of its pixels), and only limbs with a real share of it may move
 * it: the trousers belong to the hips and legs, so the hand next to them can't take them along. A
 * limb still bends at its own joints (elbow, knee).
 *
 * Pure, on raw RGBA pixels. Tested in cartoon-segments.spec.ts.
 */

/**
 * A pixel whose brightest channel is below this is outline, which separates parts. Near-black only:
 * navy shorts or dark-brown trousers are dark too, but they are parts, not lines.
 */
const OUTLINE = 64;
/** Pixels at least this opaque are part of the character. */
const OPAQUE = 40;
/**
 * A limb may move a part when it has at least this share of the part's votes. A sleeve drawn as
 * one with the shirt keeps its arm; a hand's pull on the trousers next to it is dropped.
 */
const MIN_SHARE = 0.15;

/**
 * For each pixel, the limbs (as bits: limb g is bit g) allowed to move it, or 0 for outline and
 * see-through pixels. `groupAt` gives the limb whose bones pull hardest at a point.
 */
export function partLimbs(
  rgba: Uint8ClampedArray, w: number, h: number, groups: number, groupAt: (x: number, y: number) => number,
): Uint8Array {
  const out = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const isPart = (i: number) => {
    const o = i * 4;
    return rgba[o + 3] >= OPAQUE && Math.max(rgba[o], rgba[o + 1], rgba[o + 2]) >= OUTLINE;
  };
  const stack: number[] = [];
  const members: number[] = [];
  const votes = new Array<number>(groups).fill(0);

  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !isPart(start)) continue;
    // One part: the flat-colour area reached without crossing an outline.
    members.length = 0;
    votes.fill(0);
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      members.push(i);
      const x = i % w;
      const y = (i - x) / w;
      // A sample of the part votes, which is plenty and keeps a big picture quick.
      if ((x + y) % 3 === 0) votes[groupAt(x, y)]++;
      if (x > 0 && !seen[i - 1] && isPart(i - 1)) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < w - 1 && !seen[i + 1] && isPart(i + 1)) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && !seen[i - w] && isPart(i - w)) { seen[i - w] = 1; stack.push(i - w); }
      if (y < h - 1 && !seen[i + w] && isPart(i + w)) { seen[i + w] = 1; stack.push(i + w); }
    }
    const total = votes.reduce((a, b) => a + b, 0);
    let mask = 0;
    if (total === 0) {
      mask = 1 << groupAt(start % w, Math.floor(start / w));
    } else {
      let top = 0;
      for (let g = 0; g < groups; g++) {
        if (votes[g] >= total * MIN_SHARE) mask |= 1 << g;
        if (votes[g] > votes[top]) top = g;
      }
      mask |= 1 << top;
    }
    for (const i of members) out[i] = mask;
  }
  return out;
}

/**
 * Restricts each mesh vertex's bone weights to the limbs allowed around it (the most common mask
 * within `radius` pixels), renormalised. Vertices with no part around keep their weights.
 * `boneGroup` maps each bone to its limb.
 */
export function maskWeights(
  rest: Float32Array, weights: Float32Array, bones: number, boneGroup: readonly number[],
  limbs: Uint8Array, w: number, h: number, radius: number,
): void {
  const r = Math.max(1, Math.round(radius));
  const counts = new Map<number, number>();
  for (let v = 0; v < rest.length / 2; v++) {
    const vx = Math.round(rest[v * 2]);
    const vy = Math.round(rest[v * 2 + 1]);
    counts.clear();
    for (let y = Math.max(0, vy - r); y <= Math.min(h - 1, vy + r); y++) {
      for (let x = Math.max(0, vx - r); x <= Math.min(w - 1, vx + r); x++) {
        const m = limbs[y * w + x];
        if (m) counts.set(m, (counts.get(m) ?? 0) + 1);
      }
    }
    if (counts.size === 0) continue;
    let mask = 0;
    let most = 0;
    for (const [m, n] of counts) {
      if (n > most) {
        most = n;
        mask = m;
      }
    }

    const o = v * bones;
    const allowed = (b: number) => (mask & (1 << boneGroup[b])) !== 0;
    let total = 0;
    for (let b = 0; b < bones; b++) if (allowed(b)) total += weights[o + b];
    if (total < 1e-4) {
      // None of the allowed bones reaches here: the strongest of them takes it all.
      let best = -1;
      for (let b = 0; b < bones; b++) if (allowed(b) && (best < 0 || weights[o + b] > weights[o + best])) best = b;
      for (let b = 0; b < bones; b++) weights[o + b] = b === best ? 1 : 0;
      continue;
    }
    for (let b = 0; b < bones; b++) weights[o + b] = allowed(b) ? weights[o + b] / total : 0;
  }
}
