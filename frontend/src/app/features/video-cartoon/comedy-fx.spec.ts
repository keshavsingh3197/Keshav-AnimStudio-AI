import { activeFx, fxFromTag, fxShake, parseFx, popScale } from './comedy-fx';
import { musicFromWord } from './comedy-music';

describe('comedy sound effects in the dialogue', () => {
  it('takes effect tags out of a line, each with where in it it goes off', () => {
    const p = parseFx('Who ate it? [sting] I only smelled it! [whoosh]');
    expect(p.text).toBe('Who ate it? I only smelled it!');
    expect(p.marks.map((m) => m.fx)).toEqual(['sting', 'whoosh']);
    expect(p.marks[0].pos).toBeCloseTo('Who ate it?'.length / p.text.length, 5);
    expect(p.marks[1].pos).toBe(1);
  });

  it('reads the words you would naturally type, and your own pop-up word', () => {
    expect(fxFromTag('POW')).toBe('crash');
    expect(fxFromTag('ba-dum-tss')).toBe('rimshot');
    expect(fxFromTag('haha')).toBe('laugh');
    expect(fxFromTag('vine boom')).toBe('meme');
    expect(fxFromTag('gussa')).toBe('rage');
    expect(fxFromTag('record scratch')).toBe('scratch');
    expect(parseFx('चुप! [crash: धड़ाम!]').marks[0]).toEqual({ fx: 'crash', pos: 1, word: 'धड़ाम!' });
  });

  it('reads the background music asked for, in English or Hindi', () => {
    expect(musicFromWord('Chase')).toBe('chase');
    expect(musicFromWord('जासूस')).toBe('sneaky');
    expect(musicFromWord('happy ending')).toBe('happy');
    expect(musicFromWord('off')).toBe('none');
    expect(musicFromWord('disco')).toBeNull();
  });

  it('leaves tags it does not know in the line, and lists only word-like ones', () => {
    const p = parseFx('Page [1] then [kaboom] here');
    expect(p.text).toBe('Page [1] then [kaboom] here');
    expect(p.marks).toEqual([]);
    expect(p.unknown).toEqual(['kaboom']);
  });

  it('shows a pop-up only while it lasts, and the shake dies away', () => {
    const cues = [{ fx: 'crash' as const, at: 2, word: null }];
    expect(activeFx(cues, 1.9)).toEqual([]);
    expect(activeFx(cues, 2.2)[0].k).toBeCloseTo(0.25, 5);
    expect(activeFx(cues, 2.9)).toEqual([]);
    expect(fxShake(activeFx(cues, 2.6), 1000)).toEqual({ dx: 0, dy: 0 });
    expect(popScale(0.15)).toBeCloseTo(1.25, 5);
    expect(popScale(1)).toBeCloseTo(0, 9);
  });
});
