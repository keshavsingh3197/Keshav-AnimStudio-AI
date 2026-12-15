/**
 * Small formatting helpers for the admin console. Parsing and file stamps are re-exported from
 * the shared core utilities; everything a person reads (relative times, day labels, dates and
 * durations) follows the studio UI language (en-IN / hi-IN).
 */
import { intlLocale, tr } from './admin-i18n';

export { copyText, downloadText } from '../../core/utils/clipboard';
export { dayKey, fileStamp, parseUtc } from '../../core/utils/time-format';

export function relativeTime(then: number, now = Date.now()): string {
  if (Number.isNaN(then)) return '';
  const seconds = Math.round((now - then) / 1000);
  if (seconds < 45) return tr('studio.admin.time.just-now');
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return tr('studio.admin.time.min-ago', [minutes]);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return tr('studio.admin.time.h-ago', [hours]);
  const days = Math.round(hours / 24);
  if (days === 1) return tr('studio.admin.time.yesterday');
  if (days < 30) return tr('studio.admin.time.days-ago', [days]);
  return new Date(then).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "45s", "3m 05s", "2h 10m" - elapsed duration, not clock time. */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const total = Math.round(ms / 1000);
  if (total < 60) return tr('studio.admin.time.dur-s', [total]);
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return tr('studio.admin.time.dur-m-s', [minutes, String(total % 60).padStart(2, '0')]);
  const hours = Math.floor(minutes / 60);
  return tr('studio.admin.time.dur-h-m', [hours, String(minutes % 60).padStart(2, '0')]);
}

function localDay(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayLabel(time: number, now = Date.now()): string {
  if (Number.isNaN(time)) return tr('studio.admin.time.unknown-date');
  const key = localDay(time);
  if (key === localDay(now)) return tr('studio.admin.time.today');
  if (key === localDay(now - 86_400_000)) return tr('studio.admin.time.yesterday-cap');
  return new Date(time).toLocaleDateString(intlLocale(), {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function longDate(time: number, fallback = ''): string {
  return Number.isNaN(time)
    ? fallback
    : new Date(time).toLocaleString(intlLocale(), { dateStyle: 'full', timeStyle: 'medium' });
}
