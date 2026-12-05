import { dayKey, dayLabel, fileStamp, formatDuration, longDate, parseUtc, relativeTime } from './admin-format';

describe('parseUtc', () => {
  it('reads a value without a zone as UTC, not local time', () => {
    expect(parseUtc('2026-01-01T00:00:00')).toBe(Date.UTC(2026, 0, 1));
    expect(parseUtc('2026-01-01T00:00:00Z')).toBe(Date.UTC(2026, 0, 1));
  });

  it('respects an explicit offset', () => {
    expect(parseUtc('2026-01-01T00:00:00+05:30')).toBe(Date.UTC(2025, 11, 31, 18, 30));
  });

  it('is NaN when there is nothing to read', () => {
    expect(parseUtc(null)).toBeNaN();
    expect(parseUtc(undefined)).toBeNaN();
    expect(parseUtc('')).toBeNaN();
  });
});

describe('relativeTime', () => {
  const now = Date.UTC(2026, 5, 1, 12);
  const ago = (ms: number) => relativeTime(now - ms, now);

  it('counts up from "just now" to days', () => {
    expect(ago(10_000)).toBe('just now');
    expect(ago(5 * 60_000)).toBe('5 min ago');
    expect(ago(3 * 3_600_000)).toBe('3 h ago');
    expect(ago(24 * 3_600_000)).toBe('yesterday');
    expect(ago(10 * 86_400_000)).toBe('10 days ago');
  });

  it('switches to a date after a month, and is empty for no time', () => {
    expect(ago(40 * 86_400_000)).not.toContain('ago');
    expect(relativeTime(Number.NaN, now)).toBe('');
  });
});

describe('formatDuration', () => {
  it('reads as seconds, minutes or hours', () => {
    expect(formatDuration(45_000)).toBe('45s');
    expect(formatDuration(185_000)).toBe('3m 05s');
    expect(formatDuration(7_800_000)).toBe('2h 10m');
  });

  it('rounds 59.6 s up into the next minute', () => {
    expect(formatDuration(59_600)).toBe('1m 00s');
  });

  it('shows a dash for no duration', () => {
    expect(formatDuration(-1)).toBe('—');
    expect(formatDuration(Number.NaN)).toBe('—');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('days', () => {
  const now = new Date(2026, 2, 9, 12).getTime();

  it('keys a time by its local day', () => {
    expect(dayKey(new Date(2026, 2, 9, 1).getTime())).toBe('2026-03-09');
    expect(dayKey(Number.NaN)).toBe('unknown');
  });

  it('labels today and yesterday by name', () => {
    expect(dayLabel(new Date(2026, 2, 9, 0, 5).getTime(), now)).toBe('Today');
    expect(dayLabel(new Date(2026, 2, 8, 23, 55).getTime(), now)).toBe('Yesterday');
    expect(dayLabel(Number.NaN, now)).toBe('Unknown date');
  });

  it('falls back for a missing date', () => {
    expect(longDate(Number.NaN, 'n/a')).toBe('n/a');
  });
});

describe('fileStamp', () => {
  it('is yyyymmddhhmm in local time', () => {
    expect(fileStamp(new Date(2026, 0, 2, 3, 4))).toBe('202601020304');
  });
});
