/**
 * The cartoon's camera, directed from the script alone, like a film editor would: a wide shot to
 * open, then per line a two-shot, a medium on the speaker, a slow push-in on a long line or a
 * punch-in with a jolt on a shout or a shock, and back to wide when the talk pauses. Shots ease
 * into each other (a punch-in cuts), and a faint handheld drift keeps the frame alive.
 *
 * Drawn live on the canvas (cartoon-draw.ts), so nothing is rendered by the server. Pure and
 * deterministic: the same script gives the same camera. Tested in cartoon-camera.spec.ts.
 */
import { StageSlot } from './cartoon-layout';
import { Timeline, TimedLine } from './cartoon-script';

export type ShotKind = 'wide' | 'two-shot' | 'medium' | 'push-in' | 'punch-in';

/** Where the camera looks: the frame point at the centre of the view, and how far in. */
export interface Camera {
  /** 1 = the whole frame; 2 = half its width. Never below 1, so the frame stays covered. */
  readonly zoom: number;
  /** The frame point at the view's centre, px. */
  readonly cx: number;
  readonly cy: number;
  /** Small rotation, radians (the jolt of a punch-in). */
  readonly roll: number;
  readonly shot: ShotKind;
}

export interface CameraOptions {
  /** A faint handheld drift (on by default). */
  readonly handheld?: boolean;
}

/** How long one shot eases into the next, seconds. */
export const SHOT_EASE_SEC = 0.6;
/** A line at least this long is a slow push-in on the speaker. */
const PUSH_MIN_SEC = 3.5;
/** A pause in the talk this long goes back to the wide shot. */
const PAUSE_WIDE_SEC = 1.6;
/** The opening wide shot lasts at least this long before the first line's shot. */
const OPENING_SEC = 1.2;
/** How long a punch-in's jolt lasts, seconds. */
const JOLT_SEC = 0.35;

const ZOOM: Record<ShotKind, number> = { wide: 1, 'two-shot': 1.15, medium: 1.38, 'push-in': 1.3, 'punch-in': 1.6 };
/** A push-in ends this much closer than it starts. */
const PUSH_GAIN = 0.22;

const LOUD = new Set(['angry', 'surprised', 'scared']);

interface ShotTarget {
  readonly zoom: number;
  readonly cx: number;
  readonly cy: number;
}

interface Segment {
  readonly start: number;
  readonly end: number;
  readonly kind: ShotKind;
  /** Where the shot is at its start and (for a push-in) its end. */
  readonly from: ShotTarget;
  readonly to: ShotTarget;
  /** A hard cut in, not an ease. */
  readonly cut: boolean;
}

/**
 * The shot list for a timeline on a stage: one segment per line, wide segments in the opening and
 * the pauses. Characters not on stage (no slot) are framed as wide.
 */
export function shotList(timeline: Timeline, slots: ReadonlyMap<number, StageSlot>, W: number, H: number): Segment[] {
  const wide: ShotTarget = { zoom: 1, cx: W / 2, cy: H / 2 };
  const out: Segment[] = [];
  let cursor = 0;
  let prevSpeaker: number | null = null;
  let prevKind: ShotKind = 'wide';
  let sinceWide = 0;
  timeline.lines.forEach((tl, i) => {
    // The opening wide is held a moment even when the first line starts at once.
    const start = Math.max(cursor, i === 0 ? Math.min(Math.max(tl.start, OPENING_SEC), tl.end) : tl.start);
    if (i === 0 ? start > 0 : start - cursor >= PAUSE_WIDE_SEC) {
      out.push({ start: cursor, end: start, kind: 'wide', from: wide, to: wide, cut: false });
      sinceWide = 0;
      prevSpeaker = null;
    }
    const kind = shotKind(tl, i, prevSpeaker, prevKind, sinceWide);
    const frame = framing(kind, tl, slots, W, H) ?? wide;
    const push = kind === 'push-in' ? clampView({ ...frame, zoom: frame.zoom + PUSH_GAIN }, W, H) : frame;
    // A short gap between two lines belongs to the line before (no segment is left empty).
    const prev = out[out.length - 1];
    if (prev && prev.end < start) out[out.length - 1] = { ...prev, end: start };
    out.push({ start, end: Math.max(start, tl.end), kind: frame === wide ? 'wide' : kind, from: frame, to: push, cut: kind === 'punch-in' });
    cursor = Math.max(start, tl.end);
    prevSpeaker = tl.line.speaker;
    prevKind = kind;
    sinceWide = kind === 'wide' ? 0 : sinceWide + 1;
  });
  if (cursor < timeline.duration) out.push({ start: cursor, end: timeline.duration, kind: 'wide', from: wide, to: wide, cut: false });
  return out;
}

/** Which shot a line gets: by its feeling and length, varied line to line, and back to wide now and then. */
function shotKind(tl: TimedLine, index: number, prevSpeaker: number | null, prevKind: ShotKind, sinceWide: number): ShotKind {
  if (LOUD.has(tl.line.emotion)) return 'punch-in';
  if (tl.end - tl.start >= PUSH_MIN_SEC) return 'push-in';
  // The same person going on keeps the shot, so the camera doesn't jump between their sentences.
  if (tl.line.speaker === prevSpeaker && prevKind !== 'punch-in' && prevKind !== 'wide') return prevKind;
  if (sinceWide >= 4) return 'wide';
  return (index + tl.line.speaker) % 2 === 0 ? 'two-shot' : 'medium';
}

/** Where a shot of a line looks: the speaker (and whom they talk to, in a two-shot), at chest height. */
function framing(kind: ShotKind, tl: TimedLine, slots: ReadonlyMap<number, StageSlot>, W: number, H: number): ShotTarget | null {
  if (kind === 'wide') return null;
  const speaker = slots.get(tl.line.speaker);
  if (!speaker) return null;
  const chest = (s: StageSlot) => s.floorY - s.h * 0.68;
  if (kind === 'two-shot') {
    const other = tl.line.to !== null ? slots.get(tl.line.to) : nearestOther(slots, tl.line.speaker);
    if (other) return clampView({ zoom: ZOOM['two-shot'], cx: (speaker.x + other.x) / 2, cy: (chest(speaker) + chest(other)) / 2 }, W, H);
  }
  return clampView({ zoom: ZOOM[kind], cx: speaker.x, cy: chest(speaker) }, W, H);
}

function nearestOther(slots: ReadonlyMap<number, StageSlot>, id: number): StageSlot | null {
  const me = slots.get(id);
  if (!me) return null;
  let best: StageSlot | null = null;
  for (const [other, s] of slots) {
    if (other !== id && (!best || Math.abs(s.x - me.x) < Math.abs(best.x - me.x))) best = s;
  }
  return best;
}

/** Keeps the view inside the frame, so no edge of the stage ever shows. */
export function clampView(v: ShotTarget, W: number, H: number): ShotTarget {
  const zoom = Math.max(1, v.zoom);
  const hw = W / (2 * zoom);
  const hh = H / (2 * zoom);
  return { zoom, cx: Math.min(W - hw, Math.max(hw, v.cx)), cy: Math.min(H - hh, Math.max(hh, v.cy)) };
}

const segmentsCache = new WeakMap<Timeline, { key: string; segments: Segment[] }>();

/** The camera at time t. The shot list is worked out once per timeline and stage. */
export function cameraAt(
  timeline: Timeline, slots: ReadonlyMap<number, StageSlot>, t: number, W: number, H: number, options: CameraOptions = {},
): Camera {
  const key = `${W}x${H}|${[...slots].map(([id, s]) => `${id}:${Math.round(s.x)}:${Math.round(s.floorY)}:${Math.round(s.h)}`).join(',')}`;
  let cached = segmentsCache.get(timeline);
  if (!cached || cached.key !== key) {
    cached = { key, segments: shotList(timeline, slots, W, H) };
    segmentsCache.set(timeline, cached);
  }
  const segments = cached.segments;
  const i = segments.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) return withDrift({ zoom: 1, cx: W / 2, cy: H / 2, roll: 0, shot: 'wide' }, t, W, H, options);

  const seg = segments[i];
  const along = seg.end > seg.start ? (t - seg.start) / (seg.end - seg.start) : 0;
  const here = lerpTarget(seg.from, seg.to, smooth(along));
  let view = here;
  const prev = i > 0 ? segments[i - 1] : null;
  const into = t - seg.start;
  if (prev && !seg.cut && into < SHOT_EASE_SEC) view = lerpTarget(prev.to, here, smooth(into / SHOT_EASE_SEC));

  let roll = 0;
  let { cx, cy } = view;
  if (seg.kind === 'punch-in' && into < JOLT_SEC) {
    const fade = 1 - into / JOLT_SEC;
    const wobble = Math.sin(into * 70) * fade;
    cx += wobble * W * 0.012;
    cy += Math.cos(into * 55) * fade * H * 0.008;
    roll = wobble * 0.012;
  }
  const clamped = clampView({ zoom: view.zoom, cx, cy }, W, H);
  return withDrift({ ...clamped, roll, shot: seg.kind }, t, W, H, options);
}

/** The handheld drift: two slow sines, a few thousandths of the frame. */
function withDrift(c: Camera, t: number, W: number, H: number, options: CameraOptions): Camera {
  if (options.handheld === false || c.zoom <= 1) return c;
  const amp = (c.zoom - 1) * 0.02;
  const v = clampView({ zoom: c.zoom, cx: c.cx + Math.sin(t * 0.7) * W * amp, cy: c.cy + Math.sin(t * 0.53 + 1.3) * H * amp * 0.6 }, W, H);
  return { ...c, ...v };
}

function lerpTarget(a: ShotTarget, b: ShotTarget, k: number): ShotTarget {
  return { zoom: a.zoom + (b.zoom - a.zoom) * k, cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k };
}

function smooth(k: number): number {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
}

/**
 * Applies the camera to a canvas, for a layer at a depth: 1 moves fully with the camera (the
 * characters), less is farther away and moves less (the background), the parallax that makes the
 * flat stage read as deep.
 */
export function applyCamera(ctx: CanvasRenderingContext2D, cam: Camera, W: number, H: number, depth = 1): void {
  const zoom = 1 + (cam.zoom - 1) * depth;
  const cx = W / 2 + (cam.cx - W / 2) * depth;
  const cy = H / 2 + (cam.cy - H / 2) * depth;
  const v = clampView({ zoom, cx, cy }, W, H);
  ctx.translate(W / 2, H / 2);
  if (cam.roll) ctx.rotate(cam.roll * depth);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.cx, -v.cy);
}

/**
 * A slow push over a still picture with nobody on stage (a narrated scene): in from wide to 1.12,
 * drifting a little toward one side, which side varying scene to scene.
 */
export function kenBurns(local: number, duration: number, W: number, H: number, variant: number): Camera {
  const k = smooth(duration > 0 ? local / duration : 0);
  const side = variant % 2 === 0 ? 1 : -1;
  const v = clampView({ zoom: 1 + 0.12 * k, cx: W / 2 + side * W * 0.04 * k, cy: H / 2 - H * 0.02 * k }, W, H);
  return { ...v, roll: 0, shot: 'push-in' };
}

/** A full 360° turn takes at least this long, seconds, so a short scene turns part way rather than spins. */
export const TURN_MIN_SEC = 16;
/** A picture at least this many times as wide as tall is a panorama: its ends meet, so it wraps onto itself. */
export const PANORAMA_ASPECT = 1.9;

/** How far round a 360° view has turned at that moment of a scene, 0-1 of a full turn, easing in and out. */
export function turnAround(local: number, duration: number): number {
  if (!(duration > 0)) return 0;
  return smooth(Math.max(0, Math.min(1, local / duration))) * Math.min(1, duration / TURN_MIN_SEC);
}

/** One copy of a background picture across the frame, its height filling the frame. */
export interface PanTile {
  readonly x: number;
  readonly w: number;
  readonly mirrored: boolean;
}

/**
 * The copies of a background picture that fill a W×H frame once a 360° view has turned `turn` of
 * the way round. A panorama wraps onto itself, one copy per turn; an ordinary picture wraps with
 * every other copy mirrored, so no seam shows, and a turn crosses it there and back.
 */
export function panoramaTiles(turn: number, picW: number, picH: number, W: number, H: number): PanTile[] {
  const w = picH > 0 ? picW * (H / picH) : 0;
  if (!(w > 0) || !Number.isFinite(turn)) return [];
  const panorama = picW / picH >= PANORAMA_ASPECT;
  const period = panorama ? w : 2 * w;
  const shift = (((turn % 1) + 1) % 1) * period;
  const tiles: PanTile[] = [];
  for (let i = 0, x = -shift; x < W; i++, x += w) {
    if (x + w > 0) tiles.push({ x, w, mirrored: !panorama && i % 2 === 1 });
  }
  return tiles;
}
