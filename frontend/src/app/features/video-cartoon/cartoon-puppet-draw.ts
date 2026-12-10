/**
 * Draws a layered puppet (cartoon-puppet.ts) on a 2D canvas: each part picture is laid down with
 * its own rigid transform, back to front, so nothing is ever stretched. Used by Video → Cartoon and
 * by the Creative Vault's parts preview, so both show exactly the same motion.
 */
import { BoneId, FullJoints, JointName, Joints, SpriteRig, V2 } from '../motion-copy/sprite-rig';
import { OutfitPiece, Placement, WardrobeFrame, drawPlacement, layered, placePiece } from './cartoon-wardrobe';
import {
  PART_IDS, PuppetFacing, applyAffine, mirrorAffine, partOrder, partTransform, partsBounds, posedJoints,
} from './cartoon-puppet';

export interface PuppetPartArt {
  readonly id: BoneId;
  readonly picture: CanvasImageSource;
  /** The open-mouth head, for talking. */
  readonly open: CanvasImageSource | null;
  /** Where the part sits in the view's pixel space. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where a view's eyes are (its pixel space) and how big, for blinking. */
export interface PuppetEyes {
  readonly left: V2;
  readonly right: V2;
  readonly radius: number;
  readonly skin: string;
  /** The whites' half width and half height, when known (found from the picture): the pupils move inside them. */
  readonly rx?: number;
  readonly ry?: number;
}

export interface PuppetViewArt {
  readonly facing: PuppetFacing;
  readonly rig: SpriteRig;
  readonly parts: readonly PuppetPartArt[];
  /** The box all the parts fill at rest. */
  readonly bounds: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly eyes: PuppetEyes | null;
  /** Cut automatically and never checked: moved gently so the joins don't show. */
  readonly gentle?: boolean;
  /** Parts that would crack the picture if they turned (cartoon-parts crackingParts): they keep their rest pose. */
  readonly locked?: ReadonlySet<BoneId>;
  /** Arms given the outline the picture left out (cartoon-parts outlineSeams): they gesture less far. */
  readonly lined?: ReadonlySet<BoneId>;
  /** A plain body drawn here (cartoon-plain-body.ts): its joints are exact, so nothing about it is guessed. */
  readonly plain?: boolean;
  /** The plain body's limb and torso thickness (view pixels): the wardrobe sizes its pieces to them. */
  readonly limbs?: { readonly arm: number; readonly leg: number; readonly torso: number };
  /** A plain body's colours: its arms and legs are drawn each frame as smooth strokes (drawSmoothLimb). */
  readonly smooth?: { readonly skin: string; readonly base: string; readonly outline: string };
}

/** The upper part of each limb, and the lower one drawn with it as one stroke. */
const LIMB_OF_UPPER: Partial<Record<BoneId, { lower: BoneId; joints: [JointName, JointName, JointName]; leg: boolean; side: 1 | -1 }>> = {
  lUA: { lower: 'lFA', joints: ['lS', 'lE', 'lW'], leg: false, side: 1 },
  rUA: { lower: 'rFA', joints: ['rS', 'rE', 'rW'], leg: false, side: -1 },
  lTh: { lower: 'lSh', joints: ['lH', 'lK', 'lA'], leg: true, side: 1 },
  rTh: { lower: 'rSh', joints: ['rH', 'rK', 'rA'], leg: true, side: -1 },
};
const LOWER_PARTS = new Set<BoneId>(['lFA', 'rFA', 'lSh', 'rSh']);

/** The driver joint that turns each part: without it the part keeps its rest direction. */
const TURNED_BY: Record<BoneId, JointName | null> = {
  torso: null, head: 'head', lUA: 'lE', lFA: 'lW', rUA: 'rE', rFA: 'rW', lTh: 'lK', lSh: 'lA', rTh: 'rK', rSh: 'rA',
};

/** The driver without the joints that would turn the view's locked parts. */
export function withoutLocked(driver: Joints, locked: ReadonlySet<BoneId> | undefined): Joints {
  if (!locked?.size) return driver;
  const out: Joints = { ...driver };
  for (const id of locked) {
    const joint = TURNED_BY[id];
    if (joint) delete out[joint];
  }
  return out;
}

export interface PuppetArt {
  readonly views: ReadonlyMap<PuppetFacing, PuppetViewArt>;
}

/** A view ready to draw, from its joints and part pictures. */
export function puppetView(facing: PuppetFacing, joints: FullJoints, parts: readonly PuppetPartArt[], eyes: PuppetEyes | null = null): PuppetViewArt {
  return { facing, rig: new SpriteRig(joints), parts, bounds: partsBounds(parts), eyes };
}

export interface PuppetPlacement {
  /** The character's centre across the canvas, px; also the mirror line. */
  readonly x: number;
  /** Where its feet go, px. */
  readonly floorY: number;
  /** Its height, px. */
  readonly h: number;
}

export interface PuppetDrawOptions {
  readonly mirrored?: boolean;
  readonly talking?: boolean;
  readonly shut?: boolean;
  /**
   * Where the eyes look across the picture, -1 (to the canvas's left) to 1 (right): the pupils move
   * that way inside the eyes, so a front view still looks at the person it talks with.
   */
  readonly look?: number;
  /**
   * How far a front view turns toward the person it faces, -1 (to the canvas's left) to 1 (right):
   * the head's face slides that way and its far side narrows (and the body a little), the 2D
   * cut-out way of drawing a 3/4 turn from a front picture.
   */
  readonly turn?: number;
  /** What the character wears from the wardrobe (cartoon-wardrobe.ts), each piece moving with its part. */
  readonly outfit?: readonly OutfitPiece[];
}

/** How far the face slides at a full turn, as a share of the head's half width; and the body's. */
export const HEAD_TURN = 0.32;
export const BODY_TURN = 0.1;
/** How much of the face's slide the whole head gives back. */
const HEAD_BACK = 0.45;
/** The half width of the face that turns, in eye spacings. */
const FACE_PER_EYES = 1.05;

/**
 * Where `x` lands when a picture centred on `cx` (half width `r`) turns by `s`: the middle slides by
 * `s * r` and the edges stay, so the outline keeps its width and the far side narrows. Monotonic
 * while |s| < 0.5, so nothing folds over.
 */
export function turnWarp(x: number, cx: number, r: number, s: number): number {
  if (r <= 0) return x;
  const u = (x - cx) / r;
  if (u <= -1 || u >= 1) return x;
  return cx + r * (u + s * (1 - u * u));
}

/** How far the pupils move at a full look, and the part of the eye they move inside, as shares of the eye's size. */
const LOOK_SHIFT = 0.28;
const LOOK_CLIP = 0.72;

/**
 * Draws the puppet in the driver's pose (directions only, in any units), its rest outline scaled to
 * `place.h` and standing on `place.floorY`. Returns where its joints landed on the canvas.
 */
export function drawPuppet(
  ctx: CanvasRenderingContext2D, art: PuppetViewArt, driver: Joints, place: PuppetPlacement, o: PuppetDrawOptions = {},
): FullJoints {
  const rig = art.rig;
  const xf = rig.pose(driver, { x: 0, y: 0 });
  const b = art.bounds;
  const k = place.h / b.h;
  const view = {
    k,
    hip: rig.hipMid,
    screen: { x: place.x + k * (rig.hipMid.x - (b.x + b.w / 2)), y: place.floorY - k * (b.y + b.h - rig.hipMid.y) },
  };
  const matrix = (id: BoneId) => {
    const m = partTransform(xf[PART_IDS.indexOf(id)], view);
    return o.mirrored ? mirrorAffine(m, place.x) : m;
  };

  const posed = posedJoints(rig.rest, xf);
  const byId = new Map(art.parts.map((p) => [p.id, p]));
  // Parts are placed on top of whatever transform the canvas already has (a turn, a camera move).
  const base = ctx.getTransform();
  const order = partOrder(art.facing, posed);
  const worn = wornPieces(art, o.outfit);
  // A part's wardrobe pieces go on with it; the head's wait for the eyes (glasses over the pupils).
  const drawWorn = (target: CanvasRenderingContext2D, at: DOMMatrix, id: BoneId) => {
    for (const w of worn) {
      if (w.at.part !== id) continue;
      target.setTransform(at.multiply(asMatrix(matrix(id))));
      drawPlacement(target, w.piece, w.at);
    }
  };
  const onCanvasEarly = (p: V2): V2 => {
    const q = { x: view.screen.x + k * (p.x - view.hip.x), y: view.screen.y + k * (p.y - view.hip.y) };
    return o.mirrored ? { x: 2 * place.x - q.x, y: q.y } : q;
  };
  const drawParts = (target: CanvasRenderingContext2D, at: DOMMatrix, ids: readonly BoneId[]) => {
    target.save();
    for (const id of ids) {
      // A plain body's limb is one smooth stroke through its three joints, so it bends with no seam.
      const limb = art.smooth && art.limbs ? LIMB_OF_UPPER[id] : undefined;
      if (limb && art.smooth && art.limbs) {
        target.setTransform(at);
        const [a, b, c] = limb.joints.map((n) => posed[n]);
        drawSmoothLimb(target, a, b, c, limb, art.limbs, art.smooth, k, onCanvasEarly);
        drawWorn(target, at, id);
        drawWorn(target, at, limb.lower);
        continue;
      }
      if (art.smooth && LOWER_PARTS.has(id)) continue;
      const part = byId.get(id);
      if (!part) continue;
      target.setTransform(at.multiply(asMatrix(matrix(id))));
      const picture = id === 'head' && o.talking && part.open ? part.open : part.picture;
      target.drawImage(picture, part.x, part.y, part.w, part.h);
      if (id !== 'head') drawWorn(target, at, id);
    }
    target.restore();
  };
  const drawHeadWorn = (target: CanvasRenderingContext2D, at: DOMMatrix) => {
    target.save();
    drawWorn(target, at, 'head');
    target.restore();
  };
  const turn = Math.max(-1, Math.min(1, o.turn ?? 0));
  const turned = Math.abs(turn) > 0.02 && typeof document !== 'undefined'
    && drawTurned(ctx, base, order, byId, matrix, place, art.bounds.w * k, turn, art.eyes, drawParts, (target, at) => {
      drawEyes(target, at, art, byId, matrix, o);
      drawHeadWorn(target, at);
    });
  if (!turned) {
    drawParts(ctx, base, order);
    drawEyes(ctx, base, art, byId, matrix, o);
    drawHeadWorn(ctx, base);
  }

  const onCanvas = (p: V2): V2 => {
    const q = { x: view.screen.x + k * (p.x - view.hip.x), y: view.screen.y + k * (p.y - view.hip.y) };
    return o.mirrored ? { x: 2 * place.x - q.x, y: q.y } : q;
  };
  const out = {} as FullJoints;
  for (const name of Object.keys(posed) as (keyof FullJoints)[]) out[name] = onCanvas(posed[name]);
  return out;
}

/** The outfit's pieces placed on this view (in its pixel space, by the part each moves with). */
function wornPieces(art: PuppetViewArt, outfit: readonly OutfitPiece[] | undefined): { piece: OutfitPiece; at: Placement }[] {
  if (!outfit?.length) return [];
  const head = art.parts.find((p) => p.id === 'head');
  const frame: WardrobeFrame = {
    // A picture's ankles are the pose model's guess, often wrong on a cartoon: shoes go on the feet the picture shows.
    joints: art.plain || art.facing !== 'front' ? art.rig.rest : withFeet(art),
    eyes: art.eyes,
    head: head ? { x: head.x, y: head.y, w: head.w, h: head.h } : null,
    floorY: art.bounds.y + art.bounds.h,
    limbs: art.limbs,
  };
  return layered(outfit).flatMap((piece) => placePiece(piece, frame).map((at) => ({ piece, at })));
}

const feetCache = new WeakMap<PuppetViewArt, FullJoints>();

/** The view's rest joints with each ankle moved across to the middle of the foot the picture shows. */
function withFeet(art: PuppetViewArt): FullJoints {
  const cached = feetCache.get(art);
  if (cached) return cached;
  let joints = art.rig.rest;
  try {
    const found = feetOf(art);
    if (found) joints = { ...joints, lA: { x: found.left, y: joints.lA.y }, rA: { x: found.right, y: joints.rA.y } };
  } catch {
    // No canvas to read the picture with (a test): the pose model's ankles stand.
  }
  feetCache.set(art, joints);
  return joints;
}

/**
 * Where the two feet are across the view, from the bottom of the leg parts' pictures: the solid
 * columns in the lowest band, split at the widest gap (or the middle when the feet touch). Null
 * when the band shows no two feet. `left` is the character's left (the picture's right).
 */
export function feetOf(art: PuppetViewArt): { left: number; right: number } | null {
  if (typeof document === 'undefined') return null;
  const b = art.bounds;
  const band = Math.max(3, Math.round(b.h * 0.06));
  const x0 = Math.floor(b.x), w = Math.max(2, Math.ceil(b.w));
  const y0 = Math.floor(b.y + b.h - band);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = band;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const legs = art.parts.filter((p) => p.id === 'lSh' || p.id === 'rSh' || p.id === 'lTh' || p.id === 'rTh');
  for (const p of legs.length ? legs : art.parts) ctx.drawImage(p.picture, p.x - x0, p.y - y0, p.w, p.h);
  const data = ctx.getImageData(0, 0, w, band).data;
  const solid: boolean[] = [];
  for (let x = 0; x < w; x++) {
    let n = 0;
    for (let y = 0; y < band; y++) if (data[(y * w + x) * 4 + 3] > 128) n++;
    solid.push(n >= band * 0.25);
  }
  const first = solid.indexOf(true), last = solid.lastIndexOf(true);
  if (first < 0 || last - first < w * 0.05) return null;
  // The widest run of empty columns between the outer edges splits the feet.
  let gapStart = -1, gapEnd = -1, runStart = -1;
  for (let x = first; x <= last; x++) {
    if (!solid[x]) { if (runStart < 0) runStart = x; continue; }
    if (runStart >= 0 && x - runStart > gapEnd - gapStart) [gapStart, gapEnd] = [runStart, x];
    runStart = -1;
  }
  const split = gapEnd > gapStart && gapStart >= 0 ? (gapStart + gapEnd) / 2 : (first + last) / 2;
  const centre = (from: number, to: number) => {
    let sum = 0, n = 0;
    for (let x = Math.ceil(from); x <= Math.floor(to); x++) if (solid[x]) { sum += x; n++; }
    return n ? sum / n : (from + to) / 2;
  };
  const pictureLeft = x0 + centre(first, split);
  const pictureRight = x0 + centre(split, last);
  return { left: pictureRight, right: pictureLeft };
}

/**
 * One limb of a plain body, drawn smooth: an outlined round-jointed stroke from `a` through `b`
 * to `c` (rig pixels, mapped by `toCanvas`), shorts over the top of a thigh, then a round hand or a
 * foot pointing a little outward.
 */
function drawSmoothLimb(
  ctx: CanvasRenderingContext2D, a: V2, b: V2, c: V2, limb: { leg: boolean; side: 1 | -1 },
  sizes: { arm: number; leg: number }, colours: { skin: string; base: string; outline: string }, k: number,
  toCanvas: (p: V2) => V2,
): void {
  const width = (limb.leg ? sizes.leg : sizes.arm) * k;
  const line = Math.max(1.2, sizes.leg * 0.09 * k);
  const [A, B, C] = [a, b, c].map(toCanvas);
  const stroke = (pts: readonly V2[], w: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = (p: V2, rx: number, ry: number, angle: number) => {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = colours.skin;
    ctx.fill();
    ctx.lineWidth = line;
    ctx.strokeStyle = colours.outline;
    ctx.stroke();
  };
  const dir = { x: c.x - b.x, y: c.y - b.y };
  stroke([A, B, C], width + line * 2, colours.outline);
  stroke([A, B, C], width, colours.skin);
  if (limb.leg) {
    const hem = { x: a.x + (b.x - a.x) * 0.42, y: a.y + (b.y - a.y) * 0.42 };
    stroke([A, toCanvas(hem)], width + line * 2, colours.outline);
    stroke([A, toCanvas(hem)], width, colours.base);
    // The foot, toes out to the character's own side, along the shin's direction turned flat.
    const toe = toCanvas({ x: c.x + limb.side * sizes.leg * 0.35, y: c.y + sizes.leg * 0.32 });
    const angle = Math.atan2(toe.y - C.y, toe.x - C.x) * 0.25;
    end(toe, sizes.leg * 0.62 * k, sizes.leg * 0.34 * k, angle);
  } else {
    const len = Math.hypot(dir.x, dir.y) || 1;
    const hand = toCanvas({ x: c.x + (dir.x / len) * sizes.arm * 0.55, y: c.y + (dir.y / len) * sizes.arm * 0.55 });
    end(hand, sizes.arm * 0.72 * k, sizes.arm * 0.8 * k, 0);
  }
}

type AffineLike = { a: number; b: number; c: number; d: number; e: number; f: number };
const asMatrix = (m: AffineLike) => new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]);

/** The pupils looking (the head picture again, shifted, inside each eye: the outline stays) and shut lids. */
function drawEyes(
  ctx: CanvasRenderingContext2D, base: DOMMatrix, art: PuppetViewArt, byId: ReadonlyMap<BoneId, PuppetPartArt>,
  matrix: (id: BoneId) => AffineLike, o: PuppetDrawOptions,
): void {
  const look = Math.max(-1, Math.min(1, o.look ?? 0));
  const head = byId.get('head');
  if (look && !o.shut && art.eyes && head) {
    const rx = art.eyes.rx ?? art.eyes.radius;
    const ry = art.eyes.ry ?? art.eyes.radius * 0.85;
    const shift = look * (o.mirrored ? -1 : 1) * rx * LOOK_SHIFT;
    const picture = o.talking && head.open ? head.open : head.picture;
    ctx.save();
    ctx.setTransform(base.multiply(asMatrix(matrix('head'))));
    ctx.beginPath();
    for (const eye of [art.eyes.left, art.eyes.right]) {
      ctx.moveTo(eye.x + rx * LOOK_CLIP, eye.y);
      ctx.ellipse(eye.x, eye.y, rx * LOOK_CLIP, ry * LOOK_CLIP, 0, 0, Math.PI * 2);
    }
    ctx.clip();
    ctx.drawImage(picture, head.x + shift, head.y, head.w, head.h);
    ctx.restore();
  }
  if (o.shut && art.eyes) {
    const m = matrix('head');
    const angle = Math.atan2(m.b, m.a);
    const scale = Math.hypot(m.a, m.b);
    ctx.save();
    ctx.setTransform(base);
    for (const eye of [art.eyes.left, art.eyes.right]) {
      const rx = (art.eyes.rx ? art.eyes.rx * 1.1 : art.eyes.radius) * scale;
      const ry = (art.eyes.ry ? art.eyes.ry * 1.1 : art.eyes.radius * 0.8) * scale;
      drawPuppetLid(ctx, applyAffine(m, eye), rx, ry, angle, art.eyes.skin);
    }
    ctx.restore();
  }
}

/** Scratch canvases for drawing a turn: the parts behind the head, the head, the parts in front. */
let scratch: HTMLCanvasElement[] = [];

/**
 * Draws the puppet turned: the parts behind the head, the head (with its eyes) and the parts in
 * front are each drawn flat into a scratch canvas, then laid on the canvas in thin columns slid by
 * turnWarp, the body a little and the head more, the head following where the body moved its neck.
 * False when it couldn't (no room on the canvas), so the caller draws it flat.
 */
function drawTurned(
  ctx: CanvasRenderingContext2D, base: DOMMatrix, order: readonly BoneId[], byId: ReadonlyMap<BoneId, PuppetPartArt>,
  matrix: (id: BoneId) => AffineLike, place: PuppetPlacement, restWidth: number, turn: number, eyes: PuppetEyes | null,
  drawParts: (target: CanvasRenderingContext2D, at: DOMMatrix, ids: readonly BoneId[]) => void,
  drawEyesOn: (target: CanvasRenderingContext2D, at: DOMMatrix) => void,
): boolean {
  const head = byId.get('head');
  const split = order.indexOf('head');
  if (!head || split < 0) return false;
  // Room for arms out to the side or over the head.
  const half = restWidth / 2 + place.h * 0.4;
  const p = base.transformPoint({ x: place.x - half, y: place.floorY - place.h * 1.4 });
  const q = base.transformPoint({ x: place.x + half, y: place.floorY + place.h * 0.05 });
  const x0 = Math.max(0, Math.floor(Math.min(p.x, q.x)));
  const y0 = Math.max(0, Math.floor(Math.min(p.y, q.y)));
  const x1 = Math.min(ctx.canvas.width, Math.ceil(Math.max(p.x, q.x)));
  const y1 = Math.min(ctx.canvas.height, Math.ceil(Math.max(p.y, q.y)));
  const w = x1 - x0, h = y1 - y0;
  if (w < 2 || h < 2) return false;
  if (scratch.length < 3) scratch = [0, 1, 2].map(() => document.createElement('canvas'));
  const layers = scratch.map((c) => {
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
    const l = c.getContext('2d');
    l?.setTransform(1, 0, 0, 1, 0, 0);
    l?.clearRect(0, 0, w, h);
    return l;
  });
  if (layers.some((l) => !l)) return false;
  const [back, top, front] = layers as CanvasRenderingContext2D[];
  const at = new DOMMatrix().translate(-x0, -y0).multiply(base);
  drawParts(back, at, order.slice(0, split));
  drawParts(top, at, ['head']);
  drawEyesOn(top, at);
  drawParts(front, at, order.slice(split + 1));

  // The body turns about the character's middle (over its own width, so it doesn't drift toward
  // the other person), the head about its own centre.
  const scale = Math.hypot(base.a, base.b);
  const bodyX = base.transformPoint({ x: place.x, y: 0 }).x;
  const bodyR = (restWidth / 2) * scale;
  const m = matrix('head');
  // The face turns: centred on the eyes and about as wide as they are apart, so the features slide
  // and the outline (ears, hair) stays. Without known eyes, over what is drawn of the head.
  let faceX: number, faceR: number;
  if (eyes) {
    faceX = (eyes.left.x + eyes.right.x) / 2;
    faceR = Math.abs(eyes.right.x - eyes.left.x) * FACE_PER_EYES;
  } else {
    const span = opaqueSpan(head.picture);
    faceX = head.x + head.w * (span.left + span.right) / 2;
    faceR = head.w * (span.right - span.left) * 0.4;
  }
  const hc = base.transformPoint(applyAffine(m, { x: faceX, y: head.y + head.h / 2 }));
  const headR = faceR * Math.hypot(m.a, m.b) * scale;
  // The skull stays about where it was: the whole head moves back by part of the face's slide, so
  // the features turn toward the other person instead of the head pushing into them.
  const neckShift = turnWarp(hc.x, bodyX, bodyR, BODY_TURN * turn) - hc.x - HEAD_BACK * HEAD_TURN * turn * headR;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  laySlid(ctx, scratch[0], x0, y0, w, h, bodyX, bodyR, BODY_TURN * turn, 0);
  laySlid(ctx, scratch[1], x0, y0, w, h, hc.x, headR, HEAD_TURN * turn, neckShift);
  laySlid(ctx, scratch[2], x0, y0, w, h, bodyX, bodyR, BODY_TURN * turn, 0);
  ctx.restore();
  return true;
}

/** Where a picture has anything drawn across it, as shares of its width; worked out once per picture. */
const spans = new WeakMap<object, { left: number; right: number }>();
function opaqueSpan(picture: CanvasImageSource): { left: number; right: number } {
  const known = spans.get(picture);
  if (known) return known;
  let span = { left: 0, right: 1 };
  try {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) {
      g.drawImage(picture, 0, 0, 64, 64);
      const a = g.getImageData(0, 0, 64, 64).data;
      let l = 64, rr = -1;
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        if (a[(y * 64 + x) * 4 + 3] > 40) {
          if (x < l) l = x;
          if (x > rr) rr = x;
        }
      }
      if (rr >= l) span = { left: l / 64, right: (rr + 1) / 64 };
    }
  } catch {
    // A picture that can't be read back (cross-origin) turns over its whole width.
  }
  spans.set(picture, span);
  return span;
}

/** Columns of `src` (its top left at x0, y0 on the canvas) laid slid by turnWarp, then moved by `shift`. */
function laySlid(
  ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, x0: number, y0: number, w: number, h: number,
  cx: number, r: number, s: number, shift: number,
): void {
  const a = Math.max(x0, cx - r), b = Math.min(x0 + w, cx + r);
  // Outside the turning span: as it is.
  if (a > x0) ctx.drawImage(src, 0, 0, a - x0, h, x0 + shift, y0, a - x0, h);
  if (b < x0 + w) ctx.drawImage(src, b - x0, 0, x0 + w - b, h, b + shift, y0, x0 + w - b, h);
  if (b <= a) return;
  const n = Math.max(8, Math.min(64, Math.round((b - a) / 4)));
  for (let i = 0; i < n; i++) {
    const sa = a + ((b - a) * i) / n, sb = a + ((b - a) * (i + 1)) / n;
    const da = turnWarp(sa, cx, r, s) + shift, db = turnWarp(sb, cx, r, s) + shift;
    if (db - da < 0.05) continue;
    // A hair of overlap so the columns never show a seam.
    ctx.drawImage(src, sa - x0, 0, sb - sa, h, da, y0, db - da + 0.5, h);
  }
}

/** A shut eye: covered in skin colour with a curved lash line. */
function drawPuppetLid(ctx: CanvasRenderingContext2D, c: V2, rx: number, ry: number, angle: number, skinColour: string): void {
  if (rx < 1) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.fillStyle = skinColour;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 25, 20, 0.9)';
  ctx.lineWidth = Math.max(1.5, rx * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.85, 0);
  ctx.quadraticCurveTo(0, rx * 0.45, rx * 0.85, 0);
  ctx.stroke();
  ctx.restore();
}

/** The parts drawn at rest into a canvas of the view's size (to find the eyes, or as a thumbnail). */
export function restPicture(parts: readonly PuppetPartArt[], width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const order: BoneId[] = ['lTh', 'lSh', 'rTh', 'rSh', 'torso', 'head', 'lUA', 'lFA', 'rUA', 'rFA'];
  for (const id of order) {
    const p = parts.find((x) => x.id === id);
    if (p) ctx.drawImage(p.picture, p.x, p.y, p.w, p.h);
  }
  return canvas;
}
