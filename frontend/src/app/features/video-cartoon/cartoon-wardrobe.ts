/**
 * The 2D wardrobe: glasses, hats, shoes, neckwear and things to hold, drawn in code (no outside
 * pictures) so any channel character can wear them. Each item pins to one puppet part (the head,
 * the shins, a forearm, the torso) at a place found from the character's own joints and eyes, and
 * is drawn with that part's transform, so it moves rigidly with the part: glasses turn with the
 * head, shoes walk with the feet, a book stays in the hand.
 *
 * A character's outfit is a list of pieces (an item, its colour, size and nudge), kept on the
 * Vault character (PUT /studio-vault/characters/{id}/outfit; the ids here must match the server's
 * WardrobeRules list). Used by Video -> Cartoon and the Creative Vault's Wardrobe, so both look alike.
 *
 * The anchors are pure (tested in cartoon-wardrobe.spec.ts); the drawing needs a canvas.
 */
import { BoneId, FullJoints, V2 } from '../motion-copy/sprite-rig';

export type WardrobeCategory = 'Clothes' | 'Trousers' | 'Glasses' | 'Hats' | 'Shoes' | 'Neckwear' | 'In hand';

/** Where an item sits on the character. */
export type WardrobeSlot = 'top' | 'legs' | 'eyes' | 'hat' | 'feet' | 'neck' | 'hand';

/** The order pieces go on, bottom layer first: trousers under shoes, a waistcoat under a tie. */
const SLOT_ORDER: readonly WardrobeSlot[] = ['legs', 'top', 'neck', 'feet', 'eyes', 'hat', 'hand'];

/** One piece of a character's outfit. */
export interface OutfitPiece {
  readonly itemId: string;
  /** #rrggbb. */
  readonly colour: string;
  /** 0.5 - 2, times the item's own size. */
  readonly scale: number;
  /** A nudge from where it pins, as shares of the item's width (-1 - 1). */
  readonly dx: number;
  readonly dy: number;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface WardrobeItem {
  readonly id: string;
  readonly name: string;
  readonly category: WardrobeCategory;
  readonly slot: WardrobeSlot;
  readonly colour: string;
  /** Height over width, for laying it out. */
  readonly aspect: number;
  /**
   * Draws the item `w` wide (and `w * aspect` tall) with its pin at the origin: the middle of the
   * eyes for glasses, the bottom middle for a hat, the ankle for a shoe (toes toward +x), the knot
   * for neckwear, the grip for a thing held. Clothes get `h`, their length down a body part from
   * its top joint (a sleeve from the shoulder, a trouser leg from the hip): the pin is that joint.
   */
  readonly draw: (ctx: Ctx, w: number, colour: string, h?: number) => void;
}

const OUTLINE = '#2a1d17';

function shade(hex: string, k: number): string {
  const n = /^#([0-9a-f]{6})$/i.exec(hex) ? parseInt(hex.slice(1), 16) : 0x888888;
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))));
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

function stroke(ctx: Ctx, w: number): void {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.2, w * 0.035);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

// ---- glasses (pin: between the eyes; width spans both eyes)

function glasses(shape: 'round' | 'square' | 'half', tint: number) {
  return (ctx: Ctx, w: number, colour: string) => {
    const lens = w * 0.4, gap = w * 0.5, h = shape === 'half' ? lens * 0.5 : lens * 0.8;
    ctx.save();
    for (const side of [-1, 1]) {
      const cx = side * gap / 2;
      ctx.beginPath();
      if (shape === 'round') ctx.ellipse(cx, 0, lens / 2, h / 2, 0, 0, Math.PI * 2);
      else if (shape === 'square') ctx.roundRect(cx - lens / 2, -h / 2, lens, h, lens * 0.12);
      else ctx.roundRect(cx - lens / 2, 0, lens, h, [0, 0, lens * 0.4, lens * 0.4]);
      if (tint > 0) {
        ctx.fillStyle = `rgba(20, 24, 32, ${tint})`;
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(200, 230, 255, 0.18)';
        ctx.fill();
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(1.5, w * 0.045);
      ctx.stroke();
    }
    // Bridge and the arms back toward the ears.
    ctx.beginPath();
    const y = shape === 'half' ? h * 0.15 : -h * 0.1;
    ctx.moveTo(-gap / 2 + lens / 2, y);
    ctx.quadraticCurveTo(0, y - lens * 0.18, gap / 2 - lens / 2, y);
    ctx.moveTo(-gap / 2 - lens / 2, y);
    ctx.lineTo(-w / 2, y - lens * 0.05);
    ctx.moveTo(gap / 2 + lens / 2, y);
    ctx.lineTo(w / 2, y - lens * 0.05);
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1.5, w * 0.04);
    ctx.stroke();
    ctx.restore();
  };
}

// ---- hats (pin: bottom middle, sitting on the top of the head)

function cap(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.45;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, 0);
  ctx.bezierCurveTo(-w * 0.42, -h * 1.15, w * 0.42, -h * 1.15, w * 0.42, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  // Peak, toward the viewer.
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5, h * 0.16, 0, 0, Math.PI);
  ctx.fillStyle = shade(colour, 0.75);
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  ctx.arc(0, -h * 0.86, w * 0.03, 0, Math.PI * 2);
  ctx.fillStyle = shade(colour, 0.7);
  ctx.fill();
}

function topi(ctx: Ctx, w: number, colour: string): void {
  // The folded boat-shaped cap.
  const h = w * 0.3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, 0);
  ctx.lineTo(-w * 0.36, -h);
  ctx.quadraticCurveTo(0, -h * 1.25, w * 0.36, -h);
  ctx.lineTo(w * 0.45, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  ctx.moveTo(-w * 0.43, -h * 0.28);
  ctx.lineTo(w * 0.43, -h * 0.28);
  ctx.strokeStyle = shade(colour, 0.8);
  ctx.lineWidth = Math.max(1, w * 0.025);
  ctx.stroke();
}

function beanie(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.5;
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, 0);
  ctx.bezierCurveTo(-w * 0.44, -h * 1.2, w * 0.44, -h * 1.2, w * 0.44, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  roundRect(ctx, -w * 0.47, -h * 0.22, w * 0.94, h * 0.28, h * 0.1);
  ctx.fillStyle = shade(colour, 0.8);
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  ctx.arc(0, -h * 0.95, w * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = shade(colour, 1.3);
  ctx.fill();
  stroke(ctx, w);
}

function topHat(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.7;
  roundRect(ctx, -w * 0.5, -h * 0.12, w, h * 0.12, h * 0.05);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  roundRect(ctx, -w * 0.3, -h, w * 0.6, h * 0.9, w * 0.03);
  ctx.fill();
  stroke(ctx, w);
  ctx.fillStyle = '#b3262e';
  ctx.fillRect(-w * 0.3, -h * 0.32, w * 0.6, h * 0.12);
}

function crown(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.45;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, 0);
  ctx.lineTo(-w * 0.45, -h);
  ctx.lineTo(-w * 0.2, -h * 0.55);
  ctx.lineTo(0, -h * 1.1);
  ctx.lineTo(w * 0.2, -h * 0.55);
  ctx.lineTo(w * 0.45, -h);
  ctx.lineTo(w * 0.4, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  for (const [x, c] of [[-0.22, '#e23d4b'], [0, '#3b82f6'], [0.22, '#22a35a']] as const) {
    ctx.beginPath();
    ctx.arc(x * w, -h * 0.22, w * 0.045, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  }
}

function partyHat(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, 0);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.3, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = shade(colour, 1.45);
  ctx.lineWidth = w * 0.07;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * (0.15 + k * 0.22));
    ctx.lineTo(w * 0.4, -h * (0.05 + k * 0.22));
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, -h, w * 0.07, 0, Math.PI * 2);
  ctx.fillStyle = '#fcd34d';
  ctx.fill();
  stroke(ctx, w);
}

// ---- shoes (pin: the ankle; toes toward +x, which is outward on the picture)

function shoe(kind: 'sneaker' | 'school' | 'sandal' | 'boot') {
  return (ctx: Ctx, w: number, colour: string) => {
    const h = w * 0.45;
    if (kind === 'boot') {
      roundRect(ctx, -w * 0.28, -h * 0.9, w * 0.5, h * 1.2, w * 0.08);
      ctx.fillStyle = colour;
      ctx.fill();
      stroke(ctx, w);
    }
    if (kind === 'sandal') {
      roundRect(ctx, -w * 0.38, h * 0.18, w * 0.85, h * 0.2, h * 0.1);
      ctx.fillStyle = shade(colour, 0.7);
      ctx.fill();
      stroke(ctx, w);
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, h * 0.2);
      ctx.quadraticCurveTo(w * 0.05, -h * 0.25, w * 0.3, h * 0.2);
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(2, w * 0.09);
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.2);
    ctx.lineTo(w * 0.05, -h * 0.2);
    ctx.quadraticCurveTo(w * 0.5, -h * 0.05, w * 0.5, h * 0.25);
    ctx.lineTo(w * 0.5, h * 0.36);
    ctx.lineTo(-w * 0.34, h * 0.36);
    ctx.quadraticCurveTo(-w * 0.38, 0, -w * 0.3, -h * 0.2);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    stroke(ctx, w);
    // Sole.
    roundRect(ctx, -w * 0.36, h * 0.27, w * 0.88, h * 0.14, h * 0.06);
    ctx.fillStyle = kind === 'sneaker' ? '#f4f4f5' : '#1f1a17';
    ctx.fill();
    stroke(ctx, w);
    if (kind === 'sneaker') {
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        ctx.moveTo(-w * 0.02 + k * w * 0.1, -h * 0.12 + k * h * 0.06);
        ctx.lineTo(w * 0.06 + k * w * 0.1, -h * 0.02 + k * h * 0.06);
      }
      ctx.strokeStyle = '#f4f4f5';
      ctx.lineWidth = Math.max(1, w * 0.03);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(w * 0.3, h * 0.02, w * 0.08, h * 0.05, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
    }
  };
}

// ---- neckwear (pin: the knot, just under the collar)

function tie(ctx: Ctx, w: number, colour: string): void {
  const h = w * 3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, 0);
  ctx.lineTo(w * 0.3, 0);
  ctx.lineTo(w * 0.18, h * 0.16);
  ctx.lineTo(-w * 0.18, h * 0.16);
  ctx.closePath();
  ctx.fillStyle = shade(colour, 0.8);
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  ctx.moveTo(-w * 0.18, h * 0.16);
  ctx.lineTo(w * 0.18, h * 0.16);
  ctx.lineTo(w * 0.36, h * 0.82);
  ctx.lineTo(0, h);
  ctx.lineTo(-w * 0.36, h * 0.82);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.strokeStyle = shade(colour, 1.35);
  ctx.lineWidth = w * 0.08;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.25, h * (0.32 + k * 0.18));
    ctx.lineTo(w * 0.25, h * (0.24 + k * 0.18));
    ctx.stroke();
  }
}

function bowTie(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w / 2, -h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w / 2, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  roundRect(ctx, -w * 0.1, -h * 0.25, w * 0.2, h * 0.5, w * 0.05);
  ctx.fillStyle = shade(colour, 0.75);
  ctx.fill();
  stroke(ctx, w);
}

function scarf(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.35;
  roundRect(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  roundRect(ctx, w * 0.1, 0, w * 0.22, h * 2.6, w * 0.06);
  ctx.fillStyle = shade(colour, 0.85);
  ctx.fill();
  stroke(ctx, w);
}

// ---- clothes (pin: the top of the body part; `h` its length, down +y)

/** A sleeve or trouser leg: a rounded tube `w` thick, `h` long, with a darker hem at the end. */
function tube(hem: boolean) {
  return (ctx: Ctx, w: number, colour: string, h = w * 2): void => {
    roundRect(ctx, -w / 2, -w * 0.2, w, h + w * 0.25, w * 0.3);
    ctx.fillStyle = colour;
    ctx.fill();
    stroke(ctx, w);
    if (!hem) return;
    roundRect(ctx, -w / 2, h - w * 0.12, w, w * 0.18, w * 0.06);
    ctx.fillStyle = shade(colour, 0.75);
    ctx.fill();
    stroke(ctx, w);
  };
}

/** A waistband across the hips (pin: midway between them), `w` wide. */
function waistband(ctx: Ctx, w: number, colour: string, h = w * 0.2): void {
  roundRect(ctx, -w / 2, -h * 0.6, w, h * 1.3, h * 0.3);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.fillStyle = shade(colour, 0.6);
  roundRect(ctx, -w / 2, -h * 0.6, w, h * 0.3, h * 0.1);
  ctx.fill();
}

/** A front over the chest, from the collar (pin) down `h`: a waistcoat, or a jacket with lapels. */
function front(kind: 'waistcoat' | 'jacket') {
  return (ctx: Ctx, w: number, colour: string, h = w * 1.2): void => {
    const vee = kind === 'jacket' ? 0.55 : 0.42;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.17, 0);
      ctx.lineTo(side * w * 0.5, h * 0.06);
      ctx.lineTo(side * w * 0.47, h * 0.97);
      ctx.lineTo(side * w * 0.03, h * (kind === 'waistcoat' ? 1.06 : 1));
      ctx.lineTo(0, h * vee);
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
      stroke(ctx, w);
      if (kind === 'jacket') {
        // The lapel folds back along the opening.
        ctx.beginPath();
        ctx.moveTo(side * w * 0.17, 0);
        ctx.lineTo(side * w * 0.3, h * 0.12);
        ctx.lineTo(side * w * 0.2, h * 0.2);
        ctx.lineTo(0, h * vee);
        ctx.closePath();
        ctx.fillStyle = shade(colour, 0.78);
        ctx.fill();
        stroke(ctx, w);
      }
      // A pocket.
      ctx.beginPath();
      ctx.moveTo(side * w * 0.22, h * 0.72);
      ctx.lineTo(side * w * 0.4, h * 0.72);
      ctx.strokeStyle = shade(colour, 0.6);
      ctx.lineWidth = Math.max(1, w * 0.025);
      ctx.stroke();
    }
    ctx.fillStyle = shade(colour, 0.55);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, h * (vee + 0.1 + i * 0.15), Math.max(1, w * 0.025), 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

const sleeve = tube(true);
const trouserLeg = tube(true);

// ---- things held (pin: the grip, in the hand)

function book(ctx: Ctx, w: number, colour: string): void {
  const h = w * 1.3;
  roundRect(ctx, -w / 2, -h * 0.5, w, h, w * 0.06);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.fillStyle = '#fbf7ea';
  ctx.fillRect(w * 0.34, -h * 0.45, w * 0.1, h * 0.9);
  roundRect(ctx, -w * 0.3, -h * 0.3, w * 0.5, h * 0.18, w * 0.03);
  ctx.fillStyle = shade(colour, 1.5);
  ctx.fill();
}

function ruler(ctx: Ctx, w: number, colour: string): void {
  const len = w * 3.2, t = w * 0.45;
  roundRect(ctx, -t / 2, -len * 0.75, t, len, t * 0.12);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  for (let k = 1; k < 12; k++) {
    const y = -len * 0.75 + (len * k) / 12;
    ctx.moveTo(-t / 2, y);
    ctx.lineTo(-t / 2 + t * (k % 2 ? 0.3 : 0.5), y);
  }
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1, w * 0.025);
  ctx.stroke();
}

function phone(ctx: Ctx, w: number, colour: string): void {
  const h = w * 1.9;
  roundRect(ctx, -w / 2, -h * 0.6, w, h, w * 0.16);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  roundRect(ctx, -w * 0.4, -h * 0.53, w * 0.8, h * 0.82, w * 0.08);
  ctx.fillStyle = '#7dd3fc';
  ctx.fill();
}

function cup(ctx: Ctx, w: number, colour: string): void {
  const h = w * 0.95;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.5);
  ctx.lineTo(w * 0.4, -h * 0.5);
  ctx.lineTo(w * 0.3, h * 0.5);
  ctx.lineTo(-w * 0.3, h * 0.5);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.5, w * 0.4, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#a16207';
  ctx.fill();
  stroke(ctx, w);
  // Steam.
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, -h * 0.7);
  ctx.quadraticCurveTo(-w * 0.25, -h * 0.9, -w * 0.08, -h * 1.1);
  ctx.moveTo(w * 0.12, -h * 0.7);
  ctx.quadraticCurveTo(-w * 0.02, -h * 0.9, w * 0.14, -h * 1.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(1, w * 0.05);
  ctx.stroke();
}

function plate(ctx: Ctx, w: number, colour: string): void {
  ctx.beginPath();
  ctx.ellipse(0, -w * 0.05, w * 0.6, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  stroke(ctx, w);
  // Two laddoos.
  for (const x of [-0.15, 0.15]) {
    ctx.beginPath();
    ctx.arc(x * w, -w * 0.18, w * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    stroke(ctx, w);
  }
}

function pencil(ctx: Ctx, w: number, colour: string): void {
  const len = w * 2.6, t = w * 0.28;
  ctx.save();
  ctx.rotate(-0.5);
  ctx.fillStyle = colour;
  ctx.fillRect(-t / 2, -len * 0.7, t, len * 0.85);
  ctx.beginPath();
  ctx.rect(-t / 2, -len * 0.7, t, len * 0.85);
  stroke(ctx, w);
  ctx.beginPath();
  ctx.moveTo(-t / 2, -len * 0.7);
  ctx.lineTo(0, -len * 0.92);
  ctx.lineTo(t / 2, -len * 0.7);
  ctx.closePath();
  ctx.fillStyle = '#f5d0a9';
  ctx.fill();
  stroke(ctx, w);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(-t / 2, len * 0.15, t, len * 0.1);
  ctx.restore();
}

function cane(ctx: Ctx, w: number, colour: string): void {
  const len = w * 6;
  ctx.beginPath();
  ctx.moveTo(0, len * 0.85);
  ctx.lineTo(0, -len * 0.08);
  ctx.arc(-w * 0.35, -len * 0.08, w * 0.35, 0, Math.PI, true);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = w * 0.32;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = w * 0.22;
  ctx.stroke();
}

export const WARDROBE: readonly WardrobeItem[] = [
  { id: 'top-waistcoat', name: 'Waistcoat', category: 'Clothes', slot: 'top', colour: '#7c2d12', aspect: 1.2, draw: front('waistcoat') },
  { id: 'top-jacket', name: 'Jacket', category: 'Clothes', slot: 'top', colour: '#1e3a8a', aspect: 1.2, draw: front('jacket') },
  { id: 'top-nehru', name: 'Nehru jacket', category: 'Clothes', slot: 'top', colour: '#f59e0b', aspect: 1.2, draw: front('waistcoat') },
  { id: 'legs-trousers', name: 'Trousers', category: 'Trousers', slot: 'legs', colour: '#334155', aspect: 3, draw: trouserLeg },
  { id: 'legs-jeans', name: 'Jeans', category: 'Trousers', slot: 'legs', colour: '#1d4ed8', aspect: 3, draw: trouserLeg },
  { id: 'legs-shorts', name: 'Shorts', category: 'Trousers', slot: 'legs', colour: '#0f766e', aspect: 1.4, draw: trouserLeg },
  { id: 'glasses-round', name: 'Round glasses', category: 'Glasses', slot: 'eyes', colour: '#3b2a22', aspect: 0.35, draw: glasses('round', 0) },
  { id: 'glasses-square', name: 'Square glasses', category: 'Glasses', slot: 'eyes', colour: '#1f2937', aspect: 0.35, draw: glasses('square', 0) },
  { id: 'glasses-half', name: 'Reading glasses', category: 'Glasses', slot: 'eyes', colour: '#b45309', aspect: 0.3, draw: glasses('half', 0) },
  { id: 'sunglasses', name: 'Sunglasses', category: 'Glasses', slot: 'eyes', colour: '#111827', aspect: 0.35, draw: glasses('square', 0.85) },
  { id: 'hat-cap', name: 'Cap', category: 'Hats', slot: 'hat', colour: '#dc2626', aspect: 0.5, draw: cap },
  { id: 'hat-topi', name: 'Topi', category: 'Hats', slot: 'hat', colour: '#f8fafc', aspect: 0.4, draw: topi },
  { id: 'hat-beanie', name: 'Beanie', category: 'Hats', slot: 'hat', colour: '#2563eb', aspect: 0.6, draw: beanie },
  { id: 'hat-top', name: 'Top hat', category: 'Hats', slot: 'hat', colour: '#1f2937', aspect: 0.7, draw: topHat },
  { id: 'hat-crown', name: 'Crown', category: 'Hats', slot: 'hat', colour: '#facc15', aspect: 0.5, draw: crown },
  { id: 'hat-party', name: 'Party hat', category: 'Hats', slot: 'hat', colour: '#a855f7', aspect: 0.85, draw: partyHat },
  { id: 'shoes-sneakers', name: 'Sneakers', category: 'Shoes', slot: 'feet', colour: '#ef4444', aspect: 0.45, draw: shoe('sneaker') },
  { id: 'shoes-school', name: 'School shoes', category: 'Shoes', slot: 'feet', colour: '#1c1917', aspect: 0.45, draw: shoe('school') },
  { id: 'shoes-sandals', name: 'Sandals', category: 'Shoes', slot: 'feet', colour: '#92400e', aspect: 0.4, draw: shoe('sandal') },
  { id: 'shoes-boots', name: 'Boots', category: 'Shoes', slot: 'feet', colour: '#78350f', aspect: 0.6, draw: shoe('boot') },
  { id: 'neck-tie', name: 'Tie', category: 'Neckwear', slot: 'neck', colour: '#b91c1c', aspect: 3, draw: tie },
  { id: 'neck-bow', name: 'Bow tie', category: 'Neckwear', slot: 'neck', colour: '#7c3aed', aspect: 0.5, draw: bowTie },
  { id: 'neck-scarf', name: 'Scarf', category: 'Neckwear', slot: 'neck', colour: '#0d9488', aspect: 0.9, draw: scarf },
  { id: 'hold-book', name: 'Book', category: 'In hand', slot: 'hand', colour: '#1d4ed8', aspect: 1.3, draw: book },
  { id: 'hold-ruler', name: 'Ruler', category: 'In hand', slot: 'hand', colour: '#fbbf24', aspect: 3.2, draw: ruler },
  { id: 'hold-pencil', name: 'Pencil', category: 'In hand', slot: 'hand', colour: '#facc15', aspect: 2.6, draw: pencil },
  { id: 'hold-phone', name: 'Phone', category: 'In hand', slot: 'hand', colour: '#111827', aspect: 1.9, draw: phone },
  { id: 'hold-cup', name: 'Chai cup', category: 'In hand', slot: 'hand', colour: '#f8fafc', aspect: 1.2, draw: cup },
  { id: 'hold-plate', name: 'Plate of laddoos', category: 'In hand', slot: 'hand', colour: '#e5e7eb', aspect: 0.6, draw: plate },
  { id: 'hold-cane', name: 'Walking stick', category: 'In hand', slot: 'hand', colour: '#7c2d12', aspect: 6, draw: cane },
];

export const WARDROBE_CATEGORIES: readonly WardrobeCategory[] = ['Clothes', 'Trousers', 'Glasses', 'Hats', 'Shoes', 'Neckwear', 'In hand'];

const BY_ID = new Map(WARDROBE.map((i) => [i.id, i]));
export const wardrobeItem = (id: string): WardrobeItem | undefined => BY_ID.get(id);

/** Most pieces one character can wear. */
export const MAX_OUTFIT = 12;

/** A piece of this item in its own colour, at its own size and place. */
export function newPiece(item: WardrobeItem): OutfitPiece {
  return { itemId: item.id, colour: item.colour, scale: 1, dx: 0, dy: 0 };
}

/** The outfit with `piece` worn: one item per slot, so a new hat replaces the old one. */
export function wear(outfit: readonly OutfitPiece[], piece: OutfitPiece): OutfitPiece[] {
  const item = wardrobeItem(piece.itemId);
  if (!item) return [...outfit];
  return [...outfit.filter((p) => wardrobeItem(p.itemId)?.slot !== item.slot), piece].slice(0, MAX_OUTFIT);
}

/** The outfit in the order its pieces go on, bottom layer first. */
export function layered(outfit: readonly OutfitPiece[]): OutfitPiece[] {
  const rank = (p: OutfitPiece) => SLOT_ORDER.indexOf(wardrobeItem(p.itemId)?.slot ?? 'hand');
  return [...outfit].sort((a, b) => rank(a) - rank(b));
}

/** Only pieces of known items, with their numbers in range: what the server also accepts. */
export function cleanOutfit(raw: unknown): OutfitPiece[] {
  if (!Array.isArray(raw)) return [];
  const out: OutfitPiece[] = [];
  const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  for (const r of raw.slice(0, MAX_OUTFIT)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const item = typeof o['itemId'] === 'string' ? wardrobeItem(o['itemId']) : undefined;
    if (!item) continue;
    const colour = typeof o['colour'] === 'string' && /^#[0-9a-f]{6}$/i.test(o['colour']) ? o['colour'].toLowerCase() : item.colour;
    out.push({ itemId: item.id, colour, scale: clamp(o['scale'], 0.5, 2, 1), dx: clamp(o['dx'], -1, 1, 0), dy: clamp(o['dy'], -1, 1, 0) });
  }
  return out;
}

// ---- where items pin

/** What the anchors need to know about a view, in its pixel space. */
export interface WardrobeFrame {
  readonly joints: FullJoints;
  readonly eyes: { readonly left: V2; readonly right: V2 } | null;
  /** The head part's box. */
  readonly head: { readonly x: number; readonly y: number; readonly w: number; readonly h: number } | null;
  /** The bottom of the figure (its feet). */
  readonly floorY: number;
  /** A plain body's real limb and torso thickness: pieces are sized to them so nothing sticks out past the body. */
  readonly limbs?: { readonly arm: number; readonly leg: number; readonly torso: number };
}

/** Where one drawn item goes: its pin, width, the part it moves with, and whether it is mirrored. */
export interface Placement {
  readonly part: BoneId;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  /** Mirrored across its pin (a left shoe, toes pointing the other way). */
  readonly flip: boolean;
  /** Clothes: the length down the part, and the part's turn from straight down (radians). */
  readonly h?: number;
  readonly rot?: number;
}

/** A tube of clothing on `part` from joint `a` to `b`, `w` thick, covering `share` of the way. */
function along(part: BoneId, a: V2, b: V2, w: number, share = 1): Placement {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { part, x: a.x, y: a.y, w, flip: false, h: Math.hypot(dx, dy) * share, rot: Math.atan2(-dx, dy) };
}

/**
 * Where the piece is drawn on a front view: glasses between the eyes, a hat on the top of the
 * head, a shoe on each ankle (toes outward), neckwear under the collar, a held thing in the
 * picture-left hand (the character's right). Pure.
 */
export function placePiece(piece: OutfitPiece, f: WardrobeFrame): Placement[] {
  const item = wardrobeItem(piece.itemId);
  if (!item) return [];
  const j = f.joints;
  const shoulder = Math.hypot(j.lS.x - j.rS.x, j.lS.y - j.rS.y) || 1;
  const eyeGap = f.eyes ? Math.hypot(f.eyes.right.x - f.eyes.left.x, f.eyes.right.y - f.eyes.left.y) : shoulder * 0.6;
  const headX = f.eyes ? (f.eyes.left.x + f.eyes.right.x) / 2 : f.head ? f.head.x + f.head.w / 2 : j.head.x;
  const nudge = (p: Placement): Placement => {
    const w = p.w * piece.scale;
    return { ...p, w, x: p.x + piece.dx * w * 0.5, y: p.y + piece.dy * w * 0.5 };
  };
  switch (item.slot) {
    case 'top': {
      const collar = { x: (j.lS.x + j.rS.x) / 2, y: (j.lS.y + j.rS.y) / 2 };
      const hips = { x: (j.lH.x + j.rH.x) / 2, y: (j.lH.y + j.rH.y) / 2 };
      const body = Math.hypot(hips.x - collar.x, hips.y - collar.y) || shoulder;
      const width = f.limbs ? f.limbs.torso * 1.1 : shoulder * 1.22;
      const out = [nudge({ part: 'torso', x: collar.x, y: collar.y - shoulder * 0.02, w: width, flip: false, h: body * 0.98 })];
      if (item.id === 'top-jacket') {
        const arm = (f.limbs ? f.limbs.arm * 1.25 : shoulder * 0.24) * piece.scale;
        out.push(along('lUA', j.lS, j.lE, arm), along('rUA', j.rS, j.rE, arm), along('lFA', j.lE, j.lW, arm * 0.92, 0.85), along('rFA', j.rE, j.rW, arm * 0.92, 0.85));
      }
      return out;
    }
    case 'legs': {
      const hipGap = Math.hypot(j.lH.x - j.rH.x, j.lH.y - j.rH.y);
      const leg = (f.limbs ? f.limbs.leg * 1.2 : Math.max(hipGap * 0.95, shoulder * 0.3)) * piece.scale;
      const hips = { x: (j.lH.x + j.rH.x) / 2, y: (j.lH.y + j.rH.y) / 2 };
      const band = { part: 'torso' as const, x: hips.x, y: hips.y, w: hipGap + leg, flip: false, h: leg * 0.4 };
      if (item.id === 'legs-shorts') return [band, along('lTh', j.lH, j.lK, leg * 1.1, 0.7), along('rTh', j.rH, j.rK, leg * 1.1, 0.7)];
      return [band, along('lTh', j.lH, j.lK, leg), along('rTh', j.rH, j.rK, leg), along('lSh', j.lK, j.lA, leg * 0.88), along('rSh', j.rK, j.rA, leg * 0.88)];
    }
    case 'eyes': {
      const y = f.eyes ? (f.eyes.left.y + f.eyes.right.y) / 2 : f.head ? f.head.y + f.head.h * 0.5 : j.head.y;
      return [nudge({ part: 'head', x: headX, y, w: eyeGap * 1.85, flip: false })];
    }
    case 'hat': {
      const top = f.head ? f.head.y + f.head.h * 0.08 : j.head.y - shoulder * 0.6;
      return [nudge({ part: 'head', x: headX, y: top + eyeGap * 0.35, w: Math.max(eyeGap * 2.6, shoulder * 0.9), flip: false })];
    }
    case 'feet': {
      const w = f.limbs ? f.limbs.leg * 1.75 : shoulder * 0.5;
      // The character's left ankle is on the picture's right: toes point outward each way.
      return [
        nudge({ part: 'lSh', x: j.lA.x, y: Math.min(j.lA.y, f.floorY - w * 0.36), w, flip: j.lA.x < j.rA.x }),
        nudge({ part: 'rSh', x: j.rA.x, y: Math.min(j.rA.y, f.floorY - w * 0.36), w, flip: j.rA.x < j.lA.x }),
      ];
    }
    case 'neck': {
      const x = (j.lS.x + j.rS.x) / 2;
      const y = (j.lS.y + j.rS.y) / 2 + shoulder * 0.06;
      const w = item.id === 'neck-tie' ? shoulder * 0.2 : item.id === 'neck-scarf' ? shoulder * 0.75 : shoulder * 0.32;
      return [nudge({ part: 'torso', x, y, w, flip: false })];
    }
    case 'hand': {
      const w = f.limbs ? f.limbs.arm * (item.aspect > 2 ? 0.9 : 1.9) : shoulder * (item.aspect > 2 ? 0.16 : 0.3);
      return [nudge({ part: 'rFA', x: j.rW.x, y: j.rW.y, w, flip: false })];
    }
  }
}

/** Draws one placement (in the view's pixel space; the caller has set the part's transform). */
export function drawPlacement(ctx: Ctx, piece: OutfitPiece, at: Placement): void {
  const item = wardrobeItem(piece.itemId);
  if (!item || at.w <= 0) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  if (at.rot) ctx.rotate(at.rot);
  if (at.flip) ctx.scale(-1, 1);
  // A trouser piece on the hips is the waistband; a jacket's arm pieces are sleeves.
  const draw = at.part === 'torso' && item.slot === 'legs' ? waistband : at.part !== 'torso' && item.slot === 'top' ? sleeve : item.draw;
  draw(ctx, at.w, piece.colour, at.h);
  ctx.restore();
}

/** A preview of an item on its own, centred in a `size` square canvas. */
export function drawItemPreview(ctx: Ctx, item: WardrobeItem, size: number, colour = item.colour): void {
  if (item.slot === 'legs' || item.slot === 'top') {
    drawClothesPreview(ctx, item, size, colour);
    return;
  }
  const w = size * (item.aspect > 1.5 ? 0.6 / item.aspect : item.aspect > 1 ? 0.5 : 0.75);
  const h = w * item.aspect;
  ctx.save();
  // Each item's pin is somewhere different in its own box; centre the box.
  const centreY = item.slot === 'hat' ? size / 2 + h / 2 : item.slot === 'neck' ? size / 2 - h / 2 : size / 2;
  ctx.translate(size / 2, centreY);
  item.draw(ctx, w, colour);
  ctx.restore();
}

/** Clothes laid flat: a pair of trouser legs under a waistband, or a front with its sleeves. */
function drawClothesPreview(ctx: Ctx, item: WardrobeItem, size: number, colour: string): void {
  ctx.save();
  if (item.slot === 'legs') {
    const leg = size * 0.2;
    const long = item.id === 'legs-shorts' ? size * 0.32 : size * 0.66;
    const top = size * 0.14;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(size / 2 + side * leg * 0.55, top);
      ctx.rotate(-side * 0.06);
      item.draw(ctx, leg * (item.id === 'legs-shorts' ? 1.15 : 1), colour, long);
      ctx.restore();
    }
    ctx.translate(size / 2, top);
    waistband(ctx, leg * 2.3, colour, leg * 0.4);
  } else {
    const w = size * 0.48;
    if (item.id === 'top-jacket') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(size / 2 + side * w * 0.46, size * 0.2);
        ctx.rotate(side * 0.35);
        sleeve(ctx, w * 0.24, colour, size * 0.5);
        ctx.restore();
      }
    }
    ctx.translate(size / 2, size * 0.18);
    item.draw(ctx, w, colour, size * 0.62);
  }
  ctx.restore();
}
