import { STAGE_FLOOR, coverFit, placeOnStage, titleFromFileName, wrapTitle } from './cartoon-layout';
import { StageCharacter, hitStage, stageOrder, stageSlots, toonPoint } from './cartoon-draw';

describe('cartoon layout', () => {
  it('covers a portrait frame with a landscape video, cropping the sides', () => {
    const fit = coverFit(1920, 1080, 720, 1280);
    expect(fit.scale).toBeCloseTo(1280 / 1080, 5);
    expect(fit.dy).toBeCloseTo(0, 5);
    expect(fit.dx).toBeLessThan(0);
  });

  it('wraps a title into lines and ends an overflow with an ellipsis', () => {
    expect(wrapTitle('Teacher vs Student 😂', 12, 2)).toEqual(['Teacher vs', 'Student 😂']);
    const lines = wrapTitle('one two three four five six seven eight', 10, 2);
    expect(lines.length).toBe(2);
    expect(lines[1].endsWith('…')).toBe(true);
  });
});

describe('cartoon title from file name', () => {
  it('turns a file name into a readable title', () => {
    expect(titleFromFileName('my_funny-clip (1).mp4')).toBe('my funny clip 😂');
    expect(titleFromFileName('.mp4')).toBe('');
  });
});

describe('stage', () => {
  const art = { closed: null, open: null };

  it('keeps manual positions on both axes, even when characters overlap', () => {
    const stage: StageCharacter[] = [
      { id: 1, art, size: 1, x: 0.3, y: 0.6 },
      { id: 2, art, size: 1, x: 0.3, y: 0.85 },
    ];
    for (const [w, h] of [[1280, 720], [720, 1280]]) {
      const slots = stageSlots(stage, w, h);
      expect(slots.get(1)!.x).toBeCloseTo(w * 0.3);
      expect(slots.get(2)!.x).toBeCloseTo(w * 0.3);
      expect(slots.get(1)!.floorY).toBeCloseTo(h * 0.6);
      expect(slots.get(2)!.floorY).toBeCloseTo(h * 0.85);
    }
  });

  it('makes farther characters smaller and picks the visible foreground one at an overlap', () => {
    const stage: StageCharacter[] = [
      { id: 1, art, size: 1, x: 0.5, y: 0.85, depth: 0 },
      { id: 2, art, size: 1, x: 0.5, y: 0.85, depth: 1 },
    ];
    const slots = stageSlots(stage, 1280, 720);
    expect(slots.get(1)!.h).toBeGreaterThan(slots.get(2)!.h);
    expect(stageOrder(stage, slots).map((c) => c.id)).toEqual([2, 1]);
    expect(hitStage(stage, slots, 640, 590)).toBe(1);
    expect(hitStage(stage, slots, 100, 100)).toBeNull();
    const moved = stage.map((c) => ({ ...c, depth: 0.5, y: c.id === 1 ? 0.65 : 0.85 }));
    expect(stageOrder(moved, stageSlots(moved, 1280, 720)).map((c) => c.id)).toEqual([1, 2]);
  });

  it('undoes the narrowed profile when positioning a hand', () => {
    const slot = { x: 300, floorY: 600, w: 360, h: 720, headCentre: 0.16 };
    const front = toonPoint(slot, 400, 400);
    const profile = toonPoint(slot, 345, 400, 90);
    expect(profile.x).toBeCloseTo(front.x);
    expect(profile.y).toBe(front.y);
  });

  it('stands everyone on the floor at steady sizes, apart and inside the frame', () => {
    // Two people almost on top of each other, one right at the edge.
    const slots = placeOnStage([
      { id: 1, x: 700, size: 1, aspect: 0.45 },
      { id: 2, x: 690, size: 1, aspect: 0.45 },
    ], 720, 1280);
    const a = slots.get(1)!;
    const b = slots.get(2)!;
    expect(a.floorY).toBeCloseTo(1280 * STAGE_FLOOR, 5);
    expect(a.h).toBe(b.h);
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(a.w * 0.6);
    for (const s of [a, b]) {
      expect(s.x - s.w / 2).toBeGreaterThanOrEqual(0);
      expect(s.x + s.w / 2).toBeLessThanOrEqual(720);
    }
    // Left-right order is kept: person 2 was further left.
    expect(b.x).toBeLessThan(a.x);
  });
});
