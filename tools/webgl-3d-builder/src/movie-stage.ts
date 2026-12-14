/**
 * The Live 2D movie page's real 3D mode ([STYLE]: 3D): each frame of the script, rendered with
 * WebGL as a lit 3D set with modelled cartoon people and vehicles. The page draws its captions,
 * sound pop-ups and trailer looks over this picture, so everything else about the movie stays the
 * same. Built into frontend/src/app/features/story-agent/movie-3d-stage.js by `npm run build:movie`.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ActorRig, SHOTS_PER_SECOND, buildActor, poseActor } from './movie-actors';
import { clamp, disposeTree, lerp } from './movie-kit';
import { PlaceKind3D, StageSet, buildSet } from './movie-sets';
import { VehicleKind, VehicleRig, buildVehicle } from './movie-vehicles';
import { MovieGunShot, createMovieVfx } from './vfx';

export type { PlaceKind3D } from './movie-sets';
export type { VehicleKind } from './movie-vehicles';

export interface Actor3D {
  /** Stays the same for one character all movie long. */
  readonly key: string;
  readonly role: string;
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly bottom: string;
  readonly extras: readonly string[];
  readonly seed: number;
  /** The vest or chest seen in an open shirt. */
  readonly inner?: string;
  /** Where they stand, 0 (left edge) to 1 (right edge). */
  readonly x: number;
  /** 0.8-1.2: their size. */
  readonly size: number;
  readonly speaking: boolean;
  readonly mouth: number;
  readonly emotion: string;
  readonly gesture: string;
  readonly progress: number;
  readonly amount: number;
  readonly vehicle: VehicleKind | null;
  /** How far a stunt has carried them across, as a share of the frame's width. */
  readonly travel: number;
  /** How high a jump or a helicopter has lifted them, in their own heights. */
  readonly lift: number;
  /** -1 going left, 1 going right. */
  readonly direction: number;
  /** A tumble's or a dodge's lean, radians. */
  readonly tilt: number;
  /** Where whoever they look at stands (0-1), else null. */
  readonly lookAt: number | null;
  /** True when the actor is seated on a wooden camp chair for this frame/scene. */
  readonly onChair?: boolean;
  /** Optional Blender-exported .glb/.gltf model URL to render instead of the built-in procedural rig. */
  readonly modelUrl?: string;
}

export interface Camera3D {
  readonly mode: 'auto' | 'still' | 'push' | 'turn' | 'chase' | 'low' | 'crane' | 'whip' | 'top';
  /** How far through the scene, 0-1 (push and turn). */
  readonly progress: number;
  /** 1 is the wide shot; a punch-in or meme zoom goes in on `focus`'s face. */
  readonly zoom: number;
  /** The x (0-1) of whoever the camera is on, else null. */
  readonly focus: number | null;
}

export interface Frame3D {
  readonly place: PlaceKind3D | null;
  readonly night: boolean;
  /** Seconds into the scene. */
  readonly t: number;
  /** Changes when the scene changes, so the camera cuts instead of gliding. */
  readonly shot: string;
  readonly actors: readonly Actor3D[];
  readonly camera: Camera3D;
}

export interface Movie3DStage {
  render(frame: Frame3D): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/** World metres across the stage strip the 2D page's 0-1 positions map onto. */
const STAGE_WIDTH = 7;

/**
 * Action gestures the camera punches in on, ranked: when two people act at once the camera goes to
 * the higher one (checking a revolver beats someone sipping in the background).
 */
const ACTION_RANK: Readonly<Record<string, number>> = {
  'check-gun': 7, 'shoot-gun': 6, 'throw-bottle': 5, 'aim-gun': 4, 'blood-hand': 4,
  'take-bottle': 3, 'drink': 2, 'beard-swipe': 1,
};

/** Where a forearm's hand sits in the forearm's own space (movie-actors.ts builds it there). */
const HAND_IN_FOREARM = new THREE.Vector3(0, -0.29, 0.01);

interface Cast {
  rig: ActorRig;
  vehicle: VehicleRig | null;
  vehicleKind: VehicleKind | null;
  look: string;
}

export function createMovie3DStage(canvas: HTMLCanvasElement, width: number, height: number): Movie3DStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 300);
  let aspect = width / height;
  const sets = new Map<string, StageSet>();
  let current: StageSet | null = null;
  const cast = new Map<string, Cast>();
  const castGroup = new THREE.Group();
  scene.add(castGroup);
  // Three-point studio rim backlight so characters pop cleanly against dark night/campfire backgrounds!
  const rimLight = new THREE.DirectionalLight('#bae6fd', 1.35);
  rimLight.position.set(0, 5.5, -6.5);
  scene.add(rimLight);
  // Optional Blender .glb/.gltf custom character loader cache.
  const gltfLoader = new GLTFLoader();
  const gltfCache = new Map<string, THREE.Group>();
  // 3D particle spray for tire water-splashes / road dust & running footstep dust puffs.
  const SPRAY_COUNT = 96;
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPRAY_COUNT * 3), 3));
  const sprayMat = new THREE.PointsMaterial({ color: '#dbeafe', size: 0.2, transparent: true, opacity: 0.72, depthWrite: false });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  scene.add(sprayPoints);
  // Gunshot smoke, sparks and muzzle light; bottle-smash glitter, liquor splash and fire flares.
  const vfx = createMovieVfx(scene);
  let last = { t: -1, shot: '', pos: new THREE.Vector3(), look: new THREE.Vector3(), roll: 0, scroll: 0 };

  const setFor = (place: PlaceKind3D | null, night: boolean): StageSet => {
    const key = `${place ?? 'studio'}|${night}`;
    let s = sets.get(key);
    if (!s) {
      s = buildSet(place, night);
      sets.set(key, s);
    }
    return s;
  };

  const castFor = (a: Actor3D): Cast => {
    // A changed look (in the character editor, or a new script) builds the person again.
    const look = [a.role, a.skin, a.hair, a.top, a.bottom, a.inner ?? '', a.extras.join(','), a.seed].join('|');
    let c = cast.get(a.key);
    if (c && c.look !== look) {
      castGroup.remove(c.rig.root);
      disposeTree(c.rig.root);
      if (c.vehicle) { castGroup.remove(c.vehicle.group); disposeTree(c.vehicle.group); }
      cast.delete(a.key);
      c = undefined;
    }
    if (!c) {
      const rig = buildActor({ role: a.role, skin: a.skin, hair: a.hair, top: a.top, bottom: a.bottom, extras: a.extras, seed: a.seed, inner: a.inner });
      if (a.modelUrl) {
        const cached = gltfCache.get(a.modelUrl);
        if (cached) {
          rig.body.visible = false;
          rig.root.add(cached.clone(true));
        } else {
          gltfLoader.load(a.modelUrl, (gltf) => {
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const h = Math.max(0.01, box.max.y - box.min.y);
            const norm = new THREE.Group();
            gltf.scene.scale.setScalar(rig.height / h);
            gltf.scene.position.y = -box.min.y * (rig.height / h);
            norm.add(gltf.scene);
            gltfCache.set(a.modelUrl!, norm);
            rig.body.visible = false;
            rig.root.add(norm.clone(true));
          }, undefined, () => { /* keep procedural rig on load error */ });
        }
      }
      castGroup.add(rig.root);
      c = { rig, vehicle: null, vehicleKind: null, look };
      cast.set(a.key, c);
    }
    if (c.vehicleKind !== a.vehicle) {
      if (c.vehicle) { castGroup.remove(c.vehicle.group); disposeTree(c.vehicle.group); }
      const vehColor = a.vehicle === 'car' ? '#f97316' : a.vehicle === 'jeep' ? '#f8fafc' : a.vehicle === 'truck' ? '#2563eb' : '#dc2626';
      c.vehicle = a.vehicle ? buildVehicle(a.vehicle, vehColor) : null;
      c.vehicleKind = a.vehicle;
      if (c.vehicle) castGroup.add(c.vehicle.group);
    }
    return c;
  };

  const worldX = (x: number) => (clamp(x, 0, 1) - 0.5) * STAGE_WIDTH * Math.min(1.15, aspect / 1.6);

  return {
    render(frame: Frame3D): void {
      const set = setFor(frame.place, frame.night);
      if (current !== set) {
        if (current) scene.remove(current.group);
        scene.add(set.group);
        current = set;
        scene.background = set.sky;
        scene.fog = set.fog;
        scene.environmentIntensity = set.reflections;
      }
      const jump = frame.shot !== last.shot || frame.t < last.t || frame.t - last.t > 0.5;
      const dt = jump ? 0 : Math.max(0, frame.t - last.t);

      // Detect moving ground vehicles so the road, trees, mileposts & hills scroll past continuously.
      const groundDriver = frame.actors.find((a) => a.vehicle && a.vehicle !== 'helicopter');
      const groundMoving = !!groundDriver && (groundDriver.amount > 0.02 || frame.camera.mode === 'chase' || frame.camera.mode === 'low' || frame.place === 'road');
      const roadSpeed = groundMoving
        ? (groundDriver!.vehicle === 'bicycle' ? 6.5 : groundDriver!.vehicle === 'truck' ? 12.5 : 15.0) * (groundDriver!.direction >= 0 ? 1 : -1)
        : 0;
      const worldScroll = jump ? (groundMoving ? frame.t * roadSpeed : 0) : last.scroll + roadSpeed * dt;
      const hillSlope = groundMoving
        ? Math.sin(worldScroll * 0.055) * 0.075 + (frame.camera.mode === 'low' ? 0.04 : 0)
        : 0;
      set.update(frame.t, worldScroll, hillSlope);

      const seen = new Set<string>();
      const heads = new Map<string, THREE.Vector3>();
      // Compute guaranteed non-overlapping highway spacing & lane offsets for all ground vehicles in this frame.
      const vehPos = new Map<string, { x: number; z: number }>();
      const groundVehActors = frame.actors.filter((a) => a.vehicle && a.vehicle !== 'helicopter');
      if (groundVehActors.length > 0) {
        const halfLen = (v: VehicleKind | null) => v === 'truck' ? 3.2 : v === 'car' || v === 'jeep' ? 2.3 : 1.3;
        const sorted = [...groundVehActors].sort((a, b) => a.x - b.x);
        const xs = sorted.map((a) =>
          groundMoving
            ? worldX(a.x) * 0.85 + a.travel * 1.45 + Math.sin(frame.t * 1.3 + a.seed) * 0.2
            : worldX(a.x) + a.travel * STAGE_WIDTH,
        );
        for (let i = 1; i < sorted.length; i++) {
          const minGap = halfLen(sorted[i - 1].vehicle) + halfLen(sorted[i].vehicle) + 1.1;
          if (xs[i] - xs[i - 1] < minGap) xs[i] = xs[i - 1] + minGap;
        }
        // Re-center the convoy so it stays cleanly framed on camera.
        const mid = (xs[0] + xs[xs.length - 1]) * 0.5;
        const shift = sorted.length > 1 ? -mid : 0;
        sorted.forEach((a, i) => {
          const laneZ = sorted.length === 1
            ? (a.vehicle === 'truck' ? -0.5 : 0)
            : (i % 2 === 0 ? -1.05 : 1.1);
          vehPos.set(a.key, { x: xs[i] + shift, z: laneZ });
        });
      }
      for (const a of frame.actors) {
        seen.add(a.key);
        const c = castFor(a);
        const rig = c.rig;
        rig.root.visible = true;
        const size = rig.scale * clamp(a.size, 0.6, 1.4);
        rig.root.scale.setScalar(size);
        const dir = a.direction >= 0 ? 1 : -1;
        const vp = vehPos.get(a.key);
        const x = vp ? vp.x : worldX(a.x) + a.travel * STAGE_WIDTH;
        const vehZ = vp ? vp.z : 0;
        let turn = 0;
        if (a.lookAt !== null) turn = clamp(Math.atan2(worldX(a.lookAt) - x, 3.2) * 0.9, -0.75, 0.75);
        else turn = clamp(-x * 0.04, -0.2, 0.2);
        if (c.vehicle) {
          const v = c.vehicle;
          const heli = v.kind === 'helicopter';
          const lift = heli ? Math.max(0, a.lift) * 9 : 0;
          const bumpY = !heli && groundMoving
            ? Math.sin(frame.t * 15 + a.seed) * 0.032 + Math.sin(frame.t * 29) * 0.014
            : 0;
          const roadPitch = !heli && groundMoving
            ? hillSlope * dir + Math.sin(frame.t * 11 + a.seed) * 0.016
            : 0;
          v.group.visible = true;
          v.group.position.set(x, lift + Math.max(0, bumpY), heli ? 0 : vehZ);
          v.group.rotation.set(0, dir > 0 ? 0 : Math.PI, heli ? -0.12 * a.tilt * 4 : roadPitch);
          v.group.scale.setScalar(a.vehicle === 'truck' ? 0.85 : 1);
          v.update(frame.t, groundMoving ? 14 : (a.amount > 0.05 && a.amount < 0.98 ? 9 : 3));
          // The driver sits in the seat, facing the way the vehicle goes, head turned to the camera.
          v.group.updateMatrixWorld(true);
          const seat = v.seat.clone().applyMatrix4(v.group.matrixWorld);
          rig.root.position.set(seat.x, seat.y - 0.86 * size, seat.z);
          rig.root.rotation.set(v.group.rotation.z * 0.5, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
          poseActor(rig, { speaking: a.speaking, mouth: a.mouth, emotion: a.emotion, gesture: 'none', progress: a.progress, amount: 0, side: dir, seated: true }, frame.t, -dir * 1.0, heli);
        } else {
          const running = a.gesture === 'run';
          const jump = a.gesture === 'jump' ? Math.max(0, a.lift) * rig.height * size : 0;
          const onChair = !!a.onChair || a.gesture === 'sit' || a.gesture === 'drink' || a.gesture === 'throw-bottle' || a.gesture === 'take-bottle';
          rig.root.position.set(x, jump, 0);
          // Three-quarter angle when seated on a chair so the chair backrest, armrests & bent knees are clearly visible!
          const chairTurn = x < 0 ? 0.56 : x > 0 ? -0.56 : 0.35;
          const face = running ? dir * (Math.PI / 2) * 0.85 * clamp(a.amount * 3, 0, 1) : onChair ? chairTurn : turn;
          rig.root.rotation.set(0, face, a.gesture === 'tumble' ? dir * Math.PI * 2 * a.progress : a.tilt * 0.4);
          if (a.gesture === 'tumble') rig.root.position.y += Math.sin(Math.PI * a.progress) * 0.5;
          poseActor(rig, { speaking: a.speaking, mouth: a.mouth, emotion: a.emotion, gesture: a.gesture, progress: a.progress, amount: a.amount, side: a.lookAt !== null ? Math.sign(worldX(a.lookAt) - x) || 1 : x > 0 ? -1 : 1, seated: false, onChair }, frame.t, running ? 0 : turn * 0.35);
        }
        rig.root.updateMatrixWorld(true);
        heads.set(a.key, rig.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.24 * size, 0)));
      }
      for (const [key, c] of cast) {
        if (seen.has(key)) continue;
        c.rig.root.visible = false;
        if (c.vehicle) c.vehicle.group.visible = false;
      }

      // Emit 3D tire water-splash / spray behind moving vehicles, or dust puffs behind running characters.
      const runner = !groundMoving ? frame.actors.find((a) => a.gesture === 'run' && a.amount > 0.05) : null;
      const sprayActive = groundMoving || !!runner;
      sprayPoints.visible = sprayActive;
      if (sprayActive) {
        const spPos = sprayGeo.getAttribute('position') as THREE.BufferAttribute;
        sprayMat.color.set(groundMoving ? (frame.night ? '#bae6fd' : '#e0f2fe') : '#d6c3a5');
        sprayMat.size = groundMoving ? 0.22 : 0.16;
        const originC = groundMoving ? cast.get(groundDriver!.key) : cast.get(runner!.key);
        const ox = groundMoving ? (originC?.vehicle?.group.position.x ?? 0) : (originC?.rig.root.position.x ?? 0);
        const oz = groundMoving ? (originC?.vehicle?.group.position.z ?? 0) : (originC?.rig.root.position.z ?? 0);
        const sdir = (groundMoving ? groundDriver!.direction : runner!.direction) >= 0 ? 1 : -1;
        const rearX = groundMoving ? ox - sdir * (groundDriver!.vehicle === 'truck' ? 2.2 : 1.35) : ox - sdir * 0.25;
        for (let i = 0; i < SPRAY_COUNT; i++) {
          const life = (frame.t * (groundMoving ? 2.4 : 1.9) + i / SPRAY_COUNT) % 1;
          const sideSign = i % 2 === 0 ? 1 : -1;
          const spreadZ = groundMoving
            ? sideSign * (0.75 + life * 0.95 + Math.sin(i * 7.1) * 0.18)
            : (Math.sin(i * 11.3) * 0.35 * (0.4 + life));
          const trailX = rearX - sdir * (life * (groundMoving ? 3.8 : 1.6) + (i % 5) * 0.12);
          // Parabolic water-split arc up from the tire then falling back to the asphalt.
          const arcY = Math.max(0.05, Math.sin(life * Math.PI) * (groundMoving ? 1.15 : 0.62) + (i % 3) * 0.06);
          spPos.setXYZ(i, trailX, arcY, oz + spreadZ);
        }
        spPos.needsUpdate = true;
      }

      // Action effects, keyed off what each person's gesture is doing this frame: the revolver fires
      // on the rig's 3.5-a-second scene clock (flash for the first 45% of each cycle), a thrown bottle
      // flies at progress 0.42-0.82 and shatters from 0.8, and a revolver being checked glints.
      const guns: MovieGunShot[] = [];
      const smashes: { key: string; pos: THREE.Vector3 }[] = [];
      const glints: THREE.Vector3[] = [];
      let flyingBottle: THREE.Vector3 | null = null;
      let smashAt: THREE.Vector3 | null = null;
      let snapShake = 0;
      for (const a of frame.actors) {
        const c = cast.get(a.key);
        if (!c || c.vehicle || a.amount <= 0.05) continue;
        const rig = c.rig;
        if (a.gesture === 'shoot-gun') {
          const cycle = frame.t * SHOTS_PER_SECOND;
          if (cycle - Math.floor(cycle) < 0.45) {
            const shot = Math.floor(cycle);
            const pos = rig.muzzleFlash ? rig.muzzleFlash.getWorldPosition(new THREE.Vector3()) : rig.armR.b.localToWorld(HAND_IN_FOREARM.clone());
            // The flash group's +Z runs down the barrel; without a gun model, fire the way they face.
            const dir = rig.muzzleFlash
              ? rig.muzzleFlash.getWorldDirection(new THREE.Vector3())
              : new THREE.Vector3(Math.sin(rig.root.rotation.y), 0, Math.cos(rig.root.rotation.y));
            guns.push({ key: a.key, shot, shotT: shot / SHOTS_PER_SECOND, pos, dir });
          }
        } else if (a.gesture === 'throw-bottle') {
          if (rig.thrownBottle?.visible) flyingBottle = rig.thrownBottle.getWorldPosition(new THREE.Vector3());
          if (a.progress >= 0.8 && a.progress <= 0.99) {
            // The rig places its shards where the bottle lands; drop the burst to just above the ground.
            const pos = rig.bottleShards ? rig.bottleShards.getWorldPosition(new THREE.Vector3()) : rig.root.localToWorld(new THREE.Vector3(0.95, 0.28, 3.05));
            pos.y = Math.max(0.12, Math.min(pos.y, 0.6));
            smashes.push({ key: a.key, pos });
            smashAt = pos;
          }
        } else if (a.gesture === 'check-gun') {
          glints.push(rig.armR.b.localToWorld(HAND_IN_FOREARM.clone()));
          // The rig flicks the cylinder shut at 0.8-0.87 of the beat: a small jolt sells the snap.
          snapShake = Math.max(snapShake, 0.45 * Math.sin(clamp((a.progress - 0.8) / 0.07, 0, 1) * Math.PI));
        }
      }
      const fireAt = set.fire ?? null;
      const fx = vfx.update({ t: frame.t, jump, guns, smashes, glints, fire: fireAt });
      set.flare?.(fx.flare);

      // The camera.
      const wide = aspect >= 1;
      camera.fov = wide ? 30 : 52;
      // Close enough to frame whoever is on stage (and where a vehicle has driven to), like a medium shot.
      const xs = [...heads.values()].map((h) => h.x);
      for (const c of cast.values()) {
        if (!c.vehicle || !c.vehicle.group.visible) continue;
        const half = c.vehicle.kind === 'truck' ? 3.4 : c.vehicle.kind === 'helicopter' ? 4.2 : c.vehicle.kind === 'jeep' || c.vehicle.kind === 'car' ? 2.4 : 1.1;
        xs.push(c.vehicle.group.position.x - half, c.vehicle.group.position.x + half);
      }
      const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      const middle = xs.length ? (Math.max(...xs) + Math.min(...xs)) / 2 : 0;
      const halfFov = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect);
      const D = clamp((spread + 3.2) / 2 / Math.tan(halfFov), 5.2, 16);
      const cam = frame.camera;
      const focusActor = cam.focus !== null ? frame.actors.reduce<Actor3D | null>((b, a) => (!b || Math.abs(a.x - cam.focus!) < Math.abs(b.x - cam.focus!) ? a : b), null) : null;
      const focusHead = focusActor ? heads.get(focusActor.key) ?? null : null;
      const driver = frame.actors.find((a) => a.vehicle && a.amount > 0.02);
      const follow = driver ? heads.get(driver.key)!.x * 0.6 + middle * 0.4 : middle * 0.7 + (focusHead ? focusHead.x * 0.3 : 0);
      const pos = new THREE.Vector3();
      const look = new THREE.Vector3(follow, 1.2, 0);
      const t = frame.t;
      const vehDir = groundDriver ? (groundDriver.direction >= 0 ? 1 : -1) : 1;
      let roll = 0;

      if (cam.zoom > 1.02 && focusHead) {
        const dist = D / Math.pow(cam.zoom, 1.7);
        look.copy(focusHead).add(new THREE.Vector3(0, -0.08, 0));
        pos.set(focusHead.x + 0.15, focusHead.y + 0.05, focusHead.z + Math.max(1.4, dist));
      } else if (cam.mode === 'low') {
        // Low-angle front hero shot near asphalt looking up at oncoming truck/character as road climbs.
        const bump = groundMoving ? Math.sin(t * 17) * 0.035 : 0;
        pos.set(follow + vehDir * Math.min(4.6, D * 0.48), 0.78 + bump, Math.max(3.8, D * 0.68));
        look.set(follow - vehDir * 0.4, 1.55 + hillSlope * 3.5, -0.3);
        roll = vehDir * -0.035;
      } else if (cam.mode === 'top') {
        // High bird's-eye top-down aerial sweep left-to-right showing road, passing trees & multi-vehicle convoy.
        const p = clamp(cam.progress, 0, 1);
        const sweepX = follow + (p - 0.5) * 6.5 * vehDir;
        pos.set(sweepX, 9.8, 4.4);
        look.set(follow + (p - 0.5) * 2.0 * vehDir, 0.5, -0.3);
      } else if (cam.mode === 'crane') {
        // Dramatic crane sweep from high aerial angle down to hero eye level.
        const p = clamp(cam.progress, 0, 1);
        const sweepY = lerp(5.4, 1.55, Math.sin(p * Math.PI * 0.5));
        const angle = (p - 0.5) * 0.7;
        pos.set(follow + Math.sin(angle) * D * 0.85, sweepY, Math.cos(angle) * D * 0.92);
        look.set(follow, 1.25, -0.2);
      } else if (cam.mode === 'chase') {
        // Dynamic action chase cam: cycles low front-3/4, wide left-to-right convoy tracking, top-down aerial, and high crane.
        const phase = (t * 0.34) % 4;
        const bumpX = Math.sin(t * 19) * 0.04;
        const bumpY = Math.cos(t * 23) * 0.045;
        if (phase < 1.0) {
          pos.set(follow + vehDir * 4.4 + bumpX, 1.05 + bumpY, D * 0.72);
          look.set(follow, 1.4, -0.3);
          roll = vehDir * -0.045;
        } else if (phase < 2.0) {
          pos.set(follow - vehDir * 1.6 + bumpX, 1.85 + bumpY, D * 1.05);
          look.set(follow + vehDir * 0.6, 1.25, -0.2);
          roll = vehDir * 0.025;
        } else if (phase < 3.0) {
          pos.set(follow + Math.sin(t * 0.6) * 2.2, 8.8, 4.8);
          look.set(follow, 0.6, -0.3);
          roll = 0;
        } else {
          pos.set(follow + vehDir * 1.4 + bumpX, 3.8 + bumpY, D * 0.95);
          look.set(follow, 1.2, -0.3);
          roll = 0;
        }
      } else if (cam.mode === 'whip') {
        // Sharp comedy/action whip-pan onto the active speaker with punchy close framing.
        if (focusHead) {
          look.copy(focusHead).add(new THREE.Vector3(0, -0.08, 0));
          pos.set(focusHead.x + Math.sin(t * 1.4) * 0.25, focusHead.y + 0.08, Math.max(3.2, D * 0.62));
          roll = Math.sin(t * 3.1) * 0.018;
        } else {
          pos.set(follow, 1.55, D * 0.85);
        }
      } else if (cam.mode === 'push') {
        pos.set(follow, 1.55, D * (1 - 0.34 * clamp(cam.progress, 0, 1)));
      } else if (cam.mode === 'turn') {
        const a = (clamp(cam.progress, 0, 1) - 0.5) * 1.3;
        pos.set(follow + Math.sin(a) * D, 1.7, Math.cos(a) * D);
      } else if (cam.mode === 'still') {
        pos.set(middle, 1.55, D);
        look.set(middle, 1.2, 0);
      } else if (groundMoving) {
        // Smart 'auto' director for moving vehicles: cycles low front hero, wide convoy left-to-right, top-down aerial, and crane!
        const cycle = (t * 0.28) % 4;
        const bump = Math.sin(t * 18) * 0.032;
        if (cycle < 1.0) {
          pos.set(follow + vehDir * 3.8, 0.95 + bump, D * 0.74);
          look.set(follow, 1.45, -0.3);
          roll = vehDir * -0.03;
        } else if (cycle < 2.0) {
          pos.set(follow + Math.sin(t * 0.55) * 1.6, 1.85 + bump, D * 1.06);
          look.set(follow + vehDir * 0.5, 1.25, -0.2);
        } else if (cycle < 3.0) {
          pos.set(follow + Math.sin(t * 0.5) * 2.0, 8.6, 4.8);
          look.set(follow, 0.6, -0.3);
        } else {
          pos.set(follow + vehDir * 1.0, 3.8 + bump, D * 0.92);
          look.set(follow, 1.2, -0.3);
        }
      } else {
        // Expressive auto cam for dialogue/comedy: subtle push-in on emotional punchlines.
        const intense = focusActor && /^(angry|surprised|shocked|laughing|scared)$/i.test(focusActor.emotion);
        const zDist = D * (intense ? 0.76 : 1 - 0.08 * Math.sin(t * 0.09) ** 2);
        pos.set(follow + Math.sin(t * 0.18) * 0.55, 1.58 + Math.sin(t * 0.27) * 0.08, zDist);
        if (intense && focusHead) look.set(lerp(follow, focusHead.x, 0.45), lerp(1.2, focusHead.y, 0.35), 0);
      }
      // 'still' is the page's "camera moves off" and also how it holds the shot while you drag people
      // about, so it stays exactly where it is: no drift, no punch-ins, no shake.
      const moving = cam.mode !== 'still';
      // Slow dolly-in plus a gentle drift on the people shots, so even a talking scene never freezes.
      // The vehicle set pieces (chase, low, top, crane, moving auto) already sweep on their own.
      const peopleShot = moving && !groundMoving && cam.mode !== 'chase' && cam.mode !== 'top' && cam.mode !== 'crane' && cam.mode !== 'low';
      if (peopleShot) {
        const dolly = 1 - 0.08 * (1 - Math.exp(-t / 5));
        pos.sub(look).multiplyScalar(dolly).add(look);
        pos.x += Math.sin(t * 0.23 + 1.3) * 0.22;
        pos.y += Math.sin(t * 0.31) * 0.05;
      }

      // Punch in on whoever is doing something: a tight close-up of the hands checking a revolver,
      // over the shoulder down the barrel for a gunshot, the bottle at the lips for a drink, and a
      // whip up after a thrown bottle and down onto where it smashes. A meme zoom (cam.zoom) wins.
      let smoothRate = cam.mode === 'whip' ? 14 : cam.mode === 'chase' ? 8 : 4.5;
      const actor = peopleShot && !(cam.zoom > 1.02 && focusHead)
        ? frame.actors
          .filter((a) => !a.vehicle && a.amount > 0.05 && ACTION_RANK[a.gesture] !== undefined && heads.has(a.key))
          .sort((p, q) => ACTION_RANK[q.gesture] - ACTION_RANK[p.gesture] || q.amount - p.amount)[0]
        : undefined;
      if (actor) {
        const rig = cast.get(actor.key)!.rig;
        const head = heads.get(actor.key)!.clone().add(new THREE.Vector3(0, -0.18, 0));
        const hand = rig.armR.b.localToWorld(HAND_IN_FOREARM.clone());
        const aPos = new THREE.Vector3();
        const aLook = new THREE.Vector3();
        let aRoll = 0;
        let strength = 0.7;
        // Long lines (a 19-second drink) breathe in and out and orbit a little instead of parking.
        const breathe = 0.75 + 0.25 * Math.sin(t * 0.45);
        const orbit = Math.sin(t * 0.21) * 0.5;
        switch (actor.gesture) {
          case 'check-gun': {
            aLook.copy(hand).add(new THREE.Vector3(0, 0.02, 0));
            aPos.copy(hand).add(new THREE.Vector3(0.26 + orbit * 0.2, 0.16, 1.05));
            aRoll = 0.03;
            strength = 0.95;
            smoothRate = 6;
            break;
          }
          case 'shoot-gun':
          case 'aim-gun': {
            const muzzle = rig.muzzleFlash ? rig.muzzleFlash.getWorldPosition(new THREE.Vector3()) : hand;
            const aim = Math.sign(muzzle.x - head.x) || 1;
            aLook.lerpVectors(head, muzzle, 0.45);
            aPos.copy(aLook).add(new THREE.Vector3(-aim * 0.65, 0.12, Math.max(2.1, D * 0.42)));
            aRoll = aim * 0.04;
            strength = actor.gesture === 'shoot-gun' ? 0.8 : 0.7;
            break;
          }
          case 'throw-bottle': {
            if (smashAt) {
              aLook.copy(smashAt);
              aPos.copy(smashAt).add(new THREE.Vector3(0.45, 0.75, 2.6));
              smoothRate = 9;
            } else if (flyingBottle) {
              // Whip after the bottle as it soars, keeping the thrower in the corner of the frame.
              aLook.lerpVectors(head, flyingBottle, 0.75);
              aPos.lerpVectors(head, flyingBottle, 0.4).add(new THREE.Vector3(0, 0.35, 3.3));
              aRoll = Math.sign(flyingBottle.x - head.x) * 0.05;
              smoothRate = 10;
            } else {
              aLook.copy(head);
              aPos.copy(head).add(new THREE.Vector3(0.3, 0.05, 2.4));
            }
            strength = 0.85;
            break;
          }
          case 'blood-hand': {
            const left = rig.armL.b.localToWorld(HAND_IN_FOREARM.clone());
            aLook.lerpVectors(head, left, 0.4);
            aPos.copy(aLook).add(new THREE.Vector3(orbit * 0.4, 0.05, 2.0));
            strength = 0.75;
            break;
          }
          case 'beard-swipe': {
            aLook.copy(head);
            aPos.copy(head).add(new THREE.Vector3(0.2 + orbit * 0.4, 0.04, 1.8));
            strength = 0.65;
            break;
          }
          default: {
            // drink / take-bottle: the bottle at the lips, the camera slowly circling.
            aLook.copy(head).add(new THREE.Vector3(0, -0.04, 0));
            aPos.copy(head).add(new THREE.Vector3(orbit, 0.06, Math.max(1.9, D * 0.38)));
            strength = 0.62 * breathe;
            break;
          }
        }
        const pk = clamp(actor.amount * 1.6, 0, 1) * strength;
        pos.lerp(aPos, pk);
        look.lerp(aLook, pk);
        roll = lerp(roll, aRoll, pk);
      }

      if (driver && driver.vehicle === 'helicopter') look.y = Math.max(look.y, heads.get(driver.key)!.y * 0.7);
      // Glide between frames; whip-pan snaps sharply; cut on a new scene or a jump in time.
      const k = jump ? 1 : 1 - Math.exp(-dt * smoothRate);
      last.pos.set(lerp(last.pos.x, pos.x, k), lerp(last.pos.y, pos.y, k), lerp(last.pos.z, pos.z, k));
      last.look.set(lerp(last.look.x, look.x, k), lerp(last.look.y, look.y, k), lerp(last.look.z, look.z, k));
      const nextRoll = lerp(last.roll, roll, k);
      last = { t: frame.t, shot: frame.shot, pos: last.pos, look: last.look, roll: nextRoll, scroll: worldScroll };
      // Handheld sway and impact shake ride on top of the smoothed camera (they are never fed back
      // into `last`, or the glide would swallow them). Both come from t alone, so a frame re-renders
      // the same. A shot or a smash also kicks the lens in a touch, like a crash zoom.
      const shake = moving ? fx.shake + snapShake : 0;
      const sway = new THREE.Vector3();
      if (moving) {
        sway.set(
          Math.sin(t * 1.7) * 0.012 + Math.sin(t * 2.9 + 1) * 0.008 + Math.sin(t * 91) * 0.06 * shake,
          Math.sin(t * 2.3 + 0.5) * 0.01 + Math.sin(t * 3.7) * 0.005 + Math.cos(t * 77) * 0.05 * shake,
          Math.sin(t * 63) * 0.04 * shake,
        );
      }
      const shakeRoll = moving ? Math.sin(t * 1.3) * 0.006 + Math.sin(t * 83 + 0.7) * 0.025 * shake : 0;
      camera.position.copy(last.pos).add(sway);
      camera.lookAt(last.look.clone().addScaledVector(sway, 0.4));
      const totalRoll = nextRoll + shakeRoll;
      if (Math.abs(totalRoll) > 0.001) camera.rotateZ(totalRoll);
      camera.fov -= Math.min(1, shake) * 2.4;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    resize(w: number, h: number): void {
      aspect = w / h;
      camera.aspect = aspect;
      renderer.setSize(w, h, false);
    },
    dispose(): void {
      for (const s of sets.values()) disposeTree(s.group);
      disposeTree(castGroup);
      sprayGeo.dispose();
      sprayMat.dispose();
      vfx.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
