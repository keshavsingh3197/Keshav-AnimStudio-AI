/**
 * Trailer / spoof looks: the camera punches, screen shakes, speed lines, particles (fire, smoke,
 * flying money, dust, sparks, confetti, rain), white flashes, sepia flashbacks and slammed title
 * cards ("IN A WORLD…") of a movie-trailer spoof, written in a script line as tags like the sound
 * effects are:
 *
 *   [Pappu]: (angry) [zoom_in] Samosa nahi milega? [shake] [fire]
 *   [CARD]: IN A WORLD… WHERE SAMOSAS RULE
 *
 * A look starts where its tag is in the line and lasts to the line's end (at least its own minimum);
 * a burst (shake, flash, sparks, dust, zoom-out) lasts only its own moment. The timing comes from the script alone. Drawn live on the canvas over the cartoon, with no
 * server render; particles are seeded, so scrubbing, replaying and recording draw the same frames.
 * Pure maths except `drawLooks`. Tested in trailer-fx.spec.ts.
 */

export type TrailerLook =
  | 'zoom-in' | 'zoom-out' | 'shake' | 'speed-lines' | 'fire' | 'smoke' | 'money' | 'dust'
  | 'sparks' | 'confetti' | 'rain' | 'flash' | 'flashback' | 'card'
  | 'explosion' | 'glow' | 'red-tint' | 'wind'
  | 'fade-in' | 'fade-out' | 'night' | 'crowd' | 'flicker'
  | 'news' | 'mono' | 'dashboard' | 'truck' | 'truck-open' | 'gun-check';

export interface TrailerLookInfo {
  readonly id: TrailerLook;
  /** The tag to write, as shown in the guide. */
  readonly tag: string;
  readonly label: string;
  readonly icon: string;
  /** The shortest time it shows, seconds, even at the end of a line. */
  readonly seconds: number;
  /** A hit (shake, flash…): it lasts just its seconds, not the rest of the line. */
  readonly burst?: boolean;
  /** Something that stays once it has happened (an opened truck): it lasts to the end of its scene. */
  readonly hold?: boolean;
}

export const TRAILER_LOOKS: readonly TrailerLookInfo[] = [
  { id: 'zoom-in', tag: 'zoom_in', label: 'Camera punches in on the speaker', icon: '🔍', seconds: 1.2 },
  { id: 'zoom-out', tag: 'zoom_out', label: 'Camera pulls back from a close-up', icon: '🔭', seconds: 1.2, burst: true },
  { id: 'shake', tag: 'shake', label: 'Screen shake (earthquake, punch, angry shout)', icon: '📳', seconds: 0.8, burst: true },
  { id: 'speed-lines', tag: 'speed_lines', label: 'Anime speed lines (chase, charge, shock)', icon: '💨', seconds: 1 },
  { id: 'fire', tag: 'fire', label: 'Flames rise (also the rage growl)', icon: '🔥', seconds: 1.6 },
  { id: 'smoke', tag: 'smoke', label: 'Smoke clouds', icon: '🌫️', seconds: 1.6 },
  { id: 'money', tag: 'money', label: 'Currency notes rain down', icon: '💸', seconds: 2 },
  { id: 'dust', tag: 'dust', label: 'Dust burst at the feet', icon: '🌪️', seconds: 1.2, burst: true },
  { id: 'sparks', tag: 'sparks', label: 'Sparks burst (clash, hero entry)', icon: '✨', seconds: 1, burst: true },
  { id: 'confetti', tag: 'confetti', label: 'Confetti (victory)', icon: '🎉', seconds: 2 },
  { id: 'rain', tag: 'rain', label: 'Rain (sad or dramatic)', icon: '🌧️', seconds: 2 },
  { id: 'flash', tag: 'flash', label: 'White flash (camera flare, cut)', icon: '⚡', seconds: 0.45, burst: true },
  { id: 'flashback', tag: 'flashback', label: 'Sepia flashback with a vignette', icon: '🎞️', seconds: 2 },
  { id: 'card', tag: 'card: TEXT', label: 'Trailer title card slammed on black', icon: '🎬', seconds: 2.2 },
  { id: 'explosion', tag: 'explosion', label: 'Explosion: fireball, smoke ring and a big shake', icon: '💥', seconds: 1.4, burst: true },
  { id: 'glow', tag: 'glow', label: 'Hero glow: lens flare and light rays (slow-motion entry)', icon: '🌟', seconds: 1.5 },
  { id: 'red-tint', tag: 'red_tint', label: 'Red rage tint over the picture', icon: '🟥', seconds: 1.4 },
  { id: 'wind', tag: 'wind', label: 'Wind: leaves and papers blow across', icon: '🍃', seconds: 2 },
  { id: 'fade-in', tag: 'fade_in', label: 'Fade up from black (the start of a scene)', icon: '🌅', seconds: 1, burst: true },
  { id: 'fade-out', tag: 'fade_out', label: 'Fade to black by the end of the line (the end of a scene)', icon: '🌑', seconds: 1 },
  { id: 'night', tag: 'night', label: 'Moonlit night: dark blue light with a vignette', icon: '🌙', seconds: 2 },
  { id: 'crowd', tag: 'crowd', label: 'A cheering crowd of silhouettes along the bottom (hero entry, big speech)', icon: '👥', seconds: 2 },
  { id: 'flicker', tag: 'firelight', label: 'Firelight: warm light flickering over the scene (campfire, torches)', icon: '🕯️', seconds: 2 },
  { id: 'news', tag: 'news: TEXT', label: 'News camera: REC and LIVE in the frame, with a BREAKING NEWS strip of your words', icon: '📹', seconds: 2 },
  { id: 'mono', tag: 'bw_flashback', label: 'Black-and-white flashback with a soft vignette', icon: '🎞️', seconds: 2 },
  { id: 'truck', tag: 'parked_truck', label: 'A lorry parked at the edge of the frame, its back doors shut (use as a scene look; add ": left" for the other side)', icon: '🚚', seconds: 2 },
  { id: 'truck-open', tag: 'truck_open', label: 'The lorry\'s back doors swing open and its load pours out in a heap; it stays open for the rest of the scene', icon: '📦', seconds: 4, hold: true },
  { id: 'dashboard', tag: 'dashboard', label: "Driver's view: steering wheel and speed dials across the bottom (driving scenes)", icon: '🏎️', seconds: 2 },
  { id: 'gun-check', tag: 'gun_check', label: 'Revolver close-up: the cylinder spins and clicks round every bullet (6/6), then locks', icon: '🔫', seconds: 1.7, burst: true },
];

const INFO = new Map(TRAILER_LOOKS.map((l) => [l.id, l]));

export function lookInfo(look: TrailerLook): TrailerLookInfo {
  return INFO.get(look)!;
}

/** Other words for each look (letters only, lower case), so the tag you'd naturally type works. */
const ALIASES: Record<string, TrailerLook> = {
  zoomin: 'zoom-in', closeup: 'zoom-in', punchin: 'zoom-in', zoomout: 'zoom-out', pullback: 'zoom-out',
  shake: 'shake', camerashake: 'shake', screenshake: 'shake', earthquake: 'shake', tremor: 'shake',
  speedlines: 'speed-lines', speedline: 'speed-lines', actionlines: 'speed-lines',
  fire: 'fire', flames: 'fire', aag: 'fire', smoke: 'smoke', dhuan: 'smoke',
  money: 'money', cash: 'money', notes: 'money', paisa: 'money', rupees: 'money',
  dust: 'dust', dhool: 'dust', sparks: 'sparks', spark: 'sparks', confetti: 'confetti',
  rain: 'rain', baarish: 'rain', flash: 'flash', flare: 'flash', whiteflash: 'flash',
  flashback: 'flashback', sepia: 'flashback', card: 'card', titlecard: 'card', title: 'card',
  explosion: 'explosion', explode: 'explosion', blast: 'explosion', boom: 'explosion', dhamaka: 'explosion', bomb: 'explosion',
  glow: 'glow', lensflare: 'glow', heroglow: 'glow', shine: 'glow', heroentry: 'glow', godrays: 'glow',
  redtint: 'red-tint', redscreen: 'red-tint', angrytint: 'red-tint', gussatint: 'red-tint', bloodred: 'red-tint',
  wind: 'wind', leaves: 'wind', hawa: 'wind', toofan: 'wind', storm: 'wind', aandhi: 'wind',
  fadein: 'fade-in', fadeup: 'fade-in', fadefromblack: 'fade-in',
  fadeout: 'fade-out', fadetoblack: 'fade-out', fade: 'fade-out', blackout: 'fade-out',
  night: 'night', moonlight: 'night', raat: 'night', chandni: 'night', nightlight: 'night',
  crowd: 'crowd', bheed: 'crowd', audience: 'crowd', cheer: 'crowd', cheering: 'crowd', fans: 'crowd', janta: 'crowd',
  news: 'news', breakingnews: 'news', breaking: 'news', livenews: 'news', rec: 'news', newscamera: 'news', khabar: 'news',
  bwflashback: 'mono', bw: 'mono', blackandwhite: 'mono', mono: 'mono', grayscale: 'mono', greyscale: 'mono',
  parkedtruck: 'truck', truckparked: 'truck', parkedlorry: 'truck', lorryparked: 'truck', khadatruck: 'truck',
  truckopen: 'truck-open', opentruck: 'truck-open', lorryopen: 'truck-open', openlorry: 'truck-open', truckkholo: 'truck-open', opendoors: 'truck-open',
  dashboard: 'dashboard', steering: 'dashboard', cockpit: 'dashboard', driverview: 'dashboard', drivingpov: 'dashboard',
  guncheck: 'gun-check', gunclose: 'gun-check', bulletcheck: 'gun-check', cylinder: 'gun-check', revolver: 'gun-check', bullets: 'gun-check', rounds: 'gun-check', chambers: 'gun-check',
  firelight: 'flicker', flicker: 'flicker', campfire: 'flicker', bonfire: 'flicker', alaav: 'flicker', torch: 'flicker', mashaal: 'flicker',
};

/** The look a tag names, or null when it names none. */
export function lookFromTag(tag: string): TrailerLook | null {
  return ALIASES[tag.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}

/** A look going off in a scene, on the scene's own clock. */
export interface LookCue {
  readonly look: TrailerLook;
  /** Seconds from the scene's start. */
  readonly at: number;
  /** When it stops, seconds from the scene's start. */
  readonly until: number;
  /** A title card's words. */
  readonly word: string | null;
}

/** A look's cue from where its tag sits in a line (pos 0-1) and the line's times: a burst lasts its own seconds, the rest to the line's end. */
export function lookCue(look: TrailerLook, pos: number, start: number, end: number, word: string | null = null): LookCue {
  const at = start + Math.min(1, Math.max(0, pos)) * (end - start);
  const info = lookInfo(look);
  return { look, at, until: info.burst ? at + info.seconds : Math.max(end, at + info.seconds), word };
}

/** A look laid over a whole scene (the scene line's look=…). */
export function sceneLookCue(look: TrailerLook, duration: number): LookCue {
  return { look, at: 0, until: Math.max(duration, 0.1), word: null };
}

export interface ActiveLook {
  readonly cue: LookCue;
  /** 0 at its start, 1 at its end. */
  readonly k: number;
  /** Seconds since it started. */
  readonly age: number;
  readonly index: number;
}

/** The looks showing at that moment. */
export function activeLooks(cues: readonly LookCue[], local: number): ActiveLook[] {
  const out: ActiveLook[] = [];
  cues.forEach((cue, index) => {
    if (local < cue.at || local >= cue.until) return;
    const age = local - cue.at;
    out.push({ cue, k: age / Math.max(0.01, cue.until - cue.at), age, index });
  });
  return out;
}

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/** How far in the camera is (1 = the whole frame) from the zoom looks showing. */
export function lookZoom(active: readonly ActiveLook[]): number {
  let zoom = 1;
  for (const a of active) {
    // A fast punch (a third of a second), held: the Cartoon Smash close-up.
    if (a.cue.look === 'zoom-in') zoom = Math.max(zoom, 1 + 0.55 * easeOut(a.age / 0.3));
    else if (a.cue.look === 'zoom-out') zoom = Math.max(zoom, 1.55 - 0.55 * easeOut(a.age / 0.9));
  }
  return zoom;
}

/** How far the frame is knocked off centre by a shake, px: hard at first, settling to a rumble. */
export function lookShake(active: readonly ActiveLook[], W: number): { dx: number; dy: number } {
  let dx = 0;
  let dy = 0;
  for (const a of active) {
    if (a.cue.look !== 'shake' && a.cue.look !== 'explosion') continue;
    const s = (a.cue.look === 'explosion' ? 0.03 : 0.018) * W * (0.4 + 0.6 * Math.max(0, 1 - a.age / 0.6));
    dx += Math.sin(a.age * 63) * s;
    dy += Math.cos(a.age * 51) * s * 0.7;
  }
  return { dx, dy };
}

/** Whether a title card covers the picture (so the caption under it is left out). */
export function cardShowing(active: readonly ActiveLook[]): boolean {
  return active.some((a) => a.cue.look === 'card');
}

/** A repeatable 0-1 number for particle `i` of cue `seed`. */
export function rand(seed: number, i: number, salt = 0): number {
  const x = Math.sin(seed * 127.1 + i * 311.7 + salt * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/** How tall each wide-screen bar is, px. */
export function letterboxBar(W: number, H: number): number {
  return Math.round(Math.min(H * 0.1, Math.max(0, (H - W / 2.39) / 2)) || H * 0.08);
}

/**
 * The part of the picture a framed look (the news camera) is drawn in: clear of the wide-screen bars, and clear of the
 * two caption lines at the bottom, so its REC and battery are not cut off and its strip is not written over.
 */
export function lookFrame(W: number, H: number, letterbox: boolean, captions: boolean): { top: number; bottom: number } {
  const bar = letterbox ? letterboxBar(W, H) : 0;
  const captionRoom = captions ? Math.ceil(H * 0.05 + 2 * Math.round(Math.min(W, H) * 0.045) * 1.3) : 0;
  return { top: bar, bottom: Math.max(bar, captionRoom) };
}

/** Black bars at the top and bottom, the wide-screen trailer frame. */
export function drawLetterbox(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const bar = letterboxBar(W, H);
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, bar);
  ctx.fillRect(0, H - bar, W, bar);
  ctx.restore();
}

/** Draws the overlay looks showing (everything except the camera's zoom and shake) over the picture. */
export function drawLooks(
  ctx: CanvasRenderingContext2D, active: readonly ActiveLook[], W: number, H: number,
  frame: { readonly top: number; readonly bottom: number } = { top: 0, bottom: 0 },
  /** 'inset': the 3D stage has its own close-ups, so the revolver check is a small round window in the corner instead of covering the picture. */
  style: 'full' | 'inset' = 'full',
): void {
  const order: TrailerLook[] = [
    'flashback', 'mono', 'night', 'flicker', 'red-tint', 'rain', 'wind', 'smoke', 'fire', 'dust', 'crowd', 'speed-lines',
    'truck', 'truck-open', 'explosion', 'sparks', 'money', 'confetti', 'glow', 'gun-check', 'dashboard', 'news', 'flash', 'fade-in', 'fade-out', 'card',
  ];
  const sorted = [...active].sort((a, b) => order.indexOf(a.cue.look) - order.indexOf(b.cue.look));
  const opened = active.some((a) => a.cue.look === 'truck-open');
  for (const a of sorted) {
    // Once the lorry has been opened, the shut one parked in the scene is the same lorry: it is not drawn twice.
    if (opened && a.cue.look === 'truck') continue;
    ctx.save();
    switch (a.cue.look) {
      case 'flashback': drawFlashback(ctx, a, W, H); break;
      case 'rain': drawRain(ctx, a, W, H); break;
      case 'smoke': drawSmoke(ctx, a, W, H); break;
      case 'fire': drawFire(ctx, a, W, H); break;
      case 'dust': drawDust(ctx, a, W, H); break;
      case 'speed-lines': drawSpeedLines(ctx, a, W, H); break;
      case 'sparks': drawSparks(ctx, a, W, H); break;
      case 'money': drawMoney(ctx, a, W, H); break;
      case 'confetti': drawConfetti(ctx, a, W, H); break;
      case 'flash': drawFlash(ctx, a, W, H); break;
      case 'card': drawCard(ctx, a, W, H); break;
      case 'explosion': drawExplosion(ctx, a, W, H); break;
      case 'glow': drawGlow(ctx, a, W, H); break;
      case 'gun-check': drawGunCheck(ctx, a, W, H, style === 'inset', frame.top, frame.bottom); break;
      case 'red-tint': drawRedTint(ctx, a, W, H); break;
      case 'wind': drawWind(ctx, a, W, H); break;
      case 'fade-in': drawFade(ctx, 1 - easeOut(a.k), W, H); break;
      case 'fade-out': drawFade(ctx, a.k, W, H); break;
      case 'night': drawNight(ctx, a, W, H); break;
      case 'crowd': drawCrowd(ctx, a, W, H); break;
      case 'flicker': drawFlicker(ctx, a, W, H); break;
      case 'news':
        ctx.translate(0, frame.top);
        drawNews(ctx, a, W, Math.max(H * 0.5, H - frame.top - frame.bottom));
        break;
      case 'mono': drawMono(ctx, a, W, H); break;
      case 'dashboard': drawDashboard(ctx, a, W, H); break;
      case 'truck': drawTruck(ctx, a, W, H, 0, 0); break;
      case 'truck-open': drawTruck(ctx, a, W, H, truckDoors(a.age), truckSpill(a.age)); break;
      default: break;
    }
    ctx.restore();
  }
}

/** How far the lorry's doors have swung, 0 shut to 1 wide open: a beat of rattling, then they fly open. */
export function truckDoors(age: number): number {
  return easeOut((age - 0.5) / 0.9);
}

/** How much of the load has poured out, 0 to 1: it starts as the doors clear and takes about two and a half seconds. */
export function truckSpill(age: number): number {
  return Math.min(1, Math.max(0, (age - 1.1) / 2.5));
}

/** Which edge of the frame the lorry stands at: the right, unless its tag says left ([truck_open: left]). */
export function truckSide(word: string | null): -1 | 1 {
  return /^(left|baen|bayen|बाएँ|बाएं)$/i.test((word ?? '').trim()) ? -1 : 1;
}

/**
 * A lorry seen from behind at the edge of the frame. `doors` swings its two back doors open (0-1) and `spill` pours
 * its load out into a heap on the ground towards the middle of the frame (0-1), with dust coming up off it.
 */
function drawTruck(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number, doors: number, spill: number): void {
  const side = truckSide(a.cue.word);
  const m = Math.min(W, H);
  const floor = H * 0.88;
  const w = m * 0.44;
  const h = m * 0.44;
  // Drawn as if on the right; mirrored for the left.
  ctx.translate(side > 0 ? 0 : W, 0);
  ctx.scale(side, 1);
  // Only its back end is in the frame, so it does not stand in front of the people.
  const x = W - w * 0.62;
  const top = floor - h - m * 0.09;
  // It rattles before the doors give.
  const rattle = doors < 0.05 && a.age > 0.1 && a.cue.look === 'truck-open' ? Math.sin(a.age * 60) * m * 0.004 : 0;
  ctx.translate(rattle, 0);
  // Wheels, mudguards and the bumper.
  ctx.fillStyle = '#111827';
  for (const wx of [x + w * 0.16, x + w * 0.84]) {
    ctx.beginPath();
    ctx.ellipse(wx, floor - m * 0.055, m * 0.045, m * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#374151';
  ctx.fillRect(x - w * 0.02, floor - m * 0.13, w * 1.04, m * 0.045);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x + w * 0.02, floor - m * 0.125, w * 0.08, m * 0.03);
  ctx.fillRect(x + w * 0.9, floor - m * 0.125, w * 0.08, m * 0.03);
  // The body, and the dark inside seen once the doors part.
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x, top, w, h);
  ctx.fillStyle = '#0b0f19';
  const ix = x + w * 0.06;
  const iy = top + h * 0.07;
  const iw = w * 0.88;
  const ih = h * 0.88;
  ctx.fillRect(ix, iy, iw, ih);
  // What is left of the load, sinking as it pours out.
  const lump = (cx: number, cy: number, r: number, i: number) => {
    ctx.fillStyle = i % 3 === 0 ? '#44403c' : i % 3 === 1 ? '#292524' : '#1c1917';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * (1 + 0.3 * rand(a.index, i, 7)), r * (0.75 + 0.2 * rand(a.index, i, 8)), rand(a.index, i, 9) * 3, 0, Math.PI * 2);
    ctx.fill();
  };
  if (doors > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    for (let i = 0; i < 22; i++) {
      const row = Math.floor(i / 6);
      lump(ix + iw * (0.1 + 0.16 * (i % 6) + 0.05 * rand(a.index, i, 1)), iy + ih * (0.95 - row * 0.2 + spill * 0.75), m * 0.045, i);
    }
    ctx.restore();
  }
  // The two doors, hinged at the body's edges: they narrow as they swing, then show their backs past square.
  const swing = Math.cos(doors * 1.95);
  for (const hinge of [-1, 1]) {
    const hx = hinge < 0 ? ix : ix + iw;
    const dw = (iw / 2) * swing * -hinge;
    const lean = (1 - Math.abs(swing)) * m * 0.02 * (swing < 0 ? 1.6 : 1);
    ctx.fillStyle = swing >= 0 ? '#b45309' : '#78350f';
    ctx.beginPath();
    ctx.moveTo(hx, iy);
    ctx.lineTo(hx + dw, iy - lean);
    ctx.lineTo(hx + dw, iy + ih + lean);
    ctx.lineTo(hx, iy + ih);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = Math.max(1.5, m * 0.004);
    ctx.stroke();
    if (Math.abs(swing) > 0.25) {
      // A locking bar on each door.
      ctx.beginPath();
      ctx.moveTo(hx + dw * 0.8, iy + ih * 0.12);
      ctx.lineTo(hx + dw * 0.8, iy + ih * 0.88);
      ctx.stroke();
    }
  }
  ctx.translate(-rattle, 0);
  if (spill <= 0) return;
  // The heap on the ground, growing towards the middle of the frame, and the lumps still in the air.
  const reach = m * 0.5 * easeOut(spill);
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, floor + m * 0.01);
  ctx.quadraticCurveTo(x - reach * 0.35, floor - m * 0.26 * easeOut(spill), x - reach, floor + m * 0.01);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 30; i++) {
    const start = (i / 30) * 0.8;
    const k = Math.min(1, Math.max(0, (spill - start) / 0.2));
    if (k <= 0) continue;
    const landX = x + w * 0.3 - reach * (0.05 + 0.9 * rand(a.index, i, 2));
    const landY = floor - m * 0.2 * easeOut(spill) * (1 - Math.abs((landX - (x - reach * 0.35)) / (reach * 0.9 + 1))) * rand(a.index, i, 3);
    const fromX = ix + iw * (0.2 + 0.6 * rand(a.index, i, 4));
    const fromY = iy + ih * 0.85;
    // Out of the back, up a little, and down onto the heap.
    lump(fromX + (landX - fromX) * k, fromY + (landY - fromY) * k * k - Math.sin(Math.PI * k) * m * 0.07, m * (0.028 + 0.022 * rand(a.index, i, 5)), i);
  }
  // Dark dust rolling up off the heap while it lands, thinning afterwards.
  const dust = Math.min(1, spill * 3) * (spill < 1 ? 1 : Math.max(0.25, 1 - (a.age - 3.6) / 3));
  for (let i = 0; i < 14; i++) {
    const drift = (a.age * (0.12 + 0.1 * rand(a.index, i, 11)) + rand(a.index, i, 12)) % 1;
    ctx.globalAlpha = 0.42 * dust * (1 - drift);
    ctx.fillStyle = i % 2 ? '#57534e' : '#3f3a36';
    ctx.beginPath();
    ctx.arc(x + w * 0.2 - reach * rand(a.index, i, 13), floor - m * (0.05 + 0.38 * drift), m * (0.05 + 0.07 * drift), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Fades a look in and out over its edges. */
function edgeFade(a: ActiveLook, inSec = 0.2, outSec = 0.3): number {
  const left = a.cue.until - a.cue.at - a.age;
  return Math.min(1, a.age / inSec, Math.max(0, left) / outSec);
}

/** The news strip's words: the tag's own, else BREAKING NEWS. */
export function newsText(word: string | null): string {
  const w = (word ?? '').trim();
  return w ? w.toUpperCase() : 'BREAKING NEWS';
}

/**
 * The marks of a camera's focus scale, left to right: x from -1 to 1 across the scale, a number under every whole
 * step (3 2 1 0 1 2 3) and a short unnumbered tick at every half step between them.
 */
export function focusMarks(steps = 3): { x: number; label: string | null }[] {
  const n = Math.max(1, Math.min(6, Math.floor(steps)));
  const out: { x: number; label: string | null }[] = [];
  for (let i = -n * 2; i <= n * 2; i++) out.push({ x: i / (n * 2), label: i % 2 === 0 ? String(Math.abs(i / 2)) : null });
  return out;
}

function drawNews(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.2, 0.3);
  const m = Math.min(W, H);
  ctx.globalAlpha = f;
  // The viewfinder's corner brackets.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, m * 0.006);
  const pad = m * 0.05;
  const arm = m * 0.08;
  for (const [x, y, dx, dy] of [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * arm);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * arm, y);
    ctx.stroke();
  }
  // REC with a blinking dot, a battery, LIVE and a running clock.
  const font = Math.round(m * 0.045);
  ctx.font = `700 ${font}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  if (Math.floor(a.age * 2) % 2 === 0) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(W - pad - m * 0.2, pad + m * 0.05, font * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('REC', W - pad - m * 0.17, pad + m * 0.05);
  ctx.strokeRect(pad + m * 0.03, pad + m * 0.03, m * 0.09, m * 0.04);
  ctx.fillRect(pad + m * 0.035, pad + m * 0.035, m * 0.06, m * 0.03);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(W / 2 - m * 0.07, pad + m * 0.02, m * 0.14, m * 0.06);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('LIVE', W / 2, pad + m * 0.05);
  const secs = Math.floor(a.age);
  ctx.textAlign = 'left';
  ctx.fillText(`00:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, pad + m * 0.03, H - pad - m * 0.16);
  // The camera's own read-outs: the aperture by the clock, a centre cross, and the focus scale with its needle.
  ctx.textAlign = 'right';
  ctx.fillText('F5.6', W - pad - m * 0.03, H - pad - m * 0.16);
  ctx.lineWidth = Math.max(1, m * 0.003);
  ctx.beginPath();
  ctx.moveTo(W / 2 - m * 0.03, H / 2);
  ctx.lineTo(W / 2 + m * 0.03, H / 2);
  ctx.moveTo(W / 2, H / 2 - m * 0.03);
  ctx.lineTo(W / 2, H / 2 + m * 0.03);
  ctx.stroke();
  const scaleW = m * 0.34;
  const scaleY = H - pad - m * 0.17;
  ctx.font = `600 ${Math.round(font * 0.55)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.beginPath();
  for (const mark of focusMarks()) {
    const x = W / 2 + mark.x * scaleW;
    ctx.moveTo(x, scaleY);
    ctx.lineTo(x, scaleY - m * (mark.label ? 0.022 : 0.012));
    if (mark.label) ctx.fillText(mark.label, x, scaleY + font * 0.45);
  }
  ctx.stroke();
  // The needle hunts a little, the way a hand-held camera does.
  const needle = W / 2 + Math.sin(a.age * 1.7) * scaleW * 0.18;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(needle, scaleY - m * 0.026);
  ctx.lineTo(needle - m * 0.008, scaleY - m * 0.042);
  ctx.lineTo(needle + m * 0.008, scaleY - m * 0.042);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  // The BREAKING NEWS strip along the bottom, its words scrolling.
  const bandH = m * 0.08;
  const y = H - pad - bandH;
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, y, W * 0.24, bandH);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fillRect(W * 0.24, y, W * 0.76, bandH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(bandH * 0.45)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('BREAKING', W * 0.12, y + bandH / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(W * 0.24, y, W * 0.76, bandH);
  ctx.clip();
  ctx.textAlign = 'left';
  const text = newsText(a.cue.word);
  const tw = ctx.measureText(text).width + W * 0.2;
  const x = W - ((a.age * W * 0.18) % (tw + W * 0.76));
  ctx.fillText(text, x, y + bandH / 2);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawMono(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.35, 0.35);
  ctx.globalAlpha = f;
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawDashboard(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.25, 0.3);
  const m = Math.min(W, H);
  ctx.globalAlpha = f;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = Math.max(2, m * 0.006);
  // The dashboard across the bottom.
  const top = H * 0.62;
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.moveTo(0, top + H * 0.06);
  ctx.quadraticCurveTo(W / 2, top - H * 0.04, W, top + H * 0.06);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Three dials: rev counter, speed, fuel; the needles move with the drive.
  const speed = 0.55 + 0.35 * Math.sin(a.age * 1.7) * Math.sin(a.age * 0.6 + 1);
  const dials: [number, number, number][] = [[W * 0.3, m * 0.12, speed * 0.9], [W * 0.5, m * 0.16, speed], [W * 0.7, m * 0.12, 0.7]];
  for (const [x, r, v] of dials) {
    const y = top + H * 0.14;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1, m * 0.003);
    for (let i = 0; i <= 8; i++) {
      const ang = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * r * 0.78, y + Math.sin(ang) * r * 0.78);
      ctx.lineTo(x + Math.cos(ang) * r * 0.92, y + Math.sin(ang) * r * 0.92);
      ctx.stroke();
    }
    const ang = Math.PI * 0.75 + Math.min(1, Math.max(0, v)) * Math.PI * 1.5;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(2, m * 0.006);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * r * 0.75, y + Math.sin(ang) * r * 0.75);
    ctx.stroke();
    ctx.strokeStyle = '#111827';
  }
  // The steering wheel, turning a little.
  const cx = W / 2;
  const cy = H * 1.02;
  const R = m * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(a.age * 1.3) * 0.12);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = m * 0.05;
  ctx.beginPath();
  ctx.arc(0, 0, R, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.lineWidth = m * 0.035;
  for (const ang of [Math.PI * 1.2, Math.PI * 1.8]) {
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.2);
    ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R);
    ctx.stroke();
  }
  ctx.restore();
}

/** Black over the picture, `alpha` 0 (none) to 1 (all black). */
function drawFade(ctx: CanvasRenderingContext2D, alpha: number, W: number, H: number): void {
  ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}

/** How strong firelight is at `age` seconds: a few out-of-step waves, so it never looks like a loop. */
export function flickerLevel(age: number, seed = 0): number {
  const w = Math.sin(age * 9.1 + seed) * 0.5 + Math.sin(age * 23.7 + seed * 2) * 0.3 + Math.sin(age * 4.3 + seed * 3) * 0.2;
  return 0.5 + 0.5 * w;
}

function drawNight(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.4, 0.4);
  ctx.globalAlpha = 0.6 * f;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#3b4a8a';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = f;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(5,10,30,0)');
  g.addColorStop(1, 'rgba(5,10,30,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawFlicker(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.3, 0.4);
  const level = flickerLevel(a.age, a.index);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(W * 0.2, H * 0.9, 0, W * 0.2, H * 0.9, Math.max(W, H) * (0.55 + 0.1 * level));
  g.addColorStop(0, `rgba(255,140,40,${(0.32 * f * (0.6 + 0.4 * level)).toFixed(3)})`);
  g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.18 * f * (1 - level);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}

function drawCrowd(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.3, 0.4);
  // Rises into frame, then bobs; every head has its own beat and some wave their arms.
  const rise = (1 - easeOut(a.age / 0.5)) * H * 0.12;
  ctx.globalAlpha = 0.92 * f;
  ctx.fillStyle = '#0f0f18';
  const n = Math.max(10, Math.round(W / 70));
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < n; i++) {
      const x = ((i + (row ? 0.5 : 0)) / n) * W + (rand(a.index, i, row) - 0.5) * (W / n) * 0.5;
      const bob = Math.abs(Math.sin(a.age * (5 + 3 * rand(a.index, i, 4 + row)) + i)) * H * 0.02;
      const r = H * (row ? 0.045 : 0.038) * (0.85 + 0.3 * rand(a.index, i, 6));
      const y = H * (row ? 1.0 : 0.94) - bob + rise;
      ctx.beginPath();
      ctx.arc(x, y - r * 1.9, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.6, r * 1.6, r * 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      if (rand(a.index, i, 7 + row) < 0.45) {
        const wave = Math.sin(a.age * 8 + i) * 0.35;
        ctx.save();
        ctx.translate(x + r * 1.1, y - r * 0.4);
        ctx.rotate(-0.5 + wave);
        ctx.fillRect(-r * 0.25, -r * 2.6, r * 0.5, r * 2.6);
        ctx.restore();
      }
    }
  }
}

function drawFlashback(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.35, 0.35);
  ctx.globalAlpha = f;
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#e0b878';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(40,20,0,0)');
  g.addColorStop(1, 'rgba(40,20,0,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Film grain: a few flickering scratches.
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = Math.max(1, W / 900);
  const frame = Math.floor(a.age * 12);
  for (let i = 0; i < 3; i++) {
    const x = rand(frame, i) * W;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand(frame, i, 1) - 0.5) * 8, H);
    ctx.stroke();
  }
  ctx.font = `700 ${Math.round(H * 0.035)}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('FLASHBACK', W * 0.04, H * 0.16);
}

function drawRain(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  ctx.globalAlpha = 0.55 * edgeFade(a);
  ctx.strokeStyle = '#bcd7ff';
  ctx.lineWidth = Math.max(1, W / 700);
  const n = 90;
  for (let i = 0; i < n; i++) {
    const speed = H * (1.6 + rand(a.index, i, 2));
    const y = ((rand(a.index, i, 1) * H + a.age * speed) % (H * 1.1)) - H * 0.05;
    const x = rand(a.index, i) * W * 1.1 - W * 0.05;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - W * 0.006, y + H * 0.045);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.12 * edgeFade(a);
  ctx.fillStyle = '#0b1a33';
  ctx.fillRect(0, 0, W, H);
}

function drawSmoke(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.3, 0.5);
  for (let i = 0; i < 16; i++) {
    const life = (a.age * 0.35 + rand(a.index, i)) % 1;
    const x = W * (0.05 + 0.9 * rand(a.index, i, 1)) + Math.sin(a.age + i) * W * 0.03;
    const y = H * (1.05 - life * 0.9);
    const r = H * (0.08 + 0.18 * life);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(120,120,128,${(0.5 * (1 - life) * f).toFixed(3)})`);
    g.addColorStop(1, 'rgba(120,120,128,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFire(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.15, 0.4);
  // A hot glow along the bottom.
  const glow = ctx.createLinearGradient(0, H, 0, H * 0.55);
  glow.addColorStop(0, `rgba(255,90,0,${(0.55 * f).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,90,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const life = (a.age * (0.9 + rand(a.index, i, 3)) + rand(a.index, i)) % 1;
    const x = W * rand(a.index, i, 1) + Math.sin(a.age * 6 + i) * W * 0.01;
    const y = H * (1.02 - life * (0.35 + 0.25 * rand(a.index, i, 2)));
    const r = H * 0.045 * (1 - life) + 1;
    ctx.fillStyle = life < 0.35 ? `rgba(255,240,150,${(0.9 * f).toFixed(3)})` : `rgba(255,${Math.round(150 - life * 120)},0,${((1 - life) * 0.8 * f).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDust(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const k = Math.min(1, a.age / 1.2);
  ctx.globalAlpha = (1 - k) * 0.85;
  for (let i = 0; i < 24; i++) {
    const side = rand(a.index, i) < 0.5 ? -1 : 1;
    const x = W / 2 + side * W * (0.05 + 0.4 * rand(a.index, i, 1)) * easeOut(k * 1.5);
    const y = H * (0.86 - 0.08 * rand(a.index, i, 2) * k);
    const r = H * (0.03 + 0.06 * rand(a.index, i, 3)) * (0.6 + k);
    ctx.fillStyle = i % 2 ? '#c8a878' : '#a98c62';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const frame = Math.floor(a.age * 20);
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.hypot(W, H) * 0.6;
  ctx.globalAlpha = 0.75 * edgeFade(a, 0.1, 0.2);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const ang = (i / 60) * Math.PI * 2 + rand(frame, i) * 0.08;
    const inner = R * (0.42 + 0.25 * rand(frame, i, 1));
    const width = 0.006 + 0.012 * rand(frame, i, 2);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang - width) * R, cy + Math.sin(ang - width) * R);
    ctx.lineTo(cx + Math.cos(ang + width) * R, cy + Math.sin(ang + width) * R);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSparks(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const k = Math.min(1, a.age / 0.8);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,220,90,${(1 - k).toFixed(3)})`;
  ctx.lineWidth = Math.max(2, W / 400);
  const cx = W / 2;
  const cy = H * 0.45;
  for (let i = 0; i < 28; i++) {
    const ang = rand(a.index, i) * Math.PI * 2;
    const d = Math.min(W, H) * (0.1 + 0.45 * rand(a.index, i, 1)) * easeOut(k);
    const len = Math.min(W, H) * 0.04 * (1 - k);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d);
    ctx.lineTo(cx + Math.cos(ang) * (d + len), cy + Math.sin(ang) * (d + len));
    ctx.stroke();
  }
}

function drawMoney(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const w = W * 0.06;
  const h = w * 0.45;
  ctx.globalAlpha = edgeFade(a, 0.1, 0.4);
  for (let i = 0; i < 26; i++) {
    const fall = H * (0.35 + 0.3 * rand(a.index, i, 2));
    const y = -h * 2 + ((a.age * fall + rand(a.index, i, 1) * H) % (H + h * 4));
    const x = W * rand(a.index, i) + Math.sin(a.age * 3 + i) * W * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(a.age * (2 + rand(a.index, i, 3) * 3) + i) * 0.9);
    ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(a.age * 4 + i)));
    ctx.fillStyle = '#4caf50';
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = Math.max(1, w / 30);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#1b5e20';
    ctx.font = `700 ${Math.round(h * 0.7)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', 0, 0);
    ctx.restore();
  }
}

function drawConfetti(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const colours = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316'];
  const s = Math.min(W, H) * 0.014;
  ctx.globalAlpha = edgeFade(a, 0.1, 0.4);
  for (let i = 0; i < 80; i++) {
    const y = -s * 2 + ((a.age * H * (0.3 + 0.3 * rand(a.index, i, 2)) + rand(a.index, i, 1) * H) % (H + s * 4));
    const x = W * rand(a.index, i) + Math.sin(a.age * 4 + i) * W * 0.02;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.age * 6 + i);
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(-s / 2, -s, s, s * 2);
    ctx.restore();
  }
}

// ---- the revolver close-up

/**
 * When each of the six chambers clicks past the hammer in a revolver check, seconds from the start of the look: a fast
 * ratchet that runs down. The sound (comedy-fx.ts, 'spin') and the close-up use the same times, so the picture clicks with it.
 */
export const GUN_CHECK_TICKS: readonly number[] = [0.16, 0.24, 0.34, 0.47, 0.64, 0.86];
/** When the cylinder is snapped shut after the last click, seconds from the start of the look. */
export const GUN_CHECK_LOCK = 1.08;

const CHAMBER_STEP = (Math.PI * 2) / 6;

/** How many bullets have been counted (chambers that have clicked past) `age` seconds into the close-up: 0-6. */
export function gunCheckCount(age: number): number {
  return GUN_CHECK_TICKS.filter((t) => age >= t).length;
}

/** How far the cylinder has turned `age` seconds in, radians: a click for every chamber, then a small bounce as it settles. */
export function gunCheckAngle(age: number): number {
  const ticks = GUN_CHECK_TICKS;
  const last = ticks[ticks.length - 1];
  if (age >= last) {
    const since = age - last;
    return ticks.length * CHAMBER_STEP + 0.05 * Math.exp(-since * 16) * Math.sin(since * 60);
  }
  const i = ticks.findIndex((t) => age < t);
  const from = i === 0 ? ticks[0] - 0.12 : ticks[i - 1];
  const u = Math.min(1, Math.max(0, (age - from) / (ticks[i] - from)));
  return i * CHAMBER_STEP + CHAMBER_STEP * (1 - Math.pow(1 - u, 3));
}

/** A revolver's cylinder seen from behind, centred on the origin: steel with six bullets, the one at the top lit. */
function drawCylinder(ctx: CanvasRenderingContext2D, R: number, lit: number): void {
  const TAU = Math.PI * 2;
  const body = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
  body.addColorStop(0, '#f1f5f9');
  body.addColorStop(0.5, '#94a3b8');
  body.addColorStop(1, '#334155');
  ctx.fillStyle = body;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = R * 0.05;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // The scallops cut into the rim between the chambers.
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * CHAMBER_STEP - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * 0.99, Math.sin(a) * R * 0.99, R * 0.12, 0, TAU);
    ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const a = i * CHAMBER_STEP - Math.PI / 2;
    const x = Math.cos(a) * R * 0.62;
    const y = Math.sin(a) * R * 0.62;
    // The chamber, and the brass of the bullet in it.
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(x, y, R * 0.22, 0, TAU);
    ctx.fill();
    const brass = ctx.createRadialGradient(x - R * 0.05, y - R * 0.05, R * 0.02, x, y, R * 0.18);
    brass.addColorStop(0, '#fde68a');
    brass.addColorStop(0.6, '#d4a017');
    brass.addColorStop(1, '#92620e');
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.arc(x, y, R * 0.175, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = R * 0.022;
    ctx.stroke();
    // The primer in the middle of the base.
    ctx.fillStyle = '#8a5a14';
    ctx.beginPath();
    ctx.arc(x, y, R * 0.065, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3b2a0a';
    ctx.lineWidth = R * 0.014;
    ctx.stroke();
    if (i === lit) {
      ctx.strokeStyle = 'rgba(253,224,71,0.95)';
      ctx.lineWidth = R * 0.04;
      ctx.beginPath();
      ctx.arc(x, y, R * 0.235, 0, TAU);
      ctx.stroke();
    }
  }
  // The star the cylinder turns on.
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = R * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.16, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.055, 0, TAU);
  ctx.fill();
}

/**
 * The revolver check as a close-up over the picture: the cylinder spins, a chamber clicks past the hammer with every tick
 * of the sound while a counter goes 1/6 … 6/6, and it snaps shut. It is a film's insert shot, so it reads the same over
 * the 2D and the 3D scene and needs nothing from either.
 */
function drawGunCheck(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number, inset = false, top = 0, bottom = 0): void {
  const length = Math.max(0.5, a.cue.until - a.cue.at);
  const alpha = Math.min(easeOut(a.age / 0.14), Math.min(1, Math.max(0, (length - a.age) / 0.22)));
  if (alpha <= 0) return;
  const TAU = Math.PI * 2;
  // Whole picture: the cylinder, the count and the words under it all sit between the letterbox bar and the captions.
  const room = Math.max(H * 0.5, H - top - bottom);
  const R = Math.min(Math.min(W, H) * 0.26, room * 0.3) * (inset ? 0.42 : 1) * (0.86 + 0.14 * easeOut(a.age / 0.22));
  const cx = inset ? W - R * 1.9 : W / 2;
  const cy = inset ? top + R * 1.9 : top + room * 0.03 + R * 1.3;
  const locked = a.age >= GUN_CHECK_LOCK;
  ctx.globalAlpha = alpha;
  if (inset) {
    // An insert shot, as films cut to one: a round window in the corner of the live picture, so the 3D close-up stays whole.
    ctx.fillStyle = 'rgba(4,6,12,0.86)';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.42, 0, TAU);
    ctx.fill();
    ctx.lineWidth = R * 0.08;
    ctx.strokeStyle = locked ? '#86efac' : '#fde047';
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(4,6,12,0.68)';
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  const angle = gunCheckAngle(a.age);
  const count = gunCheckCount(a.age);
  const lastClick = count > 0 ? a.age - GUN_CHECK_TICKS[count - 1] : 1;
  const pulse = Math.max(0, 1 - lastClick / 0.09);
  // The chamber under the pointer at the top is the one just counted.
  const lit = count > 0 ? ((Math.round(-angle / CHAMBER_STEP) % 6) + 6) % 6 : -1;
  const speed = Math.abs(gunCheckAngle(a.age + 0.016) - angle) / 0.016;
  const blur = Math.min(0.5, speed * 0.012);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1 + 0.014 * pulse, 1 + 0.014 * pulse);
  // A soft shadow under it, and a ghost behind while it spins fast.
  if (!inset) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, R * 1.1, R * 0.9, R * 0.1, 0, 0, TAU);
    ctx.fill();
  }
  if (blur > 0.04) {
    for (const g of [blur, blur * 0.5]) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.22;
      ctx.rotate(angle - g);
      drawCylinder(ctx, R, -1);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.rotate(angle);
  drawCylinder(ctx, R, lit);
  ctx.restore();
  // The hammer's pointer at the top, bright as each chamber clicks past.
  ctx.fillStyle = pulse > 0.05 ? '#fde047' : '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = R * 0.03;
  ctx.beginPath();
  ctx.moveTo(0, -R * 1.02);
  ctx.lineTo(-R * 0.1, -R * 1.2);
  ctx.lineTo(R * 0.1, -R * 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // The count, and what it means.
  const size = R * (inset ? 0.62 : 0.46);
  const labelY = inset ? cy + R * 1.42 + size * 0.62 : cy + R * 1.45;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `bold ${Math.round(size)}px Impact, 'Arial Black', sans-serif`;
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = locked ? '#86efac' : '#fde047';
  const label = `${count}/6`;
  ctx.strokeText(label, cx, labelY);
  ctx.fillText(label, cx, labelY);
  if (!inset) {
    ctx.font = `bold ${Math.round(size * 0.36)}px Impact, 'Arial Black', sans-serif`;
    ctx.lineWidth = size * 0.07;
    ctx.fillStyle = '#f8fafc';
    const caption = locked ? 'LOCKED & LOADED' : 'COUNTING THE ROUNDS';
    ctx.strokeText(caption, cx, labelY + size * 0.62);
    ctx.fillText(caption, cx, labelY + size * 0.62);
  }
  // A short white flash as it locks shut.
  const snap = a.age - GUN_CHECK_LOCK;
  if (!inset && snap >= 0 && snap < 0.14) {
    ctx.globalAlpha = alpha * 0.4 * (1 - snap / 0.14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
  }
}

function drawFlash(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const k = Math.min(1, a.age / 0.45);
  ctx.fillStyle = `rgba(255,255,255,${(1 - k).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
}

function drawExplosion(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const k = Math.min(1, a.age / 1.4);
  const cx = W / 2;
  const cy = H * 0.62;
  const R = Math.min(W, H) * 0.55;
  // A white-hot pop, then a swelling fireball that cools to smoke, with debris flying out.
  if (a.age < 0.12) {
    ctx.fillStyle = `rgba(255,250,220,${(0.9 * (1 - a.age / 0.12)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const r = R * easeOut(k * 2.2);
  const fire = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r));
  fire.addColorStop(0, `rgba(255,245,170,${(1 - k).toFixed(3)})`);
  fire.addColorStop(0.45, `rgba(255,140,0,${(0.9 * (1 - k)).toFixed(3)})`);
  fire.addColorStop(0.8, `rgba(170,40,0,${(0.7 * (1 - k)).toFixed(3)})`);
  fire.addColorStop(1, 'rgba(60,40,40,0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + rand(a.index, i) * 0.4;
    const d = r * (0.8 + 0.3 * rand(a.index, i, 1));
    const pr = R * 0.14 * (0.5 + k);
    const g = ctx.createRadialGradient(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.6, 0, cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.6, pr);
    g.addColorStop(0, `rgba(90,85,85,${(0.6 * k * (1 - k) * 2).toFixed(3)})`);
    g.addColorStop(1, 'rgba(90,85,85,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.6, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(40,30,20,${(1 - k).toFixed(3)})`;
  for (let i = 0; i < 18; i++) {
    const ang = -Math.PI * rand(a.index, i, 2);
    const d = R * 1.3 * easeOut(k * 1.5) * (0.5 + rand(a.index, i, 3));
    const s = Math.min(W, H) * 0.012 * (1 + rand(a.index, i, 4));
    ctx.fillRect(cx + Math.cos(ang) * d - s / 2, cy + Math.sin(ang) * d + H * 0.4 * k * k - s / 2, s, s);
  }
}

function drawGlow(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.3, 0.4);
  const cx = W * (0.3 + 0.4 * ((a.age * 0.15) % 1));
  const cy = H * 0.22;
  ctx.globalCompositeOperation = 'lighter';
  // Light rays turning slowly out of the flare.
  ctx.fillStyle = `rgba(255,230,160,${(0.12 * f).toFixed(3)})`;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + a.age * 0.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang - 0.06) * W, cy + Math.sin(ang - 0.06) * W);
    ctx.lineTo(cx + Math.cos(ang + 0.06) * W, cy + Math.sin(ang + 0.06) * W);
    ctx.closePath();
    ctx.fill();
  }
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.35);
  core.addColorStop(0, `rgba(255,255,240,${(0.95 * f).toFixed(3)})`);
  core.addColorStop(0.2, `rgba(255,210,120,${(0.5 * f).toFixed(3)})`);
  core.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, W, H);
  // Lens rings along the line through the centre.
  const colours = ['120,200,255', '255,140,200', '160,255,170'];
  for (let i = 1; i <= 3; i++) {
    const x = cx + (W / 2 - cx) * i * 0.6;
    const y = cy + (H / 2 - cy) * i * 0.6;
    ctx.strokeStyle = `rgba(${colours[i - 1]},${(0.35 * f).toFixed(3)})`;
    ctx.lineWidth = Math.max(2, H * 0.006);
    ctx.beginPath();
    ctx.arc(x, y, H * (0.03 + 0.025 * i), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRedTint(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.15, 0.35) * (0.85 + 0.15 * Math.sin(a.age * 9));
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgba(255,60,40,${(0.55 * f).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
  g.addColorStop(0, 'rgba(120,0,0,0)');
  g.addColorStop(1, `rgba(120,0,0,${(0.7 * f).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawWind(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.2, 0.4);
  ctx.globalAlpha = f;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(1, H / 300);
  for (let i = 0; i < 10; i++) {
    const y = H * rand(a.index, i, 5);
    const x = ((a.age * W * 1.8 + rand(a.index, i, 6) * W * 2) % (W * 1.6)) - W * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + W * 0.08, y - H * 0.02, x + W * 0.16, y);
    ctx.stroke();
  }
  const colours = ['#65a30d', '#ca8a04', '#b45309', '#f5f5f4'];
  const s = Math.min(W, H) * 0.02;
  for (let i = 0; i < 30; i++) {
    const speed = W * (0.6 + 0.6 * rand(a.index, i, 2));
    const x = ((a.age * speed + rand(a.index, i) * W * 1.3) % (W * 1.3)) - W * 0.15;
    const y = H * rand(a.index, i, 1) + Math.sin(a.age * 5 + i) * H * 0.05;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.age * (4 + 4 * rand(a.index, i, 3)) + i);
    ctx.fillStyle = colours[i % colours.length];
    ctx.beginPath();
    if (i % 4 === 3) ctx.rect(-s * 0.7, -s, s * 1.4, s * 2);
    else ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The words of a card wrapped to fit the frame's width. */
export function wrapCard(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (line && (line + ' ' + w).length > maxChars) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function drawCard(ctx: CanvasRenderingContext2D, a: ActiveLook, W: number, H: number): void {
  const f = edgeFade(a, 0.12, 0.25);
  ctx.globalAlpha = f;
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, W, H);
  const text = (a.cue.word ?? '').toUpperCase();
  if (!text) return;
  // Slams in big and settles, then creeps slowly closer, like a trailer card.
  const slam = a.age < 0.18 ? 1.6 - (a.age / 0.18) * 0.6 : 1 + (a.age - 0.18) * 0.03;
  const lines = wrapCard(text, W > H ? 24 : 14);
  const size = Math.min(W * (W > H ? 0.065 : 0.085), H * 0.12);
  ctx.translate(W / 2, H / 2);
  ctx.scale(slam, slam);
  ctx.font = `900 ${Math.round(size)}px Impact, 'Arial Black', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const gold = ctx.createLinearGradient(0, -size, 0, size);
  gold.addColorStop(0, '#fff6c8');
  gold.addColorStop(0.5, '#f5b82e');
  gold.addColorStop(1, '#9a5b00');
  const lh = size * 1.15;
  const top = -((lines.length - 1) * lh) / 2;
  ctx.shadowColor = 'rgba(255,170,0,0.55)';
  ctx.shadowBlur = size * 0.5;
  ctx.fillStyle = gold;
  lines.forEach((l, i) => ctx.fillText(l, 0, top + i * lh));
  ctx.shadowBlur = 0;
  // A light sweep across the letters.
  const sweep = ((a.age * 0.8) % 1.4) - 0.2;
  const sx = (sweep - 0.5) * W;
  const shine = ctx.createLinearGradient(sx - size, 0, sx + size, 0);
  shine.addColorStop(0, 'rgba(255,255,255,0)');
  shine.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  lines.forEach((l, i) => ctx.fillText(l, 0, top + i * lh));
}
