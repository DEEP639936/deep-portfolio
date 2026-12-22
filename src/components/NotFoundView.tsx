import React from 'react';
import { Icon } from './icons/LuxuryIcons';
import { MagneticButton } from './MagneticButton';
import { PORTFOLIO_PROFILE } from '../data/portfolio';

interface NotFoundViewProps {
  pathname: string;
  onReturnHome: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  pathname,
  onReturnHome,
}) => {
  return (
    <main
      id="main-content"
      className="relative z-10 min-h-screen flex items-center justify-center px-5 sm:px-8 py-20"
    >
      <div className="observatory-panel-gold w-full max-w-xl rounded-2xl p-8 sm:p-12 text-center flex flex-col items-center gap-6">
        <p className="luxury-eyebrow">Error 404 · Route Not Found</p>

        <p
          className="font-display font-semibold tracking-[-0.03em] leading-none ink-headline-text tabular-nums"
          style={{ fontSize: 'clamp(4.5rem, 12vw, 7rem)' }}
          aria-hidden="true"
        >
          404
        </p>

        <div className="flex flex-col gap-2 max-w-md">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A211C] tracking-tight text-balance">
            This coordinate does not exist in the observatory.
          </h1>
          <p className="text-sm text-[#525D54] leading-relaxed">
            No page was found at{' '}
            <code className="font-mono-label text-xs text-[#4E6140] break-all">
              {pathname}
            </code>
            . Head back to the portfolio to explore projects, experience, and contact details.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <MagneticButton
            href="/"
            variant="primary"
            onClick={() => {
              onReturnHome();
            }}
          >
            <Icon name="arrow-right" size={16} tone="light" className="rotate-180" />
            <span>Back to Portfolio</span>
          </MagneticButton>
          <MagneticButton href={`mailto:${PORTFOLIO_PROFILE.email}`} variant="secondary">
            <Icon name="mail" size={16} tone="sage" />
            <span>Contact Deep</span>
          </MagneticButton>
        </div>
      </div>
    </main>
  );
};
