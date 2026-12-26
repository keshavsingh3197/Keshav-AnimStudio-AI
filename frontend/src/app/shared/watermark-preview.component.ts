import { Component, computed, input, inject } from '@angular/core';

import { WatermarkBody } from '../core/models/api.models';

import { LocaleService } from '../core/services/locale.service';
/**
 * A frame of the finished video with the watermark where the renderer will put it.
 * <p>
 * The geometry is ClipPlanFactory.CreateWatermark's, in container-query units instead of
 * pixels: the mark's height and its inset are fractions of the canvas HEIGHT, a logo is
 * capped at 35% of the width, and an upright canvas gets the mobile safe margin (at least
 * 32px of canvas or 5% of its width). So the preview at any size is the export scaled
 * down - not a guess at it - and switching 16:9 to 9:16 moves the mark exactly as the
 * render will.
 * </p>
 */
@Component({
  selector: 'app-watermark-preview',
  template: `
    <div class="wp-frame" [style.aspect-ratio]="width() + ' / ' + height()"
         [style.height.px]="boxHeight()" [style.width.px]="boxHeight() ? boxHeight()! * width() / height() : null"
         [style.max-width.%]="100"
         [class.has-image]="!!background()"
         [style.background-image]="background() ? 'url(' + background() + ')' : null">
      @if (!background()) {
        <div class="wp-scene" aria-hidden="true">
          <span class="wp-sun"></span><span class="wp-hill a"></span><span class="wp-hill b"></span>
        </div>
      }
      @if (mark(); as m) {
        <div class="wp-mark" [style]="m.style">
          @if (m.kind === 'Logo') {
            @if (logoUrl(); as url) {
              <img [src]="url" alt="" [style.opacity]="m.opacity" />
            } @else {
              <span class="wp-missing">{{ locale.t('studio.wm.noLogo') }}</span>
            }
          } @else {
            <span class="wp-text" [style.color]="m.color" [style.opacity]="m.opacity"
                  [style.background]="'rgba(0,0,0,' + m.backplate + ')'">{{ m.text }}</span>
          }
        </div>
      } @else if (showNone()) {
        <span class="wp-none">{{ locale.t('studio.settings.wmKind.none') }}</span>
      }
      @if (label(); as l) { <span class="wp-label">{{ l }}</span> }
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      max-width: 100%;
      min-width: 0;
    }
    .wp-frame {
      position: relative;
      width: 100%;
      max-width: 100%;
      max-height: 100%;
      overflow: hidden;
      flex-shrink: 1;
      border-radius: 12px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      container-type: size;
      background: var(--surface) center / cover no-repeat;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .wp-scene { position: absolute; inset: 0;
      background: linear-gradient(180deg, var(--surface-elevated) 0%, #3b5a7a 55%, var(--surface-elevated) 100%); }
    .wp-sun { position: absolute; width: 18cqh; height: 18cqh; border-radius: 50%;
      left: 62%; top: 22%; background: radial-gradient(circle, #ffd27a, #f59e0b 70%, transparent 72%); }
    .wp-hill { position: absolute; bottom: -20cqh; border-radius: 50%; }
    .wp-hill.a { left: -10%; width: 80%; height: 55cqh; background: color-mix(in srgb, var(--surface-2) 87%, rgb(70 255 163) 13%); }
    .wp-hill.b { right: -15%; width: 75%; height: 45cqh; background: color-mix(in srgb, var(--surface-2) 77%, rgb(88 255 144) 23%); }
    .wp-mark { position: absolute; display: flex; }
    .wp-mark img { height: 100%; max-width: 35cqw; object-fit: contain; display: block; }
    .wp-text { font-weight: 700; line-height: 1; padding: 0 0.25em; white-space: nowrap;
      font-family: 'Segoe UI', system-ui, sans-serif; border-radius: 3px; }
    .wp-missing, .wp-none { font-size: 0.7rem; color: var(--text-dim); background: color-mix(in srgb, var(--bg) 72%, transparent);
      backdrop-filter: blur(6px); padding: 3px 8px; border-radius: 6px; border: 1px dashed rgba(148, 163, 184, 0.35); white-space: nowrap; }
    .wp-none { position: absolute; left: 50%; top: 50%; translate: -50% -50%; }
    .wp-label { position: absolute; left: 8px; bottom: 8px; font-size: 0.65rem; font-weight: 600; color: var(--text);
      background: color-mix(in srgb, var(--bg) 72%, transparent); backdrop-filter: blur(6px); border: 1px solid rgba(148, 163, 184, 0.18); padding: 2px 7px; border-radius: 6px; }
  `],
})
export class WatermarkPreviewComponent {
  protected readonly locale = inject(LocaleService);
  readonly watermark = input<WatermarkBody | null | undefined>(null);
  /** Canvas size in pixels. Only the ratio is used for the frame; the pixels set the safe margin. */
  readonly width = input(1920);
  readonly height = input(1080);
  readonly logoUrl = input<string | null>(null);
  /** A real frame to show behind the mark - a thumbnail. Null draws a neutral scene. */
  readonly background = input<string | null>(null);
  readonly label = input<string | null>(null);
  readonly showNone = input(true);
  /** Fixed height in px, width following the aspect - keeps an upright canvas from towering. */
  readonly boxHeight = input<number | null>(null);

  readonly mark = computed(() => {
    const w = this.watermark();
    if (!w || w.kind === 'None') return null;
    return {
      kind: w.kind,
      style: watermarkMarkStyle(w, this.width(), this.height()),
      opacity: w.opacity,
      color: w.colorHex || '#ffffff',
      backplate: w.backplateOpacity ?? 0,
      text: w.text || 'yoursite.example',
    };
  });
}

/**
 * Where and how big ClipPlanFactory.CreateWatermark draws the corner mark, as CSS in
 * container-query units of a frame that is a size container: height and inset are
 * fractions of the canvas HEIGHT, and an upright canvas gets the mobile safe margin (at
 * least 32px of canvas or 5% of its width). Shared with the editor's monitor so the
 * preview there is the export scaled down, not a fixed-pixel guess at it.
 */
export function watermarkMarkStyle(w: WatermarkBody, canvasWidth: number, canvasHeight: number): Record<string, string> {
  const cw = canvasWidth, ch = canvasHeight;
  const size = Math.max(8 / ch, w.heightFraction) * 100;          // cqh
  let margin = Math.max(0, w.marginFraction) * 100;                // cqh
  if (ch > cw) {
    // The renderer's vertical safe area, converted from canvas pixels to cqh.
    const safePx = Math.max(32, Math.round(cw * 0.05));
    margin = Math.max(margin, (safePx / ch) * 100);
  }

  const pos = w.position;
  const style: Record<string, string> = { height: `${size}cqh` };
  if (pos.startsWith('Top')) style['top'] = `${margin}cqh`; else style['bottom'] = `${margin}cqh`;
  if (pos.endsWith('Left')) style['left'] = `${margin}cqh`;
  else if (pos.endsWith('Right')) style['right'] = `${margin}cqh`;
  else { style['left'] = '50%'; style['translate'] = '-50% 0'; }
  if (w.kind === 'Text') style['font-size'] = `${size}cqh`;
  return style;
}
