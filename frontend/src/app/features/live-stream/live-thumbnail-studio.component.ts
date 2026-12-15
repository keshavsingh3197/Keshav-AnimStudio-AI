import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { LiveStreamStatus } from '../../core/models/live-stream.models';
import { LiveStreamService } from '../../core/services/live-stream.service';
import { SelectedYouTubeBroadcast } from '../../shared/youtube-live-setup.component';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

/** One frame grabbed from a prepared item, offered as a thumbnail background. */
interface Candidate {
  key: string;
  itemIndex: number;
  itemTitle: string;
  atSeconds: number;
  url: string;
  bitmap: ImageBitmap;
  /** Higher is a livelier, better-exposed picture; see `score`. */
  score: number;
}

type Layout = 'single' | 'collage';
type TextPosition = 'bottom' | 'center' | 'top';
type Look = 'bold' | 'clean' | 'glow';

/** YouTube's recommended thumbnail size. */
const W = 1280;
const H = 720;
/** Where in each item frames are taken. */
const FRACTIONS = [0.15, 0.5, 0.85];
const MAX_ITEMS = 12;
const PARALLEL = 3;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const ACCENTS = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#bf5af2', '#ff9f0a', '#ffffff'];

@Component({
  selector: 'app-live-thumbnail-studio',
  imports: [FormsModule],
  templateUrl: './live-thumbnail-studio.component.html',
  styleUrls: ['./live-thumbnail-studio.component.css'],
})
export class LiveThumbnailStudioComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly live = inject(LiveStreamService);

  /** The caller's streams; frames come from the selected one's prepared items. */
  readonly streams = input<LiveStreamStatus[]>([]);
  /** A broadcast picked or created under "Broadcast", which the thumbnail can be set on. */
  readonly broadcast = input<SelectedYouTubeBroadcast | null>(null);
  /** Pre-fills the headline. */
  readonly defaultTitle = input('');
  /** Frames are only fetched while the tab is open. */
  readonly active = input(false);

  readonly accents = ACCENTS;
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  readonly sourceStreams = computed(() =>
    this.streams().filter((s) => s.items.some((i) => i.state === 'Ready')));
  readonly streamId = signal('');
  readonly candidates = signal<Candidate[]>([]);
  readonly loading = signal(false);
  readonly loadedFor = signal('');
  readonly loadError = signal<string | null>(null);

  /** Chosen backgrounds in order; a collage uses up to four. */
  readonly picks = signal<string[]>([]);
  readonly upload = signal<{ url: string; bitmap: ImageBitmap } | null>(null);

  readonly layout = signal<Layout>('single');
  readonly look = signal<Look>('bold');
  readonly textPosition = signal<TextPosition>('bottom');
  readonly accent = signal(ACCENTS[0]);
  readonly headline = signal('');
  readonly subline = signal('');
  readonly liveBadge = signal(true);
  readonly shade = signal(0.65);

  readonly busy = signal<'youtube' | null>(null);
  readonly result = signal<{ ok: boolean; text: string } | null>(null);

  readonly hasBackground = computed(() => !!this.upload() || this.picks().length > 0);
  private headlineTouched = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.releaseAll());

    // Follow the newest stream with ready items until one is picked.
    effect(() => {
      const list = this.sourceStreams();
      const current = untracked(this.streamId);
      if (!list.some((s) => s.id === current)) this.streamId.set(list[0]?.id ?? '');
    });

    effect(() => {
      const title = this.defaultTitle();
      if (!this.headlineTouched) this.headline.set(title);
    });

    // Load frames for the selected stream once the tab is open.
    effect(() => {
      const id = this.streamId();
      if (!this.active() || !id || untracked(this.loadedFor) === id) return;
      void untracked(() => this.loadFrames(id));
    });

    // Redraw on any change to the design.
    effect(() => {
      this.picks(); this.upload(); this.layout(); this.look(); this.textPosition();
      this.accent(); this.headline(); this.subline(); this.liveBadge(); this.shade(); this.candidates();
      this.canvas();
      this.draw();
    });
  }

  setHeadline(value: string): void {
    this.headlineTouched = true;
    this.headline.set(value.slice(0, 120));
  }

  pickStream(id: string): void {
    this.streamId.set(id);
  }

  reload(): void {
    this.loadedFor.set('');
    const id = this.streamId();
    if (id) void this.loadFrames(id);
  }

  toggle(candidate: Candidate): void {
    this.upload.set(null);
    this.picks.update((list) => {
      if (this.layout() === 'single') return [candidate.key];
      if (list.includes(candidate.key)) return list.filter((k) => k !== candidate.key);
      return [...list, candidate.key].slice(-4);
    });
  }

  pickOrder(candidate: Candidate): number {
    return this.picks().indexOf(candidate.key) + 1;
  }

  setLayout(layout: Layout): void {
    this.layout.set(layout);
    if (layout === 'single') this.picks.update((l) => l.slice(0, 1));
    else if (this.picks().length < 2) this.autoPick();
  }

  /**
   * Picks the liveliest, best-exposed frames: the top one for a single picture, or the best
   * frame of each of the top items for a collage, so every tile shows a different video.
   */
  autoPick(): void {
    const ranked = [...this.candidates()].sort((a, b) => b.score - a.score);
    if (ranked.length === 0) return;
    this.upload.set(null);
    if (this.layout() === 'single') {
      this.picks.set([ranked[0].key]);
      return;
    }
    const seen = new Set<number>();
    const best: string[] = [];
    for (const c of ranked) {
      if (seen.has(c.itemIndex)) continue;
      seen.add(c.itemIndex);
      best.push(c.key);
      if (best.length === 4) break;
    }
    this.picks.set(best);
  }

  async onUpload(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > MAX_UPLOAD_BYTES) {
      this.result.set({ ok: false, text: liveT('studio.live.usePngJpegWebpPicture') });
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const previous = this.upload();
      if (previous) { URL.revokeObjectURL(previous.url); previous.bitmap.close(); }
      this.upload.set({ url: URL.createObjectURL(file), bitmap });
      this.picks.set([]);
      this.layout.set('single');
      this.result.set(null);
    } catch {
      this.result.set({ ok: false, text: liveT('studio.live.pictureCouldNotRead') });
    }
  }

  clearUpload(): void {
    const previous = this.upload();
    if (previous) { URL.revokeObjectURL(previous.url); previous.bitmap.close(); }
    this.upload.set(null);
    this.autoPick();
  }

  download(): void {
    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(this.headline() || 'live-thumbnail').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'live-thumbnail'}.jpg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/jpeg', 0.92);
  }

  async setOnYouTube(): Promise<void> {
    const target = this.broadcast();
    const canvas = this.canvas()?.nativeElement;
    if (!target || !canvas || this.busy()) return;
    this.busy.set('youtube');
    this.result.set(null);
    try {
      await firstValueFrom(this.live.setYouTubeThumbnail({
        channelId: target.channelId,
        broadcastId: target.broadcast.broadcastId,
        imageBase64: canvas.toDataURL('image/jpeg', 0.9),
      }));
      this.result.set({ ok: true, text: liveT('studio.live.thumbnailSetP0', { p0: target.broadcast.title }) });
    } catch (err: unknown) {
      const message = err instanceof ApiFailure ? err.message : liveT('studio.live.youtubeDidNotAcceptThumbnail');
      this.result.set({ ok: false, text: message });
    } finally {
      this.busy.set(null);
    }
  }

  formatAt(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  }

  // ------------------------------------------------------------------ frames

  private async loadFrames(streamId: string): Promise<void> {
    const stream = this.streams().find((s) => s.id === streamId);
    if (!stream) return;

    this.loadedFor.set(streamId);
    this.releaseCandidates();
    this.picks.set([]);
    this.loading.set(true);
    this.loadError.set(null);

    const jobs = stream.items
      .filter((i) => i.state === 'Ready' && i.durationSeconds > 0)
      .slice(0, MAX_ITEMS)
      .flatMap((item) => FRACTIONS.map((f) => ({ item, at: Math.round(item.durationSeconds * f * 10) / 10 })));

    let failures = 0;
    const queue = [...jobs];
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          const blob = await firstValueFrom(this.live.frame(streamId, job.item.index, job.at, W));
          if (this.streamId() !== streamId) return;
          const bitmap = await createImageBitmap(blob);
          const candidate: Candidate = {
            key: `${job.item.index}@${job.at}`,
            itemIndex: job.item.index,
            itemTitle: job.item.title,
            atSeconds: job.at,
            url: URL.createObjectURL(blob),
            bitmap,
            score: this.score(bitmap),
          };
          this.candidates.update((list) =>
            [...list, candidate].sort((a, b) => a.itemIndex - b.itemIndex || a.atSeconds - b.atSeconds));
        } catch {
          failures++;
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));

    if (this.streamId() !== streamId) return;
    this.loading.set(false);
    if (this.candidates().length === 0 && jobs.length > 0) {
      this.loadError.set(liveT('studio.live.noFramesCouldTakenStream'));
    } else if (failures > 0) {
      this.loadError.set(liveT('studio.live.p0FrameP1CouldnT', { p0: failures, p1: failures === 1 ? '' : 's' }));
    }
    if (this.picks().length === 0 && !this.upload()) this.autoPick();
  }

  /**
   * How good a frame looks as a thumbnail, from a tiny copy: contrast (luminance spread) and
   * colourfulness raise it; near-black or blown-out frames (fades, title cards) lower it.
   */
  private score(bitmap: ImageBitmap): number {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 36;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 0;
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, sumSq = 0, sat = 0;
    const n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sum += l;
      sumSq += l * l;
      sat += Math.max(r, g, b) - Math.min(r, g, b);
    }
    const mean = sum / n;
    const spread = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
    const exposure = mean < 45 ? (45 - mean) * 2 : mean > 215 ? (mean - 215) * 2 : 0;
    return spread + 0.6 * (sat / n) - exposure;
  }

  // ------------------------------------------------------------------ drawing

  private backgrounds(): ImageBitmap[] {
    const upload = this.upload();
    if (upload) return [upload.bitmap];
    const byKey = new Map(this.candidates().map((c) => [c.key, c.bitmap]));
    const chosen = this.picks().map((k) => byKey.get(k)).filter((b): b is ImageBitmap => !!b);
    return this.layout() === 'single' ? chosen.slice(0, 1) : chosen.slice(0, 4);
  }

  private draw(): void {
    const canvas = this.canvas()?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(0, 0, W, H);

    const images = this.backgrounds();
    if (images.length === 0) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#1c2340');
      g.addColorStop(1, '#3a1830');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else {
      this.tiles(images.length).forEach((t, i) => this.drawCover(ctx, images[i], t.x, t.y, t.w, t.h));
    }

    this.drawShade(ctx);
    if (this.liveBadge()) this.drawBadge(ctx);
    this.drawText(ctx);
  }

  private tiles(count: number): { x: number; y: number; w: number; h: number }[] {
    const g = 6;
    const hw = (W - g) / 2;
    const hh = (H - g) / 2;
    switch (count) {
      case 2: return [{ x: 0, y: 0, w: hw, h: H }, { x: hw + g, y: 0, w: hw, h: H }];
      case 3: return [
        { x: 0, y: 0, w: W * 0.6 - g / 2, h: H },
        { x: W * 0.6 + g / 2, y: 0, w: W * 0.4 - g / 2, h: hh },
        { x: W * 0.6 + g / 2, y: hh + g, w: W * 0.4 - g / 2, h: hh },
      ];
      case 4: return [
        { x: 0, y: 0, w: hw, h: hh }, { x: hw + g, y: 0, w: hw, h: hh },
        { x: 0, y: hh + g, w: hw, h: hh }, { x: hw + g, y: hh + g, w: hw, h: hh },
      ];
      default: return [{ x: 0, y: 0, w: W, h: H }];
    }
  }

  /** Fills the box like CSS `object-fit: cover`. */
  private drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, x: number, y: number, w: number, h: number): void {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }

  private drawShade(ctx: CanvasRenderingContext2D): void {
    const strength = this.shade();
    if (strength <= 0 || !this.headline().trim() && !this.subline().trim()) return;
    const pos = this.textPosition();
    let g: CanvasGradient;
    if (pos === 'center') {
      g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.65);
      g.addColorStop(0, `rgba(0,0,0,${strength * 0.85})`);
      g.addColorStop(1, `rgba(0,0,0,${strength * 0.25})`);
    } else {
      const [y0, y1] = pos === 'bottom' ? [H, H * 0.25] : [0, H * 0.75];
      g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  private drawBadge(ctx: CanvasRenderingContext2D): void {
    const x = 36, y = this.textPosition() === 'top' ? H - 36 - 64 : 36, h = 64;
    ctx.font = '900 38px "Segoe UI", Inter, system-ui, sans-serif';
    const w = ctx.measureText('LIVE').width + 84;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#e8112d';
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + 32, y + h / 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', x + 54, y + h / 2 + 2);
  }

  private drawText(ctx: CanvasRenderingContext2D): void {
    const headline = this.headline().trim();
    const subline = this.subline().trim();
    if (!headline && !subline) return;

    const margin = 64;
    const maxWidth = W - margin * 2;
    const family = '"Segoe UI", Inter, "Noto Sans Devanagari", system-ui, sans-serif';

    // The largest size at which the headline fits in three lines.
    let size = 110;
    let lines: string[] = [];
    for (; size >= 44; size -= 6) {
      ctx.font = `900 ${size}px ${family}`;
      lines = this.wrap(ctx, headline, maxWidth);
      if (lines.length <= 3) break;
    }
    lines = lines.slice(0, 3);
    const lineH = size * 1.08;
    const subSize = Math.round(Math.max(30, size * 0.42));
    const subH = subline ? subSize * 1.5 : 0;
    const blockH = lines.length * lineH + subH;

    const pos = this.textPosition();
    // With the text at the top, the LIVE badge moves to the bottom corner.
    const top = pos === 'bottom' ? H - margin - blockH : pos === 'top' ? margin : (H - blockH) / 2;
    const align: CanvasTextAlign = pos === 'center' ? 'center' : 'left';
    const x = align === 'center' ? W / 2 : margin;

    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';

    lines.forEach((line, i) => {
      const y = top + i * lineH;
      ctx.font = `900 ${size}px ${family}`;
      const look = this.look();
      if (look === 'bold') {
        ctx.lineWidth = Math.max(6, size * 0.1);
        ctx.strokeStyle = '#000';
        ctx.strokeText(line, x, y);
        ctx.fillStyle = i === lines.length - 1 && lines.length > 1 ? this.accent() : '#fff';
        ctx.fillText(line, x, y);
      } else if (look === 'glow') {
        ctx.save();
        ctx.shadowColor = this.accent();
        ctx.shadowBlur = size * 0.45;
        ctx.fillStyle = '#fff';
        ctx.fillText(line, x, y);
        ctx.restore();
        ctx.fillStyle = '#fff';
        ctx.fillText(line, x, y);
      } else {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.6)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = '#fff';
        ctx.fillText(line, x, y);
        ctx.restore();
      }
    });

    if (subline) {
      const y = top + lines.length * lineH + subSize * 0.35;
      ctx.font = `800 ${subSize}px ${family}`;
      const text = this.wrap(ctx, subline, maxWidth)[0] ?? '';
      const tw = Math.min(maxWidth, ctx.measureText(text).width);
      const padX = 18;
      const bx = align === 'center' ? W / 2 - tw / 2 - padX : x - padX / 2;
      ctx.fillStyle = this.accent();
      this.roundRect(ctx, bx, y - 6, tw + padX * 2 - (align === 'center' ? 0 : padX / 2), subSize + 14, 10);
      ctx.fill();
      ctx.fillStyle = this.readableOn(this.accent());
      ctx.fillText(text, align === 'center' ? W / 2 : x + padX / 2, y + 2);
    }
  }

  private wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Black or white text, whichever reads better on the accent. */
  private readableOn(hex: string): string {
    const v = parseInt(hex.slice(1), 16);
    const l = 0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255);
    return l > 150 ? '#000' : '#fff';
  }

  // ------------------------------------------------------------------ cleanup

  private releaseCandidates(): void {
    for (const c of this.candidates()) {
      URL.revokeObjectURL(c.url);
      c.bitmap.close();
    }
    this.candidates.set([]);
  }

  private releaseAll(): void {
    this.releaseCandidates();
    const up = this.upload();
    if (up) { URL.revokeObjectURL(up.url); up.bitmap.close(); }
  }
}
