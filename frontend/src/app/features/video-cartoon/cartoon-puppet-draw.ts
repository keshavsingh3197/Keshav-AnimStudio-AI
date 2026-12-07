/**
 * Draws a layered puppet (cartoon-puppet.ts) on a 2D canvas: each part picture is laid down with
 * its own rigid transform, back to front, so nothing is ever stretched. Used by Video → Cartoon and
 * by the Creative Vault's parts preview, so both show exactly the same motion.
 */
import { BoneId, FullJoints, Joints, SpriteRig, V2 } from '../motion-copy/sprite-rig';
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
}

export interface PuppetViewArt {
  readonly facing: PuppetFacing;
  readonly rig: SpriteRig;
  readonly parts: readonly PuppetPartArt[];
  /** The box all the parts fill at rest. */
  readonly bounds: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly eyes: PuppetEyes | null;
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
}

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
  ctx.save();
  for (const id of partOrder(art.facing, posed)) {
    const part = byId.get(id);
    if (!part) continue;
    const m = matrix(id);
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    const picture = id === 'head' && o.talking && part.open ? part.open : part.picture;
    ctx.drawImage(picture, part.x, part.y, part.w, part.h);
  }
  ctx.restore();

  if (o.shut && art.eyes) {
    const head = matrix('head');
    const angle = Math.atan2(head.b, head.a);
    const scale = Math.hypot(head.a, head.b);
    for (const eye of [art.eyes.left, art.eyes.right]) {
      drawPuppetLid(ctx, applyAffine(head, eye), art.eyes.radius * scale, angle, art.eyes.skin);
    }
  }

  const onCanvas = (p: V2): V2 => {
    const q = { x: view.screen.x + k * (p.x - view.hip.x), y: view.screen.y + k * (p.y - view.hip.y) };
    return o.mirrored ? { x: 2 * place.x - q.x, y: q.y } : q;
  };
  const out = {} as FullJoints;
  for (const name of Object.keys(posed) as (keyof FullJoints)[]) out[name] = onCanvas(posed[name]);
  return out;
}

/** A shut eye: covered in skin colour with a curved lash line. */
function drawPuppetLid(ctx: CanvasRenderingContext2D, c: V2, rx: number, angle: number, skinColour: string): void {
  if (rx < 1) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.fillStyle = skinColour;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, rx * 0.8, 0, 0, Math.PI * 2);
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
