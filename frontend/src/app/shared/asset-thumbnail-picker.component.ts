import { Component, OnInit, inject, input, output, signal } from '@angular/core';

import { Asset } from '../core/models/api.models';
import { ApiService } from '../core/services/api.service';

/**
 * Lets the user pick one of a project's image assets to use as the project thumbnail.
 *
 *   @if (open()) {
 *     <app-asset-thumbnail-picker [projectId]="id" (picked)="use($event)" (closed)="open.set(false)" />
 *   }
 */
import { LoadingStateComponent } from './loading-state.component';

import { LocaleService } from '../core/services/locale.service';
@Component({
  selector: 'app-asset-thumbnail-picker',
  standalone: true,
  imports: [LoadingStateComponent],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="atp-backdrop" (click)="closed.emit()">
      <div class="atp-dialog" role="dialog" aria-modal="true" [attr.aria-label]="locale.t('studio.thumbPicker.title')" (click)="$event.stopPropagation()">
        <div class="atp-head">
          <strong>{{ locale.t('studio.thumbPicker.title') }}</strong>
          <button type="button" class="atp-x" (click)="closed.emit()" [attr.aria-label]="locale.t('studio.common.close')">&times;</button>
        </div>
        <div class="atp-body">
          @if (loading()) {
            <app-loading-state mode="cards" [count]="4" [compact]="true" [title]="locale.t('studio.thumbPicker.loading')" />
          } @else if (images().length === 0) {
            <p class="atp-msg">{{ locale.t('studio.thumbPicker.empty') }}</p>
          } @else {
            <div class="atp-grid">
              @for (a of images(); track a.id) {
                <button type="button" class="atp-item" [title]="a.name" (click)="picked.emit(a.id)">
                  <img [src]="api.assetThumbnailUrl(a.id)" [alt]="a.name" loading="lazy" />
                  <span>{{ a.name }}</span>
                </button>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .atp-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.65); z-index: 10000; display: flex; align-items: center; justify-content: center; }
    .atp-dialog { background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 12px; width: min(760px, 92vw); max-height: 80vh; display: flex; flex-direction: column; }
    .atp-head { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border); }
    .atp-x { background: none; border: 0; color: inherit; font-size: 22px; cursor: pointer; }
    .atp-body { padding: 14px; overflow: auto; }
    .atp-msg { opacity: .7; text-align: center; padding: 24px 0; }
    .atp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .atp-item { background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 0; cursor: pointer; color: inherit; overflow: hidden; text-align: left; }
    .atp-item:hover { border-color: #6d7cff; }
    .atp-item img { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; background: #000; }
    .atp-item span { display: block; padding: 5px 8px; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  `],
})
export class AssetThumbnailPickerComponent implements OnInit {
  protected readonly locale = inject(LocaleService);
  readonly api = inject(ApiService);

  readonly projectId = input.required<string>();
  readonly picked = output<string>();
  readonly closed = output<void>();

  readonly loading = signal(true);
  readonly images = signal<Asset[]>([]);

  ngOnInit(): void {
    this.api.listAssets(this.projectId()).subscribe({
      next: (list) => {
        this.images.set(list.filter((a) => a.kind === 'Image'));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}

