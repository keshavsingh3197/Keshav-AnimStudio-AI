import {
  cueIndexAt,
  cuesAsSrt,
  cuesAsText,
  cuesAsTimedText,
  formatClock,
  parseSubtitleCues,
  parseTimestamp,
} from './transcript-cues';

describe('parseTimestamp', () => {
  it('reads SubRip, WebVTT and plain-second forms', () => {
    expect(parseTimestamp('00:01:02,500')).toBe(62.5);
    expect(parseTimestamp('01:02.5')).toBe(62.5);
    expect(parseTimestamp('62.5')).toBe(62.5);
  });

  it('is NaN for anything that is not a timestamp', () => {
    expect(parseTimestamp('1::2')).toBeNaN();
    expect(parseTimestamp('abc')).toBeNaN();
    expect(parseTimestamp('1:2:3:4')).toBeNaN();
  });
});

describe('parseSubtitleCues', () => {
  it('reads an .srt with a byte order mark, CRLF lines, numbering and inline tags', () => {
    const srt = '﻿1\r\n00:00:01,000 --> 00:00:03,500\r\n<i>Hello</i>\r\nworld\r\n\r\n'
      + '2\r\n00:00:04,000 --> 00:00:05,000\r\nSecond\r\n';

    expect(parseSubtitleCues(srt)).toEqual([
      { startSeconds: 1, endSeconds: 3.5, text: 'Hello world' },
      { startSeconds: 4, endSeconds: 5, text: 'Second' },
    ]);
  });

  it('drops a WebVTT header, NOTE blocks and cue settings', () => {
    const vtt = 'WEBVTT\n\nNOTE written by hand\n\n00:01.000 --> 00:02.000 align:start position:10%\nHi there\n';

    expect(parseSubtitleCues(vtt)).toEqual([{ startSeconds: 1, endSeconds: 2, text: 'Hi there' }]);
  });

  it('never lets a cue end before it starts', () => {
    expect(parseSubtitleCues('00:00:05,000 --> 00:00:04,000\nBackwards\n')[0].endSeconds).toBe(5);
  });

  it('skips cues with no words, and finds nothing in plain text', () => {
    expect(parseSubtitleCues('00:00:01,000 --> 00:00:02,000\n<b></b>\n')).toEqual([]);
    expect(parseSubtitleCues('Just a paragraph of words.\nAnd another.')).toEqual([]);
  });
});

describe('formatClock', () => {
  it('shows minutes and seconds, and hours only past the hour', () => {
    expect(formatClock(62.5)).toBe('1:02');
    expect(formatClock(3662)).toBe('1:01:02');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('writing cues out', () => {
  const cues = [
    { startSeconds: 1, endSeconds: 3.5, text: 'Hi' },
    { startSeconds: 3661.25, endSeconds: 3662, text: 'Yo' },
  ];

  it('as words only', () => {
    expect(cuesAsText(cues)).toBe('Hi\nYo');
  });

  it('as timed text, moved by an offset', () => {
    expect(cuesAsTimedText(cues, 60)).toBe('[1:01] Hi\n[1:02:01] Yo');
  });

  it('as a SubRip file, moved by an offset', () => {
    expect(cuesAsSrt(cues)).toBe(
      '1\n00:00:01,000 --> 00:00:03,500\nHi\n\n2\n01:01:01,250 --> 01:01:02,000\nYo\n');
    expect(cuesAsSrt(cues.slice(0, 1), 1)).toBe('1\n00:00:02,000 --> 00:00:04,500\nHi\n');
  });

  it('round-trips through the parser', () => {
    expect(parseSubtitleCues(cuesAsSrt(cues))).toEqual(cues);
  });
});

describe('cueIndexAt', () => {
  const cues = [
    { startSeconds: 1, endSeconds: 2, text: 'a' },
    { startSeconds: 4, endSeconds: 5, text: 'b' },
  ];

  it('is -1 before the first cue, then the last cue that has started', () => {
    expect(cueIndexAt(cues, 0)).toBe(-1);
    expect(cueIndexAt(cues, 1)).toBe(0);
    expect(cueIndexAt(cues, 3.9)).toBe(0);
    expect(cueIndexAt(cues, 4)).toBe(1);
    expect(cueIndexAt(cues, 100)).toBe(1);
    expect(cueIndexAt([], 10)).toBe(-1);
  });
});
