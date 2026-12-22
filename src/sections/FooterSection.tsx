import React from 'react';
import { SocialIconButton } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';

export const FooterSection: React.FC = () => {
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

        <div className="flex items-center gap-2" aria-label="Social profiles">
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
      </div>
    </footer>
  );
};
