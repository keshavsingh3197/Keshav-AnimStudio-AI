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

export interface AdminWorkspace {
  group: SettingsGroup;
  icon: string;
  defaultRoute: string;
  pages: readonly SettingsPage[];
}

export const SETTINGS_PAGES: readonly SettingsPage[] = [
  {
    id: 'overview', group: 'Overview', label: 'Overview', icon: '🏠', route: 'overview',
    description: 'Sign-ups, renders, machine health, AI, storage and recent changes at a glance.',
    keywords: ['dashboard', 'home', 'status', 'summary', 'attention', 'overview', 'health check', 'at a glance'],
  },
  // Channels & Branding
  {
    id: 'channels', group: 'Channels & Branding', label: 'Channels', icon: '📺', route: 'channels',
    description: 'Brand channels, Go Live stream keys, and connected YouTube accounts.',
    keywords: ['channel', 'channels', 'youtube', 'brand', 'add channel', 'rename', 'delete', 'duplicate', 'projects', 'stream key'],
  },
  {
    id: 'watermark', group: 'Channels & Branding', label: 'Watermark', icon: '🛡️', route: 'branding/watermark',
    description: 'Each channel\'s logo or text mark, its position, size and opacity.',
    keywords: ['brand', 'hallmark', 'logo', 'text', 'position', 'opacity', 'size', 'margin', 'colour', 'color', 'backplate'],
  },
  {
    id: 'end-card', group: 'Channels & Branding', label: 'End card', icon: '🎬', route: 'branding/end-card',
    description: 'Outro bumper, end-card graphic or support card per channel.',
    keywords: ['outro', 'bumper', 'end screen', 'qr', 'support', 'headline', 'language', 'hindi', 'transition', 'card'],
  },
  {
    id: 'publishing', group: 'Channels & Branding', label: 'YouTube publishing', icon: '▶️', route: 'branding/publishing',
    description: 'Default YouTube visibility, tags, description footer and central admin sync.',
    keywords: ['youtube', 'publish', 'upload', 'privacy', 'visibility', 'category', 'tags', 'footer', 'kids', 'connect', 'oauth'],
  },
  // AI & Stories
  {
    id: 'providers', group: 'AI & Stories', label: 'AI providers', icon: '🤖', route: 'providers',
    description: 'Which AI services write, draw, speak and transcribe, and in what fallback order.',
    keywords: ['groq', 'openrouter', 'ollama', 'lm studio', 'key', 'model', 'order', 'chain', 'image', 'speech', 'tts', 'whisper'],
  },
  {
    id: 'api-keys', group: 'AI & Stories', label: 'API key pools', icon: '🔑', route: 'api-keys',
    description: 'Encrypted multi-key vendor pools with priority failover and cooldown management.',
    keywords: ['api keys', 'google', 'gemini', 'ai studio', 'backup key', 'failover', 'rotation', 'quota', 'groq', 'openrouter'],
  },
  {
    id: 'usage', group: 'AI & Stories', label: 'AI usage', icon: '📊', route: 'usage',
    description: 'Requests, cache hits and errors per provider over recent days.',
    keywords: ['cost', 'tokens', 'limit', 'quota', 'requests', 'daily'],
  },
  {
    id: 'story-genres', group: 'AI & Stories', label: 'Story genres', icon: '📚', route: 'story-genres',
    description: 'Story Agent genre style guides, topics, scripture sources, tags and defaults.',
    keywords: ['story', 'story agent', 'genre', 'genres', 'devotional', 'funny', 'comedy', 'kids', 'moral', 'bedtime', 'topics', 'granth', 'sources'],
  },
  // Access & Users
  {
    id: 'signups', group: 'Access & Users', label: 'Sign-ups & members', icon: '🧑‍🤝‍🧑', route: 'signups',
    description: 'Approve or reject access requests and manage member accounts.',
    keywords: ['signup', 'sign up', 'register', 'registration', 'request', 'access request', 'approve', 'reject', 'pending', 'members', 'users', 'accounts', 'invite'],
  },
  {
    id: 'access', group: 'Access & Users', label: 'Quotas & navigation', icon: '🔐', route: 'access',
    description: 'UI navigation visibility, guest quotas, user session scopes and purge controls.',
    keywords: ['access', 'auth', 'roles', 'permissions', 'anonymous', 'guest', 'quota', 'navigation', 'tabs', 'pages', 'visibility', 'privacy', 'purge', 'security', 'rbac', 'scopes'],
  },
  // Operations & Logs
  {
    id: 'jobs', group: 'Operations & Logs', label: 'Render queue', icon: '🎞️', route: 'jobs',
    description: 'Global render queue: running, failed and finished jobs.',
    keywords: ['queue', 'job', 'cancel', 'retry', 'export', 'failed', 'renders'],
  },
  {
    id: 'health', group: 'Operations & Logs', label: 'Server health', icon: '🖥️', route: 'health',
    description: 'FFmpeg, encoders, yt-dlp and tools installed on this server.',
    keywords: ['ffmpeg', 'encoder', 'gpu', 'qsv', 'nvenc', 'yt-dlp', 'fonts', 'health', 'version', 'machine'],
  },
  {
    id: 'cloud-gpu', group: 'Operations & Logs', label: 'Cloud GPU', icon: '☁️', route: 'cloud-gpu',
    description: 'Start and stop the Google Cloud T4 render machine, costs and idle auto-stop.',
    keywords: ['gpu', 't4', 'nvidia', 'google cloud', 'compute engine', 'vm', 'cost', 'billing', 'auto-stop', 'idle'],
  },
  {
    id: 'storage', group: 'Operations & Logs', label: 'Storage', icon: '💾', route: 'storage',
    description: 'Space used by media and renders, by folder, and storage quota.',
    keywords: ['disk', 'space', 'quota', 'gb', 'folder', 'usage', 'size', 'free'],
  },
  {
    id: 'logs', group: 'Operations & Logs', label: 'Server logs', icon: '📟', route: 'logs',
    description: 'Rolling daily server logs and client session diagnostic entries.',
    keywords: ['logs', 'server logs', 'errors', 'diagnostics', 'terminal', 'stdout', 'debug'],
  },
  {
    id: 'activity', group: 'Operations & Logs', label: 'Audit log', icon: '📜', route: 'activity',
    description: 'Who changed which admin setting, and when.',
    keywords: ['audit', 'log', 'history', 'changes', 'activity'],
  },
  // Settings
  {
    id: 'app-settings', group: 'Settings', label: 'Application settings', icon: '⚙️', route: 'settings',
    description: 'Runtime settings, UI localization policy, render quality, limits and streaming options.',
    keywords: ['config', 'configuration', 'appsettings', 'websettings', 'refresh', 'reload', 'crf', 'preset', 'fps', 'timeout', 'limit', 'language', 'localization', 'hindi'],
  },
  {
    id: 'video-engine', group: 'Settings', label: 'Video engine', icon: '🎥', route: 'video-engine',
    description: 'Default video engine for new videos: Godot 3D, Fast 2D, WebGL 3D or Auto.',
    keywords: ['engine', 'render', 'renderer', 'godot', '3d', '2d', 'cpu', 'webgl', 'default', 'auto'],
  },
  {
    id: 'chunking', group: 'Settings', label: 'Video chunking', icon: '✂️', route: 'media/chunking',
    description: 'Default segment length and timeline image duration.',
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
