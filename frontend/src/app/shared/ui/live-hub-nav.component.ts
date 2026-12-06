import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Shared navigation strip uniting Playlist Broadcast, Camera Studio & Duet/Reaction recording. */
@Component({
  selector: 'app-live-hub-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="lh-nav" aria-label="Live &amp; Capture studios">
      <a routerLink="/live" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="lh-pill">
        🔴 Playlist Broadcast &amp; Quiz
      </a>
      <a routerLink="/live/camera" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="lh-pill">
        📷 Camera Studio
      </a>
      <a routerLink="/collab" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="lh-pill">
        🎬 Duet &amp; Reaction
      </a>
    </nav>
  `,
  styles: [`
    .lh-nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 1rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px solid var(--border);
    }
    .lh-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      padding: 0.4rem 0.85rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      text-decoration: none;
      font-size: 0.83rem;
      font-weight: 600;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .lh-pill:hover {
      color: var(--text);
      background: var(--surface-3);
      border-color: var(--border-bright);
    }
    .lh-pill.active {
      color: var(--brand-bright);
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 48%, transparent);
    }
  `],
})
export class LiveHubNavComponent {}
