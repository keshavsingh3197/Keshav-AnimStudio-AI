import { FullJoints } from '../motion-copy/sprite-rig';
import { actAt, actingJoints, gestureArms, lineAt, lookTarget } from './cartoon-act';
import { ScriptLine, Timeline } from './cartoon-script';

const line = (id: string, speaker: number, to: number | null, gesture: ScriptLine['gesture'] = 'explain', emotion = 'neutral'): ScriptLine =>
  ({ id, speaker, to, text: id, emotion, gesture, start: 0, end: 0 });

/** Stage, left to right: 1, 2, 3. Person 1 tells 3 off (1-3 s), 3 answers 1 (4-6 s), then 2 laughs (8-9 s). */
const timeline: Timeline = {
  duration: 12,
  lines: [
    { line: line('a', 1, 3, 'point', 'angry'), start: 1, end: 3 },
    { line: line('b', 3, 1, 'shrug'), start: 4, end: 6 },
    { line: line('c', 2, null, 'laugh', 'laughing'), start: 8, end: 9 },
  ],
  breaks: [],
};
const stage = [1, 2, 3];

const REST: FullJoints = {
  head: { x: 50, y: 20 },
  lS: { x: 60, y: 40 }, rS: { x: 40, y: 40 },
  lE: { x: 62, y: 60 }, rE: { x: 38, y: 60 },
  lW: { x: 63, y: 80 }, rW: { x: 37, y: 80 },
  lH: { x: 56, y: 90 }, rH: { x: 44, y: 90 },
  lK: { x: 56, y: 115 }, rK: { x: 44, y: 115 },
  lA: { x: 56, y: 140 }, rA: { x: 44, y: 140 },
};

describe('acting the script', () => {
  it('knows who is saying which line', () => {
    expect(lineAt(timeline, 1, 2)?.line.id).toBe('a');
    expect(lineAt(timeline, 1, 3.5)).toBeNull();
    expect(lineAt(timeline, 3, 2)).toBeNull();
  });

  it('looks at whom the line is for, and listeners at the speaker', () => {
    expect(lookTarget(timeline, stage, 1, 2)).toBe(3);
    expect(lookTarget(timeline, stage, 2, 2)).toBe(1);
    expect(lookTarget(timeline, stage, 3, 2)).toBe(1);
    // Answering: 3 looks back at 1; a line for nobody in particular looks at the nearest person.
    expect(lookTarget(timeline, stage, 3, 5)).toBe(1);
    expect([1, 3]).toContain(lookTarget(timeline, stage, 2, 8.5));
    // Before anyone speaks, toward the first speaker; nobody else on stage, nobody to look at.
    expect(lookTarget(timeline, stage, 2, 0)).toBe(1);
    expect(lookTarget(timeline, [1], 1, 2)).toBeNull();
  });

  it('turns toward the one looked at, easing into it', () => {
    const settled = actAt(timeline, stage, 2.5);
    expect(settled.get(1)!.turn).toBeCloseTo(0.9, 5);
    expect(settled.get(3)!.turn).toBeCloseTo(-0.9, 5);
    // Just after 3 starts answering, person 2 is still turning from 1 (left) toward 3 (right).
    const turning = actAt(timeline, stage, 4.1).get(2)!.turn;
    expect(turning).toBeGreaterThan(-0.9);
    expect(turning).toBeLessThan(0.9);
  });

  it('gestures on the line, rising in and settling out, and bounces when laughing', () => {
    const at = (t: number) => actAt(timeline, stage, t).get(1)!;
    expect(at(0.5)).toMatchObject({ speaking: false, gesture: 'none', strength: 0 });
    expect(at(1.1).strength).toBeGreaterThan(0);
    expect(at(1.1).strength).toBeLessThan(1);
    expect(at(2)).toMatchObject({ speaking: true, gesture: 'point', strength: 1 });
    expect(at(3.1)).toMatchObject({ speaking: false, gesture: 'point' });
    expect(at(3.1).strength).toBeLessThan(1);
    expect(at(3.5).strength).toBe(0);
    const laughs = [8.1, 8.3, 8.5, 8.7].map((t) => actAt(timeline, stage, t).get(2)!.bounce);
    expect(Math.max(...laughs)).toBeGreaterThan(0);
  });

  it('moves the arms for a gesture and keeps the legs where they are', () => {
    const still = actingJoints(REST, { gesture: 'none', strength: 0, speaking: false }, 0, 1, 1);
    const point = actingJoints(REST, { gesture: 'point', strength: 1, speaking: true }, 1, 1, 1);
    const hand = (j: typeof point, side: 'lW' | 'rW') => Math.hypot(j[side]!.x - REST[side].x, j[side]!.y - REST[side].y);
    expect(Math.max(hand(point, 'lW'), hand(point, 'rW'))).toBeGreaterThan(Math.max(hand(still, 'lW'), hand(still, 'rW')) + 10);
    expect(point.lA!.y).toBeCloseTo(still.lA!.y, 0);
  });
});

describe('acting the beats of a longer action', () => {
  it('settles a beat inside its own time so the next beat starts from rest; a whole line settles after its end', () => {
    const beats: Timeline = {
      duration: 8, breaks: [],
      lines: [
        { start: 1, end: 3, line: { ...line('b1', 1, null, 'take-bottle', 'happy'), start: 1, end: 3, beat: true } },
        { start: 3, end: 5, line: { ...line('b2', 1, null, 'throw-bottle', 'happy'), start: 3, end: 5, beat: true } },
      ],
    };
    expect(actAt(beats, [1, 2], 2).get(1)!.strength).toBe(1);
    expect(actAt(beats, [1, 2], 2.95).get(1)!.strength).toBeLessThan(0.1);
    expect(actAt(beats, [1, 2], 3).get(1)!.strength).toBe(0);
    const whole: Timeline = { duration: 8, breaks: [], lines: [{ start: 1, end: 3, line: line('w', 1, null, 'shrug') }] };
    expect(actAt(whole, [1, 2], 3.1).get(1)!.strength).toBeGreaterThan(0);
  });

  it('holds the revolver up to look at its cylinder, and reaches across for the next bottle', () => {
    expect(gestureArms('check-gun', 1, 1).lead.up).toBeGreaterThan(0.5);
    expect(gestureArms('check-gun', 1, 1).back.up).toBeGreaterThan(0.4);
    expect(gestureArms('take-bottle', 1, 1).lead.up).toBeGreaterThan(0.7);
  });
});
