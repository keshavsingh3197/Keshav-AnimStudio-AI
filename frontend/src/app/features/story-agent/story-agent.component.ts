import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { BrandChannel, DEFAULT_BRAND_CHANNEL } from '../../core/models/api.models';
import {
  CreateStoryRunBody,
  StoryAgentOptions,
  StoryBuildOptions,
  StoryFormat,
  StoryVoicing,
  StoryGenreOption,
  StoryRunSummary,
  StoryTopic,
  StoryWriterMode,
} from '../../core/models/story-agent.models';
import { ApiService } from '../../core/services/api.service';
import { StatusService } from '../../core/services/status.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { StoryHubNavComponent } from '../../shared/ui/story-hub-nav.component';
import { StoryImportDialogComponent } from './story-import-dialog.component';
import { StoryOptionsComponent } from './story-options.component';
import { STATUS_LABEL, saveStoryFile, statusTone, timeAgo } from './story-agent.utils';
import { COMEDY_TEMPLATES, COMEDY_TONE_OPTIONS, ComedyTemplateId, ComedyToneStyle, comedyNotes } from './comedy-templates';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

/** The page's two halves: the stories already started, and a new one. */
export type StoryAgentView = 'stories' | 'new';

/** The steps of a new story, in order. Any can be opened at any time; Start says what is still missing. */
export type NewStoryStep = 'story' | 'telling' | 'making' | 'start';

const STEPS: { id: NewStoryStep; label: string }[] = [
  { id: 'story', label: 'The story' },
  { id: 'telling', label: 'How it is told' },
  { id: 'making', label: 'Voice, pictures & music' },
  { id: 'start', label: 'Check & start' },
];

/** How the list can be narrowed, by what the person would do next. */
export type StoryListFilter = 'all' | 'working' | 'waiting' | 'done' | 'stopped';

const FILTERS: { id: StoryListFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'waiting', label: 'Needs you' },
  { id: 'working', label: 'Being made' },
  { id: 'done', label: 'Done' },
  { id: 'stopped', label: 'Stopped' },
];

function filterOf(run: StoryRunSummary): Exclude<StoryListFilter, 'all'> {
  if (run.working) return 'working';
  switch (run.status) {
    case 'Completed': return 'done';
    case 'Failed':
    case 'Cancelled': return 'stopped';
    default: return 'waiting';
  }
}

const TOPICS_SHOWN = 8;
/** What a run with no genre is, on the server as here. */
const DEFAULT_GENRE = 'devotional';
const LIST_POLL_MS = 4000;

/** Lengths a story is offered in. The script is written to about this; it is a target, not a promise. */
const LENGTHS: { minutes: number; label: string }[] = [
  { minutes: 0.5, label: 'About 30 seconds' },
  { minutes: 1, label: 'About 1 minute' },
  { minutes: 2.5, label: 'About 2½ minutes' },
  { minutes: 4, label: 'About 4 minutes' },
  { minutes: 6, label: 'About 6 minutes' },
  { minutes: 10, label: 'About 10 minutes' },
  { minutes: 15, label: 'About 15 minutes (Long Story)' },
  { minutes: 20, label: 'About 20 minutes (Extended Episode)' },
  { minutes: 30, label: 'About 30 minutes (Half-Hour Feature)' },
  { minutes: 45, label: 'About 45 minutes (Full Feature)' },
  { minutes: 60, label: 'About 60 minutes (1 Hour Complete Story)' },
];

/**
 * The Story Agent's front door, in two tabs: the stories already started - to find, open, export or delete - and a new
 * story, made in four short steps instead of one long form. Starting one opens it, and it carries on by itself from
 * there. A story exported earlier can be imported from a dialog.
 */
@Component({
  selector: 'app-story-agent',
  imports: [
    DecimalPipe,
    RouterLink,
    StoryImportDialogComponent,
    StoryOptionsComponent,
    StoryHubNavComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiMarkButtonComponent,
    UiEmptyStateComponent,
    LoadingStateComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './story-agent.component.html',
  styleUrls: ['./story-agent.component.css'],
})
export class StoryAgentComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  private readonly stories = inject(StoryAgentService);
  private readonly router = inject(Router);
  private readonly status = inject(StatusService);
  private readonly api = inject(ApiService);
  private readonly marks = inject(UiMarksService);

  readonly caps = signal<StoryAgentOptions | null>(null);
  readonly capsError = signal<string | null>(null);
  /** Null until the first answer, so the list can tell "loading" from "none yet". */
  readonly runs = signal<StoryRunSummary[] | null>(null);
  readonly listError = signal<string | null>(null);
  readonly starting = signal(false);
  readonly startError = signal<string | null>(null);
  readonly deleting = signal<string | null>(null);
  readonly deleteTarget = signal<StoryRunSummary | null>(null);

  readonly title = signal('');
  readonly notes = signal('');
  readonly comedyTemplate = signal<ComedyTemplateId>('none');
  readonly comedyTone = signal<ComedyToneStyle>('Auto');
  readonly autoInsertMemes = signal(true);
  readonly comedyCount = signal(3);
  readonly comedyTemplates = COMEDY_TEMPLATES;
  readonly comedyToneOptions = COMEDY_TONE_OPTIONS;
  readonly preparedNotes = computed(() => this.genre()?.id === 'funny' && this.writer() !== 'BuiltIn'
    ? comedyNotes(this.comedyTemplate(), this.comedyCount(), this.notes(), this.comedyTone(), this.autoInsertMemes())
    : this.notes().trim());
  readonly notesTooLong = computed(() => this.preparedNotes().length > 2000);
  readonly language = signal<'hi' | 'en'>('hi');
  readonly minutes = signal(2.5);
  readonly format = signal<StoryFormat>('Wide');
  readonly writer = signal<StoryWriterMode>('Auto');
  readonly voicing = signal<StoryVoicing>('Narrated');
  readonly packId = signal<string | null>(null);
  readonly genreId = signal<string | null>(null);
  readonly options = signal<StoryBuildOptions | null>(null);
  readonly showAllTopics = signal(false);
  /** The engine that writes the script; '' walks the server's chain. */
  readonly textEngine = signal('');
  /** The brand channels this person may make a story for; only the default one for someone who is not an administrator. */
  readonly channels = signal<BrandChannel[]>([]);
  /**
   * The channel the story is for. Null until the person picks one when there is a choice: a story's project, watermark,
   * end card and YouTube channel all follow it, so it is never guessed.
   */
  readonly channelId = signal<string | null>(null);

  /** Null until the person or the first list answer decides, so an empty list can open on a new story. */
  readonly view = signal<StoryAgentView | null>(null);
  readonly step = signal<NewStoryStep>('story');
  readonly filter = signal<StoryListFilter>('all');
  readonly query = signal('');
  readonly langFilter = signal<'all' | 'hi' | 'en'>('all');
  readonly formatFilter = signal<'all' | StoryFormat>('all');
  readonly sortBy = signal<'newest' | 'title' | 'scenes'>('newest');
  readonly markedOnly = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(12);
  readonly pageSizeOptions: readonly number[] = [12, 24, 48];
  readonly sortOptions = computed<readonly UiSortOption[]>(() => [
    { value: 'newest', label: this.t('studio.storyAgent.newest') },
    { value: 'title', label: this.t('studio.storyAgent.title_a_z') },
    { value: 'scenes', label: this.t('studio.storyAgent.most_scenes') },
  ]);
  readonly importing = signal(false);
  readonly exporting = signal<string | null>(null);

  readonly steps = STEPS;
  readonly filters = FILTERS;
  readonly lengths = LENGTHS;
  readonly label = STATUS_LABEL;
  readonly tone = statusTone;
  readonly ago = timeAgo;

  readonly genres = computed<StoryGenreOption[]>(() => this.caps()?.genres ?? []);
  /** The genre picked; null only on a server from before genres, which made devotional stories. */
  readonly genre = computed<StoryGenreOption | null>(() => this.genres().find((g) => g.id === this.genreId()) ?? this.genres()[0] ?? null);
  readonly scripture = computed(() => (this.genre()?.mode ?? 'Scripture') === 'Scripture');

  private readonly allTopics = computed<StoryTopic[]>(() => this.genre()?.topics ?? this.caps()?.topics ?? []);
  readonly topics = computed<StoryTopic[]>(() => {
    const all = this.allTopics();
    return this.showAllTopics() ? all : all.slice(0, TOPICS_SHOWN);
  });
  readonly hiddenTopics = computed(() => Math.max(0, this.allTopics().length - TOPICS_SHOWN));
  /** Only the built-in stories written for the genre picked. */
  readonly packs = computed(() => {
    const genre = this.genre()?.id ?? DEFAULT_GENRE;
    return (this.caps()?.packs ?? []).filter((pack) => (pack.genreId ?? DEFAULT_GENRE) === genre);
  });
  readonly pack = computed(() => this.packs().find((pack) => pack.id === this.packId()) ?? null);
  readonly titleTooShort = computed(() => this.writer() !== 'BuiltIn' && this.title().trim().length < 3);
  /** A choice of channel is offered only when there is more than one. */
  readonly choosesChannel = computed(() => this.channels().length > 1);
  readonly channel = computed(() => this.channels().find((c) => c.id === this.channelId()) ?? null);
  readonly channelMissing = computed(() => this.choosesChannel() && !this.channel());

  /** Why Start is not pressed yet, in words, or null when it can be. */
  readonly missing = computed(() => {
    const caps = this.caps();
    if (!caps) return 'Loading…';
    if (!caps.enabled) return 'The Story Agent is switched off on this server.';
    if (this.channelMissing()) return 'Pick the channel this story is for.';
    if (this.writer() === 'BuiltIn') return this.pack() ? null : 'Pick one of the built-in stories.';
    if (this.notesTooLong()) return 'Shorten the points to cover; the template and your notes together must fit within 2000 characters.';
    return this.titleTooShort() ? 'Give the story a title.' : null;
  });

  readonly working = computed(() => (this.runs() ?? []).filter((run) => run.working).length);

  readonly engines = computed(() => this.caps()?.textEngines ?? []);
  readonly engineName = computed(() => this.engines().find((e) => e.id === this.textEngine())?.name ?? null);
  readonly stepIndex = computed(() => STEPS.findIndex((s) => s.id === this.step()));

  /** Which steps still need something before Start, so the step strip can mark them. */
  readonly stepMissing = computed<Record<NewStoryStep, boolean>>(() => ({
    story: this.channelMissing() || (this.writer() === 'BuiltIn' ? !this.pack() : this.titleTooShort() || this.notesTooLong()),
    telling: false,
    making: false,
    start: this.missing() !== null,
  }));

  readonly counts = computed<Record<StoryListFilter, number>>(() => {
    const counts: Record<StoryListFilter, number> = { all: 0, working: 0, waiting: 0, done: 0, stopped: 0 };
    for (const run of this.runs() ?? []) {
      counts.all++;
      counts[filterOf(run)]++;
    }
    return counts;
  });

  readonly filterChips = computed<readonly UiFilterChip[]>(() => {
    const c = this.counts();
    return [
      { id: 'all', label: this.t('studio.storyAgent.all'), count: c.all },
      { id: 'waiting', label: this.t('studio.storyAgent.needs_you'), count: c.waiting, tone: 'warn' },
      { id: 'working', label: this.t('studio.storyAgent.being_made_2'), count: c.working, tone: 'brand' },
      { id: 'done', label: this.t('studio.storyAgent.done'), count: c.done, tone: 'ok' },
      { id: 'stopped', label: this.t('studio.storyAgent.stopped'), count: c.stopped, tone: 'err' },
    ];
  });

  readonly markedStoriesCount = computed(() =>
    (this.runs() ?? []).filter((run) => this.marks.hasAnyMark('stories', run.id)).length);

  readonly activeExtraTags = computed<readonly string[]>(() => {
    const tags: string[] = [];
    if (this.langFilter() !== 'all') tags.push(this.langFilter() === 'hi' ? 'Hindi' : 'English');
    if (this.formatFilter() !== 'all') tags.push(this.formatFilter() === 'Vertical' ? '9:16 Vertical' : '16:9 Wide');
    return tags;
  });

  readonly shown = computed(() => {
    const filter = this.filter();
    const words = this.query().trim().toLocaleLowerCase();
    const lang = this.langFilter();
    const fmt = this.formatFilter();
    const marked = this.markedOnly();
    const sort = this.sortBy();
    const list = (this.runs() ?? []).filter((run) => {
      if (filter !== 'all' && filterOf(run) !== filter) return false;
      if (lang !== 'all' && (run.language === 'en' ? 'en' : 'hi') !== lang) return false;
      if (fmt !== 'all' && run.format !== fmt) return false;
      if (marked && !this.marks.hasAnyMark('stories', run.id)) return false;
      if (!words) return true;
      const hay = [
        run.title,
        run.seriesName,
        run.language === 'en' ? 'english en' : 'hindi hi',
        run.format,
        run.status,
        STATUS_LABEL[run.status],
        run.message,
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return hay.includes(words);
    });
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      if (sort === 'scenes') return (b.sceneCount - a.sceneCount) || (b.updatedAtUtc ?? '').localeCompare(a.updatedAtUtc ?? '');
      return (b.updatedAtUtc ?? '').localeCompare(a.updatedAtUtc ?? '');
    });
  });

  readonly pagedShown = computed(() => {
    const list = this.shown();
    const size = Math.max(1, this.pageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.page()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  onQueryChange(q: string): void {
    this.query.set(q);
    this.page.set(1);
  }

  onFilterChipChange(chip: string): void {
    if (chip === 'all' || chip === 'working' || chip === 'waiting' || chip === 'done' || chip === 'stopped') {
      this.filter.set(chip);
      this.page.set(1);
    }
  }

  onLangFilterChange(val: string): void {
    if (val === 'all' || val === 'hi' || val === 'en') {
      this.langFilter.set(val);
      this.page.set(1);
    }
  }

  onFormatFilterChange(val: string): void {
    if (val === 'all' || val === 'Wide' || val === 'Vertical') {
      this.formatFilter.set(val);
      this.page.set(1);
    }
  }

  onSortChange(val: string): void {
    if (val === 'newest' || val === 'title' || val === 'scenes') {
      this.sortBy.set(val);
      this.page.set(1);
    }
  }

  onMarkedOnlyChange(next: boolean): void {
    this.markedOnly.set(next);
    this.page.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  clearListFilters(): void {
    this.query.set('');
    this.filter.set('all');
    this.langFilter.set('all');
    this.formatFilter.set('all');
    this.markedOnly.set(false);
    this.page.set(1);
  }

  /** The choices as one line each, for the last step. */
  readonly summary = computed(() => {
    const o = this.options();
    const builtIn = this.writer() === 'BuiltIn';
    const writer = this.writer() === 'Auto'
      ? `The AI${this.engineName() ? ' · ' + this.engineName() : this.caps()?.textModel ? '' : ' (no text model on: you will paste it)'}`
      : this.writer() === 'Manual' ? 'You, from a chat' : 'A built-in story';
    const length = LENGTHS.find((l) => l.minutes === this.minutes())?.label ?? `${this.minutes()} minutes`;
    return [
      ...(this.choosesChannel() ? [{ label: this.t('studio.storyAgent.channel'), value: this.channel()?.name ?? '—', step: 'story' as NewStoryStep }] : []),
      { label: this.t('studio.storyAgent.kind'), value: this.genre()?.name ?? 'Devotional', step: 'story' as NewStoryStep },
      ...(this.genre()?.id === 'funny' && !builtIn && this.comedyTemplate() !== 'none'
        ? [{ label: this.t('studio.storyAgent.comedy_format'), value: this.comedyTemplates.find((t) => t.id === this.comedyTemplate())?.label ?? '', step: 'story' as NewStoryStep }] : []),
      { label: builtIn ? 'Story' : 'Title', value: (builtIn ? this.pack()?.titleEnglish : this.title().trim()) || '—', step: 'story' as NewStoryStep },
      { label: this.t('studio.storyAgent.written_by'), value: writer, step: 'story' as NewStoryStep },
      { label: this.t('studio.storyAgent.language'), value: this.language() === 'en' ? 'English' : 'Hindi', step: 'telling' as NewStoryStep },
      { label: this.t('studio.storyAgent.length'), value: builtIn ? 'As the story is written' : length, step: 'telling' as NewStoryStep },
      { label: this.t('studio.storyAgent.told_by'), value: this.voicing() === 'CharactersOnly' && !builtIn ? 'Characters only' : 'A narrator', step: 'telling' as NewStoryStep },
      { label: this.t('studio.storyAgent.shape'), value: this.format() === 'Vertical' ? 'Vertical 9:16 · Shorts' : 'Wide 16:9 · YouTube', step: 'telling' as NewStoryStep },
      { label: this.t('studio.storyAgent.voice'), value: o?.narration === 'MyVoice' ? 'My voice' : o?.narration === 'Stock' ? 'A voice' : 'Subtitles only', step: 'making' as NewStoryStep },
      { label: this.t('studio.storyAgent.music_2'), value: o?.music ? 'With music' : 'No music', step: 'making' as NewStoryStep },
      { label: this.t('studio.storyAgent.approval'), value: o?.autoApprove ? 'Voice, music and video approved for me' : 'I listen and watch before it goes on', step: 'making' as NewStoryStep },
    ];
  });

  private timer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor() {
    // `?title=&notes=&format=&genre=&lang=` - an idea from the channel analysis or a series, to start a story from.
    // The genre is applied first, since picking one resets the language, length and shape to its own.
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const format = query.get('format');
    const genreId = query.get('genre');
    const lang = query.get('lang');
    if (query.get('title')) this.title.set(query.get('title')!.slice(0, 160));
    if (query.get('notes')) this.notes.set(query.get('notes')!.slice(0, 2000));
    // `?tab=new|stories` opens that half; an idea to start from opens a new story.
    const tab = query.get('tab');
    if (tab === 'new' || tab === 'stories') this.view.set(tab);
    else if (query.get('title')) this.view.set('new');

    this.stories.options().subscribe({
      next: (caps) => {
        this.caps.set(caps);
        this.applyDefaults(caps);
        const wanted = genreId ? caps.genres?.find((g) => g.id === genreId) : undefined;
        if (wanted) this.setGenre(wanted);
        if (lang === 'en' || lang === 'hi') this.language.set(lang);
        if (format === 'Wide' || format === 'Vertical') this.format.set(format);
      },
      error: (failure: unknown) => this.capsError.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyAgent.the_story_agent_could_not_be')),
    });
    this.refresh();
    this.loadChannels(query.get('channel'));

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      if (this.timer !== null) clearTimeout(this.timer);
    });
  }

  /** The choices a first-time visitor should find already made: what this server can do, and the person's own voice if it is quick. */
  private applyDefaults(caps: StoryAgentOptions): void {
    const mine = caps.speechEngine ? caps.myVoices.find((voice) => voice.tuned) : undefined;
    this.options.set({
      narration: mine ? 'MyVoice' : caps.speechEngine ? 'Stock' : 'None',
      matchClipDuration: true,
      keepClipAudio: false,
      voiceProfileId: mine?.id ?? null,
      voiceId: null,
      speechEngine: null,
      speechModel: null,
      speechStyle: null,
      castVoices: true,
      speechRate: 0.95,
      closestToMyVoice: false,
      visuals: 'Auto',
      imageStyle: null,
      music: caps.music || !!caps.musicComposer,
      musicSource: 'Auto',
      uploadsAreAiMade: true,
      musicQuery: null,
      musicVolume: 0.2,
      renderWhenReady: caps.renderer,
      autoApprove: false,
      artStyle: 'Auto',
    });
    this.writer.set(caps.textModel ? 'Auto' : 'Manual');
    const first = caps.genres?.[0];
    if (first) this.setGenre(first);
    else this.packId.set(caps.packs[0]?.id ?? null);
  }

  /**
   * Picks a genre and fills in what comes with it - language, length, shape, the picture style, the voice's delivery
   * and the look - so the story is made the genre's way unless the person changes something afterwards.
   */
  setGenre(genre: StoryGenreOption): void {
    this.genreId.set(genre.id);
    this.showAllTopics.set(false);
    this.startError.set(null);
    this.language.set(genre.defaultLanguage === 'en' ? 'en' : 'hi');
    this.format.set(genre.defaultFormat);
    const minutes = genre.defaultTargetSeconds / 60;
    this.minutes.set(LENGTHS.reduce((best, l) => (Math.abs(l.minutes - minutes) < Math.abs(best.minutes - minutes) ? l : best)).minutes);
    this.options.update((o) => (o ? { ...o, imageStyle: genre.imageStyle, speechStyle: genre.speechStyle, lookStyle: genre.lookStyle } : o));

    const packs = this.packs();
    this.packId.set(packs[0]?.id ?? null);
    if (this.writer() === 'BuiltIn' && packs.length === 0) this.writer.set(this.caps()?.textModel ? 'Auto' : 'Manual');
  }

  /**
   * The channels to choose from. With only one there is nothing to choose; with more, none is picked unless the link
   * names one (`?channel=`), so the person decides before the story starts.
   */
  private loadChannels(wanted: string | null): void {
    this.api.listBrandChannels().subscribe({
      next: (channels) => {
        if (this.destroyed) return;
        this.channels.set(channels);
        if (channels.length === 1) this.channelId.set(channels[0].id);
        else if (wanted && channels.some((c) => c.id === wanted)) this.channelId.set(wanted);
      },
      // Without the list the story is made for the default channel, as it always was.
      error: () => {
        if (this.destroyed) return;
        this.channels.set([]);
        this.channelId.set(null);
      },
    });
  }

  pickChannel(id: string): void {
    this.channelId.set(id);
    this.startError.set(null);
    const ch = this.channels().find((c) => c.id === id);
    if (ch?.isComedyChannel) {
      const funny = this.genres().find((g) => g.id === 'funny');
      if (funny && this.genre()?.id !== 'funny') this.setGenre(funny);
      this.comedyTone.set(ch.comedyStyle ?? 'Auto');
      this.autoInsertMemes.set(ch.autoInsertMidMemes ?? true);
      if (this.comedyTemplate() === 'none') {
        this.comedyTemplate.set(ch.comedyStyle === 'KhadiBhasha' ? 'khadi-bhasha-tapri' : 'tu-tadak-roast');
      }
    }
  }

  // ------------------------------------------------------------------------------------------------ the list

  private refresh(): void {
    this.stories.list().subscribe({
      next: (runs) => {
        if (this.destroyed) return;
        this.listError.set(null);
        this.runs.set(runs);
        if (this.view() === null) this.view.set(runs.length === 0 ? 'new' : 'stories');
        // Only a story being made changes by itself, so only then is the list asked again.
        if (runs.some((run) => run.working)) this.timer = setTimeout(() => this.refresh(), LIST_POLL_MS);
      },
      error: (failure: unknown) => {
        if (this.destroyed) return;
        this.listError.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyAgent.your_stories_could_not_be_loaded'));
        if (this.runs() === null) this.runs.set([]);
        if (this.view() === null) this.view.set('stories');
      },
    });
  }

  // ------------------------------------------------------------------------------------------------ tabs and steps

  setView(view: StoryAgentView): void {
    this.view.set(view);
  }

  onViewKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next: StoryAgentView = this.view() === 'new' ? 'stories' : 'new';
    this.view.set(next);
    document.getElementById(`sa-tab-${next}`)?.focus();
  }

  goStep(step: NewStoryStep): void {
    this.step.set(step);
  }

  moveStep(by: 1 | -1): void {
    const next = STEPS[this.stepIndex() + by];
    if (next) this.step.set(next.id);
  }

  async exportRun(run: StoryRunSummary): Promise<void> {
    this.exporting.set(run.id);
    try {
      saveStoryFile(await firstValueFrom(this.stories.exportStory(run.id)), run.title);
    } catch (failure: unknown) {
      this.status.showError(failure instanceof ApiFailure ? failure.message : this.t('studio.storyAgent.that_story_could_not_be_exported'));
    } finally {
      this.exporting.set(null);
    }
  }

  remove(run: StoryRunSummary): void {
    this.deleteTarget.set(run);
  }

  async confirmDelete(): Promise<void> {
    const run = this.deleteTarget();
    if (!run || this.deleting()) return;
    this.deleting.set(run.id);
    try {
      await firstValueFrom(this.stories.delete(run.id));
      this.runs.update((list) => (list ?? []).filter((item) => item.id !== run.id));
      this.deleteTarget.set(null);
    } catch (failure: unknown) {
      this.status.showError(failure instanceof ApiFailure ? failure.message : this.t('studio.storyAgent.that_story_could_not_be_deleted'));
    } finally {
      this.deleting.set(null);
    }
  }

  // ------------------------------------------------------------------------------------------------ starting

  useTopic(topic: StoryTopic): void {
    this.title.set(this.language() === 'hi' ? topic.hindi : topic.name);
  }

  setWriter(writer: StoryWriterMode): void {
    this.writer.set(writer);
    this.startError.set(null);
  }

  setComedyTemplate(value: string): void {
    const template = this.comedyTemplates.find((item) => item.id === value);
    if (template) this.comedyTemplate.set(template.id);
  }

  setComedyTone(value: string): void {
    const tone = this.comedyToneOptions.find((item) => item.id === value);
    if (tone) this.comedyTone.set(tone.id);
  }

  async start(): Promise<void> {
    if (this.starting()) return;
    if (this.missing()) {
      if (this.stepMissing().story) this.step.set('story');
      return;
    }
    const builtIn = this.writer() === 'BuiltIn';
    const notes = this.preparedNotes();

    const body: CreateStoryRunBody = {
      title: builtIn ? undefined : this.title().trim(),
      notes: builtIn || !notes ? undefined : notes,
      language: this.language(),
      targetSeconds: Math.round(this.minutes() * 60),
      format: this.format(),
      writer: this.writer(),
      voicing: builtIn ? undefined : this.voicing(),
      packId: builtIn ? (this.packId() ?? undefined) : undefined,
      genreId: this.genre()?.id,
      textEngine: this.writer() !== 'BuiltIn' && this.textEngine() ? this.textEngine() : undefined,
      brandChannelId: this.channel() && this.channel()!.id !== DEFAULT_BRAND_CHANNEL ? this.channel()!.id : undefined,
      comedyStyle: this.genre()?.id === 'funny' || this.channel()?.isComedyChannel ? this.comedyTone() : undefined,
      autoInsertMemes: this.genre()?.id === 'funny' || this.channel()?.isComedyChannel ? this.autoInsertMemes() : undefined,
      options: this.options() ?? undefined,
    };

    this.starting.set(true);
    this.startError.set(null);
    try {
      const run = await firstValueFrom(this.stories.create(body));
      await this.router.navigate(['/story-agent', run.id]);
    } catch (failure: unknown) {
      this.startError.set(failure instanceof ApiFailure ? failure.message : this.t('studio.storyAgent.the_story_could_not_be_started'));
    } finally {
      this.starting.set(false);
    }
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }
}
