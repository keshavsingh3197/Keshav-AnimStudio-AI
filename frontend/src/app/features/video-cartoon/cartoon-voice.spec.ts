import { POSE } from '../live-camera/motion';
import { Joints } from '../motion-copy/sprite-rig';
import { assignVoice, faceFromBody, loudness, mouthFromLoudness } from './cartoon-voice';

describe('cartoon voice', () => {
  it('measures loudness per window', () => {
    const samples = new Float32Array(300);
    for (let i = 100; i < 200; i++) samples[i] = i % 2 ? 0.5 : -0.5;
    const rms = loudness(samples, 3000, 1 / 30);
    expect(rms.length).toBe(3);
    expect(rms[0]).toBe(0);
    expect(rms[1]).toBeCloseTo(0.5, 5);
  });

  it('opens the mouth on loud syllables, closes it in pauses, and stays shut for silence', () => {
    const rms = [0.01, 0.01, 0.5, 0.45, 0.02, 0.6, 0.01, 0.01, 0.01, 0.01];
    expect(mouthFromLoudness(rms)).toEqual([false, false, true, true, false, true, false, false, false, false]);
    expect(mouthFromLoudness([0, 0, 0]).every((m) => !m)).toBe(true);
  });

  it('gives the voice to the person gesturing, and keeps it there through small moves', () => {
    const body = (wristX: number): Joints => ({
      lS: { x: 0, y: 0 }, rS: { x: 1, y: 0 }, lH: { x: 0, y: 2 }, rH: { x: 1, y: 2 },
      lW: { x: wristX, y: 1 }, rW: { x: 1, y: 1 }, head: { x: 0.5, y: -0.5 },
    });
    const n = 60;
    const t = (i: number) => i / 30;
    // Person 1 waves an arm the whole time; person 2 barely moves.
    const waver = { id: 1, samples: Array.from({ length: n }, (_, i) => ({ t: t(i), body: body(i % 2 ? 0.6 : -0.6) })) };
    const still = { id: 2, samples: Array.from({ length: n }, (_, i) => ({ t: t(i), body: body(i % 2 ? 0.01 : 0) })) };
    const mouth = Array.from({ length: n }, (_, i) => i % 4 < 2);
    const voice = assignVoice([waver, still], mouth, 1 / 30);
    expect(voice.get(1)!.filter(Boolean).length).toBeGreaterThan(25);
    expect(voice.get(2)!.every((v) => !v)).toBe(true);
    // Never talking while the sound is quiet.
    expect(voice.get(1)!.every((v, i) => !v || mouth[i])).toBe(true);
  });

  it('makes a stand-in face from a side-on body, sized by the torso', () => {
    const points = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
    points[POSE.nose] = { x: 0.4, y: 0.3, v: 0.9 };
    points[POSE.leftShoulder] = { x: 0.41, y: 0.4, v: 0.9 };
    points[POSE.leftHip] = { x: 0.41, y: 0.65, v: 0.9 };
    const face = faceFromBody(points, 1)!;
    expect(face.cx).toBe(0.4);
    expect(face.w).toBeCloseTo(0.25 * 0.38, 5);
    points[POSE.nose] = { x: 0.4, y: 0.3, v: 0.1 };
    expect(faceFromBody(points, 1)).toBeNull();
  });
});
