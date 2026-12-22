import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Icon, IconBadge } from '../components/icons/LuxuryIcons';
import { EDUCATION } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';

const EDUCATION_VISUAL = '/src/assets/images/quantum_ring_optics_1797845554822.jpg';

export const EducationSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="education"
      className="relative py-24 sm:py-28 px-5 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-4">
          <p className="luxury-eyebrow mb-3">
            06. Education
          </p>
          <h2
            className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
            style={{ fontSize: 'var(--text-section)' }}
          >
            Academic foundation.
          </h2>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0.92, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative lg:col-span-8 observatory-panel-gold rounded-2xl overflow-hidden"
        >
          <div
            className="absolute inset-0 pointer-events-none bg-[#EDF1E8]"
            aria-hidden="true"
          >
            {!imgFailed && (
              <img
                src={EDUCATION_VISUAL}
                alt=""
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-right opacity-25 saturate-[0.3] hue-rotate-[-95deg]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#FCFAF5] via-[#F7F5EF]/92 to-[#EDF1E8]/55" />
          </div>

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <IconBadge size="lg" variant="glass">
                <Icon name="graduation" size={22} tone="sage" glow />
              </IconBadge>
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A211C]">
                  {EDUCATION.degree}
                </h3>
                <p className="text-sm sm:text-base text-[#525D54] mt-1">
                  {EDUCATION.institution} · {EDUCATION.location}
                </p>
              </div>
            </div>

            <div className="text-xs font-mono-label font-medium text-[#4E6140] sm:text-right shrink-0">
              {EDUCATION.period}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
