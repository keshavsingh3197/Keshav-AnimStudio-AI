import { ActionClock, ArmPose, actAt, actionJolt, checkGunTimes, gestureArms, handAt, listeningLife, recoilAt, shotTimesOf, throwTimes } from './cartoon-act';
import { StageCharacter, hitStage, stageSlots } from './cartoon-draw';
import { StageSlot } from './cartoon-layout';
import { Gesture, Timeline } from './cartoon-script';
import { STUNT_LABELS, flyHeight, jumpHeight, jumpSquash, stuntAt, stuntPartner, stuntSounds, walkMoving, walkOut } from './cartoon-stunts';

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
  it('walks over, stands there for the middle of the line, and walks back; to the side the script names', () => {
    expect([walkOut(0), walkOut(0.3), walkOut(0.5), walkOut(0.72), walkOut(1)]).toEqual([0, 1, 1, 1, 0]);
    expect([walkMoving(0.1), walkMoving(0.5), walkMoving(0.9)]).toEqual([true, false, true]);
    const at = (t: number, heading?: -1 | 1) => {
      const tl = timeline('walk');
      const lines = tl.lines.map((l) => ({ ...l, line: { ...l.line, ...(heading ? { heading } : {}) } }));
      return stuntAt({ ...tl, lines }, slots, t, 1280).get(1)!;
    };
    // Towards the nearest other by default (slot 3, 200 px to the right): it walks up to them and stops a body's width
    // short (150 px slots: 200 - 135 = 65), there by 30% of the line, back at its end.
    const there = at(3);
    expect(there.dx).toBeCloseTo(65, 3);
    expect([there.amount, there.dy, there.tilt, there.direction]).toEqual([0, 0, 0, 1]);
    const going = at(1.6);
    expect(going.dx).toBeGreaterThan(0);
    expect(going.dx).toBeLessThan(there.dx);
    expect(going.amount).toBe(1);
    // On the way back it faces home.
    expect(at(4.6).direction).toBe(-1);
    // target=left sends it the other way, as far as the stage has room (its own width from the edge).
    expect(at(3, -1).dx).toBe(-(250 - 150));
    expect(at(3, -1).direction).toBe(-1);
    expect(stuntSounds('walk', 1, 5)).toEqual([]);
  });

  it('sends someone flying: up over their own height, away from whoever did it, spinning, and back where they stood', () => {
    expect([flyHeight(0), flyHeight(1)]).toEqual([0, 0]);
    expect(flyHeight(0.5)).toBeGreaterThan(1.2);
    const up = stuntAt(timeline('fly-away'), slots, 3, 1280).get(1)!;
    expect(up.dy).toBeLessThan(-300);
    expect(up.dx).toBeLessThan(0);
    expect(Math.abs(up.tilt)).toBeGreaterThan(Math.PI);
    const landed = stuntAt(timeline('fly-away'), slots, 4.999, 1280).get(1)!;
    expect(Math.abs(landed.dx)).toBeLessThan(1);
    expect(Math.abs(landed.dy)).toBeLessThan(15);
    expect(stuntSounds('fly-away', 1, 5).map((c) => c.fx)).toEqual(['whoosh', 'scream', 'thud']);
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

describe('the next bottle, the revolver check and the beats of a longer action', () => {
  /** Person 1 (left) does it from 1 s to 5 s, to person 2 (right); `beat` marks it as one beat of a longer action. */
  const beatLine = (gesture: Gesture, beat: boolean): Timeline => ({
    duration: 6, breaks: [],
    lines: [{ start: 1, end: 5, line: { id: 'l1', speaker: 1, to: 2, gesture, emotion: 'happy', text: '♪', start: 1, end: 5, ...(beat ? { beat: true } : {}) } }],
  });

  it('knows both actions, and gives each its sound: a clink for the next bottle, the ratchet for the check', () => {
    expect(STUNT_LABELS['take-bottle']).toBeTruthy();
    expect(STUNT_LABELS['check-gun']).toBeTruthy();
    expect(stuntSounds('take-bottle', 1, 2.2).map((c) => c.fx)).toEqual(['clink']);
    expect(stuntSounds('check-gun', 1, 2.8).map((c) => c.fx)).toEqual(['spin']);
  });

  it('eases a beat in and out by itself, so one beat runs into the next; a whole line does not', () => {
    expect(stuntAt(beatLine('drink', true), slots, 1.02, 1280).get(1)!.amount).toBeLessThan(0.2);
    expect(stuntAt(beatLine('drink', true), slots, 3, 1280).get(1)!.amount).toBe(1);
    expect(stuntAt(beatLine('drink', true), slots, 4.98, 1280).get(1)!.amount).toBeLessThan(0.2);
    expect(stuntAt(beatLine('drink', false), slots, 1.02, 1280).get(1)!.amount).toBe(1);
  });

  it('makes the one next to a revolver that is checked or aimed shrink back, but not for a plain aimed line', () => {
    expect(stuntAt(beatLine('check-gun', true), slots, 3, 1280).get(2)).toMatchObject({ gesture: 'cower', reacting: true });
    expect(stuntAt(beatLine('aim-gun', true), slots, 3, 1280).get(2)).toMatchObject({ gesture: 'cower', reacting: true });
    expect(stuntAt(beatLine('aim-gun', false), slots, 3, 1280).get(2)).toBeUndefined();
    // Firing always did it.
    expect(stuntAt(beatLine('shoot-gun', false), slots, 3, 1280).get(2)).toMatchObject({ gesture: 'cower' });
  });

  it('makes the one next to a bottle flinch away as it smashes, and only then', () => {
    const smash = stuntAt(beatLine('throw-bottle', true), slots, 4.6, 1280).get(2)!;
    expect(smash).toMatchObject({ gesture: 'dodge', reacting: true });
    expect(smash.amount).toBeGreaterThan(0.9);
    expect(smash.dx).toBeGreaterThan(0);
    expect(stuntAt(beatLine('throw-bottle', true), slots, 2, 1280).get(2)).toBeUndefined();
    expect(stuntAt(beatLine('throw-bottle', false), slots, 4.6, 1280).get(2)).toBeUndefined();
  });
});

describe('actions played in steps from their line (2D)', () => {
  /** Where the built-in cartoon's hand is from its shoulder for an arm pose: + out from the body, + down. */
  const handOf = (a: ArmPose) => ({
    out: Math.sin(a.up) * 92 + Math.sin(a.up + a.bend) * 82,
    down: Math.cos(a.up) * 92 + Math.cos(a.up + a.bend) * 82,
  });
  const clock = (at: number, span: number, beat = true, start = 10): ActionClock => ({ at, span, start, beat });

  it('works out an arm that reaches the hand where it is asked to go', () => {
    for (const [x, y] of [[6, -26], [80, 150], [30, -150], [-112, -24]] as const) {
      const h = handOf(handAt(x, y, x < 0 ? 'down' : 'out'));
      expect(h.out).toBeCloseTo(x, 0);
      expect(h.down).toBeCloseTo(y, 0);
    }
  });

  it('drinks: the bottle comes up to the mouth with the head back, and a long line drinks again and again', () => {
    const rest = gestureArms('drink', 0, 1, clock(0, 3.4));
    const up = gestureArms('drink', 0, 1, clock(3.4 * 0.3, 3.4));
    expect(handOf(rest.lead).down).toBeGreaterThan(40);
    expect(handOf(up.lead).down).toBeLessThan(0);
    expect(up.head).toBeLessThan(-0.2);
    // A 19-second drink (spoof Scene 1) lifts the bottle several separate times.
    let lifts = 0;
    let wasUp = false;
    for (let at = 0; at < 19; at += 0.1) {
      const isUp = handOf(gestureArms('drink', at, 1, clock(at, 19, false)).lead).down < 0;
      if (isUp && !wasUp) lifts++;
      wasUp = isUp;
    }
    expect(lifts).toBeGreaterThanOrEqual(4);
  });

  it('drinks: the line\'s one glug (0.25 of it) finds the bottle at the mouth however many drinks it holds', () => {
    for (const span of [3.4, 8, 12, 16, 19, 23]) {
      const at = span * 0.25;
      expect(handOf(gestureArms('drink', at, 1, clock(at, span, false)).lead).down).toBeLessThan(0);
    }
    // Easing off after the line, the bottle rests on the knee instead of starting another drink.
    expect(handOf(gestureArms('drink', 12.2, 1, clock(12.2, 12, false)).lead).down).toBeGreaterThan(40);
  });

  it('takes the next bottle: down beside the chair on the clink, then up to the eyes', () => {
    const span = 1.1;
    expect(handOf(gestureArms('take-bottle', 0, 1, clock(span * 0.3, span)).lead).down).toBeGreaterThan(120);
    expect(handOf(gestureArms('take-bottle', 0, 1, clock(span, span)).lead).down).toBeLessThan(60);
  });

  it('throws the bottle: winds up behind the head, lets go, and it smashes on the glass sound', () => {
    const span = 2.3;
    const { release, smash } = throwTimes(span);
    expect(smash).toBeCloseTo(span * 0.82, 5);
    expect(release).toBeLessThan(smash);
    expect(handOf(gestureArms('throw-bottle', 0, 1, clock(release - 0.55, span)).lead).down).toBeLessThan(-100);
    expect(handOf(gestureArms('throw-bottle', 0, 1, clock(release, span)).lead).out).toBeGreaterThan(120);
  });

  it('checks the revolver: head bent over the spinning cylinder, then a snap and the gun held up', () => {
    const span = 1.8;
    const { open, snap } = checkGunTimes(span);
    expect(open).toBeLessThan(snap);
    const mid = (open + snap) / 2;
    const a = gestureArms('check-gun', 3, 1, clock(mid, span));
    const b = gestureArms('check-gun', 3.03, 1, clock(mid + 0.03, span));
    expect(a.head).toBeGreaterThan(0.15);
    expect(Math.abs(a.back.bend - b.back.bend)).toBeGreaterThan(0.01);
    const after = gestureArms('check-gun', 5, 1, clock(span, span));
    expect(handOf(after.lead).down).toBeLessThan(-40);
    expect(after.head).toBeLessThan(0);
  });

  it('fires with a kick on every shot, on the bangs of a whole line or the flashes of a beat', () => {
    expect(shotTimesOf(clock(0, 5, false, 1))).toEqual([1 + 5 * 0.18, 1 + 5 * 0.58]);
    const c = clock(0, 1.7, true, 10);
    const shots = shotTimesOf(c);
    expect(shots.length).toBeGreaterThan(1);
    const before = gestureArms('shoot-gun', 0, 1, { ...c, at: shots[0] - 0.02 - c.start });
    const after = gestureArms('shoot-gun', 0, 1, { ...c, at: shots[0] + 0.02 - c.start });
    expect(after.lead.up).toBeGreaterThan(before.lead.up + 0.2);
    expect(recoilAt(shots, shots[0] + 0.5)).toBeLessThan(recoilAt(shots, shots[0] + 0.01));
  });

  it('jolts the picture on a shot and a smash, and not otherwise', () => {
    const fire: Timeline = { duration: 6, breaks: [], lines: [{ start: 1, end: 5, line: { id: 'f', speaker: 1, to: 2, gesture: 'shoot-gun', emotion: 'angry', text: '', start: 1, end: 5 } }] };
    expect(actionJolt(fire, 1 + 4 * 0.18 + 0.01)).toBeGreaterThan(0.5);
    expect(actionJolt(fire, 1.2)).toBe(0);
    expect(actionJolt(timeline('throw-bottle'), 1 + 4 * 0.82 + 0.02)).toBeGreaterThan(0.5);
  });

  it('gives the acting the line clock, and keeps listeners alive with nods, the same frame always the same', () => {
    const acted = actAt(timeline('drink'), [1, 2], 3).get(1)!;
    expect(acted.clock).toMatchObject({ at: 2, span: 4, start: 1, beat: false });
    expect(actAt(timeline('drink'), [1, 2], 0.5).get(1)!.clock).toBeNull();
    expect(listeningLife(4.2, 3)).toEqual(listeningLife(4.2, 3));
    let most = 0;
    for (let t = 0; t < 8; t += 0.05) most = Math.max(most, listeningLife(t, 3).head);
    expect(most).toBeGreaterThan(0.06);
  });
});
