import {
  CartoonScript, GAP_SEC, LEAD_SEC, ScriptLine, TAIL_SEC, chunkKey, defaultVoices, editLine, estimatedLengths, moveLine,
  newLine, originalTimeline, removeLine, scriptFromBreakdown, speakChunks, splitBySilence, spokenTimeline, hasNoWords, paceSeconds, tunedTimeline,
} from './cartoon-script';
import { VideoBreakdown, VideoPersonMoment } from './cartoon-understand';

const moment = (personId: number, start: number, end: number, position: VideoPersonMoment['position']): VideoPersonMoment => ({
  start, end, personId, position, depth: 'near', posture: 'standing', movement: 'none', action: '', gaze: 'unknown', looksAtPersonId: null, emotion: 'neutral',
});

/** A student (mostly on the right) and a teacher (on the left), a meme cut in two pieces, and a stranger who is never seen nor heard. */
const breakdown: VideoBreakdown = {
  durationSec: 12,
  people: [
    { id: 1, label: 'student', description: 'red t-shirt', ageGroup: 'child', role: 'student' },
    { id: 2, label: 'teacher', description: 'grey kurta', ageGroup: 'older', role: 'teacher' },
    { id: 3, label: 'stranger', description: '', ageGroup: 'adult', role: '' },
  ],
  moments: [moment(1, 0, 2, 'left'), moment(1, 2, 10, 'right'), moment(2, 0, 10, 'left')],
  speech: [
    { start: 0.5, end: 2, personId: 2, text: 'Homework kahan hai?', emotion: 'angry', gesture: 'point', toPersonId: 1 },
    { start: 2.5, end: 4, personId: 1, text: 'Kutta kha gaya!', emotion: 'grumpy', gesture: 'dance', toPersonId: null },
    { start: 6, end: 6.1, personId: 2, text: '', emotion: 'unknown', gesture: 'none', toPersonId: null },
  ],
  scenes: [
    { start: 4, end: 4.5, setting: null, place: 'meme', isCutaway: true },
    { start: 4.6, end: 5.5, setting: null, place: 'meme', isCutaway: true },
    { start: 9, end: 9.2, setting: null, place: 'flash', isCutaway: true },
  ],
  onScreenText: [],
};

const line = (id: string, speaker: number, text: string, start = 0, end = 1): ScriptLine =>
  ({ id, speaker, to: null, text, emotion: 'neutral', gesture: 'none', start, end });

describe('the cartoon script', () => {
  it('casts everyone seen or heard left to right, with every line and the cut-aways', () => {
    const s = scriptFromBreakdown(breakdown);
    expect(s.people.map((p) => [p.id, p.position])).toEqual([[2, 'left'], [1, 'right']]);
    expect(s.lines.map((l) => l.id)).toEqual(['l1', 'l2', 'l3']);
    expect(s.lines[0]).toMatchObject({ speaker: 2, to: 1, text: 'Homework kahan hai?', emotion: 'angry', gesture: 'point' });
    // Moods and gestures outside the lists fall back; a line too short to see gets a little length.
    expect(s.lines[1]).toMatchObject({ emotion: 'unknown', gesture: 'none' });
    expect(s.lines[2].end).toBeCloseTo(6.2, 5);
    // The two meme pieces are one cut-away; a flash too short to see is none.
    expect(s.breaks).toEqual([{ start: 4, end: 5.5 }]);
  });

  it('adds, edits, moves and removes lines', () => {
    let s: CartoonScript = scriptFromBreakdown(breakdown);
    s = newLine(s, 1, 'l1');
    expect(s.lines.map((l) => l.id)).toEqual(['l1', 'l4', 'l2', 'l3']);
    expect(s.lines[1]).toMatchObject({ speaker: 1, text: '', start: 2 });
    s = editLine(s, 'l4', { text: 'Sorry sir' });
    expect(s.lines[1].text).toBe('Sorry sir');
    s = moveLine(s, 'l4', -1);
    expect(s.lines.map((l) => l.id)).toEqual(['l4', 'l1', 'l2', 'l3']);
    expect(moveLine(s, 'l4', -1)).toBe(s);
    s = removeLine(s, 'l2');
    expect(s.lines.map((l) => l.id)).toEqual(['l4', 'l1', 'l3']);
    expect(newLine(s, 2, null).lines.at(-1)!.id).toBe('l5');
  });

  it('keeps the video\'s times with its own sound', () => {
    const t = originalTimeline(scriptFromBreakdown(breakdown));
    expect(t.duration).toBe(12);
    expect(t.lines[1]).toMatchObject({ start: 2.5, end: 4 });
    expect(t.breaks).toEqual([{ start: 4, end: 5.5, index: 0 }]);
  });

  it('lays new voices end to end, in the script\'s order, with the cut-away where it came', () => {
    const s = scriptFromBreakdown(breakdown);
    const t = spokenTimeline(moveLine(s, 'l2', -1), new Map([['l1', 2], ['l2', 1]]));
    // l2 was moved first; l3 has no audio and is left out.
    expect(t.lines.map((l) => l.line.id)).toEqual(['l2', 'l1']);
    expect(t.lines[0].start).toBeCloseTo(LEAD_SEC, 5);
    expect(t.lines[0].end).toBeCloseTo(LEAD_SEC + 1, 5);
    expect(t.lines[1].start).toBeCloseTo(LEAD_SEC + 1 + GAP_SEC, 5);
    expect(t.lines[1].end).toBeCloseTo(LEAD_SEC + 3 + GAP_SEC, 5);
    const b = t.breaks[0];
    expect(b.index).toBe(0);
    expect(b.start).toBeCloseTo(LEAD_SEC + 3 + 2 * GAP_SEC, 5);
    expect(b.end - b.start).toBeCloseTo(1.5, 5);
    expect(t.duration).toBeCloseTo(b.end + TAIL_SEC, 5);
  });

  it("keeps the video's tune: each line when it comes in the video, later only when the one before runs long", () => {
    const s = scriptFromBreakdown(breakdown);
    const t = tunedTimeline(s, new Map([['l1', 2], ['l2', 1]]));
    // l1 starts when it did (0.5 s) but runs 0.5 s longer, so l2 waits for it and a gap; the cut-away follows.
    expect(t.lines.map((l) => [l.line.id, l.start, l.end])).toEqual([['l1', 0.5, 2.5], ['l2', 2.8, 3.8]]);
    expect(t.breaks[0].start).toBeCloseTo(4.1, 5);
    // A short new voice never makes the cartoon shorter than the video.
    expect(t.duration).toBe(12);
    const quick = tunedTimeline(s, new Map([['l1', 0.5], ['l2', 0.5]]));
    expect(quick.lines.map((l) => l.start)).toEqual([0.5, 2.5]);
  });

  it('tells a reading without any words from one with some', () => {
    const s = scriptFromBreakdown(breakdown);
    expect(hasNoWords(s)).toBe(false);
    expect(hasNoWords({ ...s, lines: s.lines.map((l) => ({ ...l, text: ' ' })) })).toBe(true);
    expect(hasNoWords({ ...s, lines: [] })).toBe(false);
  });

  it('says a line at the pace it had in the video, and keys the speech by it', () => {
    expect(paceSeconds(line('a', 1, 'hi', 1, 3.44))).toBe(2.4);
    expect(paceSeconds(line('a', 1, 'hi', 1, 1.1))).toBeNull();
    const l = line('a', 1, 'hi', 0, 2);
    expect(chunkKey([l], () => 'Puck', true)).not.toBe(chunkKey([l], () => 'Puck'));
  });

  it('estimates how long a line takes before it is spoken', () => {
    const lengths = estimatedLengths([line('a', 1, 'Hi'), line('b', 1, 'x'.repeat(40)), line('c', 1, '  ')]);
    expect(lengths.get('a')).toBe(0.8);
    expect(lengths.get('b')).toBeCloseTo(3, 5);
    expect(lengths.has('c')).toBe(false);
  });
});

describe('speaking the script', () => {
  it('asks for at most two speakers at a time, and skips lines without words', () => {
    const chunks = speakChunks([line('a', 1, 'one'), line('b', 2, 'two'), line('c', 1, 'three'), line('d', 3, 'four'), line('e', 3, ' ')]);
    expect(chunks.map((c) => c.map((l) => l.id))).toEqual([['a', 'b', 'c'], ['d']]);
    const long = Array.from({ length: 20 }, (_, i) => line(`l${i}`, 1, 'word'));
    expect(speakChunks(long).map((c) => c.length)).toEqual([16, 4]);
  });

  it('keys speech by its words, moods and voices', () => {
    const chunk = [line('a', 1, 'Hello'), line('b', 2, 'Bye')];
    const key = chunkKey(chunk, (sp) => (sp === 1 ? 'Puck' : 'Kore'));
    expect(key).toBe(chunkKey(chunk, (sp) => (sp === 1 ? 'Puck' : 'Kore')));
    expect(key).not.toBe(chunkKey(chunk, () => 'Puck'));
    expect(key).not.toBe(chunkKey([chunk[0], { ...chunk[1], text: 'Bye!' }], (sp) => (sp === 1 ? 'Puck' : 'Kore')));
  });

  it('finds each line in a chunk of speech at its pauses', () => {
    const hop = 0.1;
    // Silence, 1 s of speech, a 0.5 s pause, 0.5 s of speech, a 0.3 s pause, 1 s of speech, silence.
    const rms = [0, 0, ...Array(10).fill(0.5), ...Array(5).fill(0), ...Array(5).fill(0.4), 0.01, 0, 0, ...Array(10).fill(0.6), 0, 0];
    const spans = splitBySilence(rms, hop, [10, 5, 10]);
    expect(spans.length).toBe(3);
    expect(spans[0]).toEqual([0.2, 1.2]);
    expect(spans[1][0]).toBeCloseTo(1.7, 5);
    expect(spans[1][1]).toBeCloseTo(2.2, 5);
    expect(spans[2][1]).toBeCloseTo(3.5, 5);
    // One line: from the first to the last loud moment.
    expect(splitBySilence(rms, hop, [1])).toEqual([[0.2, 3.5]]);
  });

  it('shares the speech by line length when the pauses are too few', () => {
    const spans = splitBySilence(Array(30).fill(0.5), 0.1, [1, 2]);
    expect(spans[0][0]).toBe(0);
    expect(spans[0][1]).toBeCloseTo(1, 5);
    expect(spans[1][1]).toBeCloseTo(3, 5);
  });
});

describe('voices', () => {
  it('suits the card\'s age and gender, keeps what the user picked, and gives no two the same', () => {
    const voices = defaultVoices([
      { id: 'golu', age: 10, gender: 'Male' },
      { id: 'mummy', age: 35, gender: 'female' },
      { id: 'dadi', age: 70, gender: 'Female' },
      { id: 'sharma', age: 55, gender: 'male' },
      { id: 'person:4', ageGroup: 'child' },
    ], new Map([['sharma', 'Charon'], ['ghost', 'Puck'], ['mummy', 'not-a-voice']]));
    expect(voices.get('golu')).toBe('Puck');
    expect(voices.get('mummy')).toBe('Kore');
    expect(voices.get('dadi')).toBe('Gacrux');
    expect(voices.get('sharma')).toBe('Charon');
    expect(new Set(voices.values()).size).toBe(5);
    expect(voices.has('ghost')).toBe(false);
  });
});
