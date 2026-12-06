/**
 * Cut-aways: the stretches of a video where none of its people is on screen. Comedy Shorts often
 * cut to a meme, a reaction or a close-up of something else for a moment. Drawing the cartoon scene
 * there would show an empty room, so each cut-away shows a meme from the Effects library, or (when
 * chosen) stays in the cartoon scene. The original footage is never shown: the cartoon is drawn
 * from scratch, so only the sound comes from the upload.
 */
import { FaceFrame } from './cartoon-track';

export interface Cutaway {
  readonly start: number;
  readonly end: number;
}

/** What a cut-away shows: the empty cartoon scene, or a library meme (its id). */
export type CutawayChoice = 'scene' | { readonly memeId: string };

/** Shorter stretches are a missed detection or two, not a cut. */
export const MIN_CUTAWAY_SEC = 0.6;
/** A cut-away needs at least this many analysed frames with nobody in them. */
const MIN_EMPTY_FRAMES = 4;

/**
 * The stretches where the analysed frames found nobody (no face, no body), at least `minSec` long.
 * Only frames that were actually analysed count: a stretch the analysis skipped is not a cut-away.
 * A stretch still empty at the end of the video runs to `duration`.
 */
export function findCutaways(frames: readonly FaceFrame[], duration: number, minSec = MIN_CUTAWAY_SEC): Cutaway[] {
  const out: Cutaway[] = [];
  let start = -1;
  let empties = 0;
  const close = (end: number) => {
    if (start >= 0 && empties >= MIN_EMPTY_FRAMES && end - start >= minSec) out.push({ start: round(start), end: round(end) });
    start = -1;
    empties = 0;
  };
  for (const f of frames) {
    const anyone = f.faces.length > 0 || (f.bodies?.length ?? 0) > 0;
    if (anyone) close(f.t);
    else {
      if (start < 0) start = f.t;
      empties++;
    }
  }
  if (frames.length && duration > 0) close(Math.max(duration, frames[frames.length - 1].t));
  return out;
}

/** The cut-away showing at time t, if any. */
export function cutawayAt<T extends Cutaway>(cutaways: readonly T[], t: number): T | null {
  return cutaways.find((c) => t >= c.start && t < c.end) ?? null;
}

const round = (t: number) => Math.round(t * 100) / 100;
