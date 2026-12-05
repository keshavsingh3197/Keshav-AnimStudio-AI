import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * A turntable preview of an imported 3D Kit model (.glb), for the 3D Kit page. The model sits on a floor with a
 * shadow, turns slowly, can be dragged round and zoomed, and plays any of its animation clips, so the owner can see
 * what Godot will put in the video before rendering one.
 */
export interface ModelPreview {
  /** The model's animation clip names (idle, talk, walk, wave...), in file order. */
  readonly clipNames: string[];
  /** Height of the model as imported, in metres (glTF units). */
  readonly heightMeters: number;
  /** Plays one clip on a loop, or none for the rest pose. */
  play(clipName: string | null): void;
  dispose(): void;
}

const IDLE_NAMES = ['idle', 'stand', 'breath'];

export async function createModelPreview(canvas: HTMLCanvasElement, glb: ArrayBuffer): Promise<ModelPreview> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 500);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3226, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  scene.add(sun.target);

  let gltf;
  try {
    gltf = await new GLTFLoader().parseAsync(glb, '');
  } catch (err) {
    renderer.dispose();
    throw err;
  }
  const model = gltf.scene;
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  scene.add(model);

  // Stand the model on the floor at the centre, as Godot does, and frame it whole.
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  model.position.x -= centre.x;
  model.position.z -= centre.z;
  model.position.y -= box.min.y;
  const height = Math.max(size.y, 1e-3);
  const radius = Math.max(size.x, size.y, size.z, 1e-3);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.4, 64),
    new THREE.ShadowMaterial({ opacity: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(radius * 2.8, 14, 0x888888, 0x555555);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.25;
  scene.add(grid);

  sun.position.set(radius * 1.5, radius * 3, radius * 2);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -radius * 1.5;
  sun.shadow.camera.right = sun.shadow.camera.top = radius * 1.5;
  sun.shadow.camera.far = radius * 10;

  const target = new THREE.Vector3(0, height * 0.5, 0);
  const distance = (radius * 0.75) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(distance * 0.35, height * 0.65, distance);
  camera.near = distance / 100;
  camera.far = distance * 20;

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = distance * 0.3;
  controls.maxDistance = distance * 3;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.2;
  controls.addEventListener('start', () => (controls.autoRotate = false));
  controls.update();

  const mixer = new THREE.AnimationMixer(model);
  const clips = gltf.animations ?? [];
  let action: THREE.AnimationAction | null = null;
  const play = (name: string | null): void => {
    action?.stop();
    action = null;
    const clip = name ? clips.find((c) => c.name === name) : undefined;
    if (clip) {
      action = mixer.clipAction(clip);
      action.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    }
  };
  const idle = clips.find((c) => IDLE_NAMES.some((n) => c.name.toLowerCase().includes(n)));
  play(idle?.name ?? null);

  const resize = (): void => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const clock = new THREE.Clock();
  let frame = 0;
  const tick = (): void => {
    frame = requestAnimationFrame(tick);
    mixer.update(Math.min(clock.getDelta(), 0.1));
    controls.update();
    renderer.render(scene, camera);
  };
  tick();

  return {
    clipNames: clips.map((c) => c.name),
    heightMeters: height,
    play,
    dispose(): void {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      mixer.stopAllAction();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of materials) {
          for (const value of Object.values(m)) {
            if (value instanceof THREE.Texture) value.dispose();
          }
          m.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
