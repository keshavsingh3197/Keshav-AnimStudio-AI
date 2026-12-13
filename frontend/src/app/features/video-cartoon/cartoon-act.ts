/**
 * How each character acts at a moment, from the script alone (cartoon-script.ts): the speaker
 * talks, gestures for their line and looks at whom they talk to; everyone else turns to the
 * speaker. Turns ease in, gestures rise and settle, and between lines people breathe and sway.
 *
 * Nothing here comes from the footage. Pure. Tested in cartoon-act.spec.ts.
 */
import { JointName, Joints, V2 } from '../motion-copy/sprite-rig';
import { idleJoints } from './cartoon-body';
import { Gesture, TimedLine, Timeline } from './cartoon-script';

/** How long a turn of the head takes, seconds, and in how many looks back it is eased. */
const TURN_EASE_SEC = 0.36;
const TURN_EASE_STEPS = 5;
/** How far a character turns toward someone (1 is the full cut-out 3/4 turn). */
const TURN = 0.9;
/** A gesture rises over this long at a line's start and settles over it at the end, seconds. */
const GESTURE_EASE_SEC = 0.35;
/** After a line, its speaker is still looked at for this long, seconds. */
const LOOK_HOLD_SEC = 2.5;

export interface Acting {
  /** Their line is being said now (the mouth moves with the sound inside it). */
  readonly speaking: boolean;
  readonly line: TimedLine | null;
  /** -1 (toward the canvas's left) to 1 (right), eased. */
  readonly turn: number;
  readonly gesture: Gesture;
  /** How far into the gesture, 0-1, eased. */
  readonly strength: number;
  /** A bounce up, as a share of the character's height (laughing, surprise). */
  readonly bounce: number;
}

/** The line someone is saying at `t`. */
export function lineAt(timeline: Timeline, speaker: number, t: number): TimedLine | null {
  return timeline.lines.find((l) => l.line.speaker === speaker && t >= l.start && t < l.end) ?? null;
}

/** The line being said at `t`, or the last one within `hold` seconds. */
function recentLine(timeline: Timeline, t: number, hold: number): TimedLine | null {
  let best: TimedLine | null = null;
  for (const l of timeline.lines) {
    if (l.start > t) break;
    if (t < l.end + hold) best = l;
  }
  return best;
}

/**
 * Whom `id` looks at at `t`: while speaking, the one they talk to (or the nearest other person);
 * otherwise whoever is speaking or just spoke; otherwise whoever last spoke at all, so people on
 * stage keep facing each other rather than the camera. Null when there is nobody else.
 */
export function lookTarget(timeline: Timeline, stage: readonly number[], id: number, t: number): number | null {
  const others = stage.filter((p) => p !== id);
  if (!others.length) return null;
  const nearest = () => {
    const i = stage.indexOf(id);
    return others.reduce((a, b) => (Math.abs(stage.indexOf(b) - i) < Math.abs(stage.indexOf(a) - i) ? b : a));
  };
  const own = lineAt(timeline, id, t);
  if (own) return own.line.to !== null && others.includes(own.line.to) ? own.line.to : nearest();
  const recent = recentLine(timeline, t, LOOK_HOLD_SEC);
  if (recent && recent.line.speaker !== id && others.includes(recent.line.speaker)) return recent.line.speaker;
  if (recent && recent.line.speaker === id) return recent.line.to !== null && others.includes(recent.line.to) ? recent.line.to : nearest();
  for (let i = timeline.lines.length - 1; i >= 0; i--) {
    const l = timeline.lines[i];
    if (l.start <= t && l.line.speaker !== id && others.includes(l.line.speaker)) return l.line.speaker;
  }
  // Before anyone has spoken: toward the next speaker.
  const next = timeline.lines.find((l) => l.start > t && l.line.speaker !== id && others.includes(l.line.speaker));
  return next ? next.line.speaker : nearest();
}

/** Which way `id` faces toward its target: -1, 0 or 1 (by stage order, left to right). */
function facingAt(timeline: Timeline, stage: readonly number[], id: number, t: number): number {
  const target = lookTarget(timeline, stage, id, t);
  if (target === null) return 0;
  return Math.sign(stage.indexOf(target) - stage.indexOf(id));
}

/** How everyone on `stage` (person ids, left to right) acts at `t`. */
export function actAt(timeline: Timeline, stage: readonly number[], t: number): Map<number, Acting> {
  const out = new Map<number, Acting>();
  for (const id of stage) {
    let turn = 0;
    for (let k = 0; k < TURN_EASE_STEPS; k++) turn += facingAt(timeline, stage, id, t - (k * TURN_EASE_SEC) / TURN_EASE_STEPS);
    turn = (turn / TURN_EASE_STEPS) * TURN;

    const line = lineAt(timeline, id, t);
    // The gesture of the line being said, or of the one just finished while it settles.
    const shown = line ?? timeline.lines.find((l) => l.line.speaker === id && t >= l.end && t < l.end + GESTURE_EASE_SEC) ?? null;
    let strength = 0;
    let gesture: Gesture = 'none';
    if (shown) {
      gesture = shown.line.gesture;
      const rise = Math.min(1, (t - shown.start) / GESTURE_EASE_SEC);
      const fall = Math.min(1, (shown.end + GESTURE_EASE_SEC - t) / GESTURE_EASE_SEC);
      strength = smooth(Math.max(0, Math.min(rise, fall)));
    }
    let bounce = 0;
    if (shown && (gesture === 'laugh' || shown.line.emotion === 'laughing')) bounce = Math.abs(Math.sin(t * 13)) * 0.012 * strength;
    else if (shown && shown.line.emotion === 'surprised') bounce = Math.max(0, Math.sin(Math.min(Math.PI, (t - shown.start) * 6))) * 0.02;
    out.set(id, { speaking: !!line, line, turn, gesture, strength, bounce });
  }
  return out;
}

const smooth = (k: number) => k * k * (3 - 2 * k);

/**
 * A pose for the arms, as turns (radians) from the arm hanging at rest: `up` lifts the upper arm out
 * from the body, `bend` folds the forearm from the upper arm (negative folds it in, toward the chest).
 */
export interface ArmPose {
  readonly up: number;
  readonly bend: number;
}

/**
 * Each gesture's arms: `lead` is the arm on the side of whom they talk to, `back` the other.
 * `t` makes them move while held (a wave, a shake), so a held gesture never freezes.
 */
export function gestureArms(g: Gesture, t: number, seed: number): { lead: ArmPose; back: ArmPose; head: number } {
  const s = (amp: number, speed: number, off = 0) => amp * Math.sin(t * speed + seed * 1.7 + off);
  switch (g) {
    case 'explain':
      return { lead: { up: 0.4 + s(0.08, 3.1), bend: -1.45 + s(0.3, 3.6) }, back: { up: 0.35 + s(0.06, 2.7, 1), bend: -1.35 + s(0.3, 3.6, 2.2) }, head: s(0.04, 2.2) };
    case 'point':
      return { lead: { up: 1.2 + s(0.05, 5), bend: 0.05 + s(0.06, 5, 1) }, back: { up: 0.08, bend: -0.2 }, head: s(0.03, 3) };
    case 'shrug':
      return { lead: { up: 0.55, bend: 1.25 + s(0.08, 2.5) }, back: { up: 0.55, bend: 1.25 + s(0.08, 2.5, 1) }, head: 0.08 };
    case 'hands-on-hips':
      return { lead: { up: 0.75, bend: -1.85 }, back: { up: 0.75, bend: -1.85 }, head: s(0.04, 1.8) };
    case 'wave':
      return { lead: { up: 1.35, bend: 0.9 + s(0.45, 9) }, back: { up: 0.06, bend: -0.1 }, head: s(0.04, 3) };
    case 'think':
      return { lead: { up: 0.25, bend: -2.45 + s(0.05, 1.5) }, back: { up: 0.35, bend: -1.4 }, head: 0.07 + s(0.02, 1.2) };
    case 'laugh':
      return { lead: { up: 0.2, bend: -1.3 + s(0.12, 13) }, back: { up: 0.2, bend: -1.3 + s(0.12, 13, 1) }, head: s(0.05, 13) };
    case 'angry':
      return { lead: { up: 0.95, bend: -1.9 + s(0.35, 14) }, back: { up: 0.75, bend: -1.85 }, head: s(0.05, 12) };
    case 'facepalm':
      return { lead: { up: 0.45, bend: -2.7 }, back: { up: 0.12, bend: -0.25 }, head: -0.1 };
    case 'clap':
      return { lead: { up: 0.3, bend: -1.55 + s(0.32, 12) }, back: { up: 0.3, bend: -1.55 + s(0.32, 12) }, head: 0 };
    case 'nod':
      return { lead: { up: 0.25 + s(0.06, 3), bend: -0.9 + s(0.2, 3.4) }, back: { up: 0.12, bend: -0.4 }, head: s(0.07, 7) };
    case 'shake-head':
      return { lead: { up: 0.3, bend: -1.0 + s(0.15, 3) }, back: { up: 0.2, bend: -0.7 }, head: s(0.11, 8) };
    case 'sit':
      return { lead: { up: 0.3, bend: -0.75 + s(0.05, 2) }, back: { up: 0.25, bend: -0.65 }, head: s(0.03, 2) };
    case 'drink':
      return { lead: { up: 0.72 + s(0.18, 3.2), bend: -2.25 + s(0.2, 3.2) }, back: { up: 0.2, bend: -0.5 }, head: -0.22 - Math.abs(s(0.14, 3.2)) };
    case 'throw-bottle':
      return { lead: { up: 1.85 + s(0.6, 5.5), bend: -0.35 + s(0.45, 5.5) }, back: { up: 0.35, bend: -0.8 }, head: 0.08 };
    case 'aim-gun':
      return { lead: { up: 1.52, bend: 0.02 }, back: { up: 0.28, bend: -0.65 }, head: 0.04 };
    case 'shoot-gun':
      return { lead: { up: 1.52 + Math.abs(s(0.32, 16)), bend: -0.05 - Math.abs(s(0.18, 16)) }, back: { up: 0.32, bend: -0.75 }, head: -0.06 + s(0.05, 18) };
    case 'beard-swipe':
      return { lead: { up: 0.52 + s(0.24, 5), bend: -2.38 + s(0.22, 5) }, back: { up: 0.65, bend: -1.7 }, head: -0.08 + s(0.1, 4) };
    case 'blood-hand':
      return { lead: { up: 1.38 + s(0.08, 3.5), bend: -0.75 + s(0.1, 3.5) }, back: { up: 0.25, bend: -0.6 }, head: -0.08 };
    case 'cower':
      return { lead: { up: 0.65 + s(0.08, 22), bend: -2.4 + s(0.12, 24) }, back: { up: 0.65 - s(0.08, 22), bend: -2.4 - s(0.12, 24) }, head: -0.14 + s(0.08, 26) };
    case 'none':
    default:
      // Talking without a named gesture: loose explaining hands, the lead hand busier.
      return { lead: { up: 0.3 + s(0.08, 3.3), bend: -1.05 + s(0.28, 4.1) }, back: { up: 0.15 + s(0.05, 2.9, 1), bend: -0.55 + s(0.18, 3.5, 2) }, head: s(0.04, 4.4) };
  }
}

const turnAbout = (pivot: V2, p: V2, a: number): V2 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: pivot.x + c * (p.x - pivot.x) - s * (p.y - pivot.y), y: pivot.y + s * (p.x - pivot.x) + c * (p.y - pivot.y) };
};

/**
 * The character's joints (in its picture's pixels) for how it acts: the idle breathing and sway
 * everywhere, and the arms and head taking the gesture as far as `acting.strength`. `toward` is the
 * side (in the picture) of whom it talks to: -1 its left, 1 its right, 0 nobody.
 */
export function actingJoints(rest: Record<JointName, V2>, acting: Pick<Acting, 'gesture' | 'strength' | 'speaking'>, toward: number, t: number, seed: number): Joints {
  const idle = idleJoints(rest, t, false, seed);
  const k = acting.strength;
  if (k <= 0.001) return idle;
  const g = gestureArms(acting.gesture, t, seed);
  const out: Joints = { ...idle };
  const mid = (a: V2, b: V2) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const body = mid(rest.lH, rest.rH).x;
  for (const [sh, el, wr] of [['lS', 'lE', 'lW'], ['rS', 'rE', 'rW']] as const) {
    const side = Math.sign(rest[sh].x - body) || (sh === 'lS' ? 1 : -1);
    // The arm nearer whom they talk to leads; with nobody, the picture's left arm (the character's right).
    const lead = toward !== 0 ? side === toward : side < 0;
    const pose = lead ? g.lead : g.back;
    // Out from the body is clockwise for an arm on the picture's left, the other way on its right.
    const out_ = side < 0 ? 1 : -1;
    const shoulder = idle[sh] ?? rest[sh];
    const restElbow = { x: shoulder.x + rest[el].x - rest[sh].x, y: shoulder.y + rest[el].y - rest[sh].y };
    const elbow = turnAbout(shoulder, restElbow, out_ * pose.up * k);
    const restWrist = { x: elbow.x + rest[wr].x - rest[el].x, y: elbow.y + rest[wr].y - rest[el].y };
    out[el] = elbow;
    out[wr] = turnAbout(elbow, restWrist, out_ * (pose.up + pose.bend) * k);
  }
  const neck = mid(idle.lS ?? rest.lS, idle.rS ?? rest.rS);
  if (idle.head) out.head = turnAbout(neck, idle.head, g.head * k);
  return out;
}
