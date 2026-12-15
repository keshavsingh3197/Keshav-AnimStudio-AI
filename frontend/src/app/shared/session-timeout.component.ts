import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SessionTimeoutService } from '../core/services/session-timeout.service';
import { AuthService } from '../core/services/auth.service';

import { LocaleService } from '../core/services/locale.service';
@Component({
  selector: 'app-session-timeout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Top Warning Banner -->
    @if (auth.isAuthenticated() && sessionTimeout.isWarning()) {
      <div class="session-top-banner" [class.urgent]="sessionTimeout.isUrgent()" role="alert" aria-live="assertive">
        <div class="banner-content">
          <div class="banner-info">
            <span class="banner-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.2" fill="none">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </span>
            <div class="banner-text">
              <strong>{{ locale.t('studio.session.expiring') }}</strong>
              <span>{{ locale.t('studio.session.loggedOutIn') }} <strong>{{ sessionTimeout.formattedRemaining() }}</strong> {{ locale.t('studio.session.dueToInactivity') }}</span>
            </div>
          </div>

          <div class="banner-actions">
            <button
              type="button"
              class="btn-extend"
              (click)="sessionTimeout.extendSession()"
              [title]="locale.t('studio.session.extendTitle', '', { m: sessionTimeout.timeoutMinutes() })"
            >
              {{ locale.t('studio.session.extend') }}
            </button>
            <button
              type="button"
              class="btn-signout"
              (click)="sessionTimeout.signOut()"
              [title]="locale.t('studio.session.signOutNow')"
            >
              {{ locale.t('studio.ui.signOut') }}
            </button>
          </div>
        </div>

        <!-- Banner Progress Bar -->
        <div class="banner-progress-track">
          <div
            class="banner-progress-bar"
            [class.urgent]="sessionTimeout.isUrgent()"
            [style.width.%]="sessionTimeout.progressPercent()"
          ></div>
        </div>
      </div>
    }

    <!-- Automatic Pop-up Warning Modal -->
    @if (auth.isAuthenticated() && sessionTimeout.showWarningModal()) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="timeout-modal" role="dialog" aria-labelledby="timeout-title" aria-modal="true">
          <header class="modal-header">
            <div class="header-icon-box" [class.urgent]="sessionTimeout.isUrgent()">
              <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" fill="none">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <div>
              <h3 id="timeout-title">{{ locale.t('studio.session.soon') }}</h3>
              <p class="modal-sub">{{ locale.t('studio.session.inactivity') }}</p>
            </div>
            <button type="button" class="close-btn" (click)="sessionTimeout.dismissModal()" [attr.aria-label]="locale.t('studio.session.dismissModal')">
              &times;
            </button>
          </header>

          <div class="modal-body">
            <div class="countdown-hero">
              <span class="countdown-label">{{ locale.t('studio.session.remaining') }}</span>
              <div class="countdown-digits" [class.urgent]="sessionTimeout.isUrgent()">
                {{ sessionTimeout.formattedRemaining() }}
              </div>
            </div>

            <!-- Modal Progress Bar -->
            <div class="modal-progress-container">
              <div class="modal-progress-track">
                <div
                  class="modal-progress-fill"
                  [class.urgent]="sessionTimeout.isUrgent()"
                  [style.width.%]="sessionTimeout.progressPercent()"
                ></div>
              </div>
              <div class="progress-labels">
                <span>{{ locale.t('studio.session.expiringSoon') }}</span>
                <span>{{ sessionTimeout.progressPercent() }}%</span>
              </div>
            </div>

            <p class="modal-desc">
              {{ locale.t('studio.session.extendQuestion') }}
            </p>

            <!-- Configurable Timeout Limit Quick Selector -->
            <div class="config-timeout-box">
              <label class="config-label">{{ locale.t('studio.session.limit') }}</label>
              <div class="timeout-pills">
                @for (m of availableTimeouts; track m) {
                  <button
                    type="button"
                    class="pill-btn"
                    [class.active]="sessionTimeout.timeoutMinutes() === m"
                    (click)="sessionTimeout.setTimeoutMinutes(m)"
                  >
                    {{ locale.t('studio.session.minutes', '', { m: m }) }}
                  </button>
                }
              </div>
            </div>
          </div>

          <footer class="modal-footer">
            <div class="footer-left">
              <button type="button" class="btn-ghost" (click)="sessionTimeout.signOut()">
                {{ locale.t('studio.session.signOutNow') }}
              </button>
            </div>
            <div class="footer-right">
              <button type="button" class="btn-secondary" (click)="sessionTimeout.dismissModal()">
                {{ locale.t('studio.shell.dismiss') }}
              </button>
              <button
                type="button"
                class="btn-primary-glow"
                (click)="sessionTimeout.extendSession()"
                autofocus
              >
                {{ locale.t('studio.session.extend') }}
              </button>
            </div>
          </footer>
        </div>
      </div>
    }
  `,
  styles: [`
    /* ------------------------------------------------------------- */
    /* TOP WARNING BANNER                                            */
    /* ------------------------------------------------------------- */
    .session-top-banner {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 1045;
      background: linear-gradient(90deg, color-mix(in srgb, var(--surface-2) 67%, rgb(255 154 0) 33%) 0%, color-mix(in srgb, var(--surface) 70%, rgb(255 163 0) 30%) 50%, color-mix(in srgb, var(--surface) 66%, rgb(255 134 0) 34%) 100%);
      border-bottom: 1px solid rgba(245, 158, 11, 0.4);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5), 0 0 15px rgba(245, 158, 11, 0.2);
      animation: bannerSlideDown 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      transition: background 0.3s ease, border-color 0.3s ease;
    }

    .session-top-banner.urgent {
      background: linear-gradient(90deg, color-mix(in srgb, var(--surface-2) 54%, rgb(255 0 0) 46%) 0%, color-mix(in srgb, var(--surface) 61%, rgb(255 0 0) 39%) 50%, color-mix(in srgb, var(--surface-2) 54%, rgb(255 0 0) 46%) 100%);
      border-bottom-color: rgba(239, 68, 68, 0.6);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6), 0 0 20px rgba(239, 68, 68, 0.3);
    }

    .banner-content {
      max-width: 1300px;
      margin: 0 auto;
      padding: 0.55rem 1.25rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .banner-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .banner-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--c-yellow);
      animation: pulseAlert 2s infinite ease-in-out;
    }

    .session-top-banner.urgent .banner-icon {
      color: var(--c-red);
    }

    .banner-text {
      font-size: 0.88rem;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }

    .session-top-banner.urgent .banner-text {
      color: var(--text);
    }

    .banner-text strong {
      font-weight: 700;
    }

    .banner-actions {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }

    .btn-extend {
      background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
      color: #fff;
      font-size: 0.82rem;
      font-weight: 700;
      padding: 0.38rem 0.95rem;
      border: 1px solid rgba(251, 191, 36, 0.5);
      border-radius: 6px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(217, 119, 6, 0.4);
      transition: all 0.16s ease;
    }

    .btn-extend:hover {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
      box-shadow: 0 3px 12px rgba(245, 158, 11, 0.5);
      transform: translateY(-1px);
    }

    .btn-signout {
      background: transparent;
      color: var(--text-dim);
      font-size: 0.82rem;
      font-weight: 600;
      padding: 0.38rem 0.75rem;
      border: 1px solid var(--ov-4);
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn-signout:hover {
      background: var(--ov-3);
      color: var(--text);
      border-color: var(--ov-5);
    }

    .banner-progress-track {
      height: 3px;
      width: 100%;
      background: var(--sunk-2);
      overflow: hidden;
    }

    .banner-progress-bar {
      height: 100%;
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
      transition: width 1s linear;
    }

    .banner-progress-bar.urgent {
      background: linear-gradient(90deg, #ef4444, #f87171);
    }

    /* ------------------------------------------------------------- */
    /* MODAL POP-UP                                                  */
    /* ------------------------------------------------------------- */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: color-mix(in srgb, var(--bg) 82%, transparent);
      backdrop-filter: blur(8px);
      z-index: 1090;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      animation: modalFadeIn 0.18s ease-out;
    }

    .timeout-modal {
      background: var(--surface);
      border: 1px solid rgba(245, 158, 11, 0.35);
      border-radius: 14px;
      width: 100%;
      max-width: 480px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7), 0 0 30px rgba(245, 158, 11, 0.2);
      overflow: hidden;
      animation: modalScaleUp 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .modal-header {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 1.2rem 1.4rem;
      border-bottom: 1px solid var(--ov-3);
      background: var(--ov-1);
      position: relative;
    }

    .header-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.35);
      color: var(--c-yellow);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .header-icon-box.urgent {
      background: rgba(239, 68, 68, 0.18);
      border-color: rgba(239, 68, 68, 0.4);
      color: var(--c-red);
    }

    .modal-header h3 {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 700;
      color: var(--text);
    }

    .modal-sub {
      margin: 0.15rem 0 0;
      font-size: 0.78rem;
      color: var(--text-dim);
    }

    .close-btn {
      position: absolute;
      top: 1rem;
      right: 1.1rem;
      background: none;
      border: none;
      font-size: 1.4rem;
      color: var(--text-dim);
      cursor: pointer;
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      transition: all 0.15s ease;
    }

    .close-btn:hover {
      color: var(--text);
      background: var(--ov-3);
    }

    .modal-body {
      padding: 1.4rem;
    }

    .countdown-hero {
      text-align: center;
      padding: 1rem;
      background: var(--sunk-2);
      border: 1px solid var(--ov-2);
      border-radius: 10px;
      margin-bottom: 1.15rem;
    }

    .countdown-label {
      font-size: 0.8rem;
      color: var(--text-dim);
      display: block;
      margin-bottom: 0.35rem;
    }

    .countdown-digits {
      font-size: 2.75rem;
      font-weight: 800;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      letter-spacing: 0.06em;
      color: var(--c-yellow);
      line-height: 1;
      text-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
      transition: color 0.3s ease;
    }

    .countdown-digits.urgent {
      color: var(--c-red);
      text-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
      animation: urgentPulse 1s infinite alternate;
    }

    .modal-progress-container {
      margin-bottom: 1.15rem;
    }

    .modal-progress-track {
      height: 8px;
      background: var(--ov-3);
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 0.35rem;
    }

    .modal-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
      border-radius: 999px;
      transition: width 1s linear;
    }

    .modal-progress-fill.urgent {
      background: linear-gradient(90deg, #ef4444, #f87171);
    }

    .progress-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
      color: var(--muted);
    }

    .modal-desc {
      font-size: 0.86rem;
      color: var(--text-dim);
      line-height: 1.45;
      margin: 0 0 1.25rem;
    }

    .config-timeout-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 0.9rem;
      background: var(--ov-1);
      border: 1px solid var(--ov-2);
      border-radius: 8px;
      gap: 0.75rem;
    }

    .config-label {
      font-size: 0.78rem;
      color: var(--text-dim);
      font-weight: 500;
    }

    .timeout-pills {
      display: flex;
      gap: 0.35rem;
    }

    .pill-btn {
      background: var(--ov-2);
      border: 1px solid var(--ov-4);
      color: var(--text-dim);
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.22rem 0.55rem;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .pill-btn:hover {
      background: var(--ov-3);
      color: var(--text);
    }

    .pill-btn.active {
      background: rgba(245, 158, 11, 0.2);
      border-color: rgba(245, 158, 11, 0.6);
      color: var(--c-yellow);
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.4rem;
      background: var(--sunk-2);
      border-top: 1px solid var(--ov-2);
      gap: 0.75rem;
    }

    .footer-left {
      display: flex;
      align-items: center;
    }

    .footer-right {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .btn-primary-glow {
      background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
      color: #fff;
      border: 1px solid rgba(251, 191, 36, 0.5);
      padding: 0.55rem 1.25rem;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(217, 119, 6, 0.4);
      transition: all 0.16s ease;
    }

    .btn-primary-glow:hover {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
      box-shadow: 0 6px 18px rgba(245, 158, 11, 0.55);
      transform: translateY(-1px);
    }

    .btn-secondary {
      background: var(--ov-2);
      border: 1px solid var(--ov-4);
      color: var(--text-dim);
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn-secondary:hover {
      background: var(--ov-3);
      color: var(--text);
      border-color: var(--ov-5);
    }

    .btn-ghost {
      background: none;
      border: none;
      color: var(--text-dim);
      font-size: 0.82rem;
      font-weight: 500;
      cursor: pointer;
      padding: 0.4rem 0.6rem;
      border-radius: 6px;
      transition: color 0.15s ease;
    }

    .btn-ghost:hover {
      color: var(--c-red);
    }

    /* ------------------------------------------------------------- */
    /* KEYFRAMES                                                     */
    /* ------------------------------------------------------------- */
    @keyframes bannerSlideDown {
      from { transform: translateY(-100%); }
      to { transform: translateY(0); }
    }

    @keyframes modalFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes modalScaleUp {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseAlert {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.7; transform: scale(1.08); }
    }

    @keyframes urgentPulse {
      0% { opacity: 1; }
      100% { opacity: 0.75; }
    }
  `]
})
export class SessionTimeoutComponent {
  protected readonly locale = inject(LocaleService);
  readonly sessionTimeout = inject(SessionTimeoutService);
  readonly auth = inject(AuthService);

  readonly availableTimeouts = [15, 30, 60, 120];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (this.sessionTimeout.showWarningModal() && event.key === 'Enter') {
      this.sessionTimeout.extendSession();
    } else if (this.sessionTimeout.showWarningModal() && event.key === 'Escape') {
      this.sessionTimeout.dismissModal();
    }
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.sessionTimeout.dismissModal();
    }
  }
}

