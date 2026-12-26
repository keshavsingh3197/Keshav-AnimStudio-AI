import { tr } from './admin-i18n';

/**
 * Every page of the Admin Console, organized into 6 clean top-level workspaces so the
 * sidebar stays compact while `/` search still jumps directly to any sub-tab or control.
 */
export interface SettingsPage {
  id: string;
  group: SettingsGroup;
  label: string;
  icon: string;
  /** Relative to /admin. */
  route: string;
  description: string;
  keywords: readonly string[];
}

export const SETTINGS_GROUPS = ['Overview', 'Channels & Branding', 'AI & Stories', 'Access & Users', 'Operations & Logs', 'Settings'] as const;
export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

const GROUP_KEYS: Record<SettingsGroup, string> = {
  Overview: 'studio.admin.registry.group.overview',
  'Channels & Branding': 'studio.admin.registry.group.channels-branding',
  'AI & Stories': 'studio.admin.registry.group.ai-stories',
  'Access & Users': 'studio.admin.registry.group.access-users',
  'Operations & Logs': 'studio.admin.registry.group.operations-logs',
  Settings: 'studio.admin.registry.group.settings',
};

/** The group's name in the active UI language (the group value itself stays English). */
export function groupLabel(group: SettingsGroup): string {
  return tr(GROUP_KEYS[group]);
}

export interface AdminWorkspace {
  group: SettingsGroup;
  icon: string;
  defaultRoute: string;
  pages: readonly SettingsPage[];
}

export const SETTINGS_PAGES: readonly SettingsPage[] = [
  {
    id: 'overview', group: 'Overview', get label() { return tr('studio.admin.registry.overview.label'); }, icon: '🏠', route: 'overview',
    get description() { return tr('studio.admin.registry.overview.description'); },
    keywords: ['dashboard', 'home', 'status', 'summary', 'attention', 'overview', 'health check', 'at a glance'],
  },
  // Channels & Branding
  {
    id: 'channels', group: 'Channels & Branding', get label() { return tr('studio.admin.registry.channels.label'); }, icon: '📺', route: 'channels',
    get description() { return tr('studio.admin.registry.channels.description'); },
    keywords: ['channel', 'channels', 'youtube', 'brand', 'add channel', 'rename', 'delete', 'duplicate', 'projects', 'stream key'],
  },
  {
    id: 'watermark', group: 'Channels & Branding', get label() { return tr('studio.admin.registry.watermark.label'); }, icon: '🛡️', route: 'branding/watermark',
    get description() { return tr('studio.admin.registry.watermark.description'); },
    keywords: ['brand', 'hallmark', 'logo', 'text', 'position', 'opacity', 'size', 'margin', 'colour', 'color', 'backplate'],
  },
  {
    id: 'end-card', group: 'Channels & Branding', get label() { return tr('studio.admin.registry.end-card.label'); }, icon: '🎬', route: 'branding/end-card',
    get description() { return tr('studio.admin.registry.end-card.description'); },
    keywords: ['outro', 'bumper', 'end screen', 'qr', 'support', 'headline', 'language', 'hindi', 'transition', 'card'],
  },
  {
    id: 'publishing', group: 'Channels & Branding', get label() { return tr('studio.admin.registry.publishing.label'); }, icon: '▶️', route: 'branding/publishing',
    get description() { return tr('studio.admin.registry.publishing.description'); },
    keywords: ['youtube', 'publish', 'upload', 'privacy', 'visibility', 'category', 'tags', 'footer', 'kids', 'connect', 'oauth'],
  },
  // AI & Stories
  {
    id: 'providers', group: 'AI & Stories', get label() { return tr('studio.admin.registry.providers.label'); }, icon: '🤖', route: 'providers',
    get description() { return tr('studio.admin.registry.providers.description'); },
    keywords: ['groq', 'openrouter', 'ollama', 'lm studio', 'key', 'model', 'order', 'chain', 'image', 'speech', 'tts', 'whisper'],
  },
  {
    id: 'api-keys', group: 'AI & Stories', get label() { return tr('studio.admin.registry.api-keys.label'); }, icon: '🔑', route: 'api-keys',
    get description() { return tr('studio.admin.registry.api-keys.description'); },
    keywords: ['api keys', 'google', 'gemini', 'ai studio', 'backup key', 'failover', 'rotation', 'quota', 'groq', 'openrouter'],
  },
  {
    id: 'usage', group: 'AI & Stories', get label() { return tr('studio.admin.registry.usage.label'); }, icon: '📊', route: 'usage',
    get description() { return tr('studio.admin.registry.usage.description'); },
    keywords: ['cost', 'tokens', 'limit', 'quota', 'requests', 'daily'],
  },
  {
    id: 'story-genres', group: 'AI & Stories', get label() { return tr('studio.admin.registry.story-genres.label'); }, icon: '📚', route: 'story-genres',
    get description() { return tr('studio.admin.registry.story-genres.description'); },
    keywords: ['story', 'story agent', 'genre', 'genres', 'devotional', 'funny', 'comedy', 'kids', 'moral', 'bedtime', 'topics', 'granth', 'sources'],
  },
  // Access & Users
  {
    id: 'signups', group: 'Access & Users', get label() { return tr('studio.admin.registry.signups.label'); }, icon: '🧑‍🤝‍🧑', route: 'signups',
    get description() { return tr('studio.admin.registry.signups.description'); },
    keywords: ['signup', 'sign up', 'register', 'registration', 'request', 'access request', 'approve', 'reject', 'pending', 'members', 'users', 'accounts', 'invite'],
  },
  {
    id: 'access', group: 'Access & Users', get label() { return tr('studio.admin.registry.access.label'); }, icon: '🔐', route: 'access',
    get description() { return tr('studio.admin.registry.access.description'); },
    keywords: ['access', 'auth', 'roles', 'permissions', 'anonymous', 'guest', 'quota', 'navigation', 'tabs', 'pages', 'visibility', 'privacy', 'purge', 'security', 'rbac', 'scopes'],
  },
  // Operations & Logs
  {
    id: 'jobs', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.jobs.label'); }, icon: '🎞️', route: 'jobs',
    get description() { return tr('studio.admin.registry.jobs.description'); },
    keywords: ['queue', 'job', 'cancel', 'retry', 'export', 'failed', 'renders'],
  },
  {
    id: 'health', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.health.label'); }, icon: '🖥️', route: 'health',
    get description() { return tr('studio.admin.registry.health.description'); },
    keywords: ['ffmpeg', 'encoder', 'gpu', 'qsv', 'nvenc', 'yt-dlp', 'fonts', 'health', 'version', 'machine'],
  },
  {
    id: 'cloud-gpu', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.cloud-gpu.label'); }, icon: '☁️', route: 'cloud-gpu',
    get description() { return tr('studio.admin.registry.cloud-gpu.description'); },
    keywords: ['gpu', 't4', 'nvidia', 'google cloud', 'compute engine', 'vm', 'cost', 'billing', 'auto-stop', 'idle'],
  },
  {
    id: 'storage', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.storage.label'); }, icon: '💾', route: 'storage',
    get description() { return tr('studio.admin.registry.storage.description'); },
    keywords: ['disk', 'space', 'quota', 'gb', 'folder', 'usage', 'size', 'free'],
  },
  {
    id: 'logs', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.logs.label'); }, icon: '📟', route: 'logs',
    get description() { return tr('studio.admin.registry.logs.description'); },
    keywords: ['logs', 'server logs', 'errors', 'diagnostics', 'terminal', 'stdout', 'debug'],
  },
  {
    id: 'activity', group: 'Operations & Logs', get label() { return tr('studio.admin.registry.activity.label'); }, icon: '📜', route: 'activity',
    get description() { return tr('studio.admin.registry.activity.description'); },
    keywords: ['audit', 'log', 'history', 'changes', 'activity'],
  },
  // Settings
  {
    id: 'app-settings', group: 'Settings', get label() { return tr('studio.admin.registry.app-settings.label'); }, icon: '⚙️', route: 'settings',
    get description() { return tr('studio.admin.registry.app-settings.description'); },
    keywords: ['config', 'configuration', 'appsettings', 'websettings', 'refresh', 'reload', 'crf', 'preset', 'fps', 'timeout', 'limit', 'language', 'localization', 'hindi'],
  },
  {
    id: 'video-engine', group: 'Settings', get label() { return tr('studio.admin.registry.video-engine.label'); }, icon: '🎥', route: 'video-engine',
    get description() { return tr('studio.admin.registry.video-engine.description'); },
    keywords: ['engine', 'render', 'renderer', 'godot', '3d', '2d', 'cpu', 'webgl', 'default', 'auto'],
  },
  {
    id: 'chunking', group: 'Settings', get label() { return tr('studio.admin.registry.chunking.label'); }, icon: '✂️', route: 'media/chunking',
    get description() { return tr('studio.admin.registry.chunking.description'); },
    keywords: ['split', 'segment', 'duration', 'seconds', 'shorts', 'chunk'],
  },
];

const GROUP_ICONS: Record<SettingsGroup, string> = {
  Overview: '🏠',
  'Channels & Branding': '📺',
  'AI & Stories': '🤖',
  'Access & Users': '🔐',
  'Operations & Logs': '🖥️',
  Settings: '⚙️',
};

export const ADMIN_WORKSPACES: readonly AdminWorkspace[] = SETTINGS_GROUPS.map((group) => {
  const pages = SETTINGS_PAGES.filter((p) => p.group === group);
  return {
    group,
    icon: GROUP_ICONS[group],
    defaultRoute: pages[0].route,
    pages,
  };
});

export interface SettingsMatch {
  page: SettingsPage;
  via: string | null;
}

/** Ranked: label prefix, then label, then a control's keyword, then the description. */
export function searchSettings(query: string): SettingsMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: { m: SettingsMatch; score: number }[] = [];
  for (const page of SETTINGS_PAGES) {
    const label = page.label.toLowerCase();
    const keyword = page.keywords.find((k) => k.includes(q));
    const score = label.startsWith(q) ? 4
      : label.includes(q) ? 3
      : keyword ? 2
      : page.description.toLowerCase().includes(q) ? 1 : 0;
    if (score > 0) scored.push({ m: { page, via: score === 2 ? keyword! : null }, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.m);
}
