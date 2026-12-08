import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { StudioVaultService, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { idleJoints } from '../video-cartoon/cartoon-body';
import { cutOutWhite, hasWhiteBackdrop } from '../video-cartoon/cartoon-cutout';
import { PuppetViewArt, drawPuppet } from '../video-cartoon/cartoon-puppet-draw';
import { cutCanvas, cutPuppet, viewOfCut } from '../video-cartoon/cartoon-puppet-auto';
import { loadPuppet } from '../video-cartoon/cartoon-puppet-load';
import {
  MAX_OUTFIT, OutfitPiece, WARDROBE, WARDROBE_CATEGORIES, WardrobeCategory, WardrobeItem, cleanOutfit, drawItemPreview,
  newPiece, wardrobeItem, wear,
} from '../video-cartoon/cartoon-wardrobe';

const TILE = 96;

/** Which way the preview character looks. */
type PreviewTurn = -1 | 0 | 1;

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
    return JSON.stringify(before) !== JSON.stringify(this.outfit());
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

  pick(id: string): void {
    const c = this.characters().find((x) => x.id === id);
    if (!c) return;
    this.characterId.set(id);
    this.outfit.set(this.savedOutfits().get(id) ?? cleanOutfit(c.outfit));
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
    if (c) this.outfit.set(this.savedOutfits().get(c.id) ?? cleanOutfit(c.outfit));
  }

  async save(): Promise<void> {
    const c = this.character();
    if (!c || this.busy()) return;
    this.busy.set('Saving the outfit…');
    this.error.set(null);
    try {
      const pieces = this.outfit();
      const updated = await firstValueFrom(this.vault.saveOutfit(c.id, pieces));
      const kept = cleanOutfit(updated.outfit);
      this.savedOutfits.update((m) => new Map(m).set(c.id, kept));
      this.outfit.set(kept);
      this.notice.set(`${c.name} now wears this in every Video → Cartoon.`);
      this.saved.emit(updated);
    } catch (e) {
      this.error.set(e instanceof ApiFailure ? e.message : 'Could not save the outfit. Try again.');
    } finally {
      this.busy.set(null);
    }
  }

  /** The character's front view, the same way Video → Cartoon makes it: saved parts, else cut here. */
  private async loadFigure(c: VaultCharacterDto): Promise<void> {
    if (this.figures.has(c.id)) {
      this.noFigure.set(!this.figures.get(c.id));
      return;
    }
    this.busy.set(`Getting ${c.name} ready…`);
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
    const art = id ? this.figures.get(id) : null;
    if (!art) return;
    const t = (performance.now() - this.started) / 1000;
    const talking = this.talking();
    const turn = this.turn();
    drawPuppet(ctx, art, idleJoints(art.rig.rest, t, talking, 1), { x: canvas.width / 2, floorY: floor, h: canvas.height * 0.88 }, {
      talking: talking && Math.sin(t * 18) > 0, turn, look: turn, outfit: this.outfit(),
    });
  };
}
