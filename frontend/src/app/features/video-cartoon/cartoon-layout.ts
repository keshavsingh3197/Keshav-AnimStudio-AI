/**
 * Video → Cartoon, step 3 geometry: where things go on the output picture (a Shorts frame).
 * Pure, so the numbers are tested on their own (cartoon-layout.spec.ts); the drawing itself is
 * in the component.
 */
import { TrackPose } from './cartoon-track';

export interface Fit {
  readonly scale: number;
  readonly dx: number;
  readonly dy: number;
}

/** Scales a source picture to cover the output (cropping what spills over), centred. */
export function coverFit(srcW: number, srcH: number, dstW: number, dstH: number): Fit {
  const scale = Math.max(dstW / Math.max(1, srcW), dstH / Math.max(1, srcH));
  return { scale, dx: (dstW - srcW * scale) / 2, dy: (dstH - srcH * scale) / 2 };
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface CharacterRect extends Rect {
  /** Where the head's centre is, from the top of the picture, as a share of its height. */
  readonly headCentre: number;
}

/**
 * How a character picture is framed, told apart by its shape: a tall picture is the whole body
 * (the 2D cartoon style), a squarer one a chest-up portrait. Per framing, the share of the picture's
 * height the head takes, and where the head's centre sits from the top.
 */
const FULL_BODY = { headShare: 0.3, headCentre: 0.16 };
const PORTRAIT = { headShare: 0.5, headCentre: 0.33 };
/** Pictures narrower than this (width / height) are full-body. */
const FULL_BODY_MAX_ASPECT = 0.75;
/** Characters are drawn this much bigger than a head-for-head match, so they read on a phone. */
const SIZE_BOOST = 1.25;
const MIN_HEIGHT = 0.28;
const MAX_HEIGHT = 0.8;

/**
 * The character picture's rectangle on the output, with its head where the person's face is.
 * `pose` is in 0-1 source coordinates; `fit` maps the source onto the output.
 */
export function characterRect(
  pose: Pick<TrackPose, 'cx' | 'cy' | 'h'>, fit: Fit, srcW: number, srcH: number, outH: number, pictureAspect: number,
  minHeight = MIN_HEIGHT,
): CharacterRect {
  const framing = pictureAspect < FULL_BODY_MAX_ASPECT ? FULL_BODY : PORTRAIT;
  const faceH = pose.h * srcH * fit.scale;
  const h = Math.min(outH * MAX_HEIGHT, Math.max(outH * minHeight, (faceH / framing.headShare) * SIZE_BOOST));
  const w = h * pictureAspect;
  const cx = fit.dx + pose.cx * srcW * fit.scale;
  const cy = fit.dy + pose.cy * srcH * fit.scale;
  return { x: cx - w / 2, y: cy - h * framing.headCentre, w, h, headCentre: framing.headCentre };
}

/**
 * The stage: characters stand on the floor of the drawn scene instead of floating where the
 * person's face was in the video. Only the person's left-right place comes from the video; the
 * floor line, the size and the spacing are the stage's, so nobody stands on a desk or in the air,
 * and sizes don't pump as the person leans in and out.
 */
/** Feet line of full-body characters, as a share of the frame's height. */
export const STAGE_FLOOR = 0.9;
/** Height of the biggest character, as a share of the frame's height. */
export const STAGE_HEIGHT = 0.46;
/** People farther away (smaller faces) are drawn at most this much smaller. */
const STAGE_MIN_SIZE = 0.84;
/** Kept clear of the frame's sides, as a share of its width. */
const STAGE_MARGIN = 0.03;
/** Two characters' centres stay at least this share of their mean width apart: a little over 1, so even heads as wide as the figure don't touch. */
const STAGE_MIN_GAP = 1.02;

export interface StageSlot {
  /** Centre of the character, px. */
  readonly x: number;
  /** Where its feet (full body) or its picture's bottom (portrait) go, px. */
  readonly floorY: number;
  /** The character's height, px. */
  readonly h: number;
  readonly w: number;
  /** Where the head's centre is, from the top, as a share of the height (for the flat drawing). */
  readonly headCentre: number;
}

/** Each person's size on stage, 0.84-1, from their typical face size against the biggest person's. */
export function stageSizes(faceHeights: ReadonlyMap<number, number>): Map<number, number> {
  const biggest = Math.max(0, ...faceHeights.values());
  const out = new Map<number, number>();
  for (const [id, h] of faceHeights) {
    out.set(id, biggest > 0 ? Math.max(STAGE_MIN_SIZE, Math.min(1, Math.sqrt(h / biggest))) : 1);
  }
  return out;
}

export interface StagePerson {
  readonly id: number;
  /** Where the person is across the output, px. */
  readonly x: number;
  /** Their size on stage (stageSizes). */
  readonly size: number;
  /** The character picture's width / height. */
  readonly aspect: number;
}

/**
 * Where each character stands: on the floor line, at a steady height, left to right in the people's
 * order, pushed apart so no two stand inside each other, and kept inside the frame.
 */
export function placeOnStage(people: readonly StagePerson[], W: number, H: number): Map<number, StageSlot> {
  const slots = people.map((p) => {
    const portrait = p.aspect >= FULL_BODY_MAX_ASPECT;
    const h = H * STAGE_HEIGHT * p.size * (portrait ? 1.15 : 1);
    return {
      id: p.id, x: p.x, h, w: h * p.aspect,
      floorY: portrait ? H : H * STAGE_FLOOR,
      headCentre: (portrait ? PORTRAIT : FULL_BODY).headCentre,
    };
  }).sort((a, b) => a.x - b.x);

  const clamp = () => {
    for (const s of slots) {
      const half = Math.min(s.w / 2 + W * STAGE_MARGIN, W / 2);
      s.x = Math.max(half, Math.min(W - half, s.x));
    }
  };
  clamp();
  // A few passes: each pair too close is pushed apart evenly, then everything back in the frame.
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let i = 1; i < slots.length; i++) {
      const a = slots[i - 1];
      const b = slots[i];
      const gap = ((a.w + b.w) / 2) * STAGE_MIN_GAP;
      const short = gap - (b.x - a.x);
      if (short > 0.5) {
        a.x -= short / 2;
        b.x += short / 2;
        moved = true;
      }
    }
    clamp();
    if (!moved) break;
  }
  return new Map(slots.map((s) => [s.id, { x: s.x, floorY: s.floorY, h: s.h, w: s.w, headCentre: s.headCentre }]));
}

/**
 * Splits a title into at most `maxLines` lines of about `maxChars` characters, word by word; an
 * over-long last line ends in an ellipsis. Emojis count as one character each.
 */
export function wrapTitle(title: string, maxChars: number, maxLines: number): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const len = (s: string) => [...s].length;
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (len(next) <= maxChars || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = [...kept[maxLines - 1]];
  kept[maxLines - 1] = `${last.slice(0, Math.max(1, maxChars - 1)).join('').trimEnd()}…`;
  return kept;
}

/** "my_funny-clip (1).mp4" → "my funny clip 😂" */
export function titleFromFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/\(\d+\)/g, '').replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim();
  return base ? `${base} 😂` : '';
}
