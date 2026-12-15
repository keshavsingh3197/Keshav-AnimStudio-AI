import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ActivityItem, ActivityKind, ActivityService } from '../core/services/activity.service';
import { LocaleService } from '../core/services/locale.service';

type ActivityFilter = 'all' | 'active' | 'done' | 'failed';

const PAGE_SIZE = 15;

const KIND_ICON: Record<ActivityKind, string> = {
  export: '🎞️',
  render: '🎬',
  youtube: '▶️',
  upload: '⬆️',
  download: '⬇️',
  drive: '☁️',
};

const FILTER_TABS: ReadonlyArray<{ readonly id: ActivityFilter; readonly labelKey: string }> = [
  { id: 'all', labelKey: 'studio.activity.filter.all' },
  { id: 'active', labelKey: 'studio.activity.filter.active' },
  { id: 'done', labelKey: 'studio.activity.filter.done' },
  { id: 'failed', labelKey: 'studio.activity.filter.failed' },
];

/**
 * The corner panel listing everything in progress, in the manner of a cloud drive's upload
 * box: a header with the counts that folds the list away, search & status filter pills,
 * paginated rows (15 per chunk), and separate "Clear done" vs "Clear all" controls.
 * It shows itself when new work starts and can be opened anytime from the top-bar Activity bell.
 */
@Component({
  selector: 'app-activity-panel',
  imports: [RouterLink],
  template: `
    @if (visible()) {
      <section class="ap" role="region" [attr.aria-label]="locale.t('studio.shell.backgroundActivity')">
        <header class="ap-head">
          <button type="button" class="ap-title" (click)="expanded.set(!expanded())"
                  [attr.aria-expanded]="expanded()">
            @if (activity.running().length > 0) {
              <span class="ap-spinner" aria-hidden="true"></span>
            }
            <span>{{ headline() }}</span>
          </button>
          <button type="button" class="ap-icon" (click)="expanded.set(!expanded())"
                  [attr.aria-label]="expanded() ? locale.t('studio.activity.collapse') : locale.t('studio.activity.expand')"
                  [title]="expanded() ? locale.t('studio.activity.collapse') : locale.t('studio.activity.expand')">
            <span class="ap-chevron" [class.up]="!expanded()">▾</span>
          </button>
          <button type="button" class="ap-icon" (click)="close()"
                  [disabled]="activity.running().length > 0"
                  [title]="activity.running().length > 0 ? locale.t('studio.activity.stillWorking') : locale.t('studio.activity.close')"
                  [attr.aria-label]="locale.t('studio.activity.close')">✕</button>
        </header>

        @if (expanded()) {
          @if (activity.items().length === 0) {
            <div class="ap-empty">
              <span>{{ locale.t('studio.activity.emptyTitle') }}</span>
              <small>{{ locale.t('studio.activity.emptyHint') }}</small>
            </div>
          } @else {
            <div class="ap-tools">
              <div class="ap-search-wrap">
                <input
                  type="search"
                  class="ap-search"
                  [placeholder]="locale.t('studio.activity.searchPlaceholder')"
                  [attr.aria-label]="locale.t('studio.activity.searchAria')"
                  [value]="query()"
                  (input)="onQueryInput($event)" />
                @if (query()) {
                  <button
                    type="button"
                    class="ap-search-clear"
                    [attr.aria-label]="locale.t('studio.activity.clearSearch')"
                    (click)="setQuery('')">✕</button>
                }
              </div>

              <div class="ap-filters" role="tablist" [attr.aria-label]="locale.t('studio.activity.filterByStatus')">
                @for (tab of filterTabs; track tab.id) {
                  <button
                    type="button"
                    role="tab"
                    class="ap-filter-pill"
                    [class.active]="statusFilter() === tab.id"
                    [attr.data-filter]="tab.id"
                    [attr.aria-selected]="statusFilter() === tab.id"
                    (click)="setFilter(tab.id)">
                    <span>{{ locale.t(tab.labelKey) }}</span>
                    <span class="ap-filter-n">{{ filterCounts()[tab.id] }}</span>
                  </button>
                }
              </div>
            </div>

            @if (visibleItems().length === 0) {
              <div class="ap-empty">
                <span>{{ locale.t('studio.activity.noMatch') }}</span>
                <button type="button" class="link ap-reset-btn" (click)="resetFilters()">{{ locale.t('studio.activity.showAll') }}</button>
              </div>
            } @else {
              <ul class="ap-list">
                @for (item of visibleItems(); track item.id) {
                  <li [class]="'ap-row is-' + item.state">
                    <span class="ap-kind" [title]="locale.t('studio.activity.kind.' + item.kind, item.kind)" aria-hidden="true">{{ icon(item) }}</span>
                    <div class="ap-body">
                      <div class="ap-line">
                        @if (item.link) {
                          <a class="ap-name" [routerLink]="item.link" [title]="item.title">{{ item.title }}</a>
                        } @else {
                          <span class="ap-name" [title]="item.title">{{ item.title }}</span>
                        }
                        <span class="ap-state">{{ stateLabel(item) }}</span>
                      </div>
                      @if (item.detail) {
                        <div class="ap-detail" [title]="item.detail">{{ item.detail }}</div>
                      }
                      @if (item.state === 'running') {
                        <div class="ap-bar" [class.indeterminate]="item.percent === null">
                          <span [style.width.%]="item.percent ?? 35"></span>
                        </div>
                      }
                    </div>
                    <div class="ap-actions">
                      @if (item.externalUrl && item.state !== 'running') {
                        <a class="ap-icon" [href]="item.externalUrl" target="_blank" rel="noopener noreferrer"
                           [title]="locale.t('studio.activity.open')" [attr.aria-label]="locale.t('studio.activity.open')">↗</a>
                      }
                      @if (item.state !== 'running') {
                        <button type="button" class="ap-icon" (click)="activity.dismiss(item.id)"
                                [title]="locale.t('studio.activity.remove')" [attr.aria-label]="locale.t('studio.activity.remove')">✕</button>
                      }
                    </div>
                  </li>
                }
              </ul>

              @if (remainingCount() > 0) {
                <div class="ap-more">
                  <button type="button" class="ap-more-btn" (click)="showMore()">
                    {{ locale.t('studio.activity.showMore', '', { n: remainingCount() }) }}
                  </button>
                </div>
              }
            }

            @if (activity.finished().length > 0) {
              <footer class="ap-foot">
                <span class="ap-foot-meta">
                  {{ locale.t('studio.activity.showing', '', { shown: visibleItems().length, total: filteredItems().length }) }}
                </span>
                <div class="ap-foot-actions">
                  @if (doneCount() > 0) {
                    <button
                      type="button"
                      class="ap-foot-btn"
                      [title]="locale.t('studio.activity.clearDoneTitle')"
                      (click)="clearDone()">
                      {{ locale.t('studio.activity.clearDone', '', { n: doneCount() }) }}
                    </button>
                  }
                  <button
                    type="button"
                    class="ap-foot-btn is-danger"
                    [title]="activity.running().length > 0 ? locale.t('studio.activity.clearAllRunning') : locale.t('studio.activity.clearAllTitle')"
                    (click)="clearAll()">
                    {{ locale.t('studio.activity.clearAll') }}
                  </button>
                </div>
              </footer>
            }
          }
        }
      </section>
    }
  `,
  styles: [`
    .ap {
      position: fixed;
      right: 1.25rem;
      bottom: 1.25rem;
      z-index: var(--z-panel, 900);
      width: min(410px, calc(100vw - 2rem));
      background: color-mix(in srgb, var(--surface) 95%, transparent);
      backdrop-filter: blur(20px) saturate(1.4);
      -webkit-backdrop-filter: blur(20px) saturate(1.4);
      border: 1px solid var(--border-bright, var(--border));
      border-radius: 13px;
      box-shadow: var(--shadow-lg), var(--inner-highlight);
      overflow: hidden;
      font-size: .84rem;
    }

    .ap-head {
      display: flex;
      align-items: center;
      gap: .25rem;
      padding: .55rem .55rem .55rem .85rem;
      background: linear-gradient(180deg, var(--surface-3) 0%, var(--surface-2) 100%);
      border-bottom: 1px solid var(--border);
    }

    .ap-title, .ap-icon, .ap-search-clear, .ap-filter-pill, .ap-more-btn, .ap-foot-btn {
      box-shadow: none;
      cursor: pointer;
    }

    .ap-title:hover:not(:disabled),
    .ap-icon:hover:not(:disabled),
    .ap-search-clear:hover,
    .ap-filter-pill:hover,
    .ap-more-btn:hover,
    .ap-foot-btn:hover {
      transform: none;
      box-shadow: none;
    }

    .ap-title {
      flex: 1 1 auto;
      display: inline-flex;
      align-items: center;
      gap: .55rem;
      min-width: 0;
      background: none;
      border: 0;
      padding: .2rem 0;
      color: var(--text);
      font: inherit;
      font-weight: 700;
      text-align: left;
    }

    .ap-title:hover:not(:disabled) {
      color: var(--text);
    }

    .ap-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.8rem;
      height: 1.8rem;
      padding: 0;
      flex: 0 0 auto;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 7px;
      color: var(--muted);
      font-size: .85rem;
      text-decoration: none;
    }

    .ap-icon:hover:not(:disabled) {
      background: var(--ov-2);
      border-color: var(--border);
      color: var(--text);
    }

    .ap-icon:disabled {
      opacity: .35;
      cursor: not-allowed;
    }

    .ap-chevron {
      display: inline-block;
      transition: transform .15s ease;
    }

    .ap-chevron.up {
      transform: rotate(180deg);
    }

    .ap-spinner {
      width: .9rem;
      height: .9rem;
      flex: 0 0 auto;
      border: 2px solid color-mix(in srgb, var(--brand) 28%, transparent);
      border-top-color: var(--brand);
      border-radius: 50%;
      animation: apSpin .8s linear infinite;
    }

    .ap-tools {
      display: flex;
      flex-direction: column;
      gap: .45rem;
      padding: .55rem .75rem;
      border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface-2) 60%, var(--surface));
    }

    .ap-search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .ap-search {
      width: 100%;
      padding: .34rem 1.75rem .34rem .6rem;
      font-size: .78rem;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      box-shadow: none;
    }

    .ap-search:focus {
      border-color: var(--brand);
      box-shadow: 0 0 0 2px var(--brand-subtle);
    }

    .ap-search-clear {
      position: absolute;
      right: .25rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.35rem;
      height: 1.35rem;
      padding: 0;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--muted);
      font-size: .72rem;
    }

    .ap-search-clear:hover {
      background: var(--ov-2);
      color: var(--text);
    }

    .ap-filters {
      display: flex;
      flex-wrap: wrap;
      gap: .28rem;
    }

    .ap-filter-pill {
      display: inline-flex;
      align-items: center;
      gap: .28rem;
      padding: .2rem .5rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font: inherit;
      font-size: .72rem;
      font-weight: 650;
      transition: background-color .12s ease, border-color .12s ease, color .12s ease;
    }

    .ap-filter-pill:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
    }

    .ap-filter-pill.active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 50%, transparent);
      color: var(--brand-bright);
    }

    .ap-filter-pill[data-filter='done'].active {
      background: var(--ok-dim);
      border-color: color-mix(in srgb, var(--ok) 46%, transparent);
      color: var(--ok);
    }

    .ap-filter-pill[data-filter='failed'].active {
      background: var(--err-dim);
      border-color: color-mix(in srgb, var(--err) 46%, transparent);
      color: var(--err);
    }

    .ap-filter-n {
      font-size: .67rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      opacity: .85;
    }

    .ap-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: .28rem;
      padding: 1.4rem 1rem;
      text-align: center;
      color: var(--muted);
      font-size: .8rem;
    }

    .ap-empty small {
      font-size: .73rem;
      opacity: .85;
    }

    .ap-reset-btn {
      font-size: .76rem;
      margin-top: .15rem;
    }

    .ap-list {
      list-style: none;
      margin: 0;
      padding: 0;
      max-height: min(46vh, 340px);
      overflow-y: auto;
    }

    .ap-row {
      display: flex;
      align-items: flex-start;
      gap: .65rem;
      padding: .62rem .6rem .62rem .85rem;
      border-top: 1px solid var(--border-subtle);
      transition: background-color 0.12s ease;
    }

    .ap-row:first-child {
      border-top: none;
    }

    .ap-row:hover {
      background: var(--ov-1);
    }

    .ap-kind {
      flex: 0 0 1.85rem;
      height: 1.85rem;
      border-radius: 8px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      display: grid;
      place-items: center;
      font-size: 0.9rem;
    }

    .ap-body {
      flex: 1 1 auto;
      min-width: 0;
    }

    .ap-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .5rem;
    }

    .ap-name {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--text);
      font-weight: 600;
      text-decoration: none;
    }

    a.ap-name:hover {
      color: var(--brand-bright);
      text-decoration: underline;
    }

    .ap-state {
      flex: 0 0 auto;
      color: var(--muted);
      font-size: .72rem;
      font-weight: 700;
      padding: 0.1rem 0.42rem;
      border-radius: 99px;
      background: var(--ov-1);
      border: 1px solid var(--border);
      font-variant-numeric: tabular-nums;
    }

    .is-done .ap-state {
      color: var(--ok);
      background: var(--ok-dim);
      border-color: color-mix(in oklab, var(--ok) 40%, transparent);
    }
    .is-warning .ap-state {
      color: var(--warn);
      background: var(--warn-dim);
      border-color: color-mix(in oklab, var(--warn) 40%, transparent);
    }
    .is-failed .ap-state {
      color: var(--err);
      background: var(--err-dim);
      border-color: color-mix(in oklab, var(--err) 40%, transparent);
    }

    .ap-detail {
      margin-top: .18rem;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--muted);
      font-size: .75rem;
    }

    .is-failed .ap-detail { color: var(--err); }

    .ap-bar {
      position: relative;
      height: 5px;
      margin-top: .45rem;
      border-radius: 99px;
      background: color-mix(in srgb, var(--brand) 16%, transparent);
      overflow: hidden;
    }

    .ap-bar > span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--brand-dim), var(--brand));
      box-shadow: 0 0 8px var(--brand-glow);
      transition: width .4s ease;
    }

    .ap-bar.indeterminate > span {
      position: absolute;
      animation: apSlide 1.3s ease-in-out infinite;
    }

    .ap-actions {
      display: flex;
      flex: 0 0 auto;
      gap: 2px;
    }

    .ap-more {
      display: flex;
      justify-content: center;
      padding: .42rem .75rem;
      border-top: 1px solid var(--border-subtle);
    }

    .ap-more-btn {
      width: 100%;
      padding: .3rem .65rem;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      font: inherit;
      font-size: .75rem;
      font-weight: 650;
    }

    .ap-more-btn:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
    }

    .ap-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .5rem;
      padding: .48rem .75rem;
      border-top: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface-2) 65%, var(--surface));
      font-size: .74rem;
    }

    .ap-foot-meta {
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }

    .ap-foot-actions {
      display: inline-flex;
      align-items: center;
      gap: .35rem;
    }

    .ap-foot-btn {
      padding: .22rem .52rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-dim);
      font: inherit;
      font-size: .73rem;
      font-weight: 650;
    }

    .ap-foot-btn:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
    }

    .ap-foot-btn.is-danger:hover {
      background: var(--err-dim);
      border-color: color-mix(in srgb, var(--err) 48%, transparent);
      color: var(--err);
    }

    @keyframes apSpin {
      to { transform: rotate(360deg); }
    }

    @keyframes apSlide {
      0% { left: -35%; }
      100% { left: 100%; }
    }

    @media (prefers-reduced-motion: reduce) {
      .ap-spinner, .ap-bar.indeterminate > span { animation: none; }
    }
  `],
})
export class ActivityPanelComponent {
  readonly activity = inject(ActivityService);
  protected readonly locale = inject(LocaleService);

  protected readonly filterTabs = FILTER_TABS;

  readonly toggleTick = input<number>(0);

  readonly open = signal(true);
  readonly manualOpen = signal(false);
  readonly expanded = signal(true);
  readonly query = signal('');
  readonly statusFilter = signal<ActivityFilter>('all');
  readonly pageLimit = signal(PAGE_SIZE);

  readonly visible = computed(
    () => (this.open() && this.activity.items().length > 0) || this.manualOpen(),
  );

  readonly filterCounts = computed<Record<ActivityFilter, number>>(() => {
    const items = this.activity.items();
    let active = 0;
    let done = 0;
    let failed = 0;
    for (const item of items) {
      if (item.state === 'running') active++;
      else if (item.state === 'done' || item.state === 'warning') done++;
      else failed++;
    }
    return { all: items.length, active, done, failed };
  });

  readonly doneCount = computed(() => this.filterCounts().done);

  readonly filteredItems = computed<readonly ActivityItem[]>(() => {
    const filter = this.statusFilter();
    const q = this.query().trim().toLowerCase();
    return this.activity.items().filter((item) => {
      if (filter === 'active' && item.state !== 'running') return false;
      if (filter === 'done' && item.state !== 'done' && item.state !== 'warning') return false;
      if (filter === 'failed' && item.state !== 'failed' && item.state !== 'cancelled') return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.detail?.toLowerCase().includes(q) ?? false) ||
        item.kind.toLowerCase().includes(q) ||
        this.stateLabel(item).toLowerCase().includes(q)
      );
    });
  });

  readonly visibleItems = computed<readonly ActivityItem[]>(() =>
    this.filteredItems().slice(0, this.pageLimit()),
  );

  readonly remainingCount = computed(() =>
    Math.max(0, this.filteredItems().length - this.pageLimit()),
  );

  readonly headline = computed(() => {
    const total = this.activity.items().length;
    const t = this.locale;
    if (total === 0) return t.t('studio.activity.headline.idle');
    const running = this.activity.running().length;
    const finished = this.activity.finished();
    if (running > 0) {
      return running === 1 ? t.t('studio.activity.headline.running1') : t.t('studio.activity.headline.runningN', '', { n: running });
    }
    const failed = finished.filter((i) => i.state === 'failed').length;
    if (failed > 0) return t.t('studio.activity.headline.failed', '', { failed, done: finished.length - failed });
    return finished.length === 1
      ? t.t('studio.activity.headline.finished1')
      : t.t('studio.activity.headline.finishedN', '', { n: finished.length });
  });

  constructor() {
    // React to topbar Activity bell clicks (works seamlessly with @defer lazy loading).
    let lastTick = 0;
    effect(() => {
      const tick = this.toggleTick();
      if (tick > lastTick) {
        lastTick = tick;
        untracked(() => this.toggle());
      }
    });

    // New work brings the panel back, as a drive's upload box does - but a panel the user
    // folded stays folded; only the count in its header changes.
    let known = new Set<string>();
    effect(() => {
      const ids = this.activity.items().map((i) => i.id);
      const arrived = ids.some((id) => !known.has(id));
      known = new Set(ids);
      if (arrived) untracked(() => this.open.set(true));
    });
  }

  /** The top-bar bell: show the panel (unfolded), or hide/collapse it if already open. */
  toggle(): void {
    if (this.activity.items().length === 0) {
      const next = !this.manualOpen();
      this.manualOpen.set(next);
      if (next) this.expanded.set(true);
      return;
    }

    if (this.visible() && this.expanded()) {
      this.expanded.set(false);
      return;
    }
    this.open.set(true);
    this.manualOpen.set(false);
    this.expanded.set(true);
  }

  close(): void {
    if (this.activity.running().length > 0) return;
    this.open.set(false);
    this.manualOpen.set(false);
  }

  protected onQueryInput(event: Event): void {
    this.setQuery((event.target as HTMLInputElement | null)?.value ?? '');
  }

  protected setQuery(value: string): void {
    this.query.set(value);
    this.pageLimit.set(PAGE_SIZE);
  }

  protected setFilter(filter: ActivityFilter): void {
    this.statusFilter.set(filter);
    this.pageLimit.set(PAGE_SIZE);
  }

  protected resetFilters(): void {
    this.query.set('');
    this.statusFilter.set('all');
    this.pageLimit.set(PAGE_SIZE);
  }

  protected showMore(): void {
    this.pageLimit.update((n) => n + PAGE_SIZE);
  }

  protected clearDone(): void {
    const doneIds = this.activity
      .items()
      .filter((i) => i.state === 'done' || i.state === 'warning')
      .map((i) => i.id);
    for (const id of doneIds) {
      this.activity.dismiss(id);
    }
  }

  protected clearAll(): void {
    this.activity.clearFinished();
    this.resetFilters();
    if (this.activity.running().length === 0) {
      this.manualOpen.set(false);
    }
  }

  icon(item: ActivityItem): string {
    return KIND_ICON[item.kind];
  }

  stateLabel(item: ActivityItem): string {
    switch (item.state) {
      case 'running': return item.percent === null ? this.locale.t('studio.activity.state.working') : `${item.percent}%`;
      case 'done': return this.locale.t('studio.activity.state.done');
      case 'warning': return this.locale.t('studio.activity.state.warning');
      case 'failed': return this.locale.t('studio.activity.state.failed');
      case 'cancelled': return this.locale.t('studio.activity.state.cancelled');
    }
  }
}
