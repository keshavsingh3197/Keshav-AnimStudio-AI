/**
 * Cuts a character's one picture into layered puppet parts automatically, in the browser: the same
 * cut the Creative Vault's parts editor makes before any brush touch-ups. Video → Cartoon uses it
 * for every cast character that has no saved parts yet, so nobody is ever drawn as a bending mesh
 * (which stretches the trousers and shirt when an arm moves), and the Vault saves the same cut.
 */
import { VaultPuppetLayout } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { BoneId, FullJoints, JointName } from '../motion-copy/sprite-rig';
import { ARM_PARTS, PartLayer, crackingParts, labelParts, layerFrom, outlineSeams, partLayers, settleShoulders } from './cartoon-parts';
import { PuppetFacing } from './cartoon-puppet';
import { PuppetEyes, PuppetViewArt, puppetView } from './cartoon-puppet-draw';
import { findCartoonEyes } from './cartoon-eyes';
import { eyesOfPicture, jointsOfPicture } from './cartoon-rig';

/** The biggest side a picture is cut at, as the Vault's editor and the mesh rig use. */
export const CUT_MAX_SIDE = 1024;

/** One picture cut into parts. */
export interface PuppetCut {
  readonly width: number;
  readonly height: number;
  readonly joints: FullJoints;
  readonly layers: readonly PartLayer[];
  /** The open-mouth picture's head, cut through the head layer's shape. */
  readonly openHead: PartLayer | null;
  readonly eyes: PuppetEyes | null;
  /** Parts that would crack the picture if they turned. */
  readonly locked: ReadonlySet<BoneId>;
  /** Arms that were drawn as one with the shirt and got an outline: they gesture less far. */
  readonly lined?: ReadonlySet<BoneId>;
}

/** A picture at most CUT_MAX_SIDE on its long side (or `like`'s size). */
export function cutCanvas(source: CanvasImageSource & { width: number; height: number }, like?: { width: number; height: number }): HTMLCanvasElement {
  const scale = Math.min(1, CUT_MAX_SIDE / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = like?.width ?? Math.max(2, Math.round(source.width * scale));
  canvas.height = like?.height ?? Math.max(2, Math.round(source.height * scale));
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Cuts a cut-out picture (transparent round the character) into parts, or null when no whole body
 * can be read from it (a chest-up portrait). `open` is the open-mouth picture at the same size.
 */
export function cutPuppet(picture: HTMLCanvasElement, open: HTMLCanvasElement | null, engine: VisionEngine | null): PuppetCut | null {
  const found = jointsOfPicture(picture, engine);
  if (!found) return null;
  const joints = settleShoulders(found);
  const w = picture.width;
  const h = picture.height;
  const rgba = picture.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const labels = labelParts(rgba, w, h, joints);
  const cracking = crackingParts(rgba, w, h, joints, labels);
  // Arms drawn as one with the shirt get the outline the picture left out, so they can gesture;
  // anything else that would crack keeps still.
  const lined = ARM_PARTS.filter((id) => cracking.has(id));
  const layers = outlineSeams(partLayers(rgba, w, h, joints, labels), w, h, joints, labels, lined);
  const locked = new Set([...cracking].filter((id) => !lined.includes(id)));
  if (!layers.some((l) => l.id === 'head') || !layers.some((l) => l.id === 'torso')) return null;
  const head = layers.find((l) => l.id === 'head')!;
  const openHead = open ? layerFrom(open.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data, w, head) : null;
  // The eyes from the drawing itself (pose models often can't read a cartoon's), else the pose model's.
  let eyes: PuppetEyes | null = null;
  const drawn = findCartoonEyes(rgba, w, h, (joints.lS.y + joints.rS.y) / 2);
  if (drawn) {
    eyes = { left: drawn.left, right: drawn.right, radius: Math.max(drawn.rx, drawn.ry * 0.8), skin: drawn.skin, rx: drawn.rx, ry: drawn.ry };
  } else if (engine) {
    const e = eyesOfPicture(picture, engine);
    if (e) eyes = { left: { x: e.left.x * w, y: e.left.y * h }, right: { x: e.right.x * w, y: e.right.y * h }, radius: e.radius * w, skin: e.skin };
  }
  return { width: w, height: h, joints, layers, openHead, eyes, locked, lined: new Set(lined) };
}

/** The cut as a view ready to draw. */
export function viewOfCut(facing: PuppetFacing, cut: PuppetCut): PuppetViewArt {
  const parts = cut.layers.map((l) => ({
    id: l.id, picture: layerCanvas(l), open: l.id === 'head' && cut.openHead ? layerCanvas(cut.openHead) : null, x: l.x, y: l.y, w: l.w, h: l.h,
  }));
  return { ...puppetView(facing, cut.joints, parts, cut.eyes), gentle: true, locked: cut.locked, lined: cut.lined };
}

/** What the Vault stores for a cut view (the part pictures go alongside as PNGs). */
export function layoutOfCut(cut: PuppetCut, sourceAssetId: string | null): VaultPuppetLayout {
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    width: cut.width,
    height: cut.height,
    sourceAssetId,
    joints: (Object.keys(cut.joints) as JointName[]).map((name) => ({ name, x: round(cut.joints[name].x), y: round(cut.joints[name].y) })),
    parts: cut.layers.map((l) => ({ id: l.id, x: l.x, y: l.y, width: l.w, height: l.h, hasOpenMouth: l.id === 'head' && !!cut.openHead })),
  };
}

export function layerCanvas(layer: PartLayer): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = layer.w;
  canvas.height = layer.h;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(layer.rgba), layer.w, layer.h), 0, 0);
  return canvas;
}

export function layerPng(layer: PartLayer): Promise<Blob> {
  const canvas = layerCanvas(layer);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('A part could not be encoded.'))), 'image/png'));
}
