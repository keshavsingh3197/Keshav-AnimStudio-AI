/**
 * What the stage shows while the app works: the frame being analysed with a box on each person it
 * sees, and how long is left. So a two-minute analysis is something to watch, not a blank wait.
 */
import { BodyPose } from '../live-camera/motion';
import { FaceObservation } from '../live-camera/face-tracker';
import { layoutFor } from './cartoon-region';

/** Box colours for the people in a frame, left to right. */
const COLOURS = ['#f97316', '#22d3ee', '#a3e635', '#f472b6'];
/** Below this share done, there is too little to go on for an estimate. */
const MIN_SHARE_FOR_ESTIMATE = 0.04;

/** Seconds left at the pace so far, or null while it's too early to tell. */
export function secondsLeft(elapsedMs: number, share: number): number | null {
  if (!(share >= MIN_SHARE_FOR_ESTIMATE) || share >= 1 || elapsedMs <= 0) return null;
  return Math.max(0, Math.round(((elapsedMs / share) * (1 - share)) / 1000));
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

/** A person's box in 0-1 of the analysed picture: their face, or the visible points of their body. */
export interface SeenBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly face: boolean;
}

/** The boxes for one analysed frame: faces, plus bodies with no face inside them. */
export function seenBoxes(faces: readonly FaceObservation[], bodies: readonly BodyPose[]): SeenBox[] {
  const boxes: SeenBox[] = faces.map((f) => ({ x: f.cx - f.w / 2, y: f.cy - f.h / 2, w: f.w, h: f.h, face: true }));
  for (const body of bodies) {
    const seen = body.points.filter((p) => p.v >= 0.5);
    if (seen.length < 4) continue;
    const xs = seen.map((p) => p.x);
    const ys = seen.map((p) => p.y);
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    const hasFace = boxes.some((b) => b.face && b.x + b.w / 2 >= box.x && b.x + b.w / 2 <= box.x + box.w && b.y + b.h / 2 >= box.y - 0.1 && b.y + b.h / 2 <= box.y + box.h);
    if (!hasFace) boxes.push({ ...box, face: false });
  }
  return boxes.sort((a, b) => a.x - b.x);
}

/**
 * Draws the frame being analysed (the footage region of `video`) on the stage, a box on each
 * person seen, and a strip with what is happening and how much is done.
 */
export function drawAnalysisFrame(
  ctx: CanvasRenderingContext2D, video: HTMLVideoElement,
  region: { x: number; y: number; w: number; h: number },
  boxes: readonly SeenBox[], label: string, share: number,
): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const fit = layoutFor(region.w, region.h, W, H);
  const dw = region.w * fit.scale;
  const dh = region.h * fit.scale;

  ctx.save();
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(video, region.x, region.y, region.w, region.h, fit.dx, fit.dy, dw, dh);

  ctx.lineWidth = Math.max(3, W * 0.006);
  ctx.font = `700 ${Math.round(W * 0.034)}px "Segoe UI", sans-serif`;
  ctx.textBaseline = 'bottom';
  boxes.forEach((b, i) => {
    const colour = COLOURS[i % COLOURS.length];
    const x = fit.dx + b.x * dw;
    const y = fit.dy + b.y * dh;
    ctx.strokeStyle = colour;
    ctx.setLineDash(b.face ? [] : [12, 8]);
    ctx.strokeRect(x, y, b.w * dw, b.h * dh);
    ctx.fillStyle = colour;
    ctx.fillText(b.face ? `Person ${i + 1}` : `Person ${i + 1} (body)`, x, Math.max(W * 0.04, y - 6));
  });
  ctx.setLineDash([]);

  // The strip at the bottom: what is happening and how far along it is.
  const stripH = H * 0.075;
  ctx.fillStyle = 'rgba(8, 10, 18, 0.82)';
  ctx.fillRect(0, H - stripH, W, stripH);
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(0, H - stripH, W * Math.max(0, Math.min(1, share)), H * 0.006);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(W * 0.036)}px "Segoe UI", sans-serif`;
  ctx.fillText(label, W / 2, H - stripH / 2, W * 0.92);
  ctx.restore();
}
