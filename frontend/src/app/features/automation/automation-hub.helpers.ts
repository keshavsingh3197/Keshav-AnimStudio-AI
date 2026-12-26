import {
  AutomationBackdropMotion, AutomationPost, AutomationRule, AutomationVideoFormat, AutomationVisualEngine, AutomationYouTubeRemoval,
} from '../../core/services/automation.service';
import { ScenePictureMatchReason } from '../../shared/scene-batch-media';
import {
  AWAITING_SCRIPT_SUMMARIES, FULL_VIDEO_MAX_SECONDS, MAX_TEMPLATE_BYTES, REVIEW_SUMMARY_PREFIX, SHORT_MAX_SECONDS, StageSide, TEMPLATE_TYPES,
} from './automation-hub.options';
import { liveT, liveIntl } from '../../core/i18n/live.i18n';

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
    case 'AutoSmooth': return liveT('studio.live.silkyNonShakingCycleAlternating');
    case 'OrbitRound': return liveT('studio.live.smoothCircularOrbitalCameraSweep');
    case 'GentleRotate': return liveT('studio.live.silkyContinuousSmallAngleCamera');
    case 'ZoomOut': return liveT('studio.live.startsPushedSlightlyCloserSubject');
    case 'GentleZoom': return liveT('studio.live.calmBreathingPushPullBack');
    case 'SlowPan': return liveT('studio.live.glidesSmoothlySideSideAcross');
    default: return liveT('studio.live.pictureStaysStillSoElements');
  }
}

export function promptBasisLabel(basis: string): string {
  switch (basis) {
    case 'location': return liveT('studio.live.location');
    case 'script': return liveT('studio.live.scriptSFirstScene');
    case 'topic': return liveT('studio.live.postTopic');
    default: return liveT('studio.live.eventType');
  }
}

export function characterName(post: AutomationPost, side: StageSide): string {
  const name = side === 'left' ? post.speakerAName : post.speakerBName;
  return name?.trim() || (side === 'left' ? liveT('studio.live.character3') : liveT('studio.live.characterB'));
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function checkPictureFile(file: File): string | null {
  // Quick checks for a clear message; the server validates the real file type and size again.
  if (!TEMPLATE_TYPES.includes(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
    return liveT('studio.live.p0PickPngJpgWebp', { p0: file.name });
  }
  if (file.size > MAX_TEMPLATE_BYTES) return liveT('studio.live.p0LargerThan25Mb', { p0: file.name });
  return null;
}

export function matchReasonLabel(reason: ScenePictureMatchReason): string {
  switch (reason) {
    case 'number': return liveT('studio.live.number');
    case 'setting': return liveT('studio.live.setting2');
    default: return liveT('studio.live.order2');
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
  if (!utcIso) return liveT('studio.live.notScheduled');
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  return d.toLocaleString(liveIntl(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatDisplay(format?: string | null): string {
  if (format === 'Wide') return liveT('studio.live.video169');
  if (format === 'Vertical') return liveT('studio.live.short916');
  if (format === 'CommunityPost') return liveT('studio.live.community11');
  return format || liveT('studio.live.video');
}

export function isFutureUtc(utcIso?: string | null): boolean {
  if (!utcIso) return false;
  const d = new Date(utcIso);
  return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
}

export function privacyDisplay(post: AutomationPost): string {
  if (post.status === 'Published' && isFutureUtc(post.scheduledAtUtc)) {
    return liveT('studio.live.privateReleasesScheduledTime');
  }
  const p = (post.privacy ?? '').toLowerCase();
  if (p === 'private') return liveT('studio.live.private');
  if (p === 'unlisted') return liveT('studio.live.unlisted');
  return `👁 ${post.privacy || liveT('studio.live.public2')}`;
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
  const first = form.deleteOnYouTube ? liveT('studio.live.deleteYoutube2') : liveT('studio.live.markRemoved');
  if (!form.republishNow) return form.targetChannelId ? liveT('studio.live.p0MoveCard', { p0: first }) : first;
  return form.targetChannelId ? liveT('studio.live.p0PublishNewChannel', { p0: first }) : liveT('studio.live.p0PublishAgain', { p0: first });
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
    { label: liveT('studio.live.title'), ok: titleOk, hint: titleOk ? liveT('studio.live.titleWithin100Chars') : liveT('studio.live.titleRequired100Chars') },
    { label: liveT('studio.live.description'), ok: descOk, hint: descOk ? liveT('studio.live.seoDescriptionReady') : liveT('studio.live.addDetailedDescription30Chars') },
    { label: liveT('studio.live.tags'), ok: tagsOk, hint: tagsOk ? `${post.tags.length} tags` : liveT('studio.live.addLeast3Tags500') },
    { label: liveT('studio.live.category'), ok: catOk, hint: catOk ? categoryLabel : liveT('studio.live.pickYoutubeCategory') },
    { label: liveT('studio.live.channel'), ok: channelOk, hint: channelOk ? (post.targetChannelTitle || liveT('studio.live.channelAssigned')) : liveT('studio.live.assignTargetChannel') },
    { label: liveT('studio.live.schedule2'), ok: schedOk, hint: schedOk ? formatLocalSchedule(post.scheduledAtUtc) : liveT('studio.live.pickScheduledUploadTime') },
    { label: liveT('studio.live.video'), ok: videoOk, hint: videoOk ? (post.attachedVideoSourceLabel || liveT('studio.live.videoAttached2')) : liveT('studio.live.generateAttachVideo') },
    { label: liveT('studio.live.thumbnail'), ok: thumbOk, hint: thumbOk ? (post.thumbnailSource || liveT('studio.live.thumbnailSet')) : liveT('studio.live.uploadAiGenerateThumbnail') },
    {
      label: liveT('studio.live.hashtags'), ok: hashtagsOk,
      hint: hashtagsOk ? liveT('studio.live.p0MostP1', { p0: hashtags, p1: MAX_HASHTAGS }) : liveT('studio.live.p0HashtagsKeep38', { p0: hashtags, p1: MAX_HASHTAGS }),
    },
    {
      label: liveT('studio.live.noSpamBait'), ok: spamOk,
      hint: spamOk ? liveT('studio.live.noSubSubViewBuying') : liveT('studio.live.removeSubSubViewBuying'),
    },
  ];
  const readyCount = items.filter((i) => i.ok).length;
  const missing = items.filter((i) => !i.ok).map((i) => i.label);
  return {
    items,
    readyCount,
    totalCount: items.length,
    missingCount: missing.length,
    summary: missing.length === 0 ? liveT('studio.live.allDetailsReady') : liveT('studio.live.missingP0', { p0: missing.join(', ') }),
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
    AajKaItihaas: liveT('studio.live.aajKaItihaas'),
    HinduPanchang: liveT('studio.live.hinduPanchang2'),
    HinduFestival: liveT('studio.live.hinduFestival'),
    DailyKatha: liveT('studio.live.dailyKatha'),
    DailyRashifal: liveT('studio.live.dailyRashifal'),
    DevotionalPrarthana: liveT('studio.live.devotionalPrarthana2'),
    EcosystemSpotlight: liveT('studio.live.ecosystemSpotlight'),
    FunnyComedy: liveT('studio.live.comedyShorts'),
    CreatorTips: liveT('studio.live.creatorTips'),
    CustomPrompt: liveT('studio.live.customPrompt'),
    PreviewOnly: liveT('studio.live.previewOnly'),
    AutoVideoAndPreview: liveT('studio.live.autoVideoReview'),
    FullAutopilot: liveT('studio.live.fullAutopilot'),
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
