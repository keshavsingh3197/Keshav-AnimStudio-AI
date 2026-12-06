import { FaceObservation } from '../live-camera/face-tracker';
import { secondsLeft, seenBoxes, timeLeftText } from './cartoon-live';

const face = (cx: number, cy = 0.3): FaceObservation => ({
  cx, cy, w: 0.1, h: 0.12, roll: 0, yaw: 0, pitch: 0, mouthOpen: 0,
  blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
});

const body = (cx: number) => ({
  points: [
    { x: cx, y: 0.3, v: 0.9 }, { x: cx - 0.08, y: 0.45, v: 0.9 }, { x: cx + 0.08, y: 0.45, v: 0.9 },
    { x: cx - 0.06, y: 0.75, v: 0.9 }, { x: cx + 0.06, y: 0.75, v: 0.9 }, { x: cx, y: 0.95, v: 0.1 },
  ],
});

describe('live analysis view', () => {
  it('estimates the time left from the pace so far', () => {
    expect(secondsLeft(30_000, 0.25)).toBe(90);
    expect(secondsLeft(30_000, 0.01)).toBeNull();
    expect(secondsLeft(30_000, 1)).toBeNull();
  });

  it('says the time left in words', () => {
    expect(timeLeftText(null)).toContain('working out');
    expect(timeLeftText(3)).toBe('almost done');
    expect(timeLeftText(37)).toBe('about 40 s left');
    expect(timeLeftText(80)).toBe('about 1 min 20 s left');
    expect(timeLeftText(120)).toBe('about 2 min left');
  });

  it('boxes faces, and bodies only when no face is inside them, left to right', () => {
    const boxes = seenBoxes([face(0.7)], [body(0.7), body(0.25)]);
    expect(boxes.length).toBe(2);
    expect(boxes[0].face).toBe(false);
    expect(boxes[0].x).toBeLessThan(0.3);
    expect(boxes[1].face).toBe(true);
    // The unsure ankle (v 0.1) is left out of the body box.
    expect(boxes[0].y + boxes[0].h).toBeCloseTo(0.75, 2);
  });
});
