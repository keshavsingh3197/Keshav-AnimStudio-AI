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
      const finish = () => {
        if (done) return;
        done = true;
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
