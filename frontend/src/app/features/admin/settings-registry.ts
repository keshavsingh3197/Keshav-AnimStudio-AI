/**
 * Every page of server settings, as data.
 * <p>
 * The sidebar, its groups and the search box are all drawn from this list, so a new
 * setting is one entry here - not a new tab squeezed into a row that already overflows.
 * `keywords` names the individual controls on the page: search matches them, which is
 * what lets someone type "opacity" or "qr" and land on the right page without knowing
 * where it lives.
 * </p>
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

export const SETTINGS_GROUPS = ['Home', 'Branding', 'Media', 'AI', 'Security', 'System'] as const;
export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

export const SETTINGS_PAGES: readonly SettingsPage[] = [
  {
    id: 'overview', group: 'Home', label: 'Overview', icon: '🏠', route: 'overview',
    description: 'What needs a decision, what is broken and what is fine - sign-ups, renders, machine health, AI, storage and recent changes at a glance.',
    keywords: ['dashboard', 'home', 'status', 'summary', 'attention', 'overview', 'health check', 'at a glance'],
  },
  {
    id: 'channels', group: 'Branding', label: 'Channels', icon: '📺', route: 'channels',
    description: 'Every brand channel: add, rename, duplicate, remove, and how many projects use each.',
    keywords: ['channel', 'channels', 'youtube', 'brand', 'add channel', 'rename', 'delete', 'duplicate', 'projects'],
  },
  {
    id: 'watermark', group: 'Branding', label: 'Watermark', icon: '🛡️', route: 'branding/watermark',
    description: 'Each channel\'s logo or text mark, its position, size and opacity.',
    keywords: ['brand', 'hallmark', 'logo', 'text', 'position', 'opacity', 'size', 'margin', 'colour', 'color', 'backplate', 'youtube'],
  },
  {
    id: 'end-card', group: 'Branding', label: 'End card', icon: '🎬', route: 'branding/end-card',
    description: 'Outro bumper, end-card graphic or support card per channel.',
    keywords: ['outro', 'bumper', 'end screen', 'qr', 'support', 'headline', 'language', 'hindi', 'transition', 'card'],
  },
  {
    id: 'publishing', group: 'Branding', label: 'YouTube publishing', icon: '▶️', route: 'branding/publishing',
    description: 'Which YouTube channel each brand channel uploads to, and its default visibility, tags and description footer.',
    keywords: ['youtube', 'publish', 'upload', 'privacy', 'visibility', 'category', 'tags', 'footer', 'kids', 'connect', 'oauth'],
  },
  {
    id: 'video-engine', group: 'Media', label: 'Video engine', icon: '🎥', route: 'video-engine',
    description: 'The engine every new video starts with: Godot 3D, Fast 2D, WebGL 3D or Auto.',
    keywords: ['engine', 'render', 'renderer', 'godot', '3d', '2d', 'cpu', 'webgl', 'unity', 'default', 'auto', 'video'],
  },
  {
    id: 'storage', group: 'Media', label: 'Storage', icon: '💾', route: 'storage',
    description: 'Space used by media and renders, by folder, and the storage quota.',
    keywords: ['disk', 'space', 'quota', 'gb', 'folder', 'usage', 'size', 'free'],
  },
  {
    id: 'chunking', group: 'Media', label: 'Video chunking', icon: '✂️', route: 'media/chunking',
    description: 'Default segment length when long videos are split into clips.',
    keywords: ['split', 'segment', 'duration', 'seconds', 'shorts', 'chunk'],
  },
  {
    id: 'api-keys', group: 'AI', label: 'API keys', icon: '🔑', route: 'api-keys',
    description: 'Manage multiple Google (Gemini) and vendor API keys with automatic quota failover, priority ordering, editing, testing and deletion.',
    keywords: ['api keys', 'google', 'gemini', 'ai studio', 'videogenerator', 'famsphere', 'backup key', 'failover', 'rotation', 'quota', 'groq', 'openrouter'],
  },
  {
    id: 'providers', group: 'AI', label: 'AI providers', icon: '🤖', route: 'providers',
    description: 'Which AI services write, draw, speak and transcribe, and in what order.',
    keywords: ['groq', 'openrouter', 'ollama', 'lm studio', 'key', 'api key', 'model', 'order', 'chain', 'image', 'speech', 'tts', 'whisper'],
  },
  {
    id: 'story-genres', group: 'AI', label: 'Story genres', icon: '📚', route: 'story-genres',
    description: 'The kinds of story the Story Agent makes - devotional, funny, kids, bedtime - with each one\'s style, topics, Granth sources, defaults, tags and links.',
    keywords: ['story', 'story agent', 'genre', 'genres', 'devotional', 'funny', 'comedy', 'kids', 'moral', 'bedtime', 'motivational', 'explainer', 'folk', 'topics', 'granth', 'sources', 'scripture', 'tags', 'hashtags', 'links', 'style guide', 'prompt'],
  },
  {
    id: 'usage', group: 'AI', label: 'AI usage', icon: '📊', route: 'usage',
    description: 'Requests and spend per provider over recent days.',
    keywords: ['cost', 'tokens', 'limit', 'quota', 'requests', 'daily'],
  },
  {
    id: 'signups', group: 'Security', label: 'Sign-ups & members', icon: '🧑‍🤝‍🧑', route: 'signups',
    description: 'Access requests from the sign-in dialog: approve or reject them, and switch AnimStudio-only members off or on.',
    keywords: ['signup', 'sign up', 'register', 'registration', 'request', 'access request', 'approve', 'reject', 'pending', 'members', 'users', 'accounts', 'invite', 'sso', 'studiouser', 'deactivate', 'ban'],
  },
  {
    id: 'access', group: 'Security', label: 'Access & UI Navigation', icon: '🔐', route: 'access',
    description: 'UI navigation tabs, anonymous visitor quotas, user session scopes, and YouTube integration boundaries.',
    keywords: ['access', 'auth', 'roles', 'permissions', 'anonymous', 'guest', 'quota', 'navigation', 'tabs', 'pages', 'visibility', 'privacy', 'purge', 'drive', 'channels', 'security', 'rbac', 'users', 'free tier', 'scopes'],
  },
  {
    id: 'app-settings', group: 'System', label: 'Application settings', icon: '⚙️', route: 'settings',
    description: 'Render quality, timeouts, import limits, streaming and YouTube options - stored in the database, applied without a deploy.',
    keywords: ['config', 'configuration', 'appsettings', 'websettings', 'refresh', 'reload', 'crf', 'preset', 'fps', 'timeout', 'limit', 'restart', 'yt-dlp', 'client id', 'redirect', 'shorts', 'auto shorts', 'batch', 'max batch'],
  },
  {
    id: 'health', group: 'System', label: 'This machine', icon: '🖥️', route: 'health',
    description: 'FFmpeg, encoders and tools installed on the server.',
    keywords: ['ffmpeg', 'encoder', 'gpu', 'qsv', 'nvenc', 'yt-dlp', 'fonts', 'health', 'version'],
  },
  {
    id: 'cloud-gpu', group: 'System', label: 'Cloud GPU', icon: '☁️', route: 'cloud-gpu',
    description: 'Start and stop the Google Cloud T4 render machine, see what it costs, and auto-stop it when idle.',
    keywords: ['gpu', 't4', 'nvidia', 'google cloud', 'compute engine', 'vm', 'cost', 'billing', 'auto-stop', 'idle'],
  },
  {
    id: 'jobs', group: 'System', label: 'Renders', icon: '🎞️', route: 'jobs',
    description: 'The render queue: running, failed and finished jobs.',
    keywords: ['queue', 'job', 'cancel', 'retry', 'export', 'failed'],
  },
  {
    id: 'activity', group: 'System', label: 'Activity', icon: '📜', route: 'activity',
    description: 'Who changed which setting, and when.',
    keywords: ['audit', 'log', 'history', 'changes'],
  },
];

export interface SettingsMatch {
  page: SettingsPage;
  /** The keyword that matched, when it was not the label - shown so the hit makes sense. */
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
