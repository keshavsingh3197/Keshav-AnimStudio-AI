/**
 * Loads a Creative Vault character as something the cartoon player can act: its layered puppet
 * when it has saved parts, else its picture cut into parts here (the same cut the Vault makes),
 * else, when no body can be cut, the picture bent as one mesh. Shared by Video → Cartoon and the
 * Story → live 2D movie player.
 */
import { VaultCharacterDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { CharacterArt } from './cartoon-draw';
import { cutOutWhite, hasWhiteBackdrop } from './cartoon-cutout';
import { cutCanvas, cutPuppet, viewOfCut } from './cartoon-puppet-auto';
import { loadPuppet } from './cartoon-puppet-load';
import { plainBodyView } from './cartoon-plain-body';
import { CharacterFigure, rigCharacter } from './cartoon-rig';
import { cleanOutfit } from './cartoon-wardrobe';

/** Fetches a picture as a bitmap (null when it can't); `cutOut` makes a white backdrop transparent. */
export type BitmapLoader = (url: string | null, cutOut?: boolean) => Promise<ImageBitmap | null>;

type ArtCharacter = Pick<
  VaultCharacterDto, 'closedMouthUrl' | 'openMouthUrl' | 'puppetViews' | 'outfit' | 'plainBody' | 'bareClosedMouthUrl' | 'bareOpenMouthUrl' | 'design'
>;

export async function loadCharacterArt(
  c: ArtCharacter, bitmap: BitmapLoader, engine: VisionEngine, outW: number, outH: number, seed: number,
): Promise<CharacterArt> {
  const [closed, open] = await Promise.all([bitmap(c.closedMouthUrl, true), bitmap(c.openMouthUrl, true)]);
  const base = closed ?? open;
  let figure: CharacterFigure | null = null;
  // Layered parts from the Vault make a puppet; without them the picture is rigged as a mesh.
  if (c.puppetViews?.length) {
    try {
      await engine.loadMotion();
      const puppet = await loadPuppet(c.puppetViews, (url) => bitmap(url), engine);
      if (puppet) figure = { rig: null, eyes: null, puppet };
    } catch {
      figure = null;
    }
  }
  // No saved parts: the picture is cut into parts here, the same cut the Vault makes.
  if (!figure && base) {
    try {
      await engine.loadMotion();
      const picture = cutCanvas(base);
      const cut = cutPuppet(picture, closed && open ? cutCanvas(open, picture) : null, engine);
      if (cut) figure = { rig: null, eyes: null, puppet: { views: new Map([['front', viewOfCut('front', cut)]]) } };
    } catch {
      figure = null;
    }
  }
  // A plain body: their own head (from the bare picture when there is one) on a body drawn here.
  if (c.plainBody) {
    let front = figure?.puppet ? figure.puppet.views.get('front') ?? [...figure.puppet.views.values()][0] : undefined;
    if (c.bareClosedMouthUrl) {
      try {
        const [bareClosed, bareOpen] = await Promise.all([bitmap(c.bareClosedMouthUrl, true), bitmap(c.bareOpenMouthUrl ?? null, true)]);
        if (bareClosed) {
          await engine.loadMotion();
          const picture = cutCanvas(bareClosed);
          const cut = cutPuppet(picture, bareOpen ? cutCanvas(bareOpen, picture) : null, engine);
          if (cut) front = viewOfCut('front', cut);
        }
      } catch {
        // The dressed picture's head stands in.
      }
    }
    const plain = front ? plainBodyView(front) : null;
    if (plain) figure = { rig: null, eyes: null, puppet: { views: new Map([['front', plain]]) } };
  }
  // Only when no body can be cut into parts: the picture bends as one mesh.
  if (!figure && base) {
    try {
      await engine.loadMotion();
      figure = rigCharacter(base, closed && open ? open : null, engine, outW, outH);
    } catch {
      figure = null;
    }
  }
  return { closed, open, figure, seed, outfit: cleanOutfit(c.outfit), traits: c.design?.traits ?? null };
}

/**
 * Turns a fetched picture into a bitmap; a character picture (`cutOut`) generated on white gets
 * that white made transparent.
 */
export async function blobToBitmap(blob: Blob, cutOut: boolean): Promise<ImageBitmap> {
  const bitmap = await createImageBitmap(blob);
  if (!cutOut) return bitmap;
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return bitmap;
  ctx.drawImage(bitmap, 0, 0);
  const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  if (!hasWhiteBackdrop(pixels.data, pixels.width, pixels.height)) return bitmap;
  cutOutWhite(pixels.data, pixels.width, pixels.height);
  bitmap.close();
  return createImageBitmap(pixels);
}
