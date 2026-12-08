/**
 * Shots that leave the scene: a comedy Short often cuts away to a meme (a laughing man, a reaction
 * clip) that has a person in it too. The trackers would follow that person as one of the cast, so
 * the character would be driven by a stranger. Here the video's shots are found from hard cuts in
 * its colours, and a short shot that doesn't look like the main scene counts as a cut-away. A
 * closer or wider shot of the same room looks alike and stays part of the scene.
 *
 * The maths is pure (tested in cartoon-shots.spec.ts); sampleShots reads the video in the browser.
 */
import { Cutaway } from './cartoon-cutaway';

/** One sample of the video: its time and colour histogram. */
export interface ShotSample {
  readonly t: number;
  readonly hist: Float32Array;
}

/** Bits kept per colour channel: 4 x 4 x 4 = 64 bins. */
const BITS = 2;
const BINS = 1 << (BITS * 3);
/** A jump between two samples at least this big is a hard cut. */
export const CUT = 0.25;
/** A shot at least this far from the main scene's colours is somewhere else. */
export const OFF_SCENE = 0.25;
/** A shot covering more of the video than this is part of the story, however it looks. */
const MAX_SHARE = 0.3;
/** Seconds between samples. */
export const SHOT_STEP = 0.25;

/** The colour histogram of an RGBA picture, normalised to sum to 1. */
export function histogramOf(rgba: Uint8ClampedArray): Float32Array {
  const h = new Float32Array(BINS);
  const shift = 8 - BITS;
  let n = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    h[((rgba[i] >> shift) << (BITS * 2)) | ((rgba[i + 1] >> shift) << BITS) | (rgba[i + 2] >> shift)]++;
    n++;
  }
  if (n) for (let k = 0; k < BINS; k++) h[k] /= n;
  return h;
}

/** 0 for the same colours, 1 for none in common. */
export function histDistance(a: Float32Array, b: Float32Array): number {
  let shared = 0;
  for (let k = 0; k < a.length; k++) shared += Math.min(a[k], b[k]);
  return 1 - shared;
}

function mean(samples: readonly ShotSample[]): Float32Array {
  const out = new Float32Array(BINS);
  for (const s of samples) for (let k = 0; k < BINS; k++) out[k] += s.hist[k] / samples.length;
  return out;
}

/**
 * The shots (between hard cuts) that are somewhere other than the main scene: short, and unlike
 * the longest shot in colour. Each runs from halfway between the samples either side of its cuts.
 */
export function offSceneShots(samples: readonly ShotSample[], duration: number): Cutaway[] {
  if (samples.length < 4) return [];
  const shots: ShotSample[][] = [[samples[0]]];
  for (let i = 1; i < samples.length; i++) {
    if (histDistance(samples[i - 1].hist, samples[i].hist) > CUT) shots.push([]);
    shots[shots.length - 1].push(samples[i]);
  }
  if (shots.length < 2) return [];
  const span = (k: number) => {
    const start = k === 0 ? 0 : (shots[k - 1][shots[k - 1].length - 1].t + shots[k][0].t) / 2;
    const end = k === shots.length - 1 ? duration : (shots[k][shots[k].length - 1].t + shots[k + 1][0].t) / 2;
    return { start, end };
  };
  let main = 0;
  for (let k = 1; k < shots.length; k++) {
    const a = span(k), b = span(main);
    if (a.end - a.start > b.end - b.start) main = k;
  }
  const scene = mean(shots[main]);
  const out: Cutaway[] = [];
  for (let k = 0; k < shots.length; k++) {
    if (k === main) continue;
    const { start, end } = span(k);
    if (end - start > duration * MAX_SHARE) continue;
    if (histDistance(mean(shots[k]), scene) < OFF_SCENE) continue;
    const last = out[out.length - 1];
    if (last && Math.abs(last.end - start) < 0.01) out[out.length - 1] = { start: last.start, end: round(end) };
    else out.push({ start: round(start), end: round(end) });
  }
  return out;
}

/** Cut-aways from both sources, joined where they touch or overlap, in time order. */
export function mergeCutaways(...lists: readonly (readonly Cutaway[])[]): Cutaway[] {
  const all = lists.flat().slice().sort((a, b) => a.start - b.start);
  const out: Cutaway[] = [];
  for (const c of all) {
    const last = out[out.length - 1];
    if (last && c.start <= last.end + 0.05) out[out.length - 1] = { start: last.start, end: Math.max(last.end, c.end) };
    else out.push({ ...c });
  }
  return out;
}

/** Reads the footage box of the video every SHOT_STEP seconds as tiny colour histograms. */
export async function sampleShots(
  video: HTMLVideoElement, region: { x: number; y: number; w: number; h: number }, isCancelled: () => boolean = () => false,
): Promise<ShotSample[]> {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !video.duration) return [];
  const out: ShotSample[] = [];
  for (let t = 0.05; t < video.duration && !isCancelled(); t += SHOT_STEP) {
    await new Promise<void>((resolve) => {
      const done = () => {
        video.removeEventListener('seeked', done);
        resolve();
      };
      video.addEventListener('seeked', done);
      video.currentTime = t;
    });
    ctx.drawImage(video, region.x, region.y, region.w, region.h, 0, 0, 24, 24);
    out.push({ t, hist: histogramOf(ctx.getImageData(0, 0, 24, 24).data) });
  }
  return out;
}

const round = (t: number) => Math.round(t * 100) / 100;
