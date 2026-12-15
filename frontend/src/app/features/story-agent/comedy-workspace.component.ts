import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { environment } from '../../../environments/environment';
import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { ApiResponse, MyVoice } from '../../core/models/api.models';
import { EffectClip, scopeForComedyTone } from '../../core/models/effects.models';
import { StoryExportFile } from '../../core/models/story-agent.models';
import { GoogleDriveStatus, YouTubeChannel } from '../../core/models/youtube.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import {
  AutomationBackdropMotion,
  AutomationBackgroundPrompt,
  AutomationNarrativeMode,
  AutomationOverview,
  AutomationPost,
  AutomationService,
  AutomationStageSettings,
  AutomationStorageCatalog,
  AutomationVideoFormat,
  AutomationVisualEngine,
  ProceduralRenderEngine,
  SubtitleMotionPreset,
} from '../../core/services/automation.service';
import { isRenderEngine } from '../../core/services/render-engines.service';
import { EnginePickerComponent } from '../../shared/engine-picker.component';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { StoryHubNavComponent } from '../../shared/ui/story-hub-nav.component';
import { EffectsService } from '../../core/services/effects.service';
import { Song, SongsService } from '../../core/services/songs.service';
import { StatusService } from '../../core/services/status.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { ComedyReview, reviewComedyStory } from './comedy-review';
import { parseComedyStory, readComedyStoryUpload } from './comedy-story-file';
import { comedyStoryTemplate } from './comedy-story-template';
import { COMEDY_TONE_OPTIONS, ComedyToneStyle } from './comedy-templates';
import {
  CAST_ROLE_OPTIONS,
  CAST_EMOTIONS,
  CastEmotion,
  buildDeliveryDirection,
  CHARACTER_VOICE_MODEL,
  DEFAULT_EMOTION_INTENSITY,
  EMOTION_INTENSITY_LABELS,
  MAX_EXTRA_DIRECTION_CHARS,
  MAX_VOICE_RATE,
  MIN_VOICE_RATE,
  ComedyCastMember,
  createDefaultCastRoster,
  GEMINI_CAST_VOICE_OPTIONS,
  MAX_CAST_MEMBERS,
  MULTI_CAST_TEMPLATES,
  MultiCastTemplate,
  parseCastDirectivesFromScript,
  syncCastDirectivesToScript,
  restoreComedyCast,
} from './comedy-cast-library';
import { saveBlob, saveStoryFile } from './story-agent.utils';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

export type ComedyAudienceTrack = 'local' | 'international';

const MAX_BG_BYTES = 25 * 1024 * 1024;
const ALLOWED_BG_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

@Component({
  selector: 'app-comedy-workspace',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    EnginePickerComponent,
    StoryHubNavComponent,
    UiPaginationComponent,
    LoadingStateComponent,
  ],
  templateUrl: './comedy-workspace.component.html',
  styleUrl: './comedy-workspace.component.css',
})
export class ComedyWorkspaceComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stories = inject(StoryAgentService);
  private readonly effects = inject(EffectsService);
  private readonly automation = inject(AutomationService);
  private readonly studioApi = inject(ApiService);
  private readonly songsApi = inject(SongsService);
  private readonly status = inject(StatusService);
  private readonly youtube = inject(YouTubePublishService);
  readonly auth = inject(AuthService);

  readonly drives = signal<GoogleDriveStatus[]>([]);
  readonly reconnectingOAuth = signal<'channel' | 'drive' | null>(null);

  // Audience track & channel routing
  readonly audienceTrack = signal<ComedyAudienceTrack>('local');
  readonly selectedChannelId = signal<string>('');
  readonly activePostId = signal<string | null>(null);

  // Unified 3D Video Studio inputs
  readonly title = signal('');
  readonly material = signal('');
  readonly reference = signal('');
  readonly language = signal<'hi' | 'en'>('hi');
  readonly style = signal<'2D' | '3D'>('3D');
  readonly visualEngine = signal<AutomationVisualEngine>('Procedural3D');
  /** Which engine draws the 3D video. */
  readonly renderEngine = signal<ProceduralRenderEngine>('Auto');
  readonly format = signal<AutomationVideoFormat>('Vertical');
  readonly narrativeMode = signal<AutomationNarrativeMode>('ShortReel');
  readonly targetSeconds = signal(30);
  readonly voicing = signal<'CharactersOnly' | 'Narrated'>('CharactersOnly');
  readonly comedyStyle = signal<ComedyToneStyle>('DesiKhadiSitcom');
  readonly subtitlePreset = signal<SubtitleMotionPreset>('karaoke-pulse');
  readonly speakerAName = signal('पप्पू भैया');
  readonly speakerBName = signal('बबलू यार');
  readonly showTemplateDrawer = signal(false);
  readonly castRoster = signal<ComedyCastMember[]>(createDefaultCastRoster());
  readonly multiCastTemplates = MULTI_CAST_TEMPLATES;
  readonly castVoiceOptions = GEMINI_CAST_VOICE_OPTIONS;
  readonly castRoleOptions = CAST_ROLE_OPTIONS;
  readonly maxCastMembers = MAX_CAST_MEMBERS;
  readonly includeMidMemes = signal(true);
  readonly includeBackgroundMusic = signal(true);
  readonly attachedSongId = signal<string>('');

  // Auto Background Tools state
  readonly useCustomBackground = signal(false);
  readonly backgroundTemplateAssetId = signal<string | null>(null);
  readonly backgroundMotion = signal<AutomationBackdropMotion>('Still');
  readonly locationPrompt = signal('lively North Indian chai tapri courtyard, sunlit 3D cartoon style');
  readonly bgPromptData = signal<AutomationBackgroundPrompt | null>(null);
  readonly bgPromptText = signal('');
  readonly showStoragePicker = signal(false);
  readonly storageCatalog = signal<AutomationStorageCatalog | null>(null);
  readonly loadingStorage = signal(false);
  readonly selectedStorageAssetIds = signal<string[]>([]);
  readonly storageQuery = signal('');
  readonly storagePage = signal(1);
  readonly storagePageSize = signal(12);
  readonly storagePageSizeOptions: readonly number[] = [12, 24, 48];

  // Effects, songs, channels & Comedy Queue
  readonly memeLibrary = signal<EffectClip[]>([]);
  readonly selectedMemeNames = signal<string[]>([]);
  readonly memeQuery = signal('');
  readonly memePage = signal(1);
  readonly memePageSize = signal(24);
  readonly memePageSizeOptions: readonly number[] = [12, 24, 48];
  readonly comedyToneOptions = COMEDY_TONE_OPTIONS;
  readonly overview = signal<AutomationOverview | null>(null);
  readonly recentComedyPosts = signal<AutomationPost[]>([]);
  readonly songs = signal<Song[]>([]);
  readonly loadingWorkspace = signal(false);

  // Legacy JSON Story Converter & Prompt Exporter state (preserved in collapsible panel)
  readonly prompt = signal('');
  readonly reply = signal('');
  readonly review = signal<ComedyReview | null>(null);
  readonly videoPrompt = signal('');

  // Global busy / status signals
  readonly activeTab = signal<'voices' | 'setup' | 'script' | 'advanced'>('voices');
  readonly voiceCharacterId = signal('c1');
  readonly voiceEmotionOptions = CAST_EMOTIONS;
  readonly intensityLabels = EMOTION_INTENSITY_LABELS;
  readonly minVoiceRate = MIN_VOICE_RATE;
  readonly maxVoiceRate = MAX_VOICE_RATE;
  readonly maxDirectionChars = MAX_EXTRA_DIRECTION_CHARS;
  readonly myVoices = signal<MyVoice[]>([]);
  readonly voiceText = signal('नमस्ते! आज कुछ नया करके देखते हैं।');
  readonly testingVoice = signal(false);
  readonly voiceAudioUrl = signal<string | null>(null);
  readonly voiceAudioLabel = signal('');
  readonly voiceCharacter = computed(() =>
    this.castRoster().find((member) => member.id === this.voiceCharacterId()) ?? this.castRoster()[0]);
  readonly voiceDirection = computed(() => {
    const member = this.voiceCharacter();
    return member
      ? buildDeliveryDirection(member.emotion ?? 'neutral', member.intensity ?? DEFAULT_EMOTION_INTENSITY, member.direction ?? '')
      : '';
  });
  private readonly voiceSamples = new Map<string, { url: string; label: string }>();
  private voiceRevision = 0;
  readonly busy = signal(false);
  readonly busyAction = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  private lastAuthKey: string | null = null;
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  readonly ready = computed(() =>
    this.title().trim().length >= 3
    && this.material().trim().length >= 3
    && this.title().length <= 160
    && this.material().length <= 20000
    && this.reference().length <= 1000
  );

  readonly connectedChannels = computed<YouTubeChannel[]>(() => this.overview()?.connectedChannels ?? []);

  readonly comedyRules = computed(() =>
    (this.overview()?.rules ?? []).filter((r) => r.sourceType === 'FunnyComedy')
  );

  readonly comedyPosts = computed(() => {
    const byId = new Map<string, AutomationPost>();
    for (const p of this.recentComedyPosts()) {
      if (p.sourceType === 'FunnyComedy') byId.set(p.id, p);
    }
    for (const p of this.overview()?.posts ?? []) {
      if (p.sourceType === 'FunnyComedy') byId.set(p.id, p);
    }
    return [...byId.values()]
      .sort((a, b) => new Date(b.updatedAtUtc).getTime() - new Date(a.updatedAtUtc).getTime());
  });

  readonly hasActiveRenders = computed(() =>
    this.comedyPosts().some((p) => p.status === 'GeneratingVideo' || p.status === 'Publishing')
  );

  readonly filteredMemes = computed(() => {
    const q = this.memeQuery().trim().toLowerCase();
    const list = this.memeLibrary();
    if (!q) return list;
    return list.filter((m) =>
      [m.name, m.description, m.category, ...(m.tags ?? []), ...(m.scopes ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  });

  readonly pagedMemes = computed(() => {
    const list = this.filteredMemes();
    const size = Math.max(1, this.memePageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.memePage()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  readonly filteredStorageImages = computed(() => {
    const images = this.storageCatalog()?.images ?? [];
    const q = this.storageQuery().trim().toLowerCase();
    if (!q) return images;
    return images.filter((img) =>
      [img.name, img.id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  });

  readonly pagedStorageImages = computed(() => {
    const list = this.filteredStorageImages();
    const size = Math.max(1, this.storagePageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.storagePage()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  onMemeQueryChange(q: string): void {
    this.memeQuery.set(q);
    this.memePage.set(1);
  }

  onMemePageSizeChange(size: number): void {
    this.memePageSize.set(size);
    this.memePage.set(1);
  }

  onStorageQueryChange(q: string): void {
    this.storageQuery.set(q);
    this.storagePage.set(1);
  }

  onStoragePageSizeChange(size: number): void {
    this.storagePageSize.set(size);
    this.storagePage.set(1);
  }

  /** Live 3D Director Radar: scans script + location to preview which 3D Set & Interactive Hand Props will render. */
  readonly directorRadar = computed(() => {
    const src = `${this.title()} ${this.material()} ${this.locationPrompt()}`.toLowerCase();
    const setLabel =
      /barber|salon|केंची|नाई|कटिंग/.test(src) ? '💈 3D Barber Salon (Mirror, Swivel Chair & Spinning Pole)'
        : /gate|mohalla|colony|गेट|मोहल्ला/.test(src) ? '🚪 3D Colony Gate (Brick Walls, Lanterns & Iron Gate)'
        : /court|judge|अदालत|जज|तारीख/.test(src) ? '⚖️ 3D Courtroom (Judge Bench, Scales & Witness Box)'
        : /clinic|doctor|डॉक्टर|बुखार|इंजेक्शन/.test(src) ? '🩺 3D Doctor Clinic (Red Cross, Desk & Bed)'
        : /classroom|teacher|मास्टर|ब्लैकबोर्ड|स्कूल/.test(src) ? '🎓 3D Classroom (Chalkboard, Bunting & Podium)'
        : /quiz|करोड़पति|hotseat/.test(src) ? '🎯 3D Quiz Arena (Glowing Floor Rings & Podiums)'
        : /kitchen|कड़ाही|रसोई|रबड़ी/.test(src) ? '🍳 3D Home Kitchen (Stove, Kadhai & Steam)'
        : /bedroom|सो रहा|पलंग|bed/.test(src) ? '🛏️ 3D Bedroom (Charpai, Bed Lamp & Window)'
        : /chai|tapri|टपरी|चाय/.test(src) ? '☕ 3D Chai Tapri Corner'
        : '🎬 3D Dynamic Comedy Stage';

    const props: string[] = [];
    if (/केंची|कैंची|scissor|चक|कटिंग|haircut/.test(src)) props.push('✂️ Animated Chrome Scissors + Comb');
    if (/तौलिया|towel|cape|grahak|ग्राहक|barber/.test(src)) props.push('🧣 Barber Chair + Salon Cape');
    if (/चाबी|ताला|key/.test(src)) props.push('🔑 Gleaming Brass Key');
    if (/फ़ोन|फोन|phone|call/.test(src)) props.push('📱 Glowing Phone Call');
    if (/ऑर्डर|gavel|जज|अदालत/.test(src)) props.push('🔨 Judge Gavel');
    if (/चाय|tea|कुल्हड़/.test(src)) props.push('🫖 Steaming Kulhad Tea');
    if (/कड़ाही|रबड़ी|करछी|spoon/.test(src)) props.push('🥄 Copper Kadhai Ladle');
    if (/लड्डू|जलेबी|मिठाई|sweet/.test(src)) props.push('🍮 Sweet Laddoo Plate');
    if (/\bmic\b|microphone|माइक|\bquiz\b/.test(src)) props.push('🎤 Studio Mic');
    if (/इंजेक्शन|सुई|injection|stethoscope|डॉक्टर/.test(src)) props.push('🩺 Stethoscope / Syringe');
    if (/हवलदार|पुलिस|डंडा|baton/.test(src)) props.push('🪵 Police Baton');
    if (/आरती|दीया|diya/.test(src)) props.push('🪔 Animated Aarti Diya');
    if (/बांसुरी|बाँसुरी|flute/.test(src)) props.push('🪈 Krishna Bansuri Flute');
    if (props.length === 0) props.push('🎭 Expressive Gestures & Lip-Sync');

    const castMatches = Array.from(this.material().matchAll(/^\[([^\]]+)\]:/gm))
      .map((m) => m[1].trim())
      .filter((n) => !/^(SCENE|CAST|SHOT|CAMERA|PROP|ACTION|STAGE|MEME)$/i.test(n));
    const activeCast = Array.from(new Set([
      this.speakerAName().trim(),
      this.speakerBName().trim(),
      ...castMatches,
    ].filter(Boolean))).slice(0, 5);

    return { setLabel, props, activeCast };
  });

  readonly selectedChannel = computed<YouTubeChannel | null>(() => {
    const id = this.selectedChannelId();
    const list = this.connectedChannels();
    return (id ? list.find((c) => c.channelId === id) : null) ?? list[0] ?? null;
  });

  readonly isSeriousChannelSelected = computed(() => {
    const ch = this.selectedChannel();
    if (!ch) return false;
    return this.isDevotionalHandleOrTitle(ch.channelHandle, ch.channelTitle);
  });

  readonly selectedChannelDrive = computed<GoogleDriveStatus | null>(() => {
    const ch = this.selectedChannel();
    const list = this.drives();
    if (list.length === 0) return null;
    return (ch ? list.find((d) => d.channelId === ch.channelId) : null) ?? list.find((d) => !d.channelId) ?? list[0] ?? null;
  });

  reconnectSelectedChannel(): void {
    if (!this.requireSignIn('reconnect your YouTube channel')) return;
    this.reconnectingOAuth.set('channel');
    this.youtube.startConnect('/automation/comedy').subscribe({
      next: (url) => { window.location.href = url; },
      error: (e: Error) => { this.reconnectingOAuth.set(null); this.error.set(e.message); },
    });
  }

  reconnectDrive(): void {
    if (!this.requireSignIn('connect Google Drive')) return;
    this.reconnectingOAuth.set('drive');
    this.youtube.startDriveConnect('/automation/comedy', this.selectedChannelId() || null).subscribe({
      next: (url) => { window.location.href = url; },
      error: (e: Error) => { this.reconnectingOAuth.set(null); this.error.set(e.message); },
    });
  }

  constructor() {
    effect(() => {
      this.voiceCharacter();
      this.voiceText();
      this.voiceAudioUrl.set(null);
    });
    this.effects.list({}, true).subscribe({
      next: (list) => {
        const preferred = scopeForComedyTone(this.comedyStyle());
        const sorted = [...list].sort((a, b) =>
          Number(b.category === 'Reaction') - Number(a.category === 'Reaction')
          || Number((b.scopes ?? []).includes(preferred)) - Number((a.scopes ?? []).includes(preferred))
          || Number((b.scopes ?? []).includes('comedy-all')) - Number((a.scopes ?? []).includes('comedy-all')));
        this.memeLibrary.set(sorted);
        const autoPick = sorted
          .filter((c) => c.category === 'Reaction')
          .slice(0, 10)
          .map((c) => c.name);
        if (autoPick.length) this.selectedMemeNames.set(autoPick);
      },
      error: () => { /* meme library optional for guests */ },
    });

    effect(() => {
      const authed = this.auth.isAuthenticated();
      const key = authed ? (this.auth.user()?.userId || 'authenticated') : 'guest';
      if (key === this.lastAuthKey) return;
      this.lastAuthKey = key;
      this.clearVoiceSamples();
      this.myVoices.set([]);
      this.castRoster.set(createDefaultCastRoster());
      this.restoreSavedCast(false);
      if (authed) {
        this.studioApi.listMyVoices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (voices) => { if (this.lastAuthKey === key) this.myVoices.set(voices); },
          error: () => { /* own voices are optional */ },
        });
        void this.loadWorkspaceData(this.overview() !== null);
      } else {
        this.overview.set(null);
        this.songs.set([]);
        this.storageCatalog.set(null);
      }
    });

    this.pollHandle = setInterval(() => {
      if (this.auth.isAuthenticated() && this.hasActiveRenders()) {
        void this.loadWorkspaceData(true);
      }
    }, 5_000);

    this.destroyRef.onDestroy(() => {
      if (this.pollHandle) clearInterval(this.pollHandle);
      this.clearVoiceSamples();
    });
  }

  private get castStorageKey(): string {
    return `animstudio.comedy.cast.v1.${this.auth.user()?.userId ?? 'guest'}`;
  }

  saveCast(): void {
    this.error.set(null);
    try {
      const roster = restoreComedyCast(this.castRoster());
      localStorage.setItem(this.castStorageKey, JSON.stringify(roster));
      this.notice.set(this.t('studio.comedyWorkspace.cast_voices_and_preferred_emotions_saved'));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.could_not_save_the_cast_on')));
    }
  }

  restoreSavedCast(announce = true): void {
    if (announce) this.error.set(null);
    try {
      const raw = localStorage.getItem(this.castStorageKey);
      if (!raw) {
        if (announce) this.notice.set(this.t('studio.comedyWorkspace.no_saved_cast_yet_choose_your'));
        return;
      }
      const roster = restoreComedyCast(JSON.parse(raw));
      this.castRoster.set(roster);
      this.applyCastRosterToScript(roster);
      this.voiceCharacterId.set(roster[0].id);
      if (announce) this.notice.set(this.t('studio.comedyWorkspace.saved_cast_restored_without_adding_duplicate'));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.could_not_restore_the_saved_cast')));
    }
  }

  selectVoiceCharacter(id: string): void {
    this.voiceCharacterId.set(id);
    this.voiceAudioUrl.set(null);
  }

  setVoiceEmotion(emotion: CastEmotion): void {
    this.updateVoiceSettings({ emotion });
  }

  updateVoiceSettings(patch: Partial<ComedyCastMember>): void {
    const member = this.voiceCharacter();
    if (member) this.updateCastMember(member.id, patch);
    this.voiceAudioUrl.set(null);
  }

  intensityLabel(level: number | undefined): string {
    return this.intensityLabels[(level ?? DEFAULT_EMOTION_INTENSITY) - 1] ?? '';
  }

  async testCharacterVoice(): Promise<void> {
    if (this.testingVoice() || !this.requireSignIn('test a character voice')) return;
    const member = this.voiceCharacter();
    const text = this.voiceText().trim();
    if (!member || !text || text.length > 300) {
      this.error.set(this.t('studio.comedyWorkspace.choose_a_character_and_enter_a'));
      return;
    }
    const authKey = this.castStorageKey;
    const revision = this.voiceRevision;
    const emotion = member.emotion ?? 'neutral';
    const intensity = member.intensity ?? DEFAULT_EMOTION_INTENSITY;
    const style = this.voiceDirection();
    const rate = Math.min(MAX_VOICE_RATE, Math.max(MIN_VOICE_RATE, member.rate ?? 1));
    const myVoice = this.myVoices().find((voice) => voice.id === member.myVoiceId);
    const request = {
      text, voiceId: member.voiceId, engine: 'gemini-tts', model: CHARACTER_VOICE_MODEL, rate, style,
      ...(myVoice ? { myVoiceId: myVoice.id } : {}),
    };
    const key = JSON.stringify([authKey, request]);
    const label = `${member.name} · ${myVoice ? `${myVoice.name} (via ${member.voiceId})` : member.voiceId}`
      + ` · ${emotion}${emotion === 'neutral' ? '' : ` ${this.intensityLabel(intensity).toLowerCase()}`} · ${rate}x`;
    this.error.set(null);
    const existing = this.voiceSamples.get(key);
    if (existing) {
      this.voiceAudioUrl.set(existing.url);
      this.voiceAudioLabel.set(existing.label);
      this.notice.set(this.t('studio.comedyWorkspace.reused_this_voice_test_no_new'));
      return;
    }
    this.testingVoice.set(true);
    this.voiceAudioUrl.set(null);
    try {
      // Converting into the user's own voice runs locally and can take a couple of minutes the first time.
      const blob = await firstValueFrom(this.studioApi.speakLine(request)
        .pipe(timeout(myVoice ? 300_000 : 90_000), takeUntilDestroyed(this.destroyRef)));
      if (revision !== this.voiceRevision || this.destroyRef.destroyed) return;
      if (!blob.size) throw new Error('The speech service returned empty audio.');
      const sample = { url: URL.createObjectURL(blob), label };
      if (this.voiceSamples.size >= 12) {
        const oldest = this.voiceSamples.entries().next().value;
        if (oldest) {
          URL.revokeObjectURL(oldest[1].url);
          this.voiceSamples.delete(oldest[0]);
        }
      }
      this.voiceSamples.set(key, sample);
      const current = this.voiceCharacter();
      if (current?.id !== member.id || current.voiceId !== member.voiceId
        || this.voiceDirection() !== style || (current.rate ?? 1) !== (member.rate ?? 1)
        || current.myVoiceId !== member.myVoiceId || this.voiceText().trim() !== text) return;
      this.voiceAudioLabel.set(sample.label);
      this.voiceAudioUrl.set(sample.url);
      this.notice.set(this.t('studio.comedyWorkspace.voice_test_ready_press_play_below'));
    } catch (failure: unknown) {
      if (revision === this.voiceRevision && !this.destroyRef.destroyed) {
        this.error.set(this.message(failure, this.t('studio.comedyWorkspace.could_not_generate_the_voice_test')));
      }
    } finally {
      this.testingVoice.set(false);
    }
  }

  private clearVoiceSamples(): void {
    this.voiceRevision++;
    this.voiceAudioUrl.set(null);
    for (const sample of this.voiceSamples.values()) URL.revokeObjectURL(sample.url);
    this.voiceSamples.clear();
  }

  onVoicePlaybackError(): void {
    const url = this.voiceAudioUrl();
    for (const [key, sample] of this.voiceSamples) {
      if (sample.url === url) {
        URL.revokeObjectURL(sample.url);
        this.voiceSamples.delete(key);
      }
    }
    this.voiceAudioUrl.set(null);
    this.error.set(this.t('studio.comedyWorkspace.the_voice_test_could_not_be'));
  }

  async loadWorkspaceData(background = false): Promise<void> {
    if (!this.auth.isAuthenticated()) return;
    if (!background) this.loadingWorkspace.set(true);
    try {
      const ov = await firstValueFrom(this.automation.getOverview(undefined, background));
      this.overview.set(ov);
      if (!background || this.recentComedyPosts().length === 0) {
        const y1 = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
        const y2 = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
        void Promise.allSettled([
          firstValueFrom(this.automation.getOverview(y1, true)),
          firstValueFrom(this.automation.getOverview(y2, true)),
        ]).then((results) => {
          const merged: AutomationPost[] = [];
          for (const r of results) {
            if (r.status === 'fulfilled') {
              merged.push(...(r.value.posts ?? []).filter((p) => p.sourceType === 'FunnyComedy'));
            }
          }
          if (merged.length > 0) this.recentComedyPosts.set(merged);
        });
      }
      if (!this.selectedChannelId() && ov.connectedChannels.length > 0) {
        this.pickDefaultChannelForTrack(this.audienceTrack(), ov.connectedChannels);
      }
      if (this.songs().length === 0 || !background) {
        try {
          const songRes = await firstValueFrom(this.songsApi.list(background));
          this.songs.set(songRes.songs ?? []);
        } catch {
          /* songs list optional */
        }
      }
      if (this.drives().length === 0 || !background) {
        this.youtube.driveConnections().subscribe({
          next: (list) => this.drives.set(list ?? []),
          error: () => { /* optional */ },
        });
      }
    } catch (failure: unknown) {
      if (!background) {
        this.error.set(this.message(failure, this.t('studio.comedyWorkspace.could_not_load_comedy_auto_post')));
      }
    } finally {
      if (!background) this.loadingWorkspace.set(false);
    }
  }

  selectAudienceTrack(track: ComedyAudienceTrack): void {
    this.audienceTrack.set(track);
    if (track === 'international') {
      this.language.set('en');
      if (this.comedyStyle() === 'Auto' || this.comedyStyle() === 'DesiKhadiSitcom' || this.comedyStyle() === 'KhadiBhasha' || this.comedyStyle() === 'TuTadak') {
        this.comedyStyle.set('GlobalSlapstick');
      }
      if (this.speakerAName() === 'पप्पू भैया') this.speakerAName.set('Woody Buddy');
      if (this.speakerBName() === 'बबलू यार') this.speakerBName.set('Cuppy Mug');
      this.locationPrompt.set('stylized glowing doorway gauntlet stage with bouncy spring props, 3D cartoon style');
    } else {
      this.language.set('hi');
      if (this.comedyStyle() === 'Auto' || this.comedyStyle() === 'GlobalSlapstick' || this.comedyStyle() === 'TankSeries') {
        this.comedyStyle.set('DesiKhadiSitcom');
      }
      if (this.speakerAName() === 'Woody Buddy') this.speakerAName.set('पप्पू भैया');
      if (this.speakerBName() === 'Cuppy Mug') this.speakerBName.set('बबलू यार');
      this.locationPrompt.set('lively North Indian chai tapri courtyard, steaming kettle, warm sunlit 3D cartoon style');
    }
    this.pickDefaultChannelForTrack(track, this.connectedChannels());
  }

  private isDevotionalHandleOrTitle(handle?: string | null, title?: string | null): boolean {
    const hay = `${handle ?? ''} ${title ?? ''}`.toLowerCase();
    return ['bhakti', 'panchang', 'sanatan', 'katha', 'purana', 'mantra', 'aarti', 'mandir', 'devotional', 'shiv', 'krishna']
      .some((tok) => hay.includes(tok));
  }

  private pickDefaultChannelForTrack(track: ComedyAudienceTrack, channels: YouTubeChannel[]): void {
    if (!channels.length) return;
    // 1. Prefer configured FunnyComedy rule channel (when it is not a devotional channel)
    const rule = this.comedyRules().find((r) =>
      track === 'international'
        ? r.language === 'en'
        : r.language !== 'en'
    );
    if (rule?.targetChannelId) {
      const configured = channels.find((c) => c.channelId === rule.targetChannelId);
      if (configured && !this.isDevotionalHandleOrTitle(configured.channelHandle, configured.channelTitle)) {
        this.selectedChannelId.set(configured.channelId);
        return;
      }
    }

    if (track === 'international') {
      const intl = channels.find((c) => {
        const hay = `${c.channelHandle ?? ''} ${c.channelTitle}`.toLowerCase();
        return !this.isDevotionalHandleOrTitle(c.channelHandle, c.channelTitle)
          && (hay.includes('global') || hay.includes('tank') || hay.includes('toon') || hay.includes('world') || hay.includes('en'))
          && !hay.includes('keshav-anim-ff');
      }) ?? channels.find((c) => !this.isDevotionalHandleOrTitle(c.channelHandle, c.channelTitle));
      if (intl) {
        this.selectedChannelId.set(intl.channelId);
        return;
      }
    } else {
      const desi = channels.find((c) => {
        const hay = `${c.channelHandle ?? ''} ${c.channelTitle}`.toLowerCase();
        return !this.isDevotionalHandleOrTitle(c.channelHandle, c.channelTitle)
          && (hay.includes('keshav-anim-ff') || hay.includes('comedy') || hay.includes('funny') || hay.includes('anim'));
      }) ?? channels.find((c) => !this.isDevotionalHandleOrTitle(c.channelHandle, c.channelTitle));
      if (desi) {
        this.selectedChannelId.set(desi.channelId);
        return;
      }
    }
    this.selectedChannelId.set(channels[0].channelId);
  }

  toggleMemeName(name: string): void {
    const cur = this.selectedMemeNames();
    this.selectedMemeNames.set(cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]);
  }

  addCastMember(): void {
    const cur = this.castRoster();
    if (cur.length >= MAX_CAST_MEMBERS) return;
    const extras: readonly Omit<ComedyCastMember, 'id'>[] = [
      { name: 'राजू दोस्त', role: 'scholar', look: 'green tee, spiky hair, confused eyes', voiceId: 'Sadachbia' },
      { name: 'शर्मा आंटी', role: 'woman', look: 'pink saree, sharp tongue, wagging finger', voiceId: 'Kore' },
      { name: 'रामू चौकीदार', role: 'king', look: 'khaki uniform, baton, stiff moustache', voiceId: 'Alnilam' },
      { name: 'पिंटू बालक', role: 'child', look: 'blue hoodie, sideways cap, giggling', voiceId: 'Puck' },
      { name: 'दरोगा जी', role: 'elder', look: 'brown jacket, thick glasses, angry glare', voiceId: 'Orus' },
    ];
    const usedNames = new Set(cur.map((c) => c.name.trim().toLowerCase()));
    const nextTpl = extras.find((e) => !usedNames.has(e.name.toLowerCase())) ?? {
      name: `किरदार ${cur.length + 1}`,
      role: 'scholar' as const,
      look: 'vibrant sweater, expressive eyes',
      voiceId: GEMINI_CAST_VOICE_OPTIONS[cur.length % GEMINI_CAST_VOICE_OPTIONS.length].id,
    };
    const nextRoster: ComedyCastMember[] = [...cur, { id: `c${Date.now()}_${cur.length}`, ...nextTpl }];
    this.castRoster.set(nextRoster);
    this.applyCastRosterToScript(nextRoster);
    this.notice.set(this.t('studio.comedyWorkspace.added_character_cast_ready', [nextTpl.name, nextRoster.length, MAX_CAST_MEMBERS]));
  }

  removeCastMember(id: string): void {
    const cur = this.castRoster();
    if (cur.length <= 2) return;
    const nextRoster = cur.filter((c) => c.id !== id);
    this.castRoster.set(nextRoster);
    this.applyCastRosterToScript(nextRoster);
  }

  updateCastMember(id: string, patch: Partial<ComedyCastMember>): void {
    const prevMember = this.castRoster().find((c) => c.id === id);
    const nextRoster = this.castRoster().map((c) => (c.id === id ? { ...c, ...patch } : c));
    this.castRoster.set(nextRoster);
    if (prevMember && patch.name && patch.name.trim() && patch.name.trim() !== prevMember.name.trim()) {
      const oldTag = `[${prevMember.name.trim()}]:`;
      const newTag = `[${patch.name.trim()}]:`;
      if (this.material().includes(oldTag)) {
        this.material.set(this.material().split(oldTag).join(newTag));
      }
    }
    this.applyCastRosterToScript(nextRoster);
  }

  insertLineForCharacter(member: ComedyCastMember): void {
    const cleanName = (member.name || 'Character').trim();
    const cur = this.material().trimEnd();
    this.material.set(`${cur ? cur + '\n' : ''}[${cleanName}]: (${member.emotion ?? 'angry'}) `);
    this.notice.set(this.t('studio.comedyWorkspace.inserted_spoken_dialogue_cue_for_at', [cleanName]));
  }

  insertMultiCastTemplate(tpl: MultiCastTemplate, mode: 'replace' | 'append'): void {
    this.audienceTrack.set('local');
    this.language.set('hi');
    this.comedyStyle.set(tpl.comedyStyle);
    const clonedCast = tpl.cast.map((c) => ({ ...c }));
    this.castRoster.set(clonedCast);
    this.speakerAName.set(clonedCast[0]?.name || 'पप्पू भैया');
    this.speakerBName.set(clonedCast[1]?.name || 'बबलू यार');
    this.locationPrompt.set(tpl.locationPrompt);
    // Preserve user's Vertical 9:16 vs Wide 16:9 format selection! Adapt duration only when appropriate.
    if (this.format() === 'Vertical' && this.targetSeconds() > 55) {
      this.targetSeconds.set(45);
    } else if (this.format() === 'Wide' && this.targetSeconds() < 60) {
      this.targetSeconds.set(90);
    }

    if (mode === 'replace') {
      this.title.set(tpl.title);
      this.material.set(syncCastDirectivesToScript(tpl.sceneBody, clonedCast));
    } else {
      const merged = `${this.material().trimEnd()}\n\n${tpl.sceneBody}`;
      this.material.set(syncCastDirectivesToScript(merged, clonedCast));
    }
    this.showTemplateDrawer.set(false);
    this.notice.set(
      this.t('studio.comedyWorkspace.cast_5', [mode === 'replace' ? 'Loaded' : 'Inserted', tpl.label, clonedCast.length, this.format() === 'Vertical' ? '9:16 Shorts' : '16:9 Wide']),
    );
  }

  private applyCastRosterToScript(roster: readonly ComedyCastMember[]): void {
    if (roster[0]) this.speakerAName.set(roster[0].name);
    if (roster[1]) this.speakerBName.set(roster[1].name);
    this.material.set(syncCastDirectivesToScript(this.material(), roster));
  }

  onScriptEdited(value: string): void {
    this.material.set(value);
    const parsed = parseCastDirectivesFromScript(value);
    if (parsed) {
      const current = this.castRoster();
      this.castRoster.set(parsed.map((member) => {
        const saved = current.find((existing) => existing.name === member.name);
        return saved
          ? { ...member, emotion: saved.emotion, intensity: saved.intensity, rate: saved.rate, direction: saved.direction, myVoiceId: saved.myVoiceId }
          : member;
      }));
      if (parsed[0]) this.speakerAName.set(parsed[0].name);
      if (parsed[1]) this.speakerBName.set(parsed[1].name);
    }
  }

  private prepareCastScriptPayload(): string | null {
    const raw = this.material().trim();
    if (!raw) return null;
    if (/^\s*\[(?:CAST|पात्र|CHARACTER|CHARACTERS)\]\s*:/im.test(raw)) return raw;
    return syncCastDirectivesToScript(raw, this.castRoster());
  }

  applyAutoComedyPreset(track: 'desi' | 'international' | 'tank' | 'mjo-barber' | 'mjo-gate' = 'desi'): void {
    this.activePostId.set(null);
    this.style.set('3D');
    this.visualEngine.set('Procedural3D');
    this.format.set('Vertical');
    this.targetSeconds.set(30);
    this.voicing.set('CharactersOnly');
    this.includeMidMemes.set(true);
    if (track === 'international') {
      this.selectAudienceTrack('international');
      this.comedyStyle.set('GlobalSlapstick');
      this.speakerAName.set('Woody Buddy');
      this.speakerBName.set('Cuppy Mug');
      this.title.set('Midnight Trophy Heist 😂 | #Shorts');
      this.material.set(
        '[SCENE]: bedroom | night | playful\n' +
        '[Woody Buddy]: (sleeping) Zzz... sneaking out for the golden trophy in five minutes...\n' +
        '[Cuppy Mug]: (angry, pointing) Wake up! Why are your shoes already by the door?!\n' +
        '[Woody Buddy]: (waking up, surprised) Whoa! Caught red-handed before I even left the bed!\n' +
        '[SCENE]: doorway set | day | slapstick\n' +
        '[Woody Buddy]: (walking) Okay okay, tip-toeing silently through the hallway now...\n' +
        '[MEME]: brain_buffering | LOOK BEHIND THE DOOR!\n' +
        '[Cuppy Mug]: (laughing) Spoiler alert: both doors open straight onto the bouncy sky bridge!',
      );
      this.notice.set(this.t('studio.comedyWorkspace.applied_international_3d_slapstick_loop_preset'));
    } else if (track === 'tank') {
      this.selectAudienceTrack('international');
      this.comedyStyle.set('TankSeries');
      this.speakerAName.set('KV-Tiny Tank');
      this.speakerBName.set('Blitz Tank');
      this.title.set('KV-Mini vs Mega Cannon Trap | Cartoon Tank Series | EP 01');
      this.material.set(
        '[SCENE]: tank arena | sunset | dramatic\n' +
        '[KV-Tiny Tank]: (proud) Step aside tiny tank — one blast from this mega cannon ends the whole episode!\n' +
        '[Blitz Tank]: (surprised) Bro wait, did you check what ammo you actually loaded in that barrel?!\n' +
        '[MEME]: shocked_face | WRONG AMMO LOADED!\n' +
        '[KV-Tiny Tank]: (confused) Wait... why did my super cannon shoot a bouncy rubber duck?!\n' +
        '[Blitz Tank]: (laughing) Victory by rubber ducky — see you next episode!',
      );
      this.notice.set(this.t('studio.comedyWorkspace.applied_international_cartoon_tank_series_ep'));
    } else if (track === 'mjo-barber') {
      const barberTpl = MULTI_CAST_TEMPLATES[0];
      this.insertMultiCastTemplate(barberTpl, 'replace');
      this.notice.set(this.t('studio.comedyWorkspace.applied_cast_angry_mjo_logic_progressive', [barberTpl.label, this.format() === 'Vertical' ? '9:16 Shorts' : '16:9 Wide']));
    } else if (track === 'mjo-gate') {
      const gateTpl = MULTI_CAST_TEMPLATES.find((t) => t.id === 'mjo-mohalla-gate') ?? MULTI_CAST_TEMPLATES[0];
      this.insertMultiCastTemplate(gateTpl, 'replace');
      this.notice.set(this.t('studio.comedyWorkspace.applied_cast_angry_mohalla_drama', [gateTpl.label, this.format() === 'Vertical' ? '9:16 Shorts' : '16:9 Wide']));
    } else {
      this.selectAudienceTrack('local');
      this.comedyStyle.set('DesiKhadiSitcom');
      this.speakerAName.set('पप्पू भैया');
      this.speakerBName.set('बबलू यार');
      this.title.set('आधी रात का रबड़ी कांड 😂 | EP 01');
      this.material.set(
        '[SCENE]: bedroom | night | playful\n' +
        '[पप्पू भैया]: (sleeping) ख्र्र्र... बस पाँच मिनट... रसोई से गरम रबड़ी की खुशबू आ रही है...\n' +
        '[बबलू यार]: (waking up, confused) अरे पप्पू! आधी रात को ये रसोई में कड़ाही कौन खड़का रहा है?!\n' +
        '[SCENE]: kitchen | night | mischievous\n' +
        '[पप्पू भैया]: (walking, eating) आहाहा! आज मलाईदार रबड़ी अकेले साफ कर दूँगा...\n' +
        '[MEME]: shocked_face | रबड़ी चोर लाइव पकड़ा गया!\n' +
        '[बबलू यार]: (angry, pointing) पकड़ लिया बे! सारी रबड़ी अकेले चट कर गया नालायक?!\n' +
        '[पप्पू भैया]: (shocked) अरे नहीं यार! मैं तो बस चेक कर रहा था कि कड़ाही गरम है या ठंडी!\n' +
        '[बबलू यार]: (facepalm, laughing) अबे पूरी रबड़ी चाट के टेम्परेचर चेक होता है क्या?!',
      );
      this.notice.set(this.t('studio.comedyWorkspace.applied_desi_mjo_style_multi_scene'));
    }
    const preferred = scopeForComedyTone(this.comedyStyle());
    const autoPick = [...this.memeLibrary()]
      .sort((a, b) =>
        Number((b.scopes ?? []).includes(preferred)) - Number((a.scopes ?? []).includes(preferred))
        || Number(b.category === 'Reaction') - Number(a.category === 'Reaction'))
      .slice(0, 10)
      .map((c) => c.name);
    if (autoPick.length) this.selectedMemeNames.set(autoPick);
  }

  startNewEpisode(): void {
    this.activePostId.set(null);
    this.title.set('');
    this.material.set('');
    this.backgroundTemplateAssetId.set(null);
    this.bgPromptData.set(null);
    this.bgPromptText.set('');
    this.notice.set(this.t('studio.comedyWorkspace.started_a_fresh_episode_draft'));
    this.error.set(null);
  }

  // ---------------------------------------------------------------- Dual Local + International Autopilot Setup

  async bootstrapDualPipelines(): Promise<void> {
    if (!this.requireSignIn('setup Dual Local & International pipelines')) return;
    await this.runBusy('bootstrap', async () => {
      const res = await firstValueFrom(this.automation.bootstrapDualComedy());
      await this.loadWorkspaceData(false);
      this.notice.set(
        res.createdCount > 0
          ? this.t('studio.comedyWorkspace.ready_added_new_pipeline_s_both', [res.createdCount, res.rules.length])
          : this.t('studio.comedyWorkspace.both_local_international_3d_comedy_pipelines', [res.rules.length]),
      );
    });
  }

  // ---------------------------------------------------------------- Direct 3D / AI MP4 Creation & Rendering

  setRenderEngine(engine: string | null | undefined): void {
    this.renderEngine.set(isRenderEngine(engine) ? engine : 'Auto');
  }

  async createOrRenderPost(action: 'draft' | 'render3d' | 'renderAi'): Promise<void> {
    if (!this.requireSignIn('create and render 3D Comedy MP4 videos')) return;
    if (this.title().trim().length < 3) {
      this.error.set(this.t('studio.comedyWorkspace.enter_an_episode_title_at_least'));
      return;
    }

    const engineToUse: AutomationVisualEngine =
      action === 'render3d' ? 'Procedural3D'
        : this.visualEngine() === 'Procedural3D' ? 'AiRealisticStory' : this.visualEngine();

    await this.runBusy(`studio-${action}`, async () => {
      let postId = this.activePostId();
      if (postId) {
        const stage = this.currentStageSettings();
        await firstValueFrom(this.automation.updatePost(postId, {
          title: this.title().trim(),
          script: this.material().trim() || undefined,
          targetChannelId: this.selectedChannel()?.channelId ?? null,
          language: this.audienceTrack() === 'international' ? 'en' : 'hi',
          format: this.format(),
          targetSeconds: this.targetSeconds(),
          subtitlePreset: this.subtitlePreset(),
          speakerAName: this.speakerAName().trim() || null,
          speakerBName: this.speakerBName().trim() || null,
        }));
        await firstValueFrom(this.automation.saveStage(postId, stage));

        if (action === 'render3d') {
          await firstValueFrom(this.automation.generateAnimatedVideo(postId, {
            durationSeconds: this.targetSeconds(),
            resolution: '720p',
            format: this.format(),
            enableCharacterDialogue: true,
            subtitlePreset: this.subtitlePreset(),
            speakerAName: this.speakerAName().trim() || null,
            speakerBName: this.speakerBName().trim() || null,
            narrativeMode: this.narrativeMode(),
            attachedAssetIds: this.selectedStorageAssetIds(),
            renderEngine: this.renderEngine(),
          }));
        } else if (action === 'renderAi') {
          await firstValueFrom(this.automation.generateVideo(postId, {
            visualEngine: engineToUse,
            narrativeMode: this.narrativeMode(),
            targetSeconds: this.targetSeconds(),
            attachedAssetIds: this.selectedStorageAssetIds(),
          }));
        }
      } else {
        const created = await firstValueFrom(this.automation.createComedyPost({
          title: this.title().trim(),
          scriptOrIdeas: this.prepareCastScriptPayload(),
          audienceTrack: this.audienceTrack(),
          language: this.audienceTrack() === 'international' ? 'en' : 'hi',
          comedyStyle: this.comedyStyle(),
          format: this.format(),
          narrativeMode: this.narrativeMode(),
          visualEngine: action === 'render3d' ? 'Procedural3D' : engineToUse,
          targetSeconds: this.targetSeconds(),
          speakerAName: this.speakerAName().trim() || null,
          speakerBName: this.speakerBName().trim() || null,
          subtitlePreset: this.subtitlePreset(),
          enableCharacterDialogue: true,
          includeMidMemes: this.includeMidMemes(),
          includeBackgroundMusic: this.includeBackgroundMusic(),
          backgroundTemplateAssetId: this.useCustomBackground() ? this.backgroundTemplateAssetId() : null,
          backgroundMotion: this.backgroundMotion(),
          locationPrompt: this.locationPrompt().trim() || null,
          attachedSongId: this.attachedSongId() || null,
          targetChannelId: this.selectedChannel()?.channelId ?? null,
          attachedAssetIds: this.selectedStorageAssetIds(),
          renderAction: action,
          renderEngine: action === 'render3d' ? this.renderEngine() : undefined,
        }));
        this.activePostId.set(created.id);
        postId = created.id;
      }

      await this.loadWorkspaceData(false);
      this.notice.set(
        action === 'draft'
          ? this.t('studio.comedyWorkspace.saved_the_comedy_episode_draft_review')
          : action === 'render3d'
            ? this.t('studio.comedyWorkspace.3d_comedy_render_started_preview_check')
            : this.t('studio.comedyWorkspace.ai_video_generation_triggered_live_status'),
      );
    });
  }

  // ---------------------------------------------------------------- Auto Background Tools inside /comedy

  private currentStageSettings(): AutomationStageSettings {
    return {
      backgroundTemplateAssetId: this.useCustomBackground() ? this.backgroundTemplateAssetId() : null,
      locationPrompt: this.locationPrompt().trim() || null,
      includeBackgroundMusic: this.includeBackgroundMusic(),
      followScriptExactly: true,
      attachedSongId: this.attachedSongId() || null,
      backgroundMotion: this.backgroundMotion(),
    };
  }

  private async ensureDraftPostId(): Promise<string> {
    const existing = this.activePostId();
    if (existing) return existing;
    const seedTitle = this.title().trim().length >= 3
      ? this.title().trim()
      : (this.audienceTrack() === 'international'
        ? 'Global 3D Comedy Short 😂'
        : 'देसी टपरी कॉमेडी शॉर्ट 😂');
    if (this.title().trim().length < 3) this.title.set(seedTitle);
    const created = await firstValueFrom(this.automation.createComedyPost({
      title: seedTitle,
      scriptOrIdeas: this.prepareCastScriptPayload(),
      audienceTrack: this.audienceTrack(),
      language: this.audienceTrack() === 'international' ? 'en' : 'hi',
      comedyStyle: this.comedyStyle(),
      format: this.format(),
      narrativeMode: this.narrativeMode(),
      visualEngine: this.visualEngine(),
      targetSeconds: this.targetSeconds(),
      speakerAName: this.speakerAName().trim() || null,
      speakerBName: this.speakerBName().trim() || null,
      subtitlePreset: this.subtitlePreset(),
      includeMidMemes: this.includeMidMemes(),
      includeBackgroundMusic: this.includeBackgroundMusic(),
      locationPrompt: this.locationPrompt().trim() || null,
      targetChannelId: this.selectedChannel()?.channelId ?? null,
      renderAction: 'draft',
    }));
    this.activePostId.set(created.id);
    await this.loadWorkspaceData(true);
    return created.id;
  }

  async buildBackgroundPrompt(): Promise<void> {
    if (!this.requireSignIn('build AI background prompts')) return;
    await this.runBusy('bg-prompt', async () => {
      this.useCustomBackground.set(true);
      const postId = await this.ensureDraftPostId();
      const built = await firstValueFrom(this.automation.backgroundPicturePrompt(postId, this.currentStageSettings()));
      this.bgPromptData.set(built);
      this.bgPromptText.set(built.prompt);
      this.notice.set(this.t('studio.comedyWorkspace.built_background_prompt_x_edit_or', [built.aspectRatio, built.width, built.height]));
    });
  }

  async generateAiBackground(): Promise<void> {
    if (!this.requireSignIn('generate an AI 3D background plate')) return;
    await this.runBusy('bg-generate', async () => {
      this.useCustomBackground.set(true);
      const postId = await this.ensureDraftPostId();
      const promptToUse = this.bgPromptText().trim() || null;
      const result = await firstValueFrom(
        this.automation.generateBackgroundPicture(postId, this.currentStageSettings(), promptToUse),
      );
      this.backgroundTemplateAssetId.set(result.assetId);
      if (result.prompt && !this.bgPromptText().trim()) this.bgPromptText.set(result.prompt);
      await firstValueFrom(this.automation.saveStage(postId, this.currentStageSettings()));
      this.storageCatalog.set(null);
      await this.loadWorkspaceData(true);
      this.notice.set(this.t('studio.comedyWorkspace.generated_ai_background_image_saved_to', [result.provider]));
    });
  }

  async uploadBackgroundImage(event: Event): Promise<void> {
    if (!this.requireSignIn('upload a background image')) return;
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!ALLOWED_BG_MIME.has(file.type)) {
      this.error.set(this.t('studio.comedyWorkspace.pick_a_png_jpg_or_webp'));
      return;
    }
    if (file.size > MAX_BG_BYTES) {
      this.error.set(this.t('studio.comedyWorkspace.background_image_exceeds_mb_limit'));
      return;
    }
    await this.runBusy('bg-upload', async () => {
      this.useCustomBackground.set(true);
      const { projectId } = await firstValueFrom(this.automation.backgroundTemplateProject());
      const asset = await firstValueFrom(this.studioApi.uploadAsset(projectId, file));
      this.backgroundTemplateAssetId.set(asset.id);
      if (this.activePostId()) {
        await firstValueFrom(this.automation.saveStage(this.activePostId()!, this.currentStageSettings()));
      }
      this.storageCatalog.set(null);
      this.notice.set(this.t('studio.comedyWorkspace.uploaded_background_image_attached_to_your'));
    });
  }

  async toggleStoragePicker(): Promise<void> {
    if (!this.requireSignIn('browse Studio Storage images')) return;
    const next = !this.showStoragePicker();
    this.showStoragePicker.set(next);
    if (next && !this.storageCatalog()) {
      this.loadingStorage.set(true);
      try {
        const cat = await firstValueFrom(this.automation.getStorageMediaCatalog());
        this.storageCatalog.set(cat);
      } catch (failure: unknown) {
        this.error.set(this.message(failure, this.t('studio.comedyWorkspace.could_not_load_studio_storage_catalog')));
      } finally {
        this.loadingStorage.set(false);
      }
    }
  }

  selectStorageBackground(assetId: string): void {
    this.useCustomBackground.set(true);
    this.backgroundTemplateAssetId.set(assetId);
    if (!this.selectedStorageAssetIds().includes(assetId)) {
      this.selectedStorageAssetIds.set([...this.selectedStorageAssetIds(), assetId]);
    }
    this.notice.set(this.t('studio.comedyWorkspace.selected_studio_storage_image_as_3d'));
  }

  toggleAttachedStoryAsset(assetId: string): void {
    const cur = this.selectedStorageAssetIds();
    this.selectedStorageAssetIds.set(
      cur.includes(assetId) ? cur.filter((x) => x !== assetId) : [...cur, assetId],
    );
  }

  clearCustomBackground(): void {
    this.backgroundTemplateAssetId.set(null);
    this.useCustomBackground.set(false);
    this.notice.set(this.t('studio.comedyWorkspace.switched_back_to_built_in_dynamic'));
  }

  readonly voiceDeliverySummary = computed(() =>
    this.comedyStyle() === 'FamilyClean'
      ? '🎙️ Expressive Family Voices: playful warm dialogue pacing & clean slapstick timing.'
      : '🎙️ MJO Dynamic Angry Voices Active: furious shouting boosts (+speed/+grit), 0.05s interruption cut-offs & distinct character pitch.',
  );

  /** Script helper chips: tags the parser turns into 3D actions, camera moves, SFX and place ambience. */
  readonly scriptTagChips = computed<readonly { label: string; insert: string; hint: string }[]>(() => [
    { label: this.t('studio.comedyWorkspace.angry_shout'), insert: '(angry) ', hint: this.t('studio.comedyWorkspace.loud_explosive_makejokeof_shouting_red_flush') },
    { label: this.t('studio.comedyWorkspace.laugh'), insert: '(laughing) ', hint: this.t('studio.comedyWorkspace.teasing_crescent_eye_chuckle_with_bouncy') },
    { label: this.t('studio.comedyWorkspace.mirror_check'), insert: '(look in mirror) ', hint: this.t('studio.comedyWorkspace.customer_turns_inspects_haircut_look_inside') },
    { label: this.t('studio.comedyWorkspace.smash_zoom'), insert: '\n[SHOT]: crashPunch\n', hint: this.t('studio.comedyWorkspace.sudden_mjo_close_up_camera_punch') },
    { label: this.t('studio.comedyWorkspace.punch'), insert: '(punch) ', hint: this.t('studio.comedyWorkspace.jab_cross_combo_pow_flash_punch') },
    { label: this.t('studio.comedyWorkspace.kick'), insert: '(kick) ', hint: this.t('studio.comedyWorkspace.snap_kick_with_thud_sfx_the') },
    { label: this.t('studio.comedyWorkspace.ouch'), insert: '(ouch) ', hint: this.t('studio.comedyWorkspace.hit_reaction_recoil') },
    { label: this.t('studio.comedyWorkspace.run'), insert: '(running) ', hint: this.t('studio.comedyWorkspace.running_cycle_with_footstep_sfx') },
    { label: this.t('studio.comedyWorkspace.dance'), insert: '(dancing) ', hint: this.t('studio.comedyWorkspace.dance_groove_with_boing_sfx') },
    { label: this.t('studio.comedyWorkspace.facepalm'), insert: '(facepalm) ', hint: this.t('studio.comedyWorkspace.forehead_slap_with_bonk_sfx_dizzy') },
    { label: this.t('studio.comedyWorkspace.shocked'), insert: '(surprised) ', hint: this.t('studio.comedyWorkspace.shock_fall_crash_zoom_vine_boom') },
    { label: this.t('studio.comedyWorkspace.scissors'), insert: '(cutting) ', hint: this.t('studio.comedyWorkspace.3d_chrome_scissors_comb_in_hands') },
    { label: this.t('studio.comedyWorkspace.key'), insert: '[PROP]: key\n', hint: this.t('studio.comedyWorkspace.gleaming_brass_key_in_speaker_hand') },
    { label: this.t('studio.comedyWorkspace.phone'), insert: '(phone) ', hint: this.t('studio.comedyWorkspace.character_holds_glowing_smartphone_to_ear') },
    { label: this.t('studio.comedyWorkspace.tea'), insert: '(tea) ', hint: this.t('studio.comedyWorkspace.steaming_teacup_kulhad_in_hand_with') },
    { label: this.t('studio.comedyWorkspace.gavel'), insert: '(gavel) ', hint: this.t('studio.comedyWorkspace.judge_bangs_wooden_gavel_on_courtroom') },
    { label: this.t('studio.comedyWorkspace.mic'), insert: '(mic) ', hint: this.t('studio.comedyWorkspace.handheld_stage_quiz_mic_with_close') },
    { label: this.t('studio.comedyWorkspace.salon_set'), insert: '\n[SCENE]: barber shop | day | funny\n', hint: this.t('studio.comedyWorkspace.3d_barber_salon_with_mirror_hydraulic') },
    { label: this.t('studio.comedyWorkspace.gate_set'), insert: '\n[SCENE]: neighborhood gate | sunset | dramatic\n', hint: this.t('studio.comedyWorkspace.3d_colony_gate_set_with_lanterns') },
    { label: this.t('studio.comedyWorkspace.court_set'), insert: '\n[SCENE]: courtroom | day | dramatic\n', hint: this.t('studio.comedyWorkspace.3d_courtroom_with_judge_bench_witness') },
    { label: this.t('studio.comedyWorkspace.forest_scene'), insert: '\n[SCENE]: forest | day | calm\n', hint: this.t('studio.comedyWorkspace.forest_set_with_birds_breeze_ambience') },
    { label: this.t('studio.comedyWorkspace.river_ghat'), insert: '\n[SCENE]: river ghat | dawn | calm\n', hint: this.t('studio.comedyWorkspace.river_ghat_with_flowing_water_ambience') },
    { label: this.t('studio.comedyWorkspace.himalaya'), insert: '\n[SCENE]: himalaya | day | dramatic\n', hint: this.t('studio.comedyWorkspace.mountain_set_with_wind_ambience') },
    { label: this.t('studio.comedyWorkspace.city'), insert: '\n[SCENE]: city | sunset | playful\n', hint: this.t('studio.comedyWorkspace.city_street_with_traffic_ambience') },
    { label: this.t('studio.comedyWorkspace.village_night'), insert: '\n[SCENE]: village | night | mysterious\n', hint: this.t('studio.comedyWorkspace.village_at_night_with_crickets') },
  ]);

  insertScriptTag(insert: string, textarea: HTMLTextAreaElement): void {
    const value = this.material();
    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const next = (value.slice(0, start) + insert + value.slice(end)).slice(0, 20000);
    this.material.set(next);
    queueMicrotask(() => {
      textarea.focus();
      const caret = Math.min(next.length, start + insert.length);
      textarea.setSelectionRange(caret, caret);
    });
  }

  // URL helpers
  assetThumbUrl(assetId: string): string {
    return this.automation.storageAssetThumbnailUrl(assetId);
  }

  bgPreviewUrl(assetId: string): string {
    return this.studioApi.assetUrl(assetId);
  }

  async copyText(text: string, feedback = 'Copied!'): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.notice.set(feedback);
      this.error.set(null);
    } catch {
      this.error.set(this.t('studio.comedyWorkspace.clipboard_blocked_by_browser_copy_text'));
    }
  }

  // ---------------------------------------------------------------- Preserved Legacy AI Script & Story JSON Workflows

  private body() {
    return {
      title: this.title().trim(), material: this.material().trim(), reference: this.reference().trim() || null,
      language: this.language(), style: this.style(), targetSeconds: this.targetSeconds(), voicing: this.voicing(),
      comedyStyle: this.comedyStyle(), includeMidMemes: this.includeMidMemes(),
      memeNames: this.includeMidMemes() ? this.selectedMemeNames() : [],
    };
  }

  async preparePrompt(): Promise<void> {
    if (!this.ready() || this.busy()) return;
    await this.runBusy('json-prompt', async () => {
      const response = await firstValueFrom(this.http.post<ApiResponse<{ prompt: string }>>(
        `${environment.apiUrl}/api/comedy-workspace/prompt`, this.body()));
      if (!response.data?.prompt) throw new Error('The server returned an empty prompt.');
      this.prompt.set(response.data.prompt);
    });
  }

  async convert(): Promise<void> {
    if (!this.ready() || this.busy()) return;
    await this.runBusy('json-convert', async () => {
      const response = await firstValueFrom(this.http.post<ApiResponse<{ reply: string; provider: string }>>(
        `${environment.apiUrl}/api/comedy-workspace/convert`, this.body()));
      if (!response.data?.reply) throw new Error('The model returned an empty response.');
      this.updateReply(response.data.reply);
      this.notice.set(this.t('studio.comedyWorkspace.response_from_review_it_before_importing', [response.data.provider]));
    });
  }

  async copyPrompt(): Promise<void> {
    await this.copyText(this.prompt(), this.t('studio.comedyWorkspace.prompt_copied'));
  }

  downloadPrompt(): void {
    saveBlob(new Blob([this.prompt()], { type: 'text/plain;charset=utf-8' }), 'comedy-conversion-prompt.txt');
  }

  downloadTemplate(): void {
    saveStoryFile(comedyStoryTemplate(this.language(), this.style(), this.targetSeconds(), this.voicing()), 'comedy-template');
    this.error.set(null);
    this.notice.set(this.t('studio.comedyWorkspace.example_template_downloaded_replace_its_two'));
  }

  async pickScript(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 80 * 1024) {
      this.error.set(this.t('studio.comedyWorkspace.the_text_file_is_too_large'));
      return;
    }
    try {
      const text = await file.text();
      if (text.length > 20000) throw new Error('The text file is too long. Use up to 20,000 characters.');
      this.material.set(text);
      this.error.set(null);
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.the_text_file_could_not_be')));
    }
  }

  private showStory(file: StoryExportFile, text: string): void {
    this.reply.set(text);
    this.review.set(reviewComedyStory(file));
    this.videoPrompt.set('');
    if (typeof file.story.title === 'string') this.title.set(file.story.title.slice(0, 160));
    if (file.story.language === 'hi' || file.story.language === 'en') this.language.set(file.story.language);
    if (file.story.options?.artStyle === 'Cartoon') this.style.set('2D');
    if (file.story.options?.artStyle === 'Cartoon3D') this.style.set('3D');
    if (file.story.targetSeconds === 30 || file.story.targetSeconds === 60) this.targetSeconds.set(file.story.targetSeconds);
    if (file.story.voicing === 'CharactersOnly' || file.story.voicing === 'Narrated') this.voicing.set(file.story.voicing);
    this.error.set(null);
    this.notice.set(this.t('studio.comedyWorkspace.loaded_with_scenes_review_the_json', [file.story.title || 'story', file.script?.scenes.length ?? 0]));
  }

  updateReply(value: string): void {
    this.reply.set(value);
    this.review.set(null);
    this.videoPrompt.set('');
  }

  prepareVideoPrompt(): void {
    const review = this.review();
    if (!review) return;
    this.videoPrompt.set(review.prompt);
    this.notice.set(this.t('studio.comedyWorkspace.video_prompt_prepared_from_the_reviewed'));
    this.error.set(null);
  }

  async copyVideoPrompt(): Promise<void> {
    await this.copyText(this.videoPrompt(), this.t('studio.comedyWorkspace.video_prompt_copied'));
  }

  downloadVideoPrompt(): void {
    saveBlob(new Blob([this.videoPrompt()], { type: 'text/plain;charset=utf-8' }), 'comedy-video-prompt.txt');
  }

  async loadPastedStory(): Promise<void> {
    try {
      const file = await parseComedyStory(this.reply());
      this.showStory(file, this.reply());
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.the_story_could_not_be_read')));
      this.notice.set(null);
    }
  }

  async pickStory(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const picked = input.files?.[0];
    input.value = '';
    if (!picked) return;
    try {
      const { story, text } = await readComedyStoryUpload(picked);
      this.showStory(story, text);
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.the_story_file_could_not_be_2')));
      this.notice.set(null);
    }
  }

  async downloadStory(): Promise<void> {
    try {
      const file = await parseComedyStory(this.reply());
      saveStoryFile(file, file.story.title || 'comedy');
      this.error.set(null);
      this.notice.set(this.t('studio.comedyWorkspace.story_file_downloaded_the_script_is'));
    } catch (failure: unknown) {
      this.error.set(this.message(failure, this.t('studio.comedyWorkspace.the_story_file_could_not_be')));
    }
  }

  async importStory(): Promise<void> {
    if (this.busy()) return;
    await this.runBusy('import-story', async () => {
      const file = await parseComedyStory(this.reply());
      const run = await firstValueFrom(this.stories.importStory(file));
      await this.router.navigate(['/story-agent', run.id]);
    });
  }

  // ---------------------------------------------------------------- Internal utilities

  private requireSignIn(goal: string): boolean {
    if (this.auth.isAuthenticated()) return true;
    this.error.set(this.t('studio.comedyWorkspace.please_sign_in_first_to', [goal]));
    this.auth.openAuthModal();
    return false;
  }

  private async runBusy(actionKey: string, work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.busyAction.set(actionKey);
    this.error.set(null);
    try {
      await work();
    } catch (failure: unknown) {
      const msg = this.message(failure, this.t('studio.comedyWorkspace.operation_failed'));
      this.error.set(msg);
      this.status.showError(msg);
    } finally {
      this.busy.set(false);
      this.busyAction.set(null);
    }
  }

  private message(failure: unknown, fallback: string): string {
    return failure instanceof ApiFailure || failure instanceof Error ? failure.message : fallback;
  }
}
