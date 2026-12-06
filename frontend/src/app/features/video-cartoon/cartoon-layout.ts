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
