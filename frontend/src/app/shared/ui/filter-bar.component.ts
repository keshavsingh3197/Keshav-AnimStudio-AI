import { Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

export type UiFilterChipTone = 'neutral' | 'ok' | 'warn' | 'err' | 'brand';

export interface UiFilterChip {
  readonly id: string;
  readonly label: string;
  readonly count?: number | null;
  readonly tone?: UiFilterChipTone;
  readonly icon?: string;
  readonly title?: string;
}

export interface UiSortOption {
  readonly value: string;
  readonly label: string;
}

let nextFilterId = 0;

/**
 * Standardized Obsidian Studio 2.0 search, filter-chip, sort & bookmark toolbar:
 * - Search input with optional `/` keyboard shortcut focus, hint badge & clear button
 * - Optional filter chips with live counts and semantic tones (`ok`, `warn`, `err`, `brand`)
 * - Optional sort `<select>` with optional asc/desc toggle
 * - Optional "Marked / Starred only" quick filter pill
 * - Content projection slot `[filterExtra]` for page-specific selects or view toggles
 * - Result counter, active-filter summary pills & 1-click "Clear filters" action
 */
@Component({
  selector: 'app-filter-bar',
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
  template: `
    <section
      class="ui-fb"
      [class.studio-sticky-bar]="sticky()"
      role="search"
      [attr.aria-label]="searchLabelText()">
      <div class="ui-fb-top">
        @if (showSearch()) {
          <div class="ui-fb-search-wrap" [class.has-value]="query().length > 0">
            <svg
              class="ui-fb-search-ico"
              viewBox="0 0 24 24"
              width="15"
              height="15"
              stroke="currentColor"
              stroke-width="2.1"
              fill="none"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              #searchInput
              type="search"
              class="ui-fb-search"
              [value]="query()"
              [placeholder]="placeholder() || locale.t('studio.filter.searchPh')"
              [attr.aria-label]="searchLabelText()"
              (focus)="searchFocused.set(true)"
              (blur)="searchFocused.set(false)"
              (input)="onQueryInput($event)"
              (keydown.escape)="onSearchEscape($event)" />
            @if (query().length > 0) {
              <button
                type="button"
                class="ui-fb-clear-input"
                [attr.aria-label]="locale.t('studio.logs.clearSearch')"
                [title]="locale.t('studio.logs.clearSearch')"
                (click)="clearQuery()">&#10005;</button>
            } @else if (enableSlashShortcut() && !searchFocused()) {
              <kbd class="ui-fb-kbd" aria-hidden="true">/</kbd>
            }
          </div>
        }

        <div class="ui-fb-controls">
          @if (showMarkedToggle()) {
            <button
              type="button"
              class="ui-fb-mark-toggle"
              [class.active]="markedOnly()"
              [attr.aria-pressed]="markedOnly()"
              [title]="markedOnly() ? locale.t('studio.filter.showingMarked') : locale.t('studio.filter.showMarked')"
              (click)="markedOnlyChange.emit(!markedOnly())">
              <span class="ui-fb-star" aria-hidden="true">{{ markedOnly() ? '★' : '☆' }}</span>
              <span>{{ markedLabelText() }}</span>
              @if (markedCount() > 0) {
                <span class="ui-fb-count">{{ markedCount() }}</span>
              }
            </button>
          }

          @if (sortOptions().length > 0) {
            <div class="ui-fb-sort">
              <label class="sr-only" [attr.for]="sortSelectId">{{ locale.t('studio.filter.sortOrder') }}</label>
              <select
                [id]="sortSelectId"
                class="ui-fb-select"
                [value]="sort()"
                [attr.aria-label]="locale.t('studio.filter.sortBy')"
                (change)="onSortSelect($event)">
                @for (opt of sortOptions(); track opt.value) {
                  <option [value]="opt.value" [selected]="opt.value === sort()">{{ opt.label }}</option>
                }
              </select>
              @if (showSortDir()) {
                <button
                  type="button"
                  class="ui-fb-dir-btn"
                  [attr.aria-label]="sortDir() === 'asc' ? locale.t('studio.filter.ascAria') : locale.t('studio.filter.descAria')"
                  [title]="sortDir() === 'asc' ? locale.t('studio.filter.ascTitle') : locale.t('studio.filter.descTitle')"
                  (click)="sortDirChange.emit(sortDir() === 'asc' ? 'desc' : 'asc')">
                  {{ sortDir() === 'asc' ? '↑' : '↓' }}
                </button>
              }
            </div>
          }

          <div class="ui-fb-extra">
            <ng-content select="[filterExtra]" />
          </div>
        </div>
      </div>

      @if (chips().length > 0) {
        <div class="ui-fb-chips" role="tablist" [attr.aria-label]="locale.t('studio.filter.categories')">
          @for (chip of chips(); track chip.id) {
            <button
              type="button"
              role="tab"
              class="ui-fb-chip"
              [class.active]="activeChip() === chip.id"
              [attr.data-tone]="chip.tone ?? 'neutral'"
              [attr.aria-selected]="activeChip() === chip.id"
              [title]="chip.title || chip.label"
              (click)="chipChange.emit(chip.id)">
              @if (chip.icon) {
                <span class="ui-fb-chip-ico" aria-hidden="true">{{ chip.icon }}</span>
              }
              <span>{{ chip.label }}</span>
              @if (chip.count != null) {
                <span class="ui-fb-count">{{ chip.count }}</span>
              }
            </button>
          }
        </div>
      }

      @if (showSummaryRow()) {
        <div class="ui-fb-summary">
          @if (countSummary(); as summary) {
            <span class="ui-fb-result-count">{{ summary }}</span>
          }

          @if (isFiltered()) {
            <div class="ui-fb-active-tags" [attr.aria-label]="locale.t('studio.projects.activeFilters')">
              @if (trimmedQuery()) {
                <span class="ui-fb-tag">
                  <span>{{ locale.t('studio.projects.chipSearch', '', { q: trimmedQuery() }) }}</span>
                  <button type="button" class="ui-fb-tag-x" [attr.aria-label]="locale.t('studio.filter.clearQuery')" (click)="clearQuery()">&#10005;</button>
                </span>
              }
              @if (activeNonDefaultChip(); as chip) {
                <span class="ui-fb-tag">
                  <span>{{ chip.label }}</span>
                  <button
                    type="button"
                    class="ui-fb-tag-x"
                    [attr.aria-label]="locale.t('studio.filter.clearChip', '', { label: chip.label })"
                    (click)="chipChange.emit(defaultChipId())">&#10005;</button>
                </span>
              }
              @if (markedOnly()) {
                <span class="ui-fb-tag">
                  <span>★ {{ markedLabelText() }}</span>
                  <button type="button" class="ui-fb-tag-x" [attr.aria-label]="locale.t('studio.filter.showUnmarked')" (click)="markedOnlyChange.emit(false)">&#10005;</button>
                </span>
              }
              @for (tag of activeFilterTags(); track tag) {
                <span class="ui-fb-tag">{{ tag }}</span>
              }
            </div>

            <button type="button" class="ui-fb-reset" (click)="onClearAll()">
              {{ locale.t('studio.empty.clearFilters') }}
            </button>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    :host {
      display: block;
      margin-bottom: 1rem;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .ui-fb {
      display: flex;
      flex-direction: column;
      gap: 0.62rem;
      padding: 0.72rem 0.85rem;
      background: color-mix(in srgb, var(--surface-2) 68%, var(--surface));
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--inner-highlight);
    }

    .ui-fb-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.55rem;
    }

    .ui-fb-search-wrap {
      position: relative;
      flex: 1 1 220px;
      min-width: min(100%, 200px);
      display: flex;
      align-items: center;
    }

    .ui-fb-search-ico {
      position: absolute;
      left: 0.72rem;
      color: var(--muted);
      pointer-events: none;
    }

    .ui-fb-search {
      width: 100%;
      padding: 0.44rem 2.1rem 0.44rem 2.15rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      color: var(--text);
      font-size: 0.85rem;
      box-shadow: none;
    }

    .ui-fb-search:hover {
      border-color: var(--border-bright);
    }

    .ui-fb-search:focus {
      border-color: var(--brand);
      background: var(--surface);
      box-shadow: 0 0 0 3px var(--brand-subtle);
    }

    .ui-fb-kbd {
      position: absolute;
      right: 0.55rem;
      padding: 0.05rem 0.36rem;
      border-radius: 5px;
      border: 1px solid var(--border-bright);
      background: var(--surface-2);
      color: var(--muted);
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
      line-height: 1.35;
      pointer-events: none;
    }

    .ui-fb-clear-input {
      position: absolute;
      right: 0.35rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.5rem;
      height: 1.5rem;
      padding: 0;
      border-radius: 5px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      font-size: 0.76rem;
      box-shadow: none;
      cursor: pointer;
    }

    .ui-fb-clear-input:hover {
      background: var(--ov-2);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-fb-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
    }

    .ui-fb-extra {
      display: contents;
    }

    .ui-fb-mark-toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.34rem;
      padding: 0.4rem 0.68rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 650;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .ui-fb-mark-toggle:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-fb-mark-toggle.active {
      background: var(--warn-dim);
      border-color: color-mix(in srgb, var(--warn) 52%, transparent);
      color: var(--warn);
    }

    .ui-fb-star {
      font-size: 0.92rem;
      line-height: 1;
    }

    .ui-fb-sort {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }

    .ui-fb-select {
      width: auto;
      min-width: 9rem;
      padding: 0.4rem 0.65rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.8rem;
      font-weight: 600;
      box-shadow: none;
    }

    .ui-fb-dir-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2rem;
      height: 2rem;
      padding: 0;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font-size: 0.86rem;
      font-weight: 800;
      box-shadow: none;
      cursor: pointer;
    }

    .ui-fb-dir-btn:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-fb-chips {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
    }

    .ui-fb-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.34rem;
      padding: 0.3rem 0.66rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font: inherit;
      font-size: 0.78rem;
      font-weight: 650;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .ui-fb-chip:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-fb-chip.active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 52%, transparent);
      color: var(--brand-bright);
    }

    .ui-fb-chip[data-tone='ok'].active {
      background: var(--ok-dim);
      border-color: color-mix(in srgb, var(--ok) 48%, transparent);
      color: var(--ok);
    }

    .ui-fb-chip[data-tone='warn'].active {
      background: var(--warn-dim);
      border-color: color-mix(in srgb, var(--warn) 48%, transparent);
      color: var(--warn);
    }

    .ui-fb-chip[data-tone='err'].active {
      background: var(--err-dim);
      border-color: color-mix(in srgb, var(--err) 48%, transparent);
      color: var(--err);
    }

    .ui-fb-chip[data-tone='brand'].active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 54%, transparent);
      color: var(--brand-bright);
    }

    .ui-fb-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.25rem;
      padding: 0.04rem 0.34rem;
      border-radius: 999px;
      background: var(--ov-2);
      color: inherit;
      font-size: 0.69rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      opacity: 0.9;
    }

    .ui-fb-summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem 0.65rem;
      padding-top: 0.5rem;
      border-top: 1px solid var(--border-subtle);
      font-size: 0.77rem;
      color: var(--muted);
    }

    .ui-fb-result-count {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .ui-fb-active-tags {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.32rem;
    }

    .ui-fb-tag {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      padding: 0.12rem 0.48rem;
      border-radius: 999px;
      background: var(--brand-subtle);
      border: 1px solid color-mix(in srgb, var(--brand) 34%, transparent);
      color: var(--brand-bright);
      font-size: 0.72rem;
      font-weight: 650;
    }

    .ui-fb-tag-x {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1rem;
      height: 1rem;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: inherit;
      font-size: 0.66rem;
      box-shadow: none;
      cursor: pointer;
      opacity: 0.8;
    }

    .ui-fb-tag-x:hover {
      opacity: 1;
      background: var(--ov-2);
      transform: none;
      box-shadow: none;
    }

    .ui-fb-reset {
      margin-left: auto;
      padding: 0.18rem 0.55rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-dim);
      font: inherit;
      font-size: 0.74rem;
      font-weight: 650;
      box-shadow: none;
      cursor: pointer;
    }

    .ui-fb-reset:hover {
      background: var(--ov-2);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }
  `],
})
export class UiFilterBarComponent {
  readonly query = input<string>('');
  /** Empty inputs below fall back to translated defaults ("Search…", "Marked", "items"…). */
  readonly placeholder = input<string>('');
  readonly searchLabel = input<string>('');
  readonly showSearch = input<boolean>(true);
  readonly enableSlashShortcut = input<boolean>(true);

  readonly chips = input<readonly UiFilterChip[]>([]);
  readonly activeChip = input<string>('all');

  readonly sortOptions = input<readonly UiSortOption[]>([]);
  readonly sort = input<string>('');
  readonly sortDir = input<'asc' | 'desc'>('desc');
  readonly showSortDir = input<boolean>(false);

  readonly showMarkedToggle = input<boolean>(false);
  readonly markedOnly = input<boolean>(false);
  readonly markedCount = input<number>(0);
  readonly markedLabel = input<string>('');

  readonly shownCount = input<number | null>(null);
  readonly totalCount = input<number | null>(null);
  readonly itemLabel = input<string>('');
  readonly hasActiveFilters = input<boolean | null>(null);
  readonly activeFilterTags = input<readonly string[]>([]);
  readonly sticky = input<boolean>(false);

  readonly queryChange = output<string>();
  readonly chipChange = output<string>();
  readonly sortChange = output<string>();
  readonly sortDirChange = output<'asc' | 'desc'>();
  readonly markedOnlyChange = output<boolean>();
  readonly clearFilters = output<void>();

  protected readonly locale = inject(LocaleService);
  protected readonly searchLabelText = computed(() => this.searchLabel() || this.locale.t('studio.filter.searchLabel'));
  protected readonly markedLabelText = computed(() => this.markedLabel() || this.locale.t('studio.filter.marked'));

  protected readonly sortSelectId = `ui-fb-sort-${++nextFilterId}`;
  protected readonly searchFocused = signal(false);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly trimmedQuery = computed(() => this.query().trim());

  readonly defaultChipId = computed(() => {
    const list = this.chips();
    if (list.length === 0) return 'all';
    const allChip = list.find((c) => c.id === 'all');
    return allChip ? allChip.id : list[0].id;
  });

  readonly activeNonDefaultChip = computed<UiFilterChip | null>(() => {
    const list = this.chips();
    if (list.length === 0) return null;
    const active = this.activeChip();
    if (!active || active === this.defaultChipId()) return null;
    return list.find((c) => c.id === active) ?? null;
  });

  readonly isFiltered = computed(() => {
    const explicit = this.hasActiveFilters();
    const auto =
      this.trimmedQuery().length > 0 ||
      this.activeNonDefaultChip() !== null ||
      this.markedOnly() ||
      this.activeFilterTags().length > 0;
    return explicit === null ? auto : explicit || auto;
  });

  readonly countSummary = computed<string | null>(() => {
    const shown = this.shownCount();
    const total = this.totalCount();
    const label = this.itemLabel() || this.locale.t('studio.pager.items');
    if (shown !== null && total !== null) {
      if (shown === total && !this.isFiltered()) {
        return `${total} ${label}`;
      }
      return this.locale.t('studio.filter.showingOf', '', { shown, total, label });
    }
    if (shown !== null) return `${shown} ${label}`;
    if (total !== null) return `${total} ${label}`;
    return null;
  });

  readonly showSummaryRow = computed(
    () => this.countSummary() !== null || this.isFiltered(),
  );

  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.enableSlashShortcut() || !this.showSearch()) return;
    if (event.defaultPrevented || event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
      return;
    }
    const inputEl = this.searchInput()?.nativeElement;
    if (!inputEl || inputEl.offsetParent === null) return;
    event.preventDefault();
    inputEl.focus();
    inputEl.select();
  }

  protected onQueryInput(event: Event): void {
    const val = (event.target as HTMLInputElement | null)?.value ?? '';
    this.queryChange.emit(val);
  }

  protected onSearchEscape(event: Event): void {
    if (this.query().length > 0) {
      event.stopPropagation();
      this.clearQuery();
    } else {
      this.searchInput()?.nativeElement.blur();
    }
  }

  protected clearQuery(): void {
    this.queryChange.emit('');
    this.searchInput()?.nativeElement.focus();
  }

  protected onSortSelect(event: Event): void {
    const val = (event.target as HTMLSelectElement | null)?.value ?? '';
    this.sortChange.emit(val);
  }

  protected onClearAll(): void {
    this.clearFilters.emit();
  }
}
