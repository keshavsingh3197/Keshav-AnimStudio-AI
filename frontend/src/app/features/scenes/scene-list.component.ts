import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError } from 'rxjs';

import { BACKGROUND_EFFECTS, Scene, TRANSITIONS } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate } from '../../core/i18n/video.i18n';

export type SceneFilterChipId = 'all' | 'audio' | 'nobg' | 'dialogue' | 'motion' | 'marked';
export type SceneSortKey = 'sceneNumber' | 'duration' | 'title';

interface SceneSearchMeta {
  dialogueText: string;
  speakers: string[];
  captions: { text: string; speaker: string | null }[];
}

/**
 * The running order. Everything here is about the sequence - what plays, in what order,
 * for how long. Supports both visual Storyboard Cards and compact Table views, with
 * drag-and-drop reordering, deep search/filtering, pagination, workflow marking,
 * 1-click scene duplication, and batch polish.
 */
@Component({
  selector: 'app-scene-list',
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    LoadingStateComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
  ],
  templateUrl: './scene-list.component.html',
  styleUrl: './scene-list.component.css',
})
export class SceneListComponent {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }

  private readonly api = inject(ApiService);

  readonly store = inject(ProjectStore);
  readonly status = inject(StatusService);
  readonly marks = inject(UiMarksService);

  readonly confirming = signal<string | null>(null);
  readonly showBatchPanel = signal<boolean>(false);

  // View mode, search, filter, sort & pagination
  readonly viewMode = signal<'storyboard' | 'table'>('storyboard');
  readonly searchQuery = signal<string>('');
  readonly filterType = signal<SceneFilterChipId>('all');
  readonly sortBy = signal<SceneSortKey>('sceneNumber');
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(12);

  // Quick Jump to Scene #
  jumpSceneInput = '';
  readonly highlightedSceneId = signal<string | null>(null);

  // Enriched scene search index (dialogue & speakers from timeline)
  private readonly sceneSearchIndex = signal<ReadonlyMap<string, SceneSearchMeta>>(new Map());
  private lastIndexedKey = '';

  // Drag-and-drop state
  readonly draggedSceneId = signal<string | null>(null);
  readonly dragOverSceneId = signal<string | null>(null);

  readonly effects = BACKGROUND_EFFECTS;
  readonly transitions = TRANSITIONS;

  readonly sortOptions = computed<readonly UiSortOption[]>(() => this.sortOptionKeys.map((o) => ({ ...o, label: this.tr(o.label) })));
  private readonly sortOptionKeys: readonly UiSortOption[] = [
    { value: 'sceneNumber', label: 'studio.video.sceneList.sort.number' },
    { value: 'duration', label: 'studio.video.sceneList.sort.duration' },
    { value: 'title', label: 'studio.video.sceneList.sort.title' },
  ];

  newTitle = '';
  newDuration = 5;
  bulkBackgroundId = '';
  bulkAudioId = '';
  bulkEffect = 'ZoomIn';
  bulkTransition = 'Fade';
  bulkTransitionDuration = 0.5;

  constructor() {
    effect(() => {
      const pid = this.store.projectId();
      const scenes = this.store.scenes();
      if (!pid || scenes.length === 0) {
        this.sceneSearchIndex.set(new Map());
        this.lastIndexedKey = '';
        return;
      }
      const key = `${pid}:${scenes.length}:${scenes.reduce((n, s) => n + s.dialogueLines, 0)}`;
      if (key === this.lastIndexedKey) return;
      this.lastIndexedKey = key;

      this.api.sceneTimeline(pid).subscribe({
        next: (timeline) => {
          if (this.store.projectId() !== pid) return;
          const map = new Map<string, SceneSearchMeta>();
          for (const ts of timeline.scenes) {
            const captions = ts.captions ?? [];
            const speakers = Array.from(
              new Set(captions.map((c) => c.speaker?.trim()).filter((v): v is string => !!v)),
            );
            const dialogueText = captions.map((c) => c.text).join(' ').toLowerCase();
            map.set(ts.sceneId, { dialogueText, speakers, captions });
          }
          this.sceneSearchIndex.set(map);
        },
        error: () => {},
      });
    });
  }

  readonly totalDurationSeconds = computed(() =>
    this.store.scenes().reduce((sum, s) => sum + (s.durationSeconds || 0), 0)
  );

  readonly totalDurationFormatted = computed(() => {
    const total = Math.round(this.totalDurationSeconds());
    if (total <= 0) return '0s';
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  });

  readonly totalDialogueLines = computed(() =>
    this.store.scenes().reduce((sum, s) => sum + (s.dialogueLines || 0), 0)
  );

  readonly scenesWithMotion = computed(() =>
    this.store.scenes().filter((s) => s.backgroundEffect && s.backgroundEffect !== 'None').length
  );

  readonly scenesWithAudioCount = computed(() =>
    this.store.scenes().filter((s) => !!s.audioAssetId).length
  );

  readonly scenesWithDialogueCount = computed(() =>
    this.store.scenes().filter((s) => s.dialogueLines > 0).length
  );

  readonly markedScenesCount = computed(() =>
    this.store.scenes().filter((s) => this.marks.hasAnyMark('scenes', s.id)).length
  );

  readonly filterChips = computed<readonly UiFilterChip[]>(() => {
    const all = this.store.scenes();
    return [
      { id: 'all', label: this.tr('studio.video.sceneList.chip.all'), count: all.length },
      { id: 'audio', label: this.tr('studio.video.sceneList.chip.audio'), count: this.scenesWithAudioCount(), tone: 'ok' },
      { id: 'nobg', label: this.tr('studio.video.sceneList.chip.noArt'), count: this.store.scenesMissingBackground().length, tone: 'warn' },
      { id: 'dialogue', label: this.tr('studio.video.sceneList.chip.dialogue'), count: this.scenesWithDialogueCount(), tone: 'brand' },
      { id: 'motion', label: this.tr('studio.video.sceneList.chip.motion'), count: this.scenesWithMotion(), tone: 'ok' },
      { id: 'marked', label: this.tr('studio.video.sceneList.chip.marked'), count: this.markedScenesCount(), tone: 'warn', icon: '★' },
    ];
  });

  readonly hasActiveFilters = computed(() =>
    this.searchQuery().trim().length > 0 || this.filterType() !== 'all'
  );

  readonly filteredScenes = computed(() => {
    const all = this.store.scenes();
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.filterType();
    const index = this.sceneSearchIndex();
    const sortKey = this.sortBy();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    const matched = all.filter((scene) => {
      if (filter === 'audio' && !scene.audioAssetId) return false;
      if (filter === 'nobg' && scene.backgroundAssetId) return false;
      if (filter === 'dialogue' && scene.dialogueLines === 0) return false;
      if (filter === 'motion' && (!scene.backgroundEffect || scene.backgroundEffect === 'None')) return false;
      if (filter === 'marked' && !this.marks.hasAnyMark('scenes', scene.id)) return false;

      if (query.length > 0) {
        const titleMatch = (scene.title ?? '').toLowerCase().includes(query);
        const numMatch =
          `scene ${scene.sceneNumber}`.includes(query) ||
          `#${scene.sceneNumber}`.includes(query) ||
          `${scene.sceneNumber}` === query;
        const bgName = (this.store.assetName(scene.backgroundAssetId) ?? '').toLowerCase();
        const audioName = (this.store.assetName(scene.audioAssetId) ?? '').toLowerCase();
        const assetMatch = bgName.includes(query) || audioName.includes(query);
        const meta = index.get(scene.id);
        const dialogueMatch = meta ? meta.dialogueText.includes(query) : false;
        const speakerMatch = meta
          ? meta.speakers.some((sp) => sp.toLowerCase().includes(query))
          : false;
        const effectMatch = (scene.backgroundEffect ?? '').toLowerCase().includes(query);
        if (!titleMatch && !numMatch && !assetMatch && !dialogueMatch && !speakerMatch && !effectMatch) {
          return false;
        }
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'duration') {
        cmp = (a.durationSeconds || 0) - (b.durationSeconds || 0);
      } else if (sortKey === 'title') {
        cmp = (a.title || `Scene ${a.sceneNumber}`).localeCompare(b.title || `Scene ${b.sceneNumber}`);
      } else {
        cmp = a.sceneNumber - b.sceneNumber;
      }
      if (cmp === 0) cmp = a.sceneNumber - b.sceneNumber;
      return cmp * dir;
    });
  });

  readonly safePage = computed(() => {
    const totalPages = Math.max(1, Math.ceil(this.filteredScenes().length / this.pageSize()));
    return Math.min(Math.max(1, this.currentPage()), totalPages);
  });

  readonly paginatedScenes = computed(() => {
    const list = this.filteredScenes();
    const start = (this.safePage() - 1) * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  matchedSnippet(sceneId: string): string | null {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return null;
    const meta = this.sceneSearchIndex().get(sceneId);
    if (!meta) return null;
    const hit = meta.captions.find(
      (c) => c.text.toLowerCase().includes(q) || (c.speaker ?? '').toLowerCase().includes(q),
    );
    if (!hit) return null;
    const prefix = hit.speaker ? `${hit.speaker}: ` : '';
    const full = `${prefix}${hit.text}`;
    return full.length > 96 ? `${full.slice(0, 93)}…` : full;
  }

  onSearchChange(q: string): void {
    this.searchQuery.set(q);
    this.currentPage.set(1);
  }

  onChipChange(chipId: string): void {
    this.filterType.set(chipId as SceneFilterChipId);
    this.currentPage.set(1);
  }

  onSortChange(sort: string): void {
    this.sortBy.set(sort as SceneSortKey);
    this.currentPage.set(1);
  }

  onSortDirChange(dir: 'asc' | 'desc'): void {
    this.sortDir.set(dir);
    this.currentPage.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.filterType.set('all');
    this.currentPage.set(1);
  }

  jumpToSceneNumber(): void {
    const raw = parseInt(this.jumpSceneInput.trim().replace(/^#/, ''), 10);
    if (!Number.isFinite(raw) || raw < 1) return;

    const target = this.store.scenes().find((s) => s.sceneNumber === raw);
    if (!target) {
      this.status.showNotice(this.tr('studio.video.sceneList.notFound', { n: raw }));
      return;
    }

    let list = this.filteredScenes();
    let idx = list.findIndex((s) => s.id === target.id);
    if (idx < 0) {
      this.clearFilters();
      this.sortBy.set('sceneNumber');
      this.sortDir.set('asc');
      list = this.filteredScenes();
      idx = list.findIndex((s) => s.id === target.id);
    }

    if (idx >= 0) {
      const targetPage = Math.floor(idx / this.pageSize()) + 1;
      this.currentPage.set(targetPage);
      this.highlightedSceneId.set(target.id);
      setTimeout(() => {
        const el = document.getElementById(`scene-item-${target.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
      setTimeout(() => {
        if (this.highlightedSceneId() === target.id) {
          this.highlightedSceneId.set(null);
        }
      }, 2600);
    }
    this.jumpSceneInput = '';
  }

  isFirstScene(scene: Scene): boolean {
    const all = this.store.scenes();
    return all.length === 0 || all[0].id === scene.id;
  }

  isLastScene(scene: Scene): boolean {
    const all = this.store.scenes();
    return all.length === 0 || all[all.length - 1].id === scene.id;
  }

  subtitlesUrl(): string | null {
    const pid = this.store.projectId();
    return pid ? this.api.subtitlesUrl(pid) : null;
  }

  add(): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    const last = this.store.scenes().at(-1);

    this.status.run(
      this.api.createScene(projectId, {
        title: this.newTitle.trim() || undefined,
        durationSeconds: this.newDuration,
        afterSceneId: last?.id,
      }),
      () => {
        this.newTitle = '';
        this.store.refreshScenes();
      }
    );
  }

  duplicate(scene: Scene): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    this.status.run(
      this.api.duplicateScene(scene.id).pipe(
        catchError(() => {
          return this.api.createScene(projectId, {
            title: scene.title ? `${scene.title} (Copy)` : 'Untitled scene (Copy)',
            durationSeconds: scene.durationSeconds,
            backgroundAssetId: scene.backgroundAssetId ?? undefined,
            afterSceneId: scene.id,
          });
        })
      ),
      () => {
        this.store.refreshScenes();
      }
    );
  }

  remove(sceneId: string): void {
    this.status.run(this.api.deleteScene(sceneId), () => {
      this.confirming.set(null);
      this.store.refreshScenes();
    });
  }

  move(scene: Scene, delta: number): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    const ids = this.store.scenes().map((s) => s.id);
    const from = ids.indexOf(scene.id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return;

    ids.splice(to, 0, ...ids.splice(from, 1));

    this.status.run(
      this.api.reorderScenes(projectId, ids), (list) => this.store.scenes.set(list));
  }

  onDragStart(event: DragEvent, scene: Scene): void {
    this.draggedSceneId.set(scene.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', scene.id);
    }
  }

  onDragOver(event: DragEvent, scene: Scene): void {
    event.preventDefault();
    if (this.draggedSceneId() && this.draggedSceneId() !== scene.id) {
      this.dragOverSceneId.set(scene.id);
    }
  }

  onDragEnd(): void {
    this.draggedSceneId.set(null);
    this.dragOverSceneId.set(null);
  }

  onDrop(event: DragEvent, targetScene: Scene): void {
    event.preventDefault();
    const projectId = this.store.projectId();
    const sourceId = this.draggedSceneId();
    this.draggedSceneId.set(null);
    this.dragOverSceneId.set(null);

    if (!projectId || !sourceId || sourceId === targetScene.id) return;

    const ids = this.store.scenes().map((s) => s.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetScene.id);
    if (from < 0 || to < 0) return;

    ids.splice(to, 0, ...ids.splice(from, 1));
    this.status.run(
      this.api.reorderScenes(projectId, ids),
      (list) => this.store.scenes.set(list)
    );
  }

  applyBackgroundToAll(): void {
    const projectId = this.store.projectId();
    if (!projectId || !this.bulkBackgroundId) return;

    this.status.run(
      this.api.setAllBackgrounds(projectId, this.bulkBackgroundId),
      () => this.store.refreshScenes());
  }

  applyAudioToAll(): void {
    const projectId = this.store.projectId();
    if (!projectId || !this.bulkAudioId) return;

    this.status.run(this.api.setAllAudio(projectId, this.bulkAudioId), (count) => {
      this.store.refreshScenes();

      if (count === 0) {
        this.status.notify([
          this.tr('studio.video.sceneList.noTimedWindow'),
          
        ]);
      }
    });
  }

  applyStyleToAll(): void {
    const projectId = this.store.projectId();
    if (!projectId) return;

    this.status.run(
      this.api.setAllSceneStyles(projectId, {
        backgroundEffect: this.bulkEffect,
        transition: this.bulkTransition,
        transitionDurationSeconds: this.bulkTransition === 'None' ? 0 : this.bulkTransitionDuration,
      }),
      (count) => {
        this.store.refreshScenes();
        this.status.notify([this.tr('studio.video.sceneList.bulkUpdated', { count })]);
      }
    );
  }

  autoPolishStoryboard(): void {
    const projectId = this.store.projectId();
    if (!projectId || this.store.scenes().length === 0) return;

    this.status.run(
      this.api.setAllSceneStyles(projectId, {
        randomizeMotion: true,
        intensity: 0.14,
        easing: 'EaseInOut',
        transition: 'Fade',
        transitionDurationSeconds: 0.5,
      }),
      (count) => {
        this.store.refreshScenes();
        this.status.notify([this.tr('studio.video.sceneList.polished', { count })]);
      }
    );
  }

  thumbnail(assetId: string | undefined): string | null {
    return assetId ? this.api.assetUrl(assetId) : null;
  }
}

