import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { Project } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { ShortsBoardComponent } from './shorts-board.component';

/**
 * Every short across every project in one place — create new batches or quick 9:16 drops,
 * track renders, save to Google Drive, or publish to YouTube from a single hub.
 */
@Component({
  selector: 'app-shorts-page',
  standalone: true,
  imports: [ShortsBoardComponent, RouterLink, FormsModule],
  template: `
    <div class="sp-page studio-wide-page">
      <header class="sp-head sb-studio-bar">
        <div class="sp-head-left">
          <div class="studio-icon-badge purple">⚡</div>
          <div class="sb-studio-title-col">
            <h2>Shorts Studio</h2>
            <p class="muted">Create 9:16 Shorts batches, save exports to Google Drive, and publish to YouTube from one place.</p>
          </div>
        </div>
        <div class="sb-studio-actions sp-actions">
          @if (projects().length > 0) {
            <div class="sp-batch-picker">
              <select class="sp-select" [(ngModel)]="selectedProjectId" aria-label="Choose project to generate Auto Shorts">
                <option value="">Generate batch from project…</option>
                @for (p of projects(); track p.id) {
                  <option [value]="p.id">{{ p.name }}</option>
                }
              </select>
              @if (selectedProjectId) {
                <button type="button" class="ui-btn ui-btn-primary ui-btn-sm" (click)="openAutoShorts()">
                  Launch Auto Shorts &rarr;
                </button>
              }
            </div>
          }
          <a routerLink="/drop-studio" class="ui-btn ui-btn-primary ui-btn-sm">+ Quick Drop Short</a>
          <a routerLink="/shorts/library" class="ui-btn ui-btn-sm">📁 Drive Library</a>
        </div>
      </header>
      <app-shorts-board [focusBatch]="batch()" />
    </div>
  `,
  styles: [`
    .sp-page { max-width: 1480px; margin: 0 auto; padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; }
    .sp-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .sp-head-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .sp-head h2 { margin: 0 0 4px; font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; }
    .sp-head p { margin: 0; color: var(--muted); font-size: 0.84rem; max-width: 640px; line-height: 1.45; }
    .sp-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .sp-batch-picker { display: inline-flex; align-items: center; gap: 6px; }
    .sp-select { width: auto; min-width: 210px; max-width: 260px; padding: .34rem .6rem; font-size: .8rem; }
  `],
})
export class ShortsPageComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly batch = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map((q) => q.get('batch'))), { initialValue: null });
  readonly projects = signal<Project[]>([]);
  selectedProjectId = '';

  constructor() {
    this.api.listProjects().subscribe({
      next: (list) => this.projects.set(list.slice(0, 40)),
      error: () => this.projects.set([]),
    });
  }

  openAutoShorts(): void {
    if (!this.selectedProjectId) return;
    void this.router.navigate(['/projects', this.selectedProjectId, 'clips'], {
      queryParams: { open: 'auto-shorts' },
    });
  }
}
