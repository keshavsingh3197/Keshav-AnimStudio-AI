import { ClipFit, EditFormat, EraseRegion, ExportQuality, TimelineItemTextStyle } from '../../../core/models/api.models';
import { AudioOverlapRule, AudioOverlapSource } from '../models/clip-studio.models';
import { CelebrationKind } from './celebration';
import { CinematicImage } from './cinematic-image';
import { EraseRect } from './erase-geometry';
import { LayerMotion } from './frame-media';
import { UsageRole } from './media-usage';
import { FrameImage, TextLook } from './text-overlay-layout';

/* Shapes StudioStateService hands to the studio's components. studio-state.service re-exports them. */

/** One still in a photo story, with how its shot moves and looks. */
export interface PhotoStorySlide {
  assetId: string;
  name: string;
  seconds: number;
  cinematic: CinematicImage;
  /** Into the next slide; ignored on the last. */
  transition: string;
  /** Optional words over this slide in the export, as a TXT1 text item. */
  caption?: string;
  /** Confetti, a flower shower… over this slide, as an FX1 celebration item. */
  celebration?: CelebrationKind | null;
}

/** A Photo Story slide's celebration item id; it seeds the particles, so the preview uses it too. */
export const photoStoryCelebrationId = (index: number) => `story_fx_${index}`;


/** A still on the monitor that moves or is graded, and where on the timeline it plays. */
export interface MonitorShot {
  key: string;
  start: number;
  duration: number;
  shot: CinematicImage;
  /** A lane picture: drawn full frame in its slot, as the export draws it. */
  lane: boolean;
}

export type ShotTarget =
  | { kind: 'item'; id: string; name: string }
  | { kind: 'clips'; ids: string[]; name: string };

export interface PhotoStoryOptions {
  name: string;
  width: number;
  height: number;
  fit: ClipFit;
  quality: ExportQuality;
  transitionSeconds: number;
  /** Mix in the studio's music and voice-over tracks. */
  includeMusic: boolean;
  watermark: boolean;
  outro: boolean;
}

/** One video of the project that places a library file, and where it does. */
export interface MediaUsagePlace {
  editId: string;
  name: string;
  format: EditFormat | null;
  isCurrent: boolean;
  roles: { role: UsageRole; label: string; count: number }[];
  total: number;
}

/** One block of text as the monitor draws it - a TXT1 overlay, a frame text layer or a subtitle. */
export interface MonitorTextBlock {
  key: string;
  /** What dragging it moves: a subtitle moves every cue, since they share one style. */
  target: { kind: 'item'; id: string } | { kind: 'frame'; id: string } | { kind: 'subtitle' };
  lines: string[];
  look: TextLook;
  opacity: number;
  /** Entrance/exit offset and scale, in 360-reference pixels. */
  offsetY: number;
  /** Sideways entrance/exit offset, as a share of the frame width. */
  offsetX: number;
  scale: number;
  /** Typed / written-on entrance: the share of each line shown, 0-1. Null shows every line whole. */
  reveal: number[] | null;
  selected: boolean;
}

/** The full-frame card behind a text in its own slot, as the monitor draws it. */
export interface MonitorTextCard {
  key: string;
  color: string;
  opacity: number;
  vignette: boolean;
}

/** A picture or video that can go on the frame. */
export interface FrameMediaCandidate {
  id: string;
  name: string;
  kind: 'image' | 'video';
  /** A video's length, when known. */
  seconds: number | null;
}

/** A frame picture or video as the monitor draws it right now. */
export interface MonitorFrameMedia extends FrameImage {
  url: string;
  selected: boolean;
  motion: LayerMotion;
  /** Width / height as drawn, or null until the source has been measured. */
  aspect: number | null;
  /** CSS border-radius for its shape, or null for a plain rectangle. */
  radius: string | null;
  /** Video only: the point in the source that should be on screen now. */
  sourceTime: number;
}

/** One erase box as the monitor draws it: grown by its feather, cut to the clip's crop. */
export interface MonitorEraseRegion {
  region: EraseRegion;
  index: number;
  outer: EraseRect;
  /** clip-path for the crop window, or null when the whole box shows */
  inset: string | null;
  /** CSS mask fading the feather margin, or null for hard edges */
  mask: string | null;
}

/** What the precedence chain decided for one clip, and the gains that follow from it. */
export interface ResolvedOverlap {
  rule: AudioOverlapRule;
  /** Which level won, so the inspector can say so instead of leaving the user guessing. */
  source: AudioOverlapSource;
  /** Name of the winning music track, when source is 'track'. */
  sourceLabel: string;
  /** Duck depth actually applied, 0-1. */
  level: number;
  /** Multiplier for the clip's own sound where music overlaps it. */
  videoGain: number;
  /** Multiplier for the music where this clip overlaps it. */
  musicGain: number;
  /** False when no music plays under this clip, in which case the rule is moot. */
  hasMusicUnder: boolean;
}
