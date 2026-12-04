import { fromLocalInput, relativeTime, toLocalInput } from './publish-queue.models';

describe('datetime-local round trip', () => {
  it('writes and reads back the same local minute', () => {
    const when = new Date(2026, 9, 28, 18, 5);

    expect(toLocalInput(when)).toBe('2026-10-28T18:05');
    expect(fromLocalInput('2026-10-28T18:05')?.getTime()).toBe(when.getTime());
  });

  it.each(['', '28/10/2026 18:00', '2026-10-28', '2026-10-28T18:00Z', '2026-13-40T99:99'])('rejects %s', (value) => {
    expect(fromLocalInput(value)).toBeNull();
  });
});

describe('relativeTime', () => {
  const now = Date.UTC(2026, 0, 1, 12, 0);
  const at = (minutes: number) => new Date(now + minutes * 60000);

  it('says how far ahead', () => {
    expect(relativeTime(at(12), now)).toBe('in 12m');
    expect(relativeTime(at(3 * 60 + 12), now)).toBe('in 3h 12m');
    expect(relativeTime(at(2 * 1440 + 4 * 60), now)).toBe('in 2d 4h');
  });

  it('says how long ago, and treats under a minute as now', () => {
    expect(relativeTime(at(-5), now)).toBe('5m ago');
    expect(relativeTime(at(0.2), now)).toBe('now');
    expect(relativeTime(at(-0.2), now)).toBe('just now');
  });
});
