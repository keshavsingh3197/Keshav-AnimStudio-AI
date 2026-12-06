import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { UiNavigationItemConfig, UiNavigationSettings } from '../models/auth.models';
import { AuthService } from './auth.service';

export type NavWorkspaceGroupId = 'projects' | 'create' | 'lab' | 'library' | 'publish';

export interface NavWorkspaceGroup {
  id: NavWorkspaceGroupId;
  labelKey: string;
  fallbackLabel: string;
  items: UiNavigationItemConfig[];
}

export const DEFAULT_UI_NAVIGATION_TABS: UiNavigationItemConfig[] = [
  { id: 'projects', label: 'Projects', path: '/projects', icon: 'projects', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Personal video projects and timeline workspace' },
  { id: 'story-agent', label: 'Story Agent', path: '/story-agent', icon: 'story-agent', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Stories, Series, Pipeline, Comedy & Animal Reel presets' },
  { id: 'shorts', label: 'Shorts', path: '/shorts', icon: 'shorts', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Vertical video clips and batch shorts manager' },
  { id: 'drop-studio', label: 'Drop Clips', path: '/drop-studio', icon: 'drop-studio', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Drop clips or images directly to Make Final Video or Create Editable Project' },
  { id: 'songs', label: 'Music Studio', path: '/songs', icon: 'songs', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, description: 'Compose AI songs with Google Lyria and prepare master Release Kits' },
  { id: 'animate', label: 'Animate Lab', path: '/animate', icon: 'animate', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Turn images or videos into animated MP4s' },
  { id: 'motion-copy', label: 'Motion Copy', path: '/motion-copy', icon: 'motion-copy', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Pose estimation and motion transfer to avatars' },
  { id: 'video-cartoon', label: 'Video → Cartoon', path: '/video-cartoon', icon: 'video-cartoon', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, description: "Turn an uploaded video's people into your channel's cartoon cast" },
  { id: 'tools', label: 'Media Studio', path: '/tools', icon: 'media-studio', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Audio/video downloading, chunking, extraction, and format conversions' },
  { id: 'studio-vault', label: 'Creative Vault', path: '/studio-vault', icon: 'palette', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Reusable Characters, Channel Casts, Backgrounds, Effects & SFX' },
  { id: 'youtube', label: 'YouTube', path: '/youtube', icon: 'youtube', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: true, enabled: true, description: 'YouTube channel dashboard, publishing board, analytics and SEO checkup' },
  { id: 'calendar', label: 'Calendar', path: '/calendar', icon: 'calendar', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, description: 'Content schedule, topics, and saved links' },
  { id: 'automation', label: 'Auto Post', path: '/automation', icon: 'sparkles', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, description: 'Automated daily pipelines, Comedy Studio, and channel routing' },
  { id: 'live', label: 'Go Live', path: '/live', icon: 'live', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: true, enabled: true, description: '24/7 YouTube live stream broadcaster & live quiz' },
  { id: 'camera', label: 'Camera Studio', path: '/live/camera', icon: 'camera', visibleToAnonymous: true, visibleToMembers: true, requiresAuth: false, isSensitive: false, enabled: true, description: 'Local camera capture, face masks, and privacy streaming' },
  { id: 'collab', label: 'Duet & Reaction', path: '/collab', icon: 'collab', visibleToAnonymous: false, visibleToMembers: true, requiresAuth: true, isSensitive: false, enabled: true, description: 'Record side-by-side duets, reactions, stitch, and commentary videos' },
  { id: 'admin', label: 'Admin', path: '/admin', icon: 'settings', visibleToAnonymous: false, visibleToMembers: false, requiresAuth: true, isSensitive: true, enabled: true, description: 'Platform administration, channels, AI keys, quotas & server logs' },
];

const WORKSPACE_GROUP_DEFS: ReadonlyArray<{
  id: NavWorkspaceGroupId;
  labelKey: string;
  fallbackLabel: string;
  itemIds: readonly string[];
}> = [
  { id: 'projects', labelKey: 'studio.nav.projects', fallbackLabel: 'Projects', itemIds: ['projects'] },
  { id: 'create', labelKey: 'studio.nav.group.create', fallbackLabel: 'Create', itemIds: ['story-agent', 'shorts', 'drop-studio', 'songs'] },
  { id: 'lab', labelKey: 'studio.nav.group.lab', fallbackLabel: 'AI Lab', itemIds: ['animate', 'motion-copy', 'video-cartoon', 'tools'] },
  { id: 'library', labelKey: 'studio.nav.group.library', fallbackLabel: 'Library', itemIds: ['studio-vault'] },
  { id: 'publish', labelKey: 'studio.nav.group.publish', fallbackLabel: 'Publish & Live', itemIds: ['youtube', 'calendar', 'automation', 'live', 'camera', 'collab'] },
];

const RETIRED_IDS = new Set(['comedy', 'clips', 'effects', 'animals', 'release', 'logs']);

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
  readonly visibleNavItems = computed<UiNavigationItemConfig[]>(() => {
    const isAuthed = this.auth.isAuthenticated();
    const isAdmin = this.auth.isAdmin();
    const tabs = this.settings()?.tabs || DEFAULT_UI_NAVIGATION_TABS;

    return tabs.filter((item) => {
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
    });
  });

  /** Grouped top-level workspaces (5 creator groups; admin controls sit in the right utility area). */
  readonly workspaceGroups = computed<NavWorkspaceGroup[]>(() => {
    const visible = this.visibleNavItems().filter((t) => t.id !== 'admin' && t.id !== 'logs');
    const byId = new Map(visible.map((t) => [t.id, t]));
    const assigned = new Set<string>();

    const groups: NavWorkspaceGroup[] = [];
    for (const def of WORKSPACE_GROUP_DEFS) {
      const items: UiNavigationItemConfig[] = [];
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
  readonly adminNavItems = computed<UiNavigationItemConfig[]>(() =>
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

            const merged: UiNavigationItemConfig[] = [];
            const seen = new Set<string>();
            for (const t of baseTabs) {
              if (!seen.has(t.id)) {
                seen.add(t.id);
                merged.push(t);
              }
            }
            for (const def of DEFAULT_UI_NAVIGATION_TABS) {
              if (!seen.has(def.id)) {
                seen.add(def.id);
                merged.push(def);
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
    if (normalizedPath === '/youtube/details' || normalizedPath.startsWith('/youtube/details?')) {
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
