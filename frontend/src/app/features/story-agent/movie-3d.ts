/**
 * The 3D mode's frame: what the WebGL stage (movie-3d-stage.js) needs to draw one moment of the
 * movie, worked out from the same scene, stage and stunts the 2D drawing uses. Pure, so it is tested
 * without a GPU.
 */
import type { Actor3D, Camera3D, Frame3D, PlaceKind3D } from './movie-3d-stage';
import { StageCharacter } from '../video-cartoon/cartoon-draw';
import { StageSlot } from '../video-cartoon/cartoon-layout';
import { TimedLine, Timeline } from '../video-cartoon/cartoon-script';
import { StuntPose, vehicleFor } from '../video-cartoon/cartoon-stunts';
import { PlaceKind, ToonSpec } from '../video-cartoon/cartoon-toon';

/** Every drawn place has a 3D set. */
export function place3d(kind: PlaceKind | null): PlaceKind3D | null {
  return kind;
}

export interface Frame3DInput {
  /** Stays the same for the whole scene (its number), so the camera cuts between scenes. */
  readonly shot: string;
  readonly timeline: Timeline;
  readonly local: number;
  readonly stage: readonly StageCharacter[];
  /** Each character's spot on the 2D canvas (the same spots, so placing by hand carries over). */
  readonly slots: ReadonlyMap<number, StageSlot>;
  readonly stunts: ReadonlyMap<number, StuntPose>;
  readonly W: number;
  readonly place: PlaceKind | null;
  readonly night: boolean;
  /** How open the speaker's mouth is now, 0-1. */
  readonly mouth: number;
  readonly camera: Omit<Camera3D, 'focus'>;
  /** A stable key per character (its cast id). */
  readonly keyOf: (id: number) => string;
}

const PLAIN: ToonSpec = { role: 'scholar', skin: '#e0ac69', hair: '#1f2937', top: '#2563eb', bottom: '#334155', seed: 1, extras: [] };

/** Eases a gesture in over its first third of a second and out over its last. */
export function gestureAmount(line: TimedLine, t: number): number {
  const ramp = 0.35;
  return Math.max(0, Math.min(1, (t - line.start) / ramp, (line.end - t) / ramp));
}

/** How a character feels at `t`: the line they are saying, else their last line for a few seconds after, else calm. */
export function feelingAt(timeline: Timeline, id: number, t: number): string {
  const now = timeline.lines.find((l) => l.line.speaker === id && t >= l.start && t < l.end);
  if (now) return now.line.emotion;
  const before = timeline.lines.filter((l) => l.line.speaker === id && l.end <= t).at(-1);
  return before && t - before.end < 3 ? before.line.emotion : 'neutral';
}

export function movie3dFrame(input: Frame3DInput): Frame3D {
  const { timeline, local, slots, W } = input;
  const said = timeline.lines.find((l) => local >= l.start && local < l.end && l.line.speaker > 0) ?? null;
  const xOf = (id: number) => { const s = slots.get(id); return s ? s.x / W : null; };
  const speaker = said?.line.speaker ?? null;
  const actors: Actor3D[] = [];
  for (const c of input.stage) {
    const slot = slots.get(c.id);
    if (!slot) continue;
    const spec = c.art.toon ?? { ...PLAIN, seed: c.art.seed ?? c.id };
    const speaking = speaker === c.id;
    const stunt = input.stunts.get(c.id) ?? null;
    // The speaker looks at whom they talk to (else the nearest other); everyone else at the speaker.
    let lookAt: number | null = null;
    if (speaking && said) {
      const to = said.line.to ?? nearestOther(c.id, slots);
      lookAt = to !== null ? xOf(to) : null;
    } else if (speaker !== null) lookAt = xOf(speaker);
    // Keep a character inside their ground vehicle across the entire scene (e.g. highway chase) so they never pop out onto the asphalt while another character speaks!
    const sceneVehicle = timeline.lines
      .filter((l) => l.line.speaker === c.id)
      .map((l) => vehicleFor(l.line.gesture))
      .find((v) => v !== null && v !== 'helicopter') ?? null;
    const activeVehicle = stunt?.vehicle ?? sceneVehicle;
    // Keep a character seated on their chair across the scene if any of their lines use sit/drink/throw-bottle,
    // or by default in campfire/party scenes (unless doing a standing/moving stunt or driving a vehicle).
    const isChairGesture = (g: string | null | undefined) => g === 'sit' || g === 'drink' || g === 'throw-bottle';
    const standingStunt = !!activeVehicle || stunt?.gesture === 'run' || stunt?.gesture === 'jump' || stunt?.gesture === 'tumble' || stunt?.gesture === 'pretend-punch' || stunt?.gesture === 'pretend-kick';
    const seatedInScene = !standingStunt && (
      input.place === 'campfire' ||
      input.place === 'party' ||
      timeline.lines.some((l) => l.line.speaker === c.id && isChairGesture(l.line.gesture))
    );
    const activeGesture = stunt?.gesture ?? (speaking && said ? said.line.gesture : seatedInScene ? 'sit' : 'none');
    const activeAmount = stunt?.amount ?? (speaking && said ? gestureAmount(said, local) : activeVehicle ? 0.75 : seatedInScene ? 1 : 0);
    actors.push({
      key: input.keyOf(c.id), role: spec.role, skin: spec.skin, hair: spec.hair, top: spec.top, bottom: spec.bottom,
      extras: spec.extras, seed: spec.seed, inner: spec.inner, x: slot.x / W, size: c.size,
      speaking, mouth: speaking ? input.mouth : 0,
      emotion: feelingAt(timeline, c.id, local),
      gesture: activeGesture,
      progress: stunt?.progress ?? (speaking && said ? (local - said.start) / Math.max(0.01, said.end - said.start) : 0),
      amount: activeAmount,
      vehicle: activeVehicle,
      travel: stunt ? stunt.dx / W : 0,
      lift: stunt ? -stunt.dy / Math.max(1, slot.h) : 0,
      direction: stunt?.direction ?? 1,
      tilt: stunt?.tilt ?? 0,
      lookAt,
      onChair: seatedInScene,
    });
  }
  return {
    place: place3d(input.place), night: input.night, t: local, shot: input.shot, actors,
    camera: { ...input.camera, focus: speaker !== null ? xOf(speaker) : null },
  };
}

function nearestOther(id: number, slots: ReadonlyMap<number, StageSlot>): number | null {
  const me = slots.get(id);
  if (!me) return null;
  let best: number | null = null;
  let dist = Infinity;
  for (const [other, s] of slots) {
    if (other === id) continue;
    const d = Math.abs(s.x - me.x);
    if (d < dist) { dist = d; best = other; }
  }
  return best;
}
