/**
 * Video → Cartoon, step 3 geometry: where things go on the output picture (a Shorts frame).
 * Pure, so the numbers are tested on their own (cartoon-layout.spec.ts); the drawing itself is
 * in the component.
 */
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

/**
 * How a character picture is framed, told apart by its shape: a tall picture is the whole body
 * (the 2D cartoon style), a squarer one a chest-up portrait. Per framing, where the head's centre
 * sits from the top.
 */
const FULL_BODY = { headCentre: 0.16 };
const PORTRAIT = { headCentre: 0.33 };
/** Pictures narrower than this (width / height) are full-body. */
const FULL_BODY_MAX_ASPECT = 0.75;

/**
 * The stage: characters stand on the floor of the drawn scene, left to right, at steady sizes and
 * spacing, so nobody stands on a desk or in the air.
 */
/** Feet line of full-body characters, as a share of the frame's height. */
export const STAGE_FLOOR = 0.9;
/** Height of the biggest character, as a share of the frame's height. */
export const STAGE_HEIGHT = 0.46;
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

export interface StagePerson {
  readonly id: number;
  /** Where the person is across the output, px. */
  readonly x: number;
  /** Their size on stage, 0.8-1 (children stand a little smaller). */
  readonly size: number;
  /** The character picture's width / height. */
  readonly aspect: number;
  /** Explicit foot position, px from the top; unset uses the floor line. */
  readonly y?: number | null;
  /** 0 near, 1 far; 0.5 preserves the original size. */
  readonly depth?: number | null;
  /** Manual placement may overlap other characters and reach the frame's edges. */
  readonly manual?: boolean;
}

/**
 * Automatic characters stand on the floor, spaced apart inside the frame. Manual characters
 * keep their exact anchors, including intentional overlap; depth adjusts perspective size.
 */
export function placeOnStage(people: readonly StagePerson[], W: number, H: number): Map<number, StageSlot> {
  const slots = people.map((p) => {
    const portrait = p.aspect >= FULL_BODY_MAX_ASPECT;
    const h = H * STAGE_HEIGHT * p.size * (1.5 - (p.depth ?? 0.5)) * (portrait ? 1.15 : 1);
    return {
      id: p.id, x: p.x, h, w: h * p.aspect, manual: p.manual,
      floorY: p.y ?? (portrait ? H : H * STAGE_FLOOR),
      headCentre: (portrait ? PORTRAIT : FULL_BODY).headCentre,
    };
  }).sort((a, b) => a.x - b.x);

  const clamp = () => {
    for (const s of slots) {
      if (s.manual) continue;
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
      if (a.manual || b.manual) continue;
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
