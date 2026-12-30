import * as THREE from 'three';

export interface LetterController {
  id: string;
  char: string;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  hoverTarget: number;
  hoverCurrent: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  index: number;
  update: (dt: number, elapsed: number, centralBloom: number, lightX: number) => void;
  dispose: () => void;
}

/**
 * Hand-crafted serif-inspired vector shapes for dimensional SORRY typography.
 * Built purely with THREE.Shape + ExtrudeGeometry so there are zero external font JSON fetches.
 */
function createLetterShapes(char: string): THREE.Shape[] {
  const s = new THREE.Shape();

  if (char === 'S') {
    // Graceful sculpted S curve using ribbon path
    const path = [
      [0.44, 0.78],
      [0.34, 0.96],
      [0.02, 1.04],
      [-0.3, 0.96],
      [-0.42, 0.7],
      [-0.34, 0.42],
      [-0.08, 0.22],
      [0.18, 0.04],
      [0.4, -0.18],
      [0.42, -0.52],
      [0.24, -0.82],
      [-0.06, -0.92],
      [-0.38, -0.82],
      [-0.48, -0.56],
      [-0.28, -0.48],
      [-0.2, -0.66],
      [-0.02, -0.74],
      [0.18, -0.64],
      [0.22, -0.42],
      [0.12, -0.22],
      [-0.14, -0.02],
      [-0.38, 0.2],
      [-0.48, 0.5],
      [-0.38, 0.86],
      [-0.06, 1.06],
      [0.32, 1.02],
      [0.52, 0.84],
    ];
    // Use clean thick cubic stroke-derived outline via points
    return [buildRibbonShape([
      new THREE.Vector2(0.36, 0.76),
      new THREE.Vector2(0.18, 0.95),
      new THREE.Vector2(-0.14, 0.95),
      new THREE.Vector2(-0.34, 0.72),
      new THREE.Vector2(-0.26, 0.40),
      new THREE.Vector2(0.0, 0.16),
      new THREE.Vector2(0.28, -0.08),
      new THREE.Vector2(0.34, -0.48),
      new THREE.Vector2(0.14, -0.78),
      new THREE.Vector2(-0.18, -0.78),
      new THREE.Vector2(-0.38, -0.56),
    ], 0.24)];
  }

  if (char === 'O') {
    const outer = new THREE.Shape();
    outer.absellipse(0, 0.08, 0.54, 0.88, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0.08, 0.30, 0.64, 0, Math.PI * 2, true, 0);
    outer.holes.push(hole);
    return [outer];
  }

  if (char === 'R') {
    const stem = new THREE.Shape();
    stem.moveTo(-0.42, -0.82);
    stem.lineTo(-0.18, -0.82);
    stem.lineTo(-0.18, 0.94);
    stem.lineTo(-0.42, 0.94);
    stem.closePath();

    // Serif bars on stem
    const topCap = new THREE.Shape();
    topCap.moveTo(-0.54, 0.86);
    topCap.lineTo(-0.08, 0.86);
    topCap.lineTo(-0.08, 0.96);
    topCap.lineTo(-0.54, 0.96);
    topCap.closePath();

    const botCap = new THREE.Shape();
    botCap.moveTo(-0.54, -0.82);
    botCap.lineTo(-0.06, -0.82);
    botCap.lineTo(-0.06, -0.72);
    botCap.lineTo(-0.54, -0.72);
    botCap.closePath();

    const bowl = buildRibbonShape(
      [
        new THREE.Vector2(-0.22, 0.86),
        new THREE.Vector2(0.14, 0.86),
        new THREE.Vector2(0.36, 0.68),
        new THREE.Vector2(0.38, 0.42),
        new THREE.Vector2(0.18, 0.22),
        new THREE.Vector2(-0.22, 0.16),
      ],
      0.21
    );

    const leg = buildRibbonShape(
      [
        new THREE.Vector2(0.02, 0.16),
        new THREE.Vector2(0.24, -0.28),
        new THREE.Vector2(0.42, -0.74),
      ],
      0.22
    );

    return [stem, topCap, botCap, bowl, leg];
  }

  if (char === 'Y') {
    const leftArm = buildRibbonShape(
      [
        new THREE.Vector2(-0.44, 0.88),
        new THREE.Vector2(-0.2, 0.42),
        new THREE.Vector2(0.0, 0.04),
      ],
      0.22
    );
    const rightArm = buildRibbonShape(
      [
        new THREE.Vector2(0.44, 0.88),
        new THREE.Vector2(0.2, 0.42),
        new THREE.Vector2(0.0, 0.04),
      ],
      0.22
    );
    const trunk = new THREE.Shape();
    trunk.moveTo(-0.12, -0.82);
    trunk.lineTo(0.12, -0.82);
    trunk.lineTo(0.12, 0.12);
    trunk.lineTo(-0.12, 0.12);
    trunk.closePath();

    const foot = new THREE.Shape();
    foot.moveTo(-0.26, -0.82);
    foot.lineTo(0.26, -0.82);
    foot.lineTo(0.26, -0.72);
    foot.lineTo(-0.26, -0.72);
    foot.closePath();

    return [leftArm, rightArm, trunk, foot];
  }

  return [s];
}

function buildRibbonShape(points: THREE.Vector2[], width: number): THREE.Shape {
  const curve = new THREE.SplineCurve(points);
  const samples = Math.max(22, points.length * 6);
  const halfW = width * 0.5;
  const left: THREE.Vector2[] = [];
  const right: THREE.Vector2[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const n = new THREE.Vector2(-tan.y, tan.x);
    left.push(p.clone().addScaledVector(n, halfW));
    right.push(p.clone().addScaledVector(n, -halfW));
  }

  const shape = new THREE.Shape();
  shape.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i++) {
    shape.lineTo(left[i].x, left[i].y);
  }
  for (let i = right.length - 1; i >= 0; i--) {
    shape.lineTo(right[i].x, right[i].y);
  }
  shape.closePath();
  return shape;
}

export function buildSorryTypography(): LetterController[] {
  const word = 'SORRY';
  const spacing = 1.48;
  const totalWidth = (word.length - 1) * spacing;
  const controllers: LetterController[] = [];

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 3,
    curveSegments: 16,
  };

  word.split('').forEach((char, idx) => {
    const id = `letter-${idx}-${char}`;
    const baseX = idx * spacing - totalWidth / 2;
    const baseY = 0.06;
    const baseZ = 0;

    const group = new THREE.Group();
    group.position.set(baseX, baseY, baseZ);

    const faceMat = new THREE.MeshPhysicalMaterial({
      color: '#f5ece0',
      roughness: 0.34,
      metalness: 0.14,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      emissive: new THREE.Color('#d4b584'),
      emissiveIntensity: 0.04,
    });

    const sideGoldMat = new THREE.MeshStandardMaterial({
      color: '#d4b584',
      roughness: 0.2,
      metalness: 0.92,
      emissive: new THREE.Color('#6b4d22'),
      emissiveIntensity: 0.08,
    });

    const shapes = createLetterShapes(char);
    const disposables: (THREE.BufferGeometry | THREE.Material)[] = [faceMat, sideGoldMat];

    shapes.forEach((shape) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geo.translate(0, 0, -0.14);
      const mesh = new THREE.Mesh(geo, [faceMat, sideGoldMat]);
      group.add(mesh);
      disposables.push(geo);
    });

    // Invisible proxy collider for crisp independent hover/touch raycasting
    const proxyGeo = new THREE.BoxGeometry(1.24, 2.05, 0.72);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
    hitProxy.position.set(0, 0.06, 0);
    hitProxy.userData = { type: 'letter', id };
    hitProxy.layers.set(1);
    group.add(hitProxy);
    disposables.push(proxyGeo, proxyMat);

    controllers.push({
      id,
      char,
      group,
      hitProxy,
      hoverTarget: 0,
      hoverCurrent: 0,
      baseX,
      baseY,
      baseZ,
      index: idx,
      update(dt: number, elapsed: number, centralBloom: number, lightX: number) {
        this.hoverCurrent = THREE.MathUtils.damp(this.hoverCurrent, this.hoverTarget, 6.0, dt);

        const floatY = Math.sin(elapsed * 0.8 + this.index * 0.7) * 0.045;
        const distToSweep = Math.abs(lightX - this.baseX);
        const sweepGlow = Math.max(0, 1 - distToSweep / 2.2) * (0.28 + centralBloom * 0.55);

        const lift = this.hoverCurrent * 0.24 + centralBloom * 0.08;
        const zPop = this.hoverCurrent * 0.42 + centralBloom * 0.14;
        const scale = 1 + this.hoverCurrent * 0.1 + centralBloom * 0.035;

        group.position.set(this.baseX, this.baseY + floatY + lift, this.baseZ + zPop);
        group.scale.setScalar(scale);
        group.rotation.y = THREE.MathUtils.damp(
          group.rotation.y,
          this.hoverCurrent * (this.index % 2 === 0 ? 0.18 : -0.18),
          5.0,
          dt
        );
        group.rotation.x = THREE.MathUtils.damp(
          group.rotation.x,
          -this.hoverCurrent * 0.09,
          5.0,
          dt
        );

        faceMat.emissiveIntensity = 0.03 + this.hoverCurrent * 0.24 + sweepGlow * 0.22;
        sideGoldMat.emissiveIntensity = 0.08 + this.hoverCurrent * 0.45 + sweepGlow * 0.5;
      },
      dispose() {
        disposables.forEach((d) => d.dispose());
      },
    });
  });

  return controllers;
}
