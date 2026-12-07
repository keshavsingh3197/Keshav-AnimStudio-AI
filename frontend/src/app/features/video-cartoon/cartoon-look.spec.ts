import { FaceObservation } from '../live-camera/face-tracker';
import { FramePixels, LOOK_WIDTH, lookDistance, lookOf, meanLook } from './cartoon-look';
import { FaceFrame, buildFaceTracks } from './cartoon-track';

const W = LOOK_WIDTH;
const H = 56;

const face = (cx: number): FaceObservation => ({
  cx, cy: 0.3, w: 0.12, h: 0.08, roll: 0, yaw: 0, pitch: 0, mouthOpen: 0,
  blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
});

/** A grey frame with each person's clothes (under the face) painted their colour. */
function pixels(people: { cx: number; colour: [number, number, number] }[]): FramePixels {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) data.set([128, 128, 128, 255], i * 4);
  for (const p of people) {
    const f = face(p.cx);
    for (let y = Math.floor((f.cy + f.h * 0.7) * H); y < Math.ceil((f.cy + f.h * 2.6) * H); y++) {
      for (let x = Math.floor((f.cx - f.w) * W); x < Math.ceil((f.cx + f.w) * W); x++) {
        if (x >= 0 && x < W && y >= 0 && y < H) data.set([...p.colour, 255], (y * W + x) * 4);
      }
    }
  }
  return { data, w: W, h: H };
}

const RED: [number, number, number] = [220, 30, 40];
const BLUE: [number, number, number] = [30, 60, 220];

describe('cartoon look', () => {
  it('reads the clothes colour under the face and tells two people apart', () => {
    const px = pixels([{ cx: 0.3, colour: RED }, { cx: 0.7, colour: BLUE }]);
    const a = lookOf(px, face(0.3))!;
    const b = lookOf(px, face(0.7))!;
    expect(a[0]).toBeGreaterThan(0.75);
    expect(lookDistance(a, b)).toBeGreaterThan(0.3);
    expect(lookDistance(a, lookOf(px, face(0.3)))).toBe(0);
    expect(lookDistance(a, null)).toBeNaN();
    expect(meanLook([a, null, a])![0]).toBeCloseTo(a[0], 6);
  });

  it('keeps two people apart when one steps into the spot the other left', () => {
    const frames: FaceFrame[] = [];
    const add = (from: number, to: number, colour: [number, number, number], cx: number) => {
      for (let t = from; t < to; t += 1 / 30) frames.push({ t, faces: [face(cx)], pixels: pixels([{ cx, colour }]) });
    };
    add(0, 2, RED, 0.3);       // the red person,
    add(2.3, 4, BLUE, 0.32);   // the blue one steps into the same place,
    add(4.3, 6, RED, 0.3);     // and the red one comes back.
    const tracks = buildFaceTracks(frames);
    expect(tracks.length).toBe(2);
    const red = tracks.find((t) => t.firstT < 0.1)!;
    expect(red.lastT).toBeGreaterThan(5.9);
    expect(red.samples.some((s) => s.t > 2.2 && s.t < 4.1)).toBe(false);
  });

  it('splits a track the frame matcher handed from one person to another', () => {
    const frames: FaceFrame[] = [];
    for (let t = 0; t < 4; t += 1 / 30) {
      frames.push({ t, faces: [face(0.4)], pixels: pixels([{ cx: 0.4, colour: t < 2 ? RED : BLUE }]) });
    }
    const tracks = buildFaceTracks(frames);
    expect(tracks.length).toBe(2);
    expect(tracks[0].lastT).toBeLessThan(2.05);
  });
});
