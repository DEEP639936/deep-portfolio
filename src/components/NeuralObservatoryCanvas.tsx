import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { interpolateObservatoryCamera } from '../utils/portfolioLogic';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface NeuralObservatoryCanvasProps {
  scrollProgress: number;
  theme?: 'light' | 'dark';
  paused?: boolean;
}

const SAGE = new THREE.Color('#9CAF88');
const SAGE_MID = new THREE.Color('#6F855C');
const SAGE_DEEP = new THREE.Color('#4E6140');
const OFF_WHITE = new THREE.Color('#DCE4D3');

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0, 0);

interface NodeSeed {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  scale: number;
  affinity: number; // 0 = gold-leaning, 1 = cyan-leaning
}

export const NeuralObservatoryCanvas: React.FC<
  NeuralObservatoryCanvasProps
> = ({ scrollProgress, theme = 'light', paused = false }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  const themeRef = useRef<'light' | 'dark'>(theme);
  themeRef.current = theme;

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const resumeFnRef = useRef<(() => void) | null>(null);
  const snapThemeFnRef = useRef<(() => void) | null>(null);

  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) via GPU renderer string
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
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

    const isMobile = window.innerWidth < 768;
    const nodeCount = isMobile ? 48 : 112;
    const starCount = isMobile ? 160 : 420;

    const bgLight = new THREE.Color(0xf7f5ef);
    const bgDark = new THREE.Color(0x0e130f);
    const initialBg = themeRef.current === 'dark' ? bgDark.clone() : bgLight.clone();
    const scene = new THREE.Scene();
    scene.background = initialBg;
    scene.fog = new THREE.FogExp2(initialBg.getHex(), 0.028);

    const camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    camera.position.set(0, 0.4, 15.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Procedural Studio Environment Map for metallic & crystalline reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Soft Botanical Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfcfaf5, 0x9caf88, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.4);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9caf88, 1.25);
    rimLight.position.set(-10, -4, -6);
    scene.add(rimLight);

    const voltRim = new THREE.DirectionalLight(0x6f855c, 0.9);
    voltRim.position.set(6, -8, -4);
    scene.add(voltRim);

    // 1. Composite Brushed-Sage Gyroscope & Wireframe Neural Orb
    const astrolabeGroup = new THREE.Group();
    astrolabeGroup.position.set(1.15, -0.1, -5.0);
    astrolabeGroup.scale.setScalar(0.92);

    const sageRingMat = new THREE.MeshPhysicalMaterial({
      color: 0x7d9468,
      emissive: 0x3b4a30,
      emissiveIntensity: 0.14,
      metalness: 0.55,
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const darkTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0x9caf88,
      emissive: 0x4e6140,
      emissiveIntensity: 0.12,
      metalness: 0.48,
      roughness: 0.38,
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x4e6140,
      emissive: 0x6f855c,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.4,
    });

    const outerRingGeo = new THREE.TorusGeometry(6.8, 0.032, 16, 128);
    const outerRing = new THREE.Mesh(outerRingGeo, sageRingMat);
    outerRing.rotation.x = Math.PI * 0.35;
    outerRing.rotation.y = Math.PI * 0.12;
    astrolabeGroup.add(outerRing);

    const midRingGeo = new THREE.TorusGeometry(5.1, 0.025, 16, 108);
    const midRing = new THREE.Mesh(midRingGeo, darkTitaniumMat);
    midRing.rotation.x = -Math.PI * 0.28;
    midRing.rotation.z = Math.PI * 0.22;
    astrolabeGroup.add(midRing);

    const innerRingGeo = new THREE.TorusGeometry(3.4, 0.022, 12, 96);
    const innerRing = new THREE.Mesh(innerRingGeo, sageRingMat);
    innerRing.rotation.y = Math.PI * 0.42;
    astrolabeGroup.add(innerRing);

    // Calibration beacon nodes mounted on the middle ring
    const beaconGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(Math.cos(angle) * 5.1, Math.sin(angle) * 5.1, 0);
      midRing.add(beacon);
    }

    // Precision architectural degree ticks around outer ring (InstancedMesh)
    const tickCount = 48;
    const tickGeo = new THREE.BoxGeometry(0.03, 0.26, 0.03);
    const tickMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.3,
      roughness: 0.4,
    });
    const instancedTicks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isCardinal = i % 12 === 0;
      const lenScale = isCardinal ? 1.75 : i % 4 === 0 ? 1.25 : 0.65;
      _dummy.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      _dummy.scale.set(1, lenScale, 1);
      _dummy.updateMatrix();
      instancedTicks.setMatrixAt(i, _dummy.matrix);
      instancedTicks.setColorAt(i, isCardinal ? SAGE_DEEP : SAGE);
    }
    instancedTicks.instanceMatrix.needsUpdate = true;
    if (instancedTicks.instanceColor) {
      instancedTicks.instanceColor.needsUpdate = true;
    }
    instancedTicks.computeBoundingSphere();
    outerRing.add(instancedTicks);

    // Sculpted Translucent Sage Crystal Core + Wireframe Neural Orb
    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(1.42, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x9caf88,
      emissive: 0x6f855c,
      emissiveIntensity: 0.12,
      metalness: 0.22,
      roughness: 0.26,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
      transparent: true,
      opacity: 0.34,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    const coreWireGeo = new THREE.IcosahedronGeometry(1.92, 1);
    const coreWireEdges = new THREE.EdgesGeometry(coreWireGeo);
    const coreWireMat = new THREE.LineBasicMaterial({
      color: 0x4e6140,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const coreCage = new THREE.LineSegments(coreWireEdges, coreWireMat);
    coreGroup.add(coreCage);

    const coreInnerGeo = new THREE.OctahedronGeometry(0.72, 0);
    const coreInnerMat = new THREE.MeshStandardMaterial({
      color: 0x5e734e,
      emissive: 0x9caf88,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.35,
      wireframe: true,
    });
    const coreHeart = new THREE.Mesh(coreInnerGeo, coreInnerMat);
    coreGroup.add(coreHeart);

    astrolabeGroup.add(coreGroup);

    // Soft botanical sage aura behind core
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const glowCtx = glowCanvas.getContext('2d');
    if (glowCtx) {
      const g = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(156, 175, 136, 0.34)');
      g.addColorStop(0.42, 'rgba(156, 175, 136, 0.16)');
      g.addColorStop(0.72, 'rgba(220, 228, 211, 0.08)');
      g.addColorStop(1, 'rgba(247, 245, 239, 0)');
      glowCtx.fillStyle = g;
      glowCtx.fillRect(0, 0, 128, 128);
    }
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    glowTex.colorSpace = THREE.SRGBColorSpace;
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const coreHalo = new THREE.Sprite(glowMat);
    coreHalo.scale.set(14.5, 14.5, 1);
    coreHalo.position.set(0, 0, -3.5);
    astrolabeGroup.add(coreHalo);

    scene.add(astrolabeGroup);

    // 2. Neural Constellation Nodes (InstancedMesh)
    const constellationGroup = new THREE.Group();
    scene.add(constellationGroup);

    const nodeSeeds: NodeSeed[] = [];
    // Deterministic Fibonacci-sphere + depth-shell distribution for clean visual structure
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const t = i / nodeCount;
      const y = 1 - t * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const shellRadius = 4.2 + (i % 4) * 1.85;

      nodeSeeds.push({
        baseX: Math.cos(theta) * radiusAtY * shellRadius * 1.35,
        baseY: y * shellRadius * 0.92,
        baseZ: Math.sin(theta) * radiusAtY * shellRadius - 4.0,
        phase: (i * 0.73) % (Math.PI * 2),
        speed: 0.45 + (i % 5) * 0.14,
        scale: 0.72 + (i % 3) * 0.3,
        affinity: (i % 7) / 6,
      });
    }

    const nodeGeo = new THREE.IcosahedronGeometry(0.062, 1);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.25,
    });
    const instancedNodes = new THREE.InstancedMesh(
      nodeGeo,
      nodeMat,
      nodeCount
    );
    instancedNodes.frustumCulled = false;

    for (let i = 0; i < nodeCount; i++) {
      const s = nodeSeeds[i];
      _dummy.position.set(s.baseX, s.baseY, s.baseZ);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instancedNodes.setMatrixAt(i, _dummy.matrix);
      _tempColor.copy(SAGE).lerp(SAGE_MID, s.affinity);
      if (i % 7 === 0) _tempColor.copy(SAGE_DEEP);
      if (i % 13 === 0) _tempColor.copy(OFF_WHITE);
      instancedNodes.setColorAt(i, _tempColor);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    if (instancedNodes.instanceColor) {
      instancedNodes.instanceColor.needsUpdate = true;
    }
    instancedNodes.computeBoundingSphere();
    constellationGroup.add(instancedNodes);

    // 3. Synaptic Links (LineSegments between nearby nodes)
    const linkPairs: [number, number][] = [];
    const maxDistanceSq = 4.6 * 4.6;
    for (let i = 0; i < nodeCount; i++) {
      let connections = 0;
      for (let j = i + 1; j < nodeCount; j++) {
        const dx = nodeSeeds[i].baseX - nodeSeeds[j].baseX;
        const dy = nodeSeeds[i].baseY - nodeSeeds[j].baseY;
        const dz = nodeSeeds[i].baseZ - nodeSeeds[j].baseZ;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < maxDistanceSq && connections < 3) {
          linkPairs.push([i, j]);
          connections++;
        }
      }
    }

    const linkPositions = new Float32Array(linkPairs.length * 6);
    const linkColors = new Float32Array(linkPairs.length * 6);
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(linkPositions, 3)
    );
    linkGeo.setAttribute('color', new THREE.BufferAttribute(linkColors, 3));

    const linkMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const linkSegments = new THREE.LineSegments(linkGeo, linkMat);
    linkSegments.frustumCulled = false;
    constellationGroup.add(linkSegments);

    // 3b. Traveling Synaptic Signal Packets racing along neural links
    const pulseCount = Math.min(isMobile ? 16 : 32, linkPairs.length);
    const pulseGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const instancedPulses = new THREE.InstancedMesh(
      pulseGeo,
      pulseMat,
      Math.max(1, pulseCount)
    );
    instancedPulses.frustumCulled = false;
    const pulseSeeds = Array.from({ length: pulseCount }, (_, idx) => ({
      linkIdx: Math.floor((idx / Math.max(1, pulseCount)) * linkPairs.length),
      speed: 0.34 + (idx % 5) * 0.08,
      offset: (idx * 0.37) % 1,
      tone: idx % 3,
    }));
    for (let i = 0; i < pulseCount; i++) {
      const t = pulseSeeds[i].tone;
      instancedPulses.setColorAt(
        i,
        t === 0 ? SAGE_DEEP : t === 1 ? SAGE_MID : SAGE
      );
    }
    if (instancedPulses.instanceColor) {
      instancedPulses.instanceColor.needsUpdate = true;
    }
    if (pulseCount > 0) {
      constellationGroup.add(instancedPulses);
    }

    // 4. Deep Starfield Dust
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const angle = i * 2.39996;
      const dist = 10 + ((i * 19) % 26);
      starPositions[i * 3] = Math.cos(angle) * dist;
      starPositions[i * 3 + 1] = (((i * 37) % 100) / 100 - 0.5) * 26;
      starPositions[i * 3 + 2] = Math.sin(angle) * dist - 6;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(starPositions, 3)
    );
    // Procedural circular radial texture for starfield points (no square particles)
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 32;
    starCanvas.height = 32;
    const starCtx = starCanvas.getContext('2d');
    if (starCtx) {
      const grad = starCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.6)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      starCtx.fillStyle = grad;
      starCtx.fillRect(0, 0, 32, 32);
    }
    const starSprite = new THREE.CanvasTexture(starCanvas);
    starSprite.colorSpace = THREE.SRGBColorSpace;

    const starMat = new THREE.PointsMaterial({
      color: 0x7d9468,
      size: 0.14,
      map: starSprite,
      transparent: true,
      opacity: 0.48,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Event listeners: pointer parallax, resize, WebGL context loss
    const onPointerMove = (e: PointerEvent) => {
      if (reducedRef.current) return;
      mouseRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      if (reducedRef.current) {
        renderer.render(scene, camera);
      }
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      if (!disposed && !reducedRef.current) {
        lastMs = performance.now();
        frameId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    let frameId = 0;
    let disposed = false;
    let isLoopActive = false;
    let isTabHidden = document.hidden;
    const startMs = performance.now();
    let lastMs = startMs;

    const scheduleNext = () => {
      if (disposed || contextLost || reducedRef.current || pausedRef.current || isTabHidden) {
        isLoopActive = false;
        return;
      }
      isLoopActive = true;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const resumeLoop = () => {
      if (disposed || contextLost || reducedRef.current || pausedRef.current || isTabHidden || isLoopActive) {
        return;
      }
      lastMs = performance.now();
      scheduleNext();
    };
    resumeFnRef.current = resumeLoop;

    const snapTheme = () => {
      if (disposed || contextLost) return;
      const isDark = themeRef.current === 'dark';
      const targetBg = isDark ? bgDark : bgLight;
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(targetBg);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(targetBg);
      }
      hemiLight.intensity = isDark ? 0.65 : 1.35;
      starMat.opacity = isDark ? 0.68 : 0.48;
      if (reducedRef.current || pausedRef.current) {
        renderer.render(scene, camera);
      }
    };
    snapThemeFnRef.current = snapTheme;

    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden) {
        resumeLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    function updateScene(elapsed: number, delta: number) {
      const progress = scrollRef.current;
      const camData = interpolateObservatoryCamera(progress);
      const isDark = themeRef.current === 'dark';

      // Smooth theme transition inside the 3D scene
      const targetBg = isDark ? bgDark : bgLight;
      const bgLerp = reducedRef.current ? 1 : 1 - Math.exp(-10.5 * delta);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, bgLerp);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(targetBg, bgLerp);
      }
      hemiLight.intensity = THREE.MathUtils.lerp(
        hemiLight.intensity,
        isDark ? 0.65 : 1.35,
        bgLerp
      );
      starMat.opacity = THREE.MathUtils.lerp(
        starMat.opacity,
        isDark ? 0.68 : 0.48,
        bgLerp
      );

      // Smooth pointer parallax
      const damp = 1 - Math.exp(-3.5 * delta);
      mouseRef.current.x +=
        (mouseRef.current.targetX - mouseRef.current.x) * damp;
      mouseRef.current.y +=
        (mouseRef.current.targetY - mouseRef.current.y) * damp;

      const px = mouseRef.current.x * 0.9;
      const py = -mouseRef.current.y * 0.65;

      _targetCam.set(
        camData.cameraPos[0] + px,
        camData.cameraPos[1] + py,
        camData.cameraPos[2]
      );
      _targetLook.set(
        camData.lookAt[0] + px * 0.25,
        camData.lookAt[1] + py * 0.25,
        camData.lookAt[2]
      );

      const camDamp = 1 - Math.exp(-4.5 * delta);
      camera.position.lerp(_targetCam, camDamp);
      _currentLook.lerp(_targetLook, camDamp);
      camera.lookAt(_currentLook);

      // Gentle observatory rotation
      constellationGroup.rotation.y = elapsed * 0.042 + progress * 0.65;
      constellationGroup.rotation.x = Math.sin(elapsed * 0.08) * 0.05;
      astrolabeGroup.rotation.y = -elapsed * 0.055;
      outerRing.rotation.z = elapsed * 0.04;
      midRing.rotation.y = elapsed * 0.06;
      innerRing.rotation.x = elapsed * 0.05;
      coreGroup.rotation.y = elapsed * 0.24;
      coreGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.22;
      coreCage.rotation.y = -elapsed * 0.16;
      coreHeart.rotation.z = elapsed * 0.42;
      coreHeart.rotation.y = -elapsed * 0.35;
      const haloScale = 14.0 + Math.sin(elapsed * 0.7) * 0.9;
      coreHalo.scale.set(haloScale, haloScale, 1);
      starField.rotation.y = elapsed * 0.012;

      // Region-based color shift: odd regions lean cyan, even regions lean gold
      const cyanBias = 0.28 + 0.44 * (0.5 + 0.5 * Math.sin(progress * Math.PI * 3.2));

      // Update node positions & colors
      const posAttr = linkGeo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = linkGeo.getAttribute('color') as THREE.BufferAttribute;

      for (let i = 0; i < nodeCount; i++) {
        const s = nodeSeeds[i];
        const pulse = Math.sin(elapsed * s.speed + s.phase);
        const nx = s.baseX + Math.cos(elapsed * 0.35 + s.phase) * 0.14;
        const ny = s.baseY + pulse * 0.16;
        const nz = s.baseZ + Math.sin(elapsed * 0.3 + s.phase) * 0.14;

        _dummy.position.set(nx, ny, nz);
        _dummy.scale.setScalar(s.scale * (1 + pulse * 0.12));
        _dummy.updateMatrix();
        instancedNodes.setMatrixAt(i, _dummy.matrix);

        const blend = Math.min(1, Math.max(0, s.affinity * 0.65 + cyanBias * 0.35));
        _tempColor.copy(SAGE).lerp(SAGE_MID, blend);
        if (i % 7 === 0) {
          _tempColor.lerp(SAGE_DEEP, 0.72);
        } else if (pulse > 0.8) {
          _tempColor.lerp(OFF_WHITE, 0.45);
        }
        instancedNodes.setColorAt(i, _tempColor);
      }
      instancedNodes.instanceMatrix.needsUpdate = true;
      if (instancedNodes.instanceColor) {
        instancedNodes.instanceColor.needsUpdate = true;
      }

      // Update synaptic link endpoints
      for (let k = 0; k < linkPairs.length; k++) {
        const [aIdx, bIdx] = linkPairs[k];
        const sa = nodeSeeds[aIdx];
        const sb = nodeSeeds[bIdx];

        const ax = sa.baseX + Math.cos(elapsed * 0.35 + sa.phase) * 0.14;
        const ay = sa.baseY + Math.sin(elapsed * sa.speed + sa.phase) * 0.16;
        const az = sa.baseZ + Math.sin(elapsed * 0.3 + sa.phase) * 0.14;

        const bx = sb.baseX + Math.cos(elapsed * 0.35 + sb.phase) * 0.14;
        const by = sb.baseY + Math.sin(elapsed * sb.speed + sb.phase) * 0.16;
        const bz = sb.baseZ + Math.sin(elapsed * 0.3 + sb.phase) * 0.14;

        const idx = k * 2;
        posAttr.setXYZ(idx, ax, ay, az);
        posAttr.setXYZ(idx + 1, bx, by, bz);

        const linkMix = (sa.affinity + sb.affinity) * 0.5 * 0.6 + cyanBias * 0.4;
        _tempColor.copy(SAGE).lerp(
          k % 3 === 0 ? SAGE_DEEP : SAGE_MID,
          Math.min(1, linkMix)
        );
        colAttr.setXYZ(idx, _tempColor.r, _tempColor.g, _tempColor.b);
        colAttr.setXYZ(idx + 1, _tempColor.r, _tempColor.g, _tempColor.b);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      // Advance traveling synaptic light packets along active links
      if (pulseCount > 0) {
        for (let p = 0; p < pulseCount; p++) {
          const ps = pulseSeeds[p];
          const [aIdx, bIdx] = linkPairs[ps.linkIdx];
          const sa = nodeSeeds[aIdx];
          const sb = nodeSeeds[bIdx];
          const t = (elapsed * ps.speed + ps.offset) % 1;

          const ax = sa.baseX + Math.cos(elapsed * 0.35 + sa.phase) * 0.14;
          const ay = sa.baseY + Math.sin(elapsed * sa.speed + sa.phase) * 0.16;
          const az = sa.baseZ + Math.sin(elapsed * 0.3 + sa.phase) * 0.14;
          const bx = sb.baseX + Math.cos(elapsed * 0.35 + sb.phase) * 0.14;
          const by = sb.baseY + Math.sin(elapsed * sb.speed + sb.phase) * 0.16;
          const bz = sb.baseZ + Math.sin(elapsed * 0.3 + sb.phase) * 0.14;

          _dummy.position.set(
            ax + (bx - ax) * t,
            ay + (by - ay) * t,
            az + (bz - az) * t
          );
          _dummy.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.8);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          instancedPulses.setMatrixAt(p, _dummy.matrix);
        }
        instancedPulses.instanceMatrix.needsUpdate = true;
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

    function tick() {
      if (disposed || contextLost || pausedRef.current || isTabHidden) {
        isLoopActive = false;
        return;
      }
      const now = performance.now();
      const delta = Math.min((now - lastMs) / 1000, 0.1);
      lastMs = now;
      const elapsed = (now - startMs) / 1000;

      if (reducedRef.current) {
        updateScene(0, 0.016);
        renderer.render(scene, camera);
        isLoopActive = false;
        return; // Halt continuous loop when reduced-motion is preferred
      }

      updateScene(elapsed, delta);
      renderer.render(scene, camera);
      scheduleNext();
    }

    // Initial render
    updateScene(0, 0.016);
    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      isLoopActive = false;
      resumeFnRef.current = null;
      snapThemeFnRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        onContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );

      outerRingGeo.dispose();
      midRingGeo.dispose();
      innerRingGeo.dispose();
      beaconGeo.dispose();
      tickGeo.dispose();
      tickMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      coreWireGeo.dispose();
      coreWireEdges.dispose();
      coreWireMat.dispose();
      coreInnerGeo.dispose();
      coreInnerMat.dispose();
      glowTex.dispose();
      glowMat.dispose();
      sageRingMat.dispose();
      darkTitaniumMat.dispose();
      beaconMat.dispose();

      nodeGeo.dispose();
      nodeMat.dispose();
      linkGeo.dispose();
      linkMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      starSprite.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (!paused) {
      resumeFnRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    snapThemeFnRef.current?.();
  }, [theme]);

  return (
    <div
      data-testid="neural-observatory-canvas"
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    >
      <div ref={mountRef} className="absolute inset-0" />
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(ellipse 68% 72% at 24% 44%, rgba(14, 19, 15, 0.76) 0%, rgba(14, 19, 15, 0.52) 52%, rgba(14, 19, 15, 0.84) 100%)'
              : 'radial-gradient(ellipse 68% 72% at 24% 44%, rgba(247, 245, 239, 0.72) 0%, rgba(247, 245, 239, 0.34) 52%, rgba(247, 245, 239, 0.78) 100%)',
        }}
      />
    </div>
  );
};
