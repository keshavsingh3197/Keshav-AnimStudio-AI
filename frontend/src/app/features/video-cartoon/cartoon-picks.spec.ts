import { popIn } from './cartoon-ending';
import { pageOf, suggestLaugh, suggestMeme, tidyName } from './cartoon-picks';

const clip = (id: string, name: string, tags: string[] = [], extra: { favorite?: boolean; useCount?: number } = {}) => ({ id, name, tags, ...extra });

describe('cartoon picks', () => {
  it('suggests the laugh from tags or the name, and nothing when none is a laugh', () => {
    const items = [clip('a', 'Shock zoom', ['surprised']), clip('b', 'Crowd roar', ['laughing', 'funny']), clip('c', 'ha', ['laugh'], { favorite: true })];
    expect(suggestLaugh(items)?.id).toBe('b');
    expect(suggestLaugh([clip('x', 'Family LOL burst')])?.id).toBe('x');
    expect(suggestLaugh([clip('a', 'Shock zoom', ['surprised'])])).toBeNull();
  });

  it('suggests a comedy meme, or the most used one when none is tagged', () => {
    expect(suggestMeme([clip('a', 'Logo'), clip('b', 'Moye moye', ['meme', 'twist'])])?.id).toBe('b');
    expect(suggestMeme([clip('a', 'One', [], { useCount: 1 }), clip('b', 'Two', [], { useCount: 9 })])?.id).toBe('b');
    expect(suggestMeme([])).toBeNull();
  });

  it('pages through a search', () => {
    const items = Array.from({ length: 30 }, (_, i) => clip(String(i), i % 2 ? `Temple ${i}` : `Street ${i}`));
    const p = pageOf(items, 'temple', 1, 12);
    expect(p.total).toBe(15);
    expect(p.pages).toBe(2);
    expect(p.items.length).toBe(3);
    expect(pageOf(items, '', 9, 12).page).toBe(2);
  });

  it('tidies file-like background names', () => {
    expect(tidyName('02_temple_e0d0fac8_2K.jpg')).toBe('Temple');
    expect(tidyName('Golu School Classroom')).toBe('Golu School Classroom');
    expect(tidyName('ghat.png_e05bf8ff_2K.jpg')).toBe('Ghat');
  });
});


describe('laugh ending', () => {
  it('pops in from nothing, overshoots a little, and settles at full size', () => {
    expect(popIn(0)).toBeCloseTo(0, 5);
    expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map(popIn))).toBeGreaterThan(1);
    expect(popIn(1)).toBeCloseTo(1, 5);
  });
});
