import { Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { titleSlug } from './core/i18n/shell.i18n';
import { LocaleService } from './core/services/locale.service';
import { AppShellComponent } from './layouts/app-shell.component';

const TITLE_SUFFIX = ' - AnimStudio AI';

/** The route's English title (`Story Agent - AnimStudio AI`) in the active UI language. */
export function translateRouteTitle(raw: string, t: (key: string, fallback: string) => string): string {
  const base = raw.endsWith(TITLE_SUFFIX) ? raw.slice(0, -TITLE_SUFFIX.length) : raw;
  const translated = t(`studio.title.${titleSlug(base)}`, base);
  return raw.endsWith(TITLE_SUFFIX) ? `${translated}${TITLE_SUFFIX}` : translated;
}

@Component({
  selector: 'app-root',
  imports: [AppShellComponent],
  template: `<app-shell></app-shell>`,
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly locale = inject(LocaleService);
  // A fresh value on every navigation: the router's own title strategy writes the English title
  // right after NavigationEnd, so even an unchanged title has to be re-applied.
  private readonly routeTitle = signal<string | null>(null, { equal: () => false });

  constructor() {
    // Route titles are written in English in app.routes.ts; show them in the UI language and
    // re-apply whenever the language changes (no reload needed).
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.routeTitle.set(this.deepestTitle(this.router.routerState.snapshot.root)));

    effect(() => {
      const raw = this.routeTitle();
      this.locale.locale();
      this.locale.entries();
      if (raw) this.title.setTitle(translateRouteTitle(raw, (k, f) => this.locale.t(k, f)));
    });
  }

  private deepestTitle(root: ActivatedRouteSnapshot): string | null {
    let title: string | null = null;
    let curr: ActivatedRouteSnapshot | null = root;
    while (curr) {
      if (typeof curr.title === 'string' && curr.title) title = curr.title;
      curr = curr.firstChild;
    }
    return title;
  }
}
