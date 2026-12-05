import { MAX_CAST, NO_ROLE, castCandidates, defaultCast, resolveCast } from './motion-copy-cast';
import { PersonSummary } from './person-tracker';

const person = (id: number, frames: number, meanX: number, firstT = 0): PersonSummary => ({ id, firstT, lastT: 10, frames, meanX });

describe('castCandidates', () => {
  it('lists people left to right with where they stand and how long they are seen', () => {
    const list = castCandidates([person(0, 90, 0.8), person(1, 60, 0.2), person(2, 30, 0.5)], 100);
    expect(list.map((p) => p.id)).toEqual([1, 2, 0]);
    expect(list.map((p) => p.side)).toEqual(['left', 'centre', 'right']);
    expect(list[0].label).toBe('Person 1 · left · in 60% of the video');
    expect(list[2].share).toBeCloseTo(0.9);
  });

  it('leaves out passers-by and false detections', () => {
    const list = castCandidates([person(0, 95, 0.5), person(1, 2, 0.9)], 100);
    expect(list.map((p) => p.id)).toEqual([0]);
  });

  it('keeps at most six, the ones seen most', () => {
    const many = Array.from({ length: 9 }, (_, i) => person(i, 10 + i * 5, i / 9));
    const list = castCandidates(many, 100);
    expect(list).toHaveLength(6);
    expect(list.map((p) => p.id).sort()).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it('is empty when nothing was read', () => {
    expect(castCandidates([person(0, 5, 0.5)], 0)).toEqual([]);
    expect(castCandidates([], 100)).toEqual([]);
  });
});

describe('defaultCast', () => {
  const people = castCandidates([person(0, 90, 0.8), person(1, 70, 0.2), person(2, 20, 0.5)], 100);

  it('gives the two people seen most the two characters, left to right', () => {
    expect(defaultCast(people, 'KingCrown', 'NobleWoman')).toEqual({ 1: 'KingCrown', 0: 'NobleWoman', 2: NO_ROLE });
  });

  it('casts only one person when there is no second character', () => {
    expect(defaultCast(people, 'KingCrown', null)).toEqual({ 0: 'KingCrown', 1: NO_ROLE, 2: NO_ROLE });
    expect(defaultCast(people, 'KingCrown', NO_ROLE)).toEqual({ 0: 'KingCrown', 1: NO_ROLE, 2: NO_ROLE });
  });
});

describe('resolveCast', () => {
  const people = castCandidates([person(0, 90, 0.8), person(1, 70, 0.2), person(2, 20, 0.5)], 100);

  it('returns the chosen people left to right with their characters', () => {
    expect(resolveCast(people, { 0: 'CupDancer', 1: NO_ROLE, 2: 'KingCrown' }))
      .toEqual({ ok: true, personIds: [2, 0], roles: ['KingCrown', 'CupDancer'] });
  });

  it('needs at least one person cast', () => {
    expect(resolveCast(people, { 0: NO_ROLE })).toEqual({ ok: false, message: 'Pick a character for at least one person.' });
    expect(resolveCast(people, {})).toEqual({ ok: false, message: 'Pick a character for at least one person.' });
  });

  it(`refuses more than ${MAX_CAST} animated people`, () => {
    const result = resolveCast(people, { 0: 'A', 1: 'B', 2: 'C' });
    expect(result.ok).toBe(false);
  });
});
