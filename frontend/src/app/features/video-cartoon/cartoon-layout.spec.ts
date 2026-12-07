import { STAGE_FLOOR, characterRect, coverFit, placeOnStage, stageSizes, titleFromFileName, wrapTitle } from './cartoon-layout';
import { FaceSample, FaceTrack, STAGE_HOLD_SEC, poseAt } from './cartoon-track';

describe('cartoon layout', () => {
  it('covers a portrait frame with a landscape video, cropping the sides', () => {
    const fit = coverFit(1920, 1080, 720, 1280);
    expect(fit.scale).toBeCloseTo(1280 / 1080, 5);
    expect(fit.dy).toBeCloseTo(0, 5);
    expect(fit.dx).toBeLessThan(0);
  });

  it('puts the character\'s head on the person\'s face', () => {
    const fit = coverFit(720, 1280, 720, 1280);
    const pose = { cx: 0.5, cy: 0.3, w: 0.15, h: 0.08, roll: 0, talking: false };
    const r = characterRect(pose, fit, 720, 1280, 1280, 0.5);
    expect(r.x + r.w / 2).toBeCloseTo(360, 5);
    expect(r.y + r.h * r.headCentre).toBeCloseTo(0.3 * 1280, 5);
    expect(r.w).toBeCloseTo(r.h * 0.5, 5);
  });

  it('frames a squarer portrait picture higher than a full-body one', () => {
    const fit = coverFit(720, 1280, 720, 1280);
    const pose = { cx: 0.5, cy: 0.3, w: 0.15, h: 0.08, roll: 0, talking: false };
    const body = characterRect(pose, fit, 720, 1280, 1280, 9 / 16);
    const bust = characterRect(pose, fit, 720, 1280, 1280, 1);
    expect(bust.headCentre).toBeGreaterThan(body.headCentre);
    expect(bust.y + bust.h * bust.headCentre).toBeCloseTo(0.3 * 1280, 5);
  });

  it('keeps characters a readable size whether the face is tiny or fills the frame', () => {
    const fit = coverFit(720, 1280, 720, 1280);
    const tiny = characterRect({ cx: 0.5, cy: 0.5, h: 0.01 }, fit, 720, 1280, 1280, 0.5);
    const huge = characterRect({ cx: 0.5, cy: 0.5, h: 0.9 }, fit, 720, 1280, 1280, 0.5);
    expect(tiny.h).toBeCloseTo(1280 * 0.28, 5);
    expect(huge.h).toBeCloseTo(1280 * 0.8, 5);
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
    const sizes = stageSizes(new Map([[1, 0.1], [2, 0.081], [3, 0.0001]]));
    expect(sizes.get(1)).toBe(1);
    expect(sizes.get(2)).toBeCloseTo(0.9, 5);
    expect(sizes.get(3)).toBeCloseTo(0.84, 5);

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

  it('keeps a person on stage through a gap where the video lost them', () => {
    const sample = (t: number): FaceSample => ({ t, cx: 0.4, cy: 0.3, w: 0.1, h: 0.1, roll: 0, mouthOpen: 0.5, blink: 0, body: null, seenFace: true });
    const samples = [sample(0), sample(0.1), sample(5), sample(5.1)];
    const track: FaceTrack = {
      id: 1, samples, talking: samples.map(() => true), shut: samples.map(() => false),
      firstT: 0, lastT: 5.1, screenTime: 0.4, meanX: 0.4, faceShare: 1,
    };
    expect(poseAt(track, 2.5)).toBeNull();
    const held = poseAt(track, 2.5, STAGE_HOLD_SEC)!;
    expect(held.cx).toBe(0.4);
    expect(held.talking).toBe(false);
    expect(poseAt(track, 20, STAGE_HOLD_SEC)).toBeNull();
  });
});
