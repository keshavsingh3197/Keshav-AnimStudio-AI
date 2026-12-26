import { Component, ElementRef, OnDestroy, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { KitService } from '../../core/services/kit.service';
import type { ModelPreview } from './kit-model-preview';
import { StudioTextPipe, ui } from '../clips/i18n/studio-text.pipe';

/**
 * A turntable preview of a 3D Kit item's imported .glb: drag to turn, scroll to zoom, and buttons for its animation
 * clips. The model comes through the signed-in kit API as a blob and the three.js viewer loads only when shown.
 */
@Component({
  selector: 'app-kit-model-preview',
  imports: [StudioTextPipe],
  template: `
    <div class="kmp">
      <canvas #canvas class="kmp-canvas" [attr.aria-label]="'studio.kit.kitModelPreview.n3dPreviewOfTheImportedModel' | st"></canvas>
      @if (state() === 'loading') {
        <p class="kmp-note">{{ 'studio.kit.kitModelPreview.loadingTheModel' | st }}</p>
      } @else if (state() === 'error') {
        <p class="kmp-note kmp-error">{{ 'studio.kit.kitModelPreview.thisModelCouldNotBeShown' | st }}</p>
      }
    </div>
    @if (state() === 'ready') {
      <p class="kmp-meta">
        <small class="muted">{{ 'studio.kit.kitModelPreview.dragToTurnScrollToZoom' | st : (heightLabel()) }}</small>
      </p>
      @if (clips().length > 0) {
        <div class="kmp-clips" role="group" [attr.aria-label]="'studio.kit.kitModelPreview.animationClips' | st">
          <button type="button" class="secondary small" [class.on]="playing() === null" (click)="play(null)">{{ 'studio.kit.kitModelPreview.still' | st }}</button>
          @for (c of clips(); track c) {
            <button type="button" class="secondary small" [class.on]="playing() === c" (click)="play(c)">{{ c }}</button>
          }
        </div>
      } @else {
        <p class="kmp-meta"><small class="muted">{{ 'studio.kit.kitModelPreview.noAnimationClipsGodotMovesIt' | st }}</small></p>
      }
    }
  `,
  styles: `
    .kmp { position: relative; height: 280px; border-radius: var(--radius-sm, 6px); overflow: hidden;
      background: radial-gradient(circle at 50% 35%, #2a3345, #121722); }
    .kmp-canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
    .kmp-note { position: absolute; inset: auto 0 0 0; margin: 0; padding: 0.5rem; text-align: center; color: #c9d1e0; }
    .kmp-error { color: #fca5a5; }
    .kmp-meta { margin: 0.35rem 0 0; }
    .kmp-clips { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.35rem; }
    .kmp-clips .on { outline: 2px solid var(--accent, #f59e0b); }
  `,
})
export class KitModelPreviewComponent implements OnDestroy {
  private readonly kit = inject(KitService);

  /** The kit item whose model to show. */
  readonly itemId = input.required<string>();
  /** Changes when the model is replaced, so the new one is loaded. */
  readonly version = input<string | null>(null);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  readonly clips = signal<string[]>([]);
  readonly playing = signal<string | null>(null);
  readonly heightLabel = signal('');
  private preview: ModelPreview | null = null;
  private loadToken = 0;

  constructor() {
    effect(() => {
      const id = this.itemId();
      this.version();
      const canvas = this.canvas().nativeElement;
      untracked(() => void this.load(id, canvas));
    });
  }

  play(clip: string | null): void {
    this.preview?.play(clip);
    this.playing.set(clip);
  }

  ngOnDestroy(): void {
    this.loadToken++;
    this.preview?.dispose();
    this.preview = null;
  }

  private async load(id: string, canvas: HTMLCanvasElement): Promise<void> {
    const token = ++this.loadToken;
    this.preview?.dispose();
    this.preview = null;
    this.state.set('loading');
    try {
      const [blob, viewer] = await Promise.all([
        firstValueFrom(this.kit.downloadModel(id)),
        import('./kit-model-preview'),
      ]);
      const glb = await blob.arrayBuffer();
      if (token !== this.loadToken) return;
      const preview = await viewer.createModelPreview(canvas, glb);
      if (token !== this.loadToken) {
        preview.dispose();
        return;
      }
      this.preview = preview;
      this.clips.set(preview.clipNames);
      const idle = preview.clipNames.find((c) => /idle|stand|breath/i.test(c)) ?? null;
      this.playing.set(idle);
      this.heightLabel.set(ui('{0} m tall as imported', preview.heightMeters.toFixed(2)));
      this.state.set('ready');
    } catch (err) {
      console.warn('The 3D Kit model preview could not load the model.', err);
      if (token === this.loadToken) this.state.set('error');
    }
  }
}
