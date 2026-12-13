/**
 * Non-contact comedy choreography on the scene clock. Each action returns to its anchor,
 * so scrubbing, replaying and exporting use exactly the same motion.
 */
import { StageSlot } from './cartoon-layout';
import { Gesture, Timeline } from './cartoon-script';
import type { FxCue } from './comedy-fx';
import { drawVehicleArt } from './cartoon-vehicles';

export type Vehicle = 'bicycle' | 'motorcycle' | 'car' | 'jeep' | 'truck' | 'helicopter';

const VEHICLES: Partial<Record<Gesture, Vehicle>> = {
  'ride-bicycle': 'bicycle', 'ride-motorcycle': 'motorcycle', 'drive-car': 'car',
  'drive-jeep': 'jeep', 'drive-truck': 'truck', 'fly-helicopter': 'helicopter',
};

/** How fast a run's legs turn over, radians of stride a second (about two steps a second each leg). */
export const RUN_STRIDE = 13;

export const STUNT_LABELS: Partial<Record<Gesture, string>> = {
  'ride-bicycle': 'Ride a bicycle',
  'ride-motorcycle': 'Ride a motorcycle',
  'drive-car': 'Drive a car',
  'drive-jeep': 'Drive an open jeep (chase)',
  'drive-truck': 'Drive a big truck',
  'fly-helicopter': 'Fly a helicopter (lifts off and lands)',
  jump: 'Jump (squash & stretch)',
  'pretend-punch': 'Pretend punch (partner dodges)',
  'pretend-kick': 'Pretend kick (partner dodges)',
  dodge: 'Duck / dodge',
  tumble: 'Funny tumble & get up',
  run: 'Run (cartoon run cycle)',
  'aim-gun': 'Aim silver pistol',
  'shoot-gun': 'Shoot pistol (recoil + muzzle flash)',
  'beard-swipe': 'Beard swipe (Pushpa swag)',
  sit: 'Sit on chair',
  drink: 'Sit & drink from bottle',
  'throw-bottle': 'Throw & smash bottle',
  'blood-hand': 'Show blood hand (intense reveal)',
  cower: 'Tremble & cower in fear',
};

export function vehicleFor(gesture: Gesture): Vehicle | null {
  return VEHICLES[gesture] ?? null;
}

/** The stretch of a jump at `p` (0-1 through the line): squat, stretch on take-off, squash on landing. 1 is none. */
export function jumpSquash(p: number): number {
  if (p < 0.18) return 1 - 0.28 * Math.sin((Math.PI * p) / 0.18);
  if (p < 0.3) return 1 + 0.22 * Math.sin((Math.PI * (p - 0.18)) / 0.24);
  if (p >= 0.78 && p < 0.92) return 1 - 0.25 * Math.sin((Math.PI * (p - 0.78)) / 0.14);
  return 1;
}

/** How high a jump is at `p`, as a share of the character's height (airborne from 0.18 to 0.8). */
export function jumpHeight(p: number): number {
  return p > 0.18 && p < 0.8 ? 0.5 * Math.sin((Math.PI * (p - 0.18)) / 0.62) : 0;
}

export function stuntSounds(gesture: Gesture, start: number, end: number): FxCue[] {
  const cue = (fx: FxCue['fx'], pos: number, word: string | null = null): FxCue => ({ fx, at: start + (end - start) * pos, word });
  switch (gesture) {
    case 'ride-bicycle': return [cue('ding', 0, 'TRING!')];
    case 'ride-motorcycle': case 'drive-car': case 'drive-jeep': return [cue('engine', 0), cue('brake', 0.8)];
    case 'drive-truck': return [cue('honk', 0, 'PAAM PAAM!'), cue('engine', 0.1), cue('brake', 0.8)];
    case 'fly-helicopter': return [cue('engine', 0, 'CHOP CHOP CHOP!'), cue('whoosh', 0.45)];
    case 'jump': return [cue('boing', 0.16, 'HOP!'), cue('thud', 0.8)];
    case 'pretend-punch': case 'pretend-kick': return [cue('whoosh', 0.18), cue('scream', 0.32), cue('boing', 0.5, 'MISSED!')];
    case 'dodge': return [cue('whoosh', 0.4)];
    case 'tumble': return [cue('slide', 0.25), cue('scream', 0.35), cue('boing', 0.65)];
    case 'run': return [cue('whoosh', 0)];
    case 'aim-gun': return [cue('reload', 0.12, 'CLICK-CLACK!')];
    case 'shoot-gun': return [cue('reload', 0.04, 'CLICK!'), cue('gunshot', 0.18, 'BANG!'), cue('gunshot', 0.58, 'DHAAY!')];
    case 'beard-swipe': return [cue('whoosh', 0.22)];
    case 'drink': return [cue('gulp', 0.25, 'GLUG!')];
    case 'throw-bottle': return [cue('whoosh', 0.35, 'WHOOSH!'), cue('glass', 0.82, 'SMASH!')];
    case 'blood-hand': return [cue('heartbeat', 0.1, 'THUMP-THUMP!'), cue('sting', 0.55)];
    case 'cower': return [cue('fear', 0.15, 'GASP!')];
    default: return [];
  }
}

export interface StuntPose {
  readonly gesture: Gesture;
  readonly progress: number;
  readonly amount: number;
  readonly direction: number;
  readonly dx: number;
  readonly dy: number;
  readonly tilt: number;
  readonly vehicle: Vehicle | null;
  readonly reacting: boolean;
  /** Squash and stretch about the feet: above 1 is taller and thinner, below 1 squatter. */
  readonly squash: number;
}

/** Partner selection follows real placed positions, not cast order. An explicit partner wins. */
export function stuntPartner(speaker: number, to: number | null, slots: ReadonlyMap<number, StageSlot>): number | null {
  const origin = slots.get(speaker);
  if (!origin) return null;
  if (to !== null && to !== speaker && slots.has(to)) return to;
  let best: number | null = null;
  let distance = Infinity;
  for (const [id, slot] of slots) {
    if (id === speaker) continue;
    const d = Math.hypot(slot.x - origin.x, slot.floorY - origin.floorY);
    if (d < distance) { best = id; distance = d; }
  }
  return best;
}

export function stuntAt(timeline: Timeline, slots: ReadonlyMap<number, StageSlot>, t: number, W: number): Map<number, StuntPose> {
  const out = new Map<number, StuntPose>();
  const reactions = new Map<number, StuntPose>();
  const active = timeline.lines.filter((l) => t >= l.start && t < l.end && !!STUNT_LABELS[l.line.gesture] && slots.has(l.line.speaker));
  for (const line of active) {
    if (out.has(line.line.speaker)) continue;
    const { speaker, gesture } = line.line;
    const slot = slots.get(speaker)!;
    const p = (t - line.start) / Math.max(0.01, line.end - line.start);
    const heldPose = gesture === 'sit' || gesture === 'drink' || gesture === 'throw-bottle' || gesture === 'cower';
    const quickRamp = gesture === 'aim-gun' || gesture === 'shoot-gun' || gesture === 'beard-swipe' || gesture === 'blood-hand';
    const amount = heldPose ? 1 : quickRamp ? Math.min(1, p * 8, (1 - p) * 8) : Math.sin(Math.PI * p) ** 2;
    const partner = stuntPartner(speaker, line.line.to, slots);
    const other = partner !== null ? slots.get(partner)! : null;
    const direction = other ? Math.sign(other.x - slot.x) || 1 : slot.x > W / 2 ? -1 : 1;
    const vehicle = vehicleFor(gesture);
    const running = gesture === 'run';
    const travel = vehicle || running ? Math.min(W * (running ? 0.22 : 0.16), Math.max(0, direction > 0 ? W - slot.x - slot.w : slot.x - slot.w)) : 0;
    // A run goes out and comes back to its place, facing the way it is going, bobbing with each stride.
    const heading = running && Math.cos(Math.PI * p) < 0 ? -direction : direction;
    const jumping = gesture === 'jump';
    // A helicopter lifts off, flies across and lands back on its spot, nose down while it moves.
    const flying = vehicle === 'helicopter';
    const lift = flying ? Math.min(1, Math.sin(Math.PI * p) * 1.6) : 0;
    const pose: StuntPose = {
      gesture, progress: p, amount, direction: heading, vehicle, reacting: false,
      squash: jumping ? jumpSquash(p) : 1,
      dx: direction * travel * Math.sin(Math.PI * p),
      dy: gesture === 'dodge' ? slot.h * 0.16 * amount : gesture === 'tumble' ? slot.h * 0.12 * amount
        : running ? -Math.abs(Math.sin(t * RUN_STRIDE)) * slot.h * 0.03
          : jumping ? -jumpHeight(p) * slot.h
            : flying ? -lift * slot.h * 0.38 + Math.sin(t * 3) * slot.h * 0.01 * lift : 0,
      tilt: running ? heading * 0.14 * Math.min(1, amount * 3)
        : flying ? direction * 0.12 * Math.cos(Math.PI * p) * lift
          : direction * amount * (gesture === 'dodge' ? -0.5 : gesture === 'tumble' ? 1.25 : 0),
    };
    out.set(speaker, pose);
    if ((gesture === 'pretend-punch' || gesture === 'pretend-kick') && partner !== null && other) {
      reactions.set(partner, {
        ...pose, gesture: 'dodge', vehicle: null, reacting: true, squash: 1,
        dx: direction * Math.min(other.w * 0.2, Math.max(0, direction > 0 ? W - other.x - other.w / 2 : other.x - other.w / 2)) * amount,
        dy: other.h * 0.12 * amount, tilt: direction * 0.4 * amount,
      });
    } else if ((gesture === 'shoot-gun' || gesture === 'blood-hand') && partner !== null && other) {
      reactions.set(partner, {
        gesture: 'cower', progress: p, amount: 1, direction: -direction, vehicle: null, reacting: true, squash: 1,
        dx: 0, dy: 0, tilt: 0,
      });
    }
  }
  for (const [id, reaction] of reactions) if (!out.has(id)) out.set(id, reaction);
  return out;
}

/** A drawn vehicle in slot coordinates (cartoon-vehicles.ts); wheels and rotors turn with the scene clock. */
export function drawVehicle(ctx: CanvasRenderingContext2D, kind: Vehicle, slot: StageSlot, t: number, direction: number, front: boolean): void {
  drawVehicleArt(ctx, kind, slot, t, direction, front);
}
