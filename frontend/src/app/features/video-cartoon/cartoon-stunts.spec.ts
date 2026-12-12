import { StageCharacter, hitStage, stageSlots } from './cartoon-draw';
import { StageSlot } from './cartoon-layout';
import { Gesture, Timeline } from './cartoon-script';
import { jumpHeight, jumpSquash, stuntAt, stuntPartner, stuntSounds } from './cartoon-stunts';

const slot = (x: number): StageSlot => ({ x, floorY: 650, h: 300, w: 150, headCentre: 0.16 });
const slots = new Map([[1, slot(250)], [2, slot(800)], [3, slot(450)]]);
const timeline = (gesture: Gesture, to: number | null = null): Timeline => ({
  duration: 6, breaks: [],
  lines: [{ start: 1, end: 5, line: { id: 'l1', speaker: 1, to, gesture, emotion: 'happy', text: 'Wheee!', start: 1, end: 5 } }],
});

describe('playful vehicle and stunt choreography', () => {
  it('drives a jeep and truck, flies a helicopter up, and jumps with squash and stretch', () => {
    for (const [gesture, vehicle] of [['drive-jeep', 'jeep'], ['drive-truck', 'truck'], ['fly-helicopter', 'helicopter']] as const) {
      const middle = stuntAt(timeline(gesture), slots, 3, 1280).get(1)!;
      expect(middle.vehicle).toBe(vehicle);
      expect(stuntSounds(gesture, 1, 5).length).toBeGreaterThan(0);
    }
    expect(stuntAt(timeline('fly-helicopter'), slots, 3, 1280).get(1)!.dy).toBeLessThan(0);
    expect(jumpSquash(0.05)).toBeLessThan(1);
    expect(jumpHeight(0.05)).toBe(0);
    expect(jumpHeight(0.5)).toBeGreaterThan(0.4);
    expect(jumpHeight(0.95)).toBe(0);
    const air = stuntAt(timeline('jump'), slots, 3, 1280).get(1)!;
    expect(air.dy).toBeLessThan(0);
    expect(air.vehicle).toBeNull();
    expect(stuntSounds('jump', 1, 5).map((c) => c.fx)).toEqual(expect.arrayContaining(['boing', 'thud']));
  });
  it('uses the requested on-stage partner, else the nearest placed character', () => {
    expect(stuntPartner(1, 2, slots)).toBe(2);
    expect(stuntPartner(1, 99, slots)).toBe(3);
    expect(stuntPartner(1, 1, slots)).toBe(3);
    expect(stuntPartner(1, null, new Map([[1, slot(250)]]))).toBeNull();
  });

  it('rides only during the line, moves the vehicle, and returns to the anchor', () => {
    for (const gesture of ['ride-bicycle', 'ride-motorcycle', 'drive-car'] as const) {
      const movie = timeline(gesture);
      expect(stuntAt(movie, slots, 0.9, 1280).size).toBe(0);
      expect(stuntAt(movie, slots, 1, 1280).get(1)!.dx).toBe(0);
      const middle = stuntAt(movie, slots, 3, 1280).get(1)!;
      expect(middle.vehicle).not.toBeNull();
      expect(middle.dx).toBeGreaterThan(0);
      expect(stuntAt(movie, slots, 4.999, 1280).get(1)!.dx).toBeLessThan(1);
      expect(stuntAt(movie, slots, 5, 1280).size).toBe(0);
      expect(stuntAt(movie, slots, 3, 1280).get(1)).toEqual(middle);
    }
  });

  it('makes only the selected partner dodge a pretend kick, and solo actors mime it', () => {
    const movie = timeline('pretend-kick', 2);
    const poses = stuntAt(movie, slots, 3, 1280);
    expect(poses.get(1)!.amount).toBeCloseTo(1);
    expect(poses.get(2)).toMatchObject({ gesture: 'dodge', reacting: true });
    expect(poses.has(3)).toBe(false);
    expect(stuntAt(movie, new Map([[1, slot(250)]]), 3, 1280).size).toBe(1);
    expect(stuntAt(movie, new Map([[2, slot(800)]]), 3, 1280).size).toBe(0);
    const reversed = new Map([[1, slot(800)], [2, slot(250)]]);
    expect(stuntAt(movie, reversed, 3, 1280).get(1)!.direction).toBe(-1);
  });

  it('does not replace a partner’s own concurrent vehicle action with a reaction', () => {
    const kick = timeline('pretend-punch', 2);
    const drive = timeline('drive-car').lines[0];
    const movie: Timeline = { ...kick, lines: [...kick.lines, { ...drive, line: { ...drive.line, speaker: 2 } }] };
    expect(stuntAt(movie, slots, 3, 1280).get(2)).toMatchObject({ vehicle: 'car', reacting: false });
  });

  it('keeps sound cues on the action clock when a line is retimed', () => {
    const sounds = stuntSounds('pretend-kick', 2, 6);
    expect(sounds.map((s) => s.fx)).toEqual(['whoosh', 'scream', 'boing']);
    expect(sounds[0].at).toBeCloseTo(2.72);
    expect(sounds[2].at).toBe(4);
    expect(stuntSounds('ride-bicycle', 4, 8)[0]).toMatchObject({ fx: 'ding', at: 4 });
    expect(stuntSounds('drive-car', 4, 8).map((s) => [s.fx, s.at])).toEqual([['engine', 4], ['brake', 7.2]]);
    expect(stuntSounds('tumble', 0, 2).map((s) => s.fx)).toEqual(['slide', 'scream', 'boing']);
  });

  it('runs out toward the partner, turns round halfway and comes back to its place', () => {
    const movie = timeline('run', 2);
    const out = stuntAt(movie, slots, 2, 1280).get(1)!;
    const back = stuntAt(movie, slots, 4, 1280).get(1)!;
    expect(out.dx).toBeGreaterThan(0);
    expect(out.direction).toBe(1);
    expect(back.direction).toBe(-1);
    expect(back.tilt).toBeLessThan(0);
    expect(stuntAt(movie, slots, 4.999, 1280).get(1)!.dx).toBeLessThan(1);
    expect(stuntAt(movie, slots, 3, 1280).has(2)).toBe(false);
    expect(stuntSounds('run', 1, 5)).toEqual([{ fx: 'whoosh', at: 1, word: null }]);
  });

  it('picks a moving rider at the displayed vehicle position', () => {
    const stage: StageCharacter[] = [{ id: 1, art: { closed: null, open: null }, size: 1, x: 0.2, y: 0.9 }];
    const layout = stageSlots(stage, 1280, 720);
    const poses = stuntAt(timeline('drive-car'), layout, 3, 1280);
    const rider = layout.get(1)!, pose = poses.get(1)!;
    expect(hitStage(stage, layout, rider.x + pose.dx + 90, rider.floorY - 40, poses)).toBe(1);
  });
});
