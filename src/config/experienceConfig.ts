/**
 * Central customization points for the Grand Entry intro & 3D dark theme.
 * Edit these constants to tune colors, timing, and particle budgets.
 */
export const EXPERIENCE_CONFIG = {
  intro: {
    durationMs: 5800,
    reducedMotionDurationMs: 1000,
    storageKey: 'db_grand_entry_seen_v1',
    terminalLine: '> initializing intelligence...',
    terminalSubline: 'neural_core.v4 · synaptic init',
    displayName: 'DEEP BUTANI',
    subtitle: 'AI / ML Developer',
    particleCountDesktop: 1350,
    particleCountMobile: 480,
    linkNodeCountDesktop: 52,
    linkNodeCountMobile: 24,
  },
  palette: {
    bg: '#F7F5EF',
    surface: '#FCFAF5',
    sage: '#9CAF88',
    sageDeep: '#4E6140',
    sageSoft: '#DCE4D3',
    introBg: '#141B16',
    text: '#1A211C',
    muted: '#525D54',
  },
} as const;

export function hasSeenIntroInSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(EXPERIENCE_CONFIG.intro.storageKey) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeenInSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(EXPERIENCE_CONFIG.intro.storageKey, '1');
  } catch {
    // sessionStorage unavailable (private browsing / restricted iframe)
  }
}

export function clearIntroSeenInSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(EXPERIENCE_CONFIG.intro.storageKey);
  } catch {
    // ignore storage restriction errors
  }
}

/**
 * Pure easing helper for the Grand Entry loading counter and convergence curve.
 */
export function computeIntroPhaseState(elapsedMs: number, totalMs: number) {
  const t = Math.max(0, Math.min(1, elapsedMs / Math.max(1, totalMs)));
  const progressPct = Math.round(Math.min(100, Math.pow(Math.min(1, t / 0.56), 0.85) * 100));
  const typedCharsRatio = Math.max(0, Math.min(1, (t - 0.02) / 0.25));
  // Particles hold as neural network (0..0.30), converge into name (0.30..0.60), burst on exit (0.89..1)
  const convergeRaw = Math.max(0, Math.min(1, (t - 0.30) / 0.30));
  const converge = 1 - Math.pow(1 - convergeRaw, 3);
  const nameReveal = t >= 0.40;
  const subtitleReveal = t >= 0.56;
  const exiting = t >= 0.89;
  const exitProgress = exiting ? (t >= 1 ? 1 : Math.min(1, (t - 0.89) / 0.11)) : 0;

  return {
    t,
    progressPct,
    typedCharsRatio,
    converge,
    nameReveal,
    subtitleReveal,
    exiting,
    exitProgress,
  };
}
