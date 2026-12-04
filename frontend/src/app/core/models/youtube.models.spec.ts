import { isValidDriveFolderName, parseYouTubeTags, youTubeTagsLength } from './youtube.models';

describe('parseYouTubeTags', () => {
  it('splits on commas and new lines, drops hashes and blanks', () => {
    expect(parseYouTubeTags('#Wildlife, nature comedy,#Kalahari\n\n ##Lions , ')).toEqual(
      ['Wildlife', 'nature comedy', 'Kalahari', 'Lions']);
  });

  it('keeps the first spelling of a tag that repeats in another case', () => {
    expect(parseYouTubeTags('Ramayan, ramayan, RAMAYAN, Gita')).toEqual(['Ramayan', 'Gita']);
  });

  it('keeps tags in any script', () => {
    expect(parseYouTubeTags('#रामायण, कथा')).toEqual(['रामायण', 'कथा']);
  });
});

describe('youTubeTagsLength', () => {
  it('counts tags as YouTube does: commas between, quotes around a tag with a space', () => {
    // a,b → 3; "c d" adds 5 plus a comma.
    expect(youTubeTagsLength(['a', 'b'])).toBe(3);
    expect(youTubeTagsLength(['a', 'b', 'c d'])).toBe(9);
  });

  it('is zero for no tags', () => {
    expect(youTubeTagsLength([])).toBe(0);
  });
});

describe('isValidDriveFolderName', () => {
  it.each(['Shorts 2026', 'Katha (Hindi) & Notes', 'कथा_भाग-1.final'])('accepts %s', (name) => {
    expect(isValidDriveFolderName(name)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['leading space', ' Shorts'],
    ['trailing space', 'Shorts '],
    ['a slash', 'a/b'],
    ['a parent hop', '../secrets'],
    ['a quote', 'name"'],
    ['over 100 characters', 'x'.repeat(101)],
  ])('rejects %s', (_why, name) => {
    expect(isValidDriveFolderName(name)).toBe(false);
  });
});
