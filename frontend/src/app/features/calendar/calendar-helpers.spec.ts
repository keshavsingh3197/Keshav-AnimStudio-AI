import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { ContentTopic } from '../../core/models/calendar.models';
import { cadenceLabel, dayShort, errorText, fromLocalInput, localDayKey, safeHttps, toLocalInput } from './calendar-helpers';

// Dates are built with local-time constructors so the expectations hold in any time zone.

describe('local days and datetime-local inputs', () => {
  it('keys a day by the viewer\'s own calendar date', () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(localDayKey(new Date(2026, 0, 5, 0, 1).toISOString())).toBe('2026-01-05');
  });

  it('shows an instant in an <input type="datetime-local"> and reads it back', () => {
    const instant = new Date(2026, 9, 26, 18, 5).toISOString();

    expect(toLocalInput(instant)).toBe('2026-10-26T18:05');
    expect(fromLocalInput('2026-10-26T18:05')).toBe(instant);
  });

  it('reads an empty or broken input as nothing', () => {
    expect(fromLocalInput('')).toBeNull();
    expect(fromLocalInput('not a date')).toBeNull();
  });
});

describe('cadenceLabel', () => {
  const topic = (days: ContentTopic['days'], publishTime = '18:00') => ({ days, publishTime }) as ContentTopic;

  it('lists the days in week order, whatever order they were picked in', () => {
    expect(cadenceLabel(topic(['Thursday', 'Monday']))).toBe('Mon, Thu · 18:00');
  });

  it('says "Every day" for all seven, and has a label for none', () => {
    const all: ContentTopic['days'] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    expect(cadenceLabel(topic(all, '09:00'))).toBe('Every day · 09:00');
    expect(cadenceLabel(topic([]))).toBe('No fixed days');
  });

  it('shortens a day name', () => {
    expect(dayShort('Wednesday')).toBe('Wed');
  });
});

describe('errorText', () => {
  it('uses the API\'s message, and its hint when it has one', () => {
    expect(errorText(new ApiFailure('Too big.', 'too-big', 413, 'Trim it first.'), 'fallback')).toBe('Too big. Trim it first.');
    expect(errorText(new ApiFailure('Too big.', 'too-big', 413), 'fallback')).toBe('Too big.');
  });

  it('never shows a raw error, only the fallback', () => {
    expect(errorText(new Error('TypeError: x is undefined'), 'Something went wrong.')).toBe('Something went wrong.');
    expect(errorText('boom', 'Something went wrong.')).toBe('Something went wrong.');
  });
});

describe('safeHttps', () => {
  it('keeps https links only', () => {
    expect(safeHttps('https://youtube.com/watch?v=1')).toBe('https://youtube.com/watch?v=1');
    expect(safeHttps('http://youtube.com')).toBeNull();
    expect(safeHttps('javascript:alert(1)')).toBeNull();
    expect(safeHttps('not a url')).toBeNull();
    expect(safeHttps(null)).toBeNull();
    expect(safeHttps(undefined)).toBeNull();
  });
});
