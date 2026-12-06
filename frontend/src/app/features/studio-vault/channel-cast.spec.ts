import { MAX_CHANNEL_CAST, castCharacters, normalizeCast, sameCast, setCastMain, toggleCastMember } from './channel-cast';

const m = (vaultCharacterId: string, isMain = false) => ({ vaultCharacterId, isMain });

describe('channel cast', () => {
  it('drops blanks and repeats and keeps exactly one main', () => {
    const cast = normalizeCast([m('bunty'), m(' '), m('masterji', true), m('bunty', true), m('mummy', true)]);
    expect(cast.map((c) => c.vaultCharacterId)).toEqual(['bunty', 'masterji', 'mummy']);
    expect(cast.filter((c) => c.isMain).map((c) => c.vaultCharacterId)).toEqual(['masterji']);
  });

  it('makes the first character main when none is marked', () => {
    expect(normalizeCast([m('a'), m('b')])[0].isMain).toBe(true);
  });

  it('caps the cast', () => {
    expect(normalizeCast(Array.from({ length: 30 }, (_, i) => m(`c${i}`))).length).toBe(MAX_CHANNEL_CAST);
  });

  it('toggles a character in and out, passing the main role on when the main leaves', () => {
    let cast = toggleCastMember([], 'bunty');
    expect(cast).toEqual([m('bunty', true)]);
    cast = toggleCastMember(cast, 'mummy');
    expect(cast).toEqual([m('bunty', true), m('mummy')]);
    cast = toggleCastMember(cast, 'bunty');
    expect(cast).toEqual([m('mummy', true)]);
  });

  it('sets the main character, adding them when they were not in the cast', () => {
    const cast = setCastMain([m('bunty', true), m('mummy')], 'masterji');
    expect(cast).toEqual([m('bunty'), m('mummy'), m('masterji', true)]);
  });

  it('lists the characters of a channel, main first, skipping ones that no longer exist', () => {
    const chars = [{ id: 'mummy' }, { id: 'golu' }, { id: 'papa' }, { id: 'other' }];
    const shown = castCharacters(chars, [m('papa'), m('gone'), m('golu', true), m('mummy')]);
    expect(shown.map((c) => c.id)).toEqual(['golu', 'papa', 'mummy']);
  });

  it('compares casts by what would be saved', () => {
    expect(sameCast([m('a', true), m('b')], [m('a'), m('b')])).toBe(true);
    expect(sameCast([m('a'), m('b', true)], [m('a'), m('b')])).toBe(false);
    expect(sameCast([m('a')], [m('a'), m('b')])).toBe(false);
  });
});
