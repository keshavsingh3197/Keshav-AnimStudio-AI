import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, BrandChannel } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { StudioVaultService, VaultBackgroundDto, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { VisionEngine } from '../live-camera/vision-engine';
import { readFaces, seekTo } from './cartoon-analyze';
import { CastPick, autoCast, castOrder, recast } from './cartoon-cast';
import { cutOutWhite, hasWhiteBackdrop } from './cartoon-cutout';
import { CartoonBackground, CharacterArt, drawCartoonFrame } from './cartoon-draw';
import { titleFromFileName } from './cartoon-layout';
import { disposeFigure, rigCharacter } from './cartoon-rig';
import { SceneSuggestion, backgroundName, backgroundPrompt, blankedFrame, pickBackground } from './cartoon-scene';
import { FaceTrack, buildFaceTracks, busiestMoment } from './cartoon-track';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';

interface MotionCopyExportResponse {
  renderJobId: string;
  automationPostId: string | null;
  width: number;
  height: number;
  durationSeconds: number;
}

type Phase = 'idle' | 'analysing' | 'ready' | 'rendering' | 'done';
type SceneState = 'idle' | 'reading' | 'matched' | 'missing' | 'unavailable' | 'creating';

const OUT_W = 720;
const OUT_H = 1280;
const DEFAULT_TAGLINE = 'Wait for End 😂🤣';

/**
 * Video → Cartoon: upload a video, and the people in it are replaced by the channel's cartoon cast,
 * talking whenever the real person talks, over the original sound. Everything runs in the browser
 * (face model + canvas + recorder); only the finished video is uploaded, through Motion Copy's export.
 */
@Component({
  selector: 'app-video-cartoon',
  standalone: true,
  imports: [FormsModule, RouterLink, AiLabNavComponent],
  templateUrl: './video-cartoon.component.html',
  styleUrl: './video-cartoon.component.css',
})
export class VideoCartoonComponent {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly vault = inject(StudioVaultService);
  private readonly engine = new VisionEngine();

  private readonly source = viewChild.required<ElementRef<HTMLVideoElement>>('source');
  private readonly stage = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');

  readonly channels = signal<BrandChannel[]>([]);
  readonly channelId = signal<string | null>(null);
  readonly characters = signal<VaultCharacterDto[]>([]);
  readonly backgrounds = signal<VaultBackgroundDto[]>([]);

  readonly phase = signal<Phase>('idle');
  readonly status = signal('');
  readonly error = signal<string | null>(null);
  readonly progress = signal(0);
  readonly fileName = signal<string | null>(null);

  readonly tracks = signal<FaceTrack[]>([]);
  readonly picks = signal<CastPick[]>([]);
  readonly duration = signal(0);
  readonly previewT = signal(0);

  readonly background = signal<CartoonBackground>('blur');
  readonly backdropId = signal<string | null>(null);
  readonly showBanner = signal(true);
  readonly title = signal('');
  readonly tagline = signal(DEFAULT_TAGLINE);

  /** What the scene step found: the place, and whether the vault has a background for it. */
  readonly scene = signal<SceneSuggestion | null>(null);
  readonly sceneState = signal<SceneState>('idle');
  /** True when the pose model followed the people's bodies (arms and legs move with them). */
  readonly bodiesTracked = signal(false);
  readonly riggedCount = signal(0);

  readonly resultUrl = signal<string | null>(null);
  readonly resultExt = signal('webm');
  readonly exporting = signal(false);
  readonly exported = signal<string | null>(null);
  readonly sendToAutoPost = signal(true);

  /** Characters that can be drawn: they have at least one mouth picture. */
  readonly drawable = computed(() => this.characters().filter((c) => c.closedMouthUrl || c.openMouthUrl));
  readonly channel = computed(() => this.channels().find((c) => c.id === this.channelId()) ?? null);
  readonly order = computed(() => castOrder(this.channel()?.cast ?? [], this.drawable()));
  readonly usingChannelCast = computed(() => {
    const cast = this.channel()?.cast ?? [];
    const drawable = new Set(this.drawable().map((c) => c.id));
    return cast.some((m) => drawable.has(m.vaultCharacterId));
  });
  /** The characters offered in the cast pickers: the channel's cast, or every drawable one when it has none. */
  readonly offered = computed(() => {
    const byId = new Map(this.drawable().map((c) => [c.id, c]));
    return this.order().map((id) => byId.get(id)).filter((c): c is VaultCharacterDto => !!c);
  });
  readonly mainId = computed(() => this.order()[0] ?? null);
  readonly busy = computed(() => this.phase() === 'analysing' || this.phase() === 'rendering');

  private videoUrl: string | null = null;
  private recordedBlob: Blob | null = null;
  private readonly art = new Map<string, CharacterArt>();
  private readonly backdrops = new Map<string, ImageBitmap>();
  private cancelled = false;
  private audio: AudioContext | null = null;
  private audioSource: MediaElementAudioSourceNode | null = null;

  constructor() {
    this.vault.overview().subscribe({
      next: (o) => {
        this.characters.set(o.characters);
        this.backgrounds.set(o.backgrounds);
      },
      error: () => this.error.set('Could not load your Creative Vault characters.'),
    });
    this.api.listBrandChannels().subscribe({
      next: (channels) => {
        this.channels.set(channels);
        this.channelId.set((channels.find((c) => c.isComedyChannel) ?? channels[0])?.id ?? null);
      },
      error: () => { /* signed out or offline: the vault characters are used without a channel */ },
    });

    inject(DestroyRef).onDestroy(() => {
      this.cancelled = true;
      if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
      if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
      for (const a of this.art.values()) { a.closed?.close(); a.open?.close(); disposeFigure(a.figure); }
      for (const b of this.backdrops.values()) b.close();
      void this.audio?.close();
    });
  }

  characterName(id: string | null): string {
    return this.characters().find((c) => c.id === id)?.name ?? 'No character';
  }

  thumb(c: VaultCharacterDto): string | null {
    return this.vault.assetUrl(c.closedMouthUrl ?? c.openMouthUrl);
  }

  pickChannel(id: string): void {
    this.channelId.set(id || null);
    if (this.tracks().length) this.applyAutoCast();
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      this.error.set('Choose a video file (MP4 or WebM).');
      return;
    }
    if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
    this.videoUrl = URL.createObjectURL(file);
    this.fileName.set(file.name);
    if (!this.title()) this.title.set(titleFromFileName(file.name));
    this.resetResult();
    void this.analyse();
  }

  /** Reads every face in the video, follows each person, and casts the channel's characters automatically. */
  async analyse(): Promise<void> {
    if (!this.videoUrl || this.busy()) return;
    this.error.set(null);
    this.phase.set('analysing');
    this.progress.set(0);
    this.tracks.set([]);
    this.picks.set([]);
    this.cancelled = false;

    try {
      const video = this.source().nativeElement;
      video.src = this.videoUrl;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('This video could not be read. Try an MP4 or WebM file.'));
      });
      if (!video.videoWidth) throw new Error('This file has no picture. Upload a video with people in it.');
      this.duration.set(video.duration || 0);

      this.status.set('Loading the face and body models…');
      await this.engine.load();
      let bodies = true;
      try {
        await this.engine.loadMotion();
      } catch {
        // Without the body model the characters still talk and blink; their arms and legs move by themselves.
        bodies = false;
      }

      this.status.set('Finding everyone in the video, their faces and their bodies…');
      const frames = await readFaces(
        video,
        (v) => {
          const faces = this.engine.detect(v, { mask: false, motion: false })?.faces;
          if (!faces) return null;
          return { faces, bodies: bodies ? this.engine.detectBodies(v) ?? [] : [] };
        },
        { onProgress: (p) => this.progress.set(p), isCancelled: () => this.cancelled },
      );
      if (this.cancelled) {
        this.phase.set('idle');
        this.status.set('Stopped.');
        return;
      }

      const tracks = buildFaceTracks(frames, { aspect: video.videoWidth / Math.max(1, video.videoHeight) });
      this.bodiesTracked.set(tracks.some((t) => t.samples.some((s) => s.body)));
      this.tracks.set(tracks);
      if (tracks.length === 0) {
        this.phase.set('idle');
        this.error.set('No faces were found. Characters are placed on faces, so use a video where people face the camera.');
        return;
      }
      this.applyAutoCast();
      // Preview where the most people are on screen together.
      this.previewT.set(busiestMoment(tracks, this.duration()));
      await this.readScene();
      this.phase.set('ready');
      this.status.set(`Found ${tracks.length} ${tracks.length === 1 ? 'person' : 'people'}. Check the cast and background, then render.`);
      await this.redrawPreview();
    } catch (err) {
      this.phase.set('idle');
      this.error.set(this.engine.error ?? (err instanceof Error ? err.message : 'The video could not be analysed.'));
    }
  }

  /**
   * Works out where the video takes place from one frame (people blanked out first) and puts the
   * cast in the vault background for it. With none in the vault, the page offers to create one.
   */
  private async readScene(): Promise<void> {
    this.scene.set(null);
    this.sceneState.set('reading');
    this.status.set('Looking at where the video takes place…');
    try {
      const video = this.source().nativeElement;
      await seekTo(video, Math.min(this.previewT(), Math.max(0, this.duration() - 0.05)));
      const frame = await blankedFrame(video, this.engine.detect(video, { mask: true, motion: false })?.mask ?? null);
      if (!frame) {
        this.sceneState.set('unavailable');
        return;
      }
      const form = new FormData();
      form.append('frame', frame, 'scene.jpg');
      const res = await firstValueFrom(
        this.http.post<ApiResponse<SceneSuggestion>>(`${environment.apiUrl}/api/studio-vault/backgrounds/read-scene`, form),
      );
      const scene = res.data ?? null;
      this.scene.set(scene);
      if (!scene?.available || !scene.setting) {
        this.sceneState.set('unavailable');
        return;
      }
      const match = pickBackground(this.backgrounds(), scene.setting, this.characterName(this.mainId()));
      if (match) {
        this.backdropId.set(match.assetId);
        this.background.set('vault');
        this.sceneState.set('matched');
      } else {
        this.sceneState.set('missing');
      }
    } catch {
      // Signed out, offline or no vision AI: the soft original background is kept.
      this.sceneState.set('unavailable');
    }
  }

  /** Creates a 2D cartoon background for the scene in the Creative Vault and uses it. */
  async createSceneBackground(): Promise<void> {
    const scene = this.scene();
    if (!scene?.setting || this.sceneState() === 'creating') return;
    this.sceneState.set('creating');
    this.error.set(null);
    const main = this.mainId() ? this.characterName(this.mainId()) : null;
    try {
      const created = await firstValueFrom(this.vault.generateBackground({
        name: backgroundName(scene, main),
        setting: scene.setting,
        timeOfDay: scene.timeOfDay ?? undefined,
        format: 'Vertical',
        moodTone: 'Comedy',
        prompt: backgroundPrompt(scene),
        negativePrompt: 'people, person, characters, animals, text, letters, watermark, logo, photo, 3D render',
      }));
      this.backgrounds.update((list) => [created, ...list]);
      this.backdropId.set(created.assetId);
      this.background.set('vault');
      this.sceneState.set('matched');
      await this.redrawPreview();
    } catch (err: unknown) {
      this.sceneState.set('missing');
      this.error.set((err as { error?: { message?: string } })?.error?.message
        ?? 'Could not create the background. Image AI may not be set up, or you are signed out.');
    }
  }

  sceneBackgroundName(): string | null {
    return this.backgrounds().find((b) => b.assetId === this.backdropId())?.name ?? null;
  }

  applyAutoCast(): void {
    this.picks.set(autoCast(this.tracks(), this.order()));
    void this.redrawPreview();
  }

  setPick(trackId: number, characterId: string): void {
    this.picks.set(recast(this.picks(), trackId, characterId || null));
    void this.redrawPreview();
  }

  pickFor(trackId: number): string {
    return this.picks().find((p) => p.trackId === trackId)?.characterId ?? '';
  }

  setBackground(mode: CartoonBackground): void {
    this.background.set(mode);
    if (mode === 'vault' && !this.backdropId()) this.backdropId.set(this.backgrounds()[0]?.assetId ?? null);
    void this.redrawPreview();
  }

  setBackdrop(id: string): void {
    this.backdropId.set(id || null);
    void this.redrawPreview();
  }

  setPreviewT(t: number): void {
    this.previewT.set(t);
    void this.redrawPreview();
  }

  refreshPreview(): void {
    void this.redrawPreview();
  }

  stop(): void {
    this.cancelled = true;
  }

  /** Draws one still frame of the cartoon at the preview time, so the cast and look can be checked before rendering. */
  async redrawPreview(): Promise<void> {
    if (this.phase() !== 'ready') return;
    try {
      await this.loadArt();
      const video = this.source().nativeElement;
      await seekTo(video, Math.min(this.previewT(), Math.max(0, this.duration() - 0.05)));
      this.drawAt(video.currentTime);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Could not draw the preview.');
    }
  }

  /** Plays the video once in real time, drawing the cartoon and recording it with the original sound. */
  async render(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.error.set(null);
    this.resetResult();
    this.cancelled = false;
    this.phase.set('rendering');
    this.progress.set(0);
    this.status.set('Rendering with the original sound… (it plays through once)');

    const video = this.source().nativeElement;
    const canvas = this.stage().nativeElement;
    let recorder: MediaRecorder | null = null;
    let sink: MediaStreamAudioDestinationNode | null = null;
    let handle = 0;

    try {
      await this.loadArt();
      this.audio ??= new AudioContext();
      await this.audio.resume();
      this.audioSource ??= this.audio.createMediaElementSource(video);
      sink = this.audio.createMediaStreamDestination();
      this.audioSource.connect(sink);
      // Also to the speakers, so the render can be heard while it records.
      this.audioSource.connect(this.audio.destination);

      const stream = canvas.captureStream(30);
      for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
      recorder = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()));

      await seekTo(video, 0);
      video.muted = false;
      video.playbackRate = 1;
      this.drawAt(0);
      rec.start(250);

      await new Promise<void>((resolve, reject) => {
        const finish = () => {
          video.removeEventListener('ended', finish);
          cancelAnimationFrame(handle);
          video.pause();
          resolve();
        };
        video.addEventListener('ended', finish);
        const tick = () => {
          if (this.cancelled) {
            finish();
            return;
          }
          this.drawAt(video.currentTime);
          if (video.duration) this.progress.set(Math.min(1, video.currentTime / video.duration));
          handle = requestAnimationFrame(tick);
        };
        video.play().then(() => (handle = requestAnimationFrame(tick)), (err: unknown) => {
          video.removeEventListener('ended', finish);
          reject(err instanceof Error ? err : new Error('The video could not be played.'));
        });
      });

      if (rec.state !== 'inactive') rec.stop();
      await stopped;
      if (this.cancelled) {
        this.phase.set('ready');
        this.status.set('Stopped.');
        return;
      }

      const type = rec.mimeType || 'video/webm';
      this.recordedBlob = new Blob(chunks, { type });
      this.resultExt.set(type.includes('mp4') ? 'mp4' : 'webm');
      this.resultUrl.set(URL.createObjectURL(this.recordedBlob));
      this.phase.set('done');
      this.status.set('Done! Watch it below, download it, or save it to the Studio and Auto-Post.');
    } catch (err) {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      this.phase.set('ready');
      this.error.set(err instanceof Error ? err.message : 'Rendering failed.');
    } finally {
      cancelAnimationFrame(handle);
      if (sink && this.audioSource) {
        try { this.audioSource.disconnect(); } catch { /* already disconnected */ }
      }
      video.muted = true;
    }
  }

  backToCast(): void {
    this.resetResult();
    this.phase.set('ready');
    void this.redrawPreview();
  }

  /** Saves the render to the Studio (as an MP4) and, when ticked, queues it in the channel's Auto-Post. */
  async save(): Promise<void> {
    const blob = this.recordedBlob;
    if (!blob || this.exporting()) return;
    this.exporting.set(true);
    this.error.set(null);
    this.exported.set(null);
    try {
      const title = this.title().trim() || 'Cartoon Comedy #Shorts';
      const form = new FormData();
      form.append('file', blob, `video-cartoon.${this.resultExt()}`);
      form.append('title', title);
      form.append('description', `${title}\n\n#Cartoon #Comedy #Shorts`);
      form.append('tags', 'Cartoon,Comedy,Funny,Shorts,Animation');
      form.append('sendToAutoPost', String(this.sendToAutoPost()));
      form.append('width', String(OUT_W));
      form.append('height', String(OUT_H));
      const channelId = this.channelId();
      if (channelId) form.append('targetChannelId', channelId);

      const res = await firstValueFrom(
        this.http.post<ApiResponse<MotionCopyExportResponse>>(`${environment.apiUrl}/api/motion-copy/export`, form),
      );
      const data = res.data;
      if (!data) throw new Error('The server did not confirm the save.');
      this.exported.set(`Saved ${data.width}×${data.height} MP4 (${Math.round(data.durationSeconds)}s)`
        + (data.automationPostId ? ' and queued in Auto-Post.' : '.'));
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message
        ?? 'Could not save to the Studio. Make sure you are signed in.';
      this.error.set(msg);
    } finally {
      this.exporting.set(false);
    }
  }

  private drawAt(t: number): void {
    const canvas = this.stage().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const backdropId = this.backdropId();
    drawCartoonFrame({
      ctx,
      video: this.source().nativeElement,
      t,
      tracks: this.tracks(),
      picks: this.picks(),
      art: this.art,
      background: this.background(),
      backdrop: backdropId ? this.backdrops.get(backdropId) ?? null : null,
      banner: this.showBanner() ? { title: this.title(), tagline: this.tagline() } : null,
    });
  }

  /**
   * Fetches the pictures of the cast characters (and the chosen background) once each, and rigs each
   * character so its arms and legs can move.
   */
  private async loadArt(): Promise<void> {
    const wanted = new Set(this.picks().map((p) => p.characterId).filter((id): id is string => !!id));
    for (const id of wanted) {
      if (this.art.has(id)) continue;
      const c = this.characters().find((x) => x.id === id);
      if (!c) continue;
      const [closed, open] = await Promise.all([this.bitmap(c.closedMouthUrl, true), this.bitmap(c.openMouthUrl, true)]);
      const base = closed ?? open;
      let figure = null;
      if (base) {
        try {
          await this.engine.loadMotion();
          figure = rigCharacter(base, closed && open ? open : null, this.engine, OUT_W, OUT_H);
        } catch {
          figure = null;
        }
      }
      this.art.set(id, { closed, open, figure, seed: this.art.size + 1 });
    }
    this.riggedCount.set([...wanted].filter((id) => this.art.get(id)?.figure?.rig).length);
    const bg = this.backgrounds().find((b) => b.assetId === this.backdropId());
    if (this.background() === 'vault' && bg && !this.backdrops.has(bg.assetId)) {
      const bitmap = await this.bitmap(bg.url);
      if (bitmap) this.backdrops.set(bg.assetId, bitmap);
    }
  }

  /**
   * Loads a picture through the app's HTTP client, so the canvas stays readable for recording.
   * Character pictures (`cutOut`) generated on white get that white made transparent.
   */
  private async bitmap(url: string | null, cutOut = false): Promise<ImageBitmap | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    try {
      const blob = await firstValueFrom(this.http.get(signed, { responseType: 'blob' }));
      const bitmap = await createImageBitmap(blob);
      if (!cutOut) return bitmap;
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return bitmap;
      ctx.drawImage(bitmap, 0, 0);
      const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      if (!hasWhiteBackdrop(pixels.data, pixels.width, pixels.height)) return bitmap;
      cutOutWhite(pixels.data, pixels.width, pixels.height);
      bitmap.close();
      return await createImageBitmap(pixels);
    } catch {
      return null;
    }
  }

  private resetResult(): void {
    if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
    this.resultUrl.set(null);
    this.recordedBlob = null;
    this.exported.set(null);
  }
}

