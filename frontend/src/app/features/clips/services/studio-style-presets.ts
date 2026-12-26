import { AutoShortStyle, AutoShortTextMode, ImageCameraMotion, ImageLook, TimelineItemTextStyle } from '../../../core/models/api.models';
import { CelebrationKind } from './celebration';
import { uiMark } from '../i18n/studio-text.pipe';

/* The one-click looks the style studio applies to a timeline. studio-state.service re-exports them. */

export interface StudioStylePreset {
  id: AutoShortStyle;
  label: string;
  icon: string;
  tag: string;
  description: string;
  transitions: string[];
  transitionSeconds: number;
  motions: ImageCameraMotion[];
  intensity: number;
  easing: 'ease' | 'linear';
  look: ImageLook;
  filterPreset: string;
  vignette: boolean;
  grain: boolean;
  cinemaBars: boolean;
  defaultCelebration: CelebrationKind | 'none';
  defaultTextMode: AutoShortTextMode;
  defaultAddCta: boolean;
  defaultLines: string[];
  hookTextStyle: Partial<TimelineItemTextStyle>;
  captionTextStyle: Partial<TimelineItemTextStyle>;
}

export interface ApplyTimelineStyleOptions {
  styleId: AutoShortStyle;
  scope: 'all' | 'selected';
  applyTransitions: boolean;
  applyMotion: boolean;
  applyLook: boolean;
  overrideMotion: ImageCameraMotion | 'preset';
  overrideLook: ImageLook | 'preset';
  vignette: boolean;
  grain: boolean;
  cinemaBars: boolean;
  textMode: AutoShortTextMode;
  scriptLines: string[];
  addCtaButton: boolean;
  celebration: CelebrationKind | 'none';
  adLayout: 'none' | 'stack-3' | 'doc-split' | 'cosmic-card' | 'book-mockup';
  layoutScope?: 'intro' | 'selected' | 'all';
}

export const STUDIO_STYLE_PRESETS: readonly StudioStylePreset[] = [
  {
    id: 'Divine',
    label: uiMark('Divine & Devotional'),
    icon: '🪔',
    tag: uiMark('Pure Sacred · Safe & Golden'),
    description: uiMark('Golden warm glow, sweeping Ken Burns & pan moves on every still image, radial & smooth-glide transitions, and pure flowers/petals/sparkles — zero romantic or aggressive FX.'),
    transitions: ['Dissolve', 'Radial', 'SmoothLeft', 'CircleOpen', 'SmoothRight', 'Fade'],
    transitionSeconds: 0.75,
    motions: ['zoom-in', 'pan-right', 'zoom-out', 'pan-up', 'drift', 'pan-left', 'breathe'],
    intensity: 0.19,
    easing: 'ease',
    look: 'warm',
    filterPreset: 'warm',
    vignette: true,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'flowers',
    defaultTextMode: 'PerShot',
    defaultAddCta: false,
    defaultLines: [
      '🪔 Pure grace in [every] sacred moment',
      'Feel the [divine] peace within',
      'Devotion, light & [eternal] bliss',
    ],
    hookTextStyle: {
      fontSize: 28, color: '#fef3c7', accentColor: '#facc15', position: 'top',
      boxStyle: 'box', boxColor: '#1c1917', boxOpacity: 0.68,
      outlineColor: '#ca8a04', outlineWidth: 1.5, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.45, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
    captionTextStyle: {
      fontSize: 23, color: '#fef3c7', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'box', boxColor: '#1c1917', boxOpacity: 0.62,
      outlineColor: '#78350f', outlineWidth: 1.5, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.45, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
  },
  {
    id: 'DirectResponse',
    label: uiMark('Direct-Response Ad'),
    icon: '🎯',
    tag: uiMark('High-Converting 9:16 Ad'),
    description: uiMark('Cosmic glassmorphic cards, slide/push cuts, slow Ken Burns zoom-in, starry nebula atmosphere & 1-word pop + CTA.'),
    transitions: ['SlideLeft', 'SlideRight', 'WipeLeft', 'Fade'],
    transitionSeconds: 0.3,
    motions: ['zoom-in', 'pan-up', 'drift'],
    intensity: 0.15,
    easing: 'ease',
    look: 'cinematic',
    filterPreset: 'cinematic',
    vignette: true,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'cosmic',
    defaultTextMode: 'HookAndWordPop',
    defaultAddCta: true,
    defaultLines: [
      '⚡ [3] SIGNS YOUR NAME VIBRATION MATTERS',
      '10,000+ [REPORTS] SOLD WORLDWIDE',
      'DISCOVER YOUR [COSMIC] ALIGNMENT TODAY',
    ],
    hookTextStyle: {
      fontSize: 30, color: '#ffffff', accentColor: '#facc15', position: 'top',
      boxStyle: 'box', boxColor: '#0f172a', boxOpacity: 0.9,
      outlineColor: '#38bdf8', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'slide-down', transitionInDuration: 0.3, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
    captionTextStyle: {
      fontSize: 24, color: '#f8fafc', accentColor: '#38bdf8', position: 'bottom',
      boxStyle: 'box', boxColor: '#0f172a', boxOpacity: 0.88,
      outlineColor: '#38bdf8', outlineWidth: 1.5, shadow: true, uppercase: false,
      transitionIn: 'slide-right', transitionInDuration: 0.25, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
  },
  {
    id: 'Viral',
    label: uiMark('Viral Hook & Retention'),
    icon: '🔥',
    tag: uiMark('High-Retention Reels/Shorts'),
    description: uiMark('Fast wipe/slide cuts, punchy zoom-in & handheld motion, vivid color pop, yellow/red hook headlines & kinetic word-pops.'),
    transitions: ['WipeLeft', 'SlideLeft', 'CircleOpen', 'Fade'],
    transitionSeconds: 0.28,
    motions: ['zoom-in', 'handheld', 'pan-up', 'zoom-out'],
    intensity: 0.19,
    easing: 'ease',
    look: 'vivid',
    filterPreset: 'vibrant',
    vignette: false,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'sparkles',
    defaultTextMode: 'HookAndWordPop',
    defaultAddCta: false,
    defaultLines: [
      'STOP [SCROLLING] WATCH THIS NOW',
      'NOBODY TALKS ABOUT [THIS] SECRET',
      'WAIT FOR THE [FINAL] REVEAL',
    ],
    hookTextStyle: {
      fontSize: 34, color: '#fde047', accentColor: '#ffffff', position: 'top',
      boxStyle: 'box', boxColor: '#090d16', boxOpacity: 0.88,
      outlineColor: '#dc2626', outlineWidth: 2.5, shadow: true, uppercase: true,
      transitionIn: 'zoom-in', transitionInDuration: 0.22, transitionOut: 'fade', transitionOutDuration: 0.2,
    },
    captionTextStyle: {
      fontSize: 26, color: '#ffffff', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'box', boxColor: '#090d16', boxOpacity: 0.82,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'zoom-in', transitionInDuration: 0.2, transitionOut: 'fade', transitionOutDuration: 0.2,
    },
  },
  {
    id: 'Explainer',
    label: uiMark('Explainer & Doc Showcase'),
    icon: '📊',
    tag: uiMark('Educational & Breakdown'),
    description: uiMark('Clean slide/wipe cuts, smooth pan-down & zoom-in over documents/clips, warm grade with vignette & gold banner headers.'),
    transitions: ['SlideLeft', 'WipeRight', 'Dissolve'],
    transitionSeconds: 0.35,
    motions: ['pan-down', 'zoom-in', 'pan-right', 'drift'],
    intensity: 0.14,
    easing: 'ease',
    look: 'warm',
    filterPreset: 'warm',
    vignette: true,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'sparkles',
    defaultTextMode: 'HookAndPerShot',
    defaultAddCta: false,
    defaultLines: [
      '★ FULL [BREAKDOWN] & ANALYSIS ★',
      'Key Insight #1: [Exact] Comparison',
      'Key Insight #2: Step-by-Step [Proof]',
    ],
    hookTextStyle: {
      fontSize: 28, color: '#090d16', accentColor: '#ffffff', position: 'top',
      boxStyle: 'band', boxColor: '#eab308', boxOpacity: 0.95,
      outlineColor: '#ffffff', outlineWidth: 1, shadow: false, uppercase: true,
      transitionIn: 'slide-right', transitionInDuration: 0.3, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
    captionTextStyle: {
      fontSize: 23, color: '#ffffff', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'box', boxColor: '#0c0a09', boxOpacity: 0.88,
      outlineColor: '#eab308', outlineWidth: 1.5, shadow: true, uppercase: false,
      transitionIn: 'slide-up', transitionInDuration: 0.3, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
  },
  {
    id: 'Energetic',
    label: uiMark('Energetic'),
    icon: '⚡',
    tag: uiMark('Fast Cuts & Vivid Pop'),
    description: uiMark('Dynamic wipes & slides, active zoom/pan camera moves, vivid saturation boost, and bold yellow/white captions.'),
    transitions: ['WipeLeft', 'WipeRight', 'SlideLeft', 'SlideRight', 'CircleOpen', 'Fade'],
    transitionSeconds: 0.35,
    motions: ['zoom-in', 'pan-left', 'pan-right', 'zoom-out', 'pan-up'],
    intensity: 0.18,
    easing: 'ease',
    look: 'vivid',
    filterPreset: 'vibrant',
    vignette: false,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'confetti',
    defaultTextMode: 'PerShot',
    defaultAddCta: false,
    defaultLines: [
      'FEEL THE [ENERGY] IN EVERY FRAME',
      'BUILT FOR [MAXIMUM] IMPACT',
      'PURE [MOMENTUM] NON-STOP',
    ],
    hookTextStyle: {
      fontSize: 32, color: '#fde047', accentColor: '#ffffff', position: 'top',
      boxStyle: 'box', boxColor: '#000000', boxOpacity: 0.75,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'zoom-in', transitionInDuration: 0.25, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
    captionTextStyle: {
      fontSize: 24, color: '#ffffff', accentColor: '#fde047', position: 'bottom',
      boxStyle: 'box', boxColor: '#000000', boxOpacity: 0.72,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'slide-up', transitionInDuration: 0.25, transitionOut: 'fade', transitionOutDuration: 0.25,
    },
  },
  {
    id: 'Hype',
    label: uiMark('Hype'),
    icon: '🚀',
    tag: uiMark('Handheld Shake & Action'),
    description: uiMark('Rapid 0.25s cuts, energetic handheld camera shake, high-contrast vivid look with vignette & neon red/yellow titles.'),
    transitions: ['WipeLeft', 'WipeRight', 'SlideLeft', 'SlideRight', 'CircleOpen', 'CircleClose'],
    transitionSeconds: 0.25,
    motions: ['handheld', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right'],
    intensity: 0.21,
    easing: 'linear',
    look: 'vivid',
    filterPreset: 'vibrant',
    vignette: true,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'confetti',
    defaultTextMode: 'WordPop',
    defaultAddCta: false,
    defaultLines: [
      'UNSTOPPABLE [HYPE] MODE',
      'TURN IT UP TO [100%]',
      'LET THE [ACTION] SPEAK',
    ],
    hookTextStyle: {
      fontSize: 34, color: '#fde047', accentColor: '#ffffff', position: 'top',
      boxStyle: 'box', boxColor: '#09090b', boxOpacity: 0.85,
      outlineColor: '#dc2626', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'zoom-in', transitionInDuration: 0.2, transitionOut: 'fade', transitionOutDuration: 0.2,
    },
    captionTextStyle: {
      fontSize: 25, color: '#fde047', accentColor: '#ffffff', position: 'bottom',
      boxStyle: 'box', boxColor: '#09090b', boxOpacity: 0.82,
      outlineColor: '#dc2626', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'zoom-in', transitionInDuration: 0.2, transitionOut: 'fade', transitionOutDuration: 0.2,
    },
  },
  {
    id: 'Cinematic',
    label: uiMark('Cinematic'),
    icon: '🎬',
    tag: uiMark('Film Grade & Letterbox Bars'),
    description: uiMark('Smooth fades & dissolves, slow Ken Burns zoom/drift, rich cinematic color grade, film grain, vignette & 2.39:1 cinema bars.'),
    transitions: ['Fade', 'Dissolve'],
    transitionSeconds: 0.6,
    motions: ['zoom-in', 'drift', 'pan-right', 'zoom-out', 'pan-left'],
    intensity: 0.14,
    easing: 'ease',
    look: 'cinematic',
    filterPreset: 'cinematic',
    vignette: true,
    grain: true,
    cinemaBars: true,
    defaultCelebration: 'none',
    defaultTextMode: 'HookAndPerShot',
    defaultAddCta: false,
    defaultLines: [
      'Every frame tells a [deeper] story',
      'Where light meets [timeless] motion',
      'Crafted in [cinematic] detail',
    ],
    hookTextStyle: {
      fontSize: 28, color: '#f8fafc', accentColor: '#facc15', position: 'top',
      boxStyle: 'box', boxColor: '#0f172a', boxOpacity: 0.6,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.45, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
    captionTextStyle: {
      fontSize: 22, color: '#f8fafc', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'box', boxColor: '#0f172a', boxOpacity: 0.58,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.45, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
  },
  {
    id: 'Dramatic',
    label: uiMark('Dramatic Noir'),
    icon: '🎭',
    tag: uiMark('Noir Monochrome & Grain'),
    description: uiMark('Deep monochrome noir grade, circle-close & fade transitions, slow dramatic push, heavy vignette, film grain & cinema bars.'),
    transitions: ['Fade', 'CircleClose', 'Dissolve'],
    transitionSeconds: 0.55,
    motions: ['zoom-in', 'zoom-out', 'pan-up', 'drift'],
    intensity: 0.16,
    easing: 'ease',
    look: 'noir',
    filterPreset: 'noir',
    vignette: true,
    grain: true,
    cinemaBars: true,
    defaultCelebration: 'snow',
    defaultTextMode: 'Hook',
    defaultAddCta: false,
    defaultLines: [
      'IN THE [SHADOWS] OF TIME',
      'SILENCE SPEAKS [LOUDER]',
    ],
    hookTextStyle: {
      fontSize: 30, color: '#f4f4f5', accentColor: '#facc15', position: 'top',
      boxStyle: 'band', boxColor: '#000000', boxOpacity: 0.75,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: true,
      transitionIn: 'slide-down', transitionInDuration: 0.4, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
    captionTextStyle: {
      fontSize: 22, color: '#f4f4f5', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'band', boxColor: '#000000', boxOpacity: 0.72,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.4, transitionOut: 'fade', transitionOutDuration: 0.35,
    },
  },
  {
    id: 'Calm',
    label: uiMark('Calm & Devotional'),
    icon: '🌿',
    tag: uiMark('Gentle Drift & Warmth'),
    description: uiMark('Long 0.8s dissolves, gentle drift & breathe camera motion, warm golden grade, and serene floating petals.'),
    transitions: ['Dissolve', 'Fade'],
    transitionSeconds: 0.8,
    motions: ['drift', 'breathe', 'zoom-in', 'pan-right'],
    intensity: 0.10,
    easing: 'ease',
    look: 'warm',
    filterPreset: 'warm',
    vignette: false,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'petals',
    defaultTextMode: 'PerShot',
    defaultAddCta: false,
    defaultLines: [
      'Peace begins within [every] breath',
      'Gentle moments of [grace] and light',
      'Stillness in [motion]',
    ],
    hookTextStyle: {
      fontSize: 26, color: '#ffffff', accentColor: '#fde68a', position: 'top',
      boxStyle: 'box', boxColor: '#000000', boxOpacity: 0.48,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.55, transitionOut: 'fade', transitionOutDuration: 0.45,
    },
    captionTextStyle: {
      fontSize: 21, color: '#ffffff', accentColor: '#fde68a', position: 'bottom',
      boxStyle: 'box', boxColor: '#000000', boxOpacity: 0.45,
      outlineColor: '#000000', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.55, transitionOut: 'fade', transitionOutDuration: 0.45,
    },
  },
  {
    id: 'Dreamy',
    label: uiMark('Dreamy Matte'),
    icon: '✨',
    tag: uiMark('Soft Matte & Ethereal'),
    description: uiMark('Soft dissolves & circle-open reveals, breathing camera motion, lifted matte shadows with vignette & glowing butterflies.'),
    transitions: ['Dissolve', 'Fade', 'CircleOpen'],
    transitionSeconds: 0.75,
    motions: ['breathe', 'drift', 'zoom-out', 'pan-up'],
    intensity: 0.11,
    easing: 'ease',
    look: 'matte',
    filterPreset: 'cool',
    vignette: true,
    grain: false,
    cinemaBars: false,
    defaultCelebration: 'sparkles',
    defaultTextMode: 'PerShot',
    defaultAddCta: false,
    defaultLines: [
      'Drifting through a [dreamscape]',
      'Soft light and [weightless] air',
    ],
    hookTextStyle: {
      fontSize: 27, color: '#fdf4ff', accentColor: '#f5d0fe', position: 'top',
      boxStyle: 'box', boxColor: '#2e1065', boxOpacity: 0.55,
      outlineColor: '#1e1b4b', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.5, transitionOut: 'fade', transitionOutDuration: 0.4,
    },
    captionTextStyle: {
      fontSize: 21, color: '#fdf4ff', accentColor: '#f5d0fe', position: 'bottom',
      boxStyle: 'box', boxColor: '#2e1065', boxOpacity: 0.52,
      outlineColor: '#1e1b4b', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'fade', transitionInDuration: 0.5, transitionOut: 'fade', transitionOutDuration: 0.4,
    },
  },
  {
    id: 'Retro',
    label: uiMark('Retro 35mm'),
    icon: '🎞',
    tag: uiMark('Vintage Patina & Film Grain'),
    description: uiMark('Classic vintage film look with warm sepia patina, authentic 35mm film grain, vignette, drift/handheld motion & warm gold captions.'),
    transitions: ['Fade', 'WipeLeft', 'Dissolve'],
    transitionSeconds: 0.45,
    motions: ['drift', 'zoom-in', 'handheld', 'pan-left'],
    intensity: 0.13,
    easing: 'ease',
    look: 'vintage',
    filterPreset: 'vintage',
    vignette: true,
    grain: true,
    cinemaBars: false,
    defaultCelebration: 'sparkles',
    defaultTextMode: 'PerShot',
    defaultAddCta: false,
    defaultLines: [
      'Captured on [classic] 35mm film',
      'Timeless [memories] in warm grain',
    ],
    hookTextStyle: {
      fontSize: 28, color: '#fef3c7', accentColor: '#facc15', position: 'top',
      boxStyle: 'box', boxColor: '#451a03', boxOpacity: 0.72,
      outlineColor: '#1c1917', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'slide-up', transitionInDuration: 0.35, transitionOut: 'fade', transitionOutDuration: 0.3,
    },
    captionTextStyle: {
      fontSize: 22, color: '#fef3c7', accentColor: '#facc15', position: 'bottom',
      boxStyle: 'box', boxColor: '#451a03', boxOpacity: 0.68,
      outlineColor: '#1c1917', outlineWidth: 2, shadow: true, uppercase: false,
      transitionIn: 'slide-up', transitionInDuration: 0.35, transitionOut: 'fade', transitionOutDuration: 0.3,
    },
  },
];
