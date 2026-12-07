/**
 * Rigs a Creative Vault character picture for Video → Cartoon: the pose model finds the joints on
 * the (full-body, cut-out) picture once, and the picture becomes a skinned mesh that bends at the
 * shoulders, elbows, hips and knees, as Motion Copy does. Also finds the eyes, for blinking.
 *
 * Cartoon characters the model doesn't see as a body (big heads, short bodies) are rigged from their
 * cut-out shape instead. A picture neither can read (a chest-up portrait) gets no rig and is drawn
 * flat, as before, but still blinks when its eyes were found.
 */
import { VisionEngine } from '../live-camera/vision-engine';
import { MotionPoint } from '../live-camera/motion';
import { BoneXform, FullJoints, Mesh, SpriteRenderer, SpriteRig, V2, buildMesh, readJoints } from '../motion-copy/sprite-rig';
import { POSE_EYES } from './cartoon-body';
import { PuppetArt } from './cartoon-puppet-draw';
import { maskWeights, partLimbs } from './cartoon-segments';
import { silhouetteJoints } from './cartoon-silhouette';

/**
 * Where a character's eyes are on its picture (0-1 of its width and height, so it fits both mouth
 * pictures at any size), how big, and its skin colour for the eyelids.
 */
export interface CharacterEyes {
  readonly left: V2;
  readonly right: V2;
  /** Eyelid half-width, as a share of the picture's width. */
  readonly radius: number;
  readonly skin: string;
}

export interface CharacterRig {
  readonly rig: SpriteRig;
  readonly mesh: Mesh;
  readonly renderer: SpriteRenderer;
  /** The WebGL canvas the character is drawn on, the size of the output, transparent around it. */
  readonly canvas: HTMLCanvasElement;
  readonly positions: Float32Array;
  readonly width: number;
  readonly height: number;
  /** True when the renderer holds an open-mouth picture too. */
  readonly hasOpen: boolean;
}

export interface CharacterFigure {
  readonly rig: CharacterRig | null;
  readonly eyes: CharacterEyes | null;
  /**
   * The character's layered parts from the Creative Vault, when it has them: drawn as a puppet of
   * rigid parts instead of the warped mesh, and turned towards whoever it talks to.
   */
  readonly puppet?: PuppetArt | null;
}

/**
 * The joints of a character picture (a canvas, transparent around the character): the pose model's,
 * else read from its cut-out shape; null when neither can read it (a chest-up portrait).
 */
export function jointsOfPicture(picture: HTMLCanvasElement, engine: VisionEngine | null): FullJoints | null {
  const w = picture.width;
  const h = picture.height;
  const pixels = picture.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);
  if (engine) {
    const flat = document.createElement('canvas');
    flat.width = w;
    flat.height = h;
    const ctx = flat.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(picture, 0, 0);
    try {
      const points = engine.analyseStill(flat, false).body?.points;
      const full = points ? SpriteRig.complete(readJoints(points, w, h, 0.3)) : null;
      if (full) return full;
    } catch {
      // The shape below still works.
    }
  }
  return silhouetteJoints(pixels.data, w, h);
}

/**
 * The eyes of a character picture (a canvas, transparent around the character), as rigCharacter
 * finds them; null when the pose model can't see them.
 */
export function eyesOfPicture(picture: HTMLCanvasElement, engine: VisionEngine): CharacterEyes | null {
  const w = picture.width;
  const h = picture.height;
  const flat = document.createElement('canvas');
  flat.width = w;
  flat.height = h;
  const ctx = flat.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(picture, 0, 0);
  try {
    const points = engine.analyseStill(flat, false).body?.points;
    const pixels = picture.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);
    return points ? findEyes(points, pixels, w, h) : null;
  } catch {
    return null;
  }
}

const MAX_SIDE = 1024;
const MIN_EYE_VISIBLE = 0.15;

/** Rigs one character. Never throws: anything the model can't read just leaves that part out. */
export function rigCharacter(
  closed: ImageBitmap, open: ImageBitmap | null, engine: VisionEngine, outW: number, outH: number,
): CharacterFigure {
  const scale = Math.min(1, MAX_SIDE / Math.max(closed.width, closed.height));
  const w = Math.max(2, Math.round(closed.width * scale));
  const h = Math.max(2, Math.round(closed.height * scale));

  const picture = canvasOf(closed, w, h);
  const pixels = picture.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);

  // The pose model sees the character on white, so the cut-out's transparency isn't read as black.
  const flat = document.createElement('canvas');
  flat.width = w;
  flat.height = h;
  const flatCtx = flat.getContext('2d')!;
  flatCtx.fillStyle = '#fff';
  flatCtx.fillRect(0, 0, w, h);
  flatCtx.drawImage(picture, 0, 0);

  let points: readonly MotionPoint[] | null = null;
  try {
    points = engine.analyseStill(flat, false).body?.points ?? null;
  } catch {
    points = null;
  }
  const eyes = points ? findEyes(points, pixels, w, h) : null;
  let full: FullJoints | null = points ? SpriteRig.complete(readJoints(points, w, h, 0.3)) : null;
  full ??= silhouetteJoints(pixels.data, w, h);
  if (!full) return { rig: null, eyes };

  try {
    const rig = new SpriteRig(full, { rigidHead: true, crisp: true });
    const mesh = buildMesh(pixels.data, w, h, rig, MESH_COLUMNS);
    keepPartsOnTheirLimbs(rig, mesh, pixels.data, w, h);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const alternate = open ? canvasOf(open, w, h) : undefined;
    const renderer = new SpriteRenderer(canvas, picture, mesh, alternate);
    return {
      rig: { rig, mesh, renderer, canvas, positions: new Float32Array(mesh.rest.length), width: w, height: h, hasOpen: !!alternate },
      eyes,
    };
  } catch {
    // No WebGL (or it ran out of contexts): the flat picture is used.
    return { rig: null, eyes };
  }
}

/** Mesh cells across the picture: fine enough that a part's edge is crisp where limbs meet. */
const MESH_COLUMNS = 64;

/** Which limb each bone is part of: the head, the torso, each arm and each leg. */
const LIMB_OF: Record<string, number> = { head: 0, torso: 1, lUA: 2, lFA: 2, rUA: 3, rFA: 3, lTh: 4, lSh: 4, rTh: 5, rSh: 5 };

/**
 * Locks each outlined part of the picture (a hand, the trousers) to the limb it belongs to, so moving
 * an arm never drags the trousers next to its hand (cartoon-segments.ts).
 */
function keepPartsOnTheirLimbs(rig: SpriteRig, mesh: Mesh, rgba: Uint8ClampedArray, w: number, h: number): void {
  const bones = rig.bones.length;
  const boneGroup = rig.bones.map((b) => LIMB_OF[b.id] ?? 1);
  const buffer = new Float32Array(bones);
  const groupAt = (x: number, y: number): number => {
    rig.weights(x, y, buffer, 0);
    let best = 0;
    for (let b = 1; b < bones; b++) if (buffer[b] > buffer[best]) best = b;
    return boneGroup[best];
  };
  const limbs = partLimbs(rgba, w, h, 6, groupAt);
  maskWeights(mesh.rest, mesh.weights, bones, boneGroup, limbs, w, h, (w / MESH_COLUMNS) * 0.6);
}

/** A canvas holding the picture at w x h. */
function canvasOf(bitmap: ImageBitmap, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(bitmap, 0, 0, w, h);
  return canvas;
}

/** The eyes from the pose model's eye landmarks, and the skin colour from the cheeks just under them. */
function findEyes(points: readonly MotionPoint[], pixels: ImageData, w: number, h: number): CharacterEyes | null {
  const l = points[POSE_EYES.left];
  const r = points[POSE_EYES.right];
  if (!l || !r || l.v < MIN_EYE_VISIBLE || r.v < MIN_EYE_VISIBLE) return null;
  const left = { x: l.x * w, y: l.y * h };
  const right = { x: r.x * w, y: r.y * h };
  const gap = Math.hypot(left.x - right.x, left.y - right.y);
  if (gap < 4) return null;

  const skin = averageColour(pixels, [
    { x: left.x, y: left.y + gap * 0.55 },
    { x: right.x, y: right.y + gap * 0.55 },
    { x: (left.x + right.x) / 2, y: Math.min(left.y, right.y) - gap * 0.45 },
  ], Math.max(1, Math.round(gap * 0.06)));
  if (!skin) return null;

  return {
    left: { x: l.x, y: l.y },
    right: { x: r.x, y: r.y },
    radius: (gap * 0.3) / w,
    skin,
  };
}

/** The average colour of small patches, skipping see-through and very dark (outline) pixels. */
function averageColour(pixels: ImageData, spots: readonly V2[], patch: number): string | null {
  let r = 0, g = 0, b = 0, n = 0;
  for (const spot of spots) {
    for (let y = Math.round(spot.y) - patch; y <= Math.round(spot.y) + patch; y++) {
      for (let x = Math.round(spot.x) - patch; x <= Math.round(spot.x) + patch; x++) {
        if (x < 0 || y < 0 || x >= pixels.width || y >= pixels.height) continue;
        const o = (y * pixels.width + x) * 4;
        const d = pixels.data;
        if (d[o + 3] < 200 || d[o] + d[o + 1] + d[o + 2] < 120) continue;
        r += d[o];
        g += d[o + 1];
        b += d[o + 2];
        n++;
      }
    }
  }
  if (n === 0) return null;
  const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Where a picture point ends up after a bone move. */
export function moved(p: V2, xf: BoneXform): V2 {
  const dx = p.x - xf.a0.x;
  const dy = p.y - xf.a0.y;
  return { x: xf.cos * dx - xf.sin * dy + xf.a1.x, y: xf.sin * dx + xf.cos * dy + xf.a1.y };
}

export function disposeFigure(figure: CharacterFigure | null | undefined): void {
  figure?.rig?.renderer.dispose();
}
