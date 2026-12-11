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
import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { EffectClip } from '../../core/models/effects.models';
import { StoryRun, StoryScene } from '../../core/models/story-agent.models';
import { ApiService } from '../../core/services/api.service';
import { EffectsService } from '../../core/services/effects.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { StudioVaultService, VaultBackgroundDto, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { omitKeys } from '../../shared/omit-keys';
import { VisionEngine } from '../live-camera/vision-engine';
import { blobToBitmap, loadCharacterArt } from '../video-cartoon/cartoon-art-load';
import { Camera, kenBurns, turnAround } from '../video-cartoon/cartoon-camera';
import { CharacterArt, StageCharacter, drawCartoonFrame, hitStage, stageSlots, toonPoint } from '../video-cartoon/cartoon-draw';
import { turnView } from '../video-cartoon/cartoon-facing';
import { STUNT_LABELS, stuntAt } from '../video-cartoon/cartoon-stunts';
import { wrapTitle } from '../video-cartoon/cartoon-layout';
import { mono } from '../video-cartoon/cartoon-media';
import { disposePuppet } from '../video-cartoon/cartoon-puppet-load';
import { GESTURES, Gesture } from '../video-cartoon/cartoon-script';
import {
  ARM_POSES, TOON_H, TOON_W, ToonMood, ToonSpec, armTowards, drawPlace, drawToon, placeKind, reactionTo, toonEyes, toonSpec,
} from '../video-cartoon/cartoon-toon';
import { loudness, mouthFromLoudness } from '../video-cartoon/cartoon-voice';
import { COMEDY_FX, ComedyFx, activeFx, drawFx, fxInfo, fxShake, parseFx, renderFx } from '../video-cartoon/comedy-fx';
import { MUSIC_KINDS, MusicKind, renderMusic } from '../video-cartoon/comedy-music';
import { ComedyScript, EMOTION_WORDS, SAMPLE_COMEDY, parseComedyScript, scriptGuide } from './comedy-script';
import { VOICE_PRESETS, voiceFromPreset } from '../../shared/voice/character-voice';
import { VoiceChain } from '../../shared/voice/voice-chain';
import { VoiceTester } from '../../shared/voice/voice-tester';
import {
  DevotionalSfx, MAX_SCENE_SECONDS, MIN_LINE_SECONDS, MovieIssue, MovieScene, MovieStep, NARRATOR, SFX_TAG, SceneCamera, SceneEdit,
  ScenePlace, Silence, Facing, checkMovie, cutDip, describeEdits, diffLines, facingTurn, matchBackdrop, matchPuppet, movieLength,
  normaliseName, placeSize, placeX, placeY, placeDepth, placeYaw, dragPlace, planMovie, sceneAt, sceneLines, silencesIn, undoEdit,
  GEMINI_VOICES, geminiPrompts, geminiVoiceFor, poseHeldAt,
} from './story-movie';
import { deleteBackdrop, deleteTake, loadBackdrop, loadTakes, saveBackdrop, saveTake } from './story-movie-takes';

/** Loudness windows per second of narration (the mouth's resolution). */
const HOP = 1 / 30;
const SAMPLE_RATE = 32000;
/** A recorded line stops by itself after this long. */
const TAKE_MAX_SECONDS = 30;
/** The run id of the comedy demo: a script you type, played by built-in cartoons, with no Story Agent run. */
export const DEMO_RUN = 'demo';
const DEMO_SCRIPT_KEY = 'story-movie:demo:script';
/** The script as it was when you first made a movie from it (or loaded the sample), to compare your changes with. */
const DEMO_ORIGINAL_KEY = 'story-movie:demo:script:original';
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
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './story-movie.component.html',
  styleUrl: './story-movie.component.css',
})
export class StoryMovieComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly stories = inject(StoryAgentService);
  private readonly vault = inject(StudioVaultService);
  private readonly effects = inject(EffectsService);
  private readonly api = inject(ApiService);
  private readonly engine = new VisionEngine();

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
  readonly depthLook = signal(true);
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
    return planMovie(
      this.scenes(), hasPuppet,
      (s) => this.sceneSound.get(s.number)?.buffer.duration ?? s.audioSeconds ?? s.estimatedSeconds,
      (s) => this.sceneSound.get(s.number)?.silences ?? [],
      this.devotional(),
      (s) => edits[s.number],
      (s, i) => takes[`s${s.number}-l${i}`] ?? null,
    );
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
  private readonly sfx = new Map<DevotionalSfx, AudioBuffer>();
  /** The comedy effects' sounds, made in the browser. */
  private readonly fxSound = new Map<ComedyFx, AudioBuffer>();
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
      this.stopFlag = true;
      this.stopTake();
      this.stopPreview();
      this.tester.close();
      void this.audio?.close();
      for (const a of this.art.values()) disposePuppet(a.figure?.puppet);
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
        this.error.set('This story has no script yet. Write or approve the script first.');
        return;
      }
      this.restore();
      this.phase.set('preparing');
      await this.prepare();
    } catch {
      this.error.set('Could not open this story.');
    }
  }

  /** The demo: your last script on this browser (else the sample), with your Vault when you are signed in. */
  private async loadDemo(): Promise<void> {
    this.scriptText.set(localStorage.getItem(DEMO_SCRIPT_KEY) || SAMPLE_COMEDY);
    this.originalScript.set(localStorage.getItem(DEMO_ORIGINAL_KEY) || this.scriptText());
    localStorage.setItem(DEMO_ORIGINAL_KEY, this.originalScript());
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
      this.error.set('The script has no lines. Load the sample to start again.');
      return;
    }
    this.restore();
    this.phase.set('preparing');
    await this.prepare();
  }

  /** Reads the demo script: its scenes, its cast as built-in cartoons, its cameras and its style. */
  private readScript(): void {
    const script = parseComedyScript(this.scriptText());
    this.demoScript.set(script);
    this.scriptCameras.set(script.cameras);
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
    if (this.phase() !== 'ready' && this.phase() !== 'loading') return;
    localStorage.setItem(DEMO_SCRIPT_KEY, this.scriptText());
    this.error.set(null);
    this.readScript();
    if (!this.scenes().length) {
      this.notice.set('The script has no lines yet.');
      return;
    }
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
    this.notice.set('The movie was made again from your script.');
  }

  loadSample(): void {
    this.scriptText.set(SAMPLE_COMEDY);
    this.keepAsOriginal();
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

  async copyTemplate(): Promise<void> {
    try {
      await navigator.clipboard.writeText(scriptGuide());
      this.notice.set('The template and all its rules are copied. Paste them into any AI tool with your idea, then paste its script back here.');
    } catch {
      this.notice.set('Could not copy; use "Download the template" instead.');
    }
  }

  /** Saves the template with every rule, effect, voice and music as a text file, for any AI tool or writer. */
  downloadTemplate(): void {
    const url = URL.createObjectURL(new Blob([scriptGuide()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'animstudio-comedy-script-template.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notice.set('The template is downloaded. Give it to any AI tool with your idea and paste its script back here.');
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
      this.status.set(`Getting scene ${s.number} of ${scenes.length} ready…`);
      await Promise.all([this.loadSceneSound(s), this.loadPicture(s)]);
      this.progress.set(++done / scenes.length);
    }
    this.status.set('Bringing in the cast…');
    await this.loadCast();
    await Promise.all([this.loadMusic(), this.devotional() ? this.loadSfx() : Promise.resolve(), this.loadTakes(), this.loadComedyFx(), this.loadUploads()]);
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
      drawPlace(canvas.getContext('2d') as unknown as CanvasRenderingContext2D, kind, W, H);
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

  /** The comedy effects' sounds (made once, in the browser). */
  private async loadComedyFx(): Promise<void> {
    for (const f of COMEDY_FX) {
      if (this.fxSound.has(f.id)) continue;
      try {
        this.fxSound.set(f.id, await renderFx(f.id, SAMPLE_RATE));
      } catch {
        // That effect stays silent; its pop-up still shows.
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
      this.notice.set('Vault reloaded.');
      if (this.phase() === 'ready') this.draw(this.at());
    } catch {
      this.notice.set('Could not reload the Vault.');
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
      this.notice.set('Pick a picture (JPG, PNG or WebP) under 15 MB.');
      return;
    }
    const bitmap = await blobToBitmap(file, false).catch(() => null);
    if (!bitmap) {
      this.notice.set('That picture could not be read. Try another.');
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

  /** The effects in a scene, as icons, in the order they go off. */
  sceneFxIcons(scene: MovieScene): string {
    return scene.fx.map((c) => fxInfo(c.fx).icon).join('');
  }

  /** Plays one comedy effect, to hear it. */
  async previewFx(fx: ComedyFx): Promise<void> {
    this.audio ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    let buffer = this.fxSound.get(fx);
    if (!buffer) {
      buffer = await renderFx(fx, SAMPLE_RATE);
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
      this.notice.set(`${c.name} now always speaks in the ${this.voiceLabel(preset)} voice.`);
    } catch {
      this.notice.set(`Could not save ${c.name}'s voice.`);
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
      this.notice.set('Allow the microphone to try a voice.');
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
    const todo = this.allLines().filter((l) => (only ? l.id === only : !(takes[l.id] && (!ai[l.id] || ai[l.id] === this.aiPrint(l)))));
    if (!todo.length) {
      this.notice.set('Every line already speaks in its Gemini voice.');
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
        ? `${todo.length - failed} of ${todo.length} lines now speak in Gemini voices; ${failed} could not be made — try again.`
        : `${todo.length} line${todo.length === 1 ? '' : 's'} now speak in Gemini voices. Press play to hear them.`);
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
      this.notice.set('Allow the microphone to record your lines.');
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
      this.notice.set('That recording could not be read. Try again.');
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
      this.notice.set(`Paused at ${hit.name}. Press Play to go on.`);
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
    const id = hitStage(stage, slots, point.x, point.y, stuntAt(now.scene.timeline, slots, now.local, canvas.width));
    return id === null ? null : { scene: now.scene, name: now.scene.stage[id - 1] };
  }

  /** The characters on stage in a scene, where you placed them and at the size you set; at `local` seconds into it, how you posed them if that pose holds then. */
  private stageFor(scene: MovieScene, local?: number): StageCharacter[] {
    const stage: StageCharacter[] = [];
    scene.stage.forEach((name, i) => {
      const art = this.art.get(this.castOf(this.cast(), name));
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
      : chosen === 'push' || chosen === 'turn' ? chosen
      : this.cameraMoves() ? 'auto' : 'still';
    const popping = this.popups() ? activeFx(scene.fx, local) : [];
    const shake = fxShake(popping, W);
    const reaction = reactionTo(activeFx(scene.fx, local).map((a) => a.cue.fx));
    const meme = placing ? null : this.memeZoom(scene, stage, popping, W, H);
    ctx.save();
    if (shake.dx || shake.dy) {
      // Knocked off centre, a little enlarged so no edge shows.
      ctx.translate(W / 2 + shake.dx, H / 2 + shake.dy);
      ctx.scale(1.03, 1.03);
      ctx.translate(-W / 2, -H / 2);
    }
    this.stageTransform = drawCartoonFrame({
      ctx, t: local, timeline: scene.timeline, stage, mouthOpen: this.mouthAt(scene, local),
      background: backdrop ? 'vault' : 'studio', backdrop, banner: null,
      camera: camera === 'auto', depth: this.depthLook(), reaction,
      // A slow push over the picture when asked for, or when nobody is on stage, so a narrated scene still moves.
      cameraOverride: meme ?? (camera === 'push' || (camera === 'auto' && stage.length === 0) ? kenBurns(local, scene.duration, W, H, index) : null),
      // A 360° view: the place turns round behind the characters, who stay where they were placed.
      turn: camera === 'turn' ? turnAround(local, scene.duration) : null,
    });
    ctx.restore();
    if (popping.length) drawFx(ctx, popping, W, H);
    if (this.captions()) this.drawCaption(ctx, scene, local, W, H);
    const dip = cutDip(this.movie(), t);
    if (dip > 0) {
      ctx.fillStyle = `rgba(0,0,0,${dip.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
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
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
    this.draw(0);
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
    this.resultUrl.set(URL.createObjectURL(this.recorded));
    this.phase.set('ready');
  }

  get fileName(): string {
    const title = (this.title() || 'story').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'story';
    return `${title}-2d-movie.${this.resultExt()}`;
  }

  /** Plays the movie's sound from `from` and draws each frame on its clock, until the end or a stop. */
  private async perform(from: number, sink: MediaStreamAudioDestinationNode | null): Promise<void> {
    const audio = this.audio!;
    await audio.resume();
    this.stopFlag = false;
    const out = audio.createGain();
    out.connect(audio.destination);
    if (sink) out.connect(sink);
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
        const buffer = this.fxSound.get(fx.fx);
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
