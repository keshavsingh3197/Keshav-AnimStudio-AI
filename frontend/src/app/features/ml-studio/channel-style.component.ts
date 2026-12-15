import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  ChannelStyleFormat,
  ChannelStyleIdea,
  ChannelStyleListItem,
  ChannelStyleLook,
  ChannelStyleProfile,
} from '../../core/models/channel-style.models';
import { ChannelStyleService } from '../../core/services/channel-style.service';
import { StatusService } from '../../core/services/status.service';
import { StoryAgentService } from '../../core/services/story-agent.service';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, LiveNumberPipe, LivePercentPipe, liveT, liveIntl } from '../../core/i18n/live.i18n';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/**
 * Channel style: study how a YouTube channel's videos work (public metadata; its videos watched by Gemini only with the
 * person's confirmation that they may), then make original, ranked 2D or 3D video ideas in that style and hand one to
 * the Story Agent.
 */
@Component({
  selector: 'app-channel-style',
  imports: [LiveDatePipe, LiveNumberPipe, LivePercentPipe, FormsModule, RouterLink, ],
  templateUrl: './channel-style.component.html',
  styleUrls: ['./channel-style.component.css'],
})
export class ChannelStyleComponent implements OnInit, OnDestroy {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(ChannelStyleService);
  private readonly stories = inject(StoryAgentService);
  private readonly status = inject(StatusService);
  private readonly router = inject(Router);

  channelInput = '';
  permitted = false;

  ideaCount = 6;
  ideaLook: ChannelStyleLook = '2d';
  ideaFormat: ChannelStyleFormat | '' = '';
  castNote = '';
  ideaNotes = '';

  readonly profiles = signal<ChannelStyleListItem[]>([]);
  readonly profile = signal<ChannelStyleProfile | null>(null);
  readonly studying = signal(false);
  readonly watching = signal(false);
  readonly generating = signal(false);
  readonly makingIdeaId = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  private stopWatching = false;

  readonly readCount = computed(() => this.profile()?.videoReads.length ?? 0);
  readonly sampleCount = computed(() => this.profile()?.sampleVideoIds.length ?? 0);
  readonly unread = computed(() => Math.max(0, this.sampleCount() - this.readCount()));
  readonly topVideos = computed(() =>
    [...(this.profile()?.videos ?? [])].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 8),
  );
  readonly ideas = computed(() => this.profile()?.ideas ?? []);

  ngOnInit(): void {
    this.loadList();
  }

  ngOnDestroy(): void {
    this.stopWatching = true;
  }

  loadList(): void {
    this.api.list().subscribe({
      next: (list) => this.profiles.set(list),
      error: () => this.profiles.set([]),
    });
  }

  open(id: string): void {
    this.error.set(null);
    this.api.get(id).subscribe({
      next: (p) => this.profile.set(p),
      error: (err: unknown) => this.error.set(this.messageOf(err, liveT('studio.live.couldNotOpenChannelStyle'))),
    });
  }

  study(fresh = false): void {
    const channel = (fresh ? this.profile()?.channelId : this.channelInput.trim()) ?? '';
    if (channel.length < 2) {
      this.error.set(liveT('studio.live.enterChannelLinkHandleChannel'));
      return;
    }
    const permitted = fresh ? (this.profile()?.videoAnalysisPermitted ?? false) || this.permitted : this.permitted;
    this.studying.set(true);
    this.error.set(null);
    this.api.study(channel, permitted, fresh).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.studying.set(false);
        this.loadList();
        this.status.notify([liveT('studio.live.readP0PublicVideosP1', { p0: p.metadata.videosRead, p1: p.channelTitle })]);
      },
      error: (err: unknown) => {
        this.studying.set(false);
        this.error.set(this.messageOf(err, liveT('studio.live.couldNotStudyChannel')));
      },
    });
  }

  /** Watches the sampled videos one call at a time, so progress shows and each request stays short. */
  async watchVideos(): Promise<void> {
    const current = this.profile();
    if (!current || this.watching()) return;
    this.watching.set(true);
    this.stopWatching = false;
    this.error.set(null);
    try {
      let p = current;
      while (!this.stopWatching && p.videoReads.length < p.sampleVideoIds.length) {
        p = await firstValueFrom(this.api.analyseNext(p.id));
        this.profile.set(p);
      }
    } catch (err: unknown) {
      this.error.set(this.messageOf(err, liveT('studio.live.watchingVideosStopped')));
    } finally {
      this.watching.set(false);
    }
  }

  stop(): void {
    this.stopWatching = true;
  }

  resetReads(): void {
    const p = this.profile();
    if (!p) return;
    this.api.resetReads(p.id).subscribe({
      next: (updated) => this.profile.set(updated),
      error: (err: unknown) => this.error.set(this.messageOf(err, liveT('studio.live.couldNotResetVideoReads'))),
    });
  }

  remove(): void {
    const p = this.profile();
    if (!p || !confirm(liveT('studio.live.deleteStyleProfileP0Its', { p0: p.channelTitle, p1: p.ideas.length }))) return;
    this.api.delete(p.id).subscribe({
      next: () => {
        this.profile.set(null);
        this.loadList();
      },
      error: (err: unknown) => this.error.set(this.messageOf(err, liveT('studio.live.couldNotDelete'))),
    });
  }

  generate(): void {
    const p = this.profile();
    if (!p) return;
    this.generating.set(true);
    this.error.set(null);
    this.api
      .ideas(p.id, {
        count: this.ideaCount,
        look: this.ideaLook,
        format: this.ideaFormat || null,
        castNote: this.castNote.trim() || null,
        notes: this.ideaNotes.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          this.generating.set(false);
        },
        error: (err: unknown) => {
          this.generating.set(false);
          this.error.set(this.messageOf(err, liveT('studio.live.couldNotMakeIdeas')));
        },
      });
  }

  /** Starts a Story Agent run from the idea, in the channel's style, then opens it. */
  async makeVideo(idea: ChannelStyleIdea): Promise<void> {
    const p = this.profile();
    if (!p || this.makingIdeaId()) return;
    this.makingIdeaId.set(idea.id);
    this.error.set(null);
    try {
      const cuts = p.style.cutsPerMinute ?? 0;
      const run = await firstValueFrom(
        this.stories.create({
          title: idea.title.slice(0, 160),
          notes: idea.storyNotes.slice(0, 2000),
          genreId: 'funny',
          format: idea.format,
          targetSeconds: idea.targetSeconds,
          voicing: 'CharactersOnly',
          options: {
            artStyle: idea.look === '3d' ? 'Cartoon3D' : 'Cartoon',
            lookStyle: cuts >= 20 ? 'Lively' : 'Auto',
            pace: cuts >= 25 ? 'Fast' : cuts >= 15 ? 'Brisk' : 'Auto',
          },
        }),
      );
      await firstValueFrom(this.api.linkStory(p.id, idea.id, run.id)).then((updated) => this.profile.set(updated));
      await this.router.navigate(['/story-agent', run.id]);
    } catch (err: unknown) {
      this.error.set(this.messageOf(err, liveT('studio.live.couldNotStartStory')));
    } finally {
      this.makingIdeaId.set(null);
    }
  }

  dayName(day: number | null): string {
    return day === null ? '—' : DAYS[day] ?? '—';
  }

  seconds(value: number | null | undefined): string {
    if (!value || value <= 0) return '—';
    const s = Math.round(value);
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
  }

  scoreTitle(idea: ChannelStyleIdea): string {
    return liveT('studio.live.rankingScore0100About', { p0: idea.estimatedViews.toLocaleString(liveIntl()) });
  }

  watchUrl(videoId: string): string {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  }

  private messageOf(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
  }
}
