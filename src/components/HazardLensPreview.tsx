import React, { useEffect, useState } from 'react';
import { Icon } from './icons/LuxuryIcons';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HazardDemoItem {
  id: string;
  label: string;
  box: { x: number; y: number; w: number; h: number };
  confidence: string;
  risk: string;
  severity: string;
  color: string;
}

const ILLUSTRATIVE_HAZARDS: HazardDemoItem[] = [
  {
    id: 'pothole',
    label: 'Asphalt Pothole',
    box: { x: 108, y: 144, w: 108, h: 48 },
    confidence: '0.94 (demo)',
    risk: 'High (demo)',
    severity: 'Tier 3 (demo)',
    color: '#9CAF88',
  },
  {
    id: 'crack',
    label: 'Surface Fissure',
    box: { x: 252, y: 122, w: 96, h: 42 },
    confidence: '0.88 (demo)',
    risk: 'Medium (demo)',
    severity: 'Tier 2 (demo)',
    color: '#D8E2CE',
  },
  {
    id: 'drain',
    label: 'Edge Subsidence',
    box: { x: 18, y: 118, w: 80, h: 38 },
    confidence: '0.82 (demo)',
    risk: 'Elevated (demo)',
    severity: 'Tier 2 (demo)',
    color: '#F7F5EF',
  },
];

const PIPELINE_STEPS = [
  'Detect',
  'Verify',
  'Prioritize',
  'Work Order',
  'Repair Tracking',
];

interface HazardLensPreviewProps {
  image: string;
  imageAlt: string;
}

export const HazardLensPreview: React.FC<HazardLensPreviewProps> = ({
  image,
  imageAlt,
}) => {
  const reducedMotion = useReducedMotion();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const stageTimer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 1800);
    return () => window.clearInterval(stageTimer);
  }, [reducedMotion]);

  const activeHazard = ILLUSTRATIVE_HAZARDS[selectedIdx];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative rounded-xl border border-[#9CAF88]/45 bg-[#161D18] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#9CAF88]/20 bg-[#1B241E]">
          <span className="text-[11px] font-mono-label tracking-wider text-[#C4CEB8]">
            Road Vision Frame · Illustrative Demo
          </span>
          <div className="flex items-center gap-1.5">
            {ILLUSTRATIVE_HAZARDS.map((h, idx) => (
                <button
                  key={h.id}
                  type="button"
                  aria-pressed={idx === selectedIdx}
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-2.5 py-1 text-[11px] font-mono-label rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    idx === selectedIdx
                      ? 'bg-[#9CAF88] text-[#141B16] font-semibold'
                      : 'text-[#DCE4D3]/85 hover:text-[#F7F5EF] bg-white/[0.06]'
                  }`}
                >
                  {h.label}
                </button>
            ))}
          </div>
        </div>

        <div className="relative aspect-[16/9] w-full bg-[#161D18]">
          {!imgFailed ? (
            <img
              src={image}
              alt={imageAlt}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center brightness-[0.86] contrast-[1.06] saturate-[0.82]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#1B241E] text-[#9CAF88]">
              <Icon name="scan" size={30} tone="dark" glow className="mb-2" />
              <span className="text-xs font-mono-label text-[#E5EBE0]">
                HazardLensAI Road Vision Feed
              </span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141B16]/85 via-[#141B16]/12 to-[#141B16]/32 pointer-events-none"
          />

          <svg
            viewBox="0 0 400 225"
            className="absolute inset-0 w-full h-full block"
            role="img"
            aria-label="Computer vision bounding box detections on urban road scene"
          >
            <defs>
              <linearGradient id="scanSweep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9CAF88" stopOpacity="0" />
                <stop offset="50%" stopColor="#9CAF88" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#F7F5EF" stopOpacity="0" />
              </linearGradient>
            </defs>

            {!reducedMotion && (
              <rect x="0" y="0" width="44" height="225" fill="url(#scanSweep)">
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  from="-44 0"
                  to="400 0"
                  dur="3.4s"
                  repeatCount="indefinite"
                />
              </rect>
            )}

            {ILLUSTRATIVE_HAZARDS.map((hazard, idx) => {
              const isSelected = idx === selectedIdx;
              const { x, y, w, h } = hazard.box;
              const c = hazard.color;
              const corner = 8;
              return (
                <g
                  key={hazard.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${hazard.label}`}
                  onClick={() => setSelectedIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIdx(idx);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={c}
                    fillOpacity={isSelected ? 0.16 : 0.05}
                    stroke={c}
                    strokeOpacity={isSelected ? 0.95 : 0.55}
                    strokeWidth={isSelected ? 1.5 : 1}
                    strokeDasharray={isSelected ? undefined : '3 3'}
                  />
                  <path
                    d={`M${x} ${y + corner} L${x} ${y} L${x + corner} ${y} M${x + w - corner} ${y} L${x + w} ${y} L${x + w} ${y + corner} M${x} ${y + h - corner} L${x} ${y + h} L${x + corner} ${y + h} M${x + w - corner} ${y + h} L${x + w} ${y + h} L${x + w} ${y + h - corner}`}
                    fill="none"
                    stroke={c}
                    strokeWidth="2"
                  />
                  <rect
                    x={x}
                    y={y - 16}
                    width={w}
                    height="15"
                    fill="#141B16"
                    fillOpacity="0.92"
                  />
                  <text
                    x={x + 4}
                    y={y - 5.5}
                    fill={c}
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {hazard.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2 px-4 py-3 border-t border-[#9CAF88]/20 bg-[#1B241E] text-xs">
          <div>
            <span className="block text-[10px] font-mono-label text-[#B8C4AA]">
              Confidence
            </span>
            <span className="font-mono-label text-[#F7F5EF] tabular-nums">
              {activeHazard.confidence}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-mono-label text-[#B8C4AA]">
              Risk
            </span>
            <span className="font-mono-label text-[#DCE4D3] tabular-nums">
              {activeHazard.risk}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-mono-label text-[#B8C4AA]">
              Severity
            </span>
            <span className="font-mono-label text-[#9CAF88] tabular-nums">
              {activeHazard.severity}
            </span>
          </div>
        </div>
      </div>

      <div
        aria-label="HazardLensAI workflow pipeline"
        className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#9CAF88]/35 bg-[#EDF1E8]"
      >
        {PIPELINE_STEPS.map((step, idx) => {
          const isCurrent = idx === activeStage;
          return (
            <React.Fragment key={step}>
              <span
                className={`text-[11px] font-mono-label transition-colors duration-300 whitespace-nowrap ${
                  isCurrent ? 'text-[#4E6140] font-semibold' : 'text-[#525D54]'
                }`}
              >
                {step}
              </span>
              {idx < PIPELINE_STEPS.length - 1 && (
                <Icon name="arrow-right" size={12} tone="sage" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
