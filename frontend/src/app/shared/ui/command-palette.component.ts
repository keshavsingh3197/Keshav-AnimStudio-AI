import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Params, Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { LocaleService } from '../../core/services/locale.service';
import { ThemeService } from '../../core/services/theme.service';
import {
  NavWorkspaceGroupId,
  StudioBadgeTone,
  UiNavigationService,
  hasDefaultNavDescription,
} from '../../core/services/ui-navigation.service';
import { SETTINGS_PAGES } from '../../features/admin/settings-registry';

export type StudioCommandCategory = 'all' | 'create' | 'lab' | 'library' | 'publish' | 'admin';

export interface StudioCommandEntry {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly category: Exclude<StudioCommandCategory, 'all'>;
  readonly groupLabel: string;
  readonly icon: string;
  readonly badge?: string;
  readonly badgeTone?: StudioBadgeTone;
  readonly route?: string;
  readonly queryParams?: Params | null;
  readonly keywords?: readonly string[];
  readonly action?: () => void;
}

interface DisplayedCommandItem {
  readonly key: string;
  readonly entry: StudioCommandEntry;
  readonly section: string;
  readonly isSectionStart: boolean;
  readonly index: number;
}

const RECENT_STORAGE_KEY = 'animstudio.ui.recentRoutes.v1';
const MAX_RECENT = 5;

/** Command-palette text key for a slug (`Story Hub` → `studio.cmd.group.story-hub`). */
function cmdSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const CATEGORY_TABS: ReadonlyArray<{ readonly id: StudioCommandCategory; readonly label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'create', label: 'Create' },
  { id: 'lab', label: 'AI Lab' },
  { id: 'library', label: 'Library' },
  { id: 'publish', label: 'Publish & Live' },
  { id: 'admin', label: 'Admin' },
];

const SUB_HUB_DIRECTORY: readonly StudioCommandEntry[] = [
  {
    id: 'sub:story-board',
    label: 'Story Pipeline Board',
    description: 'Track stories across drafting, voice, visuals, and render stages',
    category: 'create',
    groupLabel: 'Story Hub',
    icon: '▦',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/story-agent/board',
    keywords: ['story', 'board', 'pipeline', 'kanban', 'stages', 'workflow'],
  },
  {
    id: 'sub:story-series',
    label: 'Story Series',
    description: 'Manage recurring multi-episode stories and shared continuity',
    category: 'create',
    groupLabel: 'Story Hub',
    icon: '📚',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/story-agent/series',
    keywords: ['series', 'episodes', 'seasons', 'story', 'continuity'],
  },
  {
    id: 'sub:story-template',
    label: 'Story Templates & Batch Pack',
    description: 'Generate structured story packs from reusable templates',
    category: 'create',
    groupLabel: 'Story Hub',
    icon: '🧩',
    badge: 'AI',
    badgeTone: 'ai',
    route: '/story-template',
    keywords: ['template', 'templates', 'batch', 'pack', 'story'],
  },
  {
    id: 'sub:animals',
    label: 'Animal Reels Studio',
    description: 'Create viral AI animal short videos and animated characters',
    category: 'create',
    groupLabel: 'Story Hub',
    icon: '🐾',
    badge: 'AI',
    badgeTone: 'ai',
    route: '/animals',
    keywords: ['animal', 'animals', 'reels', 'pets', 'wildlife', 'shorts'],
  },
  {
    id: 'sub:comedy',
    label: 'Comedy Studio',
    description: '3D comedy skits, character banter, and rapid reel generation',
    category: 'create',
    groupLabel: 'Story Hub',
    icon: '🎭',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/automation/comedy',
    keywords: ['comedy', 'funny', 'skits', 'humor', '3d', 'jokes', 'reels'],
  },
  {
    id: 'sub:shorts-library',
    label: 'Shorts Drive Library',
    description: 'Browse rendered shorts and Google Drive handoff files',
    category: 'create',
    groupLabel: 'Create',
    icon: '☁️',
    badge: 'Vault',
    badgeTone: 'vault',
    route: '/shorts/library',
    keywords: ['shorts', 'drive', 'library', 'handoff', 'phone', 'downloads'],
  },
  {
    id: 'sub:release-kit',
    label: 'Music Master & Release Kit',
    description: 'Master tracks, generate artwork, and bundle release assets',
    category: 'create',
    groupLabel: 'Music Studio',
    icon: '💿',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/release',
    keywords: ['release', 'kit', 'master', 'music', 'album', 'cover', 'distribution'],
  },
  {
    id: 'sub:vault-effects',
    label: 'Effects, SFX & Reaction Clips',
    description: 'Reusable overlays, transitions, meme reactions, and sound effects',
    category: 'library',
    groupLabel: 'Creative Vault',
    icon: '✨',
    badge: 'Vault',
    badgeTone: 'vault',
    route: '/studio-vault',
    queryParams: { tab: 'effects' },
    keywords: ['effects', 'sfx', 'memes', 'reactions', 'overlays', 'sounds', 'vault'],
  },
  {
    id: 'sub:youtube-queue',
    label: 'YouTube Publishing Board',
    description: 'Queue, schedule, and publish rendered videos to connected channels',
    category: 'publish',
    groupLabel: 'YouTube',
    icon: '📤',
    badge: 'Auto',
    badgeTone: 'auto',
    route: '/youtube/queue',
    keywords: ['publish', 'queue', 'board', 'upload', 'youtube', 'schedule'],
  },
  {
    id: 'sub:youtube-analysis',
    label: 'YouTube Channel Analytics',
    description: 'Review channel growth, retention signals, and top performing videos',
    category: 'publish',
    groupLabel: 'YouTube',
    icon: '📈',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/youtube/analysis',
    keywords: ['analytics', 'analysis', 'stats', 'views', 'channel', 'youtube'],
  },
  {
    id: 'sub:youtube-checkup',
    label: 'YouTube SEO Checkup',
    description: 'Audit titles, descriptions, tags, and metadata before publishing',
    category: 'publish',
    groupLabel: 'YouTube',
    icon: '🔎',
    badge: 'AI',
    badgeTone: 'ai',
    route: '/youtube/checkup',
    keywords: ['seo', 'checkup', 'audit', 'tags', 'metadata', 'youtube'],
  },
  {
    id: 'sub:youtube-details',
    label: 'Video Details Lookup',
    description: 'Inspect YouTube video metadata and thumbnails from video IDs',
    category: 'publish',
    groupLabel: 'YouTube',
    icon: '🧾',
    badge: 'Studio',
    badgeTone: 'studio',
    route: '/youtube/details',
    keywords: ['details', 'lookup', 'video id', 'metadata', 'youtube'],
  },
  {
    id: 'sub:calendar-links',
    label: 'Saved Inspiration Links',
    description: 'Bookmark reference videos, topics, and research links for upcoming shoots',
    category: 'publish',
    groupLabel: 'Calendar',
    icon: '🔗',
    badge: 'Vault',
    badgeTone: 'vault',
    route: '/calendar/links',
    keywords: ['links', 'bookmarks', 'sources', 'inspiration', 'calendar'],
  },
];

function mapGroupToCategory(groupId: NavWorkspaceGroupId): Exclude<StudioCommandCategory, 'all'> {
  return groupId === 'projects' ? 'create' : groupId;
}

function loadRecentRoutes(): string[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is string => typeof p === 'string' && p.startsWith('/')).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function saveRecentRoutes(routes: readonly string[]): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(routes.slice(0, MAX_RECENT)));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

/**
 * Global `Ctrl+K` / `Cmd+K` Studio Command Palette & Feature Directory.
 *
 * Searches every accessible studio workspace, sub-hub, AI tool, library, publishing tool,
 * Admin settings page, and quick studio preference action with full keyboard navigation
 * (`↑`, `↓`, `Enter`, `Esc`), category filters, feature badges, and recent-route tracking.
 */
@Component({
  selector: 'app-command-palette',
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
  },
  template: `
    @if (open()) {
      <div class="ui-cp-backdrop" (mousedown)="onBackdropClick($event)">
        <div
          class="ui-cp-panel"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="locale.t('studio.cmd.paletteAria')">
          <div class="ui-cp-search-row">
            <svg
              class="ui-cp-search-ico"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              stroke="currentColor"
              stroke-width="2.1"
              fill="none"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>

            <input
              #searchInput
              type="search"
              class="ui-cp-input"
              [placeholder]="locale.t('studio.cmd.placeholder')"
              [attr.aria-label]="locale.t('studio.cmd.searchAria')"
              [value]="query()"
              (input)="onQueryInput($event)"
              (keydown)="onInputKeydown($event)" />

            @if (query()) {
              <button
                type="button"
                class="ui-cp-clear"
                [attr.aria-label]="locale.t('studio.logs.clearSearch')"
                (click)="clearQuery()">&#10005;</button>
            }

            <button
              type="button"
              class="ui-cp-esc-btn"
              [attr.aria-label]="locale.t('studio.cmd.close')"
              (click)="close()">
              <kbd>Esc</kbd>
            </button>
          </div>

          <div class="ui-cp-cats" role="tablist" [attr.aria-label]="locale.t('studio.cmd.filterArea')">
            @for (cat of visibleCategories(); track cat.id) {
              <button
                type="button"
                role="tab"
                class="ui-cp-cat"
                [class.active]="category() === cat.id"
                [attr.aria-selected]="category() === cat.id"
                (click)="setCategory(cat.id)">
                <span>{{ locale.t('studio.cmd.cat.' + cat.id, cat.label) }}</span>
                <span class="ui-cp-cat-n">{{ categoryCounts()[cat.id] }}</span>
              </button>
            }
          </div>

          <div #listEl class="ui-cp-list" role="listbox" [attr.aria-label]="locale.t('studio.cmd.listAria')">
            @if (displayedItems().length === 0) {
              <div class="ui-cp-empty">
                <span class="ui-cp-empty-ico" aria-hidden="true">⌕</span>
                <p>{{ locale.t('studio.cmd.noMatch', '', { q: query().trim() }) }}</p>
                <button type="button" class="ui-btn ui-btn-sm" (click)="resetSearch()">{{ locale.t('studio.cmd.showAll') }}</button>
              </div>
            } @else {
              @for (item of displayedItems(); track item.key) {
                @if (item.isSectionStart) {
                  <div class="ui-cp-section">{{ item.section }}</div>
                }
                <button
                  type="button"
                  role="option"
                  class="ui-cp-item"
                  [class.is-active]="item.index === activeIndex()"
                  [attr.aria-selected]="item.index === activeIndex()"
                  [attr.data-cp-index]="item.index"
                  (mouseenter)="activeIndex.set(item.index)"
                  (click)="execute(item.entry)">
                  <span class="ui-cp-item-ico" aria-hidden="true">{{ item.entry.icon }}</span>
                  <span class="ui-cp-item-body">
                    <span class="ui-cp-item-head">
                      <strong class="ui-cp-item-title">{{ item.entry.label }}</strong>
                      @if (item.entry.badge) {
                        <span [class]="badgeClass(item.entry.badgeTone)">{{ locale.t('studio.badge.' + item.entry.badge.toLowerCase(), item.entry.badge) }}</span>
                      }
                      <span class="ui-cp-item-group">{{ item.entry.groupLabel }}</span>
                    </span>
                    <span class="ui-cp-item-desc">{{ item.entry.description }}</span>
                  </span>
                  <span class="ui-cp-item-go" aria-hidden="true">↵</span>
                </button>
              }
            }
          </div>

          <footer class="ui-cp-foot">
            <span class="ui-cp-hints">
              <span><kbd>↑</kbd><kbd>↓</kbd> {{ locale.t('studio.cmd.navigate') }}</span>
              <span><kbd>↵</kbd> {{ locale.t('studio.activity.open') }}</span>
              <span><kbd>Esc</kbd> {{ locale.t('studio.common.close') }}</span>
            </span>
            <span class="ui-cp-total">{{ displayedItems().length === 1 ? locale.t('studio.cmd.result1') : locale.t('studio.cmd.resultN', '', { n: displayedItems().length }) }}</span>
          </footer>
        </div>
      </div>
    }
  `,
  styles: [`
    .ui-cp-backdrop {
      position: fixed;
      inset: 0;
      z-index: var(--z-modal, 1100);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: min(11vh, 88px) 1rem 1.5rem;
      background: var(--scrim);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      animation: ui-cp-fade 0.12s ease;
    }

    .ui-cp-panel {
      width: min(680px, 100%);
      max-height: min(76vh, 620px);
      display: flex;
      flex-direction: column;
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border-bright);
      border-radius: 16px;
      box-shadow: var(--shadow-lg), var(--inner-highlight);
      overflow: hidden;
      animation: ui-cp-pop 0.14s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .ui-cp-search-row {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.82rem 1rem;
      border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface-2) 65%, var(--surface));
    }

    .ui-cp-search-ico {
      color: var(--brand-bright);
      flex-shrink: 0;
    }

    .ui-cp-input {
      flex: 1 1 auto;
      min-width: 0;
      padding: 0.18rem 0;
      border: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      color: var(--text);
      font-size: 0.98rem;
      font-weight: 500;
    }

    .ui-cp-input:focus {
      outline: none;
      box-shadow: none !important;
    }

    .ui-cp-clear,
    .ui-cp-esc-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.2rem 0.45rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--muted);
      font: inherit;
      font-size: 0.74rem;
      box-shadow: none;
      cursor: pointer;
      flex-shrink: 0;
    }

    .ui-cp-clear:hover,
    .ui-cp-esc-btn:hover {
      background: var(--surface-3);
      color: var(--text);
      border-color: var(--border-bright);
      transform: none;
      box-shadow: none;
    }

    .ui-cp-esc-btn kbd {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
    }

    .ui-cp-cats {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      padding: 0.55rem 0.9rem;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--surface);
    }

    .ui-cp-cat {
      display: inline-flex;
      align-items: center;
      gap: 0.32rem;
      padding: 0.25rem 0.62rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-dim);
      font: inherit;
      font-size: 0.75rem;
      font-weight: 650;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }

    .ui-cp-cat:hover {
      background: var(--surface-3);
      border-color: var(--border-bright);
      color: var(--text);
      transform: none;
      box-shadow: none;
    }

    .ui-cp-cat.active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 50%, transparent);
      color: var(--brand-bright);
    }

    .ui-cp-cat-n {
      font-size: 0.68rem;
      font-weight: 800;
      opacity: 0.78;
      font-variant-numeric: tabular-nums;
    }

    .ui-cp-list {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 0.45rem 0.55rem 0.7rem;
      display: flex;
      flex-direction: column;
      gap: 0.18rem;
    }

    .ui-cp-section {
      padding: 0.5rem 0.55rem 0.22rem;
      font-size: 0.68rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }

    .ui-cp-section:first-child {
      padding-top: 0.2rem;
    }

    .ui-cp-item {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      width: 100%;
      padding: 0.56rem 0.7rem;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text);
      text-align: left;
      font: inherit;
      font-weight: 500;
      white-space: normal;
      box-shadow: none;
      cursor: pointer;
      transition: background-color 0.1s ease, border-color 0.1s ease;
    }

    .ui-cp-item:hover,
    .ui-cp-item.is-active {
      background: var(--brand-subtle);
      border-color: color-mix(in srgb, var(--brand) 38%, transparent);
      transform: none;
      box-shadow: none;
    }

    .ui-cp-item-ico {
      display: grid;
      place-items: center;
      width: 2.15rem;
      height: 2.15rem;
      flex: 0 0 auto;
      border-radius: 9px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 1rem;
      line-height: 1;
    }

    .ui-cp-item.is-active .ui-cp-item-ico {
      border-color: color-mix(in srgb, var(--brand) 45%, transparent);
      background: var(--surface);
    }

    .ui-cp-item-body {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
    }

    .ui-cp-item-head {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .ui-cp-item-title {
      font-size: 0.87rem;
      font-weight: 700;
      color: var(--text);
    }

    .ui-cp-item.is-active .ui-cp-item-title {
      color: var(--brand-bright);
    }

    .ui-cp-item-group {
      margin-left: auto;
      font-size: 0.7rem;
      font-weight: 650;
      color: var(--muted);
    }

    .ui-cp-item-desc {
      font-size: 0.76rem;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ui-cp-item-go {
      flex: 0 0 auto;
      font-family: var(--font-mono);
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--brand-bright);
      opacity: 0;
      transition: opacity 0.1s ease;
    }

    .ui-cp-item.is-active .ui-cp-item-go {
      opacity: 1;
    }

    .ui-cp-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
      padding: 2.2rem 1rem;
      text-align: center;
      color: var(--muted);
      font-size: 0.86rem;
    }

    .ui-cp-empty p {
      margin: 0;
    }

    .ui-cp-empty-ico {
      font-size: 1.5rem;
      opacity: 0.65;
    }

    .ui-cp-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.55rem 0.95rem;
      border-top: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface-2) 65%, var(--surface));
      font-size: 0.72rem;
      color: var(--muted);
    }

    .ui-cp-hints {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }

    .ui-cp-hints kbd {
      display: inline-block;
      margin-right: 0.2rem;
      padding: 0.06rem 0.34rem;
      border-radius: 4px;
      border: 1px solid var(--border-bright);
      background: var(--surface);
      color: var(--text-dim);
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
    }

    .ui-cp-total {
      font-weight: 650;
      font-variant-numeric: tabular-nums;
    }

    @keyframes ui-cp-fade {
      from { opacity: 0; }
    }

    @keyframes ui-cp-pop {
      from { opacity: 0; transform: translateY(-6px) scale(0.985); }
    }

    @media (prefers-reduced-motion: reduce) {
      .ui-cp-backdrop,
      .ui-cp-panel {
        animation: none;
      }
    }

    @media (max-width: 560px) {
      .ui-cp-backdrop {
        padding: 0.65rem;
      }
      .ui-cp-item-group {
        display: none;
      }
      .ui-cp-hints {
        display: none;
      }
    }
  `],
})
export class UiCommandPaletteComponent {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly uiNav = inject(UiNavigationService);
  private readonly auth = inject(AuthService);
  protected readonly locale = inject(LocaleService);
  private readonly theme = inject(ThemeService);

  readonly open = input<boolean>(false);
  readonly extraEntries = input<readonly StudioCommandEntry[]>([]);
  readonly recentRoutesInput = input<readonly string[] | null>(null);
  readonly closed = output<void>();

  readonly query = signal('');
  readonly category = signal<StudioCommandCategory>('all');
  readonly activeIndex = signal(0);
  private readonly ownRecentRoutes = signal<readonly string[]>(loadRecentRoutes());
  private readonly recentRoutes = computed<readonly string[]>(
    () => this.recentRoutesInput() ?? this.ownRecentRoutes(),
  );

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly listEl = viewChild<ElementRef<HTMLElement>>('listEl');
  private opener: HTMLElement | null = null;

  readonly visibleCategories = computed(() =>
    CATEGORY_TABS.filter((c) => c.id !== 'admin' || this.auth.isAdmin()),
  );

  readonly allEntries = computed<readonly StudioCommandEntry[]>(() => {
    const out: StudioCommandEntry[] = [];
    const seenRoutes = new Set<string>();

    // 1. Primary workspace navigation items (respects guest/member/admin visibility).
    for (const group of this.uiNav.workspaceGroups()) {
      const cat = mapGroupToCategory(group.id);
      const groupLabel = this.locale.t(group.labelKey, group.fallbackLabel);
      for (const item of group.items) {
        seenRoutes.add(item.path);
        out.push({
          id: `nav:${item.id}`,
          label: this.locale.tabLabel(item.id, item.label),
          description: hasDefaultNavDescription(item)
            ? this.locale.t(`studio.navdesc.${item.id}`, item.description || groupLabel)
            : item.description || groupLabel,
          category: cat,
          groupLabel,
          icon: item.emoji || '✦',
          badge: item.badge,
          badgeTone: item.badgeTone,
          route: item.path,
          keywords: item.keywords,
        });
      }
    }

    // 2. Sub-hub tools & secondary views accessible to the current session.
    for (const sub of SUB_HUB_DIRECTORY) {
      if (sub.route && !this.uiNav.canAccess(sub.route)) continue;
      if (sub.route && !sub.queryParams && seenRoutes.has(sub.route)) continue;
      const key = `studio.cmd.${sub.id.replace(/^sub:/, '')}`;
      out.push({
        ...sub,
        label: this.locale.t(`${key}.label`, sub.label),
        description: this.locale.t(`${key}.desc`, sub.description),
        groupLabel: this.locale.t(`studio.cmd.group.${cmdSlug(sub.groupLabel)}`, sub.groupLabel),
      });
    }

    // 3. Admin console settings pages (admins only).
    if (this.auth.isAdmin()) {
      for (const page of SETTINGS_PAGES) {
        out.push({
          id: `admin:${page.id}`,
          label: this.locale.t(`studio.cmd.admin.${page.id}.label`, page.label),
          description: this.locale.t(`studio.cmd.admin.${page.id}.desc`, page.description),
          category: 'admin',
          groupLabel: `${this.locale.t('studio.nav.admin')} · ${this.locale.t(`studio.cmd.admingroup.${cmdSlug(page.group)}`, page.group)}`,
          icon: page.icon,
          badge: 'Admin',
          badgeTone: 'pro',
          route: `/admin/${page.route}`,
          keywords: [...page.keywords, 'admin', page.group.toLowerCase()],
        });
      }
    }

    // 4. Caller-supplied extra commands + quick theme toggle.
    for (const extra of this.extraEntries()) {
      out.push(extra);
    }

    out.push({
      id: 'action:toggle-theme',
      label: this.theme.theme() === 'dark' ? this.locale.t('studio.shell.toLight') : this.locale.t('studio.shell.toDark'),
      description: this.locale.t('studio.cmd.themeDesc'),
      category: 'library',
      groupLabel: this.locale.t('studio.cmd.preferences'),
      icon: this.theme.theme() === 'dark' ? '☀️' : '🌙',
      badge: 'Studio',
      badgeTone: 'studio',
      keywords: ['theme', 'dark', 'light', 'appearance', 'mode', 'color'],
      action: () => this.theme.toggle(),
    });

    return out;
  });

  readonly categoryCounts = computed<Record<StudioCommandCategory, number>>(() => {
    const entries = this.allEntries();
    const q = this.query().trim().toLowerCase();
    const matched = q ? entries.filter((e) => this.scoreEntry(e, q) > 0) : entries;
    const counts: Record<StudioCommandCategory, number> = {
      all: matched.length,
      create: 0,
      lab: 0,
      library: 0,
      publish: 0,
      admin: 0,
    };
    for (const entry of matched) {
      counts[entry.category]++;
    }
    return counts;
  });

  readonly displayedItems = computed<readonly DisplayedCommandItem[]>(() => {
    const entries = this.allEntries();
    const cat = this.category();
    const q = this.query().trim().toLowerCase();
    const rows: DisplayedCommandItem[] = [];
    let index = 0;

    if (q) {
      const scored = entries
        .filter((e) => cat === 'all' || e.category === cat)
        .map((entry) => ({ entry, score: this.scoreEntry(entry, q) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label));

      let lastSection = '';
      for (const { entry } of scored) {
        const section = entry.category === 'admin' ? this.locale.t('studio.cmd.sec.admin') : this.locale.t('studio.cmd.sec.matching');
        rows.push({
          key: `q:${entry.id}`,
          entry,
          section,
          isSectionStart: section !== lastSection,
          index: index++,
        });
        lastSection = section;
      }
      return rows;
    }

    if (cat === 'all') {
      const byRoute = new Map<string, StudioCommandEntry>();
      for (const entry of entries) {
        if (entry.route && !entry.queryParams && !byRoute.has(entry.route)) {
          byRoute.set(entry.route, entry);
        }
      }

      const recentEntries: StudioCommandEntry[] = [];
      for (const route of this.recentRoutes()) {
        const found = byRoute.get(route);
        if (found) recentEntries.push(found);
      }

      recentEntries.forEach((entry, idx) => {
        rows.push({
          key: `recent:${entry.id}`,
          entry,
          section: this.locale.t('studio.cmd.sec.recent'),
          isSectionStart: idx === 0,
          index: index++,
        });
      });
    }

    const sectionOrder: ReadonlyArray<{ cat: Exclude<StudioCommandCategory, 'all'>; title: string }> = [
      { cat: 'create', title: this.locale.t('studio.cmd.sec.create') },
      { cat: 'lab', title: this.locale.t('studio.cmd.sec.lab') },
      { cat: 'library', title: this.locale.t('studio.cmd.sec.library') },
      { cat: 'publish', title: this.locale.t('studio.cmd.sec.publish') },
      { cat: 'admin', title: this.locale.t('studio.cmd.sec.admin') },
    ];

    for (const sec of sectionOrder) {
      if (cat !== 'all' && cat !== sec.cat) continue;
      const items = entries.filter((e) => e.category === sec.cat);
      items.forEach((entry, idx) => {
        rows.push({
          key: `dir:${entry.id}`,
          entry,
          section: sec.title,
          isSectionStart: idx === 0,
          index: index++,
        });
      });
    }

    return rows;
  });

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const path = (event.urlAfterRedirects || '').split(/[?#]/)[0];
      if (!path || path === '/' || path === '/not-found' || path.startsWith('/youtube/callback')) {
        return;
      }
      this.recordRecentRoute(path);
    });

    // Focus search input on open and restore opener focus on close.
    effect(() => {
      const isOpen = this.open();
      untracked(() => {
        if (isOpen) {
          this.opener = this.document.activeElement as HTMLElement | null;
          this.query.set('');
          this.category.set('all');
          this.activeIndex.set(0);
          queueMicrotask(() => this.searchInput()?.nativeElement.focus());
        } else if (this.opener?.isConnected) {
          this.opener.focus();
          this.opener = null;
        }
      });
    });

    // Keep activeIndex in bounds whenever results change.
    effect(() => {
      const len = this.displayedItems().length;
      untracked(() => {
        if (len === 0) {
          this.activeIndex.set(0);
        } else if (this.activeIndex() >= len) {
          this.activeIndex.set(0);
        }
      });
    });
  }

  onEscape(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this.close();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  protected onQueryInput(event: Event): void {
    const val = (event.target as HTMLInputElement | null)?.value ?? '';
    this.query.set(val);
    this.activeIndex.set(0);
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    const items = this.displayedItems();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (items.length === 0) return;
      const next = (this.activeIndex() + 1) % items.length;
      this.activeIndex.set(next);
      this.scrollActiveIntoView(next);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length === 0) return;
      const prev = (this.activeIndex() - 1 + items.length) % items.length;
      this.activeIndex.set(prev);
      this.scrollActiveIntoView(prev);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const selected = items[this.activeIndex()];
      if (selected) this.execute(selected.entry);
    }
  }

  protected setCategory(cat: StudioCommandCategory): void {
    this.category.set(cat);
    this.activeIndex.set(0);
    this.searchInput()?.nativeElement.focus();
  }

  protected clearQuery(): void {
    this.query.set('');
    this.activeIndex.set(0);
    this.searchInput()?.nativeElement.focus();
  }

  protected resetSearch(): void {
    this.query.set('');
    this.category.set('all');
    this.activeIndex.set(0);
    this.searchInput()?.nativeElement.focus();
  }

  protected execute(entry: StudioCommandEntry): void {
    this.close();
    if (entry.action) {
      entry.action();
      return;
    }
    if (entry.route) {
      void this.router.navigate([entry.route], {
        queryParams: entry.queryParams ?? undefined,
      });
    }
  }

  protected close(): void {
    this.closed.emit();
  }

  protected badgeClass(tone?: StudioBadgeTone): string {
    return tone ? `studio-badge studio-badge--${tone}` : 'studio-badge studio-badge--studio';
  }

  private scoreEntry(entry: StudioCommandEntry, q: string): number {
    const label = entry.label.toLowerCase();
    if (label === q) return 100;
    if (label.startsWith(q)) return 80;
    if (label.includes(q)) return 60;
    if (entry.badge?.toLowerCase() === q) return 50;
    if (entry.keywords?.some((k) => k.toLowerCase().startsWith(q))) return 45;
    if (entry.keywords?.some((k) => k.toLowerCase().includes(q))) return 35;
    if (entry.groupLabel.toLowerCase().includes(q)) return 25;
    if (entry.description.toLowerCase().includes(q)) return 15;
    if (entry.route?.toLowerCase().includes(q)) return 10;
    return 0;
  }

  private recordRecentRoute(path: string): void {
    const next = [path, ...this.ownRecentRoutes().filter((p) => p !== path)].slice(0, MAX_RECENT);
    this.ownRecentRoutes.set(next);
    saveRecentRoutes(next);
  }

  private scrollActiveIntoView(index: number): void {
    queueMicrotask(() => {
      const container = this.listEl()?.nativeElement;
      if (!container) return;
      const activeEl = container.querySelector<HTMLElement>(`[data-cp-index="${index}"]`);
      activeEl?.scrollIntoView({ block: 'nearest' });
    });
  }
}
