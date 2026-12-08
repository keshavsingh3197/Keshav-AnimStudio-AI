/**
 * Turns a character's saved puppet views (Creative Vault) into pictures ready to draw.
 */
import { VaultPuppetViewDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { BoneId, FullJoints, JointName } from '../motion-copy/sprite-rig';
import { PART_IDS, PuppetFacing } from './cartoon-puppet';
import { PuppetArt, PuppetEyes, PuppetPartArt, PuppetViewArt, puppetView, restPicture } from './cartoon-puppet-draw';
import { findCartoonEyes } from './cartoon-eyes';
import { eyesOfPicture } from './cartoon-rig';

const JOINTS: readonly JointName[] = ['lS', 'rS', 'lE', 'rE', 'lW', 'rW', 'lH', 'rH', 'lK', 'rK', 'lA', 'rA', 'head'];

/** All 13 joints of a saved view, or null when one is missing. */
export function jointsOf(view: Pick<VaultPuppetViewDto, 'joints'>): FullJoints | null {
  const out: Partial<FullJoints> = {};
  for (const j of view.joints) if ((JOINTS as readonly string[]).includes(j.name)) out[j.name as JointName] = { x: j.x, y: j.y };
  return JOINTS.every((n) => out[n]) ? (out as FullJoints) : null;
}

/**
 * The puppet, or null when the character has no usable front view (every view needs all its
 * joints and at least the head and torso). `bitmap` fetches a picture by its API url. With an
 * engine, each view's eyes are found on its parts laid together, for blinking.
 */
export async function loadPuppet(
  views: readonly VaultPuppetViewDto[] | null | undefined,
  bitmap: (url: string) => Promise<ImageBitmap | null>,
  engine: VisionEngine | null,
): Promise<PuppetArt | null> {
  if (!views?.some((v) => v.view === 'front')) return null;
  const out = new Map<PuppetFacing, PuppetViewArt>();
  for (const v of views) {
    const joints = jointsOf(v);
    if (!joints) continue;
    const parts: PuppetPartArt[] = [];
    for (const p of v.parts) {
      if (!(PART_IDS as readonly string[]).includes(p.id)) continue;
      const [picture, open] = await Promise.all([bitmap(p.url), p.openUrl ? bitmap(p.openUrl) : Promise.resolve(null)]);
      if (picture) parts.push({ id: p.id as BoneId, picture, open, x: p.x, y: p.y, w: p.width, h: p.height });
    }
    if (!parts.some((p) => p.id === 'head') || !parts.some((p) => p.id === 'torso')) continue;
    out.set(v.view, puppetView(v.view, joints, parts, engine ? findEyes(parts, v.width, v.height, engine, (joints.lS.y + joints.rS.y) / 2) : null));
  }
  return out.has('front') ? { views: out } : null;
}

function findEyes(parts: readonly PuppetPartArt[], w: number, h: number, engine: VisionEngine, shoulderY: number): PuppetEyes | null {
  const picture = restPicture(parts, w, h);
  const drawn = findCartoonEyes(picture.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data, w, h, shoulderY);
  if (drawn) return { left: drawn.left, right: drawn.right, radius: Math.max(drawn.rx, drawn.ry * 0.8), skin: drawn.skin, rx: drawn.rx, ry: drawn.ry };
  const eyes = eyesOfPicture(picture, engine);
  if (!eyes) return null;
  return {
    left: { x: eyes.left.x * w, y: eyes.left.y * h },
    right: { x: eyes.right.x * w, y: eyes.right.y * h },
    radius: eyes.radius * w,
    skin: eyes.skin,
  };
}

/** Frees the part pictures. */
export function disposePuppet(puppet: PuppetArt | null | undefined): void {
  for (const v of puppet?.views.values() ?? []) {
    for (const p of v.parts) {
      if (p.picture instanceof ImageBitmap) p.picture.close();
      if (p.open instanceof ImageBitmap) p.open.close();
    }
  }
}
