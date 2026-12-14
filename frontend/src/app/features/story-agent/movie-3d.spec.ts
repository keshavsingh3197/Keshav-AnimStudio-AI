import { describe, expect, it } from 'vitest';
import { StageCharacter } from '../video-cartoon/cartoon-draw';
import { StageSlot } from '../video-cartoon/cartoon-layout';
import { Gesture, TimedLine, Timeline } from '../video-cartoon/cartoon-script';
import { StuntPose } from '../video-cartoon/cartoon-stunts';
import { ToonSpec } from '../video-cartoon/cartoon-toon';
import { feelingAt, gestureAmount, movie3dFrame } from './movie-3d';

const spec = (top: string, extras: ToonSpec['extras'] = []): ToonSpec => ({ role: 'scholar', skin: '#e0ac69', hair: '#111', top, bottom: '#333', seed: 3, extras });
const who = (id: number, toon: ToonSpec): StageCharacter => ({ id, size: 1, art: { closed: null, open: null, toon } });
const slot = (x: number): StageSlot => ({ x, floorY: 600, h: 400, w: 200, headCentre: 0.2 });
const line = (speaker: number, start: number, end: number, emotion = 'angry', gesture: Gesture = 'point', to: number | null = null): TimedLine => ({
  line: { id: `l${start}`, speaker, to, text: 'x', emotion, gesture, start, end }, start, end,
});
const timeline = (...lines: TimedLine[]): Timeline => ({ duration: 20, lines, breaks: [] });

function frame(lines: TimedLine[], local: number, stunts = new Map<number, StuntPose>()) {
  return movie3dFrame({
    shot: 's1', timeline: timeline(...lines), local,
    stage: [who(1, spec('#f8fafc', ['beard', 'curly'])), who(2, spec('#1f2937', ['bald', 'moustache']))],
    slots: new Map([[1, slot(320)], [2, slot(960)]]), stunts, W: 1280,
    place: 'campfire', night: true, mouth: 0.7, camera: { mode: 'auto', progress: 0.2, zoom: 1 }, keyOf: (id) => `c${id}`,
  });
}

describe('movie 3D frame', () => {
  it('carries each character\'s look, spot and the place', () => {
    const f = frame([line(1, 0, 4)], 1);
    expect(f.place).toBe('campfire');
    expect(f.night).toBe(true);
    expect(f.actors.map((a) => [a.key, a.x, a.top])).toEqual([['c1', 0.25, '#f8fafc'], ['c2', 0.75, '#1f2937']]);
    expect(f.actors[0].extras).toEqual(['beard', 'curly']);
  });

  it('a walk steps with the run cycle while it moves, stands up off its chair, and just stands once it has stopped', () => {
    const pose = (amount: number, dx: number): StuntPose => ({
      gesture: 'walk', progress: amount ? 0.1 : 0.5, amount, direction: 1, dx, dy: 0, tilt: 0, vehicle: null, reacting: false, squash: 1,
    });
    const walking = frame([line(1, 0, 10, 'surprised', 'walk')], 1, new Map([[1, pose(1, 128)]])).actors[0];
    expect([walking.gesture, walking.travel, walking.onChair]).toEqual(['run', 0.1, false]);
    const stopped = frame([line(1, 0, 10, 'surprised', 'walk')], 5, new Map([[1, pose(0, 256)]])).actors[0];
    expect([stopped.gesture, stopped.travel, stopped.onChair]).toEqual(['none', 0.2, false]);
    // An imported model is passed to the stage for the character who has one, and to nobody else.
    const withModel = movie3dFrame({
      shot: 's1', timeline: timeline(line(1, 0, 4)), local: 1,
      stage: [who(1, spec('#fff')), who(2, spec('#000'))], slots: new Map([[1, slot(320)], [2, slot(960)]]), stunts: new Map(), W: 1280,
      place: 'campfire', night: true, mouth: 0.7, camera: { mode: 'auto', progress: 0.2, zoom: 1 }, keyOf: (id) => `c${id}`,
      modelOf: (id) => (id === 2 ? 'blob:model-2' : null),
    });
    expect(withModel.actors.map((a) => a.modelUrl)).toEqual([undefined, 'blob:model-2']);
    // Sent flying, the 3D stage shows it as a jump lifted well over the character's own height.
    const flung = frame([line(1, 0, 10, 'scared', 'fly-away')], 5, new Map([[1, { ...pose(1, -40), gesture: 'fly-away', dy: -520 }]])).actors[0];
    expect([flung.gesture, flung.lift, flung.onChair]).toEqual(['jump', 1.3, false]);
  });

  it('the speaker talks, gestures and looks at the other; the listener looks back', () => {
    const f = frame([line(1, 0, 4)], 2);
    const [a, b] = f.actors;
    expect(a.speaking).toBe(true);
    expect(a.mouth).toBe(0.7);
    expect(a.gesture).toBe('point');
    expect(a.amount).toBe(1);
    expect(a.lookAt).toBe(0.75);
    expect(b.speaking).toBe(false);
    expect(b.mouth).toBe(0);
    expect(b.lookAt).toBe(0.25);
    expect(f.camera.focus).toBe(0.25);
  });

  it('a stunt puts the character in the vehicle and moves them', () => {
    const stunt: StuntPose = { gesture: 'drive-car', progress: 0.5, amount: 1, direction: 1, dx: 128, dy: -40, tilt: 0, vehicle: 'car', reacting: false, squash: 1 };
    const f = frame([line(2, 0, 4, 'proud', 'drive-car')], 2, new Map([[2, stunt]]));
    const b = f.actors[1];
    expect(b.vehicle).toBe('car');
    expect(b.travel).toBeCloseTo(0.1);
    expect(b.lift).toBeCloseTo(0.1);
    expect(b.gesture).toBe('drive-car');
  });

  it('gestures ease in and out and feelings linger a few seconds', () => {
    const l = line(1, 2, 6);
    expect(gestureAmount(l, 2.1)).toBeCloseTo(0.1 / 0.35);
    expect(gestureAmount(l, 4)).toBe(1);
    expect(gestureAmount(l, 5.9)).toBeCloseTo(0.1 / 0.35);
    const tl = timeline(l);
    expect(feelingAt(tl, 1, 4)).toBe('angry');
    expect(feelingAt(tl, 1, 7)).toBe('angry');
    expect(feelingAt(tl, 1, 10)).toBe('neutral');
    expect(feelingAt(tl, 2, 4)).toBe('neutral');
  });

  it('the body acts the staged beats while speech, looks and focus stay on the lines', () => {
    const said = line(1, 0, 8, 'angry', 'explain', 2);
    const beat = (start: number, end: number, gesture: Gesture): TimedLine => ({
      line: { ...said.line, id: `l0#${start}`, gesture, start, end, beat: true }, start, end,
    });
    const staged = timeline(beat(0, 2.7, 'angry'), beat(2.7, 5.4, 'point'), beat(5.4, 8, 'hands-on-hips'));
    const at = (local: number) => movie3dFrame({
      shot: 's1', timeline: timeline(said), staged, local,
      stage: [who(1, spec('#fff')), who(2, spec('#000'))], slots: new Map([[1, slot(320)], [2, slot(960)]]), stunts: new Map(), W: 1280,
      place: 'street', night: false, mouth: 0.7, camera: { mode: 'auto', progress: 0.2, zoom: 1 }, keyOf: (id) => `c${id}`,
    });
    expect([1, 4, 7].map((t) => at(t).actors[0].gesture)).toEqual(['angry', 'point', 'hands-on-hips']);
    const mid = at(4);
    expect([mid.actors[0].speaking, mid.actors[0].mouth, mid.actors[0].lookAt, mid.camera.focus]).toEqual([true, 0.7, 0.75, 0.25]);
    // Progress runs through each beat, and a beat eases in quickly so beats run into each other.
    expect(mid.actors[0].progress).toBeCloseTo((4 - 2.7) / 2.7);
    expect(gestureAmount(staged.lines[1], 2.8)).toBeCloseTo(0.1 / 0.22);
    // The listener is untouched by the speaker's beats.
    expect(mid.actors[1].gesture).toBe('none');
  });

  it('checking the revolver and taking a bottle go to the 3D rig as they are, and keep a campfire seat', () => {
    const shot = line(1, 0, 4, 'angry', 'shoot-gun');
    const check: StuntPose = { gesture: 'check-gun', progress: 0.3, amount: 1, direction: 1, dx: 0, dy: 0, tilt: 0, vehicle: null, reacting: false, squash: 1 };
    const a = frame([shot], 1, new Map([[1, check]])).actors[0];
    expect([a.gesture, a.progress, a.onChair]).toEqual(['check-gun', 0.3, true]);
    const take = frame([line(1, 0, 4, 'happy', 'drink')], 1, new Map([[1, { ...check, gesture: 'take-bottle', progress: 0.5 }]])).actors[0];
    expect([take.gesture, take.progress, take.onChair]).toEqual(['take-bottle', 0.5, true]);
  });

  it('nobody is focused when nobody talks', () => {
    const f = frame([line(1, 5, 8)], 1);
    expect(f.camera.focus).toBeNull();
    expect(f.actors.every((a) => !a.speaking && a.lookAt === null)).toBe(true);
  });
});
