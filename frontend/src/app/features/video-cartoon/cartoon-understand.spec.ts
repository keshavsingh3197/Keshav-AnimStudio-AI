import { VideoBreakdown, mainSetting, readBreakdown, speakingTime } from './cartoon-understand';

/** Two people: 1 (teacher) on the left, 2 (student) on the right, for 10 s; 1 speaks 0-4, 2 speaks 5-8. */
const twoPeople = (): VideoBreakdown => ({
  durationSec: 10,
  people: [
    { id: 1, label: 'teacher', description: 'grey kurta', ageGroup: 'older', role: 'teacher' },
    { id: 2, label: 'student', description: 'red t-shirt', ageGroup: 'child', role: 'student' },
  ],
  moments: [],
  speech: [
    { start: 0, end: 4, personId: 1, text: 'Homework?', emotion: 'angry', gesture: 'point', toPersonId: 2 },
    { start: 5, end: 8, personId: 2, text: 'The dog ate it!', emotion: 'scared', gesture: 'shrug', toPersonId: 1 },
  ],
  scenes: [
    { start: 0, end: 7, setting: 'Classroom', place: 'a classroom with a blackboard', isCutaway: false },
    { start: 7, end: 8, setting: null, place: 'a meme', isCutaway: true },
    { start: 8, end: 10, setting: 'Kitchen', place: 'a kitchen', isCutaway: false },
  ],
  onScreenText: [],
});

describe('cartoon understanding', () => {
  it('reads the server answer and leaves out entries of the wrong shape', () => {
    const b = readBreakdown({
      durationSec: 5,
      people: [{ id: 1, label: 'man' }, { id: 'x' }, null],
      moments: [
        { start: 0, end: 2, personId: 1, position: 'left' },
        { start: 0, end: 2, personId: 9, position: 'left' },
        { start: 3, end: 1, personId: 1, position: 'left' },
        { start: 0, end: 2, personId: 1, position: 'upstairs' },
      ],
      speech: [{ start: 0, end: 1, personId: 1 }, { start: 'a', end: 1, personId: 1 }],
      scenes: 'not a list',
    })!;
    expect(b.people.map((p) => p.id)).toEqual([1]);
    expect(b.moments.length).toBe(1);
    expect(b.speech.length).toBe(1);
    expect(b.scenes).toEqual([]);
    expect(readBreakdown('nope')).toBeNull();
    expect(readBreakdown([1, 2])).toBeNull();
  });

  it('keeps each line\'s words, mood, hands and listener', () => {
    const b = readBreakdown({
      durationSec: 5,
      people: [{ id: 1, label: 'teacher' }, { id: 2, label: 'student' }],
      speech: [
        { start: 0, end: 1, personId: 1, text: '  होमवर्क कहाँ है?  ', emotion: 'angry', gesture: 'point', toPersonId: 2 },
        { start: 1, end: 2, personId: 2, text: 7, toPersonId: 2 },
      ],
    })!;
    expect(b.speech[0]).toMatchObject({ text: 'होमवर्क कहाँ है?', emotion: 'angry', gesture: 'point', toPersonId: 2 });
    // No words, no mood or hands given, and "said to themself" is no listener.
    expect(b.speech[1]).toMatchObject({ text: '', emotion: 'unknown', gesture: 'none', toPersonId: null });
  });

  it('picks the setting seen longest, without the cut-aways', () => {
    expect(mainSetting(twoPeople())).toEqual({ setting: 'Classroom', place: 'a classroom with a blackboard' });
    expect(mainSetting({ ...twoPeople(), scenes: [] })).toBeNull();
  });

  it('adds up how long each person speaks', () => {
    expect(speakingTime(twoPeople())).toEqual(new Map([[1, 4], [2, 3]]));
  });
});
