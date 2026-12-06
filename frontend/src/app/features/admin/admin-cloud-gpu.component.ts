import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { CloudGpuSession, CloudGpuStatus } from '../../core/models/cloud-gpu.models';
import { CloudGpuService } from '../../core/services/cloud-gpu.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { longDate, parseUtc, relativeTime } from './admin-format';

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
    if (this.provisioning()) return 'Creating…';
    switch (this.vm()) {
      case 'RUNNING': return 'Running';
      case 'TERMINATED': case 'STOPPED': return 'Stopped';
      case 'STOPPING': return this.ephemeral() ? 'Deleting…' : 'Stopping…';
      case 'PROVISIONING': case 'STAGING': return 'Starting…';
      case 'SUSPENDING': return 'Suspending…';
      case 'SUSPENDED': return 'Suspended';
      case 'REPAIRING': return 'Repairing';
      case 'NOT_FOUND': return this.ephemeral() ? 'No VM · $0 idle' : 'VM not found';
      default: return 'Unknown';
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
    return Math.abs(at - (started + s.maxSessionHours * 3_600_000)) < 60_000 ? 'max session' : 'idle';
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
        this.failure.set(this.message(e, 'The Cloud GPU status could not be loaded.'));
        this.schedulePoll();
      },
    });
  }

  // ------------------------------------------------------------------ actions (each asks first)

  start(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    const rate = `~${this.usd(s.hourlyRunningUsd)}/hr, ~${this.inr(s.hourlyRunningUsd * s.usdToInr)}/hr`;
    const lines = this.ephemeral()
      ? [
          `Creates a GPU VM (${rate} while it exists). It is deleted automatically after ${s.idleStopMinutes} idle minutes` +
            (s.maxSessionHours > 0 ? ` or ${s.maxSessionHours} hours at most.` : '.') + ' Idle cost: $0.',
          `Zones are tried in order (${s.candidateZoneCount} candidates) until one has a free T4; if all are full it keeps trying for up to ${s.provisionWaitMinutes} minutes.`,
        ]
      : [
          `While it runs it costs ${rate} - an estimate.`,
          s.autoStopEnabled
            ? `It stops automatically after ${s.idleStopMinutes} idle minutes.`
            : `Auto-stop is OFF: it keeps billing until you stop it (or ${s.maxSessionHours} h at most).`,
        ];
    this.ask.set({
      action: 'start',
      title: this.ephemeral() ? 'Create the GPU machine?' : 'Start the GPU machine?',
      lines,
      confirmLabel: this.ephemeral() ? 'Create VM' : 'Start',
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
      title: 'Stop the GPU machine?',
      lines: inUse
        ? [`GPU work is using the machine right now (${s.activeLeases} running). Stopping will interrupt it.`]
        : [`Compute billing stops; only the ${s.diskGb} GB disk is billed while it is stopped (~${this.usd(s.monthlyStoppedUsd)}/month).`],
      confirmLabel: inUse ? 'Stop anyway' : 'Stop',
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
    if (searching) lines.push('This cancels the search for a free GPU. A VM already being created is deleted too.');
    if (this.vmExists()) lines.push(`The VM${s.vmZone ? ' in ' + s.vmZone : ''} and its disk are deleted; nothing is billed afterwards. Anything saved only on the VM is lost.`);
    if (inUse) lines.push(`GPU work is using it right now (${s.activeLeases} running) and will be interrupted.`);
    this.ask.set({
      action: 'delete',
      title: searching && !this.vmExists() ? 'Cancel the GPU search?' : 'Delete the GPU VM now?',
      lines,
      confirmLabel: inUse ? 'Delete anyway' : searching && !this.vmExists() ? 'Cancel search' : 'Delete VM',
      danger: true,
      force: inUse,
    });
  }

  disconnect(): void {
    if (this.busy()) return;
    this.ask.set({
      action: 'disconnect',
      title: 'Disconnect Google Cloud?',
      lines: [this.ephemeral()
        ? 'The app will no longer be able to create, track or auto-delete the GPU VM. A VM left running keeps billing until Google deletes it at the max session limit.'
        : 'The app will no longer be able to start, stop or auto-stop the GPU machine.'],
      confirmLabel: 'Disconnect',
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
          ? 'Looking for a zone with a free T4. Creating the VM takes about 1-3 minutes once one is found.'
          : 'Start requested. Google takes a minute or two to bring the machine up.');
        break;
      case 'stop':
        this.run('stop', this.api.stop(a.force), 'Stop requested. Only the disk is billed once it has stopped.');
        break;
      case 'delete':
        this.run('delete', this.api.deleteVm(a.force), 'Delete requested. The VM and its disk are gone in about a minute; nothing bills after that.');
        break;
      case 'disconnect':
        this.busy.set('disconnect');
        this.api.disconnect().subscribe({
          next: () => { this.busy.set(null); this.flash.set('Google Cloud disconnected.'); this.reload(); },
          error: (e: unknown) => { this.busy.set(null); this.failure.set(this.message(e, 'Could not disconnect.')); },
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
          this.failure.set('The server returned an unexpected sign-in address.');
          return;
        }
        window.location.assign(url);
      },
      error: (e: unknown) => {
        this.busy.set(null);
        this.failure.set(this.message(e, 'Google sign-in could not be started.'));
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
      this.failure.set('Idle minutes must be between 5 and 240.');
      return;
    }
    this.saveSettings({ idleStopMinutes: n });
  }

  // ------------------------------------------------------------------ formatting

  usd(v: number | null | undefined): string {
    return '$' + (v ?? 0).toFixed(2);
  }

  inr(v: number | null | undefined): string {
    return '₹' + Math.round(v ?? 0).toLocaleString('en-IN');
  }

  minutes(m: number): string {
    if (m < 60) return `${Math.round(m)} min`;
    const h = Math.floor(m / 60);
    return `${h} h ${Math.round(m - h * 60)} min`;
  }

  seconds(total: number): string {
    const m = Math.floor(total / 60);
    const sec = total % 60;
    return m > 0 ? `${m} min ${sec} s` : `${sec} s`;
  }

  when(iso: string | null): string {
    return iso ? relativeTime(parseUtc(iso), this.now()) : '–';
  }

  /** A future time as "in 14 min" / "in 1 h 5 min"; relativeTime only words past times. */
  until(iso: string | null): string {
    if (!iso) return '–';
    const minutes = Math.ceil((parseUtc(iso) - this.now()) / 60_000);
    if (minutes <= 0) return 'now';
    if (minutes < 60) return `in ${minutes} min`;
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return m ? `in ${h} h ${m} min` : `in ${h} h`;
  }

  whenLong(iso: string | null): string {
    return iso ? longDate(parseUtc(iso), iso) : '';
  }

  actor(word: string | null): string {
    switch (word) {
      case 'user': return 'You (admin)';
      case 'app': return 'GPU work';
      case 'external': return 'Outside the app';
      case 'auto-idle': return 'Auto (idle)';
      case 'auto-max': return 'Auto (max session)';
      case 'google-limit': return 'Google (time limit)';
      case 'failed': return 'Failed';
      case null: return 'Still running';
      default: return word;
    }
  }

  outcome(x: CloudGpuSession): string {
    switch (x.outcome) {
      case 'created': return 'Created';
      case 'discovered': return 'Found running';
      case 'deleted': return 'Deleted';
      case 'failed-no-capacity': return 'No free GPU';
      case 'failed': return 'Failed';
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
    this.run('settings', this.api.updateSettings(body), 'Saved. Applies from the next check.');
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
        this.failure.set(this.message(e, 'That did not work. Try again.'));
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
