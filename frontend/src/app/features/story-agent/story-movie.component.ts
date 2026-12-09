/**
 * Story → live 2D movie. A Story Agent script (researched, cited and voiced on the server) is
 * acted on the canvas by the channel's Creative Vault puppets, scene after scene: the narration
 * plays, whoever says a line talks and gestures while the others turn to them, the camera is
 * directed from the script, the 2D stage gets depth and light, devotional scenes open with their
 * sound (temple bell, damaru, shankh…), the story's music sits under the voice, and the lines run
 * as captions. Nothing is rendered by the server: it plays at once, and "Record" saves what plays.
 *
 * The story's words, speakers and emotions are used as written; nothing is added to them.
 */
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EffectClip } from '../../core/models/effects.models';
import { StoryRun, StoryScene } from '../../core/models/story-agent.models';
import { EffectsService } from '../../core/services/effects.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { StudioVaultService, VaultBackgroundDto, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { blobToBitmap, loadCharacterArt } from '../video-cartoon/cartoon-art-load';
import { kenBurns } from '../video-cartoon/cartoon-camera';
import { CharacterArt, StageCharacter, drawCartoonFrame } from '../video-cartoon/cartoon-draw';
import { wrapTitle } from '../video-cartoon/cartoon-layout';
import { mono } from '../video-cartoon/cartoon-media';
import { disposePuppet } from '../video-cartoon/cartoon-puppet-load';
import { loudness, mouthFromLoudness } from '../video-cartoon/cartoon-voice';
import {
  DevotionalSfx, MovieScene, NARRATOR, SFX_TAG, Silence, cutDip, matchBackdrop, matchPuppet, movieLength, normaliseName,
  planMovie, sceneAt, silencesIn,
} from './story-movie';

/** Loudness windows per second of narration (the mouth's resolution). */
const HOP = 1 / 30;
const SAMPLE_RATE = 32000;

export type BackdropMode = 'auto' | 'picture' | 'vault' | 'studio';

interface SceneSound {
  readonly buffer: AudioBuffer;
  readonly mouth: boolean[];
  readonly silences: Silence[];
}

interface Saved {
  readonly cast: Record<string, string>;
  readonly backdrop: BackdropMode;
}

@Component({
  selector: 'app-story-movie',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './story-movie.component.html',
  styleUrl: './story-movie.component.css',
})
export class StoryMovieComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly stories = inject(StoryAgentService);
  private readonly vault = inject(StudioVaultService);
  private readonly effects = inject(EffectsService);
  private readonly engine = new VisionEngine();

  readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');

  readonly runId = this.route.snapshot.paramMap.get('runId') ?? '';
  readonly run = signal<StoryRun | null>(null);
  readonly characters = signal<VaultCharacterDto[]>([]);
  readonly backgrounds = signal<VaultBackgroundDto[]>([]);
  readonly error = signal<string | null>(null);
  readonly status = signal('Loading the story…');
  readonly phase = signal<'loading' | 'preparing' | 'ready' | 'playing' | 'recording'>('loading');
  readonly progress = signal(0);
  readonly at = signal(0);
  readonly resultUrl = signal<string | null>(null);
  readonly resultExt = signal('webm');

  /** Story character → Vault character id ('' = heard, not seen). */
  readonly cast = signal<Record<string, string>>({});
  readonly backdropMode = signal<BackdropMode>('auto');
  readonly cameraMoves = signal(true);
  readonly depthLook = signal(true);
  readonly captions = signal(true);
  readonly sounds = signal(true);
  readonly music = signal(true);
  readonly musicVolume = signal(0.35);

  readonly drawable = computed(() => this.characters().filter((c) => c.closedMouthUrl || c.openMouthUrl));
  readonly scenes = computed<StoryScene[]>(() => this.run()?.script?.scenes ?? []);
  readonly wide = computed(() => this.run()?.brief.format !== 'Vertical');
  readonly devotional = computed(() => {
    const b = this.run()?.brief;
    return !!b && (b.mode === 'Scripture' || /devot|bhakti|granth|myth/i.test(`${b.genreId ?? ''} ${b.genreName ?? ''}`));
  });

  /** Everyone in the story who could be seen: the cast, then any other speaker or on-screen name. */
  readonly people = computed(() => {
    const script = this.run()?.script;
    const out: string[] = [];
    const add = (n: string | null | undefined) => {
      const name = n?.trim();
      if (name && normaliseName(name) !== NARRATOR && !out.some((o) => normaliseName(o) === normaliseName(name))) out.push(name);
    };
    for (const c of script?.cast ?? []) add(c.name);
    for (const s of script?.scenes ?? []) {
      for (const n of s.onScreen ?? []) add(n);
      for (const l of s.lines ?? []) add(l.speaker);
    }
    return out;
  });

  readonly movie = computed<MovieScene[]>(() => {
    const cast = this.cast();
    const valid = new Set(this.drawable().map((c) => c.id));
    const hasPuppet = (name: string) => valid.has(this.castOf(cast, name));
    this.soundsVersion();
    return planMovie(
      this.scenes(), hasPuppet,
      (s) => this.sceneSound.get(s.number)?.buffer.duration ?? s.audioSeconds ?? s.estimatedSeconds,
      (s) => this.sceneSound.get(s.number)?.silences ?? [],
      this.devotional(),
    );
  });
  readonly length = computed(() => movieLength(this.movie()));
  readonly unseen = computed(() => this.people().filter((p) => !this.cast()[p]));
  readonly sceneCount = computed(() => this.scenes().length);
  readonly voiced = signal(0);

  private audio: AudioContext | null = null;
  private readonly sceneSound = new Map<number, SceneSound>();
  /** Bumped when a scene's sound is decoded, so the plan picks up real durations and silences. */
  private readonly soundsVersion = signal(0);
  private readonly art = new Map<string, CharacterArt>();
  private readonly pictures = new Map<number, ImageBitmap>();
  private readonly vaultBackdrops = new Map<string, ImageBitmap>();
  private readonly sfx = new Map<DevotionalSfx, AudioBuffer>();
  private musicBuffer: AudioBuffer | null = null;
  private stopFlag = false;
  private recorded: Blob | null = null;

  constructor() {
    void this.load();
    // The preview redraws whenever a choice changes while nothing plays.
    effect(() => {
      this.cast(); this.backdropMode(); this.cameraMoves(); this.depthLook(); this.captions(); this.movie();
      if (this.phase() === 'ready') this.draw(this.at());
    });
    effect(() => {
      const r = this.run();
      if (r) localStorage.setItem(this.storageKey(), JSON.stringify({ cast: this.cast(), backdrop: this.backdropMode() } satisfies Saved));
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopFlag = true;
      void this.audio?.close();
      for (const a of this.art.values()) disposePuppet(a.figure?.puppet);
      for (const b of [...this.pictures.values(), ...this.vaultBackdrops.values()]) b.close();
      if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
    });
  }

  // ---- loading

  private async load(): Promise<void> {
    try {
      const [run, overview] = await Promise.all([
        firstValueFrom(this.stories.get(this.runId)),
        firstValueFrom(this.vault.overview()),
      ]);
      this.run.set(run);
      this.characters.set(overview.characters);
      this.backgrounds.set(overview.backgrounds);
      if (!run.script?.scenes.length) {
        this.error.set('This story has no script yet. Write or approve the script first.');
        return;
      }
      this.restore();
      this.phase.set('preparing');
      await this.prepare();
    } catch {
      this.error.set('Could not open this story.');
    }
  }

  /** The saved cast for this story, else each character matched to the Vault puppet named for them. */
  private restore(): void {
    let saved: Partial<Saved> = {};
    try {
      saved = JSON.parse(localStorage.getItem(this.storageKey()) ?? '{}') as Partial<Saved>;
    } catch {
      saved = {};
    }
    const ids = new Set(this.drawable().map((c) => c.id));
    const cast: Record<string, string> = {};
    for (const name of this.people()) {
      const kept = saved.cast?.[name];
      cast[name] = typeof kept === 'string' && (kept === '' || ids.has(kept)) ? kept : matchPuppet(name, this.drawable()) ?? '';
    }
    this.cast.set(cast);
    if (saved.backdrop && ['auto', 'picture', 'vault', 'studio'].includes(saved.backdrop)) this.backdropMode.set(saved.backdrop);
  }

  /** Decodes every scene's narration, the music and the devotional sounds, and loads the cast and pictures. */
  private async prepare(): Promise<void> {
    this.audio ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    const scenes = this.scenes();
    let done = 0;
    for (const s of scenes) {
      this.status.set(`Getting scene ${s.number} of ${scenes.length} ready…`);
      await Promise.all([this.loadSceneSound(s), this.loadPicture(s)]);
      this.progress.set(++done / scenes.length);
    }
    this.status.set('Bringing in the cast…');
    await this.loadCast();
    await Promise.all([this.loadMusic(), this.devotional() ? this.loadSfx() : Promise.resolve()]);
    await this.loadVaultBackdrops();
    this.progress.set(0);
    this.phase.set('ready');
    this.status.set('');
    this.draw(0);
  }

  private async loadSceneSound(s: StoryScene): Promise<void> {
    if (!s.hasAudio || this.sceneSound.has(s.number)) return;
    try {
      const blob = await firstValueFrom(this.stories.sceneAudio(this.runId, s.number));
      const buffer = await this.audio!.decodeAudioData(await blob.arrayBuffer());
      const rms = loudness(mono(buffer), buffer.sampleRate, HOP);
      this.sceneSound.set(s.number, { buffer, mouth: mouthFromLoudness(rms), silences: silencesIn(rms, HOP) });
      this.voiced.set(this.sceneSound.size);
      this.soundsVersion.update((v) => v + 1);
    } catch {
      // A scene without its narration plays silent for its estimated length.
    }
  }

  private async loadPicture(s: StoryScene): Promise<void> {
    if (!s.hasImage || this.pictures.has(s.number)) return;
    try {
      const blob = await firstValueFrom(this.stories.sceneImage(this.runId, s.number));
      this.pictures.set(s.number, await blobToBitmap(blob, false));
    } catch {
      // No picture: the scene falls back to a Vault background or the drawn room.
    }
  }

  /** Loads the puppets the cast uses (once each). */
  async loadCast(): Promise<void> {
    const wanted = new Set(Object.values(this.cast()).filter(Boolean));
    for (const id of wanted) {
      if (this.art.has(id)) continue;
      const c = this.characters().find((x) => x.id === id);
      if (!c) continue;
      const W = this.wide() ? 1280 : 720;
      const H = this.wide() ? 720 : 1280;
      this.art.set(id, await loadCharacterArt(c, (url, cut) => this.bitmap(url, cut), this.engine, W, H, this.art.size + 1));
    }
  }

  private async loadMusic(): Promise<void> {
    if (!this.run()?.music || this.musicBuffer) return;
    try {
      const blob = await firstValueFrom(this.stories.musicFile(this.runId));
      this.musicBuffer = await this.audio!.decodeAudioData(await blob.arrayBuffer());
    } catch {
      this.musicBuffer = null;
    }
  }

  /** The devotional pack from the Effects library (added to the library the first time). */
  private async loadSfx(): Promise<void> {
    try {
      let clips = await firstValueFrom(this.effects.list({ tag: 'devotional' }, true));
      if (clips.length < Object.keys(SFX_TAG).length) {
        await firstValueFrom(this.effects.importSfxPack({ genre: 'devotional' }));
        clips = await firstValueFrom(this.effects.list({ tag: 'devotional' }, true));
      }
      for (const [cue, tag] of Object.entries(SFX_TAG) as [DevotionalSfx, string][]) {
        const clip: EffectClip | undefined = clips.find((c) =>
          c.tags.some((t) => t.toLowerCase() === tag) && (!c.contentType || c.contentType.startsWith('audio')));
        if (!clip) continue;
        const res = await fetch(this.effects.contentUrl(clip.id), { cache: 'no-store' });
        if (res.ok) this.sfx.set(cue, await this.audio!.decodeAudioData(await res.arrayBuffer()));
      }
    } catch {
      // The movie plays without its devotional sounds.
    }
  }

  private async loadVaultBackdrops(): Promise<void> {
    for (const s of this.scenes()) {
      const bg = matchBackdrop(s.background ?? s.headline, this.backgrounds());
      if (!bg || this.vaultBackdrops.has(bg.assetId)) continue;
      const bitmap = await this.bitmap(bg.url);
      if (bitmap) this.vaultBackdrops.set(bg.assetId, bitmap);
    }
  }

  private async bitmap(url: string | null, cutOut = false): Promise<ImageBitmap | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    try {
      const res = await fetch(signed, { cache: 'no-store' });
      return res.ok ? await blobToBitmap(await res.blob(), cutOut) : null;
    } catch {
      return null;
    }
  }

  // ---- choices

  setCast(name: string, id: string): void {
    this.cast.update((c) => ({ ...c, [name]: id }));
    void this.loadCast().then(() => this.phase() === 'ready' && this.draw(this.at()));
  }

  characterName(id: string): string {
    return this.characters().find((c) => c.id === id)?.name ?? '';
  }

  // ---- drawing

  private draw(t: number): void {
    const ctx = this.canvas().nativeElement.getContext('2d');
    const now = sceneAt(this.movie(), t);
    if (!ctx || !now) return;
    const { scene, local, index } = now;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const stage: StageCharacter[] = [];
    scene.stage.forEach((name, i) => {
      const art = this.art.get(this.castOf(this.cast(), name));
      if (art) stage.push({ id: i + 1, art, size: 1 });
    });
    const backdrop = this.backdropFor(scene, stage.length > 0);
    const sound = this.sceneSound.get(scene.number);
    const mouthOpen = sound ? sound.mouth[Math.floor(local / HOP)] ?? false : Math.floor(local * 7) % 2 === 0;
    drawCartoonFrame({
      ctx, t: local, timeline: scene.timeline, stage, mouthOpen,
      background: backdrop ? 'vault' : 'studio', backdrop, banner: null,
      camera: this.cameraMoves(), depth: this.depthLook(),
      // Nobody on stage: a slow push over the picture, so a narrated scene still moves.
      cameraOverride: stage.length === 0 && this.cameraMoves() ? kenBurns(local, scene.duration, W, H, index) : null,
    });
    if (this.captions()) this.drawCaption(ctx, scene, local, W, H);
    const dip = cutDip(this.movie(), t);
    if (dip > 0) {
      ctx.fillStyle = `rgba(0,0,0,${dip.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /**
   * The picture behind a scene. Auto: with characters on stage, a Vault background of the scene's
   * place (the scene's own picture already shows its people); else the scene's own picture.
   */
  private backdropFor(scene: MovieScene, peopleOnStage: boolean): ImageBitmap | null {
    const mode = this.backdropMode();
    if (mode === 'studio') return null;
    const s = this.scenes().find((x) => x.number === scene.number);
    const picture = this.pictures.get(scene.number) ?? null;
    const bg = s ? matchBackdrop(s.background ?? s.headline, this.backgrounds()) : null;
    const vaultPicture = bg ? this.vaultBackdrops.get(bg.assetId) ?? null : null;
    if (mode === 'picture') return picture ?? vaultPicture;
    if (mode === 'vault') return vaultPicture;
    return peopleOnStage ? vaultPicture ?? picture : picture ?? vaultPicture;
  }

  /** The line being said, at the bottom, in the story's own words. */
  private drawCaption(ctx: CanvasRenderingContext2D, scene: MovieScene, local: number, W: number, H: number): void {
    const line = scene.timeline.lines.find((l) => local >= l.start && local < l.end)?.line;
    const text = line?.text.trim();
    if (!text) return;
    const size = Math.round(Math.min(W, H) * 0.045);
    ctx.save();
    ctx.font = `700 ${size}px "Nirmala UI", "Noto Sans Devanagari", "Segoe UI", "Noto Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const charW = Math.max(1, ctx.measureText('abcdefghijklmnopqrstuvwxyz').width / 26);
    const lines = wrapTitle(text, Math.max(12, Math.floor((W * 0.86) / (charW * 1.05))), 2);
    const lineH = size * 1.3;
    const bottom = H * 0.95;
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.22;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.fillStyle = '#ffffff';
    lines.forEach((l, i) => {
      const y = bottom - (lines.length - 1 - i) * lineH - lineH / 2;
      ctx.strokeText(l, W / 2, y, W * 0.92);
      ctx.fillText(l, W / 2, y, W * 0.92);
    });
    ctx.restore();
  }

  // ---- playing and recording

  async play(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.phase.set('playing');
    const from = this.at() >= this.length() - 0.1 ? 0 : this.at();
    await this.perform(from, null);
    if (this.phase() === 'playing') this.phase.set('ready');
  }

  stop(): void {
    this.stopFlag = true;
  }

  async record(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.phase.set('recording');
    if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
    this.resultUrl.set(null);
    const audio = this.audio!;
    const sink = audio.createMediaStreamDestination();
    const stream = this.canvas().nativeElement.captureStream(30);
    for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
    this.draw(0);
    rec.start(250);
    try {
      await this.perform(0, sink);
    } finally {
      if (rec.state !== 'inactive') rec.stop();
      await stopped;
    }
    const type = rec.mimeType || 'video/webm';
    this.recorded = new Blob(chunks, { type });
    this.resultExt.set(type.includes('mp4') ? 'mp4' : 'webm');
    this.resultUrl.set(URL.createObjectURL(this.recorded));
    this.phase.set('ready');
  }

  get fileName(): string {
    const title = (this.run()?.title ?? 'story').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'story';
    return `${title}-2d-movie.${this.resultExt()}`;
  }

  /** Plays the movie's sound from `from` and draws each frame on its clock, until the end or a stop. */
  private async perform(from: number, sink: MediaStreamAudioDestinationNode | null): Promise<void> {
    const audio = this.audio!;
    await audio.resume();
    this.stopFlag = false;
    const out = audio.createGain();
    out.connect(audio.destination);
    if (sink) out.connect(sink);
    const t0 = audio.currentTime + 0.1;
    const sources: AudioScheduledSourceNode[] = [];
    const movie = this.movie();
    const end = this.length();

    for (const scene of movie) {
      const sound = this.sceneSound.get(scene.number);
      if (sound && scene.start + sound.buffer.duration > from) {
        const src = audio.createBufferSource();
        src.buffer = sound.buffer;
        src.connect(out);
        const offset = Math.max(0, from - scene.start);
        src.start(t0 + Math.max(0, scene.start - from), offset);
        sources.push(src);
      }
      const cue = scene.sfx ? this.sfx.get(scene.sfx) : undefined;
      if (this.sounds() && cue && scene.start >= from) {
        const src = audio.createBufferSource();
        src.buffer = cue;
        const g = audio.createGain();
        g.gain.value = 0.55;
        src.connect(g).connect(out);
        src.start(t0 + scene.start - from);
        sources.push(src);
      }
    }
    if (this.music() && this.musicBuffer) {
      const src = audio.createBufferSource();
      src.buffer = this.musicBuffer;
      src.loop = true;
      const g = audio.createGain();
      this.duckMusic(g.gain, movie, from, t0);
      src.connect(g).connect(out);
      src.start(t0, from % this.musicBuffer.duration);
      sources.push(src);
    }

    const now = () => from + Math.max(0, audio.currentTime - t0);
    let handle = 0;
    try {
      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = now();
          if (this.stopFlag || t >= end) {
            resolve();
            return;
          }
          this.draw(t);
          this.at.set(t);
          this.progress.set(end ? t / end : 0);
          handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
      });
    } finally {
      cancelAnimationFrame(handle);
      for (const s of sources) {
        try { s.stop(); } catch { /* already ended */ }
        s.disconnect();
      }
      out.disconnect();
      if (now() >= end) this.at.set(0);
    }
  }

  /** The music sits low under the narration and comes up between scenes with no voice. */
  private duckMusic(gain: AudioParam, movie: readonly MovieScene[], from: number, t0: number): void {
    const vol = this.musicVolume();
    const under = vol * 0.35;
    gain.setValueAtTime(under, t0);
    for (const scene of movie) {
      const voiced = this.sceneSound.has(scene.number);
      const at = scene.start - from;
      if (at + scene.duration <= 0) continue;
      gain.linearRampToValueAtTime(voiced ? under : vol, t0 + Math.max(0, at) + 0.3);
      gain.setValueAtTime(voiced ? under : vol, t0 + Math.max(0, at + scene.duration - 0.3));
    }
  }

  seek(t: number): void {
    if (this.phase() !== 'ready') return;
    this.at.set(Math.max(0, Math.min(this.length(), t)));
    this.draw(this.at());
  }

  // ---- helpers

  private castOf(cast: Record<string, string>, name: string): string {
    const key = normaliseName(name);
    const hit = Object.entries(cast).find(([n]) => normaliseName(n) === key);
    return hit?.[1] ?? '';
  }

  private storageKey(): string {
    return `story-movie:${this.runId}`;
  }

  clock(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}
