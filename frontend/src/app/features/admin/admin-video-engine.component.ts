import { Component, effect, inject, signal, untracked } from '@angular/core';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { ProceduralRenderEngine } from '../../core/services/animate.service';
import { RenderEnginesService, isRenderEngine } from '../../core/services/render-engines.service';
import { EnginePickerComponent } from '../../shared/engine-picker.component';
import { injectAdminT, tr } from './admin-i18n';

/**
 * The one place to choose the default video engine. Every new "make a video" box (Animate, the Automation wizard,
 * Comedy) opens on it; picking another card in a box changes that video only, and saved posts and rules keep the
 * engine they were saved with.
 */
@Component({
  selector: 'app-admin-video-engine',
  imports: [EnginePickerComponent],
  template: `
    <div class="page-head" style="margin-top: 0">
      <div class="ad-title">
        <div>
          <h2>{{ tr('studio.admin.video-engine.video-engine') }}</h2>
          <p class="muted">
            {{ tr('studio.admin.video-engine.the-engine-every-new-video-starts') }}
          </p>
        </div>
      </div>
    </div>

    <app-engine-picker [openOnDefault]="false" [label]="tr('studio.admin.video-engine.default-video-engine')"
                       [value]="chosen()" (valueChange)="save($event)" />

    <p class="ve-status" role="status" aria-live="polite">
      @if (saving()) {
        {{ tr('studio.admin.video-engine.saving') }}
      } @else if (error(); as e) {
        <span class="ve-error">{{ e }}</span>
      } @else if (savedName(); as name) {
        {{ tr('studio.admin.video-engine.saved-new-videos-now-start-with', [name]) }}
      }
    </p>
  `,
  styleUrls: ['./admin-ui.css'],
  styles: [`
    :host { display: grid; gap: .75rem; }
    .ve-status { min-height: 1.4em; margin: 0; color: var(--text-dim); }
    .ve-error { color: var(--danger, #ef4444); }
  `],
})
export class AdminVideoEngineComponent {
  /** UI-language lookup for the template (studio.admin.* keys). */
  readonly tr = injectAdminT();
  private readonly engines = inject(RenderEnginesService);

  /** The saved default, shown checked; follows the server list until the admin picks one. */
  readonly chosen = signal<ProceduralRenderEngine | null>(null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly savedName = signal<string | null>(null);

  constructor() {
    this.engines.load();
    effect(() => {
      const engine = this.engines.defaultEngine();
      if (this.engines.loaded()) untracked(() => this.saving() || this.chosen.set(engine));
    });
  }

  async save(engine: string | null | undefined): Promise<void> {
    if (!isRenderEngine(engine) || engine === this.engines.defaultEngine()) return;
    const previous = this.chosen();
    this.chosen.set(engine);
    this.saving.set(true);
    this.error.set(null);
    this.savedName.set(null);
    try {
      await this.engines.setDefault(engine);
      this.savedName.set(this.engines.find(engine)?.name ?? engine);
    } catch (err) {
      this.chosen.set(previous);
      this.error.set(err instanceof ApiFailure ? err.message : tr('studio.admin.video-engine.the-default-engine-could-not-be'));
    } finally {
      this.saving.set(false);
    }
  }
}
