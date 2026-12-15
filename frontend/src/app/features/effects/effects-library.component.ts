import { Component, Input, OnDestroy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import {
  EFFECT_ACCEPT, EFFECT_CATEGORIES, EFFECT_SCOPES, EffectCategory, EffectClip, EffectKind, EffectScopeId, SfxLibraryEntry,
  effectCategoryIcon, effectCategoryLabel, effectScopeLabel,
} from '../../core/models/effects.models';
import { EffectsService } from '../../core/services/effects.service';
import { MediaToolsService } from '../../core/services/media-tools.service';
import { StatusService } from '../../core/services/status.service';
import { FileDropDirective } from '../../shared/file-drop.directive';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';

type EffectSortKey = 'favorites' | 'mostUsed' | 'name' | 'newest' | 'size';
import {
  drawReaction, findReactionPreset, generateReactionFile, REACTION_PRESETS, ReactionExpression, ReactionPreset,
  reactionsForScope,
} from './reaction-graphic';
import {
  drawStudioGraphic,
  generateStudioAnimatedClipFile,
  generateStudioGraphicFile,
  generateStudioSfxFile,
  STUDIO_GRAPHIC_TEMPLATES,
  STUDIO_SFX_PRESETS,
  STUDIO_VIDEO_PRESETS,
  StudioAnimatedClipId,
  StudioGraphicTemplateId,
  StudioSfxId,
  StudioThemeId,
} from './studio-effect-generators';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate } from '../../core/i18n/video.i18n';

/** The inline editor's working copy of one card. */
interface EffectDraft {
  id: string;
  name: string;
  description: string;
  category: EffectCategory;
  scopes: string;
  tags: string;
  isGreenScreen: boolean;
}

interface GeneratedBatchItem {
  file: File;
  name: string;
  description?: string;
  category: EffectCategory;
  tags: string[];
  scopes?: string[];
  isGreenScreen?: boolean;
}

/**
 * Effects & overlays: the user's own library of subscribe buttons, stingers, end screens,
 * lower thirds, sound effects, comedy/love reactions and green-screen clips. Uploaded once
 * here, then added to any video from the editor's media panel or auto-matched in comedy scripts.
 */
@Component({
  selector: 'app-effects-library',
  standalone: true,
  imports: [
    FormsModule,
    DecimalPipe,
    FileDropDirective,
    RouterLink,
    LoadingStateComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
  ],
  templateUrl: './effects-library.component.html',
  styleUrl: './effects-library.component.css',
})
export class EffectsLibraryComponent implements OnInit, OnDestroy {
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

  @Input() embedded = false;
  private readonly api = inject(EffectsService);
  private readonly media = inject(MediaToolsService);
  private readonly status = inject(StatusService);
  /**
   * Showing reactions (memes): /effects?show=reactions, which the old /memes address redirects to. It follows the
   * address, because a link to reactions from the effects page reuses this page instead of opening a new one.
   */
  readonly reactionsPage = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((q) => q.get('show') === 'reactions')),
    { initialValue: false },
  );

  readonly categories = EFFECT_CATEGORIES;
  readonly scopes = EFFECT_SCOPES;
  readonly accept = EFFECT_ACCEPT;
  categoryLabel(id: string): string {
    return this.trOr('studio.video.effects.cat.' + id, effectCategoryLabel(id as EffectCategory));
  }
  readonly categoryIcon = effectCategoryIcon;
  scopeLabel(id: string): string {
    const meta = this.scopes.find((x) => x.id === id);
    return meta ? `${meta.icon} ${this.trOr('studio.video.effects.scope.' + meta.id, meta.label)}` : effectScopeLabel(id);
  }

  readonly effects = signal<EffectClip[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly category = signal<EffectCategory | 'all'>(this.reactionsPage() ? 'Reaction' : 'all');
  readonly kind = signal<EffectKind | ''>('');
  readonly query = signal('');
  readonly favoritesOnly = signal(false);
  readonly selectedTag = signal<string>('');
  readonly selectedScope = signal<EffectScopeId | ''>('');
  readonly sortBy = signal<EffectSortKey>('favorites');
  readonly currentPage = signal(1);
  readonly pageSize = signal(16);

  // Collapsible creation/generator/upload studio panel (starts collapsed once effects exist)
  private initializedStudioCollapse = false;
  readonly showStudioPanel = signal(false);
  readonly quickTags = [
    'comedy', 'meme', 'reaction', 'love', 'laughing', 'roast', 'shock',
    'slapstick', 'honey-badger', 'khadi', 'bandook', 'climax', 'devotional',
  ] as const;

  readonly sfxLibrary = signal<SfxLibraryEntry[]>([]);
  readonly sfxGenre = signal<'all' | 'comedy' | 'devotional'>('all');
  readonly sfxImporting = signal(false);
  readonly sfxPreview = new Audio();
  readonly visibleSfx = computed(() => {
    const g = this.sfxGenre();
    return g === 'all' ? this.sfxLibrary() : this.sfxLibrary().filter((s) => s.genre === g);
  });

  /** Category for the next upload; empty lets the server file it by type. */
  readonly uploadCategory = signal<EffectCategory | ''>(this.reactionsPage() ? 'Reaction' : '');
  readonly uploadGreen = signal(false);
  readonly uploading = signal(false);
  readonly uploadDone = signal(0);
  readonly uploadTotal = signal(0);
  readonly uploadPercent = signal(0);
  readonly reactionPresets = REACTION_PRESETS;
  readonly graphicTemplates = STUDIO_GRAPHIC_TEMPLATES;
  readonly sfxPresets = STUDIO_SFX_PRESETS;
  readonly videoPresets = STUDIO_VIDEO_PRESETS;

  readonly generatorTab = signal<'graphics' | 'reactions' | 'audioVideo'>(
    this.reactionsPage() ? 'reactions' : 'graphics',
  );

  /** Switching between all effects and reactions in the address sets the filter, upload category and maker tab. */
  private readonly followAddress = effect(() => {
    const reactions = this.reactionsPage();
    untracked(() => {
      this.category.set(reactions ? 'Reaction' : 'all');
      this.uploadCategory.set(reactions ? 'Reaction' : '');
      this.generatorTab.set(reactions ? 'reactions' : 'graphics');
    });
  });

  readonly studioTemplate = signal<StudioGraphicTemplateId>('subscribe-pill');
  readonly studioTheme = signal<StudioThemeId>('royal-gold');
  readonly studioAspect = signal<'16:9' | '9:16'>('16:9');
  readonly studioTitle = signal('KESHAV STUDIO');
  readonly studioSubtitle = signal('Subscribe for 3D Comedy & Music');
  readonly studioPreview = signal<string | null>(null);
  readonly studioBusy = signal(false);
  readonly studioStatus = signal<string | null>(null);
  readonly studioError = signal<string | null>(null);
  readonly playingSfxId = signal<StudioSfxId | null>(null);
  private synthAudioUrl: string | null = null;

  // --- Reactions studio state
  readonly reactionScope = signal<EffectScopeId | 'all'>('all');
  readonly reactionExpression = signal<ReactionExpression>('love');
  readonly reactionName = signal(findReactionPreset('love').name);
  readonly reactionCaption = signal(findReactionPreset('love').defaultCaption);
  readonly reactionDescription = signal(findReactionPreset('love').description);
  readonly reactionScopes = signal<readonly EffectScopeId[]>([...findReactionPreset('love').scopes]);
  readonly reactionTags = signal(findReactionPreset('love').tags.join(', '));
  readonly reactionPreview = signal<string | null>(null);

  readonly scopedReactionPresets = computed(() => reactionsForScope(this.reactionScope()));

  readonly savedNamesLower = computed(() =>
    new Set(this.effects().map((e) => e.name.trim().toLowerCase())),
  );

  readonly missingInReactionScope = computed(() => {
    const saved = this.savedNamesLower();
    return this.scopedReactionPresets().filter((p) => !saved.has(p.name.toLowerCase()));
  });

  readonly missingAllReactions = computed(() => {
    const saved = this.savedNamesLower();
    return this.reactionPresets.filter((p) => !saved.has(p.name.toLowerCase()));
  });

  readonly activeReactionScopeLabel = computed(() => {
    const s = this.reactionScope();
    if (s === 'all') return this.tr('studio.video.effects.allReactions');
    const meta = this.scopes.find((x) => x.id === s);
    return meta ? `${meta.icon} ${this.trOr('studio.video.effects.scope.' + meta.id, meta.label)}` : effectScopeLabel(s);
  });

  readonly linkUrl = signal('');
  readonly linkType = signal<'platform' | 'file'>('platform');
  readonly linkRights = signal(false);
  readonly linkBusy = signal(false);
  readonly linkError = signal<string | null>(null);
  readonly linkNotice = signal<string | null>(null);

  /** The card whose video is playing, or whose sound is. One at a time. */
  readonly previewId = signal<string | null>(null);
  private audio: HTMLAudioElement | null = null;

  readonly draft = signal<EffectDraft | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);

  readonly counts = computed(() => {
    const map = new Map<string, number>();
    for (const e of this.effects()) map.set(e.category, (map.get(e.category) ?? 0) + 1);
    return map;
  });

  readonly reactionScopeCounts = computed(() => {
    const map = new Map<string, number>();
    for (const p of this.reactionPresets) {
      for (const s of p.scopes) map.set(s, (map.get(s) ?? 0) + 1);
    }
    return map;
  });

  /** Filtered & sorted effects list, computed client-side so chips, search & sort feel instant. */
  readonly visible = computed(() => {
    const cat = this.category();
    const kind = this.kind();
    const fav = this.favoritesOnly();
    const tag = this.selectedTag().trim().toLowerCase();
    const scope = this.selectedScope().trim().toLowerCase();
    const words = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sortKey = this.sortBy();

    const filtered = this.effects().filter((e) =>
      (cat === 'all' || e.category === cat)
      && (!kind || e.kind === kind)
      && (!fav || e.favorite)
      && (!tag || e.tags.some((t) => t.toLowerCase() === tag))
      && (!scope || (e.scopes ?? []).some((s) => s.toLowerCase() === scope))
      && words.every((w) =>
        e.name.toLowerCase().includes(w)
        || (e.description ?? '').toLowerCase().includes(w)
        || effectCategoryLabel(e.category).toLowerCase().includes(w)
        || (e.scopes ?? []).some((s) => s.toLowerCase().includes(w))
        || e.tags.some((t) => t.includes(w))));

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'mostUsed':
          return (b.useCount - a.useCount) || a.name.localeCompare(b.name);
        case 'name':
          return a.name.localeCompare(b.name);
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'size':
          return (b.sizeBytes - a.sizeBytes) || a.name.localeCompare(b.name);
        case 'favorites':
        default: {
          const favDiff = (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0);
          if (favDiff !== 0) return favDiff;
          const useDiff = b.useCount - a.useCount;
          if (useDiff !== 0) return useDiff;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      }
    });
  });

  readonly safePage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.visible().length / this.pageSize()));
    return Math.min(Math.max(1, this.currentPage()), pages);
  });

  readonly paginatedVisible = computed(() => {
    const list = this.visible();
    const start = (this.safePage() - 1) * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  readonly filtersActive = computed(() =>
    this.category() !== 'all'
    || !!this.kind()
    || this.favoritesOnly()
    || !!this.selectedTag()
    || !!this.selectedScope()
    || !!this.query().trim());

  ngOnInit(): void {
    this.makeStudioGraphicPreview();
    this.makeReaction();
    this.load();
    this.loadSfxLibrary();
  }

  ngOnDestroy(): void {
    this.stopAudio();
    this.sfxPreview.pause();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.api.list().subscribe({
      next: (list) => {
        this.effects.set(list);
        this.loading.set(false);
        if (!this.initializedStudioCollapse) {
          this.initializedStudioCollapse = true;
          this.showStudioPanel.set(list.length === 0);
        }
      },
      error: (err) => {
        this.loadError.set(this.errorText(err, this.tr('studio.video.effects.err.load')));
        this.loading.set(false);
      },
    });
  }

  setQuery(q: string): void {
    this.query.set(q);
    this.currentPage.set(1);
  }

  setKind(k: EffectKind | ''): void {
    this.kind.set(k);
    this.currentPage.set(1);
  }

  setSelectedScope(s: EffectScopeId | ''): void {
    this.selectedScope.set(s);
    this.currentPage.set(1);
  }

  setSelectedTag(t: string): void {
    this.selectedTag.set(t);
    this.currentPage.set(1);
  }

  setFavoritesOnly(val: boolean): void {
    this.favoritesOnly.set(val);
    this.currentPage.set(1);
  }

  setSortBy(s: EffectSortKey): void {
    this.sortBy.set(s);
    this.currentPage.set(1);
  }

  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  toggleStudioPanel(): void {
    this.showStudioPanel.update((v) => !v);
  }

  clearFilters(): void {
    this.category.set('all');
    this.kind.set('');
    this.favoritesOnly.set(false);
    this.selectedTag.set('');
    this.selectedScope.set('');
    this.query.set('');
    this.currentPage.set(1);
  }

  loadSfxLibrary(): void {
    this.api.getSfxLibrary().subscribe({
      next: (items) => this.sfxLibrary.set(items ?? []),
      error: () => { /* optional built-in pack */ },
    });
  }

  previewPackSfx(item: SfxLibraryEntry): void {
    this.sfxPreview.pause();
    this.sfxPreview.src = this.api.sfxAssetUrl(item.url);
    this.sfxPreview.currentTime = 0;
    void this.sfxPreview.play();
  }

  importSfx(req: { id?: string; genre?: string }): void {
    if (this.sfxImporting()) return;
    this.sfxImporting.set(true);
    this.api.importSfxPack(req).subscribe({
      next: (res) => {
        this.sfxImporting.set(false);
        this.status.notify([
          res.imported > 0
            ? this.tr('studio.video.effects.sfx.added', { n: res.imported, skipped: res.skipped })
            : this.tr('studio.video.effects.sfx.allPresent'),
        ]);
        this.load();
      },
      error: (err) => {
        this.sfxImporting.set(false);
        this.status.notify([this.errorText(err, this.tr('studio.video.effects.sfx.failed'))]);
      },
    });
  }

  selectCategory(category: EffectCategory | 'all'): void {
    this.category.set(category);
    this.uploadCategory.set(category === 'all' ? '' : category);
    this.currentPage.set(1);
  }

  isPresetSaved(preset: ReactionPreset): boolean {
    return this.savedNamesLower().has(preset.name.toLowerCase());
  }

  // ---------------------------------------------------------------- upload

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.uploadFiles(files);
  }

  /** One at a time, so a long video doesn't starve the rest and each failure names its file. */
  uploadFiles(files: File[], category = this.uploadCategory(), green = this.uploadGreen()): void {
    if (files.length === 0 || this.uploading()) return;
    this.uploading.set(true);
    this.uploadDone.set(0);
    this.uploadTotal.set(files.length);

    const failures: string[] = [];
    const next = (index: number): void => {
      if (index >= files.length) {
        this.uploading.set(false);
        this.uploadPercent.set(0);
        const added = files.length - failures.length;
        this.status.notify([
          ...(added > 0 ? [this.tr('studio.video.effects.added', { n: added })] : []),
          ...failures,
        ]);
        return;
      }
      this.uploadPercent.set(0);
      this.api.upload({
        file: files[index],
        category: category || null,
        isGreenScreen: green,
      }, (p) => this.uploadPercent.set(p)).subscribe({
        next: (effect) => {
          this.effects.update((list) => [effect, ...list.filter((e) => e.id !== effect.id)]);
          this.uploadDone.update((n) => n + 1);
          next(index + 1);
        },
        error: (err) => {
          failures.push(`${files[index].name}: ${this.errorText(err, 'could not be added.')}`);
          this.uploadDone.update((n) => n + 1);
          next(index + 1);
        },
      });
    };
    next(0);
  }

  // ---------------------------------------------------------------- reactions builder & packs

  selectReactionScope(scope: EffectScopeId | 'all'): void {
    this.reactionScope.set(scope);
    const list = reactionsForScope(scope);
    if (list.length > 0 && !list.some((p) => p.id === this.reactionExpression())) {
      this.updateReactionExpression(list[0].id);
    }
  }

  updateReactionExpression(value: ReactionExpression): void {
    const preset = findReactionPreset(value);
    this.reactionExpression.set(preset.id);
    this.reactionName.set(preset.name);
    this.reactionCaption.set(preset.defaultCaption);
    this.reactionDescription.set(preset.description);
    this.reactionScopes.set([...preset.scopes]);
    this.reactionTags.set(preset.tags.join(', '));
    this.makeReaction();
  }

  updateReactionCaption(value: string): void {
    this.reactionCaption.set(value);
    this.reactionPreview.set(null);
  }

  toggleReactionScope(scope: EffectScopeId): void {
    const current = this.reactionScopes();
    if (current.includes(scope)) {
      this.reactionScopes.set(current.filter((s) => s !== scope));
    } else if (current.length < 8) {
      this.reactionScopes.set([...current, scope]);
    }
  }

  makeReaction(): void {
    try {
      const canvas = document.createElement('canvas');
      drawReaction(canvas, this.reactionExpression(), this.reactionCaption());
      const preview = canvas.toDataURL('image/png');
      if (!preview.startsWith('data:image/png;base64,')) throw new Error('PNG encoding failed.');
      this.reactionPreview.set(preview);
    } catch (error) {
      this.reactionPreview.set(null);
      this.status.notify([this.errorText(error, this.tr('studio.video.effects.err.reactionGraphic'))]);
    }
  }

  saveReaction(): void {
    const preview = this.reactionPreview();
    if (!preview || this.uploading() || this.studioBusy()) return;
    try {
      const preset = findReactionPreset(this.reactionExpression());
      const bytes = Uint8Array.from(atob(preview.split(',')[1]), (character) => character.charCodeAt(0));
      const file = new File([bytes], `reaction-${preset.id}.png`, { type: 'image/png' });
      const name = this.reactionName().trim().slice(0, 80) || preset.name;
      const description = this.reactionDescription().trim().slice(0, 240) || preset.description;
      const tags = this.parseCsvList(this.reactionTags(), 12);
      const scopes = this.reactionScopes().length ? [...this.reactionScopes()] : [...preset.scopes];
      void this.uploadGeneratedBatch([{
        file,
        name,
        description,
        category: 'Reaction',
        tags: tags.length ? tags : [...preset.tags],
        scopes,
      }]);
    } catch (error) {
      this.status.notify([this.errorText(error, this.tr('studio.video.effects.err.reactionUpload'))]);
    }
  }

  async quickSaveReactionPreset(preset: ReactionPreset): Promise<void> {
    if (this.uploading() || this.studioBusy()) return;
    try {
      const file = generateReactionFile(preset.id, preset.defaultCaption);
      await this.uploadGeneratedBatch([{
        file,
        name: preset.name,
        description: preset.description,
        category: 'Reaction',
        tags: [...preset.tags],
        scopes: [...preset.scopes],
      }]);
    } catch (error) {
      this.status.notify([this.errorText(error, this.tr('studio.video.effects.err.generate', { name: preset.name }))]);
    }
  }

  async installReactionPack(presets: readonly ReactionPreset[] = this.scopedReactionPresets()): Promise<void> {
    if (this.uploading() || this.studioBusy()) return;
    const saved = this.savedNamesLower();
    const missing = presets.filter((p) => !saved.has(p.name.toLowerCase()));
    if (missing.length === 0) {
      this.studioStatus.set(this.tr('studio.video.effects.reactions.allSaved'));
      this.status.notify([this.tr('studio.video.effects.reactions.allIn')]);
      return;
    }

    this.studioBusy.set(true);
    this.studioError.set(null);
    this.studioStatus.set(this.tr('studio.video.effects.reactions.generating', { n: missing.length }));
    try {
      const items: GeneratedBatchItem[] = missing.map((preset) => ({
        file: generateReactionFile(preset.id, preset.defaultCaption),
        name: preset.name,
        description: preset.description,
        category: 'Reaction',
        tags: [...preset.tags],
        scopes: [...preset.scopes],
      }));
      await this.uploadGeneratedBatch(items);
    } catch (error) {
      this.studioBusy.set(false);
      this.studioError.set(this.errorText(error, this.tr('studio.video.effects.err.reactionsPack')));
    }
  }

  // ---------------------------------------------------------------- studio effect generators

  makeStudioGraphicPreview(): void {
    try {
      const canvas = document.createElement('canvas');
      drawStudioGraphic(canvas, {
        template: this.studioTemplate(),
        theme: this.studioTheme(),
        title: this.studioTitle(),
        subtitle: this.studioSubtitle(),
        aspect: this.studioAspect(),
      });
      this.studioPreview.set(canvas.toDataURL('image/png'));
    } catch (err) {
      this.studioPreview.set(null);
      this.status.notify([this.errorText(err, this.tr('studio.video.effects.err.preview'))]);
    }
  }

  async saveStudioGraphic(): Promise<void> {
    if (this.studioBusy()) return;
    const tpl = this.studioTemplate();
    const meta = this.graphicTemplates.find((t) => t.id === tpl)!;
    const file = await generateStudioGraphicFile({
      template: tpl,
      theme: this.studioTheme(),
      title: this.studioTitle(),
      subtitle: this.studioSubtitle(),
      aspect: this.studioAspect(),
    });
    await this.uploadGeneratedBatch([{
      file,
      name: `${meta.label.replace(/^[^a-zA-Z0-9]+/, '').trim()} (${this.studioTheme()})`.slice(0, 80),
      description: meta.description,
      category: meta.category,
      tags: [...meta.tags, this.studioTheme()],
      scopes: [...meta.scopes],
    }]);
  }

  previewSfx(id: StudioSfxId): void {
    this.stopAudio();
    const file = generateStudioSfxFile(id);
    if (this.synthAudioUrl) URL.revokeObjectURL(this.synthAudioUrl);
    this.synthAudioUrl = URL.createObjectURL(file);
    const audio = new Audio(this.synthAudioUrl);
    audio.onended = () => this.playingSfxId.set(null);
    audio.onerror = () => this.playingSfxId.set(null);
    this.audio = audio;
    this.playingSfxId.set(id);
    void audio.play().catch(() => this.playingSfxId.set(null));
  }

  async saveSfx(id: StudioSfxId): Promise<void> {
    if (this.studioBusy()) return;
    const meta = this.sfxPresets.find((s) => s.id === id)!;
    await this.uploadGeneratedBatch([{
      file: generateStudioSfxFile(id),
      name: meta.name,
      description: meta.description,
      category: 'SoundEffect',
      tags: [...meta.tags, 'sfx'],
      scopes: [...meta.scopes],
    }]);
  }

  async saveAllSfx(): Promise<void> {
    if (this.studioBusy()) return;
    const saved = this.savedNamesLower();
    const items = this.sfxPresets
      .filter((meta) => !saved.has(meta.name.toLowerCase()))
      .map((meta) => ({
        file: generateStudioSfxFile(meta.id),
        name: meta.name,
        description: meta.description,
        category: 'SoundEffect' as EffectCategory,
        tags: [...meta.tags, 'sfx'],
        scopes: [...meta.scopes],
      }));
    if (items.length === 0) {
      this.studioStatus.set(this.tr('studio.video.effects.sfx.allSynth'));
      return;
    }
    await this.uploadGeneratedBatch(items);
  }

  async saveAnimatedClip(id: StudioAnimatedClipId): Promise<void> {
    if (this.studioBusy()) return;
    const meta = this.videoPresets.find((v) => v.id === id)!;
    this.studioBusy.set(true);
    this.studioStatus.set(this.tr('studio.video.effects.webm.rendering', { name: meta.name, sec: meta.durationSec }));
    try {
      const file = await generateStudioAnimatedClipFile(id, this.studioTheme(), this.studioTitle());
      await this.uploadGeneratedBatch([{
        file,
        name: meta.name,
        description: meta.description,
        category: meta.category,
        tags: [...meta.tags, this.studioTheme()],
        scopes: [...meta.scopes],
        isGreenScreen: meta.isGreenScreen,
      }]);
    } catch (err) {
      this.status.notify([this.errorText(err, this.tr('studio.video.effects.err.webm'))]);
      this.studioBusy.set(false);
      this.studioStatus.set(null);
    }
  }

  async installStarterPack(): Promise<void> {
    if (this.studioBusy()) return;
    if (this.reactionsPage()) {
      await this.installReactionPack(this.reactionPresets);
      return;
    }
    this.studioBusy.set(true);
    this.studioStatus.set(this.tr('studio.video.effects.building8'));
    try {
      const graphicIds: StudioGraphicTemplateId[] = ['subscribe-pill', 'lower-third', 'palace-frame', 'cinema-vignette', 'end-screen'];
      const items: GeneratedBatchItem[] = [];
      for (const gid of graphicIds) {
        const meta = this.graphicTemplates.find((t) => t.id === gid)!;
        const file = await generateStudioGraphicFile({
          template: gid,
          theme: this.studioTheme(),
          title: this.studioTitle(),
          subtitle: this.studioSubtitle(),
          aspect: this.studioAspect(),
        });
        items.push({
          file,
          name: meta.label.replace(/^[^a-zA-Z0-9]+/, '').trim().slice(0, 80),
          description: meta.description,
          category: meta.category,
          tags: [...meta.tags, this.studioTheme()],
          scopes: [...meta.scopes],
        });
      }
      for (const sid of ['boing', 'whoosh', 'tabla-taal'] as StudioSfxId[]) {
        const meta = this.sfxPresets.find((s) => s.id === sid)!;
        items.push({
          file: generateStudioSfxFile(sid),
          name: meta.name,
          description: meta.description,
          category: 'SoundEffect',
          tags: [...meta.tags, 'sfx'],
          scopes: [...meta.scopes],
        });
      }
      await this.uploadGeneratedBatch(items);
    } finally {
      this.studioBusy.set(false);
    }
  }

  private async uploadGeneratedBatch(items: readonly GeneratedBatchItem[]): Promise<void> {
    if (items.length === 0) return;
    this.studioBusy.set(true);
    this.studioError.set(null);
    let added = 0;
    const errors: string[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      this.studioStatus.set(this.tr('studio.video.effects.uploadingItem', { i: i + 1, n: items.length, name: item.name }));
      try {
        const effect = await firstValueFrom(this.api.upload({
          file: item.file,
          name: item.name,
          description: item.description,
          category: item.category,
          tags: item.tags,
          scopes: item.scopes,
          isGreenScreen: !!item.isGreenScreen,
        }));
        this.effects.update((list) => [effect, ...list.filter((e) => e.id !== effect.id)]);
        added++;
      } catch (err) {
        errors.push(`${item.name}: ${this.errorText(err, this.tr('studio.video.effects.err.uploadFailed'))}`);
      }
    }
    this.studioBusy.set(false);
    this.studioStatus.set(added > 0 ? this.tr('studio.video.effects.addedBang', { n: added }) : null);
    this.studioError.set(errors.length > 0 ? errors.join(' · ') : null);
    this.status.notify([
      ...(added > 0 ? [this.tr('studio.video.effects.addedStudio', { n: added })] : []),
      ...errors,
    ]);
  }

  async importLink(): Promise<void> {
    if (this.linkBusy() || !this.linkRights()) return;
    this.linkError.set(null);
    this.linkNotice.set(null);
    this.linkBusy.set(true);
    try {
      let url: URL;
      try {
        url = new URL(this.linkUrl().trim());
      } catch {
        throw new Error(this.tr('studio.video.effects.link.invalid'));
      }
      if (url.protocol !== 'https:' || url.username || url.password)
        throw new Error(this.tr('studio.video.effects.link.creds'));

      let file: File;
      if (this.linkType() === 'platform') {
        const download = await firstValueFrom(this.media.downloadMedia({ url: url.href, format: 'mp4', resolution: 'best' }));
        if (download.fileSizeBytes > 200 * 1024 * 1024) throw new Error(this.tr('studio.video.effects.link.videoMax'));
        const blob = await firstValueFrom(this.media.fetchFile(download.streamUrl));
        file = new File([blob], download.fileName, { type: download.mimeType });
      } else {
        const response = await fetch(url.href, { credentials: 'omit', redirect: 'follow' });
        if (!response.ok) throw new Error(this.tr('studio.video.effects.link.http', { status: response.status }));
        const max = 200 * 1024 * 1024;
        if (Number(response.headers.get('content-length')) > max) throw new Error(this.tr('studio.video.effects.link.fileMax'));
        if (!response.body) throw new Error(this.tr('studio.video.effects.link.noFile'));
        const reader = response.body.getReader();
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let size = 0;
        try {
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            size += part.value.byteLength;
            if (size > max) { await reader.cancel(); throw new Error(this.tr('studio.video.effects.link.fileMax')); }
            chunks.push(part.value);
          }
        } finally {
          reader.releaseLock();
        }
        const name = decodeURIComponent(url.pathname.split('/').pop() || 'effect');
        file = new File(chunks, name, { type: response.headers.get('content-type')?.split(';')[0] ?? '' });
      }

      const effect = await firstValueFrom(this.api.upload({ file, category: this.uploadCategory() || null }));
      this.effects.update((list) => [effect, ...list.filter((item) => item.id !== effect.id)]);
      this.linkNotice.set(this.tr('studio.video.effects.link.added', { name: effect.name }));
      this.linkUrl.set('');
    } catch (error: unknown) {
      this.linkError.set(error instanceof ApiFailure ? this.errorText(error, this.tr('studio.video.effects.link.importFailed'))
        : error instanceof TypeError ? this.tr('studio.video.effects.link.cors')
        : error instanceof Error ? error.message : this.tr('studio.video.effects.link.failed'));
    } finally {
      this.linkBusy.set(false);
    }
  }

  // ---------------------------------------------------------------- preview

  thumbUrl(effect: EffectClip): string | null {
    return this.api.thumbnailUrl(effect);
  }

  contentUrl(effect: EffectClip): string {
    return this.api.contentUrl(effect.id);
  }

  /** Hover starts a video preview; a tap does too on touch screens, where there is no hover. */
  startPreview(effect: EffectClip): void {
    if (effect.kind === 'Video') this.previewId.set(effect.id);
  }

  stopPreview(effect: EffectClip): void {
    if (effect.kind === 'Video' && this.previewId() === effect.id) this.previewId.set(null);
  }

  togglePreview(effect: EffectClip): void {
    if (effect.kind === 'Audio') {
      this.toggleAudio(effect);
      return;
    }
    if (effect.kind === 'Video') this.previewId.set(this.previewId() === effect.id ? null : effect.id);
  }

  toggleAudio(effect: EffectClip, event?: Event): void {
    event?.stopPropagation();
    if (this.previewId() === effect.id) {
      this.stopAudio();
      return;
    }
    this.stopAudio();
    const audio = new Audio(this.contentUrl(effect));
    audio.onended = () => this.previewId.set(null);
    audio.onerror = () => this.previewId.set(null);
    audio.play().catch(() => this.previewId.set(null));
    this.audio = audio;
    this.previewId.set(effect.id);
  }

  private stopAudio(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }
    if (this.synthAudioUrl) {
      URL.revokeObjectURL(this.synthAudioUrl);
      this.synthAudioUrl = null;
    }
    this.playingSfxId.set(null);
    this.previewId.set(null);
  }

  // ---------------------------------------------------------------- edit

  toggleFavorite(effect: EffectClip): void {
    this.save(effect.id, { favorite: !effect.favorite });
  }

  startEdit(effect: EffectClip): void {
    this.confirmDeleteId.set(null);
    this.draft.set({
      id: effect.id,
      name: effect.name,
      description: effect.description ?? '',
      category: effect.category,
      scopes: (effect.scopes ?? []).join(', '),
      tags: effect.tags.join(', '),
      isGreenScreen: effect.isGreenScreen,
    });
  }

  patchDraft(patch: Partial<EffectDraft>): void {
    const d = this.draft();
    if (d) this.draft.set({ ...d, ...patch });
  }

  toggleDraftScope(scope: EffectScopeId): void {
    const d = this.draft();
    if (!d) return;
    const list = this.parseCsvList(d.scopes, 8);
    const next = list.includes(scope)
      ? list.filter((s) => s !== scope)
      : list.length < 8 ? [...list, scope] : list;
    this.draft.set({ ...d, scopes: next.join(', ') });
  }

  draftHasScope(scope: EffectScopeId): boolean {
    const d = this.draft();
    return !!d && this.parseCsvList(d.scopes, 8).includes(scope);
  }

  saveDraft(): void {
    const d = this.draft();
    if (!d) return;
    const tags = this.parseCsvList(d.tags, 12);
    const scopes = this.parseCsvList(d.scopes, 8);
    this.save(
      d.id,
      { name: d.name, description: d.description, category: d.category, tags, scopes, isGreenScreen: d.isGreenScreen },
      () => this.draft.set(null),
    );
  }

  private save(id: string, body: Parameters<EffectsService['update']>[1], done?: () => void): void {
    this.busyId.set(id);
    this.api.update(id, body).subscribe({
      next: (updated) => {
        this.effects.update((list) => list.map((e) => (e.id === id ? updated : e)));
        this.busyId.set(null);
        done?.();
      },
      error: (err) => {
        this.busyId.set(null);
        this.status.notify([this.errorText(err, this.tr('studio.video.effects.err.save'))]);
      },
    });
  }

  remove(effect: EffectClip): void {
    this.busyId.set(effect.id);
    this.api.delete(effect.id).subscribe({
      next: () => {
        if (this.previewId() === effect.id) this.stopAudio();
        this.effects.update((list) => list.filter((e) => e.id !== effect.id));
        this.confirmDeleteId.set(null);
        this.busyId.set(null);
      },
      error: (err) => {
        this.busyId.set(null);
        this.status.notify([this.errorText(err, this.tr('studio.video.effects.err.delete'))]);
      },
    });
  }

  sizeLabel(bytes: number): string {
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  private parseCsvList(raw: string, max: number): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const part of raw.split(',')) {
      const cleaned = part.trim().replace(/^#/, '').toLowerCase();
      if (!cleaned || seen.has(cleaned)) continue;
      seen.add(cleaned);
      out.push(cleaned);
      if (out.length >= max) break;
    }
    return out;
  }

  private errorText(err: unknown, fallback: string): string {
    if (err instanceof ApiFailure) return err.hint ? `${err.message} ${err.hint}` : err.message;
    return fallback;
  }
}
