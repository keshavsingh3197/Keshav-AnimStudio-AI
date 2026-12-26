import { Pipe, PipeTransform, inject } from '@angular/core';
import { LocaleService } from '../../../core/services/locale.service';
import { I18N_CLIPS } from '../../../core/i18n/clips.i18n';

/**
 * UI-language text for the editor, media, asset, import and kit screens.
 *
 * Only the interface language (hi | en, chosen in the shell's picker) is handled here.
 * Story, script, voice and subtitle languages are content settings and are never touched.
 *
 * - `{{ 'studio.clips.x.y' | st : a : b }}` looks a key up and fills `{0}`, `{1}`.
 * - `{{ someLabel | stEn }}` translates an English label that comes from data (presets,
 *   options) by finding the key whose English text it is; unknown text is shown unchanged.
 * - `ui('English text {0}', a)` does the same from TypeScript (status lines, toasts,
 *   confirm dialogs), and `uiMark('Label')` only marks data labels for the dictionary.
 */

let activeLocale: LocaleService | null = null;
let reverseIndex: Map<string, string> | null = null;

/** Called by the pipes (and by services that build messages) so `ui()` can follow the picker. */
export function registerStudioLocale(locale: LocaleService): LocaleService {
  activeLocale = locale;
  return locale;
}

function keyForEnglish(text: string): string | undefined {
  if (!reverseIndex) {
    reverseIndex = new Map();
    for (const [key, value] of Object.entries(I18N_CLIPS.en as Record<string, string>)) {
      if (!reverseIndex.has(value)) reverseIndex.set(value, key);
    }
  }
  return reverseIndex.get(text);
}

/** Replaces `{n}` placeholders; a translation may reorder or omit them. */
export function fillStudioText(text: string, args: readonly unknown[]): string {
  if (!args.length) return text;
  return text.replace(/\{(\d+)\}/g, (_m, i: string) => {
    const v = args[Number(i)];
    return v === null || v === undefined ? '' : String(v);
  });
}

/** Looks a `studio.*` key up in the active UI language. */
export function uiKey(key: string, ...args: unknown[]): string {
  const english = (I18N_CLIPS.en as Record<string, string>)[key] ?? key;
  const text = activeLocale ? activeLocale.t(key, english) : english;
  return fillStudioText(text, args);
}

/** Translates an English UI string (with `{n}` placeholders) into the active UI language. */
export function ui(english: string, ...args: unknown[]): string {
  const key = keyForEnglish(english);
  if (!key || !activeLocale) return fillStudioText(english, args);
  return fillStudioText(activeLocale.t(key, english), args);
}

/** Marks an English data label for the dictionary; translate it where it is shown (`stEn` / `ui`). */
export function uiMark<T extends string>(english: T): T {
  return english;
}

/** BCP-47 tag for Intl formatting in the active UI language. */
export function uiIntlLocale(): string {
  return activeLocale?.locale() === 'hi' ? 'hi-IN' : 'en-IN';
}

@Pipe({ name: 'st', standalone: true, pure: false })
export class StudioTextPipe implements PipeTransform {
  private readonly i18n = inject(LocaleService);

  constructor() {
    registerStudioLocale(this.i18n);
  }

  transform(key: string, ...args: unknown[]): string {
    const english = (I18N_CLIPS.en as Record<string, string>)[key] ?? key;
    return fillStudioText(this.i18n.t(key, english), args);
  }
}

@Pipe({ name: 'stEn', standalone: true, pure: false })
export class StudioEnglishTextPipe implements PipeTransform {
  private readonly i18n = inject(LocaleService);

  constructor() {
    registerStudioLocale(this.i18n);
  }

  transform(english: string | null | undefined, ...args: unknown[]): string {
    if (english === null || english === undefined) return '';
    this.i18n.locale();
    return ui(english, ...args);
  }
}

const DATE_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  short: { day: 'numeric', month: 'numeric', year: '2-digit', hour: 'numeric', minute: '2-digit' },
  medium: { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' },
  date: { day: 'numeric', month: 'short', year: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
};

/** Date/time in the active UI language (hi-IN / en-IN). */
export function uiDate(value: string | number | Date | null | undefined, style = 'medium'): string {
  if (value === null || value === undefined || value === '') return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(uiIntlLocale(), DATE_STYLES[style] ?? DATE_STYLES['medium']).format(d);
}

@Pipe({ name: 'stDate', standalone: true, pure: false })
export class StudioDatePipe implements PipeTransform {
  private readonly i18n = inject(LocaleService);

  constructor() {
    registerStudioLocale(this.i18n);
  }

  transform(value: string | number | Date | null | undefined, style = 'medium'): string {
    this.i18n.locale();
    return uiDate(value, style);
  }
}
