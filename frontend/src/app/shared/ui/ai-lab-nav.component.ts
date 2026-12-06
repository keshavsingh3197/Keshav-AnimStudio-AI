import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Unified top mode bar shared by Animate Lab, Video → Cartoon, Motion Copy & Media Studio. */
@Component({
  selector: 'app-ai-lab-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="ailab-nav" aria-label="AI Lab tools">
      <a routerLink="/animate" routerLinkActive="active" class="ailab-pill">✨ Animate Lab</a>
      <a routerLink="/video-cartoon" routerLinkActive="active" class="ailab-pill">🎭 Video → Cartoon</a>
      <a routerLink="/motion-copy" routerLinkActive="active" class="ailab-pill">🕺 Motion Copy &amp; 3D</a>
      <a routerLink="/tools" routerLinkActive="active" class="ailab-pill">✂ Media Studio</a>
    </nav>
  `,
  styles: [`
    .ailab-nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 1rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px solid var(--border);
    }
    .ailab-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.38rem 0.8rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 600;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .ailab-pill:hover {
      color: var(--text);
      background: var(--surface-3);
      border-color: var(--border-bright);
    }
    .ailab-pill.active {
      color: var(--brand-bright);
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 48%, transparent);
    }
  `],
})
export class AiLabNavComponent {}
