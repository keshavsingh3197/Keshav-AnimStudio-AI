import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudioStateService } from '../../services/studio-state.service';
import { EditFormat, editStatusBadge } from '../../../../core/models/api.models';
import { StudioEnglishTextPipe, StudioTextPipe, ui } from '../../i18n/studio-text.pipe';

@Component({
  selector: 'app-studio-header',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, RouterLink],
  templateUrl: './studio-header.component.html',
  styleUrls: ['./studio-header.component.css'],
})
export class StudioHeaderComponent {
  readonly state = inject(StudioStateService);

  /** The cut switcher in the breadcrumb. */
  readonly cutMenuOpen = signal(false);
  /** Compact dropdown grouping secondary studio utilities (Import, Scenes, Chunk, Photo Story, Auto Shorts, Display, Shortcuts). */
  readonly toolsMenuOpen = signal(false);

  /** Newest first by order number, so #14 sits on top and the list reads like the project grew. */
  readonly editsByNumber = computed(() =>
    [...this.state.projectEdits()].sort((a, b) => (b.number ?? 0) - (a.number ?? 0)));

  /** How many videos are not on YouTube yet - exported or not. */
  readonly notUploadedCount = computed(() =>
    this.state.projectEdits().filter((e) => e.publish?.youTubeState === 'NotUploaded').length);

  readonly badge = editStatusBadge;

  /** Lays the scenes out again, after asking when that would replace what is on the timeline. */
  layOutScenes(): void {
    const busy = this.state.timelineItems().length > 0 || this.state.musicTracks().length > 0 || this.state.included().length > 0;
    if (busy && !confirm(ui('Lay the project\'s scenes out on the timeline? Pictures, narration, subtitles and music from an earlier layout are replaced, and the clips on V1 step out of this video. Undo brings it all back.'))) return;
    this.state.layOutFromScenes();
  }

  fmtLabel(format: EditFormat): string {
    return format === 'Short' ? '9:16' : format === 'Square' ? '1:1' : '16:9';
  }

  duration(seconds: number): string {
    const s = Math.max(0, Math.round(seconds));
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }
}
