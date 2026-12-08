/**
 * Cuts a cut-out character picture into layered puppet parts (cartoon-puppet.ts): head, torso,
 * upper and lower arms (with the hands) and upper and lower legs (with the feet).
 *
 * 1. Each pixel goes to the bone that pulls hardest on it (the sprite rig, crisp), but only to a
 *    limb that owns the flat-colour area it sits in (cartoon-segments.ts): a hand resting on the
 *    trousers stays the arm's, the trousers stay the legs'. Outline pixels take their neighbours'.
 * 2. Where an arm lay over the body, the body's layer gets that hole filled with the body's colour
 *    from the same row, so lifting the arm doesn't show a cut-out arm shape on the shirt.
 * 3. Lower arms and legs, and upper arms, get a disc of their parent's pixels round their pivot.
 *    A disc looks the same however it turns, so it hides the crack at the elbow, knee or shoulder.
 *
 * Labels are kept per pixel so the Creative Vault's brush can touch them up before the layers are
 * made. Pure, on raw RGBA pixels. Tested in cartoon-parts.spec.ts.
 */
import { BoneId, FullJoints, SpriteRig, V2 } from '../motion-copy/sprite-rig';
import { PART_IDS, PART_JOINTS, PART_PARENT, jointAt } from './cartoon-puppet';
import { partLimbs } from './cartoon-segments';

/** Which limb each bone is part of: the head, the torso, each arm and each leg. */
export const LIMB_OF: Record<BoneId, number> = { head: 0, torso: 1, lUA: 2, lFA: 2, rUA: 3, rFA: 3, lTh: 4, lSh: 4, rTh: 5, rSh: 5 };

/** Pixels at least this opaque are labelled. */
const VISIBLE = 8;
/** Matches cartoon-segments: below this a pixel is outline or edge, and takes its neighbours' label. */
const OPAQUE = 40;
const OUTLINE = 64;

/** One part's picture, cropped to what it holds, and where it sits in the character picture. */
export interface PartLayer {
  readonly id: BoneId;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly rgba: Uint8ClampedArray;
}

/**
 * Pose models (trained on real people) put a big-headed cartoon's shoulders in at its collar. Cut
 * from there, the upper arms run across the shirt and take half of it each. With an arm hanging down
 * the shoulder joint is near straight above the elbow, so a shoulder well inside its elbow moves most
 * of the way out over it. Arms that are raised or held out are left as they are.
 */
export function settleShoulders(j: FullJoints): FullJoints {
  const centre = (j.lH.x + j.rH.x + j.lS.x + j.rS.x) / 4;
  const settle = (s: V2, e: V2): V2 => {
    const upper = Math.hypot(e.x - s.x, e.y - s.y);
    const hanging = e.y - s.y > upper * 0.7;
    const inside = Math.abs(e.x - centre) - Math.abs(s.x - centre);
    return hanging && inside > upper * 0.15 ? { x: s.x + (e.x - s.x) * 0.8, y: s.y } : s;
  };
  return { ...j, lS: settle(j.lS, j.lE), rS: settle(j.rS, j.rE) };
}

/** The label of a part: its index in PART_IDS plus one (0 is "no part"). */
export const labelOf = (id: BoneId): number => PART_IDS.indexOf(id) + 1;

/** For each pixel, which part it belongs to (labelOf), or 0 where the picture is see-through. */
export function labelParts(rgba: Uint8ClampedArray, w: number, h: number, joints: FullJoints): Uint8Array {
  const rig = new SpriteRig(joints, { rigidHead: true, crisp: true });
  const ids = rig.bones.map((b) => b.id);
  const n = ids.length;
  const buffer = new Float32Array(n);

  // The strongest bone at every visible pixel.
  const strongest = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < VISIBLE) continue;
    rig.weights(i % w, Math.floor(i / w), buffer, 0);
    let best = 0;
    for (let b = 1; b < n; b++) if (buffer[b] > buffer[best]) best = b;
    strongest[i] = best + 1;
  }
  const groupAt = (x: number, y: number) => LIMB_OF[ids[Math.max(0, strongest[y * w + x] - 1)]];
  const limbs = partLimbs(rgba, w, h, 6, groupAt);

  const labels = new Uint8Array(w * h);
  const isBody = (i: number) => rgba[i * 4 + 3] >= OPAQUE && Math.max(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) >= OUTLINE;
  for (let i = 0; i < w * h; i++) {
    if (!strongest[i] || !isBody(i)) continue;
    const mask = limbs[i];
    let b = strongest[i] - 1;
    if (mask && !(mask & (1 << LIMB_OF[ids[b]]))) {
      // The strongest bone's limb doesn't own this area: the strongest of the limbs that do.
      rig.weights(i % w, Math.floor(i / w), buffer, 0);
      let best = -1;
      for (let k = 0; k < n; k++) if (mask & (1 << LIMB_OF[ids[k]]) && (best < 0 || buffer[k] > buffer[best])) best = k;
      if (best >= 0) b = best;
    }
    labels[i] = labelOf(ids[b]);
  }

  // Outlines and soft edges: the most common label around them, else their strongest bone.
  const r = 2;
  const counts = new Uint16Array(PART_IDS.length + 1);
  for (let i = 0; i < w * h; i++) {
    if (!strongest[i] || labels[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    counts.fill(0);
    for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) {
      for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) counts[labels[yy * w + xx]]++;
    }
    let best = 0;
    for (let l = 1; l < counts.length; l++) if (counts[l] > (best ? counts[best] : 0)) best = l;
    labels[i] = best || labelOf(ids[strongest[i] - 1]);
  }
  for (let i = 0; i < w * h; i++) {
    if (labels[i] || !strongest[i]) continue;
    labels[i] = labelOf(ids[strongest[i] - 1]);
  }
  return labels;
}

/** How big the disc of parent pixels round a part's pivot is, as a share of the shoulder width. */
const DISC: Partial<Record<BoneId, number>> = { lUA: 0.13, rUA: 0.13, lFA: 0.11, rFA: 0.11, lSh: 0.13, rSh: 0.13 };
const ARMS: readonly BoneId[] = ['lUA', 'lFA', 'rUA', 'rFA'];
const BODY: readonly BoneId[] = ['torso', 'lTh', 'rTh'];

/**
 * The part layers from the labels: each part's own pixels, the body's holes under the arms filled,
 * and the pivot discs (see the file comment). Parts with no pixels are left out. Each part's buffer
 * is only as big as its box, so a big picture doesn't need ten full-size copies.
 */
export function partLayers(rgba: Uint8ClampedArray, w: number, h: number, joints: FullJoints, labels: Uint8Array): PartLayer[] {
  // Every pixel each part gets: [target pixel, source pixel] pairs (the source lends its colour).
  const pixels = new Map<number, number[]>();
  const add = (label: number, target: number, source: number) => {
    let list = pixels.get(label);
    if (!list) pixels.set(label, (list = []));
    list.push(target, source);
  };
  for (let i = 0; i < w * h; i++) if (labels[i]) add(labels[i], i, i);

  const shoulderWidth = Math.hypot(joints.lS.x - joints.rS.x, joints.lS.y - joints.rS.y);
  const filled = fillUnderArms(rgba, w, h, labels, Math.max(2, Math.round(shoulderWidth * 0.15)));
  for (let k = 0; k < filled.length; k += 2) add(labels[filled[k + 1]], filled[k], filled[k + 1]);

  for (const id of PART_IDS) {
    const share = DISC[id];
    const parent = PART_PARENT[id];
    if (!share || !parent || !pixels.has(labelOf(id))) continue;
    const pivot = jointAt(joints, PART_JOINTS[id].pivot);
    const r = Math.max(2, shoulderWidth * share);
    const parentLabel = labelOf(parent);
    for (let y = Math.max(0, Math.floor(pivot.y - r)); y <= Math.min(h - 1, Math.ceil(pivot.y + r)); y++) {
      for (let x = Math.max(0, Math.floor(pivot.x - r)); x <= Math.min(w - 1, Math.ceil(pivot.x + r)); x++) {
        const i = y * w + x;
        if (labels[i] === parentLabel && (x - pivot.x) ** 2 + (y - pivot.y) ** 2 <= r * r) add(labelOf(id), i, i);
      }
    }
  }

  const out: PartLayer[] = [];
  for (const id of PART_IDS) {
    const list = pixels.get(labelOf(id));
    if (!list?.length) continue;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let k = 0; k < list.length; k += 2) {
      const x = list[k] % w;
      const y = (list[k] - x) / w;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    // A pixel of room round the part, so its edge is never cut by the box.
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(w - 1, x1 + 1);
    y1 = Math.min(h - 1, y1 + 1);
    const cw = x1 - x0 + 1;
    const ch = y1 - y0 + 1;
    const layer = new Uint8ClampedArray(cw * ch * 4);
    for (let k = 0; k < list.length; k += 2) {
      const x = list[k] % w;
      const y = (list[k] - x) / w;
      const o = ((y - y0) * cw + x - x0) * 4;
      if (layer[o + 3]) continue;
      const s = list[k + 1] * 4;
      layer[o] = rgba[s];
      layer[o + 1] = rgba[s + 1];
      layer[o + 2] = rgba[s + 2];
      // A filled hole is solid; everything else keeps its own opacity.
      layer[o + 3] = list[k] === list[k + 1] ? rgba[s + 3] : 255;
    }
    out.push({ id, x: x0, y: y0, w: cw, h: ch, rgba: layer });
  }
  return out;
}

/**
 * The same parts cut from another picture of the same size, through the given layers' shapes: the
 * open-mouth picture's head, for talking.
 */
export function layerFrom(other: Uint8ClampedArray, w: number, layer: PartLayer): PartLayer {
  const rgba = new Uint8ClampedArray(layer.w * layer.h * 4);
  for (let y = 0; y < layer.h; y++) {
    for (let x = 0; x < layer.w; x++) {
      const o = (y * layer.w + x) * 4;
      if (!layer.rgba[o + 3]) continue;
      const s = ((layer.y + y) * w + layer.x + x) * 4;
      rgba[o] = other[s];
      rgba[o + 1] = other[s + 1];
      rgba[o + 2] = other[s + 2];
      rgba[o + 3] = other[s + 3];
    }
  }
  return { ...layer, rgba };
}

/**
 * Arm pixels lying across the body are where the arm covered it. "Across" is between the body's
 * leftmost and rightmost pixels on nearby rows (`reach` rows each way), because a hand resting on
 * the body's edge hides that edge on its own rows. The nearest body pixel of the row lends its
 * colour, outline skipped, and its part (torso or a thigh) gets the filled pixel. Returns
 * [filled pixel, source pixel] pairs.
 */
function fillUnderArms(rgba: Uint8ClampedArray, w: number, h: number, labels: Uint8Array, reach: number): number[] {
  const out: number[] = [];
  const arm = new Set(ARMS.map(labelOf));
  const body = new Set(BODY.map(labelOf));
  const dark = (i: number) => Math.max(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) < OUTLINE;
  const firsts = new Int32Array(h).fill(-1);
  const lasts = new Int32Array(h).fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (body.has(labels[y * w + x])) {
        if (firsts[y] < 0) firsts[y] = x;
        lasts[y] = x;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    if (firsts[y] < 0) continue;
    let first = firsts[y], last = lasts[y];
    for (let yy = Math.max(0, y - reach); yy <= Math.min(h - 1, y + reach); yy++) {
      if (firsts[yy] < 0) continue;
      first = Math.min(first, firsts[yy]);
      last = Math.max(last, lasts[yy]);
    }
    if (last - first < 2) continue;
    for (let x = first + 1; x < last; x++) {
      if (!arm.has(labels[row + x])) continue;
      let source = -1;
      for (let d = 1; d < w && source < 0; d++) {
        for (const xx of [x - d, x + d]) {
          if (xx < first || xx > last) continue;
          const i = row + xx;
          if (body.has(labels[i]) && !dark(i) && rgba[i * 4 + 3] >= OPAQUE) {
            source = i;
            break;
          }
        }
        if (x - d < first && x + d > last) break;
      }
      if (source >= 0) out.push(row + x, source);
    }
  }
  return out;
}

/** Paints a round brush of `label` onto the labels, only where the picture has pixels (Vault touch-up). */
export function paintLabels(labels: Uint8Array, rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, radius: number, label: number): void {
  const r2 = radius * radius;
  for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(h - 1, Math.ceil(cy + radius)); y++) {
    for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(w - 1, Math.ceil(cx + radius)); x++) {
      const i = y * w + x;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2 && rgba[i * 4 + 3] >= VISIBLE) labels[i] = label;
    }
  }
}

/** A part whose join runs through flat colour for more than this share of its edge would crack when it turns. */
const CRACK_SHARE = 0.1;
/** Round its pivot, a join is the joint itself (hidden by the pivot disc); this far, as a share of the shoulder width. */
const JOINT_ZONE = 0.22;

/**
 * The parts that would crack the picture if they turned: where a part meets another part without a
 * drawn line between them (a sleeve cut out of a shirt of the same colour, a collar cut from the
 * neck), turning it opens a visible crack. Joins round the part's own pivot don't count. A part is
 * listed when such joins are more than CRACK_SHARE of its edge.
 */
export function crackingParts(rgba: Uint8ClampedArray, w: number, h: number, joints: FullJoints, labels: Uint8Array): Set<BoneId> {
  const shoulderWidth = Math.hypot(joints.lS.x - joints.rS.x, joints.lS.y - joints.rS.y);
  const zone = Math.max(3, shoulderWidth * JOINT_ZONE);
  const pivots = PART_IDS.map((id) => jointAt(joints, PART_JOINTS[id].pivot));
  const seam = new Float64Array(PART_IDS.length + 1);
  const edge = new Float64Array(PART_IDS.length + 1);
  const bright = (i: number) => rgba[i * 4 + 3] >= OPAQUE && Math.max(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) >= OUTLINE;
  const alike = (i: number, j: number) =>
    Math.abs(rgba[i * 4] - rgba[j * 4]) + Math.abs(rgba[i * 4 + 1] - rgba[j * 4 + 1]) + Math.abs(rgba[i * 4 + 2] - rgba[j * 4 + 2]) < 90;
  const nearPivot = (label: number, x: number, y: number) => {
    const p = pivots[label - 1];
    return (x - p.x) ** 2 + (y - p.y) ** 2 <= zone * zone;
  };
  // The elbows: a sleeve's join between upper arm and forearm is the forearm's joint, hidden by its
  // pivot disc, so it isn't a crack in the upper arm either (else a plain sleeve locks the whole arm).
  const elbow = new Map([[labelOf('lUA'), labelOf('lFA')], [labelOf('lFA'), labelOf('lUA')], [labelOf('rUA'), labelOf('rFA')], [labelOf('rFA'), labelOf('rUA')]]);
  const atElbow = (a: number, b: number, x: number, y: number) =>
    elbow.get(a) === b && nearPivot(a === labelOf('lFA') || a === labelOf('rFA') ? a : b, x, y);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = labels[i];
      if (!a) continue;
      for (const j of [x + 1 < w ? i + 1 : -1, y + 1 < h ? i + w : -1]) {
        if (j < 0) continue;
        const b = labels[j];
        if (b === a) continue;
        edge[a]++;
        if (b) edge[b]++;
        if (!b || !bright(i) || !bright(j) || !alike(i, j)) continue;
        // A join through flat colour: it counts against the part that turns there, unless it is that
        // part's joint (or an elbow).
        if (atElbow(a, b, x, y)) continue;
        if (!nearPivot(a, x, y)) seam[a]++;
        if (!nearPivot(b, x, y)) seam[b]++;
      }
    }
  }
  const out = new Set<BoneId>();
  for (const id of PART_IDS) {
    const l = labelOf(id);
    if (id !== 'torso' && edge[l] > 0 && seam[l] / edge[l] > CRACK_SHARE) out.add(id);
  }
  return out;
}

/** How dark the drawn-in line is, as a share of the arm's own colour. */
const SEAM_SHADE = 0.55;

/** The arm parts, which gesture. */
export const ARM_PARTS: readonly BoneId[] = ['lUA', 'lFA', 'rUA', 'rFA'];

/**
 * Draws the line the picture left out where an arm was drawn as one with the body (a sleeve of the
 * shirt's colour): along the arm's own edge, inside it, in a darker shade of the arm. The arm then
 * reads as an arm over the shirt when it moves, not as the shirt stretching, so it can gesture
 * (and the body under it is already filled). Round the arm's own pivot the pivot disc hides the
 * join, so no line is drawn there. Returns the layers with those arms' pictures replaced.
 */
export function outlineSeams(
  layers: readonly PartLayer[], w: number, h: number, joints: FullJoints, labels: Uint8Array,
  ids: readonly BoneId[],
): PartLayer[] {
  if (!ids.length) return [...layers];
  const shoulderWidth = Math.hypot(joints.lS.x - joints.rS.x, joints.lS.y - joints.rS.y);
  const zone = Math.max(3, shoulderWidth * JOINT_ZONE);
  const torso = labelOf('torso');
  return layers.map((layer) => {
    if (!ids.includes(layer.id)) return layer;
    const own = labelOf(layer.id);
    const pivot = jointAt(joints, PART_JOINTS[layer.id].pivot);
    // The arm's pixels that touch the body: the seam.
    const seam: number[] = [];
    for (let y = Math.max(0, layer.y); y < Math.min(h, layer.y + layer.h); y++) {
      for (let x = Math.max(0, layer.x); x < Math.min(w, layer.x + layer.w); x++) {
        const i = y * w + x;
        if (labels[i] !== own || (x - pivot.x) ** 2 + (y - pivot.y) ** 2 <= zone * zone) continue;
        const touches = [x > 0 ? i - 1 : -1, x + 1 < w ? i + 1 : -1, y > 0 ? i - w : -1, y + 1 < h ? i + w : -1]
          .some((j) => j >= 0 && labels[j] === torso);
        if (touches) seam.push(x, y);
      }
    }
    if (!seam.length) return layer;
    const out = new Uint8ClampedArray(layer.rgba);
    for (let k = 0; k < seam.length; k += 2) {
      const o = ((seam[k + 1] - layer.y) * layer.w + seam[k] - layer.x) * 4;
      if (out[o + 3] < OPAQUE) continue;
      out[o] *= SEAM_SHADE;
      out[o + 1] *= SEAM_SHADE;
      out[o + 2] *= SEAM_SHADE;
    }
    return { ...layer, rgba: out };
  });
}
