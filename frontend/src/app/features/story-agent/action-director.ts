/**
 * The Action Director: every second of a movie should be doing something.
 *
 * A line that holds one pose for a long time (a 19-second "drink", a revolver that is only aimed, a character explaining
 * for ten seconds) is cut into short beats, the way an animator would block it: sip, take the next bottle, throw it, sip
 * again; check the revolver, aim, fire; point, shrug, hands on hips. Every beat gets its own sound (a clink, the glug,
 * the smash, the ratchet of the cylinder, shots that land on the muzzle flashes) and, where it helps, a camera move
 * (punch in on the drink, pull back as the bottle is taken) or the close-up of the revolver's cylinder counting 1/6 … 6/6.
 *
 * It only ever adds. The script's lines, their times, their words and the sounds and looks the script asked for stay as
 * they are. The beats go into `staged`, a second timeline the pictures are drawn from (speech, mouths, captions,
 * recordings and your edits keep using `timeline`, so nothing that counts lines by number is disturbed); a sound or look is
 * added only where one of its kind is not already going off close by; and a scene is left untouched when it has nothing to
 * cut. Pure: the same scene gives the same beats. Tested in action-director.spec.ts.
 */
import { Gesture, ScriptLine, TimedLine } from '../video-cartoon/cartoon-script';
import { COMEDY_FX, ComedyFx, FxCue } from '../video-cartoon/comedy-fx';
import { stuntSounds } from '../video-cartoon/cartoon-stunts';
import { LookCue, TrailerLook, lookCue, lookInfo } from '../video-cartoon/trailer-fx';
import type { MovieScene } from './story-movie';

/** One thing the person does for a few seconds. */
interface Move {
  readonly gesture: Gesture;
  /** How long it naturally takes, and how far it may be stretched or squeezed when a line is cut to fit. */
  readonly seconds: number;
  readonly min: number;
  readonly max: number;
  /** Whether a run of beats may end on it (taking the next bottle is not an ending). */
  readonly ends?: boolean;
  /** The sounds of the beat: the action's own (cartoon-stunts.ts), or none (the shots are placed by hand). */
  readonly sounds?: 'own' | 'none';
  /** Camera moves and close-ups, where in the beat they start (0 to 1). */
  readonly looks?: readonly { readonly look: TrailerLook; readonly pos: number }[];
}

const DRINK: Move = { gesture: 'drink', seconds: 3.4, min: 2.4, max: 4.6, ends: true, looks: [{ look: 'zoom-in', pos: 0.04 }] };
const TAKE: Move = { gesture: 'take-bottle', seconds: 1.1, min: 0.8, max: 1.6, looks: [{ look: 'zoom-out', pos: 0 }] };
const THROW: Move = { gesture: 'throw-bottle', seconds: 2.3, min: 1.8, max: 3, ends: true };
const CHECK: Move = { gesture: 'check-gun', seconds: 1.8, min: 1.4, max: 2.4, looks: [{ look: 'zoom-in', pos: 0 }, { look: 'gun-check', pos: 0.05 }] };
const AIM: Move = { gesture: 'aim-gun', seconds: 0.7, min: 0.5, max: 1.2, ends: true, sounds: 'none', looks: [{ look: 'zoom-out', pos: 0 }] };
/** Aiming with nothing to follow it: the revolver is held on its target for as long as the line goes on. */
const HOLD_AIM: Move = { gesture: 'aim-gun', seconds: 2.4, min: 0.6, max: 5, ends: true, sounds: 'none', looks: [{ look: 'zoom-out', pos: 0 }] };
const SHOOT: Move = { gesture: 'shoot-gun', seconds: 1.7, min: 1.1, max: 2.4, ends: true, sounds: 'none', looks: [{ look: 'flash', pos: 0.08 }] };
const SWIPE: Move = { gesture: 'beard-swipe', seconds: 2, min: 1.4, max: 2.8, ends: true };
const HOP: Move = { gesture: 'jump', seconds: 1.5, min: 1.1, max: 2.2, ends: true };

interface Recipe {
  /** The shortest line worth cutting, seconds. */
  readonly minSpan: number;
  /** The moves, in the order they come round. */
  readonly cycle: readonly Move[];
}

/** Long actions and what they turn into. A line with any other action is left as the script wrote it. */
const RECIPES: Partial<Record<Gesture, Recipe>> = {
  drink: { minSpan: 6, cycle: [DRINK, TAKE, THROW] },
  'throw-bottle': { minSpan: 3.6, cycle: [TAKE, THROW] },
  'shoot-gun': { minSpan: 3, cycle: [CHECK, AIM, SHOOT] },
  'aim-gun': { minSpan: 3.8, cycle: [CHECK, HOLD_AIM] },
  'beard-swipe': { minSpan: 4.5, cycle: [SWIPE] },
  jump: { minSpan: 3, cycle: [HOP] },
};

/** How someone says a line, as a body language family. */
export type Tone = 'loud' | 'joy' | 'low' | 'shock' | 'calm';

const BODY_LANGUAGE: Record<Tone, readonly Gesture[]> = {
  loud: ['angry', 'point', 'hands-on-hips', 'angry', 'point', 'explain'],
  joy: ['laugh', 'explain', 'clap', 'point', 'laugh', 'wave'],
  low: ['think', 'explain', 'shrug', 'nod', 'think', 'shake-head'],
  shock: ['shrug', 'point', 'explain', 'facepalm', 'shrug', 'shake-head'],
  calm: ['explain', 'point', 'nod', 'hands-on-hips', 'shrug', 'explain'],
};

/** The gestures of plain talking: a long line with one of these keeps changing its body language. */
const TALKING: ReadonlySet<Gesture> = new Set<Gesture>([
  'none', 'explain', 'angry', 'laugh', 'shrug', 'think', 'hands-on-hips', 'point', 'nod', 'shake-head', 'facepalm', 'wave', 'clap',
]);

/** The shortest spoken line worth giving new body language, seconds. */
const TALK_MIN_SPAN = 5.6;

/** Which body language family goes with how a line is said. */
export function toneOf(emotion: string): Tone {
  const e = emotion.toLowerCase();
  if (/angry|shout|furious|annoy|rage|gussa/.test(e)) return 'loud';
  if (/laugh|happy|excit|proud|joy|cheer/.test(e)) return 'joy';
  if (/sad|worr|cry|tired/.test(e)) return 'low';
  if (/surpris|shock|scared|afraid|confus|panic/.test(e)) return 'shock';
  return 'calm';
}

/** A beat of a cut line, with its own place in the scene's time. */
export interface Placed {
  readonly move: Move;
  readonly start: number;
  readonly end: number;
}

/** Whether a move can run for this long without looking rushed or slow. */
const fits = (move: Move, seconds: number): boolean => seconds >= Math.max(0.5, move.min * 0.85) && seconds <= move.max * 1.2;

/**
 * Cuts `span` seconds starting at `start` into beats, going round `cycle` as many times as fits best: the run that ends on
 * an ending move and needs the least squeezing or stretching. Null when no run fits (a line too short to be worth cutting).
 */
export function arrange(start: number, span: number, cycle: readonly Move[]): Placed[] | null {
  if (!cycle.length || !(span > 0)) return null;
  let total = 0;
  let best: { count: number; scale: number } | null = null;
  const run: Move[] = [];
  for (let i = 0; i < 60; i++) {
    const move = cycle[i % cycle.length];
    run.push(move);
    total += move.seconds;
    if (!move.ends) continue;
    const scale = span / total;
    if (scale < 0.75) break;
    if (scale > 1.55 || !run.every((m) => fits(m, m.seconds * scale))) continue;
    if (!best || Math.abs(Math.log(scale)) < Math.abs(Math.log(best.scale))) best = { count: run.length, scale };
  }
  if (!best) return null;
  const out: Placed[] = [];
  let at = start;
  for (let i = 0; i < best.count; i++) {
    const move = cycle[i % cycle.length];
    const end = i === best.count - 1 ? start + span : at + move.seconds * best.scale;
    out.push({ move, start: at, end });
    at = end;
  }
  return out;
}

/** The sounds that belong to the same family, so a plain click and the cylinder's ratchet are not both played. */
const FAMILY: Partial<Record<ComedyFx, string>> = { reload: 'cylinder', spin: 'cylinder' };
const familyOf = (fx: ComedyFx): string => FAMILY[fx] ?? fx;

/** Whether a sound of that kind is already going off close to `at`. */
function taken(cues: readonly FxCue[], fx: ComedyFx, at: number): boolean {
  // Shots go off on every muzzle flash (1/3.5 s apart), so only a shot almost on top of another counts as the same one.
  const near = fx === 'gunshot' ? 0.2 : 1.1;
  return cues.some((c) => familyOf(c.fx) === familyOf(fx) && Math.abs(c.at - at) < near);
}

/** Whether that look (or one that does the same job) is already showing at `at`. */
function showing(looks: readonly LookCue[], look: TrailerLook, at: number): boolean {
  if (look === 'gun-check') return looks.some((l) => l.look === look && Math.abs(l.at - at) < 6);
  return looks.some((l) => l.look === look && l.at <= at + 0.6 && l.until >= at - 0.6);
}

const SHOT_WORDS = ['BANG!', 'DHAAY!'];

/** The muzzle flashes the 3D stage draws start every 1/3.5 s on the scene's clock: the shots land on them. */
const FLASHES_PER_SECOND = 3.5;

/** When the shots of a firing beat go off: on the flashes, at most four, the first a moment after it starts. */
export function shotTimes(start: number, end: number): number[] {
  const out: number[] = [];
  for (let k = Math.ceil((start + 0.1) * FLASHES_PER_SECOND); out.length < 4; k++) {
    const at = k / FLASHES_PER_SECOND;
    if (at > end - 0.25) break;
    out.push(at);
  }
  return out.length ? out : [Math.min(end, start + 0.12)];
}

const byAt = (a: { at: number }, b: { at: number }): number => a.at - b.at;

const spoken = (tl: TimedLine): boolean => {
  const text = tl.line.text.trim();
  return !!text && text !== '♪';
};

/** The sounds a scene's own tags put inside a line, not counting the ones planMovie added for its action. */
function explicitFx(fx: readonly FxCue[], tl: TimedLine): FxCue[] {
  const own = stuntSounds(tl.line.gesture, tl.start, tl.end);
  return fx.filter((c) => c.at >= tl.start - 1e-6 && c.at <= tl.end + 1e-6 && !own.some((o) => o.fx === c.fx && Math.abs(o.at - c.at) < 1e-6 && o.word === c.word));
}

/** How a line is cut: its beats, or null when it is left as it is. */
export function planLine(tl: TimedLine, fx: readonly FxCue[]): Placed[] | null {
  const { speaker, gesture } = tl.line;
  if (speaker <= 0 || tl.line.beat) return null;
  const span = tl.end - tl.start;
  const recipe = RECIPES[gesture];
  if (recipe) {
    if (span < recipe.minSpan) return null;
    let cycle = recipe.cycle;
    if (gesture === 'shoot-gun') {
      // A shot written at the start of the line comes first, and the check follows it.
      const first = explicitFx(fx, tl).filter((c) => c.fx === 'gunshot' || c.fx === 'reload' || c.fx === 'spin').sort(byAt)[0];
      if (first?.fx === 'gunshot' && first.at - tl.start <= 0.35 * span) cycle = [SHOOT, { ...CHECK, ends: true }];
    }
    return arrange(tl.start, span, cycle);
  }
  if (TALKING.has(gesture) && spoken(tl) && span >= TALK_MIN_SPAN) {
    const family = BODY_LANGUAGE[toneOf(tl.line.emotion)];
    const own: Gesture = gesture === 'none' ? family[0] : gesture;
    const order = [own, ...family.filter((g) => g !== own)];
    const cycle: Move[] = order.map((g) => ({ gesture: g, seconds: 2.7, min: 1.9, max: 3.8, ends: true }));
    return arrange(tl.start, span, cycle);
  }
  return null;
}

/** What the director did to a scene, beat by beat (for the second-by-second sheet and for tests). */
export interface ActionBeat {
  readonly start: number;
  readonly end: number;
  readonly gesture: Gesture;
  /** The line it was cut from, by its id. */
  readonly of: string;
}

/** The beats a directed scene was cut into (empty when nothing was cut). */
export function actionBeats(scene: MovieScene): ActionBeat[] {
  return (scene.staged?.lines ?? []).filter((l) => l.line.beat).map((l) => ({
    start: l.start, end: l.end, gesture: l.line.gesture, of: l.line.id.replace(/#\d+$/, ''),
  }));
}

/**
 * The scene with its long actions cut into beats: `staged` is the timeline to draw the people from, `fx` and `looks` have
 * the beats' sounds and camera moves added. A scene with nothing to cut comes back as it was.
 */
export function directScene(scene: MovieScene): MovieScene {
  if (scene.staged) return scene;
  const fx: FxCue[] = [...scene.fx];
  const looks: LookCue[] = [...(scene.looks ?? [])];
  const staged: TimedLine[] = [];
  let cut = false;
  const fxLength = (id: ComedyFx) => COMEDY_FX.find((f) => f.id === id)?.seconds ?? 0;
  // A sound that would play on past the end of the scene is not added: the scene's length was worked out without it.
  const addFx = (cue: FxCue): void => {
    if (cue.at + fxLength(cue.fx) > scene.duration + 0.05 || taken(fx, cue.fx, cue.at)) return;
    fx.push(cue);
  };
  const addLook = (look: TrailerLook, pos: number, p: Placed): void => {
    const cue = lookCue(look, pos, p.start, p.end);
    if (showing(looks, look, cue.at)) return;
    looks.push({ ...cue, until: Math.min(cue.until, Math.max(cue.at + 0.1, scene.duration)) });
  };
  for (const tl of scene.timeline.lines) {
    const plan = planLine(tl, scene.fx);
    if (!plan) {
      staged.push(tl);
      continue;
    }
    cut = true;
    // planMovie gave the whole line one set of sounds (one gulp for a 19-second drink): the beats have their own.
    const whole = stuntSounds(tl.line.gesture, tl.start, tl.end);
    for (const w of whole) {
      const i = fx.findIndex((c) => c.fx === w.fx && Math.abs(c.at - w.at) < 1e-6 && c.word === w.word);
      if (i >= 0) fx.splice(i, 1);
    }
    plan.forEach((p, i) => {
      const line: ScriptLine = { ...tl.line, id: `${tl.line.id}#${i}`, gesture: p.move.gesture, start: p.start, end: p.end, beat: true };
      staged.push({ line, start: p.start, end: p.end });
      if (i === 0 && p.move.gesture === 'drink') {
        // A glug written at the very start of the line is the drink itself: it goes off as the bottle reaches the mouth.
        const written = fx.findIndex((c) => c.fx === 'gulp' && Math.abs(c.at - tl.start) <= 0.15);
        if (written >= 0) fx[written] = { ...fx[written], at: p.start + (p.end - p.start) * 0.25 };
      }
      let insertAt = p.start + (p.end - p.start) * 0.05;
      if (p.move.sounds !== 'none') {
        for (const c of stuntSounds(p.move.gesture, p.start, p.end)) {
          // The script's own click-clack at the start of a check is made the cylinder's full ratchet, at the same moment.
          if (p.move.gesture === 'check-gun' && c.fx === 'spin') {
            const written = fx.findIndex((o) => o.fx === 'reload' && o.at >= p.start - 0.05 && o.at <= p.start + (p.end - p.start) * 0.6);
            if (written >= 0) {
              const w = fx[written];
              fx[written] = { fx: 'spin', at: w.at, word: w.word };
              insertAt = w.at;
              continue;
            }
          }
          addFx(c);
        }
      }
      if (p.move.gesture === 'shoot-gun') {
        shotTimes(p.start, p.end).forEach((at, n) => addFx({ fx: 'gunshot', at, word: SHOT_WORDS[n % SHOT_WORDS.length] }));
      }
      for (const l of p.move.looks ?? []) {
        // The close-up starts where the cylinder's sound does, which is where the script's own click-clack was.
        const pos = l.look === 'gun-check' ? (insertAt - p.start) / Math.max(0.01, p.end - p.start) : l.pos;
        addLook(l.look, pos, p);
      }
    });
  }
  if (!cut) return scene;
  return {
    ...scene,
    staged: { ...scene.timeline, lines: staged },
    fx: fx.sort(byAt),
    looks: looks.sort(byAt),
  };
}

export interface DirectorOptions {
  /** On unless false: the Action boost switch on the movie page. */
  readonly enabled?: boolean;
}

/** The whole movie with every scene's long actions cut into beats. */
export function directMovie(movie: readonly MovieScene[], options: DirectorOptions = {}): MovieScene[] {
  return options.enabled === false ? [...movie] : movie.map(directScene);
}

/** The length of a look in seconds, for callers that lay one by hand. */
export const lookSeconds = (look: TrailerLook): number => lookInfo(look).seconds;
