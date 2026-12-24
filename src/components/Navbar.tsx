import React, { useEffect, useState } from 'react';
import { Icon } from './icons/LuxuryIcons';
import { SectionId } from '../data/portfolio';
import { triggerResumeDownload } from '../utils/resumeTrigger';

import { ThemeMode } from '../hooks/useTheme';

interface NavbarProps {
  activeSection: SectionId;
  theme: ThemeMode;
  onToggleTheme: (origin: { x: number; y: number }) => void;
  onOpenCommandPalette: () => void;
  onNavigateSection: (id: SectionId) => void;
}

const NAV_LINKS: { id: SectionId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'ask-deep', label: 'Ask Deep' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  onNavigateSection,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'loading' | 'done'>('idle');

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleResumeDownload = async () => {
    if (downloadState === 'loading') return;
    setDownloadState('loading');
    const result = await triggerResumeDownload();
    if (result.ok) {
      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 2400);
    } else {
      setDownloadState('idle');
    }
  };

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onToggleTheme({
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    });
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    e.preventDefault();
    onNavigateSection(id);
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#9CAF88]/30 bg-[#F7F5EF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#hero"
          onClick={(e) => handleNavClick(e, 'hero')}
          className="font-display text-xl font-semibold tracking-tight text-[#1A211C] hover:text-[#4E6140] transition-colors whitespace-nowrap shrink-0"
        >
          Deep Butani
        </a>

        {/* Zone 2: 7 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-[#525D54]"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#1A211C]'
                    : 'hover:text-[#1A211C]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-gradient-to-r from-[#4E6140] via-[#6F855C] to-[#9CAF88] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Command Palette, Theme Toggle, Primary Action & Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette (Ctrl+K)"
            title="Command Palette (Ctrl/Cmd + K)"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-[#9CAF88]/45 bg-[#FCFAF5] text-[#525D54] hover:border-[#4E6140] hover:text-[#1A211C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Icon name="search" size={14} tone="sage" />
            <span className="hidden lg:inline text-[11px] font-mono-label tracking-wider">
              ⌘K
            </span>
          </button>

          <button
            type="button"
            onClick={handleThemeClick}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#9CAF88]/45 bg-[#FCFAF5] text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'light' ? (
              <Icon name="moon" size={15} tone="sage" />
            ) : (
              <Icon name="sun" size={15} tone="sage" glow />
            )}
          </button>

          <button
            type="button"
            onClick={handleResumeDownload}
            disabled={downloadState === 'loading'}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide text-[#F7F5EF] bg-[#4E6140] hover:bg-[#3F4F33] shadow-[0_8px_20px_-8px_rgba(78,97,64,0.45)] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75"
          >
            {downloadState === 'done' ? (
              <>
                <Icon name="check" size={14} tone="light" />
                <span>Resume Downloaded</span>
              </>
            ) : (
              <>
                <Icon name="download" size={14} tone="light" />
                <span>
                  {downloadState === 'loading' ? 'Preparing PDF...' : 'Download Resume'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#9CAF88]/50 text-[#1A211C] hover:border-[#4E6140] transition-colors shrink-0 cursor-pointer"
          >
            {mobileOpen ? (
              <Icon name="close" size={18} tone="ink" />
            ) : (
              <Icon name="menu" size={18} tone="ink" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#9CAF88]/30 bg-[#F7F5EF] px-6 py-5 flex flex-col gap-2"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleNavClick(e, link.id)}
              className={`py-2 text-base font-medium transition-colors ${
                activeSection === link.id
                  ? 'text-[#4E6140] font-semibold'
                  : 'text-[#1A211C]/80 hover:text-[#1A211C]'
              }`}
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              void handleResumeDownload();
              setMobileOpen(false);
            }}
            className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#F7F5EF] bg-[#4E6140] rounded-lg cursor-pointer"
          >
            {downloadState === 'done' ? (
              <>
                <Icon name="check" size={16} tone="light" />
                <span>Resume Downloaded</span>
              </>
            ) : (
              <>
                <Icon name="download" size={16} tone="light" />
                <span>Download Resume</span>
              </>
            )}
          </button>
        </nav>
      )}
    </header>
  );
};
