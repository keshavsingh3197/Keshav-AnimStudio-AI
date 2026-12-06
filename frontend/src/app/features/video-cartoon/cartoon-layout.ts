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

/** Share of a full-body character picture's height taken by the head. */
const HEAD_SHARE = 0.27;
/** Where the head's centre sits, from the top of the picture, as a share of its height. */
const HEAD_CENTRE = 0.15;
/** Characters are drawn this much bigger than a head-for-head match, so they read on a phone. */
const SIZE_BOOST = 1.25;
const MIN_HEIGHT = 0.28;
const MAX_HEIGHT = 0.8;

/**
 * The character picture's rectangle on the output, with its head where the person's face is.
 * `pose` is in 0-1 source coordinates; `fit` maps the source onto the output.
 */
export function characterRect(
  pose: TrackPose, fit: Fit, srcW: number, srcH: number, outH: number, pictureAspect: number,
): Rect {
  const faceH = pose.h * srcH * fit.scale;
  const h = Math.min(outH * MAX_HEIGHT, Math.max(outH * MIN_HEIGHT, (faceH / HEAD_SHARE) * SIZE_BOOST));
  const w = h * pictureAspect;
  const cx = fit.dx + pose.cx * srcW * fit.scale;
  const cy = fit.dy + pose.cy * srcH * fit.scale;
  return { x: cx - w / 2, y: cy - h * HEAD_CENTRE, w, h };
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
