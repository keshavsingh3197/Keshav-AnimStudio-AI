import { DeityEntry } from '../../core/services/studio-vault.service';
import { EMPTY_DRAFT, mannerOf, nudgeTrait, draftProblem, factsByBasis, fromDraft, sourceOf, toDraft, voiceGroups } from './character-design';

describe('character design sheet', () => {
  it('sends nothing for an empty sheet, so saving clears it', () => {
    expect(fromDraft({ ...EMPTY_DRAFT, palette: [] })).toBeNull();
  });

  it('round-trips a sheet through the form', () => {
    const dto = {
      personality: 'Calm', movementStyle: 'serene', speakingStyle: null, palette: ['#112233'], props: ['flute', 'peacock feather'],
      catchphrases: ['Do your duty, without attachment'], speechVoiceFamily: 'gemini', speechVoiceId: 'Charon', canonId: 'krishna', traits: { cheerful: 80 },
    };
    expect(fromDraft(toDraft(dto))).toEqual(dto);
  });

  it('keeps commas inside a catchphrase but splits props on them', () => {
    const out = fromDraft({ ...EMPTY_DRAFT, palette: [], props: 'bow, arrows\nbow', catchphrases: 'Jai Shri Ram, always' })!;
    expect(out.props).toEqual(['bow', 'arrows']);
    expect(out.catchphrases).toEqual(['Jai Shri Ram, always']);
  });

  it('flags what the server would refuse', () => {
    expect(draftProblem({ ...EMPTY_DRAFT, palette: ['red'] })).toMatch(/#rrggbb/);
    expect(draftProblem({ ...EMPTY_DRAFT, palette: [], props: Array.from({ length: 9 }, (_, i) => `p${i}`).join('\n') }))
      .toMatch(/At most 8/);
    expect(draftProblem({ ...EMPTY_DRAFT, palette: ['#aabbcc'] })).toBeNull();
  });

  it('keeps the scriptures apart from later iconography, and names the source', () => {
    const entry: DeityEntry = {
      id: 'hanuman', name: 'Hanuman', nameHindi: 'हनुमान', aliases: [], voicePreset: 'giant', movementStyle: 'warrior',
      facts: [
        { kind: 'deed', fact: 'Leaps to Lanka', basis: 'Text', textId: 'valmiki-ramayana', where: 'Sundara Kanda', note: null },
        { kind: 'look', fact: 'A vanara', basis: 'Text', textId: 'valmiki-ramayana', where: null, note: null },
        { kind: 'holds', fact: 'A mace', basis: 'Tradition', textId: null, where: null, note: 'Temple iconography' },
      ],
    };
    const { text, tradition } = factsByBasis(entry);
    expect(text.map((f) => f.fact)).toEqual(['Leaps to Lanka', 'A vanara']);
    expect(tradition.map((f) => f.fact)).toEqual(['A mace']);
    const titles = { 'valmiki-ramayana': 'Valmiki Ramayana' };
    expect(sourceOf(text[0], titles)).toBe('Valmiki Ramayana, Sundara Kanda');
    expect(sourceOf(text[1], titles)).toBe('Valmiki Ramayana, throughout');
  });

  it('groups voices by engine', () => {
    const groups = voiceGroups([
      { family: 'gemini', voiceId: 'Charon', gender: 'male', age: 'adult', language: null },
      { family: 'kokoro', voiceId: 'hm_omega', gender: 'male', age: 'adult', language: 'hi' },
      { family: 'gemini', voiceId: 'Kore', gender: 'female', age: 'adult', language: null },
    ]);
    expect(groups.map((g) => [g.label, g.voices.length])).toEqual([['Gemini', 2], ['Kokoro (on this machine)', 1]]);
  });
});

describe('mood and personality dials', () => {
  it('nudges within 0-100 and drops the middle', () => {
    expect(nudgeTrait({}, 'energy', 10)).toEqual({ energy: 60 });
    expect(nudgeTrait({ energy: 60 }, 'energy', -10)).toEqual({});
    expect(nudgeTrait({ energy: 95 }, 'energy', 10)).toEqual({ energy: 100 });
  });
  it('says how they speak only for dials near an end', () => {
    const list = [{ id: 'cheerful', lowManner: 'sad', highManner: 'cheerful' }, { id: 'energy', lowManner: 'slow', highManner: 'lively' }];
    expect(mannerOf({ cheerful: 80, energy: 60 }, list, '')).toBe('speaks cheerful');
    expect(mannerOf({}, list, 'softly')).toBe('speaks softly');
    expect(mannerOf({}, list, '')).toBeNull();
  });
});
