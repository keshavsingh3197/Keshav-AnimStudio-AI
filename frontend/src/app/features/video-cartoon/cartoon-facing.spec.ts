import { FacingPerson, facingFor, lastTalkBefore, viewFor } from './cartoon-facing';
import { FaceTrack } from './cartoon-track';

/** A track sampled every 0.5 s from 0 to 10 s, talking where `talks(t)` says. */
function track(id: number, talks: (t: number) => boolean): FaceTrack {
  const samples = Array.from({ length: 21 }, (_, i) => ({
    t: i * 0.5, cx: 0.5, cy: 0.3, w: 0.1, h: 0.1, roll: 0, mouthOpen: 0, blink: 0, body: null, seenFace: true,
  }));
  return {
    id, samples, talking: samples.map((s) => talks(s.t)), shut: samples.map(() => false),
    firstT: 0, lastT: 10, screenTime: 10, meanX: 0.5, faceShare: 1,
  };
}

const person = (id: number, x: number, talking = false, lastTalk: number | null = null): FacingPerson => ({ id, x, talking, lastTalk });

describe('who looks at whom', () => {
  it('finds when someone last talked, within the memory', () => {
    const a = track(1, (t) => t >= 2 && t <= 3);
    expect(lastTalkBefore(a, 1)).toBeNull();
    expect(lastTalkBefore(a, 2.5)).toBe(2.5);
    expect(lastTalkBefore(a, 6)).toBe(3);
    expect(lastTalkBefore(a, 9, 4)).toBeNull();
  });

  it('looks at the camera when alone', () => {
    expect(facingFor(person(1, 300), [person(1, 300)])).toBe('front');
  });

  it('turns a listener to whoever is talking', () => {
    const me = person(1, 500);
    expect(facingFor(me, [me, person(2, 200, true), person(3, 800)])).toBe('left');
    expect(facingFor(me, [me, person(2, 200), person(3, 800, true)])).toBe('right');
  });

  it('keeps a listener on the last speaker through a pause', () => {
    const me = person(1, 500);
    expect(facingFor(me, [me, person(2, 200, false, 3), person(3, 800, false, 5)])).toBe('right');
  });

  it('turns a speaker to the person they answer, else the nearest', () => {
    const me = person(1, 500, true, 6);
    expect(facingFor(me, [me, person(2, 200, false, 4), person(3, 700)])).toBe('left');
    expect(facingFor(me, [me, person(2, 200), person(3, 700)])).toBe('right');
  });

  it('draws a missing three-quarter view as the other one mirrored', () => {
    const has = new Set(['front', 'left'] as const);
    expect(viewFor('left', has)).toEqual({ view: 'left', mirrored: false });
    expect(viewFor('right', has)).toEqual({ view: 'left', mirrored: true });
    expect(viewFor('right', new Set(['front'] as const))).toEqual({ view: 'front', mirrored: false });
    expect(viewFor('front', has)).toEqual({ view: 'front', mirrored: false });
  });
});
