import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ResolvedOverlap, StudioStateService } from '../../../services/studio-state.service';
import {
  AUDIO_OVERLAP_CHOICES,
  AudioOverlapRuleOrInherit,
} from '../../../models/clip-studio.models';
import { StudioEnglishTextPipe, StudioTextPipe, ui } from '../../../i18n/studio-text.pipe';

/**
 * The Selection view: one card describing whatever is selected on the timeline - a music
 * track, one clip, or several. The same four controls in the same order every time
 * (level, overlap rule, fades, trim), so nothing has to be hunted for.
 */
@Component({
  selector: 'app-clip-audio-inspector',
  standalone: true,
  imports: [StudioTextPipe, StudioEnglishTextPipe, FormsModule, DecimalPipe],
  templateUrl: './clip-audio-inspector.component.html',
})
export class ClipAudioInspectorComponent {
  readonly state = inject(StudioStateService);
  readonly Math = Math;

  readonly overlapChoices = AUDIO_OVERLAP_CHOICES;
  readonly duckPresets = [0.1, 0.25, 0.5];

  /** What the precedence chain decided for the clip on screen, if a clip is on screen. */
  readonly resolved = computed<ResolvedOverlap | null>(() => {
    const target = this.state.activeTargetAudioItem();
    return target ? this.state.resolveOverlap(target.clipId) : null;
  });

  /** Opens the selected clip or item's file in the inspector, placed where it sits on the timeline. */
  inspect(id: string, isTimelineItem: boolean): void {
    if (isTimelineItem) {
      const item = this.state.timelineItems().find((i) => i.id === id);
      if (item) this.state.inspectTimelineItem(item);
      return;
    }
    const sched = this.state.clipSchedule().find((s) => s.clip.id === id);
    if (sched) this.state.inspectScheduledClip(sched);
    else {
      const clip = this.state.activeTargetClip();
      if (clip) this.state.inspectClip(clip);
    }
  }

  /** Plain sentence naming the rule in force and the level that set it. */
  resolvedLine(): string {
    const r = this.resolved();
    if (!r) return '';
    if (!r.hasMusicUnder) return ui('No music under this clip — the rule has nothing to do here.');

    const rule = this.state.overlapRuleLabel(r.rule);
    if (r.source === 'clip') return ui('{0} — set on this clip.', rule);
    if (r.source === 'track') {
      return ui('{0} — inherited from music track "{1}".', rule, r.sourceLabel);
    }
    return ui('{0} — inherited from the project default.', rule);
  }

  /** True while the resolved rule actually attenuates something, so depth is worth showing. */
  showsDuckDepth(): boolean {
    const r = this.resolved();
    return Boolean(r && r.hasMusicUnder && (r.rule === 'DuckMusic' || r.rule === 'DuckVideo'));
  }

  /** Which side the duck depth applies to, named so the number is not ambiguous. */
  duckDepthTarget(): string {
    return this.resolved()?.rule === 'DuckVideo' ? ui('video sound') : ui('music');
  }

  effectiveDuckLevel(clipId: string): number {
    return this.state.clipDuckLevelOverride(clipId) ?? this.state.duckLevel();
  }

  /** Every rule the batch shares, or null when the selected clips disagree. */
  batchRule(): AudioOverlapRuleOrInherit | null {
    const ids = Array.from(this.state.batchTargetIds());
    if (ids.length === 0) return null;
    const first = this.state.clipOverlapRule(ids[0]);
    return ids.every((id) => this.state.clipOverlapRule(id) === first) ? first : null;
  }

  useLabel(volume: number, hideVideo: boolean): string {
    if (hideVideo) return volume > 0 ? ui('Sound only') : ui('Nothing (muted + hidden)');
    return volume > 0 ? ui('Video + sound') : ui('Video only');
  }

  useBoth(clipId: string, volume: number): void {
    this.state.setClipHideVideo(clipId, false);
    if (volume === 0) this.state.setClipVolume(clipId, 1);
  }

  useVideoOnly(clipId: string): void {
    this.state.setClipHideVideo(clipId, false);
    this.state.setClipVolume(clipId, 0);
  }

  useSoundOnly(clipId: string, volume: number): void {
    this.state.setClipHideVideo(clipId, true);
    if (volume === 0) this.state.setClipVolume(clipId, 1);
  }

  scopeLabel(): string {
    const scope = this.state.targetScope();
    if (scope === 'current') return ui('the clip under the playhead');
    if (scope === 'under_selected_music') return ui('clips under this music track ({0})', this.state.clipsUnderSelectedMusic().length);
    if (scope === 'under_music') return ui('clips under any music ({0})', this.state.clipsUnderMusic().length);
    if (scope === 'all') return ui('every clip ({0})', this.state.included().length);
    const n = this.state.selectedClipsCount();
    return n > 1 ? ui('the {0} selected clips', n) : ui('the selected clip');
  }
}
