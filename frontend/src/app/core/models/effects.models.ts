import { Asset } from './api.models';

/** Mirrors EffectCategory on the server; the server refuses anything else. */
export type EffectCategory =
  | 'Subscribe' | 'Transition' | 'EndScreen' | 'LowerThird' | 'Intro'
  | 'SoundEffect' | 'Overlay' | 'GreenScreen' | 'LogoReveal' | 'Reaction' | 'Other';

export type EffectKind = 'Image' | 'Video' | 'Audio';

/** Canonical content & comedy-type scope slugs shared between the UI and ComedyCraftGuide. */
export type EffectScopeId =
  | 'comedy-all'
  | 'love-romance'
  | 'desi-khadi-sitcom'
  | 'khadi-bhasha'
  | 'tu-tadak'
  | 'roast-and-twist'
  | 'honey-badger'
  | 'global-slapstick'
  | 'tank-series'
  | 'family-clean'
  | 'general-story'
  | 'devotional-royal';

export interface EffectScopeMeta {
  readonly id: EffectScopeId;
  readonly label: string;
  readonly icon: string;
  readonly hint: string;
  readonly comedyTone?: string;
}

export const EFFECT_SCOPES: readonly EffectScopeMeta[] = [
  { id: 'comedy-all', label: 'All Comedy', icon: '😂', hint: 'Universal funny reactions for any comedy short or episode', comedyTone: 'Auto' },
  { id: 'love-romance', label: 'Love & Romance', icon: '😍', hint: 'Heart eyes, kisses, shy blush, wholesome warmth & heartbreak twists' },
  { id: 'desi-khadi-sitcom', label: 'Desi Khadi / MJO', icon: '🔥', hint: 'Explosive MJO sitcom shouts, salon takla shocks & mohalla drama', comedyTone: 'DesiKhadiSitcom' },
  { id: 'khadi-bhasha', label: 'Khadi Bhasha / Tapri', icon: '☕', hint: 'Haryana-UP street banter, chai tapri bills & earthy comebacks', comedyTone: 'KhadiBhasha' },
  { id: 'tu-tadak', label: 'Tu-Tadak Banter', icon: '🗣️', hint: 'Unfiltered buddy teasing, roasts & shameless excuses', comedyTone: 'TuTadak' },
  { id: 'roast-and-twist', label: 'Roast & Twist', icon: '🎤', hint: 'Deadpan silence, savage burns, popat reveals & climax mic-drops', comedyTone: 'RoastAndTwist' },
  { id: 'honey-badger', label: 'Honey Badger / Swag', icon: '🦡', hint: 'Fearless unbothered attitude, sunglasses swagger & viral meme beats', comedyTone: 'HoneyBadgerInternational' },
  { id: 'global-slapstick', label: 'Global Slapstick', icon: '🌍', hint: 'Zero-dialogue physical gags, bonk stars, panic runs & cartoon crashes', comedyTone: 'GlobalSlapstick' },
  { id: 'tank-series', label: 'Tank & Action', icon: '🛡️', hint: 'Explosive dhamaka hits, bandook recoil & boss entries for tank/action episodes', comedyTone: 'TankSeries' },
  { id: 'family-clean', label: 'Family Clean', icon: '👨‍👩‍👧', hint: 'Warm all-ages situational comedy, cute reactions & kids-safe laughs', comedyTone: 'FamilyClean' },
  { id: 'general-story', label: 'General Stories', icon: '🎬', hint: 'Versatile reactions for explainers, quizzes, folk tales & motivational clips' },
  { id: 'devotional-royal', label: 'Devotional & Royal', icon: '🙏', hint: 'Respectful adaab, palace celebration & sacred temple accents' },
];

export function effectScopeLabel(id: string): string {
  const found = EFFECT_SCOPES.find((s) => s.id === id);
  return found ? `${found.icon} ${found.label}` : id;
}

export function scopeForComedyTone(tone?: string | null): EffectScopeId {
  return EFFECT_SCOPES.find((s) => s.comedyTone === tone)?.id ?? 'comedy-all';
}

/** One file in the user's effects library (EffectClipResponse). */
export interface EffectClip {
  id: string;
  name: string;
  description?: string | null;
  category: EffectCategory;
  kind: EffectKind;
  tags: string[];
  scopes: string[];
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  hasAlpha: boolean;
  isGreenScreen: boolean;
  favorite: boolean;
  useCount: number;
  sizeBytes: number;
  contentType: string;
  hasThumbnail: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string | null;
}

export interface EffectQuery {
  category?: EffectCategory | null;
  kind?: EffectKind | null;
  q?: string;
  favorites?: boolean;
  tag?: string;
  scope?: string;
}

export interface SfxLibraryEntry {
  id: string;
  name: string;
  category: string;
  genre: 'comedy' | 'devotional' | string;
  description?: string;
  scopes?: string[];
  tags: string[];
  file: string;
  url: string;
  durationSeconds: number;
}

export interface EffectUpload {
  file: File;
  name?: string;
  description?: string;
  category?: EffectCategory | null;
  tags?: string[];
  scopes?: string[];
  isGreenScreen?: boolean;
}

/** A partial edit; absent fields stay as they are. */
export interface EffectUpdate {
  name?: string;
  description?: string;
  category?: EffectCategory;
  tags?: string[];
  scopes?: string[];
  isGreenScreen?: boolean;
  favorite?: boolean;
}

/** What "use in this project" returns: the project asset the editor places. */
export interface EffectUseResult {
  asset: Asset;
  effect: EffectClip;
  reused: boolean;
}

export const EFFECT_CATEGORIES: readonly { id: EffectCategory; label: string; icon: string; hint: string }[] = [
  { id: 'Subscribe', label: 'Subscribe & like', icon: '🔔', hint: 'Subscribe, like and bell button animations' },
  { id: 'Transition', label: 'Transitions', icon: '⚡', hint: 'Stingers and wipes played over a cut' },
  { id: 'EndScreen', label: 'End screens', icon: '🏁', hint: 'Played at the very end of a video' },
  { id: 'LowerThird', label: 'Lower thirds', icon: '🏷', hint: 'Name and title bars' },
  { id: 'Intro', label: 'Intros', icon: '🎬', hint: 'Openers and channel idents' },
  { id: 'LogoReveal', label: 'Logo reveals', icon: '✴', hint: 'Animated logos' },
  { id: 'SoundEffect', label: 'Sound effects', icon: '🔊', hint: 'Whoosh, ding, pop' },
  { id: 'Reaction', label: 'Memes & reactions', icon: '😂', hint: 'Your own or licensed reaction clips, pictures and sounds' },
  { id: 'Overlay', label: 'Overlays', icon: '✨', hint: 'Light leaks, dust, frames' },
  { id: 'GreenScreen', label: 'Green screen', icon: '🟩', hint: 'Clips shot on green, keyed out over the video' },
  { id: 'Other', label: 'Other', icon: '📦', hint: 'Anything else' },
];

/** What the upload picker and the drop zone take; the server checks the bytes either way. */
export const EFFECT_ACCEPT = '.mp4,.webm,.mov,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,video/mp4,video/webm,video/quicktime,image/png,image/jpeg,image/webp,audio/mpeg,audio/wav,audio/mp4';

export function effectCategoryLabel(id: EffectCategory): string {
  return EFFECT_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export function effectCategoryIcon(id: EffectCategory): string {
  return EFFECT_CATEGORIES.find((c) => c.id === id)?.icon ?? '📦';
}
