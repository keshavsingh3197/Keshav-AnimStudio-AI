import { inject } from '@angular/core';

import { I18N_ADMIN } from '../../core/i18n/admin.i18n';
import { LocaleService } from '../../core/services/locale.service';

/**
 * UI-language helpers for the admin console.
 *
 * Every visible admin string lives in core/i18n/admin.i18n.ts (en + hi) under studio.admin.*
 * and is looked up through LocaleService, so switching the studio UI language re-renders
 * every screen without a reload (the lookup reads the locale signals).
 *
 * `tr` is usable outside an injection context (logic files, registries, getters): it uses the
 * LocaleService the first admin component registered, and plain English before that (unit
 * tests of the logic files run without Angular and keep seeing the English text).
 *
 * This is the interface language only - content languages (story/script/voice/subtitle) are
 * data and are never translated here.
 */
export type TParams = readonly unknown[] | Readonly<Record<string, unknown>>;

const EN: Readonly<Record<string, string>> = I18N_ADMIN.en;

let active: LocaleService | null = null;

/** Replaces {0}, {1} / {name} placeholders. A missing value leaves an empty string. */
export function fmt(text: string, params?: TParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_m, k: string) => {
    const v = (params as Record<string, unknown>)[k];
    return v === null || v === undefined ? '' : String(v);
  });
}

/** Translates an admin key in the active UI language. */
export function tr(key: string, params?: TParams): string {
  const text = active ? active.t(key, EN[key] ?? key) : (EN[key] ?? key);
  return fmt(text, params);
}

/** The active UI language: 'hi' or 'en'. */
export function uiLocale(): 'hi' | 'en' {
  return active?.locale() === 'hi' ? 'hi' : 'en';
}

/** The Intl locale for the active UI language. */
export function intlLocale(): 'hi-IN' | 'en-IN' {
  return uiLocale() === 'hi' ? 'hi-IN' : 'en-IN';
}

export type AdminT = (key: string, params?: TParams) => string;

/** Call from a component field initializer: `readonly t = injectAdminT();` */
export function injectAdminT(): AdminT {
  active = inject(LocaleService);
  return tr;
}

type DateInput = Date | string | number | null | undefined;

const DATE_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  short: { dateStyle: 'short', timeStyle: 'short' },
  medium: { dateStyle: 'medium', timeStyle: 'medium' },
  mediumDate: { dateStyle: 'medium' },
  shortDate: { dateStyle: 'short' },
  longDate: { dateStyle: 'long' },
  shortTime: { timeStyle: 'short' },
  mediumTime: { timeStyle: 'medium' },
};

/** Formats a date in the active UI language; style names match Angular's date pipe presets. */
export function fmtDate(value: DateInput, style = 'mediumDate'): string {
  if (value === null || value === undefined || value === '') return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(intlLocale(), DATE_STYLES[style] ?? DATE_STYLES['mediumDate']).format(d);
}

/** Formats a date with explicit Intl options in the active UI language. */
export function fmtDateOpts(value: DateInput, opts: Intl.DateTimeFormatOptions): string {
  if (value === null || value === undefined || value === '') return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(intlLocale(), opts).format(d);
}

/**
 * "3 channels" in English; in Hindi the count and the Hindi noun ("3 चैनल" - Hindi nouns here
 * take no plural suffix). `one` is an English noun with a studio.admin.noun.* entry, or text
 * that is already translated (it is then used as it is).
 */
export function pluralWord(n: number, one: string, many = `${one}s`): string {
  if (uiLocale() === 'hi') {
    const key = `studio.admin.noun.${one}`;
    const word = tr(key);
    return `${fmtNum(n)} ${word === key ? one : word}`;
  }
  return `${n} ${n === 1 ? one : many}`;
}

/** Formats a number in the active UI language; `maxFraction` mirrors the number pipe's '1.0-N'. */
export function fmtNum(value: number | null | undefined, maxFraction = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: maxFraction }).format(value);
}
