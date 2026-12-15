import { Component, inject, input, output } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

/**
 * Polished Obsidian Studio 2.0 empty state & zero-matches component.
 * Supports primary action, automatic "Clear filters" button when `[filtered]="true"`,
 * compact inline mode, and projected custom action buttons via default `<ng-content />`.
 */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="ui-empty" [class.is-compact]="compact()" role="status">
      @if (icon()) {
        <div class="ui-empty-ico" aria-hidden="true">{{ icon() }}</div>
      }
      <h3 class="ui-empty-title">{{ title() }}</h3>
      @if (description()) {
        <p class="ui-empty-desc">{{ description() }}</p>
      }
      <div class="ui-empty-actions">
        @if (filtered()) {
          <button type="button" class="ui-btn" (click)="resetFilters.emit()">
            {{ resetLabel() || locale.t('studio.empty.clearFilters') }}
          </button>
        }
        @if (actionLabel()) {
          <button type="button" class="ui-btn ui-btn-primary" (click)="action.emit()">
            {{ actionLabel() }}
          </button>
        }
        <ng-content />
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ui-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2.35rem 1.5rem;
      border-radius: var(--radius-lg);
      border: 1px dashed var(--border-bright);
      background:
        radial-gradient(28rem 11rem at 50% 0%, color-mix(in srgb, var(--brand) 8%, transparent), transparent 72%),
        color-mix(in srgb, var(--surface-2) 55%, var(--surface));
    }

    .ui-empty.is-compact {
      padding: 1.35rem 1.1rem;
      border-radius: var(--radius);
    }

    .ui-empty-ico {
      display: grid;
      place-items: center;
      width: 2.85rem;
      height: 2.85rem;
      margin-bottom: 0.75rem;
      border-radius: 12px;
      border: 1px solid var(--border-bright);
      background: var(--surface);
      font-size: 1.3rem;
      line-height: 1;
      box-shadow: var(--shadow-sm), var(--inner-highlight);
    }

    .is-compact .ui-empty-ico {
      width: 2.25rem;
      height: 2.25rem;
      margin-bottom: 0.5rem;
      font-size: 1.05rem;
      border-radius: 9px;
    }

    .ui-empty-title {
      margin: 0;
      font-size: 1rem;
      font-weight: 750;
      color: var(--text);
    }

    .is-compact .ui-empty-title {
      font-size: 0.92rem;
    }

    .ui-empty-desc {
      margin: 0.35rem 0 0;
      max-width: 34rem;
      font-size: 0.85rem;
      line-height: 1.5;
      color: var(--muted);
    }

    .is-compact .ui-empty-desc {
      font-size: 0.8rem;
    }

    .ui-empty-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .is-compact .ui-empty-actions {
      margin-top: 0.7rem;
    }

    .ui-empty-actions:empty {
      display: none;
    }
  `],
})
export class UiEmptyStateComponent {
  readonly icon = input<string>('✦');
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly filtered = input<boolean>(false);
  readonly actionLabel = input<string>('');
  /** Empty means the translated "Clear filters". */
  readonly resetLabel = input<string>('');
  protected readonly locale = inject(LocaleService);
  readonly compact = input<boolean>(false);

  readonly action = output<void>();
  readonly resetFilters = output<void>();
}
