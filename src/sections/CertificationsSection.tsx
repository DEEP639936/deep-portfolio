import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Icon, IconBadge } from '../components/icons/LuxuryIcons';
import { ACHIEVEMENTS, CERTIFICATIONS } from '../data/portfolio';
import { TiltCard } from '../components/TiltCard';
import { useReducedMotion } from '../hooks/useReducedMotion';

const MONOLITH_BANNER = '/src/assets/images/cyber_prism_waves_1797845553945.jpg';

export const CertificationsSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [bannerError, setBannerError] = useState(false);

  return (
    <section
      id="certifications"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-9 sm:gap-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">
              05. Certifications &amp; Achievements
            </p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Verified cloud &amp; AI credentials.
            </h2>
          </div>
        </div>

        {/* 6 Certifications Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CERTIFICATIONS.map((cert, idx) => (
            <motion.div
              key={cert.title}
              initial={reducedMotion ? false : { opacity: 0.92, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.45,
                delay: reducedMotion ? 0 : idx * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <TiltCard
                accent={idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'cyan' : 'iris'}
                className="observatory-panel h-full"
              >
                <div className="p-6 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <p className="text-[11px] font-mono-label mb-2 text-[#4E6140]">
                      {cert.domain}
                    </p>
                    <h3 className="font-display text-xl font-bold tracking-tight text-[#1A211C] leading-snug">
                      {cert.title}
                    </h3>
                  </div>
                  <div className="pt-3 border-t border-[#9CAF88]/25 flex items-center justify-between text-xs text-[#525D54]">
                    <span>{cert.issuer}</span>
                    <Icon name="check-circle" size={18} tone="sage" glow />
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>

        {/* Achievements & Activities Banner */}
        <div className="relative observatory-panel-gold rounded-2xl overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none bg-[#EDF1E8]"
            aria-hidden="true"
          >
            {!bannerError && (
              <img
                src={MONOLITH_BANNER}
                alt=""
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover object-right opacity-28 saturate-[0.3] hue-rotate-[-95deg] contrast-[1.05]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#FCFAF5] via-[#F7F5EF]/94 via-60% to-[#EDF1E8]/60" />
          </div>

          <div className="relative z-10 p-6 sm:p-10 max-w-3xl">
            <div className="flex items-center gap-3 luxury-eyebrow mb-6">
              <IconBadge size="sm" variant="glass">
                <Icon name="award" size={16} tone="sage" glow />
              </IconBadge>
              <span>Achievements &amp; Activities</span>
            </div>
            <div className="flex flex-col gap-5">
              {ACHIEVEMENTS.map((achievement, idx) => (
                <div
                  key={achievement}
                  className="flex items-start gap-4 text-sm sm:text-base text-[#1A211C] leading-relaxed"
                >
                  <span className="font-mono-label text-xs text-[#4E6140] font-semibold mt-1 tabular-nums shrink-0">
                    0{idx + 1}
                  </span>
                  <p>{achievement}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
