/**
 * Draws one output frame from the script: the background, each cast character standing on the
 * stage and acting (cartoon-act.ts: the speaker talks and gestures, the others turn to them), and
 * the Shorts banner on top. Every frame is drawn from scratch: nothing of the uploaded footage is
 * shown, and only its sound may be used.
 */
import { Traits, actWithTraits } from './cartoon-traits';
import { JointName, V2, skin } from '../motion-copy/sprite-rig';
import { Acting, actAt, actingJoints } from './cartoon-act';
import { LimbLimits, autoBlink, limitLimbs } from './cartoon-body';
import { StageSlot, coverFit, placeOnStage, wrapTitle } from './cartoon-layout';
import { Camera, applyCamera, cameraAt } from './cartoon-camera';
import { BACKGROUND_DEPTH, backgroundBlurPx, drawAtmosphere, drawContactShadow, drawLighting } from './cartoon-depth';
import { viewFor } from './cartoon-facing';
import { PuppetFacing } from './cartoon-puppet';
import { PuppetViewArt, drawPuppet, withoutLocked } from './cartoon-puppet-draw';
import { CharacterFigure, CharacterRig, moved } from './cartoon-rig';
import { Timeline } from './cartoon-script';
import { OutfitPiece } from './cartoon-wardrobe';

/**
 * The scene behind the characters: a Creative Vault background, or a drawn cartoon room when there
 * is none.
 */
export type CartoonBackground = 'studio' | 'vault';

export interface CharacterArt {
  readonly closed: ImageBitmap | null;
  readonly open: ImageBitmap | null;
  /** The layered puppet (or, failing that, the rigged picture) and its eyes. */
  readonly figure?: CharacterFigure | null;
  /** Varies the idle motion and blink timing per character, so two characters never move in step. */
  readonly seed?: number;
  /** What the character wears from the wardrobe (drawn on layered puppets). */
  readonly outfit?: readonly OutfitPiece[];
  /** Their mood and personality dials (design sheet), which change how big, fast and in what way they act. */
  readonly traits?: Traits | null;
}

export interface Banner {
  readonly title: string;
  readonly tagline: string;
}

/** A person of the script on stage, played by a character. */
export interface StageCharacter {
  readonly id: number;
  readonly art: CharacterArt;
  /** 0.8-1: children stand a little smaller than grown-ups. */
  readonly size: number;
}

export interface DrawInput {
  readonly ctx: CanvasRenderingContext2D;
  readonly t: number;
  readonly timeline: Timeline;
  /** Left to right. */
  readonly stage: readonly StageCharacter[];
  /** Whether the sound at `t` is loud enough for the speaker's mouth to be open. */
  readonly mouthOpen: boolean;
  readonly background: CartoonBackground;
  readonly backdrop: ImageBitmap | null;
  readonly banner: Banner | null;
  /** A cut-away showing now: a picture (a meme from the Effects library) fills the frame, with no characters. */
  readonly cutaway?: CutawayPicture | null;
  /** Camera moves directed from the script (cartoon-camera.ts). On unless false. */
  readonly camera?: boolean;
  /** A camera set by the caller (a slow push over a scene with nobody on stage), used instead of the directed one. */
  readonly cameraOverride?: Camera | null;
  /** The 3D look: parallax, depth of field, haze, floor shadows and light (cartoon-depth.ts). On unless false. */
  readonly depth?: boolean;
}

export interface CutawayPicture {
  readonly picture: CanvasImageSource;
  readonly width: number;
  readonly height: number;
}

export function drawCartoonFrame(input: DrawInput): void {
  const { ctx } = input;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  ctx.save();
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, W, H);
  if (input.cutaway) {
    drawPicture(ctx, input.cutaway, W, H);
    if (input.banner) drawBanner(ctx, input.banner, W, H);
    ctx.restore();
    return;
  }
  const slots = stageSlots(input.stage, W, H);
  const depth = input.depth !== false;
  const cam: Camera = input.cameraOverride
    ?? (input.camera === false ? { zoom: 1, cx: W / 2, cy: H / 2, roll: 0, shot: 'wide' } : cameraAt(input.timeline, slots, input.t, W, H));

  // The far layer: moves less with the camera, softens as it moves in, under a faint haze.
  ctx.save();
  applyCamera(ctx, cam, W, H, depth ? BACKGROUND_DEPTH : 1);
  const blur = depth ? backgroundBlurPx(cam, W) : 0;
  if (blur >= 0.5) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  drawBackground(ctx, input.background, input.backdrop, W, H);
  ctx.filter = 'none';
  ctx.restore();
  if (depth) drawAtmosphere(ctx, W, H);

  // The near layer: the characters, with the camera's full move.
  ctx.save();
  applyCamera(ctx, cam, W, H, 1);
  const acting = actAt(input.timeline, input.stage.map((c) => c.id), input.t);
  if (depth) {
    for (const c of input.stage) {
      const slot = slots.get(c.id);
      const act = acting.get(c.id);
      if (slot && act) drawContactShadow(ctx, slot, act.bounce);
    }
  }
  // Smaller characters (children) first, so grown-ups beside them overlap rather than hide behind.
  for (const c of [...input.stage].sort((a, b) => a.size - b.size)) {
    const slot = slots.get(c.id);
    const act = acting.get(c.id);
    if (!slot || !act) continue;
    drawCharacter(ctx, c.art, slot, act, act.speaking && input.mouthOpen, input.t);
  }
  ctx.restore();
  if (depth) drawLighting(ctx, W, H);

  if (input.banner) drawBanner(ctx, input.banner, W, H);
  ctx.restore();
}

/** Where each character stands: spread evenly left to right, on the floor, pushed apart so none overlap. */
export function stageSlots(stage: readonly StageCharacter[], W: number, H: number): Map<number, StageSlot> {
  const n = stage.length;
  return placeOnStage(
    stage.map((c, i) => ({ id: c.id, x: (W * (i + 1)) / (n + 1), size: c.size, aspect: artAspect(c.art) ?? 0.5 })), W, H,
  );
}

function drawBackground(ctx: CanvasRenderingContext2D, background: CartoonBackground, backdrop: CanvasImageSource & { width: number; height: number } | null, W: number, H: number): void {
  if (background === 'vault' && backdrop) {
    const b = coverFit(backdrop.width, backdrop.height, W, H);
    ctx.drawImage(backdrop, b.dx, b.dy, backdrop.width * b.scale, backdrop.height * b.scale);
    return;
  }
  drawStudio(ctx, W, H);
}

/**
 * How far the arms may turn from rest while acting, radians. Parts the user checked in the Vault
 * gesture freely; parts cut automatically a little less, so the joins stay hidden; arms drawn as one
 * with the shirt less again, so the body filled in behind them barely shows. Legs stay planted.
 */
const ACT_LIMITS: LimbLimits = { upperArm: 1.4, forearm: 2.6, thigh: 0, shin: 0, head: 0.16, torso: 0.05 };
const ACT_GENTLE: LimbLimits = { ...ACT_LIMITS, upperArm: 1.1, forearm: 1.9, head: 0.12 };
const ACT_LINED: LimbLimits = { ...ACT_LIMITS, upperArm: 0.6, forearm: 1.1, head: 0.12 };

function limitsFor(v: PuppetViewArt): LimbLimits {
  return v.lined?.size ? ACT_LINED : v.gentle ? ACT_GENTLE : ACT_LIMITS;
}

function drawCharacter(ctx: CanvasRenderingContext2D, art: CharacterArt, slot: StageSlot, scripted: Acting, talking: boolean, clock: number): void {
  const seed = art.seed ?? 0;
  // Blinks keep the real clock; the motion runs at the character's own pace.
  const { act, t } = actWithTraits(scripted, art.traits, clock);
  const shut = autoBlink(clock, seed);
  const facing = Math.sign(Math.round(act.turn * 2) / 2);
  const lift = act.bounce * slot.h;
  const puppet = art.figure?.puppet;
  ctx.save();
  if (lift) ctx.translate(0, -lift);
  if (puppet) {
    // A saved 3/4 view when the character has one for that side; else the front view turns.
    const wish: PuppetFacing = Math.abs(act.turn) > 0.55 ? (act.turn < 0 ? 'left' : 'right') : 'front';
    const { view, mirrored } = viewFor(wish, new Set(puppet.views.keys()));
    const v = puppet.views.get(view)!;
    const towardInPicture = (mirrored ? -1 : 1) * facing;
    const driver = withoutLocked(limitLimbs(actingJoints(v.rig.rest, act, towardInPicture, t, seed), v.rig.rest, limitsFor(v)), v.locked);
    const turned = view !== 'front';
    drawPuppet(ctx, v, driver, { x: slot.x, floorY: slot.floorY, h: slot.h }, {
      mirrored, talking, shut, look: turned ? 0 : act.turn, turn: turned ? 0 : act.turn, outfit: art.outfit,
    });
    ctx.restore();
    return;
  }
  faceToward(ctx, slot, facing);
  const rig = art.figure?.rig;
  if (rig) {
    const driver = limitLimbs(actingJoints(rig.rig.rest as Record<JointName, V2>, act, facing, t, seed), rig.rig.rest as Record<JointName, V2>);
    drawRigged(ctx, art, rig, slot, driver, talking, shut);
    ctx.restore();
    return;
  }
  drawFlat(ctx, art, slot, talking, shut, t);
  ctx.restore();
}

/** A character with no parts: its picture, the open-mouth one while talking, with a small bounce. */
function drawFlat(ctx: CanvasRenderingContext2D, art: CharacterArt, slot: StageSlot, talking: boolean, shut: boolean, t: number): void {
  const picture = talking ? art.open ?? art.closed : art.closed ?? art.open;
  if (!picture) return;
  const seed = art.seed ?? 0;
  const r = { x: slot.x - slot.w / 2, y: slot.floorY - slot.h, w: slot.w, h: slot.h, headCentre: slot.headCentre };
  const bounce = talking ? Math.sin(t * 22) * r.h * 0.006 : Math.sin(t * 2 + seed) * r.h * 0.002;
  const squash = talking && !art.open ? 1 + Math.abs(Math.sin(t * 18)) * 0.025 : 1;
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + r.h * r.headCentre + bounce);
  ctx.scale(1, squash);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = r.h * 0.03;
  ctx.shadowOffsetY = r.h * 0.01;
  ctx.drawImage(picture, -r.w / 2, -r.h * r.headCentre, r.w, r.h);
  const eyes = art.figure?.eyes;
  if (shut && eyes) {
    ctx.shadowColor = 'transparent';
    const at = (e: V2): V2 => ({ x: e.x * r.w - r.w / 2, y: e.y * r.h - r.h * r.headCentre });
    drawLid(ctx, at(eyes.left), eyes.radius * r.w, 0, eyes.skin);
    drawLid(ctx, at(eyes.right), eyes.radius * r.w, 0, eyes.skin);
  }
  ctx.restore();
}

/** A picture that can't turn: narrowed a little and nudged toward whom it faces, a hint of a turn. */
function faceToward(ctx: CanvasRenderingContext2D, slot: StageSlot, facing: number): void {
  if (!facing) return;
  ctx.translate(slot.x + facing * slot.w * 0.03, 0);
  ctx.scale(0.94, 1);
  ctx.translate(-slot.x, 0);
}

/** A rigged picture (one mesh, when no parts could be cut): bent by the acting joints, drawn by WebGL. */
function drawRigged(
  ctx: CanvasRenderingContext2D, art: CharacterArt, rig: CharacterRig, slot: StageSlot,
  driver: ReturnType<typeof limitLimbs>, talking: boolean, shut: boolean,
): void {
  const { rig: bones } = rig;
  const xf = bones.pose(driver, { x: 0, y: 0 });
  const headXf = xf[bones.bones.findIndex((b) => b.id === 'head')];
  const b = rig.mesh.bounds;
  const k = slot.h / Math.max(1, b.h);
  const view = {
    k,
    hip: bones.hipMid,
    screen: { x: slot.x + k * (bones.hipMid.x - (b.x + b.w / 2)), y: slot.floorY - k * (b.y + b.h - bones.hipMid.y) },
  };
  skin(rig.mesh, xf, view, rig.positions);
  rig.renderer.draw(rig.positions, null, talking && rig.hasOpen);
  ctx.drawImage(rig.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  const eyes = art.figure?.eyes;
  if (shut && eyes) {
    const angle = Math.atan2(headXf.sin, headXf.cos);
    const at = (e: V2): V2 => {
      const m = moved({ x: e.x * rig.width, y: e.y * rig.height }, headXf);
      return { x: view.screen.x + k * (m.x - view.hip.x), y: view.screen.y + k * (m.y - view.hip.y) };
    };
    drawLid(ctx, at(eyes.left), eyes.radius * rig.width * k, angle, eyes.skin);
    drawLid(ctx, at(eyes.right), eyes.radius * rig.width * k, angle, eyes.skin);
  }
}

/** The character's width / height on stage: the puppet's own outline, or the picture's. */
function artAspect(art: CharacterArt): number | null {
  const front = art.figure?.puppet?.views.get('front');
  if (front) return front.bounds.w / front.bounds.h;
  const rig = art.figure?.rig;
  if (rig) return rig.mesh.bounds.w / Math.max(1, rig.mesh.bounds.h);
  const picture = art.closed ?? art.open;
  return picture ? picture.width / Math.max(1, picture.height) : null;
}

/**
 * The drawn cartoon room used when no Vault background is chosen (or it is still loading): a warm
 * wall with a window, a skirting board and a floor. Flat colours, like the characters.
 */
export function drawStudio(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const floorY = H * 0.68;
  const wall = ctx.createLinearGradient(0, 0, 0, floorY);
  wall.addColorStop(0, '#fde7c8');
  wall.addColorStop(1, '#f6cf9f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, floorY);

  // A window with sky and a cloud.
  const wx = W * 0.1, wy = H * 0.2, ww = W * 0.36, wh = H * 0.2;
  ctx.fillStyle = '#9a6b43';
  ctx.fillRect(wx - W * 0.02, wy - W * 0.02, ww + W * 0.04, wh + W * 0.04);
  const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, '#7cc4f5');
  sky.addColorStop(1, '#c9ecff');
  ctx.fillStyle = sky;
  ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = '#ffffff';
  for (const [cx, cy, r] of [[0.35, 0.45, 0.09], [0.48, 0.4, 0.11], [0.6, 0.47, 0.08]]) {
    ctx.beginPath();
    ctx.arc(wx + ww * cx, wy + wh * cy, ww * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9a6b43';
  ctx.fillRect(wx + ww / 2 - W * 0.008, wy, W * 0.016, wh);

  // A framed picture on the right.
  ctx.fillStyle = '#b4532a';
  ctx.fillRect(W * 0.62, H * 0.24, W * 0.24, H * 0.13);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(W * 0.64, H * 0.25, W * 0.2, H * 0.11);
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(W * 0.64, H * 0.36);
  ctx.lineTo(W * 0.72, H * 0.29);
  ctx.lineTo(W * 0.79, H * 0.33);
  ctx.lineTo(W * 0.84, H * 0.3);
  ctx.lineTo(W * 0.84, H * 0.36);
  ctx.closePath();
  ctx.fill();

  // Skirting board and floor.
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(0, floorY - H * 0.012, W, H * 0.02);
  const floor = ctx.createLinearGradient(0, floorY, 0, H);
  floor.addColorStop(0, '#c08457');
  floor.addColorStop(1, '#8b5a34');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY + H * 0.008, W, H - floorY);
  ctx.strokeStyle = 'rgba(70, 40, 20, 0.25)';
  ctx.lineWidth = Math.max(1, W * 0.003);
  for (let i = 1; i < 6; i++) {
    const y = floorY + (H - floorY) * (i / 6) ** 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}

/** A meme over the whole frame: soft and cropped behind, whole and sharp in front. */
function drawPicture(ctx: CanvasRenderingContext2D, p: CutawayPicture, W: number, H: number): void {
  if (!p.width || !p.height) return;
  const cover = coverFit(p.width, p.height, W, H);
  ctx.filter = 'blur(14px) brightness(0.75)';
  ctx.drawImage(p.picture, cover.dx - 20, cover.dy - 20, p.width * cover.scale + 40, p.height * cover.scale + 40);
  ctx.filter = 'none';
  const scale = Math.min(W / p.width, H / p.height);
  ctx.drawImage(p.picture, (W - p.width * scale) / 2, (H - p.height * scale) / 2, p.width * scale, p.height * scale);
}

/** A shut eye: the eye covered in skin colour with a curved lash line across it. */
function drawLid(ctx: CanvasRenderingContext2D, c: V2, rx: number, angle: number, skinColour: string): void {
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

/** The Shorts banner: a white box at the top with the title, and a coloured tagline under it. */
function drawBanner(ctx: CanvasRenderingContext2D, banner: Banner, W: number, H: number): void {
  const title = banner.title.trim();
  const tagline = banner.tagline.trim();
  if (!title && !tagline) return;

  const pad = W * 0.045;
  const boxW = W - pad * 2;
  const titleSize = Math.round(W * 0.062);
  const tagSize = Math.round(W * 0.052);
  const font = (size: number) => `800 ${size}px "Segoe UI", "Noto Sans", "Noto Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.font = font(titleSize);
  const charW = Math.max(1, ctx.measureText('abcdefghijklmnopqrstuvwxyz').width / 26);
  const lines = title ? wrapTitle(title, Math.max(8, Math.floor((boxW - pad) / (charW * 1.08))), 2) : [];

  const lineH = titleSize * 1.22;
  const boxH = lines.length * lineH + (tagline ? tagSize * 1.5 : 0) + pad * 0.9;
  const top = H * 0.035;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, pad, top, boxW, boxH, W * 0.035);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = top + pad * 0.45 + lineH / 2;
  ctx.fillStyle = '#111111';
  ctx.font = font(titleSize);
  for (const line of lines) {
    ctx.fillText(line, W / 2, y, boxW - pad);
    y += lineH;
  }
  if (tagline) {
    ctx.font = font(tagSize);
    ctx.fillStyle = '#e11d48';
    ctx.fillText(tagline, W / 2, y + tagSize * 0.1, boxW - pad);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
