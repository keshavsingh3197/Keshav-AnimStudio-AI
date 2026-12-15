import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SongSeed } from '../../core/services/songs.service';
import { firstValueFrom } from 'rxjs';

import {
  AutomationNarrativeMode,
  AutomationOverview,
  AutomationPost,
  AutomationPostMode,
  AutomationPostStatus,
  AutomationPublishAdvice,
  AutomationRule,
  AutomationService,
  AutomationSourceType,
  AutomationBackdropMotion,
  AutomationBackgroundPrompt,
  AutomationScenePicturePlan,
  AutomationStageSettings,
  AutomationStorageCatalog,
  AutomationVideoCandidate,
  AutomationVideoFormat,
  AutomationVideoStrategy,
  AutomationVideoTemplate,
  AutomationVisualEngine,
  AutomationWorkspaceConfig,
  AutomationYouTubeRemoval,
  ComedyToneStyle,
  DailyRashifalReport,
  ProceduralRenderEngine,
  SubtitleMotionPreset,
  WeeklyBufferSummary,
} from '../../core/services/automation.service';
import { MyVoice } from '../../core/models/api.models';
import { GoogleDriveStatus } from '../../core/models/youtube.models';
import { StatusService } from '../../core/services/status.service';
import { ApiService } from '../../core/services/api.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { Song, SongsService } from '../../core/services/songs.service';
import { StoryRun } from '../../core/models/story-agent.models';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { EnginePickerComponent } from '../../shared/engine-picker.component';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { StoryScriptEditorComponent } from '../story-agent/story-script-editor.component';
import {
  formatSceneBatchPrompt,
  planScenePictureUploads,
  suggestedSceneFileName,
  summarizeSceneUploadPlan,
} from '../../shared/scene-batch-media';

import {
  HubTab,
  QueueStatusFilter,
  SOURCE_LABELS,
  DEITY_FOCUS_OPTIONS,
  FORMAT_OPTIONS,
  SUBTITLE_PRESETS,
  MODE_LABELS,
  STRATEGY_LABELS,
  STATUS_BADGE,
  DAY_NAMES,
  WizardEngine,
  WizardStep,
  StageSide,
  ScenePicMeta,
  GenerateWizardState,
  STAGE_DEFAULTS,
  DEFAULT_STAGE,
  MAX_TEMPLATE_BYTES,
  TEMPLATE_TYPES,
  TEMPLATE_POLL_MS,
  RENDER_POLL_MS,
  RENDER_STEPS,
  WIZARD_ENGINE_OPTIONS,
  VISUAL_ENGINE_OPTIONS,
  NARRATIVE_MODE_OPTIONS,
} from './automation-hub.options';
import {
  backdropMotionHint, characterName, checkPictureFile, cleanBannerLabel, cleanRashifalCopy, dedupeWebsitesByName,
  formatDisplay, formatLocalSchedule, fromLocalDateTimeInput, humanizeCodeLabel, isAwaitingReview,
  isAwaitingScript, isGlobalEnglishChannelHint, isProceduralWizard, isSingleStoragePicker, matchReasonLabel,
  maxSecondsFor, pct, PostReadiness, postReadiness, privacyDisplay, promptBasisLabel, readErr, removalActionLabel, replacePostInList,
  reviewTarget, toLocalDateTimeInput, youtubeCommunityUrl, youtubeTagsLength,
} from './automation-hub.helpers';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, LiveNumberPipe, liveT, liveIntl } from '../../core/i18n/live.i18n';

type QueueSort = 'newest' | 'scheduled' | 'status' | 'title';
type RuleStatusFilter = 'all' | 'enabled' | 'paused';
type AutomationConfirm =
  | { kind: 'remove-panchang'; post: AutomationPost; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' }
  | { kind: 'delete-yt'; post: AutomationPost; form: AutomationYouTubeRemoval; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' }
  | { kind: 'remove-published-post'; post: AutomationPost; title: string; message: string; confirmLabel: string; tone: 'warn' | 'danger' };

@Component({
  selector: 'app-automation-hub',
  standalone: true,
  imports: [LiveDatePipe, LiveNumberPipe, 
    CommonModule,
    FormsModule,
    RouterLink,
    LoadingStateComponent,
    FileDropDirective,
    StoryScriptEditorComponent,
    EnginePickerComponent,
    UiConfirmDialogComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    UiPaginationComponent,
  ],
  host: { '(document:keydown.escape)': 'onEscape()', '(document:click)': 'closeMenus()' },
  templateUrl: './automation-hub.component.html',
  styleUrl: './automation-hub.component.css',
})
export class AutomationHubComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(AutomationService);
  private readonly studioApi = inject(ApiService);
  private readonly storyAgent = inject(StoryAgentService);
  private readonly songsApi = inject(SongsService);
  private readonly youtube = inject(YouTubePublishService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly status = inject(StatusService);
  private readonly marks = inject(UiMarksService);
  private readonly destroyRef = inject(DestroyRef);

  readonly drives = signal<GoogleDriveStatus[]>([]);
  readonly reconnectingOAuth = signal<'channel' | 'drive' | null>(null);
  readonly expiredChannelsCount = computed(() =>
    (this.overview()?.connectedChannels ?? []).filter((c) => c.needsReconnect).length
  );
  readonly driveStatusSummary = computed(() => {
    const list = this.drives();
    if (list.length === 0 || list.every((d) => !d.connected)) return liveT('studio.live.connectDrive');
    if (list.some((d) => d.needsReconnect)) return liveT('studio.live.reconnectDrive');
    return liveT('studio.live.driveReady');
  });

  reconnectYouTubeFromHub(): void {
    this.reconnectingOAuth.set('channel');
    this.youtube.startConnect('/automation').subscribe({
      next: (url) => { window.location.href = url; },
      error: (err: unknown) => {
        this.reconnectingOAuth.set(null);
        this.errorMessage.set(readErr(err, liveT('studio.live.couldNotStartYoutubeReconnect')));
      },
    });
  }

  reconnectDriveFromHub(): void {
    this.reconnectingOAuth.set('drive');
    this.youtube.startDriveConnect('/automation', null).subscribe({
      next: (url) => { window.location.href = url; },
      error: (err: unknown) => {
        this.reconnectingOAuth.set(null);
        this.errorMessage.set(readErr(err, liveT('studio.live.couldNotStartGoogleDrive')));
      },
    });
  }

  /** Opens the Songs page with this post's story filled in, to write and compose a song about it. */
  openSongFor(post: AutomationPost): void {
    const seed: SongSeed = {
      title: post.title.slice(0, 120),
      theme: `${post.title}\n\n${post.script ?? ''}`.slice(0, 6000),
      language: post.language === 'en' ? 'en' : 'hi',
      postId: post.id,
    };
    void this.router.navigate(['/songs'], { state: seed });
  }

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly busyAction = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  private static formatLocalDateKey(offsetDays = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  readonly todayDateKey = AutomationHubComponent.formatLocalDateKey(0);
  readonly tomorrowDateKey = AutomationHubComponent.formatLocalDateKey(1);

  readonly overview = signal<AutomationOverview | null>(null);
  readonly selectedDate = signal(AutomationHubComponent.formatLocalDateKey(0));
  readonly activeTab = signal<HubTab>('queue');
  readonly statusFilter = signal<QueueStatusFilter>('all');
  readonly showAllDates = signal(false);
  readonly highlightedSource = signal<AutomationSourceType | null>(null);

  readonly settingsForm = signal<AutomationWorkspaceConfig | null>(null);
  readonly editingPost = signal<AutomationPost | null>(null);
  editingTagsCsv = '';
  editingScheduledLocal = '';
  readonly thumbFrameSeconds = signal<number>(2);
  readonly thumbnailBusyId = signal<string | null>(null);

  readonly previewingPost = signal<AutomationPost | null>(null);
  readonly removalPost = signal<AutomationPost | null>(null);
  readonly removalForm = signal<AutomationYouTubeRemoval | null>(null);
  readonly pickingPost = signal<AutomationPost | null>(null);
  readonly loadingCandidates = signal(false);
  readonly videoCandidates = signal<AutomationVideoCandidate[]>([]);

  readonly editingRule = signal<AutomationRule | null>(null);
  readonly editingRuleIsNew = signal(false);

  readonly storageCatalog = signal<AutomationStorageCatalog | null>(null);
  readonly loadingStorageCatalog = signal(false);
  readonly librarySongs = signal<Song[]>([]);
  readonly selectedComedyIds = signal<string[]>([]);
  readonly compilationTitle = signal('');
  readonly comedyCompilationTargetSeconds = 180;
  readonly storagePickerTarget = signal<
    | { kind: 'post'; post: AutomationPost }
    | { kind: 'rule'; rule: AutomationRule }
    | { kind: 'thumbnail'; post: AutomationPost }
    | { kind: 'settings-thumb' | 'settings-bg' | 'template-thumb'; post?: AutomationPost }
    | null
  >(null);
  readonly storageSelectedIds = signal<string[]>([]);

  // UI Scalability & Streamlined Drawers / Menus / Dialog Sub-Tabs
  readonly showVerificationDetails = signal(false);
  readonly showSignalsCards = signal(false);
  readonly showWeeklyBufferDetails = signal<boolean | null>(null);
  readonly openDrawer = signal<'buffer' | 'verify' | 'signals' | null>(null);
  readonly showHeroMoreMenu = signal(false);
  readonly showQueueToolsMenu = signal(false);
  readonly openCardMenuId = signal<string | null>(null);
  readonly showTemplateUpload = signal(false);
  readonly showAdvancedApiSettings = signal(false);
  readonly detailModalTab = signal<'overview' | 'script' | 'seo'>('overview');
  readonly editModalTab = signal<'seo' | 'script' | 'visuals'>('seo');
  readonly ruleModalTab = signal<'basics' | 'media' | 'schedule'>('basics');
  readonly dedupedWebsites = computed(() => dedupeWebsitesByName(this.overview()?.websites));
  readonly cleanBannerLabel = cleanBannerLabel;
  readonly humanizeCodeLabel = humanizeCodeLabel;
  readonly cleanRashifalCopy = cleanRashifalCopy;
  readonly allDatesPosts = signal<AutomationPost[] | null>(null);
  readonly expandedQueueCardIds = signal<Record<string, boolean>>({});
  readonly queueSearchQuery = signal('');
  readonly queueChannelFilter = signal<string>('all');
  readonly queueSort = signal<QueueSort>('newest');
  readonly queueMarkedOnly = signal(false);
  readonly queuePageSize = signal(8);
  readonly queuePage = signal(0);

  // Reusable Clip Templates search, bookmarks & pagination
  readonly templateSearchQuery = signal('');
  readonly templateMarkedOnly = signal(false);
  readonly templatePage = signal(1);
  readonly templatePageSize = signal(8);

  // Channel Routing Pipelines search, status, channel & pagination
  readonly ruleSearchQuery = signal('');
  readonly ruleStatusFilter = signal<RuleStatusFilter>('all');
  readonly ruleChannelFilter = signal<string>('all');
  readonly rulePage = signal(1);
  readonly rulePageSize = signal(8);

  readonly pendingConfirm = signal<AutomationConfirm | null>(null);

  // Daily Rashifal & 2D Fixed Thumbnail Template + Peak Publish Advice
  readonly rashifalReport = signal<DailyRashifalReport | null>(null);
  readonly loadingRashifal = signal(false);
  readonly rashifalRenderVideos = signal(true);
  readonly rashifalShowWatermark = signal(false);
  readonly publishAdvice = signal<AutomationPublishAdvice | null>(null);
  readonly loadingAdvice = signal(false);
  readonly templateDateText = signal('');
  readonly templateTitleText = signal('');
  readonly templateSubtitleText = signal('');
  readonly templateBgAssetId = signal('');
  readonly templateShowWatermark = signal(false);
  readonly templateSaveDefaultBg = signal(false);
  readonly templateThumbnailStyle = signal<string>('Auto');
  readonly templateSaveDefaultStyle = signal(false);

  // Panchang Schedule, Predefined Tags, Thumbnail Styles & Clip Template Swap
  readonly settingsPanchangTagsCsv = signal('');
  readonly swapTemplateSelection = signal<string>('auto');
  readonly swapReuseAudio = signal<boolean>(true);

  readonly panchangPublishDaysBeforeOptions: ReadonlyArray<{ value: number; label: string }> = [
    { value: 1, label: '1 Day Before (Recommended — e.g. Dec 11 uploads Dec 10)' },
    { value: 0, label: 'Same Day (Upload on the Panchang date)' },
    { value: 2, label: '2 Days Before' },
  ];

  readonly panchangPeakTimePresets: ReadonlyArray<{ time: string; label: string }> = [
    { time: '19:30', label: '7:30 PM Peak ★' },
    { time: '18:30', label: '6:30 PM' },
    { time: '17:30', label: '5:30 PM' },
    { time: '06:00', label: '6:00 AM' },
  ];

  readonly thumbnailTemplateStyleOptions: ReadonlyArray<{
    value: string;
    label: string;
    hint: string;
    swatch: string;
  }> = [
    { value: 'Auto', label: 'Auto (Weekday / Deity)', hint: 'Matches Somwar Shiv, Mangalwar Hanuman, Guruwar Saffron…', swatch: 'linear-gradient(135deg,#f59e0b,#6366f1)' },
    { value: 'SaffronTemple', label: 'Saffron Temple', hint: 'Radiant saffron pill + golden headline', swatch: '#c2410c' },
    { value: 'MidnightGold', label: 'Midnight Gold', hint: 'Celestial indigo + bright gold typography', swatch: '#3730a3' },
    { value: 'RoyalMaroon', label: 'Royal Maroon', hint: 'Sindoor crimson + high-CTR yellow title', swatch: '#991b1b' },
    { value: 'SunriseAuspicious', label: 'Sunrise Auspicious', hint: 'Dawn vermilion + warm luminous contrast', swatch: '#ea580c' },
    { value: 'EmeraldVedic', label: 'Emerald Vedic', hint: 'Auspicious emerald + sacred gold title', swatch: '#047857' },
  ];

  readonly defaultResearchedPanchangTags: ReadonlyArray<string> = [
    'Aaj Ka Panchang',
    'Kal Ka Panchang',
    'आज का पंचांग',
    'कल का पंचांग',
    'aaj ka choghadiya',
    'kal ka choghadiya',
    'aaj ki tithi',
    'aaj kaun si tithi hai',
    'aaj ka nakshatra',
    'aaj ka shubh muhurat',
    'kal ka shubh muhurat',
    'rahu kaal today',
    'aaj ka rahu kaal',
    'disha shool',
    'brahma muhurat',
    'abhijit muhurat',
    'Hindu Panchang',
    'Daily Panchang',
    'Vedic Panchang',
    'Vrat aur Tyohar',
    'Shorts',
  ];

  /** The one post whose full details are open in the pop-up; looked up live so polling refreshes it. */
  readonly detailPostId = signal<string | null>(null);
  readonly detailPost = computed(() => this.findPost(this.detailPostId()));

  readonly wizard = signal<GenerateWizardState | null>(null);
  readonly wizardPost = computed(() => this.findPost(this.wizard()?.postId ?? null));
  readonly templateState = signal<{ ready: boolean; prompt?: string | null; message?: string | null } | null>(null);
  readonly templateReply = signal('');
  readonly wizardStoryRun = signal<StoryRun | null>(null);
  readonly wizardStoryLoading = signal(false);
  readonly draftMatchClipDuration = signal(true);
  readonly draftKeepClipAudio = signal(false);
  private templatePollTimer: ReturnType<typeof setTimeout> | null = null;

  /** Scene pictures for an Enhanced 3D template script: the server's plan (picture n = scene n) and the chosen ids. */
  readonly scenePlan = signal<AutomationScenePicturePlan | null>(null);
  readonly scenePlanLoading = signal(false);
  readonly scenePics = signal<(string | null)[]>([]);
  readonly scenePicMeta = signal<(ScenePicMeta | null)[]>([]);
  readonly copiedKey = signal<string | null>(null);
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;
  /** Slot being uploaded or generated (-1 for a batch upload), null when idle. */
  readonly sceneBusy = signal<number | null>(null);
  private scenePlanTimer: ReturnType<typeof setTimeout> | null = null;
  readonly scenePicsFilled = computed(() => this.scenePics().filter((id) => !!id).length);

  /** When the in-flight Enhanced 3D render request started (null when none), plus a 1s clock for the elapsed label. */
  readonly renderStartedAt = signal<number | null>(null);
  readonly nowMs = signal(Date.now());
  private renderTickTimer: ReturnType<typeof setInterval> | null = null;

  /** Live progress for the wizard while its post's 3D render request runs; the server saves stage + percent on the post. */
  readonly wizardRender = computed(() => {
    const wz = this.wizard();
    if (!wz || this.busyAction() !== `anim3d:${wz.postId}`) return null;
    const post = this.wizardPost();
    // Until the first poll sees the post as GeneratingVideo, its percent is from an older render.
    const live = post?.status === 'GeneratingVideo';
    const percent = live ? Math.min(99, Math.max(1, post?.storyProgressPercent ?? 1)) : 1;
    const stage = live ? (post?.storyStageSummary || liveT('studio.live.rendering2')) : liveT('studio.live.startingRender');
    const started = this.renderStartedAt();
    const secs = started ? Math.max(0, Math.floor((this.nowMs() - started) / 1000)) : 0;
    const elapsed = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const steps = RENDER_STEPS.map((s, i) => {
      const next = RENDER_STEPS[i + 1]?.from ?? 101;
      const state: 'done' | 'active' | 'pending' = percent >= next ? 'done' : percent >= s.from ? 'active' : 'pending';
      return { label: s.label, state };
    });
    return { percent, stage, elapsed, steps };
  });

  readonly wizardEngineOptions = WIZARD_ENGINE_OPTIONS;
  readonly deityFocusOptions = DEITY_FOCUS_OPTIONS;
  readonly speechEngineOptions = signal<{ id: string; name: string }[]>([]);
  readonly myVoices = signal<MyVoice[]>([]);
  readonly preferredCustomVoice = computed(() =>
    this.myVoices().find((v) => !!v.googleEngine) ?? this.myVoices()[0] ?? null
  );
  readonly selectedWizardVoice = computed(() => {
    const id = this.wizard()?.stage.voiceProfileId;
    return id ? (this.myVoices().find((v) => v.id === id) ?? null) : null;
  });
  readonly dialoguePlaceholder =
    '[CAST]: Character Name | role | look\n[SCENE]: forest ashram | dawn | serene | IMAGE: ...\n[सूत्रधार]: ...\n[Character Name]: ...\n[Character Name]: ...';
  readonly storyPlaceholder = 'Paste the whole JSON answer here: { "title": ..., "cast": [...], "scenes": [...] }';

  readonly dayNames = DAY_NAMES;
  readonly formatOptions = FORMAT_OPTIONS;
  readonly subtitlePresets = SUBTITLE_PRESETS;
  readonly visualEngineOptions = VISUAL_ENGINE_OPTIONS;
  readonly narrativeModeOptions = NARRATIVE_MODE_OPTIONS;
  readonly comedyToneOptions: { value: ComedyToneStyle; label: string }[] = [
    { value: 'Auto', label: 'YouTube Auto (Khadi Bhasha + Tu Tadak)' },
    { value: 'GlobalSlapstick', label: '🌍 International Slapstick Loop (Zero-Dialogue 3D)' },
    { value: 'TankSeries', label: '🛡️ Cartoon Tank Series (| EP XX)' },
    { value: 'DesiKhadiSitcom', label: '🇮🇳 Desi Khadi Sitcom (MJO / HardToonz Style)' },
    { value: 'HoneyBadgerInternational', label: '🦡 Honey Badger International (Emotions + Memes)' },
    { value: 'KhadiBhasha', label: 'Khadi Bhasha / Desi Tapri Dialect' },
    { value: 'TuTadak', label: 'Tu Tadak Buddy Roast Banter' },
    { value: 'RoastAndTwist', label: 'Deadpan Roast + Twist Ending' },
    { value: 'FamilyClean', label: 'Family Clean Slapstick' },
  ];
  readonly youtubeCategories: ReadonlyArray<{ id: string; name: string }> = [
    { id: '1', name: 'Film & Animation' },
    { id: '2', name: 'Autos & Vehicles' },
    { id: '10', name: 'Music' },
    { id: '15', name: 'Pets & Animals' },
    { id: '17', name: 'Sports' },
    { id: '19', name: 'Travel & Events' },
    { id: '20', name: 'Gaming' },
    { id: '22', name: 'People & Blogs' },
    { id: '23', name: 'Comedy' },
    { id: '24', name: 'Entertainment' },
    { id: '25', name: 'News & Politics' },
    { id: '26', name: 'Howto & Style' },
    { id: '27', name: 'Education' },
    { id: '28', name: 'Science & Technology' },
    { id: '29', name: 'Nonprofits & Activism' },
  ];
  readonly sourceTypes: AutomationSourceType[] = [
    'HinduPanchang',
    'DailyRashifal',
    'HinduFestival',
    'DailyKatha',
    'AajKaItihaas',
    'Pratiyogita',
    'EcosystemSpotlight',
    'CustomPrompt',
    'FunnyComedy',
    'DevotionalPrarthana',
    'CreatorTips',
  ];
  readonly modes: AutomationPostMode[] = ['PreviewOnly', 'AutoVideoAndPreview', 'FullAutopilot'];
  readonly strategies: AutomationVideoStrategy[] = [
    'PreferClipTemplatesWithGeminiVoice',
    'AutoGenerateAnimated3DVideo',
    'PreferUnusedDriveClipThenAiRender',
    'PreferUnusedDriveClipOnly',
    'PreferFinishedRenderJob',
    'AutoGenerateStoryVideo',
    'ManualAttachOnly',
  ];

  readonly videoTemplates = signal<AutomationVideoTemplate[]>([]);
  readonly loadingVideoTemplates = signal(false);
  readonly templateFilterSource = signal<AutomationSourceType | 'All'>('All');
  readonly templateFilterFormat = signal<AutomationVideoFormat | 'All'>('All');
  readonly templateUploadFile = signal<File | null>(null);
  readonly templateUploadName = signal('');
  readonly templateUploadFormat = signal<AutomationVideoFormat>('Vertical');
  readonly templateUploadVoice = signal<string>('Orus');
  readonly templateUploadBgm = signal<string>('Auto');
  readonly templateUploadSfx = signal<string>('om_chime.wav');
  readonly templateUploadDesc = signal('');
  readonly templateUploadSources = signal<AutomationSourceType[]>(['HinduPanchang', 'DailyRashifal']);
  readonly templateSourcePromoteId = signal<string>('');
  readonly templateSourceCandidates = signal<AutomationVideoCandidate[]>([]);
  readonly templateGeminiVoices: ReadonlyArray<{ id: string; label: string }> = [
    { id: 'Orus', label: 'Orus (Warm Hindi / Male Anchor)' },
    { id: 'Kore', label: 'Kore (Serene Hindi / Female Devotional)' },
    { id: 'Charon', label: 'Charon (Documentary English Narrator)' },
    { id: 'Fenrir', label: 'Fenrir (Bold Historical / Action)' },
    { id: 'Puck', label: 'Puck (Upbeat Modern Creator)' },
  ];
  readonly templateSfxOptions: ReadonlyArray<{ file: string; label: string }> = [
    { file: 'om_chime.wav', label: 'Sacred Om Chime (Panchang)' },
    { file: 'temple_bell.wav', label: 'Dawn Temple Bell (Vrat / Bhakti)' },
    { file: 'shankh_blow.wav', label: 'Shankh Blow (Ekadashi / Katha)' },
    { file: 'aarti_cymbal.wav', label: 'Aarti Cymbal (Amavasya / Puja)' },
    { file: 'dramatic_thud.wav', label: 'Dramatic Impact (History)' },
    { file: 'break_whoosh.wav', label: 'Modern Whoosh (Tech / Promo)' },
    { file: '', label: 'None' },
  ];
  readonly templateMarkedCount = computed(() =>
    this.videoTemplates().filter((tpl) => this.marks.hasAnyMark('clip-templates', tpl.id)).length
  );

  readonly filteredVideoTemplates = computed(() => {
    const src = this.templateFilterSource();
    const fmt = this.templateFilterFormat();
    const q = this.templateSearchQuery().trim().toLowerCase();
    const onlyMarked = this.templateMarkedOnly();
    return this.videoTemplates().filter((tpl) => {
      if (fmt !== 'All' && tpl.format !== fmt) return false;
      if (src !== 'All' && tpl.sourceTypes.length > 0 && !tpl.sourceTypes.includes(src)) return false;
      if (onlyMarked && !this.marks.hasAnyMark('clip-templates', tpl.id)) return false;
      if (q) {
        const hay = [
          tpl.name,
          tpl.description ?? '',
          tpl.preferredVoiceId ?? '',
          tpl.openingSfxFile ?? '',
          ...tpl.sourceTypes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedVideoTemplates = computed(() => {
    const all = this.filteredVideoTemplates();
    const size = Math.max(1, this.templatePageSize());
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.templatePage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly hasTemplateFilters = computed(
    () =>
      this.templateFilterSource() !== 'All' ||
      this.templateFilterFormat() !== 'All' ||
      this.templateMarkedOnly() ||
      this.templateSearchQuery().trim().length > 0
  );

  readonly postsForSelectedDate = computed(() => {
    const ov = this.overview();
    if (!ov) return [];
    const target = this.selectedDate();
    if (this.showAllDates()) {
      return this.allDatesPosts() ?? ov.posts;
    }
    return ov.posts.filter((p) => p.dateKey === target);
  });

  readonly queueChannelOptions = computed<readonly { id: string; label: string }[]>(() => {
    const map = new Map<string, string>();
    for (const ch of this.overview()?.connectedChannels ?? []) {
      map.set(ch.channelId, ch.channelTitle || ch.channelHandle || ch.channelId);
    }
    let hasUnassigned = false;
    for (const p of this.postsForSelectedDate()) {
      if (p.targetChannelId) {
        if (!map.has(p.targetChannelId)) {
          map.set(p.targetChannelId, p.targetChannelTitle || p.targetChannelHandle || p.targetChannelId);
        }
      } else {
        hasUnassigned = true;
      }
    }
    const items = Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
    if (hasUnassigned) items.push({ id: '__unassigned__', label: liveT('studio.live.unassignedChannel') });
    return items;
  });

  readonly queueMarkedCount = computed(() =>
    this.postsForSelectedDate().filter((p) => this.marks.hasAnyMark('automation-queue', p.id)).length
  );

  readonly hasQueueFilters = computed(
    () =>
      this.statusFilter() !== 'all' ||
      this.queueChannelFilter() !== 'all' ||
      this.queueMarkedOnly() ||
      !!this.highlightedSource() ||
      this.queueSearchQuery().trim().length > 0
  );

  readonly filteredPosts = computed(() => {
    const base = this.postsForSelectedDate();
    const srcFilter = this.highlightedSource();
    const afterSrc = srcFilter ? base.filter((p) => p.sourceType === srcFilter) : base;
    const f = this.statusFilter();
    let byStatus = afterSrc;
    if (f === 'pending') byStatus = afterSrc.filter((p) => p.status === 'PreparedPreview' || p.status === 'Approved');
    else if (f === 'ready') byStatus = afterSrc.filter((p) => p.status === 'VideoReadyForReview');
    else if (f === 'generating') byStatus = afterSrc.filter((p) => p.status === 'GeneratingVideo' || p.status === 'Publishing');
    else if (f === 'published') byStatus = afterSrc.filter((p) => p.status === 'Published');
    else if (f === 'failed') byStatus = afterSrc.filter((p) => p.status === 'Failed' || p.status === 'Skipped');

    const ch = this.queueChannelFilter();
    let byChannel = byStatus;
    if (ch === '__unassigned__') byChannel = byStatus.filter((p) => !p.targetChannelId);
    else if (ch !== 'all') byChannel = byStatus.filter((p) => p.targetChannelId === ch);

    const byMarked = this.queueMarkedOnly()
      ? byChannel.filter((p) => this.marks.hasAnyMark('automation-queue', p.id))
      : byChannel;

    const q = this.queueSearchQuery().trim().toLowerCase();
    const searched = !q
      ? [...byMarked]
      : byMarked.filter((p) =>
          `${p.title} ${p.sourceTitle ?? ''} ${p.targetChannelTitle ?? ''} ${p.targetChannelHandle ?? ''} ${p.sourceType}`
            .toLowerCase()
            .includes(q));

    const sortBy = this.queueSort();
    const statusOrder: Record<string, number> = {
      GeneratingVideo: 0,
      Publishing: 1,
      VideoReadyForReview: 2,
      Approved: 3,
      PreparedPreview: 4,
      Failed: 5,
      Skipped: 6,
      Published: 7,
    };
    return searched.sort((a, b) => {
      if (sortBy === 'scheduled') {
        const at = a.scheduledAtUtc ? Date.parse(a.scheduledAtUtc) : Number.MAX_SAFE_INTEGER;
        const bt = b.scheduledAtUtc ? Date.parse(b.scheduledAtUtc) : Number.MAX_SAFE_INTEGER;
        return at - bt || a.title.localeCompare(b.title);
      }
      if (sortBy === 'status') {
        return (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99) || a.title.localeCompare(b.title);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return Date.parse(b.updatedAtUtc || b.createdAtUtc) - Date.parse(a.updatedAtUtc || a.createdAtUtc);
    });
  });

  readonly ruleChannelOptions = computed<readonly { id: string; label: string }[]>(() => {
    const map = new Map<string, string>();
    let hasUnassigned = false;
    for (const r of this.overview()?.rules ?? []) {
      if (r.targetChannelId) {
        map.set(r.targetChannelId, r.targetChannelTitle || r.targetChannelHandle || r.targetChannelId);
      } else {
        hasUnassigned = true;
      }
    }
    const items = Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
    if (hasUnassigned) items.push({ id: '__unassigned__', label: liveT('studio.live.unassignedChannel') });
    return items;
  });

  readonly ruleStatusCounts = computed(() => {
    const all = this.overview()?.rules ?? [];
    let enabled = 0;
    let paused = 0;
    for (const r of all) {
      if (r.enabled) enabled++;
      else paused++;
    }
    return { all: all.length, enabled, paused };
  });

  readonly filteredRules = computed(() => {
    const all = this.overview()?.rules ?? [];
    const st = this.ruleStatusFilter();
    const ch = this.ruleChannelFilter();
    const q = this.ruleSearchQuery().trim().toLowerCase();
    return all.filter((r) => {
      if (st === 'enabled' && !r.enabled) return false;
      if (st === 'paused' && r.enabled) return false;
      if (ch === '__unassigned__' && r.targetChannelId) return false;
      if (ch !== 'all' && ch !== '__unassigned__' && r.targetChannelId !== ch) return false;
      if (q) {
        const hay = [
          r.name,
          r.description ?? '',
          r.sourceType,
          r.targetChannelTitle ?? '',
          r.targetChannelHandle ?? '',
          r.topicName ?? '',
          r.mode,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedRules = computed(() => {
    const all = this.filteredRules();
    const size = Math.max(1, this.rulePageSize());
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(Math.max(1, this.rulePage()), totalPages);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  readonly hasRuleFilters = computed(
    () =>
      this.ruleStatusFilter() !== 'all' ||
      this.ruleChannelFilter() !== 'all' ||
      this.ruleSearchQuery().trim().length > 0
  );

  readonly totalQueuePages = computed(() =>
    Math.max(1, Math.ceil(this.filteredPosts().length / Math.max(1, this.queuePageSize())))
  );

  readonly clampedQueuePage = computed(() =>
    Math.min(this.queuePage(), Math.max(0, this.totalQueuePages() - 1))
  );

  readonly pagedPosts = computed(() => {
    const size = Math.max(1, this.queuePageSize());
    const start = this.clampedQueuePage() * size;
    return this.filteredPosts().slice(start, start + size);
  });

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  /** Lengths a Short can be (YouTube caps Shorts at 3 minutes). */
  private readonly shortDurationOptions: ReadonlyArray<{ value: number; label: string }> = [
    { value: 0, label: 'Auto Fit (Short <= 60s / Story <= 165s)' },
    { value: 10, label: 'Ultra-Short Comedy Loop (~10s)' },
    { value: 15, label: 'Punchy Comedy Short (~15s)' },
    { value: 30, label: 'Comedy Skit / Fast Short (~30s)' },
    { value: 55, label: 'Short Reel (~55s)' },
    { value: 90, label: 'Medium Story (~90s)' },
    { value: 145, label: 'Full Story (~2.5 min)' },
    { value: 180, label: 'Complete Katha / Story (< 3 min / 180s)' },
  ];
  /** A full 16:9 video is not a Short, so it may run the whole story: up to 60 minutes (1 hour). */
  private readonly fullVideoDurationOptions: ReadonlyArray<{ value: number; label: string }> = [
    ...this.shortDurationOptions,
    { value: 240, label: 'Long Story (~4 min)' },
    { value: 300, label: 'Detailed Katha (~5 min)' },
    { value: 420, label: 'Extended Katha (~7 min)' },
    { value: 600, label: 'Complete Episode (~10 min)' },
    { value: 780, label: 'Deep Episode (~13 min)' },
    { value: 900, label: 'Feature Episode (~15 min)' },
    { value: 1200, label: 'MJO / Katha Feature (~20 min)' },
    { value: 1800, label: 'Half-Hour Special (~30 min)' },
    { value: 2700, label: 'Extended Feature (~45 min)' },
    { value: 3600, label: '1-Hour Full Epic (~60 min)' },
  ];
  private readonly postDurationMap = new Map<string, number>();

  readonly maxSecondsFor = maxSecondsFor;

  durationOptionsFor(format: AutomationVideoFormat | null | undefined): ReadonlyArray<{ value: number; label: string }> {
    return format === 'Wide' ? this.fullVideoDurationOptions : this.shortDurationOptions;
  }

  /** The picked length, or 0 (Auto) when it is longer than the post's current format allows (e.g. switched back to Short). */
  postDurationSeconds(postId: string): number {
    const seconds = this.postDurationMap.get(postId) ?? 0;
    return seconds > maxSecondsFor(this.findPost(postId)?.format) ? 0 : seconds;
  }

  postDurationLabel(postId: string): string {
    const seconds = this.postDurationSeconds(postId);
    return this.tx.text(this.fullVideoDurationOptions.find((o) => o.value === seconds)?.label ?? `${seconds}s`);
  }

  setPostDurationSeconds(postId: string, seconds: number | string): void {
    const val = Number(seconds);
    if (!Number.isFinite(val) || val <= 0) {
      this.postDurationMap.delete(postId);
    } else {
      this.postDurationMap.set(postId, val);
    }
  }

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const qDate = params.get('date');
    const qSource = params.get('source') as AutomationSourceType | null;
    const qAutoGen = params.get('autogen') === '1' || params.get('autogen') === 'true';
    if (qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate)) {
      this.selectedDate.set(qDate);
    }
    if (qSource && this.sourceTypes.includes(qSource)) {
      this.highlightedSource.set(qSource);
    }

    const cached = this.api.getCachedOverview(this.selectedDate());
    if (cached) {
      this.overview.set(cached);
      this.hydrateSettingsForm(cached.settings);
      void this.loadOverview(true).then(() => {
        if (qAutoGen && qSource === 'HinduPanchang') {
          void this.autoGeneratePanchang('selected');
        }
      });
    } else {
      void this.loadOverview().then(() => {
        if (qAutoGen && qSource === 'HinduPanchang') {
          void this.autoGeneratePanchang('selected');
        }
      });
    }
    this.pollTimer = setInterval(() => {
      const ov = this.overview();
      if (ov?.posts.some((p) => p.status === 'GeneratingVideo' || p.status === 'Publishing')) {
        void this.loadOverview(true);
      }
    }, 5_000);
    this.destroyRef.onDestroy(() => {
      if (this.pollTimer) clearInterval(this.pollTimer);
      this.stopTemplatePoll();
      this.stopRenderTicker();
    });
  }

  /** Runs a blocking Enhanced 3D render request while polling the post's saved progress. */
  private async withRenderProgress(work: () => Promise<void>): Promise<void> {
    this.stopRenderTicker();
    this.renderStartedAt.set(Date.now());
    this.nowMs.set(Date.now());
    let lastPoll = Date.now();
    let polling = false;
    this.renderTickTimer = setInterval(() => {
      const now = Date.now();
      this.nowMs.set(now);
      // One poll at a time: an overview can take longer than the poll interval, and overlapping polls queue up behind
      // the browser's per-host connection limit until progress stops arriving at all.
      if (!polling && now - lastPoll >= RENDER_POLL_MS) {
        lastPoll = now;
        polling = true;
        void this.loadOverview(true).finally(() => (polling = false));
      }
    }, 1_000);
    try {
      await work();
    } finally {
      this.stopRenderTicker();
    }
  }

  private stopRenderTicker(): void {
    if (this.renderTickTimer) clearInterval(this.renderTickTimer);
    this.renderTickTimer = null;
    this.renderStartedAt.set(null);
  }

  private findPost(id: string | null): AutomationPost | null {
    if (!id) return null;
    return this.overview()?.posts.find((p) => p.id === id)
      ?? this.allDatesPosts()?.find((p) => p.id === id)
      ?? null;
  }

  // ---------------------------------------------------------------- details pop-up

  toggleDrawer(kind: 'buffer' | 'verify' | 'signals'): void {
    this.openDrawer.set(this.openDrawer() === kind ? null : kind);
  }

  closeMenus(): void {
    if (this.showHeroMoreMenu()) this.showHeroMoreMenu.set(false);
    if (this.showQueueToolsMenu()) this.showQueueToolsMenu.set(false);
    if (this.openCardMenuId()) this.openCardMenuId.set(null);
  }

  toggleHeroMoreMenu(event: Event): void {
    event.stopPropagation();
    this.showQueueToolsMenu.set(false);
    this.openCardMenuId.set(null);
    this.showHeroMoreMenu.set(!this.showHeroMoreMenu());
  }

  toggleQueueToolsMenu(event: Event): void {
    event.stopPropagation();
    this.showHeroMoreMenu.set(false);
    this.openCardMenuId.set(null);
    this.showQueueToolsMenu.set(!this.showQueueToolsMenu());
  }

  toggleCardMenu(postId: string, event: Event): void {
    event.stopPropagation();
    this.showHeroMoreMenu.set(false);
    this.showQueueToolsMenu.set(false);
    this.openCardMenuId.set(this.openCardMenuId() === postId ? null : postId);
  }

  openPostDetail(post: AutomationPost): void {
    this.closeMenus();
    this.detailModalTab.set('overview');
    this.detailPostId.set(post.id);
    this.swapTemplateSelection.set(post.selectedClipTemplateIds?.[0] || 'auto');
    this.swapReuseAudio.set(true);
    if (this.videoTemplates().length === 0 && !this.loadingVideoTemplates()) {
      void this.loadVideoTemplatesSilent();
    }
  }

  closePostDetail(): void {
    this.detailPostId.set(null);
  }

  /** Escape closes the top-most pop-up or open menu only. */
  onEscape(): void {
    if (this.showHeroMoreMenu() || this.showQueueToolsMenu() || this.openCardMenuId()) {
      this.closeMenus();
      return;
    }
    if (this.pendingConfirm()) this.pendingConfirm.set(null);
    else if (this.storagePickerTarget()) this.storagePickerTarget.set(null);
    else if (this.previewingPost()) this.previewingPost.set(null);
    else if (this.pickingPost()) this.pickingPost.set(null);
    else if (this.editingPost()) this.editingPost.set(null);
    else if (this.wizard()) this.closeWizard();
    else if (this.editingRule()) this.editingRule.set(null);
    else if (this.detailPostId()) this.closePostDetail();
  }

  readonly isAwaitingReview = isAwaitingReview;

  readonly reviewTarget = reviewTarget;

  /** A story run that failed or was stopped can carry on from its failed step instead of starting over. */
  canRetryVideo(post: AutomationPost): boolean {
    return post.status === 'Failed'
      && !!post.attachedStoryRunId
      && !isProceduralWizard(post.visualEngine);
  }

  readonly isProceduralWizard = isProceduralWizard;

  myVoiceLabel(v: MyVoice): string {
    return v.googleEngine ? liveT('studio.live.p0GoogleVoice', { p0: v.name }) : liveT('studio.live.p0LocalVoice', { p0: v.name });
  }

  deityFocusLabel(focus?: string | null): string {
    return this.tx.text(DEITY_FOCUS_OPTIONS.find((x) => x.value === (focus || 'auto'))?.label) || liveT('studio.live.dailyRotatingDeities');
  }

  setStageVoice(voiceId: string | null): void {
    const clean = voiceId && voiceId.trim() ? voiceId.trim() : null;
    this.updateStage({ voiceProfileId: clean });
  }

  setStageBgmVolume(pct: number): void {
    const clamped = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
    this.updateStage({ bgmVolumePercent: clamped });
  }

  onPostVoiceChange(post: AutomationPost, voiceId: string | null): void {
    const clean = voiceId && voiceId.trim() ? voiceId.trim() : null;
    // Empty string clears explicitly on UpdatePostAsync while leaving untouched edits safe.
    post.voiceProfileId = clean ?? '';
    post.voiceProfileName = clean ? (this.myVoices().find((v) => v.id === clean)?.name ?? null) : null;
  }

  onRuleVoiceChange(rule: AutomationRule, voiceId: string | null): void {
    const clean = voiceId && voiceId.trim() ? voiceId.trim() : null;
    rule.voiceProfileId = clean;
    rule.voiceProfileName = clean ? (this.myVoices().find((v) => v.id === clean)?.name ?? null) : null;
  }

  private async loadMyVoicesSilent(): Promise<void> {
    try {
      const voices = await firstValueFrom(this.studioApi.listMyVoices());
      this.myVoices.set(voices ?? []);
    } catch {
      // Optional enrichment: keep UI functional offline or without voices
    }
    try {
      const catalog = await firstValueFrom(this.studioApi.voiceoverVoices());
      this.speechEngineOptions.set((catalog?.engines ?? []).map((e) => ({ id: e.id, name: e.name })));
    } catch {
      // Optional
    }
  }

  async retryVideo(post: AutomationPost): Promise<void> {
    await this.runAction(`ai-video:${post.id}`, async () => {
      await firstValueFrom(this.api.retryVideo(post.id));
      this.status.showNotice(liveT('studio.live.retryingFailedStepWhatWas'));
      await this.loadOverview(true);
    });
  }

  readonly isAwaitingScript = isAwaitingScript;

  isStoryDraftReady(post: AutomationPost): boolean {
    return !isProceduralWizard(post.visualEngine)
      && !!post.attachedStoryRunId
      && post.status === 'PreparedPreview'
      && !isAwaitingScript(post)
      && !isAwaitingReview(post);
  }

  async openDraftClipsStep(post: AutomationPost): Promise<void> {
    if (!post.attachedStoryRunId) {
      this.openGenerateWizard(post);
      return;
    }
    const engine: WizardEngine = post.visualEngine === 'StorageImagesStory' ? 'StorageImagesStory' : 'AiRealisticStory';
    this.resetTemplate();
    this.resetBackgroundPrompt();
    const stage: AutomationStageSettings = { ...DEFAULT_STAGE, ...(post.stage ?? {}) };
    this.wizard.set({
      postId: post.id,
      engine,
      source: 'template',
      step: 'clips',
      stage,
      backdrop: stage.backgroundTemplateAssetId ? 'picture' : 'default',
    });
    await this.loadWizardStoryRun(post.attachedStoryRunId, post.id);
  }

  private async loadWizardStoryRun(runId: string, postId: string): Promise<void> {
    this.wizardStoryLoading.set(true);
    try {
      const run = await firstValueFrom(this.storyAgent.get(runId));
      const cur = this.wizard();
      if (!cur || cur.postId !== postId) return;
      this.wizardStoryRun.set(run);
      this.draftMatchClipDuration.set(run.options?.matchClipDuration ?? true);
      this.draftKeepClipAudio.set(run.options?.keepClipAudio ?? false);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotLoadSavedStory')));
    } finally {
      this.wizardStoryLoading.set(false);
    }
  }

  onWizardStoryRunChange(updated: StoryRun): void {
    this.wizardStoryRun.set(updated);
  }

  // ---------------------------------------------------------------- generate wizard

  openGenerateWizard(post: AutomationPost): void {
    const current: WizardEngine = post.visualEngine
      && post.visualEngine !== 'Auto'
      && post.visualEngine !== 'ClipTemplateVoiceover'
      && post.visualEngine !== 'CreatorTutorialStudio'
      ? post.visualEngine
      : (post.sourceType === 'DevotionalPrarthana' ? 'DevotionalImageReel' : 'AiRealisticStory');
    this.resetTemplate();
    this.resetBackgroundPrompt();
    this.showTemplateLibrary.set(false);
    if (this.librarySongs().length === 0) {
      void firstValueFrom(this.songsApi.list()).then((res) => this.librarySongs.set(res.songs ?? [])).catch(() => {});
    }
    if (this.myVoices().length === 0) {
      void this.loadMyVoicesSilent();
    }
    const isReel = current === 'DevotionalImageReel' || post.stage?.presentationMode === 'DevotionalImageReel';
    const isDevotionalSource = post.sourceType === 'DevotionalPrarthana' || post.sourceType === 'DailyKatha' || post.sourceType === 'HinduFestival';
    const proposedVoice = post.stage?.voiceProfileId ?? post.voiceProfileId ?? (isDevotionalSource ? (this.preferredCustomVoice()?.id ?? null) : null);
    const stage: AutomationStageSettings = {
      ...DEFAULT_STAGE,
      ...(post.stage ?? {}),
      presentationMode: isReel ? 'DevotionalImageReel' : (post.stage?.presentationMode ?? 'Default'),
      backgroundMotion: post.stage?.backgroundMotion ?? (isReel ? 'AutoSmooth' : 'Still'),
      bgmVolumePercent: post.stage?.bgmVolumePercent ?? (isReel ? 18 : isDevotionalSource ? 20 : null),
      includeBackgroundMusic: post.stage ? post.stage.includeBackgroundMusic : (isReel || isDevotionalSource),
      voiceProfileId: proposedVoice,
    };
    this.wizard.set({
      postId: post.id, engine: current, source: 'ai', step: 'engine', stage,
      backdrop: stage.backgroundTemplateAssetId || (isReel && (post.attachedAssetIds?.length ?? 0) > 0) ? 'picture' : 'default',
    });
  }

  /** Re-opens the paste step for a story run that is waiting for its script (template run, or AI fallback). */
  resumeTemplate(post: AutomationPost): void {
    const engine = post.visualEngine === 'StorageImagesStory' ? 'StorageImagesStory' : 'AiRealisticStory';
    this.resetTemplate();
    this.resetBackgroundPrompt();
    const stage: AutomationStageSettings = { ...DEFAULT_STAGE, ...(post.stage ?? {}) };
    this.wizard.set({
      postId: post.id, engine, source: 'template', step: 'template', stage,
      backdrop: stage.backgroundTemplateAssetId ? 'picture' : 'default',
    });
    this.pollTemplate();
  }

  setWizardEngine(engine: WizardEngine): void {
    this.wizard.update((w) => {
      if (!w) return w;
      if (engine === 'DevotionalImageReel') {
        const proposedVoice = w.stage.voiceProfileId ?? this.preferredCustomVoice()?.id ?? null;
        return {
          ...w,
          engine,
          stage: {
            ...w.stage,
            presentationMode: 'DevotionalImageReel',
            backgroundMotion: !w.stage.backgroundMotion || w.stage.backgroundMotion === 'Still' ? 'AutoSmooth' : w.stage.backgroundMotion,
            bgmVolumePercent: w.stage.bgmVolumePercent ?? 18,
            includeBackgroundMusic: true,
            voiceProfileId: proposedVoice,
          },
        };
      }
      return {
        ...w,
        engine,
        stage: { ...w.stage, presentationMode: 'Default' },
      };
    });
  }

  setWizardSource(source: 'ai' | 'template'): void {
    this.wizard.update((w) => (w ? { ...w, source } : w));
  }

  /** Steps shown for the chosen engine: Enhanced 3D / Devotional Image Reel adds Background and Music & voice, one decision per step. */
  wizardSteps(): { key: WizardStep; label: string }[] {
    const wz = this.wizard();
    const steps: { key: WizardStep; label: string }[] = [
      { key: 'engine', label: liveT('studio.live.engine') },
      { key: 'source', label: liveT('studio.live.script') },
    ];
    if (isProceduralWizard(wz?.engine)) {
      steps.push({ key: 'background', label: wz?.engine === 'DevotionalImageReel' ? liveT('studio.live.imagesMotion') : liveT('studio.live.background') }, { key: 'audio', label: liveT('studio.live.musicVoice') });
    } else {
      steps.push({ key: 'audio', label: liveT('studio.live.musicVoice') });
    }
    if (wz?.source === 'template' || wz?.step === 'template' || wz?.step === 'clips') {
      steps.push({ key: 'template', label: liveT('studio.live.templatePaste') });
      if (!isProceduralWizard(wz.engine)) {
        steps.push({ key: 'clips', label: liveT('studio.live.clipsBuild') });
      }
    }
    return steps;
  }

  wizardStepIndex(): number {
    const step = this.wizard()?.step;
    return this.wizardSteps().findIndex((s) => s.key === step);
  }

  wizardNext(): void {
    const steps = this.wizardSteps();
    const next = steps[this.wizardStepIndex() + 1];
    if (!next || next.key === 'template') return;
    this.wizard.update((w) => (w ? { ...w, step: next.key } : w));
    if (next.key === 'background' && !this.bgPromptText()) void this.loadBackgroundPrompt();
  }

  wizardBack(): void {
    this.stopTemplatePoll();
    this.stageDrag = null;
    const wz = this.wizard();
    const prev = this.wizardSteps()[this.wizardStepIndex() - 1];
    this.wizard.update((w) => (w ? { ...w, step: prev?.key ?? 'engine' } : w));
    if (wz?.step === 'clips' && prev?.key === 'template' && !this.templateState()) {
      this.pollTemplate();
    }
  }

  // ---------------------------------------------------------------- Enhanced 3D stage (background, spots, music)

  readonly stageSides: readonly StageSide[] = ['left', 'right'];
  readonly showTemplateLibrary = signal(false);
  private stageDrag: { side: StageSide; box: DOMRect } | null = null;

  private updateStage(change: Partial<AutomationStageSettings>): void {
    this.wizard.update((w) => (w ? { ...w, stage: { ...w.stage, ...change } } : w));
  }

  setWizardBackdrop(backdrop: 'default' | 'picture'): void {
    this.wizard.update((w) => (w ? {
      ...w,
      backdrop,
      // The animated stage has no picture to place characters on, so its spots go back to the defaults.
      stage: backdrop === 'default'
        ? { ...w.stage, backgroundTemplateAssetId: null, leftCharacter: null, rightCharacter: null, backgroundMotion: 'Still' }
        : w.stage,
    } : w));
    if (backdrop === 'picture' && !this.bgPromptText()) void this.loadBackgroundPrompt();
  }

  setStageLocation(value: string): void {
    const v = (value ?? '').slice(0, 200);
    this.updateStage({ locationPrompt: v.trim() ? v : null });
    this.scheduleBackgroundPrompt();
  }

  // ---------------------------------------------------------------- background picture: prompt, AI generation, motion

  readonly bgPrompt = signal<AutomationBackgroundPrompt | null>(null);
  readonly bgPromptText = signal('');
  readonly bgPromptLoading = signal(false);
  /** True once the user typed in the prompt box: automatic rebuilds then leave their text alone. */
  private bgPromptEdited = false;
  private bgPromptTimer: ReturnType<typeof setTimeout> | null = null;

  readonly backdropMotions: ReadonlyArray<{ value: AutomationBackdropMotion; label: string }> = [
    { value: 'AutoSmooth', label: 'Auto Smooth Cycle' },
    { value: 'OrbitRound', label: 'Orbit / Rounding' },
    { value: 'GentleRotate', label: 'Gentle Rotate' },
    { value: 'GentleZoom', label: 'Zoom In' },
    { value: 'ZoomOut', label: 'Zoom Out' },
    { value: 'SlowPan', label: 'Slow Pan' },
    { value: 'Still', label: 'Still' },
  ];

  readonly backdropMotionHint = backdropMotionHint;

  setStageMotion(motion: AutomationBackdropMotion): void {
    this.updateStage({ backgroundMotion: motion });
  }

  readonly promptBasisLabel = promptBasisLabel;

  setBackgroundPromptText(value: string): void {
    this.bgPromptText.set((value ?? '').slice(0, 2000));
    this.bgPromptEdited = true;
  }

  /** Builds the picture prompt from the wizard's current choices. `force` (Rebuild) replaces text the user edited. */
  async loadBackgroundPrompt(force = false): Promise<void> {
    const wz = this.wizard();
    if (!wz || wz.backdrop !== 'picture' || (this.bgPromptEdited && !force)) return;
    this.bgPromptLoading.set(true);
    try {
      const built = await firstValueFrom(this.api.backgroundPicturePrompt(wz.postId, wz.stage));
      const still = this.wizard();
      if (!still || still.postId !== wz.postId || (this.bgPromptEdited && !force)) return;
      this.bgPrompt.set(built);
      this.bgPromptText.set(built.prompt);
      this.bgPromptEdited = false;
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotBuildPicturePrompt')));
    } finally {
      this.bgPromptLoading.set(false);
    }
  }

  private scheduleBackgroundPrompt(): void {
    if (this.bgPromptTimer) clearTimeout(this.bgPromptTimer);
    this.bgPromptTimer = setTimeout(() => {
      this.bgPromptTimer = null;
      void this.loadBackgroundPrompt();
    }, 700);
  }

  private resetBackgroundPrompt(): void {
    if (this.bgPromptTimer) clearTimeout(this.bgPromptTimer);
    this.bgPromptTimer = null;
    this.bgPrompt.set(null);
    this.bgPromptText.set('');
    this.bgPromptEdited = false;
  }

  /** Makes the background picture with the server's image engine and selects it, ready for placing characters. */
  async generateBackgroundPicture(): Promise<void> {
    const wz = this.wizard();
    const text = this.bgPromptText().trim();
    if (!wz || !text) return;
    await this.runAction('bg-generate', async () => {
      // An untouched prompt is rebuilt on the server from the same choices; only an edited one is sent.
      const made = await firstValueFrom(this.api.generateBackgroundPicture(wz.postId, wz.stage, this.bgPromptEdited ? text : null));
      if (this.wizard()?.postId !== wz.postId) return;
      this.updateStage({ backgroundTemplateAssetId: made.assetId });
      this.storageCatalog.set(null); // the new picture shows next time the library opens
      this.status.showNotice(liveT('studio.live.backgroundPictureMadePlaceCharacters'));
    });
  }

  setStageMusic(on: boolean): void {
    this.updateStage({ includeBackgroundMusic: on });
  }

  setStageSong(songId: string | null): void {
    const clean = songId && songId.trim() ? songId.trim() : null;
    this.updateStage({
      attachedSongId: clean,
      includeBackgroundMusic: clean ? true : (this.wizard()?.stage.includeBackgroundMusic ?? false),
    });
  }

  hasRenderedComedyPosts(posts: AutomationPost[]): boolean {
    return posts.filter((p) => p.sourceType === 'FunnyComedy' && !!p.attachedRenderJobId).length >= 2;
  }

  isComedySelected(postId: string): boolean {
    return this.selectedComedyIds().includes(postId);
  }

  toggleComedySelect(postId: string): void {
    const cur = this.selectedComedyIds();
    this.selectedComedyIds.set(cur.includes(postId) ? cur.filter((id) => id !== postId) : [...cur, postId]);
  }

  async compileSelectedComedy(posts: AutomationPost[]): Promise<void> {
    let ids = this.selectedComedyIds();
    if (ids.length < 2) {
      ids = posts
        .filter((p) => p.sourceType === 'FunnyComedy' && !!p.attachedRenderJobId)
        .slice(0, 6)
        .map((p) => p.id);
    }
    if (ids.length < 2) {
      this.status.showError(liveT('studio.live.selectRenderLeast2Funnycomedy'));
      return;
    }
    await this.runAction('compile-comedy', async () => {
      const res = await firstValueFrom(
        this.api.compileComedy({
          postIds: ids,
          title: this.compilationTitle().trim() || null,
          maxSeconds: this.comedyCompilationTargetSeconds,
        })
      );
      this.selectedComedyIds.set([]);
      this.compilationTitle.set('');
      this.status.showNotice(liveT('studio.live.compiledP0ComedyClipsP1', { p0: res.clipCount, p1: res.durationSeconds }));
      await this.loadOverview(true);
    });
  }

  setStageFollowScript(on: boolean): void {
    this.updateStage({ followScriptExactly: !!on });
  }

  setStageReview(on: boolean): void {
    this.updateStage({ reviewSteps: !!on });
  }

  async toggleTemplateLibrary(): Promise<void> {
    const show = !this.showTemplateLibrary();
    this.showTemplateLibrary.set(show);
    if (!show || this.storageCatalog()) return;
    try {
      this.storageCatalog.set(await firstValueFrom(this.api.getStorageMediaCatalog()));
    } catch (err: unknown) {
      this.showTemplateLibrary.set(false);
      this.status.showError(readErr(err, liveT('studio.live.couldNotLoadStudioStorage2')));
    }
  }

  chooseBackgroundTemplate(assetId: string): void {
    this.updateStage({ backgroundTemplateAssetId: assetId });
  }

  async uploadBackgroundTemplate(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    // Quick checks for a clear message; the server validates the real file type and size again.
    if (!TEMPLATE_TYPES.includes(file.type)) {
      this.status.showError(liveT('studio.live.pickPngJpgWebpPicture'));
      return;
    }
    if (file.size > MAX_TEMPLATE_BYTES) {
      this.status.showError(liveT('studio.live.pictureLargerThan25Mb'));
      return;
    }
    await this.runAction('bg-upload', async () => {
      const { projectId } = await firstValueFrom(this.api.backgroundTemplateProject());
      const asset = await firstValueFrom(this.studioApi.uploadAsset(projectId, file));
      this.updateStage({ backgroundTemplateAssetId: asset.id });
      this.storageCatalog.set(null); // the new picture shows next time the library opens
      this.status.showNotice(liveT('studio.live.backgroundPictureUploadedNowPlace'));
    });
  }

  templateImageUrl(assetId: string): string {
    return this.studioApi.assetUrl(assetId);
  }

  stageBox(format: AutomationVideoFormat | undefined) {
    return format === 'Wide' ? STAGE_DEFAULTS.wide : STAGE_DEFAULTS.vertical;
  }

  placementFor(side: StageSide, format: AutomationVideoFormat | undefined): { x: number; y: number; scale: number } {
    const stage = this.wizard()?.stage;
    const saved = side === 'left' ? stage?.leftCharacter : stage?.rightCharacter;
    if (saved) return saved;
    const d = this.stageBox(format)[side];
    return { x: d.x, y: d.y, scale: 1 };
  }

  private setPlacement(side: StageSide, p: { x: number; y: number; scale: number }): void {
    const clamped = {
      x: Math.round(Math.min(0.95, Math.max(0.05, p.x)) * 1000) / 1000,
      y: Math.round(Math.min(0.95, Math.max(0.25, p.y)) * 1000) / 1000,
      scale: Math.round(Math.min(1.8, Math.max(0.5, p.scale)) * 100) / 100,
    };
    this.updateStage(side === 'left' ? { leftCharacter: clamped } : { rightCharacter: clamped });
  }

  setPlacementScale(side: StageSide, format: AutomationVideoFormat | undefined, scale: number): void {
    this.setPlacement(side, { ...this.placementFor(side, format), scale: Number(scale) });
  }

  resetPlacements(): void {
    this.updateStage({ leftCharacter: null, rightCharacter: null });
    this.scheduleBackgroundPrompt();
  }

  startStageDrag(side: StageSide, event: PointerEvent): void {
    const marker = event.currentTarget as HTMLElement;
    const box = marker.parentElement?.getBoundingClientRect();
    if (!box) return;
    event.preventDefault();
    marker.focus();
    marker.setPointerCapture?.(event.pointerId);
    this.stageDrag = { side, box };
  }

  onStageDrag(event: PointerEvent): void {
    const drag = this.stageDrag;
    const post = this.wizardPost();
    if (!drag || !post) return;
    const x = (event.clientX - drag.box.left) / drag.box.width;
    const y = (event.clientY - drag.box.top) / drag.box.height;
    this.setPlacement(drag.side, { ...this.placementFor(drag.side, post.format), x, y });
  }

  endStageDrag(): void {
    // The prompt names the open ground where the characters stand, so it follows a finished drag.
    if (this.stageDrag) this.scheduleBackgroundPrompt();
    this.stageDrag = null;
  }

  nudgePlacement(side: StageSide, format: AutomationVideoFormat | undefined, event: KeyboardEvent): void {
    const step = event.shiftKey ? 0.05 : 0.01;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    const move = d[event.key];
    if (!move) return;
    event.preventDefault();
    const p = this.placementFor(side, format);
    this.setPlacement(side, { ...p, x: p.x + move[0], y: p.y + move[1] });
  }

  readonly characterName = characterName;

  readonly pct = pct;

  /** Saves the stage draft to the post so every render path (AI, template paste, autopilot) uses it. */
  private async saveWizardStage(): Promise<boolean> {
    const wz = this.wizard();
    if (!wz) return true;
    // Story engines save the stage too: the server reads its music & voice choices when it starts the run.
    const post = this.wizardPost();
    const hasAttachedImages = (post?.attachedAssetIds?.length ?? 0) > 0;
    if (wz.engine === 'Procedural3D' && wz.backdrop === 'picture' && !wz.stage.backgroundTemplateAssetId) {
      this.status.showError(liveT('studio.live.uploadPickBackgroundPictureGo'));
      return false;
    }
    if (wz.engine === 'DevotionalImageReel' && wz.backdrop === 'picture' && !wz.stage.backgroundTemplateAssetId && !hasAttachedImages) {
      // Fall cleanly to AI generation on backend if user picked picture without selecting one yet, or ask gently? Actually AI auto-generates deity poster on backend if bgPaths is empty! Keeping seamless!
    }
    const baseStage: AutomationStageSettings = wz.engine === 'DevotionalImageReel'
      ? { ...wz.stage, presentationMode: 'DevotionalImageReel' }
      : wz.stage;
    // An AI-written script has new scenes, so pictures chosen for an earlier pasted script would land on the wrong ones.
    const stage: AutomationStageSettings = wz.source === 'ai' && wz.step !== 'template'
      ? { ...baseStage, sceneBackgroundAssetIds: [] }
      : baseStage;
    let ok = false;
    await this.runAction('stage-save', async () => {
      const saved = await firstValueFrom(this.api.saveStage(wz.postId, stage));
      const curPost = this.wizardPost();
      if (curPost) {
        curPost.stage = saved.stage ?? stage;
        curPost.voiceProfileId = saved.voiceProfileId ?? stage.voiceProfileId ?? null;
        curPost.voiceProfileName = saved.voiceProfileName ?? curPost.voiceProfileName ?? null;
      }
      ok = true;
    });
    return ok;
  }

  closeWizard(): void {
    this.stopTemplatePoll();
    this.wizard.set(null);
    this.resetTemplate();
    this.resetBackgroundPrompt();
  }

  async startWizard(): Promise<void> {
    const wz = this.wizard();
    const post = this.wizardPost();
    if (!wz || !post) return;
    if (!(await this.saveWizardStage())) return;

    if (wz.source === 'ai') {
      // The ai path closes the wizard only when the request went through; a failure stays visible in the banner.
      if (isProceduralWizard(wz.engine)) {
        await this.triggerAnimated3DVideo(post, wz.engine);
      } else {
        post.visualEngine = wz.engine;
        await this.triggerAiVideo(post);
      }
      if (!this.errorMessage()) this.closeWizardFor(post.id);
      return;
    }

    // A template fetched for an earlier length/engine choice must not show while the new one loads.
    this.templateState.set(null);
    if (isProceduralWizard(wz.engine)) {
      this.wizard.set({ ...wz, step: 'template' });
      this.pollTemplate();
      return;
    }

    // Story engines: start a manual-writer run; its research runs first, then the template becomes available.
    post.visualEngine = wz.engine;
    await this.triggerAiVideo(post, true);
    if (this.errorMessage()) return;
    this.wizard.set({ ...wz, step: 'template' });
    this.pollTemplate();
  }

  private pollTemplate(): void {
    this.stopTemplatePoll();
    const wz = this.wizard();
    if (!wz) return;
    if (!this.templateState()) this.templateState.set({ ready: false, message: liveT('studio.live.preparingTemplate') });

    void firstValueFrom(this.api.getScriptTemplate(wz.postId, wz.engine, this.postDurationSeconds(wz.postId))).then(
      (tpl) => {
        const still = this.wizard();
        if (!still || still.postId !== wz.postId || still.step !== 'template') return;
        this.templateState.set(tpl);
        if (!tpl.ready) this.templatePollTimer = setTimeout(() => this.pollTemplate(), TEMPLATE_POLL_MS);
      },
      (err: unknown) => {
        if (!this.wizard()) return;
        this.templateState.set({ ready: false, message: readErr(err, liveT('studio.live.couldNotLoadTemplate')) });
      }
    );
  }

  private stopTemplatePoll(): void {
    if (this.templatePollTimer) clearTimeout(this.templatePollTimer);
    this.templatePollTimer = null;
  }

  private resetTemplate(): void {
    this.templateState.set(null);
    this.templateReply.set('');
    this.wizardStoryRun.set(null);
    this.wizardStoryLoading.set(false);
    this.draftMatchClipDuration.set(true);
    this.draftKeepClipAudio.set(false);
    if (this.scenePlanTimer) clearTimeout(this.scenePlanTimer);
    this.scenePlanTimer = null;
    this.scenePlan.set(null);
    this.scenePics.set([]);
    this.scenePicMeta.set([]);
    this.sceneBusy.set(null);
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    this.copiedTimer = null;
    this.copiedKey.set(null);
  }

  // ---------------------------------------------------------------- scene pictures (template path, Enhanced 3D)

  /** Scene pictures apply to Enhanced 3D without a single background picture (that one covers the whole video). */
  showScenePictures(): boolean {
    const wz = this.wizard();
    return !!wz && isProceduralWizard(wz.engine) && wz.backdrop !== 'picture';
  }

  onTemplateReplyChange(value: string): void {
    this.templateReply.set(value ?? '');
    if (!this.showScenePictures()) return;
    if (this.scenePlanTimer) clearTimeout(this.scenePlanTimer);
    this.scenePlanTimer = setTimeout(() => {
      this.scenePlanTimer = null;
      void this.loadScenePlan();
    }, 800);
  }

  /** Asks the server which pictures the pasted script needs, in the order the video uses them. */
  async loadScenePlan(): Promise<void> {
    const wz = this.wizard();
    const reply = this.templateReply().trim();
    if (!wz || reply.length < 20) {
      this.scenePlan.set(null);
      return;
    }
    this.scenePlanLoading.set(true);
    try {
      const plan = await firstValueFrom(this.api.scenePicturePlan(wz.postId, reply, wz.stage));
      if (this.wizard()?.postId !== wz.postId) return;
      this.scenePlan.set(plan);
      // Keep pictures already chosen; the slot count follows the script.
      const current = this.scenePics();
      const currentMeta = this.scenePicMeta();
      const nextPics = plan.scenes.map((_, i) => current[i] ?? wz.stage.sceneBackgroundAssetIds?.[i] ?? null);
      this.scenePics.set(nextPics);
      this.scenePicMeta.set(plan.scenes.map((_, i) => (nextPics[i] ? currentMeta[i] ?? null : null)));
    } catch (err: unknown) {
      this.scenePlan.set(null);
      this.status.showError(readErr(err, liveT('studio.live.couldNotReadScenesScript')));
    } finally {
      this.scenePlanLoading.set(false);
    }
  }

  private setScenePic(index: number, assetId: string | null, meta: ScenePicMeta | null = null): void {
    this.scenePics.update((list) => list.map((id, i) => (i === index ? assetId : id)));
    this.scenePicMeta.update((list) => list.map((m, i) => (i === index ? meta : m)));
  }

  clearScenePic(index: number): void {
    this.setScenePic(index, null, null);
  }

  clearAllScenePics(): void {
    this.scenePics.update((list) => list.map(() => null));
    this.scenePicMeta.update((list) => list.map(() => null));
  }

  moveScenePic(index: number, delta: -1 | 1): void {
    const target = index + delta;
    this.scenePics.update((list) => {
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    this.scenePicMeta.update((list) => {
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  suggestedFileLabel(scene: { number: number; setting: string }, count: number): string {
    return suggestedSceneFileName(scene.number, count, scene.setting);
  }

  copyWithFlash(key: string, text: string, label: string): void {
    this.copyText(text, label);
    this.copiedKey.set(key);
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => {
      this.copiedTimer = null;
      this.copiedKey.update((cur) => (cur === key ? null : cur));
    }, 1800);
  }

  copyBatchPrompts(plan: AutomationScenePicturePlan): void {
    const text = formatSceneBatchPrompt(plan, true);
    if (!text) return;
    this.copyWithFlash(
      'batch',
      text,
      liveT('studio.live.allP0PicturePromptsCopied', { p0: plan.scenes.length }),
    );
  }

  private async uploadSceneSlotAsset(
    projectId: string,
    postId: string,
    index: number,
    file: File,
    meta: ScenePicMeta,
  ): Promise<boolean> {
    const asset = await firstValueFrom(this.studioApi.uploadAsset(projectId, file));
    if (this.wizard()?.postId !== postId) return false;
    this.setScenePic(index, asset.id, meta);
    return true;
  }

  /**
   * Uploads several pictures at once — via file picker or drag-and-drop — matching each file
   * by filename convention (01.png, scene-2.jpg, river_ghat.png) or browser-safe order (1, 2 … 10).
   */
  async uploadScenePictures(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    await this.uploadSceneFileBatch(files);
  }

  async uploadSceneFileBatch(files: File[]): Promise<void> {
    const wz = this.wizard();
    const plan = this.scenePlan();
    if (!wz || !plan || files.length === 0) return;

    const bad = files.map((f) => checkPictureFile(f)).find((m) => m);
    if (bad) {
      this.status.showError(bad);
      return;
    }

    const matchPlan = planScenePictureUploads(files, plan.scenes, this.scenePics());
    if (matchPlan.assignments.length === 0) {
      const detail = matchPlan.skipped[0]?.reason ? ` (${matchPlan.skipped[0].reason})` : '';
      this.status.showError(`${summarizeSceneUploadPlan([], matchPlan.skipped.length)}${detail}`);
      return;
    }

    this.sceneBusy.set(-1);
    const completed: typeof matchPlan.assignments = [];
    try {
      const { projectId } = await firstValueFrom(this.api.backgroundTemplateProject());
      for (const item of matchPlan.assignments) {
        this.sceneBusy.set(item.sceneIndex);
        const ok = await this.uploadSceneSlotAsset(projectId, wz.postId, item.sceneIndex, item.file, {
          name: item.file.name,
          reasonText: matchReasonLabel(item.reason),
        });
        if (!ok) return;
        completed.push(item);
      }
      this.storageCatalog.set(null);
      const summary = summarizeSceneUploadPlan(completed, matchPlan.skipped.length);
      const skipNote = matchPlan.skipped[0]?.reason ? liveT('studio.live.firstSkippedP0P1', { p0: matchPlan.skipped[0].file.name, p1: matchPlan.skipped[0].reason }) : '';
      this.status.showNotice(`${summary}${skipNote}`);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.pictureCouldNotUploadedOnes')));
    } finally {
      this.sceneBusy.set(null);
    }
  }

  async uploadScenePicture(index: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    await this.uploadSceneFile(index, file);
  }

  async uploadSceneFile(index: number, file: File | undefined): Promise<void> {
    const wz = this.wizard();
    if (!wz || !file) return;
    const bad = checkPictureFile(file);
    if (bad) {
      this.status.showError(bad);
      return;
    }
    this.sceneBusy.set(index);
    try {
      const { projectId } = await firstValueFrom(this.api.backgroundTemplateProject());
      await this.uploadSceneSlotAsset(projectId, wz.postId, index, file, {
        name: file.name,
        reasonText: liveT('studio.live.pickedScene'),
      });
      this.storageCatalog.set(null);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotUploadPicture')));
    } finally {
      this.sceneBusy.set(null);
    }
  }

  /** Makes one scene's picture with the app's image engine from that scene's prompt. */
  async generateScenePicture(index: number): Promise<boolean> {
    const wz = this.wizard();
    const scene = this.scenePlan()?.scenes[index];
    if (!wz || !scene) return false;
    this.sceneBusy.set(index);
    try {
      const made = await firstValueFrom(this.api.generateBackgroundPicture(wz.postId, wz.stage, scene.prompt));
      if (this.wizard()?.postId !== wz.postId) return false;
      this.setScenePic(index, made.assetId, { name: `AI (${made.provider})`, reasonText: 'generated' });
      this.storageCatalog.set(null);
      return true;
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotMakePictureScene', { p0: index + 1 })));
      return false;
    } finally {
      this.sceneBusy.set(null);
    }
  }

  /** Fills every empty slot with the image engine, one after another; stops at the first failure. */
  async generateMissingScenePictures(): Promise<void> {
    const empty = this.scenePics().map((id, i) => (id ? -1 : i)).filter((i) => i >= 0);
    for (const i of empty) {
      if (!(await this.generateScenePicture(i))) return;
    }
    if (empty.length > 0) this.status.showNotice(liveT('studio.live.everySceneHasPictureNow'));
  }

  sceneLabel(setting: string, time: string): string {
    const words = (v: string) => v.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    const place = setting === 'Auto' ? 'scene' : words(setting);
    return time === 'Auto' ? place : `${place}, ${words(time)}`;
  }

  async submitTemplateReply(): Promise<void> {
    const wz = this.wizard();
    const post = this.wizardPost();
    const reply = this.templateReply().trim();
    if (!wz || !post || !reply) return;
    const is3d = isProceduralWizard(wz.engine);

    // Scene pictures are all-or-nothing: a gap would move every later scene onto the wrong picture.
    if (is3d && this.showScenePictures()) {
      const pics = this.scenePics();
      const filled = pics.filter((id) => !!id).length;
      if (filled > 0 && filled < pics.length) {
        this.status.showError(liveT('studio.live.addPictureEverySceneP0', { p0: filled, p1: pics.length }));
        return;
      }
      const ids = filled > 0 ? (pics as string[]) : [];
      const same = JSON.stringify(ids) === JSON.stringify(wz.stage.sceneBackgroundAssetIds ?? []);
      if (!same) {
        this.wizard.set({ ...wz, stage: { ...wz.stage, sceneBackgroundAssetIds: ids } });
        if (!(await this.saveWizardStage())) return;
      }
    }

    const submit = async () => {
      await firstValueFrom(this.api.submitScriptTemplate(post.id, wz.engine, reply, {
        targetSeconds: this.postDurationSeconds(post.id),
        subtitlePreset: is3d ? (post.subtitlePreset || 'event-glow') : null,
      }));
      this.status.showNotice(
        is3d
          ? liveT('studio.live.scriptAcceptedEnhanced3dVideo')
          : liveT('studio.live.scriptAcceptedScenesVoicesMusic')
      );
      this.closeWizardFor(post.id);
      await this.loadOverview(true);
    };
    await this.runAction(is3d ? `anim3d:${post.id}` : `ai-video:${post.id}`, is3d ? () => this.withRenderProgress(submit) : submit);
  }

  async submitTemplateAsDraft(): Promise<void> {
    const wz = this.wizard();
    const post = this.wizardPost();
    const reply = this.templateReply().trim();
    if (!wz || !post || !reply || isProceduralWizard(wz.engine)) return;

    await this.runAction(`ai-draft:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.submitScriptTemplate(post.id, wz.engine, reply, {
        targetSeconds: this.postDurationSeconds(post.id),
        saveAsDraft: true,
      }));
      this.syncUpdatedPostState(updated, true);
      if (updated.attachedStoryRunId) {
        this.wizard.update((cur) => (cur && cur.postId === post.id ? { ...cur, step: 'clips' } : cur));
        await this.loadWizardStoryRun(updated.attachedStoryRunId, post.id);
        this.status.showNotice(liveT('studio.live.draftSavedAttachMp4Clips'));
      } else {
        this.closeWizardFor(post.id);
      }
      await this.loadOverview(true);
    });
  }

  async submitTemplateAsProjectOnly(): Promise<void> {
    const wz = this.wizard();
    const post = this.wizardPost();
    const reply = this.templateReply().trim();
    if (!wz || !post || !reply || isProceduralWizard(wz.engine)) return;

    await this.runAction(`ai-video:${post.id}`, async () => {
      await firstValueFrom(this.api.submitScriptTemplate(post.id, wz.engine, reply, {
        targetSeconds: this.postDurationSeconds(post.id),
        createProjectOnly: true,
      }));
      this.status.showNotice(liveT('studio.live.scriptAcceptedCreatingEditableProject'));
      this.closeWizardFor(post.id);
      await this.loadOverview(true);
    });
  }

  async buildDraftFromClipsStep(createProjectOnly: boolean): Promise<void> {
    const wz = this.wizard();
    const post = this.wizardPost();
    if (!wz || !post) return;
    const actionKey = createProjectOnly ? `draft-project:${post.id}` : `draft-build:${post.id}`;
    await this.runAction(actionKey, async () => {
      await firstValueFrom(this.api.buildStoryDraft(post.id, {
        matchClipDuration: this.draftMatchClipDuration(),
        keepClipAudio: this.draftKeepClipAudio(),
        createProjectOnly,
      }));
      this.status.showNotice(
        createProjectOnly
          ? liveT('studio.live.buildingEditableProjectDraftAttached')
          : liveT('studio.live.buildingFullVideoDraftAttached')
      );
      this.closeWizardFor(post.id);
      await this.loadOverview(true);
    });
  }

  /** Closes the wizard only if it is still showing this post (the user may have hidden it and opened another). */
  private closeWizardFor(postId: string): void {
    if (this.wizard()?.postId === postId) this.closeWizard();
  }

  sourceInfo(type: AutomationSourceType) {
    return SOURCE_LABELS[type] ?? SOURCE_LABELS.CustomPrompt;
  }

  postEventColor(post: AutomationPost): string {
    return post.eventColorHex || this.sourceInfo(post.sourceType).color;
  }

  postHeaderBanner(post: AutomationPost): string {
    return post.headerBannerText || this.sourceInfo(post.sourceType).banner;
  }

  communityCardUrl(postId: string): string {
    return this.api.communityCardUrl(postId);
  }

  readonly youtubeCommunityUrl = youtubeCommunityUrl;

  copyCommunityPost(post: AutomationPost): void {
    const body = (post.communityPostText || post.script || '').trim();
    const poll = (post.communityPollOptions?.length ?? 0) > 0
      ? liveT('studio.live.pollOptionsP0', { p0: post.communityPollOptions!.map((o, idx) => `${idx + 1}. ${o}`).join('\n') })
      : '';
    this.copyText(`${body}${poll}`, liveT('studio.live.communityPostTextPollCopied'));
  }

  statusInfo(st: AutomationPostStatus) {
    return STATUS_BADGE[st] ?? STATUS_BADGE.PreparedPreview;
  }

  modeLabel(mode: AutomationPostMode): string {
    return this.tx.text(MODE_LABELS[mode] ?? mode);
  }

  strategyLabel(strategy: AutomationVideoStrategy): string {
    return this.tx.text(STRATEGY_LABELS[strategy] ?? strategy);
  }

  visualEngineLabel(engine?: AutomationVisualEngine | null): string {
    return this.tx.text(VISUAL_ENGINE_OPTIONS.find((v) => v.value === (engine ?? 'Auto'))?.label) || liveT('studio.live.autoEngine');
  }

  narrativeModeLabel(mode?: AutomationNarrativeMode | null): string {
    return this.tx.text(NARRATIVE_MODE_OPTIONS.find((m) => m.value === (mode ?? 'Auto'))?.shortLabel) || liveT('studio.live.autoLength');
  }

  storageAssetThumbnailUrl(assetId: string): string {
    return this.api.storageAssetThumbnailUrl(assetId);
  }

  async onDateChange(date: string): Promise<void> {
    if (!date) return;
    this.selectedDate.set(date);
    await this.loadOverview();
  }

  async loadOverview(silent = false): Promise<void> {
    if (!silent && !this.overview()) this.loading.set(true);
    try {
      const ov = await firstValueFrom(this.api.getOverview(this.selectedDate(), silent));
      this.overview.set(ov);
      this.hydrateSettingsForm(ov.settings);
      this.errorMessage.set(null);
      if (this.showAllDates()) {
        await this.refreshAllDatesPosts(ov);
      }
      if (this.myVoices().length === 0) void this.loadMyVoicesSilent();
      if (this.videoTemplates().length === 0 && !this.loadingVideoTemplates()) {
        void this.loadVideoTemplatesSilent();
      }
      if (!silent || this.drives().length === 0) {
        this.youtube.driveConnections().subscribe({
          next: (list) => this.drives.set(list ?? []),
          error: () => { /* optional */ },
        });
      }
    } catch (err: unknown) {
      if (!silent) {
        this.errorMessage.set(readErr(err, liveT('studio.live.failedLoadAutoPostWorkspace')));
      }
    } finally {
      if (!silent) this.loading.set(false);
    }
  }

  async prepareBufferHorizon(channelId?: string | null): Promise<void> {
    await this.runAction('prepare-buffer', async () => {
      const res = await firstValueFrom(
        this.api.prepareBufferHorizon({
          startDateKey: this.selectedDate(),
          days: 14,
          channelId: channelId ?? null,
          rebalanceChannels: true,
        })
      );
      this.status.showNotice(
        liveT('studio.live.preparedP0NewP1Updated2', { p0: res.postsCreated, p1: res.postsUpdated, p2: res.daysNewlyPrepared })
      );
      await this.loadOverview(true);
    });
  }

  async handleWeeklyNotificationAction(actionLabel: string, channelId?: string | null): Promise<void> {
    if (actionLabel === 'Auto-Setup Pipelines') {
      await this.bootstrapStarterRules();
      return;
    }
    await this.prepareBufferHorizon(channelId);
  }

  async toggleShowAllDates(checked: boolean): Promise<void> {
    this.showAllDates.set(checked);
    this.queuePage.set(0);
    if (!checked) return;
    const ov = this.overview();
    if (!ov) return;
    await this.refreshAllDatesPosts(ov);
  }

  private async refreshAllDatesPosts(ov: AutomationOverview): Promise<void> {
    try {
      const from = ov.weeklyBuffer?.currentWeekStart ?? ov.dateKey;
      const to = ov.weeklyBuffer?.nextWeekEnd ?? undefined;
      const list = await firstValueFrom(this.api.listQueue({ from, to, limit: 400 }));
      this.allDatesPosts.set(list);
    } catch {
      // Fallback gracefully to currently loaded posts if queue lookup fails transiently.
    }
  }

  isWeeklyChannelsExpanded(wb: WeeklyBufferSummary): boolean {
    return this.showWeeklyBufferDetails() ?? !wb.isCurrentWeekComplete;
  }

  toggleWeeklyChannels(wb: WeeklyBufferSummary): void {
    this.showWeeklyBufferDetails.set(!this.isWeeklyChannelsExpanded(wb));
  }

  readonly isGlobalEnglishChannelHint = isGlobalEnglishChannelHint;

  async bootstrapStarterRules(): Promise<void> {
    await this.runAction('bootstrap', async () => {
      const created = await firstValueFrom(this.api.bootstrapRules());
      this.status.showNotice(liveT('studio.live.configuredP0DynamicEcosystemPipeline', { p0: created.length }));
      await this.loadOverview(true);
      this.activeTab.set('rules');
    });
  }

  async prepareToday(forceRegenerate: boolean): Promise<void> {
    await this.runAction('prepare', async () => {
      const res = await firstValueFrom(
        this.api.prepare({ dateKey: this.selectedDate(), forceRegenerate })
      );
      this.status.showNotice(
        liveT('studio.live.preparedP0NewP1Updated', { p0: res.postsCreated, p1: res.postsUpdated, p2: res.dateKey })
      );
      await this.loadOverview(true);
      this.activeTab.set('queue');
    });
  }

  async rebalanceStarterChannels(): Promise<void> {
    await this.runAction('rebalance', async () => {
      const res = await firstValueFrom(this.api.rebalanceChannels());
      this.status.showNotice(
        liveT('studio.live.routedP0RuleSP1', { p0: res.rulesUpdated, p1: res.topicsUpdated, p2: res.postsUpdated })
      );
      await this.loadOverview(true);
    });
  }

  async runPreparePublishPack(): Promise<void> {
    await this.runAction('prepare-pack', async () => {
      const res = await firstValueFrom(
        this.api.preparePublishPack({
          dateKey: this.selectedDate(),
          rebalanceChannels: true,
          generateVideos: true,
          syncToCalendar: true,
          scheduleOnYouTubePrivate: true,
        })
      );
      const warnSuffix = res.warnings.length > 0 ? liveT('studio.live.p0NoteSP1', { p0: res.warnings.length, p1: res.warnings[0] }) : '';
      this.status.showNotice(
        liveT('studio.live.preparedP0ItemSP12', { p0: res.preparedCount, p1: res.dateKey, p2: res.videosReadyCount, p3: res.thumbnailsReadyCount, p4: res.calendarSyncedCount, p5: res.scheduledPrivateOnYouTubeCount, p6: warnSuffix })
      );
      await this.loadOverview(true);
      this.activeTab.set('queue');
    });
  }

  async runSingleRule(rule: AutomationRule): Promise<void> {
    await this.runAction('prepare-rule', async () => {
      const res = await firstValueFrom(
        this.api.prepare({ dateKey: this.selectedDate(), ruleId: rule.id, forceRegenerate: true })
      );
      this.status.showNotice(liveT('studio.live.preparedP0ItemSP1', { p0: res.posts.length, p1: rule.name }));
      await this.loadOverview(true);
      this.activeTab.set('queue');
    });
  }

  openPostEditor(post: AutomationPost): void {
    this.closeMenus();
    this.detailPostId.set(null);
    this.editModalTab.set('seo');
    this.editingPost.set({
      ...post,
      tags: [...post.tags],
      trackedFunnelUrls: [...post.trackedFunnelUrls],
      attachedAssetIds: [...(post.attachedAssetIds ?? [])],
    });
    this.editingTagsCsv = post.tags.join(', ');
    this.editingScheduledLocal = toLocalDateTimeInput(post.scheduledAtUtc);

    const cfg = this.overview()?.settings;
    this.templateDateText.set(post.dateKey);
    this.templateTitleText.set(post.title);
    this.templateSubtitleText.set(post.headerBannerText || post.sourceTitle || '');
    this.templateBgAssetId.set((post.attachedAssetIds?.[0]) || cfg?.panchangDefaultBackgroundAssetId || '');
    const defaultWm = post.sourceType === 'HinduPanchang' || post.sourceType === 'DailyRashifal'
      ? (cfg?.panchangShowWatermark ?? false)
      : true;
    this.templateShowWatermark.set(post.showWatermark ?? defaultWm);
    this.templateSaveDefaultBg.set(false);
    this.templateThumbnailStyle.set(cfg?.panchangThumbnailTemplateStyle || 'Auto');
    this.templateSaveDefaultStyle.set(false);
    this.publishAdvice.set(null);
  }

  async savePostEdits(): Promise<void> {
    const draft = this.editingPost();
    if (!draft) return;
    draft.tags = this.editingTagsCsv
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    const parsedSchedule = fromLocalDateTimeInput(this.editingScheduledLocal);
    if (parsedSchedule) {
      draft.scheduledAtUtc = parsedSchedule;
    }
    await this.runAction('save-post', async () => {
      await firstValueFrom(this.api.updatePost(draft.id, draft));
      this.editingPost.set(null);
      this.status.showNotice(liveT('studio.live.postMetadataScheduleYoutubeDetails'));
      await this.loadOverview(true);
    });
  }

  hasPostThumbnail(post: AutomationPost): boolean {
    return !!(post.thumbnailStorageKey || (post.thumbnailFrameAtSeconds !== null && post.thumbnailFrameAtSeconds !== undefined));
  }

  postThumbnailUrl(post: AutomationPost): string {
    return this.api.postThumbnailUrl(post.id, post.updatedAtUtc);
  }

  categoryName(categoryId?: string | null): string {
    return this.tx.text(this.youtubeCategories.find((c) => c.id === categoryId)?.name ?? (categoryId || 'People & Blogs'));
  }

  readonly youtubeTagsLength = youtubeTagsLength;

  editingTagsCount(): number {
    return this.editingTagsCsv.split(',').map((t) => t.trim()).filter((t) => t.length > 0).length;
  }

  editingTagsLength(): number {
    return youtubeTagsLength(this.editingTagsCsv.split(','));
  }

  readonly formatLocalSchedule = formatLocalSchedule;

  readonly formatDisplay = formatDisplay;

  readonly privacyDisplay = privacyDisplay;

  postReadiness(post: AutomationPost): PostReadiness {
    return postReadiness(post, this.categoryName(post.categoryId), this.hasPostThumbnail(post));
  }

  private syncUpdatedPostState(updated: AutomationPost, refreshFullEditor = false): void {
    const editing = this.editingPost();
    if (editing && editing.id === updated.id) {
      if (refreshFullEditor) {
        this.editingPost.set({
          ...updated,
          tags: [...updated.tags],
          trackedFunnelUrls: [...updated.trackedFunnelUrls],
          attachedAssetIds: [...(updated.attachedAssetIds ?? [])],
        });
        this.editingTagsCsv = updated.tags.join(', ');
        this.editingScheduledLocal = toLocalDateTimeInput(updated.scheduledAtUtc);
      } else {
        this.editingPost.set({
          ...editing,
          thumbnailStorageKey: updated.thumbnailStorageKey,
          thumbnailFrameAtSeconds: updated.thumbnailFrameAtSeconds,
          thumbnailSource: updated.thumbnailSource,
          aiThumbnailPrompt: updated.aiThumbnailPrompt,
          updatedAtUtc: updated.updatedAtUtc,
        });
      }
    }
    const previewing = this.previewingPost();
    if (previewing && previewing.id === updated.id) {
      this.previewingPost.set(updated);
    }
    this.overview.update((ov) =>
      ov ? { ...ov, posts: replacePostInList(ov.posts, updated) ?? ov.posts } : ov
    );
    this.allDatesPosts.update((list) => replacePostInList(list, updated));
  }

  async onPostThumbnailFile(post: AutomationPost, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!/^image\/(jpeg|png)$/i.test(file.type) && !/\.(png|jpe?g)$/i.test(file.name)) {
      this.status.showError(liveT('studio.live.thumbnailMustJpgPngPicture'));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.status.showError(liveT('studio.live.thumbnailUploadMust2Mb'));
      return;
    }

    let dataUrl: string;
    try {
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read file')));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
    } catch {
      this.status.showError(liveT('studio.live.thumbnailPictureCouldNotRead'));
      return;
    }

    this.thumbnailBusyId.set(post.id);
    try {
      const updated = await firstValueFrom(this.api.setPostThumbnail(post.id, { imageBase64: dataUrl }));
      this.syncUpdatedPostState(updated);
      this.status.showNotice(liveT('studio.live.thumbnailUploadedP0', { p0: updated.title }));
      await this.loadOverview(true);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.thumbnailUploadFailed')));
    } finally {
      this.thumbnailBusyId.set(null);
    }
  }

  async generateAiPostThumbnail(post: AutomationPost, promptOverride?: string | null): Promise<void> {
    this.thumbnailBusyId.set(`ai:${post.id}`);
    try {
      const updated = await firstValueFrom(this.api.generateAiThumbnail(post.id, promptOverride ?? post.aiThumbnailPrompt));
      this.syncUpdatedPostState(updated);
      this.status.showNotice(liveT('studio.live.generatedAiThumbnailP0', { p0: updated.title }));
      await this.loadOverview(true);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.aiThumbnailGenerationFailed')));
    } finally {
      this.thumbnailBusyId.set(null);
    }
  }

  async setFrameThumbnail(post: AutomationPost): Promise<void> {
    const secs = Math.max(0, Number(this.thumbFrameSeconds() || 0));
    this.thumbnailBusyId.set(post.id);
    try {
      const updated = await firstValueFrom(this.api.setPostThumbnail(post.id, { frameAtSeconds: secs }));
      this.syncUpdatedPostState(updated);
      this.status.showNotice(liveT('studio.live.thumbnailSetVideoFrameP0', { p0: secs }));
      await this.loadOverview(true);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotPickVideoFrame')));
    } finally {
      this.thumbnailBusyId.set(null);
    }
  }

  async clearPostThumbnail(post: AutomationPost): Promise<void> {
    this.thumbnailBusyId.set(post.id);
    try {
      const updated = await firstValueFrom(this.api.deletePostThumbnail(post.id));
      this.syncUpdatedPostState(updated);
      this.status.showNotice(liveT('studio.live.customThumbnailCleared'));
      await this.loadOverview(true);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotRemoveThumbnail')));
    } finally {
      this.thumbnailBusyId.set(null);
    }
  }

  async autoFillPostDetails(post: AutomationPost): Promise<void> {
    await this.runAction(`autofill:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.autoFillDetails(post.id));
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.autoFilledMissingMetadataTags', { p0: updated.title }));
      await this.loadOverview(true);
    });
  }

  async regenerateTitleOnly(post: AutomationPost): Promise<void> {
    await this.runAction(`ai-title:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.regenerateTitleOnly(post.id, { avoidTitle: post.title }));
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.aiRewroteOnlyTitleP0', { p0: updated.title }));
      await this.loadOverview(true);
    });
  }

  async generateAllMissingThumbnails(): Promise<void> {
    await this.runAction('gen-missing-thumbs', async () => {
      const result = await firstValueFrom(this.api.generateMissingThumbnails({}));
      for (const updated of result.updatedPosts ?? []) {
        this.syncUpdatedPostState(updated, false);
      }
      this.status.showNotice(
        liveT('studio.live.generatedHighSeoTextPage', { p0: result.generatedCount, p1: result.scannedCount })
      );
      await this.loadOverview(true);
    });
  }

  async onFlowVideoUploadToDrive(post: AutomationPost, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    await this.runAction(`drive-up:${post.id}`, async () => {
      const result = await firstValueFrom(
        this.api.uploadVideoToDrive(file, {
          postId: post.id,
          channelId: post.targetChannelId ?? null,
          title: post.title || null,
        })
      );
      if (result.post) {
        this.syncUpdatedPostState(result.post, true);
      }
      this.status.showNotice(liveT('studio.live.uploadedP0GoogleDriveAttached', { p0: file.name, p1: post.title }));
      await this.loadOverview(true);
    });
  }

  async verifyPostFacts(post: AutomationPost): Promise<void> {
    const hadPublishedVideo = !!post.publishedVideoId;
    await this.runAction(`verify:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.verifyPost(post.id));
      this.syncUpdatedPostState(updated, true);
      if (hadPublishedVideo && !updated.publishedVideoId && updated.status !== 'Published') {
        this.status.showNotice(liveT('studio.live.detectedVideoWasDeletedYoutube'));
      } else if (updated.verificationStatus === 'Mismatch') {
        this.status.showError(updated.verificationSummary || liveT('studio.live.dateFactMismatchDetected'));
      } else {
        this.status.showNotice(updated.verificationSummary || liveT('studio.live.factsVerifiedP0', { p0: updated.title }));
      }
      await this.loadOverview(true);
    });
  }

  async reverifyAndFixPost(post: AutomationPost): Promise<void> {
    await this.runAction(`fix:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.reverifyAndFixPost(post.id));
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.refreshedP0LiveVerifiedFacts', { p0: updated.title, p1: updated.dateKey }));
      await this.loadOverview(true);
    });
  }

  googleVerifyUrl(query: string): string {
    return `https://www.google.com/search?q=${encodeURIComponent(query || '')}`;
  }

  postGoogleVerifyUrl(post: AutomationPost): string {
    const label = post.sourceTitle || post.title;
    if (post.sourceType === 'HinduFestival' && post.sourceItemKey) {
      const m = /^festival:(\d{4}-\d{2}-\d{2}):/.exec(post.sourceItemKey);
      if (m) return this.googleVerifyUrl(`${label} ${m[1]} DrikPanchang`);
    }
    return this.googleVerifyUrl(`${label} ${post.dateKey}`);
  }

  async openVideoPicker(post: AutomationPost): Promise<void> {
    this.pickingPost.set(post);
    this.loadingCandidates.set(true);
    this.videoCandidates.set([]);
    try {
      const list = await firstValueFrom(this.api.getVideoCandidates(post.id));
      this.videoCandidates.set(list);
    } catch (err: unknown) {
      this.errorMessage.set(readErr(err, liveT('studio.live.couldNotLoadVideoCandidates')));
    } finally {
      this.loadingCandidates.set(false);
    }
  }

  async selectVideoCandidate(cand: AutomationVideoCandidate): Promise<void> {
    const post = this.pickingPost();
    if (!post) return;
    await this.runAction('attach', async () => {
      await firstValueFrom(
        this.api.attachVideo(post.id, cand.kind === 'drive' ? { handoffId: cand.id } : { renderJobId: cand.id })
      );
      this.pickingPost.set(null);
      this.status.showNotice(liveT('studio.live.attachedP0Post', { p0: cand.title }));
      await this.loadOverview(true);
    });
  }

  async triggerAiVideo(post: AutomationPost, useTemplateScript = false): Promise<void> {
    const chosenDuration = this.postDurationSeconds(post.id);
    const engine = post.visualEngine ?? 'Auto';
    await this.runAction(`ai-video:${post.id}`, async () => {
      const updated = await firstValueFrom(
        this.api.generateVideo(post.id, {
          visualEngine: engine,
          narrativeMode: post.narrativeMode ?? 'Auto',
          targetSeconds: chosenDuration > 0 ? chosenDuration : (post.targetSeconds ?? null),
          attachedAssetIds: post.attachedAssetIds ?? [],
          useTemplateScript,
          voiceProfileId: post.stage?.voiceProfileId ?? post.voiceProfileId ?? null,
        })
      );
      if (useTemplateScript) {
        this.status.showNotice(liveT('studio.live.templateStoryStartedResearchingTopic'));
      } else if (engine === 'ClipTemplateVoiceover') {
        this.status.showNotice(liveT('studio.live.renderedVoicedClipTemplateP0', { p0: updated.attachedVideoSourceLabel ?? 'Ready to review' }));
      } else if (isProceduralWizard(engine)) {
        this.status.showNotice(liveT('studio.live.renderedVideoP0', { p0: updated.attachedVideoSourceLabel ?? 'Ready to review' }));
      } else {
        this.status.showNotice(liveT('studio.live.startedMultiSceneStoryAgent'));
      }
      await this.loadOverview(true);
    });
  }

  async triggerAnimated3DVideo(post: AutomationPost, engineOverride?: WizardEngine): Promise<void> {
    const chosenDuration = this.postDurationSeconds(post.id);
    const engine = engineOverride ?? (post.visualEngine === 'DevotionalImageReel' ? 'DevotionalImageReel' : 'Procedural3D');
    await this.runAction(`anim3d:${post.id}`, () => this.withRenderProgress(async () => {
      const updated = await firstValueFrom(
        this.api.generateAnimatedVideo(post.id, {
          format: post.format === 'CommunityPost' ? 'Vertical' : post.format,
          durationSeconds: chosenDuration > 0 ? chosenDuration : undefined,
          enableCharacterDialogue: engine === 'DevotionalImageReel' ? false : (post.enableCharacterDialogue ?? true),
          subtitlePreset: (post.subtitlePreset as SubtitleMotionPreset | undefined) || 'event-glow',
          speakerAName: post.speakerAName ?? null,
          speakerBName: post.speakerBName ?? null,
          narrativeMode: post.narrativeMode ?? 'Auto',
          attachedAssetIds: post.attachedAssetIds ?? [],
          visualEngine: engine,
          voiceProfileId: post.stage?.voiceProfileId ?? post.voiceProfileId ?? null,
          renderEngine: (post.preferredRenderEngine as ProceduralRenderEngine | undefined) || 'Auto',
          speechProviderId: post.speechProviderId ?? null,
        })
      );
      this.status.showNotice(liveT('studio.live.generatedMp4P0', { p0: updated.attachedVideoSourceLabel ?? 'Ready to review' }));
      await this.loadOverview(true);
    }));
  }

  async changePostNarrativeMode(post: AutomationPost, mode: AutomationNarrativeMode): Promise<void> {
    if ((post.narrativeMode ?? 'Auto') === mode) return;
    post.narrativeMode = mode;
    if (mode === 'FullStory') {
      post.targetSeconds = 165;
      this.setPostDurationSeconds(post.id, 180);
    } else if (mode === 'ShortReel') {
      post.targetSeconds = 55;
      this.setPostDurationSeconds(post.id, 55);
    } else {
      post.targetSeconds = null;
      this.setPostDurationSeconds(post.id, 0);
    }
    await this.savePostAnimationPrefs(post);
  }

  readonly isSingleStoragePicker = isSingleStoragePicker;

  async openStoragePicker(
    target:
      | { kind: 'post'; post: AutomationPost }
      | { kind: 'rule'; rule: AutomationRule }
      | { kind: 'thumbnail'; post: AutomationPost }
      | { kind: 'settings-thumb' | 'settings-bg' | 'template-thumb'; post?: AutomationPost }
  ): Promise<void> {
    const current =
      target.kind === 'post'
        ? (target.post.attachedAssetIds ?? [])
        : target.kind === 'rule'
          ? (target.rule.attachedAssetIds ?? [])
          : target.kind === 'template-thumb' && this.templateBgAssetId()
            ? [this.templateBgAssetId()]
            : target.kind === 'settings-bg' && this.settingsForm()?.panchangDefaultBackgroundAssetId
              ? [this.settingsForm()!.panchangDefaultBackgroundAssetId!]
              : target.kind === 'settings-thumb' && this.settingsForm()?.panchangDefaultThumbnailAssetId
                ? [this.settingsForm()!.panchangDefaultThumbnailAssetId!]
                : [];
    this.storageSelectedIds.set([...current]);
    this.storagePickerTarget.set(target);
    if (this.storageCatalog()) return;
    this.loadingStorageCatalog.set(true);
    try {
      const cat = await firstValueFrom(this.api.getStorageMediaCatalog());
      this.storageCatalog.set(cat);
    } catch (err: unknown) {
      this.errorMessage.set(readErr(err, liveT('studio.live.couldNotLoadStudioStorage')));
    } finally {
      this.loadingStorageCatalog.set(false);
    }
  }

  isStorageAssetSelected(assetId: string): boolean {
    return this.storageSelectedIds().includes(assetId);
  }

  toggleStorageAsset(assetId: string): void {
    if (isSingleStoragePicker(this.storagePickerTarget())) {
      this.storageSelectedIds.set([assetId]);
      return;
    }
    const cur = this.storageSelectedIds();
    if (cur.includes(assetId)) {
      this.storageSelectedIds.set(cur.filter((id) => id !== assetId));
    } else {
      this.storageSelectedIds.set([...cur, assetId]);
    }
  }

  async applyStoragePicker(): Promise<void> {
    const target = this.storagePickerTarget();
    if (!target) return;
    const picked = [...this.storageSelectedIds()];
    this.storagePickerTarget.set(null);

    if (target.kind === 'settings-bg') {
      const assetId = picked[0] ?? null;
      this.settingsForm.update((f) => (f ? { ...f, panchangDefaultBackgroundAssetId: assetId } : f));
      this.status.showNotice(liveT('studio.live.defaultPanchangRashifalBackgroundSelected'));
      return;
    }

    if (target.kind === 'settings-thumb') {
      const assetId = picked[0] ?? null;
      this.settingsForm.update((f) => (f ? { ...f, panchangDefaultThumbnailAssetId: assetId } : f));
      this.status.showNotice(liveT('studio.live.defaultPanchangRashifalFixedThumbnail'));
      return;
    }

    if (target.kind === 'template-thumb') {
      this.templateBgAssetId.set(picked[0] ?? '');
      this.status.showNotice(liveT('studio.live.backgroundImageSelectedFixed2d'));
      return;
    }

    if (target.kind === 'thumbnail') {
      const assetId = picked[0];
      if (!assetId) return;
      this.thumbnailBusyId.set(target.post.id);
      try {
        const updated = await firstValueFrom(this.api.setPostThumbnail(target.post.id, { storageAssetId: assetId }));
        this.syncUpdatedPostState(updated);
        this.status.showNotice(liveT('studio.live.thumbnailSetStudioStorageP0', { p0: updated.title }));
        await this.loadOverview(true);
      } catch (err: unknown) {
        this.status.showError(readErr(err, liveT('studio.live.couldNotApplyStorageImage')));
      } finally {
        this.thumbnailBusyId.set(null);
      }
      return;
    }

    if (target.kind === 'rule') {
      target.rule.attachedAssetIds = picked;
      if (picked.length > 0 && (!target.rule.visualEngine || target.rule.visualEngine === 'Auto')) {
        target.rule.visualEngine = 'StorageImagesStory';
      }
      return;
    }

    if (target.kind !== 'post') return;

    target.post.attachedAssetIds = picked;
    if (picked.length > 0 && (!target.post.visualEngine || target.post.visualEngine === 'Auto')) {
      target.post.visualEngine = 'StorageImagesStory';
    }
    await this.savePostAnimationPrefs(target.post);
  }

  async changePostFormat(post: AutomationPost, format: AutomationVideoFormat): Promise<void> {
    if (post.format === format) return;
    await this.runAction(`fmt:${post.id}`, async () => {
      await firstValueFrom(this.api.updatePost(post.id, { ...post, format }));
      this.status.showNotice(liveT('studio.live.switchedP0FormatP1', { p0: post.title, p1: format }));
      await this.loadOverview(true);
    });
  }

  async savePostAnimationPrefs(post: AutomationPost): Promise<void> {
    await this.runAction(`prefs:${post.id}`, async () => {
      await firstValueFrom(this.api.updatePost(post.id, { ...post }));
      await this.loadOverview(true);
    });
  }

  async generateCommunityCard(post: AutomationPost): Promise<void> {
    await this.runAction(`card:${post.id}`, async () => {
      await firstValueFrom(this.api.generateCommunityCard(post.id));
      this.status.showNotice(liveT('studio.live.generated10801080EventThemed'));
      await this.loadOverview(true);
    });
  }

  async markCommunityPosted(post: AutomationPost): Promise<void> {
    await this.runAction(`mark-community:${post.id}`, async () => {
      await firstValueFrom(this.api.markCommunityPosted(post.id));
      this.status.showNotice(liveT('studio.live.markedCommunityPostPublished'));
      await this.loadOverview(true);
    });
  }

  async syncToPanchangHub(post: AutomationPost): Promise<void> {
    await this.runAction(`sync:${post.id}`, async () => {
      try {
        await firstValueFrom(this.api.syncToPanchang(post.id));
        this.status.showNotice(liveT('studio.live.publishedP0PanchangVideosHub', { p0: post.title }));
      } finally {
        await this.loadOverview(true);
      }
    });
  }

  removeFromPanchangHub(post: AutomationPost): void {
    this.pendingConfirm.set({
      kind: 'remove-panchang',
      post,
      title: liveT('studio.live.unlistPanchangVideosHub'),
      message: liveT('studio.live.takeP0OffPanchangVideos', { p0: post.title }),
      confirmLabel: liveT('studio.live.unlistPanchang2'),
      tone: 'warn',
    });
  }

  private async executeRemoveFromPanchangHub(post: AutomationPost): Promise<void> {
    await this.runAction(`unsync:${post.id}`, async () => {
      try {
        await firstValueFrom(this.api.removeFromPanchang(post.id));
        this.status.showNotice(liveT('studio.live.removedP0PanchangVideosHub', { p0: post.title }));
      } finally {
        await this.loadOverview(true);
      }
    });
  }

  openVideoPreview(post: AutomationPost): void {
    this.previewingPost.set(post);
    this.swapTemplateSelection.set(post.selectedClipTemplateIds?.[0] || 'auto');
    this.swapReuseAudio.set(true);
    if (this.videoTemplates().length === 0 && !this.loadingVideoTemplates()) {
      void this.loadVideoTemplatesSilent();
    }
  }

  previewVideoUrl(jobId: string): string {
    return this.studioApi.previewUrl(jobId);
  }

  downloadVideoUrl(jobId: string): string {
    return this.studioApi.downloadUrl(jobId);
  }

  async publishNow(post: AutomationPost): Promise<void> {
    await this.runAction('publish', async () => {
      await firstValueFrom(this.api.publishPost(post.id, { publishNow: true }));
      this.status.showNotice(liveT('studio.live.uploadingP0Youtube', { p0: post.title }));
      await this.loadOverview(true);
    });
  }

  async uploadPrivateAtPeak(post: AutomationPost): Promise<void> {
    await this.runAction(`peak:${post.id}`, async () => {
      const filled = await firstValueFrom(this.api.autoFillDetails(post.id));
      let targetUtc = filled.scheduledAtUtc ?? null;
      if (!targetUtc || new Date(targetUtc).getTime() <= Date.now() + 20 * 60_000) {
        const adv = await firstValueFrom(
          this.api.getPublishAdvice(filled.sourceType, filled.format, filled.targetChannelId, null, filled.dateKey)
        );
        targetUtc = adv.recommendedAtUtc || adv.slots[0]?.atUtc || targetUtc;
      }
      await firstValueFrom(
        this.api.publishPost(post.id, {
          publishNow: false,
          scheduledAtUtc: targetUtc,
          scheduleOnYouTube: true,
        })
      );
      this.status.showNotice(liveT('studio.live.uploadedP0PrivateScheduledYoutube', { p0: filled.title }));
      await this.loadOverview(true);
    });
  }

  async scheduleForRuleTime(post: AutomationPost): Promise<void> {
    await this.runAction('schedule', async () => {
      await firstValueFrom(
        this.api.publishPost(post.id, { publishNow: false, scheduledAtUtc: post.scheduledAtUtc ?? null })
      );
      this.status.showNotice(liveT('studio.live.approvedScheduledAutomationQueue'));
      await this.loadOverview(true);
    });
  }

  openYouTubeRemoval(post: AutomationPost): void {
    this.removalPost.set(post);
    this.removalForm.set({ deleteOnYouTube: true, targetChannelId: null, republishNow: false });
  }

  closeYouTubeRemoval(): void {
    this.removalPost.set(null);
    this.removalForm.set(null);
  }

  patchRemoval(patch: Partial<AutomationYouTubeRemoval>): void {
    const current = this.removalForm();
    if (current) this.removalForm.set({ ...current, ...patch });
  }

  readonly removalActionLabel = removalActionLabel;

  async confirmYouTubeRemoval(): Promise<void> {
    const post = this.removalPost();
    const form = this.removalForm();
    if (!post || !form) return;
    if (form.deleteOnYouTube) {
      this.pendingConfirm.set({
        kind: 'delete-yt',
        post,
        form: { ...form },
        title: liveT('studio.live.permanentlyDeleteVideoYoutube'),
        message: liveT('studio.live.permanentlyDeleteP0YoutubeViews', { p0: post.publishedVideoUrl ?? 'this video' }),
        confirmLabel: liveT('studio.live.deleteYoutube'),
        tone: 'danger',
      });
      return;
    }

    await this.executeYouTubeRemoval(post, form);
  }

  private async executeYouTubeRemoval(post: AutomationPost, form: AutomationYouTubeRemoval): Promise<void> {
    await this.runAction('yt-removal', async () => {
      const updated = await firstValueFrom(this.api.removeFromYouTube(post.id, form));
      this.closeYouTubeRemoval();
      const target = updated.targetChannelTitle ?? liveT('studio.live.channel6');
      this.status.showNotice(
        updated.status === 'Publishing'
          ? liveT('studio.live.removedYoutubeUploadingAgainP0', { p0: target })
          : liveT('studio.live.removedYoutubeCardReadyPublish', { p0: form.targetChannelId ? ` to ${target}` : '' })
      );
      await this.loadOverview(true);
    });
  }

  async removePost(post: AutomationPost): Promise<void> {
    if (post.status === 'Published') {
      const refUrl = post.publishedVideoUrl ? ` (${post.publishedVideoUrl})` : '';
      this.pendingConfirm.set({
        kind: 'remove-published-post',
        post,
        title: liveT('studio.live.removeAutoPostCard'),
        message: liveT('studio.live.removeAutoPostCardP0', { p0: refUrl }),
        confirmLabel: liveT('studio.live.removeCard'),
        tone: 'warn',
      });
      return;
    }

    await this.executeRemovePost(post);
  }

  private async executeRemovePost(post: AutomationPost): Promise<void> {
    await this.runAction('delete-post', async () => {
      await firstValueFrom(this.api.deletePost(post.id));
      this.status.showNotice(liveT('studio.live.preparedPostRemoved'));
      await this.loadOverview(true);
    });
  }

  async acceptPendingConfirm(): Promise<void> {
    const dlg = this.pendingConfirm();
    this.pendingConfirm.set(null);
    if (!dlg) return;
    if (dlg.kind === 'remove-panchang') {
      await this.executeRemoveFromPanchangHub(dlg.post);
    } else if (dlg.kind === 'delete-yt') {
      await this.executeYouTubeRemoval(dlg.post, dlg.form);
    } else {
      await this.executeRemovePost(dlg.post);
    }
  }

  openNewRuleModal(): void {
    this.ruleModalTab.set('basics');
    const ov = this.overview();
    const firstChannel = ov?.connectedChannels[0];
    this.editingRuleIsNew.set(true);
    this.editingRule.set({
      id: '',
      name: 'New Daily Pipeline',
      description: '',
      enabled: true,
      sourceType: 'HinduPanchang',
      mode: 'PreviewOnly',
      videoStrategy: 'PreferUnusedDriveClipThenAiRender',
      videoFormat: 'Vertical',
      targetChannelId: firstChannel?.channelId ?? null,
      targetChannelHandle: firstChannel?.channelHandle ?? null,
      targetChannelTitle: firstChannel?.channelTitle ?? null,
      topicId: null,
      language: 'hi',
      targetSeconds: 55,
      location: ov?.settings.defaultLocation ?? 'New Delhi, India',
      preferredPublishTime: '07:00',
      timeZoneId: ov?.settings.defaultTimeZone ?? 'Asia/Kolkata',
      publishDaysBefore: 0,
      daysOfWeek: [],
      festivalLeadDays: 1,
      funnelWebsiteKeys: ov?.websites.slice(0, 2).map((w) => w.key) ?? [],
      socialFunnelSlug: null,
      privacy: 'public',
      categoryId: '22',
      madeForKids: false,
      includePinnedComment: true,
      subtitlePreset: 'event-glow',
      enableCharacterDialogue: true,
      speakerAName: null,
      speakerBName: null,
      visualEngine: 'Auto',
      narrativeMode: 'Auto',
      attachedAssetIds: [],
      comedyStyle: 'Auto',
      autoInsertMemes: true,
      sortOrder: (ov?.rules.length ?? 0) + 1,
    });
  }

  openEditRuleModal(rule: AutomationRule): void {
    this.ruleModalTab.set('basics');
    this.editingRuleIsNew.set(false);
    this.editingRule.set({
      ...rule,
      daysOfWeek: [...rule.daysOfWeek],
      funnelWebsiteKeys: [...rule.funnelWebsiteKeys],
      visualEngine: rule.visualEngine ?? 'Auto',
      narrativeMode: rule.narrativeMode ?? 'Auto',
      comedyStyle: rule.comedyStyle ?? 'Auto',
      autoInsertMemes: rule.autoInsertMemes ?? true,
      attachedAssetIds: [...(rule.attachedAssetIds ?? [])],
    });
  }

  comedyToneLabel(style?: ComedyToneStyle | null): string {
    return this.tx.text(this.comedyToneOptions.find((x) => x.value === (style ?? 'Auto'))?.label) || liveT('studio.live.youtubeAuto');
  }

  readonly dailyBatchBusy = signal(false);
  readonly dailyBatchSlots = signal<Array<{
    id: string;
    label: string;
    channelId: string;
    sourceType: AutomationSourceType;
    comedyStyle: ComedyToneStyle;
    countPerDay: number;
    delivery: 'both' | 'drive' | 'youtube';
    soundPreset: 'built-in-safe' | 'youtube-audio-lib' | 'devotional-temple' | 'comedy-bandook';
    driveFolder: string;
  }>>([
    {
      id: 'katha',
      label: 'Slot 1 · Daily Vedic Katha (2 Videos/Day)',
      channelId: '',
      sourceType: 'DailyKatha',
      comedyStyle: 'Auto',
      countPerDay: 2,
      delivery: 'both',
      soundPreset: 'devotional-temple',
      driveFolder: 'Daily Vedic Katha',
    },
    {
      id: 'honey-badger',
      label: 'Slot 2 · Honey Badger International (Emotions + Reactions)',
      channelId: '',
      sourceType: 'FunnyComedy',
      comedyStyle: 'HoneyBadgerInternational',
      countPerDay: 1,
      delivery: 'both',
      soundPreset: 'comedy-bandook',
      driveFolder: 'Honey Badger International',
    },
    {
      id: 'desi-comedy',
      label: 'Slot 3 · Desi Comedy / Sitcom',
      channelId: '',
      sourceType: 'FunnyComedy',
      comedyStyle: 'DesiKhadiSitcom',
      countPerDay: 1,
      delivery: 'both',
      soundPreset: 'built-in-safe',
      driveFolder: 'Desi Comedy Shorts',
    },
  ]);

  readonly totalDailyBatchVideos = computed(() =>
    this.dailyBatchSlots().reduce((sum, s) => sum + Math.max(0, Number(s.countPerDay) || 0), 0),
  );

  initDailyBatchChannels(): void {
    const channels = this.overview()?.connectedChannels ?? [];
    if (channels.length === 0) return;
    const devCh = channels.find((c) => /bhakti|omkar|shiv|katha/i.test(`${c.channelTitle} ${c.channelHandle ?? ''}`));
    const intlCh = channels.find((c) => /world|keshavsinghworld|intl|english/i.test(`${c.channelTitle} ${c.channelHandle ?? ''}`));
    const ffCh = channels.find((c) => /anim|ff|comedy/i.test(`${c.channelTitle} ${c.channelHandle ?? ''}`));
    this.dailyBatchSlots.update((slots) =>
      slots.map((s) => {
        if (s.channelId) return s;
        if (s.id === 'katha' && devCh) return { ...s, channelId: devCh.channelId };
        if (s.id === 'honey-badger' && (intlCh || channels[0])) return { ...s, channelId: (intlCh || channels[0]).channelId };
        if (s.id === 'desi-comedy' && (ffCh || channels[0])) return { ...s, channelId: (ffCh || channels[0]).channelId };
        return s;
      }),
    );
  }

  addDailyBatchSlot(): void {
    const id = `slot_${Date.now()}`;
    this.dailyBatchSlots.update((list) => [
      ...list,
      {
        id,
        label: `Slot ${list.length + 1} · Custom Channel`,
        channelId: this.overview()?.connectedChannels[0]?.channelId ?? '',
        sourceType: 'FunnyComedy',
        comedyStyle: 'HoneyBadgerInternational',
        countPerDay: 1,
        delivery: 'both',
        soundPreset: 'built-in-safe',
        driveFolder: 'AnimStudio Daily',
      },
    ]);
  }

  removeDailyBatchSlot(id: string): void {
    this.dailyBatchSlots.update((list) => list.filter((s) => s.id !== id));
  }

  dailyBatchPromptPreview(): string {
    const channels = this.overview()?.connectedChannels ?? [];
    const lines = this.dailyBatchSlots().map((s, idx) => {
      const ch = channels.find((c) => c.channelId === s.channelId);
      const chName = ch ? `${ch.channelTitle}${ch.channelHandle ? ' (' + ch.channelHandle + ')' : ''}` : 'Auto-routed channel';
      const styleNote = s.sourceType === 'FunnyComedy'
        ? `Style=${s.comedyStyle} (include emotional beats, [REACTION: shocked_face/deadpan_stare], and SFX like [SFX: bandook_shot] / [SFX: bruh_boom])`
        : 'Style=Reverent storytelling + [SFX: temple_bell] / [SFX: damaru_roll]';
      return `${idx + 1}. Generate ${s.countPerDay} video(s) for ${chName} | Source=${s.sourceType} | ${styleNote} | Drive="${s.driveFolder}" | Sound=${s.soundPreset} (strictly copyright-safe, no commercial songs).`;
    });
    return [
      'Use a fast, low-cost model (Gemini Flash / Google Flow). Generate concise, high-retention scripts for today:',
      ...lines,
      '',
      'For EACH video output:',
      '- Title (SEO), 5 Tags, Thumbnail/Picture Prompt (for Google Flow 16:9 & 9:16)',
      '- Short Script with [CAST], [SCENE], emotional tags (smug)/(shocked)/(deadpan), [REACTION: ...], and [SFX: ...] cues.',
    ].join('\n');
  }

  copyDailyBatchPrompt(): void {
    const text = this.dailyBatchPromptPreview();
    void navigator.clipboard?.writeText(text);
    this.copiedKey.set('daily-batch-prompt');
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => this.copiedKey.set(null), 2500);
  }

  async applyDailyBatchPipelines(): Promise<void> {
    if (this.dailyBatchBusy()) return;
    this.dailyBatchBusy.set(true);
    try {
      for (const slot of this.dailyBatchSlots()) {
        const rule: Partial<AutomationRule> = {
          name: `${slot.label} (${slot.countPerDay}/day)`,
          enabled: true,
          sourceType: slot.sourceType,
          comedyStyle: slot.sourceType === 'FunnyComedy' ? slot.comedyStyle : 'Auto',
          targetChannelId: slot.channelId || undefined,
          mode: slot.delivery === 'drive' ? 'AutoVideoAndPreview' : 'FullAutopilot',
          videoFormat: slot.sourceType === 'DailyKatha' ? 'Wide' : 'Vertical',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        };
        await firstValueFrom(this.api.createRule(rule));
      }
      this.status.notify([liveT('studio.live.syncedP0DailyChannelPipeline', { p0: this.dailyBatchSlots().length, p1: this.totalDailyBatchVideos() })]);
      await this.loadOverview();
    } catch {
      this.status.notify([liveT('studio.live.couldNotSyncAllDaily')]);
    } finally {
      this.dailyBatchBusy.set(false);
    }
  }

  onRuleSourceTypeChange(rule: AutomationRule, nextType: AutomationSourceType): void {
    rule.sourceType = nextType;
    if (nextType === 'FunnyComedy' && this.editingRuleIsNew()) {
      this.applyFunnyRuleAutoConfig(rule);
    } else if (nextType === 'DevotionalPrarthana' && this.editingRuleIsNew()) {
      rule.visualEngine = 'DevotionalImageReel';
      rule.enableCharacterDialogue = false;
      rule.deityFocus = rule.deityFocus || 'auto';
      rule.targetSeconds = 38;
      rule.narrativeMode = 'ShortReel';
      const pv = this.preferredCustomVoice();
      if (pv && !rule.voiceProfileId) {
        rule.voiceProfileId = pv.id;
        rule.voiceProfileName = pv.name;
      }
    }
  }

  openNewDevotionalReelRule(focus: 'shiv' | 'krishna' | 'ram' | 'auto'): void {
    this.ruleModalTab.set('basics');
    const ov = this.overview();
    const channels = ov?.connectedChannels ?? [];
    const devHints = ['bhakti', 'shiv', 'hindu', 'panchang', 'devotional', 'sanatan', 'katha', 'krishna', 'ram'];
    const devChannel = channels.find((c) => {
      const label = `${c.channelHandle ?? ''} ${c.channelTitle ?? ''}`.toLowerCase();
      return devHints.some((h) => label.includes(h));
    }) ?? channels[0];
    const pv = this.preferredCustomVoice();
    const titles: Record<string, string> = {
      shiv: 'Daily Shiv Prarthana Reel (Custom Voice)',
      krishna: 'Daily Krishna Bhakti Reel (Custom Voice)',
      ram: 'Daily Ram Prarthana Reel (Custom Voice)',
      auto: 'Daily Rotating Devotional Reels (Shiv, Krishna, Ram)',
    };
    this.editingRuleIsNew.set(true);
    this.editingRule.set({
      id: '',
      name: titles[focus],
      description: 'Daily rounded-vignette devotional image reel with smooth non-shaking motion, top captions, custom voice, and quiet BGM.',
      enabled: true,
      sourceType: 'DevotionalPrarthana',
      deityFocus: focus,
      mode: 'AutoVideoAndPreview',
      videoStrategy: 'AutoGenerateAnimated3DVideo',
      videoFormat: 'Vertical',
      targetChannelId: devChannel?.channelId ?? null,
      targetChannelHandle: devChannel?.channelHandle ?? null,
      targetChannelTitle: devChannel?.channelTitle ?? null,
      topicId: null,
      language: 'hi',
      targetSeconds: 38,
      location: ov?.settings.defaultLocation ?? 'India (IST)',
      preferredPublishTime: '06:30',
      timeZoneId: ov?.settings.defaultTimeZone ?? 'Asia/Kolkata',
      daysOfWeek: [],
      festivalLeadDays: 1,
      funnelWebsiteKeys: ov?.websites.filter((w) => w.key === 'panchang' || w.key === 'studio').map((w) => w.key) ?? [],
      socialFunnelSlug: null,
      privacy: 'public',
      categoryId: '22',
      madeForKids: false,
      includePinnedComment: true,
      subtitlePreset: 'event-glow',
      enableCharacterDialogue: false,
      speakerAName: null,
      speakerBName: null,
      visualEngine: 'DevotionalImageReel',
      narrativeMode: 'ShortReel',
      attachedAssetIds: [],
      comedyStyle: 'Auto',
      autoInsertMemes: false,
      voiceProfileId: pv?.id ?? null,
      voiceProfileName: pv?.name ?? null,
      sortOrder: (ov?.rules.length ?? 0) + 1,
    });
  }

  applyFunnyRuleAutoConfig(rule: AutomationRule): void {
    const comedyHints = ['keshav-anim-ff', 'ploptoonz', 'gigglebot', 'kaleshadda', 'gappatoonz', 'funny', 'comedy', 'meme', 'roast', 'hasya', 'tapri'];
    const intlHints = ['keshav-anim-ff', 'ploptoonz', 'gigglebot', 'zanyloop', 'global', 'tank'];
    const devHints = ['panchang', 'bhakti', 'devotional', 'shiv', 'krishna', 'ram', 'aarti', 'katha', 'rashifal'];
    const isDevotional = (s?: string | null) => {
      const lower = (s ?? '').toLowerCase();
      return !!lower && devHints.some((h) => lower.includes(h));
    };
    const isComedyHint = (s?: string | null) => {
      const lower = (s ?? '').toLowerCase();
      return !!lower && !isDevotional(lower) && comedyHints.some((h) => lower.includes(h));
    };
    const channels = this.overview()?.connectedChannels ?? [];
    const comedyChannel =
      channels.find((c) => isComedyHint(c.channelHandle) || isComedyHint(c.channelTitle))
      ?? channels.find((c) => !isDevotional(c.channelHandle) && !isDevotional(c.channelTitle));
    if (comedyChannel) {
      rule.targetChannelId = comedyChannel.channelId;
      rule.targetChannelHandle = comedyChannel.channelHandle ?? null;
      rule.targetChannelTitle = comedyChannel.channelTitle;
    }
    const handleLower = `${rule.targetChannelHandle ?? ''} ${rule.targetChannelTitle ?? ''}`.toLowerCase();
    const isIntl = intlHints.some((h) => handleLower.includes(h));
    if (!rule.name.trim() || rule.name === 'New Daily Pipeline') {
      rule.name = isIntl ? 'Global 3D Slapstick Shorts' : 'Funny 3D Desi Comedy Shorts';
    }
    rule.language = isIntl ? 'en' : 'hi';
    rule.categoryId = '23';
    rule.narrativeMode = 'ShortReel';
    rule.targetSeconds = 25;
    rule.enableCharacterDialogue = true;
    rule.speakerAName = rule.speakerAName?.trim() || (isIntl ? 'Woody Buddy' : 'पप्पू भैया');
    rule.speakerBName = rule.speakerBName?.trim() || (isIntl ? 'Cuppy Mascot' : 'बबलू यार');
    rule.subtitlePreset = 'karaoke-pulse';
    rule.comedyStyle = rule.comedyStyle && rule.comedyStyle !== 'Auto'
      ? rule.comedyStyle
      : (isIntl ? 'GlobalSlapstick' : 'DesiKhadiSitcom');
    rule.autoInsertMemes = true;
    this.status.showNotice(
      isIntl
        ? liveT('studio.live.appliedInternationalZeroDialogue3d')
        : liveT('studio.live.appliedDesiKhadiSitcomAuto'),
    );
  }

  onRuleNarrativeChange(rule: AutomationRule, mode: AutomationNarrativeMode): void {
    rule.narrativeMode = mode;
    if (mode === 'FullStory' && (!rule.targetSeconds || rule.targetSeconds < 95)) {
      rule.targetSeconds = 165;
    } else if (mode === 'ShortReel' && (!rule.targetSeconds || rule.targetSeconds > 60)) {
      rule.targetSeconds = 55;
    }
  }

  toggleRuleDay(rule: AutomationRule, dayIdx: number): void {
    const i = rule.daysOfWeek.indexOf(dayIdx);
    if (i >= 0) rule.daysOfWeek.splice(i, 1);
    else rule.daysOfWeek.push(dayIdx);
  }

  toggleRuleWebsite(rule: AutomationRule, siteKey: string): void {
    const i = rule.funnelWebsiteKeys.indexOf(siteKey);
    if (i >= 0) rule.funnelWebsiteKeys.splice(i, 1);
    else rule.funnelWebsiteKeys.push(siteKey);
  }

  async saveRule(): Promise<void> {
    const draft = this.editingRule();
    if (!draft) return;
    draft.targetSeconds = Math.min(maxSecondsFor(draft.videoFormat), Math.max(25, Number(draft.targetSeconds || 55)));
    await this.runAction('save-rule', async () => {
      if (this.editingRuleIsNew()) {
        await firstValueFrom(this.api.createRule(draft));
        this.status.showNotice(liveT('studio.live.createdPipelineP0', { p0: draft.name }));
      } else {
        await firstValueFrom(this.api.updateRule(draft.id, draft));
        this.status.showNotice(liveT('studio.live.updatedPipelineP0', { p0: draft.name }));
      }
      this.editingRule.set(null);
      await this.loadOverview(true);
    });
  }

  async toggleRuleEnabled(rule: AutomationRule): Promise<void> {
    await this.runAction('toggle-rule', async () => {
      await firstValueFrom(this.api.updateRule(rule.id, { ...rule, enabled: !rule.enabled }));
      await this.loadOverview(true);
    });
  }

  async deleteRule(rule: AutomationRule): Promise<void> {
    await this.runAction('delete-rule', async () => {
      await firstValueFrom(this.api.deleteRule(rule.id));
      this.status.showNotice(liveT('studio.live.deletedPipelineP0', { p0: rule.name }));
      await this.loadOverview(true);
    });
  }

  private hydrateSettingsForm(raw: AutomationWorkspaceConfig): void {
    const normalized: AutomationWorkspaceConfig = {
      ...raw,
      panchangPublishDaysBefore: raw.panchangPublishDaysBefore ?? 1,
      panchangPreferredPublishTime: raw.panchangPreferredPublishTime || '19:30',
      panchangPredefinedTags: [...(raw.panchangPredefinedTags ?? [])],
      panchangThumbnailTemplateStyle: raw.panchangThumbnailTemplateStyle || 'Auto',
      panchangDefaultClipTemplateId: raw.panchangDefaultClipTemplateId ?? null,
    };
    this.settingsForm.set(normalized);
    this.settingsPanchangTagsCsv.set((normalized.panchangPredefinedTags ?? []).join(', '));
  }

  settingsPanchangTagsList(): string[] {
    return this.settingsPanchangTagsCsv()
      .split(',')
      .map((t) => t.trim().replace(/^#+/, ''))
      .filter((t) => t.length >= 2);
  }

  settingsPanchangTagsLength(): number {
    return youtubeTagsLength(this.settingsPanchangTagsList());
  }

  loadResearchedPanchangTags(): void {
    const existing = this.settingsPanchangTagsList();
    const seen = new Set(existing.map((t) => t.toLowerCase()));
    const merged = [...existing];
    for (const tag of this.defaultResearchedPanchangTags) {
      if (!seen.has(tag.toLowerCase())) {
        const candidate = [...merged, tag];
        if (youtubeTagsLength(candidate) <= 480) {
          merged.push(tag);
          seen.add(tag.toLowerCase());
        }
      }
    }
    this.settingsPanchangTagsCsv.set(merged.join(', '));
    this.status.showNotice(liveT('studio.live.loadedP0HighIntentPanchang', { p0: merged.length }));
  }

  panchangSchedulePreview(daysBefore?: number | null, hhMm?: string | null): string {
    const lead = Math.max(0, Math.min(3, Number(daysBefore ?? 1)));
    const rawTime = (hhMm || '19:30').trim();
    const [hStr, mStr] = rawTime.split(':');
    const h = Number(hStr);
    const m = Number(mStr || 0);
    const timeLabel = Number.isFinite(h) && Number.isFinite(m)
      ? `${((h % 12) || 12)}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
      : rawTime;
    const base = new Date(`${this.selectedDate()}T00:00:00`);
    const panchangDate = new Date(base.getTime() + 86_400_000);
    const uploadDate = new Date(panchangDate.getTime() - lead * 86_400_000);
    const fmt = (d: Date) => d.toLocaleDateString(liveIntl(), { day: 'numeric', month: 'short' });
    return liveT('studio.live.exampleP0PanchangScheduledP1', { p0: fmt(panchangDate), p1: fmt(uploadDate), p2: timeLabel });
  }

  enabledPanchangClipTemplates(): AutomationVideoTemplate[] {
    const all = this.videoTemplates().filter((t) => t.enabled);
    return [...all].sort((a, b) => {
      const aMatch = a.sourceTypes.includes('HinduPanchang') ? 0 : 1;
      const bMatch = b.sourceTypes.includes('HinduPanchang') ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    });
  }

  matchingClipTemplatesFor(post: AutomationPost): AutomationVideoTemplate[] {
    const enabled = this.videoTemplates().filter((t) => t.enabled);
    const sameFormat = enabled.filter((t) => t.format === post.format);
    const pool = sameFormat.length > 0 ? sameFormat : enabled;
    return [...pool].sort((a, b) => {
      const aExact = a.sourceTypes.includes(post.sourceType) ? 0 : 1;
      const bExact = b.sourceTypes.includes(post.sourceType) ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return a.useCount - b.useCount || a.name.localeCompare(b.name);
    });
  }

  effectiveClipTemplateLabel(post: AutomationPost): string {
    if (post.selectedClipTemplateName && post.selectedClipTemplateName.trim()) {
      return post.selectedClipTemplateName.trim();
    }
    const templates = this.videoTemplates();
    if (post.selectedClipTemplateIds && post.selectedClipTemplateIds.length > 0) {
      const names = post.selectedClipTemplateIds
        .map((id) => templates.find((t) => t.id === id)?.name?.split('(')[0]?.trim())
        .filter((n): n is string => !!n);
      if (names.length > 0) return names.join(' + ');
    }
    const cfg = this.overview()?.settings;
    if ((post.sourceType === 'HinduPanchang' || post.sourceType === 'DailyRashifal') && cfg?.panchangDefaultClipTemplateId) {
      const pinned = templates.find((t) => t.id === cfg.panchangDefaultClipTemplateId);
      if (pinned) return liveT('studio.live.pinnedP0', { p0: pinned.name.split('(')[0].trim() });
    }
    const nextAuto = this.matchingClipTemplatesFor(post)[0];
    return nextAuto ? liveT('studio.live.autoP0', { p0: nextAuto.name.split('(')[0].trim() }) : liveT('studio.live.autoSmartRotate2');
  }

  async setPostPlannedClipTemplate(post: AutomationPost, templateId: string): Promise<void> {
    this.swapTemplateSelection.set(templateId || 'auto');
    if (post.attachedRenderJobId || post.attachedHandoffId) return;
    const isAuto = !templateId || templateId === 'auto';
    const picked = isAuto ? null : this.videoTemplates().find((t) => t.id === templateId);
    const payload: AutomationPost = {
      ...post,
      selectedClipTemplateIds: picked ? [picked.id] : [],
      selectedClipTemplateName: picked ? picked.name.split('(')[0].trim() : null,
    };
    await this.runAction(`tpl-plan:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.updatePost(post.id, payload));
      this.syncUpdatedPostState(updated, false);
      this.status.showNotice(
        picked
          ? liveT('studio.live.clipTemplateSetP0Ready', { p0: picked.name.split('(')[0].trim() })
          : liveT('studio.live.clipTemplateResetAutoSmart')
      );
    });
  }

  async swapClipTemplateForPost(post: AutomationPost, explicitId?: string): Promise<void> {
    const pickedId = (explicitId ?? this.swapTemplateSelection()) || 'auto';
    const templateIds = pickedId === 'auto' ? null : [pickedId];
    await this.runAction(`swap-tpl:${post.id}`, async () => {
      const updated = await firstValueFrom(
        this.api.swapPostClipTemplate(post.id, {
          templateIds,
          reuseExistingAudio: this.swapReuseAudio(),
        })
      );
      this.syncUpdatedPostState(updated, false);
      this.swapTemplateSelection.set(updated.selectedClipTemplateIds?.[0] || 'auto');
      this.status.showNotice(
        liveT('studio.live.swappedVideoClipTemplateP0', { p0: updated.selectedClipTemplateName || 'New Template' })
      );
      await this.loadOverview(true);
    });
  }

  private async loadVideoTemplatesSilent(): Promise<void> {
    try {
      const list = await firstValueFrom(this.api.listVideoTemplates());
      this.videoTemplates.set(list ?? []);
    } catch {
      /* silent background warmup */
    }
  }

  async saveGlobalSettings(): Promise<void> {
    const form = this.settingsForm();
    if (!form) return;
    const payload: AutomationWorkspaceConfig = {
      ...form,
      panchangPublishDaysBefore: Math.max(0, Math.min(3, Number(form.panchangPublishDaysBefore ?? 1))),
      panchangPreferredPublishTime: (form.panchangPreferredPublishTime || '19:30').trim(),
      panchangPredefinedTags: this.settingsPanchangTagsList(),
      panchangThumbnailTemplateStyle: form.panchangThumbnailTemplateStyle || 'Auto',
      panchangDefaultClipTemplateId: form.panchangDefaultClipTemplateId || null,
    };
    await this.runAction('save-settings', async () => {
      const saved = await firstValueFrom(this.api.saveSettings(payload));
      this.hydrateSettingsForm(saved);
      this.status.showNotice(liveT('studio.live.globalAutopilotPanchangScheduleSeo'));
      await this.loadOverview(true);
    });
  }

  copyText(text: string, label: string): void {
    void navigator.clipboard?.writeText(text);
    this.status.showNotice(label);
  }

  postShowWatermark(item: { showWatermark?: boolean | null; sourceType: AutomationSourceType }): boolean {
    if (item.showWatermark !== null && item.showWatermark !== undefined) {
      return item.showWatermark;
    }
    const cfg = this.overview()?.settings;
    if (item.sourceType === 'HinduPanchang' || item.sourceType === 'DailyRashifal') {
      return cfg?.panchangShowWatermark ?? false;
    }
    return true;
  }

  setPostShowWatermark(item: { showWatermark?: boolean | null }, value: boolean): void {
    item.showWatermark = value;
  }

  isQueueCardExpanded(postId: string): boolean {
    return !!this.expandedQueueCardIds()[postId];
  }

  toggleQueueCardExpanded(postId: string): void {
    this.expandedQueueCardIds.update((cur) => ({ ...cur, [postId]: !cur[postId] }));
  }

  expandAllQueueCards(): void {
    const next = { ...this.expandedQueueCardIds() };
    for (const p of this.pagedPosts()) {
      next[p.id] = true;
    }
    this.expandedQueueCardIds.set(next);
  }

  collapseAllQueueCards(): void {
    this.expandedQueueCardIds.set({});
  }

  setQueueSearchQuery(q: string): void {
    this.queueSearchQuery.set(q);
    this.queuePage.set(0);
  }

  setQueueChannelFilter(channelId: string): void {
    this.queueChannelFilter.set(channelId);
    this.queuePage.set(0);
  }

  setQueueSort(sort: QueueSort): void {
    this.queueSort.set(sort);
    this.queuePage.set(0);
  }

  setStatusFilter(status: QueueStatusFilter): void {
    this.statusFilter.set(status);
    this.queuePage.set(0);
  }

  toggleQueueMarkedOnly(): void {
    this.queueMarkedOnly.update((v) => !v);
    this.queuePage.set(0);
  }

  resetQueueFilters(): void {
    this.statusFilter.set('all');
    this.queueChannelFilter.set('all');
    this.queueSearchQuery.set('');
    this.queueMarkedOnly.set(false);
    this.highlightedSource.set(null);
    this.queuePage.set(0);
  }

  setTemplateFilterSource(src: AutomationSourceType | 'All'): void {
    this.templateFilterSource.set(src);
    this.templatePage.set(1);
  }

  setTemplateFilterFormat(fmt: AutomationVideoFormat | 'All'): void {
    this.templateFilterFormat.set(fmt);
    this.templatePage.set(1);
  }

  setTemplateSearchQuery(q: string): void {
    this.templateSearchQuery.set(q);
    this.templatePage.set(1);
  }

  toggleTemplateMarkedOnly(): void {
    this.templateMarkedOnly.update((v) => !v);
    this.templatePage.set(1);
  }

  resetTemplateFilters(): void {
    this.templateFilterSource.set('All');
    this.templateFilterFormat.set('All');
    this.templateSearchQuery.set('');
    this.templateMarkedOnly.set(false);
    this.templatePage.set(1);
  }

  setRuleSearchQuery(q: string): void {
    this.ruleSearchQuery.set(q);
    this.rulePage.set(1);
  }

  setRuleStatusFilter(status: RuleStatusFilter): void {
    this.ruleStatusFilter.set(status);
    this.rulePage.set(1);
  }

  setRuleChannelFilter(channelId: string): void {
    this.ruleChannelFilter.set(channelId);
    this.rulePage.set(1);
  }

  resetRuleFilters(): void {
    this.ruleSearchQuery.set('');
    this.ruleStatusFilter.set('all');
    this.ruleChannelFilter.set('all');
    this.rulePage.set(1);
  }

  setQueuePageSize(size: number): void {
    this.queuePageSize.set(Math.max(4, size || 8));
    this.queuePage.set(0);
  }

  prevQueuePage(): void {
    this.queuePage.set(Math.max(0, this.clampedQueuePage() - 1));
  }

  nextQueuePage(): void {
    this.queuePage.set(Math.min(Math.max(0, this.totalQueuePages() - 1), this.clampedQueuePage() + 1));
  }

  async loadRashifal(): Promise<void> {
    this.loadingRashifal.set(true);
    try {
      const report = await firstValueFrom(
        this.api.getDailyRashifal(this.selectedDate(), this.overview()?.settings.defaultLocation),
      );
      this.rashifalReport.set(report);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotLoadDailyRashifal')));
    } finally {
      this.loadingRashifal.set(false);
    }
  }

  async generateRashifalShorts(rashiKeys?: string[]): Promise<void> {
    const actionKey = rashiKeys && rashiKeys.length === 1 ? `rashifal:${rashiKeys[0]}` : 'rashifal-all';
    await this.runAction(actionKey, async () => {
      const cfg = this.overview()?.settings;
      const res = await firstValueFrom(
        this.api.generateRashifalShorts({
          dateKey: this.selectedDate(),
          location: cfg?.defaultLocation,
          language: 'hi',
          rashiKeys: rashiKeys ?? null,
          renderVideosNow: this.rashifalRenderVideos(),
          showWatermark: this.rashifalShowWatermark(),
          backgroundAssetId: cfg?.panchangDefaultBackgroundAssetId ?? null,
          autoSchedulePeakSlots: true,
        }),
      );
      this.status.showNotice(
        liveT('studio.live.preparedP0RashifalShortS', { p0: res.posts.length, p1: res.renderedCount }),
      );
      await this.loadOverview(true);
      this.highlightedSource.set('DailyRashifal');
      this.activeTab.set('queue');
      this.queuePage.set(0);
    });
  }

  async loadPublishAdvice(
    sourceType: AutomationSourceType,
    format: AutomationVideoFormat,
    channelId?: string | null,
    dateKey?: string | null,
  ): Promise<void> {
    this.loadingAdvice.set(true);
    try {
      const targetDate = dateKey ?? this.editingPost()?.dateKey ?? this.selectedDate();
      const adv = await firstValueFrom(this.api.getPublishAdvice(sourceType, format, channelId, null, targetDate));
      this.publishAdvice.set(adv);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotComputePeakPublish')));
    } finally {
      this.loadingAdvice.set(false);
    }
  }

  useSuggestedSlot(atUtc: string): void {
    const draft = this.editingPost();
    if (!draft) return;
    draft.scheduledAtUtc = atUtc;
    this.editingScheduledLocal = toLocalDateTimeInput(atUtc);
  }

  async schedulePostOnYouTube(post: AutomationPost, atUtc?: string | null): Promise<void> {
    const targetUtc = atUtc ?? fromLocalDateTimeInput(this.editingScheduledLocal) ?? post.scheduledAtUtc ?? null;
    await this.runAction(`yt-schedule:${post.id}`, async () => {
      await firstValueFrom(
        this.api.publishPost(post.id, {
          publishNow: false,
          scheduledAtUtc: targetUtc,
          scheduleOnYouTube: true,
        }),
      );
      this.status.showNotice(liveT('studio.live.uploadedYoutubePrivateAutoPublic'));
      this.editingPost.set(null);
      await this.loadOverview(true);
    });
  }

  async applyFixedTemplateThumbnail(post: AutomationPost): Promise<void> {
    this.thumbnailBusyId.set(`tpl:${post.id}`);
    try {
      const updated = await firstValueFrom(
        this.api.renderTemplateThumbnail(post.id, {
          dateText: this.templateDateText(),
          titleText: this.templateTitleText(),
          subtitleText: this.templateSubtitleText(),
          backgroundAssetId: this.templateBgAssetId() || null,
          showWatermark: this.templateShowWatermark(),
          saveAsDefaultBackground: this.templateSaveDefaultBg(),
          templateStyle: this.templateThumbnailStyle() || 'Auto',
          saveAsDefaultTemplateStyle: this.templateSaveDefaultStyle(),
        }),
      );
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.renderedInstantFixed2dTemplate', { p0: updated.title }));
      await this.loadOverview(true);
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.fixed2dTemplateThumbnailGeneration')));
    } finally {
      this.thumbnailBusyId.set(null);
    }
  }

  async loadVideoTemplates(): Promise<void> {
    this.loadingVideoTemplates.set(true);
    try {
      const list = await firstValueFrom(this.api.listVideoTemplates());
      this.videoTemplates.set(list ?? []);
      const firstPost = this.overview()?.posts?.[0];
      if (firstPost && this.templateSourceCandidates().length === 0) {
        this.api.getVideoCandidates(firstPost.id).subscribe({
          next: (cands) => this.templateSourceCandidates.set(cands ?? []),
          error: () => { /* optional */ },
        });
      }
    } catch (err: unknown) {
      this.status.showError(readErr(err, liveT('studio.live.couldNotLoadVideoClip')));
    } finally {
      this.loadingVideoTemplates.set(false);
    }
  }

  videoTemplateStreamUrl(templateId: string): string {
    return this.api.videoTemplateStreamUrl(templateId);
  }

  hasTemplateSource(src: AutomationSourceType): boolean {
    return this.templateUploadSources().includes(src);
  }

  toggleTemplateSource(src: AutomationSourceType): void {
    const cur = this.templateUploadSources();
    if (cur.includes(src)) {
      this.templateUploadSources.set(cur.filter((s) => s !== src));
    } else {
      this.templateUploadSources.set([...cur, src]);
    }
  }

  onTemplateClipSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.templateUploadFile.set(file);
    if (file && !this.templateUploadName().trim()) {
      const clean = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      this.templateUploadName.set(clean);
    }
  }

  async uploadNewVideoTemplate(): Promise<void> {
    const file = this.templateUploadFile();
    if (!file) {
      this.status.showError(liveT('studio.live.chooseMp4MovWebmClip'));
      return;
    }
    const name = this.templateUploadName().trim() || file.name.replace(/\.[^.]+$/, '');
    await this.runAction('upload-template', async () => {
      const created = await firstValueFrom(
        this.api.uploadVideoTemplate(file, {
          name,
          sourceTypes: this.templateUploadSources(),
          format: this.templateUploadFormat(),
          preferredVoiceId: this.templateUploadVoice() || null,
          bgmTheme: this.templateUploadBgm() || 'Auto',
          openingSfxFile: this.templateUploadSfx() || null,
          description: this.templateUploadDesc().trim() || null,
        }),
      );
      this.videoTemplates.update((cur) => [created, ...cur]);
      this.templateUploadFile.set(null);
      this.templateUploadName.set('');
      this.templateUploadDesc.set('');
      this.status.showNotice(liveT('studio.live.savedReusableClipTemplateP0', { p0: created.name, p1: created.width, p2: created.height }));
      await this.loadOverview(true);
    });
  }

  async promoteExistingSourceToTemplate(): Promise<void> {
    const picked = this.templateSourcePromoteId().trim();
    if (!picked) {
      this.status.showError(liveT('studio.live.selectExistingStudioRenderDrive'));
      return;
    }
    const [kind, id] = picked.split(':', 2);
    const cand = this.templateSourceCandidates().find((c) => c.id === id && c.kind === kind);
    await this.runAction('promote-template', async () => {
      const created = await firstValueFrom(
        this.api.createVideoTemplateFromSource({
          name: this.templateUploadName().trim() || cand?.title || null,
          renderJobId: kind === 'render' ? id : null,
          handoffId: kind === 'drive' ? id : null,
          sourceTypes: this.templateUploadSources(),
          format: this.templateUploadFormat(),
          preferredVoiceId: this.templateUploadVoice() || null,
          bgmTheme: this.templateUploadBgm() || 'Auto',
          openingSfxFile: this.templateUploadSfx() || null,
        }),
      );
      this.videoTemplates.update((cur) => [created, ...cur]);
      this.templateSourcePromoteId.set('');
      this.status.showNotice(liveT('studio.live.promotedP0ReusableClipTemplates', { p0: created.name }));
      await this.loadOverview(true);
    });
  }

  async seedStarterVideoTemplates(): Promise<void> {
    await this.runAction('seed-templates', async () => {
      const res = await firstValueFrom(this.api.seedStarterVideoTemplates());
      this.videoTemplates.set(res.templates ?? []);
      const extra = res.notes?.length ? ` (${res.notes[0]})` : '';
      this.status.showNotice(
        liveT('studio.live.addedP0StarterFlowTemplate', { p0: res.createdCount, p1: res.skippedExistingCount, p2: extra }),
      );
      await this.loadOverview(true);
    });
  }

  async toggleVideoTemplateEnabled(tpl: AutomationVideoTemplate): Promise<void> {
    await this.runAction(`tpl-toggle:${tpl.id}`, async () => {
      const updated = await firstValueFrom(
        this.api.updateVideoTemplate(tpl.id, {
          name: tpl.name,
          sourceTypes: tpl.sourceTypes,
          format: tpl.format,
          preferredVoiceId: tpl.preferredVoiceId ?? null,
          bgmTheme: tpl.bgmTheme,
          openingSfxFile: tpl.openingSfxFile ?? null,
          description: tpl.description ?? null,
          enabled: !tpl.enabled,
          sortOrder: tpl.sortOrder,
        }),
      );
      this.videoTemplates.update((cur) => cur.map((x) => (x.id === updated.id ? updated : x)));
      this.status.showNotice(`${updated.name}: ${updated.enabled ? liveT('studio.live.enabled') : liveT('studio.live.paused')}.`);
    });
  }

  async removeVideoTemplate(tpl: AutomationVideoTemplate): Promise<void> {
    await this.runAction(`tpl-del:${tpl.id}`, async () => {
      await firstValueFrom(this.api.deleteVideoTemplate(tpl.id));
      this.videoTemplates.update((cur) => cur.filter((x) => x.id !== tpl.id));
      this.status.showNotice(liveT('studio.live.deletedTemplateP0', { p0: tpl.name }));
      await this.loadOverview(true);
    });
  }

  selectQuickDate(offsetDays: number): void {
    const next = AutomationHubComponent.formatLocalDateKey(offsetDays);
    if (this.selectedDate() !== next) {
      this.onDateChange(next);
    }
  }

  async autoGeneratePanchang(mode: 'selected' | 'today-tomorrow', forceRegenerate = true): Promise<void> {
    const actionKey = mode === 'today-tomorrow' ? 'auto-panchang-2d' : 'auto-panchang-1d';
    const body = mode === 'today-tomorrow'
      ? { dateKeys: [this.todayDateKey, this.tomorrowDateKey], includeToday: true, includeTomorrow: true, forceRegenerate }
      : { dateKeys: [this.selectedDate()], includeToday: false, includeTomorrow: false, forceRegenerate };

    await this.runAction(actionKey, async () => {
      const res = await firstValueFrom(this.api.autoGeneratePanchang(body));
      const warnSuffix = res.warnings.length > 0 ? ` (${res.warnings[0]})` : '';
      this.status.showNotice(
        liveT('studio.live.autoGeneratedPanchangP0P1', { p0: res.dateKeys.join(', '), p1: res.videosReadyCount, p2: res.preparedCount, p3: res.thumbnailsReadyCount, p4: warnSuffix })
      );
      if (mode === 'today-tomorrow') {
        this.showAllDates.set(true);
      }
      await this.loadOverview(true);
      this.activeTab.set('queue');
    });
  }

  async autoGeneratePostVideo(post: AutomationPost): Promise<void> {
    await this.runAction(`auto-gen:${post.id}`, async () => {
      const updated = await firstValueFrom(
        this.api.autoGeneratePostVideo(post.id, { forceRegenerate: true, refreshMetadata: true })
      );
      this.syncUpdatedPostState(updated, true);
      if (updated.status === 'GeneratingVideo') {
        this.status.showNotice(
          liveT('studio.live.videoGenerationStartedP0Live', { p0: updated.title })
        );
      } else {
        this.status.showNotice(
          liveT('studio.live.autoGeneratedVideoThumbnailSeo', { p0: updated.title, p1: updated.attachedVideoSourceLabel ?? 'Ready' })
        );
      }
      await this.loadOverview(true);
    });
  }

  async generatePostFromClipTemplates(post: AutomationPost): Promise<void> {
    await this.runAction(`tpl-gen:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.generateFromClipTemplates(post.id));
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.renderedVoicedVideoClipTemplates', { p0: updated.attachedVideoSourceLabel ?? 'Ready' }));
      await this.loadOverview(true);
    });
  }

  async createCreatorTipEpisode(slug = 'upload-defaults', format: AutomationVideoFormat = 'Vertical'): Promise<void> {
    await this.runAction(format === 'Wide' ? 'create-creator-tip-wide' : 'create-creator-tip', async () => {
      const created = await firstValueFrom(this.api.createCreatorTipPost({ slug, dateKey: this.selectedDate(), format }));
      this.syncUpdatedPostState(created, true);
      this.status.showNotice(liveT('studio.live.preparedP0CreatorTipDraft', { p0: format === 'Wide' ? '16:9 ' : '9:16 ', p1: created.targetChannelTitle ?? 'target channel', p2: created.title }));
      await this.loadOverview(true);
    });
  }

  async renderPostCreatorTutorial(post: AutomationPost): Promise<void> {
    await this.runAction(`tut-render:${post.id}`, async () => {
      const updated = await firstValueFrom(this.api.renderCreatorTutorial(post.id));
      this.syncUpdatedPostState(updated, true);
      this.status.showNotice(liveT('studio.live.renderedCreatorTutorialDraftAnimated'));
      await this.loadOverview(true);
    });
  }

  private async runAction(actionName: string, work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.busyAction.set(actionName);
    this.errorMessage.set(null);
    this.status.clearError();
    try {
      await work();
    } catch (err: unknown) {
      const msg = readErr(err, liveT('studio.live.actionFailed'));
      this.errorMessage.set(msg);
      this.status.showError(msg);
    } finally {
      this.busy.set(false);
      this.busyAction.set(null);
    }
  }

}
