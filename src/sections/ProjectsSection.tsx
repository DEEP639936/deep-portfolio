import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon, IconBadge } from '../components/icons/LuxuryIcons';
import {
  ADDITIONAL_PROJECTS_NOTE,
  PROJECT_CATEGORIES,
  PROJECT_ENTRIES,
  type ProjectCategory,
  type ProjectEntry,
} from '../data/projects';
import { renderTextWithPlaceholders } from './ExperienceSection';
import { TiltCard } from '../components/TiltCard';
import { HazardLensPreview } from '../components/HazardLensPreview';
import { AttendXPreview } from '../components/AttendXPreview';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ProjectsSectionProps {
  requestedProjectId?: 'hazardlens' | 'attendx' | null;
  onClearRequestedProject?: () => void;
  onModalOpenChange?: (open: boolean) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  requestedProjectId = null,
  onClearRequestedProject,
  onModalOpenChange,
}) => {
  const reducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(null);
  const [modalImgError, setModalImgError] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return PROJECT_ENTRIES;
    return PROJECT_ENTRIES.filter((p) => p.categories.includes(selectedCategory));
  }, [selectedCategory]);

  const featuredProjects = useMemo(
    () => filteredProjects.filter((p) => p.featured),
    [filteredProjects]
  );

  const secondaryProjects = useMemo(
    () => filteredProjects.filter((p) => !p.featured),
    [filteredProjects]
  );

  useEffect(() => {
    if (!requestedProjectId) return;
    const match = PROJECT_ENTRIES.find((p) => p.id === requestedProjectId);
    if (match) {
      setSelectedProject(match);
    }
    onClearRequestedProject?.();
  }, [requestedProjectId, onClearRequestedProject]);

  useEffect(() => {
    setModalImgError(false);
  }, [selectedProject]);

  // Accessible modal focus trap, Escape close, and focus/scroll restoration
  useEffect(() => {
    onModalOpenChange?.(Boolean(selectedProject));
    if (!selectedProject) return undefined;

    lastTriggerRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedProject(null);
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !modalRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !modalRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      onModalOpenChange?.(false);
      lastTriggerRef.current?.focus();
    };
  }, [selectedProject, onModalOpenChange]);

  return (
    <section
      id="projects"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-9 sm:gap-12">
        {/* Header + Real-Category Animated Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">05. Projects</p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Flagship AI systems.
            </h2>
            <p className="mt-3 max-w-xl text-sm sm:text-base text-[#525D54] leading-relaxed">
              Full-stack AI engineering case studies combining Python FastAPI backends, computer vision, neural risk scoring, and RAG assistants.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1 p-1.5 rounded-xl bg-[#EDF1E8] border border-[#9CAF88]/35 max-w-full"
          >
            {PROJECT_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2 ${
                    isSelected
                      ? 'text-[#F7F5EF] font-semibold'
                      : 'text-[#525D54] hover:text-[#1A211C]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="project-filter-pill"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#4E6140] -z-0"
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Flagship Showcase */}
        <AnimatePresence mode="popLayout">
          {featuredProjects.length > 0 && (
            <div className="flex flex-col gap-8 sm:gap-10">
              {featuredProjects.map((project, idx) => {
                const isHazard = project.id === 'hazardlens';
                const isAttendX = project.id === 'attendx';
                return (
                  <motion.article
                    layout={!reducedMotion}
                    key={project.id}
                    initial={reducedMotion ? false : { opacity: 0.9, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{
                      duration: 0.45,
                      delay: reducedMotion ? 0 : idx * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <TiltCard
                      accent={isHazard ? 'gold' : 'iris'}
                      className="observatory-panel-gold group"
                    >
                      <div className="p-4 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
                        {/* Left Recruiter-Scannable Case Study Summary */}
                        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="px-2 py-0.5 rounded-md border border-[#4E6140]/45 bg-[#EDF1E8] text-[10px] font-mono-label uppercase tracking-[0.12em] text-[#4E6140] font-semibold">
                                Featured
                              </span>
                              <span className="text-xs font-mono-label text-[#525D54]">
                                {project.subtitle}
                              </span>
                            </div>

                            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A211C]">
                              {project.title}
                            </h3>

                            {/* One-line Problem Statement */}
                            <p className="mt-2.5 text-sm font-medium text-[#4E6140] leading-snug">
                              Problem: {project.problem}
                            </p>

                            <p className="mt-2 text-sm text-[#2E3830] leading-relaxed">
                              {project.description}
                            </p>

                            {/* Headline Verified Metrics */}
                            {project.metrics.length > 0 && (
                              <div className="mt-4 grid grid-cols-2 gap-3">
                                {project.metrics.map((metric) => (
                                  <div
                                    key={metric.label}
                                    className="rounded-xl border border-[#9CAF88]/40 bg-[#F7F5EF] px-3.5 py-2.5"
                                  >
                                    <span className="block font-display text-xl sm:text-2xl font-semibold text-[#1A211C] tabular-nums leading-none">
                                      {metric.value}
                                    </span>
                                    <span className="mt-1 block text-[10.5px] font-mono-label uppercase tracking-[0.1em] text-[#525D54]">
                                      {metric.label}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Tech Chips */}
                            <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Tech stack">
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

                          {/* Key Results (with subtle hover reveal cue) */}
                          <div className="border-t border-[#9CAF88]/30 pt-4">
                            <span className="block text-[10.5px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-2.5">
                              Key Results
                            </span>
                            <ul className="flex flex-col gap-2">
                              {project.keyResults.map((result) => (
                                <li
                                  key={result}
                                  className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2E3830] leading-relaxed"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4E6140] shrink-0"
                                  />
                                  <span>{renderTextWithPlaceholders(result)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Action Links + Case-Study Trigger */}
                          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                            <a
                              href={project.liveDemo}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open ${project.title} live application`}
                              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold tracking-wide hover:bg-[#3F4F33] shadow-[0_8px_20px_-8px_rgba(78,97,64,0.45)] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
                            >
                              <span>Live Demo</span>
                              <Icon name="external" size={14} tone="light" />
                            </a>
                            <a
                              href={project.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`View ${project.title} source code on GitHub`}
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#9CAF88]/55 bg-[#FCFAF5] text-[#1A211C] text-xs font-medium tracking-wide hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
                            >
                              <Icon name="github" size={14} tone="sage" />
                              <span>GitHub</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setSelectedProject(project)}
                              title={`Read full ${project.title} case study`}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#9CAF88]/60 bg-[#E5EBE0] text-[#1A211C] text-xs font-mono-label hover:bg-[#D5E0CA] hover:border-[#4E6140] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
                            >
                              <span>Case Study</span>
                              <Icon name="arrow-up-right" size={14} tone="ink" />
                            </button>
                          </div>
                        </div>

                        {/* Right Interactive Preview / Aspect-Ratio Visual */}
                        <div className="lg:col-span-7">
                          {isHazard && project.image ? (
                            <HazardLensPreview
                              image={project.image}
                              imageAlt={project.imageAlt}
                            />
                          ) : isAttendX && project.image ? (
                            <AttendXPreview
                              image={project.image}
                              imageAlt={project.imageAlt}
                            />
                          ) : (
                            <div className="aspect-[16/10] w-full rounded-xl border border-[#9CAF88]/35 bg-gradient-to-br from-[#EDF1E8] to-[#D5E0CA] flex items-center justify-center p-6 text-center">
                              {project.image ? (
                                <img
                                  src={project.image}
                                  alt={project.imageAlt}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover rounded-lg"
                                />
                              ) : (
                                <span className="font-display text-2xl font-semibold text-[#4E6140]">
                                  {project.title}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  </motion.article>
                );
              })}
            </div>
          )}
        </AnimatePresence>

        {/* Secondary Project Grid (automatically populated when featured: false items exist) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {secondaryProjects.map((project) => (
            <motion.article
              layout={!reducedMotion}
              key={project.id}
              initial={reducedMotion ? false : { opacity: 0.92, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <TiltCard accent="cyan" className="observatory-panel h-full">
                <div className="p-5 flex flex-col gap-4 h-full">
                  <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[#9CAF88]/35 bg-gradient-to-br from-[#EDF1E8] to-[#DCE5D4] flex items-center justify-center">
                    {project.image ? (
                      <img
                        src={project.image}
                        alt={project.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-semibold text-[#4E6140] px-4 text-center">
                        {project.title}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-2">
                    <h3 className="font-display text-2xl font-bold text-[#1A211C] leading-tight">
                      {project.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#525D54] leading-relaxed">
                      {project.oneLiner}
                    </p>
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {project.techStack.slice(0, 5).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 text-[10.5px] font-mono-label rounded border border-[#9CAF88]/40 bg-[#F7F5EF] text-[#2E3830]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#9CAF88]/25 flex flex-wrap items-center gap-2">
                    <a
                      href={project.liveDemo}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open ${project.title} live demo`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-[11px] font-semibold"
                    >
                      <span>Live</span>
                      <Icon name="external" size={12} tone="light" />
                    </a>
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`View ${project.title} on GitHub`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#9CAF88]/50 bg-[#FCFAF5] text-[#1A211C] text-[11px] font-medium"
                    >
                      <Icon name="github" size={12} tone="sage" />
                      <span>Code</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      title={`Inspect ${project.title} case study`}
                      className="ml-auto inline-flex items-center gap-1 text-[11px] font-mono-label text-[#4E6140] hover:text-[#1A211C] cursor-pointer"
                    >
                      <span>Case Study</span>
                      <Icon name="arrow-up-right" size={12} tone="sage" />
                    </button>
                  </div>
                </div>
              </TiltCard>
            </motion.article>
          ))}

          {/* Honest Archive Card pointing to GitHub for the remaining 8+ deployed apps */}
          <div
            className={`observatory-panel rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5 ${
              secondaryProjects.length === 0 ? 'md:col-span-2 lg:col-span-3 sm:flex-row sm:items-center' : ''
            }`}
          >
            <div className="flex items-start gap-4 max-w-2xl">
              <IconBadge size="md" variant="glass" className="mt-0.5">
                <Icon name="layers" size={18} tone="sage" glow />
              </IconBadge>
              <div>
                <p className="text-[10.5px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140]">
                  Project Archive · {ADDITIONAL_PROJECTS_NOTE.totalDeployedLabel}
                </p>
                <p className="mt-1.5 text-sm text-[#2E3830] leading-relaxed">
                  {ADDITIONAL_PROJECTS_NOTE.summary}
                </p>
              </div>
            </div>

            <a
              href={ADDITIONAL_PROJECTS_NOTE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Browse all repositories on GitHub"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#9CAF88]/60 bg-[#FCFAF5] text-[#1A211C] text-xs font-mono-label hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Icon name="github" size={14} tone="sage" />
              <span>View All on GitHub</span>
              <Icon name="arrow-up-right" size={13} tone="sage" />
            </a>
          </div>
        </div>

        {/* Empty filter state safety */}
        {filteredProjects.length === 0 && (
          <div className="observatory-panel rounded-2xl p-10 text-center">
            <p className="text-sm text-[#525D54]">
              No projects match <strong className="text-[#1A211C]">{selectedCategory}</strong> yet.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="mt-3 px-4 py-2 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold cursor-pointer"
            >
              Show All Projects
            </button>
          </div>
        )}
      </div>

      {/* Accessible Focus-Trapped Case Study Modal */}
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
                  ref={modalRef}
                  key={selectedProject.id}
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  data-lenis-prevent
                  className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl observatory-panel-gold bg-[#FCFAF5] border border-[#9CAF88]/55 p-5 sm:p-8 flex flex-col gap-6"
                >
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    aria-label="Close case study modal"
                    title="Close (Esc)"
                    className="absolute top-4 right-4 w-9 h-9 rounded-lg border border-[#9CAF88]/50 bg-[#F7F5EF] text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
                  >
                    <Icon name="close" size={16} tone="ink" />
                  </button>

                  <div className="pr-10">
                    <p className="text-xs font-mono-label tracking-wider text-[#4E6140]">
                      Case Study · {selectedProject.subtitle}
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

                  {/* Consistent Aspect-Ratio Preview Banner */}
                  <div className="relative aspect-[16/8] w-full rounded-xl overflow-hidden border border-[#9CAF88]/35 bg-[#161D18]">
                    {selectedProject.image && !modalImgError ? (
                      <img
                        src={selectedProject.image}
                        alt={selectedProject.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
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
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141B16]/72 via-transparent to-transparent"
                    />
                  </div>

                  {/* Problem & Approach */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#9CAF88]/35 bg-[#F7F5EF] p-4 sm:p-5">
                      <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-2">
                        Problem
                      </p>
                      <p className="text-sm text-[#2E3830] leading-relaxed">
                        {selectedProject.problem}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#9CAF88]/35 bg-[#F7F5EF] p-4 sm:p-5">
                      <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-2">
                        Approach
                      </p>
                      <p className="text-sm text-[#2E3830] leading-relaxed">
                        {selectedProject.approach}
                      </p>
                    </div>
                  </div>

                  {/* Architecture & System Pipeline */}
                  <div>
                    <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#525D54] mb-3">
                      Architecture &amp; Pipeline
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedProject.pipeline.map((step, stepIdx) => (
                        <React.Fragment key={step}>
                          <span className="px-3 py-1.5 rounded-lg border border-[#9CAF88]/40 bg-[#F7F5EF] text-xs font-mono-label text-[#1A211C]">
                            {step}
                          </span>
                          {stepIdx < selectedProject.pipeline.length - 1 && (
                            <span aria-hidden="true" className="text-[#4E6140] text-xs font-mono-label">
                              →
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {/* Engineering Highlights */}
                  <div>
                    <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#525D54] mb-3">
                      Implementation Details
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedProject.highlights.map((item) => (
                        <li
                          key={item}
                          className="rounded-xl border border-[#9CAF88]/30 bg-[#F7F5EF] p-4 flex items-start gap-3 text-sm text-[#2E3830] leading-relaxed"
                        >
                          <span aria-hidden="true" className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4E6140] shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Results (and What I Learned when provided) */}
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      selectedProject.whatILearned ? 'md:grid-cols-2' : ''
                    }`}
                  >
                    <div className="rounded-xl border border-[#9CAF88]/45 bg-[#EDF1E8] p-4 sm:p-5">
                      <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-2">
                        Results
                      </p>
                      <ul className="flex flex-col gap-2">
                        {selectedProject.keyResults.map((res) => (
                          <li key={res} className="text-sm text-[#1A211C] leading-relaxed flex items-start gap-2">
                            <span aria-hidden="true" className="mt-2 w-1 h-1 rounded-full bg-[#4E6140] shrink-0" />
                            <span>{renderTextWithPlaceholders(res)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {selectedProject.whatILearned && (
                      <div className="rounded-xl border border-[#9CAF88]/40 bg-[#F7F5EF] p-4 sm:p-5">
                        <p className="text-[11px] font-mono-label uppercase tracking-[0.14em] text-[#4E6140] mb-2">
                          What I Learned
                        </p>
                        <p className="text-sm text-[#2E3830] leading-relaxed">
                          {renderTextWithPlaceholders(selectedProject.whatILearned)}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={selectedProject.liveDemo}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open ${selectedProject.title} live demo`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold tracking-wide hover:bg-[#3F4F33] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
                    >
                      <span>Open Live Demo</span>
                      <Icon name="external" size={14} tone="light" />
                    </a>
                    <a
                      href={selectedProject.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open ${selectedProject.title} GitHub repository`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#9CAF88]/55 bg-[#F7F5EF] text-[#1A211C] text-xs font-medium tracking-wide hover:border-[#4E6140] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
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
