import { Component, DestroyRef, ElementRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { MyVoice, VoiceoverVoices } from '../../core/models/api.models';
import {
  AnimateCapabilities,
  AnimateFormat,
  AnimatePlan,
  AnimateService,
  AnimatedLabConversionOutput,
  AnimationModelInfo,
  DeviceAndModelsResponse,
  Extract3DScenesResponse,
  ExtractedSceneFrameDto,
  ProceduralRenderEngine,
  ProceduralResolution,
  ProceduralSceneTheme,
  ProceduralThemePreset,
  ProceduralVfxStyle,
  Scene3DBlueprint,
} from '../../core/services/animate.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { StudioVaultService, VaultCharacterDto } from '../../core/services/studio-vault.service';
import { EnginePickerComponent } from '../../shared/engine-picker.component';
import { isRenderEngine } from '../../core/services/render-engines.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { omitKeys } from '../../shared/omit-keys';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate, videoIntlLocale } from '../../core/i18n/video.i18n';

const DEFAULT_PROCEDURAL_THEMES: readonly ProceduralThemePreset[] = [
  { id: 'auto', theme: 'Auto', name: 'Smart Auto-Match', bestFor: 'Panchang, Katha, History & Tech', accentHex: '#F59E0B', description: 'Automatically selects 3D geometry, lighting and soundtrack from your title & prompt.' },
  { id: 'vedic-sunrise', theme: 'VedicTempleSunrise3D', name: 'Vedic Temple Sunrise 3D', bestFor: 'Aarti, Katha & Festivals', accentHex: '#EA580C', description: 'Rotating 3D Sri Yantra geometry, rising solar rays, temple silhouettes & glowing diya sparks.' },
  { id: 'cosmos-sacred', theme: 'CosmosSacred3D', name: 'Cosmos & Nakshatra 3D', bestFor: 'Panchang & Astronomy', accentHex: '#6366F1', description: '3D orbital celestial rings, warp starfield & deep indigo nebula glow.' },
  { id: 'history-chronicle', theme: 'HistoryChronicle3D', name: 'History Chronicle 3D', bestFor: 'Aaj Ka Itihaas & Events', accentHex: '#D97706', description: 'Rotating 3D meridian wireframe globe, radar sweeps & archival lighting.' },
  { id: 'neon-cyber', theme: 'NeonCyberGrid3D', name: 'Neon Cyber Grid 3D', bestFor: 'Pratiyogita, Tech & Analytics', accentHex: '#06B6D4', description: 'Scrolling 3D perspective synthwave grid, floating polyhedra & reactive pulses.' },
  { id: 'serene-nature', theme: 'SereneNatureGlow', name: 'Serene Aurora Nature', bestFor: 'Wisdom, Quotes & Peace', accentHex: '#10B981', description: 'Layered parallax mountains, glowing aurora ribbons & golden fireflies.' },
  { id: 'comedy-stage', theme: 'ComedyStage3D', name: 'Comedy Stage & Chai Tapri 3D', bestFor: 'Funny Shorts & Skits (@KESHAV-ANIM-FF)', accentHex: '#F97316', description: '3D theatre/tapri set, standing articulated comedy banter, sparkles & dynamic camera cuts.' },
];

const PROCEDURAL_IDEAS: readonly { label: string; title: string; prompt: string; script: string; theme: ProceduralSceneTheme }[] = [
  {
    label: 'studio.video.animate.idea.panchang',
    title: 'आज का शुभ पंचांग एवं राहुकाल',
    prompt: 'Sacred 3D Vedic sunrise over golden temple spires, rotating Sri Yantra geometry, warm diya particles',
    script: 'हर हर महादेव! आइए जानते हैं आज का शुभ मुहूर्त, तिथि, नक्षत्र और राहुकाल। अभिजीत मुहूर्त में आज के सभी शुभ कार्य संपन्न करें।',
    theme: 'CosmosSacred3D',
  },
  {
    label: 'studio.video.animate.idea.comedy',
    title: 'पप्पू भैया की चाय टपरी पर गजब कॉमेडी',
    prompt: 'Chai tapri comedy stage with glowing spots, two standing characters joking, comic star bursts',
    script: '[पप्पू भैया]: (confused) बबलू यार, बिना चीनी की चाय कितने की दोगे?\n[बबलू यार]: (laughing) पैसे पूरे लगेंगे भैया, शुगर फ्री का टैलेंट फ्री नहीं आता!',
    theme: 'ComedyStage3D',
  },
  {
    label: 'studio.video.animate.idea.itihaas',
    title: 'Aaj Ka Itihaas — Historical Turning Point',
    prompt: '3D rotating golden meridian globe in space with historical timeline radar waves and glowing stardust',
    script: 'On this day in history, an unforgettable milestone shaped modern science and global civilization.',
    theme: 'HistoryChronicle3D',
  },
  {
    label: 'studio.video.animate.idea.quiz',
    title: 'Daily GK & Coding Challenge',
    prompt: 'Futuristic 3D cyan and magenta perspective grid with floating rotating octahedron and equalizer bars',
    script: 'Test your knowledge! Pause the screen, solve today’s top competitive question, and drop your answer in the comments.',
    theme: 'NeonCyberGrid3D',
  },
];

const MOTIONS: readonly { id: string; label: string }[] = [
  { id: 'zoom-in', label: 'studio.video.animate.motion.zoomIn' },
  { id: 'zoom-out', label: 'studio.video.animate.motion.zoomOut' },
  { id: 'pan-left', label: 'studio.video.animate.motion.panLeft' },
  { id: 'pan-right', label: 'studio.video.animate.motion.panRight' },
  { id: 'pan-up', label: 'studio.video.animate.motion.tiltUp' },
  { id: 'pan-down', label: 'studio.video.animate.motion.tiltDown' },
  { id: 'drift', label: 'studio.video.animate.motion.drift' },
  { id: 'orbit-round', label: 'studio.video.animate.motion.orbit' },
  { id: 'gentle-rotate', label: 'studio.video.animate.motion.rotate' },
  { id: 'breathe', label: 'studio.video.animate.motion.breathe' },
  { id: 'handheld', label: 'studio.video.animate.motion.handheld' },
];

const LOOKS: readonly { id: string; label: string }[] = [
  { id: 'none', label: 'studio.video.animate.look.none' },
  { id: 'cinematic', label: 'studio.video.animate.look.cinematic' },
  { id: 'warm', label: 'studio.video.animate.look.warm' },
  { id: 'cool', label: 'studio.video.animate.look.cool' },
  { id: 'vintage', label: 'studio.video.animate.look.vintage' },
  { id: 'noir', label: 'studio.video.animate.look.noir' },
  { id: 'vivid', label: 'studio.video.animate.look.vivid' },
  { id: 'matte', label: 'studio.video.animate.look.matte' },
];

/** One click fills the description: a quick way to see what the page can do. */
const IDEAS: readonly string[] = [
  'Slow push in on the face, warm golden light',
  'Smooth orbital rounding motion with warm sacred glow',
  'Gentle rotating drift with deep dark vignette',
  'Pan right across the landscape, cinematic',
  'Epic reveal: pull back with cinema bars',
  'Gentle breathing zoom, cool night mood',
];

/** The browser preview's stand-in for each server grade. Close, not exact: the MP4 is the real thing. */
const LOOK_FILTERS: Record<string, string> = {
  none: 'none',
  cinematic: 'contrast(1.08) saturate(1.12) hue-rotate(-4deg)',
  warm: 'sepia(0.18) saturate(1.12) brightness(1.02)',
  cool: 'saturate(0.95) hue-rotate(12deg) brightness(0.98)',
  vintage: 'sepia(0.35) saturate(0.85) contrast(0.95)',
  noir: 'grayscale(1) contrast(1.3) brightness(0.97)',
  vivid: 'saturate(1.4) contrast(1.06)',
  matte: 'contrast(0.84) saturate(0.85) brightness(1.06)',
};

const ACCEPT = 'image/png,image/jpeg,image/webp';
const ACCEPT_VIDEO = '.mp4,.mov,.webm,.mkv,video/mp4,video/webm,video/quicktime,video/x-matroska';
const ACCEPT_MEDIA_ANY = `${ACCEPT},${ACCEPT_VIDEO}`;

export interface LabRunCard {
  id: string;
  kind: 'video' | 'image' | '3d';
  modelId: string;
  modelName: string;
  deviceUsed: string;
  encoderUsed: string;
  elapsedMs: number;
  framesGenerated: number;
  durationSeconds: number;
  sizeBytes: number;
  videoUrl: string | null;
  previewImageUrl?: string | null;
  downloadName: string;
  promptUsed: string;
  settingsSummary: string;
  notes: string[];
  error: string | null;
  isBest: boolean;
  createdAt: string;
  intensity: number;
  motion?: string;
}

@Component({
  selector: 'app-animate-image',
  imports: [
    FormsModule,
    FileDropDirective,
    RouterLink,
    EnginePickerComponent,
    AiLabNavComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
  ],
  templateUrl: './animate-image.component.html',
  styleUrl: './animate-image.component.css',
})
export class AnimateImageComponent implements OnInit {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }
  protected trOr(key: string, fallback: string): string {
    return this.uiLocale.t(key, '') || fallback;
  }

  private readonly api = inject(AnimateService);
  private readonly studioApi = inject(ApiService);
  private readonly vaultApi = inject(StudioVaultService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stage = viewChild<ElementRef<HTMLImageElement>>('stage');

  readonly studioMode = signal<'scene3d' | 'video' | 'image' | 'procedural'>('scene3d');

  // --- Live Hardware & Multi-Model Lab state
  readonly deviceAndModels = signal<DeviceAndModelsResponse | null>(null);
  readonly deviceLoading = signal(false);
  readonly deviceExpanded = signal(false);
  readonly liveDevice = computed(() => this.deviceAndModels()?.device ?? null);
  readonly scene3dModels = computed<AnimationModelInfo[]>(() =>
    (this.deviceAndModels()?.models ?? []).filter((m) => m.mode === '3d')
  );
  readonly videoModels = computed<AnimationModelInfo[]>(() =>
    (this.deviceAndModels()?.models ?? []).filter((m) => m.mode === 'video')
  );
  readonly imageModels = computed<AnimationModelInfo[]>(() =>
    (this.deviceAndModels()?.models ?? []).filter((m) => m.mode === 'image')
  );
  readonly readyScene3DModelCount = computed(() => this.scene3dModels().filter((m) => m.available).length);
  readonly readyVideoModelCount = computed(() => this.videoModels().filter((m) => m.available).length);
  readonly readyImageModelCount = computed(() => this.imageModels().filter((m) => m.available).length);

  // --- True 3D Scene Studio & Element Replacer (Image / Video / YouTube -> Realistic 3D)
  readonly anyMediaAccept = ACCEPT_MEDIA_ANY;
  readonly vaultCharacters = signal<VaultCharacterDto[]>([]);
  readonly sceneSourceMode = signal<'file' | 'youtube'>('file');
  readonly sceneYoutubeUrl = signal('');
  readonly sceneStartSec = signal(0);
  readonly sceneMaxExtractSecs = signal(12);
  readonly sceneFrameCountToExtract = signal(3);
  readonly sceneUploadFile = signal<File | null>(null);
  readonly sceneSourcePreviewUrl = signal<string | null>(null);
  readonly sceneExtracted = signal<Extract3DScenesResponse | null>(null);
  readonly sceneSelectedFrameIndices = signal<number[]>([0]);
  readonly extractingScenes = signal(false);
  readonly analyzingScene = signal(false);
  readonly sceneBlueprint = signal<Scene3DBlueprint | null>(null);

  readonly sceneCharactersText = signal('');
  readonly sceneObjectsText = signal('');
  readonly sceneBackgroundText = signal('');
  readonly sceneRealismStyle = signal<'pixar-3d' | 'ue5-photoreal' | 'mythological-3d' | 'blender-stylized'>('pixar-3d');
  readonly sceneCharacterMode = signal<'keep-convert-3d' | 'replace-vault' | 'replace-upload' | 'replace-prompt'>('keep-convert-3d');
  readonly sceneVaultCharId = signal('');
  readonly sceneRepCharFile = signal<File | null>(null);
  readonly sceneRepCharPreviewUrl = signal<string | null>(null);
  readonly sceneCharInstruction = signal('');
  readonly scenePropRule = signal<'keep-exact-3d' | 'replace-custom'>('keep-exact-3d');
  readonly scenePropInstruction = signal('');
  readonly sceneBgMode = signal<'keep-exact-3d' | 'replace-upload' | 'replace-prompt'>('keep-exact-3d');
  readonly sceneRepBgFile = signal<File | null>(null);
  readonly sceneRepBgPreviewUrl = signal<string | null>(null);
  readonly sceneBgInstruction = signal('');
  readonly sceneExtraChanges = signal('');
  readonly sceneCameraMotion = signal<'3d-orbit-lr' | '3d-dolly-push' | '3d-tracking-pan' | '3d-hero-sweep' | '3d-figure8'>('3d-orbit-lr');
  readonly sceneDepthStrength = signal(0.68);
  readonly sceneDurationSeconds = signal(6);
  readonly sceneFormat = signal<AnimateFormat>('landscape');
  readonly sceneKeepAudio = signal(false);
  readonly selectedScene3DModelIds = signal<string[]>(['3d-cgi-webgl-recreate', 'webgl3d-instant-mesh']);
  readonly scene3DBatchBusy = signal(false);
  readonly scene3DProgress = signal<string | null>(null);
  readonly scene3DError = signal<string | null>(null);
  readonly scene3DRuns = signal<LabRunCard[]>([]);
  readonly creatingSampleScene3D = signal(false);

  // --- Video -> Animated Model Lab
  readonly videoAccept = ACCEPT_VIDEO;
  readonly videoFile = signal<File | null>(null);
  readonly sourceVideoUrl = signal<string | null>(null);
  readonly videoPrompt = signal('Vibrant hand-painted anime cel animation with clean outlines and smooth shading');
  readonly videoMaxSeconds = signal(10);
  readonly videoResolution = signal<'480p' | '720p' | '1080p'>('720p');
  readonly videoIntensity = signal(0.75);
  readonly videoIncludeAudio = signal(true);
  readonly videoPreferHw = signal(false);
  readonly selectedVideoModelIds = signal<string[]>(['ffmpeg-cel-anime', 'ffmpeg-3d-cartoon']);
  readonly videoBatchBusy = signal(false);
  readonly videoBatchProgress = signal<string | null>(null);
  readonly videoError = signal<string | null>(null);
  readonly videoRuns = signal<LabRunCard[]>([]);
  readonly creatingSampleVideo = signal(false);
  readonly videoModelFilter = signal<'all' | 'ready' | 'local' | 'cloud'>('all');
  readonly videoRunsQuery = signal('');
  readonly videoRunsChip = signal<'all' | 'best' | 'succeeded' | 'failed'>('all');
  readonly videoRunsSort = signal<'newest' | 'fastest' | 'smallest'>('newest');
  readonly videoRunsPage = signal(1);
  readonly videoRunsPageSize = signal(6);

  // --- Image -> Animated Multi-Model Lab extensions
  readonly imagePrompt = signal('Preserve subject identity, transform into crisp anime animation with subtle wind & glowing rim light');
  readonly imageKeyframes = signal(2);
  readonly imageLabPreferHw = signal(false);
  readonly selectedImageModelIds = signal<string[]>(['ffmpeg-anime-motion', 'ffmpeg-comic-motion']);
  readonly imageBatchBusy = signal(false);
  readonly imageBatchProgress = signal<string | null>(null);
  readonly imageRuns = signal<LabRunCard[]>([]);
  readonly creatingSampleImage = signal(false);
  readonly imageModelFilter = signal<'all' | 'ready' | 'local' | 'cloud'>('all');
  readonly imageRunsQuery = signal('');
  readonly imageRunsChip = signal<'all' | 'best' | 'succeeded' | 'failed'>('all');
  readonly imageRunsSort = signal<'newest' | 'fastest' | 'smallest'>('newest');
  readonly imageRunsPage = signal(1);
  readonly imageRunsPageSize = signal(6);

  readonly runsPageSizeOptions: readonly number[] = [6, 12, 24];
  readonly runsSortOptionsView = computed<readonly UiSortOption[]>(() => this.runsSortOptions.map((o) => ({ ...o, label: this.tr(o.label) })));
  readonly runsSortOptions: readonly UiSortOption[] = [
    { value: 'newest', label: 'studio.video.animate.sort.newest' },
    { value: 'fastest', label: 'studio.video.animate.sort.fastest' },
    { value: 'smallest', label: 'studio.video.animate.sort.smallest' },
  ];

  readonly filteredVideoModels = computed(() => this.filterModelList(this.videoModels(), this.videoModelFilter()));
  readonly filteredImageModels = computed(() => this.filterModelList(this.imageModels(), this.imageModelFilter()));

  readonly videoRunsChips = computed<readonly UiFilterChip[]>(() => this.buildRunChips(this.videoRuns()));
  readonly imageRunsChips = computed<readonly UiFilterChip[]>(() => this.buildRunChips(this.imageRuns()));

  readonly filteredVideoRuns = computed(() =>
    this.filterAndSortRuns(this.videoRuns(), this.videoRunsQuery(), this.videoRunsChip(), this.videoRunsSort()));
  readonly pagedVideoRuns = computed(() =>
    this.sliceRuns(this.filteredVideoRuns(), this.videoRunsPage(), this.videoRunsPageSize()));

  readonly filteredImageRuns = computed(() =>
    this.filterAndSortRuns(this.imageRuns(), this.imageRunsQuery(), this.imageRunsChip(), this.imageRunsSort()));
  readonly pagedImageRuns = computed(() =>
    this.sliceRuns(this.filteredImageRuns(), this.imageRunsPage(), this.imageRunsPageSize()));

  // --- Procedural 3D Animated Video Generator state
  readonly showAdvancedProcedural = signal(false);
  readonly procTitle = signal('आज का शुभ पंचांग एवं प्रेरणा');
  readonly procPrompt = signal('Sacred 3D Vedic sunrise with rotating golden Sri Yantra geometry, temple horizon and floating diya lights');
  readonly procScript = signal('हर हर महादेव! शुभ प्रभात। आज के पावन दिन की शुरुआत सकारात्मक ऊर्जा और शुभ मुहूर्त के साथ करें।');
  readonly procTheme = signal<ProceduralSceneTheme>('Auto');
  readonly procFormat = signal<AnimateFormat>('vertical');
  readonly procResolution = signal<ProceduralResolution>('720p');
  readonly procEngine = signal<ProceduralRenderEngine>('Auto');
  readonly procVfxStyle = signal<ProceduralVfxStyle>('Auto');
  readonly procDynamicCamera = signal(true);
  readonly procDuration = signal(15);
  readonly procIncludeCaptions = signal(true);
  readonly procIncludeAudio = signal(true);
  readonly procIncludeSpeech = signal(true);
  readonly procSpeechProviderId = signal('');
  readonly procVoiceProfileId = signal('');
  readonly procCharacterDialogue = signal(true);
  readonly procSpeakerAName = signal('');
  readonly procSpeakerBName = signal('');
  readonly procSpeakerAVoiceId = signal('');
  readonly procSpeakerBVoiceId = signal('');
  readonly procEnableComedySfx = signal(false);
  readonly procFollowScript = signal(false);
  readonly procLanguage = signal('hi');
  readonly procFooter = signal('');
  readonly procSaveToLibrary = signal(true);
  readonly procRendering = signal(false);
  readonly procResultUrl = signal<string | null>(null);
  readonly procDownloadUrl = signal<string | null>(null);
  readonly procRenderJobId = signal<string | null>(null);
  readonly procEngineUsed = signal<string | null>(null);
  readonly procSpeechWarning = signal<string | null>(null);
  readonly procSummary = signal<string | null>(null);
  readonly procError = signal<string | null>(null);
  readonly procCopiedNotice = signal<string | null>(null);
  readonly voiceCatalog = signal<VoiceoverVoices | null>(null);
  readonly myVoices = signal<MyVoice[]>([]);
  readonly proceduralIdeas = PROCEDURAL_IDEAS;
  readonly isAuthenticated = computed(() => this.auth.isAuthenticated());
  readonly proceduralThemes = computed(() => this.caps()?.proceduralThemes ?? DEFAULT_PROCEDURAL_THEMES);
  readonly availableSpeechEngines = computed(() => this.voiceCatalog()?.engines ?? []);
  readonly availableVoices = computed(() => this.voiceCatalog()?.voices ?? []);
  readonly procMinSeconds = computed(() => this.caps()?.proceduralMinSeconds ?? 5);
  readonly procMaxSeconds = computed(() => this.caps()?.proceduralMaxSeconds ?? 90);
  readonly procAspect = computed(() => {
    switch (this.procFormat()) {
      case 'vertical': return '9 / 16';
      case 'square': return '1 / 1';
      default: return '16 / 9';
    }
  });

  readonly motions = MOTIONS;
  readonly looks = LOOKS;
  readonly ideas = IDEAS;
  readonly accept = ACCEPT;

  readonly caps = signal<AnimateCapabilities | null>(null);
  readonly file = signal<File | null>(null);
  readonly imageUrl = signal<string | null>(null);

  readonly description = signal('');
  readonly useAi = signal(true);
  readonly planning = signal(false);
  readonly plannedBy = signal<string | null>(null);
  readonly note = signal<string | null>(null);

  readonly plan = signal<AnimatePlan>({
    motion: 'zoom-in',
    intensity: 0.15,
    focusX: 50,
    focusY: 50,
    easing: 'ease-in-out',
    look: 'none',
    vignette: false,
    grain: false,
    cinemaBars: false,
    durationSeconds: 6,
    format: 'landscape',
    summary: '',
  });

  readonly rendering = signal(false);
  readonly videoUrl = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly aspect = computed(() => {
    switch (this.plan().format) {
      case 'vertical': return '9 / 16';
      case 'square': return '1 / 1';
      default: return '16 / 9';
    }
  });
  readonly lookFilter = computed(() => LOOK_FILTERS[this.plan().look] ?? 'none');
  readonly canRender = computed(() => !!this.file() && !this.rendering() && this.caps()?.rendererAvailable !== false);

  isCloudModel(m: AnimationModelInfo): boolean {
    const hay = `${m.id} ${m.name} ${m.engineFamily} ${m.deviceTarget} ${(m.tags ?? []).join(' ')}`;
    return /(cloud|gemini|google|vertex|gcp|api|remote|openai|veo|runway)/i.test(hay);
  }

  private filterModelList(models: readonly AnimationModelInfo[], filter: 'all' | 'ready' | 'local' | 'cloud'): AnimationModelInfo[] {
    if (filter === 'ready') return models.filter((m) => m.available);
    if (filter === 'local') return models.filter((m) => !this.isCloudModel(m));
    if (filter === 'cloud') return models.filter((m) => this.isCloudModel(m));
    return [...models];
  }

  private buildRunChips(runs: readonly LabRunCard[]): readonly UiFilterChip[] {
    const best = runs.filter((r) => r.isBest).length;
    const failed = runs.filter((r) => !!r.error).length;
    const succeeded = runs.length - failed;
    return [
      { id: 'all', label: this.tr('studio.video.animate.chip.all'), count: runs.length },
      { id: 'best', label: this.tr('studio.video.animate.chip.best'), count: best, tone: 'warn' },
      { id: 'succeeded', label: this.tr('studio.video.animate.chip.succeeded'), count: succeeded, tone: 'ok' },
      { id: 'failed', label: this.tr('studio.video.animate.chip.failed'), count: failed, tone: 'err' },
    ];
  }

  private filterAndSortRuns(
    runs: readonly LabRunCard[],
    query: string,
    chip: 'all' | 'best' | 'succeeded' | 'failed',
    sort: 'newest' | 'fastest' | 'smallest',
  ): LabRunCard[] {
    const q = query.trim().toLowerCase();
    const filtered = runs.filter((r) => {
      if (chip === 'best' && !r.isBest) return false;
      if (chip === 'succeeded' && !!r.error) return false;
      if (chip === 'failed' && !r.error) return false;
      if (!q) return true;
      const hay = [r.modelName, r.modelId, r.deviceUsed, r.encoderUsed, r.settingsSummary, r.promptUsed, r.error]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'fastest') return (a.elapsedMs || Number.MAX_SAFE_INTEGER) - (b.elapsedMs || Number.MAX_SAFE_INTEGER);
      if (sort === 'smallest') return (a.sizeBytes || Number.MAX_SAFE_INTEGER) - (b.sizeBytes || Number.MAX_SAFE_INTEGER);
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });
  }

  private sliceRuns(runs: readonly LabRunCard[], page: number, pageSize: number): LabRunCard[] {
    const size = Math.max(1, pageSize);
    const totalPages = Math.max(1, Math.ceil(runs.length / size));
    const safe = Math.min(Math.max(1, page), totalPages);
    const start = (safe - 1) * size;
    return runs.slice(start, start + size);
  }

  onVideoRunsChip(chip: string): void {
    if (chip === 'all' || chip === 'best' || chip === 'succeeded' || chip === 'failed') {
      this.videoRunsChip.set(chip);
      this.videoRunsPage.set(1);
    }
  }

  onVideoRunsSort(sort: string): void {
    if (sort === 'newest' || sort === 'fastest' || sort === 'smallest') {
      this.videoRunsSort.set(sort);
      this.videoRunsPage.set(1);
    }
  }

  resetVideoRunsFilters(): void {
    this.videoRunsQuery.set('');
    this.videoRunsChip.set('all');
    this.videoRunsPage.set(1);
  }

  onImageRunsChip(chip: string): void {
    if (chip === 'all' || chip === 'best' || chip === 'succeeded' || chip === 'failed') {
      this.imageRunsChip.set(chip);
      this.imageRunsPage.set(1);
    }
  }

  onImageRunsSort(sort: string): void {
    if (sort === 'newest' || sort === 'fastest' || sort === 'smallest') {
      this.imageRunsSort.set(sort);
      this.imageRunsPage.set(1);
    }
  }

  resetImageRunsFilters(): void {
    this.imageRunsQuery.set('');
    this.imageRunsChip.set('all');
    this.imageRunsPage.set(1);
  }
  readonly minSeconds = computed(() => this.caps()?.minSeconds ?? 2);
  readonly maxSeconds = computed(() => this.caps()?.maxSeconds ?? 20);

  private animation: Animation | null = null;

  constructor() {
    // Replays the preview whenever the move, its length or the picture changes.
    effect(() => {
      const plan = this.plan();
      const el = this.stage()?.nativeElement;
      this.imageUrl();
      if (el) this.preview(el, plan);
    });

    this.destroyRef.onDestroy(() => {
      this.animation?.cancel();
      this.revoke(this.imageUrl());
      this.revoke(this.videoUrl());
      this.revoke(this.sourceVideoUrl());
      this.revoke(this.sceneSourcePreviewUrl());
      this.revoke(this.sceneRepCharPreviewUrl());
      this.revoke(this.sceneRepBgPreviewUrl());
      this.revokeBlobIfObjectUrl(this.procResultUrl());
      for (const r of [...this.scene3DRuns(), ...this.videoRuns(), ...this.imageRuns()]) {
        if (r.videoUrl) this.revoke(r.videoUrl);
      }
    });
  }

  ngOnInit(): void {
    const qMode = this.route.snapshot.queryParamMap.get('mode')?.toLowerCase();
    if (qMode === 'video') this.studioMode.set('video');
    else if (qMode === 'image') this.studioMode.set('image');
    else if (qMode === '3d' || qMode === 'procedural') this.studioMode.set('procedural');

    this.api.capabilities().subscribe({
      next: (caps) => this.caps.set(caps),
      // The page still works as a preview; the render button reports the problem if there is one.
      error: () => this.caps.set(null),
    });
    this.refreshDeviceAndModels(false);
    this.loadVaultCharacters();
    this.loadVoiceOptions();
  }

  loadVaultCharacters(): void {
    this.vaultApi.overview().subscribe({
      next: (ov) => this.vaultCharacters.set(ov?.characters ?? []),
      error: () => { /* optional vault characters */ },
    });
  }

  refreshDeviceAndModels(forceRefresh = true): void {
    this.deviceLoading.set(true);
    this.api.getDeviceAndModels(forceRefresh).subscribe({
      next: (res) => {
        this.deviceLoading.set(false);
        this.deviceAndModels.set(res);
        // Ensure at least 1-2 ready models are checked on initial load
        if (!forceRefresh) {
          const ready3D = res.models.filter((m) => m.mode === '3d' && m.available).map((m) => m.id);
          if (ready3D.length > 0) this.selectedScene3DModelIds.set(ready3D.slice(0, 2));

          const readyVid = res.models.filter((m) => m.mode === 'video' && m.available).map((m) => m.id);
          if (readyVid.length > 0) this.selectedVideoModelIds.set(readyVid.slice(0, 2));

          const readyImg = res.models.filter((m) => m.mode === 'image' && m.available).map((m) => m.id);
          if (readyImg.length > 0) {
            const preferred = readyImg.includes('gemini-keyframe-morph')
              ? ['gemini-keyframe-morph', ...readyImg.filter((id) => id !== 'gemini-keyframe-morph')].slice(0, 2)
              : readyImg.slice(0, 2);
            this.selectedImageModelIds.set(preferred);
          }
        }
      },
      error: () => this.deviceLoading.set(false),
    });
  }

  loadVoiceOptions(engine?: string): void {
    this.studioApi.voiceoverVoices(engine?.trim() || undefined).subscribe({
      next: (res) => {
        this.voiceCatalog.set(res);
        if (res?.myVoices?.length) this.myVoices.set(res.myVoices);
      },
      error: () => { /* optional voice list */ },
    });
    if (this.isAuthenticated() && this.myVoices().length === 0) {
      this.studioApi.listMyVoices().subscribe({
        next: (mine) => this.myVoices.set(mine ?? []),
        error: () => { /* optional */ },
      });
    }
  }

  onSpeechEngineChange(engineId: string): void {
    this.procSpeechProviderId.set(engineId);
    this.procSpeakerAVoiceId.set('');
    this.procSpeakerBVoiceId.set('');
    this.loadVoiceOptions(engineId);
  }

  setEngine(engine: string | null | undefined): void {
    this.procEngine.set(isRenderEngine(engine) ? engine : 'Auto');
  }

  onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.choose(file);
    input.value = '';
  }

  onDropped(files: File[]): void {
    if (files[0]) this.choose(files[0]);
  }

  useIdea(idea: string): void {
    this.description.set(idea);
    this.planFromWords();
  }

  planFromWords(): void {
    const text = this.description().trim();
    if (!text || this.planning()) return;

    this.planning.set(true);
    this.error.set(null);
    this.api.plan(text, this.useAi(), null).subscribe({
      next: (result) => {
        this.planning.set(false);
        this.plannedBy.set(result.plannedBy);
        this.note.set(result.note);
        this.plan.set(omitKeys(result, 'plannedBy', 'note'));
      },
      error: (err) => {
        this.planning.set(false);
        this.error.set(this.errorText(err, this.tr('studio.video.animate.err.describe')));
      },
    });
  }

  update<K extends keyof AnimatePlan>(key: K, value: AnimatePlan[K]): void {
    this.plan.update((p) => ({ ...p, [key]: value }));
  }

  /** Range inputs hand back strings. */
  setNumber(key: 'intensity' | 'durationSeconds', value: string | number): void {
    const n = Number(value);
    if (Number.isFinite(n)) this.update(key, n);
  }

  setFormat(format: AnimateFormat): void {
    this.update('format', format);
  }

  /** Click the preview to say where a zoom heads. */
  pickFocus(event: MouseEvent): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.round(((event.clientX - box.left) / box.width) * 100);
    const y = Math.round(((event.clientY - box.top) / box.height) * 100);
    this.plan.update((p) => ({ ...p, focusX: clamp(x, 0, 100), focusY: clamp(y, 0, 100) }));
  }

  render(): void {
    const file = this.file();
    if (!file || this.rendering()) return;

    this.rendering.set(true);
    this.error.set(null);
    this.api.render(file, this.plan()).subscribe({
      next: (blob) => {
        this.rendering.set(false);
        this.revoke(this.videoUrl());
        this.videoUrl.set(URL.createObjectURL(blob));
      },
      error: (err) => {
        this.rendering.set(false);
        this.error.set(this.errorText(err, this.tr('studio.video.animate.err.video')));
      },
    });
  }

  applyProceduralIdea(idea: (typeof PROCEDURAL_IDEAS)[number]): void {
    this.procTitle.set(idea.title);
    this.procPrompt.set(idea.prompt);
    this.procScript.set(idea.script);
    this.procTheme.set(idea.theme);
    const isComedy = idea.theme === 'ComedyStage3D';
    this.procCharacterDialogue.set(isComedy || /\[[^\]]+\]:/.test(idea.script));
    this.procEnableComedySfx.set(isComedy);
    if (isComedy) {
      this.procSpeakerAName.set('पप्पू भैया');
      this.procSpeakerBName.set('बबलू यार');
    }
  }

  copyProceduralPrompt(): void {
    const text = this.procPrompt().trim();
    if (!text) return;
    void navigator.clipboard?.writeText(text);
    this.procCopiedNotice.set(this.tr('studio.video.animate.promptCopied'));
    setTimeout(() => this.procCopiedNotice.set(null), 2500);
  }

  setProceduralDuration(value: string | number): void {
    const n = Number(value);
    if (Number.isFinite(n)) this.procDuration.set(clamp(Math.round(n), this.procMinSeconds(), this.procMaxSeconds()));
  }

  generateProceduralVideo(): void {
    if (this.procRendering()) return;
    const title = this.procTitle().trim();
    const prompt = this.procPrompt().trim();
    const script = this.procScript().trim();
    if (!title && !prompt && !script) {
      this.procError.set(this.tr('studio.video.animate.err.procEmpty'));
      return;
    }

    this.procRendering.set(true);
    this.procError.set(null);
    this.procSummary.set(null);
    this.procRenderJobId.set(null);
    this.procEngineUsed.set(null);
    this.procSpeechWarning.set(null);

    const payload = {
      title: title || prompt || 'AnimStudio 3D',
      prompt,
      script,
      theme: this.procTheme(),
      format: this.procFormat(),
      resolution: this.procResolution(),
      durationSeconds: this.procDuration(),
      includeCaptions: this.procIncludeCaptions(),
      includeAmbientAudio: this.procIncludeAudio(),
      language: this.procLanguage(),
      footerLabel: this.procFooter().trim() || null,
      saveAsRenderJob: this.isAuthenticated() && this.procSaveToLibrary(),
      renderEngine: this.procEngine(),
      vfxStyle: this.procVfxStyle(),
      enableDynamicCamera: this.procDynamicCamera(),
      includeSpeech: this.procIncludeSpeech(),
      speechProviderId: this.procSpeechProviderId().trim() || null,
      speakerAVoiceId: this.procSpeakerAVoiceId().trim() || null,
      speakerBVoiceId: this.procSpeakerBVoiceId().trim() || null,
      voiceProfileId: this.procVoiceProfileId().trim() || null,
      enableCharacterDialogue: this.procCharacterDialogue(),
      speakerAName: this.procSpeakerAName().trim() || null,
      speakerBName: this.procSpeakerBName().trim() || null,
      enableComedySfx: this.procEnableComedySfx(),
      followScriptExactly: this.procFollowScript(),
    };

    if (this.isAuthenticated() && this.procSaveToLibrary()) {
      this.api.generateProceduralRenderJob(payload).subscribe({
        next: (res) => {
          this.procRendering.set(false);
          this.procRenderJobId.set(res.renderJobId);
          this.procEngineUsed.set(res.engineUsed ?? null);
          this.procSpeechWarning.set(res.speechWarning ?? null);
          this.procSummary.set(res.summary);
          this.revokeBlobIfObjectUrl(this.procResultUrl());
          const signedPreview = res.renderJobId ? this.studioApi.previewUrl(res.renderJobId) : null;
          const signedDownload = res.renderJobId ? this.studioApi.downloadUrl(res.renderJobId) : null;
          this.procResultUrl.set(signedPreview);
          this.procDownloadUrl.set(signedDownload);
        },
        error: (err) => {
          this.procRendering.set(false);
          this.procError.set(this.errorText(err, this.tr('studio.video.animate.err.proc')));
        },
      });
      return;
    }

    this.api.generateProceduralVideo(payload).subscribe({
      next: (blob) => {
        this.procRendering.set(false);
        this.revokeBlobIfObjectUrl(this.procResultUrl());
        const blobUrl = URL.createObjectURL(blob);
        this.procResultUrl.set(blobUrl);
        this.procDownloadUrl.set(blobUrl);
        this.procSummary.set(this.tr('studio.video.animate.procDone', { s: payload.durationSeconds, format: payload.format, res: payload.resolution }));
      },
      error: (err) => {
        this.procRendering.set(false);
        this.procError.set(this.errorText(err, this.tr('studio.video.animate.err.proc')));
      },
    });
  }

  private revokeBlobIfObjectUrl(url: string | null): void {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  }

  // ---------------------------------------------------------------- Video & Image Model Lab

  isVideoModelSelected(id: string): boolean {
    return this.selectedVideoModelIds().includes(id);
  }

  toggleVideoModel(model: AnimationModelInfo): void {
    this.selectedVideoModelIds.update((list) =>
      list.includes(model.id) ? list.filter((x) => x !== model.id) : [...list, model.id]
    );
  }

  selectAllReadyModels(kind: 'video' | 'image' | '3d'): void {
    const models = kind === 'video' ? this.videoModels() : kind === 'image' ? this.imageModels() : this.scene3dModels();
    const ready = models.filter((m) => m.available).map((m) => m.id);
    if (kind === 'video') this.selectedVideoModelIds.set(ready);
    else if (kind === 'image') this.selectedImageModelIds.set(ready);
    else this.selectedScene3DModelIds.set(ready);
  }

  isImageModelSelected(id: string): boolean {
    return this.selectedImageModelIds().includes(id);
  }

  toggleImageModel(model: AnimationModelInfo): void {
    this.selectedImageModelIds.update((list) =>
      list.includes(model.id) ? list.filter((x) => x !== model.id) : [...list, model.id]
    );
  }

  onVideoFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.chooseVideo(f);
    input.value = '';
  }

  onVideoDropped(files: File[]): void {
    if (files[0]) this.chooseVideo(files[0]);
  }

  clearVideo(): void {
    this.revoke(this.sourceVideoUrl());
    this.sourceVideoUrl.set(null);
    this.videoFile.set(null);
    this.videoError.set(null);
  }

  chooseVideo(file: File): void {
    const ext = file.name.toLowerCase();
    const okType = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/.test(ext);
    if (!okType) {
      this.videoError.set(this.tr('studio.video.animate.err.videoType'));
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      this.videoError.set(this.tr('studio.video.animate.err.videoSize'));
      return;
    }
    this.videoError.set(null);
    this.revoke(this.sourceVideoUrl());
    this.videoFile.set(file);
    this.sourceVideoUrl.set(URL.createObjectURL(file));
  }

  createSampleImage(): void {
    if (this.creatingSampleImage()) return;
    this.creatingSampleImage.set(true);
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 768);
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(0.55, '#7c2d12');
      sky.addColorStop(1, '#f59e0b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 768, 768);

      const sun = ctx.createRadialGradient(384, 340, 20, 384, 340, 240);
      sun.addColorStop(0, '#fef08a');
      sun.addColorStop(0.45, '#f97316');
      sun.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(384, 340, 240, 0, Math.PI * 2);
      ctx.fill();

      // Stylized mountain + temple silhouette
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(0, 768);
      ctx.lineTo(0, 560);
      ctx.lineTo(220, 440);
      ctx.lineTo(384, 310);
      ctx.lineTo(548, 440);
      ctx.lineTo(768, 560);
      ctx.lineTo(768, 768);
      ctx.closePath();
      ctx.fill();

      // Golden glowing character halo & silhouette
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(384, 395, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(384, 395, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    canvas.toBlob((blob) => {
      this.creatingSampleImage.set(false);
      if (!blob) return;
      const sampleFile = new File([blob], 'sample-sunrise-temple.png', { type: 'image/png' });
      this.choose(sampleFile);
    }, 'image/png');
  }

  async createSampleVideo(): Promise<void> {
    if (this.creatingSampleVideo()) return;
    if (typeof MediaRecorder === 'undefined') {
      this.videoError.set(this.tr('studio.video.animate.err.noRecorder'));
      return;
    }

    this.creatingSampleVideo.set(true);
    this.videoError.set(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 270;
      const ctx = canvas.getContext('2d');
      const stream = canvas.captureStream(24);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });

      recorder.start();
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const drawFrame = () => {
          const t = (performance.now() - start) / 1000;
          if (ctx) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, 480, 270);
            const cx = 240 + Math.sin(t * 3.5) * 95;
            const cy = 135 + Math.cos(t * 2.5) * 45;
            const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
            grad.addColorStop(0, '#fef08a');
            grad.addColorStop(0.5, '#f97316');
            grad.addColorStop(1, '#dc2626');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, 58, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText('AnimStudio Live Test Clip', 110, 238);
          }
          if (t < 1.5) requestAnimationFrame(drawFrame);
          else resolve();
        };
        requestAnimationFrame(drawFrame);
      });

      recorder.stop();
      const blob = await donePromise;
      const file = new File([blob], 'sample-test-motion.webm', { type: 'video/webm' });
      this.chooseVideo(file);
    } catch {
      this.videoError.set(this.tr('studio.video.animate.err.testClip'));
    } finally {
      this.creatingSampleVideo.set(false);
    }
  }

  async runSelectedVideoModels(): Promise<void> {
    const file = this.videoFile();
    const chosenIds = this.selectedVideoModelIds();
    if (!file || this.videoBatchBusy() || chosenIds.length === 0) return;

    this.videoError.set(null);
    await this.executeModelBatch(
      'video',
      chosenIds,
      this.videoModels(),
      this.videoBatchBusy,
      this.videoBatchProgress,
      this.videoRuns,
      async (modelId) => {
        const form = new FormData();
        form.append('file', file, file.name);
        form.append('modelId', modelId);
        form.append('maxSeconds', String(this.videoMaxSeconds()));
        form.append('resolution', this.videoResolution());
        form.append('intensity', String(this.videoIntensity()));
        form.append('includeAudio', String(this.videoIncludeAudio()));
        form.append('preferHardwareEncoder', String(this.videoPreferHw()));
        if (this.videoPrompt().trim()) form.append('prompt', this.videoPrompt().trim());
        const out = await firstValueFrom(this.api.convertVideoToAnimated(form, modelId));
        return {
          out,
          promptUsed: this.videoPrompt().trim(),
          settingsSummary: `${this.videoResolution()} · max ${this.videoMaxSeconds()}s · strength ${Math.round(this.videoIntensity() * 100)}%`,
          intensity: this.videoIntensity(),
        };
      }
    );
  }

  async runSelectedImageModels(): Promise<void> {
    const file = this.file();
    const chosenIds = this.selectedImageModelIds();
    if (!file || this.imageBatchBusy() || chosenIds.length === 0) return;

    this.error.set(null);
    await this.executeModelBatch(
      'image',
      chosenIds,
      this.imageModels(),
      this.imageBatchBusy,
      this.imageBatchProgress,
      this.imageRuns,
      async (modelId) => {
        const plan = this.plan();
        const form = new FormData();
        form.append('file', file, file.name);
        form.append('modelId', modelId);
        if (this.imagePrompt().trim()) form.append('prompt', this.imagePrompt().trim());
        form.append('motion', plan.motion);
        form.append('intensity', String(plan.intensity));
        form.append('durationSeconds', String(plan.durationSeconds));
        form.append('format', plan.format);
        form.append('keyframeCount', String(this.imageKeyframes()));
        form.append('preferHardwareEncoder', String(this.imageLabPreferHw()));
        const out = await firstValueFrom(this.api.convertImageToAnimated(form, modelId));
        return {
          out,
          promptUsed: this.imagePrompt().trim(),
          settingsSummary: `${plan.motion} · ${plan.durationSeconds}s · ${plan.format} · strength ${Math.round(plan.intensity * 100)}%`,
          intensity: plan.intensity,
          motion: plan.motion,
        };
      }
    );
  }

  // ---------------------------------------------------------------- Scene 3D Converter & Element Replacer

  isScene3DModelSelected(id: string): boolean {
    return this.selectedScene3DModelIds().includes(id);
  }

  toggleScene3DModel(model: AnimationModelInfo): void {
    this.selectedScene3DModelIds.update((list) =>
      list.includes(model.id) ? list.filter((x) => x !== model.id) : [...list, model.id]
    );
  }

  isSceneFrameSelected(index: number): boolean {
    return this.sceneSelectedFrameIndices().includes(index);
  }

  toggleSceneFrame(frame: ExtractedSceneFrameDto): void {
    this.sceneSelectedFrameIndices.update((list) => {
      if (list.includes(frame.index)) {
        return list.length > 1 ? list.filter((x) => x !== frame.index) : list;
      }
      return [...list, frame.index].sort((a, b) => a - b);
    });
  }

  onScene3DFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.chooseScene3DFile(f);
    input.value = '';
  }

  onScene3DDropped(files: File[]): void {
    if (files[0]) this.chooseScene3DFile(files[0]);
  }

  chooseScene3DFile(file: File): void {
    this.scene3DError.set(null);
    this.sceneExtracted.set(null);
    this.sceneBlueprint.set(null);
    this.revoke(this.sceneSourcePreviewUrl());
    this.sceneUploadFile.set(file);
    this.sceneSourcePreviewUrl.set(URL.createObjectURL(file));

    if (file.type.startsWith('image/')) {
      void this.analyzeScene3D();
    } else {
      void this.extractAndInspect3DScenes();
    }
  }

  clearScene3DSource(): void {
    this.revoke(this.sceneSourcePreviewUrl());
    this.sceneSourcePreviewUrl.set(null);
    this.sceneUploadFile.set(null);
    this.sceneExtracted.set(null);
    this.sceneBlueprint.set(null);
    this.scene3DError.set(null);
  }

  onSceneRepCharFile(event: Event): void {
    const f = (event.target as HTMLInputElement).files?.[0];
    if (!f) return;
    this.revoke(this.sceneRepCharPreviewUrl());
    this.sceneRepCharFile.set(f);
    this.sceneRepCharPreviewUrl.set(URL.createObjectURL(f));
    this.sceneCharacterMode.set('replace-upload');
  }

  onSceneRepBgFile(event: Event): void {
    const f = (event.target as HTMLInputElement).files?.[0];
    if (!f) return;
    this.revoke(this.sceneRepBgPreviewUrl());
    this.sceneRepBgFile.set(f);
    this.sceneRepBgPreviewUrl.set(URL.createObjectURL(f));
    this.sceneBgMode.set('replace-upload');
  }

  createSampleCyclistScene(): void {
    if (this.creatingSampleScene3D()) return;
    this.creatingSampleScene3D.set(true);
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext('2d');
    if (ctx) {
      // Sky + golden morning backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, 320);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#fef08a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 960, 320);
      // Trees & distant foliage
      ctx.fillStyle = '#15803d';
      for (const tx of [90, 210, 740, 860]) {
        ctx.beginPath();
        ctx.arc(tx, 250, 78, 0, Math.PI * 2);
        ctx.fill();
      }
      // Paved sunlit road
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 320, 960, 220);
      ctx.fillStyle = '#facc15';
      for (let x = 40; x < 920; x += 130) ctx.fillRect(x, 425, 70, 8);
      // Foreground bicycle (cycle)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(395, 405, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(565, 405, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(395, 405);
      ctx.lineTo(475, 345);
      ctx.lineTo(540, 345);
      ctx.lineTo(565, 405);
      ctx.moveTo(475, 345);
      ctx.lineTo(465, 405);
      ctx.lineTo(395, 405);
      ctx.stroke();
      // Foreground rider silhouette
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(452, 265, 42, 76);
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(475, 240, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    c.toBlob((blob) => {
      this.creatingSampleScene3D.set(false);
      if (!blob) return;
      const sampleFile = new File([blob], 'sample-cyclist-street.png', { type: 'image/png' });
      this.sceneSourceMode.set('file');
      this.chooseScene3DFile(sampleFile);
    }, 'image/png');
  }

  async extractAndInspect3DScenes(): Promise<void> {
    const isYt = this.sceneSourceMode() === 'youtube';
    const url = this.sceneYoutubeUrl().trim();
    const file = this.sceneUploadFile();
    if (isYt && !url) {
      this.scene3DError.set(this.tr('studio.video.animate.err.pasteUrl'));
      return;
    }
    if (!isYt && !file) {
      this.scene3DError.set(this.tr('studio.video.animate.err.chooseMedia'));
      return;
    }

    this.extractingScenes.set(true);
    this.scene3DError.set(null);
    this.sceneBlueprint.set(null);
    try {
      const form = new FormData();
      if (isYt) {
        form.append('sourceUrl', url);
      } else if (file) {
        form.append('file', file, file.name);
      }
      form.append('startSeconds', String(this.sceneStartSec()));
      form.append('maxSeconds', String(this.sceneMaxExtractSecs()));
      form.append('frameCount', String(this.sceneFrameCountToExtract()));

      const res = await firstValueFrom(this.api.extract3DScenes(form));
      this.sceneExtracted.set(res);
      this.sceneSelectedFrameIndices.set(res.frames.length > 0 ? [res.frames[0].index] : [0]);
      await this.analyzeScene3D(res.ticketId, res.frames[0]?.index ?? 0);
    } catch (err) {
      this.scene3DError.set(this.errorText(err, this.tr('studio.video.animate.err.frames')));
    } finally {
      this.extractingScenes.set(false);
    }
  }

  async analyzeScene3D(ticketIdOverride?: string, frameIndex = 0): Promise<void> {
    const ticketId = ticketIdOverride ?? this.sceneExtracted()?.ticketId;
    const file = this.sceneUploadFile();
    if (!ticketId && (!file || !file.type.startsWith('image/'))) return;

    this.analyzingScene.set(true);
    try {
      const form = new FormData();
      if (ticketId) {
        form.append('ticketId', ticketId);
        form.append('frameIndex', String(frameIndex));
      } else if (file) {
        form.append('file', file, file.name);
      }
      const bp = await firstValueFrom(this.api.analyze3DScene(form));
      this.sceneBlueprint.set(bp);
      if (bp.characters) this.sceneCharactersText.set(bp.characters);
      if (bp.objectsAndProps) this.sceneObjectsText.set(bp.objectsAndProps);
      if (bp.background) this.sceneBackgroundText.set(bp.background);
    } catch {
      /* non-fatal: user can still type custom overrides cleanly */
    } finally {
      this.analyzingScene.set(false);
    }
  }

  async runSelectedScene3DModels(): Promise<void> {
    const ticket = this.sceneExtracted();
    const file = this.sceneUploadFile();
    const chosenIds = this.selectedScene3DModelIds();
    if ((!ticket && !file) || this.scene3DBatchBusy() || chosenIds.length === 0) return;

    this.scene3DError.set(null);
    await this.executeModelBatch(
      '3d',
      chosenIds,
      this.scene3dModels(),
      this.scene3DBatchBusy,
      this.scene3DProgress,
      this.scene3DRuns,
      async (modelId) => {
        const form = new FormData();
        if (ticket) {
          form.append('ticketId', ticket.ticketId);
          form.append('frameIndices', this.sceneSelectedFrameIndices().join(','));
        } else if (file) {
          form.append('file', file, file.name);
        }

        const repChar = this.sceneRepCharFile();
        if (this.sceneCharacterMode() === 'replace-upload' && repChar) {
          form.append('replacementCharacterFile', repChar, repChar.name);
        }
        const repBg = this.sceneRepBgFile();
        if (this.sceneBgMode() === 'replace-upload' && repBg) {
          form.append('replacementBackgroundFile', repBg, repBg.name);
        }

        form.append('modelId', modelId);
        form.append('realismStyle', this.sceneRealismStyle());
        form.append('characterMode', this.sceneCharacterMode());
        if (this.sceneVaultCharId()) form.append('vaultCharacterId', this.sceneVaultCharId());
        if (this.sceneCharInstruction().trim()) form.append('characterInstruction', this.sceneCharInstruction().trim());
        form.append('propRule', this.scenePropRule());
        if (this.scenePropInstruction().trim()) form.append('propInstruction', this.scenePropInstruction().trim());
        form.append('backgroundMode', this.sceneBgMode());
        if (this.sceneBgInstruction().trim()) form.append('backgroundInstruction', this.sceneBgInstruction().trim());
        if (this.sceneExtraChanges().trim()) form.append('extraChanges', this.sceneExtraChanges().trim());
        form.append('camera3dMotion', this.sceneCameraMotion());
        form.append('depthStrength', String(this.sceneDepthStrength()));
        form.append('durationSeconds', String(this.sceneDurationSeconds()));
        form.append('format', this.sceneFormat());
        form.append('keepOriginalAudio', String(this.sceneKeepAudio()));
        if (this.sceneCharactersText().trim()) form.append('analyzedCharacters', this.sceneCharactersText().trim());
        if (this.sceneObjectsText().trim()) form.append('analyzedObjects', this.sceneObjectsText().trim());
        if (this.sceneBackgroundText().trim()) form.append('analyzedBackground', this.sceneBackgroundText().trim());

        const out = await firstValueFrom(this.api.convertTo3DScene(form, modelId));
        return {
          out,
          promptUsed: out.promptUsed ?? this.sceneExtraChanges().trim(),
          settingsSummary: `${this.sceneRealismStyle()} · ${this.sceneCameraMotion()} · ${this.sceneCharacterMode()} · ${this.sceneDurationSeconds()}s`,
          intensity: this.sceneDepthStrength(),
        };
      }
    );
  }

  setSceneDepthStrength(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n)) this.sceneDepthStrength.set(clamp(n, 0.2, 1.0));
  }

  setSceneDurationSeconds(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n)) this.sceneDurationSeconds.set(clamp(Math.round(n), 3, 24));
  }

  private async executeModelBatch(
    kind: 'video' | 'image' | '3d',
    modelIds: string[],
    catalog: AnimationModelInfo[],
    busySig: ReturnType<typeof signal<boolean>>,
    progressSig: ReturnType<typeof signal<string | null>>,
    runsSig: ReturnType<typeof signal<LabRunCard[]>>,
    runner: (modelId: string) => Promise<{
      out: AnimatedLabConversionOutput;
      promptUsed: string;
      settingsSummary: string;
      intensity: number;
      motion?: string;
    }>
  ): Promise<void> {
    busySig.set(true);
    try {
      for (let i = 0; i < modelIds.length; i++) {
        const id = modelIds[i];
        const info = catalog.find((m) => m.id === id);
        const label = info?.name ?? id;
        progressSig.set(this.tr('studio.video.animate.runningModel', { label, i: i + 1, n: modelIds.length }));
        const runId = `${id}-${Date.now()}-${i}`;
        const timeStr = new Date().toLocaleTimeString(videoIntlLocale(this.uiLocale.locale()));

        try {
          const { out, promptUsed, settingsSummary, intensity, motion } = await runner(id);
          const url = URL.createObjectURL(out.blob);
          const card: LabRunCard = {
            id: runId,
            kind,
            modelId: out.modelId,
            modelName: out.modelName,
            deviceUsed: out.deviceUsed,
            encoderUsed: out.encoderUsed,
            elapsedMs: out.elapsedMs,
            framesGenerated: out.framesGenerated,
            durationSeconds: out.durationSeconds,
            sizeBytes: out.blob.size,
            videoUrl: url,
            previewImageUrl: out.previewUrl ?? null,
            downloadName: `${kind}-${out.modelId}.mp4`,
            promptUsed,
            settingsSummary,
            notes: out.notes,
            error: null,
            isBest: false,
            createdAt: timeStr,
            intensity,
            motion,
          };
          runsSig.update((existing) => [card, ...existing]);
        } catch (err) {
          const msg = this.errorText(err, this.tr('studio.video.animate.err.modelFailed', { label }));
          const card: LabRunCard = {
            id: runId,
            kind,
            modelId: id,
            modelName: label,
            deviceUsed: info?.deviceTarget ?? 'Unknown',
            encoderUsed: '-',
            elapsedMs: 0,
            framesGenerated: 0,
            durationSeconds: 0,
            sizeBytes: 0,
            videoUrl: null,
            previewImageUrl: null,
            downloadName: `${kind}-${id}.mp4`,
            promptUsed: '',
            settingsSummary: '',
            notes: [],
            error: msg,
            isBest: false,
            createdAt: timeStr,
            intensity: 0.5,
          };
          runsSig.update((existing) => [card, ...existing]);
        }
      }
    } finally {
      busySig.set(false);
      progressSig.set(null);
    }
  }

  markBestRun(kind: 'video' | 'image' | '3d', runId: string): void {
    const target = kind === 'video' ? this.videoRuns : kind === 'image' ? this.imageRuns : this.scene3DRuns;
    target.update((list) => list.map((r) => ({ ...r, isBest: r.id === runId ? !r.isBest : false })));
  }

  loadRunSettings(run: LabRunCard): void {
    if (run.kind === '3d') {
      this.sceneDepthStrength.set(run.intensity);
      this.selectedScene3DModelIds.set([run.modelId]);
      return;
    }
    if (run.kind === 'video') {
      if (run.promptUsed) this.videoPrompt.set(run.promptUsed);
      this.videoIntensity.set(run.intensity);
      this.selectedVideoModelIds.set([run.modelId]);
    } else {
      if (run.promptUsed) this.imagePrompt.set(run.promptUsed);
      this.plan.update((p) => ({
        ...p,
        intensity: run.intensity,
        motion: run.motion ?? p.motion,
      }));
      this.selectedImageModelIds.set([run.modelId]);
    }
  }

  clearLabRuns(kind: 'video' | 'image' | '3d'): void {
    const target = kind === 'video' ? this.videoRuns : kind === 'image' ? this.imageRuns : this.scene3DRuns;
    for (const r of target()) {
      if (r.videoUrl) this.revoke(r.videoUrl);
    }
    target.set([]);
  }

  formatBytes(bytes: number): string {
    if (!bytes) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  setVideoMaxSeconds(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n)) this.videoMaxSeconds.set(clamp(Math.round(n), 2, 45));
  }

  setVideoIntensity(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n)) this.videoIntensity.set(clamp(n, 0.1, 1.0));
  }

  setImageKeyframes(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n)) this.imageKeyframes.set(clamp(Math.round(n), 2, 3));
  }

  clearPicture(): void {
    this.revoke(this.imageUrl());
    this.revoke(this.videoUrl());
    this.imageUrl.set(null);
    this.videoUrl.set(null);
    this.file.set(null);
  }

  private choose(file: File): void {
    if (!ACCEPT.split(',').includes(file.type)) {
      this.error.set(this.tr('studio.video.animate.err.imageType'));
      return;
    }
    const max = this.caps()?.maxImageBytes ?? 20 * 1024 * 1024;
    if (file.size > max) {
      this.error.set(this.tr('studio.video.animate.err.imageSize', { n: Math.round(max / 1024 / 1024) }));
      return;
    }

    this.error.set(null);
    this.revoke(this.imageUrl());
    this.revoke(this.videoUrl());
    this.videoUrl.set(null);
    this.file.set(file);
    this.imageUrl.set(URL.createObjectURL(file));
  }

  /**
   * A looping CSS approximation of the server's zoompan move, so a change is seen at once. The transform is
   * translate-then-scale about the centre: at scale s each side has (s-1)/2 of the frame to travel into.
   */
  private preview(el: HTMLImageElement, plan: AnimatePlan): void {
    this.animation?.cancel();

    const s = 1 + plan.intensity;
    const room = ((s - 1) / 2) * 100;
    const fx = (0.5 - plan.focusX / 100) * 2 * room;
    const fy = (0.5 - plan.focusY / 100) * 2 * room;
    const at = (x: number, y: number, scale: number) => ({ transform: `translate(${x}%, ${y}%) scale(${scale})` });

    let frames: Keyframe[];
    switch (plan.motion) {
      case 'zoom-out': frames = [at(fx, fy, s), at(0, 0, 1)]; break;
      case 'pan-left': frames = [at(-room, fy, s), at(room, fy, s)]; break;
      case 'pan-right': frames = [at(room, fy, s), at(-room, fy, s)]; break;
      case 'pan-up': frames = [at(fx, -room, s), at(fx, room, s)]; break;
      case 'pan-down': frames = [at(fx, room, s), at(fx, -room, s)]; break;
      case 'drift': {
        // Half pushed in, from the corner opposite the focus, towards it.
        const half = 1 + plan.intensity * 0.5;
        const k = room > 0 ? ((half - 1) / 2) * 100 / room : 0;
        frames = [at(-fx * k, -fy * k, half), at(fx, fy, s)];
        break;
      }
      case 'handheld':
        frames = [
          at(0, 0, s), at(room * 0.4, -room * 0.3, s), at(-room * 0.3, room * 0.2, s),
          at(room * 0.2, room * 0.35, s), at(-room * 0.4, -room * 0.2, s), at(0, 0, s),
        ];
        break;
      case 'breathe': frames = [at(0, 0, 1), at(fx, fy, s), at(0, 0, 1)]; break;
      default: frames = [at(0, 0, 1), at(fx, fy, s)];
    }

    this.animation = el.animate(frames, {
      duration: plan.durationSeconds * 1000,
      easing: plan.easing === 'linear' || plan.motion === 'handheld' ? 'linear' : 'ease-in-out',
      iterations: Infinity,
      fill: 'both',
    });
  }

  private revoke(url: string | null): void {
    if (url) URL.revokeObjectURL(url);
  }

  private errorText(err: unknown, fallback: string): string {
    if (err instanceof ApiFailure) return err.hint ? `${err.message} ${err.hint}` : err.message;
    return fallback;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
