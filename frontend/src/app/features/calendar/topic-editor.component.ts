import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ContentTopic, ContentTopicRequest, DayOfWeekName, WEEK_DAYS } from '../../core/models/calendar.models';
import { YouTubeChannel } from '../../core/models/youtube.models';
import { ContentCalendarService } from '../../core/services/content-calendar.service';
import { YouTubePublishService } from '../../core/services/youtube-publish.service';
import { browserTimeZone, dayShort, errorText } from './calendar-helpers';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

const COLORS = ['#6c8cff', '#a855f7', '#06b6d4', '#22d36b', '#f59e0b', '#f44350', '#ec4899', '#94a3b8'];

/**
 * Creating or editing a topic: its cadence (which days, what time, how many days ahead it
 * must be ready), its channel, and what the planner may do on YouTube by itself.
 */
@Component({
  selector: 'app-topic-editor',
  imports: [FormsModule],
  template: `
    <div class="cal-modal-backdrop" (click)="closed.emit()"></div>
    <section class="cal-modal" role="dialog" aria-modal="true" aria-labelledby="topic-editor-title">
      <header class="cal-modal-head">
        <h2 id="topic-editor-title">{{ topic() ? tx('studio.live.editTopic') : tx('studio.live.newTopic') }}</h2>
        <button type="button" class="secondary small" (click)="closed.emit()" [attr.aria-label]="tx('studio.live.close')">✕</button>
      </header>

      <div class="cal-modal-body">
        <div class="field">
          <label for="topic-name">{{ tx('studio.live.name') }}</label>
          <input id="topic-name" type="text" maxlength="80" [(ngModel)]="name" [placeholder]="tx('studio.live.eGMondayMotivation')" />
        </div>

        <div class="field">
          <label for="topic-desc">{{ tx('studio.live.whatSAbout') }} <span class="muted">{{ tx('studio.live.optional2') }}</span></label>
          <textarea id="topic-desc" rows="2" maxlength="500" [(ngModel)]="description"></textarea>
        </div>

        <div class="field">
          <label>{{ tx('studio.live.colour') }}</label>
          <div class="swatches">
            @for (c of colors; track c) {
              <button type="button" class="swatch" [style.background]="c" [class.on]="color === c"
                      (click)="color = c" [attr.aria-label]="tx('studio.live.colourP0', { p0: (c) })" [attr.aria-pressed]="color === c"></button>
            }
          </div>
        </div>

        <div class="field">
          <label>{{ tx('studio.live.publishDays') }}</label>
          <div class="day-toggles">
            @for (d of weekDays; track d) {
              <button type="button" class="day" [class.on]="days().includes(d)" [attr.aria-pressed]="days().includes(d)" (click)="toggleDay(d)">{{ short(d) }}</button>
            }
          </div>
          <p class="muted small">{{ tx('studio.live.everyChosenDayGetsPlanned') }}</p>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="topic-time">{{ tx('studio.live.goesLive2') }}</label>
            <input id="topic-time" type="time" [(ngModel)]="publishTime" />
          </div>
          <div class="field">
            <label for="topic-tz">{{ tx('studio.live.timeZone') }}</label>
            <input id="topic-tz" type="text" maxlength="64" [(ngModel)]="timeZone" list="tz-list" />
            <datalist id="tz-list">
              @for (z of zones; track z) { <option [value]="z"></option> }
            </datalist>
          </div>
          <div class="field">
            <label for="topic-lead">{{ tx('studio.live.readyManyDaysBefore') }}</label>
            <input id="topic-lead" type="number" min="0" max="30" [(ngModel)]="leadDays" />
          </div>
          <div class="field">
            <label for="topic-ahead">{{ tx('studio.live.planManyDaysAhead') }}</label>
            <input id="topic-ahead" type="number" min="1" max="90" [(ngModel)]="planAheadDays" />
          </div>
        </div>

        <div class="field">
          <label for="topic-channel">{{ tx('studio.live.youtubeChannel') }}</label>
          <select id="topic-channel" [(ngModel)]="channelId">
            <option value="">{{ tx('studio.live.notLinkedChannel') }}</option>
            @for (c of channels(); track c.channelId) {
              <option [value]="c.channelId">{{ c.channelTitle }}</option>
            }
          </select>
          @if (channels().length === 0) {
            <p class="muted small">{{ tx('studio.live.connectChannelYoutubePageLet') }}</p>
          }
        </div>

        @if (channelId) {
          <label class="check">
            <input type="checkbox" [(ngModel)]="autoLinkUploads" />
            {{ tx('studio.live.findMyUploadsAlsoPhone') }}
          </label>
          <label class="check">
            <input type="checkbox" [(ngModel)]="autoSchedule" />
            {{ tx('studio.live.ifLinkedVideoPrivateWithout') }}
          </label>
        }

        <div class="field">
          <label for="topic-tags">{{ tx('studio.live.tagsHashtagsReuse') }} <span class="muted">{{ tx('studio.live.commaSeparated') }}</span></label>
          <input id="topic-tags" type="text" [(ngModel)]="tags" [placeholder]="tx('studio.live.motivationShorts')" />
        </div>

        <div class="field">
          <label for="topic-check">{{ tx('studio.live.checklistEveryPost') }} <span class="muted">{{ tx('studio.live.onePerLine') }}</span></label>
          <textarea id="topic-check" rows="4" [(ngModel)]="checklist" [placeholder]="tx('studio.live.scriptRecordVoiceEditThumbnail')"></textarea>
        </div>

        @if (topic()) {
          <label class="check">
            <input type="checkbox" [(ngModel)]="archived" />
            {{ tx('studio.live.archivedStopsPlanningNewPosts') }}
          </label>
        }

        @if (error()) { <p class="cal-error" role="alert">{{ error() }}</p> }
      </div>

      <footer class="cal-modal-foot">
        @if (topic()) {
          @if (confirmDelete()) {
            <span class="muted small">{{ tx('studio.live.deleteTopicAllItsPosts') }}</span>
            <button type="button" class="danger small" (click)="remove()" [disabled]="busy()">{{ tx('studio.live.yesDelete') }}</button>
            <button type="button" class="secondary small" (click)="confirmDelete.set(false)">{{ tx('studio.live.keep') }}</button>
          } @else {
            <button type="button" class="danger small" (click)="confirmDelete.set(true)">{{ tx('studio.live.delete2') }}</button>
          }
        }
        <span class="spacer"></span>
        <button type="button" class="secondary" (click)="closed.emit()">{{ tx('studio.live.cancel2') }}</button>
        <button type="button" (click)="save()" [disabled]="busy()">{{ busy() ? tx('studio.live.saving') : tx('studio.live.save') }}</button>
      </footer>
    </section>
  `,
  styleUrl: './calendar-modal.css',
})
export class TopicEditorComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(ContentCalendarService);
  private readonly youTube = inject(YouTubePublishService);

  readonly topic = input<ContentTopic | null>(null);
  readonly saved = output<ContentTopic>();
  readonly deleted = output<string>();
  readonly closed = output<void>();

  readonly colors = COLORS;
  readonly weekDays = WEEK_DAYS;
  readonly zones = commonZones();
  readonly channels = signal<YouTubeChannel[]>([]);
  readonly days = signal<DayOfWeekName[]>([]);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly confirmDelete = signal(false);

  name = '';
  description = '';
  color = COLORS[0];
  publishTime = '18:00';
  timeZone = browserTimeZone();
  leadDays = 3;
  planAheadDays = 21;
  channelId = '';
  autoSchedule = true;
  autoLinkUploads = true;
  tags = '';
  checklist = '';
  archived = false;

  ngOnInit(): void {
    const t = this.topic();
    if (t) {
      this.name = t.name;
      this.description = t.description ?? '';
      this.color = t.color;
      this.days.set([...t.days]);
      this.publishTime = t.publishTime;
      this.timeZone = t.timeZone;
      this.leadDays = t.leadDays;
      this.planAheadDays = t.planAheadDays;
      this.channelId = t.channelId ?? '';
      this.autoSchedule = t.autoSchedule;
      this.autoLinkUploads = t.autoLinkUploads;
      this.tags = t.tags.join(', ');
      this.checklist = t.checklist.join('\n');
      this.archived = t.archived;
    }
    this.youTube.status().subscribe({
      next: (s) => this.channels.set(s.channels.filter((c) => !c.needsReconnect || c.channelId === this.channelId)),
      error: () => this.channels.set([]),
    });
  }

  short(d: DayOfWeekName): string {
    return dayShort(d);
  }

  toggleDay(d: DayOfWeekName): void {
    this.days.update((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));
  }

  save(): void {
    if (!this.name.trim()) {
      this.error.set(liveT('studio.live.giveTopicName'));
      return;
    }
    const channel = this.channels().find((c) => c.channelId === this.channelId);
    const body: ContentTopicRequest = {
      name: this.name.trim(),
      description: this.description.trim() || null,
      color: this.color,
      channelId: this.channelId || null,
      channelTitle: channel?.channelTitle ?? this.topic()?.channelTitle ?? null,
      days: this.days(),
      publishTime: this.publishTime || '18:00',
      timeZone: this.timeZone.trim() || 'UTC',
      leadDays: Number(this.leadDays) || 0,
      planAheadDays: Number(this.planAheadDays) || 21,
      autoSchedule: this.autoSchedule,
      autoLinkUploads: this.autoLinkUploads,
      tags: this.tags.split(',').map((t) => t.trim()).filter(Boolean),
      checklist: this.checklist.split('\n').map((t) => t.trim()).filter(Boolean),
      archived: this.archived,
    };
    this.busy.set(true);
    this.error.set(null);
    const t = this.topic();
    (t ? this.api.updateTopic(t.id, body) : this.api.createTopic(body)).subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.saved.emit(saved);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(errorText(err, liveT('studio.live.topicCouldNotSaved')));
      },
    });
  }

  remove(): void {
    const t = this.topic();
    if (!t) return;
    this.busy.set(true);
    this.api.deleteTopic(t.id, true).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleted.emit(t.id);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(errorText(err, liveT('studio.live.topicCouldNotDeleted')));
      },
    });
  }
}

function commonZones(): string[] {
  const own = browserTimeZone();
  const list = ['Asia/Kolkata', 'UTC', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles',
    'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney'];
  return [own, ...list.filter((z) => z !== own)];
}
