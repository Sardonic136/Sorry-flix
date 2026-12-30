import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, ChevronDown, ChevronUp, Music, RotateCcw, Sparkles, VolumeX } from 'lucide-react';
import { buildBotanicalFlower, type FlowerController } from './flowerBuilder';
import { buildSorryTypography, type LetterController } from './letterBuilder';
import { audioEngine } from '../../utils/audioEngine';

interface InteractiveSorryArtProps {
  onBack: () => void;
}

const _pointerNdc = new THREE.Vector2();
const _dummy = new THREE.Object3D();

export function InteractiveSorryArt({ onBack }: InteractiveSorryArtProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [bloomActive, setBloomActive] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<string>('Move or touch to unfold the scene');
  const manualBloomRef = useRef(false);
  const resetViewRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Detect software WebGL strictly for rendering cost / pacing
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0609');
    scene.fog = new THREE.FogExp2('#0c0609', 0.048);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0.35, width < 640 ? 11.4 : 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.appendChild(renderer.domElement);

    // Procedural studio environment for genuine champagne-gold reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight('#d9c8d0', '#1e0b12', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffe4bc', 2.4);
    keyLight.position.set(4.5, 6.2, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#9c2845', 1.45);
    rimLight.position.set(-5.5, 3.0, -4.5);
    scene.add(rimLight);

    const sweepLight = new THREE.PointLight('#e6cfa7', 3.0, 11, 1.4);
    sweepLight.position.set(-4, 0.6, 2.2);
    scene.add(sweepLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Grounded dark velvet disc plinth beneath the sculptural composition
    const plinthGeo = new THREE.CylinderGeometry(6.2, 6.6, 0.18, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#0e070a',
      roughness: 0.94,
      metalness: 0.06,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -2.32;
    worldGroup.add(plinth);

    const ringGeo = new THREE.RingGeometry(4.35, 4.41, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#d4b584',
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -2.22;
    worldGroup.add(ring);

    // Dimensional SORRY typography centerpiece
    const letterGroup = new THREE.Group();
    worldGroup.add(letterGroup);
    const letters: LetterController[] = buildSorryTypography();
    letters.forEach((l) => letterGroup.add(l.group));

    // Invisible central bloom hit plane behind SORRY lettering
    const centerProxyGeo = new THREE.PlaneGeometry(7.6, 2.6);
    const centerProxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const centerProxy = new THREE.Mesh(centerProxyGeo, centerProxyMat);
    centerProxy.position.set(0, 0.08, -0.35);
    centerProxy.userData = { type: 'center', id: 'sorry-center' };
    centerProxy.layers.set(1);
    worldGroup.add(centerProxy);

    // Composite 3D botanical flowers surrounding the typography (kept clear of header eyebrow)
    const flowers: FlowerController[] = [
      buildBotanicalFlower({ id: 'fl-1', position: [-4.1, 1.32, -0.75], rotation: [0.32, 0.5, 0.24], scale: 0.84, variant: 'burgundy', phaseOffset: 0.2 }),
      buildBotanicalFlower({ id: 'fl-2', position: [4.1, 1.24, -0.7], rotation: [0.28, -0.5, -0.22], scale: 0.84, variant: 'ivory', phaseOffset: 1.4 }),
      buildBotanicalFlower({ id: 'fl-3', position: [-4.25, -1.25, 0.25], rotation: [0.15, 0.72, 0.14], scale: 0.92, variant: 'blush', phaseOffset: 2.3 }),
      buildBotanicalFlower({ id: 'fl-4', position: [4.25, -1.22, 0.3], rotation: [0.2, -0.65, -0.18], scale: 0.9, variant: 'burgundy', phaseOffset: 3.1 }),
      buildBotanicalFlower({ id: 'fl-5', position: [-1.85, -1.85, 0.65], rotation: [0.28, 0.25, 0.1], scale: 0.68, variant: 'ivory', phaseOffset: 0.9, withStem: false }),
      buildBotanicalFlower({ id: 'fl-6', position: [1.95, -1.82, 0.58], rotation: [0.28, -0.3, -0.1], scale: 0.72, variant: 'blush', phaseOffset: 4.1, withStem: false }),
      buildBotanicalFlower({ id: 'fl-7', position: [-2.45, 1.65, -1.35], rotation: [0.36, 0.28, 0.2], scale: 0.6, variant: 'burgundy', phaseOffset: 1.9, withStem: false }),
      buildBotanicalFlower({ id: 'fl-8', position: [2.5, 1.68, -1.38], rotation: [0.36, -0.26, -0.2], scale: 0.62, variant: 'burgundy', phaseOffset: 5.0, withStem: false }),
    ];
    flowers.forEach((f) => worldGroup.add(f.group));

    // Drifting instanced floating petals
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, -0.18);
    petalShape.bezierCurveTo(0.14, -0.06, 0.12, 0.12, 0, 0.2);
    petalShape.bezierCurveTo(-0.12, 0.12, -0.14, -0.06, 0, -0.18);
    const petalGeo = new THREE.ShapeGeometry(petalShape, 8);
    const petalMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.58,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const petalCount = 54;
    const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalMesh.frustumCulled = false;

    const petalData = Array.from({ length: petalCount }, (_, i) => {
      const hue = i % 3;
      petalMesh.setColorAt(
        i,
        new THREE.Color(hue === 0 ? '#8f263e' : hue === 1 ? '#d4b584' : '#d28998')
      );
      return {
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.5) * 7.5,
        z: (Math.random() - 0.5) * 6 - 0.6,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        speed: 0.18 + Math.random() * 0.28,
        drift: 0.4 + Math.random() * 0.6,
        scale: 0.75 + Math.random() * 0.9,
      };
    });
    if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
    worldGroup.add(petalMesh);

    // Golden gathering particles that react to cursor & central bloom
    const particleCount = 240;
    const basePositions = new Float32Array(particleCount * 3);
    const positions = new Float32Array(particleCount * 3);
    const gatherTargets = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const bx = (Math.random() - 0.5) * 13;
      const by = (Math.random() - 0.5) * 7.2;
      const bz = (Math.random() - 0.5) * 6.5 - 0.4;
      basePositions[i * 3] = bx;
      basePositions[i * 3 + 1] = by;
      basePositions[i * 3 + 2] = bz;
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;

      // Halo ring tightly surrounding SORRY lettering during bloom
      const ang = (i / particleCount) * Math.PI * 2;
      gatherTargets[i * 3] = Math.cos(ang) * (2.6 + (i % 7) * 0.24);
      gatherTargets[i * 3 + 1] = Math.sin(ang) * (0.95 + (i % 5) * 0.15) + 0.06;
      gatherTargets[i * 3 + 2] = (Math.random() - 0.5) * 1.1 + 0.2;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const moteCanvas = document.createElement('canvas');
    moteCanvas.width = 64;
    moteCanvas.height = 64;
    const mCtx = moteCanvas.getContext('2d');
    if (mCtx) {
      const mGrad = mCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
      mGrad.addColorStop(0, 'rgba(255, 240, 208, 1)');
      mGrad.addColorStop(0.35, 'rgba(212, 181, 132, 0.75)');
      mGrad.addColorStop(1, 'rgba(212, 181, 132, 0)');
      mCtx.fillStyle = mGrad;
      mCtx.fillRect(0, 0, 64, 64);
    }
    const moteTexture = new THREE.CanvasTexture(moteCanvas);
    moteTexture.colorSpace = THREE.SRGBColorSpace;

    const particleMat = new THREE.PointsMaterial({
      color: '#f2dcb3',
      map: moteTexture,
      size: 0.22,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    worldGroup.add(particles);

    // Raycaster strictly on layer 1 proxy meshes
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const interactables: THREE.Object3D[] = [
      ...letters.map((l) => l.hitProxy),
      ...flowers.map((f) => f.hitProxy),
      centerProxy,
    ];

    let targetPointerX = 0;
    let targetPointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let centralBloomCurrent = 0;
    let centerHover = false;
    let activeHint = '';
    let lastRaycast = 0;

    const runRaycast = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      targetPointerX = _pointerNdc.x;
      targetPointerY = _pointerNdc.y;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);

      letters.forEach((l) => { l.hoverTarget = 0; });
      flowers.forEach((f) => { f.bloomTarget = 0; });
      centerHover = false;
      let nextHint = 'Move or touch to unfold the scene';

      for (const hit of hits) {
        const meta = hit.object.userData as { type?: string; id?: string };
        if (meta.type === 'letter') {
          const letter = letters.find((l) => l.id === meta.id);
          if (letter) {
            letter.hoverTarget = 1;
            nextHint = `Illuminating "${letter.char}"`;
            break;
          }
        } else if (meta.type === 'flower') {
          const flower = flowers.find((f) => f.id === meta.id);
          if (flower) {
            flower.bloomTarget = 1;
            nextHint = 'Blooming petals';
            break;
          }
        } else if (meta.type === 'center') {
          centerHover = true;
          nextHint = 'Central bloom sequence active';
        }
      }

      if (nextHint !== activeHint) {
        activeHint = nextHint;
        setHoveredLabel(nextHint);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 40) return;
      lastRaycast = now;
      runRaycast(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
      centerHover = false;
      letters.forEach((l) => { l.hoverTarget = 0; });
      flowers.forEach((f) => { f.bloomTarget = 0; });
      if (activeHint !== 'Move or touch to unfold the scene') {
        activeHint = 'Move or touch to unfold the scene';
        setHoveredLabel(activeHint);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      runRaycast(e.clientX, e.clientY);
      if (e.pointerType === 'touch') {
        manualBloomRef.current = !manualBloomRef.current;
        setBloomActive(manualBloomRef.current);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 11.4 : w < 1024 ? 9.4 : 8.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Paced animation loop (uses afterDraw on software WebGL)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += prefersReduced ? dt * 0.2 : dt;

      if (resetViewRef.current) {
        targetPointerX = 0;
        targetPointerY = 0;
        resetViewRef.current = false;
      }

      smoothPointerX = THREE.MathUtils.damp(smoothPointerX, targetPointerX, 3.6, dt);
      smoothPointerY = THREE.MathUtils.damp(smoothPointerY, targetPointerY, 3.6, dt);

      // Subtle 3D parallax camera & world shift
      const baseZ = (container.clientWidth || window.innerWidth) < 640 ? 11.4 : 8.2;
      camera.position.x = smoothPointerX * 0.72;
      camera.position.y = 0.35 + smoothPointerY * 0.42;
      camera.position.z = baseZ - centralBloomCurrent * 0.45;
      camera.lookAt(0, 0.02, 0);

      const bloomTarget = centerHover || manualBloomRef.current ? 1 : 0;
      centralBloomCurrent = THREE.MathUtils.damp(centralBloomCurrent, bloomTarget, 2.8, dt);

      // Smooth champagne-gold light sweeping through the letters
      const sweepX = Math.sin(elapsed * (0.45 + centralBloomCurrent * 0.55)) * 4.4;
      sweepLight.position.set(sweepX, 0.5 + Math.cos(elapsed * 0.5) * 0.3, 2.4);
      sweepLight.intensity = 2.6 + centralBloomCurrent * 2.2;

      // Update letters & flowers
      letters.forEach((l) => l.update(dt, elapsed, centralBloomCurrent, sweepX));
      flowers.forEach((f) => f.update(dt, elapsed, centralBloomCurrent * 0.92));

      // Update drifting instanced petals
      for (let i = 0; i < petalCount; i++) {
        const p = petalData[i];
        p.y -= p.speed * dt * (prefersReduced ? 0.3 : 1);
        if (p.y < -3.8) p.y = 3.8;
        const swayX = p.x + Math.sin(elapsed * p.drift + i) * 0.35 + smoothPointerX * 0.45;
        const swayY = p.y + smoothPointerY * 0.25;
        _dummy.position.set(swayX, swayY, p.z);
        _dummy.rotation.set(
          p.rx + elapsed * 0.4 * p.drift,
          p.ry + elapsed * 0.55 * p.drift,
          p.rz
        );
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // Gather golden particles smoothly around SORRY during central bloom
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const ix = i * 3;
        const targetX = THREE.MathUtils.lerp(
          basePositions[ix] + smoothPointerX * 0.6,
          gatherTargets[ix],
          centralBloomCurrent
        );
        const targetY = THREE.MathUtils.lerp(
          basePositions[ix + 1] + Math.sin(elapsed * 0.6 + i) * 0.28 + smoothPointerY * 0.4,
          gatherTargets[ix + 1] + Math.sin(elapsed * 1.4 + i) * 0.14,
          centralBloomCurrent
        );
        const targetZ = THREE.MathUtils.lerp(
          basePositions[ix + 2],
          gatherTargets[ix + 2],
          centralBloomCurrent
        );
        arr[ix] = THREE.MathUtils.damp(arr[ix], targetX, 2.4, dt);
        arr[ix + 1] = THREE.MathUtils.damp(arr[ix + 1], targetY, 2.4, dt);
        arr[ix + 2] = THREE.MathUtils.damp(arr[ix + 2], targetZ, 2.4, dt);
      }
      posAttr.needsUpdate = true;
      particleMat.opacity = 0.52 + centralBloomCurrent * 0.36;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      letters.forEach((l) => l.dispose());
      flowers.forEach((f) => f.dispose());
      plinthGeo.dispose();
      plinthMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      centerProxyGeo.dispose();
      centerProxyMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      moteTexture.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      audioEngine.stop();
    };
  }, []);

  const handleToggleBloom = () => {
    const next = !bloomActive;
    setBloomActive(next);
    manualBloomRef.current = next;
  };

  const handleToggleAudio = async () => {
    if (audioOn) {
      audioEngine.stop();
      setAudioOn(false);
    } else {
      audioEngine.setVolume(0.36);
      await audioEngine.playPreset('artwork_ethereal');
      setAudioOn(true);
    }
  };

  const handleReset = () => {
    manualBloomRef.current = false;
    setBloomActive(false);
    resetViewRef.current = true;
  };

  return (
    <section
      aria-label="Episode 04: The Interactive Creative Sorry"
      data-testid="ep04-interactive-art"
      data-bloom={bloomActive ? 'active' : 'resting'}
      className="relative w-full min-h-screen h-[100dvh] bg-[#0c0609] overflow-hidden select-none"
    >
      {/* Dedicated isolated WebGL mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top minimal overlay: Back to Episodes */}
      <div className="absolute top-20 left-5 sm:left-8 z-20 flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            audioEngine.stop();
            onBack();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#f5efe6] bg-[#141316]/90 hover:bg-[#4a1220] border border-[#f5efe6]/20 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Episodes</span>
        </button>
      </div>

      {/* Top-center quiet title */}
      <div className="pointer-events-none absolute top-20 inset-x-0 z-10 text-center px-6 hidden sm:block">
        <p className="text-[11px] tracking-[0.26em] text-[#d4b584] uppercase">
          Episode 04 · Interactive Sculpture
        </p>
      </div>

      {/* Exact required signature placed cleanly beneath the SORRY sculpture */}
      <div className="pointer-events-none absolute bottom-28 sm:bottom-32 inset-x-0 z-10 text-center px-4">
        <p className="font-display italic text-sm sm:text-base tracking-[0.14em] text-[#d4b584]">
          — Animated By Baggo
        </p>
        <p className="mt-1.5 text-[11px] tracking-wide text-[#c8bfb2]/80">
          {hoveredLabel}
        </p>
      </div>

      {/* Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#c8bfb2] hover:text-[#f5efe6] bg-[#141316]/92 border border-[#f5efe6]/15 rounded-sm cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2.5 bg-[#141316]/95 border border-[#f5efe6]/15 rounded-sm shadow-xl">
            <button
              type="button"
              onClick={handleToggleBloom}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                bloomActive
                  ? 'bg-[#6e1b2f] text-[#f5efe6] border border-[#d4b584]/50'
                  : 'bg-[#1d1b20] hover:bg-[#4a1220] text-[#f5efe6] border border-[#f5efe6]/12'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#d4b584]" />
              <span>{bloomActive ? 'Rest Sculpture' : 'Bloom Sequence'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleToggleAudio()}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                audioOn
                  ? 'bg-[#4a1220] text-[#f5efe6] border border-[#d4b584]/45'
                  : 'bg-[#1d1b20] hover:bg-[#2a272e] text-[#c8bfb2] hover:text-[#f5efe6] border border-[#f5efe6]/12'
              }`}
            >
              {audioOn ? <Music className="w-3.5 h-3.5 text-[#d4b584]" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{audioOn ? 'Mute Ambient' : 'Ambient Score'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#c8bfb2] hover:text-[#f5efe6] bg-[#1d1b20] hover:bg-[#2a272e] border border-[#f5efe6]/12 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset View</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
