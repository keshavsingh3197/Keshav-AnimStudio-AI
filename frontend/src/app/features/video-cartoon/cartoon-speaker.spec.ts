import { mouthUnreadable, oneSpeakerAtATime } from './cartoon-speaker';
import { turnWarp } from './cartoon-puppet-draw';
import { FaceTrack } from './cartoon-track';

/** A track sampled every 0.1 s from 0 to 4 s: talking and mouth from `at(t)`. */
function track(id: number, at: (t: number) => { talking: boolean; mouth: number; seen?: boolean }): FaceTrack {
  const times = Array.from({ length: 41 }, (_, i) => Math.round(i) / 10);
  const samples = times.map((t) => ({
    t, cx: 0.5, cy: 0.3, w: 0.1, h: 0.1, roll: 0, mouthOpen: at(t).mouth, blink: 0, body: null, seenFace: at(t).seen ?? true,
  }));
  return {
    id, samples, talking: times.map((t) => at(t).talking), shut: times.map(() => false),
    firstT: 0, lastT: 4, screenTime: 4, meanX: 0.5, faceShare: 1,
  };
}

const talkingAt = (tr: FaceTrack, t: number) => tr.talking[Math.round(t * 10)];

describe('one speaker at a time', () => {
  it('leaves people who take turns alone', () => {
    const a = track(1, (t) => ({ talking: t < 2, mouth: t < 2 ? 0.5 : 0 }));
    const b = track(2, (t) => ({ talking: t >= 2.2, mouth: t >= 2.2 ? 0.5 : 0 }));
    const [a2, b2] = oneSpeakerAtATime([a, b]);
    expect(a2.talking).toEqual(a.talking);
    expect(b2.talking).toEqual(b.talking);
  });

  it('keeps the mouth that is seen open over one that only follows the sound', () => {
    const a = track(1, (t) => ({ talking: t >= 1 && t < 3, mouth: t >= 1 && t < 3 ? 0.6 : 0 }));
    // Follows the loudness: "talks" whenever anyone does.
    const b = track(2, (t) => ({ talking: t >= 1 && t < 3, mouth: 0, seen: false }));
    const [a2, b2] = oneSpeakerAtATime([a, b]);
    expect(talkingAt(a2, 2)).toBe(true);
    expect(b2.talking.some(Boolean)).toBe(false);
  });

  it('never has two people talking at the same moment', () => {
    const a = track(1, (t) => ({ talking: t >= 0.5 && t < 3, mouth: 0.3 + 0.2 * Math.sin(t * 9) }));
    const b = track(2, (t) => ({ talking: t >= 1 && t < 3.5, mouth: 0.3 + 0.2 * Math.cos(t * 7) }));
    const [a2, b2] = oneSpeakerAtATime([a, b]);
    for (let i = 0; i < a2.talking.length; i++) expect(a2.talking[i] && b2.talking[i]).toBe(false);
    expect(talkingAt(a2, 0.7)).toBe(true);
    expect(talkingAt(b2, 3.2)).toBe(true);
  });

  it('treats a mouth stuck wide open as unreadable, so it cannot out-talk the sound', () => {
    const stuck = track(1, () => ({ talking: true, mouth: 1 }));
    expect(mouthUnreadable(stuck)).toBe(true);
    expect(mouthUnreadable(track(2, (t) => ({ talking: t < 2, mouth: t < 2 ? 0.5 : 0.05 })))).toBe(false);
  });

  it('lets the speaker pause between words without the sound-follower jumping in', () => {
    const words = (t: number) => t >= 1 && t < 3 && !(t >= 1.9 && t < 2.1);
    const a = track(1, (t) => ({ talking: words(t), mouth: words(t) ? 0.6 : 0 }));
    const b = track(2, (t) => ({ talking: t >= 1 && t < 3, mouth: 0, seen: false }));
    const [, b2] = oneSpeakerAtATime([a, b]);
    expect(talkingAt(b2, 2)).toBe(false);
  });
});

describe('turning a front picture', () => {
  it('slides the middle, keeps the edges and never folds', () => {
    expect(turnWarp(100, 100, 50, 0.3)).toBeCloseTo(115);
    expect(turnWarp(50, 100, 50, 0.3)).toBe(50);
    expect(turnWarp(150, 100, 50, 0.3)).toBe(150);
    expect(turnWarp(100, 100, 50, -0.3)).toBeCloseTo(85);
    let last = -Infinity;
    for (let x = 40; x <= 160; x += 1) {
      const y = turnWarp(x, 100, 50, 0.32);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });
});
