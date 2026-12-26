import { pluralWord, tr } from './admin-i18n';

/** Plain helpers shared by the Channels and YouTube publishing pages (no Angular in here). */
export { copyText } from '../../core/utils/clipboard';

/** Reads a JSON value kept in this browser; anything unreadable is treated as absent. */
export function readStored(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or a full disk: the choice simply isn't remembered.
  }
}

/** True while the user is typing somewhere, so single-key shortcuts must stay out of the way. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return pluralWord(n, one, many);
}

/** The message of whatever a failed call threw. */
export function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return typeof error === 'string' && error ? error : tr('studio.admin.channel-utils.something-went-wrong');
}

/** Only an https picture is ever used as an image source. */
export function safePicture(url: string | null | undefined): string | null {
  return url?.startsWith('https://') ? url : null;
}

/** Lower-cased and stripped of accents, so "cafe" finds "Café". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
}
