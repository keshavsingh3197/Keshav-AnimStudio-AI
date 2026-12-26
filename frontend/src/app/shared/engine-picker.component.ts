import { Component, OnInit, computed, effect, inject, input, model, signal, untracked } from '@angular/core';

import { EngineCapabilityInfo, ProceduralRenderEngine } from '../core/services/animate.service';
import { RenderEnginesService, isRenderEngine } from '../core/services/render-engines.service';

import { LocaleService } from '../core/services/locale.service';
/**
 * The one "which engine draws this video?" choice, used by every screen that makes a video. Each engine is a card
 * with a sample frame (the same scene drawn by that engine), whether it is ready on this computer, and what to
 * install when it isn't. The list comes from {@link RenderEnginesService}, so every screen shows the same engines
 * with the same names.
 *
 * Bind the engine with `[(value)]`. A fresh "make a video" box opens on the default engine (Settings → Video
 * engine); picking another card changes this video only. An editor for something already saved (a rule, a queued
 * post) passes `[openOnDefault]="false"` so opening it never changes what was saved.
 */
@Component({
  selector: 'app-engine-picker',
  template: `
    <div class="ep" [class.compact]="compact()" role="radiogroup" [attr.aria-label]="label() || locale.t('studio.engine.label')">
      @for (eng of engines(); track eng.engine) {
        <button type="button" class="ep-card" role="radio"
                [attr.aria-checked]="current() === eng.engine"
                [class.active]="current() === eng.engine"
                [class.unavailable]="!eng.isAvailable && loaded()"
                (click)="pick(eng.engine)">
          <span class="ep-pic">
            @if (hasPicture(eng)) {
              <img [src]="pictureFor(eng)" alt="" loading="lazy" (error)="markMissing(eng.engine)">
            } @else {
              <span class="ep-pic-none">{{ eng.engine === 'Auto' ? locale.t('studio.engine.picksForYou') : locale.t('studio.engine.noPreview') }}</span>
            }
            @if (eng.isRecommended) { <span class="ep-rec">{{ locale.t('studio.engine.recommended') }}</span> }
          </span>
          <span class="ep-head">
            <strong [title]="eng.name">{{ eng.name }}</strong>
            <span class="ep-status" [class.ok]="eng.isAvailable" [class.warn]="!eng.isAvailable && loaded()">
              {{ statusOf(eng) }}
            </span>
          </span>
          @if (!compact()) { <small class="ep-desc">{{ eng.description }}</small> }
        </button>
      }
    </div>
    @if (selected(); as sel) {
      @if (compact()) { <p class="ep-desc ep-desc-below">{{ sel.description }}</p> }
      @if (!sel.isAvailable && loaded()) {
        <div class="ep-setup" role="note">
          <span>{{ sel.unavailableReason || locale.t('studio.engine.notSetUp') }}
            @if (sel.engine !== 'CpuFast') { {{ locale.t('studio.engine.willFail') }} }
          </span>
          @if (sel.setupHint) {
            <code>{{ sel.setupHint }}</code>
            <button type="button" class="ep-copy" (click)="copy(sel.setupHint)">{{ copied() ? locale.t('studio.engine.copied') : locale.t('studio.engine.copyCommand') }}</button>
          }
        </div>
      }
    }
  `,
  styles: [`
    :host { display: grid; gap: .5rem; }
    .ep { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: .55rem; }
    .ep.compact { grid-template-columns: repeat(auto-fill, minmax(156px, 1fr)); }
    .ep-card {
      display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 6px 6px 8px;
      border-radius: var(--radius-sm, 7px); border: 1px solid var(--border); background: var(--surface-2);
      color: var(--text); cursor: pointer; min-width: 0; overflow: hidden; white-space: normal;
    }
    .ep-card:hover { border-color: color-mix(in oklab, var(--brand) 50%, var(--border)); }
    .ep-card:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
    .ep-card.active { border-color: var(--brand); background: var(--brand-subtle); box-shadow: 0 0 0 1px var(--brand); }
    .ep-card.unavailable .ep-pic img { filter: grayscale(.85); opacity: .7; }
    .ep-pic {
      position: relative; display: grid; place-items: center; aspect-ratio: 16 / 9; width: 100%; border-radius: 5px; overflow: hidden;
      background: linear-gradient(135deg, color-mix(in oklab, var(--brand) 22%, var(--surface-2)), var(--surface-2));
    }
    .ep-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ep-pic-none { font-size: .7rem; color: var(--text-dim); padding: 0 6px; text-align: center; }
    .ep-rec {
      position: absolute; top: 4px; left: 4px; font-size: .62rem; font-weight: 700; padding: 1px 6px; border-radius: 999px;
      background: var(--brand); color: #fff;
    }
    .ep-head { display: flex; justify-content: space-between; align-items: center; gap: .35rem; padding: 0 2px; width: 100%; min-width: 0; overflow: hidden; }
    .ep-head strong { font-size: .78rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; flex: 1 1 auto; }
    .ep-status { font-size: .62rem; font-weight: 700; padding: 1px 6px; border-radius: 999px; white-space: nowrap; flex: 0 0 auto; border: 1px solid var(--border); color: var(--text-dim); }
    .ep-status.ok { color: #10b981; border-color: color-mix(in oklab, #10b981 45%, transparent); background: color-mix(in oklab, #10b981 12%, transparent); }
    .ep-status.warn { color: var(--warn); border-color: color-mix(in oklab, var(--warn) 45%, transparent); background: var(--warn-dim); }
    .ep-desc { font-size: .72rem; color: var(--text-dim); line-height: 1.35; padding: 0 2px; margin: 0; }
    .ep-desc-below { padding: 0; }
    .ep-setup {
      display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; padding: 8px 10px;
      border-radius: var(--radius-sm, 7px); background: var(--warn-dim); font-size: .78rem; color: var(--warn);
    }
    .ep-setup code { font-size: .74rem; background: rgba(0, 0, 0, .28); padding: 2px 6px; border-radius: 4px; color: var(--text); overflow-wrap: anywhere; }
    .ep-copy {
      font-size: .72rem; padding: 3px 8px; border-radius: 5px; border: 1px solid var(--border);
      background: var(--surface-2); color: var(--text); cursor: pointer;
    }
  `],
})
export class EnginePickerComponent implements OnInit {
  protected readonly locale = inject(LocaleService);
  private readonly svc = inject(RenderEnginesService);

  /** The chosen engine. Null or an unknown value is shown as Auto. */
  readonly value = model<string | null | undefined>(null);
  /** Smaller cards with the description under the row, for editors with little room. */
  readonly compact = input(false);
  /** Open on the default engine. Off for editors of saved settings, and for the settings page itself. */
  readonly openOnDefault = input(true);
  /** Accessible name of the picker; empty means the translated "Video engine". */
  readonly label = input('');

  readonly engines = this.svc.engines;
  readonly loaded = this.svc.loaded;
  readonly missingPictures = signal<ReadonlySet<string>>(new Set());
  readonly copied = signal(false);
  /** The engine shown as chosen: the bound value, or Auto when it is empty or unknown. */
  readonly current = computed<ProceduralRenderEngine>(() => {
    const v = this.value();
    return isRenderEngine(v) ? v : 'Auto';
  });
  readonly selected = computed<EngineCapabilityInfo | undefined>(() => this.svc.find(this.current()));
  /** Set once the box has its engine: the default arrived, or a card was picked first. */
  private settled = false;

  constructor() {
    // The default comes with the server's engine list, so a fresh box takes it when the list arrives, unless a card
    // was already picked. A saved setting's editor never changes what was saved.
    effect(() => {
      if (!this.svc.loaded()) return;
      const engine = this.svc.defaultEngine();
      untracked(() => {
        if (this.settled || !this.openOnDefault()) return;
        this.settled = true;
        if (this.value() !== engine) this.value.set(engine);
      });
    });
  }

  ngOnInit(): void {
    this.svc.load();
  }

  pick(engine: ProceduralRenderEngine): void {
    this.settled = true;
    this.value.set(engine);
    this.copied.set(false);
  }

  private static readonly KNOWN_PREVIEW_IDS = new Set(['CpuFast', 'Godot3D', 'WebGl3D']);

  hasPicture(eng: EngineCapabilityInfo): boolean {
    return EnginePickerComponent.KNOWN_PREVIEW_IDS.has(eng.id) && !this.missingPictures().has(eng.engine);
  }

  pictureFor(eng: EngineCapabilityInfo): string {
    return `engine-previews/${eng.id}.jpg`;
  }

  markMissing(engine: string): void {
    this.missingPictures.update((s) => new Set([...s, engine]));
  }

  statusOf(eng: EngineCapabilityInfo): string {
    if (eng.isAvailable) return this.locale.t('studio.engine.ready');
    return this.loaded() ? this.locale.t('studio.engine.needsSetup') : this.locale.t('studio.engine.checking');
  }

  copy(text: string): void {
    const done = () => this.copied.set(true);
    try {
      navigator.clipboard?.writeText(text).then(done, () => this.copied.set(false));
    } catch {
      this.copied.set(false);
    }
  }
}
