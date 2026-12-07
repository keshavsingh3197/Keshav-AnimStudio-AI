import { FaceSample, FaceTrack, trackFrom } from './cartoon-track';
import {
  VideoBreakdown, VideoPersonMoment, castWithAi, facingAt, mainSetting, matchTracks, positionOf, readBreakdown,
  regroupTracks, stageDirection, stagedX, talkingWithAi,
} from './cartoon-understand';

/** Samples every 0.1 s from `from` to `to`, at `x` (or where `xAt` says), mouth as `mouth` says. */
function samples(from: number, to: number, x: number | ((t: number) => number), mouth: (t: number) => number = () => 0, seenFace = true): FaceSample[] {
  const out: FaceSample[] = [];
  for (let t = from; t <= to + 1e-9; t += 0.1) {
    const tt = Math.round(t * 10) / 10;
    out.push({
      t: tt, cx: typeof x === 'number' ? x : x(tt), cy: 0.3, w: 0.1, h: 0.12, roll: 0, mouthOpen: mouth(tt), blink: 0, body: null, seenFace,
    });
  }
  return out;
}

const moment = (personId: number, start: number, end: number, position: VideoPersonMoment['position'], extra: Partial<VideoPersonMoment> = {}): VideoPersonMoment => ({
  start, end, personId, position, depth: 'near', posture: 'standing', movement: 'none', action: '', gaze: 'unknown', looksAtPersonId: null, emotion: 'neutral', ...extra,
});

/** Two people: 1 (teacher) on the left, 2 (student) on the right, for 10 s; 1 speaks 0-4, 2 speaks 5-8. */
const twoPeople = (moments?: VideoPersonMoment[]): VideoBreakdown => ({
  durationSec: 10,
  people: [
    { id: 1, label: 'teacher', description: 'grey kurta', ageGroup: 'older', role: 'teacher' },
    { id: 2, label: 'student', description: 'red t-shirt', ageGroup: 'child', role: 'student' },
  ],
  moments: moments ?? [
    moment(1, 0, 10, 'left', { gaze: 'person', looksAtPersonId: 2 }),
    moment(2, 0, 10, 'right'),
  ],
  speech: [{ start: 0, end: 4, personId: 1 }, { start: 5, end: 8, personId: 2 }],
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

  it('puts x into thirds of the frame', () => {
    expect([0.1, 0.5, 0.9].map(positionOf)).toEqual(['left', 'centre', 'right']);
  });

  it('matches each track to the AI person whose places agree with it', () => {
    const left = trackFrom(1, samples(0, 10, 0.2));
    const right = trackFrom(2, samples(0, 10, 0.8));
    const m = matchTracks([right, left], twoPeople());
    expect(m.get(1)?.personId).toBe(1);
    expect(m.get(2)?.personId).toBe(2);
  });

  it('does not match a track that disagrees with everyone', () => {
    const b = twoPeople([moment(1, 0, 10, 'left'), moment(2, 0, 10, 'left')]);
    const right = trackFrom(1, samples(0, 10, 0.85));
    expect(matchTracks([right], b).size).toBe(0);
  });

  it('splits a track where the tracker swapped two people, and joins the pieces of each', () => {
    // The people cross at 5 s: teacher goes left -> right, student right -> left. The tracker kept
    // following the left-hand spot (track 1) and the right-hand spot (track 2) instead.
    const b = twoPeople([moment(1, 0, 5, 'left'), moment(1, 5, 10, 'right'), moment(2, 0, 5, 'right'), moment(2, 5, 10, 'left')]);
    const leftSpot = trackFrom(1, samples(0, 10, 0.2));
    const rightSpot = trackFrom(2, samples(0, 10, 0.8));

    const { tracks, changed } = regroupTracks([leftSpot, rightSpot], b);

    expect(changed).toBe(true);
    expect(tracks.length).toBe(2);
    // Each regrouped track is one person: on the left first and on the right after, or the other way.
    const sides = tracks.map((t) => [positionOf(t.samples[0].cx), positionOf(t.samples[t.samples.length - 1].cx)]);
    expect(sides).toContainEqual(['left', 'right']);
    expect(sides).toContainEqual(['right', 'left']);
    for (const t of tracks) expect(t.firstT).toBe(0);
  });

  it('leaves tracks alone when the AI agrees with them', () => {
    const tracks = [trackFrom(1, samples(0, 10, 0.2)), trackFrom(2, samples(0, 10, 0.8))];
    const r = regroupTracks(tracks, twoPeople());
    expect(r.changed).toBe(false);
    expect(r.tracks).toEqual(tracks);
  });

  it('does not split for a short disagreement', () => {
    // A 0.6 s wobble across the line is the tracker's noise, not another person.
    const wobble = trackFrom(1, samples(0, 10, (t) => (t > 4 && t < 4.6 ? 0.8 : 0.2)));
    expect(regroupTracks([wobble, trackFrom(2, samples(0, 10, 0.8))], twoPeople()).changed).toBe(false);
  });

  it('joins two tracks of one person the tracker lost in between', () => {
    const b = twoPeople();
    const before = trackFrom(1, samples(0, 3, 0.2));
    const after = trackFrom(2, samples(6, 10, 0.2));
    const student = trackFrom(3, samples(0, 10, 0.8));
    const { tracks, changed } = regroupTracks([before, after, student], b);
    expect(changed).toBe(true);
    expect(tracks.length).toBe(2);
    expect(tracks.find((t) => t.samples[0].cx < 0.5)!.lastT).toBe(10);
  });

  it('casts one character per AI person, busiest first, the same for each of their tracks', () => {
    const b = twoPeople();
    const teacherA = trackFrom(1, samples(0, 3, 0.2));
    const teacherB = trackFrom(2, samples(6, 10, 0.2));
    const student = trackFrom(3, samples(0, 10, 0.8));
    const stranger = trackFrom(4, samples(2, 3, 0.5));
    const matches = new Map([[1, { personId: 1, score: 1 }], [2, { personId: 1, score: 1 }], [3, { personId: 2, score: 1 }]]);

    const picks = castWithAi([teacherA, teacherB, student, stranger], matches, b, ['main', 'second', 'third']);

    // Student: 10 s on screen + 1.5 s for speech; teacher: 7 s + 2 s. The student is the main role.
    expect(picks).toEqual([
      { trackId: 1, characterId: 'second' },
      { trackId: 2, characterId: 'second' },
      { trackId: 3, characterId: 'main' },
      { trackId: 4, characterId: 'third' },
    ]);
  });

  it('talks only in the person own turns, and shuts the mouth in the other person turn', () => {
    const b = twoPeople();
    // The face model sees the teacher's mouth moving the whole time (laughing in the student's turn too).
    const teacher = trackFrom(1, samples(0, 10, 0.2, (t) => (Math.round(t * 10) % 2 ? 0.6 : 0)));
    const talk = talkingWithAi(teacher, 1, b);
    const at = (t: number) => talk[teacher.samples.findIndex((s) => s.t === t)];
    expect(teacher.talking[teacher.samples.findIndex((s) => s.t === 6.1)]).toBe(true);
    expect(at(2.1)).toBe(true);
    expect(at(6.1)).toBe(false);
    // Nobody speaks at 9 s: a mouth the face model saw moving still moves.
    expect(at(9.1)).toBe(true);
  });

  it('follows the sound in the person turns when the face model could not see the mouth', () => {
    const b = twoPeople();
    const student = trackFrom(2, samples(0, 10, 0.8, () => 0, false));
    const hop = 0.1;
    const loudMouth = Array.from({ length: 101 }, (_, i) => i % 2 === 0);
    const talk = talkingWithAi(student, 2, b, { loudMouth, hop });
    const at = (t: number) => talk[student.samples.findIndex((s) => s.t === t)];
    expect(at(6)).toBe(true);
    expect(at(6.1)).toBe(false);
    expect(at(2)).toBe(false);
  });

  it('faces whom the person looks at, and a listener faces the speaker', () => {
    const b = twoPeople();
    const stage = new Map([[1, 200], [2, 500]]);
    // The teacher looks at the student, who stands to the right.
    expect(facingAt(b, 1, 6, stage)).toBe(1);
    // The student, with no gaze given, faces the teacher while the teacher speaks.
    expect(facingAt(b, 2, 2, stage)).toBe(-1);
    // ...and with nobody else on stage, faces the viewer.
    expect(facingAt(b, 2, 2, new Map([[2, 500]]))).toBe(0);
  });

  it('faces the camera when the AI says so', () => {
    const b = twoPeople([moment(1, 0, 10, 'left', { gaze: 'camera' }), moment(2, 0, 10, 'right')]);
    expect(facingAt(b, 1, 6, new Map([[1, 200], [2, 500]]))).toBe(0);
  });

  it('moves a person to the AI side only where the tracker was unsure', () => {
    const b = twoPeople();
    const seen = trackFrom(1, samples(0, 10, 0.55));
    const standIn = trackFrom(2, samples(0, 10, 0.55, () => 0, false));
    expect(stagedX(seen, 1, b, 5, 0.55)).toBe(0.55);
    // The AI puts person 2 on the right; a body stand-in in the centre is moved most of the way there.
    expect(stagedX(standIn, 2, b, 5, 0.55)).toBeGreaterThan(0.7);

    const matches = new Map([[1, { personId: 1, score: 1 }], [2, { personId: 2, score: 1 }]]);
    const direction = stageDirection([seen, standIn], matches, b);
    expect(direction.x(1, 5, 0.55)).toBe(0.55);
    expect(direction.facing(1, 6, new Map([[1, 100], [2, 600]]))).toBe(1);
    // A track the AI couldn't place faces the viewer and stays where the tracker had it.
    expect(direction.facing(9, 6, new Map([[9, 100]]))).toBe(0);
    expect(direction.x(9, 5, 0.3)).toBe(0.3);
  });

  it('picks the setting seen longest, without the cut-aways', () => {
    expect(mainSetting(twoPeople())).toEqual({ setting: 'Classroom', place: 'a classroom with a blackboard' });
    expect(mainSetting({ ...twoPeople(), scenes: [] })).toBeNull();
  });

  it('keeps a track the same object when nothing changed, so its sound-based talking stays', () => {
    const t: FaceTrack = trackFrom(1, samples(0, 10, 0.2));
    expect(regroupTracks([t], { ...twoPeople(), moments: [] }).tracks[0]).toBe(t);
  });
});
