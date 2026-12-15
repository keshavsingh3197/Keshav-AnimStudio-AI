import { Component, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { BrandChannel, ChannelCastMember } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { EffectsService } from '../../core/services/effects.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import {
  StudioVaultService,
  VaultBackgroundDto,
  VaultBackgroundPromptResult,
  VaultCharacterDto,
  VaultCharacterPreset,
  VaultOverview,
  VaultPromptPackage,
} from '../../core/services/studio-vault.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { VOICE_PRESETS } from '../../shared/voice/character-voice';
import { EffectsLibraryComponent } from '../effects/effects-library.component';
import { PuppetPartsEditorComponent } from './puppet-parts-editor.component';
import { WardrobeComponent } from './wardrobe.component';
import { DesignSheetComponent } from './design-sheet.component';
import { MAX_CHANNEL_CAST, castCharacters, sameCast, setCastMain, toggleCastMember } from './channel-cast';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

type VaultTab = 'characters' | 'backgrounds' | 'effects' | 'casts' | 'wardrobe' | 'design';
type VaultCharChipId = 'all' | 'lipsync' | 'image' | 'marked';
type VaultBgChipId = 'all' | 'global' | 'channel' | 'marked';
type VaultSortKey = 'name' | 'newest';
type CastFilterMode = 'all' | 'in' | 'available';

export interface EffectExternalTemplate {
  id: string;
  label: string;
  category: 'Reaction' | 'Overlay' | 'Transition' | 'LowerThird';
  greenScreen: boolean;
  prompt: string;
}

export const EFFECT_EXTERNAL_TEMPLATES: readonly EffectExternalTemplate[] = [
  {
    id: 'comedy-sticker',
    label: '😂 Comedy Reaction Sticker (Shocked / Laughing)',
    category: 'Reaction',
    greenScreen: false,
    prompt:
      'High-detail stylized 3D expressive cartoon reaction sticker badge of a shocked comical character biting nails, bold clean outline, isolated on pure solid white (#FFFFFF) background with ZERO shadow, no text, sticker cutout style, 1024x1024.',
  },
  {
    id: 'green-petals',
    label: '🌸 Marigold Petals & Diya Sparks (Green Screen)',
    category: 'Overlay',
    greenScreen: true,
    prompt:
      'Flat pure chroma key green (#00FF00) solid background with glowing falling orange marigold flower petals and delicate golden diya spark particles drifting down cleanly in 9:16 vertical frame, crisp edges, zero green spill, no dark gradients, no text.',
  },
  {
    id: 'green-flame',
    label: '🔥 Divine Golden Aura & Lotus Halo (Green Screen)',
    category: 'Overlay',
    greenScreen: true,
    prompt:
      'Pure flat solid chroma key green (#00FF00) background with a radiant golden circular mandala lotus aura spinning glow centered, high contrast gold, zero green cast on gold, no characters, no text.',
  },
  {
    id: 'comedy-boom',
    label: '💥 Comic Lightning / Shock Frame (Green Screen)',
    category: 'Transition',
    greenScreen: true,
    prompt:
      'Vibrant stylized yellow-and-red comic book shock speed-lines and crackle lightning bolts framing edges ONLY, over a 100% pure flat chroma key green (#00FF00) empty center background, bold clean shapes, no words.',
  },
  {
    id: 'royal-frame',
    label: '🪷 Sacred Saffron Border & Corner Bells',
    category: 'Overlay',
    greenScreen: true,
    prompt:
      'Ornate antique carved gold temple arch frame border with hanging brass bells on top corners ONLY, enclosing a clean flat solid chroma key green (#00FF00) center rectangle for video overlay, 9:16 vertical, sharp filigree detail, no text.',
  },
];

@Component({
  selector: 'app-studio-vault',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FileDropDirective,
    LoadingStateComponent,
    EffectsLibraryComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
    PuppetPartsEditorComponent,
    WardrobeComponent,
    DesignSheetComponent,
  ],
  templateUrl: './studio-vault.component.html',
  styleUrl: './studio-vault.component.css',
})
export class StudioVaultComponent implements OnInit, OnDestroy {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly vault = inject(StudioVaultService);
  private readonly effectsApi = inject(EffectsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  readonly marks = inject(UiMarksService);

  // --- Channel casts: each channel's fixed characters, reused in every video it makes ---
  readonly maxCast = MAX_CHANNEL_CAST;
  readonly castChannels = signal<BrandChannel[]>([]);
  readonly castChannelId = signal<string | null>(null);
  readonly castDraft = signal<ChannelCastMember[]>([]);
  readonly castBusy = signal(false);
  readonly castChannel = computed(() => this.castChannels().find((c) => c.id === this.castChannelId()) ?? null);
  readonly castDirty = computed(() => !sameCast(this.castDraft(), this.castChannel()?.cast ?? []));
  readonly castMembers = computed(() => {
    const byId = new Map(this.characters().map((c) => [c.id, c]));
    return this.castDraft().map((m) => ({ member: m, character: byId.get(m.vaultCharacterId) ?? null }));
  });

  @ViewChild(EffectsLibraryComponent) private effectsComp?: EffectsLibraryComponent;

  readonly tab = signal<VaultTab>('characters');
  readonly overview = signal<VaultOverview | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busyMsg = signal<string | null>(null);
  readonly noticeMsg = signal<string | null>(null);

  // --- Character Designer State ---
  readonly voicePresets = VOICE_PRESETS;
  readonly charEditingId = signal<string | null>(null);
  readonly charPresetId = signal<string>('shiv');
  readonly charStyle = signal<string>('photorealistic-sacred');
  /** A 2D cartoon made bare (nothing worn), to be dressed in the wardrobe; on by default for that style. */
  readonly charBare = signal(true);
  readonly charAspect = signal<string>('1:1');
  readonly charName = signal<string>('Mahadev');
  readonly charAliases = signal<string>('Shiv, Shiva, Shankar, Bholenath, Neelkanth');
  /** Empty until chosen: the prompt then says nothing about gender rather than guessing one. */
  readonly charGender = signal<string>('');
  readonly charAge = signal<number | null>(null);
  readonly charHair = signal<string>('Flowing dark matted jata hair with crescent moon and Ganga stream glow');
  readonly charClothes = signal<string>('Tiger-skin angavastra drape, Rudraksha bead necklace and armlets, trishul beside shoulder');
  readonly charDescription = signal<string>('Serene luminous cosmic yogi with vibhuti tripundra and third eye');
  readonly charDetails = signal<string>('Divine blue-tinted throat, calm compassionate eyes, golden ethereal halo');
  readonly charVoice = signal<string>('divine');
  readonly charColor = signal<string>('#7DD3FC');
  readonly charGenOpenMouth = signal<boolean>(true);
  readonly charCustomPrompt = signal<string>('');
  readonly charNegativePrompt = signal<string>('');
  readonly charPromptInfo = signal<VaultPromptPackage | null>(null);
  readonly charBusy = signal<boolean>(false);

  // Active paste/preview controls for character cards
  readonly pasteTargetCharId = signal<string | null>(null);
  readonly pasteTargetMouth = signal<'closed' | 'open'>('closed');
  readonly flapCharId = signal<string | null>(null);
  readonly flapMouthOpen = signal<boolean>(false);
  readonly showOpenPreviewIds = signal<Record<string, boolean>>({});
  readonly cardOpenMouthBusyId = signal<string | null>(null);
  /** The character whose puppet parts are open in the parts editor. */
  readonly partsCharacter = signal<VaultCharacterDto | null>(null);
  private flapTimer: ReturnType<typeof setInterval> | null = null;

  // --- Background Vault State ---
  readonly bgSetting = signal<string>('Temple');
  readonly bgFormat = signal<string>('Vertical');
  readonly bgTime = signal<string>('Dawn');
  readonly bgMood = signal<string>('Sacred');
  readonly bgTitle = signal<string>('Ancient Sanctum Dawn');
  readonly bgSubject = signal<string>('');
  readonly bgCustomPrompt = signal<string>('');
  readonly bgNegativePrompt = signal<string>('');
  readonly bgPromptInfo = signal<VaultBackgroundPromptResult | null>(null);
  readonly bgBusy = signal<boolean>(false);
  readonly editingBgId = signal<string | null>(null);
  readonly editingBgName = signal<string>('');

  // --- Effects External Helper State ---
  readonly effectTemplates = EFFECT_EXTERNAL_TEMPLATES;
  readonly selectedEffectTplId = signal<string>('comedy-sticker');
  readonly effectPasteBusy = signal<boolean>(false);

  readonly activeEffectTpl = computed(() =>
    this.effectTemplates.find((t) => t.id === this.selectedEffectTplId()) ?? this.effectTemplates[0],
  );

  readonly characters = computed(() => this.overview()?.characters ?? []);
  /** Characters tab: '' shows every character, a channel id only that channel's cast. */
  readonly charChannelFilter = signal('');
  /** New characters made in the form join this channel's cast; '' joins none. */
  readonly charTargetChannel = signal('');

  // Collapsible designer drawers (collapsed by default once items exist)
  private initializedCollapseState = false;
  readonly showCharDesigner = signal(false);
  readonly showBgDesigner = signal(false);

  // --- Tab 1: Characters filter, sort & pagination ---
  readonly charSearchQuery = signal('');
  readonly charChip = signal<VaultCharChipId>('all');
  readonly charSort = signal<VaultSortKey>('newest');
  readonly charSortDir = signal<'asc' | 'desc'>('desc');
  readonly charPage = signal(1);
  readonly charPageSize = signal(12);

  readonly vaultSortOptions: readonly UiSortOption[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'name', label: 'Name' },
  ];

  readonly channelScopedCharacters = computed(() => {
    const channel = this.castChannels().find((c) => c.id === this.charChannelFilter());
    return channel ? castCharacters(this.characters(), channel.cast ?? []) : this.characters();
  });

  readonly charFilterChips = computed<readonly UiFilterChip[]>(() => {
    const base = this.channelScopedCharacters();
    return [
      { id: 'all', label: liveT('studio.live.all'), count: base.length },
      {
        id: 'lipsync',
        label: liveT('studio.live.lipSyncReady2'),
        count: base.filter((c) => !!c.closedMouthAssetId && !!c.openMouthAssetId).length,
        tone: 'ok',
      },
      {
        id: 'image',
        label: liveT('studio.live.image3'),
        count: base.filter((c) => !!c.closedMouthUrl || !!c.openMouthUrl).length,
        tone: 'brand',
      },
      {
        id: 'marked',
        label: liveT('studio.live.marked'),
        count: base.filter((c) => this.marks.hasAnyMark('vault-characters', c.id)).length,
        tone: 'warn',
        icon: '★',
      },
    ];
  });

  readonly charHasActiveFilters = computed(() =>
    this.charSearchQuery().trim().length > 0 ||
    this.charChip() !== 'all' ||
    this.charChannelFilter() !== ''
  );

  readonly charActiveTags = computed<readonly string[]>(() => {
    const chId = this.charChannelFilter();
    if (!chId) return [];
    const name = this.castChannels().find((c) => c.id === chId)?.name;
    return name ? [liveT('studio.live.channelP02', { p0: name })] : [];
  });

  readonly shownCharacters = computed(() => {
    const base = this.channelScopedCharacters();
    const q = this.charSearchQuery().trim().toLowerCase();
    const chip = this.charChip();
    const sortKey = this.charSort();
    const dir = this.charSortDir() === 'asc' ? 1 : -1;

    const filtered = base.filter((c) => {
      if (chip === 'lipsync' && !(c.closedMouthAssetId && c.openMouthAssetId)) return false;
      if (chip === 'image' && !(c.closedMouthUrl || c.openMouthUrl)) return false;
      if (chip === 'marked' && !this.marks.hasAnyMark('vault-characters', c.id)) return false;

      if (q) {
        const hay = [
          c.name,
          c.description ?? '',
          c.projectName ?? '',
          c.gender ?? '',
          c.hair ?? '',
          c.clothes ?? '',
          c.additionalDetails ?? '',
          c.voicePreset ?? '',
          ...c.aliases,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir;
    });
  });

  readonly safeCharPage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.shownCharacters().length / this.charPageSize()));
    return Math.min(Math.max(1, this.charPage()), pages);
  });

  readonly paginatedCharacters = computed(() => {
    const list = this.shownCharacters();
    const start = (this.safeCharPage() - 1) * this.charPageSize();
    return list.slice(start, start + this.charPageSize());
  });

  // --- Tab 2: Backgrounds filter, sort & pagination ---
  readonly backgrounds = computed(() => this.overview()?.backgrounds ?? []);
  readonly bgSearchQuery = signal('');
  readonly bgChip = signal<VaultBgChipId>('all');
  readonly bgSort = signal<VaultSortKey>('newest');
  readonly bgSortDir = signal<'asc' | 'desc'>('desc');
  readonly bgPage = signal(1);
  readonly bgPageSize = signal(12);

  readonly bgFilterChips = computed<readonly UiFilterChip[]>(() => {
    const all = this.backgrounds();
    return [
      { id: 'all', label: liveT('studio.live.all'), count: all.length },
      { id: 'global', label: liveT('studio.live.global'), count: all.filter((b) => b.isSharedVault).length, tone: 'ok' },
      { id: 'channel', label: liveT('studio.live.channel'), count: all.filter((b) => !b.isSharedVault).length, tone: 'brand' },
      {
        id: 'marked',
        label: liveT('studio.live.marked'),
        count: all.filter((b) => this.marks.hasAnyMark('vault-backgrounds', b.assetId)).length,
        tone: 'warn',
        icon: '★',
      },
    ];
  });

  readonly bgHasActiveFilters = computed(() =>
    this.bgSearchQuery().trim().length > 0 || this.bgChip() !== 'all'
  );

  readonly filteredBackgrounds = computed(() => {
    const all = this.backgrounds();
    const q = this.bgSearchQuery().trim().toLowerCase();
    const chip = this.bgChip();
    const sortKey = this.bgSort();
    const dir = this.bgSortDir() === 'asc' ? 1 : -1;

    const filtered = all.filter((bg) => {
      if (chip === 'global' && !bg.isSharedVault) return false;
      if (chip === 'channel' && bg.isSharedVault) return false;
      if (chip === 'marked' && !this.marks.hasAnyMark('vault-backgrounds', bg.assetId)) return false;

      if (q) {
        const hay = [
          bg.name,
          bg.settingTag ?? '',
          bg.projectName ?? '',
          bg.sourceProvider ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });
  });

  readonly safeBgPage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.filteredBackgrounds().length / this.bgPageSize()));
    return Math.min(Math.max(1, this.bgPage()), pages);
  });

  readonly paginatedBackgrounds = computed(() => {
    const list = this.filteredBackgrounds();
    const start = (this.safeBgPage() - 1) * this.bgPageSize();
    return list.slice(start, start + this.bgPageSize());
  });

  // --- Tab 4: Channel Casts search & pagination ---
  readonly castSearchQuery = signal('');
  readonly castFilterMode = signal<CastFilterMode>('all');
  readonly castPage = signal(1);
  readonly castPageSize = signal(16);

  readonly filteredCastCandidates = computed(() => {
    const q = this.castSearchQuery().trim().toLowerCase();
    const mode = this.castFilterMode();
    return this.characters().filter((c) => {
      const picked = this.inCast(c.id);
      if (mode === 'in' && !picked) return false;
      if (mode === 'available' && picked) return false;
      if (q) {
        const hay = [c.name, c.description ?? '', ...c.aliases, c.clothes ?? ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly safeCastPage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.filteredCastCandidates().length / this.castPageSize()));
    return Math.min(Math.max(1, this.castPage()), pages);
  });

  readonly paginatedCastCandidates = computed(() => {
    const list = this.filteredCastCandidates();
    const start = (this.safeCastPage() - 1) * this.castPageSize();
    return list.slice(start, start + this.castPageSize());
  });

  readonly charPresets = computed(() => this.overview()?.characterPresets ?? []);
  readonly bgPresets = computed(() => this.overview()?.backgroundPresets ?? []);

  onCharSearchChange(q: string): void {
    this.charSearchQuery.set(q);
    this.charPage.set(1);
  }

  onCharChipChange(id: string): void {
    this.charChip.set(id as VaultCharChipId);
    this.charPage.set(1);
  }

  onCharSortChange(sort: string): void {
    const s = sort as VaultSortKey;
    this.charSort.set(s);
    this.charSortDir.set(s === 'name' ? 'asc' : 'desc');
    this.charPage.set(1);
  }

  onCharSortDirChange(dir: 'asc' | 'desc'): void {
    this.charSortDir.set(dir);
    this.charPage.set(1);
  }

  onCharPageSizeChange(size: number): void {
    this.charPageSize.set(size);
    this.charPage.set(1);
  }

  clearCharFilters(): void {
    this.charSearchQuery.set('');
    this.charChip.set('all');
    this.charChannelFilter.set('');
    this.charTargetChannel.set('');
    this.charPage.set(1);
  }

  onBgSearchChange(q: string): void {
    this.bgSearchQuery.set(q);
    this.bgPage.set(1);
  }

  onBgChipChange(id: string): void {
    this.bgChip.set(id as VaultBgChipId);
    this.bgPage.set(1);
  }

  onBgSortChange(sort: string): void {
    const s = sort as VaultSortKey;
    this.bgSort.set(s);
    this.bgSortDir.set(s === 'name' ? 'asc' : 'desc');
    this.bgPage.set(1);
  }

  onBgSortDirChange(dir: 'asc' | 'desc'): void {
    this.bgSortDir.set(dir);
    this.bgPage.set(1);
  }

  onBgPageSizeChange(size: number): void {
    this.bgPageSize.set(size);
    this.bgPage.set(1);
  }

  clearBgFilters(): void {
    this.bgSearchQuery.set('');
    this.bgChip.set('all');
    this.bgPage.set(1);
  }

  onCastSearchChange(q: string): void {
    this.castSearchQuery.set(q);
    this.castPage.set(1);
  }

  onCastFilterModeChange(mode: CastFilterMode): void {
    this.castFilterMode.set(mode);
    this.castPage.set(1);
  }

  onCastPageSizeChange(size: number): void {
    this.castPageSize.set(size);
    this.castPage.set(1);
  }

  toggleCharDesigner(): void {
    this.showCharDesigner.update((v) => !v);
  }

  openNewCharacterForm(): void {
    this.startCustomCharacter();
    this.showCharDesigner.set(true);
  }

  toggleBgDesigner(): void {
    this.showBgDesigner.update((v) => !v);
  }

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'backgrounds' || qTab === 'effects' || qTab === 'characters' || qTab === 'casts' || qTab === 'wardrobe' || qTab === 'design') {
      this.tab.set(qTab);
      if (qTab === 'casts') this.loadCastChannels();
    }
    // Sent from a story's movie for a character it has no one for: start a new character of that name.
    const newName = this.route.snapshot.queryParamMap.get('newCharacter')?.trim();
    if (newName) {
      this.tab.set('characters');
      this.charName.set(newName.slice(0, 80));
    }
    this.loadOverview(true);
    this.loadCastChannels();
  }

  /** Filters the Characters tab to one channel, and makes it where new characters go. */
  filterCharacters(channelId: string): void {
    this.charChannelFilter.set(channelId);
    this.charTargetChannel.set(channelId);
    this.charPage.set(1);
  }

  channelCastSize(channel: BrandChannel): number {
    return castCharacters(this.characters(), channel.cast ?? []).length;
  }

  /** Puts a newly made character into the chosen channel's cast (as main when the cast was empty). */
  private joinTargetChannel(characterId: string): void {
    const channel = this.castChannels().find((c) => c.id === this.charTargetChannel());
    if (!channel || (channel.cast ?? []).some((m) => m.vaultCharacterId === characterId)) return;
    this.api.updateBrandChannelCast(channel.id, toggleCastMember(channel.cast ?? [], characterId)).subscribe({
      next: (channels) => {
        this.castChannels.set(channels);
        if (this.castChannelId() === channel.id) this.pickCastChannel(channel.id);
        this.noticeMsg.set(liveT('studio.live.p0AddedP1SCast', { p0: this.noticeMsg() ?? '', p1: channel.name }).trim());
      },
      error: (e: unknown) => this.error.set(this.castError(e, liveT('studio.live.savedButCouldNotAdd', { p0: channel.name }))),
    });
  }

  ngOnDestroy(): void {
    this.stopFlap();
  }

  setTab(t: VaultTab): void {
    this.tab.set(t);
    this.noticeMsg.set(null);
    this.error.set(null);
    if (t === 'casts' && this.castChannels().length === 0) this.loadCastChannels();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: t },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  loadCastChannels(): void {
    this.api.listBrandChannels().subscribe({
      next: (channels) => {
        this.castChannels.set(channels);
        const keep = channels.find((c) => c.id === this.castChannelId());
        this.pickCastChannel((keep ?? channels.find((c) => c.isComedyChannel) ?? channels[0])?.id ?? null);
      },
      error: (e: unknown) => this.error.set(this.castError(e, liveT('studio.live.couldNotLoadChannels'))),
    });
  }

  pickCastChannel(id: string | null): void {
    this.castChannelId.set(id);
    this.castDraft.set([...(this.castChannels().find((c) => c.id === id)?.cast ?? [])]);
  }

  inCast(characterId: string): boolean {
    return this.castDraft().some((m) => m.vaultCharacterId === characterId);
  }

  isCastMain(characterId: string): boolean {
    return this.castDraft().some((m) => m.vaultCharacterId === characterId && m.isMain);
  }

  toggleCast(characterId: string): void {
    this.castDraft.set(toggleCastMember(this.castDraft(), characterId));
  }

  makeCastMain(characterId: string): void {
    this.castDraft.set(setCastMain(this.castDraft(), characterId));
  }

  resetCast(): void {
    this.pickCastChannel(this.castChannelId());
  }

  saveCast(): void {
    const id = this.castChannelId();
    if (!id || this.castBusy()) return;
    this.castBusy.set(true);
    this.error.set(null);
    this.api.updateBrandChannelCast(id, this.castDraft()).subscribe({
      next: (channels) => {
        this.castChannels.set(channels);
        this.pickCastChannel(id);
        this.castBusy.set(false);
        this.noticeMsg.set(liveT('studio.live.savedCastP0', { p0: this.castChannel()?.name ?? liveT('studio.live.channel8') }));
      },
      error: (e: unknown) => {
        this.castBusy.set(false);
        this.error.set(this.castError(e, liveT('studio.live.couldNotSaveCast')));
      },
    });
  }

  private castError(e: unknown, fallback: string): string {
    return e instanceof ApiFailure ? (e.hint ? `${e.message} ${e.hint}` : e.message) : fallback;
  }


  /** Puts a character saved elsewhere (the Wardrobe) into the list without reloading the page. */
  replaceCharacter(updated: VaultCharacterDto): void {
    this.overview.update((o) => (o ? { ...o, characters: o.characters.map((c) => (c.id === updated.id ? updated : c)) } : o));
  }

  loadOverview(refreshPrompts = false): void {
    this.loading.set(true);
    this.error.set(null);
    this.vault.overview().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loading.set(false);
        if (!this.initializedCollapseState) {
          this.initializedCollapseState = true;
          this.showCharDesigner.set(data.characters.length === 0);
          this.showBgDesigner.set(data.backgrounds.length === 0);
        }
        if (!this.pasteTargetCharId() && data.characters.length > 0) {
          this.pasteTargetCharId.set(data.characters[0].id);
        }
        if (refreshPrompts) {
          this.refreshCharacterPrompt();
          this.refreshBackgroundPrompt();
        }
      },
      error: (err) => {
        this.error.set(this.errorText(err, liveT('studio.live.couldNotLoadStudioCreative')));
        this.loading.set(false);
      },
    });
  }

  assetUrl(url: string | null): string | null {
    return this.vault.assetUrl(url);
  }

  // ---------------------------------------------------------------------------
  // Clipboard Ctrl+V paste support across all 3 tabs!
  // ---------------------------------------------------------------------------
  @HostListener('window:paste', ['$event'])
  async onWindowPaste(ev: ClipboardEvent): Promise<void> {
    const target = ev.target as HTMLElement | null;
    if (target && (target.tagName === 'TEXTAREA' || (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'text'))) {
      // Allow normal text pasting inside inputs/textareas unless clipboard ONLY holds an image file.
      const hasText = !!ev.clipboardData?.getData('text/plain');
      if (hasText) return;
    }

    const items = ev.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === 'file' && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) {
          const ext = f.type.includes('png') ? 'png' : f.type.includes('webp') ? 'webp' : 'jpg';
          files.push(new File([f], `pasted-${Date.now()}.${ext}`, { type: f.type }));
        }
      }
    }
    if (files.length === 0) return;

    ev.preventDefault();
    const activeTab = this.tab();
    if (activeTab === 'characters') {
      await this.handlePastedCharacterImage(files[0]);
    } else if (activeTab === 'backgrounds') {
      await this.uploadBackgroundFiles(files);
    } else {
      await this.uploadEffectImage(files[0]);
    }
  }

  // ---------------------------------------------------------------------------
  // Tab 1: Characters
  // ---------------------------------------------------------------------------
  applyCharacterPreset(preset: VaultCharacterPreset): void {
    this.charEditingId.set(null);
    this.charPresetId.set(preset.id);
    this.charName.set(preset.defaultName);
    this.charAliases.set(preset.aliasesCsv);
    this.charDescription.set(preset.description);
    this.charHair.set(preset.hair);
    this.charClothes.set(preset.clothes);
    this.charDetails.set(preset.additionalDetails);
    this.charColor.set(preset.subtitleColorHex);
    this.charGender.set(preset.id === 'durga' ? 'female deity' : preset.category.includes('Comedy') ? 'male' : 'male');
    this.charStyle.set(preset.category.includes('Comedy') ? 'comedy-3d-mjo' : 'photorealistic-sacred');
    this.refreshCharacterPrompt();
  }

  startCustomCharacter(): void {
    this.charEditingId.set(null);
    this.charPresetId.set('');
    this.charName.set('');
    this.charAliases.set('');
    this.charDescription.set('');
    this.charHair.set('');
    this.charClothes.set('');
    this.charDetails.set('');
    this.charCustomPrompt.set('');
  }

  loadCharacterForEdit(c: VaultCharacterDto): void {
    this.showCharDesigner.set(true);
    this.charEditingId.set(c.id);
    this.charPresetId.set('');
    this.charName.set(c.name);
    this.charAliases.set(c.aliases.join(', '));
    this.charDescription.set(c.description ?? '');
    this.charHair.set(c.hair ?? '');
    this.charClothes.set(c.clothes ?? '');
    this.charDetails.set(c.additionalDetails ?? '');
    this.charGender.set(c.gender ?? '');
    this.charAge.set(c.age ?? null);
    this.charColor.set(c.subtitleColorHex ?? '#7DD3FC');
    if (c.voicePreset) this.charVoice.set(c.voicePreset);
    this.pasteTargetCharId.set(c.id);
    this.refreshCharacterPrompt();
    this.noticeMsg.set(liveT('studio.live.editingP0UpdateFieldsUpload', { p0: c.name }));
  }

  refreshCharacterPrompt(): void {
    this.vault
      .buildCharacterPrompt({
        name: this.charName() || 'Character',
        presetId: this.charPresetId() || null,
        style: this.charStyle(),
        aspectRatio: this.charAspect(),
        gender: this.charGender() || null,
        age: this.charAge(),
        hair: this.charHair() || null,
        clothes: this.charClothes() || null,
        additionalDetails: this.charDetails() || this.charDescription() || null,
        transparentBackdrop: true,
        bare: this.charStyle() === 'cartoon-2d' && this.charBare(),
      })
      .subscribe({
        next: (pkg) => {
          this.charPromptInfo.set(pkg);
          this.charCustomPrompt.set(pkg.prompt);
          this.charNegativePrompt.set(pkg.negativePrompt);
        },
        error: () => {},
      });
  }

  async generateCharacter(): Promise<void> {
    const name = this.charName().trim();
    if (!name) {
      this.error.set(liveT('studio.live.enterCharacterNameFirst'));
      return;
    }
    this.charBusy.set(true);
    this.busyMsg.set(liveT('studio.live.generatingRealisticPortraitP0', { p0: name }));
    this.error.set(null);
    this.noticeMsg.set(null);
    try {
      const saved = await firstValueFrom(
        this.vault.generateCharacter({
          name,
          presetId: this.charPresetId() || null,
          style: this.charStyle(),
          aspectRatio: this.charAspect(),
          prompt: this.charCustomPrompt().trim() || null,
          negativePrompt: this.charNegativePrompt().trim() || null,
          generateOpenMouthToo: this.charGenOpenMouth(),
          aliases: this.parseCsv(this.charAliases()),
          description: this.charDescription().trim() || null,
          subtitleColorHex: this.charColor().trim() || null,
          age: this.charAge(),
          gender: this.charGender().trim() || null,
          hair: this.charHair().trim() || null,
          clothes: this.charClothes().trim() || null,
          additionalDetails: this.charDetails().trim() || null,
          voicePreset: this.charVoice() || null,
          existingCharacterId: this.charEditingId(),
          bare: this.charStyle() === 'cartoon-2d' && this.charBare(),
        }),
      );
      this.pasteTargetCharId.set(saved.id);
      this.charEditingId.set(saved.id);
      this.joinTargetChannel(saved.id);
      const mouthNote = saved.openMouthAssetId
        ? liveT('studio.live.closedOpenMouthTalkingPair')
        : liveT('studio.live.closedMouthPortraitSavedClick');
      this.noticeMsg.set(liveT('studio.live.p0ReadyCreativeVaultP1', { p0: saved.name, p1: mouthNote }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotGenerateCharacterImage')));
    } finally {
      this.charBusy.set(false);
      this.busyMsg.set(null);
    }
  }

  async saveCharacterProfile(): Promise<void> {
    const name = this.charName().trim();
    if (!name) {
      this.error.set(liveT('studio.live.enterCharacterNameSave'));
      return;
    }
    this.charBusy.set(true);
    this.error.set(null);
    try {
      const body = {
        name,
        description: this.charDescription().trim() || null,
        aliases: this.parseCsv(this.charAliases()),
        subtitleColorHex: this.charColor().trim() || null,
        age: this.charAge(),
        gender: this.charGender().trim() || null,
        hair: this.charHair().trim() || null,
        clothes: this.charClothes().trim() || null,
        additionalDetails: this.charDetails().trim() || null,
        voicePreset: this.charVoice() || null,
      };
      const saved = this.charEditingId()
        ? await firstValueFrom(this.vault.updateCharacter(this.charEditingId()!, body))
        : await firstValueFrom(this.vault.createCharacter(body));
      this.charEditingId.set(saved.id);
      this.pasteTargetCharId.set(saved.id);
      this.noticeMsg.set(liveT('studio.live.savedP0NowUploadCtrl', { p0: saved.name }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotSaveCharacterProfile')));
    } finally {
      this.charBusy.set(false);
    }
  }

  async uploadSprite(characterId: string, mouth: 'closed' | 'open', files: FileList | File[] | null): Promise<void> {
    const file = files && files.length > 0 ? files[0] : null;
    if (!file) return;
    this.charBusy.set(true);
    this.busyMsg.set(liveT('studio.live.uploadingP0MouthPortrait', { p0: mouth }));
    this.error.set(null);
    try {
      const updated = await firstValueFrom(this.vault.uploadCharacterSprite(characterId, mouth, file));
      this.pasteTargetCharId.set(updated.id);
      this.noticeMsg.set(liveT('studio.live.updatedP0MouthImageP1', { p0: mouth, p1: updated.name }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotUploadCharacterImage')));
    } finally {
      this.charBusy.set(false);
      this.busyMsg.set(null);
    }
  }

  private async handlePastedCharacterImage(file: File): Promise<void> {
    let targetId = this.pasteTargetCharId();
    const mouth = this.pasteTargetMouth();
    if (!targetId) {
      const name = this.charName().trim() || `Character ${this.characters().length + 1}`;
      try {
        const created = await firstValueFrom(
          this.vault.createCharacter({
            name,
            description: this.charDescription().trim() || null,
            aliases: this.parseCsv(this.charAliases()),
            subtitleColorHex: this.charColor().trim() || null,
            hair: this.charHair().trim() || null,
            clothes: this.charClothes().trim() || null,
            additionalDetails: this.charDetails().trim() || null,
            voicePreset: this.charVoice() || null,
          }),
        );
        targetId = created.id;
        this.pasteTargetCharId.set(targetId);
      } catch (err) {
        this.error.set(this.errorText(err, liveT('studio.live.couldNotCreateCharacterPasted')));
        return;
      }
    }
    await this.uploadSprite(targetId, mouth, [file]);
  }

  async makeOpenMouthForCard(c: VaultCharacterDto): Promise<void> {
    this.cardOpenMouthBusyId.set(c.id);
    this.error.set(null);
    this.noticeMsg.set(null);
    try {
      const updated = await firstValueFrom(this.vault.generateOpenMouth(c.id));
      this.noticeMsg.set(liveT('studio.live.openMouthTalkingFrameGenerated', { p0: updated.name }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotAutoGenerateOpen')));
    } finally {
      this.cardOpenMouthBusyId.set(null);
    }
  }

  async deleteCharacterCard(c: VaultCharacterDto): Promise<void> {
    this.error.set(null);
    try {
      await firstValueFrom(this.vault.deleteCharacter(c.id));
      if (this.charEditingId() === c.id) this.charEditingId.set(null);
      if (this.pasteTargetCharId() === c.id) this.pasteTargetCharId.set(null);
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotDeleteCharacter')));
    }
  }

  toggleFlap(c: VaultCharacterDto): void {
    if (this.flapCharId() === c.id) {
      this.stopFlap();
      return;
    }
    this.stopFlap();
    this.flapCharId.set(c.id);
    this.flapMouthOpen.set(true);
    this.flapTimer = setInterval(() => this.flapMouthOpen.update((v) => !v), 170);
  }

  stopFlap(): void {
    this.flapCharId.set(null);
    this.flapMouthOpen.set(false);
    if (this.flapTimer !== null) {
      clearInterval(this.flapTimer);
      this.flapTimer = null;
    }
  }

  togglePreviewMouth(id: string, open: boolean): void {
    this.stopFlap();
    this.showOpenPreviewIds.update((map) => ({ ...map, [id]: open }));
  }

  cardImageUrl(c: VaultCharacterDto): string | null {
    const isFlapping = this.flapCharId() === c.id && this.flapMouthOpen();
    const forceOpen = this.showOpenPreviewIds()[c.id] === true;
    const preferOpen = isFlapping || forceOpen;
    if (preferOpen && c.openMouthUrl) return this.assetUrl(c.openMouthUrl);
    return this.assetUrl(c.closedMouthUrl ?? c.openMouthUrl);
  }

  // ---------------------------------------------------------------------------
  // Tab 2: Backgrounds
  // ---------------------------------------------------------------------------
  selectBgPreset(settingKey: string): void {
    const preset = this.bgPresets().find((b) => b.settingKey === settingKey);
    this.bgSetting.set(settingKey);
    if (preset) {
      this.bgTime.set(preset.defaultTimeOfDay);
      this.bgTitle.set(preset.label);
      this.bgMood.set(
        preset.category.includes('Comedy')
          ? 'Comedy'
          : preset.category.includes('History')
            ? 'History'
            : 'Devotional',
      );
    }
    this.refreshBackgroundPrompt();
  }

  refreshBackgroundPrompt(): void {
    this.vault
      .buildBackgroundPrompt({
        setting: this.bgSetting(),
        subject: this.bgSubject().trim() || null,
        timeOfDay: this.bgTime(),
        format: this.bgFormat(),
        moodTone: this.bgMood(),
      })
      .subscribe({
        next: (res) => {
          this.bgPromptInfo.set(res);
          this.bgCustomPrompt.set(res.prompt);
          this.bgNegativePrompt.set(res.negativePrompt);
        },
        error: () => {},
      });
  }

  async generateBackground(): Promise<void> {
    this.bgBusy.set(true);
    this.busyMsg.set(liveT('studio.live.generatingBackgroundPlateSavingVault'));
    this.error.set(null);
    this.noticeMsg.set(null);
    try {
      const created = await firstValueFrom(
        this.vault.generateBackground({
          name: this.bgTitle().trim() || `${this.bgSetting()} Scene`,
          setting: this.bgSetting(),
          subject: this.bgSubject().trim() || null,
          timeOfDay: this.bgTime(),
          format: this.bgFormat(),
          moodTone: this.bgMood(),
          prompt: this.bgCustomPrompt().trim() || null,
          negativePrompt: this.bgNegativePrompt().trim() || null,
        }),
      );
      this.noticeMsg.set(liveT('studio.live.backgroundP0SavedStoriesAutomation', { p0: created.name, p1: created.settingTag ?? this.bgSetting() }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotGenerateBackgroundPlate')));
    } finally {
      this.bgBusy.set(false);
      this.busyMsg.set(null);
    }
  }

  async uploadBackgroundFiles(files: FileList | File[] | null): Promise<void> {
    if (!files || files.length === 0) return;
    this.bgBusy.set(true);
    this.error.set(null);
    let count = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        await firstValueFrom(
          this.vault.uploadBackground(
            f,
            files.length === 1 && this.bgTitle().trim() ? this.bgTitle().trim() : f.name.replace(/\.[^.]+$/, ''),
            this.bgSetting(),
          ),
        );
        count++;
      }
      this.noticeMsg.set(liveT('studio.live.savedP0BackgroundPlateP1', { p0: count, p1: count === 1 ? '' : 's' }));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotUploadBackgroundImage')));
    } finally {
      this.bgBusy.set(false);
    }
  }

  startRenameBg(bg: VaultBackgroundDto): void {
    this.editingBgId.set(bg.assetId);
    this.editingBgName.set(bg.name);
  }

  async saveRenameBg(bg: VaultBackgroundDto): Promise<void> {
    const clean = this.editingBgName().trim();
    if (!clean) return;
    try {
      await firstValueFrom(this.vault.renameBackground(bg.assetId, clean));
      this.editingBgId.set(null);
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotRenameBackground')));
    }
  }

  async deleteBackgroundCard(bg: VaultBackgroundDto): Promise<void> {
    try {
      await firstValueFrom(this.vault.deleteBackground(bg.assetId));
      this.loadOverview(false);
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotDeleteBackground')));
    }
  }

  // ---------------------------------------------------------------------------
  // Tab 3: Effects External AI Paste Helper
  // ---------------------------------------------------------------------------
  async uploadEffectImage(file: File | null): Promise<void> {
    if (!file) return;
    const tpl = this.activeEffectTpl();
    this.effectPasteBusy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.effectsApi.upload({
          file,
          name: file.name.startsWith('pasted-') ? `${tpl.label.replace(/^[^\w\s]+\s*/, '')}` : file.name.replace(/\.[^.]+$/, ''),
          category: tpl.category,
          tags: [tpl.id, tpl.greenScreen ? 'greenscreen' : 'sticker', 'vault'],
          isGreenScreen: tpl.greenScreen,
        }),
      );
      this.noticeMsg.set(liveT('studio.live.savedP0EffectIntoShared', { p0: tpl.label }));
      this.effectsComp?.load();
    } catch (err) {
      this.error.set(this.errorText(err, liveT('studio.live.couldNotSaveEffectImage')));
    } finally {
      this.effectPasteBusy.set(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Shared Utilities
  // ---------------------------------------------------------------------------
  async copyText(text: string | undefined | null, label = liveT('studio.live.prompt')): Promise<void> {
    if (!text?.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      this.noticeMsg.set(liveT('studio.live.p0CopiedGenerateGeminiChatgpt', { p0: label }));
    } catch {
      this.error.set(liveT('studio.live.clipboardPermissionDeclinedSelectCopy'));
    }
  }

  onFileInput(event: Event, handler: (files: FileList) => void): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      handler(input.files);
      input.value = '';
    }
  }

  onEffectFileChange(event: Event): void {
    this.onFileInput(event, (files) => {
      if (files.length > 0) {
        void this.uploadEffectImage(files[0]);
      }
    });
  }

  private parseCsv(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  private errorText(err: unknown, fallback: string): string {
    if (err instanceof ApiFailure) return err.hint ? `${err.message} ${err.hint}` : err.message;
    return fallback;
  }
}
