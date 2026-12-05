import {
  SLIDE_MAX_SECONDS,
  SLIDE_MIN_SECONDS,
  STORY_PRESETS,
  byDate,
  byName,
  evenDurations,
  fitDurations,
  formatRunTime,
  moveItem,
  shuffled,
} from './photo-story-logic';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('fitDurations', () => {
  it('keeps each shot\'s share of the story', () => {
    expect(fitDurations([2, 4], 9)).toEqual([3, 6]);
  });

  it('lands exactly on the target, handing the rounding to the last shots', () => {
    const fitted = fitDurations([1, 1, 1], 10);
    expect(fitted).toEqual([3.3, 3.3, 3.4]);
    expect(sum(fitted)).toBeCloseTo(10);
  });

  it('pins a shot that would fall under a second and re-shares the rest', () => {
    expect(fitDurations([1, 100], 30)).toEqual([1, 29]);
  });

  it('clamps a target the shots cannot reach', () => {
    expect(fitDurations([5], 100)).toEqual([SLIDE_MAX_SECONDS]);
    expect(fitDurations([5, 5], 0)).toEqual([SLIDE_MIN_SECONDS, SLIDE_MIN_SECONDS]);
  });

  it('treats a missing or broken length as the shortest shot', () => {
    expect(fitDurations([Number.NaN, 3], 8)).toEqual([2, 6]);
    expect(fitDurations([0, 3], 8)).toEqual([2, 6]);
  });

  it('keeps every shot inside the window for awkward totals', () => {
    for (const target of [7, 13.37, 59.9, 121]) {
      const fitted = fitDurations([0.5, 2, 9, 40, 3], target);
      for (const s of fitted) {
        expect(s).toBeGreaterThanOrEqual(SLIDE_MIN_SECONDS);
        expect(s).toBeLessThanOrEqual(SLIDE_MAX_SECONDS);
      }
      // Times are in tenths of a second, so the total is the target to the nearest tenth.
      expect(sum(fitted)).toBeCloseTo(Math.round(Math.max(5, target) * 10) / 10, 5);
    }
  });

  it('has nothing to fit for no shots', () => {
    expect(fitDurations([], 30)).toEqual([]);
  });
});

describe('evenDurations', () => {
  it('shares the time equally', () => {
    expect(evenDurations(4, 10)).toEqual([2.5, 2.5, 2.5, 2.5]);
    expect(evenDurations(0, 10)).toEqual([]);
  });
});

describe('moveItem', () => {
  it('moves one entry and leaves the original list alone', () => {
    const list = ['a', 'b', 'c'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(list, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(list).toEqual(['a', 'b', 'c']);
  });

  it('ignores a bad source and clamps the destination', () => {
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
  });
});

describe('shuffled', () => {
  it('always hands back a different order of the same entries', () => {
    const list = ['a', 'b', 'c'];
    const out = shuffled(list, () => 0);
    expect(out).not.toEqual(list);
    expect([...out].sort()).toEqual(list);
  });

  it('still changes the order when the random source never moves anything', () => {
    expect(shuffled(['a', 'b', 'c'], () => 0.999)).toEqual(['b', 'c', 'a']);
  });

  it('has nothing to shuffle in one entry', () => {
    expect(shuffled(['a'])).toEqual(['a']);
  });
});

describe('ordering', () => {
  it('sorts names the way people read them', () => {
    const files = [{ name: 'IMG_10' }, { name: 'img_2' }, { name: 'IMG_1' }];
    expect(byName(files).map((f) => f.name)).toEqual(['IMG_1', 'img_2', 'IMG_10']);
  });

  it('puts the oldest first and undated files last, in their own order', () => {
    const files = [{ id: 'a', t: 30 }, { id: 'b', t: null }, { id: 'c', t: 10 }, { id: 'd', t: null }];
    expect(byDate(files, (f) => f.t).map((f) => f.id)).toEqual(['c', 'a', 'b', 'd']);
  });
});

describe('formatRunTime', () => {
  it('shows minutes and seconds, with tenths when there are any', () => {
    expect(formatRunTime(75)).toBe('1:15');
    expect(formatRunTime(9.5)).toBe('0:09.5');
  });

  it('rounds 59.96 s up to a whole minute instead of "0:60"', () => {
    expect(formatRunTime(59.96)).toBe('1:00');
  });

  it('shows zero for nothing', () => {
    expect(formatRunTime(-3)).toBe('0:00');
    expect(formatRunTime(Number.NaN)).toBe('0:00');
  });
});

describe('STORY_PRESETS', () => {
  it('have unique ids and slide lengths the export accepts', () => {
    expect(new Set(STORY_PRESETS.map((p) => p.id)).size).toBe(STORY_PRESETS.length);
    for (const p of STORY_PRESETS) {
      expect(p.seconds).toBeGreaterThanOrEqual(SLIDE_MIN_SECONDS);
      expect(p.seconds).toBeLessThanOrEqual(SLIDE_MAX_SECONDS);
    }
  });

  it('open the festive story with flowers and close it with confetti', () => {
    const festive = STORY_PRESETS.find((p) => p.id === 'festive')!;
    expect(festive.celebrationAt!(0, 5)).toBe('flowers');
    expect(festive.celebrationAt!(2, 5)).toBeNull();
    expect(festive.celebrationAt!(4, 5)).toBe('cannon');
  });

  it('keep the slideshow still', () => {
    const slideshow = STORY_PRESETS.find((p) => p.id === 'slideshow')!;
    expect([0, 1, 7].map(slideshow.motionAt)).toEqual(['none', 'none', 'none']);
  });
});
