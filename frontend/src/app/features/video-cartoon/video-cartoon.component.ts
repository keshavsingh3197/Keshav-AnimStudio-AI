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
import { CastPick, castOrder, recast } from './cartoon-cast';
import { cutOutWhite, hasWhiteBackdrop } from './cartoon-cutout';
import { Cutaway, CutawayChoice } from './cartoon-cutaway';
import { castByRole, personProfile } from './cartoon-roles';
import { cleanOutfit } from './cartoon-wardrobe';
import { CartoonBackground, CharacterArt, CutawayPicture, StageCharacter, drawCartoonFrame } from './cartoon-draw';
import { titleFromFileName } from './cartoon-layout';
import { HIDDEN_PAUSE_MS, mono, seekTo, sliceSeconds, timeLeftText } from './cartoon-media';
import { LAUGH_SEC, drawLaughEnding } from './cartoon-ending';
import { pageOf, suggestLaugh, suggestMeme, tidyName } from './cartoon-picks';
import { CartoonDraft, clearDraft, loadDraft, loadDraftVideo, saveDraft, savedAgo, videoTag } from './cartoon-draft';
import { PuppetCut, cutCanvas, cutPuppet, layerPng, layoutOfCut, viewOfCut } from './cartoon-puppet-auto';
import { disposePuppet, loadPuppet } from './cartoon-puppet-load';
import { CharacterFigure, disposeFigure, rigCharacter } from './cartoon-rig';
import { SceneSuggestion, backgroundName, backgroundPrompt, rankBackgrounds } from './cartoon-scene';
import {
  CartoonScript, EMOTIONS, GEMINI_VOICES, GESTURES, Gesture, ScriptLine, ScriptPerson, Timeline, VoiceMode, chunkKey,
  defaultVoices, editLine, estimatedLengths, hasNoWords, moveLine, newLine, originalTimeline, paceSeconds, removeLine, scriptFromBreakdown,
  speakChunks, splitBySilence, spokenTimeline, tunedTimeline,
} from './cartoon-script';
import { VideoBreakdown, VideoUnderstanding, mainSetting, readBreakdown, speakingTime } from './cartoon-understand';
import { loudness, mouthFromLoudness } from './cartoon-voice';

interface MotionCopyExportResponse {
  renderJobId: string;
  projectId: string;
  automationPostId: string | null;
  width: number;
  height: number;
  durationSeconds: number;
}

type Phase = 'idle' | 'analysing' | 'ready' | 'rendering' | 'done';
/** The Create steps, one shown at a time. */
export type WizardStep = 'upload' | 'script' | 'cast' | 'look' | 'finish';
type View = 'create' | 'library';
type SceneState = 'idle' | 'matched' | 'missing' | 'unavailable' | 'creating';
type StepState = 'wait' | 'run' | 'done' | 'skip';

/** A cut-away of the script (nobody of the cast in it) and what it shows; its times are the video's. */
export interface CutawayPlan extends Cutaway {
  readonly choice: CutawayChoice;
}

/** A loaded library meme: a picture, or a muted video element played along. */
type MemeMedia = { readonly kind: 'image'; readonly bitmap: ImageBitmap } | { readonly kind: 'video'; readonly el: HTMLVideoElement; readonly url: string };

interface Step {
  readonly key: 'read' | 'script' | 'cast' | 'scene';
  readonly label: string;
  readonly state: StepState;
  readonly note?: string;
}

/** The cartoon's sound, ready to play: one buffer, the timeline it was laid out on, and when a mouth is open. */
interface PreparedSound {
  /** What it was made from (soundKey): when the script or voices change, it is made again. */
  readonly key: string;
  readonly buffer: AudioBuffer;
  readonly timeline: Timeline;
  /** Mouth open per HOP, from the sound's loudness. */
  readonly mouth: readonly boolean[];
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
/** Browser-only preferences: that the user may send their videos to the AI, and the voice picked per character. */
const RIGHTS_PREF_KEY = 'vc-ai-read';
const AUTO_PREF_KEY = 'vc-auto';
const VOICES_PREF_KEY = 'vc-voices';
/** What the server reads (VideoUnderstandingService): longer or larger videos are not sent. */
const MAX_AI_SECONDS = 600;
const MAX_AI_BYTES = 150 * 1024 * 1024;
/** Lines the server rewrites at once (CartoonScriptRules.MaxRewriteLines). */
const MAX_REWRITE_LINES = 120;
const LINE_MAX = 300;
const SCRIPT_API = `${environment.apiUrl}/api/video-cartoon/script`;

function aiProblemText(problem: string | null): string {
  switch (problem) {
    case 'not-configured': return 'No AI video reader is set up. Add a Gemini key in AI settings.';
    case 'busy': return 'The AI is busy (rate limit). Try again in a few minutes.';
    case 'unreadable': return 'The AI answered, but its answer could not be used.';
    default: return 'The AI could not read this video.';
  }
}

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

/** The voices picked per character before (only known Gemini voices are kept). */
function loadVoices(): Map<string, string> {
  try {
    const raw: unknown = JSON.parse(loadPref(VOICES_PREF_KEY) ?? '{}');
    if (typeof raw !== 'object' || raw === null) return new Map();
    return new Map(Object.entries(raw).filter((e): e is [string, string] =>
      typeof e[1] === 'string' && GEMINI_VOICES.some((v) => v.id === e[1])));
  } catch {
    return new Map();
  }
}

async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const STEPS: readonly Step[] = [
  { key: 'read', label: 'Watch and listen to the video with AI', state: 'wait' },
  { key: 'script', label: 'Write the script: who says what, how, and to whom', state: 'wait' },
  { key: 'scene', label: 'Find the place and a background for it', state: 'wait' },
  { key: 'cast', label: 'Cast your characters and their voices', state: 'wait' },
];

/**
 * Video → Cartoon: upload a video, the AI watches and listens to it and writes down its script
 * (who is in it, who says which line, how, and to whom), and the channel's cartoon cast acts that
 * script from scratch: the speaker talks and gestures, the others turn to them. Nothing of the
 * footage's picture or movement is copied. The voices are new Gemini voices (the video's words, or
 * the same story in new words) or, for a video the user owns, its own sound.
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
    { key: 'script', label: 'Script' },
    { key: 'cast', label: 'Cast & voices' },
    { key: 'look', label: 'Background' },
    { key: 'finish', label: 'Finish' },
  ];
  readonly wizardIndex = computed(() => this.wizardSteps.findIndex((w) => w.key === this.wizard()));

  readonly gestures = GESTURES;
  readonly emotions = EMOTIONS.filter((e) => e !== 'unknown');
  readonly geminiVoices = GEMINI_VOICES;
  readonly lineMax = LINE_MAX;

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
  readonly timeLeft = signal('');
  readonly fileName = signal<string | null>(null);
  readonly dragging = signal(false);

  /** The script the cartoon is acted from, as edited. */
  readonly script = signal<CartoonScript | null>(null);
  /** The script as the AI heard it, to go back to after a rewrite. */
  readonly heard = signal<CartoonScript | null>(null);
  /** Who plays whom: `trackId` is the script person's id. */
  readonly picks = signal<CastPick[]>([]);
  readonly castOpen = signal(false);
  readonly castQuery = signal('');
  readonly videoDuration = signal(0);
  readonly previewT = signal(0);

  /** Where the voices come from (per video). */
  readonly voiceMode = signal<VoiceMode>('tune');
  /** After reading a video, make the voices and render the cartoon without waiting for clicks (kept in this browser). */
  readonly autoMake = signal(loadPref(AUTO_PREF_KEY) !== '0');
  /** Why the video's own sound was picked for the user, shown with the voice choice. */
  readonly modeNote = signal<string | null>(null);
  /** Voices the user picked, by character id (kept in this browser) or `person:<id>` for an uncast person. */
  readonly keptVoices = signal<ReadonlyMap<string, string>>(loadVoices());
  readonly rewriting = signal(false);
  /** The sound made for the current script and voices; stale (unused) once they change. */
  readonly sound = signal<PreparedSound | null>(null);
  readonly makingSound = signal(false);
  readonly playing = signal(false);

  /** Cut-aways, in the order of `script.breaks`. */
  readonly cutaways = signal<CutawayPlan[]>([]);
  /** Library memes for cut-aways (pictures and clips) and the laugh ending. */
  readonly memes = signal<EffectClip[]>([]);
  /** Library laugh sounds for the ending. */
  readonly sounds = signal<EffectClip[]>([]);
  readonly suggestedMemeId = signal<string | null>(null);
  /** End with a few seconds of laughter (a comedy must), with a library meme or the built-in burst. */
  readonly laughEnding = signal(true);
  /** Null: the built-in "HA HA HA" burst. */
  readonly laughMemeId = signal<string | null>(null);
  readonly laughSoundId = signal<string | null>(null);
  /** The meme pop-up: a cut-away's index, the laugh ending, or just adding memes. */
  readonly memePicker = signal<number | 'ending' | 'add' | null>(null);
  readonly memeUpload = signal<{ done: number; total: number; percent: number } | null>(null);
  readonly memeUploadNote = signal<string | null>(null);
  readonly memeQuery = signal('');
  readonly memePage = signal(0);
  readonly memePageData = computed(() => pageOf(this.memes(), this.memeQuery(), this.memePage(), MEMES_PER_PAGE));

  readonly bgBrowseOpen = signal(false);
  readonly bgQuickQuery = signal('');
  readonly bgQuery = signal('');
  readonly bgPage = signal(0);

  readonly background = signal<CartoonBackground>('studio');
  readonly backdropId = signal<string | null>(null);
  readonly showBanner = signal(true);
  readonly title = signal('');
  readonly tagline = signal(DEFAULT_TAGLINE);

  readonly scene = signal<SceneSuggestion | null>(null);
  readonly sceneState = signal<SceneState>('idle');
  readonly genOpen = signal(false);
  readonly genSetting = signal('');
  readonly genPlace = signal('');

  /** The user said they own the videos they send (or have the rights to have them analysed); remembered here. */
  readonly rightsOk = signal(loadPref(RIGHTS_PREF_KEY) === '1');
  readonly aiAvailable = signal<boolean | null>(null);
  readonly aiSource = signal<'file' | 'youtube'>('file');
  readonly youtubeUrl = signal('');
  readonly understanding = signal<VideoUnderstanding | null>(null);
  readonly breakdown = signal<VideoBreakdown | null>(null);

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
  readonly busy = computed(() => this.phase() === 'analysing' || this.phase() === 'rendering' || this.playing() || this.makingSound());
  readonly hasResult = computed(() => !!this.script());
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

  /** How long each person speaks in the video, seconds. */
  readonly speaks = computed(() => (this.breakdown() ? speakingTime(this.breakdown()!) : new Map<number, number>()));

  /** A voice for everyone in the script: by their character (its card's age and gender), or by the person. */
  readonly voices = computed(() => {
    const s = this.script();
    if (!s) return new Map<string, string>();
    return defaultVoices(s.people.map((p) => {
      const c = this.character(this.pickFor(p.id) || null);
      return { id: this.voiceKey(p.id), age: c?.age ?? null, gender: c?.gender ?? null, ageGroup: p.ageGroup };
    }), this.keptVoices());
  });

  /** What the sound is made from: the video's own sound, or the spoken chunks with their voices. */
  readonly soundKey = computed(() => {
    const s = this.script();
    if (!s) return '';
    const mode = this.voiceMode();
    if (mode === 'original') return 'original';
    const paced = mode === 'tune';
    return `${mode}:` + speakChunks(s.lines).map((chunk) => chunkKey(chunk, (sp) => this.voiceOf(sp), paced)).join('\n--\n');
  });
  readonly soundReady = computed(() => !!this.sound() && this.sound()!.key === this.soundKey());

  /** The cartoon's clock: the made sound's, or (before it is made) the lines' times or an estimate of them. */
  readonly timeline = computed<Timeline | null>(() => {
    const s = this.script();
    if (!s) return null;
    const made = this.sound();
    if (made && made.key === this.soundKey()) return made.timeline;
    const mode = this.voiceMode();
    if (mode === 'original') return originalTimeline(s);
    return mode === 'tune' ? tunedTimeline(s, estimatedLengths(s.lines)) : spokenTimeline(s, estimatedLengths(s.lines));
  });
  readonly duration = computed(() => this.timeline()?.duration ?? 0);
  /** Each line's start on the cartoon's clock, by line id. */
  readonly lineStarts = computed(() => new Map((this.timeline()?.lines ?? []).map((l) => [l.line.id, l.start])));
  readonly wordless = computed(() => (this.script()?.lines ?? []).filter((l) => !l.text.trim()).length);

  private videoUrl: string | null = null;
  private file: File | null = null;
  private recordedBlob: Blob | null = null;
  private readonly art = new Map<string, CharacterArt>();
  private readonly backdrops = new Map<string, ImageBitmap>();
  private readonly memeMedia = new Map<string, MemeMedia>();
  /** Gemini speech already made, by chunkKey: the same lines in the same voices are not asked for again. */
  private readonly speechCache = new Map<string, AudioBuffer>();
  private cancelled = false;
  private aiToken = 0;
  private audio: AudioContext | null = null;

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
    // Saves the work as it changes (a moment after the last change), once a video has been read.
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

  /** Everything to keep, read from the signals (so the save effect re-runs when any changes); null before a reading. */
  private draftSnapshot(): CartoonDraft | null {
    const phase = this.phase();
    const script = this.script();
    if ((phase !== 'ready' && phase !== 'done') || !script) return null;
    const file = untracked(() => this.file);
    if (!file) return null;
    return {
      version: 2,
      savedAt: 0,
      fileName: this.fileName() ?? file.name,
      videoTag: videoTag(file),
      duration: this.videoDuration(),
      breakdown: this.breakdown(),
      script,
      heard: this.heard(),
      voiceMode: this.voiceMode(),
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

  /** Carries on with the saved draft: its video, script, cast and choices, at the step it was left on. */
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
      this.resetResult();
      this.sound.set(null);
      this.speechCache.clear();
      const video = this.source().nativeElement;
      video.src = this.videoUrl;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('The saved video could not be read. Upload it again.'));
      });
      this.fileName.set(d.fileName);
      this.videoDuration.set(d.duration || video.duration || 0);
      this.breakdown.set(d.breakdown as VideoBreakdown | null);
      this.script.set(d.script as CartoonScript);
      this.heard.set((d.heard as CartoonScript | null) ?? (d.script as CartoonScript));
      this.voiceMode.set(d.voiceMode as VoiceMode);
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
      this.steps.set(STEPS.map((s) => ({ ...s, state: 'done' as StepState })));
      // The cut-away and ending picks are the draft's: the library's suggestions don't replace them.
      this.memesSuggested = true;
      this.phase.set('ready');
      this.status.set(`Carried on from your draft (saved ${savedAgo(d.savedAt)}).`);
      this.draft.set(null);
      this.loadMemeList();
      const step = d.wizard as WizardStep;
      this.wizard.set(this.wizardSteps.some((w) => w.key === step) && step !== 'upload' ? step : 'script');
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

  /** The character playing a script person, or '' when none. */
  pickFor(personId: number): string {
    return this.picks().find((p) => p.trackId === personId)?.characterId ?? '';
  }

  person(id: number | null): ScriptPerson | null {
    return id === null ? null : this.script()?.people.find((p) => p.id === id) ?? null;
  }

  /** How a person is named in the script: their character's name, else the AI's label. */
  who(id: number | null): string {
    const p = this.person(id);
    if (!p) return 'Nobody';
    const c = this.character(this.pickFor(p.id) || null);
    return c ? c.name : p.label;
  }

  side(p: ScriptPerson): string {
    return p.position === 'centre' ? 'centre' : p.position;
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
    if (this.script()) this.applyAutoCast();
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
    this.resetResult();
    this.wizard.set('upload');
    // Browsers start sound only from a click: unlock it now, so the automatic render can play later.
    if (this.autoMake()) {
      this.audio ??= new AudioContext();
      void this.audio.resume();
    }
    void this.analyse();
  }

  /** Whether a read video is voiced and rendered by itself; remembered in this browser. */
  setAutoMake(on: boolean): void {
    this.autoMake.set(on);
    savePref(AUTO_PREF_KEY, on ? '1' : '0');
  }

  /** Voices, then the render, with nothing to click: what "make it by itself" does after a video is read. */
  async makeAll(): Promise<void> {
    if (this.phase() !== 'ready' || this.busy()) return;
    if (this.voiceMode() !== 'original' && speakChunks(this.script()?.lines ?? []).length === 0) {
      this.status.set('The script has no words yet. Write the lines, then render.');
      return;
    }
    this.wizard.set('finish');
    await this.render();
  }

  /** The rights confirmation, remembered in this browser; ticking it reads a video already chosen. */
  setRightsOk(on: boolean): void {
    this.rightsOk.set(on);
    savePref(RIGHTS_PREF_KEY, on ? '1' : '0');
    if (on && this.file && !this.script() && this.phase() === 'idle') {
      if (this.autoMake()) {
        this.audio ??= new AudioContext();
        void this.audio.resume();
      }
      void this.analyse();
    }
  }

  // ---- reading the video

  private step(key: Step['key'], state: StepState, note?: string): void {
    this.steps.update((list) => list.map((s) => (s.key === key ? { ...s, state, note } : s)));
  }

  /**
   * The AI watches and listens to the whole video and writes down its script: who is in it, every
   * line with its words, how it is said and to whom, and the cut-aways. Then the place is found and
   * the channel's characters are cast, all by themselves.
   */
  async analyse(): Promise<void> {
    if (!this.videoUrl || this.busy()) return;
    if (!this.rightsOk()) {
      this.error.set('Tick the box above first: the AI watches the video to write its script.');
      return;
    }
    this.error.set(null);
    this.phase.set('analysing');
    this.steps.set([...STEPS]);
    this.progress.set(0);
    this.script.set(null);
    this.heard.set(null);
    this.breakdown.set(null);
    this.understanding.set(null);
    this.picks.set([]);
    this.cutaways.set([]);
    this.scene.set(null);
    this.sceneState.set('idle');
    this.sound.set(null);
    this.speechCache.clear();
    this.voiceMode.set('tune');
    this.modeNote.set(null);
    this.cancelled = false;
    const token = ++this.aiToken;

    try {
      const video = this.source().nativeElement;
      video.src = this.videoUrl;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('This video could not be read. Try an MP4 or WebM file.'));
      });
      this.videoDuration.set(video.duration || 0);

      this.step('read', 'run', this.aiSource() === 'youtube' ? 'Gemini is watching the YouTube link' : 'Gemini is watching the video');
      this.status.set('Gemini is watching and listening to the video… (usually under a minute)');
      const b = await this.readVideo();
      if (token !== this.aiToken) return;
      if (this.cancelled) {
        this.phase.set('idle');
        this.status.set('Stopped.');
        return;
      }
      const script = scriptFromBreakdown(b);
      if (script.people.length === 0) throw new Error('The AI found nobody in this video. Use one with people talking.');
      this.breakdown.set(b);
      this.script.set(script);
      this.heard.set(script);
      this.step('read', 'done', `${b.people.length} ${b.people.length === 1 ? 'person' : 'people'}, ${b.speech.length} lines${this.understanding()?.fromCache ? ' (saved reading, nothing sent)' : ''}`);
      const words = script.lines.filter((l) => l.text.trim()).length;
      this.step('script', 'done', `${script.lines.length} lines (${words} with words) between ${script.people.length} ${script.people.length === 1 ? 'person' : 'people'}${script.breaks.length ? `, ${script.breaks.length} cut-away${script.breaks.length === 1 ? '' : 's'}` : ''}`);

      this.cutaways.set(script.breaks.map((x) => ({ start: x.start, end: x.end, choice: this.defaultCutaway() })));
      this.loadMemeList();

      this.step('scene', 'run');
      this.readScene();

      this.applyAutoCast();
      this.step('cast', 'done', `${this.characterName(this.mainId())} plays the main role; each gets a voice`);
      if (hasNoWords(script) && this.aiSource() === 'file') {
        this.voiceMode.set('original');
        this.modeNote.set('The AI heard who speaks when but could not make out the words, so the cartoon uses the video\'s own sound. Type the lines below to use AI voices instead.');
      }
      this.phase.set('ready');
      this.status.set('Ready. Check the script, the cast and their voices, then render.');
      this.wizard.set('script');
      this.previewT.set(Math.min(this.duration(), (this.timeline()?.lines[0]?.start ?? 0) + 0.3));
      await this.redrawPreview();
      if (this.autoMake() && token === this.aiToken && !this.cancelled) await this.makeAll();
    } catch (err) {
      if (token !== this.aiToken) return;
      this.phase.set('idle');
      this.step('read', 'skip', err instanceof Error ? err.message : undefined);
      this.error.set(this.apiMessage(err, 'The video could not be read.'));
    }
  }

  /** The AI's reading of the current video (a saved one when it was read before). Throws with a message. */
  private async readVideo(): Promise<VideoBreakdown> {
    if (this.aiAvailable() === false) throw new Error('No AI video reader is set up. Add a Gemini key in AI settings, or sign in.');
    const res = await this.fetchUnderstanding();
    const b = res?.available ? readBreakdown(res.breakdown) : null;
    if (!res || !b) throw new Error(aiProblemText(res?.problem ?? null));
    this.understanding.set(res);
    return b;
  }

  private async fetchUnderstanding(): Promise<VideoUnderstanding | null> {
    const base = `${environment.apiUrl}/api/video-cartoon/understanding`;
    const duration = this.videoDuration() > 0 ? Math.round(this.videoDuration() * 100) / 100 : null;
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

  /** A message for the user from a failed request: sign in, slow down, or what the server said. */
  private apiMessage(err: unknown, fallback: string): string {
    if (err instanceof ApiFailure) {
      if (err.status === 401 || err.status === 403) return 'Sign in first.';
      if (err.status === 429) return 'Too many AI requests this hour; try again later.';
      return err.message || fallback;
    }
    const api = (err as { error?: { message?: string } })?.error?.message;
    return api ?? (err instanceof Error && err.message ? err.message : fallback);
  }

  // ---- the script

  private changeScript(change: (s: CartoonScript) => CartoonScript): void {
    const s = this.script();
    if (!s || this.busy()) return;
    this.script.set(change(s));
  }

  setLineText(id: string, text: string): void {
    this.changeScript((s) => editLine(s, id, { text: (text ?? '').slice(0, LINE_MAX) }));
  }

  setLineSpeaker(id: string, value: string): void {
    const speaker = Number(value);
    if (!this.person(speaker)) return;
    this.changeScript((s) => editLine(s, id, { speaker, to: s.lines.find((l) => l.id === id)?.to === speaker ? null : s.lines.find((l) => l.id === id)?.to ?? null }));
    void this.redrawPreview();
  }

  setLineTo(id: string, value: string): void {
    const to = value === '' ? null : Number(value);
    if (to !== null && !this.person(to)) return;
    this.changeScript((s) => editLine(s, id, { to }));
    void this.redrawPreview();
  }

  setLineEmotion(id: string, value: string): void {
    if (!EMOTIONS.includes(value)) return;
    this.changeScript((s) => editLine(s, id, { emotion: value }));
  }

  setLineGesture(id: string, value: string): void {
    if (!(GESTURES as readonly string[]).includes(value)) return;
    this.changeScript((s) => editLine(s, id, { gesture: value as Gesture }));
    void this.redrawPreview();
  }

  /** A new line after `after` (at the end when null), said by whoever did not say that one. */
  addLine(after: string | null): void {
    const s = this.script();
    if (!s || s.people.length === 0) return;
    const prev = s.lines.find((l) => l.id === after) ?? s.lines[s.lines.length - 1];
    const speaker = s.people.find((p) => p.id !== prev?.speaker)?.id ?? s.people[0].id;
    this.changeScript((x) => newLine(x, speaker, after));
  }

  deleteLine(id: string): void {
    this.changeScript((s) => removeLine(s, id));
  }

  shiftLine(id: string, by: -1 | 1): void {
    this.changeScript((s) => moveLine(s, id, by));
  }

  /** Shows the moment a line is said. */
  showLine(line: ScriptLine): void {
    const start = this.lineStarts().get(line.id);
    if (start !== undefined) this.setPreviewT(start + 0.2);
  }

  /** Where the voices come from. New words are written by the AI the first time they are asked for. */
  async setVoiceMode(mode: VoiceMode): Promise<void> {
    if (this.busy() || mode === this.voiceMode()) return;
    const was = this.voiceMode();
    if (mode === 'rewrite') {
      if (await this.rewriteScript()) this.voiceMode.set('rewrite');
      return;
    }
    // Leaving new words: the lines go back to what was said in the video.
    if (was === 'rewrite') this.restoreWords();
    this.modeNote.set(null);
    this.voiceMode.set(mode);
    await this.redrawPreview();
  }

  /** Has the AI tell the same story in new words, line for line (same speakers, moods and order). */
  async rewriteScript(): Promise<boolean> {
    const s = this.script();
    if (!s || this.rewriting() || this.busy()) return false;
    const lines = s.lines.filter((l) => l.text.trim());
    if (lines.length === 0) {
      this.error.set('The script has no words to rewrite yet. Write some lines first.');
      return false;
    }
    if (lines.length > MAX_REWRITE_LINES) {
      this.error.set(`The AI rewrites up to ${MAX_REWRITE_LINES} lines at once.`);
      return false;
    }
    this.rewriting.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(this.http.post<ApiResponse<{ lines: string[] }>>(`${SCRIPT_API}/rewrite`, {
        lines: lines.map((l) => ({ speaker: l.speaker, text: l.text.trim(), emotion: l.emotion === 'unknown' ? null : l.emotion })),
        roles: s.people.map((p) => ({ speaker: p.id, role: (p.role || p.label).slice(0, 80) })),
      }));
      const out = res.data?.lines;
      if (!out || out.length !== lines.length || out.some((x) => typeof x !== 'string' || !x.trim())) {
        throw new Error('The AI\'s new words did not match the script line for line. Try again.');
      }
      let next = this.script() ?? s;
      lines.forEach((l, i) => { next = editLine(next, l.id, { text: out[i].trim().slice(0, LINE_MAX) }); });
      this.script.set(next);
      this.status.set('The story is told in new words. Edit any line you like.');
      return true;
    } catch (err) {
      this.error.set(this.apiMessage(err, 'The script could not be rewritten.'));
      return false;
    } finally {
      this.rewriting.set(false);
    }
  }

  /** Puts back the words the AI heard in the video, for the lines still in the script. */
  restoreWords(): void {
    const heard = this.heard();
    if (!heard) return;
    const words = new Map(heard.lines.map((l) => [l.id, l.text]));
    this.changeScript((s) => s.lines.reduce((acc, l) => (words.has(l.id) ? editLine(acc, l.id, { text: words.get(l.id)! }) : acc), s));
  }

  /** Starts again from the script the AI heard: every edit is dropped. */
  resetScript(): void {
    const heard = this.heard();
    if (!heard || this.busy()) return;
    this.script.set(heard);
    if (this.voiceMode() === 'rewrite') this.voiceMode.set('tune');
    void this.redrawPreview();
  }

  // ---- voices

  /** The key a person's voice is kept under: their character, or the person when uncast. */
  voiceKey(personId: number): string {
    return this.pickFor(personId) || `person:${personId}`;
  }

  voiceOf(personId: number): string {
    return this.voices().get(this.voiceKey(personId)) ?? GEMINI_VOICES[0].id;
  }

  voiceSound(id: string): string {
    return GEMINI_VOICES.find((v) => v.id === id)?.sound ?? '';
  }

  /** Picks a person's voice; a character's is remembered in this browser for every later video. */
  setVoice(personId: number, voiceId: string): void {
    if (!GEMINI_VOICES.some((v) => v.id === voiceId)) return;
    const key = this.voiceKey(personId);
    const next = new Map(this.keptVoices());
    next.set(key, voiceId);
    this.keptVoices.set(next);
    savePref(VOICES_PREF_KEY, JSON.stringify(Object.fromEntries([...next].filter(([k]) => !k.startsWith('person:')))));
  }

  /** Says one line in its speaker's voice, to try the voice. */
  async hearVoice(personId: number): Promise<void> {
    if (this.busy()) return;
    const s = this.script();
    const line = s?.lines.find((l) => l.speaker === personId && l.text.trim());
    const text = line?.text.trim() || 'Hello! This is how I sound.';
    this.makingSound.set(true);
    this.error.set(null);
    try {
      this.audio ??= new AudioContext();
      await this.audio.resume();
      const buffer = await this.speakChunk([{ ...(line ?? { id: 'try', to: null, gesture: 'none', start: 0, end: 1, emotion: 'neutral' } as const), speaker: personId, text }], false);
      const player = this.audio.createBufferSource();
      player.buffer = buffer;
      player.connect(this.audio.destination);
      player.start();
    } catch (err) {
      this.error.set(this.apiMessage(err, 'The voice could not be made. Gemini may not be set up (Admin → AI).'));
    } finally {
      this.makingSound.set(false);
    }
  }

  // ---- the sound

  /**
   * The cartoon's sound for the current script and voices, made once: the video's own sound, or every
   * line spoken by Gemini and laid out one after another. Null (with the error shown) when it can't be made.
   */
  private async prepareSound(): Promise<PreparedSound | null> {
    const s = this.script();
    if (!s) return null;
    const key = this.soundKey();
    const have = this.sound();
    if (have?.key === key) return have;
    this.makingSound.set(true);
    try {
      this.audio ??= new AudioContext();
      const made = this.voiceMode() === 'original' ? await this.originalSound(s, key) : await this.spokenSound(s, key);
      this.sound.set(made);
      return made;
    } catch (err) {
      if (!this.cancelled) this.error.set(this.apiMessage(err, 'The voices could not be made.'));
      return null;
    } finally {
      this.makingSound.set(false);
      this.progress.set(0);
    }
  }

  /** The uploaded video's own sound; every line stays when it is said in the video. */
  private async originalSound(s: CartoonScript, key: string): Promise<PreparedSound> {
    const file = this.file;
    if (!file) throw new Error('The video is gone. Upload it again.');
    this.status.set('Reading the video\'s sound…');
    let buffer: AudioBuffer;
    try {
      buffer = await this.audio!.decodeAudioData(await file.arrayBuffer());
    } catch {
      throw new Error('This video\'s sound could not be read. Pick new AI voices instead.');
    }
    const timeline = { ...originalTimeline(s), duration: buffer.duration || s.duration };
    return { key, buffer, timeline, mouth: mouthFromLoudness(loudness(mono(buffer), buffer.sampleRate, HOP)) };
  }

  /** Every line spoken by Gemini (two speakers per call), cut at the pauses and laid end to end. */
  private async spokenSound(s: CartoonScript, key: string): Promise<PreparedSound> {
    const chunks = speakChunks(s.lines);
    if (chunks.length === 0) throw new Error('The script has no words to speak. Write some lines first, or pick the video\'s own sound.');
    const audio = this.audio!;
    const tune = this.voiceMode() === 'tune';
    const pieces = new Map<string, Float32Array>();
    const lengths = new Map<string, number>();
    for (const [i, chunk] of chunks.entries()) {
      if (this.cancelled) throw new Error('Stopped.');
      this.status.set(`Gemini is speaking the lines… (${i + 1} of ${chunks.length})`);
      this.progress.set(i / chunks.length);
      const buffer = await this.speakChunk(chunk, tune);
      const samples = mono(buffer);
      const spans = splitBySilence(loudness(samples, buffer.sampleRate, HOP), HOP, chunk.map((l) => l.text.trim().length));
      chunk.forEach((line, j) => {
        const piece = sliceSeconds(samples, buffer.sampleRate, spans[j][0], spans[j][1]);
        pieces.set(line.id, piece);
        lengths.set(line.id, piece.length / buffer.sampleRate);
      });
    }
    const timeline = tune ? tunedTimeline(s, lengths) : spokenTimeline(s, lengths);
    const rate = audio.sampleRate;
    const out = audio.createBuffer(1, Math.max(1, Math.ceil(timeline.duration * rate)), rate);
    const data = out.getChannelData(0);
    for (const tl of timeline.lines) {
      const piece = pieces.get(tl.line.id);
      const at = Math.floor(tl.start * rate);
      if (piece && at < data.length) data.set(piece.subarray(0, Math.min(piece.length, data.length - at)), at);
    }
    return { key, buffer: out, timeline, mouth: mouthFromLoudness(loudness(data, rate, HOP)) };
  }

  /**
   * One call's speech, decoded at the page's sample rate; the same lines in the same voices are kept.
   * `paced`: each line is said at the pace it was said at in the video (the video's tune).
   */
  private async speakChunk(chunk: readonly ScriptLine[], paced: boolean): Promise<AudioBuffer> {
    const voiceOf = (sp: number) => this.voiceOf(sp);
    const key = chunkKey(chunk, voiceOf, paced);
    const hit = this.speechCache.get(key);
    if (hit) return hit;
    const speakers = [...new Set(chunk.map((l) => l.speaker))];
    const blob = await firstValueFrom(this.http.post(`${SCRIPT_API}/speak`, {
      lines: chunk.map((l) => ({
        speaker: l.speaker, text: l.text.trim(), emotion: l.emotion === 'unknown' ? null : l.emotion,
        seconds: paced ? paceSeconds(l) : null,
      })),
      voices: speakers.map((sp) => ({ speaker: sp, voiceId: voiceOf(sp) })),
    }, { responseType: 'blob' }));
    this.audio ??= new AudioContext();
    const buffer = await this.audio.decodeAudioData(await blob.arrayBuffer());
    this.speechCache.set(key, buffer);
    return buffer;
  }

  /** Makes the voices now (they are also made on the first play or render). */
  async makeVoices(): Promise<void> {
    if (this.busy() || this.phase() !== 'ready') return;
    this.cancelled = false;
    this.error.set(null);
    const made = await this.prepareSound();
    if (made) this.status.set(`Voices ready: ${made.timeline.duration.toFixed(1)} s of cartoon.`);
    await this.redrawPreview();
  }

  // ---- the place

  /** Puts the cast in a vault background for where the AI saw the video take place, or offers to create one. */
  private readScene(): void {
    const fromAi = this.breakdown() ? mainSetting(this.breakdown()!) : null;
    if (fromAi) {
      const preset = this.presets().find((p) => p.settingKey === fromAi.setting);
      this.useScene({
        available: true, setting: fromAi.setting, settingLabel: preset?.label ?? null,
        timeOfDay: preset?.defaultTimeOfDay ?? null, place: fromAi.place || null,
      });
      return;
    }
    this.sceneState.set('unavailable');
    this.useFirstBackdrop();
    this.genSetting.set(this.presets()[0]?.settingKey ?? '');
    this.step('scene', 'skip', 'The AI could not tell the place; pick a background');
  }

  private useScene(scene: SceneSuggestion & { readonly setting: string }): void {
    this.scene.set(scene);
    this.genSetting.set(scene.setting);
    this.genPlace.set(scene.place ?? '');
    const label = scene.settingLabel ?? scene.setting;
    const best = this.backgroundOptions()[0];
    if (best?.match) {
      this.useBackdrop(best.background.assetId, false);
      this.sceneState.set('matched');
      this.step('scene', 'done', `${label}: using “${best.background.name}”`);
    } else {
      this.sceneState.set('missing');
      this.useFirstBackdrop();
      this.step('scene', 'done', `${label}: no background yet, create one`);
    }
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

  // ---- cast

  applyAutoCast(): void {
    this.picks.set(this.castPeople());
    void this.redrawPreview();
  }

  /**
   * Who plays whom, by who they are (cartoon-roles.ts): the AI's reading of each person (role, age
   * group, clothes) and the place; the one who speaks most gets the main character when nothing else decides.
   */
  private castPeople(): CastPick[] {
    const s = this.script();
    if (!s) return [];
    const speaks = this.speaks();
    const people = [...s.people]
      .sort((x, y) => (speaks.get(y.id) ?? 0) - (speaks.get(x.id) ?? 0) || x.id - y.id)
      .map((p) => ({ trackIds: [p.id], profile: personProfile(p, null) }));
    const scene = this.scene();
    const b = this.breakdown();
    const aiPlace = b ? mainSetting(b) : null;
    const place = [scene?.setting, scene?.settingLabel, scene?.place, aiPlace?.setting, aiPlace?.place].filter(Boolean).join(' ');
    const picks = castByRole(people, this.order(), this.characters(), place);
    return s.people.map((p) => picks.find((x) => x.trackId === p.id) ?? { trackId: p.id, characterId: null });
  }

  setPick(personId: number, characterId: string | null): void {
    this.picks.set(recast(this.picks(), personId, characterId || null));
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
    if (this.phase() !== 'ready' || this.playing()) return;
    await this.loadArt();
    this.drawAt(Math.max(0, this.duration() - 0.05));
    const ctx = this.stage().nativeElement.getContext('2d');
    if (ctx) drawLaughEnding(ctx, 1.2, this.endingPicture());
  }

  private endingPicture(): { picture: CanvasImageSource; width: number; height: number } | null {
    const media = this.laughMemeId() ? this.memeMedia.get(this.laughMemeId()!) : null;
    if (!media) return null;
    if (media.kind === 'image') return { picture: media.bitmap, width: media.bitmap.width, height: media.bitmap.height };
    return media.el.readyState >= 2 ? { picture: media.el, width: media.el.videoWidth, height: media.el.videoHeight } : null;
  }

  /** Plays the laugh ending after the cartoon's last frame, while the recorder keeps going. */
  private async playEnding(sink: MediaStreamAudioDestinationNode | null): Promise<void> {
    const ctx = this.stage().nativeElement.getContext('2d');
    if (!ctx) return;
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
    const end = Math.max(0, this.duration() - 0.04);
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
    this.showCutaway(index);
  }

  /** Shows a cut-away (by its index in the script) on the preview. */
  showCutaway(index: number): void {
    const b = this.timeline()?.breaks.find((x) => x.index === index);
    if (b) this.setPreviewT((b.start + b.end) / 2);
  }

  /** When a cut-away comes in the cartoon, seconds. */
  cutawayStart(index: number): number | null {
    return this.timeline()?.breaks.find((x) => x.index === index)?.start ?? null;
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

  /** Draws one still frame of the cartoon at the preview time, so the script, cast and look can be checked. */
  async redrawPreview(): Promise<void> {
    if (this.phase() !== 'ready' || this.playing()) return;
    try {
      await this.loadArt();
      const t = Math.max(0, Math.min(this.previewT(), this.duration() - 0.05));
      await this.syncMemes(t, true);
      this.drawAt(t);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Could not draw the preview.');
    }
  }

  /** Plays the cartoon with its sound from the preview time, without recording. */
  async playPreview(): Promise<void> {
    if (this.phase() !== 'ready' || this.busy()) return;
    this.cancelled = false;
    this.error.set(null);
    try {
      await this.loadArt();
      const sound = await this.prepareSound();
      if (!sound || this.cancelled) return;
      this.playing.set(true);
      this.status.set('Playing…');
      const from = this.previewT() >= sound.timeline.duration - 0.3 ? 0 : this.previewT();
      const reached = await this.perform(sound, from, null);
      this.previewT.set(Math.min(reached, sound.timeline.duration));
      this.status.set('');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'The cartoon could not be played.');
    } finally {
      this.playing.set(false);
      this.cancelled = false;
      await this.redrawPreview();
    }
  }

  /** Plays the cartoon once in real time, recording it with its sound, then saves it. */
  async render(): Promise<void> {
    if (this.phase() !== 'ready' || this.busy()) return;
    this.error.set(null);
    this.resetResult();
    this.cancelled = false;
    this.castOpen.set(false);
    try {
      await this.loadArt();
      const sound = await this.prepareSound();
      if (!sound || this.cancelled) {
        if (this.cancelled) this.status.set('Stopped.');
        return;
      }
      this.phase.set('rendering');
      this.progress.set(0);
      this.status.set('Rendering… (it plays through once)');
      const canvas = this.stage().nativeElement;
      const sink = this.audio!.createMediaStreamDestination();
      const stream = canvas.captureStream(30);
      for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()));

      this.drawAt(0);
      rec.start(250);
      try {
        await this.perform(sound, 0, { sink, recorder: rec });
        if (this.laughEnding() && !this.cancelled) {
          this.status.set('Adding the laugh ending…');
          await this.playEnding(sink);
        }
      } finally {
        if (rec.state !== 'inactive') rec.stop();
        await stopped;
      }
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
      this.phase.set('ready');
      this.error.set(err instanceof Error ? err.message : 'Rendering failed.');
    } finally {
      this.timeLeft.set('');
      for (const m of this.memeMedia.values()) if (m.kind === 'video') m.el.pause();
    }
  }

  /**
   * Plays the sound from `from` and draws each frame on the sound's clock until the end (or a stop).
   * While recording, a hidden tab pauses the sound and the recorder together (it draws no frames).
   * Returns the time reached.
   */
  private async perform(
    sound: PreparedSound, from: number, recording: { readonly sink: MediaStreamAudioDestinationNode; readonly recorder: MediaRecorder } | null,
  ): Promise<number> {
    const audio = this.audio!;
    await audio.resume();
    const player = audio.createBufferSource();
    player.buffer = sound.buffer;
    player.connect(audio.destination);
    if (recording) player.connect(recording.sink);
    const end = sound.timeline.duration;
    const t0 = audio.currentTime + 0.05;
    player.start(t0, Math.min(from, sound.buffer.duration));
    const now = () => from + Math.max(0, audio.currentTime - t0);

    let hideTimer = 0;
    const onVisibility = () => {
      clearTimeout(hideTimer);
      if (!recording) return;
      if (document.hidden) {
        hideTimer = window.setTimeout(() => {
          if (!document.hidden) return;
          void audio.suspend();
          if (recording.recorder.state === 'recording') recording.recorder.pause();
          this.status.set('Paused while this tab is hidden. Come back to carry on rendering.');
        }, HIDDEN_PAUSE_MS);
      } else if (audio.state === 'suspended') {
        void audio.resume();
        if (recording.recorder.state === 'paused') recording.recorder.resume();
        this.status.set('Rendering… (it plays through once)');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    let handle = 0;
    try {
      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = now();
          if (this.cancelled || t >= end) {
            resolve();
            return;
          }
          void this.syncMemes(t, false);
          this.drawAt(t);
          if (recording) {
            this.progress.set(Math.min(1, t / end));
            this.timeLeft.set(timeLeftText(Math.max(0, end - t) + (this.laughEnding() ? LAUGH_SEC : 0)));
          } else {
            this.previewT.set(t);
          }
          handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
      });
      return now();
    } finally {
      cancelAnimationFrame(handle);
      clearTimeout(hideTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      try { player.stop(); } catch { /* already ended */ }
      player.disconnect();
      if (audio.state === 'suspended') await audio.resume();
      for (const m of this.memeMedia.values()) if (m.kind === 'video') m.el.pause();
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
    const ctx = this.stage().nativeElement.getContext('2d');
    const timeline = this.timeline();
    if (!ctx || !timeline) return;
    const backdropId = this.backdropId();
    drawCartoonFrame({
      ctx,
      t,
      timeline,
      stage: this.stageCast(),
      mouthOpen: this.mouthAt(t),
      background: this.background(),
      backdrop: backdropId ? this.backdrops.get(backdropId) ?? null : null,
      banner: this.showBanner() ? { title: this.title(), tagline: this.tagline() } : null,
      cutaway: this.cutawayPicture(t),
    });
  }

  /** The cast characters on stage, left to right as their people stood; children a little smaller. */
  private stageCast(): StageCharacter[] {
    const out: StageCharacter[] = [];
    for (const p of this.script()?.people ?? []) {
      const id = this.pickFor(p.id);
      const art = id ? this.art.get(id) : null;
      if (art) out.push({ id: p.id, art, size: /child|teen/i.test(p.ageGroup) ? 0.86 : 1 });
    }
    return out;
  }

  /** Whether the speaker's mouth is open at t: from the made sound, or flapping while it isn't made yet. */
  private mouthAt(t: number): boolean {
    const made = this.sound();
    if (made && made.key === this.soundKey()) return made.mouth[Math.floor(t / HOP)] ?? false;
    return Math.floor(t * 7) % 2 === 0;
  }

  /** The cut-away showing at time t of the cartoon, and when it began. */
  private cutawayNow(t: number): { readonly plan: CutawayPlan; readonly start: number } | null {
    const b = this.timeline()?.breaks.find((x) => t >= x.start && t < x.end);
    const plan = b ? this.cutaways()[b.index] : undefined;
    return b && plan ? { plan, start: b.start } : null;
  }

  /** What a cut-away at time t shows instead of the cartoon, or null for the cartoon. */
  private cutawayPicture(t: number): CutawayPicture | null {
    const now = this.cutawayNow(t);
    if (!now || now.plan.choice === 'scene') return null;
    const media = this.memeMedia.get(now.plan.choice.memeId);
    if (!media) return null;
    if (media.kind === 'image') return { picture: media.bitmap, width: media.bitmap.width, height: media.bitmap.height };
    return media.el.readyState >= 2 ? { picture: media.el, width: media.el.videoWidth, height: media.el.videoHeight } : null;
  }

  /**
   * Keeps meme clips in step with the cut-aways: each plays from its start while its cut-away
   * shows. `exact` seeks and waits (for the still preview); while playing a clip just plays.
   */
  private async syncMemes(t: number, exact: boolean): Promise<void> {
    const now = this.cutawayNow(t);
    const id = now && typeof now.plan.choice === 'object' ? now.plan.choice.memeId : null;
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
