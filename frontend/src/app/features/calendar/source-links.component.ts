import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ContentSourceLink, ContentTopic } from '../../core/models/calendar.models';
import { ContentCalendarService } from '../../core/services/content-calendar.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { YtNavComponent } from '../youtube/yt-nav.component';
import { copyText, errorText, safeHttps } from './calendar-helpers';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, liveT } from '../../core/i18n/live.i18n';

type LinkSort = 'newest' | 'oldest' | 'title' | 'downloads';

const TOPIC_KEY = 'animstudio.links.topic';
const LINK_SORTS: readonly UiSortOption[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title (A–Z)' },
  { value: 'downloads', label: 'Most downloaded' },
];

/**
 * Every link downloaded in Media Studio or saved by hand, by topic - built for the phone:
 * pick a topic, copy or share a link straight into the app you remix or upload from.
 */
@Component({
  selector: 'app-source-links',
  imports: [LiveDatePipe, 
    FormsModule,
    RouterLink,
    YtNavComponent,
    LoadingStateComponent,
    UiFilterBarComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    UiPaginationComponent,
  ],
  templateUrl: './source-links.component.html',
  styleUrl: './source-links.component.css',
})
export class SourceLinksComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(ContentCalendarService);
  private readonly marks = inject(UiMarksService);

  readonly sortOptions = LINK_SORTS;

  readonly topics = signal<ContentTopic[]>([]);
  readonly links = signal<ContentSourceLink[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);

  readonly topicFilter = signal<string>(readTopic());
  readonly platformFilter = signal<string>('all');
  readonly query = signal('');
  readonly sort = signal<LinkSort>('newest');
  readonly markedOnly = signal(false);
  readonly unusedOnly = signal(false);
  readonly showAdd = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(12);

  readonly canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  newUrl = '';
  newTitle = '';
  newNote = '';
  newTopic = '';

  readonly topicById = computed(() => new Map(this.topics().map((t) => [t.id, t])));

  readonly platformChips = computed<readonly UiFilterChip[]>(() => {
    const counts = new Map<string, number>();
    for (const l of this.links()) {
      const p = l.platformName || 'Other';
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return [
      { id: 'all', label: liveT('studio.live.allPlatforms'), count: this.links().length },
      ...sorted.map(([name, count]) => ({ id: name, label: name, count })),
    ];
  });

  readonly markedCount = computed(() =>
    this.links().filter((l) => this.marks.hasAnyMark('source-links', l.id)).length);

  readonly activeFilterTags = computed<readonly string[]>(() => {
    const tags: string[] = [];
    const topic = this.topicFilter();
    if (topic === 'none') tags.push(liveT('studio.live.topicNoTopic'));
    else if (topic !== 'all') tags.push(liveT('studio.live.topicP0', { p0: this.topicName(topic) ?? topic }));
    if (this.unusedOnly()) tags.push(liveT('studio.live.notUsedYet2'));
    return tags;
  });

  readonly hasActiveFilters = computed(
    () =>
      this.topicFilter() !== 'all' ||
      this.platformFilter() !== 'all' ||
      this.unusedOnly() ||
      this.markedOnly() ||
      this.query().trim().length > 0,
  );

  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const topic = this.topicFilter();
    const platform = this.platformFilter();
    const onlyMarked = this.markedOnly();
    const filtered = this.links().filter((l) => {
      if (topic === 'none' && l.topicId) return false;
      if (topic !== 'all' && topic !== 'none' && l.topicId !== topic) return false;
      if (platform !== 'all' && (l.platformName || 'Other') !== platform) return false;
      if (this.unusedOnly() && l.used) return false;
      if (onlyMarked && !this.marks.hasAnyMark('source-links', l.id)) return false;
      if (!q) return true;
      return l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q)
        || (l.note ?? '').toLowerCase().includes(q) || l.platformName.toLowerCase().includes(q);
    });
    const sortBy = this.sort();
    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'downloads') return (b.downloadCount ?? 0) - (a.downloadCount ?? 0) || a.title.localeCompare(b.title);
      const aTime = Date.parse(a.lastCapturedAt || a.createdAt);
      const bTime = Date.parse(b.lastCapturedAt || b.createdAt);
      return sortBy === 'oldest' ? aTime - bTime : bTime - aTime;
    });
  });

  readonly pagedVisible = computed(() => {
    const all = this.visible();
    const size = Math.max(1, this.pageSize());
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const p = Math.min(Math.max(1, this.page()), totalPages);
    const start = (p - 1) * size;
    return all.slice(start, start + size);
  });

  ngOnInit(): void {
    this.api.listTopics().subscribe({ next: (t) => this.topics.set(t), error: () => this.topics.set([]) });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.listLinks().subscribe({
      next: (list) => {
        this.links.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(errorText(err, liveT('studio.live.savedLinksCouldNotLoaded')));
      },
    });
  }

  setTopic(id: string): void {
    this.topicFilter.set(id);
    this.page.set(1);
    try { localStorage.setItem(TOPIC_KEY, id); } catch { /* per-viewer convenience only */ }
  }

  setQuery(q: string): void {
    this.query.set(q);
    this.page.set(1);
  }

  setPlatform(platform: string): void {
    this.platformFilter.set(platform);
    this.page.set(1);
  }

  setSort(value: string): void {
    const valid: LinkSort[] = ['newest', 'oldest', 'title', 'downloads'];
    this.sort.set(valid.includes(value as LinkSort) ? (value as LinkSort) : 'newest');
    this.page.set(1);
  }

  setMarkedOnly(only: boolean): void {
    this.markedOnly.set(only);
    this.page.set(1);
  }

  setUnusedOnly(unused: boolean): void {
    this.unusedOnly.set(unused);
    this.page.set(1);
  }

  resetFilters(): void {
    this.query.set('');
    this.platformFilter.set('all');
    this.setTopic('all');
    this.markedOnly.set(false);
    this.unusedOnly.set(false);
    this.page.set(1);
  }

  openAdd(): void {
    const t = this.topicFilter();
    this.newTopic = t !== 'all' && t !== 'none' ? t : '';
    this.showAdd.set(true);
  }

  add(): void {
    const url = this.newUrl.trim();
    if (!url) return;
    this.busyId.set('new');
    this.api.addLink({
      url,
      title: this.newTitle.trim() || null,
      note: this.newNote.trim() || null,
      topicId: this.newTopic || null,
      used: false,
    }).subscribe({
      next: (saved) => {
        this.busyId.set(null);
        this.links.update((list) => [saved, ...list.filter((l) => l.id !== saved.id)]);
        this.newUrl = this.newTitle = this.newNote = '';
        this.showAdd.set(false);
        this.notice.set(liveT('studio.live.linkSaved'));
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.error.set(errorText(err, liveT('studio.live.linkCouldNotSaved')));
      },
    });
  }

  toggleUsed(link: ContentSourceLink): void {
    this.update(link, { used: !link.used });
  }

  moveTo(link: ContentSourceLink, topicId: string): void {
    // A post belongs to one topic, so moving the link off it drops the post too.
    this.update(link, { topicId: topicId || null, planItemId: topicId === link.topicId ? link.planItemId : null });
  }

  remove(link: ContentSourceLink): void {
    this.busyId.set(link.id);
    this.api.deleteLink(link.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.links.update((list) => list.filter((l) => l.id !== link.id));
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.error.set(errorText(err, liveT('studio.live.linkCouldNotDeleted')));
      },
    });
  }

  async copy(link: ContentSourceLink): Promise<void> {
    this.notice.set((await copyText(link.url)) ? liveT('studio.live.linkCopied') : liveT('studio.live.copyFailedLongPressLink'));
  }

  async share(link: ContentSourceLink): Promise<void> {
    try {
      await navigator.share({ title: link.title, url: link.url });
    } catch {
      // Cancelled by the user, or the share sheet isn't available; nothing to report.
    }
  }

  href(url: string): string | null {
    return safeHttps(url);
  }

  topicName(id: string | null | undefined): string | null {
    return id ? this.topicById().get(id)?.name ?? null : null;
  }

  topicColor(id: string | null | undefined): string {
    return (id && this.topicById().get(id)?.color) || 'var(--border-bright)';
  }

  private update(link: ContentSourceLink, change: Partial<ContentSourceLink>): void {
    const next = { ...link, ...change };
    this.busyId.set(link.id);
    this.api.updateLink(link.id, {
      title: next.title, note: next.note, topicId: next.topicId, planItemId: next.planItemId, used: next.used,
    }).subscribe({
      next: (saved) => {
        this.busyId.set(null);
        this.links.update((list) => list.map((l) => (l.id === saved.id ? saved : l)));
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.error.set(errorText(err, liveT('studio.live.linkCouldNotUpdated')));
      },
    });
  }
}

function readTopic(): string {
  try {
    return localStorage.getItem(TOPIC_KEY) || 'all';
  } catch {
    return 'all';
  }
}
