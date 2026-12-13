/**
 * The 3D movie's vehicles, modelled facing +X with the ground at y = 0: a convertible sports car,
 * an open-top jeep, an Indian lorry loaded with red sandalwood, a helicopter, a motorcycle and a
 * bicycle. Each has a seat (where the driver sits) and spins its wheels or rotors from the clock.
 */
import * as THREE from 'three';
import { canvasTexture, glass, glow, mesh, rbox, std } from './movie-kit';

export type VehicleKind = 'bicycle' | 'motorcycle' | 'car' | 'jeep' | 'truck' | 'helicopter';

export interface VehicleRig {
  readonly kind: VehicleKind;
  readonly group: THREE.Group;
  /** Where the driver's hips go, in the vehicle's own space. */
  readonly seat: THREE.Vector3;
  /** Spins wheels and rotors. */
  update(t: number, speed: number): void;
}

function wheel(parent: THREE.Object3D, x: number, z: number, r: number, width: number, rim = '#d1d5db', knobby = false): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, r, z);
  parent.add(g);
  const spin = new THREE.Group();
  g.add(spin);
  const tyre = mesh(new THREE.TorusGeometry(r * 0.78, r * 0.24, 14, 32), std('#151515', 0.92), 0, 0, 0, spin);
  tyre.scale.z = width / (r * 0.5);
  mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, width * 0.9, 28), std('#1f1f1f', 0.9), 0, 0, 0, spin).rotation.x = Math.PI / 2;
  const hub = mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, width * 0.95, 24), std(rim, 0.25, 0.85), 0, 0, 0, spin);
  hub.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const spoke = mesh(new THREE.BoxGeometry(r * 0.95, r * 0.12, width * 0.99), std('#9ca3af', 0.3, 0.9), 0, 0, 0, spin);
    spoke.rotation.z = (i / 5) * Math.PI;
  }
  mesh(new THREE.CylinderGeometry(r * 0.14, r * 0.14, width * 1.02, 12), std('#374151', 0.3, 0.8), 0, 0, 0, spin).rotation.x = Math.PI / 2;
  if (knobby) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      mesh(new THREE.BoxGeometry(r * 0.16, r * 0.1, width * 0.95), std('#111', 0.95), Math.cos(a) * r, Math.sin(a) * r, 0, spin).rotation.z = a;
    }
  }
  g.userData['spin'] = spin;
  return g;
}

function spinWheels(wheels: readonly THREE.Group[], t: number, speed: number, r: number): void {
  for (const w of wheels) (w.userData['spin'] as THREE.Group).rotation.z = -(t * speed) / r;
}

function sportsCar(color: string): VehicleRig {
  const group = new THREE.Group();
  const paint = std(color, 0.22, 0.55);
  // The body: a low wedge with a long bonnet, drawn as a side profile and extruded.
  const s = new THREE.Shape();
  s.moveTo(-2.1, 0.32);
  s.lineTo(2.05, 0.32);
  s.quadraticCurveTo(2.3, 0.36, 2.25, 0.6);
  s.quadraticCurveTo(1.9, 0.78, 1.0, 0.84);
  s.lineTo(0.35, 0.88);
  s.lineTo(-1.2, 0.9);
  s.quadraticCurveTo(-1.9, 0.92, -2.15, 0.82);
  s.quadraticCurveTo(-2.25, 0.5, -2.1, 0.32);
  const body = mesh(new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 4, curveSegments: 16 }), paint, 0, 0, -0.85, group);
  body.castShadow = true;
  // The cockpit cut into the top, seats and a steering wheel.
  mesh(rbox(1.5, 0.12, 1.45, 0.05), std('#111827', 0.8), -0.3, 0.93, 0, group);
  mesh(rbox(0.5, 0.55, 0.62, 0.1), std('#1f2937', 0.7), -0.55, 0.95, 0.38, group);
  mesh(rbox(0.5, 0.55, 0.62, 0.1), std('#1f2937', 0.7), -0.55, 0.95, -0.38, group);
  const steer = mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), std('#111', 0.5), 0.2, 1.12, 0.38, group);
  steer.rotation.y = Math.PI / 2;
  steer.rotation.x = 0.4;
  // A raked windscreen in a black frame.
  const ws = mesh(new THREE.PlaneGeometry(0.55, 1.5), glass('#a5d8ff', 0.4), 0.42, 1.1, 0, group);
  ws.rotation.set(0, Math.PI / 2, 0);
  ws.rotateX(-0.95);
  ws.castShadow = false;
  // Racing stripes, lights, a grille, side intakes and mirrors.
  mesh(rbox(3.2, 0.02, 0.3, 0.01), std('#f8fafc', 0.3, 0.2), 0.3, 0.9, 0, group).rotation.z = -0.03;
  mesh(rbox(0.1, 0.12, 0.42, 0.04), glow('#fff7cc'), 2.24, 0.58, 0.55, group);
  mesh(rbox(0.1, 0.12, 0.42, 0.04), glow('#fff7cc'), 2.24, 0.58, -0.55, group);
  mesh(rbox(0.08, 0.1, 0.5, 0.03), glow('#ff2d2d'), -2.2, 0.68, 0.5, group);
  mesh(rbox(0.08, 0.1, 0.5, 0.03), glow('#ff2d2d'), -2.2, 0.68, -0.5, group);
  mesh(rbox(0.06, 0.14, 0.9, 0.03), std('#0b0b0b', 0.6), 2.3, 0.42, 0, group);
  for (const z of [0.95, -0.95]) {
    mesh(rbox(0.6, 0.16, 0.04, 0.02), std('#0b0b0b', 0.6), -0.9, 0.55, z, group);
    mesh(rbox(0.12, 0.1, 0.16, 0.03), paint, 0.35, 1.0, z * 0.98, group);
  }
  const wheels = [1.35, -1.35].flatMap((x) => [0.82, -0.82].map((z) => wheel(group, x, z, 0.36, 0.28)));
  return { kind: 'car', group, seat: new THREE.Vector3(-0.55, 0.75, 0.38), update: (t, v) => spinWheels(wheels, t, v, 0.36) };
}

function jeep(color = '#f8fafc'): VehicleRig {
  const group = new THREE.Group();
  const paint = std(color, 0.45, 0.22);
  mesh(rbox(3.5, 0.75, 1.75, 0.12), paint, 0, 0.92, 0, group);
  mesh(rbox(1.2, 0.35, 1.7, 0.1), paint, 1.15, 1.42, 0, group);
  mesh(rbox(0.08, 0.5, 1.6, 0.03), std('#1f2a17', 0.7), 1.78, 1.0, 0, group);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.05, 0.3, 0.06), std('#141a0f'), 1.83, 1.0, -0.6 + i * 0.24, group);
  for (const z of [0.6, -0.6]) {
    mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20), glow('#fff4c2'), 1.82, 1.15, z, group).rotation.z = Math.PI / 2;
  }
  // Bull bar, roll cage and windscreen frame.
  const tube = std('#2b2b2b', 0.4, 0.7);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 10), tube, 1.95, 0.75, 0, group).rotation.x = Math.PI / 2;
  for (const z of [0.82, -0.82]) {
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 10), tube, -0.65, 1.8, z, group);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 10), tube, 0.55, 1.8, z, group).rotation.z = 0.25;
  }
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 10), tube, -0.05, 2.3, 0.82, group).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 10), tube, -0.05, 2.3, -0.82, group).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.64, 10), tube, -0.65, 2.3, 0, group).rotation.x = Math.PI / 2;
  const ws = mesh(new THREE.PlaneGeometry(1.6, 0.55), glass('#cfe8ff', 0.35), 0.62, 1.85, 0, group);
  ws.rotation.y = Math.PI / 2;
  ws.rotateX(0.15);
  ws.castShadow = false;
  // Seats, steering, spare wheel on the back.
  mesh(rbox(0.55, 0.6, 0.6, 0.1), std('#2a2219', 0.8), -0.45, 1.5, 0.4, group);
  mesh(rbox(0.55, 0.6, 0.6, 0.1), std('#2a2219', 0.8), -0.45, 1.5, -0.4, group);
  const steer = mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 24), std('#111', 0.5), 0.3, 1.62, 0.4, group);
  steer.rotation.y = Math.PI / 2;
  steer.rotation.x = 0.5;
  const spare = wheel(group, -1.85, 0, 0.38, 0.3, '#6b7280', true);
  spare.position.set(-1.85, 1.15, 0);
  spare.rotation.y = Math.PI / 2;
  const wheels = [1.2, -1.15].flatMap((x) => [0.88, -0.88].map((z) => wheel(group, x, z, 0.44, 0.34, '#6b7280', true)));
  return { kind: 'jeep', group, seat: new THREE.Vector3(-0.45, 1.25, 0.4), update: (t, v) => spinWheels(wheels, t, v, 0.44) };
}

function truckSideTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#f97316');
    g.addColorStop(1, '#ea580c');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 384);
    // Painted borders and flowers, the way Indian lorries are decorated.
    c.fillStyle = '#facc15';
    c.fillRect(0, 0, 1024, 26);
    c.fillRect(0, 358, 1024, 26);
    c.fillStyle = '#16a34a';
    for (let x = 10; x < 1024; x += 60) { c.beginPath(); c.arc(x, 13, 9, 0, Math.PI * 2); c.fill(); }
    for (let i = 0; i < 6; i++) {
      const cx = 90 + i * 170;
      for (let p = 0; p < 6; p++) {
        c.fillStyle = ['#db2777', '#2563eb', '#16a34a'][i % 3];
        c.beginPath();
        c.ellipse(cx + Math.cos((p / 6) * Math.PI * 2) * 22, 300 + Math.sin((p / 6) * Math.PI * 2) * 22, 16, 9, (p / 6) * Math.PI * 2, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#facc15';
      c.beginPath(); c.arc(cx, 300, 11, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#fef08a';
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 8;
    c.font = 'bold 110px "Segoe UI", sans-serif';
    c.textAlign = 'center';
    c.strokeText('HORN OK PLEASE', 512, 170);
    c.fillText('HORN OK PLEASE', 512, 170);
  });
}

function truck(cabColor = '#2563eb'): VehicleRig {
  const group = new THREE.Group();
  // Chassis and wheels.
  mesh(new THREE.BoxGeometry(6.2, 0.25, 1.4), std('#1f2937', 0.7, 0.3), -0.6, 0.75, 0, group);
  // The cab: painted with open side window so the driver shows + glowing forward headlight beams.
  const cab = std(cabColor, 0.42, 0.24);
  mesh(rbox(1.9, 1.05, 2.25, 0.12), cab, 1.75, 1.42, 0, group);
  mesh(rbox(1.9, 0.3, 2.25, 0.12), cab, 1.75, 2.85, 0, group);
  for (const x of [2.62, 0.88]) for (const z of [1.05, -1.05]) mesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), cab, x, 2.2, z, group);
  for (const z of [0.78, -0.78]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 16, 1, true), glow('#fef08a', 0.08, true));
    beam.position.set(5.2, 1.15, z);
    beam.rotation.z = Math.PI / 2;
    group.add(beam);
  }
  mesh(new THREE.BoxGeometry(0.14, 1.2, 2.1), glass('#bfe3ff', 0.35), 2.66, 2.2, 0, group).castShadow = false;
  mesh(new THREE.BoxGeometry(0.1, 1.2, 2.2), cab, 0.85, 2.2, 0, group);
  // A painted visor with a black nazar tassel, bumper, lights.
  mesh(rbox(0.3, 0.18, 2.3, 0.05), std('#dc2626', 0.5), 2.75, 2.95, 0, group);
  mesh(rbox(0.2, 0.25, 2.4, 0.05), std('#9ca3af', 0.3, 0.8), 2.75, 0.9, 0, group);
  for (const z of [0.85, -0.85]) mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20), glow('#fff4c2'), 2.72, 1.3, z, group).rotation.z = Math.PI / 2;
  mesh(new THREE.ConeGeometry(0.08, 0.3, 8), std('#111'), 2.8, 0.7, 0.4, group).rotation.z = Math.PI;
  // The driver sits low enough that the head shows in the open window under the roof.
  mesh(rbox(0.5, 0.55, 0.7, 0.1), std('#7c2d12', 0.8), 1.45, 1.5, 0.55, group);
  const steer = mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24), std('#111', 0.5), 2.2, 1.95, 0.55, group);
  steer.rotation.y = Math.PI / 2;
  steer.rotation.x = 0.9;
  // The cargo box, painted, with the red sandalwood logs showing over the top.
  const side = new THREE.MeshStandardMaterial({ map: truckSideTexture(), roughness: 0.7 });
  const plain = std('#ea580c', 0.7);
  mesh(new THREE.BoxGeometry(4.3, 1.55, 2.3), [plain, plain, plain, plain, side, side] as unknown as THREE.Material, -1.55, 1.72, 0, group);
  const log = std('#9a3412', 0.85);
  const end = std('#c2410c', 0.7);
  for (let i = 0; i < 9; i++) {
    const l = mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.1, 14), [log, end, end] as unknown as THREE.Material, -1.55, 2.62 + (i % 2) * 0.2, -0.85 + (i % 5) * 0.42, group);
    l.rotation.z = Math.PI / 2;
  }
  const wheels = [1.9, -1.4, -2.6].flatMap((x) => [1.0, -1.0].map((z) => wheel(group, x, z, 0.5, 0.4, '#e5e7eb')));
  return { kind: 'truck', group, seat: new THREE.Vector3(1.45, 1.3, 0.55), update: (t, v) => spinWheels(wheels, t, v, 0.5) };
}

function helicopter(): VehicleRig {
  const group = new THREE.Group();
  // Bright red fuselage with yellow flame stripe matching the iconic action spoof helicopter!
  const body = std('#dc2626', 0.26, 0.5);
  const white = std('#facc15', 0.32, 0.3);
  // Tail half of the fuselage, the pilot's glass bubble at the front.
  const rear = mesh(new THREE.SphereGeometry(1, 32, 24), body, -0.55, 1.45, 0, group);
  rear.scale.set(1.35, 0.95, 0.95);
  const stripe = mesh(new THREE.SphereGeometry(1.005, 32, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.08), white, -0.55, 1.45, 0, group);
  stripe.scale.set(1.35, 0.95, 0.95);
  const bubble = mesh(new THREE.SphereGeometry(1, 32, 24), glass('#a5d8ff', 0.3), 0.55, 1.4, 0, group);
  bubble.scale.set(1.05, 0.95, 0.9);
  bubble.castShadow = false;
  mesh(rbox(1.6, 0.25, 1.5, 0.1), body, 0.3, 0.6, 0, group);
  mesh(rbox(0.55, 0.6, 0.6, 0.12), std('#334155', 0.7), 0.1, 1.05, 0, group);
  // Tail boom, fin and tail rotor.
  const boom = mesh(new THREE.CylinderGeometry(0.12, 0.3, 3.4, 16), body, -3.2, 1.75, 0, group);
  boom.rotation.z = Math.PI / 2 - 0.08;
  mesh(rbox(0.7, 0.9, 0.08, 0.04), body, -4.8, 2.15, 0, group).rotation.z = -0.35;
  mesh(rbox(0.6, 0.06, 1.0, 0.03), white, -4.5, 1.8, 0, group);
  const tail = new THREE.Group();
  tail.position.set(-4.85, 2.2, 0.12);
  group.add(tail);
  for (let i = 0; i < 2; i++) mesh(rbox(0.9, 0.1, 0.03, 0.02), std('#111', 0.5), 0, 0, 0, tail).rotation.z = (i * Math.PI) / 2;
  // Mast, four main blades and a faint blur disc.
  mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.5, 12), std('#374151', 0.4, 0.7), -0.3, 2.55, 0, group);
  const rotor = new THREE.Group();
  rotor.position.set(-0.3, 2.82, 0);
  group.add(rotor);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16), std('#111', 0.4, 0.6), 0, 0, 0, rotor);
  for (let i = 0; i < 4; i++) {
    const b = mesh(rbox(3.9, 0.04, 0.26, 0.02), std('#1f2937', 0.5, 0.4), 1.95, 0, 0, new THREE.Group());
    const arm = b.parent!;
    arm.rotation.y = (i / 4) * Math.PI * 2;
    rotor.add(arm);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.9, 48), new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(-0.3, 2.83, 0);
  group.add(disc);
  // Landing skids.
  const skid = std('#111827', 0.4, 0.6);
  for (const z of [0.8, -0.8]) {
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 10), skid, 0, 0.1, z, group).rotation.z = Math.PI / 2;
    for (const x of [0.7, -0.7]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), skid, x, 0.35, z * 0.9, group).rotation.x = z > 0 ? -0.3 : 0.3;
  }
  mesh(new THREE.SphereGeometry(0.07, 10, 8), glow('#ff3b3b'), -4.9, 2.6, 0, group);
  return {
    kind: 'helicopter', group, seat: new THREE.Vector3(0.1, 0.78, 0),
    update: (t) => { rotor.rotation.y = t * 38; tail.rotation.z = t * 55; },
  };
}

function motorcycle(): VehicleRig {
  const group = new THREE.Group();
  const paint = std('#dc2626', 0.25, 0.5);
  mesh(rbox(0.9, 0.35, 0.45, 0.15), paint, 0.25, 0.95, 0, group);
  mesh(rbox(0.8, 0.14, 0.38, 0.06), std('#111', 0.8), -0.35, 0.92, 0, group);
  mesh(rbox(0.6, 0.35, 0.35, 0.08), std('#9ca3af', 0.3, 0.8), 0.0, 0.55, 0, group);
  const fork = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), std('#cbd5e1', 0.2, 0.9), 0.8, 0.75, 0, group);
  fork.rotation.z = 0.35;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), std('#111'), 0.68, 1.2, 0, group).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), glow('#fff4c2'), 0.85, 1.05, 0, group).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 10), std('#9ca3af', 0.2, 0.9), -0.45, 0.45, 0.2, group).rotation.z = Math.PI / 2;
  const wheels = [wheel(group, 0.95, 0, 0.34, 0.14), wheel(group, -0.75, 0, 0.34, 0.16)];
  return { kind: 'motorcycle', group, seat: new THREE.Vector3(-0.3, 0.95, 0), update: (t, v) => spinWheels(wheels, t, v, 0.34) };
}

function bicycle(): VehicleRig {
  const group = new THREE.Group();
  const paint = std('#2563eb', 0.35, 0.4);
  const tube = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const m = mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 8), paint, (x1 + x2) / 2, (y1 + y2) / 2, 0, group);
    m.rotation.z = Math.atan2(x1 - x2, y2 - y1);
  };
  tube(-0.55, 0.35, -0.05, 0.4); tube(-0.05, 0.4, -0.2, 0.85); tube(-0.2, 0.85, 0.45, 0.85); tube(0.45, 0.85, -0.05, 0.4);
  tube(-0.55, 0.35, -0.2, 0.85); tube(0.45, 0.85, 0.6, 0.35); tube(0.45, 0.85, 0.4, 1.05);
  mesh(rbox(0.25, 0.06, 0.14, 0.03), std('#111'), -0.22, 0.9, 0, group);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), std('#111'), 0.4, 1.05, 0, group).rotation.x = Math.PI / 2;
  const wheels = [-0.55, 0.6].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.35, 0);
    group.add(g);
    const spin = new THREE.Group();
    g.add(spin);
    mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 32), std('#111', 0.9), 0, 0, 0, spin);
    for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(0.64, 0.008, 0.008), std('#d1d5db', 0.3, 0.9), 0, 0, 0, spin).rotation.z = (i / 8) * Math.PI;
    g.userData['spin'] = spin;
    return g;
  });
  return { kind: 'bicycle', group, seat: new THREE.Vector3(-0.25, 0.95, 0), update: (t, v) => spinWheels(wheels, t, v, 0.35) };
}

export function buildVehicle(kind: VehicleKind, color = '#f97316'): VehicleRig {
  switch (kind) {
    case 'car': return sportsCar(color);
    case 'jeep': return jeep(color === '#f97316' ? '#f8fafc' : color);
    case 'truck': return truck(color === '#f97316' ? '#2563eb' : color);
    case 'helicopter': return helicopter();
    case 'motorcycle': return motorcycle();
    default: return bicycle();
  }
}

/** A parked car for a set (the showroom's display, a jeep in the clearing). */
export function parkedVehicle(kind: VehicleKind, color?: string): THREE.Group {
  return buildVehicle(kind, color).group;
}
