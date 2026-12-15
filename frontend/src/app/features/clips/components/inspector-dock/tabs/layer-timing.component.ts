import { Component, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { StudioStateService } from '../../../services/studio-state.service';
import { FrameTiming, layerWindow } from '../../../services/text-overlay-layout';
import { StudioEnglishTextPipe, StudioTextPipe, ui } from '../../../i18n/studio-text.pipe';

type Mode = 'whole' | 'clips' | 'custom';

/** Durations offered as one click, in seconds. */
const QUICK_SECONDS = [1, 2, 3, 5, 10];

/**
 * When a frame layer shows: the whole video, a run of clips, or a custom window set by its
 * start and its length. Shared by text layers and pictures so both are timed the same way,
 * with a bar showing where the window falls in the video.
 */
@Component({
  selector: 'app-layer-timing',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, DecimalPipe],
  template: `
    @let w = window();
    <div class="lt">
      <div class="lt-seg" role="radiogroup" [attr.aria-label]="'studio.clips.layerTiming.whenItShows' | st">
        <button type="button" role="radio" [class.on]="mode() === 'whole'" [attr.aria-checked]="mode() === 'whole'"
                (click)="setWhole()" [title]="'studio.clips.layerTiming.fromTheFirstFrameToThe' | st">{{ 'studio.clips.layerTiming.wholeVideo' | st }}</button>
        <button type="button" role="radio" [class.on]="mode() === 'clips'" [attr.aria-checked]="mode() === 'clips'"
                [disabled]="clips().length === 0" (click)="setClips(currentIndex(), currentIndex())"
                [title]="'studio.clips.layerTiming.exactlyOneClipOrARun' | st">{{ 'studio.clips.layerTiming.clips' | st }}</button>
        <button type="button" role="radio" [class.on]="mode() === 'custom'" [attr.aria-checked]="mode() === 'custom'"
                (click)="setCustom()" [title]="'studio.clips.layerTiming.anyStartAndLength' | st">{{ 'studio.clips.layerTiming.custom' | st }}</button>
      </div>

      <!-- Where the window falls in the video. -->
      <div class="lt-bar" [title]="('studio.clips.layerTiming.sS' | st : ((w[0] | number:'1.1-1')) : ((w[1] | number:'1.1-1')))">
        <span class="lt-fill" [style.left.%]="pct(w[0])" [style.width.%]="pct(w[1]) - pct(w[0])"></span>
        <span class="lt-head" [style.left.%]="pct(state.currentTime())"></span>
      </div>

      @if (mode() === 'clips') {
        <div class="lt-row">
          <span class="lt-lbl">{{ 'studio.clips.layerTiming.from' | st }}</span>
          <select class="lt-sel" [value]="clipRange()[0]" (change)="setClips(+$any($event.target).value, clipRange()[1])"
                  [attr.aria-label]="'studio.clips.layerTiming.firstClip' | st">
            @for (c of clips(); track c.index) { <option [value]="c.index">{{ c.label | stEn }}</option> }
          </select>
        </div>
        <div class="lt-row">
          <span class="lt-lbl">{{ 'studio.clips.layerTiming.to' | st }}</span>
          <select class="lt-sel" [value]="clipRange()[1]" (change)="setClips(clipRange()[0], +$any($event.target).value)"
                  [attr.aria-label]="'studio.clips.layerTiming.lastClip' | st">
            @for (c of clips(); track c.index) {
              <option [value]="c.index" [disabled]="c.index < clipRange()[0]">{{ c.label | stEn }}</option>
            }
          </select>
        </div>
      }

      @if (mode() === 'custom') {
        <div class="lt-row">
          <span class="lt-lbl">{{ 'studio.clips.layerTiming.start' | st }}</span>
          <input type="number" class="lt-num" min="0" step="0.1" [value]="w[0] | number:'1.0-2'"
                 (change)="setStart($any($event.target).value)" [attr.aria-label]="'studio.clips.layerTiming.startSeconds' | st" />
          <span class="lt-unit">{{ 'studio.clips.layerTiming.s' | st }}</span>
          <button type="button" class="lt-mini" (click)="startAtPlayhead()" [title]="'studio.clips.layerTiming.startAtThePlayheadKeepingThe' | st">{{ 'studio.clips.layerTiming.here' | st }}</button>
        </div>
        <div class="lt-row">
          <span class="lt-lbl">{{ 'studio.clips.layerTiming.length' | st }}</span>
          <input type="number" class="lt-num" min="0.1" step="0.1" [value]="layer().end == null ? '' : (w[1] - w[0] | number:'1.0-2')"
                 [placeholder]="'studio.clips.layerTiming.toEnd' | st" (change)="setLength($any($event.target).value)" [attr.aria-label]="'studio.clips.layerTiming.lengthSecondsEmptyRunsToThe' | st" />
          <span class="lt-unit">{{ 'studio.clips.layerTiming.s' | st }}</span>
          <span class="lt-hint">{{ 'studio.clips.layerTiming.endsS' | st : (w[1] | number:'1.1-1') }}</span>
        </div>
        <div class="lt-chips">
          @for (s of quick; track s) {
            <button type="button" class="lt-chip" [class.on]="layer().end != null && near(w[1] - w[0], s)"
                    (click)="setLength(s)">{{ 'studio.clips.layerTiming.s2' | st : (s) }}</button>
          }
          <button type="button" class="lt-chip" [class.on]="layer().end == null" (click)="setLength('')"
                  [title]="'studio.clips.layerTiming.untilTheVideoEnds' | st">{{ 'studio.clips.layerTiming.toEnd' | st }}</button>
        </div>
      }

      <div class="lt-foot">
        <span class="lt-hint">{{ summary() }}</span>
        <button type="button" class="lt-mini" (click)="state.seekTo(w[0])" [title]="'studio.clips.layerTiming.moveThePlayheadToWhereIt' | st">{{ 'studio.clips.layerTiming.goToStart' | st }}</button>
      </div>
    </div>
  `,
  styles: [`
    .lt { display: flex; flex-direction: column; gap: 6px; padding: 6px 0; }
    .lt-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; background: #0b1020;
      border: 1px solid #263044; border-radius: 6px; padding: 2px; }
    .lt-seg button { background: none; border: 0; color: #94a3b8; font-size: .7rem; padding: 3px 0; border-radius: 4px; cursor: pointer; }
    .lt-seg button.on { background: #312e81; color: #e0e7ff; }
    .lt-seg button:disabled { opacity: .4; cursor: not-allowed; }
    .lt-bar { position: relative; height: 6px; background: #1e293b; border-radius: 3px; }
    .lt-fill { position: absolute; top: 0; bottom: 0; background: #6366f1; border-radius: 3px; min-width: 2px; }
    .lt-head { position: absolute; top: -2px; bottom: -2px; width: 2px; background: #f8fafc; translate: -1px 0; }
    .lt-row { display: flex; align-items: center; gap: 6px; }
    .lt-lbl { width: 44px; font-size: .7rem; color: #94a3b8; flex-shrink: 0; }
    .lt-num { width: 64px; background: #0b1020; color: #e2e8f0; border: 1px solid #334155; border-radius: 4px;
      font-size: .72rem; padding: 2px 5px; }
    .lt-sel { flex: 1; min-width: 0; background: #0b1020; color: #e2e8f0; border: 1px solid #334155;
      border-radius: 4px; font-size: .72rem; padding: 2px 4px; }
    .lt-unit, .lt-hint { font-size: .68rem; color: #64748b; }
    .lt-chips { display: flex; flex-wrap: wrap; gap: 4px; padding-left: 50px; }
    .lt-chip { background: #111827; border: 1px solid #334155; color: #cbd5e1; font-size: .68rem;
      padding: 1px 8px; border-radius: 10px; cursor: pointer; }
    .lt-chip.on { background: #4f46e5; border-color: #6366f1; color: #fff; }
    .lt-mini { background: #111827; border: 1px solid #334155; color: #cbd5e1; font-size: .68rem;
      padding: 1px 6px; border-radius: 4px; cursor: pointer; white-space: nowrap; }
    .lt-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  `],
})
export class LayerTimingComponent {
  readonly state = inject(StudioStateService);
  readonly layer = input.required<FrameTiming & { id: string }>();
  readonly quick = QUICK_SECONDS;

  private readonly duration = computed(() => Math.max(0.1, this.state.contentDurationSeconds()));

  readonly window = computed(() => layerWindow(this.layer(), this.duration()));

  readonly clips = computed(() => this.state.clipSchedule().map((c) => ({
    index: c.index,
    start: c.startSeconds,
    end: c.endSeconds,
    label: ui('{0} · {1} ({2}–{3}s)', c.index + 1, c.clip.name, c.startSeconds.toFixed(1), c.endSeconds.toFixed(1)),
  })));

  /** The clips the window lines up with exactly, or null when it does not. */
  private readonly matchedClips = computed<[number, number] | null>(() => {
    const { start, end } = this.layer();
    if (start == null || end == null) return null;
    const clips = this.clips();
    const first = clips.find((c) => this.near(c.start, start));
    const last = clips.find((c) => this.near(c.end, end));
    return first && last && last.index >= first.index ? [first.index, last.index] : null;
  });

  /** Custom picked over a window that also lines up with clips: show the numbers, not the clips. */
  private readonly pickedCustom = signal(false);

  readonly mode = computed<Mode>(() => {
    const { start, end } = this.layer();
    if (start == null && end == null) return 'whole';
    return this.matchedClips() && !this.pickedCustom() ? 'clips' : 'custom';
  });

  readonly clipRange = computed<[number, number]>(() => this.matchedClips() ?? [this.currentIndex(), this.currentIndex()]);

  readonly currentIndex = computed(() => this.state.currentScheduledClip()?.index ?? 0);

  readonly summary = computed(() => {
    const [s, e] = this.window();
    if (this.mode() === 'whole') return ui('Shows for the whole {0}s', e.toFixed(1));
    const range = this.matchedClips();
    const what = range ? (range[0] === range[1] ? ui('clip {0}', range[0] + 1) : ui('clips {0}–{1}', range[0] + 1, range[1] + 1)) : ui('{0}s → {1}s', s.toFixed(1), e.toFixed(1));
    return ui('Shows on {0} · {1}s', what, (e - s).toFixed(1));
  });

  pct(seconds: number): number {
    return Math.min(100, Math.max(0, (seconds / this.duration()) * 100));
  }

  near(a: number, b: number): boolean {
    return Math.abs(a - b) < 0.02;
  }

  setWhole(): void {
    this.pickedCustom.set(false);
    this.state.updateFrameLayerTiming(this.layer().id, { start: null, end: null });
  }

  setClips(from: number, to: number): void {
    this.pickedCustom.set(false);
    const clips = this.clips();
    const a = clips.find((c) => c.index === from);
    const b = clips.find((c) => c.index === Math.max(from, to));
    if (a && b) this.state.updateFrameLayerTiming(this.layer().id, { start: a.start, end: b.end });
  }

  /** Custom starts from the window it has, or 3 seconds at the playhead when it had none. */
  setCustom(): void {
    this.pickedCustom.set(true);
    const { start, end } = this.layer();
    if (start == null && end == null) this.state.frameLayerFromPlayhead(this.layer().id, 3);
  }

  setStart(value: string): void {
    const start = Number(value);
    if (!Number.isFinite(start) || value === '') return;
    const { end } = this.layer();
    const [s, e] = this.window();
    // Moving the start keeps the length, so a 3s title stays a 3s title.
    this.state.updateFrameLayerTiming(this.layer().id, { start, end: end == null ? null : start + (e - s) });
  }

  setLength(value: string | number): void {
    const text = String(value).trim();
    const start = this.window()[0];
    if (text === '') {
      this.state.updateFrameLayerTiming(this.layer().id, { start, end: null });
      return;
    }
    const length = Number(text);
    if (!Number.isFinite(length) || length <= 0) return;
    this.state.updateFrameLayerTiming(this.layer().id, { start, end: start + length });
  }

  startAtPlayhead(): void {
    const [s, e] = this.window();
    const t = Math.round(this.state.currentTime() * 100) / 100;
    this.state.updateFrameLayerTiming(this.layer().id, { start: t, end: this.layer().end == null ? null : t + (e - s) });
  }
}
