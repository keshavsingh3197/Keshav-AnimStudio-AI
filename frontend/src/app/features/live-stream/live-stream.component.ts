import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { Asset, Project, RenderJob } from '../../core/models/api.models';
import {
  BUSY_STATES,
  LiveStreamChannel,
  LiveStreamGoLive,
  LiveStreamHistoryEntry,
  LiveStreamItemSource,
  LiveStreamItemStatus,
  LiveStreamKeyMode,
  LiveStreamKeyStatus,
  LiveStreamOrientation,
  LiveStreamPreset,
  LiveStreamPresetItem,
  LiveStreamPresetRequest,
  LiveStreamPresetYouTube,
  LiveStreamQuality,
  LiveStreamSetup,
  LiveStreamStatus,
  PlaylistEntry,
  SENDING_STATES,
} from '../../core/models/live-stream.models';
import { ApiService } from '../../core/services/api.service';
import { LiveStreamService } from '../../core/services/live-stream.service';
import { MediaTicketService } from '../../core/services/media-ticket.service';
import { MediaToolsService } from '../../core/services/media-tools.service';
import { StatusService } from '../../core/services/status.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { environment } from '../../../environments/environment';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { parseVideoList } from '../youtube/video-details.component';
import { MediaPreview, MediaPreviewDialogComponent } from '../../shared/media-preview-dialog.component';
import { SelectedYouTubeBroadcast, YouTubeLiveSetupComponent, expandBroadcastTokens } from '../../shared/youtube-live-setup.component';
import { LiveQuizPanelComponent } from './live-quiz-panel.component';
import { LiveThumbnailStudioComponent } from './live-thumbnail-studio.component';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { DialogTone, UiDialogComponent } from '../../shared/ui/dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip } from '../../shared/ui/filter-bar.component';
import { LiveHubNavComponent } from '../../shared/ui/live-hub-nav.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { omitKeys } from '../../shared/omit-keys';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, LiveNumberPipe, liveT, liveIntl } from '../../core/i18n/live.i18n';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  tone: DialogTone;
  resolve: (ok: boolean) => void;
}

interface PendingRename {
  title: string;
  label: string;
  value: string;
  maxLength: number;
  resolve: (value: string | null) => void;
}

type AddMode = 'upload' | 'renders' | 'assets' | 'links';
type KeyMode = LiveStreamKeyMode;
export type LiveTab = 'playlist' | 'playback' | 'broadcast' | 'thumbnail' | 'control' | 'quiz' | 'library';
/** In order, shuffled once when prepared, or a fresh shuffle every pass. */
export type PlayOrder = 'inOrder' | 'shuffleOnce' | 'shuffleEachPass';
const TABS: readonly LiveTab[] = ['playlist', 'playback', 'broadcast', 'thumbnail', 'control', 'quiz', 'library'];

interface StreamError {
  message: string;
  hint?: string;
  /** Set when the problem is the channel's saved key, so the page can offer to fix it. */
  keyProblem?: boolean;
}

interface LinkCheck {
  url: string;
  state: 'checking' | 'ok' | 'failed';
  message?: string;
}

/** Per-viewer conveniences only. The stream key is never stored. */
interface Remembered {
  destination?: string;
  quality?: LiveStreamQuality;
  orientation?: LiveStreamOrientation;
  keyMode?: KeyMode;
  channelId?: string;
  autoReconnect?: boolean;
  tab?: LiveTab;
}

const MEDIA_ACCEPT = '.mp4,.wav,.wave,.flac,.aif,.aiff,.mp3,.m4a';
const COVER_ACCEPT = '.png,.jpg,.jpeg,.webp';
const AUDIO_EXT = /\.(wav|wave|flac|aif|aiff|mp3|m4a)$/i;
const VIDEO_EXT = /\.mp4$/i;
const POLL_MS = 2000;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;
const REMEMBER_KEY = 'animstudio.live.settings';
const MAX_LINKS_PER_PASTE = 50;

/** The video id of a YouTube watch / Shorts / youtu.be / live link; undefined for any other site. */
function youTubeVideoIdOf(url: string | undefined): string | undefined {
  return url ? parseVideoList(url).videos[0]?.videoId : undefined;
}

@Component({
  selector: 'app-live-stream',
  imports: [LiveDatePipe, LiveNumberPipe, 
    FormsModule,
    RouterLink,
    FileDropDirective,
    MediaPreviewDialogComponent,
    YouTubeLiveSetupComponent,
    LoadingStateComponent,
    LiveQuizPanelComponent,
    LiveThumbnailStudioComponent,
    LiveHubNavComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    UiDialogComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './live-stream.component.html',
  styleUrls: ['./live-stream.component.css'],
})
export class LiveStreamComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly live = inject(LiveStreamService);
  private readonly api = inject(ApiService);
  private readonly media = inject(MediaToolsService);
  private readonly mediaTicket = inject(MediaTicketService);
  private readonly status = inject(StatusService);
  private readonly route = inject(ActivatedRoute);
  private readonly youtube = inject(YouTubePublishService);
  readonly marks = inject(UiMarksService);
  private readonly youTubeSetup = viewChild(YouTubeLiveSetupComponent);

  readonly mediaAccept = MEDIA_ACCEPT;
  readonly coverAccept = COVER_ACCEPT;

  readonly setup = signal<LiveStreamSetup | null>(null);
  readonly streams = signal<LiveStreamStatus[]>([]);
  readonly streamsLoaded = signal(false);
  readonly playlist = signal<PlaylistEntry[]>([]);
  readonly addMode = signal<AddMode>('upload');
  readonly error = signal<StreamError | null>(null);
  readonly submitting = signal<'prepare' | 'live' | null>(null);
  readonly busyStream = signal<string | null>(null);
  readonly showKey = signal(false);
  readonly tab = signal<LiveTab>('playlist');

  /** Which stream's items are expanded, and which item is in the preview player. */
  readonly expanded = signal<Record<string, boolean>>({});
  readonly previewing = signal<{ streamId: string; index: number; playAll: boolean } | null>(null);

  /** The centred preview of a source, before anything is prepared. */
  readonly sourcePreview = signal<{ preview: MediaPreview; entryKey?: string; add?: () => void } | null>(null);
  private previewObjectUrl: string | null = null;

  // Pickers
  readonly projects = signal<Project[]>([]);
  readonly pickerProject = signal('');
  readonly renders = signal<RenderJob[]>([]);
  readonly assets = signal<Asset[]>([]);
  readonly pickerLoading = signal(false);
  readonly renderQuery = signal('');
  readonly renderPage = signal(1);
  readonly pickerPageSize = 8;
  readonly assetQuery = signal('');
  readonly assetKindFilter = signal<'all' | 'Video' | 'Audio'>('all');
  readonly assetPage = signal(1);
  readonly linkText = signal('');
  readonly linkAudioOnly = signal(false);
  readonly linkChecks = signal<LinkCheck[]>([]);

  // Shared modal dialogs (replaces native confirm/prompt)
  readonly confirmModal = signal<PendingConfirm | null>(null);
  readonly renameModal = signal<PendingRename | null>(null);
  renameDraft = '';

  // Presets & history filters/pagination
  readonly presetQuery = signal('');
  readonly presetMarkedOnly = signal(false);
  readonly presetPage = signal(1);
  readonly presetPageSize = 8;
  readonly historyQuery = signal('');
  readonly historyStateFilter = signal('all');
  readonly historyPage = signal(1);
  readonly historyPageSize = 10;

  /** Held only in this component's memory: never in storage, never sent anywhere but go-live. */
  streamKey = '';

  /** A broadcast created (or picked) on a connected YouTube channel; its key stays on the server. */
  readonly youTubeBroadcast = signal<SelectedYouTubeBroadcast | null>(null);
  /** Broadcast details to fill the YouTube panel with, from a preset. */
  readonly youTubeDraft = signal<LiveStreamPresetYouTube | null>(null);

  // Presets
  readonly presets = signal<LiveStreamPreset[]>([]);
  readonly presetsLoaded = signal(false);
  /** The preset the page was last filled from, so "Update" saves over it. */
  readonly activePresetId = signal<string | null>(null);
  readonly presetBusy = signal<string | null>(null);

  // History of every stream made, kept on the server
  readonly history = signal<LiveStreamHistoryEntry[]>([]);
  readonly historyLoaded = signal(false);
  readonly historyBusy = signal<string | null>(null);
  presetName = '';

  form = {
    destination: '',
    quality: 'Hd720' as LiveStreamQuality,
    orientation: 'Landscape' as LiveStreamOrientation,
    loopForever: true,
    loops: 1,
    order: 'inOrder' as PlayOrder,
    /** Play only some items each pass. */
    limitPerPass: false,
    itemsPerLoop: 3,
    /** End on its own after a set time on air. */
    stopAfter: false,
    stopAfterHours: 1,
    stopAfterMins: 0,
    autoReconnect: true,
    label: '',
    rightsConfirmed: false,
    keyMode: 'paste' as KeyMode,
    channelId: '',
  };

  readonly totalSeconds = computed(() =>
    this.playlist().reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0));
  readonly unknownDurations = computed(() => this.playlist().some((e) => e.durationSeconds == null));
  readonly activeCount = computed(() => this.streams().filter((s) => BUSY_STATES.includes(s.state)).length);
  readonly liveCount = computed(() => this.streams().filter((s) => SENDING_STATES.includes(s.state)).length);
  readonly readyCount = computed(() => this.streams().filter((s) => s.canGoLive).length);

  readonly filteredRenders = computed(() => {
    const q = this.renderQuery().trim().toLowerCase();
    const list = this.renders();
    if (!q) return list;
    return list.filter((j) => {
      const hay = `${j.kind} ${j.jobId} ${this.pictureLabel(j.width, j.height) ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  });

  readonly pagedRenders = computed(() => {
    const list = this.filteredRenders();
    const totalPages = Math.max(1, Math.ceil(list.length / this.pickerPageSize));
    const page = Math.min(Math.max(1, this.renderPage()), totalPages);
    return list.slice((page - 1) * this.pickerPageSize, page * this.pickerPageSize);
  });

  readonly assetKindChips = computed<readonly UiFilterChip[]>(() => {
    const all = this.streamableAssets();
    return [
      { id: 'all', label: liveT('studio.live.all'), count: all.length },
      { id: 'Video', label: liveT('studio.live.videos3'), count: all.filter((a) => a.kind === 'Video').length },
      { id: 'Audio', label: liveT('studio.live.songs'), count: all.filter((a) => a.kind === 'Audio').length },
    ];
  });

  readonly filteredStreamableAssets = computed(() => {
    const q = this.assetQuery().trim().toLowerCase();
    const kind = this.assetKindFilter();
    return this.streamableAssets().filter((a) => {
      if (kind !== 'all' && a.kind !== kind) return false;
      if (q && !a.name.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  readonly pagedStreamableAssets = computed(() => {
    const list = this.filteredStreamableAssets();
    const totalPages = Math.max(1, Math.ceil(list.length / this.pickerPageSize));
    const page = Math.min(Math.max(1, this.assetPage()), totalPages);
    return list.slice((page - 1) * this.pickerPageSize, page * this.pickerPageSize);
  });

  readonly presetMarkedCount = computed(() =>
    this.presets().filter((p) => this.marks.hasAnyMark('live-presets', p.id)).length);

  readonly filteredPresets = computed(() => {
    const q = this.presetQuery().trim().toLowerCase();
    const markedOnly = this.presetMarkedOnly();
    return this.presets().filter((p) => {
      if (markedOnly && !this.marks.hasAnyMark('live-presets', p.id)) return false;
      if (!q) return true;
      return `${p.name} ${this.presetSummary(p)}`.toLowerCase().includes(q);
    });
  });

  readonly pagedPresets = computed(() => {
    const list = this.filteredPresets();
    const totalPages = Math.max(1, Math.ceil(list.length / this.presetPageSize));
    const page = Math.min(Math.max(1, this.presetPage()), totalPages);
    return list.slice((page - 1) * this.presetPageSize, page * this.presetPageSize);
  });

  readonly historyChips = computed<readonly UiFilterChip[]>(() => {
    const all = this.history();
    return [
      { id: 'all', label: liveT('studio.live.all'), count: all.length },
      { id: 'Ended', label: liveT('studio.live.ended'), count: all.filter((h) => h.state === 'Ended' || h.state === 'Stopped').length },
      { id: 'Failed', label: liveT('studio.live.failed'), count: all.filter((h) => h.state === 'Failed').length, tone: 'err' },
    ];
  });

  readonly filteredHistory = computed(() => {
    const q = this.historyQuery().trim().toLowerCase();
    const st = this.historyStateFilter();
    return this.history().filter((h) => {
      if (st === 'Ended' && h.state !== 'Ended' && h.state !== 'Stopped') return false;
      if (st === 'Failed' && h.state !== 'Failed') return false;
      if (!q) return true;
      return `${h.name} ${h.destinationName} ${h.state} ${h.itemTitles.join(' ')}`.toLowerCase().includes(q);
    });
  });

  readonly pagedHistory = computed(() => {
    const list = this.filteredHistory();
    const totalPages = Math.max(1, Math.ceil(list.length / this.historyPageSize));
    const page = Math.min(Math.max(1, this.historyPage()), totalPages);
    return list.slice((page - 1) * this.historyPageSize, page * this.historyPageSize);
  });
  /** YouTube videos in the playlist, so the broadcast's description can link viewers to the originals. */
  readonly sourceVideos = computed(() => {
    const seen = new Set<string>();
    const videos: { videoId: string; title: string }[] = [];
    for (const e of this.playlist()) {
      const videoId = e.source === 'Url' ? youTubeVideoIdOf(e.url) : undefined;
      if (videoId && !seen.has(videoId)) {
        seen.add(videoId);
        videos.push({ videoId, title: e.title });
      }
    }
    return videos;
  });

  private poll: ReturnType<typeof setInterval> | null = null;
  private nextKey = 0;
  private readonly coverUrls = new Map<File, string>();

  constructor() {
    this.restore();
    inject(DestroyRef).onDestroy(() => {
      this.stopPolling();
      this.coverUrls.forEach((url) => URL.revokeObjectURL(url));
      if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    });

    void this.loadSetup();
    void this.loadPresets();
    void this.loadHistory();
    void this.refresh();
    void this.addFromQuery();
  }

  // ------------------------------------------------------------------ playlist

  onMediaPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  addFiles(files: File[]): void {
    const rejected: string[] = [];
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        rejected.push(liveT('studio.live.p0Over2Gb', { p0: file.name }));
        continue;
      }
      if (VIDEO_EXT.test(file.name) || AUDIO_EXT.test(file.name)) {
        const isVideo = VIDEO_EXT.test(file.name);
        const key = this.push({
          source: 'Upload', title: this.stem(file.name), typeLabel: isVideo ? 'Video' : 'Song',
          detail: `${file.name.split('.').pop()!.toUpperCase()} · ${this.formatSize(file.size)}`, file,
        });
        if (key) this.measureFile(key, file, isVideo);
      } else {
        rejected.push(file.name);
      }
    }
    this.error.set(rejected.length ? { message: liveT('studio.live.notAddedP0UseMp4', { p0: rejected.join(', ') }) } : null);
  }

  isSong(entry: PlaylistEntry): boolean {
    return entry.source === 'Upload' && !!entry.file && AUDIO_EXT.test(entry.file.name);
  }

  onCoverPicked(event: Event, entry: PlaylistEntry): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.setCover(entry, file);
  }

  setCover(entry: PlaylistEntry, cover: File | undefined): void {
    this.playlist.update((list) => list.map((e) => (e.key === entry.key ? { ...e, cover } : e)));
  }

  /** One cover for every song that doesn't have its own yet - the usual case for an album or a mix. */
  coverAllSongs(entry: PlaylistEntry): void {
    if (!entry.cover) return;
    this.playlist.update((list) => list.map((e) => (this.isSong(e) && !e.cover ? { ...e, cover: entry.cover } : e)));
  }

  songsWithoutCover(): number {
    return this.playlist().filter((e) => this.isSong(e) && !e.cover).length;
  }

  coverUrl(file: File): string {
    let url = this.coverUrls.get(file);
    if (!url) {
      url = URL.createObjectURL(file);
      this.coverUrls.set(file, url);
    }
    return url;
  }

  move(entry: PlaylistEntry, delta: number): void {
    this.playlist.update((list) => {
      const from = list.findIndex((e) => e.key === entry.key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return list;
      const copy = [...list];
      [copy[from], copy[to]] = [copy[to], copy[from]];
      return copy;
    });
  }

  remove(entry: PlaylistEntry): void {
    this.playlist.update((list) => list.filter((e) => e.key !== entry.key));
  }

  rename(entry: PlaylistEntry, title: string): void {
    this.playlist.update((list) => list.map((e) => (e.key === entry.key ? { ...e, title: title.slice(0, 200) } : e)));
  }

  private askConfirm(title: string, message: string, confirmLabel = liveT('studio.live.confirm'), tone: DialogTone = 'warn'): Promise<boolean> {
    this.confirmModal()?.resolve(false);
    return new Promise((resolve) => {
      this.confirmModal.set({ title, message, confirmLabel, tone, resolve });
    });
  }

  resolveConfirm(ok: boolean): void {
    const current = this.confirmModal();
    this.confirmModal.set(null);
    current?.resolve(ok);
  }

  private askRename(title: string, label: string, current: string, maxLength = 80): Promise<string | null> {
    this.renameModal()?.resolve(null);
    this.renameDraft = current;
    return new Promise((resolve) => {
      this.renameModal.set({ title, label, value: current, maxLength, resolve });
    });
  }

  submitRename(): void {
    const current = this.renameModal();
    if (!current) return;
    const trimmed = this.renameDraft.trim();
    if (!trimmed) return;
    this.renameModal.set(null);
    current.resolve(trimmed);
  }

  cancelRename(): void {
    const current = this.renameModal();
    this.renameModal.set(null);
    current?.resolve(null);
  }

  async clearPlaylist(): Promise<void> {
    if (this.playlist().length > 1) {
      const ok = await this.askConfirm(
        liveT('studio.live.clearPlaylist'),
        liveT('studio.live.removeEveryItemPlaylist'),
        liveT('studio.live.clearPlaylist'),
        'danger',
      );
      if (!ok) return;
    }
    this.playlist.set([]);
  }

  sourceIcon(source: LiveStreamItemSource, kind?: string): string {
    switch (source) {
      case 'Render': return '🎞️';
      case 'Asset': return '🗂️';
      case 'Url': return '🔗';
      case 'ReleaseKit': return '💿';
      default: return kind === 'CoverAndAudio' ? '🎵' : '🎬';
    }
  }

  // ------------------------------------------------------------------ pickers

  setAddMode(mode: AddMode): void {
    this.addMode.set(mode);
    if ((mode === 'renders' || mode === 'assets') && this.projects().length === 0) void this.loadProjects();
    else if (mode === 'renders' || mode === 'assets') void this.loadPicker();
  }

  async pickProject(projectId: string): Promise<void> {
    this.pickerProject.set(projectId);
    this.renderPage.set(1);
    this.assetPage.set(1);
    await this.loadPicker();
  }

  addRender(job: RenderJob): void {
    this.push(this.renderEntry(job));
  }

  addAsset(asset: Asset): void {
    this.push(this.assetEntry(asset));
  }

  renderType(job: RenderJob): string {
    return job.kind === 'ClipMerge' ? liveT('studio.live.clipStudioExport2') : liveT('studio.live.projectRender2');
  }

  private renderEntry(job: RenderJob, title?: string): Omit<PlaylistEntry, 'key'> {
    const project = this.projects().find((p) => p.id === job.projectId)?.name;
    return {
      source: 'Render',
      title: title || `${project ?? liveT('studio.live.project')} · ${this.renderType(job)}`,
      typeLabel: this.renderType(job),
      detail: `${project ? project + ' · ' : ''}${new Date(job.completedAt ?? job.createdAt).toLocaleString(liveIntl())}`,
      renderJobId: job.jobId,
      durationSeconds: job.outputDurationSeconds,
      width: job.width,
      height: job.height,
    };
  }

  private assetEntry(asset: Asset): Omit<PlaylistEntry, 'key'> {
    return {
      source: 'Asset',
      title: this.stem(asset.name),
      typeLabel: asset.kind === 'Audio' ? liveT('studio.live.songProjectMedia') : liveT('studio.live.videoProjectMedia'),
      detail: `${asset.mimeType} · ${this.formatSize(asset.fileSizeBytes)}`,
      assetId: asset.id,
      durationSeconds: asset.durationSeconds,
      width: asset.width,
      height: asset.height,
    };
  }

  isFinished(job: RenderJob): boolean {
    return job.hasOutput && (job.status === 'Completed' || job.status === 'CompletedWithWarnings');
  }

  streamableAssets(): Asset[] {
    return this.assets().filter((a) => a.kind === 'Video' || a.kind === 'Audio');
  }

  /** Checks each pasted link with the server (title, length, whether the site is supported) and adds the good ones. */
  async addLinks(): Promise<void> {
    const urls = Array.from(new Set(
      this.linkText().split(/\s+/).map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u)),
    )).slice(0, MAX_LINKS_PER_PASTE);
    if (urls.length === 0) return;

    this.linkChecks.set(urls.map((url) => ({ url, state: 'checking' })));
    const failed: string[] = [];

    for (const url of urls) {
      try {
        const probe = await firstValueFrom(this.media.probeUrl(url));
        this.push({
          source: 'Url',
          title: probe.title || url,
          typeLabel: this.linkAudioOnly() ? liveT('studio.live.linkAudioOnly') : liveT('studio.live.linkP0', { p0: probe.aspectLabel || 'video' }),
          detail: `${probe.channel ? probe.channel + ' · ' : ''}${probe.platformId}`,
          url: probe.canonicalUrl || url,
          audioOnly: this.linkAudioOnly(),
          durationSeconds: probe.durationSeconds || undefined,
          width: probe.width,
          height: probe.height,
          thumbnailUrl: probe.thumbnailUrl || undefined,
        });
        this.markLink(url, 'ok');
      } catch (err: unknown) {
        failed.push(url);
        this.markLink(url, 'failed', err instanceof ApiFailure ? err.message : liveT('studio.live.couldNotCheckLink'));
      }
    }

    // Keep only what still needs attention in the box.
    this.linkText.set(failed.join('\n'));
  }

  // ------------------------------------------------------------------ settings and keys

  destinationName(id: string): string {
    return this.setup()?.destinations.find((d) => d.id === id)?.name ?? id;
  }

  keyHelpUrl(): string | null {
    return this.setup()?.destinations.find((d) => d.id === this.form.destination)?.keyHelpUrl ?? null;
  }

  selectedChannel(): LiveStreamChannel | undefined {
    return this.setup()?.channels.find((c) => c.id === this.form.channelId);
  }

  keyStatus(channel: LiveStreamChannel | undefined, destination = this.form.destination): LiveStreamKeyStatus | undefined {
    return channel?.keys.find((k) => k.destinationId === destination);
  }

  keyLabel(status: LiveStreamKeyStatus | undefined): string {
    switch (status?.state) {
      case 'Saved': return liveT('studio.live.savedP02', { p0: status.masked });
      case 'Rejected': return liveT('studio.live.refusedLastTimeNeedsSet');
      case 'Unreadable': return liveT('studio.live.canTReadNeedsSet');
      default: return liveT('studio.live.noKeySaved');
    }
  }

  /** The channel's saved key can't be used as it is: missing, refused, or unreadable. */
  channelKeyNeedsSetup(): boolean {
    return this.form.keyMode === 'channel' && this.keyStatus(this.selectedChannel())?.state !== 'Saved';
  }

  keyChoiceMissing(): string | null {
    if (this.form.keyMode === 'youtube') return this.youTubeBroadcast() ? null : liveT('studio.live.youtubeBroadcast');
    if (this.form.keyMode === 'paste') return this.streamKey.trim() ? null : liveT('studio.live.streamKey2');
    if (!this.form.channelId) return liveT('studio.live.channel5');
    return this.channelKeyNeedsSetup() ? liveT('studio.live.savedKeyChannel') : null;
  }

  goLiveTarget(): LiveStreamGoLive {
    const broadcast = this.youTubeBroadcast();
    if (this.form.keyMode === 'youtube' && broadcast) {
      return { youTube: { channelId: broadcast.channelId, broadcastId: broadcast.broadcast.broadcastId } };
    }
    return this.form.keyMode === 'channel'
      ? { channelId: this.form.channelId }
      : { streamKey: this.streamKey.trim() };
  }

  keyChoiceLabel(): string {
    if (this.form.keyMode === 'youtube') return liveT('studio.live.youtubeBroadcastP0', { p0: this.youTubeBroadcast()?.broadcast.title ?? '' });
    if (this.form.keyMode === 'paste') return liveT('studio.live.pastedKey3');
    return liveT('studio.live.p0SSavedKey', { p0: this.selectedChannel()?.name ?? liveT('studio.live.channel6') });
  }

  // ------------------------------------------------------------------ submit

  missing(withKey: boolean): string[] {
    const missing: string[] = [];
    if (this.playlist().length === 0) missing.push(liveT('studio.live.somethingStream'));
    if (!this.form.destination) missing.push(liveT('studio.live.destination2'));
    if (withKey) {
      const key = this.keyChoiceMissing();
      if (key) missing.push(key);
    }
    if (!this.form.rightsConfirmed) missing.push(liveT('studio.live.rightsConfirmation'));
    return missing;
  }

  /**
   * Prepares the playlist; with `goLive` it goes out as soon as every item is ready. The form is
   * kept, so the same program can be sent again later - each press makes a new stream.
   */
  async submit(goLive: boolean): Promise<boolean> {
    if (this.missing(goLive).length > 0 || this.submitting()) return false;

    this.error.set(null);
    this.submitting.set(goLive ? 'live' : 'prepare');
    this.remember();
    try {
      const created = await firstValueFrom(this.live.create(this.playlist(), {
        destination: this.form.destination,
        quality: this.form.quality,
        orientation: this.form.orientation,
        ...this.playback(),
        autoReconnect: this.form.autoReconnect,
        label: this.form.label.trim() || undefined,
        rightsConfirmed: this.form.rightsConfirmed,
      }, goLive ? this.goLiveTarget() : undefined));

      this.streams.update((list) => [created, ...list.filter((s) => s.id !== created.id)]);
      this.syncHistory(this.streams());
      this.expanded.update((e) => ({ ...e, [created.id]: true }));
      this.setTab('control');
      this.status.notify([goLive ? liveT('studio.live.preparingP0GoesLiveWhen', { p0: created.label }) : liveT('studio.live.preparingP0Preview', { p0: created.label })]);
      if (goLive) this.consumeBroadcast();
      this.ensurePolling();
      return true;
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.streamCouldNotPrepared')));
      return false;
    } finally {
      this.submitting.set(null);
    }
  }

  async goLive(stream: LiveStreamStatus): Promise<void> {
    const key = this.keyChoiceMissing();
    if (key) {
      this.error.set({ message: liveT('studio.live.chooseP0UnderStreamKey', { p0: key }), keyProblem: this.form.keyMode === 'channel' });
      return;
    }
    if (stream.state !== 'Ready') {
      const ok = await this.askConfirm(
        liveT('studio.live.goLiveAgain2'),
        liveT('studio.live.sendP0AgainP1', { p0: stream.label, p1: this.keyChoiceLabel() }),
        liveT('studio.live.goLive3'),
        'warn',
      );
      if (!ok) return;
    }

    this.busyStream.set(stream.id);
    this.error.set(null);
    try {
      const updated = await firstValueFrom(this.live.goLive(stream.id, this.goLiveTarget()));
      this.replace(updated);
      this.status.notify([liveT('studio.live.goingLiveP0', { p0: updated.label })]);
      this.consumeBroadcast();
      this.ensurePolling();
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.streamCouldNotStarted')));
    } finally {
      this.busyStream.set(null);
    }
  }

  async stop(stream: LiveStreamStatus): Promise<void> {
    const sending = SENDING_STATES.includes(stream.state);
    const ok = await this.askConfirm(
      sending ? liveT('studio.live.stopLiveStream') : liveT('studio.live.stopPreparing'),
      sending ? liveT('studio.live.stopP0ViewersWillSee', { p0: stream.label }) : liveT('studio.live.stopPreparingP0', { p0: stream.label }),
      sending ? liveT('studio.live.stopStream') : liveT('studio.live.stop'),
      'danger',
    );
    if (!ok) return;

    this.busyStream.set(stream.id);
    try {
      this.replace(await firstValueFrom(this.live.stop(stream.id)));
      await this.refresh();
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.streamCouldNotStopped')));
    } finally {
      this.busyStream.set(null);
    }
  }

  async discard(stream: LiveStreamStatus): Promise<void> {
    const ok = await this.askConfirm(
      liveT('studio.live.deleteStream'),
      liveT('studio.live.deleteP0ItsPreparedFiles', { p0: stream.label }),
      liveT('studio.live.delete2'),
      'danger',
    );
    if (!ok) return;

    this.busyStream.set(stream.id);
    try {
      await firstValueFrom(this.live.discard(stream.id));
      this.streams.update((list) => list.filter((s) => s.id !== stream.id));
      if (this.previewing()?.streamId === stream.id) this.previewing.set(null);
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.streamCouldNotDeleted')));
    } finally {
      this.busyStream.set(null);
    }
  }

  // ------------------------------------------------------------------ presets

  /** Uploaded files are sent with each stream and can't be kept in a preset. */
  uploadsInPlaylist(): number {
    return this.playlist().filter((e) => e.source === 'Upload').length;
  }

  activePreset(): LiveStreamPreset | undefined {
    return this.presets().find((p) => p.id === this.activePresetId());
  }

  presetSummary(p: LiveStreamPreset): string {
    const seconds = p.items.reduce((sum, i) => sum + (i.durationSeconds ?? 0), 0);
    const key = p.keyMode === 'youtube' ? liveT('studio.live.newYoutubeBroadcastP0', { p0: p.youTube?.title ?? '' })
      : p.keyMode === 'channel' ? liveT('studio.live.p0SSavedKey', { p0: this.setup()?.channels.find((c) => c.id === p.channelId)?.name ?? liveT('studio.live.channel5') })
      : liveT('studio.live.pastedKey2');
    const length = seconds > 0 ? ` · ${this.formatClock(seconds)}` : '';
    return liveT('studio.live.p0ItemP1P2P3', { p0: p.items.length, p1: p.items.length === 1 ? '' : 's', p2: length, p3: p.settings.quality === 'Hd1080' ? '1080p' : '720p', p4: key });
  }

  /** Whether the preset can go out without anything typed: a pasted key never is. */
  canPlayDirectly(p: LiveStreamPreset): boolean {
    return p.keyMode !== 'paste';
  }

  /** Saves the page as a new preset, or over the one it was filled from. */
  async savePreset(asNew: boolean): Promise<void> {
    const name = (asNew ? this.presetName : this.activePreset()?.name ?? this.presetName).trim();
    if (!name || this.presetBusy()) return;
    const request = this.presetRequest(name);
    if (!request) return;

    const uploads = this.uploadsInPlaylist();
    if (uploads > 0) {
      const ok = await this.askConfirm(
        liveT('studio.live.savePresetWithoutLocalUploads'),
        liveT('studio.live.p0FileP1UploadedComputer', { p0: uploads, p1: uploads === 1 ? '' : 's' })
          + liveT('studio.live.keepThemAddThemProject'),
        liveT('studio.live.savePreset'),
        'warn',
      );
      if (!ok) return;
    }

    const id = asNew ? null : this.activePresetId();
    this.presetBusy.set(id ?? 'new');
    this.error.set(null);
    try {
      const saved = await firstValueFrom(id ? this.live.updatePreset(id, request) : this.live.createPreset(request));
      this.presets.update((list) => [saved, ...list.filter((p) => p.id !== saved.id)]);
      this.activePresetId.set(saved.id);
      this.presetName = '';
      this.status.notify([id ? liveT('studio.live.updatedPresetP0', { p0: saved.name }) : liveT('studio.live.savedPresetP0', { p0: saved.name })]);
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.presetCouldNotSaved')));
    } finally {
      this.presetBusy.set(null);
    }
  }

  /** Fills the page from a preset, ready to check and send. */
  async loadPreset(preset: LiveStreamPreset): Promise<void> {
    if (this.playlist().length > 0 && this.activePresetId() !== preset.id) {
      const ok = await this.askConfirm(
        liveT('studio.live.replacePlaylist'),
        liveT('studio.live.replaceCurrentPlaylistP0', { p0: preset.name }),
        liveT('studio.live.replace'),
        'warn',
      );
      if (!ok) return;
    }
    this.applyPreset(preset);
    this.status.notify([liveT('studio.live.loadedP0CheckConfirmRights', { p0: preset.name })]);
  }

  /**
   * One click: fills the page from the preset, creates a new YouTube broadcast when the preset
   * uses one, and prepares a new stream that goes live as soon as it is ready.
   */
  async playPreset(preset: LiveStreamPreset): Promise<void> {
    if (this.presetBusy() || this.submitting()) return;
    if (!this.canPlayDirectly(preset)) {
      this.applyPreset(preset);
      this.error.set({ message: liveT('studio.live.p0UsesPastedStreamKey', { p0: preset.name }) });
      return;
    }
    const ok = await this.askConfirm(
      liveT('studio.live.goLiveP02', { p0: preset.name }),
      liveT('studio.live.newStreamPreparedSentSoon')
        + (preset.keyMode === 'youtube' ? liveT('studio.live.newYoutubeBroadcast2') : '') + '. '
        + liveT('studio.live.continuingYouConfirmYouOwn'),
      liveT('studio.live.goLiveNow2'),
      'warn',
    );
    if (!ok) return;

    this.applyPreset(preset);
    this.form.rightsConfirmed = true;
    this.presetBusy.set(preset.id);
    this.error.set(null);
    try {
      if (preset.keyMode === 'youtube') {
        if (!(await this.createBroadcastFor(preset))) return;
      } else if (this.channelKeyNeedsSetup()) {
        this.error.set({ message: liveT('studio.live.p0HasNoUsableSaved', { p0: this.selectedChannel()?.name ?? liveT('studio.live.channel7') }), keyProblem: true });
        return;
      }
      const missing = this.missing(true);
      if (missing.length > 0) {
        this.error.set({ message: liveT('studio.live.p0CanTGoLive', { p0: preset.name, p1: missing.join(', ') }) });
        return;
      }
      if (await this.submit(true)) await this.markPresetUsed(preset.id);
    } finally {
      this.presetBusy.set(null);
    }
  }

  async deletePreset(preset: LiveStreamPreset): Promise<void> {
    const ok = await this.askConfirm(
      liveT('studio.live.deletePreset'),
      liveT('studio.live.deletePresetP0StreamsAlready', { p0: preset.name }),
      liveT('studio.live.delete2'),
      'danger',
    );
    if (!ok) return;
    this.presetBusy.set(preset.id);
    try {
      await firstValueFrom(this.live.deletePreset(preset.id));
      this.presets.update((list) => list.filter((p) => p.id !== preset.id));
      if (this.activePresetId() === preset.id) this.activePresetId.set(null);
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.presetCouldNotDeleted')));
    } finally {
      this.presetBusy.set(null);
    }
  }

  async renamePreset(preset: LiveStreamPreset): Promise<void> {
    const name = await this.askRename(liveT('studio.live.renamePreset'), liveT('studio.live.presetName'), preset.name, 80);
    if (!name || name === preset.name) return;
    this.presetBusy.set(preset.id);
    try {
      const request = omitKeys(preset, 'id', 'createdAt', 'updatedAt', 'lastUsedAt', 'uses');
      const saved = await firstValueFrom(this.live.updatePreset(preset.id, { ...request, name }));
      this.presets.update((list) => list.map((p) => (p.id === preset.id ? saved : p)));
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.presetCouldNotRenamed')));
    } finally {
      this.presetBusy.set(null);
    }
  }

  async loadHistory(quiet = false): Promise<void> {
    try {
      this.history.set(await firstValueFrom(this.live.history(quiet ? { silent: true } : undefined)));
    } catch (err: unknown) {
      if (!quiet) this.error.set(this.describe(err, liveT('studio.live.couldNotLoadStreamHistory')));
    } finally {
      this.historyLoaded.set(true);
    }
  }

  async renameHistory(entry: LiveStreamHistoryEntry): Promise<void> {
    const name = await this.askRename(liveT('studio.live.renameStream'), liveT('studio.live.streamName'), entry.name, 120);
    if (!name || name === entry.name) return;
    this.historyBusy.set(entry.id);
    try {
      const saved = await firstValueFrom(this.live.renameHistory(entry.id, name));
      this.history.update((list) => list.map((e) => (e.id === entry.id ? { ...e, name: saved.name } : e)));
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.streamCouldNotRenamed')));
    } finally {
      this.historyBusy.set(null);
    }
  }

  async deleteHistory(entry: LiveStreamHistoryEntry): Promise<void> {
    const ok = await this.askConfirm(
      liveT('studio.live.removeHistoryEntry'),
      liveT('studio.live.removeP0HistoryDoesnT', { p0: entry.name }),
      liveT('studio.live.remove'),
      'danger',
    );
    if (!ok) return;
    this.historyBusy.set(entry.id);
    try {
      await firstValueFrom(this.live.deleteHistory(entry.id));
      this.history.update((list) => list.filter((e) => e.id !== entry.id));
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.historyEntryCouldNotRemoved')));
    } finally {
      this.historyBusy.set(null);
    }
  }

  async clearHistory(): Promise<void> {
    const ok = await this.askConfirm(
      liveT('studio.live.clearAllStreamHistory'),
      liveT('studio.live.removeAllStreamHistoryDoesn'),
      liveT('studio.live.clearHistory'),
      'danger',
    );
    if (!ok) return;
    this.historyBusy.set('*');
    try {
      await firstValueFrom(this.live.clearHistory());
      this.history.set([]);
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.historyCouldNotCleared')));
    } finally {
      this.historyBusy.set(null);
    }
  }

  private presetRequest(name: string): LiveStreamPresetRequest | null {
    const items = this.playlist().filter((e) => e.source !== 'Upload').map((e): LiveStreamPresetItem => ({
      source: e.source,
      title: e.title,
      typeLabel: e.typeLabel,
      detail: e.detail,
      renderJobId: e.renderJobId,
      assetId: e.assetId,
      coverAssetId: e.coverAssetId,
      url: e.url,
      audioOnly: e.audioOnly,
      releaseKitId: e.releaseKitId,
      useVisualizer: e.useVisualizer,
      durationSeconds: e.durationSeconds,
      width: e.width,
      height: e.height,
      thumbnailUrl: e.thumbnailUrl && /^https:\/\//i.test(e.thumbnailUrl) ? e.thumbnailUrl : undefined,
    }));
    if (items.length === 0) {
      this.error.set({ message: liveT('studio.live.presetNeedsLeastOneRender') });
      return null;
    }

    let youTube: LiveStreamPresetYouTube | null = null;
    if (this.form.keyMode === 'youtube') {
      youTube = this.youTubeSetup()?.currentDraft() ?? null;
      if (!youTube) {
        this.error.set({ message: liveT('studio.live.addTitleYoutubeBroadcastUnder') });
        return null;
      }
    }

    return {
      name: name.slice(0, 80),
      settings: {
        destination: this.form.destination,
        quality: this.form.quality,
        orientation: this.form.orientation,
        ...this.playback(),
        autoReconnect: this.form.autoReconnect,
        label: this.form.label.trim() || null,
      },
      items,
      keyMode: this.form.keyMode,
      channelId: this.form.keyMode === 'channel' ? this.form.channelId : null,
      youTube,
    };
  }

  private applyPreset(preset: LiveStreamPreset): void {
    const s = preset.settings;
    if (this.setup()?.destinations.some((d) => d.id === s.destination) ?? true) this.form.destination = s.destination;
    this.form.quality = s.quality;
    this.form.orientation = s.orientation;
    this.form.loopForever = s.loops === 0;
    this.form.loops = s.loops || 1;
    this.form.order = s.reshuffleEachLoop ? 'shuffleEachPass' : s.shuffle ? 'shuffleOnce' : 'inOrder';
    this.form.limitPerPass = (s.itemsPerLoop ?? 0) > 0;
    this.form.itemsPerLoop = s.itemsPerLoop || 3;
    this.form.stopAfter = (s.stopAfterMinutes ?? 0) > 0;
    this.form.stopAfterHours = Math.floor((s.stopAfterMinutes || 60) / 60);
    this.form.stopAfterMins = (s.stopAfterMinutes || 60) % 60;
    this.form.autoReconnect = s.autoReconnect;
    this.form.label = s.label ?? preset.name;
    this.form.rightsConfirmed = false;

    this.form.keyMode = preset.keyMode === 'channel' && !this.setup()?.canUseSavedKeys ? 'paste' : preset.keyMode;
    if (preset.channelId) this.form.channelId = preset.channelId;
    this.youTubeBroadcast.set(null);
    this.youTubeDraft.set(preset.youTube ? { ...preset.youTube, tags: [...preset.youTube.tags] } : null);

    this.playlist.set([]);
    for (const item of preset.items) {
      this.push({
        source: item.source,
        title: item.title,
        typeLabel: item.typeLabel || item.source,
        detail: item.detail ?? '',
        renderJobId: item.renderJobId ?? undefined,
        assetId: item.assetId ?? undefined,
        coverAssetId: item.coverAssetId ?? undefined,
        url: item.url ?? undefined,
        audioOnly: item.audioOnly,
        releaseKitId: item.releaseKitId ?? undefined,
        useVisualizer: item.useVisualizer,
        durationSeconds: item.durationSeconds ?? undefined,
        width: item.width ?? undefined,
        height: item.height ?? undefined,
        thumbnailUrl: item.thumbnailUrl ?? undefined,
      });
    }
    this.activePresetId.set(preset.id);
    this.error.set(null);
  }

  /** A new broadcast for every play, so one program never lands on yesterday's broadcast. */
  private async createBroadcastFor(preset: LiveStreamPreset): Promise<boolean> {
    const y = preset.youTube;
    if (!y) {
      this.error.set({ message: liveT('studio.live.p0HasNoYoutubeBroadcast', { p0: preset.name }) });
      return false;
    }
    try {
      const now = new Date();
      const broadcast = await firstValueFrom(this.youtube.createBroadcast(y.channelId, {
        title: expandBroadcastTokens(y.title, now),
        description: expandBroadcastTokens(y.description, now),
        tags: y.tags,
        categoryId: y.categoryId,
        privacy: y.privacy,
        madeForKids: y.madeForKids,
        // This upload-metadata field is not a live-broadcast notification control.
        notifySubscribers: true,
      }, null, y.enableDvr));
      this.youTubeBroadcast.set({ channelId: y.channelId, channelTitle: '', broadcast });
      return true;
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.youtubeBroadcastCouldnTCreated')));
      return false;
    }
  }

  /** A broadcast that has been streamed to is spent; the next stream gets a new one. */
  private consumeBroadcast(): void {
    if (this.form.keyMode === 'youtube') this.youTubeBroadcast.set(null);
  }

  private async markPresetUsed(id: string): Promise<void> {
    try {
      const used = await firstValueFrom(this.live.presetUsed(id));
      this.presets.update((list) => [used, ...list.filter((p) => p.id !== id)]);
    } catch {
      // Only the list order depends on it.
    }
  }

  private async loadPresets(): Promise<void> {
    try {
      this.presets.set(await firstValueFrom(this.live.presets()));
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.couldNotLoadSavedPresets')));
    } finally {
      this.presetsLoaded.set(true);
    }
  }


  // ------------------------------------------------------------------ source preview (before preparing)

  /** Opens the centred preview for a playlist row. */
  previewEntry(entry: PlaylistEntry): void {
    const facts = [entry.detail];
    const base: Omit<MediaPreview, 'type'> = {
      title: entry.title,
      durationSeconds: entry.durationSeconds,
      facts,
    };

    switch (entry.source) {
      case 'Upload': {
        const song = this.isSong(entry);
        this.openSourcePreview({
          ...base,
          type: entry.typeLabel,
          src: this.objectUrl(entry.file!),
          audio: song,
          coverSrc: entry.cover ? this.coverUrl(entry.cover) : undefined,
          note: song ? (entry.cover ? liveT('studio.live.airCoverOverBlurredCopy2')
                                    : liveT('studio.live.airPlainBackdropLiveWaveform2')) : undefined,
        }, { entryKey: entry.key });
        break;
      }
      case 'Render':
        this.openSourcePreview({ ...base, type: entry.typeLabel, src: this.api.previewUrl(entry.renderJobId!) }, { entryKey: entry.key });
        break;
      case 'Asset':
        this.openSourcePreview({
          ...base, type: entry.typeLabel, src: this.api.assetUrl(entry.assetId!), audio: entry.typeLabel.startsWith('Song'),
          note: entry.typeLabel.startsWith('Song') ? liveT('studio.live.airPlainBackdropLiveWaveform') : undefined,
        }, { entryKey: entry.key });
        break;
      case 'ReleaseKit': {
        const kit = `${environment.apiUrl}/api/releases/kits/${encodeURIComponent(entry.releaseKitId!)}/files`;
        this.openSourcePreview(entry.useVisualizer
          ? { ...base, type: entry.typeLabel, src: this.mediaTicket.sign(`${kit}/visualizer_1920x1080.mp4`) }
          : { ...base, type: entry.typeLabel, src: this.mediaTicket.sign(`${kit}/master.wav`), audio: true,
              coverSrc: this.mediaTicket.sign(`${kit}/cover_3000x3000.jpg`),
              note: liveT('studio.live.airCoverOverBlurredCopy') },
          { entryKey: entry.key });
        break;
      }
      case 'Url':
        this.openSourcePreview({
          ...base, type: entry.typeLabel, externalUrl: entry.url, thumbnailUrl: entry.thumbnailUrl,
          youTubeVideoId: youTubeVideoIdOf(entry.url),
        });
        break;
    }
  }

  previewRender(job: RenderJob): void {
    const entry = this.renderEntry(job);
    this.openSourcePreview({
      title: entry.title, type: entry.typeLabel, src: this.api.previewUrl(job.jobId),
      durationSeconds: job.outputDurationSeconds, facts: [entry.detail],
    }, { add: () => this.addRender(job) });
  }

  previewAsset(asset: Asset): void {
    const entry = this.assetEntry(asset);
    const song = asset.kind === 'Audio';
    this.openSourcePreview({
      title: entry.title, type: entry.typeLabel, src: this.api.assetUrl(asset.id), audio: song,
      durationSeconds: asset.durationSeconds, facts: [entry.detail],
      note: song ? liveT('studio.live.airPlainBackdropLiveWaveform') : undefined,
    }, { add: () => this.addAsset(asset) });
  }

  addFromPreview(): void {
    this.sourcePreview()?.add?.();
    this.closeSourcePreview();
  }

  /** Keeps what the player measured, so the row and the total show the real length. */
  onPreviewMeasured(m: { durationSeconds: number; width?: number; height?: number }): void {
    const key = this.sourcePreview()?.entryKey;
    if (!key) return;
    this.updateEntry(key, { durationSeconds: m.durationSeconds, width: m.width ?? undefined, height: m.height ?? undefined });
  }

  closeSourcePreview(): void {
    if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = null;
    this.sourcePreview.set(null);
  }

  private openSourcePreview(preview: MediaPreview, options: { entryKey?: string; add?: () => void } = {}): void {
    if (this.previewObjectUrl && preview.src !== this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
    this.sourcePreview.set({ preview, ...options });
  }

  private objectUrl(file: File): string {
    if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = URL.createObjectURL(file);
    return this.previewObjectUrl;
  }

  // ------------------------------------------------------------------ prepared preview

  previewUrl(stream: LiveStreamStatus, index: number): string {
    return this.live.previewUrl(stream.id, index);
  }

  preview(stream: LiveStreamStatus, item: LiveStreamItemStatus, playAll = false): void {
    this.previewing.set({ streamId: stream.id, index: item.index, playAll });
  }

  /** Plays the whole program in order, the way viewers will see it. */
  playAll(stream: LiveStreamStatus): void {
    const first = stream.items.find((i) => i.state === 'Ready');
    if (!first) return;
    this.expanded.update((e) => ({ ...e, [stream.id]: true }));
    this.preview(stream, first, true);
  }

  onPreviewEnded(stream: LiveStreamStatus): void {
    const current = this.previewing();
    if (!current?.playAll) return;
    const next = stream.items.find((i) => i.index > current.index && i.state === 'Ready');
    this.previewing.set(next ? { ...current, index: next.index } : null);
  }

  isPreviewing(stream: LiveStreamStatus, index?: number): boolean {
    const current = this.previewing();
    return current?.streamId === stream.id && (index === undefined || current.index === index);
  }

  toggle(stream: LiveStreamStatus): void {
    this.expanded.update((e) => ({ ...e, [stream.id]: !this.isExpanded(stream) }));
  }

  isExpanded(stream: LiveStreamStatus): boolean {
    return this.expanded()[stream.id] ?? BUSY_STATES.includes(stream.state);
  }

  // ------------------------------------------------------------------ display helpers

  isBusy(stream: LiveStreamStatus): boolean {
    return BUSY_STATES.includes(stream.state);
  }

  isSending(stream: LiveStreamStatus): boolean {
    return SENDING_STATES.includes(stream.state);
  }

  /** Copying prepared files runs at 1.0×; below that, viewers buffer. */
  isSlow(stream: LiveStreamStatus): boolean {
    return stream.state === 'Live' && stream.streamedSeconds > 10 && (stream.speed ?? 1) < 0.95;
  }

  preparedCount(stream: LiveStreamStatus): number {
    return stream.items.filter((i) => i.state === 'Ready').length;
  }

  stateLabel(stream: LiveStreamStatus): string {
    switch (stream.state) {
      case 'Preparing': return liveT('studio.live.preparingP0P1', { p0: this.preparedCount(stream), p1: stream.items.length });
      case 'Ready': return liveT('studio.live.readyGoLive');
      case 'Connecting': return liveT('studio.live.connecting');
      case 'Live': return liveT('studio.live.live2');
      case 'Reconnecting': return liveT('studio.live.reconnecting');
      case 'Ended': return liveT('studio.live.ended');
      case 'Stopped': return liveT('studio.live.stopped2');
      default: return liveT('studio.live.failed');
    }
  }

  itemStateLabel(item: LiveStreamItemStatus): string {
    switch (item.state) {
      case 'Waiting': return liveT('studio.live.waiting2');
      case 'Fetching': return liveT('studio.live.downloading');
      case 'Preparing': return liveT('studio.live.convertingP0', { p0: Math.round(item.progress * 100) });
      case 'Ready': return this.formatClock(item.durationSeconds);
      default: return liveT('studio.live.skipped');
    }
  }

  qualityLabel(stream: LiveStreamStatus): string {
    const shape = stream.orientation === 'Portrait' ? 'vertical' : stream.orientation === 'Both' ? liveT('studio.live.landscapeVertical') : 'landscape';
    return `${stream.quality === 'Hd1080' ? '1080p' : '720p'} ${shape}`;
  }

  loopsLabel(stream: LiveStreamStatus): string {
    const order = stream.reshuffleEachLoop ? liveT('studio.live.newShuffleEachPass') : stream.shuffle ? liveT('studio.live.shuffled2') : '';
    const perPass = stream.itemsPerLoop ? liveT('studio.live.p0PerPass', { p0: stream.itemsPerLoop }) : '';
    const stop = stream.stopAfterMinutes ? liveT('studio.live.stopsAfterP0', { p0: this.formatMinutes(stream.stopAfterMinutes) }) : '';
    const loops = stream.loops === 0 ? liveT('studio.live.loopsUntilStopped') : stream.loops === 1 ? liveT('studio.live.playsOnce') : liveT('studio.live.playsP0', { p0: stream.loops });
    return loops + perPass + order + stop;
  }

  // ------------------------------------------------------------------ tabs & playback plan

  setTab(tab: LiveTab): void {
    this.tab.set(tab);
    this.remember();
  }

  /** The playback part of the settings, from the form, clamped to what the server accepts. */
  playback(): { loops: number; shuffle: boolean; reshuffleEachLoop: boolean; itemsPerLoop: number; stopAfterMinutes: number } {
    const maxItems = this.setup()?.maxItems ?? 50;
    return {
      loops: this.form.loopForever ? 0 : Math.min(1000, Math.max(1, Math.floor(this.form.loops || 1))),
      shuffle: this.form.order !== 'inOrder',
      reshuffleEachLoop: this.form.order === 'shuffleEachPass',
      itemsPerLoop: this.form.limitPerPass ? Math.min(maxItems, Math.max(1, Math.floor(this.form.itemsPerLoop || 1))) : 0,
      stopAfterMinutes: this.stopAfterMinutes(),
    };
  }

  stopAfterMinutes(): number {
    if (!this.form.stopAfter) return 0;
    const total = Math.floor(this.form.stopAfterHours || 0) * 60 + Math.floor(this.form.stopAfterMins || 0);
    return Math.min(7 * 24 * 60, Math.max(1, total));
  }

  setStopAfterPreset(minutes: number): void {
    this.form.stopAfter = true;
    this.form.stopAfterHours = Math.floor(minutes / 60);
    this.form.stopAfterMins = minutes % 60;
  }

  /** How many items one pass plays with the current settings. */
  perPassCount(): number {
    const count = this.playlist().length;
    if (!this.form.limitPerPass) return count;
    return Math.min(count, Math.max(1, Math.floor(this.form.itemsPerLoop || 1)));
  }

  /**
   * A plain-language forecast of the run: what plays, in what order, and when it ends - the
   * same rules the server uses to write the program out.
   */
  planSummary(): { lines: string[]; endsAfterSeconds: number | null; endsBy: 'loops' | 'timer' | 'server' | null } {
    const n = this.playlist().length;
    if (n === 0) return { lines: [liveT('studio.live.addItemsPlaylistSeePlan')], endsAfterSeconds: null, endsBy: null };

    const p = this.playback();
    const perPass = this.perPassCount();
    const known = this.playlist().filter((e) => e.durationSeconds);
    const average = known.length ? known.reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0) / known.length : 0;
    const passSeconds = average * perPass;
    const lines: string[] = [];

    const order = p.reshuffleEachLoop
      ? liveT('studio.live.freshRandomOrderEveryPass')
      : p.shuffle ? liveT('studio.live.oneRandomOrderChosenWhen') : liveT('studio.live.playlistOrder');
    lines.push(perPass < n
      ? liveT('studio.live.eachPassPlaysP0P1', { p0: perPass, p1: n, p2: order, p3: p.reshuffleEachLoop ? 'draw from the whole playlist' : 'rotate through the playlist' })
      : liveT('studio.live.eachPassPlaysAllP0', { p0: n, p1: n === 1 ? '' : 's', p2: order }));
    if (passSeconds > 0) lines.push(liveT('studio.live.onePassLastsAboutP0', { p0: this.formatClock(passSeconds) }));

    const serverSeconds = 12 * 3600;
    const timerSeconds = p.stopAfterMinutes > 0 ? p.stopAfterMinutes * 60 : null;
    const loopsSeconds = p.loops > 0 && passSeconds > 0 ? p.loops * passSeconds : null;
    const candidates: { by: 'loops' | 'timer' | 'server'; s: number }[] = [];
    if (loopsSeconds != null) candidates.push({ by: 'loops', s: loopsSeconds });
    if (timerSeconds != null) candidates.push({ by: 'timer', s: timerSeconds });
    if (p.loops === 0 && timerSeconds == null) candidates.push({ by: 'server', s: serverSeconds });
    const end = candidates.sort((a, b) => a.s - b.s)[0] ?? null;

    if (p.loops > 0) lines.push(liveT('studio.live.p0PassP1P2Plays', { p0: p.loops, p1: p.loops === 1 ? '' : 'es', p2: p.loops * perPass }));
    else lines.push(liveT('studio.live.passesRepeatUntilStopped'));
    if (end?.by === 'timer') lines.push(liveT('studio.live.endsAutomaticallyAfterP0Air', { p0: this.formatMinutes(p.stopAfterMinutes) }));
    else if (end?.by === 'loops') lines.push(liveT('studio.live.endsAfterLastPassP0', { p0: timerSeconds ? ' (before the timer)' : '' }));
    else if (end?.by === 'server') lines.push(liveT('studio.live.endsWhenYouPressStop'));

    return { lines, endsAfterSeconds: end?.s ?? null, endsBy: end?.by ?? null };
  }

  formatMinutes(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : liveT('studio.live.p0HP1Min', { p0: h, p1: m });
  }

  /** "1:23:45 left" until the run ends on its own. */
  timeLeft(stream: LiveStreamStatus): string | null {
    if (!stream.stopsAt || !this.isSending(stream)) return null;
    const seconds = (new Date(stream.stopsAt).getTime() - Date.now()) / 1000;
    return seconds > 0 ? this.formatClock(seconds) : null;
  }

  upNextTitles(stream: LiveStreamStatus): string[] {
    return (stream.upNext ?? []).map((i) => stream.items[i]?.title).filter((t): t is string => !!t);
  }

  /** What the thumbnail headline starts as: the broadcast's title, else the stream's name. */
  thumbnailTitle(): string {
    return this.youTubeBroadcast()?.broadcast.title || this.form.label.trim() || this.streams()[0]?.label || '';
  }

  formatClock(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = m.toString().padStart(2, '0');
    const ss = s.toString().padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
  }

  /** "1920×1080 · vertical"-style label, when the size is known. */
  pictureLabel(width?: number, height?: number): string | null {
    if (!width || !height) return null;
    const shape = width === height ? 'square' : width > height ? 'landscape' : 'vertical';
    return `${width}×${height} ${shape}`;
  }

  /** A vertical source in a landscape stream (or the reverse) is letterboxed; worth saying before preparing. */
  letterboxed(entry: PlaylistEntry): boolean {
    if (!entry.width || !entry.height || this.isSong(entry)) return false;
    return (entry.height > entry.width) !== (this.form.orientation === 'Portrait');
  }

  formatSize(bytes: number): string {
    if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  // ------------------------------------------------------------------ private

  /** Adds a row and returns its key, or null when the playlist is full. */
  private push(entry: Omit<PlaylistEntry, 'key'>): string | null {
    const max = this.setup()?.maxItems ?? 50;
    if (this.playlist().length >= max) {
      this.error.set({ message: liveT('studio.live.streamCanHaveMostP0', { p0: max }) });
      return null;
    }
    const key = `e${this.nextKey++}`;
    this.playlist.update((list) => [...list, { ...entry, key }]);
    return key;
  }

  private updateEntry(key: string, change: Partial<PlaylistEntry>): void {
    this.playlist.update((list) => list.map((e) => (e.key === key ? { ...e, ...change } : e)));
  }

  /** Reads an upload's length (and picture size) from its own header, without playing or uploading it. */
  private measureFile(key: string, file: File, isVideo: boolean): void {
    const url = URL.createObjectURL(file);
    const media = document.createElement(isVideo ? 'video' : 'audio');
    const done = () => {
      URL.revokeObjectURL(url);
      media.removeAttribute('src');
    };
    media.preload = 'metadata';
    media.onloadedmetadata = () => {
      const video = media as HTMLVideoElement;
      this.updateEntry(key, {
        durationSeconds: Number.isFinite(media.duration) ? media.duration : undefined,
        width: isVideo && video.videoWidth ? video.videoWidth : undefined,
        height: isVideo && video.videoHeight ? video.videoHeight : undefined,
      });
      done();
    };
    // Some formats (e.g. AIFF) don't play in browsers; the length is then known after preparing.
    media.onerror = done;
    media.src = url;
  }

  private replace(stream: LiveStreamStatus): void {
    this.streams.update((list) => list.map((s) => (s.id === stream.id ? stream : s)));
  }

  private markLink(url: string, state: LinkCheck['state'], message?: string): void {
    this.linkChecks.update((list) => list.map((c) => (c.url === url ? { ...c, state, message } : c)));
  }

  private stem(name: string): string {
    return name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 200) || name;
  }

  private describe(err: unknown, fallback: string): StreamError {
    if (!(err instanceof ApiFailure)) return { message: fallback };
    const keyProblem = ['stream-key-missing', 'stream-key-rejected', 'saved-keys-admin-only'].includes(err.code);
    if (keyProblem) void this.loadSetup();
    return { message: err.message, hint: err.hint, keyProblem };
  }

  /** "Go live" buttons elsewhere in the app open this page with what to stream. */
  private async addFromQuery(): Promise<void> {
    const query = this.route.snapshot.queryParamMap;
    const renderJobId = query.get('renderJobId');
    const assetId = query.get('assetId');
    const kitId = query.get('kitId');
    const url = query.get('url');
    const title = query.get('title')?.slice(0, 200);

    if (renderJobId) {
      // The job's own details give the row its real type, length and size.
      try {
        this.push(this.renderEntry(await firstValueFrom(this.api.job(renderJobId)), title));
      } catch {
        this.push({ source: 'Render', title: title || liveT('studio.live.finishedRender'), typeLabel: 'Render', detail: liveT('studio.live.renderPage'), renderJobId });
      }
    }
    if (assetId) {
      this.push({ source: 'Asset', title: title || liveT('studio.live.projectMedia2'), typeLabel: liveT('studio.live.projectMedia2'), detail: liveT('studio.live.mediaStudio2'), assetId });
    }
    if (kitId) {
      const visualizer = query.get('visualizer') === '1';
      this.push({
        source: 'ReleaseKit',
        title: title || (visualizer ? liveT('studio.live.releaseVisualizer') : liveT('studio.live.releaseMaster')),
        typeLabel: visualizer ? liveT('studio.live.releaseKitVisualizer') : liveT('studio.live.releaseKitSongCover'),
        detail: visualizer ? liveT('studio.live.n19201080VisualizerVideo') : liveT('studio.live.masteredWav30003000Cover'),
        releaseKitId: kitId,
        useVisualizer: visualizer,
      });
    }
    if (url) {
      this.addMode.set('links');
      this.linkText.set(url);
      await this.addLinks();
    }
  }

  private async loadSetup(): Promise<void> {
    try {
      const setup = await firstValueFrom(this.live.setup());
      this.setup.set(setup);
      if (!setup.destinations.some((d) => d.id === this.form.destination)) {
        this.form.destination = setup.destinations[0]?.id ?? '';
      }
      if (!setup.channels.some((c) => c.id === this.form.channelId)) {
        this.form.channelId = setup.channels[0]?.id ?? '';
      }
      if (!setup.canUseSavedKeys && this.form.keyMode === 'channel') this.form.keyMode = 'paste';
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.couldNotLoadStreamSettings')));
    }
  }

  private async loadProjects(): Promise<void> {
    this.pickerLoading.set(true);
    try {
      const projects = await firstValueFrom(this.api.listProjects());
      this.projects.set(projects);
      if (!this.pickerProject() && projects.length > 0) this.pickerProject.set(projects[0].id);
      await this.loadPicker();
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.couldNotLoadProjects')));
    } finally {
      this.pickerLoading.set(false);
    }
  }

  private async loadPicker(): Promise<void> {
    const projectId = this.pickerProject();
    if (!projectId) return;
    this.pickerLoading.set(true);
    try {
      if (this.addMode() === 'renders') {
        const jobs = await firstValueFrom(this.api.listJobs(projectId));
        this.renders.set(jobs.filter((j) => this.isFinished(j)));
      } else if (this.addMode() === 'assets') {
        this.assets.set(await firstValueFrom(this.api.listAssets(projectId)));
      }
    } catch (err: unknown) {
      this.error.set(this.describe(err, liveT('studio.live.couldNotLoadProject')));
    } finally {
      this.pickerLoading.set(false);
    }
  }

  private lastStreamSignature = '';
  private historyTimer: ReturnType<typeof setTimeout> | null = null;

  /** Reloads the history shortly after any stream is added or changes state (the server saves it asynchronously). */
  private syncHistory(list: LiveStreamStatus[]): void {
    const signature = list.map((s) => `${s.id}:${s.state}`).join('|');
    if (signature === this.lastStreamSignature) return;
    this.lastStreamSignature = signature;
    if (this.historyTimer) clearTimeout(this.historyTimer);
    this.historyTimer = setTimeout(() => void this.loadHistory(true), 1200);
  }

  private async refresh(silent = false): Promise<void> {
    try {
      const list = await firstValueFrom(this.live.list({ silent }));
      this.streams.set(list);
      this.streamsLoaded.set(true);
      this.syncHistory(list);
      if (list.some((s) => s.keyNeedsAttention)) void this.loadSetup();
    } catch {
      this.streamsLoaded.set(true);
      // A missed poll is not worth an error banner; the next one will try again.
    }
    if (this.activeCount() > 0) this.ensurePolling();
    else this.stopPolling();
  }

  private ensurePolling(): void {
    if (this.poll) return;
    this.poll = setInterval(() => void this.refresh(true), POLL_MS);
  }

  private stopPolling(): void {
    if (this.poll) clearInterval(this.poll);
    this.poll = null;
  }

  private restore(): void {
    try {
      const saved = JSON.parse(localStorage.getItem(REMEMBER_KEY) ?? '{}') as Remembered;
      if (saved.destination) this.form.destination = saved.destination;
      if (saved.quality === 'Hd720' || saved.quality === 'Hd1080') this.form.quality = saved.quality;
      if (saved.orientation === 'Landscape' || saved.orientation === 'Portrait' || saved.orientation === 'Both') this.form.orientation = saved.orientation;
      if (saved.keyMode === 'channel' || saved.keyMode === 'paste' || saved.keyMode === 'youtube') this.form.keyMode = saved.keyMode;
      if (typeof saved.channelId === 'string') this.form.channelId = saved.channelId;
      if (typeof saved.autoReconnect === 'boolean') this.form.autoReconnect = saved.autoReconnect;
      if (saved.tab && TABS.includes(saved.tab)) this.tab.set(saved.tab);
    } catch {
      // Storage unavailable or unreadable: the defaults are fine.
    }
  }

  private remember(): void {
    const saved: Remembered = {
      destination: this.form.destination,
      quality: this.form.quality,
      orientation: this.form.orientation,
      keyMode: this.form.keyMode,
      channelId: this.form.channelId,
      autoReconnect: this.form.autoReconnect,
      tab: this.tab(),
    };
    try {
      localStorage.setItem(REMEMBER_KEY, JSON.stringify(saved));
    } catch {
      // Not worth telling anyone about.
    }
  }

  onApplyPlaybookPreset(preset: { title: string; label: string }): void {
    this.form.label = preset.label;
    this.youTubeDraft.set({
      channelId: this.youTubeBroadcast()?.channelId ?? this.form.channelId ?? '',
      title: preset.title,
      description: 'Live Ecosystem Q&A + Quiz · Verify at https://pratiyogita.keshavsingh.in/winners',
      tags: ['Keshav Singh Live', 'KESHAV-ANIM-FF', 'OmkarShivBhakti', 'Pratiyogita Quiz'],
      categoryId: '24',
      privacy: 'public',
      madeForKids: false,
      enableDvr: true,
    });
  }
}
