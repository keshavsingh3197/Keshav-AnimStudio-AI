import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { I18N_SHELL } from '../i18n/shell.i18n';
// Feature-area dictionaries (admin, clips, live, story, video) are loaded in a dedicated
// lazy chunk via ../i18n/area-dictionaries during app initialization to keep the initial
// bundle within budget while still having all keys ready before first render.

export interface EffectiveLocalizationPolicyDto {
  siteKey: string;
  defaultLocale: string;
  enabledLocales: string[];
  allowVisitorLanguageSwitch: boolean;
  showLanguagePicker: boolean;
  forceLocale: boolean;
  controlledBy: string;
  overrideCentralLocalization: boolean;
  uiOnlyNote: boolean;
}

export interface LocalizationBundleResponse {
  locale: string;
  version: string;
  policy: EffectiveLocalizationPolicyDto;
  entries: Record<string, string>;
  source: string;
}

export interface StudioLocalizationConfig {
  overrideCentralLocalization: boolean;
  defaultLocale: string;
  enabledLocales: string[];
  allowVisitorLanguageSwitch: boolean;
  showLanguagePicker: boolean;
  forceLocale: boolean;
}

export interface SiteLocalizationAdminStateResponse {
  centralAdminPolicy: EffectiveLocalizationPolicyDto;
  localSettings: StudioLocalizationConfig;
  effectivePolicy: EffectiveLocalizationPolicyDto;
}

export interface UpdateSiteLocalizationRequest {
  overrideCentralLocalization: boolean;
  defaultLocale: string;
  enabledLocales: string[];
  allowVisitorLanguageSwitch: boolean;
  showLanguagePicker: boolean;
  forceLocale: boolean;
}

/** The only UI languages the studio supports. Content language (scripts, voices) is separate. */
export type UiLocale = 'en' | 'hi';
export const UI_LOCALES: readonly UiLocale[] = ['en', 'hi'];

/** Shared family cookie holding the visitor's chosen UI language. */
export const LANG_COOKIE = 'ks_lang';
/** Legacy per-app key; still written, and migrated into the cookie when found alone. */
export const LEGACY_STORAGE_KEY = 'studio_locale';
const COOKIE_MAX_AGE = 31536000;

/** A per-area translation dictionary: every key carries both an English and a Hindi value. */
export interface AreaDictionary {
  readonly en: Readonly<Record<string, string>>;
  readonly hi: Readonly<Record<string, string>>;
}

const BUILTIN_EN: Record<string, string> = {
  'studio.nav.projects': 'Projects',
  'studio.nav.group.create': 'Create',
  'studio.nav.group.lab': 'AI Lab',
  'studio.nav.group.library': 'Library',
  'studio.nav.group.publish': 'Publish & Live',
  'studio.nav.story-agent': 'Story Agent',
  'studio.nav.animals': 'Animal Reels',
  'studio.nav.comedy': 'Comedy',
  'studio.nav.shorts': 'Shorts',
  'studio.nav.drop-studio': 'Drop Clips',
  'studio.nav.calendar': 'Calendar',
  'studio.nav.studio-vault': 'Creative Vault',
  'studio.nav.effects': 'Effects & Memes',
  'studio.nav.clips': 'Video Editor',
  'studio.nav.tools': 'Media Studio',
  'studio.nav.release': 'Music Release',
  'studio.nav.songs': 'Songs',
  'studio.nav.youtube': 'YouTube',
  'studio.nav.queue': 'Publishing',
  'studio.nav.automation': 'Auto Post',
  'studio.nav.details': 'Video Details',
  'studio.nav.live': 'Go Live',
  'studio.nav.camera': 'Camera Studio',
  'studio.nav.motion-copy': 'Motion Copy',
  'studio.nav.video-cartoon': 'Video → Cartoon',
  'studio.nav.animate': 'Animate Lab',
  'studio.nav.collab': 'Duet & Reaction',
  'studio.nav.logs': 'Logs',
  'studio.nav.admin': 'Admin',
  'studio.nav.settings': 'Admin',
  'studio.ui.signIn': 'Sign in',
  'studio.ui.signOut': 'Sign out',
  'studio.ui.credits': 'Credits',
  'studio.ui.activity': 'Activity',
  'studio.ui.themeLight': 'Light',
  'studio.ui.themeDark': 'Dark',
  'studio.language.label': 'Studio UI Language',
  'studio.language.uiOnlyNote': 'UI labels only — video & song audio language is set per job',
  'ecosystem.language.label': 'Language',
};

const BUILTIN_HI: Record<string, string> = {
  'studio.nav.projects': 'प्रोजेक्ट्स',
  'studio.nav.group.create': 'बनाएँ',
  'studio.nav.group.lab': 'AI लैब',
  'studio.nav.group.library': 'लाइब्रेरी',
  'studio.nav.group.publish': 'पब्लिश व लाइव',
  'studio.nav.story-agent': 'स्टोरी एजेंट',
  'studio.nav.animals': 'एनिमल रील्स',
  'studio.nav.comedy': 'कॉमेडी',
  'studio.nav.shorts': 'शॉर्ट्स',
  'studio.nav.drop-studio': 'ड्रॉप क्लिप्स',
  'studio.nav.calendar': 'कैलेंडर',
  'studio.nav.studio-vault': 'क्रिएटिव वॉल्ट',
  'studio.nav.effects': 'इफेक्ट्स व मीम्स',
  'studio.nav.clips': 'वीडियो एडिटर',
  'studio.nav.tools': 'मीडिया स्टूडियो',
  'studio.nav.release': 'म्यूजिक रिलीज़',
  'studio.nav.songs': 'गीत स्टूडियो',
  'studio.nav.youtube': 'यूट्यूब',
  'studio.nav.queue': 'पब्लिशिंग',
  'studio.nav.automation': 'ऑटो पोस्ट',
  'studio.nav.details': 'वीडियो विवरण',
  'studio.nav.live': 'गो लाइव',
  'studio.nav.camera': 'कैमरा स्टूडियो',
  'studio.nav.motion-copy': 'मोशन कॉपी',
  'studio.nav.video-cartoon': 'वीडियो → कार्टून',
  'studio.nav.animate': 'एनिमेट लैब',
  'studio.nav.collab': 'डुएट व रिएक्शन',
  'studio.nav.logs': 'लॉग्स',
  'studio.nav.admin': 'एडमिन',
  'studio.nav.settings': 'एडमिन',
  'studio.ui.signIn': 'साइन इन',
  'studio.ui.signOut': 'साइन आउट',
  'studio.ui.credits': 'क्रेडिट्स',
  'studio.ui.activity': 'गतिविधि',
  'studio.ui.themeLight': 'लाइट',
  'studio.ui.themeDark': 'डार्क',
  'studio.language.label': 'स्टूडियो UI भाषा',
  'studio.language.uiOnlyNote': 'केवल स्टूडियो UI लेबल — वीडियो व गीत की ऑडियो भाषा प्रत्येक जॉब से अलग तय होती है',
  'ecosystem.language.label': 'भाषा',
};

// --- area dictionaries ---
// Shell dictionary is bundled eagerly; the 5 feature-area dictionaries load via loadAreaDictionaries().
export const AREA_DICTIONARIES: readonly AreaDictionary[] = [
  I18N_SHELL,
];
// --- end area dictionaries ---

let EN_MAP: Readonly<Record<string, string>> = Object.freeze(
  Object.assign({}, BUILTIN_EN, ...AREA_DICTIONARIES.map((d) => d.en)),
);
let HI_MAP: Readonly<Record<string, string>> = Object.freeze(
  Object.assign({}, EN_MAP, BUILTIN_HI, ...AREA_DICTIONARIES.map((d) => d.hi)),
);
let areaDictionariesPromise: Promise<void> | null = null;

function ensureAreaDictionaries(): Promise<void> {
  if (!areaDictionariesPromise) {
    areaDictionariesPromise = import('../i18n/area-dictionaries').then(({ EXTRA_AREA_DICTIONARIES }) => {
      EN_MAP = Object.freeze(
        Object.assign({}, EN_MAP, ...EXTRA_AREA_DICTIONARIES.map((d) => d.en)),
      );
      HI_MAP = Object.freeze(
        Object.assign({}, EN_MAP, HI_MAP, ...EXTRA_AREA_DICTIONARIES.map((d) => d.hi)),
      );
    });
  }
  return areaDictionariesPromise;
}

/** Strict validation: only exactly `hi` or `en` (case/space-insensitive) is a UI locale. */
export function asUiLocale(value: unknown): UiLocale | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  return v === 'hi' || v === 'en' ? v : null;
}

/** Base-language match for a BCP-47 tag (`hi-IN` → `hi`, `en-GB` → `en`, `fr` → null). */
export function baseUiLocale(tag: unknown): UiLocale | null {
  if (typeof tag !== 'string') return null;
  return asUiLocale(tag.trim().split(/[-_]/)[0]);
}

export interface UiLocaleInputs {
  policy?: Pick<EffectiveLocalizationPolicyDto, 'forceLocale' | 'defaultLocale'> &
    Partial<Pick<EffectiveLocalizationPolicyDto, 'enabledLocales'>> | null;
  /** Value of the shared `ks_lang` cookie. */
  cookie?: string | null;
  /** Value of the legacy `studio_locale` localStorage key. */
  legacy?: string | null;
  /** navigator.languages (or `[navigator.language]`). */
  languages?: readonly string[] | null;
}

/**
 * The UI language contract shared by the family apps:
 * forced policy locale → visitor cookie → legacy key → browser languages → policy default → `en`.
 * A site default never overrides the browser when the visitor has not chosen.
 */
export function resolveUiLocale(input: UiLocaleInputs): UiLocale {
  const policy = input.policy ?? null;
  const enabled = (policy?.enabledLocales ?? [])
    .map(asUiLocale)
    .filter((l): l is UiLocale => l !== null);
  const allowed = (l: UiLocale | null): l is UiLocale => l !== null && (enabled.length === 0 || enabled.includes(l));

  const policyDefault = asUiLocale(policy?.defaultLocale);
  if (policy?.forceLocale && policyDefault) return policyDefault;

  const cookie = asUiLocale(input.cookie);
  if (allowed(cookie)) return cookie;
  const legacy = asUiLocale(input.legacy);
  if (allowed(legacy)) return legacy;
  for (const tag of input.languages ?? []) {
    const base = baseUiLocale(tag);
    if (allowed(base)) return base;
  }
  if (allowed(policyDefault)) return policyDefault;
  return enabled[0] ?? 'en';
}

/** The `ks_lang` cookie string for a host: family-wide on keshavsingh.in, host-only elsewhere. */
export function buildLangCookie(locale: UiLocale, hostname: string, https: boolean): string {
  const host = (hostname || '').toLowerCase();
  const family = host === 'keshavsingh.in' || host.endsWith('.keshavsingh.in');
  return [
    `${LANG_COOKIE}=${locale}`,
    'path=/',
    `max-age=${COOKIE_MAX_AGE}`,
    'SameSite=Lax',
    ...(https ? ['Secure'] : []),
    ...(family ? ['Domain=.keshavsingh.in'] : []),
  ].join('; ');
}

/** Reads one cookie value from a `document.cookie` string. */
export function readCookie(cookieString: string, name: string): string | null {
  for (const part of (cookieString || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

/** Replaces `{name}` placeholders with values; unknown placeholders are left as-is. */
export function interpolate(text: string, params?: Record<string, string | number | null | undefined>): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const v = params[name];
    return v === undefined || v === null ? whole : String(v);
  });
}

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly http = inject(HttpClient);
  private readonly doc = inject(DOCUMENT);
  private readonly apiBase = `${environment.apiUrl}/api`;
  private initialized = false;

  readonly policy = signal<EffectiveLocalizationPolicyDto>({
    siteKey: 'studio',
    defaultLocale: 'en',
    enabledLocales: ['en', 'hi'],
    allowVisitorLanguageSwitch: true,
    showLanguagePicker: true,
    forceLocale: false,
    controlledBy: 'admin',
    overrideCentralLocalization: false,
    uiOnlyNote: true,
  });
  readonly locale = signal<UiLocale>(this.resolve(null));
  readonly entries = signal<Readonly<Record<string, string>>>(this.fallbackMap(this.locale()));

  /** True while the UI is in Hindi. */
  readonly isHindi = computed(() => this.locale() === 'hi');
  /** Intl tag for dates and numbers: `hi-IN` or `en-IN`. */
  readonly intlLocale = computed(() => (this.locale() === 'hi' ? 'hi-IN' : 'en-IN'));

  readonly canSwitch = computed(() => {
    const p = this.policy();
    return p.allowVisitorLanguageSwitch && !p.forceLocale && this.availableLanguages().length > 1;
  });

  readonly showPicker = computed(() => this.policy().showLanguagePicker && this.canSwitch());
  readonly availableLanguages = computed<UiLocale[]>(() => {
    const list = (this.policy().enabledLocales ?? []).map(asUiLocale).filter((l): l is UiLocale => l !== null);
    return list.length ? UI_LOCALES.filter((l) => list.includes(l)) : [...UI_LOCALES];
  });

  constructor() {
    this.migrateLegacyChoice();
    this.applyDocumentLang(this.locale());
    void this.loadAreaDictionaries();
  }

  /** Loads the 5 feature-area dictionaries once (awaited by app initializer before first render). */
  loadAreaDictionaries(): Promise<void> {
    return ensureAreaDictionaries().then(() => {
      this.entries.update((current) => ({ ...this.fallbackMap(this.locale()), ...current }));
    });
  }

  /** Fetches the server text bundle and policy once (called by the app shell). */
  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.loadBundle(this.locale());
  }

  /**
   * Translated text for `key` in the active UI language. Missing Hindi falls back to English,
   * then to `fallback`, then to the key itself. `{name}` placeholders are filled from `params`.
   */
  t(key: string, fallback?: string, params?: Record<string, string | number | null | undefined>): string {
    const hit = this.entries()[key] ?? this.fallbackMap(this.locale())[key];
    const raw = hit || (fallback !== undefined ? fallback : key);
    return interpolate(raw, params);
  }

  tabLabel(tabId: string, fallback: string): string {
    return this.t(`studio.nav.${tabId}`, fallback);
  }

  /** Date/time in the active UI language (`hi-IN` / `en-IN`). Empty for missing/invalid input. */
  formatDate(value: string | number | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string {
    if (value === null || value === undefined || value === '') return '';
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(this.intlLocale(), options ?? { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  }

  /** Number in the active UI language (`hi-IN` / `en-IN`). */
  formatNumber(value: number | null | undefined, options?: Intl.NumberFormatOptions): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return '';
    return new Intl.NumberFormat(this.intlLocale(), options).format(value);
  }

  /** Visitor picks a language: persisted (cookie + legacy key) and applied without reload. */
  setLocale(code: string): void {
    const next = asUiLocale(code);
    if (!next) return;
    if (!this.canSwitch()) return;
    if (!this.availableLanguages().includes(next)) return;
    this.persistChoice(next);
    this.switchTo(next);
  }

  loadBundle(code?: string): void {
    const requested = asUiLocale(code) ?? this.locale();
    this.applyDocumentLang(requested);
    this.http
      .get<ApiResponse<LocalizationBundleResponse> | LocalizationBundleResponse>(
        `${this.apiBase}/i18n/bundle/${encodeURIComponent(requested)}`,
      )
      .pipe(
        map((res) => (res && 'data' in res && res.data ? res.data : (res as LocalizationBundleResponse))),
        catchError(() => of(null)),
      )
      .subscribe((bundle) => {
        if (!bundle) return;
        if (bundle.policy) this.policy.set(bundle.policy);
        // The bundle's own locale may be the site default; the visitor/browser choice still wins.
        const effective = this.resolve(this.policy());
        if (effective !== requested) {
          // Either a forced/disabled policy moved us, or this response is stale (a newer switch
          // already requested the current locale's bundle).
          if (effective !== this.locale()) this.switchTo(effective);
          return;
        }
        // A newer switch happened while this was in flight: ignore the stale bundle.
        if (this.locale() !== requested) return;
        const serverLocale = asUiLocale(bundle.locale);
        this.entries.set({
          ...this.fallbackMap(requested),
          ...(serverLocale === null || serverLocale === requested ? bundle.entries ?? {} : {}),
        });
      });
  }

  getAdminState() {
    return this.http
      .get<ApiResponse<SiteLocalizationAdminStateResponse>>(`${this.apiBase}/settings/localization`)
      .pipe(map((r) => r.data!));
  }

  updateAdminState(req: UpdateSiteLocalizationRequest) {
    return this.http
      .put<ApiResponse<SiteLocalizationAdminStateResponse>>(`${this.apiBase}/settings/localization`, req)
      .pipe(
        map((r) => {
          const state = r.data!;
          this.applyPolicyUpdate(state.effectivePolicy);
          return state;
        }),
      );
  }

  applyPolicyUpdate(effectivePolicy: EffectiveLocalizationPolicyDto): void {
    this.policy.set(effectivePolicy);
    const effective = this.resolve(effectivePolicy);
    if (effective !== this.locale()) {
      this.switchTo(effective);
    } else {
      this.loadBundle(effective);
    }
  }

  private switchTo(next: UiLocale): void {
    this.locale.set(next);
    this.entries.set(this.fallbackMap(next));
    this.applyDocumentLang(next);
    this.loadBundle(next);
  }

  private resolve(policy: EffectiveLocalizationPolicyDto | null): UiLocale {
    return resolveUiLocale({
      policy,
      cookie: this.readCookieValue(),
      legacy: this.readLegacy(),
      languages: this.browserLanguages(),
    });
  }

  /** A choice saved only under the old per-app key is copied into the shared cookie once. */
  private migrateLegacyChoice(): void {
    if (asUiLocale(this.readCookieValue())) return;
    const legacy = asUiLocale(this.readLegacy());
    if (legacy) this.writeCookie(legacy);
  }

  private persistChoice(locale: UiLocale): void {
    this.writeCookie(locale);
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, locale);
    } catch {
      // Private mode / storage disabled: the cookie still carries the choice.
    }
  }

  private writeCookie(locale: UiLocale): void {
    try {
      const loc = this.doc.location;
      this.doc.cookie = buildLangCookie(locale, loc?.hostname ?? '', loc?.protocol === 'https:');
    } catch {
      // Cookies unavailable (sandboxed frame): keep the in-memory choice.
    }
  }

  private readCookieValue(): string | null {
    try {
      return readCookie(this.doc.cookie ?? '', LANG_COOKIE);
    } catch {
      return null;
    }
  }

  private readLegacy(): string | null {
    try {
      return localStorage.getItem(LEGACY_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private browserLanguages(): readonly string[] {
    try {
      const nav = this.doc.defaultView?.navigator;
      if (!nav) return [];
      if (nav.languages?.length) return nav.languages;
      return nav.language ? [nav.language] : [];
    } catch {
      return [];
    }
  }

  private applyDocumentLang(code: UiLocale): void {
    try {
      this.doc.documentElement.lang = code;
    } catch {
      // SSR/test safe
    }
  }

  private fallbackMap(code: UiLocale): Readonly<Record<string, string>> {
    return code === 'hi' ? HI_MAP : EN_MAP;
  }
}
