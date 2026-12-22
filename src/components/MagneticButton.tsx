import React, { useEffect, useRef, useState } from 'react';
import { useMagnetic } from '../hooks/useMagnetic';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

interface MagneticButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  download?: string;
  target?: string;
  rel?: string;
  variant?: 'primary' | 'secondary';
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  href,
  onClick,
  download,
  target,
  rel,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled = false,
}) => {
  const { ref, offset, handlers } = useMagnetic(0.22);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.length = 0;
    };
  }, []);

  const spawnRipple = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
    const timeoutId = window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
      timersRef.current = timersRef.current.filter((t) => t !== timeoutId);
    }, 620);
    timersRef.current.push(timeoutId);
  };

  const baseStyles =
    variant === 'primary'
      ? 'bg-[#4E6140] text-[#F7F5EF] hover:bg-[#3F4F33] shadow-[0_10px_26px_-10px_rgba(78,97,64,0.48)] font-semibold'
      : 'bg-[#FCFAF5] text-[#1A211C] border border-[#9CAF88]/55 hover:border-[#4E6140] hover:bg-[#EDF1E8] font-medium';

  const combinedClass = `relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg text-sm tracking-wide transition-[transform,filter,background-color,border-color,box-shadow] duration-200 ease-out whitespace-nowrap shrink-0 ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'} ${baseStyles} ${className}`;

  const style: React.CSSProperties = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
  };

  const rippleLayer = (
    <>
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="btn-ripple-circle"
          style={{ left: r.x, top: r.y, width: 24, height: 24 }}
        />
      ))}
    </>
  );

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        download={download}
        target={target}
        rel={rel}
        style={style}
        className={combinedClass}
        onClick={(e) => {
          spawnRipple(e);
          onClick?.();
        }}
        {...handlers}
      >
        {rippleLayer}
        <span className="relative z-10 inline-flex items-center gap-2.5">
          {children}
        </span>
      </a>
    );
  }

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={type}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        spawnRipple(e);
        onClick?.();
      }}
      style={style}
      className={combinedClass}
      {...handlers}
    >
      {rippleLayer}
      <span className="relative z-10 inline-flex items-center gap-2.5">
        {children}
      </span>
    </button>
  );
};
