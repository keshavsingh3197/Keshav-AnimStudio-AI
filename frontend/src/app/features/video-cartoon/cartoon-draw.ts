/**
 * Draws one output frame from the script: the background, each cast character standing on the
 * stage and acting (cartoon-act.ts: the speaker talks and gestures, the others turn to them), and
 * the Shorts banner on top. Every frame is drawn from scratch: nothing of the uploaded footage is
 * shown, and only its sound may be used.
 */
import { Traits, actWithTraits } from './cartoon-traits';
import { JointName, V2, skin } from '../motion-copy/sprite-rig';
import {
  ActionClock, Acting, ArmPose, actAt, drinkPhase, actingJoints, actionJolt, checkGunTimes, gestureArms, isSteppedAction, listeningLife, recoilAt,
  shotTimesOf, throwTimes,
} from './cartoon-act';
import { LimbLimits, autoBlink, limitLimbs } from './cartoon-body';
import { StageSlot, coverFit, placeOnStage, wrapTitle } from './cartoon-layout';
import { Camera, applyCamera, cameraAt, panoramaTiles } from './cartoon-camera';
import { BACKGROUND_DEPTH, backgroundBlurPx, drawAtmosphere, drawContactShadow, drawLighting } from './cartoon-depth';
import { turnView, viewFor } from './cartoon-facing';
import { PuppetFacing } from './cartoon-puppet';
import { PuppetViewArt, drawPuppet, withoutLocked } from './cartoon-puppet-draw';
import { CharacterFigure, CharacterRig, moved } from './cartoon-rig';
import { Timeline } from './cartoon-script';
import { TOON_H, TOON_W, ToonHold, ToonPose, ToonReaction, ToonSpec, drawToon, holdPose, reachArm, toonPose } from './cartoon-toon';
import { OutfitPiece } from './cartoon-wardrobe';
import { RUN_STRIDE, StuntPose, WALK_STRIDE, drawVehicle, jumpHeight, stuntAt, walkMoving } from './cartoon-stunts';
import { MouthShape, isOpenShape } from './lip-sync';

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
  /** A built-in cartoon (cartoon-toon.ts): drawn fresh each frame, so it turns, gestures and reacts. */
  readonly toon?: ToonSpec | null;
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
  /** Where they were placed by hand, 0 (left edge) to 1 (right edge); unset spreads the stage evenly. */
  readonly x?: number | null;
  readonly y?: number | null;
  readonly depth?: number | null;
  readonly yaw?: number | null;
  /** A turn you set (-1 left, 0 the camera, 1 right), held instead of turning to whoever talks. */
  readonly face?: number | null;
  /** A face and arms you set (built-in cartoons), held instead of the automatic ones. */
  readonly hold?: ToonHold | null;
}

export interface DrawInput {
  readonly ctx: CanvasRenderingContext2D;
  readonly t: number;
  readonly timeline: Timeline;
  /**
   * The lines the people are acted from, when they are cut finer than `timeline` (the Action Director's beats, story-agent/
   * action-director.ts). The camera keeps following `timeline`, so one long action stays one shot and does not cut at every beat.
   */
  readonly staged?: Timeline;
  /** Left to right. */
  readonly stage: readonly StageCharacter[];
  /** Whether the sound at `t` is loud enough for the speaker's mouth to be open. */
  readonly mouthOpen: boolean;
  /** The speaker's mouth shape at `t` (lip-sync.ts); when set, the built-in cartoons swap shapes instead of flapping. */
  readonly mouthShape?: MouthShape | null;
  readonly background: CartoonBackground;
  readonly backdrop: ImageBitmap | null;
  readonly banner: Banner | null;
  /** A cut-away showing now: a picture (a meme from the Effects library) fills the frame, with no characters. */
  readonly cutaway?: CutawayPicture | null;
  /** Camera moves directed from the script (cartoon-camera.ts). On unless false. */
  readonly camera?: boolean;
  /** A camera set by the caller (a slow push over a scene with nobody on stage), used instead of the directed one. */
  readonly cameraOverride?: Camera | null;
  /** A 360° view: how far round the background picture has turned behind the characters, 0-1 of a full turn. */
  readonly turn?: number | null;
  /** The 3D look: parallax, depth of field, haze, floor shadows and light (cartoon-depth.ts). On unless false. */
  readonly depth?: boolean;
  /** How the built-in cartoons not speaking react to a comedy effect going off now. */
  readonly reaction?: ToonReaction | null;
}

export interface CutawayPicture {
  readonly picture: CanvasImageSource;
  readonly width: number;
  readonly height: number;
}

/** Returns the character layer's screen transform for pointer picking, or null for a cutaway. */
export function drawCartoonFrame(input: DrawInput): DOMMatrix | null {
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
    return null;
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
  drawBackground(ctx, input.background, input.backdrop, W, H, input.turn ?? null);
  ctx.filter = 'none';
  ctx.restore();
  if (depth) drawAtmosphere(ctx, W, H);

  // The near layer: the characters, with the camera's full move.
  ctx.save();
  applyCamera(ctx, cam, W, H, 1);
  const stageTransform = ctx.getTransform();
  const stageIds = [...input.stage].sort((a, b) => (slots.get(a.id)?.x ?? 0) - (slots.get(b.id)?.x ?? 0)).map((c) => c.id);
  const acted = input.staged ?? input.timeline;
  // A gunshot or a bottle smashing jolts the picture for a few frames (after the transform kept for picking, so a drag
  // still lands where it is aimed).
  const jolt = input.camera === false ? 0 : actionJolt(acted, input.t);
  if (jolt > 0.01) ctx.translate(Math.sin(input.t * 97) * jolt * W * 0.008, Math.cos(input.t * 83) * jolt * H * 0.006);
  const scripted = actAt(acted, stageIds, input.t);
  const stunts = stuntAt(acted, slots, input.t, W);
  const acting = new Map([...scripted].map(([id, a]) => {
    const character = input.stage.find((c) => c.id === id);
    const face = character?.yaw != null ? turnView(character.yaw).turn : character?.face;
    return [id, face != null ? { ...a, turn: face } : a] as const;
  }));
  if (depth) {
    for (const c of input.stage) {
      const slot = slots.get(c.id);
      const act = acting.get(c.id);
      if (slot && act) drawContactShadow(ctx, slot, act.bounce);
    }
  }
  for (const c of stageOrder(input.stage, slots)) {
    const slot = slots.get(c.id);
    const act = acting.get(c.id);
    if (!slot || !act) continue;
    const stunt = stunts.get(c.id) ?? null;
    ctx.save();
    if (stunt) {
      ctx.translate(slot.x + stunt.dx, slot.floorY + stunt.dy);
      ctx.rotate(stunt.tilt);
      if (stunt.squash !== 1) ctx.scale(1 / Math.sqrt(stunt.squash), stunt.squash);
      ctx.translate(-slot.x, -slot.floorY);
    }
    if (stunt?.vehicle) drawVehicle(ctx, stunt.vehicle, slot, input.t, stunt.direction, false);
    const riderSlot = stunt?.vehicle ? { ...slot, h: slot.h * 0.8, w: slot.w * 0.8, floorY: slot.floorY - slot.h * 0.075 } : slot;
    const directed = stunt && c.face == null && c.yaw == null ? { ...act, turn: stunt.direction * 0.9 } : act;
    const mouth = act.speaking ? input.mouthShape ?? null : null;
    const talking = act.speaking && (mouth ? isOpenShape(mouth) : input.mouthOpen);
    drawCharacter(ctx, c.art, riderSlot, directed, talking, input.t, input.reaction ?? null, c.hold ?? null, c.yaw ?? null, stunt, mouth);
    if (stunt?.vehicle) drawVehicle(ctx, stunt.vehicle, slot, input.t, stunt.direction, true);
    if (stunt?.reacting && stunt.progress > 0.32 && stunt.progress < 0.75) {
      ctx.font = `bold ${Math.max(14, slot.h * 0.09)}px sans-serif`;
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
      const text = '*  *  *';
      ctx.strokeText(text, slot.x - slot.w * 0.4, slot.floorY - slot.h * 0.95);
      ctx.fillText(text, slot.x - slot.w * 0.4, slot.floorY - slot.h * 0.95);
    }
    ctx.restore();
  }
  ctx.restore();
  if (depth) drawLighting(ctx, W, H);

  if (input.banner) drawBanner(ctx, input.banner, W, H);
  ctx.restore();
  return stageTransform;
}

/** Automatic characters keep their floor layout; manual positions may overlap and use any height. */
export function stageSlots(stage: readonly StageCharacter[], W: number, H: number): Map<number, StageSlot> {
  const n = stage.length;
  return placeOnStage(
    stage.map((c, i) => ({
      id: c.id, x: c.x != null ? c.x * W : (W * (i + 1)) / (n + 1),
      y: c.y != null ? c.y * H : null, depth: c.depth, manual: c.x != null || c.y != null,
      size: c.size, aspect: artAspect(c.art) ?? 0.5,
    })), W, H,
  );
}

/** Back to front; picking uses the reverse order so an obscured character cannot steal the drag. */
export function stageOrder(stage: readonly StageCharacter[], slots: ReadonlyMap<number, StageSlot>): StageCharacter[] {
  return [...stage].sort((a, b) => (b.depth ?? 0.5) - (a.depth ?? 0.5)
    || (slots.get(a.id)?.floorY ?? 0) - (slots.get(b.id)?.floorY ?? 0)
    || a.size - b.size);
}

export function hitStage(
  stage: readonly StageCharacter[], slots: ReadonlyMap<number, StageSlot>, x: number, y: number,
  stunts: ReadonlyMap<number, StuntPose> = new Map(),
): number | null {
  for (const c of stageOrder(stage, slots).reverse()) {
    const slot = slots.get(c.id);
    const width = c.yaw != null ? turnView(c.yaw).width : 1;
    if (!slot) continue;
    const stunt = stunts.get(c.id);
    const dx = x - slot.x - (stunt?.dx ?? 0), dy = y - slot.floorY - (stunt?.dy ?? 0);
    const angle = -(stunt?.tilt ?? 0);
    const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
    const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
    const halfWidth = stunt?.vehicle ? Math.max(slot.w / 2, slot.h * (stunt.vehicle === 'truck' ? 0.9 : 0.4)) : slot.w * width / 2;
    if (localY >= -slot.h - 20 && localY <= 20 && Math.abs(localX) <= halfWidth + 20) return c.id;
  }
  return null;
}

function drawBackground(
  ctx: CanvasRenderingContext2D, background: CartoonBackground, backdrop: CanvasImageSource & { width: number; height: number } | null,
  W: number, H: number, turn: number | null,
): void {
  if (background === 'vault' && backdrop && turn !== null) {
    for (const tile of panoramaTiles(turn, backdrop.width, backdrop.height, W, H)) {
      if (!tile.mirrored) {
        ctx.drawImage(backdrop, tile.x, 0, tile.w, H);
        continue;
      }
      ctx.save();
      ctx.translate(tile.x + tile.w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(backdrop, 0, 0, tile.w, H);
      ctx.restore();
    }
    return;
  }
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

function drawCharacter(
  ctx: CanvasRenderingContext2D, art: CharacterArt, slot: StageSlot, scripted: Acting, talking: boolean, clock: number, reaction: ToonReaction | null,
  hold: ToonHold | null = null,
  yaw: number | null = null,
  stunt: StuntPose | null = null,
  mouth: MouthShape | null = null,
): void {
  const seed = art.seed ?? 0;
  // Blinks keep the real clock; the motion runs at the character's own pace.
  const { act, t } = actWithTraits(scripted, art.traits, clock);
  const shut = autoBlink(clock, seed);
  const facing = Math.sign(Math.round(act.turn * 2) / 2);
  const lift = act.bounce * slot.h;
  const puppet = art.figure?.puppet;
  ctx.save();
  if (lift) ctx.translate(0, -lift);
  if (art.toon) {
    drawLiveToon(ctx, art.toon, slot, act, talking, shut, reaction, t, seed, hold, yaw, stunt, mouth);
    ctx.restore();
    return;
  }
  // Single-view art remains a flat card: there is no unseen back artwork to reconstruct.
  if (yaw !== null) {
    const view = turnView(yaw);
    ctx.translate(slot.x, 0);
    ctx.scale(view.width * (view.rear ? -1 : 1), 1);
    ctx.translate(-slot.x, 0);
  }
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

/**
 * A built-in cartoon, posed for this frame: facing whom it talks to or listens to, the speaker a
 * step forward and a little bigger, gesturing; the others reacting to the gags.
 */
function drawLiveToon(
  ctx: CanvasRenderingContext2D, spec: ToonSpec, slot: StageSlot, act: Acting, talking: boolean, shut: boolean,
  reaction: ToonReaction | null, t: number, seed: number, hold: ToonHold | null = null,
  yaw: number | null = null,
  stunt: StuntPose | null = null,
  mouth: MouthShape | null = null,
): void {
  let pose = toonPose(act, talking, shut, act.speaking ? null : reaction, t, seed);
  // An action with steps (drink, take the bottle, throw it, check the revolver, fire) is played from its line's clock so
  // each step lands on its sound; toonPose gave it the gesture (it is acting it, not reacting), so only the arms change.
  const stepped = act.clock && pose.gesture === act.gesture && isSteppedAction(act.gesture) ? act.clock : null;
  if (stepped) {
    const g = gestureArms(act.gesture, t, seed, stepped);
    // The resting arms toonPose eases from (cartoon-toon.ts HANG, breathing), eased the same way by the gesture's strength.
    const breathe = Math.sin(t * 1.6 + seed) * 0.04;
    const idle: ArmPose = { up: 0.1 + breathe, bend: -0.12 - breathe };
    const k = act.strength;
    const ease = (a: ArmPose, b: ArmPose): ArmPose => ({ up: a.up + (b.up - a.up) * k, bend: a.bend + (b.bend - a.bend) * k });
    pose = {
      ...pose, lead: ease(idle, g.lead), back: ease(idle, g.back), head: g.head * k,
      // Once thrown, the bottle has left the hand (it is drawn flying below); still seated, so the chair stays.
      gesture: act.gesture === 'throw-bottle' && stepped.at >= throwTimes(stepped.span).release ? 'sit' : pose.gesture,
    };
  }
  // Standing and listening, nobody is ever a statue: a slow head tilt, a nod now and then, a sway and a breath.
  const life = !act.speaking && act.strength < 0.01 && !reaction && !stunt && !hold ? listeningLife(t, seed) : null;
  if (life) pose = { ...pose, head: pose.head + life.head };
  if (stunt?.gesture === 'run') {
    // Legs in a jointed run cycle; arms pumping against them, elbows bent.
    const stride = t * RUN_STRIDE;
    pose = {
      ...pose, forward: 0, stride,
      lead: { up: 0.55 + 0.6 * Math.sin(stride + Math.PI), bend: -1.5 },
      back: { up: 0.55 + 0.6 * Math.sin(stride), bend: -1.5 },
    };
  } else if (stunt?.gesture === 'walk') {
    // Walking: legs in an easy stride, arms swinging a little. Stopped where it went, it stands and talks as usual.
    if (walkMoving(stunt.progress)) {
      const stride = t * WALK_STRIDE;
      pose = {
        ...pose, forward: 0, stride,
        lead: { up: 0.25 + 0.3 * Math.sin(stride + Math.PI), bend: -0.5 },
        back: { up: 0.25 + 0.3 * Math.sin(stride), bend: -0.5 },
      };
    }
  } else if (stunt?.gesture === 'jump') {
    // Arms fling up while airborne, swing down for the squat and the landing.
    const air = jumpHeight(stunt.progress) / 0.5;
    pose = {
      ...pose, forward: 0,
      lead: { up: 0.3 + 2.4 * air, bend: -0.3 }, back: { up: 0.3 + 2.4 * air, bend: -0.3 },
      mood: air > 0.2 ? 'happy' : pose.mood,
    };
  } else if (stunt) {
    const direction = Math.sign(pose.turn) || stunt.direction;
    pose = {
      ...pose, forward: 0, vehicle: stunt.vehicle, pedal: t * 7, kick: stunt.gesture === 'pretend-kick' ? stunt.amount : 0,
      lead: stunt.vehicle ? reachArm(direction * 20, 110, direction) : stunt.gesture === 'pretend-punch' ? { up: 1.5 * stunt.amount, bend: -1.5 * (1 - stunt.amount) } : pose.lead,
      back: stunt.vehicle ? reachArm(direction * 150, 100, -direction) : pose.back,
      mood: stunt.reacting || stunt.gesture === 'tumble' || stunt.gesture === 'fly-away' ? 'surprised' : pose.mood,
    };
  }
  pose = holdPose(pose, hold);
  if (mouth) pose = { ...pose, mouth };

  const step = pose.forward * Math.sign(act.turn) * slot.w * 0.12;
  const grow = 1 + pose.forward * 0.06;
  const bob = (talking ? Math.sin(t * 22) * 0.004 : Math.sin(t * 2 + seed) * 0.002) - pose.hop;
  ctx.save();
  ctx.translate(slot.x + step + (life ? life.sway * slot.w : 0), slot.floorY + bob * slot.h);
  // Breathing lifts the whole figure a touch from its feet.
  ctx.scale((grow * slot.w) / TOON_W, ((grow * slot.h) / TOON_H) * (1 + (life ? life.breath : 0)));
  ctx.translate(-TOON_W / 2, -TOON_H);
  const drawn: ToonPose = yaw === null ? pose : { ...pose, yaw, turn: turnView(yaw).turn };
  drawToon(ctx, spec, drawn);
  if (stepped && spec.role !== 'tank') drawActionProps(ctx, spec, drawn, act, stepped, t, seed);
  ctx.restore();
}

/** How much smaller the built-in cartoon draws a role, standing on the same floor (cartoon-toon.ts geometry). */
const toonRoleScale = (spec: ToonSpec): number => (spec.role === 'child' ? 0.78 : spec.role === 'monkey' ? 0.72 : 1);

/**
 * Where a built-in cartoon's leading hand is, in its picture (TOON_W x TOON_H), for `lead` (by default the pose's own):
 * the arm worked out the way cartoon-toon.ts drawArm draws it, then scaled about the feet as drawToon does. `side` is the
 * way the hand's side faces (1 the picture's right) and `scale` the role's size, for drawing props at that hand.
 */
function toonHand(spec: ToonSpec, p: ToonPose, lead: ArmPose = p.lead): { x: number; y: number; side: number; scale: number } {
  const view = p.yaw != null ? turnView(p.yaw) : null;
  const f = Math.max(-1, Math.min(1, view ? view.turn : p.turn));
  const side = f >= 0 ? 1 : -1;
  const sx = TOON_W / 2 + side * 84 * (1 - 0.1 * Math.abs(f));
  const sy = 282;
  const ex = sx + side * Math.sin(lead.up) * 92;
  const ey = sy + Math.cos(lead.up) * 92;
  const hx = ex + side * Math.sin(lead.up + lead.bend) * 82;
  const hy = ey + Math.cos(lead.up + lead.bend) * 82;
  const s = toonRoleScale(spec);
  return { x: TOON_W / 2 + (hx - TOON_W / 2) * s * (view?.width ?? 1), y: TOON_H + (hy - TOON_H) * s, side, scale: s };
}

/** The toon's green liquor bottle (as cartoon-toon.ts draws it in the hand), centred on the origin. */
function drawBottleShape(ctx: CanvasRenderingContext2D): void {
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#1f2937';
  for (const [fill, x, y, w, h, r] of [['#16a34a', -14, -10, 28, 54, 8], ['#16a34a', -7, -36, 14, 28, 4], ['#fef08a', -14, 8, 28, 18, 2]] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  }
}

/** A comic burst: a spiky star of `points` points between radius `inner` and `outer`. */
function burst(ctx: CanvasRenderingContext2D, x: number, y: number, inner: number, outer: number, points: number, fill: string, spin = 0): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = spin + (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * What an action does beyond the arms, drawn over a built-in cartoon in its own picture's pixels: the revolver's cylinder
 * swung out and spinning, then the snap as it shuts; the thrown bottle arcing out and smashing into shards; the muzzle
 * burst and smoke of each shot; a glint on a freshly taken bottle. All from the line's clock, so the same frame always
 * draws the same way (a recording matches the preview).
 */
function drawActionProps(ctx: CanvasRenderingContext2D, spec: ToonSpec, p: ToonPose, act: Acting, clock: ActionClock, t: number, seed: number): void {
  const k = act.strength;
  if (k < 0.05) return;
  const { at, span } = clock;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (act.gesture) {
    case 'check-gun': {
      const { open, snap } = checkGunTimes(span);
      const hand = toonHand(spec, p);
      // Into the revolver's own frame, as cartoon-toon.ts draws it for a check: at the hand, barrel tipped up.
      ctx.translate(hand.x, hand.y);
      ctx.scale(hand.side * hand.scale, hand.scale);
      ctx.rotate(-0.95);
      if (at >= open && at < snap) {
        // The cylinder swung out beside the frame, spinning fast then slowing, its six rounds counted one by one.
        const u = (at - open) / Math.max(0.01, snap - open);
        const spin = (at - open) * 16 - (at - open) * (at - open) * 3;
        ctx.save();
        ctx.translate(20, 20);
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const counted = Math.min(6, Math.floor(u * 7));
        for (let i = 0; i < 6; i++) {
          const a = spin + (i * Math.PI) / 3;
          ctx.fillStyle = i < counted ? '#fbbf24' : '#b45309';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        // Speed lines round it while it whirls.
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 25, spin, spin + 1.3);
        ctx.stroke();
        ctx.restore();
      } else if (at >= snap && at < snap + 0.14) {
        // The snap: a sharp white-and-gold burst where the cylinder slams home.
        const u = (at - snap) / 0.14;
        burst(ctx, 20, -10, 10 + 8 * u, 30 + 18 * u, 8, `rgba(254, 240, 138, ${1 - u})`);
        burst(ctx, 20, -10, 5, 16, 8, `rgba(255, 255, 255, ${1 - u})`, 0.4);
      }
      break;
    }
    case 'throw-bottle': {
      const { release, smash } = throwTimes(span);
      if (at < release || at > smash + 0.8) break;
      // From where the hand let go (the pose at the release) to the ground a couple of body widths ahead.
      const thrown = gestureArms('throw-bottle', t, seed, { ...clock, at: release });
      const from = toonHand(spec, p, thrown.lead);
      const to = { x: TOON_W / 2 + from.side * 430, y: TOON_H - 10 };
      if (at < smash) {
        const u = (at - release) / Math.max(0.01, smash - release);
        const x = from.x + (to.x - from.x) * u;
        const y = from.y + (to.y - from.y) * u - 170 * 4 * u * (1 - u);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(from.scale, from.scale);
        ctx.rotate(from.side * u * 9);
        drawBottleShape(ctx);
        ctx.restore();
        // A whoosh trail behind it.
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const back = Math.max(0, u - 0.18);
        ctx.moveTo(from.x + (to.x - from.x) * back, from.y + (to.y - from.y) * back - 170 * 4 * back * (1 - back));
        ctx.lineTo(x - from.side * 20, y);
        ctx.stroke();
        break;
      }
      const tau = at - smash;
      const fade = Math.max(0, 1 - tau / 0.8);
      // The spilt drink spreading on the ground.
      ctx.fillStyle = `rgba(251, 191, 36, ${0.6 * fade})`;
      ctx.beginPath();
      ctx.ellipse(to.x, to.y, 30 + 90 * Math.min(1, tau * 3), 8 + 14 * Math.min(1, tau * 3), 0, 0, Math.PI * 2);
      ctx.fill();
      if (tau < 0.12) burst(ctx, to.x, to.y - 20, 22, 70, 9, `rgba(255, 255, 255, ${1 - tau / 0.12})`);
      // Shards fanning up and out, falling back to the ground.
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * (0.08 + (0.84 * i) / 9);
        const v = 240 + ((i * 53) % 130);
        const x = to.x + Math.cos(a) * v * tau;
        const y = Math.min(to.y, to.y - 10 + Math.sin(a) * v * tau + 0.5 * 1100 * tau * tau);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tau * (8 + i) * (i % 2 ? 1 : -1));
        ctx.fillStyle = i % 3 === 0 ? `rgba(187, 247, 208, ${fade})` : `rgba(22, 163, 74, ${fade})`;
        ctx.beginPath();
        ctx.moveTo(-9, 6);
        ctx.lineTo(0, -10);
        ctx.lineTo(8, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'shoot-gun': {
      const hand = toonHand(spec, p);
      const now = clock.start + at;
      const muzzle = { x: hand.x + hand.side * 96 * hand.scale, y: hand.y - 12 * hand.scale };
      for (const shot of shotTimesOf(clock)) {
        const tau = now - shot;
        if (tau < 0 || tau > 0.9) continue;
        if (tau < 0.09) {
          // The flash of the shot itself, bigger than the gun's own flame.
          burst(ctx, muzzle.x, muzzle.y, 22 * hand.scale, 62 * hand.scale, 10, `rgba(254, 240, 138, ${1 - tau / 0.09})`, shot);
          burst(ctx, muzzle.x, muzzle.y, 10 * hand.scale, 28 * hand.scale, 10, `rgba(255, 255, 255, ${1 - tau / 0.09})`, shot + 0.3);
        }
        // A curl of smoke drifting up off the barrel.
        for (let i = 0; i < 3; i++) {
          const life = tau - i * 0.08;
          if (life < 0) continue;
          ctx.fillStyle = `rgba(203, 213, 225, ${0.5 * Math.max(0, 1 - life / 0.82)})`;
          ctx.beginPath();
          ctx.arc(muzzle.x + hand.side * (14 + 40 * life + i * 8) * hand.scale, muzzle.y - 80 * life * hand.scale, (9 + 26 * life) * hand.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // The kick shows on the arm (cartoon-act.ts); a few motion lines behind the hand sell it.
      const kick = recoilAt(shotTimesOf(clock), now);
      if (kick > 0.3) {
        ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, kick) * 0.8})`;
        ctx.lineWidth = 4;
        for (const dy of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.moveTo(hand.x - hand.side * 30, hand.y + dy);
          ctx.lineTo(hand.x - hand.side * 62, hand.y + dy + 10);
          ctx.stroke();
        }
      }
      break;
    }
    case 'take-bottle': {
      // Lifted to the eyes, the fresh bottle catches the light.
      const u = at - span * 0.3;
      if (u < 0.35 || u > 1.2) break;
      const hand = toonHand(spec, p);
      const glint = Math.sin(Math.min(1, (u - 0.35) / 0.85) * Math.PI);
      burst(ctx, hand.x + hand.side * 10, hand.y - 52 * hand.scale, 3, 16 * glint + 2, 4, `rgba(255, 255, 255, ${glint})`, t * 2);
      break;
    }
    case 'drink': {
      // Each gulp sends a bubble up the tipped bottle.
      const { phase } = drinkPhase(clock);
      if (phase < 0.22 || phase > 0.6) break;
      const hand = toonHand(spec, p);
      const rise = ((phase - 0.22) * 9) % 1;
      ctx.fillStyle = `rgba(236, 253, 245, ${0.9 * (1 - rise)})`;
      ctx.beginPath();
      ctx.arc(hand.x - hand.side * 14 * rise * hand.scale, hand.y - (10 + 46 * rise) * hand.scale, 5 * hand.scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** A point of the canvas in a built-in cartoon's own picture (TOON_W × TOON_H), standing still in its slot. */
export function toonPoint(slot: StageSlot, x: number, y: number, yaw: number | null = null): { x: number; y: number } {
  const width = yaw === null ? 1 : turnView(yaw).width;
  return { x: TOON_W / 2 + ((x - slot.x) * TOON_W) / (slot.w * width), y: TOON_H + ((y - slot.floorY) * TOON_H) / slot.h };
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
