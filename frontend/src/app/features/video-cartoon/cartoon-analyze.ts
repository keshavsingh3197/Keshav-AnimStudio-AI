/**
 * Plays the uploaded video once (muted, slowed down as far as the models need so no frame is
 * skipped) and records the faces and bodies of every frame against its media time.
 */
import { FaceFrame } from './cartoon-track';

/** The faces (and, when the pose model is loaded, the bodies) in the video's current frame. */
export type DetectFaces = (video: HTMLVideoElement) => Omit<FaceFrame, 't'> | null;

export interface ReadFacesOptions {
  readonly onProgress?: (share: number) => void;
  readonly isCancelled?: () => boolean;
}

/** How long a tab stays hidden before the analysis (or a render) pauses for it. */
export const HIDDEN_PAUSE_MS = 1200;

export async function readFaces(video: HTMLVideoElement, detect: DetectFaces, opts: ReadFacesOptions = {}): Promise<FaceFrame[]> {
  const frames: FaceFrame[] = [];
  const wasMuted = video.muted;
  video.muted = true;
  await seekTo(video, 0);

  let rate = 0.5;
  video.playbackRate = rate;
  let detectMs = 0;
  let detections = 0;
  let lastTime = -1;
  let frameGap = 1 / 30;
  const useVideoFrames = typeof video.requestVideoFrameCallback === 'function';

  try {
    await new Promise<void>((resolve, reject) => {
      let handle = 0;
      let done = false;
      // A hidden tab gets hardly any video frames, so the analysis pauses until it is shown again
      // (after a second, so a flicker of the tab doesn't stop it).
      let hideTimer = 0;
      const onVisibility = () => {
        if (done) return;
        clearTimeout(hideTimer);
        if (document.hidden) hideTimer = window.setTimeout(() => { if (document.hidden && !done) video.pause(); }, HIDDEN_PAUSE_MS);
        else if (video.paused && !video.ended) void video.play().catch(() => undefined);
      };
      document.addEventListener('visibilitychange', onVisibility);
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(hideTimer);
        document.removeEventListener('visibilitychange', onVisibility);
        video.removeEventListener('ended', finish);
        if (useVideoFrames) video.cancelVideoFrameCallback(handle);
        else cancelAnimationFrame(handle);
        video.pause();
        resolve();
      };
      video.addEventListener('ended', finish);

      const step = (mediaTime: number) => {
        if (done) return;
        if (opts.isCancelled?.()) {
          finish();
          return;
        }
        if (mediaTime > lastTime) {
          if (lastTime >= 0) frameGap = frameGap * 0.9 + Math.min(0.1, mediaTime - lastTime) * 0.1;
          lastTime = mediaTime;
          const started = performance.now();
          const found = detect(video);
          detectMs += performance.now() - started;
          detections++;
          if (found) frames.push({ t: mediaTime, ...found });

          // As fast as the model allows while every frame still gets a detection.
          if (detections % 20 === 0) {
            const target = Math.max(0.15, Math.min(1, (0.75 * frameGap * 1000) / Math.max(1, detectMs / detections)));
            if (Math.abs(target - rate) > 0.05) {
              rate = target;
              video.playbackRate = rate;
            }
          }
          if (detections % 10 === 0 && video.duration) opts.onProgress?.(Math.min(1, mediaTime / video.duration));
        }
        next();
      };

      const next = () => {
        handle = useVideoFrames
          ? video.requestVideoFrameCallback((_now, meta) => step(meta.mediaTime))
          : requestAnimationFrame(() => step(video.currentTime));
      };

      video.play().then(next, (err: unknown) => {
        done = true;
        clearTimeout(hideTimer);
        document.removeEventListener('visibilitychange', onVisibility);
        video.removeEventListener('ended', finish);
        reject(err instanceof Error ? err : new Error('The video could not be played for analysis.'));
      });
    });
  } finally {
    video.playbackRate = 1;
    video.muted = wasMuted;
  }
  return frames;
}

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

/**
 * `count` small greyscale frames spread over the video (for finding the moving footage), each
 * `w` x `h`. Leaves the video at the last sampled time.
 */
export async function sampleGrey(video: HTMLVideoElement, count: number, w: number, h: number): Promise<Uint8Array[]> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !video.duration) return [];
  const out: Uint8Array[] = [];
  for (let i = 0; i < count; i++) {
    await seekTo(video, (video.duration * (i + 0.5)) / count);
    ctx.drawImage(video, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    const grey = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) grey[p] = (px[p * 4] * 3 + px[p * 4 + 1] * 6 + px[p * 4 + 2]) / 10;
    out.push(grey);
  }
  return out;
}

/**
 * A small picture of one person (head and upper body) at time t, for the cast picker. `cx`, `cy`,
 * `fw`, `fh` are their face in 0-1 of `region` (the video's pixels the analysis looked at).
 */
export async function personThumb(
  video: HTMLVideoElement, t: number, region: { x: number; y: number; w: number; h: number },
  face: { cx: number; cy: number; w: number; h: number },
): Promise<string | null> {
  await seekTo(video, t);
  const W = 96;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const boxH = Math.max(face.h * region.h * 4.2, 24);
  const boxW = boxH * (W / H);
  const x = region.x + face.cx * region.w - boxW / 2;
  const y = region.y + face.cy * region.h - boxH * 0.28;
  ctx.fillStyle = '#1f2433';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(video, x, y, boxW, boxH, 0, 0, W, H);
  try {
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return null;
  }
}
