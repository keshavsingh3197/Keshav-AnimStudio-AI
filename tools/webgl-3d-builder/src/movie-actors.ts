/**
 * The 3D movie's cartoon people: modelled from the same description as the 2D built-in cartoons
 * (role, skin, hair, shirt and trouser colours, and extras: moustache, beard, glasses, bald, cap,
 * pigtails, teeth, curly, unibrow, long hair, stubble, vest, open shirt, lungi, saree, gold chain,
 * sunglasses, tilak). Big heads, jointed arms and legs, a face that blinks, brows and a
 * mouth that follow the emotion, and poses for every gesture and stunt the script can ask for.
 */
import * as THREE from 'three';
import { addToonOutline, clamp, glass, glow, lerp, mesh, rbox, rng, std } from './movie-kit';

export interface ActorLook {
  readonly role: string;
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly bottom: string;
  readonly extras: readonly string[];
  readonly seed: number;
  /** The vest (or chest) seen in an open shirt, or at the collar under a shirt. */
  readonly inner?: string;
}

interface Limb { readonly a: THREE.Group; readonly b: THREE.Group }

export interface ActorRig {
  readonly root: THREE.Group;
  readonly body: THREE.Group;
  readonly torso: THREE.Group;
  readonly head: THREE.Group;
  readonly armL: Limb;
  readonly armR: Limb;
  readonly legL: Limb;
  readonly legR: Limb;
  readonly eyes: THREE.Group;
  readonly pupils: readonly THREE.Object3D[];
  readonly browL: THREE.Object3D;
  readonly browR: THREE.Object3D;
  readonly mouthOpen: THREE.Object3D;
  readonly smile: THREE.Object3D;
  readonly frown: THREE.Object3D;
  readonly flat: THREE.Object3D;
  /** Height to the top of the head, metres, at scale 1. */
  readonly height: number;
  readonly scale: number;
  readonly seed: number;
  /** Rugged mass-hero build (long wavy hair + full beard + open shirt/chain): gives iconic tilted-shoulder swagger. */
  readonly massHero?: boolean;
  /** 3D silver pistol/revolver (bandook) in right hand + muzzle flash, bullet tracer & gunsmoke. */
  readonly pistol?: THREE.Group;
  /** The revolver's swing-out crane (rotates on the barrel axis) and the six-shot drum inside it (spins). */
  readonly cylinderCrane?: THREE.Group;
  readonly cylinder?: THREE.Group;
  readonly muzzleFlash?: THREE.Group;
  readonly bulletTracer?: THREE.Mesh;
  readonly gunSmoke?: THREE.Group;
  readonly alwaysCarryPistol?: boolean;
  /** 3D wooden/camp chair, glass liquor bottle, glass shatter shards, blood hand drops & fear sweat drops. */
  readonly chair?: THREE.Group;
  readonly bottle?: THREE.Group;
  readonly thrownBottle?: THREE.Group;
  readonly bottleShards?: THREE.Group;
  readonly bloodDrops?: THREE.Group;
  readonly sweatDrops?: THREE.Group;
}

const HIP_Y = 0.86;
const HEAD_R = 0.25;

function shade(hex: string, k: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

export function buildActor(look: ActorLook): ActorRig {
  const has = (e: string) => look.extras.includes(e);
  const role = look.role;
  const monkey = role === 'monkey';
  const woman = role === 'woman';
  const child = role === 'child';
  const elder = role === 'elder';
  const police = role === 'king' && /a3a05a|4b5320/i.test(look.top + look.bottom);
  const r = rng(look.seed || 1);
  const skin = std(look.skin, has('bald') ? 0.38 : 0.55);
  const top = std(look.top, 0.75);
  const bottom = std(look.bottom, 0.8);
  const hair = std(look.hair, 0.85);
  const shoe = std(woman ? '#7c2d12' : '#2b2118', 0.5, 0.05);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // 3D Wooden / Camp Chair (unmistakable slatted teak wood backrest, armrests & legs).
  const chair = new THREE.Group();
  const wood = std('#9a5b2c', 0.78);
  const woodDark = std('#6b3b18', 0.85);
  const frame = std('#3f2a1d', 0.65, 0.25);
  // Seat cushion/plank
  mesh(rbox(0.68, 0.08, 0.58, 0.025), wood, 0, 0.5, -0.02, chair);
  // Tall slatted wooden backrest visible behind & above shoulders
  for (const sx of [-0.3, 0.3]) {
    mesh(rbox(0.065, 0.86, 0.065, 0.015), woodDark, sx, 0.88, -0.29, chair).rotation.x = -0.07;
  }
  for (const sy of [0.68, 0.9, 1.12, 1.26]) {
    mesh(rbox(0.62, 0.1, 0.045, 0.015), wood, 0, sy, -0.29 - (sy - 0.5) * 0.07, chair).rotation.x = -0.07;
  }
  // 4 sturdy chair legs + side stretchers + armrests
  for (const lx of [-0.29, 0.29]) {
    for (const lz of [-0.27, 0.21]) {
      mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.5, 10), frame, lx, 0.25, lz, chair);
    }
    mesh(rbox(0.035, 0.035, 0.48, 0.01), frame, lx, 0.18, -0.03, chair);
    // Wide armrests + front support post
    mesh(rbox(0.08, 0.055, 0.52, 0.015), wood, lx * 1.16, 0.76, -0.04, chair);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 10), woodDark, lx * 1.16, 0.63, 0.17, chair);
  }
  chair.visible = false;
  root.add(chair);

  // 3D Flying Glass Bottle (arcs spinning through the air during throw-bottle!) + shattering glass shards.
  const thrownBottle = new THREE.Group();
  const bottleGlass = glass('#16a34a', 0.86);
  mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.3, 14), bottleGlass, 0, 0, 0, thrownBottle);
  mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.13, 12), bottleGlass, 0, 0.2, 0, thrownBottle);
  mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 10), std('#ef4444', 0.4), 0, 0.27, 0, thrownBottle);
  mesh(new THREE.CylinderGeometry(0.069, 0.069, 0.09, 14), std('#fef08a', 0.55), 0, -0.01, 0, thrownBottle);
  thrownBottle.visible = false;
  root.add(thrownBottle);

  const bottleShards = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const sh = mesh(
      new THREE.OctahedronGeometry(0.06 + (i % 3) * 0.02, 0),
      i % 2 === 0 ? glow('#4ade80') : glow('#fef9c3'),
      0, 0, 0, bottleShards,
    );
    sh.scale.set(1.4, 0.45, 0.95);
  }
  bottleShards.visible = false;
  root.add(bottleShards);

  // Legs: thigh and shin in the trousers (a woman's salwar shows below her kurta), shoes.
  const lungi = has('lungi');
  const leg = (side: number): Limb => {
    const a = new THREE.Group();
    a.position.set(side * 0.11, HIP_Y, 0);
    body.add(a);
    mesh(new THREE.CapsuleGeometry(0.088, 0.3, 6, 14), bottom, 0, -0.21, 0, a);
    const b = new THREE.Group();
    b.position.y = -0.43;
    a.add(b);
    mesh(new THREE.CapsuleGeometry(0.076, 0.3, 6, 14), lungi ? skin : bottom, 0, -0.2, 0, b);
    mesh(rbox(0.15, 0.1, 0.29, 0.045), shoe, 0, -0.4, 0.05, b);
    return { a, b };
  };
  const legL = leg(-1);
  const legR = leg(1);

  const torso = new THREE.Group();
  torso.position.y = HIP_Y;
  body.add(torso);
  const pelvis = mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.2, 22), bottom, 0, 0.02, 0, torso);
  pelvis.scale.z = 0.75;
  const shirt = mesh(new THREE.CapsuleGeometry(0.215, 0.3, 8, 22), top, 0, 0.34, 0, torso);
  shirt.scale.set(1, 1, 0.74);
  // Collar, a placket of buttons, a belt.
  // No shirt: the top is the skin, so there is no collar, placket or buttons.
  const bare = look.top.toLowerCase() === look.skin.toLowerCase() && !monkey;
  if (!bare) {
    const collar = mesh(new THREE.TorusGeometry(0.08, 0.028, 8, 18), std(shade(look.top, 0.85), 0.7), 0, 0.665, 0.01, torso);
    collar.rotation.x = Math.PI / 2;
  } else {
    // A hint of chest and a navel.
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.09, 16, 10), skin, s * 0.085, 0.5, 0.115, torso).scale.set(1.1, 0.7, 0.45);
    mesh(new THREE.SphereGeometry(0.012, 8, 6), std(shade(look.skin, 0.6), 0.6), 0, 0.22, 0.16, torso);
  }
  const openShirt = has('openshirt');
  if (!monkey && look.inner) {
    // An open shirt shows the vest (or the chest) down the front; a vest under a buttoned shirt shows at the collar.
    const inner = std(look.inner, 0.8);
    const panel = mesh(new THREE.CylinderGeometry(openShirt ? 0.09 : 0.06, 0.01, openShirt ? 0.46 : 0.14, 3), inner, 0, openShirt ? 0.42 : 0.6, 0.152, torso);
    panel.rotation.set(Math.PI, Math.PI / 2, 0);
    panel.scale.z = 0.25;
    if (openShirt) {
      for (const s of [-1, 1]) {
        const lapel = mesh(rbox(0.06, 0.3, 0.02, 0.01), std(shade(look.top, 0.9), 0.75), s * 0.075, 0.5, 0.16, torso);
        lapel.rotation.z = s * -0.28;
      }
    }
  }
  if (!monkey && !openShirt && !bare) {
    mesh(new THREE.BoxGeometry(0.03, 0.42, 0.01), std(shade(look.top, 0.8), 0.7), 0, 0.38, 0.158, torso);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.012, 8, 6), std('#f8fafc', 0.4), 0, 0.2 + i * 0.11, 0.165, torso);
  }
  if (!monkey) {
    if (!lungi) {
      const belt = mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 28), std(police ? '#3f2a14' : '#1f1f1f', 0.5), 0, 0.1, 0, torso);
      belt.rotation.x = Math.PI / 2;
      belt.scale.y = 0.75;
      mesh(rbox(0.07, 0.05, 0.02, 0.01), std('#d4a017', 0.3, 0.9), 0, 0.1, 0.155, torso);
    }
  }
  if (woman) {
    // A kurta flaring over the hips.
    mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.6, 26, 1, true), new THREE.MeshStandardMaterial({ color: look.top, roughness: 0.75, side: THREE.DoubleSide }), 0, -0.2, 0, torso).scale.z = 0.8;
    const dupatta = mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24, Math.PI), std(shade(look.top, 1.25), 0.8), 0, 0.5, 0.05, torso);
    dupatta.rotation.set(0.35, 0, Math.PI);
  }
  if (lungi) {
    // A lungi wrapped from the waist to the shins, with a light border near the hem and a tucked fold.
    const wrap = new THREE.MeshStandardMaterial({ color: look.bottom, roughness: 0.85, side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(0.215, 0.27, 0.66, 28, 1, true), wrap, 0, -0.26, 0, torso).scale.z = 0.8;
    mesh(new THREE.CylinderGeometry(0.268, 0.272, 0.035, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8, side: THREE.DoubleSide }), 0, -0.52, 0, torso).scale.z = 0.8;
    mesh(rbox(0.07, 0.5, 0.02, 0.01), std(shade(look.bottom, 0.8), 0.85), 0.08, -0.22, 0.205, torso).rotation.z = -0.12;
  }
  if (woman && has('saree')) {
    // The pallu across the body and over the shoulder, gold-bordered.
    const pallu = mesh(rbox(0.14, 0.78, 0.025, 0.01), std(look.bottom, 0.7), 0.02, 0.32, 0.17, torso);
    pallu.rotation.z = 0.62;
    const border = mesh(rbox(0.02, 0.78, 0.03, 0.005), std('#d4a017', 0.3, 0.9), 0.07, 0.36, 0.18, torso);
    border.rotation.z = 0.62;
    mesh(rbox(0.16, 0.35, 0.12, 0.04), std(look.bottom, 0.7), -0.2, 0.55, -0.02, torso);
  }
  if (has('chain')) {
    const chain = mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 32), std('#e8b923', 0.25, 1), 0, 0.6, 0.06, torso);
    chain.rotation.x = Math.PI / 2 - 0.55;
    mesh(new THREE.SphereGeometry(0.025, 12, 8), std('#e8b923', 0.25, 1), 0, 0.5, 0.165, torso);
  }
  if (police) {
    for (const s of [-1, 1]) mesh(rbox(0.12, 0.03, 0.14, 0.01), std('#4b5320', 0.6), s * 0.2, 0.6, 0, torso);
    mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 12), std('#d4a017', 0.3, 0.9), -0.1, 0.5, 0.16, torso).rotation.x = Math.PI / 2;
  }
  mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.12, 14), skin, 0, 0.71, 0, torso);

  // Arms: a short sleeve, a bare forearm, a round hand.
  const arm = (side: number): Limb => {
    const a = new THREE.Group();
    a.position.set(side * 0.275, 0.58, 0);
    torso.add(a);
    mesh(new THREE.SphereGeometry(0.088, 16, 12), top, 0, 0, 0, a);
    mesh(new THREE.CapsuleGeometry(0.074, 0.18, 6, 14), top, 0, -0.13, 0, a);
    const b = new THREE.Group();
    b.position.y = -0.3;
    a.add(b);
    mesh(new THREE.CapsuleGeometry(0.058, 0.2, 6, 14), monkey ? top : skin, 0, -0.13, 0, b);
    const hand = mesh(new THREE.SphereGeometry(0.074, 16, 12), skin, 0, -0.29, 0.01, b);
    hand.scale.set(1, 1.1, 0.85);
    mesh(new THREE.CapsuleGeometry(0.025, 0.05, 4, 8), skin, side * -0.05, -0.26, 0.04, b).rotation.z = side * 0.6;
    return { a, b };
  };
  const armL = arm(-1);
  const armR = arm(1);

  // Bold 3D Silver Revolver / Bandook attached to right hand (+ muzzle flash, bullet tracer & gunsmoke).
  const pistol = new THREE.Group();
  pistol.position.set(0, -0.31, 0.07);
  pistol.rotation.x = Math.PI / 2;
  const steel = std('#e2e8f0', 0.18, 0.94);
  const darkSteel = std('#475569', 0.35, 0.85);
  const walnutGrip = std('#6b3a19', 0.65, 0.12);
  // Sculpted walnut grip & trigger guard
  mesh(rbox(0.056, 0.15, 0.072, 0.014), walnutGrip, 0, -0.06, -0.03, pistol).rotation.x = 0.28;
  mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14), darkSteel, 0, -0.015, 0.045, pistol).rotation.y = Math.PI / 2;
  // Receiver & heavy chrome barrel with under-lug & front sight
  mesh(rbox(0.056, 0.08, 0.16, 0.01), steel, 0, 0.038, 0.04, pistol);
  mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.3, 14), steel, 0, 0.055, 0.24, pistol).rotation.x = Math.PI / 2;
  mesh(rbox(0.032, 0.034, 0.22, 0.006), darkSteel, 0, 0.025, 0.21, pistol);
  // Revolving 6-shot cylinder on its own crane, so the 'check-gun' beat can swing it out sideways,
  // spin it chamber by chamber and snap it shut. The crane pivots on the barrel axis just below the
  // drum (like a real double-action revolver); the drum spins on its own axis inside the crane.
  const cylinderCrane = new THREE.Group();
  cylinderCrane.position.set(0, 0.004, 0.065);
  pistol.add(cylinderCrane);
  const cylinder = new THREE.Group();
  cylinder.position.set(0, 0.04, 0);
  cylinderCrane.add(cylinder);
  mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.088, 12), darkSteel, 0, 0, 0, cylinder).rotation.x = Math.PI / 2;
  // Six brass rounds in the chambers, seen on the breech face once the drum swings out; one chamber
  // left empty and one steel flute make the spin readable even at a distance.
  const brass = std('#d4a017', 0.3, 0.9);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const round = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 10), i === 5 ? std('#0f172a', 0.6, 0.4) : brass, Math.cos(a) * 0.027, Math.sin(a) * 0.027, -0.044, cylinder);
    round.rotation.x = Math.PI / 2;
    round.castShadow = false;
  }
  mesh(new THREE.BoxGeometry(0.012, 0.006, 0.07), steel, 0, 0.043, 0, cylinder).castShadow = false;
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), steel, 0, -0.02, 0.02, cylinderCrane).rotation.x = Math.PI / 2;
  mesh(rbox(0.016, 0.04, 0.028, 0.005), steel, 0, 0.088, -0.02, pistol).rotation.x = -0.45;
  mesh(new THREE.BoxGeometry(0.014, 0.032, 0.022), steel, 0, 0.088, 0.36, pistol);
  // Multi-spike muzzle flash + orange dynamic light
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(0, 0.055, 0.42);
  mesh(new THREE.OctahedronGeometry(0.18, 0), glow('#fef08a'), 0, 0, 0, muzzleFlash).scale.set(1.1, 1.1, 2.3);
  mesh(new THREE.OctahedronGeometry(0.13, 0), glow('#f97316'), 0, 0, 0.08, muzzleFlash).scale.set(1.6, 0.55, 1.8);
  mesh(new THREE.OctahedronGeometry(0.13, 0), glow('#f97316'), 0, 0, 0.08, muzzleFlash).scale.set(0.55, 1.6, 1.8);
  const flashLight = new THREE.PointLight('#fb923c', 22, 11, 1.6);
  muzzleFlash.add(flashLight);
  muzzleFlash.visible = false;
  pistol.add(muzzleFlash);
  // Glowing 3D bullet tracer streak zipping out of the barrel
  const bulletTracer = mesh(new THREE.CylinderGeometry(0.016, 0.032, 1.1, 8), glow('#fde047'), 0, 0.055, 0.9, pistol);
  bulletTracer.rotation.x = Math.PI / 2;
  bulletTracer.castShadow = false;
  bulletTracer.visible = false;
  // Expanding 3D gunsmoke puffs drifting from the barrel
  const gunSmoke = new THREE.Group();
  gunSmoke.position.set(0, 0.06, 0.44);
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 1, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 4; i++) {
    const puff = mesh(new THREE.SphereGeometry(0.075 + i * 0.02, 10, 8), smokeMat, (i - 1.5) * 0.05, i * 0.06, i * 0.09, gunSmoke);
    puff.castShadow = false;
  }
  gunSmoke.visible = false;
  pistol.add(gunSmoke);
  const alwaysCarryPistol = has('gun');
  pistol.visible = alwaysCarryPistol;
  armR.b.add(pistol);

  // Larger, clearly visible 3D Glass Liquor Bottle in right hand (for drink & early wind-up of throw-bottle).
  const bottle = new THREE.Group();
  bottle.position.set(0, -0.31, 0.05);
  bottle.rotation.x = 0.25;
  mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.29, 14), bottleGlass, 0, 0.09, 0, bottle);
  mesh(new THREE.CylinderGeometry(0.023, 0.034, 0.125, 12), bottleGlass, 0, 0.28, 0, bottle);
  mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 10), std('#ef4444', 0.4), 0, 0.35, 0, bottle);
  mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.085, 14), std('#fef08a', 0.55), 0, 0.08, 0, bottle);
  bottle.visible = false;
  armR.b.add(bottle);

  // Stylized 3D Crimson Hand Splash & Dripping Drops (shown during blood-hand & intense angry beard-swipe).
  const bloodDrops = new THREE.Group();
  bloodDrops.position.set(0, -0.3, 0.04);
  const crimson = glow('#dc2626');
  const darkRed = std('#991b1b', 0.25, 0.15);
  // Crimson sheen across the palm/fingers + 5 animated falling droplets
  mesh(new THREE.SphereGeometry(0.082, 14, 10), darkRed, 0, 0.01, 0.01, bloodDrops).scale.set(1.05, 1.15, 0.92);
  for (let i = 0; i < 5; i++) {
    const drop = mesh(new THREE.SphereGeometry(0.026 + (i % 2) * 0.01, 10, 8), crimson, (i - 2) * 0.042, -0.08 - i * 0.05, 0.03, bloodDrops);
    drop.scale.set(0.85, 1.55, 0.85);
    drop.castShadow = false;
  }
  bloodDrops.visible = false;
  armL.b.add(bloodDrops);

  // Handheld TV News Microphone for reporters (when 'mic' extra is specified).
  if (has('mic')) {
    const mic = new THREE.Group();
    mic.position.set(0, -0.3, 0.05);
    mic.rotation.x = 0.7;
    mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.16, 10), std('#111827', 0.5, 0.3), 0, 0.04, 0, mic);
    mesh(new THREE.SphereGeometry(0.036, 14, 10), std('#374151', 0.85), 0, 0.135, 0, mic);
    mesh(rbox(0.046, 0.038, 0.046, 0.005), std('#dc2626', 0.4), 0, 0.08, 0, mic);
    armR.b.add(mic);
  }
  // Shoulder-mounted TV Broadcast Video Camera for cameramen (when 'camera' extra is specified).
  if (has('camera')) {
    const cam = new THREE.Group();
    cam.position.set(0.24, 0.74, 0.04);
    const bodyMat = std('#1e293b', 0.45, 0.45);
    const lensMat = std('#0f172a', 0.2, 0.8);
    mesh(rbox(0.18, 0.18, 0.36, 0.02), bodyMat, 0, 0, 0, cam);
    mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.16, 16), lensMat, 0, 0, 0.24, cam).rotation.x = Math.PI / 2;
    mesh(rbox(0.16, 0.14, 0.04, 0.01), bodyMat, 0, 0, 0.33, cam); // matte box
    mesh(new THREE.SphereGeometry(0.022, 10, 8), glow('#ef4444'), 0.075, 0.085, 0.16, cam); // glowing red REC tally light!
    mesh(rbox(0.06, 0.04, 0.14, 0.01), bodyMat, 0, 0.11, 0.02, cam); // top handle
    torso.add(cam);
  }

  // The head.
  const head = new THREE.Group();
  head.position.y = 0.765;
  torso.add(head);
  const cy = HEAD_R * 0.95;
  const skull = mesh(new THREE.SphereGeometry(HEAD_R, 40, 30), skin, 0, cy, 0, head);
  skull.scale.set(1, 1.07, 0.97);
  // Cartoon blue panic/fear sweat droplets popping off the temples when scared or cowering.
  const sweatDrops = new THREE.Group();
  sweatDrops.position.set(0, cy + 0.14, 0.06);
  const sweatMat = glow('#38bdf8');
  for (let i = 0; i < 4; i++) {
    const sgn = i % 2 === 0 ? 1 : -1;
    const sw = mesh(new THREE.SphereGeometry(0.032, 10, 8), sweatMat, sgn * (0.28 + (i >> 1) * 0.08), (i >> 1) * 0.09, 0.04, sweatDrops);
    sw.scale.set(0.75, 1.45, 0.75);
    sw.rotation.z = sgn * -0.45;
    sw.castShadow = false;
  }
  sweatDrops.visible = false;
  head.add(sweatDrops);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(monkey ? 0.09 : 0.058, 14, 10), skin, s * 0.248, cy, -0.01, head);
    ear.scale.set(0.45, 1, 0.75);
  }
  if (monkey) {
    const muzzle = mesh(new THREE.SphereGeometry(0.13, 20, 14), std('#e7c49b', 0.7), 0, cy - 0.08, 0.17, head);
    muzzle.scale.set(1.25, 0.9, 0.8);
  }
  const face = 0.235;
  const beard = has('beard');
  // Eyes: whites, dark pupils with a catchlight, on a group that squashes to blink.
  const eyes = new THREE.Group();
  eyes.position.set(0, cy + 0.035, face - 0.04);
  head.add(eyes);
  const pupils: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const white = mesh(new THREE.SphereGeometry(0.062, 20, 14), std('#ffffff', 0.22), s * 0.088, 0, 0.03, eyes);
    white.scale.set(1, 1.18, 0.6);
    // Subtle upper eyelid rim for sharper, more expressive cartoon eyes.
    const lid = mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 18, Math.PI), std(shade(look.skin, 0.72), 0.6), s * 0.088, 0.018, 0.048, eyes);
    lid.scale.set(1.04, 1.05, 0.5);
    const p = new THREE.Group();
    p.position.set(s * 0.088, -0.004, 0.064);
    eyes.add(p);
    // Warm brown iris ring + deep black pupil + dual catchlights.
    mesh(new THREE.SphereGeometry(0.036, 16, 12), std('#3d2314', 0.25), 0, 0, -0.003, p).scale.z = 0.55;
    mesh(new THREE.SphereGeometry(0.024, 16, 12), std('#0c0a09', 0.2), 0, 0, 0.004, p).scale.z = 0.55;
    mesh(new THREE.SphereGeometry(0.0095, 8, 6), glow('#ffffff'), 0.012, 0.014, 0.02, p);
    mesh(new THREE.SphereGeometry(0.0045, 6, 6), glow('#ffffff'), -0.01, -0.01, 0.018, p);
    pupils.push(p);
  }
  if (!beard && !monkey) {
    // Soft cheek warmth for lively cartoon faces.
    const blush = new THREE.MeshStandardMaterial({ color: '#e87979', roughness: 0.9, transparent: true, opacity: child || woman ? 0.22 : 0.12 });
    for (const s of [-1, 1]) {
      const ch = mesh(new THREE.SphereGeometry(0.048, 12, 10), blush, s * 0.145, cy - 0.055, face - 0.045, head);
      ch.scale.set(1.2, 0.75, 0.35);
      ch.castShadow = false;
    }
  }
  if (has('glasses')) {
    const frame = std('#111111', 0.3, 0.4);
    for (const s of [-1, 1]) {
      mesh(new THREE.TorusGeometry(0.072, 0.011, 8, 28), frame, s * 0.088, cy + 0.035, face + 0.025, head);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 24), new THREE.MeshStandardMaterial({ color: '#0f172a', transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.5 }));
      lens.position.set(s * 0.088, cy + 0.035, face + 0.022);
      head.add(lens);
      const temple = mesh(new THREE.BoxGeometry(0.01, 0.012, 0.2), frame, s * 0.16, cy + 0.04, face - 0.09, head);
      temple.rotation.y = s * 0.15;
    }
    mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), frame, 0, cy + 0.045, face + 0.03, head);
  }
  if (has('shades')) {
    // Dark sunglasses: glossy lenses on a black frame, wrapping to the ears.
    const frame = std('#0b0b0b', 0.25, 0.6);
    const lensMat = new THREE.MeshStandardMaterial({ color: '#05070d', roughness: 0.05, metalness: 0.7 });
    for (const s of [-1, 1]) {
      const lens = mesh(rbox(0.13, 0.085, 0.02, 0.03), lensMat, s * 0.09, cy + 0.035, face + 0.035, head);
      lens.rotation.y = s * 0.12;
      const temple = mesh(new THREE.BoxGeometry(0.012, 0.014, 0.22), frame, s * 0.17, cy + 0.045, face - 0.08, head);
      temple.rotation.y = s * 0.12;
    }
    mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), frame, 0, cy + 0.06, face + 0.04, head);
  }
  if (has('tilak') && !woman) mesh(rbox(0.018, 0.07, 0.008, 0.004), std('#dc2626', 0.5), 0, cy + 0.16, face - 0.01, head);
  const browMat = std(has('bald') || elder ? shade(look.hair, 0.8) : look.hair, 0.8);
  const brow = (x: number, w: number) => {
    const b = mesh(rbox(w, 0.024, 0.03, 0.01), browMat, x, cy + 0.125, face - 0.005, head);
    return b;
  };
  const uni = has('unibrow');
  const browL = brow(uni ? 0 : -0.088, uni ? 0.25 : 0.1);
  const browR = uni ? new THREE.Group() : brow(0.088, 0.1);
  const nose = mesh(new THREE.SphereGeometry(0.043, 16, 12), std(shade(look.skin, 0.94), 0.55), 0, cy - 0.02, face + 0.012, head);
  nose.scale.set(1, 0.9, 1.15);
  // Mouth: open (talking), a smile, a frown or a flat line; one shows at a time.
  const mz = beard ? face + 0.035 : face + 0.004;
  const mouth = new THREE.Group();
  mouth.position.set(0, cy - 0.11, mz);
  head.add(mouth);
  const open = new THREE.Group();
  mouth.add(open);
  const cavity = mesh(new THREE.SphereGeometry(0.052, 20, 14), std('#4a1414', 0.6), 0, 0, 0, open);
  cavity.scale.set(1.25, 1, 0.45);
  mesh(new THREE.SphereGeometry(0.03, 12, 8), std('#e2586b', 0.6), 0, -0.022, 0.012, open).scale.set(1.3, 0.55, 0.5);
  mesh(rbox(0.07, 0.016, 0.01, 0.005), std('#ffffff', 0.3), 0, 0.03, 0.02, open);
  const smile = mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 20, Math.PI), std('#5b1a1a', 0.6), 0, 0.02, 0, mouth);
  smile.rotation.z = Math.PI;
  const frown = mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 20, Math.PI), std('#5b1a1a', 0.6), 0, -0.02, 0, mouth);
  const flat = mesh(rbox(0.07, 0.014, 0.01, 0.006), std('#5b1a1a', 0.6), 0, 0, 0, mouth);
  if (has('teeth')) for (const s of [-1, 1]) mesh(rbox(0.024, 0.03, 0.01, 0.004), std('#ffffff', 0.3), s * 0.014, -0.022, 0.006, mouth);

  // Hair.
  const hairCap = (thetaLength: number, tilt: number, radius = HEAD_R * 1.06) => {
    const cap = mesh(new THREE.SphereGeometry(radius, 36, 20, 0, Math.PI * 2, 0, thetaLength), hair, 0, cy, -0.005, head);
    cap.rotation.x = -tilt;
    cap.scale.set(1, 1.07, 0.98);
    return cap;
  };
  if (monkey) {
    hairCap(Math.PI * 0.42, 0.4, HEAD_R * 1.03);
    // A curled tail.
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -0.15), new THREE.Vector3(0, -0.15, -0.45), new THREE.Vector3(0, 0.2, -0.65), new THREE.Vector3(0, 0.45, -0.55)]);
    mesh(new THREE.TubeGeometry(curve, 24, 0.035, 8), top, 0, 0.05, 0, torso);
  } else if (has('bald') || (elder && !has('longhair') && !has('curly'))) {
    // Bald (and an elder's usual hair): tufts over the ears.
    for (const s of [-1, 1]) {
      const tuft = mesh(new THREE.SphereGeometry(0.085, 14, 10), hair, s * 0.215, cy - 0.01, -0.06, head);
      tuft.scale.set(0.55, 0.85, 1.25);
    }
  } else if (has('curly')) {
    hairCap(Math.PI * 0.5, 0.55, HEAD_R * 1.02);
    for (let i = 0; i < 34; i++) {
      const th = Math.PI * (0.05 + r() * 0.42);
      const ph = r() * Math.PI * 2;
      const v = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.5);
      if (v.z > 0.55 && v.y < 0.55) continue;
      mesh(new THREE.SphereGeometry(0.07 + r() * 0.025, 12, 10), hair, v.x * HEAD_R * 1.05, cy + v.y * HEAD_R * 1.1, v.z * HEAD_R * 1.02, head);
    }
  } else if (has('longhair')) {
    // Sculpted mass-hero / Pushpa wavy hair: voluminous swept top, layered wavy side locks, forehead curl & shoulder mane.
    hairCap(Math.PI * 0.6, 0.48, HEAD_R * 1.1);
    const mane = mesh(new THREE.CapsuleGeometry(0.21, 0.28, 8, 20), hair, 0, cy - 0.19, -0.12, head);
    mane.scale.set(1.32, 1.05, 0.64);
    // Layered wavy locks cascading down both sides past the ears & jaw.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const lock = mesh(
          new THREE.SphereGeometry(0.072 - i * 0.004, 14, 10),
          hair,
          s * (0.235 + Math.sin(i * 1.1) * 0.022),
          cy + 0.04 - i * 0.078,
          -0.02 - i * 0.026,
          head,
        );
        lock.scale.set(0.68, 1.32, 1.05);
        lock.rotation.z = s * (0.14 + (i % 2) * 0.12);
      }
    }
    // Voluminous swept-back wavy crest + signature rugged forehead wave.
    const sweep = mesh(new THREE.SphereGeometry(0.155, 18, 12), hair, 0.02, cy + 0.215, 0.09, head);
    sweep.scale.set(1.68, 0.56, 1.02);
    sweep.rotation.z = -0.14;
    const wave = mesh(new THREE.CapsuleGeometry(0.045, 0.11, 6, 10), hair, -0.11, cy + 0.19, 0.18, head);
    wave.rotation.set(0.35, 0.2, 0.85);
  } else {
    hairCap(Math.PI * 0.55, 0.55);
    // A side parting swept over the forehead.
    const fringe = mesh(new THREE.SphereGeometry(0.12, 16, 10), hair, -0.07, cy + 0.19, 0.12, head);
    fringe.scale.set(1.5, 0.45, 0.9);
    fringe.rotation.z = 0.25;
  }
  if (woman || has('pigtails')) {
    if (has('pigtails')) {
      for (const s of [-1, 1]) {
        const tail = mesh(new THREE.CapsuleGeometry(0.06, 0.28, 6, 12), hair, s * 0.26, cy - 0.15, -0.05, head);
        tail.rotation.z = s * 0.25;
        mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 14), std('#ec4899', 0.5), s * 0.25, cy - 0.01, -0.05, head).rotation.x = Math.PI / 2;
      }
    } else {
      const back = mesh(new THREE.CapsuleGeometry(0.2, 0.32, 8, 18), hair, 0, cy - 0.2, -0.1, head);
      back.scale.set(1.15, 1, 0.55);
      mesh(new THREE.SphereGeometry(0.1, 14, 10), hair, 0, cy + 0.05, -0.24, head);
    }
    mesh(new THREE.SphereGeometry(0.014, 8, 6), std('#dc2626', 0.4), 0, cy + 0.11, face + 0.005, head);
  }
  if (has('stubble') && !beard) {
    const stubble = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 1, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
    const st = mesh(new THREE.SphereGeometry(HEAD_R * 1.005, 32, 16, Math.PI / 2 - 1.3, 2.6, Math.PI * 0.58, Math.PI * 0.3), stubble, 0, cy, 0, head);
    st.castShadow = false;
  }
  if (beard) {
    // Full rugged sculpted beard with strong jawline, chin volume & sideburns connecting into the hair.
    const b = mesh(new THREE.SphereGeometry(HEAD_R * 1.055, 36, 18, Math.PI / 2 - 1.38, 2.76, Math.PI * 0.55, Math.PI * 0.39), new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.94, side: THREE.DoubleSide }), 0, cy, 0.008, head);
    b.scale.set(1.04, 1.16, 1.06);
    const chin = mesh(new THREE.SphereGeometry(0.105, 16, 12), hair, 0, cy - 0.205, 0.11, head);
    chin.scale.set(1.22, 0.88, 0.92);
    for (const s of [-1, 1]) {
      const side = mesh(new THREE.SphereGeometry(0.075, 12, 10), hair, s * 0.205, cy - 0.05, 0.085, head);
      side.scale.set(0.62, 1.38, 1.05);
    }
  }
  if (has('moustache') || beard) {
    for (const s of [-1, 1]) {
      const m = mesh(new THREE.CapsuleGeometry(0.025, 0.072, 4, 10), hair, s * 0.048, cy - 0.072, mz + 0.01, head);
      m.rotation.z = s * (has('moustache') ? 1.2 : 1.35);
      // Slight heroic curved tip on full beard / handlebar moustache.
      const tip = mesh(new THREE.CapsuleGeometry(0.014, 0.032, 4, 8), hair, s * 0.095, cy - 0.078, mz + 0.002, head);
      tip.rotation.z = s * 0.55;
    }
  }
  if (has('cap')) {
    if (police) {
      mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.13, 28), std('#a3a05a', 0.7), 0, cy + 0.22, -0.01, head);
      mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 28), std('#1f2937', 0.6), 0, cy + 0.16, -0.01, head);
      const brim = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20, 1, false, 0, Math.PI), std('#111', 0.3), 0, cy + 0.15, 0.17, head);
      brim.rotation.y = Math.PI / 2;
      mesh(new THREE.SphereGeometry(0.03, 10, 8), std('#d4a017', 0.3, 0.9), 0, cy + 0.2, 0.25, head);
    } else {
      mesh(new THREE.SphereGeometry(HEAD_R * 1.09, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), std('#dc2626', 0.6), 0, cy + 0.01, 0, head);
      const brim = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20, 1, false, 0, Math.PI), std('#b91c1c', 0.6), 0, cy + 0.14, 0.2, head);
      brim.rotation.y = Math.PI / 2;
    }
  }

  const massHero = has('longhair') && beard && (openShirt || has('chain') || lungi);
  if (massHero) {
    // Pushpa's iconic golden jhumka earring + signature red-painted nails on left hand!
    const gold = std('#facc15', 0.22, 0.95);
    mesh(new THREE.ConeGeometry(0.026, 0.05, 12), gold, -0.255, cy - 0.055, -0.005, head);
    mesh(new THREE.SphereGeometry(0.015, 10, 8), gold, -0.255, cy - 0.085, -0.005, head);
    for (let f = -1; f <= 1; f++) {
      mesh(new THREE.SphereGeometry(0.014, 8, 6), std('#dc2626', 0.25, 0.2), f * 0.022, -0.355, 0.03, armL.b);
    }
  }
  const scale = child ? 0.7 : woman ? 0.95 : elder ? 0.97 : role === 'tank' ? 1.08 : massHero ? 1.05 : role === 'king' ? 1.03 : 1;
  if (child) head.scale.setScalar(1.15);
  if (role === 'tank') torso.scale.set(1.25, 1, 1.2);
  else if (massHero) {
    torso.scale.set(1.09, 1.03, 1.05);
    // Pushpa's iconic asymmetric silhouette: one shoulder noticeably higher, one shoulder dropped!
    armR.a.position.y = 0.655;
    armL.a.position.y = 0.515;
  }
  // Apply Blender-style cartoon ink outlines to the character body & chair so 3D silhouettes pop!
  addToonOutline(body, 1.042);
  addToonOutline(chair, 1.035);
  root.scale.setScalar(scale);
  return {
    root, body, torso, head, armL, armR, legL, legR, eyes, pupils, browL, browR,
    mouthOpen: open, smile, frown, flat,
    height: HIP_Y + 0.765 + HEAD_R * 2, scale, seed: look.seed, massHero,
    pistol, cylinderCrane, cylinder, muzzleFlash, bulletTracer, gunSmoke, alwaysCarryPistol,
    chair, bottle, thrownBottle, bottleShards, bloodDrops, sweatDrops,
  };
}

/** What the actor is doing this frame. */
export interface ActorState {
  readonly speaking: boolean;
  /** 0 shut, 1 wide open. */
  readonly mouth: number;
  readonly emotion: string;
  readonly gesture: string;
  readonly progress: number;
  /** How far into the gesture, 0-1 (eases in and out over the line). */
  readonly amount: number;
  /** Which side the gesture goes to: -1 screen left, 1 screen right. */
  readonly side: number;
  readonly seated: boolean;
  /** True when sitting on a wooden camp chair (keeps legs seated & chair visible during any upper-body gesture). */
  readonly onChair?: boolean;
}

interface Pose {
  lsx: number; lsz: number; lbx: number; lbz: number;
  rsx: number; rsz: number; rbx: number; rbz: number;
  llx: number; llk: number; rlx: number; rlk: number;
  tx: number; tz: number; ty: number; hx: number; hy: number; hz: number; lift: number; shake: number;
  /** Torso yaw: positive swings the right shoulder back (wind-ups), negative brings it through. */
  twist: number;
}

function rest(): Pose {
  return { lsx: 0.05, lsz: -0.12, lbx: -0.18, lbz: 0, rsx: 0.05, rsz: 0.12, rbx: -0.18, rbz: 0, llx: 0, llk: 0, rlx: 0, rlk: 0, tx: 0, tz: 0, ty: 0, hx: 0, hy: 0, hz: 0, lift: 0, shake: 0, twist: 0 };
}

/** 0 before `a`, 1 after `b`, a smooth S between: the local progress of one phase of a gesture. */
function phase(k: number, a: number, b: number): number {
  const u = clamp((k - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

/** Fast start, soft landing: used for snaps and clicks that should land on a beat. */
function easeOut(u: number): number {
  const v = 1 - clamp(u, 0, 1);
  return 1 - v * v * v;
}

/** A cheap deterministic hash of an integer and a seed to 0..1, so idle life repeats exactly per take. */
function hash01(n: number, seed: number): number {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * The gun's recoil kick for the stage's shot rhythm: the muzzle flash shows for the first 45% of
 * every 1/3.5 s cycle on the scene clock, so the kick peaks right at the start of the cycle and
 * decays before the next shot, keeping the arm jolt locked to the flash and the gunshot sound.
 */
export const SHOTS_PER_SECOND = 3.5;
function recoilAt(t: number): number {
  const c = (t * SHOTS_PER_SECOND) % 1;
  return c < 0.05 ? c / 0.05 : Math.exp(-(c - 0.05) * 7);
}

/**
 * Where the revolver's drum is during a 'check-gun' beat: crane swing-out angle (radians, 0 shut)
 * and spin angle. The spin runs in six clicks across 0.2-0.75 of the line, each click one sixth of
 * that window; every click lands exactly on a chamber detent, the first carrying the drum a full
 * turn and each later one fewer chambers, so the spin reads as fast-then-slowing with six ticks.
 */
export function cylinderState(k: number): { swing: number; spin: number; click: number } {
  const out = phase(k, 0.04, 0.18) * (1 - phase(k, 0.8, 0.86));
  const swing = out * 1.35;
  const u = clamp((k - 0.2) / 0.55, 0, 1);
  const j = Math.min(5, Math.floor(u * 6));
  const v = u * 6 - j;
  let chambers = 0;
  for (let i = 0; i < j; i++) chambers += 6 - i;
  chambers += (6 - j) * easeOut(clamp(v / 0.55, 0, 1));
  if (u >= 1) chambers = 21;
  return { swing, spin: chambers * (Math.PI / 3), click: u > 0 && u < 1 ? j : -1 };
}

function blend(a: Pose, b: Pose, k: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof Pose)[]) out[key] = lerp(a[key], b[key], k);
  return out;
}

/** Hands on hips, chest out. */
function hips(p: Pose): void {
  p.lsz = -0.8; p.lsx = 0.25; p.lbz = 1.9; p.lbx = 0;
  p.rsz = 0.8; p.rsx = 0.25; p.rbz = -1.9; p.rbx = 0;
  p.tx = -0.05; p.hx = -0.08;
}

function emotionPose(emotion: string, t: number, seed: number): Pose {
  const p = rest();
  const w = seed % 7;
  switch (emotion) {
    case 'sad': p.hx = 0.3; p.tx = 0.1; p.lsz = -0.04; p.rsz = 0.04; break;
    case 'scared':
      p.lsx = -1.65; p.lsz = 0.35; p.lbx = -1.85; p.rsx = -1.65; p.rsz = -0.35; p.rbx = -1.85;
      p.tx = -0.14; p.hx = -0.06; p.shake = 0.024; break;
    case 'angry': case 'shouting':
      p.lsx = -0.55; p.lbx = -1.5; p.rsx = -0.55; p.rbx = -1.5; p.tx = 0.12; p.hx = 0.05; break;
    case 'proud': hips(p); break;
    case 'laughing':
      p.lsx = -0.45; p.lbx = -1.55; p.lsz = 0.05; p.rsx = -0.45; p.rbx = -1.55; p.rsz = -0.05; p.hx = -0.28; p.tx = -0.06; p.lift = Math.abs(Math.sin(t * 9)) * 0.025; break;
    case 'happy': p.lift = Math.abs(Math.sin(t * 5 + w)) * 0.02; p.hz = 0.06 * Math.sin(t * 2.5); break;
    case 'excited': p.lsz = -2.3; p.rsz = 2.3; p.lbz = -0.3; p.rbz = 0.3; p.lift = Math.abs(Math.sin(t * 7)) * 0.07; break;
    case 'surprised': p.lsz = -0.9; p.rsz = 0.9; p.lbx = -0.5; p.rbx = -0.5; p.hx = -0.12; break;
    case 'confused': p.hz = 0.2; p.rsx = -0.6; p.rsz = 1.9; p.rbz = 1.9; p.rbx = -0.5; break;
    case 'worried': p.lsx = -0.55; p.lsz = 0.25; p.lbx = -1.3; p.rsx = -0.55; p.rsz = -0.25; p.rbx = -1.3; p.hx = 0.12; break;
    case 'calm': default: break;
  }
  return p;
}

function gesturePose(base: Pose, gesture: string, state: ActorState, t: number): Pose | null {
  const p = { ...base };
  const s = state.side >= 0 ? 1 : -1;
  // The gesturing arm is the one on the side of whoever they turn to.
  const arm = (sx: number, sz: number, bx: number, bz = 0) => {
    if (s > 0) { p.rsx = sx; p.rsz = sz; p.rbx = bx; p.rbz = bz; } else { p.lsx = sx; p.lsz = -sz; p.lbx = bx; p.lbz = -bz; }
  };
  const k = state.progress;
  switch (gesture) {
    case 'point': arm(-1.45, 0.25, -0.08); p.tx = 0.05; break;
    case 'wave': arm(-0.25, 2.55, 0, -0.5 + 0.45 * Math.sin(t * 11)); break;
    case 'hands-on-hips': hips(p); break;
    case 'shrug': p.lsz = -0.35; p.rsz = 0.35; p.lbx = -1.35; p.rbx = -1.35; p.lbz = -0.6; p.rbz = 0.6; p.hz = 0.15; p.ty = 0.02; break;
    case 'facepalm': arm(-2.05, -0.35, -1.95); p.hx = 0.25; break;
    case 'clap': {
      const c = Math.abs(Math.sin(t * 12));
      p.lsx = -1.2; p.rsx = -1.2; p.lsz = 0.15 + 0.2 * c; p.rsz = -0.15 - 0.2 * c; p.lbx = -0.6; p.rbx = -0.6; break;
    }
    case 'think': arm(-0.75, -0.3, -2.3); p.hz = 0.14; p.hy = 0.2; break;
    case 'nod': p.hx = 0.22 * Math.sin(t * 9); break;
    case 'shake-head': p.hy = 0.42 * Math.sin(t * 8); break;
    case 'explain': {
      p.rsx = -0.45 - 0.25 * Math.sin(t * 3); p.rbx = -1.05 + 0.3 * Math.sin(t * 5); p.rsz = 0.2;
      p.lsx = -0.35 - 0.25 * Math.sin(t * 3 + 1.7); p.lbx = -0.95 + 0.3 * Math.sin(t * 4 + 1); p.lsz = -0.2; break;
    }
    case 'laugh': return emotionPose('laughing', t, 0);
    case 'angry': p.lsx = -1.0; p.lbx = -1.6; p.rsx = -1.0; p.rbx = -1.6; p.shake = 0.01; p.tx = 0.12; break;
    case 'sit':
      // Seated comfortably on a wooden/camp chair facing the scene/conversation partner.
      p.llx = -1.48; p.llk = 1.48; p.rlx = -1.48; p.rlk = 1.48;
      p.lift = -0.3;
      p.lsx = -0.35; p.lbx = -0.55;
      p.rsx = -0.35; p.rbx = -0.55;
      p.tx = -0.04;
      break;
    case 'drink': {
      // A clear chug: bottle up to the lips, head and torso tip back, the head bobs with each gulp
      // while the bottle is up, then the bottle comes down to the knee and the other hand wipes the
      // mouth with the back of the wrist. Legs stay seated; poseActor keeps the chair in place.
      p.llx = -1.48; p.llk = 1.48; p.rlx = -1.48; p.rlk = 1.48;
      p.lift = -0.3;
      const up = phase(k, 0, 0.16) * (1 - phase(k, 0.76, 0.86));
      // Four gulps across the hold, each a quick head dip and a small chest swell (the throat).
      const hold = clamp((k - 0.18) / 0.56, 0, 1);
      const gulp = hold > 0 && hold < 1 ? Math.pow(Math.max(0, Math.sin(hold * Math.PI * 4)), 3) : 0;
      p.rsx = lerp(-0.4, -2.05, up); p.rsz = lerp(0.1, -0.32, up); p.rbx = lerp(-0.6, -1.95, up) + gulp * 0.08;
      p.hx = -0.55 * up + gulp * 0.12 * up; p.tx = -0.16 * up; p.ty = gulp * 0.025 * up;
      p.hy = -0.06 * up;
      // Back-of-hand mouth wipe with the left arm, swiping across the lips near the end.
      const wipe = phase(k, 0.8, 0.88) * (1 - phase(k, 0.95, 1));
      const swipe = Math.sin(clamp((k - 0.84) / 0.1, 0, 1) * Math.PI);
      p.lsx = lerp(-0.35, -1.75, wipe); p.lsz = lerp(-0.12, 0.35 + swipe * 0.35, wipe); p.lbx = lerp(-0.55, -2.1, wipe); p.lbz = -0.25 * wipe;
      p.hy += 0.18 * swipe * wipe; p.hx += 0.05 * wipe;
      break;
    }
    case 'take-bottle': {
      // Lean out over the arm of the chair, reach down beside it to the crate, close on a fresh
      // bottle, lift it to the chest and give it a look. The bottle shows from the grab (0.38) on.
      p.llx = -1.48; p.llk = 1.48; p.rlx = -1.48; p.rlk = 1.48;
      p.lift = -0.3;
      const reach = phase(k, 0, 0.32) * (1 - phase(k, 0.42, 0.72));
      const lift = phase(k, 0.42, 0.72);
      p.tz = -0.32 * reach; p.tx = 0.3 * reach + 0.04 * lift;
      p.rsx = lerp(-0.35, -0.15, reach); p.rsz = lerp(0.12, 0.62, reach); p.rbx = lerp(-0.55, -0.1, reach);
      // The grab: a little dip and squeeze as the hand closes on the neck.
      const grab = Math.sin(clamp((k - 0.32) / 0.1, 0, 1) * Math.PI);
      p.rsz += grab * 0.06; p.tx += grab * 0.04;
      if (lift > 0) { p.rsx = lerp(p.rsx, -0.75, lift); p.rsz = lerp(p.rsz, -0.2, lift); p.rbx = lerp(p.rbx, -1.65, lift); }
      p.hy = 0.42 * reach - 0.16 * lift; p.hx = 0.32 * reach + 0.22 * lift;
      // The free hand braces on the knee while leaning out.
      p.lsx = -0.45; p.lsz = -0.05; p.lbx = -0.7;
      // A slow appraising swirl of the bottle once it is up.
      const look = phase(k, 0.74, 0.82);
      p.rbz = 0.12 * Math.sin(t * 5) * look; p.hz = 0.08 * look;
      break;
    }
    case 'throw-bottle': {
      // Seated: a big wind-up over the shoulder with the torso twisting back, a whip through that
      // releases at 0.42 (when the flying bottle appears), a follow-through across the body, then
      // leaning in to watch it smash at 0.8. Release and smash timing must not move: the sounds sit on them.
      p.llx = -1.48; p.llk = 1.48; p.rlx = -1.48; p.rlk = 1.48;
      p.lift = -0.3;
      const wind = phase(k, 0, 0.3);
      const whip = phase(k, 0.3, 0.42);
      const follow = phase(k, 0.42, 0.56);
      const recover = phase(k, 0.6, 0.78);
      // Over the shoulder: upper arm up and back past vertical, forearm dropped behind the head.
      let rsx = lerp(-0.4, -2.95, wind); let rbx = lerp(-0.6, -1.7, wind); let rsz = lerp(0.1, 0.3, wind);
      let twist = 0.5 * wind; let tx = -0.16 * wind;
      rsx = lerp(rsx, -1.35, whip); rbx = lerp(rbx, -0.12, whip); rsz = lerp(rsz, -0.05, whip);
      twist = lerp(twist, -0.3, whip); tx = lerp(tx, 0.22, whip);
      rsx = lerp(rsx, -0.55, follow); rsz = lerp(rsz, -0.55, follow); rbx = lerp(rbx, -0.35, follow);
      twist = lerp(twist, -0.42, follow); tx = lerp(tx, 0.3, follow);
      rsx = lerp(rsx, -0.4, recover); rsz = lerp(rsz, 0.05, recover); rbx = lerp(rbx, -0.6, recover);
      twist = lerp(twist, -0.1, recover); tx = lerp(tx, 0.12, recover);
      p.rsx = rsx; p.rbx = rbx; p.rsz = rsz; p.twist = twist; p.tx = tx;
      // The free arm counter-swings for balance, and the head follows the bottle out.
      p.lsx = lerp(-0.35, -0.95, wind) * (1 - follow) + -0.3 * follow; p.lsz = -0.12 - 0.35 * wind * (1 - follow); p.lbx = -0.7;
      p.hy = (-0.2 * wind + 0.3 * follow) * (s > 0 ? 1 : -1); p.hx = -0.1 * wind + 0.12 * follow;
      // A satisfied flinch when it shatters.
      const smash = Math.sin(clamp((k - 0.8) / 0.08, 0, 1) * Math.PI);
      p.hx -= 0.1 * smash; p.shake = 0.012 * smash;
      break;
    }
    case 'check-gun': {
      // Checking the revolver: bring it up across the chest near the face, swing the cylinder out
      // (crane animation in poseActor), spin it with the left hand in six clicks while looking
      // down at it, flick the wrist to snap it shut at ~0.83, then settle with it ready.
      const up = phase(k, 0, 0.14) * (1 - 0.35 * phase(k, 0.9, 1));
      p.rsx = lerp(-0.2, -1.05, up); p.rsz = lerp(0.12, -0.5, up); p.rbx = lerp(-0.4, -1.55, up);
      // The left hand comes to the drum and gives it a thumb-flick on each of the six clicks.
      const spinWin = clamp((k - 0.2) / 0.55, 0, 1);
      const atDrum = phase(k, 0.08, 0.2) * (1 - phase(k, 0.76, 0.84));
      const flick = spinWin > 0 && spinWin < 1 ? Math.pow(Math.max(0, Math.sin(spinWin * 6 * Math.PI * 2)), 4) : 0;
      p.lsx = lerp(-0.35, -1.15, atDrum); p.lsz = lerp(-0.12, 0.6, atDrum); p.lbx = lerp(-0.55, -1.55, atDrum); p.lbz = -0.25 * flick * atDrum;
      // Eyes on the chambers: head tilts down and toward the gun.
      const look = phase(k, 0.1, 0.22) * (1 - phase(k, 0.84, 0.95));
      p.hx = 0.32 * look; p.hy = 0.1 * look; p.hz = -0.06 * look; p.tx = 0.08 * look;
      // The snap-shut wrist flick: a sharp sideways jerk of the forearm, then a small bounce.
      const snap = Math.sin(clamp((k - 0.8) / 0.07, 0, 1) * Math.PI);
      p.rbz = 0.45 * snap; p.rbx -= 0.15 * snap; p.shake = 0.008 * snap;
      // Settle: a confident head lift and slight lean back once it is shut.
      const settle = phase(k, 0.88, 1);
      p.hx -= 0.1 * settle; p.tx -= 0.05 * settle;
      break;
    }
    case 'aim-gun': {
      // Aims the revolver straight ahead, left hand cupping under the grip, with a faint live sway.
      p.rsx = -1.52 + 0.025 * Math.sin(t * 1.7); p.rsz = -0.14 + 0.02 * Math.sin(t * 1.3 + 1); p.rbx = -0.06;
      p.lsx = -1.25; p.lsz = 0.42; p.lbx = -0.55;
      p.tx = 0.06; p.hy = 0.12 * s; p.hx = 0.04;
      break;
    }
    case 'shoot-gun': {
      // Fires on the stage's shot rhythm: each shot the arm kicks up and back, the elbow buckles,
      // the head snaps and the body jolts, decaying before the next flash.
      const recoil = recoilAt(t);
      p.rsx = -1.52 - recoil * 0.62; p.rsz = -0.14 + recoil * 0.05; p.rbx = -0.06 - recoil * 0.45;
      p.lsx = -1.2 - recoil * 0.3; p.lsz = 0.4; p.lbx = -0.6;
      p.tx = 0.08 - recoil * 0.16; p.hx = -0.1 * recoil; p.twist = 0.08 * recoil;
      p.shake = recoil * 0.03;
      break;
    }
    case 'beard-swipe': {
      // Pushpa's iconic chin-to-jaw beard swipe with tilted swagger!
      const sweep = Math.sin(Math.PI * clamp(k * 1.25, 0, 1));
      p.rsx = -1.65; p.rsz = 0.42 - sweep * 0.75; p.rbx = -1.75 + sweep * 0.55;
      p.tz = 0.12; p.hy = -0.18 + sweep * 0.35; p.hx = -0.08;
      break;
    }
    case 'blood-hand': {
      // Two-handed iconic Pushpa reveal: raises crimson-splashed LEFT hand dramatically while RIGHT hand holds the smoking bandook!
      const raise = Math.sin(Math.PI * clamp(k * 1.15, 0, 1));
      p.lsx = -1.62 - raise * 0.35; p.lsz = 0.25 - raise * 0.18; p.lbx = -1.08 + raise * 0.32;
      p.rsx = -0.85; p.rsz = -0.15; p.rbx = -0.35;
      p.tz = 0.14; p.hx = -0.1; p.hy = 0.14 * s;
      break;
    }
    case 'cower': {
      // Visibly trembling & cowering back in fear with hands up!
      p.lsx = -1.7; p.lsz = 0.38; p.lbx = -1.9;
      p.rsx = -1.7; p.rsz = -0.38; p.rbx = -1.9;
      p.tx = -0.18; p.hx = -0.08; p.shake = 0.028;
      break;
    }
    case 'pretend-punch': {
      const hit = Math.sin(Math.PI * clamp(k * 1.4 - 0.2, 0, 1));
      arm(-1.55 * (0.4 + 0.6 * hit), 0.1, -1.7 * (1 - hit)); p.hy = s * 0.3; p.tx = 0.15 * hit; break;
    }
    case 'pretend-kick': {
      const kick = Math.sin(Math.PI * k);
      if (s > 0) { p.rlx = -1.4 * kick; p.rlk = 0.3 * (1 - kick); } else { p.llx = -1.4 * kick; p.llk = 0.3 * (1 - kick); }
      p.tx = -0.25 * kick; p.lsz = -0.7; p.rsz = 0.7; break;
    }
    case 'dodge': p.tz = -s * 0.45; p.tx = -0.2; p.lsz = -0.6; p.rsz = 0.6; break;
    case 'tumble': p.lsz = -1.4; p.rsz = 1.4; p.llx = -0.8; p.rlx = 0.6; break;
    case 'run': {
      const step = Math.sin(t * 13);
      p.llx = 0.9 * step; p.rlx = -0.9 * step; p.llk = 0.7 + 0.6 * Math.max(0, -step); p.rlk = 0.7 + 0.6 * Math.max(0, step);
      p.lsx = -0.9 * step; p.rsx = 0.9 * step; p.lbx = -1.4; p.rbx = -1.4; p.tx = 0.22; p.lift = Math.abs(Math.cos(t * 13)) * 0.06; break;
    }
    case 'jump': {
      const top = Math.sin(Math.PI * k);
      p.llx = -0.9 * top; p.rlx = -0.9 * top; p.llk = 1.4 * top; p.rlk = 1.4 * top; p.lsz = -2.4 * top; p.rsz = 2.4 * top; break;
    }
    default: return null;
  }
  return p;
}

function seatedPose(p: Pose, t: number, helicopter: boolean): Pose {
  return {
    ...p, llx: -1.5, rlx: -1.5, llk: 1.5, rlk: 1.5,
    lsx: -1.05, rsx: -1.05, lsz: 0.12, rsz: -0.12, lbx: -0.55, rbx: -0.55, lbz: 0, rbz: 0,
    tx: -0.05, hz: helicopter ? 0 : 0.03 * Math.sin(t * 4), lift: 0, shake: 0,
  };
}

/** Eye openness for the blink: one blink somewhere in every 3.6 s slot, a quarter of them doubled. */
function blinkAt(t: number, seed: number): number {
  const tt = t + (seed % 13) * 0.37;
  const slot = Math.floor(tt / 3.6);
  const lt = tt - (slot * 3.6 + hash01(slot, seed) * 2.2);
  if (lt >= 0 && lt < 0.12) return 0.12;
  if (hash01(slot + 31, seed) < 0.25 && lt >= 0.22 && lt < 0.32) return 0.12;
  return 1;
}

/**
 * Keeps people alive between and under their lines, so nobody stands frozen while someone else
 * talks: breathing in the shoulders, a slow weight shift from foot to foot (or shuffling on the
 * chair), occasional glances and listening nods, and, while speaking, chopping hand beats and a
 * forward push on the louder syllables. It fades out as a real gesture takes over (`amount`), and
 * every wobble comes from t and the seed only, so a re-recorded take moves exactly the same.
 * Returns the sideways body offset of the weight shift, which poseActor adds to the body position.
 */
function aliveLayer(p: Pose, s: ActorState, t: number, seed: number, gesturing: boolean, onChair: boolean): number {
  const busy = gesturing && s.gesture !== 'sit' ? clamp(s.amount, 0, 1) : 0;
  const free = 1 - busy;
  const ph = (seed % 97) * 0.731;
  const br = Math.sin(t * 2.1 + seed);
  p.lsz -= 0.025 * br * (0.4 + 0.6 * free); p.rsz += 0.025 * br * (0.4 + 0.6 * free); p.hx -= 0.012 * br;
  // Whole-body moves own the legs, but only while they are actually playing: the stage can keep the
  // gesture name with amount 0 between beats, and that person should stay alive, not freeze.
  const bodyMove = (s.gesture === 'run' || s.gesture === 'tumble' || s.gesture === 'jump') && s.amount > 0.05;
  if (s.seated || free < 0.02 || bodyMove) return 0;
  let shift = 0;
  if (onChair) {
    // Shuffling on the chair: a slow side-to-side settle, now and then leaning in, one knee drifting out.
    p.tz += 0.05 * Math.sin(t * 0.42 + ph) * free;
    p.tx += 0.05 * Math.max(0, Math.sin(t * 0.27 + ph * 1.3)) * free;
    p.rlx += 0.1 * Math.sin(t * 0.31 + ph) * free;
  } else {
    // Weight from one foot to the other every few seconds, with the unweighted knee relaxing.
    const w = clamp(Math.sin(t * 0.55 + ph) * 1.8, -1, 1);
    shift = 0.025 * w * free;
    p.tz += 0.04 * w * free;
    p.llk += 0.12 * Math.max(0, w) * free; p.llx -= 0.05 * Math.max(0, w) * free;
    p.rlk += 0.12 * Math.max(0, -w) * free; p.rlx -= 0.05 * Math.max(0, -w) * free;
  }
  // Glances and nods: each 3.3 s slot is either a look-around, a listening nod, or nothing.
  const tt = t + ph;
  const slot = Math.floor(tt / 3.3);
  const lt = tt - slot * 3.3;
  const pick = hash01(slot, seed);
  if (pick < 0.4) {
    p.hy += (hash01(slot + 7, seed) - 0.5) * 0.7 * Math.sin(Math.PI * clamp(lt / 1.5, 0, 1)) * free;
  } else if (pick < 0.75 && !s.speaking && lt < 0.9) {
    p.hx += 0.09 * Math.sin((lt / 0.45) * Math.PI * 2) * Math.sin(Math.PI * lt / 0.9) * free;
  }
  if (s.speaking) {
    // Talking with the body: chopping hand beats with the right hand, a forward push on loud
    // syllables, and a little torso turn into the words.
    const chop = Math.pow(Math.max(0, Math.sin(t * Math.PI / 0.8 + ph)), 6);
    p.rsx -= 0.18 * chop * free; p.rbx -= 0.3 * chop * free;
    p.tx += 0.06 * clamp(s.mouth, 0, 1) * free + 0.03 * chop * free;
    p.twist += 0.07 * Math.sin(t * 1.3 + ph) * free;
    p.hx += 0.05 * chop * free;
  }
  return shift;
}

/** Poses the actor for this frame. `look` is where they look: -1 to 1 turn, already chosen. */
export function poseActor(rig: ActorRig, s: ActorState, t: number, headTurn: number, helicopter = false): void {
  let p = emotionPose(s.emotion, t, rig.seed);
  if (s.speaking && (s.gesture === 'none' || !s.gesture) && !s.seated) {
    const talk = gesturePose(p, 'explain', s, t);
    if (talk) p = blend(p, talk, 0.75);
  }
  const g = gesturePose(p, s.gesture, s, t);
  if (g) p = blend(p, g, clamp(s.amount, 0, 1));
  if (s.speaking && !s.seated && s.gesture === 'sit') {
    // Talking from the chair still uses the hands; the legs are put back on the chair just below.
    const talk = gesturePose(p, 'explain', s, t);
    if (talk) p = blend(p, talk, 0.6);
  }
  const chairGesture = s.gesture === 'sit' || s.gesture === 'drink' || s.gesture === 'throw-bottle' || s.gesture === 'take-bottle';
  const onChair = !s.seated && (!!s.onChair || (chairGesture && s.amount > 0.05));
  if (onChair) {
    // Keep hips & knees firmly seated on the chair even while talking, drinking, beard-swiping, or aiming a gun!
    p.llx = -1.48; p.llk = 1.48; p.rlx = -1.48; p.rlk = 1.48;
    p.lift = -0.32;
  }
  if (s.seated) p = seatedPose(p, t, helicopter);
  const shift = aliveLayer(p, s, t, rig.seed, !!g, onChair);
  const breath = Math.sin(t * 2.1 + rig.seed) * 0.012;
  const shoulderW = rig.massHero ? 1.09 : 1;
  const swagger = rig.massHero && !s.seated && s.gesture !== 'run' && s.gesture !== 'tumble' ? 0.145 : 0;
  rig.torso.scale.set(shoulderW, 1 + breath + p.ty, rig.massHero ? 1.05 : 1);
  rig.body.position.set((p.shake ? Math.sin(t * 47) * p.shake : 0) + shift, p.lift, 0);
  rig.body.rotation.set(0, 0, Math.sin(t * 0.9 + rig.seed) * 0.012);
  rig.torso.rotation.set(p.tx, p.twist, p.tz + swagger);
  rig.armL.a.rotation.set(p.lsx, 0, p.lsz);
  rig.armL.b.rotation.set(p.lbx, 0, p.lbz);
  rig.armR.a.rotation.set(p.rsx, 0, p.rsz);
  rig.armR.b.rotation.set(p.rbx, 0, p.rbz);
  rig.legL.a.rotation.set(p.llx, 0, 0);
  rig.legL.b.rotation.set(p.llk, 0, 0);
  rig.legR.a.rotation.set(p.rlx, 0, 0);
  rig.legR.b.rotation.set(p.rlk, 0, 0);
  const nod = s.speaking ? Math.sin(t * 6.5) * 0.04 : 0;
  rig.head.rotation.set(p.hx + nod, p.hy + headTurn, p.hz);
  // Blinks at irregular (but per-seed repeatable) 2.5-5 s gaps, sometimes a quick double blink;
  // wide eyes when surprised or scared.
  const blink = blinkAt(t, rig.seed);
  const wide = s.emotion === 'surprised' || s.emotion === 'scared' ? 1.2 : s.emotion === 'angry' ? 0.8 : 1;
  rig.eyes.scale.set(1, blink * wide, 1);
  for (const pupil of rig.pupils) pupil.position.x = Math.sign(pupil.position.x) * 0.088 + clamp(headTurn, -0.5, 0.5) * 0.02;
  // Brows: down and in when angry, up in the middle when sad or worried, raised when surprised.
  const browTilt = s.emotion === 'angry' || s.emotion === 'shouting' ? 0.38 : s.emotion === 'sad' || s.emotion === 'worried' || s.emotion === 'scared' ? -0.3 : s.emotion === 'confused' ? 0.2 : 0;
  const browUp = s.emotion === 'surprised' || s.emotion === 'scared' ? 0.035 : s.emotion === 'angry' ? -0.015 : 0;
  rig.browL.rotation.z = -browTilt;
  rig.browR.rotation.z = s.emotion === 'confused' ? -0.15 : browTilt;
  rig.browL.position.y = HEAD_R * 0.95 + 0.125 + browUp;
  rig.browR.position.y = HEAD_R * 0.95 + 0.125 + browUp + (s.emotion === 'confused' ? 0.02 : 0);
  // The mouth.
  const talking = s.speaking && s.mouth > 0.05;
  const shout = s.emotion === 'shouting' || s.emotion === 'laughing' || s.emotion === 'surprised' || s.emotion === 'scared';
  rig.mouthOpen.visible = talking || shout;
  rig.mouthOpen.scale.set(1, talking ? 0.35 + s.mouth * 0.9 : shout ? 0.8 : 0.3, 1);
  const smiling = s.emotion === 'happy' || s.emotion === 'proud' || s.emotion === 'excited' || s.emotion === 'laughing';
  const frowning = s.emotion === 'sad' || s.emotion === 'angry' || s.emotion === 'worried';
  rig.smile.visible = !rig.mouthOpen.visible && smiling;
  rig.frown.visible = !rig.mouthOpen.visible && frowning;
  rig.flat.visible = !rig.mouthOpen.visible && !smiling && !frowning;
  if (rig.pistol) {
    const aiming = s.gesture === 'aim-gun' || s.gesture === 'shoot-gun' || s.gesture === 'blood-hand' || s.gesture === 'check-gun';
    rig.pistol.visible = !!rig.alwaysCarryPistol || (aiming && s.amount > 0.05);
    // The cylinder check: crane swings the drum out, the drum clicks round six times, then the wrist
    // flick snaps it shut. The whole gun also rolls a little toward the camera while it is open so
    // the brass in the chambers reads, and outside the beat everything sits shut and square.
    const checking = s.gesture === 'check-gun' && s.amount > 0.05;
    const cyl = checking ? cylinderState(s.progress) : { swing: 0, spin: 0, click: -1 };
    if (rig.cylinderCrane) rig.cylinderCrane.rotation.z = cyl.swing;
    if (rig.cylinder) rig.cylinder.rotation.z = cyl.spin;
    rig.pistol.rotation.set(Math.PI / 2, 0, checking ? -0.5 * (cyl.swing / 1.35) : 0);
    const shotCycle = (t * SHOTS_PER_SECOND) % 1;
    const firing = s.gesture === 'shoot-gun' && s.amount > 0.05;
    if (rig.muzzleFlash) {
      const flashOn = firing && shotCycle < 0.45;
      rig.muzzleFlash.visible = flashOn;
      if (flashOn) {
        rig.muzzleFlash.rotation.z = t * 53;
        rig.muzzleFlash.scale.setScalar(0.95 + Math.sin(shotCycle * 22) * 0.35);
      }
    }
    if (rig.bulletTracer) {
      const traceOn = firing && shotCycle < 0.68;
      rig.bulletTracer.visible = traceOn;
      if (traceOn) {
        const u = shotCycle / 0.68;
        rig.bulletTracer.position.z = 0.55 + u * 5.2;
      }
    }
    if (rig.gunSmoke) {
      const smokeOn = firing && shotCycle > 0.15 && shotCycle < 0.98;
      rig.gunSmoke.visible = smokeOn;
      if (smokeOn) {
        const u = (shotCycle - 0.15) / 0.83;
        rig.gunSmoke.position.set(0, 0.06 + u * 0.45, 0.45 + u * 0.35);
        rig.gunSmoke.scale.setScalar(0.65 + u * 2.0);
      }
    }
  }
  if (rig.chair) rig.chair.visible = onChair;
  if (rig.bottle) {
    const holdingBottle = (s.gesture === 'drink' && s.amount > 0.05) || (s.gesture === 'throw-bottle' && s.progress < 0.42 && s.amount > 0.05)
      || (s.gesture === 'take-bottle' && s.progress >= 0.38 && s.amount > 0.05);
    rig.bottle.visible = holdingBottle;
  }
  if (rig.thrownBottle) {
    const flying = s.gesture === 'throw-bottle' && s.progress >= 0.42 && s.progress < 0.82 && s.amount > 0.05;
    rig.thrownBottle.visible = flying;
    if (flying) {
      const u = clamp((s.progress - 0.42) / 0.4, 0, 1);
      // High soaring spinning toss UP into the night air before crashing down!
      rig.thrownBottle.position.set(0.32 + u * 0.65, 1.45 + Math.sin(u * Math.PI) * 2.25 - u * 1.2, 0.3 + u * 2.8);
      rig.thrownBottle.rotation.set(u * Math.PI * 8, 0, u * Math.PI * 5);
    }
  }
  if (rig.bottleShards) {
    const smashing = s.gesture === 'throw-bottle' && s.progress >= 0.8 && s.progress <= 0.99 && s.amount > 0.05;
    rig.bottleShards.visible = smashing;
    if (smashing) {
      const u = clamp((s.progress - 0.8) / 0.19, 0, 1);
      rig.bottleShards.position.set(0.95, 0.28, 3.05);
      rig.bottleShards.children.forEach((ch, idx) => {
        const a = (idx / 12) * Math.PI * 2;
        const speed = 0.85 + (idx % 3) * 0.42;
        ch.position.set(Math.cos(a) * u * speed, Math.sin(u * Math.PI) * (0.7 + (idx % 2) * 0.45), Math.sin(a) * u * speed);
        ch.rotation.set(u * 10 + idx, u * 8, u * 6);
        ch.scale.setScalar(Math.max(0.01, 1 - u * 0.72));
      });
    }
  }
  if (rig.bloodDrops) {
    const showBlood = (s.gesture === 'blood-hand' && s.amount > 0.05) || (s.gesture === 'beard-swipe' && s.emotion === 'angry' && s.amount > 0.1);
    rig.bloodDrops.visible = showBlood;
    if (showBlood) {
      rig.bloodDrops.children.forEach((ch, idx) => {
        if (idx === 0) return; // palm crimson sheen stays on hand
        const fall = (t * 2.2 + idx * 0.23) % 1;
        ch.position.y = -0.06 - fall * 0.55;
        ch.scale.set(0.85, 1.4 + fall * 0.6, 0.85);
      });
    }
  }
  if (rig.sweatDrops) {
    const panicking = s.emotion === 'scared' || s.gesture === 'cower';
    rig.sweatDrops.visible = panicking;
    if (panicking) {
      rig.sweatDrops.children.forEach((ch, idx) => {
        const sgn = idx % 2 === 0 ? 1 : -1;
        const pop = (t * 3.8 + idx * 0.25) % 1;
        ch.position.set(sgn * (0.26 + pop * 0.22), 0.05 + Math.sin(pop * Math.PI) * 0.16 - pop * 0.12, 0.05);
      });
    }
  }
}
