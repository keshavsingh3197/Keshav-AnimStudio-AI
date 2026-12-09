/**
 * The 2.5D look: what makes the flat cut-out stage read as a deep, lit 3D set, all drawn live on
 * the canvas (no server render):
 * - parallax: the background is far away, so it moves less with the camera than the characters;
 * - depth of field: the background softens as the camera moves in, the way a lens does;
 * - aerial haze: a faint haze over the background lifts the characters off it;
 * - contact shadows: a soft shadow on the floor under each character, shrinking as they jump;
 * - a key light and a vignette: light from one side, the frame's edges falling off.
 *
 * The amounts are pure functions (tested in cartoon-depth.spec.ts); the drawing uses only the
 * canvas's own gradients and blend modes.
 */
import { Camera } from './cartoon-camera';
import { StageSlot } from './cartoon-layout';

/** How far away the background is: it moves this share of the camera's move. */
export const BACKGROUND_DEPTH = 0.55;

/** The background's blur for a camera, px at the frame's size: none in the wide shot. */
export function backgroundBlurPx(cam: Camera, W: number): number {
  const into = Math.max(0, cam.zoom - 1.1);
  return Math.min(4, into * 8) * (W / 1080);
}

/** The floor shadow's size under a character lifted by `lift` (a share of their height). */
export function shadowScale(lift: number): number {
  return Math.max(0.45, 1 - Math.max(0, lift) * 3);
}

/** A faint haze over the far background, thicker toward the horizon. */
export function drawAtmosphere(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const haze = ctx.createLinearGradient(0, 0, 0, H);
  haze.addColorStop(0, 'rgba(210, 225, 255, 0.10)');
  haze.addColorStop(0.62, 'rgba(230, 235, 255, 0.16)');
  haze.addColorStop(1, 'rgba(230, 235, 255, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);
}

/** The soft shadow on the floor under a character. */
export function drawContactShadow(ctx: CanvasRenderingContext2D, slot: StageSlot, lift: number): void {
  const k = shadowScale(lift);
  const rx = slot.w * 0.42 * k;
  const ry = Math.max(2, slot.h * 0.035 * k);
  if (rx < 1) return;
  ctx.save();
  ctx.translate(slot.x, slot.floorY - ry * 0.25);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0, 0, 0, ${0.42 * k})`);
  g.addColorStop(0.6, `rgba(0, 0, 0, ${0.2 * k})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A warm key light from the upper left and a vignette, over the whole stage. */
export function drawLighting(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const key = ctx.createRadialGradient(W * 0.22, H * 0.12, 0, W * 0.22, H * 0.12, Math.max(W, H) * 0.95);
  key.addColorStop(0, 'rgba(255, 236, 200, 0.55)');
  key.addColorStop(1, 'rgba(40, 50, 90, 0.35)');
  ctx.fillStyle = key;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  const r = Math.hypot(W, H) / 2;
  const vignette = ctx.createRadialGradient(W / 2, H * 0.55, r * 0.55, W / 2, H * 0.55, r);
  vignette.addColorStop(0, 'rgba(255, 255, 255, 1)');
  vignette.addColorStop(1, 'rgba(120, 110, 130, 1)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
