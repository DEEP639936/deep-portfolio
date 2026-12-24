import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from 'framer-motion';
import {
  EXPERIENCE_ENTRIES,
  EXPERIENCE_SUMMARY_STATS,
  type ExperienceEntry,
} from '../data/experience';
import { Icon, IconBadge, TechBadgeIcon } from '../components/icons/LuxuryIcons';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { triggerResumeDownload } from '../utils/resumeTrigger';

function formatCounter(value: number, padZero: boolean | undefined, suffix: string): string {
  const rounded = Math.round(value);
  const base = padZero && rounded < 10 ? `0${rounded}` : String(rounded);
  return `${base}${suffix}`;
}

/**
 * Renders text cleanly while styling any inline "[ADD: ...]" placeholder subtly
 * so recruiters and the portfolio owner immediately spot fields awaiting data.
 */
export function renderTextWithPlaceholders(text: string): React.ReactNode {
  const parts = text.split(/(\[ADD:[^\]]*\])/gi);
  return parts.map((part, idx) =>
    /^\[ADD:/i.test(part) ? (
      <span
        key={idx}
        className="inline px-1.5 py-0.5 rounded bg-[#E5EBE0] border border-[#9CAF88]/45 font-mono-label text-[11px] leading-[1.6] text-[#4E6140] [box-decoration-break:clone]"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

const ExperienceSummaryStrip: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [started, setStarted] = useState(false);
  const [values, setValues] = useState<number[]>(() =>
    reducedMotion ? EXPERIENCE_SUMMARY_STATS.map((s) => s.value) : EXPERIENCE_SUMMARY_STATS.map(() => 0)
  );

  useEffect(() => {
    if (reducedMotion) {
      setValues(EXPERIENCE_SUMMARY_STATS.map((s) => s.value));
      return;
    }
    const el = stripRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!started || reducedMotion) return;
    let rafId = 0;
    const duration = 1150;
    const t0 = performance.now();

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setValues(EXPERIENCE_SUMMARY_STATS.map((s) => s.value * eased));
      if (p < 1) rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [started, reducedMotion]);

  return (
    <div
      ref={stripRef}
      aria-label="Experience snapshot metrics"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 sm:mb-12"
    >
      {EXPERIENCE_SUMMARY_STATS.map((stat, idx) => (
        <div
          key={stat.id}
          className="observatory-panel rounded-xl px-5 py-4 flex items-center justify-between gap-4 hover:border-[#4E6140]/55 hover:-translate-y-0.5 transition-all"
        >
          <div className="min-w-0">
            <p className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#4E6140]">
              {stat.label}
            </p>
            <p className="mt-1 text-xs text-[#525D54] truncate">{stat.detail}</p>
          </div>
          <span className="font-display text-3xl sm:text-4xl font-semibold text-[#1A211C] tabular-nums leading-none shrink-0">
            {formatCounter(values[idx], stat.padZero, stat.suffix)}
          </span>
        </div>
      ))}
    </div>
  );
};

interface ExperienceCardProps {
  entry: ExperienceEntry;
  index: number;
}

const ExperienceCard: React.FC<ExperienceCardProps> = ({ entry, index }) => {
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const detailsId = `exp-details-${entry.id}`;

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0.9, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.5,
        delay: reducedMotion ? 0 : index * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="relative pl-9 sm:pl-14"
    >
      {/* Animated glowing timeline node */}
      <motion.span
        aria-hidden="true"
        initial={reducedMotion ? false : { scale: 0.75, opacity: 0.5 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-[5px] sm:left-[9px] top-7 w-4 h-4 rounded-full border-2 border-[#4E6140] bg-[#F7F5EF] flex items-center justify-center shadow-[0_0_0_5px_rgba(156,175,136,0.22)] z-10"
      >
        <span className="w-2 h-2 rounded-full bg-[#4E6140]" />
      </motion.span>

      <div className="group observatory-panel-gold rounded-2xl p-5 sm:p-8 flex flex-col gap-5 hover:-translate-y-0.5 hover:border-[#4E6140]/60 transition-all duration-300">
        {/* Top Row: Monogram + Role/Company + Status/Meta */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 min-w-0">
            <IconBadge size="lg" variant="forest" className="mt-0.5 shrink-0">
              <span className="font-mono-label text-xs font-semibold tracking-wider text-[#F7F5EF]">
                {entry.monogram}
              </span>
            </IconBadge>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A211C] leading-tight">
                  {entry.role}
                </h3>
                {entry.isCurrent && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#4E6140]/45 bg-[#EDF1E8] text-[10px] font-mono-label uppercase tracking-[0.12em] text-[#4E6140] font-semibold whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4E6140]" aria-hidden="true" />
                    Current
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-base text-[#4E6140] font-medium mt-1">
                {entry.company}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-label text-[#525D54]">
                <span className="px-2 py-0.5 rounded-md border border-[#9CAF88]/40 bg-[#F7F5EF] text-[#2E3830]">
                  {entry.employmentType}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Icon name="map-pin" size={12} tone="sage" />
                  <span>{entry.location}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col md:items-end items-center justify-between gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[#9CAF88]/25 shrink-0">
            <span className="text-xs font-mono-label text-[#1A211C] font-medium whitespace-nowrap">
              <time dateTime={entry.isoStart}>{entry.startDate}</time>
              <span className="mx-1.5 text-[#6F855C]">–</span>
              {entry.isoEnd ? (
                <time dateTime={entry.isoEnd}>{entry.endDate}</time>
              ) : (
                <span>{entry.endDate}</span>
              )}
            </span>
            <span className="px-2.5 py-0.5 rounded-md border border-[#9CAF88]/45 bg-[#EDF1E8] text-[11px] font-mono-label tabular-nums text-[#4E6140] font-medium whitespace-nowrap">
              {entry.duration}
            </span>
          </div>
        </div>

        {/* One-line executive summary */}
        <p className="text-sm sm:text-base text-[#2E3830] leading-relaxed">
          {entry.summary}
        </p>

        {/* Impact Bullets */}
        <ul className="flex flex-col gap-3 border-t border-[#9CAF88]/30 pt-5">
          {entry.highlights.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-3 text-sm text-[#2E3830] leading-relaxed"
            >
              <span
                aria-hidden="true"
                className="mt-2 w-1.5 h-1.5 rounded-full bg-[#6F855C] shrink-0"
              />
              <span>{renderTextWithPlaceholders(bullet)}</span>
            </li>
          ))}
        </ul>

        {/* Tech Stack Chips + Expand Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#9CAF88]/25">
          <div className="flex flex-wrap items-center gap-2" aria-label="Technologies used">
            {entry.techStack.map((tech) => (
              <span
                key={tech.label}
                className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#9CAF88]/45 bg-[#F7F5EF] text-[11px] font-mono-label text-[#1A211C] group-hover:border-[#4E6140]/55 transition-colors"
              >
                <TechBadgeIcon category={tech.category} size={13} tone="sage" />
                <span>{tech.label}</span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#9CAF88]/50 bg-[#FCFAF5] text-[11px] font-mono-label text-[#4E6140] hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{expanded ? 'Show less' : 'Read more'}</span>
            <motion.span
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.22 }}
              className="inline-flex"
            >
              <Icon name="arrow-down" size={12} tone="sage" />
            </motion.span>
          </button>
        </div>

        {/* Smooth Expandable Details */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              id={detailsId}
              key="details"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-1 border-t border-[#9CAF88]/25 rounded-xl bg-[#EDF1E8] p-4 sm:p-5">
                <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-3">
                  {entry.extraDetails.heading}
                </p>
                <ul className="flex flex-col gap-2">
                  {entry.extraDetails.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2E3830] leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1 h-1 rounded-full bg-[#4E6140] shrink-0"
                      />
                      <span>{renderTextWithPlaceholders(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
};

export const ExperienceSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const [resumeState, setResumeState] = useState<'idle' | 'loading' | 'done'>('idle');

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 82%', 'end 55%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.002,
  });

  const handleResume = async () => {
    if (resumeState === 'loading') return;
    setResumeState('loading');
    const res = await triggerResumeDownload();
    if (res.ok) {
      setResumeState('done');
      window.setTimeout(() => setResumeState('idle'), 2400);
    } else {
      setResumeState('idle');
    }
  };

  return (
    <section
      id="experience"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header + Availability + Download Resume */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <p className="luxury-eyebrow">02. Experience</p>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#4E6140]/40 bg-[#EDF1E8] text-[10px] font-mono-label uppercase tracking-[0.12em] text-[#4E6140]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4E6140]" aria-hidden="true" />
                Open to opportunities
              </span>
            </div>

            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Applied AI trajectory.
            </h2>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#525D54] leading-relaxed">
              Practical Python, machine learning, and generative AI delivery with clear ownership and communication.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleResume()}
            disabled={resumeState === 'loading'}
            title="Download Deep Butani's Resume (PDF)"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#9CAF88]/55 bg-[#FCFAF5] text-xs font-mono-label text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors cursor-pointer self-start lg:self-auto whitespace-nowrap shrink-0 disabled:opacity-70"
          >
            <Icon name={resumeState === 'done' ? 'check' : 'download'} size={14} tone="sage" />
            <span>
              {resumeState === 'done'
                ? 'Resume Downloaded'
                : resumeState === 'loading'
                ? 'Preparing PDF…'
                : 'Download Resume'}
            </span>
          </button>
        </div>

        {/* Animated Summary Strip */}
        <ExperienceSummaryStrip />

        {/* Vertical Scroll-Filling Timeline */}
        <div ref={timelineRef} className="relative">
          {/* Base muted spine */}
          <div
            aria-hidden="true"
            className="absolute left-[12px] sm:left-[16px] top-4 bottom-4 w-[2px] rounded-full bg-[#9CAF88]/28"
          />
          {/* Scroll-linked filling sage spine */}
          <motion.div
            aria-hidden="true"
            style={{
              scaleY: reducedMotion ? 1 : smoothProgress,
              transformOrigin: 'top',
            }}
            className="absolute left-[12px] sm:left-[16px] top-4 bottom-4 w-[2px] rounded-full bg-gradient-to-b from-[#4E6140] via-[#6F855C] to-[#9CAF88]"
          />

          <div className="flex flex-col gap-8">
            {EXPERIENCE_ENTRIES.map((entry, index) => (
              <ExperienceCard key={entry.id} entry={entry} index={index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
