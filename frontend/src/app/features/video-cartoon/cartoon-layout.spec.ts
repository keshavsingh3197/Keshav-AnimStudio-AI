import { characterRect, coverFit, titleFromFileName, wrapTitle } from './cartoon-layout';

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
    const tiny = characterRect({ cx: 0.5, cy: 0.5, w: 0.01, h: 0.01, roll: 0, talking: false }, fit, 720, 1280, 1280, 0.5);
    const huge = characterRect({ cx: 0.5, cy: 0.5, w: 0.9, h: 0.9, roll: 0, talking: false }, fit, 720, 1280, 1280, 0.5);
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
