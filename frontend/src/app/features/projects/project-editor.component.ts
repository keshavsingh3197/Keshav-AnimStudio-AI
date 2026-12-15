import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';

import { aspectRatioLabel, videoFormat } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { LocaleService } from '../../core/services/locale.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { UiDialogComponent } from '../../shared/ui/dialog.component';

export type ProjectTabGroup = 'clips' | 'storyboard' | 'library' | 'outputs' | 'settings';

/**
 * The frame around one project: a compact header, 5 focused workspace tabs (with
 * contextual sub-pills where a workspace holds sub-views), and the child outlet.
 */
@Component({
  selector: 'app-project-editor',
  imports: [FormsModule, RouterLink, RouterLinkActive, RouterOutlet, UiDialogComponent],
  templateUrl: './project-editor.component.html',
  styleUrl: './project-editor.component.css',
  // Owned by this component so the open project's state lives exactly as long as this project.
  providers: [ProjectStore],
})
export class ProjectEditorComponent {
  /** Bound from the route by withComponentInputBinding(). */
  readonly projectId = input.required<string>();

  readonly store = inject(ProjectStore);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly status = inject(StatusService);
  protected readonly locale = inject(LocaleService);

  readonly currentUrl = signal(this.router.url);
  readonly renderCount = signal<number | null>(null);

  // Rename dialog state
  readonly renaming = signal(false);
  readonly renameBusy = signal(false);
  renameDraft = '';

  readonly totalDurationSeconds = computed(() =>
    this.store.scenes().reduce((acc, s) => acc + (s.durationSeconds || 0), 0),
  );

  readonly totalDurationFormatted = computed(() => {
    const total = Math.round(this.totalDurationSeconds());
    const t = this.locale;
    if (total <= 0) return t.t('studio.common.durationS', '', { s: 0 });
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m > 0 ? t.t('studio.common.durationMS', '', { m, s }) : t.t('studio.common.durationS', '', { s });
  });

  readonly isVideoEditor = computed(() => this.activeGroup() === 'clips');
  readonly isRenderPage = computed(() => /\/render(?:[/?#]|$)/.test(this.currentUrl()));

  readonly activeGroup = computed<ProjectTabGroup>(() => {
    const path = this.currentUrl().split(/[?#]/)[0];
    if (/\/clips(?:\/|$)/.test(path)) return 'clips';
    if (/\/(assets|characters|music|kit|recast)(?:\/|$)/.test(path)) return 'library';
    if (/\/(videos|render)(?:\/|$)/.test(path)) return 'outputs';
    if (/\/settings(?:\/|$)/.test(path)) return 'settings';
    return 'storyboard';
  });

  constructor() {
    effect(() => {
      const id = this.projectId();
      this.store.load(id);
      this.renderCount.set(null);
      this.api.listJobs(id).subscribe({
        next: (jobs) => {
          if (this.projectId() === id) this.renderCount.set(jobs.length);
        },
        error: () => {},
      });
    });

    this.router.events.pipe(takeUntilDestroyed()).subscribe((ev) => {
      if (ev instanceof NavigationEnd) {
        this.currentUrl.set(ev.urlAfterRedirects);
      }
    });
  }

  format(width: number, height: number): string {
    return videoFormat(width, height);
  }

  formatLabel(width: number, height: number): string {
    const f = videoFormat(width, height);
    return this.locale.t(`studio.common.format.${f.toLowerCase()}`, f);
  }

  statusLabel(status: string): string {
    return this.locale.t(`studio.common.projectStatus.${(status || '').toLowerCase()}`, status);
  }

  aspect(width: number, height: number): string {
    return aspectRatioLabel(width, height);
  }

  statusClass(status: string): string {
    if (status === 'Rendered' || status === 'Ready') return 'pill ok';
    if (status === 'Rendering') return 'pill warn';
    return 'pill';
  }

  renameProject(): void {
    const p = this.store.project();
    if (!p) return;
    this.renameDraft = p.name;
    this.renaming.set(true);
  }

  cancelRename(): void {
    if (this.renameBusy()) return;
    this.renaming.set(false);
  }

  submitRename(): void {
    const p = this.store.project();
    const next = this.renameDraft.trim();
    if (!p || !next || this.renameBusy()) return;
    if (next === p.name) {
      this.renaming.set(false);
      return;
    }

    const intent =
      p.distributionIntent && p.distributionIntent !== 'Social Media'
        ? p.distributionIntent
        : 'Public';

    this.renameBusy.set(true);
    this.status.run(
      this.api.updateProject(p.id, {
        name: next,
        description: p.description,
        width: p.width,
        height: p.height,
        fps: p.fps,
        isPinned: p.isPinned,
        distributionIntent: intent,
        acceptShareAlikeObligation: p.acceptShareAlikeObligation,
        backgroundMusicAssetId: p.backgroundMusicAssetId,
        backgroundMusicVolume: p.backgroundMusicVolume,
        customThumbnail: p.customThumbnail,
        brandChannelId: p.brandChannelId ?? null,
      }).pipe(finalize(() => this.renameBusy.set(false))),
      (updated) => {
        this.store.project.set(updated);
        this.renaming.set(false);
        this.status.notify([this.locale.t('studio.project.renamed', '', { name: updated.name })]);
      },
    );
  }
}
