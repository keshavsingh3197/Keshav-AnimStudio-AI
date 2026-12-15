import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { EcosystemConfigService } from '../../core/services/ecosystem-config.service';
import { LocaleService } from '../../core/services/locale.service';
import { INFO_PAGE_STYLES } from './info-page.styles';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  template: `
    <article class="info-page">
      <header class="page-head">
        <div>
          <h1>{{ locale.t('studio.info.privacy.title') }}</h1>
          <p class="muted">{{ locale.t('studio.info.privacy.lead') }}</p>
          <span class="info-updated">{{ locale.t('studio.info.lastUpdated', '', { date: updated() }) }}</span>
        </div>
      </header>

      <section>
        <h2>{{ locale.t('studio.info.privacy.collectTitle') }}</h2>
        <ul>
          <li><strong>{{ locale.t('studio.info.privacy.accountLabel') }}</strong> - {{ locale.t('studio.info.privacy.account') }}</li>
          <li><strong>{{ locale.t('studio.info.privacy.contentLabel') }}</strong> - {{ locale.t('studio.info.privacy.content') }}</li>
          <li><strong>{{ locale.t('studio.info.privacy.connectedLabel') }}</strong> - {{ locale.t('studio.info.privacy.connected') }}</li>
          <li><strong>{{ locale.t('studio.info.privacy.securityLabel') }}</strong> - {{ locale.t('studio.info.privacy.security') }}</li>
        </ul>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.privacy.useTitle') }}</h2>
        <p>{{ locale.t('studio.info.privacy.use') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.privacy.sessionsTitle') }}</h2>
        <p>{{ locale.t('studio.info.privacy.sessions') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.privacy.thirdTitle') }}</h2>
        <p>{{ locale.t('studio.info.privacy.third') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.privacy.choicesTitle') }}</h2>
        <p>
          {{ locale.t('studio.info.privacy.choices') }}
          <a routerLink="/contact">{{ locale.t('studio.info.privacy.choicesLink', '', { name: creator().name }) }}</a>{{ locale.t('studio.info.privacy.choicesEnd') }}
        </p>
      </section>

      <nav class="info-related" [attr.aria-label]="locale.t('studio.info.related')">
        <a routerLink="/terms">{{ locale.t('studio.shell.footer.terms') }}</a>
        <a routerLink="/contact">{{ locale.t('studio.shell.footer.contact') }}</a>
        <a routerLink="/projects">{{ locale.t('studio.info.backToStudio') }}</a>
      </nav>
    </article>
  `,
  styles: [INFO_PAGE_STYLES],
})
export class PrivacyComponent {
  readonly ecosystem = inject(EcosystemConfigService);
  protected readonly locale = inject(LocaleService);
  private readonly _eco = (() => { this.ecosystem.ensureLoaded(); return true; })();
  readonly creator = computed(() => ({
    name: this.ecosystem.creatorName() || this.locale.t('studio.info.studioAdmin'),
    portfolioUrl: this.ecosystem.creatorPortfolioUrl(),
  }));
  readonly updated = computed(() => {
    const raw = this.ecosystem.legalUpdatedDate();
    // ISO dates are shown in the UI language; any other admin-typed text is shown as typed.
    if (raw && !/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw;
    return this.locale.formatDate(raw || new Date(), { dateStyle: 'medium' }) || raw;
  });
}
