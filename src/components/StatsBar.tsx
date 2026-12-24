import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CERTIFICATIONS } from '../data/portfolio';
import { Icon, IconBadge, type IconName } from './icons/LuxuryIcons';

interface StatConfig {
  id: string;
  target: number;
  suffix: string;
  padZero: boolean;
  label: string;
  detail: string;
  icon: IconName;
}

const STATS: StatConfig[] = [
  {
    id: 'projects',
    target: 10,
    suffix: '+',
    padZero: false,
    label: 'Projects Deployed',
    detail: 'Including HazardLensAI & AttendX AI',
    icon: 'layers',
  },
  {
    id: 'models',
    target: 6,
    suffix: '+',
    padZero: true,
    label: 'Models & Pipelines',
    detail: 'CV, MLP, NLP, RAG & LLMs',
    icon: 'sparkles',
  },
  {
    id: 'years',
    target: 2,
    suffix: '+',
    padZero: true,
    label: 'Years of Learning',
    detail: 'B.Sc. AI & ML · Since 2024',
    icon: 'graduation',
  },
  {
    id: 'certs',
    target: CERTIFICATIONS.length,
    suffix: '',
    padZero: true,
    label: 'Certifications',
    detail: 'AWS Bedrock, Vertex AI & GenAI',
    icon: 'award',
  },
];

function formatStat(value: number, padZero: boolean, suffix: string): string {
  const rounded = Math.round(value);
  const base = padZero && rounded < 10 ? `0${rounded}` : String(rounded);
  return `${base}${suffix}`;
}

export const StatsBar: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [values, setValues] = useState<number[]>(() =>
    reducedMotion ? STATS.map((s) => s.target) : STATS.map(() => 0)
  );

  useEffect(() => {
    if (reducedMotion) {
      setValues(STATS.map((s) => s.target));
      return;
    }

    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!hasStarted || reducedMotion) return;

    let rafId = 0;
    const duration = 1350;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Smooth exponential ease-out for luxury counter deceleration
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValues(STATS.map((s) => s.target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasStarted, reducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-label="Portfolio highlights and milestones"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-12 sm:mb-16"
    >
      {STATS.map((stat, idx) => (
        <div
          key={stat.id}
          className="group observatory-panel spotlight-card rounded-2xl p-3.5 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4 hover:border-[#4E6140]/55 transition-colors"
        >
          <div className="flex items-start justify-between gap-2 min-w-0">
            <span className="font-mono-label uppercase font-medium text-[#4E6140] text-[9.5px] sm:text-[10px] tracking-[0.06em] sm:tracking-[0.14em] leading-snug min-w-0 break-words">
              {stat.label}
            </span>
            <span className="hidden sm:inline-flex shrink-0">
              <IconBadge size="sm" variant="glass">
                <Icon name={stat.icon} size={14} tone="sage" glow />
              </IconBadge>
            </span>
          </div>

          <div>
            <p
              className="font-display font-semibold tracking-tight text-[#1A211C] tabular-nums leading-none"
              style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.25rem)' }}
            >
              {formatStat(values[idx], stat.padZero, stat.suffix)}
            </p>
            <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-[#525D54] leading-snug">
              {stat.detail}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
