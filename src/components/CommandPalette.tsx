import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PROJECTS, PORTFOLIO_PROFILE, SECTIONS_META, SectionId } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ThemeMode } from '../hooks/useTheme';
import { Icon, type IconName } from './icons/LuxuryIcons';

interface CommandAction {
  id: string;
  group: 'Navigation' | 'Projects' | 'Actions';
  label: string;
  hint: string;
  icon: IconName;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onNavigateSection: (id: SectionId) => void;
  onOpenProject: (projectId: 'hazardlens' | 'attendx') => void;
  onToggleTheme: () => void;
  onCopyEmail: () => void;
  onDownloadResume: () => void;
  onReplayIntro: () => void;
  onOpenTerminal: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  theme,
  onNavigateSection,
  onOpenProject,
  onToggleTheme,
  onCopyEmail,
  onDownloadResume,
  onReplayIntro,
  onOpenTerminal,
}) => {
  const reducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const navItems: CommandAction[] = SECTIONS_META.map((sec) => ({
      id: `nav-${sec.id}`,
      group: 'Navigation',
      label: `Go to ${sec.label}`,
      hint: sec.regionName,
      icon: 'arrow-right',
      keywords: `${sec.id} ${sec.label} ${sec.regionName} jump scroll`,
      run: () => onNavigateSection(sec.id),
    }));

    const projectItems: CommandAction[] = PROJECTS.flatMap((p) => [
      {
        id: `proj-study-${p.id}`,
        group: 'Projects',
        label: `Open ${p.title} Case Study`,
        hint: p.subtitle,
        icon: 'layers',
        keywords: `${p.title} ${p.subtitle} case study modal ${p.techStack.join(' ')}`,
        run: () => onOpenProject(p.id),
      },
      {
        id: `proj-live-${p.id}`,
        group: 'Projects',
        label: `Launch ${p.title} Live Demo`,
        hint: 'External tab',
        icon: 'external',
        keywords: `${p.title} live demo app url`,
        run: () => {
          const link = document.createElement('a');
          link.href = p.liveDemo;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        },
      },
    ]);

    const utilityItems: CommandAction[] = [
      {
        id: 'act-theme',
        group: 'Actions',
        label: theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode',
        hint: 'Botanical Observatory theme',
        icon: theme === 'light' ? 'moon' : 'sun',
        keywords: 'theme dark light mode night appearance toggle',
        run: onToggleTheme,
      },
      {
        id: 'act-email',
        group: 'Actions',
        label: 'Copy Email Address',
        hint: PORTFOLIO_PROFILE.email,
        icon: 'copy',
        keywords: 'copy email contact mail deepbutani18',
        run: onCopyEmail,
      },
      {
        id: 'act-resume',
        group: 'Actions',
        label: 'Download Resume (PDF)',
        hint: 'Deep_Resume.pdf',
        icon: 'download',
        keywords: 'resume cv pdf download',
        run: onDownloadResume,
      },
      {
        id: 'act-intro',
        group: 'Actions',
        label: 'Replay Cinematic Intro',
        hint: 'The Neural Awakening',
        icon: 'rotate',
        keywords: 'intro replay animation threejs neural awakening',
        run: onReplayIntro,
      },
      {
        id: 'act-terminal',
        group: 'Actions',
        label: 'Launch Secret Terminal',
        hint: 'Shortcut: `',
        icon: 'terminal',
        keywords: 'terminal cli easter egg secret konami hack shell',
        run: onOpenTerminal,
      },
    ];

    return [...utilityItems, ...projectItems, ...navItems];
  }, [
    theme,
    onNavigateSection,
    onOpenProject,
    onToggleTheme,
    onCopyEmail,
    onDownloadResume,
    onReplayIntro,
    onOpenTerminal,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    const tokens = q.split(/\s+/).filter(Boolean);
    return actions.filter((a) => {
      const haystack = `${a.label} ${a.hint} ${a.group} ${a.keywords}`.toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    });
  }, [actions, query]);

  const grouped = useMemo(() => {
    const order: CommandAction['group'][] = ['Actions', 'Projects', 'Navigation'];
    return order
      .map((group) => ({
        group,
        items: filtered.filter((item) => item.group === group),
      }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        const chosen = filtered[activeIndex];
        onClose();
        window.requestAnimationFrame(() => chosen.run());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-idx="${activeIndex}"]`
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  let flatCounter = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[90] flex items-start justify-center pt-[12vh] px-4 bg-[#0B0F0C]/65 overscroll-contain"
        >
          <motion.div
            key="cmd-panel"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl observatory-panel-gold overflow-hidden shadow-2xl"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#9CAF88]/30">
              <Icon name="search" size={18} tone="sage" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sections, projects, or actions..."
                aria-label="Filter commands"
                className="flex-1 bg-transparent text-sm sm:text-base text-[#1A211C] placeholder:text-[#78857A] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-1 text-[10px] font-mono-label tracking-wider rounded border border-[#9CAF88]/45 text-[#525D54] hover:text-[#1A211C] cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Filtered Results */}
            <div
              ref={listRef}
              onWheel={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="max-h-[54vh] overflow-y-auto overscroll-contain p-2 flex flex-col gap-3"
            >
              {grouped.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#525D54]">
                  No commands matching &ldquo;{query}&rdquo;. Try{' '}
                  <span className="font-mono-label text-[#4E6140]">terminal</span> or{' '}
                  <span className="font-mono-label text-[#4E6140]">dark</span>.
                </div>
              ) : (
                grouped.map((section) => (
                  <div key={section.group}>
                    <p className="px-3 pb-1.5 pt-1 luxury-eyebrow text-[10px] tracking-[0.18em]">
                      {section.group}
                    </p>
                    <div className="flex flex-col gap-0.5">
                      {section.items.map((item) => {
                        flatCounter += 1;
                        const idx = flatCounter;
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-cmd-idx={idx}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              onClose();
                              window.requestAnimationFrame(() => item.run());
                            }}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#4E6140]/14 text-[#1A211C]'
                                : 'text-[#2E3830] hover:bg-[#4E6140]/8'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors shrink-0 ${
                                  isActive
                                    ? 'border-[#4E6140]/55 bg-[#4E6140]/12'
                                    : 'border-[#9CAF88]/35 bg-[#F7F5EF]'
                                }`}
                              >
                                <Icon name={item.icon} size={15} tone="sage" />
                              </span>
                              <span className="text-sm font-medium truncate">
                                {item.label}
                              </span>
                            </span>
                            <span className="text-[11px] font-mono-label text-[#525D54] shrink-0 hidden sm:inline">
                              {item.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2.5 border-t border-[#9CAF88]/25 flex items-center justify-between text-[10px] font-mono-label text-[#525D54]">
              <span className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Select</span>
              </span>
              <span>Hint: Try ↑↑↓↓←→←→BA</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
