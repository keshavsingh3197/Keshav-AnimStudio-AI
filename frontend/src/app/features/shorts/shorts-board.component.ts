import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TimeoutError, catchError, finalize, of, timeout } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { isTerminal } from '../../core/models/api.models';
import {
  ShortRow, ShortsBulkResponse, ShortsGroup, ShortsOverview, groupShorts, isOnDrive, isOnYouTube, isReady,
} from '../../core/models/shorts.models';
import { GoogleDriveStatus, YouTubeChannel, isValidDriveFolderName } from '../../core/models/youtube.models';
import { ActivityService } from '../../core/services/activity.service';
import { ApiService } from '../../core/services/api.service';
import { ShortsService } from '../../core/services/shorts.service';
import { StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { TopicPickerComponent } from '../../shared/topic-picker.component';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate, videoIntlLocale } from '../../core/i18n/video.i18n';

type StatusFilter = 'all' | 'rendering' | 'ready' | 'needs-youtube' | 'needs-drive' | 'on-youtube' | 'failed';
type Panel = 'drive' | 'youtube' | null;

const STATUS_FILTERS: readonly { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'studio.video.shortsBoard.filter.all' },
  { id: 'rendering', label: 'studio.video.shortsBoard.filter.rendering' },
  { id: 'ready', label: 'studio.video.shortsBoard.filter.ready' },
  { id: 'needs-youtube', label: 'studio.video.shortsBoard.filter.needsYoutube' },
  { id: 'needs-drive', label: 'studio.video.shortsBoard.filter.needsDrive' },
  { id: 'on-youtube', label: 'studio.video.shortsBoard.filter.onYoutube' },
  { id: 'failed', label: 'studio.video.shortsBoard.filter.failed' },
];

/** Fast while something is moving, so progress reads live; slow otherwise, to pick up work started elsewhere. */
const BUSY_POLL_MS = 4000;
const IDLE_POLL_MS = 60000;

/** Large libraries: render in windows so 100k renders never means 100k DOM rows. */
const GROUPS_PAGE = 20;
const ROWS_PAGE = 50;
const ALERTS_COLLAPSED = 3;
const POOLS_COLLAPSED = 8;
const SEARCH_DEBOUNCE_MS = 250;

/**
 * Every short - grouped into the Auto Shorts batch it came from - with where each one has
 * gone, and bulk actions to send many at once: save to Google Drive, publish to YouTube,
 * download, retry. Used whole on the Shorts page, and narrowed to one project on that
 * project's Videos & Shorts tab.
 */
@Component({
  selector: 'app-shorts-board',
  standalone: true,
  imports: [FormsModule, RouterLink, TopicPickerComponent, LoadingStateComponent, UiMarkButtonComponent, UiEmptyStateComponent],
  templateUrl: './shorts-board.component.html',
  styleUrl: './shorts-board.component.css',
})
export class ShortsBoardComponent {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }

  private readonly shorts = inject(ShortsService);
  private readonly api = inject(ApiService);
  private readonly youtube = inject(YouTubePublishService);
  private readonly activity = inject(ActivityService);
  private readonly status = inject(StatusService);
  private readonly marks = inject(UiMarksService);

  /** Narrows the board to one project (the Videos & Shorts tab). */
  readonly projectId = input<string | null>(null);
  /** Opens (and scrolls to) this batch, e.g. from the Auto Shorts dialog's link. */
  readonly focusBatch = input<string | null>(null);
  /** The project tab's tighter version: no stock tiles for other projects, fewer batches open. */
  readonly compact = input(false);

  readonly statusFilters = STATUS_FILTERS;
  readonly Math = Math;
  readonly overview = signal<ShortsOverview | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  // --- filters
  readonly scope = signal<'shorts' | 'all'>('shorts');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly projectFilter = signal<string>('');
  readonly markedOnly = signal(false);
  readonly sortBy = signal<'newest' | 'oldest' | 'title' | 'longest'>('newest');
  /** What is typed; `search` follows it after a pause so each keystroke doesn't re-filter everything. */
  readonly searchText = signal('');
  readonly search = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly markedCount = computed(() =>
    (this.overview()?.shorts ?? []).filter((r) => this.marks.hasAnyMark('shorts-board', r.job.jobId)).length);

  readonly hasActiveFilters = computed(() =>
    this.statusFilter() !== 'all'
    || this.projectFilter().length > 0
    || this.markedOnly()
    || this.searchText().trim().length > 0
    || this.sortBy() !== 'newest');

  readonly projects = computed(() => {
    const seen = new Map<string, string>();
    for (const r of this.overview()?.shorts ?? []) seen.set(r.job.projectId, r.projectName);
    return [...seen.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly rows = computed(() => {
    const f = this.statusFilter();
    const project = this.projectFilter();
    const marked = this.markedOnly();
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (this.overview()?.shorts ?? []).filter((r) => {
      if (project && r.job.projectId !== project) return false;
      if (marked && !this.marks.hasAnyMark('shorts-board', r.job.jobId)) return false;
      if (!this.matches(r, f)) return false;
      const text = `${r.job.name ?? ''} ${r.job.batchName ?? ''} ${r.projectName}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  });

  /** One pass over the data for all chip counts (not one pass per chip). */
  readonly filterCounts = computed(() => {
    const all = this.overview()?.shorts ?? [];
    const counts = {} as Record<StatusFilter, number>;
    for (const f of STATUS_FILTERS) counts[f.id] = 0;
    for (const r of all) for (const f of STATUS_FILTERS) if (this.matches(r, f.id)) counts[f.id]++;
    return counts;
  });

  readonly groups = computed(() => {
    const sort = this.sortBy();
    const grouped = groupShorts(this.rows());
    const compareRows = (a: ShortRow, b: ShortRow) => {
      if (sort === 'oldest') return (a.job.createdAt ?? '').localeCompare(b.job.createdAt ?? '');
      if (sort === 'title') return (a.job.name || 'Short').localeCompare(b.job.name || 'Short', undefined, { sensitivity: 'base' });
      if (sort === 'longest') return (b.job.outputDurationSeconds ?? 0) - (a.job.outputDurationSeconds ?? 0);
      return (b.job.createdAt ?? '').localeCompare(a.job.createdAt ?? '');
    };
    const withSortedRows = grouped.map((g) => ({ ...g, rows: [...g.rows].sort(compareRows) }));
    return withSortedRows.sort((a, b) => {
      if (sort === 'oldest') return (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
      if (sort === 'title') return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      if (sort === 'longest') {
        const durA = Math.max(0, ...a.rows.map((r) => r.job.outputDurationSeconds ?? 0));
        const durB = Math.max(0, ...b.rows.map((r) => r.job.outputDurationSeconds ?? 0));
        return durB - durA;
      }
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });
  });

  /** How many batches are drawn; "Show more" raises it. */
  readonly groupLimit = signal(GROUPS_PAGE);
  readonly visibleGroups = computed(() => this.groups().slice(0, this.groupLimit()));
  readonly hiddenGroups = computed(() => Math.max(0, this.groups().length - this.groupLimit()));
  readonly rowLimits = signal<Record<string, number>>({});

  /** Per-batch counts, computed once per data change and only for the batches on screen. */
  readonly stats = computed(() => {
    const map = new Map<string, { ready: number; rendering: number; failed: number; youtube: number; drive: number }>();
    for (const g of this.visibleGroups()) {
      const s = { ready: 0, rendering: 0, failed: 0, youtube: 0, drive: 0 };
      for (const r of g.rows) {
        if (isReady(r)) s.ready++;
        if (!isTerminal(r.job.status)) s.rendering++;
        if (r.job.status === 'Failed') s.failed++;
        if (isOnYouTube(r)) s.youtube++;
        if (isOnDrive(r)) s.drive++;
      }
      map.set(g.key, s);
    }
    return map;
  });

  readonly alertsOpen = signal(false);
  readonly poolsOpen = signal(false);
  readonly alerts = computed(() => {
    const list = this.overview()?.alerts ?? [];
    const project = this.projectId();
    return project ? list.filter((a) => !a.projectId || a.projectId === project) : list;
  });
  readonly shownAlerts = computed(() => this.alertsOpen() ? this.alerts() : this.alerts().slice(0, ALERTS_COLLAPSED));

  /** Projects that need attention (out of stock) come first; the rest can be expanded. */
  readonly sortedPools = computed(() => {
    const pools = [...(this.overview()?.pools ?? [])];
    const stock = (p: { unusedVideos: number; unusedImages: number }) => p.unusedVideos + p.unusedImages;
    return pools.sort((a, b) => stock(a) - stock(b) || a.projectName.localeCompare(b.projectName));
  });
  readonly shownPools = computed(() => this.poolsOpen() ? this.sortedPools() : this.sortedPools().slice(0, POOLS_COLLAPSED));
  // --- selection
  readonly selected = signal<ReadonlySet<string>>(new Set());
  readonly selectedRows = computed(() => (this.overview()?.shorts ?? []).filter((r) => this.selected().has(r.job.jobId)));
  readonly selectedReady = computed(() => this.selectedRows().filter(isReady));
  readonly selectedFailed = computed(() => this.selectedRows().filter((r) => r.job.status === 'Failed' || r.job.status === 'Cancelled'));
  readonly selectedForDrive = computed(() => this.selectedRows().filter((r) => !isTerminal(r.job.status) || isReady(r)));

  /** Batches the user has opened or closed; the rest follow the default (newest few open). */
  private readonly toggled = signal<ReadonlySet<string>>(new Set());

  /** The last bulk action's word on each render, shown on its row until the next action. */
  readonly results = signal<Record<string, { ok: boolean; skipped: boolean; message: string }>>({});

  // --- bulk panels
  readonly panel = signal<Panel>(null);
  readonly working = signal(false);

  readonly drives = signal<GoogleDriveStatus[] | null>(null);
  readonly driveBusy = signal(false);
  readonly driveConnectError = signal<string | null>(null);
  readonly driveStatusSummary = computed(() => {
    const list = this.drives();
    if (list === null) return { kind: 'loading' as const, label: this.tr('studio.video.shortsBoard.drive.checking'), drive: null as GoogleDriveStatus | null };
    const healthy = list.find((d) => d.connected && !d.needsReconnect);
    if (healthy) return { kind: 'ok' as const, label: healthy.accountEmail || healthy.accountName || this.tr('studio.video.shortsBoard.drive.connected'), drive: healthy };
    const expired = list.find((d) => d.connected && d.needsReconnect);
    if (expired) return { kind: 'reconnect' as const, label: expired.accountEmail || expired.accountName || 'Google Drive', drive: expired };
    return { kind: 'missing' as const, label: this.tr('studio.video.shortsBoard.drive.notConnected'), drive: null as GoogleDriveStatus | null };
  });
  readonly driveChannelId = signal('');
  readonly driveTarget = computed(() => (this.drives() ?? []).find((d) => (d.channelId ?? '') === this.driveChannelId()) ?? null);
  readonly driveFolder = signal('');
  readonly topicId = signal<string | null>(null);
  readonly driveFolders = signal<string[]>([]);
  readonly driveAgain = signal(false);
  readonly driveFolderError = computed(() => {
    const name = this.driveFolder().trim();
    return name && !isValidDriveFolderName(name) ? this.tr('studio.video.shortsBoard.drive.folderRule') : null;
  });

  readonly channels = signal<YouTubeChannel[] | null>(null);
  readonly ytChannelId = signal('');
  readonly ytPrivacy = signal<'public' | 'unlisted' | 'private'>('private');
  readonly ytMadeForKids = signal(false);
  readonly ytShortsTag = signal(true);
  readonly ytDescription = signal('');
  readonly ytSkipPublished = signal(true);

  private timer: ReturnType<typeof setTimeout> | null = null;
  private loadInFlight = false;
  /** The batch already scrolled to, so a refresh doesn't keep yanking the page back. */
  private scrolledTo: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => { this.stopTimer(); if (this.searchTimer !== null) clearTimeout(this.searchTimer); });

    this.loadDriveConnections();

    // Reload whenever what is asked for changes.
    effect(() => {
      this.projectId();
      this.scope();
      untracked(() => this.load());
    });

    // A new filter starts from the top again.
    effect(() => {
      this.statusFilter(); this.projectFilter(); this.search(); this.markedOnly(); this.sortBy();
      untracked(() => { this.groupLimit.set(GROUPS_PAGE); this.rowLimits.set({}); });
    });
  }

  resetFilters(): void {
    if (this.searchTimer !== null) clearTimeout(this.searchTimer);
    this.searchText.set('');
    this.search.set('');
    this.statusFilter.set('all');
    this.projectFilter.set('');
    this.markedOnly.set(false);
    this.sortBy.set('newest');
  }

  onSearch(value: string): void {
    this.searchText.set(value);
    if (this.searchTimer !== null) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.search.set(value), SEARCH_DEBOUNCE_MS);
  }

  showMoreGroups(): void { this.groupLimit.update((n) => n + GROUPS_PAGE); }
  showAllGroups(): void { this.groupLimit.set(this.groups().length); }

  visibleRows(group: ShortsGroup): ShortRow[] {
    const n = this.rowLimits()[group.key] ?? ROWS_PAGE;
    return group.rows.length > n ? group.rows.slice(0, n) : group.rows;
  }

  hiddenRows(group: ShortsGroup): number {
    return Math.max(0, group.rows.length - (this.rowLimits()[group.key] ?? ROWS_PAGE));
  }

  showMoreRows(group: ShortsGroup, all = false): void {
    this.rowLimits.update((m) => ({ ...m, [group.key]: all ? group.rows.length : (m[group.key] ?? ROWS_PAGE) + ROWS_PAGE }));
  }

  /** Opens every shown batch, or folds them all away. */
  setAllOpen(open: boolean): void {
    this.toggled.set(new Set(this.visibleGroups().filter((g, i) => this.isOpen(g, i) !== open).map((g) => g.key)));
  }
  load(silent = false): void {
    if (this.loadInFlight && silent) return;
    this.loadInFlight = true;
    this.stopTimer();
    if (!silent && !this.overview()) this.loading.set(true);
    this.shorts.overview(this.projectId(), this.scope(), { silent }).pipe(
      // A stalled request shows the error and Try again rather than "Loading" for ever.
      timeout(30000),
      catchError((err: unknown) => {
        this.loadError.set(err instanceof ApiFailure ? err.message
          : err instanceof TimeoutError ? this.tr('studio.video.shortsBoard.err.timeout')
          : this.tr('studio.video.shortsBoard.err.load'));
        return of(null);
      }),
      finalize(() => {
        this.loadInFlight = false;
        this.loading.set(false);
      }),
    ).subscribe((o) => {
      if (o) {
        this.overview.set(o);
        this.loadError.set(null);
        // Selections of renders that are gone are dropped.
        const ids = new Set(o.shorts.map((r) => r.job.jobId));
        this.selected.update((s) => new Set([...s].filter((id) => ids.has(id))));
        this.scrollToFocus();
      }
      this.schedule();
    });
  }

  loadDriveConnections(): void {
    this.youtube.driveConnections().pipe(timeout(15000), catchError(() => of(null))).subscribe((list) => {
      if (!list) return;
      this.drives.set(list);
      const first = list.find((d) => d.connected && !d.needsReconnect);
      if (first && !this.driveChannelId()) {
        this.driveChannelId.set(first.channelId ?? '');
      }
    });
  }

  connectDrive(channelId?: string | null): void {
    if (this.driveBusy()) return;
    this.driveBusy.set(true);
    this.driveConnectError.set(null);
    const returnPath = this.projectId() ? `/projects/${this.projectId()}/shorts` : '/shorts';
    this.youtube.startDriveConnect(returnPath, channelId ?? null).subscribe({
      next: (url) => {
        if (!url.startsWith('https://accounts.google.com/')) {
          this.driveBusy.set(false);
          this.driveConnectError.set(this.tr('studio.video.shortsBoard.err.signInUrl'));
          return;
        }
        window.location.assign(url);
      },
      error: (err: unknown) => {
        this.driveBusy.set(false);
        this.driveConnectError.set(err instanceof Error ? err.message : this.tr('studio.video.shortsBoard.err.signIn'));
      },
    });
  }

  // --- groups

  isOpen(group: ShortsGroup, index: number): boolean {
    const byDefault = group.key === `batch:${this.focusBatch()}` || index < (this.compact() ? 1 : 3);
    return this.toggled().has(group.key) ? !byDefault : byDefault;
  }

  toggleGroup(group: ShortsGroup): void {
    this.toggled.update((s) => {
      const next = new Set(s);
      if (next.has(group.key)) next.delete(group.key); else next.add(group.key);
      return next;
    });
  }

  groupStats(group: ShortsGroup): { ready: number; rendering: number; failed: number; youtube: number; drive: number } {
    return this.stats().get(group.key) ?? { ready: 0, rendering: 0, failed: 0, youtube: 0, drive: 0 };
  }

  // --- selection

  isSelected(row: ShortRow): boolean {
    return this.selected().has(row.job.jobId);
  }

  toggleRow(row: ShortRow): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (next.has(row.job.jobId)) next.delete(row.job.jobId); else next.add(row.job.jobId);
      return next;
    });
  }

  groupSelection(group: ShortsGroup): 'all' | 'some' | 'none' {
    const n = group.rows.filter((r) => this.selected().has(r.job.jobId)).length;
    return n === 0 ? 'none' : n === group.rows.length ? 'all' : 'some';
  }

  toggleGroupSelection(group: ShortsGroup): void {
    const on = this.groupSelection(group) !== 'all';
    this.selected.update((s) => {
      const next = new Set(s);
      for (const r of group.rows) { if (on) next.add(r.job.jobId); else next.delete(r.job.jobId); }
      return next;
    });
  }

  /** Selects every shown short that still needs the given step. */
  selectNeeding(what: 'youtube' | 'drive' | 'failed'): void {
    const ids = this.rows().filter((r) =>
      what === 'failed' ? r.job.status === 'Failed' : isReady(r) && !(what === 'youtube' ? isOnYouTube(r) : isOnDrive(r)))
      .map((r) => r.job.jobId);
    this.selected.set(new Set(ids));
  }

  clearSelection(): void {
    this.selected.set(new Set());
    this.panel.set(null);
  }

  // --- bulk actions

  openPanel(p: Panel): void {
    this.panel.set(this.panel() === p ? null : p);
    if (p === 'drive') {
      this.youtube.driveConnections().pipe(timeout(15000), catchError(() => of([] as GoogleDriveStatus[]))).subscribe((list) => {
        this.drives.set(list);
        const first = list.find((d) => d.connected && !d.needsReconnect);
        if (first) this.pickDrive(first.channelId ?? '');
      });
    }
    if (p === 'youtube' && this.channels() === null) {
      this.youtube.status().pipe(catchError(() => of(null))).subscribe((s) => {
        const list = s?.channels ?? [];
        this.channels.set(list);
        const first = list.find((c) => !c.needsReconnect);
        if (first) this.ytChannelId.set(first.channelId);
      });
    }
  }

  pickDrive(channelId: string): void {
    this.driveChannelId.set(channelId);
    this.driveFolder.set('');
    this.driveFolders.set([]);
    const d = this.driveTarget();
    if (!d?.connected || d.needsReconnect) return;
    this.youtube.driveFolders(channelId || null).pipe(catchError(() => of([] as string[])))
      .subscribe((f) => { if (this.driveChannelId() === channelId) this.driveFolders.set(f); });
  }

  saveToDrive(): void {
    const ids = this.selectedForDrive().map((r) => r.job.jobId);
    const d = this.driveTarget();
    if (ids.length === 0 || !d?.connected || d.needsReconnect || this.driveFolderError() || this.working()) return;
    this.working.set(true);
    this.status.run(
      this.shorts.saveToDrive({ jobIds: ids, channelId: this.driveChannelId() || null, folderName: this.driveFolder(), topicId: this.topicId(), again: this.driveAgain() })
        .pipe(finalize(() => this.working.set(false))),
      (res) => {
        this.afterBulk(res, this.tr('studio.video.shortsBoard.bulk.savedToDrive'));
        this.activity.resumeServerWork();
      },
    );
  }

  publishToYouTube(): void {
    const ids = this.selectedReady().map((r) => r.job.jobId);
    if (ids.length === 0 || !this.ytChannelId() || this.working()) return;
    this.working.set(true);
    this.status.run(
      this.shorts.publishToYouTube({
        jobIds: ids,
        channelId: this.ytChannelId(),
        privacy: this.ytPrivacy(),
        madeForKids: this.ytMadeForKids(),
        titleSuffix: this.ytShortsTag() ? '#shorts' : null,
        description: this.ytDescription().trim() || null,
        skipPublished: this.ytSkipPublished(),
      }).pipe(finalize(() => this.working.set(false))),
      (res) => {
        this.afterBulk(res, this.tr('studio.video.shortsBoard.bulk.queuedYoutube'));
        this.activity.resumeYouTubeUploads();
      },
    );
  }

  retry(): void {
    const ids = this.selectedFailed().map((r) => r.job.jobId);
    if (ids.length === 0 || this.working()) return;
    this.working.set(true);
    this.status.run(
      this.shorts.retry(ids).pipe(finalize(() => this.working.set(false))),
      (res) => {
        this.afterBulk(res, this.tr('studio.video.shortsBoard.bulk.backInQueue'));
        this.activity.resumeServerWork();
      },
    );
  }

  readonly checkingDrive = signal(false);

  /**
   * Checks every "On Drive" copy against Drive itself and files older copies into
   * project / day / batch folders, so what the page says matches what Drive shows.
   */
  checkDrive(): void {
    if (this.checkingDrive()) return;
    this.checkingDrive.set(true);
    this.status.run(
      this.shorts.checkDrive(true).pipe(finalize(() => this.checkingDrive.set(false))),
      (res) => {
        const parts = [this.tr('studio.video.shortsBoard.check.checked', { checked: res.checked, present: res.present })];
        if (res.moved) parts.push(this.tr('studio.video.shortsBoard.check.moved', { n: res.moved }));
        if (res.missing) parts.push(this.tr('studio.video.shortsBoard.check.missing', { n: res.missing }));
        if (res.failed) parts.push(this.tr('studio.video.shortsBoard.check.failed', { n: res.failed }) + (res.error ? ` (${res.error})` : ''));
        this.status.notify([parts.join(' · ')]);
        this.loadDriveConnections();
        this.load();
      },
    );
  }

  /** One download per ready short, a moment apart so the browser doesn't fold them into one. */
  download(): void {
    this.selectedReady().forEach((r, k) => setTimeout(() => {
      const a = document.createElement('a');
      a.href = this.api.downloadUrl(r.job.jobId);
      a.rel = 'noopener';
      a.click();
    }, k * 700));
  }

  downloadUrl(row: ShortRow): string {
    return this.api.downloadUrl(row.job.jobId);
  }

  // --- row display

  seconds(row: ShortRow): number | null {
    return row.job.outputDurationSeconds ?? row.job.diagnostics?.outputDurationSeconds ?? null;
  }

  aspect(row: ShortRow): string {
    const { width: w, height: h } = row.job;
    if (!w || !h) return '';
    return w < h ? '9:16' : w === h ? '1:1' : '16:9';
  }

  renderState(row: ShortRow): { label: string; tone: 'ok' | 'warn' | 'err' | 'busy' | 'muted'; percent: number | null } {
    const s = row.job.status;
    if (s === 'Completed') return { label: this.tr('studio.video.shortsBoard.state.ready'), tone: 'ok', percent: null };
    if (s === 'CompletedWithWarnings') return { label: this.tr('studio.video.shortsBoard.state.readyWarn'), tone: 'warn', percent: null };
    if (s === 'Failed') return { label: this.tr('studio.video.shortsBoard.state.failed'), tone: 'err', percent: null };
    if (s === 'Cancelled') return { label: this.tr('studio.video.shortsBoard.state.cancelled'), tone: 'muted', percent: null };
    if (s === 'Pending') return { label: this.tr('studio.video.shortsBoard.state.queued'), tone: 'busy', percent: null };
    return { label: this.tr('studio.video.shortsBoard.state.rendering', { pct: Math.round(row.job.progress ?? 0) }), tone: 'busy', percent: Math.round(row.job.progress ?? 0) };
  }

  driveState(row: ShortRow): { label: string; tone: 'ok' | 'warn' | 'err' | 'busy' | 'muted'; url: string | null; title: string } {
    const d = row.drive;
    if (!d) return { label: '—', tone: 'muted', url: null, title: this.tr('studio.video.shortsBoard.drive.notOnDrive') };
    switch (d.state) {
      case 'Sending': return { label: this.tr('studio.video.shortsBoard.drive.copying'), tone: 'busy', url: null, title: this.tr('studio.video.shortsBoard.drive.copyingTo', { folder: d.folderName }) };
      case 'WaitingForRender': return { label: this.tr('studio.video.shortsBoard.drive.afterRender'), tone: 'busy', url: null, title: this.tr('studio.video.shortsBoard.drive.copiesAfter', { folder: d.folderName }) };
      case 'Failed': return { label: this.tr('studio.video.shortsBoard.state.failed'), tone: 'err', url: null, title: d.error || this.tr('studio.video.shortsBoard.drive.copyFailed') };
      case 'Missing': return { label: this.tr('studio.video.shortsBoard.drive.gone'), tone: 'err', url: null, title: d.error || this.tr('studio.video.shortsBoard.drive.deletedSince') };
      default: return { label: this.tr('studio.video.shortsBoard.drive.onDrive'), tone: 'ok', url: d.driveUrl, title: this.tr('studio.video.shortsBoard.drive.inFolder', { folder: d.folderName }) };
    }
  }

  youtubeState(row: ShortRow): { label: string; tone: 'ok' | 'warn' | 'err' | 'busy' | 'muted'; url: string | null; title: string } {
    const y = row.youtube;
    if (!y) return { label: '—', tone: 'muted', url: null, title: this.tr('studio.video.shortsBoard.yt.notOn') };
    switch (y.state) {
      case 'Published': return { label: y.privacy && y.privacy !== 'public' ? this.tr('studio.video.shortsBoard.yt.onPrivacy', { privacy: y.privacy }) : this.tr('studio.video.shortsBoard.yt.on'), tone: 'ok', url: y.videoUrl, title: y.channelTitle ?? '' };
      case 'Queued': return { label: this.tr('studio.video.shortsBoard.yt.waiting'), tone: 'busy', url: null, title: this.tr('studio.video.shortsBoard.yt.waitingTo', { channel: y.channelTitle }) };
      case 'Uploading': return { label: this.tr('studio.video.shortsBoard.yt.uploading', { pct: y.percent }), tone: 'busy', url: null, title: this.tr('studio.video.shortsBoard.yt.uploadingTo', { channel: y.channelTitle }) };
      default: return { label: this.tr('studio.video.shortsBoard.state.failed'), tone: 'err', url: null, title: y.error || this.tr('studio.video.shortsBoard.yt.uploadFailed') };
    }
  }

  when(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString(videoIntlLocale(this.uiLocale.locale()), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  runTime(seconds: number | null): string {
    if (seconds === null || !Number.isFinite(seconds)) return '';
    const s = Math.round(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // --- internals

  private scrollToFocus(): void {
    const batch = this.focusBatch();
    if (!batch || this.scrolledTo === batch) return;
    this.scrolledTo = batch;
    setTimeout(() => document.getElementById(`batch:${batch}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  private matches(r: ShortRow, f: StatusFilter): boolean {
    switch (f) {
      case 'rendering': return !isTerminal(r.job.status);
      case 'ready': return isReady(r);
      case 'needs-youtube': return isReady(r) && !isOnYouTube(r);
      case 'needs-drive': return isReady(r) && !isOnDrive(r);
      case 'on-youtube': return isOnYouTube(r);
      case 'failed': return r.job.status === 'Failed' || r.drive?.state === 'Failed' || r.drive?.state === 'Missing' || r.youtube?.state === 'Failed';
      default: return true;
    }
  }

  private afterBulk(res: ShortsBulkResponse, verb: string): void {
    const map: Record<string, { ok: boolean; skipped: boolean; message: string }> = {};
    for (const r of res.results) map[r.jobId] = { ok: r.ok, skipped: r.skipped, message: r.message };
    this.results.set(map);
    const parts = [this.tr('studio.video.shortsBoard.bulk.started', { n: res.started, verb })];
    if (res.skipped) parts.push(this.tr('studio.video.shortsBoard.bulk.skipped', { n: res.skipped }));
    if (res.failed) parts.push(this.tr('studio.video.shortsBoard.bulk.refused', { n: res.failed }));
    this.status.notify([parts.join(' · ')]);
    this.panel.set(null);
    this.load();
  }

  private busy(): boolean {
    return (this.overview()?.shorts ?? []).some((r) =>
      !isTerminal(r.job.status)
      || r.drive?.state === 'Sending' || r.drive?.state === 'WaitingForRender'
      || r.youtube?.state === 'Queued' || r.youtube?.state === 'Uploading');
  }

  private schedule(): void {
    this.stopTimer();
    // A hidden tab doesn't poll; it refreshes once when it is looked at again.
    this.timer = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) { this.waitForVisible(); return; }
      this.load(true);
    }, this.busy() ? BUSY_POLL_MS : IDLE_POLL_MS);
  }

  private waitForVisible(): void {
    const onVisible = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', onVisible); this.load(true); } };
    document.addEventListener('visibilitychange', onVisible);
  }

  private stopTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
