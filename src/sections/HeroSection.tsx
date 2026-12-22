import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icon } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import { MagneticButton } from '../components/MagneticButton';
import { TiltCard } from '../components/TiltCard';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { triggerResumeDownload } from '../utils/resumeTrigger';

export const HeroSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [roleIndex, setRoleIndex] = useState(0);
  const [photoError, setPhotoError] = useState(false);
  const [resumeState, setResumeState] = useState<'idle' | 'loading' | 'done'>('idle');

  const handleDownloadResume = async () => {
    if (resumeState === 'loading') return;
    setResumeState('loading');
    const result = await triggerResumeDownload();
    if (result.ok) {
      setResumeState('done');
      window.setTimeout(() => setResumeState('idle'), 2400);
    } else {
      setResumeState('idle');
    }
  };

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % PORTFOLIO_PROFILE.cyclingRoles.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const letters = PORTFOLIO_PROFILE.name.split('');
  const currentRole = PORTFOLIO_PROFILE.cyclingRoles[roleIndex];

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center pt-24 pb-20 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Primary Typographic Anchor */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 luxury-eyebrow">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Icon name="map-pin" size={14} tone="sage" />
              <span>{PORTFOLIO_PROFILE.location}</span>
            </span>
            <span aria-hidden="true" className="text-[#9CAF88] hidden sm:inline">
              ·
            </span>
            <span className="text-[#525D54] whitespace-nowrap">
              AI &amp; Backend Engineering
            </span>
            <span aria-hidden="true" className="text-[#9CAF88] hidden sm:inline">
              ·
            </span>
            <span className="text-[#4E6140] whitespace-nowrap">
              Open to Opportunities
            </span>
          </div>

          {/* Sculptural Cormorant Garamond split-text reveal */}
          <h1
            className="font-display font-semibold tracking-[-0.025em] text-[#1A211C] text-balance leading-[0.94]"
            style={{ fontSize: 'var(--text-hero)' }}
            aria-label={PORTFOLIO_PROFILE.name}
          >
            {letters.map((char, idx) => (
              <motion.span
                key={`${char}-${idx}`}
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.48,
                  delay: reducedMotion ? 0 : 0.028 * idx,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="inline-block ink-headline-text"
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            ))}
          </h1>

          {/* Cycling Role Subtitle */}
          <div className="min-h-8 flex items-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={currentRole}
                initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -5 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block text-lg sm:text-xl font-semibold text-[#4E6140] tracking-wide"
              >
                {currentRole}
              </motion.p>
            </AnimatePresence>
          </div>

          <p className="max-w-2xl text-base sm:text-lg text-[#2F3A32] leading-relaxed">
            {PORTFOLIO_PROFILE.objective}
          </p>

          {/* Two Magnetic CTA Buttons with Ripple Effect */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <MagneticButton href="#projects" variant="primary">
              <span>View Projects</span>
              <Icon name="arrow-up-right" size={16} tone="light" />
            </MagneticButton>

            <MagneticButton
              type="button"
              onClick={() => {
                void handleDownloadResume();
              }}
              variant="secondary"
              className="cursor-pointer"
            >
              {resumeState === 'done' ? (
                <>
                  <Icon name="check" size={16} tone="sage" />
                  <span>Resume Downloaded</span>
                </>
              ) : (
                <>
                  <Icon name="download" size={16} tone="sage" />
                  <span>
                    {resumeState === 'loading' ? 'Preparing PDF...' : 'Download Resume'}
                  </span>
                </>
              )}
            </MagneticButton>
          </div>

          <a
            href="#about"
            className="mt-2 inline-flex items-center gap-2 text-xs font-mono-label tracking-wider text-[#525D54] hover:text-[#4E6140] transition-colors self-start"
          >
            <span>Scroll to explore</span>
            <Icon name="arrow-down" size={14} tone="muted" />
          </a>
        </div>

        {/* Right Framed Portrait with Interactive 3D Tilt */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0.92, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex justify-center lg:justify-end"
        >
          <TiltCard
            accent="gold"
            className="observatory-panel-gold specular-shine w-full max-w-[392px] p-3"
          >
            <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-[#E5EBE0] border border-[#9CAF88]/40">
              {!photoError ? (
                <img
                  src={PORTFOLIO_PROFILE.profileImage}
                  alt="Deep Butani — AI/ML Developer and Python Developer"
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setPhotoError(true)}
                  className="w-full h-full object-cover object-[50%_47%] scale-[1.46] contrast-[1.04] saturate-[0.9] transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#E5EBE0] text-[#4E6140]">
                  <span className="font-display text-5xl font-bold">
                    {PORTFOLIO_PROFILE.initials}
                  </span>
                  <span className="mt-2 text-xs font-mono-label text-[#525D54]">
                    {PORTFOLIO_PROFILE.name}
                  </span>
                </div>
              )}

              {/* Subtle botanical sage edge wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#4E6140]/16 via-transparent to-[#9CAF88]/18"
              />

              {/* Precision corner reticle ticks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[#F7F5EF]/90"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[#F7F5EF]/90"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#9CAF88]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#9CAF88]"
              />

              {/* Bottom Editorial Scrim only for overlay caption legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-44 pointer-events-none bg-gradient-to-t from-[#141B16]/94 via-[#141B16]/62 to-transparent"
              />

              {/* Bottom Metadata Dock inside Portrait Frame */}
              <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col gap-3">
                <div className="flex items-baseline justify-between border-b border-[#F7F5EF]/20 pb-2.5">
                  <div>
                    <p className="text-[11px] font-mono-label tracking-wider text-[#C8D4BC]">
                      Creator Profile
                    </p>
                    <p className="font-display text-2xl font-bold tracking-tight text-[#F7F5EF]">
                      {PORTFOLIO_PROFILE.name}
                    </p>
                  </div>
                  <span className="text-xs font-mono-label text-[#DCE4D3]">
                    B.Sc. AI &amp; ML
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-mono-label text-[#C4CEB8]">
                      Core Stack
                    </span>
                    <span className="font-medium text-[#F7F5EF] whitespace-nowrap">
                      Python · FastAPI · RAG
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] font-mono-label text-[#C4CEB8]">
                      Deployed Systems
                    </span>
                    <span className="font-mono-label tabular-nums text-[#C8D4BC] whitespace-nowrap">
                      10+ Apps · 02 Flagship
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </TiltCard>
        </motion.div>

        {/* Full-Width Editorial Summary Strip below Hero Split */}
        <div className="lg:col-span-12 pt-6 mt-2 border-t border-[#9CAF88]/35 grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <span className="block text-[11px] font-mono-label text-[#525D54] mb-1">
              Discipline
            </span>
            <span className="font-medium text-[#1A211C]">
              AI / ML &amp; Backend Engineering
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-mono-label text-[#525D54] mb-1">
              Academic Track
            </span>
            <span className="font-medium text-[#1A211C]">
              B.Sc. AI &amp; ML · KES Shroff
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-mono-label text-[#525D54] mb-1">
              Primary Stack
            </span>
            <span className="font-mono-label text-[#4E6140] font-medium text-xs">
              Python · FastAPI · SQL · RAG
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-mono-label text-[#525D54] mb-1">
              Credentials
            </span>
            <span className="font-mono-label tabular-nums text-[#4E6140] font-medium text-xs">
              06 Certifications · 10+ Deployed
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
