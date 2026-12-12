/**
 * The 2D cartoon's vehicles, drawn in detail: a convertible sports car, an open-top jeep, an Indian
 * lorry with painted sides and a load of red sandalwood, a helicopter with a glass cockpit and a
 * blurred rotor, a motorcycle and a bicycle. Shaded with gradients, glass, chrome and lights.
 *
 * Drawn in two layers around the rider: `front: false` is what is behind them (seat backs, the
 * lorry's cab and load, the helicopter's tail), `front: true` what hides their legs (the doors, the
 * belly). Units: the rider stands 720 tall, the ground is y = 0, the vehicle faces +x.
 */
import type { StageSlot } from './cartoon-layout';
import type { Vehicle } from './cartoon-stunts';

const INK = '#1f2937';

/** Which way the vehicle being drawn faces, so its words still read left to right. */
let facing = 1;

function words(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, outlined = false): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (outlined) ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function shadeHex(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

/** A body panel: the colour lit from above, darker toward the bottom. */
function paint(ctx: CanvasRenderingContext2D, colour: string, top: number, bottom: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, shadeHex(colour, 1.35));
  g.addColorStop(0.35, colour);
  g.addColorStop(1, shadeHex(colour, 0.62));
  return g;
}

function outline(ctx: CanvasRenderingContext2D, width = 7): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function glassFill(ctx: CanvasRenderingContext2D, top: number, bottom: number, alpha = 0.5): CanvasGradient {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, `rgba(219, 234, 254, ${alpha})`);
  g.addColorStop(1, `rgba(96, 165, 250, ${alpha * 0.8})`);
  return g;
}

/** A tyre with a chrome rim and spokes, turned by the clock. */
function wheel(ctx: CanvasRenderingContext2D, x: number, r: number, t: number, spin: number, knobby = false, rim = '#e5e7eb'): void {
  ctx.save();
  ctx.translate(x, -r);
  // Tyre.
  const tyre = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.3, 0, 0, r);
  tyre.addColorStop(0, '#3f3f46');
  tyre.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = tyre;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  outline(ctx, 6);
  ctx.rotate(t * spin);
  if (knobby) {
    ctx.fillStyle = '#18181b';
    for (let i = 0; i < 16; i++) {
      ctx.save(); ctx.rotate((i / 16) * Math.PI * 2);
      ctx.fillRect(-r * 0.08, -r - r * 0.06, r * 0.16, r * 0.14);
      ctx.restore();
    }
  }
  // Rim.
  const rr = r * 0.58;
  const chrome = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
  chrome.addColorStop(0, '#ffffff');
  chrome.addColorStop(0.6, rim);
  chrome.addColorStop(1, '#6b7280');
  ctx.fillStyle = chrome;
  ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#374151'; ctx.stroke();
  ctx.strokeStyle = '#6b7280'; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate((i / 5) * Math.PI * 2);
    ctx.beginPath(); ctx.moveTo(0, -rr * 0.25); ctx.lineTo(0, -rr * 0.85); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#374151';
  ctx.beginPath(); ctx.arc(0, 0, rr * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** A soft shadow on the ground. */
function groundShadow(ctx: CanvasRenderingContext2D, x: number, w: number, alpha = 0.3): void {
  const g = ctx.createRadialGradient(x, 0, 0, x, 0, w);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.scale(1, 0.12);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, 0, w, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function lamp(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colour: string, glowColour: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx * 3);
  g.addColorStop(0, glowColour);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, rx * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  outline(ctx, 4);
}

function speedLines(ctx: CanvasRenderingContext2D, t: number, from: number, top: number): void {
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const off = (t * 160 + i * 40) % 90;
    ctx.beginPath(); ctx.moveTo(from - off - 60, top + i * 38); ctx.lineTo(from - off, top + i * 38); ctx.stroke();
  }
}

function car(ctx: CanvasRenderingContext2D, t: number, front: boolean, colour = '#e11d48'): void {
  if (!front) {
    // The far door's top edge and the seat back behind the driver.
    ctx.fillStyle = shadeHex(colour, 0.55);
    ctx.beginPath(); ctx.roundRect(-300, -315, 560, 40, 20); ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.roundRect(-175, -470, 105, 200, 30); ctx.fill(); outline(ctx, 6);
    ctx.fillStyle = '#44403c';
    ctx.beginPath(); ctx.roundRect(-165, -520, 85, 60, 22); ctx.fill(); outline(ctx, 5);
    return;
  }
  groundShadow(ctx, 0, 380);
  // Body: a low wedge, long bonnet, rounded tail.
  ctx.beginPath();
  ctx.moveTo(-345, -95);
  ctx.quadraticCurveTo(-360, -250, -300, -290);
  ctx.lineTo(-130, -300);
  ctx.quadraticCurveTo(-60, -262, 40, -262);
  ctx.lineTo(120, -262);
  ctx.quadraticCurveTo(300, -250, 345, -205);
  ctx.quadraticCurveTo(372, -170, 360, -105);
  ctx.quadraticCurveTo(355, -62, 300, -55);
  ctx.lineTo(-300, -55);
  ctx.quadraticCurveTo(-340, -60, -345, -95);
  ctx.closePath();
  ctx.fillStyle = paint(ctx, colour, -300, -55);
  ctx.fill();
  outline(ctx);
  // Wheel arches cut dark into the body.
  ctx.fillStyle = '#111827';
  for (const x of [-205, 215]) { ctx.beginPath(); ctx.arc(x, -72, 92, Math.PI, 0); ctx.fill(); }
  // A shine along the shoulder, the door line, an intake, racing stripe.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-290, -270); ctx.quadraticCurveTo(0, -245, 300, -228); ctx.stroke();
  ctx.strokeStyle = shadeHex(colour, 0.5); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-120, -250); ctx.lineTo(-110, -110); ctx.quadraticCurveTo(-20, -95, 90, -110); ctx.lineTo(95, -245); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.roundRect(-100, -175, 120, 36, 16); ctx.fill();
  ctx.fillStyle = 'rgba(248,250,252,0.85)';
  ctx.beginPath(); ctx.moveTo(120, -258); ctx.quadraticCurveTo(250, -250, 330, -215); ctx.lineTo(320, -200); ctx.quadraticCurveTo(240, -232, 120, -240); ctx.closePath(); ctx.fill();
  // Raked windscreen in a black frame, a mirror.
  ctx.beginPath(); ctx.moveTo(105, -268); ctx.lineTo(35, -420); ctx.lineTo(10, -415); ctx.lineTo(75, -266); ctx.closePath();
  ctx.fillStyle = glassFill(ctx, -420, -266, 0.55); ctx.fill(); outline(ctx, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(70, -300); ctx.lineTo(40, -370); ctx.stroke();
  ctx.fillStyle = paint(ctx, colour, -320, -280);
  ctx.beginPath(); ctx.ellipse(130, -295, 26, 16, -0.2, 0, Math.PI * 2); ctx.fill(); outline(ctx, 4);
  // Lights and bumpers.
  lamp(ctx, 340, -170, 18, 13, '#fffbeb', 'rgba(254, 240, 138, 0.55)');
  lamp(ctx, -340, -200, 10, 18, '#ef4444', 'rgba(239, 68, 68, 0.45)');
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath(); ctx.roundRect(250, -78, 120, 18, 8); ctx.fill(); outline(ctx, 4);
  ctx.beginPath(); ctx.roundRect(-365, -82, 100, 18, 8); ctx.fill(); outline(ctx, 4);
  // Steering wheel peeking over the door.
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(70, -300, 16, 46, -0.35, 0, Math.PI * 2); ctx.stroke();
  wheel(ctx, -205, 74, t, 10);
  wheel(ctx, 215, 74, t, 10);
  speedLines(ctx, t, -370, -230);
}

function jeep(ctx: CanvasRenderingContext2D, t: number, front: boolean): void {
  const olive = '#556b2f';
  if (!front) {
    // Roll cage, the spare wheel on the back, seat back.
    ctx.strokeStyle = '#27272a'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-230, -300); ctx.lineTo(-215, -590); ctx.lineTo(70, -590); ctx.lineTo(150, -330); ctx.stroke();
    ctx.strokeStyle = '#52525b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-225, -575); ctx.lineTo(70, -575); ctx.stroke();
    wheel(ctx, -360, 82, 0, 0, true, '#9ca3af');
    ctx.save(); ctx.translate(0, -175); wheel(ctx, -360, 82, 0, 0, true, '#9ca3af'); ctx.restore();
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.roundRect(-180, -460, 110, 180, 26); ctx.fill(); outline(ctx, 6);
    return;
  }
  groundShadow(ctx, 0, 400);
  // The tub, with a dip where you climb in, a raised bonnet.
  ctx.beginPath();
  ctx.moveTo(-330, -70);
  ctx.lineTo(-335, -310);
  ctx.quadraticCurveTo(-330, -322, -315, -322);
  ctx.lineTo(-140, -322);
  ctx.quadraticCurveTo(-120, -270, -60, -268);
  ctx.lineTo(60, -268);
  ctx.quadraticCurveTo(110, -270, 130, -330);
  ctx.lineTo(320, -330);
  ctx.quadraticCurveTo(342, -328, 345, -305);
  ctx.lineTo(348, -80);
  ctx.quadraticCurveTo(345, -62, 325, -62);
  ctx.lineTo(-310, -62);
  ctx.closePath();
  ctx.fillStyle = paint(ctx, olive, -330, -62);
  ctx.fill();
  outline(ctx);
  // Flared arches, a step, a grille, a round headlight, a bull bar.
  for (const x of [-215, 220]) {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(x, -84, 104, Math.PI, 0); ctx.fill();
    ctx.fillStyle = paint(ctx, '#3f5222', -200, -120);
    ctx.beginPath(); ctx.arc(x, -84, 116, Math.PI * 1.05, Math.PI * 1.95); ctx.arc(x, -84, 100, Math.PI * 1.95, Math.PI * 1.05, true); ctx.closePath(); ctx.fill(); outline(ctx, 5);
  }
  ctx.fillStyle = '#27272a';
  ctx.beginPath(); ctx.roundRect(-90, -78, 200, 18, 6); ctx.fill();
  ctx.fillStyle = '#1c1917';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.roundRect(318, -300 + i * 30, 22, 18, 5); ctx.fill(); }
  lamp(ctx, 330, -250, 20, 24, '#fffbeb', 'rgba(254, 240, 138, 0.55)');
  ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(355, -120); ctx.lineTo(385, -120); ctx.lineTo(385, -290); ctx.stroke();
  // Army-style star and a stencilled number.
  ctx.fillStyle = 'rgba(236, 252, 203, 0.85)';
  ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center';
  words(ctx, '★', 220, -190);
  ctx.font = 'bold 34px sans-serif';
  words(ctx, 'MH 12 4X4', -215, -200);
  // Upright windscreen.
  ctx.beginPath(); ctx.roundRect(120, -540, 26, 215, 6);
  ctx.fillStyle = '#27272a'; ctx.fill();
  ctx.fillStyle = glassFill(ctx, -530, -335, 0.4);
  ctx.beginPath(); ctx.roundRect(126, -525, 14, 190, 4); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(80, -330, 16, 48, -0.4, 0, Math.PI * 2); ctx.stroke();
  wheel(ctx, -215, 86, t, 9, true, '#9ca3af');
  wheel(ctx, 220, 86, t, 9, true, '#9ca3af');
  speedLines(ctx, t, -360, -250);
}

function truckSide(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = paint(ctx, '#f97316', y, y + h);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); outline(ctx);
  // Painted yellow bands with green dots, flowers and the slogan.
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x + 8, y + 10, w - 16, 26);
  ctx.fillRect(x + 8, y + h - 36, w - 16, 26);
  ctx.fillStyle = '#16a34a';
  for (let i = x + 24; i < x + w - 10; i += 44) { ctx.beginPath(); ctx.arc(i, y + 23, 8, 0, Math.PI * 2); ctx.fill(); }
  for (let f = 0; f < 4; f++) {
    const cx = x + 80 + f * ((w - 160) / 3);
    const cy = y + h - 90;
    for (let p = 0; p < 6; p++) {
      ctx.fillStyle = ['#db2777', '#2563eb', '#16a34a', '#7c3aed'][f];
      ctx.beginPath(); ctx.ellipse(cx + Math.cos((p / 6) * Math.PI * 2) * 18, cy + Math.sin((p / 6) * Math.PI * 2) * 18, 13, 7, (p / 6) * Math.PI * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 8; ctx.strokeStyle = '#7c2d12'; ctx.fillStyle = '#fef08a';
  words(ctx, 'HORN OK', x + w / 2, y + h * 0.42, true);
  ctx.font = 'bold 50px sans-serif';
  words(ctx, 'PLEASE', x + w / 2, y + h * 0.42 + 62, true);
  ctx.restore();
}

function truck(ctx: CanvasRenderingContext2D, t: number, front: boolean): void {
  const yellow = '#facc15';
  if (!front) {
    groundShadow(ctx, -250, 640);
    // The load of red sandalwood over the top of the box.
    for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
      const x = -730 + i * 88 + row * 40;
      const y = -640 - row * 60;
      ctx.fillStyle = '#9a3412';
      ctx.beginPath(); ctx.roundRect(x - 40, y - 34, 80, 68, 30); ctx.fill(); outline(ctx, 5);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.ellipse(x + 26, y, 14, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + 26, y, 7, 15, 0, 0, Math.PI * 2); ctx.stroke();
    }
    truckSide(ctx, -790, -620, 660, 500);
    // The cab, with its window glass behind the driver.
    ctx.fillStyle = paint(ctx, yellow, -660, -120);
    ctx.beginPath();
    ctx.moveTo(-120, -120); ctx.lineTo(-120, -650); ctx.quadraticCurveTo(-118, -680, -80, -680);
    ctx.lineTo(180, -680); ctx.quadraticCurveTo(250, -675, 270, -560); ctx.lineTo(285, -120); ctx.closePath();
    ctx.fill(); outline(ctx);
    ctx.fillStyle = glassFill(ctx, -640, -400, 0.45);
    ctx.beginPath(); ctx.moveTo(-70, -400); ctx.lineTo(-70, -630); ctx.lineTo(170, -630); ctx.quadraticCurveTo(225, -620, 238, -540); ctx.lineTo(245, -400); ctx.closePath();
    ctx.fill(); outline(ctx, 5);
    // A painted visor over the windscreen with a black nazar tassel.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-130, -705, 420, 34, 12); ctx.fill(); outline(ctx, 5);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(260, -672); ctx.lineTo(262, -610); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(262, -600, 12, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // The cab's door (hides the driver below the window), bumper, lights, mudguards.
  ctx.fillStyle = paint(ctx, yellow, -400, -120);
  ctx.beginPath(); ctx.roundRect(-120, -400, 405, 280, 16); ctx.fill(); outline(ctx);
  ctx.strokeStyle = shadeHex(yellow, 0.55); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-80, -380, 250, 230, 12); ctx.stroke();
  ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.roundRect(120, -290, 40, 14, 6); ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
  words(ctx, 'लाल चंदन', 40, -200);
  ctx.fillStyle = '#9ca3af';
  ctx.beginPath(); ctx.roundRect(250, -150, 70, 60, 10); ctx.fill(); outline(ctx, 5);
  lamp(ctx, 290, -330, 22, 26, '#fffbeb', 'rgba(254, 240, 138, 0.55)');
  ctx.fillStyle = '#111827';
  for (const x of [150, -420, -640]) { ctx.beginPath(); ctx.arc(x, -90, 104, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-790, -130, 1000, 30);
  for (const x of [150, -420, -640]) wheel(ctx, x, 90, t, 8, false, '#f3f4f6');
}

function helicopter(ctx: CanvasRenderingContext2D, t: number, front: boolean): void {
  const blue = '#1d4ed8';
  if (!front) {
    // Tail boom, fin and tail rotor; the cabin's back half behind the pilot.
    ctx.beginPath();
    ctx.moveTo(-220, -420); ctx.lineTo(-760, -470); ctx.lineTo(-760, -440); ctx.lineTo(-220, -330); ctx.closePath();
    ctx.fillStyle = paint(ctx, blue, -470, -330); ctx.fill(); outline(ctx);
    ctx.beginPath(); ctx.moveTo(-740, -455); ctx.lineTo(-810, -600); ctx.lineTo(-760, -600); ctx.lineTo(-700, -455); ctx.closePath();
    ctx.fillStyle = paint(ctx, blue, -600, -455); ctx.fill(); outline(ctx, 6);
    ctx.save(); ctx.translate(-775, -540); ctx.rotate(t * 45);
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-85, 0); ctx.lineTo(85, 0); ctx.moveTo(0, -85); ctx.lineTo(0, 85); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(148,163,184,0.18)'; ctx.beginPath(); ctx.arc(-775, -540, 88, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-60, -380, 300, 250, 0, 0, Math.PI * 2);
    ctx.fillStyle = paint(ctx, blue, -630, -130); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(-150, -470, 110, 230, 28); ctx.fill();
    ctx.fillStyle = 'rgba(248,250,252,0.9)';
    ctx.beginPath(); ctx.ellipse(-200, -330, 70, 22, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
    words(ctx, 'VT-PUSH', -200, -320);
    return;
  }
  groundShadow(ctx, 0, 420, 0.22);
  // The belly (hides the pilot's legs), a white stripe, the glass bubble over the pilot.
  ctx.beginPath();
  ctx.moveTo(-330, -320);
  ctx.quadraticCurveTo(-340, -140, -150, -110);
  ctx.lineTo(180, -110);
  ctx.quadraticCurveTo(330, -130, 345, -250);
  ctx.lineTo(330, -320);
  ctx.closePath();
  ctx.fillStyle = paint(ctx, blue, -320, -110); ctx.fill(); outline(ctx);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.moveTo(-325, -250); ctx.quadraticCurveTo(0, -225, 335, -265); ctx.lineTo(332, -235); ctx.quadraticCurveTo(0, -195, -318, -220); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(70, -400, 270, 250, 0, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fillStyle = glassFill(ctx, -650, -320, 0.32); ctx.fill(); outline(ctx, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(70, -400, 225, Math.PI * 1.55, Math.PI * 1.8); ctx.stroke();
  lamp(ctx, -780, -470, 9, 9, '#ef4444', 'rgba(239,68,68,0.5)');
  // Skids on struts.
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  for (const x of [-160, 170]) { ctx.beginPath(); ctx.moveTo(x, -115); ctx.lineTo(x + (x < 0 ? -20 : 20), -14); ctx.stroke(); }
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(-320, -12); ctx.lineTo(320, -12); ctx.quadraticCurveTo(370, -14, 380, -50); ctx.stroke();
  // Mast and a blurred main rotor with two blades sweeping.
  ctx.fillStyle = '#374151';
  ctx.beginPath(); ctx.roundRect(-40, -690, 80, 60, 12); ctx.fill(); outline(ctx, 5);
  ctx.fillStyle = 'rgba(148,163,184,0.22)';
  ctx.beginPath(); ctx.ellipse(0, -700, 560, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 16;
  for (const phase of [0, Math.PI / 2]) {
    const reach = 560 * Math.cos(t * 38 + phase);
    ctx.beginPath(); ctx.moveTo(-reach, -700); ctx.lineTo(reach, -700); ctx.stroke();
  }
  ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(0, -700, 18, 0, Math.PI * 2); ctx.fill();
}

function twoWheeler(ctx: CanvasRenderingContext2D, kind: 'bicycle' | 'motorcycle', t: number): void {
  groundShadow(ctx, 0, 220);
  const frame = kind === 'bicycle' ? '#2563eb' : '#dc2626';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'motorcycle') {
    wheel(ctx, -150, 72, t, 10);
    wheel(ctx, 170, 72, t, 10);
    ctx.fillStyle = paint(ctx, '#9ca3af', -200, -80);
    ctx.beginPath(); ctx.roundRect(-70, -180, 130, 90, 20); ctx.fill(); outline(ctx, 5);
    ctx.fillStyle = paint(ctx, frame, -300, -200);
    ctx.beginPath(); ctx.moveTo(-60, -230); ctx.quadraticCurveTo(10, -310, 110, -270); ctx.lineTo(100, -215); ctx.quadraticCurveTo(10, -200, -60, -200); ctx.closePath(); ctx.fill(); outline(ctx, 6);
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.roundRect(-210, -240, 160, 34, 14); ctx.fill(); outline(ctx, 5);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(170, -72); ctx.lineTo(115, -300); ctx.stroke();
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(-60, -100); ctx.lineTo(-250, -120); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(90, -320); ctx.lineTo(150, -305); ctx.stroke();
    lamp(ctx, 140, -260, 18, 18, '#fffbeb', 'rgba(254,240,138,0.5)');
  } else {
    wheel(ctx, -140, 66, t, 6);
    wheel(ctx, 160, 66, t, 6);
    ctx.strokeStyle = frame; ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-140, -66); ctx.lineTo(-30, -220); ctx.lineTo(90, -220); ctx.lineTo(160, -66);
    ctx.moveTo(-140, -66); ctx.lineTo(0, -80); ctx.lineTo(-30, -220); ctx.moveTo(0, -80); ctx.lineTo(90, -220);
    ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-30, -220); ctx.lineTo(-40, -260); ctx.moveTo(-80, -262); ctx.lineTo(10, -262); ctx.moveTo(90, -220); ctx.lineTo(100, -290); ctx.lineTo(150, -292); ctx.stroke();
    ctx.save(); ctx.translate(0, -80); ctx.rotate(t * 7);
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.stroke();
    ctx.restore();
  }
}

/** Draws a vehicle around a rider standing in `slot`, facing `direction` (1 right, -1 left). */
export function drawVehicleArt(ctx: CanvasRenderingContext2D, kind: Vehicle, slot: StageSlot, t: number, direction: number, front: boolean): void {
  ctx.save();
  ctx.translate(slot.x, slot.floorY);
  const k = slot.h / 720;
  ctx.scale(k * direction, k);
  ctx.lineJoin = 'round';
  facing = direction;
  try {
    switch (kind) {
      case 'car': car(ctx, t, front); break;
      case 'jeep': jeep(ctx, t, front); break;
      case 'truck': truck(ctx, t, front); break;
      case 'helicopter': helicopter(ctx, t, front); break;
      default: if (front) twoWheeler(ctx, kind, t);
    }
  } finally {
    ctx.restore();
  }
}
