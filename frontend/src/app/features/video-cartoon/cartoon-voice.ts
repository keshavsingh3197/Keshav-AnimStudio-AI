/**
 * The sound's loudness, and a mouth that opens with it: the speaker's mouth flaps with the words of
 * the cartoon's own sound (new voices or the video's) and rests in the pauses.
 *
 * Pure. Tested in cartoon-voice.spec.ts.
 */
/** Loudness (root mean square) of each `hop`-second window of mono samples. */
export function loudness(samples: Float32Array, sampleRate: number, hop = 1 / 30): Float32Array {
  const size = Math.max(1, Math.round(sampleRate * hop));
  const out = new Float32Array(Math.ceil(samples.length / size));
  for (let w = 0; w < out.length; w++) {
    let sum = 0;
    const end = Math.min(samples.length, (w + 1) * size);
    for (let i = w * size; i < end; i++) sum += samples[i] * samples[i];
    out[w] = Math.sqrt(sum / Math.max(1, end - w * size));
  }
  return out;
}

/**
 * Mouth open per loudness window: opens on a syllable well above the quiet floor and closes again
 * a little lower, so it flaps with the words and rests in the pauses. All closed for silence.
 */
export function mouthFromLoudness(rms: ArrayLike<number>): boolean[] {
  const sorted = Array.from(rms).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const floor = sorted[Math.floor(sorted.length * 0.2)];
  const peak = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.97))];
  const range = peak - floor;
  if (range < 1e-4) return Array.from(rms, () => false);
  const open = floor + range * 0.3;
  const close = floor + range * 0.2;
  let on = false;
  return Array.from(rms, (v) => {
    on = on ? v > close : v >= open;
    return on;
  });
}
