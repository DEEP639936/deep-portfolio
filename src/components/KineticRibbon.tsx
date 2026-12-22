import React from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { Icon } from './icons/LuxuryIcons';

const RIBBON_ITEMS = [
  'Python',
  'FastAPI',
  'Machine Learning',
  'Deep Learning',
  'Computer Vision',
  'NLP & TF-IDF',
  'RAG Pipelines',
  'Generative AI',
  'SQL & MySQL',
  'AWS Bedrock',
  'Vertex AI',
];

export const KineticRibbon: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const track = [...RIBBON_ITEMS, ...RIBBON_ITEMS];

  return (
    <div
      aria-label="Core engineering disciplines"
      className="relative w-full overflow-hidden border-y border-[#9CAF88]/30 bg-[#EDF1E8] py-4 select-none"
    >
      {/* Edge fade scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#EDF1E8] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#EDF1E8] to-transparent"
      />

      <div
        className={`flex items-center gap-8 w-max ${
          reducedMotion ? 'px-6 flex-wrap justify-center w-full' : 'kinetic-marquee'
        }`}
      >
        {(reducedMotion ? RIBBON_ITEMS : track).map((label, idx) => (
          <React.Fragment key={`${label}-${idx}`}>
            <span className="font-display text-lg sm:text-xl font-medium tracking-tight text-[#1A211C]/85 hover:text-[#4E6140] transition-colors whitespace-nowrap">
              {label}
            </span>
            <Icon name="diamond" size={11} tone="sage" className="opacity-75" />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
