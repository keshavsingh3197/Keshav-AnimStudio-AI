/** Shared UTC timestamp, relative time, and duration formatting utilities. */

/** The API sends UTC; a value without a zone would otherwise be read as local time. */
export function parseUtc(iso: string | null | undefined): number {
  if (!iso) return Number.NaN;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso);
  return Date.parse(hasZone ? iso : `${iso}Z`);
}

export function relativeTime(then: number, now = Date.now()): string {
  if (Number.isNaN(then)) return '';
  const seconds = Math.round((now - then) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(then).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "45s", "3m 05s", "2h 10m" - elapsed duration, not clock time. */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const total = Math.round(ms / 1000);
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}m ${String(total % 60).padStart(2, '0')}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
}

function localDay(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayKey(time: number): string {
  return Number.isNaN(time) ? 'unknown' : localDay(time);
}

export function dayLabel(time: number, now = Date.now()): string {
  if (Number.isNaN(time)) return 'Unknown date';
  const key = localDay(time);
  if (key === localDay(now)) return 'Today';
  if (key === localDay(now - 86_400_000)) return 'Yesterday';
  return new Date(time).toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function longDate(time: number, fallback = ''): string {
  return Number.isNaN(time)
    ? fallback
    : new Date(time).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'medium' });
}

/** yyyymmddhhmm in local time, for export file names. */
export function fileStamp(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}${p(date.getHours())}${p(date.getMinutes())}`;
}
