import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type ArtifactMode = 'data' | 'model' | 'api';

interface NeuralArtifactCanvasProps {
  mode: ArtifactMode;
  pulseSeq: number;
  onTriggerPulse?: () => void;
  fallbackImageSrc: string;
}

const PALETTE = {
  obsidianBg: 0x060907,
  plinthDark: 0x0d120e,
  plinthTop: 0x151d17,
  sage: new THREE.Color('#9CAF88'),
  sageBright: new THREE.Color('#DCE7CE'),
  sageDeep: new THREE.Color('#4E6140'),
  ivory: new THREE.Color('#F2EFE6'),
  titanium: 0x263128,
  glassEdge: 0x8ea37b,
};

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(242, 239, 230, 1)');
    grad.addColorStop(0.22, 'rgba(212, 226, 196, 0.72)');
    grad.addColorStop(0.55, 'rgba(156, 175, 136, 0.22)');
    grad.addColorStop(1, 'rgba(156, 175, 136, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorReflectionTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      8,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(176, 200, 152, 0.32)');
    grad.addColorStop(0.36, 'rgba(111, 133, 92, 0.14)');
    grad.addColorStop(0.7, 'rgba(30, 42, 32, 0.04)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deterministic pseudo-random helper so sculpture layout stays identical every load */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const NeuralArtifactCanvas: React.FC<NeuralArtifactCanvasProps> = ({
  mode,
  pulseSeq,
  onTriggerPulse,
  fallbackImageSrc,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const modeRef = useRef<ArtifactMode>(mode);
  modeRef.current = mode;

  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const onTriggerPulseRef = useRef(onTriggerPulse);
  onTriggerPulseRef.current = onTriggerPulse;

  const triggerExternalPulseRef = useRef<(() => void) | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const fallbackRef = useRef<HTMLImageElement | null>(null);

  // Trigger shockwave when pulseSeq increments
  useEffect(() => {
    if (pulseSeq > 0) {
      triggerExternalPulseRef.current?.();
    }
  }, [pulseSeq]);

  // Ensure reduced-motion mode immediately updates on mode switch
  useEffect(() => {
    renderOnceRef.current?.();
  }, [mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const initialRect = container.getBoundingClientRect();
    const width = Math.max(initialRect.width, 1);
    const height = Math.max(initialRect.height, 1);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    // Hide fallback photo once WebGL mounts cleanly
    if (fallbackRef.current) {
      fallbackRef.current.style.opacity = '0';
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(PALETTE.obsidianBg);
    scene.fog = new THREE.FogExp2(PALETTE.obsidianBg, 0.085);

    // Studio PBR reflection map (gives crisp luxury window highlights on smoked glass & metal)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.045);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 1.16, 7.75);
    camera.lookAt(0, -0.1, 0);

    // Studio Lighting Rig
    const ambient = new THREE.AmbientLight(0x9caf88, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf6f3ea, 2.2);
    keyLight.position.set(5, 7, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaec499, 1.65);
    rimLight.position.set(-5.5, 3.2, -4.5);
    scene.add(rimLight);

    const corePointLight = new THREE.PointLight(0xdce7ce, 3.2, 8.5, 1.8);
    corePointLight.position.set(0, 0.28, 0);
    scene.add(corePointLight);

    const uplightPoint = new THREE.PointLight(0x9caf88, 1.4, 5.5, 2);
    uplightPoint.position.set(0, -1.05, 0);
    scene.add(uplightPoint);

    // Track disposable resources
    const disposables: { dispose: () => void }[] = [envTarget];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const glowTex = track(createGlowSpriteTexture());
    const floorTex = track(createFloorReflectionTexture());

    // Gallery floor glow disc beneath plinth
    const floorGeo = track(new THREE.PlaneGeometry(7.2, 7.2));
    const floorMat = track(
      new THREE.MeshBasicMaterial({
        map: floorTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.52;
    scene.add(floorMesh);

    // Subtle circular museum turntable horizon ring
    const turntableRingGeo = track(new THREE.RingGeometry(1.92, 1.945, 72));
    const turntableRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x9caf88,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    const turntableRing = new THREE.Mesh(turntableRingGeo, turntableRingMat);
    turntableRing.rotation.x = -Math.PI / 2;
    turntableRing.position.y = -1.505;
    scene.add(turntableRing);

    // Root sculpture pivot (rotates on drag & gentle hover)
    const rootGroup = new THREE.Group();
    rootGroup.rotation.y = Math.PI * 0.21; // Dramatic 3/4 architectural angle
    rootGroup.rotation.x = 0.08;
    scene.add(rootGroup);

    // ------------------------------------------------------------------
    // 1. Stepped Obsidian Museum Plinth (grounded, multi-tier PBR)
    // ------------------------------------------------------------------
    const plinthGroup = new THREE.Group();
    plinthGroup.position.y = -1.52;
    rootGroup.add(plinthGroup);

    const plinthBaseMat = track(
      new THREE.MeshStandardMaterial({
        color: PALETTE.plinthDark,
        roughness: 0.62,
        metalness: 0.32,
      })
    );
    const plinthTopMat = track(
      new THREE.MeshStandardMaterial({
        color: PALETTE.plinthTop,
        roughness: 0.28,
        metalness: 0.65,
      })
    );
    const brassSageMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9caf88,
        roughness: 0.24,
        metalness: 0.88,
        emissive: 0x263220,
        emissiveIntensity: 0.35,
      })
    );

    const plinthTier1Geo = track(new THREE.BoxGeometry(2.58, 0.24, 2.58));
    const plinthTier1 = new THREE.Mesh(plinthTier1Geo, plinthBaseMat);
    plinthTier1.position.y = 0.12;
    plinthGroup.add(plinthTier1);

    const plinthTier2Geo = track(new THREE.BoxGeometry(2.44, 0.11, 2.44));
    const plinthTier2 = new THREE.Mesh(plinthTier2Geo, plinthTopMat);
    plinthTier2.position.y = 0.295;
    plinthGroup.add(plinthTier2);

    // Recessed brushed edge collar around plinth top
    const plinthEdgeGeo = track(new THREE.EdgesGeometry(plinthTier2Geo));
    const plinthEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: 0x9caf88,
        transparent: true,
        opacity: 0.42,
      })
    );
    const plinthEdges = new THREE.LineSegments(plinthEdgeGeo, plinthEdgeMat);
    plinthEdges.position.y = 0.295;
    plinthGroup.add(plinthEdges);

    // Glowing optical emitter well centered on top of plinth + machined metallic collar
    const collarGeo = track(new THREE.TorusGeometry(0.73, 0.018, 12, 64));
    const collarMesh = new THREE.Mesh(collarGeo, brassSageMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.357;
    plinthGroup.add(collarMesh);

    const wellGeo = track(new THREE.RingGeometry(0.42, 0.72, 48));
    const wellMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xc2d5ad,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const wellMesh = new THREE.Mesh(wellGeo, wellMat);
    wellMesh.rotation.x = -Math.PI / 2;
    wellMesh.position.y = 0.356;
    plinthGroup.add(wellMesh);

    const innerWellGeo = track(new THREE.CircleGeometry(0.42, 40));
    const innerWellMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x9caf88,
        transparent: true,
        opacity: 0.09,
      })
    );
    const innerWell = new THREE.Mesh(innerWellGeo, innerWellMat);
    innerWell.rotation.x = -Math.PI / 2;
    innerWell.position.y = 0.355;
    plinthGroup.add(innerWell);

    // ------------------------------------------------------------------
    // 2. Floating Smoked-Crystal Containment Cube + Precision Brackets
    // ------------------------------------------------------------------
    const cubeGroup = new THREE.Group();
    cubeGroup.position.y = 0.22;
    rootGroup.add(cubeGroup);

    const CUBE_SIZE = 2.02;
    const HALF = CUBE_SIZE / 2;

    // Outer optical crystal shell (crisp specular reflections via envMap without heavy transmission cost)
    const outerGlassGeo = track(new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE));
    const outerGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x162018,
        roughness: 0.06,
        metalness: 0.14,
        transparent: true,
        opacity: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        reflectivity: 1.0,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    const outerGlass = new THREE.Mesh(outerGlassGeo, outerGlassMat);
    cubeGroup.add(outerGlass);

    // Inner back-wall glass tint for realistic double-refraction museum depth
    const innerGlassGeo = track(new THREE.BoxGeometry(CUBE_SIZE * 0.96, CUBE_SIZE * 0.96, CUBE_SIZE * 0.96));
    const innerGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0a100c,
        roughness: 0.14,
        metalness: 0.08,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.BackSide,
      })
    );
    const innerGlass = new THREE.Mesh(innerGlassGeo, innerGlassMat);
    cubeGroup.add(innerGlass);

    // Fine chamfered sage-metallic edge wireframe rails
    const cubeEdgeGeo = track(new THREE.EdgesGeometry(outerGlassGeo));
    const cubeEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: PALETTE.glassEdge,
        transparent: true,
        opacity: 0.72,
      })
    );
    const cubeEdges = new THREE.LineSegments(cubeEdgeGeo, cubeEdgeMat);
    cubeGroup.add(cubeEdges);

    // 8 CNC-machined corner bracket caps (multi-part industrial luxury silhouette)
    const capArmGeo = track(new THREE.BoxGeometry(0.18, 0.028, 0.028));
    const bracketMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9caf88,
        roughness: 0.22,
        metalness: 0.92,
        emissive: 0x2d3b27,
        emissiveIntensity: 0.25,
      })
    );
    const cornerSigns = [-1, 1];
    for (const sx of cornerSigns) {
      for (const sy of cornerSigns) {
        for (const sz of cornerSigns) {
          const corner = new THREE.Group();
          corner.position.set(sx * HALF, sy * HALF, sz * HALF);

          const armX = new THREE.Mesh(capArmGeo, bracketMat);
          armX.position.set(-sx * 0.08, 0, 0);
          corner.add(armX);

          const armY = new THREE.Mesh(capArmGeo, bracketMat);
          armY.rotation.z = Math.PI / 2;
          armY.position.set(0, -sy * 0.08, 0);
          corner.add(armY);

          const armZ = new THREE.Mesh(capArmGeo, bracketMat);
          armZ.rotation.y = Math.PI / 2;
          armZ.position.set(0, 0, -sz * 0.08);
          corner.add(armZ);

          cubeGroup.add(corner);
        }
      }
    }

    // ------------------------------------------------------------------
    // 3. Sculpted 3D Neural Filaments + Instanced Synaptic Pulses
    // ------------------------------------------------------------------
    const filamentsGroup = new THREE.Group();
    cubeGroup.add(filamentsGroup);

    const rand = seededRandom(20261222);
    const filamentCurves: THREE.CatmullRomCurve3[] = [];
    const filamentMaterials: THREE.MeshStandardMaterial[] = [];
    const FILAMENT_COUNT = 18;

    for (let i = 0; i < FILAMENT_COUNT; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const yBias = ((i / FILAMENT_COUNT) - 0.5) * 1.15;
      const zBias = (rand() - 0.5) * 1.05;

      const pts = [
        new THREE.Vector3(-0.78 * side, yBias * 0.85 + (rand() - 0.5) * 0.35, zBias),
        new THREE.Vector3(
          -0.36 * side + (rand() - 0.5) * 0.25,
          yBias * 0.45 + Math.sin(i * 1.3) * 0.42,
          (rand() - 0.5) * 0.72
        ),
        new THREE.Vector3(
          (rand() - 0.5) * 0.22,
          (rand() - 0.5) * 0.38,
          (rand() - 0.5) * 0.38
        ),
        new THREE.Vector3(
          0.38 * side + (rand() - 0.5) * 0.22,
          -yBias * 0.4 + Math.cos(i * 1.1) * 0.42,
          (rand() - 0.5) * 0.7
        ),
        new THREE.Vector3(0.76 * side, -yBias * 0.78 + (rand() - 0.5) * 0.35, -zBias * 0.85),
      ];

      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      filamentCurves.push(curve);

      const radius = 0.0085 + (i % 3) * 0.0028;
      const tubeGeo = track(new THREE.TubeGeometry(curve, 34, radius, 6, false));
      const hueColor =
        i % 3 === 0 ? 0xf2efe6 : i % 3 === 1 ? 0xc2d5ad : 0x8ea779;
      const tubeMat = track(
        new THREE.MeshStandardMaterial({
          color: hueColor,
          emissive: hueColor,
          emissiveIntensity: 0.72,
          roughness: 0.25,
          metalness: 0.4,
          transparent: true,
          opacity: 0.82,
        })
      );
      filamentMaterials.push(tubeMat);
      filamentsGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    // Instanced luminous synaptic pulses traveling along the 18 neural filaments
    const PULSES_PER_FILAMENT = 3;
    const PULSE_COUNT = FILAMENT_COUNT * PULSES_PER_FILAMENT;
    const pulseGeo = track(new THREE.SphereGeometry(0.026, 8, 8));
    const pulseMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf6f3ea,
        transparent: true,
        opacity: 0.96,
      })
    );
    const pulseMesh = new THREE.InstancedMesh(pulseGeo, pulseMat, PULSE_COUNT);
    pulseMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const pulseSeeds = Array.from({ length: PULSE_COUNT }, (_, idx) => ({
      curveIdx: Math.floor(idx / PULSES_PER_FILAMENT),
      offset: (idx % PULSES_PER_FILAMENT) / PULSES_PER_FILAMENT + rand() * 0.14,
      speed: 0.14 + rand() * 0.16,
      dir: rand() > 0.28 ? 1 : -1,
    }));
    filamentsGroup.add(pulseMesh);

    // ------------------------------------------------------------------
    // 4. MODE: MODEL — Suspended Geodesic Neural Core Heart
    // ------------------------------------------------------------------
    const coreGroup = new THREE.Group();
    cubeGroup.add(coreGroup);

    const heartGeo = track(new THREE.OctahedronGeometry(0.32, 0));
    const heartMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2820,
        emissive: 0x9caf88,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.86,
      })
    );
    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    coreGroup.add(heartMesh);

    const cageGeo = track(new THREE.IcosahedronGeometry(0.46, 1));
    const cageEdgeGeo = track(new THREE.EdgesGeometry(cageGeo));
    const cageMat = track(
      new THREE.LineBasicMaterial({
        color: 0xdce7ce,
        transparent: true,
        opacity: 0.65,
      })
    );
    const cageMesh = new THREE.LineSegments(cageEdgeGeo, cageMat);
    coreGroup.add(cageMesh);

    const haloMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdce7ce,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const coreHalo = new THREE.Sprite(haloMat);
    coreHalo.scale.set(1.55, 1.55, 1);
    coreGroup.add(coreHalo);

    // ------------------------------------------------------------------
    // 5. MODE: DATA — Volumetric Tensor Lattice + Optical Scan Plane
    // ------------------------------------------------------------------
    const dataGroup = new THREE.Group();
    cubeGroup.add(dataGroup);

    const GRID = 6;
    const DATA_COUNT = GRID * GRID * GRID;
    const dataPositions = new Float32Array(DATA_COUNT * 3);
    const dataColors = new Float32Array(DATA_COUNT * 3);
    let dp = 0;
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        for (let z = 0; z < GRID; z++) {
          const px = (x / (GRID - 1) - 0.5) * 1.48;
          const py = (y / (GRID - 1) - 0.5) * 1.48;
          const pz = (z / (GRID - 1) - 0.5) * 1.48;
          dataPositions[dp * 3] = px;
          dataPositions[dp * 3 + 1] = py;
          dataPositions[dp * 3 + 2] = pz;

          const blend = (x + y + z) / ((GRID - 1) * 3);
          const col = PALETTE.sage.clone().lerp(PALETTE.ivory, blend * 0.72);
          dataColors[dp * 3] = col.r;
          dataColors[dp * 3 + 1] = col.g;
          dataColors[dp * 3 + 2] = col.b;
          dp++;
        }
      }
    }
    const dataGeo = track(new THREE.BufferGeometry());
    dataGeo.setAttribute('position', new THREE.BufferAttribute(dataPositions, 3));
    dataGeo.setAttribute('color', new THREE.BufferAttribute(dataColors, 3));
    const dataMat = track(
      new THREE.PointsMaterial({
        size: 0.088,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const dataPoints = new THREE.Points(dataGeo, dataMat);
    dataGroup.add(dataPoints);

    // Translucent horizontal optical scan slice
    const scanGeo = track(new THREE.PlaneGeometry(1.76, 1.76));
    const scanMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xc2d5ad,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const scanPlane = new THREE.Mesh(scanGeo, scanMat);
    scanPlane.rotation.x = Math.PI / 2;
    dataGroup.add(scanPlane);

    const scanBorderGeo = track(new THREE.EdgesGeometry(scanGeo));
    const scanBorderMat = track(
      new THREE.LineBasicMaterial({
        color: 0xf2efe6,
        transparent: true,
        opacity: 0,
      })
    );
    const scanBorder = new THREE.LineSegments(scanBorderGeo, scanBorderMat);
    scanPlane.add(scanBorder);

    // ------------------------------------------------------------------
    // 6. MODE: API — Precision Orbital Astrolabe Rings + Route Packets
    // ------------------------------------------------------------------
    const apiGroup = new THREE.Group();
    cubeGroup.add(apiGroup);

    const ringDefs = [
      { radius: 1.56, tube: 0.014, rx: Math.PI / 2.2, ry: 0.25, opacity: 0.86 },
      { radius: 1.78, tube: 0.011, rx: -0.62, ry: Math.PI / 3.4, opacity: 0.68 },
      { radius: 1.98, tube: 0.009, rx: Math.PI / 2, ry: -0.18, opacity: 0.5 },
    ];
    const apiRings: THREE.Mesh[] = [];
    const apiRingMats: THREE.MeshStandardMaterial[] = [];
    const apiPackets: { mesh: THREE.Mesh; ringIdx: number; speed: number; phase: number }[] = [];
    const packetGeo = track(new THREE.SphereGeometry(0.044, 12, 12));
    const packetMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf6f3ea,
        transparent: true,
        opacity: 0,
      })
    );

    ringDefs.forEach((def, idx) => {
      const rGeo = track(new THREE.TorusGeometry(def.radius, def.tube, 12, 96));
      const rMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x9caf88,
          emissive: 0x4e6140,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.9,
          transparent: true,
          opacity: 0,
        })
      );
      apiRingMats.push(rMat);

      const ringPivot = new THREE.Mesh(rGeo, rMat);
      ringPivot.rotation.set(def.rx, def.ry, 0);
      apiRings.push(ringPivot);
      apiGroup.add(ringPivot);

      // Two glowing endpoint packets orbiting each ring
      for (let p = 0; p < 2; p++) {
        const pkt = new THREE.Mesh(packetGeo, packetMat);
        ringPivot.add(pkt);
        apiPackets.push({
          mesh: pkt,
          ringIdx: idx,
          speed: (idx % 2 === 0 ? 1 : -1) * (0.95 + idx * 0.28),
          phase: p * Math.PI + idx * 1.1,
        });
      }
    });

    // ------------------------------------------------------------------
    // 7. Interactive Shockwave Pulse Ring (on Click / Trigger Pulse)
    // ------------------------------------------------------------------
    const shockGeo = track(new THREE.RingGeometry(0.28, 0.34, 64));
    const shockMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf2efe6,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    cubeGroup.add(shockRing);

    // ------------------------------------------------------------------
    // Animation & Interaction State
    // ------------------------------------------------------------------
    const dummy = new THREE.Object3D();
    const tmpPoint = new THREE.Vector3();

    let disposed = false;
    let contextLost = false;
    let isVisible = false;
    let isTabHidden = document.hidden;
    let isLoopActive = false;
    let frameId = 0;

    let startMs = performance.now();
    let lastMs = startMs;
    let pulseEnergy = 0; // 0..1 decaying ripple
    let shockProgress = 1; // 0 -> 1 expanding wave

    // Smooth cross-faded mode weights
    let wData = modeRef.current === 'data' ? 1 : 0;
    let wModel = modeRef.current === 'model' ? 1 : 0;
    let wApi = modeRef.current === 'api' ? 1 : 0;

    // Tactile drag & hover orbit state
    const baseRotY = Math.PI * 0.21;
    const baseRotX = 0.08;
    let targetRotY = baseRotY;
    let targetRotX = baseRotX;
    let hoverOffsetX = 0;
    let hoverOffsetY = 0;
    let isDragging = false;
    let dragMoved = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    function triggerPulse() {
      pulseEnergy = 1;
      shockProgress = 0;
      if (reducedRef.current) {
        updateScene(0, 0.016);
        renderer.render(scene, camera);
      } else {
        resumeLoop();
      }
    }
    triggerExternalPulseRef.current = triggerPulse;

    function updateScene(elapsed: number, delta: number) {
      const m = modeRef.current;
      const mix = reducedRef.current ? 1 : 1 - Math.exp(-5.8 * delta);

      wData += ((m === 'data' ? 1 : 0) - wData) * mix;
      wModel += ((m === 'model' ? 1 : 0) - wModel) * mix;
      wApi += ((m === 'api' ? 1 : 0) - wApi) * mix;

      // Decay pulse shockwave
      if (pulseEnergy > 0.001) {
        pulseEnergy = Math.max(0, pulseEnergy - delta * 1.15);
      }
      if (shockProgress < 1) {
        shockProgress = Math.min(1, shockProgress + delta * 1.35);
      }

      // Levitation motion of the crystal monolith above the plinth
      const floatY = reducedRef.current ? 0 : Math.sin(elapsed * 1.15) * 0.08;
      cubeGroup.position.y = 0.22 + floatY;

      // Smooth orbit damping (returns softly toward hover tilt after idle)
      const rotDamp = reducedRef.current ? 1 : 1 - Math.exp(-6 * delta);
      rootGroup.rotation.y +=
        (targetRotY + hoverOffsetX - rootGroup.rotation.y) * rotDamp;
      rootGroup.rotation.x +=
        (targetRotX + hoverOffsetY - rootGroup.rotation.x) * rotDamp;

      if (!isDragging && !reducedRef.current) {
        targetRotY += delta * 0.14; // Slow aristocratic museum turntable drift
      }

      // Update filaments & pulses
      const filamentVisibility = 0.28 + 0.72 * wModel + 0.42 * wApi + 0.35 * wData;
      const emissiveBoost = 0.48 + 0.75 * wModel + pulseEnergy * 1.45;
      for (let i = 0; i < FILAMENT_COUNT; i++) {
        filamentMaterials[i].opacity = Math.min(
          0.98,
          filamentVisibility * (0.72 + (i % 3) * 0.12)
        );
        filamentMaterials[i].emissiveIntensity = emissiveBoost;
      }

      const speedMult = 1 + wModel * 0.6 + wApi * 0.9 + pulseEnergy * 3.4;
      for (let p = 0; p < PULSE_COUNT; p++) {
        const s = pulseSeeds[p];
        const rawT =
          (s.offset + elapsed * s.speed * speedMult * s.dir) % 1;
        const t = rawT < 0 ? rawT + 1 : rawT;
        filamentCurves[s.curveIdx].getPoint(t, tmpPoint);
        dummy.position.copy(tmpPoint);
        const pulseSize =
          (0.68 + Math.sin(t * Math.PI) * 0.75) *
          (0.85 + wModel * 0.35 + pulseEnergy * 0.65);
        dummy.scale.setScalar(pulseSize);
        dummy.updateMatrix();
        pulseMesh.setMatrixAt(p, dummy.matrix);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;

      // Update MODEL core
      const coreScale = 0.2 + 0.8 * wModel + 0.26 * wApi + 0.2 * wData + pulseEnergy * 0.22;
      coreGroup.scale.setScalar(coreScale);
      heartMesh.rotation.y = elapsed * 0.65;
      heartMesh.rotation.x = Math.sin(elapsed * 0.48) * 0.35;
      heartMat.emissiveIntensity = 0.55 + wModel * 0.85 + pulseEnergy * 1.6;
      cageMesh.rotation.y = -elapsed * 0.36;
      cageMesh.rotation.z = elapsed * 0.22;
      cageMat.opacity = 0.18 + 0.62 * wModel + pulseEnergy * 0.3;
      const haloSize = (1.1 + 0.72 * wModel + pulseEnergy * 0.95) * (1 + Math.sin(elapsed * 1.8) * 0.06);
      coreHalo.scale.set(haloSize, haloSize, 1);
      haloMat.opacity = 0.24 + 0.52 * wModel + pulseEnergy * 0.32;

      // Update DATA matrix + optical scan slice
      dataMat.opacity = Math.min(0.95, wData * 0.92 + pulseEnergy * 0.18);
      dataGroup.rotation.y = elapsed * 0.12 * wData;
      const scanY = Math.sin(elapsed * 1.1) * 0.76;
      scanPlane.position.y = scanY;
      scanMat.opacity = wData * 0.095;
      scanBorderMat.opacity = wData * 0.58;

      // Update API orbital rings + traveling packets
      const apiScale = 0.68 + 0.32 * wApi;
      apiGroup.scale.setScalar(apiScale);
      apiRings.forEach((ring, idx) => {
        ring.rotation.z = elapsed * (idx % 2 === 0 ? 0.34 : -0.26) + idx * 0.9;
        apiRingMats[idx].opacity =
          ringDefs[idx].opacity * (0.04 + 0.96 * wApi) + pulseEnergy * 0.16;
      });
      packetMat.opacity = Math.min(1, wApi * 0.98 + pulseEnergy * 0.25);
      apiPackets.forEach((pkt) => {
        const def = ringDefs[pkt.ringIdx];
        const angle = elapsed * pkt.speed + pkt.phase;
        pkt.mesh.position.set(
          Math.cos(angle) * def.radius,
          Math.sin(angle) * def.radius,
          0
        );
        pkt.mesh.scale.setScalar(0.85 + pulseEnergy * 0.7);
      });

      // Update glass rails & well glow response to pulse
      cubeEdgeMat.opacity = 0.58 + wModel * 0.18 + pulseEnergy * 0.38;
      wellMat.opacity = 0.22 + 0.16 * wData + pulseEnergy * 0.35;
      corePointLight.intensity = 2.4 + wModel * 1.5 + pulseEnergy * 3.8;
      uplightPoint.intensity = 1.2 + wData * 0.9 + pulseEnergy * 1.8;

      // Shockwave ring faces camera smoothly
      if (shockProgress < 1) {
        shockRing.quaternion.copy(camera.quaternion);
        const sScale = 0.4 + shockProgress * 5.8;
        shockRing.scale.setScalar(sScale);
        shockMat.opacity = (1 - shockProgress) * 0.72;
      } else {
        shockMat.opacity = 0;
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function scheduleNext() {
      if (disposed || contextLost || !isVisible || isTabHidden || reducedRef.current) {
        isLoopActive = false;
        return;
      }
      isLoopActive = true;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    function resumeLoop() {
      if (disposed || contextLost || !isVisible || isTabHidden || reducedRef.current || isLoopActive) {
        return;
      }
      lastMs = performance.now();
      scheduleNext();
    }

    function tick() {
      if (disposed || contextLost || !isVisible || isTabHidden) {
        isLoopActive = false;
        return;
      }
      const now = performance.now();
      const delta = Math.min((now - lastMs) / 1000, 0.08);
      lastMs = now;
      const elapsed = (now - startMs) / 1000;

      updateScene(elapsed, delta);
      renderer.render(scene, camera);

      if (reducedRef.current) {
        isLoopActive = false;
        return;
      }
      scheduleNext();
    }

    renderOnceRef.current = () => {
      if (disposed || contextLost) return;
      if (reducedRef.current) {
        updateScene(0, 0.016);
        renderer.render(scene, camera);
      } else {
        resumeLoop();
      }
    };

    // Initial frame immediately so sculpture is crisp the instant it scrolls into view
    updateScene(0.2, 0.016);
    renderer.render(scene, camera);

    // Pause rendering when scrolled off-screen
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) resumeLoop();
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const onVisibility = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && isVisible) resumeLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Direct tactile orbit + click-to-pulse pointer controls
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        hoverOffsetX = nx * 0.14;
        hoverOffsetY = ny * 0.1;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) {
        dragMoved = true;
      }

      targetRotY += dx * 0.01;
      targetRotX = Math.max(-0.42, Math.min(0.55, targetRotX + dy * 0.008));

      if (reducedRef.current) {
        updateScene(0, 0.016);
        renderer.render(scene, camera);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      dom.style.cursor = 'grab';
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (!dragMoved) {
        triggerPulse();
        onTriggerPulseRef.current?.();
      }
    };

    const onPointerLeave = () => {
      hoverOffsetX = 0;
      hoverOffsetY = 0;
      if (isDragging) {
        isDragging = false;
        dom.style.cursor = 'grab';
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (fallbackRef.current) {
        fallbackRef.current.style.opacity = '1';
      }
    };
    const onContextRestored = () => {
      contextLost = false;
      if (fallbackRef.current) {
        fallbackRef.current.style.opacity = '0';
      }
      resumeLoop();
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver keeps aspect razor-sharp across every breakpoint
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr || cr.width < 1 || cr.height < 1) return;
      camera.aspect = cr.width / cr.height;
      camera.updateProjectionMatrix();
      renderer.setSize(cr.width, cr.height);
      if (reducedRef.current || !isLoopActive) {
        updateScene(0.2, 0.016);
        renderer.render(scene, camera);
      }
    });
    ro.observe(container);

    return () => {
      disposed = true;
      isLoopActive = false;
      triggerExternalPulseRef.current = null;
      renderOnceRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="neural-artifact-canvas"
      className="relative w-full h-full bg-[#060907] select-none"
    >
      {/* Zero-flash static fallback image (fades out as soon as WebGL mounts) */}
      <img
        ref={fallbackRef}
        src={fallbackImageSrc}
        alt="Abstract translucent glass neural core sculpture"
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center saturate-[0.35] hue-rotate-[-95deg] brightness-[0.95] contrast-[1.05] transition-opacity duration-500"
      />
    </div>
  );
};
