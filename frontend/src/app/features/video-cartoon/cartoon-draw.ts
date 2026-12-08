/**
 * Draws one output frame: the background, each cast character on their person (mouth open while
 * that person talks, eyes shut when they blink, arms and legs following their body), and the Shorts
 * banner on top.
 */
import { V2, skin } from '../motion-copy/sprite-rig';
import { GENTLE_LIMITS, LIMB_LIMITS, LINED_LIMITS, autoBlink, idleJoints, limitLimbs, withIdle } from './cartoon-body';
import { CastPick } from './cartoon-cast';
import { StageSlot, coverFit, placeOnStage, stageSizes, wrapTitle } from './cartoon-layout';
import { layoutFor } from './cartoon-region';
import { facingFor, lastTalkBefore, viewFor } from './cartoon-facing';
import { PuppetFacing, mirrorJoints } from './cartoon-puppet';
import { drawPuppet, withoutLocked } from './cartoon-puppet-draw';
import { OutfitPiece } from './cartoon-wardrobe';
import { CharacterFigure, CharacterRig, moved } from './cartoon-rig';
import { FaceTrack, STAGE_HOLD_SEC, TrackPose, poseAt, typicalFaceHeight } from './cartoon-track';
import { Facing, StageDirection } from './cartoon-understand';

/**
 * The scene behind the characters: a Creative Vault background, or a drawn cartoon room when there
 * is none. Never the uploaded footage: every frame is drawn from scratch, so the cartoon is new work
 * and only the sound is the upload's.
 */
export type CartoonBackground = 'studio' | 'vault';

export interface CharacterArt {
  readonly closed: ImageBitmap | null;
  readonly open: ImageBitmap | null;
  /** The rigged picture and its eyes, when the pose model could read them. */
  readonly figure?: CharacterFigure | null;
  /** Varies the idle motion and blink timing per character, so two characters never move in step. */
  readonly seed?: number;
  /** What the character wears from the wardrobe (drawn on layered puppets). */
  readonly outfit?: readonly OutfitPiece[];
}

export interface Banner {
  readonly title: string;
  readonly tagline: string;
}

export interface DrawInput {
  readonly ctx: CanvasRenderingContext2D;
  readonly video: HTMLVideoElement;
  readonly t: number;
  readonly tracks: readonly FaceTrack[];
  readonly picks: readonly CastPick[];
  readonly art: ReadonlyMap<string, CharacterArt>;
  readonly background: CartoonBackground;
  readonly backdrop: ImageBitmap | null;
  readonly banner: Banner | null;
  /**
   * The part of the video the people are in (its pixels), when the clip is a template with the
   * footage in a box; everything is laid out from it. The whole frame when absent.
   */
  readonly region?: { readonly x: number; readonly y: number; readonly w: number; readonly h: number } | null;
  /**
   * A cut-away showing now (nobody on screen): a picture (a meme from the Effects library) fills
   * the frame instead of the cartoon, with no characters.
   */
  readonly cutaway?: CutawayPicture | null;
  /**
   * The AI's reading of the video, when there is one (cartoon-understand.ts): where the tracker was
   * unsure where someone stood, and which way each character faces so they look at each other.
   */
  readonly direction?: StageDirection | null;
  /**
   * Which way each character's picture itself faces, by character id (front when absent). A picture
   * drawn in profile or 3/4 is mirrored to face the right way; a front-facing one only turns a little.
   */
  readonly artFacing?: ReadonlyMap<string, Facing>;
}

export interface CutawayPicture {
  readonly picture: CanvasImageSource;
  readonly width: number;
  readonly height: number;
}

export function drawCartoonFrame(input: DrawInput): void {
  const { ctx, video } = input;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const region = input.region ?? { x: 0, y: 0, w: video.videoWidth || W, h: video.videoHeight || H };
  const srcW = region.w;
  const srcH = region.h;
  const fit = layoutFor(srcW, srcH, W, H);

  ctx.save();
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, W, H);
  if (input.cutaway) {
    drawPicture(ctx, input.cutaway, W, H);
    if (input.banner) drawBanner(ctx, input.banner, W, H);
    ctx.restore();
    return;
  }
  drawBackground(input, W, H);

  const { onScreen, slots, facing } = stageAt(input, input.t, fit, srcW, W, H);
  // Turns ease in over a moment, so heads swing round to whoever talks instead of snapping.
  const turns = new Map<number, number>();
  for (const c of onScreen) turns.set(c.id, facing.get(c.id) ?? 0);
  for (let k = 1; k <= TURN_EASE_STEPS; k++) {
    const before = stageAt(input, input.t - (k * TURN_EASE_SEC) / TURN_EASE_STEPS, fit, srcW, W, H).facing;
    for (const c of onScreen) turns.set(c.id, turns.get(c.id)! + (before.get(c.id) ?? facing.get(c.id) ?? 0));
  }
  // Smaller (farther) people first, so nearer characters overlap them.
  onScreen.sort((a, b) => a.size - b.size);
  for (const c of onScreen) {
    const slot = slots.get(c.id);
    if (!slot) continue;
    const turn = turns.get(c.id)! / (TURN_EASE_STEPS + 1);
    drawCharacter(ctx, c.pose, c.art, slot, input.t, facing.get(c.id) ?? 0, input.artFacing?.get(c.characterId) ?? 0, turn);
  }

  if (input.banner) drawBanner(ctx, input.banner, W, H);
  ctx.restore();
}

/** How long a turn takes to ease in, seconds, and in how many looks back. */
const TURN_EASE_SEC = 0.32;
const TURN_EASE_STEPS = 4;

interface OnStage {
  id: number;
  characterId: string;
  track: FaceTrack;
  pose: TrackPose;
  art: CharacterArt;
  size: number;
  aspect: number;
  live: boolean;
}

/** Who stands where on stage at `t`, and which way each faces. */
function stageAt(
  input: DrawInput, t: number, fit: ReturnType<typeof layoutFor>, srcW: number, W: number, H: number,
): { onScreen: OnStage[]; slots: Map<number, StageSlot>; facing: Map<number, Facing> } {
  // Everyone cast stands on the stage: left to right as in the video, on the floor, at a steady size.
  const cast = input.picks
    .map((pick) => ({ pick, art: pick.characterId ? input.art.get(pick.characterId) : undefined, track: input.tracks.find((t) => t.id === pick.trackId) }))
    .filter((c): c is { pick: CastPick; art: CharacterArt; track: FaceTrack } => !!c.art && !!c.track);
  const sizes = stageSizes(new Map(cast.map((c) => [c.track.id, faceHeightOf(c.track)])));
  const onScreen: OnStage[] = [];
  for (const { pick, art, track } of cast) {
    const pose = poseAt(track, t, STAGE_HOLD_SEC);
    const aspect = artAspect(art);
    if (!pose || !aspect) continue;
    const entry = {
      id: track.id, characterId: pick.characterId!, track, pose, art, size: sizes.get(track.id) ?? 1, aspect, live: !!poseAt(track, t),
    };
    // One person can be two tracks playing one character (the AI joined them); it is drawn once, the seen one first.
    const twin = onScreen.findIndex((c) => c.characterId === entry.characterId);
    if (twin < 0) onScreen.push(entry);
    else if (entry.live && !onScreen[twin].live) onScreen[twin] = entry;
  }
  const direction = input.direction ?? null;
  const slots = placeOnStage(
    onScreen.map((c) => {
      const cx = direction ? direction.x(c.id, t, c.pose.cx) : c.pose.cx;
      return { id: c.id, x: fit.dx + cx * srcW * fit.scale, size: c.size, aspect: c.aspect };
    }), W, H,
  );
  const stageX = new Map([...slots].map(([id, slot]) => [id, slot.x]));
  // Without the AI's reading, everyone still turns to whom they talk with, from the speaker turns.
  const people = onScreen
    .filter((c) => slots.has(c.id))
    .map((c) => ({ id: c.id, x: slots.get(c.id)!.x, talking: c.pose.talking, lastTalk: lastTalkBefore(c.track, t) }));
  const facing = new Map<number, Facing>();
  for (const self of people) {
    facing.set(self.id, direction ? direction.facing(self.id, t, stageX) : FACING_OF[facingFor(self, people)]);
  }
  return { onScreen, slots, facing };
}

function drawBackground(input: DrawInput, W: number, H: number): void {
  const { ctx } = input;
  if (input.background === 'vault' && input.backdrop) {
    const b = coverFit(input.backdrop.width, input.backdrop.height, W, H);
    ctx.drawImage(input.backdrop, b.dx, b.dy, input.backdrop.width * b.scale, input.backdrop.height * b.scale);
    return;
  }
  drawStudio(ctx, W, H);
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

/** The AI reader's facing (-1 left, 0 camera, 1 right) and the puppet's views, each way. */
const FACING_OF: Record<PuppetFacing, Facing> = { left: -1, front: 0, right: 1 };
const PUPPET_FACING: Record<Facing, PuppetFacing> = { [-1]: 'left', 0: 'front', 1: 'right' };

/** The character's width / height on stage: the rigged figure's own outline, or the picture's. */
function artAspect(art: CharacterArt): number | null {
  const front = art.figure?.puppet?.views.get('front');
  if (front) return front.bounds.w / front.bounds.h;
  const rig = art.figure?.rig;
  if (rig) return rig.mesh.bounds.w / Math.max(1, rig.mesh.bounds.h);
  const picture = art.closed ?? art.open;
  return picture ? picture.width / Math.max(1, picture.height) : null;
}

/**
 * Turns the drawing toward `facing`: a picture that faces the other way is mirrored about the
 * character's centre; a front-facing one is narrowed a little and nudged that way, a hint of a turn.
 */
export function faceToward(ctx: CanvasRenderingContext2D, slot: StageSlot, facing: Facing, artFaces: Facing): void {
  if (facing === 0) return;
  if (artFaces !== 0) {
    if (artFaces === facing) return;
    ctx.translate(slot.x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-slot.x, 0);
    return;
  }
  ctx.translate(slot.x + facing * slot.w * 0.03, 0);
  ctx.scale(0.94, 1);
  ctx.translate(-slot.x, 0);
}

function drawCharacter(
  ctx: CanvasRenderingContext2D, pose: TrackPose, art: CharacterArt, slot: StageSlot, t: number, facing: Facing = 0, artFaces: Facing = 0,
  turn: number = facing,
): void {
  const seed = art.seed ?? 0;
  const shut = pose.eyesShut || autoBlink(t, seed);
  const puppet = art.figure?.puppet;
  if (puppet) {
    // Layered parts: rigid pieces turning at their joints, in the view facing the other person.
    const { view, mirrored } = viewFor(PUPPET_FACING[facing], new Set(puppet.views.keys()));
    const v = puppet.views.get(view)!;
    const body = mirrored ? mirrorJoints(pose.body) : pose.body;
    const driver = withoutLocked(limitLimbs(withIdle(body, idleJoints(v.rig.rest, t, pose.talking, seed)), v.rig.rest, v.lined?.size ? LINED_LIMITS : v.gentle ? GENTLE_LIMITS : LIMB_LIMITS), v.locked);
    // A view that already faces the other person looks ahead; a front view turns its head and body
    // that way (the 2D cut-out 3/4 turn) and looks with its eyes.
    const turned = view !== 'front';
    ctx.save();
    drawPuppet(ctx, v, driver, { x: slot.x, floorY: slot.floorY, h: slot.h }, {
      mirrored, talking: pose.talking, shut, look: turned ? 0 : turn, turn: turned ? 0 : turn, outfit: art.outfit,
    });
    ctx.restore();
    return;
  }
  const rig = art.figure?.rig;
  ctx.save();
  faceToward(ctx, slot, facing, artFaces);
  if (rig) {
    drawRigged(ctx, pose, art, rig, slot, t, shut);
    ctx.restore();
    return;
  }

  const picture = (pose.talking ? art.open ?? art.closed : art.closed ?? art.open);
  if (!picture) {
    ctx.restore();
    return;
  }
  const r = { x: slot.x - slot.w / 2, y: slot.floorY - slot.h, w: slot.w, h: slot.h, headCentre: slot.headCentre };
  // Talking: a small bounce, and a squash when there is no open-mouth picture to show the mouth moving.
  const bounce = pose.talking ? Math.sin(t * 22) * r.h * 0.006 : Math.sin(t * 2 + seed) * r.h * 0.002;
  const squash = pose.talking && !art.open ? 1 + Math.abs(Math.sin(t * 18)) * 0.025 : 1;
  const headX = r.x + r.w / 2;
  const headY = r.y + r.h * r.headCentre;

  ctx.save();
  ctx.translate(headX, headY + bounce);
  ctx.rotate(Math.max(-0.35, Math.min(0.35, pose.roll * 0.6)));
  ctx.scale(1, squash);
  // A soft shadow lifts the cut-out off the background.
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
  ctx.restore();
}

/**
 * A rigged character: its bones take the person's body directions (or the idle motion where the
 * video shows no body), its feet stand on the stage's floor, and it is drawn by WebGL and laid on
 * the frame.
 */
function drawRigged(
  ctx: CanvasRenderingContext2D, pose: TrackPose, art: CharacterArt, rig: CharacterRig, slot: StageSlot, t: number, shut: boolean,
): void {
  const { rig: bones } = rig;
  const driver = limitLimbs(withIdle(pose.body, idleJoints(bones.rest, t, pose.talking, art.seed ?? 0)), bones.rest);
  const xf = bones.pose(driver, { x: 0, y: 0 });
  const headXf = xf[bones.bones.findIndex((b) => b.id === 'head')];

  // The figure's outline (feet at its bottom) is scaled to the slot and stood on the floor line.
  const b = rig.mesh.bounds;
  const k = slot.h / Math.max(1, b.h);
  const view = {
    k,
    hip: bones.hipMid,
    screen: { x: slot.x + k * (bones.hipMid.x - (b.x + b.w / 2)), y: slot.floorY - k * (b.y + b.h - bones.hipMid.y) },
  };
  skin(rig.mesh, xf, view, rig.positions);
  rig.renderer.draw(rig.positions, null, pose.talking && rig.hasOpen);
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

/** typicalFaceHeight, worked out once per track (the stage is looked at several times a frame). */
const faceHeights = new WeakMap<FaceTrack, number>();
function faceHeightOf(track: FaceTrack): number {
  let h = faceHeights.get(track);
  if (h === undefined) faceHeights.set(track, (h = typicalFaceHeight(track)));
  return h;
}
