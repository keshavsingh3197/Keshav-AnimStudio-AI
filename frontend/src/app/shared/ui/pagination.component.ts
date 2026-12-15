import { Component, computed, inject, input, output } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

export type UiPageToken =
  | { readonly kind: 'page'; readonly value: number; readonly key: string }
  | { readonly kind: 'ellipsis'; readonly key: string };

let nextPagerId = 0;

/**
 * Reusable Obsidian Studio pagination bar:
 * - Shows "Showing X–Y of Z <itemLabel>"
 * - Optional per-page `<select>` size switcher
 * - Accessible First / Prev / numbered pages with ellipsis / Next / Last buttons
 * - Uses unique string keys (`p-1`, `e-left`, `e-right`) so `@for` tracking never collides
 * - Auto-hides page buttons when `totalPages <= 1`, and hides entirely when `total === 0`
 */
@Component({
  selector: 'app-pagination',
  template: `
    @if (total() > 0) {
      <nav
        class="ui-pager"
        [class.is-compact]="compact()"
        [attr.aria-label]="locale.t('studio.pager.aria', '', { label: label() })">
        <div class="ui-pager-meta">
          <span class="ui-pager-summary">
            {{ locale.t('studio.pager.showing') }} <strong>{{ rangeStart() }}&ndash;{{ rangeEnd() }}</strong> {{ locale.t('studio.pager.of') }} <strong>{{ total() }}</strong> {{ label() }}
          </span>

          @if (showPageSize() && resolvedPageSizeOptions().length > 1) {
            <label class="ui-pager-size" [attr.for]="sizeSelectId">
              <span class="ui-pager-size-lbl">{{ locale.t('studio.pager.perPage') }}</span>
              <select
                [id]="sizeSelectId"
                class="ui-pager-select"
                [value]="safePageSize()"
                (change)="onPageSizeSelect($event)">
                @for (opt of resolvedPageSizeOptions(); track opt) {
                  <option [value]="opt" [selected]="opt === safePageSize()">{{ opt }}</option>
                }
              </select>
            </label>
          }
        </div>

        @if (totalPages() > 1) {
          <div class="ui-pager-controls" role="group" [attr.aria-label]="locale.t('studio.pager.nav')">
            @if (!compact()) {
              <button
                type="button"
                class="ui-pg-btn"
                [disabled]="safePage() <= 1"
                [attr.aria-label]="locale.t('studio.pager.first')"
                [title]="locale.t('studio.pager.first')"
                (click)="goTo(1)">&laquo;</button>
            }

            <button
              type="button"
              class="ui-pg-btn"
              [disabled]="safePage() <= 1"
              [attr.aria-label]="locale.t('studio.pager.prev')"
              [title]="locale.t('studio.pager.prev')"
              (click)="goTo(safePage() - 1)">&lsaquo;</button>

            @for (token of tokens(); track token.key) {
              @if (token.kind === 'ellipsis') {
                <span class="ui-pg-ellipsis" aria-hidden="true">&hellip;</span>
              } @else {
                <button
                  type="button"
                  class="ui-pg-btn ui-pg-num"
                  [class.active]="token.value === safePage()"
                  [attr.aria-current]="token.value === safePage() ? 'page' : null"
                  [attr.aria-label]="locale.t('studio.pager.page', '', { n: token.value })"
                  (click)="goTo(token.value)">{{ token.value }}</button>
              }
            }

            <button
              type="button"
              class="ui-pg-btn"
              [disabled]="safePage() >= totalPages()"
              [attr.aria-label]="locale.t('studio.pager.next')"
              [title]="locale.t('studio.pager.next')"
              (click)="goTo(safePage() + 1)">&rsaquo;</button>

            @if (!compact()) {
              <button
                type="button"
                class="ui-pg-btn"
                [disabled]="safePage() >= totalPages()"
                [attr.aria-label]="locale.t('studio.pager.last')"
                [title]="locale.t('studio.pager.last')"
                (click)="goTo(totalPages())">&raquo;</button>
            }
          </div>
        }
      </nav>
    }
  `,
  styles: [`
    :host {
      display: block;
    }

    .ui-pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1rem;
      margin-top: 1rem;
      padding: 0.65rem 0.9rem;
      background: color-mix(in srgb, var(--surface-2) 72%, var(--surface));
      border: 1px solid var(--border);
      border-radius: var(--radius);
      font-size: 0.82rem;
    }

    .ui-pager.is-compact {
      margin-top: 0.65rem;
      padding: 0.45rem 0.65rem;
      font-size: 0.78rem;
      gap: 0.5rem 0.75rem;
    }

    .ui-pager-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem 1rem;
      color: var(--muted);
    }

    .ui-pager-summary strong {
      color: var(--text);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .ui-pager-size {
      display: inline-flex;
      align-items: center;
      gap: 0.42rem;
      margin: 0;
      font-weight: 600;
      font-size: 0.78rem;
      color: var(--muted);
    }

    .ui-pager-select {
      width: auto;
      min-width: 4rem;
      padding: 0.24rem 0.5rem;
      font-size: 0.78rem;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      box-shadow: none;
    }

    .ui-pager-select:hover {
      border-color: var(--border-bright);
    }

    .ui-pager-controls {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.28rem;
    }

    .ui-pg-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 2rem;
      height: 2rem;
      padding: 0 0.5rem;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .is-compact .ui-pg-btn {
      min-width: 1.75rem;
      height: 1.75rem;
      padding: 0 0.4rem;
      font-size: 0.76rem;
    }

    .ui-pg-btn:hover:not(:disabled) {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-pg-btn.active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 58%, transparent);
      color: var(--brand-bright);
      font-weight: 800;
    }

    .ui-pg-btn:disabled {
      opacity: 0.36;
      cursor: not-allowed;
    }

    .ui-pg-ellipsis {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.5rem;
      height: 2rem;
      color: var(--muted);
      font-weight: 700;
      user-select: none;
    }

    @media (max-width: 600px) {
      .ui-pager {
        justify-content: center;
      }
      .ui-pager-meta {
        justify-content: center;
      }
    }
  `],
})
export class UiPaginationComponent {
  readonly page = input.required<number>();
  readonly pageSize = input<number>(12);
  readonly total = input.required<number>();
  readonly pageSizeOptions = input<readonly number[]>([12, 24, 48, 96]);
  readonly showPageSize = input<boolean>(true);
  /** Plural noun for the counted things; empty means the translated "items". */
  readonly itemLabel = input<string>('');
  protected readonly locale = inject(LocaleService);
  protected readonly label = computed(() => this.itemLabel() || this.locale.t('studio.pager.items'));
  readonly compact = input<boolean>(false);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly sizeSelectId = `ui-pager-size-${++nextPagerId}`;

  readonly safePageSize = computed(() => Math.max(1, Math.floor(this.pageSize() || 12)));

  readonly totalPages = computed(() => {
    const t = Math.max(0, Math.floor(this.total() || 0));
    return Math.max(1, Math.ceil(t / this.safePageSize()));
  });

  readonly safePage = computed(() => {
    const p = Math.floor(this.page() || 1);
    return Math.min(Math.max(1, p), this.totalPages());
  });

  readonly rangeStart = computed(() => {
    if (this.total() <= 0) return 0;
    return (this.safePage() - 1) * this.safePageSize() + 1;
  });

  readonly rangeEnd = computed(() => {
    if (this.total() <= 0) return 0;
    return Math.min(this.total(), this.safePage() * this.safePageSize());
  });

  readonly resolvedPageSizeOptions = computed<readonly number[]>(() => {
    const unique = new Set<number>();
    for (const opt of this.pageSizeOptions()) {
      const n = Math.floor(opt);
      if (n > 0) unique.add(n);
    }
    unique.add(this.safePageSize());
    return Array.from(unique).sort((a, b) => a - b);
  });

  readonly tokens = computed<readonly UiPageToken[]>(() => {
    const total = this.totalPages();
    const current = this.safePage();
    const out: UiPageToken[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        out.push({ kind: 'page', value: i, key: `p-${i}` });
      }
      return out;
    }

    out.push({ kind: 'page', value: 1, key: 'p-1' });

    const windowStart = Math.max(2, Math.min(current - 1, total - 4));
    const windowEnd = Math.min(total - 1, Math.max(current + 1, 5));

    if (windowStart > 2) {
      out.push({ kind: 'ellipsis', key: 'e-left' });
    }

    for (let i = windowStart; i <= windowEnd; i++) {
      out.push({ kind: 'page', value: i, key: `p-${i}` });
    }

    if (windowEnd < total - 1) {
      out.push({ kind: 'ellipsis', key: 'e-right' });
    }

    out.push({ kind: 'page', value: total, key: `p-${total}` });
    return out;
  });

  protected goTo(nextPage: number): void {
    const clamped = Math.min(Math.max(1, nextPage), this.totalPages());
    if (clamped !== this.safePage()) {
      this.pageChange.emit(clamped);
    }
  }

  protected onPageSizeSelect(event: Event): void {
    const raw = Number((event.target as HTMLSelectElement | null)?.value);
    if (!Number.isFinite(raw) || raw <= 0) return;
    const next = Math.floor(raw);
    if (next !== this.safePageSize()) {
      this.pageSizeChange.emit(next);
    }
  }
}
