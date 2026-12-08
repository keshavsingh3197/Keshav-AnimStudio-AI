import { loudness, mouthFromLoudness } from './cartoon-voice';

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
});
