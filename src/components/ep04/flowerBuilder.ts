import * as THREE from 'three';

export interface FlowerController {
  id: string;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  bloomTarget: number;
  bloomCurrent: number;
  phaseOffset: number;
  baseY: number;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  update: (dt: number, elapsed: number, globalBloom: number) => void;
  dispose: () => void;
}

/**
 * Generates a curved rose petal geometry with organic cup concavity and soft rolled tip.
 */
function createCurvedPetalGeometry(
  width: number,
  length: number,
  cupDepth: number,
  curlBack: number
): THREE.BufferGeometry {
  const segW = 8;
  const segL = 10;
  const geo = new THREE.PlaneGeometry(width, length, segW, segL);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const rawY = pos.getY(i);
    // Normalize u in [-1, 1], v in [0, 1] from base to tip (clamped to prevent NaN)
    const u = Math.max(-1, Math.min(1, rawX / (width * 0.5)));
    const v = Math.max(0, Math.min(1, (rawY + length * 0.5) / length));

    // Taper base and create graceful rounded-heart rose petal tip silhouette
    const widthProfile = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.92) * 0.94 + 0.16;
    const tipNotch = v > 0.85 ? (1 - Math.abs(u)) * 0.035 * length : 0;
    const x = rawX * widthProfile;
    const y = v * length - tipNotch;

    // Transverse cup curvature + outward tip curl
    const cup = (1 - u * u) * Math.sin(v * Math.PI) * cupDepth;
    const curl = Math.pow(Math.max(0, v - 0.52) / 0.48, 2) * curlBack * (0.65 + 0.35 * Math.abs(u));
    const z = cup - curl;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createPetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 256, 0, 0);
    grad.addColorStop(0, '#360914');
    grad.addColorStop(0.55, '#6e162c');
    grad.addColorStop(1, '#9e2845');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(230, 207, 167, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(128, 256);
      ctx.quadraticCurveTo(128 + i * 9, 140, 128 + i * 16, 0);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedPetalGeoInner: THREE.BufferGeometry | null = null;
let sharedPetalGeoMid: THREE.BufferGeometry | null = null;
let sharedPetalGeoOuter: THREE.BufferGeometry | null = null;
let sharedPetalTexture: THREE.CanvasTexture | null = null;

function ensureSharedPetalAssets() {
  if (!sharedPetalGeoInner) {
    sharedPetalGeoInner = createCurvedPetalGeometry(0.42, 0.56, 0.14, 0.11);
  }
  if (!sharedPetalGeoMid) {
    sharedPetalGeoMid = createCurvedPetalGeometry(0.56, 0.72, 0.17, 0.22);
  }
  if (!sharedPetalGeoOuter) {
    sharedPetalGeoOuter = createCurvedPetalGeometry(0.72, 0.84, 0.16, 0.34);
  }
  if (!sharedPetalTexture) {
    sharedPetalTexture = createPetalTexture();
  }
}

export interface FlowerConfig {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  variant: 'burgundy' | 'ivory' | 'blush';
  phaseOffset: number;
  withStem?: boolean;
}

export function buildBotanicalFlower(config: FlowerConfig): FlowerController {
  ensureSharedPetalAssets();

  const group = new THREE.Group();
  group.position.set(...config.position);
  group.rotation.set(...config.rotation);
  group.scale.setScalar(config.scale);

  const petalColor =
    config.variant === 'ivory'
      ? new THREE.Color('#e6d7c3')
      : config.variant === 'blush'
        ? new THREE.Color('#9c4a5d')
        : new THREE.Color('#ffffff');

  const emissiveColor =
    config.variant === 'ivory'
      ? new THREE.Color('#3a2a16')
      : config.variant === 'blush'
        ? new THREE.Color('#2c0913')
        : new THREE.Color('#1f040b');

  const petalMaterial = new THREE.MeshPhysicalMaterial({
    color: petalColor,
    map: config.variant === 'burgundy' ? sharedPetalTexture : null,
    roughness: config.variant === 'ivory' ? 0.58 : 0.72,
    metalness: 0.02,
    sheen: 0.65,
    sheenRoughness: 0.55,
    sheenColor:
      config.variant === 'ivory'
        ? new THREE.Color('#f7e3be')
        : new THREE.Color('#b5556a'),
    emissive: emissiveColor,
    emissiveIntensity: 0.14,
    side: THREE.DoubleSide,
  });

  const head = new THREE.Group();
  head.rotation.x = Math.PI * 0.22;
  group.add(head);

  // Warm illuminated golden botanical core & stamen halo
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#d9ba88',
    roughness: 0.3,
    metalness: 0.78,
    emissive: '#9b7130',
    emissiveIntensity: 0.55,
  });
  const coreGeo = new THREE.SphereGeometry(0.16, 14, 12);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.09;
  head.add(core);

  const stamenGeo = new THREE.SphereGeometry(0.03, 8, 8);
  const stamenGroup = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const dot = new THREE.Mesh(stamenGeo, coreMat);
    dot.position.set(Math.cos(a) * 0.19, 0.15 + (i % 2) * 0.04, Math.sin(a) * 0.19);
    stamenGroup.add(dot);
  }
  head.add(stamenGroup);

  const petalPivots: {
    pivot: THREE.Group;
    restTilt: number;
    openTilt: number;
    ringDelay: number;
  }[] = [];

  const rings = [
    { count: 5, radius: 0.08, y: 0.06, geo: sharedPetalGeoInner!, rest: 0.38, open: 0.92, delay: 0 },
    { count: 6, radius: 0.14, y: 0.03, geo: sharedPetalGeoMid!, rest: 0.66, open: 1.22, delay: 0.12 },
    { count: 7, radius: 0.21, y: 0.0, geo: sharedPetalGeoOuter!, rest: 0.95, open: 1.48, delay: 0.22 },
  ];

  rings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const yaw = (i / ring.count) * Math.PI * 2 + rIdx * 0.55;
      const radialWrap = new THREE.Group();
      radialWrap.rotation.y = yaw;
      head.add(radialWrap);

      const pivot = new THREE.Group();
      pivot.position.set(0, ring.y, ring.radius);
      pivot.rotation.x = ring.rest;
      radialWrap.add(pivot);

      const mesh = new THREE.Mesh(ring.geo, petalMaterial);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      pivot.add(mesh);

      petalPivots.push({
        pivot,
        restTilt: ring.rest,
        openTilt: ring.open,
        ringDelay: ring.delay,
      });
    }
  });

  // Calyx & optional graceful curved stem
  const sepalMat = new THREE.MeshStandardMaterial({
    color: '#1f3326',
    roughness: 0.78,
    metalness: 0.04,
  });
  const calyxGeo = new THREE.ConeGeometry(0.18, 0.24, 6);
  const calyx = new THREE.Mesh(calyxGeo, sepalMat);
  calyx.rotation.x = Math.PI;
  calyx.position.y = -0.1;
  head.add(calyx);

  const extraDisposables: (THREE.BufferGeometry | THREE.Material)[] = [
    coreGeo,
    stamenGeo,
    calyxGeo,
    petalMaterial,
    coreMat,
    sepalMat,
  ];

  if (config.withStem !== false) {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(0.08, -0.85, -0.06),
      new THREE.Vector3(-0.06, -1.65, 0.04),
      new THREE.Vector3(0.0, -2.25, -0.08),
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 14, 0.042, 7, false);
    const stem = new THREE.Mesh(stemGeo, sepalMat);
    head.add(stem);
    extraDisposables.push(stemGeo);
  }

  // Invisible simplified proxy sphere for responsive hover/touch raycasting
  const proxyGeo = new THREE.SphereGeometry(0.95, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = 0.24;
  hitProxy.userData = { type: 'flower', id: config.id };
  hitProxy.layers.set(1);
  head.add(hitProxy);
  extraDisposables.push(proxyGeo, proxyMat);

  const controller: FlowerController = {
    id: config.id,
    group,
    hitProxy,
    bloomTarget: 0,
    bloomCurrent: 0,
    phaseOffset: config.phaseOffset,
    baseY: config.position[1],
    baseRotX: config.rotation[0],
    baseRotY: config.rotation[1],
    baseRotZ: config.rotation[2],
    update(dt: number, elapsed: number, globalBloom: number) {
      const target = Math.max(this.bloomTarget, globalBloom);
      this.bloomCurrent = THREE.MathUtils.damp(this.bloomCurrent, target, 4.2, dt);

      const breathe = Math.sin(elapsed * 0.9 + this.phaseOffset) * 0.05;
      petalMaterial.emissiveIntensity = 0.12 + this.bloomCurrent * 0.42;

      for (let i = 0; i < petalPivots.length; i++) {
        const p = petalPivots[i];
        const eased = Math.max(0, Math.min(1, this.bloomCurrent * 1.15 - p.ringDelay * 0.5));
        p.pivot.rotation.x = THREE.MathUtils.lerp(p.restTilt, p.openTilt, eased) + breathe;
      }

      // Subtle floating drift & scale lift on hover bloom
      group.position.y = this.baseY + Math.sin(elapsed * 0.72 + this.phaseOffset) * 0.09 + this.bloomCurrent * 0.14;
      group.rotation.z = this.baseRotZ + Math.sin(elapsed * 0.55 + this.phaseOffset) * 0.04;
      group.rotation.y = this.baseRotY + Math.cos(elapsed * 0.42 + this.phaseOffset) * 0.08;
      group.scale.setScalar(config.scale * (1 + this.bloomCurrent * 0.11));
      stamenGroup.rotation.y = elapsed * (0.28 + this.bloomCurrent * 0.8);
    },
    dispose() {
      extraDisposables.forEach((d) => d.dispose());
    },
  };

  return controller;
}
