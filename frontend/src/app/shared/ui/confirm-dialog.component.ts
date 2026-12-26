import { Component, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/services/locale.service';
import { DialogTone, UiDialogComponent } from './dialog.component';

/** Clean replacement for native browser `confirm()` dialogs. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [UiDialogComponent],
  template: `
    <app-dialog
      [title]="title()"
      [tone]="tone()"
      size="sm"
      [busy]="busy()"
      (dismissed)="cancelled.emit()">
      <p style="margin:0">{{ message() }}</p>
      <div dialogActions style="display:flex;gap:.55rem;justify-content:flex-end;width:100%">
        <button type="button" class="secondary" [disabled]="busy()" (click)="cancelled.emit()">
          {{ cancelLabel() || locale.t('studio.common.cancel') }}
        </button>
        <button
          type="button"
          [class]="tone() === 'danger' ? 'danger' : ''"
          data-autofocus
          [disabled]="busy()"
          (click)="confirmed.emit()">
          {{ confirmLabel() || locale.t('studio.confirm.confirm') }}
        </button>
      </div>
    </app-dialog>
  `,
})
export class UiConfirmDialogComponent {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  /** Empty means the translated "Confirm" / "Cancel". */
  readonly confirmLabel = input('');
  readonly cancelLabel = input('');
  protected readonly locale = inject(LocaleService);
  readonly tone = input<DialogTone>('warn');
  readonly busy = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
