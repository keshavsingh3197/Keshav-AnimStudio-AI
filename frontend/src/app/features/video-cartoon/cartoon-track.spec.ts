import { FaceObservation } from '../live-camera/face-tracker';
import { FaceFrame, FaceSample, buildFaceTracks, busiestMoment, poseAt, talkingStates } from './cartoon-track';

const face = (cx: number, mouthOpen = 0, w = 0.2): FaceObservation => ({
  cx, cy: 0.4, w, h: w * 1.2, roll: 0, yaw: 0, pitch: 0, mouthOpen,
  blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
});

/** `seconds` of 30 fps frames from `start`, each with the faces `at(t)` returns. */
function frames(start: number, seconds: number, at: (t: number) => FaceObservation[]): FaceFrame[] {
  return Array.from({ length: Math.round(seconds * 30) }, (_, i) => {
    const t = start + i / 30;
    return { t, faces: at(t) };
  });
}

describe('cartoon tracks', () => {
  it('keeps two people apart and measures their screen time', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 2, () => [face(0.25), face(0.75)]),
      ...frames(2, 2, () => [face(0.25)]),
    ]);
    expect(tracks.length).toBe(2);
    const left = tracks.find((t) => t.meanX < 0.5)!;
    const right = tracks.find((t) => t.meanX > 0.5)!;
    expect(left.screenTime).toBeGreaterThan(3.8);
    expect(right.screenTime).toBeGreaterThan(1.8);
    expect(right.screenTime).toBeLessThan(2.2);
  });

  it('rejoins a person whose face was lost for a moment', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 1, () => [face(0.5)]),
      ...frames(1, 0.8, () => []),
      ...frames(1.8, 1, () => [face(0.52)]),
    ]);
    expect(tracks.length).toBe(1);
    expect(tracks[0].firstT).toBe(0);
    expect(tracks[0].lastT).toBeGreaterThan(2.7);
  });

  it('rejoins a person who was out of view for a few seconds and came back in the same place', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 2, () => [face(0.3), face(0.7)]),
      ...frames(2, 3, () => [face(0.7)]),
      ...frames(5, 2, () => [face(0.34), face(0.7)]),
    ]);
    expect(tracks.length).toBe(2);
    const left = tracks.find((t) => t.meanX < 0.5)!;
    expect(left.firstT).toBe(0);
    expect(left.lastT).toBeGreaterThan(6.9);
  });

  it('does not rejoin someone else who appears somewhere else after a cut', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 1.5, () => [face(0.2)]),
      ...frames(1.5, 1.5, () => [face(0.8)]),
    ]);
    expect(tracks.length).toBe(2);
  });

  it('drops a face seen only for a blink', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 3, (t) => (t > 1 && t < 1.1 ? [face(0.3), face(0.8)] : [face(0.3)])),
    ]);
    expect(tracks.length).toBe(1);
  });

  it('opens the mouth only clearly above the person\'s resting mouth, without flicker', () => {
    const s = (mouthOpen: number): FaceSample => ({ t: 0, cx: 0, cy: 0, w: 0, h: 0, roll: 0, mouthOpen, blink: 0, body: null, seenFace: true });
    // Resting a little open (0.1); talking at 0.3; a dip to 0.2 mid-word keeps the mouth open.
    const states = talkingStates([0.1, 0.1, 0.1, 0.1, 0.3, 0.2, 0.3, 0.1, 0.1, 0.1].map(s));
    expect(states).toEqual([false, false, false, false, true, true, true, false, false, false]);
  });

  it('places a face between samples and hides a person who is away', () => {
    const [track] = buildFaceTracks([
      ...frames(0, 1, (t) => [face(0.3 + t * 0.2)]),
      ...frames(1, 1, () => []),
      ...frames(2, 1, () => [face(0.5)]),
    ], { rejoinSec: 1.5 });
    expect(poseAt(track, 0.5)!.cx).toBeCloseTo(0.4, 1);
    expect(poseAt(track, 1.5)).toBeNull();
    expect(poseAt(track, 2.5)!.cx).toBeCloseTo(0.5, 2);
    expect(poseAt(track, 5)).toBeNull();
  });
});

describe('sparse samples', () => {
  it('keeps a person on screen between samples taken twice a second', () => {
    // A slow computer or a hidden tab: about two samples a second.
    const sparse: FaceFrame[] = Array.from({ length: 10 }, (_, i) => ({ t: i * 0.55, faces: [face(0.4)] }));
    const [track] = buildFaceTracks(sparse, { holdSec: 1 });
    expect(track).toBeDefined();
    expect(poseAt(track, 2.47)).not.toBeNull();
  });
});

describe('busiest moment', () => {
  it('finds the first time the most people are on screen together', () => {
    const tracks = buildFaceTracks([
      ...frames(0, 2, () => [face(0.25)]),
      ...frames(2, 2, () => [face(0.25), face(0.75)]),
    ]);
    const t = busiestMoment(tracks, 4);
    expect(t).toBeGreaterThanOrEqual(2);
    expect(t).toBeLessThan(2.5);
  });
});
