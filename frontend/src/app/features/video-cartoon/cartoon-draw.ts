/**
 * Draws one output frame: the background, each cast character on their person (mouth open while
 * that person talks), and the Shorts banner on top.
 */
import { CastPick } from './cartoon-cast';
import { Fit, characterRect, coverFit, wrapTitle } from './cartoon-layout';
import { FaceTrack, TrackPose, poseAt } from './cartoon-track';

export type CartoonBackground = 'blur' | 'vault' | 'original';

export interface CharacterArt {
  readonly closed: ImageBitmap | null;
  readonly open: ImageBitmap | null;
}

export interface Banner {
  readonly title: string;
  readonly tagline: string;
}

export interface DrawInput {
  readonly ctx: CanvasRenderingContext2D;
  readonly video: HTMLVideoElement;
  readonly t: number;
  readonly tracks: readonly FaceTrack[];
  readonly picks: readonly CastPick[];
  readonly art: ReadonlyMap<string, CharacterArt>;
  readonly background: CartoonBackground;
  readonly backdrop: ImageBitmap | null;
  readonly banner: Banner | null;
}

export function drawCartoonFrame(input: DrawInput): void {
  const { ctx, video } = input;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const srcW = video.videoWidth || W;
  const srcH = video.videoHeight || H;
  const fit = coverFit(srcW, srcH, W, H);

  ctx.save();
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, W, H);
  drawBackground(input, fit, srcW, srcH, W, H);

  // Farther (smaller) people first, so nearer characters overlap them.
  const onScreen: { pose: TrackPose; art: CharacterArt }[] = [];
  for (const pick of input.picks) {
    if (!pick.characterId) continue;
    const art = input.art.get(pick.characterId);
    const track = input.tracks.find((t) => t.id === pick.trackId);
    if (!art || !track) continue;
    const pose = poseAt(track, input.t);
    if (pose) onScreen.push({ pose, art });
  }
  onScreen.sort((a, b) => a.pose.h - b.pose.h);
  for (const { pose, art } of onScreen) drawCharacter(ctx, pose, art, fit, srcW, srcH, H, input.t);

  if (input.banner) drawBanner(ctx, input.banner, W, H);
  ctx.restore();
}

function drawBackground(input: DrawInput, fit: Fit, srcW: number, srcH: number, W: number, H: number): void {
  const { ctx, video } = input;
  if (input.background === 'vault' && input.backdrop) {
    const b = coverFit(input.backdrop.width, input.backdrop.height, W, H);
    ctx.drawImage(input.backdrop, b.dx, b.dy, input.backdrop.width * b.scale, input.backdrop.height * b.scale);
    return;
  }
  if (input.background === 'blur') {
    // The original scene, soft and a little dark, so the characters stand out but the place still reads.
    ctx.filter = 'blur(14px) saturate(1.25) brightness(0.8)';
    ctx.drawImage(video, fit.dx - 20, fit.dy - 20, srcW * fit.scale + 40, srcH * fit.scale + 40);
    ctx.filter = 'none';
    return;
  }
  ctx.drawImage(video, fit.dx, fit.dy, srcW * fit.scale, srcH * fit.scale);
}

function drawCharacter(
  ctx: CanvasRenderingContext2D, pose: TrackPose, art: CharacterArt, fit: Fit, srcW: number, srcH: number, H: number, t: number,
): void {
  const picture = (pose.talking ? art.open ?? art.closed : art.closed ?? art.open);
  if (!picture) return;
  const r = characterRect(pose, fit, srcW, srcH, H, picture.width / Math.max(1, picture.height));
  // Talking: a small bounce, and a squash when there is no open-mouth picture to show the mouth moving.
  const bounce = pose.talking ? Math.sin(t * 22) * r.h * 0.006 : 0;
  const squash = pose.talking && !art.open ? 1 + Math.abs(Math.sin(t * 18)) * 0.025 : 1;
  const headX = r.x + r.w / 2;
  const headY = r.y + r.h * r.headCentre;

  ctx.save();
  ctx.translate(headX, headY + bounce);
  ctx.rotate(Math.max(-0.35, Math.min(0.35, pose.roll * 0.6)));
  ctx.scale(1, squash);
  // A soft shadow lifts the cut-out off the background.
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = r.h * 0.03;
  ctx.shadowOffsetY = r.h * 0.01;
  ctx.drawImage(picture, -r.w / 2, -r.h * r.headCentre, r.w, r.h);
  ctx.restore();
}

/** The Shorts banner: a white box at the top with the title, and a coloured tagline under it. */
function drawBanner(ctx: CanvasRenderingContext2D, banner: Banner, W: number, H: number): void {
  const title = banner.title.trim();
  const tagline = banner.tagline.trim();
  if (!title && !tagline) return;

  const pad = W * 0.045;
  const boxW = W - pad * 2;
  const titleSize = Math.round(W * 0.062);
  const tagSize = Math.round(W * 0.052);
  const font = (size: number) => `800 ${size}px "Segoe UI", "Noto Sans", "Noto Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.font = font(titleSize);
  const charW = Math.max(1, ctx.measureText('abcdefghijklmnopqrstuvwxyz').width / 26);
  const lines = title ? wrapTitle(title, Math.max(8, Math.floor((boxW - pad) / (charW * 1.08))), 2) : [];

  const lineH = titleSize * 1.22;
  const boxH = lines.length * lineH + (tagline ? tagSize * 1.5 : 0) + pad * 0.9;
  const top = H * 0.035;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, pad, top, boxW, boxH, W * 0.035);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = top + pad * 0.45 + lineH / 2;
  ctx.fillStyle = '#111111';
  ctx.font = font(titleSize);
  for (const line of lines) {
    ctx.fillText(line, W / 2, y, boxW - pad);
    y += lineH;
  }
  if (tagline) {
    ctx.font = font(tagSize);
    ctx.fillStyle = '#e11d48';
    ctx.fillText(tagline, W / 2, y + tagSize * 0.1, boxW - pad);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
