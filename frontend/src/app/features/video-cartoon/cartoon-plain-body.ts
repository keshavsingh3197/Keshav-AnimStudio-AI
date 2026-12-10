/**
 * A plain body for a character made in another tool: their own head (face, hair, eyes, talking
 * mouth) on a body drawn here, on a skeleton whose joints are known exactly. A picture from
 * elsewhere already wears its clothes, and wardrobe clothes laid over painted clothes never sit
 * right (a boot between the feet, a shirt over a shirt); on the plain body every wardrobe piece
 * pins to a real joint, so it fits in every pose the rig makes: standing, sitting, gesturing,
 * turning, under any camera move.
 *
 * The geometry (plainBodyJoints) is pure and tested; the drawing needs a canvas.
 */
import { BoneId, FullJoints, V2 } from '../motion-copy/sprite-rig';
import { PuppetEyes, PuppetPartArt, PuppetViewArt, puppetView } from './cartoon-puppet-draw';

export interface HeadBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Sizes of the plain body, in the view's pixels. */
export interface PlainBodyShape {
  readonly joints: FullJoints;
  /** Where the neck meets the head (hidden under the head picture). */
  readonly neckY: number;
  readonly floorY: number;
  readonly arm: number;
  readonly leg: number;
}

/** The body is at least this many head heights below the head, so a chest-up picture still stands. */
const MIN_BODY_HEADS = 1.5;
/** And at most this many, so a tall picture's head isn't left on a pin. */
const MAX_BODY_HEADS = 3.2;

/**
 * The plain body's joints under `head`, its feet on `floorY` where that leaves room for a body,
 * else a cartoon body about two heads tall. The character's left is on the picture's right, as the
 * pose model and the rig have it. Pure.
 */
export function plainBodyJoints(head: HeadBox, floorY: number, centreX = head.x + head.w / 2): PlainBodyShape {
  const neckY = head.y + head.h * 0.94;
  const body = Math.min(Math.max(floorY - neckY, head.h * MIN_BODY_HEADS), head.h * MAX_BODY_HEADS);
  const floor = neckY + body;
  const half = Math.min(Math.max(head.w * 0.4, body * 0.14), body * 0.24);
  const shY = neckY + body * 0.05;
  const hipY = neckY + body * 0.45;
  const hip = half * 0.62;
  const kneeY = hipY + (floor - hipY) * 0.5;
  const ankleY = floor - body * 0.045;
  const x = centreX;
  const p = (dx: number, y: number): V2 => ({ x: x + dx, y });
  const joints: FullJoints = {
    head: p(0, head.y + head.h * 0.5),
    lS: p(half, shY), rS: p(-half, shY),
    lE: p(half + body * 0.035, shY + body * 0.21), rE: p(-half - body * 0.035, shY + body * 0.21),
    lW: p(half + body * 0.055, shY + body * 0.4), rW: p(-half - body * 0.055, shY + body * 0.4),
    lH: p(hip * 0.8, hipY), rH: p(-hip * 0.8, hipY),
    lK: p(hip * 0.85, kneeY), rK: p(-hip * 0.85, kneeY),
    lA: p(hip * 0.9, ankleY), rA: p(-hip * 0.9, ankleY),
  };
  return { joints, neckY, floorY: floor, arm: body * 0.075, leg: body * 0.1 };
}

/** The colour the plain body's shirt and shorts are drawn in: a neutral base layer the wardrobe covers. */
export const BASE_LAYER = '#e7e1d5';
const OUTLINE = '#2a2522';

/**
 * The character's front view with a plain body: the head (and its open-mouth picture and eyes)
 * from `view`, the rest drawn here. Null when the view has no head part to keep.
 */
export function plainBodyView(view: PuppetViewArt, skin?: string): PuppetViewArt | null {
  const whole = view.parts.find((p) => p.id === 'head');
  if (!whole || typeof document === 'undefined') return null;
  const colour = skin ?? view.eyes?.skin ?? skinOf(whole) ?? '#e9b48a';
  // What the picture wore under the chin (a collar, a tie, a necklace) goes: the drawn neck takes over.
  const head = trimAtChin(whole, colour);
  const centreX = view.eyes ? (view.eyes.left.x + view.eyes.right.x) / 2 : head.x + head.w / 2;
  const shape = plainBodyJoints(head, view.bounds.y + view.bounds.h, centreX);
  const parts: PuppetPartArt[] = [...bodyParts(shape, colour, head), head];
  const eyes: PuppetEyes | null = view.eyes;
  const j = shape.joints;
  const torso = j.lS.x - j.rS.x + shape.arm * 0.7;
  return { ...puppetView('front', j, parts, eyes), plain: true, limbs: { arm: shape.arm, leg: shape.leg, torso },
    smooth: { skin: colour, base: BASE_LAYER, outline: OUTLINE } };
}

/** `colour` as red, green, blue (a #rrggbb or rgb() string), or null. */
export function rgbOf(colour: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour.trim());
  if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)];
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(colour.trim());
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

/** One row of a head picture, as the chin finder reads it. */
export interface HeadRow {
  /** Share of the row's solid pixels that are the skin colour. */
  readonly skin: number;
  /** From the first to the last solid pixel, px. */
  readonly width: number;
}

/**
 * The row where the head picture's chin and neck end and something worn begins (a collar, a tie,
 * the top of a shirt): below the face, the skin gives way for a few rows running to something wider
 * than the face. A beard narrows as it goes down, so it is kept. Null when nothing worn is found.
 * Pure.
 */
export function chinCut(rows: readonly HeadRow[]): number | null {
  const start = Math.floor(rows.length * 0.6);
  let face = Infinity;
  for (let y = Math.floor(rows.length * 0.4); y < start; y++) if (rows[y].skin > 0.45 && rows[y].width > 0) face = Math.min(face, rows[y].width);
  const RUN = 3;
  for (let y = start; y + RUN <= rows.length; y++) {
    const r = rows[y];
    if (r.skin > 0.45 && r.width > 0) face = Math.min(face, r.width);
    let worn = true;
    for (let k = 0; k < RUN && worn; k++) {
      const q = rows[y + k];
      worn = q.width > 0 && q.skin < 0.3 && q.width > face * 1.1;
    }
    if (!worn || !Number.isFinite(face)) continue;
    // Step back up through the neck flaring into the clothes (a V-neck's edges) to where it was
    // narrowest: the drawn neck takes over from there.
    let cut = y;
    while (cut - 1 >= start && rows[cut - 1].width > face * 1.15) cut--;
    return cut;
  }
  // Too little of the clothes for that (a V-neck's edges at the bottom of the picture): the outline
  // narrows to the neck and widens again into the shoulders, which a beard never does.
  let neck = -1;
  for (let y = start; y < rows.length; y++) if (rows[y].width > 0 && (neck < 0 || rows[y].width < rows[neck].width)) neck = y;
  const last = rows.length - 1;
  if (neck >= 0 && last - neck >= 2 && rows[last].width > rows[neck].width * 1.3) return neck + 1;
  return null;
}

/** The head part cut off at the chin when something worn hangs below it (chinCut). */
function trimAtChin(head: PuppetPartArt, skin: string): PuppetPartArt {
  const tone = rgbOf(skin);
  const w = Math.max(1, Math.round(head.w)), h = Math.max(1, Math.round(head.h));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !tone) return { ...head };
  ctx.drawImage(head.picture, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const rows: HeadRow[] = [];
  for (let y = 0; y < h; y++) {
    let solid = 0, skinny = 0, first = -1, last = -1;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 128) continue;
      solid++;
      if (first < 0) first = x;
      last = x;
      const d = Math.abs(data[i] - tone[0]) + Math.abs(data[i + 1] - tone[1]) + Math.abs(data[i + 2] - tone[2]);
      if (d < 75) skinny++;
    }
    rows.push({ skin: solid ? skinny / solid : 0, width: first < 0 ? 0 : last - first + 1 });
  }
  const cut = chinCut(rows);
  if (cut === null) return { ...head };
  const crop = (picture: CanvasImageSource | null): HTMLCanvasElement | null => {
    if (!picture) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = cut;
    c.getContext('2d')!.drawImage(picture, 0, 0, w, h);
    return c;
  };
  return { ...head, picture: crop(head.picture)!, open: crop(head.open), w, h: cut };
}

/** The most common skin-like colour in the lower middle of the head picture (the chin and cheeks). */
function skinOf(head: PuppetPartArt): string | null {
  const w = Math.max(1, Math.round(head.w));
  const h = Math.max(1, Math.round(head.h));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(head.picture, 0, 0, w, h);
  const x0 = Math.floor(w * 0.32), x1 = Math.ceil(w * 0.68);
  const y0 = Math.floor(h * 0.62), y1 = Math.ceil(h * 0.84);
  const data = ctx.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  const counts = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    // Skin is warm and fairly light: red above green above blue, not near-white, not dark outline.
    if (a < 200 || !(r > g && g >= b) || r < 90 || r - b < 18 || r + g + b > 720) continue;
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best = -1, most = 0;
  for (const [key, n] of counts) if (n > most) [best, most] = [key, n];
  if (best < 0 || most < 6) return null;
  const c = (v: number) => ((v & 31) << 3) | 4;
  return `rgb(${c(best >> 10)}, ${c(best >> 5)}, ${c(best)})`;
}

type Draw = (ctx: CanvasRenderingContext2D) => void;

/** One part drawn into its own canvas covering `box` (view pixels). */
function part(id: BoneId, box: HeadBox, draw: Draw): PuppetPartArt {
  const x = Math.floor(box.x), y = Math.floor(box.y);
  const w = Math.max(2, Math.ceil(box.x + box.w) - x);
  const h = Math.max(2, Math.ceil(box.y + box.h) - y);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(-x, -y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  return { id, picture: canvas, open: null, x, y, w, h };
}

function boxOf(points: readonly V2[], pad: number): HeadBox {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

const lerp = (a: V2, b: V2, t: number): V2 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** A limb: an outlined round-ended tube from a to b, `width` thick, filled with `fill` (and `top` over its first share). */
function tube(ctx: CanvasRenderingContext2D, a: V2, b: V2, width: number, line: number, fill: string, top?: { colour: string; share: number }): void {
  const stroke = (from: V2, to: V2, w: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };
  stroke(a, b, width + line * 2, OUTLINE);
  stroke(a, b, width, fill);
  if (top) {
    const end = lerp(a, b, top.share);
    stroke(a, end, width + line * 2, OUTLINE);
    stroke(a, end, width, top.colour);
  }
}

function blob(ctx: CanvasRenderingContext2D, c: V2, rx: number, ry: number, line: number, fill: string, angle = 0): void {
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

function bodyParts(s: PlainBodyShape, skin: string, head: HeadBox): PuppetPartArt[] {
  const j = s.joints;
  const line = Math.max(1.5, s.leg * 0.09);
  const pad = s.leg + line * 2;
  const out: PuppetPartArt[] = [];

  // Legs: the base layer's shorts over the top of each thigh, a foot pointing a little outward.
  for (const side of ['l', 'r'] as const) {
    const H = j[`${side}H`], K = j[`${side}K`], A = j[`${side}A`];
    const out1 = side === 'l' ? 1 : -1;
    out.push(part(`${side}Th`, boxOf([H, K], pad), (ctx) => tube(ctx, H, K, s.leg, line, skin, { colour: BASE_LAYER, share: 0.42 })));
    const toe = { x: A.x + out1 * s.leg * 0.35, y: A.y + s.leg * 0.32 };
    out.push(part(`${side}Sh`, boxOf([K, A, toe], pad), (ctx) => {
      tube(ctx, K, A, s.leg * 0.9, line, skin);
      blob(ctx, toe, s.leg * 0.62, s.leg * 0.34, line, skin, out1 * 0.15);
    }));
  }

  // Torso: neck, then a plain vest from the shoulders to the hips (the wardrobe's shirts cover it).
  const top = j.lS.y - s.arm * 0.45;
  const hipY = j.lH.y + s.leg * 0.3;
  const shoulderHalf = (j.lS.x - j.rS.x) / 2 + s.arm * 0.35;
  const hipHalf = (j.lH.x - j.rH.x) / 2 + s.leg * 0.55;
  const cx = (j.lS.x + j.rS.x) / 2;
  out.push(part('torso', boxOf([
    { x: cx - shoulderHalf, y: Math.min(top, s.neckY - head.h * 0.08) }, { x: cx + shoulderHalf, y: hipY },
    { x: cx - hipHalf, y: hipY }, { x: cx + hipHalf, y: hipY },
  ], line * 3), (ctx) => {
    const neckW = shoulderHalf * 0.45;
    ctx.fillStyle = skin;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.rect(cx - neckW / 2, s.neckY - head.h * 0.08, neckW, top - s.neckY + head.h * 0.08 + s.arm);
    ctx.fill();
    ctx.stroke();
    // A soft vest, not a box: round shoulders the arms grow out of, sides easing in to the waist,
    // a rounded hem.
    const r = Math.min(shoulderHalf * 0.45, s.arm * 1.4);
    const waist = Math.max(hipHalf, shoulderHalf * 0.84);
    const hem = r * 0.5;
    const side = (sign: 1 | -1, down: boolean) => {
      const from = { x: cx + sign * shoulderHalf, y: top + r };
      const to = { x: cx + sign * waist, y: hipY - hem };
      const bend = { x: cx + sign * (waist + (shoulderHalf - waist) * 0.35), y: (from.y + to.y) / 2 };
      if (down) ctx.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
      else ctx.quadraticCurveTo(bend.x, bend.y, from.x, from.y);
    };
    ctx.beginPath();
    ctx.moveTo(cx - shoulderHalf, top + r);
    ctx.quadraticCurveTo(cx - shoulderHalf, top, cx - shoulderHalf + r, top);
    ctx.lineTo(cx + shoulderHalf - r, top);
    ctx.quadraticCurveTo(cx + shoulderHalf, top, cx + shoulderHalf, top + r);
    side(1, true);
    ctx.quadraticCurveTo(cx + waist, hipY, cx + waist - hem, hipY);
    ctx.lineTo(cx - waist + hem, hipY);
    ctx.quadraticCurveTo(cx - waist, hipY, cx - waist, hipY - hem);
    side(-1, false);
    ctx.closePath();
    ctx.fillStyle = BASE_LAYER;
    ctx.fill();
    ctx.stroke();
  }));

  // Arms: bare from the shoulder, a round hand past the wrist.
  for (const side of ['l', 'r'] as const) {
    const S = j[`${side}S`], E = j[`${side}E`], W = j[`${side}W`];
    const hand = lerp(E, W, 1.12);
    out.push(part(`${side}UA`, boxOf([S, E], pad), (ctx) => tube(ctx, S, E, s.arm, line, skin)));
    out.push(part(`${side}FA`, boxOf([E, W, hand], pad), (ctx) => {
      tube(ctx, E, W, s.arm * 0.92, line, skin);
      blob(ctx, hand, s.arm * 0.72, s.arm * 0.8, line, skin);
    }));
  }
  return out;
}
