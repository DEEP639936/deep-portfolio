import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'db_portfolio_theme_v1';

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in strict contexts
  }
  return 'light';
}

interface ViewTransitionApi {
  ready: Promise<void>;
}

/**
 * Manages light/dark botanical theme with localStorage persistence and a smooth
 * circular radial wipe via the View Transitions API (with graceful CSS fallback).
 */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0E130F' : '#F7F5EF');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const applyThemeWithTransition = useCallback(
    (next: ThemeMode, origin?: { x: number; y: number }) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => ViewTransitionApi;
      };

      if (reduced || typeof doc.startViewTransition !== 'function') {
        document.documentElement.classList.add('theme-transitioning');
        setTheme(next);
        window.setTimeout(() => {
          document.documentElement.classList.remove('theme-transitioning');
        }, 420);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 64;
      const y = origin?.y ?? 32;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.style.setProperty('--theme-origin-x', `${x}px`);
      document.documentElement.style.setProperty('--theme-origin-y', `${y}px`);
      document.documentElement.style.setProperty(
        '--theme-end-radius',
        `${Math.ceil(endRadius)}px`
      );

      const transition = doc.startViewTransition(() => {
        document.documentElement.dataset.theme = next;
        setTheme(next);
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Ignore interrupted transitions
        });
    },
    []
  );

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
      applyThemeWithTransition(next, origin);
      return next;
    },
    [theme, applyThemeWithTransition]
  );

  return { theme, setTheme: applyThemeWithTransition, toggleTheme };
}
