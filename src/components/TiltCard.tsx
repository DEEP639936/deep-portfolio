import React, { useRef, useState } from 'react';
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
  const reducedMotion = useReducedMotion();
  const [transform, setTransform] = useState(
    'perspective(1000px) rotateX(0deg) rotateY(0deg)'
  );
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 6;
    const rotateX = (0.5 - py) * 6;

    setTransform(
      `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
    );
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg)');
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  const glareColor =
    accent === 'iris'
      ? 'rgba(111, 133, 92, 0.16)'
      : accent === 'gold'
      ? 'rgba(156, 175, 136, 0.22)'
      : 'rgba(156, 175, 136, 0.18)';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform }}
      className={`relative rounded-2xl transition-transform duration-200 ease-out overflow-hidden ${className}`}
    >
      {/* Subtle botanical sage spotlight glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(480px circle at ${glare.x}% ${glare.y}%, ${glareColor}, transparent 64%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
