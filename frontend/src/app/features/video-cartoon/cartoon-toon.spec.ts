import { holdPose, placeKind, reachArm, reactionTo, toonEyes, toonPose, toonSpec, TOON_REST } from './cartoon-toon';

describe('your hold on a cartoon', () => {
  // Where the hand ends up for an arm pose (the drawing's own arm: 92 then 82 long, angles from straight down).
  const handAt = (a: { up: number; bend: number }, side: number) => ({
    x: side * (Math.sin(a.up) * 92 + Math.sin(a.up + a.bend) * 82),
    y: Math.cos(a.up) * 92 + Math.cos(a.up + a.bend) * 82,
  });

  it('puts the hand where you drag it, on either side, up or down', () => {
    for (const [x, y, side] of [[120, -60, 1], [-90, 40, -1], [40, 120, 1], [-30, -140, -1]]) {
      const h = handAt(reachArm(x, y, side), side);
      expect(h.x).toBeCloseTo(x, 0);
      expect(h.y).toBeCloseTo(y, 0);
    }
  });

  it('points the arm at a spot out of reach', () => {
    const h = handAt(reachArm(1000, 0, 1), 1);
    expect(h.x).toBeGreaterThan(170);
    expect(Math.abs(h.y)).toBeLessThan(5);
  });

  it('holds the face and the arms you set, the arm on the picture\'s right leading when facing right', () => {
    const up = { up: 2.7, bend: 0 };
    const p = holdPose({ ...TOON_REST, turn: 0.9 }, { mood: 'angry', right: up });
    expect(p.mood).toBe('angry');
    expect(p.lead).toEqual(up);
    expect(holdPose({ ...TOON_REST, turn: -0.9 }, { right: up }).back).toEqual(up);
  });
});

describe('built-in cartoons acting', () => {
  const listening = { speaking: false, turn: -0.9, gesture: 'none' as const, strength: 0, line: null };

  it('points at whom they talk to and steps forward while speaking, and ignores the gags then', () => {
    const p = toonPose({ ...listening, speaking: true, turn: 0.9, gesture: 'point', strength: 1 }, true, false, 'shock', 1, 3);
    expect(p.lead.up).toBeGreaterThan(1);
    expect(p.forward).toBe(1);
    expect(p.mood).not.toBe('shock');
    expect(p.turn).toBe(0.9);
  });

  it('listeners keep facing the speaker, jump at a shock and look at the camera in an awkward silence', () => {
    expect(toonPose(listening, false, false, null, 1, 3).turn).toBe(-0.9);
    const shocked = toonPose(listening, false, false, 'shock', 1, 3);
    expect(shocked.mood).toBe('shock');
    expect(shocked.hop).toBeGreaterThan(0);
    expect(toonPose(listening, false, false, 'awkward', 1, 3).turn).toBe(0);
  });

  it('reacts to the strongest effect going off', () => {
    expect(reactionTo(['laugh', 'sting'])).toBe('shock');
    expect(reactionTo(['crash'])).toBe('flinch');
    expect(reactionTo(['rimshot'])).toBe('laugh');
    expect(reactionTo(['cricket'])).toBe('awkward');
    expect(reactionTo(['rage'])).toBe('flinch');
    expect(reactionTo(['meme'])).toBe('awkward');
    expect(reactionTo(['boing'])).toBeNull();
  });
});

describe('built-in cartoons and places', () => {
  it('reads funny features from the look, in English or Hindi', () => {
    expect(toonSpec('A', 'scholar', 'bald, big moustache, buck teeth').extras).toEqual(['moustache', 'bald', 'teeth']);
    expect(toonSpec('A', 'elder', 'चश्मा, दाढ़ी').extras).toEqual(['beard', 'glasses']);
    expect(toonSpec('A', 'child', 'red shirt').extras).toEqual([]);
  });

  it('dresses a character in the colours named in their look, the same every time', () => {
    const a = toonSpec('पप्पू', 'scholar', 'mustard hoodie, blue jeans');
    expect(a.top).toBe('#d4a017');
    expect(a.bottom).toBe('#2563eb');
    expect(toonSpec('पप्पू', 'scholar', 'mustard hoodie, blue jeans')).toEqual(a);
    expect(toonSpec('Dadaji', 'elder', '').hair).not.toBe(a.hair);
  });

  it('makes a monkey brown all over, a colour in its look being its vest', () => {
    const plain = toonSpec('बंदर', 'monkey', '');
    expect(plain.skin).toBe(plain.top);
    expect(plain.bottom).toBe(plain.skin);
    expect(toonSpec('बंदर', 'monkey', 'brown fur, red vest').top).toBe('#dc2626');
  });

  it('puts the eyes inside the picture, lower for a child drawn smaller', () => {
    const man = toonEyes(toonSpec('A', 'scholar', ''));
    const kid = toonEyes(toonSpec('A', 'child', ''));
    for (const e of [man, kid]) {
      expect(e.left.x).toBeLessThan(0.5);
      expect(e.right.x).toBeGreaterThan(0.5);
    }
    expect(kid.left.y).toBeGreaterThan(man.left.y);
  });

  it('draws the place a scene names, in English or Hindi', () => {
    expect(placeKind('kitchen')).toBe('kitchen');
    expect(placeKind('रसोई')).toBe('kitchen');
    expect(placeKind('living room')).toBe('living');
    expect(placeKind('chai tapri')).toBe('street');
    expect(placeKind('पार्क')).toBe('park');
    expect(placeKind('on the moon')).toBeNull();
  });
});
