import { I18N_CLIPS } from '../../../core/i18n/clips.i18n';
import { LocaleService } from '../../../core/services/locale.service';
import { fillStudioText, registerStudioLocale, ui, uiKey, uiMark } from './studio-text.pipe';

const EN = I18N_CLIPS.en as Record<string, string>;
const HI = I18N_CLIPS.hi as Record<string, string>;
const placeholders = (s: string) => new Set(s.match(/\{\d+\}/g) ?? []);

/** A LocaleService stand-in: only `t` and `locale` are read by the helpers. */
function fakeLocale(code: 'hi' | 'en'): LocaleService {
  const map = code === 'hi' ? HI : EN;
  return { t: (key: string, fallback = '') => map[key] ?? fallback, locale: () => code } as unknown as LocaleService;
}

describe('clips UI text dictionary', () => {
  it('gives every key both an English and a Hindi value', () => {
    expect(Object.keys(HI).sort()).toEqual(Object.keys(EN).sort());
    for (const key of Object.keys(EN)) {
      expect(key.startsWith('studio.')).toBe(true);
      expect(EN[key].length).toBeGreaterThan(0);
      expect(HI[key].length).toBeGreaterThan(0);
    }
  });

  it('never invents a placeholder the English text does not fill', () => {
    for (const key of Object.keys(EN)) {
      const en = placeholders(EN[key]);
      for (const p of placeholders(HI[key])) expect(en.has(p)).toBe(true);
    }
  });
});

describe('studio text helpers', () => {
  afterEach(() => registerStudioLocale(fakeLocale('en')));

  it('fills, reorders and drops placeholders', () => {
    expect(fillStudioText('{1} क्लिप {0}', ['Add', 3, 's'])).toBe('3 क्लिप Add');
    expect(fillStudioText('{0} clip{1}', [1, null])).toBe('1 clip');
  });

  it('translates English UI text into the active UI language', () => {
    registerStudioLocale(fakeLocale('hi'));
    expect(ui('Undone.')).toBe('पूर्ववत किया।');
    expect(ui('Moved to position {0} of {1}.', 2, 5)).toBe('5 में से स्थान 2 पर ले जाया गया।');
    registerStudioLocale(fakeLocale('en'));
    expect(ui('Undone.')).toBe('Undone.');
  });

  it('shows unknown text unchanged and looks keys up directly', () => {
    registerStudioLocale(fakeLocale('hi'));
    expect(ui('My own clip name')).toBe('My own clip name');
    expect(uiMark('Push in')).toBe('Push in');
    expect(uiKey('studio.clips.common.item')).toBe('आइटम');
  });
});
