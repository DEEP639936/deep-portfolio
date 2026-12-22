import React, { useEffect, useId, useRef, useState } from 'react';
import { copyTextSafely } from '../../utils/clipboard';

/**
 * Centralized styling tokens for the custom luxury SVG icon system.
 * Adjust ICON_STROKE_WIDTH here (or --icon-stroke-width in src/index.css)
 * to tune weight across the entire portfolio in one place.
 */
export const ICON_STROKE_WIDTH = 1.45;

export type IconName =
  | 'arrow-up-right'
  | 'arrow-right'
  | 'arrow-down'
  | 'arrow-up'
  | 'download'
  | 'check'
  | 'check-circle'
  | 'menu'
  | 'close'
  | 'map-pin'
  | 'phone'
  | 'mail'
  | 'copy'
  | 'send'
  | 'external'
  | 'github'
  | 'linkedin'
  | 'award'
  | 'graduation'
  | 'layers'
  | 'scan'
  | 'message'
  | 'shield'
  | 'rotate'
  | 'volume-on'
  | 'volume-off'
  | 'loader'
  | 'diamond'
  | 'sun'
  | 'moon'
  | 'search'
  | 'terminal'
  | 'sparkles'
  | 'command';

export type IconTone = 'sage' | 'light' | 'dark' | 'ink' | 'muted';

interface ToneStops {
  from: string;
  to: string;
  fill: string;
  fillOpacity: number;
}

const TONE_MAP: Record<IconTone, ToneStops> = {
  sage: { from: '#4E6140', to: '#9CAF88', fill: '#9CAF88', fillOpacity: 0.18 },
  light: { from: '#FCFAF5', to: '#D5E0C9', fill: '#9CAF88', fillOpacity: 0.22 },
  dark: { from: '#9CAF88', to: '#E5EBE0', fill: '#9CAF88', fillOpacity: 0.2 },
  ink: { from: '#1A211C', to: '#4E6140', fill: '#9CAF88', fillOpacity: 0.14 },
  muted: { from: '#525D54', to: '#6F855C', fill: '#9CAF88', fillOpacity: 0.12 },
};

export interface IconProps {
  name: IconName;
  size?: number;
  tone?: IconTone;
  strokeWidth?: number;
  className?: string;
  glow?: boolean;
  decorative?: boolean;
  label?: string;
}

/**
 * Custom duotone gradient-stroke icon on a unified 24×24 grid.
 * Uses only the portfolio's existing Sage & Off-White palette.
 */
export const Icon: React.FC<IconProps> = ({
  name,
  size = 18,
  tone = 'sage',
  strokeWidth = ICON_STROKE_WIDTH,
  className = '',
  glow = false,
  decorative = true,
  label,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `li-${name}-${uid}`;
  const palette = TONE_MAP[tone];
  const stroke = `url(#${gradId})`;
  const softFill = palette.fill;
  const fOp = palette.fillOpacity;

  const common = {
    stroke,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden={decorative && !label ? true : undefined}
      aria-label={!decorative && label ? label : undefined}
      role={!decorative && label ? 'img' : undefined}
      className={`shrink-0 ${glow ? 'luxury-icon-svg' : ''} ${
        name === 'loader' ? 'animate-spin' : ''
      } ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop
            offset="0%"
            stopColor={palette.from}
            className={tone === 'ink' ? 'li-stop-ink-from' : undefined}
          />
          <stop
            offset="100%"
            stopColor={palette.to}
            className={tone === 'ink' ? 'li-stop-ink-to' : undefined}
          />
        </linearGradient>
      </defs>

      {name === 'arrow-up-right' && (
        <>
          <circle cx="12" cy="12" r="9" fill={softFill} fillOpacity={fOp * 0.65} />
          <path d="M8 16L16 8M9.5 8H16V14.5" {...common} />
        </>
      )}

      {name === 'arrow-right' && (
        <>
          <path d="M4.5 12H19M13.5 6.5L19.5 12L13.5 17.5" {...common} />
        </>
      )}

      {name === 'arrow-down' && (
        <>
          <path d="M12 4.5V19M6.5 13.5L12 19.5L17.5 13.5" {...common} />
        </>
      )}

      {name === 'arrow-up' && (
        <>
          <path d="M12 19.5V5M6.5 10.5L12 4.5L17.5 10.5" {...common} />
        </>
      )}

      {name === 'download' && (
        <>
          <rect x="4" y="15.5" width="16" height="4" rx="1.5" fill={softFill} fillOpacity={fOp} />
          <path d="M12 4V14M7.5 9.8L12 14.3L16.5 9.8" {...common} />
          <path d="M4.5 18.5H19.5" {...common} />
        </>
      )}

      {name === 'check' && (
        <path d="M5 12.5L9.8 17.2L19 7" {...common} />
      )}

      {name === 'check-circle' && (
        <>
          <circle cx="12" cy="12" r="9" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M8.3 12.2L10.9 14.8L15.8 9.6" {...common} />
        </>
      )}

      {name === 'menu' && (
        <>
          <path d="M4 7.5H20M4 12H16.5M4 16.5H20" {...common} />
        </>
      )}

      {name === 'close' && (
        <>
          <circle cx="12" cy="12" r="9" fill={softFill} fillOpacity={fOp * 0.5} />
          <path d="M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5" {...common} />
        </>
      )}

      {name === 'map-pin' && (
        <>
          <path
            d="M12 21C12 21 18.5 15.2 18.5 10.2C18.5 6.5 15.6 3.5 12 3.5C8.4 3.5 5.5 6.5 5.5 10.2C5.5 15.2 12 21 12 21Z"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <circle cx="12" cy="10" r="2.4" {...common} />
        </>
      )}

      {name === 'phone' && (
        <path
          d="M6.8 3.5H9.6L11.2 7.8L9 9.5C10.1 11.8 12.1 13.8 14.4 14.9L16.2 12.8L20.5 14.4V17.2C20.5 18.9 19 20.3 17.3 20.1C10.4 19.3 4.7 13.6 3.9 6.7C3.7 5 5.1 3.5 6.8 3.5Z"
          fill={softFill}
          fillOpacity={fOp}
          {...common}
        />
      )}

      {name === 'mail' && (
        <>
          <rect
            x="3.5"
            y="5.5"
            width="17"
            height="13"
            rx="2.6"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <path d="M4.2 7L12 13L19.8 7" {...common} />
        </>
      )}

      {name === 'copy' && (
        <>
          <rect
            x="8.5"
            y="8.5"
            width="11"
            height="11"
            rx="2.2"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <path d="M15.5 8.5V6.5C15.5 5.4 14.6 4.5 13.5 4.5H6.5C5.4 4.5 4.5 5.4 4.5 6.5V13.5C4.5 14.6 5.4 15.5 6.5 15.5H8.5" {...common} />
        </>
      )}

      {name === 'send' && (
        <path
          d="M20.5 3.8L10.4 13.6M20.5 3.8L14.2 20.2L10.4 13.6L3.8 9.8L20.5 3.8Z"
          fill={softFill}
          fillOpacity={fOp}
          {...common}
        />
      )}

      {name === 'external' && (
        <>
          <path
            d="M14.5 4.5H19.5V9.5M19 5L11 13"
            {...common}
          />
          <path
            d="M17.5 13.2V17.5C17.5 18.6 16.6 19.5 15.5 19.5H6.5C5.4 19.5 4.5 18.6 4.5 17.5V8.5C4.5 7.4 5.4 6.5 6.5 6.5H10.8"
            fill={softFill}
            fillOpacity={fOp * 0.6}
            {...common}
          />
        </>
      )}

      {name === 'github' && (
        <>
          <circle cx="12" cy="12" r="9.2" fill={softFill} fillOpacity={fOp * 0.65} {...common} />
          <path
            d="M9.6 19.5V16.8C9.6 16.1 9.9 15.6 10.3 15.3C8.1 15 6.8 14.1 6.8 11.4C6.8 10.4 7.2 9.5 7.8 8.9C7.6 8.2 7.7 7.2 8 6.5C8 6.5 8.8 6.4 10.3 7.5C11.4 7.2 12.6 7.2 13.7 7.5C15.2 6.4 16 6.5 16 6.5C16.3 7.2 16.4 8.2 16.2 8.9C16.8 9.5 17.2 10.4 17.2 11.4C17.2 14.1 15.9 15 13.7 15.3C14.1 15.6 14.4 16.1 14.4 16.8V19.5"
            {...common}
          />
          <path d="M9.6 17.6C7.8 18 7.3 16.5 6.4 16.2" {...common} />
        </>
      )}

      {name === 'linkedin' && (
        <>
          <rect
            x="3.5"
            y="3.5"
            width="17"
            height="17"
            rx="4"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <path d="M8 10.2V16.4M8 7.5V7.6" {...common} />
          <path d="M12 16.4V12.5C12 11.1 13 10.2 14.2 10.2C15.4 10.2 16.2 11.1 16.2 12.5V16.4M12 10.2V16.4" {...common} />
        </>
      )}

      {name === 'award' && (
        <>
          <circle cx="12" cy="9.2" r="5.5" fill={softFill} fillOpacity={fOp} {...common} />
          <circle cx="12" cy="9.2" r="2.2" {...common} />
          <path d="M8.8 13.8L7.5 20.5L12 18L16.5 20.5L15.2 13.8" {...common} />
        </>
      )}

      {name === 'graduation' && (
        <>
          <path d="M2.8 9.2L12 4.5L21.2 9.2L12 13.9L2.8 9.2Z" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M6.5 11.2V16C6.5 17.6 9 19 12 19C15 19 17.5 17.6 17.5 16V11.2" {...common} />
          <path d="M21 9.4V15.5" {...common} />
        </>
      )}

      {name === 'layers' && (
        <>
          <path d="M12 3.8L20.5 8.2L12 12.6L3.5 8.2L12 3.8Z" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M3.5 12.2L12 16.6L20.5 12.2M3.5 16.2L12 20.4L20.5 16.2" {...common} />
        </>
      )}

      {name === 'scan' && (
        <>
          <path d="M4 8V5.8C4 4.8 4.8 4 5.8 4H8M16 4H18.2C19.2 4 20 4.8 20 5.8V8M20 16V18.2C20 19.2 19.2 20 18.2 20H16M8 20H5.8C4.8 20 4 19.2 4 18.2V16" {...common} />
          <circle cx="11.5" cy="11.5" r="3.4" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M14.2 14.2L16.8 16.8" {...common} />
        </>
      )}

      {name === 'message' && (
        <path
          d="M4.5 6.5C4.5 5.4 5.4 4.5 6.5 4.5H17.5C18.6 4.5 19.5 5.4 19.5 6.5V14C19.5 15.1 18.6 16 17.5 16H9.8L5.5 19.5V16H6.5C5.4 16 4.5 15.1 4.5 14V6.5Z"
          fill={softFill}
          fillOpacity={fOp}
          {...common}
        />
      )}

      {name === 'shield' && (
        <>
          <path
            d="M12 3.5L19 6.5V11.8C19 16.2 15.9 19.4 12 20.8C8.1 19.4 5 16.2 5 11.8V6.5L12 3.5Z"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <path d="M9.2 12L11.2 14L15 9.8" {...common} />
        </>
      )}

      {name === 'rotate' && (
        <>
          <path d="M4.5 12A7.5 7.5 0 1 0 6.8 6.6L4.5 8.8" {...common} />
          <path d="M4.5 4.8V8.8H8.5" {...common} />
        </>
      )}

      {name === 'volume-on' && (
        <>
          <path d="M4.5 9.5H8L13 5.2V18.8L8 14.5H4.5V9.5Z" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M16.2 8.8C17.2 9.8 17.7 10.9 17.7 12C17.7 13.1 17.2 14.2 16.2 15.2M18.8 6.5C20.3 8 21 10 21 12C21 14 20.3 16 18.8 17.5" {...common} />
        </>
      )}

      {name === 'volume-off' && (
        <>
          <path d="M4.5 9.5H8L13 5.2V18.8L8 14.5H4.5V9.5Z" fill={softFill} fillOpacity={fOp} {...common} />
          <path d="M16.5 9.5L21 14.5M21 9.5L16.5 14.5" {...common} />
        </>
      )}

      {name === 'loader' && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke={softFill} strokeWidth={strokeWidth} strokeOpacity="0.45" />
          <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" {...common} />
        </>
      )}

      {name === 'diamond' && (
        <path
          d="M12 3.5L20.5 12L12 20.5L3.5 12L12 3.5Z"
          fill={softFill}
          fillOpacity={fOp}
          {...common}
        />
      )}

      {name === 'sun' && (
        <>
          <circle cx="12" cy="12" r="4.2" fill={softFill} fillOpacity={fOp * 1.1} {...common} />
          <path
            d="M12 2.8V5.2M12 18.8V21.2M4.9 4.9L6.6 6.6M17.4 17.4L19.1 19.1M2.8 12H5.2M18.8 12H21.2M4.9 19.1L6.6 17.4M17.4 6.6L19.1 4.9"
            {...common}
          />
        </>
      )}

      {name === 'moon' && (
        <path
          d="M19.8 14.3A7.8 7.8 0 0 1 9.7 4.2A7.8 7.8 0 1 0 19.8 14.3Z"
          fill={softFill}
          fillOpacity={fOp}
          {...common}
        />
      )}

      {name === 'search' && (
        <>
          <circle cx="11" cy="11" r="6.5" fill={softFill} fillOpacity={fOp * 0.8} {...common} />
          <path d="M16 16L20.5 20.5" {...common} />
        </>
      )}

      {name === 'terminal' && (
        <>
          <rect
            x="3.5"
            y="4.5"
            width="17"
            height="15"
            rx="2.6"
            fill={softFill}
            fillOpacity={fOp * 0.85}
            {...common}
          />
          <path d="M7.8 9.5L10.8 12L7.8 14.5M12.5 14.5H16.2" {...common} />
        </>
      )}

      {name === 'sparkles' && (
        <>
          <path
            d="M12 3.2L13.8 8.6L19.2 10.4L13.8 12.2L12 17.6L10.2 12.2L4.8 10.4L10.2 8.6L12 3.2Z"
            fill={softFill}
            fillOpacity={fOp}
            {...common}
          />
          <path d="M18.2 15.8L18.9 18L21 18.7L18.9 19.4L18.2 21.6L17.5 19.4L15.4 18.7L17.5 18L18.2 15.8Z" {...common} />
        </>
      )}

      {name === 'command' && (
        <path
          d="M15 6A3 3 0 1 1 18 9H6A3 3 0 1 1 9 6V18A3 3 0 1 1 6 15H18A3 3 0 1 1 15 18V6Z"
          {...common}
        />
      )}
    </svg>
  );
};

interface IconBadgeProps {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'glass' | 'forest' | 'ivory';
  hover?: boolean;
  className?: string;
}

const BADGE_SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-xl',
};

/**
 * Jewel-like glass/metallic rounded-square badge for icons and skill glyphs.
 */
export const IconBadge: React.FC<IconBadgeProps> = ({
  children,
  size = 'md',
  variant = 'glass',
  hover = true,
  className = '',
}) => {
  const variantClass =
    variant === 'forest'
      ? 'luxury-icon-badge-forest'
      : variant === 'ivory'
        ? 'luxury-icon-badge-ivory'
        : 'luxury-icon-badge-glass';

  return (
    <span
      className={`luxury-icon-badge ${BADGE_SIZE[size]} ${variantClass} ${
        hover ? 'luxury-icon-badge-hover' : ''
      } shrink-0 ${className}`}
    >
      {children}
    </span>
  );
};

interface TechBadgeIconProps {
  category: string;
  size?: number;
  tone?: IconTone;
}

/**
 * Cohesive geometric brand motifs representing technical skill categories
 * inside glass/metallic badges (zero generic icon dump).
 */
export const TechBadgeIcon: React.FC<TechBadgeIconProps> = ({
  category,
  size = 18,
  tone = 'sage',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `tb-${uid}`;
  const palette = TONE_MAP[tone];
  const common = {
    stroke: `url(#${gradId})`,
    strokeWidth: ICON_STROKE_WIDTH,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const key = category.toLowerCase();

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
      </defs>

      {key.includes('program') || key.includes('backend') ? (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="3" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <path d="M8.5 9.5L6.5 12L8.5 14.5M15.5 9.5L17.5 12L15.5 14.5M13 8.5L11 15.5" {...common} />
        </>
      ) : key.includes('vision') || key.includes('image') || key.includes('opencv') ? (
        <>
          <path d="M3 12C5.4 7.8 8.4 6 12 6C15.6 6 18.6 7.8 21 12C18.6 16.2 15.6 18 12 18C8.4 18 5.4 16.2 3 12Z" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <circle cx="12" cy="12" r="2.8" {...common} />
        </>
      ) : key.includes('ai') || key.includes('ml') || key.includes('gen') || key.includes('nlp') ? (
        <>
          <circle cx="12" cy="5.5" r="2" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <circle cx="6" cy="16.5" r="2" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <circle cx="18" cy="16.5" r="2" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <circle cx="12" cy="12" r="2.2" fill={palette.fill} fillOpacity={palette.fillOpacity * 1.4} {...common} />
          <path d="M12 7.5V9.8M7.8 15.2L10.2 13.4M16.2 15.2L13.8 13.4" {...common} />
        </>
      ) : key.includes('database') || key.includes('sql') ? (
        <>
          <ellipse cx="12" cy="6.2" rx="7" ry="2.6" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <path d="M5 6.2V12C5 13.4 8.1 14.6 12 14.6C15.9 14.6 19 13.4 19 12V6.2" {...common} />
          <path d="M5 12V17.6C5 19 8.1 20.2 12 20.2C15.9 20.2 19 19 19 17.6V12" {...common} />
        </>
      ) : key.includes('data') ? (
        <>
          <rect x="4" y="13.5" width="3.5" height="6.5" rx="1" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <rect x="10.2" y="8.5" width="3.5" height="11.5" rx="1" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <rect x="16.5" y="4.5" width="3.5" height="15.5" rx="1" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
        </>
      ) : key.includes('cloud') || key.includes('aws') ? (
        <path
          d="M7.2 18.2H17.2C19.3 18.2 21 16.5 21 14.4C21 12.6 19.7 11.1 18 10.7C17.4 7.7 14.8 5.5 11.6 5.5C8.5 5.5 5.9 7.6 5.3 10.5C3.9 11 3 12.4 3 14C3 16.3 4.9 18.2 7.2 18.2Z"
          fill={palette.fill}
          fillOpacity={palette.fillOpacity}
          {...common}
        />
      ) : (
        <>
          <polygon points="12,3.5 19.5,7.8 19.5,16.2 12,20.5 4.5,16.2 4.5,7.8" fill={palette.fill} fillOpacity={palette.fillOpacity} {...common} />
          <circle cx="12" cy="12" r="2.6" {...common} />
        </>
      )}
    </svg>
  );
};

interface SocialIconButtonProps {
  href: string;
  icon: 'github' | 'linkedin' | 'mail';
  label: string;
  tooltip: string;
}

/**
 * Refined icon button with subtle hover lift, sage glow, and accessible tooltip.
 */
export const SocialIconButton: React.FC<SocialIconButtonProps> = ({
  href,
  icon,
  label,
  tooltip,
}) => {
  const isMail = href.startsWith('mailto:');
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isMail) return;
    const email = href.replace(/^mailto:/i, '').split('?')[0];
    if (!email) return;

    // Copy immediately & emit toast event with Gmail compose link so clicking works even without a default desktop mail app
    void copyTextSafely(email).then((ok) => {
      setCopied(ok);
      window.dispatchEvent(
        new CustomEvent('db:email-action', { detail: { email, copied: ok } })
      );
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2200);
    });

    // Keep native mailto behavior untouched so desktop mail apps still open when configured
    void e;
  };

  return (
    <a
      href={href}
      target={isMail ? undefined : '_blank'}
      rel={isMail ? undefined : 'noopener noreferrer'}
      onClick={handleClick}
      aria-label={label}
      className="group relative inline-flex items-center justify-center w-10 h-10 rounded-xl luxury-icon-badge luxury-icon-badge-glass luxury-icon-badge-hover focus-visible:outline-2 focus-visible:outline-[#4E6140] focus-visible:outline-offset-2"
    >
      <Icon name={copied ? 'check' : icon} size={18} tone="sage" glow />
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md bg-[#1A211C] text-[#F7F5EF] text-[10px] font-mono-label tracking-wider whitespace-nowrap opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-200 shadow-sm"
      >
        {copied ? 'Copied!' : tooltip}
      </span>
    </a>
  );
};
