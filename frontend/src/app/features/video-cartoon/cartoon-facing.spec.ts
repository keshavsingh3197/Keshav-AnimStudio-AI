import { viewFor } from './cartoon-facing';

describe('which view a turning character uses', () => {
  it('draws a missing three-quarter view as the other one mirrored', () => {
    const has = new Set(['front', 'left'] as const);
    expect(viewFor('left', has)).toEqual({ view: 'left', mirrored: false });
    expect(viewFor('right', has)).toEqual({ view: 'left', mirrored: true });
    expect(viewFor('right', new Set(['front'] as const))).toEqual({ view: 'front', mirrored: false });
    expect(viewFor('front', has)).toEqual({ view: 'front', mirrored: false });
  });
});
