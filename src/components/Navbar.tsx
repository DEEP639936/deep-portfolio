import React, { useState } from 'react';
import { ArrowDownToLine, Check, Menu, X } from 'lucide-react';
import { SectionId } from '../data/portfolio';
import { triggerResumeDownload } from '../utils/resumeTrigger';

interface NavbarProps {
  activeSection: SectionId;
}

const NAV_LINKS: { id: SectionId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeSection }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'loading' | 'done'>('idle');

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

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#9CAF88]/30 bg-[#F7F5EF]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#hero"
          className="font-display text-xl font-semibold tracking-tight text-[#1A211C] hover:text-[#4E6140] transition-colors whitespace-nowrap shrink-0"
        >
          Deep Butani
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525D54]"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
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

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResumeDownload}
            disabled={downloadState === 'loading'}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide text-[#F7F5EF] bg-[#4E6140] hover:bg-[#3F4F33] shadow-[0_8px_20px_-8px_rgba(78,97,64,0.45)] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75"
          >
            {downloadState === 'done' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resume Downloaded</span>
              </>
            ) : (
              <>
                <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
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
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#9CAF88]/50 text-[#1A211C] hover:border-[#4E6140] transition-colors"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#9CAF88]/30 bg-[#F7F5EF] px-6 py-5 flex flex-col gap-3"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={() => setMobileOpen(false)}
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
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Resume Downloaded</span>
              </>
            ) : (
              <>
                <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                <span>Download Resume</span>
              </>
            )}
          </button>
        </nav>
      )}
    </header>
  );
};
