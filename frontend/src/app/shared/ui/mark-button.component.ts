import { Component, computed, inject, input, output } from '@angular/core';

import {
  UI_ITEM_MARK_META,
  UiItemMark,
  UiMarksService,
} from '../../core/services/ui-marks.service';
import { LocaleService } from '../../core/services/locale.service';

/**
 * Compact, tactile bookmark/star + optional workflow status marker button.
 *
 * - Default mode: wires directly to `UiMarksService` via `[scope]` and `[itemId]`.
 * - Controlled mode: pass `[starred]="boolean"` for backend-backed favorites and handle `(toggle)`.
 * - Set `[showStatus]="true"` to also show a clickable workflow status pill
 *   (`Ready → Review → Priority → Done → none`).
 */
@Component({
  selector: 'app-mark-button',
  template: `
    <span class="ui-mb" [attr.data-size]="size()">
      <button
        type="button"
        class="ui-mb-star"
        [class.is-starred]="isStarred()"
        [attr.aria-pressed]="isStarred()"
        [attr.aria-label]="starAriaLabel()"
        [title]="starTooltip()"
        (click)="onStarClick($event)">
        <span class="ui-mb-glyph" aria-hidden="true">{{ isStarred() ? '★' : '☆' }}</span>
      </button>

      @if (showStatus() && scope() && itemId()) {
        <button
          type="button"
          class="ui-mb-status"
          [class.is-set]="currentMarkMeta() !== null"
          [attr.data-tone]="currentMarkMeta()?.tone ?? 'neutral'"
          [attr.aria-label]="statusTooltip()"
          [title]="statusTooltip()"
          (click)="onStatusClick($event)">
          @if (currentMarkMeta(); as meta) {
            <span class="ui-mb-status-ico" aria-hidden="true">{{ meta.icon }}</span>
            <span>{{ locale.t('studio.mark.' + meta.id, meta.label) }}</span>
          } @else {
            <span class="ui-mb-status-ico" aria-hidden="true">⚑</span>
            <span class="ui-mb-status-add">{{ locale.t('studio.mark.add') }}</span>
          }
        </button>
      }
    </span>
  `,
  styles: [`
    :host {
      display: inline-flex;
      vertical-align: middle;
    }

    .ui-mb {
      display: inline-flex;
      align-items: center;
      gap: 0.26rem;
    }

    .ui-mb-star {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.75rem;
      height: 1.75rem;
      padding: 0;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--muted);
      font: inherit;
      font-size: 0.9rem;
      line-height: 1;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
    }

    .ui-mb[data-size='md'] .ui-mb-star {
      width: 2.05rem;
      height: 2.05rem;
      font-size: 1rem;
      border-radius: 8px;
    }

    .ui-mb-star:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--warn);
      box-shadow: none;
      transform: scale(1.04);
    }

    .ui-mb-star.is-starred {
      background: var(--warn-dim);
      border-color: color-mix(in srgb, var(--warn) 50%, transparent);
      color: var(--warn);
    }

    .ui-mb-glyph {
      display: block;
      line-height: 1;
    }

    .ui-mb-status {
      display: inline-flex;
      align-items: center;
      gap: 0.24rem;
      height: 1.75rem;
      padding: 0 0.48rem;
      border-radius: 999px;
      border: 1px dashed var(--border-bright);
      background: var(--surface-2);
      color: var(--muted);
      font: inherit;
      font-size: 0.7rem;
      font-weight: 750;
      letter-spacing: 0.015em;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .ui-mb[data-size='md'] .ui-mb-status {
      height: 2.05rem;
      padding: 0 0.62rem;
      font-size: 0.75rem;
    }

    .ui-mb-status:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-mb-status.is-set {
      border-style: solid;
    }

    .ui-mb-status[data-tone='ok'] {
      background: var(--ok-dim);
      border-color: color-mix(in srgb, var(--ok) 48%, transparent);
      color: var(--ok);
    }

    .ui-mb-status[data-tone='warn'] {
      background: var(--warn-dim);
      border-color: color-mix(in srgb, var(--warn) 48%, transparent);
      color: var(--warn);
    }

    .ui-mb-status[data-tone='err'] {
      background: var(--err-dim);
      border-color: color-mix(in srgb, var(--err) 48%, transparent);
      color: var(--err);
    }

    .ui-mb-status[data-tone='brand'] {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 48%, transparent);
      color: var(--brand-bright);
    }

    .ui-mb-status-ico {
      font-size: 0.72rem;
      line-height: 1;
    }

    .ui-mb-status-add {
      opacity: 0.85;
    }
  `],
})
export class UiMarkButtonComponent {
  private readonly marks = inject(UiMarksService);
  protected readonly locale = inject(LocaleService);

  readonly scope = input<string>('');
  readonly itemId = input<string>('');
  /** Optional controlled starred state for backend-persisted favorites. */
  readonly starred = input<boolean | null>(null);
  readonly showStatus = input<boolean>(false);
  readonly size = input<'sm' | 'md'>('sm');
  readonly stopPropagation = input<boolean>(true);
  readonly ariaLabel = input<string>('');

  readonly starChange = output<boolean>();
  readonly markChange = output<UiItemMark | null>();

  readonly isStarred = computed(() => {
    const controlled = this.starred();
    if (controlled !== null) return controlled;
    return this.marks.isStarred(this.scope(), this.itemId());
  });

  readonly currentMark = computed<UiItemMark | null>(() => {
    const s = this.scope();
    const id = this.itemId();
    if (!s || !id) return null;
    return this.marks.getMark(s, id);
  });

  readonly currentMarkMeta = computed(() => {
    const m = this.currentMark();
    return m ? UI_ITEM_MARK_META[m] : null;
  });

  readonly starTooltip = computed(() =>
    this.isStarred() ? this.locale.t('studio.mark.removeBookmark') : this.locale.t('studio.mark.bookmark'),
  );

  readonly starAriaLabel = computed(() => this.ariaLabel() || this.starTooltip());

  readonly statusTooltip = computed(() => {
    const meta = this.currentMarkMeta();
    const t = this.locale;
    return meta
      ? t.t('studio.mark.statusTip', '', {
          label: t.t(`studio.mark.${meta.id}`, meta.label),
          desc: t.t(`studio.mark.${meta.id}.desc`, meta.description),
        })
      : t.t('studio.mark.setStatus');
  });

  protected onStarClick(event: MouseEvent): void {
    if (this.stopPropagation()) event.stopPropagation();
    const controlled = this.starred();
    if (controlled !== null) {
      this.starChange.emit(!controlled);
      return;
    }
    const next = this.marks.toggleStar(this.scope(), this.itemId());
    this.starChange.emit(next);
  }

  protected onStatusClick(event: MouseEvent): void {
    if (this.stopPropagation()) event.stopPropagation();
    const next = this.marks.cycleMark(this.scope(), this.itemId());
    this.markChange.emit(next);
  }
}
