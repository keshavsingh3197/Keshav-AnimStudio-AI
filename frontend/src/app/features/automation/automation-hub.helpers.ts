import {
  AutomationBackdropMotion, AutomationPost, AutomationRule, AutomationVideoFormat, AutomationVisualEngine, AutomationYouTubeRemoval,
} from '../../core/services/automation.service';
import { ScenePictureMatchReason } from '../../shared/scene-batch-media';
import {
  AWAITING_SCRIPT_SUMMARIES, FULL_VIDEO_MAX_SECONDS, MAX_TEMPLATE_BYTES, REVIEW_SUMMARY_PREFIX, SHORT_MAX_SECONDS, StageSide, TEMPLATE_TYPES,
} from './automation-hub.options';

/* Pure helpers for the automation hub: formatting, labels and checks that need no component state. */
/* The component calls them directly and re-exposes the ones its template uses. */

/** The post's story paused for a listen or a look (the wizard's "Let me review each step"). */
export function isAwaitingReview(post: AutomationPost): boolean {
  return post.status === 'GeneratingVideo'
    && !!post.attachedStoryRunId
    && (post.storyStageSummary ?? '').startsWith(REVIEW_SUMMARY_PREFIX);
}

/** "the voices", "the music" or "the finished video", from the server's summary. */
export function reviewTarget(post: AutomationPost): string {
  return (post.storyStageSummary ?? '').slice(REVIEW_SUMMARY_PREFIX.length);
}

export function isProceduralWizard(engine?: AutomationVisualEngine | null): boolean {
  return engine === 'Procedural3D' || engine === 'DevotionalImageReel';
}

export function isAwaitingScript(post: AutomationPost): boolean {
  return post.status === 'GeneratingVideo'
    && !!post.attachedStoryRunId
    && AWAITING_SCRIPT_SUMMARIES.has(post.storyStageSummary ?? '');
}

export function maxSecondsFor(format: AutomationVideoFormat | null | undefined): number {
  return format === 'Wide' ? FULL_VIDEO_MAX_SECONDS : SHORT_MAX_SECONDS;
}

export function backdropMotionHint(motion: AutomationBackdropMotion | undefined): string {
  switch (motion) {
    case 'AutoSmooth': return 'Silky non-shaking cycle alternating smoothly across Zoom In, Orbit Round, Zoom Out, Slow Pan, and Gentle Rotate.';
    case 'OrbitRound': return 'Smooth circular orbital camera sweep around the deity/subject with zero shake.';
    case 'GentleRotate': return 'Silky continuous small-angle camera tilt combined with a subtle zoom breath — completely shake-free.';
    case 'ZoomOut': return 'Starts pushed slightly closer on the subject and smoothly pulls back across the frame.';
    case 'GentleZoom': return 'A calm breathing push-in and pull-back (~7%) with zero camera jitter.';
    case 'SlowPan': return 'Glides smoothly side-to-side across the artwork without any shake.';
    default: return 'The picture stays still, so elements stand exactly where placed.';
  }
}

export function promptBasisLabel(basis: string): string {
  switch (basis) {
    case 'location': return 'your location';
    case 'script': return "the script's first scene";
    case 'topic': return 'the post topic';
    default: return 'the event type';
  }
}

export function characterName(post: AutomationPost, side: StageSide): string {
  const name = side === 'left' ? post.speakerAName : post.speakerBName;
  return name?.trim() || (side === 'left' ? 'Character A' : 'Character B');
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function checkPictureFile(file: File): string | null {
  // Quick checks for a clear message; the server validates the real file type and size again.
  if (!TEMPLATE_TYPES.includes(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
    return `${file.name}: pick a PNG, JPG or WebP picture.`;
  }
  if (file.size > MAX_TEMPLATE_BYTES) return `${file.name} is larger than 25 MB.`;
  return null;
}

export function matchReasonLabel(reason: ScenePictureMatchReason): string {
  switch (reason) {
    case 'number': return 'by number';
    case 'setting': return 'by setting';
    default: return 'by order';
  }
}

export function youtubeCommunityUrl(post: AutomationPost): string {
  if (post.targetChannelId && post.targetChannelId.startsWith('UC')) {
    return `https://www.youtube.com/channel/${encodeURIComponent(post.targetChannelId)}/community`;
  }
  return 'https://studio.youtube.com/';
}

export function isGlobalEnglishChannelHint(handle?: string | null, title?: string | null): boolean {
  const combined = `${handle ?? ''} ${title ?? ''}`.toLowerCase();
  return combined.includes('keshavsinghworld') || combined.includes('keshav singh world') || combined.includes('global') || combined.includes('international');
}

export function youtubeTagsLength(tags: readonly string[]): number {
  let total = 0;
  let count = 0;
  for (const raw of tags) {
    const t = raw.trim();
    if (!t) continue;
    total += t.length + (t.includes(' ') ? 2 : 0);
    count++;
  }
  return total + Math.max(0, count - 1);
}

export function formatLocalSchedule(utcIso?: string | null): string {
  if (!utcIso) return 'Not scheduled';
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatDisplay(format?: string | null): string {
  if (format === 'Wide') return '📺 Video (16:9)';
  if (format === 'Vertical') return '📱 Short (9:16)';
  if (format === 'CommunityPost') return '🖼 Community (1:1)';
  return format || 'Video';
}

export function isFutureUtc(utcIso?: string | null): boolean {
  if (!utcIso) return false;
  const d = new Date(utcIso);
  return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
}

export function privacyDisplay(post: AutomationPost): string {
  if (post.status === 'Published' && isFutureUtc(post.scheduledAtUtc)) {
    return '🔒 Private (Releases at Scheduled Time)';
  }
  const p = (post.privacy ?? '').toLowerCase();
  if (p === 'private') return '🔒 Private';
  if (p === 'unlisted') return '🔗 Unlisted';
  return `👁 ${post.privacy || 'Public'}`;
}

export function toLocalDateTimeInput(utcIso?: string | null): string {
  if (!utcIso) return '';
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalDateTimeInput(localStr: string): string | null {
  const trimmed = (localStr ?? '').trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isSingleStoragePicker(
  target:
    | { kind: 'post'; post: AutomationPost }
    | { kind: 'rule'; rule: AutomationRule }
    | { kind: 'thumbnail'; post: AutomationPost }
    | { kind: 'settings-thumb' | 'settings-bg' | 'template-thumb'; post?: AutomationPost }
    | null
): boolean {
  return !!target && (
    target.kind === 'thumbnail'
    || target.kind === 'settings-thumb'
    || target.kind === 'settings-bg'
    || target.kind === 'template-thumb'
  );
}

export function removalActionLabel(form: AutomationYouTubeRemoval): string {
  const first = form.deleteOnYouTube ? 'Delete on YouTube' : 'Mark as removed';
  if (!form.republishNow) return form.targetChannelId ? `${first} & move card` : first;
  return form.targetChannelId ? `${first} & publish to new channel` : `${first} & publish again`;
}

/** An error's message for the user, or the fallback when it has no readable, non-empty one. */
export function readErr(err: unknown, fallback: string): string {
  const message = typeof err === 'object' && err && 'message' in err ? (err as { message: unknown }).message : undefined;
  return typeof message === 'string' && message.trim() ? message : fallback;
}

/** Replaces a matching post inside a loaded queue snapshot while leaving other entries intact. */
export function replacePostInList(
  list: ReadonlyArray<AutomationPost> | null,
  updated: AutomationPost,
): AutomationPost[] | null {
  if (!list) return null;
  return list.map((p) => (p.id === updated.id ? updated : p));
}

/** What a post still needs before it can go out, as the post card's checklist shows it. */
export interface PostReadiness {
  items: ReadonlyArray<{ label: string; ok: boolean; hint?: string }>;
  readyCount: number;
  totalCount: number;
  missingCount: number;
  summary: string;
}

/** More hashtags than this and YouTube ignores them all and may treat the video as spam. */
export const MAX_HASHTAGS = 15;
const SPAM_BAIT = /(sub4sub|sub 4 sub|sub for sub|subscribe back|watch4watch|buy views|free views|bit\.ly\/|tinyurl\.com\/)/i;

/** The readiness checklist for a post. categoryLabel is the YouTube category's name; hasThumbnail whether one is set. */
export function postReadiness(post: AutomationPost, categoryLabel: string, hasThumbnail: boolean): PostReadiness {
  const titleOk = !!post.title?.trim() && post.title.trim().length <= 100;
  const descOk = (post.description?.trim().length ?? 0) >= 30;
  const tagsLen = youtubeTagsLength(post.tags ?? []);
  const tagsOk = (post.tags?.length ?? 0) >= 3 && tagsLen <= 500;
  const catOk = !!post.categoryId?.trim();
  const channelOk = !!post.targetChannelId?.trim();
  const schedOk = !!post.scheduledAtUtc;
  const videoOk = !!(post.attachedRenderJobId || post.attachedHandoffId);
  const thumbOk = hasThumbnail;
  const hashtags = (post.description?.match(/#[^\s#]+/g) ?? []).length;
  const hashtagsOk = hashtags <= MAX_HASHTAGS;
  const spamOk = !SPAM_BAIT.test(`${post.title ?? ''} ${post.description ?? ''}`);

  const items = [
    { label: 'Title', ok: titleOk, hint: titleOk ? 'Title within 100 chars' : 'Title required (<= 100 chars)' },
    { label: 'Description', ok: descOk, hint: descOk ? 'SEO description ready' : 'Add a detailed description (30+ chars)' },
    { label: 'Tags', ok: tagsOk, hint: tagsOk ? `${post.tags.length} tags` : 'Add at least 3 tags (<= 500 chars total)' },
    { label: 'Category', ok: catOk, hint: catOk ? categoryLabel : 'Pick a YouTube category' },
    { label: 'Channel', ok: channelOk, hint: channelOk ? (post.targetChannelTitle || 'Channel assigned') : 'Assign a target channel' },
    { label: 'Schedule', ok: schedOk, hint: schedOk ? formatLocalSchedule(post.scheduledAtUtc) : 'Pick scheduled upload time' },
    { label: 'Video', ok: videoOk, hint: videoOk ? (post.attachedVideoSourceLabel || 'Video attached') : 'Generate or attach video' },
    { label: 'Thumbnail', ok: thumbOk, hint: thumbOk ? (post.thumbnailSource || 'Thumbnail set') : 'Upload or AI-generate a thumbnail' },
    {
      label: 'Hashtags', ok: hashtagsOk,
      hint: hashtagsOk ? `${hashtags} of at most ${MAX_HASHTAGS}` : `${hashtags} hashtags: keep 3–8, more than ${MAX_HASHTAGS} is treated as spam`,
    },
    {
      label: 'No spam bait', ok: spamOk,
      hint: spamOk ? 'No sub-for-sub, view-buying or link-shortener text' : 'Remove sub-for-sub, view-buying or bit.ly/tinyurl links',
    },
  ];
  const readyCount = items.filter((i) => i.ok).length;
  const missing = items.filter((i) => !i.ok).map((i) => i.label);
  return {
    items,
    readyCount,
    totalCount: items.length,
    missingCount: missing.length,
    summary: missing.length === 0 ? 'All details ready' : `Missing: ${missing.join(', ')}`,
  };
}

/** Strips redundant trailing date stamps ("• 2026-12-09") from card banners when dateKey is already displayed beside it. */
export function cleanBannerLabel(banner: string, dateKey?: string | null): string {
  let text = (banner ?? '').trim();
  if (!text) return '';
  if (dateKey) {
    const escaped = dateKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`\\s*[•|\\-–—·]?\\s*${escaped}\\s*$`, 'i'), '').trim();
  }
  return text.replace(/\s*[•|\-–—·]\s*\d{4}-\d{2}-\d{2}\s*$/, '').trim() || banner.trim();
}

/** Formats PascalCase / enum labels (e.g. "AajKaItihaas", "PreviewOnly") into clean human-readable labels. */
export function humanizeCodeLabel(raw?: string | null): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.includes(' ')) return value;
  const known: Record<string, string> = {
    AajKaItihaas: 'Aaj Ka Itihaas',
    HinduPanchang: 'Hindu Panchang',
    HinduFestival: 'Hindu Festival',
    DailyKatha: 'Daily Katha',
    DailyRashifal: 'Daily Rashifal',
    DevotionalPrarthana: 'Devotional Prarthana',
    EcosystemSpotlight: 'Ecosystem Spotlight',
    FunnyComedy: 'Comedy Shorts',
    CreatorTips: 'Creator Tips',
    CustomPrompt: 'Custom Prompt',
    PreviewOnly: 'Preview Only',
    AutoVideoAndPreview: 'Auto Video & Review',
    FullAutopilot: 'Full Autopilot',
  };
  if (known[value]) return known[value];
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

/** Cleans duplicate prefixes and nested parentheses in Rashifal copy. */
export function cleanRashifalCopy(text?: string | null, redundantPrefix?: string): string {
  let out = (text ?? '').trim();
  if (!out) return '';
  if (redundantPrefix) {
    const escaped = redundantPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`^${escaped}\\s*:?\\s*`, 'i'), '').trim();
  }
  out = out.replace(/\(\s*None\s*\(([^)]+)\)\s*\)/gi, '($1)');
  return out;
}

/** Deduplicates ecosystem websites by normalized name/host so duplicate entries (e.g. ghar + ghar-ledger) never repeat in chips. */
export function dedupeWebsitesByName<T extends { key: string; name?: string | null; shortLabel?: string | null; baseUrl?: string | null }>(
  sites: readonly T[] | null | undefined,
): T[] {
  if (!sites?.length) return [];
  const seen = new Set<string>();
  const result: T[] = [];
  for (const s of sites) {
    const norm = (s.shortLabel || s.name || s.baseUrl || s.key).trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!norm || !seen.has(norm)) {
      if (norm) seen.add(norm);
      result.push(s);
    }
  }
  return result;
}
