import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { aspectRatioLabel, videoFormat } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';

export type ProjectTabGroup = 'clips' | 'storyboard' | 'library' | 'outputs' | 'settings';

/**
 * The frame around one project: a compact header, 5 focused workspace tabs (with
 * contextual sub-pills where a workspace holds sub-views), and the child outlet.
 */
@Component({
  selector: 'app-project-editor',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './project-editor.component.html',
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

  readonly currentUrl = signal(this.router.url);

  readonly totalDurationSeconds = computed(() =>
    this.store.scenes().reduce((acc, s) => acc + (s.durationSeconds || 0), 0),
  );

  readonly totalDurationFormatted = computed(() => {
    const total = Math.round(this.totalDurationSeconds());
    if (total <= 0) return '0s';
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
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
    effect(() => this.store.load(this.projectId()));

    this.router.events.pipe(takeUntilDestroyed()).subscribe((ev) => {
      if (ev instanceof NavigationEnd) {
        this.currentUrl.set(ev.urlAfterRedirects);
      }
    });
  }

  format(width: number, height: number): string {
    return videoFormat(width, height);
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
    const next = prompt('Rename project:', p.name);
    if (!next || !next.trim() || next.trim() === p.name) return;

    const intent =
      p.distributionIntent && p.distributionIntent !== 'Social Media'
        ? p.distributionIntent
        : 'Public';

    this.status.run(
      this.api.updateProject(p.id, {
        name: next.trim(),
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
      }),
      (updated) => {
        this.store.project.set(updated);
        this.status.notify([`Project renamed to "${updated.name}".`]);
      },
    );
  }
}
