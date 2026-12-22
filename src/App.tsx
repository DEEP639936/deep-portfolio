import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { ScrollProgress } from './components/ScrollProgress';
import { KineticRibbon } from './components/KineticRibbon';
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
  const [introComplete, setIntroComplete] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('replayIntro') === '1') return false;
    if (params.get('autostart') === '1') return true;
    return hasSeenIntroInSession();
  });
  const [introKey, setIntroKey] = useState(0);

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

  // Smooth scrolling with Lenis + GSAP ScrollTrigger sync
  useEffect(() => {
    if (reducedMotion || !introComplete) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reducedMotion, introComplete]);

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
      className="relative min-h-screen bg-[#F7F5EF] text-[#1A211C]"
    >
      {/* 3D Sage & Off-White Neural Observatory Canvas */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 bg-[#F7F5EF]"
          />
        }
      >
        <NeuralObservatoryCanvas scrollProgress={scrollProgress} />
      </Suspense>

      {/* Subtle Ambient Sage / Warm Alabaster Radial Wash & Micro-Grain */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none observatory-grain"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 46% 38% at 14% 16%, rgba(156, 175, 136, 0.22) 0%, transparent 72%), radial-gradient(ellipse 42% 38% at 86% 24%, rgba(156, 175, 136, 0.18) 0%, transparent 70%), radial-gradient(ellipse 48% 36% at 52% 84%, rgba(111, 133, 92, 0.10) 0%, transparent 72%)',
        }}
      />

      {!introComplete && (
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
      <Navbar activeSection={activeSection} />
      <ScrollProgress
        scrollProgress={scrollProgress}
        activeSection={activeSection}
      />

      <main className="relative z-10">
        <HeroSection />
        <KineticRibbon />
        <AboutSection />
        <ExperienceSection />
        <SkillsSection />
        <ProjectsSection />
        <CertificationsSection />
        <EducationSection />
        <ContactSection />
      </main>

      <div className="relative z-10">
        <FooterSection onReplayIntro={handleReplayIntro} />
      </div>
    </div>
  );
}
