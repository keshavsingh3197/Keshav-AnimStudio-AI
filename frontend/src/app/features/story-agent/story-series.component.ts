import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { StoryRun, StoryRunSummary, StorySeries } from '../../core/models/story-agent.models';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { StoryHubNavComponent } from '../../shared/ui/story-hub-nav.component';
import { StoryContinueComponent } from './story-continue.component';
import { STATUS_LABEL, clock, publicationState, statusTone, timeAgo } from './story-agent.utils';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

const POLL_MS = 5000;

/**
 * Stories told over several videos. Each series shows its parts in order - where each is in the making and what YouTube
 * has of it - and, for the latest part, what could happen next. A story becomes a series the first time it is continued,
 * from its own page or from here.
 */
@Component({
  selector: 'app-story-series',
  imports: [
    RouterLink,
    StoryContinueComponent,
    StoryHubNavComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiMarkButtonComponent,
    UiEmptyStateComponent,
    LoadingStateComponent,
  ],
  templateUrl: './story-series.component.html',
  styleUrls: ['./story-series.component.css'],
})
export class StorySeriesComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  private readonly stories = inject(StoryAgentService);
  private readonly router = inject(Router);
  private readonly marks = inject(UiMarksService);

  /** `?id=` - the series to open. */
  readonly id = input<string | undefined>(undefined);

  readonly all = signal<StorySeries[] | null>(null);
  readonly error = signal<string | null>(null);
  readonly openId = signal<string | null>(null);
  /** The latest part of the open series, in full, for the continue panel. */
  readonly latest = signal<StoryRun | null>(null);
  readonly latestError = signal<string | null>(null);

  readonly query = signal('');
  readonly markedOnly = signal(false);
  readonly sortBy = signal<'newest' | 'name' | 'parts'>('newest');
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly pageSizeOptions: readonly number[] = [10, 20, 40];
  readonly sortOptions = computed<readonly UiSortOption[]>(() => [
    { value: 'newest', label: this.t('studio.storySeries.recently_updated') },
    { value: 'name', label: this.t('studio.storySeries.name_a_z') },
    { value: 'parts', label: this.t('studio.storySeries.most_episodes') },
  ]);

  readonly label = STATUS_LABEL;
  readonly tone = statusTone;
  readonly ago = timeAgo;
  readonly clock = clock;
  readonly videoState = publicationState;

  readonly markedCount = computed(() =>
    (this.all() ?? []).filter((s) => this.marks.hasAnyMark('story-series', s.id)).length);

  readonly filteredSeries = computed(() => {
    const q = this.query().trim().toLowerCase();
    const marked = this.markedOnly();
    const sort = this.sortBy();
    const list = (this.all() ?? []).filter((s) => {
      if (marked && !this.marks.hasAnyMark('story-series', s.id)) return false;
      if (!q) return true;
      const hay = [
        s.name,
        ...s.parts.map((p) => p.title),
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    return [...list].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      if (sort === 'parts') return (b.parts.length - a.parts.length) || (b.updatedAtUtc ?? '').localeCompare(a.updatedAtUtc ?? '');
      return (b.updatedAtUtc ?? '').localeCompare(a.updatedAtUtc ?? '');
    });
  });

  readonly pagedSeries = computed(() => {
    const list = this.filteredSeries();
    const size = Math.max(1, this.pageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.page()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  readonly open = computed(() => (this.all() ?? []).find((s) => s.id === this.openId()) ?? null);

  onQueryChange(q: string): void {
    this.query.set(q);
    this.page.set(1);
  }

  onMarkedOnlyChange(next: boolean): void {
    this.markedOnly.set(next);
    this.page.set(1);
  }

  onSortChange(val: string): void {
    if (val === 'newest' || val === 'name' || val === 'parts') {
      this.sortBy.set(val);
      this.page.set(1);
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  clearFilters(): void {
    this.query.set('');
    this.markedOnly.set(false);
    this.page.set(1);
  }

  private timer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      const wanted = this.id();
      if (wanted) this.openId.set(wanted);
    });
    effect(() => {
      const series = this.open();
      if (series && this.latest()?.id !== series.latestRunId) void this.loadLatest(series.latestRunId);
    });

    this.refresh();
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      if (this.timer !== null) clearTimeout(this.timer);
    });
  }

  refresh(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.stories.series().subscribe({
      next: (all) => {
        if (this.destroyed) return;
        this.error.set(null);
        this.all.set(all);
        if (!this.openId() && all.length > 0) this.openId.set(all[0].id);
        // A part being made changes by itself; only then is the list asked again.
        if (all.some((s) => s.parts.some((p) => p.working))) this.timer = setTimeout(() => this.refresh(), POLL_MS);
      },
      error: (failure: unknown) => {
        if (this.destroyed) return;
        this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storySeries.your_series_could_not_be_loaded'));
        if (this.all() === null) this.all.set([]);
      },
    });
  }

  select(series: StorySeries): void {
    this.openId.set(series.id);
    void this.router.navigate([], { queryParams: { id: series.id }, replaceUrl: true });
  }

  /** The continue panel changed the latest part (ideas kept, or how far it goes on): keep both views in step. */
  onUpdated(run: StoryRun): void {
    this.latest.set(run);
    this.refresh();
  }

  stateOf(part: StoryRunSummary): { label: string; tone: string } {
    return part.publication ? publicationState(part.publication) : { label: STATUS_LABEL[part.status], tone: statusTone(part.status) };
  }

  totalSeconds(series: StorySeries): number {
    return series.parts.reduce((sum, p) => sum + (p.durationSeconds || 0), 0);
  }

  onYouTube(series: StorySeries): number {
    return series.parts.filter((p) => p.publicationCount > 0).length;
  }

  private async loadLatest(id: string): Promise<void> {
    this.latestError.set(null);
    try {
      const run = await firstValueFrom(this.stories.get(id));
      if (!this.destroyed) this.latest.set(run);
    } catch (failure: unknown) {
      if (!this.destroyed) this.latestError.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storySeries.the_latest_part_could_not_be'));
    }
  }
}
