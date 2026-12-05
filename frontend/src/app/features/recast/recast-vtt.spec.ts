import { RecastLine } from '../../core/services/recast.service';
import { parseSubtitles } from '../motion-copy/motion-copy-voice';
import { toWebVtt, vttFileName, vttTime } from './recast-vtt';

function line(index: number, speaker: string, text: string, start: number, end: number): RecastLine {
  return { index, scene: 0, speaker, text, emotion: 'neutral', action: null, shot: null, startSeconds: start, endSeconds: end };
}

const names: Record<string, string> = { S1: 'Rudra', S2: 'Guddu' };
const nameOf = (k: string) => names[k] ?? `Speaker ${k.slice(1)}`;

describe('vttTime', () => {
  it('writes hours, minutes, seconds and milliseconds', () => {
    expect(vttTime(0)).toBe('00:00:00.000');
    expect(vttTime(3.5)).toBe('00:00:03.500');
    expect(vttTime(3725.0456)).toBe('01:02:05.046');
    expect(vttTime(-2)).toBe('00:00:00.000');
  });
});

describe('toWebVtt', () => {
  it('writes voice-tagged cues in time order and skips empty lines', () => {
    const vtt = toWebVtt(
      [line(1, 'S2', 'Chacha, dar lag raha hai!', 3.5, 5.25), line(0, 'S1', 'Sab log peeche raho.', 1, 3), line(2, 'S1', '   ', 6, 7), line(3, 'S1', 'Zero', 8, 8)],
      nameOf,
    );
    expect(vtt).toBe(
      'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<v Rudra>Sab log peeche raho.\n\n00:00:03.500 --> 00:00:05.250\n<v Guddu>Chacha, dar lag raha hai!\n',
    );
  });

  it('escapes reserved characters and cannot be broken by a name or text', () => {
    const vtt = toWebVtt([line(0, 'S9', 'a < b & c --> d\nnext', 1, 2)], () => 'Bad>Name\n');
    expect(vtt).toContain('<v Bad Name>a &lt; b &amp; c -&gt; d next');
    expect(vtt.split('-->').length).toBe(2);
  });

  it('is read back by Motion Copy with the same speakers, words and times', () => {
    const vtt = toWebVtt([line(0, 'S1', 'Tom & Jerry <3', 1, 3), line(1, 'S2', 'Main hoon!', 3.5, 5.25), line(2, 'S3', 'Kaun?', 6, 7)], nameOf);
    const r = parseSubtitles(vtt);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines.map((l) => [l.start, l.end, l.speaker, l.text])).toEqual([
      [1, 3, 'Rudra', 'Tom & Jerry <3'],
      [3.5, 5.25, 'Guddu', 'Main hoon!'],
      [6, 7, 'Speaker 3', 'Kaun?'],
    ]);
  });
});

describe('vttFileName', () => {
  it('makes a safe name from the title', () => {
    expect(vttFileName('Rudra: the "entry" / part 1')).toBe('Rudra-the-entry-part-1.vtt');
    expect(vttFileName('रुद्र लोहार')).toBe('रुद्र-लोहार.vtt');
    expect(vttFileName('')).toBe('recast.vtt');
    expect(vttFileName(null)).toBe('recast.vtt');
  });
});
