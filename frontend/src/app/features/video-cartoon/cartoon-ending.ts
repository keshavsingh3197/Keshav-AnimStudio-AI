/**
 * The laugh ending every comedy cartoon finishes on: after the video's last frame, a short laugh
 * reaction pops in over it (a meme from the Effects library, or a built-in "😂 HA HA" burst), with
 * a laugh sound when the library has one.
 */

/** How long the ending lasts after the video. */
export const LAUGH_SEC = 2.4;

export interface EndingPicture {
  readonly picture: CanvasImageSource;
  readonly width: number;
  readonly height: number;
}

/** 0 → 1 with a little overshoot, for the pop-in. */
export function popIn(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  const s = 1.7;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
}

/**
 * Draws the ending at `t` seconds into it, over whatever is on the canvas (the last cartoon frame):
 * the frame dims a little, and the laugh pops in and wobbles.
 */
export function drawLaughEnding(ctx: CanvasRenderingContext2D, t: number, picture: EndingPicture | null): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = Math.min(1, t / 0.35);
  const scale = popIn(k);
  const wobble = Math.sin(t * 9) * 0.04 * Math.min(1, t / 0.4);

  ctx.save();
  ctx.fillStyle = `rgba(8, 10, 18, ${0.35 * k})`;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H * 0.55);
  ctx.rotate(wobble);
  ctx.scale(scale, scale);

  if (picture && picture.width && picture.height) {
    const fit = Math.min((W * 0.8) / picture.width, (H * 0.5) / picture.height);
    const w = picture.width * fit;
    const h = picture.height * fit;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 30;
    ctx.drawImage(picture.picture, -w / 2, -h / 2, w, h);
  } else {
    drawBurst(ctx, W, t);
  }
  ctx.restore();
}

/** The built-in laugh: big laughing faces and "HA HA HA" bouncing. */
function drawBurst(ctx: CanvasRenderingContext2D, W: number, t: number): void {
  const emoji = `"Noto Color Emoji", "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(W * 0.32)}px ${emoji}`;
  ctx.fillText('😂', 0, -W * 0.12);
  ctx.font = `${Math.round(W * 0.14)}px ${emoji}`;
  ctx.fillText('🤣', -W * 0.3, -W * 0.34 + Math.sin(t * 8) * 10);
  ctx.fillText('😆', W * 0.3, -W * 0.3 + Math.cos(t * 8) * 10);
  ctx.font = `900 ${Math.round(W * 0.13)}px "Segoe UI", "Noto Sans", sans-serif`;
  ctx.lineWidth = W * 0.014;
  ctx.strokeStyle = '#111';
  ctx.fillStyle = '#facc15';
  const y = W * 0.2 + Math.abs(Math.sin(t * 10)) * -12;
  ctx.strokeText('HA HA HA', 0, y);
  ctx.fillText('HA HA HA', 0, y);
}
