import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Icon, IconBadge } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE, SOFT_SKILLS } from '../data/portfolio';
import { TiltCard } from '../components/TiltCard';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { StatsBar } from '../components/StatsBar';

const ABOUT_VISUAL = '/src/assets/images/neural_glass_core_1797845554418.jpg';

export const AboutSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="about"
      className="relative py-24 sm:py-32 px-5 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto">
        <StatsBar />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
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

          <TiltCard accent="iris" className="observatory-panel-gold specular-shine p-2.5">
            <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#1A211C]">
              {!imgFailed ? (
                <img
                  src={ABOUT_VISUAL}
                  alt="Abstract translucent glass neural core sculpture"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-center saturate-[0.35] hue-rotate-[-95deg] brightness-[0.95] contrast-[1.05]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#E5EBE0] text-[#4E6140] gap-2.5">
                  <IconBadge size="lg" variant="glass">
                    <Icon name="layers" size={22} tone="sage" glow />
                  </IconBadge>
                  <span className="text-xs font-mono-label text-[#525D54]">
                    Neural Core Architecture
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#9CAF88]/18 mix-blend-color"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#141B16]/88 via-[#141B16]/40 to-transparent"
              />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[11px] font-mono-label">
                <span className="text-[#F7F5EF]">Data · Model · API</span>
                <span className="text-[#C8D4BC]">System Craft</span>
              </div>
            </div>
          </TiltCard>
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
