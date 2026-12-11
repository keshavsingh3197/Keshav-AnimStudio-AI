import { turnView, viewFor } from './cartoon-facing';

describe('which view a turning character uses', () => {
  it('turns through both profiles and the back, returning to the same front at 360 degrees', () => {
    expect(turnView(0)).toEqual(turnView(360));
    expect(turnView(90).turn).toBeCloseTo(1);
    expect(turnView(270).turn).toBeCloseTo(-1);
    expect(turnView(90).width).toBeLessThan(turnView(0).width);
    expect(turnView(180).rear).toBe(true);
    expect(turnView(45).rear).toBe(false);
    expect(turnView(135).rear).toBe(true);
    expect(turnView(-90)).toEqual(turnView(270));
  });
  it('draws a missing three-quarter view as the other one mirrored', () => {
    const has = new Set(['front', 'left'] as const);
    expect(viewFor('left', has)).toEqual({ view: 'left', mirrored: false });
    expect(viewFor('right', has)).toEqual({ view: 'left', mirrored: true });
    expect(viewFor('right', new Set(['front'] as const))).toEqual({ view: 'front', mirrored: false });
    expect(viewFor('front', has)).toEqual({ view: 'front', mirrored: false });
  });
});
