import { Component, OnDestroy, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import {
  BrandChannel, DEFAULT_BRAND_CHANNEL,
  CANVAS_PRESETS, DISTRIBUTION_INTENTS, WATERMARK_POSITIONS, WatermarkBody, WatermarkKind, WatermarkPosition,
  OutroBody, OutroKind, ProjectContentType, aspectRatioLabel, videoFormat,
} from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { LocaleService } from '../../core/services/locale.service';
import { MediaToolsService } from '../../core/services/media-tools.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { WatermarkPreviewComponent } from '../../shared/watermark-preview.component';

/** Project-wide settings: canvas, frame rate, intended use and the music bed. */
@Component({
  selector: 'app-project-settings',
  imports: [FormsModule, RouterLink, FileDropDirective, WatermarkPreviewComponent],
  templateUrl: './project-settings.component.html',
  styleUrls: ['./project-settings.component.css'],
})
export class ProjectSettingsComponent implements OnDestroy {
  readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly store = inject(ProjectStore);
  readonly status = inject(StatusService);
  protected readonly locale = inject(LocaleService);

  readonly presets = CANVAS_PRESETS;
  readonly intents = DISTRIBUTION_INTENTS;
  readonly watermarkPositions = WATERMARK_POSITIONS;
  readonly watermarkKinds: readonly { kind: WatermarkKind; label: string }[] = [
    { kind: 'None', label: 'No watermark' },
    { kind: 'Text', label: 'Text or site address' },
    { kind: 'Logo', label: 'Logo image' },
  ];
  readonly confirmingDelete = signal(false);
  readonly settingsTab = signal<'general' | 'branding' | 'danger'>('general');
  readonly globalWatermark = signal<WatermarkBody | null>(null);
  readonly globalOutro = signal<OutroBody | null>(null);
  readonly outroKinds: readonly { kind: OutroKind; label: string }[] = [
    { kind: 'None', label: 'No Outro Bumper' },
    { kind: 'Video', label: 'Outro Video Bumper' },
    { kind: 'Image', label: 'End-Card Graphic' },
  ];
  readonly outroTransitions: readonly string[] = ['Fade', 'Dissolve', 'None', 'WipeLeft', 'WipeRight'];
  readonly saveSuccess = signal<boolean>(false);
  /** The studio-wide image duration, shown as what a blank project setting falls back to. */
  readonly studioImageDuration = signal<number>(5);
  readonly isPlayingAudio = signal<boolean>(false);
  private previewAudioEl: HTMLAudioElement | null = null;

  /** -1 while the canvas does not match any preset. */
  presetIndex = -1;

  form = {
    name: '',
    description: '',
    width: 1920,
    height: 1080,
    fps: 30,
    distributionIntent: 'Personal' as string,
    acceptShareAlikeObligation: false,
    backgroundMusicAssetId: '',
    musicVolumePercent: 18,
    defaultWatermarkKind: 'None' as WatermarkKind,
    defaultWatermarkText: '',
    defaultWatermarkLogoId: '',
    defaultWatermarkPosition: 'TopRight' as WatermarkPosition,
    defaultWatermarkOpacity: 0.8,
    defaultWatermarkHeight: 5.5,
    defaultWatermarkMargin: 4,
    defaultWatermarkColor: '#ffffff',
    defaultWatermarkBackplate: 0.3,
    defaultOutroKind: 'None' as OutroKind,
    defaultOutroAssetId: '',
    defaultOutroDurationSeconds: 4,
    defaultOutroTransition: 'Fade',
    defaultOutroTransitionDurationFrames: 15,
    brandChannelId: DEFAULT_BRAND_CHANNEL as string,
    followChannelWatermark: true,
    contentType: 'video' as ProjectContentType,
    /** Null: use the studio-wide default. */
    imageDurationSeconds: null as number | null,
    useSharedAssets: true,
  };

  /**
   * The studio's brand channels (one per YouTube channel). globalWatermark / globalOutro
   * below hold the SELECTED channel's look - what "sync" copies and what the end card
   * falls back to - not necessarily the default channel's.
   */
  readonly channels = signal<BrandChannel[]>([]);

  selectedChannel(): BrandChannel | undefined {
    const list = this.channels();
    return list.find((c) => c.id === this.form.brandChannelId) ?? list.find((c) => c.isDefault);
  }

  /** Live watermark preview spec passed to the shared <app-watermark-preview>. */
  previewWatermarkBody(): WatermarkBody {
    return {
      kind: this.form.defaultWatermarkKind,
      text: this.form.defaultWatermarkText || '@MyStudio',
      logoAssetId: this.form.defaultWatermarkLogoId || null,
      position: this.form.defaultWatermarkPosition,
      opacity: this.form.defaultWatermarkOpacity,
      heightFraction: this.form.defaultWatermarkHeight / 100,
      marginFraction: this.form.defaultWatermarkMargin / 100,
      colorHex: this.form.defaultWatermarkColor,
      backplateOpacity: this.form.defaultWatermarkBackplate,
    };
  }

  /** Points globalWatermark / globalOutro at the form's channel. */
  private syncChannelBranding(): void {
    const c = this.selectedChannel();
    this.globalWatermark.set(c?.watermark ?? null);
    this.globalOutro.set(c?.outro ?? null);
    if (this.form.followChannelWatermark) this.showChannelWatermark();
  }

  /** Fills the (read-only while following) watermark controls with the channel's. */
  private showChannelWatermark(): void {
    const wm = this.globalWatermark();
    if (wm && wm.kind !== 'None') {
      this.applyGlobalBranding();
    } else {
      this.form.defaultWatermarkKind = 'None';
    }
  }

  /**
   * Follow: the channel's watermark, live - a new logo in Admin → Branding reaches this
   * project without touching it. Custom: this project's own, starting from what is shown.
   */
  setWatermarkSource(follow: boolean): void {
    this.form.followChannelWatermark = follow;
    if (follow) this.showChannelWatermark();
  }

  /**
   * Switching channel adopts its look: its watermark is copied in (still tunable here) and
   * the project's own outro is cleared so the export ends with the channel's end card.
   * Nothing is stored until Save.
   */
  onChannelChange(channelId: string): void {
    this.form.brandChannelId = channelId;
    this.syncChannelBranding(); // also shows its watermark when following
    this.form.defaultOutroKind = 'None';
    this.setEndCardPreview(null);
    this.status.notify([
      this.form.followChannelWatermark
        ? this.locale.t('studio.settings.usingChannelBoth', '', { name: this.channelLabel() })
        : this.locale.t('studio.settings.usingChannelEndCard', '', { name: this.channelLabel() }),
    ]);
  }

  constructor() {
    // Fills the form as soon as the project lands, and again if it is reloaded.
    effect(() => {
      const project = this.store.project();
      if (!project) return;

      const wm = project.defaultWatermark;
      this.form = {
        name: project.name,
        description: project.description ?? '',
        width: project.width,
        height: project.height,
        fps: project.fps,
        distributionIntent: project.distributionIntent,
        acceptShareAlikeObligation: project.acceptShareAlikeObligation,
        backgroundMusicAssetId: project.backgroundMusicAssetId ?? '',
        musicVolumePercent: Math.round(project.backgroundMusicVolume * 100),
        defaultWatermarkKind: (wm?.kind as WatermarkKind) ?? 'None',
        defaultWatermarkText: wm?.text ?? '',
        defaultWatermarkLogoId: wm?.logoAssetId ?? '',
        defaultWatermarkPosition: (wm?.position as WatermarkPosition) ?? 'TopRight',
        defaultWatermarkOpacity: wm?.opacity ?? 0.8,
        defaultWatermarkHeight: wm ? Math.round(wm.heightFraction * 1000) / 10 : 5.5,
        defaultWatermarkMargin: wm ? Math.round(wm.marginFraction * 1000) / 10 : 4,
        defaultWatermarkColor: wm?.colorHex ?? '#ffffff',
        defaultWatermarkBackplate: wm?.backplateOpacity ?? 0.3,
        defaultOutroKind: (project.defaultOutro?.kind as OutroKind) ?? 'None',
        defaultOutroAssetId: project.defaultOutro?.assetId ?? '',
        defaultOutroDurationSeconds: project.defaultOutro?.durationSeconds || 4,
        defaultOutroTransition: project.defaultOutro?.transition || 'Fade',
        defaultOutroTransitionDurationFrames: project.defaultOutro?.transitionDurationFrames || 15,
        brandChannelId: project.brandChannelId || DEFAULT_BRAND_CHANNEL,
        followChannelWatermark: project.followChannelWatermark ?? true,
        contentType: project.contentType ?? 'video',
        imageDurationSeconds: project.defaultImageDurationSeconds ?? null,
        useSharedAssets: project.useSharedAssets ?? true,
      };

      this.presetIndex = this.matchPreset(project.width, project.height);
      // untracked: the channel list arriving must not re-run this and wipe unsaved edits.
      untracked(() => this.syncChannelBranding());
    });

    inject(MediaToolsService).getMediaSettings().subscribe({
      next: (settings) => this.studioImageDuration.set(settings.defaultImageDurationSeconds || 5),
      // The placeholder keeps the built-in 5s; the interceptor reports the failure.
      error: () => this.studioImageDuration.set(5),
    });

    this.api.listBrandChannels().subscribe({
      next: (list) => {
        this.channels.set(list);
        this.syncChannelBranding();
      },
      error: () => {},
    });
  }

  applyGlobalBranding(): void {
    const wm = this.globalWatermark();
    if (!wm || wm.kind === 'None') return;

    this.form.defaultWatermarkKind = (wm.kind as WatermarkKind) ?? 'None';
    this.form.defaultWatermarkText = wm.text ?? '';
    this.form.defaultWatermarkLogoId = wm.logoAssetId ?? '';
    this.form.defaultWatermarkPosition = (wm.position as WatermarkPosition) ?? 'TopRight';
    this.form.defaultWatermarkOpacity = wm.opacity ?? 0.8;
    this.form.defaultWatermarkHeight = wm.heightFraction ? Math.round(wm.heightFraction * 1000) / 10 : 5.5;
    this.form.defaultWatermarkMargin = wm.marginFraction ? Math.round(wm.marginFraction * 1000) / 10 : 4;
    this.form.defaultWatermarkColor = wm.colorHex ?? '#ffffff';
    this.form.defaultWatermarkBackplate = wm.backplateOpacity ?? 0.3;
  }

  applyPreset(index: number): void {
    const preset = this.presets[index];
    if (!preset) return;

    this.form.width = preset.width;
    this.form.height = preset.height;
  }

  /**
   * What the size currently in the form makes. Read from the form rather than from the
   * saved project, so a custom width and height describe themselves as they are typed.
   */
  format(): string {
    return videoFormat(this.form.width, this.form.height);
  }

  formatClass(): string {
    return this.format() === 'Short' ? 'pill ok' : 'pill';
  }

  aspect(): string {
    return aspectRatioLabel(this.form.width, this.form.height);
  }

  /** Shows the preset that matches the saved canvas, or Custom when none does. */
  private matchPreset(width: number, height: number): number {
    return this.presets.findIndex((p) => p.width === width && p.height === height);
  }

  onPickLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.uploadLogo(file);
  }

  uploadLogo(file: File): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    this.status.run(this.api.uploadAsset(projectId, file), (asset) => {
      this.store.refreshAssets();
      this.form.defaultWatermarkLogoId = asset.id;
      if (!asset.hasAlpha) {
        this.status.notify([
          this.locale.t('studio.settings.noAlpha', '', { name: asset.name }),
        ]);
      }
    });
  }

  logoUrl(): string | null {
    const id = this.form.defaultWatermarkLogoId;
    if (!id) return null;
    if (id === this.globalWatermark()?.logoAssetId) {
      return this.api.globalLogoUrl(this.form.brandChannelId);
    }
    return this.api.assetUrl(id);
  }

  readonly getAspect = aspectRatioLabel;

  getPresetShortLabel(preset: { label: string; width: number; height: number }): string {
    const t = this.locale;
    if (preset.width === 1920 && preset.height === 1080) return t.t('studio.settings.preset1080');
    if (preset.width === 1280 && preset.height === 720) return t.t('studio.settings.preset720');
    if (preset.width === 1080 && preset.height === 1920) return t.t('studio.settings.presetShorts');
    if (preset.width === 1080 && preset.height === 1080) return t.t('studio.settings.presetSquare');
    return preset.label;
  }

  formatPosLabel(pos: WatermarkPosition | string): string {
    const t = this.locale;
    switch (pos) {
      case 'TopLeft': return '↖ ' + t.t('studio.settings.pos.topLeft');
      case 'TopCenter': return '↑ ' + t.t('studio.settings.pos.topCenter');
      case 'TopRight': return '↗ ' + t.t('studio.settings.pos.topRight');
      case 'BottomLeft': return '↙ ' + t.t('studio.settings.pos.bottomLeft');
      case 'BottomCenter': return '↓ ' + t.t('studio.settings.pos.bottomCenter');
      case 'BottomRight': return '↘ ' + t.t('studio.settings.pos.bottomRight');
      default: return pos;
    }
  }

  /** The selected channel's name, or "Default" in the UI language. */
  channelLabel(): string {
    return this.selectedChannel()?.name ?? this.locale.t('studio.common.default');
  }

  /** Watermark kind (None/Text/Logo) in the UI language; the stored value is unchanged. */
  wmKindLabel(kind: string | null | undefined): string {
    if (!kind) return '';
    return this.locale.t(`studio.settings.wmKind.${kind.toLowerCase()}`, kind);
  }

  /** Outro kind (None/Video/Image/Card) in the UI language. */
  outroKindLabel(kind: string | null | undefined): string {
    if (!kind) return '';
    return this.locale.t(`studio.settings.outroKind.${kind.toLowerCase()}`, kind);
  }

  /** Outro transition name in the UI language. */
  transitionLabel(transition: string | null | undefined): string {
    if (!transition) return '';
    return this.locale.t(`studio.settings.transition.${transition.toLowerCase()}`, transition);
  }

  onDimensionChange(): void {
    this.presetIndex = this.matchPreset(this.form.width, this.form.height);
  }

  selectPreset(index: number): void {
    this.presetIndex = index;
    if (index >= 0) {
      this.applyPreset(index);
    }
  }

  setFps(fps: number): void {
    this.form.fps = fps;
  }

  setDistributionIntent(intent: string): void {
    this.form.distributionIntent = intent;
  }

  setWatermarkKind(kind: WatermarkKind): void {
    this.form.defaultWatermarkKind = kind;
  }

  setWatermarkPosition(pos: WatermarkPosition): void {
    this.form.defaultWatermarkPosition = pos;
  }

  applyGlobalOutro(): void {
    const o = this.globalOutro();
    if (!o || o.kind === 'None') return;
    // A project with no outro of its own already ends with the studio's, and a QR card
    // has fields this page does not edit - so "use the global card" means "None" here.
    if (o.kind === 'Card') {
      this.form.defaultOutroKind = 'None';
      return;
    }
    this.form.defaultOutroKind = (o.kind as OutroKind) ?? 'None';
    this.form.defaultOutroAssetId = o.assetId ?? '';
    this.form.defaultOutroDurationSeconds = o.durationSeconds || 4;
    this.form.defaultOutroTransition = o.transition || 'Fade';
    this.form.defaultOutroTransitionDurationFrames = o.transitionDurationFrames || 15;
  }

  setOutroKind(kind: OutroKind): void {
    this.form.defaultOutroKind = kind;
  }

  setOutroTransition(trans: string): void {
    this.form.defaultOutroTransition = trans;
  }

  onPickOutroMedia(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.uploadOutroMedia(file);
  }

  uploadOutroMedia(file: File): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    this.status.run(this.api.uploadAsset(projectId, file), (asset) => {
      this.store.refreshAssets();
      this.form.defaultOutroAssetId = asset.id;
      if (asset.kind === 'Video') {
        this.form.defaultOutroKind = 'Video';
      } else if (asset.kind === 'Image') {
        this.form.defaultOutroKind = 'Image';
      }
    });
  }

  clearOutroMedia(): void {
    this.form.defaultOutroAssetId = '';
    this.form.defaultOutroKind = 'None';
  }

  // --- What the export actually ends with -------------------------------------------
  // A project set to "None" still ends with the studio's card, which this page cannot
  // edit - so it is named and rendered here rather than leaving the end a surprise.

  readonly endCardPreviewUrl = signal<string | null>(null);
  readonly endCardPreviewBusy = signal(false);
  readonly endCardPreviewError = signal<string | null>(null);

  /** 'project' | 'global' | 'none' - which outro the next export uses. */
  endCardSource(): 'project' | 'global' | 'none' {
    if (this.form.defaultOutroKind !== 'None') return 'project';
    const g = this.globalOutro();
    return g && g.kind !== 'None' ? 'global' : 'none';
  }

  endCardLabel(): string {
    switch (this.endCardSource()) {
      case 'project':
        return this.form.defaultOutroKind === 'Video'
          ? this.locale.t('studio.settings.endOwnVideo')
          : this.locale.t('studio.settings.endOwnImage');
      case 'global': {
        const g = this.globalOutro()!;
        const name = this.channelLabel();
        if (g.kind === 'Card') {
          return g.headline
            ? this.locale.t('studio.settings.endChannelCardHeadline', '', { name, headline: g.headline })
            : this.locale.t('studio.settings.endChannelCard', '', { name });
        }
        return this.locale.t('studio.settings.endChannelOutro', '', { name, kind: this.outroKindLabel(g.kind) });
      }
      default:
        return this.locale.t('studio.settings.endNone');
    }
  }

  /** Renders the end card exactly as the export would, using the unsaved form. */
  previewEndCard(): void {
    const projectId = this.store.projectId();
    if (!projectId) return;
    this.endCardPreviewBusy.set(true);
    this.endCardPreviewError.set(null);
    this.api.previewProjectOutro(projectId, this.outroBody()).subscribe({
      next: (blob) => {
        this.setEndCardPreview(blob);
        this.endCardPreviewBusy.set(false);
      },
      error: () => {
        this.setEndCardPreview(null);
        this.endCardPreviewBusy.set(false);
        this.endCardPreviewError.set(this.locale.t('studio.settings.endPreviewFailed'));
      },
    });
  }

  private setEndCardPreview(blob: Blob | null): void {
    const previous = this.endCardPreviewUrl();
    if (previous) URL.revokeObjectURL(previous);
    this.endCardPreviewUrl.set(blob ? URL.createObjectURL(blob) : null);
  }

  private outroBody(): OutroBody {
    return {
      kind: this.form.defaultOutroKind,
      assetId: this.form.defaultOutroAssetId || null,
      durationSeconds: this.form.defaultOutroDurationSeconds,
      transition: this.form.defaultOutroTransition,
      transitionDurationFrames: this.form.defaultOutroTransitionDurationFrames,
    };
  }

  outroMediaUrl(): string | null {
    const id = this.form.defaultOutroAssetId;
    if (!id) return null;
    if (id === this.globalOutro()?.assetId) {
      return this.api.globalOutroMediaUrl(this.form.brandChannelId);
    }
    return this.api.assetUrl(id);
  }

  toggleAudioPreview(): void {
    if (!this.form.backgroundMusicAssetId) return;
    if (this.isPlayingAudio()) {
      this.stopAudioPreview();
    } else {
      const url = this.api.assetUrl(this.form.backgroundMusicAssetId);
      const audio = new Audio(url);
      audio.volume = Math.max(0.01, this.form.musicVolumePercent / 100);
      audio.onended = () => this.isPlayingAudio.set(false);
      audio.onerror = () => this.isPlayingAudio.set(false);
      audio.play().then(() => {
        this.previewAudioEl = audio;
        this.isPlayingAudio.set(true);
      }).catch(() => {
        this.isPlayingAudio.set(false);
      });
    }
  }

  stopAudioPreview(): void {
    if (this.previewAudioEl) {
      this.previewAudioEl.pause();
      this.previewAudioEl.currentTime = 0;
      this.previewAudioEl = null;
    }
    this.isPlayingAudio.set(false);
  }

  save(): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    const imageSeconds = this.form.imageDurationSeconds;
    if (imageSeconds !== null && (!Number.isFinite(imageSeconds) || imageSeconds < 0.5 || imageSeconds > 120)) {
      this.status.notify([this.locale.t('studio.settings.imageDurationInvalid')]);
      return;
    }

    this.status.run(
      this.api.updateProject(projectId, {
        name: this.form.name,
        brandChannelId: this.form.brandChannelId || DEFAULT_BRAND_CHANNEL,
        followChannelWatermark: this.form.followChannelWatermark,
        contentType: this.form.contentType,
        description: this.form.description.trim() || undefined,
        width: this.form.width,
        height: this.form.height,
        fps: this.form.fps,
        distributionIntent: this.form.distributionIntent,
        acceptShareAlikeObligation: this.form.acceptShareAlikeObligation,
        backgroundMusicAssetId: this.form.backgroundMusicAssetId || null,
        backgroundMusicVolume: this.form.musicVolumePercent / 100,
        // 0 tells the server to go back to the studio-wide default.
        defaultImageDurationSeconds: imageSeconds ?? 0,
        useSharedAssets: this.form.useSharedAssets,
        defaultWatermark: {
          kind: this.form.defaultWatermarkKind,
          text: this.form.defaultWatermarkText.trim() || null,
          logoAssetId: this.form.defaultWatermarkLogoId || null,
          position: this.form.defaultWatermarkPosition,
          opacity: this.form.defaultWatermarkOpacity,
          heightFraction: this.form.defaultWatermarkHeight / 100,
          marginFraction: this.form.defaultWatermarkMargin / 100,
          colorHex: this.form.defaultWatermarkColor,
          backplateOpacity: this.form.defaultWatermarkBackplate,
        },
        defaultOutro: this.outroBody(),
      }),
      (project) => {
        this.store.project.set(project);
        // A frame-rate change rewrites every scene's frame counts server-side.
        this.store.refreshScenes();
        this.saveSuccess.set(true);
        setTimeout(() => this.saveSuccess.set(false), 3000);
      });
  }

  deleteProject(): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    this.status.run(this.api.deleteProject(projectId), () => {
      void this.router.navigate(['/projects']);
    });
  }

  ngOnDestroy(): void {
    this.stopAudioPreview();
    this.setEndCardPreview(null);
  }
}
