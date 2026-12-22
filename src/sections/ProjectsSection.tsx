import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '../components/icons/LuxuryIcons';
import { PROJECTS, ProjectItem } from '../data/portfolio';
import { TiltCard } from '../components/TiltCard';
import { HazardLensPreview } from '../components/HazardLensPreview';
import { AttendXPreview } from '../components/AttendXPreview';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ProjectsSectionProps {
  requestedProjectId?: 'hazardlens' | 'attendx' | null;
  onClearRequestedProject?: () => void;
  onModalOpenChange?: (open: boolean) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  requestedProjectId = null,
  onClearRequestedProject,
  onModalOpenChange,
}) => {
  const reducedMotion = useReducedMotion();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const [modalImgError, setModalImgError] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!requestedProjectId) return;
    const match = PROJECTS.find((p) => p.id === requestedProjectId);
    if (match) {
      setSelectedProject(match);
    }
    onClearRequestedProject?.();
  }, [requestedProjectId, onClearRequestedProject]);

  useEffect(() => {
    setModalImgError(false);
  }, [selectedProject]);

  useEffect(() => {
    onModalOpenChange?.(Boolean(selectedProject));
    if (!selectedProject) return;
    lastTriggerRef.current = document.activeElement as HTMLElement | null;
    window.setTimeout(() => closeBtnRef.current?.focus(), 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      onModalOpenChange?.(false);
      lastTriggerRef.current?.focus();
    };
  }, [selectedProject, onModalOpenChange]);

  return (
    <section
      id="projects"
      className="relative py-24 sm:py-32 px-5 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">
              04. Projects
            </p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Flagship AI systems.
            </h2>
          </div>
          <p className="max-w-md text-sm sm:text-base text-[#525D54]">
            Full-stack AI engineering case studies combining Python FastAPI backends, computer vision, neural risk scoring, and RAG assistants.
          </p>
        </div>

        <div className="flex flex-col gap-10">
          {PROJECTS.map((project, idx) => {
            const isHazard = project.id === 'hazardlens';
            return (
              <motion.article
                key={project.id}
                initial={reducedMotion ? false : { opacity: 0.92, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: 0.5,
                  delay: reducedMotion ? 0 : idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltCard
                  accent={isHazard ? 'gold' : 'iris'}
                  className="observatory-panel-gold group"
                >
                  <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                    {/* Left Case Study Narrative */}
                    <div className="lg:col-span-5 flex flex-col gap-5">
                      <div>
                        <p className="text-xs font-mono-label text-[#4E6140] mb-2">
                          {project.subtitle}
                        </p>
                        <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A211C]">
                          {project.title}
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {project.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="px-2.5 py-1 text-[11px] font-mono-label rounded-md border border-[#9CAF88]/40 bg-[#F7F5EF] text-[#2E3830] group-hover:border-[#4E6140]/60 transition-colors"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      <ul className="flex flex-col gap-3 border-t border-[#9CAF88]/30 pt-5">
                        {project.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-3 text-sm text-[#2E3830] leading-relaxed"
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                                isHazard ? 'bg-[#4E6140]' : 'bg-[#6F855C]'
                              }`}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="rounded-xl border border-[#9CAF88]/40 bg-[#EDF1E8] p-4">
                        <span className="block text-[11px] font-mono-label text-[#4E6140] font-medium mb-1">
                          Use Case
                        </span>
                        <p className="text-sm text-[#1A211C] leading-relaxed">
                          {project.useCase}
                        </p>
                      </div>

                      {/* Action Links + Case-Study Modal Trigger */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href={project.liveDemo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold tracking-wide hover:bg-[#3F4F33] shadow-[0_8px_20px_-8px_rgba(78,97,64,0.45)] transition-all whitespace-nowrap"
                        >
                          <span>Live Demo</span>
                          <Icon name="external" size={14} tone="light" />
                        </a>
                        <a
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#9CAF88]/55 bg-[#FCFAF5] text-[#1A211C] text-xs font-medium tracking-wide hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors whitespace-nowrap"
                        >
                          <Icon name="github" size={14} tone="sage" />
                          <span>GitHub</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#9CAF88]/60 bg-[#E5EBE0] text-[#1A211C] text-xs font-mono-label hover:bg-[#D5E0CA] hover:border-[#4E6140] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>Case Study</span>
                          <Icon name="arrow-up-right" size={14} tone="ink" />
                        </button>
                      </div>
                    </div>

                    {/* Right Interactive Live Preview */}
                    <div className="lg:col-span-7">
                      {isHazard ? (
                        <HazardLensPreview
                          image={project.image}
                          imageAlt={project.imageAlt}
                        />
                      ) : (
                        <AttendXPreview
                          image={project.image}
                          imageAlt={project.imageAlt}
                        />
                      )}
                    </div>
                  </div>
                </TiltCard>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Expand-on-Click Case-Study Modal (portaled to body above SectionMorph transforms) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedProject && (
              <motion.div
                key="project-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setSelectedProject(null)}
            data-lenis-prevent
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141B16]/72 overflow-y-auto overscroll-contain"
          >
            <motion.div
              key={selectedProject.id}
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, scale: 0.96, y: 16 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: 10 }
              }
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl observatory-panel-gold bg-[#FCFAF5] border border-[#9CAF88]/55 p-6 sm:p-8 flex flex-col gap-6"
            >
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study modal"
                className="absolute top-4 right-4 w-9 h-9 rounded-lg border border-[#9CAF88]/50 bg-[#F7F5EF] text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Icon name="close" size={16} tone="ink" />
              </button>

              <div className="pr-10">
                <p className="text-xs font-mono-label tracking-wider text-[#4E6140]">
                  Deep-Dive Case Study · {selectedProject.subtitle}
                </p>
                <h3
                  id="project-modal-title"
                  className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A211C] mt-1"
                >
                  {selectedProject.title}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedProject.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 text-[11px] font-mono-label rounded-md border border-[#9CAF88]/45 bg-[#EDF1E8] text-[#1A211C]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Project Image Header */}
              <div className="relative aspect-[16/8] w-full rounded-xl overflow-hidden border border-[#9CAF88]/35 bg-[#161D18]">
                {!modalImgError ? (
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setModalImgError(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-mono-label text-[#C8D4BC]">
                    {selectedProject.title} Preview
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141B16]/75 via-transparent to-transparent"
                />
              </div>

              {/* Pipeline Architecture Strip */}
              <div>
                <p className="text-[11px] font-mono-label tracking-wider text-[#525D54] mb-3">
                  System Pipeline
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedProject.pipeline.map((step, stepIdx) => (
                    <React.Fragment key={step}>
                      <span className="px-3 py-1.5 rounded-lg border border-[#9CAF88]/40 bg-[#F7F5EF] text-xs font-mono-label text-[#1A211C]">
                        {step}
                      </span>
                      {stepIdx < selectedProject.pipeline.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-[#4E6140] text-xs font-mono-label"
                        >
                          →
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Full Highlights */}
              <div>
                <p className="text-[11px] font-mono-label tracking-wider text-[#525D54] mb-3">
                  Engineering Highlights
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedProject.highlights.map((item) => (
                    <li
                      key={item}
                      className="rounded-xl border border-[#9CAF88]/30 bg-[#F7F5EF] p-4 flex items-start gap-3 text-sm text-[#2E3830] leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4E6140] shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#9CAF88]/45 bg-[#EDF1E8] p-4">
                <span className="block text-[11px] font-mono-label text-[#4E6140] mb-1">
                  Real-World Impact &amp; Use Case
                </span>
                <p className="text-sm text-[#1A211C] leading-relaxed">
                  {selectedProject.useCase}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={selectedProject.liveDemo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold tracking-wide hover:bg-[#3F4F33] transition-all whitespace-nowrap"
                >
                  <span>Open Live Demo</span>
                  <Icon name="external" size={14} tone="light" />
                </a>
                <a
                  href={selectedProject.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#9CAF88]/55 bg-[#F7F5EF] text-[#1A211C] text-xs font-medium tracking-wide hover:border-[#4E6140] transition-colors whitespace-nowrap"
                >
                  <Icon name="github" size={14} tone="sage" />
                  <span>View Source on GitHub</span>
                </a>
              </div>
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};
