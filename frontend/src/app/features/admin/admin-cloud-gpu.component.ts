import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { CloudGpuSession, CloudGpuStatus } from '../../core/models/cloud-gpu.models';
import { CloudGpuService } from '../../core/services/cloud-gpu.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { longDate, parseUtc, relativeTime } from './admin-format';
import { fmtNum, injectAdminT, tr } from './admin-i18n';

type Tone = 'ok' | 'warn' | 'err' | '';
type Busy = 'start' | 'stop' | 'delete' | 'connect' | 'disconnect' | 'settings' | null;

/** The in-page confirmation (native confirm() can't be styled or automated). */
interface ConfirmAsk {
  action: 'start' | 'stop' | 'delete' | 'disconnect';
  title: string;
  lines: string[];
  confirmLabel: string;
  danger: boolean;
  force: boolean;
}

const POLL_MS = 15_000;
const POLL_PROVISIONING_MS = 5_000;
const GOOGLE_AUTH_PREFIX = 'https://accounts.google.com/';

/**
 * The Cloud GPU render machine: a Google Compute Engine VM with an NVIDIA T4.
 *
 * Ephemeral (default): Start creates the VM in the first candidate zone with a free T4 and
 * it is deleted, disk included, when idle - nothing bills in between. Persistent: one
 * pre-made VM is started and stopped. The page shows what this session and this month are
 * costing (estimates from the configured rates) and the zone search while it runs.
 */
@Component({
  selector: 'app-admin-cloud-gpu',
  imports: [LoadingStateComponent, UiPaginationComponent],
  templateUrl: './admin-cloud-gpu.component.html',
  styleUrls: ['./admin-ui.css', './admin-cloud-gpu.component.css'],
})
export class AdminCloudGpuComponent {
  /** UI-language lookup for the template (studio.admin.* keys). */
  readonly tr = injectAdminT();
  private readonly api = inject(CloudGpuService);
  private requestSeq = 0;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  readonly status = signal<CloudGpuStatus | null>(null);
  readonly loading = signal(true);
  readonly busy = signal<Busy>(null);
  readonly failure = signal<string | null>(null);
  readonly flash = signal<string | null>(null);
  readonly now = signal(Date.now());
  readonly idleDraft = signal<number | null>(null);
  readonly ask = signal<ConfirmAsk | null>(null);
  readonly sessionsPage = signal(1);
  readonly sessionsPageSize = signal(10);
  /** True while the admin is editing the idle minutes, so a poll doesn't overwrite what they typed. */
  private idleDirty = false;

  readonly pagedSessions = computed<CloudGpuSession[]>(() => {
    const all = this.status()?.recentSessions ?? [];
    const size = this.sessionsPageSize();
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.sessionsPage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly ephemeral = computed(() => (this.status()?.lifecycle ?? 'Ephemeral') !== 'Persistent');
  readonly vm = computed(() => this.status()?.vmStatus ?? 'UNKNOWN');
  readonly isRunning = computed(() => ['RUNNING', 'PROVISIONING', 'STAGING', 'REPAIRING'].includes(this.vm()));
  readonly isStopped = computed(() => ['TERMINATED', 'STOPPED', 'SUSPENDED'].includes(this.vm()));
  readonly vmExists = computed(() => !['NOT_FOUND', 'UNKNOWN'].includes(this.vm()));
  readonly provisioning = computed(() => {
    const p = this.status()?.provisioning;
    return !!p && (p.state === 'searching' || p.state === 'creating');
  });
  readonly canControl = computed(() => {
    const s = this.status();
    return !!s && s.enabled && s.connected && !s.needsReconnect;
  });
  /** Ephemeral: Start when nothing exists (or a stopped VM is left); Persistent: when stopped. */
  readonly canStart = computed(() =>
    this.ephemeral() ? !this.provisioning() && (this.vm() === 'NOT_FOUND' || this.isStopped()) : this.isStopped());
  readonly canDelete = computed(() => this.provisioning() || (this.vmExists() && this.vm() !== 'STOPPING'));

  readonly tone = computed<Tone>(() => {
    if (this.provisioning()) return 'warn';
    switch (this.vm()) {
      case 'RUNNING': return 'warn'; // billing by the hour
      case 'TERMINATED': case 'STOPPED': return this.ephemeral() ? 'warn' : 'ok';
      case 'NOT_FOUND': return this.ephemeral() ? 'ok' : 'err';
      case 'UNKNOWN': return '';
      default: return 'warn';
    }
  });

  readonly statusWord = computed(() => {
    if (this.provisioning()) return tr('studio.admin.cloud-gpu.creating');
    switch (this.vm()) {
      case 'RUNNING': return tr('studio.admin.cloud-gpu.running');
      case 'TERMINATED': case 'STOPPED': return tr('studio.admin.cloud-gpu.stopped-2');
      case 'STOPPING': return this.ephemeral() ? tr('studio.admin.cloud-gpu.deleting') : tr('studio.admin.cloud-gpu.stopping');
      case 'PROVISIONING': case 'STAGING': return tr('studio.admin.cloud-gpu.starting');
      case 'SUSPENDING': return tr('studio.admin.cloud-gpu.suspending');
      case 'SUSPENDED': return tr('studio.admin.cloud-gpu.suspended');
      case 'REPAIRING': return tr('studio.admin.cloud-gpu.repairing');
      case 'NOT_FOUND': return this.ephemeral() ? tr('studio.admin.cloud-gpu.no-vm-0-idle') : tr('studio.admin.cloud-gpu.vm-not-found');
      default: return tr('studio.admin.cloud-gpu.unknown');
    }
  });

  /** Minutes until auto-stop / auto-delete, from the server's planned time; null when it won't. */
  readonly autoStopIn = computed(() => {
    const at = parseUtc(this.status()?.autoStopAt);
    if (!at || !this.isRunning()) return null;
    return Math.max(0, Math.ceil((at - this.now()) / 60_000));
  });

  /** Whether the planned stop is the idle limit or the max-session safety net. */
  readonly autoStopWhy = computed(() => {
    const s = this.status();
    const at = parseUtc(s?.autoStopAt);
    const started = parseUtc(s?.currentSessionStartedAt);
    if (!s || !at || !started || s.maxSessionHours <= 0) return 'idle';
    return Math.abs(at - (started + s.maxSessionHours * 3_600_000)) < 60_000 ? tr('studio.admin.cloud-gpu.max-session') : tr('studio.admin.cloud-gpu.idle-2');
  });

  /** Seconds since the current zone search began. */
  readonly searchElapsed = computed(() => {
    const started = parseUtc(this.status()?.provisioning?.startedAt);
    return started ? Math.max(0, Math.round((this.now() - started) / 1000)) : 0;
  });

  constructor() {
    this.reload();

    const destroyRef = inject(DestroyRef);
    const tick = setInterval(() => this.now.set(Date.now()), 1_000);
    const onVisible = () => { if (document.visibilityState === 'visible') this.reload(true); };
    document.addEventListener('visibilitychange', onVisible);
    destroyRef.onDestroy(() => {
      this.destroyed = true;
      clearInterval(tick);
      if (this.pollTimer) clearTimeout(this.pollTimer);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }

  reload(silent = false): void {
    const mine = ++this.requestSeq;
    if (!silent) this.loading.set(true);
    this.api.status(silent).subscribe({
      next: (s) => {
        if (mine !== this.requestSeq) return;
        this.apply(s);
        this.failure.set(null);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        if (mine !== this.requestSeq) return;
        this.loading.set(false);
        this.failure.set(this.message(e, tr('studio.admin.cloud-gpu.the-cloud-gpu-status-could-not')));
        this.schedulePoll();
      },
    });
  }

  // ------------------------------------------------------------------ actions (each asks first)

  start(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    const rate = tr('studio.admin.cloud-gpu.hr-hr', [this.usd(s.hourlyRunningUsd), this.inr(s.hourlyRunningUsd * s.usdToInr)]);
    const lines = this.ephemeral()
      ? [
          (s.maxSessionHours > 0
            ? tr('studio.admin.cloud-gpu.creates-vm-idle-or-max', [rate, s.idleStopMinutes, s.maxSessionHours])
            : tr('studio.admin.cloud-gpu.creates-vm-idle', [rate, s.idleStopMinutes])) + ' ' + tr('studio.admin.cloud-gpu.idle-cost-zero'),
          tr('studio.admin.cloud-gpu.zones-are-tried-in-order-candidates', [s.candidateZoneCount, s.provisionWaitMinutes]),
        ]
      : [
          tr('studio.admin.cloud-gpu.while-it-runs-it-costs-an', [rate]),
          s.autoStopEnabled
            ? tr('studio.admin.cloud-gpu.it-stops-automatically-after-idle-minutes', [s.idleStopMinutes])
            : tr('studio.admin.cloud-gpu.auto-stop-is-off-it-keeps', [s.maxSessionHours]),
        ];
    this.ask.set({
      action: 'start',
      title: this.ephemeral() ? tr('studio.admin.cloud-gpu.create-the-gpu-machine') : tr('studio.admin.cloud-gpu.start-the-gpu-machine'),
      lines,
      confirmLabel: this.ephemeral() ? tr('studio.admin.cloud-gpu.create-vm') : tr('studio.admin.cloud-gpu.start-2'),
      danger: false,
      force: false,
    });
  }

  stop(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    if (this.ephemeral()) {
      this.deleteVm();
      return;
    }
    const inUse = s.activeLeases > 0;
    this.ask.set({
      action: 'stop',
      get title() { return tr('studio.admin.cloud-gpu.stop-the-gpu-machine'); },
      lines: inUse
        ? [tr('studio.admin.cloud-gpu.gpu-work-is-using-the-machine', [s.activeLeases])]
        : [tr('studio.admin.cloud-gpu.compute-billing-stops-only-the-gb', [s.diskGb, this.usd(s.monthlyStoppedUsd)])],
      confirmLabel: inUse ? tr('studio.admin.cloud-gpu.stop-anyway') : tr('studio.admin.cloud-gpu.stop-3'),
      danger: true,
      force: inUse,
    });
  }

  deleteVm(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    const inUse = s.activeLeases > 0;
    const searching = this.provisioning();
    const lines: string[] = [];
    if (searching) lines.push(tr('studio.admin.cloud-gpu.this-cancels-the-search-for-a'));
    if (this.vmExists()) lines.push(tr('studio.admin.cloud-gpu.the-vm-and-its-disk-are', [s.vmZone ? ' ' + tr('studio.admin.cloud-gpu.in-zone', [s.vmZone]) : '']));
    if (inUse) lines.push(tr('studio.admin.cloud-gpu.gpu-work-is-using-it-right', [s.activeLeases]));
    this.ask.set({
      action: 'delete',
      title: searching && !this.vmExists() ? tr('studio.admin.cloud-gpu.cancel-the-gpu-search') : tr('studio.admin.cloud-gpu.delete-the-gpu-vm-now'),
      lines,
      confirmLabel: inUse ? tr('studio.admin.cloud-gpu.delete-anyway') : searching && !this.vmExists() ? tr('studio.admin.cloud-gpu.cancel-search-2') : tr('studio.admin.cloud-gpu.delete-vm'),
      danger: true,
      force: inUse,
    });
  }

  disconnect(): void {
    if (this.busy()) return;
    this.ask.set({
      action: 'disconnect',
      get title() { return tr('studio.admin.cloud-gpu.disconnect-google-cloud'); },
      lines: [this.ephemeral()
        ? tr('studio.admin.cloud-gpu.the-app-will-no-longer-be')
        : tr('studio.admin.cloud-gpu.the-app-will-no-longer-be-2')],
      get confirmLabel() { return tr('studio.admin.cloud-gpu.disconnect'); },
      danger: true,
      force: false,
    });
  }

  cancelAsk(): void {
    this.ask.set(null);
  }

  confirmAsk(): void {
    const a = this.ask();
    if (!a || this.busy()) return;
    this.ask.set(null);
    switch (a.action) {
      case 'start':
        this.run('start', this.api.start(), this.ephemeral()
          ? tr('studio.admin.cloud-gpu.looking-for-a-zone-with-a')
          : tr('studio.admin.cloud-gpu.start-requested-google-takes-a-minute'));
        break;
      case 'stop':
        this.run('stop', this.api.stop(a.force), tr('studio.admin.cloud-gpu.stop-requested-only-the-disk-is'));
        break;
      case 'delete':
        this.run('delete', this.api.deleteVm(a.force), tr('studio.admin.cloud-gpu.delete-requested-the-vm-and-its'));
        break;
      case 'disconnect':
        this.busy.set('disconnect');
        this.api.disconnect().subscribe({
          next: () => { this.busy.set(null); this.flash.set(tr('studio.admin.cloud-gpu.google-cloud-disconnected')); this.reload(); },
          error: (e: unknown) => { this.busy.set(null); this.failure.set(this.message(e, tr('studio.admin.cloud-gpu.could-not-disconnect'))); },
        });
        break;
    }
  }

  connect(): void {
    if (this.busy()) return;
    this.busy.set('connect');
    this.api.startConnect().subscribe({
      next: (url) => {
        if (!url.startsWith(GOOGLE_AUTH_PREFIX)) {
          this.busy.set(null);
          this.failure.set(tr('studio.admin.cloud-gpu.the-server-returned-an-unexpected-sign'));
          return;
        }
        window.location.assign(url);
      },
      error: (e: unknown) => {
        this.busy.set(null);
        this.failure.set(this.message(e, tr('studio.admin.cloud-gpu.google-sign-in-could-not-be')));
      },
    });
  }

  toggleAutoStop(enabled: boolean): void {
    this.saveSettings({ autoStopEnabled: enabled });
  }

  setIdleDraft(value: string): void {
    const n = Number.parseInt(value, 10);
    this.idleDraft.set(Number.isFinite(n) ? n : null);
    this.idleDirty = true;
  }

  saveIdle(): void {
    const n = this.idleDraft();
    if (n === null || n < 5 || n > 240) {
      this.failure.set(tr('studio.admin.cloud-gpu.idle-minutes-must-be-between-5'));
      return;
    }
    this.saveSettings({ idleStopMinutes: n });
  }

  // ------------------------------------------------------------------ formatting

  usd(v: number | null | undefined): string {
    return '$' + (v ?? 0).toFixed(2);
  }

  inr(v: number | null | undefined): string {
    return '₹' + fmtNum(Math.round(v ?? 0));
  }

  minutes(m: number): string {
    if (m < 60) return tr('studio.admin.cloud-gpu.min', [Math.round(m)]);
    const h = Math.floor(m / 60);
    return tr('studio.admin.cloud-gpu.h-min', [h, Math.round(m - h * 60)]);
  }

  seconds(total: number): string {
    const m = Math.floor(total / 60);
    const sec = total % 60;
    return m > 0 ? tr('studio.admin.cloud-gpu.min-s', [m, sec]) : `${sec} s`;
  }

  when(iso: string | null): string {
    return iso ? relativeTime(parseUtc(iso), this.now()) : '–';
  }

  /** A future time as "in 14 min" / "in 1 h 5 min"; relativeTime only words past times. */
  until(iso: string | null): string {
    if (!iso) return '–';
    const minutes = Math.ceil((parseUtc(iso) - this.now()) / 60_000);
    if (minutes <= 0) return tr('studio.admin.cloud-gpu.now');
    if (minutes < 60) return tr('studio.admin.cloud-gpu.in-min', [minutes]);
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return m ? tr('studio.admin.cloud-gpu.in-h-min', [h, m]) : tr('studio.admin.cloud-gpu.in-h', [h]);
  }

  whenLong(iso: string | null): string {
    return iso ? longDate(parseUtc(iso), iso) : '';
  }

  actor(word: string | null): string {
    switch (word) {
      case 'user': return tr('studio.admin.cloud-gpu.you-admin');
      case 'app': return tr('studio.admin.cloud-gpu.gpu-work');
      case 'external': return tr('studio.admin.cloud-gpu.outside-the-app');
      case 'auto-idle': return tr('studio.admin.cloud-gpu.auto-idle');
      case 'auto-max': return tr('studio.admin.cloud-gpu.auto-max-session');
      case 'google-limit': return tr('studio.admin.cloud-gpu.google-time-limit');
      case 'failed': return tr('studio.admin.cloud-gpu.failed');
      case null: return tr('studio.admin.cloud-gpu.still-running');
      default: return word;
    }
  }

  outcome(x: CloudGpuSession): string {
    switch (x.outcome) {
      case 'created': return tr('studio.admin.cloud-gpu.created');
      case 'discovered': return tr('studio.admin.cloud-gpu.found-running');
      case 'deleted': return tr('studio.admin.cloud-gpu.deleted-2');
      case 'failed-no-capacity': return tr('studio.admin.cloud-gpu.no-free-gpu');
      case 'failed': return tr('studio.admin.cloud-gpu.failed');
      default: return '';
    }
  }

  sessionMinutes(s: CloudGpuSession): number {
    if (s.stoppedAt) return s.runSeconds / 60;
    return Math.max(0, (this.now() - parseUtc(s.startedAt)) / 60_000);
  }

  // ------------------------------------------------------------------ internals

  private saveSettings(body: { autoStopEnabled?: boolean; idleStopMinutes?: number }): void {
    if (this.busy()) return;
    this.run('settings', this.api.updateSettings(body), tr('studio.admin.cloud-gpu.saved-applies-from-the-next-check'));
  }

  private run(kind: 'start' | 'stop' | 'delete' | 'settings', call: Observable<CloudGpuStatus>, done: string): void {
    this.busy.set(kind);
    this.failure.set(null);
    this.flash.set(null);
    call.subscribe({
      next: (s) => {
        this.busy.set(null);
        if (kind === 'settings') this.idleDirty = false;
        this.apply(s);
        this.flash.set(done);
      },
      error: (e: unknown) => {
        this.busy.set(null);
        this.failure.set(this.message(e, tr('studio.admin.cloud-gpu.that-did-not-work-try-again')));
        this.reload(true);
      },
    });
  }

  private apply(s: CloudGpuStatus): void {
    this.status.set(s);
    this.now.set(Date.now());
    if (!this.idleDirty) this.idleDraft.set(s.idleStopMinutes);
    this.schedulePoll();
  }

  /** Every 5 s while a zone search runs, otherwise every 15 s; skipped while the tab is hidden or an action is in flight. */
  private schedulePoll(): void {
    if (this.destroyed) return;
    if (this.pollTimer) clearTimeout(this.pollTimer);
    this.pollTimer = setTimeout(() => {
      this.pollTimer = null;
      if (document.visibilityState === 'visible' && !this.busy()) this.reload(true);
      else this.schedulePoll();
    }, this.provisioning() ? POLL_PROVISIONING_MS : POLL_MS);
  }

  private message(e: unknown, fallback: string): string {
    return e instanceof ApiFailure || e instanceof Error ? e.message || fallback : fallback;
  }
}
