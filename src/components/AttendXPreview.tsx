import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageSquare, ShieldCheck } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const ARCHITECTURE_STRIP = [
  'FastAPI (14 routers)',
  'MySQL (11 tables)',
  'JWT/bcrypt auth',
  'ML dropout risk',
  'RAG assistant',
];

const CHAT_SAMPLES = [
  {
    query: 'Show students flagged for attendance-dropout risk.',
    intent: 'Intent: risk_cohort_query · TF-IDF RAG',
    answer:
      'MLPClassifier surfaced 3 illustrative profiles below threshold. Automated advisor alerts queued via RBAC.',
  },
  {
    query: 'Summarize today’s biometric verification status.',
    intent: 'Intent: attendance_summary · Pluggable LLM',
    answer:
      'On-device face-api.js cosine-similarity matching active across authenticated classroom sessions.',
  },
];

interface AttendXPreviewProps {
  image: string;
  imageAlt: string;
}

export const AttendXPreview: React.FC<AttendXPreviewProps> = ({
  image,
  imageAlt,
}) => {
  const reducedMotion = useReducedMotion();
  const [chatIdx, setChatIdx] = useState(0);
  const [activeArch, setActiveArch] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveArch((prev) => (prev + 1) % ARCHITECTURE_STRIP.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const activeChat = CHAT_SAMPLES[chatIdx];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[#9CAF88]/45 bg-[#161D18] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#9CAF88]/20 bg-[#1B241E]">
          <span className="text-[11px] font-mono-label tracking-wider text-[#C4CEB8]">
            Biometric Scan &amp; RAG Console · Illustrative Demo
          </span>
          <button
            type="button"
            onClick={() => setChatIdx((prev) => (prev + 1) % CHAT_SAMPLES.length)}
            className="px-2.5 py-1 text-[11px] font-mono-label rounded-md bg-[#9CAF88] text-[#141B16] font-semibold hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
          >
            Cycle Query
          </button>
        </div>

        <div className="relative aspect-[16/7] w-full bg-[#161D18] border-b border-[#9CAF88]/20 overflow-hidden">
          {!imgFailed ? (
            <img
              src={image}
              alt={imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center brightness-[0.86] contrast-[1.06] saturate-[0.78]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#1B241E] text-[#9CAF88]">
              <ShieldCheck className="w-8 h-8 mb-2" aria-hidden="true" />
              <span className="text-xs font-mono-label text-[#E5EBE0]">
                AttendX AI Biometric Terminal
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141B16]/90 via-transparent to-[#141B16]/35 pointer-events-none"
          />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono-label">
            <span className="text-[#F7F5EF]">
              On-Device Face Recognition · RBAC Terminal
            </span>
            <span className="text-[#9CAF88] hidden sm:inline">
              14 FastAPI Routers · 11 MySQL Tables
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-[#9CAF88]/20">
          {/* Animated Face-Scan Reticle */}
          <div className="sm:col-span-5 p-4 flex flex-col items-center justify-center bg-[#141B16]">
            <svg
              viewBox="0 0 180 150"
              className="w-36 h-32"
              role="img"
              aria-label="Animated face-recognition reticle locking onto silhouette"
            >
              <g transform="translate(90 74)">
                <circle
                  r="52"
                  fill="none"
                  stroke="#9CAF88"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                >
                  {!reducedMotion && (
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0"
                      to="360"
                      dur="14s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>
                <circle
                  r="40"
                  fill="none"
                  stroke="#DCE4D3"
                  strokeOpacity="0.58"
                  strokeWidth="1"
                  strokeDasharray="18 10"
                >
                  {!reducedMotion && (
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="360"
                      to="0"
                      dur="10s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>

                <path
                  d="M0 -22 C11 -22 19 -13 19 -2 C19 10 10 20 0 20 C-10 20 -19 10 -19 -2 C-19 -13 -11 -22 0 -22 Z"
                  fill="#1E2821"
                  stroke="#9CAF88"
                  strokeOpacity="0.88"
                  strokeWidth="1.2"
                />
                <path
                  d="M-26 46 C-24 30 -13 25 0 25 C13 25 24 30 26 46"
                  fill="#1E2821"
                  stroke="#9CAF88"
                  strokeOpacity="0.58"
                  strokeWidth="1.2"
                />

                <circle cx="-6.5" cy="-4.5" r="1.8" fill="#F7F5EF" />
                <circle cx="6.5" cy="-4.5" r="1.8" fill="#F7F5EF" />
                <circle cx="0" cy="3" r="1.6" fill="#9CAF88" />
                <circle cx="-4.5" cy="10.5" r="1.5" fill="#DCE4D3" />
                <circle cx="4.5" cy="10.5" r="1.5" fill="#DCE4D3" />
                <line
                  x1="-6.5"
                  y1="-4.5"
                  x2="6.5"
                  y2="-4.5"
                  stroke="#9CAF88"
                  strokeOpacity="0.55"
                  strokeWidth="0.8"
                />
                <line
                  x1="-6.5"
                  y1="-4.5"
                  x2="0"
                  y2="3"
                  stroke="#DCE4D3"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                />
                <line
                  x1="6.5"
                  y1="-4.5"
                  x2="0"
                  y2="3"
                  stroke="#DCE4D3"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                />

                {!reducedMotion && (
                  <line
                    x1="-30"
                    y1="-22"
                    x2="30"
                    y2="-22"
                    stroke="#9CAF88"
                    strokeOpacity="0.9"
                    strokeWidth="1.2"
                  >
                    <animate
                      attributeName="y1"
                      values="-22;22;-22"
                      dur="2.8s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="y2"
                      values="-22;22;-22"
                      dur="2.8s"
                      repeatCount="indefinite"
                    />
                  </line>
                )}
              </g>

              <path
                d="M26 26 L26 14 L38 14 M142 14 L154 14 L154 26 M26 122 L26 134 L38 134 M142 134 L154 134 L154 122"
                fill="none"
                stroke="#9CAF88"
                strokeWidth="1.6"
              />
            </svg>

            <div className="mt-1 text-center">
              <span className="block text-[10px] font-mono-label text-[#DCE4D3]">
                Cosine Similarity · face-api.js
              </span>
              <span className="block text-[10px] font-mono-label text-[#9CAF88]">
                MLPClassifier Risk Scoring
              </span>
            </div>
          </div>

          {/* Mini RAG Assistant Chat Bubble */}
          <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-3 bg-[#1B241E]">
            <div className="flex items-center gap-2 text-xs text-[#9CAF88] font-mono-label">
              <MessageSquare className="w-3.5 h-3.5 text-[#9CAF88]" aria-hidden="true" />
              <span>AI Attendance Assistant</span>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="self-end max-w-[92%] rounded-lg px-3 py-2 bg-[#253028] border border-[#9CAF88]/25 text-[#F7F5EF]">
                {activeChat.query}
              </div>

              <div className="self-start max-w-[95%] rounded-lg px-3 py-2.5 bg-[#141B16] border border-[#9CAF88]/40 text-[#F7F5EF]">
                <span className="block text-[10px] font-mono-label text-[#9CAF88] mb-1">
                  {activeChat.intent}
                </span>
                <p className="leading-relaxed text-xs text-[#DCE4D3]">
                  {activeChat.answer}
                </p>
              </div>
            </div>

            <div className="text-[10px] font-mono-label text-[#B8C4AA]">
              RBAC · JWT + bcrypt · Rate-limited REST endpoints
            </div>
          </div>
        </div>
      </div>

      <div
        aria-label="AttendX AI architecture pipeline"
        className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#9CAF88]/35 bg-[#EDF1E8]"
      >
        {ARCHITECTURE_STRIP.map((step, idx) => {
          const isCurrent = idx === activeArch;
          return (
            <React.Fragment key={step}>
              <span
                className={`text-[11px] font-mono-label transition-colors duration-300 whitespace-nowrap ${
                  isCurrent ? 'text-[#4E6140] font-semibold' : 'text-[#525D54]'
                }`}
              >
                {step}
              </span>
              {idx < ARCHITECTURE_STRIP.length - 1 && (
                <ArrowRight
                  className="w-3 h-3 text-[#6F855C] shrink-0"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
