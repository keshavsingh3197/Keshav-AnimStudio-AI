import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ServerLogEntry, ServerLogFileItem } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { LocaleService } from '../../core/services/locale.service';
import { AppLogEntry, StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';

export type ClientSeverity = 'ALL' | 'INFO' | 'WARN' | 'ERROR';

const LINE_LIMITS = [100, 250, 500, 1000] as const;
const AUTO_TAIL_MS = 5_000;

@Component({
  selector: 'app-logs',
  imports: [
    FormsModule,
    LoadingStateComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    UiPaginationComponent,
  ],
  templateUrl: './app-logs.component.html',
  styles: [`
    .filter-chip {
      padding: 0.34rem 0.72rem;
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      border-radius: 99px;
      background: var(--surface-2);
      color: var(--muted);
      border: 1px solid var(--border);
      box-shadow: none;
      transition: all 0.15s ease;
    }
    .filter-chip:hover:not(:disabled) {
      color: var(--text);
      border-color: var(--border-bright);
      background: var(--surface-3);
      transform: none;
      box-shadow: none;
    }
    .filter-chip.active {
      background: rgba(108, 140, 255, 0.16);
      color: var(--brand-bright);
      border-color: var(--brand);
      box-shadow: 0 0 12px rgba(108, 140, 255, 0.2);
    }
    .filter-chip[data-level="ERROR"].active {
      background: var(--err-dim);
      color: var(--err);
      border-color: color-mix(in oklab, var(--err) 55%, transparent);
      box-shadow: 0 0 12px rgba(244, 67, 80, 0.2);
    }
    .filter-chip[data-level="WARN"].active {
      background: var(--warn-dim);
      color: var(--warn);
      border-color: color-mix(in oklab, var(--warn) 55%, transparent);
      box-shadow: 0 0 12px rgba(245, 158, 11, 0.2);
    }
    .filter-chip[data-level="INFO"].active {
      background: var(--ok-dim);
      color: var(--ok);
      border-color: color-mix(in oklab, var(--ok) 55%, transparent);
      box-shadow: 0 0 12px rgba(34, 211, 107, 0.2);
    }
    .filter-chip.mark-chip.active {
      background: var(--warn-dim);
      color: var(--warn);
      border-color: color-mix(in oklab, var(--warn) 52%, transparent);
      box-shadow: none;
    }
    .logs-kpi-btn {
      text-align: left;
      cursor: pointer;
      width: 100%;
      font: inherit;
      color: inherit;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }
    .logs-kpi-btn:hover {
      border-color: var(--border-bright);
      transform: none;
    }
    .logs-kpi-btn.is-active {
      border-color: var(--brand);
      box-shadow: 0 0 0 2px var(--brand-subtle);
    }
    .logs-kpi-btn[data-level="INFO"].is-active {
      border-color: var(--ok);
      box-shadow: 0 0 0 2px var(--ok-dim);
    }
    .logs-kpi-btn[data-level="WARN"].is-active {
      border-color: var(--warn);
      box-shadow: 0 0 0 2px var(--warn-dim);
    }
    .logs-kpi-btn[data-level="ERROR"].is-active {
      border-color: var(--err);
      box-shadow: 0 0 0 2px var(--err-dim);
    }
    .logs-search-box {
      position: relative;
      flex: 1 1 240px;
      min-width: 180px;
    }
    .logs-search-box input {
      padding-right: 2.1rem;
    }
    .logs-search-clear {
      position: absolute;
      right: 0.35rem;
      top: 50%;
      transform: translateY(-50%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.5rem;
      height: 1.5rem;
      padding: 0;
      border-radius: 5px;
      border: 0;
      background: transparent;
      color: var(--muted);
      font-size: 0.76rem;
      box-shadow: none;
      cursor: pointer;
    }
    .logs-search-clear:hover {
      background: var(--ov-2);
      color: var(--text);
      transform: translateY(-50%);
      box-shadow: none;
    }
    .logs-console-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 0.65rem 1rem;
      background: color-mix(in srgb, var(--surface-2) 85%, #000);
      border-bottom: 1px solid var(--border);
      font-size: 0.78rem;
    }
    .logs-dots {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .logs-dots i {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      display: inline-block;
      opacity: 0.75;
    }
    .logs-row-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      white-space: nowrap;
    }
    .logs-copy-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 1.75rem;
      padding: 0 0.45rem;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--muted);
      font-size: 0.74rem;
      font-weight: 650;
      box-shadow: none;
      cursor: pointer;
    }
    .logs-copy-btn:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }
    .logs-copy-btn.copied {
      color: var(--ok);
      border-color: color-mix(in srgb, var(--ok) 45%, transparent);
      background: var(--ok-dim);
    }
    .logs-pager-wrap {
      padding: 0 1rem 0.9rem;
    }
    .logs-tail-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.34rem 0.72rem;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      font-size: 0.76rem;
      font-weight: 700;
      box-shadow: none;
      cursor: pointer;
    }
    .logs-tail-pill.active {
      background: var(--ok-dim);
      border-color: color-mix(in oklab, var(--ok) 50%, transparent);
      color: var(--ok);
    }
    .logs-tail-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
  `],
})
export class AppLogsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly marks = inject(UiMarksService);
  private readonly destroyRef = inject(DestroyRef);
  readonly status = inject(StatusService);
  protected readonly locale = inject(LocaleService);

  readonly lineLimits = LINE_LIMITS;

  /** Log level chip/pill text in the UI language (the level values themselves are unchanged). */
  levelLabel(level: string): string {
    switch (level) {
      case 'ALL': return this.locale.t('studio.logs.level.all');
      case 'INFO': return this.locale.t('studio.logs.level.info');
      case 'WARN': return this.locale.t('studio.logs.level.warn');
      case 'ERROR': return this.locale.t('studio.logs.level.error');
      default: return level;
    }
  }
  readonly activeTab = signal<'server' | 'client'>('server');

  // Server log state
  readonly loadingServer = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly files = signal<ServerLogFileItem[]>([]);
  readonly selectedFile = signal<string>('');
  readonly levelFilter = signal<string>('ALL');
  readonly categoryFilter = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly maxLines = signal<number>(250);
  readonly autoTail = signal<boolean>(false);
  readonly markedOnly = signal<boolean>(false);
  readonly serverEntries = signal<ServerLogEntry[]>([]);
  readonly serverPage = signal<number>(1);
  readonly serverPageSize = signal<number>(50);

  // Client log state
  readonly clientLevelFilter = signal<ClientSeverity>('ALL');
  readonly clientPage = signal<number>(1);
  readonly clientPageSize = signal<number>(50);

  readonly copiedKey = signal<string | null>(null);

  private tailTimer: ReturnType<typeof setInterval> | null = null;

  readonly categories = computed<readonly { name: string; count: number }[]>(() => {
    const counts = new Map<string, number>();
    for (const e of this.serverEntries()) {
      const cat = e.category || '(none)';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly filteredServerEntries = computed<ServerLogEntry[]>(() => {
    const cat = this.categoryFilter();
    const onlyMarked = this.markedOnly();
    const q = this.searchQuery().trim().toLowerCase();
    return this.serverEntries().filter((e) => {
      if (cat !== 'ALL' && (e.category || '(none)') !== cat) return false;
      if (onlyMarked && !this.marks.hasAnyMark('app-logs', this.serverLineKey(e))) return false;
      if (q) {
        const hay = `${e.timestamp} ${e.level} ${e.category} ${e.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedServerEntries = computed<ServerLogEntry[]>(() => {
    const all = this.filteredServerEntries();
    const size = this.serverPageSize();
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.serverPage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly serverMarkedCount = computed(() =>
    this.serverEntries().filter((e) => this.marks.hasAnyMark('app-logs', this.serverLineKey(e))).length
  );

  readonly filteredClientLogs = computed<AppLogEntry[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sev = this.clientLevelFilter();
    const onlyMarked = this.markedOnly();
    return this.status.logEntries().filter((item) => {
      if (sev !== 'ALL' && this.clientSeverity(item) !== sev) return false;
      if (onlyMarked && !this.marks.hasAnyMark('app-logs', this.clientLineKey(item))) return false;
      if (q && !item.message.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  readonly pagedClientLogs = computed<AppLogEntry[]>(() => {
    const all = this.filteredClientLogs();
    const size = this.clientPageSize();
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.clientPage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly clientMarkedCount = computed(() =>
    this.status.logEntries().filter((e) => this.marks.hasAnyMark('app-logs', this.clientLineKey(e))).length
  );

  readonly activeMarkedCount = computed(() =>
    this.activeTab() === 'server' ? this.serverMarkedCount() : this.clientMarkedCount()
  );

  readonly hasServerFilters = computed(
    () =>
      this.levelFilter() !== 'ALL' ||
      this.categoryFilter() !== 'ALL' ||
      this.markedOnly() ||
      this.searchQuery().trim().length > 0
  );

  readonly hasClientFilters = computed(
    () =>
      this.clientLevelFilter() !== 'ALL' ||
      this.markedOnly() ||
      this.searchQuery().trim().length > 0
  );

  readonly serverStats = computed(() => {
    const entries = this.serverEntries();
    let errors = 0;
    let warnings = 0;
    let info = 0;
    for (const e of entries) {
      if (e.level === 'ERROR') errors++;
      else if (e.level === 'WARN') warnings++;
      else info++;
    }
    return { total: entries.length, errors, warnings, info };
  });

  ngOnInit(): void {
    this.loadServerLogs();
    this.destroyRef.onDestroy(() => this.stopAutoTail());
  }

  loadServerLogs(silent = false): void {
    if (!silent) {
      this.loadingServer.set(true);
    }
    this.serverError.set(null);

    const lvl = this.levelFilter() === 'ALL' ? undefined : this.levelFilter();
    const q = this.searchQuery().trim() || undefined;
    const file = this.selectedFile() || undefined;

    this.api
      .serverLogs({
        file,
        level: lvl,
        search: q,
        lines: this.maxLines(),
      })
      .subscribe({
        next: (res) => {
          this.loadingServer.set(false);
          this.files.set(res.files);
          if (res.activeFile && !this.selectedFile()) {
            this.selectedFile.set(res.activeFile);
          }
          this.serverEntries.set(res.entries);
          if (
            this.categoryFilter() !== 'ALL' &&
            !res.entries.some((e) => (e.category || '(none)') === this.categoryFilter())
          ) {
            this.categoryFilter.set('ALL');
          }
        },
        error: (err) => {
          this.loadingServer.set(false);
          if (!silent || this.serverEntries().length === 0) {
            this.serverError.set(
              err?.error?.message ?? this.locale.t('studio.logs.loadFailed')
            );
          }
        },
      });
  }

  selectLevel(level: string): void {
    this.levelFilter.set(level);
    this.serverPage.set(1);
    if (this.activeTab() === 'server') {
      this.loadServerLogs();
    }
  }

  selectClientLevel(level: ClientSeverity): void {
    this.clientLevelFilter.set(level);
    this.clientPage.set(1);
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.serverPage.set(1);
    this.clientPage.set(1);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.serverPage.set(1);
    this.clientPage.set(1);
    if (this.activeTab() === 'server') {
      this.loadServerLogs();
    }
  }

  onFileChange(fileName: string): void {
    this.selectedFile.set(fileName);
    this.categoryFilter.set('ALL');
    this.serverPage.set(1);
    this.loadServerLogs();
  }

  onMaxLinesChange(lines: number): void {
    this.maxLines.set(Number(lines) || 250);
    this.serverPage.set(1);
    this.loadServerLogs();
  }

  onCategoryChange(category: string): void {
    this.categoryFilter.set(category);
    this.serverPage.set(1);
  }

  toggleMarkedOnly(): void {
    this.markedOnly.update((v) => !v);
    this.serverPage.set(1);
    this.clientPage.set(1);
  }

  toggleAutoTail(): void {
    const next = !this.autoTail();
    this.autoTail.set(next);
    if (next) {
      this.startAutoTail();
    } else {
      this.stopAutoTail();
    }
  }

  resetServerFilters(): void {
    const needsReload = this.levelFilter() !== 'ALL' || this.searchQuery().trim().length > 0;
    this.levelFilter.set('ALL');
    this.categoryFilter.set('ALL');
    this.searchQuery.set('');
    this.markedOnly.set(false);
    this.serverPage.set(1);
    if (needsReload) {
      this.loadServerLogs();
    }
  }

  resetClientFilters(): void {
    this.clientLevelFilter.set('ALL');
    this.searchQuery.set('');
    this.markedOnly.set(false);
    this.clientPage.set(1);
  }

  serverLineKey(entry: ServerLogEntry): string {
    const file = this.selectedFile() || 'active';
    return `srv:${file}|${entry.timestamp}|${entry.level}|${entry.category}|${entry.message.slice(0, 64)}`;
  }

  clientLineKey(entry: AppLogEntry): string {
    return `cli:${entry.id}`;
  }

  clientSeverity(entry: AppLogEntry): 'INFO' | 'WARN' | 'ERROR' {
    const m = entry.message.toLowerCase();
    if (/(error|failed|failure|could not|unable to|exception|rejected|denied|crash)/i.test(m)) {
      return 'ERROR';
    }
    if (/(warn|cooldown|retry|missing|expired|timeout|deprecated|paused|skipped)/i.test(m)) {
      return 'WARN';
    }
    return 'INFO';
  }

  async copyServerLine(entry: ServerLogEntry): Promise<void> {
    const key = this.serverLineKey(entry);
    const text = entry.raw || `${entry.timestamp} [${entry.level}] ${entry.category}: ${entry.message}`;
    await this.copyToClipboard(text, key);
  }

  async copyClientLine(entry: AppLogEntry): Promise<void> {
    const key = this.clientLineKey(entry);
    const text = `${entry.timestamp.toISOString()} [${this.clientSeverity(entry)}] ${entry.message}`;
    await this.copyToClipboard(text, key);
  }

  exportLogs(): void {
    if (this.activeTab() === 'server') {
      const lines = this.filteredServerEntries().map(
        (e) => `${e.timestamp}\t[${e.level}]\t${e.category}\t${e.message}`
      );
      this.downloadText(
        lines.join('\n'),
        `animstudio-server-logs-${new Date().toISOString().slice(0, 10)}.log`
      );
    } else {
      const lines = this.filteredClientLogs().map(
        (e) => `${e.timestamp.toISOString()}\t[${this.clientSeverity(e)}]\t${e.message}`
      );
      this.downloadText(
        lines.join('\n'),
        `animstudio-client-logs-${new Date().toISOString().slice(0, 10)}.log`
      );
    }
  }

  private startAutoTail(): void {
    this.stopAutoTail();
    this.loadServerLogs(true);
    this.tailTimer = setInterval(() => {
      if (this.activeTab() === 'server' && !document.hidden && !this.loadingServer()) {
        this.loadServerLogs(true);
      }
    }, AUTO_TAIL_MS);
  }

  private stopAutoTail(): void {
    if (this.tailTimer) {
      clearInterval(this.tailTimer);
      this.tailTimer = null;
    }
  }

  private async copyToClipboard(text: string, key: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copiedKey.set(key);
      setTimeout(() => {
        this.copiedKey.update((curr) => (curr === key ? null : curr));
      }, 1500);
    } catch {
      this.status.notify([this.locale.t('studio.logs.copyFailed')]);
    }
  }

  private downloadText(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
