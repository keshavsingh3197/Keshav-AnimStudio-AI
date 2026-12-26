/**
 * Story → live 2D movie. A Story Agent script (researched, cited and voiced on the server) is
 * acted on the canvas by the channel's Creative Vault puppets, scene after scene: the narration
 * plays, whoever says a line talks and gestures while the others turn to them, the camera is
 * directed from the script, the 2D stage gets depth and light, devotional scenes open with their
 * sound (temple bell, damaru, shankh…), the story's music sits under the voice, and the lines run
 * as captions. Nothing is rendered by the server: it plays at once, and "Record" saves what plays.
 *
 * It is made in five simple steps: Characters (reuse a Vault character, or make one), Scenes
 * (background, camera, effects per scene), Voices (each character's one fixed voice: your own voice
 * changed into a child, an elder, a god… and tried out before use), Check (what would spoil the
 * movie, each with its fix), and Edit & play (drag characters into place, size them, time each line
 * to the tenth of a second, and record the lines yourself).
 *
 * The story's words, speakers and emotions are used as written; nothing is added to them.
 */
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { EffectClip } from '../../core/models/effects.models';
import { StoryRun, StoryScene } from '../../core/models/story-agent.models';
import { ApiService } from '../../core/services/api.service';
import { EffectsService } from '../../core/services/effects.service';
import { AuthService } from '../../core/services/auth.service';
import { MovieScriptService } from '../../core/services/movie-script.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { StudioVaultService, VaultBackgroundDto, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { omitKeys } from '../../shared/omit-keys';
import { StoryHubNavComponent } from '../../shared/ui/story-hub-nav.component';
import { VisionEngine } from '../live-camera/vision-engine';
import { blobToBitmap, loadCharacterArt } from '../video-cartoon/cartoon-art-load';
import { Camera, kenBurns, turnAround } from '../video-cartoon/cartoon-camera';
import { CharacterArt, StageCharacter, drawCartoonFrame, hitStage, stageSlots, toonPoint } from '../video-cartoon/cartoon-draw';
import { turnView } from '../video-cartoon/cartoon-facing';
import { STUNT_LABELS, stuntAt } from '../video-cartoon/cartoon-stunts';
import type { Movie3DStage } from './movie-3d-stage';
import { movie3dFrame } from './movie-3d';
import { wrapTitle } from '../video-cartoon/cartoon-layout';
import { mono } from '../video-cartoon/cartoon-media';
import { disposePuppet } from '../video-cartoon/cartoon-puppet-load';
import { GESTURES, Gesture, TimedLine } from '../video-cartoon/cartoon-script';
import {
  ARM_POSES, TOON_H, TOON_W, ToonMood, ToonSpec, armTowards, drawPlace, drawToon, isNight, placeKind, reactionTo, toonEyes, toonSpec,
} from '../video-cartoon/cartoon-toon';
import { loudness, mouthFromLoudness } from '../video-cartoon/cartoon-voice';
import { MouthCue, MouthShape, mouthCues, mouthShapeAt, speakingShape, voicedFrames, voicedSpan } from '../video-cartoon/lip-sync';
import { COMEDY_FX, COMEDY_FX_SAMPLE_URL, ComedyFx, activeFx, drawFx, fxInfo, fxShake, parseFx, renderFx } from '../video-cartoon/comedy-fx';
import { MUSIC_KINDS, MusicKind, renderMusic } from '../video-cartoon/comedy-music';
import { ComedyScript, EMOTION_WORDS, SAMPLE_COMEDY, SAMPLE_DRAGON_SPOOF, SAMPLE_GANG, SAMPLE_PUSHPA_RULE, SAMPLE_SPOOF, SAMPLE_TRAILER, ScriptSettings, parseComedyScript, scriptGuide, MovieStyle, withStyleLine } from './comedy-script';
import { CharacterDesignerComponent, DesignerCast } from './character-designer.component';
import { MovieCodePanelComponent } from './movie-code-panel.component';
import { ColabGpuHelperComponent } from './colab-gpu-helper.component';
import { withCastLine } from './character-designer';
import { mergeScriptEdits, mergeScriptSettings, scriptWithEdits } from './script-writer';
import { movieTimeline } from './movie-timeline';
import { elapsedLabel, videoScriptError, youtubeVideoId } from './own-video-script';
import {
  CURRENT_MOVIE_KEY, DRAFT_DELAY_MS, MovieRef, ScriptVersion, VersionKind, addLocalVersion, isMovieId, mergeVersions, moviesFrom,
  newMovieId, readLocalVersions, titleOfScript, versionTime, writeLocalVersions,
  VERSIONS_PAGE, VersionFilter, filterVersions, withChange, withMovieTitle, withoutMovie, withoutVersion,
} from './movie-versions';
import { TrailerLook, activeLooks, cardShowing, drawLetterbox, drawLooks, lookFrame, lookShake, lookZoom, sceneLookCue } from '../video-cartoon/trailer-fx';
import { VOICE_PRESETS, voiceFromPreset } from '../../shared/voice/character-voice';
import { VoiceChain } from '../../shared/voice/voice-chain';
import { VoiceTester } from '../../shared/voice/voice-tester';
import {
  DevotionalSfx, MAX_SCENE_SECONDS, MIN_LINE_SECONDS, MovieIssue, MovieScene, MovieStep, NARRATOR, SFX_TAG, SceneCamera, SceneEdit,
  ScenePlace, Silence, Facing, checkMovie, cutDip, describeEdits, diffLines, facingTurn, matchBackdrop, matchPuppet, movieLength,
  normaliseName, placeSize, placeX, placeY, placeDepth, placeYaw, dragPlace, planMovie, sceneAt, sceneLines, silencesIn, undoEdit,
  GEMINI_VOICES, geminiPrompts, geminiVoiceFor, poseHeldAt,
} from './story-movie';
import { directMovie } from './action-director';
import { deleteBackdrop, deleteOwnArt, deleteTake, loadBackdrop, loadOwnArt, loadTakes, saveBackdrop, saveOwnArt, saveTake } from './story-movie-takes';
import {
  ARTWORK_MAX_FILES, ARTWORK_MAX_MODEL_BYTES, ARTWORK_MAX_PICTURE_BYTES, artworkBrief, checkBackdropPicture, checkCharacterPicture,
  looksLikeGlb, matchArtwork,
} from './artwork-pack';
import { base64ToBytes, bytesToBase64, MediaKind, mediaSection, readTemplate, SCRIPT_MARKER, TemplateMedia } from './template-media';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

/** Loudness windows per second of narration (the mouth's resolution). */
const HOP = 1 / 30;
const SAMPLE_RATE = 32000;
/** How many slightly different gunshots are made, so a burst of shots does not repeat one sample. */
const GUNSHOT_TAKES = 4;
/** A recorded line stops by itself after this long. */
const TAKE_MAX_SECONDS = 30;
/** The run id of the comedy demo: a script you type, played by built-in cartoons, with no Story Agent run. */
export const DEMO_RUN = 'demo';
const DEMO_SCRIPT_KEY = 'story-movie:demo:script';
/** The script as it was when you first made a movie from it (or loaded the sample), to compare your changes with. */
const DEMO_ORIGINAL_KEY = 'story-movie:demo:script:original';
/** The script as it was when its settings and scene changes were last put on the page (only what changed since is put on again). */
const DEMO_APPLIED_KEY = 'story-movie:demo:script:applied';
/** The outline a new movie starts from. */
const NEW_MOVIE_SCRIPT = `[TITLE]: My new movie
[STYLE]: 2D
[FORMAT]: Wide
[MUSIC]: comedy

[CAST]: Hero | youth | red shirt | voice=man
[CAST]: Friend | youth | blue shirt | voice=man

[SCENE]: street | day | opening | camera=push
[Hero]: (happy, wave) Write the first line here. [boing]
[Friend]: (surprised) And the reply here! [sting]
`;
/** Ids of built-in cartoon characters (drawn in the browser, not in the Vault). */
const TOON = 'toon:';

export type BackdropMode = 'auto' | 'picture' | 'vault' | 'studio';

interface SceneSound {
  readonly buffer: AudioBuffer;
  readonly mouth: boolean[];
  readonly silences: Silence[];
}

interface Take {
  readonly buffer: AudioBuffer;
  readonly mouth: boolean[];
}

interface Saved {
  readonly cast: Record<string, string>;
  readonly backdrop: BackdropMode;
  readonly scenes?: Record<number, SceneEdit>;
  /** Voices of speakers with no Vault character (the narrator, people heard but not seen). */
  readonly voices?: Record<string, string>;
  readonly step?: MovieStep;
  /** The Gemini voice each speaker talks in, by name. */
  readonly aiVoices?: Record<string, string>;
  /** Lines spoken by a Gemini voice: line id → what it was made from (voice, mood, words). */
  readonly aiLines?: Record<string, string>;
}

/** The steps, in order, as the page shows them. */
export const MOVIE_STEPS: readonly { id: MovieStep; label: string; hint: string }[] = [
  { id: 'characters', label: 'Characters', hint: 'Who plays whom' },
  { id: 'scenes', label: 'Scenes', hint: 'Backgrounds, camera, effects' },
  { id: 'voices', label: 'Voices', hint: 'One voice per character' },
  { id: 'check', label: 'Check', hint: 'Is everything right?' },
  { id: 'edit', label: 'Edit & play', hint: 'Place, time, record' },
];

@Component({
  selector: 'app-story-movie',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe, StoryHubNavComponent, CharacterDesignerComponent, MovieCodePanelComponent, ColabGpuHelperComponent],
  templateUrl: './story-movie.component.html',
  styleUrl: './story-movie.component.css',
})
export class StoryMovieComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  private readonly route = inject(ActivatedRoute);
  private readonly stories = inject(StoryAgentService);
  private readonly vault = inject(StudioVaultService);
  private readonly effects = inject(EffectsService);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly movieScripts = inject(MovieScriptService);
  private readonly engine = new VisionEngine();

  // ---- drafts and saved versions (movie-versions.ts): nothing typed is lost

  /** The movie the script belongs to; its versions are listed together. */
  readonly movieId = signal('');
  readonly localVersions = signal<ScriptVersion[]>([]);
  readonly accountVersions = signal<ScriptVersion[]>([]);
  readonly accountMovies = signal<MovieRef[]>([]);
  readonly versions = computed(() => mergeVersions(this.localVersions(), this.accountVersions(), this.movieId()));
  readonly movies = computed(() => moviesFrom(this.localVersions(), this.accountMovies()));
  readonly signedIn = computed(() => this.auth.isAuthenticated());
  readonly versionLabel = signal('');
  readonly versionStatus = signal('');
  readonly versionBusy = signal(false);
  readonly versionTime = versionTime;
  /** The list's filter, search and page, so a long list stays easy to go through. */
  readonly versionFilter = signal<VersionFilter>('all');
  readonly versionQuery = signal('');
  readonly versionPage = signal(0);
  readonly shownVersions = computed(() => filterVersions(this.versions(), this.versionFilter(), this.versionQuery()));
  readonly versionPages = computed(() => Math.max(1, Math.ceil(this.shownVersions().length / VERSIONS_PAGE)));
  readonly currentVersionPage = computed(() => Math.min(this.versionPage(), this.versionPages() - 1));
  readonly pageOfVersions = computed(() => {
    const page = this.currentVersionPage();
    return this.shownVersions().slice(page * VERSIONS_PAGE, (page + 1) * VERSIONS_PAGE);
  });
  readonly versionCounts = computed(() => {
    const list = this.versions();
    return { all: list.length, saved: list.filter((v) => v.kind === 'saved').length, draft: list.filter((v) => v.kind === 'draft').length };
  });
  /** The version being renamed and its new name; the version or movie waiting for a second click to delete. */
  readonly renamingId = signal<string | null>(null);
  readonly renameText = signal('');
  readonly confirmDeleteId = signal<string | null>(null);
  readonly renamingMovie = signal(false);
  readonly movieTitleText = signal('');
  readonly confirmDeleteMovie = signal(false);
  private versionsReady = false;
  private draftTimer: ReturnType<typeof setTimeout> | null = null;
  private openingVersion = false;
  /** The script last kept or opened: a draft of the same text is not kept again. */
  private lastKeptScript = '';

  readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');

  readonly runId = this.route.snapshot.paramMap.get('runId') ?? '';
  /** The comedy demo: no Story Agent run, a script typed on the page, built-in cartoons. */
  readonly demo = this.runId === DEMO_RUN;
  readonly run = signal<StoryRun | null>(null);
  /** The demo's script as typed, and as read. */
  readonly scriptText = signal('');
  /** The first version of the demo script, to compare with what you have typed since. */
  readonly originalScript = signal('');
  readonly comparing = signal(false);
  readonly scriptDiff = computed(() => diffLines(this.originalScript(), this.scriptText()));
  readonly scriptChanged = computed(() => this.scriptDiff().filter((d) => d.op !== 'same').length);
  readonly demoScript = signal<ComedyScript | null>(null);
  /** The camera the script asks for, per scene (yours, set in Scenes, wins). */
  readonly scriptCameras = signal<Record<number, SceneCamera>>({});
  /** Trailer looks the script lays over whole scenes (look=…), per scene. */
  readonly scriptLooks = signal<Record<number, TrailerLook[]>>({});
  /** A trailer spoof's black cinema bars ([TRAILER]: on). */
  readonly letterbox = signal(false);
  readonly characters = signal<VaultCharacterDto[]>([]);
  /** Built-in cartoons for the demo's cast, listed with the Vault's characters. */
  readonly toons = signal<VaultCharacterDto[]>([]);
  readonly backgrounds = signal<VaultBackgroundDto[]>([]);
  readonly error = signal<string | null>(null);
  readonly status = signal('Loading the story…');
  readonly phase = signal<'loading' | 'preparing' | 'ready' | 'playing' | 'recording'>('loading');
  readonly progress = signal(0);
  readonly at = signal(0);
  readonly resultUrl = signal<string | null>(null);
  readonly resultExt = signal('webm');

  /** Story character → Vault character id ('' = heard, not seen). */
  readonly cast = signal<Record<string, string>>({});
  readonly backdropMode = signal<BackdropMode>('auto');
  readonly cameraMoves = signal(true);
  /** Long actions (a drink, a revolver, a long talk) are cut into short beats, each with its own sound and camera move. */
  readonly actionBoost = signal(true);
  readonly studioIntro = signal(true);
  readonly depthLook = signal(true);
  /** The character designer is open (it draws only while open). */
  readonly designerOpen = signal(false);
  /** The Movie code card (brief for an AI tool, script checker, second by second) is open. */
  readonly codeOpen = signal(false);
  /** The script's cast, for the designer to open one of them. */
  readonly designerCast = computed<DesignerCast[]>(() => (this.demoScript()?.cast ?? []).map((c) => ({
    name: c.name,
    roleWords: c.role === 'scholar' ? 'youth' : c.role === 'king' ? (/khaki|police|uniform/i.test(c.look) ? 'police' : 'don') : c.role,
    look: c.look,
    voice: c.voice,
  })));
  readonly captions = signal(true);
  readonly sounds = signal(true);
  /** Pop-up words and the shake of the comedy effects. */
  readonly popups = signal(true);
  readonly comedyFx = COMEDY_FX;
  readonly music = signal(true);
  readonly musicVolume = signal(0.35);

  readonly steps = MOVIE_STEPS;
  readonly voicePresets = VOICE_PRESETS;
  readonly step = signal<MovieStep>('characters');
  /** Your changes per scene number. */
  readonly edits = signal<Record<number, SceneEdit>>({});
  /** Whether the script's [SETTINGS] were read since the page opened. */
  private settingsRead = false;
  /** Nothing is saved until what was saved before is read back, so loading never wipes your changes. */
  private readonly restored = signal(false);
  /** Voice preset ids of speakers with no Vault character, by name. */
  readonly localVoices = signal<Record<string, string>>({});
  /** The Gemini voice picked per speaker, by name (else one to suit their voice preset). */
  readonly aiVoices = signal<Record<string, string>>({});
  /** Lines spoken by a Gemini voice: line id → fingerprint of what it was made from. */
  readonly aiLines = signal<Record<string, string>>({});
  /** Making Gemini lines: how many are done of how many; null when not making. */
  readonly aiProgress = signal<{ done: number; total: number } | null>(null);
  readonly geminiVoices = GEMINI_VOICES;
  /** The scene being set up or edited. */
  readonly focusScene = signal<number | null>(null);
  /** Line id → length of your recording, seconds. */
  readonly takes = signal<Record<string, number>>({});
  readonly hasTakes = computed(() => Object.keys(this.takes()).length > 0);
  readonly recordingLine = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  /** "Make a script from my YouTube video": the panel, its link and style, and whether the video is being watched. */
  readonly videoScriptOpen = signal(false);
  readonly videoScriptLink = signal('');
  readonly videoScriptStyle = signal<MovieStyle>('2d');
  readonly videoScriptBusy = signal(false);
  readonly videoScriptSeconds = signal(0);
  readonly videoScriptError = signal<string | null>(null);
  readonly elapsedLabel = elapsedLabel;
  readonly savingVoice = signal<string | null>(null);
  /** Who is being tried out in the voice tester, and how far it got. */
  readonly testName = signal<string | null>(null);
  readonly testState = signal<'idle' | 'recording' | 'ready' | 'playing'>('idle');
  readonly dragging = signal<string | null>(null);
  /** The character you clicked on the stage: their panel shows to change how they look and act. */
  readonly selected = signal<{ scene: number; name: string } | null>(null);
  /** While on, dragging on the picked character moves their hand there. */
  readonly handMode = signal(false);
  readonly moods: readonly ToonMood[] = ['neutral', 'happy', 'angry', 'sad', 'surprised', 'laugh', 'shock', 'awkward'];
  readonly armPoses = ARM_POSES;
  readonly emotions = EMOTION_WORDS;
  readonly gestures = GESTURES;
  readonly stuntLabels = STUNT_LABELS;
  readonly musicKinds = MUSIC_KINDS;
  /** The music the script asks for, per scene and for the rest. */
  readonly scriptMusic = signal<Record<number, MusicKind | 'none'>>({});
  readonly scriptMusicDefault = signal<MusicKind | 'none' | null>(null);
  /** Where a press on the stage started, to tell a click from a drag; and the arm a hand drag moves. */
  private press: { x: number; y: number; origin: { x: number; y: number }; hit: { scene: MovieScene; name: string }; moved: boolean; arm: number | null } | null = null;
  private stageTransform: DOMMatrix | null = null;
  /** The real 3D stage ([STYLE]: 3D), loaded the first time it is needed. */
  private stage3d: Movie3DStage | null = null;
  private stage3dCanvas: HTMLCanvasElement | null = null;
  private stage3dLoading = false;
  /** WebGL could not start: the 3D style falls back to the 2.5D drawing. */
  readonly stage3dFailed = signal(false);
  readonly minLine = MIN_LINE_SECONDS;
  readonly maxScene = MAX_SCENE_SECONDS;

  readonly drawable = computed(() => [...this.toons(), ...this.characters().filter((c) => c.closedMouthUrl || c.openMouthUrl)]);
  readonly title = computed(() => this.run()?.title ?? this.demoScript()?.title ?? '');
  readonly scenes = computed<StoryScene[]>(() => this.run()?.script?.scenes ?? this.demoScript()?.scenes ?? []);
  readonly wide = computed(() => (this.run()?.brief.format ?? this.demoScript()?.format) !== 'Vertical');
  readonly devotional = computed(() => {
    const b = this.run()?.brief;
    return !!b && (b.mode === 'Scripture' || /devot|bhakti|granth|myth/i.test(`${b.genreId ?? ''} ${b.genreName ?? ''}`));
  });

  /** Everyone in the story who could be seen: the cast, then any other speaker or on-screen name. */
  readonly people = computed(() => {
    const script = this.run()?.script ?? this.demoScript();
    const out: string[] = [];
    const add = (n: string | null | undefined) => {
      const name = n?.trim();
      if (name && normaliseName(name) !== NARRATOR && !out.some((o) => normaliseName(o) === normaliseName(name))) out.push(name);
    };
    for (const c of script?.cast ?? []) add(c.name);
    for (const s of script?.scenes ?? []) {
      for (const n of s.onScreen ?? []) add(n);
      for (const l of s.lines ?? []) add(l.speaker);
    }
    return out;
  });

  readonly movie = computed<MovieScene[]>(() => {
    const cast = this.cast();
    const valid = new Set(this.drawable().map((c) => c.id));
    const hasPuppet = (name: string) => valid.has(this.castOf(cast, name));
    const edits = this.edits();
    const takes = this.takes();
    this.soundsVersion();
    const planned = planMovie(
      this.scenes(), hasPuppet,
      (s) => this.sceneSound.get(s.number)?.buffer.duration ?? s.audioSeconds ?? s.estimatedSeconds,
      (s) => this.sceneSound.get(s.number)?.silences ?? [],
      this.devotional(),
      (s) => edits[s.number],
      (s, i) => takes[`s${s.number}-l${i}`] ?? null,
    );
    // Every long action becomes short beats with their own sounds and camera (the script's lines and times are not touched).
    return this.actionBoost() ? directMovie(planned) : planned;
  });
  readonly length = computed(() => movieLength(this.movie()));
  /** Everything you changed from what was made automatically. */
  readonly changes = computed(() => describeEdits(this.edits(), (key) => this.people().find((p) => normaliseName(p) === key) ?? key));
  readonly unseen = computed(() => this.people().filter((p) => !this.cast()[p]));
  readonly sceneCount = computed(() => this.scenes().length);
  readonly voiced = signal(0);

  /** Everyone who says a line, the narrator included, in the order they first speak. */
  readonly speakers = computed(() => {
    const out: string[] = [];
    for (const s of this.scenes()) {
      for (const l of sceneLines(s)) {
        if (!out.some((o) => normaliseName(o) === normaliseName(l.speaker))) out.push(l.speaker);
      }
    }
    return out;
  });

  /** The scene being set up or edited (the first until one is picked). */
  readonly focus = computed(() => {
    const movie = this.movie();
    return movie.find((m) => m.number === this.focusScene()) ?? movie[0] ?? null;
  });
  readonly focusInput = computed(() => this.scenes().find((s) => s.number === this.focus()?.number) ?? null);
  /** The focused scene's lines with who says them, when, and whether you recorded them. */
  readonly focusLines = computed(() => {
    const scene = this.focus();
    const input = this.focusInput();
    if (!scene || !input) return [];
    const said = sceneLines(input);
    const picked = this.sceneEdit(scene.number).lineFx ?? {};
    return scene.timeline.lines.map((l, i) => ({
      id: l.line.id, index: i, speaker: said[i]?.speaker ?? NARRATOR, text: l.line.text, start: l.start, end: l.end,
      take: this.takes()[l.line.id] ?? null,
      /** The effect picked for the line's end, and the ones tagged in its words. */
      fx: picked[i] ?? '',
      tagged: parseFx(said[i]?.text ?? '').marks.map((m) => fxInfo(m.fx)),
    }));
  });

  readonly issues = computed<MovieIssue[]>(() => {
    this.phase();
    this.soundsVersion();
    this.picturesVersion();
    const edits = this.edits();
    const takes = this.takes();
    return checkMovie({
      people: this.people(),
      speakers: this.speakers(),
      cast: (name) => this.castStatus(name),
      voiceOf: (name) => this.voiceOf(name),
      movie: this.movie(),
      heard: (n) => this.sceneSound.has(n) || Object.keys(takes).some((id) => id.startsWith(`s${n}-`)),
      backdrop: (n) => {
        const m = this.movie().find((x) => x.number === n);
        return !!m && this.backdropFor(m, m.stage.length > 0) !== null;
      },
      turns: (n) => this.cameraOf(n, edits) === 'turn',
      places: (n) => edits[n]?.places ?? {},
    });
  });
  readonly problems = computed(() => this.issues().filter((i) => i.level === 'problem').length);
  /** Problems and notes per step, for the step bar. */
  readonly stepIssues = computed(() => {
    const out: Record<MovieStep, number> = { characters: 0, scenes: 0, voices: 0, check: 0, edit: 0 };
    for (const i of this.issues()) out[i.step]++;
    return out;
  });

  private audio: AudioContext | null = null;
  private readonly sceneSound = new Map<number, SceneSound>();
  /** Your own background pictures, per scene. */
  private readonly uploads = new Map<number, ImageBitmap>();
  /** Bumped when a scene's sound is decoded, so the plan picks up real durations and silences. */
  private readonly soundsVersion = signal(0);
  private readonly art = new Map<string, CharacterArt>();
  private readonly pictures = new Map<number, ImageBitmap>();
  private readonly vaultBackdrops = new Map<string, ImageBitmap>();
  /** Artwork you imported, by the character's normalised name: their picture (cut into a puppet) for 2D, their model's address for 3D. */
  private readonly ownArt = new Map<string, CharacterArt>();
  private readonly ownModels = new Map<string, string>();
  /** How many characters have imported artwork (pictures, models), for the page to say so. */
  readonly ownArtCount = signal({ pictures: 0, models: 0 });
  private readonly sfx = new Map<DevotionalSfx, AudioBuffer>();
  /** The comedy effects' sounds, made in the browser. */
  private readonly fxSound = new Map<ComedyFx, AudioBuffer>();
  /** A few takes of the gunshot, so a burst of shots does not sound like one sample repeated. */
  private readonly gunshotTakes: AudioBuffer[] = [];
  private readonly introAudio = new Map<string, AudioBuffer>();
  /** How each built-in cartoon is drawn, by its id. */
  private readonly toonSpecs = new Map<string, ToonSpec>();
  private musicBuffer: AudioBuffer | null = null;
  /** Background music made in the browser, by kind. */
  private readonly musicLoops = new Map<MusicKind, AudioBuffer>();
  private stopFlag = false;
  private recorded: Blob | null = null;
  /** Bumped when a picture is loaded, so the check sees it. */
  private readonly picturesVersion = signal(0);
  private readonly takeSound = new Map<string, Take>();
  private takeRecorder: MediaRecorder | null = null;
  private takeMic: MediaStream | null = null;
  private takeTimer: ReturnType<typeof setTimeout> | null = null;
  private preview: { src: AudioBufferSourceNode; chain: VoiceChain } | null = null;
  private readonly tester = new VoiceTester((state) => this.testState.set(state));

  constructor() {
    void this.load();
    // A draft is kept a little while after you stop typing.
    effect(() => {
      this.scriptText();
      if (!this.demo || !this.versionsReady) return;
      if (this.draftTimer) clearTimeout(this.draftTimer);
      this.draftTimer = setTimeout(() => void this.keepVersion('draft'), DRAFT_DELAY_MS);
    });
    // Signing in (or out) on this page sends what this browser holds to the database and lists the account's versions.
    effect(() => {
      this.signedIn();
      if (this.demo && this.versionsReady) untracked(() => void this.refreshAccountVersions());
    });
    // Closing or reloading the page keeps what is typed on this browser at once.
    const keepOnLeave = () => { if (this.demo && this.versionsReady) this.keepLocal('draft', ''); };
    window.addEventListener('pagehide', keepOnLeave);
    // The preview redraws whenever a choice changes while nothing plays.
    effect(() => {
      this.cast(); this.backdropMode(); this.cameraMoves(); this.depthLook(); this.captions(); this.popups(); this.movie(); this.step(); this.picturesVersion();
      if (this.phase() === 'ready') this.draw(this.at());
    });
    effect(() => {
      if (this.restored() && (this.run() || this.demoScript())) {
        const saved: Saved = {
          cast: this.cast(), backdrop: this.backdropMode(), scenes: this.edits(), voices: this.localVoices(), step: this.step(),
          aiVoices: this.aiVoices(), aiLines: this.aiLines(),
        };
        localStorage.setItem(this.storageKey(), JSON.stringify(saved));
      }
    });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('pagehide', keepOnLeave);
      if (this.draftTimer) clearTimeout(this.draftTimer);
      keepOnLeave();
      this.stopFlag = true;
      this.stopTake();
      this.stopPreview();
      this.tester.close();
      void this.audio?.close();
      for (const a of this.art.values()) disposePuppet(a.figure?.puppet);
      this.stage3d?.dispose();
      this.stage3d = null;
      for (const b of [...this.pictures.values(), ...this.vaultBackdrops.values(), ...this.uploads.values()]) b.close();
      if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
    });
  }

  // ---- loading

  private async load(): Promise<void> {
    if (this.demo) {
      await this.loadDemo();
      return;
    }
    try {
      const [run, overview] = await Promise.all([
        firstValueFrom(this.stories.get(this.runId)),
        firstValueFrom(this.vault.overview()),
      ]);
      this.run.set(run);
      this.characters.set(overview.characters);
      this.backgrounds.set(overview.backgrounds);
      if (!run.script?.scenes.length) {
        this.error.set(this.t('studio.storyMovie.this_story_has_no_script_yet'));
        return;
      }
      this.restore();
      this.phase.set('preparing');
      await this.prepare();
    } catch {
      this.error.set(this.t('studio.storyMovie.could_not_open_this_story'));
    }
  }

  /** The demo: your last script on this browser (else the sample), with your Vault when you are signed in. */
  private async loadDemo(): Promise<void> {
    this.scriptText.set(localStorage.getItem(DEMO_SCRIPT_KEY) || SAMPLE_COMEDY);
    this.originalScript.set(localStorage.getItem(DEMO_ORIGINAL_KEY) || this.scriptText());
    localStorage.setItem(DEMO_ORIGINAL_KEY, this.originalScript());
    this.startVersions();
    this.readScript();
    try {
      // Not waited on for long: signed out or offline, the built-in cartoons and drawn places play it.
      const overview = await firstValueFrom(this.vault.overview().pipe(timeout(4000)));
      this.characters.set(overview.characters);
      this.backgrounds.set(overview.backgrounds);
    } catch {
      this.characters.set([]);
    }
    if (!this.scenes().length) {
      this.error.set(this.t('studio.storyMovie.the_script_has_no_lines_load'));
      return;
    }
    this.restore();
    this.applyScript();
    this.phase.set('preparing');
    await this.prepare();
  }

  /**
   * Puts what the script says about the page on it: scene lengths, backdrops, places, who is on or
   * off stage, line times, the switches, Gemini voices and Vault characters. Only what the script
   * changed since it was last put on is taken, so your page changes the script never mentions stay.
   */
  private applyScript(): void {
    const now = this.demoScript();
    if (!now) return;
    const appliedText = localStorage.getItem(DEMO_APPLIED_KEY);
    const was = appliedText != null ? parseComedyScript(appliedText) : null;
    this.edits.set(mergeScriptEdits(this.edits(), was?.edits ?? null, now.edits));
    // The switches aren't saved between visits, so the first read after opening takes all of them.
    const s = mergeScriptSettings(this.settingsRead ? was?.settings ?? null : null, now.settings);
    this.settingsRead = true;
    if (s.captions != null) this.captions.set(s.captions);
    if (s.popups != null) this.popups.set(s.popups);
    if (s.sounds != null) this.sounds.set(s.sounds);
    if (s.music != null) this.music.set(s.music);
    if (s.musicVolume != null) this.musicVolume.set(s.musicVolume);
    if (s.cameraMoves != null) this.cameraMoves.set(s.cameraMoves);
    if (s.actionBoost != null) this.actionBoost.set(s.actionBoost);
    if (s.backdrop) this.backdropMode.set(s.backdrop);
    const changed = (a: Record<string, string> | undefined, b: Record<string, string>) =>
      Object.keys(b).filter((k) => !was || a?.[k] !== b[k]);
    const voices = changed(was?.aiVoices, now.aiVoices).filter((k) => GEMINI_VOICES.some((v) => v.id === now.aiVoices[k]));
    if (voices.length) this.aiVoices.update((all) => ({ ...all, ...Object.fromEntries(voices.map((k) => [k, now.aiVoices[k]])) }));
    const players = changed(was?.vaultCast, now.vaultCast);
    if (players.length) {
      const cast = { ...this.cast() };
      for (const name of players) {
        const who = this.characters().find((c) => normaliseName(c.name) === normaliseName(now.vaultCast[name]));
        if (who) cast[name] = who.id;
      }
      this.cast.set(cast);
    }
    localStorage.setItem(DEMO_APPLIED_KEY, this.scriptText());
  }

  /** The page's switches, as [SETTINGS] writes them. */
  private pageSettings(): ScriptSettings {
    return {
      captions: this.captions(), popups: this.popups(), sounds: this.sounds(), music: this.music(),
      musicVolume: this.musicVolume(), cameraMoves: this.cameraMoves(), actionBoost: this.actionBoost(), backdrop: this.backdropMode(),
    };
  }

  /** The script with every change you made on the page written into it. */
  scriptWithChanges(): string {
    const people = this.people();
    const vaultCast: Record<string, string> = {};
    for (const name of people) {
      const id = this.cast()[name];
      const who = id && !id.startsWith(TOON) ? this.characters().find((c) => c.id === id) : null;
      if (who) vaultCast[name] = who.name;
    }
    const aiVoices = Object.fromEntries(Object.entries(this.aiVoices()).filter(([k]) => people.includes(k)));
    return scriptWithEdits(this.scriptText(), this.edits(), { settings: this.pageSettings(), aiVoices, vaultCast });
  }

  /** Writes every page change into the script, so the script alone makes this movie (and the template carries it). */
  async writeChangesToScript(): Promise<void> {
    if (!this.demo || this.phase() !== 'ready') return;
    const text = this.scriptWithChanges();
    this.scriptText.set(text);
    localStorage.setItem(DEMO_SCRIPT_KEY, text);
    // The script now holds every change, so the page starts again from it alone.
    this.edits.set({});
    localStorage.removeItem(DEMO_APPLIED_KEY);
    await this.makeMovie();
    this.notice.set(this.t('studio.storyMovie.every_change_is_written_into_the'));
  }

  /** Reads the demo script: its scenes, its cast as built-in cartoons, its cameras and its style. */
  private readScript(): void {
    const script = parseComedyScript(this.scriptText());
    this.demoScript.set(script);
    this.scriptCameras.set(script.cameras);
    this.scriptLooks.set(script.looks);
    this.letterbox.set(script.letterbox);
    this.scriptMusic.set(script.music);
    this.scriptMusicDefault.set(script.musicDefault);
    this.depthLook.set(script.style === '3d');
    this.toonSpecs.clear();
    this.toons.set(script.cast.map((c) => {
      const id = `${TOON}${normaliseName(c.name)}`;
      this.toonSpecs.set(id, toonSpec(c.name, c.role, c.look));
      return {
        id, projectId: '', projectName: 'Built-in', isSharedVault: false, name: c.name, description: c.look, aliases: [],
        closedMouthAssetId: null, closedMouthUrl: TOON, openMouthAssetId: null, openMouthUrl: TOON, subtitleColorHex: null,
        age: null, gender: null, hair: null, clothes: null, additionalDetails: null, voicePreset: c.voice, isNarrator: false, updatedAt: '',
      };
    }));
  }

  /** Makes the movie again from the script as typed now; your placing, timing and recordings are kept. */
  async makeMovie(): Promise<void> {
    // A version just opened is already kept; only a script made from typing is kept again.
    if (this.demo && this.versionsReady && !this.openingVersion) void this.keepVersion('draft');
    if (this.phase() !== 'ready' && this.phase() !== 'loading') return;
    // A whole downloaded template pasted in: keep its script, store its recordings and pictures.
    const pasted = await this.takeTemplate(this.scriptText());
    if (pasted && !pasted.script) {
      this.notice.set(this.t('studio.storyMovie.that_template_has_no_script_in'));
      return;
    }
    if (pasted) this.scriptText.set(pasted.script);
    localStorage.setItem(DEMO_SCRIPT_KEY, this.scriptText());
    this.error.set(null);
    this.readScript();
    if (!this.scenes().length) {
      this.notice.set(this.t('studio.storyMovie.the_script_has_no_lines_yet'));
      return;
    }
    this.applyScript();
    const ids = new Set(this.drawable().map((c) => c.id));
    const cast: Record<string, string> = {};
    for (const name of this.people()) {
      const kept = this.castOf(this.cast(), name);
      cast[name] = kept && ids.has(kept) ? kept : matchPuppet(name, this.drawable()) ?? '';
    }
    this.cast.set(cast);
    for (const [id, a] of [...this.art]) {
      if (!id.startsWith(TOON)) continue;
      a.closed?.close();
      a.open?.close();
      this.art.delete(id);
    }
    for (const b of this.pictures.values()) b.close();
    this.pictures.clear();
    this.at.set(0);
    this.phase.set('preparing');
    await this.prepare();
    this.notice.set(this.t('studio.storyMovie.the_movie_was_made_again_from'));
  }

  // ---- drafts and saved versions

  /** Opens the versions: this browser's at once, then the account's when signed in. */
  private startVersions(): void {
    const stored = localStorage.getItem(CURRENT_MOVIE_KEY);
    const movieId = isMovieId(stored) ? stored : newMovieId();
    localStorage.setItem(CURRENT_MOVIE_KEY, movieId);
    this.movieId.set(movieId);
    this.localVersions.set(readLocalVersions());
    const newest = this.localVersions().find((v) => v.movieId === movieId);
    this.lastKeptScript = newest?.script ?? '';
    if (newest?.script && newest.script !== this.scriptText()) {
      this.versionStatus.set(this.t('studio.storyMovie.your_newest_is_different_from_the', [newest.kind === 'saved' ? 'saved version' : 'draft', versionTime(newest.at)]));
    }
    this.versionsReady = true;
    void this.refreshAccountVersions();
  }

  /** Keeps the script on this browser (synchronous, so nothing is lost when the page closes). Null when nothing changed. */
  private keepLocal(kind: VersionKind, label: string): ScriptVersion | null {
    const script = this.scriptText();
    const movieId = this.movieId();
    if (!script.trim() || !movieId) return null;
    if (kind === 'draft' && script === this.lastKeptScript) return null;
    const version: ScriptVersion = {
      id: `lv-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      movieId, title: titleOfScript(script) ?? 'Untitled movie', kind,
      label: kind === 'saved' ? label.trim().slice(0, 120) || 'Saved version' : '',
      at: new Date().toISOString(), chars: script.length, script, where: 'browser',
    };
    const next = writeLocalVersions(addLocalVersion(this.localVersions(), version));
    this.localVersions.set(next);
    this.lastKeptScript = script;
    return next.some((v) => v.id === version.id) ? version : null;
  }

  /** Before a sample or a template replaces the script, what was there is kept as a draft. */
  private keepLocalBeforeReplace(): void {
    if (this.demo && this.versionsReady) void this.keepVersion('draft');
  }

  /** Keeps a draft or a saved version: always on this browser, and on your account when signed in. */
  async keepVersion(kind: VersionKind, label = ''): Promise<void> {
    if (this.draftTimer) clearTimeout(this.draftTimer);
    this.draftTimer = null;
    const kept = this.keepLocal(kind, label);
    if (!kept) {
      if (kind === 'saved') this.versionStatus.set(this.t('studio.storyMovie.there_is_no_script_to_save'));
      return;
    }
    const what = kind === 'saved' ? `Saved "${kept.label}"` : 'Draft kept';
    if (!this.signedIn()) {
      this.versionStatus.set(this.t('studio.storyMovie.on_this_browser_only_at_sign', [what, versionTime(kept.at)]));
      return;
    }
    if (await this.sendToAccount(kept)) {
      this.versionStatus.set(this.t('studio.storyMovie.in_the_database_at', [what, versionTime(kept.at)]));
      await this.refreshAccountVersions();
    } else {
      this.versionStatus.set(this.t('studio.storyMovie.on_this_browser_at_your_account', [what, versionTime(kept.at)]));
    }
  }

  /** Saves the script as a version you keep, with the label typed. */
  async saveVersion(): Promise<void> {
    await this.keepVersion('saved', this.versionLabel());
    this.versionLabel.set('');
  }

  /** Sends one browser version to the account and marks it sent. */
  private async sendToAccount(v: ScriptVersion): Promise<boolean> {
    try {
      await firstValueFrom(this.movieScripts.keep(v.movieId, { kind: v.kind, label: v.label, title: v.title, script: v.script ?? '' }).pipe(timeout(15000)));
      this.localVersions.set(writeLocalVersions(this.localVersions().map((x) => (x.id === v.id ? { ...x, synced: true } : x))));
      return true;
    } catch {
      return false;
    }
  }

  /** The account's movies and this movie's versions; browser versions not yet sent go first (oldest first). */
  async refreshAccountVersions(): Promise<void> {
    if (!this.signedIn()) {
      this.accountVersions.set([]);
      this.accountMovies.set([]);
      return;
    }
    try {
      const unsent = this.localVersions().filter((v) => !v.synced).sort((a, b) => a.at.localeCompare(b.at)).slice(-20);
      for (const v of unsent) if (!(await this.sendToAccount(v))) break;
      const movieId = this.movieId();
      const [movies, versions] = await Promise.all([
        firstValueFrom(this.movieScripts.movies().pipe(timeout(15000))),
        firstValueFrom(this.movieScripts.versions(movieId).pipe(timeout(15000))),
      ]);
      if (movieId !== this.movieId()) return;
      this.accountMovies.set(movies.map((m) => ({ movieId: m.movieId, title: m.title, updatedAt: m.updatedAtUtc, versions: m.versions, saved: m.saved })));
      this.accountVersions.set(versions.map((v) => ({
        id: v.id, movieId: v.movieId, title: v.movieTitle, kind: v.kind, label: v.label, at: v.createdAtUtc, chars: v.characters, where: 'account' as const,
      })));
      // The database is where versions live: a browser copy already sent there is let go, so this browser only holds
      // what has not reached the account yet (it is sent next time).
      const unsentOnly = this.localVersions().filter((v) => !v.synced);
      if (unsentOnly.length !== this.localVersions().length) this.localVersions.set(writeLocalVersions(unsentOnly));
    } catch {
      this.versionStatus.set(this.t('studio.storyMovie.your_account_s_versions_could_not'));
    }
  }

  setVersionFilter(filter: VersionFilter): void {
    this.versionFilter.set(filter);
    this.versionPage.set(0);
  }

  setVersionQuery(query: string): void {
    this.versionQuery.set(query.slice(0, 120));
    this.versionPage.set(0);
  }

  pageVersions(step: number): void {
    this.versionPage.set(Math.max(0, Math.min(this.versionPages() - 1, this.currentVersionPage() + step)));
  }

  startRename(v: ScriptVersion): void {
    this.confirmDeleteId.set(null);
    this.renamingId.set(v.id);
    this.renameText.set(v.kind === 'saved' ? v.label : '');
  }

  cancelRename(): void {
    this.renamingId.set(null);
  }

  /** Names a version, or keeps a draft as a saved version with that name. */
  async renameVersion(v: ScriptVersion, label = this.renameText()): Promise<void> {
    if (this.versionBusy()) return;
    this.versionBusy.set(true);
    const name = label.trim() || 'Saved version';
    try {
      if (v.where === 'account') {
        await firstValueFrom(this.movieScripts.update(v.id, { kind: 'saved', label }).pipe(timeout(15000)));
        await this.refreshAccountVersions();
      } else {
        this.localVersions.set(writeLocalVersions(withChange(this.localVersions(), v.id, 'saved', label)));
      }
      this.versionStatus.set(v.kind === 'saved' ? this.t('studio.storyMovie.renamed_to', [name]) : this.t('studio.storyMovie.the_draft_is_kept_as', [name]));
      this.renamingId.set(null);
    } catch (e) {
      console.error('Renaming a movie version failed', e);
      this.versionStatus.set(this.t('studio.storyMovie.that_version_could_not_be_renamed'));
    } finally {
      this.versionBusy.set(false);
    }
  }

  /** Deletes a version on the second click (the first asks to confirm). */
  async deleteVersion(v: ScriptVersion): Promise<void> {
    if (this.confirmDeleteId() !== v.id) {
      this.renamingId.set(null);
      this.confirmDeleteId.set(v.id);
      return;
    }
    if (this.versionBusy()) return;
    this.versionBusy.set(true);
    try {
      if (v.where === 'account') {
        await firstValueFrom(this.movieScripts.remove(v.id).pipe(timeout(15000)));
        await this.refreshAccountVersions();
      } else {
        this.localVersions.set(writeLocalVersions(withoutVersion(this.localVersions(), v.id)));
      }
      this.versionStatus.set(`Deleted ${v.kind === 'saved' ? `"${v.label}"` : `the draft from ${versionTime(v.at)}`}.`);
    } catch (e) {
      console.error('Deleting a movie version failed', e);
      this.versionStatus.set(this.t('studio.storyMovie.that_version_could_not_be_deleted'));
    } finally {
      this.confirmDeleteId.set(null);
      this.versionBusy.set(false);
    }
  }

  startRenameMovie(): void {
    this.confirmDeleteMovie.set(false);
    this.renamingMovie.set(true);
    this.movieTitleText.set(this.movies().find((m) => m.movieId === this.movieId())?.title ?? titleOfScript(this.scriptText()) ?? '');
  }

  /** Renames the movie in the list (the script's [TITLE] line is left as you wrote it). */
  async renameMovie(): Promise<void> {
    const title = this.movieTitleText().trim();
    if (!title || this.versionBusy()) return;
    this.versionBusy.set(true);
    try {
      const movieId = this.movieId();
      this.localVersions.set(writeLocalVersions(withMovieTitle(this.localVersions(), movieId, title)));
      if (this.signedIn() && this.accountMovies().some((m) => m.movieId === movieId)) {
        await firstValueFrom(this.movieScripts.renameMovie(movieId, title).pipe(timeout(15000)));
        await this.refreshAccountVersions();
      }
      this.renamingMovie.set(false);
      this.versionStatus.set(this.t('studio.storyMovie.the_movie_is_now_called', [title]));
    } catch (e) {
      console.error('Renaming a movie failed', e);
      this.versionStatus.set(this.t('studio.storyMovie.the_movie_could_not_be_renamed'));
    } finally {
      this.versionBusy.set(false);
    }
  }

  /** Deletes this movie and every version of it on the second click, then opens the next movie (or starts a new one). */
  async deleteMovie(): Promise<void> {
    if (!this.confirmDeleteMovie()) {
      this.renamingMovie.set(false);
      this.confirmDeleteMovie.set(true);
      return;
    }
    if (this.versionBusy()) return;
    this.versionBusy.set(true);
    const movieId = this.movieId();
    const title = this.movies().find((m) => m.movieId === movieId)?.title || 'This movie';
    let deleted = false;
    try {
      if (this.signedIn() && this.accountMovies().some((m) => m.movieId === movieId)) {
        await firstValueFrom(this.movieScripts.removeMovie(movieId).pipe(timeout(15000)));
      }
      this.localVersions.set(writeLocalVersions(withoutMovie(this.localVersions(), movieId)));
      this.accountMovies.set(this.accountMovies().filter((m) => m.movieId !== movieId));
      this.accountVersions.set([]);
      // The script on screen is not kept again as a draft of the deleted movie.
      this.lastKeptScript = this.scriptText();
      deleted = true;
    } catch (e) {
      console.error('Deleting a movie failed', e);
      this.versionStatus.set(this.t('studio.storyMovie.the_movie_could_not_be_deleted'));
    } finally {
      this.confirmDeleteMovie.set(false);
      this.versionBusy.set(false);
    }
    if (!deleted) return;
    const next = this.movies().find((m) => m.movieId !== movieId);
    const nextId = next?.movieId ?? newMovieId();
    this.movieId.set(nextId);
    localStorage.setItem(CURRENT_MOVIE_KEY, nextId);
    if (next) {
      await this.refreshAccountVersions();
      const newest = this.versions()[0];
      if (newest) await this.openVersion(newest);
    }
    this.versionStatus.set(this.t('studio.storyMovie.deleted_and_all_its_versions', [title]));
  }

  signIn(): void {
    this.auth.openAuthModal();
  }

  /** Opens a version in the editor; the script there now is kept as a draft first, so nothing is lost. */
  async openVersion(v: ScriptVersion): Promise<void> {
    if (this.versionBusy()) return;
    this.versionBusy.set(true);
    try {
      await this.keepVersion('draft');
      let script = v.script;
      if (script === undefined) script = (await firstValueFrom(this.movieScripts.get(v.id).pipe(timeout(15000)))).script;
      this.scriptText.set(script);
      this.lastKeptScript = script;
      localStorage.setItem(DEMO_SCRIPT_KEY, script);
      this.keepAsOriginal();
      if (this.draftTimer) clearTimeout(this.draftTimer);
      this.draftTimer = null;
      this.versionStatus.set(`Opened ${v.kind === 'saved' ? `"${v.label}"` : 'the draft'} from ${versionTime(v.at)}. What you had is kept as a draft.`);
      this.openingVersion = true;
      if (this.phase() === 'ready' || this.phase() === 'loading') await this.makeMovie();
    } catch {
      this.versionStatus.set(this.t('studio.storyMovie.that_version_could_not_be_opened'));
    } finally {
      this.openingVersion = false;
      this.versionBusy.set(false);
    }
  }

  /** Switches to another movie: this one is kept as a draft, and the other's newest version opens. */
  async switchMovie(movieId: string): Promise<void> {
    if (!isMovieId(movieId) || movieId === this.movieId()) return;
    await this.keepVersion('draft');
    this.movieId.set(movieId);
    localStorage.setItem(CURRENT_MOVIE_KEY, movieId);
    this.accountVersions.set([]);
    await this.refreshAccountVersions();
    const newest = this.versions()[0];
    if (newest) await this.openVersion(newest);
  }

  /** Starts a new movie with an empty script outline; the current one stays in the list. */
  async newMovie(): Promise<void> {
    await this.keepVersion('draft');
    const movieId = newMovieId();
    this.movieId.set(movieId);
    localStorage.setItem(CURRENT_MOVIE_KEY, movieId);
    this.accountVersions.set([]);
    this.scriptText.set(NEW_MOVIE_SCRIPT);
    this.keepAsOriginal();
    this.versionStatus.set(this.t('studio.storyMovie.a_new_movie_is_started_the'));
  }

  loadSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_COMEDY);
    this.keepAsOriginal();
  }

  /** The movie-trailer spoof sample: title cards, punch-ins, shakes, fire, money and a flashback. */
  loadPushpaRuleSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_PUSHPA_RULE);
    this.keepAsOriginal();
    this.notice.set(this.t('studio.storyMovie.pushpa_complete_3d_spoof_scenes_campfire'));
  }

  /** Complete 4:29 (6-scene) Dragon Glimpse 3D comedy spoof timed beat-for-beat to the Hindi teaser. */
  loadDragonSpoofSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_DRAGON_SPOOF);
    this.keepAsOriginal();
    this.notice.set('Dragon Glimpse 3D Spoof (4:29 · 6 scenes: chai history briefing, Genesis tapri montage, devil reveal, campfire revolver monologue, checkpost & forest chase) is loaded. Press "Make the movie in 3D"!');
  }

  loadTrailerSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_TRAILER);
    this.keepAsOriginal();
    this.notice.set(this.t('studio.storyMovie.the_trailer_spoof_sample_is_loaded'));
  }

  /** The full action spoof: hero entry with glow, jeep and truck chase, helicopter, jump, explosion, red rage, wind. */
  loadSpoofSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_SPOOF);
    this.keepAsOriginal();
    this.notice.set(this.t('studio.storyMovie.the_action_spoof_sample_is_loaded'));
  }

  /** The long gangster spoof: campfire at night, party hall, car showroom, jungle clearing, fades, crowd, firelight. */
  loadGangSample(): void {
    this.keepLocalBeforeReplace();
    this.scriptText.set(SAMPLE_GANG);
    this.keepAsOriginal();
    this.notice.set(this.t('studio.storyMovie.the_gangster_spoof_sample_is_loaded'));
  }

  /** Opens (or closes) the "Make a script from my YouTube video" panel, set to the style chosen above. */
  toggleVideoScript(): void {
    const open = !this.videoScriptOpen();
    this.videoScriptOpen.set(open);
    if (open) {
      this.videoScriptStyle.set(this.depthLook() ? '3d' : '2d');
      this.videoScriptError.set(null);
    }
  }

  /**
   * Has the video model watch one of your own YouTube videos and write it as a script (with [CAST] looks, scene length=
   * and line at= times). What you had is kept as a draft first; then the new script opens in the editor.
   */
  async makeScriptFromVideo(): Promise<void> {
    if (this.videoScriptBusy()) return;
    const link = this.videoScriptLink().trim();
    if (!youtubeVideoId(link)) {
      this.videoScriptError.set(this.t('studio.storyMovie.paste_a_link_to_one_of_3'));
      return;
    }
    if (!this.signedIn()) {
      this.videoScriptError.set(this.t('studio.storyMovie.sign_in_first_only_videos_on'));
      return;
    }
    const style = this.videoScriptStyle();
    this.videoScriptError.set(null);
    this.videoScriptBusy.set(true);
    this.videoScriptSeconds.set(0);
    const started = Date.now();
    const tick = setInterval(() => this.videoScriptSeconds.set((Date.now() - started) / 1000), 1000);
    try {
      const made = await firstValueFrom(this.movieScripts.fromMyVideo({ link, style, guide: scriptGuide(style) }).pipe(timeout(300_000)));
      if (!made?.script?.trim()) throw new Error('empty');
      this.keepLocalBeforeReplace();
      const script = withStyleLine(made.script, style);
      this.scriptText.set(script);
      localStorage.setItem(DEMO_SCRIPT_KEY, script);
      this.keepAsOriginal();
      this.depthLook.set(style === '3d');
      this.videoScriptOpen.set(false);
      this.videoScriptLink.set('');
      if (this.phase() === 'ready' || this.phase() === 'loading') await this.makeMovie();
      this.notice.set(this.t('studio.storyMovie.a_script_was_written_from_what', [style.toUpperCase(), made.videoTitle]));
    } catch (err) {
      this.videoScriptError.set(err instanceof Error && err.message === 'empty'
        ? this.t('studio.storyMovie.the_video_model_gave_back_no')
        : err instanceof Error && err.name === 'TimeoutError'
          ? this.t('studio.storyMovie.watching_the_video_took_too_long')
          : videoScriptError(err));
    } finally {
      clearInterval(tick);
      this.videoScriptBusy.set(false);
    }
  }

  /**
   * The template: every rule, then (when there is one) your script with every page change written in,
   * then (when given) your recordings and pictures as [MEDIA] lines, so the file holds everything.
   */
  private templateText(media: readonly TemplateMedia[] = [], style: MovieStyle = this.depthLook() ? '3d' : '2d'): string {
    const guide = scriptGuide(style);
    if (!this.demo || !this.scriptText().trim()) return guide;
    const mine = withStyleLine(this.phase() === 'ready' ? this.scriptWithChanges() : this.scriptText(), style);
    return `${guide}\n\n${SCRIPT_MARKER}\n` +
      `(Paste this back into AnimStudio, or give it to any tool: it holds every scene, line, place, time, action, effect, look, camera, music and setting.)\n\n${mine}\n` +
      mediaSection(media);
  }

  /** Your recorded takes for the script's lines and your uploaded scene pictures, ready for the template. */
  private async templateMedia(): Promise<TemplateMedia[]> {
    if (!this.demo) return [];
    const as = async (kind: MediaKind, key: string, blob: Blob): Promise<TemplateMedia> => ({
      kind, key,
      type: blob.type.replace(/\s+/g, '') || (kind === 'take' ? 'audio/webm' : 'image/png'),
      base64: bytesToBase64(new Uint8Array(await blob.arrayBuffer())),
    });
    const lines = new Set(this.allLines().map((l) => l.id));
    const out: TemplateMedia[] = [];
    for (const [id, blob] of await loadTakes(this.runId)) if (lines.has(id)) out.push(await as('take', id, blob));
    for (const s of this.scenes()) {
      const picture = await loadBackdrop(this.runId, s.number);
      if (picture) out.push(await as('backdrop', String(s.number), picture));
    }
    for (const name of new Set(this.people().map((p) => normaliseName(p)))) {
      const picture = await loadOwnArt(this.runId, 'picture', name);
      if (picture) out.push(await as('character', name, picture));
      const model = await loadOwnArt(this.runId, 'model', name);
      if (model) out.push({ ...(await as('model', name, model)), type: 'model/gltf-binary' });
    }
    return out;
  }

  /** Stores a template's recordings and pictures in this browser, for the movie to load. */
  private async keepTemplateMedia(media: readonly TemplateMedia[]): Promise<{ takes: number; pictures: number }> {
    const kept = { takes: 0, pictures: 0 };
    const taken: string[] = [];
    for (const m of media) {
      let blob: Blob;
      try {
        blob = new Blob([base64ToBytes(m.base64)], { type: m.type });
      } catch {
        continue;
      }
      if (m.kind === 'take') {
        await saveTake(this.runId, m.key, blob);
        this.takeSound.delete(m.key);
        taken.push(m.key);
        kept.takes++;
      } else if (m.kind === 'character' || m.kind === 'model') {
        // Checked like any imported file: a template is text from outside.
        if (blob.size > (m.kind === 'model' ? ARTWORK_MAX_MODEL_BYTES : ARTWORK_MAX_PICTURE_BYTES)) continue;
        if (m.kind === 'model' && !looksLikeGlb(new Uint8Array(await blob.slice(0, 12).arrayBuffer()))) continue;
        await saveOwnArt(this.runId, m.kind === 'model' ? 'model' : 'picture', normaliseName(m.key), blob);
        kept.pictures++;
      } else {
        const scene = Number(m.key);
        await saveBackdrop(this.runId, scene, blob);
        this.uploads.get(scene)?.close();
        this.uploads.delete(scene);
        kept.pictures++;
      }
    }
    // A carried take is a recording, so it isn't made again with an AI voice.
    if (taken.length) this.aiLines.update((a) => omitKeys(a, ...taken));
    return kept;
  }

  /**
   * Takes a downloaded template (pasted into the script box or opened as a file): keeps its script
   * and stores its recordings and pictures. Null when the text is just a script.
   */
  private async takeTemplate(text: string): Promise<{ script: string; takes: number; pictures: number } | null> {
    const read = readTemplate(text);
    if (!read.template && !read.media.length) return null;
    const kept = await this.keepTemplateMedia(read.media);
    return { script: read.script, ...kept };
  }

  /** Opens a downloaded template (or any script file): its script, recordings and pictures come back. */
  async openTemplate(input: HTMLInputElement): Promise<void> {
    this.keepLocalBeforeReplace();
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 300 * 1024 * 1024) {
      this.notice.set(this.t('studio.storyMovie.that_file_is_too_big_to'));
      return;
    }
    const text = await file.text();
    const taken = await this.takeTemplate(text);
    const script = taken ? taken.script : text.trim();
    if (!script || (!taken && script.startsWith(scriptGuide().split('\n')[0]))) {
      this.notice.set(this.t('studio.storyMovie.that_template_has_only_the_rules'));
      return;
    }
    this.scriptText.set(script);
    localStorage.setItem(DEMO_SCRIPT_KEY, script);
    if (this.phase() === 'ready' || this.phase() === 'loading') await this.makeMovie();
    const carried = taken && (taken.takes || taken.pictures) ? ` and ${taken.takes} recording(s) and ${taken.pictures} picture(s)` : '';
    this.notice.set(this.t('studio.storyMovie.opened_its_script_are_back_compare', [file.name, carried]));
  }

  /** Puts a script the Movie code card repaired into the script box; what was there is kept as a draft first. */
  async applyMovieCode(script: string): Promise<void> {
    if (!this.demo || script === this.scriptText()) return;
    this.keepLocalBeforeReplace();
    this.scriptText.set(script);
    localStorage.setItem(DEMO_SCRIPT_KEY, script);
    if (this.phase() === 'ready' || this.phase() === 'loading') await this.makeMovie();
    this.notice.set(this.t('studio.storyMovie.your_script_is_changed_compare_with'));
  }

  /** Saves the movie as a JSON timeline (every scene, line, effect and look with its time) for any other tool. */
  downloadTimeline(): void {
    const script = this.demoScript();
    const json = movieTimeline({
      title: this.title() || 'AnimStudio movie',
      format: this.wide() ? 'Wide' : 'Vertical',
      style: this.depthLook() ? '3d' : '2d',
      letterbox: this.letterbox(),
      cast: script?.cast ?? this.people().map((name) => ({ name })),
      movie: this.movie(),
      cameraOf: (n) => this.cameraOf(n),
      musicOf: (n) => this.musicOf(n),
      sceneLooks: (n) => this.scriptLooks()[n] ?? [],
      mouthCuesOf: (scene, line) => this.lineMouthCues(scene, line),
      script: script ? this.scriptText() : null,
    });
    const name = (this.title() || 'animstudio-movie').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'animstudio-movie';
    const url = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name} — timeline.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notice.set(this.t('studio.storyMovie.the_timeline_is_downloaded_every_scene'));
  }

  /** Exports the current script's cast (names, roles, 3D/2D looks, voices) as JSON for AI review or reuse. */
  exportCast(): void {
    const parsed = parseComedyScript(this.scriptText());
    const payload = {
      title: this.title() || 'AnimStudio cast',
      exportedAt: new Date().toISOString(),
      cast: parsed.cast.map((c) => ({
        name: c.name, role: c.role, look: c.look, voice: c.voice,
        ...(parsed.aiVoices[c.name] ? { gemini: parsed.aiVoices[c.name] } : {}),
      })),
    };
    const name = (this.title() || 'animstudio-cast').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'animstudio-cast';
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name} — cast.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notice.set(this.t('studio.storyMovie.exported_character_s_to', [payload.cast.length, a.download]));
  }

  /** Imports a cast JSON file (or array of characters) and updates the [CAST] lines in the current script. */
  async importCast(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const items: { name?: string; role?: string; look?: string; voice?: string; gemini?: string }[] =
        Array.isArray(raw) ? raw : Array.isArray(raw?.cast) ? raw.cast : [];
      if (!items.length) {
        this.notice.set(this.t('studio.storyMovie.no_characters_found_in_that_json'));
        return;
      }
      const castLines = items
        .filter((c) => c.name?.trim())
        .map((c) => {
          const parts = [c.name!.trim(), c.role?.trim() || 'youth', c.look?.trim() || '', `voice=${c.voice?.trim() || 'man'}`];
          if (c.gemini?.trim()) parts.push(`gemini=${c.gemini.trim()}`);
          return `[CAST]: ${parts.join(' | ')}`;
        });
      const existing = this.scriptText().replace(/\r\n/g, '\n').split('\n');
      const withoutCast = existing.filter((l) => !/^\s*\[(CAST|CHARACTERS?|पात्र)\]\s*:/i.test(l));
      const firstScene = withoutCast.findIndex((l) => /^\s*\[(SCENE|दृश्य)\]\s*:/i.test(l));
      const insertAt = firstScene >= 0 ? firstScene : withoutCast.length;
      withoutCast.splice(insertAt, 0, ...castLines, '');
      const updated = withoutCast.join('\n');
      this.scriptText.set(updated);
      localStorage.setItem(DEMO_SCRIPT_KEY, updated);
      this.notice.set(this.t('studio.storyMovie.imported_character_s_into_the_script', [castLines.length]));
      if (this.phase() === 'ready') await this.makeMovie();
    } catch {
      this.notice.set(this.t('studio.storyMovie.could_not_read_that_cast_json'));
    }
  }

  /** Exports all scenes (places, cameras, music, placements & second-by-second lines) as JSON for frame-by-frame review. */
  exportScenes(): void {
    const parsed = parseComedyScript(this.scriptText());
    const payload = {
      title: this.title() || 'AnimStudio scenes',
      style: this.depthLook() ? '3d' : '2d',
      scenes: parsed.scenes.map((s) => ({
        number: s.number,
        headline: s.headline,
        camera: parsed.cameras[s.number] ?? 'auto',
        music: parsed.music[s.number] ?? parsed.musicDefault ?? 'epic',
        looks: parsed.looks[s.number] ?? [],
        seconds: parsed.edits[s.number]?.seconds ?? null,
        places: parsed.edits[s.number]?.places ?? {},
        lines: s.lines,
      })),
    };
    const name = (this.title() || 'animstudio-scenes').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'animstudio-scenes';
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name} — scenes.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notice.set(this.t('studio.storyMovie.exported_scene_s_to', [payload.scenes.length, a.download]));
  }

  /** Makes the script as it is now the version later changes are compared with. */
  keepAsOriginal(): void {
    this.originalScript.set(this.scriptText());
    localStorage.setItem(DEMO_ORIGINAL_KEY, this.scriptText());
  }

  /** Puts the script back to its first version (press "Make the movie" to see it). */
  restoreOriginal(): void {
    this.scriptText.set(this.originalScript());
  }

  /** Shows the movie in 2D or 3D, and writes the choice into the script's [STYLE] line so the template says the same. */
  setStyle(style: MovieStyle): void {
    this.depthLook.set(style === '3d');
    if (this.demo && this.scriptText().trim()) this.scriptText.set(withStyleLine(this.scriptText(), style));
    if (this.phase() === 'ready') this.draw(this.at());
  }

  /** Puts a character from the designer into the script (their [CAST] line is replaced if they are already in it). */
  async putCastLine(e: { line: string; name: string }): Promise<void> {
    this.keepLocalBeforeReplace();
    this.scriptText.set(withCastLine(this.scriptText(), e.line, e.name));
    this.notice.set(this.t('studio.storyMovie.is_in_the_script_s_cast', [e.name]));
  }

  async copyTemplate(style: MovieStyle = this.depthLook() ? '3d' : '2d'): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.templateText([], style));
      this.notice.set(this.t('studio.storyMovie.the_template_and_all_its_rules'));
    } catch {
      this.notice.set(this.t('studio.storyMovie.could_not_copy_use_download_the'));
    }
  }

  /** Saves the template with every rule, your script with all changes, and your recordings and pictures. */
  async downloadTemplate(style: MovieStyle = this.depthLook() ? '3d' : '2d'): Promise<void> {
    const media = await this.templateMedia().catch((e: unknown) => {
      console.error('Reading recordings and pictures for the template failed', e);
      return [] as TemplateMedia[];
    });
    const url = URL.createObjectURL(new Blob([this.templateText(media, style)], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `animstudio-${style}-movie-script-template.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const takes = media.filter((m) => m.kind === 'take').length;
    const carried = media.length ? ` It also carries your ${takes} recording(s) and ${media.length - takes} picture(s); "Open a template file" brings them all back.` : '';
    this.notice.set(this.t('studio.storyMovie.the_template_is_downloaded_give_it', [carried]));
  }

  /** The saved cast for this story, else each character matched to the Vault puppet named for them. */
  private restore(): void {
    let saved: Partial<Saved> = {};
    try {
      saved = JSON.parse(localStorage.getItem(this.storageKey()) ?? '{}') as Partial<Saved>;
    } catch {
      saved = {};
    }
    const ids = new Set(this.drawable().map((c) => c.id));
    const cast: Record<string, string> = {};
    for (const name of this.people()) {
      const kept = saved.cast?.[name];
      cast[name] = typeof kept === 'string' && (kept === '' || ids.has(kept)) ? kept : matchPuppet(name, this.drawable()) ?? '';
    }
    this.cast.set(cast);
    if (saved.backdrop && ['auto', 'picture', 'vault', 'studio'].includes(saved.backdrop)) this.backdropMode.set(saved.backdrop);
    if (saved.scenes && typeof saved.scenes === 'object') this.edits.set(saved.scenes);
    if (saved.voices && typeof saved.voices === 'object') this.localVoices.set(saved.voices);
    if (saved.aiVoices && typeof saved.aiVoices === 'object') this.aiVoices.set(saved.aiVoices);
    if (saved.aiLines && typeof saved.aiLines === 'object') this.aiLines.set(saved.aiLines);
    if (saved.step && MOVIE_STEPS.some((s) => s.id === saved.step)) this.step.set(saved.step);
    this.restored.set(true);
  }

  /** Decodes every scene's narration, the music and the devotional sounds, and loads the cast and pictures. */
  private async prepare(): Promise<void> {
    this.audio ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    const scenes = this.scenes();
    let done = 0;
    for (const s of scenes) {
      this.status.set(this.t('studio.storyMovie.getting_scene_of_ready', [s.number, scenes.length]));
      await Promise.all([this.loadSceneSound(s), this.loadPicture(s)]);
      this.progress.set(++done / scenes.length);
    }
    this.status.set(this.t('studio.storyMovie.bringing_in_the_cast'));
    await this.loadCast();
    await Promise.all([this.loadMusic(), this.devotional() ? this.loadSfx() : Promise.resolve(), this.loadTakes(), this.loadComedyFx(), this.loadUploads(), this.loadOwnArtwork()]);
    await this.loadVaultBackdrops();
    this.progress.set(0);
    this.phase.set('ready');
    this.status.set('');
    this.draw(0);
  }

  private async loadSceneSound(s: StoryScene): Promise<void> {
    if (!s.hasAudio || this.sceneSound.has(s.number)) return;
    try {
      const blob = await firstValueFrom(this.stories.sceneAudio(this.runId, s.number));
      const buffer = await this.audio!.decodeAudioData(await blob.arrayBuffer());
      const rms = loudness(mono(buffer), buffer.sampleRate, HOP);
      this.sceneSound.set(s.number, { buffer, mouth: mouthFromLoudness(rms), silences: silencesIn(rms, HOP) });
      this.voiced.set(this.sceneSound.size);
      this.soundsVersion.update((v) => v + 1);
    } catch {
      // A scene without its narration plays silent for its estimated length.
    }
  }

  private async loadPicture(s: StoryScene): Promise<void> {
    if (this.pictures.has(s.number)) return;
    if (this.demo) {
      // The demo draws each scene's place (kitchen, park, street…) from the words of its [SCENE] line.
      const kind = placeKind(s.background ?? s.headline);
      if (!kind) return;
      const W = this.wide() ? 1280 : 720;
      const H = this.wide() ? 720 : 1280;
      const canvas = new OffscreenCanvas(W, H);
      drawPlace(canvas.getContext('2d') as unknown as CanvasRenderingContext2D, kind, W, H, isNight(`${s.headline} ${s.mood ?? ''}`));
      this.pictures.set(s.number, canvas.transferToImageBitmap());
      this.picturesVersion.update((v) => v + 1);
      return;
    }
    if (!s.hasImage) return;
    try {
      const blob = await firstValueFrom(this.stories.sceneImage(this.runId, s.number));
      this.pictures.set(s.number, await blobToBitmap(blob, false));
    } catch {
      // No picture: the scene falls back to a Vault background or the drawn room.
    }
  }

  /** Loads the puppets the cast uses (once each). */
  async loadCast(): Promise<void> {
    const wanted = new Set(Object.values(this.cast()).filter(Boolean));
    for (const id of wanted) {
      if (this.art.has(id)) continue;
      const spec = this.toonSpecs.get(id);
      if (spec) {
        const make = (open: boolean) => {
          const canvas = new OffscreenCanvas(TOON_W, TOON_H);
          drawToon(canvas.getContext('2d') as unknown as CanvasRenderingContext2D, spec, open);
          return canvas.transferToImageBitmap();
        };
        // The pictures size it on stage and show it in lists; on stage it is drawn live in each frame's pose.
        this.art.set(id, { closed: make(false), open: make(true), figure: { rig: null, eyes: toonEyes(spec) }, seed: this.art.size + 1, toon: spec });
        continue;
      }
      const c = this.characters().find((x) => x.id === id);
      if (!c) continue;
      const W = this.wide() ? 1280 : 720;
      const H = this.wide() ? 720 : 1280;
      this.art.set(id, await loadCharacterArt(c, (url, cut) => this.bitmap(url, cut), this.engine, W, H, this.art.size + 1));
    }
  }

  private async loadMusic(): Promise<void> {
    if (!this.run()?.music || this.musicBuffer) return;
    try {
      const blob = await firstValueFrom(this.stories.musicFile(this.runId));
      this.musicBuffer = await this.audio!.decodeAudioData(await blob.arrayBuffer());
    } catch {
      this.musicBuffer = null;
    }
  }

  /** The devotional pack from the Effects library (added to the library the first time). */
  private async loadSfx(): Promise<void> {
    try {
      let clips = await firstValueFrom(this.effects.list({ tag: 'devotional' }, true));
      if (clips.length < Object.keys(SFX_TAG).length) {
        await firstValueFrom(this.effects.importSfxPack({ genre: 'devotional' }));
        clips = await firstValueFrom(this.effects.list({ tag: 'devotional' }, true));
      }
      for (const [cue, tag] of Object.entries(SFX_TAG) as [DevotionalSfx, string][]) {
        const clip: EffectClip | undefined = clips.find((c) =>
          c.tags.some((t) => t.toLowerCase() === tag) && (!c.contentType || c.contentType.startsWith('audio')));
        if (!clip) continue;
        const res = await fetch(this.effects.contentUrl(clip.id), { cache: 'no-store' });
        if (res.ok) this.sfx.set(cue, await this.audio!.decodeAudioData(await res.arrayBuffer()));
      }
    } catch {
      // The movie plays without its devotional sounds.
    }
  }

  /** Loads one comedy effect: real extracted WAV sample first, offline Web Audio synth fallback if unavailable. */
  private async decodeComedyFxBuffer(fx: ComedyFx): Promise<AudioBuffer> {
    const sampleUrl = COMEDY_FX_SAMPLE_URL[fx];
    if (sampleUrl && this.audio) {
      try {
        const res = await fetch(this.effects.sfxAssetUrl(sampleUrl), { cache: 'force-cache' });
        if (res.ok) {
          return await this.audio.decodeAudioData(await res.arrayBuffer());
        }
      } catch {
        // Fall back to deterministic browser synthesis when offline or sample unavailable.
      }
    }
    return renderFx(fx, SAMPLE_RATE);
  }

  /** The comedy effects' sounds (real extracted WAV samples where available, browser synth fallback). */
  private async loadComedyFx(): Promise<void> {
    await Promise.all(
      COMEDY_FX.map(async (f) => {
        if (this.fxSound.has(f.id)) return;
        try {
          this.fxSound.set(f.id, await this.decodeComedyFxBuffer(f.id));
        } catch {
          // That effect stays silent; its pop-up still shows.
        }
      })
    );
    for (let v = this.gunshotTakes.length + 1; v <= GUNSHOT_TAKES; v++) {
      try {
        this.gunshotTakes.push(await renderFx('gunshot', SAMPLE_RATE, v));
      } catch {
        break; // The plain gunshot plays for every shot.
      }
    }
    for (let v = this.gunshotTakes.length + 1; v <= GUNSHOT_TAKES; v++) {
      try {
        this.gunshotTakes.push(await renderFx('gunshot', SAMPLE_RATE, v));
      } catch {
        break; // The plain gunshot plays for every shot.
      }
    }
  }

  private async loadVaultBackdrops(): Promise<void> {
    const picked = Object.values(this.edits()).map((e) => e.backdrop).filter((b): b is string => !!b && !['picture', 'studio', 'upload'].includes(b));
    for (const s of this.scenes()) {
      const bg = matchBackdrop(s.background ?? s.headline, this.backgrounds());
      if (bg) await this.loadVaultBackdrop(bg.assetId);
    }
    for (const id of picked) await this.loadVaultBackdrop(id);
  }

  private async loadVaultBackdrop(assetId: string): Promise<void> {
    const bg = this.backgrounds().find((b) => b.assetId === assetId);
    if (!bg || this.vaultBackdrops.has(assetId)) return;
    const bitmap = await this.bitmap(bg.url);
    if (bitmap) {
      this.vaultBackdrops.set(assetId, bitmap);
      this.picturesVersion.update((v) => v + 1);
    }
  }

  /** Your recorded lines for this story, from this browser. */
  private async loadTakes(): Promise<void> {
    const stored = await loadTakes(this.runId);
    for (const [lineId, blob] of stored) await this.decodeTake(lineId, blob);
  }

  private async decodeTake(lineId: string, blob: Blob): Promise<Take | null> {
    try {
      const buffer = await this.audio!.decodeAudioData(await blob.arrayBuffer());
      const take = { buffer, mouth: mouthFromLoudness(loudness(mono(buffer), buffer.sampleRate, HOP)) };
      this.takeSound.set(lineId, take);
      this.takes.update((t) => ({ ...t, [lineId]: buffer.duration }));
      return take;
    } catch {
      return null;
    }
  }

  private async bitmap(url: string | null, cutOut = false): Promise<ImageBitmap | null> {
    const signed = this.vault.assetUrl(url);
    if (!signed) return null;
    try {
      const res = await fetch(signed, { cache: 'no-store' });
      return res.ok ? await blobToBitmap(await res.blob(), cutOut) : null;
    } catch {
      return null;
    }
  }

  // ---- choices

  setCast(name: string, id: string): void {
    this.cast.update((c) => ({ ...c, [name]: id }));
    void this.loadCast().then(() => this.phase() === 'ready' && this.draw(this.at()));
  }

  characterName(id: string): string {
    return this.drawable().find((c) => c.id === id)?.name ?? this.characters().find((c) => c.id === id)?.name ?? '';
  }

  isToon(id: string): boolean {
    return id.startsWith(TOON);
  }

  // ---- steps

  goTo(step: MovieStep, scene: number | null = null): void {
    this.step.set(step);
    if (scene !== null) this.focusOn(scene);
  }

  nextStep(): void {
    const i = MOVIE_STEPS.findIndex((s) => s.id === this.step());
    if (i >= 0 && i < MOVIE_STEPS.length - 1) this.step.set(MOVIE_STEPS[i + 1].id);
  }

  /** Picks a scene to set up and shows its first moment. */
  focusOn(scene: number): void {
    this.focusScene.set(scene);
    const m = this.movie().find((x) => x.number === scene);
    if (m && this.phase() === 'ready') this.seek(m.start + Math.min(0.5, m.duration / 2));
  }

  // ---- 1. characters

  /** Whether a story person is played by a drawable Vault character, one with no picture yet, or nobody. */
  castStatus(name: string): 'ok' | 'no-picture' | 'missing' {
    if (this.castOf(this.cast(), name)) return 'ok';
    const undrawn = this.characters().filter((c) => !c.closedMouthUrl && !c.openMouthUrl);
    return matchPuppet(name, undrawn) ? 'no-picture' : 'missing';
  }

  /** The Vault character of that name with no picture yet, to open in the Vault. */
  undrawnFor(name: string): VaultCharacterDto | null {
    const undrawn = this.characters().filter((c) => !c.closedMouthUrl && !c.openMouthUrl);
    const id = matchPuppet(name, undrawn);
    return undrawn.find((c) => c.id === id) ?? null;
  }

  /** Reads the Vault again (after making a character there) and casts anyone still unplayed. */
  async refreshVault(): Promise<void> {
    try {
      const overview = await firstValueFrom(this.vault.overview());
      this.characters.set(overview.characters);
      this.backgrounds.set(overview.backgrounds);
      const cast = { ...this.cast() };
      for (const name of this.people()) if (!cast[name]) cast[name] = matchPuppet(name, this.drawable()) ?? '';
      this.cast.set(cast);
      await this.loadCast();
      this.notice.set(this.t('studio.storyMovie.vault_reloaded'));
      if (this.phase() === 'ready') this.draw(this.at());
    } catch {
      this.notice.set(this.t('studio.storyMovie.could_not_reload_the_vault'));
    }
  }

  // ---- 2. scenes

  sceneEdit(scene: number): SceneEdit {
    return this.edits()[scene] ?? {};
  }

  private updateEdit(scene: number, change: (e: SceneEdit) => SceneEdit): void {
    this.edits.update((all) => ({ ...all, [scene]: change(all[scene] ?? {}) }));
  }

  setSceneBackdrop(scene: number, backdrop: string): void {
    this.updateEdit(scene, (e) => ({ ...e, backdrop: backdrop || null }));
    if (backdrop && !['picture', 'studio', 'upload'].includes(backdrop)) void this.loadVaultBackdrop(backdrop);
  }

  hasUpload(scene: number): boolean {
    this.picturesVersion();
    return this.uploads.has(scene);
  }

  /** Puts your own picture behind a scene (kept in this browser). */
  async useOwnBackdrop(scene: number, input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) {
      this.notice.set(this.t('studio.storyMovie.pick_a_picture_jpg_png_or'));
      return;
    }
    const bitmap = await blobToBitmap(file, false).catch(() => null);
    if (!bitmap) {
      this.notice.set(this.t('studio.storyMovie.that_picture_could_not_be_read'));
      return;
    }
    this.uploads.get(scene)?.close();
    this.uploads.set(scene, bitmap);
    await saveBackdrop(this.runId, scene, file);
    this.picturesVersion.update((v) => v + 1);
    this.setSceneBackdrop(scene, 'upload');
  }

  async removeOwnBackdrop(scene: number): Promise<void> {
    this.uploads.get(scene)?.close();
    this.uploads.delete(scene);
    await deleteBackdrop(this.runId, scene);
    if (this.sceneEdit(scene).backdrop === 'upload') this.setSceneBackdrop(scene, '');
    this.picturesVersion.update((v) => v + 1);
  }

  // ---- artwork made outside the app (artwork-pack.ts)

  /** Downloads the sheet for an image tool: a prompt and a file name for every character and every place in the script. */
  downloadArtworkBrief(): void {
    const script = this.demoScript() ?? parseComedyScript(this.scriptText());
    const text = artworkBrief(script.title, script.cast, script.scenes, this.depthLook() ? '3d' : '2d', script.format !== 'Vertical');
    const name = (script.title || 'animstudio-movie').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'animstudio-movie';
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name} - artwork prompts.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notice.set(this.t('studio.storyMovie.the_artwork_sheet_is_downloaded_a'));
  }

  /**
   * Brings in a pack of artwork picked together: character pictures (2D), character models (.glb, 3D) and scene
   * backgrounds, each matched to the script by its file name and checked before it is kept (in this browser).
   */
  async importArtwork(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])].slice(0, ARTWORK_MAX_FILES);
    input.value = '';
    if (!files.length) return;
    const script = this.demoScript() ?? parseComedyScript(this.scriptText());
    const cast = this.people().map((name) => ({ name }));
    const { matched, unmatched } = matchArtwork(files.map((f) => f.name), cast, script.scenes);
    const refused: string[] = unmatched.map((f) => `${f}: its name matches no character or scene`);
    const notes: string[] = [];
    const done = { pictures: 0, models: 0, backdrops: 0 };
    const stored = new Set<string>();
    for (const m of matched) {
      const file = files.find((f) => f.name === m.file);
      if (!file) continue;
      try {
        if (m.kind === 'model') {
          if (file.size > ARTWORK_MAX_MODEL_BYTES) { refused.push(`${file.name}: a model must be under 25 MB`); continue; }
          if (!looksLikeGlb(new Uint8Array(await file.slice(0, 12).arrayBuffer()))) { refused.push(`${file.name}: it is not a .glb (binary glTF 2) file`); continue; }
          await saveOwnArt(this.runId, 'model', normaliseName(m.name!), new Blob([await file.arrayBuffer()], { type: 'model/gltf-binary' }));
          done.models++;
          continue;
        }
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > ARTWORK_MAX_PICTURE_BYTES) { refused.push(`${file.name}: a picture must be PNG, JPG or WebP under 15 MB`); continue; }
        const bitmap = await createImageBitmap(file).catch(() => null);
        if (!bitmap) { refused.push(`${file.name}: it could not be read as a picture`); continue; }
        if (m.kind === 'backdrop') {
          const check = checkBackdropPicture(bitmap.width, bitmap.height, this.wide());
          bitmap.close();
          if (!check.ok) { refused.push(`${file.name}: ${check.problems.join(' ')}`); continue; }
          if (!stored.has(file.name)) notes.push(...check.notes.map((n) => `${file.name}: ${n}`));
          stored.add(file.name);
          await saveBackdrop(this.runId, m.scene!, file);
          this.uploads.get(m.scene!)?.close();
          this.uploads.delete(m.scene!);
          this.setSceneBackdrop(m.scene!, 'upload');
          done.backdrops++;
          continue;
        }
        // A character: looked at at no more than 1024 px, which is all the check needs.
        const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
        const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const pixels = ctx?.getImageData(0, 0, canvas.width, canvas.height);
        const check = pixels
          ? checkCharacterPicture(pixels.data, canvas.width, canvas.height)
          : { ok: false, problems: ['it could not be read as a picture'], notes: [] };
        const tall = Math.round(canvas.height / scale);
        bitmap.close();
        // The size is judged on the picture itself, not on the copy it was looked at in.
        const problems = check.problems.filter((p) => !/px high/.test(p)).concat(tall < 400 ? [`It is only ${tall} px high; a character needs at least 400.`] : []);
        if (problems.length) { refused.push(`${file.name}: ${problems.join(' ')}`); continue; }
        notes.push(...check.notes.filter((n) => !/px high/.test(n)).map((n) => `${file.name}: ${n}`));
        await saveOwnArt(this.runId, 'picture', normaliseName(m.name!), file);
        done.pictures++;
      } catch {
        refused.push(`${file.name}: it could not be kept in this browser`);
      }
    }
    await Promise.all([this.loadUploads(), this.loadOwnArtwork(true)]);
    if (this.phase() === 'ready') this.draw(this.at());
    const got = [
      done.pictures ? `${done.pictures} character picture(s) for 2D` : '', done.models ? `${done.models} character model(s) for 3D` : '',
      done.backdrops ? `${done.backdrops} scene background(s)` : '',
    ].filter(Boolean).join(', ');
    this.notice.set(
      `${got ? `Imported ${got}.` : 'Nothing was imported.'}` +
      `${refused.length ? ` Left out: ${refused.slice(0, 6).join('; ')}${refused.length > 6 ? `; and ${refused.length - 6} more` : ''}.` : ''}` +
      `${notes.length ? ` Worth a look: ${notes.slice(0, 4).join('; ')}.` : ''}`,
    );
  }

  /** Takes every imported character picture and model off this movie; the built-in cartoons play again. Backgrounds are removed per scene. */
  async removeArtwork(): Promise<void> {
    for (const name of new Set(this.people().map((p) => normaliseName(p)))) {
      await deleteOwnArt(this.runId, 'picture', name);
      await deleteOwnArt(this.runId, 'model', name);
    }
    await this.loadOwnArtwork(true);
    if (this.phase() === 'ready') this.draw(this.at());
    this.notice.set(this.t('studio.storyMovie.the_imported_character_pictures_and_models'));
  }

  /** Loads the artwork you imported for this movie's characters (once each, or afresh after an import). */
  private async loadOwnArtwork(afresh = false): Promise<void> {
    if (afresh) {
      for (const url of this.ownModels.values()) URL.revokeObjectURL(url);
      this.ownModels.clear();
      this.ownArt.clear();
    }
    const W = this.wide() ? 1280 : 720;
    const H = this.wide() ? 720 : 1280;
    for (const name of new Set(this.people().map((p) => normaliseName(p)))) {
      if (!name) continue;
      if (!this.ownArt.has(name)) {
        const picture = await loadOwnArt(this.runId, 'picture', name);
        const bitmap = picture ? await blobToBitmap(picture, true).catch(() => null) : null;
        if (bitmap) {
          // The same cut into moving parts a Vault character gets; one picture serves the open and the shut mouth.
          const art = await loadCharacterArt(
            { closedMouthUrl: 'own', openMouthUrl: null, puppetViews: [], outfit: null, plainBody: false, bareClosedMouthUrl: null, bareOpenMouthUrl: null, design: null },
            async (url) => (url === 'own' ? bitmap : null), this.engine, W, H, 100 + this.ownArt.size,
          ).catch(() => null);
          if (art) this.ownArt.set(name, art);
        }
      }
      if (!this.ownModels.has(name)) {
        const model = await loadOwnArt(this.runId, 'model', name);
        if (model) this.ownModels.set(name, URL.createObjectURL(model));
      }
    }
    this.ownArtCount.set({ pictures: this.ownArt.size, models: this.ownModels.size });
  }

  private async loadUploads(): Promise<void> {
    for (const s of this.scenes()) {
      const blob = await loadBackdrop(this.runId, s.number);
      const bitmap = blob ? await blobToBitmap(blob, false).catch(() => null) : null;
      if (bitmap) this.uploads.set(s.number, bitmap);
    }
    this.picturesVersion.update((v) => v + 1);
  }

  setSceneCamera(scene: number, camera: SceneCamera): void {
    // 'auto' is kept when the script asked for another camera, so your choice wins over it.
    this.updateEdit(scene, (e) => ({ ...e, camera: camera === 'auto' && !this.scriptCameras()[scene] ? null : camera }));
  }

  /** The camera a scene uses: yours, else the script's, else directed. */
  cameraOf(scene: number, edits = this.edits()): SceneCamera {
    return edits[scene]?.camera ?? this.scriptCameras()[scene] ?? 'auto';
  }

  /** Puts a sound effect at the end of a line ('' for none). */
  setLineFx(scene: number, index: number, fx: string): void {
    const pick = COMEDY_FX.some((f) => f.id === fx) ? (fx as ComedyFx) : null;
    this.updateEdit(scene, (e) => ({ ...e, lineFx: { ...(e.lineFx ?? {}), [index]: pick } }));
  }

  /** The word that pops up (the meme caption) with the effect you picked for a line; '' for the effect's own. */
  setLineWord(scene: number, index: number, word: string): void {
    const w = word.replace(/[[\]]/g, '').trim().slice(0, 40);
    this.updateEdit(scene, (e) => {
      const rest = omitKeys(e.lineWords ?? {}, index);
      return { ...e, lineWords: w ? { ...rest, [index]: w } : Object.keys(rest).length ? rest : null };
    });
  }

  /** How a line is said and the action with it ('' to go back to the script's). */
  setLineAct(scene: number, index: number, change: { emotion?: string; gesture?: string; target?: string }): void {
    this.updateEdit(scene, (e) => {
      const was = e.lineActs?.[index] ?? {};
      const next = {
        emotion: 'emotion' in change ? change.emotion || null : was.emotion ?? null,
        gesture: 'gesture' in change ? ((GESTURES as readonly string[]).includes(change.gesture ?? '') ? (change.gesture as Gesture) : null) : was.gesture ?? null,
        target: 'target' in change ? change.target || null : was.target ?? null,
      };
      const rest = omitKeys(e.lineActs ?? {}, index);
      const keep = next.emotion || next.gesture || next.target;
      return { ...e, lineActs: keep ? { ...rest, [index]: next } : Object.keys(rest).length ? rest : null };
    });
  }

  /** The background music of a scene: yours, else the script's, else (the comedy demo) bouncy comedy. */
  musicOf(scene: number, edits = this.edits()): MusicKind | 'none' {
    return edits[scene]?.music ?? this.scriptMusic()[scene] ?? this.scriptMusicDefault() ?? (this.demo ? 'comedy' : 'none');
  }

  setSceneMusic(scene: number, music: string): void {
    const kind = music === 'none' || MUSIC_KINDS.some((m) => m.id === music) ? (music as MusicKind | 'none') : null;
    this.updateEdit(scene, (e) => ({ ...e, music: kind }));
  }

  /** Plays a few seconds of a kind of music, to hear it. */
  async previewMusic(kind: MusicKind | 'none'): Promise<void> {
    if (kind === 'none') return;
    this.audio ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    const buffer = await this.musicFor(kind);
    await this.audio.resume();
    const src = this.audio.createBufferSource();
    src.buffer = buffer;
    const g = this.audio.createGain();
    g.gain.value = 0.6;
    src.connect(g).connect(this.audio.destination);
    src.onended = () => src.disconnect();
    src.start(this.audio.currentTime, 0, Math.min(6, buffer.duration));
  }

  private async musicFor(kind: MusicKind): Promise<AudioBuffer> {
    let buffer = this.musicLoops.get(kind);
    if (!buffer) {
      buffer = await renderMusic(kind, SAMPLE_RATE);
      this.musicLoops.set(kind, buffer);
    }
    return buffer;
  }

  /** One of the gunshot's takes, picked from when the shot goes off, so the same movie always sounds the same. */
  private gunshotTake(at: number): AudioBuffer | null {
    const n = this.gunshotTakes.length;
    return n ? this.gunshotTakes[Math.abs(Math.round(at * 7)) % n] : null;
  }

  /** The effects in a scene, as icons, in the order they go off. */
  sceneFxIcons(scene: MovieScene): string {
    return scene.fx.map((c) => fxInfo(c.fx).icon).join('');
  }

  /** Plays one comedy effect, to hear it. */
  async previewFx(fx: ComedyFx): Promise<void> {
    this.audio ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    let buffer = this.fxSound.get(fx);
    if (!buffer) {
      buffer = await this.decodeComedyFxBuffer(fx);
      this.fxSound.set(fx, buffer);
    }
    await this.audio.resume();
    const src = this.audio.createBufferSource();
    src.buffer = buffer;
    src.connect(this.audio.destination);
    src.onended = () => src.disconnect();
    src.start();
  }

  hasPicture(scene: number): boolean {
    return this.pictures.has(scene);
  }

  // ---- 3. voices

  /** The voice preset a speaker always speaks in: their Vault character's, else the one set for this story. */
  voiceOf(name: string): string | null {
    const id = this.castOf(this.cast(), name);
    const key = Object.keys(this.localVoices()).find((n) => normaliseName(n) === normaliseName(name));
    const local = key ? this.localVoices()[key] : null;
    // A built-in cartoon speaks in the script's voice until you pick another.
    if (id.startsWith(TOON)) return local ?? this.toons().find((c) => c.id === id)?.voicePreset ?? null;
    const fromVault = id ? this.characters().find((c) => c.id === id)?.voicePreset : null;
    if (fromVault && VOICE_PRESETS.some((p) => p.id === fromVault)) return fromVault;
    return local;
  }

  /** Whether the voice is kept on the Vault character (the same in every story) or only in this story. */
  voiceKeptInVault(name: string): boolean {
    const id = this.castOf(this.cast(), name);
    return !!id && !id.startsWith(TOON);
  }

  voiceLabel(id: string | null): string {
    const p = VOICE_PRESETS.find((x) => x.id === id);
    return p ? `${p.icon} ${p.label}` : 'Not set';
  }

  /** Gives a speaker their voice: on their Vault character, so it's the same in every story; else for this story. */
  async setVoice(name: string, preset: string): Promise<void> {
    if (!VOICE_PRESETS.some((p) => p.id === preset)) return;
    if (this.testName() === name) this.tester.setVoice(voiceFromPreset(preset));
    const id = this.castOf(this.cast(), name);
    const c = id ? this.characters().find((x) => x.id === id) : null;
    if (!c) {
      this.localVoices.update((v) => ({ ...v, [name]: preset }));
      return;
    }
    this.savingVoice.set(name);
    try {
      const saved = await firstValueFrom(this.vault.updateCharacter(c.id, {
        name: c.name, description: c.description, aliases: c.aliases, voicePreset: preset,
      }));
      this.characters.update((list) => list.map((x) => (x.id === saved.id ? { ...x, voicePreset: saved.voicePreset ?? preset } : x)));
      this.notice.set(this.t('studio.storyMovie.now_always_speaks_in_the_voice', [c.name, this.voiceLabel(preset)]));
    } catch {
      this.notice.set(this.t('studio.storyMovie.could_not_save_s_voice', [c.name]));
    } finally {
      this.savingVoice.set(null);
    }
  }

  /** Try a voice: record a short line in your own voice and hear it back as the character. */
  async testRecord(name: string): Promise<void> {
    this.stopPreview();
    this.testName.set(name);
    this.tester.setVoice(voiceFromPreset(this.voiceOf(name) ?? 'narrator'));
    try {
      await this.tester.record();
    } catch {
      this.notice.set(this.t('studio.storyMovie.allow_the_microphone_to_try_a'));
      this.testState.set('idle');
    }
  }

  testStop(): void {
    if (this.testState() === 'recording') this.tester.stopRecording();
    else this.tester.stopPlaying();
  }

  testPlay(name: string): void {
    this.testName.set(name);
    this.tester.setVoice(voiceFromPreset(this.voiceOf(name) ?? 'narrator'));
    void this.tester.play();
  }

  // ---- Gemini voices: lines spoken by an AI voice that stays the same for each character

  /** The Gemini voice a speaker talks in: the one you picked, else one to suit their voice. */
  aiVoiceOf(name: string): string {
    const key = Object.keys(this.aiVoices()).find((n) => normaliseName(n) === normaliseName(name));
    return (key && this.aiVoices()[key]) || geminiVoiceFor(this.voiceOf(name));
  }

  setAiVoice(name: string, voice: string): void {
    if (!GEMINI_VOICES.some((v) => v.id === voice)) return;
    this.aiVoices.update((v) => ({ ...v, [name]: voice }));
  }

  /** How many lines speak in a Gemini voice, and how many more would be made (new or changed). */
  readonly aiCounts = computed(() => {
    const takes = this.takes();
    const ai = this.aiLines();
    let made = 0;
    let todo = 0;
    for (const line of this.allLines()) {
      if (takes[line.id] && !ai[line.id]) continue;
      if (takes[line.id] && ai[line.id] === this.aiPrint(line)) made++;
      else todo++;
    }
    return { made, todo };
  });

  /** Every line of the movie, with who says it and how. */
  private allLines(): { id: string; speaker: string; text: string; emotion: string }[] {
    const out: { id: string; speaker: string; text: string; emotion: string }[] = [];
    for (const scene of this.movie()) {
      const input = this.scenes().find((s) => s.number === scene.number);
      const said = input ? sceneLines(input) : [];
      scene.timeline.lines.forEach((l, i) => {
        if (l.line.text.trim()) out.push({ id: l.line.id, speaker: said[i]?.speaker ?? NARRATOR, text: l.line.text.trim(), emotion: l.line.emotion ?? 'neutral' });
      });
    }
    return out;
  }

  private lineInfo(lineId: string): { id: string; speaker: string; text: string; emotion: string } | null {
    return this.allLines().find((l) => l.id === lineId) ?? null;
  }

  /** What a Gemini line was made from; a change to any of it means the line is made again. */
  private aiPrint(line: { speaker: string; text: string; emotion: string }): string {
    return `${this.aiVoiceOf(line.speaker)}|${line.emotion}|${line.text}`;
  }

  private forgetAiTake(lineId: string): void {
    if (!this.aiLines()[lineId]) return;
    this.aiLines.update((a) => omitKeys(a, lineId));
  }

  /** Asks Gemini for a line, trying each wording until one speaks (only "no audio" moves on). */
  private async speakGemini(text: string, voice: string, emotion: string | null | undefined): Promise<Blob> {
    const tries = geminiPrompts(text, emotion);
    for (let i = 0; ; i++) {
      try {
        return await firstValueFrom(this.api.speakLine({ text: tries[i], voiceId: voice, engine: 'gemini-tts' }).pipe(timeout(90_000)));
      } catch (e) {
        const status = (e as { status?: number })?.status;
        if (i === tries.length - 1 || status !== 502) throw e;
      }
    }
  }

  private geminiError(e: unknown): string {
    const status = (e as { status?: number })?.status;
    if (status === 0) return 'Gemini voices need the AnimStudio server running. Start the API and try again.';
    if (status === 401 || status === 403) return 'Sign in to use Gemini voices.';
    if (status === 429) return 'Gemini is busy (too many requests). Wait a minute and try again.';
    return 'Gemini could not speak that line. Check the Gemini key in the server settings and try again.';
  }

  /** Says a short hello in a speaker's Gemini voice, to hear it before using it. */
  async hearAiVoice(name: string): Promise<void> {
    if (!this.audio) return;
    this.stopPreview();
    this.savingVoice.set(name);
    try {
      const narrator = normaliseName(name) === NARRATOR;
      const hello = narrator ? 'एक बार की बात है… और फिर जो हुआ, वो सुनकर आप हँसते रह जाओगे!' : `अरे भाई! मैं हूँ ${name}… और ये मेरी आवाज़ है!`;
      const blob = await this.speakGemini(hello, this.aiVoiceOf(name), 'happy');
      const buffer = await this.audio.decodeAudioData(await blob.arrayBuffer());
      const src = this.audio.createBufferSource();
      src.buffer = buffer;
      src.connect(this.audio.destination);
      const chain = new VoiceChain(this.audio);
      src.onended = () => this.stopPreview();
      await this.audio.resume();
      src.start();
      this.preview = { src, chain };
    } catch (e) {
      this.notice.set(this.geminiError(e));
    } finally {
      this.savingVoice.set(null);
    }
  }

  /**
   * Speaks lines in each character's Gemini voice: every line you did not record yourself that is
   * new or changed (or just `only`). The movie then times each line to its voice.
   */
  async speakWithGemini(only?: string): Promise<void> {
    if (this.aiProgress() || !this.audio) return;
    const takes = this.takes();
    const ai = this.aiLines();
    // A line with no words (a music beat written as ♪) has nothing to say.
    const todo = this.allLines()
      .filter((l) => /\p{L}/u.test(l.text))
      .filter((l) => (only ? l.id === only : !(takes[l.id] && (!ai[l.id] || ai[l.id] === this.aiPrint(l)))));
    if (!todo.length) {
      this.notice.set(this.t('studio.storyMovie.every_line_already_speaks_in_its'));
      return;
    }
    this.notice.set(null);
    this.aiProgress.set({ done: 0, total: todo.length });
    let failed = 0;
    try {
      for (const line of todo) {
        try {
          const blob = await this.speakGemini(line.text, this.aiVoiceOf(line.speaker), line.emotion);
          if (await this.decodeTake(line.id, blob)) {
            await saveTake(this.runId, line.id, blob);
            this.aiLines.update((a) => ({ ...a, [line.id]: this.aiPrint(line) }));
          } else failed++;
        } catch (e) {
          const status = (e as { status?: number })?.status;
          // No server, not signed in, or no quota: the rest would fail the same way.
          if (status === 0 || status === 401 || status === 403 || status === 429) {
            this.notice.set(this.geminiError(e));
            return;
          }
          failed++;
        }
        this.aiProgress.update((p) => (p ? { ...p, done: p.done + 1 } : p));
      }
      this.notice.set(failed
        ? this.t('studio.storyMovie.of_lines_now_speak_in_gemini', [todo.length - failed, todo.length, failed])
        : this.t('studio.storyMovie.line_now_speak_in_gemini_voices', [todo.length, todo.length === 1 ? '' : 's']));
    } finally {
      this.aiProgress.set(null);
    }
  }

  /** Takes the Gemini voice off every line (the lines you recorded yourself stay). */
  async clearGemini(): Promise<void> {
    for (const id of Object.keys(this.aiLines())) await this.removeTake(id);
  }

  isAiLine(lineId: string): boolean {
    return !!this.aiLines()[lineId];
  }

  // ---- 5. edit: placing, timing, recording

  placeOf(scene: number, name: string): ScenePlace {
    return this.sceneEdit(scene).places?.[normaliseName(name)] ?? {};
  }

  /** Where a character stands in the scene now, 0-100 across (their even-spread spot until moved). */
  placePercent(scene: MovieScene, name: string): number {
    const x = placeX(this.placeOf(scene.number, name));
    const i = scene.stage.indexOf(name);
    return Math.round((x ?? (i + 1) / (scene.stage.length + 1)) * 100);
  }

  sizePercent(scene: number, name: string): number {
    return Math.round(placeSize(this.placeOf(scene, name)) * 100);
  }

  heightPercent(scene: MovieScene, name: string): number {
    const slot = this.slotOf(scene, name);
    return Math.round((slot?.floorY ?? this.canvas().nativeElement.height * 0.9) / this.canvas().nativeElement.height * 100);
  }

  depthPercent(scene: number, name: string): number {
    return Math.round(placeDepth(this.placeOf(scene, name)) * 100);
  }

  setYaw(scene: number, name: string, degrees: number): void {
    this.setPlace(scene, name, { yaw: placeYaw({ yaw: degrees }), face: null });
  }

  resetPosition(scene: number, name: string): void {
    this.setPlace(scene, name, { x: null, y: null, depth: null, size: null });
  }

  setPlace(scene: number, name: string, change: ScenePlace): void {
    const key = normaliseName(name);
    this.updateEdit(scene, (e) => ({ ...e, places: { ...(e.places ?? {}), [key]: { ...(e.places?.[key] ?? {}), ...change } } }));
  }

  setSceneSeconds(scene: number, value: number | string | null): void {
    const n = Number(value);
    this.updateEdit(scene, (e) => ({ ...e, seconds: Number.isFinite(n) && n > 0 ? Math.min(MAX_SCENE_SECONDS, Math.round(n * 10) / 10) : null }));
  }

  /** Moves a line's start or end, to the tenth of a second; the other end keeps where it was. */
  setLineTime(scene: number, index: number, which: 'start' | 'end', value: number | string): void {
    const n = Number(value);
    const line = this.movie().find((m) => m.number === scene)?.timeline.lines[index];
    if (!line || !Number.isFinite(n)) return;
    const t = Math.max(0, Math.round(n * 10) / 10);
    const next = which === 'start' ? { start: t, end: Math.max(line.end, t + MIN_LINE_SECONDS) } : { start: line.start, end: t };
    this.updateEdit(scene, (e) => ({ ...e, times: { ...(e.times ?? {}), [index]: next } }));
  }

  setFace(scene: number, name: string, face: Facing | null): void {
    this.setPlace(scene, name, { face, yaw: null });
  }

  /** The face a character pulls all through a scene ('' for the automatic one). */
  setMood(scene: number, name: string, mood: string): void {
    this.setPlace(scene, name, { mood: (this.moods as readonly string[]).includes(mood) ? (mood as ToonMood) : null });
  }

  /** Holds both arms in a ready-made pose ('' to let them gesture by themselves again). */
  setArmPose(scene: number, name: string, id: string): void {
    const pose = ARM_POSES.find((p) => p.id === id);
    this.setPlace(scene, name, { arms: pose ? { left: pose.left, right: pose.right } : null });
  }

  /** When the turn, face and hands you set hold, seconds into the scene (blank: from its start / to its end). */
  setHold(scene: number, name: string, which: 'from' | 'to', value: number | string | null): void {
    const n = value === '' || value === null ? NaN : Number(value);
    const t = Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
    this.setPlace(scene, name, { [which]: t });
  }

  /** Holds the pose for `seconds` from where the playhead is now (or the whole scene with null). */
  holdFromNow(scene: number, name: string, seconds: number | null): void {
    if (seconds === null) {
      this.setPlace(scene, name, { from: null, to: null });
      return;
    }
    const now = sceneAt(this.movie(), this.at());
    const from = now && now.scene.number === scene ? Math.round(now.local * 10) / 10 : 0;
    this.setPlace(scene, name, { from, to: Math.round((from + seconds) * 10) / 10 });
  }

  /** Holds the pose just while one of the scene's lines is said. */
  holdForLine(scene: number, name: string, index: number): void {
    const line = this.movie().find((m) => m.number === scene)?.timeline.lines[index];
    if (line) this.setPlace(scene, name, { from: Math.round(line.start * 10) / 10, to: Math.round(line.end * 10) / 10 });
  }

  /** Whether a character is a built-in cartoon (whose face and hands can be set). */
  nameIsToon(name: string): boolean {
    return this.castOf(this.cast(), name).startsWith(TOON);
  }

  selectCharacter(scene: number, name: string): void {
    this.selected.set({ scene, name });
    this.focusScene.set(scene);
  }

  closePanel(): void {
    this.selected.set(null);
    this.handMode.set(false);
  }

  /** The picked character: where they are, how they look, and their lines in that scene. */
  readonly picked = computed(() => {
    const sel = this.selected();
    const scene = sel ? this.movie().find((m) => m.number === sel.scene) : null;
    const input = scene ? this.scenes().find((s) => s.number === scene.number) : null;
    if (!sel || !scene || !input) return null;
    const edit = this.edits()[scene.number] ?? {};
    const said = sceneLines(input);
    const key = normaliseName(sel.name);
    const lines = scene.timeline.lines
      .map((l, index) => ({ l, index }))
      .filter(({ index }) => normaliseName(said[index]?.speaker ?? '') === key)
      .map(({ l, index }) => ({
        index, text: l.line.text,
        emotion: edit.lineActs?.[index]?.emotion ?? '',
        gesture: edit.lineActs?.[index]?.gesture ?? '',
        scriptEmotion: said[index]?.emotion ?? 'neutral',
        scriptGesture: said[index]?.gesture ?? '',
        target: edit.lineActs?.[index]?.target ?? '',
        scriptTarget: said[index]?.target ?? '',
        fx: edit.lineFx?.[index] ?? '',
        word: edit.lineWords?.[index] ?? '',
      }));
    const place = edit.places?.[key] ?? {};
    return {
      scene, name: sel.name, onStage: scene.stage.some((s) => normaliseName(s) === key), toon: this.nameIsToon(sel.name),
      face: place.face ?? null, yaw: placeYaw(place), mood: place.mood ?? '', posed: !!place.arms, lines,
      from: place.from ?? null, to: place.to ?? null, length: scene.duration,
    };
  });

  /** Takes a character off the stage in a scene; their lines are still heard. */
  removeFromScene(scene: number, name: string): void {
    const key = normaliseName(name);
    this.updateEdit(scene, (e) => ({
      ...e,
      removed: [...(e.removed ?? []).filter((k) => k !== key), key],
      added: (e.added ?? []).filter((n) => normaliseName(n) !== key),
    }));
  }

  /** Puts a character on the stage in a scene, to listen and react (and speak, if they have lines there). */
  addToScene(scene: number, name: string): void {
    if (!name) return;
    const key = normaliseName(name);
    this.updateEdit(scene, (e) => ({
      ...e,
      removed: (e.removed ?? []).filter((k) => k !== key),
      added: [...(e.added ?? []).filter((n) => normaliseName(n) !== key), name],
    }));
  }

  /** Characters with a picture who are not on the stage in a scene now. */
  addable(scene: MovieScene): string[] {
    if (scene.stage.length >= 4) return [];
    const drawable = new Set(this.drawable().map((c) => c.id));
    return this.people().filter((p) => !scene.stage.some((s) => normaliseName(s) === normaliseName(p)) && drawable.has(this.castOf(this.cast(), p)));
  }

  undoChange(scene: number, key: string): void {
    this.updateEdit(scene, (e) => undoEdit(e, key));
  }

  undoAll(): void {
    this.edits.set({});
  }

  resetScene(scene: number): void {
    this.edits.update((all) => omitKeys(all, scene));
  }

  /** Plays the movie from a line, to hear it in place. */
  playFrom(scene: MovieScene, start: number): void {
    this.seek(scene.start + start);
    void this.play();
  }

  /** Records a line in your own voice; the speaker's voice is put on it as it plays. */
  async recordTake(lineId: string): Promise<void> {
    if (this.recordingLine() || this.phase() !== 'ready') return;
    this.stopPreview();
    this.tester.stopPlaying();
    try {
      this.takeMic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      this.notice.set(this.t('studio.storyMovie.allow_the_microphone_to_record_your'));
      return;
    }
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(this.takeMic);
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      this.takeMic?.getTracks().forEach((t) => t.stop());
      this.takeMic = null;
      this.recordingLine.set(null);
      if (chunks.length) void this.keepTake(lineId, new Blob(chunks, { type: recorder.mimeType }));
    };
    this.takeRecorder = recorder;
    recorder.start();
    this.recordingLine.set(lineId);
    this.takeTimer = setTimeout(() => this.stopTake(), TAKE_MAX_SECONDS * 1000);
  }

  stopTake(): void {
    if (this.takeTimer) clearTimeout(this.takeTimer);
    this.takeTimer = null;
    if (this.takeRecorder?.state === 'recording') this.takeRecorder.stop();
    else this.takeMic?.getTracks().forEach((t) => t.stop());
    this.takeRecorder = null;
  }

  /** Keeps a recording; the movie makes room for it (the line runs as long as the take). */
  private async keepTake(lineId: string, blob: Blob): Promise<void> {
    const take = await this.decodeTake(lineId, blob);
    if (!take) {
      this.notice.set(this.t('studio.storyMovie.that_recording_could_not_be_read'));
      return;
    }
    await saveTake(this.runId, lineId, blob);
    this.forgetAiTake(lineId);
    this.hearTake(lineId);
  }

  async removeTake(lineId: string): Promise<void> {
    this.stopPreview();
    this.forgetAiTake(lineId);
    this.takeSound.delete(lineId);
    this.takes.update((t) => omitKeys(t, lineId));
    await deleteTake(this.runId, lineId);
  }

  /** Plays one recorded line once, in its speaker's voice. */
  hearTake(lineId: string): void {
    const take = this.takeSound.get(lineId);
    const speaker = this.lineInfo(lineId)?.speaker ?? NARRATOR;
    if (!take || !this.audio) return;
    this.stopPreview();
    const chain = new VoiceChain(this.audio);
    chain.output.connect(this.audio.destination);
    // A Gemini line is heard as made; your recording goes through the character's voice.
    if (!this.aiLines()[lineId]) void chain.init().then(() => chain.apply(voiceFromPreset(this.voiceOf(speaker) ?? 'narrator')));
    const src = this.audio.createBufferSource();
    src.buffer = take.buffer;
    src.connect(chain.input);
    src.onended = () => this.stopPreview();
    void this.audio.resume().then(() => src.start());
    this.preview = { src, chain };
  }

  private stopPreview(): void {
    if (!this.preview) return;
    try { this.preview.src.stop(); } catch { /* not started or ended */ }
    this.preview.src.disconnect();
    this.preview.chain.close();
    this.preview = null;
  }

  /** Whether any line of a scene was recorded by you (its narration then stays quiet). */
  private sceneHasTakes(scene: number): boolean {
    return Object.keys(this.takes()).some((id) => id.startsWith(`s${scene}-`));
  }

  // ---- dragging characters on the stage (any step, even while it plays)

  /** Picks up the character under the pointer; a playing movie pauses there so you can place them. */
  stageDown(e: PointerEvent): void {
    if (this.phase() !== 'ready' && this.phase() !== 'playing') return;
    const hit = this.stageHit(e);
    if (!hit) return;
    if (this.phase() === 'playing') {
      this.stop();
      this.notice.set(this.t('studio.storyMovie.paused_at_press_play_to_go', [hit.name]));
    }
    const sel = this.selected();
    // With "Move hands" on, a press on the picked cartoon moves the hand on that side of them.
    const handing = this.handMode() && !!sel && sel.scene === hit.scene.number && normaliseName(sel.name) === normaliseName(hit.name) && this.nameIsToon(hit.name);
    const p = this.stagePoint(e);
    const canvas = this.canvas().nativeElement;
    const slot = this.slotOf(hit.scene, hit.name)!;
    this.press = {
      x: p.x, y: p.y, origin: { x: slot.x / canvas.width, y: slot.floorY / canvas.height },
      hit, moved: false, arm: handing ? (p.x * canvas.width < slot.x ? -1 : 1) : null,
    };
    this.dragging.set(hit.name);
    this.focusScene.set(hit.scene.number);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }

  stageMove(e: PointerEvent): void {
    const name = this.dragging();
    const press = this.press;
    if (!name || !press?.hit) return;
    const p = this.stagePoint(e);
    const canvas = this.canvas().nativeElement;
    // Under a few pixels is still a click.
    if (!press.moved && Math.hypot((p.x - press.x) * canvas.width, (p.y - press.y) * canvas.height) < 6) return;
    press.moved = true;
    const scene = press.hit.scene;
    if (press.arm !== null) {
      this.moveHand(scene, name, press.arm, p.x * canvas.width, p.y * canvas.height);
      return;
    }
    this.setPlace(scene.number, name, dragPlace(press.origin, p.x - press.x, p.y - press.y));
  }

  stageUp(): void {
    const press = this.press;
    this.press = null;
    this.dragging.set(null);
    // A click (no drag) picks the character and opens their panel.
    if (press?.hit && !press.moved) this.selectCharacter(press.hit.scene.number, press.hit.name);
  }

  /** Puts a cartoon's hand (on the picture's `side` of them) at a point of the canvas. */
  private moveHand(scene: MovieScene, name: string, side: number, x: number, y: number): void {
    const slot = this.slotOf(scene, name);
    const spec = this.toonSpecs.get(this.castOf(this.cast(), name));
    if (!slot || !spec) return;
    const place = this.placeOf(scene.number, name);
    const now = sceneAt(this.movie(), this.at());
    const held = poseHeldAt(place, now?.local ?? 0);
    const yaw = held ? placeYaw(place) : null;
    const local = toonPoint(slot, x, y, yaw);
    const arm = armTowards(spec, side, yaw !== null ? turnView(yaw).turn : facingTurn(place.face) ?? 0, local.x, local.y);
    const round = (v: number) => Math.round(v * 100) / 100;
    const hand = { up: round(arm.up), bend: round(arm.bend) };
    const rest = { up: 0.1, bend: -0.12 };
    this.setPlace(scene.number, name, {
      arms: {
        left: side < 0 ? hand : place.arms?.left ?? rest,
        right: side > 0 ? hand : place.arms?.right ?? rest,
      },
    });
  }

  /** Where a character stands on the canvas now. */
  private slotOf(scene: MovieScene, name: string) {
    const canvas = this.canvas().nativeElement;
    const i = scene.stage.findIndex((s) => normaliseName(s) === normaliseName(name));
    return i < 0 ? null : stageSlots(this.stageFor(scene), canvas.width, canvas.height).get(i + 1) ?? null;
  }

  /** Pointer position on the stage, 0-1 across and down. */
  private stagePoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / Math.max(1, rect.width), y: (e.clientY - rect.top) / Math.max(1, rect.height) };
  }

  private stageHit(e: PointerEvent): { scene: MovieScene; name: string } | null {
    const now = sceneAt(this.movie(), this.at());
    const canvas = this.canvas().nativeElement;
    if (!now) return null;
    const stage = this.stageFor(now.scene, now.local);
    const slots = stageSlots(stage, canvas.width, canvas.height);
    const p = this.stagePoint(e);
    const screen = new DOMPoint(p.x * canvas.width, p.y * canvas.height);
    const point = this.stageTransform ? screen.matrixTransform(this.stageTransform.inverse()) : screen;
    const id = hitStage(stage, slots, point.x, point.y, stuntAt(now.scene.staged ?? now.scene.timeline, slots, now.local, canvas.width));
    return id === null ? null : { scene: now.scene, name: now.scene.stage[id - 1] };
  }

  /** The characters on stage in a scene, where you placed them and at the size you set; at `local` seconds into it, how you posed them if that pose holds then. */
  private stageFor(scene: MovieScene, local?: number): StageCharacter[] {
    const stage: StageCharacter[] = [];
    const flat = !this.depthLook();
    scene.stage.forEach((name, i) => {
      // Your imported picture plays them in the 2D movie; in 3D the built-in body (or your model) does.
      const art = (flat ? this.ownArt.get(normaliseName(name)) : undefined) ?? this.art.get(this.castOf(this.cast(), name));
      const place = this.placeOf(scene.number, name);
      const held = local === undefined || poseHeldAt(place, local);
      if (art) {
        stage.push({
          id: i + 1, art, size: placeSize(place), x: placeX(place), face: held ? facingTurn(place.face) : null,
          y: placeY(place), depth: placeDepth(place), yaw: held ? placeYaw(place) : null,
          hold: held && (place.mood || place.arms) ? { mood: place.mood ?? null, left: place.arms?.left ?? null, right: place.arms?.right ?? null } : null,
        });
      }
    });
    return stage;
  }

  // ---- drawing

  private draw(t: number): void {
    const ctx = this.canvas().nativeElement.getContext('2d');
    const now = sceneAt(this.movie(), t);
    if (!ctx || !now) return;
    const { scene, local, index } = now;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const stage = this.stageFor(scene, local);
    const backdrop = this.backdropFor(scene, stage.length > 0);
    const chosen = this.cameraOf(scene.number);
    // While paused the camera holds still, so what you drag (a character, a hand) is where it goes.
    const placing = this.phase() === 'ready';
    const camera: SceneCamera = placing || chosen === 'still' ? 'still'
      : chosen === 'push' || chosen === 'turn' || chosen === 'chase' || chosen === 'low' || chosen === 'crane' || chosen === 'whip' || chosen === 'top' ? chosen
      : this.cameraMoves() ? 'auto' : 'still';
    const popping = this.popups() ? activeFx(scene.fx, local) : [];
    const shake = fxShake(popping, W);
    const reaction = reactionTo(activeFx(scene.fx, local).map((a) => a.cue.fx));
    const meme = placing ? null : this.memeZoom(scene, stage, popping, W, H);
    const looks = activeLooks([
      ...(scene.looks ?? []),
      ...(this.scriptLooks()[scene.number] ?? []).map((l) => sceneLookCue(l, scene.duration)),
    ], local);
    const rumble = lookShake(looks, W);
    const dx = shake.dx + rumble.dx;
    const dy = shake.dy + rumble.dy;
    const punch = placing || meme ? null : this.lookZoomCamera(scene, stage, local, lookZoom(looks), W, H);
    ctx.save();
    if (dx || dy) {
      // Knocked off centre, enlarged just enough that no edge shows.
      const grow = 1.01 + 2 * Math.max(Math.abs(dx) / W, Math.abs(dy) / H);
      ctx.translate(W / 2 + dx, H / 2 + dy);
      ctx.scale(Math.max(1.03, grow), Math.max(1.03, grow));
      ctx.translate(-W / 2, -H / 2);
    }
    const three = this.depthLook() && !this.stage3dFailed() ? this.ensure3d(W, H) : null;
    // What people do is drawn from the beats (a long drink is sip, next bottle, throw …); who speaks and when stays on the lines.
    const acted = scene.staged ?? scene.timeline;
    const activeStunts = stuntAt(acted, stageSlots(stage, W, H), local, W);
    let motionIntensity = 0;
    let motionDir = 1;
    if (!placing) {
      for (const st of activeStunts.values()) {
        if (st.vehicle && st.vehicle !== 'helicopter' && (st.amount > 0.02 || camera === 'chase' || camera === 'low')) {
          motionIntensity = Math.max(motionIntensity, st.vehicle === 'bicycle' ? 0.45 : 0.85);
          motionDir = st.direction >= 0 ? 1 : -1;
        } else if (st.gesture === 'run' && st.amount > 0.05) {
          motionIntensity = Math.max(motionIntensity, 0.55);
          motionDir = st.direction >= 0 ? 1 : -1;
        }
      }
      if (camera === 'chase') motionIntensity = Math.max(motionIntensity, 0.72);
      else if (camera === 'whip') motionIntensity = Math.max(motionIntensity, 0.32);
    }
    if (three && this.stage3dCanvas) {
      // The real 3D style: the scene as a lit 3D set with modelled people and vehicles.
      const slots = stageSlots(stage, W, H);
      const story = this.scenes().find((x) => x.number === scene.number);
      three.render(movie3dFrame({
        // Who speaks, the mouth and whom they look at follow the lines; the body acts the beats.
        shot: `${scene.number}`, timeline: scene.timeline, staged: scene.staged, local, stage, slots,
        stunts: activeStunts, W,
        place: placeKind(story?.background ?? scene.headline),
        night: isNight(`${story?.headline ?? scene.headline} ${story?.mood ?? ''}`),
        mouth: this.mouthAt(scene, local) ? 0.85 : 0.1,
        camera: { mode: camera, progress: local / Math.max(1, scene.duration), zoom: meme?.zoom ?? punch?.zoom ?? 1 },
        // A character with an imported model gets a key of its own, so the stage builds them afresh with it.
        keyOf: (id) => `${this.castOf(this.cast(), scene.stage[id - 1] ?? '') || id}${this.ownModels.has(normaliseName(scene.stage[id - 1] ?? '')) ? '+model' : ''}`,
        modelOf: (id) => this.ownModels.get(normaliseName(scene.stage[id - 1] ?? '')),
      }));
      ctx.drawImage(this.stage3dCanvas, 0, 0, W, H);
      this.stageTransform = null;
    } else this.stageTransform = drawCartoonFrame({
      ctx, t: local, timeline: scene.timeline, staged: scene.staged, stage, mouthOpen: this.mouthAt(scene, local),
      mouthShape: this.mouthShapeAt(scene, local),
      background: backdrop ? 'vault' : 'studio', backdrop, banner: null,
      camera: camera === 'auto' || camera === 'chase' || camera === 'whip' || camera === 'low', depth: this.depthLook(), reaction,
      // A slow push over the picture when asked for, or when nobody is on stage, so a narrated scene still moves.
      cameraOverride: meme ?? punch ?? (camera === 'push' || camera === 'crane' || (camera === 'auto' && stage.length === 0) ? kenBurns(local, scene.duration, W, H, index) : null),
      // A 360° view: the place turns round behind the characters, who stay where they were placed.
      turn: camera === 'turn' ? turnAround(local, scene.duration) : null,
    });
    if (motionIntensity > 0.05) this.drawMotionBlur(ctx, W, H, local, motionIntensity, motionDir);
    ctx.restore();
    // The 3D stage cuts to its own close-ups, so the revolver check is a small window in the corner there (the whole picture in 2D).
    if (looks.length) drawLooks(ctx, looks, W, H, lookFrame(W, H, this.letterbox(), this.captions()), three && this.stage3dCanvas ? 'inset' : 'full');
    if (popping.length) drawFx(ctx, popping, W, H);
    if (this.letterbox()) drawLetterbox(ctx, W, H);
    if (this.captions() && !cardShowing(looks)) this.drawCaption(ctx, scene, local, W, H);
    const dip = cutDip(this.movie(), t);
    if (dip > 0) {
      ctx.fillStyle = `rgba(0,0,0,${dip.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** Draws crisp horizontal speed streaks & subtle edge motion blur during fast vehicle drives, chases & sprints. */
  private drawMotionBlur(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, intensity: number, dir: number): void {
    ctx.save();
    const count = Math.round(14 + intensity * 20);
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 97.31;
      const lane = (Math.sin(seed) * 0.5 + 0.5);
      // Keep center clear for faces/dialogue; concentrate streaks near top, bottom (road) and edges.
      const y = lane < 0.35 ? lane * H * 0.72 : lane > 0.65 ? H * (0.68 + (lane - 0.65) * 0.9) : lane * H;
      const speed = 1.6 + (i % 5) * 0.45;
      const rawX = ((Math.cos(seed * 1.7) * 0.5 + 0.5) - dir * t * speed) % 1;
      const x = (rawX < 0 ? rawX + 1 : rawX) * (W + 260) - 130;
      const len = (75 + (i % 4) * 55) * (0.6 + intensity * 0.65);
      const alpha = (0.08 + (i % 3) * 0.045) * intensity;
      const grad = ctx.createLinearGradient(x, y, x - dir * len, y);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = y > H * 0.72 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dir * len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * The 3D stage at the canvas's size, or null while it loads (the frame is drawn in 2D meanwhile,
   * then again in 3D as soon as it is ready). Without WebGL the 3D style stays the 2.5D drawing.
   */
  private ensure3d(W: number, H: number): Movie3DStage | null {
    if (this.stage3d && this.stage3dCanvas) {
      if (this.stage3dCanvas.width !== W || this.stage3dCanvas.height !== H) {
        this.stage3dCanvas.width = W;
        this.stage3dCanvas.height = H;
        this.stage3d.resize(W, H);
      }
      return this.stage3d;
    }
    if (!this.stage3dLoading) {
      this.stage3dLoading = true;
      import('./movie-3d-stage')
        .then(({ createMovie3DStage }) => {
          const canvas = document.createElement('canvas');
          canvas.width = W;
          canvas.height = H;
          this.stage3d = createMovie3DStage(canvas, W, H);
          this.stage3dCanvas = canvas;
          this.draw(this.at());
        })
        .catch((err: unknown) => {
          console.error('3D stage failed to start', err);
          this.stage3dFailed.set(true);
          this.notice.set(this.t('studio.storyMovie.3d_needs_webgl_which_this_browser'));
          this.draw(this.at());
        });
    }
    return null;
  }

  /** A trailer punch-in ([zoom_in] / [zoom_out]): the camera on the face of whoever is talking, else the frame's middle. */
  private lookZoomCamera(scene: MovieScene, stage: readonly StageCharacter[], local: number, zoom: number, W: number, H: number): Camera | null {
    if (zoom <= 1.001) return null;
    const said = scene.timeline.lines.filter((l) => l.start <= local && l.line.speaker > 0).at(-1);
    const slot = said && stage.length ? stageSlots(stage, W, H).get(said.line.speaker) : null;
    return slot
      ? { zoom, cx: slot.x, cy: slot.floorY - slot.h * 0.8, roll: 0, shot: 'punch-in' }
      : { zoom, cx: W / 2, cy: H * 0.45, roll: 0, shot: 'punch-in' };
  }

  /** A meme moment: the camera snaps in on the face of whoever said the line before it. */
  private memeZoom(scene: MovieScene, stage: readonly StageCharacter[], popping: readonly { cue: { fx: ComedyFx; at: number }; k: number }[], W: number, H: number): Camera | null {
    const m = popping.find((p) => p.cue.fx === 'meme');
    if (!m || !stage.length) return null;
    const said = scene.timeline.lines.filter((l) => l.start <= m.cue.at && l.line.speaker > 0).at(-1);
    const slot = said ? stageSlots(stage, W, H).get(said.line.speaker) : null;
    if (!slot) return null;
    // Snaps in fast, holds, and lets go at the end.
    const zoom = 1 + 0.9 * Math.min(1, m.k / 0.08) * Math.min(1, (1 - m.k) / 0.12);
    return { zoom, cx: slot.x, cy: slot.floorY - slot.h * 0.85, roll: 0, shot: 'punch-in' };
  }

  /**
   * Whether the speaker's mouth is open at that moment: from your recording of the line when the
   * scene has your takes, else from the narration, else a steady flap.
   */
  private mouthAt(scene: MovieScene, local: number): boolean {
    if (this.sceneHasTakes(scene.number)) {
      const line = scene.timeline.lines.find((l) => local >= l.start && local < l.end);
      const take = line ? this.takeSound.get(line.line.id) : undefined;
      return take ? take.mouth[Math.floor((local - line!.start) / HOP)] ?? false : false;
    }
    const sound = this.sceneSound.get(scene.number);
    return sound ? sound.mouth[Math.floor(local / HOP)] ?? false : Math.floor(local * 7) % 2 === 0;
  }

  /**
   * The speaker's mouth shape at that moment: the shape of the sound being said (from the line's
   * letters), spread over when the voice is heard in your take or the scene's narration, and at rest
   * in its pauses. With no sound yet, the letters alone over the line's time.
   */
  private mouthShapeAt(scene: MovieScene, local: number): MouthShape | null {
    const line = scene.timeline.lines.find((l) => local >= l.start && local < l.end);
    if (!line || line.line.speaker <= 0) return null;
    const voiced = this.voicedAt(scene, line, local);
    return speakingShape(mouthShapeAt(this.lineMouthCues(scene, line), local), voiced);
  }

  /** Whether the voice is heard at that moment of a line, or null when there is no sound to listen to. */
  private voicedAt(scene: MovieScene, line: TimedLine, local: number): boolean | null {
    if (this.sceneHasTakes(scene.number)) {
      const take = this.takeSound.get(line.line.id);
      return take ? this.voicedOf(take.mouth)[Math.floor((local - line.start) / HOP)] ?? false : false;
    }
    const sound = this.sceneSound.get(scene.number);
    return sound ? this.voicedOf(sound.mouth)[Math.floor(local / HOP)] ?? false : null;
  }

  private readonly voicedCache = new WeakMap<boolean[], boolean[]>();
  private voicedOf(mouth: boolean[]): boolean[] {
    let v = this.voicedCache.get(mouth);
    if (!v) this.voicedCache.set(mouth, (v = voicedFrames(mouth, HOP)));
    return v;
  }

  private readonly cueCache = new Map<string, MouthCue[]>();
  /** A line's mouth shapes on the scene's clock, over the time its voice is heard (Rhubarb Lip Sync's cue format). */
  lineMouthCues(scene: MovieScene, line: TimedLine): MouthCue[] {
    let from = line.start;
    let to = line.end;
    const take = this.sceneHasTakes(scene.number) ? this.takeSound.get(line.line.id) : undefined;
    const sound = this.sceneSound.get(scene.number);
    if (take) {
      const span = voicedSpan(this.voicedOf(take.mouth), HOP);
      if (span) { from = line.start + span.start; to = Math.min(line.end, line.start + span.end); }
    } else if (sound && !this.sceneHasTakes(scene.number)) {
      const a = Math.max(0, Math.floor(line.start / HOP));
      const span = voicedSpan(this.voicedOf(sound.mouth).slice(a, Math.ceil(line.end / HOP)), HOP);
      if (span) { from = a * HOP + span.start; to = Math.min(line.end, a * HOP + span.end); }
    } else {
      // No sound yet: the words fill the line, less the breath after it.
      to = Math.max(from + 0.3, to - Math.min(0.45, (to - from) * 0.2));
    }
    const key = `${scene.number}|${line.line.id}|${from.toFixed(3)}|${to.toFixed(3)}|${line.line.text}`;
    let cues = this.cueCache.get(key);
    if (!cues) {
      if (this.cueCache.size > 600) this.cueCache.clear();
      this.cueCache.set(key, (cues = mouthCues(line.line.text, from, to)));
    }
    return cues;
  }

  /**
   * The picture behind a scene: the one you picked for it, else by the page's choice. Auto: with
   * characters on stage, a Vault background of the scene's place (the scene's own picture already
   * shows its people); else the scene's own picture.
   */
  private backdropFor(scene: MovieScene, peopleOnStage: boolean): ImageBitmap | null {
    const picked = this.sceneEdit(scene.number).backdrop;
    if (picked === 'studio') return null;
    if (picked === 'upload') return this.uploads.get(scene.number) ?? null;
    if (picked === 'picture') return this.pictures.get(scene.number) ?? null;
    if (picked) return this.vaultBackdrops.get(picked) ?? null;
    const mode = this.backdropMode();
    if (mode === 'studio') return null;
    const s = this.scenes().find((x) => x.number === scene.number);
    const picture = this.pictures.get(scene.number) ?? null;
    const bg = s ? matchBackdrop(s.background ?? s.headline, this.backgrounds()) : null;
    const vaultPicture = bg ? this.vaultBackdrops.get(bg.assetId) ?? null : null;
    if (mode === 'picture') return picture ?? vaultPicture;
    if (mode === 'vault') return vaultPicture;
    return peopleOnStage ? vaultPicture ?? picture : picture ?? vaultPicture;
  }

  /** The line being said, at the bottom, in the story's own words. */
  private drawCaption(ctx: CanvasRenderingContext2D, scene: MovieScene, local: number, W: number, H: number): void {
    const line = scene.timeline.lines.find((l) => local >= l.start && local < l.end)?.line;
    const text = line?.text.trim();
    if (!text) return;
    const size = Math.round(Math.min(W, H) * 0.045);
    ctx.save();
    ctx.font = `700 ${size}px "Nirmala UI", "Noto Sans Devanagari", "Segoe UI", "Noto Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const charW = Math.max(1, ctx.measureText('abcdefghijklmnopqrstuvwxyz').width / 26);
    const lines = wrapTitle(text, Math.max(12, Math.floor((W * 0.86) / (charW * 1.05))), 2);
    const lineH = size * 1.3;
    const bottom = H * 0.95;
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.22;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.fillStyle = '#ffffff';
    lines.forEach((l, i) => {
      const y = bottom - (lines.length - 1 - i) * lineH - lineH / 2;
      ctx.strokeText(l, W / 2, y, W * 0.92);
      ctx.fillText(l, W / 2, y, W * 0.92);
    });
    ctx.restore();
  }

  // ---- playing and recording

  async play(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.phase.set('playing');
    const from = this.at() >= this.length() - 0.1 ? 0 : this.at();
    await this.perform(from, null);
    if (this.phase() === 'playing') this.phase.set('ready');
  }

  stop(): void {
    this.stopFlag = true;
  }

  async record(): Promise<void> {
    if (this.phase() !== 'ready') return;
    this.phase.set('recording');
    if (this.resultUrl()) URL.revokeObjectURL(this.resultUrl()!);
    this.resultUrl.set(null);
    const audio = this.audio!;
    const sink = audio.createMediaStreamDestination();
    const stream = this.canvas().nativeElement.captureStream(30);
    for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);
    const mime = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
    if (this.studioIntro()) {
      const c = this.canvas().nativeElement;
      const g = c.getContext('2d');
      if (g) { g.fillStyle = '#07090e'; g.fillRect(0, 0, c.width, c.height); }
    } else {
      this.draw(0);
    }
    rec.start(250);
    try {
      await this.perform(0, sink);
    } finally {
      if (rec.state !== 'inactive') rec.stop();
      await stopped;
    }
    const type = rec.mimeType || 'video/webm';
    this.recorded = new Blob(chunks, { type });
    this.resultExt.set(type.includes('mp4') ? 'mp4' : 'webm');
    const url = URL.createObjectURL(this.recorded);
    this.resultUrl.set(url);
    this.phase.set('ready');
    // Auto-download immediately so the video file saves with zero extra click.
    const a = document.createElement('a');
    a.href = url;
    a.download = this.fileName;
    a.click();
  }

  get fileName(): string {
    // \p{M} keeps combining marks (Hindi vowel signs), so "पुष्पा" stays whole instead of "प-ष-प".
    const title = (this.title() || 'story').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'story';
    return `${title}-${this.depthLook() ? '3d' : '2d'}-movie.${this.resultExt()}`;
  }

  /** Plays the bundled AnimStudio AI studio intro on the live canvas and mixes its audio into `out`. */
  private async playStudioIntro(audio: AudioContext, out: GainNode): Promise<void> {
    const url = this.wide() ? 'studio-brand/intro-wide.mp4' : 'studio-brand/intro-vertical.mp4';
    let buffer = this.introAudio.get(url);
    if (!buffer) {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        buffer = await audio.decodeAudioData(await res.arrayBuffer());
        this.introAudio.set(url, buffer);
      } catch {
        return;
      }
    }
    if (this.stopFlag) return;

    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const ready = await new Promise<boolean>((resolve) => {
      let done = false;
      const finish = (ok: boolean) => { if (!done) { done = true; resolve(ok); } };
      video.onloadeddata = () => finish(true);
      video.onerror = () => finish(false);
      setTimeout(() => finish(video.readyState >= 2), 4000);
    });
    if (!ready || this.stopFlag) {
      video.src = '';
      return;
    }

    const canvas = this.canvas().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      video.src = '';
      return;
    }

    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.connect(out);

    let handle = 0;
    try {
      video.currentTime = 0;
      await video.play();
      const startAt = audio.currentTime;
      const duration = Math.min(video.duration || buffer.duration, buffer.duration);
      src.start(startAt);

      await new Promise<void>((resolve) => {
        const drawIntro = () => {
          const elapsed = audio.currentTime - startAt;
          if (this.stopFlag || video.ended || elapsed >= duration) {
            resolve();
            return;
          }
          const cw = canvas.width;
          const ch = canvas.height;
          ctx.fillStyle = '#07090e';
          ctx.fillRect(0, 0, cw, ch);
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight);
            const dw = video.videoWidth * scale;
            const dh = video.videoHeight * scale;
            ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
          }
          handle = requestAnimationFrame(drawIntro);
        };
        handle = requestAnimationFrame(drawIntro);
      });
    } catch {
      // Skip intro gracefully if browser blocks video playback.
    } finally {
      cancelAnimationFrame(handle);
      try { src.stop(); } catch { /* already ended */ }
      src.disconnect();
      video.pause();
      video.src = '';
    }
  }

  /** Plays the movie's sound from `from` and draws each frame on its clock, until the end or a stop. */
  private async perform(from: number, sink: MediaStreamAudioDestinationNode | null): Promise<void> {
    const audio = this.audio!;
    await audio.resume();
    this.stopFlag = false;
    const out = audio.createGain();
    out.connect(audio.destination);
    if (sink) out.connect(sink);
    if (from <= 0.05 && this.studioIntro()) {
      await this.playStudioIntro(audio, out);
      if (this.stopFlag) {
        out.disconnect();
        return;
      }
    }
    const movie = this.movie();
    const end = this.length();
    // One voice per speaker, the same all through the movie; made before the clock starts.
    const chains = new Map<string, VoiceChain>();
    if (Object.keys(this.takes()).some((id) => !this.aiLines()[id])) {
      for (const speaker of this.speakers()) {
        const preset = this.voiceOf(speaker) ?? 'narrator';
        if (chains.has(preset)) continue;
        const chain = new VoiceChain(audio);
        await chain.init();
        chain.apply(voiceFromPreset(preset));
        chain.output.connect(out);
        chains.set(preset, chain);
      }
    }
    const chainFor = (speaker: string) => chains.get(this.voiceOf(speaker) ?? 'narrator');
    // The music loops are made before the clock starts, so none comes in late.
    for (const scene of this.music() ? movie : []) {
      const kind = this.musicOf(scene.number);
      if (kind !== 'none') await this.musicFor(kind);
    }
    const t0 = audio.currentTime + 0.1;
    const sources: AudioScheduledSourceNode[] = [];

    for (const scene of movie) {
      const mine = this.sceneHasTakes(scene.number);
      const input = this.scenes().find((s) => s.number === scene.number);
      const said = input ? sceneLines(input) : [];
      for (const [i, l] of scene.timeline.lines.entries()) {
        const take = mine ? this.takeSound.get(l.line.id) : undefined;
        // A Gemini voice is already the character's voice; only your own recordings go through the voice effect.
        const dest = this.aiLines()[l.line.id] ? out : chainFor(said[i]?.speaker ?? NARRATOR)?.input;
        const at = scene.start + l.start;
        if (!take || !dest || at + take.buffer.duration <= from) continue;
        const src = audio.createBufferSource();
        src.buffer = take.buffer;
        src.connect(dest);
        src.start(t0 + Math.max(0, at - from), Math.max(0, from - at));
        sources.push(src);
      }
      const sound = mine ? undefined : this.sceneSound.get(scene.number);
      if (sound && scene.start + sound.buffer.duration > from) {
        const src = audio.createBufferSource();
        src.buffer = sound.buffer;
        src.connect(out);
        const offset = Math.max(0, from - scene.start);
        src.start(t0 + Math.max(0, scene.start - from), offset);
        sources.push(src);
      }
      const cue = scene.sfx ? this.sfx.get(scene.sfx) : undefined;
      if (this.sounds() && cue && scene.start >= from) {
        const src = audio.createBufferSource();
        src.buffer = cue;
        const g = audio.createGain();
        g.gain.value = 0.55;
        src.connect(g).connect(out);
        src.start(t0 + scene.start - from);
        sources.push(src);
      }
      for (const fx of this.sounds() ? scene.fx : []) {
        const buffer = (fx.fx === 'gunshot' ? this.gunshotTake(fx.at) : null) ?? this.fxSound.get(fx.fx);
        const at = scene.start + fx.at;
        if (!buffer || at < from) continue;
        const src = audio.createBufferSource();
        src.buffer = buffer;
        const g = audio.createGain();
        g.gain.value = 0.7;
        src.connect(g).connect(out);
        src.start(t0 + at - from);
        sources.push(src);
      }
    }
    // Background music made in the browser, scene by scene: low under voices, up where nobody speaks.
    const edits = this.edits();
    let ownMusic = false;
    for (const scene of this.music() ? movie : []) {
      const kind = this.musicOf(scene.number, edits);
      const endAt = scene.start + scene.duration;
      if (kind === 'none' || endAt <= from) continue;
      ownMusic = true;
      const buffer = await this.musicFor(kind);
      const src = audio.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const g = audio.createGain();
      const voiced = this.sceneSound.has(scene.number) || this.sceneHasTakes(scene.number);
      const vol = this.musicVolume() * (voiced ? 0.35 : 0.6);
      const startAt = t0 + Math.max(0, scene.start - from);
      const stopAt = t0 + (endAt - from);
      g.gain.setValueAtTime(0, startAt);
      g.gain.linearRampToValueAtTime(vol, startAt + 0.25);
      g.gain.setValueAtTime(vol, Math.max(startAt + 0.25, stopAt - 0.3));
      g.gain.linearRampToValueAtTime(0, stopAt);
      src.connect(g).connect(out);
      src.start(startAt, Math.max(0, from - scene.start) % buffer.duration);
      src.stop(stopAt + 0.05);
      sources.push(src);
    }
    if (this.music() && this.musicBuffer && !ownMusic) {
      const src = audio.createBufferSource();
      src.buffer = this.musicBuffer;
      src.loop = true;
      const g = audio.createGain();
      this.duckMusic(g.gain, movie, from, t0);
      src.connect(g).connect(out);
      src.start(t0, from % this.musicBuffer.duration);
      sources.push(src);
    }

    const now = () => from + Math.max(0, audio.currentTime - t0);
    let handle = 0;
    try {
      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = now();
          if (this.stopFlag || t >= end) {
            resolve();
            return;
          }
          this.draw(t);
          this.at.set(t);
          this.progress.set(end ? t / end : 0);
          handle = requestAnimationFrame(tick);
        };
        handle = requestAnimationFrame(tick);
      });
    } finally {
      cancelAnimationFrame(handle);
      for (const s of sources) {
        try { s.stop(); } catch { /* already ended */ }
        s.disconnect();
      }
      for (const c of chains.values()) c.close();
      out.disconnect();
      if (now() >= end) this.at.set(0);
    }
  }

  /** The music sits low under the narration and comes up between scenes with no voice. */
  private duckMusic(gain: AudioParam, movie: readonly MovieScene[], from: number, t0: number): void {
    const vol = this.musicVolume();
    const under = vol * 0.35;
    gain.setValueAtTime(under, t0);
    for (const scene of movie) {
      const voiced = this.sceneSound.has(scene.number) || this.sceneHasTakes(scene.number);
      const at = scene.start - from;
      if (at + scene.duration <= 0) continue;
      gain.linearRampToValueAtTime(voiced ? under : vol, t0 + Math.max(0, at) + 0.3);
      gain.setValueAtTime(voiced ? under : vol, t0 + Math.max(0, at + scene.duration - 0.3));
    }
  }

  seek(t: number): void {
    if (this.phase() !== 'ready') return;
    this.at.set(Math.max(0, Math.min(this.length(), t)));
    this.draw(this.at());
  }

  // ---- helpers

  private castOf(cast: Record<string, string>, name: string): string {
    const key = normaliseName(name);
    const hit = Object.entries(cast).find(([n]) => normaliseName(n) === key);
    return hit?.[1] ?? '';
  }

  private storageKey(): string {
    return `story-movie:${this.runId}`;
  }

  clock(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /** Seconds to the tenth, for the timing boxes. */
  tenth(seconds: number): number {
    return Math.round(seconds * 10) / 10;
  }
}
