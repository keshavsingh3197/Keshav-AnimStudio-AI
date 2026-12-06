import { FaceObservation } from '../live-camera/face-tracker';
import { cutawayAt, findCutaways } from './cartoon-cutaway';
import { FaceFrame } from './cartoon-track';

const face = (cx: number): FaceObservation => ({
  cx, cy: 0.4, w: 0.2, h: 0.24, roll: 0, yaw: 0, pitch: 0, mouthOpen: 0,
  blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
});

function frames(start: number, seconds: number, at: () => FaceObservation[], fps = 30): FaceFrame[] {
  return Array.from({ length: Math.round(seconds * fps) }, (_, i) => ({ t: start + i / fps, faces: at() }));
}

describe('cut-aways', () => {
  it('finds the moments nobody is on screen (a meme cut in the middle)', () => {
    const cuts = findCutaways([
      ...frames(0, 3, () => [face(0.3), face(0.7)]),
      ...frames(3, 2, () => []),
      ...frames(5, 3, () => [face(0.3), face(0.7)]),
    ], 8);
    expect(cuts).toEqual([{ start: 3, end: 5 }]);
    expect(cutawayAt(cuts, 4)).toBe(cuts[0]);
    expect(cutawayAt(cuts, 6)).toBeNull();
  });

  it('ignores a face missed for a few frames, and runs an empty ending to the end', () => {
    const cuts = findCutaways([
      ...frames(0, 2, () => [face(0.5)]),
      ...frames(2, 0.3, () => []),
      ...frames(2.3, 2, () => [face(0.5)]),
      ...frames(4.3, 1.5, () => []),
    ], 6);
    expect(cuts.length).toBe(1);
    expect(cuts[0].start).toBeCloseTo(4.3, 2);
    expect(cuts[0].end).toBe(6);
  });

  it('does not take a stretch the analysis skipped for a cut-away', () => {
    // Sampled once a second (a throttled tab): people in every sample, so no cut-aways.
    expect(findCutaways(frames(0, 8, () => [face(0.5)], 1), 8)).toEqual([]);
  });

  it('counts a body without a face as someone on screen', () => {
    const body = { points: [] };
    const cuts = findCutaways(frames(0, 3, () => []).map((f) => ({ ...f, bodies: [body] })), 3);
    expect(cuts).toEqual([]);
  });
});
