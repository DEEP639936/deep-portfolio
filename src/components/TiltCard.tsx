import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'gold' | 'cyan' | 'volt' | 'iris';
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  accent = 'volt',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const glareColor =
    accent === 'iris'
      ? 'rgba(111, 133, 92, 0.14)'
      : accent === 'gold'
      ? 'rgba(156, 175, 136, 0.18)'
      : 'rgba(156, 175, 136, 0.15)';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !cardRef.current) return;
    if (window.innerWidth < 1024) return;
    const node = cardRef.current;
    const glareNode = glareRef.current;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      const px = (clientX - rect.left) / Math.max(1, rect.width);
      const py = (clientY - rect.top) / Math.max(1, rect.height);
      const rotateY = (px - 0.5) * 5;
      const rotateX = (0.5 - py) * 5;

      node.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      if (glareNode) {
        glareNode.style.opacity = '1';
        glareNode.style.background = `radial-gradient(460px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, ${glareColor}, transparent 64%)`;
      }
      rafRef.current = 0;
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (cardRef.current) {
      cardRef.current.style.transform =
        'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg)' }}
      className={`relative rounded-2xl transition-transform duration-200 ease-out overflow-hidden ${className}`}
    >
      {/* Subtle botanical sage spotlight glare (DOM-ref driven, zero re-renders) */}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ opacity: 0 }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
