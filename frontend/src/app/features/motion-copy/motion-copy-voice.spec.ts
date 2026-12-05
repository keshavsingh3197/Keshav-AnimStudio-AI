import { NO_SLOT, defaultVoiceCast, lineAt, mouthAt, parseSubtitles } from './motion-copy-voice';

const SRT = `1
00:00:01,000 --> 00:00:03,000
Rudra: Sab log peeche raho.

2
00:00:03,500 --> 00:00:05,250
Guddu: Chacha, dar lag raha hai!

3
00:00:06,000 --> 00:00:06,800
[thunder]

4
00:00:07,000 --> 00:00:09,000
Rudra: Bas thodi der aur.
`;

const VTT = `WEBVTT

00:01.000 --> 00:02.500
<v Meera>Kaun hai wahan?</v>

00:00:03.000 --> 00:00:04.000
<v.loud Arjun>Main hoon!
`;

describe('parseSubtitles', () => {
  it('reads SRT lines with speaker labels and skips pure sound tags', () => {
    const r = parseSubtitles(SRT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines.map((l) => [l.start, l.end, l.speaker, l.text])).toEqual([
      [1, 3, 'Rudra', 'Sab log peeche raho.'],
      [3.5, 5.25, 'Guddu', 'Chacha, dar lag raha hai!'],
      [7, 9, 'Rudra', 'Bas thodi der aur.'],
    ]);
    expect(r.speakers).toEqual(['Rudra', 'Guddu']);
  });

  it('reads WebVTT voice tags, short timestamps and drops markup', () => {
    const r = parseSubtitles(VTT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines.map((l) => [l.start, l.speaker, l.text])).toEqual([
      [1, 'Meera', 'Kaun hai wahan?'],
      [3, 'Arjun', 'Main hoon!'],
    ]);
  });

  it('keeps unnamed lines under an empty speaker and handles Windows line ends', () => {
    const r = parseSubtitles('1\r\n00:00:00,500 --> 00:00:01,500\r\nHello there\r\n');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.speakers).toEqual(['']);
  });

  it('explains an empty or untimed file', () => {
    expect(parseSubtitles('')).toEqual({ ok: false, message: 'The subtitle file is empty.' });
    const r = parseSubtitles('just some words\nwith no times');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain('.srt or .vtt');
  });

  it('drops cues that end before they start', () => {
    const r = parseSubtitles('00:00:05,000 --> 00:00:04,000\nBackwards\n\n00:00:06,000 --> 00:00:07,000\nFine');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lines.map((l) => l.text)).toEqual(['Fine']);
  });
});

describe('defaultVoiceCast', () => {
  it('gives the first two speakers to characters A and B and the rest to nobody', () => {
    expect(defaultVoiceCast(['Rudra', 'Guddu', 'Baba'])).toEqual({ Rudra: 0, Guddu: 1, Baba: NO_SLOT });
  });
});

describe('lineAt and mouthAt', () => {
  const parsed = parseSubtitles(SRT);
  const lines = parsed.ok ? parsed.lines : [];
  const cast = { Rudra: 0, Guddu: 1 };

  it('finds the line playing, and nothing in a pause', () => {
    expect(lineAt(lines, 2)?.speaker).toBe('Rudra');
    expect(lineAt(lines, 4)?.speaker).toBe('Guddu');
    expect(lineAt(lines, 3.2)).toBeNull();
    expect(lineAt(lines, 0)).toBeNull();
    expect(lineAt(lines, 20)).toBeNull();
  });

  it('moves only the speaking character’s mouth', () => {
    expect(mouthAt(lines, cast, 1, 2)).toBeNull();
    expect(mouthAt(lines, cast, 0, 4)).toBeNull();
    expect(mouthAt(lines, cast, 0, 3.2)).toBeNull();
    const open = mouthAt(lines, cast, 0, 2);
    expect(open).not.toBeNull();
    expect(open!).toBeGreaterThanOrEqual(0.15);
    expect(open!).toBeLessThanOrEqual(0.95);
  });

  it('opens and closes through the line, and is the same for the same time', () => {
    const samples = Array.from({ length: 40 }, (_, i) => mouthAt(lines, cast, 0, 1.1 + i * 0.045)!);
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.4);
    expect(mouthAt(lines, cast, 0, 2.123)).toBe(mouthAt(lines, cast, 0, 2.123));
  });

  it('leaves a speaker given to nobody silent on stage', () => {
    expect(mouthAt(lines, { Rudra: NO_SLOT, Guddu: 1 }, 0, 2)).toBeNull();
  });
});
