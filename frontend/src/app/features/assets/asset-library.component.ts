import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';

import { Asset, StorageDetail } from '../../core/models/api.models';
import { ActivityService, formatBytes } from '../../core/services/activity.service';
import { ApiService } from '../../core/services/api.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { UrlImportDialogComponent } from '../../shared/url-import-dialog.component';
import { AssetReuseDialogComponent } from '../../shared/asset-reuse-dialog.component';
import { InspectTarget, MediaInspectorDialogComponent } from '../../shared/transcript/media-inspector-dialog.component';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { optimizeThumbnailImage } from '../../core/utils/image-utils';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/services/locale.service';
import { StudioEnglishTextPipe, StudioTextPipe, registerStudioLocale, ui } from '../clips/i18n/studio-text.pipe';

@Component({
  selector: 'app-asset-library',
  imports: [StudioTextPipe, StudioEnglishTextPipe,
    FormsModule,
    FileDropDirective,
    RouterLink,
    UrlImportDialogComponent,
    AssetReuseDialogComponent,
    MediaInspectorDialogComponent,
    LoadingStateComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './asset-library.component.html',
  styleUrls: ['./asset-library.component.css']
})
export class AssetLibraryComponent {
  /** Lets `ui()` status lines follow the UI language picker. */
  private readonly uiLocale = registerStudioLocale(inject(LocaleService));
  private readonly api = inject(ApiService);
  private readonly activity = inject(ActivityService);
  readonly store = inject(ProjectStore);
  readonly status = inject(StatusService);
  readonly marks = inject(UiMarksService);

  readonly Math = Math;

  readonly confirming = signal<string | null>(null);
  readonly previewAsset = signal<Asset | null>(null);
  /** The open file as the inspector dialog takes it; one object per file, so it loads once. */
  readonly inspected = computed<InspectTarget | null>(() => {
    const a = this.previewAsset();
    return a ? {
      assetId: a.id, name: a.name, kind: a.kind, durationSeconds: a.durationSeconds ?? null,
      width: a.width ?? null, height: a.height ?? null, fileSizeBytes: a.fileSizeBytes, mimeType: a.mimeType,
    } : null;
  });
  readonly copiedAssetId = signal<string | null>(null);
  readonly isDraggingFiles = signal<boolean>(false);
  /** The paste-many-links import, open over the library. */
  readonly urlImportOpen = signal(false);
  /** Search other projects (this channel first) and copy files from them into this one. */
  readonly reuseOpen = signal(false);
  /** The folder being shown, when it is a real one the reused files can be put in. */
  readonly realSelectedFolderId = computed(() => {
    const id = this.selectedFolderId();
    return ['all', 'images', 'videos', 'audio', 'subtitles'].includes(id) ? null : id;
  });
  
  // View mode & sorting
  readonly viewMode = signal<'grid' | 'table'>('grid');
  readonly sortBy = signal<'order' | 'name' | 'size' | 'duration' | 'type'>('order');
  readonly sortAsc = signal<boolean>(true);
  readonly ownershipFilter = signal<'all' | 'own' | 'shared'>('all');
  readonly markedOnly = signal<boolean>(false);

  // Multi-select & bulk action state
  readonly selectedAssetIds = signal<ReadonlySet<string>>(new Set());
  readonly confirmingFolderDelete = signal<string | null>(null);
  readonly confirmingBulkDelete = signal<boolean>(false);
  readonly bulkBusy = signal<boolean>(false);
  bulkMoveTargetFolderId = '__root__';

  isSharedAsset(asset: Asset): boolean {
    const currentPid = this.store.projectId();
    return !!asset.projectId && !!currentPid && asset.projectId !== currentPid;
  }

  readonly isInFamily = computed(() => {
    const p = this.store.project();
    return !!p?.parentProjectId || (p?.subProjectCount ?? 0) > 0;
  });

  // Virtual folders: 'all', 'images', 'videos', 'audio', 'subtitles', 'exports'
  // Custom folders: folder ID string.
  readonly selectedFolderId = signal<string>('all');
  
  readonly isCreatingFolder = signal(false);
  readonly newFolderName = signal('');
  readonly dragTargetFolder = signal<string | null>(null);
  readonly searchQuery = signal<string>('');

  // Drag and drop reordering state
  readonly dragAssetIndex = signal<number | null>(null);
  readonly dragOverIndex = signal<number | null>(null);

  // Pagination
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(24);

  // Storage and type statistics
  readonly totalStorageBytes = computed(() => {
    return this.store.assets().reduce((acc, a) => acc + (a.fileSizeBytes || 0), 0);
  });
  readonly videoCount = computed(() => this.store.assets().filter(a => a.kind === 'Video').length);
  readonly audioCount = computed(() => this.store.assets().filter(a => a.kind === 'Audio').length);
  readonly imageCount = computed(() => this.store.assets().filter(a => a.kind === 'Image').length);
  readonly subtitleCount = computed(() => this.store.assets().filter(a => a.kind === 'Subtitle').length);

  // Dynamic storage from server
  readonly storageDetail = signal<StorageDetail | null>(null);

  readonly dynamicStorageSummary = computed(() => {
    const detail = this.storageDetail();
    if (detail) {
      return { usedBytes: detail.summary.usedBytes, capacityBytes: detail.summary.capacityBytes ?? null };
    }
    // fallback: sum from loaded assets
    const used = this.store.assets().reduce((acc, a) => acc + (a.fileSizeBytes || 0), 0);
    return { usedBytes: used, capacityBytes: null };
  });

  // Exports folder
  readonly exportsFolder = computed(() => {
    return this.store.folders().find(f => f.name === 'Exports') ?? null;
  });

  readonly exportCount = computed(() => {
    const ef = this.exportsFolder();
    if (!ef) return 0;
    return this.store.assets().filter(a => a.folderId === ef.id).length;
  });

  readonly markedAssetCount = computed(() =>
    this.store.assets().filter((a) => this.marks.hasAnyMark('assets', a.id)).length
  );

  readonly hasActiveFilters = computed(() =>
    this.searchQuery().trim().length > 0 ||
    this.selectedFolderId() !== 'all' ||
    this.ownershipFilter() !== 'all' ||
    this.markedOnly()
  );

  readonly selectedFolderLabel = computed(() => {
    const id = this.selectedFolderId();
    if (id === 'all') return ui('All Assets');
    if (id === 'images') return ui('Images');
    if (id === 'videos') return ui('Videos');
    if (id === 'audio') return ui('Audio');
    if (id === 'subtitles') return ui('Subtitles');
    return this.store.folders().find((f) => f.id === id)?.name ?? ui('Folder');
  });

  readonly confirmingFolderName = computed(() => {
    const id = this.confirmingFolderDelete();
    if (!id) return '';
    return this.store.folders().find((f) => f.id === id)?.name ?? ui('this folder');
  });

  readonly filteredAssets = computed(() => {
    let assets = [...this.store.assets()];

    const folderId = this.selectedFolderId();
    if (folderId === 'images') assets = assets.filter(a => a.kind === 'Image');
    else if (folderId === 'videos') assets = assets.filter(a => a.kind === 'Video');
    else if (folderId === 'audio') assets = assets.filter(a => a.kind === 'Audio');
    else if (folderId === 'subtitles') assets = assets.filter(a => a.kind === 'Subtitle');
    else if (folderId === 'all') {} // keep all
    else {
      // It's a real folder ID (or 'exports' which is actually a real folder in the DB usually)
      assets = assets.filter(a => a.folderId === folderId);
    }

    if (this.ownershipFilter() === 'own') {
      assets = assets.filter(a => !this.isSharedAsset(a));
    } else if (this.ownershipFilter() === 'shared') {
      assets = assets.filter(a => this.isSharedAsset(a));
    }

    if (this.markedOnly()) {
      assets = assets.filter(a => this.marks.hasAnyMark('assets', a.id));
    }

    const query = this.searchQuery().toLowerCase().trim();
    if (query) {
      assets = assets.filter(a => a.name.toLowerCase().includes(query) || a.kind.toLowerCase().includes(query));
    }

    const sort = this.sortBy();
    const asc = this.sortAsc();
    assets.sort((a, b) => {
      let cmp = 0;
      if (sort === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sort === 'size') {
        cmp = (a.fileSizeBytes || 0) - (b.fileSizeBytes || 0);
      } else if (sort === 'duration') {
        cmp = (a.durationSeconds || 0) - (b.durationSeconds || 0);
      } else if (sort === 'type') {
        cmp = a.kind.localeCompare(b.kind);
      } else {
        cmp = (a.orderIndex || 0) - (b.orderIndex || 0);
      }
      return asc ? cmp : -cmp;
    });

    return assets;
  });

  // Pagination computed properties
  readonly safePage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.filteredAssets().length / this.pageSize()));
    return Math.min(Math.max(1, this.currentPage()), pages);
  });

  get paginatedAssets(): Asset[] {
    const list = this.filteredAssets();
    const start = (this.safePage() - 1) * this.pageSize();
    return list.slice(start, start + this.pageSize());
  }

  get totalPages(): number {
    return Math.ceil(this.filteredAssets().length / this.pageSize()) || 1;
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage.set(page);
    }
  }

  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  clearAllFilters(): void {
    this.searchQuery.set('');
    this.selectedFolderId.set('all');
    this.ownershipFilter.set('all');
    this.markedOnly.set(false);
    this.currentPage.set(1);
  }

  // Multi-select helpers
  readonly selectedCount = computed(() => this.selectedAssetIds().size);

  readonly selectedDeletableAssets = computed(() => {
    const selected = this.selectedAssetIds();
    return this.store.assets().filter((a) => selected.has(a.id) && !this.isSharedAsset(a));
  });

  readonly isAllOnPageSelected = computed(() => {
    const page = this.paginatedAssets;
    const selected = this.selectedAssetIds();
    return page.length > 0 && page.every((a) => selected.has(a.id));
  });

  isSelected(assetId: string): boolean {
    return this.selectedAssetIds().has(assetId);
  }

  toggleSelection(assetId: string, event?: Event): void {
    event?.stopPropagation();
    const next = new Set(this.selectedAssetIds());
    if (next.has(assetId)) next.delete(assetId);
    else next.add(assetId);
    this.selectedAssetIds.set(next);
  }

  selectPage(): void {
    const next = new Set(this.selectedAssetIds());
    for (const a of this.paginatedAssets) next.add(a.id);
    this.selectedAssetIds.set(next);
  }

  toggleSelectPage(): void {
    if (this.isAllOnPageSelected()) {
      const next = new Set(this.selectedAssetIds());
      for (const a of this.paginatedAssets) next.delete(a.id);
      this.selectedAssetIds.set(next);
    } else {
      this.selectPage();
    }
  }

  clearSelection(): void {
    this.selectedAssetIds.set(new Set());
  }

  bulkMarkSelected(starred: boolean): void {
    const ids = Array.from(this.selectedAssetIds());
    if (ids.length === 0) return;
    for (const id of ids) {
      this.marks.setStarred('assets', id, starred);
    }
    this.status.notify([
      starred
        ? ui('Bookmarked {0} asset{1}.', ids.length, ids.length === 1 ? '' : 's')
        : ui('Removed bookmark from {0} asset{1}.', ids.length, ids.length === 1 ? '' : 's'),
    ]);
  }

  async bulkMoveSelected(): Promise<void> {
    const projectId = this.store.projectId();
    const ids = Array.from(this.selectedAssetIds());
    if (!projectId || ids.length === 0 || this.bulkBusy()) return;

    const targetFolderId = this.bulkMoveTargetFolderId === '__root__' ? null : this.bulkMoveTargetFolderId;
    const folderLabel = targetFolderId
      ? (this.store.folders().find((f) => f.id === targetFolderId)?.name ?? 'folder')
      : ui('Root Library');

    this.bulkBusy.set(true);
    let moved = 0;
    try {
      for (const id of ids) {
        await firstValueFrom(this.api.moveAssetToFolder(projectId, id, targetFolderId));
        moved++;
      }
      this.clearSelection();
      this.store.refreshAssets();
    } catch (err) {
      this.status.showError(
        ui('Moved {0} of {1} asset(s): {2}', moved, ids.length, (err as { message?: string })?.message ?? ui('request failed')),
      );
      this.store.refreshAssets();
    } finally {
      this.bulkBusy.set(false);
    }

    if (moved > 0) {
      this.status.notify([ui('Moved {0} asset{1} to {2}.', moved, moved === 1 ? '' : 's', folderLabel)]);
    }
  }

  openBulkDeleteConfirm(): void {
    if (this.selectedDeletableAssets().length === 0) {
      this.status.showNotice(ui('Shared assets belong to the parent project and cannot be deleted here.'));
      return;
    }
    this.confirmingBulkDelete.set(true);
  }

  cancelBulkDelete(): void {
    if (this.bulkBusy()) return;
    this.confirmingBulkDelete.set(false);
  }

  async confirmBulkDelete(): Promise<void> {
    const targets = this.selectedDeletableAssets();
    if (targets.length === 0 || this.bulkBusy()) return;

    this.bulkBusy.set(true);
    let deleted = 0;
    try {
      for (const asset of targets) {
        await firstValueFrom(this.api.deleteAsset(asset.id));
        deleted++;
      }
      this.confirmingBulkDelete.set(false);
      this.clearSelection();
      this.store.refreshAssets();
    } catch (err) {
      this.status.showError(
        ui('Deleted {0} of {1} asset(s): {2}', deleted, targets.length, (err as { message?: string })?.message ?? ui('request failed')),
      );
      this.store.refreshAssets();
    } finally {
      this.bulkBusy.set(false);
    }

    if (deleted > 0) {
      this.status.notify([ui('Deleted {0} asset{1}.', deleted, deleted === 1 ? '' : 's')]);
    }
  }

  constructor() {
    // Leaving the page mid-take ends the share, so the browser stops showing "sharing".
    inject(DestroyRef).onDestroy(() => this.stopSystemAudio(true));

    // The project's asset list is cached from when the project opened; files made since
    // (voiceover lines, studio uploads) only show once it is fetched again.
    this.store.refreshAssets();

    // Server-wide storage is an admin endpoint. For anyone else it is refused, and the
    // header keeps the sum of this project's assets instead of raising an error banner.
    this.api.adminStorage(false).subscribe({
      next: (d) => this.storageDetail.set(d),
      error: () => this.storageDetail.set(null),
    });

    // Auto-create the 'Exports' folder once per project. A project with no folders at all
    // needs it most, so an empty list must not skip this.
    effect(() => {
      const folders = this.store.folders();
      const projectId = this.store.projectId();
      if (!projectId || this.exportsRequestedFor === projectId) return;
      if (folders.some(f => f.name === 'Exports')) return;
      this.exportsRequestedFor = projectId;
      untracked(() => {
        this.status.run(this.api.createFolder(projectId, 'Exports'), () => {
          this.store.refreshFolders();
        });
      });
    });

    // Deleting, filtering or searching can shrink the list below the current page.
    effect(() => {
      const total = this.totalPages;
      if (untracked(this.currentPage) > total) this.currentPage.set(total);
    });
  }

  private exportsRequestedFor: string | null = null;

  // --- recording the sound the computer is playing

  /** 'idle' → 'recording' (a shared tab/screen is being captured) → 'saving' (encoding on the server). */
  readonly sysAudio = signal<'idle' | 'recording' | 'saving'>('idle');
  readonly sysAudioSeconds = signal(0);
  readonly sysAudioNote = signal('');
  private sysRecorder: MediaRecorder | null = null;
  private sysTimer: ReturnType<typeof setInterval> | null = null;
  private sysDiscard = false;

  /**
   * Asks the browser to share a tab, window or screen WITH its audio, records only the audio,
   * and saves it to the library as an MP3. Chrome and Edge can share a tab's sound (and on
   * Windows the whole system's); Firefox's screen sharing has no audio at all.
   */
  async startSystemAudio(): Promise<void> {
    if (this.sysAudio() !== 'idle' || !this.store.projectId()) return;
    this.sysAudioNote.set('');
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      this.sysAudioNote.set(ui('This browser cannot record shared audio. Use Chrome or Edge.'));
      return;
    }

    let shared: MediaStream;
    try {
      // Video must be asked for: browsers refuse an audio-only share. It is dropped at once.
      // The browser's voice processing is off: this is music or a finished mix, not a microphone.
      shared = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        // Chromium hints: offer the system-audio checkbox, and don't suggest this very tab.
        systemAudio: 'include',
        selfBrowserSurface: 'exclude',
      } as DisplayMediaStreamOptions);
    } catch {
      this.sysAudioNote.set(ui('Sharing was cancelled, so nothing was recorded.'));
      return;
    }

    const audioTracks = shared.getAudioTracks();
    shared.getVideoTracks().forEach((t) => t.stop());
    if (audioTracks.length === 0) {
      this.sysAudioNote.set(
        ui('No sound was shared. In the share dialog pick a tab and tick "Also share tab audio" ')
        + ui('(or pick Entire screen and tick "Share system audio"). Firefox cannot share audio: use Chrome or Edge.'));
      return;
    }

    const audioOnly = new MediaStream(audioTracks);
    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
      .find((m) => MediaRecorder.isTypeSupported(m));
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(audioOnly, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 192_000 });
    } catch {
      audioTracks.forEach((t) => t.stop());
      this.sysAudioNote.set(ui('This browser cannot record the shared audio. Use Chrome or Edge.'));
      return;
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      audioTracks.forEach((t) => t.stop());
      if (this.sysRecorder !== recorder) return;
      this.sysRecorder = null;
      if (this.sysDiscard) {
        this.sysAudio.set('idle');
        this.sysAudioNote.set(ui('Recording discarded.'));
        return;
      }
      void this.saveSystemAudio(new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' }));
    };
    // The user pressing the browser's own "Stop sharing" ends the take the same way.
    audioTracks.forEach((t) => t.addEventListener('ended', () => this.stopSystemAudio()));

    this.sysRecorder = recorder;
    this.sysDiscard = false;
    this.sysAudioSeconds.set(0);
    this.sysAudio.set('recording');
    recorder.start(1000);
    this.sysTimer = setInterval(() => {
      this.sysAudioSeconds.update((s) => s + 1);
      if (this.sysAudioSeconds() >= AssetLibraryComponent.MaxSystemAudioSeconds) this.stopSystemAudio();
    }, 1000);
  }

  /** Stops the capture; <paramref name="discard"/> throws the take away instead of saving it. */
  stopSystemAudio(discard = false): void {
    if (this.sysTimer) {
      clearInterval(this.sysTimer);
      this.sysTimer = null;
    }
    const recorder = this.sysRecorder;
    if (!recorder) return;
    this.sysDiscard = discard;
    if (recorder.state !== 'inactive') recorder.stop();
  }

  private async saveSystemAudio(take: Blob): Promise<void> {
    const projectId = this.store.projectId();
    if (!projectId) {
      this.sysAudio.set('idle');
      return;
    }
    if (take.size === 0) {
      this.sysAudio.set('idle');
      this.sysAudioNote.set(ui('Nothing was recorded.'));
      return;
    }
    this.sysAudio.set('saving');
    const seconds = this.sysAudioSeconds();
    try {
      const asset = await firstValueFrom(
        this.api.recordSystemAudio(projectId, take, '', this.realSelectedFolderId()));
      this.store.refreshAssets();
      this.sysAudioNote.set(ui('Saved "{0}" ({1}).', asset.name, this.formatClock(Math.round(asset.durationSeconds ?? seconds))));
    } catch (err: unknown) {
      this.sysAudioNote.set(err instanceof Error ? err.message : ui('The recording could not be saved.'));
    } finally {
      this.sysAudio.set('idle');
    }
  }

  /** The server keeps up to thirty minutes per take. */
  private static readonly MaxSystemAudioSeconds = 30 * 60;

  formatClock(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.processUploadFiles(input.files);
    }
    input.value = '';
  }

  processUploadFiles(files: FileList | File[]): void {
    const projectId = this.store.projectId();
    const currentFolder = this.selectedFolderId();
    const folderId = (['all', 'images', 'videos', 'audio', 'subtitles'].includes(currentFolder)) ? null : currentFolder;

    if (!projectId || !files || files.length === 0) return;

    for (const file of Array.from(files)) {
      const upload = this.activity.trackRequest('upload', file.name,
        (onProgress) => this.api.uploadAsset(projectId, file, folderId, onProgress),
        { detail: formatBytes(file.size), link: ['/projects', projectId, 'assets'], reportsProgress: true });
      this.status.run(upload, (asset) => {
        this.store.refreshAssets();

        if (asset.kind === 'Image' && !asset.hasAlpha) {
          this.status.notify([
            ui('"{0}" has no transparency. That is fine for a background, but as a ', asset.name)
            + ui('character sprite it will render as a solid rectangle.'),
          ]);
        }
      });
    }
  }

  onFileDragOver(event: DragEvent): void {
    if (event.dataTransfer?.types?.includes('Files')) {
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
      this.isDraggingFiles.set(true);
    }
  }

  onFileDragLeave(event: DragEvent): void {
    const rect = (event.currentTarget as HTMLElement)?.getBoundingClientRect();
    if (rect) {
      if (
        event.clientX <= rect.left ||
        event.clientX >= rect.right ||
        event.clientY <= rect.top ||
        event.clientY >= rect.bottom
      ) {
        this.isDraggingFiles.set(false);
      }
    } else {
      this.isDraggingFiles.set(false);
    }
  }

  onFileDrop(event: DragEvent): void {
    if (event.dataTransfer?.types?.includes('Files')) {
      event.preventDefault();
      event.stopPropagation();
      this.isDraggingFiles.set(false);

      const files = event.dataTransfer.files;
      if (files && files.length > 0) {
        this.processUploadFiles(files);
      }
    }
  }

  remove(assetId: string): void {
    this.status.run(this.api.deleteAsset(assetId), () => {
      this.confirming.set(null);
      this.store.refreshAssets();
    });
  }

  createFolder(): void {
    const projectId = this.store.projectId();
    const name = this.newFolderName().trim();
    if (!projectId || !name) return;

    this.status.run(this.api.createFolder(projectId, name), (f) => {
      this.store.refreshFolders();
      this.isCreatingFolder.set(false);
      this.newFolderName.set('');
      this.selectedFolderId.set(f.id);
    });
  }

  deleteFolder(folderId: string): void {
    if (!this.store.projectId()) return;
    this.confirmingFolderDelete.set(folderId);
  }

  cancelDeleteFolder(): void {
    this.confirmingFolderDelete.set(null);
  }

  confirmDeleteFolder(): void {
    const projectId = this.store.projectId();
    const folderId = this.confirmingFolderDelete();
    if (!projectId || !folderId) return;

    this.confirmingFolderDelete.set(null);
    this.status.run(this.api.deleteFolder(projectId, folderId), () => {
      if (this.selectedFolderId() === folderId) {
        this.selectedFolderId.set('all');
      }
      this.store.refreshFolders();
      this.store.refreshAssets();
    });
  }

  selectFolder(id: string): void {
    this.selectedFolderId.set(id);
    this.searchQuery.set('');
    this.currentPage.set(1);
  }

  onDragStart(event: DragEvent, asset: Asset, index: number): void {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', asset.id);
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragAssetIndex.set(index);
  }

  onDragOver(event: DragEvent, targetId: string | null): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    this.dragTargetFolder.set(targetId);
  }

  onDragOverRow(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dragOverIndex.set(index);
  }

  onDragLeave(): void {
    this.dragTargetFolder.set(null);
    this.dragOverIndex.set(null);
  }

  onDropToFolder(event: DragEvent, targetFolderId: string | null): void {
    event.preventDefault();
    this.dragTargetFolder.set(null);
    
    if (!event.dataTransfer) return;
    const assetId = event.dataTransfer.getData('text/plain');
    if (!assetId) return;

    const projectId = this.store.projectId();
    if (!projectId) return;

    const asset = this.store.assets().find(a => a.id === assetId);
    if (asset && asset.folderId !== targetFolderId) {
      this.status.run(this.api.moveAssetToFolder(projectId, assetId, targetFolderId), () => {
        this.store.refreshAssets();
      });
    }
  }

  onDropRow(event: DragEvent, dropIndex: number): void {
    event.preventDefault();
    const dragIndex = this.dragAssetIndex();
    this.dragAssetIndex.set(null);
    this.dragOverIndex.set(null);

    if (dragIndex === null || dragIndex === dropIndex) return;
    
    const projectId = this.store.projectId();
    if (!projectId) return;

    // We are reordering the filteredAssets list.
    const currentList = [...this.filteredAssets()];
    const item = currentList.splice(dragIndex, 1)[0];
    currentList.splice(dropIndex, 0, item);

    // Send the updated order to the backend
    const assetIds = currentList.map(a => a.id);
    
    // Optimistically update the UI locally. (A better way is to update `store.assets` but `refreshAssets` is easier).
    // Let's just wait for backend then refresh
    this.status.run(this.api.reorderAssets(projectId, assetIds), () => {
      this.store.refreshAssets();
    });
  }

  assetUrl(assetId: string): string {
    return this.api.assetUrl(assetId);
  }

  assetThumbnailUrl(assetId: string): string {
    return this.api.assetThumbnailUrl(assetId);
  }

  isImage(asset: Asset): boolean {
    return asset.kind === 'Image';
  }

  isVideo(asset: Asset): boolean {
    return asset.kind === 'Video';
  }

  isAudio(asset: Asset): boolean {
    return asset.kind === 'Audio';
  }

  isSubtitle(asset: Asset): boolean {
    return asset.kind === 'Subtitle';
  }

  isAudible(asset: Asset): boolean {
    // Only genuine audio assets use the audio player inline! Videos have video thumbnails.
    return asset.kind === 'Audio';
  }

  formatDuration(sec?: number | null): string {
    if (sec == null || isNaN(sec) || sec <= 0) return '--';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    if (m > 0) {
      return `${m}:${s.toString().padStart(2, '0')}`;
    }
    return `${s}.${ms}s`;
  }

  formatFileSize(bytes?: number | null): string {
    if (bytes == null || isNaN(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return bytes + ' B';
  }

  openPreview(asset: Asset): void {
    this.previewAsset.set(asset);
  }

  closePreview(): void {
    // Closing the dialog destroys it, which aborts any transcript request still running.
    this.previewAsset.set(null);
  }

  /** Uses an image asset as this project's thumbnail on the Productions page. */
  async setAsProjectThumbnail(asset: Asset): Promise<void> {
    const project = this.store.project();
    if (!project) return;
    try {
      const blob = await firstValueFrom(this.api.assetContent(asset.id));
      const dataUrl = await optimizeThumbnailImage(new File([blob], asset.name, { type: blob.type || asset.mimeType }));
      this.status.run(
        this.api.updateProject(project.id, {
          name: project.name,
          description: project.description,
          width: project.width,
          height: project.height,
          fps: project.fps,
          isPinned: project.isPinned,
          customThumbnail: dataUrl,
          distributionIntent: (project.distributionIntent && project.distributionIntent !== 'Social Media') ? project.distributionIntent : 'Public',
          acceptShareAlikeObligation: project.acceptShareAlikeObligation,
          backgroundMusicVolume: project.backgroundMusicVolume
        }),
        (updated) => {
          this.store.project.set(updated);
          this.status.notify([ui('"{0}" is now the project thumbnail.', asset.name)]);
        }
      );
    } catch {
      this.status.notify([ui('Failed to set the project thumbnail.')]);
    }
  }

  copyAssetId(id: string): void {    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      this.copiedAssetId.set(id);
      setTimeout(() => this.copiedAssetId.set(null), 2000);
    }
  }

  toggleSort(type: 'order' | 'name' | 'size' | 'duration' | 'type'): void {
    if (this.sortBy() === type) {
      this.sortAsc.update(a => !a);
    } else {
      this.sortBy.set(type);
      this.sortAsc.set(type === 'order' || type === 'name');
    }
    this.currentPage.set(1);
  }

  toggleSortDir(): void {
    this.sortAsc.update((a) => !a);
    this.currentPage.set(1);
  }

  toggleMarkedOnly(): void {
    this.markedOnly.update((v) => !v);
    this.currentPage.set(1);
  }
}
