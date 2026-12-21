import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  EXPERIENCE_CONFIG,
  computeIntroPhaseState,
  markIntroSeenInSession,
} from '../config/experienceConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface GrandEntryIntroProps {
  onComplete: () => void;
}

const _sage = new THREE.Color(EXPERIENCE_CONFIG.palette.sage);
const _offWhite = new THREE.Color(EXPERIENCE_CONFIG.palette.bg);
const _sageDeep = new THREE.Color(EXPERIENCE_CONFIG.palette.sageDeep);
const _tmpCol = new THREE.Color();

/**
 * Samples 3D target points forming the user's name via an offscreen 2D canvas.
 */
function sampleNameParticleTargets(
  text: string,
  count: number
): Float32Array<ArrayBuffer> {
  const targets = new Float32Array(count * 3);
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (!ctx) return targets;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 84px "Space Grotesk", "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  let img: Uint8ClampedArray;
  try {
    img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  } catch {
    return targets;
  }
  const lit: Array<[number, number]> = [];
  const step = 3;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const idx = (y * canvas.width + x) * 4;
      if (img[idx] > 140) {
        lit.push([x, y]);
      }
    }
  }

  if (lit.length === 0) return targets;

  // Deterministic pseudo-random sampling across lit pixels
  for (let i = 0; i < count; i++) {
    const pick = lit[(i * 7919) % lit.length];
    const nx = (pick[0] / canvas.width - 0.5) * 14.5;
    const ny = -(pick[1] / canvas.height - 0.5) * 3.55;
    const nz = ((i % 7) - 3) * 0.045;
    targets[i * 3] = nx;
    targets[i * 3 + 1] = ny + 0.15;
    targets[i * 3 + 2] = nz;
  }

  return targets;
}

export const GrandEntryIntro: React.FC<GrandEntryIntroProps> = ({
  onComplete,
}) => {
  const reducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  const [phase, setPhase] = useState(() =>
    computeIntroPhaseState(0, EXPERIENCE_CONFIG.intro.durationMs)
  );
  const [reducedExiting, setReducedExiting] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    markIntroSeenInSession();
    onComplete();
  };

  // Allow Escape or Enter to skip cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reduced-motion path: short calm fade
  useEffect(() => {
    if (!reducedMotion) return;
    const fadeTimer = window.setTimeout(() => setReducedExiting(true), 600);
    const doneTimer = window.setTimeout(
      () => finishIntro(),
      EXPERIENCE_CONFIG.intro.reducedMotionDurationMs
    );
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Full 3D Grand Entry Sequence with particle convergence into "DEEP BUTANI"
  useEffect(() => {
    if (reducedMotion) return;
    const container = mountRef.current;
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

    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile
      ? EXPERIENCE_CONFIG.intro.particleCountMobile
      : EXPERIENCE_CONFIG.intro.particleCountDesktop;
    const linkNodeCount = isMobile
      ? EXPERIENCE_CONFIG.intro.linkNodeCountMobile
      : EXPERIENCE_CONFIG.intro.linkNodeCountDesktop;
    const durationMs = EXPERIENCE_CONFIG.intro.durationMs;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141b16);
    scene.fog = new THREE.FogExp2(0x141b16, 0.03);

    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, isMobile ? 21 : 14);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      // Fallback: continue timeline with CSS typography even if WebGL is disabled
    }

    // Build Three.js scene resources if WebGL is available
    let particleGeo: THREE.BufferGeometry | null = null;
    let particleMat: THREE.PointsMaterial | null = null;
    let particleTex: THREE.CanvasTexture | null = null;
    let lineGeo: THREE.BufferGeometry | null = null;
    let lineMat: THREE.LineBasicMaterial | null = null;
    let lineSegments: THREE.LineSegments | null = null;

    let originPositions = new Float32Array(particleCount * 3);
    let currentPositions = new Float32Array(particleCount * 3);
    let targetPositions = new Float32Array(particleCount * 3);
    const linkNodeOrigins = new Float32Array(linkNodeCount * 3);
    const linkPairs: Array<[number, number]> = [];

    if (renderer) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      // Soft circular particle sprite
      const dotCanvas = document.createElement('canvas');
      dotCanvas.width = 48;
      dotCanvas.height = 48;
      const dCtx = dotCanvas.getContext('2d');
      if (dCtx) {
        const g = dCtx.createRadialGradient(24, 24, 2, 24, 24, 24);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        dCtx.fillStyle = g;
        dCtx.fillRect(0, 0, 48, 48);
      }
      particleTex = new THREE.CanvasTexture(dotCanvas);
      particleTex.colorSpace = THREE.SRGBColorSpace;

      targetPositions = sampleNameParticleTargets(
        EXPERIENCE_CONFIG.intro.displayName,
        particleCount
      );
      const colors = new Float32Array(particleCount * 3);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));

      for (let i = 0; i < particleCount; i++) {
        const t = i / particleCount;
        const y = 1 - t * 2;
        const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const radius = 5.5 + (i % 5) * 2.25;

        const ox = Math.cos(theta) * rAtY * radius * 1.42;
        const oy = y * radius * 0.86;
        const oz = Math.sin(theta) * rAtY * radius * 0.85 - 4.2;
        originPositions[i * 3] = ox;
        originPositions[i * 3 + 1] = oy;
        originPositions[i * 3 + 2] = oz;
        currentPositions[i * 3] = ox;
        currentPositions[i * 3 + 1] = oy;
        currentPositions[i * 3 + 2] = oz;

        const m = (i % 10) / 10;
        if (m < 0.5) {
          _tmpCol.copy(_sage).lerp(_offWhite, m / 0.5);
        } else {
          _tmpCol.copy(_offWhite).lerp(_sageDeep, (m - 0.5) / 0.5);
        }
        colors[i * 3] = _tmpCol.r;
        colors[i * 3 + 1] = _tmpCol.g;
        colors[i * 3 + 2] = _tmpCol.b;
      }

      particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(currentPositions, 3)
      );
      particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      particleMat = new THREE.PointsMaterial({
        size: isMobile ? 0.16 : 0.115,
        map: particleTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });

      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      // Ambient pulsing neural links behind converging particles
      for (let i = 0; i < linkNodeCount; i++) {
        const idx = Math.floor((i / linkNodeCount) * particleCount);
        linkNodeOrigins[i * 3] = originPositions[idx * 3] * 0.9;
        linkNodeOrigins[i * 3 + 1] = originPositions[idx * 3 + 1] * 0.9;
        linkNodeOrigins[i * 3 + 2] = originPositions[idx * 3 + 2] * 0.9;
      }
      for (let i = 0; i < linkNodeCount; i++) {
        let edges = 0;
        for (let j = i + 1; j < linkNodeCount && edges < 3; j++) {
          const dx = linkNodeOrigins[i * 3] - linkNodeOrigins[j * 3];
          const dy = linkNodeOrigins[i * 3 + 1] - linkNodeOrigins[j * 3 + 1];
          const dz = linkNodeOrigins[i * 3 + 2] - linkNodeOrigins[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < 64) {
            linkPairs.push([i, j]);
            edges++;
          }
        }
      }

      const linePos = new Float32Array(linkPairs.length * 6);
      for (let k = 0; k < linkPairs.length; k++) {
        const [a, b] = linkPairs[k];
        linePos[k * 6] = linkNodeOrigins[a * 3];
        linePos[k * 6 + 1] = linkNodeOrigins[a * 3 + 1];
        linePos[k * 6 + 2] = linkNodeOrigins[a * 3 + 2];
        linePos[k * 6 + 3] = linkNodeOrigins[b * 3];
        linePos[k * 6 + 4] = linkNodeOrigins[b * 3 + 1];
        linePos[k * 6 + 5] = linkNodeOrigins[b * 3 + 2];
      }
      lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      lineMat = new THREE.LineBasicMaterial({
        color: 0x9caf88,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      lineSegments = new THREE.LineSegments(lineGeo, lineMat);
      scene.add(lineSegments);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    }

    const onResize = () => {
      if (!renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
    };
    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    window.addEventListener('resize', onResize);
    renderer?.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer?.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    const startMs = performance.now();
    let lastUiUpdateMs = 0;

    function afterDraw(cb: () => void) {
      if (!renderer) return;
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
      if (disposed) return;
      const now = performance.now();
      const elapsedMs = now - startMs;
      const elapsedSec = elapsedMs / 1000;
      const next = computeIntroPhaseState(elapsedMs, durationMs);

      // Update React UI at ~24fps to avoid overhead during smooth WebGL frames
      if (now - lastUiUpdateMs > 42 || next.t >= 1) {
        lastUiUpdateMs = now;
        setPhase(next);
      }

      if (renderer && !contextLost && particleGeo && particleMat && lineMat && lineSegments) {
        const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
        const c = next.converge;
        const fly = next.exitProgress;

        // Swirl before locking into "DEEP BUTANI", then fly-through zoom on exit
        const swirlAmt = (1 - c) * 0.45;
        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3;
          const ox = originPositions[i3];
          const oy = originPositions[i3 + 1];
          const oz = originPositions[i3 + 2];

          const cosA = Math.cos(elapsedSec * 0.35 * swirlAmt);
          const sinA = Math.sin(elapsedSec * 0.35 * swirlAmt);
          const rx = ox * cosA - oz * sinA;
          const rz = ox * sinA + oz * cosA;

          const tx = targetPositions[i3];
          const ty = targetPositions[i3 + 1];
          const tz = targetPositions[i3 + 2];

          let px = rx + (tx - rx) * c;
          let py = oy + (ty - oy) * c;
          let pz = rz + (tz - rz) * c;

          if (fly > 0) {
            pz += fly * 18;
            px *= 1 + fly * 0.35;
            py *= 1 + fly * 0.35;
          }

          posAttr.setXYZ(i, px, py, pz);
        }
        posAttr.needsUpdate = true;

        particleMat.opacity = 0.92 * (1 - fly * 0.95);
        lineSegments.rotation.y = elapsedSec * 0.16;
        lineSegments.rotation.x = Math.sin(elapsedSec * 0.25) * 0.08;
        lineMat.opacity = Math.max(0.02, (1 - c * 0.8) * 0.32 * (1 - fly));

        // Subtle camera fly-through toward the converged name
        camera.position.z =
          (isMobile ? 21 : 14) - c * (isMobile ? 2.4 : 1.5) - fly * 8.5;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
      }

      if (elapsedMs >= durationMs) {
        finishIntro();
        return;
      }

      if (renderer && isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      particleGeo?.dispose();
      particleMat?.dispose();
      particleTex?.dispose();
      lineGeo?.dispose();
      lineMat?.dispose();
      renderer?.dispose();
      if (renderer && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: reducedExiting ? 0 : 1 }}
        transition={{ duration: 0.4 }}
        role="status"
        aria-label="Introducing Deep Butani"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141B16] text-[#F7F5EF]"
      >
        <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-[0.14em] text-[#F7F5EF]">
          {EXPERIENCE_CONFIG.intro.displayName}
        </h2>
        <p className="mt-3 font-mono-label text-sm tracking-[0.22em] text-[#9CAF88] uppercase">
          {EXPERIENCE_CONFIG.intro.subtitle}
        </p>
      </motion.div>
    );
  }

  const typedLine = EXPERIENCE_CONFIG.intro.terminalLine.slice(
    0,
    Math.ceil(EXPERIENCE_CONFIG.intro.terminalLine.length * phase.typedCharsRatio)
  );

  return (
    <div
      role="status"
      aria-label="Grand entry intro sequence"
      className="fixed inset-0 z-50 overflow-hidden bg-[#141B16] text-[#F7F5EF]"
      style={{
        opacity: phase.exiting ? Math.max(0, 1 - phase.exitProgress) : 1,
        transform: phase.exiting
          ? `scale(${1 + phase.exitProgress * 0.08})`
          : 'scale(1)',
        transition: 'opacity 140ms linear, transform 140ms linear',
      }}
    >
      {/* Isolated Three.js Neural Particle Canvas */}
      <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />

      {/* Atmospheric Sage Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 64% 48% at 50% 50%, rgba(156, 175, 136, 0.16) 0%, rgba(111, 133, 92, 0.08) 42%, rgba(20, 27, 22, 0.88) 100%)',
        }}
      />

      {/* Cinematic Split Shutter Vignette Bars (open subtly on exit) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#141B16] to-transparent transition-transform duration-500"
        style={{
          transform: phase.exiting ? 'translateY(-100%)' : 'translateY(0)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#141B16] to-transparent transition-transform duration-500"
        style={{
          transform: phase.exiting ? 'translateY(100%)' : 'translateY(0)',
        }}
      />

      {/* Center Stage Typography */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        {/* Terminal initialization line + 0-100% counter */}
        <div
          className="absolute top-[22%] sm:top-[24%] flex flex-col items-center gap-3 w-full max-w-md transition-opacity duration-500"
          style={{ opacity: phase.nameReveal ? 0.72 : 1 }}
        >
          <p className="font-mono-label text-xs sm:text-sm tracking-wider text-[#9CAF88] min-h-[1.5rem] whitespace-nowrap">
            {typedLine}
            <span className="inline-block w-2 h-3.5 bg-[#9CAF88] ml-1 align-middle" />
          </p>

          <div className="w-64 sm:w-80 flex flex-col gap-1.5">
            <div className="h-[2px] w-full bg-[#F7F5EF]/15 overflow-hidden rounded-full">
              <div
                className="h-full bg-gradient-to-r from-[#6F855C] via-[#9CAF88] to-[#F7F5EF] origin-left transition-transform duration-75"
                style={{ transform: `scaleX(${phase.progressPct / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono-label text-[#C4CEB8]">
              <span className="truncate">
                {EXPERIENCE_CONFIG.intro.terminalSubline}
              </span>
              <span className="text-[#F7F5EF] tabular-nums ml-3">
                {phase.progressPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Converged Name & Subtitle */}
        <div className="relative flex flex-col items-center gap-4 mt-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-16 -inset-y-8 rounded-full transition-opacity duration-700"
            style={{
              opacity: phase.nameReveal ? 1 : 0,
              background:
                'radial-gradient(ellipse 65% 55% at 50% 45%, rgba(156, 175, 136, 0.24) 0%, rgba(247, 245, 239, 0.08) 48%, transparent 78%)',
            }}
          />
          <div className="relative py-1">
            <h1
              className={`font-display font-bold tracking-[0.16em] text-4xl sm:text-6xl md:text-7xl select-none transition-all duration-700 ease-out ${
                phase.nameReveal
                  ? 'opacity-100 translate-y-0 intro-glitch-once'
                  : 'opacity-0 translate-y-6'
              }`}
              style={{
                background:
                  'linear-gradient(95deg, #F7F5EF 0%, #D8E2CE 48%, #9CAF88 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {EXPERIENCE_CONFIG.intro.displayName}
            </h1>
          </div>

          <p
            className={`font-mono-label text-xs sm:text-base tracking-[0.34em] uppercase transition-all duration-500 ${
              phase.subtitleReveal
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3'
            }`}
            style={{ color: '#9CAF88' }}
          >
            <span className="intro-shimmer-text">
              {EXPERIENCE_CONFIG.intro.subtitle}
            </span>
          </p>
        </div>
      </div>

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={finishIntro}
        className="absolute bottom-8 right-6 sm:right-10 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#9CAF88]/40 bg-[#1B241E]/90 text-xs font-mono-label tracking-wider text-[#E5EBE0] hover:text-[#F7F5EF] hover:border-[#9CAF88] transition-colors cursor-pointer"
      >
        <span>Skip Intro</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
