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
  /**
   * Where the line whose gesture is shown has got to, so an action plays its steps in order (reach, grab, lift) and lands
   * on its sounds, instead of looping one wobble. Unset when nothing is being acted.
   */
  readonly clock?: ActionClock | null;
}

/** How far into the line its gesture belongs to `t` is. */
export interface ActionClock {
  /** Seconds since the line started. */
  readonly at: number;
  /** The line's length, seconds. */
  readonly span: number;
  /** When the line started on the scene's clock, seconds. */
  readonly start: number;
  /** One short beat of a longer action (action-director.ts), whose sounds are laid out per beat. */
  readonly beat: boolean;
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
      // A short beat of a longer action (action-director.ts) settles inside its own time, so the next beat starts from
      // a relaxed pose and nothing jumps at the join; any other line settles after its end.
      const settled = shown.line.beat ? shown.end : shown.end + GESTURE_EASE_SEC;
      const fall = Math.min(1, (settled - t) / GESTURE_EASE_SEC);
      strength = smooth(Math.max(0, Math.min(rise, fall)));
    }
    let bounce = 0;
    if (shown && (gesture === 'laugh' || shown.line.emotion === 'laughing')) bounce = Math.abs(Math.sin(t * 13)) * 0.012 * strength;
    else if (shown && shown.line.emotion === 'surprised') bounce = Math.max(0, Math.sin(Math.min(Math.PI, (t - shown.start) * 6))) * 0.02;
    const clock: ActionClock | null = shown ? { at: t - shown.start, span: Math.max(0.01, shown.end - shown.start), start: shown.start, beat: !!shown.line.beat } : null;
    out.set(id, { speaking: !!line, line, turn, gesture, strength, bounce, clock });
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
export function gestureArms(g: Gesture, t: number, seed: number, clock?: ActionClock | null): { lead: ArmPose; back: ArmPose; head: number } {
  // With the line's clock, an action plays as steps that land on its sounds; without it, the loose loop below.
  const stepped = clock ? actionArms(g, t, seed, clock) : null;
  if (stepped) return stepped;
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
    case 'take-bottle':
      // Reaches out for the next bottle, takes it and lifts it a little, looking down at it.
      return { lead: { up: 0.95 + s(0.12, 4.2), bend: -0.55 + s(0.15, 4.2) }, back: { up: 0.25, bend: -0.6 }, head: 0.1 + s(0.03, 3) };
    case 'check-gun':
      // The revolver held up in front of the chest, the other hand spinning its cylinder, head down to look.
      return { lead: { up: 0.62, bend: -1.95 + s(0.05, 3) }, back: { up: 0.6, bend: -1.8 + s(0.22, 11) }, head: 0.2 };
    case 'cower':
      return { lead: { up: 0.65 + s(0.08, 22), bend: -2.4 + s(0.12, 24) }, back: { up: 0.65 - s(0.08, 22), bend: -2.4 - s(0.12, 24) }, head: -0.14 + s(0.08, 26) };
    case 'none':
    default:
      // Talking without a named gesture: loose explaining hands, the lead hand busier.
      return { lead: { up: 0.3 + s(0.08, 3.3), bend: -1.05 + s(0.28, 4.1) }, back: { up: 0.15 + s(0.05, 2.9, 1), bend: -0.55 + s(0.18, 3.5, 2) }, head: s(0.04, 4.4) };
  }
}

// ---- actions in steps

/**
 * The built-in cartoon's arm (cartoon-toon.ts drawArm), in its picture's pixels: the poses below are worked out as where
 * the hand goes on that body, so the bottle meets the mouth and the hand reaches the floor beside the chair.
 */
const UPPER_ARM = 92;
const FOREARM = 82;

const wrapAngle = (a: number): number => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
};

/**
 * The arm that puts the hand at (`out`, `down`) from the shoulder (out: away from the body; down: toward the floor; in
 * the built-in cartoon's pixels). `elbow` picks between the two ways an arm can get there: 'out', the elbow raised to the
 * side the way people hold a bottle up to drink or wind up a throw; 'down', the elbow kept low, for a hand reaching
 * across the chest (holding a revolver up to look at it, wiping the mouth). The forearm's turn is kept folding inward
 * (negative), the same sense as the hand-made poses above.
 */
export function handAt(out: number, down: number, elbow: 'out' | 'down' = 'out'): ArmPose {
  const d = Math.max(UPPER_ARM - FOREARM + 1, Math.min(UPPER_ARM + FOREARM - 0.5, Math.hypot(out, down)));
  const phi = Math.atan2(out, down);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (UPPER_ARM ** 2 + d ** 2 - FOREARM ** 2) / (2 * UPPER_ARM * d))));
  const pose = (up: number): ArmPose => {
    const ex = Math.sin(up) * UPPER_ARM;
    const ey = Math.cos(up) * UPPER_ARM;
    let bend = wrapAngle(Math.atan2(Math.sin(phi) * d - ex, Math.cos(phi) * d - ey) - up);
    if (bend > Math.PI / 2) bend -= Math.PI * 2;
    return { up: wrapAngle(up), bend };
  };
  const a = pose(phi + alpha);
  const b = pose(phi - alpha);
  const score = (p: ArmPose) => (elbow === 'out' ? Math.sin(p.up) : Math.cos(p.up));
  return score(a) >= score(b) ? a : b;
}

interface ArmKey {
  /** When, in the action's own units (a share of a cycle, or seconds; see each action). */
  readonly at: number;
  readonly lead: ArmPose;
  readonly back: ArmPose;
  readonly head: number;
}

type Arms = { lead: ArmPose; back: ArmPose; head: number };

/** Between two arm poses, each angle turning the short way round, so an arm never whirls the long way between keys. */
const mixArm = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({
  up: a.up + wrapAngle(b.up - a.up) * k,
  bend: a.bend + wrapAngle(b.bend - a.bend) * k,
});

/** The pose at `at` between the keys either side of it, eased, so every step starts and stops softly. */
function keyed(keys: readonly ArmKey[], at: number): Arms {
  if (at <= keys[0].at) return { lead: keys[0].lead, back: keys[0].back, head: keys[0].head };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (at < b.at) {
      const k = smooth((at - a.at) / Math.max(1e-6, b.at - a.at));
      return { lead: mixArm(a.lead, b.lead, k), back: mixArm(a.back, b.back, k), head: a.head + (b.head - a.head) * k };
    }
  }
  const last = keys[keys.length - 1];
  return { lead: last.lead, back: last.back, head: last.head };
}

/** Hands resting: the bottle on the knee, the other hand on the chair's armrest. */
const BOTTLE_ON_KNEE = handAt(32, 70);
const ON_ARMREST = handAt(22, 108);

/**
 * One drink, as a share of its cycle: the bottle comes up to the mouth with the head going back (the glug lands at 0.25),
 * gulps, comes down, and the other hand wipes the mouth across.
 */
const DRINK_KEYS: readonly ArmKey[] = [
  { at: 0, lead: BOTTLE_ON_KNEE, back: ON_ARMREST, head: 0 },
  { at: 0.18, lead: handAt(6, -26), back: ON_ARMREST, head: -0.3 },
  { at: 0.62, lead: handAt(6, -26), back: ON_ARMREST, head: -0.32 },
  { at: 0.72, lead: handAt(40, 62), back: ON_ARMREST, head: 0.04 },
  { at: 0.8, lead: handAt(40, 62), back: handAt(-62, -58, 'down'), head: 0.06 },
  { at: 0.9, lead: handAt(40, 62), back: handAt(-132, -64, 'down'), head: -0.05 },
  { at: 1, lead: BOTTLE_ON_KNEE, back: ON_ARMREST, head: 0 },
];
/** About how long one drink takes; a long drinking line drinks again and again. */
export const DRINK_CYCLE_SEC = 4;

/**
 * Where in its drink a drinking line is (0-1, DRINK_KEYS' share of a cycle) and how many drinks the line holds. The line
 * has one glug, at 0.25 of it (cartoon-stunts.ts stuntSounds), so the cycles are slid to put a bottle at the mouth there
 * whatever their count (with 3 or 4 drinks it would otherwise land on the wipe or the knee). Past its end the line rests
 * with the bottle on the knee while the pose eases off, instead of starting another drink.
 */
export function drinkPhase(clock: ActionClock): { phase: number; cycles: number } {
  const cycles = Math.max(1, Math.round(clock.span / DRINK_CYCLE_SEC));
  if (clock.at >= clock.span) return { phase: 0, cycles };
  const glug = 0.25 * cycles;
  const u = (Math.max(0, clock.at) / clock.span) * cycles - (glug - Math.floor(glug)) + 0.25;
  return { phase: ((u % 1) + 1) % 1, cycles };
}

/** Taking the next bottle, as a share of the move: reach down beside the chair, grab it (the clink), lift it to the eyes. */
const TAKE_KEYS: readonly ArmKey[] = [
  { at: 0, lead: BOTTLE_ON_KNEE, back: ON_ARMREST, head: 0 },
  { at: 0.3, lead: handAt(80, 150), back: ON_ARMREST, head: 0.22 },
  { at: 0.42, lead: handAt(78, 140), back: ON_ARMREST, head: 0.2 },
  { at: 0.75, lead: handAt(24, -30), back: ON_ARMREST, head: -0.1 },
  { at: 1, lead: handAt(30, 30), back: ON_ARMREST, head: 0 },
];
/** The grab is at this share of the move, and the clink at 0.3 of the line (cartoon-stunts.ts stuntSounds). */
const TAKE_GRAB = 0.36;
const TAKE_MOVE_SEC = 1.6;

/** How long a thrown bottle flies before it smashes, seconds. */
export const THROW_FLIGHT_SEC = 0.42;

/**
 * When the bottle leaves the hand and when it smashes, seconds into the line: the smash lands on the glass sound at
 * 0.82 of the line (stuntSounds), the bottle flying a short arc before it.
 */
export function throwTimes(span: number): { release: number; smash: number } {
  const smash = span * 0.82;
  return { release: Math.max(Math.min(0.5, span * 0.4), smash - THROW_FLIGHT_SEC), smash };
}

/** A throw, in seconds from the release: a glare with the bottle held up, the wind-up behind the head, the fling, follow-through. */
const THROW_KEYS: readonly ArmKey[] = [
  { at: -0.95, lead: handAt(30, 40), back: ON_ARMREST, head: 0 },
  { at: -0.55, lead: handAt(30, -150), back: handAt(60, 60), head: -0.12 },
  { at: 0, lead: handAt(160, -20), back: handAt(40, 80), head: 0.12 },
  { at: 0.3, lead: handAt(110, 110), back: ON_ARMREST, head: 0.16 },
  { at: 0.95, lead: ON_ARMREST, back: ON_ARMREST, head: 0.02 },
];

/**
 * Checking the revolver, seconds into the line: the gun comes up in front of the face, the cylinder swings out and is
 * spun (the ratchet sound at the start) while the head bends to count the rounds, then a flick of the wrist snaps it
 * shut and the gun is held up beside the face.
 */
export function checkGunTimes(span: number): { open: number; snap: number } {
  const open = Math.min(0.22, span * 0.15);
  const spin = Math.max(0.5, Math.min(span, 2.4) * 0.55);
  // Never before the cylinder opens, so a very short line keeps its steps in order.
  return { open, snap: Math.max(open, Math.min(span - 0.1, open + spin)) };
}

const GUN_LOW = handAt(40, 60);
const GUN_AT_FACE = handAt(-40, -30, 'down');
/** The other hand at the cylinder, across the body from its shoulder. */
const AT_CYLINDER = handAt(-112, -24, 'down');

/**
 * When the shots of a firing line go off, seconds on the scene's clock. A beat cut by the Action Director fires on the
 * stage's muzzle-flash clock (3.5 a second, at most four; action-director.ts shotTimes, kept in step by hand because
 * that module builds on this one); a whole line fires on its own two bangs (stuntSounds: 0.18 and 0.58 of the line).
 */
export function shotTimesOf(clock: ActionClock): number[] {
  const end = clock.start + clock.span;
  if (!clock.beat) return [clock.start + clock.span * 0.18, clock.start + clock.span * 0.58];
  const out: number[] = [];
  for (let k = Math.ceil((clock.start + 0.1) * 3.5); out.length < 4; k++) {
    const at = k / 3.5;
    if (at > end - 0.25) break;
    out.push(at);
  }
  return out.length ? out : [Math.min(end, clock.start + 0.12)];
}

/** How hard the gun kicks at `now` from the shots before it: a jolt that dies away in about a fifth of a second. */
export function recoilAt(shots: readonly number[], now: number): number {
  let kick = 0;
  for (const s of shots) if (now >= s) kick += Math.exp(-(now - s) * 13);
  return Math.min(1.4, kick);
}

/** The actions that play as steps from their line's clock; the rest keep their loose loop. */
const STEPPED: ReadonlySet<Gesture> = new Set<Gesture>(['drink', 'take-bottle', 'throw-bottle', 'check-gun', 'shoot-gun']);

export const isSteppedAction = (g: Gesture): boolean => STEPPED.has(g);

function actionArms(g: Gesture, t: number, seed: number, clock: ActionClock): Arms | null {
  const s = (amp: number, speed: number, off = 0) => amp * Math.sin(t * speed + seed * 1.7 + off);
  const { at, span } = clock;
  switch (g) {
    case 'drink': {
      const { phase, cycles } = drinkPhase(clock);
      const k = keyed(DRINK_KEYS, phase);
      // Gulps while the bottle is up: the hand and the head bob together.
      const gulping = phase > 0.2 && phase < 0.62 ? Math.abs(Math.sin((phase - 0.2) * span / cycles * Math.PI * 2.6)) : 0;
      return { ...k, lead: { up: k.lead.up + 0.05 * gulping, bend: k.lead.bend - 0.04 * gulping }, head: k.head + 0.06 * gulping };
    }
    case 'take-bottle': {
      const move = Math.min(span, TAKE_MOVE_SEC);
      const phase = Math.max(0, Math.min(1, TAKE_GRAB + (at - span * 0.3) / move));
      const k = keyed(TAKE_KEYS, phase);
      // Holding the new bottle up, a little shake of it to hear what is left.
      const admire = phase > 0.72 ? s(0.06, 9) : 0;
      return { ...k, lead: { up: k.lead.up + admire, bend: k.lead.bend } };
    }
    case 'throw-bottle': {
      const { release } = throwTimes(span);
      const k = keyed(THROW_KEYS, at - release);
      // Before the wind-up, a slow menacing waggle of the bottle.
      const waggle = at < release - 0.6 ? s(0.08, 3.4) : 0;
      return { ...k, lead: { up: k.lead.up + waggle, bend: k.lead.bend } };
    }
    case 'check-gun': {
      const { open, snap } = checkGunTimes(span);
      const keys: ArmKey[] = [
        { at: 0, lead: GUN_LOW, back: ON_ARMREST, head: 0 },
        { at: open, lead: GUN_AT_FACE, back: AT_CYLINDER, head: 0.2 },
        { at: snap, lead: GUN_AT_FACE, back: AT_CYLINDER, head: 0.22 },
        // The flick that shuts the cylinder: the gun jerks up and out.
        { at: snap + 0.07, lead: handAt(-20, -50, 'down'), back: handAt(-70, 10, 'down'), head: -0.04 },
        { at: snap + 0.35, lead: handAt(-10, -60, 'down'), back: ON_ARMREST, head: -0.06 },
      ];
      const k = keyed(keys, at);
      // Spinning: the thumb of the other hand flicks the cylinder round, fast, and the gun shivers with it.
      const spinning = at > open && at < snap ? 1 : 0;
      return {
        ...k,
        lead: { up: k.lead.up + spinning * s(0.02, 23), bend: k.lead.bend },
        back: { up: k.back.up + spinning * s(0.09, 44), bend: k.back.bend + spinning * s(0.16, 44, 1) },
      };
    }
    case 'shoot-gun': {
      const kick = recoilAt(shotTimesOf(clock), clock.start + at);
      // Aimed down the arm; each shot throws the hand up and the head back, and it comes back down to aim again.
      return {
        lead: { up: 1.52 + 0.5 * kick, bend: 0.02 - 0.42 * kick },
        back: { up: 0.32 + 0.1 * kick, bend: -0.75 },
        head: 0.04 - 0.12 * kick,
      };
    }
    default:
      return null;
  }
}

/**
 * A jolt of the picture at `t` from the loud moments of the action on stage (a gunshot, a bottle smashing), 0-1: a few
 * frames of camera shake make them land.
 */
export function actionJolt(timeline: Timeline, t: number): number {
  let jolt = 0;
  for (const l of timeline.lines) {
    if (l.start > t) break;
    if (t > l.end + 0.4) continue;
    const clock: ActionClock = { at: t - l.start, span: Math.max(0.01, l.end - l.start), start: l.start, beat: !!l.line.beat };
    const hits = l.line.gesture === 'shoot-gun' ? shotTimesOf(clock)
      : l.line.gesture === 'throw-bottle' ? [l.start + throwTimes(clock.span).smash] : [];
    for (const h of hits) if (t >= h && t < h + 0.3) jolt = Math.max(jolt, Math.exp(-(t - h) * 16));
  }
  return jolt;
}

/**
 * The small life of someone standing and listening, from the clock alone: a slow tilt of the head, a little sway, the
 * chest rising with breath, and every few seconds a short nod at whoever is talking. `seed` keeps two people out of step.
 */
export function listeningLife(t: number, seed: number): { head: number; sway: number; breath: number } {
  const period = 3.6 + 2 * (((seed * 0.618) % 1 + 1) % 1);
  const u = (((t + seed * 1.3) % period) + period) % period;
  const nod = u < 0.5 ? 0.07 * Math.sin((u / 0.5) * Math.PI) : 0;
  return {
    head: 0.03 * Math.sin(t * 0.7 + seed * 2.1) + nod,
    sway: 0.006 * Math.sin(t * 0.9 + seed * 1.7),
    breath: 0.006 * Math.sin(t * 1.6 + seed),
  };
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
export function actingJoints(
  rest: Record<JointName, V2>, acting: Pick<Acting, 'gesture' | 'strength' | 'speaking'> & Pick<Partial<Acting>, 'clock'>, toward: number, t: number, seed: number,
): Joints {
  const idle = idleJoints(rest, t, false, seed);
  const k = acting.strength;
  if (k <= 0.001) {
    if (acting.speaking || !idle.head) return idle;
    // Listening: the head nods now and then at whoever talks, on top of the idle sway.
    const neck = { x: ((idle.lS ?? rest.lS).x + (idle.rS ?? rest.rS).x) / 2, y: ((idle.lS ?? rest.lS).y + (idle.rS ?? rest.rS).y) / 2 };
    return { ...idle, head: turnAbout(neck, idle.head, listeningLife(t, seed).head) };
  }
  const g = gestureArms(acting.gesture, t, seed, acting.clock);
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
