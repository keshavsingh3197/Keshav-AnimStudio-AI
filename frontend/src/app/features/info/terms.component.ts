import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { EcosystemConfigService } from '../../core/services/ecosystem-config.service';
import { LocaleService } from '../../core/services/locale.service';
import { INFO_PAGE_STYLES } from './info-page.styles';

@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  template: `
    <article class="info-page">
      <header class="page-head">
        <div>
          <h1>{{ locale.t('studio.info.terms.title') }}</h1>
          <p class="muted">{{ locale.t('studio.info.terms.lead') }}</p>
          <span class="info-updated">{{ locale.t('studio.info.lastUpdated', '', { date: updated() }) }}</span>
        </div>
      </header>

      <section>
        <h2>{{ locale.t('studio.info.terms.s1Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s1', '', { name: creator().name }) }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s2Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s2') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s3Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s3a') }}</p>
        <p>{{ locale.t('studio.info.terms.s3b') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s4Title') }}</h2>
        <ul>
          <li>{{ locale.t('studio.info.terms.s4a') }}</li>
          <li>{{ locale.t('studio.info.terms.s4b') }}</li>
          <li>{{ locale.t('studio.info.terms.s4c') }}</li>
          <li>{{ locale.t('studio.info.terms.s4d') }}</li>
        </ul>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s5Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s5') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s6Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s6') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s7Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s7') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s8Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s8') }}</p>
      </section>

      <section>
        <h2>{{ locale.t('studio.info.terms.s9Title') }}</h2>
        <p>{{ locale.t('studio.info.terms.s9') }} <a routerLink="/contact">{{ locale.t('studio.shell.footer.contact') }}</a>.</p>
      </section>

      <nav class="info-related" [attr.aria-label]="locale.t('studio.info.related')">
        <a routerLink="/privacy">{{ locale.t('studio.shell.footer.privacy') }}</a>
        <a routerLink="/contact">{{ locale.t('studio.shell.footer.contact') }}</a>
        <a routerLink="/projects">{{ locale.t('studio.info.backToStudio') }}</a>
      </nav>
    </article>
  `,
  styles: [INFO_PAGE_STYLES],
})
export class TermsComponent {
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
