import { Acting } from './cartoon-act';
import { actWithTraits, end } from './cartoon-traits';

const act = (over: Partial<Acting> = {}): Acting => ({
  speaking: true, line: null, turn: 0, gesture: 'none', strength: 1, bounce: 0, ...over,
});

describe('acting from mood and personality', () => {
  it('leaves the acting alone when no dial is set', () => {
    const a = act();
    expect(actWithTraits(a, {}, 2)).toEqual({ act: a, t: 2 });
    expect(actWithTraits(a, null, 2).act).toBe(a);
  });

  it('marks a dial only well away from the middle', () => {
    expect(end({ energy: 80 }, 'energy')).toBe(1);
    expect(end({ energy: 60 }, 'energy')).toBe(0);
    expect(end({ energy: 20 }, 'energy')).toBe(-1);
    expect(end({}, 'energy')).toBe(0);
  });

  it('moves a lively character faster and bigger than a slow one', () => {
    const lively = actWithTraits(act({ gesture: 'explain', strength: 0.8 }), { energy: 100 }, 10);
    const slow = actWithTraits(act({ gesture: 'explain', strength: 0.8 }), { energy: 0 }, 10);
    expect(lively.t).toBeGreaterThan(slow.t);
    expect(lively.act.strength).toBeGreaterThan(slow.act.strength);
  });

  it('gives an angry speaker a pointing hand, a warm one an open hand', () => {
    expect(actWithTraits(act(), { temper: 90 }, 1).act.gesture).toBe('point');
    expect(actWithTraits(act(), { warmth: 90 }, 1).act.gesture).toBe('explain');
    // The script's own gesture is kept.
    expect(actWithTraits(act({ gesture: 'wave' }), { temper: 90 }, 1).act.gesture).toBe('wave');
  });

  it('stands a confident listener with hands on hips', () => {
    expect(actWithTraits(act({ speaking: false }), { confidence: 90 }, 1).act.gesture).toBe('hands-on-hips');
  });
});
