import { Component, ElementRef, HostListener, OnDestroy, ViewChild, computed, effect, inject, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { Clip, DEFAULT_BRAND_CHANNEL } from '../../core/models/api.models';
import { GoogleDriveStatus, PhoneHandoff, isValidDriveFolderName } from '../../core/models/youtube.models';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { TopicPickerComponent } from '../../shared/topic-picker.component';
import { StudioStateService } from './services/studio-state.service';
import { StudioHeaderComponent } from './components/studio-header/studio-header.component';
import { MediaDockComponent } from './components/media-dock/media-dock.component';
import { VideoViewportComponent } from './components/video-viewport/video-viewport.component';
import { InspectorDockComponent } from './components/inspector-dock/inspector-dock.component';
import { TimelineDockComponent } from './components/timeline-dock/timeline-dock.component';
import { TransferDialogComponent } from './components/transfer-dialog/transfer-dialog.component';
import { FrameCropDialogComponent } from './components/frame-crop-dialog/frame-crop-dialog.component';
import { PhotoStoryComponent } from './components/photo-story/photo-story.component';
import { AutoShortsComponent } from './components/auto-shorts/auto-shorts.component';
import { StyleStudioDialogComponent } from './components/style-studio-dialog/style-studio-dialog.component';
import { clipboardFiles } from '../../shared/file-drop.directive';
import { YouTubePublishDialogComponent } from '../../shared/youtube-publish-dialog.component';
import { MediaInspectorDialogComponent } from '../../shared/transcript/media-inspector-dialog.component';
import { lastApplied, loadStoredLibrary, spokenText } from './components/inspector-dock/tabs/voice-script-library';
import { StudioEnglishTextPipe, StudioTextPipe, ui } from './i18n/studio-text.pipe';

@Component({
  selector: 'app-clip-studio',
  standalone: true,
  providers: [StudioStateService],
  imports: [StudioTextPipe, StudioEnglishTextPipe,
    CommonModule,
    FormsModule,
    TopicPickerComponent,
    StudioHeaderComponent,
    MediaDockComponent,
    VideoViewportComponent,
    InspectorDockComponent,
    TimelineDockComponent,
    TransferDialogComponent,
    FrameCropDialogComponent,
    PhotoStoryComponent,
    AutoShortsComponent,
    StyleStudioDialogComponent,
    RouterLink,
    YouTubePublishDialogComponent,
    MediaInspectorDialogComponent,
  ],
  templateUrl: './clip-studio.component.html',
  // The editor is colour-critical (preview, timeline), so it keeps the dark palette in either theme.
  host: { 'data-theme': 'dark' },
  styleUrls: ['./clip-studio.component.css'],
})
export class ClipStudioComponent implements OnDestroy {
  readonly state = inject(StudioStateService);
  readonly mobilePanel = signal<'preview' | 'media' | 'inspector'>('preview');

  /** Only the id: a reload of the same project must not throw the open timeline away. */
  private readonly openProjectId = computed(() => this.state.store.project()?.id ?? null);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly editParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('edit'))), { initialValue: null });
  private readonly openParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('open'))), { initialValue: null });

  readonly splitPreviewingPart = signal<number | null>(null);
  @ViewChild('part1Video') part1VideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('part2Video') part2VideoRef?: ElementRef<HTMLVideoElement>;

  constructor() {
    // Loads once the project lands, and again whenever a DIFFERENT project does. This route's
    // own paramMap never changes - :projectId belongs to the parent route - so subscribing
    // to it loaded nothing on a direct visit and never noticed a switch of project.
    // Which cut (video / Short) is open lives in the URL, so a link or a reload reopens it.
    effect(() => {
      const projectId = this.openProjectId();
      const editId = this.editParam();
      if (!projectId) return;
      untracked(() => {
        if (this.openParam() === 'auto-shorts') {
          this.state.autoShortsOpen.set(true);
        }
        if (editId) {
          this.state.loadStudio(editId);
          this.setEndCardPreview(null);
          return;
        }
        // No cut named: open the one worked on most recently.
        this.state.api.listEdits(projectId).subscribe({
          next: (list) => {
            if (this.openProjectId() !== projectId || !list[0]) return;
            this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { edit: list[0].id },
              queryParamsHandling: 'merge',
              replaceUrl: true,
            });
          },
          error: () => this.state.status.error.set(ui("Could not load this project's videos.")),
        });
      });
    });

    effect(() => {
      // Sync frame preview when split point changes
      const prompt = this.state.splitPrompt();
      this.state.splitPromptSeconds();
      if (prompt) {
        setTimeout(() => this.updateSplitVideoFrames(), 30);
      }
    });

    // The end card falls back to the project's brand channel, so it follows the project.
    effect(() => {
      const project = this.state.store.project();
      if (!project) return;
      const channelId = project.brandChannelId || DEFAULT_BRAND_CHANNEL;
      untracked(() => this.state.api.listBrandChannels().subscribe({
        next: (list) => {
          if (this.openProjectId() !== project.id) return; // answered after a project switch
          const channel = list.find((c) => c.id === channelId) ?? list.find((c) => c.isDefault);
          this.state.globalOutro.set(channel?.outro ?? null);
          this.state.brandChannelName.set(channel?.name ?? null);
          this.state.channelWatermark.set(channel?.watermark ?? null);
        },
        error: () => this.state.globalOutro.set(null),
      }));
    });

    // Back from connecting a channel on Google: reopen the dialog for the same render.
    const reopen = this.route.snapshot.queryParamMap.get('youtubePublish');
    if (reopen && /^[A-Za-z0-9_-]{1,64}$/.test(reopen)) {
      this.publishJobId.set(reopen);
      void this.router.navigate([], {
        relativeTo: this.route, queryParams: { youtubePublish: null }, queryParamsHandling: 'merge', replaceUrl: true,
      });
    }

    // Load Drive connections when the Export modal opens so Topic & Save to Drive are ready immediately.
    effect(() => {
      if (this.state.exportModalOpen()) {
        untracked(() => this.ensureDrivesLoaded());
      }
    });
  }

  ensureDrivesLoaded(): void {
    if (this.drives() !== null) return;
    this.youtube.driveConnections().pipe(catchError(() => of([] as GoogleDriveStatus[]))).subscribe((list) => {
      this.drives.set(list);
      const first = list.find((d) => d.connected && !d.needsReconnect) ?? list[0];
      if (first) this.pickDriveChannel(first.channelId ?? '');
      if (this.topicId() && this.anyDriveConnected()) {
        this.state.exportSaveToDrive.set(true);
      }
    });
  }

  pickExportTopic(id: string | null): void {
    this.topicId.set(id);
    this.state.exportTopicId.set(id);
    if (id && this.anyDriveConnected()) {
      this.state.exportSaveToDrive.set(true);
    }
  }

  setExportDriveFolder(folder: string): void {
    this.driveFolder.set(folder);
    this.state.exportDriveFolderName.set(folder.trim() || null);
  }

  // --- Finished export: upload it to YouTube as a draft, or copy its description ---

  /** The render whose Publish to YouTube dialog is open. */
  readonly publishJobId = signal<string | null>(null);
  readonly descriptionCopy = signal<'idle' | 'busy' | 'copied' | 'failed'>('idle');

  // --- Save finished export directly to Google Drive ---
  private readonly youtube = inject(YouTubePublishService);
  readonly drivePanelOpen = signal(false);
  readonly drives = signal<GoogleDriveStatus[] | null>(null);
  readonly driveChannelId = signal('');
  readonly driveTarget = computed(() =>
    (this.drives() ?? []).find((d) => (d.channelId ?? '') === this.driveChannelId()) ?? null);
  readonly driveFolder = signal('');
  readonly topicId = signal<string | null>(null);
  readonly driveFolders = signal<string[]>([]);
  readonly driveCopy = signal<PhoneHandoff | null>(null);
  readonly driveError = signal<string | null>(null);
  readonly driveConnectBusy = signal(false);
  readonly driveSaving = computed(() => this.driveCopy()?.state === 'Sending');
  readonly anyDriveConnected = computed(() => (this.drives() ?? []).some((d) => d.connected && !d.needsReconnect));
  readonly driveFolderError = computed<string | null>(() => {
    const name = this.driveFolder().trim();
    return name && !isValidDriveFolderName(name)
      ? ui('Use up to 100 letters, digits, spaces and - _ . ( ) &.')
      : null;
  });
  private drivePollTimer: ReturnType<typeof setTimeout> | null = null;

  toggleDrivePanel(jobId: string): void {
    const next = !this.drivePanelOpen();
    this.drivePanelOpen.set(next);
    this.driveError.set(null);
    if (!next) return;

    if (this.drives() === null) {
      this.youtube.driveConnections().pipe(catchError(() => of([] as GoogleDriveStatus[]))).subscribe((list) => {
        this.drives.set(list);
        const first = list.find((d) => d.connected && !d.needsReconnect) ?? list[0];
        if (first) this.pickDriveChannel(first.channelId ?? '');
      });
    }
    this.youtube.handoffs(jobId).pipe(catchError(() => of([] as PhoneHandoff[]))).subscribe((list) => {
      const latest = list.find((h) => h.saveOnly) ?? list[0];
      if (latest) {
        this.driveCopy.set(latest);
        if (latest.state === 'Sending') this.pollDriveCopy(latest.id);
      }
    });
  }

  pickDriveChannel(channelId: string): void {
    this.driveChannelId.set(channelId);
    this.state.exportDriveChannelId.set(channelId || null);
    const target = (this.drives() ?? []).find((d) => (d.channelId ?? '') === channelId);
    const defaultFolder = target?.folderName || 'AnimStudio Shorts';
    this.driveFolder.set(defaultFolder);
    this.state.exportDriveFolderName.set(defaultFolder);
    this.driveFolders.set([]);
    if (target?.connected && !target.needsReconnect) {
      this.youtube.driveFolders(channelId || null).pipe(catchError(() => of([] as string[]))).subscribe((folders) => {
        if (this.driveChannelId() === channelId) this.driveFolders.set(folders);
      });
    }
  }

  saveExportToDrive(jobId: string): void {
    if (this.driveSaving() || this.driveFolderError()) return;
    const folder = this.driveFolder().trim() || this.driveTarget()?.folderName || 'AnimStudio Shorts';
    if (!isValidDriveFolderName(folder)) return;
    this.driveError.set(null);
    this.youtube.saveToDrive(jobId, {
      channelId: this.driveChannelId() || null,
      folderName: folder,
      topicId: this.topicId(),
    }).subscribe({
      next: (copy) => {
        this.driveCopy.set(copy);
        this.pollDriveCopy(copy.id);
      },
      error: (e: Error) => {
        this.driveError.set(e.message || ui('Could not start Google Drive upload.'));
      },
    });
  }

  connectGoogleDrive(jobId: string): void {
    this.driveConnectBusy.set(true);
    this.driveError.set(null);
    this.youtube.startDriveConnect(this.publishReturnPath(jobId), this.driveChannelId() || null).subscribe({
      next: (url) => {
        if (!url.startsWith('https://accounts.google.com/')) {
          this.driveError.set(ui('Unexpected Google sign-in URL.'));
          this.driveConnectBusy.set(false);
          return;
        }
        window.location.assign(url);
      },
      error: (e: Error) => {
        this.driveError.set(e.message || ui('Could not connect Google Drive.'));
        this.driveConnectBusy.set(false);
      },
    });
  }

  private pollDriveCopy(handoffId: string): void {
    if (this.drivePollTimer !== null) clearTimeout(this.drivePollTimer);
    this.drivePollTimer = null;
    if (this.driveCopy()?.state !== 'Sending') return;
    this.drivePollTimer = setTimeout(() => {
      this.youtube.handoff(handoffId).subscribe({
        next: (updated) => {
          this.driveCopy.set(updated);
          this.pollDriveCopy(handoffId);
        },
        error: () => this.pollDriveCopy(handoffId),
      });
    }, 1500);
  }

  /** Where Google sign-in returns to: this cut, with the dialog reopened for the same render. */
  publishReturnPath(jobId: string): string {
    const tree = this.router.createUrlTree([], {
      relativeTo: this.route, queryParams: { youtubePublish: jobId }, queryParamsHandling: 'merge',
    });
    return this.router.serializeUrl(tree);
  }

  copyYouTubeDescription(jobId: string): void {
    if (this.descriptionCopy() === 'busy') return;
    this.descriptionCopy.set('busy');
    this.state.api.timelineText(jobId, 'youtube').subscribe({
      next: (text) => navigator.clipboard.writeText(text).then(
        () => this.flashCopy('copied'),
        () => this.flashCopy('failed')),
      error: () => this.flashCopy('failed'),
    });
  }

  readonly scriptCopy = signal<'idle' | 'copied' | 'failed' | 'none'>('idle');

  /** Copies the words of the voiceover script on A1 (the one applied last), for the description or captions. */
  copyVoiceScript(): void {
    const projectId = this.state.store.projectId();
    const library = projectId ? loadStoredLibrary(projectId) : null;
    const script = library ? lastApplied(library) : null;
    const text = script ? spokenText(script.text) : '';
    const flash = (result: 'copied' | 'failed' | 'none') => {
      this.scriptCopy.set(result);
      setTimeout(() => this.scriptCopy.set('idle'), 2500);
    };
    if (!text) {
      flash('none');
      return;
    }
    navigator.clipboard.writeText(text).then(() => flash('copied'), () => flash('failed'));
  }

  private flashCopy(result: 'copied' | 'failed'): void {
    this.descriptionCopy.set(result);
    setTimeout(() => this.descriptionCopy.set('idle'), 2500);
  }

  ngOnDestroy(): void {
    this.setEndCardPreview(null);
    if (this.drivePollTimer !== null) clearTimeout(this.drivePollTimer);
  }

  // --- Export dialog: which end card the export appends, and a rendered preview of it ---

  readonly endCardPreviewUrl = signal<string | null>(null);
  readonly endCardPreviewBusy = signal(false);
  readonly endCardPreviewError = signal<string | null>(null);

  previewEndCard(): void {
    const projectId = this.state.store.projectId();
    if (!projectId) return;
    const res = this.state.exportResolution();
    const format = res === 'short_9_16' ? 'vertical' : res === 'square_1_1' ? 'square' : 'landscape';
    this.endCardPreviewBusy.set(true);
    this.endCardPreviewError.set(null);
    this.state.api.previewProjectOutro(projectId, null, format).subscribe({
      next: (blob) => {
        if (this.openProjectId() !== projectId) return;
        this.setEndCardPreview(blob);
        this.endCardPreviewBusy.set(false);
      },
      error: () => {
        this.setEndCardPreview(null);
        this.endCardPreviewBusy.set(false);
        this.endCardPreviewError.set(ui('Could not render the end card. Check Settings → Outro or Admin → Branding.'));
      },
    });
  }

  private setEndCardPreview(blob: Blob | null): void {
    const previous = this.endCardPreviewUrl();
    if (previous) URL.revokeObjectURL(previous);
    this.endCardPreviewUrl.set(blob ? URL.createObjectURL(blob) : null);
  }

  updateSplitVideoFrames(): void {
    const prompt = this.state.splitPrompt();
    if (!prompt) return;
    const origTrimStart = prompt.clip.trimStartSeconds ?? 0;
    const splitPoint = origTrimStart + this.state.splitPromptPart1Duration();

    const v1 = this.part1VideoRef?.nativeElement;
    if (v1 && this.splitPreviewingPart() !== 1) {
      if (Math.abs(v1.currentTime - splitPoint) > 0.05) {
        v1.currentTime = Math.max(0, splitPoint);
      }
    }
    const v2 = this.part2VideoRef?.nativeElement;
    if (v2 && this.splitPreviewingPart() !== 2) {
      if (Math.abs(v2.currentTime - splitPoint) > 0.05) {
        v2.currentTime = Math.max(0, splitPoint);
      }
    }
  }

  toggleSplitPreviewPart(part: 1 | 2, prompt: { clip: Clip; clipStart: number; clipEnd: number }): void {
    const v1 = this.part1VideoRef?.nativeElement;
    const v2 = this.part2VideoRef?.nativeElement;
    const targetVideo = part === 1 ? v1 : v2;
    const otherVideo = part === 1 ? v2 : v1;

    if (otherVideo && !otherVideo.paused) {
      otherVideo.pause();
    }

    if (this.splitPreviewingPart() === part) {
      this.stopSplitPreview();
      return;
    }

    if (!targetVideo) return;

    const origTrimStart = prompt.clip.trimStartSeconds ?? 0;
    const p1Dur = this.state.splitPromptPart1Duration();
    const startSec = part === 1 ? origTrimStart : origTrimStart + p1Dur;

    targetVideo.currentTime = Math.max(0, startSec);
    targetVideo.volume = 1.0;
    this.splitPreviewingPart.set(part);

    targetVideo.play().catch(() => this.stopSplitPreview());
  }

  onSplitVideoTimeUpdate(part: 1 | 2, prompt: { clip: Clip; clipStart: number; clipEnd: number }): void {
    if (this.splitPreviewingPart() !== part) return;
    const targetVideo = part === 1 ? this.part1VideoRef?.nativeElement : this.part2VideoRef?.nativeElement;
    if (!targetVideo) return;

    const origTrimStart = prompt.clip.trimStartSeconds ?? 0;
    const p1Dur = this.state.splitPromptPart1Duration();
    const endSec = part === 1
      ? origTrimStart + p1Dur
      : origTrimStart + (prompt.clip.durationSeconds ?? 5.0);

    if (targetVideo.currentTime >= endSec) {
      this.stopSplitPreview();
      targetVideo.currentTime = origTrimStart + p1Dur;
    }
  }

  stopSplitPreview(): void {
    const v1 = this.part1VideoRef?.nativeElement;
    if (v1 && !v1.paused) v1.pause();
    const v2 = this.part2VideoRef?.nativeElement;
    if (v2 && !v2.paused) v2.pause();
    this.splitPreviewingPart.set(null);
  }

  cancelSplit(): void {
    this.stopSplitPreview();
    this.state.cancelSplitPrompt();
  }

  confirmSplit(): void {
    this.stopSplitPreview();
    this.state.confirmSplitPrompt();
  }

  confirmSplitKeepPart(part: 1 | 2): void {
    this.stopSplitPreview();
    this.state.confirmSplitKeepPart(part);
  }


  /** Ctrl+V: files or a screenshot on the clipboard go to the media dock, otherwise copied clips. */
  @HostListener('document:paste', ['$event'])
  handleGlobalPaste(event: ClipboardEvent): void {
    if (event.defaultPrevented) return; // a file-drop zone (e.g. an open dialog) already took it
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    event.preventDefault();
    const files = clipboardFiles(event);
    if (files.length > 0) {
      this.state.uploadFiles(files);
    } else {
      this.state.pasteClips();
    }
  }

  // Global Keyboard Shortcuts Guardrail (Guardrail 5)
  @HostListener('window:keydown', ['$event'])
  handleGlobalKeydown(event: KeyboardEvent): void {
    // The inspector has its own keys (Space plays the file in it); the timeline's wait.
    if (this.state.inspectTarget()) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return; // Ignore hotkeys when typing in forms or text fields
    }

    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase();
      if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        this.state.redo();
      } else if (key === 'z') {
        event.preventDefault();
        this.state.undo();
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        this.state.saveDraft();
      } else if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        this.state.selectAllTimelineClips();
      } else if (event.key.toLowerCase() === 'd') {
        event.preventDefault();
        this.state.duplicateSelectedTimelineItem();
      } else if (event.key.toLowerCase() === 'c') {
        event.preventDefault();
        this.state.copySelectedClips();
      } else if (event.key.toLowerCase() === 'x') {
        event.preventDefault();
        this.state.cutSelectedClips();
      } else if (event.key.toLowerCase() === 'v') {
        // Left to the browser so a paste event fires: handleGlobalPaste decides between
        // uploading copied files and pasting copied clips. Preventing it here would
        // swallow the event and the files with it.
      } else if (event.code === 'ArrowLeft') {
        // The one-second jog used to live on Shift+Arrow; Shift now extends the
        // clip selection, which is the more useful thing to have on the easier chord.
        event.preventDefault();
        this.state.step(-1.0);
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        this.state.step(1.0);
      }
      return;
    }

    // Alt+Arrow shuffles the selected clips through the cut order.
    if (event.altKey && (event.code === 'ArrowLeft' || event.code === 'ArrowRight')) {
      event.preventDefault();
      this.state.moveSelectedClips(event.code === 'ArrowRight' ? 1 : -1);
      return;
    }

    switch (event.code) {
      case 'Space':
        event.preventDefault();
        this.state.togglePlayback();
        break;
      case 'KeyS':
        event.preventDefault();
        this.state.splitClipAtPlayhead();
        break;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        this.state.deleteOrRemoveCurrentSelection();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (this.state.canNudgeSelected()) {
          this.state.nudgeAnySelected(-1, event.shiftKey ? 1.0 : 0.2);
        } else if (event.shiftKey) {
          this.state.extendClipSelection(-1);
        } else {
          this.state.step(-1 / 30);
        }
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (this.state.canNudgeSelected()) {
          this.state.nudgeAnySelected(1, event.shiftKey ? 1.0 : 0.2);
        } else if (event.shiftKey) {
          this.state.extendClipSelection(1);
        } else {
          this.state.step(1 / 30);
        }
        break;
      case 'KeyM':
        event.preventDefault();
        this.state.toggleSelectedMute();
        break;
      case 'Escape':
        event.preventDefault();
        // Cancel split dialog first; if it was not open, fall through to clear selections.
        if (this.state.splitPrompt()) {
          this.cancelSplit();
        } else {
          this.state.clearAllSelections();
        }
        break;
      case 'Enter':
        // Confirm split dialog if it is open and the split point is valid.
        if (this.state.splitPrompt() && !this.state.splitPromptInvalid()) {
          event.preventDefault();
          this.confirmSplit();
        }
        break;
      case 'KeyF':
        event.preventDefault();
        this.state.toggleAppFullscreen();
        break;
    }
  }
}
