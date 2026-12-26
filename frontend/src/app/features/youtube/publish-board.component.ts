
import { Component, DestroyRef, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { environment } from '../../../environments/environment';
import {
  CategorySuggestion, PublishQueueBoard, PublishQueueBulkResult, PublishQueueCandidate, PublishQueueItem,
  PublishQueueMode, PublishQueueState, PublishQueueUpdate, PublishSlot, QUEUE_MODE_LABELS, QueueBulkStrategy,
  formatWhen, fromLocalInput, relativeTime, toLocalInput,
} from '../../core/models/publish-queue.models';
import { YouTubeChannel, YouTubeCategory, YouTubePrivacy, parseYouTubeTags } from '../../core/models/youtube.models';
import { ApiService } from '../../core/services/api.service';
import { MediaTicketService } from '../../core/services/media-ticket.service';
import { PublishQueueService, localTimeZone } from '../../core/services/publish-queue.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { csvCell } from '../../core/utils/csv';
import { YtNavComponent } from './yt-nav.component';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT, liveIntl } from '../../core/i18n/live.i18n';

type BoardConfirm = {
  kind: 'publish' | 'publish-keep-schedule' | 'cancel' | 'remove';
  item: PublishQueueItem;
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'warn' | 'danger';
};

type BoardView = 'timeline' | 'columns' | 'week';
type Filter = 'all' | 'upcoming' | 'today' | 'attention' | 'uploading' | 'published' | 'held';

interface DayGroup { key: string; label: string; items: PublishQueueItem[] }
interface Column { state: PublishQueueState | 'Ended'; label: string; hint: string; items: PublishQueueItem[] }

/** Remembered per browser: the view and the channel last looked at. */
const PREFS_KEY = 'animstudio.youtube.queue';

/** The board is re-read this often while something is uploading or about to go. */
const FAST_POLL_MS = 10_000;
const SLOW_POLL_MS = 60_000;

/** Editable copy of an item's details in the drawer. */
interface EditForm {
  channelId: string;
  title: string;
  description: string;
  tagsText: string;
  categoryId: string;
  privacy: YouTubePrivacy;
  madeForKids: boolean;
  notifySubscribers: boolean;
  firstComment: string;
  scheduledLocal: string;
  mode: PublishQueueMode;
  notes: string;
  removeThumbnail: boolean;
}

/**
 * The publishing board: every video waiting to go to YouTube, when it goes, and how it is
 * doing. Videos come from the publish dialog ("Add to queue") or many at once from the
 * exports here; the server pushes each one when it is due - or uploads it ahead and lets
 * YouTube release it on the dot - so nothing depends on this page being open.
 */
@Component({
  selector: 'app-publish-board',
  standalone: true,
  imports: [
    YtNavComponent,
    FormsModule,
    NgTemplateOutlet,
    RouterLink,
    LoadingStateComponent,
    UiConfirmDialogComponent,
    UiMarkButtonComponent,
    UiPaginationComponent,
  ],
  templateUrl: './publish-board.component.html',
  styleUrl: './publish-board.component.css',
})
export class PublishBoardComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly queue = inject(PublishQueueService);
  private readonly youtube = inject(YouTubePublishService);
  private readonly api = inject(ApiService);
  private readonly media = inject(MediaTicketService);
  private readonly marks = inject(UiMarksService);
  private readonly destroyRef = inject(DestroyRef);

  readonly modeLabels = QUEUE_MODE_LABELS;
  readonly timeZone = localTimeZone();
  readonly when = formatWhen;

  readonly board = signal<PublishQueueBoard | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly channels = signal<YouTubeChannel[]>([]);
  readonly loadingChannels = signal(true);
  readonly categories = signal<YouTubeCategory[]>([]);
  readonly configured = signal(true);
  readonly busyId = signal<string | null>(null);
  readonly toast = signal<{ text: string; kind: 'ok' | 'err' } | null>(null);

  readonly view = signal<BoardView>('timeline');
  readonly filter = signal<Filter>('upcoming');
  readonly channelFilter = signal('');
  readonly search = signal('');
  readonly markedOnly = signal(false);
  readonly timelinePage = signal(1);
  readonly timelinePageSize = signal(15);
  readonly candidatePage = signal(1);
  readonly candidatePageSize = signal(12);
  readonly pendingConfirm = signal<BoardConfirm | null>(null);
  /** Monday-based offset in weeks from this week, for the week view. */
  readonly weekOffset = signal(0);

  /** Ticks every 15 s so countdowns move without re-reading the board. */
  readonly now = signal(Date.now());

  // --- derived ---

  readonly markedCount = computed(() =>
    (this.board()?.items ?? []).filter((i) => this.marks.hasAnyMark('publish-board', i.id)).length);

  readonly hasActiveFilters = computed(
    () =>
      this.filter() !== 'upcoming' ||
      this.channelFilter() !== '' ||
      this.search().trim().length > 0 ||
      this.markedOnly(),
  );

  readonly items = computed(() => {
    const list = this.board()?.items ?? [];
    const channel = this.channelFilter();
    const q = this.search().trim().toLowerCase();
    const onlyMarked = this.markedOnly();
    return list.filter((i) =>
      (!channel || i.channelId === channel)
      && (!onlyMarked || this.marks.hasAnyMark('publish-board', i.id))
      && (!q || i.title.toLowerCase().includes(q) || (i.projectName ?? '').toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q))));
  });

  readonly filtered = computed(() => {
    const now = this.now();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const items = this.items();
    switch (this.filter()) {
      case 'upcoming': return items.filter((i) => i.state === 'Waiting' || i.state === 'Uploading' || i.state === 'Held');
      case 'today': return items.filter((i) => i.scheduledAt && Date.parse(i.scheduledAt) <= endOfToday.getTime() && isOpen(i.state));
      case 'attention': return items.filter(needsAttention);
      case 'uploading': return items.filter((i) => i.state === 'Uploading');
      case 'published': return items.filter((i) => i.state === 'Published');
      case 'held': return items.filter((i) => i.state === 'Held');
      default: return items;
    }
  });

  readonly stats = computed(() => {
    const items = this.items();
    const now = this.now();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const weekEnd = now + 7 * 24 * 3600 * 1000;
    const next = items
      .filter((i) => i.state === 'Waiting' && i.scheduledAt)
      .sort((a, b) => Date.parse(a.scheduledAt!) - Date.parse(b.scheduledAt!))[0] ?? null;
    return {
      next,
      today: items.filter((i) => isOpen(i.state) && i.scheduledAt && Date.parse(i.scheduledAt) <= endOfToday.getTime()).length,
      week: items.filter((i) => isOpen(i.state) && i.scheduledAt && Date.parse(i.scheduledAt) <= weekEnd).length,
      uploading: items.filter((i) => i.state === 'Uploading').length,
      held: items.filter((i) => i.state === 'Held').length,
      attention: items.filter(needsAttention).length,
      published: items.filter((i) => i.state === 'Published').length,
    };
  });

  /** Ordered timeline items (attention first, then dated, then undated) for pagination. */
  readonly orderedTimelineItems = computed<PublishQueueItem[]>(() => {
    const items = this.filtered();
    const attention = items.filter(needsAttention);
    const dated = items
      .filter((i) => !needsAttention(i) && i.scheduledAt)
      .sort((a, b) => Date.parse(a.scheduledAt!) - Date.parse(b.scheduledAt!));
    const undated = items.filter((i) => !needsAttention(i) && !i.scheduledAt);
    return [...attention, ...dated, ...undated];
  });

  /** Paginated timeline grouped into attention / day / undated sections. */
  readonly dayGroups = computed<DayGroup[]>(() => {
    const all = this.orderedTimelineItems();
    const size = Math.max(1, this.timelinePageSize());
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.timelinePage()), totalPages);
    const slice = all.slice((page - 1) * size, page * size);

    const groups: DayGroup[] = [];
    const attention = slice.filter(needsAttention);
    if (attention.length) groups.push({ key: 'attention', label: liveT('studio.live.needsAttention3'), items: attention });

    const dated = slice.filter((i) => !needsAttention(i) && i.scheduledAt);
    const byDay = new Map<string, PublishQueueItem[]>();
    for (const item of dated) {
      const d = new Date(item.scheduledAt!);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      byDay.set(key, [...(byDay.get(key) ?? []), item]);
    }
    for (const [key, list] of byDay) groups.push({ key, label: this.dayLabel(new Date(list[0].scheduledAt!)), items: list });

    const undated = slice.filter((i) => !needsAttention(i) && !i.scheduledAt);
    if (undated.length) groups.push({ key: 'undated', label: liveT('studio.live.noTimeYet2'), items: undated });
    return groups;
  });

  readonly columns = computed<Column[]>(() => {
    const items = this.items();
    const byTime = (a: PublishQueueItem, b: PublishQueueItem) =>
      (a.scheduledAt ? Date.parse(a.scheduledAt) : Infinity) - (b.scheduledAt ? Date.parse(b.scheduledAt) : Infinity);
    const recentFirst = (a: PublishQueueItem, b: PublishQueueItem) =>
      Date.parse(b.finishedAt ?? b.updatedAt) - Date.parse(a.finishedAt ?? a.updatedAt);
    return [
      { state: 'Held', label: liveT('studio.live.held'), hint: liveT('studio.live.pausedNoTimeYet'), items: items.filter((i) => i.state === 'Held').sort(byTime) },
      { state: 'Waiting', label: liveT('studio.live.scheduled2'), hint: liveT('studio.live.goesOutItsOwn'), items: items.filter((i) => i.state === 'Waiting').sort(byTime) },
      { state: 'Uploading', label: liveT('studio.live.uploading'), hint: liveT('studio.live.itsWay'), items: items.filter((i) => i.state === 'Uploading') },
      { state: 'Published', label: liveT('studio.live.published'), hint: liveT('studio.live.youtube2'), items: items.filter((i) => i.state === 'Published').sort(recentFirst) },
      { state: 'Ended', label: liveT('studio.live.failedCancelled'), hint: liveT('studio.live.fixRetryRemove'), items: items.filter((i) => i.state === 'Failed' || i.state === 'Cancelled').sort(recentFirst) },
    ];
  });

  readonly weekDays = computed(() => {
    const start = new Date(this.now());
    start.setHours(0, 0, 0, 0);
    // Monday as the first day.
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + this.weekOffset() * 7);
    const items = this.items().filter((i) => i.scheduledAt && i.state !== 'Cancelled');
    const today = new Date(this.now()).toDateString();
    return Array.from({ length: 7 }, (_, n) => {
      const day = new Date(start);
      day.setDate(start.getDate() + n);
      const list = items.filter((i) => new Date(i.scheduledAt!).toDateString() === day.toDateString())
        .sort((a, b) => Date.parse(a.scheduledAt!) - Date.parse(b.scheduledAt!));
      return { date: day, isToday: day.toDateString() === today, isPast: day.getTime() + 86_400_000 <= this.now(), items: list };
    });
  });

  readonly weekLabel = computed(() => {
    const days = this.weekDays();
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    return `${days[0].date.toLocaleDateString(liveIntl(), opts)} – ${days[6].date.toLocaleDateString(liveIntl(), opts)}`;
  });

  // --- the drawer (one item, played and edited) ---

  readonly openId = signal<string | null>(null);
  readonly opened = computed(() => this.board()?.items.find((i) => i.id === this.openId()) ?? null);
  readonly form = signal<EditForm | null>(null);
  readonly formError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly categoryIdeas = signal<CategorySuggestion[]>([]);
  readonly slotIdeas = signal<PublishSlot[]>([]);
  readonly playing = signal(false);

  readonly formTags = computed(() => parseYouTubeTags(this.form()?.tagsText ?? ''));
  readonly formModeLocked = computed(() => this.form()?.privacy !== 'public');

  // --- add from exports ---

  readonly addOpen = signal(false);
  readonly candidates = signal<PublishQueueCandidate[]>([]);
  readonly candidatesLoading = signal(false);
  readonly candidateQuery = signal('');
  readonly showUsed = signal(false);
  readonly picked = signal<ReadonlySet<string>>(new Set());
  readonly bulkChannel = signal('');
  readonly bulkStrategy = signal<QueueBulkStrategy>('Slots');
  readonly bulkStartLocal = signal('');
  readonly bulkInterval = signal(24);
  readonly bulkMode = signal<PublishQueueMode>('ReleaseOnYouTube');
  readonly bulkPrivacy = signal<YouTubePrivacy>('public');
  readonly bulkCategory = signal('auto');
  readonly bulkSuffix = signal('');
  readonly bulkKids = signal(false);
  readonly bulkNotify = signal(true);
  readonly bulkBusy = signal(false);
  readonly bulkResult = signal<PublishQueueBulkResult | null>(null);
  readonly bulkError = signal<string | null>(null);
  readonly bulkSlots = signal<PublishSlot[]>([]);

  readonly shownCandidates = computed(() => {
    const q = this.candidateQuery().trim().toLowerCase();
    return this.candidates().filter((c) =>
      (this.showUsed() || (!c.onYouTube && !c.inQueue))
      && (!q || c.name.toLowerCase().includes(q) || c.projectName.toLowerCase().includes(q)));
  });

  readonly pagedCandidates = computed(() => {
    const all = this.shownCandidates();
    const size = Math.max(1, this.candidatePageSize());
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.candidatePage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly pickedCandidates = computed(() => this.candidates().filter((c) => this.picked().has(c.jobId)));

  /** What each picked video's time will be, for the preview list. */
  readonly bulkPlan = computed(() => {
    const picked = this.pickedCandidates();
    switch (this.bulkStrategy()) {
      case 'Slots': return picked.map((c, n) => ({ c, at: this.bulkSlots()[n]?.at ?? null, note: this.bulkSlots()[n]?.reason ?? liveT('studio.live.heldNoFreeSlotFound') }));
      case 'Interval': {
        const start = fromLocalInput(this.bulkStartLocal()) ?? new Date(this.now());
        return picked.map((c, n) => ({ c, at: new Date(start.getTime() + n * this.bulkInterval() * 3_600_000).toISOString(), note: '' }));
      }
      case 'Now': return picked.map((c) => ({ c, at: null, note: liveT('studio.live.soonPossible') }));
      default: return picked.map((c) => ({ c, at: null, note: liveT('studio.live.heldScheduleLater') }));
    }
  });

  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.restorePrefs();
    const tick = setInterval(() => this.now.set(Date.now()), 15_000);
    this.destroyRef.onDestroy(() => {
      clearInterval(tick);
      if (this.pollTimer) clearTimeout(this.pollTimer);
      if (this.toastTimer) clearTimeout(this.toastTimer);
    });

    effect(() => {
      const prefs = { view: this.view(), channel: this.channelFilter() };
      untracked(() => {
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* storage unavailable: nothing to remember */ }
      });
    });

    // The bulk slot preview follows the channel and the picked videos.
    effect(() => {
      const open = this.addOpen();
      const strategy = this.bulkStrategy();
      const channel = this.bulkChannel();
      const picked = this.pickedCandidates();
      untracked(() => {
        if (!open || strategy !== 'Slots' || !picked.length) {
          this.bulkSlots.set([]);
          return;
        }
        const vertical = picked.every((c) => c.isVertical && (c.durationSeconds ?? 0) <= 180);
        this.queue.slots(channel || null, vertical, Math.min(50, picked.length)).subscribe({
          next: (slots) => this.bulkSlots.set(slots),
          error: () => this.bulkSlots.set([]),
        });
      });
    });
  }

  ngOnInit(): void {
    this.load();
    this.loadingChannels.set(true);
    this.youtube.status().subscribe({
      next: (st) => {
        this.channels.set(st.channels);
        this.categories.set(st.categories);
        this.configured.set(st.configured);
        this.loadingChannels.set(false);
        if (!this.bulkChannel() && st.channels.length) this.bulkChannel.set(st.channels[0].channelId);
      },
      error: () => {
        this.configured.set(false);
        this.loadingChannels.set(false);
      },
    });
  }

  load(quiet = false): void {
    if (!quiet) this.loading.set(true);
    this.queue.board({ silent: quiet }).subscribe({
      next: (b) => {
        this.board.set(b);
        this.loadError.set(null);
        this.loading.set(false);
        this.now.set(Date.now());
        this.schedulePoll();
      },
      error: (e: Error) => {
        this.loadError.set(e.message);
        this.loading.set(false);
        this.schedulePoll();
      },
    });
  }

  /** Fast while something is moving or about to, slow otherwise; never while a tab is hidden. */
  private schedulePoll(): void {
    if (this.pollTimer) clearTimeout(this.pollTimer);
    const items = this.board()?.items ?? [];
    const soon = Date.now() + 5 * 60_000;
    const busy = items.some((i) => i.state === 'Uploading' || (i.state === 'Waiting' && i.dueAt && Date.parse(i.dueAt) <= soon));
    this.pollTimer = setTimeout(() => {
      if (document.visibilityState === 'visible' && !this.saving()) this.load(true);
      else this.schedulePoll();
    }, busy ? FAST_POLL_MS : SLOW_POLL_MS);
  }

  // --- labels ---

  /** Downloads what the board currently shows (after filters) as a spreadsheet. */
  exportCsv(): void {
    const head = ['Title', 'State', 'Scheduled', 'Channel', 'Category', 'Privacy', 'Project'];
    const rows = this.filtered().map((i) => [i.title, i.state, i.scheduledAt, i.channelTitle, i.categoryName, i.privacy, i.projectName]);
    const csv = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'publishing-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  dayLabel(d: Date): string {
    const today = new Date(this.now());
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return liveT('studio.live.today2');
    if (d.toDateString() === tomorrow.toDateString()) return liveT('studio.live.tomorrow');
    return d.toLocaleDateString(liveIntl(), { weekday: 'long', day: 'numeric', month: 'short' });
  }

  time(iso: string): string {
    return new Date(iso).toLocaleTimeString(liveIntl(), { hour: '2-digit', minute: '2-digit' });
  }

  modeLabel(mode: PublishQueueMode): string {
    return this.tx.text(QUEUE_MODE_LABELS[mode]);
  }

  weekday(d: Date): string {
    return d.toLocaleDateString(liveIntl(), { weekday: 'short' });
  }

  rel(iso: string): string {
    return relativeTime(iso, this.now());
  }

  stateLabel(i: PublishQueueItem): string {
    switch (i.state) {
      case 'Waiting': return i.error ? liveT('studio.live.retrying') : liveT('studio.live.scheduled2');
      case 'Held': return liveT('studio.live.held');
      case 'Uploading': return liveT('studio.live.uploading');
      case 'Published': return i.youTubePublishAt && Date.parse(i.youTubePublishAt) > this.now() ? liveT('studio.live.uploadedReleasesSoon') : liveT('studio.live.published');
      case 'Failed': return liveT('studio.live.failed');
      default: return liveT('studio.live.cancelled2');
    }
  }

  /** What happens next, in a few words. */
  nextStep(i: PublishQueueItem): string {
    if (i.state === 'Waiting' && i.dueAt) {
      if (i.error) return liveT('studio.live.retryP0', { p0: this.rel(i.dueAt) });
      return i.effectiveMode === 'ReleaseOnYouTube' && i.scheduledAt && i.dueAt !== i.scheduledAt
        ? liveT('studio.live.uploadsP0PublicP1', { p0: this.rel(i.dueAt), p1: this.time(i.scheduledAt) })
        : liveT('studio.live.uploadsP0', { p0: this.rel(i.dueAt) });
    }
    if (i.state === 'Uploading') return liveT('studio.live.p0Sent2', { p0: i.percent ?? 0 });
    if (i.state === 'Published' && i.youTubePublishAt && Date.parse(i.youTubePublishAt) > this.now())
      return liveT('studio.live.youtubeMakesPublicP0', { p0: this.rel(i.youTubePublishAt) });
    if (i.state === 'Published' && i.finishedAt) return liveT('studio.live.wentUpP0', { p0: this.rel(i.finishedAt) });
    if (i.state === 'Held') return i.scheduledAt ? liveT('studio.live.pausedWasP0', { p0: this.when(i.scheduledAt) }) : liveT('studio.live.pickTimeSchedule');
    return '';
  }

  thumbUrl(i: PublishQueueItem, width = 320): string | null {
    const base = `${environment.apiUrl}/api/youtube`;
    if (i.hasCustomThumbnail && i.thumbnailFrameAt == null)
      return this.media.sign(`${base}/queue/${encodeURIComponent(i.id)}/thumbnail`) ?? null;
    const at = i.thumbnailFrameAt ?? Math.min(2, (i.durationSeconds ?? 4) / 3);
    return this.media.sign(`${base}/render-jobs/${encodeURIComponent(i.jobId)}/frame?at=${at.toFixed(2)}&width=${width}`) ?? null;
  }

  previewUrl(i: PublishQueueItem): string {
    return this.api.previewUrl(i.jobId);
  }

  channelOf(id: string): YouTubeChannel | undefined {
    return this.channels().find((c) => c.channelId === id);
  }

  clock(seconds: number | null | undefined): string {
    if (seconds == null) return '';
    const s = Math.round(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  setFilter(next: Filter): void {
    this.filter.set(next);
    this.timelinePage.set(1);
  }

  setChannelFilter(channelId: string): void {
    this.channelFilter.set(channelId);
    this.timelinePage.set(1);
  }

  setSearch(q: string): void {
    this.search.set(q);
    this.timelinePage.set(1);
  }

  toggleMarkedOnly(): void {
    this.markedOnly.update((v) => !v);
    this.timelinePage.set(1);
  }

  resetFilters(): void {
    this.filter.set('upcoming');
    this.channelFilter.set('');
    this.search.set('');
    this.markedOnly.set(false);
    this.timelinePage.set(1);
  }

  setCandidateQuery(q: string): void {
    this.candidateQuery.set(q);
    this.candidatePage.set(1);
  }

  setShowUsed(show: boolean): void {
    this.showUsed.set(show);
    this.candidatePage.set(1);
  }

  // --- quick actions ---

  canUploadAndKeepSchedule(i: PublishQueueItem): boolean {
    if (i.state !== 'Waiting' || i.mode !== 'ReleaseOnYouTube' || i.privacy !== 'public' || !i.scheduledAt) {
      return false;
    }
    return Date.parse(i.scheduledAt) - this.now() >= 20 * 60_000;
  }

  uploadAndKeepSchedule(i: PublishQueueItem): void {
    this.pendingConfirm.set({
      kind: 'publish-keep-schedule',
      item: i,
      title: 'Upload now & keep YouTube schedule?',
      message: `Upload "${i.title}" to ${i.channelTitle} right now as private — YouTube will automatically release it public at ${i.scheduledAt ? this.when(i.scheduledAt) : 'its scheduled time'}.`,
      confirmLabel: 'Upload & schedule',
      tone: 'warn',
    });
  }

  publishNow(i: PublishQueueItem): void {
    this.pendingConfirm.set({
      kind: 'publish',
      item: i,
      title: liveT('studio.live.publishYoutubeNow'),
      message: liveT('studio.live.sendP0P1NowP2', { p0: i.title, p1: i.channelTitle, p2: i.privacy }),
      confirmLabel: liveT('studio.live.publishNow2'),
      tone: 'warn',
    });
  }

  hold(i: PublishQueueItem): void {
    this.run(i, this.queue.hold(i.id), liveT('studio.live.pausedKeepsItsTimeBut'));
  }

  resume(i: PublishQueueItem): void {
    // A time that has passed needs a new one; open the drawer to pick it.
    if (!i.scheduledAt || Date.parse(i.scheduledAt) < this.now() - 5 * 60_000) {
      this.open(i);
      this.formError.set(liveT('studio.live.pickNewTimeThenPress'));
      return;
    }
    this.run(i, this.queue.schedule(i.id), liveT('studio.live.backSchedule'));
  }

  retry(i: PublishQueueItem): void {
    this.run(i, this.queue.publishNow(i.id), liveT('studio.live.tryingAgainNow'));
  }

  /** +1 hour, +1 day: quick moves without opening the drawer. */
  shift(i: PublishQueueItem, hours: number): void {
    const base = i.scheduledAt && Date.parse(i.scheduledAt) > this.now() ? Date.parse(i.scheduledAt) : this.now();
    const at = new Date(base + hours * 3_600_000).toISOString();
    this.run(i, i.state === 'Waiting' ? this.queue.update(i.id, { scheduledAt: at }) : this.queue.schedule(i.id, at), liveT('studio.live.movedP0', { p0: this.when(at) }));
  }

  cancel(i: PublishQueueItem): void {
    const msg = i.state === 'Uploading' ? liveT('studio.live.stopUploadingP0', { p0: i.title }) : liveT('studio.live.cancelP0StaysBoardSo', { p0: i.title });
    this.pendingConfirm.set({
      kind: 'cancel',
      item: i,
      title: i.state === 'Uploading' ? liveT('studio.live.stopUpload2') : liveT('studio.live.cancelScheduledPublish'),
      message: msg,
      confirmLabel: i.state === 'Uploading' ? liveT('studio.live.stopUpload') : liveT('studio.live.cancelPublish'),
      tone: 'warn',
    });
  }

  remove(i: PublishQueueItem): void {
    const msg = i.state === 'Published'
      ? liveT('studio.live.removeP0BoardVideoStays', { p0: i.title })
      : liveT('studio.live.removeP0BoardWonT', { p0: i.title });
    this.pendingConfirm.set({
      kind: 'remove',
      item: i,
      title: liveT('studio.live.removePublishingBoard'),
      message: msg,
      confirmLabel: liveT('studio.live.remove'),
      tone: 'danger',
    });
  }

  acceptConfirm(): void {
    const dlg = this.pendingConfirm();
    this.pendingConfirm.set(null);
    if (!dlg) return;
    const i = dlg.item;
    if (dlg.kind === 'publish') {
      this.run(i, this.queue.publishNow(i.id), liveT('studio.live.uploadStarted'));
      return;
    }
    if (dlg.kind === 'publish-keep-schedule') {
      this.run(i, this.queue.publishNow(i.id, true), 'Uploading now — YouTube will release it on schedule.');
      return;
    }
    if (dlg.kind === 'cancel') {
      this.run(i, this.queue.cancel(i.id), liveT('studio.live.cancelled'));
      return;
    }
    this.busyId.set(i.id);
    this.queue.remove(i.id).subscribe({
      next: () => {
        this.busyId.set(null);
        if (this.openId() === i.id) this.closeDrawer();
        this.board.update((b) => (b ? { ...b, items: b.items.filter((x) => x.id !== i.id) } : b));
        this.notify(liveT('studio.live.removedBoard'));
      },
      error: (e: Error) => {
        this.busyId.set(null);
        this.notify(e.message, 'err');
      },
    });
  }

  private run(i: PublishQueueItem, call: ReturnType<PublishQueueService['hold']>, message: string): void {
    this.busyId.set(i.id);
    call.subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.replace(updated);
        this.notify(updated.state === 'Waiting' && updated.errorCode === 'youtube-too-many-uploads'
          ? liveT('studio.live.allUploadSlotsBusyGoes')
          : message);
        this.load(true);
      },
      error: (e: Error) => {
        this.busyId.set(null);
        this.notify(e.message, 'err');
        this.load(true);
      },
    });
  }

  private replace(updated: PublishQueueItem): void {
    this.board.update((b) => (b ? { ...b, items: b.items.map((x) => (x.id === updated.id ? updated : x)) } : b));
    if (this.openId() === updated.id) this.fillForm(updated);
  }

  notify(text: string, kind: 'ok' | 'err' = 'ok'): void {
    this.toast.set({ text, kind });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), kind === 'err' ? 8000 : 4000);
  }

  // --- drawer ---

  open(i: PublishQueueItem): void {
    this.openId.set(i.id);
    this.playing.set(false);
    this.formError.set(null);
    this.categoryIdeas.set([]);
    this.slotIdeas.set([]);
    this.fillForm(i);
    if (i.canEdit) {
      this.suggestCategory();
      this.loadSlots();
    }
  }

  closeDrawer(): void {
    this.openId.set(null);
    this.form.set(null);
    this.playing.set(false);
  }

  private fillForm(i: PublishQueueItem): void {
    this.form.set({
      channelId: i.channelId,
      title: i.title,
      description: i.description,
      tagsText: i.tags.join(', '),
      categoryId: i.categoryId,
      privacy: i.privacy,
      madeForKids: i.madeForKids,
      notifySubscribers: i.notifySubscribers,
      firstComment: i.firstComment ?? '',
      scheduledLocal: i.scheduledAt ? toLocalInput(new Date(i.scheduledAt)) : '',
      mode: i.mode,
      notes: i.notes ?? '',
      removeThumbnail: false,
    });
  }

  patch<K extends keyof EditForm>(key: K, value: EditForm[K]): void {
    this.form.update((f) => (f ? { ...f, [key]: value } : f));
  }

  suggestCategory(): void {
    const f = this.form();
    const i = this.opened();
    if (!f || !i) return;
    this.queue.suggestCategory({ jobId: i.jobId, title: f.title, description: f.description, tags: this.formTags() }).subscribe({
      next: (list) => this.categoryIdeas.set(list),
      error: () => this.categoryIdeas.set([]),
    });
  }

  loadSlots(): void {
    const i = this.opened();
    const f = this.form();
    if (!i || !f) return;
    this.queue.slots(f.channelId, i.isVertical && (i.durationSeconds ?? 0) <= 180, 6).subscribe({
      next: (s) => this.slotIdeas.set(s),
      error: () => this.slotIdeas.set([]),
    });
  }

  pickSlot(slot: PublishSlot): void {
    this.patch('scheduledLocal', toLocalInput(new Date(slot.at)));
  }

  /** Saves the drawer; with `andSchedule`, a held/failed video goes back on the schedule too. */
  save(andSchedule = false): void {
    const i = this.opened();
    const f = this.form();
    if (!i || !f) return;

    const at = f.scheduledLocal ? fromLocalInput(f.scheduledLocal) : null;
    if (f.scheduledLocal && !at) {
      this.formError.set(liveT('studio.live.dateTimeCanTRead'));
      return;
    }
    if (andSchedule && !at) {
      this.formError.set(liveT('studio.live.pickWhenShouldGoOut'));
      return;
    }
    if (at && at.getTime() < Date.now() - 5 * 60_000) {
      this.formError.set(liveT('studio.live.timeHasPassedPickTime'));
      return;
    }

    const change: PublishQueueUpdate = {
      title: f.title.trim(),
      description: f.description,
      tags: this.formTags(),
      categoryId: f.categoryId,
      privacy: f.privacy,
      madeForKids: f.madeForKids,
      notifySubscribers: f.notifySubscribers,
      firstComment: f.firstComment.trim(),
      mode: f.mode,
      notes: f.notes,
      removeThumbnail: f.removeThumbnail,
    };
    if (f.channelId !== i.channelId) change.channelId = f.channelId;
    if (at && (!i.scheduledAt || at.getTime() !== Date.parse(i.scheduledAt))) change.scheduledAt = at.toISOString();

    this.saving.set(true);
    this.formError.set(null);
    this.queue.update(i.id, change).subscribe({
      next: (updated) => {
        if (andSchedule && updated.state !== 'Waiting') {
          this.queue.schedule(updated.id, at!.toISOString()).subscribe({
            next: (scheduled) => this.saved(scheduled, liveT('studio.live.scheduledP0', { p0: this.when(scheduled.scheduledAt!) })),
            error: (e: Error) => this.saveFailed(e),
          });
          return;
        }
        this.saved(updated, liveT('studio.live.saved5'));
      },
      error: (e: Error) => this.saveFailed(e),
    });
  }

  private saved(updated: PublishQueueItem, message: string): void {
    this.saving.set(false);
    this.replace(updated);
    this.notify(message);
  }

  private saveFailed(e: Error): void {
    this.saving.set(false);
    this.formError.set(e.message);
  }

  // --- add from exports ---

  openAdd(): void {
    this.addOpen.set(true);
    this.bulkResult.set(null);
    this.bulkError.set(null);
    this.picked.set(new Set());
    if (!this.bulkStartLocal()) {
      const start = new Date(Date.now() + 60 * 60_000);
      start.setMinutes(0, 0, 0);
      this.bulkStartLocal.set(toLocalInput(start));
    }
    this.candidatesLoading.set(true);
    this.queue.candidates().subscribe({
      next: (list) => {
        this.candidates.set(list);
        this.candidatesLoading.set(false);
      },
      error: (e: Error) => {
        this.bulkError.set(e.message);
        this.candidatesLoading.set(false);
      },
    });
  }

  togglePick(jobId: string): void {
    this.picked.update((set) => {
      const next = new Set(set);
      if (!next.delete(jobId)) {
        if (next.size >= 50) return set;
        next.add(jobId);
      }
      return next;
    });
  }

  pickAllShown(): void {
    const shown = this.shownCandidates().slice(0, 50).map((c) => c.jobId);
    const all = shown.every((id) => this.picked().has(id));
    this.picked.set(all ? new Set() : new Set(shown));
  }

  candidateThumb(c: PublishQueueCandidate): string | null {
    const at = Math.min(2, (c.durationSeconds ?? 4) / 3);
    return this.media.sign(`${environment.apiUrl}/api/youtube/render-jobs/${encodeURIComponent(c.jobId)}/frame?at=${at.toFixed(2)}&width=240`) ?? null;
  }

  submitBulk(): void {
    const jobIds = [...this.picked()];
    if (!jobIds.length || !this.bulkChannel()) return;
    const start = fromLocalInput(this.bulkStartLocal());
    if (this.bulkStrategy() === 'Interval' && !start) {
      this.bulkError.set(liveT('studio.live.pickWhenFirstOneGoes'));
      return;
    }

    this.bulkBusy.set(true);
    this.bulkError.set(null);
    this.queue.bulk({
      jobIds,
      channelId: this.bulkChannel(),
      strategy: this.bulkStrategy(),
      startAt: this.bulkStrategy() === 'Interval' && start ? start.toISOString() : null,
      intervalHours: this.bulkInterval(),
      timeZone: this.timeZone,
      mode: this.bulkMode(),
      privacy: this.bulkPrivacy(),
      madeForKids: this.bulkKids(),
      notifySubscribers: this.bulkNotify(),
      categoryId: this.bulkCategory(),
      titleSuffix: this.bulkSuffix().trim() || null,
      skipPublished: !this.showUsed(),
    }).subscribe({
      next: (result) => {
        this.bulkBusy.set(false);
        this.bulkResult.set(result);
        this.picked.set(new Set());
        this.load(true);
        if (result.failed === 0) {
          this.addOpen.set(false);
          this.notify(liveT('studio.live.p0VideoP1AddedBoard', { p0: result.started, p1: result.started === 1 ? '' : 's', p2: result.skipped ? `, ${result.skipped} skipped` : '' }));
        }
      },
      error: (e: Error) => {
        this.bulkBusy.set(false);
        this.bulkError.set(e.message);
      },
    });
  }

  candidateName(jobId: string): string {
    return this.candidates().find((c) => c.jobId === jobId)?.name ?? jobId;
  }

  private restorePrefs(): void {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const prefs = JSON.parse(raw) as { view?: BoardView; channel?: string };
      if (prefs.view === 'timeline' || prefs.view === 'columns' || prefs.view === 'week') this.view.set(prefs.view);
      if (typeof prefs.channel === 'string') this.channelFilter.set(prefs.channel);
    } catch {
      // Storage unavailable or unreadable: start with the defaults.
    }
  }
}

function isOpen(state: PublishQueueState): boolean {
  return state === 'Waiting' || state === 'Held' || state === 'Uploading';
}

function needsAttention(i: PublishQueueItem): boolean {
  return i.state === 'Failed' || (i.state === 'Waiting' && !!i.error);
}
