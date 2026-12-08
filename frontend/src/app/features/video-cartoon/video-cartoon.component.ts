import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, BrandChannel, RenderJob } from '../../core/models/api.models';
import { EffectClip } from '../../core/models/effects.models';
import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { EffectsService } from '../../core/services/effects.service';
import {
  StudioVaultService, VaultBackgroundDto, VaultBackgroundPreset, VaultCharacterDto,
} from '../../core/services/studio-vault.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiDialogComponent } from '../../shared/ui/dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { VisionEngine } from '../live-camera/vision-engine';
import { HIDDEN_PAUSE_MS, personThumb, readFaces, sampleGrey, seekTo } from './cartoon-analyze';
import { CastPick, castOrder, recast } from './cartoon-cast';
import { cutOutWhite, hasWhiteBackdrop } from './cartoon-cutout';
import { Cutaway, CutawayChoice, cutawayAt, findCutaways } from './cartoon-cutaway';
import { castByRole, personProfile, relativeHeights } from './cartoon-roles';
import { mergeCutaways, offSceneShots, sampleShots } from './cartoon-shots';
import { mouthUnreadable, oneSpeakerAtATime } from './cartoon-speaker';
import { cleanOutfit } from './cartoon-wardrobe';
import { CartoonBackground, CharacterArt, CutawayPicture, drawCartoonFrame } from './cartoon-draw';
import { titleFromFileName } from './cartoon-layout';
import { drawAnalysisFrame, secondsLeft, seenBoxes, timeLeftText } from './cartoon-live';
import { LAUGH_SEC, drawLaughEnding } from './cartoon-ending';
import { pageOf, suggestLaugh, suggestMeme, tidyName } from './cartoon-picks';
import { FULL_FRAME, Region, motionRegion, regionPixels } from './cartoon-region';
import { FramePixels, LOOK_WIDTH } from './cartoon-look';
import { CartoonDraft, clearDraft, loadDraft, loadDraftVideo, saveDraft, savedAgo, videoTag } from './cartoon-draft';
import { PuppetCut, cutCanvas, cutPuppet, layerPng, layoutOfCut, viewOfCut } from './cartoon-puppet-auto';
import { disposePuppet, loadPuppet } from './cartoon-puppet-load';
import { CharacterFigure, disposeFigure, rigCharacter } from './cartoon-rig';
import { SceneSuggestion, backgroundName, backgroundPrompt, blankedFrame, rankBackgrounds } from './cartoon-scene';
import { FaceFrame, FaceTrack, buildFaceTracks, busiestMoment, withTalking } from './cartoon-track';
import {
  Facing, PersonMatch, VideoBreakdown, VideoUnderstanding, mainSetting, matchTracks, readBreakdown, regroupTracks,
  speakingTime, stageDirection, talkingWithAi,
} from './cartoon-understand';
import { framesFromTracker, trackVideo, trackerReady } from './cartoon-tracker';
import { assignVoice, loudness, mouthFromLoudness } from './cartoon-voice';

interface MotionCopyExportResponse {
  renderJobId: string;
  projectId: string;
  automationPostId: string | null;
  width: number;
  height: number;
  durationSeconds: number;
}

const TRACKER_PREF_KEY = 'videoCartoon.useTracker';

/** Whether to use the people tracker: on unless the user turned it off on this browser. */
function readTrackerPref(): boolean {
  try {
    return localStorage.getItem(TRACKER_PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

type Phase = 'idle' | 'analysing' | 'ready' | 'rendering' | 'done';
/** The Create steps, one shown at a time. */
export type WizardStep = 'upload' | 'cast' | 'look' | 'finish';
type View = 'create' | 'library';
type SceneState = 'idle' | 'reading' | 'matched' | 'missing' | 'unavailable' | 'creating';
type StepState = 'wait' | 'run' | 'done' | 'skip';

/** A cut-away (nobody on screen) and what it shows. */
export interface CutawayPlan extends Cutaway {
  readonly choice: CutawayChoice;
}

/** A loaded library meme: a picture, or a muted video element played along. */
type MemeMedia = { readonly kind: 'image'; readonly bitmap: ImageBitmap } | { readonly kind: 'video'; readonly el: HTMLVideoElement; readonly url: string };

interface Step {
  readonly key: 'footage' | 'people' | 'ai' | 'voice' | 'scene' | 'cast';
  readonly label: string;
  readonly state: StepState;
  readonly note?: string;
}

const OUT_W = 720;
const OUT_H = 1280;
const DEFAULT_TAGLINE = 'Wait for End 😂🤣';
/** The Studio project the export files cartoons under (see MotionCopyExportSource on the server). */
const LIBRARY_PROJECT = 'Video Cartoons';
const HOP = 1 / 30;
/** Backgrounds shown in the Background step; the rest are in the Browse all pop-up. */
const TOP_BACKGROUNDS = 6;
const BACKGROUNDS_PER_PAGE = 12;
const MEMES_PER_PAGE = 12;
/** The laugh ending runs for the laugh sound, within these bounds. */
const MAX_LAUGH_SEC = 4;
/** After the browser has followed everyone, how long it waits for the AI's reading before going on without it. */
const AI_WAIT_MS = 90_000;
/** Browser-only preferences: the AI reading opt-in, and which way each character's picture faces. */
const AI_PREF_KEY = 'vc-ai-read';
const FACING_PREF_KEY = 'vc-art-facing';
/** What the server reads (VideoUnderstandingService): longer or larger videos are not sent. */
const MAX_AI_SECONDS = 600;
const MAX_AI_BYTES = 150 * 1024 * 1024;

function aiProblemText(problem: string | null): string {
  switch (problem) {
    case 'not-configured': return 'No AI video reader is set up. Add a Gemini key in AI settings.';
    case 'busy': return 'The AI is busy (rate limit). Try again in a few minutes.';
    case 'unreadable': return 'The AI answered, but its answer could not be used.';
    default: return 'The AI could not read this video.';
  }
}

type AiState = 'off' | 'reading' | 'done' | 'failed';

function loadPref(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private window or storage blocked: the choice lasts for this visit only.
  }
}

function loadFacing(): Map<string, Facing> {
  try {
    const raw: unknown = JSON.parse(loadPref(FACING_PREF_KEY) ?? '{}');
    if (typeof raw !== 'object' || raw === null) return new Map();
    return new Map(Object.entries(raw).filter((e): e is [string, Facing] => e[1] === -1 || e[1] === 0 || e[1] === 1));
  } catch {
    return new Map();
  }
}

async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const STEPS: readonly Step[] = [
  { key: 'footage', label: 'Find the footage', state: 'wait' },
  { key: 'people', label: 'Follow everyone: faces and bodies', state: 'wait' },
  { key: 'ai', label: 'Read the video with AI: who, where, who speaks', state: 'wait' },
  { key: 'voice', label: 'Match the voices to people', state: 'wait' },
  { key: 'scene', label: 'Read the place and pick a background', state: 'wait' },
  { key: 'cast', label: 'Cast your characters', state: 'wait' },
];

/**
 * Video → Cartoon: upload a video, and the people in it are replaced by the channel's cartoon cast,
 * talking whenever the real person talks, over the original sound. Everything runs in the browser
 * (face and body models + canvas + recorder); only the finished video, and one frame with the people
 * blanked out for reading the place, are sent to the server.
 */
@Component({
  selector: 'app-video-cartoon',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    AiLabNavComponent,
    UiDialogComponent,
    UiConfirmDialogComponent,
    LoadingStateComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
  ],
  templateUrl: './video-cartoon.component.html',
  styleUrl: './video-cartoon.component.css',
  host: { '(window:focus)': 'onWindowFocus()' },
})
export class VideoCartoonComponent {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly vault = inject(StudioVaultService);
  private readonly effects = inject(EffectsService);
  private readonly marks = inject(UiMarksService);
  private readonly engine = new VisionEngine();

  private readonly source = viewChild.required<ElementRef<HTMLVideoElement>>('source');
  private readonly stage = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');

  readonly view = signal<View>('create');
  readonly wizard = signal<WizardStep>('upload');
  readonly wizardSteps: readonly { key: WizardStep; label: string }[] = [
    { key: 'upload', label: 'Video' },
    { key: 'cast', label: 'Cast' },
    { key: 'look', label: 'Background' },
    { key: 'finish', label: 'Finish' },
  ];
  readonly wizardIndex = computed(() => this.wizardSteps.findIndex((w) => w.key === this.wizard()));

  readonly channels = signal<BrandChannel[]>([]);
  readonly channelId = signal<string | null>(null);
  readonly characters = signal<VaultCharacterDto[]>([]);
  readonly backgrounds = signal<VaultBackgroundDto[]>([]);
  readonly presets = signal<VaultBackgroundPreset[]>([]);
  readonly imageAi = signal(false);

  readonly phase = signal<Phase>('idle');
  readonly steps = signal<Step[]>([...STEPS]);
  readonly status = signal('');
  readonly error = signal<string | null>(null);
  readonly progress = signal(0);
  /** How long the current analysis or render has left, in words. */
  readonly timeLeft = signal('');
  readonly fileName = signal<string | null>(null);
  readonly dragging = signal(false);

  readonly tracks = signal<FaceTrack[]>([]);
  readonly picks = signal<CastPick[]>([]);
  readonly thumbs = signal<ReadonlyMap<number, string>>(new Map());
  readonly castOpen = signal(false);
  readonly castQuery = signal('');
  readonly duration = signal(0);
  readonly previewT = signal(0);
  /** The part of the frame the people are in (a template's footage box), 0-1. */
  readonly region = signal<Region>(FULL_FRAME);
  /** Moments nobody is on screen (a meme or a cut to something else), and what each shows. */
  readonly cutaways = signal<CutawayPlan[]>([]);
  /** The Effects library's memes and reactions (pictures and clips) a cut-away can show. */
  readonly memes = signal<EffectClip[]>([]);
  /** Laugh and reaction sounds from the Effects library, for the laugh ending. */
  readonly sounds = signal<EffectClip[]>([]);
  /** The meme the app suggests for a cut-away (comedy and laugh tags first). */
  readonly suggestedMemeId = signal<string | null>(null);

  /** Comedy ends on a laugh: a laugh reaction (a library meme, or the built-in one) and sound. */
  readonly laughEnding = signal(true);
  /** The laugh meme for the ending; null is the built-in "😂 HA HA" burst. */
  readonly laughMemeId = signal<string | null>(null);
  readonly laughSoundId = signal<string | null>(null);

  /** The meme pop-up: which cut-away it picks for (index), or 'ending' for the laugh ending. */
  /** The meme pop-up: for a cut-away (its index), for the laugh ending, or just to add memes ('add'). */
  readonly memePicker = signal<number | 'ending' | 'add' | null>(null);
  /** Memes being added from the pop-up: how many are done, of how many, and the current one's percent. */
  readonly memeUpload = signal<{ done: number; total: number; percent: number } | null>(null);
  readonly memeUploadNote = signal<string | null>(null);
  readonly memeQuery = signal('');
  readonly memePage = signal(0);
  readonly memePageData = computed(() => pageOf(this.memes(), this.memeQuery(), this.memePage(), MEMES_PER_PAGE));

  /** The background pop-up, for when the vault has more than the few shown in the step. */
  readonly bgBrowseOpen = signal(false);
  readonly bgQuickQuery = signal('');
  readonly bgQuery = signal('');
  readonly bgPage = signal(0);

  readonly background = signal<CartoonBackground>('studio');
  readonly backdropId = signal<string | null>(null);
  readonly showBanner = signal(true);
  readonly title = signal('');
  readonly tagline = signal(DEFAULT_TAGLINE);

  /** What the scene step found: the place, and whether the vault has a background for it. */
  readonly scene = signal<SceneSuggestion | null>(null);
  readonly sceneState = signal<SceneState>('idle');
  readonly genOpen = signal(false);
  readonly genSetting = signal('');
  readonly genPlace = signal('');
  /**
   * "Read the video with AI": the user's opt-in (it sends the video to Google Gemini, so only for
   * videos they own or have the rights to), where to read it from, and what came back.
   */
  readonly aiEnabled = signal(loadPref(AI_PREF_KEY) === '1');
  readonly aiAvailable = signal<boolean | null>(null);
  readonly aiSource = signal<'file' | 'youtube'>('file');
  readonly youtubeUrl = signal('');
  readonly aiState = signal<AiState>('off');
  readonly aiNote = signal('');
  readonly understanding = signal<VideoUnderstanding | null>(null);
  readonly breakdown = signal<VideoBreakdown | null>(null);
  /** Which AI person each track is (cartoon-understand.ts matchTracks). */
  readonly matches = signal<ReadonlyMap<number, PersonMatch>>(new Map());
  /** True when a reading arrived after the cast was made, so it can be applied on request. */
  readonly aiLate = signal(false);
  /** Which way each character's picture faces, by character id (front when unset). */
  readonly artFacing = signal<ReadonlyMap<string, Facing>>(loadFacing());
  readonly direction = computed(() => {
    const b = this.breakdown();
    return b && this.matches().size ? stageDirection(this.tracks(), this.matches(), b) : null;
  });
  readonly aiSpeaking = computed(() => (this.breakdown() ? speakingTime(this.breakdown()!) : new Map<number, number>()));
  /** The AI's people, each with the tracker's person numbers it matched. */
  readonly aiPeople = computed(() => {
    const b = this.breakdown();
    if (!b) return [];
    const order = this.tracks().map((t) => t.id);
    return b.people.map((p) => ({
      ...p,
      speaks: this.aiSpeaking().get(p.id) ?? 0,
      tracks: [...this.matches()].filter(([, m]) => m.personId === p.id).map(([trackId]) => order.indexOf(trackId) + 1).filter((n) => n > 0),
      characterId: this.picks().find((pick) => this.matches().get(pick.trackId)?.personId === p.id)?.characterId ?? null,
    }));
  });
  readonly aiPlaces = computed(() => {
    const seen = new Set<string>();
    return (this.breakdown()?.scenes ?? []).filter((s) => {
      const key = `${s.isCutaway}|${s.setting}|${s.place}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  });

  /** True when the pose model followed the people's bodies (arms and legs move with them). */
  readonly bodiesTracked = signal(false);
  /** Use the people tracker service (services/people-tracker) when it answers. */
  readonly useTracker = signal(readTrackerPref());
  /** Whether the people tracker answered: null while checking. */
  readonly trackerFound = signal<boolean | null>(null);
  readonly riggedCount = signal(0);

  readonly resultUrl = signal<string | null>(null);
  readonly resultExt = signal('webm');
  readonly exporting = signal(false);
  readonly exported = signal<string | null>(null);
  readonly sendToAutoPost = signal(false);

  readonly library = signal<RenderJob[]>([]);
  readonly libraryLoading = signal(false);
  readonly libraryError = signal<string | null>(null);
  readonly deleting = signal<RenderJob | null>(null);
  readonly deleteBusy = signal(false);

  readonly libQuery = signal('');
  readonly libChip = signal<'all' | 'ready' | 'rendering' | 'marked'>('all');
  readonly libSort = signal<'newest' | 'oldest' | 'title'>('newest');
  readonly libPage = signal(1);
  readonly libPageSize = signal(9);
  readonly libPageSizeOptions: readonly number[] = [6, 9, 18, 36];
  readonly libSortOptions: readonly UiSortOption[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: 'title', label: 'Title A–Z' },
  ];

  readonly libChips = computed<readonly UiFilterChip[]>(() => {
    const list = this.library();
    const ready = list.filter((j) => j.hasOutput).length;
    const rendering = list.filter((j) => this.isJobRendering(j)).length;
    const marked = list.filter((j) => this.marks.hasAnyMark('cartoons', j.jobId)).length;
    return [
      { id: 'all', label: 'All', count: list.length },
      { id: 'ready', label: 'Ready', count: ready, tone: 'ok' },
      { id: 'rendering', label: 'Rendering', count: rendering, tone: 'warn' },
      { id: 'marked', label: 'Marked', count: marked, icon: '★', tone: 'warn' },
    ];
  });

  readonly filteredLibrary = computed(() => {
    const q = this.libQuery().trim().toLowerCase();
    const chip = this.libChip();
    const sort = this.libSort();
    const filtered = this.library().filter((job) => {
      if (chip === 'ready' && !job.hasOutput) return false;
      if (chip === 'rendering' && !this.isJobRendering(job)) return false;
      if (chip === 'marked' && !this.marks.hasAnyMark('cartoons', job.jobId)) return false;
      if (!q) return true;
      const haystack = [
        job.name,
        job.targetFormat,
        job.kind,
        job.batchName,
        job.message,
        job.currentStage,
        job.status,
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'oldest') return (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
      if (sort === 'title') return (a.name || 'Cartoon').localeCompare(b.name || 'Cartoon', undefined, { sensitivity: 'base' });
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });
  });

  readonly pagedLibrary = computed(() => {
    const list = this.filteredLibrary();
    const size = Math.max(1, this.libPageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const page = Math.min(Math.max(1, this.libPage()), totalPages);
    const start = (page - 1) * size;
    return list.slice(start, start + size);
  });

  readonly libFiltered = computed(() => this.libQuery().trim().length > 0 || this.libChip() !== 'all');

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
  readonly filteredOfferedCast = computed(() => {
    const q = this.castQuery().trim().toLowerCase();
    if (!q) return this.offered();
    return this.offered().filter((c) =>
      [c.name, c.description, c.projectName, c.voicePreset, ...(c.aliases ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  });
  readonly mainId = computed(() => this.order()[0] ?? null);
  readonly busy = computed(() => this.phase() === 'analysing' || this.phase() === 'rendering');
  readonly hasResult = computed(() => this.tracks().length > 0);
  /** Vault backgrounds, the ones that fit the detected place first. */
  readonly backgroundOptions = computed(() =>
    rankBackgrounds(this.backgrounds(), this.scene()?.setting ?? null, this.mainId() ? this.characterName(this.mainId()) : null));
  readonly chosenBackground = computed(() => this.backgrounds().find((b) => b.assetId === this.backdropId()) ?? null);
  /** The few backgrounds shown in the step: best first, plus the chosen one when it is further down. */
  readonly topBackgrounds = computed(() => {
    const all = this.backgroundOptions();
    const top = all.slice(0, TOP_BACKGROUNDS);
    const chosen = all.find((o) => o.background.assetId === this.backdropId());
    return chosen && !top.includes(chosen) ? [...top.slice(0, TOP_BACKGROUNDS - 1), chosen] : top;
  });
  readonly visibleStepBackgrounds = computed(() => {
    const q = this.bgQuickQuery().trim().toLowerCase();
    if (!q) return this.topBackgrounds();
    return this.backgroundOptions()
      .filter((o) =>
        [o.background.name, o.background.settingTag, o.background.projectName, o.background.sourceProvider]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 12);
  });
  readonly bgPageData = computed(() => pageOf(
    this.backgroundOptions().map((o) => ({ ...o, name: o.background.name, tags: o.background.settingTag ? [o.background.settingTag] : [] })),
    this.bgQuery(), this.bgPage(), BACKGROUNDS_PER_PAGE,
  ));

  private videoUrl: string | null = null;
  private file: File | null = null;
  private recordedBlob: Blob | null = null;
  private readonly art = new Map<string, CharacterArt>();
  private readonly backdrops = new Map<string, ImageBitmap>();
  private readonly memeMedia = new Map<string, MemeMedia>();
  private cancelled = false;
  /** The people as the trackers found them, before the AI regrouped them; kept to apply a late reading. */
  private rawTracks: FaceTrack[] = [];
  /** Mouth open from the sound's loudness, per HOP; decoded once per video. Null when there is no sound. */
  private loudMouth: boolean[] | null | undefined;
  /** The AI read in flight for the current video. */
  private aiRead: Promise<VideoBreakdown | null> | null = null;
  private audio: AudioContext | null = null;
  private audioSource: MediaElementAudioSourceNode | null = null;

  /** A draft saved in this browser that can be carried on (shown on the first step). */
  readonly draft = signal<CartoonDraft | null>(null);
  readonly draftSaved = signal<number | null>(null);
  readonly draftBusy = signal(false);
  private draftTimer: ReturnType<typeof setTimeout> | null = null;
  /** The video already copied into the draft, so it is written once, not on every change. */
  private draftVideoTag: string | null = null;

  constructor() {
    void loadDraft().then((d) => {
      if (d && !this.file && this.phase() === 'idle') this.draft.set(d);
    });
    // Saves the work as it changes (a moment after the last change), once a video has been analysed.
    effect(() => {
      const snapshot = this.draftSnapshot();
      if (!snapshot) return;
      untracked(() => {
        if (this.draftTimer) clearTimeout(this.draftTimer);
        this.draftTimer = setTimeout(() => void this.writeDraft(snapshot), 800);
      });
    });

    this.vault.overview().subscribe({
      next: (o) => {
        this.characters.set(o.characters);
        this.backgrounds.set(o.backgrounds);
        this.presets.set(o.backgroundPresets ?? []);
        this.imageAi.set(o.imageAiAvailable);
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
    void this.loadLibrary();
    this.http.get<ApiResponse<{ available: boolean }>>(`${environment.apiUrl}/api/video-cartoon/understanding/status`).subscribe({
      next: (res) => this.aiAvailable.set(!!res.data?.available),
      error: () => this.aiAvailable.set(false),
    });
    void this.checkTracker();

    inject(DestroyRef).onDestroy(() => {
      this.cancelled = true;
      if (this.draftTimer) clearTimeout(this.draftTimer);
      if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
      if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
      for (const a of this.art.values()) { a.closed?.close(); a.open?.close(); disposeFigure(a.figure); disposePuppet(a.figure?.puppet); }
      for (const b of this.backdrops.values()) b.close();
      for (const m of this.memeMedia.values()) {
        if (m.kind === 'image') m.bitmap.close();
        else { m.el.pause(); URL.revokeObjectURL(m.url); }
      }
      void this.audio?.close();
    });
  }

  // ---- drafts

  /** Everything to keep, read from the signals (so the save effect re-runs when any changes); null before an analysis. */
  private draftSnapshot(): CartoonDraft | null {
    const phase = this.phase();
    const tracks = this.tracks();
    if ((phase !== 'ready' && phase !== 'done') || tracks.length === 0) return null;
    const file = untracked(() => this.file);
    if (!file) return null;
    return {
      version: 1,
      savedAt: 0,
      fileName: this.fileName() ?? file.name,
      videoTag: videoTag(file),
      duration: this.duration(),
      region: this.region(),
      tracks,
      rawTracks: untracked(() => this.rawTracks),
      thumbs: this.thumbs(),
      bodiesTracked: this.bodiesTracked(),
      picks: this.picks(),
      cutaways: this.cutaways(),
      scene: this.scene(),
      sceneState: this.sceneState(),
      background: this.background(),
      backdropId: this.backdropId(),
      showBanner: this.showBanner(),
      title: this.title(),
      tagline: this.tagline(),
      laughEnding: this.laughEnding(),
      laughMemeId: this.laughMemeId(),
      laughSoundId: this.laughSoundId(),
      previewT: this.previewT(),
      wizard: this.wizard(),
      channelId: this.channelId(),
      breakdown: this.breakdown(),
      matches: this.matches(),
    };
  }

  private async writeDraft(snapshot: CartoonDraft): Promise<void> {
    const file = this.file;
    if (!file) return;
    const newVideo = snapshot.videoTag !== this.draftVideoTag;
    const savedAt = Date.now();
    const ok = await saveDraft({ ...snapshot, savedAt }, newVideo ? file : null);
    if (ok) {
      if (newVideo) this.draftVideoTag = snapshot.videoTag;
      this.draftSaved.set(savedAt);
    }
  }

  draftAgo(savedAt: number): string {
    return savedAgo(savedAt);
  }

  /** Carries on with the saved draft: its video, analysis, cast and choices, at the step it was left on. */
  async resumeDraft(): Promise<void> {
    const d = this.draft();
    if (!d || this.busy() || this.draftBusy()) return;
    this.draftBusy.set(true);
    this.error.set(null);
    try {
      const blob = await loadDraftVideo();
      if (!blob) throw new Error('The saved video is gone from this browser. Upload it again.');
      const file = blob instanceof File ? blob : new File([blob], d.fileName, { type: blob.type || 'video/mp4' });
      if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
      this.videoUrl = URL.createObjectURL(file);
      this.file = file;
      this.draftVideoTag = d.videoTag;
      this.loudMouth = undefined;
      this.resetResult();
      const video = this.source().nativeElement;
      video.src = this.videoUrl;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('The saved video could not be read. Upload it again.'));
      });
      this.fileName.set(d.fileName);
      this.duration.set(d.duration || video.duration || 0);
      this.region.set(d.region as Region);
      this.rawTracks = [...d.rawTracks];
      // Drafts saved before people took turns talking (or before unreadable mouths followed the
      // sound) get it now; the AI's speech turns, when there are any, already did.
      this.tracks.set(oneSpeakerAtATime(d.breakdown ? d.tracks : await this.voiceTracks([...d.tracks])));
      this.thumbs.set(new Map(d.thumbs));
      this.bodiesTracked.set(d.bodiesTracked);
      this.picks.set([...d.picks] as CastPick[]);
      this.cutaways.set([...d.cutaways] as CutawayPlan[]);
      this.scene.set(d.scene as SceneSuggestion | null);
      this.sceneState.set(d.sceneState as SceneState);
      this.background.set(d.background as CartoonBackground);
      this.backdropId.set(d.backdropId);
      this.showBanner.set(d.showBanner);
      this.title.set(d.title);
      this.tagline.set(d.tagline);
      this.laughEnding.set(d.laughEnding);
      this.laughMemeId.set(d.laughMemeId);
      this.laughSoundId.set(d.laughSoundId);
      this.previewT.set(d.previewT);
      if (d.channelId && this.channels().some((c) => c.id === d.channelId)) this.channelId.set(d.channelId);
      this.breakdown.set(d.breakdown as VideoBreakdown | null);
      this.matches.set(new Map(d.matches) as ReadonlyMap<number, PersonMatch>);
      this.steps.set(STEPS.map((s) => ({ ...s, state: 'done' as StepState })));
      // The cut-away and ending picks are the draft's: the library's suggestions don't replace them.
      this.memesSuggested = true;
      this.phase.set('ready');
      this.status.set(`Carried on from your draft (saved ${savedAgo(d.savedAt)}).`);
      this.draft.set(null);
      this.loadMemeList();
      const step = d.wizard as WizardStep;
      this.wizard.set(step === 'upload' ? 'cast' : step);
      await this.redrawPreview();
    } catch (err) {
      this.phase.set('idle');
      this.error.set(err instanceof Error ? err.message : 'The draft could not be opened.');
    } finally {
      this.draftBusy.set(false);
    }
  }

  /** Throws the saved draft away. */
  async discardDraft(): Promise<void> {
    this.draft.set(null);
    await clearDraft();
  }

  // ---- small helpers for the template

  characterName(id: string | null): string {
    return this.characters().find((c) => c.id === id)?.name ?? 'No character';
  }

  character(id: string | null): VaultCharacterDto | null {
    return this.characters().find((c) => c.id === id) ?? null;
  }

  thumb(c: VaultCharacterDto | null): string | null {
    return c ? this.vault.assetUrl(c.closedMouthUrl ?? c.openMouthUrl) : null;
  }

  backgroundUrl(b: VaultBackgroundDto): string | null {
    return this.vault.assetUrl(b.url);
  }

  pickFor(trackId: number): string {
    return this.picks().find((p) => p.trackId === trackId)?.characterId ?? '';
  }

  talkShare(t: FaceTrack): number {
    return t.talking.length ? t.talking.filter(Boolean).length / t.talking.length : 0;
  }

  side(t: FaceTrack): string {
    return t.meanX < 0.4 ? 'left' : t.meanX > 0.6 ? 'right' : 'centre';
  }

  /** The select value for a cut-away's choice. */
  cutawayValue(c: CutawayPlan): string {
    return typeof c.choice === 'string' ? c.choice : c.choice.memeId;
  }

  bgName(name: string): string {
    return tidyName(name);
  }

  memeById(id: string | null): EffectClip | null {
    return id ? this.memes().find((m) => m.id === id) ?? null : null;
  }

  memeThumb(m: EffectClip): string | null {
    return this.effects.thumbnailUrl(m);
  }

  memeName(c: CutawayPlan): string {
    if (c.choice === 'scene') return 'Cartoon scene';
    const id = c.choice.memeId;
    return this.memes().find((m) => m.id === id)?.name ?? 'Meme';
  }

  goTo(step: WizardStep): void {
    if (step !== 'upload' && !this.hasResult()) return;
    this.wizard.set(step);
  }

  previewUrl(job: RenderJob): string {
    return this.api.previewUrl(job.jobId);
  }

  downloadUrl(job: RenderJob): string {
    return this.api.downloadUrl(job.jobId);
  }

  // ---- input

  pickChannel(id: string): void {
    this.channelId.set(id || null);
    if (this.tracks().length) this.applyAutoCast();
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.useFile(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && !this.busy()) this.useFile(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  private useFile(file: File): void {
    if (!file.type.startsWith('video/')) {
      this.error.set('Choose a video file (MP4 or WebM).');
      return;
    }
    if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
    this.videoUrl = URL.createObjectURL(file);
    this.file = file;
    this.draft.set(null);
    this.fileName.set(file.name);
    this.title.set(titleFromFileName(file.name));
    this.loudMouth = undefined;
    this.resetResult();
    this.wizard.set('upload');
    void this.analyse();
  }

  // ---- analysis

  private step(key: Step['key'], state: StepState, note?: string): void {
    this.steps.update((list) => list.map((s) => (s.key === key ? { ...s, state, note } : s)));
  }

  /**
   * Finds the footage, follows every person (by face, or by body when the face can't be seen),
   * works out who talks when, reads the place, and casts the channel's characters, all by itself.
   */
  async analyse(): Promise<void> {
    if (!this.videoUrl || this.busy()) return;
    this.error.set(null);
    this.phase.set('analysing');
    this.steps.set([...STEPS]);
    this.progress.set(0);
    this.tracks.set([]);
    this.picks.set([]);
    this.thumbs.set(new Map());
    this.cutaways.set([]);
    this.scene.set(null);
    this.sceneState.set('idle');
    this.rawTracks = [];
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
      // The AI reads the whole video (with its sound) while the browser follows the people frame by frame.
      this.aiRead = this.startAiRead();

      // 1. Templates put the footage in a box; find it so the models can zoom in on it.
      this.step('footage', 'run');
      this.status.set('Finding the footage…');
      const region = motionRegion(await sampleGrey(video, 12, 90, 160), 90, 160);
      this.region.set(region);
      const px = regionPixels(region, video.videoWidth, video.videoHeight);
      this.step('footage', 'done', region === FULL_FRAME ? 'The whole frame' : 'Zoomed into the footage box');

      // 2. Faces and bodies: on the people tracker when it runs, otherwise in the browser on the
      // footage enlarged so small people are seen.
      this.step('people', 'run');
      let frames: FaceFrame[] | null = null;
      let bodies = true;
      // The tracker is the default: used whenever /health answers, unless turned off here.
      let how = this.useTracker()
        ? ' (in the browser: the people tracker isn\'t running — start it with "npm run tracker" for faster, steadier results)'
        : ' (in the browser: the people tracker is turned off)';
      if (this.useTracker() && this.file && (await this.checkTracker())) {
        try {
          frames = await this.trackOnService(video, this.file, px);
          how = ' (people tracker)';
        } catch (err) {
          if (this.cancelled) frames = [];
          // The browser takes over; the step says why the tracker didn't.
          else how = ` (in the browser: the people tracker stopped — ${err instanceof Error ? err.message : 'no answer'})`;
        }
      }
      if (!frames) ({ frames, bodies } = await this.analyseInBrowser(video, px));
      this.timeLeft.set('');
      if (this.cancelled) {
        this.phase.set('idle');
        this.status.set('Stopped.');
        return;
      }

      // Shots somewhere else (a meme with a laughing man in it) are cut-aways: their people aren't the cast.
      this.status.set('Looking for cuts to somewhere else…');
      const offScene = offSceneShots(await sampleShots(video, px, () => this.cancelled), this.duration());
      if (offScene.length) {
        frames = frames.map((f) => (offScene.some((c) => f.t >= c.start && f.t < c.end)
          ? { t: f.t, faces: [], bodies: [], ...(f.people ? { people: [] } : {}) }
          : f));
      }

      let tracks = buildFaceTracks(frames, { aspect: px.w / Math.max(1, px.h) });
      this.bodiesTracked.set(tracks.some((t) => t.samples.some((s) => s.body)));
      if (tracks.length === 0) {
        this.step('people', 'skip', 'Nobody found');
        this.phase.set('idle');
        this.error.set(bodies
          ? 'Nobody could be followed in this video. Use one where people are fairly large and not hidden.'
          : 'No faces were found, and the body model did not load. Run "npm run vision:models" and reload.');
        return;
      }
      this.step('people', 'done', `${tracks.length} ${tracks.length === 1 ? 'person' : 'people'}${this.bodiesTracked() ? ', bodies followed' : ''}${how}`);
      this.rawTracks = tracks;

      // 3. What the AI understood, when it was asked: who is who, who speaks when.
      const breakdown = await this.waitForAi();

      // 4. Whose voice is it: from mouths when faces are seen, otherwise from the sound and gestures, gated by the AI's turns.
      this.step('voice', 'run');
      this.status.set('Matching the voices to people…');
      tracks = await this.peopleWith(tracks, breakdown);
      this.tracks.set(tracks);
      const aiCutaways = (breakdown?.scenes ?? []).filter((s) => s.isCutaway).map((s) => ({ start: s.start, end: s.end }));
      this.cutaways.set(mergeCutaways(findCutaways(frames, this.duration()), offScene, aiCutaways)
        .map((c) => ({ ...c, choice: this.defaultCutaway() })));
      this.loadMemeList();
      this.previewT.set(busiestMoment(tracks, this.duration()));
      await this.makeThumbs(px);

      // 4. The place, and a background for it.
      this.step('scene', 'run');
      await this.readScene(px);

      // 5. The cast, picked automatically and shown for checking.
      this.applyAutoCast();
      this.step('cast', 'done', `${this.characterName(this.mainId())} plays the main role`);
      this.phase.set('ready');
      this.status.set('Ready. Check the cast and background, then render.');
      this.wizard.set('cast');
      this.castOpen.set(true);
      await this.redrawPreview();
    } catch (err) {
      this.phase.set('idle');
      this.error.set(this.engine.error ?? (err instanceof Error ? err.message : 'The video could not be analysed.'));
    }
  }

  /**
   * The people with the AI's reading applied: tracks the trackers swapped are split and rejoined,
   * each is matched to an AI person, and their talking follows the AI's speech turns.
   */
  private async peopleWith(raw: FaceTrack[], b: VideoBreakdown | null): Promise<FaceTrack[]> {
    let tracks = b ? regroupTracks(raw, b).tracks : raw;
    tracks = await this.voiceTracks(tracks);
    let matches: ReadonlyMap<number, PersonMatch> = new Map();
    if (b) {
      matches = matchTracks(tracks, b);
      const loudMouth = await this.soundMouth();
      tracks = tracks.map((t) => {
        const m = matches.get(t.id);
        return m ? withTalking(t, talkingWithAi(t, m.personId, b, { loudMouth, hop: HOP })) : t;
      });
      if (matches.size) this.step('voice', 'done', `From the AI's speech turns for ${matches.size} of ${tracks.length}, and their mouths`);
    }
    // People take turns: only the one most clearly talking moves their mouth at each moment.
    tracks = oneSpeakerAtATime(tracks);
    this.matches.set(matches);
    return tracks;
  }

  /** Faces and bodies of every frame, by the browser's own models (the page's original analysis). */
  private async analyseInBrowser(
    video: HTMLVideoElement, px: { x: number; y: number; w: number; h: number },
  ): Promise<{ frames: FaceFrame[]; bodies: boolean }> {
    this.status.set('Loading the face and body models…');
    await this.engine.load();
    await this.engine.configure(4, 0.35);
    let bodies = true;
    try {
      await this.engine.loadMotion();
      await this.engine.configureMotion(3);
    } catch {
      // Without the body model the characters still talk and blink; their arms and legs move by themselves.
      bodies = false;
    }
    const zoom = Math.max(1, Math.min(3, 960 / Math.max(px.w, px.h)));
    const crop = document.createElement('canvas');
    crop.width = Math.round(px.w * zoom);
    crop.height = Math.round(px.h * zoom);
    const cropCtx = crop.getContext('2d', { willReadFrequently: true })!;
    // A small copy of each frame tells the people apart by their clothes and hair (cartoon-look.ts).
    const lookCanvas = document.createElement('canvas');
    lookCanvas.width = LOOK_WIDTH;
    lookCanvas.height = Math.max(8, Math.round((LOOK_WIDTH * crop.height) / Math.max(1, crop.width)));
    const lookCtx = lookCanvas.getContext('2d', { willReadFrequently: true })!;

    this.status.set('Following everyone in the video…');
    // The stage shows each analysed frame with a box on everyone seen (a few times a second).
    const stageCtx = this.stage().nativeElement.getContext('2d');
    const started = performance.now();
    let drawnAt = 0;
    const frames = await readFaces(
      video,
      (v) => {
        cropCtx.drawImage(v, px.x, px.y, px.w, px.h, 0, 0, crop.width, crop.height);
        const detected = this.engine.detectCanvas(crop, bodies);
        let found: (typeof detected & { pixels?: FramePixels }) | null = detected;
        if (detected) {
          lookCtx.drawImage(crop, 0, 0, lookCanvas.width, lookCanvas.height);
          const img = lookCtx.getImageData(0, 0, lookCanvas.width, lookCanvas.height);
          found = { ...detected, pixels: { data: img.data, w: img.width, h: img.height } };
        }
        const now = performance.now();
        if (stageCtx && found && now - drawnAt > 120) {
          drawnAt = now;
          const boxes = seenBoxes(found.faces, found.bodies);
          const label = `${boxes.length} ${boxes.length === 1 ? 'person' : 'people'} in view · ${Math.round(this.progress() * 100)}% · ${this.timeLeft()}`;
          drawAnalysisFrame(stageCtx, v, px, boxes, label, this.progress());
        }
        return found;
      },
      {
        onProgress: (p) => {
          this.progress.set(p);
          this.timeLeft.set(timeLeftText(secondsLeft(performance.now() - started, p)));
        },
        isCancelled: () => this.cancelled,
      },
    );
    return { frames, bodies };
  }

  /** Everyone in the video, from the people tracker service. Throws when it can't finish. */
  private async trackOnService(
    video: HTMLVideoElement, file: File, px: { x: number; y: number; w: number; h: number },
  ): Promise<FaceFrame[]> {
    this.status.set('Following everyone with the people tracker…');
    const stageCtx = this.stage().nativeElement.getContext('2d');
    const started = performance.now();
    const abort = new AbortController();
    const watch = window.setInterval(() => { if (this.cancelled) abort.abort(); }, 250);
    try {
      const result = await trackVideo(environment.trackerUrl!, file, {
        token: await this.freshToken(),
        region: { x: px.x / video.videoWidth, y: px.y / video.videoHeight, w: px.w / video.videoWidth, h: px.h / video.videoHeight },
        fps: 15,
        signal: abort.signal,
        onProgress: (p) => {
          this.progress.set(p);
          this.timeLeft.set(timeLeftText(secondsLeft(performance.now() - started, p)));
          if (stageCtx) drawAnalysisFrame(stageCtx, video, px, [], `People tracker · ${Math.round(p * 100)}% · ${this.timeLeft()}`, p);
        },
      });
      return framesFromTracker(result);
    } finally {
      window.clearInterval(watch);
    }
  }

  /** Looks for the people tracker (once per call); remembers the answer for the page. */
  private async checkTracker(): Promise<boolean> {
    const found = await trackerReady(environment.trackerUrl);
    this.trackerFound.set(found);
    return found;
  }

  setUseTracker(on: boolean): void {
    this.useTracker.set(on);
    try {
      localStorage.setItem(TRACKER_PREF_KEY, on ? '1' : '0');
    } catch {
      // Private window or blocked storage: the choice holds for this visit only.
    }
    if (on) void this.checkTracker();
  }

  /** The signed-in user's access token, refreshed when it has run out; null when signed out. */
  private async freshToken(): Promise<string | null> {
    const token = this.auth.accessToken();
    if (!token || !this.auth.isTokenExpired(token)) return token;
    try {
      return (await firstValueFrom(this.auth.refreshSession())).accessToken;
    } catch {
      return null;
    }
  }

  /** Gives people whose mouths the face model couldn't read their talking from the sound. */
  private async voiceTracks(tracks: FaceTrack[]): Promise<FaceTrack[]> {
    // Side-on people, and faces too small for their lips to be read.
    const needSound = tracks.filter((t) => t.faceShare < 0.5 || mouthUnreadable(t));
    if (needSound.length === 0 || !this.file) {
      this.step('voice', 'done', 'From their mouths');
      return tracks;
    }
    const mouth = await this.soundMouth();
    if (!mouth) {
      this.step('voice', 'skip', 'No sound found; mouths stay still');
      return tracks;
    }
    const voice = assignVoice(needSound, mouth, HOP);
    this.step('voice', 'done', 'From the sound and who is gesturing');
    return tracks.map((t) => (voice.has(t.id) ? withTalking(t, voice.get(t.id)!) : t));
  }

  /** When the sound is loud enough for a mouth to be open, per HOP; decoded once per video. */
  private async soundMouth(): Promise<boolean[] | null> {
    if (this.loudMouth !== undefined) return this.loudMouth;
    if (!this.file) return null;
    try {
      const decoder = new OfflineAudioContext(1, 1, 22050);
      const audio = await decoder.decodeAudioData(await this.file.arrayBuffer());
      const mono = new Float32Array(audio.length);
      for (let c = 0; c < audio.numberOfChannels; c++) {
        const data = audio.getChannelData(c);
        for (let i = 0; i < data.length; i++) mono[i] += data[i] / audio.numberOfChannels;
      }
      this.loudMouth = mouthFromLoudness(loudness(mono, audio.sampleRate, HOP));
    } catch {
      this.loudMouth = null;
    }
    return this.loudMouth;
  }

  /** Person pictures for the cast picker. */
  private async makeThumbs(px: { x: number; y: number; w: number; h: number }): Promise<void> {
    const video = this.source().nativeElement;
    const thumbs = new Map<number, string>();
    for (const t of this.tracks()) {
      const best = t.samples.reduce((a, b) => (b.h > a.h ? b : a), t.samples[0]);
      const url = await personThumb(video, best.t, px, best);
      if (url) thumbs.set(t.id, url);
    }
    this.thumbs.set(thumbs);
  }

  // ---- reading the video with AI

  private aiToken = 0;

  /**
   * Starts the AI reading for the current video, when the user turned it on: a reading kept from
   * before is used without sending anything; otherwise the video (or the YouTube link) goes to the
   * server, which asks Gemini. Never rejects: a failure is a note, and the trackers carry on alone.
   */
  private startAiRead(): Promise<VideoBreakdown | null> | null {
    const token = ++this.aiToken;
    this.understanding.set(null);
    this.breakdown.set(null);
    this.matches.set(new Map());
    this.aiLate.set(false);
    if (!this.aiEnabled()) {
      this.aiState.set('off');
      this.step('ai', 'skip', 'Off. Turn on "Read the video with AI" to use it');
      return null;
    }
    if (this.aiAvailable() === false) {
      this.aiState.set('failed');
      this.aiNote.set('No AI video reader is set up. Add a Gemini key in AI settings.');
      this.step('ai', 'skip', this.aiNote());
      return null;
    }
    this.aiState.set('reading');
    this.aiNote.set('');
    this.step('ai', 'run', this.aiSource() === 'youtube' ? 'Gemini is watching the YouTube link' : 'Gemini is watching the video');

    const fail = (note: string): null => {
      if (token !== this.aiToken) return null;
      this.aiState.set('failed');
      this.aiNote.set(note);
      this.step('ai', 'skip', note);
      return null;
    };
    return this.fetchUnderstanding()
      .then((res) => {
        if (token !== this.aiToken) return null;
        const b = res?.available ? readBreakdown(res.breakdown) : null;
        if (!res || !b) return fail(aiProblemText(res?.problem ?? null));
        this.understanding.set(res);
        this.breakdown.set(b);
        this.aiState.set('done');
        const note = `${b.people.length} ${b.people.length === 1 ? 'person' : 'people'}, ${b.speech.length} speech turns`
          + `${res.fromCache ? ' (saved reading, nothing sent)' : ''}`;
        this.aiNote.set(note);
        this.step('ai', 'done', note);
        return b;
      })
      .catch((err: unknown) => fail(
        err instanceof ApiFailure
          ? err.status === 401 || err.status === 403 ? 'Sign in to read videos with AI'
            : err.status === 429 ? 'Too many AI readings this hour; try again later'
              : err.message
          : err instanceof Error && err.message ? err.message : 'Could not reach the AI',
      ));
  }

  private async fetchUnderstanding(): Promise<VideoUnderstanding | null> {
    const base = `${environment.apiUrl}/api/video-cartoon/understanding`;
    const duration = this.duration() > 0 ? Math.round(this.duration() * 100) / 100 : null;
    if (duration !== null && duration > MAX_AI_SECONDS) throw new Error(`The AI reads videos of up to ${MAX_AI_SECONDS / 60} minutes`);

    if (this.aiSource() === 'youtube') {
      const url = this.youtubeUrl().trim();
      if (!url) throw new Error('Paste the YouTube link first');
      const res = await firstValueFrom(this.http.post<ApiResponse<VideoUnderstanding>>(
        `${base}/youtube`, { url, durationSec: duration, rightsConfirmed: true }));
      return res.data ?? null;
    }

    const file = this.file;
    if (!file) return null;
    if (file.size > MAX_AI_BYTES) throw new Error(`The AI reads videos of up to ${MAX_AI_BYTES / (1024 * 1024)} MB; paste its YouTube link instead`);
    // A video read before is found by its fingerprint, so it is not uploaded again.
    const hash = await sha256Hex(file);
    try {
      const saved = await firstValueFrom(this.http.get<ApiResponse<VideoUnderstanding>>(`${base}/${hash}`));
      if (saved.data?.available) return saved.data;
    } catch (err) {
      if (!(err instanceof ApiFailure && err.status === 404)) throw err;
    }
    const form = new FormData();
    form.append('video', file, 'video');
    if (duration !== null) form.append('durationSec', String(duration));
    form.append('rightsConfirmed', 'true');
    const res = await firstValueFrom(this.http.post<ApiResponse<VideoUnderstanding>>(`${base}/file`, form));
    return res.data ?? null;
  }

  /**
   * Waits for the AI reading once the browser has followed everyone, up to AI_WAIT_MS. A reading
   * that comes later is offered with a button instead of changing the cast under the user.
   */
  private async waitForAi(): Promise<VideoBreakdown | null> {
    const read = this.aiRead;
    if (!read) return null;
    if (this.aiState() === 'reading') this.status.set('Waiting for the AI to finish watching the video…');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<'late'>((resolve) => { timer = setTimeout(() => resolve('late'), AI_WAIT_MS); });
    const result = await Promise.race([read, timeout]);
    clearTimeout(timer);
    if (result !== 'late') return result;
    this.step('ai', 'run', 'Still watching; apply its reading when it is ready');
    void read.then((b) => { if (b && read === this.aiRead) this.aiLate.set(true); });
    return null;
  }

  /**
   * True when who talks is only a guess: some mouths can't be read (faces too small) and the AI,
   * which hears who says each line, hasn't read the video.
   */
  readonly speakerGuess = computed(() =>
    this.aiAvailable() === true && !this.breakdown() && this.tracks().length > 1 && this.tracks().some(mouthUnreadable));

  /** The user asked the AI to find who speaks: opts in (remembered) and reads the video now. */
  async readSpeakersWithAi(): Promise<void> {
    this.setAiEnabled(true);
    await this.readWithAiNow();
  }

  /** The opt-in: remembered in this browser. */
  setAiEnabled(on: boolean): void {
    this.aiEnabled.set(on);
    savePref(AI_PREF_KEY, on ? '1' : '0');
  }

  /** Reads the current video with AI now (after an analysis that ran without it), and applies the reading. */
  async readWithAiNow(): Promise<void> {
    if (this.busy() || !this.hasResult() || this.aiState() === 'reading' || !this.aiEnabled()) return;
    this.aiRead = this.startAiRead();
    const b = this.aiRead ? await this.aiRead : null;
    if (b) await this.applyAiReading();
  }

  /** Applies the AI reading to the people found: regroups and recasts them, and reads the place if it wasn't. */
  async applyAiReading(): Promise<void> {
    const b = this.breakdown();
    if (!b || this.rawTracks.length === 0 || this.busy()) return;
    this.aiLate.set(false);
    this.step('ai', 'done', this.aiNote() || 'Applied');
    const video = this.source().nativeElement;
    const px = regionPixels(this.region(), video.videoWidth, video.videoHeight);
    this.tracks.set(await this.peopleWith(this.rawTracks, b));
    await this.makeThumbs(px);
    if (this.sceneState() === 'unavailable' || this.sceneState() === 'missing') await this.readScene(px);
    this.applyAutoCast();
  }

  /** The AI's handle for a track's person ("teacher"), when it was matched. */
  aiLabel(trackId: number): string | null {
    const m = this.matches().get(trackId);
    return m ? this.breakdown()?.people.find((p) => p.id === m.personId)?.label ?? null : null;
  }

  facingOf(characterId: string | null): Facing {
    return characterId ? this.artFacing().get(characterId) ?? 0 : 0;
  }

  /** Which way a character's picture faces (so it is mirrored to look at the others); kept in this browser. */
  setArtFacing(characterId: string | null, value: string): void {
    if (!characterId) return;
    const facing: Facing = value === '-1' ? -1 : value === '1' ? 1 : 0;
    const next = new Map(this.artFacing());
    next.set(characterId, facing);
    this.artFacing.set(next);
    savePref(FACING_PREF_KEY, JSON.stringify(Object.fromEntries(next)));
    void this.redrawPreview();
  }

  /** The character being given turning views, and what happened last time. */
  readonly turning = signal<string | null>(null);
  readonly turnNote = signal<string | null>(null);

  /** True when the character can already turn to the side (a saved ¾ view). */
  canTurn(characterId: string | null): boolean {
    const c = characterId ? this.characters().find((x) => x.id === characterId) : null;
    return !!c?.puppetViews?.some((v) => v.view === 'left' || v.view === 'right');
  }

  /**
   * Has the image AI draw the character three-quarter turned, cuts it into parts and saves it (and the
   * front's parts, when none are saved yet) to the Creative Vault, so the character really turns to
   * whoever it talks with, here and in every later video. One image AI call.
   */
  async makeTurnViews(characterId: string | null): Promise<void> {
    const c = characterId ? this.characters().find((x) => x.id === characterId) : null;
    if (!c || this.turning()) return;
    this.turning.set(c.id);
    this.turnNote.set(null);
    try {
      await this.engine.loadMotion();
      const source = await firstValueFrom(this.vault.generatePuppetSource(c.id, 'left'));
      const side = await this.bitmap(source.url, true);
      const sideCut = side ? cutPuppet(cutCanvas(side), null, this.engine) : null;
      side?.close();
      if (!sideCut) throw new Error('The turned picture has no whole body to cut into parts. Try again.');
      let updated = await firstValueFrom(this.vault.savePuppetView(c.id, 'left', layoutOfCut(sideCut, source.assetId), await partBlobs(sideCut), null));
      if (!updated.puppetViews?.some((v) => v.view === 'front')) {
        const [closed, open] = await Promise.all([this.bitmap(c.closedMouthUrl, true), this.bitmap(c.openMouthUrl, true)]);
        const base = closed ?? open;
        const picture = base ? cutCanvas(base) : null;
        const frontCut = picture ? cutPuppet(picture, closed && open ? cutCanvas(open, picture) : null, this.engine) : null;
        closed?.close();
        open?.close();
        if (frontCut) {
          updated = await firstValueFrom(this.vault.savePuppetView(
            c.id, 'front', layoutOfCut(frontCut, c.closedMouthAssetId ?? null), await partBlobs(frontCut),
            frontCut.openHead ? await layerPng(frontCut.openHead) : null,
          ));
        }
      }
      this.characters.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
      const old = this.art.get(c.id);
      if (old) {
        old.closed?.close();
        old.open?.close();
        disposeFigure(old.figure);
        disposePuppet(old.figure?.puppet);
        this.art.delete(c.id);
      }
      this.turnNote.set(`${c.name} can now turn to whoever they talk with. The parts are saved in the Creative Vault (Parts), where you can touch them up.`);
      await this.redrawPreview();
    } catch (err) {
      const api = (err as { error?: { message?: string } })?.error?.message;
      this.turnNote.set(api ?? (err instanceof Error && err.message ? err.message : `The turning view for ${c.name} could not be made. Image AI may not be set up (Admin → AI).`));
    } finally {
      this.turning.set(null);
    }
  }

  /**
   * Works out where the video takes place from one frame (people blanked out first) and puts the
   * cast in the vault background for it. With none in the vault, the page offers to create one.
   */
  private async readScene(px: { x: number; y: number; w: number; h: number }): Promise<void> {
    this.sceneState.set('reading');
    this.status.set('Looking at where the video takes place…');
    // The AI watched the whole video: the setting it saw longest beats one frame's guess.
    const fromAi = this.breakdown() ? mainSetting(this.breakdown()!) : null;
    if (fromAi) {
      const preset = this.presets().find((p) => p.settingKey === fromAi.setting);
      this.useScene({
        available: true, setting: fromAi.setting, settingLabel: preset?.label ?? null,
        timeOfDay: preset?.defaultTimeOfDay ?? null, place: fromAi.place || null,
      }, 'the AI');
      return;
    }
    try {
      const video = this.source().nativeElement;
      // The people are blanked out with the browser's person mask, loaded here when the people
      // tracker did the following (it doesn't need the browser's models).
      await this.engine.load();
      await seekTo(video, Math.min(this.previewT(), Math.max(0, this.duration() - 0.05)));
      const frame = await blankedFrame(video, this.engine.detect(video, { mask: true, motion: false })?.mask ?? null, px);
      if (!frame) throw new Error('no frame');
      // The vision AI sometimes turns a request away when busy; one more try usually gets through.
      let scene: SceneSuggestion | null = null;
      for (let attempt = 0; attempt < 2 && !scene?.available; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 2500));
        const form = new FormData();
        form.append('frame', frame, 'scene.jpg');
        const res = await firstValueFrom(
          this.http.post<ApiResponse<SceneSuggestion>>(`${environment.apiUrl}/api/studio-vault/backgrounds/read-scene`, form),
        );
        scene = res.data ?? null;
      }
      this.scene.set(scene);
      if (!scene?.available || !scene.setting) throw new Error('unread');
      this.useScene({ ...scene, setting: scene.setting }, null);
    } catch {
      // Signed out, offline or no vision AI: the first Vault background, or the drawn room.
      this.sceneState.set('unavailable');
      this.useFirstBackdrop();
      this.genSetting.set(this.presets()[0]?.settingKey ?? '');
      this.step('scene', 'skip', 'Could not read the place; pick a background below');
    }
  }

  /** Puts the cast in the vault background for the scene's setting, or offers to create one. */
  private useScene(scene: SceneSuggestion & { readonly setting: string }, by: string | null): void {
    this.scene.set(scene);
    this.genSetting.set(scene.setting);
    this.genPlace.set(scene.place ?? '');
    const label = `${scene.settingLabel ?? scene.setting}${by ? ` (seen by ${by})` : ''}`;
    const best = this.backgroundOptions()[0];
    if (best?.match) {
      this.useBackdrop(best.background.assetId, false);
      this.sceneState.set('matched');
      this.step('scene', 'done', `${label}: using “${best.background.name}”`);
    } else {
      this.sceneState.set('missing');
      this.useFirstBackdrop();
      this.step('scene', 'done', `${label}: no background yet, create one below`);
    }
  }

  /** Tries reading the place again (after a sign-in, or when the vision AI was busy). */
  async rereadScene(): Promise<void> {
    if (this.busy() || this.sceneState() === 'reading') return;
    const video = this.source().nativeElement;
    await this.readScene(regionPixels(this.region(), video.videoWidth, video.videoHeight));
    await this.redrawPreview();
  }

  // ---- cast

  applyAutoCast(): void {
    // With the AI's reading, one character per real person (several tracks of one person share it).
    this.picks.set(this.castPeople());
    void this.redrawPreview();
  }

  /**
   * Who plays whom, by who they are (cartoon-roles.ts): the AI's reading of each person when there is
   * one (one character per real person), how tall they stand next to the others, and the place.
   */
  private castPeople(): CastPick[] {
    const tracks = this.tracks();
    const b = this.breakdown();
    const matches = this.matches();
    const heights = relativeHeights(tracks);
    const speech = new Map<number, number>();
    for (const s of b?.speech ?? []) speech.set(s.personId, (speech.get(s.personId) ?? 0) + (s.end - s.start));
    const groups = new Map<string, { trackIds: number[]; weight: number; firstT: number; personId: number | null; tall: boolean | null }>();
    for (const t of tracks) {
      const personId = b ? matches.get(t.id)?.personId ?? null : null;
      const key = personId === null ? `track:${t.id}` : `person:${personId}`;
      const g = groups.get(key) ?? { trackIds: [], weight: personId === null ? 0 : (speech.get(personId) ?? 0) * 0.5, firstT: t.firstT, personId, tall: heights.get(t.id) ?? null };
      g.trackIds.push(t.id);
      g.weight += t.screenTime;
      g.firstT = Math.min(g.firstT, t.firstT);
      g.tall ??= heights.get(t.id) ?? null;
      groups.set(key, g);
    }
    const people = [...groups.values()]
      .sort((x, y) => y.weight - x.weight || x.firstT - y.firstT)
      .map((g) => ({
        trackIds: g.trackIds,
        profile: personProfile(g.personId === null ? null : b?.people.find((p) => p.id === g.personId), g.tall),
      }));
    const scene = this.scene();
    const aiPlace = b ? mainSetting(b) : null;
    const place = [scene?.setting, scene?.settingLabel, scene?.place, aiPlace?.setting, aiPlace?.place].filter(Boolean).join(' ');
    const picks = castByRole(people, this.order(), this.characters(), place);
    return tracks.map((t) => picks.find((p) => p.trackId === t.id) ?? { trackId: t.id, characterId: null });
  }

  setPick(trackId: number, characterId: string | null): void {
    this.picks.set(recast(this.picks(), trackId, characterId || null));
    void this.redrawPreview();
  }

  openCast(): void {
    this.castQuery.set('');
    this.castOpen.set(true);
  }

  closeCast(): void {
    this.castOpen.set(false);
    void this.redrawPreview();
  }

  // ---- cut-aways

  private memeListLoaded = false;
  private memesSuggested = false;
  /** Set when the Effects library was opened in another tab: coming back re-reads the memes. */
  libraryOpened = false;

  /** Back from the Effects library tab: new memes and sounds show up, and picks already made stay. */
  onWindowFocus(): void {
    if (!this.libraryOpened || !this.memeListLoaded) return;
    this.libraryOpened = false;
    this.memeListLoaded = false;
    this.sounds.set([]);
    this.loadMemeList();
  }

  /**
   * The library's memes and laugh sounds, fetched once after the first analysis (for the cut-aways
   * and the laugh ending), and the app's suggestions from them.
   */
  private loadMemeList(): void {
    if (this.memeListLoaded) return;
    this.memeListLoaded = true;
    this.effects.list({ category: 'Reaction' }, true).subscribe({
      next: (list) => {
        const memes = list.filter((m) => m.kind === 'Image' || m.kind === 'Video');
        this.memes.set(memes);
        this.suggestedMemeId.set(suggestMeme(memes)?.id ?? null);
        // Cut-aways still on the plain scene get the suggested meme (the first time only: a scene
        // picked by hand stays when the list is read again).
        const meme = this.defaultCutaway();
        if (meme !== 'scene' && !this.memesSuggested) this.cutaways.update((list) => list.map((c) => (c.choice === 'scene' ? { ...c, choice: meme } : c)));
        this.memesSuggested = true;
        if (!this.laughMemeId() || !memes.some((m) => m.id === this.laughMemeId())) this.laughMemeId.set(suggestLaugh(memes)?.id ?? null);
        this.sounds.update((s) => [...s, ...list.filter((m) => m.kind === 'Audio')]);
        this.keepOrSuggestSound();
      },
      error: () => {
        this.memeListLoaded = false;
        this.memes.set([]);
      },
    });
    this.effects.list({ category: 'SoundEffect', kind: 'Audio' }, true).subscribe({
      next: (list) => {
        this.sounds.update((s) => [...s, ...list]);
        this.keepOrSuggestSound();
      },
      error: () => { /* no sound effects: the ending is silent over the original sound's end */ },
    });
  }

  /** Keeps the laugh sound already picked while it is still in the library, else suggests one. */
  private keepOrSuggestSound(): void {
    const id = this.laughSoundId();
    if (!id || !this.sounds().some((s) => s.id === id)) this.laughSoundId.set(suggestLaugh(this.sounds())?.id ?? null);
  }

  openMemePicker(target: number | 'ending' | 'add'): void {
    this.memeQuery.set('');
    this.memePage.set(0);
    this.memeUploadNote.set(null);
    this.memePicker.set(target);
  }

  /**
   * Adds memes (pictures, GIFs or clips) to the Effects library from the pop-up, without leaving the
   * page, so nothing done here is lost. Opened for a cut-away or the ending, the last one added is picked.
   */
  async addMemes(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length === 0 || this.memeUpload()) return;
    const usable = files.filter((f) => /^(image|video)\//.test(f.type));
    const skipped = files.length - usable.length;
    this.memeUploadNote.set(null);
    this.memeUpload.set({ done: 0, total: usable.length, percent: 0 });
    let last: EffectClip | null = null;
    const failed: string[] = [];
    for (const file of usable) {
      try {
        const meme = await firstValueFrom(this.effects.upload(
          { file, category: 'Reaction' },
          (percent) => this.memeUpload.update((u) => (u ? { ...u, percent } : u)),
        ));
        if (meme) {
          last = meme;
          this.memes.update((list) => [meme, ...list.filter((m) => m.id !== meme.id)]);
        }
      } catch (err) {
        failed.push(`${file.name}: ${(err as { error?: { message?: string } })?.error?.message ?? 'could not be added'}.`);
      }
      this.memeUpload.update((u) => (u ? { done: u.done + 1, total: u.total, percent: 0 } : u));
    }
    this.memeUpload.set(null);
    this.memeQuery.set('');
    this.memePage.set(0);
    const added = usable.length - failed.length;
    this.memeUploadNote.set([
      added ? `Added ${added} meme${added === 1 ? '' : 's'} to your library.` : '',
      skipped ? `${skipped} file${skipped === 1 ? ' is' : 's are'} not a picture or video.` : '',
      ...failed,
    ].filter(Boolean).join(' '));
    const target = this.memePicker();
    if (last && target !== null && target !== 'add') this.chooseMeme(last.id);
  }

  /** A pick in the meme pop-up: 'scene' (cut-aways), 'builtin' (ending), or a meme id. */
  chooseMeme(value: string): void {
    const target = this.memePicker();
    if (target === 'add') return;
    this.memePicker.set(null);
    if (target === 'ending') {
      this.laughMemeId.set(value === 'builtin' ? null : value);
      void this.previewEnding();
    } else if (target !== null) {
      this.setCutaway(target, value);
    }
  }

  /** What the pop-up has picked now, to mark it. */
  pickedInPicker(): string {
    const target = this.memePicker();
    if (target === 'ending') return this.laughMemeId() ?? 'builtin';
    const c = target === null || target === 'add' ? null : this.cutaways()[target];
    return c ? this.cutawayValue(c) : '';
  }

  /** Draws the laugh ending on the preview, as the render will end. */
  async previewEnding(): Promise<void> {
    if (this.phase() !== 'ready') return;
    await this.loadArt();
    const video = this.source().nativeElement;
    await seekTo(video, Math.max(0, this.duration() - 0.05));
    this.drawAt(video.currentTime);
    const ctx = this.stage().nativeElement.getContext('2d');
    if (ctx) drawLaughEnding(ctx, 1.2, this.endingPicture());
  }

  private endingPicture(): { picture: CanvasImageSource; width: number; height: number } | null {
    const media = this.laughMemeId() ? this.memeMedia.get(this.laughMemeId()!) : null;
    if (!media) return null;
    if (media.kind === 'image') return { picture: media.bitmap, width: media.bitmap.width, height: media.bitmap.height };
    return media.el.readyState >= 2 ? { picture: media.el, width: media.el.videoWidth, height: media.el.videoHeight } : null;
  }

  /** Plays the laugh ending after the video's last frame, while the recorder keeps going. */
  private async playEnding(sink: MediaStreamAudioDestinationNode | null): Promise<void> {
    const ctx = this.stage().nativeElement.getContext('2d');
    if (!ctx) return;
    const video = this.source().nativeElement;
    let seconds = LAUGH_SEC;
    const soundId = this.laughSoundId();
    if (soundId && this.audio) {
      try {
        const res = await fetch(this.effects.contentUrl(soundId), { cache: 'no-store' });
        if (res.ok) {
          const buffer = await this.audio.decodeAudioData(await res.arrayBuffer());
          const player = this.audio.createBufferSource();
          player.buffer = buffer;
          if (sink) player.connect(sink);
          player.connect(this.audio.destination);
          player.start();
          seconds = Math.max(LAUGH_SEC, Math.min(MAX_LAUGH_SEC, buffer.duration));
        }
      } catch {
        // No sound: the ending is still drawn.
      }
    }
    const media = this.laughMemeId() ? this.memeMedia.get(this.laughMemeId()!) : null;
    if (media?.kind === 'video') {
      media.el.currentTime = 0;
      void media.el.play().catch(() => undefined);
    }
    const end = Math.max(0, (video.duration || this.duration()) - 0.04);
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const t = (performance.now() - started) / 1000;
        this.drawAt(end);
        drawLaughEnding(ctx, t, this.endingPicture());
        if (t >= seconds || this.cancelled) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (media?.kind === 'video') media.el.pause();
  }

  setCutaway(index: number, value: string): void {
    const choice: CutawayChoice = value === 'scene' ? 'scene' : { memeId: value };
    this.cutaways.update((list) => list.map((c, i) => (i === index ? { ...c, choice } : c)));
    const c = this.cutaways()[index];
    if (c) this.setPreviewT((c.start + c.end) / 2);
  }

  showCutaway(c: Cutaway): void {
    this.setPreviewT((c.start + c.end) / 2);
  }

  // ---- background

  setBackground(mode: CartoonBackground): void {
    this.background.set(mode);
    void this.redrawPreview();
  }

  /** What a new cut-away shows: the suggested meme, or the cartoon scene when the library has none. */
  private defaultCutaway(): CutawayChoice {
    const id = this.suggestedMemeId();
    return id ? { memeId: id } : 'scene';
  }

  /** The top Vault background when none was picked yet; the drawn room stays when the Vault has none. */
  private useFirstBackdrop(): void {
    const first = this.backgroundOptions()[0];
    if (first && this.background() !== 'vault') this.useBackdrop(first.background.assetId, false);
  }

  useBackdrop(id: string, redraw = true): void {
    this.backdropId.set(id);
    this.background.set('vault');
    if (redraw) void this.redrawPreview();
  }

  openGenerate(): void {
    if (!this.genSetting()) this.genSetting.set(this.scene()?.setting ?? this.presets()[0]?.settingKey ?? '');
    this.genOpen.set(true);
  }

  /** Creates a 2D cartoon background in the Creative Vault with the image AI, and uses it. */
  async createSceneBackground(): Promise<void> {
    if (this.sceneState() === 'creating') return;
    const preset = this.presets().find((p) => p.settingKey === this.genSetting());
    const setting = preset?.settingKey ?? this.scene()?.setting ?? null;
    if (!setting) return;
    const scene: SceneSuggestion = {
      available: true,
      setting,
      settingLabel: preset?.label ?? this.scene()?.settingLabel ?? setting,
      timeOfDay: this.scene()?.setting === setting ? this.scene()?.timeOfDay ?? preset?.defaultTimeOfDay ?? null : preset?.defaultTimeOfDay ?? null,
      place: this.genPlace().trim().slice(0, 160) || null,
    };
    const before = this.sceneState();
    this.sceneState.set('creating');
    this.genOpen.set(false);
    this.error.set(null);
    const main = this.mainId() ? this.characterName(this.mainId()) : null;
    try {
      const created = await firstValueFrom(this.vault.generateBackground({
        name: backgroundName(scene, main),
        setting,
        timeOfDay: scene.timeOfDay ?? undefined,
        format: 'Vertical',
        moodTone: 'Comedy',
        prompt: backgroundPrompt(scene),
        negativePrompt: 'people, person, characters, animals, text, letters, watermark, logo, photo, 3D render',
      }));
      this.backgrounds.update((list) => [created, ...list]);
      this.sceneState.set('matched');
      this.useBackdrop(created.assetId);
    } catch (err: unknown) {
      this.sceneState.set(before === 'creating' ? 'missing' : before);
      this.error.set((err as { error?: { message?: string } })?.error?.message
        ?? 'Could not create the background. Image AI may not be set up (Admin → AI), or you are signed out.');
    }
  }

  // ---- preview and render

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
      await this.syncMemes(video.currentTime, true);
      this.drawAt(video.currentTime);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Could not draw the preview.');
    }
  }

  /** Plays the video once in real time, drawing the cartoon and recording it with the original sound, then saves it. */
  async render(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.error.set(null);
    this.resetResult();
    this.cancelled = false;
    this.castOpen.set(false);
    this.phase.set('rendering');
    this.progress.set(0);
    this.status.set('Rendering with the original sound… (it plays through once)');

    const video = this.source().nativeElement;
    const canvas = this.stage().nativeElement;
    let recorder: MediaRecorder | null = null;
    let sink: MediaStreamAudioDestinationNode | null = null;
    let handle = 0;
    // A hidden tab draws no frames, so the render (video, sound and recorder) waits until it is shown.
    let hideTimer = 0;
    const pauseHidden = () => {
      if (!document.hidden || !recorder || recorder.state !== 'recording') return;
      video.pause();
      recorder.pause();
      this.status.set('Paused while this tab is hidden. Come back to carry on rendering.');
    };
    const onVisibility = () => {
      clearTimeout(hideTimer);
      if (!recorder || recorder.state === 'inactive') return;
      if (document.hidden) {
        hideTimer = window.setTimeout(pauseHidden, HIDDEN_PAUSE_MS);
      } else if (recorder.state === 'paused') {
        recorder.resume();
        void video.play().catch(() => undefined);
        this.status.set('Rendering with the original sound… (it plays through once)');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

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
          void this.syncMemes(video.currentTime, false);
          this.drawAt(video.currentTime);
          if (video.duration) {
            this.progress.set(Math.min(1, video.currentTime / video.duration));
            this.timeLeft.set(timeLeftText(Math.max(0, video.duration - video.currentTime) + (this.laughEnding() ? LAUGH_SEC : 0)));
          }
          handle = requestAnimationFrame(tick);
        };
        video.play().then(() => (handle = requestAnimationFrame(tick)), (err: unknown) => {
          video.removeEventListener('ended', finish);
          reject(err instanceof Error ? err : new Error('The video could not be played.'));
        });
      });

      if (this.laughEnding() && !this.cancelled) {
        this.status.set('Adding the laugh ending…');
        await this.playEnding(sink);
      }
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
      this.status.set('Done! Saving it to My cartoons…');
      await this.save();
    } catch (err) {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      this.phase.set('ready');
      this.error.set(err instanceof Error ? err.message : 'Rendering failed.');
    } finally {
      cancelAnimationFrame(handle);
      clearTimeout(hideTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const m of this.memeMedia.values()) if (m.kind === 'video') m.el.pause();
      if (sink && this.audioSource) {
        try { this.audioSource.disconnect(); } catch { /* already disconnected */ }
      }
      video.muted = true;
    }
  }

  backToCast(): void {
    this.resetResult();
    this.phase.set('ready');
    this.wizard.set('cast');
    void this.redrawPreview();
  }

  /** Saves the render to the Studio (as an MP4, in My cartoons) and, when ticked, queues it in the channel's Auto-Post. */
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
      form.append('source', 'video-cartoon');
      const channelId = this.channelId();
      if (channelId) form.append('targetChannelId', channelId);

      const res = await firstValueFrom(
        this.http.post<ApiResponse<MotionCopyExportResponse>>(`${environment.apiUrl}/api/motion-copy/export`, form),
      );
      const data = res.data;
      if (!data) throw new Error('The server did not confirm the save.');
      this.exported.set(`Saved to My cartoons as a ${data.width}×${data.height} MP4 (${Math.round(data.durationSeconds)}s)`
        + (data.automationPostId ? ' and queued in Auto-Post.' : '.'));
      this.status.set('Done!');
      void this.loadLibrary();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message
        ?? 'Could not save it to My cartoons. Make sure you are signed in, then press Save.';
      this.error.set(msg);
    } finally {
      this.exporting.set(false);
    }
  }

  // ---- library

  isJobRendering(job: RenderJob): boolean {
    if (job.hasOutput) return false;
    const st = (job.status || '').toLowerCase();
    return st === 'running' || st === 'queued' || st === 'pending' || st === 'processing' || st === 'rendering';
  }

  onLibQueryChange(query: string): void {
    this.libQuery.set(query);
    this.libPage.set(1);
  }

  onLibChipChange(chip: string): void {
    if (chip === 'all' || chip === 'ready' || chip === 'rendering' || chip === 'marked') {
      this.libChip.set(chip);
      this.libPage.set(1);
    }
  }

  onLibSortChange(sort: string): void {
    if (sort === 'newest' || sort === 'oldest' || sort === 'title') {
      this.libSort.set(sort);
      this.libPage.set(1);
    }
  }

  onLibPageChange(page: number): void {
    this.libPage.set(page);
  }

  onLibPageSizeChange(size: number): void {
    this.libPageSize.set(size);
    this.libPage.set(1);
  }

  resetLibraryFilters(): void {
    this.libQuery.set('');
    this.libChip.set('all');
    this.libPage.set(1);
  }

  async loadLibrary(): Promise<void> {
    this.libraryLoading.set(true);
    this.libraryError.set(null);
    try {
      const projects = await firstValueFrom(this.api.listProjects());
      const project = projects.find((p) => p.name === LIBRARY_PROJECT);
      if (!project) {
        this.library.set([]);
        return;
      }
      const jobs = await firstValueFrom(this.api.listJobs(project.id));
      this.library.set(jobs
        .filter((j) => j.hasOutput || this.isJobRendering(j))
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')));
    } catch {
      this.libraryError.set('Sign in to see your saved cartoons.');
    } finally {
      this.libraryLoading.set(false);
    }
  }

  async confirmDelete(): Promise<void> {
    const job = this.deleting();
    if (!job) return;
    this.deleteBusy.set(true);
    try {
      await firstValueFrom(this.api.bulkDeleteJobs([job.jobId]));
      this.library.update((list) => list.filter((j) => j.jobId !== job.jobId));
      this.deleting.set(null);
    } catch {
      this.libraryError.set('Could not delete that cartoon.');
    } finally {
      this.deleteBusy.set(false);
    }
  }

  // ---- drawing

  private drawAt(t: number): void {
    const canvas = this.stage().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const video = this.source().nativeElement;
    const backdropId = this.backdropId();
    drawCartoonFrame({
      ctx,
      video,
      t,
      tracks: this.tracks(),
      picks: this.picks(),
      art: this.art,
      background: this.background(),
      backdrop: backdropId ? this.backdrops.get(backdropId) ?? null : null,
      banner: this.showBanner() ? { title: this.title(), tagline: this.tagline() } : null,
      region: regionPixels(this.region(), video.videoWidth || OUT_W, video.videoHeight || OUT_H),
      cutaway: this.cutawayPicture(t),
      direction: this.direction(),
      artFacing: this.artFacing(),
    });
  }

  /** What a cut-away at time t shows instead of the cartoon, or null for the cartoon. */
  private cutawayPicture(t: number): CutawayPicture | null {
    const c = cutawayAt(this.cutaways(), t);
    if (!c || c.choice === 'scene') return null;
    const media = this.memeMedia.get(c.choice.memeId);
    if (!media) return null;
    if (media.kind === 'image') return { picture: media.bitmap, width: media.bitmap.width, height: media.bitmap.height };
    return media.el.readyState >= 2 ? { picture: media.el, width: media.el.videoWidth, height: media.el.videoHeight } : null;
  }

  /**
   * Keeps meme clips in step with the cut-aways: each plays from its start while its cut-away
   * shows. `exact` seeks and waits (for the still preview); during a render a clip just plays.
   */
  private async syncMemes(t: number, exact: boolean): Promise<void> {
    const now = cutawayAt(this.cutaways(), t);
    const id = now && typeof now.choice === 'object' ? now.choice.memeId : null;
    for (const [memeId, media] of this.memeMedia) {
      if (media.kind !== 'video') continue;
      const el = media.el;
      if (memeId !== id || !now) {
        if (!el.paused) el.pause();
        continue;
      }
      const want = el.duration ? (t - now.start) % el.duration : 0;
      if (exact) {
        el.pause();
        await seekTo(el, want);
      } else {
        if (Math.abs(el.currentTime - want) > 0.35) el.currentTime = want;
        if (el.paused) void el.play().catch(() => undefined);
      }
    }
  }

  /** Loads the memes the cut-aways use (once each), as pictures or muted clips. */
  private async loadMemes(): Promise<void> {
    const ids = new Set(this.cutaways().flatMap((c) => (typeof c.choice === 'object' ? [c.choice.memeId] : [])));
    if (this.laughEnding() && this.laughMemeId()) ids.add(this.laughMemeId()!);
    for (const id of ids) {
      if (this.memeMedia.has(id)) continue;
      const meme = this.memes().find((m) => m.id === id);
      if (!meme) continue;
      try {
        // Fetched as a blob, so drawing it keeps the canvas readable for recording.
        const res = await fetch(this.effects.contentUrl(meme.id), { cache: 'no-store' });
        if (!res.ok) continue;
        const blob = await res.blob();
        if (meme.kind === 'Image') {
          this.memeMedia.set(meme.id, { kind: 'image', bitmap: await createImageBitmap(blob) });
        } else {
          const url = URL.createObjectURL(blob);
          const el = document.createElement('video');
          el.muted = true;
          el.playsInline = true;
          el.loop = true;
          el.preload = 'auto';
          el.src = url;
          await new Promise<void>((resolve, reject) => {
            el.onloadeddata = () => resolve();
            el.onerror = () => reject(new Error('meme'));
          });
          this.memeMedia.set(meme.id, { kind: 'video', el, url });
        }
      } catch {
        // A meme that can't be loaded: that cut-away keeps the original clip (the ending, its burst).
      }
    }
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
      let figure: CharacterFigure | null = null;
      // Layered parts from the Vault make a puppet; without them the picture is rigged as a mesh.
      if (c.puppetViews?.length) {
        try {
          await this.engine.loadMotion();
          const puppet = await loadPuppet(c.puppetViews, (url) => this.bitmap(url), this.engine);
          if (puppet) figure = { rig: null, eyes: null, puppet };
        } catch {
          figure = null;
        }
      }
      // No saved parts: the picture is cut into parts here, the same cut the Vault makes.
      if (!figure && base) {
        try {
          await this.engine.loadMotion();
          const picture = cutCanvas(base);
          const cut = cutPuppet(picture, closed && open ? cutCanvas(open, picture) : null, this.engine);
          if (cut) figure = { rig: null, eyes: null, puppet: { views: new Map([['front', viewOfCut('front', cut)]]) } };
        } catch {
          figure = null;
        }
      }
      // Only when no body can be cut into parts: the picture bends as one mesh.
      if (!figure && base) {
        try {
          await this.engine.loadMotion();
          figure = rigCharacter(base, closed && open ? open : null, this.engine, OUT_W, OUT_H);
        } catch {
          figure = null;
        }
      }
      this.art.set(id, { closed, open, figure, seed: this.art.size + 1, outfit: cleanOutfit(c.outfit) });
    }
    this.riggedCount.set([...wanted].filter((id) => this.art.get(id)?.figure?.rig || this.art.get(id)?.figure?.puppet).length);
    await this.loadMemes();
    const bg = this.chosenBackground();
    if (this.background() === 'vault' && bg && !this.backdrops.has(bg.assetId)) {
      const bitmap = await this.bitmap(bg.url);
      if (bitmap) this.backdrops.set(bg.assetId, bitmap);
    }
  }

  /**
   * Loads a picture as a CORS request, so the canvas stays readable for recording. Character
   * pictures (`cutOut`) generated on white get that white made transparent.
   *
   * The signed link carries its own media ticket. It bypasses the browser cache: the same picture
   * shown as a thumbnail was cached without CORS headers, and reusing that copy fails the request.
   */
  private async bitmap(url: string | null, cutOut = false): Promise<ImageBitmap | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    try {
      const res = await fetch(signed, { cache: 'no-store' });
      if (!res.ok) return null;
      const blob = await res.blob();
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

/** A cut's part pictures as PNGs, keyed by part id, for the Vault. */
async function partBlobs(cut: PuppetCut): Promise<Map<string, Blob>> {
  const out = new Map<string, Blob>();
  for (const layer of cut.layers) out.set(layer.id, await layerPng(layer));
  return out;
}
