import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { Project } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { UiDialogComponent } from '../../shared/ui/dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { ShortsBoardComponent } from './shorts-board.component';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate } from '../../core/i18n/video.i18n';

/**
 * Every short across every project in one place — create new batches or quick 9:16 drops,
 * track renders, save to Google Drive, or publish to YouTube from a single hub.
 */
@Component({
  selector: 'app-shorts-page',
  standalone: true,
  imports: [ShortsBoardComponent, RouterLink, FormsModule, UiDialogComponent, UiPaginationComponent, UiEmptyStateComponent],
  template: `
    <div class="sp-page studio-wide-page">
      <header class="sp-head sb-studio-bar">
        <div class="sp-head-left">
          <div class="studio-icon-badge purple">⚡</div>
          <div class="sb-studio-title-col">
            <h2>{{ tr('studio.video.shortsPage.shortsStudio') }}</h2>
            <p class="muted">{{ tr('studio.video.shortsPage.create916ShortsBatchesSave') }}</p>
          </div>
        </div>
        <div class="sb-studio-actions sp-actions">
          @if (projects().length > 0) {
            <button type="button" class="ui-btn ui-btn-sm" (click)="openProjectPicker()">
              🎬 {{ tr('studio.video.shortsPage.generateBatchFromProject') }}{{ projects().length }})
            </button>
          }
          <a routerLink="/drop-studio" class="ui-btn ui-btn-primary ui-btn-sm">+ {{ tr('studio.video.shortsPage.quickDropShort') }}</a>
          <a routerLink="/shorts/library" class="ui-btn ui-btn-sm">📁 {{ tr('studio.video.shortsPage.driveLibrary') }}</a>
        </div>
      </header>
      <app-shorts-board [focusBatch]="batch()" />

      @if (pickerOpen()) {
        <app-dialog
          [title]="tr('studio.video.shortsPage.generateAutoShortsFromAProject')"
          [subtitle]="tr('studio.video.shortsPage.searchAcrossAllYourStudioProjects')"
          size="lg"
          (dismissed)="pickerOpen.set(false)">
          <div class="sp-picker">
            <div class="sp-picker-bar">
              <input
                type="search"
                class="sp-picker-search"
                [ngModel]="projectQuery()"
                (ngModelChange)="onProjectQueryChange($event)"
                [placeholder]="tr('studio.video.shortsPage.searchPlaceholder', { n: projects().length })"
                [attr.aria-label]="tr('studio.video.shortsPage.searchProjectsForAutoShorts')"
                data-autofocus />
              @if (projectQuery().trim()) {
                <button type="button" class="ui-btn ui-btn-sm" (click)="onProjectQueryChange('')">{{ tr('studio.video.shortsPage.clear') }}</button>
              }
              <span class="sp-picker-count">{{ filteredProjects().length }} {{ tr('studio.video.shortsPage.of') }} {{ projects().length }} {{ tr('studio.video.shortsPage.projects') }}</span>
            </div>

            @if (filteredProjects().length === 0) {
              <app-empty-state
                icon="🔎"
                [title]="tr('studio.video.shortsPage.noProjectsMatchYourSearch')"
                [description]="tr('studio.video.shortsPage.tryAShorterKeywordOrClear')"
                [filtered]="true"
                [compact]="true"
                (resetFilters)="onProjectQueryChange('')" />
            } @else {
              <div class="sp-project-grid">
                @for (p of pagedProjects(); track p.id) {
                  <button type="button" class="sp-project-card" (click)="openAutoShorts(p.id)">
                    <strong class="sp-project-name" [title]="p.name">{{ p.name }}</strong>
                    <span class="sp-project-meta">{{ p.width }}×{{ p.height }} · {{ tr('studio.video.shortsPage.launchAutoShorts') }}</span>
                  </button>
                }
              </div>

              <app-pagination
                [page]="projectPage()"
                [pageSize]="projectPageSize()"
                [total]="filteredProjects().length"
                [pageSizeOptions]="projectPageSizeOptions"
                [compact]="true"
                itemLabel="projects"
                (pageChange)="projectPage.set($event)"
                (pageSizeChange)="onProjectPageSizeChange($event)" />
            }
          </div>
          <div dialogActions>
            <button type="button" class="secondary" (click)="pickerOpen.set(false)">{{ tr('studio.video.shortsPage.close') }}</button>
          </div>
        </app-dialog>
      }
    </div>
  `,
  styles: [`
    .sp-page { max-width: 1480px; margin: 0 auto; padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; }
    .sp-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .sp-head-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .sp-head h2 { margin: 0 0 4px; font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; }
    .sp-head p { margin: 0; color: var(--muted); font-size: 0.84rem; max-width: 640px; line-height: 1.45; }
    .sp-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .sp-picker { display: flex; flex-direction: column; gap: 12px; }
    .sp-picker-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .sp-picker-search { flex: 1 1 240px; min-width: 180px; }
    .sp-picker-count { font-size: 0.8rem; color: var(--muted); font-variant-numeric: tabular-nums; }
    .sp-project-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; }
    .sp-project-card {
      display: flex; flex-direction: column; align-items: flex-start; gap: 4px; text-align: left;
      padding: 10px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);
      background: var(--surface-2); color: var(--text); cursor: pointer; box-shadow: none;
    }
    .sp-project-card:hover { border-color: var(--brand); background: var(--brand-subtle); transform: none; box-shadow: none; }
    .sp-project-name { font-size: 0.88rem; font-weight: 700; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sp-project-meta { font-size: 0.76rem; color: var(--muted); }
  `],
})
export class ShortsPageComponent {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly batch = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map((q) => q.get('batch'))), { initialValue: null });
  readonly projects = signal<Project[]>([]);
  readonly pickerOpen = signal(false);
  readonly projectQuery = signal('');
  readonly projectPage = signal(1);
  readonly projectPageSize = signal(12);
  readonly projectPageSizeOptions: readonly number[] = [12, 24, 48];

  readonly filteredProjects = computed(() => {
    const q = this.projectQuery().trim().toLowerCase();
    const list = this.projects();
    if (!q) return list;
    return list.filter((p) => `${p.name} ${p.width}x${p.height}`.toLowerCase().includes(q));
  });

  readonly pagedProjects = computed(() => {
    const list = this.filteredProjects();
    const size = Math.max(1, this.projectPageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const page = Math.min(Math.max(1, this.projectPage()), totalPages);
    const start = (page - 1) * size;
    return list.slice(start, start + size);
  });

  constructor() {
    this.api.listProjects().subscribe({
      next: (list) => this.projects.set(list ?? []),
      error: () => this.projects.set([]),
    });
  }

  openProjectPicker(): void {
    this.projectQuery.set('');
    this.projectPage.set(1);
    this.pickerOpen.set(true);
  }

  onProjectQueryChange(q: string): void {
    this.projectQuery.set(q);
    this.projectPage.set(1);
  }

  onProjectPageSizeChange(size: number): void {
    this.projectPageSize.set(size);
    this.projectPage.set(1);
  }

  openAutoShorts(projectId: string): void {
    if (!projectId) return;
    this.pickerOpen.set(false);
    void this.router.navigate(['/projects', projectId, 'clips'], {
      queryParams: { open: 'auto-shorts' },
    });
  }
}
