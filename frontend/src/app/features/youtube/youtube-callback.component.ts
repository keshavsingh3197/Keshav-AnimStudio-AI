import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { CloudGpuService } from '../../core/services/cloud-gpu.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

/** Which API a returning sign-in belongs to, from the prefix the server put on its state. */
export type OAuthCallbackKind = 'cloud' | 'drive' | 'youtube';

export function oauthCallbackKind(state: string | null | undefined): OAuthCallbackKind {
  if (state?.startsWith('cloud.')) return 'cloud';
  if (state?.startsWith('drive.')) return 'drive';
  return 'youtube';
}

/**
 * Where Google sends the browser after the user picks and approves a channel. Hands the
 * one-time code to the API (as an ordinary authenticated call), then goes back to the page
 * the connect started from - which reopens the publish dialog.
 */
@Component({
  selector: 'app-youtube-callback',
  imports: [RouterLink],
  template: `
    <div class="card" style="max-width: 560px; margin: 4rem auto; text-align: center; padding: 2.25rem 2rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem">
      @if (error(); as e) {
        <div class="studio-icon-badge red" style="width: 48px; height: 48px; font-size: 1.35rem" aria-hidden="true">✕</div>
        <h3 style="margin: 0.25rem 0 0">{{ tx('studio.live.couldnTConnectP0', { p0: (what()) }) }}</h3>
        <p class="muted" style="margin: 0 0 0.5rem; max-width: 42ch">{{ e }}</p>
        <a routerLink="/projects" class="btn btn-secondary">{{ tx('studio.live.backProjects') }}</a>
      } @else if (connected(); as name) {
        <div class="studio-icon-badge emerald" style="width: 48px; height: 48px; font-size: 1.35rem" aria-hidden="true">✓</div>
        <h3 style="margin: 0.25rem 0 0">{{ tx('studio.live.connectedP0', { p0: (name) }) }}</h3>
        <p class="muted" style="margin: 0">{{ tx('studio.live.takingYouBack') }}</p>
      } @else {
        <span class="spinner" style="width: 32px; height: 32px; border-width: 3px; margin-bottom: 0.25rem" aria-hidden="true"></span>
        <h3 style="margin: 0">{{ tx('studio.live.connectingP0', { p0: (what()) }) }}</h3>
        <p class="muted" style="margin: 0">{{ tx('studio.live.exchangingSecureCredentialsGoogle') }}</p>
      }
    </div>
  `,
})
export class YouTubeCallbackComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(YouTubePublishService);
  private readonly cloudGpu = inject(CloudGpuService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly error = signal<string | null>(null);
  readonly connected = signal<string | null>(null);
  /** What is being connected, for the headings. */
  readonly what = signal('your YouTube channel');

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const code = params.get('code');
    const state = params.get('state');
    const googleError = params.get('error');
    const kind = oauthCallbackKind(state);
    if (kind === 'drive') this.what.set(liveT('studio.live.googleDrive'));
    if (kind === 'cloud') this.what.set(liveT('studio.live.googleCloud'));

    // The code is single-use; drop it from the address bar and history straight away.
    history.replaceState(history.state, '', '/youtube/callback');

    if (googleError) {
      this.error.set(googleError === 'access_denied'
        ? liveT('studio.live.accessWasNotGrantedConnect', { p0: kind === 'drive' ? 'add files to Google Drive' : kind === 'cloud' ? 'manage Compute Engine' : 'upload videos' })
        : liveT('studio.live.googleDidNotCompleteSign'));
      return;
    }
    if (!code || !state) {
      this.error.set(liveT('studio.live.pageNeedsOpenedGoogleAfter'));
      return;
    }

    // The same Google return address serves every kind of sign-in; the server marks Drive and Cloud ones.
    if (kind === 'cloud') {
      this.cloudGpu.completeConnect(code, state).subscribe({
        next: ({ returnPath }) => {
          this.connected.set(liveT('studio.live.googleCloud'));
          this.goBack(returnPath);
        },
        error: (e: Error) => this.error.set(e.message),
      });
      return;
    }

    if (kind === 'drive') {
      this.api.completeDriveConnect(code, state).subscribe({
        next: ({ drive, returnPath }) => {
          this.connected.set(drive.accountEmail ? liveT('studio.live.googleDriveP0', { p0: drive.accountEmail }) : liveT('studio.live.googleDrive'));
          this.goBack(returnPath);
        },
        error: (e: Error) => this.error.set(e.message),
      });
      return;
    }

    this.api.completeConnect(code, state).subscribe({
      next: ({ connection, returnPath }) => {
        this.connected.set(connection.channelTitle);
        this.goBack(returnPath);
      },
      error: (e: Error) => this.error.set(e.message),
    });
  }

  private goBack(returnPath: string): void {
    // The API only returns in-app paths; navigateByUrl keeps it inside the router either way.
    void this.router.navigateByUrl(returnPath.startsWith('/') && !returnPath.startsWith('//') ? returnPath : '/');
  }
}
