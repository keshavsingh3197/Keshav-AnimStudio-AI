/**
 * Built-in cartoon characters and places, drawn in the browser, for a comedy script with no
 * Creative Vault art: a bold-outlined flat cartoon per character (its role sets the build, hair and
 * clothes; colours named in its look are used), and a drawn place per scene (kitchen, living room,
 * park, classroom, street, office). Your Vault characters and backgrounds can replace any of them.
 *
 * `toonSpec` and `placeKind` are pure and tested in cartoon-toon.spec.ts.
 */
import { Acting, ArmPose, gestureArms } from './cartoon-act';
import { CharacterEyes } from './cartoon-rig';
import { turnView } from './cartoon-facing';
import type { Vehicle } from './cartoon-stunts';
import type { MouthShape } from './lip-sync';

export type ToonRole = 'scholar' | 'child' | 'elder' | 'king' | 'woman' | 'tank' | 'monkey';

/** Funny features read from a character's look. */
export type ToonExtra =
  | 'moustache' | 'beard' | 'glasses' | 'bald' | 'cap' | 'pigtails' | 'teeth' | 'curly' | 'unibrow'
  | 'longhair' | 'stubble' | 'vest' | 'openshirt' | 'lungi' | 'saree' | 'chain' | 'shades' | 'tilak' | 'gun' | 'mic' | 'camera';

export const TOON_EXTRAS: readonly [RegExp, ToonExtra, string][] = [
  [/moustache|mustache|mooch|मूंछ|मूँछ/i, 'moustache', 'moustache'],
  [/beard|daadhi|dadhi|दाढ़ी/i, 'beard', 'beard'],
  [/(?<!sun|sun-|sun )glasses|specs|chashma|चश्मा/i, 'glasses', 'glasses'],
  [/bald|ganja|गंजा/i, 'bald', 'bald'],
  [/\bcap\b|topi|टोपी/i, 'cap', 'cap'],
  [/pigtail|plait|choti|चोटी/i, 'pigtails', 'pigtails'],
  [/teeth|buck|दांत|दाँत/i, 'teeth', 'buck teeth'],
  [/curly|afro|घुंघराले/i, 'curly', 'curly hair'],
  [/unibrow|ek.?bhau/i, 'unibrow', 'unibrow'],
  [/long(?:-|\s)?hair|lambe baal|लंबे बाल|shoulder(?:-|\s)length|messy hair|wavy hair/i, 'longhair', 'long hair'],
  [/stubble|light beard|halki daadhi|हल्की दाढ़ी/i, 'stubble', 'stubble'],
  [/\bvest\b|baniyan|banian|बनियान/i, 'vest', 'vest'],
  [/open(?:-|\s)?shirt|unbuttoned|khuli shirt|खुली शर्ट/i, 'openshirt', 'open shirt'],
  [/lungi|dhoti|mundu|लुंगी|धोती/i, 'lungi', 'lungi'],
  [/saree|\bsari\b|साड़ी/i, 'saree', 'saree'],
  [/chain|chaini|चेन/i, 'chain', 'gold chain'],
  [/sun(?:-|\s)?glasses|shades|goggles|kala chashma|काला चश्मा/i, 'shades', 'sunglasses'],
  [/tilak|tika\b|तिलक/i, 'tilak', 'tilak'],
  [/\bgun\b|pistol|revolver|bandook|पिस्तौल|बंदूक/i, 'gun', 'pistol'],
  [/\bmic\b|microphone|माइक/i, 'mic', 'news mic'],
  [/\bcamera\b|camcorder|कैमरा/i, 'camera', 'TV camera'],
];

export interface ToonSpec {
  readonly role: ToonRole;
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly bottom: string;
  readonly seed: number;
  readonly extras: readonly ToonExtra[];
  /** The vest seen in an open shirt (or at the collar under a shirt), when they wear one. */
  readonly inner?: string;
}

/** A toon's picture size, px: full-body, about half as wide as tall. */
export const TOON_W = 360;
export const TOON_H = 720;

const COLOURS: readonly [RegExp, string][] = [
  [/\bmustard\b|सरसों/i, '#d4a017'], [/\bsaffron\b|केसरिया|भगवा/i, '#f97316'], [/\borange\b|नारंगी/i, '#fb923c'],
  [/\bred\b|लाल/i, '#dc2626'], [/\bmaroon\b/i, '#7f1d1d'], [/\bpink\b|गुलाबी/i, '#ec4899'], [/\bpurple\b|बैंगनी/i, '#7c3aed'],
  [/\bnavy\b/i, '#1e3a8a'], [/\bblue\b|नीला|नीली/i, '#2563eb'], [/\bgreen\b|हरा|हरी/i, '#16a34a'], [/\byellow\b|पीला|पीली/i, '#facc15'],
  [/\bwhite\b|सफ़ेद|सफेद/i, '#f8fafc'], [/\bblack\b|काला|काली/i, '#1f2937'], [/\bgr[ea]y\b|स्लेटी/i, '#6b7280'],
  [/\bbrown\b|भूरा/i, '#92400e'], [/\bkhaki\b|\bpolice\b|पुलिस/i, '#a3a05a'], [/\bcream\b|\bbeige\b/i, '#efe2c4'],
  [/\bteal\b/i, '#0f766e'], [/\bolive\b/i, '#6b7a2a'],
];
/** Hair colours: a colour word just before "hair". */
const HAIR_COLOURS: readonly [RegExp, string][] = [
  [/gr[ea]y|white|silver|safed/i, '#cbd5e1'], [/brown|bhura/i, '#6b3f1d'], [/blonde?|golden/i, '#d4a017'], [/red|ginger/i, '#b45309'], [/black/i, '#1f2937'],
];
/** Things worn or carried whose colour is not the shirt's: "white vest", "gold chain", "black sunglasses". */
const ACCESSORY = /\b([a-z]+)[\s-]+(vest|baniyan|banian|chain|sunglasses|shades|goggles|tilak|hair(?:ed)?)\b/gi;

/** The colours named in a look, in the order they are written (the first is the top, the next what they wear below). */
function coloursIn(text: string): string[] {
  const found: { at: number; colour: string }[] = [];
  for (const [re, colour] of COLOURS) {
    const m = new RegExp(re.source, 'gi').exec(text);
    if (m) found.push({ at: m.index, colour });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.colour);
}

/** The colour of an accessory named in a look ("white vest" → white), if one is given. */
function accessoryColour(look: string, kind: RegExp): string | undefined {
  for (const m of look.matchAll(ACCESSORY)) if (kind.test(m[2])) return coloursIn(m[1])[0];
  return undefined;
}
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#d9a066', '#b97a4b'];
const TOPS = ['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#f97316', '#0891b2', '#db2777'];

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h;
}

/** How a character is drawn: from their role, with any colour named in their look as their clothes. */
export function toonSpec(name: string, role: ToonRole, look: string): ToonSpec {
  const seed = hash(name);
  const extras = TOON_EXTRAS.filter(([re]) => re.test(look)).map(([, e]) => e);
  if (role === 'monkey') {
    const named = coloursIn(look);
    // Brown fur all over (a colour in the look is its little vest), with samosas to snatch.
    return { role, seed, skin: MONKEY_FUR, hair: '#5b3415', top: named.find((c) => c !== '#92400e') ?? MONKEY_FUR, bottom: MONKEY_FUR, extras };
  }
  const skin = DARK_SKIN.test(look) ? '#8d5524' : FAIR_SKIN.test(look) ? '#f3cfa3' : SKINS[seed % SKINS.length];
  // The clothes' colours leave out the colours of accessories ("white vest", "gold chain", "grey hair").
  const named = coloursIn(look.replace(ACCESSORY, ' '));
  const hairWord = [...look.matchAll(ACCESSORY)].find((m) => /^hair/i.test(m[2]))?.[1] ?? '';
  const hair = HAIR_COLOURS.find(([re]) => re.test(hairWord))?.[1] ?? (role === 'elder' ? '#e5e7eb' : '#1f2937');
  const vest = extras.includes('vest') ? accessoryColour(look, /vest|baniyan|banian/i) ?? '#f8fafc' : undefined;
  if (SHIRTLESS.test(look)) {
    // No shirt: the body shows, and a colour named in the look is what they wear below.
    return { role, top: skin, bottom: named[0] ?? (role === 'elder' ? '#e5e7eb' : '#334155'), seed, skin, hair, extras };
  }
  // A vest with no shirt over it is what they wear on top.
  const vestOnly = !!vest && !extras.includes('openshirt') && !/shirt|kurta|jacket|hoodie|coat|blazer|uniform|kameez|t-shirt|tee\b/i.test(look);
  const top = vestOnly ? vest! : named[0] ?? (role === 'king' ? '#a3a05a' : role === 'elder' ? '#f8fafc' : TOPS[seed % TOPS.length]);
  const below = vestOnly ? named[0] : named[1];
  const bottom = below ?? (role === 'woman' ? top : role === 'king' ? '#4b5320' : role === 'elder' ? '#e5e7eb' : '#334155');
  return {
    role, top, bottom, seed,
    skin,
    hair,
    extras,
    ...(vest && !vestOnly ? { inner: vest } : extras.includes('openshirt') ? { inner: skin } : {}),
  };
}

const MONKEY_FUR = '#8b5a2b';
const DARK_SKIN = /dark(?:-|\s)?skin|dusky|saanwla|sanwla|सांवला|साँवला/i;
const FAIR_SKIN = /fair(?:-|\s)?skin|\bgora\b|गोरा/i;
const SHIRTLESS = /shirtless|bare(?:-|\s)?chest(?:ed)?|no shirt|without (?:a )?shirt|बिना शर्ट|नंगे बदन/i;
/** A monkey's face, ears and belly: light tan inside the brown fur. */
const MONKEY_FACE = '#e9c79a';

const has = (spec: ToonSpec, e: ToonExtra) => spec.extras?.includes(e) ?? false;

const INK = '#1f2937';

/** Where the eyes are in a toon's picture, as shares of it, for blinking. */
export function toonEyes(spec: ToonSpec): CharacterEyes {
  const g = geometry(spec.role);
  const at = (x: number, y: number) => ({ x: (TOON_W / 2 + (x - TOON_W / 2) * g.s) / TOON_W, y: (TOON_H - (TOON_H - y) * g.s) / TOON_H });
  return {
    left: at(TOON_W / 2 - g.eyeGap, g.headY - g.headR * 0.08),
    right: at(TOON_W / 2 + g.eyeGap, g.headY - g.headR * 0.08),
    radius: (g.eyeR * 1.15 * g.s) / TOON_W,
    skin: spec.skin,
  };
}

function geometry(role: ToonRole) {
  const s = role === 'child' ? 0.78 : role === 'monkey' ? 0.72 : role === 'tank' ? 0.95 : 1;
  // Big cartoon heads: funnier faces that read from far away.
  const headR = role === 'child' || role === 'monkey' ? 108 : 96;
  return { s, headR, headY: 158, eyeGap: headR * 0.36, eyeR: headR * 0.2 };
}

// ---- acting

/** A toon's face: from how the line is said, or how they react to a gag. */
export type ToonMood = 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised' | 'laugh' | 'shock' | 'awkward';

/** How a toon reacts to a comedy effect going off while someone else talks. */
export type ToonReaction = 'shock' | 'flinch' | 'laugh' | 'awkward';

export interface ToonPose {
  readonly vehicle?: Vehicle | null;
  readonly pedal?: number;
  readonly kick?: number;
  readonly yaw?: number | null;
  /** Which way they face: -1 the picture's left, 1 its right, 0 the camera. */
  readonly turn: number;
  readonly mouthOpen: boolean;
  /** Mid-blink. */
  readonly shut: boolean;
  /** The arm on the side they face (the right when facing the camera), and the other. */
  readonly lead: ArmPose;
  readonly back: ArmPose;
  /** Head tilt, radians. */
  readonly head: number;
  readonly mood: ToonMood;
  /** A jump up, as a share of their height (a shock). */
  readonly hop: number;
  /** A step toward whom they talk to while speaking, 0-1. */
  readonly forward: number;
  /** The mouth shape for the sound being said now (lip-sync.ts), swapped instead of a plain open mouth. */
  readonly mouth?: MouthShape | null;
  /** Running: where the legs are in their stride, radians (one stride a turn). */
  readonly stride?: number | null;
  readonly gesture?: string;
}

const HANG: ArmPose = { up: 0.1, bend: -0.12 };
export const TOON_REST: ToonPose = { turn: 0, mouthOpen: false, shut: false, lead: HANG, back: HANG, head: 0, mood: 'neutral', hop: 0, forward: 0 };

/** The face for how a line is said. */
export function toonMood(emotion: string | null | undefined): ToonMood {
  switch (emotion) {
    case 'angry': case 'shouting': case 'annoyed': return 'angry';
    case 'happy': case 'excited': case 'proud': return 'happy';
    case 'laughing': return 'laugh';
    case 'sad': case 'worried': case 'scared': return 'sad';
    case 'surprised': case 'confused': return 'surprised';
    default: return 'neutral';
  }
}

/** How the people listening react to the effects going off now (the strongest wins). */
export function reactionTo(fx: readonly string[]): ToonReaction | null {
  if (fx.includes('sting') || fx.includes('glass') || fx.includes('fear') || fx.includes('heartbeat')) return 'shock';
  if (fx.includes('crash') || fx.includes('thud') || fx.includes('slide') || fx.includes('rage') || fx.includes('gunshot')) return 'flinch';
  if (fx.includes('laugh') || fx.includes('rimshot')) return 'laugh';
  if (fx.includes('cricket') || fx.includes('meme') || fx.includes('scratch')) return 'awkward';
  return null;
}

/** What you set for a character in a scene: a face and arms held instead of the automatic ones. */
export interface ToonHold {
  readonly mood?: ToonMood | null;
  /** The arm on the picture's left and right. */
  readonly left?: ArmPose | null;
  readonly right?: ArmPose | null;
}

/** Ready-made arm poses, both arms (picture's left, right). */
export const ARM_POSES: readonly { id: string; label: string; left: ArmPose; right: ArmPose }[] = [
  { id: 'up', label: '🙌 Hands up', left: { up: 2.7, bend: 0.2 }, right: { up: 2.7, bend: 0.2 } },
  { id: 'wide', label: '🤗 Arms wide', left: { up: 1.65, bend: 0.25 }, right: { up: 1.65, bend: 0.25 } },
  { id: 'hips', label: '💁 Hands on hips', left: { up: 0.7, bend: -2.2 }, right: { up: 0.7, bend: -2.2 } },
  { id: 'point-right', label: '👉 Point right', left: { up: 0.1, bend: -0.12 }, right: { up: 1.55, bend: 0.05 } },
  { id: 'point-left', label: '👈 Point left', left: { up: 1.55, bend: 0.05 }, right: { up: 0.1, bend: -0.12 } },
  { id: 'head', label: '🤦 Hands on head', left: { up: 2.2, bend: -2.3 }, right: { up: 2.2, bend: -2.3 } },
  { id: 'belly', label: '🤣 Holding belly', left: { up: 0.3, bend: -1.7 }, right: { up: 0.3, bend: -1.7 } },
  { id: 'fist', label: '✊ Fist up (angry)', left: { up: 0.1, bend: -0.12 }, right: { up: 2.4, bend: 0.9 } },
];

/** A pose with what you set held over it. */
export function holdPose(p: ToonPose, hold: ToonHold | null | undefined): ToonPose {
  if (!hold) return p;
  const towardsRight = p.turn >= 0;
  return {
    ...p,
    lead: (towardsRight ? hold.right : hold.left) ?? p.lead,
    back: (towardsRight ? hold.left : hold.right) ?? p.back,
    mood: hold.mood ?? p.mood,
  };
}

const UPPER_ARM = 92;
const FOREARM = 82;

/**
 * The arm pose that puts the hand at a point (dx, dy) from the shoulder, in the toon's own picture
 * units; `side` is -1 for the arm on the picture's left, 1 its right. Out of reach, it points there.
 */
export function reachArm(dx: number, dy: number, side: number): ArmPose {
  const lx = dx * side;
  const d = Math.max(UPPER_ARM - FOREARM + 1, Math.min(UPPER_ARM + FOREARM - 0.5, Math.hypot(lx, dy)));
  const phi = Math.atan2(lx, dy);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (UPPER_ARM ** 2 + d ** 2 - FOREARM ** 2) / (2 * UPPER_ARM * d))));
  const up = phi + alpha;
  const ex = Math.sin(up) * UPPER_ARM;
  const ey = Math.cos(up) * UPPER_ARM;
  let bend = Math.atan2(Math.sin(phi) * d - ex, Math.cos(phi) * d - ey) - up;
  while (bend > Math.PI) bend -= Math.PI * 2;
  while (bend < -Math.PI) bend += Math.PI * 2;
  return { up, bend };
}

/** The arm that reaches a point of a toon's picture (TOON_W × TOON_H, as drawn on stage), on that side of it. */
export function armTowards(spec: ToonSpec, side: number, turn: number, x: number, y: number): ArmPose {
  const g = geometry(spec.role);
  // Undo the smaller build's scaling about the feet.
  const px = TOON_W / 2 + (x - TOON_W / 2) / g.s;
  const py = TOON_H - (TOON_H - y) / g.s;
  const sx = TOON_W / 2 + side * 84 * (1 - 0.1 * Math.min(1, Math.abs(turn)));
  return reachArm(px - sx, py - SHOULDER_Y, side);
}

const SHOULDER_Y = 282;

const mix = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({ up: a.up + (b.up - a.up) * k, bend: a.bend + (b.bend - a.bend) * k });

/**
 * A toon's pose from how it acts (cartoon-act.ts): the speaker gestures, makes the face of the
 * line and steps toward whom they talk to; the others turn to the speaker, breathe, and react to
 * the gags: a jump with hands up at a shock, a flinch at a crash, holding their belly laughing,
 * or a look straight at the camera in an awkward silence.
 */
export function toonPose(
  act: Pick<Acting, 'speaking' | 'turn' | 'gesture' | 'strength' | 'line'>,
  talking: boolean, shut: boolean, reaction: ToonReaction | null, t: number, seed: number,
): ToonPose {
  const breathe = Math.sin(t * 1.6 + seed) * 0.04;
  const idle: ArmPose = { up: HANG.up + breathe, bend: HANG.bend - breathe };
  const base: ToonPose = { ...TOON_REST, turn: act.turn, mouthOpen: talking, shut, lead: idle, back: idle };
  // Speaking, they act their line; a gesture still settling after their line gives way to a reaction.
  if (act.strength > 0 && (act.speaking || !reaction)) {
    const g = gestureArms(act.gesture, t, seed);
    return {
      ...base,
      lead: mix(idle, g.lead, act.strength),
      back: mix(idle, g.back, act.strength),
      head: g.head * act.strength,
      mood: toonMood(act.line?.line.emotion),
      forward: act.speaking ? act.strength : 0,
      gesture: act.gesture,
    };
  }
  const wobble = (amp: number, speed: number) => amp * Math.sin(t * speed + seed);
  switch (reaction) {
    case 'shock':
      return { ...base, shut: false, mood: 'shock', lead: { up: 1.0, bend: 1.3 + wobble(0.15, 20) }, back: { up: 1.0, bend: 1.3 + wobble(0.15, 20) }, hop: 0.03 };
    case 'flinch':
      return { ...base, shut: true, mood: 'shock', lead: { up: 0.55, bend: -2.3 }, back: { up: 0.55, bend: -2.3 }, head: -0.12 };
    case 'laugh':
      return { ...base, shut: false, mood: 'laugh', lead: { up: 0.3, bend: -1.7 + wobble(0.15, 14) }, back: { up: 0.3, bend: -1.7 + wobble(0.15, 14) }, head: wobble(0.08, 14), hop: Math.abs(wobble(0.012, 14)) };
    case 'awkward':
      return { ...base, turn: 0, mood: 'awkward' };
    default:
      return base;
  }
}

// ---- drawing

/** Draws a toon in a pose (or just with its mouth shut or open) on a TOON_W × TOON_H area. */
export function drawToon(ctx: CanvasRenderingContext2D, spec: ToonSpec, pose: ToonPose | boolean): void {
  const original: ToonPose = typeof pose === 'boolean' ? { ...TOON_REST, mouthOpen: pose } : pose;
  const view = original.yaw != null ? turnView(original.yaw) : null;
  const p = view ? { ...original, turn: view.turn } : original;
  const g = geometry(spec.role);
  ctx.save();
  // Smaller characters are drawn standing on the same floor.
  ctx.translate(TOON_W / 2, TOON_H);
  ctx.scale(g.s * (view?.width ?? 1), g.s);
  ctx.translate(-TOON_W / 2, -TOON_H);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  if (spec.role === 'tank') drawTank(ctx, spec, p);
  else drawPerson(ctx, spec, g, p);
  ctx.restore();
}

function shape(ctx: CanvasRenderingContext2D, fill: string, path: () => void): void {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

/** One arm from the shoulder: `up` swings it out from the side, `bend` folds the forearm (negative in, toward the chest). */
function drawArm(ctx: CanvasRenderingContext2D, spec: ToonSpec, side: number, arm: ArmPose, sx: number, sy: number, gesture?: string, isLead = false): void {
  const a1 = arm.up;
  const a2 = arm.up + arm.bend;
  const elbow = { x: sx + side * Math.sin(a1) * 92, y: sy + Math.cos(a1) * 92 };
  const hand = { x: elbow.x + side * Math.sin(a2) * 82, y: elbow.y + Math.cos(a2) * 82 };
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(elbow.x, elbow.y);
    ctx.lineTo(hand.x, hand.y);
  };
  ctx.lineWidth = 50;
  ctx.strokeStyle = INK;
  path();
  ctx.stroke();
  ctx.lineWidth = 38;
  ctx.strokeStyle = spec.role === 'monkey' ? spec.skin : spec.top;
  path();
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  shape(ctx, spec.role === 'monkey' ? MONKEY_FACE : spec.skin, () => ctx.arc(hand.x, hand.y, 25, 0, Math.PI * 2));
  if (spec.role === 'monkey') {
    // A snatched samosa in each hand.
    ctx.lineWidth = 5;
    shape(ctx, '#e0a030', () => {
      ctx.moveTo(hand.x - 30, hand.y + 22);
      ctx.lineTo(hand.x + 30, hand.y + 22);
      ctx.lineTo(hand.x + 4, hand.y - 34);
      ctx.closePath();
    });
    ctx.lineWidth = 6;
  }
  if (isLead) {
    const dir = side >= 0 ? 1 : -1;
    // 2D Bandook / Silver Revolver (+ bright muzzle flash & golden tracer when shoot-gun).
    const aiming = gesture === 'aim-gun' || gesture === 'shoot-gun' || gesture === 'check-gun';
    if (aiming || has(spec, 'gun')) {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.scale(dir, 1);
      // Checking the bullets, the revolver is held up with its barrel in the air so the cylinder faces the eyes.
      if (gesture === 'check-gun') ctx.rotate(-0.95);
      shape(ctx, '#6b3a19', () => ctx.roundRect(-8, -4, 18, 34, 5));
      shape(ctx, '#cbd5e1', () => ctx.roundRect(-4, -22, 68, 22, 4));
      shape(ctx, '#475569', () => ctx.roundRect(10, -18, 20, 16, 4));
      if (gesture === 'shoot-gun') {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(64, -12); ctx.lineTo(94, -30); ctx.lineTo(82, -12); ctx.lineTo(114, -12);
        ctx.lineTo(82, -4); ctx.lineTo(94, 14); ctx.lineTo(64, -6); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(92, -11); ctx.lineTo(220, -11); ctx.stroke();
      }
      ctx.restore();
    } else if (gesture === 'drink' || gesture === 'throw-bottle' || gesture === 'take-bottle') {
      // 2D Green Glass Liquor Bottle with yellow label.
      ctx.save();
      ctx.translate(hand.x, hand.y - 12);
      ctx.rotate(gesture === 'drink' ? -dir * 0.45 : gesture === 'take-bottle' ? dir * 0.18 : dir * 0.35);
      shape(ctx, '#16a34a', () => ctx.roundRect(-14, -36, 28, 54, 8));
      shape(ctx, '#16a34a', () => ctx.roundRect(-7, -62, 14, 28, 4));
      shape(ctx, '#fef08a', () => ctx.roundRect(-14, -18, 28, 18, 2));
      ctx.restore();
    } else if (gesture === 'blood-hand') {
      // 2D Stylized Crimson Hand Splash & Dripping Drops.
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(hand.x, hand.y, 18, 0, Math.PI * 2); ctx.fill();
      for (const [dx, dy] of [[-12, 26], [4, 38], [16, 22]]) {
        ctx.beginPath(); ctx.ellipse(hand.x + dx, hand.y + dy, 5, 10, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (has(spec, 'mic')) {
      // 2D Handheld News Microphone.
      ctx.save();
      ctx.translate(hand.x, hand.y - 10);
      shape(ctx, '#111827', () => ctx.roundRect(-6, -24, 12, 34, 4));
      shape(ctx, '#dc2626', () => ctx.roundRect(-12, -32, 24, 14, 4));
      shape(ctx, '#374151', () => ctx.arc(0, -40, 14, 0, Math.PI * 2));
      ctx.restore();
    }
  }
}

const THIGH = 125;
const CALF = 125;

/**
 * A running leg from the hip, jointed at the knee and ankle: the thigh swings forward and back
 * (`towards` is the way they run, `phase` the stride in radians); the knee folds most as the leg
 * swings through, so the foot kicks up behind, and straightens to land.
 */
export function runningLeg(hipX: number, hipY: number, towards: number, phase: number): { knee: { x: number; y: number }; foot: { x: number; y: number } } {
  const thigh = 0.75 * Math.sin(phase);
  const fold = 0.2 + 1.3 * Math.max(0, Math.cos(phase));
  const knee = { x: hipX + towards * Math.sin(thigh) * THIGH, y: hipY + Math.cos(thigh) * THIGH };
  const calf = thigh - fold;
  return { knee, foot: { x: knee.x + towards * Math.sin(calf) * CALF, y: knee.y + Math.cos(calf) * CALF } };
}

function drawRunningLeg(ctx: CanvasRenderingContext2D, spec: ToonSpec, hipX: number, towards: number, phase: number): void {
  const hipY = 450;
  const { knee, foot } = runningLeg(hipX, hipY, towards, phase);
  const leg = () => { ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(knee.x, knee.y); ctx.lineTo(foot.x, foot.y); ctx.stroke(); };
  ctx.lineWidth = 50; ctx.strokeStyle = INK; leg();
  ctx.lineWidth = 38; ctx.strokeStyle = spec.bottom; leg();
  ctx.lineWidth = 6; ctx.strokeStyle = INK;
  // The shoe tips down as the foot lifts behind.
  const tip = Math.max(0, Math.cos(phase)) * 0.5;
  shape(ctx, INK, () => ctx.ellipse(foot.x + towards * 12, foot.y, 42, 18, towards * tip, 0, Math.PI * 2));
}

function drawPerson(ctx: CanvasRenderingContext2D, spec: ToonSpec, g: ReturnType<typeof geometry>, p: ToonPose): void {
  const cx = TOON_W / 2;
  const { headR, headY } = g;
  const woman = spec.role === 'woman';
  const rear = p.yaw != null && turnView(p.yaw).rear;
  const f = Math.max(-1, Math.min(1, p.turn));
  const towards = f >= 0 ? 1 : -1;
  const turned = Math.abs(f) > 0.3;
  const shoulderY = SHOULDER_Y;
  // The arm on the side faced leads; turned away, the other one is behind the body.
  const arms = [{ side: towards, arm: p.lead, isLead: true }, { side: -towards, arm: p.back, isLead: false }];
  const drawArms = (which: typeof arms) => which.forEach((a) => drawArm(ctx, spec, a.side, a.arm, cx + a.side * 84 * (1 - 0.1 * Math.abs(f)), shoulderY, p.gesture, a.isLead));

  // 2D Wooden Camp Chair behind the character when seated (sit / drink / throw-bottle).
  const onChair = !p.vehicle && (p.gesture === 'sit' || p.gesture === 'drink' || p.gesture === 'throw-bottle' || p.gesture === 'take-bottle');
  if (onChair) {
    shape(ctx, '#8b4f26', () => ctx.roundRect(cx - 118, 250, 236, 240, 18)); // backrest
    shape(ctx, '#6b3b18', () => ctx.roundRect(cx - 130, 465, 260, 34, 10)); // seat
    for (const lx of [-106, 106]) {
      shape(ctx, '#3f2a1d', () => ctx.roundRect(cx + lx - 10, 496, 20, 208, 6)); // chair legs
      shape(ctx, '#9a5b2c', () => ctx.roundRect(cx + lx - 18, 392, 36, 22, 6)); // armrests
    }
  }

  // Long hair falls behind the head and shoulders (a man's long hair to the shoulders).
  if (woman) shape(ctx, spec.hair, () => ctx.roundRect(cx - headR * 1.05 - f * 10, headY - headR * 0.6, headR * 2.1, headR * 2.3, headR));
  else if (has(spec, 'longhair') && !has(spec, 'bald')) shape(ctx, spec.hair, () => ctx.roundRect(cx - headR * 1.1 - f * 10, headY - headR * 0.7, headR * 2.2, headR * 1.95, [headR, headR, headR * 0.45, headR * 0.45]));
  if (turned) drawArms(arms.slice(1));

  if (spec.role === 'monkey') {
    // A long curly tail, swishing out behind.
    const tail = () => {
      ctx.beginPath();
      ctx.moveTo(cx - towards * 40, 440);
      ctx.bezierCurveTo(cx - towards * 170, 470, cx - towards * 190, 300, cx - towards * 130, 270);
      ctx.bezierCurveTo(cx - towards * 95, 252, cx - towards * 80, 295, cx - towards * 112, 300);
    };
    ctx.lineWidth = 30;
    tail();
    ctx.stroke();
    ctx.lineWidth = 20;
    ctx.strokeStyle = spec.skin;
    tail();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
  }

  // The body narrows a little as it turns.
  ctx.save();
  ctx.translate(cx, 0);
  ctx.scale(1 - 0.1 * Math.abs(f), 1);
  ctx.translate(-cx, 0);
  if (p.vehicle || p.kick || p.stride != null) {
    for (const side of [-1, 1]) {
      if (p.stride != null && !p.vehicle && !p.kick) {
        drawRunningLeg(ctx, spec, cx + side * 34, towards, p.stride + (side < 0 ? Math.PI : 0));
        continue;
      }
      const kicking = side === towards ? (p.kick ?? 0) : 0;
      const pedalling = p.vehicle === 'bicycle' ? Math.sin((p.pedal ?? 0) + (side < 0 ? Math.PI : 0)) * 30 : 0;
      const kneeX = cx + side * 34 + towards * (p.vehicle ? 95 : kicking * 130);
      const kneeY = 560 - (p.vehicle ? 35 + pedalling : kicking * 125);
      const footX = kneeX + towards * (p.vehicle ? -35 : kicking * 110);
      const footY = p.vehicle ? 620 + pedalling : 698 - kicking * 180;
      ctx.lineWidth = 50; ctx.strokeStyle = INK;
      const leg = () => { ctx.beginPath(); ctx.moveTo(cx + side * 34, 450); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke(); };
      leg(); ctx.lineWidth = 38; ctx.strokeStyle = spec.bottom; leg();
      ctx.lineWidth = 6; ctx.strokeStyle = INK;
      shape(ctx, INK, () => ctx.ellipse(footX + towards * 12, footY, 42, 18, 0, 0, Math.PI * 2));
    }
  } else if (has(spec, 'lungi')) {
    // A lungi wrapped to the shins, a fold down the front, bare calves below.
    for (const side of [-1, 1]) shape(ctx, spec.skin, () => ctx.roundRect(cx + side * 36 - 18, 600, 36, 92, 12));
    shape(ctx, spec.bottom, () => {
      ctx.moveTo(cx - 74, 450);
      ctx.lineTo(cx + 74, 450);
      ctx.lineTo(cx + 92, 640);
      ctx.lineTo(cx - 92, 640);
      ctx.closePath();
    });
    ctx.beginPath();
    ctx.moveTo(cx + 20 + f * 20, 455);
    ctx.lineTo(cx + 46 + f * 20, 636);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 622);
    ctx.lineTo(cx + 88, 622);
    ctx.stroke();
    ctx.restore();
  } else if (woman) {
    shape(ctx, spec.bottom, () => {
      ctx.moveTo(cx - 70, 450);
      ctx.lineTo(cx + 70, 450);
      ctx.lineTo(cx + 105, 690);
      ctx.lineTo(cx - 105, 690);
      ctx.closePath();
    });
  } else {
    for (const side of [-1, 1]) shape(ctx, spec.bottom, () => ctx.roundRect(cx + side * 34 - 26, 450, 52, 235, 14));
  }
  // Shoes point the way they face.
  if (!p.vehicle && !p.kick && p.stride == null) for (const side of [-1, 1]) shape(ctx, INK, () => ctx.ellipse(cx + side * 40 + f * 14, 698, 44, 18, 0, 0, Math.PI * 2));
  shape(ctx, spec.top, () => ctx.roundRect(cx - 92, 250, 184, spec.role === 'elder' ? 225 : 215, [60, 60, 22, 22]));
  if (!rear && spec.inner && spec.role !== 'monkey') {
    // An open shirt shows the vest (or the chest) in a deep V; a vest under a buttoned shirt shows at the collar.
    const open = has(spec, 'openshirt');
    const ox = cx + f * 24;
    shape(ctx, spec.inner, () => {
      ctx.moveTo(ox - (open ? 52 : 30), 254);
      ctx.lineTo(ox + (open ? 52 : 30), 254);
      ctx.lineTo(ox, open ? 440 : 300);
      ctx.closePath();
    });
    if (open) {
      for (const side of [-1, 1]) shape(ctx, spec.top, () => {
        ctx.moveTo(ox + side * 52, 254);
        ctx.lineTo(ox + side * 74, 262);
        ctx.lineTo(ox + side * 16, 400);
        ctx.closePath();
      });
    }
  }
  if (!rear && has(spec, 'chain')) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx + f * 24, 236, 58, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx + f * 24, 296, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (spec.role === 'elder' && !rear) {
    ctx.beginPath();
    ctx.moveTo(cx + f * 30, 265);
    ctx.lineTo(cx + f * 30, 360);
    ctx.stroke();
  }
  if (spec.role === 'king') {
    shape(ctx, '#3f2d1c', () => ctx.rect(cx - 92, 430, 184, 22));
    if (!rear) shape(ctx, '#facc15', () => ctx.arc(cx - 45 + f * 40, 310, 14, 0, Math.PI * 2));
  }
  if (spec.role === 'monkey' && !rear) shape(ctx, MONKEY_FACE, () => ctx.ellipse(cx + f * 20, 380, 58, 70, 0, 0, Math.PI * 2));
  if (woman && has(spec, 'saree')) {
    // The pallu over the shoulder, in the saree's colour with a gold border.
    shape(ctx, spec.bottom, () => {
      ctx.moveTo(cx - 92, 262);
      ctx.lineTo(cx - 40, 248);
      ctx.lineTo(cx + 100, 520);
      ctx.lineTo(cx + 50, 560);
      ctx.closePath();
    });
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 40, 252);
    ctx.lineTo(cx + 98, 516);
    ctx.stroke();
    ctx.restore();
  } else if (woman) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    shape(ctx, '#facc15', () => {
      ctx.moveTo(cx - 92, 268);
      ctx.lineTo(cx - 50, 250);
      ctx.lineTo(cx + 92, 430);
      ctx.lineTo(cx + 60, 455);
      ctx.closePath();
    });
    ctx.restore();
  }
  ctx.restore();
  // 2D Shoulder-Mounted TV Camera for cameramen ('camera' extra).
  if (has(spec, 'camera')) {
    ctx.save();
    ctx.translate(cx + towards * 76, 236);
    ctx.scale(towards, 1);
    shape(ctx, '#1e293b', () => ctx.roundRect(-42, -32, 86, 56, 10));
    shape(ctx, '#0f172a', () => ctx.roundRect(42, -24, 34, 40, 6));
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(28, -18, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawArms(turned ? arms.slice(0, 1) : arms);

  // Neck, then the head, tilted about the neck.
  shape(ctx, spec.skin, () => ctx.rect(cx - 22, headY + headR * 0.8, 44, 40));
  ctx.save();
  ctx.translate(cx, headY + headR * 0.9);
  ctx.rotate(p.head);
  ctx.translate(-cx, -(headY + headR * 0.9));
  drawHead(ctx, spec, g, p, cx, f);
  // 2D Blue Cartoon Sweat Drops when cowering or shocked!
  if (p.gesture === 'cower' || p.mood === 'shock') {
    for (const [dx, dy] of [[-headR - 22, headY - 38], [headR + 22, headY - 26]]) {
      shape(ctx, '#38bdf8', () => {
        ctx.moveTo(cx + dx, dy - 16);
        ctx.quadraticCurveTo(cx + dx + 12, dy + 6, cx + dx, dy + 14);
        ctx.quadraticCurveTo(cx + dx - 12, dy + 6, cx + dx, dy - 16);
        ctx.closePath();
      });
    }
  }
  ctx.restore();
}

function drawHead(ctx: CanvasRenderingContext2D, spec: ToonSpec, g: ReturnType<typeof geometry>, p: ToonPose, cx: number, f: number): void {
  const { headR, headY, eyeR } = g;
  const towards = Math.sign(f);
  // Turned, the face slides toward that side and the ear there goes out of sight.
  const fx = f * headR * 0.3;
  const monkey = spec.role === 'monkey';
  for (const side of [-1, 1]) {
    if (side === towards && Math.abs(f) > 0.45) continue;
    const ex = cx + side * headR * (monkey ? 1.05 : 0.98) - f * headR * 0.22;
    // A monkey's big round ears, tan inside.
    if (monkey) {
      shape(ctx, spec.skin, () => ctx.arc(ex, headY - 4, 38, 0, Math.PI * 2));
      shape(ctx, MONKEY_FACE, () => ctx.arc(ex, headY - 4, 22, 0, Math.PI * 2));
    } else shape(ctx, spec.skin, () => ctx.ellipse(ex, headY + 6, 14, 20, 0, 0, Math.PI * 2));
  }
  if (has(spec, 'pigtails')) {
    for (const side of [-1, 1]) shape(ctx, spec.hair, () => ctx.ellipse(cx + side * headR * 1.15, headY + headR * 0.1, headR * 0.28, headR * 0.5, side * 0.4, 0, Math.PI * 2));
  }
  shape(ctx, spec.skin, () => ctx.ellipse(cx, headY, headR * 0.95, headR, 0, 0, Math.PI * 2));
  if (p.yaw != null && turnView(p.yaw).rear) {
    if (!monkey && !has(spec, 'bald')) {
      shape(ctx, spec.hair, () => ctx.ellipse(cx, headY, headR * 0.95, headR, 0, 0, Math.PI * 2));
    }
    drawHair(ctx, spec, cx - f * headR * 0.08, headY, headR);
    return;
  }
  if (monkey) {
    // The monkey face: a tan mask round the eyes and a big muzzle.
    ctx.save();
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) shape(ctx, MONKEY_FACE, () => ctx.arc(cx + fx + side * g.eyeGap, headY - headR * 0.1, headR * 0.36, 0, Math.PI * 2));
    ctx.strokeStyle = MONKEY_FACE;
    ctx.beginPath();
    ctx.rect(cx + fx - g.eyeGap, headY - headR * 0.3, g.eyeGap * 2, headR * 0.4);
    ctx.fillStyle = MONKEY_FACE;
    ctx.fill();
    ctx.strokeStyle = INK;
    shape(ctx, MONKEY_FACE, () => ctx.ellipse(cx + f * headR * 0.3, headY + headR * 0.42, headR * 0.58, headR * 0.42, 0, 0, Math.PI * 2));
    ctx.restore();
  }
  if (p.mood === 'angry') {
    // Red in the face.
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(cx, headY + headR * 0.15, headR * 0.9, headR * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (has(spec, 'stubble') && !has(spec, 'beard')) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = spec.hair;
    ctx.beginPath();
    ctx.moveTo(cx - headR * 0.88, headY + headR * 0.1);
    ctx.quadraticCurveTo(cx - headR * 0.6, headY + headR * 1.05, cx + f * headR * 0.2, headY + headR * 1.02);
    ctx.quadraticCurveTo(cx + headR * 0.6, headY + headR * 1.05, cx + headR * 0.88, headY + headR * 0.1);
    ctx.quadraticCurveTo(cx, headY + headR * 0.6, cx - headR * 0.88, headY + headR * 0.1);
    ctx.fill();
    ctx.restore();
  }
  if (has(spec, 'beard')) {
    shape(ctx, spec.hair, () => {
      ctx.moveTo(cx - headR * 0.9, headY + headR * 0.05);
      ctx.quadraticCurveTo(cx - headR * 0.7, headY + headR * 1.35, cx + f * headR * 0.2, headY + headR * 1.4);
      ctx.quadraticCurveTo(cx + headR * 0.7, headY + headR * 1.35, cx + headR * 0.9, headY + headR * 0.05);
      ctx.quadraticCurveTo(cx, headY + headR * 0.55, cx - headR * 0.9, headY + headR * 0.05);
    });
  }
  drawHair(ctx, spec, cx - f * headR * 0.08, headY, headR);

  const eyeY = headY - headR * 0.08;
  const big = p.mood === 'shock' ? 1.5 : p.mood === 'surprised' ? 1.3 : 1;
  for (const side of [-1, 1]) {
    // The eye on the far side of the turn is seen edge-on, narrower.
    const narrow = side === towards ? 1 - 0.3 * Math.abs(f) : 1;
    const ex = cx + fx + side * g.eyeGap * (1 - 0.15 * Math.abs(f));
    const rx = eyeR * narrow * big;
    const ry = eyeR * 1.2 * big;
    ctx.lineWidth = 4;
    if (p.mood === 'laugh' || p.shut) {
      // Shut: a line, or happy upturned arcs while laughing.
      ctx.beginPath();
      if (p.mood === 'laugh') ctx.arc(ex, eyeY + 4, rx, Math.PI * 1.1, Math.PI * 1.9);
      else {
        ctx.moveTo(ex - rx, eyeY + 2);
        ctx.lineTo(ex + rx, eyeY + 2);
      }
      ctx.lineWidth = 6;
      ctx.stroke();
    } else {
      shape(ctx, '#ffffff', () => ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2));
      // The pupils look where they face (straight out in an awkward moment).
      const pr = eyeR * (big > 1 ? 0.35 : 0.5);
      const px = ex + f * eyeR * 0.5 * narrow;
      ctx.beginPath();
      ctx.fillStyle = INK;
      ctx.arc(px, eyeY + 3, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = '#ffffff';
      ctx.arc(px + 4, eyeY - 2, eyeR * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brows: down at the middle when angry, up there when sad, raised high in surprise.
    const tilt = p.mood === 'angry' ? 10 : p.mood === 'sad' || p.mood === 'awkward' ? -9 : 0;
    const raise = big > 1 ? 14 : 0;
    const by = eyeY - eyeR * 1.7 - raise;
    ctx.lineWidth = spec.role === 'elder' || spec.role === 'king' ? 9 : 6;
    ctx.strokeStyle = spec.role === 'elder' ? '#9ca3af' : INK;
    ctx.beginPath();
    ctx.moveTo(ex - side * eyeR * narrow, by + tilt);
    ctx.lineTo(ex + side * eyeR * narrow, by - tilt * 0.4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.globalAlpha = p.mood === 'laugh' || p.mood === 'angry' ? 0.6 : 0.35;
    ctx.beginPath();
    ctx.fillStyle = '#f87171';
    ctx.arc(ex + side * 10, headY + headR * 0.3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (spec.role === 'elder' || has(spec, 'glasses')) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR * 1.5 * narrow, eyeR * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 6;
    }
    if (p.mood === 'laugh') {
      // Tears of laughter.
      shape(ctx, '#7dd3fc', () => ctx.ellipse(ex + side * eyeR * 1.3, eyeY + eyeR * 1.4, 7, 12, 0, 0, Math.PI * 2));
    }
  }
  if (has(spec, 'unibrow')) {
    const gap = g.eyeGap * (1 - 0.15 * Math.abs(f));
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx + fx - gap - eyeR, eyeY - eyeR * 1.7);
    ctx.quadraticCurveTo(cx + fx, eyeY - eyeR * 1.4 + (p.mood === 'angry' ? 14 : 0), cx + fx + gap + eyeR, eyeY - eyeR * 1.7);
    ctx.stroke();
    ctx.lineWidth = 6;
  }
  if (p.mood === 'angry') {
    // A throbbing vein on the forehead.
    const vx = cx + fx + headR * 0.42;
    const vy = headY - headR * 0.55;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.moveTo(vx + a * 5, vy + b * 5);
      ctx.quadraticCurveTo(vx + a * 9, vy + b * 9, vx + a * 16, vy + b * 6);
    }
    ctx.stroke();
    ctx.strokeStyle = INK;
  }
  if (spec.role === 'elder' || has(spec, 'glasses')) {
    const gap = g.eyeGap * (1 - 0.15 * Math.abs(f));
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + fx - gap + eyeR * 1.5, eyeY);
    ctx.lineTo(cx + fx + gap - eyeR * 1.5, eyeY);
    ctx.stroke();
    ctx.lineWidth = 6;
  }
  // A big comic nose, pointing the way they face (a monkey's: two nostrils on the muzzle).
  ctx.lineWidth = 5;
  if (monkey) {
    ctx.fillStyle = '#5b3415';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + f * headR * 0.36 + side * 11, headY + headR * 0.22, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else shape(ctx, spec.skin, () => ctx.ellipse(cx + f * headR * 0.42, headY + headR * 0.16, headR * 0.17, headR * 0.14, 0, 0, Math.PI * 2));
  ctx.lineWidth = 6;
  if (spec.role === 'woman') {
    ctx.beginPath();
    ctx.fillStyle = '#dc2626';
    ctx.arc(cx + fx, headY - headR * 0.52, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (has(spec, 'tilak')) {
    ctx.save();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx + fx, headY - headR * 0.68);
    ctx.lineTo(cx + fx, headY - headR * 0.4);
    ctx.stroke();
    ctx.restore();
  }
  if (has(spec, 'shades')) {
    // Dark sunglasses over the eyes, with a shine.
    const gap = g.eyeGap * (1 - 0.15 * Math.abs(f));
    const eyeY = headY - headR * 0.08;
    for (const side of [-1, 1]) {
      shape(ctx, '#0f172a', () => ctx.roundRect(cx + fx + side * gap - eyeR * 1.55, eyeY - eyeR * 1.1, eyeR * 3.1, eyeR * 2.1, eyeR * 0.7));
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx + fx + side * gap - eyeR * 0.6, eyeY - eyeR * 0.45, eyeR * 0.5, eyeR * 0.18, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + fx - gap + eyeR * 1.5, eyeY - eyeR * 0.5);
    ctx.lineTo(cx + fx + gap - eyeR * 1.5, eyeY - eyeR * 0.5);
    ctx.stroke();
  }

  const mx = cx + f * headR * 0.32;
  const mouthY = headY + headR * 0.48;
  if (p.mouth && p.mouth !== 'X') {
    drawMouthShape(ctx, p.mouth, mx, mouthY, headR, p.mood);
  } else if (p.mouthOpen || p.mood === 'laugh') {
    const wide = p.mood === 'laugh' ? 1.3 : p.mood === 'angry' ? 1.15 : 1;
    shape(ctx, '#7f1d1d', () => ctx.ellipse(mx, mouthY + 4, headR * 0.3 * wide, headR * 0.22 * wide, 0, 0, Math.PI * 2));
    ctx.beginPath();
    ctx.fillStyle = '#f87171';
    ctx.ellipse(mx, mouthY + headR * 0.12 * wide, headR * 0.16, headR * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.mood === 'shock') {
    shape(ctx, '#7f1d1d', () => ctx.ellipse(mx, mouthY + 4, headR * 0.12, headR * 0.17, 0, 0, Math.PI * 2));
  } else {
    ctx.beginPath();
    if (p.mood === 'sad') ctx.arc(mx, mouthY + headR * 0.2, headR * 0.22, Math.PI * 1.2, Math.PI * 1.8);
    else if (p.mood === 'angry') {
      ctx.moveTo(mx - headR * 0.22, mouthY + 4);
      ctx.lineTo(mx + headR * 0.22, mouthY + 4);
    } else if (p.mood === 'awkward') {
      // A wobbly, uneasy line.
      ctx.moveTo(mx - headR * 0.24, mouthY + 4);
      for (let i = 1; i <= 4; i++) ctx.lineTo(mx - headR * 0.24 + i * headR * 0.12, mouthY + 4 + (i % 2 ? -5 : 5));
    } else ctx.arc(mx, mouthY - headR * 0.12, headR * (p.mood === 'happy' ? 0.32 : 0.26), Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }
  if (has(spec, 'teeth')) {
    // Two buck teeth over the lip.
    const open = p.mouth ? p.mouth !== 'X' && p.mouth !== 'A' : p.mouthOpen;
    const ty = open || p.mood === 'laugh' ? mouthY - headR * 0.12 : mouthY - 2;
    for (const side of [-1, 1]) shape(ctx, '#ffffff', () => ctx.roundRect(mx + (side < 0 ? -15 : 1), ty, 14, 18, 3));
  }
  if (spec.role === 'elder' || spec.role === 'king' || has(spec, 'moustache')) {
    shape(ctx, spec.role === 'elder' ? '#f3f4f6' : INK, () => {
      ctx.ellipse(mx - 24, mouthY - headR * 0.16, 28, 11, -0.2, 0, Math.PI * 2);
      ctx.moveTo(mx + 52, mouthY - headR * 0.16);
      ctx.ellipse(mx + 24, mouthY - headR * 0.16, 28, 11, 0.2, 0, Math.PI * 2);
    });
  }
  if (p.mood === 'awkward' || p.mood === 'shock') {
    // A drop of sweat.
    const sx = cx - (towards || 1) * headR * 0.75;
    shape(ctx, '#7dd3fc', () => {
      ctx.moveTo(sx, headY - headR * 0.55);
      ctx.quadraticCurveTo(sx + 16, headY - headR * 0.25, sx, headY - headR * 0.2);
      ctx.quadraticCurveTo(sx - 16, headY - headR * 0.25, sx, headY - headR * 0.55);
    });
  }
  if (p.mood === 'angry') {
    // Steam out of the ears.
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#9ca3af';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        shape(ctx, '#f3f4f6', () => ctx.arc(cx + side * (headR * 1.1 + i * 16), headY - i * 22, 12 + i * 4, 0, Math.PI * 2));
      }
    }
    ctx.restore();
  }
}

const MOUTH_INSIDE = '#7f1d1d';
const TONGUE = '#f87171';

/**
 * A drawn mouth shape (lip-sync.ts), swapped whole from sound to sound as cutout cartoons do. The
 * face's mood still shows: wider when happy or laughing, both rows of teeth bared when angry.
 */
function drawMouthShape(ctx: CanvasRenderingContext2D, m: MouthShape, mx: number, my: number, R: number, mood: ToonMood): void {
  const w = mood === 'laugh' ? 1.3 : mood === 'angry' ? 1.15 : mood === 'happy' ? 1.1 : 1;
  const y = my + 4;
  ctx.save();
  if (m === 'A') {
    // Lips pressed together, curving with the mood; filled so they read on a beard too.
    const curve = mood === 'happy' || mood === 'laugh' ? 9 : mood === 'sad' ? -7 : mood === 'angry' ? -2 : 3;
    const half = R * 0.24 * w;
    shape(ctx, '#be123c', () => {
      ctx.moveTo(mx - half, y);
      ctx.quadraticCurveTo(mx, y + curve - R * 0.09, mx + half, y);
      ctx.quadraticCurveTo(mx, y + curve + R * 0.09, mx - half, y);
    });
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx - half, y);
    ctx.quadraticCurveTo(mx, y + curve, mx + half, y);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (m === 'X') {
    ctx.restore();
    return;
  }
  if (m === 'F') {
    // Puckered lips round a small hole.
    shape(ctx, '#be123c', () => ctx.ellipse(mx, y, R * 0.15, R * 0.16, 0, 0, Math.PI * 2));
    shape(ctx, MOUTH_INSIDE, () => ctx.ellipse(mx, y, R * 0.06, R * 0.08, 0, 0, Math.PI * 2));
    ctx.restore();
    return;
  }
  const box = {
    B: { rx: 0.25, ry: 0.08, dy: 0, round: false },
    G: { rx: 0.26, ry: 0.075, dy: 0, round: false },
    C: { rx: 0.28, ry: 0.18, dy: 0, round: true },
    D: { rx: 0.32, ry: 0.3, dy: 0.05, round: true },
    E: { rx: 0.2, ry: 0.22, dy: 0.02, round: true },
    H: { rx: 0.27, ry: 0.2, dy: 0.01, round: true },
  }[m];
  const rx = R * box.rx * w;
  const ry = R * box.ry * (mood === 'laugh' ? 1.15 : 1);
  const cy = y + R * box.dy;
  const outline = () => {
    ctx.beginPath();
    if (box.round) ctx.ellipse(mx, cy, rx, ry, 0, 0, Math.PI * 2);
    else ctx.roundRect(mx - rx, cy - ry, rx * 2, ry * 2, ry * 0.9);
  };
  outline();
  ctx.fillStyle = MOUTH_INSIDE;
  ctx.fill();
  ctx.save();
  outline();
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  const top = cy - ry;
  const h = ry * 2;
  // Teeth together for B; the top teeth biting the lower lip for G; else a strip of top teeth.
  const upper = m === 'B' ? h : m === 'G' ? h * 0.6 : m === 'E' ? h * 0.2 : h * 0.28;
  ctx.fillRect(mx - rx, top, rx * 2, upper);
  if (mood === 'angry' && m !== 'B' && m !== 'G') ctx.fillRect(mx - rx, top + h * 0.74, rx * 2, h * 0.26);
  if (m === 'B') {
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - rx, cy);
    ctx.lineTo(mx + rx, cy);
    ctx.stroke();
  } else if (m === 'G') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(mx, top + h * 1.05, rx * 0.95, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The tongue: low in the mouth, or up behind the top teeth for an L.
    ctx.fillStyle = TONGUE;
    ctx.beginPath();
    if (m === 'H') ctx.ellipse(mx, top + h * 0.38, rx * 0.5, h * 0.2, 0, 0, Math.PI * 2);
    else ctx.ellipse(mx, top + h * 0.92, rx * 0.6, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  outline();
  ctx.stroke();
  ctx.restore();
}

function drawHair(ctx: CanvasRenderingContext2D, spec: ToonSpec, cx: number, headY: number, headR: number): void {
  if (has(spec, 'cap') && spec.role !== 'king') {
    // A cricket cap with its peak to the front.
    shape(ctx, '#2563eb', () => ctx.ellipse(cx, headY - headR * 0.55, headR * 0.98, headR * 0.6, 0, Math.PI, Math.PI * 2));
    shape(ctx, '#1e40af', () => ctx.ellipse(cx + headR * 0.35, headY - headR * 0.55, headR * 0.75, headR * 0.12, 0, 0, Math.PI * 2));
    return;
  }
  if (has(spec, 'bald')) {
    for (const side of [-1, 1]) shape(ctx, spec.hair, () => ctx.ellipse(cx + side * headR * 0.85, headY - headR * 0.25, headR * 0.22, headR * 0.35, 0, 0, Math.PI * 2));
    // A shine on the bald top.
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - headR * 0.3, headY - headR * 0.7, headR * 0.18, headR * 0.08, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (has(spec, 'longhair')) {
    // Long hair: a full top swept back, falling past the ears.
    shape(ctx, spec.hair, () => {
      ctx.moveTo(cx - headR * 1.02, headY + headR * 0.35);
      ctx.quadraticCurveTo(cx - headR * 1.15, headY - headR * 1.25, cx + headR * 0.1, headY - headR * 1.12);
      ctx.quadraticCurveTo(cx + headR * 1.2, headY - headR * 1.05, cx + headR * 1.02, headY + headR * 0.35);
      ctx.quadraticCurveTo(cx + headR * 0.8, headY - headR * 0.35, cx + headR * 0.1, headY - headR * 0.55);
      ctx.quadraticCurveTo(cx - headR * 0.75, headY - headR * 0.4, cx - headR * 1.02, headY + headR * 0.35);
      ctx.closePath();
    });
    return;
  }
  if (has(spec, 'curly')) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.02 + (i / 8) * 0.96);
      shape(ctx, spec.hair, () => ctx.arc(cx + Math.cos(a) * headR * 0.95, headY - headR * 0.2 + Math.sin(a) * headR * 0.95, headR * 0.26, 0, Math.PI * 2));
    }
    return;
  }
  switch (spec.role) {
    case 'elder':
      // Bald on top, white tufts over the ears.
      for (const side of [-1, 1]) shape(ctx, spec.hair, () => ctx.ellipse(cx + side * headR * 0.85, headY - headR * 0.25, headR * 0.22, headR * 0.35, 0, 0, Math.PI * 2));
      return;
    case 'king':
      // A peaked cap.
      shape(ctx, '#4b5320', () => ctx.roundRect(cx - headR * 0.95, headY - headR * 1.15, headR * 1.9, headR * 0.6, [headR * 0.5, headR * 0.5, 4, 4]));
      shape(ctx, INK, () => ctx.ellipse(cx, headY - headR * 0.55, headR * 1.05, headR * 0.14, 0, 0, Math.PI * 2));
      shape(ctx, '#facc15', () => ctx.arc(cx, headY - headR * 0.85, headR * 0.12, 0, Math.PI * 2));
      return;
    case 'woman':
      shape(ctx, spec.hair, () => ctx.ellipse(cx, headY - headR * 0.62, headR * 0.98, headR * 0.5, 0, Math.PI, Math.PI * 2));
      shape(ctx, spec.hair, () => ctx.arc(cx, headY - headR * 1.12, headR * 0.3, 0, Math.PI * 2));
      return;
    case 'monkey':
      // A cheeky tuft on top.
      shape(ctx, spec.hair, () => {
        ctx.moveTo(cx - headR * 0.3, headY - headR * 0.9);
        ctx.lineTo(cx - headR * 0.15, headY - headR * 1.3);
        ctx.lineTo(cx, headY - headR * 0.98);
        ctx.lineTo(cx + headR * 0.18, headY - headR * 1.35);
        ctx.lineTo(cx + headR * 0.32, headY - headR * 0.9);
        ctx.closePath();
      });
      return;
    default: {
      // Spiky hair.
      shape(ctx, spec.hair, () => {
        const spikes = spec.role === 'child' ? 5 : 7;
        ctx.moveTo(cx - headR * 0.98, headY - headR * 0.2);
        for (let i = 0; i <= spikes; i++) {
          const a = Math.PI + (i / spikes) * Math.PI;
          const tip = i % 2 === 0 ? 1.35 : 1.0;
          ctx.lineTo(cx + Math.cos(a) * headR * tip, headY - headR * 0.25 + Math.sin(a) * headR * tip);
        }
        ctx.lineTo(cx + headR * 0.98, headY - headR * 0.2);
        ctx.quadraticCurveTo(cx, headY - headR * 0.55, cx - headR * 0.98, headY - headR * 0.2);
        ctx.closePath();
      });
    }
  }
}

function drawTank(ctx: CanvasRenderingContext2D, spec: ToonSpec, p: ToonPose): void {
  const cx = TOON_W / 2;
  const f = Math.max(-1, Math.min(1, p.turn));
  shape(ctx, '#374151', () => ctx.roundRect(cx - 170, 590, 340, 110, 55));
  for (let i = 0; i < 5; i++) shape(ctx, '#9ca3af', () => ctx.arc(cx - 128 + i * 64, 645, 24, 0, Math.PI * 2));
  shape(ctx, spec.top, () => ctx.roundRect(cx - 160, 480, 320, 120, 30));
  shape(ctx, spec.top, () => ctx.roundRect(cx - 95, 330, 190, 160, [90, 90, 20, 20]));
  // The gun points at whom it talks to.
  const gun = f < -0.3 ? -1 : 1;
  shape(ctx, spec.top, () => ctx.roundRect(gun > 0 ? cx + 80 : cx - 200, 380, 120, 34, 10));
  if (p.yaw != null && turnView(p.yaw).rear) {
    for (let y = 510; y < 565; y += 18) shape(ctx, INK, () => ctx.rect(cx - 60, y, 120, 6));
    return;
  }
  for (const side of [-1, 1]) {
    ctx.lineWidth = 4;
    const big = p.mood === 'shock' ? 1.25 : 1;
    if (p.shut) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 38 - 24, 402);
      ctx.lineTo(cx + side * 38 + 24, 402);
      ctx.lineWidth = 6;
      ctx.stroke();
      continue;
    }
    shape(ctx, '#ffffff', () => ctx.ellipse(cx + side * 38, 400, 26 * big, 32 * big, 0, 0, Math.PI * 2));
    ctx.beginPath();
    ctx.fillStyle = INK;
    ctx.arc(cx + side * 38 + f * 12, 405, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 6;
  if (p.mouthOpen || p.mood === 'laugh' || p.mood === 'shock') shape(ctx, '#7f1d1d', () => ctx.ellipse(cx, 455, 32, 18, 0, 0, Math.PI * 2));
  else {
    ctx.beginPath();
    ctx.arc(cx, 440, 26, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }
}

// ---- places

export type PlaceKind =
  | 'kitchen' | 'living' | 'park' | 'classroom' | 'street' | 'office'
  | 'campfire' | 'party' | 'showroom' | 'jungle' | 'checkpost' | 'road';

/** Every drawn place, in the order the script guide lists them. */
export const PLACE_KINDS: readonly PlaceKind[] = [
  'kitchen', 'living', 'park', 'classroom', 'street', 'office', 'campfire', 'party', 'showroom', 'jungle', 'checkpost', 'road',
];

// The more specific places come first: a "car showroom" is not a street shop, a "jungle campfire" is a campfire.
const PLACES: readonly [PlaceKind, RegExp][] = [
  ['campfire', /campfire|camp fire|bonfire|alaav|alav|अलाव|fireside/i],
  ['checkpost', /check ?post|checkpoint|naka|barrier|toll|नाका|चेकपोस्ट/i],
  ['road', /forest road|jungle road|highway|convoy|on the road|road chase|हाईवे|सड़क पर/i],
  ['showroom', /showroom|show room|dealership|car shop|car dealer|garage|शोरूम|गैराज/i],
  ['party', /party|dinner|feast|dawat|banquet|celebration|hotel|restaurant|dhaba|\bbar\b|club|पार्टी|दावत|होटल|ढाबा|जश्न/i],
  ['jungle', /jungle|forest|clearing|village|gaon|gaanv|woods|जंगल|गाँव|गांव/i],
  ['kitchen', /kitchen|rasoi|रसोई|किचन/i],
  ['classroom', /class|school|teacher|स्कूल|क्लास|कक्षा/i],
  ['park', /park|garden|field|outdoor|पार्क|बगीचा|मैदान/i],
  ['street', /street|road|market|bazaar|gali|mohalla|shop|stall|chai|tapri|gate|गली|मोहल्ला|बाज़ार|बाजार|दुकान|टपरी|सड़क/i],
  ['office', /office|court|clinic|doctor|hospital|bank|police|station|barber|salon|ऑफिस|कोर्ट|क्लिनिक|अस्पताल|थाना/i],
  ['living', /room|home|house|hall|bedroom|ghar|घर|कमरा/i],
];

/** The drawn place for where a scene happens; null when the words fit none (the drawn room is used). */
export function placeKind(where: string | null | undefined): PlaceKind | null {
  for (const [kind, re] of PLACES) if (re.test(where ?? '')) return kind;
  return null;
}

/** Draws a place to fill a W × H frame; the floor or ground starts at about two thirds down. */
export function drawPlace(ctx: CanvasRenderingContext2D, kind: PlaceKind, W: number, H: number, night = false): void {
  const floorY = H * 0.66;
  if (kind === 'campfire' || kind === 'party' || kind === 'showroom' || kind === 'jungle' || kind === 'checkpost' || kind === 'road') {
    drawMorePlace(ctx, kind, W, H, floorY, night);
    return;
  }
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, W * 0.003);
  const box = (fill: string, x: number, y: number, w: number, h: number, r = 0) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  const outdoors = kind === 'park' || kind === 'street';
  if (outdoors) {
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, kind === 'park' ? '#60a5fa' : '#93c5fd');
    sky.addColorStop(1, '#dbeafe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, floorY);
    ctx.beginPath();
    ctx.fillStyle = '#fde047';
    ctx.arc(W * 0.85, H * 0.14, Math.min(W, H) * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const [x, y, r] of [[0.18, 0.12, 0.05], [0.24, 0.1, 0.06], [0.3, 0.13, 0.045], [0.6, 0.2, 0.04], [0.65, 0.18, 0.05]]) {
      ctx.beginPath();
      ctx.arc(W * x, H * y, Math.min(W, H) * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const wall = { kitchen: '#fef3c7', living: '#fde2e4', classroom: '#e0f2fe', office: '#e5e7eb' }[kind];
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, floorY);
  }

  switch (kind) {
    case 'kitchen': {
      ctx.strokeStyle = 'rgba(31,41,55,0.12)';
      const tile = W * 0.04;
      for (let y = H * 0.28; y < floorY; y += tile) for (let x = 0; x < W; x += tile) ctx.strokeRect(x, y, tile, tile);
      ctx.strokeStyle = INK;
      box('#b45309', W * 0.05, H * 0.08, W * 0.4, H * 0.16, 6);
      box('#b45309', W * 0.55, H * 0.08, W * 0.4, H * 0.16, 6);
      box('#92400e', 0, H * 0.5, W, H * 0.06);
      box('#d97706', 0, H * 0.56, W, floorY - H * 0.56);
      box('#4b5563', W * 0.62, H * 0.44, W * 0.2, H * 0.06, 4);
      for (const x of [0.67, 0.77]) {
        ctx.beginPath();
        ctx.fillStyle = '#111827';
        ctx.ellipse(W * x, H * 0.47, W * 0.03, H * 0.012, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      box('#9ca3af', W * 0.12, H * 0.42, W * 0.14, H * 0.08, 10);
      break;
    }
    case 'living': {
      box('#7dd3fc', W * 0.08, H * 0.14, W * 0.26, H * 0.24, 4);
      ctx.beginPath();
      ctx.moveTo(W * 0.21, H * 0.14);
      ctx.lineTo(W * 0.21, H * 0.38);
      ctx.stroke();
      box('#a16207', W * 0.62, H * 0.16, W * 0.18, H * 0.14, 4);
      box('#fbbf24', W * 0.635, H * 0.175, W * 0.15, H * 0.11);
      box('#be123c', W * 0.42, H * 0.42, W * 0.46, H * 0.12, 18);
      box('#e11d48', W * 0.4, H * 0.5, W * 0.5, H * 0.13, 14);
      box('#e11d48', W * 0.38, H * 0.44, W * 0.05, H * 0.19, 10);
      box('#e11d48', W * 0.87, H * 0.44, W * 0.05, H * 0.19, 10);
      box('#a16207', W * 0.12, H * 0.5, W * 0.02, H * 0.16);
      box('#fde68a', W * 0.08, H * 0.42, W * 0.1, H * 0.08, 6);
      break;
    }
    case 'classroom': {
      box('#14532d', W * 0.2, H * 0.1, W * 0.6, H * 0.32, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = Math.max(2, W * 0.002);
      ctx.font = `${Math.round(H * 0.05)}px "Comic Sans MS", sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('2 + 2 = 5 ?', W * 0.3, H * 0.24);
      ctx.fillText('HOMEWORK!!', W * 0.42, H * 0.34);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, W * 0.003);
      box('#ffffff', W * 0.86, H * 0.1, W * 0.08, W * 0.08, W * 0.04);
      for (const x of [0.06, 0.3, 0.54, 0.78]) box('#a16207', W * x, H * 0.54, W * 0.16, H * 0.05, 4);
      break;
    }
    case 'office': {
      box('#ffffff', W * 0.45, H * 0.08, W * 0.1, W * 0.1, W * 0.05);
      ctx.beginPath();
      ctx.moveTo(W * 0.5, H * 0.08 + W * 0.05);
      ctx.lineTo(W * 0.5, H * 0.08 + W * 0.02);
      ctx.moveTo(W * 0.5, H * 0.08 + W * 0.05);
      ctx.lineTo(W * 0.525, H * 0.08 + W * 0.05);
      ctx.stroke();
      box('#64748b', W * 0.05, H * 0.12, W * 0.18, H * 0.48, 4);
      for (const y of [0.24, 0.36, 0.48]) {
        ctx.beginPath();
        ctx.moveTo(W * 0.05, H * y);
        ctx.lineTo(W * 0.23, H * y);
        ctx.stroke();
      }
      box('#78350f', W * 0.55, H * 0.46, W * 0.4, H * 0.08, 4);
      box('#78350f', W * 0.58, H * 0.54, W * 0.03, H * 0.12);
      box('#78350f', W * 0.89, H * 0.54, W * 0.03, H * 0.12);
      box('#f8fafc', W * 0.7, H * 0.38, W * 0.12, H * 0.08, 4);
      break;
    }
    case 'park': {
      for (const [x, s] of [[0.1, 1], [0.32, 0.8], [0.78, 1.1], [0.95, 0.85]]) {
        box('#92400e', W * x - W * 0.015 * s, floorY - H * 0.3 * s, W * 0.03 * s, H * 0.3 * s);
        ctx.beginPath();
        ctx.fillStyle = '#16a34a';
        ctx.arc(W * x, floorY - H * 0.33 * s, Math.min(W, H) * 0.13 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      box('#b45309', W * 0.5, floorY - H * 0.09, W * 0.18, H * 0.03, 4);
      box('#b45309', W * 0.5, floorY - H * 0.16, W * 0.18, H * 0.03, 4);
      box('#78350f', W * 0.51, floorY - H * 0.06, W * 0.015, H * 0.06);
      box('#78350f', W * 0.655, floorY - H * 0.06, W * 0.015, H * 0.06);
      break;
    }
    case 'street': {
      const houses: [number, number, string][] = [[0, 0.32, '#fca5a5'], [0.2, 0.42, '#fde68a'], [0.4, 0.28, '#a7f3d0'], [0.62, 0.38, '#c4b5fd'], [0.82, 0.3, '#fdba74']];
      for (const [x, h, c] of houses) {
        box(c, W * x, floorY - H * h, W * 0.2, H * h);
        box('#7dd3fc', W * (x + 0.05), floorY - H * h + H * 0.06, W * 0.04, H * 0.07);
        box('#7dd3fc', W * (x + 0.11), floorY - H * h + H * 0.06, W * 0.04, H * 0.07);
      }
      box('#dc2626', W * 0.41, floorY - H * 0.2, W * 0.18, H * 0.05);
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(H * 0.03)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('CHAI ☕', W * 0.5, floorY - H * 0.163);
      ctx.textAlign = 'start';
      break;
    }
  }

  // The floor, or the ground.
  const floor = ctx.createLinearGradient(0, floorY, 0, H);
  const [a, b] = kind === 'park' ? ['#4ade80', '#15803d'] : kind === 'street' ? ['#9ca3af', '#4b5563'] : kind === 'kitchen' ? ['#e5e7eb', '#9ca3af'] : ['#c08457', '#8b5a34'];
  floor.addColorStop(0, a);
  floor.addColorStop(1, b);
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(W, floorY);
  ctx.stroke();
  ctx.restore();
  if (night) drawNightOver(ctx, W, H, floorY, kind === 'park' || kind === 'street');
}

/** Whether a scene's words say it happens at night (the place is then drawn dark, with a moon outdoors). */
export function isNight(words: string | null | undefined): boolean {
  return /night|midnight|raat|\bdark\b|रात/i.test(words ?? '');
}

/** Darkens a drawn place to moonlit night; outdoors the sky gets a moon and stars. */
function drawNightOver(ctx: CanvasRenderingContext2D, W: number, H: number, floorY: number, outdoors: boolean): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#3b4a7a';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (outdoors) {
    const sky = ctx.createLinearGradient(0, 0, 0, floorY * 0.62);
    sky.addColorStop(0, '#070b1f');
    sky.addColorStop(1, 'rgba(20,30,70,0.6)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, floorY * 0.62);
    drawStarsAndMoon(ctx, W, H, floorY * 0.6);
  }
  ctx.restore();
}

/** A repeatable 0-1 number for star or tree `i`. */
function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 91.7 + salt * 47.3) * 43758.5453;
  return x - Math.floor(x);
}

/** Seeded stars over the top of the frame and a glowing moon at the top right. */
function drawStarsAndMoon(ctx: CanvasRenderingContext2D, W: number, H: number, skyBottom: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.arc(seeded(i, 1) * W, seeded(i, 2) * skyBottom, Math.max(1, W / 900) * (1 + (i % 3) * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  const mx = W * 0.82;
  const my = H * 0.13;
  const mr = Math.min(W, H) * 0.06;
  const halo = ctx.createRadialGradient(mx, my, mr, mx, my, mr * 3.2);
  halo.addColorStop(0, 'rgba(220,230,255,0.45)');
  halo.addColorStop(1, 'rgba(220,230,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.beginPath();
  ctx.fillStyle = '#f1f5f9';
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(148,163,184,0.5)';
  for (const [dx, dy, r] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.12]]) {
    ctx.beginPath();
    ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

type MorePlace = 'campfire' | 'party' | 'showroom' | 'jungle' | 'checkpost' | 'road';

/**
 * The action-spoof places: a night campfire in the woods, a party hall with a long table, a car
 * showroom with sports cars, and a jungle clearing with parked jeeps. Flat colours and bold
 * outlines like the other places; the floor or ground starts at floorY.
 */
function drawMorePlace(ctx: CanvasRenderingContext2D, kind: MorePlace, W: number, H: number, floorY: number, night: boolean): void {
  const m = Math.min(W, H);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, W * 0.003);
  const box = (fill: string, x: number, y: number, w: number, h: number, r = 0) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  const blob = (fill: string, x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  const tree = (x: number, s: number, leaf: string) => {
    box('#78350f', x - W * 0.014 * s, floorY - H * 0.28 * s, W * 0.028 * s, H * 0.28 * s);
    blob(leaf, x - m * 0.06 * s, floorY - H * 0.3 * s, m * 0.09 * s);
    blob(leaf, x + m * 0.06 * s, floorY - H * 0.3 * s, m * 0.09 * s);
    blob(leaf, x, floorY - H * 0.38 * s, m * 0.11 * s);
  };
  /** A side-on cartoon sports car: low wedge body, glass cabin, two wheels. */
  const sportsCar = (x: number, y: number, w: number, body: string) => {
    const h = w * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y - h * 0.25);
    ctx.lineTo(x + w * 0.08, y - h);
    ctx.lineTo(x + w * 0.62, y - h * 0.95);
    ctx.lineTo(x + w, y - h * 0.45);
    ctx.lineTo(x + w, y - h * 0.1);
    ctx.lineTo(x, y - h * 0.1);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y - h);
    ctx.lineTo(x + w * 0.36, y - h * 1.55);
    ctx.lineTo(x + w * 0.58, y - h * 1.5);
    ctx.lineTo(x + w * 0.68, y - h * 0.97);
    ctx.closePath();
    ctx.fillStyle = '#bae6fd';
    ctx.fill();
    ctx.stroke();
    for (const wx of [0.2, 0.8]) {
      blob('#111827', x + w * wx, y - h * 0.1, h * 0.38);
      blob('#9ca3af', x + w * wx, y - h * 0.1, h * 0.16);
    }
  };
  /** An open jeep with a roll bar and a spare wheel. */
  const jeep = (x: number, y: number, w: number, body: string) => {
    const h = w * 0.32;
    box(body, x, y - h, w, h * 0.7, 6);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y - h);
    ctx.lineTo(x + w * 0.34, y - h * 1.7);
    ctx.lineTo(x + w * 0.75, y - h * 1.7);
    ctx.lineTo(x + w * 0.78, y - h);
    ctx.stroke();
    blob('#111827', x - w * 0.04, y - h * 0.65, h * 0.3);
    for (const wx of [0.2, 0.8]) {
      blob('#111827', x + w * wx, y - h * 0.15, h * 0.34);
      blob('#d1d5db', x + w * wx, y - h * 0.15, h * 0.13);
    }
  };
  const ground = (top: string, bottom: string) => {
    const g = ctx.createLinearGradient(0, floorY, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, floorY, W, H - floorY);
  };

  switch (kind) {
    case 'campfire': {
      // Always night: a deep sky, stars and moon, a black tree line, a log fire on the ground.
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#050816');
      sky.addColorStop(1, '#1e2a5a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, floorY);
      drawStarsAndMoon(ctx, W, H, floorY * 0.7);
      ctx.fillStyle = '#0b1220';
      for (let i = 0; i <= 12; i++) {
        const x = (i / 12) * W;
        const h = H * (0.12 + 0.1 * seeded(i, 3));
        ctx.beginPath();
        ctx.moveTo(x - W * 0.06, floorY);
        ctx.lineTo(x, floorY - h * 1.6);
        ctx.lineTo(x + W * 0.06, floorY);
        ctx.fill();
      }
      ground('#3f2a1a', '#1c130c');
      // Warm light pooled round the fire, which sits to the left so the cast has the middle.
      const fx = W * 0.2;
      const fy = H * 0.88;
      const pool = ctx.createRadialGradient(fx, fy, 0, fx, fy, m * 0.6);
      pool.addColorStop(0, 'rgba(255,140,40,0.55)');
      pool.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(fx, fy);
      for (const a of [-0.35, 0.35]) {
        ctx.save();
        ctx.rotate(a);
        box('#78350f', -m * 0.09, -m * 0.015, m * 0.18, m * 0.03, 6);
        ctx.restore();
      }
      for (const [c, s] of [['#ef4444', 1], ['#f97316', 0.75], ['#fde047', 0.45]] as const) {
        ctx.beginPath();
        ctx.moveTo(-m * 0.07 * s, 0);
        ctx.quadraticCurveTo(-m * 0.08 * s, -m * 0.1 * s, 0, -m * 0.2 * s);
        ctx.quadraticCurveTo(m * 0.08 * s, -m * 0.1 * s, m * 0.07 * s, 0);
        ctx.closePath();
        ctx.fillStyle = c;
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'party': {
      // A warm hall: panelled wall, string lights, a framed picture, a long table with plates and jugs.
      ctx.fillStyle = night ? '#2a1a12' : '#5b3a26';
      ctx.fillRect(0, 0, W, floorY);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      for (let x = 0; x < W; x += W * 0.08) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, floorY);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.08);
      ctx.quadraticCurveTo(W / 2, H * 0.2, W, H * 0.08);
      ctx.stroke();
      const bulbs = ['#fde047', '#f472b6', '#60a5fa', '#4ade80', '#fb923c'];
      for (let i = 1; i < 16; i++) {
        const t = i / 16;
        const y = H * 0.08 + 2 * t * (1 - t) * H * 0.12 + H * 0.012;
        const g = ctx.createRadialGradient(t * W, y, 0, t * W, y, m * 0.03);
        g.addColorStop(0, bulbs[i % bulbs.length]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(t * W - m * 0.03, y - m * 0.03, m * 0.06, m * 0.06);
      }
      box('#fbbf24', W * 0.44, H * 0.2, W * 0.12, H * 0.16, 6);
      box('#92400e', W * 0.455, H * 0.215, W * 0.09, H * 0.13, 4);
      ground('#7c4a2a', '#4a2c19');
      box('#f8fafc', W * 0.18, H * 0.6, W * 0.64, H * 0.05, 4);
      box('#7c2d12', W * 0.2, H * 0.65, W * 0.025, H * 0.12);
      box('#7c2d12', W * 0.775, H * 0.65, W * 0.025, H * 0.12);
      for (let i = 0; i < 5; i++) {
        const x = W * (0.24 + i * 0.13);
        ctx.beginPath();
        ctx.ellipse(x, H * 0.6, W * 0.03, H * 0.008, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e5e7eb';
        ctx.fill();
        ctx.stroke();
        box(i % 2 ? '#16a34a' : '#b91c1c', x + W * 0.04, H * 0.53, W * 0.016, H * 0.07, 3);
      }
      break;
    }
    case 'showroom': {
      // A bright showroom: glass wall with the city behind, a sign, a glossy floor, two sports cars.
      ctx.fillStyle = night ? '#1e293b' : '#e2e8f0';
      ctx.fillRect(0, 0, W, floorY);
      const glass = ctx.createLinearGradient(0, H * 0.06, 0, H * 0.5);
      glass.addColorStop(0, night ? '#0f172a' : '#93c5fd');
      glass.addColorStop(1, night ? '#334155' : '#dbeafe');
      ctx.fillStyle = glass;
      ctx.fillRect(W * 0.04, H * 0.08, W * 0.92, H * 0.42);
      ctx.fillStyle = night ? '#475569' : '#94a3b8';
      for (const [x, w, h] of [[0.08, 0.08, 0.22], [0.18, 0.06, 0.3], [0.3, 0.1, 0.18], [0.55, 0.07, 0.26], [0.7, 0.09, 0.2], [0.84, 0.07, 0.28]]) {
        ctx.fillRect(W * x, H * (0.5 - h), W * w, H * h);
      }
      ctx.strokeStyle = INK;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(W * (0.04 + i * 0.23), H * 0.08);
        ctx.lineTo(W * (0.04 + i * 0.23), H * 0.5);
        ctx.stroke();
      }
      ctx.strokeRect(W * 0.04, H * 0.08, W * 0.92, H * 0.42);
      box('#dc2626', W * 0.36, H * 0.02, W * 0.28, H * 0.045, 6);
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(H * 0.028)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('SUPER CARS', W * 0.5, H * 0.052);
      ctx.textAlign = 'start';
      ground('#f8fafc', '#cbd5e1');
      ctx.strokeStyle = 'rgba(100,116,139,0.35)';
      for (let x = -W; x < W * 2; x += W * 0.12) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + (x - W / 2) * 0.3, floorY);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      sportsCar(W * 0.02, floorY + H * 0.03, W * 0.26, '#f97316');
      sportsCar(W * 0.72, floorY + H * 0.03, W * 0.26, '#facc15');
      break;
    }
    case 'jungle': {
      // A sunny clearing: bright sky with a sun flare, a ring of round trees, a dirt patch, parked jeeps.
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, floorY);
      if (!night) {
        const sx = W * 0.08;
        const sy = H * 0.08;
        const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, m * 0.3);
        sun.addColorStop(0, 'rgba(255,255,255,1)');
        sun.addColorStop(0.25, 'rgba(255,244,180,0.9)');
        sun.addColorStop(1, 'rgba(255,244,180,0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, m * 0.5, m * 0.5);
      }
      ctx.fillStyle = '#ffffff';
      for (const [x, y, r] of [[0.35, 0.1, 0.045], [0.4, 0.08, 0.055], [0.45, 0.11, 0.04], [0.68, 0.16, 0.04], [0.73, 0.14, 0.05]]) {
        ctx.beginPath();
        ctx.arc(W * x, H * y, m * r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(0, floorY - H * 0.08, W, H * 0.08);
      for (const [x, s] of [[0.04, 1.2], [0.2, 0.7], [0.42, 0.6], [0.6, 0.65], [0.8, 0.75], [0.97, 1.15]]) {
        tree(W * x, s, x < 0.1 || x > 0.9 ? '#15803d' : '#22c55e');
      }
      ground('#65a30d', '#4d7c0f');
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.84, W * 0.42, H * 0.12, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c2a06b';
      ctx.fill();
      jeep(W * 0.27, floorY + H * 0.005, W * 0.11, '#e5e7eb');
      jeep(W * 0.62, floorY + H * 0.005, W * 0.11, '#e5e7eb');
      break;
    }
    case 'checkpost': {
      // A police checkpoint on a road at the edge of the woods: street lamps, a booth, a striped barrier.
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, night ? '#0b1026' : '#7dd3fc');
      sky.addColorStop(1, night ? '#27325e' : '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, floorY);
      if (night) drawStarsAndMoon(ctx, W, H, floorY * 0.5);
      ctx.fillStyle = night ? '#0f1a12' : '#166534';
      for (let i = 0; i <= 14; i++) {
        ctx.beginPath();
        ctx.arc((i / 14) * W, floorY - H * 0.04, m * (0.07 + 0.04 * seeded(i, 5)), Math.PI, 0);
        ctx.fill();
      }
      ground('#6b7280', '#374151');
      box(night ? '#475569' : '#94a3b8', W * 0.06, floorY - H * 0.22, W * 0.14, H * 0.22, 4);
      box('#1e3a8a', W * 0.05, floorY - H * 0.25, W * 0.16, H * 0.04, 4);
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(H * 0.022)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('POLICE', W * 0.13, floorY - H * 0.222);
      ctx.textAlign = 'start';
      box('#fde68a', W * 0.1, floorY - H * 0.16, W * 0.06, H * 0.06, 2);
      for (const x of [0.32, 0.68, 0.94]) {
        box('#1f2937', W * x - W * 0.005, floorY - H * 0.42, W * 0.01, H * 0.42);
        box('#1f2937', W * x - W * 0.03, floorY - H * 0.43, W * 0.035, H * 0.012);
        if (night) {
          const lamp = ctx.createRadialGradient(W * x - W * 0.025, floorY - H * 0.41, 0, W * x - W * 0.025, floorY - H * 0.2, m * 0.35);
          lamp.addColorStop(0, 'rgba(255,236,170,0.55)');
          lamp.addColorStop(1, 'rgba(255,236,170,0)');
          ctx.fillStyle = lamp;
          ctx.fillRect(W * x - m * 0.4, floorY - H * 0.45, m * 0.8, H * 0.6);
        }
      }
      // The striped barrier across the road.
      box('#1f2937', W * 0.22, floorY - H * 0.1, W * 0.015, H * 0.1);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(W * 0.235, floorY - H * 0.1, W * 0.5, H * 0.025, 4);
      ctx.clip();
      for (let x = 0; x < 20; x++) {
        ctx.fillStyle = x % 2 ? '#ffffff' : '#dc2626';
        ctx.fillRect(W * 0.235 + x * W * 0.03, floorY - H * 0.1, W * 0.03, H * 0.025);
      }
      ctx.restore();
      ctx.strokeRect(W * 0.235, floorY - H * 0.1, W * 0.5, H * 0.025);
      break;
    }
    case 'road': {
      // A road through the woods running across the frame, with trees both sides (the convoy and the chase).
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, night ? '#070b1f' : '#38bdf8');
      sky.addColorStop(1, night ? '#1e2a5a' : '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, floorY);
      if (night) drawStarsAndMoon(ctx, W, H, floorY * 0.6);
      for (const [x, s] of [[0.05, 1], [0.18, 0.8], [0.33, 0.7], [0.5, 0.75], [0.66, 0.7], [0.82, 0.85], [0.96, 1.05]]) {
        tree(W * x, s, night ? '#14532d' : '#16a34a');
      }
      ground(night ? '#14532d' : '#4d7c0f', night ? '#052e16' : '#365314');
      ctx.fillStyle = '#374151';
      ctx.fillRect(0, H * 0.74, W, H * 0.14);
      ctx.strokeRect(0, H * 0.74, W, H * 0.14);
      ctx.fillStyle = '#facc15';
      for (let x = 0; x < W; x += W * 0.1) ctx.fillRect(x + W * 0.02, H * 0.805, W * 0.05, H * 0.01);
      break;
    }
  }
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(W, floorY);
  ctx.stroke();
  ctx.restore();
  // The campfire, checkpost and road draw their own night (lamps and firelight stay bright).
  if (night && (kind === 'party' || kind === 'showroom' || kind === 'jungle')) drawNightOver(ctx, W, H, floorY, kind === 'jungle');
}
