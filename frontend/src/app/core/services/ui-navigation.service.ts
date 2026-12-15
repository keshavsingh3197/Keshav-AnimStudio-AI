import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { UiNavigationItemConfig, UiNavigationSettings } from '../models/auth.models';
import { AuthService } from './auth.service';

export type NavWorkspaceGroupId = 'projects' | 'create' | 'lab' | 'library' | 'publish';

export type StudioBadgeTone =
  | 'ai'
  | 'live'
  | 'auto'
  | 'new'
  | 'pro'
  | 'vault'
  | 'studio'
  | 'warn'
  | 'ok'
  | 'err';

export interface StudioNavItem extends UiNavigationItemConfig {
  badge?: string;
  badgeTone?: StudioBadgeTone;
  emoji?: string;
  keywords?: readonly string[];
}

export interface NavWorkspaceGroup {
  id: NavWorkspaceGroupId;
  labelKey: string;
  fallbackLabel: string;
  items: StudioNavItem[];
}

interface NavItemMetadata {
  readonly badge?: string;
  readonly badgeTone?: StudioBadgeTone;
  readonly emoji: string;
  readonly description: string;
  readonly keywords: readonly string[];
}

const NAV_ITEM_METADATA: Readonly<Record<string, NavItemMetadata>> = {
  projects: {
    emoji: '🎬',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'Personal video projects, scenes, and timeline workspace',
    keywords: ['projects', 'timeline', 'workspace', 'video', 'dashboard', 'home', 'editor'],
  },
  'story-agent': {
    emoji: '📖',
    badge: 'AI',
    badgeTone: 'ai',
    description: 'AI Stories, Series, Pipeline, Live Movie (2D & 3D), Comedy & Animal Reel presets',
    keywords: ['story', 'stories', 'agent', 'script', 'series', 'pipeline', 'episodes', 'ai', 'live 2d movie', 'movie', 'spoof', 'cartoon'],
  },
  shorts: {
    emoji: '⚡',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'Vertical video clips, batch shorts manager & Drive handoff',
    keywords: ['shorts', 'reels', 'vertical', 'clips', 'batch', 'youtube shorts'],
  },
  'drop-studio': {
    emoji: '🎞️',
    badge: 'New',
    badgeTone: 'new',
    description: 'Drop clips or images directly to Make Final Video or Create Editable Project',
    keywords: ['drop', 'clips', 'quick', 'merge', 'images', 'fast video', 'builder'],
  },
  songs: {
    emoji: '🎵',
    badge: 'AI',
    badgeTone: 'ai',
    description: 'Compose AI songs with Google Lyria and prepare master Release Kits',
    keywords: ['music', 'songs', 'lyria', 'audio', 'compose', 'release kit', 'soundtrack'],
  },
  animate: {
    emoji: '✨',
    badge: 'AI',
    badgeTone: 'ai',
    description: 'Turn images or videos into animated MP4s with AI motion',
    keywords: ['animate', 'image to video', 'motion', 'mp4', 'ai lab', 'veo'],
  },
  'motion-copy': {
    emoji: '🕺',
    badge: 'AI',
    badgeTone: 'ai',
    description: 'Pose estimation and 3D motion transfer to avatars',
    keywords: ['motion', 'pose', 'avatar', '3d', 'transfer', 'dance', 'skeleton'],
  },
  'video-cartoon': {
    emoji: '🎭',
    badge: 'AI',
    badgeTone: 'ai',
    description: "Turn an uploaded video's people into your channel's cartoon cast",
    keywords: ['cartoon', 'recast', 'toon', 'character', 'cast', 'stylize', 'video to cartoon'],
  },
  tools: {
    emoji: '✂️',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'Audio/video downloading, chunking, extraction, and format conversions',
    keywords: ['media', 'tools', 'download', 'chunker', 'split', 'convert', 'extract', 'ffmpeg'],
  },
  'ml-studio': {
    emoji: '🧠',
    badge: 'ML',
    badgeTone: 'ok',
    description: 'Local ML models: YouTube A/B title predictor, bilingual semantic recommender, emotion active learning & AI bandit',
    keywords: ['ml', 'machine learning', 'predict', 'ridge', 'semantic', 'vector', 'emotion', 'bandit', 'shorts', 'hooks'],
  },
  'studio-vault': {
    emoji: '🎨',
    badge: 'Vault',
    badgeTone: 'vault',
    description: 'Reusable Characters, Channel Casts, Backgrounds, Effects & SFX',
    keywords: ['vault', 'characters', 'cast', 'backgrounds', 'effects', 'sfx', 'memes', 'library'],
  },
  youtube: {
    emoji: '▶️',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'YouTube channel dashboard, publishing board, analytics and SEO checkup',
    keywords: ['youtube', 'channel', 'upload', 'publish', 'analytics', 'seo', 'checkup'],
  },
  calendar: {
    emoji: '📅',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'Content schedule, topics, and saved inspiration links',
    keywords: ['calendar', 'schedule', 'plan', 'topics', 'links', 'content'],
  },
  automation: {
    emoji: '🤖',
    badge: 'Auto',
    badgeTone: 'auto',
    description: 'Automated daily pipelines, Comedy Studio, and channel routing',
    keywords: ['automation', 'auto post', 'daily', 'pipeline', 'comedy', 'routing', 'schedule'],
  },
  live: {
    emoji: '🔴',
    badge: 'Live',
    badgeTone: 'live',
    description: '24/7 YouTube live stream broadcaster & interactive live quiz',
    keywords: ['live', 'stream', 'broadcast', '24/7', 'quiz', 'obs', 'rtmp'],
  },
  camera: {
    emoji: '📷',
    badge: 'Live',
    badgeTone: 'live',
    description: 'Local camera capture, face masks, and privacy streaming',
    keywords: ['camera', 'webcam', 'masks', 'privacy', 'capture', 'record'],
  },
  collab: {
    emoji: '🎬',
    badge: 'Studio',
    badgeTone: 'studio',
    description: 'Record side-by-side duets, reactions, stitch, and commentary videos',
    keywords: ['duet', 'reaction', 'stitch', 'commentary', 'collab', 'side by side'],
  },
  admin: {
    emoji: '⚙️',
    badge: 'Admin',
    badgeTone: 'pro',
    description: 'Platform administration, channels, AI keys, quotas & server logs',
    keywords: ['admin', 'settings', 'channels', 'api keys', 'quotas', 'logs', 'server', 'gpu'],
  },
};

export const DEFAULT_UI_NAVIGATION_TABS: StudioNavItem[] = [
  { id: 'projects', label: 'Projects', path: '/projects', icon: 'projects', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['projects'] },
  { id: 'story-agent', label: 'Story Agent', path: '/story-agent', icon: 'story-agent', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['story-agent'] },
  { id: 'shorts', label: 'Shorts', path: '/shorts', icon: 'shorts', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['shorts'] },
  { id: 'drop-studio', label: 'Drop Clips', path: '/drop-studio', icon: 'drop-studio', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['drop-studio'] },
  { id: 'songs', label: 'Music Studio', path: '/songs', icon: 'songs', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['songs'] },
  { id: 'animate', label: 'Animate Lab', path: '/animate', icon: 'animate', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['animate'] },
  { id: 'motion-copy', label: 'Motion Copy', path: '/motion-copy', icon: 'motion-copy', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['motion-copy'] },
  { id: 'video-cartoon', label: 'Video → Cartoon', path: '/video-cartoon', icon: 'video-cartoon', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['video-cartoon'] },
  { id: 'tools', label: 'Media Studio', path: '/tools', icon: 'media-studio', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['tools'] },
  { id: 'ml-studio', label: 'ML Studio', path: '/ml-studio', icon: 'sparkles', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['ml-studio'] },
  { id: 'studio-vault', label: 'Creative Vault', path: '/studio-vault', icon: 'palette', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['studio-vault'] },
  { id: 'youtube', label: 'YouTube', path: '/youtube', icon: 'youtube', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: true, enabled: true, ...NAV_ITEM_METADATA['youtube'] },
  { id: 'calendar', label: 'Calendar', path: '/calendar', icon: 'calendar', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['calendar'] },
  { id: 'automation', label: 'Auto Post', path: '/automation', icon: 'sparkles', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['automation'] },
  { id: 'live', label: 'Go Live', path: '/live', icon: 'live', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: true, enabled: true, ...NAV_ITEM_METADATA['live'] },
  { id: 'camera', label: 'Camera Studio', path: '/live/camera', icon: 'camera', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['camera'] },
  { id: 'collab', label: 'Duet & Reaction', path: '/collab', icon: 'collab', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, ...NAV_ITEM_METADATA['collab'] },
  { id: 'admin', label: 'Admin', path: '/admin', icon: 'settings', visibleToAnonymous: false, visibleToMembers: false, requiresAuth: true, isSensitive: true, enabled: true, ...NAV_ITEM_METADATA['admin'] },
];

const WORKSPACE_GROUP_DEFS: ReadonlyArray<{
  id: NavWorkspaceGroupId;
  labelKey: string;
  fallbackLabel: string;
  itemIds: readonly string[];
}> = [
  { id: 'projects', labelKey: 'studio.nav.projects', fallbackLabel: 'Projects', itemIds: ['projects'] },
  { id: 'create', labelKey: 'studio.nav.group.create', fallbackLabel: 'Create', itemIds: ['story-agent', 'shorts', 'drop-studio', 'songs'] },
  { id: 'lab', labelKey: 'studio.nav.group.lab', fallbackLabel: 'AI Lab', itemIds: ['animate', 'motion-copy', 'video-cartoon', 'tools', 'ml-studio'] },
  { id: 'library', labelKey: 'studio.nav.group.library', fallbackLabel: 'Library', itemIds: ['studio-vault'] },
  { id: 'publish', labelKey: 'studio.nav.group.publish', fallbackLabel: 'Publish & Live', itemIds: ['youtube', 'calendar', 'automation', 'live', 'camera', 'collab'] },
];

const RETIRED_IDS = new Set(['comedy', 'clips', 'effects', 'animals', 'release', 'logs']);

/**
 * True when the item still shows the built-in English description (or none), so the UI may
 * swap in the translated `studio.navdesc.<id>` text. Admin-customised text is shown as typed.
 */
export function hasDefaultNavDescription(item: Pick<StudioNavItem, 'id' | 'description'>): boolean {
  const meta = NAV_ITEM_METADATA[item.id];
  return !!meta && (!item.description || item.description === meta.description);
}

/** Built-in badge text (`AI`, `Live`…) → its `studio.badge.*` key; custom badges have none. */
export function navBadgeKey(badge: string | undefined): string | null {
  if (!badge) return null;
  const known = Object.values(NAV_ITEM_METADATA).some((m) => m.badge === badge);
  return known ? `studio.badge.${badge.toLowerCase()}` : null;
}

function enrichNavItem(item: UiNavigationItemConfig): StudioNavItem {
  const existing = item as StudioNavItem;
  const meta = NAV_ITEM_METADATA[item.id];
  if (!meta) return existing;
  return {
    ...existing,
    badge: existing.badge ?? meta.badge,
    badgeTone: existing.badgeTone ?? meta.badgeTone,
    emoji: existing.emoji ?? meta.emoji,
    description: existing.description || meta.description,
    keywords: existing.keywords ?? meta.keywords,
  };
}

@Injectable({ providedIn: 'root' })
export class UiNavigationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = environment.apiUrl;

  readonly settings = signal<UiNavigationSettings>({
    enforceGuestRestrictions: true,
    schemaVersion: 2,
    tabs: DEFAULT_UI_NAVIGATION_TABS,
  });

  /**
   * Dynamically filters which navigation items are visible based on the current user's role
   * (Guest vs Authenticated Member vs Admin) and platform administrative policies.
   */
  readonly visibleNavItems = computed<StudioNavItem[]>(() => {
    const isAuthed = this.auth.isAuthenticated();
    const isAdmin = this.auth.isAdmin();
    const tabs = this.settings()?.tabs || DEFAULT_UI_NAVIGATION_TABS;

    return tabs
      .filter((item) => {
        if (!item.enabled) return false;
        if (RETIRED_IDS.has(item.id)) return false;

        if (item.id === 'admin' || item.id === 'logs') {
          return isAdmin;
        }

        if (!isAuthed) {
          if (!item.visibleToAnonymous) return false;
          if (item.isSensitive && !this.auth.anonymousPolicy().allowYouTubePublish) {
            return false;
          }
          return true;
        }

        return item.visibleToMembers;
      })
      .map(enrichNavItem);
  });

  /** Grouped top-level workspaces (5 creator groups; admin controls sit in the right utility area). */
  readonly workspaceGroups = computed<NavWorkspaceGroup[]>(() => {
    const visible = this.visibleNavItems().filter((t) => t.id !== 'admin' && t.id !== 'logs');
    const byId = new Map(visible.map((t) => [t.id, t]));
    const assigned = new Set<string>();

    const groups: NavWorkspaceGroup[] = [];
    for (const def of WORKSPACE_GROUP_DEFS) {
      const items: StudioNavItem[] = [];
      for (const id of def.itemIds) {
        const item = byId.get(id);
        if (item) {
          items.push(item);
          assigned.add(id);
        }
      }
      if (items.length > 0) {
        groups.push({
          id: def.id,
          labelKey: def.labelKey,
          fallbackLabel: def.fallbackLabel,
          items,
        });
      }
    }

    // Any extra custom tab configured server-side appears under AI Lab so nothing disappears.
    const extras = visible.filter((t) => !assigned.has(t.id));
    if (extras.length > 0) {
      const lab = groups.find((g) => g.id === 'lab');
      if (lab) {
        lab.items = [...lab.items, ...extras];
      } else {
        groups.push({ id: 'lab', labelKey: 'studio.nav.group.lab', fallbackLabel: 'AI Lab', items: extras });
      }
    }

    return groups;
  });

  /** Admin-only items shown in the topbar utility area. */
  readonly adminNavItems = computed<StudioNavItem[]>(() =>
    this.visibleNavItems().filter((t) => t.id === 'admin' || t.id === 'logs'),
  );

  constructor() {
    this.fetchNavigationConfig().subscribe();
  }

  fetchNavigationConfig(): Observable<UiNavigationSettings> {
    return this.http
      .get<ApiResponse<UiNavigationSettings>>(`${this.base}/api/system/ui-navigation`)
      .pipe(
        map((r) => r.data ?? { enforceGuestRestrictions: true, schemaVersion: 2, tabs: DEFAULT_UI_NAVIGATION_TABS }),
        tap((cfg) => {
          if (cfg && cfg.tabs && cfg.tabs.length > 0) {
            const needsV2Cleanup = (cfg.schemaVersion ?? 0) < 2;
            const retiredV2Ids = new Set(['queue', 'details']);
            const baseTabs = cfg.tabs
              .filter((t) => !RETIRED_IDS.has(t.id))
              .filter((t) => !needsV2Cleanup || !retiredV2Ids.has(t.id));

            const merged: StudioNavItem[] = [];
            const seen = new Set<string>();
            for (const t of baseTabs) {
              if (!seen.has(t.id)) {
                seen.add(t.id);
                merged.push(enrichNavItem(t));
              }
            }
            for (const def of DEFAULT_UI_NAVIGATION_TABS) {
              if (!seen.has(def.id)) {
                seen.add(def.id);
                merged.push(enrichNavItem(def));
              }
            }
            this.settings.set({ ...cfg, schemaVersion: 2, tabs: merged });
          }
        }),
        catchError(() =>
          of({ enforceGuestRestrictions: true, schemaVersion: 2, tabs: DEFAULT_UI_NAVIGATION_TABS }),
        ),
      );
  }

  canAccess(path: string): boolean {
    const isAuthed = this.auth.isAuthenticated();
    const isAdmin = this.auth.isAdmin();

    if (isAdmin) return true;

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    if (
      normalizedPath === '/youtube/details' ||
      normalizedPath.startsWith('/youtube/details?') ||
      normalizedPath === '/automation/comedy'
    ) {
      return true;
    }

    const tabs = this.settings()?.tabs || DEFAULT_UI_NAVIGATION_TABS;
    // Longest matching path wins so /live/camera isn't shadowed by /live, etc.
    const item = [...tabs]
      .filter((t) => normalizedPath === t.path || normalizedPath.startsWith(t.path + '/'))
      .sort((a, b) => b.path.length - a.path.length)[0];

    if (!item) return true;

    if (item.id === 'admin' || item.id === 'logs') {
      return isAdmin;
    }

    if (!isAuthed && (item.requiresAuth || item.isSensitive)) {
      return false;
    }

    return true;
  }

  /** Identifies which workspace group owns the current route URL for active-state highlighting. */
  groupIdForUrl(url: string): NavWorkspaceGroupId | null {
    const path = url.split(/[?#]/)[0] || '/';
    if (path === '/' || path.startsWith('/projects')) return 'projects';
    if (
      path.startsWith('/story-agent') ||
      path.startsWith('/story-template') ||
      path.startsWith('/shorts') ||
      path.startsWith('/drop-studio') ||
      path.startsWith('/songs') ||
      path.startsWith('/release') ||
      path.startsWith('/animals')
    ) {
      return 'create';
    }
    if (
      path.startsWith('/animate') ||
      path.startsWith('/motion-copy') ||
      path.startsWith('/video-cartoon') ||
      path.startsWith('/tools')
    ) {
      return 'lab';
    }
    if (path.startsWith('/studio-vault') || path.startsWith('/effects') || path.startsWith('/memes')) {
      return 'library';
    }
    if (
      path.startsWith('/youtube') ||
      path.startsWith('/calendar') ||
      path.startsWith('/automation') ||
      path.startsWith('/comedy') ||
      path.startsWith('/live') ||
      path.startsWith('/collab')
    ) {
      return 'publish';
    }
    return null;
  }
}
