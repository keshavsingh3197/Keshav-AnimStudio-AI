import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { ContentPlanItem, ContentRecovery, STATUS_LABELS } from '../../core/models/calendar.models';
import { ContentCalendarService } from '../../core/services/content-calendar.service';
import { errorText, fromLocalInput, toLocalInput } from './calendar-helpers';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, liveT } from '../../core/i18n/live.i18n';

/**
 * What to do with a post that won't be ready in time (or already missed its time): trade days
 * with a later post that is ready, move it to the topic's next free day, pick another time,
 * or skip it. A linked video's YouTube schedule follows the move on the server.
 */
@Component({
  selector: 'app-post-recovery',
  imports: [LiveDatePipe, FormsModule],
  template: `
    <div class="recovery" [class.missed]="missed()">
      <p class="rec-head">
        <strong>{{ missed() ? tx('studio.live.postMissedItsTime') : tx('studio.live.runningLate') }}</strong>
        <span class="muted small">{{ missed() ? tx('studio.live.giveNewDaySkip') : tx('studio.live.keepChannelSchedule') }}</span>
      </p>
      @if (loading()) {
        <p class="muted small">{{ tx('studio.live.lookingCalendar') }}</p>
      } @else if (options(); as o) {
        <div class="rec-options">
          @for (p of o.swapWith; track p.id) {
            <button type="button" class="rec-option" (click)="swap(p)" [disabled]="busy()">
              <span class="rec-title">{{ tx('studio.live.publishP0Instead', { p0: (p.title) }) }}</span>
              <span class="muted small">
                {{ tx('studio.live.p0OneMovesP1', { p0: (statusLabels[p.status].toLowerCase()), p1: (p.publishAt | liveDate: 'EEE d MMM, HH:mm' : tx.intl()) }) }}
              </span>
            </button>
          }
          @if (o.nextFreeAt) {
            <button type="button" class="rec-option" (click)="postpone()" [disabled]="busy()">
              <span class="rec-title">{{ tx('studio.live.moveP0', { p0: (o.nextFreeAt | liveDate: 'EEE d MMM, HH:mm' : tx.intl()) }) }}</span>
              <span class="muted small">{{ tx('studio.live.nextDayTopicHasFree') }}</span>
            </button>
          }
          <div class="rec-option rec-pick">
            <span class="rec-title">{{ tx('studio.live.pickAnotherTime') }}</span>
            <span class="inline">
              <input type="datetime-local" [(ngModel)]="customAt" [attr.aria-label]="tx('studio.live.newGoLiveTime')" />
              <button type="button" class="secondary small" (click)="postponeTo()" [disabled]="busy() || !customAt">{{ tx('studio.live.move') }}</button>
            </span>
          </div>
          <button type="button" class="rec-option" (click)="skip()" [disabled]="busy()">
            <span class="rec-title">{{ tx('studio.live.skipOne') }}</span>
            <span class="muted small">{{ tx('studio.live.dayStaysEmptyPlannerWon') }}</span>
          </button>
        </div>
      }
      @if (error()) { <p class="cal-error small" role="alert">{{ error() }}</p> }
    </div>
  `,
  styles: `
    .recovery { display: grid; gap: 0.5rem; padding: 0.7rem; border-radius: var(--radius-sm);
      border: 1px solid color-mix(in srgb, var(--warn) 45%, var(--border)); background: color-mix(in srgb, var(--warn) 7%, var(--surface)); }
    .recovery.missed { border-color: color-mix(in srgb, var(--err) 55%, var(--border)); background: color-mix(in srgb, var(--err) 7%, var(--surface)); }
    .rec-head { margin: 0; display: flex; flex-wrap: wrap; gap: 0.2rem 0.6rem; align-items: baseline; }
    .rec-options { display: grid; gap: 0.4rem; }
    .rec-option { display: grid; gap: 0.1rem; text-align: left; padding: 0.5rem 0.65rem; border-radius: var(--radius-sm);
      border: 1px solid var(--border); background: var(--surface-2); color: var(--text); }
    button.rec-option:hover:not(:disabled) { border-color: var(--brand); transform: none; background: var(--surface-3); }
    .rec-title { font-weight: 600; font-size: 0.88rem; }
    .rec-pick .inline { display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; }
    .rec-pick input { flex: 1; min-width: 12rem; }
    .cal-error { color: var(--err); background: var(--err-dim); padding: 0.4rem 0.6rem; border-radius: var(--radius-sm); margin: 0; }
  `,
})
export class PostRecoveryComponent implements OnInit {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly api = inject(ContentCalendarService);

  readonly item = input.required<ContentPlanItem>();
  /** Every post the action changed (two for a swap). */
  readonly changed = output<ContentPlanItem[]>();

  readonly statusLabels = STATUS_LABELS;
  readonly options = signal<ContentRecovery | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly missed = computed(() => new Date(this.item().publishAt).getTime() <= Date.now());

  customAt = '';

  ngOnInit(): void {
    const tomorrow = new Date(Math.max(Date.now(), new Date(this.item().publishAt).getTime()) + 86_400_000);
    this.customAt = toLocalInput(tomorrow.toISOString());
    this.api.recovery(this.item().id).subscribe({
      next: (o) => {
        this.options.set(o);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.options.set({ nextFreeAt: null, swapWith: [] });
        this.loading.set(false);
        this.error.set(errorText(err, liveT('studio.live.optionsCouldNotLoaded')));
      },
    });
  }

  swap(other: ContentPlanItem): void {
    this.run(this.api.swap(this.item().id, other.id), (list) => list);
  }

  postpone(): void {
    this.run(this.api.postpone(this.item().id), (saved) => [saved]);
  }

  postponeTo(): void {
    const at = fromLocalInput(this.customAt);
    if (!at) return this.error.set(liveT('studio.live.pickNewDateTime'));
    this.run(this.api.postpone(this.item().id, at), (saved) => [saved]);
  }

  skip(): void {
    this.run(this.api.setStatus(this.item().id, 'Skipped'), (saved) => [saved]);
  }

  private run<T>(request: Observable<T>, toList: (value: T) => ContentPlanItem[]): void {
    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (value) => {
        this.busy.set(false);
        this.changed.emit(toList(value));
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(errorText(err, liveT('studio.live.didnTWorkTryAgain')));
      },
    });
  }
}

/** A post that is still being worked on and is late, nearly due, or past its time. */
export function needsRecovery(item: ContentPlanItem): boolean {
  if (item.status !== 'Idea' && item.status !== 'InProgress') return false;
  return item.attention.some((a) => a.code === 'missed' || a.code === 'prep-late' || a.code === 'prep-soon');
}
