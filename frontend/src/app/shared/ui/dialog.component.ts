import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, inject, input, output, viewChild } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

let nextId = 0;

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';
export type DialogTone = 'neutral' | 'warn' | 'danger';

/**
 * Shared accessible modal dialog shell:
 * - Traps Tab focus inside the panel and restores focus to the trigger on close
 * - Dismisses on Escape or backdrop click (suppressed while `[busy]="true"`)
 * - Uses standardized `var(--z-modal)` stacking layer
 *
 * Project body content in the default slot and footer buttons via `[dialogActions]`.
 */
@Component({
  selector: 'app-dialog',
  host: { '(document:keydown.escape)': 'onEscape($event)' },
  template: `
    <div class="ui-dlg-backdrop" (mousedown)="onBackdrop($event)">
      <div
        #panel
        class="ui-dlg-panel"
        [attr.data-size]="size()"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="uid + '-title'"
        [attr.aria-describedby]="uid + '-body'"
        (keydown)="onKeydown($event)">
        <header class="ui-dlg-head">
          @if (showIcon()) {
            <span class="ui-dlg-ico" [attr.data-tone]="tone()" aria-hidden="true">
              @if (tone() === 'danger') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              } @else if (tone() === 'warn') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              } @else {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="14" x2="13" y2="14"/></svg>
              }
            </span>
          }
          <div class="ui-dlg-titles">
            <h2 class="ui-dlg-title" [id]="uid + '-title'">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="ui-dlg-sub">{{ subtitle() }}</p>
            }
          </div>
          <button
            type="button"
            class="ui-dlg-close"
            [attr.aria-label]="locale.t('studio.dialog.close')"
            [disabled]="busy()"
            (click)="dismissed.emit()">&#10005;</button>
        </header>

        <div class="ui-dlg-body" [id]="uid + '-body'">
          <ng-content />
        </div>

        <footer class="ui-dlg-foot">
          <ng-content select="[dialogActions]" />
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .ui-dlg-backdrop {
      position: fixed;
      inset: 0;
      z-index: var(--z-modal, 1100);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      background: var(--scrim);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      animation: ui-dlg-fade .14s ease;
    }

    .ui-dlg-panel {
      display: flex;
      flex-direction: column;
      width: min(620px, 100%);
      max-height: calc(100dvh - 2rem);
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border-bright);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg), var(--inner-highlight);
      animation: ui-dlg-pop .16s cubic-bezier(.16, 1, .3, 1);
      overflow: hidden;
    }

    .ui-dlg-panel[data-size='sm'] { width: min(440px, 100%); }
    .ui-dlg-panel[data-size='md'] { width: min(620px, 100%); }
    .ui-dlg-panel[data-size='lg'] { width: min(860px, 100%); }
    .ui-dlg-panel[data-size='xl'] { width: min(1080px, 100%); }
    .ui-dlg-panel:focus { outline: none; }

    .ui-dlg-head {
      display: flex;
      align-items: center;
      gap: .75rem;
      padding: 1rem 1.2rem .85rem;
      border-bottom: 1px solid var(--border);
    }

    .ui-dlg-ico {
      display: inline-grid;
      place-items: center;
      width: 2.1rem;
      height: 2.1rem;
      flex: none;
      border-radius: 9px;
      color: var(--brand-bright);
      background: var(--brand-subtle);
      border: 1px solid color-mix(in srgb, var(--brand) 35%, transparent);
    }
    .ui-dlg-ico[data-tone='warn'] {
      color: var(--warn);
      background: var(--warn-dim);
      border-color: color-mix(in srgb, var(--warn) 40%, transparent);
    }
    .ui-dlg-ico[data-tone='danger'] {
      color: var(--err);
      background: var(--err-dim);
      border-color: color-mix(in srgb, var(--err) 40%, transparent);
    }

    .ui-dlg-titles { flex: 1; min-width: 0; }
    .ui-dlg-title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -.01em;
    }
    .ui-dlg-sub {
      margin: .18rem 0 0;
      font-size: .8rem;
      color: var(--muted);
    }

    .ui-dlg-close {
      padding: .25rem .55rem;
      font-size: .92rem;
      color: var(--muted);
      background: transparent;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      box-shadow: none;
      cursor: pointer;
    }
    .ui-dlg-close:hover:not(:disabled) {
      color: var(--text);
      background: var(--ov-2);
      border-color: var(--border);
      box-shadow: none;
      transform: none;
    }

    .ui-dlg-body {
      padding: 1rem 1.2rem;
      overflow-y: auto;
      font-size: .9rem;
      line-height: 1.55;
      color: var(--text-dim);
    }

    .ui-dlg-foot {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: .55rem;
      padding: .85rem 1.2rem 1rem;
      border-top: 1px solid var(--border);
    }
    .ui-dlg-foot:empty { display: none; }

    @keyframes ui-dlg-fade { from { opacity: 0; } }
    @keyframes ui-dlg-pop { from { opacity: 0; transform: translateY(8px) scale(.98); } }
    @media (prefers-reduced-motion: reduce) {
      .ui-dlg-backdrop, .ui-dlg-panel { animation: none; }
    }
  `],
})
export class UiDialogComponent implements AfterViewInit, OnDestroy {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly size = input<DialogSize>('md');
  readonly tone = input<DialogTone>('neutral');
  readonly showIcon = input(true);
  readonly busy = input(false);
  readonly dismissed = output<void>();

  protected readonly uid = `ui-dialog-${++nextId}`;
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  protected readonly locale = inject(LocaleService);
  private readonly opener = this.document.activeElement as HTMLElement | null;

  ngAfterViewInit(): void {
    const panel = this.panel().nativeElement;
    (panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel).focus();
  }

  ngOnDestroy(): void {
    if (this.opener?.isConnected) this.opener.focus();
  }

  onEscape(event: Event): void {
    if (this.busy()) return;
    event.preventDefault();
    this.dismissed.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.busy()) this.dismissed.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const panel = this.panel().nativeElement;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = this.document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
