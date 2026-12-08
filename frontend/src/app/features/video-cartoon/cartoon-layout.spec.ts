import { STAGE_FLOOR, coverFit, placeOnStage, titleFromFileName, wrapTitle } from './cartoon-layout';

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
