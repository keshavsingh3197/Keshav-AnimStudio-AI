import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, lastValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import {
  EditStorySceneBody,
  EditStoryScriptBody,
  StoryShot,
  StoryBasis,
  StoryRun,
  StoryScene,
  StoryScript,
  StorySource,
  StoryFace,
} from '../../core/models/story-agent.models';
import { StatusService } from '../../core/services/status.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import {
  CLIP_ACCEPT,
  MAX_SHOTS,
  PICTURE_ACCEPT,
  STORY_EMOTIONS,
  THUMBNAIL_FILE,
  basisLabel,
  clipPrompts,
  clipProblem,
  checkBadge,
  clock,
  copyText,
  estimateSeconds,
  isThumbnailFile,
  matchPictures,
  pictureFileName,
  picturePrompts,
  pictureProblem,
  shotFileName,
  shotOf,
} from './story-agent.utils';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

/** The words of the script, or its pictures: the same draft, shown on two tabs of the story page. */
export type StoryEditorView = 'script' | 'pictures';

/** A source as it is edited: the words in the boxes, and what the server last said about the place they name. */
interface DraftSource {
  text: string;
  ref: string;
  note: string;
  server: StorySource | null;
}

/** A scene as it is edited. `number` is the number the server gave it (0: added here), which is how its picture stays with it. */
interface DraftScene {
  key: number;
  number: number;
  headline: string;
  narration: string;
  english: string;
  basis: StoryBasis;
  sources: DraftSource[];
  imagePrompt: string;
  videoPrompt: string;
  imageKeywords: string[];
  mood: string | null;
  shots: DraftShot[];
  /** Who says which part of the narration, as the server split it; only each line's emotion is edited here. */
  lines: DraftLine[];
}

interface DraftLine {
  speaker: string;
  text: string;
  emotion: string | null;
}

/** One of a scene's further pictures as edited. `picture` is the number the server gave it (0: added here), which keeps its picture with it. */
interface DraftShot {
  key: number;
  picture: number;
  prompt: string;
}

interface DraftMeta {
  title: string;
  titleEnglish: string;
  summary: string;
  musicQuery: string;
  thumbnailPrompt: string;
}

const MAX_SCENES = 60;
const MIN_SCENES = 2;

/**
 * Reading, correcting and illustrating the script before the video is made. The person can reword any scene, fix or
 * remove a citation, reorder, add and remove scenes, and put their own picture on each. Nothing is made until Build.
 * While a story is being made the script is shown but cannot be changed.
 *
 * The story page keeps one editor for both its Script and Pictures tabs and switches `view`, so words typed on one tab
 * are still there - unsaved - on the other.
 *
 * A picture goes up the moment it is chosen; the words wait for Save. Everything that writes goes through one queue,
 * because each write replaces the whole story on the server and two at once would lose one of them.
 */
@Component({
  selector: 'app-story-script-editor',
  imports: [
    FormsModule,
    DecimalPipe,
    FileDropDirective,
    UiFilterBarComponent,
    UiMarkButtonComponent,
    UiEmptyStateComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './story-script-editor.component.html',
  styleUrls: ['./story-script-editor.component.css'],
  host: { '(window:beforeunload)': 'onLeave($event)' },
})
export class StoryScriptEditorComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  private readonly stories = inject(StoryAgentService);
  private readonly status = inject(StatusService);
  private readonly marks = inject(UiMarksService);

  readonly run = input.required<StoryRun>();
  readonly view = input<StoryEditorView>('script');
  /** The story came back changed - a picture attached, the script saved - so the page should show this version. */
  readonly runChange = output<StoryRun>();

  readonly accept = PICTURE_ACCEPT;
  readonly clipAccept = CLIP_ACCEPT;
  readonly basisChoices = computed<{ id: StoryBasis; label: string }[]>(() => [
    { id: 'Text', label: this.t('studio.storyScriptEditor.from_the_text') },
    { id: 'Tradition', label: this.t('studio.storyScriptEditor.tradition') },
    { id: 'Reflection', label: this.t('studio.storyScriptEditor.reflection') },
  ]);

  readonly meta = signal<DraftMeta>({ title: '', titleEnglish: '', summary: '', musicQuery: '', thumbnailPrompt: '' });
  readonly draft = signal<DraftScene[]>([]);
  readonly dirty = signal(false);
  readonly saving = signal(false);
  /** The scene a picture is being sent for, or 0 while several are. */
  readonly sending = signal<number | null>(null);
  /** A further picture ("3.2": scene 3, picture 2) or the thumbnail ("thumb") being sent or taken off. */
  readonly sendingShot = signal<string | null>(null);
  /** Anything is being sent, so no other picture is sent alongside it. */
  readonly busy = computed(() => this.sending() !== null || this.sendingShot() !== null);
  readonly maxShots = MAX_SHOTS;
  readonly thumbnailFile = THUMBNAIL_FILE;
  readonly error = signal<string | null>(null);
  readonly copied = signal<string | null>(null);
  /** The speaker whose mouth is being placed with a click on their scene's picture. */
  readonly placing = signal<{ scene: number; name: string } | null>(null);
  /** Each scene picture's own width over height, once it has loaded, for placing marks on it as it is cropped. */
  readonly pictureAspects = signal<Record<number, number>>({});

  /** Object URLs of the pictures, by what identifies that picture; revoked when replaced and on leave. */
  readonly pictures = signal<Record<string, string>>({});

  readonly script = computed(() => this.run().script);
  readonly locked = computed(() => this.run().working);
  readonly vertical = computed(() => this.run().brief.format === 'Vertical');
  readonly byNumber = computed(() => new Map((this.run().script?.scenes ?? []).map((scene) => [scene.number, scene])));
  readonly withClip = computed(() => (this.run().script?.scenes ?? []).filter((scene) => scene.hasVideo).length);
  readonly withPicture = computed(() => (this.run().script?.scenes ?? []).filter((scene) => scene.hasImage && scene.imageSource !== 'placeholder').length);
  readonly canAdd = computed(() => this.draft().length < MAX_SCENES);
  readonly canRemove = computed(() => this.draft().length > MIN_SCENES);

  /** Child scene search, quick chips, collapse state, and confirmation dialogs. */
  readonly sceneQuery = signal('');
  readonly sceneChip = signal<'all' | 'missing-pic' | 'unverified' | 'warnings' | 'marked'>('all');
  readonly collapsedKeys = signal<ReadonlySet<number>>(new Set());
  private readonly draftRevision = signal(0);
  readonly pendingRemove = signal<
    | { kind: 'scene'; index: number; message: string }
    | { kind: 'shot'; scene: DraftScene; shot: DraftShot; message: string }
    | null
  >(null);

  readonly sceneChips = computed<readonly UiFilterChip[]>(() => {
    this.draftRevision();
    const list = this.draft();
    let missingPic = 0;
    let unverified = 0;
    let warnings = 0;
    let marked = 0;
    list.forEach((scene, index) => {
      if (!this.hasOwnPicture(scene.number)) missingPic++;
      if (this.isSceneUnverified(scene)) unverified++;
      if (this.hasSceneWarning(scene, index)) warnings++;
      if (this.marks.hasAnyMark('story-scenes', this.sceneMarkId(scene))) marked++;
    });
    return [
      { id: 'all', label: this.t('studio.storyScriptEditor.all'), count: list.length },
      { id: 'missing-pic', label: this.t('studio.storyScriptEditor.missing_picture'), count: missingPic, tone: 'warn' },
      { id: 'unverified', label: this.t('studio.storyScriptEditor.unverified'), count: unverified, tone: 'warn' },
      { id: 'warnings', label: this.t('studio.storyScriptEditor.warnings'), count: warnings, tone: 'err' },
      { id: 'marked', label: this.t('studio.storyScriptEditor.marked'), count: marked, icon: '★', tone: 'brand' },
    ];
  });

  readonly filteredScenes = computed(() => {
    this.draftRevision();
    const q = this.sceneQuery().trim().toLowerCase();
    const chip = this.sceneChip();
    const out: { scene: DraftScene; index: number }[] = [];
    this.draft().forEach((scene, index) => {
      if (chip === 'missing-pic' && this.hasOwnPicture(scene.number)) return;
      if (chip === 'unverified' && !this.isSceneUnverified(scene)) return;
      if (chip === 'warnings' && !this.hasSceneWarning(scene, index)) return;
      if (chip === 'marked' && !this.marks.hasAnyMark('story-scenes', this.sceneMarkId(scene))) return;
      if (q) {
        const staged = this.stagingOf(scene.number);
        const hay = [
          `scene ${index + 1}`,
          scene.headline,
          scene.narration,
          scene.english,
          scene.imagePrompt,
          scene.videoPrompt,
          ...scene.imageKeywords,
          ...scene.lines.flatMap((l) => [l.speaker, l.text]),
          ...scene.sources.flatMap((s) => [s.text, s.ref, s.note]),
          staged?.background,
          staged?.action,
          ...(staged?.onScreen ?? []),
          staged?.meme?.name,
          staged?.meme?.caption,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return;
      }
      out.push({ scene, index });
    });
    return out;
  });

  readonly allScenesCollapsed = computed(() => {
    const visible = this.filteredScenes();
    if (visible.length === 0) return false;
    const collapsed = this.collapsedKeys();
    return visible.every((item) => collapsed.has(item.scene.key));
  });

  sceneMarkId(scene: DraftScene): string {
    return `${this.run().id}:${scene.number > 0 ? scene.number : 'draft-' + scene.key}`;
  }

  isSceneUnverified(scene: DraftScene): boolean {
    if (scene.basis === 'Text' && scene.sources.length === 0) return true;
    return scene.sources.some((src) => {
      const server = this.checked(src);
      return !server || this.badge(server).tone !== 'ok';
    });
  }

  hasSceneWarning(scene: DraftScene, index: number): boolean {
    if (!scene.narration.trim() || scene.narration.length > 1400) return true;
    if (scene.basis === 'Text' && scene.sources.length === 0) return true;
    const num = scene.number || index + 1;
    const pattern = new RegExp(`\\bscene\\s*#?${num}\\b`, 'i');
    return (this.run().scriptWarnings ?? []).some((w) => pattern.test(w));
  }

  onSceneChipChange(chip: string): void {
    if (chip === 'all' || chip === 'missing-pic' || chip === 'unverified' || chip === 'warnings' || chip === 'marked') {
      this.sceneChip.set(chip);
    }
  }

  clearSceneFilters(): void {
    this.sceneQuery.set('');
    this.sceneChip.set('all');
  }

  isSceneCollapsed(key: number): boolean {
    return this.collapsedKeys().has(key);
  }

  toggleSceneCollapsed(key: number): void {
    this.collapsedKeys.update((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  toggleCollapseAllScenes(): void {
    const visible = this.filteredScenes();
    if (this.allScenesCollapsed()) {
      this.collapsedKeys.update((set) => {
        const next = new Set(set);
        visible.forEach((item) => next.delete(item.scene.key));
        return next;
      });
    } else {
      this.collapsedKeys.update((set) => {
        const next = new Set(set);
        visible.forEach((item) => next.add(item.scene.key));
        return next;
      });
    }
  }

  private nextKey = 0;
  private signature = '';
  private queue: Promise<unknown> = Promise.resolve();
  private loadingPictures = false;
  private readonly failed = new Set<string>();
  /** How many times each picture was replaced here, by its id ("3", "3.2", "thumb"), so a replaced one is fetched again. */
  private readonly versions = new Map<string, number>();

  constructor() {
    effect(() => {
      const signature = signatureOf(this.run().script);
      untracked(() => {
        // The script changed under the editor (a reply was pasted, a rewrite arrived, a save came back): what is on
        // screen is out of date, so it is read again. Pictures arriving or leaving do not change the signature.
        if (signature !== this.signature) {
          this.signature = signature;
          this.reset();
        }
        void this.loadPictures();
      });
    });

    inject(DestroyRef).onDestroy(() => {
      Object.values(this.pictures()).forEach((url) => URL.revokeObjectURL(url));
    });
  }

  // ------------------------------------------------------------------------------------------------ reading

  /** Throws away what was typed and shows the script as the server has it. */
  reset(): void {
    const script = this.run().script;
    this.meta.set({
      title: script?.title ?? '',
      titleEnglish: script?.titleEnglish ?? '',
      summary: script?.summary ?? '',
      musicQuery: script?.musicQuery ?? '',
      thumbnailPrompt: script?.thumbnailPrompt ?? '',
    });
    this.draft.set((script?.scenes ?? []).map((scene) => this.toDraft(scene)));
    this.dirty.set(false);
    this.error.set(null);
  }

  private toDraft(scene: StoryScene): DraftScene {
    return {
      key: ++this.nextKey,
      number: scene.number,
      headline: scene.headline,
      narration: scene.narration,
      english: scene.english ?? '',
      basis: scene.basis,
      sources: scene.sources.map((source) => ({
        text: source.textName || source.textId,
        ref: source.ref,
        note: source.note ?? '',
        server: source,
      })),
      imagePrompt: scene.imagePrompt ?? '',
      videoPrompt: scene.videoPrompt ?? '',
      imageKeywords: [...scene.imageKeywords],
      mood: scene.mood,
      shots: (scene.shots ?? []).map((shot) => ({ key: ++this.nextKey, picture: shot.picture, prompt: shot.imagePrompt ?? '' })),
      lines: (scene.lines ?? []).map((line) => ({ speaker: line.speaker, text: line.text, emotion: line.emotion ?? null })),
    };
  }

  /** What the server last said about a citation, but only while the words in the boxes are still the ones it checked. */
  checked(source: DraftSource): StorySource | null {
    const server = source.server;
    return server && source.ref === server.ref && source.text === (server.textName || server.textId) ? server : null;
  }

  badge = checkBadge;
  basis = basisLabel;
  readonly emotions = STORY_EMOTIONS;

  /** "Narrator" for the narrator's lines, the character's name otherwise. */
  speakerLabel(line: DraftLine): string {
    return line.speaker === 'narrator' ? 'Narrator' : line.speaker;
  }

  emojiOf(emotion: string | null): string {
    return this.emotions.find((e) => e.id === emotion)?.emoji ?? '💬';
  }

  setEmotion(line: DraftLine, emotion: string): void {
    line.emotion = emotion || null;
    this.touch();
  }

  /** How long a scene takes: the real narration when it exists and the words are unchanged, otherwise an estimate. */
  seconds(scene: DraftScene): number {
    const server = this.byNumber().get(scene.number);
    return server?.audioSeconds && server.narration === scene.narration ? server.audioSeconds : estimateSeconds(scene.narration);
  }

  total(): number {
    return this.draft().reduce((sum, scene) => sum + this.seconds(scene), 0);
  }

  totalLabel(): string {
    return clock(this.total());
  }

  characters(scene: DraftScene): number {
    return scene.narration.length;
  }

  touch(): void {
    this.dirty.set(true);
    this.error.set(null);
    this.draftRevision.update((n) => n + 1);
  }

  setMeta(field: keyof DraftMeta, value: string): void {
    this.meta.update((current) => ({ ...current, [field]: value }));
    this.touch();
  }

  // ------------------------------------------------------------------------------------------------ the scenes

  add(after: number): void {
    if (!this.canAdd()) return;
    const scene: DraftScene = {
      key: ++this.nextKey, number: 0, headline: '', narration: '', english: '', basis: 'Reflection',
      sources: [], imagePrompt: '', videoPrompt: '', imageKeywords: [], mood: null, shots: [], lines: [],
    };
    this.draft.update((list) => [...list.slice(0, after + 1), scene, ...list.slice(after + 1)]);
    this.touch();
  }

  remove(index: number): void {
    const scene = this.draft()[index];
    if (!scene || !this.canRemove()) return;
    if (scene.narration.trim()) {
      this.pendingRemove.set({
        kind: 'scene',
        index,
        message: this.t('studio.storyScriptEditor.remove_scene_its_picture_and_narration', [index + 1]),
      });
      return;
    }
    this.draft.update((list) => list.filter((_, at) => at !== index));
    this.touch();
  }

  confirmPendingRemove(): void {
    const pending = this.pendingRemove();
    this.pendingRemove.set(null);
    if (!pending) return;
    if (pending.kind === 'scene') {
      if (!this.canRemove()) return;
      this.draft.update((list) => list.filter((_, at) => at !== pending.index));
      this.touch();
    } else {
      pending.scene.shots = pending.scene.shots.filter((s) => s !== pending.shot);
      this.touch();
    }
  }

  move(index: number, by: -1 | 1): void {
    const to = index + by;
    this.draft.update((list) => {
      if (to < 0 || to >= list.length) return list;
      const next = [...list];
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
    this.touch();
  }

  addSource(scene: DraftScene): void {
    if (scene.sources.length >= 8) return;
    scene.sources = [...scene.sources, { text: '', ref: '', note: '', server: null }];
    this.touch();
  }

  removeSource(scene: DraftScene, index: number): void {
    scene.sources = scene.sources.filter((_, at) => at !== index);
    this.touch();
  }

  // ------------------------------------------------------------------------------------------------ saving

  /** The first thing wrong with what was typed, in words for the person; null when it can be saved. */
  problem(): string | null {
    const scenes = this.draft();
    if (scenes.length < MIN_SCENES) return `A story needs at least ${MIN_SCENES} scenes.`;
    const empty = scenes.findIndex((scene) => !scene.narration.trim());
    if (empty >= 0) return `Scene ${empty + 1} has no narration. Write what the voice says, or remove the scene.`;
    if (!this.meta().title.trim()) return 'Give the story a title.';
    return null;
  }

  async save(): Promise<boolean> {
    if (!this.dirty()) return true;
    const problem = this.problem();
    if (problem) {
      this.error.set(problem);
      return false;
    }

    this.saving.set(true);
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.editScript(this.run().id, this.body())));
      this.dirty.set(false);
      this.runChange.emit(updated);
      return true;
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.the_script_could_not_be_saved'));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  private body(): EditStoryScriptBody {
    const meta = this.meta();
    const scene = (draft: DraftScene): EditStorySceneBody => ({
      number: draft.number,
      headline: draft.headline.trim(),
      narration: draft.narration.trim(),
      english: draft.english.trim() || null,
      basis: draft.basis,
      sources: draft.sources
        .filter((source) => source.text.trim())
        .map((source) => ({ text: source.text.trim(), ref: source.ref.trim(), note: source.note.trim() || null })),
      imagePrompt: draft.imagePrompt.trim() || null,
      videoPrompt: draft.videoPrompt.trim() || null,
      imageKeywords: draft.imageKeywords,
      mood: draft.mood,
      shots: draft.shots.map((shot) => ({ picture: shot.picture, imagePrompt: shot.prompt.trim() || null })),
      lineEmotions: draft.lines.length ? draft.lines.map((line) => line.emotion) : null,
    });

    return {
      title: meta.title.trim(),
      titleEnglish: meta.titleEnglish.trim() || null,
      summary: meta.summary.trim() || null,
      musicQuery: meta.musicQuery.trim() || null,
      thumbnailPrompt: meta.thumbnailPrompt.trim(),
      scenes: this.draft().map(scene),
    };
  }

  // ------------------------------------------------------------------------------------------------ pictures

  /** The staging a story template gave the scene; null for a scene without any. Kept by the server across edits. */
  stagingOf(number: number): StoryScene | null {
    const scene = this.byNumber().get(number);
    return scene && (scene.background || scene.action || scene.onScreen?.length || scene.meme) ? scene : null;
  }

  /** The picture to show for a scene, once it has arrived. */
  pictureOf(number: number): string | null {
    const scene = this.byNumber().get(number);
    return scene?.hasImage ? (this.pictures()[this.pictureKey(scene)] ?? null) : null;
  }

  hasPicture(number: number): boolean {
    return this.byNumber().get(number)?.hasImage ?? false;
  }

  /** A picture someone chose - or the image engine drew - as against the plain background a build falls back to. */
  hasOwnPicture(number: number): boolean {
    const scene = this.byNumber().get(number);
    return !!scene?.hasImage && scene.imageSource !== 'placeholder';
  }

  /** The file name this scene's picture should be saved as, for adding a whole set at once. */
  fileName(index: number): string {
    return pictureFileName(index, this.draft().length);
  }

  /** Where a scene's picture came from, in a few words. */
  pictureNote(number: number): string {
    const scene = this.byNumber().get(number);
    return scene?.hasImage ? sourceNote(scene.imageSource, scene.imageName) : '';
  }

  // ------------------------------------------------------------------------------------------------ speaker mouth positions

  /** The characters who speak in the scene, for optional mouth-position metadata. */
  speakersOf(scene: DraftScene): string[] {
    const names: string[] = [];
    for (const line of scene.lines) {
      const name = line.speaker.trim();
      if (!name || name.toLowerCase() === 'narrator' || !line.text.trim()) continue;
      if (!names.some((n) => n.toLowerCase() === name.toLowerCase())) names.push(name);
    }
    return names;
  }

  /** The faces in the scene's picture; null until a build has looked for them. */
  facesOf(number: number): StoryFace[] | null {
    return this.byNumber().get(number)?.faces ?? null;
  }

  faceFor(number: number, name: string): StoryFace | null {
    return this.facesOf(number)?.find((f) => f.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  onPictureLoad(number: number, event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.naturalWidth || !img.naturalHeight) return;
    this.pictureAspects.update((all) => ({ ...all, [number]: img.naturalWidth / img.naturalHeight }));
  }

  /** Where a face's mark sits on the frame, in percent, with the picture cropped to fill it. */
  markAt(number: number, face: StoryFace): { left: number; top: number } {
    const { cropX, cropY } = this.crop(number);
    return { left: ((face.x - cropX) / (1 - 2 * cropX)) * 100, top: ((face.y - cropY) / (1 - 2 * cropY)) * 100 };
  }

  startPlacing(scene: DraftScene, name: string): void {
    const now = this.placing();
    this.placing.set(now?.scene === scene.number && now.name === name ? null : { scene: scene.number, name });
  }

  /** A click on the picture while placing: that speaker's mouth is there. */
  async placeAt(scene: DraftScene, event: MouseEvent): Promise<void> {
    const placing = this.placing();
    if (!placing || placing.scene !== scene.number || this.locked() || this.dirty()) return;

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const { cropX, cropY } = this.crop(scene.number);
    const x = cropX + ((event.clientX - rect.left) / rect.width) * (1 - 2 * cropX);
    const y = cropY + ((event.clientY - rect.top) / rect.height) * (1 - 2 * cropY);
    const others = (this.facesOf(scene.number) ?? []).filter((f) => f.name.toLowerCase() !== placing.name.toLowerCase());
    // A face placed for the first time is sized like the others in the picture, or as a typical face.
    const width = this.faceFor(scene.number, placing.name)?.width
      ?? (others.length ? others.reduce((sum, f) => sum + f.width, 0) / others.length : this.vertical() ? 0.16 : 0.08);
    this.placing.set(null);
    await this.saveFaces(scene, [...others, { name: placing.name, x: clamp01(x), y: clamp01(y), width, manual: true }]);
  }

  async removeFace(scene: DraftScene, name: string): Promise<void> {
    const faces = (this.facesOf(scene.number) ?? []).filter((f) => f.name.toLowerCase() !== name.toLowerCase());
    await this.saveFaces(scene, faces);
  }

  /** Forgets the scene picture's faces, so the next build finds them again. */
  async findFacesAgain(scene: DraftScene): Promise<void> {
    if (this.locked() || this.dirty()) return;
    this.sending.set(scene.number);
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.resetFaces(this.run().id, scene.number, 1)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.the_faces_could_not_be_reset'));
    } finally {
      this.sending.set(null);
    }
  }

  private async saveFaces(scene: DraftScene, faces: StoryFace[]): Promise<void> {
    if (this.locked() || this.dirty()) return;
    this.sending.set(scene.number);
    try {
      const body = faces.map(({ name, x, y, width }) => ({ name, x, y, width }));
      const updated = await this.enqueue(() => firstValueFrom(this.stories.placeFaces(this.run().id, scene.number, 1, body)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.the_faces_could_not_be_saved'));
    } finally {
      this.sending.set(null);
    }
  }

  /** How much of the picture is cut off each side to fill the frame (object-fit: cover), as fractions of it. */
  private crop(number: number): { cropX: number; cropY: number } {
    const frame = this.vertical() ? 9 / 16 : 16 / 9;
    const picture = this.pictureAspects()[number] ?? frame;
    return picture > frame
      ? { cropX: (1 - frame / picture) / 2, cropY: 0 }
      : { cropX: 0, cropY: (1 - picture / frame) / 2 };
  }

  private pictureKey(scene: StoryScene): string {
    return this.keyOf(String(scene.number), scene.imageSource, scene.imageName);
  }

  /** Identifies one version of a picture: its id, how often it was replaced here, and what the server says it is. */
  private keyOf(id: string, source: string | null | undefined, name: string | null | undefined): string {
    return `${id}:${this.versions.get(id) ?? 0}:${source ?? ''}:${name ?? ''}`;
  }

  private bump(id: string): void {
    this.versions.set(id, (this.versions.get(id) ?? 0) + 1);
  }

  async attach(scene: DraftScene, file: File | undefined): Promise<void> {
    if (!file || scene.number === 0) return;
    const problem = pictureProblem(file);
    if (problem) {
      this.error.set(problem);
      return;
    }

    this.sending.set(scene.number);
    try {
      await this.upload(scene.number, file);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_picture_could_not_be_added'));
    } finally {
      this.sending.set(null);
    }
  }

  async detach(scene: DraftScene): Promise<void> {
    if (scene.number === 0) return;
    this.sending.set(scene.number);
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.removeImage(this.run().id, scene.number)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_picture_could_not_be_removed'));
    } finally {
      this.sending.set(null);
    }
  }

  /**
   * Several pictures at once - the whole set from an image tool. A file named by its scene (01.png, scene-3.jpg) goes to
   * that scene; otherwise the files go to the scenes in file-name order. A scene's further pictures (01-2.png) go after
   * its own, in order, and thumbnail.png becomes the thumbnail.
   */
  async attachMany(files: File[]): Promise<void> {
    const refused = files.map(pictureProblem).find((problem) => problem !== null);
    if (refused) {
      this.error.set(refused);
      return;
    }

    const thumbnail = files.find((file) => isThumbnailFile(file.name));
    const shotFiles = files
      .filter((file) => file !== thumbnail && shotOf(file.name) !== null)
      .map((file) => ({ file, ...shotOf(file.name)! }))
      .sort((a, b) => a.scene - b.scene || a.picture - b.picture);
    const sceneFiles = files.filter((file) => file !== thumbnail && shotOf(file.name) === null);

    const scenes = this.draft();
    const { byNumber, slots } = matchPictures(sceneFiles.map((file) => file.name), scenes.length);
    // A scene added here and not saved yet has no number on the server, so nothing can be attached to it.
    const plan = sceneFiles
      .map((file, at) => ({ file, position: slots[at] }))
      .filter((item) => item.position >= 0 && scenes[item.position].number > 0)
      .sort((a, b) => a.position - b.position);
    // Further pictures need the words saved, so the server's numbering of each scene's pictures is the one on screen.
    const shots = this.dirty() ? [] : shotFiles.filter((item) => scenes[item.scene - 1]?.number > 0);

    this.sending.set(0);
    let added = 0;
    try {
      for (const item of plan) {
        await this.upload(scenes[item.position].number, item.file);
        added++;
      }
      // A picture numbered past the scene's last goes on after it, so 01-4.png with no 01-3.png still lands.
      const counts = new Map((this.run().script?.scenes ?? []).map((scene) => [scene.number, scene.shots?.length ?? 0]));
      for (const item of shots) {
        const number = scenes[item.scene - 1].number;
        const count = counts.get(number) ?? 0;
        const picture = Math.min(item.picture, count + 2);
        await this.uploadShot(number, picture, item.file);
        if (picture === count + 2) counts.set(number, count + 1);
        added++;
      }
      if (thumbnail) {
        await this.uploadThumbnail(thumbnail);
        added++;
      }
      const skipped = files.length - added;
      const where = byNumber ? 'by the number in each file name' : 'in file-name order';
      const why = this.dirty() && shotFiles.length > 0 ? ' Save your changes, then add the scenes\' further pictures (01-2.png …).' : '';
      this.status.showNotice(`Added ${added} picture${added === 1 ? '' : 's'} ${where}.${skipped > 0 ? ` ${skipped} had no place to go, so they were left out.` : ''}${why}`);
    } catch (failure: unknown) {
      this.error.set(`${failure instanceof ApiFailure ? failure.message : 'A picture could not be added.'}${added > 0 ? ` (${added} were added before it.)` : ''}`);
    } finally {
      this.sending.set(null);
    }
  }

  private async upload(number: number, file: File): Promise<void> {
    const updated = await this.enqueue(() => firstValueFrom(this.stories.attachImage(this.run().id, number, file)));
    this.bump(String(number));
    this.runChange.emit(updated);
  }

  onPicked(scene: DraftScene, event: Event): void {
    const input = event.target as HTMLInputElement;
    void this.attach(scene, input.files?.[0]);
    input.value = '';
  }

  onPickedMany(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length > 0) void this.attachMany(files);
  }

  // ------------------------------------------------------------------------------------------------ further pictures

  /** The server's record of a scene's further picture, by the number it gave it; null for one added here and not saved. */
  shotOn(number: number, picture: number): StoryShot | null {
    return picture > 0 ? (this.byNumber().get(number)?.shots?.find((shot) => shot.picture === picture) ?? null) : null;
  }

  shotPictureOf(number: number, picture: number): string | null {
    const shot = this.shotOn(number, picture);
    return shot?.hasImage ? (this.pictures()[this.keyOf(`${number}.${picture}`, shot.imageSource, shot.imageName)] ?? null) : null;
  }

  shotNote(number: number, picture: number): string {
    const shot = this.shotOn(number, picture);
    return shot?.hasImage ? sourceNote(shot.imageSource, shot.imageName) : '';
  }

  shotFile(index: number, at: number): string {
    return shotFileName(index, this.draft().length, at + 2);
  }

  /** A prompt for one more picture, to write now and save; its picture is added after saving. */
  addShot(scene: DraftScene): void {
    if (scene.shots.length >= MAX_SHOTS) return;
    scene.shots = [...scene.shots, { key: ++this.nextKey, picture: 0, prompt: '' }];
    this.touch();
  }

  removeShot(scene: DraftScene, shot: DraftShot): void {
    if (this.shotOn(scene.number, shot.picture)?.hasImage) {
      this.pendingRemove.set({
        kind: 'shot',
        scene,
        shot,
        message: this.t('studio.storyScriptEditor.remove_this_picture_from_the_scene'),
      });
      return;
    }
    scene.shots = scene.shots.filter((s) => s !== shot);
    this.touch();
  }

  moveShot(scene: DraftScene, index: number, by: -1 | 1): void {
    const to = index + by;
    if (to < 0 || to >= scene.shots.length) return;
    const next = [...scene.shots];
    [next[index], next[to]] = [next[to], next[index]];
    scene.shots = next;
    this.touch();
  }

  /**
   * Puts a picture on a further picture of a scene - `picture` 0 adds a new one after the last. Pictures go up the moment
   * they are chosen, so this waits for the words to be saved: the server numbers the scene's pictures as it has them.
   */
  async attachShot(scene: DraftScene, picture: number, file: File | undefined): Promise<void> {
    if (!file || scene.number === 0 || this.dirty()) return;
    const problem = pictureProblem(file);
    if (problem) {
      this.error.set(problem);
      return;
    }

    const at = picture > 0 ? picture : (this.byNumber().get(scene.number)?.shots?.length ?? 0) + 2;
    this.sendingShot.set(`${scene.number}.${picture}`);
    try {
      await this.uploadShot(scene.number, at, file);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_picture_could_not_be_added'));
    } finally {
      this.sendingShot.set(null);
    }
  }

  async detachShot(scene: DraftScene, shot: DraftShot): Promise<void> {
    if (scene.number === 0 || shot.picture === 0 || this.dirty()) return;
    this.sendingShot.set(`${scene.number}.${shot.picture}`);
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.removeShot(this.run().id, scene.number, shot.picture)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_picture_could_not_be_removed'));
    } finally {
      this.sendingShot.set(null);
    }
  }

  private async uploadShot(number: number, picture: number, file: File): Promise<StoryRun> {
    const updated = await this.enqueue(() => firstValueFrom(this.stories.attachShot(this.run().id, number, picture, file)));
    this.bump(`${number}.${picture}`);
    this.runChange.emit(updated);
    return updated;
  }

  onPickedShot(scene: DraftScene, picture: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    void this.attachShot(scene, picture, input.files?.[0]);
    input.value = '';
  }

  async copyShotPrompt(scene: DraftScene, index: number, shot: DraftShot, at: number): Promise<void> {
    const style = this.run().options.imageStyle?.trim();
    const context = this.context(scene);
    const parts = [
      context ? `What happens: ${context}` : '',
      shot.prompt.trim(),
      style ? `Style: ${style}` : '',
      `${this.vertical() ? '9:16 vertical' : '16:9 wide'}. Save as ${this.shotFile(index, at)}.png`,
    ];
    await this.flash(`p${shot.key}`, parts.filter(Boolean).join('\n\n'), this.t('studio.storyScriptEditor.picture_of_scene_is_copied', [at + 2, index + 1]));
  }

  // ------------------------------------------------------------------------------------------------ the thumbnail

  thumbnailPicture(): string | null {
    const script = this.run().script;
    return script?.hasThumbnail ? (this.pictures()[this.keyOf('thumb', script.thumbnailSource, script.thumbnailName)] ?? null) : null;
  }

  hasThumbnail(): boolean {
    return this.run().script?.hasThumbnail ?? false;
  }

  thumbnailNote(): string {
    const script = this.run().script;
    return script?.hasThumbnail ? sourceNote(script.thumbnailSource ?? null, script.thumbnailName ?? null) : '';
  }

  async attachThumbnail(file: File | undefined): Promise<void> {
    if (!file) return;
    const problem = pictureProblem(file);
    if (problem) {
      this.error.set(problem);
      return;
    }

    this.sendingShot.set('thumb');
    try {
      await this.uploadThumbnail(file);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_thumbnail_could_not_be_added'));
    } finally {
      this.sendingShot.set(null);
    }
  }

  async detachThumbnail(): Promise<void> {
    this.sendingShot.set('thumb');
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.removeThumbnail(this.run().id)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.the_thumbnail_could_not_be_removed'));
    } finally {
      this.sendingShot.set(null);
    }
  }

  private async uploadThumbnail(file: File): Promise<void> {
    const updated = await this.enqueue(() => firstValueFrom(this.stories.attachThumbnail(this.run().id, file)));
    this.bump('thumb');
    this.runChange.emit(updated);
  }

  onPickedThumbnail(event: Event): void {
    const input = event.target as HTMLInputElement;
    void this.attachThumbnail(input.files?.[0]);
    input.value = '';
  }

  async copyThumbnailPrompt(): Promise<void> {
    const style = this.run().options.imageStyle?.trim();
    const parts = [
      this.meta().thumbnailPrompt.trim(),
      style ? `Style: ${style}` : '',
      `16:9 wide (landscape), a YouTube thumbnail. No words or letters. Save as ${THUMBNAIL_FILE}.png`,
    ];
    await this.flash('thumb', parts.filter(Boolean).join('\n\n'), this.t('studio.storyScriptEditor.the_thumbnail_prompt_is_copied'));
  }

  // ------------------------------------------------------------------------------------------------ moving clips

  hasClip(number: number): boolean {
    return this.byNumber().get(number)?.hasVideo ?? false;
  }

  clipName(number: number): string {
    return this.byNumber().get(number)?.videoName ?? '';
  }

  /** A character speaks in the scene, so its animation moves their lips. */
  speaks(number: number): boolean {
    return this.byNumber().get(number)?.speaks ?? false;
  }

  /** What the video engine is asked for this scene, as the server composes it from the saved script. */
  animationPrompt(number: number): string | null {
    return this.byNumber().get(number)?.animationPrompt ?? null;
  }

  async copyAnimationPrompt(scene: DraftScene, prompt: string): Promise<void> {
    const shape = this.vertical() ? '9:16 vertical' : '16:9 wide';
    await this.flash(`a${scene.key}`, `${prompt}\n\n8 seconds, ${shape}. Start from the attached picture.`, this.t('studio.storyScriptEditor.the_animation_prompt_is_copied'));
  }

  async attachClip(scene: DraftScene, file: File | undefined): Promise<void> {
    if (!file || scene.number === 0) return;
    const problem = clipProblem(file);
    if (problem) {
      this.error.set(problem);
      return;
    }

    this.sending.set(scene.number);
    try {
      await this.uploadClip(scene.number, file);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_clip_could_not_be_added'));
    } finally {
      this.sending.set(null);
    }
  }

  async detachClip(scene: DraftScene): Promise<void> {
    if (scene.number === 0) return;
    this.sending.set(scene.number);
    try {
      const updated = await this.enqueue(() => firstValueFrom(this.stories.removeVideo(this.run().id, scene.number)));
      this.runChange.emit(updated);
    } catch (failure: unknown) {
      this.error.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyScriptEditor.that_clip_could_not_be_removed'));
    } finally {
      this.sending.set(null);
    }
  }

  /** Every clip at once, matched to scenes the same way as pictures: 01.mp4 to scene 1, otherwise in file-name order. */
  async attachManyClips(files: File[]): Promise<void> {
    const refused = files.map(clipProblem).find((problem) => problem !== null);
    if (refused) {
      this.error.set(refused);
      return;
    }

    const scenes = this.draft();
    const { byNumber, slots } = matchPictures(files.map((file) => file.name), scenes.length);
    const plan = files
      .map((file, at) => ({ file, position: slots[at] }))
      .filter((item) => item.position >= 0 && scenes[item.position].number > 0)
      .sort((a, b) => a.position - b.position);

    this.sending.set(0);
    let added = 0;
    try {
      for (const item of plan) {
        await this.uploadClip(scenes[item.position].number, item.file);
        added++;
      }
      const skipped = files.length - plan.length;
      const where = byNumber ? 'by the number in each file name' : 'in file-name order';
      this.status.showNotice(`Added ${added} clip${added === 1 ? '' : 's'} ${where}.${skipped > 0 ? ` ${skipped} had no scene to go to, so they were left out.` : ''}`);
    } catch (failure: unknown) {
      this.error.set(`${failure instanceof ApiFailure ? failure.message : 'A clip could not be added.'}${added > 0 ? ` (${added} were added before it.)` : ''}`);
    } finally {
      this.sending.set(null);
    }
  }

  private async uploadClip(number: number, file: File): Promise<void> {
    const updated = await this.enqueue(() => firstValueFrom(this.stories.attachVideo(this.run().id, number, file)));
    this.runChange.emit(updated);
  }

  onPickedClip(scene: DraftScene, event: Event): void {
    const input = event.target as HTMLInputElement;
    void this.attachClip(scene, input.files?.[0]);
    input.value = '';
  }

  onPickedManyClips(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length > 0) void this.attachManyClips(files);
  }

  /** Every picture the server has for the story, with what fetches it: the scenes', their further ones, the thumbnail. */
  private wantedPictures(run: StoryRun): { id: string; key: string; fetch: () => Promise<Blob> }[] {
    const wanted: { id: string; key: string; fetch: () => Promise<Blob> }[] = [];
    for (const scene of run.script?.scenes ?? []) {
      if (scene.hasImage) {
        wanted.push({ id: String(scene.number), key: this.pictureKey(scene), fetch: () => lastValueFrom(this.stories.sceneImage(run.id, scene.number)) });
      }
      for (const shot of scene.shots ?? []) {
        if (!shot.hasImage) continue;
        const id = `${scene.number}.${shot.picture}`;
        wanted.push({ id, key: this.keyOf(id, shot.imageSource, shot.imageName), fetch: () => lastValueFrom(this.stories.shotImage(run.id, scene.number, shot.picture)) });
      }
    }
    if (run.script?.hasThumbnail) {
      wanted.push({ id: 'thumb', key: this.keyOf('thumb', run.script.thumbnailSource, run.script.thumbnailName), fetch: () => lastValueFrom(this.stories.thumbnailImage(run.id)) });
    }
    return wanted;
  }

  /** Fetches the pictures the server has, one at a time, as they appear. A picture that will not load is not asked for again. */
  private async loadPictures(): Promise<void> {
    if (this.loadingPictures) return;
    this.loadingPictures = true;
    try {
      for (;;) {
        const wanted = this.wantedPictures(this.run()).find((item) => !this.pictures()[item.key] && !this.failed.has(item.key));
        if (!wanted) break;

        try {
          const blob = await wanted.fetch();
          this.pictures.update((all) => {
            // A replaced picture's old copy is no longer shown anywhere.
            const stale = Object.keys(all).filter((k) => k.startsWith(`${wanted.id}:`));
            stale.forEach((k) => URL.revokeObjectURL(all[k]));
            const kept = Object.fromEntries(Object.entries(all).filter(([k]) => !stale.includes(k)));
            return { ...kept, [wanted.key]: URL.createObjectURL(blob) };
          });
        } catch {
          this.failed.add(wanted.key);
        }
      }
    } finally {
      this.loadingPictures = false;
    }
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(job, job);
    this.queue = next.catch(() => undefined);
    return next;
  }

  // ------------------------------------------------------------------------------------------------ prompts

  async copyPrompts(): Promise<void> {
    const run = this.run();
    const meta = this.meta();
    const title = meta.title || run.title;
    const text = picturePrompts(
      meta.titleEnglish.trim() ? `${title} (${meta.titleEnglish.trim()})` : title,
      meta.summary,
      this.draft().map((scene) => ({
        headline: scene.headline, imagePrompt: scene.imagePrompt, context: this.context(scene), shots: scene.shots.map((shot) => shot.prompt),
      })),
      run.options.imageStyle,
      this.vertical(),
      meta.thumbnailPrompt,
    );
    await this.flash('all', text, this.t('studio.storyScriptEditor.the_picture_prompts_are_copied_numbered'));
  }

  async copyClipPrompts(): Promise<void> {
    const run = this.run();
    const meta = this.meta();
    const title = meta.title || run.title;
    const text = clipPrompts(
      meta.titleEnglish.trim() ? `${title} (${meta.titleEnglish.trim()})` : title,
      meta.summary,
      this.draft().map((scene) => ({
        headline: scene.headline, videoPrompt: scene.videoPrompt, imagePrompt: scene.imagePrompt,
        context: this.context(scene), seconds: this.seconds(scene),
      })),
      run.options.imageStyle,
      this.vertical(),
      run.brief.voicing === 'CharactersOnly',
    );
    await this.flash('clips', text, this.t('studio.storyScriptEditor.the_video_clip_prompts_are_copied'));
  }

  async copyClipPrompt(scene: DraftScene, index: number): Promise<void> {
    const style = this.run().options.imageStyle?.trim();
    const parts = [
      scene.imagePrompt.trim() ? `Shot: ${scene.imagePrompt.trim()}` : '',
      `Motion: ${scene.videoPrompt.trim() || (this.run().brief.voicing === 'CharactersOnly' ? 'characters act and react expressively' : 'a gentle, slow push in; light and cloth move softly')}`,
      style ? `Look: ${style}` : '',
      `8 seconds, ${this.vertical() ? '9:16 vertical' : '16:9 wide'}, no speech, no words or letters. Save as ${this.fileName(index)}.mp4`,
    ];
    await this.flash(`v${scene.key}`, parts.filter(Boolean).join('\n\n'), this.t('studio.storyScriptEditor.scene_s_clip_prompt_is_copied', [index + 1]));
  }

  async copyPrompt(scene: DraftScene, index: number): Promise<void> {
    const style = this.run().options.imageStyle?.trim();
    const context = this.context(scene);
    const parts = [
      context ? `What happens: ${context}` : '',
      scene.imagePrompt.trim(),
      style ? `Style: ${style}` : '',
      `${this.vertical() ? '9:16 vertical' : '16:9 wide'}. Save as ${this.fileName(index)}.png`,
    ];
    await this.flash(`s${scene.key}`, parts.filter(Boolean).join('\n\n'), this.t('studio.storyScriptEditor.scene_s_prompt_is_copied', [index + 1]));
  }

  /** What happens in a scene, in words an image tool reads: the English meaning, or the narration of an English story. */
  private context(scene: DraftScene): string | null {
    const text = scene.english.trim() || (this.run().brief.language === 'en' ? scene.narration.trim() : '');
    return text || null;
  }

  /** Closing or reloading the tab with words not yet saved asks first, as the browser allows. */
  onLeave(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  private async flash(id: string, text: string, notice: string): Promise<void> {
    if (!text.trim()) return;
    if (await copyText(text)) {
      this.status.showNotice(notice);
      this.copied.set(id);
      setTimeout(() => this.copied.update((current) => (current === id ? null : current)), 1800);
    } else {
      this.error.set(this.t('studio.storyScriptEditor.the_browser_did_not_allow_copying'));
    }
  }
}

/** Where a picture came from, in a few words. The server names the image engine that drew one by its provider id. */
function sourceNote(source: string | null, name: string | null): string {
  switch (source) {
    case 'upload': return name ? `Yours · ${name}` : 'Your picture';
    case 'placeholder': return 'A plain background, because no picture was attached';
    case null: case '': return '';
    default: return `Drawn by the AI image engine (${source})`;
  }
}

/** Identifies the words of a script - not its pictures or narration files - so the editor knows when they changed under it. */
function signatureOf(script: StoryScript | null): string {
  if (!script) return '';
  return JSON.stringify([
    script.title, script.titleEnglish, script.summary, script.musicQuery, script.writtenBy,
    script.scenes.map((scene) => [
      scene.number, scene.headline, scene.narration, scene.english, scene.basis, scene.imagePrompt, scene.videoPrompt ?? null,
      scene.sources.map((source) => [source.textId, source.ref, source.note, source.check]),
      (scene.shots ?? []).map((shot) => [shot.picture, shot.imagePrompt]),
    ]),
    script.thumbnailPrompt ?? null,
  ]);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Math.round(value * 10000) / 10000));
}
