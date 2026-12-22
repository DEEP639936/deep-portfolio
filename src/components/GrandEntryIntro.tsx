import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { Icon } from './icons/LuxuryIcons';
import {
  NEURAL_AWAKENING_CONFIG,
  computeAwakeningBeat,
  selectParticleBudget,
  type AwakeningBeatState,
} from '../config/neuralAwakeningConfig';
import { markIntroSeenInSession } from '../config/experienceConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface GrandEntryIntroProps {
  onComplete: () => void;
}

interface TextTargets {
  positions: Float32Array<ArrayBuffer>;
  colors: Float32Array<ArrayBuffer>;
  edgeWeight: Float32Array<ArrayBuffer>;
  halfWidth: number;
  solidCanvas: HTMLCanvasElement;
  planeWidth: number;
  planeHeight: number;
  planeCenterX: number;
  planeCenterY: number;
  glyphMinU: number;
  glyphMaxU: number;
}

// Reusable module-scope math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _tmpVec = new THREE.Vector3();
const _tmpCol = new THREE.Color();

const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uBirth;
  uniform float uAssemble;
  uniform float uShimmerX;
  uniform float uShimmerActive;
  uniform float uExit;
  uniform float uPixelRatio;
  uniform float uBaseSize;
  uniform float uFocusDist;
  uniform float uDofStrength;
  uniform float uHalfWidth;
  uniform vec2 uPointer;

  attribute vec3 aTargetPos;
  attribute vec3 aNeuralColor;
  attribute vec3 aTextColor;
  attribute float aEdge;
  attribute vec4 aSeed;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoftness;

  void main() {
    float phase = aSeed.x;
    float speed = aSeed.y;
    float sizeScale = aSeed.z;
    float swirlDir = aSeed.w;

    // Beat 2: Neural cloud blooms outward from center singularity
    float bDelay = phase * 0.18;
    float bT = clamp((uBirth - bDelay) / 0.82, 0.0, 1.0);
    float bEase = 1.0 - pow(1.0 - bT, 3.0);
    vec3 neuralPos = position * bEase;

    // Gentle orbital nebula drift
    float driftAmt = (1.0 - uAssemble) * bEase;
    float orbitAng = uTime * (0.09 + speed * 0.09) * swirlDir * driftAmt;
    float oc = cos(orbitAng);
    float os = sin(orbitAng);
    neuralPos.xz = mat2(oc, -os, os, oc) * neuralPos.xz;
    neuralPos.y += sin(uTime * (0.45 + speed * 0.45) + phase * 6.2831) * 0.16 * driftAmt;

    // Beat 3: Left-to-right laser write-head staggered assembly into DEEP BUTANI
    float normX = clamp((aTargetPos.x / max(0.5, uHalfWidth)) * 0.5 + 0.5, 0.0, 1.0);
    float delay = normX * 0.66 + phase * 0.05;
    float aT = clamp((uAssemble - delay) / 0.28, 0.0, 1.0);
    float aEase = aT < 0.5
      ? 4.0 * aT * aT * aT
      : 1.0 - pow(-2.0 * aT + 2.0, 3.0) / 2.0;

    // Helical vortex trajectory as each piece flies in to lock into place
    float midArc = sin(aEase * 3.14159265);
    vec3 pos = mix(neuralPos, aTargetPos, aEase);
    float arcAng = midArc * (1.25 + speed * 0.8) * swirlDir;
    float ac = cos(arcAng);
    float as = sin(arcAng);
    pos.yz = mix(pos.yz, mat2(ac, -as, as, ac) * pos.yz, midArc * 0.34);
    pos.z += midArc * (0.85 + speed * 1.1) * swirlDir;
    pos.y += midArc * (phase - 0.5) * 0.75;

    // Crisp micro-vibration right before locking into glyph contour
    float snapWave = sin(aT * 3.14159265) * (1.0 - aT);
    pos.xy += vec2(sin(uTime * 18.0 + phase * 40.0), cos(uTime * 15.0 + speed * 36.0)) * 0.035 * snapWave;

    // Subtle living shimmer depth on locked sculpture
    float locked = aEase * (1.0 - uExit);
    pos.z += sin(uTime * 1.45 + aTargetPos.x * 1.15 + aTargetPos.y * 1.8) * 0.025 * locked;

    // Desktop damped 3D parallax tilt
    float tiltX = uPointer.y * 0.12 * locked;
    float tiltY = uPointer.x * 0.18 * locked;
    float cy = cos(tiltY); float sy = sin(tiltY);
    float cx = cos(tiltX); float sx = sin(tiltX);
    pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
    pos.yz = mat2(cx, -sx, sx, cx) * pos.yz;

    // Beat 5: Radial shatter + fly-through zoom past camera
    if (uExit > 0.0) {
      vec3 burstDir = normalize(pos + vec3((phase - 0.5) * 0.6, (speed - 0.5) * 0.4, 0.2));
      pos += burstDir * uExit * (2.6 + speed * 4.5);
      pos.z += uExit * (9.5 + phase * 11.5);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = -mvPos.z;
    float blur = clamp(abs(dist - uFocusDist) * uDofStrength, 0.0, 1.0);
    vSoftness = blur;

    // Traveling champagne-white light sweep across completed particle letters
    float sweepBand = exp(-pow((normX - uShimmerX) * 7.5, 2.0)) * uShimmerActive * aEase;
    float lockFlash = exp(-pow((aT - 0.88) * 8.0, 2.0)) * step(0.15, aT);

    vec3 col = mix(aNeuralColor, aTextColor, smoothstep(0.28, 0.92, aEase));
    col = mix(col, vec3(0.988, 0.980, 0.961), clamp(sweepBand * 0.62 + lockFlash * 0.55, 0.0, 1.0));
    col = mix(col, vec3(0.969, 0.961, 0.937), uExit * 0.45);
    vColor = col;

    // Point size: crisp dense micro-dots while flying in, delicate rim sparkle once fused into solid letters
    float lockScale = mix(1.05, 0.66 + aEdge * 0.34, aEase);
    float glintGrow = 1.0 + sweepBand * 0.55 + lockFlash * 0.38;
    float sizePx = uBaseSize * sizeScale * lockScale * glintGrow * (1.0 + blur * 1.1) * uPixelRatio;
    gl_PointSize = clamp(sizePx * (8.8 / max(1.0, dist)), 1.0, 22.0);

    float neuralAlpha = 0.72 * smoothstep(0.0, 0.25, bT);
    // Soften interior dots cleanly once fused so the solid Cormorant Garamond wordmark reads crystal-clear
    float lockedAlpha = mix(0.20, 0.58, aEdge);
    float midAlpha = mix(0.78, 1.0, aEdge);
    float textAlpha = mix(midAlpha, lockedAlpha, smoothstep(0.72, 1.0, aEase));
    float alpha = mix(neuralAlpha, textAlpha, aEase);
    alpha *= (1.0 - blur * 0.30);
    alpha *= (1.0 - smoothstep(0.32, 1.0, uExit));
    vAlpha = clamp(alpha, 0.0, 1.0);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoftness;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Sharp sparkling micro-core in focus; velvety bokeh when out of focus
    float edge = mix(0.16, 0.02, vSoftness);
    float disc = 1.0 - smoothstep(edge, 0.5, d);
    float core = pow(1.0 - clamp(d * 2.0, 0.0, 1.0), mix(3.0, 1.4, vSoftness));
    float intensity = mix(disc, core, 0.52);

    gl_FragColor = vec4(vColor * (1.0 + core * 0.38), vAlpha * intensity);
  }
`;

const SOLID_NAME_VERT = /* glsl */ `
  uniform float uAssemble;
  uniform float uExit;
  uniform vec2 uPointer;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Match particle sculpture 3D parallax tilt exactly
    float locked = uAssemble * (1.0 - uExit);
    float tiltX = uPointer.y * 0.12 * locked;
    float tiltY = uPointer.x * 0.18 * locked;
    float cy = cos(tiltY); float sy = sin(tiltY);
    float cx = cos(tiltX); float sx = sin(tiltX);
    pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
    pos.yz = mat2(cx, -sx, sx, cx) * pos.yz;

    // Push slightly forward into the fly-through exit
    pos.z += uExit * 5.2;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SOLID_NAME_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAssemble;
  uniform float uShimmerX;
  uniform float uShimmerActive;
  uniform float uExit;
  uniform float uGlyphMinU;
  uniform float uGlyphMaxU;

  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.01) discard;

    // Normalize X across actual glyph bounds so solid letters materialize right behind the laser
    float normX = clamp((vUv.x - uGlyphMinU) / max(0.001, uGlyphMaxU - uGlyphMinU), 0.0, 1.0);
    float revealEdge = clamp((uAssemble - 0.14) / 0.78, 0.0, 1.25);
    float wipeGate = smoothstep(0.02, 0.18, uAssemble);
    float wipe = (1.0 - smoothstep(revealEdge - 0.08, revealEdge + 0.04, normX)) * wipeGate;

    // Subtle ivory-white traveling sheen across the completed Cormorant Garamond wordmark
    float sweep = exp(-pow((normX - uShimmerX) * 6.0, 2.0)) * uShimmerActive;
    vec3 col = mix(tex.rgb, vec3(0.992, 0.988, 0.976), sweep * 0.42);

    float exitFade = 1.0 - smoothstep(0.18, 0.85, uExit);
    float alpha = tex.a * wipe * exitFade;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Rasterizes "DEEP BUTANI" in the portfolio's luxury Cormorant Garamond serif font onto
 * high-res offscreen canvases (one mask for 3D particle/shard coordinates + one crisp
 * Sage & Off-White gradient canvas for the pixel-aligned solid wordmark reveal).
 */
function sampleTextTargets(
  text: string,
  count: number,
  isMobile: boolean,
  worldWidth: number
): TextTargets {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const edgeWeight = new Float32Array(count);

  const canvas = document.createElement('canvas');
  const solidCanvas = document.createElement('canvas');
  const cw = isMobile ? 960 : 1800;
  const ch = isMobile ? 540 : 360;
  canvas.width = cw;
  canvas.height = ch;
  solidCanvas.width = cw;
  solidCanvas.height = ch;

  const fallbackResult: TextTargets = {
    positions,
    colors,
    edgeWeight,
    halfWidth: worldWidth * 0.5,
    solidCanvas,
    planeWidth: worldWidth,
    planeHeight: worldWidth * (ch / cw),
    planeCenterX: 0,
    planeCenterY: isMobile ? 0.42 : 0.34,
    glyphMinU: 0,
    glyphMaxU: 1,
  };

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const solidCtx = solidCanvas.getContext('2d');
  if (!ctx) return fallbackResult;

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawSpacedLine = (
    targetCtx: CanvasRenderingContext2D,
    str: string,
    y: number,
    fontSize: number,
    trackPx: number,
    withStroke: boolean
  ) => {
    targetCtx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, "Times New Roman", serif`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    const strokeW = Math.max(2.5, Math.round(fontSize * 0.015));
    targetCtx.lineWidth = strokeW;
    targetCtx.lineJoin = 'round';
    targetCtx.miterLimit = 2;
    const chars = str.split('');
    const widths = chars.map((c) => targetCtx.measureText(c).width);
    const totalW =
      widths.reduce((s, w) => s + w, 0) + trackPx * Math.max(0, chars.length - 1);
    let cursor = cw * 0.5 - totalW * 0.5;
    chars.forEach((c, idx) => {
      const cx = cursor + widths[idx] * 0.5;
      if (withStroke) {
        targetCtx.strokeText(c, cx, y);
      }
      targetCtx.fillText(c, cx, y);
      cursor += widths[idx] + trackPx;
    });
  };

  const mobileFont = 196;
  const desktopFont = 216;
  const drawMask = (targetCtx: CanvasRenderingContext2D, withStroke: boolean) => {
    if (isMobile) {
      const words = text.split(' ');
      if (words.length >= 2) {
        drawSpacedLine(targetCtx, words[0], ch * 0.31, mobileFont, 24, withStroke);
        drawSpacedLine(targetCtx, words.slice(1).join(' '), ch * 0.69, mobileFont, 20, withStroke);
      } else {
        drawSpacedLine(targetCtx, text, ch * 0.5, 168, 20, withStroke);
      }
    } else {
      drawSpacedLine(targetCtx, text, ch * 0.5, desktopFont, 30, withStroke);
    }
  };

  // Particle sampling mask (hairline stroke keeps serif terminals crisp for piece lock-in)
  ctx.strokeStyle = '#FFFFFF';
  drawMask(ctx, true);

  // Pixel-aligned solid wordmark canvas in portfolio's exact Ivory + Sage palette
  if (solidCtx) {
    solidCtx.clearRect(0, 0, cw, ch);
    const grad = solidCtx.createLinearGradient(0, ch * 0.15, cw, ch * 0.85);
    grad.addColorStop(0.0, '#F7F5EF');
    grad.addColorStop(0.32, '#FCFAF5');
    grad.addColorStop(0.58, '#C8D6BA');
    grad.addColorStop(0.82, '#9CAF88');
    grad.addColorStop(1.0, '#E5EBE0');
    solidCtx.fillStyle = grad;
    solidCtx.strokeStyle = grad;
    solidCtx.shadowColor = 'rgba(156, 175, 136, 0.42)';
    solidCtx.shadowBlur = 20;
    drawMask(solidCtx, true);
    // Crisp second sharp pass without blur so serif edges are razor-clean
    solidCtx.shadowBlur = 0;
    drawMask(solidCtx, true);
  }

  let imgData: Uint8ClampedArray;
  try {
    imgData = ctx.getImageData(0, 0, cw, ch).data;
  } catch {
    return fallbackResult;
  }

  // Detect both interior pixels and crisp stroke-edge pixels so particles trace letters cleanly
  const corePixels: Array<{ x: number; y: number; edge: number }> = [];
  const step = 2;
  let minX = cw,
    maxX = 0,
    minY = ch,
    maxY = 0;

  for (let y = step; y < ch - step; y += step) {
    for (let x = step; x < cw - step; x += step) {
      const a = imgData[(y * cw + x) * 4 + 3];
      if (a > 120) {
        const left = imgData[(y * cw + (x - step)) * 4 + 3];
        const right = imgData[(y * cw + (x + step)) * 4 + 3];
        const up = imgData[((y - step) * cw + x) * 4 + 3];
        const down = imgData[((y + step) * cw + x) * 4 + 3];
        const isEdge = left < 120 || right < 120 || up < 120 || down < 120;
        corePixels.push({ x, y, edge: isEdge ? 1.0 : 0.38 });
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (corePixels.length === 0) return fallbackResult;

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const worldHeight = worldWidth * (spanY / spanX);
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const baseYOffset = isMobile ? 0.42 : 0.34;

  // Triple-weight crisp contour edges so glowing particles frame every character
  const weighted: Array<{ x: number; y: number; edge: number }> = [];
  for (let i = 0; i < corePixels.length; i++) {
    const p = corePixels[i];
    weighted.push(p);
    if (p.edge > 0.9) {
      weighted.push(p);
      weighted.push(p);
    }
  }

  const cSage = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sage);
  const cSageSoft = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sageSoft);
  const cSageMid = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sageMid);
  const cIvory = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.ivory);

  const golden = 0.61803398875;
  const total = weighted.length;
  for (let i = 0; i < count; i++) {
    const h = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
    const p = weighted[Math.floor(((i * golden + h * 0.13) % 1) * total)];

    const jitterX = (((i * 2654435761) % 1000) / 1000 - 0.5) * 0.012;
    const jitterY = (((i * 1597334677) % 1000) / 1000 - 0.5) * 0.012;
    const zRelief = (((i * 7919) % 100) / 100 - 0.5) * (p.edge > 0.9 ? 0.05 : 0.12) + 0.04;

    const px = ((p.x - centerX) / spanX) * worldWidth + jitterX;
    const py = -((p.y - centerY) / spanY) * worldHeight + jitterY + baseYOffset;

    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = zRelief;
    edgeWeight[i] = p.edge;

    // Portfolio-matched Ivory & Sage gradient with luminous mist-sage contour glints
    const nx = (p.x - minX) / spanX;
    const ny = 1 - (p.y - minY) / spanY;
    if (p.edge > 0.9 && h > 0.55) {
      _tmpCol.copy(cIvory).lerp(cSageSoft, 0.35);
    } else if (ny > 0.55) {
      _tmpCol.copy(cSageSoft).lerp(cIvory, (ny - 0.55) * 1.9);
    } else {
      _tmpCol.copy(cSage).lerp(cSageMid, (1 - nx) * 0.35 + h * 0.25);
    }
    colors[i * 3] = _tmpCol.r;
    colors[i * 3 + 1] = _tmpCol.g;
    colors[i * 3 + 2] = _tmpCol.b;
  }

  // Exact world-space dimensions matching the sampled particles 1:1
  const planeWidth = (cw / spanX) * worldWidth;
  const planeHeight = (ch / spanY) * worldHeight;
  const planeCenterX = ((cw * 0.5 - centerX) / spanX) * worldWidth;
  const planeCenterY = -((ch * 0.5 - centerY) / spanY) * worldHeight + baseYOffset;

  return {
    positions,
    colors,
    edgeWeight,
    halfWidth: worldWidth * 0.5,
    solidCanvas,
    planeWidth,
    planeHeight,
    planeCenterX,
    planeCenterY,
    glyphMinU: minX / cw,
    glyphMaxU: maxX / cw,
  };
}

function detectSoftwareWebGL(): boolean {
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
}

function hasWebGLSupport(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export const GrandEntryIntro: React.FC<GrandEntryIntroProps> = ({
  onComplete,
}) => {
  const reducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const skippingRef = useRef(false);
  const masterTlRef = useRef<gsap.core.Timeline | null>(null);
  const audioRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    whooshGain: GainNode;
    enabled: boolean;
  } | null>(null);

  const [fontsReady, setFontsReady] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [showSkip, setShowSkip] = useState(false);
  const [skipFading, setSkipFading] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [reducedExiting, setReducedExiting] = useState(false);
  const [beatState, setBeatState] = useState<AwakeningBeatState>(() =>
    computeAwakeningBeat(0)
  );

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (NEURAL_AWAKENING_CONFIG.playOncePerSession) {
      markIntroSeenInSession();
    }
    onComplete();
  }, [onComplete]);

  const triggerSkip = useCallback(() => {
    if (completedRef.current || skippingRef.current) return;
    skippingRef.current = true;
    setSkipFading(true);
    masterTlRef.current?.pause();
    window.setTimeout(
      () => finishIntro(),
      NEURAL_AWAKENING_CONFIG.skipFadeDurationSec * 1000
    );
  }, [finishIntro]);

  // Optional procedural Web Audio drone (muted by default, zero autoplay)
  const toggleSound = useCallback(() => {
    try {
      if (!audioRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        masterGain.connect(ctx.destination);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, ctx.currentTime);
        filter.connect(masterGain);

        [110, 164.81, 277.18].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          const og = ctx.createGain();
          og.gain.setValueAtTime(idx === 0 ? 0.14 : 0.042, ctx.currentTime);
          osc.connect(og);
          og.connect(filter);
          osc.start();
        });

        const noiseLen = ctx.sampleRate * 2;
        const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) ch[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        noise.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(640, ctx.currentTime);
        bp.Q.setValueAtTime(1.1, ctx.currentTime);
        const whooshGain = ctx.createGain();
        whooshGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        noise.connect(bp);
        bp.connect(whooshGain);
        whooshGain.connect(ctx.destination);
        noise.start();

        audioRef.current = {
          ctx,
          gain: masterGain,
          whooshGain,
          enabled: false,
        };
      }

      const audio = audioRef.current;
      const nextEnabled = !audio.enabled;
      audio.enabled = nextEnabled;
      if (nextEnabled && audio.ctx.state === 'suspended') {
        void audio.ctx.resume();
      }
      audio.gain.gain.cancelScheduledValues(audio.ctx.currentTime);
      audio.gain.gain.linearRampToValueAtTime(
        nextEnabled ? 0.28 : 0.0001,
        audio.ctx.currentTime + 0.35
      );
      setSoundOn(nextEnabled);
    } catch {
      // Ignore audio initialization failures
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        void audioRef.current.ctx.close();
        audioRef.current = null;
      }
    };
  }, []);

  // Lock page scroll during intro & restore exact previous values on unmount
  useEffect(() => {
    const htmlOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = htmlOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, []);

  useEffect(() => {
    const onResize = () => setIsDesktopLayout(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerSkip();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerSkip]);

  useEffect(() => {
    const id = window.setTimeout(
      () => setShowSkip(true),
      NEURAL_AWAKENING_CONFIG.skipButtonDelaySec * 1000
    );
    return () => window.clearTimeout(id);
  }, []);

  // Ensure Cormorant Garamond is ready before rasterizing the 3D particle glyphs
  useEffect(() => {
    let active = true;
    setWebglAvailable(hasWebGLSupport());

    const timer = window.setTimeout(() => {
      if (active) setFontsReady(true);
    }, 1800);

    if (document.fonts && typeof document.fonts.load === 'function') {
      Promise.allSettled([
        document.fonts.load('700 180px "Cormorant Garamond"'),
        document.fonts.load('500 16px "JetBrains Mono"'),
        document.fonts.ready,
      ])
        .then(() => {
          window.clearTimeout(timer);
          if (active) setFontsReady(true);
        })
        .catch(() => {
          window.clearTimeout(timer);
          if (active) setFontsReady(true);
        });
    } else {
      window.clearTimeout(timer);
      setFontsReady(true);
    }

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Reduced-motion calm fade (photo-free)
  useEffect(() => {
    if (!reducedMotion || !fontsReady) return;
    const totalMs = NEURAL_AWAKENING_CONFIG.reducedMotionDurationSec * 1000;
    const fadeTimer = window.setTimeout(() => setReducedExiting(true), totalMs - 550);
    const doneTimer = window.setTimeout(() => finishIntro(), totalMs);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [reducedMotion, fontsReady, finishIntro]);

  // Master 12-second GSAP Timeline + Three.js Particle & 3D Metallic Micro-Shard Engine
  useEffect(() => {
    if (reducedMotion || !fontsReady) return;

    const budget = selectParticleBudget();
    const isMobile = budget.isMobile;
    const canUseWebGL = webglAvailable && !!mountRef.current;

    const timelineDriver = { t: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    let lastUiSync = 0;

    const onPointerMove = (e: MouseEvent) => {
      if (isMobile) return;
      pointerTarget.x = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      pointerTarget.y = Math.max(-1, Math.min(1, -(e.clientY / window.innerHeight) * 2 + 1));
    };
    if (!isMobile) {
      window.addEventListener('mousemove', onPointerMove, { passive: true });
    }

    const masterTl = gsap.timeline({
      paused: true,
      onComplete: () => {
        if (!skippingRef.current) finishIntro();
      },
    });
    masterTl.to(timelineDriver, {
      t: NEURAL_AWAKENING_CONFIG.totalDurationSec,
      duration: NEURAL_AWAKENING_CONFIG.totalDurationSec,
      ease: 'none',
    });
    masterTlRef.current = masterTl;

    const syncUi = (sec: number, force = false) => {
      const now = performance.now();
      if (!force && now - lastUiSync < 48) return;
      lastUiSync = now;
      const next = computeAwakeningBeat(sec);
      setBeatState(next);

      if (audioRef.current?.enabled) {
        const { ctx, whooshGain } = audioRef.current;
        whooshGain.gain.setTargetAtTime(
          Math.max(0.0001, next.exitProgress * 0.16),
          ctx.currentTime,
          0.08
        );
      }
    };

    // Pure CSS / Framer Motion fallback if WebGL is unavailable
    if (!canUseWebGL) {
      masterTl.eventCallback('onUpdate', () => syncUi(timelineDriver.t, false));
      masterTl.play(0);
      return () => {
        masterTl.kill();
        masterTlRef.current = null;
        window.removeEventListener('mousemove', onPointerMove);
      };
    }

    // ---- Three.js Scene Setup ----
    const container = mountRef.current!;
    const isSoftwareGl = detectSoftwareWebGL();
    const particleCount = budget.count;
    const shardCount = budget.shards;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.obsidian);
    scene.fog = new THREE.FogExp2(0x111612, 0.042);

    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / window.innerHeight,
      0.1,
      90
    );
    const baseCamZ = isMobile ? 10.2 : 9.4;
    camera.position.set(0, 0, baseCamZ);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      masterTl.eventCallback('onUpdate', () => syncUi(timelineDriver.t, false));
      masterTl.play(0);
      return () => {
        masterTl.kill();
        masterTlRef.current = null;
        window.removeEventListener('mousemove', onPointerMove);
      };
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('role', 'presentation');
    container.appendChild(renderer.domElement);

    // Studio environment reflection so 3D metallic sage & ivory shards glint smoothly
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Soft ivory key light + botanical sage rim fill
    const keyLight = new THREE.DirectionalLight(0xfcfaf5, 3.0);
    keyLight.position.set(4.5, 5.0, 6.5);
    scene.add(keyLight);

    const rimSage = new THREE.DirectionalLight(0x9caf88, 2.2);
    rimSage.position.set(-5.0, 1.5, 3.0);
    scene.add(rimSage);

    const hemiLight = new THREE.HemisphereLight(0xe5ebe0, 0x1a211c, 0.95);
    scene.add(hemiLight);

    // Compute exact world width for monumental typography fitting viewport cleanly
    const visibleH = 2 * baseCamZ * Math.tan((40 * Math.PI) / 360);
    const visibleW = visibleH * (window.innerWidth / window.innerHeight);
    const textWorldW = isMobile ? Math.min(visibleW * 0.84, 3.55) : Math.min(visibleW * 0.78, 8.9);

    const textData = sampleTextTargets(
      NEURAL_AWAKENING_CONFIG.text.displayName,
      particleCount,
      isMobile,
      textWorldW
    );

    // Pixel-aligned solid Cormorant Garamond wordmark that materializes cleanly behind the pieces
    const solidTex = new THREE.CanvasTexture(textData.solidCanvas);
    solidTex.colorSpace = THREE.SRGBColorSpace;
    solidTex.minFilter = THREE.LinearFilter;
    solidTex.magFilter = THREE.LinearFilter;
    const solidGeo = new THREE.PlaneGeometry(textData.planeWidth, textData.planeHeight);
    solidGeo.translate(textData.planeCenterX, textData.planeCenterY, 0);
    const solidUniforms = {
      uMap: { value: solidTex },
      uAssemble: { value: 0 },
      uShimmerX: { value: -0.2 },
      uShimmerActive: { value: 0 },
      uExit: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uGlyphMinU: { value: textData.glyphMinU },
      uGlyphMaxU: { value: textData.glyphMaxU },
    };
    const solidMat = new THREE.ShaderMaterial({
      uniforms: solidUniforms,
      vertexShader: SOLID_NAME_VERT,
      fragmentShader: SOLID_NAME_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const solidNameMesh = new THREE.Mesh(solidGeo, solidMat);
    scene.add(solidNameMesh);

    // Build neural cloud origins + seeds in portfolio Sage & Ivory palette
    const originPositions = new Float32Array(particleCount * 3);
    const neuralColors = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount * 4);

    const cSage = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sage);
    const cSageSoft = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sageSoft);
    const cSageMid = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.sageMid);
    const cIvory = new THREE.Color(NEURAL_AWAKENING_CONFIG.colors.ivory);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < particleCount; i++) {
      const frac = i / particleCount;
      const y = 1 - frac * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const shell = 1.8 + (((i * 37) % 100) / 100) * 5.8;

      originPositions[i * 3] = Math.cos(theta) * rAtY * shell * 1.55;
      originPositions[i * 3 + 1] = y * shell * 0.88;
      originPositions[i * 3 + 2] = Math.sin(theta) * rAtY * shell * 0.9 - 1.2;

      const mixPick = ((i * 19) % 100) / 100;
      if (mixPick < 0.42) _tmpCol.copy(cSage).lerp(cSageMid, mixPick / 0.42);
      else if (mixPick < 0.78) _tmpCol.copy(cSageSoft).lerp(cSage, (mixPick - 0.42) / 0.36);
      else if (mixPick < 0.94) _tmpCol.copy(cIvory).lerp(cSageSoft, (mixPick - 0.78) / 0.16);
      else _tmpCol.copy(cIvory);
      neuralColors[i * 3] = _tmpCol.r;
      neuralColors[i * 3 + 1] = _tmpCol.g;
      neuralColors[i * 3 + 2] = _tmpCol.b;

      seeds[i * 4] = ((i * 73) % 1000) / 1000;
      seeds[i * 4 + 1] = ((i * 191) % 1000) / 1000;
      seeds[i * 4 + 2] = 0.6 + (((i * 257) % 1000) / 1000) * 0.82;
      seeds[i * 4 + 3] = i % 2 === 0 ? 1 : -1;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(originPositions, 3));
    particleGeo.setAttribute('aTargetPos', new THREE.BufferAttribute(textData.positions, 3));
    particleGeo.setAttribute('aNeuralColor', new THREE.BufferAttribute(neuralColors, 3));
    particleGeo.setAttribute('aTextColor', new THREE.BufferAttribute(textData.colors, 3));
    particleGeo.setAttribute('aEdge', new THREE.BufferAttribute(textData.edgeWeight, 1));
    particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

    const particleUniforms = {
      uTime: { value: 0 },
      uBirth: { value: 0 },
      uAssemble: { value: 0 },
      uShimmerX: { value: -0.2 },
      uShimmerActive: { value: 0 },
      uExit: { value: 0 },
      uPixelRatio: { value: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2) },
      uBaseSize: { value: isMobile ? 2.45 : particleCount >= 24000 ? 2.75 : 3.05 },
      uFocusDist: { value: baseCamZ },
      uDofStrength: { value: 0.14 },
      uHalfWidth: { value: textData.halfWidth },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    const particleMat = new THREE.ShaderMaterial({
      uniforms: particleUniforms,
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particlePoints = new THREE.Points(particleGeo, particleMat);
    scene.add(particlePoints);

    // 3D Faceted Metallic Diamond Micro-Shards (InstancedMesh) sculpting "DEEP BUTANI"
    const shardGeo = new THREE.OctahedronGeometry(isMobile ? 0.022 : 0.025, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.88,
      roughness: 0.2,
      envMapIntensity: 1.35,
      emissive: 0x162016,
      emissiveIntensity: 0.28,
    });
    const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    shardMesh.frustumCulled = false;

    const shardOrigins = new Float32Array(shardCount * 3);
    const shardTargets = new Float32Array(shardCount * 3);
    const shardSeeds = new Float32Array(shardCount * 4);
    const shardBaseScale = new Float32Array(shardCount);

    for (let i = 0; i < shardCount; i++) {
      const pIdx = Math.floor((i / shardCount) * particleCount);
      const i3 = i * 3;
      const p3 = pIdx * 3;

      shardOrigins[i3] = originPositions[p3] * 1.1;
      shardOrigins[i3 + 1] = originPositions[p3 + 1] * 1.1;
      shardOrigins[i3 + 2] = originPositions[p3 + 2] + 0.8;

      shardTargets[i3] = textData.positions[p3];
      shardTargets[i3 + 1] = textData.positions[p3 + 1];
      shardTargets[i3 + 2] = textData.positions[p3 + 2] + (i % 3 === 0 ? 0.05 : 0.02);

      shardSeeds[i * 4] = ((i * 97) % 1000) / 1000;
      shardSeeds[i * 4 + 1] = ((i * 211) % 1000) / 1000;
      shardSeeds[i * 4 + 2] = ((i * 313) % 1000) / 1000;
      shardSeeds[i * 4 + 3] = i % 2 === 0 ? 1 : -1;
      shardBaseScale[i] = 0.65 + (((i * 151) % 100) / 100) * 0.9;

      // Tint shards in portfolio Sage, Soft Mist-Sage, Deep Sage & Ivory Cream
      const tint = i % 10;
      if (tint < 4) _tmpCol.copy(cSage);
      else if (tint < 7) _tmpCol.copy(cIvory);
      else if (tint < 9) _tmpCol.copy(cSageSoft);
      else _tmpCol.copy(cSageMid);
      shardMesh.setColorAt(i, _tmpCol);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
    scene.add(shardMesh);

    // Beat 2: Thin 3D synaptic connecting lines
    const synCount = budget.synapseNodes;
    const synPos = new Float32Array(synCount * 3);
    for (let i = 0; i < synCount; i++) {
      const idx = Math.floor((i / synCount) * particleCount);
      synPos[i * 3] = originPositions[idx * 3] * 0.9;
      synPos[i * 3 + 1] = originPositions[idx * 3 + 1] * 0.9;
      synPos[i * 3 + 2] = originPositions[idx * 3 + 2] * 0.9;
    }
    const lineCoords: number[] = [];
    for (let i = 0; i < synCount; i++) {
      let links = 0;
      for (let j = i + 1; j < synCount && links < 3; j++) {
        const dx = synPos[i * 3] - synPos[j * 3];
        const dy = synPos[i * 3 + 1] - synPos[j * 3 + 1];
        const dz = synPos[i * 3 + 2] - synPos[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < 16) {
          lineCoords.push(
            synPos[i * 3],
            synPos[i * 3 + 1],
            synPos[i * 3 + 2],
            synPos[j * 3],
            synPos[j * 3 + 1],
            synPos[j * 3 + 2]
          );
          links++;
        }
      }
    }
    const synapseGeo = new THREE.BufferGeometry();
    synapseGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
    const synapseMat = new THREE.LineBasicMaterial({
      color: 0x9caf88,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const synapseLines = new THREE.LineSegments(synapseGeo, synapseMat);
    scene.add(synapseLines);

    // Beat 5: Radial speed-lines for the fly-through hyperspace zoom
    const speedLineCount = budget.speedLines;
    const speedCoords = new Float32Array(speedLineCount * 6);
    for (let i = 0; i < speedLineCount; i++) {
      const ang = (i / speedLineCount) * Math.PI * 2 + (i % 7) * 0.14;
      const rad = 0.7 + (((i * 53) % 100) / 100) * 5.2;
      const zHead = -12 + (((i * 29) % 100) / 100) * 20;
      const len = 1.6 + (((i * 17) % 100) / 100) * 3.0;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad * 0.68;
      speedCoords[i * 6] = x;
      speedCoords[i * 6 + 1] = y;
      speedCoords[i * 6 + 2] = zHead;
      speedCoords[i * 6 + 3] = x * 1.2;
      speedCoords[i * 6 + 4] = y * 1.2;
      speedCoords[i * 6 + 5] = zHead + len;
    }
    const speedGeo = new THREE.BufferGeometry();
    speedGeo.setAttribute('position', new THREE.BufferAttribute(speedCoords, 3));
    const speedMat = new THREE.LineBasicMaterial({
      color: 0xe5ebe0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const speedLines = new THREE.LineSegments(speedGeo, speedMat);
    scene.add(speedLines);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      const nextDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      particleUniforms.uPixelRatio.value = nextDpr;
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      if (!disposed) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    let lastClockMs = performance.now();

    function afterDraw(cb: () => void) {
      if (!renderer || disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 24);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 24);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed || contextLost || !renderer) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastClockMs) / 1000);
      lastClockMs = now;

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, dt);

      const sec = timelineDriver.t;
      const state = computeAwakeningBeat(sec);

      const shimmerActive =
        state.shimmerProgress > 0 && state.shimmerProgress < 1
          ? Math.sin(state.shimmerProgress * Math.PI)
          : 0;
      particleUniforms.uTime.value = sec;
      particleUniforms.uBirth.value = state.birthProgress;
      particleUniforms.uAssemble.value = state.assembleProgress;
      particleUniforms.uShimmerX.value = -0.15 + state.shimmerProgress * 1.3;
      particleUniforms.uShimmerActive.value = shimmerActive;
      particleUniforms.uExit.value = state.exitProgress;
      particleUniforms.uPointer.value.set(pointerSmooth.x, pointerSmooth.y);
      particleUniforms.uDofStrength.value = THREE.MathUtils.lerp(
        0.18,
        0.04,
        state.assembleProgress
      );

      // Sync solid wordmark reveal tightly behind the laser write-head
      solidUniforms.uAssemble.value = state.assembleProgress;
      solidUniforms.uShimmerX.value = -0.15 + state.shimmerProgress * 1.3;
      solidUniforms.uShimmerActive.value = shimmerActive;
      solidUniforms.uExit.value = state.exitProgress;
      solidUniforms.uPointer.value.set(pointerSmooth.x, pointerSmooth.y);

      // Update 3D metallic micro-shards so they physically fly & fuse into DEEP BUTANI
      const halfW = Math.max(0.5, textData.halfWidth);
      const tiltX = pointerSmooth.y * 0.12 * state.assembleProgress * (1 - state.exitProgress);
      const tiltY = pointerSmooth.x * 0.18 * state.assembleProgress * (1 - state.exitProgress);
      const cty = Math.cos(tiltY);
      const sty = Math.sin(tiltY);
      const ctxR = Math.cos(tiltX);
      const stxR = Math.sin(tiltX);

      for (let i = 0; i < shardCount; i++) {
        const i3 = i * 3;
        const s0 = shardSeeds[i * 4];
        const s1 = shardSeeds[i * 4 + 1];
        const s2 = shardSeeds[i * 4 + 2];
        const dir = shardSeeds[i * 4 + 3];

        const tx = shardTargets[i3];
        const ty = shardTargets[i3 + 1];
        const tz = shardTargets[i3 + 2];
        const normX = Math.max(0, Math.min(1, (tx / halfW) * 0.5 + 0.5));

        const bT = Math.max(0, Math.min(1, (state.birthProgress - s0 * 0.18) / 0.82));
        const bEase = 1 - Math.pow(1 - bT, 3);

        const aDelay = normX * 0.66 + s0 * 0.05;
        const aT = Math.max(0, Math.min(1, (state.assembleProgress - aDelay) / 0.28));
        const aEase = aT < 0.5 ? 4 * aT * aT * aT : 1 - Math.pow(-2 * aT + 2, 3) / 2;

        const ox = shardOrigins[i3] * bEase;
        const oy = shardOrigins[i3 + 1] * bEase;
        const oz = shardOrigins[i3 + 2] * bEase;

        const midArc = Math.sin(aEase * Math.PI);
        let px = ox + (tx - ox) * aEase;
        let py = oy + (ty - oy) * aEase + midArc * (s1 - 0.5) * 0.72;
        let pz = oz + (tz - oz) * aEase + midArc * (0.85 + s2 * 0.75) * dir;

        // Match particle portrait parallax tilt
        const rx = px * cty - pz * sty;
        const rz1 = px * sty + pz * cty;
        const ry = py * ctxR - rz1 * stxR;
        const rz = py * stxR + rz1 * ctxR;
        px = rx;
        py = ry;
        pz = rz;

        // Radial shatter on fly-through exit
        if (state.exitProgress > 0) {
          _tmpVec.set(px + (s0 - 0.5) * 0.5, py + (s1 - 0.5) * 0.4, 0.25).normalize();
          px += _tmpVec.x * state.exitProgress * (2.6 + s1 * 4.5);
          py += _tmpVec.y * state.exitProgress * (2.6 + s1 * 4.5);
          pz += state.exitProgress * (10.0 + s0 * 11.5);
        }

        // Gently shrink fused shards into delicate edge glints so solid letters stay crystal-clear
        const scaleMult = Math.max(
          0.0001,
          bEase *
            shardBaseScale[i] *
            (1 - aEase * 0.62) *
            (1 - Math.max(0, (state.exitProgress - 0.45) / 0.55))
        );
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(
          sec * (1.8 + s1 * 1.4) * (1 - aEase * 0.88) + s0 * 6.28,
          sec * (2.1 + s2 * 1.2) * (1 - aEase * 0.90) + s1 * 6.28,
          sec * 0.7 * dir * (1 - aEase * 0.92)
        );
        _dummy.scale.set(scaleMult, scaleMult, scaleMult * 0.48);
        _dummy.updateMatrix();
        shardMesh.setMatrixAt(i, _dummy.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;

      // Synaptic links bloom in Beat 2 then gently dissipate as shards write the name
      const synScale = 0.1 + state.birthProgress * 0.95;
      synapseLines.scale.set(synScale, synScale, synScale);
      synapseLines.rotation.y = sec * 0.085;
      synapseLines.rotation.x = Math.sin(sec * 0.16) * 0.07;
      synapseMat.opacity =
        state.birthProgress *
        (1 - state.assembleProgress * 0.94) *
        (1 - state.exitProgress) *
        0.34;

      // Speed-lines burst during Beat 5 Fly-Through
      speedLines.position.z = state.exitProgress * 16;
      speedMat.opacity = Math.sin(state.exitProgress * Math.PI) * 0.78;

      // Slow cinematic camera drift + push-through exit
      const driftX =
        Math.sin(sec * 0.3) * 0.32 * (1 - state.assembleProgress) +
        pointerSmooth.x * 0.24 * state.assembleProgress;
      const driftY =
        Math.cos(sec * 0.22) * 0.16 * (1 - state.assembleProgress) +
        pointerSmooth.y * 0.16 * state.assembleProgress;
      const zoomOut = (1 - state.assembleProgress) * 1.1;
      const pushIn = state.exitProgress * 6.8;

      camera.position.set(driftX, driftY, baseCamZ + zoomOut - pushIn);
      camera.lookAt(0, isMobile ? 0.15 : 0.1, 0);
      particleUniforms.uFocusDist.value = camera.position.z;

      renderer.render(scene, camera);
      syncUi(sec, false);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    syncUi(0, true);
    masterTl.play(0);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      masterTl.kill();
      masterTlRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onPointerMove);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      particleGeo.dispose();
      particleMat.dispose();
      solidGeo.dispose();
      solidMat.dispose();
      solidTex.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      synapseGeo.dispose();
      synapseMat.dispose();
      speedGeo.dispose();
      speedMat.dispose();
      envTarget.dispose();
      renderer?.dispose();
      if (renderer && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, fontsReady, webglAvailable, finishIntro]);

  // Reduced-motion calm photo-free fade (~2.5s)
  if (reducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: reducedExiting || skipFading ? 0 : 1 }}
        transition={{ duration: 0.5 }}
        role="region"
        aria-label="Introducing Deep Butani"
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#111612] text-[#F7F5EF] px-6 text-center"
      >
        <h1 className="font-luxury text-4xl sm:text-6xl font-bold tracking-[0.14em] awakening-metallic-name">
          {NEURAL_AWAKENING_CONFIG.text.displayName}
        </h1>
        <p className="mt-4 font-mono-label text-xs sm:text-sm tracking-[0.34em] uppercase text-[#9CAF88]">
          {NEURAL_AWAKENING_CONFIG.text.title}
        </p>
        <p className="mt-3 text-sm text-[#D5E0C9] font-light tracking-wide">
          {NEURAL_AWAKENING_CONFIG.text.tagline}
        </p>
      </motion.div>
    );
  }

  const typedText = NEURAL_AWAKENING_CONFIG.text.terminalInit.slice(
    0,
    Math.ceil(
      NEURAL_AWAKENING_CONFIG.text.terminalInit.length *
        (fontsReady ? beatState.typedRatio : 0.65)
    )
  );
  const terminalLabel =
    beatState.beat === 'void'
      ? typedText
      : beatState.beat === 'neural-birth'
        ? NEURAL_AWAKENING_CONFIG.text.terminalNeural
        : beatState.beat === 'assemble'
          ? NEURAL_AWAKENING_CONFIG.text.terminalWrite
          : NEURAL_AWAKENING_CONFIG.text.terminalReady;

  const terminalOpacity =
    beatState.beat === 'void'
      ? 1
      : beatState.beat === 'fly-through'
        ? 0
        : beatState.beat === 'hold-reveal'
          ? 0.5
          : 0.82;

  const overlayOpacity = skipFading
    ? 0
    : beatState.exitProgress > 0.55
      ? Math.max(0, 1 - (beatState.exitProgress - 0.55) / 0.45)
      : 1;

  // CSS fallback name shown only if WebGL is unavailable
  const showFallbackName = !webglAvailable && beatState.assembleProgress > 0.15;

  return (
    <div
      role="region"
      aria-label="The Neural Awakening intro sequence"
      data-intro-beat={beatState.beat}
      data-intro-time={beatState.timeSec.toFixed(2)}
      className="fixed inset-0 z-[100] overflow-hidden bg-[#111612] text-[#F7F5EF]"
      style={{
        opacity: overlayOpacity,
        transition: skipFading
          ? `opacity ${NEURAL_AWAKENING_CONFIG.skipFadeDurationSec}s ease-out`
          : undefined,
      }}
    >
      {/* Dedicated WebGL Mount Container (particles + 3D shards + solid Cormorant Garamond wordmark) */}
      <div
        ref={mountRef}
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Fallback atmospheric radial glow when WebGL is unavailable */}
      {!webglAvailable && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 62% 52% at 50% 48%, rgba(156, 175, 136, 0.2) 0%, rgba(111, 133, 92, 0.12) 42%, rgba(17, 22, 18, 1) 82%)',
          }}
        />
      )}

      {/* Subtle Botanical Grain & Soft Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none awakening-grain"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 76% 70% at 50% 48%, transparent 38%, rgba(11, 15, 12, 0.88) 100%)',
        }}
      />

      {/* Soft Feathered Sage Volumetric Halo behind the assembled 3D Name */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
        style={{
          opacity:
            beatState.assembleProgress * (1 - beatState.exitProgress) * 0.78,
        }}
      >
        <div
          className="w-[min(92vw,1080px)] h-[420px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse 60% 48% at 50% 46%, rgba(156,175,136,0.18) 0%, rgba(229,235,224,0.08) 44%, transparent 74%)',
          }}
        />
      </div>

      {/* Beat 1: Central Singularity Star & Horizontal Sage/Ivory Horizon Line */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none flex items-center justify-center"
        style={{
          opacity: Math.max(0, 1 - beatState.assembleProgress * 1.35),
        }}
      >
        <div
          className="h-px w-[min(80vw,960px)] origin-center"
          style={{
            transform: `scaleX(${fontsReady ? beatState.horizonProgress : 0.1})`,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(111,133,92,0.7) 18%, rgba(247,245,239,0.95) 50%, rgba(156,175,136,0.8) 82%, transparent 100%)',
            boxShadow: '0 0 18px rgba(156, 175, 136, 0.5)',
          }}
        />
        <div
          className="absolute w-2.5 h-2.5 rounded-full bg-[#FCFAF5]"
          style={{
            opacity: fontsReady ? Math.max(0, 1 - beatState.birthProgress * 0.92) : 0.85,
            transform: `scale(${
              fontsReady ? 1 + beatState.horizonProgress * 0.6 : 1
            })`,
            boxShadow:
              '0 0 18px 4px rgba(247, 245, 239, 0.82), 0 0 46px 12px rgba(156, 175, 136, 0.45)',
          }}
        />
      </div>

      {/* Beat 3: Sweeping Vertical Laser Write-Head forging DEEP BUTANI left-to-right */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none flex items-center justify-center"
        style={{ opacity: beatState.writeHeadOpacity * 0.92 }}
      >
        <div
          className="relative h-[min(38vh,280px)] w-[2px] flex items-center justify-center"
          style={{
            transform: `translate3d(${beatState.writeHeadX * (isDesktopLayout ? 460 : 165)}px, -24px, 0)`,
            background:
              'linear-gradient(180deg, transparent 0%, rgba(111,133,92,0.88) 18%, #FCFAF5 50%, rgba(156,175,136,0.92) 82%, transparent 100%)',
            boxShadow:
              '0 0 18px 3px rgba(252, 250, 245, 0.45), 0 0 38px 10px rgba(156, 175, 136, 0.55)',
          }}
        >
          <span
            className="absolute w-14 h-[76%] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(252,250,245,0.22) 0%, rgba(156,175,136,0.16) 45%, transparent 78%)',
            }}
          />
        </div>
      </div>

      {/* Semantic H1 for screen readers & WebGL-disabled CSS fallback */}
      <h1
        className={
          showFallbackName
            ? `pointer-events-none fixed inset-0 flex items-center justify-center px-6 text-center font-luxury font-bold tracking-[0.14em] text-4xl sm:text-6xl md:text-7xl awakening-metallic-name ${
                beatState.glitchIntensity > 0.25 ? 'awakening-glitch-end' : ''
              }`
            : 'sr-only'
        }
        style={
          showFallbackName
            ? {
                opacity: beatState.assembleProgress * (1 - beatState.exitProgress),
                transform: 'translate3d(0, -18px, 0)',
              }
            : undefined
        }
      >
        {NEURAL_AWAKENING_CONFIG.text.displayName}
      </h1>

      {/* Portfolio-matched divider, subtitle & tagline positioned cleanly beneath DEEP BUTANI */}
      <div
        className="pointer-events-none relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center"
        style={{
          transform: `translate3d(0, ${isDesktopLayout ? '118px' : '128px'}, 0) scale(${
            1 + beatState.exitProgress * 0.45
          })`,
          opacity: Math.max(0, 1 - beatState.exitProgress * 1.45),
        }}
      >
        {/* Expanding Sage & Off-White rule beneath the assembled name */}
        <div
          aria-hidden="true"
          className="h-px w-48 sm:w-72 origin-center"
          style={{
            transform: `scaleX(${beatState.titleProgress})`,
            background:
              'linear-gradient(90deg, transparent 0%, #6F855C 18%, #F7F5EF 50%, #9CAF88 82%, transparent 100%)',
            boxShadow: '0 0 14px rgba(156, 175, 136, 0.38)',
          }}
        />

        {/* Blur-to-sharp AI / ML DEVELOPER subtitle */}
        <p
          className={`mt-4 font-mono-label text-xs sm:text-sm tracking-[0.38em] uppercase text-[#9CAF88] ${
            beatState.glitchIntensity > 0.3 ? 'awakening-glitch-end' : ''
          }`}
          style={{
            opacity: beatState.titleProgress,
            filter: `blur(${((1 - beatState.titleProgress) * 7).toFixed(1)}px)`,
            transform: `translate3d(0, ${(1 - beatState.titleProgress) * 10}px, 0)`,
          }}
        >
          {NEURAL_AWAKENING_CONFIG.text.title}
        </p>

        {/* Editable tagline */}
        <p
          className="mt-2.5 text-sm sm:text-base font-light tracking-wide text-[#E5EBE0]"
          style={{
            opacity: beatState.taglineProgress,
            transform: `translate3d(0, ${(1 - beatState.taglineProgress) * 8}px, 0)`,
          }}
        >
          {NEURAL_AWAKENING_CONFIG.text.tagline}
        </p>
      </div>

      {/* Beat 1–3 Minimal Terminal Loader + Progress Bar (raised above button row on mobile) */}
      <div
        aria-live="polite"
        className="absolute bottom-20 sm:bottom-9 inset-x-0 z-20 flex flex-col items-center gap-2.5 px-6 pointer-events-none"
        style={{
          opacity: terminalOpacity,
          transition: 'opacity 320ms ease',
        }}
      >
        <p className="font-mono-label text-[11px] sm:text-xs tracking-[0.14em] text-[#D5E0C9] min-h-[1.25rem]">
          {terminalLabel}
          <span className="inline-block w-1.5 h-3 bg-[#9CAF88] ml-1 align-middle" />
        </p>
        <div className="w-56 sm:w-72 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#F7F5EF]/18 overflow-hidden">
            <div
              className="h-full origin-left"
              style={{
                transform: `scaleX(${beatState.progressPct / 100})`,
                background:
                  'linear-gradient(90deg, #6F855C 0%, #9CAF88 52%, #F7F5EF 100%)',
              }}
            />
          </div>
          <span className="font-mono-label text-[11px] text-[#9CAF88] tabular-nums w-9 text-right">
            {beatState.progressPct}%
          </span>
        </div>
      </div>

      {/* Beat 5: Seamless Off-White Cream Bloom Flash handing off cleanly to the Hero */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-30 pointer-events-none"
        style={{
          opacity: beatState.bloomFlash * 0.96,
          background:
            'radial-gradient(ellipse 115% 110% at 50% 48%, #FCFAF5 0%, #F7F5EF 54%, rgba(247, 245, 239, 0.92) 82%, rgba(247, 245, 239, 0.72) 100%)',
        }}
      />

      {/* Bottom-left Muted-by-Default Sound Toggle (procedural Web Audio) */}
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? 'Mute intro ambience' : 'Enable intro ambience'}
        aria-pressed={soundOn}
        className="fixed bottom-7 left-6 sm:left-9 z-40 inline-flex items-center gap-2 px-3 py-2 rounded-full border border-[#9CAF88]/30 bg-[#151C16]/88 text-[11px] font-mono-label tracking-wider text-[#D5E0C9] hover:text-[#FCFAF5] hover:border-[#9CAF88]/70 focus-visible:outline-2 focus-visible:outline-[#9CAF88] focus-visible:outline-offset-2 transition-colors cursor-pointer"
        style={{
          opacity: showSkip ? 1 : 0,
          pointerEvents: showSkip ? 'auto' : 'none',
          transition: 'opacity 400ms ease',
        }}
      >
        {soundOn ? (
          <Icon name="volume-on" size={14} tone="dark" />
        ) : (
          <Icon name="volume-off" size={14} tone="light" />
        )}
        <span className="hidden sm:inline">{soundOn ? 'Sound On' : 'Sound Off'}</span>
      </button>

      {/* Bottom-right Skip Intro Button (appears after ~0.85s, keyboard accessible) */}
      <button
        type="button"
        onClick={triggerSkip}
        aria-label="Skip intro sequence"
        className="fixed bottom-7 right-6 sm:right-9 z-40 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#9CAF88]/50 bg-[#151C16]/90 text-[11px] font-mono-label tracking-[0.14em] uppercase text-[#F7F5EF] hover:border-[#9CAF88] hover:text-[#D5E0C9] focus-visible:outline-2 focus-visible:outline-[#9CAF88] focus-visible:outline-offset-2 transition-colors cursor-pointer"
        style={{
          opacity: showSkip ? 1 : 0,
          pointerEvents: showSkip ? 'auto' : 'none',
          transition: 'opacity 400ms ease',
        }}
      >
        <span>{NEURAL_AWAKENING_CONFIG.text.skipLabel}</span>
        <Icon name="arrow-right" size={14} tone="light" />
      </button>
    </div>
  );
};
