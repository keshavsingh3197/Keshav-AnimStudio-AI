import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { Song, SongSeed, SongsService } from '../../core/services/songs.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { MusicHubNavComponent } from '../../shared/ui/music-hub-nav.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { saveBlob } from '../story-agent/story-agent.utils';
import { LocaleService } from '../../core/services/locale.service';
import { storyDate, storyLabel, storyLookup, storyText } from '../../core/i18n/story.i18n';

const STYLES: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'high-energy Bollywood EDM trap, fast dholak and heavy bass drop', label: '🔥 High-Energy Comedy / Action Trap' },
  { value: 'hyper upbeat Phonk and desi dholki meme beat, 138 BPM', label: '⚡ Viral Phonk + Dholki Beat' },
  { value: 'power Bhakti Tandav EDM, roaring shankh, damaru and war drums', label: '🔱 Power Bhakti Tandav EDM' },
  { value: 'fast cartoonish slapstick chase BGM, quirk brass and tabla', label: '🤡 Fast Slapstick Chase Beat' },
  { value: 'devotional bhajan', label: 'Bhajan' },
  { value: 'aarti', label: 'Aarti' },
  { value: 'kirtan, call and response', label: 'Kirtan' },
  { value: 'mantra chant, meditative', label: 'Mantra chant' },
  { value: 'devotional pop', label: 'Devotional pop' },
  { value: 'Indian folk', label: 'Folk' },
  { value: 'lullaby (lori)', label: 'Lullaby (Lori)' },
  { value: 'cinematic devotional, orchestral', label: 'Cinematic devotional' },
  { value: 'story ballad', label: 'Story ballad' },
];

/**
 * Pieces of a music direction. One of each is drawn for "fresh tune", so every song (and every template) asks for a
 * different melody instead of the same default arrangement.
 */
const RAGAS = ['Yaman', 'Bhairav', 'Bhupali', 'Kafi', 'Desh', 'Bhimpalasi', 'Khamaj', 'Durga', 'Malkauns', 'Pahadi', 'Shivranjani', 'Bageshree'];
const TEMPOS = ['slow 64 BPM', 'gentle 72 BPM', 'flowing 84 BPM', 'lilting 96 BPM', 'lively 108 BPM', 'joyful 120 BPM', 'driving 128 BPM', 'hyper 138 BPM', 'festival EDM 145 BPM'];
const INSTRUMENTS = [
  'harmonium and tabla', 'bansuri flute and soft strings', 'sitar and tanpura drone', 'santoor and light percussion',
  'acoustic guitar and dholak', 'shehnai and temple bells', 'veena and mridangam', 'piano and soft pads with manjira',
];
const VOICES = ['warm male voice', 'soft female voice', 'male and female duet', 'small chorus answering the lead'];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** What a pasted template answer is split into. */
interface PastedSong { title: string | null; musicStyle: string | null; lyrics: string | null }

/** Reads TITLE:, MUSIC STYLE: and LYRICS: from an outside AI's answer (markdown and code fences tolerated). */
export function parsePastedSong(reply: string): PastedSong {
  const text = (reply ?? '').replace(/\r/g, '').replace(/```[a-z]*\n?/gi, '').replace(/\*\*/g, '');
  const line = (label: string) => {
    const m = new RegExp(`^\\s*${label}\\s*[:：-]\\s*(.+)$`, 'im').exec(text);
    return m ? m[1].trim() : null;
  };
  const lyricsAt = /^\s*LYRICS\s*[:：]?\s*$/im.exec(text);
  let lyrics: string | null = null;
  if (lyricsAt) {
    lyrics = text.slice(lyricsAt.index + lyricsAt[0].length).trim();
  } else if (/\[(verse|chorus|intro|bridge|outro|मुखड़ा|अंतरा)/i.test(text)) {
    // No LYRICS: label: take everything from the first section tag.
    const first = text.search(/\[(verse|chorus|intro|bridge|outro|मुखड़ा|अंतरा)/i);
    lyrics = text.slice(first).trim();
  }
  return { title: line('TITLE'), musicStyle: line('MUSIC STYLE'), lyrics: lyrics || null };
}

@Component({
  selector: 'app-songs',
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    MusicHubNavComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiMarkButtonComponent,
    UiEmptyStateComponent,
    LoadingStateComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './songs.component.html',
  styleUrl: './songs.component.css',
})
export class SongsComponent implements OnInit, OnDestroy {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  /** A fixed English label that comes from data, shown in the UI language. */
  protected tl(english: string): string {
    return storyLabel(english, this.i18n.locale());
  }

  /** A date in the UI language (Intl, hi-IN / en-IN). */
  protected fmtDate(value: string | number | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string {
    return storyDate(value, this.i18n.locale(), options);
  }

  private readonly api = inject(SongsService);
  private readonly router = inject(Router);
  private readonly marks = inject(UiMarksService);

  readonly styles = STYLES;

  sendToReleaseKit(song: Song): void {
    void this.router.navigate(['/release'], {
      state: {
        songSeed: {
          title: song.title,
          lyrics: song.lyrics ?? '',
          language: song.language || 'hi',
          instrumental: song.instrumental,
          genre: this.styleLabel(song.style),
        },
      },
    });
  }

  // 1. What the song is about
  readonly theme = signal('');
  readonly language = signal<'hi' | 'en'>('hi');
  readonly style = signal(STYLES[0].value);
  readonly mood = signal('');
  readonly sourcePostId = signal<string | null>(null);

  // 2. Lyrics
  readonly title = signal('');
  readonly lyrics = signal('');
  readonly instrumental = signal(false);

  // 3. Compose
  readonly fullLength = signal(true);

  readonly songs = signal<Song[]>([]);
  readonly composerConfigured = signal(true);
  readonly maxLyricsChars = signal(1600);
  readonly loading = signal(true);
  readonly busy = signal<'lyrics' | 'compose' | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  /** Object URLs of fetched audio, by song id; revoked when the page closes. */
  readonly audioUrls = signal<Record<string, string>>({});
  readonly expanded = signal<string | null>(null);

  /** My songs library search, filter, sort, pagination & confirmation dialog state. */
  readonly songQuery = signal('');
  readonly songChip = signal<'all' | 'full' | 'clip' | 'marked'>('all');
  readonly songSort = signal<'newest' | 'title'>('newest');
  readonly songPage = signal(1);
  readonly songPageSize = signal(10);
  readonly songPageSizeOptions: readonly number[] = [10, 20, 40];
  readonly songSortOptions = computed<readonly UiSortOption[]>(() => [
    { value: 'newest', label: this.t('studio.songs.newest') },
    { value: 'title', label: this.t('studio.songs.title_a_z') },
  ]);

  readonly confirmState = signal<
    | { kind: 'replace-lyrics'; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' }
    | { kind: 'replace-pasted'; parsed: PastedSong; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' }
    | { kind: 'delete-song'; song: Song; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' }
    | null
  >(null);
  readonly confirmBusy = signal(false);

  isClipSong(song: Song): boolean {
    if ((song.model || '').toLowerCase().includes('clip')) return true;
    const dur = song.durationSeconds ?? 0;
    return dur > 0 && dur <= 45;
  }

  readonly songChips = computed<readonly UiFilterChip[]>(() => {
    const list = this.songs();
    const clip = list.filter((s) => this.isClipSong(s)).length;
    const full = list.length - clip;
    const marked = list.filter((s) => this.marks.hasAnyMark('songs', s.id)).length;
    return [
      { id: 'all', label: this.t('studio.songs.all'), count: list.length },
      { id: 'full', label: this.t('studio.songs.full'), count: full, tone: 'brand' },
      { id: 'clip', label: this.t('studio.songs.clip'), count: clip, tone: 'ok' },
      { id: 'marked', label: this.t('studio.songs.marked'), count: marked, icon: '★', tone: 'warn' },
    ];
  });

  readonly filteredSongs = computed(() => {
    const q = this.songQuery().trim().toLowerCase();
    const chip = this.songChip();
    const sort = this.songSort();
    const list = this.songs().filter((song) => {
      if (chip === 'full' && this.isClipSong(song)) return false;
      if (chip === 'clip' && !this.isClipSong(song)) return false;
      if (chip === 'marked' && !this.marks.hasAnyMark('songs', song.id)) return false;
      if (!q) return true;
      const hay = [
        song.title,
        song.style,
        this.styleLabel(song.style),
        song.mood,
        song.lyrics,
        song.theme,
        song.language === 'hi' ? 'hindi hi' : 'english en',
        song.instrumental ? 'instrumental' : '',
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      return (b.createdAtUtc ?? '').localeCompare(a.createdAtUtc ?? '');
    });
  });

  readonly pagedSongs = computed(() => {
    const list = this.filteredSongs();
    const size = Math.max(1, this.songPageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.songPage()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  onSongQueryChange(q: string): void {
    this.songQuery.set(q);
    this.songPage.set(1);
  }

  onSongChipChange(chip: string): void {
    if (chip === 'all' || chip === 'full' || chip === 'clip' || chip === 'marked') {
      this.songChip.set(chip);
      this.songPage.set(1);
    }
  }

  onSongSortChange(sort: string): void {
    if (sort === 'newest' || sort === 'title') {
      this.songSort.set(sort);
      this.songPage.set(1);
    }
  }

  onSongPageSizeChange(size: number): void {
    this.songPageSize.set(size);
    this.songPage.set(1);
  }

  resetSongFilters(): void {
    this.songQuery.set('');
    this.songChip.set('all');
    this.songPage.set(1);
  }

  /** 'ai' drafts here with the configured text model; 'template' gives a prompt for any outside AI tool. */
  readonly lyricsSource = signal<'ai' | 'template'>('ai');
  readonly templateReply = signal('');

  /** The prompt to copy into ChatGPT, Gemini or Claude; built from the form so it always matches the choices. */
  readonly lyricsTemplate = computed(() => {
    const hindi = this.language() === 'hi';
    const style = this.styleLabel(this.style());
    const feel = this.mood().trim();
    const full = this.fullLength();
    const max = this.maxLyricsChars();
    return [
      `Write an original ${style} song${hindi ? ' in Hindi' : ' in English'} about the story below, ready for an AI music generator (Google Lyria).`,
      '',
      'STORY / THEME:',
      this.theme().trim() || '(describe the story, festival or deity here)',
      '',
      'RULES',
      `- Language: ${hindi ? 'pure, singable Hindi in Devanagari script (simple words, natural rhyme).' : 'simple, singable English with natural rhyme.'}`,
      `- Structure: ${full ? '[Intro], [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Chorus], [Outro]' : 'one short [Verse] and one [Chorus], about 30 seconds sung'}. Section names in square brackets on their own line.`,
      `- Keep the whole lyrics under ${max} characters. Short lines (4 to 9 words) that are easy to sing; a chorus that repeats a memorable line.`,
      '- Tell the story faithfully and respectfully; no copied lines from existing songs.',
      `- MUSIC STYLE: invent a FRESH, specific melody direction for this song (raga or scale, tempo in BPM, lead instruments, rhythm, vocal type, mood)${feel ? `, built around: ${feel}` : ''}. Make it different from a generic default arrangement. One line, under 80 characters.`,
      '',
      'OUTPUT - return ONLY these three parts, nothing else:',
      'TITLE: <song title>',
      'MUSIC STYLE: <one line>',
      'LYRICS:',
      '[Verse 1]',
      '...',
    ].join('\n');
  });

  readonly lyricsTooLong = computed(() => this.lyrics().length > this.maxLyricsChars());
  readonly canWriteLyrics = computed(() => this.theme().trim().length >= 3 && !this.busy());
  readonly canCompose = computed(() =>
    !this.busy()
    && this.composerConfigured()
    && this.title().trim().length > 0
    && (this.instrumental() || (this.lyrics().trim().length > 0 && !this.lyricsTooLong())));

  async ngOnInit(): Promise<void> {
    this.applySeed(history.state as SongSeed | null);
    await this.load();
  }

  ngOnDestroy(): void {
    for (const url of Object.values(this.audioUrls())) URL.revokeObjectURL(url);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await firstValueFrom(this.api.list());
      this.songs.set(list.songs);
      this.composerConfigured.set(list.composerConfigured);
      this.maxLyricsChars.set(list.maxLyricsChars);
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.your_songs_could_not_be_loaded')));
    } finally {
      this.loading.set(false);
    }
  }

  writeLyrics(): void {
    if (!this.canWriteLyrics()) return;
    if (this.lyrics().trim()) {
      this.confirmState.set({
        kind: 'replace-lyrics',
        title: this.t('studio.songs.replace_current_lyrics'),
        message: this.t('studio.songs.replace_the_lyrics_you_have_with_2'),
        confirmLabel: this.t('studio.songs.replace_lyrics'),
        tone: 'warn',
      });
      return;
    }
    void this.runWriteLyrics();
  }

  private async runWriteLyrics(): Promise<void> {
    if (!this.canWriteLyrics()) return;
    this.busy.set('lyrics');
    this.clearMessages();
    try {
      const draft = await firstValueFrom(this.api.writeLyrics({
        theme: this.theme().trim(), language: this.language(), style: this.style(), mood: this.mood().trim() || null,
      }));
      this.title.set(draft.title);
      this.lyrics.set(draft.lyrics);
      this.instrumental.set(false);
      if (draft.musicStyle && !this.mood().trim()) this.mood.set(draft.musicStyle.slice(0, 80));
      this.notice.set(this.t('studio.songs.lyrics_drafted_by_read_and_edit', [draft.provider]));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.the_lyrics_could_not_be_written')));
    } finally {
      this.busy.set(null);
    }
  }

  async copyTemplate(): Promise<void> {
    this.clearMessages();
    try {
      await navigator.clipboard.writeText(this.lyricsTemplate());
      this.notice.set(this.t('studio.songs.template_copied_paste_it_into_chatgpt'));
    } catch {
      this.error.set(this.t('studio.songs.copy_did_not_work_in_this'));
    }
  }

  /** Fills title, feel and lyrics from the pasted answer. The text is only placed in the form; nothing runs or is sent. */
  usePastedSong(): void {
    this.clearMessages();
    const parsed = parsePastedSong(this.templateReply());
    if (!parsed.lyrics && !parsed.title) {
      this.error.set(this.t('studio.songs.no_title_or_lyrics_found_in'));
      return;
    }
    if (this.lyrics().trim() && parsed.lyrics) {
      this.confirmState.set({
        kind: 'replace-pasted',
        parsed,
        title: this.t('studio.songs.replace_current_lyrics'),
        message: this.t('studio.songs.replace_the_lyrics_you_have_with'),
        confirmLabel: this.t('studio.songs.replace_lyrics'),
        tone: 'warn',
      });
      return;
    }
    this.applyPastedSong(parsed);
  }

  private applyPastedSong(parsed: PastedSong): void {
    if (parsed.title) this.title.set(parsed.title.slice(0, 120));
    if (parsed.musicStyle) this.mood.set(parsed.musicStyle.slice(0, 80));
    if (parsed.lyrics) {
      this.lyrics.set(parsed.lyrics.slice(0, 6000));
      this.instrumental.set(false);
    }
    this.notice.set(this.lyrics().length > this.maxLyricsChars()
      ? this.t('studio.songs.pasted_the_lyrics_are_longer_than')
      : this.t('studio.songs.pasted_into_the_form_below_read'));
  }

  /** A new, specific music direction (raga, tempo, instruments, voice) so the next song gets a fresh tune. */
  freshTune(): void {
    const base = `Raag ${pick(RAGAS)}, ${pick(TEMPOS)}, ${pick(INSTRUMENTS)}`;
    const withVoice = `${base}, ${pick(VOICES)}`;
    // The feel field holds 80 characters: drop the voice rather than cut a word in half.
    this.mood.set(withVoice.length <= 80 ? withVoice : base.slice(0, 80));
  }

  applyEnergyPreset(kind: 'comedy-trap' | 'phonk-dhol' | 'bhakti-tandav'): void {
    this.clearMessages();
    if (kind === 'comedy-trap') {
      this.style.set(STYLES[0].value);
      this.mood.set('138 BPM punchy bass drop, fast dholak, hyped aggressive chant');
      if (!this.theme().trim()) {
        this.theme.set('Two unstoppable duck heroes charging in a golden dust tornado to crush an arrogant leopard bully — high-energy victory anthem');
      }
      this.notice.set(this.t('studio.songs.applied_high_energy_comedy_action_trap'));
    } else if (kind === 'phonk-dhol') {
      this.style.set(STYLES[1].value);
      this.mood.set('140 BPM viral Phonk cowbell + desi dholki + explosive transition drops');
      this.instrumental.set(true);
      if (!this.title().trim()) this.title.set('Viral Action Phonk & Dholki Beat ⚡');
      this.notice.set(this.t('studio.songs.applied_viral_phonk_dholki_instrumental_preset'));
    } else {
      this.style.set(STYLES[2].value);
      this.mood.set('128 BPM roaring shankh, Shiva damaru drums, heroic chorus, epic energy');
      if (!this.theme().trim()) {
        this.theme.set('Powerful Devotional Tandav — fearless faith, sunrise temple bells, shankh resonance and divine strength');
      }
      this.notice.set(this.t('studio.songs.applied_power_bhakti_tandav_edm_preset'));
    }
  }

  async copyLyricsAndStyle(): Promise<void> {
    this.clearMessages();
    const packet = [
      `TITLE: ${this.title().trim() || 'Untitled High-Energy Track'}`,
      `MUSIC STYLE: ${this.style()}${this.mood().trim() ? ', ' + this.mood().trim() : ''}`,
      '',
      this.instrumental() ? '[INSTRUMENTAL — NO SINGING]' : `LYRICS:\n${this.lyrics().trim()}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(packet);
      this.notice.set(this.t('studio.songs.copied_title_energetic_music_style_lyrics'));
    } catch {
      this.error.set(this.t('studio.songs.could_not_copy_to_clipboard'));
    }
  }

  async compose(): Promise<void> {
    if (!this.canCompose()) return;
    this.busy.set('compose');
    this.clearMessages();
    try {
      const song = await firstValueFrom(this.api.compose({
        title: this.title().trim(),
        theme: this.theme().trim() || null,
        language: this.language(),
        style: this.style(),
        mood: this.mood().trim() || null,
        lyrics: this.instrumental() ? null : this.lyrics().trim(),
        instrumental: this.instrumental(),
        fullLength: this.fullLength(),
        sourcePostId: this.sourcePostId(),
      }));
      this.songs.update((list) => [song, ...list]);
      this.expanded.set(song.id);
      await this.play(song);
      this.notice.set(this.t('studio.songs.is_ready_listen_below_download_it', [song.title]));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.the_song_could_not_be_composed')));
    } finally {
      this.busy.set(null);
    }
  }

  /** Fetches the song's audio once (with the caller's identity) and keeps a local URL for the player. */
  async play(song: Song): Promise<void> {
    if (this.audioUrls()[song.id]) return;
    try {
      const blob = await firstValueFrom(this.api.audio(song.id));
      const url = URL.createObjectURL(blob);
      this.audioUrls.update((urls) => ({ ...urls, [song.id]: url }));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.the_song_could_not_be_loaded')));
    }
  }

  async download(song: Song): Promise<void> {
    try {
      const blob = await firstValueFrom(this.api.audio(song.id));
      const ext = song.mimeType === 'audio/mpeg' ? 'mp3' : 'wav';
      saveBlob(blob, `${song.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'song'}.${ext}`);
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.the_song_could_not_be_downloaded')));
    }
  }

  remove(song: Song): void {
    this.confirmState.set({
      kind: 'delete-song',
      song,
      title: this.t('studio.songs.delete_song_2'),
      message: this.t('studio.songs.delete_this_cannot_be_undone', [song.title]),
      confirmLabel: this.t('studio.songs.delete_song'),
      tone: 'danger',
    });
  }

  async onConfirmAction(): Promise<void> {
    const state = this.confirmState();
    if (!state) return;
    if (state.kind === 'replace-lyrics') {
      this.confirmState.set(null);
      await this.runWriteLyrics();
      return;
    }
    if (state.kind === 'replace-pasted') {
      this.confirmState.set(null);
      this.applyPastedSong(state.parsed);
      return;
    }
    this.confirmBusy.set(true);
    try {
      await firstValueFrom(this.api.delete(state.song.id));
      const url = this.audioUrls()[state.song.id];
      if (url) URL.revokeObjectURL(url);
      this.songs.update((list) => list.filter((s) => s.id !== state.song.id));
      this.confirmState.set(null);
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.songs.the_song_could_not_be_deleted')));
      this.confirmState.set(null);
    } finally {
      this.confirmBusy.set(false);
    }
  }

  /** Loads a song's words and settings back into the form, to compose a new take or a variation. */
  reuse(song: Song): void {
    this.title.set(song.title);
    this.theme.set(song.theme ?? '');
    this.language.set(song.language);
    this.style.set(song.style);
    this.mood.set(song.mood ?? '');
    this.lyrics.set(song.lyrics ?? '');
    this.instrumental.set(song.instrumental);
    this.notice.set(this.t('studio.songs.loaded_change_anything_then_compose_again', [song.title]));
    this.error.set(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggle(song: Song): void {
    this.expanded.set(this.expanded() === song.id ? null : song.id);
    if (this.expanded() === song.id) void this.play(song);
  }

  styleLabel(value: string): string {
    return STYLES.find((s) => s.value === value)?.label ?? value;
  }

  duration(seconds?: number | null): string {
    if (!seconds) return '';
    const s = Math.round(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  private applySeed(seed: SongSeed | null): void {
    if (!seed || typeof seed !== 'object') return;
    if (typeof seed.theme === 'string') this.theme.set(seed.theme.slice(0, 6000));
    if (typeof seed.title === 'string') this.title.set(seed.title.slice(0, 120));
    if (seed.language === 'hi' || seed.language === 'en') this.language.set(seed.language);
    if (typeof seed.postId === 'string') this.sourcePostId.set(seed.postId.slice(0, 80));
    if (seed.theme) this.notice.set(this.t('studio.songs.the_auto_post_s_story_is'));
  }

  private clearMessages(): void {
    this.error.set(null);
    this.notice.set(null);
  }

  private message(failure: unknown, fallback: string): string {
    return failure instanceof ApiFailure || failure instanceof Error ? failure.message : fallback;
  }
}
