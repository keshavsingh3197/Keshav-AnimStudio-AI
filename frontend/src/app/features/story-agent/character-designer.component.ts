import { Component, DestroyRef, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { VOICE_PRESETS } from '../../shared/voice/character-voice';
import { TOON_H, TOON_REST, TOON_W, drawToon, toonSpec } from '../video-cartoon/cartoon-toon';
import {
  CharacterDesign, DESIGN_COLOURS, DesignRole, HAIR_COLOUR_WORDS, NEW_DESIGN, ROLE_LABELS, castLine, designFrom, designLook,
} from './character-designer';
import { roleFor } from './comedy-script';
import type { Actor3D, Movie3DStage } from './movie-3d-stage';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

/** A cast member as the script has them, to open in the designer. */
export interface DesignerCast {
  readonly name: string;
  readonly roleWords: string;
  readonly look: string;
  readonly voice: string;
}

const GESTURES = ['explain', 'wave', 'hips', 'point', 'think', 'shrug'] as const;

/**
 * The character designer: choose a character's role, skin, hair, face, clothes and colours, see them move in
 * 2D and in 3D, then put their [CAST] line in the script (or copy it into a template for another tool).
 */
@Component({
  selector: 'app-character-designer',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './character-designer.component.html',
  styleUrl: './character-designer.component.css',
})
export class CharacterDesignerComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  /** The script's cast, to open one of them. */
  readonly cast = input<readonly DesignerCast[]>([]);
  /** Which style to preview first. */
  readonly style = input<'2d' | '3d'>('3d');
  /** The [CAST] line and the name it is for, to put in the script. */
  readonly apply = output<{ line: string; name: string }>();

  readonly design = signal<CharacterDesign>(NEW_DESIGN);
  readonly preview = signal<'2d' | '3d'>('3d');
  readonly status = signal('');
  readonly failed3d = signal(false);
  readonly line = computed(() => castLine(this.design()));
  readonly look = computed(() => designLook(this.design()));
  readonly colours = DESIGN_COLOURS;
  readonly hairColours = HAIR_COLOUR_WORDS;
  readonly voices = VOICE_PRESETS;
  readonly roles = Object.entries(ROLE_LABELS) as [DesignRole, string][];

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('previewCanvas');
  private stage: Movie3DStage | null = null;
  private stageCanvas: HTMLCanvasElement | null = null;
  private loading = false;
  private frame = 0;
  private readonly started = performance.now();

  constructor() {
    effect(() => this.preview.set(this.style()));
    const loop = () => {
      this.draw((performance.now() - this.started) / 1000);
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.frame);
      this.stage?.dispose();
      this.stage = null;
    });
  }

  set<K extends keyof CharacterDesign>(key: K, value: CharacterDesign[K]): void {
    this.design.update((d) => ({ ...d, [key]: value }));
    this.status.set('');
  }

  /** Opens a cast member from the script. */
  open(name: string): void {
    const c = this.cast().find((x) => x.name === name);
    if (!c) return;
    this.design.set(designFrom(c.name, c.roleWords, c.look, c.voice));
    this.status.set(this.t('studio.characterDesigner.opened_their_look_was', [c.name, c.look || '(none written)']));
  }

  startNew(): void {
    this.design.set(NEW_DESIGN);
    this.status.set('');
  }

  addToScript(): void {
    this.apply.emit({ line: this.line(), name: this.design().name });
    this.status.set(this.t('studio.characterDesigner.is_in_the_script_press_make', [this.design().name]));
  }

  async copyLine(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.line());
      this.status.set(this.t('studio.characterDesigner.the_cast_line_is_copied'));
    } catch (e) {
      console.error('Copying the cast line failed', e);
      this.status.set(this.t('studio.characterDesigner.could_not_copy_select_the_line'));
    }
  }

  private draw(t: number): void {
    const canvas = this.canvas().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const d = this.design();
    const roleWords = { youth: 'youth', child: 'child', woman: 'woman', elder: 'elder', police: 'police', boss: 'don', monkey: 'monkey' }[d.role];
    const role = roleFor(`${roleWords} ${d.name}`);
    const spec = toonSpec(d.name || 'New hero', role, this.look());
    const gesture = GESTURES[Math.floor(t / 2.5) % GESTURES.length];
    const talking = Math.sin(t * 9) > 0 && t % 2.5 < 1.6;

    if (this.preview() === '3d' && !this.failed3d()) {
      const stage = this.ensure3d(W, H);
      if (stage && this.stageCanvas) {
        const actor: Actor3D = {
          key: 'designer', role: spec.role, skin: spec.skin, hair: spec.hair, top: spec.top, bottom: spec.bottom, extras: spec.extras,
          seed: spec.seed, inner: spec.inner, x: 0.5, size: 1, speaking: talking, mouth: talking ? 0.8 : 0.1,
          emotion: gesture === 'think' ? 'thinking' : 'happy', gesture, progress: (t % 2.5) / 2.5, amount: Math.min(1, (t % 2.5) / 0.35),
          vehicle: null, travel: 0, lift: 0, direction: 1, tilt: 0, lookAt: null,
        };
        stage.render({ place: null, night: false, t, shot: 'designer', actors: [actor], camera: { mode: 'still', progress: 0, zoom: 1, focus: null } });
        // The stage is wide (so the camera comes in close); its middle is the portrait shown here.
        const sc = this.stageCanvas;
        const cropW = sc.height * (W / H);
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(sc, (sc.width - cropW) / 2, 0, cropW, sc.height, 0, 0, W, H);
        return;
      }
    }
    // 2D: the built-in cartoon on a soft floor.
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e2e8f0');
    g.addColorStop(1, '#94a3b8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(15,23,42,0.18)';
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 0.93, W * 0.28, H * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    const scale = (H * 0.86) / TOON_H;
    ctx.save();
    ctx.translate(W / 2 - (TOON_W * scale) / 2, H * 0.93 - TOON_H * scale);
    ctx.scale(scale, scale);
    const sway = Math.sin(t * 1.6);
    drawToon(ctx, spec, {
      ...TOON_REST, mouthOpen: talking, turn: sway * 0.25, head: sway * 0.04,
      mood: gesture === 'think' ? 'neutral' : 'happy',
      lead: gesture === 'wave' ? { up: 2.6, bend: Math.sin(t * 8) * 0.5 } : gesture === 'point' ? { up: 1.5, bend: 0 } : TOON_REST.lead,
    });
    ctx.restore();
  }

  /** The 3D stage, loaded the first time it is shown; null while it loads or if WebGL cannot start. */
  private ensure3d(W: number, H: number): Movie3DStage | null {
    if (this.stage) return this.stage;
    if (this.loading) return null;
    this.loading = true;
    import('./movie-3d-stage')
      .then((m) => {
        const c = document.createElement('canvas');
        const wide = Math.round(H * 16 / 9);
        c.width = wide;
        c.height = H;
        this.stage = m.createMovie3DStage(c, wide, H);
        this.stageCanvas = c;
      })
      .catch((e: unknown) => {
        console.error('The 3D preview could not start', e);
        this.failed3d.set(true);
        this.preview.set('2d');
      })
      .finally(() => { this.loading = false; });
    return null;
  }
}
