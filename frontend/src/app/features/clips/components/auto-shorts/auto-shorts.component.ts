import { Component, DestroyRef, HostListener, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, forkJoin, map, of, switchMap } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AUTO_SHORT_STYLES, AutoShortAtmosphere, AutoShortLanguage, AutoShortLayout,
  AutoShortOrder, AutoShortPackagingBody, AutoShortPartLabel, AutoShortStyle, AutoShortTextMode,
  AutoShortTopMode, AutoShortsBody, AutoShortsPreview, AutoShortsResult, Clip, ClipFit, ExportQuality,
} from '../../../../core/models/api.models';
import { EffectClip } from '../../../../core/models/effects.models';
import { EffectsService } from '../../../../core/services/effects.service';
import { GoogleDriveStatus, isValidDriveFolderName } from '../../../../core/models/youtube.models';
import { StudioBgmPreset } from '../../../../core/models/music.models';
import { ActivityService } from '../../../../core/services/activity.service';
import { MusicLibraryService } from '../../../../core/services/music-library.service';
import { ShortsService } from '../../../../core/services/shorts.service';
import { YouTubePublishService } from '../../../../core/services/youtube-publish.service';
import { TopicPickerComponent } from '../../../../shared/topic-picker.component';
import { StudioStateService } from '../../services/studio-state.service';
import { formatRunTime } from '../photo-story/photo-story-logic';
import { StudioEnglishTextPipe, StudioTextPipe, ui, uiMark } from '../../i18n/studio-text.pipe';

interface ShortFormat { id: string; label: string; width: number; height: number }

const FORMATS: readonly ShortFormat[] = [
  { id: '9:16', label: uiMark('9:16 Shorts / Reels'), width: 1080, height: 1920 },
  { id: '1:1', label: uiMark('1:1 Square'), width: 1080, height: 1080 },
  { id: '16:9', label: uiMark('16:9 YouTube'), width: 1920, height: 1080 },
];

const STYLE_HINTS: Record<AutoShortStyle, { icon: string; hint: string }> = {
  Auto: { icon: '✨', hint: uiMark('Balanced mix (Divine & Cinematic)') },
  Divine: { icon: '🪔', hint: uiMark('Golden devotional sweeps, pure sacred FX & flowing cuts') },
  Mixed: { icon: '🎲', hint: uiMark('A different style per short') },
  Viral: { icon: '🚀', hint: uiMark('Whip cuts, punch-ins, yellow captions') },
  DirectResponse: { icon: '🌌', hint: uiMark('Cosmic glass pills, 1-word pop, Order Now CTA') },
  Explainer: { icon: '📊', hint: uiMark('Clean slide reveals, comparison & info cards') },
  Energetic: { icon: '⚡', hint: uiMark('Slides and wipes, strong moves') },
  Hype: { icon: '🔥', hint: uiMark('1-2s cuts, shaky and punchy') },
  Cinematic: { icon: '🎬', hint: uiMark('Dissolves, film grade') },
  Dramatic: { icon: '🎭', hint: uiMark('Iris wipes, dark contrast') },
  Calm: { icon: '🌿', hint: uiMark('Soft fades, gentle zooms') },
  Dreamy: { icon: '☁️', hint: uiMark('Long dissolves, warm glow') },
  Retro: { icon: '📼', hint: uiMark('Faded film, slow pans') },
};

/** What each style does, for the preview: the same numbers the server cuts with. */
interface StylePreview {
  /** Seconds per shot in the animated tile. */
  cut: number;
  /** How the tile's shots change. */
  kind: 'fade' | 'slide' | 'up' | 'zoom' | 'iris';
  /** CSS filter standing in for the colour grade. */
  grade: string;
  bold?: boolean;
  shots: string;
  transitions: string;
  moves: string;
  look: string;
  text: string;
}

const STYLE_PREVIEWS: Record<AutoShortStyle, StylePreview> = {
  Auto: { cut: 1.3, kind: 'fade', grade: 'saturate(1.08)', shots: uiMark('Chosen for your length & picks (biases Divine & Cinematic)'), transitions: uiMark('Varied smooth cuts & dissolves'), moves: uiMark('Alternating camera motion on every picture'), look: uiMark('Auto colour + sacred FX when Divine is drawn'), text: uiMark('Optional hook & captions') },
  Divine: { cut: 1.4, kind: 'fade', grade: 'sepia(0.18) saturate(1.18) brightness(1.04)', shots: uiMark('2.6-4.6s, captivating Bhakti / devotional music flow'), transitions: uiMark('Dissolves, Radial sweep, Smooth glides, Circle open, Horz open, Diagonal'), moves: uiMark('Alternating push-in, pan, pull-out, drift & breathe (every still feels alive)'), look: uiMark('Warm golden aura + soft focus vignette · Pure Flowers/Petals/Sparkles/Cosmic (Zero Hearts)'), text: uiMark('Clean ivory-gold captions (only if lines are added)') },
  Mixed: { cut: 1.2, kind: 'fade', grade: 'none', shots: uiMark('Each short gets a different style'), transitions: uiMark('Varies per short'), moves: uiMark('Varies per short'), look: uiMark('Varies per short'), text: uiMark('Optional hook & captions') },
  Viral: { cut: 0.7, kind: 'up', grade: 'saturate(1.4) contrast(1.05)', bold: true, shots: uiMark('1.4-2.8s, fast like creator Shorts'), transitions: uiMark('Whip up / down, zoom-through, slide'), moves: uiMark('Punch-in and punch-out zooms, handheld'), look: uiMark('Vivid colour'), text: uiMark('White-box hook, big YELLOW words per shot') },
  DirectResponse: { cut: 0.85, kind: 'slide', grade: 'contrast(1.12) saturate(1.25)', bold: true, shots: uiMark('1.8-3.5s, high-retention ad pacing'), transitions: uiMark('Slide & push entrances, zoom-through'), moves: uiMark('Subtle slow push-in (Ken Burns) & punch zooms'), look: uiMark('Cosmic starry FX, neon glass cards'), text: uiMark('Glassmorphic hook, [accent] highlights & Order Now CTA') },
  Explainer: { cut: 1.1, kind: 'slide', grade: 'contrast(1.08) saturate(1.15)', shots: uiMark('2.0-4.0s, clear showcase cuts'), transitions: uiMark('Clean horizontal & vertical slides'), moves: uiMark('Steady slow push-in and pan'), look: uiMark('Crisp high-clarity grade'), text: uiMark('Structured pill cards & kinetic word pop') },
  Energetic: { cut: 0.9, kind: 'slide', grade: 'saturate(1.3)', shots: '1.6-3.2s', transitions: uiMark('Slides and wipes'), moves: uiMark('Zooms, pans, handheld'), look: uiMark('Vivid colour'), text: uiMark('Black-box hook, typed captions') },
  Hype: { cut: 0.55, kind: 'slide', grade: 'saturate(1.5) contrast(1.1)', shots: uiMark('1-2s, the quickest'), transitions: uiMark('Hard slides and wipes'), moves: uiMark('Shaky, punchy zooms and tilts'), look: uiMark('Vivid colour'), text: uiMark('Black-box hook, typed captions') },
  Cinematic: { cut: 1.6, kind: 'fade', grade: 'contrast(1.1) saturate(0.85) sepia(0.12)', shots: '3-5s', transitions: uiMark('Dissolves, fades, iris'), moves: uiMark('Slow drifts, zooms and pans'), look: uiMark('Film grade, warm or cool, vignette'), text: uiMark('Black-box hook, typed captions') },
  Dramatic: { cut: 1.4, kind: 'iris', grade: 'contrast(1.3) brightness(0.8) saturate(0.7)', shots: '2.5-4.5s', transitions: uiMark('Iris open / close, dissolves'), moves: uiMark('Push-ins and tilts'), look: uiMark('Dark, contrasty, vignette'), text: uiMark('Black-box hook, typed captions') },
  Calm: { cut: 2, kind: 'fade', grade: 'saturate(0.9) sepia(0.15)', shots: '4-6.5s', transitions: uiMark('Soft fades and dissolves'), moves: uiMark('Gentle breathing zooms'), look: uiMark('Warm or matte'), text: uiMark('Black-box hook, typed captions') },
  Dreamy: { cut: 2.4, kind: 'fade', grade: 'brightness(1.08) sepia(0.2) saturate(1.1)', shots: uiMark('4.5-7s, the slowest'), transitions: uiMark('Long dissolves'), moves: uiMark('Slow breathing and drift'), look: uiMark('Warm glow, vignette'), text: uiMark('Black-box hook, typed captions') },
  Retro: { cut: 1.6, kind: 'slide', grade: 'sepia(0.5) contrast(0.9) saturate(0.8)', shots: '3-5s', transitions: uiMark('Fades and wipes'), moves: uiMark('Gentle pans'), look: uiMark('Faded film'), text: uiMark('Black-box hook, typed captions') },
};

/** A finished short to show as an example of a style. */
interface StyleExample { jobId: string; name: string; projectName: string }

const ORDERS: readonly { id: AutoShortOrder; label: string; hint: string }[] = [
  { id: 'InOrder', label: uiMark('In order (1 → N)'), hint: uiMark('Keeps the exact sequence from your timeline or selection without shuffling.') },
  { id: 'VideosFirst', label: uiMark('Videos first'), hint: uiMark('Each short plays its videos, then its pictures.') },
  { id: 'VideoFirst', label: uiMark('Open on a video'), hint: uiMark('Each short starts on a video; the rest is mixed.') },
  { id: 'Shuffle', label: uiMark('Shuffle'), hint: uiMark('Videos and pictures in any order.') },
];

interface Preset {
  id: string;
  icon: string;
  label: string;
  hint: string;
  layout: AutoShortLayout;
  seconds: number;
  count: number;
  style: AutoShortStyle;
  order: AutoShortOrder;
  imageSeconds?: number;
}

/** One click to a sensible batch; every setting stays editable afterwards. */
const PRESETS: readonly Preset[] = [
  { id: 'divine-30', icon: '🪔', label: uiMark('Divine 30s'), hint: uiMark('Devotional 30s shorts with sweeping picture motion, radial/dissolve cuts & pure sacred FX'), layout: 'Spread', seconds: 30, count: 0, style: 'Divine', order: 'VideosFirst' },
  { id: 'divine-60', icon: '🛕', label: uiMark('Divine 60s'), hint: uiMark('Devotional 60s YouTube Shorts with smooth image choreography & sacred overlays'), layout: 'Spread', seconds: 60, count: 0, style: 'Divine', order: 'VideosFirst' },
  { id: 'viral', icon: '🚀', label: uiMark('Viral 30s'), hint: uiMark('Videos first, whip cuts, yellow captions'), layout: 'Spread', seconds: 30, count: 0, style: 'Viral', order: 'VideosFirst' },
  { id: 'direct-ad', icon: '🌌', label: uiMark('Direct Ad 30s'), hint: uiMark('Cosmic glass hook, 1-word pop & CTA in exact order'), layout: 'Spread', seconds: 30, count: 0, style: 'DirectResponse', order: 'InOrder' },
  { id: 'teaser', icon: '🔥', label: uiMark('Teasers 15s'), hint: uiMark('Five quick-cut 15s hooks'), layout: 'FitLength', seconds: 15, count: 5, style: 'Hype', order: 'VideoFirst' },
  { id: 'reels', icon: '⚡', label: uiMark('Reels 30s'), hint: uiMark('Exact 30s shorts, picks shared out'), layout: 'Spread', seconds: 30, count: 0, style: 'Energetic', order: 'VideosFirst' },
  { id: 'shorts', icon: '▶️', label: uiMark('Shorts 60s'), hint: uiMark('Exact 60s shorts, picks shared out'), layout: 'Spread', seconds: 60, count: 0, style: 'Auto', order: 'VideosFirst' },
  { id: 'story', icon: '🎬', label: uiMark('Story 90s'), hint: uiMark('Exact 90s, longer picture holds'), layout: 'Spread', seconds: 90, count: 0, style: 'Cinematic', order: 'VideosFirst', imageSeconds: 7 },
];

const TEXT_MODES: readonly { id: AutoShortTextMode; label: string }[] = [
  { id: 'Hook', label: uiMark('Hook on top') },
  { id: 'PerShot', label: uiMark('Caption per shot') },
  { id: 'HookAndPerShot', label: uiMark('Hook + captions') },
  { id: 'WordPop', label: uiMark('⚡ 1-Word Pop') },
  { id: 'HookAndWordPop', label: uiMark('⚡ Hook + 1-Word Pop') },
  { id: 'None', label: uiMark('No text') },
];

const LAYOUTS: readonly { id: AutoShortLayout; icon: string; label: string; hint: string }[] = [
  { id: 'Spread', icon: '🧩', label: uiMark('Share out'), hint: uiMark('Each pick goes into one short only, so no two shorts repeat. Pictures hold for the time you set; videos play in full (or up to your limit).') },
  { id: 'AllInEach', icon: '🔁', label: uiMark('All in each'), hint: uiMark('Every short uses all your picks, each in its own order with its own moves.') },
  { id: 'FitLength', icon: '✂️', label: uiMark('Quick cuts'), hint: uiMark('Fast shots from all your picks until each short hits the length exactly.') },
];

type SourceFilter = 'all' | 'video' | 'image' | 'unused' | 'leftover';
type SourceView = 'grid' | 'large' | 'list';
type SourceSort = 'videos' | 'name' | 'newest' | 'longest' | 'least-used';

const SOURCE_SORTS: readonly { id: SourceSort; label: string }[] = [
  { id: 'videos', label: uiMark('Videos first') },
  { id: 'name', label: uiMark('Name') },
  { id: 'newest', label: uiMark('Newest') },
  { id: 'longest', label: uiMark('Longest') },
  { id: 'least-used', label: uiMark('Least used') },
];

/** Kept in step with AutoShortPackager.Designs on the server by id; the colours draw the swatches. */
const DESIGNS: readonly { id: string; label: string; bar: string; top: string; bottom: string }[] = [
  { id: 'sacred-gold', label: uiMark('Sacred Gold'), bar: '#14091f', top: '#78350f', bottom: '#9a3412' },
  { id: 'desi-sitcom', label: uiMark('Desi Sitcom'), bar: '#0f172a', top: '#fde047', bottom: '#ea580c' },
  { id: 'emerald-pro', label: uiMark('Emerald Pro'), bar: '#042f2e', top: '#065f46', bottom: '#a3e635' },
  { id: 'comic', label: uiMark('Comic'), bar: '#fde047', top: '#ffffff', bottom: '#111111' },
  { id: 'quiz-show', label: uiMark('Quiz show'), bar: '#1d4ed8', top: '#0b1b4d', bottom: '#facc15' },
  { id: 'bubblegum', label: uiMark('Bubblegum'), bar: '#db2777', top: '#831843', bottom: '#fce7f3' },
  { id: 'meme', label: uiMark('Meme'), bar: '#ffffff', top: '#ffffff', bottom: '#ffffff' },
  { id: 'headline', label: uiMark('Headline'), bar: '#000000', top: '#e11d48', bottom: '#000000' },
  { id: 'cosmic-glass', label: uiMark('Cosmic'), bar: '#070b19', top: '#0f172a', bottom: '#facc15' },
  { id: 'gold-report', label: uiMark('Gold'), bar: '#0c0a09', top: '#1c1917', bottom: '#292524' },
  { id: 'midnight', label: uiMark('Midnight'), bar: '#0f172a', top: '#0f172a', bottom: '#0f172a' },
  { id: 'podcast', label: uiMark('Podcast'), bar: '#1e1b4b', top: '#7c3aed', bottom: '#1e1b4b' },
  { id: 'sunset', label: uiMark('Sunset'), bar: '#ea580c', top: '#ea580c', bottom: '#ea580c' },
  { id: 'neon', label: uiMark('Neon'), bar: '#05060f', top: '#05060f', bottom: '#05060f' },
  { id: 'blur', label: uiMark('Soft blur'), bar: '#64748b', top: '#334155', bottom: '#334155' },
];

const TOP_MODES: readonly { id: AutoShortTopMode; label: string; hint: string }[] = [
  { id: 'Auto', label: uiMark('✨ Auto'), hint: uiMark('Each short gets a different one: a poll, a quick quiz or one of your lines.') },
  { id: 'Poll', label: uiMark('🗳 Which is funniest?'), hint: uiMark('Asks viewers to comment the number of the funniest part.') },
  { id: 'Quiz', label: uiMark('🧠 Quick quiz'), hint: uiMark('A quick sum or your own question on top; the answer shows in the last seconds.') },
  { id: 'Hook', label: uiMark('💬 Hook line'), hint: uiMark('One of your script lines, held on top for the whole short.') },
  { id: 'None', label: uiMark('Nothing'), hint: uiMark('Leaves the top as it is.') },
];

const LANGUAGES: readonly { id: AutoShortLanguage; label: string; hint: string }[] = [
  { id: 'English', label: uiMark('English'), hint: uiMark('Questions, labels and calls to action in English.') },
  { id: 'Hindi', label: 'हिन्दी', hint: uiMark('Questions, labels and calls to action in Hindi.') },
  { id: 'Both', label: uiMark('Both (2 versions)'), hint: uiMark('Every short is made twice from the same cut: one English, one Hindi - upload each where it fits.') },
];

const FRAMING_MODES: readonly { id: ClipFit; icon: string; label: string; hint: string }[] = [
  { id: 'BlurredBackdrop', icon: '✨', label: uiMark('Blurred Backdrop'), hint: uiMark('Soft blur behind full uncropped photo/video') },
  { id: 'Cover', icon: '🔍', label: uiMark('Fill & Crop'), hint: uiMark('Zooms gently to fill edge-to-edge') },
  { id: 'Contain', icon: '⬛', label: uiMark('Full Frame'), hint: uiMark('Uncropped inside frame with dark bars') },
];

const ATMOSPHERE_OPTIONS: readonly { id: AutoShortAtmosphere; label: string; hint: string }[] = [
  { id: 'Auto', label: uiMark('✨ Auto (Sacred FX for Divine)'), hint: uiMark('Automatically applies pure Flowers, Petals, Sparkles or Cosmic in Divine mode — never Hearts or inappropriate visuals') },
  { id: 'SacredMix', label: uiMark('🪔 Pure Sacred Mix (Rotate FX)'), hint: uiMark('Cycles Flower Shower, Rose Petals, Golden Sparkles & Cosmic Starlight across shorts') },
  { id: 'Flowers', label: uiMark('🌼 Pushpa / Flower Shower'), hint: uiMark('Golden marigold & sacred floral shower over every short') },
  { id: 'Petals', label: uiMark('🌸 Soft Rose Petals'), hint: uiMark('Gentle drifting petals for serene darshan & bhakti clips') },
  { id: 'Sparkles', label: uiMark('✨ Golden Sparkles'), hint: uiMark('Soft divine golden sparkles shimmering gently') },
  { id: 'Cosmic', label: uiMark('🌌 Cosmic Starlight'), hint: uiMark('Starry celestial aura for spiritual & ad stories') },
  { id: 'None', label: uiMark('🚫 Clean (No Particles)'), hint: uiMark('Pure visuals without falling particles') },
];

const TRANSITION_OVERRIDES: readonly { id: string | null; label: string }[] = [
  { id: null, label: uiMark('✨ Auto Variety (Match style — never repeats)') },
  { id: 'Dissolve', label: uiMark('Dissolve / Crossfade') },
  { id: 'Radial', label: uiMark('Radial Light Sweep') },
  { id: 'SmoothLeft', label: uiMark('Smooth Glide Left') },
  { id: 'SmoothRight', label: uiMark('Smooth Glide Right') },
  { id: 'SmoothUp', label: uiMark('Smooth Glide Up') },
  { id: 'SmoothDown', label: uiMark('Smooth Glide Down') },
  { id: 'CircleOpen', label: uiMark('Iris Circle Open') },
  { id: 'HorzOpen', label: uiMark('Curtain Split Open') },
  { id: 'VertOpen', label: uiMark('Vertical Gate Open') },
  { id: 'DiagonalWipe', label: uiMark('Diagonal Light Wipe') },
  { id: 'Blur', label: uiMark('Dreamy Motion Blur') },
  { id: 'ZoomIn', label: uiMark('Zoom Through') },
  { id: 'Fade', label: uiMark('Soft Crossfade') },
  { id: 'FadeBlack', label: uiMark('Dip to Black') },
  { id: 'FadeWhite', label: uiMark('Soft Light Flash') },
  { id: 'SlideLeft', label: uiMark('Slide Left') },
  { id: 'SlideRight', label: uiMark('Slide Right') },
  { id: 'SlideUp', label: uiMark('Whip Up') },
  { id: 'SlideDown', label: uiMark('Whip Down') },
  { id: 'WipeLeft', label: uiMark('Wipe Left') },
  { id: 'WipeRight', label: uiMark('Wipe Right') },
];

const PART_LABELS: readonly { id: AutoShortPartLabel; label: string }[] = [
  { id: 'Number', label: '#1' },
  { id: 'Level', label: 'LEVEL 1' },
  { id: 'Part', label: 'PART 1' },
];

const PREFS_KEY = 'animstudio.autoShorts.sources';
const PACKAGING_KEY = 'animstudio.autoShorts.packaging';
const MAX_QUIZ_LINES = 50;
const MAX_MEMES = 30;
const HANDLE_PATTERN = /^@?[A-Za-z0-9._-]{1,40}$/;
type AutoShortsRequest = Omit<AutoShortsBody, 'watermark'> & { watermark: boolean };

export const AUTO_SHORT_MIN_SECONDS = 5;
export const AUTO_SHORT_MAX_SECONDS = 180;
export const AUTO_SHORT_MIN_IMAGE_SECONDS = 1;
export const AUTO_SHORT_MAX_IMAGE_SECONDS = 30;
const MAX_LINES = 100;

const newSeed = (): number => Math.floor(Math.random() * 2_000_000_000);

/**
 * Auto Shorts: pick the clips, pictures and lines once, say how they are shared out and how
 * long each picture holds, and the server cuts that many different shorts - with camera
 * moves, transitions and text applied. Each short renders as its own job; together they are
 * one batch, which the Shorts page keeps after this dialog is closed.
 */
@Component({
  selector: 'app-auto-shorts',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, FormsModule, RouterLink, TopicPickerComponent],
  templateUrl: './auto-shorts.component.html',
  styleUrl: './auto-shorts.component.css',
})
export class AutoShortsComponent {
  readonly state = inject(StudioStateService);
  readonly activity = inject(ActivityService);
  private readonly youtube = inject(YouTubePublishService);
  private readonly shorts = inject(ShortsService);
  private readonly effects = inject(EffectsService);
  private readonly musicLib = inject(MusicLibraryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly formats = FORMATS;
  readonly framingModes = FRAMING_MODES;
  readonly atmosphereOptions = ATMOSPHERE_OPTIONS;
  readonly transitionOverrides = TRANSITION_OVERRIDES;
  readonly styles = AUTO_SHORT_STYLES;
  readonly styleHints = STYLE_HINTS;
  readonly stylePreviews = STYLE_PREVIEWS;
  readonly textModes = TEXT_MODES;
  readonly layouts = LAYOUTS;
  readonly orders = ORDERS;
  readonly presets = PRESETS;
  readonly designs = DESIGNS;
  readonly topModes = TOP_MODES;
  readonly languages = LANGUAGES;
  readonly partLabels = PART_LABELS;
  readonly sorts = SOURCE_SORTS;
  readonly durations = [15, 30, 45, 60, 90, 180] as const;
  readonly counts = [3, 5, 10] as const;
  readonly imageChoices = [2, 3, 5, 7, 10] as const;
  readonly clipChoices = [5, 10, 15, 30] as const;
  readonly maxCount = computed(() => this.state.studio()?.maxAutoShortsCount ?? 20);
  readonly minSeconds = AUTO_SHORT_MIN_SECONDS;
  readonly maxSeconds = AUTO_SHORT_MAX_SECONDS;
  readonly minImageSeconds = AUTO_SHORT_MIN_IMAGE_SECONDS;
  readonly maxImageSeconds = AUTO_SHORT_MAX_IMAGE_SECONDS;
  readonly runTime = formatRunTime;

  // --- sources ---
  readonly filter = signal<SourceFilter>('all');
  readonly query = signal('');
  readonly view = signal<SourceView>('grid');
  readonly sort = signal<SourceSort>('videos');
  readonly picked = signal<ReadonlySet<string>>(this.initialPick());

  /** How many renders each file is already in; null until loaded (or when it couldn't be). */
  readonly usage = signal<Record<string, number> | null>(null);

  readonly sources = computed(() => this.state.autoShortSources());
  readonly visible = computed(() => {
    const f = this.filter();
    const words = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = this.sources().filter((c) => {
      if (f === 'unused') { if (this.uses(c) > 0) return false; }
      else if (f === 'leftover') { if (!this.isPicked(c) || !this.isLeftOver(c)) return false; }
      else if (f !== 'all' && this.kindOf(c) !== f) return false;
      const name = c.name.toLowerCase();
      return words.every((w) => name.includes(w));
    });
    return this.sorted(shown);
  });
  readonly pickedClips = computed(() => this.sources().filter((c) => this.picked().has(this.idOf(c))));
  readonly pickedVideos = computed(() => this.pickedClips().filter((c) => this.kindOf(c) === 'video').length);
  readonly pickedImages = computed(() => this.pickedClips().filter((c) => this.kindOf(c) === 'image').length);
  readonly unusedCount = computed(() => this.sources().filter((c) => this.uses(c) === 0).length);
  readonly byId = computed(() => new Map(this.sources().map((c) => [this.idOf(c), c] as const)));
  /** Which planned shorts (1-based) each file plays in. */
  readonly shortsOf = computed(() => {
    const map = new Map<string, number[]>();
    (this.preview()?.shorts ?? []).forEach((s, k) => {
      for (const id of s.assetIds) map.set(id, [...(map.get(id) ?? []), k + 1]);
    });
    return map;
  });
  readonly leftOverCount = computed(() => this.preview()?.unusedAssetIds.length ?? 0);

  // --- options ---
  readonly layout = signal<AutoShortLayout>('Spread');
  readonly layoutHint = computed(() => LAYOUTS.find((l) => l.id === this.layout())?.hint ?? '');
  /** 0 with Share out: as many shorts as it takes to use every pick once. */
  readonly count = signal(0);
  /** The exact length with quick cuts; the most a short may run otherwise. */
  readonly seconds = signal(60);
  /** Share out and All in each: every short runs exactly the length instead of up to it. */
  readonly exact = signal(true);
  readonly order = signal<AutoShortOrder>('VideosFirst');
  readonly orderHint = computed(() => ORDERS.find((o) => o.id === this.order())?.hint ?? '');
  /** Fixed until reshuffled, so the plan shown is the plan that renders. */
  readonly seed = signal(newSeed());
  readonly showPlan = signal(false);
  readonly autoImageDuration = signal(true);
  readonly imageSeconds = signal(5);
  /** null plays every video in full. */
  readonly maxClipSeconds = signal<number | null>(null);
  readonly formatId = signal('9:16');
  readonly format = computed(() => FORMATS.find((f) => f.id === this.formatId()) ?? FORMATS[0]);
  readonly style = signal<AutoShortStyle>('Divine');
  readonly stylePreview = computed(() => STYLE_PREVIEWS[this.style()]);
  /** The latest finished short in each style: this project's first, then any project's. */
  readonly styleExamples = signal<ReadonlyMap<string, StyleExample>>(new Map());
  readonly styleExample = computed(() => this.styleExamples().get(this.style()) ?? null);
  /** The example short playing under the styles, if one is open. */
  readonly playingExample = signal<string | null>(null);
  readonly textMode = signal<AutoShortTextMode>('Hook');
  readonly linesText = signal('');
  readonly lines = computed(() =>
    this.linesText().split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, MAX_LINES));
  readonly musicIds = signal<ReadonlySet<string>>(this.initialMusic());

  // --- whole clips and packaging ---
  /** Videos play start to finish - never trimmed, split or reused for another stretch. */
  readonly keepWhole = signal(true);
  /** Richly decorated frames by default so newly created Shorts never ship plain/bare. */
  readonly design = signal('sacred-gold');
  readonly top = signal<AutoShortTopMode>('Hook');
  readonly topHint = computed(() => TOP_MODES.find((t) => t.id === this.top())?.hint ?? '');
  readonly language = signal<AutoShortLanguage>('English');
  readonly languageHint = computed(() => LANGUAGES.find((l) => l.id === this.language())?.hint ?? '');
  /** Each cut is rendered once per language. */
  readonly languageVersions = computed(() => (this.language() === 'Both' ? 2 : 1));
  readonly title = signal('');
  readonly numberParts = signal(false);
  readonly partLabel = signal<AutoShortPartLabel>('Number');
  readonly countDown = signal(false);
  readonly cta = signal(true);
  readonly ctaText = signal('');
  readonly showPackaging = signal(true);
  readonly hasPackagingActive = computed(() =>
    this.design() !== 'none' || this.top() !== 'None' || this.numberParts() || this.cta()
    || this.title().trim().length > 0 || this.lines().length > 0 || this.memeIds().size > 0);
  readonly handle = signal('');
  readonly handleError = computed(() =>
    this.handle().trim() && !HANDLE_PATTERN.test(this.handle().trim())
      ? ui('Use your channel handle - letters, digits and . _ - only, like @mychannel.') : null);
  readonly quizText = signal('');
  readonly quizLines = computed(() => this.quizText().split(/\r?\n/).map((l) => l.trim())
    .filter((l) => l.includes('|')).slice(0, MAX_QUIZ_LINES));
  readonly memesPerShort = signal(1);
  /** The effects library's memes and reactions that can be drawn (pictures and clips); null while loading. */
  readonly memeOptions = signal<EffectClip[] | null>(null);
  readonly memeIds = signal<ReadonlySet<string>>(new Set());
  readonly memeError = signal<string | null>(null);
  readonly memeSearch = signal('');
  readonly visibleMemes = computed(() => {
    const words = this.memeSearch().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (this.memeOptions() ?? []).filter((meme) =>
      words.every((word) => meme.name.toLowerCase().includes(word) || meme.tags.some((tag) => tag.toLowerCase().includes(word))));
  });

  /** What the frame mock-up shows: the chosen design (the first one for "auto") and sample words in the chosen language. */
  readonly mock = computed(() => {
    const id = this.design();
    const d = DESIGNS.find((x) => x.id === id) ?? (id === 'auto' ? DESIGNS[0] : null);
    const hi = this.language() === 'Hindi';
    const top = this.top();
    const topText = this.title().trim()
      || (top === 'Poll' || top === 'Auto' ? (hi ? 'सबसे मज़ेदार कौन सा? 1-3' : 'Which one is the funniest? 1-3')
        : top === 'Quiz' ? (hi ? 'जल्दी बताओ! 7 x 8 = ?' : 'Quick! 7 x 8 = ?')
          : top === 'Hook' ? this.lines()[0] ?? (hi ? 'आपकी लाइन' : 'Your hook line')
            : '');
    const badge = !this.numberParts() ? '' : this.partLabel() === 'Level' ? (hi ? 'लेवल 1' : 'LEVEL 1')
      : this.partLabel() === 'Part' ? (hi ? 'भाग 1' : 'PART 1') : '#1';
    const handle = this.handleError() ? '' : this.handle().trim().replace(/^@?/, '@');
    const bottom = this.cta()
      ? this.ctaText().trim() || (hi ? 'सबसे मज़ेदार नंबर कमेंट करो!' : 'Comment the funniest number!')
      : handle.length > 1 ? (hi ? `और मज़े के लिए फ़ॉलो करो ${handle}` : `Follow ${handle} for more`) : '';
    return { design: d, topText, badge, bottom, meme: this.memeIds().size > 0 && this.memesPerShort() > 0 };
  });
  readonly transitions = signal(true);
  readonly transitionOverride = signal<string | null>(null);
  readonly transitionSeconds = signal<number | null>(null);
  readonly motion = signal(true);
  readonly atmosphere = signal<AutoShortAtmosphere>('Auto');
  readonly atmosphereHint = computed(() =>
    ATMOSPHERE_OPTIONS.find((a) => a.id === this.atmosphere())?.hint ?? '');
  readonly keepClipAudio = signal(true);
  readonly watermark = signal(true);
  readonly outro = signal(false);
  readonly fit = signal<ClipFit>('BlurredBackdrop');
  readonly quality = signal<ExportQuality>('High');
  readonly name = signal(this.defaultName());

  readonly musicOptions = computed(() => this.state.musicCandidates());
  readonly bgmPresets = signal<StudioBgmPreset[]>([]);
  readonly importingBgmId = signal<string | null>(null);
  readonly bgmError = signal<string | null>(null);

  // --- Google Drive: copy each short there as it finishes (done on the server) ---
  /** The personal Drive, then what each connected channel uses; null while loading. */
  readonly drives = signal<GoogleDriveStatus[] | null>(null);
  readonly anyDrive = computed(() => (this.drives() ?? []).some((d) => d.connected && !d.needsReconnect));
  readonly driveOn = signal(false);
  /** The shared topic every short of the batch is for; null for none. */
  readonly topicId = signal<string | null>(null);
  /** '' is the personal Drive. */
  readonly driveChannelId = signal('');
  readonly driveTarget = computed(() =>
    (this.drives() ?? []).find((d) => (d.channelId ?? '') === this.driveChannelId()) ?? null);
  /** Empty uses the channel's (or the Drive's) own folder. */
  readonly driveFolder = signal('');
  readonly driveFolders = signal<string[]>([]);
  readonly driveFolderOrDefault = computed(() => this.driveFolder().trim() || this.driveTarget()?.folderName || '');
  readonly driveFolderError = computed<string | null>(() => {
    const name = this.driveFolder().trim();
    return name && !isValidDriveFolderName(name)
      ? ui('Use a folder name of up to 100 letters, digits, spaces and - _ . ( ) &.')
      : null;
  });

  /** The request as the settings stand; drives both the preview and the real thing. */
  readonly body = computed<AutoShortsRequest>(() => {
    const f = this.format();
    const known = new Set(this.sources().map((c) => this.idOf(c)));
    return {
      sourceAssetIds: [...this.picked()].filter((id) => known.has(id)),
      lines: this.lines(),
      musicAssetIds: [...this.musicIds()],
      count: this.count(),
      targetSeconds: this.seconds(),
      layout: this.layout(),
      imageSeconds: this.imageSeconds(),
      autoImageDuration: this.autoImageDuration(),
      maxClipSeconds: this.maxClipSeconds(),
      exactLength: this.layout() === 'FitLength' || this.exact(),
      keepClipsWhole: this.keepWhole(),
      packaging: this.packaging(),
      // Resolved from the effects library when the batch is created; the plan doesn't depend on them.
      memeAssetIds: [],
      order: this.order(),
      seed: this.seed(),
      style: this.style(),
      textMode: this.lines().length > 0 ? this.textMode() : 'None',
      transitions: this.transitions(),
      transitionOverride: this.transitions() ? this.transitionOverride() : null,
      transitionSeconds: this.transitions() ? this.transitionSeconds() : null,
      motion: this.motion(),
      atmosphere: this.atmosphere(),
      keepClipAudio: this.keepClipAudio(),
      exportName: this.name().trim() || null,
      width: f.width,
      height: f.height,
      fit: this.fit(),
      quality: this.quality(),
      watermark: this.watermark(),
      includeOutro: this.outro(),
      saveToDrive: this.driveOn(),
      topicId: this.topicId(),
      driveChannelId: this.driveOn() ? this.driveChannelId() || null : null,
      driveFolderName: this.driveOn() ? this.driveFolder().trim() || null : null,
    };
  });

  private packaging(): AutoShortPackagingBody {
    return {
      design: this.design(),
      top: this.top(),
      language: this.language(),
      title: this.title().trim() || null,
      numberParts: this.numberParts(),
      partLabel: this.partLabel(),
      countDown: this.countDown(),
      callToAction: this.cta(),
      callToActionText: this.ctaText().trim() || null,
      channelHandle: this.handleError() ? null : this.handle().trim() || null,
      quizLines: this.quizLines(),
      memesPerShort: this.memeIds().size > 0 ? this.memesPerShort() : 0,
    };
  }

  /** The plan the server would make with the settings as they are; null while it's being worked out. */
  readonly preview = signal<AutoShortsPreview | null>(null);
  readonly previewError = signal<string | null>(null);
  readonly plannedRange = computed(() => {
    const p = this.preview();
    if (!p || p.shorts.length === 0) return null;
    const lengths = p.shorts.map((s) => s.seconds);
    return { min: Math.min(...lengths), max: Math.max(...lengths), total: lengths.reduce((a, b) => a + b, 0) };
  });
  /** How many shorts the button promises: the plan's count once known. */
  readonly planned = computed(() => {
    const cuts = this.preview()?.shorts.length ?? (this.count() || null);
    return cuts === null ? null : cuts * this.languageVersions();
  });
  private readonly previewRequests = new Subject<AutoShortsRequest>();

  readonly blocked = computed<string | null>(() => {
    if (this.state.blockedReason()) return this.state.blockedReason();
    if (this.pickedClips().length === 0) return ui('Pick at least one clip or picture.');
    if (this.handleError()) return this.handleError();
    if (this.driveOn()) {
      const d = this.driveTarget();
      if (!d?.connected) return ui('Choose a Drive that is connected, or turn off saving to Drive.');
      if (d.needsReconnect) return ui('That Google Drive needs connecting again.');
      if (this.driveFolderError()) return this.driveFolderError();
    }
    return null;
  });

  readonly submitting = signal(false);
  readonly queued = signal<AutoShortsResult | null>(null);
  /** Live state of each queued short, from the activity panel's polling. */
  readonly queuedRows = computed(() => (this.queued()?.jobs ?? []).map((job) => {
    const live = this.activity.jobItem(job.jobId);
    return {
      job,
      state: live?.state ?? 'running',
      percent: live?.percent ?? 0,
      detail: live?.detail ?? job.status,
    };
  }));
  readonly queuedDone = computed(() => this.queuedRows().filter((r) => r.state !== 'running').length);

  constructor() {
    this.readPrefs();
    this.readPackaging();
    this.loadUsage();
    this.loadMemes();
    this.loadStyleExamples();
    this.loadBgmPresets();

    effect(() => {
      if (this.count() > this.maxCount()) this.setCount(this.maxCount());
    });

    // Re-plan on the server (nothing queued) whenever a setting that shapes the batch changes.
    this.previewRequests.pipe(
      debounceTime(350),
      switchMap((body) => {
        const call = this.state.previewAutoShorts(body);
        if (!call) return of(null);
        return call.pipe(catchError((err: unknown) => {
          this.previewError.set((err as { message?: string } | null)?.message || ui('Could not work out the plan.'));
          return of(null);
        }));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((p) => this.preview.set(p));

    effect(() => {
      const body = this.body();
      this.preview.set(null);
      this.previewError.set(null);
      if (body.sourceAssetIds.length > 0) this.previewRequests.next(body);
    });

    // Optional: without it the batch still renders, just without the Drive copies.
    this.youtube.driveConnections().pipe(catchError(() => of([] as GoogleDriveStatus[]))).subscribe((list) => {
      this.drives.set(list);
      const first = list.find((d) => d.connected && !d.needsReconnect);
      if (first) {
        this.pickDriveChannel(first.channelId ?? '');
        if (this.topicId()) this.driveOn.set(true);
      }
    });
  }

  pickTopic(id: string | null): void {
    this.topicId.set(id);
    if (id && this.anyDrive()) {
      this.driveOn.set(true);
    }
  }

  pickDriveChannel(channelId: string): void {
    this.driveChannelId.set(channelId);
    this.driveFolder.set('');
    this.driveFolders.set([]);
    const d = this.driveTarget();
    if (!d?.connected || d.needsReconnect) return;
    this.youtube.driveFolders(channelId || null).pipe(catchError(() => of([] as string[])))
      .subscribe((f) => { if (this.driveChannelId() === channelId) this.driveFolders.set(f); });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.submitting()) this.close();
  }

  close(): void {
    this.state.autoShortsOpen.set(false);
  }

  idOf(c: Clip): string {
    return this.state.resolveAssetId(c);
  }

  kindOf(c: Clip): 'video' | 'image' {
    return this.state.getClipType(c) === 'image' ? 'image' : 'video';
  }

  thumb(c: Clip): string {
    return this.state.assetThumbnailUrl(c);
  }

  isPicked(c: Clip): boolean {
    return this.picked().has(this.idOf(c));
  }

  /** How many renders the file is already in (0 when unknown). */
  uses(c: Clip): number {
    return this.usage()?.[this.idOf(c)] ?? 0;
  }

  /** Picked, but the plan leaves it out of every short. */
  isLeftOver(c: Clip): boolean {
    return this.preview()?.unusedAssetIds.includes(this.idOf(c)) ?? false;
  }

  toggle(c: Clip): void {
    const id = this.idOf(c);
    this.picked.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  pickVisible(on: boolean): void {
    const ids = this.visible().map((c) => this.idOf(c));
    this.picked.update((s) => {
      const next = new Set(s);
      for (const id of ids) { if (on) next.add(id); else next.delete(id); }
      return next;
    });
  }

  /** Only what no short has used yet - for a batch that is all new. */
  pickUnused(): void {
    this.picked.set(new Set(this.sources().filter((c) => this.uses(c) === 0).map((c) => this.idOf(c))));
  }

  /**
   * Picks the clips arranged on the open timeline in exact sequence order (1 → N)
   * and sets Order to 'InOrder' so sequential shorts follow the timeline cut.
   */
  pickTimelineInOrder(): void {
    const ids = this.state.timelineOrderedAssetIds();
    if (ids.length === 0) return;
    this.picked.set(new Set(ids));
    this.layout.set('Spread');
    this.count.set(0);
    this.order.set('InOrder');
  }

  toggleMusic(id: string): void {
    this.musicIds.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  setLayout(l: AutoShortLayout): void {
    this.layout.set(l);
    // "Auto" only means something when picks are shared out.
    if (l !== 'Spread' && this.count() === 0) this.setCount(Math.min(3, this.maxCount()));
    if (l === 'FitLength' && this.seconds() > 90) this.seconds.set(30);
  }

  setCount(v: number): void {
    const min = this.layout() === 'Spread' ? 0 : 1;
    this.count.set(Math.min(this.maxCount(), Math.max(min, Math.round(Number(v) || min))));
  }

  setSeconds(v: number): void {
    this.seconds.set(Math.min(AUTO_SHORT_MAX_SECONDS, Math.max(AUTO_SHORT_MIN_SECONDS, Math.round(Number(v) || 30))));
  }

  setAutoImageDuration(on: boolean): void {
    this.autoImageDuration.set(on);
  }

  setImageSeconds(v: number): void {
    this.autoImageDuration.set(false);
    this.imageSeconds.set(Math.min(AUTO_SHORT_MAX_IMAGE_SECONDS, Math.max(AUTO_SHORT_MIN_IMAGE_SECONDS, Math.round(Number(v) || 5))));
  }

  setMaxClipSeconds(v: number | null): void {
    const n = Math.round(Number(v));
    this.maxClipSeconds.set(v === null || !n ? null : Math.min(AUTO_SHORT_MAX_SECONDS, Math.max(1, n)));
  }

  formatDuration(c: Clip): string {
    return this.kindOf(c) === 'video' && c.durationSeconds ? formatRunTime(c.durationSeconds) : '';
  }

  /** "#2" or "#2, #5" - which planned shorts a pick plays in. */
  shortsLabel(c: Clip): string {
    return (this.shortsOf().get(this.idOf(c)) ?? []).map((n) => '#' + n).join(', ');
  }

  thumbFor(id: string): string | null {
    const c = this.byId().get(id);
    return c ? this.thumb(c) : null;
  }

  nameFor(id: string): string {
    return this.byId().get(id)?.name ?? '';
  }

  setView(v: SourceView): void {
    this.view.set(v);
    this.savePrefs();
  }

  setSort(v: SourceSort): void {
    this.sort.set(v);
    this.savePrefs();
  }

  reshuffle(): void {
    this.seed.set(newSeed());
  }

  applyPreset(p: Preset): void {
    this.setLayout(p.layout);
    this.setSeconds(p.seconds);
    this.setCount(p.count);
    this.exact.set(true);
    this.style.set(p.style);
    // Kept even before any video is picked: a short with no video comes out the same either
    // way, and dropping to Shuffle here used to stick once videos were added.
    this.order.set(p.order);
    if (p.imageSeconds) this.setImageSeconds(p.imageSeconds);
    else this.autoImageDuration.set(true);
    this.motion.set(true);
    this.transitions.set(true);
    this.transitionOverride.set(null);
    this.transitionSeconds.set(null);

    if (p.style === 'DirectResponse') {
      this.atmosphere.set('Cosmic');
      this.design.set('cosmic-glass');
      this.top.set(this.lines().length > 0 ? 'Hook' : 'None');
      this.numberParts.set(false);
      this.cta.set(true);
      this.showPackaging.set(true);
    } else if (p.style === 'Divine') {
      this.atmosphere.set('SacredMix');
      this.design.set('sacred-gold');
      this.top.set(this.lines().length > 0 ? 'Hook' : 'None');
      this.numberParts.set(false);
      this.countDown.set(false);
      this.cta.set(true);
      this.showPackaging.set(true);
    } else if (p.style === 'Viral' || p.style === 'Hype') {
      this.atmosphere.set('Sparkles');
      this.design.set('desi-sitcom');
      this.top.set(this.lines().length > 0 ? 'Hook' : 'Poll');
      this.numberParts.set(false);
      this.countDown.set(false);
      this.cta.set(true);
      this.showPackaging.set(true);
    } else {
      this.atmosphere.set('Auto');
      this.design.set('auto');
      this.top.set(this.lines().length > 0 ? 'Hook' : 'Auto');
      this.numberParts.set(false);
      this.countDown.set(false);
      this.cta.set(true);
      this.showPackaging.set(true);
    }
    if (this.lines().length > 0 && this.textMode() === 'None') this.textMode.set('Hook');
  }

  /**
   * One-click pure devotional / Bhakti setup: sweeping motion on every still photo, varied smooth
   * junctions, warm golden light, rich Sacred Gold frame & pure Flowers/Petals/Sparkles FX (never Hearts).
   */
  divineSetup(): void {
    this.keepWhole.set(true);
    this.autoImageDuration.set(true);
    this.setMaxClipSeconds(null);
    const natural = this.pickedClips().reduce((sum, c) => sum + (this.kindOf(c) === 'video'
      ? c.durationSeconds ?? 0
      : 3.6), 0);
    const seconds = this.formatId() === '16:9' && natural >= 90 ? 90 : natural >= 60 ? 60 : 30;
    this.applyPreset({ ...PRESETS[0], seconds });
    this.design.set('sacred-gold');
    this.atmosphere.set('SacredMix');
    this.cta.set(true);
    this.showPackaging.set(true);
    this.reshuffle();
  }

  /**
   * Settings that suit the picks: defaults to pure Divine devotional flow with alternating
   * camera motion, rich smooth transitions, and natural duration (30s / 60s / 90s).
   */
  autoSetup(): void {
    this.autoImageDuration.set(true);
    this.setMaxClipSeconds(null);
    const natural = this.pickedClips().reduce((sum, c) => sum + (this.kindOf(c) === 'video'
      ? c.durationSeconds ?? 0
      : 4), 0);
    const seconds = this.formatId() === '16:9' && natural >= 90 ? 90 : natural >= 60 ? 60 : 30;
    this.applyPreset({ ...PRESETS[0], seconds });
    this.reshuffle();
  }

  addStudioBgmPreset(preset: StudioBgmPreset): void {
    const projectId = this.state.store.project()?.id;
    if (!projectId || this.importingBgmId()) return;
    this.importingBgmId.set(preset.id);
    this.bgmError.set(null);
    this.musicLib.importBgmPreset(projectId, preset.id, false).subscribe({
      next: (res) => {
        const studio = this.state.studio();
        if (studio && !(studio.musicCandidates || []).some((m) => m.id === res.asset.id)) {
          this.state.studio.set({ ...studio, musicCandidates: [...(studio.musicCandidates || []), res.asset] });
        }
        this.musicIds.update((prev) => new Set([...prev, res.asset.id]));
        this.importingBgmId.set(null);
        this.loadBgmPresets();
      },
      error: () => {
        this.bgmError.set(ui('Could not prepare "{0}". Try again.', preset.name));
        this.importingBgmId.set(null);
      },
    });
  }

  private loadBgmPresets(): void {
    this.musicLib.bgmPresets().pipe(catchError(() => of([] as StudioBgmPreset[])))
      .subscribe((list) => this.bgmPresets.set(list));
  }

  create(): void {
    if (this.blocked() || this.submitting()) return;
    this.submitting.set(true);
    this.memeError.set(null);
    this.savePackaging();
    this.resolveMemes().subscribe({
      next: (memeAssetIds) => this.queue(memeAssetIds),
      error: () => {
        this.memeError.set(ui('The memes could not be added to this project. Try again, or turn memes off.'));
        this.submitting.set(false);
      },
    });
  }

  toggleMeme(id: string): void {
    this.memeIds.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else if (next.size < MAX_MEMES) next.add(id);
      return next;
    });
  }

  pickAllMemes(on: boolean): void {
    this.memeIds.set(new Set(on ? this.visibleMemes().slice(0, MAX_MEMES).map((m) => m.id) : []));
  }

  memeThumb(m: EffectClip): string {
    return m.kind === 'Image' ? this.effects.contentUrl(m.id) : this.effects.thumbnailUrl(m) ?? '';
  }

  /**
   * A comedy compilation in one click: every clip whole and in your order, numbered and counted
   * down to the funniest, a "which is funniest?" poll on top and a call to action underneath.
   */
  comedySetup(): void {
    this.keepWhole.set(true);
    this.setLayout('Spread');
    this.setCount(0);
    this.exact.set(false);
    this.order.set(this.state.timelineOrderedAssetIds().length > 0 ? 'InOrder' : 'VideosFirst');
    this.style.set('Energetic');
    this.atmosphere.set('None');
    this.design.set('auto');
    this.top.set('Poll');
    this.numberParts.set(true);
    this.countDown.set(true);
    this.cta.set(true);
    this.showPackaging.set(true);
    if ((this.memeOptions() ?? []).length > 0 && this.memeIds().size === 0) this.pickAllMemes(true);
    this.reshuffle();
  }

  /** The chosen memes as project assets: each is copied into the project once and reused after. */
  private resolveMemes() {
    const projectId = this.state.store.project()?.id;
    const ids = [...this.memeIds()];
    if (!projectId || ids.length === 0 || this.memesPerShort() <= 0) return of([] as string[]);
    return forkJoin(ids.map((id) => this.effects.use(id, projectId))).pipe(map((used) => used.map((u) => u.asset.id)));
  }

  private queue(memeAssetIds: string[]): void {
    this.state.queueAutoShorts(
      { ...this.body(), memeAssetIds },
      (result) => {
        this.queued.set(result);
        this.reshuffle();
        // What this batch used is no longer new.
        this.loadUsage();
      },
      () => this.submitting.set(false),
    );
  }

  private sorted(list: Clip[]): Clip[] {
    const name = (a: Clip, b: Clip) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    const out = [...list];
    switch (this.sort()) {
      case 'name': return out.sort(name);
      case 'newest': return out.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || name(a, b));
      case 'longest': return out.sort((a, b) => (b.durationSeconds ?? 0) - (a.durationSeconds ?? 0) || name(a, b));
      case 'least-used': return out.sort((a, b) => this.uses(a) - this.uses(b) || name(a, b));
      default: {
        // Videos first, each kind in library order.
        const rank = (c: Clip) => (this.kindOf(c) === 'video' ? 0 : 1);
        return out.sort((a, b) => rank(a) - rank(b));
      }
    }
  }

  private readPrefs(): void {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as { view?: SourceView; sort?: SourceSort };
      if (p.view === 'grid' || p.view === 'large' || p.view === 'list') this.view.set(p.view);
      const sort = SOURCE_SORTS.find((s) => s.id === p.sort);
      if (sort) this.sort.set(sort.id);
    } catch {
      // Storage blocked or unreadable: the defaults do.
    }
  }

  /** The channel handle and the look, so the next batch starts where this one left off. */
  private readPackaging(): void {
    try {
      const p = JSON.parse(localStorage.getItem(PACKAGING_KEY) ?? '{}') as {
        v?: number; handle?: string; design?: string; language?: AutoShortLanguage; top?: AutoShortTopMode; cta?: string;
      };
      if (typeof p.handle === 'string' && HANDLE_PATTERN.test(p.handle)) this.handle.set(p.handle);
      const language = LANGUAGES.find((l) => l.id === p.language);
      if (language) this.language.set(language.id);
      if (typeof p.cta === 'string') this.ctaText.set(p.cta.slice(0, 80));
      // Only restore explicit framing bands from v2 prefs so old Auto-Poll defaults don't override Divine mode.
      if (p.v === 2) {
        if (p.design === 'auto' || p.design === 'none' || DESIGNS.some((d) => d.id === p.design)) this.design.set(p.design!);
        const top = TOP_MODES.find((t) => t.id === p.top);
        if (top) this.top.set(top.id);
      }
    } catch {
      // Storage blocked or unreadable: the defaults do.
    }
  }

  private savePackaging(): void {
    try {
      localStorage.setItem(PACKAGING_KEY, JSON.stringify({
        v: 2, handle: this.handle().trim(), design: this.design(), language: this.language(), top: this.top(), cta: this.ctaText().trim(),
      }));
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  }

  /** The library's memes and reactions that can pop up over footage; sounds are left out. */
  private loadMemes(): void {
    this.effects.list({ category: 'Reaction' }).subscribe({
      next: (list) => this.memeOptions.set(list.filter((m) => m.kind === 'Image' || m.kind === 'Video')),
      error: () => {
        this.memeOptions.set([]);
        this.memeError.set(ui('Could not load reactions from the Effects library. Close and reopen Auto Shorts to try again.'));
      },
    });
  }

  private savePrefs(): void {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ view: this.view(), sort: this.sort() }));
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  }

  pickStyle(s: AutoShortStyle): void {
    this.style.set(s);
    this.playingExample.set(null);
  }

  /** Each style's latest finished short, so a style can be watched before a batch uses it. */
  private loadStyleExamples(): void {
    const projectId = this.state.store.project()?.id ?? null;
    this.shorts.overview(null).pipe(catchError(() => of(null))).subscribe((o) => {
      if (!o) return;
      const map = new Map<string, StyleExample>();
      const ready = o.shorts
        .filter((r) => r.job.batchStyle && r.job.hasOutput && r.job.status.startsWith('Completed'))
        // This project's own shorts first, newest first within each.
        .sort((a, b) => Number(b.job.projectId === projectId) - Number(a.job.projectId === projectId)
          || b.job.createdAt.localeCompare(a.job.createdAt));
      for (const r of ready) {
        const style = r.job.batchStyle!;
        if (!map.has(style)) map.set(style, { jobId: r.job.jobId, name: r.job.name ?? 'Short', projectName: r.projectName });
      }
      this.styleExamples.set(map);
    });
  }

  private loadUsage(): void {
    const projectId = this.state.store.project()?.id;
    if (!projectId) return;
    this.shorts.usage(projectId).pipe(catchError(() => of(null))).subscribe((u) => { if (u) this.usage.set(u); });
  }

  private initialPick(): ReadonlySet<string> {
    const lib = [...this.state.selectedLibraryIds()].map((id) => this.state.resolveAssetId(id));
    const available = new Set(this.state.autoShortSources().map((c) => this.state.resolveAssetId(c)));
    const chosen = lib.filter((id) => available.has(id));
    return new Set(chosen.length > 0 ? chosen : available);
  }

  private initialMusic(): ReadonlySet<string> {
    const bed = this.state.musicAssetId();
    return new Set(bed ? [bed] : []);
  }

  private defaultName(): string {
    const project = this.state.store.project()?.name;
    return project ? `${project} short` : 'Auto short';
  }
}
