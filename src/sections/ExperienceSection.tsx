import React from 'react';
import { motion } from 'framer-motion';
import { EXPERIENCE_ITEMS } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const ExperienceSection: React.FC = () => {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="experience"
      className="relative py-24 sm:py-32 px-5 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-4">
          <p className="luxury-eyebrow mb-3">
            02. Experience
          </p>
          <h2
            className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
            style={{ fontSize: 'var(--text-section)' }}
          >
            Applied AI trajectory.
          </h2>
          <p className="mt-4 text-sm text-[#525D54] leading-relaxed">
            Delivering weekly machine learning and generative AI workflows with disciplined execution and clear team coordination.
          </p>
        </div>

        <div className="lg:col-span-8 relative">
          {/* Vertical Timeline Spine */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-3 top-2 bottom-2 w-[1px] bg-gradient-to-b from-[#4E6140] via-[#9CAF88] to-[#9CAF88]/30"
          />

          <div className="flex flex-col gap-8">
            {EXPERIENCE_ITEMS.map((item, index) => (
              <motion.article
                key={`${item.role}-${index}`}
                initial={reducedMotion ? false : { opacity: 0.92, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="sm:pl-12 relative"
              >
                {/* Static Timeline Marker */}
                <span
                  aria-hidden="true"
                  className="hidden sm:flex absolute left-[7px] top-6 w-3 h-3 rounded-full border border-[#4E6140] bg-[#F7F5EF] items-center justify-center"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4E6140]" />
                </span>

                <div className="observatory-panel-gold rounded-2xl p-6 sm:p-8 flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A211C]">
                        {item.role}
                      </h3>
                      <p className="text-sm sm:text-base text-[#4E6140] font-medium mt-1">
                        {item.organization}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono-label text-[#525D54] shrink-0">
                      <span>{item.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#4E6140] font-medium">{item.period}</span>
                    </div>
                  </div>

                  <ul className="flex flex-col gap-3 border-t border-[#9CAF88]/30 pt-5">
                    {item.highlights.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-3 text-sm sm:text-base text-[#2E3830] leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 w-1.5 h-1.5 rounded-full bg-[#6F855C] shrink-0"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
