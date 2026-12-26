import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { EcosystemConfigService } from '../../core/services/ecosystem-config.service';
import { LocaleService } from '../../core/services/locale.service';
import { SocialIconComponent } from '../../shared/social-icon.component';
import { INFO_PAGE_STYLES } from './info-page.styles';

/** Where to reach the people behind the studio. Every channel here is a public profile. */
@Component({
  selector: 'app-contact',
  imports: [RouterLink, SocialIconComponent],
  template: `
    <article class="info-page">
      <header class="page-head">
        <div>
          <h1>{{ locale.t('studio.info.contact.title') }}</h1>
          <p class="muted">
            {{ locale.t('studio.info.contact.lead', '', { name: creator().name }) }}
          </p>
        </div>
      </header>

      <div class="contact-grid">
        @for (link of links(); track link.key) {
          <a class="card contact-card" [href]="link.url" target="_blank" rel="noopener noreferrer">
            <span class="contact-icon"><app-social-icon [id]="link.id" [size]="20" /></span>
            <span class="contact-body">
              <strong>{{ link.label }}</strong>
              <span class="contact-handle">{{ link.handle }}</span>
              <span class="contact-desc">{{ link.description }}</span>
            </span>
          </a>
        }
      </div>

      <section class="card">
        <h2>{{ locale.t('studio.info.contact.reportTitle') }}</h2>
        <p>{{ locale.t('studio.info.contact.reportLead') }}</p>
        <ul>
          <li>{{ locale.t('studio.info.contact.report1') }}</li>
          <li>{{ locale.t('studio.info.contact.report2') }}</li>
          <li>{{ locale.t('studio.info.contact.report3') }}</li>
        </ul>
        <p>{{ locale.t('studio.info.contact.noSecrets') }}</p>
      </section>

      <nav class="info-related" [attr.aria-label]="locale.t('studio.info.related')">
        <a routerLink="/terms">{{ locale.t('studio.shell.footer.terms') }}</a>
        <a routerLink="/privacy">{{ locale.t('studio.shell.footer.privacy') }}</a>
        <a routerLink="/projects">{{ locale.t('studio.info.backToStudio') }}</a>
      </nav>
    </article>
  `,
  styles: [INFO_PAGE_STYLES, `
    .contact-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
      gap: .9rem;
      margin-bottom: 1.1rem;
    }

    .contact-card {
      display: flex;
      gap: .85rem;
      align-items: flex-start;
      margin-bottom: 0;
      text-decoration: none;
      color: var(--text);
      transition: border-color .15s ease, transform .15s ease;
    }

    .contact-card:hover {
      border-color: color-mix(in srgb, var(--brand) 55%, var(--border));
      transform: translateY(-1px);
    }

    .contact-icon {
      display: inline-flex;
      padding: .55rem;
      border-radius: 10px;
      background: rgba(108, 140, 255, 0.12);
      color: var(--brand-bright);
    }

    .contact-body {
      display: flex;
      flex-direction: column;
      gap: .15rem;
      min-width: 0;
    }

    .contact-handle {
      color: var(--brand-bright);
      font-size: .82rem;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .contact-desc {
      color: var(--muted);
      font-size: .82rem;
      line-height: 1.5;
    }
  `],
})
export class ContactComponent {
  readonly ecosystem = inject(EcosystemConfigService);
  protected readonly locale = inject(LocaleService);
  private readonly _eco = (() => { this.ecosystem.ensureLoaded(); return true; })();
  readonly creator = computed(() => ({
    name: this.ecosystem.creatorName() || this.locale.t('studio.info.studioTeam'),
    role: this.locale.t('studio.info.creatorRole'),
    portfolioUrl: this.ecosystem.creatorPortfolioUrl(),
  }));
  readonly links = computed(() => {
    const items = this.ecosystem.socialLinks().map((s) => ({
      key: s.key || s.url,
      id: s.platform.toLowerCase(),
      label: s.platform === 'YouTube' ? s.name : s.platform,
      handle: s.handle || s.url,
      url: s.url,
      description: s.description || s.platform,
    }));
    const portfolioUrl = this.ecosystem.creatorPortfolioUrl();
    if (portfolioUrl && !items.some((i) => i.url === portfolioUrl)) {
      items.unshift({
        key: 'portfolio',
        id: 'portfolio',
        label: this.locale.t('studio.info.contact.portfolio'),
        handle: portfolioUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
        url: portfolioUrl,
        description: this.locale.t('studio.info.contact.portfolioDesc'),
      });
    }
    return items;
  });
}
