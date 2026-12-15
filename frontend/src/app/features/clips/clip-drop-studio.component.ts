import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Asset, ClipFit, RenderJob, quickMergeBody } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { StatusService } from '../../core/services/status.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { LocaleService } from '../../core/services/locale.service';
import { StudioTextPipe, registerStudioLocale, ui } from './i18n/studio-text.pipe';

type AspectPreset = 'vertical' | 'wide' | 'square';

interface QueuedMediaItem {
  id: string;
  file: File;
  kind: 'video' | 'image';
  previewUrl: string;
}

const ASPECT_DIMS: Record<AspectPreset, { width: number; height: number }> = {
  vertical: { width: 1080, height: 1920 },
  wide: { width: 1920, height: 1080 },
  square: { width: 1080, height: 1080 },
};

const MAX_VIDEO_BYTES = 512 * 1024 * 1024;
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

@Component({
  selector: 'app-clip-drop-studio',
  standalone: true,
  imports: [StudioTextPipe, FormsModule, DecimalPipe, RouterLink, FileDropDirective],
  templateUrl: './clip-drop-studio.component.html',
  styleUrls: ['./clip-drop-studio.component.css'],
})
export class ClipDropStudioComponent {
  /** Lets `ui()` status lines follow the UI language picker. */
  private readonly uiLocale = registerStudioLocale(inject(LocaleService));
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly status = inject(StatusService);
  private readonly destroyRef = inject(DestroyRef);

  readonly visualItems = signal<QueuedMediaItem[]>([]);
  readonly musicFile = signal<File | null>(null);
  readonly musicVolume = signal(0.25);
  readonly muteClipAudio = signal(false);

  readonly projectTitle = signal('');
  readonly aspectPreset = signal<AspectPreset>('vertical');
  readonly fitMode = signal<ClipFit>('BlurredBackdrop');
  readonly transition = signal('Fade');
  readonly imageSeconds = signal(4);

  readonly busy = signal(false);
  readonly activeMode = signal<'video' | 'project' | null>(null);
  readonly progressMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly createdProjectId = signal<string | null>(null);
  readonly renderJob = signal<RenderJob | null>(null);
  readonly finishedJob = computed(() => {
    const job = this.renderJob();
    return job && (job.status === 'Completed' || job.status === 'CompletedWithWarnings') && job.hasOutput ? job : null;
  });
  readonly previewSrc = computed(() => {
    const job = this.finishedJob();
    return job ? this.api.previewUrl(job.jobId) : '';
  });
  readonly downloadSrc = computed(() => {
    const job = this.finishedJob();
    return job ? this.api.downloadUrl(job.jobId) : '';
  });

  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private itemSeq = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopPolling();
      for (const item of this.visualItems()) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
  }

  onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.onFilesAdded(Array.from(input.files));
    }
    input.value = '';
  }

  onMusicInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!this.isAudioFile(file)) {
      this.errorMessage.set(ui('{0}: choose an .mp3, .wav, or .m4a audio file.', file.name));
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      this.errorMessage.set(ui('{0} exceeds the 25 MB audio limit.', file.name));
      return;
    }
    this.errorMessage.set(null);
    this.musicFile.set(file);
  }

  onFilesAdded(files: File[]): void {
    this.errorMessage.set(null);
    const addedVisuals: QueuedMediaItem[] = [];
    const errors: string[] = [];

    for (const file of files) {
      if (this.isAudioFile(file)) {
        if (file.size > MAX_MEDIA_BYTES) {
          errors.push(ui('{0}: audio files can be at most 25 MB.', file.name));
        } else {
          this.musicFile.set(file);
        }
        continue;
      }

      if (this.isVideoFile(file)) {
        if (file.size > MAX_VIDEO_BYTES) {
          errors.push(ui('{0}: video clips can be at most 512 MB.', file.name));
          continue;
        }
        addedVisuals.push({
          id: `clip_${++this.itemSeq}`,
          file,
          kind: 'video',
          previewUrl: URL.createObjectURL(file),
        });
        continue;
      }

      if (this.isImageFile(file)) {
        if (file.size > MAX_MEDIA_BYTES) {
          errors.push(ui('{0}: images can be at most 25 MB.', file.name));
          continue;
        }
        addedVisuals.push({
          id: `img_${++this.itemSeq}`,
          file,
          kind: 'image',
          previewUrl: URL.createObjectURL(file),
        });
        continue;
      }

      errors.push(ui('{0}: unsupported format. Drop MP4, MOV, WebM, PNG, JPG, WebP, MP3, WAV, or M4A.', file.name));
    }

    if (addedVisuals.length > 0) {
      addedVisuals.sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }));
      this.visualItems.update((list) => [...list, ...addedVisuals]);
      if (!this.projectTitle().trim()) {
        const stem = addedVisuals[0].file.name.replace(/\.[^.]+$/, '');
        this.projectTitle.set(stem || 'Quick Clip Project');
      }
    }

    if (errors.length > 0) {
      this.errorMessage.set(errors[0]);
    }
  }

  moveItem(index: number, delta: -1 | 1): void {
    const target = index + delta;
    this.visualItems.update((list) => {
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  removeItem(id: string): void {
    this.visualItems.update((list) => {
      const removed = list.find((x) => x.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return list.filter((x) => x.id !== id);
    });
  }

  sortByName(): void {
    this.visualItems.update((list) =>
      [...list].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }))
    );
  }

  clearAll(): void {
    for (const item of this.visualItems()) {
      URL.revokeObjectURL(item.previewUrl);
    }
    this.visualItems.set([]);
    this.renderJob.set(null);
    this.createdProjectId.set(null);
    this.progressMessage.set(null);
    this.errorMessage.set(null);
  }

  async runDirectWorkflow(renderVideoNow: boolean): Promise<void> {
    const items = this.visualItems();
    if (items.length === 0 || this.busy()) return;

    this.stopPolling();
    this.busy.set(true);
    this.activeMode.set(renderVideoNow ? 'video' : 'project');
    this.errorMessage.set(null);
    this.renderJob.set(null);

    try {
      const dims = ASPECT_DIMS[this.aspectPreset()];
      const title = this.projectTitle().trim() || `Drop Studio (${new Date().toLocaleDateString()})`;
      this.progressMessage.set(ui('Creating project "{0}"…', title));

      const project = await firstValueFrom(this.api.createProject({
        name: title,
        description: 'Created from Drop Clips Studio',
        width: dims.width,
        height: dims.height,
        fps: 30,
        distributionIntent: 'Public',
      }));
      this.createdProjectId.set(project.id);

      const uploadedVisuals: { asset: Asset; kind: 'video' | 'image'; name: string }[] = [];
      for (let i = 0; i < items.length; i++) {
        this.progressMessage.set(ui('Uploading {0} of {1}: {2}…', i + 1, items.length, items[i].file.name));
        const asset = await firstValueFrom(this.api.uploadAsset(project.id, items[i].file));
        uploadedVisuals.push({ asset, kind: items[i].kind, name: items[i].file.name });
      }

      const orderedIds = uploadedVisuals.map((x) => x.asset.id);
      await firstValueFrom(this.api.saveClipOrder(project.id, orderedIds));

      let musicAssetId: string | null = null;
      const mf = this.musicFile();
      if (mf) {
        this.progressMessage.set(ui('Uploading audio: {0}…', mf.name));
        const audioAsset = await firstValueFrom(this.api.uploadAsset(project.id, mf));
        musicAssetId = audioAsset.id;
      }

      if (!renderVideoNow) {
        this.progressMessage.set(ui('Editable project created! Opening Video Editor…'));
        this.status.showNotice(ui('Project "{0}" created with {1} clip(s)!', project.name, uploadedVisuals.length));
        await this.router.navigate(['/projects', project.id, 'clips']);
        return;
      }

      this.progressMessage.set(ui('Queueing final video render…'));
      const trans = this.transition();
      const transSecs = trans === 'None' ? 0 : 0.5;
      const photoSecs = Math.min(30, Math.max(1, Number(this.imageSeconds()) || 4));
      const onlyImages = uploadedVisuals.every((x) => x.kind === 'image');

      let at = 0;
      const timelineItems = onlyImages
        ? uploadedVisuals.map((entry, idx) => {
            const item = {
              id: `drop_${idx}`,
              type: 'image' as const,
              trackId: 'V1',
              startTime: at,
              duration: photoSecs,
              src: entry.asset.id,
              name: entry.name,
              transform: { scale: 1, x: 0, y: 0, opacity: 1 },
            };
            at += photoSecs;
            return item;
          })
        : null;

      const job = await firstValueFrom(this.api.mergeClips(project.id, quickMergeBody(orderedIds, {
        exportName: title,
        fit: this.fitMode(),
        outputWidth: dims.width,
        outputHeight: dims.height,
        transition: trans,
        transitionSeconds: transSecs,
        muteClipAudio: !!musicAssetId && this.muteClipAudio(),
        backgroundMusicAssetId: musicAssetId,
        backgroundMusicVolume: musicAssetId ? this.musicVolume() : 0.25,
        timelineItems,
      })));

      this.renderJob.set(job);
      this.progressMessage.set(ui('Rendering final video…'));
      this.startPolling(job.jobId);
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : ui('Failed to process dropped clips.');
      this.errorMessage.set(msg);
      this.status.showError(msg);
      this.progressMessage.set(null);
      this.busy.set(false);
      this.activeMode.set(null);
    }
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private startPolling(jobId: string): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      void firstValueFrom(this.api.job(jobId, { silent: true }))
        .then((job) => {
          this.renderJob.set(job);
          if (job.status === 'Completed' || job.status === 'CompletedWithWarnings') {
            this.stopPolling();
            this.progressMessage.set(null);
            this.busy.set(false);
            this.activeMode.set(null);
            this.status.showNotice(ui('Your video is ready to preview & download!'));
          } else if (job.status === 'Failed' || job.status === 'Cancelled') {
            this.stopPolling();
            const err = job.errorMessage || ui('Video render failed.');
            this.errorMessage.set(err);
            this.progressMessage.set(null);
            this.busy.set(false);
            this.activeMode.set(null);
          }
        })
        .catch(() => {});
    }, 1500);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private isVideoFile(file: File): boolean {
    return file.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name);
  }

  private isImageFile(file: File): boolean {
    return file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);
  }

  private isAudioFile(file: File): boolean {
    return file.type.startsWith('audio/') || /\.(mp3|wav|m4a)$/i.test(file.name);
  }
}
