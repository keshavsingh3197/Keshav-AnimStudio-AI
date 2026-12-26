/**
 * Comedy sound effects in the dialogue: a tag such as [boing], [crash] or [rimshot] typed anywhere
 * in a line plays that sound at that point of the line, with a cartoon pop-up on screen (a burst
 * word, speed lines, a shake). `[crash: DHISHOOM!]` shows your own word instead of the usual one.
 *
 * The sounds are made in the browser (Web Audio), so nothing is downloaded and no AI is used.
 * Parsing and the pop-ups' timing are pure and tested in comedy-fx.spec.ts. Trailer looks
 * ([zoom_in], [shake], [card: TEXT]…, trailer-fx.ts) are taken out of the line here too.
 */
import { GUN_CHECK_LOCK, GUN_CHECK_TICKS, TrailerLook, lookFromTag } from './trailer-fx';

export type ComedyFx =
  | 'boing' | 'pop' | 'whoosh' | 'crash' | 'thud' | 'rimshot' | 'honk' | 'ding' | 'slide' | 'cricket' | 'sting' | 'laugh'
  | 'meme' | 'scratch' | 'rage' | 'engine' | 'brake' | 'scream' | 'gunshot' | 'glass' | 'gulp'
  | 'reload' | 'heartbeat' | 'fear' | 'intro' | 'siren' | 'cash' | 'cheer' | 'sad'
  | 'clink' | 'spin' | 'bleat' | 'sneaky';

/**
 * Real, speech-free WAV sound effects served from backend wwwroot/sfx/memes/.
 * Story Movie loads and decodes these first, falling back to offline Web Audio synthesis (renderFx)
 * only when no real sample exists or the asset cannot be fetched.
 */
export const COMEDY_FX_SAMPLE_URL: Partial<Record<ComedyFx, string>> = {
  boing: '/sfx/memes/boing_spring.wav',
  pop: '/sfx/memes/punch_pop.wav',
  whoosh: '/sfx/memes/break_whoosh.wav',
  crash: '/sfx/memes/dramatic_thud.wav',
  thud: '/sfx/memes/slap_impact.wav',
  honk: '/sfx/memes/bike_horn.wav',
  ding: '/sfx/memes/bell_sting.wav',
  slide: '/sfx/memes/slide_whistle.wav',
  cricket: '/sfx/memes/cricket_chirp.wav',
  sting: '/sfx/memes/shock_sting.wav',
  laugh: '/sfx/memes/laugh_break.wav',
  meme: '/sfx/memes/bruh_boom.wav',
  scratch: '/sfx/memes/record_scratch.wav',
  engine: '/sfx/memes/bike_engine.wav',
  brake: '/sfx/memes/brake_screech.wav',
  fear: '/sfx/memes/gasp_break.wav',
  sad: '/sfx/memes/sad_trombone.wav',
  clink: '/sfx/memes/wrench_clank.wav',
  bleat: '/sfx/memes/goat_bleat.wav',
  sneaky: '/sfx/memes/sneaky_plink.wav',
};

export interface ComedyFxInfo {
  readonly id: ComedyFx;
  readonly label: string;
  readonly icon: string;
  /** The word that pops up on screen ('' for none). */
  readonly word: string;
  /** How long the pop-up shows, seconds. */
  readonly seconds: number;
  /** How hard the frame shakes, as a share of its width (0 for none). */
  readonly shake: number;
  /** 'meme': the picture freezes grey on the speaker's face under a big meme caption. */
  readonly look: 'burst' | 'speed' | 'float' | 'meme' | 'rage';
  readonly colour: string;
}

export const COMEDY_FX: readonly ComedyFxInfo[] = [
  { id: 'boing', label: 'Boing', icon: '🌀', word: 'BOING!', seconds: 0.8, shake: 0.004, look: 'burst', colour: '#22c55e' },
  { id: 'pop', label: 'Pop', icon: '🎈', word: 'POP!', seconds: 0.5, shake: 0, look: 'burst', colour: '#ec4899' },
  { id: 'whoosh', label: 'Whoosh', icon: '💨', word: 'WHOOSH!', seconds: 0.7, shake: 0, look: 'speed', colour: '#38bdf8' },
  { id: 'crash', label: 'Crash / punch', icon: '💥', word: 'POW!', seconds: 0.8, shake: 0.014, look: 'burst', colour: '#ef4444' },
  { id: 'thud', label: 'Thud / bonk', icon: '🔨', word: 'BONK!', seconds: 0.6, shake: 0.008, look: 'burst', colour: '#f97316' },
  { id: 'rimshot', label: 'Ba-dum-tss', icon: '🥁', word: 'BA-DUM TSS!', seconds: 1.4, shake: 0, look: 'burst', colour: '#a855f7' },
  { id: 'honk', label: 'Honk', icon: '📯', word: 'HONK!', seconds: 0.6, shake: 0.003, look: 'burst', colour: '#eab308' },
  { id: 'ding', label: 'Ding (idea)', icon: '💡', word: 'DING!', seconds: 0.9, shake: 0, look: 'burst', colour: '#facc15' },
  { id: 'slide', label: 'Slip / fall', icon: '🍌', word: 'WHEEE…', seconds: 0.9, shake: 0.006, look: 'speed', colour: '#f59e0b' },
  { id: 'cricket', label: 'Crickets (awkward)', icon: '🦗', word: '*cricket cricket*', seconds: 1.6, shake: 0, look: 'float', colour: '#a3e635' },
  { id: 'sting', label: 'Dun-dun-DUN (shock)', icon: '😱', word: 'WHAT?!', seconds: 1.6, shake: 0.006, look: 'burst', colour: '#dc2626' },
  { id: 'laugh', label: 'Audience laugh', icon: '😂', word: 'HA HA HA!', seconds: 1.8, shake: 0, look: 'float', colour: '#fbbf24' },
  { id: 'meme', label: 'Meme moment (boom + zoom)', icon: '🗿', word: 'BRUH…', seconds: 2.2, shake: 0.01, look: 'meme', colour: '#ffffff' },
  { id: 'scratch', label: 'Record scratch (wait, what?)', icon: '💿', word: 'WAIT… WHAT?', seconds: 1.2, shake: 0.004, look: 'burst', colour: '#0ea5e9' },
  { id: 'rage', label: 'Rage (steam, growl)', icon: '😡', word: 'GRRRR!', seconds: 1.4, shake: 0.012, look: 'rage', colour: '#dc2626' },
  { id: 'engine', label: 'Cartoon engine rev', icon: '🏍', word: 'VROOM!', seconds: 1.2, shake: 0.002, look: 'speed', colour: '#38bdf8' },
  { id: 'brake', label: 'Squeaky brakes', icon: '🚗', word: 'SCREEECH!', seconds: 0.9, shake: 0.003, look: 'speed', colour: '#f97316' },
  { id: 'scream', label: 'Silly cartoon squeal (synthesized)', icon: '😱', word: 'AAAH!', seconds: 1.1, shake: 0.002, look: 'burst', colour: '#a855f7' },
  { id: 'gunshot', label: 'Gunshot / bandook fire', icon: '🔫', word: 'BANG!', seconds: 0.85, shake: 0.018, look: 'burst', colour: '#f97316' },
  { id: 'glass', label: 'Bottle smash / glass shatter', icon: '🍾', word: 'SMASH!', seconds: 0.95, shake: 0.012, look: 'burst', colour: '#22c55e' },
  { id: 'gulp', label: 'Bottle drink / glug-glug', icon: '🥃', word: 'GLUG!', seconds: 0.9, shake: 0, look: 'float', colour: '#fbbf24' },
  { id: 'reload', label: 'Revolver cock / click-clack', icon: '⚙️', word: 'CLICK-CLACK!', seconds: 0.75, shake: 0.004, look: 'burst', colour: '#cbd5e1' },
  { id: 'heartbeat', label: 'Dramatic heartbeat suspense', icon: '❤️', word: 'THUMP-THUMP!', seconds: 1.3, shake: 0.006, look: 'burst', colour: '#dc2626' },
  { id: 'fear', label: 'Scared gasp / trembling suspense', icon: '😨', word: 'GASP!', seconds: 1.25, shake: 0.005, look: 'float', colour: '#38bdf8' },
  { id: 'intro', label: 'Channel intro fanfare slam', icon: '🎬', word: '', seconds: 1.8, shake: 0.012, look: 'burst', colour: '#facc15' },
  { id: 'siren', label: 'Police jeep siren', icon: '🚨', word: 'WEE-OO!', seconds: 1.4, shake: 0.004, look: 'speed', colour: '#ef4444' },
  { id: 'cash', label: 'Dollar rain ka-ching', icon: '💵', word: 'KA-CHING!', seconds: 1.1, shake: 0.002, look: 'float', colour: '#22c55e' },
  { id: 'cheer', label: 'Mass hero crowd cheer', icon: '🔥', word: 'MASS!', seconds: 1.6, shake: 0.005, look: 'float', colour: '#f59e0b' },
  { id: 'sad', label: 'Sad violin sigh', icon: '😢', word: '', seconds: 1.4, shake: 0, look: 'float', colour: '#60a5fa' },
  { id: 'clink', label: 'Bottle / wrench clank', icon: '🔧', word: 'CLANK!', seconds: 0.72, shake: 0, look: 'burst', colour: '#86efac' },
  { id: 'spin', label: 'Revolver cylinder spin / check the bullets', icon: '🔄', word: 'CLICK-CLICK-CLACK!', seconds: 1.5, shake: 0.003, look: 'burst', colour: '#cbd5e1' },
  { id: 'bleat', label: 'Comedic goat bleat (awkward roast)', icon: '🐐', word: 'MEEEH!', seconds: 0.9, shake: 0.003, look: 'float', colour: '#fde047' },
  { id: 'sneaky', label: 'Sneaky tiptoe comedy walk', icon: '🕵️', word: 'TIPTOE…', seconds: 2.0, shake: 0, look: 'float', colour: '#38bdf8' },
];

const INFO = new Map(COMEDY_FX.map((f) => [f.id, f]));

export function fxInfo(fx: ComedyFx): ComedyFxInfo {
  return INFO.get(fx)!;
}

/** Other words for each effect, so the tag you'd naturally type works. */
const ALIASES: Record<string, ComedyFx> = {
  boing: 'boing', bounce: 'boing', spring: 'boing',
  pop: 'pop', plop: 'pop',
  whoosh: 'whoosh', swoosh: 'whoosh', zoom: 'whoosh', run: 'whoosh', swish: 'whoosh',
  crash: 'crash', pow: 'crash', punch: 'crash', slap: 'crash', dhishoom: 'crash', boom: 'crash',
  explosion: 'crash', explode: 'crash', blast: 'crash', dhamaka: 'crash', bomb: 'crash',
  gunshot: 'gunshot', bang: 'gunshot', shot: 'gunshot', shoot: 'gunshot', gun: 'gunshot', bandook: 'gunshot', goli: 'gunshot',
  glass: 'glass', smash: 'glass', shatter: 'glass', bottle: 'glass', bottlesmash: 'glass',
  gulp: 'gulp', glug: 'gulp', drink: 'gulp', cheers: 'gulp', sip: 'gulp',
  reload: 'reload', cock: 'reload', click: 'reload', clickclack: 'reload', chamber: 'reload',
  heartbeat: 'heartbeat', thump: 'heartbeat', blood: 'heartbeat', pulse: 'heartbeat', suspense: 'heartbeat',
  fear: 'fear', scared: 'fear', panic: 'fear', tremble: 'fear', shiver: 'fear', dar: 'fear',
  intro: 'intro', fanfare: 'intro', opener: 'intro', logo: 'intro',
  siren: 'siren', police: 'siren', weeoo: 'siren',
  cash: 'cash', kaching: 'cash', dollar: 'cash', coins: 'cash',
  cheer: 'cheer', mass: 'cheer', applause: 'cheer', whistle: 'cheer',
  sad: 'sad', cry: 'sad', crying: 'sad', dukh: 'sad', wahwah: 'sad',
  thud: 'thud', bonk: 'thud', bump: 'thud', knock: 'thud', gavel: 'thud',
  rimshot: 'rimshot', badumtss: 'rimshot', badumtiss: 'rimshot', drum: 'rimshot', joke: 'rimshot',
  honk: 'honk', horn: 'honk',
  ding: 'ding', bell: 'ding', idea: 'ding',
  slide: 'slide', slip: 'slide', fall: 'slide', wheee: 'slide',
  cricket: 'cricket', crickets: 'cricket', silence: 'cricket', awkward: 'cricket',
  sting: 'sting', shock: 'sting', gasp: 'sting', dun: 'sting', dundundun: 'sting', drama: 'sting',
  laugh: 'laugh', laughs: 'laugh', laughter: 'laugh', haha: 'laugh', hahaha: 'laugh', lol: 'laugh',
  meme: 'meme', vineboom: 'meme', bruh: 'meme', zoomin: 'meme', dramatic: 'meme',
  scratch: 'scratch', recordscratch: 'scratch', freeze: 'scratch', wait: 'scratch',
  rage: 'rage', angry: 'rage', grr: 'rage', grrr: 'rage', steam: 'rage', gussa: 'rage', fire: 'rage',
  engine: 'engine', rev: 'engine', vroom: 'engine',
  brake: 'brake', brakes: 'brake', screech: 'brake',
  scream: 'scream', screaming: 'scream', squeal: 'scream',
  clink: 'clink', clank: 'clink', clinking: 'clink', wrench: 'clink', nextbottle: 'clink', grabbottle: 'clink',
  spin: 'spin', cylinder: 'spin', cylinderspin: 'spin', revolverspin: 'spin', spinner: 'spin', bulletcheck: 'spin', checkgun: 'spin', roulette: 'spin',
  bleat: 'bleat', goat: 'bleat', bakri: 'bleat', meeh: 'bleat', sheep: 'bleat',
  sneaky: 'sneaky', tiptoe: 'sneaky', plink: 'sneaky', sneak: 'sneaky', pizzicato: 'sneaky',
};

/** The effect a tag names, or null when it names none. */
export function fxFromTag(tag: string): ComedyFx | null {
  return ALIASES[tag.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}

export interface FxMark {
  readonly fx: ComedyFx;
  /** Where in the line it goes off: 0 at its start, 1 at its end. */
  readonly pos: number;
  /** Your own pop-up word, when the tag gave one. */
  readonly word: string | null;
}

export interface ParsedLine {
  /** The line with the effect tags taken out: what is said and shown as the caption. */
  readonly text: string;
  readonly marks: FxMark[];
  /** Tags that look like effects but aren't ones we have ([kaboom]), left in the text. */
  readonly unknown: string[];
  /** Trailer looks ([zoom_in], [shake], [fire], [card: TEXT]…), each with where it starts. */
  readonly looks: LookMark[];
}

export interface LookMark {
  readonly look: TrailerLook;
  /** Where in the line it starts: 0 at its start, 1 at its end. */
  readonly pos: number;
  /** A title card's words. */
  readonly word: string | null;
}

// A tag can carry words ([news: a whole headline], [card: …]); Hindi counts several characters a letter, so the room
// is generous. A long bracket that is no tag we know is still left in the line as it was.
const TAG = /\s*\[([^\]\n]{1,240})\]/g;

/** A line's effect and look tags taken out, each with where it goes off. Tags we don't know stay as they are. */
export function parseFx(line: string): ParsedLine {
  const marks: { fx: ComedyFx; at: number; word: string | null }[] = [];
  const looks: { look: TrailerLook; at: number; word: string | null }[] = [];
  const unknown: string[] = [];
  let text = '';
  let last = 0;
  for (const m of line.matchAll(TAG)) {
    const [name, ...rest] = m[1].split(':');
    const look = lookFromTag(name);
    // [zoom_in] is the camera's close-up, not the meme moment its letters also name.
    const fx = look === 'zoom-in' || look === 'card' || look === 'news' || look === 'truck' || look === 'truck-open' ? null : fxFromTag(name);
    if (!fx && !look) {
      if (/^[\p{L}\s-]+$/u.test(m[1].trim())) unknown.push(m[1].trim());
      continue;
    }
    text += line.slice(last, m.index);
    last = m.index! + m[0].length;
    const word = rest.join(':').trim();
    const at = text.trimStart().length;
    if (fx) marks.push({ fx, at, word: word || null });
    if (look) looks.push({ look, at, word: look === 'card' || look === 'news' || look === 'truck' || look === 'truck-open' ? word || null : null });
  }
  text += line.slice(last);
  const clean = text.replace(/\s{2,}/g, ' ').trim();
  const len = Math.max(1, clean.length);
  const silentBeat = clean.length === 0 || clean === '♪';
  const pos = (at: number, idx: number, total: number) =>
    silentBeat && total > 1 ? idx / total : clean.length ? Math.min(1, at / len) : 0;
  return {
    text: clean,
    marks: marks.map((m, i) => ({ fx: m.fx, pos: pos(m.at, i, marks.length), word: m.word })),
    unknown,
    looks: looks.map((l) => ({ look: l.look, pos: clean.length ? Math.min(1, l.at / len) : 0, word: l.word })),
  };
}

/** An effect going off in a scene, on the scene's own clock. */
export interface FxCue {
  readonly fx: ComedyFx;
  /** Seconds from the scene's start. */
  readonly at: number;
  readonly word: string | null;
}

/** The effects showing at that moment, each with how far through its pop-up it is (0-1). */
export function activeFx(cues: readonly FxCue[], local: number): { cue: FxCue; k: number; index: number }[] {
  const out: { cue: FxCue; k: number; index: number }[] = [];
  cues.forEach((cue, index) => {
    const age = local - cue.at;
    const dur = fxInfo(cue.fx).seconds;
    if (age >= 0 && age < dur) out.push({ cue, k: age / dur, index });
  });
  return out;
}

/** How far the frame is knocked off centre by the effects showing, px; it dies away quickly. */
export function fxShake(active: readonly { cue: FxCue; k: number }[], W: number): { dx: number; dy: number } {
  let dx = 0;
  let dy = 0;
  for (const { cue, k } of active) {
    const s = fxInfo(cue.fx).shake;
    if (!s) continue;
    const fade = Math.max(0, 1 - k * 2.5);
    dx += Math.sin(k * 90) * s * W * fade;
    dy += Math.cos(k * 70) * s * W * 0.6 * fade;
  }
  return { dx, dy };
}

/** How big a pop-up is: it bursts in past its size, settles, then shrinks away. */
export function popScale(k: number): number {
  if (k < 0.15) return (k / 0.15) * 1.25;
  if (k < 0.3) return 1.25 - ((k - 0.15) / 0.15) * 0.25;
  if (k < 0.8) return 1;
  return Math.max(0, 1 - (k - 0.8) / 0.2);
}

/** Draws the pop-ups of the effects showing, over the picture. */
export function drawFx(ctx: CanvasRenderingContext2D, active: readonly { cue: FxCue; k: number; index: number }[], W: number, H: number): void {
  for (const { cue, k, index } of active) {
    const info = fxInfo(cue.fx);
    const word = cue.word ?? info.word;
    ctx.save();
    if (info.look === 'meme') {
      drawMeme(ctx, word, k, W, H);
      ctx.restore();
      continue;
    }
    if (info.look === 'rage') drawRage(ctx, k, W, H);
    if (info.look === 'speed') drawSpeedLines(ctx, k, W, H, info.colour);
    if (info.shake >= 0.01 && k < 0.08) {
      ctx.fillStyle = `rgba(255,255,255,${(0.5 * (1 - k / 0.08)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (word) {
      const side = index % 2 === 0 ? 0.27 : 0.73;
      if (info.look === 'float') drawFloatWord(ctx, word, k, W * side, H * 0.28, Math.min(W, H) * 0.07, info.colour);
      else drawBurst(ctx, word, popScale(k), W * side, H * 0.25, Math.min(W, H) * 0.16, info.colour, index);
    }
    ctx.restore();
  }
}

function drawBurst(ctx: CanvasRenderingContext2D, word: string, scale: number, x: number, y: number, r: number, colour: string, seed: number): void {
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((seed % 2 ? 1 : -1) * 0.12);
  ctx.scale(scale, scale);
  const points = 14;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.62;
    ctx.lineTo(Math.cos(a) * rr * 1.35, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = '#fff7ae';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = r * 0.07;
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.stroke();
  const size = Math.min(r * 0.62, (r * 2.4) / Math.max(3, word.length * 0.62));
  ctx.font = `900 ${size.toFixed(0)}px "Impact", "Arial Black", "Nirmala UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = '#111827';
  ctx.strokeText(word, 0, 0, r * 2.4);
  ctx.fillStyle = colour;
  ctx.fillText(word, 0, 0, r * 2.4);
  ctx.restore();
}

function drawFloatWord(ctx: CanvasRenderingContext2D, word: string, k: number, x: number, y: number, size: number, colour: string): void {
  ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.75 ? Math.max(0, (1 - k) / 0.25) : 1;
  ctx.font = `800 italic ${size.toFixed(0)}px "Comic Sans MS", "Nirmala UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.14;
  ctx.strokeStyle = '#111827';
  const yy = y - k * size * 1.5 + Math.sin(k * 20) * size * 0.08;
  ctx.strokeText(word, x, yy);
  ctx.fillStyle = colour;
  ctx.fillText(word, x, yy);
}

/** A meme moment: the picture goes grey and contrasty in a dark vignette, under a white Impact caption. */
function drawMeme(ctx: CanvasRenderingContext2D, word: string, k: number, W: number, H: number): void {
  const fade = k < 0.06 ? k / 0.06 : k > 0.9 ? Math.max(0, (1 - k) / 0.1) : 1;
  ctx.globalAlpha = fade;
  ctx.filter = 'grayscale(1) contrast(1.35)';
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = 'none';
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const size = Math.min(W * 0.11, (W * 0.9) / Math.max(4, word.length * 0.55));
  ctx.font = `900 ${size.toFixed(0)}px "Impact", "Arial Black", "Nirmala UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.14;
  ctx.strokeStyle = '#000000';
  const y = H * 0.93 - (1 - Math.min(1, k * 8)) * size * 0.4;
  ctx.strokeText(word.toUpperCase(), W / 2, y, W * 0.94);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(word.toUpperCase(), W / 2, y, W * 0.94);
}

/** Rage: the frame flushes red from the edges and steam puffs rise from the bottom corners. */
function drawRage(ctx: CanvasRenderingContext2D, k: number, W: number, H: number): void {
  const a = Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.55;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.65);
  g.addColorStop(0, 'rgba(220,38,38,0)');
  g.addColorStop(1, `rgba(220,38,38,${a.toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - k)).toFixed(3)})`;
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : 0;
    const x = W * (side ? 0.9 : 0.1) + Math.sin(k * 12 + i) * W * 0.02;
    const y = H * (0.9 - k * 0.6 - i * 0.05);
    ctx.beginPath();
    ctx.arc(x, y, Math.min(W, H) * (0.03 + 0.02 * k + (i % 3) * 0.01), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, k: number, W: number, H: number, colour: string): void {
  const alpha = Math.max(0, 1 - k) * 0.7;
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const y = H * (0.12 + ((i * 0.37) % 0.76));
    const len = W * (0.12 + ((i * 0.23) % 0.2));
    const x = W * (((i * 0.61 + k * 2.2) % 1.4) - 0.2);
    ctx.lineWidth = Math.max(2, H * (0.004 + (i % 3) * 0.002));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---- the sounds

/** A repeatable noise, so the same effect sounds the same every time. */
function noiseBuffer(ctx: BaseAudioContext, seconds: number, seed = 7): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = seed >>> 0 || 1;
  for (let i = 0; i < d.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = s / 2147483648 - 1;
  }
  return buf;
}

type Ctx = OfflineAudioContext;

function env(ctx: Ctx, at: number, attack: number, hold: number, release: number, peak = 1): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.setValueAtTime(peak, at + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  return g;
}

function tone(ctx: Ctx, out: AudioNode, type: OscillatorType, from: number, to: number, at: number, dur: number, peak = 0.6, glide = dur): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + glide);
  const g = env(ctx, at, 0.005, 0, dur, peak);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.05);
  return o;
}

function noise(ctx: Ctx, out: AudioNode, at: number, dur: number, filter: BiquadFilterType, freq: number, peak = 0.6, q = 0.8, seed = 7): BiquadFilterNode {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, dur + 0.05, seed);
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, at);
  f.Q.value = q;
  const g = env(ctx, at, 0.004, 0, dur, peak);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  return f;
}

/**
 * A soft limiter for the busy action sounds (shatter, gunshot, ratchet): it passes anything under 0.6 untouched and bends
 * louder peaks smoothly under 0.9, so a stack of shards or a gun crack can be loud and punchy without hard-clipping.
 * The bus halves what goes in and the curve doubles it back, so the curve covers peaks up to 2 before it flattens.
 */
function softLimit(ctx: Ctx, out: AudioNode): AudioNode {
  const pre = ctx.createGain();
  pre.gain.value = 0.5;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / 1024) - 1) * 2;
    const a = Math.abs(x);
    const y = a < 0.6 ? a : 0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3);
    curve[i] = Math.sign(x) * y;
  }
  shaper.curve = curve;
  shaper.oversample = '2x';
  pre.connect(shaper).connect(out);
  return pre;
}

/**
 * A small metal click: a few milliseconds of bright noise for the strike, a ringing band of metal at `freq`, and, when
 * `body` is given, a low knock of the frame behind it, so a hammer or a cylinder sounds like steel and not like a beep.
 */
function metalClick(ctx: Ctx, out: AudioNode, at: number, freq: number, peak: number, seed: number, body = 0): void {
  noise(ctx, out, at, 0.007, 'highpass', 3200, peak, 0.7, seed);
  noise(ctx, out, at, 0.045, 'bandpass', freq, peak * 1.6, 14, seed + 1);
  tone(ctx, out, 'triangle', freq * 0.62, freq * 0.45, at, 0.025, peak * 0.35);
  if (body > 0) {
    tone(ctx, out, 'sine', body, body * 0.6, at, 0.07, peak * 0.7, 0.04);
    noise(ctx, out, at, 0.03, 'lowpass', 900, peak * 0.5, 0.7, seed + 2);
  }
}

/** A repeatable 0-1 number for a variant and a salt; variant 0 is the plain sound, so it always gives the middle. */
function variantRand(variant: number, salt: number): number {
  if (!variant) return 0.5;
  let s = (Math.round(variant * 1000) * 2654435761 + salt * 40503 + 1) >>> 0;
  for (let i = 0; i < 3; i++) s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
}

/** A short room: exponentially dying noise for a convolver, the same every time, so a shot has walls around it. */
function roomImpulse(ctx: Ctx, seconds: number, seed: number): AudioBuffer {
  const buf = noiseBuffer(ctx, seconds, seed);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] *= Math.exp((-6 * i) / d.length);
  return buf;
}

const LENGTH: Record<ComedyFx, number> = {
  boing: 0.7, pop: 0.2, whoosh: 0.7, crash: 0.9, thud: 0.4, rimshot: 1.5, honk: 0.6, ding: 1.4, slide: 0.95, cricket: 1.6, sting: 2, laugh: 2,
  meme: 1.8, scratch: 0.6, rage: 1.3, engine: 1.2, brake: 0.9, scream: 1.1, gunshot: 0.9, glass: 0.75, gulp: 0.85,
  reload: 0.65, heartbeat: 1.3, fear: 1.2, intro: 1.85, siren: 1.45, cash: 1.1, cheer: 1.65, sad: 1.45,
  clink: 0.6, spin: 1.6, bleat: 0.9, sneaky: 1.6,
};

/**
 * Builds an effect's sound. `variant` (optional, for example the cue's time in seconds) nudges the gunshot's pitch and
 * crack so back-to-back shots are not identical copies; it is repeatable, and 0 (the default) gives the plain sound.
 */
export async function renderFx(fx: ComedyFx, sampleRate = 44100, variant = 0): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(1, Math.ceil(sampleRate * LENGTH[fx]), sampleRate);
  const out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
  switch (fx) {
    case 'engine':
      for (const at of [0, 0.4]) {
        tone(ctx, out, 'triangle', 65, 200, at, 0.6, 0.35);
        noise(ctx, out, at, 0.5, 'lowpass', 400, 0.16);
      }
      break;
    case 'brake':
      tone(ctx, out, 'sawtooth', 1800, 650, 0, 0.8, 0.12);
      noise(ctx, out, 0, 0.75, 'bandpass', 2400, 0.25, 4);
      break;
    case 'scream': {
      // A deliberately synthetic rising/falling squeal, not a recording of distress.
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = 2;
      filter.connect(out);
      tone(ctx, filter, 'sawtooth', 350, 900, 0, 0.5, 0.35);
      tone(ctx, filter, 'sawtooth', 900, 280, 0.45, 0.6, 0.3);
      break;
    }
    case 'boing': {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(110, 0);
      o.frequency.exponentialRampToValueAtTime(330, 0.6);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 14;
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(90, 0);
      depth.gain.exponentialRampToValueAtTime(5, 0.6);
      lfo.connect(depth).connect(o.frequency);
      o.connect(env(ctx, 0, 0.005, 0.05, 0.6, 0.8)).connect(out);
      o.start(0); lfo.start(0); o.stop(0.7); lfo.stop(0.7);
      break;
    }
    case 'pop':
      tone(ctx, out, 'sine', 900, 160, 0, 0.1, 0.8, 0.06);
      noise(ctx, out, 0, 0.03, 'highpass', 2000, 0.3);
      break;
    case 'whoosh': {
      // Noise swept up then down, rising in and falling away.
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, 0.7, 11);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(300, 0);
      bp.frequency.exponentialRampToValueAtTime(3200, 0.3);
      bp.frequency.exponentialRampToValueAtTime(500, 0.65);
      src.connect(bp).connect(env(ctx, 0, 0.28, 0, 0.35, 0.9)).connect(out);
      src.start(0);
      // A low air layer that peaks with the bright one, so a thrown bottle or a swung fist has weight going past.
      const body = ctx.createBufferSource();
      body.buffer = noiseBuffer(ctx, 0.7, 12);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 2;
      lp.frequency.setValueAtTime(160, 0);
      lp.frequency.exponentialRampToValueAtTime(700, 0.3);
      lp.frequency.exponentialRampToValueAtTime(180, 0.65);
      body.connect(lp).connect(env(ctx, 0.05, 0.23, 0, 0.35, 0.35)).connect(out);
      body.start(0);
      break;
    }
    case 'crash':
      tone(ctx, out, 'sine', 120, 40, 0, 0.35, 0.9);
      noise(ctx, out, 0, 0.8, 'lowpass', 4000, 0.7, 0.5);
      noise(ctx, out, 0.01, 0.5, 'highpass', 5000, 0.25, 0.5, 3);
      break;
    case 'thud':
      tone(ctx, out, 'sine', 140, 45, 0, 0.3, 1);
      noise(ctx, out, 0, 0.12, 'lowpass', 900, 0.5);
      break;
    case 'rimshot':
      tone(ctx, out, 'sine', 200, 110, 0, 0.18, 0.8);
      tone(ctx, out, 'sine', 160, 85, 0.2, 0.25, 0.9);
      noise(ctx, out, 0.2, 0.06, 'bandpass', 2500, 0.4);
      noise(ctx, out, 0.46, 1, 'highpass', 6500, 0.45, 0.6, 5);
      break;
    case 'honk':
      for (const at of [0, 0.28]) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        lp.connect(out);
        tone(ctx, lp, 'sawtooth', 330, 320, at, 0.22, 0.35);
        tone(ctx, lp, 'sawtooth', 415, 405, at, 0.22, 0.3);
      }
      break;
    case 'ding':
      tone(ctx, out, 'sine', 1320, 1318, 0, 1.3, 0.5);
      tone(ctx, out, 'sine', 2640, 2636, 0, 0.8, 0.2);
      tone(ctx, out, 'sine', 3960, 3955, 0, 0.4, 0.08);
      break;
    case 'slide': {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(1600, 0);
      o.frequency.exponentialRampToValueAtTime(260, 0.8);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 6;
      const depth = ctx.createGain();
      depth.gain.value = 25;
      lfo.connect(depth).connect(o.frequency);
      o.connect(env(ctx, 0, 0.03, 0.55, 0.3, 0.5)).connect(out);
      o.start(0); lfo.start(0); o.stop(0.95); lfo.stop(0.95);
      break;
    }
    case 'cricket':
      for (const group of [0, 0.75]) {
        for (let i = 0; i < 3; i++) tone(ctx, out, 'sine', 4600, 4500, group + i * 0.07, 0.045, 0.25);
      }
      break;
    case 'sting': {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      lp.connect(out);
      const hits: [number, number, number][] = [[0, 0.25, 1], [0.32, 0.25, 1], [0.66, 1.3, 1.06]];
      for (const [at, dur, bend] of hits) {
        for (const f of [65.4, 77.8, 98]) tone(ctx, lp, 'sawtooth', f * bend, f * bend * 0.98, at, dur, 0.22);
      }
      tone(ctx, out, 'sine', 70, 35, 0.66, 0.8, 0.6);
      break;
    }
    case 'laugh': {
      // A few voices of "ha-ha-ha", each its own pitch and pace, through vowel-like filters.
      const voices: [number, number, number][] = [[190, 5.2, 0], [240, 4.6, 0.08], [150, 5.8, 0.15], [280, 5, 0.05]];
      voices.forEach(([pitch, rate, delay], v) => {
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass'; f1.frequency.value = 750 + v * 40; f1.Q.value = 4;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass'; f2.frequency.value = 1250 + v * 60; f2.Q.value = 5;
        const gate = ctx.createGain();
        gate.gain.setValueAtTime(0, 0);
        const count = Math.floor((1.8 - delay) * rate);
        for (let i = 0; i < count; i++) {
          const at = delay + i / rate;
          const peak = 0.22 * (1 - i / (count + 2));
          gate.gain.setValueAtTime(0.0001, at);
          gate.gain.linearRampToValueAtTime(peak, at + 0.03);
          gate.gain.exponentialRampToValueAtTime(0.0001, at + 0.6 / rate);
        }
        f1.connect(gate);
        f2.connect(gate);
        gate.connect(out);
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(pitch, 0);
        o.frequency.linearRampToValueAtTime(pitch * 0.85, 1.9);
        o.connect(f1);
        o.connect(f2);
        o.start(0); o.stop(1.95);
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer(ctx, 2, 20 + v);
        const ng = ctx.createGain();
        ng.gain.value = 0.25;
        n.connect(ng).connect(f1);
        n.start(0);
      });
      break;
    }
    case 'meme': {
      // The "vine boom": a deep, clipped bass hit ringing out.
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / 512) - 1) * 4);
      shaper.curve = curve;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      shaper.connect(lp).connect(out);
      tone(ctx, shaper, 'sine', 78, 46, 0, 1.6, 0.9, 0.5);
      tone(ctx, shaper, 'triangle', 156, 92, 0, 0.6, 0.3, 0.4);
      noise(ctx, out, 0, 0.12, 'lowpass', 600, 0.6);
      break;
    }
    case 'scratch':
      // A record dragged back and forth under the needle.
      for (const [at, from, to] of [[0, 300, 1400], [0.16, 1300, 250], [0.33, 400, 1800]] as const) {
        const f = noise(ctx, out, at, 0.16, 'bandpass', from, 0.8, 3, 13);
        f.frequency.exponentialRampToValueAtTime(to, at + 0.15);
      }
      break;
    case 'gunshot': {
      // A revolver shot in three layers, all through the soft limiter so it hits hard without clipping: a sharp
      // few-millisecond crack, the muzzle's body (a falling sub punch and dark blast noise), then the room answering
      // through a short convolver tail. `variant` nudges pitch and crack a little so two shots in a row differ.
      const bus = softLimit(ctx, out);
      const k = 0.94 + variantRand(variant, 1) * 0.12;
      const crack = 2600 * (0.9 + variantRand(variant, 2) * 0.2);
      const seed = 31 + Math.floor(variantRand(variant, 3) * 40);
      // The transient: a click of white noise, then a bright band of crack.
      noise(ctx, bus, 0, 0.012, 'highpass', 1500, 1.4, 0.7, seed);
      noise(ctx, bus, 0.002, 0.06, 'bandpass', crack, 1.1, 0.9, seed + 1);
      tone(ctx, bus, 'triangle', 1400 * k, 200 * k, 0, 0.05, 0.6);
      // The body: a sub punch dropping fast and the blast itself.
      tone(ctx, bus, 'sine', 170 * k, 42 * k, 0, 0.26, 1.1, 0.07);
      noise(ctx, bus, 0.004, 0.32, 'lowpass', 1900 * k, 0.9, 0.6, seed + 2);
      // The room: the first half-second of the shot fed to a dying-noise impulse, dark and well under the dry hit.
      const room = ctx.createConvolver();
      room.buffer = roomImpulse(ctx, 0.55, seed + 3);
      const wet = ctx.createGain();
      wet.gain.value = 0.32;
      const dark = ctx.createBiquadFilter();
      dark.type = 'lowpass';
      dark.frequency.value = 2400;
      room.connect(dark).connect(wet).connect(bus);
      noise(ctx, room, 0, 0.08, 'bandpass', 1200 * k, 0.9, 0.7, seed + 4);
      tone(ctx, room, 'sine', 160 * k, 50 * k, 0, 0.18, 0.7, 0.06);
      // One slap back off a far wall.
      noise(ctx, bus, 0.21, 0.3, 'bandpass', 850 * k, 0.16, 1.1, seed + 5);
      break;
    }
    case 'glass': {
      // A bottle smashed: the low thump of it landing, a hard crack as it breaks, a fizz of fine glass, then many
      // shards tinkling down - dense at first and thinning out, each its own pitch, the same every time.
      const bus = softLimit(ctx, out);
      tone(ctx, bus, 'sine', 120, 45, 0, 0.18, 0.75, 0.06);
      noise(ctx, bus, 0, 0.05, 'lowpass', 700, 0.5, 0.7, 51);
      noise(ctx, bus, 0.004, 0.035, 'highpass', 2000, 1.1, 0.7, 53);
      noise(ctx, bus, 0.006, 0.05, 'bandpass', 3300, 0.9, 1.4, 55);
      noise(ctx, bus, 0.02, 0.42, 'highpass', 6000, 0.32, 0.8, 59);
      let s = 977;
      const rand = (): number => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 20; i++) {
        const u = (i + rand()) / 20;
        const at = 0.015 + 0.52 * u * u;
        const freq = 2600 + rand() * 5200;
        const dur = 0.05 + rand() * 0.09;
        const peak = 0.24 * (1 - u * 0.7);
        tone(ctx, bus, 'sine', freq, freq * 0.97, at, dur, peak);
        tone(ctx, bus, 'sine', freq * 2.7, freq * 2.62, at + 0.002, dur * 0.5, peak * 0.4);
      }
      break;
    }
    case 'gulp': {
      // Three swallows from the bottle: each a low throat "glk" (a falling thump and a wet click), a bloop of liquid
      // rising in the neck, and a few small bubbles after it, a little higher each time as the bottle empties.
      const bus = softLimit(ctx, out);
      [0.03, 0.28, 0.53].forEach((at, i) => {
        tone(ctx, bus, 'sine', 165 - i * 8, 70, at, 0.12, 0.6, 0.08);
        noise(ctx, bus, at, 0.03, 'lowpass', 900, 0.35, 0.7, 111 + i);
        const f = 260 + i * 45;
        tone(ctx, bus, 'sine', f, f * 2.4, at + 0.035, 0.07, 0.34, 0.05);
        noise(ctx, bus, at + 0.02, 0.16, 'bandpass', 650 + i * 60, 0.3, 3, 121 + i);
        for (let j = 0; j < 3; j++) {
          const b = 720 + i * 90 + j * 170;
          tone(ctx, bus, 'sine', b, b * 1.6, at + 0.09 + j * 0.035, 0.04, 0.12 - j * 0.02, 0.03);
        }
      });
      break;
    }
    case 'reload': {
      // The hammer drawn back on a revolver: a short scrape of metal as the thumb pulls it, the light click of the
      // sear catching, and then the heavier clack of it locking at full cock, with the frame knocking behind it.
      const bus = softLimit(ctx, out);
      const scrape = noise(ctx, bus, 0, 0.13, 'bandpass', 2200, 0.2, 3, 61);
      scrape.frequency.exponentialRampToValueAtTime(4200, 0.13);
      metalClick(ctx, bus, 0.14, 3800, 0.45, 63);
      metalClick(ctx, bus, 0.36, 2600, 0.7, 67, 240);
      break;
    }
    case 'clink': {
      // A glass bottle tapped: a tiny bright strike, then the glass rings with its own uneven overtones (higher ones
      // dying first), and a softer second tap from a neighbouring bottle.
      const bus = softLimit(ctx, out);
      const taps: [number, number, number][] = [[0, 2450, 0.34], [0.11, 3050, 0.18]];
      taps.forEach(([at, freq, peak], i) => {
        noise(ctx, bus, at, 0.006, 'highpass', 5000, peak * 1.4, 0.8, 79 + i);
        const partials: [number, number, number][] = [[1, 1, 0.42], [2.32, 0.5, 0.26], [4.25, 0.3, 0.14], [6.63, 0.18, 0.08]];
        for (const [ratio, level, dur] of partials) {
          const p = freq * ratio;
          tone(ctx, bus, 'sine', p, p * 0.997, at, dur, peak * level);
        }
      });
      break;
    }
    case 'spin': {
      // The cylinder spun with a thumb: a metal ratchet that runs down, one click for every chamber, on the same
      // times as the close-up's counter (trailer-fx.ts), so the picture clicks with the sound; a low whir of the
      // turning cylinder fades under the clicks as it slows.
      const bus = softLimit(ctx, out);
      const first = GUN_CHECK_TICKS[0];
      const last = GUN_CHECK_TICKS[GUN_CHECK_TICKS.length - 1];
      const whir = noise(ctx, bus, first - 0.02, last - first + 0.06, 'bandpass', 3200, 0.07, 2, 81);
      whir.frequency.exponentialRampToValueAtTime(1500, last + 0.04);
      GUN_CHECK_TICKS.forEach((at, i) => metalClick(ctx, bus, at, 4200 - i * 180, 0.5 - i * 0.03, 83 + i * 3));
      // …then it is snapped shut - the heaviest sound, steel on steel with the frame knocking - and the hammer
      // cocked: click, clack.
      const lock = GUN_CHECK_LOCK;
      metalClick(ctx, bus, lock, 2400, 0.8, 97, 200);
      tone(ctx, bus, 'sine', 140, 60, lock, 0.1, 0.45, 0.05);
      metalClick(ctx, bus, lock + 0.2, 3800, 0.42, 101);
      metalClick(ctx, bus, lock + 0.29, 2600, 0.65, 105, 240);
      break;
    }
    case 'heartbeat': {
      // Deep cinema double-thump heartbeat (lub-dub ... lub-dub) with tense sub rumble.
      for (const base of [0, 0.62]) {
        tone(ctx, out, 'sine', 85, 34, base, 0.16, 0.95, 0.05);
        tone(ctx, out, 'sine', 72, 30, base + 0.19, 0.14, 0.72, 0.05);
        noise(ctx, out, base, 0.08, 'lowpass', 240, 0.35);
      }
      break;
    }
    case 'fear': {
      // Dramatic suspense tremolo strings + sharp intake gasp!
      noise(ctx, out, 0, 0.24, 'bandpass', 1800, 0.55, 1.4, 73);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(520, 0.08);
      o1.frequency.linearRampToValueAtTime(640, 1.1);
      o2.frequency.setValueAtTime(552, 0.08);
      o2.frequency.linearRampToValueAtTime(685, 1.1);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 18;
      const depth = ctx.createGain();
      depth.gain.value = 14;
      lfo.connect(depth).connect(o1.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 2.2;
      const g = env(ctx, 0.08, 0.12, 0.55, 0.4, 0.42);
      o1.connect(bp); o2.connect(bp); bp.connect(g).connect(out);
      o1.start(0.08); o2.start(0.08); lfo.start(0.08);
      o1.stop(1.18); o2.stop(1.18); lfo.stop(1.18);
      break;
    }
    case 'intro': {
      // Cinematic Channel Intro: rising whoosh -> deep bass logo slam -> heroic brass power chord + sparkle chime!
      noise(ctx, out, 0, 0.35, 'bandpass', 1400, 0.5, 0.8, 79);
      tone(ctx, out, 'sine', 130, 38, 0.28, 0.55, 1.0, 0.08);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(out);
      for (const f of [146.8, 220, 293.7, 369.9, 440]) {
        tone(ctx, lp, 'sawtooth', f, f * 1.005, 0.3, 1.25, 0.16);
      }
      for (const [at, f] of [[0.35, 1174], [0.46, 1480], [0.58, 1760], [0.7, 2349]] as const) {
        tone(ctx, out, 'sine', f, f * 0.998, at, 0.75, 0.22);
      }
      break;
    }
    case 'siren': {
      // Wailing Indian/Bollywood police jeep siren (two full rise-fall cycles).
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(560, 0);
      o.frequency.linearRampToValueAtTime(1180, 0.35);
      o.frequency.linearRampToValueAtTime(560, 0.7);
      o.frequency.linearRampToValueAtTime(1180, 1.05);
      o.frequency.linearRampToValueAtTime(560, 1.4);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 1.6;
      o.connect(bp).connect(env(ctx, 0, 0.05, 1.15, 0.2, 0.45)).connect(out);
      o.start(0); o.stop(1.42);
      break;
    }
    case 'cash': {
      // Crisp register ka-ching + fluttering bill shimmer!
      noise(ctx, out, 0, 0.08, 'highpass', 3600, 0.5, 0.9, 83);
      tone(ctx, out, 'sine', 1568, 1565, 0.08, 0.9, 0.45);
      tone(ctx, out, 'sine', 2349, 2344, 0.14, 0.85, 0.38);
      tone(ctx, out, 'triangle', 3136, 3128, 0.18, 0.6, 0.2);
      break;
    }
    case 'cheer': {
      // Mass-hero crowd roar + celebratory seeti (whistle)!
      noise(ctx, out, 0, 1.55, 'bandpass', 950, 0.55, 0.7, 89);
      noise(ctx, out, 0.05, 1.4, 'bandpass', 2100, 0.3, 1.1, 97);
      tone(ctx, out, 'sine', 1900, 2950, 0.18, 0.24, 0.35);
      tone(ctx, out, 'sine', 2950, 2200, 0.42, 0.28, 0.3);
      break;
    }
    case 'sad': {
      // Mournful descending 3-note sad violin/trombone sigh.
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(out);
      for (const [at, f0, f1, dur] of [[0, 392, 370, 0.38], [0.42, 349, 330, 0.38], [0.84, 311, 261, 0.56]] as const) {
        tone(ctx, lp, 'sawtooth', f0, f1, at, dur, 0.26);
        tone(ctx, lp, 'triangle', f0 * 0.5, f1 * 0.5, at, dur, 0.18);
      }
      break;
    }
    case 'bleat': {
      // Offline fallback for goat bleat: fast nasal vibrato sawtooth.
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(340, 0);
      o.frequency.linearRampToValueAtTime(290, 0.8);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 26;
      const depth = ctx.createGain();
      depth.gain.value = 32;
      lfo.connect(depth).connect(o.frequency);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 2.4;
      o.connect(bp).connect(env(ctx, 0, 0.03, 0.45, 0.35, 0.65)).connect(out);
      o.start(0); lfo.start(0); o.stop(0.85); lfo.stop(0.85);
      break;
    }
    case 'sneaky': {
      // Offline fallback for sneaky pizzicato tiptoe steps.
      const notes = [261.6, 293.7, 311.1, 293.7, 261.6, 246.9, 261.6, 392.0];
      notes.forEach((f, i) => tone(ctx, out, 'triangle', f, f * 0.99, i * 0.19, 0.14, 0.48));
      break;
    }
    case 'rage': {
      // A low growl with a hiss of steam.
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(70, 0);
      o.frequency.linearRampToValueAtTime(95, 1.1);
      const trem = ctx.createOscillator();
      trem.frequency.value = 28;
      const depth = ctx.createGain();
      depth.gain.value = 0.35;
      const amp = ctx.createGain();
      amp.gain.value = 0.5;
      trem.connect(depth).connect(amp.gain);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      o.connect(amp).connect(lp).connect(env(ctx, 0, 0.08, 0.6, 0.5, 0.8)).connect(out);
      o.start(0); trem.start(0); o.stop(1.25); trem.stop(1.25);
      noise(ctx, out, 0.5, 0.75, 'highpass', 5000, 0.35, 0.6, 9);
      break;
    }
  }
  const buffer = await ctx.startRendering();
  fitPeak(buffer, 0.97);
  return buffer;
}

/**
 * Scales a rendered effect down, only if it has to, so its loudest sample sits at `ceiling`: the last guard against a
 * stack of layers clipping when the effect is mixed under the dialogue. Quieter effects are left exactly as they are.
 */
export function fitPeak(buffer: AudioBuffer, ceiling: number): void {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak <= ceiling) return;
  const scale = ceiling / peak;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] *= scale;
  }
}
