import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { StudioVaultService, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { actingJoints } from '../video-cartoon/cartoon-act';
import { actWithTraits } from '../video-cartoon/cartoon-traits';
import { LegPose, legJoints } from '../video-cartoon/cartoon-legs';
import { plainBodyView } from '../video-cartoon/cartoon-plain-body';
import { Gesture } from '../video-cartoon/cartoon-script';
import { cutOutWhite, hasWhiteBackdrop } from '../video-cartoon/cartoon-cutout';
import { PuppetViewArt, drawPuppet } from '../video-cartoon/cartoon-puppet-draw';
import { cutCanvas, cutPuppet, viewOfCut } from '../video-cartoon/cartoon-puppet-auto';
import { loadPuppet } from '../video-cartoon/cartoon-puppet-load';
import {
  MAX_OUTFIT, OutfitPiece, WARDROBE, WARDROBE_CATEGORIES, WardrobeCategory, WardrobeItem, cleanOutfit, drawItemPreview,
  newPiece, wardrobeItem, wear,
} from '../video-cartoon/cartoon-wardrobe';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

const TILE = 96;

/** Which way the preview character looks. */
type PreviewTurn = -1 | 0 | 1;

/** The poses the preview tries the outfit in: the arms' gesture and the legs' pose. */
export interface PreviewPose {
  readonly id: string;
  readonly label: string;
  readonly gesture: Gesture;
  readonly legs: LegPose;
}

export const PREVIEW_POSES: readonly PreviewPose[] = [
  { id: 'stand', label: 'Stand', gesture: 'none', legs: 'stand' },
  { id: 'explain', label: 'Explain', gesture: 'explain', legs: 'stand' },
  { id: 'wave', label: 'Wave', gesture: 'wave', legs: 'stand' },
  { id: 'hips', label: 'Hands on hips', gesture: 'hands-on-hips', legs: 'stand' },
  { id: 'clap', label: 'Clap', gesture: 'clap', legs: 'stand' },
  { id: 'think', label: 'Think', gesture: 'think', legs: 'stand' },
  { id: 'sit', label: 'Sit cross-legged', gesture: 'none', legs: 'sit' },
  { id: 'sit-explain', label: 'Sit and speak', gesture: 'explain', legs: 'sit' },
];

/**
 * The Creative Vault's 2D wardrobe: every item a character can wear (clothes, trousers, glasses,
 * hats, shoes, neckwear, things to hold), as a gallery to pick from, with the chosen character
 * wearing the outfit and moving live, as Video → Cartoon will draw it. Saved on the character.
 */
@Component({
  selector: 'app-wardrobe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './wardrobe.component.html',
  styleUrl: './wardrobe.component.css',
})
export class WardrobeComponent implements AfterViewInit, OnDestroy {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly vault = inject(StudioVaultService);

  readonly characters = input.required<readonly VaultCharacterDto[]>();
  readonly saved = output<VaultCharacterDto>();

  @ViewChild('previewCanvas') private previewCanvas?: ElementRef<HTMLCanvasElement>;

  readonly categories = WARDROBE_CATEGORIES;
  readonly maxOutfit = MAX_OUTFIT;
  readonly category = signal<WardrobeCategory | 'all'>('all');
  readonly characterId = signal<string | null>(null);
  readonly outfit = signal<OutfitPiece[]>([]);
  readonly busy = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly talking = signal(false);
  readonly turn = signal<PreviewTurn>(0);
  readonly noFigure = signal(false);
  readonly poses = PREVIEW_POSES;
  readonly pose = signal<PreviewPose>(PREVIEW_POSES[0]);
  /** Drawn as their own head on a plain body (cartoon-plain-body.ts), which the wardrobe dresses exactly. */
  readonly plainBody = signal(false);
  private readonly savedPlain = signal<ReadonlyMap<string, boolean>>(new Map());
  private readonly plainFigures = new Map<string, PuppetViewArt | null>();
  /** The front view cut from the bare picture (no glasses, hat, tie or clothes), once one is made. */
  private readonly bareFigures = new Map<string, PuppetViewArt | null>();
  /** True when the chosen character has a bare picture to put on the plain body. */
  readonly hasBare = computed(() => !!this.character()?.bareClosedMouthUrl);
  /** Bumped when the character's outfit is saved, so `isDirty` compares with the new one. */
  private readonly savedOutfits = signal<ReadonlyMap<string, OutfitPiece[]>>(new Map());

  readonly character = computed(() => this.characters().find((c) => c.id === this.characterId()) ?? null);
  readonly items = computed(() => (this.category() === 'all' ? WARDROBE : WARDROBE.filter((i) => i.category === this.category())));
  readonly countOf = (c: WardrobeCategory): number => WARDROBE.filter((i) => i.category === c).length;
  readonly totalItems = WARDROBE.length;
  readonly worn = computed(() => this.outfit().map((p) => ({ piece: p, item: wardrobeItem(p.itemId)! })).filter((w) => !!w.item));
  readonly wornIds = computed(() => new Set(this.outfit().map((p) => p.itemId)));
  readonly isDirty = computed(() => {
    const c = this.character();
    if (!c) return false;
    const before = this.savedOutfits().get(c.id) ?? cleanOutfit(c.outfit);
    const plainBefore = this.savedPlain().get(c.id) ?? !!c.plainBody;
    return plainBefore !== this.plainBody() || JSON.stringify(before) !== JSON.stringify(this.outfit());
  });

  /** Each item drawn once (in its own colour, or the colour it is worn in) as a picture for its tile. */
  private readonly tiles = new Map<string, string>();
  private readonly figures = new Map<string, PuppetViewArt | null>();
  private engine: VisionEngine | null = null;
  private engineTried = false;
  private frame = 0;
  private readonly started = performance.now();

  constructor() {
    // The first character is picked once the list arrives; switching loads that one's outfit.
    effect(() => {
      const list = this.characters();
      if (!this.characterId() && list.length) this.pick(list[0].id);
    });
  }

  ngAfterViewInit(): void {
    this.loop();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  setPose(id: string): void {
    this.pose.set(PREVIEW_POSES.find((p) => p.id === id) ?? PREVIEW_POSES[0]);
  }

  pick(id: string): void {
    const c = this.characters().find((x) => x.id === id);
    if (!c) return;
    this.characterId.set(id);
    this.outfit.set(this.savedOutfits().get(id) ?? cleanOutfit(c.outfit));
    this.plainBody.set(this.savedPlain().get(id) ?? !!c.plainBody);
    this.error.set(null);
    this.notice.set(null);
    void this.loadFigure(c);
  }

  tile(item: WardrobeItem): string {
    const colour = this.outfit().find((p) => p.itemId === item.id)?.colour ?? item.colour;
    const key = `${item.id}${colour}`;
    let url = this.tiles.get(key);
    if (!url) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = TILE * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(2, 2);
      drawItemPreview(ctx, item, TILE, colour);
      url = canvas.toDataURL('image/png');
      this.tiles.set(key, url);
    }
    return url;
  }

  /** Wears the item (replacing whatever was in its place), or takes it off when it is already worn. */
  toggle(item: WardrobeItem): void {
    this.notice.set(null);
    if (this.wornIds().has(item.id)) this.outfit.update((o) => o.filter((p) => p.itemId !== item.id));
    else this.outfit.update((o) => wear(o, newPiece(item)));
  }

  update(itemId: string, change: Partial<Omit<OutfitPiece, 'itemId'>>): void {
    this.outfit.update((o) => cleanOutfit(o.map((p) => (p.itemId === itemId ? { ...p, ...change } : p))));
  }

  remove(itemId: string): void {
    this.outfit.update((o) => o.filter((p) => p.itemId !== itemId));
  }

  takeAllOff(): void {
    this.outfit.set([]);
  }

  undo(): void {
    const c = this.character();
    if (!c) return;
    this.outfit.set(this.savedOutfits().get(c.id) ?? cleanOutfit(c.outfit));
    this.plainBody.set(this.savedPlain().get(c.id) ?? !!c.plainBody);
  }

  async save(): Promise<void> {
    const c = this.character();
    if (!c || this.busy()) return;
    this.busy.set(liveT('studio.live.savingOutfit'));
    this.error.set(null);
    try {
      const pieces = this.outfit();
      const updated = await firstValueFrom(this.vault.saveOutfit(c.id, pieces, this.plainBody()));
      const kept = cleanOutfit(updated.outfit);
      this.savedOutfits.update((m) => new Map(m).set(c.id, kept));
      this.savedPlain.update((m) => new Map(m).set(c.id, !!updated.plainBody));
      this.plainBody.set(!!updated.plainBody);
      this.outfit.set(kept);
      this.notice.set(liveT('studio.live.p0NowWearsEveryVideo', { p0: c.name }));
      this.saved.emit(updated);
    } catch (e) {
      this.error.set(e instanceof ApiFailure ? e.message : liveT('studio.live.couldNotSaveOutfitTry'));
    } finally {
      this.busy.set(null);
    }
  }

  /** The character's front view, the same way Video → Cartoon makes it: saved parts, else cut here. */
  /** Makes the bare picture with the image editor (the original stays) and puts them on the plain body. */
  async makeBare(): Promise<void> {
    const c = this.character();
    if (!c || this.busy()) return;
    this.busy.set(liveT('studio.live.makingP0BareAboutHalf', { p0: c.name }));
    this.error.set(null);
    this.notice.set(null);
    try {
      const updated = await firstValueFrom(this.vault.makeBare(c.id));
      this.bareFigures.delete(c.id);
      this.plainFigures.delete(c.id);
      this.savedPlain.update((m) => new Map(m).set(c.id, !!updated.plainBody));
      this.plainBody.set(true);
      this.saved.emit(updated);
      await this.loadBare(updated);
      this.notice.set(liveT('studio.live.p0BareNowDressThem', { p0: updated.name }));
    } catch (e) {
      this.error.set(e instanceof ApiFailure ? e.message : liveT('studio.live.pictureCouldNotMadeBare'));
    } finally {
      this.busy.set(null);
    }
  }

  /** Cuts the bare picture into its front view, for the plain body's head. */
  private async loadBare(c: VaultCharacterDto): Promise<void> {
    if (!c.bareClosedMouthUrl || this.bareFigures.has(c.id)) return;
    let figure: PuppetViewArt | null = null;
    try {
      const engine = await this.motionEngine();
      const [closed, open] = await Promise.all([this.bitmap(c.bareClosedMouthUrl, true), this.bitmap(c.bareOpenMouthUrl ?? null, true)]);
      if (closed) {
        const picture = cutCanvas(closed);
        const cut = cutPuppet(picture, open ? cutCanvas(open, picture) : null, engine);
        if (cut) figure = viewOfCut('front', cut);
      }
    } catch {
      figure = null;
    }
    this.bareFigures.set(c.id, figure);
    this.plainFigures.delete(c.id);
  }

  private async loadFigure(c: VaultCharacterDto): Promise<void> {
    void this.loadBare(c);
    if (this.figures.has(c.id)) {
      this.noFigure.set(!this.figures.get(c.id));
      return;
    }
    this.busy.set(liveT('studio.live.gettingP0Ready', { p0: c.name }));
    this.noFigure.set(false);
    let figure: PuppetViewArt | null = null;
    try {
      const engine = await this.motionEngine();
      if (c.puppetViews?.length) {
        const puppet = await loadPuppet(c.puppetViews, (url) => this.bitmap(url, false), engine);
        figure = puppet?.views.get('front') ?? null;
      }
      if (!figure) {
        const [closed, open] = await Promise.all([this.bitmap(c.closedMouthUrl, true), this.bitmap(c.openMouthUrl, true)]);
        const base = closed ?? open;
        if (base) {
          const picture = cutCanvas(base);
          const cut = cutPuppet(picture, closed && open ? cutCanvas(open, picture) : null, engine);
          if (cut) figure = viewOfCut('front', cut);
        }
      }
    } catch {
      figure = null;
    }
    this.figures.set(c.id, figure);
    if (this.characterId() === c.id) {
      this.noFigure.set(!figure);
      this.busy.set(null);
    }
  }

  /** The figure to preview: their picture's own body, or their head on the plain body. */
  private figureFor(id: string): PuppetViewArt | null {
    const own = this.figures.get(id) ?? null;
    if (!this.plainBody()) return own;
    const head = this.bareFigures.get(id) ?? own;
    if (!head) return null;
    if (!this.plainFigures.has(id)) this.plainFigures.set(id, plainBodyView(head));
    return this.plainFigures.get(id) ?? own;
  }

  private async motionEngine(): Promise<VisionEngine | null> {
    if (!this.engineTried) {
      this.engineTried = true;
      try {
        const engine = new VisionEngine();
        await engine.loadMotion();
        this.engine = engine;
      } catch {
        // A front-on cut-out still finds its joints from its shape.
        this.engine = null;
      }
    }
    return this.engine;
  }

  /** A picture fetched as a CORS request without the cache (see Video → Cartoon), white backdrop cut away. */
  private async bitmap(url: string | null, cutOut: boolean): Promise<ImageBitmap | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    try {
      const res = await fetch(signed, { cache: 'no-store' });
      if (!res.ok) return null;
      const bitmap = await createImageBitmap(await res.blob());
      if (!cutOut) return bitmap;
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return bitmap;
      ctx.drawImage(bitmap, 0, 0);
      const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      if (!hasWhiteBackdrop(pixels.data, pixels.width, pixels.height)) return bitmap;
      cutOutWhite(pixels.data, pixels.width, pixels.height);
      bitmap.close();
      return await createImageBitmap(pixels);
    } catch {
      return null;
    }
  }

  /** The preview: the character breathing, gesturing and (when asked) talking, wearing the outfit. */
  private loop = (): void => {
    this.frame = requestAnimationFrame(this.loop);
    const canvas = this.previewCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const floor = canvas.height * 0.95;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(0, floor, canvas.width, canvas.height - floor);
    const id = this.characterId();
    const art = id ? this.figureFor(id) : null;
    if (!art) return;
    const t = (performance.now() - this.started) / 1000;
    const talking = this.talking();
    const turn = this.turn();
    const pose = this.pose();
    const rest = art.rig.rest;
    // As the character acts in a video: their mood and personality dials change the pace and the gesture.
    const traited = actWithTraits(
      { speaking: talking, line: null, turn: 0, gesture: pose.gesture, strength: pose.gesture === 'none' ? 0 : 1, bounce: 0 },
      this.character()?.design?.traits, t);
    const arms = actingJoints(rest, traited.act, 0, traited.t, 1);
    const legs = legJoints(rest, pose.legs);
    const h = canvas.height * 0.88;
    // Sitting lowers the whole figure (in the rest picture's pixels, scaled to the preview).
    const drop = legs.drop * (h / art.bounds.h);
    drawPuppet(ctx, art, { ...arms, ...legs.joints }, { x: canvas.width / 2, floorY: floor + drop, h }, {
      talking: talking && Math.sin(t * 18) > 0, turn, look: turn, outfit: this.outfit(),
    });
  };
}
