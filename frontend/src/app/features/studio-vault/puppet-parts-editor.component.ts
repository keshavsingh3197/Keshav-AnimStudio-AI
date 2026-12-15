import {
  AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, inject, input, output, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import {
  StudioVaultService, VaultCharacterDto, VaultPuppetLayout, VaultPuppetViewDto, VaultPuppetViewName,
} from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { BoneId, FullJoints, JointName, Joints } from '../motion-copy/sprite-rig';
import { idleJoints } from '../video-cartoon/cartoon-body';
import { cutOutWhite, hasWhiteBackdrop } from '../video-cartoon/cartoon-cutout';
import { PartLayer, labelOf, labelParts, layerFrom, paintLabels, partLayers, settleShoulders } from '../video-cartoon/cartoon-parts';
import { PART_IDS } from '../video-cartoon/cartoon-puppet';
import { PuppetViewArt, drawPuppet, puppetView } from '../video-cartoon/cartoon-puppet-draw';
import { jointsOf } from '../video-cartoon/cartoon-puppet-load';
import { jointsOfPicture } from '../video-cartoon/cartoon-rig';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT, liveText } from '../../core/i18n/live.i18n';

/** The biggest side a picture is cut at: the same cap Video → Cartoon rigs at. */
const MAX_SIDE = 1024;

/** One colour per part, for the overlay and the brush. */
const PART_COLOURS: Record<BoneId, string> = {
  head: '#f59e0b', torso: '#3b82f6', lUA: '#10b981', lFA: '#84cc16', rUA: '#ec4899', rFA: '#f472b6',
  lTh: '#8b5cf6', lSh: '#a78bfa', rTh: '#06b6d4', rSh: '#67e8f9',
};

const PART_NAMES: Record<BoneId, string> = {
  head: 'Head', torso: 'Torso', lUA: 'Left upper arm', lFA: 'Left forearm + hand', rUA: 'Right upper arm', rFA: 'Right forearm + hand',
  lTh: 'Left thigh', lSh: 'Left shin + foot', rTh: 'Right thigh', rSh: 'Right shin + foot',
};

const VIEW_LABELS: Record<VaultPuppetViewName, string> = { front: 'Front', left: '¾ facing left', right: '¾ facing right' };

/** A view being worked on: its picture, joints, part labels and the layers cut from them. */
interface ViewWork {
  readonly view: VaultPuppetViewName;
  readonly picture: HTMLCanvasElement;
  readonly rgba: Uint8ClampedArray;
  /** The open-mouth picture at the same size (front only), for the talking head. */
  readonly open: Uint8ClampedArray | null;
  readonly sourceAssetId: string | null;
  joints: FullJoints;
  labels: Uint8Array;
  layers: PartLayer[];
  art: PuppetViewArt | null;
  /** The overlay: the picture tinted by part. */
  tint: HTMLCanvasElement;
  dirty: boolean;
}

/**
 * The Creative Vault's puppet parts editor: cuts a character into layered parts (head, torso,
 * arms, legs) for Video → Cartoon, per view (front and the three-quarter views), with joints to
 * drag, a brush to move pixels between parts, and a live preview of the puppet moving.
 */
@Component({
  selector: 'app-puppet-parts-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './puppet-parts-editor.component.html',
  styleUrl: './puppet-parts-editor.component.css',
})
export class PuppetPartsEditorComponent implements AfterViewInit, OnDestroy {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly vault = inject(StudioVaultService);

  readonly character = input.required<VaultCharacterDto>();
  readonly imageEditAvailable = input(false);
  readonly closed = output<void>();
  readonly saved = output<VaultCharacterDto>();

  @ViewChild('editCanvas') private editCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('previewCanvas') private previewCanvas?: ElementRef<HTMLCanvasElement>;

  readonly views: readonly VaultPuppetViewName[] = ['front', 'left', 'right'];
  readonly viewLabels = VIEW_LABELS;
  readonly parts = PART_IDS;
  readonly partNames = PART_NAMES;
  readonly partColours = PART_COLOURS;

  readonly view = signal<VaultPuppetViewName>('front');
  readonly busy = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly mode = signal<'joints' | 'brush'>('joints');
  readonly brushPart = signal<BoneId>('lFA');
  readonly brushSize = signal(12);
  readonly talking = signal(false);
  readonly wave = signal(true);
  readonly mirrorPreview = signal(false);
  /** Bumped whenever a view's work changes, so the template re-reads it. */
  private readonly revision = signal(0);
  /** The character as last saved here (the input until the first save). */
  private readonly latest = signal<VaultCharacterDto | null>(null);

  readonly current = computed(() => this.latest() ?? this.character());
  readonly savedView = computed<VaultPuppetViewDto | null>(() => this.current().puppetViews?.find((v) => v.view === this.view()) ?? null);
  readonly hasWork = computed(() => {
    this.revision();
    return this.work.has(this.view());
  });
  readonly isDirty = computed(() => {
    this.revision();
    return this.work.get(this.view())?.dirty ?? false;
  });
  readonly savedViews = computed(() => new Set((this.current().puppetViews ?? []).map((v) => v.view)));

  private readonly work = new Map<VaultPuppetViewName, ViewWork>();
  private engine: VisionEngine | null = null;
  private engineTried = false;
  private frame = 0;
  private drag: { joint: JointName } | null = null;
  private painting = false;
  private readonly started = performance.now();

  ngAfterViewInit(): void {
    this.loop();
    void this.openView('front');
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.engine?.close();
  }

  async openView(view: VaultPuppetViewName): Promise<void> {
    this.view.set(view);
    this.error.set(null);
    this.notice.set(null);
    if (this.work.has(view)) {
      this.redraw();
      return;
    }
    const saved = this.savedView();
    const c = this.current();
    // The front is cut from the character's own picture; turned views from their saved picture.
    const sourceUrl = view === 'front' ? c.closedMouthUrl : saved?.sourceUrl ?? null;
    const sourceId = view === 'front' ? c.closedMouthAssetId : saved?.sourceAssetId ?? null;
    if (!sourceUrl) {
      this.redraw();
      return;
    }
    await this.cut(view, sourceUrl, sourceId, view === 'front' ? c.openMouthUrl : null, saved ? jointsOf(saved) : null);
  }

  /** Has the image AI draw the character in this view, then cuts it. */
  async drawWithAi(): Promise<void> {
    const view = this.view();
    this.busy.set(liveT('studio.live.imageAiDrawingViewUp'));
    this.error.set(null);
    try {
      const source = await firstValueFrom(this.vault.generatePuppetSource(this.current().id, view));
      this.work.delete(view);
      await this.cut(view, source.url, source.assetId, null, null);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.imageAiCouldNotDraw')));
    } finally {
      this.busy.set(null);
    }
  }

  /** Finds the joints again on the picture and cuts the parts afresh (the brush touch-ups are lost). */
  async recut(fromJoints: boolean): Promise<void> {
    const w = this.work.get(this.view());
    if (w) w.dirty = true;
    if (!w) return;
    this.busy.set(liveT('studio.live.cuttingParts'));
    await nextFrame();
    try {
      if (!fromJoints) {
        const found = jointsOfPicture(w.picture, await this.motionEngine());
        if (found) w.joints = settleShoulders(found);
      }
      w.labels = labelParts(w.rgba, w.picture.width, w.picture.height, w.joints);
      this.rebuild(w);
    } finally {
      this.busy.set(null);
    }
  }

  async save(): Promise<void> {
    const view = this.view();
    const w = this.work.get(view);
    if (!w) return;
    this.busy.set(liveT('studio.live.savingParts'));
    this.error.set(null);
    try {
      const blobs = new Map<string, Blob>();
      for (const layer of w.layers) blobs.set(layer.id, await pngOf(layer));
      const head = w.layers.find((l) => l.id === 'head');
      const openHead = head && w.open ? await pngOf(layerFrom(w.open, w.picture.width, head)) : null;
      const layout: VaultPuppetLayout = {
        width: w.picture.width,
        height: w.picture.height,
        sourceAssetId: w.sourceAssetId,
        joints: (Object.keys(w.joints) as JointName[]).map((name) => ({ name, x: round(w.joints[name].x), y: round(w.joints[name].y) })),
        parts: w.layers.map((l) => ({ id: l.id, x: l.x, y: l.y, width: l.w, height: l.h, hasOpenMouth: l.id === 'head' && !!openHead })),
      };
      const updated = await firstValueFrom(this.vault.savePuppetView(this.current().id, view, layout, blobs, openHead));
      this.latest.set(updated);
      w.dirty = false;
      this.revision.update((r) => r + 1);
      this.notice.set(liveT('studio.live.p0PartsSavedVideoCartoon', { p0: liveText(VIEW_LABELS[view]), p1: updated.name }));
      this.saved.emit(updated);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.partsCouldNotSaved')));
    } finally {
      this.busy.set(null);
    }
  }

  async remove(): Promise<void> {
    const view = this.view();
    this.busy.set(liveT('studio.live.removing'));
    try {
      const updated = await firstValueFrom(this.vault.deletePuppetView(this.current().id, view));
      this.latest.set(updated);
      this.work.delete(view);
      this.revision.update((r) => r + 1);
      this.saved.emit(updated);
      this.notice.set(liveT('studio.live.p0PartsRemoved', { p0: liveText(VIEW_LABELS[view]) }));
      if (view === 'front') void this.openView('front');
      else this.redraw();
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.partsCouldNotRemoved')));
    } finally {
      this.busy.set(null);
    }
  }

  // --- The edit canvas: drag joints, or brush pixels onto a part. ---

  onPointerDown(ev: PointerEvent): void {
    const w = this.work.get(this.view());
    if (!w || this.busy()) return;
    const p = this.toPicture(ev);
    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
    if (this.mode() === 'joints') {
      const grab = Math.max(8, w.picture.width * 0.03);
      let best: JointName | null = null;
      let bestD = grab;
      for (const name of Object.keys(w.joints) as JointName[]) {
        const d = Math.hypot(w.joints[name].x - p.x, w.joints[name].y - p.y);
        if (d < bestD) {
          bestD = d;
          best = name;
        }
      }
      this.drag = best ? { joint: best } : null;
    } else {
      this.painting = true;
      this.paint(w, p.x, p.y);
    }
  }

  onPointerMove(ev: PointerEvent): void {
    const w = this.work.get(this.view());
    if (!w) return;
    const p = this.toPicture(ev);
    if (this.drag) {
      w.joints = { ...w.joints, [this.drag.joint]: { x: clamp(p.x, 0, w.picture.width), y: clamp(p.y, 0, w.picture.height) } };
      this.redraw();
    } else if (this.painting) {
      this.paint(w, p.x, p.y);
    }
  }

  onPointerUp(): void {
    const w = this.work.get(this.view());
    if (this.drag && w) {
      // A moved joint moves the cut: the parts are cut again from the new joints.
      this.drag = null;
      void this.recut(true);
    }
    if (this.painting && w) {
      this.painting = false;
      this.rebuild(w);
    }
  }

  private paint(w: ViewWork, x: number, y: number): void {
    paintLabels(w.labels, w.rgba, w.picture.width, w.picture.height, x, y, this.brushSize(), labelOf(this.brushPart()));
    retint(w, x, y, this.brushSize() + 1);
    this.redraw();
  }

  private toPicture(ev: PointerEvent): { x: number; y: number } {
    const canvas = this.editCanvas!.nativeElement;
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * canvas.width, y: ((ev.clientY - r.top) / r.height) * canvas.height };
  }

  // --- Cutting ---

  private async cut(view: VaultPuppetViewName, url: string, sourceAssetId: string | null, openUrl: string | null, joints: FullJoints | null): Promise<void> {
    this.busy.set(liveT('studio.live.findingJointsCuttingParts'));
    try {
      const picture = await this.loadPicture(url, null);
      if (!picture) throw new Error(liveT('studio.live.pictureCouldNotLoaded'));
      const open = openUrl ? await this.loadPicture(openUrl, picture) : null;
      const detected = joints ? null : jointsOfPicture(picture, await this.motionEngine());
      const found = joints ?? (detected ? settleShoulders(detected) : null);
      if (!found) {
        this.error.set(liveT('studio.live.noBodyCouldReadPicture'));
        return;
      }
      await nextFrame();
      const ctx = picture.getContext('2d', { willReadFrequently: true })!;
      const rgba = ctx.getImageData(0, 0, picture.width, picture.height).data;
      const w: ViewWork = {
        view, picture, rgba, sourceAssetId,
        open: open ? open.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, open.width, open.height).data : null,
        joints: found,
        labels: labelParts(rgba, picture.width, picture.height, found),
        layers: [], art: null, tint: document.createElement('canvas'), dirty: !joints,
      };
      this.work.set(view, w);
      this.rebuild(w, !joints);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.pictureCouldNotCutInto')));
    } finally {
      this.busy.set(null);
    }
  }

  /** New layers (and preview) from the labels, and a fresh overlay. */
  private rebuild(w: ViewWork, dirty = true): void {
    const width = w.picture.width;
    const height = w.picture.height;
    w.layers = partLayers(w.rgba, width, height, w.joints, w.labels);
    w.art = puppetView(w.view, w.joints, w.layers.map((l) => ({ id: l.id, picture: canvasOf(l), open: null, x: l.x, y: l.y, w: l.w, h: l.h })));
    w.tint.width = width;
    w.tint.height = height;
    retint(w, width / 2, height / 2, Math.max(width, height));
    if (dirty) w.dirty = true;
    this.revision.update((r) => r + 1);
    this.redraw();
  }

  private async motionEngine(): Promise<VisionEngine | null> {
    if (!this.engineTried) {
      this.engineTried = true;
      try {
        const engine = new VisionEngine();
        await engine.loadMotion();
        this.engine = engine;
      } catch {
        // The cut-out shape still gives the joints of a front-on character.
        this.engine = null;
      }
    }
    return this.engine;
  }

  /**
   * A picture at most MAX_SIDE on its long side (or at `like`'s size), with a white backdrop cut away.
   * Fetched as a CORS request without the cache, as Video → Cartoon does, so the canvas stays readable.
   */
  private async loadPicture(url: string, like: HTMLCanvasElement | null): Promise<HTMLCanvasElement | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    const res = await fetch(signed, { cache: 'no-store' });
    if (!res.ok) return null;
    const bitmap = await createImageBitmap(await res.blob());
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = like?.width ?? Math.max(2, Math.round(bitmap.width * scale));
    canvas.height = like?.height ?? Math.max(2, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (hasWhiteBackdrop(pixels.data, canvas.width, canvas.height)) {
      cutOutWhite(pixels.data, canvas.width, canvas.height);
      ctx.putImageData(pixels, 0, 0);
    }
    return canvas;
  }

  // --- Drawing ---

  private redraw(): void {
    const canvas = this.editCanvas?.nativeElement;
    const w = this.work.get(this.view());
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    if (!w) {
      canvas.width = 2;
      canvas.height = 2;
      return;
    }
    if (canvas.width !== w.picture.width || canvas.height !== w.picture.height) {
      canvas.width = w.picture.width;
      canvas.height = w.picture.height;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(w.tint, 0, 0);
    // The bones and joints over it.
    const r = Math.max(4, canvas.width * 0.012);
    ctx.lineWidth = Math.max(2, r * 0.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    const j = w.joints;
    const shMid = { x: (j.lS.x + j.rS.x) / 2, y: (j.lS.y + j.rS.y) / 2 };
    const hipMid = { x: (j.lH.x + j.rH.x) / 2, y: (j.lH.y + j.rH.y) / 2 };
    const lines: [{ x: number; y: number }, { x: number; y: number }][] = [
      [j.lS, j.lE], [j.lE, j.lW], [j.rS, j.rE], [j.rE, j.rW], [j.lH, j.lK], [j.lK, j.lA], [j.rH, j.rK], [j.rK, j.rA],
      [j.lS, j.rS], [j.lH, j.rH], [shMid, hipMid], [shMid, j.head],
    ];
    for (const [a, b] of lines) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const name of Object.keys(j) as JointName[]) {
      ctx.beginPath();
      ctx.arc(j[name].x, j[name].y, r, 0, Math.PI * 2);
      ctx.fillStyle = name.startsWith('l') ? '#10b981' : name.startsWith('r') ? '#ec4899' : '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = Math.max(1, r * 0.25);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(2, r * 0.4);
    }
  }

  /** The preview: the puppet breathing and gesturing (a wave, talking) as Video → Cartoon will move it. */
  private loop = (): void => {
    this.frame = requestAnimationFrame(this.loop);
    const canvas = this.previewCanvas?.nativeElement;
    const art = this.work.get(this.view())?.art;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const floor = canvas.height * 0.94;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(0, floor, canvas.width, canvas.height - floor);
    if (!art) return;
    const t = (performance.now() - this.started) / 1000;
    const driver: Joints = idleJoints(art.rig.rest, t, this.talking(), 1);
    if (this.wave()) {
      // The right hand waves up by the head, so the forearm turns freely at the elbow.
      const rest = art.rig.rest;
      const upper = Math.hypot(rest.rE.x - rest.rS.x, rest.rE.y - rest.rS.y);
      const fore = Math.hypot(rest.rW.x - rest.rE.x, rest.rW.y - rest.rE.y);
      const side = rest.rS.x < rest.lS.x ? -1 : 1;
      const elbow = { x: rest.rS.x + side * upper * 0.85, y: rest.rS.y + upper * 0.3 };
      const swing = -Math.PI / 2 + side * (0.35 + 0.35 * Math.sin(t * 6));
      driver.rS = rest.rS;
      driver.rE = elbow;
      driver.rW = { x: elbow.x + Math.cos(swing) * fore, y: elbow.y + Math.sin(swing) * fore };
    }
    drawPuppet(ctx, art, driver, { x: canvas.width / 2, floorY: floor, h: canvas.height * 0.86 }, {
      mirrored: this.mirrorPreview(), talking: this.talking() && Math.sin(t * 18) > 0,
    });
  };

  private errorText(err: unknown, fallback: string): string {
    if (err instanceof ApiFailure) return err.hint ? `${err.message} ${err.hint}` : err.message;
    return fallback;
  }
}

/** Redraws the overlay inside a square round (cx, cy): each pixel tinted by its part's colour. */
function retint(w: ViewWork, cx: number, cy: number, r: number): void {
  const width = w.picture.width;
  const height = w.picture.height;
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(width, Math.ceil(cx + r));
  const y1 = Math.min(height, Math.ceil(cy + r));
  if (x1 <= x0 || y1 <= y0) return;
  const rgb = PART_IDS.map((id) => hexRgb(PART_COLOURS[id]));
  const out = new ImageData(x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * width + x;
      const o = ((y - y0) * (x1 - x0) + x - x0) * 4;
      const label = w.labels[i];
      const c = label ? rgb[label - 1] : null;
      const k = c ? 0.45 : 0;
      out.data[o] = w.rgba[i * 4] * (1 - k) + (c ? c[0] * k : 0);
      out.data[o + 1] = w.rgba[i * 4 + 1] * (1 - k) + (c ? c[1] * k : 0);
      out.data[o + 2] = w.rgba[i * 4 + 2] * (1 - k) + (c ? c[2] * k : 0);
      out.data[o + 3] = w.rgba[i * 4 + 3];
    }
  }
  w.tint.getContext('2d')!.putImageData(out, x0, y0);
}

function hexRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function canvasOf(layer: PartLayer): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = layer.w;
  canvas.height = layer.h;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(layer.rgba), layer.w, layer.h), 0, 0);
  return canvas;
}

function pngOf(layer: PartLayer): Promise<Blob> {
  const canvas = canvasOf(layer);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('A part could not be encoded.'))), 'image/png'));
}

const round = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
