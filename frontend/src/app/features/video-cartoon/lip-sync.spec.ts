import { mouthCues, mouthShapeAt, speakingShape, voicedFrames, voicedSpan } from './lip-sync';

const shapes = (text: string) => mouthCues(text, 0, 2).map((c) => c.value).join('');

describe('lip sync: mouth shapes for the words', () => {
  it('reads English and Hinglish letters into cartoon mouth shapes', () => {
    expect(shapes('Mama')).toBe('ACAC');
    expect(shapes('Fofo')).toBe('GEGE');
    expect(shapes('Loot')).toBe('HFB');
    // A silent e at the end of "make", but not the said one of "me".
    expect(shapes('make')).toBe('ACB');
    expect(shapes('me')).toBe('AC');
  });

  it('reads Hindi: lips shut for प/ब/म, vowel signs, and the short a dropped at a word end', () => {
    expect(shapes('पप्पू')).toBe('ACAF');
    expect(shapes('मामा')).toBe('ADAD');
    expect(shapes('फ़ोन')).toBe('GEB');
  });

  it('skips tags and stage directions, and rests at a pause', () => {
    expect(shapes('[zoom_in] (angry) Fofo! [fire]')).toBe('GEGE');
    expect(shapes('No, no')).toBe('BEXBE');
  });

  it('fills the voiced time exactly, with no shape too brief to see', () => {
    const cues = mouthCues('पिछला हिसाब चुकाओ, फिर चाय मिलेगी! Abhi ke abhi!', 1, 2.2);
    expect(cues[0].start).toBe(1);
    expect(cues.at(-1)!.end).toBe(2.2);
    for (let i = 1; i < cues.length; i++) {
      expect(cues[i].start).toBe(cues[i - 1].end);
      expect(cues[i].value).not.toBe(cues[i - 1].value);
    }
    expect(cues.slice(0, -1).every((c) => c.end - c.start >= 0.059)).toBe(true);
    expect(mouthCues('', 0, 1)).toEqual([]);
    expect(mouthCues('Hi', 1, 1)).toEqual([]);
  });

  it('finds the shape held at a moment, at rest outside the line', () => {
    const cues = mouthCues('Mama', 0, 2);
    expect(mouthShapeAt(cues, -0.1)).toBe('X');
    expect(mouthShapeAt(cues, 0)).toBe('A');
    expect(mouthShapeAt(cues, cues[1].start + 0.01)).toBe('C');
    expect(mouthShapeAt(cues, 2)).toBe('X');
  });

  it('hears the voice through syllable gaps but rests in real pauses', () => {
    const T = true, F = false;
    expect(voicedFrames([F, T, F, T, F, F, F, F, F, F, T, F], 0.05)).toEqual([F, T, T, T, F, F, F, F, F, F, T, F]);
    expect(voicedSpan([F, F, T, T, F], 0.1)).toEqual({ start: 0.2, end: 0.4 });
    expect(voicedSpan([F, F], 0.1)).toBeNull();
  });

  it('shuts the mouth in the recording silences, keeping lips pressed for M/B/P', () => {
    expect(speakingShape('D', false)).toBe('X');
    expect(speakingShape('A', false)).toBe('A');
    expect(speakingShape('X', true)).toBe('B');
    expect(speakingShape('E', true)).toBe('E');
    expect(speakingShape('E', null)).toBe('E');
  });
});
