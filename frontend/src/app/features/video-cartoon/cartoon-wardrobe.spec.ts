import { FullJoints } from '../motion-copy/sprite-rig';
import { WARDROBE, WardrobeFrame, cleanOutfit, layered, newPiece, placePiece, wardrobeItem, wear } from './cartoon-wardrobe';

/** A front-on figure 200 px tall: picture-left is the character's right. */
const joints: FullJoints = {
  head: { x: 100, y: 30 },
  rS: { x: 80, y: 60 }, lS: { x: 120, y: 60 },
  rE: { x: 75, y: 90 }, lE: { x: 125, y: 90 },
  rW: { x: 72, y: 118 }, lW: { x: 128, y: 118 },
  rH: { x: 90, y: 120 }, lH: { x: 110, y: 120 },
  rK: { x: 90, y: 160 }, lK: { x: 110, y: 160 },
  rA: { x: 90, y: 195 }, lA: { x: 110, y: 195 },
};
const frame: WardrobeFrame = {
  joints,
  eyes: { left: { x: 92, y: 30 }, right: { x: 108, y: 30 } },
  head: { x: 75, y: 0, w: 50, h: 55 },
  floorY: 200,
};
const piece = (id: string, more: Partial<ReturnType<typeof newPiece>> = {}) => ({ ...newPiece(wardrobeItem(id)!), ...more });

describe('cartoon-wardrobe', () => {
  it('has unique ids, and every item can be placed', () => {
    expect(new Set(WARDROBE.map((i) => i.id)).size).toBe(WARDROBE.length);
    for (const item of WARDROBE) expect(placePiece(newPiece(item), frame).length).toBeGreaterThan(0);
  });

  it('puts glasses between the eyes on the head, wider than the eyes are apart', () => {
    const [at] = placePiece(piece('glasses-round'), frame);
    expect(at.part).toBe('head');
    expect(at.x).toBeCloseTo(100);
    expect(at.y).toBeCloseTo(30);
    expect(at.w).toBeGreaterThan(16);
  });

  it('puts a hat on top of the head, and size and nudge move it', () => {
    const [plain] = placePiece(piece('hat-cap'), frame);
    expect(plain.part).toBe('head');
    expect(plain.y).toBeLessThan(30);
    const [moved] = placePiece(piece('hat-cap', { scale: 2, dx: 1 }), frame);
    expect(moved.w).toBeCloseTo(plain.w * 2);
    expect(moved.x).toBeGreaterThan(plain.x);
  });

  it('puts a shoe on each ankle, toes outward, moving with the shins', () => {
    const shoes = placePiece(piece('shoes-sneakers'), frame);
    expect(shoes.map((s) => s.part).sort()).toEqual(['lSh', 'rSh']);
    const right = shoes.find((s) => s.part === 'rSh')!;
    const left = shoes.find((s) => s.part === 'lSh')!;
    expect(right.flip).toBe(true);
    expect(left.flip).toBe(false);
    expect(right.y).toBeLessThanOrEqual(200);
  });

  it('puts a thing held in the hand on the forearm', () => {
    const [at] = placePiece(piece('hold-book'), frame);
    expect(at.part).toBe('rFA');
    expect(at.x).toBe(72);
    expect(at.y).toBe(118);
  });

  it('runs trouser legs down each thigh and shin, with a waistband on the hips', () => {
    const legs = placePiece(piece('legs-trousers'), frame);
    expect(legs.map((l) => l.part).sort()).toEqual(['lSh', 'lTh', 'rSh', 'rTh', 'torso']);
    const thigh = legs.find((l) => l.part === 'lTh')!;
    expect(thigh.h).toBeCloseTo(40);
    expect(thigh.rot).toBeCloseTo(0);
    const shorts = placePiece(piece('legs-shorts'), frame);
    expect(shorts.some((l) => l.part === 'lSh')).toBe(false);
  });

  it('gives a jacket sleeves on all four arm parts, turned along each arm', () => {
    const jacket = placePiece(piece('top-jacket'), frame);
    expect(jacket.map((l) => l.part).sort()).toEqual(['lFA', 'lUA', 'rFA', 'rUA', 'torso']);
    const upper = jacket.find((l) => l.part === 'rUA')!;
    // The right upper arm leans picture-left as it goes down, so the sleeve turns that way.
    expect(upper.rot!).toBeGreaterThan(0);
    expect(placePiece(piece('top-waistcoat'), frame).length).toBe(1);
  });

  it('wears one item per place: a new hat replaces the old one', () => {
    let outfit = wear([], piece('hat-cap'));
    outfit = wear(outfit, piece('glasses-round'));
    outfit = wear(outfit, piece('hat-crown'));
    expect(outfit.map((p) => p.itemId).sort()).toEqual(['glasses-round', 'hat-crown']);
  });

  it('layers trousers under shoes and a waistcoat under a tie', () => {
    const order = layered([piece('shoes-boots'), piece('neck-tie'), piece('legs-jeans'), piece('top-waistcoat')]).map((p) => p.itemId);
    expect(order.indexOf('legs-jeans')).toBeLessThan(order.indexOf('shoes-boots'));
    expect(order.indexOf('top-waistcoat')).toBeLessThan(order.indexOf('neck-tie'));
  });

  it('cleans a saved outfit the way the server does', () => {
    expect(cleanOutfit(null)).toEqual([]);
    const clean = cleanOutfit([
      { itemId: 'hat-cap', colour: '#AABBCC', scale: 9, dx: -4, dy: 0.2 },
      { itemId: 'not-an-item', colour: '#000000', scale: 1, dx: 0, dy: 0 },
      { itemId: 'sunglasses', colour: 'red' },
      'junk',
    ]);
    expect(clean).toEqual([
      { itemId: 'hat-cap', colour: '#aabbcc', scale: 2, dx: -1, dy: 0.2 },
      { itemId: 'sunglasses', colour: wardrobeItem('sunglasses')!.colour, scale: 1, dx: 0, dy: 0 },
    ]);
  });
});
