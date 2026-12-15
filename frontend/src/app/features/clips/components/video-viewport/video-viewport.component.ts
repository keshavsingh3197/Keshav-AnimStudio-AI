import {
  Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren, computed, effect, inject, signal, untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonitorEraseRegion, MonitorFrameMedia, MonitorTextBlock, StudioStateService } from '../../services/studio-state.service';
import { FrameImage, TEXT_REFERENCE_SHORT_SIDE, hexToRgba, parseAccentRuns } from '../../services/text-overlay-layout';
import { erasePatchOrigin } from '../../services/erase-geometry';
import { watermarkMarkStyle } from '../../../../shared/watermark-preview.component';
import { ERASE_DEFAULT_STRENGTH } from '../../../../core/models/api.models';
import { MusicTrackRow, isCutEffectTrack, isVoiceoverTrack } from '../../models/clip-studio.models';
import { cameraTransformCentered, lookFilter } from '../../services/cinematic-image';
import { transitionPreviewFrame } from '../../services/transition-preview';
import { CelebrationCue, CelebrationLayerComponent } from '../celebration/celebration-layer.component';
import { StudioEnglishTextPipe, StudioTextPipe, ui } from '../../i18n/studio-text.pipe';

/** Longest the playhead waits for the media it follows to load before going on without it. */
const MAX_STALL_MS = 4000;

/** Actually playing: started, not seeking, and with enough data to keep going. */
function isRunning(el: HTMLMediaElement): boolean {
  return !el.paused && !el.seeking && !el.ended && el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
}

@Component({
  selector: 'app-video-viewport',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, CommonModule, FormsModule, CelebrationLayerComponent],
  templateUrl: './video-viewport.component.html',
  styleUrls: ['./video-viewport.component.css'],
})
export class VideoViewportComponent implements OnInit, OnDestroy {
  readonly state = inject(StudioStateService);
  readonly accentRuns = parseAccentRuns;

  /** Every celebration on a visible FX1; the layer works out which are playing each frame. */
  readonly celebrationCues = computed<CelebrationCue[]>(() => !this.state.isTrackVisible('FX1') ? [] : this.state.itemsForTrack('FX1')
    .filter((it) => it.type === 'celebration')
    .map((it) => ({ id: it.id, kind: it.src, settings: it.celebration, start: it.startTime, duration: it.duration })));

  /** The playhead signal is throttled during playback; particles read the exact time. */
  readonly monitorClock = (): number => (this.state.isPlaying() ? this.state.getCurrentTimeExact() : this.state.currentTime());

  // Guardrail 1: DOM References Isolated strictly in Viewport
  @ViewChild('videoMonitorA') videoMonitorARef?: ElementRef<HTMLVideoElement>;
  @ViewChild('videoMonitorB') videoMonitorBRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('overlayVideoMonitor') overlayVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('bgMusicAudio') bgMusicAudioRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('clipSoundAudio') clipSoundAudioRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('voiceoverAudio') voiceoverAudioRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('effectAudio') effectAudioRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('monitorContainer') monitorContainerRef?: ElementRef<HTMLElement>;
  @ViewChild('endCardVideo') endCardVideoRef?: ElementRef<HTMLVideoElement>;

  /** Playback has run past the last thing on the timeline into the end card. */
  readonly endCardActive = computed(() =>
    this.state.endCardPlaysInPreview() && this.state.currentTime() >= this.state.endCardStartSeconds() - 1e-3);

  // Dual-layer ping-pong state
  readonly activeLayer = signal<'A' | 'B'>('A');
  readonly liveTransitionActive = signal<boolean>(false);
  readonly liveTransitionType = signal<string>('Dissolve');
  readonly liveTransitionProgress = signal(0);
  readonly monitorImages = signal<Record<'A' | 'B', string | null>>({ A: null, B: null });
  readonly monitorLayers = ['A', 'B'] as const;

  private loadedClipIdA: string | null = null;
  private loadedClipIdB: string | null = null;
  private loadedMusicAssetId: string | null = null;
  private loadedVoiceoverAssetId: string | null = null;
  private loadedEffectAssetId: string | null = null;
  private loadedClipSoundAssetId: string | null = null;
  private animFrameId: number | null = null;
  private lastTickMs = 0;
  private lastPlayedClipIndex: number | null = null;
  private lastPrefetchSec = -1;
  private readonly prefetchedAssetIds = new Set<string>();

  /** When the media leading the clock started waiting to load, and which source that was. */
  private stallStartMs: number | null = null;
  private stallSource: string | null = null;
  /** True while the playhead is held for media that is still loading, shown as a spinner. */
  readonly buffering = signal(false);
  /** When each player was last re-seeked during playback, so a late one is not re-seeked every frame. */
  private readonly lastSeekMs = new WeakMap<HTMLMediaElement, number>();

  /** The still's camera this frame, from the exact playhead rather than the 10fps signal. */
  readonly shotCamera = signal('');
  private shotFrameId: number | null = null;

  constructor() {
    // A still with a camera move: follow the exact playhead every frame while it is on screen.
    effect(() => {
      const shot = this.state.monitorShot();
      untracked(() => {
        if (shot?.shot.motion && shot.shot.motion !== 'none') this.startShotLoop();
        else this.stopShotLoop();
      });
    });

    // React to Seek Requests
    effect(() => {
      const req = this.state.seekRequest();
      if (req) {
        untracked(() => this.syncSeek(req.time));
      }
    });

    // React to Play/Pause
    effect(() => {
      const playing = this.state.isPlaying();
      untracked(() => {
        if (playing) {
          this.startPlaybackLoop();
        } else {
          this.pausePlayback();
        }
      });
    });

    // The end card's own player follows play/pause, seeks and its arrival on screen.
    effect(() => {
      this.endCardActive();
      this.state.isPlaying();
      this.state.endCardMedia();
      untracked(() => setTimeout(() => this.syncEndCard(this.state.getCurrentTimeExact(), true)));
    });

    // React to Playback Speed
    effect(() => {
      const speed = this.state.playbackSpeed();
      untracked(() => this.updatePlaybackSpeed(speed));
    });

    // React to Volume & Mute Changes (Live acoustic feedback for video and audio sliders)
    effect(() => {
      this.state.monitorVolume();
      this.state.isMonitorMuted();
      this.state.trackV1Volume();
      this.state.trackA1Volume();
      this.state.trackA2Volume();
      this.state.isTrackMuted('V1');
      this.state.isTrackMuted('A1');
      this.state.isTrackMuted('A2');
      this.state.clipSounds();
      this.state.musicTracks();
      this.state.projectOverlapRule();
      this.state.duckLevel();

      untracked(() => {
        this.syncMediaElements(this.state.isPlaying());
      });
    });

    // Patch / Brand / Clean erase boxes are painted from the footage; start painting once their
    // canvases are in the DOM. The loop stops by itself when the last one goes.
    effect(() => {
      const patched = this.state.monitorEraseRegions()
        .some((m) => m.region.style === 'Patch' || m.region.style === 'Brand' || m.region.style === 'Clean');
      if (patched) untracked(() => setTimeout(() => this.schedulePatchPaint()));
    });

    // Frame video layers follow the playhead: played along while playing, parked on the
    // exact frame while paused. Checked after the DOM has the new data-at values.
    effect(() => {
      const hasVideo = this.state.monitorFrameImages().some((l) => l.kind === 'video');
      const playing = this.state.isPlaying();
      if (hasVideo) untracked(() => requestAnimationFrame(() => this.syncFrameVideos(playing)));
    });

    // React to Schedule or Clip Layout changes while paused to render current frame
    effect(() => {
      const sched = this.state.clipSchedule();
      const playing = this.state.isPlaying();
      if (!playing && sched.length > 0) {
        untracked(() => this.syncMediaElements(false));
      }
    });
  }

  private startShotLoop(): void {
    if (this.shotFrameId !== null) return;
    const tick = () => {
      const shot = this.state.monitorShot();
      if (!shot || shot.shot.motion === 'none') {
        this.shotFrameId = null;
        this.shotCamera.set('');
        return;
      }
      const t = Math.max(0, this.state.getCurrentTimeExact() - shot.start);
      const p = shot.duration > 0 ? t / shot.duration : 0;
      const camera = cameraTransformCentered(shot.shot, p, t);
      if (camera !== this.shotCamera()) this.shotCamera.set(camera);
      this.shotFrameId = requestAnimationFrame(tick);
    };
    this.shotFrameId = requestAnimationFrame(tick);
  }

  private stopShotLoop(): void {
    if (this.shotFrameId !== null) cancelAnimationFrame(this.shotFrameId);
    this.shotFrameId = null;
    this.shotCamera.set('');
  }

  /** A V1 picture clip's transform with its camera move applied inside the clip's own framing. */
  shotTransform(base: string): string {
    const camera = this.state.monitorShot() ? this.shotCamera() : '';
    if (!camera) return base;
    return base === 'none' || !base ? camera : `${base} ${camera}`;
  }

  /** The monitor's colour filter followed by the still's grade. */
  shotFilter(base: string): string {
    const look = lookFilter(this.state.monitorShot()?.shot.look ?? 'none');
    if (look === 'none') return base;
    return base === 'none' || !base ? look : `${base} ${look}`;
  }

  ngOnInit(): void {
    // Initial sync
    setTimeout(() => {
      this.syncMediaElements(false);
    }, 50);
  }

  ngOnDestroy(): void {
    this.stopShotLoop();
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.patchFrameId !== null) {
      cancelAnimationFrame(this.patchFrameId);
      this.patchFrameId = null;
    }
    this.pauseAllMedia();
  }

  // Playback Loop Implementation
  //
  // One clock drives the preview. It follows the media that is actually sounding - the V1
  // video, or where there is none (sound only, pictures, titles) the audio track under the
  // playhead - and holds while that media loads or seeks, so picture and sound start together.
  // Only where nothing plays at all does it run on the wall clock. Every other player follows
  // the clock and is re-seeked only when it has really drifted, at most once a second, because
  // a re-seek makes it buffer again and fall further behind.
  private startPlaybackLoop(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    this.stallStartMs = null;
    this.stallSource = null;
    this.lastTickMs = performance.now();
    this.scheduleNextTick();
  }

  private scheduleNextTick(): void {
    if (!this.state.isPlaying()) return;

    this.animFrameId = requestAnimationFrame((now) => {
      if (!this.state.isPlaying()) return;

      const time = this.state.getCurrentTimeExact();
      const master = this.masterClock(time);
      const running = master !== null && master.ready && isRunning(master.el);

      // Hold the playhead while the leading media loads - a few seconds at most, then the
      // clock goes on without it rather than freezing on a file that never arrives.
      if (master && !running) {
        const source = master.el.currentSrc || master.el.src;
        if (this.stallSource !== source) {
          this.stallSource = source;
          this.stallStartMs = now;
        }
        const waited = now - (this.stallStartMs ?? now);
        if (waited < MAX_STALL_MS) {
          if (waited > 250 && !this.buffering()) this.buffering.set(true);
          this.lastTickMs = now;
          if (!master.ready) {
            // Still on the previous file: the sync switches it over.
            this.syncMediaElements(true);
          } else {
            // Keep asking it to play - a player only buffers once play() has been called -
            // and keep everything else where it is, so nothing runs ahead of the held playhead.
            if (master.el.paused) master.el.play().catch(() => undefined);
            this.holdOtherMedia(master.el);
          }
          this.scheduleNextTick();
          return;
        }
      } else {
        this.stallSource = null;
        this.stallStartMs = null;
      }
      if (this.buffering()) this.buffering.set(false);

      const delta = ((now - this.lastTickMs) / 1000) * this.state.playbackSpeed();
      this.lastTickMs = now;

      const safeDelta = Math.min(Math.max(delta, 0), 0.25);
      let nextTime = time + safeDelta;

      // Ease onto the leading media's own position. Small steps keep the playhead smooth; a
      // big gap means the media is the one that is off, and the sync below re-seeks it.
      if (running) {
        const mediaTime = master.el.currentTime + master.offset;
        const drift = mediaTime - nextTime;
        if (Math.abs(drift) > 0.01 && Math.abs(drift) < 0.5) {
          nextTime = Math.max(time, nextTime + drift * 0.2);
        }
      }

      // The end card is rendered on the server; ask for it a little before it is needed.
      if (this.state.endCardPlaysInPreview() && nextTime > this.state.endCardStartSeconds() - 5) {
        this.state.renderEndCardPreview();
      }

      const total = Math.max(this.state.totalSeconds(), this.state.previewEndSeconds());
      if (total <= 0) {
        this.state.pause();
        return;
      }
      if (nextTime >= total) {
        if (this.state.isLooping()) {
          this.state.seekTo(0);
          this.scheduleNextTick();
        } else {
          this.state.seekTo(total);
          this.state.pause();
        }
        return;
      }

      // Guardrail 2: Report exact continuous time, throttles reactive signal to 10fps
      this.state.reportPlaybackTime(nextTime);
      this.syncMediaElements(true);
      this.syncEndCard(nextTime, false);
      if (Math.abs(nextTime - this.lastPrefetchSec) > 1.5) {
        this.lastPrefetchSec = nextTime;
        this.prefetchUpcomingMedia();
      }
      this.scheduleNextTick();
    });
  }

  /** Keeps the end-card player on the timeline's clock; `hard` also re-seeks it. */
  private syncEndCard(time: number, hard: boolean): void {
    const el = this.endCardVideoRef?.nativeElement;
    if (!el) return;
    const local = Math.max(0, time - this.state.endCardStartSeconds());
    el.playbackRate = this.state.playbackSpeed();
    if (hard || Math.abs(el.currentTime - local) > 0.3) {
      if (el.readyState >= 1) el.currentTime = Math.min(local, Math.max(0, (el.duration || local) - 0.05));
    }
    if (this.state.isPlaying() && this.endCardActive()) {
      if (el.paused) el.play().catch(() => {});
    } else if (!el.paused) {
      el.pause();
    }
  }

  private pausePlayback(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.buffering.set(false);
    this.pauseAllMedia();
  }

  /**
   * The player the clock follows at `time`, and how its position maps onto the timeline
   * (timeline = player time + offset): the V1 video while one plays, else the music, a loose
   * audio item, a voiceover line or a cut effect under the playhead. Null where nothing plays.
   * `ready` is false while the player still holds another file - it is being switched over.
   */
  private masterClock(time: number): { el: HTMLMediaElement; offset: number; ready: boolean } | null {
    const usable = (el: HTMLMediaElement | undefined): el is HTMLMediaElement =>
      Boolean(el && el.src && !el.error && !el.ended);

    const sched = this.state.clipSchedule();
    const now = sched.find((s) => time >= s.startSeconds && time < s.endSeconds);
    if (now && this.state.getClipType(now.clip) !== 'image') {
      const isA = this.activeLayer() === 'A';
      const el = isA ? this.videoMonitorARef?.nativeElement : this.videoMonitorBRef?.nativeElement;
      if (usable(el)) {
        const loaded = isA ? this.loadedClipIdA : this.loadedClipIdB;
        return {
          el,
          offset: now.startSeconds - (now.clip.trimStartSeconds ?? 0),
          ready: loaded === this.state.resolveAssetId(now.clip),
        };
      }
    }

    const sound = this.activeSoundAt(time);
    const bg = this.bgMusicAudioRef?.nativeElement;
    if (sound.musicTrack && usable(bg)) {
      const t = sound.musicTrack;
      return { el: bg, offset: t.startSeconds - (t.trimStartSeconds ?? 0), ready: this.loadedMusicAssetId === t.assetId };
    }
    if (!sound.musicTrack && sound.a1Item && usable(bg)) {
      const i = sound.a1Item;
      return { el: bg, offset: i.startTime - (i.trimStartSeconds ?? 0), ready: this.loadedMusicAssetId === i.src };
    }
    const vo = this.voiceoverAudioRef?.nativeElement;
    if (sound.voiceoverTrack && usable(vo)) {
      const t = sound.voiceoverTrack;
      return { el: vo, offset: t.startSeconds - (t.trimStartSeconds ?? 0), ready: this.loadedVoiceoverAssetId === t.assetId };
    }
    const fx = this.effectAudioRef?.nativeElement;
    if (sound.effectTrack && usable(fx)) {
      const t = sound.effectTrack;
      return { el: fx, offset: t.startSeconds - (t.trimStartSeconds ?? 0), ready: this.loadedEffectAssetId === t.assetId };
    }
    return null;
  }

  /**
   * Puts a player on `target` seconds. Paused, it lands exactly (scrubbing). Playing, it is
   * only re-seeked past `tolerance` and not again within a second: each seek makes the player
   * buffer, and seeking a late player every frame kept it from ever playing smoothly.
   */
  private alignMedia(el: HTMLMediaElement, target: number, playing: boolean, tolerance = 0.35): void {
    const at = Math.max(0, target);
    const drift = Math.abs(el.currentTime - at);
    if (!playing) {
      if (drift > 0.04) el.currentTime = at;
      return;
    }
    if (el.seeking || drift <= tolerance) return;
    const now = performance.now();
    if (now - (this.lastSeekMs.get(el) ?? -Infinity) < 1000) return;
    this.lastSeekMs.set(el, now);
    el.currentTime = at;
  }

  /** Pauses every timeline player but `keep`; the next sync after the hold starts them again. */
  private holdOtherMedia(keep: HTMLMediaElement): void {
    const players = [
      this.videoMonitorARef, this.videoMonitorBRef, this.overlayVideoRef, this.bgMusicAudioRef,
      this.clipSoundAudioRef, this.voiceoverAudioRef, this.effectAudioRef,
    ];
    for (const ref of players) {
      const el = ref?.nativeElement;
      if (el && el !== keep && !el.paused) el.pause();
    }
  }

  private pauseAllMedia(): void {
    this.videoMonitorARef?.nativeElement.pause();
    this.videoMonitorBRef?.nativeElement.pause();
    if (this.overlayVideoRef?.nativeElement && !this.overlayVideoRef.nativeElement.paused) {
      this.overlayVideoRef.nativeElement.pause();
    }
    this.endCardVideoRef?.nativeElement.pause();
    this.bgMusicAudioRef?.nativeElement.pause();
    this.clipSoundAudioRef?.nativeElement.pause();
    this.voiceoverAudioRef?.nativeElement.pause();
    this.effectAudioRef?.nativeElement.pause();
  }

  private syncSeek(time: number): void {
    this.syncEndCard(time, true);
    const activeEl = this.activeLayer() === 'A'
      ? this.videoMonitorARef?.nativeElement
      : this.videoMonitorBRef?.nativeElement;

    const sched = this.state.clipSchedule();
    const curr = sched.find((s) => time >= s.startSeconds && time < s.endSeconds) ?? sched[sched.length - 1];

    if (curr && activeEl) {
      const clipTrimStart = curr.clip.trimStartSeconds ?? 0;
      const localTime = Math.max(0.05, clipTrimStart + (time - curr.startSeconds));
      activeEl.currentTime = localTime;
    }

    // Immediately sync background music seek
    const bg = this.bgMusicAudioRef?.nativeElement;
    if (bg) {
      const activeMusic = this.state.musicTracks().find((t) => {
        if (isVoiceoverTrack(t) || isCutEffectTrack(t)) return false;
        const d = this.state.musicTrackDurationSeconds(t);
        return time >= t.startSeconds && time < (t.startSeconds + d);
      });
      if (activeMusic) {
        bg.currentTime = Math.max(0, (time - activeMusic.startSeconds) + (activeMusic.trimStartSeconds ?? 0));
      } else if (this.state.musicAssetId() !== '') {
        bg.currentTime = Math.max(0, time);
      }
    }

    this.syncMediaElements(this.state.isPlaying());
  }

  private updatePlaybackSpeed(speed: number): void {
    if (this.videoMonitorARef?.nativeElement) this.videoMonitorARef.nativeElement.playbackRate = speed;
    if (this.videoMonitorBRef?.nativeElement) this.videoMonitorBRef.nativeElement.playbackRate = speed;
    if (this.overlayVideoRef?.nativeElement) this.overlayVideoRef.nativeElement.playbackRate = speed;
    if (this.bgMusicAudioRef?.nativeElement) this.bgMusicAudioRef.nativeElement.playbackRate = speed;
    if (this.clipSoundAudioRef?.nativeElement) this.clipSoundAudioRef.nativeElement.playbackRate = speed;
    if (this.voiceoverAudioRef?.nativeElement) this.voiceoverAudioRef.nativeElement.playbackRate = speed;
    if (this.effectAudioRef?.nativeElement) this.effectAudioRef.nativeElement.playbackRate = speed;
  }



  togglePlayback(): void {
    // Synchronously initiate playback on media elements within user gesture to unlock audio
    if (!this.state.isPlaying() && this.state.canPlay()) {
      this.syncMediaElements(true);
      this.prefetchUpcomingMedia();
      const activeEl = this.activeLayer() === 'A'
        ? this.videoMonitorARef?.nativeElement
        : this.videoMonitorBRef?.nativeElement;
      if (activeEl && activeEl.paused) {
        activeEl.play().catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            activeEl.muted = true;
            activeEl.play().catch(() => undefined);
          }
        });
      }
      const bg = this.bgMusicAudioRef?.nativeElement;
      if (bg && bg.src && bg.paused) {
        bg.play().catch(() => undefined);
      }
    }
    this.state.togglePlayback();
  }

  /**
   * Look-ahead prefetching: Loads the next scenes (video, image, audio, overlays)
   * in advance so playback across cut transitions is instant with zero stutter.
   */
  private prefetchUpcomingMedia(): void {
    const schedule = this.state.clipSchedule();
    if (schedule.length === 0) return;
    const time = this.state.getCurrentTimeExact();
    const currIdx = schedule.findIndex((s) => time >= s.startSeconds && time < s.endSeconds);
    if (currIdx === -1) return;

    // Look ahead to next 2 clips
    for (let offset = 1; offset <= 2; offset++) {
      const upcomingIdx = currIdx + offset;
      if (upcomingIdx >= schedule.length) break;
      const upcoming = schedule[upcomingIdx];
      const assetId = this.state.resolveAssetId(upcoming.clip);
      if (!assetId) continue;

      const type = this.state.getClipType(upcoming.clip);
      if (type === 'image' && !this.prefetchedAssetIds.has(assetId)) {
        this.prefetchedAssetIds.add(assetId);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = this.state.assetUrl(assetId);
      } else if (type === 'video' && offset === 1) {
        const currentActiveIsA = this.activeLayer() === 'A';
        const standby = currentActiveIsA
          ? this.videoMonitorBRef?.nativeElement
          : this.videoMonitorARef?.nativeElement;
        if (standby) {
          const url = this.state.assetUrl(assetId);
          if (standby.src !== url) {
            if (currentActiveIsA) this.loadedClipIdB = assetId;
            else this.loadedClipIdA = assetId;
            standby.crossOrigin = 'anonymous';
            standby.src = url;
            standby.currentTime = upcoming.clip.trimStartSeconds ?? 0;
            standby.load();
          }
        }
      }

      // Preload replacement sound / soundtrack
      const sound = this.state.clipSound(upcoming.clip.id);
      if (sound?.audioAssetId && !this.prefetchedAssetIds.has(sound.audioAssetId)) {
        this.prefetchedAssetIds.add(sound.audioAssetId);
        const audio = new Audio();
        audio.crossOrigin = 'anonymous';
        audio.preload = 'auto';
        audio.src = this.state.assetUrl(sound.audioAssetId);
      }
    }

    // Also prefetch upcoming V2 video overlays within 4 seconds ahead
    const v2Items = this.state.itemsForTrack('V2');
    const upcomingV2 = v2Items.find((v) => v.startTime > time && v.startTime <= time + 4);
    if (upcomingV2 && upcomingV2.src && !this.prefetchedAssetIds.has(upcomingV2.src)) {
      this.prefetchedAssetIds.add(upcomingV2.src);
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.preload = 'metadata';
      v.src = this.state.assetUrl(upcomingV2.src);
    }

    // Also prefetch upcoming V3 image overlays within 4 seconds ahead
    const v3Items = this.state.itemsForTrack('V3');
    const upcomingV3 = v3Items.find((img) => img.startTime > time && img.startTime <= time + 4);
    if (upcomingV3 && upcomingV3.src && !this.prefetchedAssetIds.has(upcomingV3.src)) {
      this.prefetchedAssetIds.add(upcomingV3.src);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = this.state.assetUrl(upcomingV3.src);
    }
  }

  // Core Sync of Dual-Layer Ping-Pong Video and Overlays
  private syncMediaElements(playing: boolean): void {
    const schedule = this.state.clipSchedule();
    if (schedule.length === 0) {
      this.liveTransitionActive.set(false);
      this.monitorImages.set({ A: null, B: null });
      // No V1 clip: pictures, titles or music alone. Nothing plays on the video layers,
      // but the soundtrack still runs under them, as it does in the export.
      const clipSoundAudio = this.clipSoundAudioRef?.nativeElement;
      if (clipSoundAudio && !clipSoundAudio.paused) clipSoundAudio.pause();
      this.syncSoundtrack(this.state.getCurrentTimeExact(), playing, 1);
      return;
    }

    const time = this.state.getCurrentTimeExact();
    const playingNow = schedule.find((s) => time >= s.startSeconds && time < s.endSeconds);
    // In a slot no clip plays: the next one waits, paused, so it starts clean after the gap.
    const curr = playingNow
      ?? schedule.find((s) => s.startSeconds > time)
      ?? schedule[schedule.length - 1];

    if (!curr) return;
    const inGap = !playingNow && time < curr.startSeconds;

    // Past the last clip only audio is left (a voiceover line that runs on): hold the final
    // frame. Seeking the video beyond its end kept it "seeking" on every tick, which stalled
    // the playhead there.
    const pastPicture = time >= schedule[schedule.length - 1].endSeconds;

    // Ping-pong layer switch when transitioning to next clip
    if (this.lastPlayedClipIndex !== null && curr.index !== this.lastPlayedClipIndex) {
      if (this.liveTransitionActive()) {
        this.liveTransitionActive.set(false);
        this.activeLayer.update((l) => (l === 'A' ? 'B' : 'A'));
      } else {
        // A hard cut: the standby layer already holds the next clip, preloaded. Cut to it
        // instead of loading the file again on the layer on screen, which stalled every cut.
        const wanted = this.state.resolveAssetId(curr.clip);
        const onScreen = this.activeLayer() === 'A' ? this.loadedClipIdA : this.loadedClipIdB;
        const standby = this.activeLayer() === 'A' ? this.loadedClipIdB : this.loadedClipIdA;
        if (this.state.getClipType(curr.clip) !== 'image' && standby === wanted && onScreen !== wanted) {
          this.activeLayer.update((l) => (l === 'A' ? 'B' : 'A'));
        }
      }
    }
    this.lastPlayedClipIndex = curr.index;

    const clipTrimStart = curr.clip.trimStartSeconds ?? 0;
    const localTime = Math.max(0, clipTrimStart + (time - curr.startSeconds));
    const videoA = this.videoMonitorARef?.nativeElement;
    const videoB = this.videoMonitorBRef?.nativeElement;

    const currentActiveIsA = this.activeLayer() === 'A';
    const currentActiveVideo = currentActiveIsA ? videoA : videoB;
    const currentStandbyVideo = currentActiveIsA ? videoB : videoA;

    const transSec = curr.junctionSeconds;
    const hasTrans = curr.junctionTransition !== 'None' && transSec > 0;
    const transStart = curr.endSeconds - transSec;
    const inTransition = hasTrans && time >= transStart && curr.index < schedule.length - 1;

    const sound = this.state.clipSound(curr.clip.id);
    // Same call the export path makes, so the preview is not a separate opinion.
    const overlap = this.state.resolveOverlap(curr.clip.id);

    // Is any music or soundtrack cue active at THIS playhead time?
    const active = this.activeSoundAt(time);
    const hasActiveMusicAtTime = Boolean(active.musicTrack) || Boolean(active.voiceoverTrack)
      || Boolean(active.a1Item) || active.hasGlobalMusic;

    // The clip's own level, attenuated only where music actually overlaps it.
    let effectiveClipGain = sound.volume * (hasActiveMusicAtTime ? overlap.videoGain : 1);

    // If replacement voiceover is active and user unchecked keepOriginalAudio
    if (sound.audioAssetId && !sound.keepOriginalAudio) {
      effectiveClipGain = 0;
    }

    if (this.state.isTrackMuted('V1')) {
      effectiveClipGain = 0;
    } else {
      effectiveClipGain *= this.state.trackV1Volume();
    }

    const nextSched = curr.index < schedule.length - 1 ? schedule[curr.index + 1] : null;
    const isNextImage = nextSched ? this.state.getClipType(nextSched.clip) === 'image' : false;

    const progress = inTransition && transSec > 0 ? Math.min(1, Math.max(0, (time - transStart) / transSec)) : 0;
    const offsetBeforeStart = Math.max(0, curr.endSeconds - time);
    const nextTrimStart = nextSched ? (nextSched.clip.trimStartSeconds ?? 0) : 0;
    const canBorrowHead = inTransition && !nextSched?.freezeHead && nextTrimStart >= offsetBeforeStart && offsetBeforeStart > 0;

    let nextClipVol = 0;
    let isNextVideoMuted = true;
    if (inTransition && nextSched && !isNextImage) {
      const nextSound = this.state.clipSound(nextSched.clip.id);
      const nextOverlap = this.state.resolveOverlap(nextSched.clip.id);
      let nextEffectiveGain = nextSound.volume * (hasActiveMusicAtTime ? nextOverlap.videoGain : 1);
      if (nextSound.audioAssetId && !nextSound.keepOriginalAudio) {
        nextEffectiveGain = 0;
      }
      if (this.state.isTrackMuted('V1')) {
        nextEffectiveGain = 0;
      } else {
        nextEffectiveGain *= this.state.trackV1Volume();
      }
      isNextVideoMuted = this.state.isMonitorMuted() || nextEffectiveGain <= 0.001;
      nextClipVol = isNextVideoMuted ? 0 : Math.min(1, nextEffectiveGain);
    }

    const activeVolumeFactor = (inTransition && canBorrowHead) ? (1 - progress) : 1;
    const effectiveActiveGain = effectiveClipGain * activeVolumeFactor;
    const isVideoMuted = this.state.isMonitorMuted() || effectiveActiveGain <= 0.001;
    const clipVol = isVideoMuted ? 0 : Math.min(1, effectiveActiveGain);
    const speed = this.state.playbackSpeed();

    // 1. Sync active video
    const isCurrImage = this.state.getClipType(curr.clip) === 'image';
    const currentImage = isCurrImage ? this.state.assetUrl(this.state.resolveAssetId(curr.clip)) : null;
    const nextImage = inTransition && nextSched && isNextImage
      ? this.state.assetUrl(this.state.resolveAssetId(nextSched.clip)) : null;
    const images = currentActiveIsA ? { A: currentImage, B: nextImage } : { A: nextImage, B: currentImage };
    if (images.A !== this.monitorImages().A || images.B !== this.monitorImages().B) this.monitorImages.set(images);

    if (isCurrImage) {
      if (currentActiveVideo && !currentActiveVideo.paused) {
        currentActiveVideo.pause();
      }
    } else if (inGap && currentActiveVideo) {
      if (!currentActiveVideo.paused) currentActiveVideo.pause();
      currentActiveVideo.muted = true;
    } else if (pastPicture && currentActiveVideo) {
      if (!currentActiveVideo.paused) currentActiveVideo.pause();
      currentActiveVideo.muted = true;
      const lastFrame = Math.max(0.05, clipTrimStart + curr.durationSeconds - 0.05);
      if (!currentActiveVideo.seeking && Math.abs(currentActiveVideo.currentTime - lastFrame) > 0.15) {
        currentActiveVideo.currentTime = lastFrame;
      }
    } else if (currentActiveVideo) {
      const currAssetId = this.state.resolveAssetId(curr.clip);
      const activeLoadedId = currentActiveIsA ? this.loadedClipIdA : this.loadedClipIdB;
      if (activeLoadedId !== currAssetId || !currentActiveVideo.src) {
        if (currentActiveIsA) this.loadedClipIdA = currAssetId;
        else this.loadedClipIdB = currAssetId;
        currentActiveVideo.src = this.state.assetUrl(currAssetId);
        const targetTime = Math.max(0.05, localTime);
        if (currentActiveVideo.readyState >= 1) {
          currentActiveVideo.currentTime = targetTime;
        } else {
          currentActiveVideo.onloadedmetadata = () => {
            currentActiveVideo.currentTime = targetTime;
            currentActiveVideo.onloadedmetadata = null;
          };
        }
      } else {
        this.alignMedia(currentActiveVideo, Math.max(0.05, localTime), playing, 0.4);
      }
      currentActiveVideo.volume = this.state.isMonitorMuted() ? 0 : Math.min(1, this.state.monitorVolume() * clipVol);
      currentActiveVideo.muted = isVideoMuted;
      currentActiveVideo.playbackRate = speed;
      if (playing) {
        if (currentActiveVideo.paused) {
          currentActiveVideo.play().catch((err: unknown) => {
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
              currentActiveVideo.muted = true;
              currentActiveVideo.play().catch(() => undefined);
            }
          });
        }
      } else {
        if (!currentActiveVideo.paused) currentActiveVideo.pause();
      }
    }

    // 2. Sync standby video (transitions / preloading)
    if (inTransition && nextSched && currentStandbyVideo) {
      if (isNextImage) {
        if (!currentStandbyVideo.paused) currentStandbyVideo.pause();
        currentStandbyVideo.volume = 0;
        currentStandbyVideo.muted = true;
      } else {
        const nextAssetId = this.state.resolveAssetId(nextSched.clip);
        const nextLocalTime = canBorrowHead
          ? Math.max(0, nextTrimStart - offsetBeforeStart)
          : Math.max(0.05, nextTrimStart);
        const standbyLoadedId = currentActiveIsA ? this.loadedClipIdB : this.loadedClipIdA;
        if (standbyLoadedId !== nextAssetId) {
          if (currentActiveIsA) this.loadedClipIdB = nextAssetId;
          else this.loadedClipIdA = nextAssetId;
          currentStandbyVideo.src = this.state.assetUrl(nextAssetId);
          currentStandbyVideo.currentTime = nextLocalTime;
        } else {
          this.alignMedia(currentStandbyVideo, nextLocalTime, playing, 0.4);
        }

        if (canBorrowHead) {
          const standbyGain = progress * nextClipVol;
          currentStandbyVideo.volume = this.state.isMonitorMuted() ? 0 : Math.min(1, this.state.monitorVolume() * standbyGain);
          currentStandbyVideo.muted = isNextVideoMuted || standbyGain <= 0.001;
          currentStandbyVideo.playbackRate = speed;
          if (playing) {
            if (currentStandbyVideo.paused) currentStandbyVideo.play().catch(() => undefined);
          } else {
            if (!currentStandbyVideo.paused) currentStandbyVideo.pause();
          }
        } else {
          currentStandbyVideo.volume = 0;
          currentStandbyVideo.muted = true;
          currentStandbyVideo.playbackRate = speed;
          if (!currentStandbyVideo.paused) currentStandbyVideo.pause();
        }
      }

      this.liveTransitionActive.set(true);
      this.liveTransitionType.set(curr.junctionTransition || 'Dissolve');
      this.liveTransitionProgress.set(progress);
    } else {
      this.liveTransitionActive.set(false);
      if (currentStandbyVideo) {
        currentStandbyVideo.volume = 0;
        currentStandbyVideo.muted = true;
        if (!currentStandbyVideo.paused) currentStandbyVideo.pause();
      }
      // Preload next incoming clip
      if (nextSched && !isNextImage && currentStandbyVideo) {
        const nextAssetId = this.state.resolveAssetId(nextSched.clip);
        const standbyLoadedId = currentActiveIsA ? this.loadedClipIdB : this.loadedClipIdA;
        if (standbyLoadedId !== nextAssetId) {
          if (currentActiveIsA) this.loadedClipIdB = nextAssetId;
          else this.loadedClipIdA = nextAssetId;
          currentStandbyVideo.src = this.state.assetUrl(nextAssetId);
          currentStandbyVideo.currentTime = nextSched.clip.trimStartSeconds ?? 0;
        }
      }
    }

    // 3. Sync Overlays (V2 Video)
    const v2Item = this.state.activeV2Item();
    const overlayVideo = this.overlayVideoRef?.nativeElement;
    if (overlayVideo && v2Item) {
      const v2LocalTime = time - v2Item.startTime;
      if (Math.abs(overlayVideo.currentTime - v2LocalTime) > 0.3) {
        overlayVideo.currentTime = Math.max(0, v2LocalTime);
      }
      overlayVideo.playbackRate = speed;
      if (playing && overlayVideo.paused) overlayVideo.play().catch(() => undefined);
      else if (!playing && !overlayVideo.paused) overlayVideo.pause();
    } else if (overlayVideo && !overlayVideo.paused) {
      overlayVideo.pause();
    }

    // 4. Background music, voiceover lines and cut effects
    this.syncSoundtrack(time, playing, overlap.musicGain);

    // 5. Sync Replacement Clip Sound (Voiceover)
    const clipSoundAudio = this.clipSoundAudioRef?.nativeElement;
    if (clipSoundAudio && sound.audioAssetId && sound.audioVolume > 0 && !pastPicture && !inGap) {
      const clipSoundUrl = this.state.assetUrl(sound.audioAssetId);
      const clipRun = this.state.clipSoundRunOffset(curr.clip.id);
      const targetClipSoundTime = localTime + clipRun.startOffset;
      const isClipSoundMuted = this.state.isMonitorMuted() || this.state.isTrackMuted('V1');
      const clipSoundVol = isClipSoundMuted ? 0 : Math.min(1, sound.audioVolume * this.state.trackV1Volume() * this.state.monitorVolume());

      if (this.loadedClipSoundAssetId !== sound.audioAssetId) {
        this.loadedClipSoundAssetId = sound.audioAssetId;
        clipSoundAudio.src = clipSoundUrl;
        clipSoundAudio.currentTime = Math.max(0, targetClipSoundTime);
      } else {
        this.alignMedia(clipSoundAudio, targetClipSoundTime, playing);
      }
      clipSoundAudio.volume = clipSoundVol;
      clipSoundAudio.muted = isClipSoundMuted;
      clipSoundAudio.playbackRate = speed;
      if (playing) {
        if (clipSoundAudio.paused) clipSoundAudio.play().catch(() => undefined);
      } else {
        if (!clipSoundAudio.paused) clipSoundAudio.pause();
      }
    } else if (clipSoundAudio && !clipSoundAudio.paused) {
      clipSoundAudio.pause();
    }
  }

  /** What sound is on the timeline at `time`, by the player each kind plays on. */
  private activeSoundAt(time: number) {
    const a1Items = this.state.timelineItems().filter((i) => (i.trackId === 'A1' || i.trackId === 'A2') && i.type === 'audio');
    const currentTracks = this.state.musicTracks();
    const isActiveTrack = (t: MusicTrackRow) => {
      const dur = this.state.musicTrackDurationSeconds(t);
      return time >= t.startSeconds && time < (t.startSeconds + dur);
    };
    return {
      a1Item: a1Items.find((i) => time >= i.startTime && time < (i.startTime + i.duration)),
      // Voiceover lines get their own player so they are heard over music, as in the export.
      // Cut effects play over the music on a player of their own, not instead of it.
      musicTrack: currentTracks.find((t) => !isVoiceoverTrack(t) && !isCutEffectTrack(t) && isActiveTrack(t)),
      effectTrack: currentTracks.find((t) => isCutEffectTrack(t) && isActiveTrack(t)),
      voiceoverTrack: currentTracks.find((t) => isVoiceoverTrack(t) && isActiveTrack(t)),
      hasGlobalMusic: this.state.musicAssetId() !== '' && this.state.musicVolume() > 0,
    };
  }

  /**
   * Music, voiceover lines and cut effects at the playhead. They run under the picture on
   * their own clock, so they play whether or not a V1 clip is there. `musicGain` is the
   * clip's overlap rule stepping the music back under it; 1 where no clip plays.
   */
  private syncSoundtrack(time: number, playing: boolean, musicGain: number): void {
    const speed = this.state.playbackSpeed();
    const active = this.activeSoundAt(time);
    const activeMusicTrack = active.musicTrack;
    const activeA1Item = active.a1Item;
    const activeEffectTrack = active.effectTrack;
    const activeVoiceoverTrack = active.voiceoverTrack;
    const hasGlobalMusic = active.hasGlobalMusic;

    const bgAudio = this.bgMusicAudioRef?.nativeElement;
    let targetMusicAssetId: string | null = null;
    let targetMusicTime = 0;
    let targetMusicVolume = 1.0;
    // Music rides the A2 bus; a loose audio item follows the lane it sits on.
    let musicBus: 'A1' | 'A2' = 'A2';

    if (activeMusicTrack) {
      targetMusicAssetId = activeMusicTrack.assetId;
      targetMusicTime = (time - activeMusicTrack.startSeconds) + (activeMusicTrack.trimStartSeconds ?? 0);
      targetMusicVolume = activeMusicTrack.volume ?? 1.0;
    } else if (activeA1Item) {
      musicBus = activeA1Item.trackId === 'A1' ? 'A1' : 'A2';
      targetMusicAssetId = activeA1Item.src;
      targetMusicTime = (time - activeA1Item.startTime) + (activeA1Item.trimStartSeconds ?? 0);
      targetMusicVolume = activeA1Item.volume ?? 1.0;
    } else if (hasGlobalMusic) {
      targetMusicAssetId = this.state.musicAssetId();
      targetMusicTime = time;
      targetMusicVolume = this.state.musicVolume();
    }
    targetMusicVolume *= this.state.audioBusGain(musicBus);
    const isMusicTrackMuted = this.state.isMonitorMuted() || this.state.isTrackMuted(musicBus)
      || Boolean(activeMusicTrack?.muted) || (!activeMusicTrack && Boolean(activeA1Item?.muted));

    // The resolved rule may ask the music to step back under this clip.
    // Under a voiceover line too; where both apply, the deeper duck wins, as in the export.
    targetMusicVolume *= Math.min(musicGain, this.state.voiceDuckGainAt(time));

    if (bgAudio && targetMusicAssetId) {
      const musicUrl = this.state.assetUrl(targetMusicAssetId);
      if (this.loadedMusicAssetId !== targetMusicAssetId) {
        this.loadedMusicAssetId = targetMusicAssetId;
        bgAudio.src = musicUrl;
        bgAudio.currentTime = Math.max(0, targetMusicTime);
      } else {
        this.alignMedia(bgAudio, targetMusicTime, playing);
      }
      bgAudio.volume = isMusicTrackMuted ? 0 : Math.min(1, this.state.monitorVolume() * targetMusicVolume);
      bgAudio.muted = isMusicTrackMuted;
      bgAudio.playbackRate = speed;
      if (playing) {
        if (bgAudio.paused) bgAudio.play().catch(() => undefined);
      } else {
        if (!bgAudio.paused) bgAudio.pause();
      }
    } else if (bgAudio && !bgAudio.paused) {
      bgAudio.pause();
    }

    // 4b. Sync Voiceover lines on A1
    const voAudio = this.voiceoverAudioRef?.nativeElement;
    if (voAudio && activeVoiceoverTrack) {
      const voTime = (time - activeVoiceoverTrack.startSeconds) + (activeVoiceoverTrack.trimStartSeconds ?? 0);
      const voMuted = this.state.isMonitorMuted() || this.state.isTrackMuted('A1') || Boolean(activeVoiceoverTrack.muted)
        || this.state.auditioningVoiceover();
      if (this.loadedVoiceoverAssetId !== activeVoiceoverTrack.assetId) {
        this.loadedVoiceoverAssetId = activeVoiceoverTrack.assetId;
        voAudio.src = this.state.assetUrl(activeVoiceoverTrack.assetId);
        voAudio.currentTime = Math.max(0, voTime);
      } else {
        this.alignMedia(voAudio, voTime, playing);
      }
      // The voice leads: a Duck music rule lowers the music around it, never the voice itself.
      const voGain = (activeVoiceoverTrack.volume ?? 1.0) * this.state.trackA1Volume();
      voAudio.volume = voMuted ? 0 : Math.min(1, this.state.monitorVolume() * voGain);
      voAudio.muted = voMuted;
      voAudio.playbackRate = speed;
      if (playing) {
        if (voAudio.paused) voAudio.play().catch(() => undefined);
      } else if (!voAudio.paused) {
        voAudio.pause();
      }
    } else if (voAudio && !voAudio.paused) {
      voAudio.pause();
    }

    // 4c. Sound effects on cuts, heard over the music bed rather than swapping it out
    const fxAudio = this.effectAudioRef?.nativeElement;
    if (fxAudio && activeEffectTrack) {
      const fxTime = (time - activeEffectTrack.startSeconds) + (activeEffectTrack.trimStartSeconds ?? 0);
      const fxMuted = this.state.isMonitorMuted() || this.state.isTrackMuted('A2') || Boolean(activeEffectTrack.muted);
      if (this.loadedEffectAssetId !== activeEffectTrack.assetId) {
        this.loadedEffectAssetId = activeEffectTrack.assetId;
        fxAudio.src = this.state.assetUrl(activeEffectTrack.assetId);
        fxAudio.currentTime = Math.max(0, fxTime);
      } else {
        this.alignMedia(fxAudio, fxTime, playing);
      }
      const fxGain = (activeEffectTrack.volume ?? 1.0) * this.state.audioBusGain('A2');
      fxAudio.volume = fxMuted ? 0 : Math.min(1, this.state.monitorVolume() * fxGain);
      fxAudio.muted = fxMuted;
      fxAudio.playbackRate = speed;
      if (playing) {
        if (fxAudio.paused) fxAudio.play().catch(() => undefined);
      } else if (!fxAudio.paused) {
        fxAudio.pause();
      }
    } else if (fxAudio && !fxAudio.paused) {
      fxAudio.pause();
    }

  }

  monitorTransitionFrame(layer: 'A' | 'B') {
    return this.liveTransitionActive()
      ? transitionPreviewFrame(this.liveTransitionType(), this.liveTransitionProgress(), layer !== this.activeLayer())
      : null;
  }

  getMonitorLayerClass(layer: 'A' | 'B'): string {
    return this.liveTransitionActive() ? '' : this.activeLayer() === layer ? 'layer-front' : 'layer-back';
  }

  monitorLayerFilter(layer: 'A' | 'B'): string {
    const base = this.shotFilter(this.state.computedMonitorFilter());
    const filter = this.monitorTransitionFrame(layer)?.filter;
    return [base, filter].filter((v) => v && v !== 'none').join(' ') || 'none';
  }

  monitorLayerTransform(layer: 'A' | 'B'): string {
    const base = this.shotTransform(this.state.activeClipTransform());
    const transform = this.monitorTransitionFrame(layer)?.transform;
    return [transform, base].filter((v) => v && v !== 'none').join(' ') || 'none';
  }

  monitorLayerClipPath(layer: 'A' | 'B'): string {
    const path = this.monitorTransitionFrame(layer)?.clipPath;
    return path && path !== 'none' ? path : this.state.activeClipClipPath();
  }

  // ── Erase existing watermark ────────────────────────────────────────────────

  @ViewChild('eraseFrame') eraseFrameRef?: ElementRef<HTMLElement>;

  /**
   * Each layer's picture shape, read from the decoded video rather than the probe: a
   * phone clip's probed size ignores its rotation, the browser's does not.
   */
  private readonly layerAspect = signal<Record<'A' | 'B', number | null>>({ A: null, B: null });

  /** Width / height of the picture on screen, so the erase boxes sit on the footage itself. */
  readonly monitorAspect = computed<number>(() => {
    const fromVideo = this.layerAspect()[this.activeLayer()];
    if (fromVideo && !this.state.activeClipIsImage()) return fromVideo;
    const clip = this.state.currentScheduledClip()?.clip ?? this.state.activeTargetClip();
    return clip?.width && clip?.height ? clip.width / clip.height : 16 / 9;
  });

  onVideoMetadata(layer: 'A' | 'B', event: Event): void {
    const v = event.target as HTMLVideoElement;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      this.layerAspect.update((m) => ({ ...m, [layer]: v.videoWidth / v.videoHeight }));
    }
  }

  @ViewChildren('imageMonitor') imageMonitorRefs?: QueryList<ElementRef<HTMLImageElement>>;
  @ViewChildren('patchCanvas') patchCanvases?: QueryList<ElementRef<HTMLCanvasElement>>;
  private patchFrameId: number | null = null;

  /** The inner box's place inside its grown (feathered) box, in percent of the latter. */
  innerBox(m: MonitorEraseRegion): { left: number; top: number; width: number; height: number } {
    const { region: r, outer: o } = m;
    return {
      left: ((r.x - o.x) / o.width) * 100,
      top: ((r.y - o.y) / o.height) * 100,
      width: (r.width / o.width) * 100,
      height: (r.height / o.height) * 100,
    };
  }

  /**
   * Backdrop blur scaled to the box, the way the export's boxblur is: a share of the
   * box's short side, so the same strength looks the same on any box and any monitor.
   * --fw / --fh are one percent of the picture's on-screen width and height.
   */
  eraseBlur(m: MonitorEraseRegion): string {
    const k = ((m.region.strength ?? ERASE_DEFAULT_STRENGTH) / 250) * 0.6;
    return `blur(calc(min(${m.outer.width} * var(--fw), ${m.outer.height} * var(--fh)) * ${k}))`;
  }

  eraseFill(m: MonitorEraseRegion): string {
    return `color-mix(in srgb, ${m.region.fillColor ?? '#000000'} ${m.region.opacity ?? 100}%, transparent)`;
  }

  /** The corner watermark, placed and sized exactly as ClipPlanFactory.CreateWatermark does. */
  readonly monitorWatermarkStyle = computed(() => {
    const c = this.state.monitorCanvasPixels();
    return watermarkMarkStyle(this.state.effectiveWatermark(), c.width, c.height);
  });

  /** Text mark size: fills the box's height, unless the line would overflow its width. */
  brandFontSize(): string {
    const len = Math.max(1, (this.state.effectiveWatermark().text || 'yoursite.example').length);
    return `min(60cqh, calc(85cqw / ${len * 0.55}))`;
  }

  /**
   * Paints every Patch / Brand box from the footage beside it, each frame while any
   * exist - CSS has no way to show one part of a video somewhere else.
   */
  private schedulePatchPaint(): void {
    if (this.patchFrameId !== null) return;
    const paint = () => {
      this.patchFrameId = null;
      const canvases = this.patchCanvases?.toArray() ?? [];
      if (canvases.length === 0) return;
      this.paintPatches(canvases.map((c) => c.nativeElement));
      this.patchFrameId = requestAnimationFrame(paint);
    };
    this.patchFrameId = requestAnimationFrame(paint);
  }

  private paintPatches(canvases: HTMLCanvasElement[]): void {
    const img = this.state.activeClipIsImage()
      ? this.imageMonitorRefs?.find((ref) => ref.nativeElement.dataset['layer'] === this.activeLayer())?.nativeElement
      : undefined;
    const video = this.activeLayer() === 'A' ? this.videoMonitorARef?.nativeElement : this.videoMonitorBRef?.nativeElement;
    const source: CanvasImageSource | undefined = img ?? video;
    const sw = img ? img.naturalWidth : video?.videoWidth ?? 0;
    const sh = img ? img.naturalHeight : video?.videoHeight ?? 0;
    if (!source || sw === 0 || sh === 0) return;

    const regions = this.state.monitorEraseRegions();
    for (const canvas of canvases) {
      const m = regions.find((x) => x.index === Number(canvas.dataset['erase']));
      if (!m) continue;
      if (m.region.style === 'Clean') {
        this.paintClean(canvas, source, sw, sh, m);
        continue;
      }
      const origin = erasePatchOrigin(m.region);
      const w = (m.outer.width / 100) * sw;
      const h = (m.outer.height / 100) * sh;
      // Capped: a preview patch never needs more pixels than the monitor shows.
      const scale = Math.min(1, 480 / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      const soften = Math.min(cw, ch) * ((m.region.strength ?? ERASE_DEFAULT_STRENGTH) / 2000);
      ctx.filter = soften >= 0.5 ? `blur(${soften.toFixed(1)}px)` : 'none';
      try {
        ctx.drawImage(source, (origin.x / 100) * sw, (origin.y / 100) * sh, w, h, 0, 0, cw, ch);
      } catch {
        // A frame that is not decodable yet; the next tick paints it.
      }
    }
  }

  private cleanScratch?: HTMLCanvasElement;

  /**
   * A Clean box, rebuilt as EraseFilters.AppendClean does: the edge rows above and below
   * blended by height, the edge columns either side blended by width, mixed by which edge
   * is nearer. A side against the frame edge has nothing to read and is left out.
   */
  private paintClean(canvas: HTMLCanvasElement, source: CanvasImageSource, sw: number, sh: number, m: MonitorEraseRegion): void {
    const r = m.region;
    const top = r.y > 0.5, bottom = r.y + r.height < 99.5, left = r.x > 0.5, right = r.x + r.width < 99.5;
    const w = (r.width / 100) * sw, h = (r.height / 100) * sh;
    const scale = Math.min(1, 480 / Math.max(w, h));
    const cw = Math.max(2, Math.round(w * scale)), ch = Math.max(2, Math.round(h * scale));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // The box plus one ring of footage around it, two source pixels out like the export.
    const scratch = this.cleanScratch ??= document.createElement('canvas');
    const W = cw + 2, H = ch + 2;
    scratch.width = W;
    scratch.height = H;
    const sctx = scratch.getContext('2d', { willReadFrequently: true });
    if (!sctx) return;
    const px = 2 / scale;
    try {
      sctx.drawImage(source, (r.x / 100) * sw - px, (r.y / 100) * sh - px, w + 2 * px, h + 2 * px, 0, 0, W, H);
    } catch {
      return; // Not decodable yet; the next tick paints it.
    }

    let data: ImageData;
    try {
      data = sctx.getImageData(0, 0, W, H);
    } catch {
      return; // Footage from another origin cannot be read back; the box stays as it is.
    }
    const src = data.data;
    const out = ctx.createImageData(cw, ch);
    const o = out.data;
    const at = (x: number, y: number) => (y * W + x) * 4;
    for (let y = 1; y <= ch; y++) {
      const ty = y / (H - 1);
      for (let x = 1; x <= cw; x++) {
        const tx = x / (W - 1);
        const dy = top && bottom ? Math.min(y, H - 1 - y) : top ? y : H - 1 - y;
        const dx = left && right ? Math.min(x, W - 1 - x) : left ? x : W - 1 - x;
        const d = ((y - 1) * cw + (x - 1)) * 4;
        for (let c = 0; c < 3; c++) {
          const v = top && bottom ? src[at(x, 0) + c] * (1 - ty) + src[at(x, H - 1) + c] * ty
            : top ? src[at(x, 0) + c] : bottom ? src[at(x, H - 1) + c] : NaN;
          const hz = left && right ? src[at(0, y) + c] * (1 - tx) + src[at(W - 1, y) + c] * tx
            : left ? src[at(0, y) + c] : right ? src[at(W - 1, y) + c] : NaN;
          o[d + c] = isNaN(v) ? (isNaN(hz) ? 0 : hz) : isNaN(hz) ? v : (v * dx + hz * dy) / Math.max(0.001, dx + dy);
        }
        o[d + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  /** Moves or resizes one erase box by dragging it on the paused monitor. */
  startEraseDrag(event: PointerEvent, index: number, mode: 'move' | 'resize'): void {
    if (event.button !== 0) return;
    this.state.selectEraseRegion(index);
    if (this.state.isPlaying()) return;
    const frame = this.eraseFrameRef?.nativeElement;
    const clip = this.state.currentScheduledClip()?.clip ?? this.state.activeTargetClip();
    const start = clip ? this.state.clipTransformSetting(clip.id).eraseRegions[index] : undefined;
    if (!frame || !start) return;

    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);

    const rect = frame.getBoundingClientRect();
    const x0 = event.clientX, y0 = event.clientY;

    const onMove = (e: PointerEvent) => {
      const dx = ((e.clientX - x0) / rect.width) * 100;
      const dy = ((e.clientY - y0) / rect.height) * 100;
      this.state.updateEraseRegion(index, mode === 'move'
        ? {
            x: Math.max(0, Math.min(100 - start.width, start.x + dx)),
            y: Math.max(0, Math.min(100 - start.height, start.y + dy)),
          }
        : { width: start.width + dx, height: start.height + dy });
    };
    const onUp = (e: PointerEvent) => {
      target.releasePointerCapture(e.pointerId);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  }

  /**
   * Press on a block of text to select it, drag to place it. Moving only starts past a few
   * pixels, so a plain click selects without turning a named position into a custom one.
   * Near the middle it snaps to centre, the place a caption almost always belongs.
   */
  startTextDrag(event: PointerEvent, block: MonitorTextBlock): void {
    if (event.button !== 0) return;
    if (block.target.kind === 'item') this.state.selectTimelineItem(block.target.id);
    else this.state.selectFrameLayer(block.target.kind === 'frame' ? block.target.id : 'subtitles');
    if (this.state.isPlaying()) return;
    const frame = this.monitorContainerRef?.nativeElement;
    if (!frame) return;

    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);

    const rect = frame.getBoundingClientRect();
    const x0 = event.clientX, y0 = event.clientY;
    const startX = block.look.x, startY = block.look.y;
    let moving = false;

    const onMove = (e: PointerEvent) => {
      if (!moving && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return;
      moving = true;
      // A band is always full width; only its height means anything.
      let x = block.look.box === 'band' ? 50 : startX + ((e.clientX - x0) / rect.width) * 100;
      if (Math.abs(x - 50) < 3) x = 50;
      const y = startY + ((e.clientY - y0) / rect.height) * 100;
      this.state.moveTextBlock(block.target, x, y);
    };
    const onUp = (e: PointerEvent) => {
      handle.releasePointerCapture(e.pointerId);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  }

  /**
   * Press on a frame image to select it; drag it to move, or drag its corner to resize.
   * The image is centred on its point, so the corner moving by d widens it by 2d.
   */
  startFrameImageDrag(event: PointerEvent, image: FrameImage, mode: 'move' | 'resize'): void {
    if (event.button !== 0) return;
    this.state.selectFrameLayer(image.id);
    if (this.state.isPlaying()) return;
    const frame = this.monitorContainerRef?.nativeElement;
    if (!frame) return;

    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);

    const rect = frame.getBoundingClientRect();
    const x0 = event.clientX, y0 = event.clientY;
    let moving = false;

    const onMove = (e: PointerEvent) => {
      if (!moving && Math.hypot(e.clientX - x0, e.clientY - y0) < 3) return;
      moving = true;
      const dx = ((e.clientX - x0) / rect.width) * 100;
      const dy = ((e.clientY - y0) / rect.height) * 100;
      if (mode === 'resize') {
        this.state.updateFrameImage(image.id, { width: image.width + dx * 2 });
        return;
      }
      let x = image.x + dx;
      if (Math.abs(x - 50) < 2) x = 50;
      this.state.updateFrameImage(image.id, { x, y: image.y + dy });
    };
    const onUp = (e: PointerEvent) => {
      handle.releasePointerCapture(e.pointerId);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  }

  // --- frame pictures & videos -------------------------------------------------------

  /** A picture or video from the media library (or an image file) is being dragged over the frame. */
  readonly dropHover = signal(false);

  onMonitorDragOver(event: DragEvent): void {
    const fromLibrary = this.state.draggingAsset() !== null;
    const fromDesktop = Array.from(event.dataTransfer?.items ?? []).some((i) => i.kind === 'file' && i.type.startsWith('image/'));
    if (!fromLibrary && !fromDesktop) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dropHover.set(true);
  }

  onMonitorDragLeave(event: DragEvent): void {
    const into = event.relatedTarget as Node | null;
    if (into && (event.currentTarget as HTMLElement).contains(into)) return;
    this.dropHover.set(false);
  }

  onMonitorDrop(event: DragEvent): void {
    this.dropHover.set(false);
    const frame = this.monitorContainerRef?.nativeElement;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    if (this.state.dropOnMonitor(x, y, event.dataTransfer?.files ?? null)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  /** Centred on its point, then moved and scaled by its entrance or exit. */
  frameMediaTransform(im: MonitorFrameMedia): string {
    const m = im.motion;
    const x = m.dx !== 0 ? `calc(-50% + ${m.dx * 100}cqw)` : '-50%';
    const y = m.dy !== 0 ? `calc(-50% + ${m.dy * 100}cqh)` : '-50%';
    return `translate(${x}, ${y})${m.scale !== 1 ? ` scale(${m.scale})` : ''}`;
  }

  /**
   * The source sized and shifted inside its box so only the cropped part shows. Until the
   * source has been measured the box has no shape of its own, and the picture shows whole.
   */
  cropStyle(im: MonitorFrameMedia): Record<string, string> {
    if (im.aspect === null) return {};
    const keepW = 100 - im.crop.left - im.crop.right;
    const keepH = 100 - im.crop.top - im.crop.bottom;
    return {
      width: `${(100 * 100) / keepW}%`,
      height: `${(100 * 100) / keepH}%`,
      left: `${(-im.crop.left * 100) / keepW}%`,
      top: `${(-im.crop.top * 100) / keepH}%`,
    };
  }

  private syncFrameVideos(playing: boolean): void {
    const root = this.monitorContainerRef?.nativeElement;
    if (!root) return;
    const speed = this.state.playbackSpeed();
    root.querySelectorAll<HTMLVideoElement>('video.frame-video').forEach((v) => {
      const at = Number(v.dataset['at']);
      if (!Number.isFinite(at)) return;
      const drift = Math.abs(v.currentTime - at);
      if (!playing) {
        if (!v.paused) v.pause();
        if (drift > 0.04 && !v.seeking) v.currentTime = at;
        return;
      }
      v.playbackRate = speed;
      if (drift > 0.3 && !v.seeking) v.currentTime = at;
      if (v.paused) v.play().catch(() => undefined);
    });
  }

  /** Centred on its point; the entrance/exit offset is in 360-reference pixels like the export's. */
  textBlockTransform(b: MonitorTextBlock): string {
    const dy = b.offsetY !== 0 ? ` + ${b.offsetY} * 100cqmin / ${TEXT_REFERENCE_SHORT_SIDE}` : '';
    const scale = b.scale !== 1 ? ` scale(${b.scale})` : '';
    return b.look.box === 'band'
      ? `translateY(calc(-50%${dy}))${scale}`
      : `translate(-50%, calc(-50%${dy}))${scale}`;
  }

  textBandBackground(b: MonitorTextBlock): string | null {
    return b.look.box === 'band' && b.look.boxOpacity > 0 ? hexToRgba(b.look.boxColor, b.look.boxOpacity) : null;
  }

  /** One line's plate, stroke and shadow - drawtext's box, borderw and shadow. */
  textLineStyle(b: MonitorTextBlock): Record<string, string> {
    const l = b.look;
    return {
      background: l.box === 'box' && l.boxOpacity > 0 ? hexToRgba(l.boxColor, l.boxOpacity) : 'transparent',
      // The stroke is centred on the outline and painted under the fill, so twice the
      // width shows exactly drawtext's outward border.
      '-webkit-text-stroke': l.outlineWidth > 0
        ? `calc(${l.outlineWidth * 2} * 100cqmin / ${TEXT_REFERENCE_SHORT_SIDE}) ${l.outlineColor}`
        : '0',
      'text-shadow': l.shadow ? '0.0625em 0.0625em 0 rgba(0,0,0,0.7)' : 'none',
    };
  }

  /** Hides the part of a line not typed yet; generous top and bottom so shadows survive. */
  revealClip(shown: number | undefined): string | null {
    if (shown === undefined || shown >= 1) return null;
    return `inset(-50% ${((1 - shown) * 100).toFixed(2)}% -50% -10%)`;
  }

  toggleFullscreen(): void {
    const el = this.monitorContainerRef?.nativeElement;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      el.requestFullscreen().catch(() => undefined);
    }
  }

  captureSnapshot(): void {
    const video = this.activeLayer() === 'A'
      ? this.videoMonitorARef?.nativeElement
      : this.videoMonitorBRef?.nativeElement;

    if (!video || video.videoWidth === 0) {
      this.state.status.notify([ui('Play or load video to capture a snapshot frame.')]);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `snapshot_${Date.now()}.png`;
    a.click();
    this.state.snapshotFlash.set(true);
    setTimeout(() => this.state.snapshotFlash.set(false), 300);
  }
}
