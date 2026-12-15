import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';

import { ActivityPanelComponent } from './activity-panel.component';
import { LoginModalComponent } from '../shared/login-modal.component';
import { SessionTimeoutComponent } from '../shared/session-timeout.component';
import { SocialIconComponent } from '../shared/social-icon.component';
import { GlobalLoaderComponent } from '../shared/global-loader.component';
import { UiCommandPaletteComponent } from '../shared/ui/command-palette.component';
import { ActivityService } from '../core/services/activity.service';
import { AuthService } from '../core/services/auth.service';
import { EcosystemConfigService } from '../core/services/ecosystem-config.service';
import { LocaleService } from '../core/services/locale.service';
import { SessionTimeoutService } from '../core/services/session-timeout.service';
import { ShortsService } from '../core/services/shorts.service';
import { StatusService } from '../core/services/status.service';
import { ThemeService } from '../core/services/theme.service';
import {
  NavWorkspaceGroupId,
  StudioBadgeTone,
  StudioNavItem,
  UiNavigationService,
  hasDefaultNavDescription,
  navBadgeKey,
} from '../core/services/ui-navigation.service';

/** How often the Shorts attention badge is re-read. */
const SHORTS_ATTENTION_MS = 5 * 60 * 1000;
const RECENT_ROUTES_KEY = 'animstudio.ui.recentRoutes.v1';
const MAX_RECENT_ROUTES = 5;

function readRecentRoutes(): string[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_ROUTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((p): p is string => typeof p === 'string' && p.startsWith('/')).slice(0, MAX_RECENT_ROUTES)
      : [];
  } catch {
    return [];
  }
}

export type ShellMenuId = NavWorkspaceGroupId | 'admin' | 'account' | 'ecosystem';

/**
 * The frame every studio screen sits in:
 * - Clean 6-group top navigation bar with feature-badged dropdown menus (zero horizontal scrolling)
 * - Quick-jump `Ctrl+K` Studio Command Palette & Feature Directory
 * - Compact utility area (Search trigger, Activity bell with live job count, Working pill, Admin link, Account popover)
 * - Chromeless pass-through for transparent OBS overlays (`data: { chromeless: true }`)
 */
@Component({
  selector: 'app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ActivityPanelComponent,
    LoginModalComponent,
    SessionTimeoutComponent,
    SocialIconComponent,
    GlobalLoaderComponent,
    UiCommandPaletteComponent,
  ],
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)',
    '(document:keydown.escape)': 'closeAllMenus()',
    '(document:click)': 'onDocumentClick($event)',
  },
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent {
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly ecosystem = inject(EcosystemConfigService);
  readonly locale = inject(LocaleService);
  readonly sessionTimeout = inject(SessionTimeoutService);
  readonly uiNav = inject(UiNavigationService);
  readonly status = inject(StatusService);
  readonly activity = inject(ActivityService);
  private readonly shorts = inject(ShortsService);

  private readonly banner = viewChild<ElementRef<HTMLElement>>('banner');

  readonly openMenu = signal<ShellMenuId | null>(null);
  readonly mobileNavOpen = signal(false);
  readonly commandPaletteOpen = signal(false);
  readonly activityToggleTick = signal(0);
  readonly recentRoutes = signal<readonly string[]>(readRecentRoutes());
  readonly signingOut = signal(false);
  readonly chromeless = signal(this.isRouteChromeless(this.router.routerState.snapshot.root));
  readonly currentUrl = signal(this.router.url || '/projects');

  readonly activeGroup = computed<NavWorkspaceGroupId | null>(() =>
    this.uiNav.groupIdForUrl(this.currentUrl()),
  );
  readonly isAdminRoute = computed(() => {
    const p = this.currentUrl().split(/[?#]/)[0];
    return p.startsWith('/admin') || p.startsWith('/logs');
  });

  readonly activeJobCount = computed(() => this.activity.running().length);
  readonly failedJobCount = computed(
    () => this.activity.finished().filter((i) => i.state === 'failed').length,
  );

  // Recreate the active route tree only when its data owner changes, not on token renewal.
  private readonly pageScope = computed(() => {
    const user = this.auth.user();
    return this.auth.isAuthenticated() && user
      ? `member:${user.userId}`
      : `guest:${this.auth.guestId()}`;
  });
  readonly pageScopes = computed(() => [{ key: this.pageScope() }]);

  readonly shortsAttention = this.shorts.attentionCount;
  readonly year = new Date().getFullYear();

  readonly userInitial = computed(() => {
    const u = this.auth.user();
    return ((u?.displayName || u?.email || 'U').trim()[0] || 'U').toUpperCase();
  });

  readonly userShortName = computed(() => {
    const u = this.auth.user();
    const raw = u?.displayName?.trim() || u?.email?.split('@')[0] || this.locale.t('studio.shell.account');
    return raw.length > 18 ? raw.slice(0, 17) + '…' : raw;
  });

  constructor() {
    this.ecosystem.ensureLoaded();
    this.locale.init();

    // Poll Shorts attention badge per data owner.
    effect((onCleanup) => {
      this.pageScope();
      untracked(() => {
        this.shorts.attentionCount.set(0);
        const onShortsOverview =
          /^\/shorts(?:[/?]|$)/.test(this.router.url) && !this.router.url.startsWith('/shorts/library');
        let attention: { unsubscribe(): void } | null = onShortsOverview
          ? null
          : this.refreshShortsAttention();
        const timer = setInterval(() => {
          attention?.unsubscribe();
          attention = this.refreshShortsAttention();
        }, SHORTS_ATTENTION_MS);

        onCleanup(() => {
          clearInterval(timer);
          attention?.unsubscribe();
        });
      });
    });

    // Bring new status/error banners into view smoothly.
    effect(() => {
      const message = this.status.error();
      const notice = this.status.latestNotice();
      const element = this.banner()?.nativeElement;
      if (element && (message !== null || notice !== null)) {
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    // Sync route state, chromeless flag, menu closure, and scroll-to-top on navigation.
    let path = this.router.url.split(/[?#]/)[0];
    let popstate = false;
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        popstate = event.navigationTrigger === 'popstate';
      }
      if (!(event instanceof NavigationEnd)) return;

      this.openMenu.set(null);
      this.mobileNavOpen.set(false);
      this.commandPaletteOpen.set(false);
      this.currentUrl.set(event.urlAfterRedirects);
      this.chromeless.set(this.isRouteChromeless(this.router.routerState.snapshot.root));

      const next = event.urlAfterRedirects.split(/[?#]/)[0];
      if (next && next !== '/' && next !== '/not-found' && !next.startsWith('/youtube/callback')) {
        const updated = [next, ...this.recentRoutes().filter((p) => p !== next)].slice(0, MAX_RECENT_ROUTES);
        this.recentRoutes.set(updated);
        try {
          localStorage.setItem(RECENT_ROUTES_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage quota or private-mode errors.
        }
      }
      if (next !== path && !popstate) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      path = next;
    });
  }

  onDocumentKeydown(event: KeyboardEvent): void {
    if (this.chromeless()) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openMenu.set(null);
      this.mobileNavOpen.set(false);
      this.commandPaletteOpen.update((open) => !open);
    }
  }

  openCommandPalette(): void {
    this.openMenu.set(null);
    this.mobileNavOpen.set(false);
    this.commandPaletteOpen.set(true);
  }

  toggleActivityPanel(): void {
    this.activityToggleTick.update((n) => n + 1);
  }

  toggleMenu(id: ShellMenuId, event: Event): void {
    event.stopPropagation();
    this.openMenu.update((curr) => (curr === id ? null : id));
  }

  toggleMobileNav(): void {
    this.openMenu.set(null);
    this.mobileNavOpen.update((v) => !v);
  }

  closeAllMenus(): void {
    this.openMenu.set(null);
    this.mobileNavOpen.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.openMenu()) return;
    const target = event.target as Node | null;
    if (target && this.host.nativeElement.contains(target)) {
      const insideMenu = (target as HTMLElement).closest?.('[data-shell-menu]');
      if (insideMenu) return;
    }
    this.openMenu.set(null);
  }

  /** Menu description in the UI language (admin-customised descriptions are shown as typed). */
  navDescription(item: StudioNavItem): string {
    if (hasDefaultNavDescription(item)) return this.locale.t(`studio.navdesc.${item.id}`, item.description ?? '');
    return item.description ?? '';
  }

  badgeLabel(item: StudioNavItem): string {
    const key = navBadgeKey(item.badge);
    return key ? this.locale.t(key, item.badge) : item.badge ?? '';
  }

  badgeClass(tone?: StudioBadgeTone): string {
    return tone ? `studio-badge studio-badge--${tone}` : 'studio-badge studio-badge--studio';
  }

  signOut(): void {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    this.openMenu.set(null);
    this.status.showNotice(this.locale.t('studio.shell.signingOut'));

    this.auth.logout().subscribe({
      next: () => {
        this.signingOut.set(false);
        this.status.showNotice(this.locale.t('studio.shell.signedOutOk'));
        window.location.href = '/projects';
      },
      error: () => {
        this.signingOut.set(false);
        this.status.showNotice(this.locale.t('studio.shell.signedOut'));
        window.location.href = '/projects';
      },
    });
  }

  private refreshShortsAttention() {
    return this.shorts.attention().subscribe({
      error: () => undefined,
    });
  }

  private isRouteChromeless(snapshot: ActivatedRouteSnapshot): boolean {
    let curr: ActivatedRouteSnapshot | null = snapshot;
    while (curr) {
      if (curr.data?.['chromeless'] === true) return true;
      curr = curr.firstChild;
    }
    return false;
  }
}
