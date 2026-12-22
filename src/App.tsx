import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { ScrollProgress } from './components/ScrollProgress';
import { KineticRibbon } from './components/KineticRibbon';
import { SectionMorph } from './components/SectionMorph';
import { CommandPalette } from './components/CommandPalette';
import { SecretTerminal } from './components/SecretTerminal';
import { KonamiBurst } from './components/KonamiBurst';
import { NotFoundView } from './components/NotFoundView';
import { Icon } from './components/icons/LuxuryIcons';
import { HeroSection } from './sections/HeroSection';
import { AboutSection } from './sections/AboutSection';
import { ExperienceSection } from './sections/ExperienceSection';
import { SkillsSection } from './sections/SkillsSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { CertificationsSection } from './sections/CertificationsSection';
import { EducationSection } from './sections/EducationSection';
import { ContactSection } from './sections/ContactSection';
import { FooterSection } from './sections/FooterSection';
import { useActiveSection } from './hooks/useActiveSection';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useTheme } from './hooks/useTheme';
import { useKonamiCode } from './hooks/useKonamiCode';
import { PORTFOLIO_PROFILE, SectionId } from './data/portfolio';
import { triggerResumeDownload } from './utils/resumeTrigger';
import { buildGmailComposeUrl, copyTextSafely } from './utils/clipboard';
import {
  clearIntroSeenInSession,
  hasSeenIntroInSession,
  markIntroSeenInSession,
} from './config/experienceConfig';

// Lazy-load the heavy Three.js 3D Neural Constellation canvas & Grand Entry intro
const NeuralObservatoryCanvas = lazy(() =>
  import('./components/NeuralObservatoryCanvas').then((mod) => ({
    default: mod.NeuralObservatoryCanvas,
  }))
);

const GrandEntryIntro = lazy(() =>
  import('./components/GrandEntryIntro').then((mod) => ({
    default: mod.GrandEntryIntro,
  }))
);

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const reducedMotion = useReducedMotion();
  const { activeSection, scrollProgress } = useActiveSection();
  const { theme, toggleTheme } = useTheme();
  const [introComplete, setIntroComplete] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('replayIntro') === '1') return false;
    if (params.get('autostart') === '1') return true;
    return hasSeenIntroInSession();
  });
  const [introKey, setIntroKey] = useState(0);
  const [commandOpen, setCommandOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [konamiUnlocked, setKonamiUnlocked] = useState(false);
  const [konamiBurstKey, setKonamiBurstKey] = useState(0);
  const [requestedProjectId, setRequestedProjectId] = useState<
    'hazardlens' | 'attendx' | null
  >(null);
  const [morphPulseKey, setMorphPulseKey] = useState(0);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    actionHref?: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const showToast = useCallback(
    (
      message: string,
      options?: { actionLabel?: string; actionHref?: string; duration?: number }
    ) => {
      setToast({
        message,
        actionLabel: options?.actionLabel,
        actionHref: options?.actionHref,
      });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, options?.duration ?? 2800);
    },
    []
  );

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const isNotFound =
    pathname !== '/' && pathname !== '/index.html' && pathname !== '';

  const handleIntroComplete = useCallback(() => {
    markIntroSeenInSession();
    setIntroComplete(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    clearIntroSeenInSession();
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroKey((k) => k + 1);
    setIntroComplete(false);
  }, []);

  const handleNavigateSection = useCallback(
    (id: SectionId) => {
      const target = document.getElementById(id);
      if (!target) return;
      if (!reducedMotion) {
        setMorphPulseKey((k) => k + 1);
      }
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.start();
        lenisRef.current.scrollTo(target, { duration: 0.95, offset: -12, immediate: false });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion]
  );

  const handleCopyEmail = useCallback(() => {
    void copyTextSafely(PORTFOLIO_PROFILE.email).then((ok) => {
      showToast(
        ok
          ? `Email copied · ${PORTFOLIO_PROFILE.email}`
          : PORTFOLIO_PROFILE.email,
        {
          actionLabel: 'Open Gmail',
          actionHref: buildGmailComposeUrl(PORTFOLIO_PROFILE.email),
          duration: 5000,
        }
      );
    });
  }, [showToast]);

  // Listen for clicks on any email icon button across Contact & Footer sections
  useEffect(() => {
    const onEmailAction = (event: Event) => {
      const custom = event as CustomEvent<{ email?: string; copied?: boolean }>;
      const email = custom.detail?.email || PORTFOLIO_PROFILE.email;
      const copied = custom.detail?.copied !== false;
      showToast(copied ? `Email copied · ${email}` : email, {
        actionLabel: 'Open Gmail',
        actionHref: buildGmailComposeUrl(email),
        duration: 5200,
      });
    };
    window.addEventListener('db:email-action', onEmailAction);
    return () => window.removeEventListener('db:email-action', onEmailAction);
  }, [showToast]);

  const handleDownloadResume = useCallback(() => {
    void triggerResumeDownload().then((res) => {
      if (res.ok) showToast('Resume PDF download started');
    });
  }, [showToast]);

  const handleOpenProject = useCallback(
    (id: 'hazardlens' | 'attendx') => {
      handleNavigateSection('projects');
      window.setTimeout(() => {
        setRequestedProjectId(id);
      }, reducedMotion ? 0 : 280);
    },
    [handleNavigateSection, reducedMotion]
  );

  const handleClearRequestedProject = useCallback(() => {
    setRequestedProjectId(null);
  }, []);

  const handleToggleThemeFromPalette = useCallback(() => {
    const next = toggleTheme();
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Observatory`);
  }, [toggleTheme, showToast]);

  // Konami Code Easter Egg: ↑ ↑ ↓ ↓ ← → ← → B A
  useKonamiCode(() => {
    setKonamiUnlocked(true);
    setKonamiBurstKey((k) => k + 1);
    setTerminalOpen(true);
    showToast('Konami Code Unlocked · Secret Terminal Opened');
  });

  // Global keyboard shortcuts: Ctrl/Cmd + K (Command Palette), ` (Secret Terminal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        setTerminalOpen(false);
        return;
      }

      if (e.key === '`' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
        setCommandOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Global passive pointer spotlight tracker for cards (zero React re-renders)
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    if (window.matchMedia?.('(pointer: coarse)').matches) return;

    let activeEl: HTMLElement | null = null;

    const clearActive = () => {
      if (activeEl) {
        activeEl.style.setProperty('--spot-opacity', '0');
        activeEl = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>(
        '.observatory-panel, .observatory-panel-gold, .spotlight-card'
      );

      if (!card) {
        clearActive();
        return;
      }

      if (activeEl && activeEl !== card) {
        activeEl.style.setProperty('--spot-opacity', '0');
      }
      activeEl = card;

      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
      card.style.setProperty('--spot-opacity', '1');
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', clearActive);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', clearActive);
      clearActive();
    };
  }, [reducedMotion]);

  // Smooth scrolling with Lenis + GSAP ScrollTrigger sync
  useEffect(() => {
    if (reducedMotion || !introComplete) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion, introComplete]);

  // Pause Lenis & background html/body scroll while any modal/palette/terminal is open
  useEffect(() => {
    const modalOpen = commandOpen || terminalOpen || projectModalOpen;
    if (modalOpen) {
      lenisRef.current?.stop();
      const prevHtmlOverflow = document.documentElement.style.overflow;
      const prevBodyOverflow = document.body.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      return () => {
        document.documentElement.style.overflow = prevHtmlOverflow;
        document.body.style.overflow = prevBodyOverflow;
        lenisRef.current?.start();
      };
    }
    lenisRef.current?.start();
    return undefined;
  }, [commandOpen, terminalOpen, projectModalOpen]);

  // Subtle parallax depth on section headings via GSAP ScrollTrigger
  useEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('main section').forEach((section) => {
        const heading = section.querySelector('h2');
        if (!heading) return;
        gsap.fromTo(
          heading,
          { y: 18 },
          {
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 85%',
              end: 'top 40%',
              scrub: 0.6,
            },
          }
        );
      });
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      data-intro-complete={introComplete ? 'true' : 'false'}
      data-active-section={activeSection}
      data-theme={theme}
      className="relative min-h-screen bg-[#F7F5EF] text-[#1A211C]"
    >
      {/* Keyboard Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#4E6140] focus:text-[#F7F5EF] focus:text-xs focus:font-mono-label focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* 3D Sage & Off-White / Forest Obsidian Neural Observatory Canvas */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 bg-[#F7F5EF]"
          />
        }
      >
        <NeuralObservatoryCanvas
          scrollProgress={scrollProgress}
          theme={theme}
          paused={!introComplete && !isNotFound}
        />
      </Suspense>

      {/* Subtle Ambient Sage / Warm Alabaster Radial Wash & Micro-Grain */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none observatory-grain"
      />
      <div
        aria-hidden="true"
        className="ambient-observatory-wash fixed inset-0 z-[1] pointer-events-none transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(ellipse 46% 38% at 14% 16%, rgba(156, 175, 136, 0.22) 0%, transparent 72%), radial-gradient(ellipse 42% 38% at 86% 24%, rgba(156, 175, 136, 0.18) 0%, transparent 70%), radial-gradient(ellipse 48% 36% at 52% 84%, rgba(111, 133, 92, 0.10) 0%, transparent 72%)',
        }}
      />

      {/* Brief Section Morph Veil during jump transitions */}
      {morphPulseKey > 0 && !reducedMotion && (
        <div
          key={morphPulseKey}
          aria-hidden="true"
          className="section-morph-veil fixed inset-0 z-[35] pointer-events-none"
        />
      )}

      {!introComplete && !isNotFound && (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="fixed inset-0 z-[100] bg-[#111612]"
            />
          }
        >
          <GrandEntryIntro key={introKey} onComplete={handleIntroComplete} />
        </Suspense>
      )}

      <CustomCursor />
      <Navbar
        activeSection={activeSection}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onNavigateSection={handleNavigateSection}
      />
      {!isNotFound && (
        <ScrollProgress
          scrollProgress={scrollProgress}
          activeSection={activeSection}
          onNavigateSection={handleNavigateSection}
        />
      )}

      {isNotFound ? (
        <NotFoundView
          pathname={pathname}
          onReturnHome={() => {
            window.history.pushState({}, '', '/');
            setPathname('/');
          }}
        />
      ) : (
        <main id="main-content" tabIndex={-1} className="relative z-10 focus:outline-none">
          <HeroSection />
          <KineticRibbon />
          <SectionMorph>
            <AboutSection />
          </SectionMorph>
          <SectionMorph>
            <ExperienceSection />
          </SectionMorph>
          <SectionMorph>
            <SkillsSection />
          </SectionMorph>
          <SectionMorph>
            <ProjectsSection
              requestedProjectId={requestedProjectId}
              onClearRequestedProject={handleClearRequestedProject}
              onModalOpenChange={setProjectModalOpen}
            />
          </SectionMorph>
          <SectionMorph>
            <CertificationsSection />
          </SectionMorph>
          <SectionMorph>
            <EducationSection />
          </SectionMorph>
          <SectionMorph>
            <ContactSection />
          </SectionMorph>
        </main>
      )}

      <div className="relative z-10">
        <FooterSection />
      </div>

      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        theme={theme}
        onNavigateSection={handleNavigateSection}
        onOpenProject={handleOpenProject}
        onToggleTheme={handleToggleThemeFromPalette}
        onCopyEmail={handleCopyEmail}
        onDownloadResume={handleDownloadResume}
        onReplayIntro={handleReplayIntro}
        onOpenTerminal={() => setTerminalOpen(true)}
      />

      {/* Hidden Secret Terminal (Konami Code or ` key) */}
      <SecretTerminal
        open={terminalOpen}
        unlockedViaKonami={konamiUnlocked}
        onClose={() => setTerminalOpen(false)}
        onToggleTheme={handleToggleThemeFromPalette}
        onCopyEmail={handleCopyEmail}
        onOpenProject={handleOpenProject}
      />

      {/* Konami Botanical Particle Burst */}
      <KonamiBurst triggerKey={konamiBurstKey} />

      {/* Sleek Status Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#9CAF88]/55 bg-[#161D18] text-[#F7F5EF] shadow-xl text-xs font-mono-label max-w-[calc(100vw-2rem)]"
          >
            <Icon name="sparkles" size={14} tone="dark" />
            <span className="truncate">{toast.message}</span>
            {toast.actionHref && toast.actionLabel && (
              <a
                href={toast.actionHref}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#9CAF88]/45 bg-[#243026] text-[#D5E0C9] hover:text-[#FCFAF5] hover:border-[#9CAF88] transition-colors whitespace-nowrap"
              >
                <span>{toast.actionLabel}</span>
                <Icon name="external" size={12} tone="dark" />
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
