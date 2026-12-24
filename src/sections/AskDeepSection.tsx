import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { Icon } from '../components/icons/LuxuryIcons';
import { useReducedMotion } from '../hooks/useReducedMotion';

const AskDeepChat = lazy(() =>
  import('../components/AskDeepChat').then((mod) => ({
    default: mod.AskDeepChat,
  }))
);

const CAPABILITIES = [
  {
    number: '01',
    title: 'Grounded Answers',
    description:
      'Responds solely from Deep’s verified portfolio knowledge base — projects, stack, experience, and credentials.',
  },
  {
    number: '02',
    title: 'Source Transparency',
    description:
      'Every substantive answer cites the exact portfolio sections retrieved to construct the response.',
  },
  {
    number: '03',
    title: 'Safe Refusal',
    description:
      'Declines off-topic prompts and missing details instead of speculating, pointing you directly to Deep when needed.',
  },
];

export const AskDeepSection: React.FC = () => {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="ask-deep"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Editorial Introduction */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0.92, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col gap-6"
        >
          <div>
            <p className="luxury-eyebrow mb-3">06. Ask Deep</p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Ask about Deep&apos;s work.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#525D54] leading-relaxed max-w-md">
              A focused, hallucination-guarded assistant trained on Deep&apos;s portfolio. Ask about his architecture choices, flagship builds, certifications, or availability.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2 border-t border-[#9CAF88]/30">
            {CAPABILITIES.map((item) => (
              <div
                key={item.number}
                className="observatory-panel rounded-xl p-4 flex items-start gap-3.5"
              >
                <span className="text-[11px] font-mono-label tabular-nums text-[#4E6140] mt-0.5 shrink-0">
                  {item.number}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold leading-snug text-[#1A211C]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#525D54] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Lazy-Loaded Chat Interface */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.52, delay: reducedMotion ? 0 : 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <Suspense
            fallback={
              <div className="observatory-panel-gold rounded-2xl min-h-[460px] sm:min-h-[520px] flex flex-col items-center justify-center gap-3 text-xs font-mono-label text-[#525D54]">
                <Icon name="loader" size={20} tone="sage" />
                <span>Loading assistant…</span>
              </div>
            }
          >
            <AskDeepChat />
          </Suspense>
        </motion.div>
      </div>
    </section>
  );
};
