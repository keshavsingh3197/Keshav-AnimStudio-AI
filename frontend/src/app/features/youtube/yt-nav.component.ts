import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LocaleService } from '../../core/services/locale.service';
import { liveTx } from '../../core/i18n/live.i18n';

/** The tab bar shared by the YouTube pages, so moving between them looks and works the same everywhere. */
@Component({
  selector: 'app-yt-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="ytn" [attr.aria-label]="tx('studio.live.youtubeSections')">
      <a routerLink="/youtube" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [title]="tx('studio.live.channelsPublishedVideos')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>
        </svg>
        <span>{{ tx('studio.live.overview') }}</span>
      </a>
      <a routerLink="/youtube/queue" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [title]="tx('studio.live.videosQueuedYoutubeWhenEach')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
        </svg>
        <span>{{ tx('studio.live.publishingBoard') }}</span>
      </a>
      <a routerLink="/calendar" routerLinkActive="active" [title]="tx('studio.live.topicsContentScheduleSavedLinks')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <span>{{ tx('studio.live.contentCalendar') }}</span>
      </a>
      <a routerLink="/youtube/analysis" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [title]="tx('studio.live.whatNumbersSayWhatMake')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>
        </svg>
        <span>{{ tx('studio.live.analysisPlan') }}</span>
        <span class="studio-badge studio-badge--ai">AI</span>
      </a>
      <a routerLink="/youtube/checkup" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [title]="tx('studio.live.auditFixVideoDetailsAi')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/>
        </svg>
        <span>{{ tx('studio.live.checkup2') }}</span>
        <span class="studio-badge studio-badge--ai">AI</span>
      </a>
      <a routerLink="/youtube/details" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" [title]="tx('studio.live.captionsMusicChaptersSeoVideo')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6M8 11h6"/>
        </svg>
        <span>{{ tx('studio.live.detailsIds') }}</span>
      </a>
    </nav>
  `,
  styles: `
    :host { display: block; margin-bottom: 1.05rem; }
    .ytn {
      display: flex; align-items: center; flex-wrap: wrap; gap: 0.42rem;
      padding-bottom: 0.72rem; border-bottom: 1px solid var(--border);
    }
    .ytn a {
      display: inline-flex; align-items: center; gap: 0.42rem; flex: none;
      padding: 0.4rem 0.85rem; border-radius: 999px;
      border: 1px solid var(--border); background: var(--surface-2);
      color: var(--text-dim); font-size: 0.82rem; font-weight: 650; text-decoration: none; white-space: nowrap;
      transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease, box-shadow 0.16s ease;
    }
    .ytn a svg { flex-shrink: 0; opacity: 0.82; transition: opacity 0.14s ease, color 0.14s ease; }
    .ytn a:hover { color: var(--text); background: var(--surface-3); border-color: var(--border-bright); }
    .ytn a:hover svg { opacity: 1; }
    .ytn a.active {
      color: var(--brand-bright);
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 52%, transparent);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--brand) 22%, transparent);
    }
    .ytn a.active svg { opacity: 1; color: var(--brand-bright); }
    .ytn a:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
    @media (max-width: 720px) {
      .ytn { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
      .ytn::-webkit-scrollbar { display: none; }
      .ytn a { padding: 0.38rem 0.74rem; font-size: 0.79rem; }
    }
  `,
})
export class YtNavComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
}
