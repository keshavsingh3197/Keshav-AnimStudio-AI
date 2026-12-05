import { fold, isTypingTarget, messageOf, plural, readStored, safePicture, writeStored } from './admin-channel-utils';

describe('remembered choices', () => {
  afterEach(() => localStorage.clear());

  it('reads back what was written', () => {
    writeStored('channels.view', { sort: 'name', compact: true });
    expect(readStored('channels.view')).toEqual({ sort: 'name', compact: true });
  });

  it('treats a missing or unreadable value as absent', () => {
    expect(readStored('never-written')).toBeNull();
    localStorage.setItem('broken', '{not json');
    expect(readStored('broken')).toBeNull();
  });
});

describe('isTypingTarget', () => {
  it('is true in fields the user types into', () => {
    expect(isTypingTarget(document.createElement('input'))).toBe(true);
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true);
    expect(isTypingTarget(document.createElement('select'))).toBe(true);
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
  });

  it('is false elsewhere', () => {
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('plural', () => {
  it('picks the form for the count', () => {
    expect(plural(1, 'clip')).toBe('1 clip');
    expect(plural(2, 'clip')).toBe('2 clips');
    expect(plural(0, 'person', 'people')).toBe('0 people');
  });
});

describe('messageOf', () => {
  it('uses the error\'s own message, or a plain fallback', () => {
    expect(messageOf(new Error('Channel not found.'))).toBe('Channel not found.');
    expect(messageOf('Quota used up.')).toBe('Quota used up.');
    expect(messageOf(new Error(''))).toBe('Something went wrong.');
    expect(messageOf({ status: 500 })).toBe('Something went wrong.');
    expect(messageOf(undefined)).toBe('Something went wrong.');
  });
});

describe('safePicture', () => {
  it('only lets an https picture through', () => {
    expect(safePicture('https://yt3.ggpht.com/a.jpg')).toBe('https://yt3.ggpht.com/a.jpg');
    expect(safePicture('http://yt3.ggpht.com/a.jpg')).toBeNull();
    expect(safePicture('javascript:alert(1)')).toBeNull();
    expect(safePicture('data:image/png;base64,AAAA')).toBeNull();
    expect(safePicture(null)).toBeNull();
  });
});

describe('fold', () => {
  it('lower-cases and drops accents so a search matches either way', () => {
    expect(fold('Café Ñandú')).toBe('cafe nandu');
    expect(fold('हिंदी')).toBe(fold('हिंदी'));
  });
});
