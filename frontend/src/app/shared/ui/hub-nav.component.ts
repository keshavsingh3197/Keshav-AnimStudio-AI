import { Component, inject, input } from '@angular/core';
import { Params, RouterLink, RouterLinkActive } from '@angular/router';

import { LocaleService } from '../../core/services/locale.service';

export type UiHubBadgeTone = 'ai' | 'live' | 'auto' | 'new' | 'brand' | 'ok';

export interface UiHubNavItem {
  readonly label: string;
  /** Translation key for `label` (the English label stays as the fallback). */
  readonly labelKey?: string;
  readonly route: string | readonly string[];
  readonly queryParams?: Params | null;
  readonly exact?: boolean;
  readonly icon?: string;
  readonly badge?: string;
  readonly badgeTone?: UiHubBadgeTone;
  readonly count?: number | null;
  readonly title?: string;
  /** Translation key for `title`. */
  readonly titleKey?: string;
}

const BADGE_CLASS: Record<UiHubBadgeTone, string> = {
  ai: 'studio-badge studio-badge--ai',
  live: 'studio-badge studio-badge--live',
  auto: 'studio-badge studio-badge--auto',
  new: 'studio-badge studio-badge--new',
  brand: 'studio-badge studio-badge--studio',
  ok: 'studio-badge studio-badge--ok',
};

/**
 * Shared Obsidian Studio 2.0 pill-tab hub navigation strip.
 * Supports horizontal scrolling on mobile, active brand glow, icons,
 * semantic feature badges (`AI`, `Live`, `Auto`, `New`, `Studio`), live count badges,
 * and an optional trailing `[hubNavEnd]` projection slot.
 */
@Component({
  selector: 'app-hub-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="ui-hub-nav" [attr.aria-label]="ariaLabel() || locale.t('studio.hub.sectionNav')">
      <div class="ui-hub-track">
        @for (item of items(); track trackItem(item)) {
          <a
            class="ui-hub-pill"
            [routerLink]="item.route"
            [queryParams]="item.queryParams ?? null"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
            [title]="itemTitle(item)">
            @if (item.icon) {
              <span class="ui-hub-ico" aria-hidden="true">{{ item.icon }}</span>
            }
            <span class="ui-hub-label">{{ itemLabel(item) }}</span>
            @if (item.badge) {
              <span [class]="badgeClass(item.badgeTone)">{{ locale.t('studio.badge.' + item.badge.toLowerCase(), item.badge) }}</span>
            }
            @if (item.count != null) {
              <span class="ui-hub-count">{{ item.count }}</span>
            }
          </a>
        }
      </div>
      <div class="ui-hub-end">
        <ng-content select="[hubNavEnd]" />
      </div>
    </nav>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ui-hub-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.55rem;
      margin-bottom: 1rem;
      padding-bottom: 0.72rem;
      border-bottom: 1px solid var(--border);
    }

    .ui-hub-track {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.42rem;
      min-width: 0;
    }

    .ui-hub-end {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      flex-shrink: 0;
    }

    .ui-hub-end:empty {
      display: none;
    }

    .ui-hub-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      padding: 0.4rem 0.82rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 650;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, box-shadow 0.16s ease;
    }

    .ui-hub-pill:hover {
      color: var(--text);
      background: var(--surface-3);
      border-color: var(--border-bright);
    }

    .ui-hub-pill.active {
      color: var(--brand-bright);
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 52%, transparent);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--brand) 22%, transparent);
    }

    .ui-hub-ico {
      font-size: 0.92em;
      line-height: 1;
    }

    .ui-hub-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.25rem;
      padding: 0.04rem 0.36rem;
      border-radius: 999px;
      background: var(--ov-2);
      color: inherit;
      font-size: 0.7rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 720px) {
      .ui-hub-nav {
        flex-wrap: wrap;
      }

      .ui-hub-track {
        flex-wrap: nowrap;
        overflow-x: auto;
        width: 100%;
        padding-bottom: 0.2rem;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }

      .ui-hub-track::-webkit-scrollbar {
        display: none;
      }
    }
  `],
})
export class UiHubNavComponent {
  readonly items = input.required<readonly UiHubNavItem[]>();
  readonly ariaLabel = input<string>('');
  protected readonly locale = inject(LocaleService);

  protected itemLabel(item: UiHubNavItem): string {
    return item.labelKey ? this.locale.t(item.labelKey, item.label) : item.label;
  }

  protected itemTitle(item: UiHubNavItem): string {
    if (item.titleKey) return this.locale.t(item.titleKey, item.title ?? '');
    return item.title || this.itemLabel(item);
  }

  protected trackItem(item: UiHubNavItem): string {
    const routeKey = Array.isArray(item.route) ? item.route.join('/') : item.route;
    return `${routeKey}:${item.label}`;
  }

  protected badgeClass(tone?: UiHubBadgeTone): string {
    return tone ? BADGE_CLASS[tone] : 'studio-badge studio-badge--studio';
  }
}
