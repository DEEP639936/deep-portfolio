import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Icon, IconBadge } from '../components/icons/LuxuryIcons';
import {
  CERTIFICATION_ENTRIES,
  EDUCATION_ACHIEVEMENTS,
  EDUCATION_ENTRIES,
} from '../data/education';
import { renderTextWithPlaceholders } from './ExperienceSection';
import { TiltCard } from '../components/TiltCard';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { triggerResumeDownload } from '../utils/resumeTrigger';

function getIssuerIcon(issuer: string): 'award' | 'sparkles' | 'shield' | 'layers' {
  const lower = issuer.toLowerCase();
  if (lower.includes('amazon') || lower.includes('aws')) return 'shield';
  if (lower.includes('google')) return 'sparkles';
  if (lower.includes('web')) return 'layers';
  return 'award';
}

export const EducationSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [resumeState, setResumeState] = useState<'idle' | 'loading' | 'done'>('idle');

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
      id="education"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-12 sm:gap-14">
        {/* Header + Download Resume */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">03. Education</p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Academic foundation &amp; credentials.
            </h2>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#525D54] leading-relaxed">
              Formal AI &amp; Machine Learning degree paired with cloud and generative AI certifications.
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

        {/* Distinct Card-Based Academic Timeline */}
        <div className="flex flex-col gap-6">
          {EDUCATION_ENTRIES.map((edu, index) => (
            <motion.article
              key={edu.id}
              initial={reducedMotion ? false : { opacity: 0.92, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.5,
                delay: reducedMotion ? 0 : index * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="observatory-panel-gold rounded-2xl overflow-hidden border-l-[3px] border-l-[#4E6140]"
            >
              <div className="p-5 sm:p-8 flex flex-col gap-6">
                {/* Degree & Institution Row */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 min-w-0">
                    <IconBadge size="lg" variant="glass" className="mt-0.5 shrink-0">
                      <span className="font-display text-base font-bold text-[#4E6140]">
                        {edu.monogram}
                      </span>
                    </IconBadge>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A211C] leading-tight">
                          {edu.degree} — {edu.fieldOfStudy}
                        </h3>
                        {edu.isCurrent && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#4E6140]/40 bg-[#EDF1E8] text-[10px] font-mono-label uppercase tracking-[0.12em] text-[#4E6140] font-semibold whitespace-nowrap">
                            Final Year
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-sm sm:text-base font-medium text-[#4E6140]">
                        {edu.institution}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-label text-[#525D54]">
                        <span className="inline-flex items-center gap-1">
                          <Icon name="map-pin" size={12} tone="sage" />
                          <span>{edu.location}</span>
                        </span>
                        {edu.grade && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Grade:{' '}
                              <span className="text-[#1A211C]">
                                {renderTextWithPlaceholders(edu.grade)}
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#9CAF88]/25">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#9CAF88]/45 bg-[#F7F5EF] text-xs font-mono-label text-[#4E6140] font-medium whitespace-nowrap">
                      <Icon name="graduation" size={13} tone="sage" />
                      <time dateTime={edu.isoStart}>{edu.period}</time>
                    </span>
                  </div>
                </div>

                {/* 3 Structured Highlights Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#9CAF88]/30 pt-5">
                  {edu.highlights.map((hl) => (
                    <div
                      key={hl.label}
                      className="rounded-xl border border-[#9CAF88]/30 bg-[#F7F5EF] p-4 flex flex-col gap-1.5"
                    >
                      <span className="text-[10.5px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140]">
                        {hl.label}
                      </span>
                      <p className="text-xs sm:text-sm text-[#2E3830] leading-relaxed">
                        {renderTextWithPlaceholders(hl.detail)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Certifications & Courses Sub-Block */}
        <div id="certifications" className="flex flex-col gap-6 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#9CAF88]/30 pb-4">
            <div>
              <p className="text-[11px] font-mono-label uppercase tracking-[0.16em] text-[#4E6140]">
                Certifications &amp; Courses
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A211C]">
                Verified cloud &amp; AI credentials.
              </h3>
            </div>
            <span className="text-xs font-mono-label tabular-nums text-[#525D54]">
              {String(CERTIFICATION_ENTRIES.length).padStart(2, '0')} Credentials
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {CERTIFICATION_ENTRIES.map((cert, idx) => (
              <motion.div
                key={cert.id}
                initial={reducedMotion ? false : { opacity: 0.92, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: 0.42,
                  delay: reducedMotion ? 0 : idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="h-full"
              >
                <TiltCard
                  accent={idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'cyan' : 'iris'}
                  className="observatory-panel h-full"
                >
                  <article className="p-5 flex flex-col justify-between gap-4 h-full">
                    <div className="flex items-start gap-3.5">
                      <IconBadge size="sm" variant="glass" className="mt-0.5">
                        <Icon name={getIssuerIcon(cert.issuer)} size={15} tone="sage" glow />
                      </IconBadge>
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-mono-label uppercase tracking-[0.1em] text-[#4E6140]">
                          {cert.domain}
                        </p>
                        <h4 className="mt-1 font-display text-xl font-bold tracking-tight text-[#1A211C] leading-snug">
                          {cert.title}
                        </h4>
                        <p className="mt-1 text-xs text-[#525D54]">{cert.issuer}</p>
                      </div>
                    </div>

                    {(cert.year || cert.verifyUrl) && (
                      <div className="pt-3 border-t border-[#9CAF88]/25 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-label text-[#525D54]">
                        {cert.year ? <span>{cert.year}</span> : <span />}
                        {cert.verifyUrl && (
                          <a
                            href={cert.verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#4E6140] hover:text-[#1A211C] underline underline-offset-2"
                          >
                            <span>Verify</span>
                            <Icon name="external" size={11} tone="sage" />
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                </TiltCard>
              </motion.div>
            ))}
          </div>

          {/* Achievements Strip */}
          <div className="observatory-panel rounded-2xl p-5 sm:p-7 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140]">
              <Icon name="award" size={15} tone="sage" glow />
              <span>Hackathons &amp; Achievements</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDUCATION_ACHIEVEMENTS.map((item, idx) => (
                <div
                  key={item}
                  className="flex items-start gap-3 text-sm text-[#2E3830] leading-relaxed"
                >
                  <span className="font-mono-label text-xs text-[#4E6140] font-semibold mt-0.5 tabular-nums shrink-0">
                    0{idx + 1}
                  </span>
                  <p>{renderTextWithPlaceholders(item)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
