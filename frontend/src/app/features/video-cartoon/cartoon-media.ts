/**
 * Small media helpers for Video → Cartoon: seeking a clip, mixing and cutting sound, and how long a
 * render has left.
 */

/** A tab hidden this long pauses a render (a hidden tab draws no frames). */
export const HIDDEN_PAUSE_MS = 1200;

export function seekTo(video: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(video.currentTime - t) < 0.001 && !video.seeking) {
      resolve();
      return;
    }
    video.addEventListener('seeked', () => resolve(), { once: true });
    video.currentTime = t;
  });
}

/** The sound as one channel (the channels averaged). */
export function mono(buffer: Pick<AudioBuffer, 'numberOfChannels' | 'length' | 'getChannelData'>): Float32Array {
  if (buffer.numberOfChannels === 1) return buffer.getChannelData(0);
  const out = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += data[i] / buffer.numberOfChannels;
  }
  return out;
}

/** A little sound kept on each side of a cut, so a word's soft start and end aren't clipped. */
export const CUT_PAD_SEC = 0.04;

/** The samples from `start` to `end` seconds (with CUT_PAD_SEC either side, within the sound). */
export function sliceSeconds(samples: Float32Array, rate: number, start: number, end: number): Float32Array {
  const a = Math.max(0, Math.floor((start - CUT_PAD_SEC) * rate));
  const b = Math.min(samples.length, Math.ceil((end + CUT_PAD_SEC) * rate));
  return samples.slice(a, Math.max(a, b));
}

/** "about 1 min 20 s left", "about 40 s left", "almost done". */
export function timeLeftText(seconds: number | null): string {
  if (seconds === null) return 'working out the time left…';
  if (seconds < 5) return 'almost done';
  if (seconds < 60) return `about ${Math.ceil(seconds / 5) * 5} s left`;
  const min = Math.floor(seconds / 60);
  const sec = Math.round((seconds % 60) / 10) * 10;
  return sec ? `about ${min} min ${sec} s left` : `about ${min} min left`;
}
