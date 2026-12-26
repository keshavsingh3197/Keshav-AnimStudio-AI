import { Component, ElementRef, HostListener, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { omitKeys } from '../../../../shared/omit-keys';
import { DecimalPipe } from '@angular/common';
import { ClipFit, ExportQuality, ImageCameraMotion, TRANSITIONS } from '../../../../core/models/api.models';
import { PhotoStorySlide, StudioStateService, photoStoryCelebrationId } from '../../services/studio-state.service';
import { CelebrationKind, celebrationOption } from '../../services/celebration';
import { CelebrationCue, CelebrationLayerComponent } from '../celebration/celebration-layer.component';
import { CelebrationTilesComponent } from '../celebration/celebration-tiles.component';
import {
  CinematicImage, DEFAULT_CINEMATIC, IMAGE_LOOKS, IMAGE_MOTIONS, IMAGE_MOTION_MAX, IMAGE_MOTION_MIN,
  autoMotion, cameraTransform, cinemaBarPercent, lookFilter,
} from '../../services/cinematic-image';
import {
  CAPTION_MAX_CHARS, SLIDE_MAX_SECONDS, SLIDE_MIN_SECONDS, STORY_PRESETS, StoryPreset,
  byDate, byName, evenDurations, fitDurations, formatRunTime, moveItem, shuffled,
} from './photo-story-logic';
import { StudioEnglishTextPipe, StudioTextPipe, ui, uiMark } from '../../i18n/studio-text.pipe';

interface StoryFormat { id: string; label: string; width: number; height: number }

const FORMATS: readonly StoryFormat[] = [
  { id: '16:9', label: uiMark('16:9 YouTube'), width: 1920, height: 1080 },
  { id: '9:16', label: uiMark('9:16 Shorts / Reels'), width: 1080, height: 1920 },
  { id: '1:1', label: uiMark('1:1 Square'), width: 1080, height: 1080 },
];

type StoryStep = 'photos' | 'style' | 'timing' | 'create';

/** Which library pictures show: every one, those not in the story yet, or those already in it. */
type LibraryFilter = 'all' | 'unused' | 'used';
type LibrarySort = 'newest' | 'oldest' | 'name';
type LibrarySize = 's' | 'm' | 'l';

const LIBRARY_PREFS_KEY = 'animstudio.photoStory.library';

const STEPS: readonly { id: StoryStep; label: string }[] = [
  { id: 'photos', label: uiMark('Photos') },
  { id: 'style', label: uiMark('Style') },
  { id: 'timing', label: uiMark('Music & timing') },
  { id: 'create', label: uiMark('Create') },
];

/** A slide in the builder; the id lets the same picture appear twice. */
interface Slide extends PhotoStorySlide { id: string }

/** Most pictures one story takes, as the builder has always opened with. */
const MAX_SLIDES = 40;
const UNDO_DEPTH = 30;

let nextSlideId = 0;

/**
 * Photo Story: a video made from stills. Every picture becomes a shot with its own camera
 * move, grade and lens finish; the preview runs the same motion formulas the export does.
 * The four steps only change which settings the right-hand panel shows - the filmstrip and
 * the preview stay put, so the story can be judged while any of it is changed.
 */
@Component({
  selector: 'app-photo-story',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, FormsModule, DecimalPipe, CelebrationTilesComponent, CelebrationLayerComponent],
  templateUrl: './photo-story.component.html',
  styleUrl: './photo-story.component.css',
})
export class PhotoStoryComponent implements OnDestroy {
  readonly state = inject(StudioStateService);

  readonly motions = IMAGE_MOTIONS;
  readonly looks = IMAGE_LOOKS;
  readonly formats = FORMATS;
  readonly transitions = TRANSITIONS;
  readonly presets = STORY_PRESETS;
  readonly steps = STEPS;
  readonly minIntensity = IMAGE_MOTION_MIN;
  readonly maxIntensity = IMAGE_MOTION_MAX;
  readonly minSeconds = SLIDE_MIN_SECONDS;
  readonly maxSeconds = SLIDE_MAX_SECONDS;
  readonly captionMax = CAPTION_MAX_CHARS;
  readonly runTime = formatRunTime;
  readonly Math = Math;

  readonly step = signal<StoryStep>('photos');
  readonly stepIndex = computed(() => STEPS.findIndex((s) => s.id === this.step()));

  readonly slides = signal<Slide[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => this.slides().find((s) => s.id === this.selectedId()) ?? null);
  readonly selectedIndex = computed(() => this.slides().findIndex((s) => s.id === this.selectedId()));

  /** Shots ticked for a bulk action; when none are, bulk actions take every shot. */
  readonly checked = signal<ReadonlySet<string>>(new Set());
  readonly checkedCount = computed(() => this.slides().filter((s) => this.checked().has(s.id)).length);
  readonly bulkLabel = computed(() => (this.checkedCount() > 0 ? ui('{0} selected', this.checkedCount()) : ui('all shots')));

  /** The preset last applied to the whole story; cleared by a by-hand style change. */
  readonly presetId = signal<string | null>(null);
  readonly presetLabel = computed(() => STORY_PRESETS.find((p) => p.id === this.presetId())?.label ?? null);

  readonly name = signal('Photo story');
  readonly formatId = signal('16:9');
  readonly format = computed(() => FORMATS.find((f) => f.id === this.formatId()) ?? FORMATS[0]);
  readonly fit = signal<ClipFit>('Cover');
  readonly quality = signal<ExportQuality>('High');
  readonly transitionSeconds = signal(1);
  readonly includeMusic = signal(true);
  readonly watermark = signal(false);
  readonly outro = signal(false);

  /** The export lengthens each still by its transitions' overlap, so the sum is the length. */
  readonly totalSeconds = computed(() => Math.round(this.slides().reduce((sum, s) => sum + s.seconds, 0) * 10) / 10);
  readonly barPercent = computed(() => cinemaBarPercent(this.format().width, this.format().height));
  readonly captionCount = computed(() => this.slides().filter((s) => (s.caption ?? '').trim()).length);
  readonly celebrationCount = computed(() => this.slides().filter((s) => s.celebration).length);

  // --- library ---

  readonly libQuery = signal('');
  readonly libFilter = signal<LibraryFilter>('all');
  readonly libSort = signal<LibrarySort>('newest');
  readonly libSize = signal<LibrarySize>('m');
  /** How many times each picture is in the story, for the badge on its tile. */
  readonly useCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const s of this.slides()) counts.set(s.assetId, (counts.get(s.assetId) ?? 0) + 1);
    return counts;
  });
  readonly unusedCount = computed(() => this.state.frameImageCandidates().filter((c) => !this.useCounts().has(c.id)).length);
  /** The library as the filter, search and sort show it. */
  readonly libraryItems = computed(() => {
    const words = this.libQuery().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filter = this.libFilter();
    const used = this.useCounts();
    const added = new Map<string, number>();
    for (const c of this.state.studio()?.clips ?? []) {
      const t = c.createdAt ? Date.parse(c.createdAt) : NaN;
      if (Number.isFinite(t)) added.set(c.id, t);
    }
    const list = this.state.frameImageCandidates().filter((c) => {
      if (filter === 'unused' && used.has(c.id)) return false;
      if (filter === 'used' && !used.has(c.id)) return false;
      const name = c.name.toLowerCase();
      return words.every((w) => name.includes(w));
    });
    const sort = this.libSort();
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    // Library order is upload order; pictures with a known date sort by it.
    const withIndex = list.map((c, i) => ({ c, t: added.get(c.id) ?? i }));
    withIndex.sort((a, b) => (sort === 'newest' ? b.t - a.t : a.t - b.t));
    return withIndex.map((x) => x.c);
  });
  /** Pictures the library shows that are not in the story yet. */
  readonly shownUnused = computed(() => this.libraryItems().filter((c) => !this.useCounts().has(c.id)).length);
  readonly maxSlides = MAX_SLIDES;
  /** Ctrl/Shift-picked library pictures, to add together in the order picked. */
  readonly libPicked = signal<string[]>([]);

  // --- music & timing ---

  readonly musicSeconds = this.state.photoStoryMusicSeconds;
  /** Target for "fit to length"; starts at the music's length, else the story's own. */
  readonly targetSeconds = signal(30);
  /** Fit keeps each shot's share of the story; off, every shot gets the same time. */
  readonly keepShares = signal(true);
  /** Value for "set every shot to". */
  readonly bulkSeconds = signal(5);
  /** Story minus music: positive runs past the music, negative stops before it ends. */
  readonly musicGap = computed(() => {
    const music = this.musicSeconds();
    return music === null ? null : Math.round((this.totalSeconds() - music) * 10) / 10;
  });

  /** Preview: which slide is on screen and how far through it. */
  readonly playing = signal(false);
  readonly previewIndex = signal(0);
  readonly previewTransform = signal('none');
  readonly previewProgress = signal(0);
  /** Elapsed story time while the whole story plays. */
  readonly previewClock = signal(0);
  /** A move the pointer rests on, tried out on the selected shot without applying it. */
  readonly tryMotion = signal<ImageCameraMotion | null>(null);
  readonly tryLabel = computed(() => IMAGE_MOTIONS.find((m) => m.id === this.tryMotion())?.label ?? '');
  private raf = 0;
  private playStart = 0;

  // --- drag to reorder ---

  /** The shot being dragged inside the filmstrip, or a library picture being dragged in. */
  private dragSlideId: string | null = null;
  private dragAsset: { id: string; name: string } | null = null;
  /** Where a drop would land, as an insertion index; null when nothing is over the strip. */
  readonly dropIndex = signal<number | null>(null);
  readonly fileOver = signal(false);

  /** Polite screen-reader announcement for moves that are otherwise only visual. */
  readonly announce = signal('');

  private undoStack: Slide[][] = [];
  readonly canUndo = signal(false);

  @ViewChild('frame') frame?: ElementRef<HTMLDivElement>;
  @ViewChild('strip') strip?: ElementRef<HTMLElement>;
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly previewSlide = computed(() => {
    const list = this.slides();
    if (this.playing()) return list[this.previewIndex()] ?? null;
    return this.selected() ?? list[0] ?? null;
  });

  constructor() {
    this.readLibraryPrefs();
    // Start from the pictures already on the timeline, else every picture in the project.
    const onTimeline = this.state.timelineItems()
      .filter((it) => it.type === 'image')
      .sort((a, b) => a.startTime - b.startTime)
      .map((it) => ({ id: it.src, name: it.name ?? 'Picture', seconds: it.duration }));
    const start = onTimeline.length > 0
      ? onTimeline
      : this.state.frameImageCandidates().map((c) => ({ id: c.id, name: c.name, seconds: 5 }));
    // A picture that already moves in the edit opens with that move, so both stay one shot.
    this.slides.set(start.slice(0, MAX_SLIDES).map((c, k) => this.newSlide(c.id, c.name, c.seconds, k, this.state.shotOfPicture(c.id))));
    this.selectedId.set(this.slides()[0]?.id ?? null);
    const music = this.musicSeconds();
    this.targetSeconds.set(music ?? Math.max(SLIDE_MIN_SECONDS, this.totalSeconds() || 30));
    this.loop();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
  }

  @HostListener('document:keydown.escape')
  close(): void {
    this.state.photoStoryOpen.set(false);
  }

  // --- steps ---

  goTo(step: StoryStep): void {
    this.step.set(step);
  }

  nextStep(by: 1 | -1): void {
    const at = Math.min(STEPS.length - 1, Math.max(0, this.stepIndex() + by));
    this.step.set(STEPS[at].id);
  }

  /** The short status each step shows in the header. */
  stepSummary(step: StoryStep): string {
    switch (step) {
      case 'photos': return ui('{0} photo{1}', this.slides().length, this.slides().length === 1 ? '' : 's');
      case 'style': return this.presetLabel() ?? ui('Custom');
      case 'timing': return formatRunTime(this.totalSeconds());
      default: return this.format().id;
    }
  }

  // --- slides ---

  private newSlide(assetId: string, name: string, seconds: number, index: number, shot: CinematicImage | null = null): Slide {
    return {
      id: `s${++nextSlideId}`,
      assetId, name,
      seconds: Math.min(SLIDE_MAX_SECONDS, Math.max(SLIDE_MIN_SECONDS, Math.round((seconds || 5) * 10) / 10)),
      cinematic: shot ? { ...shot } : { ...DEFAULT_CINEMATIC, motion: autoMotion(index) },
      transition: 'Fade',
      caption: '',
      celebration: null,
    };
  }

  /** Keeps the story as it was before a change, so Undo can put it back. */
  private remember(): void {
    this.undoStack.push(this.slides());
    if (this.undoStack.length > UNDO_DEPTH) this.undoStack.shift();
    this.canUndo.set(true);
  }

  undo(): void {
    const prev = this.undoStack.pop();
    this.canUndo.set(this.undoStack.length > 0);
    if (!prev) return;
    this.slides.set(prev);
    if (!prev.some((s) => s.id === this.selectedId())) this.selectedId.set(prev[0]?.id ?? null);
    this.pruneChecked();
    this.say(ui('Undone.'));
  }

  isInStory(assetId: string): boolean {
    return this.slides().some((s) => s.assetId === assetId);
  }

  /** Adds a picture at `at` (the end by default); false when the story is full. */
  addPicture(assetId: string, name: string, at: number = this.slides().length): boolean {
    if (this.slides().length >= MAX_SLIDES) {
      this.state.status.notify([ui('A photo story holds up to {0} pictures.', MAX_SLIDES)]);
      return false;
    }
    this.remember();
    const slide = this.newSlide(assetId, name, this.selected()?.seconds ?? 5, this.slides().length);
    this.slides.update((list) => [...list.slice(0, at), slide, ...list.slice(at)]);
    this.selectedId.set(slide.id);
    this.say(ui('Added {0} as shot {1}.', name, Math.min(at, this.slides().length - 1) + 1));
    return true;
  }

  useCount(assetId: string): number {
    return this.useCounts().get(assetId) ?? 0;
  }

  /** Every picture the library shows that is not yet in the story, in the order shown. */
  addAllUnused(): void {
    const unused = this.libraryItems().filter((c) => !this.isInStory(c.id));
    const room = MAX_SLIDES - this.slides().length;
    if (unused.length === 0 || room <= 0) return;
    this.remember();
    const base = this.slides().length;
    const added = unused.slice(0, room).map((c, k) => this.newSlide(c.id, c.name, 5, base + k));
    this.slides.update((list) => [...list, ...added]);
    this.selectedId.set(this.selectedId() ?? added[0].id);
    this.say(ui('Added {0} picture(s).', added.length));
  }

  duplicate(id: string): void {
    const at = this.slides().findIndex((s) => s.id === id);
    const from = this.slides()[at];
    if (!from || this.slides().length >= MAX_SLIDES) return;
    this.remember();
    const copy: Slide = { ...from, id: `s${++nextSlideId}`, cinematic: { ...from.cinematic } };
    this.slides.update((list) => [...list.slice(0, at + 1), copy, ...list.slice(at + 1)]);
    this.selectedId.set(copy.id);
  }

  remove(id: string): void {
    this.removeMany(new Set([id]));
  }

  removeChecked(): void {
    if (this.checkedCount() > 0) this.removeMany(this.checked());
  }

  private removeMany(ids: ReadonlySet<string>): void {
    const list = this.slides();
    if (!list.some((s) => ids.has(s.id))) return;
    this.remember();
    const at = list.findIndex((s) => ids.has(s.id));
    const rest = list.filter((s) => !ids.has(s.id));
    this.slides.set(rest);
    if (this.selectedId() !== null && ids.has(this.selectedId()!)) this.selectedId.set(rest[Math.min(at, rest.length - 1)]?.id ?? null);
    this.pruneChecked();
    this.say(ui('Removed {0} shot(s). {1} left.', list.length - rest.length, rest.length));
  }

  move(id: string, by: -1 | 1): void {
    const at = this.slides().findIndex((s) => s.id === id);
    const to = at + by;
    if (at < 0 || to < 0 || to >= this.slides().length) return;
    this.remember();
    this.slides.set(moveItem(this.slides(), at, to));
    this.say(ui('Moved to position {0} of {1}.', to + 1, this.slides().length));
  }

  select(id: string): void {
    this.stop();
    this.selectedId.set(id);
    this.playStart = performance.now();
  }

  /** Click on a filmstrip shot: plain selects; Ctrl/Cmd ticks it; Shift ticks a range. */
  onShotClick(event: MouseEvent, id: string): void {
    if (event.shiftKey && this.selectedId()) {
      const list = this.slides();
      const a = list.findIndex((s) => s.id === this.selectedId());
      const b = list.findIndex((s) => s.id === id);
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const next = new Set(this.checked());
      for (let k = lo; k <= hi; k++) next.add(list[k].id);
      this.checked.set(next);
    } else if (event.ctrlKey || event.metaKey) {
      this.toggleChecked(id);
    }
    this.select(id);
  }

  toggleChecked(id: string): void {
    const next = new Set(this.checked());
    if (next.has(id)) next.delete(id); else next.add(id);
    this.checked.set(next);
  }

  checkAll(on: boolean): void {
    this.checked.set(on ? new Set(this.slides().map((s) => s.id)) : new Set());
  }

  private pruneChecked(): void {
    const ids = new Set(this.slides().map((s) => s.id));
    this.checked.set(new Set([...this.checked()].filter((id) => ids.has(id))));
  }

  /** Bulk actions work on the ticked shots, or every shot when none are ticked. */
  private isTarget(s: Slide): boolean {
    return this.checkedCount() === 0 || this.checked().has(s.id);
  }

  update(id: string, patch: Partial<Pick<Slide, 'seconds' | 'transition' | 'caption'>>): void {
    const clean = { ...patch };
    if (clean.seconds !== undefined) {
      const n = Number(clean.seconds);
      clean.seconds = Number.isFinite(n) ? Math.min(SLIDE_MAX_SECONDS, Math.max(SLIDE_MIN_SECONDS, Math.round(n * 10) / 10)) : SLIDE_MIN_SECONDS;
    }
    if (clean.caption !== undefined) clean.caption = String(clean.caption).slice(0, CAPTION_MAX_CHARS);
    this.slides.update((list) => list.map((s) => (s.id === id ? { ...s, ...clean } : s)));
  }

  updateLook(id: string, patch: Partial<CinematicImage>): void {
    this.slides.update((list) => list.map((s) => (s.id === id ? { ...s, cinematic: { ...s.cinematic, ...patch } } : s)));
    this.presetId.set(null);
    this.playStart = performance.now();
  }

  // --- library ---

  /** Plain click adds; Ctrl/Cmd (or Shift) click picks several to add together. */
  onLibraryClick(event: MouseEvent, id: string, name: string): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      this.libPicked.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
      return;
    }
    this.addPicture(id, name);
  }

  isPicked(id: string): boolean {
    return this.libPicked().includes(id);
  }

  addPicked(): void {
    const byId = new Map(this.state.frameImageCandidates().map((c) => [c.id, c] as const));
    const picked = this.libPicked().map((id) => byId.get(id)).filter((c) => c !== undefined);
    const room = MAX_SLIDES - this.slides().length;
    if (picked.length === 0) return;
    if (room <= 0) {
      this.state.status.notify([ui('A photo story holds up to {0} pictures.', MAX_SLIDES)]);
      return;
    }
    this.remember();
    const base = this.slides().length;
    const added = picked.slice(0, room).map((c, k) => this.newSlide(c.id, c.name, this.selected()?.seconds ?? 5, base + k));
    this.slides.update((list) => [...list, ...added]);
    this.selectedId.set(added[0].id);
    this.libPicked.set([]);
    this.say(ui('Added {0} picture(s).', added.length));
  }

  setLibSort(sort: LibrarySort): void {
    this.libSort.set(sort);
    this.saveLibraryPrefs();
  }

  setLibSize(size: LibrarySize): void {
    this.libSize.set(size);
    this.saveLibraryPrefs();
  }

  private readLibraryPrefs(): void {
    try {
      const p = JSON.parse(localStorage.getItem(LIBRARY_PREFS_KEY) ?? '{}') as { sort?: LibrarySort; size?: LibrarySize };
      if (p.sort === 'newest' || p.sort === 'oldest' || p.sort === 'name') this.libSort.set(p.sort);
      if (p.size === 's' || p.size === 'm' || p.size === 'l') this.libSize.set(p.size);
    } catch {
      // Storage blocked or unreadable: the defaults do.
    }
  }

  private saveLibraryPrefs(): void {
    try {
      localStorage.setItem(LIBRARY_PREFS_KEY, JSON.stringify({ sort: this.libSort(), size: this.libSize() }));
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  }

  // --- celebrations ---

  setCelebration(id: string, kind: CelebrationKind | null): void {
    this.slides.update((list) => list.map((s) => (s.id === id ? { ...s, celebration: kind } : s)));
    this.presetId.set(null);
    this.playStart = performance.now();
  }

  /** The selected shot's celebration (or none) on the target shots. */
  celebrationToAll(): void {
    const from = this.selected();
    if (!from) return;
    this.remember();
    this.slides.update((list) => list.map((s) => (this.isTarget(s) ? { ...s, celebration: from.celebration ?? null } : s)));
    this.presetId.set(null);
    this.say(from.celebration ? ui('{0} on {1}.', this.celebrationLabel(from.celebration), this.bulkLabel()) : ui('Celebrations removed from {0}.', this.bulkLabel()));
  }

  celebrationIcon(kind: string | null | undefined): string {
    return celebrationOption(kind ?? undefined)?.icon ?? '';
  }

  celebrationLabel(kind: string | null | undefined): string {
    return ui(celebrationOption(kind ?? undefined)?.label ?? 'None');
  }

  /** The previewed shot's celebration, timed to the shot as the export times it. */
  readonly previewCues = computed<CelebrationCue[]>(() => {
    const slide = this.previewSlide();
    if (!slide?.celebration) return [];
    const index = this.slides().indexOf(slide);
    return [{ id: photoStoryCelebrationId(index), kind: slide.celebration, start: 0, duration: slide.seconds,
      settings: { density: 55, size: 1, speed: 1 } }];
  });
  /** Seconds into the previewed shot, for the celebration layer. */
  private shotClock = 0;
  readonly previewClockFn = (): number => this.shotClock;

  // --- bulk order ---

  shuffle(): void {
    if (this.slides().length < 2) return;
    this.remember();
    this.slides.set(shuffled(this.slides()));
    this.say(ui('Shuffled the story.'));
  }

  reverse(): void {
    if (this.slides().length < 2) return;
    this.remember();
    this.slides.set([...this.slides()].reverse());
    this.say(ui('Reversed the story.'));
  }

  sortByName(): void {
    if (this.slides().length < 2) return;
    this.remember();
    this.slides.set(byName(this.slides()));
    this.say(ui('Sorted by file name.'));
  }

  /** Oldest first, by when each file was added to the project. */
  sortByDate(): void {
    if (this.slides().length < 2) return;
    const added = new Map<string, number>();
    for (const c of this.state.studio()?.clips ?? []) {
      const t = c.createdAt ? Date.parse(c.createdAt) : NaN;
      if (Number.isFinite(t)) added.set(c.id, t);
    }
    this.remember();
    this.slides.set(byDate(this.slides(), (s) => added.get(s.assetId) ?? null));
    this.say(added.size > 0 ? ui('Sorted by date added, oldest first.') : ui('No upload dates known; order kept.'));
  }

  // --- bulk style ---

  /** Copies the selected slide's look, finish and timing (not its move or focus) to the targets. */
  applyToAll(): void {
    const from = this.selected();
    if (!from) return;
    this.remember();
    const { look, vignette, grain, cinemaBars, intensity, easing } = from.cinematic;
    // A celebration marks a moment, so it is chosen per shot and not copied with the look.
    this.slides.update((list) => list.map((s) => (!this.isTarget(s) ? s : {
      ...s, seconds: from.seconds, transition: from.transition,
      cinematic: { ...s.cinematic, look, vignette, grain, cinemaBars, intensity, easing },
    })));
    this.presetId.set(null);
  }

  /** The selected slide's camera move (and its strength and easing) on the targets. */
  applyMoveToAll(): void {
    const from = this.selected();
    if (!from) return;
    this.remember();
    const { motion, intensity, easing } = from.cinematic;
    this.slides.update((list) => list.map((s) => (this.isTarget(s) ? { ...s, cinematic: { ...s.cinematic, motion, intensity, easing } } : s)));
    this.presetId.set(null);
    this.playStart = performance.now();
  }

  /** A different move on every slide, in an order that never repeats back to back. */
  autoCinematic(): void {
    this.remember();
    this.slides.update((list) => list.map((s, k) => ({ ...s, cinematic: { ...s.cinematic, motion: autoMotion(k) } })));
    this.presetId.set(null);
    this.playStart = performance.now();
  }

  /** Move, pace, transition and (when the preset has one) the grade, on every shot. */
  applyPreset(p: StoryPreset): void {
    if (this.slides().length === 0) return;
    this.remember();
    this.slides.update((list) => list.map((s, k) => ({
      ...s,
      seconds: p.seconds,
      transition: p.transition,
      celebration: p.celebrationAt ? p.celebrationAt(k, list.length) : s.celebration,
      cinematic: {
        ...s.cinematic,
        motion: p.motionAt(k),
        intensity: p.intensity,
        easing: p.easing,
        ...(p.look ? { look: p.look } : {}),
        vignette: p.vignette ?? false,
        grain: p.grain ?? false,
        cinemaBars: p.cinemaBars ?? false,
      },
    })));
    this.transitionSeconds.set(p.transitionSeconds);
    this.presetId.set(p.id);
    this.playStart = performance.now();
    this.say(ui('{0} style applied to {1} shots.', ui(p.label), this.slides().length));
  }

  // --- bulk timing ---

  /** Every target shot on screen for the same time. */
  setAllSeconds(): void {
    const secs = Number(this.bulkSeconds());
    if (!Number.isFinite(secs)) return;
    this.remember();
    const v = Math.min(SLIDE_MAX_SECONDS, Math.max(SLIDE_MIN_SECONDS, Math.round(secs * 10) / 10));
    this.slides.update((list) => list.map((s) => (this.isTarget(s) ? { ...s, seconds: v } : s)));
  }

  /** The selected shot's transition on every target shot. */
  applyTransitionToAll(): void {
    const from = this.selected();
    if (!from) return;
    this.remember();
    this.slides.update((list) => list.map((s) => (this.isTarget(s) ? { ...s, transition: from.transition } : s)));
  }

  /** Stretches or squeezes every shot so the story runs `target` seconds. */
  fitTo(target: number | null): void {
    const list = this.slides();
    const goal = Number(target);
    if (list.length === 0 || !Number.isFinite(goal) || goal <= 0) return;
    this.remember();
    const secs = this.keepShares() ? fitDurations(list.map((s) => s.seconds), goal) : evenDurations(list.length, goal);
    this.slides.set(list.map((s, k) => ({ ...s, seconds: secs[k] })));
    const got = this.totalSeconds();
    this.say(Math.abs(got - goal) < 0.05
      ? ui('Story now runs {0}.', formatRunTime(got))
      : ui('Closest reachable length is {0} (each shot is {1}-{2}s).', formatRunTime(got), SLIDE_MIN_SECONDS, SLIDE_MAX_SECONDS));
  }

  fitToMusic(): void {
    this.fitTo(this.musicSeconds());
  }

  // --- keyboard ---

  /**
   * Filmstrip keys: arrows pick a shot, Ctrl/Alt+arrows move it, Delete removes it (or the
   * ticked shots), Space plays, Ctrl+A ticks all, Ctrl+Z undoes. Ignored while typing.
   */
  onStripKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    const list = this.slides();
    const at = this.selectedIndex();
    const mod = event.ctrlKey || event.metaKey;
    const pick = (k: number) => {
      const s = list[Math.min(list.length - 1, Math.max(0, k))];
      if (s) { this.select(s.id); this.focusShot(s.id); }
    };

    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const by = event.key === 'ArrowLeft' ? -1 : 1;
        if ((mod || event.altKey) && at >= 0) { this.move(list[at].id, by); this.focusShot(list[at].id); }
        else pick(at + by);
        break;
      }
      case 'Home': pick(0); break;
      case 'End': pick(list.length - 1); break;
      case 'Delete':
      case 'Backspace':
        if (this.checkedCount() > 0) this.removeChecked();
        else if (at >= 0) this.remove(list[at].id);
        if (this.selectedId()) this.focusShot(this.selectedId()!);
        break;
      case ' ':
        if (this.playing()) this.stop(); else this.play();
        break;
      case 'a':
      case 'A':
        if (!mod) return;
        this.checkAll(true);
        break;
      case 'z':
      case 'Z':
        if (!mod) return;
        this.undo();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /** Keeps keyboard focus on a shot after it moves or the selection changes. */
  private focusShot(id: string): void {
    setTimeout(() => {
      const el = this.strip?.nativeElement.querySelector<HTMLElement>(`[data-shot="${CSS.escape(id)}"]`);
      el?.focus();
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  private say(text: string): void {
    // Re-set even when unchanged, so the same message is read out again.
    this.announce.set('');
    setTimeout(() => this.announce.set(text));
  }

  // --- drag & drop ---

  onShotDragStart(event: DragEvent, id: string): void {
    this.dragSlideId = id;
    this.dragAsset = null;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
    }
  }

  onLibraryDragStart(event: DragEvent, id: string, name: string): void {
    this.dragAsset = { id, name };
    this.dragSlideId = null;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('text/plain', name);
    }
  }

  onDragEnd(): void {
    this.dragSlideId = null;
    this.dragAsset = null;
    this.dropIndex.set(null);
    this.fileOver.set(false);
  }

  /** Over a shot: the drop lands before it or after it, by which half the pointer is in. */
  onShotDragOver(event: DragEvent, index: number): void {
    if (!this.acceptsDrop(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.dropIndex.set(event.clientX > box.left + box.width / 2 ? index + 1 : index);
  }

  /** Over the strip's empty space (shots stop their own dragover): the drop goes on the end. */
  onStripDragOver(event: DragEvent): void {
    if (!this.acceptsDrop(event)) return;
    event.preventDefault();
    if (this.isFileDrag(event)) this.fileOver.set(true);
    this.dropIndex.set(this.slides().length);
  }

  onStripDragLeave(event: DragEvent): void {
    const into = event.relatedTarget as Node | null;
    if (into && (event.currentTarget as HTMLElement).contains(into)) return;
    this.dropIndex.set(null);
    this.fileOver.set(false);
  }

  onStripDrop(event: DragEvent): void {
    event.preventDefault();
    const at = this.dropIndex() ?? this.slides().length;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.upload(Array.from(files), at);
    } else if (this.dragSlideId) {
      const from = this.slides().findIndex((s) => s.id === this.dragSlideId);
      // Removing the shot first shifts every later slot down by one.
      const to = at > from ? at - 1 : at;
      if (from >= 0 && to !== from) {
        this.remember();
        this.slides.set(moveItem(this.slides(), from, to));
        this.say(ui('Moved to position {0} of {1}.', to + 1, this.slides().length));
      }
    } else if (this.dragAsset) {
      this.addPicture(this.dragAsset.id, this.dragAsset.name, at);
    }
    this.onDragEnd();
  }

  /** Files dragged from the computer onto the library or the empty drop zone. */
  onFileDragOver(event: DragEvent): void {
    if (!this.isFileDrag(event)) return;
    event.preventDefault();
    this.fileOver.set(true);
  }

  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) this.upload(Array.from(files), this.slides().length);
    this.onDragEnd();
  }

  private acceptsDrop(event: DragEvent): boolean {
    return this.dragSlideId !== null || this.dragAsset !== null || this.isFileDrag(event);
  }

  private isFileDrag(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }

  // --- upload ---

  chooseFiles(): void {
    this.fileInput?.nativeElement.click();
  }

  onFilesChosen(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length > 0) this.upload(files, this.slides().length);
  }

  /** Uploads to the project library, then adds each picture to the story in order from `at`. */
  private upload(files: File[], at: number): void {
    const room = MAX_SLIDES - this.slides().length;
    if (room <= 0) {
      this.state.status.notify([ui('A photo story holds up to {0} pictures.', MAX_SLIDES)]);
      return;
    }
    let next = at;
    this.state.uploadPhotoStoryPictures(files.slice(0, room), (asset) => {
      if (this.addPicture(asset.id, asset.name, Math.min(next, this.slides().length))) next++;
    });
  }

  /** Click on the preview: that spot becomes where the zoom heads. */
  setFocus(event: MouseEvent): void {
    const slide = this.selected();
    const box = this.frame?.nativeElement.getBoundingClientRect();
    if (!slide || !box || this.playing()) return;
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    this.updateLook(slide.id, { focusX: Math.round(Math.min(100, Math.max(0, x))), focusY: Math.round(Math.min(100, Math.max(0, y))) });
  }

  // --- preview ---

  play(): void {
    if (this.slides().length === 0) return;
    this.tryMotion.set(null);
    this.previewIndex.set(0);
    this.previewClock.set(0);
    this.playing.set(true);
    this.playStart = performance.now();
  }

  /** Plays from the selected shot to the end. */
  playFromSelected(): void {
    const at = this.selectedIndex();
    if (at < 0) { this.play(); return; }
    this.tryMotion.set(null);
    this.previewIndex.set(at);
    this.playing.set(true);
    this.playStart = performance.now();
  }

  stop(): void {
    this.playing.set(false);
  }

  /** Pointer rests on a move: the preview shows it on the selected shot from the top. */
  previewMotion(motion: ImageCameraMotion | null): void {
    if (this.playing()) return;
    this.tryMotion.set(motion);
    this.playStart = performance.now();
  }

  /** One frame of the preview: the camera of whichever slide is showing. */
  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    const slide = this.previewSlide();
    if (!slide) return;

    const elapsed = (performance.now() - this.playStart) / 1000;
    if (this.playing() && elapsed >= slide.seconds) {
      const next = this.previewIndex() + 1;
      if (next >= this.slides().length) { this.stop(); return; }
      this.previewIndex.set(next);
      this.playStart = performance.now();
      return;
    }

    // A single slide's preview loops so its move can be judged again and again.
    const t = this.playing() ? elapsed : elapsed % slide.seconds;
    const p = t / slide.seconds;
    const trying = this.playing() ? null : this.tryMotion();
    const shot = trying ? { ...slide.cinematic, motion: trying } : slide.cinematic;
    this.previewProgress.set(p);
    this.previewTransform.set(cameraTransform(shot, p, t));
    this.shotClock = t;
    if (this.playing()) {
      const before = this.slides().slice(0, this.previewIndex()).reduce((sum, s) => sum + s.seconds, 0);
      this.previewClock.set(before + t);
    }
  };

  filterOf(slide: Slide | null): string {
    return slide ? lookFilter(slide.cinematic.look) : 'none';
  }

  motionOf(slide: Slide): { label: string; icon: string } {
    const m = IMAGE_MOTIONS.find((o) => o.id === slide.cinematic.motion);
    return { label: m?.label ?? ui('Still'), icon: m?.icon ?? '■' };
  }

  transitionLabel(t: string): string {
    return t === 'None' ? ui('Cut') : ui(t.replace(/([a-z])([A-Z])/g, '$1 $2'));
  }

  numberOr(value: unknown, fallback: number): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  // --- back to the edit ---

  /** Puts each slide's move and look on the same picture in the edit, so the monitor plays it. */
  applyToTimeline(): void {
    this.stop();
    const applied = this.state.applyShotsToTimeline(this.slides().map((s) => omitKeys(s, 'id')));
    this.state.status.notify([applied > 0
      ? ui('Applied camera and look to {0} picture(s) in your edit - play it in the editor to see them.', applied)
      : ui('None of these pictures are in your edit yet. Add them to the timeline first.')]);
    if (applied > 0) this.close();
  }

  // --- export ---

  build(): void {
    const f = this.format();
    this.stop();
    this.state.buildPhotoStory(
      this.slides().map((s) => omitKeys(s, 'id')),
      {
        name: this.name(),
        width: f.width,
        height: f.height,
        fit: this.fit(),
        quality: this.quality(),
        transitionSeconds: this.transitionSeconds(),
        includeMusic: this.includeMusic(),
        watermark: this.watermark(),
        outro: this.outro(),
      });
  }
}
