import { castOrder, recast } from './cartoon-cast';

const chars = ['bunty', 'masterji', 'mummy', 'papa'].map((id) => ({ id, name: id }));

describe('cartoon cast', () => {
  it('uses the channel cast, main character first, skipping characters that cannot be drawn', () => {
    const order = castOrder(
      [{ vaultCharacterId: 'mummy', isMain: false }, { vaultCharacterId: 'ghost', isMain: false }, { vaultCharacterId: 'bunty', isMain: true }],
      chars,
    );
    expect(order).toEqual(['bunty', 'mummy']);
  });

  it('falls back to every drawable character when the channel has no cast yet', () => {
    expect(castOrder([], chars)).toEqual(['bunty', 'masterji', 'mummy', 'papa']);
  });

  it('swaps characters instead of giving two people the same one', () => {
    const picks = recast(
      [{ trackId: 1, characterId: 'bunty' }, { trackId: 2, characterId: 'mummy' }],
      2, 'bunty',
    );
    expect(picks).toEqual([{ trackId: 1, characterId: 'mummy' }, { trackId: 2, characterId: 'bunty' }]);
  });

  it('can leave a person without a character', () => {
    const picks = recast([{ trackId: 1, characterId: 'bunty' }], 1, null);
    expect(picks).toEqual([{ trackId: 1, characterId: null }]);
  });
});
