import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnInit, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, forkJoin, map, of, switchMap, tap } from 'rxjs';

import {
  GoogleDriveStatus, MAX_RELATED_VIDEOS, MAX_THUMBNAIL_UPLOAD_BYTES, PhoneHandoff, PhoneUploadCandidate, YOUTUBE_MUSIC_CATEGORY_ID, YouTubeCheck, YouTubeThumbnailChoice, YouTubeDestination, YouTubeDraft, YouTubePrefill, YouTubePrivacy, YouTubePublication, YouTubePublishSource,
  YouTubePublishStatus, YouTubeSuggestEngine, YouTubeUpload, YouTubeUploadRoute,
  isHandoffActive, isUploadFinished, isValidDriveFolderName, parseYouTubeTags, relatedVideosBlock, youTubeTagsLength,
} from '../core/models/youtube.models';
import { ContentPlanItem, ContentPlanStatus, ContentTopic } from '../core/models/calendar.models';
import { ActivityService } from '../core/services/activity.service';
import { ApiService } from '../core/services/api.service';
import { ContentCalendarService } from '../core/services/content-calendar.service';
import { ProjectStore } from '../core/services/project-store';
import { YouTubePublishService } from '../core/services/youtube-publish.service';
import { PublishQueueService } from '../core/services/publish-queue.service';
import { CategorySuggestion, PublishQueueItem, PublishQueueMode, PublishSlot } from '../core/models/publish-queue.models';
import { TopicPickerComponent } from './topic-picker.component';
import { AuthService } from '../core/services/auth.service';
import { LoadingStateComponent } from './loading-state.component';

/** Remembered per browser so the next publish starts where the last one left off. */
const PREFS_KEY = 'animstudio.youtube.publish';

type ThumbMode = 'auto' | 'frame' | 'library' | 'upload';

const THUMB_MODES: readonly { id: ThumbMode; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Let YouTube pick a frame' },
  { id: 'frame', label: 'From video', hint: 'Pick a frame of this video' },
  { id: 'library', label: '♻️ Library', hint: "Use a picture from this project's media, or from your other projects" },
  { id: 'upload', label: 'Upload', hint: 'Use a JPG or PNG of your own' },
];

/** Where the library picker looks: this project's images, or every other project's. */
type LibScope = 'project' | 'other';

interface LibItem { id: string; name: string; from?: string; width?: number; height?: number }

/** Typing pauses this long before the other-projects search runs. */
const LIB_SEARCH_DEBOUNCE_MS = 250;
const LIB_SEARCH_LIMIT = 60;
/** A library picture that YouTube can't take as-is (WebP, too big) is re-encoded to fit this box. */
const LIB_MAX_EDGE = 1920;

/** Where the frame picker samples the video, as fractions of its length; "Other moments" shifts them. */
const FRAME_SPOTS = [0.1, 0.26, 0.42, 0.58, 0.74, 0.9];

interface FrameOption { at: number; url: string | null; failed: boolean }

/** Visibility as picked in the dialog: a scheduled upload is sent as private with a publish time. */
type Visibility = YouTubePrivacy | 'scheduled';

/** YouTube refuses a publish time closer than this (the server checks the same). */
const MIN_SCHEDULE_LEAD_MS = 10 * 60 * 1000;
/** How far ahead a publish time may be; the server allows a day more for time-zone slack. */
const MAX_SCHEDULE_AHEAD_MS = 365 * 24 * 60 * 60 * 1000;
/** How far ahead the calendar-post picker looks. */
const PLAN_LOOKAHEAD_DAYS = 60;
/** Posts still waiting for a video; Scheduled/Published/Skipped already have one or never will. */
const OPEN_PLAN_STATUSES: readonly ContentPlanStatus[] = ['Idea', 'InProgress', 'Ready'];

/** A Date as a datetime-local value (the viewer's own time zone), e.g. 2026-10-28T18:00. */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A datetime-local value back to a Date; a string without a zone is read as local time. */
function fromLocalInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Tue 28 Oct, 18:00" in the viewer's locale and time zone. */
function formatWhen(date: Date): string {
  return date.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

interface PublishPrefs {
  channelId?: string;
  categoryId?: string;
  privacy?: YouTubePrivacy;
  /** The last pick was Scheduled. Only the choice is remembered, never the time. */
  scheduled?: boolean;
  madeForKids?: boolean;
  /** Upload from here, or send to the phone for a Shorts sound. */
  route?: YouTubeUploadRoute;
  muteAudio?: boolean;
}

/**
 * Publish a finished render to a connected YouTube channel: pick the channel, check the
 * details against YouTube's limits as they are typed, and upload in one click. The upload
 * runs on the server, so the dialog can be closed and reopened without stopping it.
 *
 *   @if (publishJobId(); as id) {
 *     <app-youtube-publish-dialog [jobId]="id" [previewSrc]="previewUrl(id)" [returnPath]="..." (closed)="publishJobId.set(null)" />
 *   }
 *
 * With `source="release"`, `jobId` is a release kit's id and its visualizer goes up as a
 * Music video - the same dialog and uploader, so a song reaches YouTube Music the same way.
 */
@Component({
  selector: 'app-youtube-publish-dialog',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink, TopicPickerComponent, LoadingStateComponent],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  templateUrl: './youtube-publish-dialog.component.html',
  styleUrl: './youtube-publish-dialog.component.css',
})
export class YouTubePublishDialogComponent implements OnInit {
  private readonly api = inject(YouTubePublishService);
  private readonly activity = inject(ActivityService);
  private readonly calendar = inject(ContentCalendarService);
  readonly auth = inject(AuthService);

  readonly jobId = input.required<string>();
  /** A render (the default) or a release kit's visualizer. */
  readonly source = input<YouTubePublishSource>('render');
  readonly isRelease = computed(() => this.source() === 'release');
  /** YouTube, or YouTube Music (the Music category). A song, or a music project's render, starts on Music. */
  readonly destination = signal<YouTubeDestination>('youtube');
  readonly isMusic = computed(() => this.destination() === 'music');
  /** The category picked before switching to Music, to give back when switching away again. */
  private categoryBeforeMusic: string | null = null;
  readonly previewSrc = input.required<string>();
  /** The in-app path to come back to after connecting a channel. */
  readonly returnPath = input.required<string>();
  /**
   * Upload as a draft: private and silent, to finish (thumbnail, end screens, playlists) in
   * YouTube Studio. The API has no real draft state, so private is the closest equivalent.
   */
  readonly asDraft = input(false);
  /** Details already written for this video; they replace the draft's title, description, tags and first comment. */
  readonly prefill = input<YouTubePrefill | null>(null);
  readonly closed = output<void>();
  /** An upload of this render finished; the link is now saved with it. */
  readonly published = output<YouTubeUpload>();

  readonly maxRelated = MAX_RELATED_VIDEOS;
  /** The user's videos uploaded from the app, for the related-videos picker. */
  readonly videos = signal<YouTubePublication[]>([]);
  readonly relatedIds = signal<string[]>([]);
  readonly relatedQuery = signal('');
  /** Narrow the picker to videos on the channel this one is going to. */
  readonly relatedSameChannel = signal(false);

  // --- thumbnail ---

  readonly thumbModes = THUMB_MODES;
  readonly thumbMode = signal<ThumbMode>('auto');
  /** The picked frame's time; sent so the server grabs it again at full size. */
  readonly thumbFrameAt = signal<number | null>(null);
  /** The uploaded picture, as a data URL. */
  readonly thumbImage = signal<string | null>(null);
  readonly thumbError = signal<string | null>(null);
  readonly thumbDragOver = signal(false);
  readonly frames = signal<FrameOption[]>([]);
  readonly grabbing = signal(false);
  /** Object URLs of every frame fetched, keyed by time, revoked when the dialog closes. */
  private readonly frameUrls = new Map<number, string>();
  private frameRound = 0;
  private framesPending = 0;
  private readonly player = viewChild<ElementRef<HTMLVideoElement>>('player');

  // --- thumbnail from the library ---

  private readonly assets = inject(ApiService);
  /** Present inside a project (the editor provides it); the library needs a project to search from. */
  private readonly store = inject(ProjectStore, { optional: true });
  /** The project the library looks in; defaults to the open project. */
  readonly projectId = input<string | null>(null);
  readonly libProjectId = computed(() => this.projectId() ?? this.store?.project()?.id ?? null);
  readonly libScope = signal<LibScope>('project');
  readonly libQuery = signal('');
  /** This project's pictures, fetched once when the store isn't there to supply them. */
  private readonly ownImages = signal<LibItem[] | null>(null);
  private readonly otherImages = signal<LibItem[]>([]);
  readonly libLoading = signal(false);
  /** The id of the picture being fetched, so its tile shows it's working. */
  readonly libPicking = signal<string | null>(null);
  /** The chosen library picture: its data URL is what goes to YouTube. */
  readonly libPicked = signal<(LibItem & { dataUrl: string }) | null>(null);
  private readonly libSearch$ = new Subject<string>();

  readonly libItems = computed<LibItem[]>(() => {
    if (this.libScope() === 'other') return this.otherImages();
    const fromStore = this.store?.project()?.id === this.libProjectId()
      ? this.store?.imagesOnly().map((a) => ({ id: a.id, name: a.name, width: a.width, height: a.height }))
      : null;
    const list = fromStore ?? this.ownImages() ?? [];
    const q = this.libQuery().trim().toLowerCase();
    return q ? list.filter((a) => a.name.toLowerCase().includes(q)) : list;
  });

  readonly thumbPreview = computed(() => {
    const mode = this.thumbMode();
    if (mode === 'upload') return this.thumbImage();
    if (mode === 'library') return this.libPicked()?.dataUrl ?? null;
    const at = this.thumbFrameAt();
    if (mode !== 'frame' || at === null) return null;
    return this.frames().find((f) => f.at === at)?.url ?? this.frameUrls.get(at) ?? null;
  });
  /** What the publish request carries; null leaves YouTube to pick. */
  readonly thumbnailChoice = computed<YouTubeThumbnailChoice | null>(() => {
    const mode = this.thumbMode();
    if (mode === 'frame' && this.thumbFrameAt() !== null) return { frameAtSeconds: this.thumbFrameAt() };
    if (mode === 'upload' && this.thumbImage()) return { imageBase64: this.thumbImage() };
    if (mode === 'library' && this.libPicked()) return { imageBase64: this.libPicked()!.dataUrl };
    return null;
  });

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly status = signal<YouTubePublishStatus | null>(null);
  readonly draft = signal<YouTubeDraft | null>(null);
  readonly upload = signal<YouTubeUpload | null>(null);
  readonly serverErrors = signal<YouTubeCheck[]>([]);
  /** The project's brand channel names a connected YouTube channel - preselected. */
  readonly brandLinked = signal(false);
  /** The brand channel names a YouTube channel this user hasn't connected. */
  readonly brandMissing = signal(false);

  readonly channelId = signal('');
  readonly title = signal('');
  readonly description = signal('');
  readonly tagsText = signal('');
  readonly categoryId = signal('1');
  readonly privacy = signal<YouTubePrivacy>('public');
  /** Private now, public at {@link publishAtLocal}: sent as privacy "private" plus publishAt. */
  readonly scheduled = signal(false);
  /** The datetime-local value, in the viewer's time zone. Never restored from an earlier publish. */
  readonly publishAtLocal = signal('');
  readonly visibility = computed<Visibility>(() => (this.scheduled() ? 'scheduled' : this.privacy()));
  readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time';
  readonly madeForKids = signal<boolean | null>(false);
  readonly notify = signal(true);
  readonly firstComment = signal('');
  readonly maxCommentLength = 10000;

  /** Channel default tags left out of this one video. */
  readonly excludedChannelTags = signal<ReadonlySet<string>>(new Set());
  /** Showing the final summary; the upload only starts from there. */
  readonly reviewing = signal(false);
  readonly suggesting = signal(false);
  readonly suggestedOnce = signal(false);
  readonly suggestNote = signal<string | null>(null);
  readonly language = signal<'en' | 'hi'>('hi');
  readonly tone = signal('auto');
  readonly tones = signal<string[]>(['auto']);
  /** '' is the provider chain; otherwise one engine, pinned for this request. */
  readonly engine = signal('');
  readonly engines = signal<YouTubeSuggestEngine[]>([]);
  readonly brief = signal('');
  /** Every title the last suggestion offered, the chosen one included, so it can be switched back. */
  readonly titleOptions = signal<string[]>([]);
  /** Titles from earlier videos of the same kind, kept from their own suggestions. */
  readonly savedTitles = signal<string[]>([]);
  /** Every description the last suggestion offered: the main one first, then short and detailed. */
  readonly descriptionOptions = signal<string[]>([]);
  /** Extra tags the last suggestion offered, to add with a click. */
  readonly tagIdeas = signal<string[]>([]);
  readonly pinnedCommentIdea = signal<string | null>(null);
  readonly engagementCommentIdea = signal<string | null>(null);
  /** Ideas not already among the tags. */
  readonly tagIdeasLeft = computed(() => {
    const have = new Set(this.tags().map((t) => t.toLowerCase()));
    return this.tagIdeas().filter((t) => !have.has(t.toLowerCase()));
  });

  private static readonly ToneLabels: Record<string, string> = {
    auto: '🎯 Any tone', 'devotional-omkr': '🕉️ Brand Devotional (Studio Rules)',
    funny: '😂 Funny', devotional: '🙏 Devotional', emotional: '🥹 Emotional',
    dramatic: '🎭 Dramatic', informative: '📘 Informative', energetic: '⚡ Energetic', kids: '🧸 For kids',
    motivational: '💪 Motivational', 'clickbait-free': '✅ Honest / no clickbait',
  };

  toneLabel(id: string): string {
    return YouTubePublishDialogComponent.ToneLabels[id] ?? id;
  }

  readonly selectedChannel = computed(() =>
    this.status()?.channels.find((c) => c.channelId === this.channelId()) ?? null);
  /** The video's own tags first, then the channel's defaults that weren't left out. */
  readonly tags = computed(() => {
    const channel = (this.draft()?.channelTags ?? []).filter((t) => !this.excludedChannelTags().has(t));
    return parseYouTubeTags([this.tagsText(), ...channel].join(','));
  });
  readonly categoryName = computed(() =>
    this.status()?.categories.find((c) => c.id === this.categoryId())?.name ?? this.categoryId());
  readonly privacyLabel = computed(() => {
    const at = this.scheduleDate();
    if (this.scheduled()) return at ? `Scheduled - goes public ${formatWhen(at)} (${this.timeZone})` : 'Scheduled';
    return ({ public: 'Public', unlisted: 'Unlisted', private: 'Private (draft)' })[this.privacy()];
  });

  // --- scheduled upload ---

  readonly scheduleDate = computed(() => (this.scheduled() ? fromLocalInput(this.publishAtLocal()) : null));
  /** Bounds for the picker; the real check is {@link scheduleProblem}, and the server checks again. */
  readonly scheduleMin = computed(() => (this.scheduled() ? toLocalInput(new Date(Date.now() + MIN_SCHEDULE_LEAD_MS)) : ''));
  readonly scheduleMax = computed(() => (this.scheduled() ? toLocalInput(new Date(Date.now() + MAX_SCHEDULE_AHEAD_MS)) : ''));
  readonly scheduleProblem = computed(() => (this.scheduled() ? this.checkSchedule(this.scheduleDate(), Date.now()) : null));

  // --- calendar post ---

  private readonly planTopics = signal<ContentTopic[]>([]);
  private readonly planItems = signal<ContentPlanItem[]>([]);
  readonly planItemId = signal<string | null>(null);
  private readonly topicsById = computed(() => new Map(this.planTopics().map((t) => [t.id, t] as const)));
  /** Upcoming posts still waiting for a video, on the chosen channel or on no channel yet. */
  readonly planOptions = computed(() => {
    const channel = this.channelId();
    const topics = this.topicsById();
    const now = Date.now();
    return this.planItems()
      .filter((p) => OPEN_PLAN_STATUSES.includes(p.status) && !p.videoId && Date.parse(p.publishAt) > now)
      .filter((p) => {
        const postChannel = p.channelId ?? topics.get(p.topicId)?.channelId ?? null;
        return !postChannel || postChannel === channel;
      })
      .sort((a, b) => Date.parse(a.publishAt) - Date.parse(b.publishAt));
  });
  /** Null once the post no longer fits (another channel picked), so it is never sent by mistake. */
  readonly selectedPlan = computed(() => this.planOptions().find((p) => p.id === this.planItemId()) ?? null);
  /** The post the finished upload was linked to, for the success message. */
  readonly linkedPlan = computed(() => {
    const id = this.upload()?.linkedPlanItemId;
    return id ? this.planItems().find((p) => p.id === id) ?? null : null;
  });
  readonly tagsLength = computed(() => youTubeTagsLength(this.tags()));
  /** Not removed from YouTube; one entry per video even if it was recorded twice. */
  readonly videosAvailable = computed(() => {
    const seen = new Set<string>();
    return this.videos().filter((v) => v.health !== 'Removed' && !seen.has(v.videoId) && seen.add(v.videoId));
  });
  readonly relatedSelected = computed(() => {
    const byId = new Map(this.videosAvailable().map((v) => [v.videoId, v] as const));
    return this.relatedIds().map((id) => byId.get(id)).filter((v): v is YouTubePublication => v !== undefined);
  });
  readonly relatedOptions = computed(() => {
    const chosen = new Set(this.relatedIds());
    // Every word must appear somewhere, so "shiv bhajan" finds "Shiv Shiv Shankara … Bhajan".
    const words = this.relatedQuery().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const channel = this.relatedSameChannel() ? this.channelId() : null;
    return this.videosAvailable().filter((v) => {
      if (chosen.has(v.videoId) || (channel && v.channelId !== channel)) return false;
      const hay = `${v.title} ${v.channelTitle}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  });
  readonly relatedTitles = computed(() => this.relatedSelected().map((v) => v.title).join(', '));
  /** Exactly what YouTube receives: the typed description plus the related-videos block. */
  readonly finalDescription = computed(() => {
    const body = this.description().trim();
    const block = relatedVideosBlock(this.relatedSelected());
    return !block ? body : body ? `${body}\n\n${block}` : block;
  });
  readonly descriptionBytes = computed(() => new TextEncoder().encode(this.finalDescription()).length);
  readonly uploading = computed(() => {
    const u = this.upload();
    return u !== null && !isUploadFinished(u);
  });
  readonly warnings = computed(() => this.draft()?.warnings ?? []);

  /** The same limits the server enforces, checked as the user types. */
  readonly problems = computed<YouTubeCheck[]>(() => {
    const st = this.status();
    if (!st) return [];
    const list: YouTubeCheck[] = [...(this.draft()?.errors ?? [])];
    const title = this.title().trim();
    if (!title) list.push({ field: 'title', code: 'title-missing', message: 'A title is required.' });
    if (title.length > st.limits.maxTitleLength) list.push({ field: 'title', code: 'title-too-long', message: `Title is over ${st.limits.maxTitleLength} characters.` });
    if (/[<>]/.test(title)) list.push({ field: 'title', code: 'title-invalid-character', message: "YouTube doesn't allow < or > in a title." });
    if (this.descriptionBytes() > st.limits.maxDescriptionBytes) list.push({ field: 'description', code: 'description-too-long', message: `Description is over ${st.limits.maxDescriptionBytes} bytes.` });
    if (/[<>]/.test(this.description())) list.push({ field: 'description', code: 'description-invalid-character', message: "YouTube doesn't allow < or > in a description." });
    if (this.tagsLength() > st.limits.maxTagsLength) list.push({ field: 'tags', code: 'tags-too-long', message: `Tags total more than ${st.limits.maxTagsLength} characters.` });
    if (this.tags().some((t) => /[<>"]/.test(t))) list.push({ field: 'tags', code: 'tag-invalid-character', message: "Tags can't contain <, > or quotes." });
    if (!this.channelId()) list.push({ field: 'channelId', code: 'channel-missing', message: 'Connect a channel to publish to.' });
    if (this.selectedChannel()?.needsReconnect) list.push({ field: 'channelId', code: 'youtube-reconnect', message: 'This channel needs to be connected again.' });
    if (this.madeForKids() === null) list.push({ field: 'madeForKids', code: 'audience-missing', message: 'Choose an audience.' });
    const comment = this.firstComment().trim();
    if (comment.length > this.maxCommentLength) list.push({ field: 'firstComment', code: 'comment-too-long', message: `The first comment is over ${this.maxCommentLength} characters.` });
    if (comment && this.selectedChannel() && !this.selectedChannel()!.canComment) list.push({ field: 'firstComment', code: 'youtube-comment-scope', message: 'Reconnect the channel to post the first comment, or leave it empty.' });
    if (this.route() === 'phone') {
      const drive = this.drive();
      if (!drive?.connected) list.push({ field: 'drive', code: 'drive-not-connected', message: 'Connect Google Drive to send the video to your phone.' });
      else if (drive.needsReconnect) list.push({ field: 'drive', code: 'drive-reconnect', message: 'Google Drive needs to be connected again.' });
      if (!isValidDriveFolderName(this.folderName().trim())) list.push({ field: 'folderName', code: 'drive-folder-invalid', message: 'Use a Drive folder name of letters, digits, spaces and - _ . ( ) &.' });
      // Putting the details on the phone upload needs the same permission as comments.
      if (this.selectedChannel() && !this.selectedChannel()!.canComment) list.push({ field: 'channelId', code: 'youtube-edit-scope', message: 'Reconnect the channel so AnimStudio can fill in the phone upload\'s details.' });
    }
    if (this.scheduled()) {
      if (this.route() === 'phone') list.push({ field: 'publishAt', code: 'schedule-not-on-phone', message: 'Scheduling is not available for a phone upload. Pick another visibility.' });
      else if (this.scheduleProblem()) list.push({ field: 'publishAt', code: 'schedule-invalid', message: this.scheduleProblem()! });
    }
    for (const e of this.serverErrors()) if (!list.some((x) => x.code === e.code)) list.push(e);
    return list;
  });

  readonly canPublish = computed(() => !this.busy() && !this.suggesting() && !this.uploading() && !this.sendingToDrive()
    && this.problems().length === 0);

  // --- publishing board ---

  private readonly queueApi = inject(PublishQueueService);
  /** Choosing when it goes out; the details above are what goes on the board. */
  readonly queueing = signal(false);
  /** What was put on the board, once it is there. */
  readonly queued = signal<PublishQueueItem | null>(null);
  readonly queueAtLocal = signal('');
  readonly queueMode = signal<PublishQueueMode>('ReleaseOnYouTube');
  readonly queueHold = signal(false);
  readonly queueSlots = signal<PublishSlot[]>([]);
  /** A render uploaded from here can be queued; a song's visualizer is swept too soon, a phone upload is the user's own. */
  readonly canQueueHere = computed(() => !this.isRelease() && this.route() === 'direct' && !this.uploading());
  /** The board keeps its own time, so YouTube's own schedule doesn't have to be valid for it. */
  readonly canQueue = computed(() => !this.busy() && !this.suggesting() && !this.uploading()
    && this.problems().every((p) => p.field === 'publishAt'));

  readonly categoryIdeas = signal<CategorySuggestion[]>([]);
  readonly suggestingCategory = signal(false);

  localInput(iso: string): string {
    return toLocalInput(new Date(iso));
  }

  /** Opens the time picker, starting from the calendar post's time, the schedule picked above, or the best free slot. */
  startQueue(): void {
    if (!this.canQueue()) return;
    this.error.set(null);
    this.queueing.set(true);
    const preset = this.selectedPlan()?.publishAt ?? this.scheduleDate()?.toISOString() ?? null;
    if (preset && Date.parse(preset) > Date.now()) this.queueAtLocal.set(toLocalInput(new Date(preset)));
    this.queueSlots.set([]);
    this.queueApi.slots(this.channelId() || null, !!this.draft()?.video?.isVertical && (this.draft()?.video?.durationSeconds ?? 0) <= 180, 6).subscribe({
      next: (slots) => {
        this.queueSlots.set(slots);
        if (!this.queueAtLocal() && slots[0]) this.queueAtLocal.set(toLocalInput(new Date(slots[0].at)));
      },
      error: () => this.queueSlots.set([]),
    });
  }

  addToQueue(): void {
    if (!this.canQueue()) return;
    const at = this.queueHold() ? null : fromLocalInput(this.queueAtLocal());
    if (!this.queueHold() && !at) {
      this.error.set('Pick when it should go out, or tick Hold.');
      return;
    }
    if (at && at.getTime() < Date.now() - 5 * 60_000) {
      this.error.set('That time has passed. Pick a time from now on.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.serverErrors.set([]);
    this.savePrefs();
    this.queueApi.add(this.jobId(), {
      channelId: this.channelId(),
      metadata: {
        title: this.title().trim(),
        description: this.description().trim(),
        tags: this.tags(),
        categoryId: this.categoryId(),
        privacy: this.privacy(),
        madeForKids: this.madeForKids(),
        notifySubscribers: this.notify(),
        publishAt: null,
      },
      relatedVideoIds: this.relatedSelected().map((v) => v.videoId),
      firstComment: this.firstComment().trim() || null,
      thumbnail: this.thumbnailChoice(),
      planItemId: this.selectedPlan()?.id ?? null,
      scheduledAt: at ? at.toISOString() : null,
      mode: this.privacy() === 'public' ? this.queueMode() : 'UploadAtTime',
      hold: this.queueHold(),
    }).subscribe({
      next: (item) => {
        this.queued.set(item);
        this.busy.set(false);
      },
      error: (e: Error & { code?: string }) => {
        this.error.set(e.message);
        if (e.code === 'youtube-reconnect') this.markNeedsReconnect();
        this.busy.set(false);
      },
    });
  }

  /** Categories the title, tags and description point at; one click applies a suggestion. */
  suggestCategory(): void {
    this.suggestingCategory.set(true);
    this.queueApi.suggestCategory({
      jobId: this.isRelease() ? null : this.jobId(),
      title: this.title(),
      description: this.description(),
      tags: this.tags(),
    }).subscribe({
      next: (ideas) => {
        this.categoryIdeas.set(ideas);
        this.suggestingCategory.set(false);
      },
      error: () => {
        this.categoryIdeas.set([]);
        this.suggestingCategory.set(false);
      },
    });
  }

  // --- send to phone ---

  /** Upload from here, or send to Drive for the YouTube app, where a Shorts sound is licensed. */
  readonly route = signal<YouTubeUploadRoute>('direct');
  readonly drive = signal<GoogleDriveStatus | null>(null);
  /** The Drive folder for this send; starts as the Drive's default. */
  readonly folderName = signal('');
  readonly topicId = signal<string | null>(null);
  readonly muteAudio = signal(false);
  readonly handoff = signal<PhoneHandoff | null>(null);
  /** The channel's new uploads from the last "Check now"; null until one has run. */
  readonly candidates = signal<PhoneUploadCandidate[] | null>(null);
  readonly checking = signal(false);
  readonly sendingToDrive = computed(() => this.handoff()?.state === 'Sending');
  /** Folders AnimStudio made on the Drive the chosen channel uses, for the folder picker. */
  readonly driveFolders = signal<string[]>([]);
  /** A plain "save a copy to Drive" of this render, apart from any phone send. */
  readonly driveCopy = signal<PhoneHandoff | null>(null);
  readonly savingCopy = computed(() => this.driveCopy()?.state === 'Sending');
  readonly folderNameValid = computed(() => isValidDriveFolderName(this.folderName().trim()));
  private copyPoll: ReturnType<typeof setTimeout> | null = null;

  /**
   * The Drive follows the channel picked: a channel can have a Drive of its own, and on the
   * personal Drive each channel has its own folder.
   */
  private readonly driveFollowsChannel = effect(() => {
    const channelId = this.channelId();
    if (this.loading() || this.isRelease()) return;
    untracked(() => this.refreshDrive(channelId || null));
  });
  readonly someLikely = computed(() => (this.candidates() ?? []).some((c) => c.likely));
  private handoffPoll: ReturnType<typeof setTimeout> | null = null;

  private pollHandle: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopPolling();
      this.stopHandoffPoll();
      if (this.copyPoll !== null) clearTimeout(this.copyPoll);
      for (const url of this.frameUrls.values()) URL.revokeObjectURL(url);
    });
    // Other projects are searched on the server; a newer query cancels the one in flight.
    this.libSearch$.pipe(
      debounceTime(LIB_SEARCH_DEBOUNCE_MS),
      distinctUntilChanged(),
      tap(() => this.libLoading.set(true)),
      switchMap((q) => {
        const projectId = this.libProjectId();
        if (!projectId) return of([] as LibItem[]);
        return this.assets.searchReusableAssets(projectId, { q: q || undefined, scope: 'all', kind: 'image', sort: q ? 'relevance' : 'newest', limit: LIB_SEARCH_LIMIT }).pipe(
          map((r) => r.items.map((h) => ({ id: h.asset.id, name: h.asset.name, from: h.projectName, width: h.asset.width, height: h.asset.height }))),
          catchError(() => {
            this.thumbError.set("Your other projects couldn't be searched just now. Try again.");
            return of([] as LibItem[]);
          }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((items) => {
      this.otherImages.set(items);
      this.libLoading.set(false);
    });
  }

  ngOnInit(): void {
    // Optional: without the calendar the dialog simply offers no post to link.
    const from = new Date();
    const to = new Date(from.getTime() + PLAN_LOOKAHEAD_DAYS * 24 * 60 * 60 * 1000);
    forkJoin({ topics: this.calendar.listTopics(), items: this.calendar.listItems(from, to) })
      .pipe(catchError(() => of(null)))
      .subscribe((r) => {
        if (!r) return;
        this.planTopics.set(r.topics);
        this.planItems.set(r.items);
      });
    // Optional: without it the pickers just offer Auto and "any tone".
    this.api.suggestOptions().pipe(catchError(() => of(null))).subscribe((o) => {
      if (!o) return;
      this.engines.set(o.engines);
      if (o.tones.length) this.tones.set(o.tones);
    });
    forkJoin({
      status: this.api.status(),
      draft: this.api.draft(this.jobId(), this.source()),
      uploads: this.api.uploads(this.jobId()),
      // The picker is optional: a failure here leaves it empty rather than blocking publishing.
      videos: this.api.videos().pipe(catchError(() => of([] as YouTubePublication[]))),
      // Send to phone is optional too: without these the dialog still uploads directly.
      drive: this.isRelease() ? of(null) : this.api.driveStatus().pipe(catchError(() => of(null))),
      handoffs: this.isRelease() ? of([] as PhoneHandoff[]) : this.api.handoffs(this.jobId()).pipe(catchError(() => of([] as PhoneHandoff[]))),
    }).subscribe({
      next: ({ status, draft, uploads, videos, drive, handoffs }) => {
        const prefs = this.readPrefs();
        this.drive.set(drive ?? { connected: false, accountName: null, accountEmail: null, folderName: 'AnimStudio Shorts', connectedAt: null, needsReconnect: false });
        this.folderName.set(this.drive()!.folderName);
        this.muteAudio.set(prefs.muteAudio ?? false);
        if (!this.isRelease() && prefs.route === 'phone') this.route.set('phone');
        // Reattach to a send of this render that is still copying or waiting for the phone upload.
        const pending = handoffs.find((h) => !h.saveOnly && (isHandoffActive(h) || h.state === 'Expired'));
        const copy = handoffs.find((h) => h.saveOnly && h.state === 'Sending');
        if (copy) {
          this.driveCopy.set(copy);
          this.pollCopy(copy.id);
        }
        if (pending) {
          this.route.set('phone');
          this.handoff.set(pending);
          this.pollHandoff(pending.id);
        }
        this.status.set(status);
        this.videos.set(videos);
        this.draft.set(draft);
        this.title.set(draft.title);
        this.description.set(draft.description);
        this.tagsText.set(draft.tags.join(', '));
        this.notify.set(draft.notifySubscribers);
        this.firstComment.set(draft.firstComment ?? '');
        const given = this.prefill();
        if (given?.title?.trim()) this.title.set(given.title.trim());
        if (given?.description?.trim()) this.description.set(given.description.trim());
        if (given?.tags?.length) this.tagsText.set(given.tags.join(', '));
        if (given?.firstComment?.trim()) this.firstComment.set(given.firstComment.trim());
        if (given?.thumbnail) void this.usePrefillThumbnail(given.thumbnail);

        // A brand channel with a publishing setup decides; otherwise this browser's last choices.
        const brand = draft.channelId ? status.channels.find((c) => c.channelId === draft.channelId) : undefined;
        this.brandLinked.set(Boolean(brand));
        this.brandMissing.set(Boolean(draft.channelId) && !brand);
        if (brand) {
          this.categoryId.set(draft.categoryId);
          this.privacy.set(draft.privacy);
          this.madeForKids.set(draft.madeForKids);
          this.channelId.set(brand.channelId);
        } else {
          this.categoryId.set(status.categories.some((c) => c.id === prefs.categoryId) ? prefs.categoryId! : draft.categoryId);
          this.privacy.set(prefs.privacy ?? draft.privacy);
          // The choice comes back, the time does not: an old time would be in the past or wrong.
          if (prefs.scheduled && this.route() !== 'phone') this.setVisibility('scheduled');
          this.madeForKids.set(prefs.madeForKids ?? draft.madeForKids);
          const remembered = status.channels.find((c) => c.channelId === prefs.channelId);
          this.channelId.set(remembered?.channelId ?? status.channels[0]?.channelId ?? '');
        }
        // A song or a music project goes to YouTube Music, whatever was last picked for a video.
        if (this.isRelease() || draft.isMusic) this.setDestination('music');
        if (this.asDraft()) {
          this.scheduled.set(false);
          this.privacy.set('private');
          this.notify.set(false);
        }

        // Reattach to an upload of this render that is still going (or just finished).
        const latest = uploads[0];
        if (latest) {
          this.upload.set(latest);
          if (!isUploadFinished(latest)) this.poll(latest.uploadId);
        }
        this.loading.set(false);
        if (!this.isMusic()) this.suggestCategory();
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.loading.set(false);
      },
    });
  }

  /**
   * Music sends the upload in the Music category, which is all that lists it on YouTube Music;
   * switching back restores the category picked before. A song can't leave Music.
   */
  setDestination(destination: YouTubeDestination): void {
    if (this.uploading() || (this.isRelease() && destination !== 'music')) return;
    if (destination === 'music') {
      if (!this.isMusic()) this.categoryBeforeMusic = this.categoryId();
      this.categoryId.set(YOUTUBE_MUSIC_CATEGORY_ID);
    } else if (this.isMusic()) {
      this.categoryId.set(this.videoCategory() ?? '1');
    }
    this.destination.set(destination);
  }

  /** The non-Music category this upload would have as an ordinary video, if one is known. */
  private videoCategory(): string | undefined {
    const known = new Set(this.status()?.categories.map((c) => c.id));
    return [this.categoryBeforeMusic, this.readPrefs().categoryId, this.draft()?.categoryId]
      .find((id): id is string => !!id && id !== YOUTUBE_MUSIC_CATEGORY_ID && known.has(id));
  }

  connect(): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.startConnect(this.returnPath()).subscribe({
      next: (url) => {
        // Only ever leave the app for Google's own sign-in page.
        if (!url.startsWith('https://accounts.google.com/')) {
          this.error.set('The server returned an unexpected sign-in address.');
          this.busy.set(false);
          return;
        }
        window.location.assign(url);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  disconnect(channelId: string): void {
    const ch = this.status()?.channels.find((c) => c.channelId === channelId);
    if (!ch || !confirm(`Disconnect ${ch.channelTitle}? AnimStudio will no longer be able to upload to it.`)) return;

    this.busy.set(true);
    this.api.disconnect(channelId).subscribe({
      next: () => {
        this.status.update((s) => s && { ...s, channels: s.channels.filter((c) => c.channelId !== channelId) });
        this.channelId.set(this.status()?.channels[0]?.channelId ?? '');
        this.busy.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  suggest(): void {
    this.suggesting.set(true);
    this.suggestNote.set(null);
    this.error.set(null);
    this.api.suggest(this.jobId(), {
      language: this.language(),
      fresh: this.suggestedOnce(),
      tone: this.tone(),
      brief: this.brief().trim() || undefined,
      providerId: this.engine() || undefined,
    }).subscribe({
      next: (s) => {
        this.title.set(s.title);
        this.titleOptions.set(s.titleOptions?.length ? [s.title, ...s.titleOptions] : []);
        this.savedTitles.set(s.savedTitles ?? []);
        this.description.set(s.description);
        this.descriptionOptions.set(s.descriptionOptions?.length ? [s.description, ...s.descriptionOptions] : []);
        this.tagsText.set(s.tags.join(', '));
        this.tagIdeas.set(s.tagIdeas ?? []);
        this.pinnedCommentIdea.set(s.pinnedComment ?? null);
        this.engagementCommentIdea.set(s.engagementComment ?? null);
        if (!this.firstComment().trim() && s.pinnedComment) {
          this.firstComment.set(s.pinnedComment);
        }
        this.suggestedOnce.set(true);
        // New words, maybe a new category.
        if (!this.isMusic()) this.suggestCategory();
        if (s.savedAtUtc) {
          const when = new Date(s.savedAtUtc).toLocaleDateString();
          const which = (s.savedSimilarity ?? 1) >= 1 ? 'this video' : 'a very similar video';
          this.suggestNote.set(`Reused the details saved on ${when} for ${which} - no AI call. Press Suggest again for fresh ones.`);
        } else {
          const by = this.engines().find((e) => e.id === s.providerId)?.name ?? s.providerId;
          this.suggestNote.set(`Filled in by ${by}. Read it through and edit before publishing.`);
        }
        this.suggesting.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.suggesting.set(false);
      },
    });
  }

  addRelated(videoId: string): void {
    if (!videoId || this.relatedIds().includes(videoId) || this.relatedIds().length >= this.maxRelated) return;
    if (!this.videosAvailable().some((v) => v.videoId === videoId)) return;
    this.relatedIds.update((ids) => [...ids, videoId]);
  }

  removeRelated(videoId: string): void {
    this.relatedIds.update((ids) => ids.filter((id) => id !== videoId));
  }

  /** The description lists related videos in this order, so it can be changed. */
  moveRelated(videoId: string, by: -1 | 1): void {
    this.relatedIds.update((ids) => {
      const at = ids.indexOf(videoId);
      const to = at + by;
      if (at < 0 || to < 0 || to >= ids.length) return ids;
      const next = [...ids];
      [next[at], next[to]] = [next[to], next[at]];
      return next;
    });
  }

  /** YouTube's own still for a video; the stored one when the status check saved it. */
  videoThumb(v: YouTubePublication): string {
    return v.thumbnailUrl || `https://i.ytimg.com/vi/${encodeURIComponent(v.videoId)}/mqdefault.jpg`;
  }

  /** "3 days ago", for telling apart videos with similar titles. */
  ago(iso: string): string {
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return '';
    const days = Math.floor((Date.now() - t) / 86_400_000);
    if (days < 1) return 'today';
    if (days < 2) return 'yesterday';
    if (days < 30) return `${days} days ago`;
    if (days < 365) return `${Math.floor(days / 30)} mo ago`;
    return `${Math.floor(days / 365)} yr ago`;
  }

  // --- thumbnail ---

  setThumbMode(mode: ThumbMode): void {
    if (this.uploading()) return;
    this.thumbMode.set(mode);
    this.thumbError.set(null);
    if (mode === 'frame' && this.frames().length === 0) this.loadFrames(false);
    if (mode === 'library') this.setLibScope(this.libScope());
  }

  setLibScope(scope: LibScope): void {
    this.libScope.set(scope);
    const projectId = this.libProjectId();
    if (!projectId) return;
    if (scope === 'other') {
      this.libSearch$.next(this.libQuery().trim());
    } else if (this.store?.project()?.id !== projectId && this.ownImages() === null) {
      this.libLoading.set(true);
      this.assets.listAssets(projectId).subscribe({
        next: (list) => {
          this.ownImages.set(list.filter((a) => a.kind === 'Image').map((a) => ({ id: a.id, name: a.name, width: a.width, height: a.height })));
          this.libLoading.set(false);
        },
        error: () => {
          this.ownImages.set([]);
          this.libLoading.set(false);
          this.thumbError.set("This project's pictures couldn't be loaded. Try again.");
        },
      });
    }
  }

  setLibQuery(value: string | null): void {
    const q = (value ?? '').slice(0, 80);
    this.libQuery.set(q);
    if (this.libScope() === 'other') this.libSearch$.next(q.trim());
  }

  libThumb(assetId: string): string {
    return this.assets.assetThumbnailUrl(assetId);
  }

  /** Fetches the picture's full bytes; nothing is copied into this project. */
  pickLibrary(item: LibItem): void {
    if (this.uploading() || this.libPicking()) return;
    this.thumbError.set(null);
    this.libPicking.set(item.id);
    this.assets.assetContent(item.id).subscribe({
      next: async (blob) => {
        try {
          const dataUrl = await this.libraryDataUrl(blob);
          if (this.libPicking() === item.id) this.libPicked.set({ ...item, dataUrl });
        } catch {
          this.thumbError.set("That picture couldn't be used as a thumbnail. Pick another.");
        } finally {
          if (this.libPicking() === item.id) this.libPicking.set(null);
        }
      },
      error: () => {
        this.thumbError.set("That picture couldn't be loaded. Pick another.");
        this.libPicking.set(null);
      },
    });
  }

  /**
   * A JPG or PNG within YouTube's limit goes as-is; anything else (WebP, GIF, a huge photo)
   * is redrawn as a JPG no bigger than {@link LIB_MAX_EDGE}. The server re-checks either way.
   */
  private async libraryDataUrl(blob: Blob): Promise<string> {
    if (/^image\/(jpeg|png)$/.test(blob.type) && blob.size <= MAX_THUMBNAIL_UPLOAD_BYTES) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('unreadable')));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }
    const bitmap = await createImageBitmap(blob);
    try {
      const scale = Math.min(1, LIB_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.9);
    } finally {
      bitmap.close();
    }
  }

  /** A row of frames spread over the video; `another` moves them to other moments. */
  loadFrames(another: boolean): void {
    const length = this.draft()?.video.durationSeconds ?? 0;
    if (length <= 0) {
      this.thumbError.set("The video's length isn't known, so frames can't be offered. Pause the video and use that frame.");
      return;
    }
    if (another) this.frameRound++;
    const shift = (this.frameRound * 0.07) % 0.14;
    const spots = FRAME_SPOTS.map((p) => Math.round(Math.min(length - 0.1, Math.max(0, (p + shift) * length)) * 10) / 10);
    const unique = [...new Set(spots)];
    this.frames.set(unique.map((at) => ({ at, url: this.frameUrls.get(at) ?? null, failed: false })));
    for (const at of unique) if (!this.frameUrls.has(at)) this.fetchFrame(at);
  }

  pickFrame(at: number): void {
    this.thumbFrameAt.set(at);
    this.thumbError.set(null);
  }

  /** The exact frame the player is paused on. */
  useCurrentFrame(): void {
    const video = this.player()?.nativeElement;
    if (!video) return;
    video.pause();
    const at = Math.round(video.currentTime * 10) / 10;
    if (!this.frames().some((f) => f.at === at)) {
      this.frames.update((list) => [{ at, url: this.frameUrls.get(at) ?? null, failed: false }, ...list].slice(0, 6));
    }
    this.thumbFrameAt.set(at);
    if (!this.frameUrls.has(at)) this.fetchFrame(at);
  }

  private fetchFrame(at: number): void {
    this.grabbing.set(++this.framesPending > 0);
    this.api.frame(this.jobId(), at, this.source()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        this.frameUrls.set(at, url);
        this.frames.update((list) => list.map((f) => (f.at === at ? { ...f, url } : f)));
        this.grabbing.set(--this.framesPending > 0);
      },
      error: () => {
        this.frames.update((list) => list.map((f) => (f.at === at ? { ...f, failed: true } : f)));
        if (this.thumbFrameAt() === at) this.thumbError.set("That frame couldn't be taken from the video. Pick another.");
        this.grabbing.set(--this.framesPending > 0);
      },
    });
  }

  /** The picture the opener made for this video, made fit for YouTube and chosen - unless the person already chose one. */
  private async usePrefillThumbnail(picture: Blob): Promise<void> {
    try {
      const dataUrl = await this.libraryDataUrl(picture);
      if (this.thumbMode() === 'auto' && !this.thumbImage()) {
        this.thumbImage.set(dataUrl);
        this.thumbMode.set('upload');
      }
    } catch {
      // Only a head start: the person can still pick a thumbnail themselves.
    }
  }

  onThumbFile(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (file) this.readThumb(file);
  }

  onThumbDragOver(event: DragEvent): void {
    if (this.uploading() || !Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
    event.preventDefault();
    this.thumbDragOver.set(true);
  }

  onThumbDrop(event: DragEvent): void {
    event.preventDefault();
    this.thumbDragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && !this.uploading()) this.readThumb(file);
  }

  /** The server checks the bytes and re-encodes anyway; this only catches the obvious early. */
  private readThumb(file: File): void {
    this.thumbError.set(null);
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      this.thumbError.set('A thumbnail must be a JPG or PNG picture.');
      return;
    }
    if (file.size > MAX_THUMBNAIL_UPLOAD_BYTES) {
      this.thumbError.set(`That picture is over ${MAX_THUMBNAIL_UPLOAD_BYTES / 1048576} MB. Use a smaller one.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.thumbImage.set(typeof reader.result === 'string' ? reader.result : null);
      this.thumbMode.set('upload');
    };
    reader.onerror = () => this.thumbError.set("That picture couldn't be read. Choose another.");
    reader.readAsDataURL(file);
  }

  /** The main suggestion, then the short and detailed versions the prompt asks for. */
  descriptionLabel(index: number): string {
    return ['✨ Suggested', '⚡ Short', '📖 Detailed'][index] ?? `Version ${index + 1}`;
  }

  /** The start of a version, for its tab's tooltip. */
  preview(text: string): string {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length > 160 ? `${flat.slice(0, 160)}…` : flat;
  }

  addTag(tag: string): void {
    const current = this.tagsText().trim().replace(/,\s*$/, '');
    this.tagsText.set(current ? `${current}, ${tag}` : tag);
  }

  /** Adds ideas in order while the tags stay within YouTube's length limit. */
  addAllTagIdeas(): void {
    const limit = this.status()?.limits.maxTagsLength ?? 500;
    for (const tag of this.tagIdeasLeft()) {
      const before = this.tagsText();
      this.addTag(tag);
      if (this.tagsLength() > limit) {
        this.tagsText.set(before);
        break;
      }
    }
  }

  toggleChannelTag(tag: string): void {
    this.excludedChannelTags.update((set) => {
      const next = new Set(set);
      if (!next.delete(tag)) next.add(tag);
      return next;
    });
  }

  /** The last look before anything is sent. */
  review(): void {
    if (!this.canPublish()) return;
    this.error.set(null);
    this.reviewing.set(true);
  }

  publish(): void {
    if (!this.canPublish()) return;
    this.busy.set(true);
    this.error.set(null);
    this.serverErrors.set([]);
    this.savePrefs();
    if (this.route() === 'phone') {
      this.sendToPhone();
      return;
    }

    // Checked again now: the time may have slipped under the 10-minute lead while reviewing.
    const publishAt = this.scheduled() ? this.scheduleDate() : null;
    const late = this.scheduled() ? this.checkSchedule(publishAt, Date.now()) : null;
    if (late) {
      this.error.set(late);
      this.busy.set(false);
      return;
    }

    this.api.publish(this.jobId(), this.channelId(), {
      title: this.title().trim(),
      description: this.description().trim(),
      tags: this.tags(),
      categoryId: this.categoryId(),
      privacy: this.scheduled() ? 'private' : this.privacy(),
      madeForKids: this.madeForKids(),
      notifySubscribers: this.notify(),
      publishAt: publishAt ? publishAt.toISOString() : null,
      language: this.prefill()?.language ?? null,
    }, this.relatedSelected().map((v) => v.videoId), this.firstComment().trim(), this.source(), this.thumbnailChoice(),
    this.selectedPlan()?.id ?? null).subscribe({
      next: (upload) => {
        this.upload.set(upload);
        this.noteLinked(upload);
        // The dialog can be closed mid-upload; the activity panel keeps following it.
        this.activity.trackYouTubeUpload(upload);
        this.reviewing.set(false);
        this.busy.set(false);
        if (!isUploadFinished(upload)) this.poll(upload.uploadId);
        else if (upload.state === 'Completed') this.published.emit(upload);
      },
      error: (e: Error & { code?: string }) => {
        this.error.set(e.message);
        if (e.code === 'youtube-reconnect') this.markNeedsReconnect();
        this.busy.set(false);
      },
    });
  }

  // --- send to phone ---

  setRoute(route: YouTubeUploadRoute): void {
    if (this.uploading() || this.sendingToDrive() || this.isRelease()) return;
    this.route.set(route);
    // The phone upload can't carry a publish time; it stays private rather than going public.
    if (route === 'phone' && this.scheduled()) this.scheduled.set(false);
    this.error.set(null);
    this.serverErrors.set([]);
  }

  /** Connects the personal Drive, or (`forChannel`) one used only by the chosen channel. */
  connectDrive(forChannel = false): void {
    this.busy.set(true);
    this.error.set(null);
    // Coming back lands on the same page, which reopens this dialog; remember to show the phone route.
    this.route.set('phone');
    this.savePrefs();
    this.api.startDriveConnect(this.returnPath(), forChannel ? this.channelId() || null : null).subscribe({
      next: (url) => {
        // Only ever leave the app for Google's own sign-in page.
        if (!url.startsWith('https://accounts.google.com/')) {
          this.error.set('The server returned an unexpected sign-in address.');
          this.busy.set(false);
          return;
        }
        window.location.assign(url);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  disconnectDrive(): void {
    const dr = this.drive();
    const own = !!dr?.ownDrive;
    const message = own
      ? `Disconnect ${dr?.channelTitle}'s own Drive? It will use your Drive again. Videos already there stay.`
      : 'Disconnect your Google Drive? Channels without a Drive of their own lose it too. Videos already there stay.';
    if (!confirm(message)) return;
    this.busy.set(true);
    this.api.disconnectDrive(own ? this.channelId() || null : null).subscribe({
      next: () => {
        this.busy.set(false);
        this.refreshDrive(this.channelId() || null);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  /** Makes the folder typed here the Drive's default for later sends. */
  saveDefaultFolder(): void {
    const name = this.folderName().trim();
    if (!isValidDriveFolderName(name)) return;
    this.busy.set(true);
    this.api.setDriveFolder(name, this.channelId() || null).subscribe({
      next: (d) => {
        this.drive.set(d);
        this.busy.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  /** What the chosen channel's Drive is now, its folder as the starting choice, and its folders to pick from. */
  private refreshDrive(channelId: string | null): void {
    this.api.driveStatus(channelId).pipe(catchError(() => of(null))).subscribe((d) => {
      if (!d) return;
      this.drive.set(d);
      if (!this.sendingToDrive()) this.folderName.set(d.folderName);
      this.driveFolders.set([]);
      if (d.connected && !d.needsReconnect) {
        this.api.driveFolders(channelId).pipe(catchError(() => of([] as string[]))).subscribe((f) => this.driveFolders.set(f));
      }
    });
  }

  /** Copies this render to the folder above, on the chosen channel's Drive. Nothing goes to YouTube. */
  saveCopyToDrive(): void {
    if (this.savingCopy() || !this.folderNameValid()) return;
    this.error.set(null);
    this.api.saveToDrive(this.jobId(), { channelId: this.channelId() || null, folderName: this.folderName().trim(), topicId: this.topicId() }).subscribe({
      next: (c) => {
        this.driveCopy.set(c);
        this.pollCopy(c.id);
      },
      error: (e: Error & { code?: string }) => {
        this.error.set(e.message);
        if (e.code === 'drive-reconnect') this.drive.update((d) => d && { ...d, needsReconnect: true });
      },
    });
  }

  private pollCopy(id: string): void {
    if (this.copyPoll !== null) clearTimeout(this.copyPoll);
    this.copyPoll = null;
    if (this.driveCopy()?.state !== 'Sending') return;
    this.copyPoll = setTimeout(() => {
      this.api.handoff(id).subscribe({
        next: (c) => {
          this.driveCopy.set(c);
          this.pollCopy(id);
        },
        error: () => this.pollCopy(id),
      });
    }, 1500);
  }

  private sendToPhone(): void {
    this.candidates.set(null);
    this.api.sendToPhone(this.jobId(), {
      channelId: this.channelId(),
      metadata: {
        title: this.title().trim(),
        description: this.description().trim(),
        tags: this.tags(),
        categoryId: this.categoryId(),
        privacy: this.privacy(),
        madeForKids: this.madeForKids(),
        // The phone upload has already notified subscribers (or not); this can't change it.
        notifySubscribers: false,
      },
      relatedVideoIds: this.relatedSelected().map((v) => v.videoId),
      firstComment: this.firstComment().trim() || null,
      folderName: this.folderName().trim() || null,
      muteAudio: this.muteAudio(),
    }).subscribe({
      next: (h) => {
        this.handoff.set(h);
        this.reviewing.set(false);
        this.busy.set(false);
        this.pollHandoff(h.id);
      },
      error: (e: Error & { code?: string }) => {
        this.error.set(e.message);
        if (e.code === 'drive-reconnect') this.drive.update((d) => d && { ...d, needsReconnect: true });
        if (e.code === 'youtube-reconnect') this.markNeedsReconnect();
        this.busy.set(false);
      },
    });
  }

  /** Asks the channel now; applies the details if exactly one new video fits, else lists them to pick. */
  checkHandoff(): void {
    const h = this.handoff();
    if (!h || this.checking()) return;
    this.checking.set(true);
    this.busy.set(true);
    this.error.set(null);
    this.api.checkHandoff(h.id).subscribe({
      next: ({ handoff, candidates }) => {
        this.handoff.set(handoff);
        this.candidates.set(candidates);
        this.checking.set(false);
        this.busy.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.checking.set(false);
        this.busy.set(false);
      },
    });
  }

  applyHandoff(candidate: PhoneUploadCandidate): void {
    const h = this.handoff();
    if (!h || this.busy()) return;
    if (!candidate.likely && !confirm(`Put this video's details on "${candidate.title || candidate.videoId}"? Its title, description and settings will be replaced.`)) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.applyHandoff(h.id, candidate.videoId).subscribe({
      next: (applied) => {
        this.handoff.set(applied);
        this.candidates.set(null);
        this.busy.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.busy.set(false);
      },
    });
  }

  cancelHandoff(): void {
    const h = this.handoff();
    if (!h) return;
    this.api.cancelHandoff(h.id).subscribe({
      next: (updated) => this.handoff.set(updated),
      error: (e: Error) => this.error.set(e.message),
    });
  }

  /** "14:32", for when a check ran or a video went up today. */
  timeOf(iso: string): string {
    const t = new Date(iso);
    return Number.isFinite(t.getTime()) ? t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  }

  /** Quick while copying; while waiting, the server does the checking, so this only reads the saved state. */
  private pollHandoff(id: string): void {
    this.stopHandoffPoll();
    const h = this.handoff();
    if (!h || !isHandoffActive(h)) return;
    this.handoffPoll = setTimeout(() => {
      this.api.handoff(id).subscribe({
        next: (updated) => {
          this.handoff.set(updated);
          if (updated.state !== 'WaitingForPhone') this.candidates.set(null);
          this.pollHandoff(id);
        },
        // A blip while polling isn't the send failing; try again a little later.
        error: () => this.pollHandoff(id),
      });
    }, h.state === 'Sending' ? 1500 : 15000);
  }

  private stopHandoffPoll(): void {
    if (this.handoffPoll !== null) clearTimeout(this.handoffPoll);
    this.handoffPoll = null;
  }

  cancelUpload(): void {
    const u = this.upload();
    if (!u) return;
    this.api.cancel(u.uploadId).subscribe({ error: (e: Error) => this.error.set(e.message) });
  }

  fieldError(field: string): boolean {
    return this.problems().some((p) => p.field === field);
  }

  clock(seconds: number): string {
    const s = Math.round(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
  }

  private poll(uploadId: string): void {
    this.stopPolling();
    this.pollHandle = setTimeout(() => {
      this.api.upload(uploadId).subscribe({
        next: (u) => {
          this.upload.set(u);
          this.noteLinked(u);
          if (u.errorCode === 'youtube-reconnect') this.markNeedsReconnect();
          if (!isUploadFinished(u)) this.poll(uploadId);
          else if (u.state === 'Completed') this.published.emit(u);
        },
        // A blip while polling isn't the upload failing; try again a little later.
        error: () => this.poll(uploadId),
      });
    }, 1500);
  }

  private stopPolling(): void {
    if (this.pollHandle !== null) clearTimeout(this.pollHandle);
    this.pollHandle = null;
  }

  private markNeedsReconnect(): void {
    const id = this.channelId();
    this.status.update((s) => s && {
      ...s, channels: s.channels.map((c) => (c.channelId === id ? { ...c, needsReconnect: true } : c)),
    });
  }

  setVisibility(value: Visibility): void {
    if (value === 'scheduled') {
      if (this.route() === 'phone') return;
      this.privacy.set('private');
      this.scheduled.set(true);
      return;
    }
    this.scheduled.set(false);
    this.privacy.set(value);
  }

  /** Links the upload to a calendar post; the post's time becomes the schedule (still editable). */
  choosePlan(id: string): void {
    const post = this.planOptions().find((p) => p.id === id) ?? null;
    this.planItemId.set(post?.id ?? null);
    if (!post) return;
    this.setVisibility('scheduled');
    this.publishAtLocal.set(toLocalInput(new Date(post.publishAt)));
    if (!this.title().trim()) this.title.set(post.title);
  }

  planTopic(post: ContentPlanItem): ContentTopic | null {
    return this.topicsById().get(post.topicId) ?? null;
  }

  when(value: string | Date): string {
    const date = typeof value === 'string' ? new Date(value) : value;
    return Number.isNaN(date.getTime()) ? '' : formatWhen(date);
  }

  private checkSchedule(at: Date | null, now: number): string | null {
    if (!at) return 'Pick the date and time it goes public.';
    if (at.getTime() - now < MIN_SCHEDULE_LEAD_MS) return 'Pick a time at least 10 minutes from now.';
    if (at.getTime() - now > MAX_SCHEDULE_AHEAD_MS) return 'Pick a time at most a year ahead.';
    return null;
  }

  /** A post that now has its video drops out of the picker. */
  private noteLinked(upload: YouTubeUpload): void {
    const id = upload.linkedPlanItemId;
    if (!id || !upload.videoId) return;
    this.planItems.update((list) => list.map((p) => (p.id === id && !p.videoId ? { ...p, videoId: upload.videoId } : p)));
    if (this.planItemId() === id) this.planItemId.set(null);
  }

  private readPrefs(): PublishPrefs {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as PublishPrefs;
    } catch {
      return {};
    }
  }

  private savePrefs(): void {
    try {
      const prefs: PublishPrefs = {
        channelId: this.channelId(),
        // Music is decided per upload, so the next ordinary video keeps the category picked for videos.
        categoryId: this.isMusic() ? this.videoCategory() : this.categoryId(),
        privacy: this.privacy(),
        scheduled: this.scheduled(),
        madeForKids: this.madeForKids() ?? undefined,
        route: this.route(),
        muteAudio: this.muteAudio(),
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Storage blocked: the next publish just starts from the defaults.
    }
  }
}
