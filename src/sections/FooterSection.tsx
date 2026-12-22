import React from 'react';
import { Icon, SocialIconButton } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';

interface FooterSectionProps {
  onReplayIntro?: () => void;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  onReplayIntro,
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative border-t border-[#9CAF88]/30 bg-[#EDF1E8] py-10 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#525D54]">
        <div className="flex items-center gap-3">
          <span className="font-display text-base font-bold tracking-tight text-[#1A211C]">
            {PORTFOLIO_PROFILE.name}
          </span>
          <span aria-hidden="true">·</span>
          <span>{PORTFOLIO_PROFILE.location}</span>
        </div>

        <p className="text-center">
          Designed and engineered by {PORTFOLIO_PROFILE.name}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <div className="flex items-center gap-2 mr-1" aria-label="Social profiles">
            <SocialIconButton
              href={PORTFOLIO_PROFILE.github}
              icon="github"
              label="GitHub profile"
              tooltip="GitHub"
            />
            <SocialIconButton
              href={PORTFOLIO_PROFILE.linkedin}
              icon="linkedin"
              label="LinkedIn profile"
              tooltip="LinkedIn"
            />
            <SocialIconButton
              href={`mailto:${PORTFOLIO_PROFILE.email}`}
              icon="mail"
              label="Email Deep Butani"
              tooltip="Email"
            />
          </div>
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#9CAF88]/55 bg-[#FCFAF5] text-[#2E3830] hover:border-[#4E6140] hover:text-[#1A211C] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Icon name="rotate" size={14} tone="sage" />
              <span>Replay Intro</span>
            </button>
          )}
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#4E6140]/45 bg-[#FCFAF5] text-[#1A211C] hover:border-[#4E6140] hover:bg-[#E5EBE0] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Back to top</span>
            <Icon name="arrow-up" size={14} tone="ink" />
          </button>
        </div>
      </div>
    </footer>
  );
};
