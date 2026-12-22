import React from 'react';
import { SECTIONS_META, SectionId } from '../data/portfolio';

interface ScrollProgressProps {
  scrollProgress: number;
  activeSection: SectionId;
  onNavigateSection?: (id: SectionId) => void;
}

export const ScrollProgress: React.FC<ScrollProgressProps> = ({
  scrollProgress,
  activeSection,
  onNavigateSection,
}) => {
  return (
    <>
      {/* Top Sage scroll progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 h-[2px] z-40 bg-[#9CAF88]/20 pointer-events-none"
      >
        <div
          className="h-full bg-gradient-to-r from-[#4E6140] via-[#6F855C] to-[#9CAF88] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Minimal floating vertical section navigator (desktop xl+) */}
      <aside
        aria-label="Section navigator"
        className="fixed right-4 2xl:right-6 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col items-end gap-3"
      >
        {SECTIONS_META.map((sec) => {
          const isActive = sec.id === activeSection;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              onClick={(e) => {
                if (onNavigateSection) {
                  e.preventDefault();
                  onNavigateSection(sec.id);
                }
              }}
              aria-label={`Jump to ${sec.label}`}
              aria-current={isActive ? 'true' : undefined}
              className="group flex items-center gap-3 py-0.5"
            >
              <span
                className={`text-[11px] font-mono-label tracking-wider transition-opacity duration-200 ${
                  isActive
                    ? 'opacity-0 2xl:opacity-100 group-hover:opacity-100 text-[#4E6140] font-medium'
                    : 'opacity-0 group-hover:opacity-100 text-[#525D54]'
                }`}
              >
                {sec.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'w-6 h-1.5 bg-[#4E6140]'
                    : 'w-2 h-1.5 bg-[#9CAF88]/45 group-hover:bg-[#4E6140]'
                }`}
              />
            </a>
          );
        })}
      </aside>
    </>
  );
};
