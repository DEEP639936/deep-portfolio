import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Icon } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE, SOFT_SKILLS } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { StatsBar } from '../components/StatsBar';
import {
  NeuralArtifactCanvas,
  type ArtifactMode,
} from '../components/NeuralArtifactCanvas';

const ABOUT_VISUAL = '/src/assets/images/neural_glass_core_1797845554418.jpg';

const ARTIFACT_MODES: {
  id: ArtifactMode;
  label: string;
  caption: string;
}[] = [
  { id: 'data', label: 'Data', caption: 'Tensor Lattice' },
  { id: 'model', label: 'Model', caption: 'Neural Inference' },
  { id: 'api', label: 'API', caption: 'Orbital Routing' },
];

export const AboutSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [artifactMode, setArtifactMode] = useState<ArtifactMode>('model');
  const [pulseSeq, setPulseSeq] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleCanvasPulse = useCallback(() => {
    setPulseSeq((prev) => prev + 1);
  }, []);

  const handleModeKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % ARTIFACT_MODES.length
        : (idx - 1 + ARTIFACT_MODES.length) % ARTIFACT_MODES.length;
    setArtifactMode(ARTIFACT_MODES[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  const activeMeta =
    ARTIFACT_MODES.find((m) => m.id === artifactMode) ?? ARTIFACT_MODES[1];

  return (
    <section
      id="about"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto">
        <StatsBar />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">
              01. About
            </p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Engineering intelligence from data to deployment.
            </h2>
          </div>

          <div className="observatory-panel-gold rounded-2xl p-2.5 group">
            <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#060907] border border-[#9CAF88]/28">
              <NeuralArtifactCanvas
                mode={artifactMode}
                pulseSeq={pulseSeq}
                fallbackImageSrc={ABOUT_VISUAL}
              />

              {/* Subtle architectural vignette & top/bottom legibility scrims */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#060907]/82 via-[#060907]/32 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#060907]/92 via-[#060907]/52 to-transparent"
              />

              {/* Precision optical corner reticle ticks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#C8D4BC]/65"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#C8D4BC]/65"
              />

              {/* Top Editorial Plate Metadata + Quiet Pulse Affordance */}
              <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                <span className="text-[10px] font-mono-label tracking-[0.16em] uppercase text-[#C8D4BC]/90 whitespace-nowrap">
                  Fig. 01 · Interactive Core
                </span>
                <button
                  type="button"
                  onClick={handleCanvasPulse}
                  aria-label="Send signal pulse through 3D neural core"
                  className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#9CAF88]/35 bg-[#0E130F]/60 text-[10px] font-mono-label tracking-[0.14em] uppercase text-[#DCE7CE] hover:border-[#DCE7CE]/70 hover:bg-[#1B251D]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9CAF88] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Icon name="sparkles" size={11} tone="light" />
                  <span>Pulse</span>
                </button>
              </div>

              {/* Hover interaction hint (desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-11 left-4 right-4 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              >
                <span className="text-[10px] font-mono-label tracking-[0.1em] text-[#A9B5A3]/85">
                  Drag to orbit · Click to pulse
                </span>
              </div>

              {/* Interactive Bottom Mode Dock (replaces static "Data · Model · API") */}
              <div className="absolute bottom-2.5 sm:bottom-3 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between gap-2 sm:gap-3 pt-2 border-t border-[#9CAF88]/22">
                <div
                  role="tablist"
                  aria-label="Neural artifact architecture layers"
                  className="flex items-center gap-2.5 sm:gap-3.5"
                >
                  {ARTIFACT_MODES.map((m, idx) => {
                    const isActive = m.id === artifactMode;
                    return (
                      <button
                        key={m.id}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => setArtifactMode(m.id)}
                        onKeyDown={(e) => handleModeKeyDown(e, idx)}
                        className={`relative pb-1 text-[11px] font-mono-label tracking-[0.08em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9CAF88] rounded-sm whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'text-[#F7F5EF]'
                            : 'text-[#A9B5A3]/80 hover:text-[#DCE7CE]'
                        }`}
                      >
                        {m.label}
                        {isActive && (
                          <motion.span
                            layoutId="artifact-mode-underline"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 34,
                            }}
                            className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#C8D4BC]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <span className="text-[11px] font-mono-label text-[#C8D4BC] whitespace-nowrap truncate">
                  {activeMeta.caption}
                </span>
              </div>
            </div>
          </div>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0.92, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 flex flex-col gap-8 lg:pt-8"
        >
          <div className="observatory-panel rounded-2xl p-6 sm:p-8 flex flex-col gap-5">
            <p className="text-base sm:text-lg text-[#2E3830] leading-relaxed">
              {PORTFOLIO_PROFILE.objective}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-[#9CAF88]/30 text-sm text-[#525D54]">
              <span>
                Based in <strong className="text-[#1A211C] font-medium">{PORTFOLIO_PROFILE.location}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Role Focus <strong className="text-[#1A211C] font-medium">{PORTFOLIO_PROFILE.title}</strong>
              </span>
            </div>
          </div>

          {/* Soft Skills Architectural Grid */}
          <div>
            <h3 className="luxury-eyebrow mb-4">
              Core Strengths &amp; Soft Skills
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SOFT_SKILLS.map((skill, index) => (
                <div
                  key={skill}
                  className="observatory-panel rounded-xl p-4 flex flex-col justify-between gap-2 hover:border-[#4E6140]/60 transition-colors"
                >
                  <span className="text-[11px] font-mono-label tabular-nums text-[#4E6140]">
                    0{index + 1}
                  </span>
                  <span className="text-sm font-medium text-[#1A211C] leading-snug">
                    {skill}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
        </div>
      </div>
    </section>
  );
};
