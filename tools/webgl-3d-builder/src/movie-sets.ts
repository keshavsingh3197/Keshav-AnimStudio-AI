/**
 * The 3D movie's places, one modelled set each, lit by day or night. The stage is the strip along
 * z = 0 from x = -4.5 to 4.5, where the people stand and the vehicles drive; everything is built
 * behind it or off to the sides so nobody is hidden.
 */
import * as THREE from 'three';
import { canvasTexture, glass, glow, mesh, rbox, rng, sign, skyTexture, speckle, std } from './movie-kit';
import { buildVehicle, parkedVehicle } from './movie-vehicles';

export type PlaceKind3D =
  | 'campfire' | 'party' | 'showroom' | 'jungle' | 'checkpost' | 'road'
  | 'street' | 'kitchen' | 'living' | 'classroom' | 'park' | 'office';

export interface StageSet {
  readonly group: THREE.Group;
  readonly sky: THREE.Texture;
  readonly fog: THREE.Fog | null;
  /** How much the room-light reflections show (glossy floors and paint). */
  readonly reflections: number;
  /**
   * Advances set animations.
   * @param t Seconds into the scene.
   * @param scroll World distance travelled along +X by a moving vehicle (scrolls road, trees & hills past).
   * @param slope Road grade / pitch in radians (positive = climbing uphill).
   */
  update(t: number, scroll?: number, slope?: number): void;
  /** Where the set's open fire burns (world space), so a bottle smashed near it can make it flare. */
  readonly fire?: THREE.Vector3;
  /**
   * Flares the set's fire for this frame (0 calm to 1 a full whoosh of burning liquor). Called after
   * update(), which resets the flames, so a flare never sticks.
   */
  flare?(amount: number): void;
}

interface ScrollProp {
  readonly obj: THREE.Object3D;
  readonly baseX: number;
  readonly span: number;
  readonly parallax: number;
}

function wrapX(baseX: number, scroll: number, parallax: number, span: number): number {
  const half = span * 0.5;
  const shifted = ((baseX - scroll * parallax + half) % span + span) % span;
  return shifted - half;
}

function applyWorldScroll(
  group: THREE.Group,
  props: readonly ScrollProp[],
  roadTex: THREE.CanvasTexture | null,
  groundTex: THREE.CanvasTexture | null,
  scroll: number,
  slope: number,
): void {
  if (roadTex) roadTex.offset.x = (scroll * 24) / 160;
  if (groundTex) groundTex.offset.x = (scroll * 40) / 160;
  for (const p of props) {
    p.obj.position.x = wrapX(p.baseX, scroll, p.parallax, p.span);
  }
  group.rotation.z = slope * 0.55;
}

const GREENS = ['#2f7d32', '#3a8f3d', '#276b2a', '#4a9c3f', '#1f6b35'];

function ground(group: THREE.Group, tex: THREE.Texture, roughness = 0.95, size = 160): THREE.Mesh {
  const g = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, roughness }), 0, 0, 0, group);
  g.rotation.x = -Math.PI / 2;
  g.castShadow = false;
  return g;
}

function tree(group: THREE.Group, r: () => number, x: number, z: number, s = 1, tall = false): THREE.Group {
  const t = new THREE.Group();
  t.position.set(x, 0, z);
  t.rotation.y = r() * Math.PI * 2;
  group.add(t);
  const h = (tall ? 3.2 : 1.9) * s;
  mesh(new THREE.CylinderGeometry(0.11 * s, 0.2 * s, h, 9), std('#5b3a22', 0.95), 0, h / 2, 0, t);
  const clumps = tall ? 6 : 4;
  for (let i = 0; i < clumps; i++) {
    const a = (i / clumps) * Math.PI * 2 + r();
    const rad = (0.7 + r() * 0.5) * s;
    const leaf = mesh(new THREE.IcosahedronGeometry(rad, 1), std(GREENS[Math.floor(r() * GREENS.length)], 0.85), Math.cos(a) * 0.55 * s, h + (r() - 0.2) * 0.7 * s, Math.sin(a) * 0.55 * s, t);
    leaf.scale.y = 0.85;
  }
  mesh(new THREE.IcosahedronGeometry(0.85 * s, 1), std(GREENS[Math.floor(r() * GREENS.length)], 0.85), 0, h + 0.6 * s, 0, t);
  return t;
}

function bush(group: THREE.Group, r: () => number, x: number, z: number, s = 1): THREE.Group {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  group.add(b);
  for (let i = 0; i < 3; i++) mesh(new THREE.IcosahedronGeometry((0.35 + r() * 0.25) * s, 1), std(GREENS[Math.floor(r() * GREENS.length)], 0.9), (i - 1) * 0.35 * s, 0.25 * s, r() * 0.2, b);
  return b;
}

function rock(group: THREE.Group, r: () => number, x: number, z: number, s = 1): THREE.Mesh {
  const m = mesh(new THREE.DodecahedronGeometry(0.3 * s, 0), std('#8a8580', 0.95), x, 0.12 * s, z, group);
  m.scale.set(1.3, 0.7, 1);
  m.rotation.set(r(), r(), r());
  return m;
}

/** Trees behind the stage and off its sides, never in front of it. */
function forest(group: THREE.Group, r: () => number, count: number, near = -3.2, tall = false, track?: ScrollProp[]): void {
  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * 56;
    const z = near - r() * 22;
    const t = tree(group, r, x, z, 0.8 + r() * 0.7, tall || r() > 0.6);
    if (track) track.push({ obj: t, baseX: x, span: 56, parallax: z > -8 ? 1.0 : z > -15 ? 0.72 : 0.45 });
  }
  for (let i = 0; i < 10; i++) {
    const x = (r() > 0.5 ? 1 : -1) * (8 + r() * 14);
    const z = -1 + r() * 6;
    const t = tree(group, r, x, z, 0.9 + r() * 0.5, tall);
    if (track) track.push({ obj: t, baseX: x, span: 48, parallax: 1.15 });
  }
}

function sun(group: THREE.Group, warm = false): void {
  group.add(new THREE.HemisphereLight('#dbeafe', '#6b5a3a', 1.15));
  const d = new THREE.DirectionalLight(warm ? '#ffe2b0' : '#fff3dc', 2.7);
  d.position.set(7, 12, 8);
  d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048);
  const c = d.shadow.camera;
  c.left = -14; c.right = 14; c.top = 12; c.bottom = -6; c.near = 1; c.far = 50;
  d.shadow.bias = -0.0004;
  d.shadow.normalBias = 0.03;
  group.add(d);
}

function moon(group: THREE.Group, r: () => number): void {
  group.add(new THREE.HemisphereLight('#4a6ab0', '#0d1420', 0.55));
  const d = new THREE.DirectionalLight('#a9bfff', 0.8);
  d.position.set(-8, 14, 6);
  d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024);
  const c = d.shadow.camera;
  c.left = -14; c.right = 14; c.top = 12; c.bottom = -6;
  group.add(d);
  // Stars on a dome and a glowing moon.
  const pts: number[] = [];
  for (let i = 0; i < 700; i++) {
    const th = r() * Math.PI * 0.42;
    const ph = r() * Math.PI * 2;
    pts.push(Math.sin(th) * Math.cos(ph) * 90, Math.cos(th) * 90 * 0.6 + 8, -Math.abs(Math.sin(th) * Math.sin(ph) * 90) - 10);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.35, sizeAttenuation: true, fog: false })));
  const m = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 24), new THREE.MeshBasicMaterial({ color: '#fdf6d8', fog: false }));
  m.position.set(-22, 26, -70);
  group.add(m);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshBasicMaterial({ color: '#fdf6d8', transparent: true, opacity: 0.12, fog: false, depthWrite: false }));
  halo.position.set(-22, 26, -71);
  group.add(halo);
}

function lamp(group: THREE.Group, x: number, z: number, night: boolean, h = 4.2): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  group.add(g);
  mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 10), std('#374151', 0.5, 0.6), 0, h / 2, 0, g);
  const arm = mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), std('#374151', 0.5, 0.6), 0.4, h, 0, g);
  arm.castShadow = false;
  mesh(rbox(0.4, 0.12, 0.25, 0.04), std('#1f2937', 0.5, 0.5), 0.8, h - 0.05, 0, g);
  mesh(new THREE.BoxGeometry(0.32, 0.03, 0.18), glow(night ? '#ffe6a8' : '#f1f5f9'), 0.8, h - 0.12, 0, g);
  if (night) {
    const l = new THREE.PointLight('#ffd9a0', 22, 14, 1.6);
    l.position.set(0.8, h - 0.3, 0);
    g.add(l);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, h - 0.2, 24, 1, true), glow('#ffd9a0', 0.06, true));
    cone.position.set(0.8, (h - 0.2) / 2, 0);
    g.add(cone);
  }
  return g;
}

function road(group: THREE.Group, z = 0.4, width = 4.6): THREE.CanvasTexture {
  const tex = canvasTexture(512, 256, (c) => {
    c.fillStyle = '#3a3d42';
    c.fillRect(0, 0, 512, 256);
    const r = rng(11);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = r() > 0.5 ? '#45484e' : '#2f3236';
      c.fillRect(r() * 512, r() * 256, 2, 2);
    }
    c.fillStyle = '#f5d742';
    c.fillRect(0, 122, 300, 12);
    c.fillStyle = '#e5e7eb';
    c.fillRect(0, 8, 512, 8);
    c.fillRect(0, 240, 512, 8);
  }, [24, 1]);
  const m = mesh(new THREE.PlaneGeometry(160, width), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), 0, 0.012, z, group);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  for (const dz of [-width / 2 - 0.15, width / 2 + 0.15]) mesh(new THREE.BoxGeometry(160, 0.12, 0.3), std('#9ca3af', 0.9), 0, 0.06, z + dz, group).castShadow = false;
  return tex;
}

function outdoor(night: boolean, dayTop = '#5aa9f0', dayHorizon = '#cfe8ff'): Pick<StageSet, 'sky' | 'fog'> {
  return night
    ? { sky: skyTexture('#060a1c', '#1c2b4f'), fog: new THREE.Fog('#121c36', 16, 60) }
    : { sky: skyTexture(dayTop, dayHorizon), fog: new THREE.Fog(dayHorizon, 24, 80) };
}

function campfire(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(21);
  ground(group, speckle('#3f4a2c', ['#4f5a36', '#33402a', '#5c5034'], 900, [40, 40], 3));
  const dirt = mesh(new THREE.CircleGeometry(3.6, 40), new THREE.MeshStandardMaterial({ map: speckle('#5a4632', ['#6b553d', '#4a3a29'], 400, [3, 3], 4), roughness: 1 }), 0, 0.01, -1.2, group);
  dirt.rotation.x = -Math.PI / 2;
  dirt.castShadow = false;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rock(group, r, Math.cos(a) * 0.75, -1.4 + Math.sin(a) * 0.5, 0.55);
  }
  for (let i = 0; i < 4; i++) {
    const l = mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 10), std('#4a2c17', 0.95), 0, 0.12, -1.4, group);
    l.rotation.set(Math.PI / 2, (i / 4) * Math.PI, 0.25);
  }
  const flames: THREE.Mesh[] = [];
  const colours = ['#ff5a1a', '#ff8a1a', '#ffc23d', '#fff1a0'];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.28 - i * 0.025, 1.0 - i * 0.07, 12, 1, true), glow(colours[i % 4], 0.85, true));
    f.position.set((r() - 0.5) * 0.35, 0.5, -1.4 + (r() - 0.5) * 0.25);
    group.add(f);
    flames.push(f);
  }
  const fire = new THREE.PointLight('#ff8a33', 40, 16, 1.7);
  fire.position.set(0, 0.9, -1.4);
  fire.castShadow = true;
  fire.shadow.mapSize.set(512, 512);
  group.add(fire);
  // Embers rising, swirling in the breeze and fading, plus sparks popping out of the logs and a thin
  // smoke column, so the background is alive every second even while the people only talk. Both
  // particle sets are coloured per point and drawn additively: fading a point to black hides it.
  const dot = canvasTexture(32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
  });
  const glowCloud = (count: number, size: number): THREE.BufferGeometry => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    pts.frustumCulled = false;
    group.add(pts);
    return geo;
  };
  const n = 140;
  const embers = glowCloud(n, 0.085);
  const SPARKS = 40;
  const sparks = glowCloud(SPARKS, 0.06);
  const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: night ? '#475569' : '#9ca3af', transparent: true, opacity: 0, depthWrite: false }));
    group.add(s);
    smoke.push(s);
  }
  // A ball of burning liquor that only shows while the fire flares.
  const flareBall = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), glow('#ff8a2a', 0, true));
  flareBall.position.set(0, 0.9, -1.4);
  flareBall.visible = false;
  group.add(flareBall);
  // Warm light pooled on the dirt round the fire, breathing with the flicker.
  const ember = mesh(new THREE.CircleGeometry(1.5, 32), glow('#ff6a1a', 0.22, true), 0, 0.02, -1.4, group);
  ember.rotation.x = -Math.PI / 2;
  ember.castShadow = false;
  ember.receiveShadow = false;
  const hash = (k: number) => {
    const s = Math.sin(k * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // Giant gnarled hero hilltop tree arching over the campfire clearing (just like the Pushpa intro!).
  const heroTree = new THREE.Group();
  heroTree.position.set(0.5, 0, -4.4);
  mesh(new THREE.CylinderGeometry(0.42, 0.72, 4.6, 12), std('#3d2514', 0.95), 0, 2.3, 0, heroTree);
  for (const [bx, by, bz, rz] of [[-1.6, 4.1, 0.4, 0.55], [1.7, 4.3, 0.3, -0.52], [-0.4, 4.7, 1.1, 0.2]] as const) {
    const br = mesh(new THREE.CylinderGeometry(0.16, 0.28, 3.2, 9), std('#3d2514', 0.95), bx, by, bz, heroTree);
    br.rotation.z = rz;
  }
  for (const [lx, ly, lz, rad] of [
    [-2.4, 5.2, 0.5, 1.85], [0, 5.8, 0.2, 2.25], [2.5, 5.3, 0.4, 1.9],
    [-1.2, 4.9, 1.5, 1.45], [1.4, 5.0, 1.4, 1.5], [0, 5.1, -1.2, 1.95],
  ] as const) {
    const c = mesh(new THREE.IcosahedronGeometry(rad, 1), std('#1a3d24', 0.9), lx, ly, lz, heroTree);
    c.scale.set(1.25, 0.72, 1.05);
  }
  group.add(heroTree);

  // Layered moonlit mountain silhouettes in the distance.
  for (let i = 0; i < 7; i++) {
    const m = mesh(new THREE.ConeGeometry(16 + r() * 10, 14 + r() * 8, 7), std('#142038', 1), -48 + i * 16, 4, -52 - r() * 14, group);
    m.scale.set(1.4, 0.75, 0.8);
    m.castShadow = false;
  }

  // Wooden campfire crate/table with 3 liquor bottles & 2 glasses + sitting logs & boulders.
  const crate = new THREE.Group();
  crate.position.set(0, 0, -2.35);
  mesh(rbox(1.15, 0.52, 0.65, 0.04), std('#5b3a22', 0.9), 0, 0.26, 0, crate);
  for (const [bx, bz, col] of [[-0.32, 0.06, '#15803d'], [0.02, -0.05, '#b45309'], [0.34, 0.08, '#047857']] as const) {
    mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.28, 12), glass(col, 0.78), bx, 0.66, bz, crate);
    mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.11, 10), glass(col, 0.82), bx, 0.84, bz, crate);
  }
  for (const gx of [-0.15, 0.18]) {
    mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 12), glass('#fde68a', 0.55), gx, 0.58, 0.18, crate);
  }
  group.add(crate);
  for (const x of [-3.8, 3.8]) mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.6, 12), std('#5b3a22', 0.95), x, 0.22, -2.9, group).rotation.z = Math.PI / 2;
  for (let i = 0; i < 8; i++) rock(group, r, (r() - 0.5) * 14, -2.8 - r() * 3.5, 0.9 + r() * 0.8);
  forest(group, r, 70, -6.5, true);
  for (let i = 0; i < 18; i++) bush(group, r, (r() - 0.5) * 24, -3.5 - r() * 5, 0.95);
  if (night) moon(group, r); else sun(group, true);
  return {
    group, ...outdoor(night), reflections: 0.15,
    fire: new THREE.Vector3(0, 0.9, -1.4),
    update: (t) => {
      // Firelight flickers from several out-of-step waves, so it never settles into an obvious beat,
      // and the light itself jitters a little so the shadows dance.
      const flicker = 1 + 0.17 * Math.sin(t * 11.3) + 0.1 * Math.sin(t * 23.7 + 1.1) + 0.07 * Math.sin(t * 37.1 + 2.3) + 0.06 * Math.sin(t * 4.1);
      flames.forEach((f, i) => {
        const k = 1 + 0.28 * Math.sin(t * 13 + i * 1.7) + 0.12 * Math.sin(t * 29 + i);
        f.scale.set(1 + 0.08 * Math.sin(t * 17 + i), k, 1);
        f.position.y = 0.45 * k;
        f.rotation.y = t * (0.5 + i * 0.1);
      });
      fire.intensity = 36 * flicker;
      fire.position.set(Math.sin(t * 7.1) * 0.07, 0.9 + Math.sin(t * 9.3) * 0.05, -1.4 + Math.sin(t * 5.7) * 0.04);
      (ember.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.08 * flicker;
      flareBall.visible = false;
      const pos = embers.getAttribute('position') as THREE.BufferAttribute;
      const col = embers.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < n; i++) {
        const h = hash(i);
        const life = (t * (0.18 + h * 0.22) + hash(i + 400)) % 1;
        // The breeze bends the column the higher an ember climbs; each one also swirls on its own.
        const x = Math.sin(i * 12.9) * 0.35 + life * life * 1.1 + Math.sin(t * 1.3 + i) * 0.2 * life;
        const z = -1.4 + Math.cos(i * 7.3) * 0.3 + Math.sin(t * 0.9 + i * 2.1) * 0.15 * life;
        pos.setXYZ(i, x, 0.45 + life * (2.6 + h * 2.4), z);
        const glowK = Math.min(1, life * 10) * Math.pow(1 - life, 1.3) * (0.7 + 0.3 * Math.sin(t * 9 + i));
        col.setXYZ(i, glowK, glowK * (0.75 - life * 0.45), glowK * 0.25 * (1 - life));
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
      // Sparks pop in short bursts: each one is live for the first third of its own cycle.
      const sPos = sparks.getAttribute('position') as THREE.BufferAttribute;
      const sCol = sparks.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < SPARKS; i++) {
        const cycleT = t * (0.9 + hash(i + 50) * 0.8) + hash(i + 90);
        const cycle = Math.floor(cycleT);
        const u = cycleT - cycle;
        if (u > 0.33) {
          sCol.setXYZ(i, 0, 0, 0);
          sPos.setXYZ(i, 0, -50, 0);
          continue;
        }
        const age = u * 1.6;
        const seed = i * 13.1 + cycle * 7.7;
        const vx = (hash(seed) - 0.5) * 2.4;
        const vy = 2.2 + hash(seed + 1) * 2.4;
        const vz = (hash(seed + 2) - 0.5) * 1.6;
        sPos.setXYZ(i, vx * age, 0.35 + vy * age - 4.9 * age * age, -1.4 + vz * age);
        const fade = 1 - u / 0.33;
        sCol.setXYZ(i, fade, fade * (0.6 + 0.35 * fade), fade * fade * 0.3);
      }
      sPos.needsUpdate = true;
      sCol.needsUpdate = true;
      smoke.forEach((s, i) => {
        const life = (t * 0.11 + i / smoke.length) % 1;
        s.position.set(Math.sin(i * 2.7) * 0.15 + life * life * 1.4, 1.3 + life * 3.6, -1.5);
        s.scale.setScalar(0.5 + life * 2.4);
        (s.material as THREE.SpriteMaterial).opacity = 0.16 * Math.sin(life * Math.PI);
      });
    },
    flare: (k) => {
      if (k <= 0.01) return;
      fire.intensity += 95 * k;
      flames.forEach((f) => {
        f.scale.y *= 1 + 1.5 * k;
        f.scale.x *= 1 + 0.6 * k;
        f.position.y *= 1 + 1.5 * k;
      });
      flareBall.visible = true;
      flareBall.scale.set(0.5 + k * 1.3, 0.4 + k * 2.1, 0.5 + k * 1.3);
      flareBall.position.y = 0.6 + k * 1.1;
      (flareBall.material as THREE.MeshBasicMaterial).opacity = 0.55 * k;
      (ember.material as THREE.MeshBasicMaterial).opacity += 0.25 * k;
    },
  };
}

function forestRoad(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(31);
  const props: ScrollProp[] = [];
  const gTex = speckle('#3d6b2c', ['#4c7d35', '#2f5a24', '#5e8a3a'], 1200, [50, 50], 5);
  ground(group, gTex);
  const rTex = road(group);
  forest(group, r, 96, -3.6, true, props);
  for (let i = 0; i < 22; i++) {
    const x = (r() - 0.5) * 52;
    const b = bush(group, r, x, -3 - r() * 3, 1);
    props.push({ obj: b, baseX: x, span: 52, parallax: 1.0 });
  }
  // Multi-vehicle highway convoy (white Thar/Jeep SUV with siren + blue sandalwood lorry) cruising in formation.
  const escortJeep = buildVehicle('jeep', '#f8fafc');
  escortJeep.group.scale.setScalar(0.9);
  escortJeep.group.visible = false;
  // Flashing red/blue roof beacon on the escort/chase jeep.
  const sirenRed = mesh(new THREE.BoxGeometry(0.28, 0.14, 0.24), glow('#ef4444'), -0.05, 2.42, 0.3, escortJeep.group);
  const sirenBlue = mesh(new THREE.BoxGeometry(0.28, 0.14, 0.24), glow('#3b82f6'), -0.05, 2.42, -0.3, escortJeep.group);
  group.add(escortJeep.group);

  const convoyTruck = buildVehicle('truck', '#2563eb');
  convoyTruck.group.scale.setScalar(0.78);
  convoyTruck.group.visible = false;
  group.add(convoyTruck.group);

  for (let i = 0; i < 6; i++) {
    const x = (r() - 0.5) * 120;
    const hill = mesh(new THREE.SphereGeometry(14 + r() * 8, 24, 16), std(night ? '#1d3324' : '#4f7f45', 1), x, -6, -55 - r() * 15, group);
    hill.scale.y = 0.45;
    hill.castShadow = false;
    props.push({ obj: hill, baseX: x, span: 130, parallax: 0.22 });
  }
  const board = new THREE.Group();
  board.position.set(5.6, 0, -2.4);
  sign('जंगल मार्ग', '#166534', '#ffffff', 1.4, 0.5, board, 0, 2.2, 0);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), std('#6b7280', 0.6, 0.5), 0, 1.1, -0.05, board);
  group.add(board);
  props.push({ obj: board, baseX: 5.6, span: 56, parallax: 1.0 });
  if (night) {
    moon(group, r);
    for (const lx of [-18, 0, 18]) {
      const lp = lamp(group, lx, -2.2, true, 4.6);
      props.push({ obj: lp, baseX: lx, span: 54, parallax: 1.0 });
    }
  } else sun(group);
  return {
    group,
    ...outdoor(night),
    reflections: 0.2,
    update: (t, scroll = 0, slope = 0) => {
      applyWorldScroll(group, props, rTex, gTex, scroll, slope);
      const moving = Math.abs(scroll) > 0.05;
      const dir = scroll >= 0 ? 1 : -1;
      escortJeep.group.visible = moving;
      convoyTruck.group.visible = moving;
      if (moving) {
        const bounce1 = Math.max(0, Math.sin(t * 16 + 1.2) * 0.032);
        const bounce2 = Math.max(0, Math.sin(t * 14 + 2.7) * 0.028);
        escortJeep.group.position.set(-dir * 10.8 + Math.sin(t * 1.1) * 0.45, bounce1, 1.45);
        escortJeep.group.rotation.set(0, dir > 0 ? 0 : Math.PI, slope * dir);
        escortJeep.update(t, 14);
        const flash = Math.floor(t * 9) % 2 === 0;
        sirenRed.visible = flash;
        sirenBlue.visible = !flash;

        convoyTruck.group.position.set(dir * 11.6 + Math.cos(t * 0.9) * 0.5, bounce2, -1.25);
        convoyTruck.group.rotation.set(0, dir > 0 ? 0 : Math.PI, slope * dir);
        convoyTruck.update(t, 13.5);
      }
    },
  };
}

function checkpost(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(41);
  ground(group, speckle('#4a5a35', ['#56683d', '#3c4a2b'], 900, [50, 50], 6));
  road(group);
  forest(group, r, 60, -6, true);
  // The police booth.
  const booth = new THREE.Group();
  booth.position.set(-5.4, 0, -3.0);
  group.add(booth);
  mesh(rbox(2.2, 2.6, 1.9, 0.05), std('#f1f5f9', 0.7), 0, 1.3, 0, booth);
  mesh(rbox(2.4, 0.2, 2.1, 0.04), std('#1d4ed8', 0.5), 0, 2.7, 0, booth);
  mesh(new THREE.BoxGeometry(2.24, 0.35, 1.94), std('#dc2626', 0.6), 0, 0.2, 0, booth);
  mesh(new THREE.BoxGeometry(1.2, 0.8, 0.05), night ? glow('#ffe7a8') : glass('#9cc9f0', 0.6), 0.2, 1.6, 0.96, booth);
  mesh(new THREE.BoxGeometry(0.6, 1.6, 0.05), std('#1e293b', 0.6), -0.7, 0.8, 0.96, booth);
  sign('POLICE CHECK POST', '#1d4ed8', '#ffffff', 2.2, 0.42, booth, 0, 2.35, 0.97);
  sign('पुलिस नाका', '#facc15', '#7f1d1d', 1.6, 0.42, group, 3.8, 1.6, -2.2);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), std('#6b7280', 0.6, 0.5), 3.8, 0.7, -2.25, group);
  // A red-and-white striped barrier across the road, on a post with a counterweight.
  const stripes = canvasTexture(512, 32, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#dc2626'; c.fillRect(i * 32, 0, 32, 32); }
  });
  mesh(rbox(0.35, 1.1, 0.35, 0.04), std('#facc15', 0.6), -3.6, 0.55, -1.5, group);
  const bar = mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.5, 14), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 }), 0.15, 1.05, -1.5, group);
  bar.rotation.z = Math.PI / 2;
  mesh(rbox(0.5, 0.3, 0.3, 0.05), std('#374151', 0.6), -4.0, 1.05, -1.5, group);
  // Cones and sandbags.
  for (const x of [-2.2, -1.2, 2.2, 3.2]) {
    mesh(new THREE.ConeGeometry(0.18, 0.55, 16), std('#f97316', 0.6), x, 0.28, 2.95, group);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), std('#111', 0.8), x, 0.02, 2.95, group);
  }
  for (let i = 0; i < 6; i++) mesh(rbox(0.6, 0.25, 0.35, 0.1), std('#b9a37a', 0.95), -7.2 + (i % 3) * 0.62, 0.13 + Math.floor(i / 3) * 0.24, -1.5, group);
  // 3 captured blue sandalwood lorries lined up behind the checkpost barrier, with open rear cargo showing logs, black smoke & comical white sheep!
  const lorryBlue = std('#1d4ed8', 0.45, 0.25);
  const lorryGold = std('#facc15', 0.4, 0.3);
  const lorryBed = std('#78350f', 0.85);
  const tireMat = std('#18181b', 0.9);
  const smokePuffs: THREE.Mesh[] = [];
  for (let idx = 0; idx < 3; idx++) {
    const lorry = new THREE.Group();
    lorry.position.set(1.6 + idx * 4.2, 0, -4.4 - idx * 0.9);
    lorry.rotation.y = idx === 0 ? -0.22 : -0.08;
    // Cab + open rear cargo bed
    mesh(rbox(1.4, 1.55, 1.65, 0.12), lorryBlue, 1.35, 1.25, 0, lorry);
    mesh(rbox(0.1, 0.55, 1.4, 0.02), night ? glow('#fef08a') : glass('#bae6fd', 0.65), 2.04, 1.52, 0, lorry);
    mesh(rbox(2.7, 1.5, 1.78, 0.08), lorryBed, -0.65, 1.3, 0, lorry);
    mesh(rbox(2.75, 0.2, 1.82, 0.04), lorryGold, -0.65, 2.02, 0, lorry);
    for (const wx of [-1.45, 1.25]) {
      for (const wz of [-0.9, 0.9]) {
        const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), tireMat, wx, 0.42, wz, lorry);
        w.rotation.x = Math.PI / 2;
      }
    }
    if (night) {
      for (const hz of [-0.55, 0.55]) mesh(new THREE.SphereGeometry(0.11, 10, 8), glow('#fef9c3'), 2.08, 0.95, hz, lorry);
    }
    // Closest lorry has open tailgate revealing red sandalwood logs + comical woolly white sheep peeking out + black smoke!
    if (idx === 0) {
      const logMat = std('#991b1b', 0.82);
      for (let l = 0; l < 4; l++) {
        const log = mesh(new THREE.CylinderGeometry(0.14, 0.15, 1.5, 10), logMat, -1.5, 1.15 + (l % 2) * 0.28, -0.45 + Math.floor(l / 2) * 0.45, lorry);
        log.rotation.z = Math.PI / 2;
      }
      // 2 comical woolly white sheep peeking out of the open back of the lorry!
      const wool = std('#f8fafc', 0.92);
      const faceMat = std('#1f2937', 0.7);
      for (const sz of [-0.36, 0.36]) {
        const sheep = new THREE.Group();
        sheep.position.set(-1.95, 1.48, sz);
        mesh(new THREE.SphereGeometry(0.32, 14, 12), wool, 0, 0, 0, sheep).scale.set(1.2, 0.95, 0.95);
        mesh(new THREE.SphereGeometry(0.16, 12, 10), faceMat, -0.32, 0.14, 0, sheep);
        for (const ez of [-0.07, 0.07]) mesh(new THREE.SphereGeometry(0.035, 8, 6), glow('#ffffff'), -0.44, 0.18, ez, sheep);
        lorry.add(sheep);
      }
      // Rising dark smoke puffs above the captured lorry ("Kala Chandan" gag!)
      const darkSmoke = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 1, transparent: true, opacity: 0.62 });
      for (let s = 0; s < 5; s++) {
        const puff = mesh(new THREE.SphereGeometry(0.34 + s * 0.08, 12, 10), darkSmoke, -1.6 + (s - 2) * 0.22, 2.3 + s * 0.42, (s % 2 ? 0.2 : -0.2), lorry);
        puff.castShadow = false;
        smokePuffs.push(puff);
      }
    }
    group.add(lorry);
  }
  lamp(group, -2.8, -2.4, night, 4.4);
  lamp(group, 6.0, -2.4, night, 4.4);
  if (night) moon(group, r); else sun(group);
  return {
    group, ...outdoor(night), reflections: 0.2,
    update: (t: number) => {
      smokePuffs.forEach((p, i) => {
        const u = (t * 0.45 + i * 0.2) % 1;
        p.position.y = 2.2 + u * 2.1;
        p.scale.setScalar(0.65 + u * 0.95);
      });
    },
  };
}

function street(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(51);
  ground(group, speckle('#b8a88c', ['#a8977a', '#c7b89c', '#9c8b70'], 1400, [40, 40], 8));
  const shops = [
    ['चाय', '#f59e0b'], ['किराना स्टोर', '#16a34a'], ['मिठाई', '#db2777'], ['मोबाइल', '#2563eb'],
    ['कपड़े', '#7c3aed'], ['दवाई', '#0d9488'], ['पान', '#65a30d'], ['होटल', '#dc2626'],
  ];
  shops.forEach(([name, colour], i) => {
    const x = -12.6 + i * 3.6;
    const h = 3.6 + r() * 1.6;
    const b = new THREE.Group();
    b.position.set(x, 0, -4.6);
    group.add(b);
    const wall = ['#fde68a', '#fecaca', '#bfdbfe', '#ddd6fe', '#bbf7d0', '#fed7aa'][i % 6];
    mesh(new THREE.BoxGeometry(3.4, h, 2.6), std(wall, 0.85), 0, h / 2, 0, b);
    mesh(new THREE.BoxGeometry(2.6, 1.9, 0.3), std('#3b2f2a', 0.9), 0, 0.95, 1.2, b);
    const shelfMat = std('#7c5a3a', 0.8);
    for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(2.4, 0.05, 0.25), shelfMat, 0, 0.5 + k * 0.5, 1.15, b);
    for (let k = 0; k < 9; k++) mesh(new THREE.BoxGeometry(0.18, 0.25, 0.15), std(['#ef4444', '#3b82f6', '#22c55e', '#eab308'][k % 4], 0.6), -1.0 + (k % 9) * 0.25, 0.65 + Math.floor(k / 3) * 0.5, 1.2, b);
    // Striped awning.
    const awn = canvasTexture(256, 64, (c) => { for (let s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#ffffff' : colour; c.fillRect(s * 32, 0, 32, 64); } });
    const a = mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshStandardMaterial({ map: awn, side: THREE.DoubleSide, roughness: 0.8 }), 0, 2.25, 1.65, b);
    a.rotation.x = -0.9;
    sign(name, colour, '#ffffff', 2.6, 0.55, b, 0, 2.95, 1.31);
    for (const wx of [-0.8, 0.8]) {
      mesh(new THREE.BoxGeometry(0.7, 0.8, 0.05), night ? glow('#ffe7a8') : glass('#93c5fd', 0.7), wx, h - 0.8, 1.31, b);
      mesh(new THREE.BoxGeometry(0.9, 0.06, 0.25), std('#6b7280', 0.6), wx, h - 1.25, 1.4, b);
    }
  });
  // A fruit cart, a chai stall, an electric pole with sagging wires.
  const cart = new THREE.Group();
  cart.position.set(5.4, 0, -1.9);
  group.add(cart);
  mesh(rbox(1.8, 0.2, 1.0, 0.04), std('#7c4a1e', 0.8), 0, 0.85, 0, cart);
  for (let i = 0; i < 26; i++) mesh(new THREE.SphereGeometry(0.1, 10, 8), std(['#ef4444', '#f59e0b', '#84cc16', '#facc15'][i % 4], 0.5), -0.75 + (i % 9) * 0.19, 1.02 + Math.floor(i / 9) * 0.09, -0.3 + Math.floor(i / 9) * 0.25, cart);
  for (const x of [-0.6, 0.6]) {
    const w = mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), std('#3f2a14', 0.8), x, 0.36, 0.5, cart);
    w.rotation.y = 0;
  }
  const stall = new THREE.Group();
  stall.position.set(-5.6, 0, -2.0);
  group.add(stall);
  mesh(rbox(1.6, 0.9, 0.8, 0.04), std('#92400e', 0.8), 0, 0.45, 0, stall);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 16), std('#d1d5db', 0.25, 0.9), -0.3, 1.05, 0, stall);
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10), std('#fef3c7', 0.4), 0.2 + i * 0.1, 0.95, 0.1, stall);
  for (const x of [-8.5, 8.5]) {
    mesh(new THREE.CylinderGeometry(0.1, 0.13, 7, 10), std('#6b7280', 0.7), x, 3.5, -3.0, group);
    mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), std('#4b5563', 0.7), x, 6.6, -3.0, group);
  }
  for (let w = 0; w < 3; w++) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-8.5, 6.6 - w * 0.0, -3 + w * 0.2 - 0.2), new THREE.Vector3(0, 5.6, -3), new THREE.Vector3(8.5, 6.6, -3 + w * 0.2 - 0.2));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.015, 4), std('#111', 0.8)));
  }
  if (night) { moon(group, r); lamp(group, -3, -3.0, true); lamp(group, 4, -3.0, true); } else sun(group);
  return { group, ...outdoor(night, '#6bb6f5', '#e6f2ff'), reflections: 0.2, update: () => undefined };
}

function room(group: THREE.Group, wall: string, floor: THREE.Texture, width = 16, depth = 4.5): void {
  const f = mesh(new THREE.PlaneGeometry(width, 14), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.55 }), 0, 0, 1, group);
  f.rotation.x = -Math.PI / 2;
  f.castShadow = false;
  mesh(new THREE.BoxGeometry(width, 5, 0.2), std(wall, 0.9), 0, 2.5, -depth, group).castShadow = false;
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(0.2, 5, 10), std(wall, 0.92), s * width / 2, 2.5, 0.5 - depth / 2, group);
    w.castShadow = false;
  }
  mesh(new THREE.BoxGeometry(width, 0.15, 0.25), std('#ffffff', 0.6), 0, 0.075, -depth + 0.15, group);
}

function indoorLight(group: THREE.Group, warm = '#fff1dd', strength = 1): void {
  group.add(new THREE.HemisphereLight('#fff8ef', '#5b4636', 0.9 * strength));
  const key = new THREE.DirectionalLight(warm, 1.8 * strength);
  key.position.set(4, 8, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const c = key.shadow.camera;
  c.left = -10; c.right = 10; c.top = 8; c.bottom = -4;
  key.shadow.normalBias = 0.03;
  group.add(key);
}

function windowPane(group: THREE.Group, x: number, y: number, z: number, w = 2.2, h = 1.5, night = false): void {
  mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.08), std('#ffffff', 0.5), x, y, z, group);
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: night ? skyTexture('#0b1026', '#24345c') : skyTexture('#60a5fa', '#dbeafe') }), x, y, z + 0.05, group).castShadow = false;
  mesh(new THREE.BoxGeometry(0.06, h, 0.1), std('#ffffff', 0.5), x, y, z + 0.06, group);
  mesh(new THREE.BoxGeometry(w, 0.06, 0.1), std('#ffffff', 0.5), x, y, z + 0.06, group);
}

function party(): StageSet {
  const group = new THREE.Group();
  const floor = canvasTexture(256, 256, (c) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#2b1a33' : '#4a2d57'; c.fillRect(i * 32, j * 32, 32, 32); }
  }, [10, 10]);
  room(group, '#3b1f4a', floor, 18, 4.8);
  // String lights in loops along the back wall.
  const bulbs: THREE.Mesh[] = [];
  const colours = ['#ff4d6d', '#ffd93d', '#6bcB77', '#4d96ff', '#ff9f1c'];
  for (let loop = -4; loop < 4; loop++) {
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = loop * 2 + u * 2;
      const y = 4.0 - Math.sin(u * Math.PI) * 0.55;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glow(colours[(i + loop + 8) % 5]));
      b.position.set(x, y, -4.6);
      group.add(b);
      bulbs.push(b);
    }
  }
  sign('PARTY!', '#be185d', '#fef08a', 3, 0.8, group, 0, 3.1, -4.68);
  // The long table: cloth, bottles, glasses, plates of snacks; chairs behind it.
  const table = new THREE.Group();
  table.position.set(0, 0, -2.4);
  group.add(table);
  mesh(rbox(5.4, 0.08, 1.2, 0.03), std('#f8fafc', 0.8), 0, 0.82, 0, table);
  mesh(new THREE.BoxGeometry(5.4, 0.7, 0.02), std('#dc2626', 0.85), 0, 0.46, 0.6, table);
  for (const x of [-2.5, 2.5]) for (const z of [-0.5, 0.5]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), std('#3f2a14', 0.7), x, 0.4, z, table);
  for (let i = 0; i < 9; i++) {
    const x = -2.3 + i * 0.58;
    const bottle = new THREE.Group();
    bottle.position.set(x, 0.86, -0.15 + (i % 2) * 0.25);
    table.add(bottle);
    const tint = ['#14532d', '#78350f', '#1e3a8a'][i % 3];
    mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 14), new THREE.MeshStandardMaterial({ color: tint, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), 0, 0.15, 0, bottle);
    mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.12, 12), new THREE.MeshStandardMaterial({ color: tint, roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.36, 0, bottle);
    mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 12), glass('#e0f2fe', 0.4), 0.22, 0.06, 0.15, bottle);
    mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.03, 18), std('#ffffff', 0.4), -0.2, 0.02, 0.25, bottle);
    for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.035, 8, 6), std('#d97706', 0.7), -0.22 + k * 0.03, 0.05, 0.25, bottle);
  }
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.position.set(-2.2 + i * 0.88, 0, -3.3);
    group.add(c);
    mesh(rbox(0.5, 0.06, 0.5, 0.02), std('#7f1d1d', 0.6), 0, 0.5, 0, c);
    mesh(rbox(0.5, 0.7, 0.06, 0.02), std('#7f1d1d', 0.6), 0, 0.85, -0.25, c);
  }
  // A disco ball and coloured lights sweeping.
  const ball = mesh(new THREE.IcosahedronGeometry(0.4, 2), std('#e5e7eb', 0.15, 1), 0, 4.1, -1.2, group);
  (ball.material as THREE.MeshStandardMaterial).flatShading = true;
  const spots = ['#ff2d95', '#2dd4ff', '#ffe14d'].map((c, i) => {
    const s = new THREE.SpotLight(c, 40, 16, 0.45, 0.6, 1.4);
    s.position.set(-4 + i * 4, 4.6, 2);
    group.add(s);
    group.add(s.target);
    return s;
  });
  indoorLight(group, '#ffd6e8', 0.55);
  for (const x of [-5, 5]) {
    const p = new THREE.PointLight('#ff9fd0', 12, 10, 1.5);
    p.position.set(x, 3.6, -3.5);
    group.add(p);
  }
  return {
    group, sky: skyTexture('#1a0f24', '#1a0f24'), fog: null, reflections: 0.3,
    update: (t) => {
      ball.rotation.y = t * 0.8;
      spots.forEach((s, i) => s.target.position.set(Math.sin(t * 0.9 + i * 2) * 4, 0, Math.cos(t * 0.7 + i) * 1.5));
      bulbs.forEach((b, i) => { b.visible = Math.sin(t * 3 + i * 0.7) > -0.6; });
    },
  };
}

function showroom(): StageSet {
  const group = new THREE.Group();
  const floor = mesh(new THREE.PlaneGeometry(30, 16), std('#b9c3cf', 0.16, 0.15), 0, 0, 0, group);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  // Tile joints.
  for (let i = -7; i <= 7; i++) {
    const l = mesh(new THREE.PlaneGeometry(0.02, 16), std('#cbd5e1', 0.5), i * 2, 0.002, 0, group);
    l.rotation.x = -Math.PI / 2;
    l.castShadow = false;
  }
  // Glass front with the city behind, a banner and frames.
  mesh(new THREE.BoxGeometry(30, 0.4, 0.3), std('#111827', 0.4, 0.6), 0, 5.2, -5.2, group);
  for (let i = -6; i <= 6; i++) mesh(new THREE.BoxGeometry(0.12, 5.2, 0.15), std('#111827', 0.4, 0.6), i * 2.4, 2.6, -5.2, group);
  mesh(new THREE.PlaneGeometry(30, 5.2), glass('#bfe3ff', 0.22), 0, 2.6, -5.15, group).castShadow = false;
  const r = rng(61);
  for (let i = 0; i < 26; i++) {
    const h = 4 + r() * 12;
    mesh(new THREE.BoxGeometry(2 + r() * 2, h, 2), std(['#64748b', '#94a3b8', '#475569'][i % 3], 0.6, 0.2), -26 + i * 2.1, h / 2, -16 - r() * 8, group).castShadow = false;
  }
  sign('SUPER CARS SHOWROOM', '#111827', '#facc15', 6, 0.7, group, 0, 4.4, -5.0);
  // A turntable with a car, and a second car parked.
  const plinth = mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.2, 48), std('#1f2937', 0.25, 0.6), 4.6, 0.1, -2.6, group);
  plinth.receiveShadow = true;
  mesh(new THREE.TorusGeometry(2.45, 0.025, 8, 64), glow('#60a5fa'), 4.6, 0.2, -2.6, group).rotation.x = Math.PI / 2;
  const display = parkedVehicle('car', '#f59e0b');
  display.position.set(4.6, 0.2, -2.6);
  display.scale.setScalar(0.95);
  group.add(display);
  const second = parkedVehicle('car', '#2563eb');
  second.position.set(-5.2, 0, -3.0);
  second.rotation.y = 0.5;
  group.add(second);
  // Ceiling lights, plants and a sales desk.
  for (let i = -3; i <= 3; i++) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), glow('#ffffff'));
    d.position.set(i * 2.6, 5.5, -1.5);
    d.rotation.x = Math.PI / 2;
    group.add(d);
  }
  for (const x of [-8, 8]) {
    mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.6, 16), std('#f8fafc', 0.4), x, 0.3, -3.5, group);
    for (let k = 0; k < 5; k++) mesh(new THREE.IcosahedronGeometry(0.3, 1), std(GREENS[k], 0.8), x + Math.cos(k) * 0.2, 0.9 + k * 0.12, -3.5 + Math.sin(k) * 0.2, group);
  }
  mesh(rbox(1.8, 1.0, 0.7, 0.06), std('#f8fafc', 0.3), -1.6, 0.5, -4.2, group);
  indoorLight(group, '#fff7ed', 0.75);
  const spot = new THREE.SpotLight('#ffffff', 60, 14, 0.5, 0.5, 1.2);
  spot.position.set(4.6, 6, 0);
  spot.target = display;
  group.add(spot);
  return {
    group, sky: skyTexture('#7fb2e0', '#c9dcef'), fog: null, reflections: 0.45,
    update: (t) => { display.rotation.y = t * 0.25; },
  };
}

function jungle(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(71);
  const props: ScrollProp[] = [];
  const gTex = speckle('#4c8a35', ['#5a9a3e', '#3f7a2c', '#6aa84a', '#8a7a4a'], 1600, [40, 40], 9);
  ground(group, gTex);
  const dirt = mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ map: speckle('#8a6f47', ['#9c7f55', '#7a613d'], 500, [4, 4], 3), roughness: 1, transparent: true, opacity: 0.85 }), 0, 0.01, -0.5, group);
  dirt.rotation.x = -Math.PI / 2;
  dirt.scale.x = 1.6;
  dirt.castShadow = false;
  forest(group, r, 110, -4, true, props);
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 44;
    const b = bush(group, r, x, -3 - r() * 6, 0.8 + r() * 0.6);
    props.push({ obj: b, baseX: x, span: 44, parallax: 1.0 });
  }
  for (let i = 0; i < 12; i++) {
    const x = (r() - 0.5) * 30;
    const rk = rock(group, r, x, -2.5 - r() * 4, 0.7 + r());
    props.push({ obj: rk, baseX: x, span: 36, parallax: 1.0 });
  }
  // Climax open field: 4 White Thar/Jeep SUVs lined up behind the villains + Pushpa's bright orange supercar!
  for (const [jx, jz, jr] of [[-8.6, -4.4, 0.42], [-5.2, -4.6, 0.28], [-1.8, -4.8, 0.16], [1.6, -4.7, -0.08]] as const) {
    const suv = parkedVehicle('jeep', '#f8fafc');
    suv.position.set(jx, 0, jz);
    suv.rotation.y = jr;
    suv.scale.setScalar(0.86);
    group.add(suv);
  }
  const heroCar = parkedVehicle('car', '#f97316');
  heroCar.position.set(6.2, 0, -3.2);
  heroCar.rotation.y = Math.PI - 0.38;
  group.add(heroCar);
  for (const x of [-3.5, 3.6]) mesh(new THREE.CylinderGeometry(0.25, 0.27, 2, 12), std('#5b3a22', 0.95), x, 0.25, -3.0, group).rotation.z = Math.PI / 2;
  if (night) moon(group, r); else sun(group, true);
  return {
    group,
    ...outdoor(night, '#58a6e8', '#d6ecd0'),
    reflections: 0.15,
    update: (_t, scroll = 0, slope = 0) => applyWorldScroll(group, props, null, gTex, scroll, slope),
  };
}

function kitchen(): StageSet {
  const group = new THREE.Group();
  room(group, '#fef3c7', speckle('#d6c3a5', ['#c8b393'], 200, [12, 12], 3));
  const tiles = canvasTexture(128, 128, (c) => { c.fillStyle = '#e0f2fe'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#bae6fd'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, 128); c.moveTo(0, i * 32); c.lineTo(128, i * 32); c.stroke(); } }, [8, 2]);
  mesh(new THREE.PlaneGeometry(10, 1.2), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.4 }), 0, 1.5, -4.38, group).castShadow = false;
  mesh(rbox(10, 0.9, 0.8, 0.03), std('#f8fafc', 0.6), 0, 0.45, -3.95, group);
  mesh(rbox(10.1, 0.06, 0.85, 0.02), std('#6b7280', 0.3, 0.4), 0, 0.92, -3.95, group);
  for (let i = 0; i < 5; i++) mesh(rbox(1.8, 0.9, 0.5, 0.03), std('#fde68a', 0.6), -4 + i * 2, 2.6, -4.15, group);
  mesh(rbox(1.0, 0.1, 0.6, 0.02), std('#111', 0.3, 0.5), -1.5, 0.98, -3.95, group);
  mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.3, 20), std('#9ca3af', 0.25, 0.9), -1.7, 1.18, -3.95, group);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), std('#111', 0.4, 0.6), -1.2, 1.05, -3.95, group);
  mesh(rbox(1.1, 2.4, 0.9, 0.08), std('#e5e7eb', 0.3, 0.3), 5.6, 1.2, -3.8, group);
  windowPane(group, 2.4, 2.0, -4.38);
  indoorLight(group);
  return { group, sky: skyTexture('#fef3c7', '#fef3c7'), fog: null, reflections: 0.35, update: () => undefined };
}

function living(): StageSet {
  const group = new THREE.Group();
  const planks = canvasTexture(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#a16207' : '#92400e'; c.fillRect(0, i * 32, 256, 32); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0, i * 32, 256, 2); } }, [8, 8]);
  room(group, '#fde2e4', planks);
  const rug = mesh(new THREE.CircleGeometry(2.6, 40), std('#be123c', 0.95), 0, 0.01, -0.6, group);
  rug.rotation.x = -Math.PI / 2;
  rug.scale.x = 1.5;
  rug.castShadow = false;
  const sofa = new THREE.Group();
  sofa.position.set(0, 0, -3.6);
  group.add(sofa);
  mesh(rbox(4.2, 0.5, 1.0, 0.15), std('#0f766e', 0.8), 0, 0.45, 0, sofa);
  mesh(rbox(4.2, 0.9, 0.3, 0.15), std('#0f766e', 0.8), 0, 0.95, -0.4, sofa);
  for (const x of [-2.1, 2.1]) mesh(rbox(0.3, 0.7, 1.0, 0.12), std('#115e59', 0.8), x, 0.65, 0, sofa);
  for (const x of [-1.2, 1.2]) mesh(rbox(0.6, 0.5, 0.2, 0.1), std('#fbbf24', 0.9), x, 0.95, -0.15, sofa);
  mesh(rbox(1.6, 0.4, 0.7, 0.05), std('#78350f', 0.5), 0, 0.2, -2.3, group);
  mesh(rbox(2.4, 0.5, 0.5, 0.04), std('#44403c', 0.6), -5.0, 0.25, -4.0, group);
  mesh(rbox(2.0, 1.15, 0.08, 0.03), std('#0b0b0b', 0.2, 0.3), -5.0, 1.3, -4.15, group);
  mesh(new THREE.PlaneGeometry(1.85, 1.0), glow('#1e40af'), -5.0, 1.3, -4.1, group);
  for (const x of [-1.6, 1.6]) {
    mesh(rbox(0.8, 0.6, 0.05, 0.02), std('#78350f', 0.5), x, 2.8, -4.38, group);
    mesh(new THREE.PlaneGeometry(0.65, 0.45), std(x < 0 ? '#93c5fd' : '#fca5a5', 0.6), x, 2.8, -4.35, group);
  }
  windowPane(group, 4.8, 2.2, -4.38);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), std('#111', 0.4, 0.6), 6.4, 0.8, -3.6, group);
  mesh(new THREE.ConeGeometry(0.35, 0.4, 20, 1, true), std('#fef3c7', 0.7), 6.4, 1.7, -3.6, group);
  indoorLight(group);
  return { group, sky: skyTexture('#fde2e4', '#fde2e4'), fog: null, reflections: 0.3, update: () => undefined };
}

function classroom(): StageSet {
  const group = new THREE.Group();
  room(group, '#e0f2fe', speckle('#cbd5e1', ['#b6c2d1'], 200, [12, 12], 3));
  mesh(rbox(6, 2.2, 0.08, 0.03), std('#78350f', 0.6), 0, 2.4, -4.38, group);
  const board = canvasTexture(512, 192, (c) => { c.fillStyle = '#14532d'; c.fillRect(0, 0, 512, 192); c.fillStyle = '#f8fafc'; c.font = 'bold 60px "Segoe UI", sans-serif'; c.fillText('A B C   1 2 3', 40, 90); c.font = '36px "Nirmala UI", sans-serif'; c.fillText('आज का पाठ', 40, 160); });
  mesh(new THREE.PlaneGeometry(5.7, 1.95), new THREE.MeshStandardMaterial({ map: board, roughness: 0.9 }), 0, 2.4, -4.32, group).castShadow = false;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    const x = -5.4 + i * 3.6;
    const z = -2.6 - row * 1.1;
    mesh(rbox(1.2, 0.06, 0.6, 0.02), std('#b45309', 0.6), x, 0.75, z, group);
    for (const dx of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), std('#374151', 0.6), x + dx, 0.37, z, group);
  }
  mesh(rbox(1.8, 0.85, 0.8, 0.04), std('#92400e', 0.6), 5.4, 0.43, -3.6, group);
  mesh(new THREE.SphereGeometry(0.22, 24, 16), std('#2563eb', 0.5), 5.0, 1.1, -3.6, group);
  windowPane(group, -5.5, 2.4, -4.38, 1.6, 1.3);
  indoorLight(group);
  return { group, sky: skyTexture('#e0f2fe', '#e0f2fe'), fog: null, reflections: 0.25, update: () => undefined };
}

function office(): StageSet {
  const group = new THREE.Group();
  room(group, '#e5e7eb', speckle('#94a3b8', ['#8796ab'], 300, [12, 12], 3));
  for (const x of [-4.5, 0, 4.5]) {
    mesh(rbox(2.2, 0.06, 0.9, 0.02), std('#f8fafc', 0.4), x, 0.75, -3.5, group);
    for (const dx of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, 0.75, 0.8), std('#6b7280', 0.5, 0.4), x + dx, 0.37, -3.5, group);
    mesh(rbox(0.9, 0.55, 0.05, 0.02), std('#111', 0.3), x, 1.15, -3.75, group);
    mesh(new THREE.PlaneGeometry(0.82, 0.47), glow('#38bdf8'), x, 1.15, -3.72, group);
    mesh(rbox(0.55, 0.06, 0.2, 0.02), std('#1f2937', 0.5), x, 0.8, -3.35, group);
  }
  mesh(rbox(0.9, 1.6, 0.6, 0.03), std('#9ca3af', 0.5, 0.5), 7.2, 0.8, -3.9, group);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 32), std('#ffffff', 0.5), -2.2, 3.4, -4.35, group).rotation.x = Math.PI / 2;
  windowPane(group, 2.4, 2.6, -4.38, 3, 1.4);
  indoorLight(group, '#f8fafc');
  return { group, sky: skyTexture('#e5e7eb', '#e5e7eb'), fog: null, reflections: 0.35, update: () => undefined };
}

function park(night: boolean): StageSet {
  const group = new THREE.Group();
  const r = rng(81);
  ground(group, speckle('#5aa53f', ['#6bb54d', '#4b9435'], 1400, [40, 40], 9));
  const path = mesh(new THREE.PlaneGeometry(60, 2.2), std('#d6c3a5', 0.95), 0, 0.01, 1.4, group);
  path.rotation.x = -Math.PI / 2;
  path.castShadow = false;
  forest(group, r, 50, -5);
  for (let i = 0; i < 14; i++) bush(group, r, (r() - 0.5) * 30, -3.4 - r() * 3, 0.8);
  const bench = new THREE.Group();
  bench.position.set(-4.8, 0, -2.6);
  group.add(bench);
  for (let i = 0; i < 3; i++) mesh(rbox(2.2, 0.06, 0.16, 0.02), std('#92400e', 0.7), 0, 0.5, -0.2 + i * 0.18, bench);
  for (let i = 0; i < 2; i++) mesh(rbox(2.2, 0.06, 0.16, 0.02), std('#92400e', 0.7), 0, 0.75 + i * 0.2, -0.32, bench);
  for (const x of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.5, 0.5), std('#1f2937', 0.5, 0.5), x, 0.25, 0, bench);
  const slide = new THREE.Group();
  slide.position.set(5.2, 0, -3.2);
  group.add(slide);
  const ramp = mesh(rbox(0.7, 0.05, 3.0, 0.02), std('#f59e0b', 0.4), 0, 1.0, 0.6, slide);
  ramp.rotation.x = 0.6;
  mesh(rbox(0.8, 0.08, 0.8, 0.02), std('#dc2626', 0.5), 0, 1.9, -0.9, slide);
  for (const x of [-0.35, 0.35]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), std('#2563eb', 0.4, 0.4), x, 0.95, -1.2, slide);
  for (let i = 0; i < 30; i++) mesh(new THREE.SphereGeometry(0.06, 8, 6), std(['#f43f5e', '#facc15', '#a855f7', '#ffffff'][i % 4], 0.5), (r() - 0.5) * 16, 0.12, -2.0 - r() * 1.5, group);
  lamp(group, 2.2, -2.2, night);
  if (night) moon(group, r); else sun(group);
  return { group, ...outdoor(night), reflections: 0.15, update: () => undefined };
}

function studio(): StageSet {
  const group = new THREE.Group();
  const f = mesh(new THREE.PlaneGeometry(60, 30), std('#e8eef7', 0.8), 0, 0, 0, group);
  f.rotation.x = -Math.PI / 2;
  f.castShadow = false;
  const wall = mesh(new THREE.CylinderGeometry(14, 14, 12, 48, 1, true, Math.PI * 0.75, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#dbe4f0', roughness: 0.9, side: THREE.BackSide }), 0, 6, 6, group);
  wall.castShadow = false;
  indoorLight(group, '#ffffff', 1.1);
  return { group, sky: skyTexture('#dbe4f0', '#e8eef7'), fog: null, reflections: 0.4, update: () => undefined };
}

export function buildSet(kind: PlaceKind3D | null, night: boolean): StageSet {
  switch (kind) {
    case 'campfire': return campfire(true);
    case 'road': return forestRoad(night);
    case 'checkpost': return checkpost(night);
    case 'street': return street(night);
    case 'party': return party();
    case 'showroom': return showroom();
    case 'jungle': return jungle(night);
    case 'kitchen': return kitchen();
    case 'living': return living();
    case 'classroom': return classroom();
    case 'office': return office();
    case 'park': return park(night);
    default: return studio();
  }
}
