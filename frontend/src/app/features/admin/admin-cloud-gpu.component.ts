import { Component, DestroyRef, computed, inject, signal } from '@angular/core';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { CloudGpuSession, CloudGpuStatus } from '../../core/models/cloud-gpu.models';
import { CloudGpuService } from '../../core/services/cloud-gpu.service';
import { longDate, parseUtc, relativeTime } from './admin-format';

type Tone = 'ok' | 'warn' | 'err' | '';

const POLL_MS = 15_000;
const GOOGLE_AUTH_PREFIX = 'https://accounts.google.com/';

/**
 * The Cloud GPU render machine: one Google Compute Engine VM with an NVIDIA T4.
 *
 * Start and Stop it by hand, see what this session and this month are costing (estimates
 * from the configured rates), and set how long it may sit idle before it is stopped
 * automatically - so it never bills silently. Work that needs the GPU will start it on its
 * own later; while that work runs the machine is never auto-stopped.
 */
@Component({
  selector: 'app-admin-cloud-gpu',
  templateUrl: './admin-cloud-gpu.component.html',
  styleUrls: ['./admin-ui.css', './admin-cloud-gpu.component.css'],
})
export class AdminCloudGpuComponent {
  private readonly api = inject(CloudGpuService);
  private requestSeq = 0;

  readonly status = signal<CloudGpuStatus | null>(null);
  readonly loading = signal(true);
  readonly busy = signal<'start' | 'stop' | 'connect' | 'disconnect' | 'settings' | null>(null);
  readonly failure = signal<string | null>(null);
  readonly flash = signal<string | null>(null);
  readonly now = signal(Date.now());
  readonly idleDraft = signal<number | null>(null);
  /** True while the admin is editing the idle minutes, so a poll doesn't overwrite what they typed. */
  private idleDirty = false;

  readonly vm = computed(() => this.status()?.vmStatus ?? 'UNKNOWN');
  readonly isRunning = computed(() => ['RUNNING', 'PROVISIONING', 'STAGING', 'REPAIRING'].includes(this.vm()));
  readonly isStopped = computed(() => ['TERMINATED', 'STOPPED', 'SUSPENDED'].includes(this.vm()));
  readonly canControl = computed(() => {
    const s = this.status();
    return !!s && s.enabled && s.connected && !s.needsReconnect;
  });

  readonly tone = computed<Tone>(() => {
    switch (this.vm()) {
      case 'RUNNING': return 'warn'; // billing by the hour
      case 'TERMINATED': case 'STOPPED': return 'ok';
      case 'NOT_FOUND': return 'err';
      case 'UNKNOWN': return '';
      default: return 'warn';
    }
  });

  readonly statusWord = computed(() => {
    switch (this.vm()) {
      case 'RUNNING': return 'Running';
      case 'TERMINATED': case 'STOPPED': return 'Stopped';
      case 'STOPPING': return 'Stopping…';
      case 'PROVISIONING': case 'STAGING': return 'Starting…';
      case 'SUSPENDING': return 'Suspending…';
      case 'SUSPENDED': return 'Suspended';
      case 'REPAIRING': return 'Repairing';
      case 'NOT_FOUND': return 'VM not found';
      default: return 'Unknown';
    }
  });

  /** Minutes until auto-stop, from the server's planned time; null when it won't auto-stop. */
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

  constructor() {
    this.reload();

    const destroyRef = inject(DestroyRef);
    const timer = setInterval(() => {
      this.now.set(Date.now());
      if (document.visibilityState === 'visible' && !this.busy()) this.reload(true);
    }, POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') this.reload(true); };
    document.addEventListener('visibilitychange', onVisible);
    destroyRef.onDestroy(() => {
      clearInterval(timer);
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
      },
    });
  }

  start(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    const ok = confirm(
      `Start the GPU machine?\n\nWhile it runs it costs about ${this.usd(s.hourlyRunningUsd)}/hour ` +
      `(~${this.inr(s.hourlyRunningUsd * s.usdToInr)}/hour) - an estimate. ` +
      (s.autoStopEnabled
        ? `It stops automatically after ${s.idleStopMinutes} idle minutes.`
        : `Auto-stop is OFF: it keeps billing until you stop it (or ${s.maxSessionHours} h at most).`));
    if (!ok) return;
    this.run('start', this.api.start(), 'Start requested. Google takes a minute or two to bring the machine up.');
  }

  stop(): void {
    const s = this.status();
    if (!s || this.busy()) return;
    let force = false;
    if (s.activeLeases > 0) {
      force = confirm(`GPU work is using the machine right now (${s.activeLeases} running). Stopping will interrupt it. Stop anyway?`);
      if (!force) return;
    }
    this.run('stop', this.api.stop(force), 'Stop requested. Only the disk is billed once it has stopped.');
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

  disconnect(): void {
    if (this.busy() || !confirm('Disconnect Google Cloud? The app will no longer be able to start, stop or auto-stop the GPU machine.')) return;
    this.busy.set('disconnect');
    this.api.disconnect().subscribe({
      next: () => { this.busy.set(null); this.flash.set('Google Cloud disconnected.'); this.reload(); },
      error: (e: unknown) => { this.busy.set(null); this.failure.set(this.message(e, 'Could not disconnect.')); },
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

  when(iso: string | null): string {
    return iso ? relativeTime(parseUtc(iso), this.now()) : '–';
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
      case 'failed': return 'Failed to start';
      case null: return 'Still running';
      default: return word;
    }
  }

  sessionMinutes(s: CloudGpuSession): number {
    if (s.stoppedAt) return s.runSeconds / 60;
    return Math.max(0, (this.now() - parseUtc(s.startedAt)) / 60_000);
  }

  private saveSettings(body: { autoStopEnabled?: boolean; idleStopMinutes?: number }): void {
    if (this.busy()) return;
    this.run('settings', this.api.updateSettings(body), 'Saved. Applies from the next check.');
  }

  private run(kind: 'start' | 'stop' | 'settings', call: ReturnType<CloudGpuService['status']>, done: string): void {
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
  }

  private message(e: unknown, fallback: string): string {
    return e instanceof ApiFailure || e instanceof Error ? e.message || fallback : fallback;
  }
}
