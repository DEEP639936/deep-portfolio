/**
 * Central configuration for "THE NEURAL AWAKENING" — photo-free 12-second
 * cinematic intro where "DEEP BUTANI" is sculpted from thousands of luminous
 * 3D particles and metallic micro-shards.
 */
export const NEURAL_AWAKENING_CONFIG = {
  /** Total timeline length in seconds (single master GSAP timeline) */
  totalDurationSec: 12.0,

  /** Short calm fade duration (seconds) when prefers-reduced-motion is enabled */
  reducedMotionDurationSec: 2.5,

  /** sessionStorage key so the intro runs once per browser session */
  storageKey: 'db_neural_awakening_seen_v2',

  /** Set to false to disable sessionStorage gating during development */
  playOncePerSession: true,

  /** Delay (seconds) before the "Skip Intro" button fades in */
  skipButtonDelaySec: 0.85,

  /** Smooth fade-out duration (seconds) when user clicks Skip or presses Escape */
  skipFadeDurationSec: 0.45,

  /** Copy shown across the cinematic beats */
  text: {
    terminalInit: '> initializing intelligence...',
    terminalNeural: '> mapping neural pathways...',
    terminalWrite: '> sculpting identity matrix...',
    terminalReady: '> neural core online',
    displayName: 'DEEP BUTANI',
    title: 'AI / ML DEVELOPER',
    /** Editable tagline displayed below the title */
    tagline: 'Turning data into intelligence.',
    skipLabel: 'Skip Intro',
  },

  /** Per-beat start/end timestamps (in seconds) within totalDurationSec */
  beats: {
    voidStart: 0.0,
    voidEnd: 1.6,

    neuralBirthStart: 1.6,
    neuralBirthEnd: 4.0,

    assembleStart: 4.0,
    assembleEnd: 7.6,

    holdRevealStart: 7.6,
    holdRevealEnd: 10.5,

    flyThroughStart: 10.5,
    flyThroughEnd: 12.0,
  },

  /** Portfolio-matched Botanical Ink, Sage & Off-White Ivory palette */
  colors: {
    obsidian: '#111612',
    obsidianDeep: '#0B0F0C',
    sage: '#9CAF88',
    sageSoft: '#D5E0C9',
    sageMid: '#6F855C',
    sageDeep: '#4E6140',
    ivory: '#F7F5EF',
    creamPure: '#FCFAF5',
    mutedText: '#C5CEBC',
  },

  /** Adaptive budgets (auto-selected by viewport width, DPR & CPU cores) */
  particles: {
    desktopHigh: 28000, // viewport >= 1024px & hardwareConcurrency >= 6
    desktopStandard: 18000, // laptops / mid-tier desktop
    mobileOrLowEnd: 7500, // mobile (<768px) or low-end CPU cores <= 4
    shardsDesktop: 1400, // 3D faceted metallic micro-shards snapping into letters
    shardsMobile: 520,
    synapseNodesDesktop: 76,
    synapseNodesMobile: 32,
    speedLinesDesktop: 180,
    speedLinesMobile: 72,
  },
} as const;

export type AwakeningBeatId =
  | 'void'
  | 'neural-birth'
  | 'assemble'
  | 'hold-reveal'
  | 'fly-through';

export interface AwakeningBeatState {
  timeSec: number;
  normalized: number;
  beat: AwakeningBeatId;
  /** 0..100 counter for Beat 1 (VOID) */
  progressPct: number;
  /** 0..1 typing ratio for terminal prompt */
  typedRatio: number;
  /** 0..1 reveal of central star & horizontal horizon line */
  horizonProgress: number;
  /** 0..1 neural network bloom expansion */
  birthProgress: number;
  /** 0..1 particle + shard left-to-right assembly into DEEP BUTANI */
  assembleProgress: number;
  /** -1..1 normalized laser write-head X position sweeping across the name */
  writeHeadX: number;
  /** 0..1 visibility of the laser write-head beam */
  writeHeadOpacity: number;
  /** 0..1 shimmer sweep across the completed 3D name */
  shimmerProgress: number;
  /** 0..1 title blur-to-sharp fade */
  titleProgress: number;
  /** 0..1 tagline fade */
  taglineProgress: number;
  /** 0..1 glitch pulse right as the name locks in */
  glitchIntensity: number;
  /** 0..1 camera fly-through push & shatter exit */
  exitProgress: number;
  /** 0..1 bloom flash peaking near the Hero handoff */
  bloomFlash: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function range01(t: number, start: number, end: number): number {
  return clamp01((t - start) / Math.max(0.0001, end - start));
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInCubic(x: number): number {
  return x * x * x;
}

/**
 * Pure deterministic helper mapping a timeline timestamp (0..12s) to
 * normalized progress values for every beat of "THE NEURAL AWAKENING".
 */
export function computeAwakeningBeat(rawTimeSec: number): AwakeningBeatState {
  const { totalDurationSec, beats } = NEURAL_AWAKENING_CONFIG;
  const timeSec = Math.max(0, Math.min(totalDurationSec, rawTimeSec));
  const normalized = clamp01(timeSec / totalDurationSec);

  let beat: AwakeningBeatId = 'void';
  if (timeSec >= beats.flyThroughStart) beat = 'fly-through';
  else if (timeSec >= beats.holdRevealStart) beat = 'hold-reveal';
  else if (timeSec >= beats.assembleStart) beat = 'assemble';
  else if (timeSec >= beats.neuralBirthStart) beat = 'neural-birth';

  const typedRatio = range01(timeSec, 0.1, 1.25);
  const progressPct = Math.round(
    Math.min(100, Math.pow(range01(timeSec, 0.0, beats.voidEnd), 0.9) * 100)
  );
  const horizonProgress = easeOutCubic(range01(timeSec, 0.18, 1.45));
  const birthProgress = easeOutCubic(
    range01(timeSec, beats.neuralBirthStart, beats.neuralBirthEnd)
  );
  const assembleProgress = easeInOutCubic(
    range01(timeSec, beats.assembleStart, beats.assembleEnd)
  );

  // Sync laser write-head tightly with the leading edge of particles locking left-to-right
  const rawSweep = range01(timeSec, beats.assembleStart, beats.assembleEnd - 0.15);
  const writeHeadX = -1.04 + Math.min(1, assembleProgress * 1.18) * 2.08;
  const writeHeadOpacity =
    rawSweep > 0 && rawSweep < 1 ? Math.sin(rawSweep * Math.PI) : 0;

  const shimmerProgress = range01(
    timeSec,
    beats.holdRevealStart,
    beats.holdRevealStart + 2.1
  );

  // Brief crisp lock-in glitch flicker around 7.55s - 7.98s
  const gStart = beats.assembleEnd - 0.08;
  const gEnd = beats.assembleEnd + 0.36;
  const glitchIntensity =
    timeSec >= gStart && timeSec <= gEnd
      ? Math.sin(((timeSec - gStart) / (gEnd - gStart)) * Math.PI)
      : 0;

  const titleProgress = easeOutCubic(
    range01(timeSec, beats.holdRevealStart + 0.25, beats.holdRevealStart + 1.15)
  );
  const taglineProgress = easeOutCubic(
    range01(timeSec, beats.holdRevealStart + 0.85, beats.holdRevealStart + 1.75)
  );
  const exitProgress = easeInCubic(
    range01(timeSec, beats.flyThroughStart, beats.flyThroughEnd)
  );
  const bloomFlash =
    exitProgress > 0
      ? Math.sin(clamp01(range01(timeSec, 10.75, 11.95)) * Math.PI)
      : 0;

  return {
    timeSec,
    normalized,
    beat,
    progressPct,
    typedRatio,
    horizonProgress,
    birthProgress,
    assembleProgress,
    writeHeadX,
    writeHeadOpacity,
    shimmerProgress,
    titleProgress,
    taglineProgress,
    glitchIntensity,
    exitProgress,
    bloomFlash,
  };
}

/**
 * Selects optimal particle & 3D micro-shard budgets for the current device.
 */
export function selectParticleBudget(): {
  count: number;
  shards: number;
  synapseNodes: number;
  speedLines: number;
  isMobile: boolean;
  isLowEnd: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      count: NEURAL_AWAKENING_CONFIG.particles.desktopStandard,
      shards: NEURAL_AWAKENING_CONFIG.particles.shardsDesktop,
      synapseNodes: NEURAL_AWAKENING_CONFIG.particles.synapseNodesDesktop,
      speedLines: NEURAL_AWAKENING_CONFIG.particles.speedLinesDesktop,
      isMobile: false,
      isLowEnd: false,
    };
  }
  const width = window.innerWidth;
  const dpr = window.devicePixelRatio || 1;
  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 4;

  const isMobile = width < 768;
  const isLowEnd = isMobile || cores <= 4 || (width < 1024 && dpr <= 1.5);

  if (isLowEnd) {
    return {
      count: NEURAL_AWAKENING_CONFIG.particles.mobileOrLowEnd,
      shards: NEURAL_AWAKENING_CONFIG.particles.shardsMobile,
      synapseNodes: NEURAL_AWAKENING_CONFIG.particles.synapseNodesMobile,
      speedLines: NEURAL_AWAKENING_CONFIG.particles.speedLinesMobile,
      isMobile,
      isLowEnd: true,
    };
  }

  const isHighEnd = width >= 1024 && cores >= 6;
  return {
    count: isHighEnd
      ? NEURAL_AWAKENING_CONFIG.particles.desktopHigh
      : NEURAL_AWAKENING_CONFIG.particles.desktopStandard,
    shards: isHighEnd
      ? NEURAL_AWAKENING_CONFIG.particles.shardsDesktop
      : Math.round(NEURAL_AWAKENING_CONFIG.particles.shardsDesktop * 0.72),
    synapseNodes: NEURAL_AWAKENING_CONFIG.particles.synapseNodesDesktop,
    speedLines: NEURAL_AWAKENING_CONFIG.particles.speedLinesDesktop,
    isMobile: false,
    isLowEnd: false,
  };
}
