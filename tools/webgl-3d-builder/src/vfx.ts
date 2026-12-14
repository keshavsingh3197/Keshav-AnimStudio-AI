import * as THREE from 'three';
import { EmotionKind, SceneSetting, VfxStyle, strikePhase } from './types';

export interface VfxRig {
  group: THREE.Group;
  ambientPoints: THREE.Points;
  ambientPositions: Float32Array;
  ambientSeeds: Float32Array;
  burstPoints: THREE.Points;
  burstPositions: Float32Array;
  burstMat: THREE.PointsMaterial;
  streamDots: THREE.Mesh[];
  godRays: THREE.Mesh[];
  particleMode: 'upward' | 'firefly' | 'snow' | 'star' | 'petal';
  sleepZGroup: THREE.Group;
  shockBurstGroup: THREE.Group;
  dizzyStarsGroup: THREE.Group;
  dustGroup: THREE.Group;
  hairCutGroup: THREE.Group;
  angrySteamGroup: THREE.Group;
  sprayMistGroup: THREE.Group;
  celebrateStarsGroup: THREE.Group;
  brakeSmokeGroup: THREE.Group;
}

export function createVfxRig(
  scene: THREE.Scene,
  setting: SceneSetting,
  vfxStyle: VfxStyle,
  primaryHex: string,
  secondaryHex: string,
  seed: number,
): VfxRig {
  const group = new THREE.Group();
  scene.add(group);

  // Soft circular glow sprite texture generated in 2D canvas
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const sctx = spriteCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);
  const particleTex = new THREE.CanvasTexture(spriteCanvas);

  let mode: VfxRig['particleMode'] = 'upward';
  if (vfxStyle === 'ComedyBurst' || setting === 'ComedyStage') mode = 'star';
  else if (setting === 'ForestAshram') mode = 'firefly';
  else if (setting === 'Himalaya') mode = 'snow';
  else if (vfxStyle === 'DivineAura' || setting === 'PalaceCourt') mode = 'petal';

  const count = 110;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const c1 = new THREE.Color(primaryHex);
  const c2 = new THREE.Color(secondaryHex);
  const white = new THREE.Color(0xfff7d6);

  let rng = (seed ^ 0x9e3779b9) >>> 0;
  const nextRand = () => {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const px = (nextRand() - 0.5) * 6.2;
    const py = nextRand() * 4.2;
    const pz = (nextRand() - 0.5) * 4.5 - 0.4;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;

    seeds[i * 3] = nextRand() * 6.283;
    seeds[i * 3 + 1] = 0.4 + nextRand() * 0.9;
    seeds[i * 3 + 2] = px;

    const pick = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : white;
    colors[i * 3] = pick.r;
    colors[i * 3 + 1] = pick.g;
    colors[i * 3 + 2] = pick.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const ambientMat = new THREE.PointsMaterial({
    size: mode === 'star' ? 0.065 : 0.12,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: mode === 'star' ? 0.16 : 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ambientPoints = new THREE.Points(geo, ambientMat);
  if (mode === 'star') ambientPoints.visible = false;
  group.add(ambientPoints);

  // Comic / Emotion reaction burst ring
  const burstCount = 36;
  const burstPositions = new Float32Array(burstCount * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.16,
    map: particleTex,
    color: 0xfde047,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  group.add(burstPoints);

  // Soft volumetric diagonal god-ray light cones with smooth edge & vertical falloff shader
  // Keep MJO-style comedy rooms razor-clean without dusty beam haze over faces.
  const godRays: THREE.Mesh[] = [];
  if (setting !== 'ModernCity' && mode !== 'star') {
    for (let r = 0; r < 4; r++) {
      const rayMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(primaryHex) },
          uOpacity: { value: 0.08 },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float rim = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
            float vertFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
            gl_FragColor = vec4(uColor, uOpacity * rim * vertFade);
          }
        `,
      });
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.85, 7.2, 20, 1, true), rayMat);
      ray.position.set(-1.6 + r * 1.05, 2.6, -1.9);
      ray.rotation.z = -0.32 + r * 0.1;
      group.add(ray);
      godRays.push(ray);
    }
  }

  // Helical dialogue energy stream motes between active speaker and listener
  const streamDots: THREE.Mesh[] = [];
  for (let d = 0; d < 7; d++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 8),
      new THREE.MeshBasicMaterial({
        color: secondaryHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(dot);
    streamDots.push(dot);
  }

  // Action-reactive cartoon VFX groups (sleep bubbles/Z, shock spikes, dizzy stars, footstep dust)
  const sleepZGroup = new THREE.Group();
  const sleepMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 });
  for (let z = 0; z < 3; z++) {
    const zBlock = new THREE.Group();
    const s = 0.06 + z * 0.028;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s * 0.35, s * 0.35), sleepMat);
    topBar.position.y = s * 0.7;
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(s * 1.8, s * 0.32, s * 0.35), sleepMat);
    midBar.rotation.z = 0.72;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s * 0.35, s * 0.35), sleepMat);
    botBar.position.y = -s * 0.7;
    zBlock.add(topBar, midBar, botBar);
    sleepZGroup.add(zBlock);
  }
  sleepZGroup.visible = false;
  group.add(sleepZGroup);

  const shockBurstGroup = new THREE.Group();
  const spikeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
  for (let s = 0; s < 6; s++) {
    const ang = (s / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 4), spikeMat);
    spike.position.set(Math.cos(ang) * 0.22, Math.sin(ang) * 0.22, 0);
    spike.rotation.z = ang - Math.PI / 2;
    shockBurstGroup.add(spike);
  }
  shockBurstGroup.visible = false;
  group.add(shockBurstGroup);

  const dizzyStarsGroup = new THREE.Group();
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let s = 0; s < 3; s++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), starMat);
    dizzyStarsGroup.add(star);
  }
  dizzyStarsGroup.visible = false;
  group.add(dizzyStarsGroup);

  const dustGroup = new THREE.Group();
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 });
  for (let d = 0; d < 4; d++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), dustMat);
    dustGroup.add(puff);
  }
  dustGroup.visible = false;
  group.add(dustGroup);

  const hairCutGroup = new THREE.Group();
  const hairMat = new THREE.MeshBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.94 });
  for (let h = 0; h < 12; h++) {
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.024), hairMat);
    hairCutGroup.add(strand);
  }
  hairCutGroup.visible = false;
  group.add(hairCutGroup);

  // MJO Cartoon Angry Ear-Steam Puffs + Anger Bolt Pop
  const angrySteamGroup = new THREE.Group();
  const steamPuffMat = new THREE.MeshBasicMaterial({ color: 0xfef2f2, transparent: true, opacity: 0.85 });
  const redAngerMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.92 });
  for (let p = 0; p < 6; p++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.065 + (p % 2) * 0.022, 8, 6),
      p % 3 === 2 ? redAngerMat : steamPuffMat,
    );
    angrySteamGroup.add(puff);
  }
  angrySteamGroup.visible = false;
  group.add(angrySteamGroup);

  // Salon Water Spray Mist Droplets
  const sprayMistGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82 });
  for (let m = 0; m < 10; m++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), mistMat);
    sprayMistGroup.add(drop);
  }
  sprayMistGroup.visible = false;
  group.add(sprayMistGroup);

  // Golden celebration / achievement sparkle burst ("Ta-Da / Job Done / Coin!")
  const celebrateStarsGroup = new THREE.Group();
  const celebColors = [0xfacc15, 0xfde047, 0x38bdf8, 0xf472b6, 0x4ade80];
  for (let c = 0; c < 10; c++) {
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.062 + (c % 2) * 0.025, 0),
      new THREE.MeshBasicMaterial({ color: celebColors[c % celebColors.length], transparent: true, opacity: 0.94 }),
    );
    celebrateStarsGroup.add(spark);
  }
  celebrateStarsGroup.visible = false;
  group.add(celebrateStarsGroup);

  // Tire brake-skid smoke billows for vehicle/brake comedy beats
  const brakeSmokeGroup = new THREE.Group();
  const smokeMatDark = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.72 });
  const smokeMatLight = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.78 });
  for (let b = 0; b < 8; b++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 + (b % 3) * 0.028, 8, 6),
      b % 2 === 0 ? smokeMatDark : smokeMatLight,
    );
    brakeSmokeGroup.add(puff);
  }
  brakeSmokeGroup.visible = false;
  group.add(brakeSmokeGroup);

  return {
    group,
    ambientPoints,
    ambientPositions: positions,
    ambientSeeds: seeds,
    burstPoints,
    burstPositions,
    burstMat,
    streamDots,
    godRays,
    particleMode: mode,
    sleepZGroup,
    shockBurstGroup,
    dizzyStarsGroup,
    dustGroup,
    hairCutGroup,
    angrySteamGroup,
    sprayMistGroup,
    celebrateStarsGroup,
    brakeSmokeGroup,
  };
}

export function updateVfxRig(
  vfx: VfxRig,
  t: number,
  u: number,
  activeSlot: 'Left' | 'Right' | 'Narrator',
  leftX: number,
  rightX: number,
  emotion: EmotionKind,
  turnLocalProgress: number,
  primaryHex: string,
  secondaryHex: string,
  leftAction = 'none',
  rightAction = 'none',
  leftY = 0,
  rightY = 0,
  memeActive = false,
  leftEmotion: EmotionKind = 'calm',
  rightEmotion: EmotionKind = 'calm',
  centerAngrySnap = false,
  sfxCue: string | null = null,
): void {
  const count = vfx.ambientPositions.length / 3;
  const climbDown = vfx.particleMode === 'snow' || (vfx.particleMode === 'petal' && u > 0.6);

  for (let i = 0; i < count; i++) {
    const phase = vfx.ambientSeeds[i * 3];
    const speed = vfx.ambientSeeds[i * 3 + 1];
    const baseX = vfx.ambientSeeds[i * 3 + 2];

    if (vfx.particleMode === 'firefly') {
      vfx.ambientPositions[i * 3] = baseX + Math.sin(t * 0.9 * speed + phase) * 0.45;
      vfx.ambientPositions[i * 3 + 1] = 0.4 + ((i * 0.17 + Math.sin(t * 0.65 + phase) * 0.6) % 2.8 + 2.8) % 2.8;
    } else {
      const cycle = ((t * 0.14 * speed + phase * 0.15) % 1 + 1) % 1;
      vfx.ambientPositions[i * 3] = baseX + Math.sin(t * 1.1 + phase) * 0.25;
      vfx.ambientPositions[i * 3 + 1] = climbDown ? 3.9 - cycle * 3.8 : 0.15 + cycle * 3.8;
    }
  }
  vfx.ambientPoints.geometry.attributes.position.needsUpdate = true;

  // Volumetric god-rays sway gently
  for (let r = 0; r < vfx.godRays.length; r++) {
    const ray = vfx.godRays[r];
    const mat = ray.material as THREE.ShaderMaterial;
    mat.uniforms.uOpacity.value = 0.075 + 0.04 * Math.sin(t * 0.8 + r * 1.1);
  }

  // Speaker dialogue energy wave motes flowing toward listener (suppressed in Comedy mode for razor-clean faces)
  const isComedySet = vfx.particleMode === 'star';
  const hasActiveSpeaker = activeSlot === 'Left' || activeSlot === 'Right';
  const streamColor = activeSlot === 'Left' ? primaryHex : secondaryHex;
  for (let d = 0; d < vfx.streamDots.length; d++) {
    const dot = vfx.streamDots[d];
    const mat = dot.material as THREE.MeshBasicMaterial;
    if (!hasActiveSpeaker || isComedySet) {
      mat.opacity = 0;
      continue;
    }
    const srcX = activeSlot === 'Left' ? leftX + 0.2 : rightX - 0.2;
    const dstX = activeSlot === 'Left' ? rightX - 0.2 : leftX + 0.2;
    const frac = (t * 1.35 + d / vfx.streamDots.length) % 1;
    dot.position.set(
      srcX + (dstX - srcX) * frac,
      1.38 + Math.sin(frac * Math.PI) * 0.42 + Math.sin(t * 7 + d) * 0.03,
      -0.38 + Math.cos(t * 6 + d) * 0.06,
    );
    mat.color.set(streamColor);
    mat.opacity = Math.sin(frac * Math.PI) * 0.22;
  }

  // Reaction VFX burst near active speaker (kept behind silhouette; in Comedy mode reserved for meme cutaways so acting stays clean)
  const showBurst = hasActiveSpeaker && (isComedySet ? memeActive : ((emotion === 'laughing' || emotion === 'surprised' || emotion === 'proud' || memeActive) && (turnLocalProgress < 0.40 || memeActive)));
  if (showBurst) {
    const k = Math.min(1, turnLocalProgress / 0.40);
    const centerX = activeSlot === 'Left' ? leftX : rightX;
    vfx.burstMat.color.setHex(emotion === 'angry' ? 0xf97316 : 0xfde047);
    const bCount = vfx.burstPositions.length / 3;
    for (let i = 0; i < bCount; i++) {
      const ang = (i / bCount) * Math.PI * 2;
      const rad = 0.68 + k * 0.92;
      vfx.burstPositions[i * 3] = centerX + Math.cos(ang) * rad;
      vfx.burstPositions[i * 3 + 1] = 1.55 + Math.sin(ang) * rad * 0.85 - k * 0.16;
      vfx.burstPositions[i * 3 + 2] = isComedySet ? -1.08 : -0.42;
    }
    vfx.burstPoints.geometry.attributes.position.needsUpdate = true;
    vfx.burstMat.opacity = (1 - k * 0.82) * (isComedySet ? 0.36 : 0.45);
  } else {
    vfx.burstMat.opacity = 0;
  }

  // 1) Floating "Zzz" blocks when either character is sleeping (hover cleanly over pillow, never blocking close-ups)
  const leftAsleep = leftAction === 'sleeping';
  const rightAsleep = rightAction === 'sleeping';
  if (leftAsleep || rightAsleep) {
    vfx.sleepZGroup.visible = true;
    const sx = leftAsleep ? leftX : rightX;
    const sy = (leftAsleep ? leftY : rightY) + 0.62;
    const sz = leftAsleep && leftY > 0.25 ? -0.78 : -0.35;
    vfx.sleepZGroup.children.forEach((child, idx) => {
      const cycle = (t * 0.55 + idx * 0.33) % 1;
      child.position.set(sx + Math.sin(t * 2.2 + idx) * 0.12 + cycle * 0.14, sy + cycle * 0.65, sz);
      child.rotation.z = Math.sin(t * 1.8 + idx) * 0.22;
      const sc = Math.sin(cycle * Math.PI) * 0.85;
      child.scale.setScalar(Math.max(0.01, sc));
    });
  } else {
    vfx.sleepZGroup.visible = false;
  }

  // 2) Comic shock starburst positioned cleanly ABOVE head top ONLY on comedy/cartoon sets
  const speakerX = centerAngrySnap ? 0 : activeSlot === 'Right' ? rightX : leftX;
  const speakerY = centerAngrySnap ? 0.04 : activeSlot === 'Right' ? rightY : leftY;
  const speakerAct = centerAngrySnap ? 'corpseSnapUp' : activeSlot === 'Right' ? rightAction : leftAction;
  const showShock = isComedySet && (centerAngrySnap || memeActive || ((speakerAct === 'shockedFall' || speakerAct === 'wakingUp' || emotion === 'surprised') && turnLocalProgress < 0.42));
  // Comic "POW" flash on the opponent ONLY during comedy fist/kick bouts
  const leftStrike = isComedySet && (leftAction === 'punching' || leftAction === 'kicking');
  const rightStrike = isComedySet && (rightAction === 'punching' || rightAction === 'kicking');
  const strikeKind = (leftStrike ? leftAction : rightAction) as 'punching' | 'kicking';
  const impact = leftStrike || rightStrike ? strikePhase(t, strikeKind).recoil : 0;
  if (impact > 0.08) {
    const victimX = leftStrike ? rightX : leftX;
    const victimY = leftStrike ? rightY : leftY;
    vfx.shockBurstGroup.visible = true;
    vfx.shockBurstGroup.position.set(victimX + (leftStrike ? -0.28 : 0.28), victimY + (strikeKind === 'kicking' ? 0.95 : 1.45), -0.05);
    vfx.shockBurstGroup.rotation.z = t * 3.1;
    vfx.shockBurstGroup.scale.setScalar(0.45 + impact * 0.85);
  } else if (showShock) {
    vfx.shockBurstGroup.visible = true;
    vfx.shockBurstGroup.position.set(speakerX, speakerY + 2.08, -0.18);
    vfx.shockBurstGroup.rotation.z = t * 2.2;
    const pulse = 0.88 + 0.18 * Math.sin(t * 16);
    vfx.shockBurstGroup.scale.setScalar(pulse);
  } else {
    vfx.shockBurstGroup.visible = false;
  }

  // 3) Orbiting dizzy stars when confused or slapping forehead
  const showDizzy = leftAction === 'slapForehead' || rightAction === 'slapForehead' || emotion === 'confused';
  if (showDizzy) {
    vfx.dizzyStarsGroup.visible = true;
    const dx = rightAction === 'slapForehead' ? rightX : leftAction === 'slapForehead' ? leftX : speakerX;
    const dy = (rightAction === 'slapForehead' ? rightY : leftAction === 'slapForehead' ? leftY : speakerY) + 1.82;
    vfx.dizzyStarsGroup.children.forEach((star, idx) => {
      const ang = t * 4.5 + (idx / 3) * Math.PI * 2;
      star.position.set(dx + Math.cos(ang) * 0.28, dy + Math.sin(ang * 2) * 0.04, Math.sin(ang) * 0.24);
      star.rotation.y = t * 5;
    });
  } else {
    vfx.dizzyStarsGroup.visible = false;
  }

  // 4) Footstep dust puffs when walking or running
  const walkerLeft = leftAction === 'walking' || leftAction === 'running';
  const walkerRight = rightAction === 'walking' || rightAction === 'running';
  if (walkerLeft || walkerRight) {
    vfx.dustGroup.visible = true;
    const wx = walkerLeft ? leftX : rightX;
    const wy = (walkerLeft ? leftY : rightY) + 0.06;
    vfx.dustGroup.children.forEach((puff, idx) => {
      const cycle = (t * (leftAction === 'running' || rightAction === 'running' ? 3.2 : 1.8) + idx * 0.25) % 1;
      puff.position.set(wx - cycle * 0.35 + (idx % 2 === 0 ? -0.1 : 0.1), wy + cycle * 0.28, -0.05);
      puff.scale.setScalar(Math.max(0.01, Math.sin(cycle * Math.PI) * 1.25));
    });
  } else {
    vfx.dustGroup.visible = false;
  }

  // 5) Prominent falling dark clipped hair locks dropping off Customer's head onto cape & floor during cutting
  const leftCutting = leftAction === 'cutting';
  const rightCutting = rightAction === 'cutting';
  if (leftCutting || rightCutting) {
    vfx.hairCutGroup.visible = true;
    const custX = leftCutting ? rightX : leftX;
    const custCrownY = (leftCutting ? rightY : leftY) + 1.44;
    const custZ = -0.60;
    vfx.hairCutGroup.children.forEach((strand, idx) => {
      const cycle = (t * 2.25 + idx * 0.13) % 1;
      const side = (idx % 2 === 0 ? 1 : -1) * (0.09 + cycle * 0.28);
      strand.position.set(custX + side + Math.sin(t * 7 + idx) * 0.04, custCrownY - cycle * 1.12, custZ + 0.08);
      strand.rotation.set(t * 6 + idx, idx * 0.9, t * 8);
      strand.scale.setScalar(Math.max(0.08, Math.sin(cycle * Math.PI) * 1.25));
    });
  } else {
    vfx.hairCutGroup.visible = false;
  }

  // 6) MJO Cartoon Angry Ear-Steam Puffs cleanly framing the furious character's own ears without blocking neighbors
  const leftAngry = leftEmotion === 'angry';
  const rightAngry = rightEmotion === 'angry';
  if (leftAngry || rightAngry || centerAngrySnap) {
    vfx.angrySteamGroup.visible = true;
    const ax = centerAngrySnap ? 0 : rightAngry ? rightX : leftX;
    const ay = (centerAngrySnap ? 0.06 : rightAngry ? rightY : leftY) + 1.54;
    const az = centerAngrySnap ? -0.06 : rightAngry ? -0.68 : -0.58;
    vfx.angrySteamGroup.children.forEach((puff, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const cycle = (t * 2.4 + Math.floor(idx / 2) * 0.34) % 1;
      puff.position.set(ax + side * (0.24 + cycle * 0.22), ay + cycle * 0.36, az);
      puff.scale.setScalar(Math.max(0.05, Math.sin(cycle * Math.PI) * 0.68));
    });
  } else {
    vfx.angrySteamGroup.visible = false;
  }

  // 7) Water Spray Mist burst when Barber uses Spray Bottle
  const leftSpraying = leftAction === 'spraying';
  const rightSpraying = rightAction === 'spraying';
  if (leftSpraying || rightSpraying) {
    vfx.sprayMistGroup.visible = true;
    const tx = leftSpraying ? rightX : leftX;
    const ty = (leftSpraying ? rightY : leftY) + 1.48;
    const sx = leftSpraying ? leftX : rightX;
    vfx.sprayMistGroup.children.forEach((drop, idx) => {
      const cycle = (t * 3.6 + idx * 0.10) % 1;
      const spreadY = ((idx % 5) - 2) * 0.055;
      drop.position.set(sx + (tx - sx) * (0.35 + cycle * 0.65), ty + spreadY + Math.sin(cycle * 3) * 0.04, -0.62);
      drop.scale.setScalar(Math.max(0.1, (1 - cycle * 0.4) * 1.15));
    });
  } else {
    vfx.sprayMistGroup.visible = false;
  }

  // 8) Achievement / Ta-Da victory sparkles around proud/celebrating speaker
  const showCelebrate = leftAction === 'celebrate'
    || rightAction === 'celebrate'
    || leftEmotion === 'proud'
    || rightEmotion === 'proud'
    || sfxCue === 'tada'
    || sfxCue === 'coin';
  if (showCelebrate) {
    vfx.celebrateStarsGroup.visible = true;
    const cx = rightAction === 'celebrate' || rightEmotion === 'proud'
      ? rightX
      : leftAction === 'celebrate' || leftEmotion === 'proud'
        ? leftX
        : speakerX;
    const cy = (rightAction === 'celebrate' || rightEmotion === 'proud'
      ? rightY
      : leftAction === 'celebrate' || leftEmotion === 'proud'
        ? leftY
        : speakerY) + 1.55;
    vfx.celebrateStarsGroup.children.forEach((spark, idx) => {
      const cycle = (t * 1.9 + idx * 0.12) % 1;
      const ang = (idx / 10) * Math.PI * 2 + t * 2.2;
      const radius = 0.24 + cycle * 0.46;
      spark.position.set(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * 0.22 + cycle * 0.44, -0.46 + Math.sin(ang) * 0.16);
      spark.rotation.set(t * 4 + idx, t * 5, idx);
      spark.scale.setScalar(Math.max(0.05, Math.sin(cycle * Math.PI) * 1.25));
    });
  } else {
    vfx.celebrateStarsGroup.visible = false;
  }

  // 9) Screeching brake-skid smoke billows at ankle level during sudden vehicle stops
  const showBrakeSmoke = leftAction === 'brakeStop'
    || rightAction === 'brakeStop'
    || leftAction === 'hazardTruck'
    || rightAction === 'hazardTruck'
    || sfxCue === 'brake';
  if (showBrakeSmoke) {
    vfx.brakeSmokeGroup.visible = true;
    const bx = rightAction === 'brakeStop' || rightAction === 'hazardTruck'
      ? rightX
      : leftAction === 'brakeStop' || leftAction === 'hazardTruck'
        ? leftX
        : speakerX;
    const by = (rightAction === 'brakeStop' || rightAction === 'hazardTruck'
      ? rightY
      : leftAction === 'brakeStop' || leftAction === 'hazardTruck'
        ? leftY
        : speakerY) + 0.12;
    vfx.brakeSmokeGroup.children.forEach((puff, idx) => {
      const cycle = (t * 2.8 + idx * 0.14) % 1;
      const side = idx % 2 === 0 ? -1 : 1;
      puff.position.set(bx + side * (0.14 + cycle * 0.62), by + cycle * 0.42, -0.45 + (idx % 3) * 0.08);
      puff.scale.setScalar(Math.max(0.08, Math.sin(cycle * Math.PI) * 1.55));
    });
  } else {
    vfx.brakeSmokeGroup.visible = false;
  }
}

// ---------------------------------------------------------------------------------------------
// The Live movie page's 3D stage (movie-stage.ts): gunshot and bottle-smash effects.
// ---------------------------------------------------------------------------------------------

/** One revolver shot the movie stage saw this frame: whose gun, which shot and where its muzzle points. */
export interface MovieGunShot {
  readonly key: string;
  /** The rig fires 3.5 shots a second on the scene clock; this is floor(t * 3.5). */
  readonly shot: number;
  /** Scene seconds the shot went off (shot / 3.5), so a frame that lands late still ages it right. */
  readonly shotT: number;
  readonly pos: THREE.Vector3;
  /** World direction the barrel points (unit length). */
  readonly dir: THREE.Vector3;
}

export interface MovieVfxInput {
  readonly t: number;
  /** True on a cut or a seek: every remembered shot and smash is forgotten. */
  readonly jump: boolean;
  readonly guns: readonly MovieGunShot[];
  /** Actors whose thrown bottle is smashing this frame, and where it shatters. */
  readonly smashes: readonly { readonly key: string; readonly pos: THREE.Vector3 }[];
  /** Hands checking a revolver (open cylinder, count rounds): they catch a steel glint. */
  readonly glints: readonly THREE.Vector3[];
  /** Where the set's fire burns, if it has one. */
  readonly fire: THREE.Vector3 | null;
}

export interface MovieVfxOutput {
  /** 0 (calm) to ~1.6: how hard the camera should shake for the gunshots and smashes in flight. */
  readonly shake: number;
  /** 0-1: how much the set's fire should flare from liquor splashed near it. */
  readonly flare: number;
}

export interface MovieVfx {
  update(input: MovieVfxInput): MovieVfxOutput;
  dispose(): void;
}

interface ShotEvent { key: string; shot: number; t0: number; pos: THREE.Vector3; dir: THREE.Vector3 }
interface SmashEvent { key: string; t0: number; pos: THREE.Vector3; nearFire: boolean }

const SHOT_LIFE = 1.8;
const SPARK_LIFE = 0.42;
const SMASH_LIFE = 1.5;
const MAX_SHOTS = 7;
const MAX_SMASHES = 2;
const SMOKE_PER_SHOT = 3;
const SPARKS_PER_SHOT = 12;
const GLITTER_PER_SMASH = 32;
const DROPS_PER_SMASH = 18;
/** A bottle shattering this close (metres) to the fire splashes enough liquor to make it flare. */
const FLARE_RANGE = 5;

/** Deterministic 0-1 noise, so a re-rendered frame (export, seek) shows the same sparks. */
const hash01 = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A soft round dot used by the smoke puffs and the glint: bright centre, transparent edge. */
function softDotTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Additive points coloured per vertex: fading a spark to black makes it vanish, no per-point alpha needed. */
function glowPoints(count: number, size: number, map: THREE.Texture): { points: THREE.Points; pos: THREE.BufferAttribute; col: THREE.BufferAttribute } {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const col = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', col);
  const mat = new THREE.PointsMaterial({
    size, map, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, pos, col };
}

/**
 * Gunshot and smash effects for the 3D movie stage: a muzzle flash that lights the set, smoke puffs
 * drifting off the barrel, hot sparks (and ejected brass glints) per shot; a glass smash with
 * glitter, a liquor splash and puddle, a white flash and a fire flare when it lands near a campfire.
 * Everything is pooled (fixed geometry, materials and particle counts) so a long gunfight costs
 * the same as one shot, and particles are placed from each event's age so frames are repeatable.
 */
export function createMovieVfx(scene: THREE.Scene): MovieVfx {
  const group = new THREE.Group();
  group.name = 'movie-vfx';
  scene.add(group);
  const dot = softDotTexture();

  // Lights stay visible at intensity 0 when idle: toggling a light's visibility recompiles every shader.
  const muzzleLight = new THREE.PointLight('#ffb35c', 0, 9, 1.8);
  group.add(muzzleLight);
  const smashLight = new THREE.PointLight('#fff1c2', 0, 6, 1.8);
  group.add(smashLight);

  const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < MAX_SHOTS * SMOKE_PER_SHOT; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#9ca3af', transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false;
    group.add(s);
    smoke.push(s);
  }
  const sparks = glowPoints(MAX_SHOTS * SPARKS_PER_SHOT, 0.06, dot);
  group.add(sparks.points);
  const glitter = glowPoints(MAX_SMASHES * GLITTER_PER_SMASH, 0.07, dot);
  group.add(glitter.points);

  // Liquor droplets: one instanced mesh, each drop scaled to zero when unused.
  const dropGeo = new THREE.SphereGeometry(0.035, 8, 6);
  const dropMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85, emissive: '#7c2d12', emissiveIntensity: 0.35 });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, MAX_SMASHES * DROPS_PER_SMASH);
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drops.frustumCulled = false;
  group.add(drops);
  const puddleGeo = new THREE.CircleGeometry(1, 24);
  const puddles: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_SMASHES; i++) {
    const m = new THREE.Mesh(puddleGeo, new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.05, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    group.add(m);
    puddles.push(m);
  }
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#f8fafc', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glint.visible = false;
  group.add(glint);

  let shots: ShotEvent[] = [];
  let smashes: SmashEvent[] = [];
  let smashing = new Set<string>();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const side = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  return {
    update(input: MovieVfxInput): MovieVfxOutput {
      const t = input.t;
      if (input.jump) {
        shots = [];
        smashes = [];
        smashing = new Set();
      }
      // Remember each new shot once, with where the barrel was when it went off.
      for (const g of input.guns) {
        if (shots.some((s) => s.key === g.key && s.shot === g.shot)) continue;
        shots.push({ key: g.key, shot: g.shot, t0: g.shotT, pos: g.pos.clone(), dir: g.dir.clone().normalize() });
        if (shots.length > MAX_SHOTS) shots.shift();
      }
      const nowSmashing = new Set<string>();
      for (const s of input.smashes) {
        nowSmashing.add(s.key);
        if (smashing.has(s.key)) continue;
        const nearFire = !!input.fire && Math.hypot(s.pos.x - input.fire.x, s.pos.z - input.fire.z) < FLARE_RANGE;
        smashes.push({ key: s.key, t0: t, pos: s.pos.clone(), nearFire });
        if (smashes.length > MAX_SMASHES) smashes.shift();
      }
      smashing = nowSmashing;
      shots = shots.filter((s) => t - s.t0 >= 0 && t - s.t0 < SHOT_LIFE);
      smashes = smashes.filter((s) => t - s.t0 >= 0 && t - s.t0 < SMASH_LIFE);

      let shake = 0;
      let flare = 0;

      // Muzzle flash light: a hard spike on the newest shot that dies in a tenth of a second.
      const newest = shots[shots.length - 1];
      if (newest) {
        const age = t - newest.t0;
        muzzleLight.intensity = age < 0.14 ? 70 * Math.exp(-age * 28) : 0;
        muzzleLight.position.copy(newest.pos).addScaledVector(newest.dir, 0.18);
      } else {
        muzzleLight.intensity = 0;
      }

      // Smoke puffs and sparks, one block of pooled slots per remembered shot.
      let si = 0;
      const sPos = sparks.pos;
      const sCol = sparks.col;
      for (let k = 0; k < MAX_SHOTS; k++) {
        const shot = shots[k];
        const age = shot ? t - shot.t0 : -1;
        if (shot && age < 0.3) shake += Math.exp(-age * 22);
        if (shot) side.crossVectors(shot.dir, UP).normalize();
        for (let p = 0; p < SMOKE_PER_SHOT; p++) {
          const s = smoke[k * SMOKE_PER_SHOT + p];
          if (!shot) { s.visible = false; continue; }
          const life = age / SHOT_LIFE;
          const spread = 1 + p * 0.45;
          const out = (1 - Math.exp(-age * 3.2)) * 0.55 * spread;
          s.position.copy(shot.pos)
            .addScaledVector(shot.dir, 0.08 + out)
            .addScaledVector(side, (hash01(shot.shot * 3.1 + p) - 0.5) * 0.25 * life)
            .addScaledVector(UP, age * (0.22 + p * 0.06));
          s.scale.setScalar(0.12 + age * 0.75 * spread);
          (s.material as THREE.SpriteMaterial).opacity = 0.5 * Math.min(1, age * 18) * Math.pow(1 - life, 1.6);
          s.visible = true;
        }
        for (let p = 0; p < SPARKS_PER_SHOT; p++) {
          const idx = k * SPARKS_PER_SHOT + p;
          if (!shot || age > SPARK_LIFE) {
            sCol.setXYZ(idx, 0, 0, 0);
            sPos.setXYZ(idx, 0, -50, 0);
            continue;
          }
          const h1 = hash01(shot.shot * 17.3 + p * 1.7);
          const h2 = hash01(shot.shot * 5.9 + p * 3.3);
          const h3 = hash01(shot.shot * 11.1 + p * 7.9);
          // The last three sparks are hot flecks thrown out sideways from the cylinder, like ejected brass.
          const eject = p >= SPARKS_PER_SHOT - 3;
          if (eject) {
            v.copy(side).multiplyScalar(1.3 + h1).addScaledVector(UP, 1.6 + h2).addScaledVector(shot.dir, -0.4);
          } else {
            v.copy(shot.dir).multiplyScalar(3 + h1 * 3)
              .addScaledVector(side, (h2 - 0.5) * 2.2)
              .addScaledVector(UP, (h3 - 0.3) * 1.8);
          }
          const fade = 1 - age / SPARK_LIFE;
          sPos.setXYZ(idx,
            shot.pos.x + v.x * age,
            shot.pos.y + v.y * age - 4.9 * age * age,
            shot.pos.z + v.z * age);
          if (eject) sCol.setXYZ(idx, 1.0 * fade, 0.82 * fade, 0.35 * fade);
          else sCol.setXYZ(idx, 1.0 * fade, (0.55 + 0.4 * fade) * fade, 0.18 * fade * fade);
          si++;
        }
      }
      sPos.needsUpdate = true;
      sCol.needsUpdate = true;
      sparks.points.visible = si > 0;

      // Bottle smashes: white flash, glitter of glass, a splash of liquor and a spreading puddle.
      const gPos = glitter.pos;
      const gCol = glitter.col;
      let smashLightK = 0;
      let gi = 0;
      for (let k = 0; k < MAX_SMASHES; k++) {
        const sm = smashes[k];
        const age = sm ? t - sm.t0 : -1;
        if (sm) {
          shake += 1.4 * Math.exp(-age * 7);
          smashLightK = Math.max(smashLightK, Math.exp(-age * 12));
          if (sm.nearFire) flare = Math.max(flare, Math.min(1, age * 8) * Math.exp(-age * 1.6));
          smashLight.position.set(sm.pos.x, sm.pos.y + 0.3, sm.pos.z);
        }
        for (let p = 0; p < GLITTER_PER_SMASH; p++) {
          const idx = k * GLITTER_PER_SMASH + p;
          const gAge = age;
          if (!sm || gAge > 0.9) {
            gCol.setXYZ(idx, 0, 0, 0);
            gPos.setXYZ(idx, 0, -50, 0);
            continue;
          }
          const a = hash01(p * 2.3 + k * 9.1) * Math.PI * 2;
          const speed = 1.2 + hash01(p * 4.7 + k) * 2.4;
          const up = 1.4 + hash01(p * 8.9 + k * 3.3) * 2.6;
          const y = Math.max(0.02, sm.pos.y + up * gAge - 4.9 * gAge * gAge);
          gPos.setXYZ(idx, sm.pos.x + Math.cos(a) * speed * gAge, y, sm.pos.z + Math.sin(a) * speed * gAge);
          // Glass catches the light in flickers as it tumbles.
          const twinkle = 0.55 + 0.45 * Math.sin(gAge * 40 + p * 1.3);
          const fade = (1 - gAge / 0.9) * twinkle;
          gCol.setXYZ(idx, 0.85 * fade, 0.95 * fade, 1.0 * fade);
          gi++;
        }
        for (let p = 0; p < DROPS_PER_SMASH; p++) {
          const idx = k * DROPS_PER_SMASH + p;
          if (!sm || age > 0.8) {
            m4.makeScale(0, 0, 0);
            drops.setMatrixAt(idx, m4);
            continue;
          }
          const a = hash01(p * 6.1 + k * 2.9) * Math.PI * 2;
          const speed = 0.6 + hash01(p * 3.7 + k * 5.3) * 1.6;
          const up = 1.0 + hash01(p * 9.7 + k) * 1.8;
          const y = sm.pos.y + up * age - 4.9 * age * age;
          const landed = y <= 0.03;
          v.set(sm.pos.x + Math.cos(a) * speed * age, Math.max(0.02, y), sm.pos.z + Math.sin(a) * speed * age);
          const s = landed ? 0.35 : 1 - age * 0.5;
          sc.set(s, landed ? 0.2 : s * 1.3, s);
          m4.compose(v, q, sc);
          drops.setMatrixAt(idx, m4);
        }
        const puddle = puddles[k];
        if (sm) {
          const grow = 1 - Math.exp(-age * 4);
          puddle.position.set(sm.pos.x, 0.015 + k * 0.002, sm.pos.z);
          puddle.scale.setScalar(0.05 + grow * 0.55);
          (puddle.material as THREE.MeshStandardMaterial).opacity = 0.7 * Math.min(1, age * 6) * (1 - age / SMASH_LIFE);
          puddle.visible = true;
        } else {
          puddle.visible = false;
        }
      }
      smashLight.intensity = 30 * smashLightK;
      gPos.needsUpdate = true;
      gCol.needsUpdate = true;
      glitter.points.visible = gi > 0;
      drops.instanceMatrix.needsUpdate = true;
      drops.visible = smashes.length > 0;

      // Checking the revolver: a steel glint that twinkles on the gun every so often.
      const hand = input.glints[0];
      if (hand) {
        const k = Math.pow(Math.max(0, Math.sin(t * 4.2)), 10);
        glint.position.set(hand.x + 0.04, hand.y + 0.05, hand.z + 0.08);
        glint.scale.setScalar(0.08 + 0.22 * k);
        (glint.material as THREE.SpriteMaterial).opacity = 0.25 + 0.75 * k;
        (glint.material as THREE.SpriteMaterial).rotation = t * 2;
        glint.visible = true;
      } else {
        glint.visible = false;
      }

      return { shake: Math.min(1.6, shake), flare };
    },
    dispose(): void {
      scene.remove(group);
      for (const s of smoke) s.material.dispose();
      for (const p of puddles) (p.material as THREE.Material).dispose();
      glint.material.dispose();
      for (const p of [sparks.points, glitter.points]) {
        p.geometry.dispose();
        (p.material as THREE.Material).dispose();
      }
      puddleGeo.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      drops.dispose();
      dot.dispose();
    },
  };
}
