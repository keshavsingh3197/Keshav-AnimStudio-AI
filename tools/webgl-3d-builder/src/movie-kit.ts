/**
 * Shared pieces for the 3D movie stage: cached materials, meshes that cast and take shadows, seeded
 * randomness and the canvas-painted textures (ground, signs, sky) the sets are dressed with.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** A plain lit material, shared by every mesh with the same look. */
export function std(color: string | number, roughness = 0.65, metalness = 0, emissive?: string, emissiveIntensity = 1): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${emissiveIntensity}`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = emissiveIntensity; }
    materials.set(key, m);
  }
  return m;
}

/** See-through glass: windscreens, cockpit bubbles, shop fronts. */
export function glass(color = '#9cc9f0', opacity = 0.35): THREE.MeshStandardMaterial {
  const key = `glass|${color}|${opacity}`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.3, transparent: true, opacity, depthWrite: false });
    materials.set(key, m);
  }
  return m;
}

/** Something that glows by itself (bulbs, flames, headlights): not lit, not shaded. */
export function glow(color: string, opacity = 1, additive = false): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1 || additive, opacity, depthWrite: !additive,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
  });
}

/** A mesh added to `parent` at (x, y, z), casting and taking shadows. */
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: '#0b0f19', side: THREE.BackSide });

/**
 * Blender Solidify-style Inverted-Hull Cartoon Ink Outline: clones opaque solid meshes in `root`
 * as a slightly expanded BackSide dark ink shell so 3D characters pop like stylized 3D cartoons.
 */
export function addToonOutline(root: THREE.Object3D, thickness = 1.045): void {
  const targets: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData['isOutline'] || !o.castShadow) return;
    const mat = o.material;
    if (mat instanceof THREE.MeshBasicMaterial) return; // skip glowing eyes/muzzle/sparks/drops
    if (mat instanceof THREE.MeshStandardMaterial && mat.transparent) return; // skip glass/smoke/blush
    // Skip very small facial detail meshes (tiny teeth, nostrils, eyelids, buttons)
    o.geometry.computeBoundingSphere();
    if (!o.geometry.boundingSphere || o.geometry.boundingSphere.radius < 0.055) return;
    targets.push(o);
  });
  for (const m of targets) {
    const shell = new THREE.Mesh(m.geometry, OUTLINE_MAT);
    shell.userData['isOutline'] = true;
    shell.scale.setScalar(thickness);
    shell.castShadow = false;
    shell.receiveShadow = false;
    m.add(shell);
  }
}

export function rbox(w: number, h: number, d: number, r = 0.05, seg = 3): THREE.BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
}

/** A small seeded random generator, so a set looks the same every time it is built. */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** A ground texture: a base colour with seeded flecks (grass, dirt, asphalt, stone). */
export function speckle(base: string, flecks: readonly string[], count: number, repeat: [number, number], seed = 7, size = 256, fleck = 3): THREE.CanvasTexture {
  return canvasTexture(size, size, (c) => {
    const r = rng(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, size, size);
    for (let i = 0; i < count; i++) {
      c.fillStyle = flecks[i % flecks.length];
      c.globalAlpha = 0.35 + r() * 0.5;
      c.beginPath();
      c.ellipse(r() * size, r() * size, fleck * (0.4 + r()), fleck * (0.3 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }, repeat);
}

/** A painted sign: text on a coloured board. */
export function signTexture(text: string, bg: string, fg: string, w = 512, h = 128, font = 'bold 72px "Nirmala UI", "Segoe UI", sans-serif'): THREE.CanvasTexture {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,0.25)';
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = fg;
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4, w - 30);
  });
}

/** A sky from top colour to horizon colour. */
export function skyTexture(top: string, horizon: string): THREE.CanvasTexture {
  return canvasTexture(4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(1, horizon);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
  });
}

/** A flat sign board in the set. */
export function sign(text: string, bg: string, fg: string, w: number, h: number, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): THREE.Mesh {
  const tex = signTexture(text, bg, fg, 512, Math.round((512 * h) / w));
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), x, y, z, parent);
  m.rotation.y = ry;
  m.castShadow = false;
  return m;
}

/** Frees every geometry, material and texture under an object. */
export function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if ([...materials.values()].includes(x as THREE.MeshStandardMaterial)) continue;
      for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
      x.dispose();
    }
  });
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
