import { SHOT_EASE_SEC, cameraAt, clampView, shotList } from './cartoon-camera';
import { backgroundBlurPx, shadowScale } from './cartoon-depth';
import { StageSlot } from './cartoon-layout';
import { ScriptLine, Timeline } from './cartoon-script';

const line = (id: string, speaker: number, to: number | null, emotion = 'neutral'): ScriptLine =>
  ({ id, speaker, to, text: id, emotion, gesture: 'explain', start: 0, end: 0 });

const W = 1080;
const H = 1920;
const slot = (x: number): StageSlot => ({ x, floorY: H * 0.9, h: H * 0.46, w: 400, headCentre: 0.16 });
const slots = new Map<number, StageSlot>([[1, slot(270)], [2, slot(540)], [3, slot(810)]]);

/** 1 talks to 3 (2-4 s), 3 shouts back (4.2-5 s), a pause, then 2 tells a long story (8-13 s). */
const timeline: Timeline = {
  duration: 15,
  lines: [
    { line: line('a', 1, 3), start: 2, end: 4 },
    { line: line('b', 3, 1, 'angry'), start: 4.2, end: 5 },
    { line: line('c', 2, null), start: 8, end: 13 },
  ],
  breaks: [],
};

describe('the cartoon camera', () => {
  it('opens wide, gives every line a shot, goes wide in a pause and at the end', () => {
    const shots = shotList(timeline, slots, W, H);
    expect(shots[0].kind).toBe('wide');
    expect(shots[0].start).toBe(0);
    expect(shots.map((s) => s.kind)).toEqual(['wide', 'medium', 'punch-in', 'wide', 'push-in', 'wide']);
    for (let i = 1; i < shots.length; i++) expect(shots[i].start).toBeCloseTo(shots[i - 1].end, 6);
    expect(shots[shots.length - 1].end).toBe(15);
  });

  it('holds the opening wide a moment even when the first line starts at once', () => {
    const quick: Timeline = { duration: 4, lines: [{ line: line('a', 1, 2), start: 0, end: 3 }], breaks: [] };
    const shots = shotList(quick, slots, W, H);
    expect(shots[0]).toEqual(expect.objectContaining({ kind: 'wide', start: 0 }));
    expect(shots[0].end).toBeGreaterThan(0);
  });

  it('frames the speaker on a medium and pushes in over a long line', () => {
    const medium = cameraAt(timeline, slots, 3.5, W, H, { handheld: false });
    expect(medium.zoom).toBeGreaterThan(1.2);
    expect(medium.cx).toBeLessThan(W / 2); // speaker 1 stands on the left
    const early = cameraAt(timeline, slots, 8 + SHOT_EASE_SEC, W, H, { handheld: false });
    const late = cameraAt(timeline, slots, 12.9, W, H, { handheld: false });
    expect(late.shot).toBe('push-in');
    expect(late.zoom).toBeGreaterThan(early.zoom);
  });

  it('cuts to a punch-in on a shout, with a jolt that settles', () => {
    const at = cameraAt(timeline, slots, 4.2 + 0.05, W, H, { handheld: false });
    expect(at.shot).toBe('punch-in');
    expect(at.zoom).toBeCloseTo(1.6, 5);
    expect(at.roll).not.toBe(0);
    expect(cameraAt(timeline, slots, 4.9, W, H, { handheld: false }).roll).toBe(0);
  });

  it('eases from one shot to the next instead of jumping', () => {
    const before = cameraAt(timeline, slots, 7.99, W, H, { handheld: false });
    const into = cameraAt(timeline, slots, 8 + SHOT_EASE_SEC / 2, W, H, { handheld: false });
    const settled = cameraAt(timeline, slots, 8 + SHOT_EASE_SEC, W, H, { handheld: false });
    expect(before.zoom).toBe(1);
    expect(into.zoom).toBeGreaterThan(1);
    expect(into.zoom).toBeLessThan(settled.zoom);
  });

  it('never shows past the frame edge, handheld or not', () => {
    for (let t = 0; t < 15; t += 0.1) {
      const c = cameraAt(timeline, slots, t, W, H);
      expect(c.zoom).toBeGreaterThanOrEqual(1);
      expect(c.cx - W / (2 * c.zoom)).toBeGreaterThanOrEqual(-1e-6);
      expect(c.cx + W / (2 * c.zoom)).toBeLessThanOrEqual(W + 1e-6);
      expect(c.cy - H / (2 * c.zoom)).toBeGreaterThanOrEqual(-1e-6);
      expect(c.cy + H / (2 * c.zoom)).toBeLessThanOrEqual(H + 1e-6);
    }
  });

  it('is the same camera for the same script', () => {
    expect(cameraAt(timeline, slots, 9.3, W, H)).toEqual(cameraAt(timeline, slots, 9.3, W, H));
  });

  it('stays wide when the speaker is not on stage', () => {
    const offstage: Timeline = { duration: 6, lines: [{ line: line('a', 9, null), start: 2, end: 4 }], breaks: [] };
    expect(shotList(offstage, slots, W, H).every((s) => s.kind === 'wide')).toBe(true);
  });

  it('clamps a view that would look past the edge', () => {
    expect(clampView({ zoom: 2, cx: 0, cy: H }, W, H)).toEqual({ zoom: 2, cx: W / 4, cy: H * 0.75 });
    expect(clampView({ zoom: 0.5, cx: 10, cy: 10 }, W, H).zoom).toBe(1);
  });
});

describe('the 3D look', () => {
  it('keeps the background sharp in the wide shot and softens it as the camera moves in', () => {
    const at = (zoom: number) => backgroundBlurPx({ zoom, cx: 0, cy: 0, roll: 0, shot: 'medium' }, 1080);
    expect(at(1)).toBe(0);
    expect(at(1.4)).toBeGreaterThan(at(1.2));
    expect(at(3)).toBeLessThanOrEqual(4);
  });

  it('shrinks a character\'s floor shadow as they jump, never to nothing', () => {
    expect(shadowScale(0)).toBe(1);
    expect(shadowScale(0.1)).toBeLessThan(1);
    expect(shadowScale(5)).toBe(0.45);
  });
});

describe('the push over a still', () => {
  it('starts wide, ends closer, and stays inside the frame', async () => {
    const { kenBurns } = await import('./cartoon-camera');
    expect(kenBurns(0, 10, W, H, 0).zoom).toBe(1);
    const end = kenBurns(10, 10, W, H, 1);
    expect(end.zoom).toBeCloseTo(1.12, 6);
    expect(end.cx - W / (2 * end.zoom)).toBeGreaterThanOrEqual(0);
  });
});

describe('the 360° turn', () => {
  it('turns a full circle over a long scene and only part way over a short one', async () => {
    const { TURN_MIN_SEC, turnAround } = await import('./cartoon-camera');
    expect(turnAround(0, 30)).toBe(0);
    expect(turnAround(30, 30)).toBeCloseTo(1, 6);
    expect(turnAround(8, 8)).toBeCloseTo(8 / TURN_MIN_SEC, 6);
  });

  it('covers the frame with no gap at any point of the turn', async () => {
    const { panoramaTiles } = await import('./cartoon-camera');
    for (const [pw, ph] of [[2000, 1000], [800, 600]]) {
      for (const turn of [0, 0.25, 0.5, 0.9, 1]) {
        const tiles = panoramaTiles(turn, pw, ph, W, H);
        expect(tiles[0].x).toBeLessThanOrEqual(0);
        tiles.slice(1).forEach((t, i) => expect(t.x).toBeCloseTo(tiles[i].x + tiles[i].w, 6));
        const last = tiles[tiles.length - 1];
        expect(last.x + last.w).toBeGreaterThanOrEqual(W);
      }
    }
  });

  it('wraps a panorama onto itself, and mirrors every other copy of an ordinary picture so no seam shows', async () => {
    const { panoramaTiles } = await import('./cartoon-camera');
    expect(panoramaTiles(0.3, 2000, 1000, W, H).some((t) => t.mirrored)).toBe(false);
    expect(panoramaTiles(1, 2000, 1000, W, H)).toEqual(panoramaTiles(0, 2000, 1000, W, H));
    const ordinary = panoramaTiles(0.3, 800, 600, W, H);
    ordinary.slice(1).forEach((t, i) => expect(t.mirrored).not.toBe(ordinary[i].mirrored));
  });
});
