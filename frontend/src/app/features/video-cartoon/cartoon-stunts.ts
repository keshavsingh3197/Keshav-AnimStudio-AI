/**
 * Non-contact comedy choreography on the scene clock. Each action returns to its anchor,
 * so scrubbing, replaying and exporting use exactly the same motion.
 */
import { StageSlot } from './cartoon-layout';
import { Gesture, Timeline } from './cartoon-script';
import type { FxCue } from './comedy-fx';

export type Vehicle = 'bicycle' | 'motorcycle' | 'car';

export const STUNT_LABELS: Partial<Record<Gesture, string>> = {
  'ride-bicycle': 'Ride a bicycle',
  'ride-motorcycle': 'Ride a motorcycle',
  'drive-car': 'Drive a car',
  'pretend-punch': 'Pretend punch (partner dodges)',
  'pretend-kick': 'Pretend kick (partner dodges)',
  dodge: 'Duck / dodge',
  tumble: 'Funny tumble & get up',
};

export function vehicleFor(gesture: Gesture): Vehicle | null {
  return gesture === 'ride-bicycle' ? 'bicycle' : gesture === 'ride-motorcycle' ? 'motorcycle' : gesture === 'drive-car' ? 'car' : null;
}

export function stuntSounds(gesture: Gesture, start: number, end: number): FxCue[] {
  const cue = (fx: FxCue['fx'], pos: number, word: string | null = null): FxCue => ({ fx, at: start + (end - start) * pos, word });
  switch (gesture) {
    case 'ride-bicycle': return [cue('ding', 0, 'TRING!')];
    case 'ride-motorcycle': case 'drive-car': return [cue('engine', 0), cue('brake', 0.8)];
    case 'pretend-punch': case 'pretend-kick': return [cue('whoosh', 0.18), cue('scream', 0.32), cue('boing', 0.5, 'MISSED!')];
    case 'dodge': return [cue('whoosh', 0.4)];
    case 'tumble': return [cue('slide', 0.25), cue('scream', 0.35), cue('boing', 0.65)];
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
    const amount = Math.sin(Math.PI * p) ** 2;
    const partner = stuntPartner(speaker, line.line.to, slots);
    const other = partner !== null ? slots.get(partner)! : null;
    const direction = other ? Math.sign(other.x - slot.x) || 1 : slot.x > W / 2 ? -1 : 1;
    const vehicle = vehicleFor(gesture);
    const travel = vehicle ? Math.min(W * 0.16, Math.max(0, direction > 0 ? W - slot.x - slot.w : slot.x - slot.w)) : 0;
    const pose: StuntPose = {
      gesture, progress: p, amount, direction, vehicle, reacting: false,
      dx: direction * travel * Math.sin(Math.PI * p),
      dy: gesture === 'dodge' ? slot.h * 0.16 * amount : gesture === 'tumble' ? slot.h * 0.12 * amount : 0,
      tilt: direction * amount * (gesture === 'dodge' ? -0.5 : gesture === 'tumble' ? 1.25 : 0),
    };
    out.set(speaker, pose);
    if ((gesture === 'pretend-punch' || gesture === 'pretend-kick') && partner !== null && other) {
      reactions.set(partner, {
        ...pose, gesture: 'dodge', vehicle: null, reacting: true,
        dx: direction * Math.min(other.w * 0.2, Math.max(0, direction > 0 ? W - other.x - other.w / 2 : other.x - other.w / 2)) * amount,
        dy: other.h * 0.12 * amount, tilt: direction * 0.4 * amount,
      });
    }
  }
  for (const [id, reaction] of reactions) if (!out.has(id)) out.set(id, reaction);
  return out;
}

/** A drawn vehicle in slot coordinates; wheels rotate from the scene clock. */
export function drawVehicle(ctx: CanvasRenderingContext2D, kind: Vehicle, slot: StageSlot, t: number, direction: number, front: boolean): void {
  ctx.save();
  ctx.translate(slot.x, slot.floorY);
  const k = slot.h / 720;
  ctx.scale(k * direction, k);
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1f2937';
  const box = (colour: string, x: number, y: number, w: number, h: number, r: number) => {
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
  };
  const line = (...points: number[]) => {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  };
  if (kind === 'car') {
    if (!front) {
      box('#38bdf8', -210, -620, 420, 530, 65);
      box('#dbeafe', -175, -580, 350, 400, 35);
    } else {
      box('#ef4444', -280, -260, 560, 220, 35);
      box('#fef08a', 225, -215, 45, 28, 8);
      ctx.strokeStyle = '#374151'; line(40, -255, 40, -60);
      ctx.beginPath(); ctx.arc(100, -310, 48, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (front) {
    ctx.strokeStyle = kind === 'bicycle' ? '#2563eb' : '#dc2626';
    line(-140, -90, -30, -240, 80, -90, -140, -90, -30, -240, 110, -240, 160, -90);
    ctx.strokeStyle = '#1f2937';
    line(-30, -240, -30, -270, -85, -270, 10, -270);
    line(110, -240, 95, -305, 145, -305);
    if (kind === 'motorcycle') box('#f97316', -90, -230, 175, 95, 25);
    else {
      ctx.save(); ctx.translate(0, -95); ctx.rotate(t * 7);
      line(-35, 0, 35, 0); ctx.restore();
    }
  }
  if (front) {
    for (const x of kind === 'car' ? [-175, 175] : [-140, 160]) {
      ctx.save(); ctx.translate(x, -65); ctx.rotate(t * (kind === 'bicycle' ? 5 : 10));
      ctx.strokeStyle = '#1f2937'; ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 5; line(-50, 0, 50, 0); line(0, -50, 0, 50);
      ctx.restore();
    }
    // Speed dashes are cosmetic; no road collisions are simulated.
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) line(-290 - ((t * 110 + i * 30) % 70), -120 - i * 35, -250, -120 - i * 35);
  }
  ctx.restore();
}
